"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { setDailyDayProgress } from "./actions";

export function DailyDayPercentInline({
  date,
  memberId,
  value,
  canEdit,
  plain = false,
}: {
  date: string;
  memberId: number;
  value: number;
  canEdit: boolean;
  plain?: boolean;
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
    fd.set("date", date);
    fd.set("memberId", String(memberId));
    fd.set("progress", String(n));
    const result = await setDailyDayProgress(fd);
    if (result && "error" in result) {
      setDraft(String(value));
      return;
    }
    router.refresh();
  }

  if (!canEdit) {
    return <span className="tabular-nums text-slate-700">{value}%</span>;
  }

  return (
    <span className="inline-flex items-center gap-0.5">
      <input
        type="number"
        min={0}
        max={100}
        step={1}
        className={
          plain
            ? "w-7 border-0! bg-transparent! p-0! text-center text-[10px] font-semibold tabular-nums shadow-none! outline-none"
            : "input w-[2.75rem] py-0 text-center text-[10px] tabular-nums leading-tight"
        }
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => void commit(draft)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            (e.target as HTMLInputElement).blur();
          }
        }}
        aria-label={`Day total percent for ${date}`}
      />
      <span>%</span>
    </span>
  );
}
