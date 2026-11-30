import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { env } from "@/lib/env";
import { verifyToken } from "@/lib/crypto";
import { googleEnabled, googleRedirectUri } from "@/lib/google";
import { SESSION_COOKIE, createSessionToken, sessionCookieOptions } from "@/lib/session";
import { PAPER } from "@/lib/paper";

type GoogleProfile = { sub?: string; email?: string; email_verified?: boolean; name?: string; picture?: string };

function back(error: string) {
  const res = NextResponse.redirect(new URL(`/login?error=${error}`, env.APP_URL));
  res.cookies.set("mm_oauth", "", { path: "/api/auth/google", maxAge: 0 });
  return res;
}

export async function GET(req: NextRequest) {
  if (!googleEnabled()) return back("oauth_disabled");

  const code = req.nextUrl.searchParams.get("code");
  const state = req.nextUrl.searchParams.get("state");
  const saved = verifyToken<{ s: string; v: string }>(req.cookies.get("mm_oauth")?.value);
  if (!code || !state || !saved || saved.s !== state) return back("oauth_failed");

  // 1. Exchange the code (PKCE) for an access token.
  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: env.GOOGLE_CLIENT_ID!,
      client_secret: env.GOOGLE_CLIENT_SECRET!,
      redirect_uri: googleRedirectUri(),
      grant_type: "authorization_code",
      code_verifier: saved.v,
    }),
  });
  if (!tokenRes.ok) return back("oauth_failed");
  const tokens = (await tokenRes.json()) as { access_token?: string };
  if (!tokens.access_token) return back("oauth_failed");

  // 2. Ask Google who this is (server to server, so no token signature handling needed).
  const infoRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
    headers: { Authorization: `Bearer ${tokens.access_token}` },
  });
  if (!infoRes.ok) return back("oauth_failed");
  const profile = (await infoRes.json()) as GoogleProfile;
  if (!profile.sub || !profile.email) return back("oauth_failed");
  if (!profile.email_verified) return back("unverified");

  const email = profile.email.toLowerCase();
  const name = profile.name?.trim().slice(0, PAPER.maxNameLength) || null;

  // 3. Find or create the user, and link the Google account.
  const linked = await prisma.account.findUnique({
    where: { provider_providerAccountId: { provider: "google", providerAccountId: profile.sub } },
    include: { user: true },
  });

  let user = linked?.user ?? (await prisma.user.findUnique({ where: { email } }));
  if (!user) {
    user = await prisma.user.create({
      data: { email, name, image: profile.picture ?? null, emailVerified: new Date() },
    });
  }
  if (!linked) {
    await prisma.account.create({
      data: { userId: user.id, type: "oidc", provider: "google", providerAccountId: profile.sub },
    });
  }
  if (user.status !== "ACTIVE") return back("suspended");

  // 4. Start the session.
  const token = await createSessionToken(user.id);
  const res = NextResponse.redirect(new URL("/app", env.APP_URL));
  res.cookies.set(SESSION_COOKIE, token, sessionCookieOptions);
  res.cookies.set("mm_oauth", "", { path: "/api/auth/google", maxAge: 0 });
  return res;
}
