import { DashboardGrid } from "@nature-fusion/design-system";
import PageHeader from "@/components/PageHeader";
import ViewCard from "@/components/ViewCard";
import { listCategories, todayLabel } from "@/lib/dashboard";

/** ダッシュボード本体。DB 直下のフォルダをカードとして並べる */

export const dynamic = "force-dynamic";

export default function Dashboard() {
  const categories = listCategories();

  return (
    <div className="min-h-screen">
      <PageHeader
        title="ダッシュボード"
        subtitle={todayLabel()}
        current="/"
        refresh
      />
      <main className="page-width py-nf-component-xl">
        {categories.length === 0 ? (
          <p className="text-nf-body-sm text-nf-on-surface-variant">
            カードになるフォルダがありません。DB（<code>DASHBOARD_DB_PATH</code>
            ）の直下にフォルダを作り、<code>.md</code> を置いてください。
          </p>
        ) : (
          <DashboardGrid
            storageKey="koon-dashboard:card-order"
            items={categories.map((category) => ({
              id: category.folder,
              label: category.label,
              span: category.settings.width,
              node: <ViewCard category={category} />,
            }))}
          />
        )}
      </main>
    </div>
  );
}
