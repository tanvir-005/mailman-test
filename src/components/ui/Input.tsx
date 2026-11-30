"use client";
import { forwardRef, useId, type InputHTMLAttributes } from "react";
import { cn } from "@/lib/cn";
import styles from "./field.module.css";

type Props = InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string; error?: string };

export const Input = forwardRef<HTMLInputElement, Props>(function Input(
  { label, hint, error, id, className, ...rest },
  ref,
) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  const noteId = error || hint ? `${fieldId}-note` : undefined;
  return (
    <div className={cn(styles.field, className)}>
      <label htmlFor={fieldId} className={styles.label}>{label}</label>
      <input
        ref={ref}
        id={fieldId}
        className={styles.control}
        aria-invalid={error ? true : undefined}
        aria-describedby={noteId}
        {...rest}
      />
      {error ? (
        <p id={noteId} className={styles.error} role="alert">{error}</p>
      ) : hint ? (
        <p id={noteId} className={styles.hint}>{hint}</p>
      ) : null}
    </div>
  );
});
