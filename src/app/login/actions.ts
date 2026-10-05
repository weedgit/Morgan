"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getClientIp, isIpAllowed } from "@/lib/ip";
import { createSession, destroySession } from "@/lib/session";

export async function login(formData: FormData) {
  const name = String(formData.get("name") || "").trim();
  const password = String(formData.get("password") || "");
  if (!name || !password) return { error: "Enter your name and password." };

  const ip = await getClientIp();
  if (!(await isIpAllowed(ip))) {
    return { error: `Login is not allowed from this computer (IP ${ip || "unknown"}). Ask the admin to add it.` };
  }

  const user = await prisma.user.findUnique({ where: { name } });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return { error: "Wrong name or password." };
  }
  if (!user.active) return { error: "This account is disabled." };

  await createSession(user.id);
  redirect("/");
}

export async function logout() {
  await destroySession();
  redirect("/login");
}
