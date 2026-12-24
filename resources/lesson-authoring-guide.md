# Lesson Authoring Guide — Engineering Curriculum

This guide defines how lessons are written for the self-hosted engineering
curriculum (courses live under `content/<course-slug>/`). Read it fully before
writing any lesson. Every rule here is enforced by
`npm run verify:content` (which now EVALUATES each MDX exactly like the
production build) and by `npx tsx scripts/check-lesson.mts <file>`.

## 1. File layout

```
content/<course-slug>/<module-slug>/
  index.mdx          # module overview (short: what the module covers)
  <lesson-slug>.mdx  # one file per lesson, slug must match curriculum.json
```

The module's lesson order and slugs come from
`content/<course-slug>/curriculum.json`. NEVER rename, add, or reorder lesson
slugs. Never edit curriculum.json.

## 2. Lesson frontmatter (exact fields, all required unless noted)

```yaml
---
title: "Descriptive Lesson Title"
description: "One or two sentences describing what the learner will understand."
module: "<module-slug>"           # MUST equal the directory name
order: <n>                        # MUST equal the lesson position in the manifest
difficulty: "beginner"|"intermediate"|"advanced"
readingTime: <12-20>               # integer minutes, match actual length
prerequisites: ["earlier-lesson-slug", ...]   # slugs only, MUST appear earlier in the same course
tags: ["at", "least", "one"]
kind: "concept"|"case-study"|"interview"
origin: "source-derived"          # for book-derived lessons; "newly-authored" for original ones
---
```

- `prerequisites` must reference lessons that exist EARLIER in the same
  course manifest (verification fails otherwise). 2-4 prerequisites is right.
  If a topic depends on the other course, mention it in prose with a link like
  `/courses/system-design/05-distributed-systems/cap-theorem` instead — never
  put cross-course slugs in `prerequisites`.

## 3. Lesson structure (sections in this order)

1. `## Learning Objectives` — 3-5 bullets, "After completing this lesson you
   will be able to..."
2. `## Introduction` — plain-language intro, why the concept exists, where it
   appears in real systems.
3. `## The Problem Before the Solution` — a realistic engineering problem that
   the technology solves. No technology-first lessons.
4. `## First-Principles Explanation` — the mechanics, with `###` subsections.
   Define terms. Beginner-to-advanced progression.
5. `## Practical Worked Examples` — concrete numbers: sample inputs/outputs,
   capacity math, request/response pairs. Use `<Calculation>` for numeric
   walkthroughs (show every step; the numbers must be arithmetically correct).
6. `## Step-by-Step Walkthrough` — how an engineer reasons from the problem to
   the design; include at least one architecture diagram here.
7. `## Engineering Trade-offs` — use `<TradeOffTable>` plus prose: advantages,
   disadvantages, operational consequences.
8. `## Real-World Engineering Context` — connect to recognizable systems
   (Netflix, Kafka, Postgres, DynamoDB, Google...). Clearly separate verified
   real-world facts from hypothetical teaching architectures.
