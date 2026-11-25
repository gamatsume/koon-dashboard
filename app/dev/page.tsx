import Link from "next/link";
import { PREVIEWS } from "@/app/dev/previews";
import { devInfo } from "@/lib/devinfo";

export const dynamic = "force-dynamic";

/**
 * コンポーネントリスト。このダッシュボードの作りを、ソースを読んで出す。
 * 手で書き写すと必ず古くなるので、一覧は毎回ファイルから組み立てる。
 * 部品は説明だけでは伝わらないので、見本を実物のまま並べる。
 */

const section =
  "rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900";
const heading = "mb-3 text-base font-semibold text-black dark:text-zinc-50";
const lead = "mb-4 text-sm text-zinc-600 dark:text-zinc-400";
const th =
  "border-b border-zinc-200 px-3 py-2 text-left text-xs font-medium whitespace-nowrap text-zinc-500 dark:border-zinc-800";
const td =
  "border-b border-zinc-100 px-3 py-2 align-top text-zinc-700 dark:border-zinc-800 dark:text-zinc-300";
const mono = "font-mono text-xs text-zinc-800 dark:text-zinc-200";
const badge =
  "rounded-full bg-zinc-100 px-2 py-0.5 text-xs text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300";
const navHead = "mt-3 px-2 pb-1 text-xs font-medium text-zinc-500";
const navLink =
  "block rounded-sm px-2 py-1 text-sm text-zinc-600 hover:bg-zinc-100 hover:text-black dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-50";

/** 回数の帯。どれが定番でどれが一度きりかを、数字だけより早く分からせる */
function Times({ count, max }: { count: number; max: number }) {
  return (
    <span className="flex items-center gap-2">
      <span className="h-1.5 w-16 rounded-full bg-zinc-100 dark:bg-zinc-800">
        <span
          className="block h-1.5 rounded-full bg-zinc-400 dark:bg-zinc-600"
          style={{ width: `${Math.max(4, (count / max) * 100)}%` }}
        />
      </span>
      <span className="text-xs text-zinc-500">{count}</span>
    </span>
  );
}

