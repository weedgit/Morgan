import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { Card, EmptyState, PageHeader } from "@/components/ui";
import { ensureExamQuestions } from "../exam-questions";
import { ExamMemberResults } from "../exam-member-results";
import { ExamTakeForm } from "../exam-take-form";

function examHasProblems(exam: { wordCount: number; sentenceCount: number }) {
  return exam.wordCount > 0 || exam.sentenceCount > 0;
}

export default async function MemberExamPage() {
  const user = await requireUser();
  if (user.role === "ADMIN") redirect("/study/exams");

  const assignment = await prisma.examAssignment.findFirst({
    where: { userId: user.id },
    orderBy: [{ exam: { date: "desc" } }, { examId: "desc" }],
    include: {
      exam: true,
      questions: { orderBy: { order: "asc" } },
    },
  });

  if (!assignment || !examHasProblems(assignment.exam)) {
    return (
      <>
        <PageHeader
          title="Exam"
          actions={
            <Link href="/study/exams" className="btn btn-secondary">
              Mark history
            </Link>
          }
        />
        <Card>
          <EmptyState>No exam</EmptyState>
        </Card>
      </>
    );
  }

  const questions =
    assignment.questions.length > 0
      ? assignment.questions
      : await ensureExamQuestions(assignment.id, assignment.exam);

  if (questions.length === 0) {
    return (
      <>
        <PageHeader
          title="Exam"
          actions={
            <Link href="/study/exams" className="btn btn-secondary">
              Mark history
            </Link>
          }
        />
        <Card>
          <EmptyState>No exam</EmptyState>
        </Card>
      </>
    );
  }

  const submitted = assignment.submittedAt != null;

  return (
    <>
      <PageHeader
        title={`Exam · ${assignment.exam.date}`}
        description={
          submitted
            ? `${questions.length} question${questions.length === 1 ? "" : "s"}.`
            : `${questions.length} question${questions.length === 1 ? "" : "s"}. Submit when finished.`
        }
        actions={
          <Link href="/study/exams" className="btn btn-secondary">
            Mark history
          </Link>
        }
      />
      <Card>
        {submitted ? (
          <ExamMemberResults
            examDate={assignment.exam.date}
            score={assignment.score}
            questions={questions.map((q) => ({
              id: q.id,
              order: q.order,
              type: q.type,
              prompt: q.prompt,
              answer: q.answer,
              review: q.review,
            }))}
          />
        ) : (
          <ExamTakeForm
            assignmentId={assignment.id}
            examDate={assignment.exam.date}
            questions={questions.map((q) => ({
              id: q.id,
              order: q.order,
              type: q.type,
              prompt: q.prompt,
            }))}
            submitted={false}
          />
        )}
      </Card>
    </>
  );
}
