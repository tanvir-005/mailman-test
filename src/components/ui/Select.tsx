"use client";
import { forwardRef, useId, type SelectHTMLAttributes } from "react";
import { cn } from "@/lib/cn";
import styles from "./field.module.css";

type Props = SelectHTMLAttributes<HTMLSelectElement> & { label: string; hint?: string };

export const Select = forwardRef<HTMLSelectElement, Props>(function Select(
  { label, hint, id, className, children, ...rest },
  ref,
) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  return (
    <div className={cn(styles.field, className)}>
      <label htmlFor={fieldId} className={styles.label}>{label}</label>
      <select ref={ref} id={fieldId} className={styles.control} {...rest}>{children}</select>
      {hint ? <p className={styles.hint}>{hint}</p> : null}
    </div>
  );
});
