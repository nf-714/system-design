import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { compile } from "@mdx-js/mdx";
import remarkGfm from "remark-gfm";
import rehypeSlug from "rehype-slug";
import rehypePrettyCode from "rehype-pretty-code";
import { z } from "zod";
import { remarkMermaid } from "../src/lib/remark-mermaid.js";

const CONTENT_ROOT = path.join(process.cwd(), "content");
const MANIFEST_PATH = path.join(CONTENT_ROOT, "curriculum.json");

const FrontmatterSchema = z.object({
  title: z.string().min(1),
  description: z.string().min(10),
  module: z.string().min(1),
  order: z.number().int().positive(),
  difficulty: z.enum(["beginner", "intermediate", "advanced"]),
  readingTime: z.number().int().positive(),
  prerequisites: z.array(z.string()),
  tags: z.array(z.string()).min(1),
  kind: z.enum(["concept", "case-study", "interview"]).optional(),
  origin: z.enum(["newly-authored", "source-derived", "expanded"]),
});

const ManifestSchema = z.object({
  courseTitle: z.string().min(1),
  courseSubtitle: z.string().min(1),
  modules: z.array(
    z.object({
      slug: z.string().min(1),
      order: z.number().int().positive(),
      title: z.string().min(1),
      shortTitle: z.string().min(1),
      description: z.string().min(1),
      estimatedHours: z.number().positive(),
      lessons: z.array(z.string().min(1)),
    }),
  ),
});

const SUPPORTED_MERMAID_HEADERS = [
  "flowchart",
  "graph",
  "sequenceDiagram",
  "stateDiagram-v2",
  "stateDiagram",
  "classDiagram",
  "erDiagram",
  "xychart-beta",
];

function extractMermaidBlocks(mdxBody: string): string[] {
  const blocks: string[] = [];
  const fenceRegex = /```mermaid\s*\n([\s\S]*?)```/g;
  let match: RegExpExecArray | null;
  while ((match = fenceRegex.exec(mdxBody)) !== null) {
    blocks.push(match[1].trim());
  }
  const propRegex = /<ArchitectureDiagram[^>]*chart=\{`([\s\S]*?)`\}[^>]*>/g;
  while ((match = propRegex.exec(mdxBody)) !== null) {
    blocks.push(match[1].trim());
  }
  return blocks;
}

