"use client";

import { Avatar, EmptyState } from "@/components/ui";
import { useEnglishStudySelection } from "./english-study-context";

type Row = {
  id: number;
  text: string;
  meaning: string;
  author: { name: string; avatar: string | null };
};

const ROWS_PER_BLOCK = 20;

const ENTRY_CELL_CLASS: Record<"words" | "sentences", string> = {
  words: "min-w-[12rem] max-w-[14rem]",
  sentences: "min-w-[20rem] max-w-[24rem]",
};

type Props = {
  rows: Row[];
  indexOffset: number;
  kind: "words" | "sentences";
};

function chunkBlocks(items: Row[]): Row[][] {
  const blocks: Row[][] = [];
  for (let i = 0; i < items.length; i += ROWS_PER_BLOCK) {
    blocks.push(items.slice(i, i + ROWS_PER_BLOCK));
  }
  return blocks;
}

function EnglishTableBody({
  rows,
  indexOffset,
  kind,
  admin,
  selection,
}: Props & {
  admin: boolean;
  selection?: ReturnType<typeof useEnglishStudySelection>;
}) {
  if (rows.length === 0) return <EmptyState>Nothing here yet.</EmptyState>;

  const blocks = chunkBlocks(rows);
  const entryCellClass = ENTRY_CELL_CLASS[kind];

  return (
    <div className="overflow-x-auto">
      <table className="table table-english w-max min-w-full">
        <tbody>
          {Array.from({ length: ROWS_PER_BLOCK }, (_, rowIdx) => (
            <tr key={rowIdx}>
              {blocks.flatMap((block, blockIdx) => {
                const row = block[rowIdx];
                const listIndex = blockIdx * ROWS_PER_BLOCK + rowIdx;
                const displayIndex = indexOffset + listIndex + 1;
                const isSelected = row ? (selection?.selected.has(row.id) ?? false) : false;
                const pairDivider = blockIdx < blocks.length - 1 ? "border-r-2 border-neutral-300" : "";

                if (!row) {
                  return [
                    <td key={`${blockIdx}-${rowIdx}-idx`} className="border-r border-neutral-200" />,
                    <td key={`${blockIdx}-${rowIdx}-entry`} className={`${entryCellClass} ${pairDivider}`} />,
                  ];
                }

                return [
                  <td
                    key={`${blockIdx}-${rowIdx}-idx`}
                    className={`w-10 whitespace-nowrap border-r border-neutral-200 text-right tabular-nums text-slate-400 ${isSelected ? "bg-sky-50/80" : ""}`}
                  >
                    {displayIndex}
                  </td>,
                  <td
                    key={`${blockIdx}-${rowIdx}-entry`}
                    className={`align-top ${entryCellClass} ${pairDivider} ${isSelected ? "bg-sky-50/80" : ""}`}
                  >
                    <div className="flex items-start gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="font-medium leading-snug text-slate-900">{row.text}</p>
                        <p className="text-sm leading-snug text-slate-500" lang="ko">{row.meaning}</p>
                      </div>
                      <Avatar
                        name={row.author.name}
                        avatar={row.author.avatar}
                        size={22}
                        alt={row.author.name}
                      />
                      {admin && selection && (
                        <input
                          type="checkbox"
                          className="size-4 shrink-0 rounded border-neutral-300"
                          checked={isSelected}
                          aria-label={`Select ${row.text}`}
                          onChange={() => selection.toggle(row.id)}
                        />
                      )}
                    </div>
                  </td>,
                ];
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function EnglishEntryTableAdmin(props: Props) {
  const selection = useEnglishStudySelection();
  return <EnglishTableBody {...props} admin selection={selection} />;
}

export function EnglishEntryTableMember(props: Props) {
  return <EnglishTableBody {...props} admin={false} />;
}
