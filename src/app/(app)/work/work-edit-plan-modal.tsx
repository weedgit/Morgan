"use client";

import { useId } from "react";
import { isPastPlanPeriod, memberCanReviseCreated, periodLabel } from "@/lib/dates";
import { ActionForm, ConfirmButton } from "@/components/forms";
import { Modal } from "@/components/modal";
import { deleteTask, updateTask } from "./actions";
import type { TaskTableRow } from "./task-table";
import { TaskFields } from "./task-fields";

type MemberOption = { id: number; name: string };

export function EditPlanModal({
  task,
  open,
  onClose,
  admin,
  members,
  memberName,
  serverToday,
  serverNow,
  canDelete,
}: {
  task: TaskTableRow;
  open: boolean;
  onClose: () => void;
  admin: boolean;
  members: MemberOption[];
  memberName: string;
  serverToday: string;
  serverNow: string;
  canDelete: boolean;
}) {
  const formId = useId();
  const memberMode = !admin;
  const periodDate = task.periodType === "MONTH" ? `${task.periodKey}-01` : task.periodKey;
  const description = `${periodLabel(task.periodType, task.periodKey)} · ${memberName}`;
  const weekOpen = task.periodType === "WEEK" && memberCanReviseCreated(task.createdAt, serverNow);
  const closed = !admin && (task.periodType === "WEEK" ? !weekOpen : isPastPlanPeriod("MONTH", task.periodKey, serverToday));
  const contentLocked = !admin && task.periodType !== "WEEK";

  return (
    <Modal open={open} onClose={onClose} title="Edit plan" description={description} wide>
      <ActionForm
        id={formId}
        action={updateTask.bind(null, task.id)}
        className="space-y-4"
        refreshOnSuccess
        onSuccess={() => onClose()}
      >
        {!admin && task.periodType === "WEEK" && !closed ? (
          <p className="text-sm text-slate-500">You can change this To Do for 24 hours after you create it.</p>
        ) : null}
        {contentLocked && !closed ? (
          <p className="text-sm text-slate-500">Title and description stay as entered. You can update progress for this period.</p>
        ) : null}
        {closed ? (
          <p className="text-sm text-slate-600">
            {task.periodType === "WEEK"
              ? "This To Do is read-only after 24 hours. Only an admin can change it."
              : "This plan is closed. Ask an admin if it needs a change."}
          </p>
        ) : null}
        <TaskFields
          key={`${task.id}-${task.status}-${task.visibility}-${task.amount ?? ""}`}
          members={members}
          memberMode={memberMode}
          lockPeriod={task.periodType === "WEEK" ? "WEEK" : "MONTH"}
          compactModal={admin || task.periodType === "WEEK" || task.periodType === "MONTH"}
          contentLocked={contentLocked}
          closed={closed}
          values={{
            periodType: task.periodType,
            periodDate,
            title: task.title,
            description: task.description,
            visibility: task.visibility,
            amount: task.amount,
            assigneeId: task.assigneeId,
            status: task.status,
            progress: task.progress,
          }}
        />
      </ActionForm>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
        {canDelete ? (
          <form action={deleteTask.bind(null, task.id)}>
            <ConfirmButton message="Delete this plan?" className="btn btn-danger min-w-[6.5rem]" onConfirm={onClose}>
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
