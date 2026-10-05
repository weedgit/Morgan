"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { ROLES, oneOf } from "@/lib/constants";
import { isValidDateStr } from "@/lib/dates";
import { prisma } from "@/lib/db";
import { deleteUpload, saveImage } from "@/lib/uploads";

function readProfile(formData: FormData) {
  const birthday = String(formData.get("birthday") || "");
  return {
    name: String(formData.get("name") || "").trim(),
    birthday: isValidDateStr(birthday) ? birthday : null,
  };
}

function avatarFile(formData: FormData): File | null {
  const f = formData.get("avatar");
  return f instanceof File && f.size > 0 ? f : null;
}

export async function createUser(formData: FormData) {
  await requireAdmin();
  const data = readProfile(formData);
  const password = String(formData.get("password") || "");

  if (!data.name) return { error: "Name is required." };
  if (password.length < 4) return { error: "Password must be at least 4 characters." };
  if (await prisma.user.findUnique({ where: { name: data.name } })) {
    return { error: `The name "${data.name}" is already used.` };
  }

  let avatar: string | null = null;
  const file = avatarFile(formData);
  if (file) {
    try {
      avatar = await saveImage(file, "avatars");
    } catch (e) {
      return { error: (e as Error).message };
    }
  }

  await prisma.user.create({
    data: {
      ...data,
      role: "MEMBER",
      avatar,
      passwordHash: await bcrypt.hash(password, 10),
    },
  });
  revalidatePath("/users");
  return { ok: "User created." };
}

export async function updateUser(userId: number, formData: FormData) {
  const me = await requireAdmin();
  const data = readProfile(formData);
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return { error: "User not found." };

  if (!data.name) return { error: "Name is required." };
  const sameName = await prisma.user.findUnique({ where: { name: data.name } });
  if (sameName && sameName.id !== userId) return { error: `The name "${data.name}" is already used.` };

  const isSelf = me.id === userId;
  const active = isSelf ? true : formData.get("active") === "on";

  let avatar = user.avatar;
  const file = avatarFile(formData);
  if (file) {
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

  await prisma.user.update({
    where: { id: userId },
    data: { ...data, role: user.role, active, avatar },
  });
  revalidatePath("/users");
  revalidatePath("/", "layout");
  return { ok: "User saved." };
}

export async function resetPassword(userId: number, formData: FormData) {
  await requireAdmin();
  const password = String(formData.get("password") || "");
  if (password.length < 4) return { error: "Password must be at least 4 characters." };
  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash: await bcrypt.hash(password, 10) },
  });
  return { ok: "Password changed." };
}

export async function updateUserRole(userId: number, formData: FormData) {
  const me = await requireAdmin();
  if (me.id === userId) return { error: "You cannot change your own role." };
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return { error: "User not found." };
  const role = oneOf(ROLES, formData.get("role"), user.role);
  await prisma.user.update({ where: { id: userId }, data: { role } });
  revalidatePath("/users");
  revalidatePath("/", "layout");
  return { ok: "Role updated." };
}

export async function deleteUser(userId: number) {
  const me = await requireAdmin();
  if (me.id === userId) return;
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return;
  await prisma.user.delete({ where: { id: userId } });
  await deleteUpload(user.avatar);
  revalidatePath("/users");
  return { ok: "User deleted." };
}
