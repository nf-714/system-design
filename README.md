# Grokking System Design & Designing Data-Intensive Applications

A self-hosted, interactive engineering learning platform with **two linked courses** built from original, first-principles teaching content:

| Course | Modules | Lessons | Reading & practice |
|---|---|---|---|
| [Grokking System Design](/courses/system-design) | 10 | 126 (incl. 19 case studies) | ~61.5 h |
| [Designing Data-Intensive Applications](/courses/data-intensive-applications) | 12 | 64 | ~23.5 h |

Every lesson is a self-contained guide with worked examples and calculations, Mermaid architecture diagrams, engineering trade-off tables, code samples, failure scenarios, and practice questions with reasoned, expandable answers. The two courses cross-link each other where a concept has an accessible treatment in one course and a deep internals treatment in the other.

## Quick start

```bash
npm install

# Development
npm run dev          # http://localhost:3000

# Production
npm run build
npm run start

# Quality gates
npm run verify:content   # validates both courses (structure, frontmatter, MDX evaluation, Mermaid)
npm run typecheck
npm run lint

# Check a single lesson while writing (evaluates MDX like the production build)
npx tsx scripts/check-lesson.mts content/<course>/<module>/<lesson>.mdx
```

## Technology stack

- **Next.js (App Router) + TypeScript** — statically prerendered pages for both courses
- **MDX** — lessons are the source of truth, compiled and evaluated at build time
- **Tailwind CSS** — design system, dark and light mode
- **Mermaid** — architecture and sequence diagrams rendered inline
- **Pixel diagrams** — animated step-by-step explainers written as plain text in the lesson
- **rehype-pretty-code / Shiki** — syntax-highlighted code blocks with copy-to-clipboard
- **MiniSearch** — client-side full-text search across every lesson (Cmd/Ctrl+K)
- **Local storage** — progress tracking (completion, continue-learning) with no backend

## Course structure

```
content/
  system-design/                    # Course 1 (courseOrder 1)
    curriculum.json                  # course manifest: modules, ordered lesson slugs
    01-fundamentals/ ... 10-interview-preparation/
      index.mdx                      # module overview
      <lesson-slug>.mdx              # one file per lesson
  data-intensive-applications/       # Course 2 (courseOrder 2)
    curriculum.json
    01-foundations-of-data-systems/ ... 12-designing-data-systems/
```

- A **course** is any directory under `content/` containing a `curriculum.json`. The platform discovers courses automatically — no code changes needed to add one.
- **URLs**: `/` (platform home) → `/courses/<courseSlug>` (course home) → `/courses/<courseSlug>/<moduleSlug>` (module overview) → `/courses/<courseSlug>/<moduleSlug>/<lessonSlug>` (lesson).

### Curriculum manifest

Each course manifest (`curriculum.json`) holds:

- `courseTitle`, `courseSubtitle`, `courseTagline`, `courseOrder`, `sourceNote`
- `objectives` and `learningPath` (rendered on the course home page)
- `modules[]` with `slug`, `order`, `title`, `shortTitle`, `description`, `estimatedHours`, and the ordered `lessons[]` slug list

Navigation, search, progress, prev/next links, and static pages are all generated from these manifests — lesson content is never hardcoded in React components.

## Adding a new lesson

1. Add the lesson slug to the module's `lessons` array in `content/<course>/curriculum.json`.
2. Create `content/<course>/<module>/<slug>.mdx` with frontmatter matching the manifest (see [`resources/lesson-authoring-guide.md`](resources/lesson-authoring-guide.md) for the full lesson template, MDX component reference, and the syntax traps that break the production build).
3. Validate:

   ```bash
   npx tsx scripts/check-lesson.mts content/<course>/<module>/<slug>.mdx
   npm run verify:content
   ```

The verifier enforces: frontmatter schema, module/order consistency with the manifest, prerequisite ordering, substantive word count (750+ words, 1,300+ for case studies), at least one valid Mermaid diagram, at least two `<PracticeQuestion>` blocks with expandable answers, `<KeyTakeaways>`, no placeholder markers, and full MDX evaluation (the same pipeline as `next build`).

## Adding a new module or course

- **Module**: create the directory with an `index.mdx` overview and add the module entry to the course manifest. Lesson files and navigation appear automatically.
- **Course**: create `content/<new-course-slug>/curriculum.json` plus module directories; the platform picks it up (sidebar, search, platform home) with zero code changes.

