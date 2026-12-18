import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Barlow_Condensed, JetBrains_Mono } from "next/font/google";
import type { AppNavItem } from "@/components/layout/nav-types";
import { AppShell } from "@/components/layout/app-shell";
import { FavoritesManagerSheet } from "@/features/favorites/components/favorites-manager-sheet";
import "./globals.css";

const barlowCondensed = Barlow_Condensed({
  weight: ["600", "700"],
  variable: "--font-barlow-condensed",
  subsets: ["latin"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  weight: ["500", "600"],
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  display: "swap",
});

const APP_NAV_ITEMS: readonly AppNavItem[] = [
  { href: "/", label: "홈" },
  { href: "/football", label: "해외축구" },
  { href: "/lol", label: "LoL" },
];

export const metadata: Metadata = {
  title: "스포츠 일정 | 해외축구 · LoL",
  description:
    "해외축구(EPL·라리가·분데스리가·UCL)와 리그 오브 레전드(LCK·퍼스트 스탠드·MSI·EWC·롤드컵) 경기 일정 및 스코어를 KST 기준으로 한눈에 확인하세요.",
};

type RootLayoutProps = {
  children: ReactNode;
};

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html
      lang="ko"
      className={`${barlowCondensed.variable} ${jetbrainsMono.variable}`}
    >
      <head>
        <link
          rel="preconnect"
          href="https://cdn.jsdelivr.net"
          crossOrigin="anonymous"
        />
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
      </head>
      <body className="min-h-screen bg-background font-sans text-foreground antialiased">
        <AppShell
          navItems={APP_NAV_ITEMS}
          headerActions={<FavoritesManagerSheet />}
        >
          {children}
        </AppShell>
      </body>
    </html>
  );
}
