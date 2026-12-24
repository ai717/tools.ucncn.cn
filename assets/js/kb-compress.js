/**
 * Client-side adaptive binary-search exact KB image compressor.
 * Binary-searches quality (0.08..0.98) and gently downscales dimensions if even
 * minimum lossy quality still exceeds targetKB * 1024 bytes.
 */
(function () {
  'use strict';

  function toBlobAsync(canvas, mime, quality) {
    return new Promise(function (resolve) {
      canvas.toBlob(resolve, mime, quality);
    });
  }

  async function binarySearchQuality(canvas, mime, targetBytes) {
    if (mime === 'image/png') {
      var pngBlob = await toBlobAsync(canvas, 'image/png', 1);
      return pngBlob && pngBlob.size <= targetBytes ? pngBlob : null;
    }
    var low = 0.08;
    var high = 0.98;
    var best = null;
    for (var step = 0; step < 8; step++) {
      var mid = (low + high) / 2;
      var b = await toBlobAsync(canvas, mime, mid);
      if (b && b.size <= targetBytes) {
        best = b;
        low = mid;
      } else {
        high = mid;
      }
    }
    return best;
  }

  async function compressCanvasToTargetKB(canvas, mime, targetKB) {
    var fmt = mime || 'image/jpeg';
    if (!targetKB || targetKB <= 0) {
      var b = await toBlobAsync(canvas, fmt, 0.94);
      return { blob: b, width: canvas.width, height: canvas.height, hitTarget: true };
    }

    var targetBytes = targetKB * 1024;
    var work = canvas;
    for (var round = 0; round < 6; round++) {
      var found = await binarySearchQuality(work, fmt, targetBytes);
      if (found) {
        return { blob: found, width: work.width, height: work.height, hitTarget: true };
      }
      var nw = Math.max(48, Math.round(work.width * 0.8));
      var nh = Math.max(48, Math.round(work.height * 0.8));
      if (nw === work.width && nh === work.height) break;
      var scaled = document.createElement('canvas');
      scaled.width = nw;
      scaled.height = nh;
      var ctx = scaled.getContext('2d');
      if (fmt === 'image/jpeg') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, nw, nh);
      }
      ctx.drawImage(work, 0, 0, nw, nh);
      work = scaled;
    }

    var fallback = await toBlobAsync(work, fmt, 0.08);
    return {
      blob: fallback,
      width: work.width,
      height: work.height,
      hitTarget: Boolean(fallback && fallback.size <= targetBytes)
    };
  }

  window.KbCompress = {
    toBlobAsync: toBlobAsync,
    compressCanvasToTargetKB: compressCanvasToTargetKB
  };
})();
