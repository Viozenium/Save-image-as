import { test } from "node:test";
import assert from "node:assert/strict";

import { getReferrer } from "../src/offscreen/referrer.js";
import { getSourcePage } from "../src/background/referrer.js";

test("stessa origine: pagina completa, senza frammento né credenziali", () => {
  assert.equal(
    getReferrer("https://u:p@a.com/x?y=1#z", "https://a.com/i.png"),
    "https://a.com/x?y=1",
  );
});

test("origine diversa: solo l'origine", () => {
  assert.equal(getReferrer("https://a.com/x?y=1", "https://b.com/i.png"), "https://a.com/");
  assert.equal(getReferrer("http://a.com/x", "https://a.com/i.png"), "http://a.com/");
});

test("nessun Referer verso http, da pagine non web o per sorgenti non http", () => {
  assert.equal(getReferrer("https://a.com/", "http://a.com/i.png"), null);
  assert.equal(getReferrer("file:///C:/a.html", "https://a.com/i.png"), null);
  assert.equal(getReferrer("https://a.com/", "data:image/png;base64,AA"), null);
  assert.equal(getReferrer(undefined, "https://a.com/i.png"), null);
});

test("la provenienza è l'iframe, se ha un proprio indirizzo", () => {
  const pageUrl = "https://a.com/";
  assert.equal(getSourcePage({ pageUrl }), pageUrl);
  assert.equal(getSourcePage({ pageUrl, frameUrl: "https://b.com/" }), "https://b.com/");
  assert.equal(getSourcePage({ pageUrl, frameUrl: "about:srcdoc" }), pageUrl);
  assert.equal(getSourcePage({ pageUrl, frameUrl: "about:blank" }), "about:blank");
  assert.equal(getReferrer(getSourcePage({ pageUrl, frameUrl: "about:blank" }), "https://b.com/i.png"), null);
});
