import {
  base64Decode,
  base64Encode,
  contrastRatio,
  convertChmod,
  convertCase,
  convertColor,
  convertNumber,
  convertTime,
  convertUnits,
  countText,
  decodeJwt,
  describeClaims,
  escapeHtml,
  fluidSize,
  formatJson,
  inspectUrl,
  parseHex,
  slugify,
  unescapeHtml,
} from "./core.js";

// Every id used here exists in index.html; the browser tests cover each one.
const $ = (/** @type {string} */ id) => /** @type {HTMLInputElement} */ (document.getElementById(id));

// One tool at a time, chosen by the URL hash so each tool can be linked.
const panels = /** @type {HTMLElement[]} */ ([...document.querySelectorAll(".panel")]);

function showTool() {
  const active = panels.find((panel) => `#${panel.id}` === location.hash) ?? panels[0];
  for (const panel of panels) panel.hidden = panel !== active;
  for (const link of /** @type {NodeListOf<HTMLAnchorElement>} */ (document.querySelectorAll(".tools a"))) {
    if (link.hash === `#${active.id}`) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
}

addEventListener("hashchange", showTool);

/** @type {[string, number][]} */
const GRADES = [
  ["Normal text, AA", 4.5],
  ["Normal text, AAA", 7],
  ["Large text, AA", 3],
  ["Large text, AAA", 4.5],
];

function updateContrast() {
  const fg = parseHex($("fg-hex").value);
  const bg = parseHex($("bg-hex").value);
  $("fg-hex").setAttribute("aria-invalid", String(!fg));
  $("bg-hex").setAttribute("aria-invalid", String(!bg));
  if (!fg || !bg) {
    $("contrast-ratio").textContent = "Enter a hex color";
    $("contrast-grades").replaceChildren();
    return;
  }
  $("fg-picker").value = fg;
  $("bg-picker").value = bg;
  $("specimen").style.color = fg;
  $("specimen").style.background = bg;

  const ratio = contrastRatio(fg, bg);
  $("contrast-ratio").textContent = `${ratio.toFixed(2)}:1`;
  $("contrast-grades").replaceChildren(
    ...GRADES.map(([label, minimum]) => {
      const item = document.createElement("li");
      const pass = ratio >= minimum;
      item.className = pass ? "pass" : "fail";
      const name = document.createElement("span");
      name.textContent = label;
      const result = document.createElement("strong");
      result.textContent = pass ? "Pass" : "Fail";
      item.append(name, result);
      return item;
    }),
  );
}

for (const side of ["fg", "bg"]) {
  $(`${side}-picker`).addEventListener("input", () => {
    $(`${side}-hex`).value = $(`${side}-picker`).value;
    updateContrast();
  });
  $(`${side}-hex`).addEventListener("input", updateContrast);
}

$("swap").addEventListener("click", () => {
  [$("fg-hex").value, $("bg-hex").value] = [$("bg-hex").value, $("fg-hex").value];
  updateContrast();
});

function updateSlug() {
  $("slug-output").textContent = slugify($("slug-input").value);
}
$("slug-input").addEventListener("input", updateSlug);

let hashRun = 0;
async function updateHash() {
  const run = ++hashRun;
  const data = new TextEncoder().encode($("hash-input").value);
  const digest = await crypto.subtle.digest($("hash-algo").value, data);
  // A slower, older digest must not overwrite a newer one.
  if (run !== hashRun) return;
  $("hash-output").textContent = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
$("hash-input").addEventListener("input", updateHash);
$("hash-algo").addEventListener("change", updateHash);

function generateSecret() {
  const size = Math.trunc(Math.min(1024, Math.max(16, Number($("secret-bytes").value) || 32)));
  $("secret-bytes").value = String(size);
  const binary = String.fromCharCode(...crypto.getRandomValues(new Uint8Array(size)));
  $("secret-output").textContent = btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function generateUuid() {
  $("uuid-output").textContent = crypto.randomUUID();
}

$("gen-secret").addEventListener("click", generateSecret);
$("gen-uuid").addEventListener("click", generateUuid);

function updateJwt() {
  const token = $("jwt-input").value.trim();
  let output = "The decoded header and payload appear here.";
  let claims = "";
  if (token) {
    try {
      const decoded = decodeJwt(token);
      output = JSON.stringify(decoded, null, 2);
      claims = describeClaims(decoded.payload).join("\n");
    } catch (error) {
      output = /** @type {Error} */ (error).message;
    }
  }
  $("jwt-output").textContent = output;
  $("jwt-claims").textContent = claims;
}
$("jwt-input").addEventListener("input", updateJwt);

/**
 * Show a conversion, or why the input could not be converted. Errors are not copyable.
 * @param {string} name
 * @param {() => string} convert
 */
function render(name, convert) {
  let text;
  let failed = false;
  try {
    text = convert();
  } catch (error) {
    text = /** @type {Error} */ (error).message;
    failed = true;
  }
  $(`${name}-output`).textContent = text;
  /** @type {HTMLButtonElement} */ (document.querySelector(`[data-copy="${name}-output"]`)).disabled = failed;
}

function updateBase64() {
  const convert = $("base64-mode").value === "decode" ? base64Decode : base64Encode;
  render("base64", () => convert($("base64-input").value));
}
$("base64-input").addEventListener("input", updateBase64);
$("base64-mode").addEventListener("change", updateBase64);

function updateJson() {
  render("json", () => formatJson($("json-input").value));
}
$("json-input").addEventListener("input", updateJson);

function updateTime() {
  render("time", () => {
    const { seconds, milliseconds, iso } = convertTime($("time-input").value);
    return `${iso}\nseconds: ${seconds}\nmilliseconds: ${milliseconds}`;
  });
}

function useNow() {
  $("time-input").value = String(Math.floor(Date.now() / 1000));
  updateTime();
}
$("time-input").addEventListener("input", updateTime);
$("time-now").addEventListener("click", useNow);

/**
 * Fill one row per converted value, or explain why there is nothing to show.
 * @param {string} name
 * @param {(value: string) => Record<string, string>} convert
 */
function renderRows(name, convert) {
  /** @type {Record<string, string>} */
  let values = {};
  let message = "";
  try {
    values = convert($(`${name}-input`).value);
  } catch (error) {
    message = /** @type {Error} */ (error).message;
  }
  $(`${name}-error`).textContent = message;
  for (const button of /** @type {NodeListOf<HTMLButtonElement>} */ (
    document.querySelectorAll(`#${name} [data-copy]`)
  )) {
    const id = button.dataset.copy ?? "";
    $(id).textContent = values[id.slice(name.length + 1)] ?? "";
    button.disabled = message !== "";
  }
}

const updateColor = () => renderRows("color", convertColor);
const updateCase = () => renderRows("case", convertCase);
const updateUrl = () => render("url", () => JSON.stringify(inspectUrl($("url-input").value), null, 2));
$("color-input").addEventListener("input", updateColor);
$("case-input").addEventListener("input", updateCase);
$("url-input").addEventListener("input", updateUrl);

function updateClamp() {
  render("clamp", () => {
    const [min, max, narrow, wide] = ["min", "max", "narrow", "wide"].map((name) => Number($(`clamp-${name}`).value));
    return fluidSize(min, max, narrow, wide);
  });
}
for (const name of ["min", "max", "narrow", "wide"]) $(`clamp-${name}`).addEventListener("input", updateClamp);

function updateEntities() {
  const convert = $("entities-mode").value === "unescape" ? unescapeHtml : escapeHtml;
  render("entities", () => convert($("entities-input").value));
}
$("entities-input").addEventListener("input", updateEntities);
$("entities-mode").addEventListener("change", updateEntities);

const updateNumber = () => renderRows("number", convertNumber);
$("number-input").addEventListener("input", updateNumber);

const updateUnits = () => renderRows("units", convertUnits);
const updateCount = () => renderRows("count", countText);
const updateChmod = () => renderRows("chmod", convertChmod);
$("units-input").addEventListener("input", updateUnits);
$("count-input").addEventListener("input", updateCount);
$("chmod-input").addEventListener("input", updateChmod);

for (const button of /** @type {NodeListOf<HTMLButtonElement>} */ (document.querySelectorAll("[data-copy]"))) {
  /** @type {ReturnType<typeof setTimeout>} */
  let timer;
  button.addEventListener("click", async () => {
    const text = $(button.dataset.copy ?? "").textContent;
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      button.textContent = "Copied";
    } catch {
      button.textContent = "Copy failed";
    }
    clearTimeout(timer);
    timer = setTimeout(() => (button.textContent = "Copy"), 1200);
  });
}

showTool();
updateContrast();
updateSlug();
updateHash();
updateJwt();
generateSecret();
generateUuid();
updateBase64();
updateJson();
useNow();
updateColor();
updateCase();
updateUrl();
updateClamp();
updateEntities();
updateNumber();
updateUnits();
updateCount();
updateChmod();
