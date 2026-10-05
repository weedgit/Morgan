import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { ActionForm, ConfirmButton } from "@/components/forms";
import { Card, PageHeader } from "@/components/ui";
import { deleteExam, saveExamMarks } from "../actions";
import { ExamMarksPanel, type ExamMarksRow } from "../exam-marks-panel";

export default async function ExamMarksPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (user.role !== "ADMIN") redirect("/study/exams");

  const { id } = await params;
  const exam = await prisma.exam.findUnique({
    where: { id: Number(id) },
    include: {
      assignments: {
        include: {
          user: { select: { id: true, name: true, avatar: true } },
          questions: { orderBy: { order: "asc" } },
        },
        orderBy: { user: { name: "asc" } },
      },
    },
  });
  if (!exam) notFound();

  const rows: ExamMarksRow[] = [];
  for (const a of exam.assignments) {
    rows.push({
      assignmentId: a.id,
      userId: a.userId,
      name: a.user.name,
      avatar: a.user.avatar,
      score: a.score,
      submittedAt: a.submittedAt?.toISOString() ?? null,
      questions: a.questions.map((q) => ({
        id: q.id,
        order: q.order,
        type: q.type,
        prompt: q.prompt,
        expected: q.expected,
        answer: q.answer,
        review: q.review,
      })),
    });
  }

  const marksFormId = `exam-marks-${exam.id}`;

  return (
    <div className="flex flex-col">
      <PageHeader
        title={`Marks · ${exam.date}`}
        description={[
          exam.wordCount > 0 ? `Words: ${exam.wordCount} (ID ${exam.wordFrom}–${exam.wordTo})` : null,
          exam.sentenceCount > 0 ? `Sentences: ${exam.sentenceCount} (ID ${exam.sentenceFrom}–${exam.sentenceTo})` : null,
          "Click a member to review answers, then enter a mark.",
        ]
          .filter(Boolean)
          .join(" · ")}
        actions={
          <>
            <Link href="/study/exams" className="btn btn-secondary">
              Back
            </Link>
            <button type="submit" form={marksFormId} className="btn btn-primary">
              Save marks
            </button>
            <form action={deleteExam.bind(null, exam.id)}>
              <ConfirmButton message="Delete this exam and all marks?" className="btn btn-danger">
                Delete
              </ConfirmButton>
            </form>
          </>
        }
      />

      <Card
        className="flex min-h-[calc(100dvh-12.5rem)] flex-col"
        bodyClassName="flex min-h-0 flex-1 flex-col p-0"
      >
        <ActionForm
          id={marksFormId}
          action={saveExamMarks.bind(null, exam.id)}
          className="flex min-h-0 flex-1 flex-col"
        >
          <ExamMarksPanel rows={rows} formId={marksFormId} />
        </ActionForm>
      </Card>
    </div>
  );
}
