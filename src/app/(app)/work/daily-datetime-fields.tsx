"use client";

import { splitDailyDateTime } from "@/lib/daily-datetime";
import { Field } from "@/components/ui";

function DailyDateTimeInputs({
  prefix,
  label,
  planDate,
  stored,
  closed,
}: {
  prefix: "timeFrom" | "timeTo";
  label: string;
  planDate: string;
  stored?: string | null;
  closed: boolean;
}) {
  const parts = splitDailyDateTime(stored, planDate);
  const dateName = `${prefix}Date`;
  const timeName = `${prefix}Time`;

  if (closed) {
    const display = parts ? `${parts.date} ${parts.time}` : "—";
    return (
      <Field label={label}>
        <div className="input flex items-center bg-slate-50 text-slate-700">{display}</div>
      </Field>
    );
  }

  return (
    <Field label={label}>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_auto]">
        <input
          name={dateName}
          type="date"
          className="input"
          defaultValue={parts?.date ?? planDate}
          aria-label={`${label} date`}
        />
        <input
          name={timeName}
          type="text"
          className="input font-mono tabular-nums sm:w-28"
          defaultValue={parts?.time ?? ""}
          placeholder="09:00"
          inputMode="numeric"
          pattern="([01][0-9]|2[0-3]):[0-5][0-9]"
          title="24-hour time, e.g. 09:00 or 23:30"
          aria-label={`${label} time (24h)`}
        />
      </div>
    </Field>
  );
}

export function DailyDateTimeRangeFields({
  planDate,
  timeFrom,
  timeTo,
  closed,
}: {
  planDate: string;
  timeFrom?: string | null;
  timeTo?: string | null;
  closed: boolean;
}) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:col-span-2 sm:grid-cols-2" lang="en-GB">
      <DailyDateTimeInputs prefix="timeFrom" label="Start" planDate={planDate} stored={timeFrom} closed={closed} />
      <DailyDateTimeInputs prefix="timeTo" label="End" planDate={planDate} stored={timeTo} closed={closed} />
    </div>
  );
}
