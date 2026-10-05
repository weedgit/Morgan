import Link from "next/link";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { AppNav } from "@/components/app-nav";
import { BrandBarShapes, BrandMark, BrandTagline } from "@/components/brand-mark";
import { ProfileMenuLink } from "@/components/profile-modal";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const admin = user.role === "ADMIN";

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

      <footer className="border-t border-neutral-200">
        <div className="flex items-center justify-between px-6 py-4 text-xs text-neutral-500">
          <span>Teamp</span>
          <span>{admin ? "Admin" : "Member"}</span>
        </div>
      </footer>
    </div>
  );
}
