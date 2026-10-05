"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { useToast } from "@/components/toast";
import type { DailyPlanCopyMeta } from "@/lib/daily-plan-helpers";
import { copyDailyTodosFromLastPlanDay } from "./actions";

export function CopyLastDailyPlanButton({
  date,
  memberId,
  copy,
  className = "btn btn-secondary btn-sm shrink-0",
  compact = false,
}: {
  date: string;
  memberId?: number;
  copy: DailyPlanCopyMeta | null;
  className?: string;
  compact?: boolean;
}) {
  const [pending, start] = useTransition();
  const toast = useToast();
  const router = useRouter();

  if (!copy || copy.count === 0) return null;

  const label = compact
    ? `Copy last plan (${copy.count})`
    : `Copy last plan (${copy.count} from ${copy.sourceDate})`;

  return (
    <button
      type="button"
      className={className}
      disabled={pending}
      title={`Adds To Dos from ${copy.sourceDate} to ${date}. Skips titles already on this day. Status and time start fresh.`}
      onClick={() => {
        const ok = confirm(
          `Copy ${copy.count} daily To Do(s) from ${copy.sourceDate} onto ${date}?\n\nNothing is copied automatically on other days — only this date. Titles already on ${date} are skipped.`,
        );
        if (!ok) return;
        start(async () => {
          const fd = new FormData();
          fd.set("date", date);
          fd.set("modal", "1");
          if (memberId != null) fd.set("memberId", String(memberId));
          const result = await copyDailyTodosFromLastPlanDay(fd);
          if (result?.error) toast.error(result.error);
          else if (result?.ok) {
            toast.success(result.ok);
            router.refresh();
          }
        });
      }}
    >
      {label}
    </button>
  );
}
