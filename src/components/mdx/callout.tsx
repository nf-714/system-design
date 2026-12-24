import type { ReactNode } from "react";
import {
  AlertTriangle,
  BookmarkCheck,
  CheckCircle2,
  Info,
  Lightbulb,
} from "lucide-react";
import { cn } from "@/lib/utils";

type CalloutType = "info" | "tip" | "note" | "important" | "warning";

interface CalloutProps {
  type?: CalloutType;
  title?: string;
  children: ReactNode;
}

const CALLOUT_STYLES: Record<
  CalloutType,
  {
    wrapper: string;
    icon: typeof Info;
    iconClass: string;
    defaultTitle: string;
  }
> = {
  info: {
    wrapper:
      "border-blue-200 bg-blue-50/50 text-zinc-800 dark:border-blue-900/60 dark:bg-blue-950/25 dark:text-zinc-200",
    icon: Info,
    iconClass: "text-blue-600 dark:text-blue-400",
    defaultTitle: "Engineering Note",
  },
  note: {
    wrapper:
      "border-zinc-200 bg-zinc-50/80 text-zinc-800 dark:border-zinc-800 dark:bg-zinc-900/60 dark:text-zinc-200",
    icon: BookmarkCheck,
    iconClass: "text-zinc-600 dark:text-zinc-400",
    defaultTitle: "Note",
  },
  tip: {
    wrapper:
      "border-emerald-200 bg-emerald-50/50 text-zinc-800 dark:border-emerald-900/60 dark:bg-emerald-950/25 dark:text-zinc-200",
    icon: Lightbulb,
    iconClass: "text-emerald-600 dark:text-emerald-400",
    defaultTitle: "Practical Insight",
  },
  important: {
    wrapper:
      "border-indigo-200 bg-indigo-50/50 text-zinc-800 dark:border-indigo-900/60 dark:bg-indigo-950/25 dark:text-zinc-200",
    icon: Info,
    iconClass: "text-indigo-600 dark:text-indigo-400",
    defaultTitle: "Important",
  },
  warning: {
    wrapper:
      "border-amber-300 bg-amber-50/60 text-zinc-900 dark:border-amber-900/70 dark:bg-amber-950/30 dark:text-zinc-100",
    icon: AlertTriangle,
    iconClass: "text-amber-600 dark:text-amber-400",
    defaultTitle: "Warning",
  },
};

export function Callout({ type = "info", title, children }: CalloutProps) {
  const style = CALLOUT_STYLES[type] ?? CALLOUT_STYLES.info;
  const Icon = style.icon;

  return (
    <aside
      className={cn(
        "my-6 rounded-lg border px-4 py-3.5 text-sm leading-relaxed",
        style.wrapper,
      )}
    >
      <div className="mb-1.5 flex items-center gap-2 font-semibold text-zinc-950 dark:text-zinc-50">
        <Icon className={cn("h-4 w-4 shrink-0", style.iconClass)} />
        <span>{title ?? style.defaultTitle}</span>
      </div>
      <div className="[&>p:last-child]:mb-0 [&>p]:mb-2 [&>ul]:mb-0">
        {children}
      </div>
    </aside>
  );
}

export function Warning({
  title = "Production Pitfall",
  children,
}: {
  title?: string;
  children: ReactNode;
}) {
  return (
    <Callout type="warning" title={title}>
      {children}
    </Callout>
  );
}

export function KeyTakeaways({
  title = "Key Takeaways",
  children,
}: {
  title?: string;
  children: ReactNode;
}) {
  return (
    <section className="my-8 rounded-xl border border-emerald-200/90 bg-emerald-50/40 p-5 dark:border-emerald-900/60 dark:bg-emerald-950/20">
      <div className="mb-3 flex items-center gap-2 text-base font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
        <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600 dark:text-emerald-400" />
        <span>{title}</span>
      </div>
      <div className="text-sm leading-relaxed text-zinc-800 dark:text-zinc-200 [&>ul]:my-0 [&>ul]:space-y-1.5 [&>p:last-child]:mb-0">
        {children}
      </div>
    </section>
  );
}
