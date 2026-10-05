"use client";

import type { DailyPlanCopyMeta } from "@/lib/daily-plan-helpers";
import type { DailyTodoTemplate } from "@/lib/daily-todo-template";
import { CopyLastDailyPlanButton } from "./work-copy-daily-plan-button";
import { NewDailyModalButton } from "./work-daily-modal";

export function WorkDailyPlanActions({
  date,
  memberId,
  copy,
  serverPrefill,
}: {
  date: string;
  memberId?: number;
  copy: DailyPlanCopyMeta | null;
  serverPrefill: DailyTodoTemplate | null;
}) {
  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      <CopyLastDailyPlanButton date={date} memberId={memberId} copy={copy} />
      <NewDailyModalButton date={date} memberId={memberId} serverPrefill={serverPrefill} />
    </div>
  );
}
