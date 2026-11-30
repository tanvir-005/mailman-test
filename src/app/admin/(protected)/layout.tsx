import type { ReactNode } from "react";
import { SiteHeader } from "@/components/shell/SiteHeader";
import { Button } from "@/components/ui";
import { requireAdmin } from "@/lib/admin-session";
import { adminLogoutAction } from "../actions";

export const metadata = { title: "Admin", robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: ReactNode }) {
  await requireAdmin();
  return (
    <>
      <SiteHeader
        home="/admin"
        badge="Admin"
        nav={[
          { href: "/admin", label: "Overview" },
          { href: "/admin/letters", label: "Letters" },
          { href: "/admin/users", label: "Users" },
          { href: "/admin/reports", label: "Reports" },
        ]}
      >
        <form action={adminLogoutAction}>
          <Button type="submit" variant="ghost">Sign out</Button>
        </form>
      </SiteHeader>
      {children}
    </>
  );
}
