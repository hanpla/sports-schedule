"use client";

import { useId } from "react";
import { Sparkles } from "lucide-react";
import { SectionHeader } from "@/components/common/section-header";
import type { FeaturedMatchItem } from "../types";
import { HomeFeaturedCard } from "./home-featured-card";

export type HomeFeaturedSectionProps = {
  matches: FeaturedMatchItem[];
};

/** Home page AI-curated featured matches section displayed in a responsive 2-column grid. */
export function HomeFeaturedSection({ matches }: HomeFeaturedSectionProps) {
  const headingId = useId();

  if (matches.length === 0) {
    return null;
  }

  return (
    <section aria-labelledby={headingId} className="space-y-3">
      <SectionHeader
        id={headingId}
        leading={
          <Sparkles
            className="size-4 shrink-0 text-primary"
            aria-hidden="true"
          />
        }
        title="AI 추천 경기"
        meta={`${matches.length}경기`}
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {matches.map((match) => (
          <HomeFeaturedCard key={match.id} match={match} />
        ))}
      </div>
    </section>
  );
}
