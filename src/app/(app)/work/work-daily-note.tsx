"use client";

import { useState, type FormEvent } from "react";
import { useToast } from "@/components/toast";
import { NewMark } from "@/components/new-mark";
import { saveDailyNote } from "./actions";

export function DailyOtherNote({
  date,
  memberId,
  note,
  canEdit,
  fresh = false,
}: {
  date: string;
  memberId: number | null;
  note: string;
  canEdit: boolean;
  fresh?: boolean;
}) {
  const toast = useToast();
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    const result = await saveDailyNote(new FormData(event.currentTarget));
    setPending(false);
    if (result?.error) toast.error(result.error);
    else toast.success(result?.ok ?? "Saved.");
  }

  return (
    <div className={`relative flex min-h-[7.5rem] flex-col gap-1.5 overflow-hidden px-2 py-2 ${canEdit ? "bg-white" : "bg-slate-50/80"}`}>
      {fresh ? <NewMark size="sm" /> : null}
      <p className="text-[10px] font-semibold tracking-wide text-slate-400 uppercase">Other</p>
      {canEdit && memberId != null ? (
        <form onSubmit={(event) => void onSubmit(event)} className="flex flex-1 flex-col gap-1.5">
          <input type="hidden" name="date" value={date} />
          <input type="hidden" name="memberId" value={memberId} />
          <textarea
            name="note"
            rows={3}
            defaultValue={note}
            placeholder="Write other notes for this day"
            className="input min-h-[4.5rem] flex-1 resize-y px-2 py-1.5 text-xs"
          />
          <button type="submit" className="btn btn-secondary btn-xs self-start" disabled={pending}>
            {pending ? "Saving…" : "Save"}
          </button>
        </form>
      ) : (
        <p className="whitespace-pre-wrap text-xs text-slate-600">{note.trim() ? note : "—"}</p>
      )}
    </div>
  );
}
