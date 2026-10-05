import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { Card, EmptyState, PageHeader } from "@/components/ui";
import { CreateExamButton } from "./create-exam-modal";
import { ExamsMarkPagination } from "./exams-pagination";
import { MarkHistoryGrid, MARK_HISTORY_COLUMNS, padMarkHistoryColumns, type MarkHistoryMember } from "./mark-history-grid";

async function loadMarkHistoryGrid(user: { id: number; name: string; role: string }, page: number | null) {
  const totalExams = await prisma.exam.count();
  const pages = Math.max(1, Math.ceil(totalExams / MARK_HISTORY_COLUMNS));
  const safePage = page == null ? pages : Math.min(Math.max(1, page), pages);
  const skip = (safePage - 1) * MARK_HISTORY_COLUMNS;

  const examsOnPage = await prisma.exam.findMany({
    orderBy: [{ date: "asc" }, { id: "asc" }],
    skip,
    take: MARK_HISTORY_COLUMNS,
    select: { id: true, date: true },
  });

  const columns = padMarkHistoryColumns(examsOnPage);

  const members: MarkHistoryMember[] =
    user.role === "ADMIN"
      ? await prisma.user.findMany({
          where: { role: "MEMBER", active: true },
          orderBy: { name: "asc" },
          select: { id: true, name: true },
        })
      : [{ id: user.id, name: user.name }];

  const memberIds = members.map((m) => m.id);
  const avgRows = await prisma.examAssignment.groupBy({
    by: ["userId"],
    where: { userId: { in: memberIds }, score: { not: null } },
    _avg: { score: true },
  });
  const averages: Record<number, number> = {};
  for (const row of avgRows) {
    if (row._avg.score != null) averages[row.userId] = row._avg.score;
  }

  if (examsOnPage.length === 0) {
    return { columns, members, scores: {} as Record<string, number | null>, averages, page: safePage, pages, totalExams };
  }

  const assignments = await prisma.examAssignment.findMany({
    where: {
      examId: { in: examsOnPage.map((e) => e.id) },
      ...(user.role === "ADMIN" ? {} : { userId: user.id }),
    },
    select: { examId: true, userId: true, score: true },
  });

  const scores: Record<string, number | null> = {};
  for (const a of assignments) {
    scores[`${a.userId}-${a.examId}`] = a.score;
  }

  return { columns, members, scores, averages, page: safePage, pages, totalExams };
}

export default async function ExamsPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const pageParam = sp.page?.trim();
  const page =
    pageParam == null || pageParam === ""
      ? null
      : Math.max(1, Number(pageParam) || 1);
  const grid = await loadMarkHistoryGrid(user, page);
  const hasExams = grid.totalExams > 0;

  const historyCard = (
    <Card title={user.role === "ADMIN" ? undefined : "Mark history"} bodyClassName="p-0">
      {!hasExams ? (
        <EmptyState>{user.role === "ADMIN" ? "No marks yet. Create an exam and enter marks." : "No exam marks yet."}</EmptyState>
      ) : (
        <>
          <div className="mark-history-table-wrap">
            <MarkHistoryGrid
              columns={grid.columns}
              members={grid.members}
              scores={grid.scores}
              averages={grid.averages}
              admin={user.role === "ADMIN"}
            />
          </div>
          <ExamsMarkPagination page={grid.page} pages={grid.pages} total={grid.totalExams} />
        </>
      )}
    </Card>
  );

  if (user.role !== "ADMIN") {
    return (
      <>
        <PageHeader
          title="Exams"
          actions={
            <Link href="/study/exams/exam" className="btn btn-primary">
              Exam
            </Link>
          }
        />
        {historyCard}
      </>
    );
  }

  const [wordAgg, sentenceAgg] = await Promise.all([
    prisma.word.aggregate({ _max: { id: true } }),
    prisma.sentence.aggregate({ _max: { id: true } }),
  ]);

  return (
    <>
      <PageHeader
        title="Mark history"
        actions={
          <CreateExamButton
            pools={{
              wordMaxId: wordAgg._max.id ?? 0,
              sentenceMaxId: sentenceAgg._max.id ?? 0,
            }}
          />
        }
      />
      {historyCard}
    </>
  );
}
