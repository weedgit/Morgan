"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isAdmin, requireAdmin, requireUser } from "@/lib/auth";
import { TASK_STATUSES, VISIBILITIES, oneOf } from "@/lib/constants";
import {
  canMemberPlanPeriod,
  isPastPlanPeriod,
  memberCanReviseCreated,
  isValidDateStr,
  monthKeyOf,
  todayStr,
  weekKeyOf,
} from "@/lib/dates";
import { notifyPlanChange } from "@/lib/alerts";
import { prisma } from "@/lib/db";
import { canSeeTask, workPageHref } from "@/lib/work";
import { resolveTaskProgress } from "@/lib/task-progress";

function revalidateWork() {
  revalidatePath("/work");
  revalidatePath("/work", "layout");
}

function num(v: FormDataEntryValue | null): number {
  const n = parseFloat(String(v ?? ""));
  return isFinite(n) ? n : 0;
}

function progressFromForm(status: string, v: FormDataEntryValue | null) {
  return resolveTaskProgress(status, num(v));
}

async function parseTaskForm(formData: FormData) {
  const periodType = formData.get("periodType") === "WEEK" ? "WEEK" : "MONTH";
  const periodDate = String(formData.get("periodDate") || "");
  const title = String(formData.get("title") || "").trim();
  const description = String(formData.get("description") || "").trim() || null;
  const visibilityRaw = String(formData.get("visibility") || "");
  if (visibilityRaw === "SECURITY") {
    return { error: "That To Do type is no longer supported. Use Common or Fund." } as const;
  }
  const visibility = oneOf(VISIBILITIES, formData.get("visibility"), "COMMON");
  const amountRaw = String(formData.get("amount") ?? "").trim();
  let amount: number | null = null;
  if (visibility === "FUND") {
    const parsedAmount = num(formData.get("amount"));
    if (!amountRaw || parsedAmount <= 0) {
      return { error: "Enter a fund amount greater than 0." } as const;
    }
    amount = parsedAmount;
  }
  const status = oneOf(TASK_STATUSES, formData.get("status"), "TODO");
  const assigneeRaw = Number(formData.get("assigneeId") || 0);

  if (!isValidDateStr(periodDate)) return { error: "Choose a date inside the month or week." } as const;
  if (!title) return { error: "Title is required." } as const;

  let assigneeId: number | null = null;
  if (assigneeRaw) {
    const u = await prisma.user.findUnique({ where: { id: assigneeRaw } });
    if (!u) return { error: "Assigned member not found." } as const;
    assigneeId = u.id;
  }

  const progressResult = progressFromForm(status, formData.get("progress"));
  if ("error" in progressResult) return { error: progressResult.error } as const;

  return {
    data: {
      periodType,
      periodKey: periodType === "MONTH" ? monthKeyOf(periodDate) : weekKeyOf(periodDate),
      title,
      description,
      visibility,
      amount,
      status,
      progress: progressResult.progress,
      assigneeId,
    },
  } as const;
}

const CLOSED_PLAN = "This plan is closed. Only an admin can change it.";

function workUrl(periodType: string, periodKey: string) {
  const date = periodType === "MONTH" ? `${periodKey}-01` : periodKey;
  return workPageHref({ date });
}

export async function createTask(formData: FormData) {
  const me = await requireUser();
  const parsed = await parseTaskForm(formData);
  if ("error" in parsed) return { error: parsed.error };

  if (parsed.data.periodType === "MONTH" && !isAdmin(me)) {
    return { error: "Only admins can create month plans." };
  }
  if (!isAdmin(me) && !canMemberPlanPeriod(parsed.data.periodType, parsed.data.periodKey)) {
    return { error: "You cannot add a To Do for a past week." };
  }

  const task = await prisma.task.create({
    data:
      parsed.data.periodType === "WEEK" && !isAdmin(me)
        ? {
            ...parsed.data,
            visibility: "COMMON",
            amount: null,
            assigneeId: me.id,
            createdById: me.id,
          }
        : { ...parsed.data, createdById: me.id },
  });

  revalidateWork();
  const redirectTo = workUrl(task.periodType, task.periodKey);
  await notifyPlanChange(me, {
    memberId: task.assigneeId,
    title: `${me.name} added a ${task.periodType === "MONTH" ? "month" : "week"} To Do`,
    body: task.title,
    href: workPageHref({ date: task.periodType === "MONTH" ? `${task.periodKey}-01` : task.periodKey, memberId: task.assigneeId }),
    target: `task:${task.id}`,
  });
  if (formData.get("modal") === "1") {
    return { ok: "To Do created." };
  }
  return { ok: "To Do created.", redirectTo };
}

