export default function WorkLoading() {
  return (
    <div className="grid gap-6" aria-hidden>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="h-72 animate-pulse rounded-xl bg-white" />
        <div className="h-72 animate-pulse rounded-xl bg-white" />
      </div>
      <div className="h-80 animate-pulse rounded-xl bg-white" />
    </div>
  );
}
