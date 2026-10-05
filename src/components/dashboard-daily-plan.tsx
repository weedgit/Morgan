import { Fragment } from "react";
import Link from "next/link";
import { formatHours } from "@/lib/constants";
import { formatDailyRange } from "@/lib/daily-datetime";
import { dayLabel } from "@/lib/dates";
import { prisma } from "@/lib/db";
import { workPageHref } from "@/lib/work";
import { Avatar, Card, TableIndexHeader } from "@/components/ui";

const STATUS_LABEL: Record<string, string> = {
  TODO: "To Do",
  IN_PROCESS: "In Process",
  COMPLETE: "Complete",
  FAIL: "Fail",
};

const STATUS_PILL: Record<string, string> = {
  TODO: "bg-slate-100 text-slate-600",
  IN_PROCESS: "bg-sky-50 text-sky-700",
  COMPLETE: "bg-emerald-50 text-emerald-700",
  FAIL: "bg-rose-50 text-rose-700",
};

const STATUS_DOT: Record<string, string> = {
  TODO: "bg-slate-400",
  IN_PROCESS: "bg-sky-500",
  COMPLETE: "bg-emerald-500",
  FAIL: "bg-rose-500",
};

const TASK_KIND = {
  FUND: { box: "bg-amber-50 text-amber-600", icon: "fund" as const, label: "Fund" },
  COMMON: { box: "bg-indigo-50 text-indigo-600", icon: "common" as const, label: "Common" },
};

export async function DashboardMembersDailyPlan({ today }: { today: string }) {
  const members = await prisma.user.findMany({
    where: { role: "MEMBER", active: true },
    orderBy: { name: "asc" },
    select: { id: true, name: true, avatar: true },
  });

  if (members.length === 0) return null;

  const memberIds = members.map((m) => m.id);
  const tasks = await prisma.dailyTask.findMany({
    where: { date: today, userId: { in: memberIds } },
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      userId: true,
      title: true,
      description: true,
      status: true,
      progress: true,
      spentHours: true,
      timeFrom: true,
      timeTo: true,
      task: { select: { visibility: true } },
    },
  });

  const byUser = new Map<number, typeof tasks>();
  for (const t of tasks) {
    const list = byUser.get(t.userId) ?? [];
    list.push(t);
    byUser.set(t.userId, list);
  }

  return (
    <Card
      className="overflow-hidden rounded-xl border-slate-200 shadow-sm"
      title={
        <span className="block">
          <span className="block text-base font-semibold tracking-tight text-slate-900">Daily plan of members</span>
          <span className="mt-1 block text-sm font-normal text-slate-500">
            {members.length} members · tasks and logged hours for {dayLabel(today)}.
          </span>
        </span>
      }
      bodyClassName="p-0"
      actions={
        <Link href={workPageHref({ date: today })} className="text-sm font-medium whitespace-nowrap text-brand hover:underline">
          Open work
        </Link>
      }
    >
      <table className="table plan-table">
        <thead>
          <tr>
            <TableIndexHeader />
            <th>Member</th>
            <th>Daily To Dos</th>
            <th className="w-28 text-center">Total spend</th>
          </tr>
        </thead>
        <tbody>
          {members.map((m, i) => {
            const mine = byUser.get(m.id) ?? [];
            const rows = mine.length > 0 ? mine : [null];
            const spent = mine.reduce((sum, d) => sum + d.spentHours, 0);
            return (
            <Fragment key={m.id}>
            {rows.map((d, j) => (
              <tr key={d?.id ?? `empty-${m.id}`} className={j === rows.length - 1 ? "plan-member-end" : undefined}>
                {j === 0 && (
                  <>
                    <td rowSpan={rows.length} className="tabular-nums text-slate-400">
                      {i + 1}
                    </td>
                    <td rowSpan={rows.length}>
                      <Link
                        href={workPageHref({ date: today, memberId: m.id })}
                        className="flex items-center gap-2.5 font-medium text-slate-800 hover:text-brand"
                      >
                        <Avatar name={m.name} avatar={m.avatar} size={32} />
                        {m.name}
                      </Link>
                    </td>
                  </>
                )}
                {d ? (
                  <td>
                    <TaskCard task={d} planDate={today} />
                  </td>
                ) : (
                  <td className="text-sm text-slate-400">No daily To Dos</td>
                )}
                {j === 0 && (
                  <td rowSpan={rows.length} className="text-center">
                    <p className="text-lg font-semibold tabular-nums text-slate-900">{formatHours(spent)}</p>
                    <p className="text-xs text-slate-400">
                      ({mine.length} {mine.length === 1 ? "task" : "tasks"})
                    </p>
                  </td>
                )}
              </tr>
            ))}
            {i < members.length - 1 && (
              <tr className="plan-member-rule" aria-hidden="true">
                <td colSpan={4}>
                  <div className="h-0.5 bg-slate-300" />
                </td>
              </tr>
            )}
            </Fragment>
            );
          })}
        </tbody>
      </table>
    </Card>
  );
}

