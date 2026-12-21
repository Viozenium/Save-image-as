// Ciclo di vita del documento offscreen, aperto alla prima conversione e chiuso quando non ha più lavoro.

const DOCUMENT_URL = "src/offscreen/offscreen.html";

// Operazioni serializzate, altrimenti due clic ravvicinati aprirebbero due documenti o uno verrebbe chiuso mentre arriva un nuovo lavoro.
let queue = Promise.resolve();

function serialize(task) {
  const result = queue.then(task);
  queue = result.catch(() => {});
  return result;
}

async function isOpen() {
  const contexts = await chrome.runtime.getContexts({
    contextTypes: ["OFFSCREEN_DOCUMENT"],
  });
  return contexts.length > 0;
}

function send(message) {
  return chrome.runtime.sendMessage({ target: "offscreen", ...message });
}

// Si risolve quando il lavoro è stato preso in carico, l'esito arriva con i messaggi "converted" o "failed".
export function startConversion(job) {
  return serialize(async () => {
    if (!(await isOpen())) {
      await chrome.offscreen.createDocument({
        url: DOCUMENT_URL,
        reasons: ["BLOBS"],
        justification: "Convert the image and create the blob URL to download.",
      });
    }
    await send({ type: "convert", job });
  });
}

// Libera la memoria di un blob già salvato, o di nessuno se la conversione è fallita, e chiude il documento se è inattivo.
export function release(blobUrl = null) {
  return serialize(async () => {
    if (!(await isOpen())) return;

    const { idle } = await send({ type: "release", blobUrl });
    if (idle) await chrome.offscreen.closeDocument();
  }).catch((err) => console.error("Rilascio fallito:", err));
}
