import { Chip } from "@/components/ui";
import { ConfirmAction } from "@/components/ConfirmAction";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-session";
import { formatDate } from "@/lib/letter-status";
import shell from "@/components/shell/shell.module.css";
import { suspendUserAction, unsuspendUserAction } from "../../actions";

export const metadata = { title: "Admin · Users" };

export default async function AdminUsers() {
  await requireAdmin();
  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    take: 200,
    include: { _count: { select: { letters: true } } },
  });

  return (
    <main className={shell.page}>
      <div>
        <h1 className={shell.title}>Users</h1>
        <p className={shell.sub}>{users.length} most recent accounts.</p>
      </div>
      <div className={shell.tableWrap}>
        <table className={shell.table}>
          <thead>
            <tr><th>Email</th><th>Name</th><th>Status</th><th>Letters</th><th>Joined</th><th>Actions</th></tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td>{u.email ?? "—"}</td>
                <td>{u.name ?? "—"}</td>
                <td><Chip tone={u.status === "ACTIVE" ? "success" : "danger"}>{u.status === "ACTIVE" ? "Active" : "Suspended"}</Chip></td>
                <td>{u._count.letters}</td>
                <td>{formatDate(u.createdAt)}</td>
                <td>
                  {u.status === "ACTIVE" ? (
                    <ConfirmAction
                      trigger="Suspend"
                      title="Suspend this user?"
                      confirmLabel="Suspend"
                      confirmVariant="danger"
                      withReason
                      successMessage="User suspended"
                      action={suspendUserAction.bind(null, u.id)}
                    >
                      They’re signed out everywhere and can’t write or send. Letters they already sent stop opening
                      for recipients until you unsuspend them.
                    </ConfirmAction>
                  ) : (
                    <ConfirmAction
                      trigger="Unsuspend"
                      title="Unsuspend this user?"
                      confirmLabel="Unsuspend"
                      successMessage="User unsuspended"
                      action={unsuspendUserAction.bind(null, u.id)}
                    >
                      They can sign in again and their letters open normally.
                    </ConfirmAction>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}
