import Link from "next/link";
import { cookies } from "next/headers";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { AlertBell, type AlertListItem } from "@/components/alert-bell";
import { AlertCorner } from "@/components/alert-corner";
import { AppNav } from "@/components/app-nav";
import { BrandBarShapes, BrandMark, BrandTagline } from "@/components/brand-mark";
import { ProfileMenuLink } from "@/components/profile-modal";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const admin = user.role === "ADMIN";
  const greet = (await cookies()).get("morgan-alert-greet")?.value === "1";
  const alerts = await prisma.alert.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 20,
  });
  const alertItems: AlertListItem[] = alerts.map((alert) => ({
    id: alert.id,
    kind: alert.kind,
    title: alert.title,
    body: alert.body,
    href: alert.href,
    readAt: alert.readAt?.toISOString() ?? null,
    createdAt: alert.createdAt.toISOString(),
  }));

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <header className="sticky top-0 z-30 bg-white shadow-sm">
        <div className="brand-bar">
          <BrandBarShapes />
          <Link href="/" className="brand-identity">
            <BrandMark />
            <BrandTagline />
          </Link>
          <div className="header-account-area">
            <AlertBell initial={alertItems} />
            <div className="shrink-0 text-sm text-neutral-800">
              <Suspense fallback={<span className="text-neutral-800">{user.name}</span>}>
                <ProfileMenuLink user={user} />
              </Suspense>
            </div>
          </div>
        </div>
        <AppNav admin={admin} />
      </header>

      <main className="w-full flex-1 px-6 pt-2 pb-8">{children}</main>
      <AlertCorner initial={alertItems} greet={greet} />

      <footer className="border-t border-neutral-200">
        <div className="flex items-center justify-between px-6 py-4 text-xs text-neutral-500">
          <span>Teamp</span>
          <span>{admin ? "Admin" : "Member"}</span>
        </div>
      </footer>
    </div>
  );
}
