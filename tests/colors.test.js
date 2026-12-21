import { test } from "node:test";
import assert from "node:assert/strict";

import { exceedsSrgb, readPngHeader } from "../src/offscreen/colors.js";

test("i primari sRGB espressi in P3 non risultano fuori gamma", () => {
  const primaries = [
    [234, 51, 35], [117, 251, 76], [0, 0, 245], [255, 255, 85],
    [117, 251, 253], [234, 51, 247], [255, 255, 255], [0, 0, 0],
  ];
  for (const rgb of primaries) {
    assert.equal(exceedsSrgb([...rgb, 255]), false, String(rgb));
  }
});

test("i colori P3 saturi risultano fuori gamma", () => {
  assert.equal(exceedsSrgb([255, 0, 0, 255]), true);
  assert.equal(exceedsSrgb([0, 255, 0, 255]), true);
  assert.equal(exceedsSrgb([128, 128, 128, 255, 255, 0, 0, 255]), true);
});

test("i pixel quasi trasparenti vengono ignorati", () => {
  assert.equal(exceedsSrgb([255, 0, 0, 10]), false);
});

test("legge dimensioni e profondità di un PNG", () => {
  const header = new Uint8Array(25);
  header.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  header.set([0, 1, 0, 2], 16);
  header.set([0, 0, 0, 7], 20);
  header[24] = 16;

  assert.deepEqual(readPngHeader(header), {
    width: 65538,
    height: 7,
    bitDepth: 16,
  });
});

test("ignora gli altri formati e i file troncati", () => {
  assert.equal(readPngHeader(new Uint8Array(25)), null);
  assert.equal(readPngHeader(new Uint8Array(0)), null);
});
