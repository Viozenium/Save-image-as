// Notifiche all'utente.

// L'URL deve essere assoluto, un percorso relativo verrebbe risolto rispetto alla cartella del service worker e la notifica non comparirebbe.
const ICON_URL = chrome.runtime.getURL("assets/icons/icon.png");

// Fase in cui è avvenuto l'errore - chiave del messaggio in _locales.
const MESSAGE_KEYS = {
  settings: "notifySettings",
  fetch: "notifyFetch",
  noAccess: "notifyNoAccess",
  tooLarge: "notifyTooLarge",
  conversion: "notifyConversion",
  download: "notifyDownload",
};

// id identifica il salvataggio: lo stesso errore segnalato due volte sostituisce la notifica, errori di immagini diverse restano tutti visibili.
export async function notifySaveFailed(reason, id = crypto.randomUUID()) {
  try {
    await chrome.notifications.create(id, {
      type: "basic",
      iconUrl: ICON_URL,
      title: chrome.i18n.getMessage("notifyTitle"),
      message: chrome.i18n.getMessage(MESSAGE_KEYS[reason]),
    });
  } catch (err) {
    console.error("Notifica non mostrata:", err);
  }
}
