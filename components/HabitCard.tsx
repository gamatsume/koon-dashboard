"use client";

import { useState } from "react";
import {
  BarChart,
  Button,
  DateGrid,
  Checklist,
  ChecklistItem,
  EmptyState,
  Pager,
  Stat,
  StatGroup,
  Tabs,
} from "@nature-fusion/design-system";
// lib/dashboard.ts は fs を使うため、ここから値を import してはいけない（型だけ）
import type { HabitDay, HabitEntry, HabitStats, HabitTask } from "@/lib/dashboard";

/** 習慣カードの中身。タブで「今日 / 推移 / タスク別」を切り替える */

type Tab = "today" | "trend" | "tasks";

function Summary({ stats }: { stats: HabitStats }) {
  return (
    <StatGroup>
      <Stat size="s" label="連続" value={stats.streak} unit="日" />
      <Stat size="s" label="全部できた日" value={stats.completedDays} unit="日" />
      <Stat size="s" label="記録" value={stats.recordedDays} unit="日" />
    </StatGroup>
  );
}

/**
 * 日ごとの達成。できた数を濃い棒、その日の項目数を薄い棒で重ねる。
 * 棒の高さはどの日も全体の最大に合わせるので、日どうしを見比べられる。
 */
function Bars({ bars }: { bars: HabitDay[] }) {
  if (bars.length === 0) return <EmptyState>記録がありません</EmptyState>;
  const max = Math.max(...bars.map((b) => b.total));
  return (
    <BarChart
      label={`日ごとの達成（直近${bars.length}日）`}
      max={max}
      data={bars.map((bar) => ({
        label: bar.date,
        value: bar.done,
        secondary: bar.total,
      }))}
      format={(value) => `${value}/${max}`}
    />
  );
}

/** 曜日の見出し。月曜はじまり（暦と揃える） */
const WEEK_HEADS = ["月", "火", "水", "木", "金", "土", "日"];

/** マス目に出す週の数。半年ぶんに近く、カードの幅にも収まる */
const WEEKS = 17;

