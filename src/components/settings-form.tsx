"use client";

import { useState } from "react";

export function SectionHeading({ icon, title, text }: { icon: "user" | "lock"; title: string; text: string }) {
  return (
    <div className="flex items-start gap-3">
      <span
        className={
          icon === "user"
            ? "flex size-9 shrink-0 items-center justify-center rounded-full bg-sky-100 text-sky-700"
            : "flex size-9 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700"
        }
      >
        {icon === "user" ? <UserIcon /> : <LockIcon />}
      </span>
      <div>
        <h3 className="text-base font-semibold text-slate-900">{title}</h3>
        <p className="text-sm text-slate-500">{text}</p>
      </div>
    </div>
  );
}

export function SecretField({
  name,
  label,
  placeholder,
  autoComplete,
  hint,
}: {
  name: string;
  label: string;
  placeholder: string;
  autoComplete: string;
  hint?: string;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <label className="grid items-start gap-1.5 sm:grid-cols-[11rem_1fr] sm:items-center sm:gap-4">
      <span className="text-sm font-medium text-slate-700">{label}</span>
      <span>
        <span className="relative block">
          <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-slate-400">
            <LockIcon />
          </span>
          <input
            name={name}
            type={visible ? "text" : "password"}
            className="input bg-white pr-10! pl-10!"
            placeholder={placeholder}
            autoComplete={autoComplete}
            required
          />
          <button
            type="button"
            className="absolute inset-y-0 right-2 flex items-center text-slate-400 hover:text-slate-700"
            onClick={() => setVisible((current) => !current)}
            aria-label={visible ? "Hide password" : "Show password"}
          >
            {visible ? <EyeOffIcon /> : <EyeIcon />}
          </button>
        </span>
        {hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
      </span>
    </label>
  );
}

export function UserIcon() {
  return (
    <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 7.5a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.5 20.1a7.5 7.5 0 0 1 15 0" />
    </svg>
  );
}

export function LockIcon() {
  return (
    <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path strokeLinecap="round" d="M8 11V8a4 4 0 0 1 8 0v3" />
    </svg>
  );
}

export function CameraIcon() {
  return (
    <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 8.5h3l1.5-2h7L17 8.5h3v10H4v-10Z" />
      <circle cx="12" cy="13.5" r="2.6" />
    </svg>
  );
}

export function CalendarIcon() {
  return (
    <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <rect x="4" y="5" width="16" height="15" rx="2" />
      <path strokeLinecap="round" d="M8 3.5v3M16 3.5v3M4 10h16" />
    </svg>
  );
}

function EyeIcon() {
  return (
    <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.5 12S6 6.5 12 6.5 21.5 12 21.5 12 18 17.5 12 17.5 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="2.5" />
    </svg>
  );
}

function EyeOffIcon() {
  return (
    <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 5.5 19.5 19M9.5 9.8A3 3 0 0 0 14.2 14.5M7.2 7.6C4.8 9 3 12 3 12s3.2 5.5 9 5.5c1.6 0 3-.4 4.2-1M10.2 6.7A9.4 9.4 0 0 1 12 6.5C17.8 6.5 21 12 21 12a16 16 0 0 1-2.2 2.8" />
    </svg>
  );
}
