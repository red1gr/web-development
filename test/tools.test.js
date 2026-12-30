import assert from "node:assert/strict";
import { test } from "node:test";

import { contrast } from "../src/tools/color.js";
import { decodeJwt, secret, slugify } from "../src/tools/text.js";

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
  const part = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
  assert.deepEqual(decodeJwt(`${part({ alg: "none" })}.${part({ sub: "1" })}.`).payload, {
    sub: "1",
  });
  assert.throws(() => decodeJwt("abc"));
  assert.equal(secret(32).length, 43);
  assert.throws(() => secret(4));
});
