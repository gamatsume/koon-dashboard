import { notFound } from "next/navigation";
import PageHeader from "@/components/PageHeader";
import ViewCard from "@/components/ViewCard";
import { decodeSegment, getCategory } from "@/lib/dashboard";

export const dynamic = "force-dynamic";

/** カード1枚を横いっぱいで表示する。表や長い一覧を見やすくするためのページ */
export default async function CategoryPage({
  params,
}: {
  params: Promise<{ folder: string }>;
}) {
  const { folder } = await params;
  const category = getCategory(decodeSegment(folder));
  if (!category) notFound();

  return (
    <div className="min-h-screen">
      <PageHeader title={category.label} />
      <main className="page-width py-nf-component-xl">
        <ViewCard category={category} linkTitle={false} />
      </main>
    </div>
  );
}
