import assert from "node:assert/strict";
import { createServer } from "node:http";
import { test } from "node:test";

import {
  createEventBus,
  createStore,
  debounce,
  fetchJson,
  HttpError,
  retry,
  sleep,
  throttle,
} from "../src/lib/index.js";

test("debounce runs once with the last arguments and supports cancel", async () => {
  /** @type {number[]} */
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
  /** @type {number[]} */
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
  await new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve(undefined)));
  t.after(() => server.close());
  const base = `http://127.0.0.1:${/** @type {import("node:net").AddressInfo} */ (server.address()).port}`;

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

test("fetchJson reads method and signal from a Request object", async (t) => {
  let hits = 0;
  const server = createServer((request, response) => {
    hits++;
    response.writeHead(503).end();
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve(undefined)));
  t.after(() => server.close());
  const url = `http://127.0.0.1:${/** @type {import("node:net").AddressInfo} */ (server.address()).port}`;

  await assert.rejects(fetchJson(new Request(url, { method: "POST" }), { backoff: 1 }), HttpError);
  assert.equal(hits, 1);

  const signal = AbortSignal.abort();
  await assert.rejects(fetchJson(new Request(url, { signal }), { backoff: 1 }), { name: "AbortError" });
  assert.equal(hits, 1);
});

test("createEventBus supports on, once, off, unsubscribe, and clear", () => {
  const bus = createEventBus();
  /** @type {string[]} */
  const seen = [];
  const off = bus.on("ping", (v) => seen.push(`on:${v}`));
  bus.once("ping", (v) => seen.push(`once:${v}`));

  bus.emit("ping", 1);
  bus.emit("ping", 2);
  assert.deepEqual(seen, ["on:1", "once:1", "on:2"]);

  off();
  bus.emit("ping", 3);
  assert.deepEqual(seen, ["on:1", "once:1", "on:2"]);

  bus.on("a", () => seen.push("a"));
  bus.clear("a");
  bus.emit("a");
  assert.equal(seen.length, 3);

  bus.on("b", () => seen.push("b"));
  bus.clear();
  bus.emit("b");
  assert.equal(seen.length, 3);
});

test("retry backs off, honors shouldRetry, and respects AbortSignal", async () => {
  let attempts = 0;
  const result = await retry(
    async (attempt) => {
      attempts++;
      if (attempt < 2) throw new Error("transient");
      return "done";
    },
    { retries: 3, backoff: 1 },
  );
  assert.equal(result, "done");
  assert.equal(attempts, 3);

  let nonRetryAttempts = 0;
  await assert.rejects(
    retry(
      async () => {
        nonRetryAttempts++;
        throw new Error("fatal");
      },
      { retries: 3, backoff: 1, shouldRetry: () => false },
    ),
    /fatal/,
  );
  assert.equal(nonRetryAttempts, 1);

  const controller = new AbortController();
  controller.abort(new Error("stop"));
  await assert.rejects(
    retry(async () => "nope", { signal: controller.signal }),
    /stop/,
  );
});
