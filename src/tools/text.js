import { randomBytes } from "node:crypto";

export function slugify(text) {
  return text
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "");
}

/** Read a JWT without verifying it. Never trust the result for authentication. */
export function decodeJwt(token) {
  const parts = token.split(".");
  if (parts.length !== 3) throw new Error("A JWT has three parts");
  const [header, payload] = parts
    .slice(0, 2)
    .map((part) => JSON.parse(Buffer.from(part, "base64url").toString("utf8")));
  return { header, payload };
}

export function secret(bytes = 32) {
  if (!Number.isInteger(bytes) || bytes < 16 || bytes > 1024) {
    throw new Error("Size must be a whole number from 16 to 1024");
  }
  return randomBytes(bytes).toString("base64url");
}
