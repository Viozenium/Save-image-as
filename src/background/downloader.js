// Consegna del blob convertito a chrome.downloads.

// URL.createObjectURL non è disponibile nei service worker, quindi il blob viene passato come data URL.

const CHUNK_SIZE = 0x8000;

export async function downloadBlob(blob, filename) {
  const url = await blobToDataUrl(blob);

  try {
    await chrome.downloads.download({ url, filename });
  } catch (err) {
    // Chiudere la finestra "Salva con nome" è una scelta dell'utente, non un errore.
    if (!/USER_CANCELED|canceled by the user/i.test(err?.message)) throw err;
  }
}

// download() si risolve all'avvio, gli errori successivi (disco pieno, permessi, interruzioni) arrivano solo da onChanged.
// L'origine si ricava da byExtensionId e non da una lista di id in memoria, che andrebbe persa alla chiusura del worker.
export function onDownloadFailed(callback) {
  chrome.downloads.onChanged.addListener(async (delta) => {
    if (delta.state?.current !== "interrupted") return;

    const [item] = await chrome.downloads.search({ id: delta.id });
    if (item?.byExtensionId !== chrome.runtime.id) return;
    if (item.error === "USER_CANCELED" || item.error === "USER_SHUTDOWN") return;

    callback(item.error);
  });
}

async function blobToDataUrl(blob) {
  const bytes = new Uint8Array(await blob.arrayBuffer());

  // La conversione avviene a blocchi, String.fromCharCode su un array intero supererebbe il limite di argomenti per immagini grandi.
  let binary = "";
  for (let i = 0; i < bytes.length; i += CHUNK_SIZE) {
    binary += String.fromCharCode(...bytes.subarray(i, i + CHUNK_SIZE));
  }

  return `data:${blob.type};base64,${btoa(binary)}`;
}
