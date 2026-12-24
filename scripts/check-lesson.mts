import fs from "node:fs";
import path from "node:path";
import { evaluate } from "@mdx-js/mdx";
import * as runtime from "react/jsx-runtime";
import { createElement, type ReactNode } from "react";
import matter from "gray-matter";
import remarkGfm from "remark-gfm";
import rehypeSlug from "rehype-slug";
import rehypePrettyCode from "rehype-pretty-code";
import { remarkMermaid } from "../src/lib/remark-mermaid.js";

// Stub components: evaluation must succeed without importing the real
// component tree (which pulls client-only mermaid code into plain node).
function Stub({ children }: { children?: ReactNode }) {
  return createElement("div", { "data-stub": "true" }, children ?? null);
}

const mdxComponents: Record<string, unknown> = {
  Callout: Stub,
  InfoCallout: Stub,
  Warning: Stub,
  WorkedExample: Stub,
  Calculation: Stub,
  ArchitectureDiagram: Stub,
  MermaidDiagram: Stub,
  TradeOffTable: Stub,
  PracticeQuestion: Stub,
  ExpandableAnswer: Stub,
  KeyTakeaways: Stub,
  pre: Stub,
};

/**
 * Single-file MDX check that mirrors production rendering closely:
 * evaluate (not just compile) the lesson body like src/lib/mdx.tsx does,
 * then render it to static markup to surface runtime errors (undefined
 * expressions etc.) that only appear at build time.
 *
 * Usage: tsx scripts/check-lesson.mts <file.mdx> [more...]
 */
async function main() {
  const files = process.argv.slice(2);
  if (files.length === 0) {
    console.error("Usage: tsx scripts/check-lesson.mts <file.mdx> [more...]");
    process.exit(1);
  }

  let failures = 0;
  for (const file of files) {
    const resolved = path.resolve(process.cwd(), file);
    if (!fs.existsSync(resolved)) {
      console.error(`${file}: file not found`);
      failures++;
      continue;
    }
    const raw = fs.readFileSync(resolved, "utf-8");
    const parsed = matter(raw);
    try {
      const { default: Content } = await evaluate(parsed.content, {
        ...(runtime as Parameters<typeof evaluate>[1]),
        remarkPlugins: [remarkGfm, remarkMermaid],
        rehypePlugins: [
          rehypeSlug,
          [
            rehypePrettyCode,
            {
              theme: { light: "github-light", dark: "github-dark-dimmed" },
              keepBackground: false,
            },
          ],
        ],
        useMDXComponents: () => mdxComponents as never,
      });
      const { renderToStaticMarkup } = await import("react-dom/server");
      renderToStaticMarkup(
        createElement(Content as never, { components: mdxComponents }),
      );
      console.log(`OK ${file}`);
    } catch (err) {
      failures++;
      const message = err instanceof Error ? err.message : String(err);
      const anyErr = err as { place?: { line?: number; column?: number } };
      const place = anyErr.place?.line
        ? ` (line ${anyErr.place.line}, col ${anyErr.place.column ?? "?"})`
        : "";
      console.error(`FAIL ${file}${place}: ${message}`);
    }
  }
  process.exit(failures > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
