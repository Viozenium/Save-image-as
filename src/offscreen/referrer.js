// Referer da inviare per un'immagine, molti siti rifiutano le richieste che non sembrano arrivare dalle loro pagine.

const isHttp = (url) => url.protocol === "http:" || url.protocol === "https:";

// Segue strict-origin-when-cross-origin, la regola predefinita dei browser.
// Una pagina può sceglierne una più restrittiva, ma da qui non è possibile saperlo senza iniettare codice.
export function getReferrer(pageUrl, imageUrl) {
  if (!URL.canParse(pageUrl) || !URL.canParse(imageUrl)) return null;

  const page = new URL(pageUrl);
  const image = new URL(imageUrl);

  if (!isHttp(page) || !isHttp(image)) return null;
  if (page.protocol === "https:" && image.protocol === "http:") return null;
  if (page.origin !== image.origin) return `${page.origin}/`;

  return `${page.origin}${page.pathname}${page.search}`;
}
