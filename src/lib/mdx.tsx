import { evaluate } from "@mdx-js/mdx";
import * as runtime from "react/jsx-runtime";
import remarkGfm from "remark-gfm";
import rehypeSlug from "rehype-slug";
import rehypePrettyCode from "rehype-pretty-code";
import type { Options as PrettyCodeOptions } from "rehype-pretty-code";
import { remarkMermaid } from "./remark-mermaid";
import { remarkPixel } from "./remark-pixel";
import { remarkCalculation } from "./remark-calculation";
import { mdxComponents } from "@/components/mdx/mdx-components";

const prettyCodeOptions: PrettyCodeOptions = {
  theme: {
    light: "github-light",
    dark: "github-dark-dimmed",
  },
  keepBackground: false,
  defaultLang: {
    block: "text",
  },
};

export async function renderMdxContent(source: string) {
  const { default: Content } = await evaluate(source, {
    ...(runtime as Parameters<typeof evaluate>[1]),
    remarkPlugins: [remarkGfm, remarkMermaid, remarkPixel, remarkCalculation],
    rehypePlugins: [rehypeSlug, [rehypePrettyCode, prettyCodeOptions]],
    useMDXComponents: () => mdxComponents,
  });

  return <Content components={mdxComponents} />;
}
