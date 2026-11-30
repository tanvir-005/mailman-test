import type { ReactNode } from "react";
import { SiteHeader } from "@/components/shell/SiteHeader";
import { Button } from "@/components/ui";
import { requireUser } from "@/lib/session";
import { logoutAction } from "./actions";

export default async function SenderLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();
  return (
    <>
      <SiteHeader home="/app" nav={[{ href: "/app", label: "My letters" }]}>
        <span>{user.name || user.email}</span>
        <form action={logoutAction}>
          <Button type="submit" variant="ghost">Sign out</Button>
        </form>
      </SiteHeader>
      {children}
    </>
  );
}
