import Link from "next/link";

export function UsersPagination({
  page,
  pages,
  total,
  pageSize,
}: {
  page: number;
  pages: number;
  total: number;
  pageSize: number;
}) {
  if (pages <= 1) return null;

  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  const prevHref = page === 2 ? "/users" : `/users?page=${page - 1}`;
  const nextHref = `/users?page=${page + 1}`;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-200 px-5 py-3 text-sm text-slate-500">
      <span>
        {from}–{to} of {total}
      </span>
      <div className="flex items-center gap-1">
        {page > 1 ? (
          <Link href={prevHref} className="btn btn-secondary btn-sm">
            ‹ Prev
          </Link>
        ) : (
          <span className="btn btn-secondary btn-sm pointer-events-none opacity-40">‹ Prev</span>
        )}
        <span className="px-2 whitespace-nowrap">
          Page {page} / {pages}
        </span>
        {page < pages ? (
          <Link href={nextHref} className="btn btn-secondary btn-sm">
            Next ›
          </Link>
        ) : (
          <span className="btn btn-secondary btn-sm pointer-events-none opacity-40">Next ›</span>
        )}
      </div>
    </div>
  );
}
