"use client";

import { useId } from "react";
import { memberCanReviseCreated, periodLabel } from "@/lib/dates";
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
  const weekContentOpen = task.periodType === "WEEK" && memberCanReviseCreated(task.createdAt, serverNow);
  const contentLocked = !admin && (task.periodType !== "WEEK" || !weekContentOpen);

  return (
    <Modal open={open} onClose={onClose} title="Edit plan" description={description} wide>
      <ActionForm
        id={formId}
        action={updateTask.bind(null, task.id)}
        className="space-y-4"
        refreshOnSuccess
        onSuccess={() => onClose()}
      >
        {!admin && weekContentOpen ? (
          <p className="text-sm text-slate-500">You can change this To Do for 30 hours after you create it.</p>
        ) : null}
        {contentLocked ? (
          <p className="text-sm text-slate-500">Title and description stay as entered. You can update status, progress, and the report.</p>
        ) : null}
        <TaskFields
          key={`${task.id}-${task.status}-${task.visibility}-${task.amount ?? ""}`}
          members={members}
          memberMode={memberMode}
          lockPeriod={admin ? undefined : task.periodType === "WEEK" ? "WEEK" : "MONTH"}
          compactModal={!admin}
          contentLocked={contentLocked}
          values={{
            periodType: task.periodType,
            periodDate,
            title: task.title,
            description: task.description,
            report: task.report,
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
          <ActionForm action={deleteTask.bind(null, task.id)} refreshOnSuccess>
            <input type="hidden" name="modal" value="1" />
            <ConfirmButton message="Delete this plan?" className="btn btn-danger min-w-[6.5rem]">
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
          <button type="submit" form={formId} className="btn btn-primary min-w-[6.5rem]">
            Save plan
          </button>
        </div>
      </div>
    </Modal>
  );
}
