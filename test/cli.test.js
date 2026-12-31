import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { test } from "node:test";

const run = promisify(execFile);
const bin = fileURLToPath(new URL("../bin/webkit.js", import.meta.url));
const { version } = JSON.parse(
  await readFile(new URL("../package.json", import.meta.url), "utf8"),
);

async function cli(/** @type {string[]} */ ...args) {
  try {
    const { stdout, stderr } = await run(process.execPath, [bin, ...args]);
    return { code: 0, stdout: stdout.trim(), stderr: stderr.trim() };
  } catch (caught) {
    const error = /** @type {{ code?: number, stdout?: string, stderr?: string }} */ (caught);
    return {
      code: error.code ?? 1,
      stdout: (error.stdout ?? "").trim(),
      stderr: (error.stderr ?? "").trim(),
    };
  }
}

test("cli help and version flags", async () => {
  const help = await cli("--help");
  assert.equal(help.code, 0);
  assert.match(help.stdout, /Usage: webkit/);

  const ver = await cli("--version");
  assert.equal(ver.code, 0);
  assert.equal(ver.stdout, version);
});

test("cli converters", async () => {
  assert.equal((await cli("base64", "encode", "Hello")).stdout, "SGVsbG8=");
  assert.equal((await cli("base64", "decode", "SGVsbG8=")).stdout, "Hello");
  assert.equal((await cli("base64", "flip", "x")).code, 1);
  assert.deepEqual(JSON.parse((await cli("json", '{"a":1}')).stdout), { a: 1 });
  assert.equal(JSON.parse((await cli("time", "0", "--json")).stdout).iso, "1970-01-01T00:00:00.000Z");
  assert.match((await cli("time")).stdout, /seconds:/);
});

test("cli inspectors", async () => {
  assert.match((await cli("color", "#fff")).stdout, /rgb\(255 255 255\)/);
  assert.equal(JSON.parse((await cli("case", "hello", "world", "--json")).stdout).snake, "hello_world");
  assert.equal(JSON.parse((await cli("url", "https://example.com/a")).stdout).path, "/a");
  assert.equal((await cli("url", "nope")).code, 1);
});

test("cli web helpers", async () => {
  assert.match((await cli("clamp", "16", "24")).stdout, /^clamp\(1rem,/);
  assert.equal((await cli("clamp", "16", "x")).code, 1);
  assert.equal((await cli("escape", "<b>")).stdout, "&lt;b&gt;");
  assert.equal((await cli("unescape", "&lt;b&gt;")).stdout, "<b>");
  assert.equal(JSON.parse((await cli("number", "255", "--json")).stdout).hex, "0xff");
});

test("cli units, count and chmod", async () => {
  assert.match((await cli("units", "24px")).stdout, /1\.5rem/);
  assert.equal(JSON.parse((await cli("count", "two words", "--json")).stdout).words, "2");
  assert.match((await cli("chmod", "644")).stdout, /rw-r--r--/);
  assert.equal((await cli("chmod", "999")).code, 1);
});

test("cli tools and validation", async () => {
  const slug = await cli("slug", "Hello", "Web", "Dev!");
  assert.equal(slug.code, 0);
  assert.equal(slug.stdout, "hello-web-dev");

  const check = await cli("contrast", "#767676", "#fff");
  assert.equal(check.code, 0);
  assert.match(check.stdout, /Normal text: AA pass/);
  assert.match(check.stdout, /Large text:\s+AA pass/);

  const id = await cli("uuid");
  assert.equal(id.code, 0);
  assert.match(id.stdout, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);

  const part = (/** @type {unknown} */ value) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const jwt = await cli("jwt", `${part({ alg: "none" })}.${part({ sub: "42" })}.`);
  assert.equal(jwt.code, 0);
  assert.equal(JSON.parse(jwt.stdout).payload.sub, "42");

  const missing = await cli("slug");
  assert.equal(missing.code, 1);
  assert.match(missing.stderr, /Missing arguments/);

  const badCmd = await cli("unknown");
  assert.equal(badCmd.code, 1);
  assert.match(badCmd.stderr, /Unknown command/);

  const badSecret = await cli("secret", "abc");
  assert.equal(badSecret.code, 1);
  assert.match(badSecret.stderr, /Size must be a whole number/);

  const badPort = await cli("serve", ".", "99999");
  assert.equal(badPort.code, 1);
  assert.match(badPort.stderr, /Port must be a whole number/);

  const hashJson = await cli("hash", "webkit", "sha256", "--json");
  assert.equal(hashJson.code, 0);
  const parsedHash = JSON.parse(hashJson.stdout);
  assert.equal(parsedHash.algorithm, "sha256");
  assert.equal(parsedHash.digest.length, 64);

  const contrastJson = await cli("contrast", "#000", "#fff", "--json");
  assert.equal(contrastJson.code, 0);
  assert.equal(JSON.parse(contrastJson.stdout).ratio, 21);

  const slugJson = await cli("slug", "Hello", "World", "--json");
  assert.equal(slugJson.code, 0);
  assert.deepEqual(JSON.parse(slugJson.stdout), { slug: "hello-world" });
});
