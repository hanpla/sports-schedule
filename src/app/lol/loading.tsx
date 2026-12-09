export default function LolLoading() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="리그 오브 레전드 일정 로딩 중"
      className="space-y-5"
    >
      <div className="space-y-2">
        <div className="h-4 w-36 animate-pulse rounded bg-surface-subtle motion-reduce:animate-none" />
        <div className="h-8 w-56 animate-pulse rounded bg-surface-subtle motion-reduce:animate-none" />
        <div className="h-4 w-80 max-w-full animate-pulse rounded bg-surface-subtle motion-reduce:animate-none" />
      </div>

      <div className="space-y-3 rounded-xl border border-border bg-surface p-3.5 sm:p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="h-9 w-36 animate-pulse rounded-lg bg-surface-subtle motion-reduce:animate-none" />
          <div className="h-8 w-16 animate-pulse rounded-lg bg-surface-subtle motion-reduce:animate-none" />
        </div>
        <div className="h-10 w-full animate-pulse rounded-lg bg-surface-subtle motion-reduce:animate-none" />
        <div className="flex gap-1.5 border-t border-border/70 pt-2.5">
          {Array.from({ length: 5 }, (_, index) => (
            <div
              key={index}
              className="h-7 w-16 animate-pulse rounded-full bg-surface-subtle motion-reduce:animate-none"
            />
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between px-0.5">
        <div className="h-5 w-44 animate-pulse rounded bg-surface-subtle motion-reduce:animate-none" />
        <div className="h-4 w-28 animate-pulse rounded bg-surface-subtle motion-reduce:animate-none" />
      </div>

      <div className="space-y-4">
        {Array.from({ length: 2 }, (_, groupIndex) => (
          <div key={groupIndex} className="space-y-2.5">
            <div className="h-6 w-32 animate-pulse rounded bg-surface-subtle motion-reduce:animate-none" />
            <div className="h-24 w-full animate-pulse rounded-lg border border-border bg-surface motion-reduce:animate-none" />
            <div className="h-24 w-full animate-pulse rounded-lg border border-border bg-surface motion-reduce:animate-none" />
          </div>
        ))}
      </div>
    </div>
  );
}