export async function updateTask(taskId: number, formData: FormData) {
  const me = await requireUser();
  const old = await prisma.task.findUnique({ where: { id: taskId } });
  if (!old) return { error: "To Do not found." };

  const parsed = await parseTaskForm(formData);
  if ("error" in parsed) return { error: parsed.error };

  const ownsPlan = old.assigneeId === me.id || old.createdById === me.id;
  if (!isAdmin(me)) {
    if (old.periodType !== "WEEK" && old.periodType !== "MONTH") {
      return { error: "You can only change your own plans." };
    }
    if (!ownsPlan) return { error: "You can only change your own plans." };
    if (old.periodType === "WEEK") {
      const createdByMember = old.createdById === me.id || (old.createdById == null && old.assigneeId === me.id);
      if (!createdByMember) return { error: "You can only change To Dos you created." };
      const contentOpen = memberCanReviseCreated(old.createdAt);
      const contentChanged =
        contentOpen &&
        (old.title !== parsed.data.title || (old.description ?? "") !== (parsed.data.description ?? ""));
      await prisma.task.update({
        where: { id: taskId },
        data: contentOpen
          ? {
              title: parsed.data.title,
              description: parsed.data.description,
              status: parsed.data.status,
              progress: parsed.data.progress,
            }
          : { status: parsed.data.status, progress: parsed.data.progress },
      });
      if (contentChanged) {
        await notifyPlanChange(me, {
          memberId: old.assigneeId ?? me.id,
          title: `${me.name} changed a week To Do`,
          body: parsed.data.title,
          href: workPageHref({ date: old.periodKey, memberId: old.assigneeId ?? me.id }),
          target: `task:${taskId}`,
        });
      }
      revalidatePath("/work");
      revalidatePath(`/work/tasks/${taskId}`);
      return { ok: contentOpen ? "To Do saved." : "Progress saved." };
    }
    await prisma.task.update({
      where: { id: taskId },
      data: { status: parsed.data.status, progress: parsed.data.progress },
    });
    revalidatePath("/work");
    revalidatePath(`/work/tasks/${taskId}`);
    return { ok: "Progress saved." };
  }

  const contentChanged =
    old.title !== parsed.data.title || (old.description ?? "") !== (parsed.data.description ?? "");
  await prisma.task.update({
    where: { id: taskId },
    data: { ...parsed.data, createdById: old.createdById ?? me.id },
  });
  if (contentChanged) {
    const date = old.periodType === "MONTH" ? `${old.periodKey}-01` : old.periodKey;
    await notifyPlanChange(me, {
      memberId: parsed.data.assigneeId,
      title: `${me.name} changed a ${old.periodType === "MONTH" ? "month" : "week"} To Do`,
      body: parsed.data.title,
      href: workPageHref({ date, memberId: parsed.data.assigneeId }),
      target: `task:${taskId}`,
    });
  }

  revalidatePath("/work");
  revalidatePath(`/work/tasks/${taskId}`);
  return { ok: "To Do saved." };
}

export async function deleteTask(taskId: number, formData?: FormData) {
  const me = await requireUser();
  const task = await prisma.task.findUnique({ where: { id: taskId } });
  if (!task) return { error: "To Do not found." };
  if (task.periodType !== "WEEK" && task.periodType !== "MONTH") {
    return { error: "This plan cannot be deleted." };
  }

  if (!isAdmin(me)) {
    const ownsPlan = task.assigneeId === me.id || task.createdById === me.id;
    if (!ownsPlan) return { error: "You can only delete your own plans." };
    if (task.periodType === "WEEK") {
      const createdByMember = task.createdById === me.id || (task.createdById == null && task.assigneeId === me.id);
      if (!createdByMember) return { error: "You can only delete To Dos you created." };
      if (!memberCanReviseCreated(task.createdAt)) {
        return { error: "This To Do can only be deleted within 30 hours of creating it." };
      }
    } else if (!canMemberPlanPeriod("MONTH", task.periodKey)) {
      return { error: "This plan is closed. Only an admin can delete it." };
    }
  }

  await prisma.task.delete({ where: { id: taskId } });
  const date = task.periodType === "MONTH" ? `${task.periodKey}-01` : task.periodKey;
  await notifyPlanChange(me, {
    memberId: task.assigneeId,
    title: `${me.name} deleted a ${task.periodType === "MONTH" ? "month" : "week"} To Do`,
    body: task.title,
    href: workPageHref({ date, memberId: task.assigneeId }),
    target: `task:${task.id}`,
  });
  revalidatePath("/work");
  if (formData?.get("modal") === "1") return { ok: "To Do deleted." };
  return { ok: "To Do deleted.", redirectTo: workUrl(task.periodType, task.periodKey) };
}

