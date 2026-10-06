import Link from "next/link";
import type { ReactNode } from "react";
import { fileUrl } from "@/lib/constants";

export function cn(...classes: (string | false | null | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

export function TableIndexHeader() {
  return <th className="w-14">#</th>;
}

export function TableIndexCell({ n }: { n: number }) {
  return <td className="tabular-nums text-slate-400">{n}</td>;
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title?: string;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        {title && <h1 className="text-2xl font-semibold text-slate-900">{title}</h1>}
        {description && (
          <div className={cn(!title && "mt-0", title && "mt-1", "text-sm text-slate-500")}>{description}</div>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Card({
  title,
  actions,
  children,
  className,
  bodyClassName,
}: {
  title?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section className={cn("flex flex-col border border-neutral-200 bg-white", className)}>
      {(title || actions) && (
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-neutral-200 px-5 py-3.5">
          {title && <h2 className="min-w-0 flex-1 text-sm font-semibold text-slate-800">{title}</h2>}
          {actions && <div className="flex items-center gap-2">{actions}</div>}
        </div>
      )}
      <div
        className={cn(
          "min-h-0",
          bodyClassName?.includes("flex-1") ? "flex flex-1 flex-col" : "",
          bodyClassName?.includes("overflow") ? "" : "overflow-x-auto",
          bodyClassName ?? "p-5",
        )}
      >
        {children}
      </div>
    </section>
  );
}

export function StatCard({
  label,
  value,
  hint,
  tone = "indigo",
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  tone?: "indigo" | "emerald" | "amber" | "rose" | "slate";
}) {
  const dots = {
    indigo: "bg-brand",
    emerald: "bg-emerald-600",
    amber: "bg-amber-500",
    rose: "bg-rose-600",
    slate: "bg-neutral-500",
  };
  return (
    <div className="border border-neutral-200 bg-white p-5">
      <div className="flex items-center gap-2">
        <span className={cn("h-2 w-2 rounded-full", dots[tone])} />
        <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">{label}</p>
      </div>
      <p className="mt-2 text-2xl font-semibold text-brand">{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

const BADGE_TONES: Record<string, string> = {
  slate: "bg-slate-100 text-slate-700 ring-slate-200",
  indigo: "bg-red-50 text-brand ring-red-200",
  emerald: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  amber: "bg-amber-50 text-amber-700 ring-amber-200",
  rose: "bg-rose-50 text-rose-700 ring-rose-200",
  sky: "bg-sky-50 text-sky-700 ring-sky-200",
  violet: "bg-violet-50 text-violet-700 ring-violet-200",
};

export function Badge({ children, tone = "slate" }: { children: ReactNode; tone?: keyof typeof BADGE_TONES | string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset",
        BADGE_TONES[tone] ?? BADGE_TONES.slate,
      )}
    >
      {children}
    </span>
  );
}

const STATUS_TONE: Record<string, string> = {
  TODO: "slate",
  IN_PROCESS: "sky",
  COMPLETE: "emerald",
  FAIL: "rose",
};
const STATUS_LABEL: Record<string, string> = {
  TODO: "To Do",
  IN_PROCESS: "In Process",
  COMPLETE: "Complete",
  FAIL: "Fail",
};

export function StatusBadge({ status, progress }: { status: string; progress?: number }) {
  return (
    <Badge tone={STATUS_TONE[status]}>
      {STATUS_LABEL[status] ?? status}
      {status === "IN_PROCESS" && progress !== undefined ? ` · ${progress}%` : ""}
    </Badge>
  );
}

/** Rubber stamp on a plan card. Success is a check. Fail is an X. Other statuses show nothing. */
export function PlanResultStamp({ status, compact = false }: { status: string; compact?: boolean }) {
  if (status !== "COMPLETE" && status !== "FAIL") return null;
  const fail = status === "FAIL";
  return (
    <span
      aria-hidden
      className="pointer-events-none absolute inset-0 -z-10 flex items-center justify-end pr-2"
    >
      <svg
        viewBox="0 0 64 64"
        className={cn(compact ? "size-11" : "size-16", "-rotate-12", fail ? "text-rose-600/55" : "text-emerald-600/55")}
        fill="none"
      >
        {fail ? (
          <>
            <path d="M12 12 L52 52" stroke="currentColor" strokeWidth="8" strokeLinecap="round" />
            <path d="M52 12 L12 52" stroke="currentColor" strokeWidth="8" strokeLinecap="round" />
          </>
        ) : (
          <path d="M12 34 L26 48 L52 16" stroke="currentColor" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
        )}
      </svg>
    </span>
  );
}

const VISIBILITY_LABEL: Record<string, string> = { COMMON: "Common", FUND: "Fund" };
const VISIBILITY_TONE: Record<string, "indigo" | "amber" | "slate"> = { COMMON: "indigo", FUND: "amber" };

export function VisibilityBadge({ visibility }: { visibility: string }) {
  const key = visibility === "SECURITY" ? "COMMON" : visibility;
  const label = VISIBILITY_LABEL[key] ?? "Common";
  const tone = VISIBILITY_TONE[key] ?? "slate";
  return (
    <Badge tone={tone}>
      <span className="sr-only">Type: </span>
      {label}
    </Badge>
  );
}

export function ProgressBar({
  value,
  grow,
  status,
}: {
  value: number;
  grow?: boolean;
  status?: string;
}) {
  const v = Math.max(0, Math.min(100, value));
  const fillClass =
    status === "FAIL"
      ? "bg-rose-500"
      : status === "COMPLETE"
        ? "bg-emerald-500"
        : status === "IN_PROCESS"
          ? "bg-sky-500"
          : status === "TODO"
            ? "bg-slate-400"
            : "bg-brand";
  return (
    <div className={cn("flex min-w-0 items-center gap-2", grow && "flex-1")}>
      <div
        className={cn(
          "h-1.5 overflow-hidden rounded-full bg-slate-200/90",
          grow ? "min-w-0 flex-1" : "w-24",
        )}
      >
        <div className={cn("h-full rounded-full", fillClass)} style={{ width: `${v}%` }} />
      </div>
      <span className="shrink-0 text-xs text-slate-500">{v}%</span>
    </div>
  );
}

export function Field({
  label,
  hint,
  children,
  className,
}: {
  label: string;
  hint?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={cn("block", className)}>
      <span className="mb-1.5 block text-sm font-medium text-slate-700">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
    </label>
  );
}

export function LinkButton({
  href,
  children,
  variant = "primary",
  size,
}: {
  href: string;
  children: ReactNode;
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm";
}) {
  return (
    <Link href={href} className={cn("btn", `btn-${variant}`, size === "sm" && "btn-sm")}>
      {children}
    </Link>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <div className="py-10 text-center text-sm text-slate-500">{children}</div>;
}

export function Avatar({ name, avatar, size = 32, alt }: { name: string; avatar?: string | null; size?: number; alt?: string }) {
  if (avatar) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={fileUrl(avatar)}
        alt={alt ?? name}
        width={size}
        height={size}
        className="shrink-0 rounded-full object-cover ring-1 ring-slate-200"
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full bg-neutral-200 font-semibold text-neutral-800"
      style={{ width: size, height: size, fontSize: size * 0.4 }}
    >
      {name.slice(0, 1).toUpperCase()}
    </span>
  );
}

export function Tabs({
  items,
  center,
  actions,
  variant = "underline",
}: {
  items: { href: string; label: ReactNode; active: boolean }[];
  center?: ReactNode;
  actions?: ReactNode;
  variant?: "underline" | "boxed";
}) {
  if (variant === "boxed" && !center) {
    return (
      <div className="flex min-w-0 flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <div className="min-w-0 flex-1 overflow-x-auto rounded-lg border border-slate-300">
          <div className="flex w-max min-w-full">
            {items.map((t, i) => (
              <Link
                key={`${i}-${t.href}`}
                href={t.href}
                aria-current={t.active ? "page" : undefined}
                className={cn(
                  "relative inline-flex min-w-[7.25rem] shrink-0 items-center justify-center gap-2 px-5 py-2 text-sm transition",
                  i > 0 && "border-l border-slate-300",
                  t.active
                    ? "z-[1] bg-red-50 font-semibold text-brand shadow-[inset_0_-2px_0_0_var(--color-brand)]"
                    : "bg-slate-100 font-medium text-slate-500 hover:bg-white hover:text-slate-800",
                )}
              >
                {t.label}
              </Link>
            ))}
          </div>
        </div>
        {actions ? (
          <div className="flex min-w-0 shrink-0 flex-nowrap items-center justify-end gap-2 sm:max-w-[min(100%,20rem)]">
            {actions}
          </div>
        ) : null}
      </div>
    );
  }

  if (center) {
    return (
      <div className="mb-2 grid grid-cols-1 items-end gap-3 border-b border-slate-200 sm:grid-cols-[auto_1fr_auto]">
        <div className="flex gap-1">
          {items.map((t) => (
            <Link
              key={t.href}
              href={t.href}
              className={cn(
                "-mb-px inline-flex items-center gap-2 border-b-2 px-4 py-2 text-sm font-medium transition",
                t.active
                  ? "border-brand text-brand"
                  : "border-transparent text-neutral-500 hover:border-neutral-300 hover:text-neutral-800",
              )}
            >
              {t.label}
            </Link>
          ))}
        </div>
        <div className="mb-1 flex min-w-0 flex-nowrap items-center justify-center gap-2 overflow-x-auto pb-1">{center}</div>
        {actions ? (
          <div className="mb-1 flex flex-wrap items-center justify-end gap-2 pb-1 sm:justify-end">{actions}</div>
        ) : (
          <div className="hidden sm:block" aria-hidden />
        )}
      </div>
    );
  }

  return (
    <div className="flex min-w-0 items-end justify-between gap-2 overflow-x-auto overflow-y-hidden border-b border-slate-200 bg-slate-100">
      <div className="flex shrink-0 gap-1">
        {items.map((t) => (
          <Link
            key={t.href}
            href={t.href}
            className={cn(
              "-mb-px inline-flex shrink-0 items-center gap-2 border-b-2 px-3 py-2 text-sm font-medium transition sm:px-4",
              t.active
                ? "border-brand text-brand"
                : "border-transparent text-neutral-500 hover:border-neutral-300 hover:text-neutral-800",
            )}
          >
            {t.label}
          </Link>
        ))}
      </div>
      {actions && (
        <div className="mb-px flex min-w-0 shrink flex-nowrap items-center justify-end gap-2 py-1">{actions}</div>
      )}
    </div>
  );
}

export function Alert({ tone = "error", children }: { tone?: "error" | "success" | "info"; children: ReactNode }) {
  const tones = {
    error: "border-rose-200 bg-rose-50 text-rose-700",
    success: "border-emerald-200 bg-emerald-50 text-emerald-700",
    info: "border-sky-200 bg-sky-50 text-sky-700",
  };
  return <div className={cn("rounded-md border px-3 py-2 text-sm", tones[tone])}>{children}</div>;
}
