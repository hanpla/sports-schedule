export type NavIconKey = "home" | "football" | "lol";

export type AppNavItem = {
  href: string;
  label: string;
  shortLabel: string;
  icon: NavIconKey;
};
