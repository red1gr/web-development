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

async function cli(...args) {
  try {
    const { stdout, stderr } = await run(process.execPath, [bin, ...args]);
    return { code: 0, stdout: stdout.trim(), stderr: stderr.trim() };
  } catch (error) {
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

  const badCmd = await cli("unknown");
  assert.equal(badCmd.code, 1);
  assert.match(badCmd.stderr, /Unknown command/);

  const badSecret = await cli("secret", "abc");
  assert.equal(badSecret.code, 1);
  assert.match(badSecret.stderr, /Size must be a whole number/);

  const badPort = await cli("serve", ".", "99999");
  assert.equal(badPort.code, 1);
  assert.match(badPort.stderr, /Port must be a whole number/);
});
