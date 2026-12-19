// Costruzione del nome file a partire dall'URL dell'immagine.

// L'URL è una sorgente non fidata, quindi il nome va sanificato, i caratteri bidirezionali permettono di mascherare a schermo l'estensione reale e chrome.downloads rifiuta l'intero download se il nome contiene caratteri che non ammette.

// Controlli (Cc), caratteri di formato invisibili, inclusi tutti i bidirezionali (Cf), surrogati spaiati (Cs) e noncharacter.
const STRIPPED_CHARS = /[\p{Cc}\p{Cf}\p{Cs}\p{Noncharacter_Code_Point}]/gu;

// La tilde è valida nei filesystem, ma chrome.downloads la rifiuta.
const INVALID_CHARS = /[<>:"/\\|?*~]/g;

// Windows riserva questi nomi anche quando sono seguiti da un'estensione, ad esempio "con.foo".
const WINDOWS_RESERVED = /^(con|prn|aux|nul|com[1-9]|lpt[1-9]|clock\$)(\.|$)/i;

// Solo estensioni note, altrimenti "photo-v1.2" perderebbe ".2". Il suffisso opzionale copre le varianti dei CDN, ad esempio "foto.jpg:large".
const KNOWN_EXTENSION =
  /\.(jpe?g|jpe|jfif|pjpeg|pjp|a?png|webp|gif|avif|bmp|ico|cur|tiff?|svgz?|heic|heif|jxl|php|aspx?|ashx|jspx?|cgi)([:!@][\w.-]*)?$/i;

const MAX_BASE_LENGTH = 100;

export function sanitizeBaseName(name) {
  const clean = name
    .replace(STRIPPED_CHARS, "")
    .replace(INVALID_CHARS, "_")
    .replace(/\s+/g, " ")
    .replace(/^[. ]+/, "")
    .slice(0, MAX_BASE_LENGTH)
    // Il taglio può spezzare una coppia surrogata o lasciare spazi e punti in coda.
    .replace(/\p{Cs}/gu, "")
    .replace(/[. ]+$/, "");

  if (WINDOWS_RESERVED.test(clean)) return `_${clean}`;

  return clean || "image";
}

export function getFileNameFromUrl(url, extension) {
  let base = "image";

  try {
    const parsed = new URL(url);

    // data: e blob: non hanno un nome utile, il pathname è l'intero payload.
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      const last = parsed.pathname.split("/").pop() || "";
      let decoded = last;
      try {
        decoded = decodeURIComponent(last);
      } catch {
        // sequenze percent malformate: si tiene il valore grezzo
      }
      base = decoded.replace(KNOWN_EXTENSION, "");
    }
  } catch {
    // URL non valido: si resta su "image"
  }

  return `${sanitizeBaseName(base)}.${extension}`;
}
