import assert from "node:assert/strict";
import { createServer } from "node:http";
import { test } from "node:test";

import { createStore, debounce, fetchJson, HttpError, sleep, throttle } from "../src/lib/index.js";

test("debounce runs once with the last arguments and supports cancel", async () => {
  const calls = [];
  const run = debounce((value) => calls.push(value), 10);
  run(1);
  run(2);
  await sleep(30);
  assert.deepEqual(calls, [2]);

  run(3);
  run.cancel();
  await sleep(30);
  assert.deepEqual(calls, [2]);
});

test("throttle drops calls inside the window", () => {
  const calls = [];
  const run = throttle((value) => calls.push(value), 1000);
  run(1);
  run(2);
  assert.deepEqual(calls, [1]);
});

test("store falls back when a value is missing, corrupt, or storage fails", () => {
  const map = new Map();
  const store = createStore("app", {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => map.set(key, value),
    removeItem: (key) => map.delete(key),
  });
  store.set("user", { id: 1 });
  assert.deepEqual(store.get("user"), { id: 1 });
  store.remove("user");
  assert.equal(store.get("user", "none"), "none");

  map.set("app:bad", "{not-json");
  assert.equal(store.get("bad", "fallback"), "fallback");

  const broken = createStore("app", {});
  assert.equal(broken.set("x", 1), false);
  assert.doesNotThrow(() => broken.remove("x"));
});

test("fetchJson retries GET server errors, skips POST retries, and respects AbortSignal", async (t) => {
  let hits = 0;
  const server = createServer((request, response) => {
    hits++;
    if (request.url === "/missing") return response.writeHead(404).end();
    if (request.url === "/fail") return response.writeHead(503).end();
    if (hits === 1) return response.writeHead(503).end();
    response.end('{"ok":true}');
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => server.close());
  const base = `http://127.0.0.1:${server.address().port}`;

  assert.deepEqual(await fetchJson(`${base}/`, { backoff: 1 }), { ok: true });
  assert.equal(hits, 2);

  await assert.rejects(fetchJson(`${base}/missing`), HttpError);
  assert.equal(hits, 3);

  await assert.rejects(fetchJson(`${base}/fail`, { method: "POST", backoff: 1 }), HttpError);
  assert.equal(hits, 4);

  const controller = new AbortController();
  controller.abort(new Error("cancelled"));
  await assert.rejects(fetchJson(`${base}/`, { signal: controller.signal }));
  assert.equal(hits, 4);
});
