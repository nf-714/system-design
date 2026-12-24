import type { ReactNode } from "react";
import { Scale } from "lucide-react";

interface TradeOffTableProps {
  title?: string;
  caption?: string;
  headers?: string[];
  rows?: string[][];
  children?: ReactNode;
}

export function TradeOffTable({
  title,
  caption,
  headers,
  rows,
  children,
}: TradeOffTableProps) {
  return (
    <div className="my-7 overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-xs dark:border-zinc-800 dark:bg-zinc-950">
      {title ? (
        <div className="flex items-center gap-2 border-b border-zinc-200 bg-zinc-50/70 px-4 py-2.5 dark:border-zinc-800 dark:bg-zinc-900/60">
          <Scale className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          <span className="text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
            {title}
          </span>
        </div>
      ) : null}

      <div className="overflow-x-auto">
        {headers && rows ? (
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-zinc-200 bg-zinc-50/80 dark:border-zinc-800 dark:bg-zinc-900/50">
                {headers.map((header, idx) => (
                  <th
                    key={idx}
                    className="px-4 py-2.5 font-semibold text-zinc-900 dark:text-zinc-100"
                  >
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {rows.map((row, rowIdx) => (
                <tr
                  key={rowIdx}
                  className="hover:bg-zinc-50/60 dark:hover:bg-zinc-900/30"
                >
                  {row.map((cell, cellIdx) => (
                    <td
                      key={cellIdx}
                      className="px-4 py-3 align-top text-zinc-700 dark:text-zinc-300"
                    >
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="[&_table]:my-0 [&_table]:border-0 [&_table]:rounded-none">
            {children}
          </div>
        )}
      </div>

      {caption ? (
        <div className="border-t border-zinc-200 bg-zinc-50/40 px-4 py-2 text-xs text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900/30 dark:text-zinc-400">
          {caption}
        </div>
      ) : null}
    </div>
  );
}
