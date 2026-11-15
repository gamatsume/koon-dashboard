import Link from "next/link";
import { devInfo } from "@/lib/devinfo";

export const dynamic = "force-dynamic";

/**
 * 開発の方へ。このリポジトリの作りを、ソースを読んで出す。
 * 手で書き写すと必ず古くなるので、一覧は毎回ファイルから組み立てる。
 */

const section =
  "rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900";
const heading = "mb-3 text-base font-semibold text-black dark:text-zinc-50";
const th =
  "border-b border-zinc-200 px-3 py-2 text-left text-xs font-medium whitespace-nowrap text-zinc-500 dark:border-zinc-800";
const td =
  "border-b border-zinc-100 px-3 py-2 align-top text-zinc-700 dark:border-zinc-800 dark:text-zinc-300";
const mono = "font-mono text-xs text-zinc-800 dark:text-zinc-200";
const badge =
  "rounded-full bg-zinc-100 px-2 py-0.5 text-[11px] text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300";

export default function DevPage() {
  const { readable, components, routes, packages } = devInfo();

  return (
    <div className="min-h-screen bg-zinc-50 px-4 py-8 dark:bg-black sm:px-8">
      <div className="mx-auto max-w-3xl space-y-6">
        <Link
          href="/"
          className="inline-block text-sm text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
        >
          ← ダッシュボードへ戻る
        </Link>

        <header>
          <h1 className="text-2xl font-semibold tracking-tight text-black dark:text-zinc-50">
            開発の方へ
          </h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            このダッシュボードが何でできているかの一覧です。
            <strong>中身はソースをその場で読んで出しています</strong>
            ので、コードを直せばこのページも変わります。説明文は各ファイルの先頭のコメントです。
          </p>
        </header>

        {!readable ? (
          <section className={section}>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              ソースが見つかりませんでした。このページはリポジトリの中から起動したときだけ出ます。
            </p>
          </section>
        ) : (
          <>
            <section className={section}>
              <h2 className={heading}>画面（{routes.length}）</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr>
                      <th className={th}>URL</th>
                      <th className={th}>ファイル</th>
                      <th className={th}>何をするか</th>
                    </tr>
                  </thead>
                  <tbody>
                    {routes.map((route) => (
                      <tr key={route.file}>
                        <td className={td}>
                          <span className={mono}>{route.url}</span>
                          {route.intercepting && (
                            <span className="mt-1 block text-[11px] text-zinc-500">
                              上に重ねる（モーダル）
                            </span>
                          )}
                        </td>
                        <td className={`${td} ${mono}`}>{route.file}</td>
                        <td className={`${td} whitespace-pre-line`}>{route.summary || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className={section}>
              <h2 className={heading}>コンポーネント（{components.length}）</h2>
              <p className="mb-4 text-sm text-zinc-600 dark:text-zinc-400">
                <strong>サーバー</strong>はファイルを読んで HTML を作る側、
                <strong>クライアント</strong>はブラウザで動く側です。
                クライアントの部品から <code className={mono}>lib/dashboard.ts</code>{" "}
                の値を import すると、ファイル読み込みがブラウザに混ざって壊れます（型だけなら可）。
              </p>
              <ul className="space-y-4">
                {components.map((piece) => (
                  <li
                    key={piece.file}
                    className="border-t border-zinc-100 pt-4 first:border-0 first:pt-0 dark:border-zinc-800"
                  >
                    <div className="flex flex-wrap items-baseline gap-2">
                      <span className="font-semibold text-black dark:text-zinc-50">
                        {piece.name}
                      </span>
                      <span className={badge}>{piece.client ? "クライアント" : "サーバー"}</span>
                      <span className="text-xs text-zinc-500">{piece.lines} 行</span>
                      <span className={`ml-auto ${mono} text-zinc-500`}>{piece.file}</span>
                    </div>
                    <p className="mt-1.5 text-sm whitespace-pre-line text-zinc-700 dark:text-zinc-300">
                      {piece.summary || "（説明コメントなし）"}
                    </p>
                    <p className="mt-1.5 text-xs text-zinc-500">
                      使っている場所:{" "}
                      {piece.usedBy.length === 0 ? (
                        "どこからも使われていません"
                      ) : (
                        <span className={mono}>{piece.usedBy.join("  ")}</span>
                      )}
                    </p>
                  </li>
                ))}
              </ul>
            </section>

            <section className={section}>
              <h2 className={heading}>使っているもの（{packages.length}）</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr>
                      <th className={th}>名前</th>
                      <th className={th}>版</th>
                      <th className={th}>いつ使うか</th>
                      <th className={th}>役割</th>
                    </tr>
                  </thead>
                  <tbody>
                    {packages.map((pkg) => (
                      <tr key={`${pkg.name}-${pkg.dev}`}>
                        <td className={`${td} ${mono}`}>{pkg.name}</td>
                        <td className={`${td} ${mono}`}>{pkg.version}</td>
                        <td className={td}>{pkg.dev ? "開発時だけ" : "動かすとき"}</td>
                        <td className={td}>{pkg.note || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
