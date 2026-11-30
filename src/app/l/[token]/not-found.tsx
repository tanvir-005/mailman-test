import { Scene } from "@/components/letter/Scene";
import { Card } from "@/components/ui";
import { getTheme } from "@/themes";

// One neutral message for every reason a letter can't be opened (wrong link, retracted, expired,
// deleted, disabled). It deliberately says nothing about which one it is.
export default function LetterUnavailable() {
  return (
    <Scene theme={getTheme("sky")}>
      <Card padding="lg" style={{ textAlign: "center", maxWidth: "26rem", display: "grid", gap: 12 }}>
        <h1 style={{ fontSize: "2rem" }}>This letter isn’t available</h1>
        <p style={{ color: "var(--text-muted)" }}>
          The link may be wrong, or the sender may have taken the letter back. If you expected a letter, ask
          the sender to check the link.
        </p>
      </Card>
    </Scene>
  );
}
