import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { request } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { scaffold } from "../src/tools/scaffold.js";
import { startServer } from "../src/tools/server.js";

test("scaffold and serve a site safely", async (t) => {
  const base = await mkdtemp(join(tmpdir(), "webkit-"));
  const site = join(base, "site");
  await writeFile(join(base, "private.txt"), "secret");
  await scaffold(site);
  await assert.rejects(scaffold(site), /not empty/);
  await writeFile(join(site, ".env"), "KEY=1");

  const server = await startServer(site, { port: 0 });
  t.after(async () => {
    await server.close();
    await rm(base, { recursive: true, force: true });
  });

  const get = (path, headers) =>
    new Promise((resolve, reject) => {
      const { port } = new URL(server.url);
      request({ host: "127.0.0.1", port, path, headers }, (response) => {
        let body = "";
        response.on("data", (chunk) => (body += chunk));
        response.on("end", () => resolve({ status: response.statusCode, body }));
      })
        .on("error", reject)
        .end();
    });

  const home = await get("/");
  assert.equal(home.status, 200);
  assert.match(home.body, /EventSource/);
  assert.equal((await get("/.env")).status, 404);
  assert.equal((await get("/..%2Fprivate.txt")).status, 404);
  assert.equal((await get("/", { host: "evil.example" })).status, 403);
});
