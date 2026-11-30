import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { env, isProd } from "@/lib/env";
import { randomToken, signToken } from "@/lib/crypto";
import { googleEnabled, googleRedirectUri } from "@/lib/google";

export async function GET() {
  if (!googleEnabled()) return NextResponse.redirect(new URL("/login?error=oauth_disabled", env.APP_URL));

  const state = randomToken(16);
  const verifier = randomToken(32);
  const challenge = createHash("sha256").update(verifier).digest("base64url");

  const params = new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID!,
    redirect_uri: googleRedirectUri(),
    response_type: "code",
    scope: "openid email profile",
    state,
    code_challenge: challenge,
    code_challenge_method: "S256",
    prompt: "select_account",
  });

  const res = NextResponse.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params}`);
  res.cookies.set("mm_oauth", signToken({ s: state, v: verifier }, 10 * 60 * 1000), {
    httpOnly: true,
    sameSite: "lax",
    secure: isProd,
    path: "/api/auth/google",
    maxAge: 600,
  });
  return res;
}
