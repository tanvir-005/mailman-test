"use client";
import { useState, useTransition } from "react";
import { Button, Modal, Select, Textarea, useToast } from "@/components/ui";
import { reportLetterAction } from "./actions";
import styles from "./recipient.module.css";

export function ReportLink({ token }: { token: string }) {
  const { push } = useToast();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("harassment");
  const [details, setDetails] = useState("");
  const [pending, start] = useTransition();

  function submit() {
    start(async () => {
      const r = await reportLetterAction(token, { reason, details });
      if (!r.ok) {
        push(r.error, "danger");
        return;
      }
      setOpen(false);
      setDetails("");
      push("Thanks. Our team will take a look.", "success");
    });
  }

  return (
    <>
      <button type="button" className={styles.report} onClick={() => setOpen(true)}>
        Report this letter
      </button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Report this letter"
        actions={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={submit} loading={pending}>Send report</Button>
          </>
        }
      >
        <Select label="What’s wrong?" value={reason} onChange={(e) => setReason(e.target.value)}>
          <option value="harassment">Harassment or threats</option>
          <option value="scam">Scam or phishing</option>
          <option value="explicit">Explicit or harmful content</option>
          <option value="other">Something else</option>
        </Select>
        <Textarea
          label="Anything else we should know? (optional)"
          value={details}
          maxLength={500}
          showCount
          onChange={(e) => setDetails(e.target.value)}
        />
      </Modal>
    </>
  );
}
