"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ActionForm } from "@/components/forms";
import { Field } from "@/components/ui";
import { Modal } from "@/components/modal";
import { addIp } from "./ip-actions";

type Ctx = { openAdd: () => void };

const AllowedIpDialogContext = createContext<Ctx | null>(null);

function useAllowedIpDialog() {
  const ctx = useContext(AllowedIpDialogContext);
  if (!ctx) throw new Error("AllowedIpDialogProvider required");
  return ctx;
}

export function AddIpButton() {
  const { openAdd } = useAllowedIpDialog();
  return (
    <button type="button" className="btn btn-primary" onClick={openAdd}>
      + Add IP
    </button>
  );
}

export function AllowedIpDialogProvider({ myIp, children }: { myIp: string; children: ReactNode }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  return (
    <AllowedIpDialogContext.Provider value={{ openAdd: () => setOpen(true) }}>
      {children}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Add IP"
        description="Only listed addresses can sign in."
      >
        <ActionForm
          action={addIp}
          className="space-y-4"
          resetOnSuccess
          onSuccess={() => {
            router.refresh();
            setOpen(false);
          }}
        >
          <Field label="IP address" hint={myIp ? `Your current IP: ${myIp}` : "Your current IP is unknown."}>
            <input name="ip" className="input h-9! py-0! font-mono text-sm!" placeholder="192.168.1.25" required />
          </Field>
          <Field label="Note" hint="Optional. A short name for this address.">
            <input name="note" className="input h-9! py-0! text-sm!" placeholder="e.g. John's PC" />
          </Field>
          <div className="mt-2 flex justify-end gap-2 border-t border-slate-200 pt-4">
            <button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Add IP
            </button>
          </div>
        </ActionForm>
      </Modal>
    </AllowedIpDialogContext.Provider>
  );
}
