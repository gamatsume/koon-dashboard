import { notFound } from "next/navigation";
import NoteView from "@/components/NoteView";
import PageHeader from "@/components/PageHeader";
import { getDbNoteBySlug } from "@/lib/dashboard";

export const dynamic = "force-dynamic";

/** ノート1件の単独ページ。URL を直接開いた場合やリロード時はこちらが出る */
export default async function DbNotePage({
  params,
}: {
  params: Promise<{ slug: string[] }>;
}) {
  const { slug } = await params;
  const note = getDbNoteBySlug(slug);
  if (!note) notFound();

  return (
    <div className="min-h-screen">
      <PageHeader title={note.folder} />
      <main className="page-width py-nf-component-xl">
        <article className="mx-auto max-w-2xl rounded-nf-card border border-nf-outline-variant bg-nf-surface p-nf-component-xl">
          <NoteView note={note} />
        </article>
      </main>
    </div>
  );
}
