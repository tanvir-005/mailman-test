import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { env, isProd } from "@/lib/env";
import { SESSION_COOKIE, createSessionToken, sessionCookieOptions } from "@/lib/session";

// Development-only shortcut so the app can be used before Google OAuth is configured.
export async function POST() {
  if (isProd) return new NextResponse("Not found", { status: 404 });

  const user = await prisma.user.upsert({
    where: { email: "dev@mailman.local" },
    update: {},
    create: { email: "dev@mailman.local", name: "Dev Sender" },
  });
  if (user.status !== "ACTIVE") {
    return NextResponse.redirect(new URL("/login?error=suspended", env.APP_URL), 303);
  }
  const token = await createSessionToken(user.id);
  const res = NextResponse.redirect(new URL("/app", env.APP_URL), 303);
  res.cookies.set(SESSION_COOKIE, token, sessionCookieOptions);
  return res;
}
