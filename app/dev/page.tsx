import PageHeader from "@/components/PageHeader";
import type { ReactNode } from "react";
import { PREVIEWS } from "@/app/dev/previews";
import { type TokenUse, devInfo } from "@/lib/devinfo";

export const dynamic = "force-dynamic";

/**
 * コンポーネントリスト。このダッシュボードの作りを、ソースを読んで出す。
 * 手で書き写すと必ず古くなるので、一覧は毎回ファイルから組み立てる。
 * 部品は説明だけでは伝わらないので、見本を実物のまま並べる。
 */

const section =
  "rounded-nf-card border border-nf-outline-variant bg-nf-surface p-5 shadow-nf-level0";
const heading = "mb-3 text-nf-title-lg font-semibold text-nf-on-surface";
const lead = "mb-4 text-nf-body-md text-nf-on-surface";
const th =
  "border-b border-nf-outline-variant px-3 py-2 text-left text-nf-body-sm font-medium whitespace-nowrap text-nf-on-surface-variant";
const td =
  "border-b border-nf-outline-variant px-3 py-2 align-top text-nf-on-surface";
const mono = "font-mono text-nf-body-sm text-nf-on-surface";
const badge =
  "rounded-nf-full bg-nf-surface-container px-2 py-0.5 text-nf-body-sm text-nf-on-surface";
const navHead = "mt-3 px-2 pb-1 text-nf-body-sm font-medium text-nf-on-surface-variant";
const navLink =
  "block rounded-nf-inner px-2 py-1 text-nf-body-md text-nf-on-surface hover:bg-nf-surface-container hover:text-nf-on-surface";

/**
 * トークン1種の表。どんな名前が用意されていて、どこで何回使っているかを並べる。
 * 値はデザインシステムが決めているので、ここでは読むだけ。
 */
