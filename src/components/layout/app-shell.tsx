import type { ReactNode } from "react";
import type { AppNavItem } from "./nav-types";
import { TopNavHeader } from "./top-nav-header";

export type AppShellProps = {
  navItems: readonly AppNavItem[];
  headerActions?: ReactNode;
  children: ReactNode;
};

/** Responsive scoreboard shell combining unified top header, main container, and KST footer. */
export function AppShell({
  navItems,
  headerActions,
  children,
}: AppShellProps) {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <TopNavHeader navItems={navItems} actions={headerActions} />
      <main className="flex-1">
        <div className="mx-auto w-full max-w-4xl px-4 py-5 sm:px-6 sm:py-6">
          {children}
        </div>
      </main>
      <footer className="mx-auto w-full max-w-4xl border-t border-border-subtle px-4 py-5 text-[11px] text-muted-foreground sm:px-6">
        모든 경기 시간은 한국 시간(KST) 기준입니다.
      </footer>
    </div>
  );
}
