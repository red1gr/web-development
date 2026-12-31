import { createHash, randomBytes, randomUUID } from "node:crypto";

/**
 * @param {string} text
 */
export function slugify(text) {
  // Strip accents from Latin letters only: in other scripts the marks carry meaning.
  return text
    .normalize("NFKD")
    .replace(/(\p{Script=Latin})\p{M}+/gu, "$1")
    .normalize("NFC")
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * @param {string} segment
 * @param {string} label
 */
function decodeSegment(segment, label) {
  try {
    const value = JSON.parse(Buffer.from(segment, "base64url").toString("utf8"));
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      throw new Error("not an object");
    }
    return value;
  } catch {
    throw new Error(`Invalid JWT ${label}`);
  }
}

/**
 * Read a JWT without verifying it. Never trust the result for authentication.
 * @param {string} token
 */
export function decodeJwt(token) {
  const parts = token.split(".");
  if (parts.length !== 3) throw new Error("A JWT has three parts");
  return {
    header: decodeSegment(parts[0], "header"),
    payload: decodeSegment(parts[1], "payload"),
  };
}

export function secret(bytes = 32) {
  if (!Number.isInteger(bytes) || bytes < 16 || bytes > 1024) {
    throw new Error("Size must be a whole number from 16 to 1024");
  }
  return randomBytes(bytes).toString("base64url");
}

export const uuid = () => randomUUID();

const HASH_ALGOS = new Set(["sha256", "sha384", "sha512"]);

/**
 * Hash UTF-8 text using SHA-256 (default), SHA-384, or SHA-512.
 * @param {string} text
 * @param {string} [algorithm]
 */
export function hash(text, algorithm = "sha256") {
  const algo = algorithm.toLowerCase();
  if (!HASH_ALGOS.has(algo)) {
    throw new Error(`Unsupported algorithm: ${algorithm} (use sha256, sha384, or sha512)`);
  }
  return createHash(algo).update(text, "utf8").digest("hex");
}
