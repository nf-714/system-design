import { visit } from "unist-util-visit";
import type { Root, Code } from "mdast";
import { parsePixelScene } from "./pixel-scene";

/**
 * Turns ```pixel blocks into <PixelDiagram scene="..." />. Parsing here means a
 * mistake in a diagram fails the build and verify:content, not the page.
 */
export function remarkPixel() {
  return (tree: Root) => {
    visit(tree, "code", (node: Code, index, parent) => {
      if (!parent || typeof index !== "number" || node.lang !== "pixel") return;
      const element = {
        type: "mdxJsxFlowElement",
        name: "PixelDiagram",
        attributes: [
          {
            type: "mdxJsxAttribute",
            name: "scene",
            value: JSON.stringify(parsePixelScene(node.value)),
          },
        ],
        children: [],
      };
      parent.children.splice(index, 1, element as unknown as Code);
    });
  };
}
