import { config } from "dotenv";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { LEAGUES } from "../../features/matches/constants";
import { leagues } from "./schema";
import type { NewLeagueRow } from "./schema";

config({ path: ".env.local" });

const SEED_LEAGUES: NewLeagueRow[] = LEAGUES.map((league) => ({
  code: league.code,
  sport: league.sport,
  name: league.name,
  provider: league.provider,
  externalLeagueId: league.externalLeagueId,
  priority: league.priority,
  isActive: true,
}));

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
