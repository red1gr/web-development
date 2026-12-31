import assert from "node:assert/strict";
import { test } from "node:test";

import * as site from "../site/core.js";
import * as cli from "../src/tools/misc.js";

for (const [name, tools] of /** @type {const} */ ([["CLI", cli], ["playground", site]])) {
  test(`${name} CSS unit converter`, () => {
    const expected = { px: "24px", rem: "1.5rem", pt: "18pt" };
    for (const input of ["24", "24px", "1.5REM", "18pt"]) assert.deepEqual(tools.convertUnits(input), expected);
    assert.equal(tools.convertUnits("-.5rem").px, "-8px");
    for (const bad of ["", "2em", "px", "1e999"]) assert.throws(() => tools.convertUnits(bad), /length like/);
  });

  test(`${name} text counter treats emoji as one character`, () => {
    assert.deepEqual(tools.countText("Hi there, 👨‍👩‍👧!\nBye."), {
      characters: "17",
      words: "3",
      lines: "2",
      bytes: "34",
      minutes: "1",
    });
    assert.deepEqual(tools.countText(""), { characters: "0", words: "0", lines: "0", bytes: "0", minutes: "0" });
  });

  test(`${name} file permission converter`, () => {
    assert.equal(tools.convertChmod("755").symbolic, "rwxr-xr-x");
    assert.equal(tools.convertChmod("-rw-r-----").octal, "640");
    assert.equal(tools.convertChmod("000").symbolic, "---------");
    for (const bad of ["888", "75", "rwx", "xwrxwrxwr"]) assert.throws(() => tools.convertChmod(bad), /permissions like/);
  });
}
