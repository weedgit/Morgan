/** Progress shown in UI for a task status (may differ from stored value for legacy rows). */
export function displayTaskProgress(status: string, progress: number): number {
  switch (status) {
    case "TODO":
      return 0;
    case "COMPLETE":
      return 100;
    case "FAIL":
      return 0;
    case "IN_PROCESS": {
      const n = Math.round(progress);
      if (n <= 0) return 1;
      if (n >= 100) return 99;
      return n;
    }
    default:
      return Math.max(0, Math.min(100, Math.round(progress)));
  }
}

export function resolveTaskProgress(
  status: string,
  raw: number,
): { progress: number } | { error: string } {
  const n = Math.round(raw);
  switch (status) {
    case "TODO":
      return { progress: 0 };
    case "COMPLETE":
      return { progress: 100 };
    case "FAIL":
      return { progress: 0 };
    case "IN_PROCESS":
      if (n <= 0 || n >= 100) {
        return { error: "In Process progress must be between 1% and 99%." };
      }
      return { progress: n };
    default:
      return { progress: Math.max(0, Math.min(100, n)) };
  }
}

export function averageTaskProgress(tasks: { status: string; progress: number }[]): number {
  if (tasks.length === 0) return 0;
  const sum = tasks.reduce((s, t) => s + displayTaskProgress(t.status, t.progress), 0);
  return Math.round(sum / tasks.length);
}

export type WorkPlanRollupRow = { scope: string; periodKey: string; progress: number };

export function rollupKey(scope: string, periodKey: string) {
  return `${scope}:${periodKey}`;
}

export function buildRollupMap(rollups: WorkPlanRollupRow[]) {
  const map = new Map<string, number>();
  for (const r of rollups) map.set(rollupKey(r.scope, r.periodKey), r.progress);
  return map;
}

export function resolvedWeekPercent(
  weekKey: string,
  tasks: { periodKey: string; status: string; progress: number }[],
  rollups: Map<string, number>,
): number {
  const override = rollups.get(rollupKey("WEEK", weekKey));
  if (override !== undefined) return override;
  return averageTaskProgress(tasks.filter((t) => t.periodKey === weekKey));
}

export function resolvedMonthPercent(
  monthKey: string,
  tasks: { status: string; progress: number }[],
  rollups: Map<string, number>,
): number {
  const override = rollups.get(rollupKey("MONTH", monthKey));
  if (override !== undefined) return override;
  return averageTaskProgress(tasks);
}
