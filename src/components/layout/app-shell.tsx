import type { ReactNode } from "react";
import { DesktopLnb } from "./desktop-lnb";
import { MobileCategoryTabs } from "./mobile-category-tabs";
import type { AppNavItem } from "./nav-types";

export type AppShellProps = {
  navItems: readonly AppNavItem[];
  sidebarFooter?: ReactNode;
  mobileActions?: ReactNode;
  children: ReactNode;
};

/** Responsive scoreboard shell combining desktop LNB, mobile tabs, and main container. */
export function AppShell({
  navItems,
  sidebarFooter,
  mobileActions,
  children,
}: AppShellProps) {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <DesktopLnb navItems={navItems} sidebarFooter={sidebarFooter} />
      <MobileCategoryTabs navItems={navItems} mobileActions={mobileActions} />
      <main className="lg:pl-60">
        <div className="mx-auto w-full max-w-5xl px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
          {children}
        </div>
      </main>
    </div>
  );
}
