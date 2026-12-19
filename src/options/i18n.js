// Traduzione della pagina: ogni elemento con data-i18n riceve il messaggio corrispondente di _locales.

export function localizePage() {
  // La lingua dichiarata è quella dei testi caricati, che può differire da quella del browser.
  document.documentElement.lang = chrome.i18n.getMessage("htmlLang");

  for (const el of document.querySelectorAll("[data-i18n]")) {
    el.textContent = chrome.i18n.getMessage(el.dataset.i18n);
  }
}
