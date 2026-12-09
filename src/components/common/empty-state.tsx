import type { ReactNode } from "react";
import Link from "next/link";
import { CalendarX2 } from "lucide-react";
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
        "rounded-lg border border-dashed border-border bg-surface px-6 py-12 text-center",
        className,
      )}
    >
      <div className="mx-auto mb-3 flex size-11 items-center justify-center rounded-full border border-border bg-surface-subtle text-muted-foreground">
        <CalendarX2 className="size-5" aria-hidden="true" />
      </div>
      <h3 className="text-base font-semibold text-foreground">{title}</h3>
      {description ? (
        <p className="mx-auto mt-1.5 max-w-md text-sm text-muted-foreground">
          {description}
        </p>
      ) : null}
      {hasPrimaryAction || secondaryAction ? (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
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
