import { z } from "zod";
import { LEAGUE_CODES } from "@/features/matches/constants";

export const FAVORITES_STORAGE_KEY = "sports-schedule:favorites:v1";
export const FAVORITE_TEAM_LABELS_KEY = "sports-schedule:favorite-team-labels:v1";

export const favoritesStorageSchema = z.object({
  version: z.literal(1),
  leagueCodes: z.array(z.enum(LEAGUE_CODES)),
  teamKeys: z.array(z.string()),
});

export const favoriteTeamLabelsSchema = z.record(z.string(), z.string());
