export default function Loading() {
  return (
    <div className="animate-pulse space-y-8">
      <div className="space-y-3 border-b border-zinc-200/80 pb-6">
        <div className="h-8 w-64 rounded-xl bg-zinc-200/70" />
        <div className="h-4 w-96 max-w-full rounded-lg bg-zinc-200/50" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="h-28 rounded-2xl border border-zinc-200/60 bg-white" />
        <div className="h-28 rounded-2xl border border-zinc-200/60 bg-white" />
        <div className="h-28 rounded-2xl border border-zinc-200/60 bg-white" />
        <div className="h-28 rounded-2xl border border-zinc-200/60 bg-white" />
      </div>
      <div className="h-72 rounded-2xl border border-zinc-200/60 bg-white" />
    </div>
  );
}
