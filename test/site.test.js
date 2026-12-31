import assert from "node:assert/strict";
import { test } from "node:test";

import { contrastRatio, decodeJwt, describeClaims, parseHex, slugify } from "../site/core.js";
import { contrast } from "../src/tools/color.js";
import * as cli from "../src/tools/text.js";

test("playground color and slug logic matches the CLI", () => {
  for (const [fg, bg] of [["#000", "#fff"], ["767676", "#FFFFFF"], ["#1d4ed8", "#0f1115"]]) {
    assert.equal(contrastRatio(parseHex(fg) ?? "", parseHex(bg) ?? ""), contrast(fg, bg).ratio);
  }
  assert.equal(parseHex("red"), null);
  for (const text of ["Été à Salé: Web & Dev!", "がぎ 東京", "हिन्दी", "  --  "]) {
    assert.equal(slugify(text), cli.slugify(text));
  }
});

test("playground JWT reader decodes tokens and explains time claims", () => {
  const part = (/** @type {unknown} */ value) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const token = `${part({ alg: "none" })}.${part({ name: "Zoë", exp: 60 })}.`;
  assert.deepEqual(decodeJwt(token), cli.decodeJwt(token));
  assert.deepEqual(describeClaims(decodeJwt(token).payload, 120_000), [
    "Expires 1970-01-01 00:01:00 UTC (expired)",
  ]);
  assert.deepEqual(describeClaims({ exp: 1e20, iat: "soon" }), []);
  assert.throws(() => decodeJwt("abc"), /three parts/);
  assert.throws(() => decodeJwt(`${part("text")}.${part({})}.`), /not Base64URL/);
});
