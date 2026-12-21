import { test } from "node:test";
import assert from "node:assert/strict";

import { hasSiteAccess, originPattern } from "../src/background/permissions.js";

test("lo schema copre l'host, senza porta né percorso", () => {
  assert.equal(originPattern("https://a.com:8443/x/i.png?y=1"), "https://a.com/*");
  assert.equal(originPattern("http://[::1]:3000/i.png"), "http://[::1]/*");
  assert.equal(originPattern("data:image/png;base64,AA"), null);
  assert.equal(originPattern("non un url"), null);
});

test("chiede a Chrome solo per le immagini http", async () => {
  const asked = [];
  globalThis.chrome = {
    permissions: {
      async contains({ origins }) {
        asked.push(...origins);
        return false;
      },
    },
  };

  assert.equal(await hasSiteAccess("https://a.com/i.png"), false);
  assert.equal(await hasSiteAccess("data:image/png;base64,AA"), true);
  assert.deepEqual(asked, ["https://a.com/*"]);
});

test("se la verifica fallisce non cambia il messaggio", async () => {
  globalThis.chrome = {
    permissions: {
      async contains() {
        throw new Error("schema non valido");
      },
    },
  };
  assert.equal(await hasSiteAccess("https://a.com/i.png"), true);
});
