"use client";

import { useId } from "react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatHours } from "@/lib/constants";
import { formatDailyRange } from "@/lib/daily-datetime";
import { canMemberPlanPeriod } from "@/lib/dates";
import { displayTaskProgress } from "@/lib/task-progress";
import { ActionForm, ConfirmButton } from "@/components/forms";
import { Modal } from "@/components/modal";
import { ProgressBar, StatusBadge, cn } from "@/components/ui";
import { deleteDaily, updateDaily } from "./actions";
import type { DailyRow } from "./daily-plan-types";
import { DailyFieldsForm } from "./daily-fields-form";

const STATUS_LEFT_BORDER: Record<string, string> = {
  TODO: "border-l-rose-500",
  IN_PROCESS: "border-l-sky-500",
  COMPLETE: "border-l-emerald-500",
  FAIL: "border-l-rose-600",
};

function dailyCardSurface(status: string) {
  return cn(
    "flex min-h-0 flex-col rounded-lg border border-l-4 border-slate-200 bg-white p-2.5 shadow-sm transition hover:shadow-md",
    STATUS_LEFT_BORDER[status] ?? STATUS_LEFT_BORDER.TODO,
  );
}

export function EditDailyModal({
  item,
  open,
  onClose,
  mode = "full",
  admin = false,
  serverToday,
}: {
  item: DailyRow;
  open: boolean;
  onClose: () => void;
  mode?: "full" | "progress" | "closed";
  admin?: boolean;
  serverToday: string;
}) {
  const router = useRouter();
  const formId = useId();
  const closed = mode === "closed";
  const progressOnly = mode === "progress";
  const canDelete = admin || canMemberPlanPeriod("DAY", item.date, serverToday);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Edit daily plan"
      description={`${item.date} · ${item.title}`}
      wide
    >
      <ActionForm
        id={formId}
        action={updateDaily.bind(null, item.id)}
        className="space-y-6"
        onSuccess={() => {
          onClose();
          router.refresh();
        }}
      >
        <input type="hidden" name="modal" value="1" />
        {progressOnly ? (
          <p className="text-sm text-slate-500">
            Title and work note stay as entered. You can update status, progress, spent time, and start/end date & time for today.
          </p>
        ) : null}
        {closed ? (
          <p className="text-sm text-slate-600">This day is closed. Ask an admin if it needs a change.</p>
        ) : null}
        <div>
          <h2 className="mb-3 text-sm font-semibold text-slate-800">Daily work</h2>
          <DailyFieldsForm values={item} lockDate progressOnly={progressOnly} closed={closed} />
        </div>
      </ActionForm>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
        {canDelete ? (
          <form action={deleteDaily.bind(null, item.id)}>
            <ConfirmButton message="Delete this daily plan?" className="btn btn-danger min-w-[6.5rem]">
              Delete
            </ConfirmButton>
          </form>
        ) : (
          <span />
        )}
        <div className="flex gap-2">
          <button type="button" className="btn btn-secondary min-w-[6.5rem]" onClick={onClose}>
            Cancel
          </button>
          {closed ? null : (
            <button type="submit" form={formId} className="btn btn-primary min-w-[6.5rem]">
              Save plan
            </button>
          )}
        </div>
      </div>
    </Modal>
  );
}

export function DailyEditModalButton({
  item,
  canEdit,
  label = "Edit plan",
  className = "btn btn-secondary btn-xs shrink-0",
  admin = false,
  serverToday,
}: {
  item: DailyRow;
  canEdit: boolean;
  label?: string;
  className?: string;
  admin?: boolean;
  serverToday: string;
}) {
  const [open, setOpen] = useState(false);
  if (!canEdit) return null;

  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>
        {label}
      </button>
      <EditDailyModal item={item} open={open} onClose={() => setOpen(false)} admin={admin} serverToday={serverToday} />
    </>
  );
}

export function DailyTaskCard({
  item,
  canEditDaily,
  mode = null,
  adminEdit = false,
  serverToday,
}: {
  item: DailyRow;
  canEditDaily: boolean;
  mode?: "full" | "progress" | "closed" | null;
  adminEdit?: boolean;
  serverToday: string;
}) {
  const [open, setOpen] = useState(false);
  const editMode = canEditDaily ? mode : null;
  const timeLabel = formatDailyRange(item.timeFrom, item.timeTo, item.date);
  const timeDisplay = timeLabel === "—" ? null : timeLabel;

  return (
    <>
      <article
        className={cn(dailyCardSurface(item.status), editMode && "cursor-pointer")}
        title={editMode ? "Double-click to edit" : item.title}
        onDoubleClick={() => {
          if (editMode) setOpen(true);
        }}
      >
        <div className="flex items-start gap-2">
          <p className="min-w-0 flex-1 truncate text-sm font-medium leading-snug text-slate-900" title={item.title}>
            {item.title}
          </p>
          <div className="shrink-0">
            <StatusBadge status={item.status} />
          </div>
        </div>
        <div className="my-1.5 border-b border-neutral-200/60" aria-hidden />
        <p
          className="line-clamp-2 min-h-[2.25rem] text-xs leading-[1.125rem] text-slate-500"
          title={item.description ?? undefined}
        >
          {item.description?.trim() ? item.description : "—"}
        </p>
        {(timeDisplay || item.spentHours > 0) && (
          <p className="mt-1 text-[10px] tabular-nums text-slate-500">
            {timeDisplay}
            {timeDisplay && item.spentHours > 0 ? " · " : ""}
            {item.spentHours > 0 ? formatHours(item.spentHours) : null}
          </p>
        )}
        <div className="mt-auto flex min-w-0 items-center gap-2 border-t border-slate-100 pt-2">
          <ProgressBar value={displayTaskProgress(item.status, item.progress)} grow status={item.status} />
        </div>
      </article>
      {editMode ? (
        <EditDailyModal
          item={item}
          open={open}
          onClose={() => setOpen(false)}
          mode={editMode}
          admin={adminEdit}
          serverToday={serverToday}
        />
      ) : null}
    </>
  );
}