export async function updateMyTaskStatus(taskId: number, formData: FormData) {
  const me = await requireUser();
  const task = await prisma.task.findUnique({ where: { id: taskId } });
  if (
    !task ||
    task.periodType !== "WEEK" ||
    (task.createdById !== me.id && !(task.createdById == null && task.assigneeId === me.id))
  ) {
    return { error: "You can only update a week To Do you created." };
  }

  const status = oneOf(TASK_STATUSES, formData.get("status"), "TODO");

  const progressResult = progressFromForm(status, formData.get("progress"));
  if ("error" in progressResult) return { error: progressResult.error };

  await prisma.task.update({
    where: { id: taskId },
    data: { status, progress: progressResult.progress },
  });
  revalidatePath("/work");
  revalidatePath(`/work/tasks/${taskId}`);
  return { ok: "Status updated." };
}

function clipReport(raw: FormDataEntryValue | null) {
  return String(raw || "").trim().slice(0, 2000);
}

export async function saveTaskReport(formData: FormData) {
  const me = await requireUser();
  const id = Number(formData.get("id") || 0);
  if (!id) return { error: "Plan not found." };
  const task = await prisma.task.findUnique({ where: { id } });
  if (!task) return { error: "Plan not found." };
  const owns = task.assigneeId === me.id || task.createdById === me.id;
  if (!isAdmin(me)) {
    if (task.periodType === "WEEK") {
      const created = task.createdById === me.id || (task.createdById == null && task.assigneeId === me.id);
      if (!created) return { error: "You can only write a report on your own plans." };
    } else if (!owns) {
      return { error: "You can only write a report on your own plans." };
    }
  }
  await prisma.task.update({ where: { id }, data: { report: clipReport(formData.get("report")) } });
  revalidatePath("/work");
  return { ok: "Report saved." };
}

export async function saveDailyReport(formData: FormData) {
  const me = await requireUser();
  const id = Number(formData.get("id") || 0);
  const daily = id ? await prisma.dailyTask.findUnique({ where: { id } }) : null;
  if (!daily || !canManageDailyTask(me, daily.userId)) {
    return { error: "You can only write a report on daily To Dos you manage." };
  }
  await prisma.dailyTask.update({ where: { id }, data: { report: clipReport(formData.get("report")) } });
  revalidatePath("/work");
  return { ok: "Report saved." };
}

function canManageDailyTask(me: Awaited<ReturnType<typeof requireUser>>, ownerUserId: number) {
  return ownerUserId === me.id || isAdmin(me);
}

async function resolveDailyOwnerId(formData: FormData) {
  const me = await requireUser();
  const memberId = Number(formData.get("memberId") || 0) || me.id;
  if (memberId !== me.id && !isAdmin(me)) {
    return { error: "You can only manage daily To Dos for yourself." } as const;
  }
  const member = await prisma.user.findUnique({ where: { id: memberId } });
  if (!member?.active) return { error: "Member not found." } as const;
  return { userId: memberId } as const;
}

async function parseDailyForm(formData: FormData, userId: number) {
  const date = String(formData.get("date") || "");
  const title = String(formData.get("title") || "").trim();
  const status = oneOf(TASK_STATUSES, formData.get("status"), "TODO");
  if (!isValidDateStr(date)) return { error: "Choose a valid date." } as const;
  if (!title) return { error: "Title is required." } as const;

  let taskId: number | null = null;

  const progressResult = progressFromForm(status, formData.get("progress"));
  if ("error" in progressResult) return { error: progressResult.error } as const;

  return {
    data: {
      userId,
      date,
      title,
      description: String(formData.get("description") || "").trim() || null,
      status,
      progress: progressResult.progress,
      spentHours: Math.max(0, num(formData.get("spentHours"))),
      taskId,
    },
  } as const;
}

