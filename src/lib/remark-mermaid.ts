import { visit } from "unist-util-visit";
import type { Root, Code } from "mdast";

interface MdxJsxAttribute {
  type: "mdxJsxAttribute";
  name: string;
  value: string;
}

interface MdxJsxFlowElement {
  type: "mdxJsxFlowElement";
  name: string;
  attributes: MdxJsxAttribute[];
  children: [];
}

/**
 * Remark plugin that converts fenced ```mermaid code blocks into
 * <MermaidDiagram chart="..." /> JSX elements before rehype-pretty-code runs.
 */
export function remarkMermaid() {
  return (tree: Root) => {
    visit(tree, "code", (node: Code, index, parent) => {
      if (!parent || typeof index !== "number") return;
      if (node.lang?.toLowerCase() !== "mermaid") return;

      const jsxNode: MdxJsxFlowElement = {
        type: "mdxJsxFlowElement",
        name: "MermaidDiagram",
        attributes: [
          {
            type: "mdxJsxAttribute",
            name: "chart",
            value: node.value,
          },
        ],
        children: [],
      };

      parent.children.splice(index, 1, jsxNode as unknown as Code);
    });
  };
}
