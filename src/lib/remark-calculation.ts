import { visit } from "unist-util-visit";
import type { List, Paragraph, PhrasingContent, Root } from "mdast";

/**
 * Lays out the arithmetic inside <Calculation> one sum per row. Markdown joins
 * the lines of a paragraph, which runs separate sums together. This puts each
 * line back on its own row and splits it into label, working and result.
 * It only regroups the text: every character of a sum is still rendered.
 */

type Inline = PhrasingContent;
type Line = { nodes: Inline[]; indent: number };
type Segment = { op: string; nodes: Inline[] };

const text = (value: string): Inline => ({ type: "text", value });

function plain(nodes: Inline[]): string {
  return nodes
    .map((node) =>
      "value" in node ? node.value : "children" in node ? plain(node.children as Inline[]) : "",
    )
    .join("");
}

function element(name: string, className: string, children: unknown[]) {
  return {
    type: name === "div" ? "mdxJsxFlowElement" : "mdxJsxTextElement",
    name,
    attributes: [{ type: "mdxJsxAttribute", name: "className", value: className }],
    children,
  };
}

function trim(nodes: Inline[]): Inline[] {
  const out = [...nodes];
  const first = out[0];
  if (first?.type === "text") out[0] = text(first.value.trimStart());
  const last = out.at(-1);
  if (last?.type === "text") out[out.length - 1] = text(last.value.trimEnd());
  return out.filter((node) => node.type !== "text" || node.value !== "");
}

function splitLines(paragraph: Paragraph, source: string[]): Line[] {
  const start = paragraph.position?.start;
  const lines: Inline[][] = [[]];
  // Line breaks inside bold or code stay put, so count them for the indent.
  const numbers = [start?.line ?? 1];
  let current = numbers[0];
  for (const node of paragraph.children) {
    if (node.type === "break") {
      lines.push([]);
      numbers.push(++current);
      continue;
    }
    if (node.type !== "text") {
      lines.at(-1)!.push(node);
      current = node.position?.end.line ?? current;
      continue;
    }
    node.value.split("\n").forEach((part, index) => {
      if (index > 0) {
        lines.push([]);
        numbers.push(++current);
      }
      if (part) lines.at(-1)!.push(text(part));
    });
  }
  return lines
    .map((nodes, index) => ({
      nodes: trim(nodes),
      indent:
        index === 0
          ? (start?.column ?? 1) - 1
          : (source[numbers[index] - 1] ?? "").search(/\S|$/),
    }))
    .filter((line) => line.nodes.length > 0);
}

const LEADING_OPERATOR = /^(=|≈|->|→|×|÷|\+|x )\s*/;

/** Splits on operators that stand between spaces and outside brackets. */
function splitOn(nodes: Inline[], operators: RegExp): Segment[] {
  const segments: Segment[] = [{ op: "", nodes: [] }];
  let depth = 0;
  nodes.forEach((node, nodeIndex) => {
    if (node.type !== "text") {
      segments.at(-1)!.nodes.push(node);
      return;
    }
    let from = 0;
    for (let i = 0; i < node.value.length; i++) {
      const char = node.value[i];
      if ("([{".includes(char)) depth++;
      else if (")]}".includes(char)) depth = Math.max(0, depth - 1);
      if (depth > 0) continue;
      const match = operators.exec(node.value.slice(i));
      const spaced = i === 0 ? nodeIndex === 0 || char === " " : /\s/.test(node.value[i - 1]);
      if (!match || !spaced) continue;
      if (i > from) segments.at(-1)!.nodes.push(text(node.value.slice(from, i)));
      segments.push({ op: match[1], nodes: [] });
      i += match[0].length - 1;
      from = i + 1;
    }
    if (from < node.value.length) segments.at(-1)!.nodes.push(text(node.value.slice(from)));
  });
  return segments
    .map((segment) => ({ ...segment, nodes: trim(segment.nodes) }))
    .filter((segment) => segment.op || segment.nodes.length > 0);
}

const splitSteps = (nodes: Inline[]) => splitOn(nodes, /^\s*(->|→)(?:\s|$)/);
const splitEquals = (nodes: Inline[]) => splitOn(nodes, /^\s*(=|≈)(?:\s|$)/);

