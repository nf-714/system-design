import Link from "next/link";
import { capitalize } from "@/lib/utils";
import type { Difficulty } from "@/lib/types";
import { LessonFile } from "./file-glyphs";
import { LessonCheckbox } from "./lesson-checkbox";

interface LessonListItem {
  id: string;
  href: string;
  title: string;
  description: string;
  difficulty: Difficulty;
  readingTime: number;
}

export function LessonList({ lessons }: { lessons: LessonListItem[] }) {
  return (
    <div>
      <div
        aria-hidden="true"
        className="flex items-center gap-4 border-b border-line pb-3 text-[13px] text-faint"
      >
        <span className="flex-1 pl-[34px]">Name</span>
        <span className="hidden w-24 sm:block">Level</span>
        <span className="w-14 text-right">Time</span>
      </div>
      <ul>
        {lessons.map((lesson, idx) => (
          <li
            key={lesson.id}
            className="relative flex items-center gap-4 border-b border-line py-3.5 transition-colors before:absolute before:-inset-x-3 before:inset-y-1 before:-z-10 before:rounded-xl before:transition-colors hover:before:bg-hover"
          >
            <LessonCheckbox lessonId={lesson.id} title={lesson.title} />
            <LessonFile label={String(idx + 1)} />
            <div className="min-w-0 flex-1">
              <Link
                href={lesson.href}
                className="text-[15px] font-medium text-fg after:absolute after:inset-0"
              >
                {lesson.title}
              </Link>
              <p className="mt-0.5 line-clamp-2 text-[13px] leading-relaxed text-muted sm:line-clamp-1">
                {lesson.description}
              </p>
            </div>
            <span className="hidden w-24 text-[13px] text-muted sm:block">
              {capitalize(lesson.difficulty)}
            </span>
            <span className="w-14 text-right font-mono text-[13px] tabular-nums text-muted">
              {lesson.readingTime} min
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
