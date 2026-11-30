"use client";

import { type ReactNode, useState } from "react";
import { Pager } from "@nature-fusion/design-system";

/**
 * 1枚ずつ出すカード（ドキュメント）の送り操作。
 *
 * 日付を1日ずつ動かすのではなく、フォルダに実際にあるノートの一覧を動かす。
 * 記録の無い日を踏まないので、抜けのあるフォルダでも素直に遡れる。
 * 一覧は新しい順なので、添字 0 が最新。
 *
 * サーバー側で作った中身を受け取り、選ばれた1枚だけを出す。
 * 中身の組み立てはサーバーに残したいので、ここでは出し分けだけを持つ。
 */
export default function CardPager({
  labels,
  pages,
  resetLabel = "最新",
}: {
  labels: string[];
  pages: ReactNode[];
  resetLabel?: string;
}) {
  const [index, setIndex] = useState(0);
  const at = Math.min(index, pages.length - 1);

  return (
    <>
      <Pager
        labels={labels}
        index={at}
        onIndexChange={setIndex}
        unit="ノート"
        resetLabel={resetLabel}
      />
      {pages[at]}
    </>
  );
}