9. Code where useful (` ```ts `, ` ```sql `, ` ```python ` fenced blocks):
   short, readable, with a sentence on inputs/outputs and limitations.
10. `## Common Mistakes and Misconceptions` — use `<Warning>` callouts; explain
    why naive approaches fail.
11. `## Failure Scenarios` — what breaks in production, how to detect and
    recover (integrate into other sections if it fits better).
12. `## Knowledge Checks` — AT LEAST 2 `<PracticeQuestion>` blocks, each with
    an `<ExpandableAnswer>` containing REASONING, not just the answer. Mix
    mcq / conceptual / scenario / exercise types.
13. `## Key Takeaways` — a single `<KeyTakeaways>` component with 4-6 bullets.

Minimum length: 750 words of prose (1,300 for case-study lessons). Substantive
teaching, not bullet-point summaries. Verify word count with:
`python3 -c "import re,sys; t=open(sys.argv[1]).read(); b=t.split('---',2)[2]; b=re.sub(r'\`\`\`[\s\S]*?\`\`\`',' ',b); print(len(b.split()))" FILE`
(rough check; verify:content is authoritative).

## 4. Components available (JSX in MDX)

```mdx
<Callout type="info" title="Optional title">Info text...</Callout>
<Warning title="Common mistake">Warning text...</Warning>
<Calculation title="Title" summary="One-line summary">
Multi-line calculation steps, plain text inside.
</Calculation>
<WorkedExample title="Title">Worked example text</WorkedExample>

<ArchitectureDiagram
  title="Caption title"
  caption="One-sentence explanation of the diagram."
  chart={`
flowchart LR
  A["Client"] --> B["API"]
`}
/>

<TradeOffTable
  caption="One-sentence framing."
  headers={["Approach", "Pros", "Cons"]}
  rows={[
    ["A", "pro", "con"],
    ["B", "pro", "con"],
  ]}
/>

<PracticeQuestion
  number={1}
  type="mcq"
  difficulty="intermediate"
  prompt="Question text (use single quotes inside, never double quotes)?"
  options={["Option A", "Option B", "Option C", "Option D"]}
  correctIndex={1}
>
  <ExpandableAnswer title="Show Answer & Reasoning">
    <p>Reasoning with <strong>bold</strong> and <code>inline code</code>.</p>
  </ExpandableAnswer>
</PracticeQuestion>

<PracticeQuestion
  number={2}
  type="scenario"
  difficulty="advanced"
  prompt="Open question?"
>
  <ExpandableAnswer title="Show Answer & Reasoning">
    <p>Answer...</p>
  </ExpandableAnswer>
</PracticeQuestion>

<KeyTakeaways
  points={[
    "Takeaway one.",
    "Takeaway two.",
  ]}
/>
```

PracticeQuestion types: `mcq` (with options + correctIndex), `conceptual`,
`scenario`, `exercise`. Keep prompt strings on double quotes OUTSIDE, single
quotes inside.

Mermaid may also be used as a plain fenced block:

````mdx
```mermaid
flowchart TD
  A["Node label"] --> B["Other"]
```
````

## 5. Mermaid rules (verification enforces)

- Allowed diagram types ONLY: `flowchart`, `graph`, `sequenceDiagram`,
  `stateDiagram-v2`, `stateDiagram`, `classDiagram`, `erDiagram`,
  `xychart-beta`.
- Always QUOTE node labels containing parentheses or special characters:
  `A["Service (async)"]` not `A[Service (async)]`.
- NO HTML tags inside labels (`<br/>`, `<b>`... are rejected).
- No `direction` inside subgraphs unless verified; prefer flat diagrams.
- Every lesson needs at least one mermaid diagram (`ArchitectureDiagram`
  with a chart prop or a fenced ```mermaid block).

## 6. MDX syntax traps — these caused every previous build failure

**Never write raw `<` or `>` in prose.** MDX parses them as HTML/JSX tags.

- BAD: `W + R <= 3`, `p99 < 50 ms`, `A <-> B`, `Map<String, String>`,
  `R1 <- read`, `x-->` arrows in prose.
- GOOD: `` `p99 < 50 ms` `` (backticks) in plain markdown text.
- Inside JSX component children (`<Calculation>...`, `<ExpandableAnswer>
  ...`, `<TradeOffTable>` rows, any `<Component>` block), even backticks do
  NOT protect you: use `&lt;` and `&gt;` — e.g. `W + R &lt;= 3`.
- Inside fenced code blocks (```ts etc.) `<` and `>` are safe.

**Never write raw `{` or `}` in prose.** MDX evaluates `{expr}` as JavaScript.

- BAD: `{W1, W2}`, `/users/{id}`, `{profile, version: 12}` in prose or
  component children.
- GOOD: escape as `\{W1, W2\}` in markdown or component children, or write
  `&#123;` `&#125;`. Inside fenced code blocks and inside double-quoted JSX
  attribute strings (`prompt="... {id} ..."`) braces are safe.

**Never use `"` inside a double-quoted JSX attribute.** Use single quotes:
`prompt="the field 'status' is required"`.

**Never put `*` or `_` inside raw `<code>` tags in component children** —
markdown phantom emphasis breaks the parser. Use backticks instead:
`` `Trip *-- Driver` `` not `<code>Trip *-- Driver</code>`.

**No placeholder text**: the words TODO, FIXME, TBD, "COMING SOON",
"PLACEHOLDER" make verification fail, even in prose.

## 7. Verifying your work (required before reporting done)

From the repo root (`/Users/nasif/educative-courses/grokking-system-design`):

```bash
# Fast per-file check: evaluates MDX exactly like the production build
npx tsx scripts/check-lesson.mts content/<course>/<module>/<lesson>.mdx

# Full validation of frontmatter, structure, mermaid, and evaluation
npm run verify:content
```

Both must pass for your files. Fix all failures before reporting.

## 8. Quality bar

- Explain WHY, not just WHAT and HOW. First principles, then real systems.
- Every numeric example must be arithmetically correct — double-check the math.
- Distinguish verified real-world implementations ("Kafka uses...") from
  hypothetical teaching architectures ("imagine we build...").
- Write in your own words. For book-derived lessons: the book is the source of
  concepts and examples — never copy sentences verbatim; adapt, compress, and
  extend with your own worked examples and diagrams.
- Progressive difficulty: beginner-friendly intro, advanced considerations by
  the end.
- Cross-link other lessons with their full path when relevant:
  `/courses/<course>/<module>/<lesson-slug>`.
