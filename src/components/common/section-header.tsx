import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

export type SectionHeaderMetaProps = ComponentProps<"span">;

/** Muted tabular-nums metadata text displayed inline within a section header. */
export function SectionHeaderMeta({
  className,
  ...props
}: SectionHeaderMetaProps) {
  return (
    <span
      className={cn(
        "font-mono tabular-nums text-[11px] font-medium text-muted-foreground",
        className,
      )}
      {...props}
    />
  );
}

export type SectionHeaderProps = {
  id?: string;
  title: ReactNode;
  leading?: ReactNode;
  meta?: ReactNode;
  action?: ReactNode;
  children?: ReactNode;
  className?: string;
};

/** Domain-agnostic section heading bar with optional leading icon, meta text, inline badges, and trailing action. */
export function SectionHeader({
  id,
  title,
  leading,
  meta,
  action,
  children,
  className,
}: SectionHeaderProps) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-between gap-2",
        className,
      )}
    >
      <div className="flex flex-wrap items-center gap-2">
        {leading}
        <h2
          id={id}
          className="tabular-nums text-[15px] font-bold tracking-tight text-foreground sm:text-base"
        >
          {title}
        </h2>
        {meta !== undefined && meta !== null ? (
          <SectionHeaderMeta>{meta}</SectionHeaderMeta>
        ) : null}
        {children}
      </div>
      {action}
    </div>
  );
}
