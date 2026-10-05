"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { ActionForm, ConfirmButton } from "@/components/forms";
import { EmptyState, TableIndexCell, TableIndexHeader } from "@/components/ui";
import { addKind, deleteKind, renameKind } from "./actions";

export type ExperienceKindRow = {
  id: number;
  name: string;
  postCount: number;
};

const fieldClass = "input h-8! min-w-0 py-0! text-sm!";

export function ExperienceKindsPanel({ kinds, onClose }: { kinds: ExperienceKindRow[]; onClose: () => void }) {
  const router = useRouter();
  const [, startTransition] = useTransition();

  function refresh() {
    startTransition(() => router.refresh());
  }

  return (
    <div className="space-y-4">
      <ActionForm action={addKind} className="flex items-center gap-2" resetOnSuccess onSuccess={refresh}>
        <input
          name="name"
          className={`${fieldClass} flex-1`}
          placeholder="e.g. Frontend, DevOps"
          aria-label="Kind name"
          required
        />
        <button type="submit" className="btn btn-primary h-8! shrink-0 px-4! py-0!">
          Add
        </button>
      </ActionForm>

      {kinds.length === 0 ? (
        <EmptyState>No kinds yet.</EmptyState>
      ) : (
        <div className="overflow-hidden rounded-lg border border-slate-200">
          <table className="table [&_td]:py-2! [&_th]:py-2!">
            <thead>
              <tr>
                <TableIndexHeader />
                <th>Name</th>
                <th className="w-16 text-right">Posts</th>
                <th className="w-24" />
              </tr>
            </thead>
            <tbody>
              {kinds.map((k, i) => (
                <tr key={k.id}>
                  <TableIndexCell n={i + 1} />
                  <td>
                    <ActionForm action={renameKind.bind(null, k.id)} className="flex items-center gap-2" onSuccess={refresh}>
                      <input name="name" defaultValue={k.name} className={`${fieldClass} flex-1`} required aria-label={`Name for ${k.name}`} />
                      <button type="submit" className="btn btn-secondary btn-sm h-8! shrink-0 px-2.5! py-0!">
                        Save
                      </button>
                    </ActionForm>
                  </td>
                  <td className="text-right text-sm tabular-nums text-slate-600">{k.postCount}</td>
                  <td className="text-right">
                    {k.postCount === 0 ? (
                      <form
                        action={async () => {
                          await deleteKind(k.id);
                          refresh();
                        }}
                      >
                        <ConfirmButton message={`Delete "${k.name}"?`}>Delete</ConfirmButton>
                      </form>
                    ) : (
                      <span className="inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-500">
                        In use
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="flex justify-end border-t border-slate-200 pt-4">
        <button type="button" className="btn btn-secondary" onClick={onClose}>
          Close
        </button>
      </div>
    </div>
  );
}
