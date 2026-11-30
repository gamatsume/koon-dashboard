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

/**
 * デザイントークン1つぶん。
 *
 * 見た目の値はデザインシステム（Nature Fusion）が決めているので、
 * 名前と値はそちらから読む。`count` と `roles` はこのアプリ側の使い方。
 */
export type TokenUse = {
  /** トークン名。`nf-surface` のように、クラス名の後半にあたる部分 */
  name: string;
  /** ライトのときの値 */
  light: string;
  /** ダークのときの値。明暗で変わらないものは light と同じ */
  dark: string;
  /** このアプリのソースに出てくる回数。0 なら用意されているが未使用 */
  count: number;
  /** どの使い方で出てくるか。`bg` `text` `border` など */
  roles: string[];
};

export type Styles = {
  /** 使っている Theme の名前。`<html data-theme>` に入っているもの */
  theme: string;
  /** body に当たっている font-family。globals.css に書いてあるものそのまま */
  bodyFont: string;
  colors: TokenUse[];
  text: TokenUse[];
  spacing: TokenUse[];
  radius: TokenUse[];
  shadow: TokenUse[];
};

export type DevInfo = {
  /** ソースが読めたか。配った後のサーバーなどでは読めないことがある */
  readable: boolean;
  components: Piece[];
  routes: Route[];
  packages: Package[];
  styles: Styles;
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
  if (present.length === 0) {
    return { readable: false, components: [], routes: [], packages: [], styles: emptyStyles() };
  }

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
    styles: styleInfo(root, [...sources.values()]),
  };
}

/* ========== 使っている Style ========== */

/**
 * 見た目の値はこのアプリでは決めていない。Nature Fusion の Theme（moss）が持っている。
 * ここではその定義を読んで、「どんな名前が用意されていて、どこで使っているか」を出す。
 *
 * 以前はソースに書かれた Tailwind のクラス名を数えていたが、
 * トークンに寄せたあとは数えても実態が出ないため、定義のほうを読む形に変えた。
 */

const DS_DIR = "node_modules/@nature-fusion/design-system/dist";

/** `<html data-theme>` に入れている Theme。layout.tsx に書いてあるものを読む */
function themeName(root: string): string {
  try {
    const layout = fs.readFileSync(path.join(root, "app/layout.tsx"), "utf-8");
    return layout.match(/data-theme="([a-z]+)"/)?.[1] ?? "";
  } catch {
    return "";
  }
}

/** `--x: value;` をすべて拾う。同じ名前が後から出たら、後のほうが勝つ */
function declarations(css: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const m of css.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;}]+)[;}]/gi)) {
    out.set(m[1], m[2].trim());
  }
  return out;
}

/** セレクタに `pattern` を含むブロックの中身だけを取り出す */
function blocksMatching(css: string, pattern: RegExp): string {
  let out = "";
  for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (pattern.test(m[1])) out += m[2] + "\n";
  }
  return out;
}

/** `var(--x)` をたどって実際の値にする。たどれないものはそのまま返す */
function resolve(value: string, vars: Map<string, string>, depth = 0): string {
  if (depth > 10) return value;
  const m = value.match(/^var\((--[a-z0-9-]+)(?:,\s*([^)]+))?\)$/i);
  if (!m) return value;
  const found = vars.get(m[1]);
  if (found === undefined) return m[2]?.trim() ?? value;
  return resolve(found, vars, depth + 1);
}

/**
 * コメントを落とす。
 * このファイル自身のように、説明の中にクラス名を書いていることがある。
 * それを数えてしまうと、使っていないトークンが「使用中」に出る。
 * `//` は `https://` を壊さないよう、直前が `:` でないときだけ落とす。
 */
function withoutComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");
}

/** Tailwind の名前空間 → そのトークンが使える接頭辞 */
const UTILITY_PREFIXES: Record<string, string[]> = {
  color: ["bg", "text", "border", "divide", "ring", "fill", "stroke", "outline", "shadow"],
  spacing: [
    "p", "px", "py", "pt", "pb", "pl", "pr",
    "m", "mx", "my", "mt", "mb", "ml", "mr",
    "gap", "gap-x", "gap-y", "space-x", "space-y",
    "w", "h", "size", "min-w", "min-h", "max-w", "max-h",
  ],
  text: ["text"],
  radius: ["rounded"],
  shadow: ["shadow"],
  tracking: ["tracking"],
  leading: ["leading"],
  container: ["max-w"],
  font: ["font"],
};

