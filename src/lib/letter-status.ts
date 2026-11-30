// Pure helpers (safe for server and client).

export type LetterStatus = "DRAFT" | "SENT" | "RETRACTED" | "DISABLED";
export type DisplayStatus =
  | "draft"
  | "sent"
  | "opened"
  | "expired"
  | "retracted"
  | "disabled"
  | "deleted";

type StatusInput = {
  status: LetterStatus;
  expiresAt: Date | null;
  openCount: number;
  deletedAt?: Date | null;
};

export function displayStatus(l: StatusInput, now = new Date()): DisplayStatus {
  if (l.deletedAt) return "deleted";
  if (l.status === "DRAFT") return "draft";
  if (l.status === "RETRACTED") return "retracted";
  if (l.status === "DISABLED") return "disabled";
  if (l.expiresAt && l.expiresAt <= now) return "expired";
  return l.openCount > 0 ? "opened" : "sent";
}

export const STATUS_META: Record<
  DisplayStatus,
  { label: string; tone: "neutral" | "info" | "success" | "warning" | "danger" }
> = {
  draft: { label: "Draft", tone: "neutral" },
  sent: { label: "Sent", tone: "info" },
  opened: { label: "Opened", tone: "success" },
  expired: { label: "Expired", tone: "warning" },
  retracted: { label: "Retracted", tone: "warning" },
  disabled: { label: "Disabled", tone: "danger" },
  deleted: { label: "Deleted", tone: "danger" },
};

/** Whether a recipient can open the letter right now. */
export function isAvailable(
  l: StatusInput & { deletedAt?: Date | null },
  now = new Date(),
): boolean {
  if (l.deletedAt) return false;
  if (l.status !== "SENT") return false;
  if (l.expiresAt && l.expiresAt <= now) return false;
  return true;
}

export const formatDateTime = (d: Date | null | undefined) =>
  d
    ? new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(d)
    : "—";

export const formatDate = (d: Date | null | undefined) =>
  d ? new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(d) : "—";
