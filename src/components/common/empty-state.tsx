import type { ReactNode } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type EmptyStateProps = {
  title: string;
  description?: string;
  actionLabel?: string;
  actionHref?: string;
  onAction?: () => void;
  secondaryAction?: ReactNode;
  className?: string;
};

/** Domain-agnostic empty state panel with optional primary link/button action and secondary slot. */
export function EmptyState({
  title,
  description,
  actionLabel,
  actionHref,
  onAction,
  secondaryAction,
  className,
}: EmptyStateProps) {
  const hasPrimaryAction = Boolean(actionLabel && (onAction || actionHref));

  return (
    <div
      className={cn(
        "rounded-sm border border-dashed border-border bg-surface/75 px-6 py-10 text-center",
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
          {actionLabel && onAction ? (
            <Button type="button" size="sm" onClick={onAction}>
              {actionLabel}
            </Button>
          ) : actionLabel && actionHref ? (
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
