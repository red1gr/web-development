// Pure logic for the playground. Mirrors src/tools; test/site.test.js keeps them in step.

/**
 * @param {string} hex
 */
export function parseHex(hex) {
  const match = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim());
  if (!match) return null;
  const digits = match[1].length === 3 ? [...match[1]].map((c) => c + c).join("") : match[1];
  return `#${digits.toLowerCase()}`;
}

/**
 * @param {string} hex
 */
function luminance(hex) {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * Contrast ratio of two colors already normalized by parseHex.
 * @param {string} foreground
 * @param {string} background
 */
export function contrastRatio(foreground, background) {
  const [light, dark] = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return (light + 0.05) / (dark + 0.05);
}

/**
 * @param {string} value
 */
export function slugify(value) {
  // Strip accents from Latin letters only: in other scripts the marks carry meaning.
  return value
    .normalize("NFKD")
    .replace(/(\p{Script=Latin})\p{M}+/gu, "$1")
    .normalize("NFC")
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * @param {string} part
 */
function decodeSegment(part) {
  const base64 = part.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(part.length / 4) * 4, "=");
  const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
  const value = JSON.parse(new TextDecoder().decode(bytes));
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("not an object");
  return value;
}

/**
 * @param {string} token
 */
export function decodeJwt(token) {
  const parts = token.split(".");
  if (parts.length !== 3) throw new Error("A JWT has three parts separated by dots.");
  try {
    return { header: decodeSegment(parts[0]), payload: decodeSegment(parts[1]) };
  } catch {
    throw new Error("The header or payload is not Base64URL-encoded JSON.");
  }
}

/**
 * Human-readable lines for the standard time claims (seconds since 1970).
 * @param {Record<string, unknown>} payload
 * @param {number} [now]
 */
export function describeClaims(payload, now = Date.now()) {
  const labels = { iat: "Issued", nbf: "Valid from", exp: "Expires" };
  return Object.entries(labels).flatMap(([claim, label]) => {
    const date = new Date(typeof payload[claim] === "number" ? payload[claim] * 1000 : NaN);
    if (Number.isNaN(date.getTime())) return [];
    const note = claim === "exp" && date.getTime() <= now ? " (expired)" : "";
    return [`${label} ${date.toISOString().replace("T", " ").slice(0, 19)} UTC${note}`];
  });
}
