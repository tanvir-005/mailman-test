import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";
import styles from "./Card.module.css";

type Props = HTMLAttributes<HTMLDivElement> & { padding?: "none" | "md" | "lg" };

export function Card({ padding = "md", className, ...rest }: Props) {
  return <div className={cn(styles.card, styles[padding], className)} {...rest} />;
}
