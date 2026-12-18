/** Responsive skeleton row matching the unified MatchRow CSS grid layout. */
export function MatchRowSkeleton() {
  return (
    <div className="px-3.5 py-3 sm:px-4 sm:py-2.5">
      <div className="grid grid-cols-[minmax(0,auto)_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 sm:grid-cols-[112px_1fr_88px_1fr_124px] sm:gap-y-0">
        <div className="col-start-1 row-start-1">
          <div className="h-3.5 w-16 animate-pulse rounded-[3px] bg-surface-muted motion-reduce:animate-none sm:h-4 sm:w-14" />
        </div>

        <div className="col-start-2 col-span-2 row-start-1 flex justify-end sm:col-start-5 sm:col-span-1 sm:row-start-1">
          <div className="h-3.5 w-20 animate-pulse rounded-[3px] bg-surface-muted motion-reduce:animate-none sm:w-16" />
        </div>

        <div className="col-start-1 col-span-2 row-start-2 flex items-center gap-2 sm:col-start-2 sm:col-span-1 sm:row-start-1 sm:flex-row-reverse">
          <div className="size-[22px] shrink-0 animate-pulse rounded-full bg-surface-muted motion-reduce:animate-none" />
          <div className="h-4 w-28 animate-pulse rounded-[3px] bg-surface-muted motion-reduce:animate-none sm:w-24" />
        </div>

        <div className="col-start-3 row-start-2 row-span-2 flex flex-col items-end gap-1.5 sm:col-start-3 sm:row-start-1 sm:row-span-1 sm:items-center">
          <div className="h-5 w-5 animate-pulse rounded-[3px] bg-surface-muted motion-reduce:animate-none sm:h-[22px] sm:w-11" />
          <div className="h-5 w-5 animate-pulse rounded-[3px] bg-surface-muted motion-reduce:animate-none sm:hidden" />
        </div>

        <div className="col-start-1 col-span-2 row-start-3 flex items-center gap-2 sm:col-start-4 sm:col-span-1 sm:row-start-1">
          <div className="size-[22px] shrink-0 animate-pulse rounded-full bg-surface-muted motion-reduce:animate-none" />
          <div className="h-4 w-24 animate-pulse rounded-[3px] bg-surface-muted motion-reduce:animate-none" />
        </div>
      </div>
    </div>
  );
}
