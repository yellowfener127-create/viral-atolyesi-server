'use strict';

/**
 * $0 Multi-Provider 9:16 Portrait Cinema Image Router
 *
 * Balances concurrent shot generation across 3 live-verified zero-cost HuggingFace
 * Gradio ZeroGPU Spaces + classic Pollinations SANA fallback (with automatic bottom
 * watermark cropping). Never uses paid APIs.
 *
 * Provider order (round-robin starting offset per shot):
 *   0. hf_flux_schnell   — black-forest-labs/FLUX.1-schnell (768x1344, 4 steps)
 *   1. hf_z_image_turbo  — Tongyi-MAI/Z-Image-Turbo (720x1280 9:16, 8 steps)
 *   2. hf_flux_merged    — multimodalart/FLUX.1-merged (768x1344, 8 steps)
 *   3. pollinations_sana — image.pollinations.ai classic SANA fallback (bottom 68px cropped!)
 */

const fs = require('node:fs');
const path = require('node:path');
const cp = require('node:child_process');

const DEFAULT_COOLDOWN_MS = 90 * 1000;
const TARGET_W = 1080;
const TARGET_H = 1920;

const PROVIDER_COOLDOWNS = new Map();
let POLLINATIONS_NEXT_ALLOWED_AT = 0;
let POLLINATIONS_LOCK = Promise.resolve();

function resolveFfmpegBin(explicitBin = '') {
  if (explicitBin && explicitBin !== 'ffmpeg' && fs.existsSync(explicitBin)) return explicitBin;
  try {
    const staticBin = require('ffmpeg-static');
    if (staticBin && fs.existsSync(staticBin)) return staticBin;
  } catch {}
  return explicitBin || 'ffmpeg';
}

function resetImageRouterCaches() {
  PROVIDER_COOLDOWNS.clear();
  POLLINATIONS_NEXT_ALLOWED_AT = 0;
  POLLINATIONS_LOCK = Promise.resolve();
}

function sleepMs(ms) {
  return new Promise((resolve) => setTimeout(resolve, Math.max(0, ms)));
}

function parsePollinationsRetryMs(bodyText = '', retryAfterHeader = '') {
  const txt = String(bodyText || '');
  const ra = Number(retryAfterHeader);
  if (Number.isFinite(ra) && ra > 0) return Math.min(60000, ra * 1000 + 1500);
  const m = txt.match(/retry\s+after\s+(\d+)\s*s/i);
  if (m) return Math.min(60000, Number(m[1]) * 1000 + 1500);
  return 46500;
}

function runPollinationsSerialized(fn) {
  const p = POLLINATIONS_LOCK.then(fn, fn);
  POLLINATIONS_LOCK = p.then(() => undefined, () => undefined);
  return p;
}

function isProviderCoolingDown(id) {
  const until = PROVIDER_COOLDOWNS.get(id) || 0;
  return until > Date.now();
}

function markProviderCooldown(id, ms = DEFAULT_COOLDOWN_MS) {
  PROVIDER_COOLDOWNS.set(id, Date.now() + Math.max(5000, Number(ms) || DEFAULT_COOLDOWN_MS));
}

function isValidImageBuffer(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 4096) return false;
  if (buf[0] === 0xFF && buf[1] === 0xD8 && buf[2] === 0xFF) return true; // JPEG
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4E && buf[3] === 0x47) return true; // PNG
  if (buf.slice(0, 4).toString('ascii') === 'RIFF' && buf.slice(8, 12).toString('ascii') === 'WEBP') return true; // WebP
  return false;
}

