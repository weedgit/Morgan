"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { canMemberPlanPeriod, memberCanReviseCreated, periodLabel } from "@/lib/dates";
import { displayTaskProgress } from "@/lib/task-progress";
import { cn, EmptyState, PlanResultStamp, ProgressBar, StatusBadge, VisibilityBadge } from "@/components/ui";
import { EditPlanModal } from "./work-edit-plan-modal";

/** Two grid rows × three columns (month / week plan panels). */
export const TASK_TABLE_PAGE_SIZE = 6;

export type TaskTableRow = {
  id: number;
  title: string;
  description: string | null;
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

const PLAN_GRID_CLASS =
  "grid w-full min-h-[20rem] flex-1 auto-rows-fr grid-cols-3 grid-rows-2 gap-3 bg-slate-200/70 px-3 py-3";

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
      <p
        className={
          compact
            ? "mt-1.5 line-clamp-2 min-h-[2.25rem] text-xs leading-[1.125rem] text-slate-500"
            : "mt-2 line-clamp-2 min-h-[2.5rem] text-sm leading-5 text-slate-500"
        }
        title={task.description ?? undefined}
      >
        {task.description?.trim() ? task.description : "—"}
      </p>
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

function TaskCardSlot({ hidden, compact }: { hidden?: boolean; compact?: boolean }) {
  return (
    <li className={hidden ? "invisible pointer-events-none" : "h-full min-h-0"} aria-hidden={hidden ? true : undefined}>
      <div
        className={
          compact
            ? "flex h-full min-h-0 flex-col rounded-md border border-neutral-200 bg-white p-2.5 shadow-sm"
            : "flex h-full min-h-0 flex-col rounded-lg border border-neutral-200 bg-white p-4 shadow-sm"
        }
      >
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1 truncate font-medium leading-snug">&nbsp;</div>
          <div className="flex shrink-0 flex-col items-end gap-1">
            <div className="h-5 w-14 rounded-full bg-slate-100" aria-hidden />
          </div>
        </div>
        <div className={compact ? "my-1.5 border-b border-neutral-100" : "my-2 border-b border-neutral-100"} aria-hidden />
        <p className={compact ? "mt-1 min-h-[2.25rem] text-xs leading-[1.125rem]" : "mt-2 min-h-[2.5rem] text-sm leading-5"}>
          &nbsp;
        </p>
        <div className={compact ? "mt-auto min-h-[3rem] border-t border-neutral-100 pt-2" : "mt-auto min-h-[3.25rem] border-t border-neutral-100 pt-3"} />
      </div>
    </li>
  );
}

function TaskTablePagination({
  page,
  pages,
  total,
  pageSize,
  onPage,
  reserveFooter,
}: {
  page: number;
  pages: number;
  total: number;
  pageSize: number;
  onPage: (page: number) => void;
  reserveFooter?: boolean;
}) {
  if (pages <= 1 && !reserveFooter) return null;

  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);

  return (
    <div className="flex min-h-[3.25rem] flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-100 px-4 py-3 text-sm text-slate-500">
      <span>{total === 0 ? "0 of 0" : `${from}–${to} of ${total}`}</span>
      {pages > 1 ? (
        <div className="flex items-center gap-1">
          <button
            type="button"
            className="btn btn-secondary btn-sm disabled:pointer-events-none disabled:opacity-40"
            disabled={page <= 1}
            onClick={() => onPage(page - 1)}
          >
            ‹ Prev
          </button>
          <span className="whitespace-nowrap px-2">
            Page {page} / {pages}
          </span>
          <button
            type="button"
            className="btn btn-secondary btn-sm disabled:pointer-events-none disabled:opacity-40"
            disabled={page >= pages}
            onClick={() => onPage(page + 1)}
          >
            Next ›
          </button>
        </div>
      ) : (
        <span className="invisible select-none px-2" aria-hidden>
          Page 1 / 1
        </span>
      )}
    </div>
  );
}

export function TaskTable({
  tasks,
  showPeriod = false,
  pageSize = TASK_TABLE_PAGE_SIZE,
  planLayout = false,
  editContext,
}: {
  tasks: TaskTableRow[];
  showPeriod?: boolean;
  pageSize?: number;
  /** Fixed 3×2 grid and footer height for month / week plan columns. */
  planLayout?: boolean;
  editContext?: PlanEditContext;
}) {
  const [page, setPage] = useState(1);
  const taskKey = useMemo(() => tasks.map((t) => t.id).join(","), [tasks]);
  const pages = Math.max(1, Math.ceil(tasks.length / pageSize));

  useEffect(() => {
    setPage(1);
  }, [taskKey]);

  useEffect(() => {
    if (page > pages) setPage(pages);
  }, [page, pages]);

  const visible = useMemo(
    () => tasks.slice((page - 1) * pageSize, page * pageSize),
    [tasks, page, pageSize],
  );

  const gridClass = planLayout ? PLAN_GRID_CLASS : "grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 xl:grid-cols-3";

  if (tasks.length === 0) {
    if (planLayout) {
      return (
        <div className="flex min-h-0 flex-1 flex-col">
          <div className={`${gridClass} flex-1 place-items-stretch`}>
            <div className="col-span-3 row-span-2 flex items-center justify-center">
              <EmptyState>No To Dos for this period.</EmptyState>
            </div>
          </div>
          <TaskTablePagination
            page={1}
            pages={1}
            total={0}
            pageSize={pageSize}
            onPage={setPage}
            reserveFooter
          />
        </div>
      );
    }
    return <EmptyState>No To Dos for this period.</EmptyState>;
  }

  const slots = planLayout
    ? Array.from({ length: pageSize }, (_, i) => visible[i] ?? null)
    : visible;

  const list = (
    <ul className={gridClass}>
      {planLayout
        ? slots.map((task, i) =>
            task ? (
              <li key={task.id} className="h-full min-h-0">
                <TaskCard task={task} showPeriod={showPeriod} compact editContext={editContext} />
              </li>
            ) : (
              <TaskCardSlot key={`empty-${i}`} hidden compact />
            ),
          )
        : visible.map((t) => (
            <li key={t.id} className="h-full">
              <TaskCard task={t} showPeriod={showPeriod} editContext={editContext} />
            </li>
          ))}
    </ul>
  );

  return (
    <div className={planLayout ? "flex min-h-0 flex-1 flex-col" : undefined}>
      {list}
      <TaskTablePagination
        page={page}
        pages={pages}
        total={tasks.length}
        pageSize={pageSize}
        onPage={setPage}
        reserveFooter={planLayout}
      />
    </div>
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
