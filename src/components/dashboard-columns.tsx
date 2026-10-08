import Link from "next/link";
import { CommentBody } from "@/components/comment-body";
import { NewMark } from "@/components/new-mark";
import { CommentComposer, type MentionMember } from "@/components/comment-composer";
import { ActionForm, ConfirmButton } from "@/components/forms";
import { addDays, todayStr, toDateStr } from "@/lib/dates";
import {
  createMemberComment,
  createMemberRequest,
  deleteMemberComment,
  deleteMemberRequest,
  replyToMemberRequest,
} from "@/app/(app)/dashboard-actions";
import { Avatar, Badge, Card, EmptyState } from "@/components/ui";
import { fileUrl } from "@/lib/constants";

export type DashboardVideo = {
  id: number;
  title: string;
  videoPath: string;
  createdAt: Date;
  kind: { name: string };
  user: { name: string; avatar: string | null };
  fresh?: boolean;
};

export type DashboardFeedItem = {
  id: number;
  userId: number;
  body: string;
  createdAt: Date;
  user: { name: string; avatar: string | null };
  mentions: { user: { id: number; name: string } }[];
};

export type DashboardRequestItem = {
  id: number;
  body: string;
  adminReply: string | null;
  adminReplyAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  user: { name: string; avatar: string | null };
};

const panelCard = "flex h-full min-h-0 flex-col overflow-hidden";
const panelBody = "flex min-h-0 flex-1 flex-col overflow-hidden p-0";
const panelScroll = "min-h-0 flex-1 overflow-y-auto overscroll-contain";

