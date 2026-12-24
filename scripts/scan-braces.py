"""Scan MDX files for stray `{...}` expressions that would fail MDX evaluation.

Heuristic: report `{`-groups that appear outside fenced code blocks, outside
inline code spans, and outside JSX attribute expressions (`={...}` or ={`...`}),
where the content looks like identifiers/numbers rather than a deliberate
expression (true JS expressions in lesson sources are rare; almost all prose
braces are set notation or URL path params).
"""
import os
import re
import sys

CONTENT = "content"


def scan_file(path):
    hits = []
    in_fence = False
    fence_char = ""
    for lineno, raw in enumerate(open(path), 1):
        line = raw.rstrip("\n")
        stripped = line.strip()
        if stripped.startswith("```") or stripped.startswith("~~~"):
            marker = stripped[:3]
            if not in_fence:
                in_fence, fence_char = True, marker
            elif marker == fence_char:
                in_fence, fence_char = False, ""
            continue
        if in_fence:
            continue
        # Remove inline code spans (backticks) - content is literal there.
        work = re.sub(r"`[^`]*`", "CODE", line)
        # Remove JSX attribute expressions: ={...} and ={`...`}
        work = re.sub(r"=\{`[^`]*`\}", "=EXPR", work)
        work = re.sub(r"=\{[^{}]*\}", "=EXPR", work)
        # Remaining brace groups
        for m in re.finditer(r"\{([^{}]*)\}", work):
            inner = m.group(1).strip()
            if not inner:
                continue
            # Numeric or pure-punctuation content evaluates fine or is inert.
            if re.fullmatch(r"[-+*/%(). 0-9eE]*", inner):
                continue
            # Deliberate props like {1}, {"..."} are quoted or numeric.
            if inner.startswith('"') or inner.startswith("'"):
                continue
            hits.append((lineno, line.strip()[:150]))
    return hits


def main():
    total = 0
    for root, dirs, files in os.walk(CONTENT):
        dirs[:] = [d for d in dirs if d != "node_modules"]
        for name in sorted(files):
            if name.endswith(".mdx"):
                p = os.path.join(root, name)
                hits = scan_file(p)
                for lineno, text in hits:
                    print(f"{p}:{lineno}: {text}")
                    total += 1
    print(f"total suspicious braces: {total}")


if __name__ == "__main__":
    main()
