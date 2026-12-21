// Accesso ai siti. L'utente può limitarlo dai dettagli dell'estensione ("al clic" o solo su alcuni siti), in quel caso la fetch viene bloccata dalla CORS.

// Schema di corrispondenza per l'host dell'immagine, la porta non fa parte degli schemi.
export function originPattern(url) {
  if (!URL.canParse(url)) return null;

  const { protocol, hostname } = new URL(url);
  if (protocol !== "http:" && protocol !== "https:") return null;

  return `${protocol}//${hostname}/*`;
}

// Si verifica solo dopo un errore: alcuni server rispondono con CORS aperta e funzionano anche senza permesso.
export async function hasSiteAccess(url) {
  const pattern = originPattern(url);
  if (!pattern) return true;

  try {
    return await chrome.permissions.contains({ origins: [pattern] });
  } catch (err) {
    console.warn("Verifica dell'accesso non riuscita:", err);
    return true;
  }
}
