"use client";
import { useEffect, useRef } from "react";
import { greeting, joinFolds, type SheetContent } from "./sheet";
import styles from "./ReadingView.module.css";

/**
 * The whole letter as large, plain, scrollable text. For small screens, for people who prefer
 * not to watch the animation, and for screen readers.
 */
export function ReadingView({ content, onClose }: { content: SheetContent; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const signature = content.signature.trim();

  return (
    <div className={styles.overlay} role="dialog" aria-modal="true" aria-label="Your letter, in large text">
      <article className={styles.sheet}>
        <button ref={closeRef} type="button" className={styles.close} onClick={onClose}>
          Close
        </button>
        <h2 className={styles.greeting}>{greeting(content.recipientName)}</h2>
        {joinFolds(content.panels).map((p, i) => (
          <p key={i} className={styles.p}>{p}</p>
        ))}
        {signature ? <p className={styles.sign}>{signature}</p> : null}
      </article>
    </div>
  );
}
