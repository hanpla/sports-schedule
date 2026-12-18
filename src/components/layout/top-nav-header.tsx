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
      <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-4 sm:gap-5">
          <Link
            href="/"
            prefetch={true}
            className="inline-flex shrink-0 items-center gap-2 rounded-sm text-[15px] font-extrabold tracking-tight text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 18 18"
              fill="none"
              aria-hidden="true"
              className="shrink-0 text-foreground"
            >
              <rect
                x="1.5"
                y="2.5"
                width="15"
                height="13"
                rx="1.5"
                stroke="currentColor"
                strokeWidth="1.6"
              />
              <line
                x1="9"
                y1="2.5"
                x2="9"
                y2="15.5"
                stroke="currentColor"
                strokeWidth="1.4"
              />
              <rect x="4" y="6" width="2.5" height="6" fill="currentColor" />
              <rect
                x="11.5"
                y="6"
                width="2.5"
                height="2.5"
                fill="var(--live)"
              />
              <rect
                x="11.5"
                y="10"
                width="2.5"
                height="2"
                fill="currentColor"
              />
            </svg>
            <span>스포츠 일정</span>
          </Link>

          <span
            aria-hidden="true"
            className="hidden h-4 w-px bg-border sm:block"
          />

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
                        "relative inline-flex h-14 shrink-0 items-center px-2 text-sm whitespace-nowrap transition-colors duration-150 ease-out focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring sm:px-2.5",
                        isActive
                          ? "font-bold text-foreground"
                          : "font-medium text-muted-foreground hover:text-foreground",
                      )}
                    >
                      <span>{item.label}</span>
                      {isActive ? (
                        <span
                          aria-hidden="true"
                          className="absolute inset-x-1.5 bottom-0 h-[2px] bg-foreground forced-colors:bg-[Highlight]"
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