function isSum(nodes: Inline[]): boolean {
  if (LEADING_OPERATOR.test(plain(nodes))) return true;
  const [before, ...after] = splitEquals(splitSteps(nodes)[0]?.nodes ?? []);
  if (!before || after.length === 0) return false;
  const label = plain(before.nodes).replace(/\([^)]*\)/g, "").replace(/vs\./g, "vs");
  const clause = /[,;:]\s+[a-z]+\s+[a-z]/;
  return (
    label.length <= 100 &&
    !/[.!?;]\s/.test(label) &&
    !clause.test(label) &&
    // "t=3 App writes A = 5" is a moment in a timeline, not a sum.
    !/^t(\s?=|$)/.test(label) &&
    !after.slice(0, -1).some((segment) => clause.test(plain(segment.nodes))) &&
    /\d/.test(plain(after[0].nodes)) &&
    // A sentence that happens to contain a sum reads better as a sentence.
    !/[.!?]\s+[A-Z][a-z]+ [a-z]/.test(plain(nodes))
  );
}

/** Gives "N = 3 nodes, Q = 2" a row for each value. */
function splitValues(row: Line): Line[] {
  if (!isSum(row.nodes)) return [row];
  const rows: Line[] = [{ ...row, nodes: [] }];
  for (const node of row.nodes) {
    if (node.type !== "text") {
      rows.at(-1)!.nodes.push(node);
      continue;
    }
    const parts = node.value.split(/(?<=,)\s+(?=[A-Za-z_]\w{0,15}(?:\([^)]*\))?\s+[=≈]\s)/);
    parts.forEach((part, index) => {
      if (index > 0) rows.push({ ...row, nodes: [] });
      rows.at(-1)!.nodes.push(text(part));
    });
  }
  return rows;
}

const openBrackets = (value: string) =>
  (value.match(/[([]/g)?.length ?? 0) - (value.match(/[)\]]/g)?.length ?? 0);

/** Whether a source line carries on the sentence above rather than starting a row. */
function continues(previous: Line, line: Line, row: Line): boolean {
  const before = plain(previous.nodes);
  const now = plain(line.nodes);
  if (/^---.*---$/.test(before)) return false;
  if (openBrackets(plain(row.nodes)) > 0) return true;
  if (LEADING_OPERATOR.test(now)) return false;
  if (/[:.!?]$/.test(before)) return false;
  if (/(,|;|—|–|-|=|≈|->|→|×|÷|\+|\b(?:a|an|the|of|to|and|or|for|in|on|at|by|with|is|are|per|from))$/.test(before))
    return true;
  if (isSum(line.nodes) && isSum(row.nodes)) return false;
  if (/^[a-z]/.test(now)) return true;
  if (line.indent !== previous.indent || isSum(line.nodes) || isSum(row.nodes)) return false;
  return before.length >= 50 && !/^[^.]{1,40}:(\s|$)/.test(now);
}

function joinWrapped(lines: Line[]): Line[] {
  const rows: Line[] = [];
  lines.forEach((line, index) => {
    const row = rows.at(-1);
    if (row && continues(lines[index - 1], line, row)) {
      row.nodes = [...row.nodes, text(" "), ...line.nodes];
    } else {
      rows.push({ ...line });
    }
  });
  return rows;
}

