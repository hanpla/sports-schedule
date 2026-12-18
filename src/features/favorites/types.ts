import type { Sport } from "@/lib/db/schema";

export type TeamKey = `${Sport}:${string}`;

export type FavoritesStorage = {
  version: 1;
  teamKeys: string[];
};

export type FavoriteTeamMeta = {
  teamKey: string;
  sport: Sport;
  name: string;
};
