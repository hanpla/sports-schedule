import { z } from "zod";

import type { FeaturedSelection } from "./types";

export const featuredAiPickSchema = z.object({
  matchId: z.string().trim().min(1),
  reason: z.string().trim().min(1).max(100),
});

export const featuredAiResponseSchema = z.object({
  picks: z.array(featuredAiPickSchema).max(2),
});

export type FeaturedAiPick = z.infer<typeof featuredAiPickSchema>;
export type FeaturedAiResponse = z.infer<typeof featuredAiResponseSchema>;

export const FEATURED_RESPONSE_JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["picks"],
  properties: {
    picks: {
      type: "array",
      maxItems: 2,
      description: "Ordered list of 0 to 2 featured matches sorted by attention priority.",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["matchId", "reason"],
        properties: {
          matchId: {
            type: "string",
            description: "Exact matchId selected from the provided candidate match list.",
          },
          reason: {
            type: "string",
            description:
              "Single-sentence Korean news headline/catchphrase (20 to 50 chars) without URLs or media outlet names.",
          },
        },
      },
    },
  },
} as const;

const stripMarkdownCodeFence = (rawText: string): string => {
  const trimmed = rawText.trim();
  const match = /^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(trimmed);
  return match ? (match[1]?.trim() ?? "") : trimmed;
};

/**
 * Parses raw model JSON output, validates schema compliance, and whitelists IDs
 * against the provided candidate set while assigning sequential ranks (1..2).
 */
export const parseAndFilterFeaturedSelections = (
  rawText: string,
  validCandidateIds: ReadonlySet<string>,
): FeaturedSelection[] => {
  const cleanedText = stripMarkdownCodeFence(rawText);

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(cleanedText);
  } catch {
    throw new Error("Vertex AI featured response was not valid JSON");
  }

  const validated = featuredAiResponseSchema.safeParse(parsedJson);
  if (!validated.success) {
    const issuePaths = validated.error.issues
      .map((issue) => issue.path.join(".") || "root")
      .join(", ");
    throw new Error(`Vertex AI featured response failed schema validation (${issuePaths})`);
  }

  const selections: FeaturedSelection[] = [];
  const seenIds = new Set<string>();

  for (const pick of validated.data.picks) {
    if (!validCandidateIds.has(pick.matchId) || seenIds.has(pick.matchId)) {
      continue;
    }

    const normalizedReason = pick.reason.replace(/\s+/g, " ").trim();
    if (normalizedReason.length === 0) {
      continue;
    }

    seenIds.add(pick.matchId);
    const rank: 1 | 2 = selections.length === 0 ? 1 : 2;
    selections.push({
      matchId: pick.matchId,
      rank,
      reason: normalizedReason,
    });

    if (selections.length >= 2) {
      break;
    }
  }

  return selections;
};
