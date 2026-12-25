"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Layers } from "lucide-react";
import { useProgress } from "@/components/providers/progress-provider";
import type { NavCourse } from "@/lib/types";
import { AppShell, type Crumb } from "./app-shell";
import { SidebarNav } from "./sidebar-nav";

interface SiteShellProps {
  courses: NavCourse[];
  children: ReactNode;
}

function getCrumbs(courses: NavCourse[], pathname: string): Crumb[] {
  const [root, courseSlug, moduleSlug, lessonSlug] = pathname
    .split("/")
    .filter(Boolean);
  const course =
    root === "courses" ? courses.find((c) => c.slug === courseSlug) : undefined;
  if (!course) return [];

  const crumbs = [{ label: course.title, href: course.href }];
  const mod = course.modules.find((m) => m.slug === moduleSlug);
  if (!mod) return crumbs;

  crumbs.push({ label: mod.shortTitle, href: `${course.href}/${mod.slug}` });
  const lesson = mod.lessons.find((l) => l.slug === lessonSlug);
  if (lesson) crumbs.push({ label: lesson.title, href: lesson.href });
  return crumbs;
}

export function SiteShell({ courses, children }: SiteShellProps) {
  const pathname = usePathname();
  const { lastVisitedId, hydrated } = useProgress();

  const lessons = courses.flatMap((course) =>
    course.modules.flatMap((mod) =>
      mod.lessons.map((lesson) => ({
        id: `${course.slug}/${mod.slug}/${lesson.slug}`,
        href: lesson.href,
      })),
    ),
  );
  const lastVisited = hydrated
    ? lessons.find((lesson) => lesson.id === lastVisitedId)
    : undefined;

  return (
    <AppShell
      brand="Engineering Curriculum"
      brandIcon={Layers}
      totalLessons={lessons.length}
      crumbs={getCrumbs(courses, pathname)}
      continueHref={lastVisited?.href ?? null}
      renderNav={(onNavigate) => (
        <SidebarNav courses={courses} onNavigate={onNavigate} />
      )}
    >
      {children}
    </AppShell>
  );
}
