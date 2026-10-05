"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ROLES } from "@/lib/constants";
import { Modal } from "@/components/modal";
import { Avatar, Badge, TableIndexCell, TableIndexHeader } from "@/components/ui";
import { deleteUser, updateUserRole } from "./actions";
import { EditUserButton, type UserRow } from "./users-modals";

function RoleCell({ userId, role, lockRole }: { userId: number; role: string; lockRole: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  if (lockRole) {
    return (
      <select className="input min-w-[8.5rem] py-1.5 text-sm" defaultValue={role} disabled title="You cannot change your own role">
        {ROLES.map((r) => (
          <option key={r.value} value={r.value}>
            {r.label}
          </option>
        ))}
      </select>
    );
  }

  return (
    <select
      name="role"
      className="input min-w-[8.5rem] py-1.5 text-sm"
      defaultValue={role}
      disabled={pending}
      onChange={(e) => {
        const fd = new FormData();
        fd.set("role", e.target.value);
        startTransition(async () => {
          const result = await updateUserRole(userId, fd);
          if (result?.error) window.alert(result.error);
          router.refresh();
        });
      }}
    >
      {ROLES.map((r) => (
        <option key={r.value} value={r.value}>
          {r.label}
        </option>
      ))}
    </select>
  );
}

function DeleteUserButton({ onClick, disabled }: { onClick: () => void; disabled?: boolean }) {
  return (
    <button type="button" className="btn btn-danger btn-sm" disabled={disabled} onClick={onClick}>
      Delete
    </button>
  );
}

export function UsersTable({
  users,
  adminId,
  indexOffset = 0,
}: {
  users: UserRow[];
  adminId: number;
  indexOffset?: number;
}) {
  const router = useRouter();
  const [pendingDelete, setPendingDelete] = useState<{ userId: number; name: string } | null>(null);
  const [deletePending, startDeleteTransition] = useTransition();

  return (
    <>
      <table className="table">
      <thead>
        <tr>
          <TableIndexHeader />
          <th>Name</th>
          <th>Role</th>
          <th>Birthday</th>
          <th>Status</th>
          <th></th>
        </tr>
      </thead>
      <tbody>
        {users.map((u, i) => (
          <tr key={u.id}>
            <TableIndexCell n={indexOffset + i + 1} />
            <td>
              <div className="flex items-center gap-3">
                <Avatar name={u.name} avatar={u.avatar} size={32} />
                <span className="font-medium text-slate-900">{u.name}</span>
              </div>
            </td>
            <td>
              <RoleCell userId={u.id} role={u.role} lockRole={u.id === adminId} />
            </td>
            <td>{u.birthday || "—"}</td>
            <td>{u.active ? <Badge tone="emerald">Active</Badge> : <Badge tone="rose">Disabled</Badge>}</td>
            <td className="text-right">
              <div className="flex justify-end gap-2">
                <EditUserButton userId={u.id} />
                {u.id !== adminId && (
                  <DeleteUserButton
                    disabled={deletePending}
                    onClick={() => setPendingDelete({ userId: u.id, name: u.name })}
                  />
                )}
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </table>

      <Modal
        open={pendingDelete != null}
        onClose={() => {
          if (!deletePending) setPendingDelete(null);
        }}
        title="Delete user"
        description={
          pendingDelete ? `Delete ${pendingDelete.name}? This cannot be undone.` : undefined
        }
      >
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            className="btn btn-secondary min-w-[5.5rem]"
            disabled={deletePending}
            onClick={() => setPendingDelete(null)}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-danger min-w-[5.5rem]"
            disabled={deletePending}
            onClick={() => {
              if (!pendingDelete) return;
              startDeleteTransition(async () => {
                await deleteUser(pendingDelete.userId);
                setPendingDelete(null);
                router.refresh();
              });
            }}
          >
            Delete
          </button>
        </div>
      </Modal>
    </>
  );
}
