import Link from "next/link";
import ReactMarkdown from "react-markdown";
import { Prose } from "@nature-fusion/design-system";
import remarkGfm from "remark-gfm";
import { type DbNote, categoryHref, formatValue } from "@/lib/dashboard";

/**
 * ノート1件の中身。単独ページとモーダルの両方から使う。
 * 「戻る」「閉じる」のような枠の部分は、呼び出し側が用意する。
 */
export default function NoteView({ note }: { note: DbNote }) {
  // カードでは show に書いたものしか出ないので、ここでは全部見せる
  const properties = Object.entries(note.meta)
    .map(([key, value]) => ({ key, value: formatValue(value) }))
    .filter((p) => p.value !== "");

  return (
    <>
      <p className="mb-nf-component-xs text-nf-body-sm text-nf-on-surface-variant">
        <Link href={categoryHref(note.folder)} className="hover:underline">
          {note.folder}
        </Link>
      </p>
      <h1 className="text-nf-title-lg text-nf-on-surface">{note.title}</h1>
      {note.dateLabel && (
        <p className="mt-nf-component-xs text-nf-body-sm text-nf-on-surface-variant">
          {note.dateLabel}
        </p>
      )}
      {note.broken && (
        <p className="mt-nf-component-s rounded-nf-inner bg-nf-warning-container px-nf-component-s py-nf-component-xs text-nf-body-sm text-nf-on-warning-container">
          メタデータの解析に失敗したため、本文をそのまま表示しています。
        </p>
      )}

      {properties.length > 0 && (
        <dl className="mt-nf-component-xl grid grid-cols-[max-content_1fr] gap-x-nf-component-l gap-y-nf-component-xs rounded-nf-control bg-nf-surface-container-low px-nf-component-m py-nf-component-s text-nf-body-sm">
          {properties.map(({ key, value }) => (
            <div key={key} className="contents">
              <dt className="font-mono text-nf-on-surface-variant">{key}</dt>
              <dd className="break-words text-nf-on-surface">{value}</dd>
            </div>
          ))}
        </dl>
      )}

      <Prose className="mt-nf-component-xl">
        <ReactMarkdown remarkPlugins={[remarkGfm]}>{note.content}</ReactMarkdown>
      </Prose>
    </>
  );
}
