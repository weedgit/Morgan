"use server";

import { stat } from "node:fs/promises";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin, requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { deleteUpload, resolveUpload } from "@/lib/uploads";

export async function createExperience(formData: FormData) {
  const me = await requireUser();
  const title = String(formData.get("title") || "").trim();
  const kindId = Number(formData.get("kindId") || 0);
  const videoPath = String(formData.get("videoPath") || "") || null;

  if (!title) return { error: "Title is required." };
  if (!(await prisma.experienceKind.findUnique({ where: { id: kindId } }))) return { error: "Choose a kind." };

  const full = videoPath && videoPath.startsWith("videos/") ? resolveUpload(videoPath) : null;
  if (!full || !(await stat(full).catch(() => null))) return { error: "Upload a video first." };

  const exp = await prisma.experience.create({
    data: {
      userId: me.id,
      kindId,
      title,
      content: null,
      videoPath,
    },
  });
  revalidatePath("/study/experience");
  return { id: exp.id };
}

export async function deleteExperience(id: number) {
  const me = await requireUser();
  const exp = await prisma.experience.findUnique({ where: { id } });
  if (!exp || (exp.userId !== me.id && me.role !== "ADMIN")) return;
  await prisma.experience.delete({ where: { id } });
  await deleteUpload(exp.videoPath);
  revalidatePath("/study/experience");
  redirect("/study/experience");
}

export async function addKind(formData: FormData) {
  await requireAdmin();
  const name = String(formData.get("name") || "").trim();
  if (!name) return { error: "Name is required." };
  if (await prisma.experienceKind.findUnique({ where: { name } })) return { error: `"${name}" already exists.` };
  await prisma.experienceKind.create({ data: { name } });
  revalidatePath("/study/experience", "layout");
  return { ok: `"${name}" added.` };
}

export async function renameKind(id: number, formData: FormData) {
  await requireAdmin();
  const name = String(formData.get("name") || "").trim();
  if (!name) return { error: "Name is required." };
  const same = await prisma.experienceKind.findUnique({ where: { name } });
  if (same && same.id !== id) return { error: `"${name}" already exists.` };
  await prisma.experienceKind.update({ where: { id }, data: { name } });
  revalidatePath("/study/experience", "layout");
  return { ok: "Saved." };
}

export async function deleteKind(id: number) {
  await requireAdmin();
  const used = await prisma.experience.count({ where: { kindId: id, videoPath: { not: null } } });
  if (used > 0) return;
  await prisma.experienceKind.delete({ where: { id } }).catch(() => {});
  revalidatePath("/study/experience", "layout");
}
