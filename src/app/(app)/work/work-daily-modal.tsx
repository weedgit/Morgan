"use client";

import { useCallback, useEffect, useState } from "react";
import { ActionForm } from "@/components/forms";
import { Modal } from "@/components/modal";
import {
  dailyTemplateFromFormData,
  loadDailyTodoTemplate,
  saveDailyTodoTemplate,
  type DailyTodoTemplate,
} from "@/lib/daily-todo-template";
import { createDaily } from "./actions";
import { DailyFieldsForm, type DailyFieldValues } from "./daily-fields-form";

function valuesForNewDaily(date: string, template: DailyTodoTemplate | null): DailyFieldValues {
  return {
    date,
    title: template?.title ?? "",
    description: template?.description ?? "",
    status: "TODO",
    progress: 0,
    spentHours: 0,
  };
}

function resolveTemplate(
  memberId: number | undefined,
  serverPrefill: DailyTodoTemplate | null | undefined,
): DailyTodoTemplate | null {
  return loadDailyTodoTemplate(memberId) ?? serverPrefill ?? null;
}

export function NewDailyModalButton({
  date,
  memberId,
  serverPrefill = null,
  label = "+ Daily To Do",
  buttonClassName = "btn btn-primary btn-sm shrink-0",
  lockDate = false,
}: {
  date: string;
  memberId?: number;
  serverPrefill?: DailyTodoTemplate | null;
  label?: string;
  buttonClassName?: string;
  lockDate?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const [template, setTemplate] = useState<DailyTodoTemplate | null>(null);

  useEffect(() => {
    setTemplate(resolveTemplate(memberId, serverPrefill));
  }, [memberId, serverPrefill]);

  const openModal = useCallback(() => {
    setTemplate(resolveTemplate(memberId, serverPrefill));
    setFormKey((k) => k + 1);
    setOpen(true);
  }, [memberId, serverPrefill]);

  const hasPrefill = !!(template?.title || template?.description?.trim());
  const description = hasPrefill
    ? `Add a daily To Do for ${date}. Title and work note are suggested — edit or clear before you create. Nothing is saved until you click Create.`
    : `Add a daily To Do for ${date}.`;

  return (
    <>
      <button type="button" className={buttonClassName} onClick={openModal}>
        {label}
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title="New daily To Do" description={description} wide>
        <ActionForm
          action={createDaily}
          className="space-y-4"
          refreshOnSuccess
          onSuccess={(_result, formData) => {
            const next = dailyTemplateFromFormData(formData);
            if (next.title || next.description.trim()) {
              setTemplate(next);
              saveDailyTodoTemplate(memberId, next);
            }
            setOpen(false);
          }}
        >
          <input type="hidden" name="modal" value="1" />
          {memberId != null ? <input type="hidden" name="memberId" value={memberId} /> : null}
          <DailyFieldsForm key={formKey} values={valuesForNewDaily(date, template)} lockDate={lockDate} />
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
