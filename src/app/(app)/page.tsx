import Link from "next/link";
import { isAdmin, requireUser, type CurrentUser } from "@/lib/auth";
import { formatHours } from "@/lib/constants";
import { monthKeyOf, monthLabel, todayStr, weekKeyOf } from "@/lib/dates";
import { freshTargets } from "@/lib/alerts";
import { prisma } from "@/lib/db";
import { visibleTaskWhere } from "@/lib/work";
import { DashboardMembersDailyPlan } from "@/components/dashboard-daily-plan";
import {
  DashboardComments,
  DashboardMemberRequests,
  DashboardRecentVideos,
  type DashboardFeedItem,
  type DashboardRequestItem,
  type DashboardVideo,
} from "@/components/dashboard-columns";
import { NewMark } from "@/components/new-mark";
import { Avatar, Card, EmptyState, StatusBadge, VisibilityBadge, cn } from "@/components/ui";

/** Fixed-height column so the feed scrolls inside while the compose box stays visible. */
const sidePanel = "flex h-[32rem] min-h-0 min-w-0 flex-col xl:sticky xl:top-28 xl:h-[calc(100dvh-8rem)]";

export default async function DashboardPage() {
  const user = await requireUser();
  const today = todayStr();
  const mk = monthKeyOf(today);
  const wk = weekKeyOf(today);

  const commentSelect = {
    id: true,
    userId: true,
    body: true,
    createdAt: true,
    user: { select: { name: true, avatar: true } },
    mentions: { select: { user: { select: { id: true, name: true } } } },
  } as const;

  const requestSelect = {
    id: true,
    body: true,
    adminReply: true,
    adminReplyAt: true,
    createdAt: true,
    updatedAt: true,
    user: { select: { name: true, avatar: true } },
  } as const;

  const adminUser = isAdmin(user);

  const [birthdays, recentVideos, memberRequests, memberComments, mentionMembers, fresh] = await Promise.all([
    prisma.user.findMany({
      where: { active: true, birthday: { contains: `-${mk.slice(5)}-` } },
      select: { id: true, name: true, avatar: true, birthday: true },
    }),
    prisma.experience.findMany({
      where: { videoPath: { not: null } },
      include: { kind: true, user: { select: { name: true, avatar: true } } },
      orderBy: { createdAt: "desc" },
      take: 12,
    }),
    isAdmin(user)
      ? prisma.memberRequest.findMany({
          where: { user: { role: "MEMBER", active: true } },
          orderBy: { updatedAt: "desc" },
          select: requestSelect,
        })
      : prisma.memberRequest.findMany({
          where: { userId: user.id },
          orderBy: { createdAt: "desc" },
          select: requestSelect,
        }),
    prisma.memberComment.findMany({ orderBy: { createdAt: "desc" }, take: 50, select: commentSelect }),
    prisma.user.findMany({
      where: { active: true, id: { not: user.id } },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    freshTargets(user.id),
  ]);

  const videos: DashboardVideo[] = recentVideos.map((v) => ({
    id: v.id,
    title: v.title,
    videoPath: v.videoPath!,
    createdAt: v.createdAt,
    kind: v.kind,
    user: v.user,
    fresh: fresh.has(`video:${v.id}`),
  }));
  const admin = adminUser;
  const requests: DashboardRequestItem[] = memberRequests;
  const comments: DashboardFeedItem[] = memberComments;
  const main = (
    <>
      {admin && (
        <div className="mb-6">
          <DashboardMembersDailyPlan today={today} />
        </div>
      )}

      {user.role !== "ADMIN" && (
        <div className="mb-6">
          <MemberOverview user={user} today={today} wk={wk} mk={mk} fresh={fresh} />
        </div>
      )}

      {birthdays.length > 0 && (
        <Card title={`🎂 Birthdays in ${monthLabel(mk).split(" ")[0]}`}>
          <div className="flex flex-wrap gap-4">
            {birthdays
              .sort((a, b) => (a.birthday ?? "").slice(8).localeCompare((b.birthday ?? "").slice(8)))
              .map((b) => (
                <div key={b.id} className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2">
                  <Avatar name={b.name} avatar={b.avatar} size={28} />
                  <div>
                    <p className="text-sm font-medium">{b.name}</p>
                    <p className="text-xs text-slate-500">{monthLabel(mk).split(" ")[0]} {Number(b.birthday?.slice(8))}</p>
                  </div>
                </div>
              ))}
          </div>
        </Card>
      )}
    </>
  );

  return (
    <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-[minmax(0,13rem)_minmax(0,1fr)_minmax(0,16rem)_minmax(0,16rem)]">
      <div className="order-2 min-w-0 xl:order-1">
        <DashboardRecentVideos videos={videos} />
      </div>
      <div className="order-1 min-w-0 md:col-span-2 xl:order-2 xl:col-span-1">{main}</div>
      <div className={cn(sidePanel, "order-3")}>
        <DashboardMemberRequests requests={requests} admin={admin} fresh={fresh} />
      </div>
      <div className={cn(sidePanel, "order-4")}>
        <DashboardComments comments={comments} viewerId={user.id} members={mentionMembers} fresh={fresh} admin={admin} />
      </div>
    </div>
  );
}

async function MemberOverview({
  user,
  today,
  wk,
  mk,
  fresh,
}: {
  user: CurrentUser;
  today: string;
  wk: string;
  mk: string;
  fresh: Set<string>;
}) {
  const [myDaily, tasks, myExamMarks] = await Promise.all([
    prisma.dailyTask.findMany({ where: { userId: user.id, date: today }, orderBy: { createdAt: "asc" } }),
    prisma.task.findMany({
      where: {
        AND: [
          visibleTaskWhere(user),
          { OR: [{ periodType: "WEEK", periodKey: wk }, { periodType: "MONTH", periodKey: mk }] },
        ],
      },
      include: { assignee: { select: { name: true } } },
      orderBy: [{ periodType: "desc" }, { status: "asc" }],
    }),
    prisma.examAssignment.findMany({
      where: { userId: user.id, score: { not: null } },
      include: { exam: { select: { date: true } } },
      orderBy: { exam: { date: "desc" } },
      take: 5,
    }),
  ]);

  return (
    <>
      {myExamMarks.length > 0 && (
        <Card className="mb-6" title="Recent exam marks" bodyClassName="p-0">
          <table className="table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Mark</th>
              </tr>
            </thead>
            <tbody>
              {myExamMarks.map((a) => (
                <tr key={a.id}>
                  <td className="text-slate-700">{a.exam.date}</td>
                  <td className="font-medium tabular-nums">{a.score}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="border-t border-slate-100 px-5 py-2 text-right">
            <Link href="/study/exams" className="text-xs text-brand hover:underline">
              All marks
            </Link>
          </div>
        </Card>
      )}

      <div className="grid gap-6 xl:grid-cols-2">
        <Card
          title="My daily To Dos today"
          bodyClassName="p-0"
          actions={<Link href={`/work/daily/new?date=${today}`} className="btn btn-primary btn-sm">+ Add</Link>}
        >
          {myDaily.length === 0 ? (
            <EmptyState>Nothing yet. Add what you plan to do today.</EmptyState>
          ) : (
            <ul className="divide-y divide-slate-100">
              {myDaily.map((d) => (
                <li key={d.id} className="relative overflow-hidden">
                  {fresh.has(`daily:${d.id}`) ? <NewMark size="sm" /> : null}
                  <Link href={`/work/daily/${d.id}`} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-slate-50">
                    <span className="text-sm font-medium">{d.title}</span>
                    <span className="flex items-center gap-3">
                      <span className="text-xs text-slate-500">{formatHours(d.spentHours)}</span>
                      <StatusBadge status={d.status} progress={d.progress} />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card
          title="This week & month To Dos"
          bodyClassName="p-0"
          actions={<Link href="/work" className="text-xs text-brand hover:underline">Open Work</Link>}
        >
          {tasks.length === 0 ? (
            <EmptyState>No To Dos for this week or month.</EmptyState>
          ) : (
            <ul className="divide-y divide-slate-100">
              {tasks.slice(0, 10).map((t) => (
                <li key={t.id} className="relative overflow-hidden">
                  {fresh.has(`task:${t.id}`) ? <NewMark size="sm" /> : null}
                  <Link href={`/work/tasks/${t.id}`} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-slate-50">
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">{t.title}</span>
                      <span className="text-xs text-slate-500">
                        {t.periodType === "WEEK" ? "Week" : "Month"} · {t.assignee?.name ?? "Everyone"}
                      </span>
                    </span>
                    <span className="flex shrink-0 items-center gap-2">
                      <VisibilityBadge visibility={t.visibility} />
                      <StatusBadge status={t.status} progress={t.progress} />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
