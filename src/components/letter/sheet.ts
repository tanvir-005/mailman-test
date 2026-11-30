// Pure helpers shared by the React faces and the measuring rig, so both
// always produce exactly the same text structure.

export type SheetContent = {
  recipientName: string;
  panels: string[];
  signature: string;
};

export const splitParagraphs = (text: string): string[] =>
  text
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);

export const greeting = (name: string) => (name.trim() ? `Dear ${name.trim()},` : "Dear friend,");
export const coverLine = (name: string) => (name.trim() ? `For ${name.trim()}` : "For you");

/**
 * All folds as one continuous text for plain reading. A fold boundary only starts a new
 * paragraph when the previous fold ended a sentence.
 */
export function joinFolds(panels: string[]): string[] {
  const out: string[] = [];
  let prevEndsSentence = true;
  for (const panel of panels) {
    const lines = splitParagraphs(panel);
    lines.forEach((line, i) => {
      if (i === 0 && out.length > 0 && !prevEndsSentence) out[out.length - 1] += ` ${line}`;
      else out.push(line);
    });
    if (lines.length) prevEndsSentence = /[.!?…"”')\]]$/.test(lines[lines.length - 1]);
  }
  return out;
}
