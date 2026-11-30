import Link from "next/link";
import { Chip } from "@/components/ui";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-session";
import { formatDateTime } from "@/lib/letter-status";
import shell from "@/components/shell/shell.module.css";

export const metadata = { title: "Admin · Reports" };

export default async function AdminReports({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  await requireAdmin();
  const { show } = await searchParams;
  const all = show === "all";
  const reports = await prisma.report.findMany({
    where: all ? {} : { status: "OPEN" },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return (
    <main className={shell.page}>
      <div className={shell.pageHead}>
        <div>
          <h1 className={shell.title}>Reports</h1>
          <p className={shell.sub}>{all ? "All reports" : "Open reports"}</p>
        </div>
        <Link href={all ? "/admin/reports" : "/admin/reports?show=all"}>
          {all ? "Show only open" : "Show all"}
        </Link>
      </div>
      <div className={shell.tableWrap}>
        <table className={shell.table}>
          <thead>
            <tr><th>Received</th><th>Reason</th><th>Letter</th><th>Status</th><th /></tr>
          </thead>
          <tbody>
            {reports.length === 0 ? (
              <tr><td colSpan={5} className={shell.muted}>No reports.</td></tr>
            ) : (
              reports.map((r) => (
                <tr key={r.id}>
                  <td>{formatDateTime(r.createdAt)}</td>
                  <td>{r.reason}</td>
                  <td className={shell.mono}>{r.letterId.slice(0, 10)}</td>
                  <td>
                    <Chip tone={r.status === "OPEN" ? "warning" : r.status === "RESOLVED" ? "success" : "neutral"}>
                      {r.status.toLowerCase()}
                    </Chip>
                  </td>
                  <td><Link href={`/admin/reports/${r.id}`}>Review</Link></td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </main>
  );
}
