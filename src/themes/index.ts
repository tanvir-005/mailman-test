import { sky } from "./sky";
import { blush } from "./blush";
import { sage } from "./sage";
import type { LetterTheme } from "./types";

export const THEMES: Record<string, LetterTheme> = {
  [sky.id]: sky,
  [blush.id]: blush,
  [sage.id]: sage,
};

export const DEFAULT_THEME_ID = sky.id;

export const getTheme = (id: string): LetterTheme => THEMES[id] ?? sky;
export const listThemes = (): LetterTheme[] => Object.values(THEMES);
export const isThemeId = (id: string) => id in THEMES;
export { themeToStyle, cssVars } from "./types";
export type { LetterTheme } from "./types";
