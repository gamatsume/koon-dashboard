import fs from "fs";
import path from "path";

/**
 * 開発者向けの一覧を、このリポジトリのソースから組み立てる。
 *
 * 手で書いた一覧は必ず古くなるので、ファイルをそのまま読んで作る。
 * 読むのはリポジトリの中だけで、DB には触らない。
 */

/** 読みに行く場所。ここに無いものは一覧に出ない */
const SOURCE_DIRS = ["app", "components", "lib"];

export type Piece = {
  name: string;
  /** リポジトリから見た相対パス */
  file: string;
  /** "use client" が付いているか */
  client: boolean;
  /** ファイル先頭の説明コメント。無ければ空 */
  summary: string;
  lines: number;
  /** この部品を import しているファイル */
  usedBy: string[];
};

export type Route = {
  /** 画面の URL。`[folder]` のような動的な区間はそのまま出す */
  url: string;
  file: string;
  /** 他の画面の上に差し込むもの（モーダル）か */
  intercepting: boolean;
  summary: string;
};

export type Package = { name: string; version: string; dev: boolean; note: string };

export type DevInfo = {
  /** ソースが読めたか。配った後のサーバーなどでは読めないことがある */
  readable: boolean;
  components: Piece[];
  routes: Route[];
  packages: Package[];
};

/** 版を上げても変わらない範囲の覚書。知らないものは空にする */
const PACKAGE_NOTES: Record<string, string> = {
  next: "土台。画面もサーバーもこれ",
  react: "画面の組み立て",
  "react-dom": "React を画面に出す部分",
  "gray-matter": "`.md` の frontmatter を読む",
  "react-markdown": "本文を Markdown として出す",
  "remark-gfm": "表やチェックリストなど GitHub 風の記法を足す",
  "date-fns": "日付の計算と書式",
  tailwindcss: "見た目",
  "@tailwindcss/postcss": "Tailwind の組み込み",
  "@tailwindcss/typography": "Markdown 本文の体裁（prose）",
  typescript: "型",
  eslint: "書き方の検査",
  "eslint-config-next": "Next.js 向けの検査の決まり",
};

function repoRoot(): string {
  return process.cwd();
}

function walk(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (/\.tsx?$/.test(entry.name)) out.push(full);
  }
  return out;
}

/** ファイルの前置き。ここに出てくる行は読み飛ばして、その先の説明コメントを探す */
function isPreamble(line: string): boolean {
  return (
    line === "" ||
    line.startsWith("//") ||
    /^["']use client["']/.test(line) ||
    line.startsWith("import ") ||
    // Next.js の `export const dynamic = ...` など、画面の設定が先に来ることがある
    /^export const [A-Za-z0-9_]+ =/.test(line)
  );
}

/**
 * ファイル先頭の説明コメントを取り出す。
 *
 * 前置き（"use client"・import・画面の設定・行コメント）は読み飛ばすが、
 * それ以外の中身が始まったら止める。止めないと、途中にある別の部品の
 * 説明コメントを、ファイルの説明として拾ってしまう。
 */
function leadingDoc(source: string): string {
  const lines = source.split("\n");
  let at = 0;
  let depth = 0; // 複数行の import を1つのまとまりとして飛ばすための括弧の深さ

  while (at < lines.length) {
    const line = lines[at].trim();
    if (depth === 0 && line.startsWith("/**")) break;
    if (depth === 0 && !isPreamble(line)) return "";
    depth += (line.match(/[{(]/g) ?? []).length - (line.match(/[})]/g) ?? []).length;
    at++;
  }
  if (at >= lines.length) return "";

  const body: string[] = [];
  for (; at < lines.length; at++) {
    const line = lines[at].trim();
    if (line === "*/") break;
    const text = line.replace(/^\/\*\*\s?/, "").replace(/\*\/\s*$/, "").replace(/^\*\s?/, "");
    body.push(text.trimEnd());
    if (lines[at].trimEnd().endsWith("*/")) break;
  }
  return body.join("\n").trim();
}

/** `app/view/[folder]/page.tsx` を `/view/[folder]` にする */
function toUrl(relative: string): string {
  const segments = relative
    .split(path.sep)
    .slice(1, -1) // 先頭の app と末尾の page.tsx を落とす
    .filter((s) => !s.startsWith("@")) // 差し込み口（スロット）は URL に出ない
    .map((s) => s.replace(/^\(\.\)/, "")) // 差し込みの印も URL には出ない
    .filter((s) => !/^\(.*\)$/.test(s)); // 振り分けだけのフォルダは URL に出ない
  return `/${segments.join("/")}`;
}

export function devInfo(): DevInfo {
  const root = repoRoot();
  const present = SOURCE_DIRS.filter((d) => fs.existsSync(path.join(root, d)));
  if (present.length === 0) return { readable: false, components: [], routes: [], packages: [] };

  const files = present.flatMap((d) => walk(path.join(root, d)));
  const sources = new Map<string, string>();
  for (const file of files) {
    try {
      sources.set(path.relative(root, file), fs.readFileSync(file, "utf-8"));
    } catch {
      // 読めないファイルは一覧から外す
    }
  }

  const components: Piece[] = [];
  const routes: Route[] = [];

  for (const [relative, source] of sources) {
    const summary = leadingDoc(source);
    const lines = source.split("\n").length;

    if (relative.startsWith(`components${path.sep}`)) {
      const name = path.basename(relative).replace(/\.tsx?$/, "");
      const usedBy = [...sources]
        .filter(([other, text]) => other !== relative && text.includes(`@/components/${name}`))
        .map(([other]) => other)
        .sort();
      components.push({
        name,
        file: relative,
        client: /^\s*["']use client["']/.test(source),
        summary,
        lines,
        usedBy,
      });
    } else if (path.basename(relative) === "page.tsx") {
      routes.push({
        url: toUrl(relative),
        file: relative,
        intercepting: relative.includes("(.)"),
        summary,
      });
    }
  }

  let packages: Package[] = [];
  try {
    const json = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf-8"));
    const pick = (group: Record<string, string> = {}, dev: boolean) =>
      Object.entries(group).map(([name, version]) => ({
        name,
        version,
        dev,
        note: PACKAGE_NOTES[name] ?? "",
      }));
    packages = [...pick(json.dependencies, false), ...pick(json.devDependencies, true)];
  } catch {
    // package.json が読めなくても他は出す
  }

  return {
    readable: true,
    components: components.sort((a, b) => a.name.localeCompare(b.name)),
    routes: routes.sort((a, b) => a.url.localeCompare(b.url) || a.file.localeCompare(b.file)),
    packages,
  };
}
