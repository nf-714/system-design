import {
  Activity,
  Blocks,
  Boxes,
  Braces,
  BriefcaseBusiness,
  Copy,
  Database,
  Folder,
  Gauge,
  HardDrive,
  Layers,
  MessagesSquare,
  Network,
  Package,
  Radio,
  Ruler,
  Scale,
  ShieldCheck,
  Split,
  Table2,
  Unplug,
  Waves,
  Zap,
  type LucideIcon,
  type LucideProps,
} from "lucide-react";

const MODULE_ICONS: Record<string, LucideIcon> = {
  // Grokking System Design
  "01-fundamentals": Ruler,
  "02-networking": Network,
  "03-databases": Database,
  "04-caching": Zap,
  "05-distributed-systems": Boxes,
  "06-event-driven-architecture": Radio,
  "07-security-reliability": ShieldCheck,
  "08-low-level-design": Blocks,
  "09-case-studies": BriefcaseBusiness,
  "10-interview-preparation": MessagesSquare,
  // Designing Data-Intensive Applications
  "01-foundations-of-data-systems": Gauge,
  "02-data-models": Table2,
  "03-storage-and-retrieval": HardDrive,
  "04-encoding-and-evolution": Braces,
  "05-replication": Copy,
  "06-sharding": Split,
  "07-transactions-and-isolation": Activity,
  "08-troubles-of-distributed-systems": Unplug,
  "09-consistency-and-consensus": Scale,
  "10-batch-processing": Package,
  "11-stream-processing": Waves,
  "12-designing-data-systems": Layers,
};

export function ModuleIcon({ slug, ...props }: { slug: string } & LucideProps) {
  const Icon = MODULE_ICONS[slug] ?? Folder;
  return <Icon aria-hidden="true" {...props} />;
}
