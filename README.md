# Save Image As

## Italiano

Estensione Chrome leggera per salvare immagini in JPG, PNG o WebP direttamente dal menu contestuale, con qualità di compressione configurabile.

### Descrizione
L'estensione aggiunge una voce al menu contestuale del browser che consente di salvare le immagini nel formato desiderato.
È pensata per chi ha la necessità di convertire rapidamente le immagini durante la navigazione, senza passare per editor o convertitori online.

### Requisiti
1. Google Chrome 123 o successivo (o browser equivalente basato su Chromium).
2. Installazione manuale tramite modalità sviluppatore.

### Installazione
1. Scarica o clona questa repository
2. Apri Chrome e vai su `chrome://extensions`
3. Attiva la **Modalità sviluppatore** (in alto a destra)
4. Clicca su **Carica estensione non pacchettizzata**
5. Seleziona la cartella del progetto

### Utilizzo
1. Fai clic destro su qualsiasi immagine in una pagina web
2. Seleziona **"Salva immagine come..."** dal menu contestuale
3. Scegli il formato desiderato (se la modalità è impostata su "Chiedi ogni volta")

### Impostazioni
Vai su `chrome://extensions` -> **Dettagli -> Opzioni estensione**.

| Opzione | Descrizione |
|---|---|
| Formato | Menu contestuale, JPG fisso, PNG fisso o WebP fisso |
| Qualità JPG | Compressione da 10% a 100% (default: 92%) |
| Qualità WebP | Compressione da 10% a 100% (default: 90%) |
| Aspetto | Tema chiaro, scuro o automatico (default: automatico) |

### Struttura del progetto

```
manifest.json
_locales/          testi in italiano e inglese
assets/icons/
tests/             test automatici
src/
  shared/          codice condiviso fra service worker e pagina opzioni
    constants.js     formati supportati e valori di default
    settings.js      unico punto di accesso a chrome.storage
  background/
    service-worker.js  entry point: registra i listener e collega i moduli
    menus.js           menu contestuale e mappatura voce -> formato
    filename.js        costruzione e sanificazione del nome file
    offscreen.js       apertura e chiusura del documento offscreen
    referrer.js        regole di rete temporanee per il Referer
    permissions.js     verifica dell'accesso ai siti
    downloader.js      consegna del blob a chrome.downloads
    notifier.js        notifiche all'utente
  offscreen/
    offscreen.html     documento nascosto in cui avviene la conversione
    offscreen.js       entry point: riceve i lavori e restituisce i blob
    fetcher.js         download dell'immagine originale
    referrer.js        calcolo del Referer da inviare
    converter.js       decodifica e ri-codifica
    colors.js          riconoscimento di gamma estesa e 16 bit
    errors.js          errori con il motivo da mostrare all'utente
  options/
    options.html       markup
    options.css        stili e temi
    options.js         collegamento fra controlli e storage
    theme.js           applicazione del tema
    theme-init.js      tema applicato prima del primo disegno
    i18n.js            traduzione della pagina
```

Il service worker usa i moduli ES (`"type": "module"` nel manifest).
I listener sono registrati sincronicamente nell'entry point e tutti gli import sono statici, con `import()` dinamici Chrome non riuscirebbe a risvegliare il worker per gli eventi.

### Test
Serve Node.js 22 o successivo, non ci sono dipendenze da installare.

```
npm test
```

### Note
- L'interfaccia segue la lingua del browser: italiano, oppure inglese per tutte le altre lingue.
- La conversione avviene in un documento offscreen dell'estensione, aperto solo quando serve: non viene iniettato codice nelle pagine visitate e i server lenti non interrompono il salvataggio.
- Al sito dell'immagine viene inviato lo stesso Referer che invierebbe il browser con la sua regola predefinita, così funzionano anche molti siti con protezione hotlink. Se il sito lo rifiuta si riprova senza. Una pagina può però nascondere il Referer di proposito e l'estensione non può saperlo: se il sito risponde con un'immagine diversa, ad esempio un avviso anti-hotlink, viene salvata quella.
- I colori a gamma estesa vengono conservati in Display P3, riconosciuti su un campione di circa 4 megapixel. I PNG a 16 bit restano a 16 bit se salvati in PNG, da Chrome 137 e fino a circa 134 megapixel, con una precisione di calcolo leggermente inferiore. Oltre, o con versioni precedenti, vengono salvati a 8 bit. Le immagini HDR vengono convertite in SDR.
- Limiti: 256 MB per il file originale, circa 268 megapixel, 65500 pixel per lato in JPG e 16383 in WebP. Oltre questi valori viene mostrata una notifica. Le immagini più grandi richiedono circa 3 GB di memoria durante la conversione.
- Se l'estensione è abilitata in incognito, le immagini salvate da una finestra in incognito usano i cookie e compaiono nei download del profilo normale.
- L'orientamento EXIF viene applicato prima della conversione, così le foto ruotate non escono storte.
- Le immagini SVG non sono supportate; GIF e WebP animati vengono convertiti al primo fotogramma.
- Le sorgenti non `http`/`https` (ad esempio `blob:` o `chrome://`) possono non essere raggiungibili.

