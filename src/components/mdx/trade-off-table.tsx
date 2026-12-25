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
    <div className="my-7 overflow-hidden rounded-xl border border-line bg-panel">
      {title ? (
        <div className="flex items-center gap-2 border-b border-line bg-raised px-4 py-2.5">
          <Scale className="h-4 w-4 text-accent" />
          <span className="text-sm font-semibold tracking-tight text-fg">
            {title}
          </span>
        </div>
      ) : null}

      <div className="overflow-x-auto">
        {headers && rows ? (
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-line bg-raised">
                {headers.map((header, idx) => (
                  <th
                    key={idx}
                    className="px-4 py-2.5 font-semibold text-fg"
                  >
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((row, rowIdx) => (
                <tr
                  key={rowIdx}
                  className="hover:bg-hover"
                >
                  {row.map((cell, cellIdx) => (
                    <td
                      key={cellIdx}
                      className="px-4 py-3 align-top text-soft"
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
        <div className="border-t border-line bg-raised px-4 py-2 text-xs text-muted">
          {caption}
        </div>
      ) : null}
    </div>
  );
}
