import type { ReactNode } from "react";
import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser, type CurrentUser } from "@/lib/auth";
import { formatHours } from "@/lib/constants";
import {
  addDays,
  anchorDateInWeek,
  monthLabel,
  monthRange,
  parseDate,
  canMemberPlanPeriod,
  isCurrentPlanPeriod,
  todayStr,
  weekKeyOf,
  weekLabel,
} from "@/lib/dates";
import { prisma } from "@/lib/db";
import {
  getActiveMembers,
  resolveWorkMonthAndDate,
  resolveWorkWeekIndex,
  visibleTaskWhere,
  weeksInMonth,
  workPageHref,
} from "@/lib/work";
import { buildRollupMap, resolvedMonthPercent, resolvedWeekPercent } from "@/lib/task-progress";
import { WorkMemberTabBar } from "./work-member-tabs";
import { WorkMonthFilter } from "./work-month-filter";
import { Avatar, Card, EmptyState, TableIndexCell, TableIndexHeader, Tabs } from "@/components/ui";
import { DailyTable, DailyWeekBoard, TaskTable, type PlanEditContext, type TaskTableRow } from "./components";
import { dailyPlanHintsByDay, dailyPlanHintsForDay } from "@/lib/daily-plan-helpers";
import { WorkDailyPlanActions } from "./work-daily-plan-actions";
import { WorkPlanPercentField } from "./work-plan-percent-field";
import { NewTaskModalButton } from "./work-task-modal";

type Member = { id: number; name: string; avatar: string | null };

type PageQuery = {
  date: string;
  memberId: number | null;
  week: number;
};

