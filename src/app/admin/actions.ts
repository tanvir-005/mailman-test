"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { env } from "@/lib/env";
import { audit } from "@/lib/audit";
import { safeEqual } from "@/lib/crypto";
import { getIpHash } from "@/lib/request";
import { createAdminSession, destroyAdminSession, requireAdmin } from "@/lib/admin-session";
import { fail, ok, type ActionResult } from "@/lib/action-result";

export type AdminLoginState = { error?: string } | null;

const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_MAX_FAILS = 5;

export async function adminLoginAction(_prev: AdminLoginState, formData: FormData): Promise<AdminLoginState> {
  const username = String(formData.get("username") ?? "");
  const password = String(formData.get("password") ?? "");

  const ipHash = await getIpHash();
  const recentFails = await prisma.auditLog.count({
    where: {
      action: "admin.login_failed",
      targetType: "ip",
      targetId: ipHash,
      createdAt: { gte: new Date(Date.now() - LOGIN_WINDOW_MS) },
    },
  });
  if (recentFails >= LOGIN_MAX_FAILS) return { error: "Too many attempts. Try again in a few minutes." };

  // Evaluate both so timing doesn't reveal which one was wrong.
  const userOk = safeEqual(username, env.ADMIN_USERNAME);
  const passOk = safeEqual(password, env.ADMIN_PASSWORD);
  if (!(userOk && passOk)) {
    await audit("system", "admin.login_failed", "ip", ipHash);
    return { error: "Wrong username or password." };
  }

  await createAdminSession();
  await audit("admin", "admin.login", "session");
  redirect("/admin");
}

export async function adminLogoutAction(): Promise<void> {
  await destroyAdminSession();
  redirect("/admin/login");
}

export async function disableLetterAction(id: string, reason: string): Promise<ActionResult> {
  await requireAdmin();
  const res = await prisma.letter.updateMany({
    where: { id, status: { in: ["SENT", "RETRACTED"] } },
    data: { status: "DISABLED", disabledAt: new Date(), disabledReason: reason || null },
  });
  if (res.count === 0) return fail("That letter can’t be disabled.");
  await audit("admin", "letter.disable", "letter", id, reason ? { reason } : undefined);
  revalidatePath("/admin", "layout");
  return ok();
}

export async function restoreLetterAction(id: string): Promise<ActionResult> {
  await requireAdmin();
  const letter = await prisma.letter.findUnique({ where: { id } });
  if (!letter || letter.status !== "DISABLED") return fail("That letter isn’t disabled.");
  await prisma.letter.update({
    where: { id },
    data: { status: letter.retractedAt ? "RETRACTED" : "SENT", disabledAt: null, disabledReason: null },
  });
  await audit("admin", "letter.restore", "letter", id);
  revalidatePath("/admin", "layout");
  return ok();
}

export async function deleteLetterPermanentlyAction(id: string): Promise<ActionResult> {
  await requireAdmin();
  const letter = await prisma.letter.findUnique({ where: { id }, select: { id: true } });
  if (!letter) return fail("That letter no longer exists.");
  await prisma.letter.delete({ where: { id } });
  await audit("admin", "letter.delete", "letter", id);
  revalidatePath("/admin", "layout");
  return ok();
}

export async function suspendUserAction(id: string, reason: string): Promise<ActionResult> {
  await requireAdmin();
  const res = await prisma.user.updateMany({ where: { id, status: "ACTIVE" }, data: { status: "SUSPENDED" } });
  if (res.count === 0) return fail("That user can’t be suspended.");
  await prisma.session.deleteMany({ where: { userId: id } }); // sign them out everywhere
  await audit("admin", "user.suspend", "user", id, reason ? { reason } : undefined);
  revalidatePath("/admin", "layout");
  return ok();
}

export async function unsuspendUserAction(id: string): Promise<ActionResult> {
  await requireAdmin();
  const res = await prisma.user.updateMany({ where: { id, status: "SUSPENDED" }, data: { status: "ACTIVE" } });
  if (res.count === 0) return fail("That user isn’t suspended.");
  await audit("admin", "user.unsuspend", "user", id);
  revalidatePath("/admin", "layout");
  return ok();
}

export type ReportOutcome = "dismiss" | "resolve" | "disable";

export async function resolveReportAction(
  reportId: string,
  outcome: ReportOutcome,
  note: string,
): Promise<ActionResult> {
  await requireAdmin();
  const report = await prisma.report.findUnique({ where: { id: reportId } });
  if (!report) return fail("Report not found.");

  if (outcome === "disable") {
    await prisma.letter.updateMany({
      where: { id: report.letterId, status: { in: ["SENT", "RETRACTED"] } },
      data: { status: "DISABLED", disabledAt: new Date(), disabledReason: note || "Reported content" },
    });
    await audit("admin", "letter.disable", "letter", report.letterId, { via: "report", reportId });
  }

  await prisma.report.update({
    where: { id: reportId },
    data: {
      status: outcome === "dismiss" ? "DISMISSED" : "RESOLVED",
      resolutionNote: note || null,
      resolvedAt: new Date(),
    },
  });
  await audit("admin", `report.${outcome}`, "report", reportId);
  revalidatePath("/admin", "layout");
  return ok();
}
