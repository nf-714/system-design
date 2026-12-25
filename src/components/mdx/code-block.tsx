"use client";

import { useRef, useState, type ComponentPropsWithoutRef } from "react";
import { Check, Copy } from "lucide-react";
import { cn } from "@/lib/utils";

interface CodePreProps extends ComponentPropsWithoutRef<"pre"> {
  "data-language"?: string;
}

export function CodePre({
  children,
  className,
  "data-language": dataLanguage,
  ...props
}: CodePreProps) {
  const preRef = useRef<HTMLPreElement>(null);
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    const text = preRef.current?.innerText ?? "";
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable
    }
  }

  return (
    <div className="group relative my-5 overflow-hidden rounded-xl border border-line bg-raised">
      <div className="flex items-center justify-between border-b border-line bg-raised px-3.5 py-1.5">
        <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-muted">
          {dataLanguage || "code"}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          aria-label={copied ? "Code copied to clipboard" : "Copy code"}
          className="press inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-xs font-medium text-muted transition hover:bg-hover hover:text-fg"
        >
          {copied ? (
            <>
              <Check className="swap-in h-3.5 w-3.5 text-ok" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="swap-in h-3.5 w-3.5" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <pre
        ref={preRef}
        data-language={dataLanguage}
        className={cn(
          "overflow-x-auto p-4 font-mono text-[13px] leading-relaxed",
          className,
        )}
        {...props}
      >
        {children}
      </pre>
    </div>
  );
}
