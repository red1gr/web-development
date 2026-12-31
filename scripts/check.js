import { execFile } from "node:child_process";
import { readdir } from "node:fs/promises";
import { extname, join } from "node:path";
import { promisify } from "node:util";

const run = promisify(execFile);
const ROOTS = ["bin", "scripts", "site", "src", "template", "test"];
const JS_EXTS = new Set([".js", ".mjs"]);

/**
 * @param {string} dir
 * @returns {Promise<string[]>}
 */
async function collect(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await collect(path)));
    else if (JS_EXTS.has(extname(entry.name))) files.push(path);
  }
  return files;
}

const files = (await Promise.all(ROOTS.map((root) => collect(root).catch(() => [])))).flat();
let failed = false;

for (const file of files) {
  try {
    await run(process.execPath, ["--check", file]);
  } catch (error) {
    failed = true;
    console.error(`Syntax check failed: ${file}\n${/** @type {{ stderr?: string }} */ (error).stderr || error}`);
  }
}

if (failed) {
  process.exitCode = 1;
} else {
  console.log(`Checked ${files.length} files: OK`);
}
