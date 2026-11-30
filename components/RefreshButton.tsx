"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Button } from "@nature-fusion/design-system";

/**
 * ダッシュボードを読み直すボタン。
 *
 * ページを開き直すのではなくサーバー側だけを作り直すので、
 * カードの並びやタブの状態はそのまま残る。
 */
export default function RefreshButton() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <Button
      variant="secondary"
      size="s"
      onClick={() => startTransition(() => router.refresh())}
      disabled={pending}
    >
      {pending ? "更新中…" : "↻ 更新"}
    </Button>
  );
}
