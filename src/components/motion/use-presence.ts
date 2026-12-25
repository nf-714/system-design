import { useState, type TransitionEvent } from "react";

/**
 * Keeps an overlay mounted until its exit transition ends. Spread `exitProps`
 * on the element whose transition marks the end of the exit.
 */
export function usePresence(open: boolean) {
  const [mounted, setMounted] = useState(open);
  if (open && !mounted) setMounted(true);

  return {
    mounted,
    exitProps: {
      onTransitionEnd(event: TransitionEvent) {
        if (!open && event.target === event.currentTarget) setMounted(false);
      },
    },
  };
}
