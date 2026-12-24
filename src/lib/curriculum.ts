import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { z } from "zod";
import type {
  CourseInfo,
  CurriculumManifest,
  LessonFrontmatter,
  LessonMeta,
  ModuleManifest,
  NavCourse,
  NavModule,
  SearchDocument,
  TocHeading,
} from "./types";

const CONTENT_ROOT = path.join(process.cwd(), "content");

const LessonFrontmatterSchema = z.object({
  title: z.string().min(1),
  description: z.string().min(1),
  module: z.string().min(1),
  order: z.number().int().positive(),
  difficulty: z.enum(["beginner", "intermediate", "advanced"]),
  readingTime: z.number().int().positive(),
  prerequisites: z.array(z.string()).default([]),
  tags: z.array(z.string()).default([]),
  kind: z.enum(["concept", "case-study", "interview"]).optional(),
  origin: z.enum(["newly-authored", "source-derived", "expanded"]).optional(),
});

const ModuleManifestSchema = z.object({
  slug: z.string().min(1),
  order: z.number().int().positive(),
  title: z.string().min(1),
  shortTitle: z.string().min(1),
  description: z.string().min(1),
  estimatedHours: z.number().positive(),
  lessons: z.array(z.string().min(1)),
});

const CurriculumManifestSchema = z.object({
  courseTitle: z.string().min(1),
  courseSubtitle: z.string().min(1),
  courseTagline: z.string().optional(),
  courseOrder: z.number().int().positive().optional(),
  sourceNote: z.string().optional(),
  objectives: z.array(z.string()).optional(),
  learningPath: z
    .array(
      z.object({
        title: z.string().min(1),
        description: z.string().min(1),
      }),
    )
    .optional(),
  modules: z.array(ModuleManifestSchema),
});

/**
 * Matches GitHub / rehype-slug heading ID generation and handles duplicate headings.
 */
function createHeadingSlugger() {
  const counts = new Map<string, number>();

  return (text: string): string => {
    const base = text
      .toLowerCase()
      .trim()
      .replace(/[^\p{L}\p{N} _-]/gu, "")
      .replace(/ /g, "-");

    const seen = counts.get(base) ?? 0;
    counts.set(base, seen + 1);
    return seen === 0 ? base : `${base}-${seen}`;
  };
}

function stripInlineMarkdown(raw: string): string {
  return raw
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/<[^>]+>/g, "")
    .trim();
}

