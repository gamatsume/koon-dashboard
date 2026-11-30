import Link from "next/link";
import { AppHeader, AppHeaderLink, ModeToggle } from "@nature-fusion/design-system";
import RefreshButton from "@/components/RefreshButton";

/**
 * 全ページ共通の見出し。中身は Nature Fusion の AppHeader。
 *
 * 画面を行き来する口と、ライト／ダークの切り替えを、どのページにも同じ形で置く。
 * 以前は各ページが「← ダッシュボードへ戻る」を自前で書いていて、
 * 切り替えはダッシュボードにしか無かった。
 *
 * ラベルの出し分けは CSS（[data-mode="dark"]）で行うため、サーバとクライアントで
 * 同じHTMLになり、初期表示のちらつきもハイドレーションのズレも起きない。
 */

/** 行き先。ここに足せば全ページの見出しに出る */
const LINKS: { href: string; label: string }[] = [
  { href: "/", label: "ダッシュボード" },
  { href: "/views", label: "表示のしかた" },
  { href: "/settings", label: "_view.md を作る" },
  { href: "/dev", label: "コンポーネントリスト" },
];

export default function PageHeader({
  title,
  subtitle,
  current,
  refresh = false,
}: {
  title: string;
  /** 見出しの下に添える1行。日付や件数など */
  subtitle?: string;
  /** いま開いているページ。その行き先に印が付く */
  current?: string;
  /** 読み直しボタンを出すか。ダッシュボードだけ true */
  refresh?: boolean;
}) {
  return (
    <AppHeader
      title={title}
      subtitle={subtitle}
      sticky
      nav={LINKS.map((link) => (
        <AppHeaderLink
          key={link.href}
          render={<Link href={link.href} />}
          current={link.href === current}
        >
          {link.label}
        </AppHeaderLink>
      ))}
      tools={
        <>
          {/* legacyStorageKey: 移行前の選択（旧キー "theme"）を初回に "nf-mode" へ移す */}
          <ModeToggle
            storageKey="nf-mode"
            legacyStorageKey="theme"
            darkLabel="☾ ダーク"
            lightLabel="☀ ライト"
          />
          {refresh && <RefreshButton />}
        </>
      }
    />
  );
}
