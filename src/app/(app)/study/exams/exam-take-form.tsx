"use client";

import { ActionForm } from "@/components/forms";
import { submitExam } from "./actions";

type Question = {
  id: number;
  order: number;
  type: string;
  prompt: string;
};

export function ExamTakeForm({
  assignmentId,
  examDate,
  questions,
  submitted,
}: {
  assignmentId: number;
  examDate: string;
  questions: Question[];
  submitted: boolean;
}) {
  if (submitted) {
    return (
      <p className="text-sm text-slate-600">
        You submitted this exam ({examDate}). Your mark will appear in Mark history after the admin reviews it.
      </p>
    );
  }

  if (questions.length === 0) {
    return <p className="text-sm text-slate-500">No exam</p>;
  }

  return (
    <ActionForm action={submitExam.bind(null, assignmentId)} className="space-y-4">
      <ol className="space-y-4">
        {questions.map((q) => (
          <li key={q.id} className="rounded border border-neutral-200 p-4">
            <label className="block">
              <span className="mb-2 block text-xs font-medium uppercase text-slate-500">
                {q.order}. {q.type === "WORD" ? "Word — Korean to English" : "Sentence — Korean to English"}
              </span>
              <span className="mb-2 block font-medium text-slate-900" lang="ko">
                {q.prompt}
              </span>
              <input name={`answer_${q.id}`} type="text" className="input w-full" required autoComplete="off" />
            </label>
          </li>
        ))}
      </ol>
      <button type="submit" className="btn btn-primary">
        Submit exam
      </button>
    </ActionForm>
  );
}
