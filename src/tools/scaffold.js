import { cp, mkdir, readdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const template = fileURLToPath(new URL("../../template", import.meta.url));

/**
 * Copy the starter template into a new or empty folder.
 * @param {string} target
 */
export async function scaffold(target) {
  if (typeof target !== "string" || target.trim() === "") {
    throw new Error("Target folder is required");
  }
  await mkdir(target, { recursive: true });
  if ((await readdir(target)).length > 0) {
    throw new Error(`${target} is not empty`);
  }
  await cp(template, target, { recursive: true });
}
