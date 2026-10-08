"use client";

import { useState } from "react";
import { TASK_STATUSES, VISIBILITIES } from "@/lib/constants";
import { displayTaskProgress } from "@/lib/task-progress";
import { isValidDateStr, monthKeyOf, monthLabel, weekKeyOf, weekLabel } from "@/lib/dates";
import { Field } from "@/components/ui";

type Values = {
  periodType: string;
  periodDate: string;
  title?: string;
  description?: string | null;
  report?: string;
  visibility?: string;
  amount?: number | null;
  assigneeId?: number | null;
  status?: string;
  progress?: number;
};

function PlanTypeFields({
  visibility,
  onVisibilityChange,
  values,
  contentLocked,
}: {
  visibility: string;
  onVisibilityChange: (v: string) => void;
  values: Values;
  contentLocked: boolean;
}) {
  if (contentLocked) {
    return (
      <>
        <input type="hidden" name="visibility" value={values.visibility ?? "COMMON"} />
        {values.visibility === "FUND" && values.amount != null ? (
          <input type="hidden" name="amount" value={values.amount} />
        ) : (
          <input type="hidden" name="amount" value="" />
        )}
      </>
    );
  }

  return (
    <>
      <Field label="Type" hint={visibility === "FUND" ? "Fund plans include a budget amount." : "Shown to all users."}>
        <select name="visibility" className="input" value={visibility} onChange={(e) => onVisibilityChange(e.target.value)}>
          {VISIBILITIES.map((v) => (
            <option key={v.value} value={v.value}>{v.label}</option>
          ))}
        </select>
      </Field>
      {visibility === "FUND" ? (
        <Field label="Amount">
          <input
            name="amount"
            type="number"
            min="0"
            step="0.01"
            className="input"
            defaultValue={values.amount ?? ""}
            required
          />
        </Field>
      ) : (
        <input type="hidden" name="amount" value="" />
      )}
    </>
  );
}

