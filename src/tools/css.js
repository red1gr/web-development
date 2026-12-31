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
