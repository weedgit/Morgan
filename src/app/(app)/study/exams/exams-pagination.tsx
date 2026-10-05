import Link from "next/link";
import { MARK_HISTORY_COLUMNS } from "./mark-history-grid";

export function ExamsMarkPagination({
  page,
  pages,
  total,
  pageSize = MARK_HISTORY_COLUMNS,
}: {
  page: number;
  pages: number;
  total: number;
  pageSize?: number;
}) {
  if (pages <= 1) return null;

  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);

  const href = (p: number) => {
    if (p >= pages) return "/study/exams";
    if (p <= 1) return "/study/exams?page=1";
    return `/study/exams?page=${p}`;
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-200 px-5 py-3 text-sm text-slate-500">
      <span>
        Exams {from}–{to} of {total}
      </span>
      <div className="flex items-center gap-1">
        {page > 1 ? (
          <Link href={href(page - 1)} className="btn btn-secondary btn-sm">
            ‹ Prev
          </Link>
        ) : (
          <span className="btn btn-secondary btn-sm pointer-events-none opacity-40">‹ Prev</span>
        )}
        <span className="whitespace-nowrap px-2">
          Page {page} / {pages}
        </span>
        {page < pages ? (
          <Link href={href(page + 1)} className="btn btn-secondary btn-sm">
            Next ›
          </Link>
        ) : (
          <span className="btn btn-secondary btn-sm pointer-events-none opacity-40">Next ›</span>
        )}
      </div>
    </div>
  );
}
