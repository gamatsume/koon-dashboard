"use client";

import { useState } from "react";
// lib/dashboard.ts は fs を使うため、ここから値を import してはいけない。
// 必要なものはサーバー側のページから props で受け取る。
import type { Emphasis, EmphasisOption, ViewOption, ViewType, Width } from "@/lib/dashboard";

/**
 * `_view.md` を組み立てる。
 *
 * どのフォルダに置くかは利用者が決めるので、ここではフォルダを扱わない。
 * アプリは DB に書き込まないため、作るのは中身だけ。
 */

/** 6列ぶんのうち何列を使うか。分数は目安として添える */
const WIDTHS: { value: Width; fraction: string }[] = [
  { value: 1, fraction: "1/6" },
  { value: 2, fraction: "1/3" },
  { value: 3, fraction: "1/2" },
  { value: 4, fraction: "2/3" },
  { value: 5, fraction: "5/6" },
  { value: 6, fraction: "全幅" },
];
const SAFE_KEY = /^[A-Za-z0-9_-]+$/;

const legend = "text-nf-body-sm font-medium text-nf-on-surface-variant";
const button =
  "rounded-nf-full border border-nf-outline bg-nf-surface px-4 py-1.5 text-nf-body-md text-nf-on-surface shadow-nf-level0 transition hover:border-nf-outline";
const code =
  "rounded-nf-inner bg-nf-surface-container px-1 py-0.5 font-mono text-nf-body-sm text-nf-on-surface";

/**
 * クリップボードへ入れる。
 * navigator.clipboard は権限が無いと失敗するので、その場合は選択してコピーする古い方法に落とす。
 */
async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // 続けて代替手段を試す
  }
  try {
    const area = document.createElement("textarea");
    area.value = text;
    area.readOnly = true;
    area.style.cssText = "position:fixed;top:0;left:0;opacity:0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  } catch {
    return false;
  }
}

/** YAML に出せない文字が入っていたら引用符で囲む */
function yamlValue(key: string): string {
  return SAFE_KEY.test(key) ? key : JSON.stringify(key);
}

/** 選んだとおりに書き出す。省略の規則を持ち込むと、選んだ値と中身が食い違って見えるため */
function buildFile(
  view: ViewType,
  width: Width,
  emphasisLabel: string,
  show: string[],
  hidden: boolean,
): string {
  const lines = [`view: ${view}`, `width: ${width}`, `emphasis: ${emphasisLabel}`];
  if (show.length > 0) {
    lines.push("show:");
    for (const key of show) lines.push(`  - ${yamlValue(key)}`);
  }
  if (hidden) lines.push("hidden: true");
  return `---\n${lines.join("\n")}\n---\n`;
}

/** 習慣のひな形の初期値。目印の書き方が分かるように1つずつ例を入れてある */
const DEFAULT_TEMPLATE = `- [ ] ストレッチ
- [ ] 読書を30分
- [ ] 週次レビュー @月
- [ ] 家計の確認 @1`;

