import Link from "next/link";
import { notFound } from "next/navigation";
import { isAdmin, requireUser } from "@/lib/auth";
import { memberCanReviseCreated } from "@/lib/dates";
import { prisma } from "@/lib/db";
import { ActionForm, ConfirmButton } from "@/components/forms";
import { Card, PageHeader } from "@/components/ui";
import { workPageHref } from "@/lib/work";
import { deleteDaily, updateDaily } from "../../actions";
import { DailyFieldsForm } from "../../daily-fields-form";

export default async function EditDailyPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const daily = await prisma.dailyTask.findUnique({ where: { id: Number(id) } });
  const admin = isAdmin(user);
  if (!daily || (daily.userId !== user.id && !admin)) notFound();

  const backHref = workPageHref({
    date: daily.date,
    memberId: admin && daily.userId !== user.id ? daily.userId : undefined,
  });
  const canRevise = admin || memberCanReviseCreated(daily.createdAt);
  const canDeleteDaily = canRevise;
  const closed = !canRevise;

  return (
    <>
      <PageHeader
        title="Edit daily To Do"
        actions={
          canDeleteDaily ? (
            <form action={deleteDaily.bind(null, daily.id)}>
              <ConfirmButton message="Delete this daily To Do?" className="btn btn-danger">Delete</ConfirmButton>
            </form>
          ) : undefined
        }
      />
      <Card className="max-w-3xl">
        <ActionForm action={updateDaily.bind(null, daily.id)} className="space-y-6">
          {closed ? (
            <p className="text-sm text-slate-600">This To Do is read-only after 24 hours. Only an admin can change it.</p>
          ) : null}
          <DailyFieldsForm values={daily} lockDate closed={closed} />

          <div className="flex gap-2 border-t border-neutral-200 pt-4">
            {closed ? null : <button type="submit" className="btn btn-primary">Save changes</button>}
            <Link href={backHref} className="btn btn-secondary">Cancel</Link>
          </div>
        </ActionForm>
      </Card>
    </>
  );
}
