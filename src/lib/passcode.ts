// Pure Node crypto (no server-only, no env) so the seed script can use it too.
import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

const N = 16384;
const KEYLEN = 32;

function derive(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, KEYLEN, { N, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }, (err, key) =>
      err ? reject(err) : resolve(key),
    );
  });
}

export async function hashPasscode(passcode: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await derive(passcode, salt);
  return `scrypt$${N}$${salt.toString("base64url")}$${key.toString("base64url")}`;
}

/** Always does one derivation, even for a missing/invalid hash, so timing doesn't leak anything. */
export async function verifyPasscode(stored: string | null | undefined, input: string) {
  const [scheme, n, saltB64, hashB64] = (stored ?? "").split("$");
  if (scheme !== "scrypt" || n !== String(N) || !saltB64 || !hashB64) {
    await derive(input, Buffer.alloc(16));
    return false;
  }
  const expected = Buffer.from(hashB64, "base64url");
  const key = await derive(input, Buffer.from(saltB64, "base64url"));
  return key.length === expected.length && timingSafeEqual(key, expected);
}
