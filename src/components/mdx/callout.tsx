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
      "border-accent/30 bg-accent/10 text-fg",
    icon: Info,
    iconClass: "text-accent",
    defaultTitle: "Engineering Note",
  },
  note: {
    wrapper:
      "border-line bg-raised text-fg",
    icon: BookmarkCheck,
    iconClass: "text-muted",
    defaultTitle: "Note",
  },
  tip: {
    wrapper:
      "border-ok/30 bg-ok/10 text-fg",
    icon: Lightbulb,
    iconClass: "text-ok",
    defaultTitle: "Practical Insight",
  },
  important: {
    wrapper:
      "border-info/30 bg-info/10 text-fg",
    icon: Info,
    iconClass: "text-info",
    defaultTitle: "Important",
  },
  warning: {
    wrapper:
      "border-warn/30 bg-warn/10 text-fg",
    icon: AlertTriangle,
    iconClass: "text-warn",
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
      <div className="mb-1.5 flex items-center gap-2 font-semibold text-fg">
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
    <section className="my-8 rounded-xl border border-ok/30 bg-ok/10 p-5">
      <div className="mb-3 flex items-center gap-2 text-base font-semibold tracking-tight text-fg">
        <CheckCircle2 className="h-4.5 w-4.5 text-ok" />
        <span>{title}</span>
      </div>
      <div className="text-sm leading-relaxed text-fg [&>ul]:my-0 [&>ul]:space-y-1.5 [&>p:last-child]:mb-0">
        {children}
      </div>
    </section>
  );
}
