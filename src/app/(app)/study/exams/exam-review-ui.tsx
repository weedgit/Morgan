import { cn } from "@/components/ui";

export type QuestionReview = "fault" | "similar" | "correct";

export const REVIEW_CARD_CLASS: Record<QuestionReview, string> = {
  fault: "border-red-200 bg-red-50",
  similar: "border-amber-200 bg-amber-50",
  correct: "border-emerald-200 bg-emerald-50",
};

export const REVIEW_LABEL: Record<QuestionReview, string> = {
  fault: "Fault",
  similar: "Similar",
  correct: "Correct",
};

export function parseQuestionReview(raw: string | null | undefined): QuestionReview | null {
  const r = raw?.toLowerCase();
  if (r === "fault" || r === "similar" || r === "correct") return r;
  return null;
}

export function ReviewMarkIcon({ kind, className }: { kind: QuestionReview; className?: string }) {
  const common = cn("size-4 shrink-0", className);
  if (kind === "fault") {
    return (
      <svg className={common} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden>
        <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
      </svg>
    );
  }
  if (kind === "similar") {
    return (
      <svg className={common} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden>
        <path d="M5 15c2.5-4 5-4 7.5 0s5 4 7.5 0" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg className={common} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden>
      <path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