### Sicurezza
Il re-encode via canvas è una sanificazione, l'immagine viene decodificata a pixel e ri-codificata, quindi **metadati, payload appesi in coda al file e polyglot** (file che sono insieme immagine valida e archivio o eseguibile) non arrivano mai al disco.
Anche il nome file viene sanificato, inclusi i caratteri bidirezionali che permettono di mascherare a schermo l'estensione reale.

Se la conversione fallisce, il file originale **non** viene scaricato e l'utente riceve una notifica. L'originale non viene salvato nemmeno nella cache del browser.

L'estensione richiede il permesso su tutti i siti (`<all_urls>`) per poter scaricare le immagini indipendentemente dalle restrizioni CORS della pagina. Se l'accesso viene limitato dai dettagli dell'estensione, le immagini dei siti esclusi in genere non si possono salvare e una notifica lo indica.

### Motivazione
Questo progetto nasce dalla necessità di salvare immagini in un formato specifico durante la navigazione, evitando di dover usare strumenti esterni o convertitori online ad ogni occasione.

---

## English

This Chrome extension allows you to save any image directly from the context menu as JPG, PNG or WebP, with configurable compression quality, without needing external tools.

### Description
The extension adds an entry to the browser's context menu that allows you to save images in the desired format. It is designed for users who need to quickly convert images while browsing, without relying on editors or online converters.

### Requirements
1. Google Chrome 123 or later (or an equivalent Chromium-based browser).
2. Manual installation via developer mode (see Installation).

### Installation
1. Download or clone this repository
2. Open Chrome and go to `chrome://extensions`
3. Enable **Developer mode** (top right)
4. Click **Load unpacked**
5. Select the project folder

### Usage
1. Right-click on any image on a web page
2. Select **"Save image as..."** from the context menu
3. Choose the desired format (if mode is set to "Ask every time")

### Settings
Go to `chrome://extensions` -> **Details -> Extension options**.

| Option | Description |
|---|---|
| Format | Context menu, fixed JPG, fixed PNG or fixed WebP |
| JPG Quality | Compression from 10% to 100% (default: 92%) |
| WebP Quality | Compression from 10% to 100% (default: 90%) |
| Appearance | Light, dark or automatic theme (default: automatic) |

### Project structure

```
manifest.json
_locales/          Italian and English texts
assets/icons/
tests/             automated tests
src/
  shared/          code shared between service worker and options page
    constants.js     supported formats and default values
    settings.js      single access point to chrome.storage
  background/
    service-worker.js  entry point: registers listeners and wires modules
    menus.js           context menu and menu item -> format mapping
    filename.js        filename building and sanitization
    offscreen.js       opens and closes the offscreen document
    referrer.js        temporary network rules for the Referer
    permissions.js     site access check
    downloader.js      hands the blob to chrome.downloads
    notifier.js        user notifications
  offscreen/
    offscreen.html     hidden document where conversion happens
    offscreen.js       entry point: receives jobs and returns blobs
    fetcher.js         downloads the original image
    referrer.js        computes the Referer to send
    converter.js       decode and re-encode
    colors.js          wide gamut and 16-bit detection
    errors.js          errors carrying the reason shown to the user
  options/
    options.html       markup
    options.css        styles and themes
    options.js         wires controls to storage
    theme.js           theme application
    theme-init.js      applies the theme before first paint
    i18n.js            page translation
```

The service worker uses ES modules (`"type": "module"` in the manifest).
Listeners are registered synchronously in the entry point and all imports are static, with dynamic `import()` Chrome would fail to wake the worker for events.

### Tests
Requires Node.js 22 or later, there are no dependencies to install.

```
npm test
```

### Notes
- The interface follows the browser language: Italian, or English for every other language.
- Conversion happens in an offscreen document of the extension, opened only when needed: no code is injected into visited pages and slow servers do not interrupt the save.
- The image's site receives the same Referer the browser would send under its default policy, so many sites with hotlink protection work too. If the site refuses it, the request is retried without it. A page may however hide the Referer on purpose and the extension cannot know: if the site answers with a different image, such as an anti-hotlink notice, that image is saved.
- Wide-gamut colors are preserved as Display P3, detected on a sample of about 4 megapixels. 16-bit PNGs stay 16-bit when saved as PNG, from Chrome 137 and up to about 134 megapixels, with slightly lower computing precision. Beyond that, or on older versions, they are saved as 8-bit. HDR images are converted to SDR.
- Limits: 256 MB for the original file, about 268 megapixels, 65500 pixels per side for JPG and 16383 for WebP. A notification is shown beyond these values. The largest images need about 3 GB of memory during conversion.
- If the extension is allowed in incognito, images saved from an incognito window use the cookies and appear in the downloads of the regular profile.
- EXIF orientation is applied before conversion, so rotated photos are not saved sideways.
- SVG images are not supported; animated GIF and WebP are converted to their first frame.
- Non-`http`/`https` sources (e.g. `blob:` or `chrome://`) may not be reachable.