function normalizeImageToPortraitJpeg(inputBuf, destPath, opts = {}) {
  const ffmpegBin = resolveFfmpegBin(opts.ffmpegBin || '');
  const cropBottomPx = Math.max(0, Math.min(200, Math.round(Number(opts.cropBottomPx) || 0)));
  const width = Math.max(360, Math.round(Number(opts.width) || TARGET_W));
  const height = Math.max(640, Math.round(Number(opts.height) || TARGET_H));

  const vf = cropBottomPx > 0
    ? `crop=iw:max(64\\,ih-${cropBottomPx}):0:0,scale=${width}:${height}:force_original_aspect_ratio=increase,crop=${width}:${height}`
    : `scale=${width}:${height}:force_original_aspect_ratio=increase,crop=${width}:${height}`;

  const outDir = path.dirname(destPath);
  if (outDir) fs.mkdirSync(outDir, { recursive: true });

  const res = cp.spawnSync(ffmpegBin, [
    '-y',
    '-v', 'error',
    '-i', 'pipe:0',
    '-vf', vf,
    '-frames:v', '1',
    '-q:v', '2',
    destPath
  ], {
    input: inputBuf,
    maxBuffer: 24 * 1024 * 1024,
    windowsHide: true
  });

  if (res.status !== 0 || !fs.existsSync(destPath)) {
    const errText = String(res.stderr || '').trim().slice(0, 180);
    throw new Error(`ffmpeg portrait normalize failed: ${errText || `exit ${res.status}`}`);
  }
  const stat = fs.statSync(destPath);
  if (!stat.size || stat.size < 2048) {
    throw new Error('Normalized JPEG is unexpectedly tiny.');
  }
  return destPath;
}

function escapeXml(str) {
  return String(str || '').replace(/[<>&"']/g, (ch) => ({
    '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;'
  }[ch]));
}

/**
 * Generates an instant deterministic 1080x1920 JPEG placeholder when skipNetwork=true
 * (used strictly in fast offline unit tests — never in live renders unless explicitly requested).
 */
function writeOfflinePlaceholderJpeg(shotSpec, destPath, opts = {}) {
  const ffmpegBin = resolveFfmpegBin(opts.ffmpegBin || '');
  const idx = Number(shotSpec && shotSpec.shotIndex) || 0;
  const palettes = [
    ['#0F172A', '#1D4ED8', '#38BDF8'],
    ['#1E1B4B', '#7C3AED', '#F472B6'],
    ['#14532D', '#16A34A', '#FACC15'],
    ['#450A0A', '#DC2626', '#FB923C'],
    ['#0C4A6E', '#0284C7', '#E0F2FE']
  ];
  const [c1, c2, c3] = palettes[idx % palettes.length];
  const title = escapeXml(String((shotSpec && (shotSpec.shotType || shotSpec.label)) || `shot_${idx}`).slice(0, 28));
  const subtitle = escapeXml(String((shotSpec && shotSpec.actionTr) || (shotSpec && shotSpec.narrationSlice) || '').slice(0, 56));
  const outDir = path.dirname(destPath);
  if (outDir) fs.mkdirSync(outDir, { recursive: true });

  // Pure FFmpeg synthetic vertical 1080x1920 gradient-ish card (works without librsvg)
  const hexBase = c1.replace('#', '0x');
  const hexBox = c2.replace('#', '0x');
  const hexAccent = c3.replace('#', '0x');
  const vf = [
    `drawbox=x=0:y=0:w=1080:h=680:color=${hexBox}@0.88:t=fill`,
    `drawbox=x=0:y=1180:w=1080:h=740:color=${hexBase}@0.96:t=fill`,
    `drawbox=x=180:y=520:w=720:h=720:color=${hexAccent}@0.75:t=fill`,
    `drawbox=x=240:y=580:w=600:h=600:color=${hexBox}@0.92:t=fill`,
    `drawbox=x=320:y=660:w=440:h=440:color=${hexAccent}@0.45:t=fill`
  ].join(',');

  const res = cp.spawnSync(ffmpegBin, [
    '-y',
    '-v', 'error',
    '-f', 'lavfi',
    '-i', `color=c=${hexBase}:s=${TARGET_W}x${TARGET_H}:d=1`,
    '-vf', vf,
    '-frames:v', '1',
    '-q:v', '3',
    destPath
  ], { windowsHide: true });

  if (res.status !== 0 || !fs.existsSync(destPath)) {
    throw new Error(`Offline placeholder ffmpeg failed: ${String(res.stderr || '').slice(0, 140)} (${title} ${subtitle})`);
  }
  return destPath;
}

function getHfHeaders(extra = {}) {
  const headers = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0.0.0 Safari/537.36',
    ...extra
  };
  const token = String(process.env.HF_TOKEN || process.env.HUGGINGFACE_API_KEY || '').trim();
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

