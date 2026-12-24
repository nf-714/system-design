export type Difficulty = "beginner" | "intermediate" | "advanced";

export type LessonKind = "concept" | "case-study" | "interview";

export type ContentOrigin = "newly-authored" | "source-derived" | "expanded";

export interface LessonFrontmatter {
  title: string;
  description: string;
  module: string;
  order: number;
  difficulty: Difficulty;
  readingTime: number;
  prerequisites: string[];
  tags: string[];
  kind?: LessonKind;
  origin?: ContentOrigin;
}

export interface TocHeading {
  id: string;
  text: string;
  level: 2 | 3;
}

export interface LessonMeta extends LessonFrontmatter {
  slug: string;
  courseSlug: string;
  courseTitle: string;
  moduleSlug: string;
  moduleTitle: string;
  moduleOrder: number;
  href: string;
  filePath: string;
  headings: TocHeading[];
}

export interface ModuleManifest {
  slug: string;
  order: number;
  title: string;
  shortTitle: string;
  description: string;
  estimatedHours: number;
  lessons: string[];
}

export interface CurriculumManifest {
  courseTitle: string;
  courseSubtitle: string;
  courseTagline?: string;
  courseOrder?: number;
  sourceNote?: string;
  objectives?: string[];
  learningPath?: Array<{ title: string; description: string }>;
  modules: ModuleManifest[];
}

export interface CourseInfo {
  slug: string;
  title: string;
  subtitle: string;
  tagline?: string;
  order: number;
}

export interface SearchDocument {
  id: string;
  href: string;
  title: string;
  description: string;
  courseSlug: string;
  courseTitle: string;
  moduleSlug: string;
  moduleTitle: string;
  difficulty: Difficulty;
  tags: string[];
  headings: string;
  body: string;
  readingTime: number;
}

export interface NavLesson {
  slug: string;
  title: string;
  href: string;
  difficulty: Difficulty;
  readingTime: number;
}

export interface NavModule {
  slug: string;
  order: number;
  title: string;
  shortTitle: string;
  description: string;
  estimatedHours: number;
  lessons: NavLesson[];
}

export interface NavCourse {
  slug: string;
  title: string;
  subtitle: string;
  tagline?: string;
  order: number;
  href: string;
  modules: NavModule[];
}