/** 文字の日付をローカル時刻の Date にする。`new Date("2026-11-01")` は UTC 扱いになり1日ずれる */
function toDate(date: string): Date {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function toKey(d: Date): string {
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mm}-${dd}`;
}

/** 達成率に応じた濃さ。記録の無い日と、記録があって0の日は別の色にする */
function fillClass(ratio: number | null): string {
  if (ratio === null) return "bg-nf-surface-container";
  if (ratio >= 1) return "bg-nf-data";
  if (ratio >= 2 / 3) return "bg-nf-data/70";
  if (ratio >= 1 / 3) return "bg-nf-data/45";
  if (ratio > 0) return "bg-nf-data/25";
  return "bg-nf-surface-container-high";
}

/**
 * 直近17週間のマス目。1マスが1日で、できたぶんだけ濃くなる。
 *
 * 暦が「1か月を日付つきで読む」ためのものなのに対し、こちらは
 * 長い期間の続き具合をひと目で見るためのもの。数が多いので押せるようにはしない
 * （119個すべてが Tab で止まると、かえって使いにくくなる）。
 *
 * 行が曜日、列が週。読み上げでも意味が通るよう表として組む。
 */
function Heatmap({ days, todayDate }: { days: HabitEntry[]; todayDate: string }) {
  if (days.length === 0) return null;

  const ratios = new Map(days.map((d) => [d.date, d.total > 0 ? d.done / d.total : 0]));
  const today = toDate(todayDate);
  // 週は月曜はじまり。今日を含む週の日曜が右端にくるようにする
  const end = new Date(today);
  end.setDate(end.getDate() + (6 - ((today.getDay() + 6) % 7)));
  const start = new Date(end);
  start.setDate(start.getDate() - (WEEKS * 7 - 1));

  const cells = Array.from({ length: WEEKS * 7 }, (_, i) => {
    const d = new Date(start);
    d.setDate(d.getDate() + i);
    const key = toKey(d);
    const ratio = ratios.has(key) ? (ratios.get(key) as number) : null;
    return { key, ratio, label: `${d.getMonth() + 1}月${d.getDate()}日` };
  });

  return (
    <div className="-mx-nf-4xs overflow-x-auto px-nf-4xs">
      <table className="border-separate border-spacing-[2px]">
        <caption className="nf-visually-hidden">
          直近{WEEKS}週間の記録。濃いほど、その日の項目を多くできている
        </caption>
        <tbody>
          {WEEK_HEADS.map((head, row) => (
            <tr key={head}>
              <th scope="row" className="nf-visually-hidden">
                {head}曜日
              </th>
              {Array.from({ length: WEEKS }, (_, week) => {
                const cell = cells[row + week * 7];
                const state =
                  cell.ratio === null ? "記録なし" : `${Math.round(cell.ratio * 100)}%`;
                return (
                  <td key={cell.key} className="p-0">
                    <span
                      title={`${cell.label} ${state}`}
                      className={`block h-2.5 w-2.5 rounded-nf-xs ${fillClass(cell.ratio)}`}
                    />
                    <span className="nf-visually-hidden">
                      {cell.label} {state}
                    </span>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Tasks({ tasks, onPick }: { tasks: HabitTask[]; onPick: (text: string) => void }) {
  if (tasks.length === 0) return <EmptyState>記録がありません</EmptyState>;
  return (
    <ul className="divide-y divide-nf-outline-variant">
      {tasks.map((task) => {
        const ratio = task.appeared > 0 ? task.done / task.appeared : 0;
        return (
          <li key={task.text}>
            <button
              type="button"
              onClick={() => onPick(task.text)}
              // 押せる範囲をカードの端まで広げる。負の余白はトークンから作る
              // （Tailwind は var() のトークンに対して負のユーティリティを作らない）
              style={{
                marginInline: "calc(var(--nf-spacing-component-s) * -1)",
                width: "calc(100% + var(--nf-spacing-component-s) * 2)",
              }}
              className="flex items-center gap-nf-component-m rounded-nf-inner px-nf-component-s py-nf-component-s text-left text-nf-body-md transition hover:bg-nf-surface-container"
            >
              <span className="min-w-0 flex-1 truncate text-nf-on-surface">{task.text}</span>
              <span
                title="直近の出番から続けてできている回数"
                className="shrink-0 text-nf-body-sm text-nf-on-surface-variant"
              >
                連続 <span className="font-medium text-nf-on-surface">{task.streak}</span>
              </span>
              <span className="shrink-0 text-nf-body-sm text-nf-on-surface-variant">
                {task.done}/{task.appeared}
              </span>
              <span className="h-1.5 w-16 shrink-0 overflow-hidden rounded-nf-full bg-nf-surface-container">
                <span
                  className="block h-full bg-nf-data"
                  style={{ width: `${Math.round(ratio * 100)}%` }}
                />
              </span>
              <span aria-hidden className="shrink-0 text-nf-on-surface-variant">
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

const MARK_TITLE: Record<Mark, string> = {
  full: "できた",
  part: "一部できた",
  zero: "できなかった",
};

/**
 * 1か月ぶんの暦。中身は Nature Fusion の DateGrid。
 *
 * 日付は文字のまま切り出して渡す。`new Date("2026-11-01")` は UTC 扱いになり、
 * 時差のぶん前の日にずれることがあるため。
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
  const values: Partial<Record<number, Mark>> = {};
  for (const [date, mark] of marks) {
    if (date.startsWith(month)) values[Number(date.slice(8, 10))] = mark;
  }

  return (
    <DateGrid
      year={year}
      month={mon}
      values={values}
      weekStart={1}
      caption={`${monthLabel(month)}の記録`}
      hideCaption
      levelLabels={MARK_TITLE}
      onPickDay={onPick && ((day) => onPick(`${month}-${String(day).padStart(2, "0")}`))}
    />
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

  return (
    <>
      <Button variant="secondary" size="s" onClick={onBack}>
        ← タスク別へ戻る
      </Button>
      <p className="mt-nf-component-m text-nf-body-md font-medium text-nf-on-surface">{task.text}</p>
      <div className="mt-nf-component-xs">
        <StatGroup>
          <Stat size="s" label="連続" value={task.streak} unit="回" />
          <Stat size="s" label="合計" value={`${task.done}/${task.appeared}`} />
        </StatGroup>
      </div>

      {months.length === 0 ? (
        <div className="mt-nf-component-l">
          <EmptyState>記録がありません</EmptyState>
        </div>
      ) : (
        <>
          <div className="mt-nf-component-xl">
            {/* 月どうしの回数を見比べる棒。濃い棒がやった回数、薄い棒が出番の数 */}
            <BarChart
              label="月ごとの回数（濃い棒ができた回数）"
              showLabel
              orientation="horizontal"
              data={months.map(({ month, done, appeared }) => ({
                label: monthLabel(month),
                value: done,
                secondary: appeared,
              }))}
              format={(value) => `${value}回`}
            />
          </div>
          <ul className="mt-nf-component-l space-y-nf-component-xl">
            {months.map(({ month, done, appeared }) => (
              <li key={month}>
                <p className="flex justify-between text-nf-body-sm text-nf-on-surface-variant">
                  <span>{monthLabel(month)}</span>
                  <span>
                    {done}/{appeared}
                  </span>
                </p>
                <MonthCalendar month={month} marks={marks} />
              </li>
            ))}
          </ul>
        </>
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

  /** 暦のマスから日付を選ぶ。記録のある日しか押せない */
  function pick(date: string) {
    const i = days.findIndex((d) => d.date === date);
    if (i < 0) return;
    setAt(i);
    setTab("today");
  }

  const today = (
    <>
      {entry ? (
        <>
          <Pager
            labels={days.map((d) => d.label)}
            index={Math.min(at, days.length - 1)}
            onIndexChange={setAt}
            resetTo={home}
            resetLabel={todayIndex < 0 ? "最新" : "今日"}
            unit="日"
          >
            <span className="text-nf-on-surface-variant">
              {entry.done}/{entry.total} 完了
            </span>
          </Pager>
          {todayIndex < 0 && (
            <p className="mb-nf-component-s text-nf-body-sm text-nf-on-surface-variant">
              今日のノートはまだありません
            </p>
          )}
          <Checklist>
            {entry.items.map((item, i) => (
              <ChecklistItem key={i} done={item.done}>
                {item.text}
              </ChecklistItem>
            ))}
          </Checklist>
        </>
      ) : (
        <EmptyState>記録がありません</EmptyState>
      )}
      <div className="mt-nf-component-xl">
        <Summary stats={stats} />
      </div>
    </>
  );

  const trend = (
    <>
      <Summary stats={stats} />
      <div className="mt-nf-component-xl">
        <Bars bars={stats.bars} />
      </div>
      <p className="mt-nf-component-xl mb-nf-component-s text-nf-body-sm text-nf-on-surface-variant">
        直近{WEEKS}週間（濃いほど、その日の項目を多くできた日）
      </p>
      <Heatmap days={days} todayDate={todayDate} />
      <p className="mt-nf-component-xl mb-nf-component-s text-nf-body-sm text-nf-on-surface-variant">
        カレンダー（○ が全部できた日、薄い ○ は一部。押すとその日の記録へ）
      </p>
      {month === null ? (
        <EmptyState>記録がありません</EmptyState>
      ) : (
        <>
          {/* 月が1つしか無いと Pager は送り先が無いので矢印を出さない。
              そのときも月の名前は要るので、ここで一行として出す */}
          {months.length < 2 ? (
            <p className="mb-nf-component-m flex justify-between text-nf-body-sm text-nf-on-surface-variant">
              <span>{monthLabel(month)}</span>
              <span>
                {monthDone}/{inMonth.length} 日
              </span>
            </p>
          ) : (
            <Pager
              labels={months.map(monthLabel)}
              index={Math.min(monthAt, months.length - 1)}
              onIndexChange={setMonthAt}
              resetLabel={months[0] === todayDate.slice(0, 7) ? "今月" : "最新"}
              unit="月"
            >
              <span className="text-nf-on-surface-variant">
                {monthDone}/{inMonth.length} 日
              </span>
            </Pager>
          )}
          <MonthCalendar month={month} marks={marks} onPick={pick} />
        </>
      )}
    </>
  );

  const tasks = task ? (
    <TaskDetail task={task} days={days} onBack={() => setTaskText(null)} />
  ) : (
    <Tasks tasks={stats.tasks} onPick={setTaskText} />
  );

  return (
    <Tabs
      aria-label="習慣の見かた"
      value={tab}
      onValueChange={(value) => setTab(value as Tab)}
      items={[
        { value: "today", label: "今日", content: today },
        { value: "trend", label: "推移", content: trend },
        { value: "tasks", label: "タスク別", content: tasks },
      ]}
    />
  );
}