function validateMermaidBlock(block: string, fileLabel: string, errors: string[]) {
  if (!block) {
    errors.push(`${fileLabel}: Empty Mermaid diagram block`);
    return;
  }

  const firstLine = block
    .split(/\r?\n/)
    .map((l) => l.trim())
    .find((l) => l.length > 0 && !l.startsWith("%%"));

  if (!firstLine) {
    errors.push(`${fileLabel}: Mermaid block contains only comments`);
    return;
  }

  const hasValidHeader = SUPPORTED_MERMAID_HEADERS.some(
    (h) => firstLine === h || firstLine.startsWith(`${h} `),
  );
  if (!hasValidHeader) {
    errors.push(
      `${fileLabel}: Unsupported or invalid Mermaid diagram header "${firstLine}"`,
    );
  }

  // Check for HTML tags inside Mermaid labels which can break rendering
  if (/<br\s*\/?>|<\/?(b|i|strong|em|div|span)\b/i.test(block)) {
    errors.push(
      `${fileLabel}: Avoid raw HTML tags inside Mermaid labels: "${firstLine}"`,
    );
  }

  // Check unquoted special characters in flowchart node labels like id[Label (foo)]
  if (firstLine.startsWith("flowchart") || firstLine.startsWith("graph")) {
    const lines = block.split(/\r?\n/);
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("%%")) continue;
      // Match node[text] where text is not quoted and contains ( or )
      const bracketMatch = trimmed.match(/\b[A-Za-z0-9_-]+\[([^"\]\n]+)\]/g);
      if (bracketMatch) {
        for (const nodeToken of bracketMatch) {
          if (/[()]/.test(nodeToken)) {
            errors.push(
              `${fileLabel}: Unquoted parentheses in Mermaid node label (${nodeToken}) — quote it as id["Label (...)"]`,
            );
          }
        }
      }
    }
  }
}

function countWords(mdxBody: string): number {
  const cleaned = mdxBody
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return cleaned ? cleaned.split(" ").length : 0;
}

async function main() {
  const strictCoverage = process.argv.includes("--strict");
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!fs.existsSync(MANIFEST_PATH)) {
    console.error("Missing content/curriculum.json");
    process.exit(1);
  }

  const manifest = ManifestSchema.parse(
    JSON.parse(fs.readFileSync(MANIFEST_PATH, "utf-8")),
  );

  // Collect ordered lesson IDs for prerequisite checks
  const orderedLessonIds: string[] = [];
  const lessonOrderIndex = new Map<string, number>();
  const slugToIds = new Map<string, string[]>();

  let globalIndex = 0;
  for (const mod of manifest.modules) {
    for (const lessonSlug of mod.lessons) {
      const id = `${mod.slug}/${lessonSlug}`;
      orderedLessonIds.push(id);
      lessonOrderIndex.set(id, globalIndex++);
      const list = slugToIds.get(lessonSlug) ?? [];
      list.push(id);
      slugToIds.set(lessonSlug, list);
    }
  }

  let compiledFiles = 0;
  let totalMermaidBlocks = 0;
  let missingLessons = 0;

  // Check for orphan folders or files
  const moduleSlugSet = new Set(manifest.modules.map((m) => m.slug));
  for (const entry of fs.readdirSync(CONTENT_ROOT, { withFileTypes: true })) {
    if (entry.isDirectory() && !moduleSlugSet.has(entry.name)) {
      warnings.push(`Unindexed directory in content/: ${entry.name}`);
    }
  }

  for (const mod of manifest.modules) {
    const modDir = path.join(CONTENT_ROOT, mod.slug);
    if (!fs.existsSync(modDir)) {
      if (strictCoverage) {
        errors.push(`Missing module directory: content/${mod.slug}`);
      } else {
        warnings.push(`Missing module directory: content/${mod.slug}`);
      }
      continue;
    }

    // Check module index.mdx
    const indexPath = path.join(modDir, "index.mdx");
    if (!fs.existsSync(indexPath)) {
      errors.push(`Missing module overview: content/${mod.slug}/index.mdx`);
    } else {
      const raw = fs.readFileSync(indexPath, "utf-8");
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
        compiledFiles++;
      } catch (err) {
        errors.push(
          `content/${mod.slug}/index.mdx MDX compile error: ${err instanceof Error ? err.message : String(err)}`,
        );
      }
    }

    const expectedSet = new Set([...mod.lessons.map((l) => `${l}.mdx`), "index.mdx"]);
    for (const file of fs.readdirSync(modDir)) {
      if (file.endsWith(".mdx") && !expectedSet.has(file)) {
        errors.push(`Orphan MDX file not in curriculum.json: content/${mod.slug}/${file}`);
      }
    }

    for (let idx = 0; idx < mod.lessons.length; idx++) {
      const lessonSlug = mod.lessons[idx];
      const filePath = path.join(modDir, `${lessonSlug}.mdx`);
      const fileLabel = `content/${mod.slug}/${lessonSlug}.mdx`;

      if (!fs.existsSync(filePath)) {
        missingLessons++;
        if (strictCoverage) {
          errors.push(`Missing lesson file: ${fileLabel}`);
        }
        continue;
      }

      const raw = fs.readFileSync(filePath, "utf-8");
      const parsed = matter(raw);

      const fmResult = FrontmatterSchema.safeParse(parsed.data);
      if (!fmResult.success) {
        errors.push(
          `${fileLabel}: Invalid frontmatter: ${fmResult.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ")}`,
        );
      } else {
        if (fmResult.data.module !== mod.slug) {
          errors.push(
            `${fileLabel}: Frontmatter module "${fmResult.data.module}" does not match directory "${mod.slug}"`,
          );
        }
        if (fmResult.data.order !== idx + 1) {
          errors.push(
            `${fileLabel}: Frontmatter order ${fmResult.data.order} does not match manifest order ${idx + 1}`,
          );
        }

        const currentPos = lessonOrderIndex.get(`${mod.slug}/${lessonSlug}`) ?? 0;
        for (const prereq of fmResult.data.prerequisites) {
          const resolvedId = lessonOrderIndex.has(prereq)
            ? prereq
            : slugToIds.get(prereq)?.[0];
          if (!resolvedId) {
            errors.push(`${fileLabel}: Unresolved prerequisite "${prereq}"`);
          } else {
            const prereqPos = lessonOrderIndex.get(resolvedId) ?? 0;
            if (prereqPos >= currentPos) {
              errors.push(
                `${fileLabel}: Prerequisite "${prereq}" does not precede this lesson in curriculum order`,
              );
            }
          }
        }
      }

      // Check prohibited placeholder strings
      if (/\b(TODO|FIXME|TBD|COMING SOON|PLACEHOLDER)\b/i.test(parsed.content)) {
        errors.push(`${fileLabel}: Contains placeholder marker (TODO/FIXME/TBD/placeholder)`);
      }

      // Check MDX compilation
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
        compiledFiles++;
      } catch (err) {
        errors.push(
          `${fileLabel}: MDX compile error: ${err instanceof Error ? err.message : String(err)}`,
        );
      }

      // Check Mermaid diagrams
      const mermaidBlocks = extractMermaidBlocks(parsed.content);
      totalMermaidBlocks += mermaidBlocks.length;
      if (mermaidBlocks.length === 0) {
        errors.push(`${fileLabel}: Missing Mermaid architecture diagram`);
      }
      for (const block of mermaidBlocks) {
        validateMermaidBlock(block, fileLabel, errors);
      }

      // Check knowledge checks & takeaways
      if (!/<PracticeQuestion\b/.test(parsed.content) || !/<ExpandableAnswer\b/.test(parsed.content)) {
        errors.push(`${fileLabel}: Missing <PracticeQuestion> or <ExpandableAnswer>`);
      }
      if (!/<KeyTakeaways\b/.test(parsed.content)) {
        errors.push(`${fileLabel}: Missing <KeyTakeaways>`);
      }

      // Check substantive word count
      const words = countWords(parsed.content);
      const minWords = mod.slug === "09-case-studies" ? 1300 : 750;
      if (words < minWords) {
        errors.push(
          `${fileLabel}: Content too short (${words} words; expected at least ${minWords} words for substantive depth)`,
        );
      }
    }
  }

  console.log(
    `Verified ${compiledFiles} MDX files (${totalMermaidBlocks} Mermaid diagrams). Missing lessons: ${missingLessons}.`,
  );

  if (warnings.length > 0) {
    console.warn(`Warnings (${warnings.length}):`);
    for (const w of warnings.slice(0, 20)) console.warn(`  - ${w}`);
  }

  if (errors.length > 0) {
    console.error(`Verification failed with ${errors.length} error(s):`);
    for (const e of errors) console.error(`  - ${e}`);
    process.exit(1);
  }

  console.log("Content verification passed.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
