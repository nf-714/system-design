/**
 * Colours rendered Mermaid diagrams by what each block does, so a database or a
 * queue looks the same in every lesson. Colours are the tokens in globals.css.
 */
type Hue = "accent" | "info" | "teal" | "ok" | "warn" | "pink" | "bad";

const KINDS: [Hue, RegExp][] = [
  ["accent", /\b(clients?|users?|browsers?|mobile|apps?|devices?|phones?|laptops?|buyers?|sellers?|riders?|drivers?|viewers?|authors?|readers?|visitors?|customers?|merchants?|senders?|recipients?|attackers?|engineers?|on-?call|teams?)\b/gi],
  ["info", /\b(gateways?|load balancers?|balancers?|proxy|proxies|cdn|edge|pops?|routers?|ingress|waf|dns|limiters?|firewalls?|mesh|sidecars?|resolvers?|interfaces?|ports?|adapters?)\b/gi],
  ["teal", /\b(services?|servers?|apis?|pods?|workers?|engines?|schedulers?|processors?|orchestrators?|coordinators?|controllers?|handlers?|consumers?|producers?|publishers?|subscribers?|relays?|aggregators?|collectors?|indexers?|fleets?|nodes?|tasks?|jobs?|functions?|monolith)\b/gi],
  ["ok", /\b(db|dbs|databases?|postgres|postgresql|mysql|dynamodb|cassandra|scylladb|mongodb|spanner|clickhouse|elasticsearch|opensearch|tsdb|stores?|storage|s3|hdfs|replicas?|shards?|primary|secondary|standby|leader|followers?|tables?|index|indexes|disks?|warehouse|ledger|vault|registry|metadata|sstables?|files?|blobs?|pages?|leaf|snapshots?|checkpoints?)\b/gi],
  ["warn", /\b(caches?|cached|redis|memcached|memtable|memory|ram|buffers?)\b/gi],
  ["pink", /\b(queues?|kafka|rabbitmq|sqs|sns|topics?|brokers?|streams?|logs?|wal|outbox|events?|dlq|partitions?|bus|pub\/?sub|pipelines?)\b/gi],
  ["bad", /\b(fail|fails|failed|failures?|errors?|reject|rejects|rejected|rejection|crash|crashes|crashed|dead|abort|aborts|aborted|timed out|timeouts?|expired|cancelled|canceled|denied|blocked|lost|unavailable|unhealthy|overload|overloaded|outage)\b/gi],
];

/** Used in order where the kind says little, such as classes and states. */
const ROTATION: Hue[] = ["accent", "teal", "info", "warn", "pink", "ok"];

/** The last matching word wins: a "Redis cache worker" is a worker. */
function matchKind(text: string): Hue | null {
  let found: Hue | null = null;
  let position = -1;
  for (const [hue, words] of KINDS) {
    for (const match of text.matchAll(words)) {
      if (match.index > position) {
        position = match.index;
        found = hue;
      }
    }
  }
  return found;
}

/** Text of a label; lines are separate tspans, so join them with spaces. */
function textOf(element: Element | null): string {
  if (!element) return "";
  const lines = [...element.querySelectorAll("tspan")];
  return (lines.length ? lines.map((l) => l.textContent).join(" ") : element.textContent ?? "").trim();
}

function kindOf(label: string): Hue | null {
  if (label.endsWith("?")) return "warn";
  // The name counts before any detail in brackets or after a colon.
  const name = label.split(/[(:]/)[0];
  return matchKind(name) ?? matchKind(label);
}

const fillOf = (hue: Hue) => `color-mix(in srgb, var(--${hue}) var(--diagram-tint), var(--raised))`;
const lineOf = (hue: Hue) => `color-mix(in srgb, var(--${hue}) 80%, var(--raised))`;

function setVars(element: Element, vars: Record<string, string>) {
  const style = (element as SVGElement).style;
  for (const [name, value] of Object.entries(vars)) style.setProperty(name, value);
}

export function colorizeDiagram(svg: string): string {
  const holder = document.createElement("div");
  holder.innerHTML = svg;
  const root = holder.querySelector("svg");
  if (!root) return svg;

  const hues = new Map<string, Hue>();
  const blocks = [...root.querySelectorAll(".node[data-id], .participant[data-id]")].map(
    (element) => ({
      element,
      id: element.getAttribute("data-id") ?? "",
      label: textOf(element.querySelector("text")),
    }),
  );
  const byKind = root.getAttribute("aria-roledescription") === "flowchart";
  const kinds = blocks.map((block) => kindOf(block.label));
  const meaningful = byKind && new Set(kinds.filter(Boolean)).size > 1;
  const used = new Set<Hue>();
  let turn = 0;

  blocks.forEach(({ element, id }, i) => {
    let hue = kinds[i];
    if (meaningful) {
      hue ??= "teal";
    } else if (hue !== "bad" && (!hue || used.has(hue) || !byKind)) {
      // Telling blocks apart matters more here than their kind.
      const wanted = hue && !used.has(hue) ? hue : null;
      const free = ROTATION.find((h) => !used.has(h));
      hue = wanted ?? free ?? ROTATION[turn++ % ROTATION.length];
    }
    used.add(hue);
    hues.set(id, hue);
    setVars(element, {
      "--_mb": fillOf(hue),
      "--_sbg": fillOf(hue),
      "--_nb": lineOf(hue),
      "--_ab": fillOf(hue),
      "--_ar": lineOf(hue),
      "--_at": "var(--fg)",
      fill: "var(--fg)",
      "--_alc": `color-mix(in srgb, var(--${hue}) 45%, var(--raised))`,
    });
  });

  // Lines take the colour of the block they leave.
  for (const line of root.querySelectorAll("[data-ast^='e:'], [data-ast^='m:']")) {
    const from = line.getAttribute("data-ast")?.slice(2).split(">")[0] ?? "";
    const hue = hues.get(from);
    if (!hue) continue;
    const color = lineOf(hue);
    setVars(line, { "--_l": color, "--_trc": color, "--_ah": color, "--_sc": color });
    if (line.closest(".edgePaths")) setVars(line, { stroke: color });
    const id = line.getAttribute("data-id");
    for (const label of root.querySelectorAll(".edgeLabel")) {
      if (id && label.getAttribute("data-id") === id) {
        setVars(label, { "--_l": color, "--_trc": color });
      }
    }
  }

  root.querySelectorAll(".cluster").forEach((cluster, i) => {
    const hue = kindOf(textOf(cluster.querySelector("text"))) ?? ROTATION[i % ROTATION.length];
    setVars(cluster, {
      "--_cb": `color-mix(in srgb, var(--${hue}) 8%, transparent)`,
      "--_cs": `color-mix(in srgb, var(--${hue}) 45%, transparent)`,
    });
  });

  return holder.innerHTML;
}
