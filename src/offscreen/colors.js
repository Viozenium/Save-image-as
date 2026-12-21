// Riconoscimento delle immagini che il canvas predefinito, sRGB a 8 bit, impoverirebbe.

// La trasformazione inversa di Display P3 è la stessa di sRGB, la tabella evita di ricalcolarla per ogni pixel.
const LINEAR = Float64Array.from({ length: 256 }, (_, i) => {
  const v = i / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
});

// Margine per gli arrotondamenti a 8 bit, senza il quale i colori sRGB più saturi risulterebbero fuori gamma.
const TOLERANCE = 0.02;

const isOutside = (v) => v < -TOLERANCE || v > 1 + TOLERANCE;

// Riceve pixel RGBA in Display P3 e dice se almeno uno non è rappresentabile in sRGB.
export function exceedsSrgb(data) {
  for (let i = 0; i < data.length; i += 4) {
    // Con trasparenza alta i valori RGB sono troppo approssimati.
    if (data[i + 3] < 128) continue;

    const r = LINEAR[data[i]];
    const g = LINEAR[data[i + 1]];
    const b = LINEAR[data[i + 2]];

    if (
      isOutside(1.2249 * r - 0.2249 * g) ||
      isOutside(-0.0421 * r + 1.0421 * g) ||
      isOutside(-0.0196 * r - 0.0786 * g + 1.0982 * b)
    ) {
      return true;
    }
  }

  return false;
}

export const PNG_HEADER_SIZE = 25;

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

// Dimensioni e bit per canale dal blocco IHDR, che apre ogni PNG. Restituisce null per gli altri formati.
export function readPngHeader(bytes) {
  if (bytes.length < PNG_HEADER_SIZE) return null;
  if (!PNG_SIGNATURE.every((byte, i) => bytes[i] === byte)) return null;

  const view = new DataView(bytes.buffer, bytes.byteOffset);
  return {
    width: view.getUint32(16),
    height: view.getUint32(20),
    bitDepth: bytes[24],
  };
}
