import type { VariantProps } from "class-variance-authority";
import type { ComponentProps, HTMLAttributes } from "react";
import { cva } from "class-variance-authority";
import { cn } from "@/lib/utils";

const surfacePanelVariants = cva("overflow-hidden rounded-sm border bg-surface", {
  variants: {
    tone: {
      default: "border-border",
      live: "border-live-border border-t-2 border-t-live",
    },
  },
  defaultVariants: {
    tone: "default",
  },
});

const surfacePanelHeaderVariants = cva(
  "flex items-center justify-between gap-2 border-b px-3.5 py-2 sm:px-4",
  {
    variants: {
      tone: {
        default: "border-border-subtle bg-surface-subtle/65",
        live: "border-live-border bg-live-surface/80",
      },
    },
    defaultVariants: {
      tone: "default",
    },
  },
);

export type SurfacePanelProps = HTMLAttributes<HTMLElement> &
  VariantProps<typeof surfacePanelVariants> & {
    as?: "div" | "section";
  };

/** Domain-agnostic 1px-bordered surface container with optional live highlight tone. */
export function SurfacePanel({
  as = "div",
  tone,
  className,
  ...props
}: SurfacePanelProps) {
  const Component = as;

  return (
    <Component
      className={cn(surfacePanelVariants({ tone }), className)}
      {...props}
    />
  );
}

export type SurfacePanelHeaderProps = ComponentProps<"div"> &
  VariantProps<typeof surfacePanelHeaderVariants>;

/** Header bar displayed at the top of a SurfacePanel. */
export function SurfacePanelHeader({
  tone,
  className,
  ...props
}: SurfacePanelHeaderProps) {
  return (
    <div
      className={cn(surfacePanelHeaderVariants({ tone }), className)}
      {...props}
    />
  );
}

export type SurfacePanelListProps = ComponentProps<"div">;

/** Vertically divided list wrapper for rows inside a SurfacePanel. */
export function SurfacePanelList({
  className,
  ...props
}: SurfacePanelListProps) {
  return (
    <div
      className={cn("divide-y divide-border-subtle", className)}
      {...props}
    />
  );
}