async function lastPriorDailyTasks(userId: number, beforeDate: string) {
  const anchor = await prisma.dailyTask.findFirst({
    where: { userId, date: { lt: beforeDate } },
    orderBy: { date: "desc" },
    select: { date: true },
  });
  if (!anchor) return { sourceDate: null as string | null, tasks: [] as { title: string; description: string | null }[] };
  const tasks = await prisma.dailyTask.findMany({
    where: { userId, date: anchor.date },
    orderBy: { createdAt: "asc" },
    select: { title: true, description: true },
  });
  return { sourceDate: anchor.date, tasks };
}

/** Explicit copy only — adds To Dos from the most recent earlier day that had a plan. */
export async function copyDailyTodosFromLastPlanDay(formData: FormData) {
  const targetDate = String(formData.get("date") || "");
  if (!isValidDateStr(targetDate)) return { error: "Choose a valid date." } as const;

  const owner = await resolveDailyOwnerId(formData);
  if ("error" in owner) return { error: owner.error } as const;

  const me = await requireUser();
  if (!isAdmin(me) && isPastPlanPeriod("DAY", targetDate)) {
    return { error: "You cannot add daily To Dos for a past day." } as const;
  }

  const { sourceDate, tasks } = await lastPriorDailyTasks(owner.userId, targetDate);
  if (!sourceDate || tasks.length === 0) {
    return { error: "There is no earlier daily plan to copy." } as const;
  }

  const existing = await prisma.dailyTask.findMany({
    where: { userId: owner.userId, date: targetDate },
    select: { title: true },
  });
  const existingTitles = new Set(existing.map((t) => t.title.trim().toLowerCase()));

  const toCreate = tasks.filter((t) => !existingTitles.has(t.title.trim().toLowerCase()));
  if (toCreate.length === 0) {
    return { ok: "Every To Do from that day is already on this date." } as const;
  }

  const created = await prisma.$transaction(
    toCreate.map((t) =>
      prisma.dailyTask.create({
        data: {
          userId: owner.userId,
          date: targetDate,
          title: t.title,
          description: t.description,
          status: "TODO",
          progress: 0,
          spentHours: 0,
          taskId: null,
        },
        select: { id: true, title: true },
      }),
    ),
  );

  revalidateWork();
  for (const row of created) {
    await notifyPlanChange(me, {
      memberId: owner.userId,
      title: `${me.name} added a daily To Do`,
      body: row.title,
      href: workPageHref({ date: targetDate, memberId: owner.userId }),
      target: `daily:${row.id}`,
    });
  }
  const memberParam = isAdmin(me) && owner.userId !== me.id ? owner.userId : undefined;
  if (formData.get("modal") === "1") {
    return { ok: `Copied ${toCreate.length} To Do(s) from ${sourceDate}.` } as const;
  }
  return {
    ok: `Copied ${toCreate.length} To Do(s) from ${sourceDate}.`,
    redirectTo: workPageHref({ date: targetDate, memberId: memberParam }),
  } as const;
}

export async function createDaily(formData: FormData) {
  const owner = await resolveDailyOwnerId(formData);
  if ("error" in owner) return { error: owner.error };
  const parsed = await parseDailyForm(formData, owner.userId);
  if ("error" in parsed) return { error: parsed.error };
  const me = await requireUser();
  if (!isAdmin(me) && isPastPlanPeriod("DAY", parsed.data.date)) {
    return { error: "You cannot add a daily To Do for a past day." };
  }
  const created = await prisma.dailyTask.create({ data: parsed.data });
  await notifyPlanChange(me, {
    memberId: parsed.data.userId,
    title: `${me.name} added a daily To Do`,
    body: parsed.data.title,
    href: workPageHref({ date: parsed.data.date, memberId: parsed.data.userId }),
    target: `daily:${created.id}`,
  });
  revalidateWork();
  const memberParam = isAdmin(me) && owner.userId !== me.id ? owner.userId : undefined;
  const redirectTo = workPageHref({ date: parsed.data.date, memberId: memberParam });
  if (formData.get("modal") === "1") {
    return { ok: "Daily To Do created." };
  }
  return { ok: "Daily To Do created.", redirectTo };
}

