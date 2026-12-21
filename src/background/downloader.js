// Consegna del blob convertito a chrome.downloads.

// Si risolve all'avvio del download, la fine e gli errori successivi (disco pieno, permessi, interruzioni) arrivano solo da onDownloadFinished.
export async function startDownload(blobUrl, filename) {
  await chrome.downloads.download({ url: blobUrl, filename });
}

// Chiudere la finestra "Salva con nome" è una scelta dell'utente, non un errore.
export function isUserCancel(err) {
  return /USER_CANCELED|canceled by the user/i.test(err?.message);
}

// callback(url, error), error è null se il file è stato salvato o se l'utente ha annullato.
// L'origine si ricava da byExtensionId e non da una lista di id in memoria, che andrebbe persa alla chiusura del worker.
export function onDownloadFinished(callback) {
  chrome.downloads.onChanged.addListener(async (delta) => {
    const state = delta.state?.current;
    if (state !== "complete" && state !== "interrupted") return;

    const [item] = await chrome.downloads.search({ id: delta.id });
    if (item?.byExtensionId !== chrome.runtime.id) return;

    const ignored = ["USER_CANCELED", "USER_SHUTDOWN"].includes(item.error);
    const failed = state === "interrupted" && !ignored;
    callback(item.url, failed ? (item.error ?? "UNKNOWN") : null);
  });
}
