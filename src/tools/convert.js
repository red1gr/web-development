/**
 * Encode UTF-8 text as Base64.
 * @param {string} text
 */
export function base64Encode(text) {
  return Buffer.from(text, "utf8").toString("base64");
}

/**
 * Decode Base64 or Base64URL into text. Rejects anything that is not valid UTF-8 text.
 * @param {string} value
 */
export function base64Decode(value) {
  const clean = value.replace(/\s+/g, "").replace(/-/g, "+").replace(/_/g, "/");
  const body = clean.replace(/={1,2}$/, "");
  if (!/^[A-Za-z0-9+/]*$/.test(body) || body.length % 4 === 1) throw new Error("Invalid Base64");
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(Buffer.from(body, "base64"));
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