export async function updateDaily(dailyId: number, formData: FormData) {
  const me = await requireUser();
  const daily = await prisma.dailyTask.findUnique({ where: { id: dailyId } });
  if (!daily || !canManageDailyTask(me, daily.userId)) {
    return { error: "You can only edit daily To Dos you manage." };
  }
  if (!isAdmin(me)) {
    const parsed = await parseDailyForm(formData, daily.userId);
    if ("error" in parsed) return { error: parsed.error };
    const contentOpen = memberCanReviseCreated(daily.createdAt);
    const contentChanged =
      contentOpen &&
      (daily.title !== parsed.data.title || (daily.description ?? "") !== (parsed.data.description ?? ""));
    await prisma.dailyTask.update({
      where: { id: dailyId },
      data: contentOpen
        ? { ...parsed.data, userId: daily.userId, date: daily.date }
        : {
            status: parsed.data.status,
            progress: parsed.data.progress,
            spentHours: parsed.data.spentHours,
          },
    });
    if (contentChanged) {
      await notifyPlanChange(me, {
        memberId: daily.userId,
        title: `${me.name} changed a daily To Do`,
        body: parsed.data.title,
        href: workPageHref({ date: daily.date, memberId: daily.userId }),
        target: `daily:${daily.id}`,
      });
    }
    revalidatePath("/work");
    revalidatePath(`/work/daily/${dailyId}`);
    if (formData.get("modal") === "1") return { ok: "Daily plan saved." };
    redirect(workPageHref({ date: daily.date }));
  }

  const parsed = await parseDailyForm(formData, daily.userId);
  if ("error" in parsed) return { error: parsed.error };
  const contentChanged =
    daily.title !== parsed.data.title ||
    (daily.description ?? "") !== (parsed.data.description ?? "") ||
    daily.date !== parsed.data.date;
  await prisma.dailyTask.update({ where: { id: dailyId }, data: parsed.data });
  if (contentChanged) {
    await notifyPlanChange(me, {
      memberId: daily.userId,
      title: `${me.name} changed a daily To Do`,
      body: parsed.data.title,
      href: workPageHref({ date: parsed.data.date, memberId: daily.userId }),
      target: `daily:${daily.id}`,
    });
  }
  revalidatePath("/work");
  revalidatePath(`/work/daily/${dailyId}`);
  const memberParam = isAdmin(me) && daily.userId !== me.id ? daily.userId : undefined;
  if (formData.get("modal") === "1") {
    return { ok: "Daily plan saved." };
  }
  redirect(workPageHref({ date: parsed.data.date, memberId: memberParam }));
}

export async function deleteDaily(dailyId: number, formData?: FormData) {
  const me = await requireUser();
  const daily = await prisma.dailyTask.findUnique({ where: { id: dailyId } });
  if (!daily || !canManageDailyTask(me, daily.userId)) {
    return { error: "You can only delete daily To Dos you manage." };
  }
  if (!isAdmin(me) && !memberCanReviseCreated(daily.createdAt)) {
    return { error: "This To Do can only be deleted within 30 hours of creating it." };
  }
  await prisma.dailyTask.delete({ where: { id: dailyId } });
  await notifyPlanChange(me, {
    memberId: daily.userId,
    title: `${me.name} deleted a daily To Do`,
    body: daily.title,
    href: workPageHref({ date: daily.date, memberId: daily.userId }),
    target: `daily:${daily.id}`,
  });
  const remaining = await prisma.dailyTask.count({
    where: { userId: daily.userId, date: daily.date },
  });
  if (remaining === 0) {
    await prisma.dailyWorkLog.deleteMany({
      where: { userId: daily.userId, date: daily.date },
    });
  } else {
    const tasks = await prisma.dailyTask.findMany({
      where: { userId: daily.userId, date: daily.date },
      select: { spentHours: true },
    });
    const totalHours = tasks.reduce((s, t) => s + t.spentHours, 0);
    await prisma.dailyWorkLog.updateMany({
      where: { userId: daily.userId, date: daily.date },
      data: { totalHours },
    });
  }
  revalidatePath("/work");
  if (formData?.get("modal") === "1") return { ok: "Daily To Do deleted." };
  const memberParam = isAdmin(me) && daily.userId !== me.id ? daily.userId : undefined;
  return { ok: "Daily To Do deleted.", redirectTo: workPageHref({ date: daily.date, memberId: memberParam }) };
}

