// Applica subito l'ultimo tema usato, prima del primo disegno della pagina.

// chrome.storage è asincrono e arriverebbe tardi, causando un lampo del tema sbagliato, quindi theme.js tiene una copia in localStorage.
// Il valore autorevole resta quello in chrome.storage, options.js lo riapplica al caricamento.

try {
  const theme = localStorage.getItem("theme");
  if (theme) document.documentElement.dataset.theme = theme;
} catch {
  // localStorage non disponibile: si parte dal tema automatico
}
