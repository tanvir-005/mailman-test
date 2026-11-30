import { notFound, redirect } from "next/navigation";
import { Card, Chip, Button } from "@/components/ui";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { letterUrl } from "@/lib/recipient";
import { normalizePanels } from "@/lib/dto";
import { STATUS_META, displayStatus, formatDateTime } from "@/lib/letter-status";
import shell from "@/components/shell/shell.module.css";
import { CopyLink } from "./CopyLink";
import { ConfirmAction } from "@/components/ConfirmAction";
import { PasscodeDialog } from "./PasscodeDialog";
import { PreviewLauncher } from "./PreviewLauncher";
import { deleteLetterAction, duplicateAction, retractAction } from "./actions";

export const metadata = { title: "Letter" };

export default async function LetterDetail({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const l = await prisma.letter.findFirst({ where: { id, ownerId: user.id, deletedAt: null } });
  if (!l) notFound();
  if (l.status === "DRAFT") redirect(`/app/letters/${id}/studio`);

  const failedAttempts = await prisma.passcodeAttempt.count({
    where: { letterId: id, success: false, createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } },
  });

  const status = displayStatus(l);
  const meta = STATUS_META[status];
  const live = status === "sent" || status === "opened";
  const link = l.token ? letterUrl(l.token) : null;
  const content = { recipientName: l.recipientName, panels: normalizePanels(l.panels), signature: l.signature };

  return (
    <main className={`${shell.page} ${shell.narrow}`}>
      <div className={shell.pageHead}>
        <div>
          <h1 className={shell.title}>
            {l.title.trim() || (l.recipientName.trim() ? `To ${l.recipientName.trim()}` : "Letter")}
          </h1>
          <p className={shell.sub}>
            {l.title.trim() && l.recipientName.trim() ? `To ${l.recipientName.trim()} · ` : ""}Sent {formatDateTime(l.sentAt)}
          </p>
        </div>
        <Chip tone={meta.tone}>{meta.label}</Chip>
      </div>

      {live && link ? (
        <Card className={shell.stack}>
          <h2 style={{ fontSize: "1.5rem" }}>The link</h2>
          <CopyLink link={link} />
          <p className={`${shell.muted} ${shell.small}`}>
            {l.passcodeHash
              ? "This letter has a passcode. Tell them the passcode yourself, not in the same message as the link."
              : "Anyone who has this link can read the letter."}
          </p>
        </Card>
      ) : (
        <p className={`${shell.notice} ${status === "disabled" ? shell.noticeDanger : ""}`}>
          {status === "retracted" && "You took this letter back. The link no longer works. Use “Edit as new draft” to send a corrected version."}
          {status === "expired" && "This letter has expired and the link no longer works."}
          {status === "disabled" &&
            `This letter was disabled by the Mailman team${l.disabledReason ? `: ${l.disabledReason}` : "."}`}
        </p>
      )}

      <Card className={shell.stack}>
        <h2 style={{ fontSize: "1.5rem" }}>Details</h2>
        <dl className={shell.kv}>
          <dt>Opened</dt>
          <dd>
            {l.openCount === 0
              ? "Not yet"
              : `${l.openCount} time${l.openCount === 1 ? "" : "s"} · first ${formatDateTime(l.firstOpenedAt)} · last ${formatDateTime(l.lastOpenedAt)}`}
          </dd>
          <dt>Passcode</dt>
          <dd>{l.passcodeHash ? "Yes" : "No"}</dd>
          {l.passcodeHash ? (
            <>
              <dt>Wrong attempts</dt>
              <dd>{failedAttempts} in the last 24 hours</dd>
            </>
          ) : null}
          <dt>Expires</dt>
          <dd>{l.expiresAt ? formatDateTime(l.expiresAt) : "Never"}</dd>
        </dl>
        <p className={`${shell.muted} ${shell.small}`}>
          “Opened” means someone took the letter out of the envelope. Because links can be forwarded, it can’t
          tell you who opened it.
        </p>
      </Card>

      <div className={shell.row}>
        <PreviewLauncher content={content} themeId={l.themeId} />
        {live ? <PasscodeDialog letterId={id} hasPasscode={!!l.passcodeHash} /> : null}
        <form action={duplicateAction.bind(null, id)}>
          <Button type="submit" variant="secondary">Edit as new draft</Button>
        </form>
        {live ? (
          <ConfirmAction
            trigger="Retract"
            title="Take this letter back?"
            confirmLabel="Retract letter"
            confirmVariant="danger"
            successMessage="Letter retracted"
            action={retractAction.bind(null, id)}
          >
            The link will stop working straight away. You can copy it into a new draft and send a corrected version.
          </ConfirmAction>
        ) : null}
        <ConfirmAction
          trigger="Delete"
          triggerVariant="ghost"
          title="Delete this letter?"
          confirmLabel="Delete"
          confirmVariant="danger"
          successMessage="Letter deleted"
          action={deleteLetterAction.bind(null, id)}
        >
          It disappears from your list and the link stops working. This can’t be undone.
        </ConfirmAction>
      </div>
    </main>
  );
}
