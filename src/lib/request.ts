import "server-only";
import { headers } from "next/headers";
import { hashIp } from "@/lib/crypto";

/**
 * Client IP from proxy headers. Only trustworthy behind a proxy that sets them
 * (Vercel and most hosts do); locally it falls back to "unknown".
 */
export async function getClientIp(): Promise<string> {
  const h = await headers();
  const forwarded = h.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return h.get("x-real-ip") ?? "unknown";
}

export async function getIpHash(): Promise<string> {
  return hashIp(await getClientIp());
}

export async function getUserAgent(): Promise<string> {
  return (await headers()).get("user-agent") ?? "";
}

const BOT_RE =
  /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|telegram|discord|slack|skype|linkedin|pinterest|embedly|quora|vkshare|curl|wget|python-requests|headless/i;

/** Link-preview fetchers and scripts must never count as a recipient opening a letter. */
export const isLikelyBot = (ua: string) => !ua || BOT_RE.test(ua);
