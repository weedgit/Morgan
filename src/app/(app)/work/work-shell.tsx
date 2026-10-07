"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { Avatar, cn } from "@/components/ui";
import { WorkMonthFilter } from "./work-month-filter";

type Member = { id: number; name: string; avatar: string | null };

function urlMemberId(members: Member[], raw: string | null): number | null {
  const n = Number(raw || "");
  if (Number.isFinite(n) && members.some((m) => m.id === n)) return n;
  return members[0]?.id ?? null;
}

/**
 * Lives in the Work layout so the member tabs stay mounted on a full load.
 * These are plain links. Next's client navigation fetches the plan and then
 * never commits it in production, which leaves "Loading…" up indefinitely.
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
  const searchParams = useSearchParams();

  if (pathname !== "/work") return <>{children}</>;

  const activeId = urlMemberId(members, searchParams.get("member"));
  const activeMember = members.find((m) => m.id === activeId) ?? null;
  const activeRef = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    activeRef.current?.scrollIntoView({ inline: "center", block: "nearest" });
  }, [activeId]);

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
              return (
                <a
                  key={m.id}
                  ref={active ? activeRef : undefined}
                  href={hrefFor(m.id)}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative inline-flex min-w-[7.25rem] shrink-0 items-center justify-center gap-2 px-5 py-2.5 text-sm transition select-none",
                    i > 0 && "border-l border-slate-300",
                    active
                      ? "z-[1] bg-red-50 font-semibold text-brand shadow-[inset_0_-2px_0_0_var(--color-brand)]"
                      : "bg-slate-100 font-medium text-slate-500 hover:bg-white hover:text-slate-800",
                  )}
                >
                  <Avatar name={m.name} avatar={m.avatar} size={20} alt="" />
                  {m.name}
                </a>
              );
            })}
          </nav>
        </div>
        {admin && activeMember ? (
          <p className="text-sm font-semibold text-slate-900">{activeMember.name}&apos;s plans</p>
        ) : null}
        {admin ? (
          <div className="flex justify-end border-t border-slate-100 pt-3">
            <WorkMonthFilter />
          </div>
        ) : null}
      </div>
      {children}
    </div>
  );
}
