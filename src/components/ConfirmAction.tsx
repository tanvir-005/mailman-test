"use client";
import { useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Button, Modal, Textarea, useToast } from "@/components/ui";
import type { ActionResult } from "@/lib/action-result";

type Props = {
  trigger: string;
  triggerVariant?: "primary" | "secondary" | "ghost" | "danger";
  title: string;
  children: ReactNode;
  confirmLabel: string;
  confirmVariant?: "primary" | "danger";
  withReason?: boolean;
  successMessage?: string;
  /** A server action. Actions that redirect on success simply don't return. */
  action: (reason: string) => Promise<ActionResult | void>;
};

export function ConfirmAction({
  trigger,
  triggerVariant = "secondary",
  title,
  children,
  confirmLabel,
  confirmVariant = "primary",
  withReason = false,
  successMessage = "Done",
  action,
}: Props) {
  const router = useRouter();
  const { push } = useToast();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [pending, start] = useTransition();

  function confirm() {
    start(async () => {
      const result = await action(reason.trim());
      if (result && !result.ok) {
        push(result.error, "danger");
        return;
      }
      setOpen(false);
      setReason("");
      push(successMessage, "success");
      router.refresh();
    });
  }

  return (
    <>
      <Button variant={triggerVariant} onClick={() => setOpen(true)}>{trigger}</Button>
      <Modal
        open={open}
        onClose={() => !pending && setOpen(false)}
        title={title}
        actions={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)} disabled={pending}>Cancel</Button>
            <Button variant={confirmVariant} onClick={confirm} loading={pending}>{confirmLabel}</Button>
          </>
        }
      >
        <div>{children}</div>
        {withReason ? (
          <Textarea label="Reason (optional)" value={reason} maxLength={300} onChange={(e) => setReason(e.target.value)} />
        ) : null}
      </Modal>
    </>
  );
}