function TaskCard({
  task,
  planDate,
}: {
  task: {
    id: number;
    title: string;
    description: string | null;
    status: string;
    progress: number;
    spentHours: number;
    timeFrom: string | null;
    timeTo: string | null;
    task: { visibility: string } | null;
  };
  planDate: string;
}) {
  const description = task.description?.trim();
  const tone = task.task?.visibility === "FUND" ? TASK_KIND.FUND : TASK_KIND.COMMON;

  const time = formatDailyRange(task.timeFrom, task.timeTo, planDate);

  return (
    <div className="grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-sm">
      <span className={`flex size-8 shrink-0 items-center justify-center rounded-lg ${tone.box}`} title={tone.label}>
        <KindIcon name={tone.icon} />
      </span>
      <div className="flex min-w-0 items-center gap-2">
        <Link href={`/work/daily/${task.id}`} className="shrink-0 text-sm font-semibold text-slate-900 hover:text-brand">
          {task.title}
        </Link>
        {description && <p className="min-w-0 truncate text-xs text-slate-500">{description}</p>}
      </div>
      <div className="grid grid-cols-[9.25rem_1px_4.75rem_1px_10.75rem] items-center">
        <MetaField label="Time">
          <span className="inline-flex items-center gap-1.5 text-xs tabular-nums whitespace-nowrap text-slate-600">
            <ClockIcon />
            {time}
          </span>
        </MetaField>
        <CardDivider />
        <MetaField label="Spend">
          <span className="text-sm tabular-nums whitespace-nowrap text-slate-700">{formatHours(task.spentHours)}</span>
        </MetaField>
        <CardDivider />
        <MetaField label="Status">
          <PlanStatus status={task.status} progress={task.progress} />
        </MetaField>
      </div>
    </div>
  );
}

function MetaField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col justify-center gap-0.5 px-3 first:pl-0">
      <span className="text-[10px] font-medium tracking-wide text-slate-400 uppercase">{label}</span>
      <div className="flex h-6 items-center">{children}</div>
    </div>
  );
}

function CardDivider() {
  return <span className="h-8 w-px bg-slate-200" aria-hidden />;
}

function PlanStatus({ status, progress }: { status: string; progress: number }) {
  const label = STATUS_LABEL[status] ?? status;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap ${STATUS_PILL[status] ?? STATUS_PILL.TODO}`}>
      <span className={`size-1.5 rounded-full ${STATUS_DOT[status] ?? STATUS_DOT.TODO}`} />
      {label}
      {status === "IN_PROCESS" ? ` · ${progress}%` : ""}
    </span>
  );
}

function ClockIcon() {
  return (
    <svg className="size-3.5 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <circle cx="12" cy="12" r="8" />
      <path strokeLinecap="round" d="M12 8v4.5l3 2" />
    </svg>
  );
}

function KindIcon({ name }: { name: "fund" | "common" }) {
  const common = { className: "size-4", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, "aria-hidden": true } as const;
  if (name === "fund") {
    return (
      <svg {...common}>
        <ellipse cx="12" cy="7" rx="7" ry="3" />
        <path strokeLinecap="round" d="M5 7v4c0 1.7 3.1 3 7 3s7-1.3 7-3V7" />
        <path strokeLinecap="round" d="M5 11v4c0 1.7 3.1 3 7 3s7-1.3 7-3v-4" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <rect x="6" y="3.5" width="12" height="17" rx="2" />
      <path strokeLinecap="round" d="M9 3.5h6v2.5H9zM9 11h6M9 15h4" />
    </svg>
  );
}
