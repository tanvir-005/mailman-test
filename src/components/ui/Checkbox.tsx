"use client";
import { forwardRef, type InputHTMLAttributes, type ReactNode } from "react";
import styles from "./field.module.css";

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & { label: string; description?: ReactNode };

export const Checkbox = forwardRef<HTMLInputElement, Props>(function Checkbox(
  { label, description, ...rest },
  ref,
) {
  return (
    <label className={styles.checkRow}>
      <input ref={ref} type="checkbox" {...rest} />
      <span className={styles.checkText}>
        <span className={styles.label}>{label}</span>
        {description ? <span className={styles.hint}>{description}</span> : null}
      </span>
    </label>
  );
});
