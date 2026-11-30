import "server-only";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { env, isProd } from "@/lib/env";
import { sha256Hex, signToken, verifyToken } from "@/lib/crypto";
import { isAvailable } from "@/lib/letter-status";

const TOKEN_RE = /^[A-Za-z0-9_-]{16,64}$/;
const ACCESS_TTL_MS = 24 * 60 * 60 * 1000;

export const letterUrl = (token: string) => `${env.APP_URL}/l/${token}`;

/** Returns the letter only if a recipient may open it right now; otherwise null (one neutral outcome). */
export async function loadLetterByToken(token: string) {
  if (!TOKEN_RE.test(token)) return null;
  const letter = await prisma.letter.findUnique({
    where: { token },
    include: { owner: { select: { status: true } } },
  });
  if (!letter) return null;
  if (letter.owner.status !== "ACTIVE") return null;
  if (!isAvailable(letter)) return null;
  return letter;
}

export type RecipientLetter = NonNullable<Awaited<ReturnType<typeof loadLetterByToken>>>;

const fingerprint = (passcodeHash: string) => sha256Hex(passcodeHash).slice(0, 16);
const accessCookie = (letterId: string) => `mm_l_${letterId}`;

/** True when no passcode is set, or the visitor holds a valid unlock cookie for the CURRENT passcode. */
export async function hasAccess(letter: RecipientLetter): Promise<boolean> {
  if (!letter.passcodeHash) return true;
  const data = verifyToken<{ l: string; p: string }>(
    (await cookies()).get(accessCookie(letter.id))?.value,
  );
  return !!data && data.l === letter.id && data.p === fingerprint(letter.passcodeHash);
}

export async function grantAccess(letter: RecipientLetter) {
  if (!letter.passcodeHash || !letter.token) return;
  (await cookies()).set(
    accessCookie(letter.id),
    signToken({ l: letter.id, p: fingerprint(letter.passcodeHash) }, ACCESS_TTL_MS),
    {
      httpOnly: true,
      sameSite: "lax",
      secure: isProd,
      path: `/l/${letter.token}`,
      maxAge: ACCESS_TTL_MS / 1000,
    },
  );
}