export async function saveWorkLog(formData: FormData) {
  const me = await requireUser();
  const date = String(formData.get("date") || "");
  if (!isValidDateStr(date)) return { error: "Invalid date." };
  if (date !== todayStr()) return { error: CLOSED_PLAN };
  const totalHours = Math.max(0, Math.min(24, num(formData.get("totalHours"))));
  const progress = Math.max(0, Math.min(100, Math.round(num(formData.get("progress")))));
  await prisma.dailyWorkLog.upsert({
    where: { userId_date: { userId: me.id, date } },
    create: { userId: me.id, date, totalHours, progress },
    update: { totalHours, progress },
  });
  revalidatePath("/work");
  return { ok: "Total working time saved." };
}

export async function setDailyDayProgress(formData: FormData) {
  const me = await requireUser();
  const date = String(formData.get("date") || "");
  const memberId = Number(formData.get("memberId") || 0) || me.id;
  const progress = Math.round(num(formData.get("progress")));

  if (!isValidDateStr(date)) return { error: "Invalid date." };
  if (progress < 0 || progress > 100) return { error: "Enter a percent from 0 to 100." };
  if (memberId !== me.id && !isAdmin(me)) {
    return { error: "You can only update progress for your own daily plans." };
  }
  if (!isAdmin(me) && date !== todayStr()) return { error: CLOSED_PLAN };

  const member = await prisma.user.findUnique({ where: { id: memberId } });
  if (!member?.active) return { error: "Member not found." };

  const existing = await prisma.dailyWorkLog.findUnique({
    where: { userId_date: { userId: memberId, date } },
  });

  const tasks = await prisma.dailyTask.findMany({
    where: { userId: memberId, date },
    select: { spentHours: true },
  });
  const totalHours = existing?.totalHours ?? tasks.reduce((s, t) => s + t.spentHours, 0);

  await prisma.dailyWorkLog.upsert({
    where: { userId_date: { userId: memberId, date } },
    create: { userId: memberId, date, progress, totalHours },
    update: { progress },
  });

  revalidatePath("/work");
  return { ok: true };
}

export async function saveDailyNote(formData: FormData) {
  const me = await requireUser();
  const date = String(formData.get("date") || "");
  const memberId = Number(formData.get("memberId") || 0) || me.id;
  const note = String(formData.get("note") || "").trim().slice(0, 4000);

  if (!isValidDateStr(date)) return { error: "Invalid date." };
  if (memberId !== me.id && !isAdmin(me)) {
    return { error: "You can only write notes on your own daily plan." };
  }

  const member = await prisma.user.findUnique({ where: { id: memberId } });
  if (!member?.active) return { error: "Member not found." };

  const existing = await prisma.dailyWorkLog.findUnique({
    where: { userId_date: { userId: memberId, date } },
  });
  await prisma.dailyWorkLog.upsert({
    where: { userId_date: { userId: memberId, date } },
    create: { userId: memberId, date, note, totalHours: 0, progress: 0 },
    update: { note },
  });
  if ((existing?.note ?? "") !== note) {
    await notifyPlanChange(me, {
      memberId,
      title: `${me.name} updated a daily note`,
      body: note || date,
      href: workPageHref({ date, memberId }),
      target: `note:${memberId}:${date}`,
    });
  }

  revalidatePath("/work");
  return { ok: "Saved." };
}

const ROLLUP_SCOPES = new Set(["WEEK", "MONTH"]);

export async function setWorkPlanRollup(formData: FormData) {
  const me = await requireUser();
  const scope = String(formData.get("scope") || "");
  const periodKey = String(formData.get("periodKey") || "").trim();
  const memberId = Number(formData.get("memberId") || 0) || me.id;
  const progress = Math.round(num(formData.get("progress")));

  if (!ROLLUP_SCOPES.has(scope)) return { error: "Invalid progress target." };
  if (!periodKey) return { error: "Missing period." };
  if (progress < 0 || progress > 100) return { error: "Enter a percent from 0 to 100." };

  if (memberId !== me.id && !isAdmin(me)) {
    return { error: "You can only update progress for your own plans." };
  }
  if (!isAdmin(me) && !canMemberPlanPeriod(scope === "MONTH" ? "MONTH" : "WEEK", periodKey)) {
    return { error: CLOSED_PLAN };
  }

  const member = await prisma.user.findUnique({ where: { id: memberId } });
  if (!member?.active) return { error: "Member not found." };

  await prisma.workPlanRollup.upsert({
    where: { userId_scope_periodKey: { userId: memberId, scope, periodKey } },
    create: { userId: memberId, scope, periodKey, progress },
    update: { progress },
  });

  revalidatePath("/work");
  return { ok: true };
}
