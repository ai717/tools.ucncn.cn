/**
 * Shared client-side Spec Photo Workbench engine for Exam & Visa matrix pages.
 * Handles spec selection, drag/zoom crop, biometric guides, solid flood-fill
 * & lazy in-browser AI cutout, binary-search exact KB compression, and
 * 300 DPI 6-inch (4x6") 8-photo / max-fill print sheet generation.
 */
(function () {
  'use strict';

  var cfg = window.SPEC_APP_CFG;
  if (!cfg || !cfg.specs || !cfg.specs.length) return;

  var isEn = cfg.lang === 'en';
  var cropCanvas = document.getElementById('sp-crop-canvas');
  var cropCtx = cropCanvas.getContext('2d');
  var sheetCanvas = document.getElementById('sp-sheet-canvas');
  var sheetCtx = sheetCanvas.getContext('2d');

  var guideToggle = document.getElementById('sp-guide-toggle');
  var sheetModeSel = document.getElementById('sp-sheet-mode');
  var kbInput = document.getElementById('sp-kb-input');
  var tolSlider = document.getElementById('sp-tol');
  var zoomSlider = document.getElementById('sp-zoom');
  var rotSlider = document.getElementById('sp-rot');
  var brightSlider = document.getElementById('sp-bright');

  var activeSpec = cfg.specs[0];
  var origUploadedImg = null;
  var aiCutoutImg = null;
  var sourceBlobForAi = null;
  var sourceImg = null;
  var processedPortrait = null;
  var bgMode = activeSpec.bgHex || '#ffffff';
  var offsetX = 0, offsetY = 0;
  var dragging = false, lastPt = null;

  function createDemoPortrait() {
    var c = document.createElement('canvas');
    c.width = 640; c.height = 860;
    var g = c.getContext('2d');
    g.fillStyle = '#edf2f7';
    g.fillRect(0, 0, 640, 860);
    g.fillStyle = '#1e293b';
    g.beginPath();
    g.ellipse(320, 880, 260, 280, 0, Math.PI, 0);
    g.fill();
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.moveTo(255, 610); g.lineTo(320, 725); g.lineTo(385, 610); g.closePath();
    g.fill();
    g.fillStyle = '#f3cbb3';
    g.fillRect(285, 500, 70, 130);
    g.beginPath();
    g.ellipse(320, 355, 118, 152, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#1f2937';
    g.beginPath();
    g.ellipse(320, 275, 126, 110, 0, Math.PI, 0);
    g.fill();
    g.fillStyle = '#111827';
    g.beginPath(); g.arc(272, 348, 8, 0, Math.PI * 2); g.arc(368, 348, 8, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#9a3412'; g.lineWidth = 4;
    g.beginPath(); g.arc(320, 412, 28, 0.2, Math.PI - 0.2); g.stroke();
    return c;
  }

  function rebuildProcessedPortrait() {
    var activeImg = (bgMode === 'orig' && origUploadedImg) ? origUploadedImg : (aiCutoutImg || sourceImg);
    if (!activeImg) return;
    var sw = activeImg.naturalWidth || activeImg.width;
    var sh = activeImg.naturalHeight || activeImg.height;
    var maxWork = 1200;
    var s = Math.min(1, maxWork / Math.max(sw, sh));
    var w = Math.max(1, Math.round(sw * s));
    var h = Math.max(1, Math.round(sh * s));

    var off = document.createElement('canvas');
    off.width = w; off.height = h;
    var octx = off.getContext('2d');
    octx.drawImage(activeImg, 0, 0, w, h);

    if (bgMode !== 'orig' && !aiCutoutImg) {
      var imgData = octx.getImageData(0, 0, w, h);
      var d = imgData.data;
      var tol = parseInt(tolSlider.value, 10) || 36;
      var tolSq = tol * tol * 3;
      var softTolSq = (tol + 16) * (tol + 16) * 3;

      var seeds = [[2, 2], [w - 3, 2], [Math.floor(w / 2), 2], [2, Math.floor(h * 0.35)], [w - 3, Math.floor(h * 0.35)]];
      var sr = 0, sg = 0, sb = 0;
      seeds.forEach(function (pt) {
        var idx = (pt[1] * w + pt[0]) * 4;
        sr += d[idx]; sg += d[idx + 1]; sb += d[idx + 2];
      });
      sr /= seeds.length; sg /= seeds.length; sb /= seeds.length;

      var visited = new Uint8Array(w * h);
      var queue = new Int32Array(w * h);
      var head = 0, tail = 0;
      for (var x = 0; x < w; x++) { queue[tail++] = x; visited[x] = 1; }
      for (var y = 1; y < Math.floor(h * 0.85); y++) {
        var lIdx = y * w, rIdx = y * w + (w - 1);
        if (!visited[lIdx]) { visited[lIdx] = 1; queue[tail++] = lIdx; }
        if (!visited[rIdx]) { visited[rIdx] = 1; queue[tail++] = rIdx; }
      }

      var hex = bgMode.replace('#', '');
      var tr = parseInt(hex.slice(0, 2), 16);
      var tg = parseInt(hex.slice(2, 4), 16);
      var tb = parseInt(hex.slice(4, 6), 16);

      while (head < tail) {
        var cur = queue[head++];
        var p = cur * 4;
        var dr = d[p] - sr, dg = d[p + 1] - sg, db = d[p + 2] - sb;
        var distSq = dr * dr + dg * dg + db * db;
        if (distSq <= softTolSq) {
          var alphaReplace = distSq <= tolSq ? 1 : (softTolSq - distSq) / (softTolSq - tolSq);
          d[p] = Math.round(d[p] * (1 - alphaReplace) + tr * alphaReplace);
          d[p + 1] = Math.round(d[p + 1] * (1 - alphaReplace) + tg * alphaReplace);
          d[p + 2] = Math.round(d[p + 2] * (1 - alphaReplace) + tb * alphaReplace);
          if (distSq <= tolSq) {
            var cx = cur % w, cy = (cur / w) | 0;
            if (cx > 0 && !visited[cur - 1]) { visited[cur - 1] = 1; queue[tail++] = cur - 1; }
            if (cx < w - 1 && !visited[cur + 1]) { visited[cur + 1] = 1; queue[tail++] = cur + 1; }
            if (cy > 0 && !visited[cur - w]) { visited[cur - w] = 1; queue[tail++] = cur - w; }
            if (cy < h - 1 && !visited[cur + w]) { visited[cur + w] = 1; queue[tail++] = cur + w; }
          }
        }
      }
      octx.putImageData(imgData, 0, 0);
    }
    processedPortrait = off;
  }

  function renderCleanSingleCanvas(targetCanvas) {
    var specW = activeSpec.w, specH = activeSpec.h;
    targetCanvas.width = specW;
    targetCanvas.height = specH;
    var g = targetCanvas.getContext('2d');
    g.fillStyle = bgMode === 'orig' ? '#ffffff' : bgMode;
    g.fillRect(0, 0, specW, specH);
    if (!processedPortrait) return;

    var pw = processedPortrait.width, ph = processedPortrait.height;
    var baseScale = Math.max(specW / pw, specH / ph);
    var zoom = (parseFloat(zoomSlider.value) || 100) / 100;
    var drawScale = baseScale * zoom;
    var rotRad = (parseFloat(rotSlider.value) || 0) * Math.PI / 180;
    var bright = parseInt(brightSlider.value, 10) || 100;

    g.save();
    g.filter = 'brightness(' + bright + '%)';
    g.translate(specW / 2 + offsetX, specH / 2 + offsetY);
    g.rotate(rotRad);
    g.drawImage(processedPortrait, (-pw * drawScale) / 2, (-ph * drawScale) / 2, pw * drawScale, ph * drawScale);
    g.restore();
  }

  function render() {
    var specW = activeSpec.w, specH = activeSpec.h;
    document.getElementById('sp-single-info').textContent = specW + '×' + specH + ' px';
    document.getElementById('sp-zoom-val').textContent = zoomSlider.value + '%';
    document.getElementById('sp-rot-val').textContent = rotSlider.value + '°';
    document.getElementById('sp-bright-val').textContent = brightSlider.value + '%';
    document.getElementById('sp-tol-val').textContent = tolSlider.value;

    var cleanSingle = document.createElement('canvas');
    renderCleanSingleCanvas(cleanSingle);

    cropCanvas.width = specW;
    cropCanvas.height = specH;
    cropCtx.clearRect(0, 0, specW, specH);
    cropCtx.drawImage(cleanSingle, 0, 0);

    if (guideToggle.checked) {
      cropCtx.save();
      cropCtx.strokeStyle = 'rgba(22, 163, 74, 0.75)';
      cropCtx.lineWidth = Math.max(1.2, specW / 180);
      cropCtx.setLineDash([5, 4]);
      cropCtx.beginPath();
      cropCtx.moveTo(0, specH * 0.11); cropCtx.lineTo(specW, specH * 0.11);
      cropCtx.moveTo(0, specH * 0.42); cropCtx.lineTo(specW, specH * 0.42);
      cropCtx.moveTo(0, specH * 0.72); cropCtx.lineTo(specW, specH * 0.72);
      cropCtx.moveTo(specW * 0.5, 0); cropCtx.lineTo(specW * 0.5, specH);
      cropCtx.stroke();
      cropCtx.beginPath();
      cropCtx.ellipse(specW * 0.5, specH * 0.41, specW * 0.25, specH * 0.28, 0, 0, Math.PI * 2);
      cropCtx.stroke();
      cropCtx.restore();
    }

    // 6-inch print sheet (1800 x 1200 px at strict 300 DPI)
    sheetCanvas.width = 1800;
    sheetCanvas.height = 1200;
    sheetCtx.fillStyle = '#ffffff';
    sheetCtx.fillRect(0, 0, 1800, 1200);

    // Note: if specW is small (e.g. 150x200 digital exam spec), upscale to physical 1-inch (295x413) for physical 6" print!
    var printSrc = cleanSingle;
    var pW = specW, pH = specH;
    if (specW < 240 && specH < 340) {
      var upScale = Math.round((295 / specW) * 100) / 100;
      pW = Math.round(specW * upScale);
      pH = Math.round(specH * upScale);
    }

    var gap = 22;
    var marginX = 28;
    var marginY = 18;
    var colsA = Math.floor((1800 - marginX * 2 + gap) / (pW + gap));
    var rowsA = Math.floor((1200 - marginY * 2 + gap) / (pH + gap));
    var countA = colsA * rowsA;

    var colsB = Math.floor((1800 - marginX * 2 + gap) / (pH + gap));
    var rowsB = Math.floor((1200 - marginY * 2 + gap) / (pW + gap));
    var countB = colsB * rowsB;

    var rotatePhotos = countB > countA;
    var cellW = rotatePhotos ? pH : pW;
    var cellH = rotatePhotos ? pW : pH;
    var cols = rotatePhotos ? colsB : colsA;
    var rows = rotatePhotos ? rowsB : rowsA;

    // Optional 8-photo cap (4x2) for generous cutting margins on 1-inch or smaller specs
    if (sheetModeSel && sheetModeSel.value === '8' && cols >= 4 && rows >= 2) {
      cols = 4; rows = 2;
    }

    var total = Math.max(1, cols * rows);
    var gridW = cols * cellW + (cols - 1) * gap;
    var gridH = rows * cellH + (rows - 1) * gap;
    var startX = Math.round((1800 - gridW) / 2);
    var startY = Math.round((1200 - gridH) / 2);

    document.getElementById('sp-sheet-count').textContent = isEn ? (total + ' photos · 300 DPI') : ('共排 ' + total + ' 张 · 300 DPI');

    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        var x = startX + c * (cellW + gap);
        var y = startY + r * (cellH + gap);
        sheetCtx.save();
        if (rotatePhotos) {
          sheetCtx.translate(x + cellW / 2, y + cellH / 2);
          sheetCtx.rotate(Math.PI / 2);
          sheetCtx.drawImage(printSrc, -pW / 2, -pH / 2, pW, pH);
        } else {
          sheetCtx.drawImage(printSrc, x, y, pW, pH);
        }
        sheetCtx.restore();
        sheetCtx.strokeStyle = '#cbd5e1';
        sheetCtx.lineWidth = 1;
        sheetCtx.strokeRect(x + 0.5, y + 0.5, cellW - 1, cellH - 1);
      }
    }

    sheetCtx.save();
    sheetCtx.strokeStyle = '#94a3b8';
    sheetCtx.lineWidth = 1.5;
    sheetCtx.setLineDash([10, 7]);
    var gLeft = startX - gap / 2, gRight = startX + gridW + gap / 2;
    var gTop = startY - gap / 2, gBottom = startY + gridH + gap / 2;
    for (var c2 = 0; c2 <= cols; c2++) {
      var gx = Math.round(startX - gap / 2 + c2 * (cellW + gap)) + 0.5;
      sheetCtx.beginPath(); sheetCtx.moveTo(gx, Math.max(12, gTop - 18)); sheetCtx.lineTo(gx, Math.min(1188, gBottom + 18)); sheetCtx.stroke();
    }
    for (var r2 = 0; r2 <= rows; r2++) {
      var gy = Math.round(startY - gap / 2 + r2 * (cellH + gap)) + 0.5;
      sheetCtx.beginPath(); sheetCtx.moveTo(Math.max(12, gLeft - 18), gy); sheetCtx.lineTo(Math.min(1788, gRight + 18), gy); sheetCtx.stroke();
    }
    sheetCtx.restore();

    sheetCtx.fillStyle = '#64748b';
    sheetCtx.font = '600 18px sans-serif';
    sheetCtx.textAlign = 'center';
    sheetCtx.fillText(
      isEn
        ? ('4x6" Print Sheet (15.2x10.2cm · 1800x1200px · 300 DPI) · ' + pW + 'x' + pH + 'px · Cut along dashed gutters · tools.ucncn.cn')
        : ('6寸标准相纸 (15.2×10.2cm · 1800×1200px · 300 DPI) · 单张 ' + pW + '×' + pH + 'px · 沿白色虚线裁剪 · tools.ucncn.cn'),
      900, 1184
    );
  }

  window.selectSpec = function (id) {
    var found = cfg.specs.find(function (s) { return s.id === id; });
    if (!found) return;
    activeSpec = found;
    document.querySelectorAll('.sp-pill').forEach(function (el) {
      el.classList.toggle('active', el.dataset.specId === id);
    });
    document.querySelectorAll('#sp-table-body tr').forEach(function (tr) {
      tr.classList.toggle('active-row', tr.dataset.specId === id);
    });
    document.getElementById('sp-stat-px').textContent = found.w + ' × ' + found.h + ' px';
    document.getElementById('sp-stat-mm').textContent = found.mm;
    document.getElementById('sp-stat-bg').textContent = found.bgName;
    document.getElementById('sp-stat-kb').textContent = found.kb > 0 ? ('≤ ' + found.kb + ' KB') : (isEn ? 'Portal Default' : '无严格上限');
    if (kbInput) kbInput.value = found.kb || '';
    if (found.bgHex) {
      var bgBtn = document.querySelector('.sp-bg-btn[data-bg="' + found.bgHex + '"]');
      if (bgBtn) {
        window.setBgMode(found.bgHex, bgBtn);
        return;
      }
    }
    render();
  };

  window.setBgMode = function (mode, btn) {
    bgMode = mode;
    document.querySelectorAll('.sp-bg-btn').forEach(function (b) { b.classList.toggle('active', b === btn); });
    document.getElementById('sp-chroma-controls').style.display = (mode === 'orig' || aiCutoutImg) ? 'none' : 'block';
    rebuildProcessedPortrait();
    render();
  };

  window.loadDemoPortrait = function () {
    aiCutoutImg = null;
    sourceBlobForAi = null;
    sourceImg = createDemoPortrait();
    origUploadedImg = sourceImg;
    offsetX = 0; offsetY = 0;
    document.getElementById('sp-file-label').textContent = isEn ? 'Sample Portrait (drop your photo to replace)' : '示例人像（可拖入自拍照替换）';
    rebuildProcessedPortrait();
    render();
  };

  function handlePhotoFile(file) {
    if (!file || !file.type.startsWith('image/')) {
      CleanTools.showToast(isEn ? 'Please select an image file' : '请选择图片文件');
      return;
    }
    aiCutoutImg = null;
    sourceBlobForAi = file;
    var url = URL.createObjectURL(file);
    var img = new Image();
    img.onload = function () {
      sourceImg = img;
      origUploadedImg = img;
      offsetX = 0; offsetY = 0;
      zoomSlider.value = 100; rotSlider.value = 0;
      document.getElementById('sp-file-label').textContent = file.name;
      URL.revokeObjectURL(url);
      rebuildProcessedPortrait();
      render();
    };
    img.src = url;
  }

  window.runSpecAiCutout = async function () {
    if (!sourceImg && !sourceBlobForAi) return;
    var btn = document.getElementById('sp-ai-btn');
    var pBox = document.getElementById('sp-ai-progress');
    var pBar = document.getElementById('sp-ai-bar');
    var pStat = document.getElementById('sp-ai-status');
    btn.disabled = true;
    pBox.style.display = 'block';
    pBar.style.width = '6%';
    pStat.textContent = isEn ? 'Loading local AI model...' : '正在准备本地 AI 分割模型...';

    try {
      var mod = await import(cfg.aiModuleUrl);
      var blobInput = sourceBlobForAi;
      if (!blobInput) {
        var tmpC = document.createElement('canvas');
        tmpC.width = sourceImg.naturalWidth || sourceImg.width;
        tmpC.height = sourceImg.naturalHeight || sourceImg.height;
        tmpC.getContext('2d').drawImage(sourceImg, 0, 0);
        blobInput = await new Promise(function (res) { tmpC.toBlob(res, 'image/png'); });
      }
      var hasWebGpu = false;
      try { if (navigator.gpu && await navigator.gpu.requestAdapter()) hasWebGpu = true; } catch (_) {}
      var publicPath = 'https://staticimgly.com/@imgly/background-removal-data/1.7.0/dist/';
      var makeCfg = function (dev) {
        return {
          publicPath: publicPath, model: 'isnet_quint8', device: dev, proxyToWorker: dev === 'gpu',
          output: { format: 'image/png', quality: 1 },
          progress: function (key, cur, tot) {
            if (tot > 0) {
              var pct = Math.min(99, Math.round((cur / tot) * 100));
              pBar.style.width = pct + '%';
              pStat.textContent = String(key).indexOf('fetch:') === 0
                ? ((isEn ? 'Caching AI model: ' : '首次缓存模型：') + (cur / 1048576).toFixed(1) + '/' + (tot / 1048576).toFixed(1) + ' MB (' + pct + '%)')
                : ((isEn ? 'Segmenting portrait: ' : '本地 AI 分割中：') + pct + '%');
            }
          }
        };
      };
      var outBlob;
      try { outBlob = await mod.removeBackground(blobInput, makeCfg(hasWebGpu ? 'gpu' : 'cpu')); }
      catch (e) { if (hasWebGpu) outBlob = await mod.removeBackground(blobInput, makeCfg('cpu')); else throw e; }

      var outUrl = URL.createObjectURL(outBlob);
      var cutImg = await new Promise(function (res, rej) {
        var im = new Image(); im.onload = function () { res(im); }; im.onerror = rej; im.src = outUrl;
      });
      URL.revokeObjectURL(outUrl);
      aiCutoutImg = cutImg;
      pBar.style.width = '100%';
      pStat.textContent = isEn ? '✅ Local AI cutout ready!' : '✅ 本地 AI 抠图完成！可任意切换白/蓝/红底';
      document.getElementById('sp-chroma-controls').style.display = 'none';
      if (bgMode === 'orig') {
        var defBtn = document.querySelector('.sp-bg-btn[data-bg="' + (activeSpec.bgHex || '#ffffff') + '"]');
        window.setBgMode(activeSpec.bgHex || '#ffffff', defBtn);
      } else {
        rebuildProcessedPortrait();
        render();
      }
    } catch (err) {
      console.error(err);
      pStat.textContent = isEn ? '❌ AI model failed; use tolerance slider for solid walls' : '❌ AI 加载失败，可改用下方容差换底';
    } finally {
      btn.disabled = false;
    }
  };

  window.downloadSpecSingle = async function () {
    var clean = document.createElement('canvas');
    renderCleanSingleCanvas(clean);
    var targetKB = parseInt((kbInput || {}).value, 10) || 0;
    var res = window.KbCompress
      ? await window.KbCompress.compressCanvasToTargetKB(clean, 'image/jpeg', targetKB)
      : { blob: await new Promise(function (r) { clean.toBlob(r, 'image/jpeg', 0.94); }), width: clean.width, height: clean.height };
    var blob = window.DpiMetadata ? await window.DpiMetadata.setDpi(res.blob, 300) : res.blob;
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = activeSpec.id + '_' + res.width + 'x' + res.height + (targetKB ? ('_under' + targetKB + 'kb') : '') + '_300dpi.jpg';
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    var kbReal = (blob.size / 1024).toFixed(1);
    document.getElementById('sp-export-note').textContent = isEn
      ? ('Last export: ' + kbReal + ' KB (' + res.width + '×' + res.height + ' px, 300 DPI)')
      : ('实测导出体积：' + kbReal + ' KB（' + res.width + '×' + res.height + ' px · 300 DPI）');
    CleanTools.showToast((isEn ? 'Downloaded JPG: ' : '已导出 JPG：') + kbReal + ' KB');
  };

  window.downloadSpecSheet = async function (mime) {
    var fmt = mime === 'image/png' ? 'image/png' : 'image/jpeg';
    var ext = fmt === 'image/png' ? 'png' : 'jpg';
    var blob = await new Promise(function (r) { sheetCanvas.toBlob(r, fmt, 0.96); });
    if (window.DpiMetadata) blob = await window.DpiMetadata.setDpi(blob, 300);
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = activeSpec.id + '_6inch_300dpi_1800x1200.' + ext;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    CleanTools.showToast(isEn ? 'Downloaded 300 DPI 4×6 print sheet!' : '已导出严格 300 DPI 6寸打印排版图！');
  };

  var spDrop = document.getElementById('sp-drop');
  var spFile = document.getElementById('sp-file');
  spDrop.addEventListener('dragover', function (e) { e.preventDefault(); spDrop.classList.add('dragover'); });
  spDrop.addEventListener('dragleave', function () { spDrop.classList.remove('dragover'); });
  spDrop.addEventListener('drop', function (e) { e.preventDefault(); spDrop.classList.remove('dragover'); if (e.dataTransfer.files[0]) handlePhotoFile(e.dataTransfer.files[0]); });
  spFile.addEventListener('change', function (e) { if (e.target.files[0]) handlePhotoFile(e.target.files[0]); e.target.value = ''; });

  cropCanvas.addEventListener('pointerdown', function (e) { dragging = true; lastPt = { x: e.clientX, y: e.clientY }; cropCanvas.setPointerCapture(e.pointerId); });
  cropCanvas.addEventListener('pointermove', function (e) {
    if (!dragging || !lastPt) return;
    var rect = cropCanvas.getBoundingClientRect();
    var scale = activeSpec.w / rect.width;
    offsetX += (e.clientX - lastPt.x) * scale;
    offsetY += (e.clientY - lastPt.y) * scale;
    lastPt = { x: e.clientX, y: e.clientY };
    render();
  });
  cropCanvas.addEventListener('pointerup', function () { dragging = false; lastPt = null; });
  cropCanvas.addEventListener('wheel', function (e) {
    e.preventDefault();
    var v = parseInt(zoomSlider.value, 10) + (e.deltaY < 0 ? 5 : -5);
    zoomSlider.value = Math.max(40, Math.min(240, v));
    render();
  }, { passive: false });

  tolSlider.addEventListener('input', function () { rebuildProcessedPortrait(); render(); });
  [guideToggle, zoomSlider, rotSlider, brightSlider].forEach(function (el) {
    el.addEventListener(el.type === 'checkbox' ? 'change' : 'input', render);
  });
  if (sheetModeSel) sheetModeSel.addEventListener('change', render);

  var paramPreset = new URLSearchParams(window.location.search).get('spec');
  loadDemoPortrait();
  window.selectSpec(paramPreset && cfg.specs.some(function (s) { return s.id === paramPreset; }) ? paramPreset : (cfg.defaultSpecId || cfg.specs[0].id));

  var wrap = document.getElementById('guideCollapseWrapper');
  var btnToggle = document.getElementById('btnToggleGuide');
  var txtToggle = document.getElementById('guideToggleText');
  if (btnToggle && wrap && txtToggle) {
    btnToggle.addEventListener('click', function () {
      var isCollapsed = wrap.classList.contains('collapsed');
      wrap.classList.toggle('collapsed', !isCollapsed);
      txtToggle.textContent = isCollapsed
        ? (btnToggle.dataset.collapseText || (isEn ? '🔼 Collapse Guide & FAQ' : '🔼 收起规格说明与常见问答'))
        : (btnToggle.dataset.expandText || (isEn ? '📖 Expand Guide & FAQ' : '📖 展开规格说明与常见问答'));
    });
  }
})();
