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
  const contentOpen = admin || memberCanReviseCreated(daily.createdAt);
  const canDeleteDaily = contentOpen;

  return (
    <>
      <PageHeader
        title="Edit daily To Do"
        actions={
          canDeleteDaily ? (
            <ActionForm action={deleteDaily.bind(null, daily.id)}>
              <ConfirmButton message="Delete this daily To Do?" className="btn btn-danger">Delete</ConfirmButton>
            </ActionForm>
          ) : undefined
        }
      />
      <Card className="max-w-3xl">
        <ActionForm action={updateDaily.bind(null, daily.id)} className="space-y-6">
          {!admin && contentOpen ? (
            <p className="text-sm text-slate-500">You can change this To Do for 30 hours after you create it.</p>
          ) : null}
          {!contentOpen ? (
            <p className="text-sm text-slate-500">Title and work note stay as entered. You can update status, progress, spent time, and the report.</p>
          ) : null}
          <DailyFieldsForm values={daily} lockDate={!admin} progressOnly={!contentOpen} />

          <div className="flex gap-2 border-t border-neutral-200 pt-4">
            <button type="submit" className="btn btn-primary">Save changes</button>
            <Link href={backHref} className="btn btn-secondary">Cancel</Link>
          </div>
        </ActionForm>
      </Card>
    </>
  );
}
