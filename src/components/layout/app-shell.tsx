"use client";

import {
  Fragment,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { flushSync } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChevronRight,
  CirclePlay,
  House,
  Menu,
  Moon,
  PanelLeft,
  Search,
  Sun,
  X,
  type LucideIcon,
} from "lucide-react";
import { percent, ProgressBar } from "@/components/course/progress-bar";
import { useProgress } from "@/components/providers/progress-provider";
import { useTheme } from "@/components/providers/theme-provider";
import { usePresence } from "@/components/motion/use-presence";
import { cn } from "@/lib/utils";
import { SearchModal } from "./search-modal";
import { setSidebarOpen, useSidebarOpen } from "./use-sidebar";

export interface Crumb {
  label: string;
  href: string;
}

interface AppShellProps {
  brand: string;
  brandIcon: LucideIcon;
  totalLessons: number;
  /** Trail for the current page, starting below the home page. */
  crumbs: Crumb[];
  /** Last visited lesson, when there is one. */
  continueHref: string | null;
  renderNav: (onNavigate?: () => void) => ReactNode;
  children: ReactNode;
}

export function AppShell({
  brand,
  brandIcon: BrandIcon,
  totalLessons,
  crumbs,
  continueHref,
  renderNav,
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const { theme, toggleTheme } = useTheme();
  const { completedIds, hydrated } = useProgress();
  const sidebarScrollRef = useRef<HTMLDivElement>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const sidebarOpen = useSidebarOpen();
  const panelRef = useRef<HTMLDivElement>(null);
  const openButtonRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const drawer = usePresence(mobileNavOpen);
  const [scrolled, setScrolled] = useState(false);

  const closeSearch = useCallback(() => setSearchOpen(false), []);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setMobileNavOpen(false);
      }
    }
    function onScroll() {
      setScrolled(window.scrollY > 8);
    }
    onScroll();
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  // Bring the current lesson into view in the sidebar without moving the page.
  useEffect(() => {
    const scroller = sidebarScrollRef.current;
    const current = scroller?.querySelector('[aria-current="page"]');
    if (!scroller || !current) return;
    const box = scroller.getBoundingClientRect();
    const item = current.getBoundingClientRect();
    if (item.top < box.top || item.bottom > box.bottom) {
      scroller.scrollTop += item.top - box.top - box.height / 3;
    }
  }, [pathname]);

  const done = hydrated ? completedIds.size : 0;
  const pct = percent(done, totalLessons);

  function toggleSidebar(open: boolean) {
    // The page reflows once; transforms then carry content from its old spot.
    const moving = [
      ...(panelRef.current?.querySelectorAll<HTMLElement>(
        "[data-shift], main > :not([aria-hidden])",
      ) ?? []),
    ];
    const before = moving.map((el) => el.getBoundingClientRect().left);
    flushSync(() => setSidebarOpen(open));
    (open ? closeButtonRef : openButtonRef).current?.focus();

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    moving.forEach((el, idx) => {
      for (const running of el.getAnimations()) {
        if (running.id === "sidebar-shift") running.cancel();
      }
      const delta = before[idx] - el.getBoundingClientRect().left;
      el.animate(
        [{ transform: `translateX(${delta}px)` }, { transform: "none" }],
        {
          id: "sidebar-shift",
          duration: 300,
          easing: "cubic-bezier(0.32, 0.72, 0, 1)",
        },
      );
    });
  }

  function renderSidebar(onNavigate?: () => void) {
    return (
      <>
        <div className="flex h-16 shrink-0 items-center gap-1 pl-4 pr-2">
          <Link
            href="/"
            onClick={onNavigate}
            className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg"
          >
            <span className="flex size-8 shrink-0 items-center justify-center rounded-[10px] bg-fg text-canvas">
              <BrandIcon className="size-4" />
            </span>
            <span className="font-display truncate text-[13px] text-fg">
              {brand}
            </span>
          </Link>
          {onNavigate ? (
            <button
              type="button"
              onClick={onNavigate}
              aria-label="Close navigation"
              className="icon-btn"
            >
              <X className="size-4" />
            </button>
          ) : (
            <button
              ref={closeButtonRef}
              type="button"
              onClick={() => toggleSidebar(false)}
              aria-label="Close sidebar"
              aria-expanded={sidebarOpen}
              aria-controls="app-sidebar"
              title="Close sidebar"
              className="icon-btn size-8"
            >
              <PanelLeft className="size-4" />
            </button>
          )}
        </div>

        <div className="shrink-0 space-y-3 px-3 pb-3">
          <button
            type="button"
            onClick={() => {
              onNavigate?.();
              setSearchOpen(true);
            }}
            className="flex h-10 w-full items-center gap-3 rounded-xl border border-line px-2.5 text-sm text-faint transition-colors hover:border-line-strong hover:text-fg"
          >
            <Search className="size-4 shrink-0" />
            <span className="flex-1 text-left">Search</span>
            <kbd className="font-sans text-xs">⌘K</kbd>
          </button>

          <div className="space-y-px">
            <TopLink
              href="/"
              icon={House}
              active={pathname === "/"}
              onNavigate={onNavigate}
            >
              Home
            </TopLink>
            {continueHref ? (
              <TopLink
                href={continueHref}
                icon={CirclePlay}
                onNavigate={onNavigate}
              >
                Continue learning
              </TopLink>
            ) : null}
          </div>
        </div>

        <div
          ref={onNavigate ? undefined : sidebarScrollRef}
          className="sidebar-scroll min-h-0 flex-1 overflow-y-auto border-t border-line px-3 py-4"
        >
          {renderNav(onNavigate)}
        </div>

        <div className="shrink-0 border-t border-line px-5 py-4">
          <div className="mb-2.5 flex justify-between text-xs tabular-nums text-muted">
            <span>
              {done} of {totalLessons} lessons
            </span>
            <span className="font-mono">{pct}%</span>
          </div>
          <ProgressBar value={pct} />
        </div>
      </>
    );
  }

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-fg focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-panel"
      >
        Skip to content
      </a>

      <aside
        id="app-sidebar"
        inert={!sidebarOpen}
        className="app-sidebar fixed inset-y-0 left-0 z-40 hidden w-68 flex-col bg-canvas lg:flex"
      >
        {renderSidebar()}
      </aside>

      {/*
       * The page scrolls with the window so anchors and scroll restoration keep
       * working. This fixed frame masks everything outside the rounded panel.
       */}
      <div
        aria-hidden="true"
        className="pointer-events-none app-frame fixed inset-y-2 left-(--panel-left) right-2 z-30 hidden rounded-2xl border border-line shadow-[0_0_0_24px_var(--canvas)] lg:block"
      />

      <div className="overflow-x-clip lg:py-2 lg:pl-(--panel-left) lg:pr-2">
        <div
          ref={panelRef}
          className="app-panel relative isolate min-h-screen bg-panel lg:min-h-[calc(100vh-1rem)]"
        >
          <header
            className={cn(
              "sticky top-0 z-20 flex h-14 items-center gap-2 border-b px-3 transition-colors sm:px-5 lg:top-2",
              scrolled
                ? "border-line bg-panel/85 backdrop-blur-md"
                : "border-transparent",
            )}
          >
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open course navigation"
              className="icon-btn lg:hidden"
            >
              <Menu className="size-4.5" />
            </button>

            <button
              ref={openButtonRef}
              type="button"
              onClick={() => toggleSidebar(true)}
              aria-label="Open sidebar"
              aria-expanded={sidebarOpen}
              aria-controls="app-sidebar"
              title="Open sidebar"
              className="sidebar-opener icon-btn -ml-2"
            >
              <PanelLeft className="size-4.5" />
            </button>

            <Breadcrumbs brand={brand} crumbs={crumbs} />

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search lessons"
              className="icon-btn lg:hidden"
            >
              <Search className="size-4.5" />
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={
                theme === "dark"
                  ? "Switch to light mode"
                  : "Switch to dark mode"
              }
              className="icon-btn"
            >
              {theme === "dark" ? (
                <Sun className="swap-in size-4.5" />
              ) : (
                <Moon className="swap-in size-4.5" />
              )}
            </button>
          </header>

          <main id="main-content" className="min-w-0">
            {children}
          </main>
        </div>
      </div>

      {drawer.mounted ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Course navigation"
          data-open={mobileNavOpen}
          inert={!mobileNavOpen}
          className="fixed inset-0 z-50 lg:hidden"
        >
          <div
            className="overlay-fade absolute inset-0 bg-black/60"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside
            {...drawer.exitProps}
            className="overlay-drawer relative flex h-full w-80 max-w-[85vw] flex-col bg-canvas"
          >
            {renderSidebar(() => setMobileNavOpen(false))}
          </aside>
        </div>
      ) : null}

      <SearchModal open={searchOpen} onClose={closeSearch} />
    </>
  );
}

