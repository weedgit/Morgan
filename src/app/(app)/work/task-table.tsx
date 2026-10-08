"use client";

import Link from "next/link";
import { useState } from "react";
import { canMemberPlanPeriod, memberCanReviseCreated, periodLabel } from "@/lib/dates";
import { displayTaskProgress } from "@/lib/task-progress";
import { NewMark } from "@/components/new-mark";
import { cn, EmptyState, PlanResultStamp, ProgressBar, StatusBadge, VisibilityBadge } from "@/components/ui";
import { EditPlanModal } from "./work-edit-plan-modal";

export type TaskTableRow = {
  id: number;
  title: string;
  description: string | null;
  report: string;
  visibility: string;
  amount?: number | null;
  status: string;
  progress: number;
  periodType: string;
  periodKey: string;
  assignee: { name: string; avatar: string | null } | null;
  createdBy: { name: string; avatar: string | null } | null;
  assigneeId: number | null;
  createdById: number | null;
  createdAt: string;
  fresh?: boolean;
};

export type PlanEditContext = {
  admin: boolean;
  userId: number;
  members: { id: number; name: string }[];
  memberName: string;
  serverToday: string;
  serverNow: string;
};

function ownsPlanTask(task: TaskTableRow, userId: number) {
  return task.assigneeId === userId || task.createdById === userId;
}

function memberCreatedWeekTask(task: TaskTableRow, userId: number) {
  return task.createdById === userId || (task.createdById == null && task.assigneeId === userId);
}

export function canEditPlanTask(task: TaskTableRow, ctx: PlanEditContext): boolean {
  if (ctx.admin) return true;
  if (task.periodType === "WEEK") return memberCreatedWeekTask(task, ctx.userId);
  return task.periodType === "MONTH" && ownsPlanTask(task, ctx.userId);
}

export function canDeletePlanTask(task: TaskTableRow, ctx: PlanEditContext): boolean {
  if (ctx.admin) return true;
  if (task.periodType === "WEEK") {
    return memberCreatedWeekTask(task, ctx.userId) && memberCanReviseCreated(task.createdAt, ctx.serverNow);
  }
  if (task.periodType !== "MONTH" || !ownsPlanTask(task, ctx.userId)) return false;
  return canMemberPlanPeriod("MONTH", task.periodKey, ctx.serverToday);
}

const PLAN_GRID_CLASS = "grid w-full grid-cols-3 items-stretch gap-3 bg-slate-200/70 px-3 py-3";

const STATUS_LEFT_BORDER: Record<string, string> = {
  TODO: "border-l-rose-500",
  IN_PROCESS: "border-l-sky-500",
  COMPLETE: "border-l-emerald-500",
  FAIL: "border-l-rose-600",
};

function taskCardSurface(status: string, compact: boolean) {
  return cn(
    compact
      ? "relative isolate flex h-full min-h-0 flex-col overflow-hidden rounded-lg border border-l-4 border-slate-200 bg-white p-3 shadow-sm transition hover:shadow-md"
      : "relative isolate flex h-full min-h-0 flex-col overflow-hidden rounded-xl border border-l-4 border-slate-200 bg-white p-4 shadow-sm transition hover:shadow-md",
    STATUS_LEFT_BORDER[status] ?? STATUS_LEFT_BORDER.TODO,
  );
}

const STATUS_ARIA: Record<string, string> = {
  TODO: "To Do",
  IN_PROCESS: "In Process",
  COMPLETE: "Complete",
  FAIL: "Fail",
};

