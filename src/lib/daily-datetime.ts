const LEGACY_TIME = /^\d{2}:\d{2}$/;
const STORED = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/;
const CLOCK_24 = /^([01]\d|2[0-3]):[0-5]\d$/;

export type DailyDateTimeParts = { date: string; time: string };

/** Split stored value for form fields (legacy `HH:mm` uses plan date). */
export function splitDailyDateTime(
  stored: string | null | undefined,
  planDate: string,
): DailyDateTimeParts | null {
  const raw = stored?.trim();
  if (!raw) return null;
  if (STORED.test(raw)) {
    const [date, time] = raw.split(" ");
    return { date, time };
  }
  if (LEGACY_TIME.test(raw)) return { date: planDate, time: raw };
  return null;
}

/** `YYYY-MM-DD HH:mm` for lists and read-only UI. */
export function formatDailyDateTime(stored: string | null | undefined, planDate: string): string {
  const parts = splitDailyDateTime(stored, planDate);
  if (!parts) return "";
  return `${parts.date} ${parts.time}`;
}

export function formatDailyRange(
  timeFrom: string | null | undefined,
  timeTo: string | null | undefined,
  planDate: string,
): string {
  const from = formatDailyDateTime(timeFrom, planDate);
  const to = formatDailyDateTime(timeTo, planDate);
  if (!from || !to) return "—";
  return `${from} – ${to}`;
}

export function combineDailyDateTime(date: string, time: string): string | null {
  const d = date.trim();
  const t = time.trim();
  if (!d && !t) return null;
  if (!d || !t) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || !CLOCK_24.test(t)) return null;
  return `${d} ${t}`;
}

export function compareDailyDateTime(a: string, b: string): number {
  return a.localeCompare(b);
}

export function parseDailyRangeFromForm(
  formData: FormData,
  prefix: "timeFrom" | "timeTo",
): { value: string | null } | { error: string } {
  const date = String(formData.get(`${prefix}Date`) ?? "").trim();
  const time = String(formData.get(`${prefix}Time`) ?? "").trim();
  if (!date && !time) return { value: null };
  if (!date || !time) {
    return { error: "Enter both date and time for start and end, or leave both empty." };
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return { error: "Choose a valid date for the work period." };
  }
  if (!CLOCK_24.test(time)) {
    return { error: "Use 24-hour time (00:00–23:59), for example 09:00 or 23:30." };
  }
  const value = combineDailyDateTime(date, time);
  if (!value) return { error: "Invalid start or end date/time." };
  return { value };
}
