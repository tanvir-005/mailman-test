import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { env, isProd } from "@/lib/env";
import { randomToken, sha256Hex } from "@/lib/crypto";

export const SESSION_COOKIE = "mm_session";
const SESSION_MS = 30 * 24 * 60 * 60 * 1000;

export const sessionCookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: isProd,
  path: "/",
  maxAge: SESSION_MS / 1000,
};

/** Creates the DB session and returns the raw cookie value (only its hash is stored). */
export async function createSessionToken(userId: string): Promise<string> {
  const token = randomToken(32);
  await prisma.session.create({
    data: { sessionToken: sha256Hex(token), userId, expires: new Date(Date.now() + SESSION_MS) },
  });
  return token;
}

export const getCurrentUser = cache(async () => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const session = await prisma.session.findUnique({
    where: { sessionToken: sha256Hex(token) },
    include: { user: true },
  });
  if (!session || session.expires < new Date()) return null;
  if (session.user.status !== "ACTIVE") return null;
  return session.user;
});

/** Call at the top of every protected page AND every server action. */
export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await prisma.session.deleteMany({ where: { sessionToken: sha256Hex(token) } });
  jar.delete(SESSION_COOKIE);
}

export const appUrl = (path: string) => new URL(path, env.APP_URL);