/** Splits "Label: 10 x 5" into its label and its working. */
function splitLabel(nodes: Inline[]): { label: Inline[]; working: Inline[] } {
  const value = plain(nodes);
  for (const [index, node] of nodes.entries()) {
    if (node.type !== "text") continue;
    const match = /:\s+(?=[\d(~$]|(?:ceil|floor|max|min)\()/.exec(node.value);
    const last = index === nodes.length - 1;
    const beforeCode = last ? null : /:\s+$/.exec(node.value);
    const cut = match ?? (nodes[index + 1]?.type === "inlineCode" ? beforeCode : null);
    if (!cut) continue;
    return {
      label: [...nodes.slice(0, index), text(node.value.slice(0, cut.index + 1))],
      working: trim([text(node.value.slice(cut.index + 1)), ...nodes.slice(index + 1)]),
    };
  }
  const words = value.replace(/\([^)]*\)/g, "").match(/[A-Za-z_]{2,}/g) ?? [];
  const arithmetic = /\d\S*(\s+\S+)?\s+[×÷x*/+−-]\s+[\d(]/.test(value.replace(/^[^\d]*/, ""));
  return words.length === 0 || (arithmetic && /^[\d(~$]/.test(value))
    ? { label: [], working: nodes }
    : { label: nodes, working: [] };
}

/** Moves the explanation after a result, "(like this)" or ", like this", out of it. */
function splitRemark(nodes: Inline[]): { value: Inline[]; remark: Inline[] } {
  for (const [index, node] of nodes.entries()) {
    if (node.type !== "text") continue;
    const at = node.value.search(index === 0 ? /\S(?:\s+[(–—]|[,;:]\s+[a-z])/ : /\s*[(–—]|[,;:]\s+[a-z]/);
    if (at < 0) continue;
    const cut = index === 0 ? at + 1 : at;
    return {
      value: trim([...nodes.slice(0, index), text(node.value.slice(0, cut))]),
      remark: trim([text(node.value.slice(cut)), ...nodes.slice(index + 1)]),
    };
  }
  return { value: nodes, remark: [] };
}

function mathLine(segments: Segment[], hasResult: boolean) {
  const children: unknown[] = [];
  segments.forEach((segment, index) => {
    const isResult = hasResult && index === segments.length - 1;
    const { value, remark } = isResult
      ? splitRemark(segment.nodes)
      : { value: segment.nodes, remark: [] };
    const operator = segment.op ? [text(value.length ? `${segment.op} ` : segment.op)] : [];
    if (index > 0) children.push(text(" "));
    children.push(element("span", isResult ? "calc-result" : "calc-working", [...operator, ...value]));
    if (remark.length) children.push(text(" "), element("span", "calc-remark", remark));
  });
  return element("div", "calc-math", children);
}

function sum(nodes: Inline[]) {
  const children: unknown[] = [];
  splitSteps(nodes).forEach((step) => {
    const segments = splitEquals(step.nodes);
    const hasResult = segments.some((segment) => segment.op);
    if (step.op) {
      if (segments[0] && !segments[0].op) segments[0].op = step.op;
      else segments.unshift({ op: step.op, nodes: [] });
      children.push(mathLine(segments, hasResult));
      return;
    }
    const first = segments[0];
    if (first && !first.op) {
      const { label, working } = splitLabel(first.nodes);
      if (label.length) children.push(element("div", "calc-label", label));
      if (working.length) first.nodes = working;
      else segments.shift();
    }
    if (segments.length) children.push(mathLine(segments, hasResult));
  });
  return children;
}

/** Markdown reads "+ 5 ms" as a bullet, which drops the plus from the sum. */
function restorePlusSigns(box: Root, source: string[]) {
  visit(box, "list", (list: List, index, parent) => {
    const start = list.position?.start;
    if (!parent || typeof index !== "number" || !start) return;
    if (source[start.line - 1]?.[start.column - 1] !== "+") return;
    const blocks = list.children.flatMap((item) => {
      const first = item.children[0];
      if (first?.type === "paragraph") first.children.unshift(text("+ "));
      return item.children;
    });
    parent.children.splice(index, 1, ...blocks);
    return index;
  });
}

/** Sums written as code still need splitting into working and result. */
function unwrapCodeSums(paragraph: Paragraph) {
  const nodes: Inline[] = [];
  for (const node of paragraph.children) {
    const isCodeSum = node.type === "inlineCode" && /\d.*\s[=≈]\s.*\d/.test(node.value);
    const next = isCodeSum ? text(node.value) : node;
    const last = nodes.at(-1);
    // Joined with its neighbours so "Label: " and the sum are read together.
    if (last?.type === "text" && next.type === "text") {
      nodes[nodes.length - 1] = { ...last, value: last.value + next.value };
    } else {
      nodes.push(next);
    }
  }
  paragraph.children = nodes;
}

export function remarkCalculation() {
  return (tree: Root, file: { value: unknown }) => {
    const source = String(file.value).split("\n");
    visit(tree, (node) => {
      const box = node as unknown as { type: string; name?: string };
      if (box.type !== "mdxJsxFlowElement" || box.name !== "Calculation") return;
      restorePlusSigns(node as unknown as Root, source);
      visit(node as unknown as Root, "paragraph", (paragraph, index, parent) => {
        if (!parent || typeof index !== "number") return;
        unwrapCodeSums(paragraph);
        const rows = joinWrapped(splitLines(paragraph, source)).flatMap(splitValues);
        const base = Math.min(...rows.map((row) => row.indent));
        const built: { nested: boolean; heading: boolean; children: unknown[] }[] = [];
        for (const row of rows) {
          const value = plain(row.nodes);
          const previous = built.at(-1);
          if (previous && !previous.heading && LEADING_OPERATOR.test(value)) {
            previous.children.push(...sum(row.nodes));
            continue;
          }
          const heading = /:$|^---.*---$/.test(value);
          built.push({
            nested: built.length > 0 && row.indent > base,
            heading,
            children:
              !heading && isSum(row.nodes)
                ? sum(row.nodes)
                : [element("div", heading ? "calc-heading" : "calc-note", row.nodes)],
          });
        }
        const elements = built.map((row) =>
          element("div", row.nested ? "calc-row calc-nested" : "calc-row", row.children),
        );
        parent.children.splice(index, 1, ...(elements as unknown as Paragraph[]));
        return index + elements.length;
      });
    });
  };
}
