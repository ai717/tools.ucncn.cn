/**
 * Client-side 300 DPI binary header stamper for JPEG (APP0 JFIF) and PNG (pHYs).
 * Ensures commercial photo printers and kiosks read exact physical print dimensions.
 */
(function () {
  'use strict';

  var CRC_TABLE = (function () {
    var table = new Uint32Array(256);
    for (var n = 0; n < 256; n++) {
      var c = n;
      for (var k = 0; k < 8; k++) {
        c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      }
      table[n] = c >>> 0;
    }
    return table;
  })();

  function crc32(bytes, start, length) {
    var c = 0xffffffff;
    for (var i = 0; i < length; i++) {
      c = CRC_TABLE[(c ^ bytes[start + i]) & 0xff] ^ (c >>> 8);
    }
    return (c ^ 0xffffffff) >>> 0;
  }

  function writeU32BE(buf, offset, val) {
    buf[offset] = (val >>> 24) & 0xff;
    buf[offset + 1] = (val >>> 16) & 0xff;
    buf[offset + 2] = (val >>> 8) & 0xff;
    buf[offset + 3] = val & 0xff;
  }

  async function stampJpegDpi(blob, dpi) {
    var d = Math.max(72, Math.min(2400, Math.round(dpi || 300)));
    var src = new Uint8Array(await blob.arrayBuffer());
    if (src.length < 4 || src[0] !== 0xff || src[1] !== 0xd8) return blob;

    // Existing APP0 JFIF right after SOI
    if (
      src.length >= 20 &&
      src[2] === 0xff && src[3] === 0xe0 &&
      src[6] === 0x4a && src[7] === 0x46 && src[8] === 0x49 && src[9] === 0x46 && src[10] === 0x00
    ) {
      var patched = new Uint8Array(src);
      patched[13] = 1; // pixels per inch
      patched[14] = (d >> 8) & 0xff;
      patched[15] = d & 0xff;
      patched[16] = (d >> 8) & 0xff;
      patched[17] = d & 0xff;
      return new Blob([patched], { type: 'image/jpeg' });
    }

    // Insert 18-byte JFIF APP0 segment after SOI (0xFF 0xD8)
    var app0 = new Uint8Array([
      0xff, 0xe0, 0x00, 0x10,
      0x4a, 0x46, 0x49, 0x46, 0x00,
      0x01, 0x01,
      0x01,
      (d >> 8) & 0xff, d & 0xff,
      (d >> 8) & 0xff, d & 0xff,
      0x00, 0x00
    ]);
    var out = new Uint8Array(src.length + app0.length);
    out.set(src.subarray(0, 2), 0);
    out.set(app0, 2);
    out.set(src.subarray(2), 2 + app0.length);
    return new Blob([out], { type: 'image/jpeg' });
  }

  async function stampPngDpi(blob, dpi) {
    var d = Math.max(72, Math.min(2400, Math.round(dpi || 300)));
    var ppm = Math.round(d / 0.0254); // 300 DPI -> 11811 px/m
    var src = new Uint8Array(await blob.arrayBuffer());
    // 8-byte PNG signature + 25-byte IHDR chunk = 33 bytes minimum
    if (src.length < 33 || src[0] !== 0x89 || src[1] !== 0x50 || src[2] !== 0x4e || src[3] !== 0x47) {
      return blob;
    }

    // Build 21-byte pHYs chunk
    var phys = new Uint8Array(21);
    writeU32BE(phys, 0, 9);
    phys[4] = 0x70; phys[5] = 0x48; phys[6] = 0x59; phys[7] = 0x73; // "pHYs"
    writeU32BE(phys, 8, ppm);
    writeU32BE(phys, 12, ppm);
    phys[16] = 1; // meters
    writeU32BE(phys, 17, crc32(phys, 4, 13));

    // Walk chunks to replace existing pHYs if present, else insert right after IHDR (offset 33)
    var chunks = [src.subarray(0, 8)];
    var pos = 8;
    var inserted = false;
    while (pos + 12 <= src.length) {
      var len = ((src[pos] << 24) | (src[pos + 1] << 16) | (src[pos + 2] << 8) | src[pos + 3]) >>> 0;
      var type = String.fromCharCode(src[pos + 4], src[pos + 5], src[pos + 6], src[pos + 7]);
      var chunkEnd = pos + 12 + len;
      if (chunkEnd > src.length) {
        chunks.push(src.subarray(pos));
        break;
      }
      if (type === 'pHYs') {
        if (!inserted) {
          chunks.push(phys);
          inserted = true;
        }
      } else {
        chunks.push(src.subarray(pos, chunkEnd));
        if (type === 'IHDR' && !inserted) {
          chunks.push(phys);
          inserted = true;
        }
      }
      pos = chunkEnd;
    }
    return new Blob(chunks, { type: 'image/png' });
  }

  async function setDpi(blob, dpi) {
    if (!blob) return blob;
    var d = dpi || 300;
    if (blob.type === 'image/png') return stampPngDpi(blob, d);
    if (blob.type === 'image/jpeg') return stampJpegDpi(blob, d);
    return blob;
  }

  window.DpiMetadata = {
    setDpi: setDpi,
    stampJpegDpi: stampJpegDpi,
    stampPngDpi: stampPngDpi
  };
})();