function TaskCard({
  task,
  showPeriod,
  compact,
  editContext,
}: {
  task: TaskTableRow;
  showPeriod?: boolean;
  compact?: boolean;
  editContext?: PlanEditContext;
}) {
  const [editOpen, setEditOpen] = useState(false);
  const canEdit = editContext ? canEditPlanTask(task, editContext) : false;
  const canDelete = editContext ? canDeletePlanTask(task, editContext) : false;
  return (
    <>
    <article
      className={cn(taskCardSurface(task.status, !!compact), canEdit && "cursor-pointer")}
      aria-label={`${STATUS_ARIA[task.status] ?? task.status}`}
      title={canEdit ? "Double-click to edit" : undefined}
      onDoubleClick={() => {
        if (canEdit) setEditOpen(true);
      }}
    >
      <PlanResultStamp status={task.status} compact={!!compact} />
      {task.fresh ? <NewMark size={compact ? "sm" : "md"} /> : null}
      <div>
        {canEdit ? (
          <p className="line-clamp-2 text-sm font-semibold leading-snug text-slate-900" title={task.title}>
            {task.title}
          </p>
        ) : (
          <Link
            href={`/work/tasks/${task.id}`}
            className="line-clamp-2 text-sm font-semibold leading-snug text-slate-900 hover:text-brand"
            title={task.title}
          >
            {task.title}
          </Link>
        )}
        <div className="mt-1.5">
          <StatusBadge status={task.status} />
        </div>
      </div>
      {showPeriod && (
        <p className="mt-1 truncate text-xs text-slate-500">{periodLabel(task.periodType, task.periodKey)}</p>
      )}
      <div className={compact ? "mt-1.5" : "mt-2"}>
        <div className="min-w-0">
          <p className="mb-1 text-[10px] font-semibold tracking-wide text-slate-400 uppercase">Description</p>
          <p
            className={
              compact
                ? "line-clamp-3 text-xs leading-[1.125rem] text-slate-500"
                : "line-clamp-3 text-sm leading-5 text-slate-500"
            }
            title={task.description ?? undefined}
          >
            {task.description?.trim() ? task.description : "—"}
          </p>
        </div>
        <div className={compact ? "my-1.5 border-t border-slate-200" : "my-2 border-t border-slate-200"} aria-hidden />
        <div className="min-w-0">
          <p className="mb-1 text-[10px] font-semibold tracking-wide text-slate-400 uppercase">Report</p>
          <p
            className={
              compact
                ? "line-clamp-3 text-xs leading-[1.125rem] whitespace-pre-wrap text-slate-600"
                : "line-clamp-3 text-sm leading-5 whitespace-pre-wrap text-slate-600"
            }
          >
            {task.report?.trim() ? task.report : "—"}
          </p>
        </div>
      </div>
      <div
        className={
          compact
            ? "mt-auto flex min-w-0 items-center gap-2 border-t border-slate-200 pt-2.5"
            : "mt-auto flex min-w-0 items-center gap-2 border-t border-slate-200 pt-3"
        }
      >
        <KindMark visibility={task.visibility} />
        <VisibilityBadge visibility={task.visibility} />
        <ProgressBar value={displayTaskProgress(task.status, task.progress)} grow status={task.status} />
      </div>
    </article>
    {canEdit && editContext && (
      <EditPlanModal
        task={task}
        open={editOpen}
        onClose={() => setEditOpen(false)}
        admin={editContext.admin}
        members={editContext.members}
        memberName={editContext.memberName}
        serverToday={editContext.serverToday}
        serverNow={editContext.serverNow}
        canDelete={canDelete}
      />
    )}
    </>
  );
}

export function TaskTable({
  tasks,
  showPeriod = false,
  planLayout = false,
  editContext,
}: {
  tasks: TaskTableRow[];
  showPeriod?: boolean;
  /** Three-column grid used by the month and week plan panels. */
  planLayout?: boolean;
  editContext?: PlanEditContext;
}) {
  const gridClass = planLayout ? PLAN_GRID_CLASS : "grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 xl:grid-cols-3";

  if (tasks.length === 0) {
    if (planLayout) {
      return (
        <div className={`${gridClass} min-h-[12rem] place-items-center`}>
          <div className="col-span-3">
            <EmptyState>No To Dos for this period.</EmptyState>
          </div>
        </div>
      );
    }
    return <EmptyState>No To Dos for this period.</EmptyState>;
  }

  return (
    <ul className={gridClass}>
      {tasks.map((task) => (
        <li key={task.id} className="h-full min-h-0">
          <TaskCard task={task} showPeriod={showPeriod} compact={planLayout} editContext={editContext} />
        </li>
      ))}
    </ul>
  );
}

function KindMark({ visibility }: { visibility: string }) {
  const fund = visibility === "FUND";
  return (
    <span
      className={cn(
        "flex size-6 shrink-0 items-center justify-center rounded-md",
        fund ? "bg-amber-50 text-amber-600" : "bg-indigo-50 text-indigo-600",
      )}
      title={fund ? "Fund" : "Common"}
    >
      {fund ? <CoinIcon /> : <ClipboardIcon />}
    </span>
  );
}

function CoinIcon() {
  return (
    <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <ellipse cx="12" cy="7" rx="7" ry="3" />
      <path strokeLinecap="round" d="M5 7v4c0 1.7 3.1 3 7 3s7-1.3 7-3V7" />
      <path strokeLinecap="round" d="M5 11v4c0 1.7 3.1 3 7 3s7-1.3 7-3v-4" />
    </svg>
  );
}

function ClipboardIcon() {
  return (
    <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <rect x="6" y="3.5" width="12" height="17" rx="2" />
      <path strokeLinecap="round" d="M9 3.5h6v2.5H9zM9 11h6M9 15h4" />
    </svg>
  );
}
