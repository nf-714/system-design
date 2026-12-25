"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import MiniSearch from "minisearch";
import { ArrowRight, Clock, Search, X } from "lucide-react";
import type { SearchDocument } from "@/lib/types";
import { cn } from "@/lib/utils";

interface SearchModalProps {
  open: boolean;
  onClose: () => void;
}

interface SearchHit {
  id: string;
  href: string;
  title: string;
  description: string;
  courseTitle: string;
  moduleTitle: string;
  difficulty: string;
  readingTime: number;
  tags: string[];
}

export function SearchModal({ open, onClose }: SearchModalProps) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [docs, setDocs] = useState<SearchDocument[]>([]);
  const [fetchDone, setFetchDone] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  const loading = open && !fetchDone;

  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => inputRef.current?.focus(), 10);

    let cancelled = false;
    if (!fetchDone) {
      fetch("/api/search")
        .then((res) => res.json())
        .then((data: SearchDocument[]) => {
          if (!cancelled) {
            setDocs(data);
            setFetchDone(true);
          }
        })
        .catch(() => {
          if (!cancelled) {
            setDocs([]);
            setFetchDone(true);
          }
        });
    }

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [open, fetchDone]);

  const index = useMemo(() => {
    if (docs.length === 0) return null;
    const ms = new MiniSearch<SearchDocument>({
      fields: [
        "title",
        "description",
        "tags",
        "headings",
        "body",
        "moduleTitle",
        "courseTitle",
      ],
      storeFields: [
        "id",
        "href",
        "title",
        "description",
        "moduleTitle",
        "courseTitle",
        "difficulty",
        "readingTime",
        "tags",
      ],
      searchOptions: {
        boost: { title: 4, tags: 3, headings: 2, description: 2 },
        prefix: true,
        fuzzy: 0.2,
      },
    });
    ms.addAll(docs);
    return ms;
  }, [docs]);

  const results: SearchHit[] = useMemo(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      return docs.slice(0, 8);
    }
    if (!index) return [];
    const hits = index.search(trimmed).slice(0, 14);
    return hits.map((h) => ({
      id: String(h.id),
      href: String(h.href),
      title: String(h.title),
      description: String(h.description),
      courseTitle: String(h.courseTitle ?? ""),
      moduleTitle: String(h.moduleTitle),
      difficulty: String(h.difficulty),
      readingTime: Number(h.readingTime),
      tags: Array.isArray(h.tags) ? (h.tags as string[]) : [],
    }));
  }, [query, index, docs]);

  const clampedIndex =
    results.length > 0 ? Math.min(activeIndex, results.length - 1) : 0;

  useEffect(() => {
    if (!open) return;

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        setActiveIndex(0);
        onClose();
        return;
      }
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIndex((prev) =>
          results.length > 0 ? (prev + 1) % results.length : 0,
        );
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIndex((prev) =>
          results.length > 0
            ? (prev - 1 + results.length) % results.length
            : 0,
        );
      } else if (e.key === "Enter" && results[clampedIndex]) {
        e.preventDefault();
        router.push(results[clampedIndex].href);
        setActiveIndex(0);
        onClose();
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, results, clampedIndex, router, onClose]);

  if (!open) return null;

  function handleClose() {
    setActiveIndex(0);
    onClose();
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Search curriculum lessons"
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 px-4 pt-16 sm:pt-24"
      onClick={handleClose}
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-2xl border border-line bg-panel shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-line px-4 py-3">
          <Search className="h-4 w-4 shrink-0 text-faint" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            placeholder="Search lessons, case studies, CAP theorem, sharding, Redis..."
            aria-label="Search lessons"
            className="w-full bg-transparent text-sm text-fg placeholder:text-faint outline-none"
          />
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close search"
            className="rounded-md p-1 text-muted hover:bg-hover hover:text-fg"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-2">
          {loading ? (
            <div className="px-4 py-10 text-center text-sm text-muted">
              Loading lesson search index...
            </div>
          ) : results.length === 0 ? (
            <div className="px-4 py-10 text-center text-sm text-muted">
              No lessons matched &ldquo;{query}&rdquo;. Try concepts like
              consistent hashing, Kafka, LSM-trees, or Raft.
            </div>
          ) : (
            <ul role="listbox" aria-label="Search results" className="space-y-1">
              {results.map((hit, idx) => {
                const isSelected = idx === clampedIndex;
                return (
                  <li key={hit.id} role="option" aria-selected={isSelected}>
                    <button
                      type="button"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => {
                        router.push(hit.href);
                        handleClose();
                      }}
                      className={cn(
                        "flex w-full items-start justify-between gap-3 rounded-lg px-3.5 py-2.5 text-left transition",
                        isSelected
                          ? "bg-active text-fg"
                          : "text-soft hover:bg-hover",
                      )}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">
                          {hit.title}
                        </p>
                        <p className="mt-0.5 line-clamp-1 text-xs text-muted">
                          <span className="text-soft">{hit.moduleTitle}</span>
                          {" · "}
                          {hit.description}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2 text-xs text-faint">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {hit.readingTime}m
                        </span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-line bg-raised px-4 py-2 text-[11px] text-muted">
          <span>Use ↑ ↓ to navigate, Enter to open</span>
          <span>Esc to close</span>
        </div>
      </div>
    </div>
  );
}
