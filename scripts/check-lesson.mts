import fs from "node:fs";
import path from "node:path";
import { compile } from "@mdx-js/mdx";
import matter from "gray-matter";
import remarkGfm from "remark-gfm";
import rehypeSlug from "rehype-slug";
import rehypePrettyCode from "rehype-pretty-code";
import { remarkMermaid } from "../src/lib/remark-mermaid.js";

/**
 * Fast single-file MDX compile check.
 * Usage: tsx scripts/check-lesson.mts content/<course>/<module>/<lesson>.mdx [more files...]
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
      await compile(parsed.content, {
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
      });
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
