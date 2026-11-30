"use client";
import { Button, useToast } from "@/components/ui";
import shell from "@/components/shell/shell.module.css";

export function CopyLink({ link }: { link: string }) {
  const { push } = useToast();
  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      push("Link copied", "success");
    } catch {
      push("Couldn’t copy. Select the link and copy it by hand.", "danger");
    }
  }

  async function share() {
    try {
      await navigator.share({ title: "A letter for you", url: link });
    } catch {
      /* the person closed the share sheet */
    }
  }

  return (
    <div className={shell.linkBox}>
      <span className={shell.linkText}>{link}</span>
      <Button onClick={copy}>Copy link</Button>
      {canShare ? <Button variant="secondary" onClick={share}>Share…</Button> : null}
    </div>
  );
}
