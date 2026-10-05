import type { Prisma } from "@prisma/client";
import type { CurrentUser } from "./auth";
import {
  anchorDateInWeek,
  isValidDateStr,
  isValidMonthKey,
  monthKeyOf,
  monthRange,
  todayStr,
  weekKeyOf,
  weeksInMonth,
} from "./dates";
import { prisma } from "./db";

export type WorkPlanTab = "month" | "week" | "day";

export { workPageHref } from "./work-page-url";

export function resolveWorkMonthAndDate(sp: { month?: string; date?: string }) {
  const month = isValidMonthKey(sp.month) ? sp.month : monthKeyOf(todayStr());
  const { start, end } = monthRange(month);
  let date = isValidDateStr(sp.date) ? sp.date : todayStr();
  if (date < start) date = start;
  if (date > end) date = end;
  return { month, date, start, end };
}

export function resolveWorkWeekIndex(wRaw: string | undefined, month: string, date: string): number {
  const weeks = weeksInMonth(month);
  if (weeks.length === 0) return 1;
  const n = Number(wRaw);
  if (Number.isFinite(n) && n >= 1 && n <= weeks.length) return Math.floor(n);
  const idx = weeks.indexOf(weekKeyOf(date));
  return idx >= 0 ? idx + 1 : 1;
}

export function resolveWorkPlan(planRaw: string | undefined): WorkPlanTab {
  if (planRaw === "week" || planRaw === "day") return planRaw;
  return "month";
}

export { weeksInMonth };

// Plan To Dos are visible to everyone (assignee-specific rows remain visible to that member).
export function visibleTaskWhere(user: CurrentUser): Prisma.TaskWhereInput {
  if (user.role === "ADMIN") return {};
  return { OR: [{ visibility: { in: ["COMMON", "FUND"] } }, { assigneeId: user.id }] };
}

export async function canSeeTask(user: CurrentUser, taskId: number) {
  const task = await prisma.task.findFirst({ where: { AND: [{ id: taskId }, visibleTaskWhere(user)] } });
  return task;
}

export function getActiveUsers() {
  return prisma.user.findMany({
    where: { active: true },
    orderBy: { name: "asc" },
    select: { id: true, name: true, avatar: true, role: true },
  });
}

export function getActiveMembers() {
  return prisma.user.findMany({
    where: { active: true, role: "MEMBER" },
    orderBy: { name: "asc" },
    select: { id: true, name: true, avatar: true, role: true },
  });
}

