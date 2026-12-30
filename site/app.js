const $ = (id) => document.getElementById(id);

function parseHex(hex) {
  const match = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim());
  if (!match) return null;
  const digits = match[1].length === 3 ? [...match[1]].map((c) => c + c).join("") : match[1];
  return {
    hex: `#${digits.toLowerCase()}`,
    rgb: [0, 2, 4].map((i) => parseInt(digits.slice(i, i + 2), 16) / 255),
  };
}

function luminance(rgb) {
  const [r, g, b] = rgb.map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function updateContrast() {
  const fg = parseHex($("fg-hex").value);
  const bg = parseHex($("bg-hex").value);
  if (!fg || !bg) {
    $("contrast-ratio").textContent = "Invalid hex";
    $("contrast-badges").innerHTML = "";
    return;
  }
  $("fg-picker").value = fg.hex;
  $("bg-picker").value = bg.hex;
  $("contrast-preview").style.color = fg.hex;
  $("contrast-preview").style.background = bg.hex;

  const [light, dark] = [luminance(fg.rgb), luminance(bg.rgb)].sort((a, b) => b - a);
  const ratio = (light + 0.05) / (dark + 0.05);
  $("contrast-ratio").textContent = `${ratio.toFixed(2)}:1`;

  const checks = [
    ["AA", ratio >= 4.5],
    ["AAA", ratio >= 7],
    ["AA Large", ratio >= 3],
    ["AAA Large", ratio >= 4.5],
  ];
  $("contrast-badges").innerHTML = checks
    .map(([label, pass]) => `<span class="badge ${pass ? "pass" : "fail"}">${label} ${pass ? "pass" : "fail"}</span>`)
    .join("");
}

for (const [picker, text] of [
  ["fg-picker", "fg-hex"],
  ["bg-picker", "bg-hex"],
]) {
  $(picker).addEventListener("input", (event) => {
    $(text).value = event.target.value;
    updateContrast();
  });
  $(text).addEventListener("input", updateContrast);
}

function slugify(value) {
  // Strip accents from Latin letters only: in other scripts the marks carry meaning.
  return value
    .normalize("NFKD")
    .replace(/(\p{Script=Latin})\p{M}+/gu, "$1")
    .normalize("NFC")
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "");
}

$("slug-input").addEventListener("input", (event) => {
  $("slug-output").textContent = slugify(event.target.value);
});

async function updateHash() {
  const data = new TextEncoder().encode($("hash-input").value);
  const digest = await crypto.subtle.digest($("hash-algo").value, data);
  const hex = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
  $("hash-output").textContent = hex;
}

$("hash-input").addEventListener("input", updateHash);
$("hash-algo").addEventListener("change", updateHash);

function generateSecret() {
  const size = Math.min(1024, Math.max(16, Number($("secret-bytes").value) || 32));
  $("secret-bytes").value = String(size);
  const bytes = new Uint8Array(size);
  crypto.getRandomValues(bytes);
  const binary = String.fromCharCode(...bytes);
  $("secret-output").textContent = btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function generateUuid() {
  $("uuid-output").textContent = crypto.randomUUID();
}

$("gen-secret").addEventListener("click", generateSecret);
$("gen-uuid").addEventListener("click", generateUuid);

function decodeBase64Url(part) {
  const padded = part.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(part.length / 4) * 4, "=");
  return new TextDecoder().decode(Uint8Array.from(atob(padded), (c) => c.charCodeAt(0)));
}

$("jwt-input").addEventListener("input", (event) => {
  const token = event.target.value.trim();
  if (!token) {
    $("jwt-output").textContent = "Waiting for a JWT…";
    return;
  }
  const parts = token.split(".");
  if (parts.length !== 3) {
    $("jwt-output").textContent = "Invalid JWT: expected three dot-separated parts.";
    return;
  }
  try {
    const header = JSON.parse(decodeBase64Url(parts[0]));
    const payload = JSON.parse(decodeBase64Url(parts[1]));
    $("jwt-output").textContent = JSON.stringify({ header, payload }, null, 2);
  } catch {
    $("jwt-output").textContent = "Invalid JWT: could not decode header or payload JSON.";
  }
});

for (const button of document.querySelectorAll("[data-copy]")) {
  button.addEventListener("click", async () => {
    const text = $(button.dataset.copy).textContent;
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      button.textContent = "Copied!";
    } catch {
      button.textContent = "Copy failed";
    }
    setTimeout(() => (button.textContent = "Copy"), 1200);
  });
}

updateContrast();
updateHash();
generateSecret();
generateUuid();
