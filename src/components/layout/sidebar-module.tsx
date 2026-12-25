"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Check, ChevronRight } from "lucide-react";
import { ModuleIcon } from "@/components/course/module-meta";
import { Collapse } from "@/components/motion/collapse";
import { useProgress } from "@/components/providers/progress-provider";
import type { NavModule } from "@/lib/types";
import { cn } from "@/lib/utils";

interface SidebarModuleProps {
  module: NavModule;
  /** Full path of the module overview page. */
  href: string;
  /** Prefix for stored lesson ids, e.g. "system-design/". */
  idPrefix?: string;
  onNavigate?: () => void;
}

export function SidebarModule({
  module: mod,
  href,
  idPrefix = "",
  onNavigate,
}: SidebarModuleProps) {
  const pathname = usePathname();
  const { isCompleted, hydrated } = useProgress();
  const [manualOpen, setManualOpen] = useState<boolean | null>(null);

  const isCurrent = pathname === href || pathname.startsWith(`${href}/`);
  const isOpen = manualOpen ?? isCurrent;
  const panelId = `module-panel-${idPrefix.replace("/", "-")}${mod.slug}`;

  function isDone(lessonSlug: string) {
    return hydrated && isCompleted(`${idPrefix}${mod.slug}/${lessonSlug}`);
  }

  const total = mod.lessons.length;
  const done = mod.lessons.filter((lesson) => isDone(lesson.slug)).length;

  return (
    <li>
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={panelId}
        onClick={() => setManualOpen(!isOpen)}
        className={cn(
          "group flex h-9 w-full items-center gap-3 rounded-xl px-2.5 text-left text-sm transition-colors hover:bg-hover hover:text-fg",
          isCurrent ? "font-medium text-fg" : "text-soft",
        )}
      >
        <ModuleIcon
          slug={mod.slug}
          className={cn("size-4 shrink-0", isCurrent ? "text-accent" : "text-muted")}
        />
        <span className="min-w-0 flex-1 truncate">{mod.shortTitle}</span>
        {done > 0 ? (
          <span className="font-mono text-xs font-normal tabular-nums text-faint">
            {done}/{total}
          </span>
        ) : null}
        <ChevronRight
          className={cn(
            "size-3.5 shrink-0 text-faint transition-transform duration-200 ease-out motion-reduce:transition-none",
            isOpen && "rotate-90",
          )}
        />
      </button>

      <Collapse id={panelId} open={isOpen}>
        <ul className="mb-2 ml-[18px] mt-0.5 space-y-px border-l border-line pl-2.5">
          <li>
            <SidebarLink
              href={href}
              active={pathname === href}
              onNavigate={onNavigate}
            >
              Overview
            </SidebarLink>
          </li>
          {mod.lessons.map((lesson) => (
            <li key={lesson.slug}>
              <SidebarLink
                href={lesson.href}
                active={pathname === lesson.href}
                onNavigate={onNavigate}
                done={isDone(lesson.slug)}
              >
                {lesson.title}
              </SidebarLink>
            </li>
          ))}
        </ul>
      </Collapse>
    </li>
  );
}

function SidebarLink({
  href,
  active,
  done = false,
  onNavigate,
  children,
}: {
  href: string;
  active: boolean;
  done?: boolean;
  onNavigate?: () => void;
  children: string;
}) {
  return (
    <Link
      href={href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex items-start gap-2 rounded-lg px-2.5 py-1.5 text-[13px] leading-snug transition-colors",
        active
          ? "bg-active font-medium text-fg"
          : "text-muted hover:bg-hover hover:text-fg",
      )}
    >
      <span className="line-clamp-2 min-w-0 flex-1">{children}</span>
      {done ? (
        <Check
          aria-label="Completed"
          className="swap-in mt-0.5 size-3.5 shrink-0 text-accent"
          strokeWidth={2.5}
        />
      ) : null}
    </Link>
  );
}
