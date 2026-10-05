"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Avatar, cn } from "@/components/ui";

export type WorkMemberTab = {
  id: number;
  href: string;
  name: string;
  avatar: string | null;
};

function tabLabel(name: string, avatar: string | null) {
  return (
    <span className="pointer-events-none inline-flex items-center gap-1.5">
      <span aria-hidden="true" className="inline-flex">
        <Avatar name={name} avatar={avatar} size={20} alt="" />
      </span>
      {name}
    </span>
  );
}

function activeMemberId(tabs: WorkMemberTab[], memberParam: string | null): number | null {
  if (tabs.length === 0) return null;
  const n = Number(memberParam || "");
  if (Number.isFinite(n) && tabs.some((t) => t.id === n)) return n;
  return tabs[0]?.id ?? null;
}

export function WorkMemberTabBar({ tabs }: { tabs: WorkMemberTab[] }) {
  const searchParams = useSearchParams();
  const urlActiveId = activeMemberId(tabs, searchParams.get("member"));
  const [pendingId, setPendingId] = useState<number | null>(null);
  const activeId = pendingId ?? urlActiveId;

  useEffect(() => {
    if (pendingId != null && pendingId === urlActiveId) setPendingId(null);
  }, [pendingId, urlActiveId]);

  return (
    <div className="overflow-x-auto rounded-lg border border-slate-300">
      <div className="flex w-max min-w-full" role="tablist" aria-label="Members">
        {tabs.map((tab, i) => {
          const active = tab.id === activeId;
          return (
            <Link
              key={tab.id}
              href={tab.href}
              scroll={false}
              role="tab"
              aria-selected={active}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative inline-flex min-w-[7.25rem] shrink-0 touch-manipulation items-center justify-center gap-2 px-5 py-2.5 text-sm transition select-none",
                i > 0 && "border-l border-slate-300",
                active
                  ? "z-[1] bg-red-50 font-semibold text-brand shadow-[inset_0_-2px_0_0_var(--color-brand)]"
                  : "bg-slate-100 font-medium text-slate-500 hover:bg-white hover:text-slate-800",
              )}
              onClick={() => {
                if (tab.id !== urlActiveId) setPendingId(tab.id);
              }}
            >
              {tabLabel(tab.name, tab.avatar)}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
