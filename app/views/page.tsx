import Link from "next/link";
import PageHeader from "@/components/PageHeader";
import { ROLE_KEYS, VIEW_PICK_NOTE, viewOptions } from "@/lib/dashboard";

export const dynamic = "force-dynamic";

/**
 * 表示のしかた。読むためのページで、ここでは何も設定しない。
 * 設定は /settings で行う。
 */

const section =
  "rounded-nf-card border border-nf-outline-variant bg-nf-surface p-5 shadow-nf-level0";
const heading = "mb-3 text-nf-title-lg font-semibold text-nf-on-surface";
const th =
  "border-b border-nf-outline-variant px-3 py-2 text-left text-nf-body-sm font-medium whitespace-nowrap text-nf-on-surface-variant";
const td =
  "border-b border-nf-outline-variant px-3 py-2 align-top text-nf-on-surface";

function C({ children }: { children: string }) {
  return (
    <code className="rounded-nf-inner bg-nf-surface-container px-1 py-0.5 font-mono text-nf-body-sm text-nf-on-surface">
      {children}
    </code>
  );
}

export default function ViewsPage() {
  const views = viewOptions();

  return (
    <div className="min-h-screen">
      <PageHeader title="表示のしかた" current="/views" />
      <main className="page-width py-nf-component-xl">
        <div className="mx-auto max-w-3xl space-y-nf-component-xl">
          <p className="text-nf-body-md text-nf-on-surface">
            ノートがダッシュボードにどう出るかの決まりです。実際に設定するには{" "}
            <Link href="/settings" className="text-nf-primary underline">
              設定
            </Link>{" "}
            へ。
          </p>

          <section className={section}>
            <h2 className={heading}>1. フォルダ = カード1枚</h2>
            <ul className="list-disc space-y-1.5 pl-5 text-nf-body-md text-nf-on-surface">
              <li>
                データフォルダ直下のフォルダ1つが、カード1枚になります。
                <strong>フォルダ名がそのままカードの見出し</strong>です。
              </li>
              <li>
                フォルダの中の <C>.md</C> を読みます。<strong>下のフォルダもたどります</strong>。
                <C>過去/</C> のような入れ物に古いノートを移しても、カードや集計から外れません。
              </li>
              <li>
                <C>README.md</C> と、<C>_</C> で始まる <C>.md</C>（<C>_view.md</C>・
                <C>_template.md</C> など）はノートとして扱いません。
              </li>
              <li>
                名前が <C>_</C> <C>.</C>{" "}
                で始まるフォルダは、カードにもなりませんし、たどる先にもなりません（
                <C>_下書き/</C> のように、出したくないノートの置き場に使えます）。
                <C>.md</C> が1つも無いフォルダもカードになりません。
              </li>
            </ul>
          </section>

          <section className={section}>
            <h2 className={heading}>
              2. 表示方法は <C>_view.md</C> で決まる
            </h2>
            <p className="mb-3 text-nf-body-md text-nf-on-surface">
              フォルダに <C>_view.md</C> を置き、プロパティで指定します。
              <strong>無ければ「メモ」</strong>です。
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-nf-body-md">
                <thead>
                  <tr>
                    <th className={th}>プロパティ</th>
                    <th className={th}>意味</th>
                    <th className={th}>既定</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className={td}>
                      <C>view</C>
                    </td>
                    <td className={td}>ビューの種類（下表）</td>
                    <td className={td}>
                      <C>note</C>（メモ）
                    </td>
                  </tr>
                  <tr>
                    <td className={td}>
                      <C>width</C>
                    </td>
                    <td className={td}>カードの幅 1〜6（横は6列ぶん。6で横いっぱい）</td>
                    <td className={td}>種類ごと</td>
                  </tr>
                  <tr>
                    <td className={td}>
                      <C>emphasis</C>
                    </td>
                    <td className={td}>
                      カードの目立たせ方。<C>目立たせる</C> / <C>ふつう</C> / <C>控えめ</C>。
                      毎朝まず見るものを <C>目立たせる</C> にすると、緑の線が付いて見出しが大きくなります。
                      <C>控えめ</C> は枠が消えます
                    </td>
                    <td className={td}>
                      <C>ふつう</C>
                    </td>
                  </tr>
                  <tr>
                    <td className={td}>
                      <C>show</C>
                    </td>
                    <td className={td}>カードに出すプロパティ名</td>
                    <td className={td}>出さない</td>
                  </tr>
                  <tr>
                    <td className={td}>
                      <C>hidden</C>
                    </td>
                    <td className={td}>
                      <C>true</C> でカードを出さない
                    </td>
                    <td className={td}>出す</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <section className={section}>
            <h2 className={heading}>3. ビューの種類</h2>
            <p className="mb-3 text-nf-body-md text-nf-on-surface">
              7種類です。<C>view: checklist</C> でも <C>view: チェックリスト</C> でも書けます。
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-nf-body-md">
                <thead>
                  <tr>
                    <th className={th}>view</th>
                    <th className={th}>出すノート</th>
                    <th className={th}>本文の扱い</th>
                    <th className={th}>既定の幅</th>
                  </tr>
                </thead>
                <tbody>
                  {views.map((v) => (
                    <tr key={v.type}>
                      <td className={td}>
                        <C>{v.type}</C>
                        <div className="mt-0.5 text-nf-body-sm text-nf-on-surface-variant">{v.name}</div>
                      </td>
                      <td className={td}>{v.items}</td>
                      <td className={td}>{v.body}</td>
                      <td className={td}>{v.defaultWidth}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-nf-body-md text-nf-on-surface">
              <strong>
                本文が全文出るのは <C>document</C> と <C>quote</C> だけ
              </strong>
              です。ここが一番つまずきやすい点です。
            </p>
            <p className="mt-2 text-nf-body-md leading-relaxed text-nf-on-surface">
              {VIEW_PICK_NOTE}
            </p>
            <p className="mt-2 text-nf-body-md leading-relaxed text-nf-on-surface">
              <C>document</C> と <C>habit</C> は<strong>1枚ずつ出すカード</strong>です。カードの上の ‹ ›
              で前後のノートに送れ、一覧から選んで飛ぶこともできます。送る先はフォルダに実際にあるノートなので、
              記録の無い日は飛ばされます。<C>habit</C> は推移タブの暦の日を押しても、その日の記録へ飛べます。
            </p>
          </section>

          <section className={section}>
            <h2 className={heading}>4. 役割が決まっているプロパティ</h2>
            <p className="mb-3 text-nf-body-md text-nf-on-surface">
              次のプロパティは <C>show</C> に書かなくても表示されます。
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-nf-body-md">
                <thead>
                  <tr>
                    <th className={th}>プロパティ</th>
                    <th className={th}>役割</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className={td}>
                      <C>title</C> → <C>name</C> → <C>subject</C>
                    </td>
                    <td className={td}>タイトル（左ほど優先。どれも無ければファイル名）</td>
                  </tr>
                  <tr>
                    <td className={td}>
                      <C>date</C>
                    </td>
                    <td className={td}>
                      日付（無ければファイル名の <C>YYYY-MM-DD</C> か <C>YYYYMMDD</C>）
                    </td>
                  </tr>
                  <tr>
                    <td className={td}>
                      <C>url</C>
                    </td>
                    <td className={td}>
                      <C>http</C> で始まるとき、タイトルが外部リンクになる
                    </td>
                  </tr>
                  <tr>
                    <td className={td}>
                      <C>source</C> → <C>from</C>
                    </td>
                    <td className={td}>出どころ（日付の横に出る）</td>
                  </tr>
                  <tr>
                    <td className={td}>
                      <C>author</C>
                    </td>
                    <td className={td}>格言の署名</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-nf-body-md text-nf-on-surface">
              これ以外のプロパティは <C>show</C> に書いたときだけ出ます（<C>table</C> は{" "}
              <C>show</C> が無ければ全部が列になります）。ノートを開けば、すべてのプロパティが見られます。
            </p>
            <div className="mt-2 text-nf-body-sm text-nf-on-surface-variant">
              <p>役割つきのプロパティ：</p>
              {/* map で並べた chip の間には改行の機会が無い（JSX の配列要素の間に
                  空白は入らず、margin は改行位置にならない）。inline のままだと
                  狭い画面で右にはみ出すので、flex-wrap で折り返す */}
              <div className="mt-nf-component-s flex flex-wrap gap-nf-component-s">
                {ROLE_KEYS.map((k) => (
                  <C key={k}>{k}</C>
                ))}
              </div>
            </div>
          </section>

          <section className={section}>
            <h2 className={heading}>5. 並び順</h2>
            <ul className="list-disc space-y-1.5 pl-5 text-nf-body-md text-nf-on-surface">
              <li>
                ノートは<strong>新しい順</strong>です。日付の降順 → 日付が無ければファイル名の降順。
              </li>
              <li>
                ファイル名から日付として拾えるのは <C>YYYY-MM-DD</C> と、先頭にある{" "}
                <C>YYYYMMDD</C> です（<C>2026_1019週</C> は拾えません）。
                <C>YYYY-MM-DD</C> は名前のどこにあっても拾えますが、
                <C>YYYYMMDD</C> は先頭だけです。
              </li>
              <li>
                <strong>日付だけの名前は付けないでください。</strong>
                Obsidian のデイリーノートが <C>2026-11-21.md</C> を使うので、
                同じ名前のノートが vault の中に2つできてしまいます。こうなると{" "}
                <C>[[2026-11-21]]</C> がどちらを指すか決まらず、
                フォルダをまたいで動かしたときに上書きする危険もあります。
                <C>習慣 2026-11-21.md</C> のように、
                <strong>フォルダの名前を頭に付ける</strong>のがおすすめです。
              </li>
              <li>
                <C>schedule</C> だけは、次に来る予定を上にするため<strong>日付の昇順</strong>です。
              </li>
              <li>
                カードの初期の並びは、上の表のビューの種類順 → フォルダ名順です。
                カード上部の ⠿ をドラッグすると変えられます（並び順はこのブラウザにだけ保存されます）。
              </li>
            </ul>
          </section>

          <section className={section}>
            <h2 className={heading}>6. 習慣（habit）の使い方</h2>
            <p className="mb-3 text-nf-body-md text-nf-on-surface">
              他のビューと違い、<strong>1日1ノート</strong>で記録します。ファイル名を日付にしてください。
            </p>
            <pre className="mb-4 overflow-x-auto rounded-nf-control bg-nf-surface-container p-3 text-nf-body-sm text-nf-on-surface">
              <code>{`習慣/
  ├── _view.md          view: habit
  ├── _template.md      その日のぶんのひな形
  ├── 2026-10-31.md     - [x] ストレッチ
  ├── 2026-11-01.md     - [ ] ストレッチ
  └── 過去/             下のフォルダのぶんも数えます
      └── 2026-09-30.md`}</code>
            </pre>

            <h3 className="mb-2 text-nf-body-md font-semibold text-nf-on-surface">3つのタブ</h3>
            <div className="mb-4 overflow-x-auto">
              <table className="w-full text-nf-body-md">
                <thead>
                  <tr>
                    <th className={th}>タブ</th>
                    <th className={th}>出るもの</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className={td}>今日</td>
                    <td className={td}>
                      今日のチェックリストと、連続 / 全部できた日 / 記録日数。 ‹ ›
                      で前の日の記録に送れます
                    </td>
                  </tr>
                  <tr>
                    <td className={td}>推移</td>
                    <td className={td}>
                      日ごとの積み上げ棒グラフ（直近30日）と、1か月ぶんの暦。
                      棒は1マスがタスク1つで、できたぶんだけ下から埋まります。
                      暦は全部できた日に ○、一部できた日に薄い ○ が付きます（月は送れます）
                    </td>
                  </tr>
                  <tr>
                    <td className={td}>タスク別</td>
                    <td className={td}>
                      タスクごとの連続回数と達成率。行を押すと、そのタスクを
                      <strong>月ごとに何回やったか</strong>と、
                      <strong>できた日に ○ を打った暦</strong>が出ます
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <h3 className="mb-2 text-nf-body-md font-semibold text-nf-on-surface">
              ひな形（<C>_template.md</C>）
            </h3>
            <p className="mb-2 text-nf-body-md text-nf-on-surface">
              毎日の項目を書いておき、その日のノートを作るときにコピーして使います。
              行末の目印で、出す日を絞れます。
            </p>
            <pre className="mb-2 overflow-x-auto rounded-nf-control bg-nf-surface-container p-3 text-nf-body-sm text-nf-on-surface">
              <code>{`- [ ] ストレッチ
  - [ ] 読書を30分
  - [ ] 週次レビュー @月
  - [ ] 家計の確認 @1`}</code>
            </pre>
            <div className="mb-4 overflow-x-auto">
              <table className="w-full text-nf-body-md">
                <thead>
                  <tr>
                    <th className={th}>目印</th>
                    <th className={th}>意味</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className={td}>なし</td>
                    <td className={td}>毎日</td>
                  </tr>
                  <tr>
                    <td className={td}>
                      <C>@月</C>〜<C>@日</C>
                    </td>
                    <td className={td}>その曜日だけ</td>
                  </tr>
                  <tr>
                    <td className={td}>
                      <C>@1</C>〜<C>@31</C>
                    </td>
                    <td className={td}>その日だけ</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="text-nf-body-md text-nf-on-surface">
              目印はひな形のための決まりです。<strong>アプリはひな形を読みません</strong>
              （<C>_</C> で始まるファイルはノートとして扱わないため）。
              その日のノートを作るときに、該当しない行を消してください。
            </p>

            <h3 className="mt-4 mb-2 text-nf-body-md font-semibold text-nf-on-surface">
              数えかた
            </h3>
            <ul className="list-disc space-y-1.5 pl-5 text-nf-body-md text-nf-on-surface">
              <li>
                <strong>連続</strong>は、その日のチェックが<strong>すべて</strong>付いた日だけを数えます。
                今日がまだ終わっていないうちは昨日から数えるので、朝に毎回 0日 とは出ません。
              </li>
              <li>
                同じ日付のノートが2枚あるときは、<strong>1日ぶんとして1枚だけ</strong>
                数えます（新しい順で先に来たほう）。
              </li>
              <li>
                月ごとの回数も<strong>出番のあった日だけ</strong>を見ます。<C>@月</C>{" "}
                の週1タスクなら、その月の月曜の数が分母になります。
              </li>
              <li>
                <strong>タスク別の連続</strong>は、そのタスクが<strong>出てきた日だけ</strong>を見ます。
                週1のタスクでも、出番のない日で途切れません。
              </li>
              <li>
                タスクは<strong>本文の文字で見分けます</strong>。書き方を変えると別のタスクとして数え直しになります。
              </li>
            </ul>
          </section>

          <section className={section}>
            <h2 className={heading}>7. 置き方と反映</h2>
            <ol className="list-decimal space-y-1.5 pl-5 text-nf-body-md text-nf-on-surface">
              <li>
                <Link href="/settings" className="underline">
                  _view.md を作る
                </Link>{" "}
                で中身を作り、コピーかダウンロードで受け取ります。
              </li>
              <li>
                適用したいフォルダの<strong>直下</strong>に、<C>_view.md</C>{" "}
                という名前で置きます（サブフォルダに置いても効きません）。
              </li>
              <li>ダッシュボードの「↻ 更新」を押すと反映されます。</li>
            </ol>
            <p className="mt-3 text-nf-body-md text-nf-on-surface">
              アプリはデータフォルダに<strong>書き込みません</strong>。ファイルを置くのは手作業です。
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