function emptyStyles(): Styles {
  return { theme: "", bodyFont: "", colors: [], text: [], spacing: [], radius: [], shadow: [] };
}

/** `#AABBCC` は見やすいよう大文字に揃える。それ以外はそのまま */
function tidy(value: string): string {
  return /^#[0-9a-f]{3,8}$/i.test(value) ? value.toUpperCase() : value;
}

/**
 * デザインシステムのトークンを読み、このアプリでの使われ方を添えて返す。
 *
 * 値は Theme（moss）のライト・ダークそれぞれで解決する。
 * 読めないとき（配った後のサーバーなど）は空を返し、画面側で出し分ける。
 */
export function styleInfo(root: string, sources: string[]): Styles {
  const theme = themeName(root);

  let bridge = "";
  let tokens = "";
  try {
    bridge = fs.readFileSync(path.join(root, DS_DIR, "tailwind.css"), "utf-8");
    tokens = fs.readFileSync(path.join(root, DS_DIR, "tokens.css"), "utf-8");
  } catch {
    return emptyStyles();
  }

  // 明暗で変わらないもの（参照色・余白・角丸など）と、Mode ごとに変わるもの
  const themeSelector = theme ? new RegExp(`data-theme="${theme}"`) : /:root/;
  const base = declarations(
    blocksMatching(tokens, /^[^@]*:root(?![^,{]*data-mode)/) +
      blocksMatching(tokens, new RegExp(`${themeSelector.source}(?![^,{]*data-mode)`)),
  );
  const forMode = (mode: "light" | "dark") => {
    const vars = new Map(base);
    for (const [k, v] of declarations(
      blocksMatching(tokens, new RegExp(`${themeSelector.source}[^,{]*data-mode="${mode}"`)),
    )) {
      vars.set(k, v);
    }
    return vars;
  };
  const light = forMode("light");
  const dark = forMode("dark");

  // このアプリのソースでの使われ方を数える
  const roles = new Map<string, Map<string, number>>();
  const text = sources.map(withoutComments).join("\n");
  for (const m of text.matchAll(
    /(?<![\w$-])(?:[a-z-]+:)*([a-z]+(?:-[a-z]+)*)-(nf-[a-z0-9-]+)(?![\w-])/g,
  )) {
    const [, util, name] = m;
    const byUtil = roles.get(name) ?? new Map<string, number>();
    byUtil.set(util, (byUtil.get(util) ?? 0) + 1);
    roles.set(name, byUtil);
  }

  const groups: Record<string, TokenUse[]> = {
    color: [], text: [], spacing: [], radius: [], shadow: [],
  };

  // `@theme inline` の中だけを見る。ここに出ている名前がそのままクラス名になる
  const theme_block = bridge.match(/@theme inline \{([\s\S]*?)\n\}/)?.[1] ?? "";
  for (const m of theme_block.matchAll(/--([a-z]+(?:-[a-z]+)*)-(nf-[a-z0-9-]+)\s*:\s*([^;]+);/g)) {
    const [, space, name, source] = m;
    if (!(space in groups)) continue;
    // `--text-nf-body-md--line-height` のような付帯の指定。
    // 名前そのものではないので、別の段として並べない。
    if (name.includes("--")) continue;

    const used = roles.get(name);
    const prefixes = UTILITY_PREFIXES[space] ?? [];
    groups[space].push({
      name,
      light: tidy(resolve(source.trim(), light)),
      dark: tidy(resolve(source.trim(), dark)),
      count: used ? [...used.values()].reduce((a, b) => a + b, 0) : 0,
      roles: used
        ? [...used.keys()].filter((util) => prefixes.includes(util)).sort()
        : [],
    });
  }

  // 使っているものを先に、同じ回数なら名前の順に
  const sorted = (list: TokenUse[]) =>
    list.sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

  return {
    theme,
    bodyFont: bodyFont(root),
    colors: sorted(groups.color),
    text: sorted(groups.text),
    spacing: sorted(groups.spacing),
    radius: sorted(groups.radius),
    shadow: sorted(groups.shadow),
  };
}

/** globals.css の body に書いてある font-family */
function bodyFont(root: string): string {
  try {
    const css = fs.readFileSync(path.join(root, "app/globals.css"), "utf-8");
    const body = css.match(/\bbody\s*\{([\s\S]*?)\}/)?.[1] ?? "";
    return body.match(/font-family:\s*([^;]+);/)?.[1].trim() ?? "";
  } catch {
    return "";
  }
}
