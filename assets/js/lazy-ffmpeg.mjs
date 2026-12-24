/**
 * Shared lazy-loaded FFmpeg WASM helper for tools.ucncn.cn.
 * Zero bytes downloaded on page load; loads single-threaded @ffmpeg/core@0.12.6
 * from CDN into same-origin Blob URLs only when the user actually runs a job.
 */
import { FFmpeg } from './ffmpeg/index.js';

let cachedFFmpeg = null;
let loadPromise = null;
let currentExecProgress = null;
let currentLog = null;

const CORE_CANDIDATES = [
  'https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.6/dist/esm',
  'https://unpkg.com/@ffmpeg/core@0.12.6/dist/esm'
];

async function fetchAsBlobURL(urls, mimeType, onChunk) {
  let lastErr;
  for (const url of urls) {
    try {
      const resp = await fetch(url, { mode: 'cors' });
      if (!resp.ok) throw new Error(`HTTP ${resp.status} for ${url}`);
      const total = parseInt(resp.headers.get('content-length') || '0', 10) || 0;
      if (!resp.body || !resp.body.getReader) {
        const buf = await resp.arrayBuffer();
        if (onChunk) onChunk(buf.byteLength, buf.byteLength);
        return URL.createObjectURL(new Blob([buf], { type: mimeType }));
      }
      const reader = resp.body.getReader();
      const chunks = [];
      let loaded = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
        loaded += value.byteLength;
        if (onChunk) onChunk(loaded, total);
      }
      return URL.createObjectURL(new Blob(chunks, { type: mimeType }));
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr || new Error('Failed to download FFmpeg engine');
}

export async function getLazyFFmpeg({ onDownloadProgress, onExecProgress, onLog } = {}) {
  currentExecProgress = onExecProgress || null;
  currentLog = onLog || null;

  if (cachedFFmpeg && cachedFFmpeg.loaded) {
    return cachedFFmpeg;
  }
  if (!loadPromise) {
    loadPromise = (async () => {
      const ffmpeg = new FFmpeg();
      ffmpeg.on('progress', (p) => { if (currentExecProgress) currentExecProgress(p); });
      ffmpeg.on('log', (l) => { if (currentLog) currentLog(l); });
      const coreURL = await fetchAsBlobURL(
        CORE_CANDIDATES.map((b) => `${b}/ffmpeg-core.js`),
        'text/javascript'
      );
      const wasmURL = await fetchAsBlobURL(
        CORE_CANDIDATES.map((b) => `${b}/ffmpeg-core.wasm`),
        'application/wasm',
        onDownloadProgress
      );
      await ffmpeg.load({ coreURL, wasmURL });
      cachedFFmpeg = ffmpeg;
      return ffmpeg;
    })().catch((err) => {
      loadPromise = null;
      throw err;
    });
  }

  return await loadPromise;
}

export function probeVideoMeta(file) {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const v = document.createElement('video');
    v.preload = 'metadata';
    v.muted = true;
    const cleanup = () => URL.revokeObjectURL(url);
    v.onloadedmetadata = () => {
      const meta = {
        duration: Number.isFinite(v.duration) ? v.duration : 0,
        width: v.videoWidth || 0,
        height: v.videoHeight || 0
      };
      cleanup();
      resolve(meta);
    };
    v.onerror = () => {
      cleanup();
      resolve({ duration: 0, width: 0, height: 0 });
    };
    v.src = url;
  });
}

export function formatBytes(bytes) {
  if (!bytes || bytes < 1024) return (bytes || 0) + ' B';
  if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / 1048576).toFixed(2) + ' MB';
}

export function safeExt(filename, fallback = 'mp4') {
  const m = String(filename || '').toLowerCase().match(/\.([a-z0-9]{2,5})$/);
  return m ? m[1] : fallback;
}
