export function SkeletonCard() {
  return (
    <div className="surface-card p-5 animate-pulse">
      <div className="flex items-start gap-4">
        <div className="w-12 h-12 rounded-xl bg-[var(--bg-subtle)] shrink-0" />
        <div className="flex-1 space-y-2">
          <div className="h-4 rounded-md bg-[var(--bg-subtle)] w-1/2" />
          <div className="h-3 rounded-md bg-[var(--bg-subtle)] w-full" />
          <div className="h-3 rounded-md bg-[var(--bg-subtle)] w-4/5" />
        </div>
      </div>
      <div className="mt-4 pt-3 border-t border-hairline flex justify-between">
        <div className="h-3 rounded-full bg-[var(--bg-subtle)] w-24" />
        <div className="h-3 rounded-full bg-[var(--bg-subtle)] w-16" />
      </div>
    </div>
  );
}
