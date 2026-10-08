"use client";

import { useId } from "react";
import { useState } from "react";
import { formatHours } from "@/lib/constants";
import { memberCanReviseCreated } from "@/lib/dates";
import { displayTaskProgress } from "@/lib/task-progress";
import { ActionForm, ConfirmButton } from "@/components/forms";
import { Modal } from "@/components/modal";
import { NewMark } from "@/components/new-mark";
import { PlanResultStamp, ProgressBar, StatusBadge, cn } from "@/components/ui";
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
    "relative isolate flex min-h-0 flex-col overflow-hidden rounded-lg border border-l-4 border-slate-200 bg-white p-2.5 shadow-sm transition hover:shadow-md",
    STATUS_LEFT_BORDER[status] ?? STATUS_LEFT_BORDER.TODO,
  );
}

export function EditDailyModal({
  item,
  open,
  onClose,
  mode = "full",
  admin = false,
  serverNow,
}: {
  item: DailyRow;
  open: boolean;
  onClose: () => void;
  mode?: "full" | "progress" | "closed";
  admin?: boolean;
  serverNow: string;
}) {
  const formId = useId();
  const contentOpen = admin || memberCanReviseCreated(item.createdAt, serverNow);
  const closed = mode === "closed";
  const progressOnly = !closed && !contentOpen;
  const canDelete = contentOpen;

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
        refreshOnSuccess
        onSuccess={() => onClose()}
      >
        <input type="hidden" name="modal" value="1" />
        {!admin && contentOpen ? (
          <p className="text-sm text-slate-500">You can change this To Do for 30 hours after you create it.</p>
        ) : null}
        {progressOnly ? (
          <p className="text-sm text-slate-500">Title and work note stay as entered. You can update status, progress, spent time, and the report.</p>
        ) : null}
        <div>
          <h2 className="mb-3 text-sm font-semibold text-slate-800">Daily work</h2>
          <DailyFieldsForm values={item} lockDate={!admin} progressOnly={progressOnly} closed={closed} />
        </div>
      </ActionForm>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
        {canDelete ? (
          <ActionForm action={deleteDaily.bind(null, item.id)} refreshOnSuccess>
            <input type="hidden" name="modal" value="1" />
            <ConfirmButton message="Delete this daily plan?" className="btn btn-danger min-w-[6.5rem]">
              Delete
            </ConfirmButton>
          </ActionForm>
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
  serverNow,
}: {
  item: DailyRow;
  canEdit: boolean;
  label?: string;
  className?: string;
  admin?: boolean;
  serverNow: string;
}) {
  const [open, setOpen] = useState(false);
  if (!canEdit) return null;

  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>
        {label}
      </button>
      <EditDailyModal item={item} open={open} onClose={() => setOpen(false)} admin={admin} serverNow={serverNow} />
    </>
  );
}

export function DailyTaskCard({
  item,
  canEditDaily,
  mode = null,
  adminEdit = false,
  serverNow,
}: {
  item: DailyRow;
  canEditDaily: boolean;
  mode?: "full" | "progress" | "closed" | null;
  adminEdit?: boolean;
  serverNow: string;
}) {
  const [open, setOpen] = useState(false);
  const editMode = canEditDaily ? mode : null;
  return (
    <>
      <article
        className={cn(dailyCardSurface(item.status), editMode && "cursor-pointer")}
        title={editMode ? "Double-click to edit" : item.title}
        onDoubleClick={() => {
          if (editMode) setOpen(true);
        }}
      >
        <PlanResultStamp status={item.status} compact />
        {item.fresh ? <NewMark size="sm" /> : null}
        <div className="flex items-start gap-2">
          <p className="min-w-0 flex-1 truncate text-sm font-medium leading-snug text-slate-900" title={item.title}>
            {item.title}
          </p>
          <div className="shrink-0">
            <StatusBadge status={item.status} />
          </div>
        </div>
        <div className="my-1.5 border-b border-neutral-200/60" aria-hidden />
        <div className="grid grid-cols-2 gap-2">
          <div className="min-w-0">
            <p className="mb-1 text-[10px] font-semibold tracking-wide text-slate-400 uppercase">Work note</p>
            <p
              className="line-clamp-3 min-h-[2.25rem] text-xs leading-[1.125rem] text-slate-500"
              title={item.description ?? undefined}
            >
              {item.description?.trim() ? item.description : "—"}
            </p>
          </div>
          <div className="min-w-0">
            <p className="mb-1 text-[10px] font-semibold tracking-wide text-slate-400 uppercase">Report</p>
            <p className="line-clamp-3 min-h-[2.25rem] text-xs leading-[1.125rem] whitespace-pre-wrap text-slate-600">
              {item.report.trim() ? item.report : "—"}
            </p>
          </div>
        </div>
        {item.spentHours > 0 && (
          <p className="mt-1 text-[10px] tabular-nums text-slate-500">{formatHours(item.spentHours)}</p>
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
          serverNow={serverNow}
        />
      ) : null}
    </>
  );
}
