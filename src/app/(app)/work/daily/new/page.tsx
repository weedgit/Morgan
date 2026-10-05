import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { isValidDateStr, todayStr } from "@/lib/dates";
import { dailyPlanHintsForDay } from "@/lib/daily-plan-helpers";
import { prisma } from "@/lib/db";
import { Card, PageHeader } from "@/components/ui";
import { workPageHref } from "@/lib/work";
import { NewDailyForm } from "../new-daily-form";

export default async function NewDailyPage({ searchParams }: { searchParams: Promise<{ date?: string }> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const date = isValidDateStr(sp.date) ? sp.date : todayStr();
  const hints = dailyPlanHintsForDay(
    date,
    await prisma.dailyTask.findMany({
      where: { userId: user.id, date: { lt: date } },
      select: { date: true, title: true, description: true, createdAt: true },
      orderBy: [{ date: "asc" }, { createdAt: "asc" }],
    }),
  );

  return (
    <>
      <PageHeader title="New daily To Do" />
      <Card className="max-w-3xl">
        <NewDailyForm date={date} serverPrefill={hints.prefill} copy={hints.copy} />
        <div className="mt-4">
          <Link href={workPageHref({ date })} className="btn btn-secondary">Cancel</Link>
        </div>
      </Card>
    </>
  );
}
