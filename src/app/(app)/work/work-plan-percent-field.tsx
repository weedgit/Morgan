"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { setWorkPlanRollup } from "./actions";

export function WorkPlanPercentField({
  label,
  scope,
  periodKey,
  memberId,
  value,
  canEdit,
}: {
  label: string;
  scope: "WEEK" | "MONTH";
  periodKey: string;
  memberId: number;
  value: number;
  canEdit: boolean;
}) {
  const router = useRouter();
  const [draft, setDraft] = useState(String(value));

  useEffect(() => {
    setDraft(String(value));
  }, [value]);

  async function commit(raw: string) {
    const n = Math.round(Number(raw));
    if (!Number.isFinite(n) || n < 0 || n > 100) {
      setDraft(String(value));
      return;
    }
    if (n === value) return;

    const fd = new FormData();
    fd.set("scope", scope);
    fd.set("periodKey", periodKey);
    fd.set("progress", String(n));
    fd.set("memberId", String(memberId));
    const result = await setWorkPlanRollup(fd);
    if (result && "error" in result) {
      setDraft(String(value));
      return;
    }
    router.refresh();
  }

  if (!canEdit) {
    return (
      <span className="text-xs font-medium text-slate-500">
        {label}{" "}
        <span className="tabular-nums text-slate-800">{value}%</span>
      </span>
    );
  }

  return (
    <label className="flex items-center gap-1 text-xs font-medium text-slate-500">
      <span className="whitespace-nowrap">{label}</span>
      <input
        type="number"
        min={0}
        max={100}
        step={1}
        className="input h-7! w-[3.25rem]! px-1! py-0! text-center text-xs! leading-7 tabular-nums"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => void commit(draft)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            (e.target as HTMLInputElement).blur();
          }
        }}
        aria-label={`${label} percent`}
      />
      <span>%</span>
    </label>
  );
}
