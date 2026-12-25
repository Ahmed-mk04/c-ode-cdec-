import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const derive = promisify(scrypt);
const options = { N: 16384, r: 8, p: 1 };

export const sha256 = (value) => createHash("sha256").update(String(value)).digest("hex");
export const randomToken = () => randomBytes(32).toString("base64url");
export const sameSecret = (left, right) =>
  timingSafeEqual(Buffer.from(sha256(left)), Buffer.from(sha256(right)));

export async function hashPassword(password) {
  const salt = randomBytes(16);
  const key = await derive(password.normalize("NFKC"), salt, 32, options);
  return `scrypt$${salt.toString("base64")}$${key.toString("base64")}`;
}

// Always spends the same effort, so a wrong team name is not faster to refuse.
const decoy = await hashPassword(randomToken());
export async function verifyPassword(password, stored) {
  const [, salt, key] = (stored ?? decoy).split("$");
  const expected = Buffer.from(key, "base64");
  const actual = await derive(String(password).normalize("NFKC"), Buffer.from(salt, "base64"), 32, options);
  return timingSafeEqual(actual, expected) && Boolean(stored);
}