export function TaskFields({
  members,
  values,
  memberMode = false,
  lockPeriod,
  compactModal = false,
  contentLocked = false,
  closed = false,
}: {
  members: { id: number; name: string }[];
  values: Values;
  memberMode?: boolean;
  lockPeriod?: "MONTH" | "WEEK";
  compactModal?: boolean;
  contentLocked?: boolean;
  closed?: boolean;
}) {
  const initialStatus = values.status ?? "TODO";
  const lockedType = lockPeriod ?? (memberMode ? "WEEK" : values.periodType);
  const [periodType, setPeriodType] = useState(lockedType);
  const [periodDate, setPeriodDate] = useState(values.periodDate);
  const [visibility, setVisibility] = useState(values.visibility ?? "COMMON");
  const [status, setStatus] = useState(initialStatus);
  const [progress, setProgress] = useState(() => displayTaskProgress(initialStatus, values.progress ?? 0));

  function onStatusChange(next: string) {
    setStatus(next);
    if (next === "COMPLETE") setProgress(100);
    else if (next === "TODO" || next === "FAIL") setProgress(0);
    else if (next === "IN_PROCESS") {
      setProgress((p) => {
        const n = displayTaskProgress("IN_PROCESS", p);
        return n >= 1 && n <= 99 ? n : 50;
      });
    }
  }

  const progressEditable = status === "IN_PROCESS";
  const progressMin = progressEditable ? 1 : 0;
  const progressMax = progressEditable ? 99 : status === "COMPLETE" ? 100 : 0;

  const periodHint = isValidDateStr(periodDate)
    ? periodType === "MONTH"
      ? monthLabel(monthKeyOf(periodDate))
      : weekLabel(weekKeyOf(periodDate))
    : "";

  const statusProgressFields = (
    <>
      <Field label="Status">
        <select name="status" className="input" value={status} disabled={closed} onChange={(e) => onStatusChange(e.target.value)}>
          {TASK_STATUSES.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Progress">
        <ProgressSlider
          name="progress"
          value={progress}
          onChange={setProgress}
          disabled={!progressEditable || closed}
          min={progressMin}
          max={progressMax}
        />
      </Field>
    </>
  );

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {compactModal && lockPeriod ? (
        <>
          <input type="hidden" name="periodType" value={lockedType} />
          <input type="hidden" name="periodDate" value={periodDate} />
        </>
      ) : (
        <>
          <Field label="Period">
            {lockPeriod || memberMode ? (
              <>
                <input type="hidden" name="periodType" value={lockedType} />
                <div className="input flex items-center bg-slate-50 text-slate-600">
                  {lockedType === "MONTH" ? "Month" : "Week"}
                </div>
              </>
            ) : (
              <select name="periodType" className="input" value={periodType} onChange={(e) => setPeriodType(e.target.value)}>
                <option value="MONTH">Month</option>
                <option value="WEEK">Week</option>
              </select>
            )}
          </Field>
          <Field label="Any day in the period" hint={periodHint && `${periodType === "MONTH" ? "Month" : "Week"}: ${periodHint}`}>
            {lockPeriod ? (
              <>
                <input type="hidden" name="periodDate" value={periodDate} />
                <div className="input flex items-center bg-slate-50 text-slate-600">{periodHint || periodDate}</div>
              </>
            ) : (
              <input
                name="periodDate"
                type="date"
                className="input"
                value={periodDate}
                onChange={(e) => setPeriodDate(e.target.value)}
                required
              />
            )}
          </Field>
        </>
      )}

      <Field label="Title" className="sm:col-span-2">
        {contentLocked ? (
          <>
            <input type="hidden" name="title" value={values.title ?? ""} />
            <div className="input flex items-center bg-slate-50 text-slate-700">{values.title || "—"}</div>
          </>
        ) : (
          <input name="title" className="input" defaultValue={values.title} required />
        )}
      </Field>
      <div className="grid grid-cols-1 gap-4 sm:col-span-2 sm:grid-cols-2">
        <Field label="Description">
          {contentLocked || closed ? (
            <>
              <input type="hidden" name="description" value={values.description ?? ""} />
              <div className="input flex min-h-16 items-start bg-slate-50 whitespace-pre-wrap text-slate-700">
                {values.description?.trim() ? values.description : "—"}
              </div>
            </>
          ) : (
            <textarea name="description" rows={3} className="input" defaultValue={values.description ?? ""} />
          )}
        </Field>
        <Field label="Report">
          {closed ? (
            <>
              <input type="hidden" name="report" value={values.report ?? ""} />
              <div className="input flex min-h-16 items-start bg-slate-50 whitespace-pre-wrap text-slate-700">
                {values.report?.trim() ? values.report : "—"}
              </div>
            </>
          ) : (
            <textarea
              name="report"
              rows={3}
              className="input"
              defaultValue={values.report ?? ""}
              placeholder="Write a report"
            />
          )}
        </Field>
      </div>

      {memberMode ? (
        <>
          <input type="hidden" name="visibility" value="COMMON" />
          <input type="hidden" name="amount" value="" />
          <input type="hidden" name="assigneeId" value="" />
          {!compactModal && (
            <Field label="Plan owner" hint="Your week plan is visible to the admin and team.">
              <div className="input flex items-center bg-slate-50 text-slate-600">Me</div>
            </Field>
          )}
        </>
      ) : compactModal ? (
        <>
          <input type="hidden" name="assigneeId" value={values.assigneeId ?? ""} />
          <PlanTypeFields
            visibility={visibility}
            onVisibilityChange={setVisibility}
            values={values}
            contentLocked={contentLocked}
          />
          <div className="grid grid-cols-1 gap-4 sm:col-span-2 sm:grid-cols-2">{statusProgressFields}</div>
        </>
      ) : (
        <>
          <PlanTypeFields
            visibility={visibility}
            onVisibilityChange={setVisibility}
            values={values}
            contentLocked={contentLocked}
          />
          <Field label="Assigned member">
            <select name="assigneeId" className="input" defaultValue={values.assigneeId ?? ""}>
              <option value="">Everyone</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>{m.name}</option>
              ))}
            </select>
          </Field>
        </>
      )}

      {!compactModal && !memberMode ? statusProgressFields : null}

      {memberMode && compactModal ? (
        <div className="grid grid-cols-1 gap-4 sm:col-span-2 sm:grid-cols-2">{statusProgressFields}</div>
      ) : null}
    </div>
  );
}

function ProgressSlider({
  name,
  value,
  onChange,
  disabled,
  min = 0,
  max = 100,
}: {
  name: string;
  value: number;
  onChange: (n: number) => void;
  disabled?: boolean;
  min?: number;
  max?: number;
}) {
  const lo = Math.min(min, max);
  const hi = Math.max(min, max);
  const v = Math.max(lo, Math.min(hi, value));
  const locked = disabled || lo === hi;

  if (locked) {
    return (
      <div>
        <div className="input flex items-center bg-slate-50 font-medium tabular-nums text-slate-700">{v}%</div>
        <input type="hidden" name={name} value={v} />
      </div>
    );
  }

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between text-xs text-slate-500">
        <span>{lo}%</span>
        <span className="font-semibold tabular-nums text-slate-800">{v}%</span>
        <span>{hi}%</span>
      </div>
      <input
        type="range"
        min={lo}
        max={hi}
        step={1}
        value={v}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-2 w-full cursor-pointer appearance-none rounded-full bg-slate-200 accent-brand [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-brand [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-brand"
      />
      <input type="hidden" name={name} value={v} />
    </div>
  );
}
