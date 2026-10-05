"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin, requireUser } from "@/lib/auth";
import { todayStr } from "@/lib/dates";
import { prisma } from "@/lib/db";
import { ensureExamQuestions } from "./exam-questions";

function parseMark(v: FormDataEntryValue | null): number | null {
  const raw = String(v ?? "").trim();
  if (raw === "") return null;
  const n = Math.round(Number(raw));
  if (!Number.isFinite(n) || n < 0 || n > 100) return null;
  return n;
}

function parseNonNegInt(v: FormDataEntryValue | null): number | null {
  const raw = String(v ?? "").trim();
  if (raw === "") return null;
  const n = Math.round(Number(raw));
  if (!Number.isFinite(n) || n < 0) return null;
  return n;
}

function parsePosInt(v: FormDataEntryValue | null): number | null {
  const n = parseNonNegInt(v);
  if (n == null || n < 1) return null;
  return n;
}

function validatePool(
  label: string,
  count: number,
  from: number,
  to: number,
  maxId: number,
): string | null {
  if (count === 0) return null;
  if (maxId === 0) return `Add ${label.toLowerCase()} in English study first.`;
  if (from > to) return `${label}: From must be at most To.`;
  if (from < 1 || to > maxId) return `${label}: From and To must be between 1 and ${maxId}.`;
  if (to - from + 1 < count) return `${label}: Range is too small for ${count} problems.`;
  return null;
}

export async function createExam(formData: FormData) {
  await requireAdmin();
  const date = todayStr();

  const wordCount = parseNonNegInt(formData.get("wordCount"));
  const wordFrom = parsePosInt(formData.get("wordFrom"));
  const wordTo = parsePosInt(formData.get("wordTo"));
  const sentenceCount = parseNonNegInt(formData.get("sentenceCount"));
  const sentenceFrom = parsePosInt(formData.get("sentenceFrom"));
  const sentenceTo = parsePosInt(formData.get("sentenceTo"));

  if (
    wordCount == null ||
    wordFrom == null ||
    wordTo == null ||
    sentenceCount == null ||
    sentenceFrom == null ||
    sentenceTo == null
  ) {
    return { error: "Enter valid numbers for words and sentences." };
  }

  const [wordAgg, sentenceAgg] = await Promise.all([
    prisma.word.aggregate({ _max: { id: true } }),
    prisma.sentence.aggregate({ _max: { id: true } }),
  ]);
  const wordMaxId = wordAgg._max.id ?? 0;
  const sentenceMaxId = sentenceAgg._max.id ?? 0;

  const wordErr = validatePool("Words", wordCount, wordFrom, wordTo, wordMaxId);
  if (wordErr) return { error: wordErr };
  const sentenceErr = validatePool("Sentences", sentenceCount, sentenceFrom, sentenceTo, sentenceMaxId);
  if (sentenceErr) return { error: sentenceErr };

  if (wordCount === 0 && sentenceCount === 0) {
    return { error: "Set at least one word or sentence problem." };
  }

  const members = await prisma.user.findMany({
    where: { role: "MEMBER", active: true },
    orderBy: { name: "asc" },
  });
  if (members.length === 0) return { error: "No active members." };

  await prisma.exam.create({
    data: {
      date,
      wordCount,
      wordFrom,
      wordTo,
      sentenceCount,
      sentenceFrom,
      sentenceTo,
      assignments: { create: members.map((m) => ({ userId: m.id })) },
    },
  });

  revalidatePath("/study/exams");
  revalidatePath("/study/exams/exam");
  return { ok: "Exam created." };
}

function parseReview(v: FormDataEntryValue | null): string | null {
  const raw = String(v ?? "").trim().toLowerCase();
  if (raw === "") return null;
  if (raw === "fault" || raw === "similar" || raw === "correct") return raw;
  return null;
}

export async function saveExamMarks(examId: number, formData: FormData) {
  await requireAdmin();
  const exam = await prisma.exam.findUnique({
    where: { id: examId },
    include: { assignments: true },
  });
  if (!exam) return { error: "Exam not found." };

  for (const a of exam.assignments) {
    const mark = parseMark(formData.get(`mark_${a.userId}`));
    await prisma.examAssignment.update({
      where: { id: a.id },
      data: { score: mark },
    });
  }

  const questions = await prisma.examQuestion.findMany({
    where: { assignmentId: { in: exam.assignments.map((a) => a.id) } },
    select: { id: true },
  });
  for (const q of questions) {
    if (!formData.has(`review_${q.id}`)) continue;
    const review = parseReview(formData.get(`review_${q.id}`));
    await prisma.examQuestion.update({ where: { id: q.id }, data: { review } });
  }

  revalidatePath("/study/exams");
  revalidatePath("/study/exams/exam");
  revalidatePath(`/study/exams/${examId}`);
  return { ok: "Marks saved." };
}

export async function submitExam(assignmentId: number, formData: FormData) {
  const user = await requireUser();
  const assignment = await prisma.examAssignment.findUnique({
    where: { id: assignmentId },
    include: { exam: true },
  });
  if (!assignment || assignment.userId !== user.id) return { error: "Exam not found." };
  if (assignment.submittedAt) return { error: "You already submitted this exam." };

  const questions = await ensureExamQuestions(assignment.id, assignment.exam);
  if (questions.length === 0) return { error: "This exam has no questions." };

  for (const q of questions) {
    const answer = String(formData.get(`answer_${q.id}`) ?? "").trim();
    if (!answer) return { error: "Answer every question before submitting." };
    await prisma.examQuestion.update({ where: { id: q.id }, data: { answer } });
  }

  await prisma.examAssignment.update({
    where: { id: assignmentId },
    data: { submittedAt: new Date() },
  });

  revalidatePath("/study/exams");
  revalidatePath("/study/exams/exam");
  revalidatePath(`/study/exams/${assignment.examId}`);
  revalidatePath(`/study/exams/${assignment.examId}/take`);
  redirect("/study/exams/exam");
}

export async function deleteExam(examId: number) {
  await requireAdmin();
  await prisma.exam.delete({ where: { id: examId } }).catch(() => {});
  revalidatePath("/study/exams");
  redirect("/study/exams");
}
