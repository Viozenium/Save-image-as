// Pagina di provenienza e regole di rete temporanee che aggiungono il Referer alle richieste dell'estensione.

// Come il browser: un iframe srcdoc usa l'indirizzo della pagina che lo contiene, uno about:blank non invia Referer.
// Chrome fornisce solo l'iframe e la pagina principale, per un srcdoc annidato in un altro iframe si usa quest'ultima.
export function getSourcePage({ frameUrl, pageUrl }) {
  return !frameUrl || frameUrl === "about:srcdoc" ? pageUrl : frameUrl;
}

export function setReferrer({ ruleId, url, referrer }) {
  return chrome.declarativeNetRequest.updateSessionRules({
    // Una regola con lo stesso id può essere rimasta da un documento chiuso in anticipo.
    removeRuleIds: [ruleId],
    addRules: [
      {
        id: ruleId,
        action: {
          type: "modifyHeaders",
          requestHeaders: [
            { header: "referer", operation: "set", value: referrer },
          ],
        },
        condition: {
          // Solo questa immagine e solo le richieste dell'estensione, la navigazione dell'utente non viene toccata.
          urlFilter: `|${url}|`,
          initiatorDomains: [chrome.runtime.id],
          resourceTypes: ["xmlhttprequest"],
        },
      },
    ],
  });
}

export function clearReferrer({ ruleId }) {
  return chrome.declarativeNetRequest.updateSessionRules({
    removeRuleIds: [ruleId],
  });
}
