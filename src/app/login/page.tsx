import { redirect } from "next/navigation";
import { Scene } from "@/components/letter/Scene";
import { Logo } from "@/components/shell/Logo";
import { Button, Card } from "@/components/ui";
import { googleEnabled } from "@/lib/google";
import { isProd } from "@/lib/env";
import { getCurrentUser } from "@/lib/session";
import { getTheme } from "@/themes";
import styles from "./login.module.css";

export const metadata = { title: "Sign in" };

const ERRORS: Record<string, string> = {
  oauth_failed: "Sign-in didn’t complete. Please try again.",
  oauth_disabled: "Google sign-in isn’t set up on this server yet.",
  suspended: "This account has been suspended.",
  unverified: "Your Google email isn’t verified, so we can’t sign you in with it.",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (await getCurrentUser()) redirect("/app");
  const { error } = await searchParams;
  const google = googleEnabled();

  return (
    <Scene theme={getTheme("sky")}>
      <Card padding="lg" className={styles.card}>
        <span className={styles.logo}><Logo size={40} /></span>
        <h1 className={styles.title}>Welcome to Mailman</h1>
        <p className={styles.sub}>Sign in to write and send your letters.</p>
        {error && ERRORS[error] ? <p className={styles.error} role="alert">{ERRORS[error]}</p> : null}

        {google ? (
          <a className={styles.google} href="/api/auth/google">Continue with Google</a>
        ) : (
          <p className={styles.note}>Google sign-in isn’t configured (add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET).</p>
        )}

        {!isProd && (
          <form action="/api/auth/dev" method="post" className={styles.dev}>
            <p className={styles.note}>Development only</p>
            <Button type="submit" variant="secondary">Continue as demo sender</Button>
          </form>
        )}
      </Card>
    </Scene>
  );
}
