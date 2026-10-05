"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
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

export function WorkMemberTabBar({
  tabs,
  activeMemberId,
}: {
  tabs: WorkMemberTab[];
  activeMemberId: number;
}) {
  const router = useRouter();
  const [pendingId, setPendingId] = useState<number | null>(null);

  useEffect(() => {
    setPendingId(null);
  }, [activeMemberId]);

  const highlightedId = pendingId ?? activeMemberId;

  return (
    <div className="overflow-x-auto rounded-lg border border-slate-300">
      <div className="flex w-max min-w-full" role="tablist" aria-label="Members">
        {tabs.map((tab, i) => {
          const active = tab.id === highlightedId;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              className={cn(
                "relative inline-flex min-w-[7.25rem] shrink-0 touch-manipulation items-center justify-center gap-2 px-5 py-2.5 text-sm transition select-none",
                i > 0 && "border-l border-slate-300",
                active
                  ? "z-[1] bg-red-50 font-semibold text-brand shadow-[inset_0_-2px_0_0_var(--color-brand)]"
                  : "bg-slate-100 font-medium text-slate-500 hover:bg-white hover:text-slate-800",
              )}
              onClick={() => {
                if (tab.id === activeMemberId) return;
                setPendingId(tab.id);
                router.push(tab.href, { scroll: false });
              }}
            >
              {tabLabel(tab.name, tab.avatar)}
            </button>
          );
        })}
      </div>
    </div>
  );
}
