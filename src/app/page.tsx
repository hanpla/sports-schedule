export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col justify-center px-4 py-12">
      <div className="rounded-xl border border-border bg-surface p-8">
        <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
          KST 기준 통합 스코어보드
        </p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-foreground">
          스포츠 일정 · 해외축구 · LoL
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          해외축구 및 리그 오브 레전드 일정 대시보드를 준비 중입니다.
        </p>
      </div>
    </main>
  );
}
