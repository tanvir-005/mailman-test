"use server";

import { cookies } from "next/headers";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { isProd } from "@/lib/env";
import { verifyPasscode } from "@/lib/passcode";
import { getIpHash, getUserAgent, isLikelyBot } from "@/lib/request";
import { grantAccess, hasAccess, loadLetterByToken } from "@/lib/recipient";
import { LIMITS } from "@/lib/paper";

export type UnlockResult = { ok: true } | { ok: false; error: string; retryAfterSec?: number };

const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILS_PER_IP = 5;
const MAX_FAILS_PER_LETTER = 25;

export async function unlockAction(token: string, passcode: string): Promise<UnlockResult> {
  const unavailable = { ok: false as const, error: "This letter isn’t available." };
  const letter = await loadLetterByToken(token);
  if (!letter) return unavailable;
  if (!letter.passcodeHash) return { ok: true };
  if (typeof passcode !== "string" || passcode.length === 0 || passcode.length > 64) {
    return { ok: false, error: "Enter the passcode." };
  }

  const ipHash = await getIpHash();
  const since = new Date(Date.now() - WINDOW_MS);
  const [ipFails, letterFails] = await Promise.all([
    prisma.passcodeAttempt.count({ where: { letterId: letter.id, ipHash, success: false, createdAt: { gte: since } } }),
    prisma.passcodeAttempt.count({ where: { letterId: letter.id, success: false, createdAt: { gte: since } } }),
  ]);

  if (ipFails >= MAX_FAILS_PER_IP || letterFails >= MAX_FAILS_PER_LETTER) {
    const oldest = await prisma.passcodeAttempt.findFirst({
      where: { letterId: letter.id, success: false, createdAt: { gte: since }, ...(ipFails >= MAX_FAILS_PER_IP ? { ipHash } : {}) },
      orderBy: { createdAt: "asc" },
    });
    const freeAt = (oldest?.createdAt.getTime() ?? Date.now()) + WINDOW_MS;
    return {
      ok: false,
      error: "Too many tries. Please wait a little before trying again.",
      retryAfterSec: Math.max(1, Math.ceil((freeAt - Date.now()) / 1000)),
    };
  }

  const good = await verifyPasscode(letter.passcodeHash, passcode);
  await prisma.passcodeAttempt.create({ data: { letterId: letter.id, ipHash, success: good } });
  if (!good) {
    await prisma.passcodeAttempt.deleteMany({ where: { createdAt: { lt: new Date(Date.now() - 24 * 60 * 60 * 1000) } } });
    return { ok: false, error: "That passcode isn’t right." };
  }

  await grantAccess(letter);
  return { ok: true };
}

/** Called once when the recipient takes the letter out. Page loads and link-preview bots never count. */
export async function recordOpenAction(token: string): Promise<void> {
  const letter = await loadLetterByToken(token);
  if (!letter) return;
  if (!(await hasAccess(letter))) return;
  if (isLikelyBot(await getUserAgent())) return;

  const jar = await cookies();
  const key = `mm_o_${letter.id}`;
  if (jar.get(key)) return; // already counted in the last 30 minutes (refreshes, re-opens)
  jar.set(key, "1", { httpOnly: true, sameSite: "lax", secure: isProd, path: `/l/${token}`, maxAge: 30 * 60 });

  const now = new Date();
  await prisma.$transaction([
    prisma.letterOpen.create({ data: { letterId: letter.id } }),
    prisma.letter.update({
      where: { id: letter.id },
      data: { openCount: { increment: 1 }, lastOpenedAt: now, firstOpenedAt: letter.firstOpenedAt ?? now },
    }),
  ]);
}

const reportSchema = z.object({
  reason: z.enum(["harassment", "scam", "explicit", "other"]),
  details: z.string().trim().max(LIMITS.reportDetailsMax).optional(),
});

export type ReportResult = { ok: true } | { ok: false; error: string };

export async function reportLetterAction(token: string, input: unknown): Promise<ReportResult> {
  const parsed = reportSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Please choose a reason." };

  const letter = await loadLetterByToken(token);
  if (!letter) return { ok: false, error: "This letter isn’t available." };
  if (!(await hasAccess(letter))) return { ok: false, error: "Open the letter first." };

  const ipHash = await getIpHash();
  const recent = await prisma.report.count({
    where: { reporterIpHash: ipHash, createdAt: { gte: new Date(Date.now() - 60 * 60 * 1000) } },
  });
  if (recent >= 5) return { ok: false, error: "You’ve sent several reports recently. Please try again later." };

  const duplicate = await prisma.report.findFirst({
    where: { letterId: letter.id, reporterIpHash: ipHash, status: "OPEN" },
  });
  if (!duplicate) {
    await prisma.report.create({
      data: { letterId: letter.id, reason: parsed.data.reason, details: parsed.data.details || null, reporterIpHash: ipHash },
    });
  }
  return { ok: true };
}