export function DashboardRecentVideos({ videos }: { videos: DashboardVideo[] }) {
  return (
    <Card
      title="Recent videos"
      bodyClassName="p-0"
      className="xl:sticky xl:top-28 xl:max-h-[calc(100vh-8rem)] xl:overflow-y-auto"
      actions={
        <Link href="/study/experience" className="text-xs text-brand hover:underline">
          All
        </Link>
      }
    >
      {videos.length === 0 ? (
        <EmptyState>No videos yet.</EmptyState>
      ) : (
        <ul className="divide-y divide-slate-100">
          {videos.map((v) => (
            <li key={v.id}>
              <Link
                href={`/study/experience?play=${v.id}`}
                className="flex gap-2.5 px-3 py-2.5 hover:bg-slate-50"
              >
                <div className="relative aspect-video w-[4.5rem] shrink-0 overflow-hidden rounded bg-neutral-900">
                  {v.fresh ? <NewMark size="sm" /> : null}
                  <video
                    className="h-full w-full object-cover"
                    src={fileUrl(v.videoPath)}
                    muted
                    playsInline
                    preload="metadata"
                    aria-hidden
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-xs font-medium leading-snug text-slate-900">{v.title}</p>
                  <p className="mt-0.5 truncate text-[10px] text-slate-500">
                    {v.kind.name} · {v.user.name}
                  </p>
                  <p className="text-[10px] text-slate-400">{v.createdAt.toLocaleDateString()}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function commentDayLabel(day: string, today: string) {
  if (day === today) return "Today";
  if (day === addDays(today, -1)) return "Yesterday";
  const [y, m, d] = day.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1).toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

function CommentFeedList({
  items,
  viewerId,
  fresh,
  admin,
}: {
  items: DashboardFeedItem[];
  viewerId: number;
  fresh: Set<string>;
  admin: boolean;
}) {
  if (items.length === 0) {
    return <EmptyState>No comments yet.</EmptyState>;
  }
  const today = todayStr();
  let lastDay = "";
  return (
    <ul className="flex flex-col gap-2 px-3 py-3">
      {items.map((item) => {
        const day = toDateStr(item.createdAt);
        const showDay = day !== lastDay;
        lastDay = day;
        const mine = item.userId === viewerId;
        return (
          <li key={item.id} className="flex flex-col gap-2">
            {showDay ? (
              <div className="flex items-center gap-2 pt-1">
                <span className="h-px flex-1 bg-slate-200" />
                <span className="text-[10px] font-semibold tracking-wide text-slate-400 uppercase">
                  {commentDayLabel(day, today)}
                </span>
                <span className="h-px flex-1 bg-slate-200" />
              </div>
            ) : null}
            <article
              id={`comment-${item.id}`}
              className={
                mine
                  ? "relative overflow-hidden rounded-xl border border-brand/20 bg-brand/[0.06] px-3 py-2.5"
                  : "relative overflow-hidden rounded-xl border border-slate-200 bg-white px-3 py-2.5"
              }
            >
              {fresh.has(`comment:${item.id}`) ? <NewMark size="sm" /> : null}
              <div className="flex items-start gap-2">
                <Avatar name={item.user.name} avatar={item.user.avatar} size={22} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="truncate text-xs font-semibold text-slate-900">{mine ? "You" : item.user.name}</p>
                    <span className="flex shrink-0 items-center gap-2">
                      <time className="text-[10px] tabular-nums text-slate-400" dateTime={item.createdAt.toISOString()}>
                        {item.createdAt.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}
                      </time>
                      {admin ? (
                        <ActionForm action={deleteMemberComment} refreshOnSuccess>
                          <input type="hidden" name="id" value={item.id} />
                          <ConfirmButton message="Delete this comment?" className="text-[10px] font-medium text-rose-600 hover:underline">
                            Delete
                          </ConfirmButton>
                        </ActionForm>
                      ) : null}
                    </span>
                  </div>
                  <CommentBody body={item.body} names={item.mentions.map((mention) => mention.user.name)} />
                </div>
              </div>
            </article>
          </li>
        );
      })}
    </ul>
  );
}

function AdminReplyBlock({ reply, at }: { reply: string; at: Date | null }) {
  return (
    <div className="mt-2.5 rounded-lg border border-brand/15 bg-brand/[0.04] px-3 py-2.5">
      <p className="text-[10px] font-semibold uppercase tracking-wide text-brand">Admin reply</p>
      <p className="mt-0.5 text-[10px] text-slate-400">{at ? at.toLocaleString() : "—"}</p>
      <p className="mt-1.5 whitespace-pre-wrap text-xs leading-relaxed text-slate-800">{reply}</p>
    </div>
  );
}

function RequestStatusBadge({ replied }: { replied: boolean }) {
  return replied ? (
    <Badge tone="emerald">Replied</Badge>
  ) : (
    <Badge tone="amber">Awaiting reply</Badge>
  );
}

function RequestThread({ request, admin, fresh }: { request: DashboardRequestItem; admin: boolean; fresh: boolean }) {
  const replied = Boolean(request.adminReply?.trim());

  return (
    <article className="relative overflow-hidden px-3 py-3">
      {fresh ? <NewMark size="sm" /> : null}
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-start gap-2">
          {admin ? <Avatar name={request.user.name} avatar={request.user.avatar} size={24} /> : null}
          <div className="min-w-0">
            {admin ? <p className="text-xs font-semibold text-slate-800">{request.user.name}</p> : null}
            <p className="text-[10px] text-slate-500">Sent {request.createdAt.toLocaleString()}</p>
          </div>
        </div>
        <span className="flex shrink-0 items-center gap-2">
          {admin ? (
            <ActionForm action={deleteMemberRequest} refreshOnSuccess>
              <input type="hidden" name="id" value={request.id} />
              <ConfirmButton message="Delete this request?" className="text-[10px] font-medium text-rose-600 hover:underline">
                Delete
              </ConfirmButton>
            </ActionForm>
          ) : null}
          <RequestStatusBadge replied={replied} />
        </span>
      </div>
      <div className="mt-2.5 rounded-lg border border-slate-200/80 bg-slate-50/80 px-3 py-2.5">
        <p className="whitespace-pre-wrap text-xs leading-relaxed text-slate-800">{request.body}</p>
      </div>
      {replied && request.adminReply ? (
        <AdminReplyBlock reply={request.adminReply} at={request.adminReplyAt} />
      ) : admin ? (
        <p className="mt-2 text-[10px] font-medium text-amber-700">No reply yet</p>
      ) : (
        <p className="mt-2 text-[10px] text-slate-500">The admin has not replied yet.</p>
      )}
      {admin && !replied && (
        <ActionForm action={replyToMemberRequest} className="mt-3 space-y-2 border-t border-slate-100 pt-3">
          <input type="hidden" name="requestId" value={request.id} />
          <label className="block text-[10px] font-medium text-slate-600">Reply to {request.user.name}</label>
          <textarea
            name="adminReply"
            rows={2}
            className="input min-h-0 w-full resize-y text-xs"
            placeholder="Type your answer…"
            required
          />
          <button type="submit" className="btn btn-primary btn-sm w-full">Send reply</button>
        </ActionForm>
      )}
    </article>
  );
}

function RequestFeedList({
  requests,
  admin,
  emptyLabel,
  fresh,
}: {
  requests: DashboardRequestItem[];
  admin: boolean;
  emptyLabel: string;
  fresh: Set<string>;
}) {
  if (requests.length === 0) {
    return <EmptyState>{emptyLabel}</EmptyState>;
  }
  return (
    <ul className="divide-y divide-slate-100">
      {requests.map((r) => (
        <li key={r.id}>
          <RequestThread request={r} admin={admin} fresh={fresh.has(`request:${r.id}`)} />
        </li>
      ))}
    </ul>
  );
}

export function DashboardMemberRequests({
  requests,
  admin,
  fresh,
}: {
  requests: DashboardRequestItem[];
  admin: boolean;
  fresh: Set<string>;
}) {
  const unrepliedCount = requests.filter((r) => !r.adminReply).length;

  return (
    <Card
      title={admin ? `Member requests (${unrepliedCount})` : "Requests to admin"}
      className={panelCard}
      bodyClassName={panelBody}
    >
      <span id="requests" className="sr-only">Requests</span>
      <div className={panelScroll}>
        {admin ? (
          <RequestFeedList requests={requests} admin={admin} emptyLabel="No member requests yet." fresh={fresh} />
        ) : (
          <>
            {requests.length > 0 ? (
              <div className="border-b border-slate-100 bg-slate-50/60 px-3 py-2">
                <p className="text-[10px] font-medium uppercase tracking-wide text-slate-500">Your history</p>
                <p className="text-[10px] text-slate-400">{requests.length} request{requests.length === 1 ? "" : "s"}</p>
              </div>
            ) : null}
            <RequestFeedList
              requests={requests}
              admin={false}
              emptyLabel="No requests yet. Send a private message below."
              fresh={fresh}
            />
          </>
        )}
      </div>
      {!admin && (
        <div className="shrink-0 border-t border-slate-200 bg-white px-3 py-3">
          <ActionForm action={createMemberRequest} resetOnSuccess className="space-y-2">
            <textarea
              name="body"
              rows={2}
              className="input min-h-[2.75rem] w-full resize-y text-xs"
              placeholder="Describe what you need help with…"
              required
            />
            <button type="submit" className="btn btn-primary btn-sm w-full">Send request</button>
          </ActionForm>
        </div>
      )}
    </Card>
  );
}

export function DashboardComments({
  comments,
  viewerId,
  members,
  fresh,
  admin,
}: {
  comments: DashboardFeedItem[];
  viewerId: number;
  members: MentionMember[];
  fresh: Set<string>;
  admin: boolean;
}) {
  return (
    <Card title="Comments" className={panelCard} bodyClassName={panelBody}>
      <div className={panelScroll}>
        <CommentFeedList items={comments} viewerId={viewerId} fresh={fresh} admin={admin} />
      </div>
      <div className="shrink-0 border-t border-slate-100 bg-white p-3">
        <ActionForm action={createMemberComment} resetOnSuccess refreshOnSuccess className="space-y-2">
          <CommentComposer members={members} />
          <button type="submit" className="btn btn-primary btn-sm w-full">Post comment</button>
        </ActionForm>
      </div>
    </Card>
  );
}