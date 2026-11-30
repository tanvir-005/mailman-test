import { cn } from "@/lib/cn";
import styles from "./Stepper.module.css";

type Step = { id: string; label: string };

export function Stepper({
  steps,
  current,
  onSelect,
}: {
  steps: Step[];
  current: number;
  /** When given, completed steps become buttons that jump back to that step. */
  onSelect?: (index: number) => void;
}) {
  return (
    <nav aria-label="Progress">
      <ol className={styles.list}>
        {steps.map((step, i) => {
          const inner = (
            <>
              <span className={styles.dot}>{i < current ? "✓" : i + 1}</span>
              <span className={styles.label}>{step.label}</span>
            </>
          );
          return (
            <li
              key={step.id}
              className={cn(styles.item, i < current && styles.done, i === current && styles.current)}
              aria-current={i === current ? "step" : undefined}
            >
              {onSelect && i < current ? (
                <button type="button" className={styles.stepBtn} onClick={() => onSelect(i)}>
                  {inner}
                </button>
              ) : (
                <span className={styles.stepInner}>{inner}</span>
              )}
            </li>
          );
        })}
      </ol>
      <p className={styles.compact}>
        Step {current + 1} of {steps.length} · {steps[current]?.label}
      </p>
    </nav>
  );
}
