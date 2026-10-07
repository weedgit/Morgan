"use client";

import { useEffect, useRef, useState } from "react";
import { markAlertRead, markAllAlertsRead } from "@/app/(app)/alert-actions";

export type AlertListItem = {
  id: number;
  kind: string;
  title: string;
  body: string;
  href: string;
  readAt: string | null;
  createdAt: string;
};

export function AlertBell({ initial }: { initial: AlertListItem[] }) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState(initial);
  const rootRef = useRef<HTMLDivElement>(null);
  const unread = items.filter((item) => !item.readAt).length;

  useEffect(() => {
    setItems(initial);
  }, [initial]);

  useEffect(() => {
    if (!open) return;
    function onPointer(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onPointer);
    return () => document.removeEventListener("mousedown", onPointer);
  }, [open]);

  async function openItem(item: AlertListItem) {
    setItems((current) => current.map((row) => (row.id === item.id ? { ...row, readAt: row.readAt ?? new Date().toISOString() } : row)));
    await markAlertRead(item.id);
    window.location.assign(item.href);
  }

  async function readAll() {
    setItems((current) => current.map((row) => ({ ...row, readAt: row.readAt ?? new Date().toISOString() })));
    await markAllAlertsRead();
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        className="relative flex size-9 items-center justify-center rounded-full text-neutral-700 hover:bg-neutral-100"
        aria-label={unread > 0 ? `${unread} unread alerts` : "Alerts"}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <BellIcon />
        {unread > 0 ? (
          <span className="absolute -top-0.5 -right-0.5 flex min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-semibold leading-4 text-white">
            {unread > 9 ? "9+" : unread}
          </span>
        ) : null}
      </button>
      {open ? (
        <div className="absolute right-0 z-40 mt-2 w-80 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg">
          <div className="flex items-center justify-between border-b border-slate-100 px-3 py-2">
            <p className="text-sm font-semibold text-slate-900">Alerts</p>
            {unread > 0 ? (
              <button type="button" className="text-xs font-medium text-brand hover:underline" onClick={() => void readAll()}>
                Mark all read
              </button>
            ) : null}
          </div>
          {items.length === 0 ? (
            <p className="px-3 py-6 text-center text-xs text-slate-500">No alerts yet.</p>
          ) : (
            <ul className="max-h-96 overflow-y-auto">
              {items.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    className={`block w-full px-3 py-2.5 text-left hover:bg-slate-50 ${item.readAt ? "" : "bg-brand/[0.05]"}`}
                    onClick={() => void openItem(item)}
                  >
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="truncate text-xs font-semibold text-slate-900">{item.title}</span>
                      <time className="shrink-0 text-[10px] text-slate-400">
                        {new Date(item.createdAt).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}
                      </time>
                    </span>
                    {item.body ? <span className="mt-0.5 line-clamp-2 block text-xs text-slate-600">{item.body}</span> : null}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}

function BellIcon() {
  return (
    <svg className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 9a6 6 0 1 1 12 0c0 7 3 7 3 7H3s3 0 3-7" />
      <path strokeLinecap="round" d="M10 19a2 2 0 0 0 4 0" />
    </svg>
  );
}
