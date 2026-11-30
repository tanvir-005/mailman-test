"use client";
import { forwardRef, useId, type ReactNode, type TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/cn";
import styles from "./field.module.css";

type Props = Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "value"> & {
  label: string;
  value: string;
  hint?: string;
  error?: string;
  /** Shows "n / max" and warns near the limit. */
  showCount?: boolean;
  /** Custom content for the right side of the footer (e.g. a fill meter). */
  meter?: ReactNode;
};

export const Textarea = forwardRef<HTMLTextAreaElement, Props>(function Textarea(
  { label, hint, error, value, maxLength, showCount = false, meter, id, className, ...rest },
  ref,
) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  const noteId = `${fieldId}-note`;
  const length = value.length;
  const state =
    maxLength && length >= maxLength
      ? styles.counterFull
      : maxLength && length >= maxLength * 0.9
        ? styles.counterNear
        : "";
  return (
    <div className={cn(styles.field, className)}>
      <label htmlFor={fieldId} className={styles.label}>{label}</label>
      <textarea
        ref={ref}
        id={fieldId}
        className={cn(styles.control, styles.textarea)}
        value={value}
        maxLength={maxLength}
        aria-invalid={error ? true : undefined}
        aria-describedby={noteId}
        {...rest}
      />
      <div id={noteId} className={styles.meta}>
        {error ? <span className={styles.error} role="alert">{error}</span> : hint ? <span>{hint}</span> : <span />}
        {meter ?? (showCount && maxLength ? (
          <span className={cn(styles.counter, state)}>{length} / {maxLength}</span>
        ) : null)}
      </div>
    </div>
  );
});
