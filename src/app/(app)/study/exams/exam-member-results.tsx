import { cn } from "@/components/ui";
import {
  REVIEW_CARD_CLASS,
  REVIEW_LABEL,
  ReviewMarkIcon,
  parseQuestionReview,
  type QuestionReview,
} from "./exam-review-ui";

export type MemberExamQuestion = {
  id: number;
  order: number;
  type: string;
  prompt: string;
  answer: string | null;
  review: string | null;
};

function reviewTone(review: QuestionReview | null): string {
  if (review === "fault") return "text-red-800";
  if (review === "similar") return "text-amber-900";
  if (review === "correct") return "text-emerald-800";
  return "text-slate-400";
}

export function ExamMemberResults({
  examDate,
  score,
  questions,
}: {
  examDate: string;
  score: number | null;
  questions: MemberExamQuestion[];
}) {
  return (
    <div className="space-y-4">
      <div className="text-sm text-slate-600">
        <p>
          Exam <span className="font-medium text-slate-900">{examDate}</span> — submitted. Review marks stay until the
          next exam.
        </p>
        {score != null ? (
          <p className="mt-1">
            Your mark: <span className="font-semibold tabular-nums text-slate-900">{score}</span>
          </p>
        ) : null}
      </div>
      <ol className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
        {questions.map((q) => {
          const review = parseQuestionReview(q.review);
          return (
            <li
              key={q.id}
              className={cn(
                "rounded border p-3 text-sm transition-colors",
                review ? REVIEW_CARD_CLASS[review] : "border-neutral-200 bg-white",
              )}
            >
              <div className="mb-2 flex items-start justify-between gap-2">
                <div className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  {q.order}. {q.type === "WORD" ? "Word" : "Sentence"}
                </div>
                {review ? (
                  <span
                    className={cn("inline-flex items-center gap-1 text-xs font-medium", reviewTone(review))}
                    title={REVIEW_LABEL[review]}
                  >
                    <ReviewMarkIcon kind={review} className="size-3.5" />
                    <span className="sr-only">{REVIEW_LABEL[review]}</span>
                  </span>
                ) : (
                  <span className="text-xs text-slate-400">Pending</span>
                )}
              </div>
              <p className="font-medium text-slate-900" lang="ko">
                {q.prompt}
              </p>
              <p className="mt-2 text-xs text-slate-500">
                Your answer:{" "}
                <span className="font-medium text-slate-900">{q.answer?.trim() ? q.answer : "—"}</span>
              </p>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
