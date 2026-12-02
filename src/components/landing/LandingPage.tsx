import Link from "next/link";
import { DM_Sans, Playfair_Display } from "next/font/google";
import styles from "./LandingPage.module.css";

const displayFont = Playfair_Display({
  subsets: ["latin"],
  weight: ["500", "600"],
  style: ["normal", "italic"],
  variable: "--font-landing-display",
  display: "swap",
});
const bodyFont = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-landing-body",
  display: "swap",
});

const features = [
  {
    title: "Private by link",
    description: "Share with a single, secure link.",
    icon: (
      <svg viewBox="0 0 32 24" fill="none" aria-hidden="true">
        <rect x="1.25" y="1.25" width="29.5" height="21.5" rx="4" />
        <path d="m3 4 13 10L29 4" />
      </svg>
    ),
  },
  {
    title: "Optional passcode",
    description: "Add a passcode for more privacy.",
    icon: (
      <svg viewBox="0 0 24 28" fill="none" aria-hidden="true">
        <rect x="3.5" y="11" width="17" height="15" rx="2.5" />
        <path d="M7 11V7a5 5 0 0 1 10 0v4M12 17v3" />
      </svg>
    ),
  },
  {
    title: "Real & personal",
    description: "A calm, letter-like experience.",
    icon: (
      <svg viewBox="0 0 32 26" fill="none" aria-hidden="true">
        <path d="M2 7.5 16 2l14 5.5v16H2v-16Z" />
        <path d="m3 8 13 10L29 8" />
      </svg>
    ),
  },
];

export function LandingPage({ isAuthenticated }: { isAuthenticated: boolean }) {
  const lettersHref = isAuthenticated ? "/app" : "/login";
  const writeHref = isAuthenticated ? "/app" : "/login";

  return (
    <main className={`${displayFont.variable} ${bodyFont.variable} ${styles.landing}`} id="home">
      <div className={styles.scene} aria-hidden="true" />
      <div className={styles.wash} aria-hidden="true" />

      <header className={styles.header}>
        <Link className={styles.brand} href="/" aria-label="Mailman home">
          <svg className={styles.brandMark} viewBox="0 0 32 24" fill="none" aria-hidden="true">
            <rect x="1.25" y="1.25" width="29.5" height="21.5" rx="5.5" />
            <path d="m3.5 4.5 12.5 9.5 12.5-9.5" />
          </svg>
          <span>Mailman</span>
        </Link>

        <nav className={styles.nav} aria-label="Main navigation">
          <Link className={`${styles.navLink} ${styles.active}`} href="#home" aria-current="page">
            Home
          </Link>
          <Link className={styles.navLink} href="#write">
            Write
          </Link>
          <Link className={styles.navLink} href={lettersHref}>
            Letters
          </Link>
          <Link className={styles.navLink} href="#about">
            About
          </Link>
        </nav>

        <Link className={styles.signIn} href={lettersHref}>
          {isAuthenticated ? "My letters" : "Sign in"}
        </Link>
      </header>

      <section className={styles.hero} aria-labelledby="hero-title">
        <div className={styles.heroCopy}>
          <p className={styles.eyebrow}>
            <span className={styles.eyebrowLine} />
            A little slower. A little more personal.
          </p>
          <h1 id="hero-title">
            Write a letter
            <br />
            worth <em>opening.</em>
          </h1>
          <p className={styles.intro}>
            Turn your thoughts into a real-feeling letter. Seal it, send it, and let it be opened —
            just like a letter from the post office, but for the people you choose.
          </p>
          <div className={styles.actions} id="write">
            <Link className={styles.primaryButton} href={writeHref}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="m14.5 5.5 4 4M4 20l4.2-1 11.1-11.1a2.83 2.83 0 0 0-4-4L4.2 15 4 20Z" />
              </svg>
              {isAuthenticated ? "Write a letter" : "Start writing"}
            </Link>
            <Link className={styles.quietButton} href="#about">
              <span className={styles.playIcon} aria-hidden="true">▶</span>
              See how it works
            </Link>
          </div>
          <p className={styles.handwritten}>For the words that deserve a little more time.</p>
        </div>
      </section>

      <section className={styles.featureStrip} id="about" aria-label="Mailman features">
        {features.map((feature, index) => (
          <div className={styles.featureGroup} key={feature.title}>
            {index > 0 ? <span className={styles.divider} aria-hidden="true" /> : null}
            <article className={styles.feature}>
              <span className={styles.featureIcon}>{feature.icon}</span>
              <div>
                <h2>{feature.title}</h2>
                <p>{feature.description}</p>
              </div>
            </article>
          </div>
        ))}
      </section>

      <footer className={styles.footer}>
        <span>Made for meaningful words</span>
        <span className={styles.footerMark} aria-hidden="true">✳</span>
        <span>Delivered with care</span>
      </footer>
    </main>
  );
}
