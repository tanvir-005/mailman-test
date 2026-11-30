"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { randomToken } from "@/lib/crypto";
import { hashPasscode } from "@/lib/passcode";
import { LIMITS } from "@/lib/paper";
import { contentSchema, passcodeValueSchema, saveSchema } from "@/lib/letter-schema";
import { normalizePanels } from "@/lib/dto";
import { letterUrl } from "@/lib/recipient";
import { fail, ok, type ActionResult } from "@/lib/action-result";

async function ownedLetter(id: string, userId: string) {
  return prisma.letter.findFirst({ where: { id, ownerId: userId, deletedAt: null } });
}

export async function saveDraftAction(id: string, input: unknown): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = saveSchema.safeParse(input);
  if (!parsed.success) return fail("Some details are too long or invalid.");
  const data = parsed.data;

  const letter = await ownedLetter(id, user.id);
  if (!letter || letter.status !== "DRAFT") return fail("This draft can’t be edited any more.");

  await prisma.letter.update({
    where: { id },
    data: {
      title: data.title.trim(),
      recipientName: data.recipientName.trim(),
      senderName: data.senderName.trim(),
      panels: data.panels,
      signature: data.signature.trim(),
      themeId: data.themeId,
      expiryDays: data.expiryDays,
      passcodeHash:
        data.passcode.mode === "set"
          ? await hashPasscode(data.passcode.value)
          : data.passcode.mode === "remove"
            ? null
            : undefined,
    },
  });
  return ok();
}

export type SendResult = { ok: true; link: string; hasPasscode: boolean } | { ok: false; error: string };

export async function sendLetterAction(id: string): Promise<SendResult> {
  const user = await requireUser();
  const letter = await ownedLetter(id, user.id);
  if (!letter || letter.status !== "DRAFT") return { ok: false, error: "This letter has already been sent." };

  const content = contentSchema.safeParse({
    title: letter.title,
    recipientName: letter.recipientName,
    senderName: letter.senderName,
    panels: normalizePanels(letter.panels),
    signature: letter.signature,
    themeId: letter.themeId,
    expiryDays: letter.expiryDays,
  });
  if (!content.success) return { ok: false, error: "Something in the letter is too long. Go back and shorten it." };
  if (!letter.recipientName.trim()) return { ok: false, error: "Add who the letter is for." };
  if (!normalizePanels(letter.panels).some((p) => p.trim())) return { ok: false, error: "Write something first." };

  const sentToday = await prisma.letter.count({
    where: { ownerId: user.id, sentAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } },
  });
  if (sentToday >= LIMITS.dailySendLimit) {
    return { ok: false, error: `You’ve reached today’s limit of ${LIMITS.dailySendLimit} letters. Try again tomorrow.` };
  }

  const now = new Date();
  const expiresAt = letter.expiryDays ? new Date(now.getTime() + letter.expiryDays * 86_400_000) : null;

  for (let attempt = 0; attempt < 4; attempt++) {
    const token = randomToken(18);
    try {
      const res = await prisma.letter.updateMany({
        where: { id, ownerId: user.id, status: "DRAFT", deletedAt: null },
        data: { status: "SENT", token, sentAt: now, expiresAt },
      });
      if (res.count === 0) return { ok: false, error: "This letter has already been sent." };
      revalidatePath("/app");
      return { ok: true, link: letterUrl(token), hasPasscode: !!letter.passcodeHash };
    } catch (e) {
      if ((e as { code?: string }).code === "P2002") continue; // token collision, try another
      throw e;
    }
  }
  return { ok: false, error: "Couldn’t create a link. Please try again." };
}

export async function retractAction(id: string): Promise<ActionResult> {
  const user = await requireUser();
  const res = await prisma.letter.updateMany({
    where: { id, ownerId: user.id, status: "SENT", deletedAt: null },
    data: { status: "RETRACTED", retractedAt: new Date() },
  });
  if (res.count === 0) return fail("This letter can’t be retracted.");
  revalidatePath("/app");
  revalidatePath(`/app/letters/${id}`);
  return ok();
}

/** "Edit as new draft": copies the content into a fresh draft. The old link is left as it is. */
export async function duplicateAction(id: string): Promise<void> {
  const user = await requireUser();
  const letter = await ownedLetter(id, user.id);
  if (!letter) redirect("/app");

  const drafts = await prisma.letter.count({ where: { ownerId: user.id, status: "DRAFT", deletedAt: null } });
  if (drafts >= LIMITS.maxDrafts) redirect("/app?error=too_many_drafts");

  const copy = await prisma.letter.create({
    data: {
      ownerId: user.id,
      title: letter.title,
      recipientName: letter.recipientName,
      senderName: letter.senderName,
      panels: normalizePanels(letter.panels),
      signature: letter.signature,
      themeId: letter.themeId,
      paperType: letter.paperType,
      expiryDays: letter.expiryDays,
      copiedFromId: letter.id,
    },
  });
  redirect(`/app/letters/${copy.id}/studio`);
}

export async function deleteLetterAction(id: string): Promise<void> {
  const user = await requireUser();
  const letter = await ownedLetter(id, user.id);
  if (letter) {
    if (letter.status === "DRAFT") await prisma.letter.delete({ where: { id } });
    else await prisma.letter.update({ where: { id }, data: { deletedAt: new Date() } });
  }
  revalidatePath("/app");
  redirect("/app");
}

/** Change or remove the passcode of a sent letter. Anyone already unlocked must enter the new one. */
export async function setPasscodeAction(id: string, passcode: string | null): Promise<ActionResult> {
  const user = await requireUser();
  const letter = await ownedLetter(id, user.id);
  if (!letter || letter.status !== "SENT") return fail("The passcode can only be changed on a sent letter.");

  let passcodeHash: string | null = null;
  if (passcode !== null) {
    const parsed = passcodeValueSchema.safeParse(passcode);
    if (!parsed.success) return fail(`Use ${LIMITS.passcodeMin} to ${LIMITS.passcodeMax} characters.`);
    passcodeHash = await hashPasscode(parsed.data);
  }
  await prisma.letter.update({ where: { id }, data: { passcodeHash } });
  revalidatePath(`/app/letters/${id}`);
  return ok();
}

