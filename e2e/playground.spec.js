import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  /** @type {string[]} */
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  expect(errors).toEqual([]);
});

test("contrast: grades the colors, swaps them and flags bad input", async ({ page }) => {
  await expect(page.locator("#contrast-ratio")).toHaveText("17.76:1");
  await page.getByRole("button", { name: "Swap colors" }).click();
  await expect(page.locator("#fg-hex")).toHaveValue("#ffffff");
  await page.locator("#fg-hex").fill("#777");
  await page.locator("#bg-hex").fill("#fff");
  await expect(page.locator("#contrast-grades li").first()).toContainText("Fail");
  await page.locator("#fg-hex").fill("zz");
  await expect(page.locator("#contrast-ratio")).toHaveText("Enter a hex color");
});

test("navigation: each tool has its own URL and Back works", async ({ page }) => {
  await page.getByRole("link", { name: /Slug/ }).click();
  await expect(page).toHaveURL(/#slug$/);
  await expect(page.getByRole("heading", { name: "URL slug" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Color contrast" })).toBeHidden();
  await page.goBack();
  await expect(page.getByRole("heading", { name: "Color contrast" })).toBeVisible();
});

test("slug: updates while typing and copies", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/#slug");
  await page.getByLabel("Title or phrase").fill("Hello World");
  await page.getByRole("button", { name: "Copy slug" }).click();
  await expect(page.getByRole("button", { name: "Copy slug" })).toHaveText("Copied");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("hello-world");
});

test("hash, secrets and JWT produce results", async ({ page }) => {
  await page.goto("/#hash");
  await expect(page.locator("#hash-output")).toHaveText(/^79941e86[0-9a-f]{56}$/);

  await page.goto("/#random");
  await page.getByLabel("Secret length in bytes").fill("16");
  await page.getByRole("button", { name: "Generate secret" }).click();
  await expect(page.locator("#secret-output")).toHaveText(/^[\w-]{22}$/);
  await expect(page.locator("#uuid-output")).toHaveText(/^[0-9a-f-]{36}$/);

  await page.goto("/#jwt");
  await page.getByLabel("Token").fill("eyJhbGciOiJub25lIn0.eyJleHAiOjYwfQ.");
  await expect(page.locator("#jwt-claims")).toContainText("(expired)");
});

test("base64, JSON and time convert and report bad input", async ({ page }) => {
  await page.goto("/#base64");
  await expect(page.locator("#base64-output")).toHaveText("SGVsbG8sIHdvcmxk");
  await page.getByLabel("Direction").selectOption("decode");
  await page.getByLabel("Input").fill("!!!");
  await expect(page.locator("#base64-output")).toHaveText("Invalid Base64");
  await expect(page.getByRole("button", { name: "Copy Base64 result" })).toBeDisabled();

  await page.goto("/#json");
  await expect(page.locator("#json-output")).toContainText('"dependencies": 0');

  await page.goto("/#time");
  await page.getByLabel("Timestamp or ISO date").fill("0");
  await expect(page.locator("#time-output")).toContainText("1970-01-01T00:00:00.000Z");
});

test("opening a tool keeps the header in view", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 500 });
  await page.goto("/#json");
  await page.reload();
  expect(await page.evaluate(() => scrollY)).toBe(0);
  await page.getByRole("link", { name: /Time/ }).click();
  expect(await page.evaluate(() => scrollY)).toBe(0);
});

test("color, case and URL tools convert and report bad input", async ({ page }) => {
  await page.goto("/#color");
  await expect(page.locator("#color-hsl")).toHaveText("hsl(233 70% 45%)");
  await page.locator("#color-input").fill("nope");
  await expect(page.locator("#color-error")).toContainText("Use a color");
  await expect(page.getByRole("button", { name: "Copy HSL" })).toBeDisabled();

  await page.goto("/#case");
  await expect(page.locator("#case-camel")).toHaveText("userProfileSettings");

  await page.goto("/#url");
  await expect(page.locator("#url-output")).toContainText('"port": "8080"');
});

test("fluid type, entities and number bases", async ({ page }) => {
  await page.goto("/#clamp");
  await expect(page.locator("#clamp-output")).toHaveText("clamp(1rem, 0.8333rem + 0.8333vw, 1.5rem)");
  await page.getByLabel("Smallest size").fill("40");
  await expect(page.locator("#clamp-output")).toContainText("minimum size");

  await page.goto("/#entities");
  await expect(page.locator("#entities-output")).toContainText("&lt;a href=&quot;/&quot;&gt;");

  await page.goto("/#number");
  await expect(page.locator("#number-hex")).toHaveText("0xff");
});

test("units, text counter and permissions", async ({ page }) => {
  await page.goto("/#units");
  await expect(page.locator("#units-rem")).toHaveText("1.5rem");
  await page.goto("/#count");
  await expect(page.locator("#count-words")).toHaveText("6");
  await page.goto("/#chmod");
  await expect(page.locator("#chmod-symbolic")).toHaveText("rwxr-xr-x");
});

test("layout: no horizontal scrolling on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 700 });
  for (const tool of ["contrast", "slug", "hash", "random", "jwt", "base64", "json", "time", "color", "case", "url", "clamp", "entities", "number", "units", "count", "chmod"]) {
    await page.goto(`/#${tool}`);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});
