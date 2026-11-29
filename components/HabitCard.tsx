"use client";

import { useState } from "react";
import { PagerBar } from "@/components/CardPager";
// lib/dashboard.ts は fs を使うため、ここから値を import してはいけない（型だけ）
import type { HabitDay, HabitEntry, HabitStats, HabitTask } from "@/lib/dashboard";

/** 習慣カードの中身。タブで「今日 / 推移 / タスク別」を切り替える */

type Tab = "today" | "trend" | "tasks";

const TABS: { id: Tab; label: string }[] = [
  { id: "today", label: "今日" },
  { id: "trend", label: "推移" },
  { id: "tasks", label: "タスク別" },
];

const emptyText = "text-sm text-zinc-400";

/** 達成率に応じた濃さ。地色との差が大きいほど達成している */
function fillClass(ratio: number): string {
  if (ratio >= 1) return "bg-zinc-800 dark:bg-zinc-100";
  if (ratio >= 2 / 3) return "bg-zinc-600 dark:bg-zinc-300";
  if (ratio >= 1 / 3) return "bg-zinc-400 dark:bg-zinc-500";
  if (ratio > 0) return "bg-zinc-300 dark:bg-zinc-600";
  return "bg-zinc-200 dark:bg-zinc-700";
}

function Summary({ stats }: { stats: HabitStats }) {
  const entries: [string, string][] = [
    ["連続", `${stats.streak}日`],
    ["全部できた日", `${stats.completedDays}日`],
    ["記録", `${stats.recordedDays}日`],
  ];
  return (
    <dl className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
      {entries.map(([label, value]) => (
        <div key={label} className="flex items-baseline gap-1.5">
          <dt className="text-xs text-zinc-500">{label}</dt>
          <dd className="font-medium text-zinc-800 dark:text-zinc-200">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * 日ごとの積み上げ棒。1マス＝タスク1つで、できたぶんだけ下から埋まる。
 * 高さを揃えるため、どの日もその日の総数ではなく全体の最大に合わせて並べる。
 */
function Bars({ bars }: { bars: HabitDay[] }) {
  if (bars.length === 0) return <p className={emptyText}>記録がありません</p>;
  const max = Math.max(...bars.map((b) => b.total));

  return (
    <div className="-mx-1 overflow-x-auto px-1">
      <div className="flex items-end gap-0.5">
        {bars.map((bar) => (
          <div
            key={bar.date}
            title={`${bar.date} ${bar.done}/${bar.total}`}
            className="flex flex-col-reverse gap-0.5"
          >
            {Array.from({ length: max }, (_, i) => {
              const within = i < bar.total;
              const done = i < bar.done;
              return (
                <div
                  key={i}
                  className={`h-2.5 w-3 rounded-xs ${
                    !within
                      ? "bg-transparent"
                      : done
                        ? "bg-zinc-800 dark:bg-zinc-100"
                        : "bg-zinc-200 dark:bg-zinc-700"
                  }`}
                />
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

function Tasks({ tasks, onPick }: { tasks: HabitTask[]; onPick: (text: string) => void }) {
  if (tasks.length === 0) return <p className={emptyText}>記録がありません</p>;
  return (
    <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
      {tasks.map((task) => {
        const ratio = task.appeared > 0 ? task.done / task.appeared : 0;
        return (
          <li key={task.text}>
            <button
              type="button"
              onClick={() => onPick(task.text)}
              className="-mx-2 flex w-[calc(100%+1rem)] items-center gap-3 rounded-sm px-2 py-2 text-left text-sm transition hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              <span className="min-w-0 flex-1 truncate text-zinc-800 dark:text-zinc-200">
                {task.text}
              </span>
              <span
                title="直近の出番から続けてできている回数"
                className="shrink-0 text-xs text-zinc-500"
              >
                連続{" "}
                <span className="font-medium text-zinc-800 dark:text-zinc-200">{task.streak}</span>
              </span>
              <span className="shrink-0 text-xs text-zinc-500">
                {task.done}/{task.appeared}
              </span>
              <span className="h-1.5 w-16 shrink-0 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-700">
                <span
                  className={`block h-full ${fillClass(ratio)}`}
                  style={{ width: `${Math.round(ratio * 100)}%` }}
                />
              </span>
              <span aria-hidden className="shrink-0 text-zinc-400">
                ›
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

type HabitMonth = { month: string; done: number; appeared: number };

/**
 * 暦のマス1つの印。`full` は丸、`part` は薄い丸、`zero` は印なし。
 * 記録も出番も無い日は Map に入れない（印なしと区別するため）。
 */
type Mark = "full" | "part" | "zero";

/** 日ごとの印。その日の項目を全部できていれば `full`、一部なら `part` */
function dayMarks(days: HabitEntry[]): Map<string, Mark> {
  const marks = new Map<string, Mark>();
  for (const day of days) {
    const ratio = day.total > 0 ? day.done / day.total : 0;
    marks.set(day.date, ratio >= 1 ? "full" : ratio > 0 ? "part" : "zero");
  }
  return marks;
}

/** 記録のある月。新しい月が先 */
function monthsIn(days: HabitEntry[]): string[] {
  return [...new Set(days.map((d) => d.date.slice(0, 7)))].sort((a, b) => b.localeCompare(a));
}

/** タスク1つの「出番のあった日 → できたか」。出番の無い日は入らない */
function marksOf(days: HabitEntry[], text: string): Map<string, Mark> {
  const marks = new Map<string, Mark>();
  for (const day of days) {
    const item = day.items.find((i) => i.text === text);
    if (item) marks.set(day.date, item.done ? "full" : "zero");
  }
  return marks;
}

/** 月ごとにまとめる。新しい月が上 */
function monthsOf(marks: Map<string, Mark>): HabitMonth[] {
  const byMonth = new Map<string, HabitMonth>();
  for (const [date, mark] of marks) {
    const month = date.slice(0, 7);
    const found = byMonth.get(month) ?? { month, done: 0, appeared: 0 };
    found.appeared++;
    if (mark === "full") found.done++;
    byMonth.set(month, found);
  }
  return [...byMonth.values()].sort((a, b) => b.month.localeCompare(a.month));
}

const WEEK_HEADS = ["月", "火", "水", "木", "金", "土", "日"];

const MARK_TITLE: Record<Mark, string> = {
  full: "できた",
  part: "一部できた",
  zero: "できなかった",
};

/**
 * 1か月ぶんの暦。できた日に ○ を置き、それ以外は日付を薄く出す。
 *
 * 日付の組み立てはローカル時刻の Date で行う。文字列から起こすと UTC 扱いになり、
 * 月のはじめの曜日が1日ずれることがあるため。
 */
function MonthCalendar({
  month,
  marks,
  onPick,
}: {
  month: string;
  marks: Map<string, Mark>;
  /** 渡すと、印のある日を押してその日の記録へ飛べる */
  onPick?: (date: string) => void;
}) {
  const [year, mon] = month.split("-").map(Number);
  // 月曜はじまりに合わせた先頭の空き
  const lead = (new Date(year, mon - 1, 1).getDay() + 6) % 7;
  const total = new Date(year, mon, 0).getDate();
  const cell = "flex h-7 items-center justify-center text-xs";

  return (
    <div className="mt-1.5 grid grid-cols-7 text-center">
      {WEEK_HEADS.map((head) => (
        <span key={head} className={`${cell} text-zinc-400`}>
          {head}
        </span>
      ))}
      {Array.from({ length: lead }, (_, i) => (
        <span key={`lead-${i}`} />
      ))}
      {Array.from({ length: total }, (_, i) => {
        const day = i + 1;
        const date = `${month}-${String(day).padStart(2, "0")}`;
        const mark = marks.get(date);
        const title = `${mon}月${day}日 ${mark ? MARK_TITLE[mark] : "記録なし"}`;
        const body =
          mark === "full" || mark === "part" ? (
            // ○ の文字は小さいと線が細って消えるため、丸は CSS で描く
            <span
              className={`h-3 w-3 rounded-full border-2 ${
                mark === "full"
                  ? "border-zinc-700 dark:border-zinc-200"
                  : "border-zinc-400 dark:border-zinc-500"
              }`}
            />
          ) : (
            <span className={mark ? "text-zinc-400" : "text-zinc-300 dark:text-zinc-700"}>
              {day}
            </span>
          );

        return onPick && mark ? (
          <button
            key={day}
            type="button"
            title={title}
            aria-label={title}
            onClick={() => onPick(date)}
            className={`${cell} rounded-sm transition hover:bg-zinc-100 dark:hover:bg-zinc-800`}
          >
            {body}
          </button>
        ) : (
          <span key={day} title={title} className={cell}>
            {body}
          </span>
        );
      })}
    </div>
  );
}

/** `2026-11` を `2026年11月` にする。文字のまま扱うので時差の影響を受けない */
function monthLabel(month: string): string {
  const [year, mon] = month.split("-");
  return `${year}年${Number(mon)}月`;
}

/** タスク1つぶんの詳しい成績。月ごとに何回やったかを見る */
function TaskDetail({
  task,
  days,
  onBack,
}: {
  task: HabitTask;
  days: HabitEntry[];
  onBack: () => void;
}) {
  const marks = marksOf(days, task.text);
  const months = monthsOf(marks);
  // 棒は月どうしで比べたいので、回数そのものの最大に合わせる
  const max = Math.max(1, ...months.map((m) => m.appeared));

  return (
    <>
      {/* 文字だけだと戻る口だと気づけないので、枠と地色を付けてボタンらしく出す */}
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 rounded-full border border-zinc-300 bg-white px-3 py-1 text-sm text-zinc-700 shadow-sm transition hover:border-zinc-400 hover:bg-zinc-50 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:border-zinc-500 dark:hover:bg-zinc-700"
      >
        <span aria-hidden>←</span>
        タスク別へ戻る
      </button>
      <p className="mt-3 text-sm font-medium text-zinc-800 dark:text-zinc-200">{task.text}</p>
      <dl className="mt-1 flex flex-wrap gap-x-5 gap-y-1 text-sm">
        {(
          [
            ["連続", `${task.streak}回`],
            ["合計", `${task.done}/${task.appeared}`],
          ] as [string, string][]
        ).map(([label, value]) => (
          <div key={label} className="flex items-baseline gap-1.5">
            <dt className="text-xs text-zinc-500">{label}</dt>
            <dd className="font-medium text-zinc-800 dark:text-zinc-200">{value}</dd>
          </div>
        ))}
      </dl>

      <p className="mt-4 mb-1 text-xs text-zinc-500">月ごと（○ ができた日。濃い棒がやった回数）</p>
      {months.length === 0 ? (
        <p className={emptyText}>記録がありません</p>
      ) : (
        <ul className="space-y-4">
          {months.map(({ month, done, appeared }) => (
            <li key={month}>
              <div className="flex items-center gap-2">
                <span className="w-20 shrink-0 text-xs text-zinc-500">{monthLabel(month)}</span>
                <span
                  title={`${appeared}回のうち${done}回`}
                  className="relative h-2 flex-1 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800"
                >
                  <span
                    className="absolute inset-y-0 left-0 bg-zinc-300 dark:bg-zinc-600"
                    style={{ width: `${(appeared / max) * 100}%` }}
                  />
                  <span
                    className="absolute inset-y-0 left-0 bg-zinc-800 dark:bg-zinc-100"
                    style={{ width: `${(done / max) * 100}%` }}
                  />
                </span>
                <span className="w-12 shrink-0 text-right text-xs text-zinc-700 dark:text-zinc-300">
                  {done}/{appeared}
                </span>
              </div>
              <MonthCalendar month={month} marks={marks} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export default function HabitCard({ stats }: { stats: HabitStats }) {
  const { days, todayDate } = stats;
  // 記録のある日の中での今日の位置。今日のノートがまだ無ければ -1
  const todayIndex = days.findIndex((d) => d.date === todayDate);
  // 今日が無いときは一番新しい記録を開く。カードが空のままになるのを避けるため
  const home = todayIndex < 0 ? 0 : todayIndex;

  // 暦に出す月。新しい月が先なので 0 が最新
  const months = monthsIn(days);

  const [tab, setTab] = useState<Tab>("today");
  const [at, setAt] = useState(home);
  const [monthAt, setMonthAt] = useState(0);
  // 開いているタスクは名前で覚える。記録が変わって消えていたら一覧に戻す
  const [taskText, setTaskText] = useState<string | null>(null);
  const task = stats.tasks.find((t) => t.text === taskText) ?? null;

  const entry = days[Math.min(at, days.length - 1)] ?? null;

  const month = months[Math.min(monthAt, months.length - 1)] ?? null;
  const marks = dayMarks(days);
  const inMonth = month ? days.filter((d) => d.date.startsWith(month)) : [];
  const monthDone = inMonth.filter((d) => marks.get(d.date) === "full").length;

  /** マス目から日付を選ぶ。記録のある日しか押せない */
  function pick(date: string) {
    const i = days.findIndex((d) => d.date === date);
    if (i < 0) return;
    setAt(i);
    setTab("today");
  }

  return (
    <>
      <div className="mb-3 flex gap-1">
        {TABS.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            aria-pressed={tab === id}
            className={`rounded-full px-2.5 py-0.5 text-xs transition ${
              tab === id
                ? "bg-zinc-200 font-medium text-zinc-800 dark:bg-zinc-700 dark:text-zinc-100"
                : "text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "today" && (
        <>
          {entry ? (
            <>
              <PagerBar
                labels={days.map((d) => d.label)}
                index={Math.min(at, days.length - 1)}
                onIndex={setAt}
                resetTo={home}
                resetLabel={todayIndex < 0 ? "最新" : "今日"}
                unit="日"
              >
                <span className="text-zinc-500">
                  {entry.done}/{entry.total} 完了
                </span>
              </PagerBar>
              {todayIndex < 0 && (
                <p className="mb-2 text-xs text-zinc-400">今日のノートはまだありません</p>
              )}
              <ul className="space-y-1.5">
                {entry.items.map((item, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm">
                    <span aria-hidden className="mt-0.5">
                      {item.done ? "☑" : "☐"}
                    </span>
                    <span
                      className={
                        item.done
                          ? "text-zinc-400 line-through dark:text-zinc-600"
                          : "text-zinc-800 dark:text-zinc-200"
                      }
                    >
                      {item.text}
                    </span>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className={emptyText}>記録がありません</p>
          )}
          <div className="mt-4">
            <Summary stats={stats} />
          </div>
        </>
      )}

      {tab === "trend" && (
        <>
          <Summary stats={stats} />
          <p className="mt-4 mb-1 text-xs text-zinc-500">日ごとの達成（直近{stats.bars.length}日）</p>
          <Bars bars={stats.bars} />
          <p className="mt-4 mb-2 text-xs text-zinc-500">
            カレンダー（○ が全部できた日、薄い ○ は一部。押すとその日の記録へ）
          </p>
          {month === null ? (
            <p className={emptyText}>記録がありません</p>
          ) : (
            <>
              {/* 月が1つしか無いと PagerBar は送り先が無いので出ない。
                  そのときは月の名前が消えてしまうため、代わりの1行を出す */}
              {months.length < 2 ? (
                <p className="mb-3 flex justify-between text-xs text-zinc-500">
                  <span>{monthLabel(month)}</span>
                  <span>
                    {monthDone}/{inMonth.length} 日
                  </span>
                </p>
              ) : (
                <PagerBar
                  labels={months.map(monthLabel)}
                  index={Math.min(monthAt, months.length - 1)}
                  onIndex={setMonthAt}
                  resetLabel={months[0] === todayDate.slice(0, 7) ? "今月" : "最新"}
                  unit="月"
                >
                  <span className="text-zinc-500">
                    {monthDone}/{inMonth.length} 日
                  </span>
                </PagerBar>
              )}
              <MonthCalendar month={month} marks={marks} onPick={pick} />
            </>
          )}
        </>
      )}

      {tab === "tasks" &&
        (task ? (
          <TaskDetail task={task} days={days} onBack={() => setTaskText(null)} />
        ) : (
          <Tasks tasks={stats.tasks} onPick={setTaskText} />
        ))}
    </>
  );
}
