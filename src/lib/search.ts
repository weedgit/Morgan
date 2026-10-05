import type { CurrentUser } from "./auth";
import { prisma } from "./db";
import { visibleTaskWhere } from "./work";

export type SearchHit = {
  group: string;
  title: string;
  meta?: string;
  href: string;
};

const LIMIT = 8;

export async function searchContent(user: CurrentUser, rawQuery: string): Promise<SearchHit[]> {
  const q = rawQuery.trim();
  if (q.length < 2) return [];

  const admin = user.role === "ADMIN";
  const hits: SearchHit[] = [];

  const [tasks, daily, words, sentences, experiences, exams, members] = await Promise.all([
    prisma.task.findMany({
      where: {
        AND: [visibleTaskWhere(user), { OR: [{ title: { contains: q } }, { description: { contains: q } }] }],
      },
      take: LIMIT,
      orderBy: { id: "desc" },
      select: { id: true, title: true, periodType: true, periodKey: true },
    }),
    prisma.dailyTask.findMany({
      where: {
        ...(admin ? {} : { userId: user.id }),
        OR: [{ title: { contains: q } }, { description: { contains: q } }],
      },
      take: LIMIT,
      orderBy: [{ date: "desc" }, { id: "desc" }],
      select: { id: true, title: true, date: true, user: { select: { name: true } } },
    }),
    prisma.word.findMany({
      where: { OR: [{ word: { contains: q } }, { meaning: { contains: q } }] },
      take: LIMIT,
      orderBy: { id: "asc" },
    }),
    prisma.sentence.findMany({
      where: { OR: [{ sentence: { contains: q } }, { translation: { contains: q } }] },
      take: LIMIT,
      orderBy: { id: "asc" },
    }),
    prisma.experience.findMany({
      where: {
        videoPath: { not: null },
        ...(admin ? {} : { userId: user.id }),
        title: { contains: q },
      },
      take: LIMIT,
      orderBy: { id: "desc" },
      include: { kind: { select: { name: true } } },
    }),
    prisma.exam.findMany({
      where: { date: { contains: q } },
      take: LIMIT,
      orderBy: { date: "desc" },
    }),
    admin
      ? prisma.user.findMany({ where: { name: { contains: q } }, take: LIMIT, orderBy: { name: "asc" } })
      : Promise.resolve([]),
  ]);

  for (const t of tasks) {
    hits.push({
      group: "Work",
      title: t.title,
      meta: `${t.periodType === "WEEK" ? "Week" : "Month"} · ${t.periodKey}`,
      href: `/work/tasks/${t.id}`,
    });
  }

  for (const d of daily) {
    hits.push({
      group: "Work",
      title: d.title,
      meta: admin ? `${d.date} · ${d.user.name}` : d.date,
      href: `/work/daily/${d.id}`,
    });
  }

  for (const w of words) {
    hits.push({
      group: "English",
      title: w.word,
      meta: w.meaning,
      href: `/study/english/words/${w.id}`,
    });
  }

  for (const s of sentences) {
    hits.push({
      group: "English",
      title: s.sentence,
      meta: s.translation,
      href: `/study/english/sentences/${s.id}`,
    });
  }

  for (const e of experiences) {
    hits.push({
      group: "Video",
      title: e.title,
      meta: e.kind.name,
      href: `/study/experience/${e.id}`,
    });
  }

  for (const exam of exams) {
    hits.push({
      group: "Exams",
      title: `Exam ${exam.date}`,
      meta: "Study",
      href: `/study/exams/${exam.id}`,
    });
  }

  for (const m of members) {
    hits.push({
      group: "Teams",
      title: m.name,
      meta: m.role === "ADMIN" ? "Admin" : "Member",
      href: "/users",
    });
  }

  return hits;
}

export function groupSearchHits(hits: SearchHit[]): { group: string; items: SearchHit[] }[] {
  const order = ["Work", "English", "Video", "Exams", "Teams"];
  const map = new Map<string, SearchHit[]>();
  for (const h of hits) {
    const list = map.get(h.group) ?? [];
    list.push(h);
    map.set(h.group, list);
  }
  return order.filter((g) => map.has(g)).map((group) => ({ group, items: map.get(group)! }));
}
