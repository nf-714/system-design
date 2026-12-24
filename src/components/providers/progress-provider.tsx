"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
} from "react";

interface ProgressState {
  completedIds: string[];
  lastVisitedId: string | null;
  updatedAt: string | null;
}

interface ProgressContextValue {
  completedIds: Set<string>;
  lastVisitedId: string | null;
  hydrated: boolean;
  isCompleted: (lessonId: string) => boolean;
  toggleComplete: (lessonId: string) => void;
  markVisited: (lessonId: string) => void;
  resetProgress: () => void;
}

const STORAGE_KEY = "gsd-learning-progress-v1";
const ProgressContext = createContext<ProgressContextValue | null>(null);

const EMPTY_STATE: ProgressState = {
  completedIds: [],
  lastVisitedId: null,
  updatedAt: null,
};

const listeners = new Set<() => void>();
let cachedRaw: string | null = null;
let cachedSnapshot: ProgressState = EMPTY_STATE;

function readStorageSnapshot(): ProgressState {
  if (typeof window === "undefined") return EMPTY_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) {
      return cachedSnapshot;
    }
    cachedRaw = raw;
    if (!raw) {
      cachedSnapshot = EMPTY_STATE;
      return cachedSnapshot;
    }
    const parsed = JSON.parse(raw) as Partial<ProgressState>;
    cachedSnapshot = {
      completedIds: Array.isArray(parsed.completedIds)
        ? parsed.completedIds
        : [],
      lastVisitedId:
        typeof parsed.lastVisitedId === "string" ? parsed.lastVisitedId : null,
      updatedAt:
        typeof parsed.updatedAt === "string" ? parsed.updatedAt : null,
    };
    return cachedSnapshot;
  } catch {
    return EMPTY_STATE;
  }
}

function writeStorageSnapshot(next: ProgressState) {
  const serialized = JSON.stringify(next);
  cachedRaw = serialized;
  cachedSnapshot = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, serialized);
  } catch {
    // Ignore storage quota errors
  }
  for (const listener of listeners) {
    listener();
  }
}

function subscribeProgress(listener: () => void) {
  listeners.add(listener);
  function onStorage(e: StorageEvent) {
    if (e.key === STORAGE_KEY) {
      listener();
    }
  }
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function subscribeHydrated() {
  return () => {};
}

export function ProgressProvider({ children }: { children: React.ReactNode }) {
  const state = useSyncExternalStore(
    subscribeProgress,
    readStorageSnapshot,
    () => EMPTY_STATE,
  );
  const hydrated = useSyncExternalStore(
    subscribeHydrated,
    () => true,
    () => false,
  );

  const toggleComplete = useCallback((lessonId: string) => {
    const prev = readStorageSnapshot();
    const exists = prev.completedIds.includes(lessonId);
    const completedIds = exists
      ? prev.completedIds.filter((id) => id !== lessonId)
      : [...prev.completedIds, lessonId];
    writeStorageSnapshot({
      ...prev,
      completedIds,
      updatedAt: new Date().toISOString(),
    });
  }, []);

  const markVisited = useCallback((lessonId: string) => {
    const prev = readStorageSnapshot();
    if (prev.lastVisitedId === lessonId) return;
    writeStorageSnapshot({
      ...prev,
      lastVisitedId: lessonId,
      updatedAt: new Date().toISOString(),
    });
  }, []);

  const resetProgress = useCallback(() => {
    writeStorageSnapshot(EMPTY_STATE);
  }, []);

  const completedSet = useMemo(
    () => new Set(state.completedIds),
    [state.completedIds],
  );

  const isCompleted = useCallback(
    (lessonId: string) => completedSet.has(lessonId),
    [completedSet],
  );

  return (
    <ProgressContext.Provider
      value={{
        completedIds: completedSet,
        lastVisitedId: state.lastVisitedId,
        hydrated,
        isCompleted,
        toggleComplete,
        markVisited,
        resetProgress,
      }}
    >
      {children}
    </ProgressContext.Provider>
  );
}

export function useProgress() {
  const ctx = useContext(ProgressContext);
  if (!ctx) {
    throw new Error("useProgress must be used within ProgressProvider");
  }
  return ctx;
}
