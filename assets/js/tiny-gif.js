/**
 * tiny-gif.js - Pure-JS GIF89a animated encoder with 256-color quantization,
 * optional Floyd-Steinberg dithering, and variable-width LZW compression.
 */
(function (global) {
  'use strict';

  function quantizePalette(rgba, width, height, maxColors) {
    // 5-bit per channel histogram (32x32x32 = 32768 buckets) for fast median-cut
    const hist = new Uint32Array(32768);
    const step = Math.max(1, Math.floor((width * height) / 30000));
    for (let i = 0; i < rgba.length; i += 4 * step) {
      const r = rgba[i] >> 3;
      const g = rgba[i + 1] >> 3;
      const b = rgba[i + 2] >> 3;
      hist[(r << 10) | (g << 5) | b]++;
    }

    const bins = [];
    for (let idx = 0; idx < 32768; idx++) {
      const count = hist[idx];
      if (count > 0) {
        bins.push({
          r: ((idx >> 10) & 31) * 8 + 4,
          g: ((idx >> 5) & 31) * 8 + 4,
          b: (idx & 31) * 8 + 4,
          count
        });
      }
    }

    if (bins.length === 0) {
      return new Uint8Array([0, 0, 0, 255, 255, 255]);
    }

    let boxes = [bins];
    while (boxes.length < maxColors) {
      let bestIdx = -1;
      let bestScore = -1;
      for (let i = 0; i < boxes.length; i++) {
        const box = boxes[i];
        if (box.length < 2) continue;
        let rMin = 255, rMax = 0, gMin = 255, gMax = 0, bMin = 255, bMax = 0;
        for (let j = 0; j < box.length; j++) {
          const c = box[j];
          if (c.r < rMin) rMin = c.r; if (c.r > rMax) rMax = c.r;
          if (c.g < gMin) gMin = c.g; if (c.g > gMax) gMax = c.g;
          if (c.b < bMin) bMin = c.b; if (c.b > bMax) bMax = c.b;
        }
        const span = Math.max(rMax - rMin, gMax - gMin, bMax - bMin);
        if (span > bestScore) { bestScore = span; bestIdx = i; }
      }
      if (bestIdx === -1 || bestScore <= 0) break;

      const box = boxes[bestIdx];
      let rMin = 255, rMax = 0, gMin = 255, gMax = 0, bMin = 255, bMax = 0;
      for (let j = 0; j < box.length; j++) {
        const c = box[j];
        if (c.r < rMin) rMin = c.r; if (c.r > rMax) rMax = c.r;
        if (c.g < gMin) gMin = c.g; if (c.g > gMax) gMax = c.g;
        if (c.b < bMin) bMin = c.b; if (c.b > bMax) bMax = c.b;
      }
      const rSpan = rMax - rMin, gSpan = gMax - gMin, bSpan = bMax - bMin;
      const ch = rSpan >= gSpan && rSpan >= bSpan ? 'r' : (gSpan >= bSpan ? 'g' : 'b');
      box.sort((a, b) => a[ch] - b[ch]);
      const mid = box.length >> 1;
      boxes.splice(bestIdx, 1, box.slice(0, mid), box.slice(mid));
    }

    const pal = new Uint8Array(256 * 3);
    for (let i = 0; i < boxes.length && i < 256; i++) {
      let sr = 0, sg = 0, sb = 0, tot = 0;
      const box = boxes[i];
      for (let j = 0; j < box.length; j++) {
        sr += box[j].r * box[j].count;
        sg += box[j].g * box[j].count;
        sb += box[j].b * box[j].count;
        tot += box[j].count;
      }
      pal[i * 3] = Math.round(sr / tot);
      pal[i * 3 + 1] = Math.round(sg / tot);
      pal[i * 3 + 2] = Math.round(sb / tot);
    }
    return { palette: pal, colorCount: Math.min(256, boxes.length) };
  }

  function mapFrameToIndices(rgba, width, height, palette, colorCount, dither) {
    const len = width * height;
    const out = new Uint8Array(len);
    const cache = new Int16Array(32768).fill(-1);

    function nearest(r, g, b) {
      const key = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
      if (cache[key] !== -1) return cache[key];
      let best = 0;
      let bestDist = 1e9;
      for (let i = 0; i < colorCount; i++) {
        const dr = r - palette[i * 3];
        const dg = g - palette[i * 3 + 1];
        const db = b - palette[i * 3 + 2];
        const dist = dr * dr + dg * dg + db * db;
        if (dist < bestDist) { bestDist = dist; best = i; if (dist === 0) break; }
      }
      cache[key] = best;
      return best;
    }

    if (!dither) {
      for (let i = 0; i < len; i++) {
        const p = i * 4;
        out[i] = nearest(rgba[p], rgba[p + 1], rgba[p + 2]);
      }
      return out;
    }

    const buf = new Float32Array(len * 3);
    for (let i = 0; i < len; i++) {
      buf[i * 3] = rgba[i * 4];
      buf[i * 3 + 1] = rgba[i * 4 + 1];
      buf[i * 3 + 2] = rgba[i * 4 + 2];
    }
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = y * width + x;
        const p = i * 3;
        const r = Math.max(0, Math.min(255, Math.round(buf[p])));
        const g = Math.max(0, Math.min(255, Math.round(buf[p + 1])));
        const b = Math.max(0, Math.min(255, Math.round(buf[p + 2])));
        const ci = nearest(r, g, b);
        out[i] = ci;
        const er = r - palette[ci * 3];
        const eg = g - palette[ci * 3 + 1];
        const eb = b - palette[ci * 3 + 2];
        if (x + 1 < width) {
          const n = p + 3;
          buf[n] += er * 7 / 16; buf[n + 1] += eg * 7 / 16; buf[n + 2] += eb * 7 / 16;
        }
        if (y + 1 < height) {
          if (x > 0) {
            const n = p + (width - 1) * 3;
            buf[n] += er * 3 / 16; buf[n + 1] += eg * 3 / 16; buf[n + 2] += eb * 3 / 16;
          }
          const m = p + width * 3;
          buf[m] += er * 5 / 16; buf[m + 1] += eg * 5 / 16; buf[m + 2] += eb * 5 / 16;
          if (x + 1 < width) {
            const r2 = p + (width + 1) * 3;
            buf[r2] += er / 16; buf[r2 + 1] += eg / 16; buf[r2 + 2] += eb / 16;
          }
        }
      }
    }
    return out;
  }

  function lzwEncode(indices, minCodeSize) {
    const clearCode = 1 << minCodeSize;
    const eofCode = clearCode + 1;
    const out = [minCodeSize];
    let subBlock = [];

    let bitBuf = 0;
    let bitCount = 0;
    function writeBits(code, size) {
      bitBuf |= (code << bitCount);
      bitCount += size;
      while (bitCount >= 8) {
        subBlock.push(bitBuf & 0xff);
        bitBuf >>>= 8;
        bitCount -= 8;
        if (subBlock.length === 255) {
          out.push(255, ...subBlock);
          subBlock = [];
        }
      }
    }

    let codeSize = minCodeSize + 1;
    let nextCode = eofCode + 1;
    let dict = new Map();

    function resetDict() {
      dict.clear();
      codeSize = minCodeSize + 1;
      nextCode = eofCode + 1;
    }

    writeBits(clearCode, codeSize);
    let prefix = indices[0];
    for (let i = 1; i < indices.length; i++) {
      const k = indices[i];
      const key = (prefix << 12) | k;
      const found = dict.get(key);
      if (found !== undefined) {
        prefix = found;
      } else {
        writeBits(prefix, codeSize);
        if (nextCode < 4096) {
          dict.set(key, nextCode++);
          if (nextCode > (1 << codeSize) && codeSize < 12) {
            codeSize++;
          }
        } else {
          writeBits(clearCode, codeSize);
          resetDict();
        }
        prefix = k;
      }
    }
    writeBits(prefix, codeSize);
    writeBits(eofCode, codeSize);
    if (bitCount > 0) subBlock.push(bitBuf & 0xff);
    if (subBlock.length > 0) out.push(subBlock.length, ...subBlock);
    out.push(0); // block terminator
    return new Uint8Array(out);
  }

  /**
   * Encode frames: [{ rgba: Uint8ClampedArray|Uint8Array, delayMs: number }]
   * options: { width, height, loop: 0 (infinite) | -1 (once) | n, dither: boolean, onProgress?: fn }
   */
  async function encode(frames, options) {
    const width = options.width;
    const height = options.height;
    const loop = options.loop === undefined ? 0 : options.loop;
    const dither = !!options.dither;
    const chunks = [];

    // Header GIF89a + Logical Screen Descriptor (no global palette; use per-frame local palette for sharper colors)
    const hdr = new Uint8Array([
      0x47, 0x49, 0x46, 0x38, 0x39, 0x61,
      width & 0xff, (width >> 8) & 0xff,
      height & 0xff, (height >> 8) & 0xff,
      0x70, 0x00, 0x00
    ]);
    chunks.push(hdr);

    if (loop >= 0) {
      chunks.push(new Uint8Array([
        0x21, 0xff, 0x0b,
        0x4e, 0x45, 0x54, 0x53, 0x43, 0x41, 0x50, 0x45, 0x32, 0x2e, 0x30,
        0x03, 0x01, loop & 0xff, (loop >> 8) & 0xff, 0x00
      ]));
    }

    for (let f = 0; f < frames.length; f++) {
      const frame = frames[f];
      const delayCs = Math.max(2, Math.round((frame.delayMs || 100) / 10));
      const { palette, colorCount } = quantizePalette(frame.rgba, width, height, 256);
      const indices = mapFrameToIndices(frame.rgba, width, height, palette, colorCount, dither);

      // Graphic Control Extension
      chunks.push(new Uint8Array([
        0x21, 0xf9, 0x04, 0x04,
        delayCs & 0xff, (delayCs >> 8) & 0xff,
        0x00, 0x00
      ]));

      // Image Descriptor with Local Color Table (256 entries, bit depth = 7 => 2^(7+1)=256)
      chunks.push(new Uint8Array([
        0x2c,
        0x00, 0x00, 0x00, 0x00,
        width & 0xff, (width >> 8) & 0xff,
        height & 0xff, (height >> 8) & 0xff,
        0x87
      ]));
      chunks.push(palette);
      chunks.push(lzwEncode(indices, 8));

      if (typeof options.onProgress === 'function') {
        options.onProgress((f + 1) / frames.length);
      }
      if (f % 3 === 2) {
        await new Promise(r => setTimeout(r, 0));
      }
    }

    chunks.push(new Uint8Array([0x3b]));
    return new Blob(chunks, { type: 'image/gif' });
  }

  global.TinyGif = { encode };
})(window);
