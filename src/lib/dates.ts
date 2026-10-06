function pad(n: number) {
  return String(n).padStart(2, "0");
}

export function toDateStr(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function parseDate(s: string): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function isValidDateStr(s: string | null | undefined): s is string {
  return !!s && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(parseDate(s).getTime());
}

export function isValidMonthKey(s: string | null | undefined): s is string {
  return !!s && /^\d{4}-\d{2}$/.test(s);
}

export function todayStr(): string {
  return toDateStr(new Date());
}

/** Members may change a To Do they created until this long after `createdAt`. Status and progress stay editable after that. */
export const MEMBER_EDIT_WINDOW_HOURS = 30;
export const MEMBER_EDIT_WINDOW_MS = MEMBER_EDIT_WINDOW_HOURS * 60 * 60 * 1000;

export function memberCanReviseCreated(
  createdAt: Date | string,
  now: Date | string | number = new Date(),
): boolean {
  const created = new Date(createdAt).getTime();
  const at = new Date(now).getTime();
  if (!Number.isFinite(created) || !Number.isFinite(at)) return false;
  return at - created < MEMBER_EDIT_WINDOW_MS;
}

/** True only for the day, week, or month that contains `today`. Uses the server date when `today` is omitted. */
export function isCurrentPlanPeriod(scope: string, periodKey: string, today = todayStr()): boolean {
  if (scope === "DAY") return periodKey === today;
  if (scope === "WEEK") return periodKey === weekKeyOf(today);
  if (scope === "MONTH") return periodKey === monthKeyOf(today);
  return false;
}

/** True when the plan period is entirely before today (members cannot edit). */
export function isPastPlanPeriod(scope: string, periodKey: string, today = todayStr()): boolean {
  if (scope === "DAY") return periodKey < today;
  if (scope === "WEEK") return periodKey < weekKeyOf(today);
  if (scope === "MONTH") return periodKey < monthKeyOf(today);
  return false;
}

/** Members may add or change plans for today onward (current or future periods). */
export function canMemberPlanPeriod(scope: string, periodKey: string, today = todayStr()): boolean {
  return !isPastPlanPeriod(scope, periodKey, today);
}

export function addDays(s: string, n: number): string {
  const d = parseDate(s);
  d.setDate(d.getDate() + n);
  return toDateStr(d);
}

export function monthKeyOf(s: string): string {
  return s.slice(0, 7);
}

export function addMonths(monthKey: string, n: number): string {
  const [y, m] = monthKey.split("-").map(Number);
  const d = new Date(y, m - 1 + n, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
}

export function weekKeyOf(s: string): string {
  const d = parseDate(s);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return toDateStr(d);
}

export function monthRange(monthKey: string): { start: string; end: string } {
  const start = `${monthKey}-01`;
  const end = addDays(`${addMonths(monthKey, 1)}-01`, -1);
  return { start, end };
}

/** Monday-start week keys that overlap the calendar month. */
export function weeksInMonth(monthKey: string): string[] {
  const { start, end } = monthRange(monthKey);
  const weeks: string[] = [];
  let wk = weekKeyOf(start);
  while (wk <= end) {
    if (addDays(wk, 6) >= start) weeks.push(wk);
    wk = addDays(wk, 7);
  }
  return weeks;
}

export function anchorDateInWeek(weekKey: string, monthKey: string): string {
  const { start, end } = monthRange(monthKey);
  if (weekKey >= start && weekKey <= end) return weekKey;
  const weekEnd = addDays(weekKey, 6);
  if (weekEnd >= start && weekKey < start) return start;
  return end;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_LONG = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export function monthLabel(monthKey: string): string {
  const [y, m] = monthKey.split("-").map(Number);
  return `${MONTHS_LONG[m - 1]} ${y}`;
}

export function weekLabel(weekKey: string): string {
  const start = parseDate(weekKey);
  const end = parseDate(addDays(weekKey, 6));
  return `${MONTHS[start.getMonth()]} ${start.getDate()} – ${MONTHS[end.getMonth()]} ${end.getDate()}, ${end.getFullYear()}`;
}

export function dayLabel(s: string): string {
  const d = parseDate(s);
  const weekday = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][d.getDay()];
  return `${weekday}, ${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}

export function periodLabel(periodType: string, periodKey: string): string {
  return periodType === "MONTH" ? monthLabel(periodKey) : weekLabel(periodKey);
}
