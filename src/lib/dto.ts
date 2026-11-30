import { PAPER } from "@/lib/paper";

export type DraftDTO = {
  id: string;
  title: string;
  recipientName: string;
  senderName: string;
  panels: string[];
  signature: string;
  themeId: string;
  expiryDays: number | null;
  hasPasscode: boolean;
};

export function normalizePanels(panels: string[] | null | undefined): string[] {
  const out = [...(panels ?? [])];
  while (out.length < PAPER.folds) out.push("");
  return out.slice(0, PAPER.folds);
}

export function toDraftDTO(l: {
  id: string;
  title: string;
  recipientName: string;
  senderName: string;
  panels: string[];
  signature: string;
  themeId: string;
  expiryDays: number | null;
  passcodeHash: string | null;
}): DraftDTO {
  return {
    id: l.id,
    title: l.title,
    recipientName: l.recipientName,
    senderName: l.senderName,
    panels: normalizePanels(l.panels),
    signature: l.signature,
    themeId: l.themeId,
    expiryDays: l.expiryDays,
    hasPasscode: !!l.passcodeHash,
  };
}