function findFirstImageUrlDeep(node, baseUrl = '') {
  if (!node) return '';
  if (typeof node === 'string') {
    if (/^https?:\/\//i.test(node) && /\.(png|jpe?g|webp)(\?|$)/i.test(node)) return node;
    return '';
  }
  if (Array.isArray(node)) {
    for (const item of node) {
      const found = findFirstImageUrlDeep(item, baseUrl);
      if (found) return found;
    }
    return '';
  }
  if (typeof node === 'object') {
    if (typeof node.url === 'string' && node.url.trim()) {
      const u = node.url.trim();
      if (/^https?:\/\//i.test(u)) return u;
      if (baseUrl && u.startsWith('/')) return `${baseUrl}${u}`;
    }
    if (node.image && typeof node.image === 'object') {
      const found = findFirstImageUrlDeep(node.image, baseUrl);
      if (found) return found;
    }
    if (typeof node.path === 'string' && node.path.trim() && baseUrl) {
      const p = node.path.trim();
      if (/\.(png|jpe?g|webp)(\?|$)/i.test(p)) {
        return `${baseUrl}/gradio_api/file=${p.startsWith('/') ? p : `/${p}`}`;
      }
    }
    for (const val of Object.values(node)) {
      if (val && typeof val === 'object') {
        const found = findFirstImageUrlDeep(val, baseUrl);
        if (found) return found;
      }
    }
  }
  return '';
}

function parseGradioSseImageUrl(sseText, baseUrl = '') {
  const text = String(sseText || '');
  const lines = text.split(/\r?\n/);
  let sawErrorEvent = false;
  let errorDetail = '';
  let lastDataLine = '';

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (line.startsWith('event:')) {
      const ev = line.slice(6).trim().toLowerCase();
      if (ev === 'error') sawErrorEvent = true;
    } else if (line.startsWith('data:')) {
      const payload = line.slice(5).trim();
      if (sawErrorEvent && !errorDetail) {
        errorDetail = payload.slice(0, 180);
      }
      if (payload && payload !== 'null') lastDataLine = payload;
      if (payload.startsWith('[') || payload.startsWith('{')) {
        try {
          const parsed = JSON.parse(payload);
          const url = findFirstImageUrlDeep(parsed, baseUrl);
          if (url) return { url, error: '' };
        } catch {}
      }
    }
  }

  if (sawErrorEvent) {
    return { url: '', error: errorDetail || lastDataLine || 'Gradio error event' };
  }
  const regexMatch = text.match(/"url"\s*:\s*"(https?:\/\/[^"]+)"/);
  if (regexMatch) return { url: regexMatch[1], error: '' };
  return { url: '', error: lastDataLine ? `No image URL in SSE (${lastDataLine.slice(0, 120)})` : 'Empty Gradio SSE stream' };
}

