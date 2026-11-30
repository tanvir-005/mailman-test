"use client";
import { useActionState } from "react";
import { Button, Card, Input } from "@/components/ui";
import { adminLoginAction, type AdminLoginState } from "../actions";
import styles from "./login.module.css";

export function AdminLoginForm() {
  const [state, action, pending] = useActionState<AdminLoginState, FormData>(adminLoginAction, null);
  return (
    <Card padding="lg" className={styles.card}>
      <h1 className={styles.title}>Admin</h1>
      <form action={action} className={styles.form}>
        <Input label="Username" name="username" autoComplete="username" required />
        <Input label="Password" name="password" type="password" autoComplete="current-password" required />
        {state?.error ? <p className={styles.error} role="alert">{state.error}</p> : null}
        <Button type="submit" loading={pending}>Sign in</Button>
      </form>
    </Card>
  );
}
