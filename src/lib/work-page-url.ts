import { monthKeyOf } from "./dates";

export function workPageHref(opts: {
  date: string;
  memberId?: number | null;
  week?: number;
  plan?: "month" | "week" | "day";
}) {
  const month = monthKeyOf(opts.date);
  const q = new URLSearchParams({ month, date: opts.date });
  if (opts.memberId != null) q.set("member", String(opts.memberId));
  if (opts.week != null && opts.week > 0) q.set("w", String(opts.week));
  if (opts.plan && opts.plan !== "month") q.set("plan", opts.plan);
  return `/work?${q.toString()}`;
}
