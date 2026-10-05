import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { ActionForm, ConfirmButton } from "@/components/forms";
import { Card, EmptyState, Field, PageHeader, TableIndexCell, TableIndexHeader } from "@/components/ui";
import { addKind, deleteKind, renameKind } from "../actions";

export default async function KindsPage() {
  await requireAdmin();
  const kinds = await prisma.experienceKind.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { experiences: true } } },
  });

  return (
    <>
      <PageHeader
        title="Video kinds"
        description="Members choose one of these kinds when they upload a video."
        actions={<Link href="/study/experience" className="btn btn-secondary">Back</Link>}
      />
      <div className="grid gap-6 lg:grid-cols-3">
        <Card title="Add kind">
          <ActionForm action={addKind} className="space-y-3" resetOnSuccess>
            <Field label="Name">
              <input name="name" className="input" placeholder="e.g. Frontend, DevOps, Client meeting" required />
            </Field>
            <button type="submit" className="btn btn-primary">Add</button>
          </ActionForm>
        </Card>
        <Card title={`Kinds (${kinds.length})`} className="lg:col-span-2" bodyClassName="p-0">
          {kinds.length === 0 ? (
            <EmptyState>No kinds yet.</EmptyState>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <TableIndexHeader />
                  <th>Name</th>
                  <th>Posts</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {kinds.map((k, i) => (
                  <tr key={k.id}>
                    <TableIndexCell n={i + 1} />
                    <td>
                      <ActionForm action={renameKind.bind(null, k.id)} className="flex items-center gap-2">
                        <input name="name" defaultValue={k.name} className="input max-w-xs py-1.5" required />
                        <button type="submit" className="btn btn-ghost btn-sm">Save</button>
                      </ActionForm>
                    </td>
                    <td>{k._count.experiences}</td>
                    <td className="text-right">
                      {k._count.experiences === 0 ? (
                        <form action={deleteKind.bind(null, k.id)}>
                          <ConfirmButton message={`Delete "${k.name}"?`}>Delete</ConfirmButton>
                        </form>
                      ) : (
                        <span className="text-xs text-slate-400">In use</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>
      </div>
    </>
  );
}
