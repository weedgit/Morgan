export default function AppLoading() {
  return (
    <div className="space-y-6 py-2" aria-busy="true" aria-live="polite" aria-label="Loading page">
      <div className="flex items-center gap-3">
        <div className="h-4 w-4 animate-spin rounded-full border-2 border-slate-200 border-t-brand" />
        <p className="text-sm text-slate-500">Loading…</p>
      </div>
      <div className="animate-pulse space-y-4">
        <div className="h-7 w-56 max-w-full rounded bg-slate-100" />
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="h-52 rounded-lg border border-slate-200 bg-slate-50" />
          <div className="h-52 rounded-lg border border-slate-200 bg-slate-50 lg:col-span-1" />
          <div className="h-52 rounded-lg border border-slate-200 bg-slate-50" />
        </div>
        <div className="h-72 rounded-lg border border-slate-200 bg-slate-50" />
      </div>
    </div>
  );
}