export default function DevPage() {
  const { readable, components, routes, packages, styles } = devInfo();
  const top = (ns: number[]) => Math.max(1, ...ns);

  return (
    <div className="min-h-screen bg-zinc-50 px-4 py-8 dark:bg-black sm:px-8">
      <div className="mx-auto flex max-w-6xl gap-8">
        {readable && (
          <nav className="hidden w-52 shrink-0 lg:block">
            <div className="sticky top-8">
              <p className="px-2 pb-2 text-xs font-medium text-zinc-500">このページの目次</p>
              <a href="#routes" className={navLink}>
                画面
              </a>
              <p className={navHead}>コンポーネント</p>
              {components.map((piece) => (
                <a key={piece.file} href={`#${piece.name}`} className={navLink}>
                  {piece.name}
                </a>
              ))}
              <p className={navHead}>スタイル</p>
              <a href="#type" className={navLink}>
                文字
              </a>
              <a href="#color" className={navLink}>
                色
              </a>
              <a href="#spacing" className={navLink}>
                余白
              </a>
              <a href="#radius" className={navLink}>
                角丸
              </a>
              <p className={navHead}>そのほか</p>
              <a href="#packages" className={navLink}>
                使っているもの
              </a>
            </div>
          </nav>
        )}

        <div className="min-w-0 flex-1 space-y-6">
          <Link
            href="/"
            className="inline-block text-sm text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
          >
            ← ダッシュボードへ戻る
          </Link>

          <header>
            <h1 className="text-2xl font-semibold tracking-tight text-black dark:text-zinc-50">
              コンポーネントリスト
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
              <section id="routes" className={`${section} scroll-mt-8`}>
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
                              <span className="mt-1 block text-xs text-zinc-500">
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
                <p className="text-sm text-zinc-600 dark:text-zinc-400">
                  <strong>サーバー</strong>はファイルを読んで HTML を作る側、
                  <strong>クライアント</strong>はブラウザで動く側です。
                  クライアントの部品から <code className={mono}>lib/dashboard.ts</code>{" "}
                  の値を import すると、ファイル読み込みがブラウザに混ざって壊れます（型だけなら可）。
                </p>
                <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
                  見本は<strong>実物の部品をその場で動かしたもの</strong>
                  です。押したり送ったりできます。
                  渡している中身は見本用に作ったもので、DB は読んでいません。
                  見本のノートは実在しないので、中のリンクだけは開けません。
                </p>
              </section>

              {components.map((piece) => {
                const preview = PREVIEWS[piece.name];
                return (
                  <section key={piece.file} id={piece.name} className={`${section} scroll-mt-8`}>
                    <div className="flex flex-wrap items-baseline gap-2">
                      <h2 className="text-base font-semibold text-black dark:text-zinc-50">
                        {piece.name}
                      </h2>
                      <span className={badge}>{piece.client ? "クライアント" : "サーバー"}</span>
                      <span className="text-xs text-zinc-500">{piece.lines} 行</span>
                      <span className={`ml-auto ${mono} text-zinc-500`}>{piece.file}</span>
                    </div>

                    <p className="mt-2 text-sm whitespace-pre-line text-zinc-700 dark:text-zinc-300">
                      {piece.summary || "（説明コメントなし）"}
                    </p>

                    <div className="mt-4 rounded-lg border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-black">
                      {preview?.node ?? (
                        <p className="text-sm text-zinc-500">
                          {preview?.note ?? "見本はまだありません。"}
                        </p>
                      )}
                    </div>

                    <p className="mt-2 text-xs text-zinc-500">
                      使っている場所:{" "}
                      {piece.usedBy.length === 0 ? (
                        "どこからも使われていません"
                      ) : (
                        <span className={mono}>{piece.usedBy.join("  ")}</span>
                      )}
                    </p>
                  </section>
                );
              })}

              <section id="type" className={`${section} scroll-mt-8`}>
                <h2 className={heading}>文字（{styles.text.length} 段階）</h2>
                <p className={lead}>
                  ソースに出てくる Tailwind のクラスを数えたものです。
                  回数の多いものが、このダッシュボードの実質の決まりです。
                  段階を使わず px を直に書いたところがあれば、
                  <code className={mono}>（直書き）</code> と付きます。
                </p>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr>
                        <th className={th}>クラス</th>
                        <th className={th}>大きさ</th>
                        <th className={th}>使った回数</th>
                        <th className={th}>見本</th>
                      </tr>
                    </thead>
                    <tbody>
                      {styles.text.map((use) => (
                        <tr key={use.name}>
                          <td className={`${td} ${mono}`}>{use.name}</td>
                          <td className={`${td} whitespace-nowrap text-xs`}>{use.value || "—"}</td>
                          <td className={td}>
                            <Times count={use.count} max={top(styles.text.map((t) => t.count))} />
                          </td>
                          <td className={td}>
                            <span
                              className="text-black dark:text-zinc-50"
                              style={{ fontSize: use.value.split("（")[0] }}
                            >
                              あのイーハトーヴォ
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <h3 className="mt-6 mb-2 text-sm font-semibold text-black dark:text-zinc-50">
                  太さ
                </h3>
                <div className="flex flex-wrap gap-x-6 gap-y-2">
                  {styles.weight.map((use) => (
                    <span key={use.name} className="text-sm">
                      <span
                        className="text-black dark:text-zinc-50"
                        style={{ fontWeight: use.value }}
                      >
                        あのイーハトーヴォ
                      </span>
                      <span className={`ml-2 ${mono} text-zinc-500`}>{use.name}</span>
                      <span className="ml-1 text-xs text-zinc-500">({use.count})</span>
                    </span>
                  ))}
                </div>

                {styles.otherText.length > 0 && (
                  <>
                    <h3 className="mt-6 mb-2 text-sm font-semibold text-black dark:text-zinc-50">
                      字間・行間
                    </h3>
                    <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
                      {styles.otherText.map((use) => (
                        <span key={use.name}>
                          <span className={mono}>{use.name}</span>
                          <span className="ml-1 text-xs text-zinc-500">
                            {use.value || "—"}（{use.count}）
                          </span>
                        </span>
                      ))}
                    </div>
                  </>
                )}

                <p className="mt-6 text-xs text-zinc-500">
                  本文の書体は <code className={mono}>app/globals.css</code> の body で{" "}
                  <code className={mono}>{styles.bodyFont || "（読めませんでした）"}</code>{" "}
                  と決めています。先頭の書体は{" "}
                  <code className={mono}>app/layout.tsx</code>{" "}
                  で読み込んでいるもので、後ろは読めなかったときの控えです。
                  <code className={mono}>font-mono</code>{" "}
                  を付けたところ（ファイル名や URL）には、等幅のほうが当たります。
                </p>
              </section>

              <section id="color" className={`${section} scroll-mt-8`}>
                <h2 className={heading}>色（{styles.colors.length} 色）</h2>
                <p className={lead}>
                  使っている色と、その色をどこに使っているかです。
                  <code className={mono}>bg-amber-900/30</code>{" "}
                  のような透明度つきも、元の色としてまとめています。
                </p>
                <ul className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
                  {styles.colors.map((color) => (
                    <li key={color.name} className="flex items-center gap-3">
                      <span
                        className="h-7 w-7 shrink-0 rounded-sm border border-zinc-300 dark:border-zinc-700"
                        style={{ background: color.value }}
                      />
                      <span className="min-w-0">
                        <span className={`${mono} block`}>{color.name}</span>
                        <span className="block text-xs text-zinc-500">
                          {color.roles.join("・")}（{color.count}）
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
              </section>

              <section id="spacing" className={`${section} scroll-mt-8`}>
                <h2 className={heading}>余白（{styles.spacing.length} 段階）</h2>
                <p className={lead}>
                  <code className={mono}>p-2</code> も <code className={mono}>mt-2</code> も{" "}
                  <code className={mono}>gap-2</code> も同じ「2」の段です。
                  段ごとにまとめて、どこで使っているかを並べています。
                </p>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr>
                        <th className={th}>段</th>
                        <th className={th}>大きさ</th>
                        <th className={th}>使った回数</th>
                        <th className={th}>見本</th>
                        <th className={th}>使っているところ</th>
                      </tr>
                    </thead>
                    <tbody>
                      {styles.spacing.map((step) => (
                        <tr key={step.step}>
                          <td className={`${td} ${mono}`}>…-{step.step}</td>
                          <td className={`${td} whitespace-nowrap text-xs`}>{step.value}</td>
                          <td className={td}>
                            <Times
                              count={step.count}
                              max={top(styles.spacing.map((s) => s.count))}
                            />
                          </td>
                          <td className={td}>
                            <span
                              className="block h-3 rounded-sm bg-zinc-300 dark:bg-zinc-600"
                              style={{ width: step.value.split("（")[0] }}
                            />
                          </td>
                          <td className={`${td} text-xs`}>
                            {step.props.slice(0, 6).join("・")}
                            {step.props.length > 6 && " ほか"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              <section id="radius" className={`${section} scroll-mt-8`}>
                <h2 className={heading}>角丸（{styles.radius.length} 種類）</h2>
                <p className={lead}>
                  カードは <code className={mono}>rounded-xl</code>、ボタンやタグは{" "}
                  <code className={mono}>rounded-full</code> ——
                  というふうに、だいたいの役割ごとに決まっています。
                </p>
                <ul className="flex flex-wrap gap-4">
                  {styles.radius.map((use) => (
                    <li key={use.name} className="w-36">
                      <span
                        className="block h-14 border border-zinc-300 bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800"
                        style={{
                          borderRadius: use.value.startsWith("まるく")
                            ? "9999px"
                            : use.value.split("（")[0],
                        }}
                      />
                      <span className={`${mono} mt-1 block`}>{use.name}</span>
                      <span className="block text-xs text-zinc-500">
                        {use.value}（{use.count}）
                      </span>
                    </li>
                  ))}
                </ul>
              </section>

              <section id="packages" className={`${section} scroll-mt-8`}>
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
    </div>
  );
}
