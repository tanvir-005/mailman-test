import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "./Logo";
import styles from "./shell.module.css";

type NavItem = { href: string; label: string };

export function SiteHeader({
  home,
  nav,
  badge,
  children,
}: {
  home: string;
  nav: NavItem[];
  badge?: string;
  children?: ReactNode;
}) {
  return (
    <header className={styles.header}>
      <div className={styles.headerInner}>
        <Link href={home} className={styles.brand}>
          <Logo />
          <span>Mailman</span>
          {badge ? <span className={styles.badge}>{badge}</span> : null}
        </Link>
        <nav className={styles.nav} aria-label="Main">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} className={styles.navLink}>
              {n.label}
            </Link>
          ))}
        </nav>
        <div className={styles.headerEnd}>{children}</div>
      </div>
    </header>
  );
}
