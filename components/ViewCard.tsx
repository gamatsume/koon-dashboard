import type { ReactNode } from "react";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import {
  Badge,
  Checklist,
  ChecklistItem,
  EmptyState,
  MetaLine,
  Panel,
  Prose,
  Table,
  Tag,
} from "@nature-fusion/design-system";
import CardPager from "@/components/CardPager";
import HabitCard from "@/components/HabitCard";
import remarkGfm from "remark-gfm";
import {
  type Category,
  type DbNote,
  categoryHref,
  checklistFrom,
  feedFrom,
  documentsFrom,
  habitStats,
  quoteOfToday,
  scheduleFrom,
  shownProperties,
  tableFrom,
} from "@/lib/dashboard";

/**
 * フォルダ1つ分のカード。見出しはフォルダ名、中身は `_view.md` の view で決まる。
 *
 * 枠・見出し・空のときの出し方は Nature Fusion の Panel に任せる。
 * ビューの種類ごとの出し分けだけがここに集まっている。ファイルを読むのはサーバー側なので、
 * 動きのいる部分（送り操作・タブ）だけを client の部品に渡す。
 */

const internalTitle = "font-medium text-nf-on-surface hover:underline";
const externalTitle = "font-medium text-nf-primary underline";

/** url があれば外部リンク、無ければノートの詳細ページへ */
function NoteTitle({ note }: { note: DbNote }) {
  return note.url ? (
    <a href={note.url} target="_blank" rel="noreferrer" className={externalTitle}>
      {note.title} ↗
    </a>
  ) : (
    <Link href={`/db/${note.slug}`} className={internalTitle}>
      {note.title}
    </Link>
  );
}

/** 出どころ・日付の1行 */
function NoteMeta({ note }: { note: DbNote }) {
  if (!note.source && !note.dateLabel) return null;
  return (
    <MetaLine>
      {note.source}
      {note.dateLabel}
    </MetaLine>
  );
}

/** 設定ノートの show に書いたプロパティ */
function ShownProperties({ note, show }: { note: DbNote; show: string[] }) {
  const entries = shownProperties(note, show);
  if (entries.length === 0) return null;
  return (
    <div className="mt-nf-component-xs flex flex-wrap gap-nf-component-xs">
      {entries.map(({ key, value }) => (
        <Tag key={key} label={key}>
          {value}
        </Tag>
      ))}
    </div>
  );
}

/** 期限までの日数。今日のものだけ色を変える */
function daysBadge(daysLeft: number | null) {
  if (daysLeft === null)
    return <span className="shrink-0 text-nf-body-sm text-nf-on-surface-variant">日付なし</span>;
  if (daysLeft === 0) return <Badge tone="error">今日</Badge>;
  return <Badge>あと{daysLeft}日</Badge>;
}

/**
 * カード内の Markdown。
 * 本文の見出しをカード見出し・文書タイトルより目立たせないため、小さめに揃える。
 */
function CardMarkdown({ children, className }: { children: string; className?: string }) {
  return (
    <Prose className={className}>
      <ReactMarkdown remarkPlugins={[remarkGfm]}>{children}</ReactMarkdown>
    </Prose>
  );
}

type Body = {
  /** 見出しの横に添える件数など */
  meta?: ReactNode;
  /** 中身。null なら Panel が empty を出す */
  body: ReactNode;
  /** 中身が無いときの1行。Panel が自分で EmptyState に包むので、文言だけ渡す */
  empty?: ReactNode;
};

