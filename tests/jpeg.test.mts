// Run: npm test   (Node's built-in runner; react-server condition so "server-only" imports load)
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import sharp from "sharp";
import { sanitizeJpeg } from "../src/lib/jpeg.ts";

const photo = new Uint8Array(readFileSync(new URL("../public/jimmy-malay-portrait.jpg", import.meta.url)));
const has = (b: Uint8Array, s: string) => Buffer.from(b).includes(Buffer.from(s, "latin1"));

function withSegment(jpeg: Uint8Array, marker: number, payload: string) {
  const body = Buffer.from(payload, "latin1");
  const seg = Buffer.concat([Buffer.from([0xff, marker, ((body.length + 2) >> 8) & 255, (body.length + 2) & 255]), body]);
  return new Uint8Array(Buffer.concat([Buffer.from(jpeg.subarray(0, 2)), seg, Buffer.from(jpeg.subarray(2))]));
}

test("strips EXIF/GPS, XMP and comments in the header", async () => {
  let dirty = withSegment(photo, 0xe1, "Exif\0\0MM\0*GPS-PROBE-1");
  dirty = withSegment(dirty, 0xe1, "http://ns.adobe.com/xap/1.0/\0XMP-PROBE-2");
  dirty = withSegment(dirty, 0xfe, "COMMENT-PROBE-3");
  const out = await sanitizeJpeg(dirty);
  assert.ok(out);
  for (const p of ["GPS-PROBE-1", "XMP-PROBE-2", "COMMENT-PROBE-3", "Exif\0"]) assert.equal(has(out.bytes, p), false, p);
  const meta = await sharp(out.bytes).metadata();
  assert.equal(meta.format, "jpeg");
  assert.equal(meta.exif, undefined);
});

test("drops bytes hidden after the end of the image", async () => {
  const tail = new Uint8Array(Buffer.concat([Buffer.from(photo), Buffer.from("TRAILING-PROBE-4 PK\x03\x04zip")]));
  const out = await sanitizeJpeg(tail);
  assert.ok(out);
  assert.equal(has(out.bytes, "TRAILING-PROBE-4"), false);
});

test("drops metadata in a progressive JPEG between scans", async () => {
  const prog = new Uint8Array(await sharp(photo).jpeg({ progressive: true }).toBuffer());
  // insert a COM segment just before the second SOS
  const buf = Buffer.from(prog);
  const first = buf.indexOf(Buffer.from([0xff, 0xda]));
  const second = buf.indexOf(Buffer.from([0xff, 0xda]), first + 2);
  assert.ok(second > 0, "expected more than one scan");
  const com = Buffer.from("BETWEEN-SCANS-PROBE-5", "latin1");
  const seg = Buffer.concat([Buffer.from([0xff, 0xfe, 0, com.length + 2]), com]);
  const injected = new Uint8Array(Buffer.concat([buf.subarray(0, second), seg, buf.subarray(second)]));
  const out = await sanitizeJpeg(injected);
  assert.ok(out);
  assert.equal(has(out.bytes, "BETWEEN-SCANS-PROBE-5"), false);
});

test("rejects things that are not JPEGs", async () => {
  assert.equal(await sanitizeJpeg(new Uint8Array(Buffer.from("GIF89a not a jpeg"))), null);
  const png = new Uint8Array(await sharp(photo).png().toBuffer());
  assert.equal(await sanitizeJpeg(png), null);
  // JPEG magic bytes on a PNG body
  assert.equal(await sanitizeJpeg(new Uint8Array([0xff, 0xd8, ...png.subarray(2)])), null);
});

test("refuses decompression bombs", async () => {
  const huge = new Uint8Array(await sharp({ create: { width: 4000, height: 4000, channels: 3, background: "#888" } }).jpeg().toBuffer());
  assert.equal(await sanitizeJpeg(huge), null);
});
