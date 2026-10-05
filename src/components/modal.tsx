"use client";

import { useEffect, useId, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

function cn(...classes: (string | false | null | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  wide,
  variant = "default",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: ReactNode;
  children: ReactNode;
  wide?: boolean;
  variant?: "default" | "settings";
}) {
  const titleId = useId();
  const [mounted, setMounted] = useState(false);
  const settings = variant === "settings";

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open || !mounted) return null;

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-start justify-center overflow-y-auto p-4 sm:items-center">
      <button
        type="button"
        className="fixed inset-0 bg-black/50"
        aria-label="Close dialog"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={cn(
          "relative z-10 w-full shadow-2xl",
          settings
            ? "max-w-4xl rounded-2xl border border-slate-200 bg-slate-50"
            : cn("border border-neutral-200 bg-white", wide ? "max-w-3xl" : "max-w-lg"),
        )}
      >
        <div
          className={cn(
            "flex items-start justify-between gap-4",
            settings ? "px-6 pt-6 pb-4" : "border-b border-neutral-200 px-5 py-4",
          )}
        >
          <div>
            <h2 id={titleId} className={settings ? "text-2xl font-bold tracking-tight text-slate-900" : "text-lg font-semibold text-slate-900"}>
              {title}
            </h2>
            {description && <div className="mt-1 text-sm text-slate-500">{description}</div>}
          </div>
          <button
            type="button"
            className={cn(
              "flex size-11 shrink-0 items-center justify-center rounded-md text-3xl font-light leading-none text-slate-400 transition",
              settings ? "hover:bg-white hover:text-slate-700" : "hover:bg-neutral-100 hover:text-slate-700",
            )}
            onClick={onClose}
            aria-label="Close"
          >
            ×
          </button>
        </div>
        <div className={settings ? "max-h-[min(85vh,900px)] overflow-y-auto px-6 pb-6" : "max-h-[min(75vh,720px)] overflow-y-auto px-5 py-4"}>
          {children}
        </div>
      </div>
    </div>,
    document.body,
  );
}
