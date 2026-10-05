"use client";

import Link from "next/link";
import { createContext, useContext, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ActionForm } from "@/components/forms";
import { cn, Field } from "@/components/ui";
import { Modal } from "@/components/modal";
import { addEnglishItem, bulkAddEnglish, deleteEnglishItems, updateEnglishItem } from "./actions";

export type EnglishRow = {
  id: number;
  text: string;
  meaning: string;
  author: { name: string; avatar: string | null };
};

type Kind = "words" | "sentences";

type Ctx = {
  kind: Kind;
  rows: EnglishRow[];
  selected: Set<number>;
  toggle: (id: number) => void;
  toggleAllOnPage: (ids: number[]) => void;
  clearSelection: () => void;
  openAdd: () => void;
  openBulk: () => void;
  tryEdit: () => void;
  tryDelete: () => void;
};

const EnglishStudyContext = createContext<Ctx | null>(null);

function useEnglishStudy() {
  const ctx = useContext(EnglishStudyContext);
  if (!ctx) throw new Error("EnglishStudyProvider required");
  return ctx;
}

function labels(kind: Kind) {
  if (kind === "words") {
    return {
      item: "word",
      label: "Word",
      meaningLabel: "Meaning",
      meaningHint: "뜻",
      addTitle: "Add word",
      addDescription: "Add an English word and its meaning.",
      editTitle: "Edit word",
      textPlaceholder: "apple",
      meaningPlaceholder: "a round fruit",
    };
  }
  return {
    item: "sentence",
    label: "Sentence",
    meaningLabel: "Translation",
    meaningHint: "번역",
    addTitle: "Add sentence",
    addDescription: "Add an English sentence and its translation.",
    editTitle: "Edit sentence",
    textPlaceholder: "How are you?",
    meaningPlaceholder: "어떻게 지내세요?",
  };
}

function DialogActions({
  onClose,
  submit,
  disabled,
}: {
  onClose: () => void;
  submit: string;
  disabled?: boolean;
}) {
  return (
    <div className="mt-2 flex justify-end gap-2 border-t border-slate-200 pt-4">
      <button type="button" className="btn btn-secondary" onClick={onClose} disabled={disabled}>
        Cancel
      </button>
      <button type="submit" className="btn btn-primary" disabled={disabled}>
        {submit}
      </button>
    </div>
  );
}

function EnglishSelectAllOnPage() {
  const { rows, selected, toggleAllOnPage } = useEnglishStudy();
  const pageIds = rows.map((r) => r.id);
  const allOnPage = pageIds.length > 0 && pageIds.every((id) => selected.has(id));
  return (
    <label className="inline-flex cursor-pointer items-center gap-1.5 pr-1 text-xs text-slate-600">
      <input
        type="checkbox"
        className="size-4 rounded border-neutral-300"
        checked={allOnPage}
        aria-label="Select all on this page"
        onChange={() => toggleAllOnPage(pageIds)}
      />
      All
    </label>
  );
}

type TabItem = { href: string; label: ReactNode; active: boolean };

function EnglishStudyTabBar({ items, filters, kind }: { items: TabItem[]; filters: ReactNode; kind: Kind }) {
  return (
    <div className="mb-2 space-y-3 border-b border-slate-200 pb-3">
      <div className="flex gap-1 overflow-x-auto">
        {items.map((t) => (
          <Link
            key={t.href}
            href={t.href}
            className={cn(
              "-mb-px inline-flex shrink-0 items-center gap-2 border-b-2 px-4 py-2 text-sm font-medium transition",
              t.active
                ? "border-brand text-brand"
                : "border-transparent text-neutral-500 hover:border-neutral-300 hover:text-neutral-800",
            )}
          >
            {t.label}
          </Link>
        ))}
      </div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 justify-center overflow-x-auto">{filters}</div>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <EnglishToolbarActions kind={kind} />
        </div>
      </div>
    </div>
  );
}

export function EnglishToolbarActions({ kind }: { kind: Kind }) {
  const { tryEdit, tryDelete, openAdd, openBulk } = useEnglishStudy();
  const { item } = labels(kind);
  return (
    <>
      <EnglishSelectAllOnPage />
      <button type="button" className="btn btn-secondary btn-sm" onClick={tryEdit}>
        Edit
      </button>
      <button type="button" className="btn btn-danger btn-sm" onClick={tryDelete}>
        Delete
      </button>
      <button type="button" className="btn btn-primary btn-sm" onClick={openAdd}>
        + Add {item}
      </button>
      <button type="button" className="btn btn-secondary btn-sm" onClick={openBulk}>
        + Add all
      </button>
    </>
  );
}