export function extractHeadingsFromMdx(source: string): TocHeading[] {
  const lines = source.split(/\r?\n/);
  const headings: TocHeading[] = [];
  const slugify = createHeadingSlugger();
  let inFence = false;
  let fenceChar = "";

  for (const line of lines) {
    const fenceMatch = line.match(/^\s*(`{3,}|~{3,})/);
    if (fenceMatch) {
      const marker = fenceMatch[1].charAt(0);
      if (!inFence) {
        inFence = true;
        fenceChar = marker;
      } else if (marker === fenceChar) {
        inFence = false;
        fenceChar = "";
      }
      continue;
    }

    if (inFence) continue;

    const match = line.match(/^(#{2,3})\s+(.+?)\s*#*\s*$/);
    if (!match) continue;

    const level = match[1].length as 2 | 3;
    const text = stripInlineMarkdown(match[2]);
    if (!text) continue;

    headings.push({
      id: slugify(text),
      text,
      level,
    });
  }

  return headings;
}

function stripMdxToPlainText(source: string): string {
  return source
    .replace(/```mermaid[\s\S]*?```/g, " ")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/!\[[^]]*\]\([^)]+\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[`*_~>|]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Discovers every course directory under content/ that contains a curriculum.json. */
export function getCourseSlugs(): string[] {
  if (!fs.existsSync(CONTENT_ROOT)) return [];
  return fs
    .readdirSync(CONTENT_ROOT, { withFileTypes: true })
    .filter(
      (entry) =>
        entry.isDirectory() &&
        fs.existsSync(
          path.join(CONTENT_ROOT, entry.name, "curriculum.json"),
        ),
    )
    .map((entry) => entry.name)
    .sort();
}

export function getCourseManifest(courseSlug: string): CurriculumManifest {
  const manifestPath = path.join(CONTENT_ROOT, courseSlug, "curriculum.json");
  if (!fs.existsSync(manifestPath)) {
    throw new Error(`Unknown course: ${courseSlug}`);
  }
  const raw = fs.readFileSync(manifestPath, "utf-8");
  return CurriculumManifestSchema.parse(JSON.parse(raw));
}

export function getAllCourses(): CourseInfo[] {
  const courses: CourseInfo[] = [];
  for (const slug of getCourseSlugs()) {
    try {
      const manifest = getCourseManifest(slug);
      courses.push({
        slug,
        title: manifest.courseTitle,
        subtitle: manifest.courseSubtitle,
        tagline: manifest.courseTagline,
        order: manifest.courseOrder ?? 999,
      });
    } catch {
      // Skip directories with an invalid manifest; verify:content reports them.
    }
  }
  return courses.sort((a, b) =>
    a.order === b.order ? a.slug.localeCompare(b.slug) : a.order - b.order,
  );
}

function courseRoot(courseSlug: string): string {
  return path.join(CONTENT_ROOT, courseSlug);
}

export interface ModuleWithLessons extends ModuleManifest {
  lessonsMeta: LessonMeta[];
  totalReadingMinutes: number;
  hasOverview: boolean;
}

export interface LessonRecord {
  meta: LessonMeta;
  content: string;
  prevLesson: LessonMeta | null;
  nextLesson: LessonMeta | null;
}

function readLessonFile(
  courseSlug: string,
  courseTitle: string,
  moduleManifest: ModuleManifest,
  lessonSlug: string,
): { meta: LessonMeta; content: string } | null {
  const filePath = path.join(
    courseRoot(courseSlug),
    moduleManifest.slug,
    `${lessonSlug}.mdx`,
  );

  if (!fs.existsSync(filePath)) {
    return null;
  }

  const raw = fs.readFileSync(filePath, "utf-8");
  const parsed = matter(raw);
  const frontmatter: LessonFrontmatter = LessonFrontmatterSchema.parse(
    parsed.data,
  );
  const headings = extractHeadingsFromMdx(parsed.content);

  return {
    meta: {
      ...frontmatter,
      slug: lessonSlug,
      courseSlug,
      courseTitle,
      moduleSlug: moduleManifest.slug,
      moduleTitle: moduleManifest.title,
      moduleOrder: moduleManifest.order,
      href: `/courses/${courseSlug}/${moduleManifest.slug}/${lessonSlug}`,
      filePath,
      headings,
    },
    content: parsed.content,
  };
}

export function getModulesForCourse(courseSlug: string): ModuleWithLessons[] {
  const manifest = getCourseManifest(courseSlug);
  const sortedModules = [...manifest.modules].sort((a, b) => a.order - b.order);

  return sortedModules.map((mod) => {
    const lessonsMeta: LessonMeta[] = [];
    for (const slug of mod.lessons) {
      const lesson = readLessonFile(
        courseSlug,
        manifest.courseTitle,
        mod,
        slug,
      );
      if (lesson) {
        lessonsMeta.push(lesson.meta);
      }
    }

    const totalReadingMinutes = lessonsMeta.reduce(
      (sum, item) => sum + item.readingTime,
      0,
    );
    const hasOverview = fs.existsSync(
      path.join(courseRoot(courseSlug), mod.slug, "index.mdx"),
    );

    return {
      ...mod,
      lessonsMeta,
      totalReadingMinutes,
      hasOverview,
    };
  });
}

export function getNavModules(courseSlug: string): NavModule[] {
  return getModulesForCourse(courseSlug).map((mod) => ({
    slug: mod.slug,
    order: mod.order,
    title: mod.title,
    shortTitle: mod.shortTitle,
    description: mod.description,
    estimatedHours: mod.estimatedHours,
    lessons: mod.lessonsMeta.map((lesson) => ({
      slug: lesson.slug,
      title: lesson.title,
      href: lesson.href,
      difficulty: lesson.difficulty,
      readingTime: lesson.readingTime,
    })),
  }));
}

export function getNavCourses(): NavCourse[] {
  return getAllCourses().map((course) => ({
    slug: course.slug,
    title: course.title,
    subtitle: course.subtitle,
    tagline: course.tagline,
    order: course.order,
    href: `/courses/${course.slug}`,
    modules: getNavModules(course.slug),
  }));
}

export function getAllLessons(courseSlug: string): LessonMeta[] {
  return getModulesForCourse(courseSlug).flatMap((mod) => mod.lessonsMeta);
}

export function getLessonMap(courseSlug: string): Map<string, LessonMeta> {
  const map = new Map<string, LessonMeta>();
  for (const lesson of getAllLessons(courseSlug)) {
    map.set(`${lesson.moduleSlug}/${lesson.slug}`, lesson);
    map.set(lesson.slug, lesson);
  }
  return map;
}

export function getLessonBySlug(
  courseSlug: string,
  moduleSlug: string,
  lessonSlug: string,
): LessonRecord | null {
  const modules = getModulesForCourse(courseSlug);
  const mod = modules.find((m) => m.slug === moduleSlug);
  if (!mod) return null;

  const manifest = getCourseManifest(courseSlug);
  const lesson = readLessonFile(
    courseSlug,
    manifest.courseTitle,
    mod,
    lessonSlug,
  );
  if (!lesson) return null;

  const allLessons = modules.flatMap((m) => m.lessonsMeta);
  const currentIdx = allLessons.findIndex(
    (l) => l.moduleSlug === moduleSlug && l.slug === lessonSlug,
  );

  return {
    meta: lesson.meta,
    content: lesson.content,
    prevLesson: currentIdx > 0 ? allLessons[currentIdx - 1] : null,
    nextLesson:
      currentIdx >= 0 && currentIdx < allLessons.length - 1
        ? allLessons[currentIdx + 1]
        : null,
  };
}

export function getModuleBySlug(
  courseSlug: string,
  moduleSlug: string,
): ModuleWithLessons | null {
  return (
    getModulesForCourse(courseSlug).find((m) => m.slug === moduleSlug) ?? null
  );
}

export function getModuleOverview(
  courseSlug: string,
  moduleSlug: string,
): { title: string; description: string; content: string } | null {
  const overviewPath = path.join(
    courseRoot(courseSlug),
    moduleSlug,
    "index.mdx",
  );
  if (!fs.existsSync(overviewPath)) return null;

  const raw = fs.readFileSync(overviewPath, "utf-8");
  const parsed = matter(raw);
  return {
    title: String(parsed.data.title ?? moduleSlug),
    description: String(parsed.data.description ?? ""),
    content: parsed.content,
  };
}

export function getSearchDocuments(): SearchDocument[] {
  const docs: SearchDocument[] = [];

  for (const course of getAllCourses()) {
    const modules = getModulesForCourse(course.slug);

    for (const mod of modules) {
      for (const lessonMeta of mod.lessonsMeta) {
        const raw = fs.readFileSync(lessonMeta.filePath, "utf-8");
        const parsed = matter(raw);

        docs.push({
          id: `${course.slug}/${mod.slug}/${lessonMeta.slug}`,
          href: lessonMeta.href,
          title: lessonMeta.title,
          description: lessonMeta.description,
          courseSlug: course.slug,
          courseTitle: course.title,
          moduleSlug: mod.slug,
          moduleTitle: mod.title,
          difficulty: lessonMeta.difficulty,
          tags: lessonMeta.tags,
          headings: lessonMeta.headings.map((h) => h.text).join(" "),
          body: stripMdxToPlainText(parsed.content).slice(0, 6000),
          readingTime: lessonMeta.readingTime,
        });
      }
    }
  }

  return docs;
}
