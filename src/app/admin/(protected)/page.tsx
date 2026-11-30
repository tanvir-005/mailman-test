import { Card } from "@/components/ui";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-session";
import { formatDateTime } from "@/lib/letter-status";
import shell from "@/components/shell/shell.module.css";

export default async function AdminOverview() {
  await requireAdmin();
  const day = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const week = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const [users, suspended, drafts, sent, retracted, disabled, opened, sentToday, sentWeek, openReports, recent] =
    await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { status: "SUSPENDED" } }),
      prisma.letter.count({ where: { status: "DRAFT", deletedAt: null } }),
      prisma.letter.count({ where: { status: "SENT" } }),
      prisma.letter.count({ where: { status: "RETRACTED" } }),
      prisma.letter.count({ where: { status: "DISABLED" } }),
      prisma.letter.count({ where: { status: "SENT", openCount: { gt: 0 } } }),
      prisma.letter.count({ where: { sentAt: { gte: day } } }),
      prisma.letter.count({ where: { sentAt: { gte: week } } }),
      prisma.report.count({ where: { status: "OPEN" } }),
      prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 12 }),
    ]);

  const openRate = sent > 0 ? Math.round((opened / sent) * 100) : 0;
  const stats: Array<[string, string | number]> = [
    ["Users", users],
    ["Suspended users", suspended],
    ["Drafts", drafts],
    ["Sent letters (live)", sent],
    ["Opened", `${openRate}%`],
    ["Sent in 24h", sentToday],
    ["Sent in 7 days", sentWeek],
    ["Retracted", retracted],
    ["Disabled", disabled],
    ["Open reports", openReports],
  ];

  return (
    <main className={shell.page}>
      <div>
        <h1 className={shell.title}>Overview</h1>
        <p className={shell.sub}>Metadata only. Letter text is only visible on a reported letter.</p>
      </div>

      <div className={shell.stats}>
        {stats.map(([label, value]) => (
          <Card key={label} className={shell.stat}>
            <span className={shell.statValue}>{value}</span>
            <span className={shell.statLabel}>{label}</span>
          </Card>
        ))}
      </div>

      <section className={shell.stack}>
        <h2 style={{ fontSize: "1.75rem" }}>Recent activity</h2>
        <div className={shell.tableWrap}>
          <table className={shell.table}>
            <thead>
              <tr><th>When</th><th>Actor</th><th>Action</th><th>Target</th></tr>
            </thead>
            <tbody>
              {recent.length === 0 ? (
                <tr><td colSpan={4} className={shell.muted}>Nothing yet.</td></tr>
              ) : (
                recent.map((a) => (
                  <tr key={a.id}>
                    <td>{formatDateTime(a.createdAt)}</td>
                    <td>{a.actor}</td>
                    <td className={shell.mono}>{a.action}</td>
                    <td className={shell.mono}>{a.targetType}{a.targetId ? ` · ${a.targetId.slice(0, 10)}` : ""}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
