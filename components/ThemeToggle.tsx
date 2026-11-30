import { ModeToggle } from "@nature-fusion/design-system";

/**
 * ライト／ダークの切り替え。中身は Nature Fusion の ModeToggle。
 *
 * ラベルは CSS（[data-mode="dark"]）で出し分けるため、サーバとクライアントで
 * 同じHTMLになり、ハイドレーションのズレも初期表示のちらつきも起きない。
 *
 * legacyStorageKey: 旧キー "theme" の選択を初回に "nf-mode" へ移す。
 *
 * この包みは呼び出し側を変えずに差し替えるためのもの。共通ヘッダー（AppHeader）を
 * 入れる段で ModeToggle を直接置き、このファイルは消す。
 */
export default function ThemeToggle() {
  return (
    <ModeToggle
      storageKey="nf-mode"
      legacyStorageKey="theme"
      darkLabel="☾ ダーク"
      lightLabel="☀ ライト"
    />
  );
}