### Security
Canvas re-encoding acts as a sanitizer: the image is decoded to pixels and re-encoded, so **metadata, payloads appended to the file, and polyglots** (files that are both a valid image and an archive or executable) never reach the disk.
Filenames are sanitized too, including the bidirectional characters that can visually disguise the real extension.

If conversion fails, the original file is **not** downloaded and the user is notified. The original is not stored in the browser cache either.

The extension requires all-sites access (`<all_urls>`) in order to fetch images regardless of the page's CORS restrictions. If access is restricted from the extension's details, images from excluded sites usually cannot be saved and a notification says so.

### Motivation
This project was created to save images in a specific format while browsing, avoiding the need to use external tools or online converters each time.

---

## Changelog

### v1.3.0
- Inviato il Referer della pagina, anche dagli iframe e dopo un redirect, i siti con protezione hotlink non rifiutano più l'immagine.
- Conversione spostata in un documento offscreen, un server lento non interrompe più il salvataggio.
- Download tramite URL `blob:` al posto dei data URL e conversione senza passare dalla GPU: una foto da 12 megapixel si salva in circa 0,3 secondi invece di 0,75, un'immagine da 256 megapixel usa circa 3 GB di memoria invece di 8.
- Aggiunti limiti di dimensione e notifiche dedicate per immagini troppo grandi, non fornite dal sito o su siti a cui l'utente ha negato l'accesso all'estensione.
- Una notifica per ogni immagine non salvata, prima restava visibile solo l'ultima.
- Conservati i colori Display P3 e i 16 bit per canale da PNG a PNG.
- Corretto il limite dei JPG, oltre 65500 pixel per lato l'immagine veniva ritagliata senza avviso.
- L'originale viene scaricato senza usare la cache del browser.
- Aggiunti i permessi `offscreen` e `declarativeNetRequestWithHostAccess`.

### v1.2.0
- Interfaccia tradotta in italiano e inglese in base alla lingua del browser.
- Corretta la notifica di errore, che non compariva mai, con messaggi distinti per impostazioni, conversione e download.
- Corretti i nomi file rifiutati dal browser (tilde, caratteri invisibili, nomi riservati con estensione) e il taglio di nomi come `photo-v1.2`.
- Rilevate le interruzioni che avvengono a download già avviato.
- Le impostazioni vengono salvate solo per la parte modificata, pagine aperte e dispositivi diversi non si sovrascrivono più.
- Segnalati nella pagina impostazioni gli errori di caricamento e salvataggio.
- Eliminato il lampo del tema sbagliato all'apertura delle impostazioni, migliorata l'accessibilità dei controlli.
- Aggiunte le icone 16, 32 e 48, dichiarata la versione minima di Chrome (123).
- Aggiunti i test automatici per i nomi file e le traduzioni.

### v1.1.0
- Conversione spostata nel service worker (`createImageBitmap` + `OffscreenCanvas`), funziona su immagini cross-origin, dentro iframe e su pagine con CSP restrittiva.
- Rimosso il fallback al download del file originale, senza conversione l'immagine non viene salvata.
- Rimossi i permessi `scripting` e `activeTab`, aggiunto `host_permissions` su tutti i siti.
- Nome file sanificato, decodifica percent, rimozione di caratteri di controllo e override bidirezionali, gestione dei nomi riservati Windows e delle sorgenti `data:`/`blob:`.
- Applicato l'orientamento EXIF prima della conversione.
- Corretta la creazione duplicata delle voci di menu al cambio rapido delle impostazioni.
- Pagina impostazioni rifinita, tema chiaro/scuro/automatico selezionabile, stati di selezione e focus visibili, rispetto di `prefers-reduced-motion`.
- Progetto riorganizzato in `src/` con moduli separati per responsabilità (background, opzioni, codice condiviso).

### v1.0.0
- Prima versione pubblica.
- Menu contestuale con sottomenu JPG / PNG / WebP.
- Modalità formato fisso configurabile dalla pagina delle impostazioni.
- Qualità di compressione configurabile per JPG e WebP tramite slider.
- Feedback visivo "Impostazioni salvate ✓" nella pagina delle opzioni.
- Salvataggio automatico delle impostazioni senza pulsante di conferma.
- Notifica in caso di fallback al formato originale (errore CORS o pagina protetta).
- Conversione tramite `canvas.toBlob()` nel contesto della pagina.
- Fallback al download diretto in caso di errore di conversione.