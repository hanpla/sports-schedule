import { config } from "dotenv";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { leagues } from "./schema";
import type { NewLeagueRow } from "./schema";

config({ path: ".env.local" });

const SEED_LEAGUES: NewLeagueRow[] = [
  {
    code: "epl",
    sport: "football",
    name: "EPL",
    provider: "football-data",
    externalLeagueId: "PL",
    priority: 10,
    isActive: true,
  },
  {
    code: "laliga",
    sport: "football",
    name: "라리가",
    provider: "football-data",
    externalLeagueId: "PD",
    priority: 20,
    isActive: true,
  },
  {
    code: "bundesliga",
    sport: "football",
    name: "분데스리가",
    provider: "football-data",
    externalLeagueId: "BL1",
    priority: 30,
    isActive: true,
  },
  {
    code: "ucl",
    sport: "football",
    name: "UCL",
    provider: "football-data",
    externalLeagueId: "CL",
    priority: 5,
    isActive: true,
  },
  {
    code: "lck",
    sport: "lol",
    name: "LCK",
    provider: "pandascore",
    externalLeagueId: "293",
    priority: 15,
    isActive: true,
  },
  {
    code: "msi",
    sport: "lol",
    name: "MSI",
    provider: "pandascore",
    externalLeagueId: "300",
    priority: 12,
    isActive: true,
  },
  {
    code: "ewc",
    sport: "lol",
    name: "EWC",
    provider: "pandascore",
    externalLeagueId: "5262",
    priority: 25,
    isActive: true,
  },
  {
    code: "worlds",
    sport: "lol",
    name: "롤드컵",
    provider: "pandascore",
    externalLeagueId: "297",
    priority: 1,
    isActive: true,
  },
];

const runSeed = async (): Promise<void> => {
  const databaseUrl = process.env.DIRECT_URL ?? process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("Missing DIRECT_URL or DATABASE_URL environment variable.");
  }

  const client = postgres(databaseUrl, { prepare: false, max: 1 });
  try {
    const db = drizzle(client);
    await db
      .insert(leagues)
      .values(SEED_LEAGUES)
      .onConflictDoUpdate({
        target: leagues.code,
        set: {
          sport: sql`excluded.sport`,
          name: sql`excluded.name`,
          provider: sql`excluded.provider`,
          externalLeagueId: sql`excluded.external_league_id`,
          priority: sql`excluded.priority`,
          isActive: sql`excluded.is_active`,
        },
      });

    console.log(`Seeded ${SEED_LEAGUES.length} leagues.`);
  } finally {
    await client.end();
  }
};

runSeed().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : "Unknown seed error";
  console.error(`Failed to seed leagues: ${message}`);
  process.exitCode = 1;
});
