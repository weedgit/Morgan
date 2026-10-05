"use client";

import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { ActionForm } from "@/components/forms";
import { Modal } from "@/components/modal";
import { Field } from "@/components/ui";
import { createExam } from "./actions";

type PoolDefaults = {
  wordMaxId: number;
  sentenceMaxId: number;
};

function numInput(name: string, defaultValue: number, min = 0) {
  return (
    <input
      name={name}
      type="number"
      min={min}
      step={1}
      className="input h-9! w-full py-0! tabular-nums"
      defaultValue={defaultValue}
      required
    />
  );
}

function RangeSection({
  title,
  range,
  children,
}: {
  title: string;
  range: string;
  children: ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-lg border border-slate-200">
      <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-3 py-2">
        <h3 className="text-sm font-medium text-slate-800">{title}</h3>
        <span className="text-xs text-slate-500">{range}</span>
      </div>
      <div className="grid grid-cols-3 gap-3 p-3">{children}</div>
    </section>
  );
}

export function CreateExamButton({ pools }: { pools: PoolDefaults }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const wordToDefault = pools.wordMaxId > 0 ? pools.wordMaxId : 1;
  const sentenceToDefault = pools.sentenceMaxId > 0 ? pools.sentenceMaxId : 1;

  return (
    <>
      <button type="button" className="btn btn-primary" onClick={() => setOpen(true)}>
        Create exam
      </button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="New exam"
        description="All active members are added automatically. Enter marks later by clicking the exam date in the table."
      >
        <ActionForm
          action={createExam}
          className="space-y-4"
          onSuccess={() => {
            setOpen(false);
            router.refresh();
          }}
        >
          <RangeSection title="Words" range={pools.wordMaxId ? `IDs 1–${pools.wordMaxId}` : "No words yet"}>
            <Field label="Count">{numInput("wordCount", 10, 0)}</Field>
            <Field label="From">{numInput("wordFrom", 1, 1)}</Field>
            <Field label="To">{numInput("wordTo", wordToDefault, 1)}</Field>
          </RangeSection>

          <RangeSection title="Sentences" range={pools.sentenceMaxId ? `IDs 1–${pools.sentenceMaxId}` : "No sentences yet"}>
            <Field label="Count">{numInput("sentenceCount", 10, 0)}</Field>
            <Field label="From">{numInput("sentenceFrom", 1, 1)}</Field>
            <Field label="To">{numInput("sentenceTo", sentenceToDefault, 1)}</Field>
          </RangeSection>

          <div className="flex justify-end gap-2 border-t border-slate-200 pt-4">
            <button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Create exam
            </button>
          </div>
        </ActionForm>
      </Modal>
    </>
  );
}
