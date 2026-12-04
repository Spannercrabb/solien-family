import "server-only";
import sharp from "sharp";

// Contributed photos are rebuilt from their pixels on the server: decode, apply
// the EXIF orientation, re-encode as a fresh JPEG. Nothing from the uploaded file
// survives except the picture itself: no EXIF (GPS, camera, dates), no XMP/IPTC,
// no comments, no thumbnails, no data between scans or after the image.
// The browser already re-encodes through a canvas; the server never trusts that.

export type CleanPhoto = { width: number; height: number; bytes: Uint8Array };

const MAX_INPUT_PIXELS = 8_000_000; // decompression-bomb guard (the form sends ≤1600 px)

export async function sanitizeJpeg(input: Uint8Array): Promise<CleanPhoto | null> {
  if (input.length < 4 || input[0] !== 0xff || input[1] !== 0xd8) return null;
  try {
    const img = sharp(input, { limitInputPixels: MAX_INPUT_PIXELS, failOn: "error", sequentialRead: true });
    const meta = await img.metadata();
    if (meta.format !== "jpeg") return null;
    const { data, info } = await img
      .rotate() // bake in EXIF orientation before the metadata is dropped
      .jpeg({ quality: 85, mozjpeg: true })
      .toBuffer({ resolveWithObject: true });
    return { width: info.width, height: info.height, bytes: new Uint8Array(data) };
  } catch {
    return null;
  }
}
