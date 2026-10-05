import { cache } from "react";
import { redirect } from "next/navigation";
import { prisma } from "./db";
import { readSessionUserId } from "./session";
import { getClientIp, isIpAllowed } from "./ip";

export type CurrentUser = {
  id: number;
  name: string;
  role: string;
  avatar: string | null;
  birthday: string | null;
};

export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const userId = await readSessionUserId();
  if (!userId) return null;

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || !user.active) return null;

  if (!(await isIpAllowed(await getClientIp()))) return null;

  return {
    id: user.id,
    name: user.name,
    role: user.role,
    avatar: user.avatar,
    birthday: user.birthday,
  };
});

export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireAdmin(): Promise<CurrentUser> {
  const user = await requireUser();
  if (user.role !== "ADMIN") redirect("/");
  return user;
}

export function isAdmin(user: CurrentUser) {
  return user.role === "ADMIN";
}
