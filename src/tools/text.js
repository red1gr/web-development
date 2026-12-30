import { randomBytes, randomUUID } from "node:crypto";

export function slugify(text) {
  return text
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "");
}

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

/** Read a JWT without verifying it. Never trust the result for authentication. */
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