function TokenTable({
  tokens,
  valueLabel = "値",
  value = (t: TokenUse) => t.light,
  sample,
}: {
  tokens: TokenUse[];
  valueLabel?: string;
  value?: (token: TokenUse) => string;
  /** 見本の出し方。色なら丸、余白なら帯 */
  sample: (token: TokenUse) => ReactNode;
}) {
  if (tokens.length === 0) return null;
  const max = Math.max(1, ...tokens.map((t) => t.count));

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-nf-body-md">
        <thead>
          <tr>
            <th className={th}>名前</th>
            <th className={th}>{valueLabel}</th>
            <th className={th}>使い方</th>
            <th className={th}>使った回数</th>
            <th className={th}>見本</th>
          </tr>
        </thead>
        <tbody>
          {tokens.map((token) => (
            <tr key={token.name}>
              <td className={`${td} ${mono} whitespace-nowrap`}>{token.name}</td>
              <td className={`${td} whitespace-nowrap text-nf-body-sm`}>{value(token) || "—"}</td>
              <td className={`${td} ${mono} text-nf-body-sm`}>
                {token.roles.length > 0
                  ? token.roles.map((role) => `${role}-${token.name}`).join(" ")
                  : "—"}
              </td>
              <td className={td}>
                {token.count === 0 ? (
                  <span className="text-nf-body-sm text-nf-on-surface-variant">未使用</span>
                ) : (
                  <Times count={token.count} max={max} />
                )}
              </td>
              <td className={td}>{sample(token)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** 回数の帯。どれが定番でどれが一度きりかを、数字だけより早く分からせる */
function Times({ count, max }: { count: number; max: number }) {
  return (
    <span className="flex items-center gap-2">
      <span className="h-1.5 w-16 rounded-nf-full bg-nf-surface-container">
        <span
          className="block h-1.5 rounded-nf-full bg-nf-data"
          style={{ width: `${Math.max(4, (count / max) * 100)}%` }}
        />
      </span>
      <span className="text-nf-body-sm text-nf-on-surface-variant">{count}</span>
    </span>
  );
}

export default function DevPage() {
  const { readable, components, routes, packages, styles } = devInfo();

  return (
    <div className="min-h-screen">
      <PageHeader title="コンポーネントリスト" current="/dev" />
      <main className="page-width flex gap-8 py-nf-component-xl">
        {readable && (
          <nav className="hidden w-52 shrink-0 lg:block">
            <div
              // 見出しが画面上端に貼り付くので、その高さぶん下げる。
              // 高さは AppHeader が実測して <html> に入れる。
              className="sticky"
              style={{
                top: "calc(var(--nf-app-header-height, 3rem) + var(--nf-spacing-component-m))",
              }}
            >
              <p className="px-2 pb-2 text-nf-body-sm font-medium text-nf-on-surface-variant">このページの目次</p>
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
          <p className="text-nf-body-md text-nf-on-surface">
            このダッシュボードが何でできているかの一覧です。
            <strong>中身はソースをその場で読んで出しています</strong>
            ので、コードを直せばこのページも変わります。説明文は各ファイルの先頭のコメントです。
          </p>

          {!readable ? (
            <section className={section}>
              <p className="text-nf-body-md text-nf-on-surface">
                ソースが見つかりませんでした。このページはリポジトリの中から起動したときだけ出ます。
              </p>
            </section>
          ) : (
            <>
              <section id="routes" className={`${section}`}>
                <h2 className={heading}>画面（{routes.length}）</h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-nf-body-md">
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
                              <span className="mt-1 block text-nf-body-sm text-nf-on-surface-variant">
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
                <p className="text-nf-body-md text-nf-on-surface">
                  <strong>サーバー</strong>はファイルを読んで HTML を作る側、
                  <strong>クライアント</strong>はブラウザで動く側です。
                  クライアントの部品から <code className={mono}>lib/dashboard.ts</code>{" "}
                  の値を import すると、ファイル読み込みがブラウザに混ざって壊れます（型だけなら可）。
                </p>
                <p className="mt-2 text-nf-body-md text-nf-on-surface">
                  見本は<strong>実物の部品をその場で動かしたもの</strong>
                  です。押したり送ったりできます。
                  渡している中身は見本用に作ったもので、DB は読んでいません。
                  見本のノートは実在しないので、中のリンクだけは開けません。
                </p>
              </section>

              {components.map((piece) => {
                const preview = PREVIEWS[piece.name];
                return (
                  <section key={piece.file} id={piece.name} className={`${section}`}>
                    <div className="flex flex-wrap items-baseline gap-2">
                      <h2 className="text-nf-title-lg font-semibold text-nf-on-surface">
                        {piece.name}
                      </h2>
                      <span className={badge}>{piece.client ? "クライアント" : "サーバー"}</span>
                      <span className="text-nf-body-sm text-nf-on-surface-variant">{piece.lines} 行</span>
                      <span className={`ml-auto ${mono} text-nf-on-surface-variant`}>{piece.file}</span>
                    </div>

                    <p className="mt-2 text-nf-body-md whitespace-pre-line text-nf-on-surface">
                      {piece.summary || "（説明コメントなし）"}
                    </p>

                    <div className="mt-4 rounded-nf-control border border-nf-outline-variant bg-nf-surface-container-low p-4">
                      {preview?.node ?? (
                        <p className="text-nf-body-md text-nf-on-surface-variant">
                          {preview?.note ?? "見本はまだありません。"}
                        </p>
                      )}
                    </div>

                    <p className="mt-2 text-nf-body-sm text-nf-on-surface-variant">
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

              <section id="type" className={`${section}`}>
                <h2 className={heading}>文字（{styles.text.length}段）</h2>
                <p className={lead}>
                  大きさはデザインシステムが決めています。
                  <code className={mono}>text-</code> の後ろに名前を付けて使います。
                  本文は <code className={mono}>nf-body-md</code>、添え書きは{" "}
                  <code className={mono}>nf-body-sm</code> です。
                </p>
                <TokenTable tokens={styles.text} sample={(t) => (
                  <span style={{ fontSize: t.light.split(" ")[0] }}>あのイーハトーヴォ</span>
                )} />
                <p className="mt-4 text-nf-body-sm text-nf-on-surface-variant">
                  地の文字は <code className={mono}>{styles.bodyFont || "—"}</code> です。
                </p>
              </section>

              <section id="color" className={`${section}`}>
                <h2 className={heading}>色（{styles.colors.length}色）</h2>
                <p className={lead}>
                  色は名前で選びます。明暗の切り替えはデザインシステム側で起きるので、
                  <strong>このアプリに明暗の書き分けはありません</strong>。
                  左の丸がライト、右がダークのときの色です。
                </p>
                <TokenTable
                  tokens={styles.colors}
                  valueLabel="ライト / ダーク"
                  value={(t) => `${t.light} / ${t.dark}`}
                  sample={(t) => (
                    <span className="flex gap-1">
                      <span
                        className="inline-block h-4 w-4 rounded-nf-inner border border-nf-outline-variant"
                        style={{ background: t.light }}
                      />
                      <span
                        className="inline-block h-4 w-4 rounded-nf-inner border border-nf-outline-variant"
                        style={{ background: t.dark }}
                      />
                    </span>
                  )}
                />
              </section>

              <section id="spacing" className={`${section}`}>
                <h2 className={heading}>余白（{styles.spacing.length}段）</h2>
                <p className={lead}>
                  余白も段で決まっています。<code className={mono}>p-</code>{" "}
                  <code className={mono}>gap-</code> <code className={mono}>mt-</code>{" "}
                  などの後ろに名前を付けて使います。
                </p>
                <TokenTable tokens={styles.spacing} sample={(t) => (
                  <span
                    className="inline-block h-3 rounded-nf-inner bg-nf-data"
                    style={{ width: t.light }}
                  />
                )} />
              </section>

              <section id="radius" className={`${section}`}>
                <h2 className={heading}>角丸と影</h2>
                <p className={lead}>
                  角丸は意味で分かれています。カードは{" "}
                  <code className={mono}>nf-card</code>、ボタンなどの操作部品は{" "}
                  <code className={mono}>nf-control</code>、その内側の小片は{" "}
                  <code className={mono}>nf-inner</code> です。
                </p>
                <TokenTable tokens={styles.radius} sample={(t) => (
                  <span
                    className="inline-block h-6 w-10 border-2 border-nf-outline bg-nf-surface-container"
                    style={{ borderRadius: t.light }}
                  />
                )} />
                {styles.shadow.length > 0 && (
                  <>
                    <h3 className="mt-6 mb-2 text-nf-body-md font-semibold text-nf-on-surface">影</h3>
                    <TokenTable tokens={styles.shadow} sample={(t) => (
                      // 影は地と同じ白の上だと見えないので、一段暗い面に載せて見せる
                      <span className="inline-block rounded-nf-inner bg-nf-surface-container p-2">
                        <span
                          className="inline-block h-5 w-9 rounded-nf-inner bg-nf-surface"
                          style={{ boxShadow: t.light }}
                        />
                      </span>
                    )} />
                  </>
                )}
              </section>

              <section id="packages" className={`${section}`}>
                <h2 className={heading}>使っているもの（{packages.length}）</h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-nf-body-md">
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
      </main>
    </div>
  );
}
