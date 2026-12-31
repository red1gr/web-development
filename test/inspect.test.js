import assert from "node:assert/strict";
import { test } from "node:test";

import * as site from "../site/core.js";
import * as cli from "../src/tools/inspect.js";

for (const [name, tools] of /** @type {const} */ ([["CLI", cli], ["playground", site]])) {
  test(`${name} color converter`, () => {
    const expected = { hex: "#2234c4", rgb: "rgb(34 52 196)", hsl: "hsl(233 70% 45%)" };
    assert.deepEqual(tools.convertColor("#2234C4"), expected);
    assert.deepEqual(tools.convertColor("rgb(34, 52, 196)"), expected);
    assert.equal(tools.convertColor("fff").hsl, "hsl(0 0% 100%)");
    assert.equal(tools.convertColor("#ff0001").hsl, "hsl(0 100% 50%)");
    assert.throws(() => tools.convertColor("rgb(300 0 0)"), /Use a color/);
    assert.throws(() => tools.convertColor("red"), /Use a color/);
  });

  test(`${name} case converter splits words, acronyms and accents`, () => {
    assert.equal(tools.convertCase("parseHTMLString").kebab, "parse-html-string");
    assert.equal(tools.convertCase("user_profile-ID v2").camel, "userProfileIdV2");
    assert.equal(tools.convertCase("été à Salé").constant, "ÉTÉ_À_SALÉ");
    assert.equal(tools.convertCase("hello world").pascal, "HelloWorld");
    assert.throws(() => tools.convertCase(" - "), /at least one word/);
  });

  test(`${name} URL inspector splits parts and hides the password`, () => {
    const parts = tools.inspectUrl("https://me:hunter2@example.com:8080/a?x=1&x=2#top");
    assert.equal(parts.hasPassword, true);
    assert.ok(!JSON.stringify(parts).includes("hunter2"));
    assert.deepEqual(parts.query, [["x", "1"], ["x", "2"]]);
    assert.equal(parts.port, "8080");
    assert.equal(parts.fragment, "top");
    assert.throws(() => tools.inspectUrl("example.com"), /full URL/);
  });
}
