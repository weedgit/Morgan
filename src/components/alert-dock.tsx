"use client";

import { useEffect, useRef, useState } from "react";
import { loadAlerts } from "@/app/(app)/alert-actions";
import { AlertBell, type AlertListItem } from "@/components/alert-bell";
import { AlertCorner } from "@/components/alert-corner";

const REFRESH_MS = 60_000;

export function AlertDock({ initial, greet }: { initial: AlertListItem[]; greet: boolean }) {
  const [items, setItems] = useState(initial);
  const [reveal, setReveal] = useState(0);
  const knownIds = useRef(new Set(initial.filter((item) => !item.readAt).map((item) => item.id)));

  useEffect(() => {
    setItems(initial);
    knownIds.current = new Set(initial.filter((item) => !item.readAt).map((item) => item.id));
  }, [initial]);

  useEffect(() => {
    let stopped = false;
    let running = false;

    async function refresh() {
      if (running || stopped || document.visibilityState === "hidden") return;
      running = true;
      try {
        const next = await loadAlerts();
        if (stopped) return;
        const unreadIds = next.filter((item) => !item.readAt).map((item) => item.id);
        const hasNew = unreadIds.some((id) => !knownIds.current.has(id));
        knownIds.current = new Set(unreadIds);
        setItems(next);
        if (hasNew) setReveal((value) => value + 1);
      } catch {
        // Keep the list already on screen.
      } finally {
        running = false;
      }
    }

    function onVisible() {
      if (document.visibilityState === "visible") void refresh();
    }

    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);
    const timer = window.setInterval(() => void refresh(), REFRESH_MS);
    return () => {
      stopped = true;
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
      window.clearInterval(timer);
    };
  }, []);

  return (
    <>
      <AlertBell initial={items} />
      <AlertCorner initial={items} greet={greet} reveal={reveal} />
    </>
  );
}
