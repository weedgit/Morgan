import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { groupSearchHits, searchContent } from "@/lib/search";
import { Card, EmptyState } from "@/components/ui";

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const q = (sp.q ?? "").trim();
  const hits = q.length >= 2 ? await searchContent(user, q) : [];
  const groups = groupSearchHits(hits);

  return (
    <>
      {!q && (
        <p className="text-sm text-slate-500">Use the search box in the tab bar. Enter at least 2 characters.</p>
      )}

      {q.length > 0 && q.length < 2 && (
        <p className="text-sm text-slate-500">Type at least 2 characters to search.</p>
      )}

      {q.length >= 2 && hits.length === 0 && <EmptyState>No results for &ldquo;{q}&rdquo;.</EmptyState>}

      {groups.length > 0 && (
        <div className="space-y-6">
          <p className="text-sm text-slate-500">
            {hits.length} result{hits.length === 1 ? "" : "s"} for &ldquo;{q}&rdquo;
          </p>
          {groups.map(({ group, items }) => (
            <Card key={group} title={group} bodyClassName="p-0">
              <ul className="divide-y divide-neutral-100">
                {items.map((item, i) => (
                  <li key={`${item.href}-${i}`}>
                    <Link href={item.href} className="block px-5 py-3 hover:bg-neutral-50">
                      <p className="text-sm font-medium text-slate-900">{item.title}</p>
                      {item.meta && <p className="mt-0.5 truncate text-xs text-slate-500">{item.meta}</p>}
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
