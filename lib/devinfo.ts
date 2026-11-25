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

/** 使っているクラス1つぶん。`value` は Tailwind の既定値を引いたもの */
export type StyleUse = { name: string; value: string; count: number };

/** 色1つぶん。同じ色を文字にも背景にも使うので、役割をまとめて持つ */
export type ColorUse = { name: string; value: string; count: number; roles: string[] };

/** 余白の段1つぶん。`p-2` と `mt-2` は同じ段なので、まとめて数える */
export type SpacingStep = { step: string; value: string; count: number; props: string[] };

export type Styles = {
  /** body に当たっている font-family。globals.css に書いてあるものそのまま */
  bodyFont: string;
  text: StyleUse[];
  weight: StyleUse[];
  /** 字間・行間など、大きさと太さ以外の文字まわり */
  otherText: StyleUse[];
  colors: ColorUse[];
  spacing: SpacingStep[];
  radius: StyleUse[];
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
 * Tailwind の既定値は `node_modules/tailwindcss/theme.css` に書いてある。
 * 作った CSS からは「使った分」しか出てこないので、元のほうを読む。
 */
function themeValues(root: string): Map<string, string> {
  const values = new Map<string, string>();
  try {
    const css = fs.readFileSync(path.join(root, "node_modules/tailwindcss/theme.css"), "utf-8");
    for (const m of css.matchAll(/^\s*(--[a-z0-9-]+):\s*([^;]+);/gim)) {
      values.set(m[1], m[2].trim());
    }
  } catch {
    // 読めなければ値なしで名前だけ出す
  }
  return values;
}

/** 並べ替えに使う px の数。`0.75rem（12px）` からも `11px（直書き）` からも拾う */
function pxOf(value: string): number {
  const inner = value.match(/（([\d.]+)px）/);
  if (inner) return Number(inner[1]);
  const plain = value.match(/^([\d.]+)px/);
  return plain ? Number(plain[1]) : 0;
}

/** `0.75rem` を `0.75rem（12px）` のように読みやすくする */
function withPx(value: string): string {
  const m = value.match(/^(-?[\d.]+)rem$/);
  if (!m) return value;
  const px = Number(m[1]) * 16;
  return `${value}（${Number(px.toFixed(2))}px）`;
}

/**
 * コメントを落とす。
 *
 * このファイル自身のように、説明の中にクラス名を書いていることがある。
 * それを数えてしまうと、使っていないクラスが一覧に出る。
 * `//` は `https://` を壊さないよう、直前が `:` でないときだけ落とす。
 */
function withoutComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");
}

/**
 * ソースの中のクラス名を数える。
 *
 * クラス名は文字列の中にしか出てこないので、まず文字列を取り出してから空白で切る。
 * 日本語の本文なども混ざるが、この後の判定で落ちる。
 * `dark:` や `hover:` のような変種は外し、元のクラスとして数える。
 */
function classCounts(sources: string[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const raw of sources) {
    const source = withoutComments(raw);
    for (const m of source.matchAll(/"([^"\\\n]*)"|'([^'\\\n]*)'|`([^`\\]*)`/g)) {
      const text = m[1] ?? m[2] ?? m[3] ?? "";
      for (const raw of text.split(/\s+/)) {
        if (!raw) continue;
        const name = raw.split(":").pop() ?? "";
        if (name) counts.set(name, (counts.get(name) ?? 0) + 1);
      }
    }
  }
  return counts;
}

const TEXT_SIZES = ["xs", "sm", "base", "lg", "xl", "2xl", "3xl", "4xl", "5xl"];
const WEIGHTS = [
  "thin", "extralight", "light", "normal", "medium", "semibold", "bold", "extrabold", "black",
];
const RADII = ["none", "xs", "sm", "md", "lg", "xl", "2xl", "3xl", "4xl", "full"];

