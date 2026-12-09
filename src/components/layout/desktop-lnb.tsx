"use client";

import type { ReactNode } from "react";
import { CalendarDays, Clock } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { NavIcon } from "./nav-icon";
import type { AppNavItem } from "./nav-types";
import { isNavItemActive } from "./nav-utils";

export type DesktopLnbProps = {
  navItems: readonly AppNavItem[];
  sidebarFooter?: ReactNode;
};

/** Fixed desktop left navigation sidebar for category routing and footer actions. */
export function DesktopLnb({ navItems, sidebarFooter }: DesktopLnbProps) {
  const pathname = usePathname();

  return (
    <aside
      aria-label="주 메뉴"
      className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-60 lg:flex-col lg:border-r lg:border-border lg:bg-surface"
    >
      <div className="flex h-16 items-center gap-2.5 border-b border-border px-5">
        <Link
          href="/"
          className="flex items-center gap-2.5 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
        >
          <span className="inline-flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <CalendarDays className="size-4" aria-hidden="true" />
          </span>
          <span className="flex flex-col leading-tight">
            <span className="text-sm font-bold tracking-tight text-foreground">
              스포츠 일정
            </span>
            <span className="text-[11px] font-medium text-muted-foreground">
              해외축구 · LoL
            </span>
          </span>
        </Link>
      </div>

      <nav aria-label="종목 카테고리" className="flex-1 space-y-1 px-3 py-4">
        {navItems.map((item) => {
          const isActive = isNavItemActive(pathname, item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "group flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-1",
                isActive
                  ? "bg-surface-subtle font-semibold text-foreground"
                  : "font-medium text-muted-foreground hover:bg-surface-subtle/70 hover:text-foreground",
              )}
            >
              <NavIcon
                icon={item.icon}
                className={cn(
                  "size-4 shrink-0 transition-colors",
                  isActive && item.icon === "football" && "text-football",
                  isActive && item.icon === "lol" && "text-lol",
                  isActive && item.icon === "home" && "text-foreground",
                  !isActive && "text-slate-400 group-hover:text-slate-600",
                )}
              />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="space-y-3 border-t border-border p-4">
        {sidebarFooter}
        <div className="flex items-center gap-1.5 px-1 text-xs font-medium text-muted-foreground">
          <Clock className="size-3.5 shrink-0 text-slate-400" aria-hidden="true" />
          <span>KST (한국 시간) 기준</span>
        </div>
      </div>
    </aside>
  );
}
