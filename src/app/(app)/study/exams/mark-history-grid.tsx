import Link from "next/link";

export const MARK_HISTORY_COLUMNS = 18;

export type MarkHistoryColumn = {
  id: number | null;
  date: string | null;
};

export type MarkHistoryMember = { id: number; name: string };

function shortExamDate(date: string) {
  const parts = date.split("-");
  if (parts.length !== 3) return date;
  const [y, m, d] = parts;
  return `${Number(m)}/${Number(d)}/${y}`;
}

function markHistoryColWidths(admin: boolean) {
  const idx = 3;
  const member = admin ? 7 : 0;
  const avg = 4;
  const exam = (100 - idx - member - avg) / MARK_HISTORY_COLUMNS;
  return { idx, member, avg, exam };
}

export function padMarkHistoryColumns(exams: { id: number; date: string }[]): MarkHistoryColumn[] {
  const columns: MarkHistoryColumn[] = exams.map((exam) => ({ id: exam.id, date: exam.date }));
  while (columns.length < MARK_HISTORY_COLUMNS) {
    columns.push({ id: null, date: null });
  }
  return columns;
}

export function MarkHistoryGrid({
  columns,
  members,
  scores,
  averages,
  admin,
}: {
  columns: MarkHistoryColumn[];
  members: MarkHistoryMember[];
  scores: Record<string, number | null | undefined>;
  averages: Record<number, number | null | undefined>;
  admin?: boolean;
}) {
  const w = markHistoryColWidths(!!admin);

  return (
    <table className="table table-mark-history">
      <colgroup>
        <col style={{ width: `${w.idx}%` }} />
        {admin ? <col style={{ width: `${w.member}%` }} /> : null}
        {columns.map((_, i) => (
          <col key={i} style={{ width: `${w.exam}%` }} />
        ))}
        <col style={{ width: `${w.avg}%` }} />
      </colgroup>
      <thead>
        <tr>
          <th className="col-idx">#</th>
          {admin ? (
            <th className="col-member truncate text-left">
              <span className="sr-only">Member</span>
            </th>
          ) : null}
          {columns.map((col, i) => (
            <th key={i} className="col-exam truncate" title={col.date ?? undefined}>
              {col.id == null ? (
                "—"
              ) : admin ? (
                <Link href={`/study/exams/${col.id}`} className="text-brand hover:underline" title={`Set marks · ${col.date}`}>
                  {shortExamDate(col.date!)}
                </Link>
              ) : (
                shortExamDate(col.date!)
              )}
            </th>
          ))}
          <th className="col-avg">Avg</th>
        </tr>
      </thead>
      <tbody>
        {members.map((member, i) => {
          const avg = averages[member.id];
          return (
            <tr key={member.id}>
              <td className="col-idx tabular-nums text-slate-400">{i + 1}</td>
              {admin ? (
                <td className="col-member truncate text-left font-medium text-slate-800" title={member.name}>
                  {member.name}
                </td>
              ) : null}
              {columns.map((col, j) => {
                if (col.id == null) {
                  return (
                    <td key={j} className="col-exam text-slate-400">
                      —
                    </td>
                  );
                }
                const score = scores[`${member.id}-${col.id}`];
                return (
                  <td key={j} className="col-exam tabular-nums text-slate-700">
                    {score != null ? score : "—"}
                  </td>
                );
              })}
              <td className="col-avg tabular-nums font-semibold text-slate-800">{avg != null ? Math.round(avg) : "—"}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
