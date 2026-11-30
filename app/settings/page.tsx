import Link from "next/link";
import PageHeader from "@/components/PageHeader";
import ViewSettingsBuilder from "@/components/ViewSettingsBuilder";
import { VIEW_PICK_NOTE, emphasisOptions, viewOptions } from "@/lib/dashboard";

export const dynamic = "force-dynamic";

/** `_view.md` を組み立てる画面。どのフォルダに置くかは利用者が決める */
export default function SettingsPage() {
  return (
    <div className="min-h-screen">
      <PageHeader title="_view.md を作る" current="/settings" />
      <main className="page-width py-nf-component-xl">
        <div className="mx-auto max-w-3xl">
          <p className="mb-nf-component-xl text-nf-body-md text-nf-on-surface">
            作ったファイルは、適用したいフォルダに置いてください。置き方や決まりは{" "}
            <Link href="/views" className="text-nf-primary underline">
              表示のしかた
            </Link>{" "}
            にあります。
          </p>
          <ViewSettingsBuilder
            views={viewOptions()}
            emphases={emphasisOptions()}
            pickNote={VIEW_PICK_NOTE}
          />
        </div>
      </main>
    </div>
  );
}
