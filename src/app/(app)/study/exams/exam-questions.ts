import { prisma } from "@/lib/db";

export type ExamPool = {
  wordCount: number;
  wordFrom: number;
  wordTo: number;
  sentenceCount: number;
  sentenceFrom: number;
  sentenceTo: number;
};

function mulberry32(seed: number) {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickN<T>(items: T[], n: number, seed: number): T[] {
  if (n <= 0 || items.length === 0) return [];
  const copy = [...items];
  const rnd = mulberry32(seed);
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, Math.min(n, copy.length));
}

export async function ensureExamQuestions(assignmentId: number, exam: ExamPool) {
  const existing = await prisma.examQuestion.findMany({
    where: { assignmentId },
    orderBy: { order: "asc" },
  });
  if (existing.length > 0) return existing;

  const [words, sentences] = await Promise.all([
    exam.wordCount > 0
      ? prisma.word.findMany({
          where: { id: { gte: exam.wordFrom, lte: exam.wordTo } },
          select: { word: true, meaning: true },
        })
      : Promise.resolve([]),
    exam.sentenceCount > 0
      ? prisma.sentence.findMany({
          where: { id: { gte: exam.sentenceFrom, lte: exam.sentenceTo } },
          select: { sentence: true, translation: true },
        })
      : Promise.resolve([]),
  ]);

  const pickedWords = pickN(words, exam.wordCount, assignmentId * 17 + 1);
  const pickedSentences = pickN(sentences, exam.sentenceCount, assignmentId * 31 + 7);

  const rows: {
    assignmentId: number;
    order: number;
    type: string;
    prompt: string;
    expected: string;
  }[] = [];
  let order = 1;
  for (const w of pickedWords) {
    rows.push({ assignmentId, order: order++, type: "WORD", prompt: w.meaning, expected: w.word });
  }
  for (const s of pickedSentences) {
    rows.push({
      assignmentId,
      order: order++,
      type: "SENTENCE",
      prompt: s.translation,
      expected: s.sentence,
    });
  }

  if (rows.length === 0) return [];

  await prisma.examQuestion.createMany({ data: rows });
  return prisma.examQuestion.findMany({ where: { assignmentId }, orderBy: { order: "asc" } });
}
