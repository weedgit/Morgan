import type { ReactNode } from "react";
import { requireUser } from "@/lib/auth";
import { getActiveMembers } from "@/lib/work";
import { WorkShell } from "./work-shell";

export default async function WorkLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();
  const admin = user.role === "ADMIN";
  const members = admin
    ? (await getActiveMembers()).map((m) => ({ id: m.id, name: m.name, avatar: m.avatar }))
    : [{ id: user.id, name: user.name, avatar: user.avatar }];

  return (
    <WorkShell members={members} admin={admin}>
      {children}
    </WorkShell>
  );
}
