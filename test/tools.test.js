import assert from "node:assert/strict";
import { test } from "node:test";

import { contrast } from "../src/tools/color.js";
import { decodeJwt, hash, secret, slugify, uuid } from "../src/tools/text.js";

test("contrast follows WCAG", () => {
  const max = contrast("#000", "#fff");
  assert.equal(max.ratio, 21);
  assert.equal(max.aa, true);
  assert.equal(max.aaa, true);
  assert.equal(max.aaLarge, true);
  assert.equal(max.aaaLarge, true);

  assert.deepEqual([contrast("#777", "#fff").aa, contrast("#767676", "#fff").aa], [false, true]);
  assert.equal(contrast("#777", "#fff").aaLarge, true);
  assert.throws(() => contrast("red", "#fff"));
});

test("text tools", () => {
  assert.equal(slugify("  Été à Salé: Web & Dev! "), "ete-a-sale-web-dev");
  assert.equal(slugify("がぎ 東京"), "がぎ-東京");
  assert.equal(slugify("हिन्दी"), "हिन्दी");
  assert.equal(slugify("Мой йод"), "мой-йод");
  const part = (/** @type {unknown} */ value) => Buffer.from(JSON.stringify(value)).toString("base64url");
  assert.deepEqual(decodeJwt(`${part({ alg: "none" })}.${part({ sub: "1" })}.`).payload, {
    sub: "1",
  });
  assert.throws(() => decodeJwt("abc"));
  assert.throws(() => decodeJwt("bm90LWpzb24.e30."), /Invalid JWT header/);
  assert.throws(() => decodeJwt(`${part({ alg: "none" })}.${part("text")}.`), /Invalid JWT payload/);
  assert.equal(secret(32).length, 43);
  assert.throws(() => secret(4));
  assert.match(uuid(), /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
  assert.equal(
    hash("webkit", "sha256"),
    "79941e86ee521fe0633492b135d0f6ec99971d95023a6c82220f5be220a81e0c",
  );
  assert.equal(hash("webkit", "sha512").length, 128);
  assert.throws(() => hash("webkit", "md5"), /Unsupported algorithm/);
});
