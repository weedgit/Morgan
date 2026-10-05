"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { monthLabel, weekLabel } from "@/lib/dates";
import { ActionForm } from "@/components/forms";
import { Modal } from "@/components/modal";
import { createTask } from "./actions";
import { TaskFields } from "./task-fields";

type MemberOption = { id: number; name: string };

export function NewTaskModalButton({
  periodType,
  periodDate,
  label,
  admin,
  memberMode,
  members,
  defaultAssigneeId,
  memberName,
  buttonClassName = "btn btn-secondary btn-sm shrink-0",
}: {
  periodType: "MONTH" | "WEEK";
  periodDate: string;
  label: string;
  admin: boolean;
  memberMode: boolean;
  members: MemberOption[];
  defaultAssigneeId: number;
  memberName: string;
  buttonClassName?: string;
}) {
  const [open, setOpen] = useState(false);
  const router = useRouter();

  const periodLabel = periodType === "MONTH" ? monthLabel(periodDate.slice(0, 7)) : weekLabel(periodDate);
  const title = periodType === "MONTH" ? "New month To Do" : "New week To Do";
  const description = `${periodLabel} · ${memberName}`;

  return (
    <>
      <button type="button" className={buttonClassName} onClick={() => setOpen(true)}>
        {label}
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title={title} description={description}>
        <ActionForm
          action={createTask}
          className="space-y-4"
          onSuccess={() => {
            setOpen(false);
            router.refresh();
          }}
        >
          <input type="hidden" name="modal" value="1" />
          <TaskFields
            members={members}
            memberMode={memberMode}
            lockPeriod={periodType}
            compactModal
            values={{
              periodType,
              periodDate,
              assigneeId: admin && !memberMode ? defaultAssigneeId : null,
            }}
          />
          <div className="mt-2 flex justify-end gap-2 border-t border-slate-200 pt-4">
            <button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Create To Do
            </button>
          </div>
        </ActionForm>
      </Modal>
    </>
  );
}
