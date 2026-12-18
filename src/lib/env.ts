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

const vertexAiWifSchema = z.object({
  projectNumber: z.string().regex(/^\d+$/),
  workloadIdentityPoolId: z.string().min(1),
  workloadIdentityPoolProviderId: z.string().min(1),
  serviceAccountEmail: z.email(),
});

export type VertexAiWifConfig = z.infer<typeof vertexAiWifSchema>;

export type VertexAiEnv =
  | {
      projectId: string;
      location: string;
      model: string;
      authMode: "wif";
      wif: VertexAiWifConfig;
    }
  | {
      projectId: string;
      location: string;
      model: string;
      authMode: "adc";
      wif: null;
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
 * Lazily parses and caches Vertex AI auth mode (WIF or local ADC) and model settings.
 * Kept separate from getServerEnv() so routes and local dev without GCP config stay unaffected.
 */
export const getVertexAiEnv = (): VertexAiEnv => {
  if (cachedVertexAiEnv !== null) {
    return cachedVertexAiEnv;
  }

  const projectId = readOptionalTrimmedEnv("GCP_PROJECT_ID");
  if (!projectId) {
    throw new Error("Missing or invalid server environment variables: GCP_PROJECT_ID");
  }

  const location = readOptionalTrimmedEnv("GCP_LOCATION") ?? "global";
  const model = readOptionalTrimmedEnv("GCP_VERTEX_MODEL") ?? "gemini-4-hydrogen";

  const wifEntries = [
    ["GCP_PROJECT_NUMBER", readOptionalTrimmedEnv("GCP_PROJECT_NUMBER")],
    ["GCP_WORKLOAD_IDENTITY_POOL_ID", readOptionalTrimmedEnv("GCP_WORKLOAD_IDENTITY_POOL_ID")],
    [
      "GCP_WORKLOAD_IDENTITY_POOL_PROVIDER_ID",
      readOptionalTrimmedEnv("GCP_WORKLOAD_IDENTITY_POOL_PROVIDER_ID"),
    ],
    ["GCP_SERVICE_ACCOUNT_EMAIL", readOptionalTrimmedEnv("GCP_SERVICE_ACCOUNT_EMAIL")],
  ] as const;

  const missingWifKeys = wifEntries
    .filter(([, value]) => value === undefined)
    .map(([key]) => key);

  if (missingWifKeys.length === wifEntries.length) {
    cachedVertexAiEnv = {
      projectId,
      location,
      model,
      authMode: "adc",
      wif: null,
    };
    return cachedVertexAiEnv;
  }

  if (missingWifKeys.length > 0) {
    throw new Error(
      `Incomplete Vertex AI Workload Identity Federation configuration; missing: ${missingWifKeys.join(", ")}`,
    );
  }

  const parsedWif = vertexAiWifSchema.safeParse({
    projectNumber: wifEntries[0][1],
    workloadIdentityPoolId: wifEntries[1][1],
    workloadIdentityPoolProviderId: wifEntries[2][1],
    serviceAccountEmail: wifEntries[3][1],
  });

  if (!parsedWif.success) {
    const invalidFields = parsedWif.error.issues
      .map((issue) => issue.path.join("."))
      .filter((field) => field.length > 0);
    const fieldSummary = invalidFields.length > 0 ? invalidFields.join(", ") : "unknown";
    throw new Error(`Invalid Vertex AI WIF environment variables: ${fieldSummary}`);
  }

  cachedVertexAiEnv = {
    projectId,
    location,
    model,
    authMode: "wif",
    wif: parsedWif.data,
  };

  return cachedVertexAiEnv;
};
