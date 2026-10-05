"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { isValidDateStr } from "@/lib/dates";
import { prisma } from "@/lib/db";
import { deleteUpload, saveImage } from "@/lib/uploads";

export async function updateProfile(formData: FormData) {
  const me = await requireUser();
  const user = await prisma.user.findUniqueOrThrow({ where: { id: me.id } });

  const birthdayRaw = String(formData.get("birthday") || "");
  const birthday = isValidDateStr(birthdayRaw) ? birthdayRaw : null;

  let avatar = user.avatar;
  const file = formData.get("avatar");
  if (file instanceof File && file.size > 0) {
    try {
      avatar = await saveImage(file, "avatars");
      await deleteUpload(user.avatar);
    } catch (e) {
      return { error: (e as Error).message };
    }
  } else if (formData.get("removeAvatar") === "on") {
    await deleteUpload(user.avatar);
    avatar = null;
  }

  await prisma.user.update({ where: { id: me.id }, data: { birthday, avatar } });
  revalidatePath("/", "layout");
  return { ok: "Profile saved." };
}

export async function changePassword(formData: FormData) {
  const me = await requireUser();
  const current = String(formData.get("current") || "");
  const next = String(formData.get("next") || "");
  const confirm = String(formData.get("confirm") || "");

  const user = await prisma.user.findUniqueOrThrow({ where: { id: me.id } });
  if (!(await bcrypt.compare(current, user.passwordHash))) return { error: "Current password is wrong." };
  if (next.length < 4) return { error: "New password must be at least 4 characters." };
  if (next !== confirm) return { error: "New passwords do not match." };

  await prisma.user.update({ where: { id: me.id }, data: { passwordHash: await bcrypt.hash(next, 10) } });
  return { ok: "Password changed." };
}
