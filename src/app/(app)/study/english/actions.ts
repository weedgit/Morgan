"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";

type Kind = "words" | "sentences";

function splitLine(line: string): [string, string] | null {
  for (const sep of ["\t", " | ", "|", " - ", " = "]) {
    const i = line.indexOf(sep);
    if (i > 0) {
      const a = line.slice(0, i).trim();
      const b = line.slice(i + sep.length).trim();
      if (a && b) return [a, b];
    }
  }
  return null;
}

async function wordExists(text: string) {
  return !!(await prisma.word.findFirst({ where: { word: text }, select: { id: true } }));
}

async function sentenceExists(text: string) {
  return !!(await prisma.sentence.findFirst({ where: { sentence: text }, select: { id: true } }));
}

export async function addEnglishItem(kind: Kind, formData: FormData) {
  const user = await requireAdmin();
  const text = String(formData.get("text") || "").trim();
  const meaning = String(formData.get("meaning") || "").trim();
  if (!text || !meaning) return { error: "Both fields are required." };

  if (kind === "words") {
    if (await wordExists(text)) return { error: "This word already exists." };
    await prisma.word.create({ data: { word: text, meaning, createdById: user.id } });
  } else {
    if (await sentenceExists(text)) return { error: "This sentence already exists." };
    await prisma.sentence.create({ data: { sentence: text, translation: meaning, createdById: user.id } });
  }

  revalidatePath("/study/english");
  return { ok: "Added." };
}

export async function bulkAddEnglish(kind: Kind, formData: FormData) {
  const user = await requireAdmin();
  const lines = String(formData.get("bulk") || "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return { error: "Paste at least one line." };

  const pairs: [string, string][] = [];
  const bad: number[] = [];
  lines.forEach((l, i) => {
    const p = splitLine(l);
    if (p) pairs.push(p);
    else bad.push(i + 1);
  });
  if (bad.length) return { error: `Could not read line(s) ${bad.slice(0, 10).join(", ")}. Use "text - meaning" on each line.` };

  const existingTexts =
    kind === "words"
      ? new Set(
          (
            await prisma.word.findMany({
              where: { word: { in: pairs.map(([word]) => word) } },
              select: { word: true },
            })
          ).map((row) => row.word),
        )
      : new Set(
          (
            await prisma.sentence.findMany({
              where: { sentence: { in: pairs.map(([sentence]) => sentence) } },
              select: { sentence: true },
            })
          ).map((row) => row.sentence),
        );

  const toAdd: [string, string][] = [];
  const seenInBatch = new Set<string>();
  let skipped = 0;
  for (const [text, meaning] of pairs) {
    if (existingTexts.has(text) || seenInBatch.has(text)) {
      skipped += 1;
      continue;
    }
    seenInBatch.add(text);
    toAdd.push([text, meaning]);
  }

  if (toAdd.length === 0) {
    return { error: kind === "words" ? "All words already exist." : "All sentences already exist." };
  }

  if (kind === "words") {
    await prisma.word.createMany({
      data: toAdd.map(([word, meaning]) => ({ word, meaning, createdById: user.id })),
    });
  } else {
    await prisma.sentence.createMany({
      data: toAdd.map(([sentence, translation]) => ({ sentence, translation, createdById: user.id })),
    });
  }
  revalidatePath("/study/english");
  if (skipped > 0) {
    return { ok: `Added ${toAdd.length}. Skipped ${skipped} duplicate(s).` };
  }
  return { ok: `Added ${toAdd.length} item(s).` };
}

export async function updateEnglishItem(kind: Kind, id: number, formData: FormData) {
  await requireAdmin();
  const text = String(formData.get("text") || "").trim();
  const meaning = String(formData.get("meaning") || "").trim();
  if (!text || !meaning) return { error: "Both fields are required." };
  if (kind === "words") await prisma.word.update({ where: { id }, data: { word: text, meaning } });
  else await prisma.sentence.update({ where: { id }, data: { sentence: text, translation: meaning } });
  revalidatePath("/study/english");
  return { ok: "Saved." };
}

export async function deleteEnglishItem(kind: Kind, id: number) {
  await requireAdmin();
  if (kind === "words") await prisma.word.delete({ where: { id } }).catch(() => {});
  else await prisma.sentence.delete({ where: { id } }).catch(() => {});
  revalidatePath("/study/english");
}

export async function deleteEnglishItems(kind: Kind, ids: number[]) {
  await requireAdmin();
  const unique = [...new Set(ids.filter((id) => Number.isFinite(id) && id > 0))];
  if (unique.length === 0) return { error: "No items selected." };
  if (kind === "words") await prisma.word.deleteMany({ where: { id: { in: unique } } });
  else await prisma.sentence.deleteMany({ where: { id: { in: unique } } });
  revalidatePath("/study/english");
  return { ok: `Deleted ${unique.length} item(s).` };
}
