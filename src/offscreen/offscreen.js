// Documento offscreen: scarica e converte le immagini, poi consegna al service worker un URL blob:.

// Il lavoro non avviene nel service worker perché Chrome lo chiude se una risposta tarda oltre 30 secondi e perché lì URL.createObjectURL non esiste.
// Il worker può quindi spegnersi durante la conversione, i messaggi inviati da qui lo risvegliano.

import { fetchImage } from "./fetcher.js";
import { convertImage } from "./converter.js";

// Conversioni in corso e blob non ancora salvati, finché ce ne sono il documento deve restare aperto.
let activeJobs = 0;
const blobUrls = new Set();

function notifyWorker(message) {
  return chrome.runtime.sendMessage({ target: "background", ...message });
}

async function run({ url, pageUrl, format, quality, filename }) {
  let message;

  try {
    const source = await fetchImage(url, pageUrl);
    const blob = await convertImage(source, format, quality);
    const blobUrl = URL.createObjectURL(blob);
    blobUrls.add(blobUrl);
    message = { type: "converted", blobUrl, filename };
  } catch (err) {
    console.error("Conversione fallita:", err);
    message = { type: "failed", reason: err.reason ?? "conversion", url };
  } finally {
    activeJobs -= 1;
  }

  await notifyWorker(message);
}

function release(blobUrl) {
  if (blobUrls.delete(blobUrl)) URL.revokeObjectURL(blobUrl);
  return { idle: activeJobs === 0 && blobUrls.size === 0 };
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.target !== "offscreen") return;

  if (message.type === "convert") {
    activeJobs += 1;
    run(message.job);
    sendResponse({});
  } else if (message.type === "release") {
    sendResponse(release(message.blobUrl));
  }
});
