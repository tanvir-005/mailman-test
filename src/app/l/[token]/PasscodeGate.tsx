"use client";
import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button, Card, Input } from "@/components/ui";
import { unlockAction } from "./actions";
import styles from "./recipient.module.css";

export function PasscodeGate({ token, senderName }: { token: string; senderName: string }) {
  const router = useRouter();
  const [passcode, setPasscode] = useState("");
  const [error, setError] = useState<string | undefined>();
  const [wait, setWait] = useState(0);
  const [pending, start] = useTransition();

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (wait > 0 || pending) return;
    setError(undefined);
    start(async () => {
      const r = await unlockAction(token, passcode);
      if (r.ok) {
        router.refresh();
        return;
      }
      setError(r.error);
      if (r.retryAfterSec) setWait(r.retryAfterSec);
      setPasscode("");
    });
  }

  const minutes = Math.floor(wait / 60);
  const seconds = String(wait % 60).padStart(2, "0");

  return (
    <Card padding="lg" className={styles.gate}>
      <span className={styles.lock} aria-hidden="true">✉</span>
      <h1 className={styles.gateTitle}>
        {senderName.trim() ? `${senderName.trim()} sent you a letter` : "You have a letter"}
      </h1>
      <p className={styles.gateSub}>It’s protected with a passcode. The sender can tell you what it is.</p>
      <form onSubmit={submit} className={styles.gateForm}>
        <Input
          label="Passcode"
          type="password"
          autoComplete="off"
          autoFocus
          value={passcode}
          onChange={(e) => setPasscode(e.target.value)}
          error={error}
          disabled={wait > 0}
        />
        {wait > 0 ? (
          <p className={styles.wait} role="status">Try again in {minutes}:{seconds}</p>
        ) : null}
        <Button type="submit" loading={pending} disabled={wait > 0 || passcode.length === 0}>
          Open the letter
        </Button>
      </form>
    </Card>
  );
}
