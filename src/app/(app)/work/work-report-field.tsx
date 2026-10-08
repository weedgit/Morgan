"use client";

import { useState, type FormEvent, type MouseEvent } from "react";
import { useToast } from "@/components/toast";
import { saveDailyReport, saveTaskReport } from "./actions";

export function PlanReportField({
  kind,
  id,
  report,
  canEdit,
  compact = false,
}: {
  kind: "task" | "daily";
  id: number;
  report: string;
  canEdit: boolean;
  compact?: boolean;
}) {
  const toast = useToast();
  const [pending, setPending] = useState(false);

  function keepCardClosed(event: MouseEvent) {
    event.stopPropagation();
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    event.stopPropagation();
    setPending(true);
    const action = kind === "task" ? saveTaskReport : saveDailyReport;
    const result = await action(new FormData(event.currentTarget));
    setPending(false);
    if (result?.error) toast.error(result.error);
    else toast.success(result?.ok ?? "Report saved.");
  }

  return (
    <div className="min-w-0" onClick={keepCardClosed} onDoubleClick={keepCardClosed}>
      <p className="mb-1 text-[10px] font-semibold tracking-wide text-slate-400 uppercase">Report</p>
      {canEdit ? (
        <form onSubmit={(event) => void onSubmit(event)} className="flex flex-col gap-1">
          <input type="hidden" name="id" value={id} />
          <textarea
            name="report"
            rows={2}
            defaultValue={report}
            placeholder="Write a report"
            className={
              compact
                ? "input min-h-[2.25rem] resize-y px-2 py-1 text-xs leading-[1.125rem]"
                : "input min-h-[2.5rem] resize-y px-2 py-1.5 text-sm leading-5"
            }
          />
          <button type="submit" className="btn btn-secondary btn-xs self-start" disabled={pending}>
            {pending ? "Saving…" : "Save"}
          </button>
        </form>
      ) : (
        <p
          className={
            compact
              ? "line-clamp-3 min-h-[2.25rem] text-xs leading-[1.125rem] whitespace-pre-wrap text-slate-600"
              : "line-clamp-3 min-h-[2.5rem] text-sm leading-5 whitespace-pre-wrap text-slate-600"
          }
        >
          {report.trim() ? report : "—"}
        </p>
      )}
    </div>
  );
}
