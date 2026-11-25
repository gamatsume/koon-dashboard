import type { ReactNode } from "react";
import { format, subDays } from "date-fns";
import CardPager from "@/components/CardPager";
import HabitCard from "@/components/HabitCard";
import NoteView from "@/components/NoteView";
import RefreshButton from "@/components/RefreshButton";
import SortableGrid from "@/components/SortableGrid";
import ThemeToggle from "@/components/ThemeToggle";
import ViewCard from "@/components/ViewCard";
import ViewSettingsBuilder from "@/components/ViewSettingsBuilder";
import {
  type Category,
  type DbNote,
  type ViewType,
  type Width,
  VIEW_PICK_NOTE,
  dayLabel,
  habitStats,
  viewOptions,
} from "@/lib/dashboard";

/**
 * コンポーネントリストに出す見本。部品を実物のまま並べて、見た目を確かめられるようにする。
 *
 * 渡す中身はこのファイルの中だけで作る。DB は読まないので、
 * ノートが1枚も無くても、人の記録が混ざることもなく、同じ見本が出る。
 * 見本のノートは実在しないため、中のリンクは開けない。
 */

const DUMMY =
  "これは見本の文章です。見本の文章は、見た目を確かめるために置いてある仮の文で、内容に意味はありません。";

/** 見本のノート1枚。ファイル名が日付なら、日付つきのノートとして扱われる */
function note(fileName: string, title: string, content: string, extra: Partial<DbNote> = {}): DbNote {
  const date = /^\d{4}-\d{2}-\d{2}$/.test(fileName) ? fileName : null;
  return {
    folder: "見本",
    fileName,
    slug: `見本/${fileName}`,
    title,
    date,
    dateLabel: date ? dayLabel(date) : null,
    source: null,
    url: null,
    meta: {},
    content,
    excerpt: content.split("\n").find((line) => line.trim() !== "") ?? "",
    broken: false,
    ...extra,
  };
}

/** 見本のカード1枚ぶんの設定。`_view.md` を書いたのと同じ状態にする */
function category(view: ViewType, label: string, notes: DbNote[], width: Width = 2): Category {
  return {
    folder: label,
    label,
    settings: { view, hasSettingsFile: true, width, show: [], hidden: false, warnings: [] },
    notes,
  };
}

const ago = (days: number) => format(subDays(new Date(), days), "yyyy-MM-dd");

/**
 * 見本の習慣ノート。今日から遡って作るので、マス目も連続日数も本物と同じ形で出る。
 * 並びは毎回同じにしたいので、乱数ではなく表で持つ。
 */
function habitNotes(): DbNote[] {
  const tasks = ["掃除機をかける", "ストレッチ", "本を10ページ読む"];
  const pattern = [
    [1, 1, 1], [1, 1, 0], [1, 1, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1], [1, 1, 1],
    [1, 1, 1], [1, 0, 0], [1, 1, 1], [1, 1, 1], [0, 1, 0], [1, 1, 1], [1, 1, 1],
  ];
  return pattern.map((row, i) => {
    const date = ago(i);
    const body = tasks.map((text, c) => `- [${row[c] ? "x" : " "}] ${text}`).join("\n");
    return note(date, date, body);
  });
}

const feedNotes = [
  note("きょう読んだ記事", "きょう読んだ記事", DUMMY, { dateLabel: dayLabel(new Date()), source: "見本サイト" }),
  note(ago(1), "昨日のメモ", DUMMY),
  note(ago(3), "少し前のメモ", DUMMY),
];

const checklistNotes = [
  note(
    "やること",
    "やること",
    ["- [x] ごみを出す", "- [ ] 本を返す", "- [ ] 電球を買う"].join("\n"),
  ),
];

const longNote = note("見本のノート", "見本のノート", [
  DUMMY,
  "",
  "## 見出し",
  "",
  "- 箇条書きも出ます",
  "- `コード` や [リンク](https://example.com) も Markdown のまま",
  "",
  "> 引用もこのとおりです。",
].join("\n"), {
  dateLabel: dayLabel(new Date()),
  meta: { tags: ["見本", "開発"], status: "下書き" },
});

/** 送り操作の見本。中身は3日ぶんの短い文 */
const pagerLabels = [0, 1, 2].map((i) => dayLabel(subDays(new Date(), i)));
const pagerPages: ReactNode[] = pagerLabels.map((label) => (
  <p key={label} className="text-sm text-zinc-700 dark:text-zinc-300">
    {label} のページです。{DUMMY}
  </p>
));

/** 並び替えの見本。本番の並びを上書きしないよう、保存先のキーを分けてある */
const gridItems = [
  { id: "見本1", label: "見本1", width: 2 as Width, node: <ViewCard category={category("feed", "見本1", feedNotes)} linkTitle={false} /> },
  { id: "見本2", label: "見本2", width: 2 as Width, node: <ViewCard category={category("checklist", "見本2", checklistNotes)} linkTitle={false} /> },
  { id: "見本3", label: "見本3", width: 2 as Width, node: <ViewCard category={category("note", "見本3", [longNote])} linkTitle={false} /> },
];

/**
 * 部品の名前 → 見本。ここに無い部品は見本なしで出る。
 * `note` は、その部品だけでは出せない理由を書く。
 */
export const PREVIEWS: Record<string, { node?: ReactNode; note?: string }> = {
  CardPager: {
    node: (
      <div className="max-w-md">
        <CardPager labels={pagerLabels} pages={pagerPages} />
      </div>
    ),
  },
  HabitCard: { node: <HabitCard stats={habitStats(habitNotes())} /> },
  Modal: {
    note: "画面に重ねて出るものなので、ここだけでは出せません。ダッシュボードでノートの題名を押すと、この枠で開きます。",
  },
  NoteView: { node: <NoteView note={longNote} /> },
  RefreshButton: { node: <RefreshButton /> },
  SortableGrid: {
    node: <SortableGrid items={gridItems} storageKey="koon-dashboard:dev-sample-order" />,
  },
  ThemeToggle: { node: <ThemeToggle /> },
  ViewCard: {
    node: (
      <div className="grid gap-4 sm:grid-cols-2">
        <ViewCard category={category("feed", "見本のフィード", feedNotes)} linkTitle={false} />
        <ViewCard category={category("checklist", "見本のやること", checklistNotes)} linkTitle={false} />
      </div>
    ),
  },
  ViewSettingsBuilder: {
    node: <ViewSettingsBuilder views={viewOptions()} pickNote={VIEW_PICK_NOTE} />,
  },
};