function PlanSectionHeader({
  title,
  percent,
  subtitle,
  averageSpendHours,
  controls,
}: {
  title: string;
  percent?: number;
  subtitle: string;
  averageSpendHours?: number;
  controls?: ReactNode;
}) {
  return (
    <div className="border-b border-slate-200 bg-white px-5 py-4">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="min-w-0 shrink-0">
          <div className="flex items-center gap-2">
            <CalendarIcon />
            <h2 className="text-base font-semibold whitespace-nowrap text-slate-900">{title}</h2>
            {percent != null && (
              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">{percent}%</span>
            )}
          </div>
          <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
        </div>
        <div className="flex shrink-0 items-center gap-4">
          {controls ? <div className="flex items-center gap-2">{controls}</div> : null}
          {controls && averageSpendHours != null ? <span className="h-8 w-px bg-slate-200" aria-hidden /> : null}
          {averageSpendHours != null && (
            <div className="text-right">
              <p className="text-xs text-slate-400">Average spend</p>
              <p className="text-lg font-semibold tabular-nums text-emerald-600">{formatHours(averageSpendHours)}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function CalendarIcon() {
  return (
    <svg className="size-5 text-sky-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <rect x="3.5" y="5" width="17" height="15" rx="2" />
      <path strokeLinecap="round" d="M8 3.5V7M16 3.5V7M3.5 10h17" />
    </svg>
  );
}

function href(q: PageQuery) {
  return workPageHref({
    date: q.date,
    memberId: q.memberId ?? undefined,
    week: q.week,
  });
}

function daysInclusive(from: string, to: string): string[] {
  const days: string[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) days.push(d);
  return days;
}

/**
 * Average daily To-Do spend: mean hours on days that have spend &gt; 0.
 * Week view only counts dates inside `monthStart`–`monthEnd` (matches the daily grid).
 */
async function averageDailyPlanSpendHours(
  userId: number,
  from: string,
  to: string,
  monthStart: string,
  monthEnd: string,
): Promise<number> {
  const days = daysInclusive(from, to);
  if (days.length === 0) return 0;

  const taskByDate = await prisma.dailyTask.groupBy({
    by: ["date"],
    where: { userId, date: { gte: from, lte: to } },
    _sum: { spentHours: true },
  });

  const taskSumByDate = new Map(taskByDate.map((g) => [g.date, g._sum.spentHours ?? 0]));

  let total = 0;
  let activeDays = 0;
  for (const day of days) {
    if (day < monthStart || day > monthEnd) continue;
    const hours = taskSumByDate.get(day) ?? 0;
    if (hours <= 0) continue;
    total += hours;
    activeDays += 1;
  }
  return activeDays > 0 ? total / activeDays : 0;
}

export default async function WorkPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string; date?: string; member?: string; w?: string }>;
}) {
  const user = await requireUser();
  const sp = await searchParams;
  const admin = user.role === "ADMIN";
  const { month, date, start, end } = resolveWorkMonthAndDate(sp);
  const members = admin ? await getActiveMembers() : [];
  const weeks = weeksInMonth(month);
  const week = resolveWorkWeekIndex(sp.w, month, date);
  const weekKey = weeks[week - 1] ?? weekKeyOf(date);

  const effectiveMemberId = admin
    ? (() => {
        const n = Number(sp.member || "");
        if (Number.isFinite(n) && members.some((m) => m.id === n)) return n;
        return members[0]?.id ?? user.id;
      })()
    : user.id;

  if (admin && members.length > 0) {
    const raw = sp.member;
    const n = Number(raw || "");
    const memberInUrl =
      raw !== undefined && raw !== "" && Number.isFinite(n) && members.some((m) => m.id === n);
    if (!memberInUrl) {
      redirect(workPageHref({ date, memberId: effectiveMemberId, week }));
    }
  }

  const query: PageQuery = { date, memberId: effectiveMemberId, week };

  const weekPlanTasks = await prisma.task.findMany({
    where: {
      AND: [
        visibleTaskWhere(user),
        { periodType: "WEEK", periodKey: { in: weeks } },
        { assigneeId: effectiveMemberId },
      ],
    },
    select: { periodKey: true, status: true, progress: true },
  });

  const monthPlanTasks = await prisma.task.findMany({
    where: {
      AND: [
        visibleTaskWhere(user),
        { periodType: "MONTH", periodKey: month },
        { assigneeId: effectiveMemberId },
      ],
    },
    select: { status: true, progress: true },
  });

  const planRollups = await prisma.workPlanRollup.findMany({
    where: {
      userId: effectiveMemberId,
      OR: [
        { scope: "WEEK", periodKey: { in: weeks } },
        { scope: "MONTH", periodKey: month },
      ],
    },
    select: { scope: true, periodKey: true, progress: true },
  });

  const rollupMap = buildRollupMap(planRollups);
  const weekPercent = (wk: string) => resolvedWeekPercent(wk, weekPlanTasks, rollupMap);
  const currentWeekPercent = weekPercent(weekKey);
  const monthTotalPercent = resolvedMonthPercent(month, monthPlanTasks, rollupMap);

  const canEditPlanRollups = admin || effectiveMemberId === user.id;
  const canEditDailyPlan = canEditPlanRollups;
  const weekEnd = addDays(weekKey, 6);
  const [monthAverageSpend, weekAverageSpend] = await Promise.all([
    averageDailyPlanSpendHours(effectiveMemberId, start, end, start, end),
    averageDailyPlanSpendHours(effectiveMemberId, weekKey, weekEnd, start, end),
  ]);

  const memberTabItems = admin
    ? members.map((member) => ({
        id: member.id,
        href: href({ date, memberId: member.id, week }),
        name: member.name,
        avatar: member.avatar,
      }))
    : [
        {
          id: user.id,
          href: href({ date, memberId: user.id, week }),
          name: user.name,
          avatar: user.avatar,
        },
      ];

  const weekTabs = weeks.map((wk, i) => {
    const pct = weekPercent(wk);
    return {
      href: href({
        date: anchorDateInWeek(wk, month),
        memberId: effectiveMemberId,
        week: i + 1,
      }),
      label: `${i + 1}w · ${pct}%`,
      active: week === i + 1,
    };
  });

  const viewProps = {
    user,
    month,
    date,
    weekKey,
    memberId: effectiveMemberId,
    members,
    pageQuery: query,
  };

  const memberOptions = members.map((m) => ({ id: m.id, name: m.name }));
  const activeMemberName = admin
    ? (members.find((m) => m.id === effectiveMemberId)?.name ?? "Member")
    : user.name;

  const dailyHeaderHints =
    canEditDailyPlan && effectiveMemberId
      ? dailyPlanHintsForDay(
          date,
          await prisma.dailyTask.findMany({
            where: { userId: effectiveMemberId, date: { lt: date } },
            select: { date: true, title: true, description: true, createdAt: true },
            orderBy: [{ date: "asc" }, { createdAt: "asc" }],
          }),
        )
      : { prefill: null, copy: null };

  return (
    <div className="-mx-6 -mt-2 bg-slate-100 px-6 pt-4 pb-8">
      <div className="mb-6 space-y-3 overflow-hidden rounded-xl border border-slate-200 bg-white px-3 py-3 shadow-sm">
        <WorkMemberTabBar tabs={memberTabItems} activeMemberId={effectiveMemberId} />
        {admin ? (
          <div className="flex justify-end border-t border-slate-100 pt-3">
            <Suspense fallback={null}>
              <WorkMonthFilter month={month} />
            </Suspense>
          </div>
        ) : null}
      </div>

      <div className="mb-6 grid grid-cols-1 items-stretch gap-6 lg:grid-cols-2">
        <Card className="flex h-full min-h-0 flex-col overflow-hidden rounded-xl border-slate-200 shadow-sm" bodyClassName="flex min-h-0 flex-1 flex-col p-0">
          <PlanSectionHeader
            title={`Monthly plan · ${monthLabel(month)}`}
            percent={monthTotalPercent}
            subtitle="Manage monthly goals and track progress."
            averageSpendHours={monthAverageSpend}
            controls={
              <>
                <WorkPlanPercentField
                  label="Month total"
                  scope="MONTH"
                  periodKey={month}
                  memberId={effectiveMemberId}
                  value={monthTotalPercent}
                  canEdit={canEditPlanRollups && (admin || isCurrentPlanPeriod("MONTH", month))}
                />
                {admin ? (
                  <NewTaskModalButton
                    periodType="MONTH"
                    periodDate={start}
                    label="+ Month To Do"
                    buttonClassName="btn btn-primary btn-sm shrink-0"
                    admin={admin}
                    memberMode={false}
                    members={memberOptions}
                    defaultAssigneeId={effectiveMemberId}
                    memberName={activeMemberName}
                  />
                ) : null}
              </>
            }
          />
          <MonthView {...viewProps} embedded showDailySummary={false} />
        </Card>

        <Card className="flex h-full min-h-0 min-w-0 flex-col overflow-hidden rounded-xl border-slate-200 shadow-sm" bodyClassName="flex min-h-0 flex-1 flex-col p-0">
          <PlanSectionHeader
            title={`Weekly plan · ${weekLabel(weekKey)}`}
            percent={currentWeekPercent}
            subtitle="Track weekly progress and focus areas."
            averageSpendHours={weekAverageSpend}
            controls={
              <>
                <WorkPlanPercentField
                  label="Week total"
                  scope="WEEK"
                  periodKey={weekKey}
                  memberId={effectiveMemberId}
                  value={currentWeekPercent}
                  canEdit={canEditPlanRollups && (admin || canMemberPlanPeriod("WEEK", weekKey))}
                />
                {(admin || canMemberPlanPeriod("WEEK", weekKey)) ? (
                <NewTaskModalButton
                  periodType="WEEK"
                  periodDate={weekKey}
                  label="+ Week To Do"
                  buttonClassName="btn btn-primary btn-sm shrink-0"
                  admin={admin}
                  memberMode={!admin}
                  members={memberOptions}
                  defaultAssigneeId={effectiveMemberId}
                  memberName={activeMemberName}
                />
                ) : null}
              </>
            }
          />
          <Tabs items={weekTabs} />
          <WeekView {...viewProps} embedded showDailyGrid={false} />
        </Card>
      </div>

      <Card className="mb-6 overflow-hidden rounded-xl border-slate-200 shadow-sm" bodyClassName="p-0">
        <PlanSectionHeader
          title={`Daily plan · ${weekLabel(weekKey)}`}
          subtitle="Plan and track your daily tasks, time and spend."
          controls={
            canEditDailyPlan && (admin || date >= todayStr()) ? (
              <WorkDailyPlanActions
                date={date}
                memberId={admin ? effectiveMemberId : undefined}
                copy={dailyHeaderHints.copy}
                serverPrefill={dailyHeaderHints.prefill}
              />
            ) : null
          }
        />
        <WeekDaysPlanView {...viewProps} embedded />
      </Card>
    </div>
  );
}

type ViewProps = {
  user: CurrentUser;
  month: string;
  date: string;
  weekKey: string;
  memberId: number | null;
  members: Member[];
  pageQuery: PageQuery;
};

function peopleFor({ user, memberId, members }: ViewProps): Member[] {
  if (user.role !== "ADMIN") return [{ id: user.id, name: user.name, avatar: user.avatar }];
  return memberId ? members.filter((m) => m.id === memberId) : members;
}

async function periodTasks(props: ViewProps, periodType: "MONTH" | "WEEK", periodKey: string) {
  return prisma.task.findMany({
    where: {
      AND: [
        visibleTaskWhere(props.user),
        { periodType, periodKey },
        props.memberId ? { assigneeId: props.memberId } : {},
      ],
    },
    include: {
      assignee: { select: { name: true, avatar: true } },
      createdBy: { select: { name: true, avatar: true } },
    },
    orderBy: [{ status: "asc" }, { createdAt: "asc" }],
  });
}

function planEditContext(props: ViewProps): PlanEditContext {
  const admin = props.user.role === "ADMIN";
  let memberName = props.user.name;
  if (admin && props.memberId) {
    memberName = props.members.find((m) => m.id === props.memberId)?.name ?? memberName;
  }
  return {
    admin,
    userId: props.user.id,
    members: props.members.map((m) => ({ id: m.id, name: m.name })),
    memberName,
    serverToday: todayStr(),
  };
}

function mapPlanTasks(raw: Awaited<ReturnType<typeof periodTasks>>): TaskTableRow[] {
  return raw.map((t) => ({
    id: t.id,
    title: t.title,
    description: t.description,
    visibility: t.visibility,
    amount: t.amount,
    status: t.status,
    progress: t.progress,
    periodType: t.periodType,
    periodKey: t.periodKey,
    assignee: t.assignee,
    createdBy: t.createdBy,
    assigneeId: t.assigneeId,
    createdById: t.createdById,
  }));
}

async function MonthView(props: ViewProps & { showDailySummary?: boolean; embedded?: boolean }) {
  const showDailySummary = props.showDailySummary ?? false;
  const embedded = props.embedded ?? false;
  const { start, end } = monthRange(props.month);
  const people = peopleFor(props);
  const ids = people.map((p) => p.id);

  const tasks = mapPlanTasks(await periodTasks(props, "MONTH", props.month));
  const editContext = planEditContext(props);

  let dailySummary: ReactNode = null;
  if (showDailySummary) {
    const [dailyGroups, logGroups] = await Promise.all([
      prisma.dailyTask.groupBy({
        by: ["userId", "status"],
        where: { userId: { in: ids }, date: { gte: start, lte: end } },
        _count: { _all: true },
        _sum: { spentHours: true },
      }),
      prisma.dailyWorkLog.groupBy({
        by: ["userId"],
        where: { userId: { in: ids }, date: { gte: start, lte: end } },
        _sum: { totalHours: true },
      }),
    ]);

    const rows = people.map((p) => {
      const mine = dailyGroups.filter((g) => g.userId === p.id);
      const count = (s: string) => mine.find((g) => g.status === s)?._count._all ?? 0;
      return {
        ...p,
        todo: count("TODO"),
        inProcess: count("IN_PROCESS"),
        complete: count("COMPLETE"),
        fail: count("FAIL"),
        spent: mine.reduce((s, g) => s + (g._sum.spentHours ?? 0), 0),
        working: logGroups.find((g) => g.userId === p.id)?._sum.totalHours ?? 0,
      };
    });

    dailySummary = embedded ? (
      <div className="border-t border-neutral-200">
        <p className="border-b border-neutral-200 px-5 py-2.5 text-sm font-semibold text-slate-800">Daily work summary for the month</p>
        <table className="table">
          <thead>
            <tr>
              <TableIndexHeader />
              <th>Member</th>
              <th>To Do</th>
              <th>In Process</th>
              <th>Complete</th>
              <th>Fail</th>
              <th>Spent time</th>
              <th>Total working time</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.id}>
                <TableIndexCell n={i + 1} />
                <td>
                  <div className="flex items-center gap-2">
                    <Avatar name={r.name} avatar={r.avatar} size={24} /> {r.name}
                  </div>
                </td>
                <td>{r.todo}</td>
                <td>{r.inProcess}</td>
                <td className="text-emerald-700">{r.complete}</td>
                <td className="text-rose-700">{r.fail}</td>
                <td>{formatHours(r.spent)}</td>
                <td>{formatHours(r.working)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    ) : (
      <Card title="Daily work summary for the month" bodyClassName="p-0">
        <table className="table">
          <thead>
            <tr>
              <TableIndexHeader />
              <th>Member</th>
              <th>To Do</th>
              <th>In Process</th>
              <th>Complete</th>
              <th>Fail</th>
              <th>Spent time</th>
              <th>Total working time</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.id}>
                <TableIndexCell n={i + 1} />
                <td>
                  <div className="flex items-center gap-2">
                    <Avatar name={r.name} avatar={r.avatar} size={24} /> {r.name}
                  </div>
                </td>
                <td>{r.todo}</td>
                <td>{r.inProcess}</td>
                <td className="text-emerald-700">{r.complete}</td>
                <td className="text-rose-700">{r.fail}</td>
                <td>{formatHours(r.spent)}</td>
                <td>{formatHours(r.working)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    );
  }

  if (embedded) {
    return (
      <>
        <TaskTable tasks={tasks} planLayout editContext={editContext} />
        {dailySummary}
      </>
    );
  }

  return (
    <div className="space-y-6">
      <Card title={`Month To Dos (${tasks.length})`} bodyClassName="p-0">
        <TaskTable tasks={tasks} editContext={editContext} />
      </Card>
      {dailySummary}
    </div>
  );
}

async function WeekView(props: ViewProps & { showDailyGrid?: boolean; embedded?: boolean }) {
  const showDailyGrid = props.showDailyGrid ?? false;
  const embedded = props.embedded ?? false;
  const wk = props.weekKey;
  const days = Array.from({ length: 7 }, (_, i) => addDays(wk, i));
  const people = peopleFor(props);
  const ids = people.map((p) => p.id);
  const { start, end } = monthRange(props.month);
  const { pageQuery } = props;

  const tasks = mapPlanTasks(await periodTasks(props, "WEEK", wk));
  const editContext = planEditContext(props);

  let dailyGrid: ReactNode = null;
  if (showDailyGrid) {
    const [dailyGroups, logs] = await Promise.all([
      prisma.dailyTask.groupBy({
        by: ["userId", "date"],
        where: { userId: { in: ids }, date: { gte: days[0], lte: days[6] } },
        _count: { _all: true },
      }),
      prisma.dailyWorkLog.findMany({ where: { userId: { in: ids }, date: { gte: days[0], lte: days[6] } } }),
    ]);

    const today = todayStr();

    dailyGrid = embedded ? (
      <div className="border-t border-neutral-200 overflow-x-auto">
        <p className="border-b border-neutral-200 px-5 py-2.5 text-sm font-semibold text-slate-800">Daily work this week</p>
        <table className="table">
          <thead>
            <tr>
              <TableIndexHeader />
              <th>Member</th>
              {days.map((d) => {
                const inMonth = d >= start && d <= end;
                return (
                  <th key={d} className={d === today ? "!text-brand" : inMonth ? "" : "text-slate-300"}>
                    {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][parseDate(d).getDay()]} {parseDate(d).getDate()}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {people.map((p, i) => (
              <tr key={p.id}>
                <TableIndexCell n={i + 1} />
                <td>
                  <div className="flex items-center gap-2">
                    <Avatar name={p.name} avatar={p.avatar} size={24} /> {p.name}
                  </div>
                </td>
                {days.map((d) => {
                  const inMonth = d >= start && d <= end;
                  const count = dailyGroups.find((g) => g.userId === p.id && g.date === d)?._count._all ?? 0;
                  const hours = logs.find((l) => l.userId === p.id && l.date === d)?.totalHours;
                  if (!inMonth) {
                    return (
                      <td key={d} className="text-slate-200">
                        —
                      </td>
                    );
                  }
                  const dayHref = `${href({
                    date: d,
                    memberId: props.user.role === "ADMIN" ? (props.memberId ?? p.id) : props.user.id,
                    week: pageQuery.week,
                  })}#day-${d}`;
                  return (
                    <td key={d}>
                      <Link href={dayHref} className="block hover:text-brand">
                        {count || hours ? (
                          <>
                            <span className="font-medium">
                              {count} task{count === 1 ? "" : "s"}
                            </span>
                            <span className="block text-xs text-slate-500">{hours != null ? formatHours(hours) : "—"}</span>
                          </>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </Link>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    ) : (
      <Card title="Daily work this week" bodyClassName="p-0 overflow-x-auto">
        <table className="table">
          <thead>
            <tr>
              <TableIndexHeader />
              <th>Member</th>
              {days.map((d) => {
                const inMonth = d >= start && d <= end;
                return (
                  <th key={d} className={d === today ? "!text-brand" : inMonth ? "" : "text-slate-300"}>
                    {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][parseDate(d).getDay()]} {parseDate(d).getDate()}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {people.map((p, i) => (
              <tr key={p.id}>
                <TableIndexCell n={i + 1} />
                <td>
                  <div className="flex items-center gap-2">
                    <Avatar name={p.name} avatar={p.avatar} size={24} /> {p.name}
                  </div>
                </td>
                {days.map((d) => {
                  const inMonth = d >= start && d <= end;
                  const count = dailyGroups.find((g) => g.userId === p.id && g.date === d)?._count._all ?? 0;
                  const hours = logs.find((l) => l.userId === p.id && l.date === d)?.totalHours;
                  if (!inMonth) {
                    return (
                      <td key={d} className="text-slate-200">
                        —
                      </td>
                    );
                  }
                  const dayHref = `${href({
                    date: d,
                    memberId: props.user.role === "ADMIN" ? (props.memberId ?? p.id) : props.user.id,
                    week: pageQuery.week,
                  })}#day-${d}`;
                  return (
                    <td key={d}>
                      <Link href={dayHref} className="block hover:text-brand">
                        {count || hours ? (
                          <>
                            <span className="font-medium">
                              {count} task{count === 1 ? "" : "s"}
                            </span>
                            <span className="block text-xs text-slate-500">{hours != null ? formatHours(hours) : "—"}</span>
                          </>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </Link>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    );
  }

  if (embedded) {
    return (
      <TaskTable tasks={tasks} planLayout editContext={editContext} />
    );
  }

  return (
    <div className="space-y-6">
      <Card title={`Week To Dos (${tasks.length})`} bodyClassName="p-0">
        <TaskTable tasks={tasks} editContext={editContext} />
      </Card>
      {dailyGrid}
    </div>
  );
}

async function WeekDaysPlanView(props: ViewProps & { embedded?: boolean }) {
  const { user, weekKey, month, memberId } = props;
  const { start, end } = monthRange(month);
  const people = peopleFor(props);
  const ids = people.map((p) => p.id);

  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekKey, i));
  const daysInMonth = weekDays.filter((d) => d >= start && d <= end);

  if (daysInMonth.length === 0) {
    return <EmptyState>No days in this week fall within {monthLabel(month)}.</EmptyState>;
  }

  const weekEnd = addDays(weekKey, 6);
  const [items, logs, priorPlanTasks] = await Promise.all([
    prisma.dailyTask.findMany({
      where: { userId: { in: ids }, date: { in: weekDays } },
      include: {
        user: { select: { name: true, avatar: true } },
      },
      orderBy: [{ date: "asc" }, { createdAt: "asc" }],
    }),
    prisma.dailyWorkLog.findMany({ where: { userId: { in: ids }, date: { in: weekDays } } }),
    ids.length === 1
      ? prisma.dailyTask.findMany({
          where: { userId: ids[0], date: { lt: weekEnd } },
          select: { date: true, title: true, description: true, createdAt: true },
          orderBy: [{ date: "asc" }, { createdAt: "asc" }],
        })
      : Promise.resolve([]),
  ]);

  const dayHints =
    ids.length === 1 ? dailyPlanHintsByDay(daysInMonth, priorPlanTasks) : undefined;

  const canEdit = user.role === "ADMIN" || memberId === user.id;

  return (
    <DailyWeekBoard
      weekKey={weekKey}
      monthStart={start}
      monthEnd={end}
      items={items}
      logs={logs}
      memberIds={ids}
      dayHints={dayHints}
      canEditDayProgress={canEdit}
      canEditDaily={canEdit}
      adminEdit={user.role === "ADMIN"}
      serverToday={todayStr()}
    />
  );
}
