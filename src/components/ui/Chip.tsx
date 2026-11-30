import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import styles from "./Chip.module.css";

type Tone = "neutral" | "info" | "success" | "warning" | "danger";

export function Chip({ tone = "neutral", children }: { tone?: Tone; children: ReactNode }) {
  return <span className={cn(styles.chip, styles[tone])}>{children}</span>;
}
