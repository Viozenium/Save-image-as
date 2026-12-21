// Download dell'immagine originale. Con host_permissions la fetch non è soggetta alla CORS della pagina.

import { SaveError } from "./errors.js";
import { getReferrer } from "./referrer.js";

const MAX_BYTES = 256 * 1024 * 1024;

// Attesa massima senza ricevere dati, un server lento ma attivo non viene interrotto.
const STALL_TIMEOUT = 120_000;

let nextRuleId = 1;

export async function fetchImage(url, pageUrl) {
  const controller = new AbortController();
  let timer;
  const keepWaiting = () => {
    clearTimeout(timer);
    timer = setTimeout(() => controller.abort(), STALL_TIMEOUT);
  };

  try {
    keepWaiting();
    const res = await request(url, pageUrl, controller.signal);
    if (!res.ok) throw new SaveError("fetch", `HTTP ${res.status}`);

    return await readBody(res, keepWaiting);
  } catch (err) {
    controller.abort();
    if (err instanceof SaveError) throw err;
    throw new SaveError("fetch", err.message);
  } finally {
    clearTimeout(timer);
  }
}

const isRefused = (res) => res.status >= 400 && res.status < 500;

async function request(url, pageUrl, signal) {
  const referrer = getReferrer(pageUrl, url);
  let res = await fetchWithReferrer(url, referrer, signal);

  // Il Referer vale solo per l'URL richiesto, dopo un redirect va reimpostato sulla destinazione.
  if (isRefused(res) && res.redirected) {
    const target = res.url;
    await res.body?.cancel();
    res = await fetchWithReferrer(target, getReferrer(pageUrl, target), signal);
  }

  // Alcune pagine nascondono il Referer di proposito, perché il server delle immagini rifiuta quelli esterni.
  if (isRefused(res) && referrer) {
    await res.body?.cancel();
    res = await fetchWithReferrer(url, null, signal);
  }

  return res;
}

// fetch() non permette di impostare il Referer, lo aggiunge una regola di rete creata dal service worker e rimossa appena arriva la risposta.
async function fetchWithReferrer(url, referrer, signal) {
  // "no-store" evita che un rifiuto in cache risponda al posto del server nei tentativi successivi, e non lascia su disco una copia dell'originale.
  const options = { credentials: "include", cache: "no-store", signal };
  if (!referrer) return fetch(url, options);

  // Il frammento non arriva al server, ma impedirebbe alla regola di riconoscere l'URL.
  const target = new URL(url);
  target.hash = "";

  const ruleId = nextRuleId++;
  await sendRule({
    type: "set-referrer",
    ruleId,
    url: target.href,
    referrer,
  });
  try {
    return await fetch(target, options);
  } finally {
    await sendRule({ type: "clear-referrer", ruleId });
  }
}

async function sendRule(message) {
  try {
    await chrome.runtime.sendMessage({ target: "background", ...message });
  } catch (err) {
    // Senza regola si tenta comunque, la maggior parte dei siti non controlla il Referer.
    console.warn("Regola Referer non aggiornata:", err);
  }
}

async function readBody(res, onProgress) {
  const chunks = [];
  let size = 0;

  // Lettura esplicita, "for await" su uno stream esiste solo da Chrome 124.
  const reader = res.body?.getReader();
  while (reader) {
    const { done, value } = await reader.read();
    if (done) break;

    onProgress();
    size += value.byteLength;
    if (size > MAX_BYTES) throw new SaveError("tooLarge", "File troppo grande");
    chunks.push(value);
  }

  return new Blob(chunks, { type: res.headers.get("content-type") ?? "" });
}
