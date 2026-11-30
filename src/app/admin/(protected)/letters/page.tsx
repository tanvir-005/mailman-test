import Link from "next/link";
import type { Prisma } from "@/generated/prisma/client";
import { Chip } from "@/components/ui";
import { ConfirmAction } from "@/components/ConfirmAction";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-session";
import { STATUS_META, displayStatus, formatDateTime } from "@/lib/letter-status";
import shell from "@/components/shell/shell.module.css";
import { deleteLetterPermanentlyAction, disableLetterAction, restoreLetterAction } from "../../actions";

export const metadata = { title: "Admin · Letters" };

const PAGE_SIZE = 25;
const STATUSES = ["SENT", "RETRACTED", "DISABLED"] as const;

export default async function AdminLetters({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; page?: string }>;
}) {
  await requireAdmin();
  const sp = await searchParams;
  const q = (sp.q ?? "").trim();
  const status = STATUSES.find((s) => s === sp.status);
  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);

  const where: Prisma.LetterWhereInput = {
    status: status ?? { not: "DRAFT" },
    ...(q ? { OR: [{ id: q }, { owner: { email: { contains: q, mode: "insensitive" } } }] } : {}),
  };

  const [total, letters] = await Promise.all([
    prisma.letter.count({ where }),
    prisma.letter.findMany({
      where,
      orderBy: { sentAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: { owner: { select: { email: true } }, _count: { select: { reports: true } } },
    }),
  ]);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const link = (p: number) =>
    `/admin/letters?${new URLSearchParams({ ...(q ? { q } : {}), ...(status ? { status } : {}), page: String(p) })}`;

  return (
    <main className={shell.page}>
      <div>
        <h1 className={shell.title}>Letters</h1>
        <p className={shell.sub}>{total} sent letter{total === 1 ? "" : "s"}. Contents aren’t shown here.</p>
      </div>

      <form className={shell.filters} method="get">
        <label>
          <span className={shell.small}>Search by letter ID or sender email</span>
          <input name="q" defaultValue={q} style={{ width: "100%", padding: 10, borderRadius: 8, border: "1px solid var(--border-strong)", font: "inherit" }} />
        </label>
        <label>
          <span className={shell.small}>Status</span>
          <select name="status" defaultValue={status ?? ""} style={{ width: "100%", padding: 10, borderRadius: 8, border: "1px solid var(--border-strong)", font: "inherit" }}>
            <option value="">All</option>
            {STATUSES.map((s) => <option key={s} value={s}>{s.toLowerCase()}</option>)}
          </select>
        </label>
        <button type="submit" style={{ padding: "10px 18px", borderRadius: 999, border: "1px solid var(--border-strong)", background: "var(--surface)", font: "inherit", cursor: "pointer", flex: "0 0 auto" }}>
          Filter
        </button>
      </form>

      <div className={shell.tableWrap}>
        <table className={shell.table}>
          <thead>
            <tr><th>ID</th><th>Sender</th><th>Status</th><th>Sent</th><th>Opens</th><th>Passcode</th><th>Reports</th><th>Actions</th></tr>
          </thead>
          <tbody>
            {letters.length === 0 ? (
              <tr><td colSpan={8} className={shell.muted}>No letters match.</td></tr>
            ) : (
              letters.map((l) => {
                const st = displayStatus(l);
                const meta = STATUS_META[st];
                return (
                  <tr key={l.id}>
                    <td className={shell.mono}>{l.id.slice(0, 10)}</td>
                    <td>{l.owner.email}</td>
                    <td><Chip tone={meta.tone}>{meta.label}</Chip></td>
                    <td>{formatDateTime(l.sentAt)}</td>
                    <td>{l.openCount}</td>
                    <td>{l.passcodeHash ? "Yes" : "No"}</td>
                    <td>{l._count.reports}</td>
                    <td>
                      <div className={shell.row}>
                        {l.status === "DISABLED" ? (
                          <ConfirmAction
                            trigger="Restore"
                            title="Restore this letter?"
                            confirmLabel="Restore"
                            successMessage="Letter restored"
                            action={restoreLetterAction.bind(null, l.id)}
                          >
                            The link will work again for anyone who has it.
                          </ConfirmAction>
                        ) : (
                          <ConfirmAction
                            trigger="Disable"
                            title="Disable this letter?"
                            confirmLabel="Disable"
                            confirmVariant="danger"
                            withReason
                            successMessage="Letter disabled"
                            action={disableLetterAction.bind(null, l.id)}
                          >
                            The link stops working immediately. The sender will see your reason.
                          </ConfirmAction>
                        )}
                        <ConfirmAction
                          trigger="Delete"
                          triggerVariant="ghost"
                          title="Delete permanently?"
                          confirmLabel="Delete forever"
                          confirmVariant="danger"
                          successMessage="Letter deleted"
                          action={deleteLetterPermanentlyAction.bind(null, l.id)}
                        >
                          This removes the letter and its history for good. It can’t be undone.
                        </ConfirmAction>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <div className={shell.pager}>
        <span className={shell.muted}>Page {page} of {pages}</span>
        {page > 1 ? <Link href={link(page - 1)}>Previous</Link> : null}
        {page < pages ? <Link href={link(page + 1)}>Next</Link> : null}
      </div>
    </main>
  );
}