/** 余白を書けるプロパティ。`p-2` の `p` の部分 */
const SPACING_PROPS: Record<string, string> = {
  p: "内側",
  px: "内側(左右)",
  py: "内側(上下)",
  pt: "内側(上)",
  pb: "内側(下)",
  pl: "内側(左)",
  pr: "内側(右)",
  m: "外側",
  mx: "外側(左右)",
  my: "外側(上下)",
  mt: "外側(上)",
  mb: "外側(下)",
  ml: "外側(左)",
  mr: "外側(右)",
  gap: "すきま",
  "gap-x": "すきま(横)",
  "gap-y": "すきま(縦)",
  "space-x": "並びの間(横)",
  "space-y": "並びの間(縦)",
};

/** 色を書けるプロパティ。`text-zinc-500` の `text` の部分 */
const COLOR_PROPS: Record<string, string> = {
  text: "文字",
  bg: "背景",
  border: "枠",
  ring: "輪郭",
  divide: "仕切り線",
  outline: "外枠",
  decoration: "下線",
  fill: "図形の塗り",
  stroke: "図形の線",
  shadow: "影",
  placeholder: "下書きの文字",
  accent: "入力部品",
  caret: "入力のカーソル",
};

/** 名前のつかない色。theme.css には載っていない */
const PLAIN_COLORS: Record<string, string> = {
  black: "#000",
  white: "#fff",
  transparent: "透明",
  current: "文字色と同じ",
  inherit: "親と同じ",
};

function emptyStyles(): Styles {
  return { bodyFont: "", text: [], weight: [], otherText: [], colors: [], spacing: [], radius: [] };
}

/** 使っている順ではなく、小さい順・濃い順に並べたいので、並べ方を名前ごとに決める */
function byIndex(order: string[]) {
  return (a: { name: string }, b: { name: string }) =>
    order.indexOf(a.name) - order.indexOf(b.name);
}

