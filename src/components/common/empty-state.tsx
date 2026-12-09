import type { ReactNode } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type EmptyStateProps = {
  title: string;
  description?: string;
  actionLabel?: string;
  actionHref?: string;
  secondaryAction?: ReactNode;
  className?: string;
};

/** Domain-agnostic empty state panel with optional primary link action and secondary slot. */
export function EmptyState({
  title,
  description,
  actionLabel,
  actionHref,
  secondaryAction,
  className,
}: EmptyStateProps) {
  const hasPrimaryAction = Boolean(actionLabel && actionHref);

  return (
    <div
      className={cn(
        "rounded-lg border border-border bg-surface px-6 py-10 text-center",
        className,
      )}
    >
      <h3 className="text-sm font-semibold text-foreground">{title}</h3>
      {description ? (
        <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-muted-foreground">
          {description}
        </p>
      ) : null}
      {hasPrimaryAction || secondaryAction ? (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          {actionLabel && actionHref ? (
            <Button asChild size="sm">
              <Link href={actionHref}>{actionLabel}</Link>
            </Button>
          ) : null}
          {secondaryAction}
        </div>
      ) : null}
    </div>
  );
}
