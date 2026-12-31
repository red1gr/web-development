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
