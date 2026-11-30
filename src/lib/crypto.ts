import "server-only";
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { env } from "@/lib/env";

export const randomToken = (bytes = 18) => randomBytes(bytes).toString("base64url");

export const sha256Hex = (value: string) => createHash("sha256").update(value).digest("hex");

/** Constant-time string comparison that doesn't leak length. */
export function safeEqual(a: string, b: string): boolean {
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}

function mac(data: string) {
  return createHmac("sha256", env.SESSION_SECRET).update(data).digest("base64url");
}

/** Signed, expiring token: base64url(json).hmac */
export function signToken(payload: Record<string, unknown>, ttlMs: number): string {
  const body = Buffer.from(JSON.stringify({ ...payload, exp: Date.now() + ttlMs }), "utf8").toString(
    "base64url",
  );
  return `${body}.${mac(body)}`;
}

export function verifyToken<T extends Record<string, unknown>>(
  token: string | undefined | null,
): (T & { exp: number }) | null {
  if (!token) return null;
  const dot = token.indexOf(".");
  if (dot < 1) return null;
  const body = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  if (!safeEqual(sig, mac(body))) return null;
  try {
    const data = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as T & { exp: number };
    if (typeof data.exp !== "number" || data.exp < Date.now()) return null;
    return data;
  } catch {
    return null;
  }
}

/** One-way, keyed hash of an IP address. We never store raw IPs. */
export function hashIp(ip: string): string {
  return createHmac("sha256", env.SESSION_SECRET).update(`ip:${ip}`).digest("hex").slice(0, 32);
}