export function styleInfo(root: string, sources: string[]): Styles {
  const theme = themeValues(root);
  const counts = classCounts(sources);
  const styles = emptyStyles();

  // body の font-family。Tailwind ではなく素の CSS で当たっている
  try {
    const css = fs.readFileSync(path.join(root, "app/globals.css"), "utf-8");
    styles.bodyFont = css.match(/body\s*\{[^}]*font-family:\s*([^;]+);/)?.[1].trim() ?? "";
  } catch {
    // 読めなければ空のまま
  }

  const colors = new Map<string, ColorUse>();
  const spacing = new Map<string, SpacingStep>();

  for (const [name, count] of counts) {
    // 文字の大きさ。`text-[11px]` のような直書きもそのまま拾う
    const size = name.match(/^text-(.+)$/)?.[1];
    if (size && TEXT_SIZES.includes(size)) {
      styles.text.push({ name, value: withPx(theme.get(`--text-${size}`) ?? ""), count });
      continue;
    }
    const sizePx = name.match(/^text-\[(\d+px)\]$/);
    if (sizePx) {
      styles.text.push({ name, value: `${sizePx[1]}（直書き）`, count });
      continue;
    }

    const weight = name.match(/^font-(.+)$/)?.[1];
    if (weight && WEIGHTS.includes(weight)) {
      styles.weight.push({ name, value: theme.get(`--font-weight-${weight}`) ?? "", count });
      continue;
    }

    // 字間・行間。`leading-6` のような数字は余白と同じ段で、theme.css には載っていない
    const spaced = name.match(/^(tracking|leading)-(.+)$/);
    if (spaced) {
      const [, kind, key] = spaced;
      const steps = key.match(/^\d+(?:\.\d+)?$/);
      const value = steps
        ? withPx(`${Number(steps[0]) * parseFloat(theme.get("--spacing") ?? "0.25rem")}rem`)
        : key === "none" && kind === "leading"
          ? "1"
          : (theme.get(`--${kind}-${key}`) ?? "");
      if (value) {
        styles.otherText.push({ name, value, count });
        continue;
      }
    }

    // 角丸。`rounded-t-lg` のような向き付きも、大きさでまとめる
    const radius = name.match(/^rounded(?:-(?:t|b|l|r|s|e|tl|tr|bl|br|ss|se|es|ee))?(?:-(.+))?$/);
    if (radius) {
      // `rounded` だけのときは sm と同じ大きさ
      const key = radius[1] ?? "sm";
      const direct = key.match(/^\[(\d+px)\]$/);
      if (RADII.includes(key) || direct) {
        const value = direct
          ? `${direct[1]}（直書き）`
          : key === "full"
            ? "まるく（半分の高さ）"
            : key === "none"
              ? "0px"
              : withPx(theme.get(`--radius-${key}`) ?? "");
        styles.radius.push({ name, value, count });
        continue;
      }
    }

    // 余白。段（数字）ごとにまとめる
    const space = name.match(/^(p|px|py|pt|pb|pl|pr|m|mx|my|mt|mb|ml|mr|gap|gap-x|gap-y|space-x|space-y)-(\d+(?:\.\d+)?|px)$/);
    if (space) {
      const [, prop, step] = space;
      const base = theme.get("--spacing") ?? "0.25rem";
      const value =
        step === "px" ? "1px" : withPx(`${Number((Number(step) * parseFloat(base)).toFixed(4))}rem`);
      const found = spacing.get(step) ?? { step, value, count: 0, props: [] };
      found.count += count;
      const label = SPACING_PROPS[prop];
      if (label && !found.props.includes(label)) found.props.push(label);
      spacing.set(step, found);
      continue;
    }

    // 色。`bg-amber-900/30` のような透明度つきは、元の色としてまとめる
    const color = name.match(/^([a-z]+)-([a-z]+)(?:-(\d{2,3}))?(?:\/\d+)?$/);
    if (color) {
      const [, prop, family, shade] = color;
      const role = COLOR_PROPS[prop];
      if (!role) continue;
      const key = shade ? `${family}-${shade}` : family;
      const value = shade ? (theme.get(`--color-${key}`) ?? "") : (PLAIN_COLORS[family] ?? "");
      if (!value) continue; // 色ではないもの（`border-collapse` など）を落とす
      const found = colors.get(key) ?? { name: key, value, count: 0, roles: [] };
      found.count += count;
      if (!found.roles.includes(role)) found.roles.push(role);
      colors.set(key, found);
    }
  }

  styles.text.sort((a, b) => pxOf(a.value) - pxOf(b.value));
  styles.weight.sort(byIndex(WEIGHTS.map((w) => `font-${w}`)));
  styles.otherText.sort((a, b) => a.name.localeCompare(b.name));
  // 角丸は小さい順。`rounded-full` は px にならないので最後に置く
  const radiusOrder = (value: string) => (value.startsWith("まるく") ? Infinity : pxOf(value));
  styles.radius.sort((a, b) => radiusOrder(a.value) - radiusOrder(b.value));
  styles.spacing = [...spacing.values()].sort(
    (a, b) => (a.step === "px" ? 0.1 : Number(a.step)) - (b.step === "px" ? 0.1 : Number(b.step)),
  );
  // 色は、同じ系統をまとめて濃い順に。よく使う系統が先に来るよう、使った回数で系統を並べる
  const familyCount = new Map<string, number>();
  for (const c of colors.values()) {
    const family = c.name.replace(/-\d+$/, "");
    familyCount.set(family, (familyCount.get(family) ?? 0) + c.count);
  }
  styles.colors = [...colors.values()].sort((a, b) => {
    const fa = a.name.replace(/-\d+$/, "");
    const fb = b.name.replace(/-\d+$/, "");
    if (fa !== fb) return (familyCount.get(fb) ?? 0) - (familyCount.get(fa) ?? 0);
    return Number(a.name.split("-")[1] ?? 0) - Number(b.name.split("-")[1] ?? 0);
  });

  return styles;
}
