import type { DailyTodoTemplate } from "@/lib/daily-todo-template";

export type DailyPlanCopyMeta = {
  sourceDate: string;
  count: number;
};

export type DailyPlanDayHints = {
  prefill: DailyTodoTemplate | null;
  copy: DailyPlanCopyMeta | null;
};

type DailyTaskLike = {
  date: string;
  title: string;
  description: string | null;
  createdAt: Date;
};

function lastPlanDateBefore(target: string, datesWithPlans: string[]): string | null {
  let best: string | null = null;
  for (const d of datesWithPlans) {
    if (d < target && (!best || d > best)) best = d;
  }
  return best;
}

/** Prefill + explicit-copy metadata from prior days (never auto-creates). */
export function dailyPlanHintsForDay(targetDate: string, priorTasks: DailyTaskLike[]): DailyPlanDayHints {
  const byDate = new Map<string, DailyTaskLike[]>();
  for (const t of priorTasks) {
    const list = byDate.get(t.date);
    if (list) list.push(t);
    else byDate.set(t.date, [t]);
  }
  const datesWithPlans = [...byDate.keys()].sort();
  const sourceDate = lastPlanDateBefore(targetDate, datesWithPlans);
  if (!sourceDate) return { prefill: null, copy: null };

  const dayTasks = byDate.get(sourceDate)!;
  const last = dayTasks[dayTasks.length - 1];
  return {
    prefill: { title: last.title, description: last.description ?? "" },
    copy: { sourceDate, count: dayTasks.length },
  };
}

export function dailyPlanHintsByDay(
  targetDates: string[],
  priorTasks: DailyTaskLike[],
): Record<string, DailyPlanDayHints> {
  const out: Record<string, DailyPlanDayHints> = {};
  for (const d of targetDates) out[d] = dailyPlanHintsForDay(d, priorTasks);
  return out;
}
