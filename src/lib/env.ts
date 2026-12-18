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

const vertexServiceAccountSchema = z.object({
  project_id: z.string().min(1),
  client_email: z.string().min(1),
  private_key: z.string().min(1),
});

export type VertexAiEnv = {
  projectId: string;
  location: string;
  model: string;
  credentials: {
    client_email: string;
    private_key: string;
  };
};

let cachedVertexAiEnv: VertexAiEnv | null = null;

const readOptionalTrimmedEnv = (key: string): string | undefined => {
  const raw = process.env[key];
  if (raw === undefined) {
    return undefined;
  }

  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : undefined;
};

/**
 * Lazily parses and caches Vertex AI credentials and model settings.
 * Kept separate from getServerEnv() so routes and local dev without GCP keys stay unaffected.
 */
export const getVertexAiEnv = (): VertexAiEnv => {
  if (cachedVertexAiEnv !== null) {
    return cachedVertexAiEnv;
  }

  const rawKey = readOptionalTrimmedEnv("GCP_SERVICE_ACCOUNT_KEY");
  if (!rawKey) {
    throw new Error("Missing or invalid Vertex AI environment variable: GCP_SERVICE_ACCOUNT_KEY");
  }

  const jsonPayload = rawKey.startsWith("{")
    ? rawKey
    : Buffer.from(rawKey, "base64").toString("utf8");

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(jsonPayload);
  } catch {
    throw new Error("Invalid Vertex AI service account JSON in GCP_SERVICE_ACCOUNT_KEY");
  }

  const parsedCredentials = vertexServiceAccountSchema.safeParse(parsedJson);
  if (!parsedCredentials.success) {
    const invalidFields = parsedCredentials.error.issues
      .map((issue) => issue.path.join("."))
      .filter((field) => field.length > 0);
    const fieldSummary = invalidFields.length > 0 ? invalidFields.join(", ") : "unknown";
    throw new Error(`Invalid GCP_SERVICE_ACCOUNT_KEY fields: ${fieldSummary}`);
  }

  const normalizedPrivateKey = parsedCredentials.data.private_key.replace(/\\n/g, "\n");

  cachedVertexAiEnv = {
    projectId: readOptionalTrimmedEnv("GCP_PROJECT_ID") ?? parsedCredentials.data.project_id,
    location: readOptionalTrimmedEnv("GCP_LOCATION") ?? "global",
    model: readOptionalTrimmedEnv("GCP_VERTEX_MODEL") ?? "gemini-4-neon",
    credentials: {
      client_email: parsedCredentials.data.client_email,
      private_key: normalizedPrivateKey,
    },
  };

  return cachedVertexAiEnv;
};
