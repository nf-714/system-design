import { cn } from "@/lib/utils";

export function ProgressBar({
  value,
  className,
}: {
  /** 0 to 100 */
  value: number;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "block h-1 overflow-hidden rounded-full bg-active",
        className,
      )}
    >
      <span
        className="block h-full rounded-full bg-accent transition-transform duration-300 ease-out motion-reduce:transition-none"
        style={{ transform: `translateX(${value - 100}%)` }}
      />
    </span>
  );
}

export function percent(done: number, total: number): number {
  return total > 0 ? Math.round((done / total) * 100) : 0;
}
