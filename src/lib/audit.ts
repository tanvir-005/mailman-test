import "server-only";
import { prisma } from "@/lib/prisma";

export async function audit(
  actor: string,
  action: string,
  targetType: string,
  targetId?: string | null,
  meta?: Record<string, string | number | boolean>,
) {
  await prisma.auditLog.create({
    data: { actor, action, targetType, targetId: targetId ?? null, ...(meta ? { meta } : {}) },
  });
}
