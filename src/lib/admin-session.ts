import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { isProd } from "@/lib/env";
import { signToken, verifyToken } from "@/lib/crypto";

const COOKIE = "mm_admin";
const TTL_MS = 8 * 60 * 60 * 1000;

export async function createAdminSession() {
  (await cookies()).set(COOKIE, signToken({ role: "admin" }, TTL_MS), {
    httpOnly: true,
    sameSite: "strict",
    secure: isProd,
    path: "/admin",
    maxAge: TTL_MS / 1000,
  });
}

export async function isAdmin(): Promise<boolean> {
  const data = verifyToken<{ role: string }>((await cookies()).get(COOKIE)?.value);
  return data?.role === "admin";
}

/** Call at the top of every admin page AND every admin server action. */
export async function requireAdmin() {
  if (!(await isAdmin())) redirect("/admin/login");
}

export async function destroyAdminSession() {
  (await cookies()).set(COOKIE, "", { path: "/admin", maxAge: 0 });
}
