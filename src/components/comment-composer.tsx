"use client";

import { useRef, useState } from "react";

export type MentionMember = { id: number; name: string };

export function CommentComposer({ members }: { members: MentionMember[] }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const [query, setQuery] = useState<string | null>(null);
  const [active, setActive] = useState(0);

  const matches =
    query == null
      ? []
      : members.filter((member) => member.name.toLowerCase().startsWith(query.toLowerCase())).slice(0, 8);

  function syncQuery(value: string, cursor: number) {
    const before = value.slice(0, cursor);
    const match = before.match(/@([A-Za-z0-9._-]*)$/);
    setQuery(match ? match[1] : null);
    setActive(0);
  }

  function insert(name: string) {
    const input = ref.current;
    if (!input) return;
    const cursor = input.selectionStart ?? input.value.length;
    const before = input.value.slice(0, cursor);
    const after = input.value.slice(cursor);
    const match = before.match(/@([A-Za-z0-9._-]*)$/);
    if (!match) return;
    const next = `${before.slice(0, before.length - match[0].length)}@${name} ${after}`;
    input.value = next;
    const place = next.length - after.length;
    input.setSelectionRange(place, place);
    input.focus();
    setQuery(null);
  }

  return (
    <div className="relative">
      {matches.length > 0 ? (
        <ul className="absolute right-0 bottom-full left-0 z-20 mb-1 max-h-40 overflow-y-auto rounded-lg border border-slate-200 bg-white py-1 shadow-lg">
          {matches.map((member, index) => (
            <li key={member.id}>
              <button
                type="button"
                className={`block w-full px-3 py-1.5 text-left text-xs ${index === active ? "bg-brand/10 text-brand" : "text-slate-800 hover:bg-slate-50"}`}
                onMouseDown={(event) => {
                  event.preventDefault();
                  insert(member.name);
                }}
              >
                @{member.name}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <textarea
        ref={ref}
        name="body"
        rows={2}
        required
        className="input min-h-0 w-full resize-y text-xs"
        placeholder="Write a comment. Type @ to name someone."
        onChange={(event) => syncQuery(event.target.value, event.target.selectionStart ?? event.target.value.length)}
        onClick={(event) => syncQuery(event.currentTarget.value, event.currentTarget.selectionStart ?? 0)}
        onKeyUp={(event) => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp" || event.key === "Enter" || event.key === "Escape") return;
          syncQuery(event.currentTarget.value, event.currentTarget.selectionStart ?? 0);
        }}
        onKeyDown={(event) => {
          if (query == null || matches.length === 0) return;
          if (event.key === "ArrowDown") {
            event.preventDefault();
            setActive((index) => (index + 1) % matches.length);
          } else if (event.key === "ArrowUp") {
            event.preventDefault();
            setActive((index) => (index - 1 + matches.length) % matches.length);
          } else if (event.key === "Enter" || event.key === "Tab") {
            event.preventDefault();
            insert(matches[active]?.name ?? matches[0].name);
          } else if (event.key === "Escape") {
            setQuery(null);
          }
        }}
      />
    </div>
  );
}
