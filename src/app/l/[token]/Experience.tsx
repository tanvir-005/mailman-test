"use client";
import { useCallback } from "react";
import { Envelope } from "@/components/letter/Envelope";
import type { SheetContent } from "@/components/letter/sheet";
import { recordOpenAction } from "./actions";
import { ReportLink } from "./ReportLink";

export function Experience({ token, content }: { token: string; content: SheetContent }) {
  const onOpened = useCallback(() => {
    void recordOpenAction(token);
  }, [token]);

  return (
    <>
      <Envelope content={content} mode="live" onOpened={onOpened} />
      <ReportLink token={token} />
    </>
  );
}
