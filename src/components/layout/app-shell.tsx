import type { ReactNode } from "react";
import type { AppNavItem } from "./nav-types";
import { TopNavHeader } from "./top-nav-header";

export type AppShellProps = {
  navItems: readonly AppNavItem[];
  headerActions?: ReactNode;
  children: ReactNode;
};

/** Responsive scoreboard shell combining skip link, unified top header, main container, and KST footer. */
export function AppShell({
  navItems,
  headerActions,
  children,
}: AppShellProps) {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-sm focus:bg-primary focus:px-3 focus:py-1.5 focus:text-xs focus:font-semibold focus:text-primary-foreground focus:outline-2 focus:outline-offset-2 focus:outline-ring"
      >
        본문 바로가기
      </a>
      <TopNavHeader navItems={navItems} actions={headerActions} />
      <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
        <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
          {children}
        </div>
      </main>
      <footer className="border-t border-border">
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-1 px-4 py-5 text-[11px] text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <span>모든 경기 시간은 한국 시간(KST) 기준입니다.</span>
          <span className="font-mono tabular-nums tracking-wide">
            KST · UTC+9
          </span>
        </div>
      </footer>
    </div>
  );
}
