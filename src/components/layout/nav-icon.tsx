import { Home, Swords, Trophy } from "lucide-react";
import type { NavIconKey } from "./nav-types";

export type NavIconProps = {
  icon: NavIconKey;
  className?: string;
};

/** Render a domain-agnostic navigation icon mapped from NavIconKey. */
export function NavIcon({ icon, className }: NavIconProps) {
  switch (icon) {
    case "home":
      return <Home className={className} aria-hidden="true" />;
    case "football":
      return <Trophy className={className} aria-hidden="true" />;
    case "lol":
      return <Swords className={className} aria-hidden="true" />;
  }
}
