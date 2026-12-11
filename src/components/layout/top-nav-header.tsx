"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import type { AppNavItem } from "./nav-types";
import { isNavItemActive } from "./nav-utils";

export type TopNavHeaderProps = {
  navItems: readonly AppNavItem[];
  actions?: ReactNode;
};

/** Unified sticky top navigation header with editorial wordmark, category tabs, and right actions. */
export function TopNavHeader({ navItems, actions }: TopNavHeaderProps) {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-surface/95 backdrop-blur-xs">
      <div className="mx-auto flex h-14 w-full max-w-4xl items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-4 sm:gap-7">
          <Link
            href="/"
            prefetch={true}
            className="shrink-0 rounded-sm text-[15px] font-bold tracking-tight text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            스포츠 일정
          </Link>

          <nav
            aria-label="주 메뉴"
            className="no-scrollbar min-w-0 overflow-x-auto"
          >
            <ul className="flex items-center gap-1 sm:gap-2">
              {navItems.map((item) => {
                const isActive = isNavItemActive(pathname, item.href);

                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      prefetch={true}
                      aria-current={isActive ? "page" : undefined}
                      className={cn(
                        "relative inline-flex h-14 shrink-0 items-center px-2 text-sm whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:px-2.5",
                        isActive
                          ? "font-semibold text-foreground"
                          : "font-medium text-muted-foreground hover:text-foreground",
                      )}
                    >
                      <span>{item.label}</span>
                      {isActive ? (
                        <span
                          aria-hidden="true"
                          className="absolute inset-x-1.5 bottom-0 h-0.5 bg-foreground"
                        />
                      ) : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>

        {actions ? (
          <div className="flex shrink-0 items-center">{actions}</div>
        ) : null}
      </div>
    </header>
  );
}
