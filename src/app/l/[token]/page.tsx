import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Scene } from "@/components/letter/Scene";
import { getTheme } from "@/themes";
import { hasAccess, loadLetterByToken } from "@/lib/recipient";
import { PasscodeGate } from "./PasscodeGate";
import { Experience } from "./Experience";

// Generic on purpose: link previews (WhatsApp, Messenger…) must never see the letter's contents or names.
export const metadata: Metadata = {
  title: "A letter for you",
  description: "Someone sent you a letter. Open it to read.",
  robots: { index: false, follow: false },
  openGraph: { title: "You have a letter", description: "Open it to read.", type: "website" },
  twitter: { card: "summary", title: "You have a letter", description: "Open it to read." },
};

export default async function LetterPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const letter = await loadLetterByToken(token);
  if (!letter) notFound();

  const theme = getTheme(letter.themeId);

  if (!(await hasAccess(letter))) {
    return (
      <Scene theme={theme}>
        <PasscodeGate token={token} senderName={letter.senderName} />
      </Scene>
    );
  }

  return (
    <Scene theme={theme}>
      <Experience
        token={token}
        content={{
          recipientName: letter.recipientName,
          panels: letter.panels,
          signature: letter.signature,
        }}
      />
    </Scene>
  );
}
