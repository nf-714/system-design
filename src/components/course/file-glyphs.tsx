import { ModuleIcon } from "./module-meta";

/** Folder with the module's own icon stamped on the front. */
export function ModuleFolder({ slug }: { slug: string }) {
  return (
    <span aria-hidden="true" className="relative block h-7 w-8 shrink-0">
      <svg viewBox="0 0 32 28" className="absolute inset-0 h-full w-full">
        <path
          d="M2 6a4 4 0 0 1 4-4h6.2a4 4 0 0 1 2.9 1.25L16.7 5H26a4 4 0 0 1 4 4v12H2Z"
          fill="var(--folder-back)"
        />
        <rect className="folder-front" x="2" y="8" width="28" height="18" rx="4" fill="var(--folder)" />
      </svg>
      <ModuleIcon
        slug={slug}
        className="absolute left-1/2 top-[17px] size-3 -translate-x-1/2 -translate-y-1/2 text-(--folder-ink)"
        strokeWidth={2.5}
      />
    </span>
  );
}

/** Document with a folded corner, labelled with the lesson's position. */
export function LessonFile({ label }: { label: string }) {
  return (
    <span aria-hidden="true" className="relative block h-7 w-6 shrink-0">
      <svg viewBox="0 0 24 28" className="absolute inset-0 h-full w-full">
        <path
          d="M1 5a4 4 0 0 1 4-4h10l8 8v14a4 4 0 0 1-4 4H5a4 4 0 0 1-4-4Z"
          fill="var(--file)"
        />
        <path d="M15 1l8 8h-5a3 3 0 0 1-3-3Z" fill="var(--file-fold)" />
      </svg>
      <span className="absolute inset-x-0 bottom-[4px] text-center font-mono text-[10px] font-semibold leading-none tabular-nums text-fg">
        {label}
      </span>
    </span>
  );
}
