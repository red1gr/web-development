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
