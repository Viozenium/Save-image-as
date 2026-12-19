// Notifiche all'utente.

// L'URL deve essere assoluto, un percorso relativo verrebbe risolto rispetto alla cartella del service worker e la notifica non comparirebbe.
const ICON_URL = chrome.runtime.getURL("assets/icons/icon.png");

// Id fisso, se lo stesso errore viene segnalato due volte la notifica viene sostituita invece di duplicarsi.
const NOTIFICATION_ID = "save-failed";

// Fase in cui è avvenuto l'errore - chiave del messaggio in _locales.
const MESSAGE_KEYS = {
  settings: "notifySettings",
  conversion: "notifyConversion",
  download: "notifyDownload",
};

export async function notifySaveFailed(reason) {
  try {
    await chrome.notifications.create(NOTIFICATION_ID, {
      type: "basic",
      iconUrl: ICON_URL,
      title: chrome.i18n.getMessage("notifyTitle"),
      message: chrome.i18n.getMessage(MESSAGE_KEYS[reason]),
    });
  } catch (err) {
    console.error("Notifica non mostrata:", err);
  }
}
