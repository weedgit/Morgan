"use client";

import type { ReactNode } from "react";
import { useEffect, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Avatar, cn } from "@/components/ui";
import { WorkMonthFilter } from "./work-month-filter";

type Member = { id: number; name: string; avatar: string | null };

function urlMemberId(members: Member[], raw: string | null): number | null {
  const n = Number(raw || "");
  if (Number.isFinite(n) && members.some((m) => m.id === n)) return n;
  return members[0]?.id ?? null;
}

/** Production layouts can lag `useSearchParams` after `router.push`; the address bar is authoritative. */
function memberIdFromLocation(members: Member[]): number | null {
  if (typeof window === "undefined") return null;
  return urlMemberId(members, new URLSearchParams(window.location.search).get("member"));
}

/**
 * Lives in the Work layout so the member tabs stay mounted while the page below re-renders.
 * The last clicked tab always wins: each router.push supersedes the previous navigation.
 */
export function WorkShell({
  members,
  admin,
  children,
}: {
  members: Member[];
  admin: boolean;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [pendingId, setPendingId] = useState<number | null>(null);

  const hookMemberId = urlMemberId(members, searchParams.get("member"));
  const [currentId, setCurrentId] = useState(hookMemberId);

  useEffect(() => {
    setCurrentId(hookMemberId);
  }, [hookMemberId]);

  useEffect(() => {
    if (isPending) return;
    const fromLocation = memberIdFromLocation(members);
    if (fromLocation == null) return;
    setCurrentId(fromLocation);
    setPendingId((pending) => (pending === fromLocation ? null : pending));
  }, [isPending, members]);

  if (pathname !== "/work") return <>{children}</>;

  const activeId = pendingId ?? currentId;
  const switching =
    isPending || (pendingId != null && pendingId !== currentId);

  function hrefFor(memberId: number) {
    const q = new URLSearchParams(searchParams.toString());
    q.set("member", String(memberId));
    return `/work?${q.toString()}`;
  }

  return (
    <div className="-mx-6 -mt-2 bg-slate-100 px-6 pt-4 pb-8">
      <div className="mb-6 space-y-3 overflow-hidden rounded-xl border border-slate-200 bg-white px-3 py-3 shadow-sm">
        <div className="overflow-x-auto rounded-lg border border-slate-300">
          <nav className="flex w-max min-w-full" aria-label="Members">
            {members.map((m, i) => {
              const active = m.id === activeId;
              const href = hrefFor(m.id);
              return (
                <a
                  key={m.id}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative inline-flex min-w-[7.25rem] shrink-0 items-center justify-center gap-2 px-5 py-2.5 text-sm transition select-none",
                    i > 0 && "border-l border-slate-300",
                    active
                      ? "z-[1] bg-red-50 font-semibold text-brand shadow-[inset_0_-2px_0_0_var(--color-brand)]"
                      : "bg-slate-100 font-medium text-slate-500 hover:bg-white hover:text-slate-800",
                  )}
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                    e.preventDefault();
                    if (m.id === currentId && pendingId == null) return;
                    setPendingId(m.id);
                    startTransition(() => router.push(href, { scroll: false }));
                  }}
                >
                  <Avatar name={m.name} avatar={m.avatar} size={20} alt="" />
                  {m.name}
                </a>
              );
            })}
          </nav>
        </div>
        {admin ? (
          <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-3">
            <p
              className={cn("inline-flex items-center gap-2 text-sm text-slate-500", !switching && "invisible")}
              aria-live="polite"
              aria-busy={switching}
            >
              <span className="size-4 animate-spin rounded-full border-2 border-slate-200 border-t-brand" aria-hidden />
              Loading {members.find((m) => m.id === activeId)?.name ?? "member"}&apos;s plan…
            </p>
            <WorkMonthFilter />
          </div>
        ) : null}
      </div>
      <div
        className={cn("transition-opacity duration-150", switching && "pointer-events-none opacity-80")}
        aria-busy={switching}
      >
        {children}
      </div>
    </div>
  );
}
