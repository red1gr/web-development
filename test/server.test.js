import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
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
  await assert.rejects(scaffold(""), /Target folder is required/);
  await scaffold(site);
  await assert.rejects(scaffold(site), /not empty/);
  await writeFile(join(site, ".env"), "KEY=1");

  const server = await startServer(site, { port: 0 });
  t.after(async () => {
    await server.close();
    await rm(base, { recursive: true, force: true });
  });

  const send = (
    /** @type {string} */ method,
    /** @type {string} */ path,
    /** @type {Record<string, string>} */ headers = {},
  ) =>
    new Promise((resolve, reject) => {
      const { port } = new URL(server.url);
      request({ host: "127.0.0.1", port, method, path, headers }, (response) => {
        let body = "";
        response.on("data", (chunk) => (body += chunk));
        response.on("end", () =>
          resolve({ status: response.statusCode, headers: response.headers, body }),
        );
      })
        .on("error", reject)
        .end();
    });

  const home = await send("GET", "/");
  assert.equal(home.status, 200);
  assert.equal(home.headers["x-content-type-options"], "nosniff");
  assert.match(home.body, /EventSource.*<\/body>/s);

  const head = await send("HEAD", "/");
  assert.equal(head.status, 200);
  assert.equal(head.body, "");

  assert.equal((await send("GET", "/.env")).status, 404);
  assert.equal((await send("GET", "/..%2Fprivate.txt")).status, 404);
  assert.equal((await send("GET", "/%E0%A4%A")).status, 404);
  assert.equal((await send("GET", "/", { host: "evil.example" })).status, 403);
});

test("dev server redirects directories to a trailing slash", async (t) => {
  const base = await mkdtemp(join(tmpdir(), "webkit-dir-"));
  await mkdir(join(base, "docs"));
  await writeFile(join(base, "docs", "index.html"), "<body></body>");
  const server = await startServer(base, { port: 0 });
  t.after(async () => {
    await server.close();
    await rm(base, { recursive: true, force: true });
  });

  const response = await fetch(`${server.url}/docs?a=1`, { redirect: "manual" });
  assert.equal(response.status, 301);
  assert.equal(response.headers.get("location"), "/docs/?a=1");
  assert.equal((await fetch(`${server.url}/docs/`)).status, 200);
});

test("dev server supports SPA fallback for extensionless routes", async (t) => {
  const base = await mkdtemp(join(tmpdir(), "webkit-spa-"));
  await scaffold(base);
  const server = await startServer(base, { port: 0, spa: true });
  t.after(async () => {
    await server.close();
    await rm(base, { recursive: true, force: true });
  });

  const get = (/** @type {string} */ path) =>
    new Promise((resolve, reject) => {
      const { port } = new URL(server.url);
      request({ host: "127.0.0.1", port, path }, (response) => {
        let body = "";
        response.on("data", (chunk) => (body += chunk));
        response.on("end", () => resolve({ status: response.statusCode, body }));
      })
        .on("error", reject)
        .end();
    });

  const route = await get("/dashboard/settings");
  assert.equal(route.status, 200);
  assert.match(route.body, /EventSource/);
  assert.equal((await get("/missing.js")).status, 404);
  assert.equal((await get("/.env")).status, 404);
});
