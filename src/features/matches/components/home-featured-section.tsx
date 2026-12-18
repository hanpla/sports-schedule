"use client";

import { useId } from "react";
import { SectionHeader } from "@/components/common/section-header";
import type { FeaturedMatchItem } from "../types";
import { HomeFeaturedCard } from "./home-featured-card";

export type HomeFeaturedSectionProps = {
  matches: FeaturedMatchItem[];
};

/** Home page AI-curated featured matches section displayed in an adaptive editorial grid. */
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
          <span
            className="h-4 w-[3px] shrink-0 bg-foreground"
            aria-hidden="true"
          />
        }
        title="AI 추천 경기"
        meta={`${matches.length}경기`}
      />

      <div
        className={
          matches.length === 1
            ? "grid grid-cols-1"
            : "grid grid-cols-1 gap-3.5 sm:grid-cols-2"
        }
      >
        {matches.map((match) => (
          <HomeFeaturedCard key={match.id} match={match} />
        ))}
      </div>
    </section>
  );
}
