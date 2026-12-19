import { test } from "node:test";
import assert from "node:assert/strict";

import {
  getFileNameFromUrl,
  sanitizeBaseName,
} from "../src/background/filename.js";

const fromName = (name) =>
  getFileNameFromUrl(`https://example.com/${encodeURIComponent(name)}`, "png");

test("sostituisce l'estensione originale", () => {
  assert.equal(fromName("cat.jpg"), "cat.png");
  assert.equal(fromName("cat.JPEG"), "cat.png");
  assert.equal(fromName("img.jpg:large"), "img.png");
  assert.equal(getFileNameFromUrl("https://e.com/a/cat.webp?w=1#x", "jpg"), "cat.jpg");
});

test("conserva i punti che non introducono un'estensione nota", () => {
  assert.equal(fromName("photo-v1.2"), "photo-v1.2.png");
});

test("rimuove i caratteri invisibili e bidirezionali", () => {
  for (const char of ["\u0000", "\u0085", "\u00ad", "\u061c", "\u200d", "\u202e", "\u2066", "\ufeff"]) {
    assert.equal(fromName(`a${char}b.png`), "ab.png");
  }
});

test("sostituisce i caratteri rifiutati da chrome.downloads", () => {
  assert.equal(sanitizeBaseName('a<>:"/\\|?*~b'), "a__________b");
});

test("rimuove punti e spazi ai bordi", () => {
  assert.equal(sanitizeBaseName(". x . "), "x");
});

test("protegge i nomi riservati di Windows", () => {
  assert.equal(sanitizeBaseName("con"), "_con");
  assert.equal(sanitizeBaseName("CON.foo"), "_CON.foo");
  assert.equal(sanitizeBaseName("console"), "console");
});

test("limita la lunghezza senza lasciare resti in coda", () => {
  const a99 = "a".repeat(99);
  assert.equal(sanitizeBaseName(`${a99}aaa`), `${a99}a`);
  assert.equal(sanitizeBaseName(`${a99}😀`), a99);
  assert.equal(sanitizeBaseName(`${a99} zz`), a99);
});

test("ripiega su image quando non c'è un nome utile", () => {
  assert.equal(getFileNameFromUrl("data:image/png;base64,AAAA", "png"), "image.png");
  assert.equal(getFileNameFromUrl("blob:https://e.com/123", "png"), "image.png");
  assert.equal(getFileNameFromUrl("https://e.com/", "png"), "image.png");
  assert.equal(getFileNameFromUrl("non un url", "png"), "image.png");
  assert.equal(fromName("...."), "image.png");
});

test("tiene il valore grezzo se il percent-encoding è malformato", () => {
  assert.equal(getFileNameFromUrl("https://e.com/50%zz.png", "png"), "50%zz.png");
});
