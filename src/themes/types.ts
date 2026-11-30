import type { CSSProperties } from "react";

export type ThemeVars = Record<`--${string}`, string>;
export type LetterTheme = { id: string; name: string; vars: ThemeVars };

export function themeToStyle(theme: LetterTheme): CSSProperties {
  return theme.vars as unknown as CSSProperties;
}

export function cssVars(vars: Record<string, string>): CSSProperties {
  return vars as unknown as CSSProperties;
}
