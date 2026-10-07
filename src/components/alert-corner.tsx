"use client";

import { useEffect, useRef, useState } from "react";
import { markAlertRead } from "@/app/(app)/alert-actions";
import type { AlertListItem } from "@/components/alert-bell";

const GREET_MS = 6000;
const LEAVE_MS = 2000;

export function AlertCorner({
  initial,
  greet,
  reveal = 0,
}: {
  initial: AlertListItem[];
  greet: boolean;
  reveal?: number;
}) {
  const unread = initial.filter((item) => !item.readAt);
  const newest = unread[0];
  const count = unread.length;
  const [expanded, setExpanded] = useState(greet && count > 0);
  const holdRef = useRef(greet && count > 0);
  const insideRef = useRef(false);
  const pinnedRef = useRef(false);
  const closeTimer = useRef<number | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  function clearCloseTimer() {
    if (closeTimer.current == null) return;
    window.clearTimeout(closeTimer.current);
    closeTimer.current = null;
  }

  useEffect(() => {
    if (!greet) return;
    document.cookie = "morgan-alert-greet=; Max-Age=0; path=/";
  }, [greet]);

  useEffect(() => () => clearCloseTimer(), []);

  useEffect(() => {
    if (!holdRef.current) return;
    const timer = window.setTimeout(() => {
      holdRef.current = false;
      if (!insideRef.current && !pinnedRef.current) setExpanded(false);
    }, GREET_MS);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!reveal) return;
    clearCloseTimer();
    holdRef.current = true;
    setExpanded(true);
    const timer = window.setTimeout(() => {
      holdRef.current = false;
      if (!insideRef.current && !pinnedRef.current) setExpanded(false);
    }, GREET_MS);
    return () => window.clearTimeout(timer);
  }, [reveal]);

  useEffect(() => {
    if (!expanded) return;
    function onPointer(event: MouseEvent) {
      if (!pinnedRef.current) return;
      if (rootRef.current?.contains(event.target as Node)) return;
      pinnedRef.current = false;
      insideRef.current = false;
      if (!holdRef.current) setExpanded(false);
    }
    document.addEventListener("mousedown", onPointer);
    return () => document.removeEventListener("mousedown", onPointer);
  }, [expanded]);

  if (!newest) return null;

  function show() {
    insideRef.current = true;
    clearCloseTimer();
    setExpanded(true);
  }

  function hide() {
    insideRef.current = false;
    if (holdRef.current || pinnedRef.current) return;
    clearCloseTimer();
    closeTimer.current = window.setTimeout(() => {
      closeTimer.current = null;
      if (!insideRef.current && !holdRef.current && !pinnedRef.current) setExpanded(false);
    }, LEAVE_MS);
  }

  function pinOpen() {
    pinnedRef.current = true;
    setExpanded(true);
  }

  async function review() {
    await markAlertRead(newest.id);
    window.location.assign(newest.href);
  }

  const label = count === 1 ? "1 new alert" : `${count} new alerts`;

  return (
    <div
      ref={rootRef}
      className="fixed right-4 bottom-4 z-40 max-w-[calc(100vw-2rem)]"
      onMouseEnter={show}
      onMouseLeave={hide}
      onFocus={show}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node)) hide();
      }}
    >
      <div
        className={
          expanded
            ? "flex items-center gap-3 rounded-full border border-rose-200 bg-white py-1.5 pr-1.5 pl-1.5 shadow-[0_8px_24px_rgba(208,18,26,0.14)]"
            : "flex size-14 items-center justify-center"
        }
      >
        <button
          type="button"
          className="relative flex size-12 shrink-0 items-center justify-center rounded-full border-2 border-rose-300 bg-rose-50 text-brand shadow-[0_6px_16px_rgba(208,18,26,0.12)]"
          aria-label={expanded ? label : `${label}. Show details`}
          aria-expanded={expanded}
          onClick={() => {
            if (!expanded) pinOpen();
          }}
        >
          <BellIcon />
          <span className="absolute -top-1 -right-1 flex min-w-5 items-center justify-center rounded-full bg-brand px-1 text-[11px] font-semibold leading-5 text-white">
            {count > 9 ? "9+" : count}
          </span>
        </button>
        {expanded ? (
          <>
            <div className="min-w-0 max-w-56 pr-1">
              <p className="text-[10px] font-semibold tracking-wide text-brand uppercase">{label}</p>
              <p className="truncate text-sm font-medium text-slate-900">{newest.title}</p>
            </div>
            <button
              type="button"
              className="shrink-0 rounded-full bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-red-800"
              onClick={() => void review()}
            >
              Review
            </button>
          </>
        ) : null}
      </div>
    </div>
  );
}

function BellIcon() {
  return (
    <svg className="size-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 9a6 6 0 1 1 12 0c0 7 3 7 3 7H3s3 0 3-7" />
      <path strokeLinecap="round" d="M10 19a2 2 0 0 0 4 0" />
    </svg>
  );
}
