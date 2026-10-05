import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { isValidDateStr, todayStr } from "@/lib/dates";
import { getActiveMembers, workPageHref } from "@/lib/work";
import { ActionForm } from "@/components/forms";
import { Card, PageHeader } from "@/components/ui";
import { createTask } from "../../actions";
import { TaskFields } from "../../task-fields";

export default async function NewTaskPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string; date?: string }>;
}) {
  const user = await requireUser();
  const sp = await searchParams;
  const periodType = sp.type === "MONTH" ? "MONTH" : "WEEK";
  if (periodType === "MONTH" && user.role !== "ADMIN") {
    return <div className="text-sm text-rose-700">Only admins can create month plans.</div>;
  }
  const periodDate = isValidDateStr(sp.date) ? sp.date : todayStr();
  const members = await getActiveMembers();

  return (
    <>
      <PageHeader
        title={`New ${periodType === "MONTH" ? "month" : "week"} plan`}
        description={periodType === "MONTH" ? "Create a monthly plan for a member." : "Create your week plan."}
      />
      <Card className="max-w-3xl">
        <ActionForm action={createTask} className="space-y-4" refreshOnSuccess>
          <TaskFields members={members} memberMode={user.role !== "ADMIN"} values={{ periodType, periodDate }} />
          <div className="flex gap-2 pt-2">
            <button type="submit" className="btn btn-primary">Create To Do</button>
            <Link href={workPageHref({ date: periodDate })} className="btn btn-secondary">Cancel</Link>
          </div>
        </ActionForm>
      </Card>
    </>
  );
}
