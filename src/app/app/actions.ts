"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser, destroySession } from "@/lib/session";
import { LIMITS, PAPER } from "@/lib/paper";

export async function createLetterAction(): Promise<void> {
  const user = await requireUser();
  const drafts = await prisma.letter.count({
    where: { ownerId: user.id, status: "DRAFT", deletedAt: null },
  });
  if (drafts >= LIMITS.maxDrafts) redirect("/app?error=too_many_drafts");

  const letter = await prisma.letter.create({
    data: {
      ownerId: user.id,
      senderName: (user.name ?? "").trim().slice(0, PAPER.maxNameLength),
      panels: Array.from({ length: PAPER.folds }, () => ""),
    },
  });
  redirect(`/app/letters/${letter.id}/studio`);
}

export async function logoutAction(): Promise<void> {
  await destroySession();
  redirect("/");
}
