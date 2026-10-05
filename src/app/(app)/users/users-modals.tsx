"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ActionForm } from "@/components/forms";
import { Modal } from "@/components/modal";
import { SectionHeading, SecretField } from "@/components/settings-form";
import { createUser, resetPassword, updateUser } from "./actions";
import { UserFields } from "./user-fields";

export type UserRow = {
  id: number;
  name: string;
  role: string;
  birthday: string | null;
  active: boolean;
  avatar: string | null;
};

type Ctx = {
  openAdd: () => void;
  openEdit: (id: number) => void;
};

const UserDialogContext = createContext<Ctx | null>(null);

function useUserDialog() {
  const ctx = useContext(UserDialogContext);
  if (!ctx) throw new Error("UserDialogProvider required");
  return ctx;
}

export function AddUserButton() {
  const { openAdd } = useUserDialog();
  return (
    <button type="button" className="btn btn-primary" onClick={openAdd}>
      + Add user
    </button>
  );
}

export function EditUserButton({ userId }: { userId: number }) {
  const { openEdit } = useUserDialog();
  return (
    <button type="button" className="btn btn-secondary btn-sm" onClick={() => openEdit(userId)}>
      Edit
    </button>
  );
}

export function UserDialogProvider({
  users,
  adminId,
  children,
}: {
  users: UserRow[];
  adminId: number;
  children: ReactNode;
}) {
  const router = useRouter();
  const [addOpen, setAddOpen] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);

  const editing = editId != null ? users.find((u) => u.id === editId) : null;
  const isSelf = editing != null && editing.id === adminId;

  function refreshAndClose(close: () => void) {
    router.refresh();
    close();
  }

  return (
    <UserDialogContext.Provider value={{ openAdd: () => setAddOpen(true), openEdit: setEditId }}>
      {children}

      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add user"
        description="Create a member account with sign-in name and password."
        variant="settings"
      >
        <ActionForm action={createUser} onSuccess={() => refreshAndClose(() => setAddOpen(false))}>
          <div className="space-y-4">
            <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <SectionHeading
                icon="user"
                title="User account"
                text="Set the display name, birthday, and optional profile image."
              />
              <UserFields />
            </section>

            <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <SectionHeading
                icon="lock"
                title="Sign-in password"
                text="The user can change this later from their profile."
              />
              <div className="mt-5 space-y-4 border-t border-slate-100 pt-5">
                <SecretField
                  name="password"
                  label="Password"
                  placeholder="Enter password"
                  autoComplete="new-password"
                  hint="At least 4 characters."
                />
              </div>
            </section>

            <div className="flex justify-end gap-2">
              <button type="button" className="btn btn-secondary" onClick={() => setAddOpen(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary">
                Create user
              </button>
            </div>
          </div>
        </ActionForm>
      </Modal>

      <Modal
        open={editing != null}
        onClose={() => setEditId(null)}
        title={editing ? `Edit ${editing.name}` : "Edit user"}
        description="Update account details or reset the sign-in password."
        variant="settings"
      >
        {editing && (
          <div className="space-y-4">
            <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <SectionHeading
                icon="user"
                title="Profile information"
                text="Manage name, birthday, profile image, and account access."
              />
              <ActionForm
                key={editing.id}
                action={updateUser.bind(null, editing.id)}
                onSuccess={() => refreshAndClose(() => setEditId(null))}
              >
                <UserFields
                  values={{ name: editing.name, birthday: editing.birthday, avatar: editing.avatar }}
                  onCancel={() => setEditId(null)}
                  showActive={!isSelf}
                  active={editing.active}
                />
              </ActionForm>
            </section>

            <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <SectionHeading icon="lock" title="Reset password" text="Set a new password for this user." />
              <ActionForm action={resetPassword.bind(null, editing.id)} className="mt-5 border-t border-slate-100 pt-5" resetOnSuccess>
                <div className="space-y-4">
                  <SecretField
                    name="password"
                    label="New password"
                    placeholder="Enter new password"
                    autoComplete="new-password"
                    hint="At least 4 characters."
                  />
                  <div className="flex justify-end border-t border-slate-100 pt-4">
                    <button type="submit" className="btn btn-primary">
                      Set password
                    </button>
                  </div>
                </div>
              </ActionForm>
            </section>
          </div>
        )}
      </Modal>
    </UserDialogContext.Provider>
  );
}
