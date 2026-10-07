"use server";

import { stat } from "node:fs/promises";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin, requireUser } from "@/lib/auth";
import { activeUserIds, notifyUsers } from "@/lib/alerts";
import { prisma } from "@/lib/db";
import { deleteUpload, resolveUpload } from "@/lib/uploads";

export async function createExperience(formData: FormData) {
  const me = await requireUser();
  const kindId = Number(formData.get("kindId") || 0);
  if (!(await prisma.experienceKind.findUnique({ where: { id: kindId } }))) return { error: "Choose a kind." };

  let videoPaths = formData.getAll("videoPath").map((v) => String(v).trim()).filter(Boolean);
  let titles = formData.getAll("title").map((v) => String(v).trim()).filter(Boolean);
  if (videoPaths.length === 0) {
    const one = String(formData.get("videoPath") || "").trim();
    if (one) videoPaths = [one];
  }
  if (titles.length === 0) {
    const one = String(formData.get("title") || "").trim();
    if (one) titles = [one];
  }

  if (videoPaths.length === 0) return { error: "Upload at least one video." };
  if (videoPaths.length !== titles.length) return { error: "Each video needs a title." };

  const ids: number[] = [];
  const viewers = await activeUserIds();
  for (let i = 0; i < videoPaths.length; i++) {
    const videoPath = videoPaths[i];
    const title = titles[i];
    if (!title) return { error: "Title is required for each video." };
    const full = videoPath.startsWith("videos/") ? resolveUpload(videoPath) : null;
    if (!full || !(await stat(full).catch(() => null))) {
      return { error: `Upload failed or file missing for “${title}”.` };
    }
    const exp = await prisma.experience.create({
      data: {
        userId: me.id,
        kindId,
        title,
        content: null,
        videoPath,
      },
    });
    ids.push(exp.id);
    await notifyUsers(
      viewers,
      {
        kind: "video",
        title: `${me.name} added a video`,
        body: title,
        href: `/study/experience?play=${exp.id}`,
        target: `video:${exp.id}`,
      },
      me.id,
    );
  }

  revalidatePath("/study/experience");
  return { id: ids[0], ids };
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
