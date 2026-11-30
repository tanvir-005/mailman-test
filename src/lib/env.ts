import "server-only";
import { z } from "zod";

const emptyToUndefined = (v: unknown) => (v === "" ? undefined : v);
const optionalString = z.preprocess(emptyToUndefined, z.string().optional());
const optionalUrl = z.preprocess(emptyToUndefined, z.url().optional());

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: z.url(),
  DIRECT_URL: optionalUrl,
  APP_URL: z.url(),
  SESSION_SECRET: z.string().min(32, "must be at least 32 characters (openssl rand -base64 32)"),
  ADMIN_USERNAME: z.string().min(1),
  ADMIN_PASSWORD: z.string().min(1),
  GOOGLE_CLIENT_ID: optionalString,
  GOOGLE_CLIENT_SECRET: optionalString,
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  const lines = parsed.error.issues.map((i) => `  ${i.path.join(".")}: ${i.message}`);
  throw new Error(`Invalid environment variables:\n${lines.join("\n")}`);
}

export const env = parsed.data;

// Production safety rules. Skipped while `next build` collects pages so a local build still works.
const isBuild = process.env.NEXT_PHASE === "phase-production-build";
if (env.NODE_ENV === "production" && !isBuild) {
  const problems: string[] = [];
  if (env.ADMIN_PASSWORD === "admin" || env.ADMIN_PASSWORD.length < 12) {
    problems.push("ADMIN_PASSWORD must be at least 12 characters and not 'admin' in production");
  }
  if (!env.APP_URL.startsWith("https://")) problems.push("APP_URL must use https in production");
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) {
    problems.push("GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET are required in production");
  }
  if (problems.length) throw new Error(`Unsafe production configuration:\n  ${problems.join("\n  ")}`);
}

export const isProd = env.NODE_ENV === "production";
