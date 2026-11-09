export default function Loading() {
  return (
    <div className="container-x py-12" aria-busy="true" aria-live="polite">
      <span className="sr-only">Loading…</span>
      <div className="h-9 w-64 animate-pulse rounded-lg bg-mist" />
      <div className="mt-4 h-4 w-96 max-w-full animate-pulse rounded bg-mist" />
      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="overflow-hidden rounded-2xl border border-line bg-white">
            <div className="aspect-[4/3] animate-pulse bg-mist" />
            <div className="space-y-3 p-5"><div className="h-3 w-1/2 animate-pulse rounded bg-mist" /><div className="h-5 w-4/5 animate-pulse rounded bg-mist" /><div className="h-3 w-full animate-pulse rounded bg-mist" /></div>
          </div>
        ))}
      </div>
    </div>
  );
}
