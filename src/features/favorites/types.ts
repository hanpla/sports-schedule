import type { Sport } from "@/lib/db/schema";

export type TeamKey = `${Sport}:${string}`;

export type FavoriteTeamMeta = {
  teamKey: TeamKey;
  sport: Sport;
  name: string;
};

export type FavoritesStorage = {
  version: 2;
  teams: FavoriteTeamMeta[];
};
