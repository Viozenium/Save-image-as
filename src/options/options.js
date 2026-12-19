// Pagina impostazioni, collega i controlli del form allo storage condiviso.

import { DEFAULTS } from "../shared/constants.js";
import {
  readSettings,
  writeSettings,
  onSettingChanged,
} from "../shared/settings.js";
import { applyTheme } from "./theme.js";
import { localizePage } from "./i18n.js";

localizePage();

// --------------------------------------------
// Elementi DOM

const modeRadios = document.querySelectorAll('input[name="mode"]');
const themeRadios = document.querySelectorAll('input[name="theme"]');
const jpegSlider = document.getElementById("jpeg-quality");
const webpSlider = document.getElementById("webp-quality");
const jpegVal = document.getElementById("jpeg-quality-val");
const webpVal = document.getElementById("webp-quality-val");
const statusEl = document.getElementById("status");

// storage.sync accetta 120 scritture al minuto, con questa attesa il limite non è raggiungibile nemmeno tenendo premuta una freccia sullo slider.
const SAVE_DELAY = 600;

// Finché le impostazioni salvate non sono state caricate le scritture sono sospese, un'interazione in quella finestra verrebbe sovrascritta dal load.
let loaded = false;

// --------------------------------------------
// Feedback visivo

let statusTimer = null;

function showSaved() {
  clearTimeout(statusTimer);
  statusEl.textContent = chrome.i18n.getMessage("statusSaved");
  statusEl.classList.remove("error");
  statusEl.classList.add("visible");
  statusTimer = setTimeout(() => statusEl.classList.remove("visible"), 1800);
}

// Gli errori restano visibili fino al salvataggio successivo.
function showError(message) {
  clearTimeout(statusTimer);
  statusEl.textContent = message;
  statusEl.classList.add("visible", "error");
}

// --------------------------------------------
// Aggiornamento dei controlli

function fmt(value) {
  return `${Math.round(Number(value) * 100)}%`;
}

function check(name, value) {
  const radio = document.querySelector(
    `input[name="${name}"][value="${value}"]`,
  );
  if (radio) radio.checked = true;
}

const RENDERERS = {
  saveMode: (value) => check("mode", value),
  theme: (value) => {
    check("theme", value);
    applyTheme(value);
  },
  jpegQuality: (value) => {
    jpegSlider.value = value;
    jpegVal.textContent = fmt(value);
  },
  webpQuality: (value) => {
    webpSlider.value = value;
    webpVal.textContent = fmt(value);
  },
};

// Le chiavi con una modifica locale non ancora salvata non vengono toccate.
function render(settings) {
  for (const [key, renderer] of Object.entries(RENDERERS)) {
    if (key in settings && !(key in pending)) renderer(settings[key]);
  }
}

// --------------------------------------------
// Salvataggio

// Si scrivono solo le chiavi modificate, così due pagine aperte o un altro dispositivo non si sovrascrivono a vicenda.
let pending = {};
let saveTimer = null;

function queueSave(key, value) {
  if (!loaded) return;

  pending[key] = value;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(flush, SAVE_DELAY);
}

async function flush() {
  clearTimeout(saveTimer);
  if (Object.keys(pending).length === 0) return;

  const values = pending;
  pending = {};

  try {
    await writeSettings(values);
    showSaved();
  } catch (err) {
    console.error("Salvataggio fallito:", err);
    showError(chrome.i18n.getMessage("statusSaveFailed"));

    // I controlli tornano a mostrare ciò che è davvero salvato.
    try {
      render(await readSettings());
    } catch (readErr) {
      console.error("Rilettura fallita:", readErr);
    }
  }
}

// --------------------------------------------
// Listener

for (const radio of modeRadios) {
  radio.addEventListener("change", () => queueSave("saveMode", radio.value));
}

for (const radio of themeRadios) {
  radio.addEventListener("change", () => {
    applyTheme(radio.value);
    queueSave("theme", radio.value);
  });
}

jpegSlider.addEventListener("input", () => {
  jpegVal.textContent = fmt(jpegSlider.value);
  queueSave("jpegQuality", parseFloat(jpegSlider.value));
});

webpSlider.addEventListener("input", () => {
  webpVal.textContent = fmt(webpSlider.value);
  queueSave("webpQuality", parseFloat(webpSlider.value));
});

// Chiudendo la pagina subito dopo una modifica non si aspetta il timer.
window.addEventListener("pagehide", flush);

for (const key of Object.keys(DEFAULTS)) {
  onSettingChanged(key, (value) => render({ [key]: value }));
}

// --------------------------------------------
// Caricamento impostazioni salvate

async function load() {
  try {
    render(await readSettings());
    loaded = true;
  } catch (err) {
    // I controlli restano bloccati, salvare a partire dai default cancellerebbe le impostazioni reali.
    console.error("Caricamento fallito:", err);
    for (const input of document.querySelectorAll("input")) {
      input.disabled = true;
    }
    showError(chrome.i18n.getMessage("statusLoadFailed"));
  }
}

load();
