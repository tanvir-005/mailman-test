import { cn } from "@/lib/cn";
import { cssVars, type LetterTheme } from "@/themes";
import { ThemeVars } from "./Scene";
import { BottomFace, MidFace, TopFace } from "./faces";
import { coverLine, type SheetContent } from "./sheet";
import type { FoldFit } from "./measure";
import letter from "./Letter.module.css";
import styles from "./SheetPreview.module.css";

/** The unfolded sheet, flat, as the recipient will read it. Text is clipped exactly like the real thing. */
export function SheetPreview({
  theme,
  content,
  fits,
  activeFold,
}: {
  theme: LetterTheme;
  content: SheetContent;
  fits?: FoldFit[];
  activeFold?: number;
}) {
  const Faces = [TopFace, MidFace, BottomFace];
  return (
    <ThemeVars
      theme={theme}
      className={styles.preview}
      style={cssVars({ "--w": "min(440px, calc(100vw - 3rem))" })}
    >
      <p className={styles.cover}>
        Outside of the folded letter: <strong>{coverLine(content.recipientName)}</strong>
      </p>
      <div className={styles.sheet}>
        {Faces.map((Face, i) => (
          <div key={i} className={styles.row}>
            <span className={styles.label}>Fold {i + 1}</span>
            <div
              className={cn(
                styles.panel,
                activeFold === i && styles.active,
                fits?.[i]?.overflow && styles.over,
              )}
            >
              <div className={cn(letter.faceFlat, letter.type, letter.tex)}>
                <Face content={content} />
              </div>
            </div>
          </div>
        ))}
      </div>
    </ThemeVars>
  );
}
