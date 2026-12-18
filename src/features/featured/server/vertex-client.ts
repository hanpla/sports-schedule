import "server-only";

import { GoogleGenAI } from "@google/genai";

import type { Sport } from "@/lib/db/schema";
import { getVertexAiEnv } from "@/lib/env";

import {
  buildFeaturedSystemInstruction,
  buildFeaturedUserPrompt,
  VERTEX_AI_TIMEOUT_MS,
} from "../constants";
import { FEATURED_RESPONSE_JSON_SCHEMA, parseAndFilterFeaturedSelections } from "../schema";
import type { FeaturedCandidateMatch, FeaturedSelection } from "../types";

let cachedVertexAiClient: GoogleGenAI | null = null;

const getVertexAiClient = (): GoogleGenAI => {
  if (cachedVertexAiClient !== null) {
    return cachedVertexAiClient;
  }

  const env = getVertexAiEnv();
  cachedVertexAiClient = new GoogleGenAI({
    vertexai: true,
    project: env.projectId,
    location: env.location,
    googleAuthOptions: {
      credentials: env.credentials,
    },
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
  const ai = getVertexAiClient();
  const response = await ai.models.generateContent({
    model: env.model,
    contents: buildFeaturedUserPrompt(sport, todayKst, candidates),
    config: {
      systemInstruction: buildFeaturedSystemInstruction(sport),
      tools: [{ googleSearch: {} }],
      responseMimeType: "application/json",
      responseJsonSchema: FEATURED_RESPONSE_JSON_SCHEMA,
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
