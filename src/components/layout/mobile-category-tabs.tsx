"use client";

import type { ReactNode } from "react";
import { CalendarDays } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { NavIcon } from "./nav-icon";
import type { AppNavItem } from "./nav-types";
import { isNavItemActive } from "./nav-utils";

export type MobileCategoryTabsProps = {
  navItems: readonly AppNavItem[];
  mobileActions?: ReactNode;
};

/** Sticky mobile header with brand title, KST badge, action slot, and category tabs. */
export function MobileCategoryTabs({
  navItems,
  mobileActions,
}: MobileCategoryTabsProps) {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-surface/95 backdrop-blur-xs lg:hidden">
      <div className="flex h-13 items-center justify-between gap-3 px-4">
        <div className="flex min-w-0 items-center gap-2">
          <Link
            href="/"
            className="flex items-center gap-2 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
          >
            <span className="inline-flex size-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <CalendarDays className="size-3.5" aria-hidden="true" />
            </span>
            <span className="truncate text-sm font-bold tracking-tight text-foreground">
              스포츠 일정
            </span>
          </Link>
          <span className="inline-flex shrink-0 items-center rounded border border-border bg-surface-subtle px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-muted-foreground">
            KST
          </span>
        </div>

        {mobileActions ? (
          <div className="flex shrink-0 items-center">{mobileActions}</div>
        ) : null}
      </div>

      <nav
        aria-label="모바일 종목 카테고리"
        className="no-scrollbar flex items-center gap-1 overflow-x-auto border-t border-border/70 px-3"
      >
        {navItems.map((item) => {
          const isActive = isNavItemActive(pathname, item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "relative inline-flex shrink-0 items-center gap-1.5 px-3 py-2.5 text-sm whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-slate-900",
                isActive
                  ? "font-semibold text-foreground"
                  : "font-medium text-muted-foreground hover:text-foreground",
              )}
            >
              <NavIcon
                icon={item.icon}
                className={cn(
                  "size-3.5 shrink-0",
                  isActive && item.icon === "football" && "text-football",
                  isActive && item.icon === "lol" && "text-lol",
                  isActive && item.icon === "home" && "text-foreground",
                  !isActive && "text-slate-400",
                )}
              />
              <span>{item.shortLabel}</span>
              {isActive ? (
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute inset-x-2 bottom-0 h-0.5 rounded-full",
                    item.icon === "football" && "bg-football",
                    item.icon === "lol" && "bg-lol",
                    item.icon === "home" && "bg-foreground",
                  )}
                />
              ) : null}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
