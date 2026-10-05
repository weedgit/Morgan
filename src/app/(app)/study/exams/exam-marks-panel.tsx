"use client";

import { useMemo, useState } from "react";
import { Avatar, cn } from "@/components/ui";
import {
  REVIEW_CARD_CLASS,
  REVIEW_LABEL,
  ReviewMarkIcon,
  parseQuestionReview,
  type QuestionReview,
} from "./exam-review-ui";

export type { QuestionReview } from "./exam-review-ui";

export type ExamMarksQuestion = {
  id: number;
  order: number;
  type: string;
  prompt: string;
  expected: string;
  answer: string | null;
  review: string | null;
};

export type ExamMarksRow = {
  assignmentId: number;
  userId: number;
  name: string;
  avatar: string | null;
  score: number | null;
  submittedAt: string | null;
  questions: ExamMarksQuestion[];
};

const REVIEW_OPTIONS: { value: QuestionReview; label: string; active: string }[] = [
  { value: "fault", label: REVIEW_LABEL.fault, active: "border-red-400 bg-red-100 text-red-900 ring-1 ring-red-300" },
  { value: "similar", label: REVIEW_LABEL.similar, active: "border-amber-400 bg-amber-100 text-amber-950 ring-1 ring-amber-300" },
  { value: "correct", label: REVIEW_LABEL.correct, active: "border-emerald-400 bg-emerald-100 text-emerald-900 ring-1 ring-emerald-300" },
];

function ReviewMarkControls({
  value,
  onChange,
}: {
  value: QuestionReview | null;
  onChange: (v: QuestionReview) => void;
}) {
  return (
    <div className="flex shrink-0 gap-0.5" role="group" aria-label="Mark answer">
      {REVIEW_OPTIONS.map((opt) => (
        <button
          key={opt.value}
          type="button"
          title={opt.label}
          aria-label={opt.label}
          onClick={() => onChange(opt.value)}
          className={cn(
            "inline-flex items-center justify-center rounded border p-1 transition-colors",
            value === opt.value
              ? opt.active
              : "border-neutral-200/80 bg-white/90 text-slate-500 hover:bg-white hover:text-slate-700",
          )}
        >
          <ReviewMarkIcon kind={opt.value} />
        </button>
      ))}
    </div>
  );
}

function initialReviews(rows: ExamMarksRow[]): Record<number, QuestionReview | null> {
  const init: Record<number, QuestionReview | null> = {};
  for (const row of rows) {
    for (const q of row.questions) {
      init[q.id] = parseQuestionReview(q.review);
    }
  }
  return init;
}

function submitLabel(submittedAt: string | null) {
  if (!submittedAt) return { text: "Not submitted", className: "text-amber-700" };
  const d = new Date(submittedAt);
  const when = Number.isNaN(d.getTime())
    ? submittedAt
    : d.toLocaleString(undefined, { dateStyle: "short", timeStyle: "short" });
  return { text: `Submitted ${when}`, className: "text-emerald-700" };
}

export function ExamMarksPanel({
  rows,
  formId,
}: {
  rows: ExamMarksRow[];
  formId: string;
}) {
  const [selectedUserId, setSelectedUserId] = useState<number | null>(rows[0]?.userId ?? null);
  const [reviews, setReviews] = useState<Record<number, QuestionReview | null>>(() => initialReviews(rows));

  const allQuestionIds = useMemo(
    () => rows.flatMap((r) => r.questions.map((q) => q.id)),
    [rows],
  );

  const selected = useMemo(
    () => rows.find((r) => r.userId === selectedUserId) ?? null,
    [rows, selectedUserId],
  );

  return (
    <div className="grid h-full min-h-0 flex-1 grid-cols-1 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]">
      {allQuestionIds.map((id) => (
        <input key={id} form={formId} type="hidden" name={`review_${id}`} value={reviews[id] ?? ""} />
      ))}

      <div className="min-h-0 min-w-0 overflow-x-auto border-b border-neutral-200 lg:overflow-y-auto lg:border-b-0 lg:border-r">
        <table className="table w-full text-sm">
          <thead>
            <tr>
              <th className="w-8">#</th>
              <th>Member</th>
              <th>Status</th>
              <th className="w-20">Mark</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => {
              const status = submitLabel(row.submittedAt);
              const active = row.userId === selectedUserId;
              return (
                <tr
                  key={row.assignmentId}
                  className={active ? "cursor-pointer bg-brand/5" : "cursor-pointer hover:bg-neutral-50"}
                  onClick={() => setSelectedUserId(row.userId)}
                >
                  <td className="tabular-nums text-slate-400">{i + 1}</td>
                  <td>
                    <div className="flex min-w-0 items-center gap-2">
                      <Avatar name={row.name} avatar={row.avatar} size={22} />
                      <span className="truncate font-medium">{row.name}</span>
                    </div>
                  </td>
                  <td className={`text-xs ${status.className}`}>{status.text}</td>
                  <td onClick={(e) => e.stopPropagation()}>
                    <input
                      form={formId}
                      name={`mark_${row.userId}`}
                      type="number"
                      min={0}
                      max={100}
                      step={1}
                      className="input w-full min-w-0 px-1 py-1 text-sm tabular-nums"
                      defaultValue={row.score ?? ""}
                      placeholder="—"
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="flex min-h-0 min-w-0 flex-col overflow-hidden p-4">
        {!selected ? (
          <p className="text-sm text-slate-500">Select a member to review answers.</p>
        ) : (
          <>
            <div className="mb-4 shrink-0 border-b border-neutral-200 pb-3">
              <h3 className="text-sm font-semibold text-slate-900">{selected.name}</h3>
              <p className={`mt-1 text-xs ${submitLabel(selected.submittedAt).className}`}>
                {submitLabel(selected.submittedAt).text}
              </p>
            </div>
            {selected.submittedAt == null ? (
              <p className="text-sm text-slate-500">No answers yet.</p>
            ) : selected.questions.length === 0 ? (
              <p className="text-sm text-slate-500">No questions on this exam.</p>
            ) : (
              <ol className="grid min-h-0 flex-1 grid-cols-1 content-start gap-3 overflow-y-auto pr-1 text-sm sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
                {selected.questions.map((q) => {
                  const review = reviews[q.id] ?? null;
                  return (
                  <li
                    key={q.id}
                    className={cn(
                      "rounded border p-3 transition-colors",
                      review ? REVIEW_CARD_CLASS[review] : "border-neutral-200 bg-white",
                    )}
                  >
                    <div className="mb-2 flex items-start justify-between gap-2">
                      <div className="min-w-0 text-xs font-medium uppercase tracking-wide text-slate-500">
                        {q.order}. {q.type === "WORD" ? "Word" : "Sentence"}
                      </div>
                      <ReviewMarkControls
                        value={reviews[q.id] ?? null}
                        onChange={(v) => setReviews((prev) => ({ ...prev, [q.id]: v }))}
                      />
                    </div>
                    <p className="font-medium text-slate-900" lang="ko">
                      {q.prompt}
                    </p>
                    <dl className="mt-2 space-y-1 text-xs">
                      <div>
                        <dt className="inline text-slate-500">Expected: </dt>
                        <dd className="inline text-slate-700">{q.expected}</dd>
                      </div>
                      <div>
                        <dt className="inline text-slate-500">Answer: </dt>
                        <dd className="inline font-medium text-slate-900">{q.answer || "—"}</dd>
                      </div>
                    </dl>
                  </li>
                  );
                })}
              </ol>
            )}
          </>
        )}
      </div>
    </div>
  );
}
