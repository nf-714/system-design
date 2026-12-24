"use client";

import { useEffect, useState } from "react";
import type { TocHeading } from "@/lib/types";
import { cn } from "@/lib/utils";

interface TableOfContentsProps {
  headings: TocHeading[];
}

export function TableOfContents({ headings }: TableOfContentsProps) {
  const [activeId, setActiveId] = useState<string>(headings[0]?.id ?? "");

  useEffect(() => {
    if (headings.length === 0) return;

    const elements = headings
      .map((h) => document.getElementById(h.id))
      .filter((el): el is HTMLElement => el !== null);

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);

        if (visible.length > 0) {
          setActiveId(visible[0].target.id);
        }
      },
      {
        rootMargin: "-80px 0px -70% 0px",
        threshold: 0,
      },
    );

    for (const el of elements) {
      observer.observe(el);
    }

    return () => observer.disconnect();
  }, [headings]);

  if (headings.length === 0) return null;

  return (
    <nav aria-label="On this page" className="text-xs">
      <p className="mb-3 font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
        On this page
      </p>
      <ul className="space-y-1.5 border-l border-zinc-200 dark:border-zinc-800">
        {headings.map((heading) => {
          const isActive = activeId === heading.id;
          return (
            <li key={heading.id}>
              <a
                href={`#${heading.id}`}
                onClick={() => setActiveId(heading.id)}
                className={cn(
                  "-ml-px block border-l-2 py-1 leading-snug transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600",
                  heading.level === 3 ? "pl-5" : "pl-3",
                  isActive
                    ? "border-blue-600 font-medium text-blue-600 dark:border-blue-400 dark:text-blue-400"
                    : "border-transparent text-zinc-600 hover:border-zinc-400 hover:text-zinc-950 dark:text-zinc-400 dark:hover:border-zinc-600 dark:hover:text-zinc-100",
                )}
              >
                {heading.text}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
