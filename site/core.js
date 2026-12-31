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

/**
 * Build a CSS clamp() that grows a size smoothly between two viewport widths.
 * @param {number} min size in px at the narrow viewport
 * @param {number} max size in px at the wide viewport
 */
export function fluidSize(min, max, minViewport = 320, maxViewport = 1280) {
  if (![min, max, minViewport, maxViewport].every((n) => Number.isFinite(n) && n > 0)) {
    throw new Error("Sizes and widths must be numbers above 0");
  }
  if (min > max) throw new Error("The minimum size must not be larger than the maximum");
  if (minViewport >= maxViewport) throw new Error("The narrow width must be smaller than the wide width");

  const slope = (max - min) / (maxViewport - minViewport);
  const round = (/** @type {number} */ n) => Number(n.toFixed(4));
  const rem = (/** @type {number} */ px) => `${round(px / 16)}rem`;
  return `clamp(${rem(min)}, ${rem(min - slope * minViewport)} + ${round(slope * 100)}vw, ${rem(max)})`;
}

/** @type {Record<string, string>} */
const ENTITIES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

/** @param {string} text */
export function escapeHtml(text) {
  return text.replace(/[&<>"']/g, (char) => ENTITIES[char]);
}

/**
 * Decode numeric entities and the basic named ones. Other names are left as written.
 * @param {string} text
 */
export function unescapeHtml(text) {
  /** @type {Record<string, string>} */
  const named = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: "\u00a0" };
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, body) => {
    if (body[0] !== "#") return Object.hasOwn(named, body) ? named[body] : whole;
    const code = body[1].toLowerCase() === "x" ? parseInt(body.slice(2), 16) : Number(body.slice(1));
    return code <= 0x10ffff && (code < 0xd800 || code > 0xdfff) ? String.fromCodePoint(code) : whole;
  });
}

/**
 * Show a whole number in other bases. Accepts 255, 0xff, 0o377 or 0b11111111.
 * @param {string} input
 */
export function convertNumber(input) {
  const match = /^(-?)(0x[0-9a-f]+|0o[0-7]+|0b[01]+|\d+)$/i.exec(input.trim().replace(/_/g, ""));
  if (!match || match[2].length > 1000) {
    throw new Error("Use a whole number like 255, 0xff, 0o377 or 0b1111");
  }
  // BigInt keeps every digit, however large the number is.
  const size = BigInt(match[2]);
  const sign = match[1] && size !== 0n ? "-" : "";
  return {
    decimal: `${sign}${size}`,
    hex: `${sign}0x${size.toString(16)}`,
    octal: `${sign}0o${size.toString(8)}`,
    binary: `${sign}0b${size.toString(2)}`,
  };
}

/**
 * Convert a CSS length between px, rem and pt, assuming a 16px root font size.
 * @param {string} input
 */
export function convertUnits(input) {
  const match = /^(-?(?:\d+\.?\d*|\.\d+))\s*(px|rem|pt)?$/i.exec(input.trim());
  const px = match ? Number(match[1]) * { px: 1, rem: 16, pt: 4 / 3 }[/** @type {"px"} */ ((match[2] ?? "px").toLowerCase())] : NaN;
  if (!Number.isFinite(px)) throw new Error("Use a length like 24px, 1.5rem or 18pt");
  const round = (/** @type {number} */ n) => Number(n.toFixed(4));
  return { px: `${round(px)}px`, rem: `${round(px / 16)}rem`, pt: `${round(px * 0.75)}pt` };
}

/**
 * Count what a person would count: an emoji is one character, punctuation is not a word.
 * @param {string} text
 */
export function countText(text) {
  const segments = (/** @type {"grapheme" | "word"} */ granularity) => [
    ...new Intl.Segmenter("en", { granularity }).segment(text),
  ];
  const words = segments("word").filter((part) => part.isWordLike).length;
  return {
    characters: String(segments("grapheme").length),
    words: String(words),
    lines: String(text === "" ? 0 : text.split(/\r\n|\r|\n/).length),
    bytes: String(new TextEncoder().encode(text).length),
    // 200 words a minute is a common estimate for reading on screen.
    minutes: String(Math.ceil(words / 200)),
  };
}

/**
 * Convert Unix file permissions between 755 and rwxr-xr-x.
 * @param {string} input
 */
export function convertChmod(input) {
  const value = input.trim();
  const symbols = /^[-dl]?((?:[r-][w-][x-]){3})$/.exec(value);
  let octal;
  if (/^[0-7]{3}$/.test(value)) {
    octal = value;
  } else if (symbols) {
    octal = [0, 3, 6]
      .map((i) => [...symbols[1].slice(i, i + 3)].reduce((sum, c, bit) => sum + (c === "-" ? 0 : 4 >> bit), 0))
      .join("");
  } else {
    throw new Error("Use permissions like 755 or rwxr-xr-x");
  }
  const symbolic = [...octal]
    .map((digit) => [..."rwx"].map((c, bit) => (Number(digit) & (4 >> bit) ? c : "-")).join(""))
    .join("");
  return { octal, symbolic, command: `chmod ${octal} <file>` };
}
