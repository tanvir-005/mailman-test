"use client";
import { useState } from "react";
import { Envelope } from "@/components/letter/Envelope";
import { Scene } from "@/components/letter/Scene";
import type { SheetContent } from "@/components/letter/sheet";
import { Button } from "@/components/ui";
import { getTheme } from "@/themes";

/** Opens the real recipient experience full-screen. Nothing is recorded in preview mode. */
export function PreviewLauncher({
  content,
  themeId,
  label = "Preview as recipient",
  variant = "secondary",
}: {
  content: SheetContent;
  themeId: string;
  label?: string;
  variant?: "primary" | "secondary" | "ghost";
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant={variant} onClick={() => setOpen(true)}>{label}</Button>
      {open ? (
        <Scene theme={getTheme(themeId)} overlay>
          <Envelope content={content} mode="preview" onClose={() => setOpen(false)} />
        </Scene>
      ) : null}
    </>
  );
}