## Writing diagrams

Lessons support two Mermaid forms:

````mdx
```mermaid
flowchart LR
  A["Client"] --> B["API Server"]
```
````

or the captioned component:

```mdx
<ArchitectureDiagram
  title="Upload pipeline"
  caption="What this diagram shows and why each stage exists."
  chart={`
flowchart LR
  A["Client"] --> B["Ingest"] --> C["Transcoder"]
`}
/>
```

Supported diagram types: `flowchart`, `graph`, `sequenceDiagram`, `stateDiagram`, `stateDiagram-v2`, `classDiagram`, `erDiagram`, `xychart-beta`. Always quote labels containing parentheses; never put HTML tags inside labels. Every diagram must be accompanied by prose explaining component responsibilities, data flow, behavior under load, and failure modes.

### Animated pixel diagrams

A `pixel` block plays a concept step by step, with a caption for each step:

````mdx
```pixel
title: A read that misses the cache
app = server 0,0.5 App
cache = cache 1.6,0 Cache
db = db 1.6,1.5 Database
app -- cache
app -- db
# Ask the cache first | It does not have the value.
app > cache: get user 7
cache > app: nothing !warn
# Fall back to the database | Slower, but it always knows.
app > db: get user 7
db > app: Ana !ok
@db ok "found it"
```
````

- `id = kind column,row Label` places a block. Kinds: `box`, `server`, `db`, `cache`, `client`, `phone`, `user`, `queue`, `log`, `stack`, `bar`, `doc`, `gate`, `router`, `clock`, `lock`, `cloud`, `globe`. Queues, logs, stacks and bars take `{filled/capacity}`.
- `a -- b` draws a line, `a .. b` a dashed one.
- `# Headline | Caption` starts a step. `a > b: label` sends something; `+ a > b` sends it together with the previous one.
- `@id tone "note" fill` changes a block until it is changed again. Tones: `none`, `accent`, `ok`, `warn`, `bad`, `off`. Moves take one too, as `!tone`.

Keep scenes within four columns, labels under about 16 characters, and 3–5 steps. The code lives in `src/lib/pixel-scene.ts` and `src/components/mdx/pixel-*` (the component art is in `pixel-sprites.ts`); a mistake in a block fails `verify:content` and the build.

## How progress tracking works

Progress lives entirely in the browser's local storage (`gsd-learning-progress-v1`):

- Each lesson is identified as `<courseSlug>/<moduleSlug>/<lessonSlug>`, so progress is scoped per course.
- "Mark as complete" toggles completion; module and course progress bars, the header percentage, and the "Continue learning" button all derive from the same store.
- "Reset" on a course home page clears all saved progress. Nothing is sent to any server.

## Feature overview

- Course-aware sidebar with per-course progress and expandable modules
- Breadcrumbs, in-page table of contents, reading progress indicator
- Full-text search across both courses with course+module labels
- Dark/light mode, responsive layout, mobile navigation drawer
- Keyboard navigation, visible focus states, reduced-motion support
- Syntax-highlighted code with copy button; expandable practice answers

## Content provenance and licenses

- **Grokking System Design course**: all 126 lessons are original, first-principles content written for this platform (`origin: newly-authored`). The curriculum structure takes inspiration from the learning progression of Educative's *Grokking the System Design Interview*; no course text was copied.
- **Designing Data-Intensive Applications course**: adapted from the books *Designing Data-Intensive Applications* (1st ed., Martin Kleppmann; 2nd ed., Martin Kleppmann & Chris Riccomini, O'Reilly Media) that you place in `resources/`. All lesson prose is written in our own words (`origin: source-derived`); the books are the conceptual source, not copied text. Keep your own copies of the books as the canonical reference.
- Original source materials are preserved under `resources/` and are never modified by the build.

## Known limitations

- Progress is per-browser (local storage only) — clearing site data resets it.
- Search indexes up to the first 6,000 characters of each lesson body.
- Mermaid diagrams render client-side; complex diagrams may briefly flash unstyled on slow devices.
- `readingTime` values are author estimates, not measured reading times.
- The platform is a static site: there is no server-side progress sync, authentication, or database.

## Verification commands

```bash
npm run verify:content   # both courses: structure + build-exact MDX evaluation (must pass)
npm run typecheck        # tsc --noEmit
npm run lint             # eslint
npm run build            # production build, prerenders all 200+ pages
```
