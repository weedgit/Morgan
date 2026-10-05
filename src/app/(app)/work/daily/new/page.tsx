import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { isValidDateStr, todayStr } from "@/lib/dates";
import { ActionForm } from "@/components/forms";
import { Card, PageHeader } from "@/components/ui";
import { workPageHref } from "@/lib/work";
import { createDaily } from "../../actions";
import { DailyFields } from "../../daily-fields";

export default async function NewDailyPage({ searchParams }: { searchParams: Promise<{ date?: string }> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const date = isValidDateStr(sp.date) ? sp.date : todayStr();

  return (
    <>
      <PageHeader title="New daily To Do" />
      <Card className="max-w-3xl">
        <ActionForm action={createDaily} className="space-y-4">
          <DailyFields values={{ date }} />
          <div className="flex gap-2 pt-2">
            <button type="submit" className="btn btn-primary">Create</button>
            <Link href={workPageHref({ date })} className="btn btn-secondary">Cancel</Link>
          </div>
        </ActionForm>
      </Card>
    </>
  );
}
