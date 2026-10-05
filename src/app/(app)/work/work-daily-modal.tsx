"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ActionForm } from "@/components/forms";
import { Modal } from "@/components/modal";
import { createDaily } from "./actions";
import { DailyFieldsForm } from "./daily-fields-form";

export function NewDailyModalButton({
  date,
  memberId,
  label = "+ Daily To Do",
  buttonClassName = "btn btn-primary btn-sm shrink-0",
  lockDate = false,
}: {
  date: string;
  memberId?: number;
  label?: string;
  buttonClassName?: string;
  lockDate?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const router = useRouter();

  return (
    <>
      <button type="button" className={buttonClassName} onClick={() => setOpen(true)}>
        {label}
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title="New daily To Do" description={`Add a daily To Do for ${date}.`} wide>
        <ActionForm
          action={createDaily}
          className="space-y-4"
          onSuccess={() => {
            setOpen(false);
            router.refresh();
          }}
        >
          <input type="hidden" name="modal" value="1" />
          {memberId != null ? <input type="hidden" name="memberId" value={memberId} /> : null}
          <DailyFieldsForm values={{ date }} lockDate={lockDate} />
          <div className="flex gap-2 pt-2">
            <button type="submit" className="btn btn-primary">
              Create
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>
              Cancel
            </button>
          </div>
        </ActionForm>
      </Modal>
    </>
  );
}
