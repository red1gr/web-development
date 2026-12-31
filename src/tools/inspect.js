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
