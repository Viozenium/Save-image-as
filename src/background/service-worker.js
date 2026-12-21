// Punto di ingresso del service worker, registra i listener e collega fra loro i moduli.

// I listener vanno registrati sincronicamente all'avvio del modulo, altrimenti Chrome non riesce a risvegliare il worker per gli eventi, per questo gli import sono statici e non ci sono import() dinamici.

import { FORMAT_EXTENSIONS } from "../shared/constants.js";
import { readSettings, onSettingChanged } from "../shared/settings.js";
import { syncMenus, resolveFormat } from "./menus.js";
import { getFileNameFromUrl } from "./filename.js";
import { startConversion, release } from "./offscreen.js";
import { getSourcePage, setReferrer, clearReferrer } from "./referrer.js";
import {
  startDownload,
  onDownloadFinished,
  isUserCancel,
} from "./downloader.js";
import { hasSiteAccess } from "./permissions.js";
import { notifySaveFailed } from "./notifier.js";

async function initMenus() {
  const { saveMode } = await readSettings();
  await syncMenus(saveMode);
}

chrome.runtime.onInstalled.addListener(initMenus);
chrome.runtime.onStartup.addListener(initMenus);

onSettingChanged("saveMode", (mode) => syncMenus(mode));

chrome.contextMenus.onClicked.addListener(async (info) => {
  // Fase in corso, determina il messaggio mostrato in caso di errore.
  let step = "settings";

  try {
    const settings = await readSettings();
    const format = resolveFormat(settings.saveMode, info.menuItemId);

    if (!format || !info.srcUrl) return;

    step = "conversion";
    await startConversion({
      url: info.srcUrl,
      pageUrl: getSourcePage(info),
      format,
      quality: format === "jpeg" ? settings.jpegQuality : settings.webpQuality,
      filename: getFileNameFromUrl(info.srcUrl, FORMAT_EXTENSIONS[format]),
    });
  } catch (err) {
    console.error(`Salvataggio fallito (${step}):`, err);
    await notifySaveFailed(step);
  }
});

// --------------------------------------------
// Messaggi dal documento offscreen

// Nessuno stato in memoria, il worker può essere stato chiuso e risvegliato fra il clic e la risposta.
const MESSAGE_HANDLERS = {
  "set-referrer": setReferrer,
  "clear-referrer": clearReferrer,

  async converted({ blobUrl, filename }) {
    try {
      await startDownload(blobUrl, filename);
    } catch (err) {
      await release(blobUrl);
      if (isUserCancel(err)) return;
      console.error("Download non avviato:", err);
      await notifySaveFailed("download", blobUrl);
    }
  },

  async failed({ reason, url }) {
    // Con l'accesso al sito negato dall'utente il problema non è il sito, va detto come risolverlo.
    if (reason === "fetch" && !(await hasSiteAccess(url))) reason = "noAccess";
    await notifySaveFailed(reason);
    await release();
  },
};

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.target !== "background") return;

  // La risposta arriva a lavoro finito, così Chrome tiene vivo il worker e il chiamante sa quando la regola di rete è attiva.
  Promise.resolve(MESSAGE_HANDLERS[message.type]?.(message))
    .catch((err) => console.error(`Messaggio ${message.type} fallito:`, err))
    .finally(() => sendResponse({}));
  return true;
});

onDownloadFinished(async (url, error) => {
  await release(url);
  if (!error) return;

  console.error("Download interrotto:", error);
  await notifySaveFailed("download", url);
});
