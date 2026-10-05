"use client";

import { useEffect, useState } from "react";
import { ActionForm } from "@/components/forms";
import type { DailyPlanCopyMeta } from "@/lib/daily-plan-helpers";
import {
  dailyTemplateFromFormData,
  loadDailyTodoTemplate,
  saveDailyTodoTemplate,
  type DailyTodoTemplate,
} from "@/lib/daily-todo-template";
import { createDaily } from "../actions";
import { DailyFieldsForm } from "../daily-fields-form";
import { CopyLastDailyPlanButton } from "../work-copy-daily-plan-button";

function resolveTemplate(serverPrefill: DailyTodoTemplate | null): DailyTodoTemplate | null {
  return loadDailyTodoTemplate() ?? serverPrefill ?? null;
}

export function NewDailyForm({
  date,
  serverPrefill = null,
  copy = null,
}: {
  date: string;
  serverPrefill?: DailyTodoTemplate | null;
  copy?: DailyPlanCopyMeta | null;
}) {
  const [formKey, setFormKey] = useState(0);
  const [template, setTemplate] = useState<DailyTodoTemplate | null>(null);

  useEffect(() => {
    setTemplate(resolveTemplate(serverPrefill));
  }, [serverPrefill]);

  return (
    <div className="space-y-4">
      {copy ? (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-600">
          <span>Need the full list from your last plan day?</span>
          <CopyLastDailyPlanButton date={date} copy={copy} className="btn btn-secondary btn-sm" />
        </div>
      ) : null}
      <ActionForm
        action={createDaily}
        className="space-y-4"
        refreshOnSuccess
        onSuccess={(result, formData) => {
          const next = dailyTemplateFromFormData(formData);
          if (next.title || next.description.trim()) {
            setTemplate(next);
            saveDailyTodoTemplate(undefined, next);
          }
          setFormKey((k) => k + 1);
          setTemplate(resolveTemplate(serverPrefill));
          if (result.redirectTo) return;
        }}
      >
        <DailyFieldsForm
          key={formKey}
          values={{
            date,
            title: template?.title,
            description: template?.description,
            status: "TODO",
            progress: 0,
            spentHours: 0,
          }}
        />
        <div className="flex gap-2 pt-2">
          <button type="submit" className="btn btn-primary">Create</button>
        </div>
      </ActionForm>
    </div>
  );
}
