import type { ComponentPropsWithoutRef } from "react";
import Link from "next/link";
import { ArchitectureDiagram } from "./architecture-diagram";
import { Callout, KeyTakeaways, Warning } from "./callout";
import { CodePre } from "./code-block";
import { MermaidDiagram } from "./mermaid-diagram";
import { PixelDiagram } from "./pixel-diagram";
import { ExpandableAnswer, PracticeQuestion } from "./practice-question";
import { TradeOffTable } from "./trade-off-table";
import { Calculation, WorkedExample } from "./worked-example";

export const mdxComponents = {
  Callout,
  InfoCallout: Callout,
  Warning,
  WorkedExample,
  Calculation,
  ArchitectureDiagram,
  MermaidDiagram,
  PixelDiagram,
  TradeOffTable,
  PracticeQuestion,
  ExpandableAnswer,
  KeyTakeaways,
  pre: CodePre,
  h2: ({ id, children, ...props }: ComponentPropsWithoutRef<"h2">) => (
    <h2
      id={id}
      className="group mt-10 mb-4 scroll-mt-20 border-b border-line pb-2 text-2xl font-semibold tracking-tight text-fg"
      {...props}
    >
      {children}
      {id ? (
        <a
          href={`#${id}`}
          aria-label="Link to section"
          className="ml-2 text-faint opacity-0 transition group-hover:opacity-100 focus:opacity-100"
        >
          #
        </a>
      ) : null}
    </h2>
  ),
  h3: ({ id, children, ...props }: ComponentPropsWithoutRef<"h3">) => (
    <h3
      id={id}
      className="group mt-7 mb-3 scroll-mt-20 text-lg font-semibold tracking-tight text-fg"
      {...props}
    >
      {children}
    </h3>
  ),
  h4: ({ children, ...props }: ComponentPropsWithoutRef<"h4">) => (
    <h4
      className="mt-5 mb-2 text-base font-semibold text-fg"
      {...props}
    >
      {children}
    </h4>
  ),
  p: ({ children, ...props }: ComponentPropsWithoutRef<"p">) => (
    <p
      className="my-4 text-[15.5px] leading-7 text-soft"
      {...props}
    >
      {children}
    </p>
  ),
  ul: ({ children, ...props }: ComponentPropsWithoutRef<"ul">) => (
    <ul
      className="my-4 list-disc space-y-2 pl-6 text-[15.5px] leading-7 text-soft"
      {...props}
    >
      {children}
    </ul>
  ),
  ol: ({ children, ...props }: ComponentPropsWithoutRef<"ol">) => (
    <ol
      className="my-4 list-decimal space-y-2 pl-6 text-[15.5px] leading-7 text-soft"
      {...props}
    >
      {children}
    </ol>
  ),
  li: ({ children, ...props }: ComponentPropsWithoutRef<"li">) => (
    <li className="pl-1" {...props}>
      {children}
    </li>
  ),
  blockquote: ({ children, ...props }: ComponentPropsWithoutRef<"blockquote">) => (
    <blockquote
      className="my-5 border-l-2 border-line pl-4 italic text-muted"
      {...props}
    >
      {children}
    </blockquote>
  ),
  table: ({ children, ...props }: ComponentPropsWithoutRef<"table">) => (
    <div className="my-6 overflow-x-auto rounded-xl border border-line">
      <table
        className="w-full border-collapse text-left text-sm"
        {...props}
      >
        {children}
      </table>
    </div>
  ),
  thead: ({ children, ...props }: ComponentPropsWithoutRef<"thead">) => (
    <thead
      className="border-b border-line bg-raised"
      {...props}
    >
      {children}
    </thead>
  ),
  th: ({ children, ...props }: ComponentPropsWithoutRef<"th">) => (
    <th
      className="px-4 py-2.5 font-semibold text-fg"
      {...props}
    >
      {children}
    </th>
  ),
  td: ({ children, ...props }: ComponentPropsWithoutRef<"td">) => (
    <td
      className="border-t border-line px-4 py-2.5 align-top text-soft"
      {...props}
    >
      {children}
    </td>
  ),
  a: ({ href = "", children, ...props }: ComponentPropsWithoutRef<"a">) => {
    if (href.startsWith("/")) {
      return (
        <Link
          href={href}
          className="font-medium text-accent underline decoration-accent/40 underline-offset-4 transition hover:decoration-accent"
          {...props}
        >
          {children}
        </Link>
      );
    }
    return (
      <a
        href={href}
        target={href.startsWith("http") ? "_blank" : undefined}
        rel={href.startsWith("http") ? "noopener noreferrer" : undefined}
        className="font-medium text-accent underline decoration-accent/40 underline-offset-4 transition hover:decoration-accent"
        {...props}
      >
        {children}
      </a>
    );
  },
  hr: () => <hr className="my-8 border-line" />,
  code: ({ children, className, ...props }: ComponentPropsWithoutRef<"code">) => {
    return (
      <code className={className} {...props}>
        {children}
      </code>
    );
  },
};