async function fetchWithTimeout(fetchImpl, url, init = {}, timeoutMs = 45000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), Math.max(2000, timeoutMs));
  try {
    return await fetchImpl(url, { ...init, signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function runGradioSpaceProvider({
  id,
  baseUrl,
  endpoint,
  payloadData,
  fetchImpl = fetch,
  timeoutMs = 50000
}) {
  const callUrl = `${baseUrl}/gradio_api/call${endpoint}`;
  const startRes = await fetchWithTimeout(fetchImpl, callUrl, {
    method: 'POST',
    headers: getHfHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ data: payloadData })
  }, Math.min(20000, timeoutMs));

  if (!startRes.ok) {
    const body = await startRes.text().catch(() => '');
    const err = new Error(`${id} POST HTTP ${startRes.status}: ${body.slice(0, 120)}`);
    err.status = startRes.status;
    throw err;
  }

  const startJson = await startRes.json().catch(() => ({}));
  const eventId = String((startJson && startJson.event_id) || '').trim();
  if (!eventId) {
    throw new Error(`${id} missing Gradio event_id`);
  }

  const sseRes = await fetchWithTimeout(fetchImpl, `${callUrl}/${encodeURIComponent(eventId)}`, {
    method: 'GET',
    headers: getHfHeaders()
  }, timeoutMs);

  if (!sseRes.ok) {
    const body = await sseRes.text().catch(() => '');
    const err = new Error(`${id} SSE HTTP ${sseRes.status}: ${body.slice(0, 120)}`);
    err.status = sseRes.status;
    throw err;
  }

  const sseText = await sseRes.text();
  const parsed = parseGradioSseImageUrl(sseText, baseUrl);
  if (!parsed.url) {
    const err = new Error(`${id} SSE failed: ${parsed.error}`);
    err.isQuota = /quota|exceeded|zero\s*gpu|limit|busy/i.test(parsed.error);
    throw err;
  }

  const imgRes = await fetchWithTimeout(fetchImpl, parsed.url, {
    method: 'GET',
    headers: getHfHeaders()
  }, Math.min(25000, timeoutMs));

  if (!imgRes.ok) {
    const err = new Error(`${id} image fetch HTTP ${imgRes.status}`);
    err.status = imgRes.status;
    throw err;
  }

  const buf = Buffer.from(await imgRes.arrayBuffer());
  if (!isValidImageBuffer(buf)) {
    throw new Error(`${id} returned invalid/empty image bytes (${buf.length})`);
  }
  return { bytes: buf, provider: id, cropBottomPx: 0 };
}

const IMAGE_PROVIDERS = Object.freeze([
  {
    id: 'hf_flux_schnell',
    label: 'HF FLUX.1-schnell',
    run: (prompt, seed, opts) => runGradioSpaceProvider({
      id: 'hf_flux_schnell',
      baseUrl: 'https://black-forest-labs-flux-1-schnell.hf.space',
      endpoint: '/infer',
      payloadData: [prompt, seed, false, 768, 1344, 4],
      fetchImpl: opts.fetchImpl || fetch,
      timeoutMs: opts.timeoutMs || 50000
    })
  },
  {
    id: 'hf_z_image_turbo',
    label: 'HF Z-Image-Turbo',
    run: (prompt, seed, opts) => runGradioSpaceProvider({
      id: 'hf_z_image_turbo',
      baseUrl: 'https://tongyi-mai-z-image-turbo.hf.space',
      endpoint: '/generate',
      payloadData: [prompt, '720x1280 ( 9:16 )', seed, 8, 3, false, []],
      fetchImpl: opts.fetchImpl || fetch,
      timeoutMs: opts.timeoutMs || 50000
    })
  },
  {
    id: 'hf_flux_merged',
    label: 'HF FLUX.1-merged',
    run: (prompt, seed, opts) => runGradioSpaceProvider({
      id: 'hf_flux_merged',
      baseUrl: 'https://multimodalart-flux-1-merged.hf.space',
      endpoint: '/infer',
      payloadData: [prompt, seed, false, 768, 1344, 3.5, 8],
      fetchImpl: opts.fetchImpl || fetch,
      timeoutMs: opts.timeoutMs || 55000
    })
  },
  {
    id: 'pollinations_sana',
    label: 'Pollinations SANA',
    run: async (prompt, seed, opts) => {
      const fetchImpl = opts.fetchImpl || fetch;
      const encoded = encodeURIComponent(prompt);
      // Do NOT pass model=flux on classic image.pollinations.ai (it returns HTTP 503).
      // Classic default endpoint serves SANA (1 free image / 45s per IP) with watermark cropped below!
      const url = `https://image.pollinations.ai/prompt/${encoded}?width=768&height=1408&seed=${seed}`;
      const waitForLimit = opts.waitForPollinations !== false && opts.fetchImpl === fetch;

      return runPollinationsSerialized(async () => {
        const maxAttempts = waitForLimit ? 2 : 1;
        let lastErr = null;
        for (let attempt = 0; attempt < maxAttempts; attempt++) {
          if (waitForLimit) {
            const gap = POLLINATIONS_NEXT_ALLOWED_AT - Date.now();
            if (gap > 0) await sleepMs(Math.min(55000, gap));
          }
          const res = await fetchWithTimeout(fetchImpl, url, {
            method: 'GET',
            headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0.0.0 Safari/537.36' }
          }, Math.min(55000, opts.timeoutMs || 55000));

          if (!res.ok) {
            const body = await res.text().catch(() => '');
            const retryHdr = res.headers && typeof res.headers.get === 'function' ? res.headers.get('retry-after') : '';
            const isFreeLimit = res.status === 402 || res.status === 429 || /FREE_LIMIT/i.test(body);
            const waitMs = parsePollinationsRetryMs(body, retryHdr);
            if (isFreeLimit) {
              POLLINATIONS_NEXT_ALLOWED_AT = Date.now() + waitMs;
              if (waitForLimit && attempt + 1 < maxAttempts) {
                console.log(`[free-img] Pollinations 45sn ücretsiz limit -> ${Math.round(waitMs / 1000)}sn beklenip kare üretilecek...`);
                await sleepMs(waitMs);
                continue;
              }
            }
            const err = new Error(`pollinations_sana HTTP ${res.status}: ${body.slice(0, 120)}`);
            err.status = res.status;
            err.isPollinationsRateLimit = isFreeLimit;
            lastErr = err;
            throw err;
          }
          const buf = Buffer.from(await res.arrayBuffer());
          if (!isValidImageBuffer(buf)) {
            throw new Error(`pollinations_sana returned invalid/empty bytes (${buf.length})`);
          }
          // Schedule next polite Pollinations request slot (46s on classic anonymous free tier)
          if (waitForLimit) {
            POLLINATIONS_NEXT_ALLOWED_AT = Date.now() + 46500;
          }
          return { bytes: buf, provider: 'pollinations_sana', cropBottomPx: 68 };
        }
        throw lastErr || new Error('pollinations_sana failed');
      });
    }
  }
]);

function buildProviderOrder(preferredProviderIndex = 0, excludeProviders = null) {
  const gradioCount = 3; // Rotate across the 3 HF Gradio Spaces first, Pollinations SANA last.
  const start = ((Math.floor(Number(preferredProviderIndex) || 0) % gradioCount) + gradioCount) % gradioCount;
  const order = [];
  for (let i = 0; i < gradioCount; i++) {
    order.push(IMAGE_PROVIDERS[(start + i) % gradioCount]);
  }
  order.push(IMAGE_PROVIDERS[3]); // pollinations_sana fallback
  if (excludeProviders && excludeProviders.size > 0) {
    const filtered = order.filter((p) => !excludeProviders.has(p.id));
    if (filtered.length > 0) return filtered;
  }
  return order;
}

async function generateCinemaShotImage(shotSpec, opts = {}) {
  const destPath = String(opts.destPath || '');
  if (!destPath) throw new Error('generateCinemaShotImage requires opts.destPath');

  if (opts.skipNetwork) {
    writeOfflinePlaceholderJpeg(shotSpec, destPath, opts);
    return {
      ok: true,
      imagePath: destPath,
      provider: 'offline_placeholder',
      cropBottomPx: 0,
      attempts: 0
    };
  }

  const prompt = String((shotSpec && (shotSpec.imagePromptEn || shotSpec.prompt)) || '').trim();
  if (!prompt) throw new Error('Shot prompt is empty.');

  const baseSeed = Number.isFinite(Number(shotSpec && shotSpec.seed))
    ? Math.abs(Math.floor(Number(shotSpec.seed)))
    : Math.abs(Math.floor(((Number(shotSpec && shotSpec.shotIndex) || 0) + 1) * 7919 + 42));
  const seed = (baseSeed % 2147483000) + 1;

  const order = buildProviderOrder(opts.preferredProviderIndex, opts.excludeProviders);
  const errors = [];
  let attempts = 0;

  // Two passes: first skip cooled-down providers, then allow them if every provider failed
  for (let pass = 0; pass < 2; pass++) {
    for (const provider of order) {
      if (pass === 0 && isProviderCoolingDown(provider.id)) continue;
      if (pass === 1 && !isProviderCoolingDown(provider.id)) continue;
      attempts += 1;
      try {
        const fetched = await provider.run(prompt, seed, {
          fetchImpl: opts.fetchImpl || fetch,
          timeoutMs: opts.timeoutMs || 50000
        });
        normalizeImageToPortraitJpeg(fetched.bytes, destPath, {
          ffmpegBin: opts.ffmpegBin,
          cropBottomPx: fetched.cropBottomPx || 0,
          width: opts.width || TARGET_W,
          height: opts.height || TARGET_H
        });
        return {
          ok: true,
          imagePath: destPath,
          provider: fetched.provider,
          cropBottomPx: fetched.cropBottomPx || 0,
          attempts
        };
      } catch (err) {
        const msg = String((err && err.message) || err).slice(0, 180);
        errors.push(`${provider.id}: ${msg}`);
        const status = Number(err && err.status) || 0;
        if (provider.id.startsWith('hf_') && /Gradio error event|quota|zero\s*gpu|SSE failed:.*null/i.test(msg)) {
          // Anonymous ZeroGPU shares ONE IP bucket across all HF Spaces — cool them down cleanly
          // instead of wasting 15s per shot re-probing exhausted anonymous quota.
          const hasHfToken = Boolean(String(process.env.HF_TOKEN || process.env.HUGGINGFACE_API_KEY || '').trim());
          if (!hasHfToken) {
            markProviderCooldown('hf_flux_schnell', 10 * 60 * 1000);
            markProviderCooldown('hf_z_image_turbo', 10 * 60 * 1000);
            markProviderCooldown('hf_flux_merged', 10 * 60 * 1000);
          } else {
            markProviderCooldown(provider.id, DEFAULT_COOLDOWN_MS);
          }
        } else if (provider.id === 'pollinations_sana' && err && err.isPollinationsRateLimit) {
          // Do NOT hard-lock pollinations_sana for 90s; its serialized mutex handles the exact 45s wait!
          continue;
        } else if (status === 429 || status === 503 || status === 502 || (err && err.isQuota)) {
          markProviderCooldown(provider.id, DEFAULT_COOLDOWN_MS);
        } else if (pass === 0 && /abort|timeout/i.test(msg)) {
          markProviderCooldown(provider.id, 45 * 1000);
        }
      }
    }
    if (pass === 0 && errors.length === 0) continue;
    break;
  }

  throw new Error(`All free image providers failed: ${errors.join(' | ').slice(0, 420)}`);
}

async function generateCinemaShotsBatch(shots, opts = {}) {
  const list = Array.isArray(shots) ? shots : [];
  if (!list.length) return [];

  const outDir = String(opts.outDir || '');
  if (!outDir) throw new Error('generateCinemaShotsBatch requires opts.outDir');
  fs.mkdirSync(outDir, { recursive: true });

  const concurrency = Math.max(1, Math.min(3, Number(opts.concurrency) || 3, list.length));
  const results = new Array(list.length);
  let cursor = 0;
  let completed = 0;

  async function worker() {
    while (true) {
      const i = cursor++;
      if (i >= list.length) break;
      const shot = list[i];
      const fname = `shot_${String(i).padStart(2, '0')}.jpg`;
      const destPath = path.join(outDir, fname);
      try {
        const gen = await generateCinemaShotImage(shot, {
          ...opts,
          destPath,
          preferredProviderIndex: i
        });
        results[i] = { ...gen, shotIndex: i, filename: fname };
      } catch (err) {
        // Retry once with Pollinations SANA fallback seed shift if transient spike hit all Spaces
        if (!opts.skipNetwork) {
          try {
            const retryShot = { ...shot, seed: (Number(shot.seed) || (i + 1) * 7919) + 1337 };
            const gen2 = await generateCinemaShotImage(retryShot, {
              ...opts,
              destPath,
              preferredProviderIndex: (i + 1) % 3
            });
            results[i] = { ...gen2, shotIndex: i, filename: fname };
          } catch (err2) {
            results[i] = {
              ok: false,
              shotIndex: i,
              filename: fname,
              error: String((err2 && err2.message) || err2 || err)
            };
          }
        } else {
          results[i] = {
            ok: false,
            shotIndex: i,
            filename: fname,
            error: String((err && err.message) || err)
          };
        }
      }
      completed += 1;
      if (typeof opts.onShotReady === 'function') {
        try {
          opts.onShotReady(results[i], i, completed, list.length);
        } catch {}
      }
    }
  }

  await Promise.all(Array.from({ length: concurrency }, () => worker()));
  return results;
}

module.exports = {
  IMAGE_PROVIDERS,
  resetImageRouterCaches,
  isValidImageBuffer,
  parseGradioSseImageUrl,
  normalizeImageToPortraitJpeg,
  writeOfflinePlaceholderJpeg,
  generateCinemaShotImage,
  generateCinemaShotsBatch
};