export function EnglishStudyProvider({
  kind,
  rows,
  tabItems,
  filters,
  children,
}: {
  kind: Kind;
  rows: EnglishRow[];
  tabItems: TabItem[];
  filters: ReactNode;
  children: ReactNode;
}) {
  const router = useRouter();
  const [selected, setSelected] = useState<Set<number>>(() => new Set());
  const [addOpen, setAddOpen] = useState(false);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePending, setDeletePending] = useState(false);

  const { label, meaningLabel, meaningHint, addTitle, addDescription, editTitle, textPlaceholder, meaningPlaceholder } = labels(kind);
  const editing = editId != null ? rows.find((r) => r.id === editId) : null;

  function refreshAndClearSelection(close: () => void) {
    router.refresh();
    setSelected(new Set());
    close();
  }

  function toggle(id: number) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAllOnPage(ids: number[]) {
    setSelected((prev) => {
      const allSelected = ids.length > 0 && ids.every((id) => prev.has(id));
      if (allSelected) return new Set();
      return new Set(ids);
    });
  }

  function tryEdit() {
    if (selected.size !== 1) {
      window.alert("Select exactly one item to edit.");
      return;
    }
    setEditId([...selected][0]);
  }

  function tryDelete() {
    if (selected.size === 0) {
      window.alert("Select one or more items to delete.");
      return;
    }
    setDeleteOpen(true);
  }

  async function confirmDelete() {
    const ids = [...selected];
    setDeletePending(true);
    try {
      const result = await deleteEnglishItems(kind, ids);
      if (result?.error) window.alert(result.error);
      else refreshAndClearSelection(() => setDeleteOpen(false));
    } finally {
      setDeletePending(false);
    }
  }

  const ctx: Ctx = {
    kind,
    rows,
    selected,
    toggle,
    toggleAllOnPage,
    clearSelection: () => setSelected(new Set()),
    openAdd: () => setAddOpen(true),
    openBulk: () => setBulkOpen(true),
    tryEdit,
    tryDelete,
  };

  return (
    <EnglishStudyContext.Provider value={ctx}>
      <EnglishStudyTabBar items={tabItems} filters={filters} kind={kind} />
      {children}

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title={addTitle} description={addDescription}>
        <ActionForm
          action={addEnglishItem.bind(null, kind)}
          className="space-y-4"
          resetOnSuccess
          onSuccess={() => refreshAndClearSelection(() => setAddOpen(false))}
        >
          <Field label={label}>
            {kind === "words" ? (
              <input name="text" className="input" placeholder={textPlaceholder} required />
            ) : (
              <textarea name="text" rows={2} className="input" placeholder={textPlaceholder} required />
            )}
          </Field>
          <Field label={meaningLabel} hint={kind === "sentences" ? meaningHint : undefined}>
            {kind === "words" ? (
              <input name="meaning" className="input" placeholder={meaningPlaceholder} required />
            ) : (
              <textarea name="meaning" rows={2} className="input" placeholder={meaningPlaceholder} required />
            )}
          </Field>
          <DialogActions onClose={() => setAddOpen(false)} submit="Add" />
        </ActionForm>
      </Modal>

      <Modal
        open={bulkOpen}
        onClose={() => setBulkOpen(false)}
        title="Add all"
        description={kind === "words" ? "Paste one word per line." : "Paste one sentence per line."}
      >
        <ActionForm
          action={bulkAddEnglish.bind(null, kind)}
          className="space-y-4"
          resetOnSuccess
          onSuccess={() => refreshAndClearSelection(() => setBulkOpen(false))}
        >
          <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5">
            <p className="text-sm font-medium text-slate-700">
              {label} <span className="font-normal text-slate-400">-</span> {meaningLabel}
            </p>
            <p className="mt-1 font-mono text-xs leading-5 text-slate-600">
              {kind === "words"
                ? "apple - a round fruit"
                : "How are you? - 어떻게 지내세요?"}
            </p>
            <p className="mt-1 text-xs text-slate-500">A tab or | can separate the two parts.</p>
          </div>
          <Field label="Entries">
            <textarea
              name="bulk"
              rows={7}
              className="input font-mono text-sm leading-6"
              placeholder={
                kind === "words"
                  ? "apple - a round fruit\nbook - pages bound together"
                  : "How are you? - 어떻게 지내세요?\nNice to meet you. - 만나서 반갑습니다."
              }
              required
            />
          </Field>
          <div className="mt-2 flex justify-end gap-2 border-t border-slate-200 pt-4">
            <button type="button" className="btn btn-secondary" onClick={() => setBulkOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Add all
            </button>
          </div>
        </ActionForm>
      </Modal>

      <Modal
        open={editing != null}
        onClose={() => setEditId(null)}
        title={editTitle}
      >
        {editing && editId != null && (
          <ActionForm
            key={editId}
            action={updateEnglishItem.bind(null, kind, editId)}
            className="space-y-4"
            onSuccess={() => refreshAndClearSelection(() => setEditId(null))}
          >
            <Field label={label}>
              {kind === "words" ? (
                <input name="text" className="input" defaultValue={editing.text} required />
              ) : (
                <textarea name="text" rows={2} className="input" defaultValue={editing.text} required />
              )}
            </Field>
            <Field label={meaningLabel} hint={kind === "sentences" ? meaningHint : undefined}>
              {kind === "words" ? (
                <input name="meaning" className="input" defaultValue={editing.meaning} placeholder={meaningPlaceholder} required />
              ) : (
                <textarea name="meaning" rows={2} className="input" defaultValue={editing.meaning} placeholder={meaningPlaceholder} required />
              )}
            </Field>
            <DialogActions onClose={() => setEditId(null)} submit="Save" />
          </ActionForm>
        )}
      </Modal>

      <Modal
        open={deleteOpen}
        onClose={() => {
          if (!deletePending) setDeleteOpen(false);
        }}
        title="Delete selected"
        description={
          selected.size === 1
            ? "Delete the selected item? This cannot be undone."
            : `Delete ${selected.size} selected items? This cannot be undone.`
        }
      >
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            className="btn btn-secondary"
            disabled={deletePending}
            onClick={() => setDeleteOpen(false)}
          >
            Cancel
          </button>
          <button type="button" className="btn btn-danger" disabled={deletePending} onClick={confirmDelete}>
            Delete
          </button>
        </div>
      </Modal>
    </EnglishStudyContext.Provider>
  );
}

export function useEnglishStudySelection() {
  return useEnglishStudy();
}
