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

/** @param {string} text */
export function base64Encode(text) {
  return btoa(Array.from(new TextEncoder().encode(text), (byte) => String.fromCharCode(byte)).join(""));
}

/** @param {string} value */
export function base64Decode(value) {
  const clean = value.replace(/\s+/g, "").replace(/-/g, "+").replace(/_/g, "/");
  const body = clean.replace(/={1,2}$/, "");
  if (!/^[A-Za-z0-9+/]*$/.test(body) || body.length % 4 === 1) throw new Error("Invalid Base64");
  try {
    const bytes = Uint8Array.from(atob(body), (c) => c.charCodeAt(0));
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    throw new Error("The decoded bytes are not UTF-8 text");
  }
}

/**
 * Pretty-print JSON. Refuses numbers that would silently change, such as large IDs.
 * @param {string} text
 */
export function formatJson(text) {
  const value = JSON.parse(text, (_key, item) => {
    if (typeof item === "number" && Math.abs(item) > Number.MAX_SAFE_INTEGER) {
      throw new Error("A number is too large to keep exactly. Put it in quotes first.");
    }
    return item;
  });
  return JSON.stringify(value, null, 2);
}

const ISO = /^(\d{4})-(\d{2})-(\d{2})(T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2}))?$/;

/**
 * Convert a Unix timestamp (seconds or milliseconds) or an ISO 8601 date.
 * @param {string} input
 */
export function convertTime(input) {
  const value = input.trim();
  let ms = NaN;
  const iso = ISO.exec(value);
  if (/^-?\d+$/.test(value)) {
    // Ten-digit values are seconds; thirteen-digit values are milliseconds.
    ms = Math.abs(Number(value)) < 1e11 ? Number(value) * 1000 : Number(value);
  } else if (iso) {
    const [, year, month, day] = iso;
    // Date would roll 30 February over into March, so check the calendar day first.
    const calendar = new Date(`${year}-${month}-${day}T00:00Z`);
    if (!Number.isNaN(calendar.getTime()) && calendar.getUTCDate() === Number(day)) ms = Date.parse(value);
  }
  const date = new Date(ms);
  if (Number.isNaN(date.getTime())) {
    throw new Error("Use a Unix timestamp, a date like 2026-12-31, or 2026-12-31T12:00:00Z");
  }
  return { seconds: Math.floor(ms / 1000), milliseconds: ms, iso: date.toISOString() };
}

/**
 * Convert a hex or rgb() color to hex, rgb() and hsl().
 * @param {string} input
 */
export function convertColor(input) {
  const value = input.trim();
  const hex = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(value);
  const rgb = /^rgb\(\s*(\d{1,3})(?:\s*,\s*|\s+)(\d{1,3})(?:\s*,\s*|\s+)(\d{1,3})\s*\)$/i.exec(value);
  let channels;
  if (hex) {
    const digits = hex[1].length === 3 ? [...hex[1]].map((c) => c + c).join("") : hex[1];
    channels = [0, 2, 4].map((i) => parseInt(digits.slice(i, i + 2), 16));
  } else if (rgb) {
    channels = rgb.slice(1).map(Number);
  }
  if (!channels || channels.some((c) => c > 255)) {
    throw new Error("Use a color like #2234c4 or rgb(34 52 196)");
  }

  const [r, g, b] = channels.map((c) => c / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const spread = max - min;
  const light = (max + min) / 2;
  const saturation = spread === 0 ? 0 : spread / (1 - Math.abs(2 * light - 1));
  let hue = 0;
  if (spread !== 0) {
    if (max === r) hue = ((g - b) / spread + 6) % 6;
    else if (max === g) hue = (b - r) / spread + 2;
    else hue = (r - g) / spread + 4;
  }

  return {
    hex: `#${channels.map((c) => c.toString(16).padStart(2, "0")).join("")}`,
    rgb: `rgb(${channels.join(" ")})`,
    hsl: `hsl(${Math.round(hue * 60) % 360} ${Math.round(saturation * 100)}% ${Math.round(light * 100)}%)`,
  };
}

/**
 * Rewrite a name or phrase in common naming styles.
 * @param {string} input
 */
export function convertCase(input) {
  const pattern = /(?:\p{Lu}+(?!\p{Ll})|\p{Lu}?\p{Ll}+|[\p{Lo}\p{Lm}\p{Lt}\p{M}]+)\p{N}*|\p{N}+/gu;
  const words = (input.normalize("NFC").match(pattern) ?? []).map((word) => word.toLowerCase());
  if (words.length === 0) throw new Error("Enter at least one word");
  const capital = (/** @type {string} */ word) => word[0].toUpperCase() + word.slice(1);
  const pascal = words.map(capital).join("");
  return {
    camel: words[0] + words.slice(1).map(capital).join(""),
    pascal,
    snake: words.join("_"),
    kebab: words.join("-"),
    constant: words.join("_").toUpperCase(),
  };
}

/**
 * Split an absolute URL into its parts. The password is never echoed back.
 * @param {string} input
 */
export function inspectUrl(input) {
  let url;
  try {
    url = new URL(input.trim());
  } catch {
    throw new Error("Enter a full URL, such as https://example.com/path?q=1");
  }
  return {
    protocol: url.protocol.slice(0, -1),
    username: url.username,
    hasPassword: url.password !== "",
    host: url.hostname,
    port: url.port,
    path: url.pathname,
    query: [...url.searchParams],
    fragment: url.hash.slice(1),
  };
}
