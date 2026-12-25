# Content Inventory & Implementation Report

This report documents what was inspected, what was created, what was
incorporated, and what remains limited across the two courses hosted by this
platform. Last updated at the end of the "add the DDIA books" milestone.

## 1. Platform summary

| Course | Directory | Modules | Lessons | MDX files | Approx. words |
|---|---|---|---|---|---|
| Grokking System Design | `content/system-design/` | 10 | 126 | 136 | ~475,000 |
| Designing Data-Intensive Applications | `content/data-intensive-applications/` | 12 | 64 | 76 | ~277,000 |
| **Total** | | **22** | **190** | **212** | **~752,000** |

All 212 MDX files pass `npm run verify:content` (which evaluates every lesson
with the same MDX pipeline as the production build), `npm run typecheck`,
`npm run lint`, and `npm run build` (218 prerendered pages).

## 2. Resources inspected

- **Workspace at initialization**: the supplied `educative-courses` workspace
  contained no pre-existing Grokking System Design files (PDFs, notes,
  diagrams). The `resources/` directory was created to preserve any future
  source materials; none arrived, so the entire system design course was
  authored from first principles.
- **`data-intensive-application-v1.pdf`** (1st edition, Martin Kleppmann,
  Designing Data-Intensive Applications, 12 chapters) and
  **`data-intensive-application-v2.pdf`** (2nd edition, Kleppmann & Chris
  Riccomini, 14 chapters). Both were extracted to plain text under
  `resources/ddia-extracted/` (full-book text plus per-chapter files
  `v1-ch01..12`, `v2-ch01..14`). The original PDFs are untouched in place;
  extraction artifacts (page furniture, hyphenation) are documented in the
  authoring guide and were handled during lesson writing.

## 3. Course 1 — Grokking System Design (126 lessons)

- **Newly created (all lessons, `origin: newly-authored`)**: 126 lessons and
  10 module overviews across fundamentals, networking, databases and storage,
  caching, distributed systems, event-driven architecture,
  security/reliability/observability, low-level design, 19 case studies, and
  interview preparation.
- **Case studies** follow a uniform progression: problem, assumptions,
  requirements, capacity math, entities, schema, APIs, initial architecture,
  bottlenecks, incremental evolution (every component motivated by a
  demonstrated failure), caching, async processing, partitioning,
  consistency, failure handling, security, observability, final
  architecture, and follow-up exercises.
- **Authoring history**: the first platform build produced 90 of 126 planned
  lessons; the remaining 36 (consensus, leader election, distributed locks,
  idempotency, rate limiting, distributed transactions, sagas, background
  workers, event sourcing, API security, secrets management, abuse
  prevention, distributed tracing, health checks, SLIs/SLOs/SLAs, disaster
  recovery, incident response, state machines, concurrency fundamentals,
  maintainable services, 10 case studies, and 6 interview drills) were
  completed in the follow-up milestone that also added the second course.

## 4. Course 2 — Designing Data-Intensive Applications (64 lessons)

- **Source mapping** (2nd edition chapters are primary; 1st edition is used
  for additional depth; all prose is original, `origin: source-derived`):

| Module | Lessons | Primary sources |
|---|---|---|
| 01 Foundations of Data Systems | 5 | v2 ch1-2, v1 ch1 |
| 02 Data Models and Query Languages | 7 | v2 ch3, v1 ch2 |
| 03 Storage and Retrieval | 7 | v2 ch4, v1 ch3 |
| 04 Encoding and Evolution | 5 | v2 ch5, v1 ch4 |
| 05 Replication | 8 | v2 ch6, v1 ch5 |
| 06 Sharding | 4 | v2 ch7, v1 ch6 |
| 07 Transactions and Isolation | 6 | v2 ch8, v1 ch7 |
| 08 The Trouble with Distributed Systems | 5 | v2 ch9, v1 ch8 |
| 09 Consistency and Consensus | 5 | v2 ch10, v1 ch9 |
| 10 Batch Processing | 3 | v2 ch11, v1 ch10 |
| 11 Stream Processing | 5 | v2 ch12, v1 ch11 |
| 12 Designing Data Systems | 4 | v2 ch13-14, v1 ch12 |

- **2nd-edition-only material covered**: cloud-native architecture, durable
  execution and workflows (Temporal-style), sync engines and local-first
  software, DataFrames/matrices/arrays, event sourcing & CQRS as data models,
  query compilation/vectorization, cloud data warehouses, and the ethics
  chapter (bias, privacy, legislation). **1st-edition-only material
  retained**: "The Future of Data Systems" synthesis (data integration,
  unbundling databases, end-to-end correctness) which the 2nd edition
  distributes into other chapters.
- **Course linkage**: the DDIA course is self-contained but cross-links the
  system design course wherever a practitioner-level treatment exists
  (e.g. CAP theorem, consensus fundamentals, distributed transactions and
  locks, Kafka, delivery guarantees, database indexes, sharding). The
  platform home page presents both courses and a recommended path
  (system design first, then DDIA internals).

## 5. Consistency and deduplication decisions

- Topics covered in both courses were deliberately split by depth rather
  than duplicated: the system design course keeps the accessible,
  interview-oriented treatment; the DDIA course provides the internals
  (e.g. sharding: consistent hashing vs. rebalancing/routing/secondary
  indexes under sharding; transactions: ACID semantics vs. isolation
  anomaly mechanics; consensus: protocol overview vs. Raft log-replication
  detail). Cross-links point both ways.
- All lesson orders and prerequisites are validated against the course
  manifests; prerequisites always precede dependents within a course.

## 6. Issues found and fixed during the milestone

- 6 MDX compile errors from the earlier authoring wave (unescaped `<`, `<-`,
  `<=`, quotes inside JSX attributes, UML `<|` arrows inside component
  children) — all fixed.
- 3 runtime-evaluation errors invisible to compile-only checks (bare
  `{sellerId}`, `{id}`, `{W1, W2}` set notation evaluated as JavaScript) —
  fixed by escaping; the verify script now **evaluates** every lesson
  exactly like the production build, closing this gap permanently.
- 1 phantom-emphasis failure (a `*` from UML composition notation inside
  raw `<code>` HTML in JSX children) — rewritten with code spans.
- 2 broken cross-course links — fixed.
- 1 placeholder word in a code comment (verifier forbids the word even in
  code) — reworded.

## 7. Remaining limitations

- `readingTime` frontmatter values are author estimates.
- The DDIA lessons deliberately compress the books' examples rather than
  reproducing every figure; keep the books alongside for the full catalog
  of systems and citations.
- Extracted book text retains OCR-style page furniture and hyphenation
  artifacts; it is a working aid only, not part of the delivered courses.
- Progress tracking is per-browser local storage; there is no sync or
  authentication (by design — fully local, self-hosted).

## 8. How this was verified

- `npm run verify:content` — 2 courses, 212 MDX files, 258 Mermaid diagrams,
  0 missing lessons, 0 errors.
- `npm run typecheck` and `npm run lint` — clean.
- `npm run build` — 218 pages prerendered successfully.
- Internal link check across all lessons — 699 links, all resolving
  (after the 2 fixes above).
