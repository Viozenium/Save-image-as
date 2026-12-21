// Conversione immagine: decodifica e ri-codifica via OffscreenCanvas.
// Il re-encode produce solo dati pixel, quindi metadati, payload appesi al file e polyglot non arrivano mai al disco.

import { PNG_HEADER_SIZE, exceedsSrgb, readPngHeader } from "./colors.js";
import { SaveError } from "./errors.js";

// Limiti del canvas di Chrome e dei codificatori JPEG e WebP, che oltre il proprio ritaglierebbero l'immagine o fallirebbero.
const MAX_AREA = 2 ** 28;
const MAX_SIDE = { jpeg: 65500, png: 65535, webp: 16383 };

// I 16 bit occupano il doppio della memoria, oltre metà dell'area massima si salva a 8 bit.
const MAX_DEEP_AREA = MAX_AREA / 2;

// Lato massimo del campione usato per riconoscere i colori fuori sRGB.
const SAMPLE_SIDE = 2048;

export async function convertImage(blob, format, quality) {
  const header = await blob.slice(0, PNG_HEADER_SIZE).arrayBuffer();
  const png = readPngHeader(new Uint8Array(header));

  // Per i PNG le dimensioni sono note in anticipo, un'immagine eccessiva non viene nemmeno decodificata.
  if (png) checkSize(png, format);

  // Solo PNG può conservare i 16 bit, JPG e WebP ne hanno 8.
  const deep =
    format === "png" &&
    png?.bitDepth === 16 &&
    png.width * png.height <= MAX_DEEP_AREA;

  const canvas = await render(blob, format, deep);
  return encode(canvas, format, quality);
}

function checkSize({ width, height }, format) {
  if (
    width * height > MAX_AREA ||
    Math.max(width, height) > MAX_SIDE[format]
  ) {
    throw new SaveError("tooLarge", `${width}x${height} non gestibile`);
  }
}

// L'immagine decodificata viene rilasciata prima della codifica, così non restano in memoria due copie.
async function render(blob, format, deep) {
  const image = deep ? await decodeDeep(blob) : await decode(blob);

  try {
    checkSize(image, format);
    return draw(image, format, deep);
  } finally {
    image.close();
  }
}

async function decode(blob) {
  // "from-image" applica l'orientamento EXIF, che il re-encode scarterebbe.
  const bitmap = await createImageBitmap(blob, {
    imageOrientation: "from-image",
  });

  return {
    source: bitmap,
    width: bitmap.width,
    height: bitmap.height,
    close: () => bitmap.close(),
  };
}

// createImageBitmap riduce tutto a 8 bit, un elemento <img> invece conserva la profondità originale.
async function decodeDeep(blob) {
  const url = URL.createObjectURL(blob);
  const img = new Image();

  // Non si usa img.decode(), in un documento nascosto resta in attesa per sempre.
  try {
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = () => reject(new Error("Immagine non decodificabile"));
      img.src = url;
    });
  } catch (err) {
    URL.revokeObjectURL(url);
    throw err;
  }

  return {
    source: img,
    width: img.naturalWidth,
    height: img.naturalHeight,
    close: () => URL.revokeObjectURL(url),
  };
}

// Il campione è preso senza interpolazione, la media con i pixel vicini nasconderebbe i dettagli più saturi.
function hasWideGamut({ source, width, height }) {
  const scale = Math.min(1, SAMPLE_SIDE / Math.max(width, height));
  const w = Math.max(1, Math.round(width * scale));
  const h = Math.max(1, Math.round(height * scale));

  const ctx = new OffscreenCanvas(w, h).getContext("2d", {
    colorSpace: "display-p3",
    willReadFrequently: true,
  });
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(source, 0, 0, w, h);

  return exceedsSrgb(ctx.getImageData(0, 0, w, h).data);
}

function draw(image, format, deep) {
  const { source, width, height } = image;
  const canvas = new OffscreenCanvas(width, height);

  // Display P3 solo quando serve, gli altri file restano in sRGB, più compatibile. Il profilo colore viene incluso dal browser.
  const ctx = canvas.getContext("2d", {
    colorSpace: hasWideGamut(image) ? "display-p3" : "srgb",
    colorType: deep ? "float16" : "unorm8",
    // Un solo disegno e una sola lettura, passare dalla GPU aggiungerebbe solo copie.
    willReadFrequently: true,
  });

  // JPEG non ha canale alpha, senza fondo la trasparenza diventa nera.
  if (format === "jpeg") {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);
  }

  ctx.drawImage(source, 0, 0);
  return canvas;
}

async function encode(canvas, format, quality) {
  const blob = await canvas.convertToBlob({
    type: `image/${format}`,
    quality: format === "png" ? undefined : quality,
  });

  // Se il browser non sa codificare il formato richiesto ripiega su PNG in silenzio.
  // Senza questo controllo il file avrebbe l'estensione sbagliata.
  if (blob.type !== `image/${format}`) {
    throw new Error(`Codifica ${format} non supportata dal browser`);
  }

  return blob;
}
