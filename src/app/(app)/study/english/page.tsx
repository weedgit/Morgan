import { requireUser } from "@/lib/auth";
import { isValidDateStr } from "@/lib/dates";
import { prisma } from "@/lib/db";
import { getActiveUsers } from "@/lib/work";
import { Card, Tabs } from "@/components/ui";
import { EnglishEntryTableAdmin, EnglishEntryTableMember } from "./english-entry-table";
import { EnglishListFilters } from "./english-list-filters";
import { EnglishPagination } from "./english-pagination";
import { englishPageHref, sentenceListWhere, wordListWhere } from "./english-query";
import { EnglishStudyProvider, EnglishToolbarActions } from "./english-study-context";

const PAGE_SIZE = 100;

export default async function EnglishPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; page?: string; user?: string; date?: string; q?: string }>;
}) {
  const user = await requireUser();
  const admin = user.role === "ADMIN";
  const sp = await searchParams;
  const kind: "words" | "sentences" = sp.tab === "sentences" ? "sentences" : "words";
  const page = Math.max(1, Number(sp.page || 1) || 1);
  const skip = (page - 1) * PAGE_SIZE;
  const filterDate = isValidDateStr(sp.date) ? sp.date : null;
  const searchQuery = (sp.q ?? "").trim();
  const activeSearch = searchQuery.length >= 2 ? searchQuery : null;

  const users = admin ? await getActiveUsers() : [];
  const rawUserId = admin ? Number(sp.user || 0) || null : null;
  const filterUserId = rawUserId && users.some((u) => u.id === rawUserId) ? rawUserId : null;
  const entryFilters = { userId: filterUserId, date: filterDate };

  const [total, rows] =
    kind === "words"
      ? await Promise.all([
          prisma.word.count({ where: wordListWhere(entryFilters, activeSearch) }),
          prisma.word
            .findMany({
              where: wordListWhere(entryFilters, activeSearch),
              orderBy: { id: "asc" },
              skip,
              take: PAGE_SIZE,
              include: { createdBy: { select: { name: true, avatar: true } } },
            })
            .then((r) =>
              r.map((w) => ({
                id: w.id,
                text: w.word,
                meaning: w.meaning,
                author: {
                  name: w.createdBy?.name ?? "Member",
                  avatar: w.createdBy?.avatar ?? null,
                },
              })),
            ),
        ])
      : await Promise.all([
          prisma.sentence.count({ where: sentenceListWhere(entryFilters, activeSearch) }),
          prisma.sentence
            .findMany({
              where: sentenceListWhere(entryFilters, activeSearch),
              orderBy: { id: "asc" },
              skip,
              take: PAGE_SIZE,
              include: { createdBy: { select: { name: true, avatar: true } } },
            })
            .then((r) =>
              r.map((s) => ({
                id: s.id,
                text: s.sentence,
                meaning: s.translation,
                author: {
                  name: s.createdBy?.name ?? "Member",
                  avatar: s.createdBy?.avatar ?? null,
                },
              })),
            ),
        ]);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const tabItems = [
    {
      href: englishPageHref({ tab: "words", userId: filterUserId, date: filterDate, q: activeSearch }),
      label: "Words",
      active: kind === "words",
    },
    {
      href: englishPageHref({ tab: "sentences", userId: filterUserId, date: filterDate, q: activeSearch }),
      label: "Sentences",
      active: kind === "sentences",
    },
  ];

  const tabActions = admin ? <EnglishToolbarActions kind={kind} /> : undefined;

  const tablePagination = (
    <EnglishPagination
      page={page}
      pages={pages}
      total={total}
      pageSize={PAGE_SIZE}
      kind={kind}
      userId={filterUserId}
      date={filterDate}
      q={activeSearch}
    />
  );

  const filters = (
    <EnglishListFilters
      tab={kind}
      users={users}
      userId={filterUserId}
      date={filterDate}
      q={activeSearch}
      showUserFilter={admin}
    />
  );

  const tableProps = { rows, indexOffset: skip, kind };
  const tableCard = (
    <Card bodyClassName="p-0">
      {admin ? <EnglishEntryTableAdmin {...tableProps} /> : <EnglishEntryTableMember {...tableProps} />}
      {tablePagination}
    </Card>
  );

  if (admin) {
    return (
      <EnglishStudyProvider kind={kind} rows={rows}>
        <Tabs items={tabItems} center={filters} actions={tabActions} />
        {tableCard}
      </EnglishStudyProvider>
    );
  }

  return (
    <>
      <Tabs items={tabItems} center={filters} />
      {tableCard}
    </>
  );
}
