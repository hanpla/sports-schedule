import "server-only";

import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import { getVercelOidcToken } from "@vercel/oidc";
import { ExternalAccountClient } from "google-auth-library";

import type { Sport } from "@/lib/db/schema";
import { getVertexAiEnv, type VertexAiEnv } from "@/lib/env";

import {
  buildFeaturedSystemInstruction,
  buildFeaturedUserPrompt,
  VERTEX_AI_TIMEOUT_MS,
} from "../constants";
import { FEATURED_RESPONSE_JSON_SCHEMA, parseAndFilterFeaturedSelections } from "../schema";
import type { FeaturedCandidateMatch, FeaturedSelection } from "../types";

let cachedVertexAiClient: GoogleGenAI | null = null;

const getVertexAiClient = (env: VertexAiEnv): GoogleGenAI => {
  if (cachedVertexAiClient !== null) {
    return cachedVertexAiClient;
  }

  if (env.authMode === "wif") {
    const audience = `//iam.googleapis.com/projects/${env.wif.projectNumber}/locations/global/workloadIdentityPools/${env.wif.workloadIdentityPoolId}/providers/${env.wif.workloadIdentityPoolProviderId}`;
    const serviceAccountImpersonationUrl = `https://iamcredentials.googleapis.com/v1/projects/-/serviceAccounts/${env.wif.serviceAccountEmail}:generateAccessToken`;

    const authClient = ExternalAccountClient.fromJSON({
      type: "external_account",
      audience,
      subject_token_type: "urn:ietf:params:oauth:token-type:jwt",
      token_url: "https://sts.googleapis.com/v1/token",
      service_account_impersonation_url: serviceAccountImpersonationUrl,
      subject_token_supplier: {
        getSubjectToken: () => getVercelOidcToken(),
      },
    });

    if (!authClient) {
      throw new Error("Failed to initialize GCP Workload Identity Federation auth client");
    }

    cachedVertexAiClient = new GoogleGenAI({
      vertexai: true,
      project: env.projectId,
      location: env.location,
      googleAuthOptions: {
        authClient,
      },
      httpOptions: {
        timeout: VERTEX_AI_TIMEOUT_MS,
      },
    });

    return cachedVertexAiClient;
  }

  cachedVertexAiClient = new GoogleGenAI({
    vertexai: true,
    project: env.projectId,
    location: env.location,
    httpOptions: {
      timeout: VERTEX_AI_TIMEOUT_MS,
    },
  });

  return cachedVertexAiClient;
};

/**
 * Requests AI-curated featured match selections for a single sport via Vertex AI.
 * Short-circuits immediately without client initialization when candidates are empty.
 */
export const requestFeaturedSelectionsForSport = async (
  sport: Sport,
  todayKst: string,
  candidates: readonly FeaturedCandidateMatch[],
): Promise<FeaturedSelection[]> => {
  if (candidates.length === 0) {
    return [];
  }

  const env = getVertexAiEnv();
  const ai = getVertexAiClient(env);
  const response = await ai.models.generateContent({
    model: env.model,
    contents: buildFeaturedUserPrompt(sport, todayKst, candidates),
    config: {
      systemInstruction: buildFeaturedSystemInstruction(sport),
      tools: [{ googleSearch: {} }],
      responseMimeType: "application/json",
      responseJsonSchema: FEATURED_RESPONSE_JSON_SCHEMA,
      thinkingConfig: {
        thinkingLevel: ThinkingLevel.MEDIUM,
      },
      temperature: 0.3,
    },
  });

  const responseText = response.text?.trim();
  if (!responseText) {
    throw new Error(`Vertex AI returned an empty response for sport: ${sport}`);
  }

  const validCandidateIds = new Set(candidates.map((candidate) => candidate.id));
  return parseAndFilterFeaturedSelections(responseText, validCandidateIds);
};
