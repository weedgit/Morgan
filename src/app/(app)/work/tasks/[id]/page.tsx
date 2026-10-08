import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { canMemberPlanPeriod, memberCanReviseCreated, periodLabel } from "@/lib/dates";
import { prisma } from "@/lib/db";
import { canSeeTask, getActiveMembers, workPageHref } from "@/lib/work";
import { displayTaskProgress } from "@/lib/task-progress";
import { ActionForm, ConfirmButton } from "@/components/forms";
import {
  Card,
  PageHeader,
  ProgressBar,
  StatusBadge,
  VisibilityBadge,
} from "@/components/ui";
import { deleteTask, updateTask } from "../../actions";
import { TaskFields } from "../../task-fields";

export default async function TaskPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const visible = await canSeeTask(user, Number(id));
  if (!visible) notFound();

  const admin = user.role === "ADMIN";
  const task = await prisma.task.findUniqueOrThrow({
    where: { id: visible.id },
    include: {
      assignee: { select: { id: true, name: true, avatar: true } },
    },
  });
  const ownsPlan = task.assigneeId === user.id || task.createdById === user.id;
  const createdWeek = task.createdById === user.id || (task.createdById == null && task.assigneeId === user.id);
  const weekContentOpen = task.periodType === "WEEK" && createdWeek && memberCanReviseCreated(task.createdAt);
  const monthOpen = task.periodType === "MONTH" && canMemberPlanPeriod(task.periodType, task.periodKey);
  const canEditPlan = admin || (task.periodType === "WEEK" ? createdWeek : ownsPlan && task.periodType === "MONTH");
  const canDeletePlan = admin || (ownsPlan && (weekContentOpen || monthOpen));
  const contentLocked = !admin && !weekContentOpen;
  const backDate = task.periodType === "MONTH" ? `${task.periodKey}-01` : task.periodKey;
  const backUrl = workPageHref({ date: backDate });

  return (
    <>
      <PageHeader
        title={task.title}
        description={
          <span className="flex flex-wrap items-center gap-2">
            {task.periodType === "MONTH" ? "Month" : "Week"}: {periodLabel(task.periodType, task.periodKey)}
            <VisibilityBadge visibility={task.visibility} />
            <StatusBadge status={task.status} />
          </span>
        }
        actions={<Link href={backUrl} className="btn btn-secondary">Back to Work</Link>}
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {canEditPlan ? (
            <Card title={admin ? "Edit To Do" : "Edit my week plan"}>
              <ActionForm action={updateTask.bind(null, task.id)} className="space-y-4">
                <TaskFields
                  key={task.status}
                  members={await getActiveMembers()}
                  memberMode={!admin}
                  lockPeriod={!admin && task.periodType === "WEEK" ? "WEEK" : undefined}
                  compactModal={!admin && (task.periodType === "WEEK" || task.periodType === "MONTH")}
                  contentLocked={contentLocked}
                  values={{
                    periodType: task.periodType,
                    periodDate: task.periodType === "MONTH" ? `${task.periodKey}-01` : task.periodKey,
                    title: task.title,
                    description: task.description,
                    report: task.report,
                    visibility: task.visibility,
                    amount: task.amount,
                    assigneeId: task.assigneeId,
                    status: task.status,
                    progress: task.progress,
                  }}
                />
                {!admin && weekContentOpen ? (
                  <p className="text-sm text-slate-500">You can change this To Do for 30 hours after you create it.</p>
                ) : null}
                {!admin && contentLocked ? (
                  <p className="text-sm text-slate-500">Title and description stay as entered. You can update status, progress, and the report.</p>
                ) : null}
                <div className="pt-2">
                  <button type="submit" className="btn btn-primary">Save changes</button>
                </div>
              </ActionForm>
            </Card>
          ) : (
            <Card title="Details">
              <dl className="grid gap-4 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-slate-500">Assigned member</dt>
                  <dd className="mt-1 font-medium">{task.assignee?.name ?? "Everyone"}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Progress</dt>
                  <dd className="mt-1"><ProgressBar value={displayTaskProgress(task.status, task.progress)} /></dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-slate-500">Description</dt>
                  <dd className="mt-1 whitespace-pre-wrap">{task.description || "—"}</dd>
                </div>
              </dl>
            </Card>
          )}
        </div>

        <div className="space-y-6">
          {canDeletePlan && (
            <Card title="Delete To Do">
              <p className="mb-3 text-sm text-slate-500">Linked daily To Dos are kept.</p>
              <ActionForm action={deleteTask.bind(null, task.id)}>
                <ConfirmButton message="Delete this To Do?" className="btn btn-danger">Delete To Do</ConfirmButton>
              </ActionForm>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
