// One place for every limit that depends on the paper. Add new paper types here later
// (more folds, different sizes) without touching the studio or the database layout.
//
// maxCharsPerFold / maxLinesPerFold are HARD server-side ceilings that only stop abuse.
// What actually limits writing is the live measurement in the studio, which checks the
// real text against the real fold size so nothing can overflow.

export type PaperType = {
  id: string;
  folds: number;
  maxCharsPerFold: number;
  maxLinesPerFold: number;
  maxNameLength: number;
  maxSignatureLength: number;
};

export const PAPER_TYPES = {
  "tri-fold": {
    id: "tri-fold",
    folds: 3,
    maxCharsPerFold: 600,
    maxLinesPerFold: 12,
    maxNameLength: 40,
    maxSignatureLength: 60,
  },
} as const satisfies Record<string, PaperType>;

export const DEFAULT_PAPER_ID = "tri-fold";

export const getPaper = (id: string): PaperType =>
  (PAPER_TYPES as Record<string, PaperType>)[id] ?? PAPER_TYPES["tri-fold"];

export const PAPER = PAPER_TYPES["tri-fold"];

export const LIMITS = {
  passcodeMin: 4,
  passcodeMax: 12,
  dailySendLimit: 20,
  maxDrafts: 30,
  reportDetailsMax: 500,
  maxTitleLength: 60,
} as const;

export const EXPIRY_OPTIONS: ReadonlyArray<{ days: number | null; label: string }> = [
  { days: null, label: "Never" },
  { days: 7, label: "After 7 days" },
  { days: 30, label: "After 30 days" },
  { days: 90, label: "After 90 days" },
];

export const FOLD_TITLES = ["Fold 1 · the top", "Fold 2 · the middle", "Fold 3 · the bottom"] as const;
