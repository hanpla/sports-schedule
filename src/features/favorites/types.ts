import type { LeagueCode, Sport } from "@/lib/db/schema";

export type TeamKey = `${Sport}:${string}`;

export type FavoritesStorage = {
  version: 1;
  leagueCodes: LeagueCode[];
  teamKeys: string[];
};

export type FavoriteTeamMeta = {
  teamKey: string;
  sport: Sport;
  name: string;
};
