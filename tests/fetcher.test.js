import { beforeEach, test } from "node:test";
import assert from "node:assert/strict";

import { fetchImage } from "../src/offscreen/fetcher.js";

const PAGE = "https://page.com/a";
const IMAGE = "https://img.com/i.png";

// Chrome 123 non ha l'iterazione asincrona degli stream, il codice non deve usarla.
delete ReadableStream.prototype[Symbol.asyncIterator];
delete ReadableStream.prototype.values;

let rule;
let requests;

// server(url, referrer) decide la risposta, come farebbe il sito dell'immagine.
function serve(server) {
  globalThis.fetch = async (url, options) => {
    const referrer = rule?.url === String(url) ? rule.referrer : null;
    requests.push({ url: String(url), referrer, cache: options.cache });
    const { redirectedTo, ...init } = server(String(url), referrer);
    const res = new Response(init.status === 200 ? "dati" : "no", init);
    if (redirectedTo) {
      Object.defineProperties(res, {
        redirected: { value: true },
        url: { value: redirectedTo },
      });
    }
    return res;
  };
}

beforeEach(() => {
  rule = null;
  requests = [];
  globalThis.chrome = {
    runtime: {
      async sendMessage(message) {
        rule = message.type === "set-referrer" ? message : null;
      },
    },
  };
});

test("invia il Referer e rimuove la regola", async () => {
  serve((_url, referrer) => ({ status: referrer ? 200 : 403 }));

  const blob = await fetchImage(`${IMAGE}#frammento`, PAGE);
  assert.equal(await blob.text(), "dati");
  assert.deepEqual(requests, [
    { url: IMAGE, referrer: "https://page.com/", cache: "no-store" },
  ]);
  assert.equal(rule, null);
});

test("riprova senza Referer se viene rifiutato, mai dalla cache", async () => {
  serve((_url, referrer) => ({ status: referrer ? 403 : 200 }));

  await fetchImage(IMAGE, PAGE);
  assert.deepEqual(requests.map((r) => r.referrer), ["https://page.com/", null]);
  assert.ok(requests.every((r) => r.cache === "no-store"));
});

test("dopo un redirect invia il Referer alla destinazione", async () => {
  const target = "https://cdn.com/i.png";
  serve((url, referrer) =>
    url === target && referrer
      ? { status: 200 }
      : { status: 403, redirectedTo: target },
  );

  await fetchImage(IMAGE, PAGE);
  assert.deepEqual(requests.map((r) => r.url), [IMAGE, target]);
});

test("segnala come errore di download rifiuti e problemi di rete", async () => {
  serve(() => ({ status: 404 }));
  await assert.rejects(fetchImage(IMAGE, PAGE), { reason: "fetch" });

  globalThis.fetch = async () => {
    throw new TypeError("Failed to fetch");
  };
  await assert.rejects(fetchImage(IMAGE, PAGE), { reason: "fetch" });
});
