import Link from "next/link";

export function EnglishPagination({
  page,
  pages,
  total,
  pageSize,
  kind,
  userId,
  date,
  q,
}: {
  page: number;
  pages: number;
  total: number;
  pageSize: number;
  kind: "words" | "sentences";
  userId: number | null;
  date: string | null;
  q: string | null;
}) {
  if (pages <= 1) return null;

  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);

  const href = (p: number) => {
    const params = new URLSearchParams({ tab: kind });
    if (p > 1) params.set("page", String(p));
    if (userId) params.set("user", String(userId));
    if (date) params.set("date", date);
    if (q) params.set("q", q);
    return `/study/english?${params.toString()}`;
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-200 px-5 py-3 text-sm text-slate-500">
      <span>
        {from}–{to} of {total}
      </span>
      <div className="flex items-center gap-1">
        {page > 1 ? (
          <Link href={href(page - 1)} className="btn btn-secondary btn-sm">‹ Prev</Link>
        ) : (
          <span className="btn btn-secondary btn-sm pointer-events-none opacity-40">‹ Prev</span>
        )}
        <span className="px-2 whitespace-nowrap">
          Page {page} / {pages}
        </span>
        {page < pages ? (
          <Link href={href(page + 1)} className="btn btn-secondary btn-sm">Next ›</Link>
        ) : (
          <span className="btn btn-secondary btn-sm pointer-events-none opacity-40">Next ›</span>
        )}
      </div>
    </div>
  );
}
