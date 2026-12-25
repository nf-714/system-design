import { useSyncExternalStore } from "react";

/*
 * The open state lives on <html data-sidebar>, set before first paint by the
 * inline script in app/layout.tsx, so a closed sidebar never flashes open.
 */
const STORAGE_KEY = "gsd-sidebar";
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useSidebarOpen(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => document.documentElement.dataset.sidebar !== "closed",
    () => true,
  );
}

export function setSidebarOpen(open: boolean) {
  const root = document.documentElement;
  if (open) delete root.dataset.sidebar;
  else root.dataset.sidebar = "closed";
  try {
    window.localStorage.setItem(STORAGE_KEY, open ? "open" : "closed");
  } catch {
    // Storage unavailable: the choice lasts for this page view only
  }
  for (const listener of listeners) listener();
}
