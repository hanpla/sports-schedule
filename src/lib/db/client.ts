import "server-only";
import { drizzle } from "drizzle-orm/postgres-js";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import type { Sql } from "postgres";
import { getServerEnv } from "../env";
import * as schema from "./schema";

export type DbClient = PostgresJsDatabase<typeof schema>;

declare global {
  var __sportsSchedulePostgresClient: Sql | undefined;
  var __sportsScheduleDbClient: DbClient | undefined;
}

let productionClient: Sql | null = null;
let productionDb: DbClient | null = null;

const createPostgresClient = (): Sql => {
  const { DATABASE_URL } = getServerEnv();
  return postgres(DATABASE_URL, {
    prepare: false,
    max: 10,
  });
};

const getPostgresClient = (): Sql => {
  if (process.env.NODE_ENV !== "production") {
    if (!globalThis.__sportsSchedulePostgresClient) {
      globalThis.__sportsSchedulePostgresClient = createPostgresClient();
    }
    return globalThis.__sportsSchedulePostgresClient;
  }

  if (productionClient === null) {
    productionClient = createPostgresClient();
  }
  return productionClient;
};

/**
 * Returns the cached Drizzle ORM database client backed by a pooled postgres.js connection.
 * Safe for Supabase Supavisor Transaction Pooler (`prepare: false`).
 */
export const getDb = (): DbClient => {
  if (process.env.NODE_ENV !== "production") {
    if (!globalThis.__sportsScheduleDbClient) {
      globalThis.__sportsScheduleDbClient = drizzle(getPostgresClient(), {
        schema,
      });
    }
    return globalThis.__sportsScheduleDbClient;
  }

  if (productionDb === null) {
    productionDb = drizzle(getPostgresClient(), { schema });
  }
  return productionDb;
};
