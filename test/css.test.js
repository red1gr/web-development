import assert from "node:assert/strict";
import { test } from "node:test";

import * as site from "../site/core.js";
import * as cli from "../src/tools/css.js";

for (const [name, tools] of /** @type {const} */ ([["CLI", cli], ["playground", site]])) {
  test(`${name} fluid size builds a clamp() that hits both ends`, () => {
    assert.equal(tools.fluidSize(16, 24), "clamp(1rem, 0.8333rem + 0.8333vw, 1.5rem)");
    assert.equal(tools.fluidSize(16, 16), "clamp(1rem, 1rem + 0vw, 1rem)");
    assert.throws(() => tools.fluidSize(24, 16), /minimum size/);
    assert.throws(() => tools.fluidSize(16, 24, 800, 800), /narrow width/);
    assert.throws(() => tools.fluidSize(0, 24), /above 0/);
  });

  test(`${name} HTML entities round-trip and ignore what they cannot decode`, () => {
    const text = `<a title="x">Tom & 'Jerry'</a>`;
    assert.equal(tools.unescapeHtml(tools.escapeHtml(text)), text);
    assert.equal(tools.unescapeHtml("&#x1F44B; &#65; &amp;lt;"), "👋 A &lt;");
    for (const kept of ["&copy;", "&constructor;", "&#xD800;", "&#99999999;"]) {
      assert.equal(tools.unescapeHtml(kept), kept);
    }
  });

  test(`${name} number converter keeps large values exact`, () => {
    assert.deepEqual(tools.convertNumber("0xFF"), { decimal: "255", hex: "0xff", octal: "0o377", binary: "0b11111111" });
    assert.equal(tools.convertNumber("9007199254740993").decimal, "9007199254740993");
    assert.equal(tools.convertNumber("-0b101").decimal, "-5");
    assert.equal(tools.convertNumber("-0").decimal, "0");
    for (const bad of ["", "1.5", "0xg", "ten"]) assert.throws(() => tools.convertNumber(bad), /whole number/);
  });
}
