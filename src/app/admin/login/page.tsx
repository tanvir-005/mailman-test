import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/admin-session";
import { AdminLoginForm } from "./AdminLoginForm";
import styles from "./login.module.css";

export const metadata = { title: "Admin sign in", robots: { index: false, follow: false } };

export default async function AdminLoginPage() {
  if (await isAdmin()) redirect("/admin");
  return (
    <main className={styles.wrap}>
      <AdminLoginForm />
    </main>
  );
}
