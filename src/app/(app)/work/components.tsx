import { formatHours } from "@/lib/constants";
import { addDays, memberCanReviseCreated, parseDate } from "@/lib/dates";
import { averageTaskProgress } from "@/lib/task-progress";
import { DailyDayPercentInline } from "./work-daily-day-percent";
import { DailyOtherNote } from "./work-daily-note";
import { DailyTaskCard } from "./work-edit-daily-modal";
import type { DailyPlanDayHints } from "@/lib/daily-plan-helpers";
import { CopyLastDailyPlanButton } from "./work-copy-daily-plan-button";
import { NewDailyModalButton } from "./work-daily-modal";
import type { DailyRow } from "./daily-plan-types";
import { Badge, EmptyState, StatusBadge, TableIndexCell, TableIndexHeader } from "@/components/ui";

export type { DailyRow } from "./daily-plan-types";

export { TaskTable, type PlanEditContext, type TaskTableRow } from "./task-table";

const WEEKDAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const;

function ClockIcon() {
  return (
    <svg className="size-3.5 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <circle cx="12" cy="12" r="8" />
      <path strokeLinecap="round" d="M12 8v4.5l3 2" />
    </svg>
  );
}

export function DailyWeekBoard({
  weekKey,
  monthStart,
  monthEnd,
  items,
  logs,
  memberIds,
  dayHints,
  canEditDayProgress = false,
  canEditDaily = false,
  adminEdit = false,
  serverToday,
  serverNow,
  freshNotes,
}: {
  weekKey: string;
  monthStart: string;
  monthEnd: string;
  items: DailyRow[];
  logs: { userId: number; date: string; progress: number; totalHours: number; note?: string }[];
  memberIds: number[];
  dayHints?: Record<string, DailyPlanDayHints>;
  canEditDayProgress?: boolean;
  canEditDaily?: boolean;
  adminEdit?: boolean;
  serverToday: string;
  serverNow: string;
  freshNotes?: Set<string>;
}) {
  const today = serverToday;
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekKey, i));

  return (
    <div className="overflow-x-auto">
      <div className="grid min-w-[64rem] grid-cols-7 divide-x divide-neutral-200 border-t border-neutral-200">
        {days.map((day, index) => {
          const inMonth = day >= monthStart && day <= monthEnd;
          const mine = items.filter((i) => i.date === day);
          const spent = mine.reduce((s, i) => s + i.spentHours, 0);
          const singleMemberId = memberIds.length === 1 ? memberIds[0] : null;
          const log =
            singleMemberId != null ? logs.find((l) => l.userId === singleMemberId && l.date === day) : undefined;
          const dayHours = spent;
          const dayProgress =
            singleMemberId != null
              ? mine.length > 0
                ? (log?.progress ?? averageTaskProgress(mine))
                : 0
              : null;
          const d = parseDate(day);
          const hints = dayHints?.[day];
          const canAdd = inMonth && canEditDaily && singleMemberId != null && (adminEdit || day >= today);

          return (
            <div
              key={day}
              id={`day-${day}`}
              className={`flex min-h-[14rem] scroll-mt-4 flex-col bg-white ${day === today ? "shadow-[inset_0_0_0_2px_var(--color-brand)]" : ""} ${inMonth ? "" : "bg-slate-50/70"}`}
            >
              <header className="px-2.5 py-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[10px] font-semibold tracking-wide text-slate-400 uppercase">{WEEKDAY_NAMES[index]}</p>
                    <p className={`text-sm font-semibold ${day === today ? "text-brand" : "text-slate-900"}`}>
                      {d.getMonth() + 1}/{d.getDate()}
                      {day === today && <span className="ml-1 text-[10px] font-medium">Today</span>}
                    </p>
                  </div>
                  {dayProgress != null ? (
                    <span
                      className={`inline-flex items-center rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                        dayProgress > 0 ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      <DailyDayPercentInline
                        date={day}
                        memberId={singleMemberId!}
                        value={dayProgress}
                        canEdit={canEditDayProgress && inMonth && (adminEdit || day >= today)}
                        plain
                      />
                    </span>
                  ) : null}
                </div>
                <p className="mt-1 inline-flex items-center gap-1 text-xs tabular-nums text-slate-500">
                  <ClockIcon />
                  {formatHours(inMonth ? dayHours : 0)}
                </p>
              </header>
              <div className="flex flex-1 flex-col gap-2 px-2 pb-2">
                {!inMonth || mine.length === 0 ? (
                  <div className="flex flex-1 flex-col items-center justify-center gap-2 py-4 text-center">
                    <p className="text-xs text-slate-400">No daily To Dos</p>
                    {canAdd ? (
                      <div className="flex flex-col items-center gap-1.5">
                        <CopyLastDailyPlanButton
                          date={day}
                          memberId={singleMemberId}
                          copy={hints?.copy ?? null}
                          compact
                          className="text-[11px] font-medium text-slate-600 underline-offset-2 hover:text-brand hover:underline disabled:opacity-50"
                        />
                        <NewDailyModalButton
                          date={day}
                          memberId={singleMemberId}
                          serverPrefill={hints?.prefill ?? null}
                          label="+ Add To Do"
                          lockDate
                          buttonClassName="text-xs font-semibold text-brand hover:underline"
                        />
                      </div>
                    ) : null}
                  </div>
                ) : (
                  <>
                    {mine.map((item) => (
                      <DailyTaskCard
                        key={item.id}
                        item={item}
                        canEditDaily={canEditDaily}
                        mode={
                          !canEditDaily
                            ? null
                            : adminEdit || memberCanReviseCreated(item.createdAt, serverNow)
                              ? "full"
                              : "progress"
                        }
                        adminEdit={adminEdit}
                        serverNow={serverNow}
                      />
                    ))}
                    {canAdd && hints?.copy ? (
                      <CopyLastDailyPlanButton
                        date={day}
                        memberId={singleMemberId}
                        copy={hints.copy}
                        compact
                        className="mt-1 text-[10px] font-medium text-slate-500 underline-offset-2 hover:text-brand hover:underline"
                      />
                    ) : null}
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>
      <div className="grid min-w-[64rem] grid-cols-7 divide-x divide-neutral-200 border-t border-neutral-200">
        {days.map((day) => {
          const inMonth = day >= monthStart && day <= monthEnd;
          const singleMemberId = memberIds.length === 1 ? memberIds[0] : null;
          const log =
            singleMemberId != null ? logs.find((l) => l.userId === singleMemberId && l.date === day) : undefined;
          return (
            <DailyOtherNote
              key={day}
              date={day}
              memberId={singleMemberId}
              note={log?.note ?? ""}
              canEdit={Boolean(inMonth && canEditDaily && singleMemberId != null)}
              fresh={Boolean(singleMemberId != null && freshNotes?.has(`${singleMemberId}:${day}`))}
            />
          );
        })}
      </div>
    </div>
  );
}

export function DailyTable({ items }: { items: DailyRow[]; canEditDaily?: boolean }) {
  if (items.length === 0) return <EmptyState>No daily To Dos.</EmptyState>;
  return (
    <table className="table">
      <thead>
        <tr>
          <TableIndexHeader />
          <th>To Do</th>
          <th>Status</th>
          <th>Spent</th>
        </tr>
      </thead>
      <tbody>
        {items.map((d, i) => (
          <tr key={d.id}>
            <TableIndexCell n={i + 1} />
            <td>
              <p className="font-medium text-slate-900">{d.title}</p>
              {d.description && <p className="max-w-sm truncate text-xs text-slate-500">{d.description}</p>}
            </td>
            <td><StatusBadge status={d.status} progress={d.progress} /></td>
            <td>{formatHours(d.spentHours)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
