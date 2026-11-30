import { notFound } from "next/navigation";
import { Card, Chip } from "@/components/ui";
import { ConfirmAction } from "@/components/ConfirmAction";
import { prisma } from "@/lib/prisma";
import { audit } from "@/lib/audit";
import { requireAdmin } from "@/lib/admin-session";
import { normalizePanels } from "@/lib/dto";
import { STATUS_META, displayStatus, formatDateTime } from "@/lib/letter-status";
import shell from "@/components/shell/shell.module.css";
import { resolveReportAction } from "../../../actions";

export const metadata = { title: "Admin · Report" };

export default async function AdminReport({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const report = await prisma.report.findUnique({
    where: { id },
    include: { letter: { include: { owner: { select: { id: true, email: true, status: true } } } } },
  });
  if (!report) notFound();

  // Reading a letter's text is the one place admins see content, so it is always logged.
  await audit("admin", "report.view_content", "report", id, { letterId: report.letterId });

  const l = report.letter;
  const st = displayStatus(l);
  const meta = STATUS_META[st];
  const panels = normalizePanels(l.panels);
  const open = report.status === "OPEN";

  return (
    <main className={`${shell.page} ${shell.narrow}`}>
      <div className={shell.pageHead}>
        <div>
          <h1 className={shell.title}>Report</h1>
          <p className={shell.sub}>Received {formatDateTime(report.createdAt)}</p>
        </div>
        <Chip tone={open ? "warning" : "neutral"}>{report.status.toLowerCase()}</Chip>
      </div>

      <Card className={shell.stack}>
        <dl className={shell.kv}>
          <dt>Reason</dt><dd>{report.reason}</dd>
          <dt>Details</dt><dd>{report.details || "—"}</dd>
          <dt>Letter</dt><dd className={shell.mono}>{l.id}</dd>
          <dt>Status</dt><dd><Chip tone={meta.tone}>{meta.label}</Chip></dd>
          <dt>Sender</dt><dd>{l.owner.email} ({l.owner.status.toLowerCase()})</dd>
          {report.resolutionNote ? (<><dt>Note</dt><dd>{report.resolutionNote}</dd></>) : null}
        </dl>
      </Card>

      <Card className={shell.stack}>
        <h2 style={{ fontSize: "1.5rem" }}>Letter content</h2>
        <p className={`${shell.muted} ${shell.small}`}>Viewing this has been recorded in the audit log.</p>
        <p><strong>For:</strong> {l.recipientName || "—"} · <strong>From:</strong> {l.senderName || "—"}</p>
        {panels.map((p, i) => (
          <div key={i}>
            <p className={shell.small}>Fold {i + 1}</p>
            <div className={shell.contentBlock}>{p || "—"}</div>
          </div>
        ))}
        <div>
          <p className={shell.small}>Signature</p>
          <div className={shell.contentBlock}>{l.signature || "—"}</div>
        </div>
      </Card>

      {open ? (
        <div className={shell.row}>
          <ConfirmAction
            trigger="Disable letter and resolve"
            triggerVariant="primary"
            title="Disable this letter?"
            confirmLabel="Disable and resolve"
            confirmVariant="danger"
            withReason
            successMessage="Letter disabled, report resolved"
            action={resolveReportAction.bind(null, id, "disable")}
          >
            The link stops working immediately and the sender is told it was disabled.
          </ConfirmAction>
          <ConfirmAction
            trigger="Resolve without action"
            title="Mark as resolved?"
            confirmLabel="Resolve"
            withReason
            successMessage="Report resolved"
            action={resolveReportAction.bind(null, id, "resolve")}
          >
            The letter stays as it is.
          </ConfirmAction>
          <ConfirmAction
            trigger="Dismiss"
            triggerVariant="ghost"
            title="Dismiss this report?"
            confirmLabel="Dismiss"
            withReason
            successMessage="Report dismissed"
            action={resolveReportAction.bind(null, id, "dismiss")}
          >
            Use this for reports that don’t break the rules.
          </ConfirmAction>
        </div>
      ) : null}
    </main>
  );
}
