import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { themeToStyle, type LetterTheme } from "@/themes";
import styles from "./Scene.module.css";

/** Provides the structural + theme CSS variables to everything inside. Not positioned. */
export function ThemeVars({
  theme,
  className,
  style,
  children,
}: {
  theme: LetterTheme;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  return (
    <div className={cn(styles.vars, className)} style={{ ...themeToStyle(theme), ...style }}>
      {children}
    </div>
  );
}

/** Full-screen themed backdrop (gradient + corner blooms). Everything letter-related lives in one. */
export function Scene({
  theme,
  overlay = false,
  children,
}: {
  theme: LetterTheme;
  overlay?: boolean;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(styles.vars, styles.scene, overlay && styles.overlay)}
      style={themeToStyle(theme)}
    >
      <div className={styles.bg} aria-hidden="true">
        <span className={cn(styles.bloom, styles.bloomA)} />
        <span className={cn(styles.bloom, styles.bloomB)} />
      </div>
      <div className={styles.content}>{children}</div>
    </div>
  );
}
