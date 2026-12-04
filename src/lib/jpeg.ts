import "server-only";

// Minimal JPEG handling for contributed photos: confirm the bytes really are a
// baseline/progressive JPEG, read its size, and strip metadata segments
// (EXIF incl. GPS, XMP, IPTC, comments). The browser already re-encodes photos
// through a canvas, which drops metadata, but the server never trusts the client.

export type JpegInfo = { width: number; height: number; bytes: Uint8Array };

const SOF = new Set([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf]);

export function sanitizeJpeg(input: Uint8Array): JpegInfo | null {
  if (input.length < 4 || input[0] !== 0xff || input[1] !== 0xd8) return null;
  const out: number[] = [0xff, 0xd8];
  const keep: Uint8Array[] = [];
  let i = 2;
  let width = 0;
  let height = 0;

  while (i + 4 <= input.length) {
    if (input[i] !== 0xff) return null;
    const marker = input[i + 1];
    if (marker === 0xff) { i++; continue; } // fill byte
    if (marker === 0xda) {
      // Start of scan: the rest is image data up to EOI; copy verbatim.
      keep.push(input.subarray(i));
      break;
    }
    const len = (input[i + 2] << 8) | input[i + 3];
    if (len < 2 || i + 2 + len > input.length) return null;
    const segment = input.subarray(i, i + 2 + len);

    if (SOF.has(marker) && len >= 7) {
      height = (input[i + 5] << 8) | input[i + 6];
      width = (input[i + 7] << 8) | input[i + 8];
    }

    const isApp = marker >= 0xe0 && marker <= 0xef;
    const isIcc = marker === 0xe2 && String.fromCharCode(...input.subarray(i + 4, i + 15)) === "ICC_PROFILE";
    const drop =
      marker === 0xfe || // comment
      (isApp && marker !== 0xe0 && marker !== 0xee && !isIcc); // keep JFIF, Adobe, ICC only
    if (!drop) keep.push(segment);
    i += 2 + len;
  }

  if (!width || !height || keep.length === 0 || keep[keep.length - 1][1] !== 0xda) return null;
  const total = out.length + keep.reduce((n, s) => n + s.length, 0);
  const bytes = new Uint8Array(total);
  bytes.set(out, 0);
  let o = out.length;
  for (const s of keep) { bytes.set(s, o); o += s.length; }
  return { width, height, bytes };
}