function TopLink({
  href,
  icon: Icon,
  active = false,
  onNavigate,
  children,
}: {
  href: string;
  icon: LucideIcon;
  active?: boolean;
  onNavigate?: () => void;
  children: string;
}) {
  return (
    <Link
      href={href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex h-9 items-center gap-3 rounded-xl px-2.5 text-sm transition-colors",
        active
          ? "bg-active font-medium text-fg"
          : "text-soft hover:bg-hover hover:text-fg",
      )}
    >
      <Icon className={cn("size-4", active ? "text-fg" : "text-muted")} />
      {children}
    </Link>
  );
}

function Breadcrumbs({ brand, crumbs }: { brand: string; crumbs: Crumb[] }) {
  const trail = [{ label: "Home", href: "/" }, ...crumbs];

  if (crumbs.length === 0) {
    return (
      <span
        data-shift
        className="min-w-0 flex-1 truncate px-1 text-sm font-medium text-fg lg:invisible"
      >
        {brand}
      </span>
    );
  }

  return (
    <nav data-shift aria-label="Breadcrumb" className="min-w-0 flex-1 px-1">
      <ol className="flex items-center gap-1.5 text-sm">
        {trail.map((crumb, idx) => {
          const isLast = idx === trail.length - 1;
          return (
            <Fragment key={crumb.href}>
              {idx > 0 ? (
                <li aria-hidden="true" className="hidden sm:block">
                  <ChevronRight className="size-3.5 text-faint" />
                </li>
              ) : null}
              <li
                className={cn(
                  "min-w-0",
                  isLast ? "truncate" : "hidden shrink-0 sm:block",
                )}
              >
                {isLast ? (
                  <span aria-current="page" className="font-medium text-fg">
                    {crumb.label}
                  </span>
                ) : (
                  <Link
                    href={crumb.href}
                    className="text-muted transition-colors hover:text-fg"
                  >
                    {crumb.label}
                  </Link>
                )}
              </li>
            </Fragment>
          );
        })}
      </ol>
    </nav>
  );
}
