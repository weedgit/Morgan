"use client";

import { TASK_STATUSES } from "@/lib/constants";
import { Field } from "@/components/ui";

export type DailyFieldValues = {
  date: string;
  title?: string;
  description?: string | null;
  status?: string;
  progress?: number;
  spentHours?: number;
  timeFrom?: string | null;
  timeTo?: string | null;
  taskId?: number | null;
};

export function DailyFieldsForm({
  values,
  lockDate = false,
  progressOnly = false,
  closed = false,
}: {
  values: DailyFieldValues;
  lockDate?: boolean;
  progressOnly?: boolean;
  closed?: boolean;
}) {
  const lockDetails = progressOnly || closed;
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Date" className="sm:col-span-2">
        {lockDate || lockDetails ? (
          <>
            <input type="hidden" name="date" value={values.date} />
            <div className="input flex items-center bg-slate-50 text-slate-600">{values.date}</div>
          </>
        ) : (
          <input name="date" type="date" className="input" defaultValue={values.date} required />
        )}
      </Field>

      <Field label="Title" className="sm:col-span-2">
        {lockDetails ? (
          <>
            <input type="hidden" name="title" value={values.title ?? ""} />
            <div className="input flex items-center bg-slate-50 text-slate-700">{values.title || "—"}</div>
          </>
        ) : (
          <input name="title" className="input" defaultValue={values.title} required />
        )}
      </Field>
      <Field label="Work note" className="sm:col-span-2">
        {lockDetails ? (
          <>
            <input type="hidden" name="description" value={values.description ?? ""} />
            <div className="input flex min-h-16 items-start bg-slate-50 whitespace-pre-wrap text-slate-700">
              {values.description?.trim() ? values.description : "—"}
            </div>
          </>
        ) : (
          <textarea
            name="description"
            rows={3}
            className="input"
            defaultValue={values.description ?? ""}
            placeholder="What was completed, blocked, or needs follow-up"
          />
        )}
      </Field>

      <Field label="Status">
        <select name="status" className="input" defaultValue={values.status ?? "TODO"} disabled={closed}>
          {TASK_STATUSES.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
      </Field>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Progress (%)" hint="Complete = 100%">
          <input
            name="progress"
            type="number"
            min="0"
            max="100"
            className="input"
            defaultValue={values.progress ?? 0}
            readOnly={closed}
          />
        </Field>
        <Field label="Spent time (hours)">
          {closed ? (
            <>
              <input type="hidden" name="spentHours" value={values.spentHours ?? 0} />
              <div className="input flex items-center bg-slate-50 text-slate-700">{values.spentHours ?? 0}</div>
            </>
          ) : (
            <input name="spentHours" type="number" min="0" step="0.25" className="input" defaultValue={values.spentHours ?? 0} />
          )}
        </Field>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:col-span-2">
        <Field label="Start time">
          {closed ? (
            <>
              <input type="hidden" name="timeFrom" value={values.timeFrom ?? ""} />
              <div className="input flex items-center bg-slate-50 text-slate-700">{values.timeFrom || "—"}</div>
            </>
          ) : (
            <input name="timeFrom" type="time" className="input" defaultValue={values.timeFrom ?? ""} />
          )}
        </Field>
        <Field label="End time">
          {closed ? (
            <>
              <input type="hidden" name="timeTo" value={values.timeTo ?? ""} />
              <div className="input flex items-center bg-slate-50 text-slate-700">{values.timeTo || "—"}</div>
            </>
          ) : (
            <input name="timeTo" type="time" className="input" defaultValue={values.timeTo ?? ""} />
          )}
        </Field>
      </div>
    </div>
  );
}
