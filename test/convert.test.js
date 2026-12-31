import assert from "node:assert/strict";
import { test } from "node:test";

import * as site from "../site/core.js";
import * as cli from "../src/tools/convert.js";

for (const [name, tools] of /** @type {const} */ ([["CLI", cli], ["playground", site]])) {
  test(`${name} Base64 round-trips Unicode and rejects bad input`, () => {
    const text = "Héllo, 世界 👋";
    assert.equal(tools.base64Decode(tools.base64Encode(text)), text);
    assert.equal(tools.base64Encode("Hello"), "SGVsbG8=");
    assert.equal(tools.base64Decode("SGVsbG8"), "Hello");
    assert.throws(() => tools.base64Decode("a"), /Invalid Base64/);
    assert.throws(() => tools.base64Decode("!!!!"), /Invalid Base64/);
    assert.throws(() => tools.base64Decode("/w=="), /not UTF-8/);
  });

  test(`${name} JSON formatter keeps numbers exact`, () => {
    assert.equal(tools.formatJson('{"a":[1]}'), '{\n  "a": [\n    1\n  ]\n}');
    assert.throws(() => tools.formatJson('{"id":9007199254740993}'), /too large/);
    assert.throws(() => tools.formatJson("{"), SyntaxError);
  });

  test(`${name} time converter reads seconds, milliseconds and ISO dates`, () => {
    const expected = { seconds: 1798675200, milliseconds: 1798675200000, iso: "2026-12-31T00:00:00.000Z" };
    for (const input of ["1798675200", "1798675200000", "2026-12-31", "2026-12-31T01:00+01:00"]) {
      assert.deepEqual(tools.convertTime(input), expected);
    }
    for (const input of ["", "tomorrow", "2026-02-30", "2026-13-01", "2026-12-31T10:00"]) {
      assert.throws(() => tools.convertTime(input), /Unix timestamp/);
    }
  });
}
