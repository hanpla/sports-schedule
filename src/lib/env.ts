import "server-only";
import { z } from "zod";

const serverEnvSchema = z.object({
  FOOTBALL_TOKEN: z.string().min(1),
  PANDA_TOKEN: z.string().min(1),
  DATABASE_URL: z.string().min(1),
  DIRECT_URL: z.string().min(1),
  CRON_SECRET: z.string().min(1),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

let cachedEnv: ServerEnv | null = null;

/**
 * Lazily parses and caches required server environment variables.
 * Keeps module evaluation safe during build-time static analysis.
 */
export const getServerEnv = (): ServerEnv => {
  if (cachedEnv !== null) {
    return cachedEnv;
  }

  const parsed = serverEnvSchema.safeParse(process.env);
  if (!parsed.success) {
    const invalidKeys = parsed.error.issues
      .map((issue) => issue.path.join("."))
      .filter((key) => key.length > 0);
    const keySummary = invalidKeys.length > 0 ? invalidKeys.join(", ") : "unknown";
    throw new Error(`Missing or invalid server environment variables: ${keySummary}`);
  }

  cachedEnv = parsed.data;
  return cachedEnv;
};

export const getCronSecret = (): string => getServerEnv().CRON_SECRET;
