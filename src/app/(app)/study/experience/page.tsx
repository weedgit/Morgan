import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { freshTargets } from "@/lib/alerts";
import { prisma } from "@/lib/db";
import { Card, EmptyState } from "@/components/ui";
import { ExperienceTabActions } from "./experience-tab-actions";
import { ExperienceVideoGrid, type ExperienceVideoItem } from "./experience-video-grid";

const videoWhere = { videoPath: { not: null } } as const;

export default async function ExperiencePage({
  searchParams,
}: {
  searchParams: Promise<{ kind?: string; play?: string }>;
}) {
  const user = await requireUser();
  const admin = user.role === "ADMIN";
  const sp = await searchParams;
  const kindId = Number(sp.kind || 0) || null;
  const playId = Number(sp.play || 0) || null;

  const [kinds, items, fresh] = await Promise.all([
    prisma.experienceKind.findMany({
      orderBy: { name: "asc" },
      include: {
        _count: {
          select: { experiences: { where: videoWhere } },
        },
      },
    }),
    prisma.experience.findMany({
      where: {
        ...videoWhere,
        ...(kindId ? { kindId } : {}),
      },
      include: { kind: true, user: { select: { name: true, avatar: true } } },
      orderBy: { createdAt: "desc" },
    }),
    freshTargets(user.id),
  ]);

  const kindOptions = kinds.map((k) => ({ id: k.id, name: k.name }));
  const kindRows = kinds.map((k) => ({ id: k.id, name: k.name, postCount: k._count.experiences }));

  const videos: ExperienceVideoItem[] = items.map((e) => ({
    id: e.id,
    title: e.title,
    videoPath: e.videoPath!,
    createdAt: e.createdAt.toISOString(),
    kind: e.kind,
    user: e.user,
    fresh: fresh.has(`video:${e.id}`),
  }));

  const initialPlayId = playId && videos.some((v) => v.id === playId) ? playId : null;

  return (
    <>
      <div className="mb-2 flex flex-wrap items-end justify-between gap-3 border-b border-slate-200">
        <div className="mb-1 flex flex-wrap gap-2 pb-1">
          <Link
            href="/study/experience"
            className={`rounded-full px-3 py-1 text-sm ${!kindId ? "bg-brand text-white" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"}`}
          >
            All
          </Link>
          {kinds.map((k) => (
            <Link
              key={k.id}
              href={`/study/experience?kind=${k.id}`}
              className={`rounded-full px-3 py-1 text-sm ${kindId === k.id ? "bg-brand text-white" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"}`}
            >
              {k.name} <span className="opacity-60">{k._count.experiences}</span>
            </Link>
          ))}
        </div>
        <div className="mb-1 flex flex-wrap items-center gap-2 pb-1">
          <ExperienceTabActions admin={admin} kinds={kindOptions} kindRows={kindRows} />
        </div>
      </div>

      {videos.length === 0 ? (
        <Card>
          <EmptyState>
            No videos yet.{" "}
            {kinds.length === 0 && admin && "Add kinds first so members can categorize uploads."}
          </EmptyState>
        </Card>
      ) : (
        <ExperienceVideoGrid items={videos} initialPlayId={initialPlayId} />
      )}
    </>
  );
}