/** 作ったファイルの受け取り口。コピーとダウンロード、それに中身の表示 */
function FileBlock({ name, text }: { name: string; text: string }) {
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);

  async function copy() {
    const ok = await copyText(text);
    setCopyFailed(!ok);
    if (!ok) return;
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function download() {
    const url = URL.createObjectURL(new Blob([text], { type: "text/markdown;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
    // すぐ revoke するとダウンロードが中断されることがある
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  }

  return (
    <div className="rounded-nf-card border border-nf-outline-variant bg-nf-surface p-4">
      <div className="flex items-center gap-3">
        <span className="font-mono text-nf-body-sm text-nf-on-surface-variant">{name}</span>
        <button type="button" onClick={copy} className={`ml-auto ${button}`}>
          コピー
        </button>
        <button type="button" onClick={download} className={button}>
          ダウンロード
        </button>
        {copied && <span className="text-nf-body-sm text-nf-on-surface-variant">コピーしました</span>}
      </div>
      {copyFailed && (
        <p className="mt-2 rounded-nf-inner bg-nf-warning-container px-2 py-1 text-nf-body-sm text-nf-on-warning-container">
          コピーできませんでした。下のテキストを選択してコピーしてください。
        </p>
      )}
      <pre className="mt-3 overflow-x-auto rounded-nf-control bg-nf-surface-container p-3 text-nf-body-sm text-nf-on-surface">
        <code>{text}</code>
      </pre>
    </div>
  );
}

export default function ViewSettingsBuilder({
  views,
  emphases,
  pickNote,
}: {
  views: ViewOption[];
  /** 目立たせ方の一覧。名前と説明は lib/dashboard.ts が持つ */
  emphases: EmphasisOption[];
  pickNote: string;
}) {
  const [view, setView] = useState<ViewType>("note");
  const [width, setWidth] = useState<Width>(2);
  const [emphasis, setEmphasis] = useState<Emphasis>("default");
  const [showInput, setShowInput] = useState("");
  const [hidden, setHidden] = useState(false);
  const [template, setTemplate] = useState(DEFAULT_TEMPLATE);

  const show = showInput
    .split(/[,、\s]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const emphasisLabel = emphases.find((e) => e.value === emphasis)?.label ?? emphasis;
  const text = buildFile(view, width, emphasisLabel, show, hidden);

  return (
    <div className="space-y-6">
      <fieldset>
        <legend className={legend}>ビューの種類</legend>
        <div className="mt-2 overflow-hidden rounded-nf-card border border-nf-outline-variant">
          <div className="grid grid-cols-[2.5rem_9rem_1fr_1fr] bg-nf-surface-container px-3 py-2 text-nf-body-sm text-nf-on-surface-variant">
            <span />
            <span>view</span>
            <span>出すノート</span>
            <span>本文の扱い</span>
          </div>
          {views.map((v) => (
            <label
              key={v.type}
              className={`grid cursor-pointer grid-cols-[2.5rem_9rem_1fr_1fr] items-start border-t border-nf-outline-variant px-3 py-2.5 text-nf-body-md transition ${
                view === v.type
                  ? "bg-nf-surface-container"
                  : "bg-nf-surface hover:bg-nf-surface-container-low"
              }`}
            >
              <input
                type="radio"
                name="view"
                value={v.type}
                checked={view === v.type}
                onChange={() => setView(v.type)}
                className="mt-0.5"
              />
              <span className="text-nf-on-surface">
                <span className={code}>{v.type}</span>
                <span className="mt-0.5 block text-nf-body-sm text-nf-on-surface-variant">{v.name}</span>
              </span>
              <span className="text-nf-on-surface">{v.items}</span>
              <span className="text-nf-on-surface">{v.body}</span>
            </label>
          ))}
        </div>
        <p className="mt-2 text-nf-body-sm leading-relaxed text-nf-on-surface-variant">{pickNote}</p>
      </fieldset>

      <fieldset>
        <legend className={legend}>カードの幅</legend>
        <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-2">
          {WIDTHS.map(({ value, fraction }) => (
            <label
              key={value}
              className="flex cursor-pointer items-center gap-1.5 text-nf-body-md text-nf-on-surface"
            >
              <input
                type="radio"
                name="width"
                value={value}
                checked={width === value}
                onChange={() => setWidth(value)}
              />
              {value}
              <span className="text-nf-body-sm text-nf-on-surface-variant">{fraction}</span>
            </label>
          ))}
          <span className="text-nf-body-sm text-nf-on-surface-variant">横は6列ぶん。6で横いっぱい</span>
        </div>
      </fieldset>

      <fieldset>
        <legend className={legend}>カードの目立たせ方</legend>
        <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-2">
          {emphases.map(({ value, label, note }) => (
            <label
              key={value}
              className="flex cursor-pointer items-center gap-1.5 text-nf-body-md text-nf-on-surface"
            >
              <input
                type="radio"
                name="emphasis"
                value={value}
                checked={emphasis === value}
                onChange={() => setEmphasis(value)}
              />
              {label}
              <span className="text-nf-body-sm text-nf-on-surface-variant">{note}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div>
        <label className={legend} htmlFor="show">
          カードに出すプロパティ
        </label>
        <input
          id="show"
          type="text"
          value={showInput}
          onChange={(e) => setShowInput(e.target.value)}
          placeholder="price, renewal"
          className="mt-2 block w-full rounded-nf-inner border border-nf-outline bg-nf-surface px-2 py-1.5 text-nf-body-md text-nf-on-surface"
        />
      </div>

      <label className="flex cursor-pointer items-center gap-2 text-nf-body-md text-nf-on-surface">
        <input type="checkbox" checked={hidden} onChange={(e) => setHidden(e.target.checked)} />
        このカードを出さない
      </label>

      {view === "habit" && (
        <div>
          <label className={legend} htmlFor="template">
            習慣のひな形（_template.md）
          </label>
          <p className="mt-1 text-nf-body-sm text-nf-on-surface-variant">
            毎日の項目を書きます。行末に @月 や @1 を付けると、その曜日・その日だけの項目という目印になります。
            アプリはひな形を読まないので、日々のノートを作るときに該当しない行を消してください。
          </p>
          <textarea
            id="template"
            rows={5}
            value={template}
            onChange={(e) => setTemplate(e.target.value)}
            className="mt-2 block w-full rounded-nf-inner border border-nf-outline bg-nf-surface px-2 py-1.5 font-mono text-nf-body-md text-nf-on-surface"
          />
        </div>
      )}

      <FileBlock name="_view.md" text={text} />
      {view === "habit" && (
        <FileBlock name="_template.md" text={`${template.replace(/\s+$/, "")}\n`} />
      )}
    </div>
  );
}
