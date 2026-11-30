import { z } from "zod";
import { EXPIRY_OPTIONS, LIMITS, PAPER } from "@/lib/paper";
import { isThemeId } from "@/themes";

const lineCount = (s: string) => s.split("\n").length;

export const passcodeValueSchema = z.string().min(LIMITS.passcodeMin).max(LIMITS.passcodeMax);

export const contentSchema = z.object({
  title: z.string().max(LIMITS.maxTitleLength),
  recipientName: z.string().max(PAPER.maxNameLength),
  senderName: z.string().max(PAPER.maxNameLength),
  panels: z
    .array(
      z
        .string()
        .max(PAPER.maxCharsPerFold)
        .refine((s) => lineCount(s) <= PAPER.maxLinesPerFold),
    )
    .length(PAPER.folds),
  signature: z.string().max(PAPER.maxSignatureLength),
  themeId: z.string().refine(isThemeId),
  expiryDays: z
    .number()
    .int()
    .nullable()
    .refine((v) => v === null || EXPIRY_OPTIONS.some((o) => o.days === v)),
});

export const saveSchema = contentSchema.extend({
  passcode: z.discriminatedUnion("mode", [
    z.object({ mode: z.literal("keep") }),
    z.object({ mode: z.literal("remove") }),
    z.object({ mode: z.literal("set"), value: passcodeValueSchema }),
  ]),
});

export type SaveInput = z.infer<typeof saveSchema>;
