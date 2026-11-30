import Link from "next/link";
import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";
import styles from "./Button.module.css";

type Props = ComponentProps<typeof Link> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "md" | "lg";
};

/** A link that looks like a Button. */
export function LinkButton({ variant = "primary", size = "md", className, ...rest }: Props) {
  return (
    <Link
      className={cn(styles.button, styles[variant], size === "lg" && styles.lg, className)}
      {...rest}
    />
  );
}
