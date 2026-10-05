import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { ActionForm } from "@/components/forms";
import { Card, Field, PageHeader } from "@/components/ui";
import { updateEnglishItem } from "../../actions";

export default async function EditEnglishPage({ params }: { params: Promise<{ kind: string; id: string }> }) {
  await requireAdmin();
  const { kind: rawKind, id } = await params;
  const kind = rawKind === "sentences" ? "sentences" : rawKind === "words" ? "words" : null;
  if (!kind) notFound();

  const item =
    kind === "words"
      ? await prisma.word.findUnique({ where: { id: Number(id) } }).then((w) => w && { text: w.word, meaning: w.meaning })
      : await prisma.sentence
          .findUnique({ where: { id: Number(id) } })
          .then((s) => s && { text: s.sentence, meaning: s.translation });
  if (!item) notFound();

  return (
    <>
      <PageHeader title={`Edit ${kind === "words" ? "word" : "sentence"}`} />
      <Card className="max-w-2xl">
        <ActionForm action={updateEnglishItem.bind(null, kind, Number(id))} className="space-y-4">
          <Field label={kind === "words" ? "Word" : "Sentence"}>
            <textarea name="text" rows={2} className="input" defaultValue={item.text} required />
          </Field>
          <Field label={kind === "words" ? "Meaning" : "Translation"} hint={kind === "words" ? "뜻" : "번역"}>
            <textarea name="meaning" rows={2} className="input" defaultValue={item.meaning} required />
          </Field>
          <div className="flex justify-end gap-2 border-t border-slate-200 pt-4">
            <Link href={`/study/english?tab=${kind}`} className="btn btn-secondary">Back</Link>
            <button type="submit" className="btn btn-primary">Save</button>
          </div>
        </ActionForm>
      </Card>
    </>
  );
}
