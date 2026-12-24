import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { z } from "zod";
import type {
  CurriculumManifest,
  LessonFrontmatter,
  LessonMeta,
  ModuleManifest,
  NavModule,
  SearchDocument,
  TocHeading,
} from "./types";

const CONTENT_ROOT = path.join(process.cwd(), "content");
const MANIFEST_PATH = path.join(CONTENT_ROOT, "curriculum.json");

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
    .replace(/!\[[^\]]*\]\([^)]+\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[`*_~>|]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function getCurriculumManifest(): CurriculumManifest {
  const raw = fs.readFileSync(MANIFEST_PATH, "utf-8");
  return CurriculumManifestSchema.parse(JSON.parse(raw));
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
  moduleManifest: ModuleManifest,
  lessonSlug: string,
): { meta: LessonMeta; content: string } | null {
  const filePath = path.join(
    CONTENT_ROOT,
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
      moduleSlug: moduleManifest.slug,
      moduleTitle: moduleManifest.title,
      moduleOrder: moduleManifest.order,
      href: `/modules/${moduleManifest.slug}/${lessonSlug}`,
      filePath,
      headings,
    },
    content: parsed.content,
  };
}

export function getAllModules(): ModuleWithLessons[] {
  const manifest = getCurriculumManifest();
  const sortedModules = [...manifest.modules].sort((a, b) => a.order - b.order);

  return sortedModules.map((mod) => {
    const lessonsMeta: LessonMeta[] = [];
    for (const slug of mod.lessons) {
      const lesson = readLessonFile(mod, slug);
      if (lesson) {
        lessonsMeta.push(lesson.meta);
      }
    }

    const totalReadingMinutes = lessonsMeta.reduce(
      (sum, item) => sum + item.readingTime,
      0,
    );
    const hasOverview = fs.existsSync(
      path.join(CONTENT_ROOT, mod.slug, "index.mdx"),
    );

    return {
      ...mod,
      lessonsMeta,
      totalReadingMinutes,
      hasOverview,
    };
  });
}

export function getNavModules(): NavModule[] {
  return getAllModules().map((mod) => ({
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

export function getAllLessons(): LessonMeta[] {
  return getAllModules().flatMap((mod) => mod.lessonsMeta);
}

export function getLessonMap(): Map<string, LessonMeta> {
  const map = new Map<string, LessonMeta>();
  for (const lesson of getAllLessons()) {
    map.set(`${lesson.moduleSlug}/${lesson.slug}`, lesson);
    map.set(lesson.slug, lesson);
  }
  return map;
}

export function getLessonBySlug(
  moduleSlug: string,
  lessonSlug: string,
): LessonRecord | null {
  const modules = getAllModules();
  const mod = modules.find((m) => m.slug === moduleSlug);
  if (!mod) return null;

  const lesson = readLessonFile(mod, lessonSlug);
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

export function getModuleBySlug(moduleSlug: string): ModuleWithLessons | null {
  return getAllModules().find((m) => m.slug === moduleSlug) ?? null;
}

export function getModuleOverview(
  moduleSlug: string,
): { title: string; description: string; content: string } | null {
  const overviewPath = path.join(CONTENT_ROOT, moduleSlug, "index.mdx");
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
  const modules = getAllModules();
  const docs: SearchDocument[] = [];

  for (const mod of modules) {
    for (const lessonMeta of mod.lessonsMeta) {
      const raw = fs.readFileSync(lessonMeta.filePath, "utf-8");
      const parsed = matter(raw);

      docs.push({
        id: `${mod.slug}/${lessonMeta.slug}`,
        href: lessonMeta.href,
        title: lessonMeta.title,
        description: lessonMeta.description,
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

  return docs;
}
