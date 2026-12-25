"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight } from "lucide-react";
import type { NavCourse } from "@/lib/types";
import { cn } from "@/lib/utils";
import { SidebarModule } from "./sidebar-module";

interface SidebarNavProps {
  courses: NavCourse[];
  onNavigate?: () => void;
}

export function SidebarNav({ courses, onNavigate }: SidebarNavProps) {
  return (
    <nav aria-label="Course curriculum" className="space-y-5">
      {courses.map((course) => (
        <CourseSection
          key={course.slug}
          course={course}
          onNavigate={onNavigate}
        />
      ))}
    </nav>
  );
}

function CourseSection({
  course,
  onNavigate,
}: {
  course: NavCourse;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(true);
  const isActive = pathname === course.href;
  const panelId = `course-panel-${course.slug}`;

  return (
    <section aria-label={course.title}>
      <div className="mb-1 flex items-center gap-1">
        <Link
          href={course.href}
          onClick={onNavigate}
          aria-current={isActive ? "page" : undefined}
          title={course.title}
          className={cn(
            "min-w-0 flex-1 truncate rounded-lg px-2.5 py-1.5 text-[13px] font-medium transition-colors",
            isActive
              ? "bg-active text-fg"
              : "text-faint hover:bg-hover hover:text-fg",
          )}
        >
          {course.title}
        </Link>
        <button
          type="button"
          aria-expanded={isOpen}
          aria-controls={panelId}
          aria-label={`${isOpen ? "Collapse" : "Expand"} ${course.title}`}
          onClick={() => setIsOpen((prev) => !prev)}
          className="icon-btn size-7"
        >
          <ChevronRight
            className={cn(
              "size-3.5 transition-transform duration-150 motion-reduce:transition-none",
              isOpen && "rotate-90",
            )}
          />
        </button>
      </div>

      {isOpen ? (
        <ul id={panelId} className="space-y-px">
          {course.modules.map((mod) => (
            <SidebarModule
              key={mod.slug}
              module={mod}
              href={`${course.href}/${mod.slug}`}
              idPrefix={`${course.slug}/`}
              onNavigate={onNavigate}
            />
          ))}
        </ul>
      ) : null}
    </section>
  );
}
