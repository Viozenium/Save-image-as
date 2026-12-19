import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const root = new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, root), "utf8");
const messages = (locale) => JSON.parse(read(`_locales/${locale}/messages.json`));

const en = messages("en");

test("tutte le lingue hanno le stesse chiavi", () => {
  for (const locale of readdirSync(new URL("_locales/", root))) {
    assert.deepEqual(
      Object.keys(messages(locale)).sort(),
      Object.keys(en).sort(),
      locale,
    );
  }
});

test("ogni messaggio usato esiste e ogni messaggio definito è usato", () => {
  const sources = readdirSync(new URL("src/", root), { recursive: true })
    .filter((file) => /\.(js|html)$/.test(file))
    .map((file) => read(`src/${file.replaceAll("\\", "/")}`));
  const code = [read("manifest.json"), ...sources].join("\n");

  const used = [
    ...code.matchAll(/data-i18n="(\w+)"|getMessage\(\s*"(\w+)"|__MSG_(\w+)__/g),
  ].map((match) => match[1] ?? match[2] ?? match[3]);

  for (const key of used) assert.ok(key in en, `manca ${key}`);
  for (const key of Object.keys(en)) {
    assert.match(code, new RegExp(`\\b${key}\\b|__MSG_${key}__`), `inutilizzato ${key}`);
  }
});
