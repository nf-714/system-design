"use client";

import { useState, type ReactNode } from "react";

/**
 * Height-animated disclosure panel. Children mount on first open and stay
 * mounted, so closing plays the same motion in reverse.
 */
export function Collapse({
  id,
  open,
  children,
}: {
  id: string;
  open: boolean;
  children: ReactNode;
}) {
  const [mounted, setMounted] = useState(open);
  if (open && !mounted) setMounted(true);

  return (
    <div id={id} data-open={open} inert={!open} className="collapse-panel">
      <div>{mounted ? children : null}</div>
    </div>
  );
}
