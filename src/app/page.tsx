import Link from "next/link";
import { Scene } from "@/components/letter/Scene";
import { Logo } from "@/components/shell/Logo";
import { LinkButton } from "@/components/ui";
import { getCurrentUser } from "@/lib/session";
import { getTheme } from "@/themes";
import styles from "./landing.module.css";

export default async function Home() {
  const user = await getCurrentUser();
  return (
    <Scene theme={getTheme("sky")}>
      <div className={styles.hero}>
        <span className={styles.logo}><Logo size={44} /></span>
        <h1 className={styles.title}>Write a letter worth opening.</h1>
        <p className={styles.lead}>
          Fold your words into a real-feeling paper letter, seal it in an envelope, and send it as a private link.
          They open the flap, slide it out, and unfold it, one fold at a time.
        </p>
        <div className={styles.actions}>
          <LinkButton href={user ? "/app" : "/login"} size="lg">
            {user ? "Go to my letters" : "Start writing"}
          </LinkButton>
        </div>
        <ul className={styles.points}>
          <li><strong>Private by link</strong><span>A long random link, nothing public.</span></li>
          <li><strong>Optional passcode</strong><span>Only the right person gets in.</span></li>
          <li><strong>Made to feel real</strong><span>Envelope, seal and folded paper.</span></li>
        </ul>
        <p className={styles.foot}>
          <Link href="/login">Sign in</Link>
        </p>
      </div>
    </Scene>
  );
}