function renderBody({ notes, settings }: Category): Body {
  const { show } = settings;

  switch (settings.view) {
    case "checklist": {
      const { items, done } = checklistFrom(notes);
      return {
        meta: `${done}/${items.length} 完了`,
        empty: "タスクなし",
        body:
          items.length === 0 ? null : (
            <Checklist>
              {items.map((item, i) => (
                <ChecklistItem key={i} done={item.done}>
                  {item.text}
                </ChecklistItem>
              ))}
            </Checklist>
          ),
      };
    }

    case "habit": {
      return { body: <HabitCard stats={habitStats(notes)} /> };
    }

    case "document": {
      const docs = documentsFrom(notes);
      return {
        empty: "ドキュメントなし",
        body:
          docs.length === 0 ? null : (
            <CardPager
              labels={docs.map((doc) => doc.dateLabel ?? doc.fileName)}
              pages={docs.map((doc) => (
                <div key={doc.slug}>
                  <p className="text-nf-body-md">
                    <NoteTitle note={doc} />
                  </p>
                  <NoteMeta note={doc} />
                  <ShownProperties note={doc} show={show} />
                  <CardMarkdown className="mt-nf-component-s">{doc.content}</CardMarkdown>
                </div>
              ))}
            />
          ),
      };
    }

    case "quote": {
      const quote = quoteOfToday(notes);
      if (!quote) return { body: null, empty: "格言なし" };
      const author = typeof quote.meta.author === "string" ? quote.meta.author : null;
      return {
        body: (
          <figure>
            {/* 格言そのものをファイル名に書く使い方があるため、タイトルも出す。
                本文は出典や補足であることが多いので、タイトルの下に控えめに添える。 */}
            <blockquote className="border-l-2 border-nf-outline-variant pl-nf-component-m">
              <p className="text-nf-body-md">
                <NoteTitle note={quote} />
              </p>
              {quote.content.trim() && (
                <CardMarkdown className="mt-nf-component-xs text-nf-on-surface-variant">
                  {quote.content}
                </CardMarkdown>
              )}
            </blockquote>
            {author && (
              <figcaption className="mt-nf-component-s text-right text-nf-body-sm text-nf-on-surface-variant">
                — {author}
              </figcaption>
            )}
            <ShownProperties note={quote} show={show} />
          </figure>
        ),
      };
    }

    case "schedule": {
      const entries = scheduleFrom(notes).filter((e) => e.daysLeft === null || e.daysLeft >= 0);
      return {
        empty: "予定なし",
        body:
          entries.length === 0 ? null : (
            <ul className="divide-y divide-nf-outline-variant">
              {entries.map(({ note, daysLeft }) => (
                <li
                  key={note.slug}
                  className="flex items-center gap-nf-component-m py-nf-component-s text-nf-body-md"
                >
                  {daysBadge(daysLeft)}
                  <div className="min-w-0">
                    <NoteTitle note={note} />
                    {note.source && (
                      <span className="ml-nf-component-s text-nf-body-sm text-nf-on-surface-variant">
                        {note.source}
                      </span>
                    )}
                    <ShownProperties note={note} show={show} />
                  </div>
                  {note.dateLabel && (
                    <span className="ml-auto shrink-0 text-nf-body-sm text-nf-on-surface-variant">
                      {note.dateLabel}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          ),
      };
    }

    case "feed": {
      const items = feedFrom(notes);
      return {
        empty: "アイテムなし",
        body:
          items.length === 0 ? null : (
            <ul className="space-y-nf-component-l">
              {items.map((note) => (
                <li key={note.slug} className="text-nf-body-md">
                  <NoteTitle note={note} />
                  <NoteMeta note={note} />
                  {/* 要約は読ませたい中身なので、メタと同じ薄さにはしない（R-008） */}
                  {note.excerpt && (
                    <p className="mt-nf-component-xs line-clamp-2 text-nf-body-md text-nf-on-surface">
                      {note.excerpt}
                    </p>
                  )}
                  <ShownProperties note={note} show={show} />
                </li>
              ))}
            </ul>
          ),
      };
    }

    case "table": {
      const { columns, rows } = tableFrom(notes, show);
      return {
        empty: "ノートなし",
        body:
          rows.length === 0 ? null : (
            <Table caption="一覧" hideCaption zebra>
              <thead>
                <tr>
                  <th>名称</th>
                  {columns.map((c) => (
                    <th key={c}>{c}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map(({ note, cells }) => (
                  <tr key={note.slug}>
                    <td data-width="fit">
                      <NoteTitle note={note} />
                    </td>
                    {cells.map((cell, i) => (
                      <td key={columns[i]}>{cell}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </Table>
          ),
      };
    }

    case "note":
    default: {
      return {
        empty: "ノートなし",
        body:
          notes.length === 0 ? null : (
            <ul className="space-y-nf-component-m">
              {notes.map((note) => (
                <li key={note.slug} className="text-nf-body-md">
                  <NoteTitle note={note} />
                  <NoteMeta note={note} />
                  {note.excerpt && (
                    <p className="mt-nf-component-xs line-clamp-1 text-nf-body-sm text-nf-on-surface-variant">
                      {note.excerpt}
                    </p>
                  )}
                  <ShownProperties note={note} show={show} />
                </li>
              ))}
            </ul>
          ),
      };
    }
  }
}

/** フォルダ1つ分のカード。見出しはフォルダ名、中身は設定ノートの view で決まる */
export default function ViewCard({
  category,
  linkTitle = true,
}: {
  category: Category;
  linkTitle?: boolean;
}) {
  const { meta, body, empty } = renderBody(category);
  const warnings = category.settings.warnings;

  return (
    <Panel
      title={
        linkTitle ? (
          <Link href={categoryHref(category.folder)} className="hover:underline">
            {category.label}
          </Link>
        ) : (
          category.label
        )
      }
      meta={meta}
      emphasis={category.settings.emphasis}
      empty={empty}
    >
      {warnings.length > 0 && (
        <div className="mb-nf-component-s space-y-nf-component-xs">
          {warnings.map((w) => (
            <p
              key={w}
              className="rounded-nf-inner bg-nf-warning-container px-nf-component-s py-nf-component-xs text-nf-body-sm text-nf-on-warning-container"
            >
              {w}
            </p>
          ))}
        </div>
      )}
      {/* 警告があると Panel から見て「中身あり」になり、空の1行が出なくなる。
          そのときはここで空の知らせを自分で出す。 */}
      {body ?? (warnings.length > 0 && empty ? <EmptyState>{empty}</EmptyState> : null)}
    </Panel>
  );
}
