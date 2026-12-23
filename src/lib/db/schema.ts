import { sql } from "drizzle-orm";
import {
  boolean,
  date,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";

export const SPORT_VALUES = ["football", "lol"] as const;
export type Sport = (typeof SPORT_VALUES)[number];

export const PROVIDER_VALUES = ["football-data", "pandascore"] as const;
export type Provider = (typeof PROVIDER_VALUES)[number];

export const MATCH_STATUS_VALUES = [
  "SCHEDULED",
  "LIVE",
  "FINISHED",
  "POSTPONED",
  "CANCELED",
] as const;
export type MatchStatus = (typeof MATCH_STATUS_VALUES)[number];

export const LEAGUE_CODE_VALUES = [
  "epl",
  "laliga",
  "bundesliga",
  "ucl",
  "lck",
  "fst",
  "msi",
  "ewc",
  "worlds",
] as const;
export type LeagueCode = (typeof LEAGUE_CODE_VALUES)[number];

export const leagues = pgTable("leagues", {
  code: text("code").primaryKey(),
  sport: text("sport", { enum: SPORT_VALUES }).notNull(),
  name: text("name").notNull(),
  provider: text("provider", { enum: PROVIDER_VALUES }).notNull(),
  externalLeagueId: text("external_league_id").notNull(),
  logoUrl: text("logo_url"),
  priority: integer("priority").notNull().default(100),
  isActive: boolean("is_active").notNull().default(true),
}).enableRLS();

export const matches = pgTable(
  "matches",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    provider: text("provider", { enum: PROVIDER_VALUES }).notNull(),
    sport: text("sport", { enum: SPORT_VALUES }).notNull(),
    externalId: text("external_id").notNull(),
    leagueCode: text("league_code", { enum: LEAGUE_CODE_VALUES })
      .notNull()
      .references(() => leagues.code),
    season: text("season").notNull(),
    round: text("round"),
    homeTeamId: text("home_team_id").notNull(),
    homeTeamName: text("home_team_name").notNull(),
    homeTeamLogo: text("home_team_logo"),
    awayTeamId: text("away_team_id").notNull(),
    awayTeamName: text("away_team_name").notNull(),
    awayTeamLogo: text("away_team_logo"),
    homeScore: integer("home_score"),
    awayScore: integer("away_score"),
    status: text("status", { enum: MATCH_STATUS_VALUES }).notNull(),
    statusDetail: text("status_detail"),
    startTime: timestamp("start_time", { withTimezone: true, mode: "date" }).notNull(),
    matchDateKst: date("match_date_kst", { mode: "string" }).notNull(),
    matchMonthKst: text("match_month_kst").notNull(),
    isFeatured: boolean("is_featured").notNull().default(false),
    featuredRank: integer("featured_rank"),
    featuredReason: text("featured_reason"),
    featuredSourceUrl: text("featured_source_url"),
    featuredUpdatedAt: timestamp("featured_updated_at", { withTimezone: true, mode: "date" }),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("uq_matches_provider_sport_external_id").on(
      table.provider,
      table.sport,
      table.externalId,
    ),
    index("idx_matches_sport_month_league_start").on(
      table.sport,
      table.matchMonthKst,
      table.leagueCode,
      table.startTime,
    ),
    index("idx_matches_sport_date_league_start").on(
      table.sport,
      table.matchDateKst,
      table.leagueCode,
      table.startTime,
    ),
    index("idx_matches_status_start").on(table.status, table.startTime),
    index("idx_matches_updated_at").on(table.updatedAt),
    index("idx_matches_live_start")
      .on(table.startTime)
      .where(sql`${table.status} = 'LIVE'`),
    index("idx_matches_featured")
      .on(table.isFeatured, table.featuredRank)
      .where(sql`${table.isFeatured} = true`),
  ],
).enableRLS();

export const standings = pgTable(
  "standings",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    leagueCode: text("league_code", { enum: LEAGUE_CODE_VALUES })
      .notNull()
      .references(() => leagues.code),
    season: text("season").notNull(),
    seasonStartDate: date("season_start_date", { mode: "string" }),
    seasonEndDate: date("season_end_date", { mode: "string" }),
    currentMatchday: integer("current_matchday"),
    stage: text("stage").notNull(),
    position: integer("position").notNull(),
    teamId: text("team_id").notNull(),
    teamName: text("team_name").notNull(),
    teamLogo: text("team_logo"),
    playedGames: integer("played_games").notNull(),
    won: integer("won").notNull(),
    draw: integer("draw").notNull(),
    lost: integer("lost").notNull(),
    points: integer("points").notNull(),
    goalsFor: integer("goals_for").notNull(),
    goalsAgainst: integer("goals_against").notNull(),
    goalDifference: integer("goal_difference").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("uq_standings_league_season_stage_team").on(
      table.leagueCode,
      table.season,
      table.stage,
      table.teamId,
    ),
    index("idx_standings_league_season_position").on(
      table.leagueCode,
      table.season,
      table.position,
    ),
  ],
).enableRLS();

export type LeagueRow = typeof leagues.$inferSelect;
export type NewLeagueRow = typeof leagues.$inferInsert;
export type MatchRow = typeof matches.$inferSelect;
export type NewMatchRow = typeof matches.$inferInsert;
export type StandingRow = typeof standings.$inferSelect;
export type NewStandingRow = typeof standings.$inferInsert;
