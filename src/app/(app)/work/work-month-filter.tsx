"use client";

import { useSearchParams } from "next/navigation";
import { AutoSubmitMonth } from "@/components/forms";
import { monthKeyOf, todayStr } from "@/lib/dates";

export function WorkMonthFilter() {
  const searchParams = useSearchParams();
  const month = searchParams.get("month") || monthKeyOf(searchParams.get("date") || todayStr());
  const member = searchParams.get("member") ?? "";
  const w = searchParams.get("w") ?? "";

  return (
    <form method="get" action="/work" className="flex items-center gap-2">
      <label className="flex items-center gap-2 text-sm text-slate-600">
        <span className="font-medium text-slate-700">Month</span>
        <AutoSubmitMonth key={month} name="month" defaultValue={month} className="input w-auto min-w-[9.5rem] py-1.5 text-sm" />
      </label>
      {member ? <input type="hidden" name="member" value={member} /> : null}
      {w ? <input type="hidden" name="w" value={w} /> : null}
    </form>
  );
}
