"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { cn } from "@/lib/cn";
import type { SheetContent } from "./sheet";
import { BottomFace, CoverFace, MidFace, TopFace } from "./faces";
import { ReadingView } from "./ReadingView";
import letter from "./Letter.module.css";
import styles from "./Envelope.module.css";

type Flags = { open: boolean; rise: boolean; over: boolean; front: boolean; away: boolean; u1: boolean; u2: boolean };
const INITIAL: Flags = { open: false, rise: false, over: false, front: false, away: false, u1: false, u2: false };

const HINTS = [
  "Tap the envelope to open it",
  "Tap to take the letter out",
  "Tap to unfold it",
  "Tap to unfold the rest",
  "",
];
const END = HINTS.length - 1;

const wait = (n: number) => new Promise<void>((r) => setTimeout(r, n));

type Props = {
  content: SheetContent;
  mode?: "live" | "preview";
  /** Fired once, when the letter is taken out of the envelope or read as plain text (live mode only). */
  onOpened?: () => void;
  onClose?: () => void;
};

export function Envelope({ content, mode = "live", onOpened, onClose }: Props) {
  const stageRef = useRef<HTMLDivElement>(null);
  const letterRef = useRef<HTMLDivElement>(null);
  const stepRef = useRef(0);
  const busyRef = useRef(false);
  const openedRef = useRef(false);
  const [f, setF] = useState<Flags>(INITIAL);
  const [hint, setHint] = useState(0);
  const [reading, setReading] = useState(false);

  const set = useCallback((patch: Partial<Flags>) => setF((prev) => ({ ...prev, ...patch })), []);

  const markOpened = useCallback(() => {
    if (openedRef.current) return;
    openedRef.current = true;
    onOpened?.();
  }, [onOpened]);

  // Durations come from the CSS variables, so a theme can change the pacing.
  const ms = useCallback((name: string) => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || !stageRef.current) return 60;
    const v = parseFloat(getComputedStyle(stageRef.current).getPropertyValue(name));
    return (Number.isFinite(v) ? v : 0.8) * 1000 + 60;
  }, []);

  // Centre the folded letter in the viewport and size it so the unfolded sheet (3 panels) fits,
  // leaving a little room at the bottom for the action buttons.
  const place = useCallback(() => {
    const stage = stageRef.current;
    const el = letterRef.current;
    if (!stage || !el) return;
    const r = stage.getBoundingClientRect();
    const ph = r.height * 0.6;
    const lw = r.width * 0.84;
    const cx = r.left + r.width / 2;
    const cy = r.bottom - r.height * 0.05 - ph / 2;
    const s = Math.min(1.25, (innerHeight * 0.8) / (3 * ph), (innerWidth * 0.94) / lw);
    el.style.setProperty("--tx", `${innerWidth / 2 - cx}px`);
    el.style.setProperty("--ty", `${innerHeight / 2 - cy - innerHeight * 0.02}px`);
    el.style.setProperty("--s", String(s));
  }, []);

  useEffect(() => {
    const onResize = () => {
      if (stepRef.current >= 2) place();
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [place]);

  const next = useCallback(async () => {
    if (busyRef.current) return;
    busyRef.current = true;
    const s = stepRef.current;
    if (s === 0) {
      set({ open: true });
      await wait(ms("--t-flap"));
    } else if (s === 1) {
      set({ rise: true });
      await wait(ms("--t-letter"));
      place();
      set({ over: true, front: true, away: true });
      markOpened();
      await wait(ms("--t-letter") + 200);
    } else if (s === 2) {
      set({ u1: true });
      await wait(ms("--t-fold"));
    } else if (s === 3) {
      set({ u2: true });
      await wait(ms("--t-fold"));
    } else {
      set({ u2: false });
      await wait(ms("--t-fold"));
      set({ u1: false });
      await wait(ms("--t-fold"));
      set({ away: false, front: false });
      await wait(ms("--t-letter") + 200);
      set({ over: false });
      await wait(60);
      set({ rise: false });
      await wait(ms("--t-letter"));
      set({ open: false });
      await wait(ms("--t-flap"));
    }
    stepRef.current = (s + 1) % HINTS.length;
    setHint(stepRef.current);
    busyRef.current = false;
  }, [ms, markOpened, place, set]);

  function readText() {
    markOpened();
    setReading(true);
  }

  return (
    <>
      {mode === "preview" && (
        <button type="button" className={styles.close} onClick={onClose}>
          Exit preview
        </button>
      )}

      <div
        ref={stageRef}
        className={cn(styles.stage, f.open && styles.open, f.away && styles.away)}
        role="button"
        tabIndex={0}
        aria-label="Envelope: activate to go to the next step"
        onClick={next}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            void next();
          }
        }}
      >
        <div className={cn(styles.back, letter.tex)} />
        <div className={styles.flap}>
          <i className={cn(styles.fOut, letter.tex, letter.motif)} />
          <i className={cn(styles.fIn, letter.tex, letter.motif)} />
          <span className={styles.seal} />
        </div>
        <div className={styles.pocket}>
          <i className={cn(styles.pl, letter.tex, letter.motif)} />
          <i className={cn(styles.pr, letter.tex, letter.motif)} />
          <i className={cn(styles.pb, letter.tex, letter.motif)} />
        </div>
        <div className={styles.flapShadow} aria-hidden="true">
          <i />
        </div>
        <div
          ref={letterRef}
          className={cn(
            styles.letter,
            letter.type,
            f.rise && styles.rise,
            f.over && styles.over,
            f.front && styles.front,
            f.u1 && styles.u1,
            f.u2 && styles.u2,
          )}
        >
          <div className={cn(styles.panel, styles.hinge, styles.top)}>
            <div className={cn(styles.face, styles.faceIn, letter.tex)}>
              <TopFace content={content} />
            </div>
            <div className={cn(styles.face, styles.faceOut, letter.tex)}>
              <CoverFace content={content} />
            </div>
          </div>
          <div className={cn(styles.panel, styles.mid)}>
            <div className={cn(styles.face, styles.faceIn, letter.tex)}>
              <MidFace content={content} />
            </div>
          </div>
          <div className={cn(styles.panel, styles.hinge, styles.bot)}>
            <div className={cn(styles.face, styles.faceIn, letter.tex)}>
              <BottomFace content={content} />
            </div>
            <div className={cn(styles.face, styles.faceOut, letter.tex)} />
          </div>
        </div>
      </div>

      {hint === END ? (
        <div className={styles.actions}>
          <button type="button" className={cn(styles.actionBtn, styles.actionPrimary)} onClick={readText}>
            Read in large text
          </button>
          <button type="button" className={styles.actionBtn} onClick={() => void next()}>
            Read again
          </button>
          {mode === "live" ? (
            <Link href="/" className={styles.actionBtn}>
              Write one back
            </Link>
          ) : null}
        </div>
      ) : (
        <div className={styles.under}>
          <p className={styles.hint} aria-live="polite">
            {HINTS[hint]}
          </p>
          <button type="button" className={styles.plain} onClick={readText}>
            Read as plain text
          </button>
        </div>
      )}

      {reading ? <ReadingView content={content} onClose={() => setReading(false)} /> : null}
    </>
  );
}
