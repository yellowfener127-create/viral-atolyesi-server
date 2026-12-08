'use strict';

/**
 * AI Bespoke Animated Sticker Generator (Stüdyo Kalitesinde Sınırsız Vektör İllüstrasyon Motoru)
 *
 * Metin-LLM'ye ham Bézier koordinatı tahmin ettirmek yerine, her videodaki 7-9
 * somut sahne ögesi için doğrudan Gemini Image (`gemini-3.1-flash-image` /
 * `gemini-2.5-flash-image`) ile:
 *   - Kurzgesagt / @cizgiylehayat tarzı koyu konturlu (#1E293B), net, hemen tanınan
 *     düz editoryal vektör çıkartma (sticker) illüstrasyonları üretir.
 *   - Saf dış kenar BFS flood-fill + anti-alias kenar yumuşatma + magenta despill +
 *     otomatik boşluk kırpma (auto-trim) ile %100 şeffaf PNG'ye dönüştürür
 *     (içerideki beyaz göz/balina karnı/bulut/takvim pikselleri ASLA delinmez!).
 *   - Remotion `<AnimatedStickerArt />` bileşenine `sticker_data_uri` olarak aktarır;
 *     her öge 30fps yaylı giriş, yüzen hareket, hafif salınım ve canlı efektlerle oynar.
 */

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const therapyIntro = require('./therapy-intro');
const aiSvgGenerator = require('./ai-svg-generator');

const GEMINI_IMAGE_MODELS = [
  { id: 'gemini-2.5-flash-image', useImageConfig: true, modalities: ['IMAGE'] },
  { id: 'gemini-2.5-flash-image-preview', useImageConfig: true, modalities: ['IMAGE'] },
  { id: 'gemini-3.1-flash-image-preview', useImageConfig: true, modalities: ['IMAGE'] },
  { id: 'gemini-3.1-flash-image', useImageConfig: true, modalities: ['IMAGE'] },
  { id: 'gemini-2.0-flash-exp-image-generation', useImageConfig: false, modalities: ['TEXT', 'IMAGE'] }
];
const IMAGEN_MODELS = [
  'imagen-3.0-generate-002',
  'imagen-4.0-fast-generate-001'
];
const IMAGE_MODELS = GEMINI_IMAGE_MODELS.map((m) => m.id);
const WORK_SIZE = 512;

function resolveFfmpegBin() {
  try {
    const staticBin = require('ffmpeg-static');
    if (staticBin && fs.existsSync(staticBin)) return staticBin;
  } catch {}
  return 'ffmpeg';
}

function colorDist(r1, g1, b1, r2, g2, b2) {
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

/**
 * Removes the solid outer background from a raw image buffer (PNG/JPEG/WebP) using
 * 4-edge BFS flood-fill + soft alpha ramp + chroma despill + tight transparent auto-trim.
 * Preserves ALL interior white/colored details of the illustration!
 */
function removeBackgroundToTransparentPng(inputBuffer, opts) {
  const options = opts && typeof opts === 'object' ? opts : {};
  const ffmpegBin = options.ffmpegPath || resolveFfmpegBin();
  const workSize = Math.max(128, Math.min(768, Number(options.workSize) || WORK_SIZE));
  if (!Buffer.isBuffer(inputBuffer) || inputBuffer.length < 128) {
    throw new Error('Geçersiz görsel tamponu.');
  }

  // 1) Decode input image cleanly to fixed square RGBA buffer via ffmpeg
  const decode = spawnSync(ffmpegBin, [
    '-v', 'error',
    '-i', 'pipe:0',
    '-vf', `scale=${workSize}:${workSize}:force_original_aspect_ratio=decrease`,
    '-f', 'rawvideo',
    '-pix_fmt', 'rgba',
    'pipe:1'
  ], { input: inputBuffer, maxBuffer: workSize * workSize * 4 + 1024 * 1024, windowsHide: true });

  if (decode.status !== 0 || !decode.stdout || decode.stdout.length < 64) {
    throw new Error(`ffmpeg decode başarısız: ${String(decode.stderr || '').slice(0, 140)}`);
  }

  // Probe exact decoded dimensions (usually workSize x workSize for 1:1 input)
  const totalPixels = Math.floor(decode.stdout.length / 4);
  const side = Math.round(Math.sqrt(totalPixels));
  let width = workSize;
  let height = workSize;
  if (side * side === totalPixels) {
    width = side;
    height = side;
  } else {
    // Re-decode padded to exact square so width & height are 100% deterministic
    const padDecode = spawnSync(ffmpegBin, [
      '-v', 'error',
      '-i', 'pipe:0',
      '-vf', `scale=${workSize}:${workSize}:force_original_aspect_ratio=decrease,pad=${workSize}:${workSize}:(ow-iw)/2:(oh-ih)/2:color=0xFF00FF`,
      '-f', 'rawvideo',
      '-pix_fmt', 'rgba',
      'pipe:1'
    ], { input: inputBuffer, maxBuffer: workSize * workSize * 4 + 1024 * 1024, windowsHide: true });
    if (padDecode.status !== 0 || padDecode.stdout.length !== workSize * workSize * 4) {
      throw new Error('ffmpeg square pad decode başarısız.');
    }
    decode.stdout = padDecode.stdout;
    width = workSize;
    height = workSize;
  }

  const rgba = Buffer.from(decode.stdout);
  const n = width * height;

  // 2) Sample the 4 corners (5x5 patches) to detect exact background RGB color
  const cornerCoords = [
    [2, 2], [width - 3, 2], [2, height - 3], [width - 3, height - 3],
    [Math.floor(width * 0.5), 2], [Math.floor(width * 0.5), height - 3]
  ];
  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  for (const [cx, cy] of cornerCoords) {
    const off = (cy * width + cx) * 4;
    sumR += rgba[off];
    sumG += rgba[off + 1];
    sumB += rgba[off + 2];
  }
  const bgR = Math.round(sumR / cornerCoords.length);
  const bgG = Math.round(sumG / cornerCoords.length);
  const bgB = Math.round(sumB / cornerCoords.length);
  const isMagentaBg = bgR > 190 && bgB > 190 && bgG < 90;
  const isGreenBg = bgG > 190 && bgR < 90 && bgB < 90;
  const isLightNeutralBg = bgR > 232 && bgG > 232 && bgB > 232;

  const hardTol = Number(options.hardTol) || (isMagentaBg || isGreenBg ? 74 : (isLightNeutralBg ? 36 : 48));
  const softTol = Number(options.softTol) || (isMagentaBg || isGreenBg ? 118 : (isLightNeutralBg ? 64 : 78));

  // 3) BFS flood-fill strictly from outer border pixels (NEVER punctures interior white/colored areas!)
  const visited = new Uint8Array(n);
  const isBg = new Uint8Array(n);
  const queue = new Int32Array(n);
  let qHead = 0;
  let qTail = 0;

  const trySeed = (x, y) => {
    const idx = y * width + x;
    if (visited[idx]) return;
    const off = idx * 4;
    const d = colorDist(rgba[off], rgba[off + 1], rgba[off + 2], bgR, bgG, bgB);
    if (d <= hardTol + 14) {
      visited[idx] = 1;
      isBg[idx] = 1;
      queue[qTail++] = idx;
    }
  };

  for (let x = 0; x < width; x++) {
    trySeed(x, 0);
    trySeed(x, height - 1);
  }
  for (let y = 1; y < height - 1; y++) {
    trySeed(0, y);
    trySeed(width - 1, y);
  }

  while (qHead < qTail) {
    const cur = queue[qHead++];
    const x = cur % width;
    const y = (cur - x) / width;

    const neighbors = [
      x > 0 ? cur - 1 : -1,
      x + 1 < width ? cur + 1 : -1,
      y > 0 ? cur - width : -1,
      y + 1 < height ? cur + width : -1
    ];
    for (let k = 0; k < 4; k++) {
      const nb = neighbors[k];
      if (nb < 0 || visited[nb]) continue;
      visited[nb] = 1;
      const off = nb * 4;
      const d = colorDist(rgba[off], rgba[off + 1], rgba[off + 2], bgR, bgG, bgB);
      if (d <= hardTol) {
        isBg[nb] = 1;
        queue[qTail++] = nb;
      }
    }
  }

  // 4) Clear flood-filled background pixels (+ interior enclosed pure chroma holes when background is pure magenta/green!)
  if (isMagentaBg || isGreenBg) {
    for (let i = 0; i < n; i++) {
      if (isBg[i]) continue;
      const off = i * 4;
      const d = colorDist(rgba[off], rgba[off + 1], rgba[off + 2], bgR, bgG, bgB);
      if (d <= hardTol) {
        isBg[i] = 1;
      }
    }
  }
  for (let i = 0; i < n; i++) {
    if (isBg[i]) {
      rgba[i * 4 + 3] = 0;
    }
  }

  // 2-pass anti-alias feather & chroma despill along EVERY transparent boundary (outer + interior holes)
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const idx = y * width + x;
        if (isBg[idx]) continue;
        const nearBg = isBg[idx - 1] || isBg[idx + 1] || isBg[idx - width] || isBg[idx + width];
        const nearSemi = !nearBg && pass === 1 && (
          rgba[(idx - 1) * 4 + 3] < 180 ||
          rgba[(idx + 1) * 4 + 3] < 180 ||
          rgba[(idx - width) * 4 + 3] < 180 ||
          rgba[(idx + width) * 4 + 3] < 180
        );
        if (!nearBg && !nearSemi) continue;
        const off = idx * 4;
        const r = rgba[off];
        const g = rgba[off + 1];
        const b = rgba[off + 2];
        const d = colorDist(r, g, b, bgR, bgG, bgB);
        if (d < softTol) {
          const alphaFrac = Math.max(0, Math.min(1, (d - hardTol * 0.68) / Math.max(1, softTol - hardTol * 0.68)));
          rgba[off + 3] = Math.round(rgba[off + 3] * alphaFrac);
        }
        // Despill magenta or green halo along outline pixels
        if (isMagentaBg && r > g + 28 && b > g + 28) {
          const cap = Math.min(255, Math.round(g + 16));
          rgba[off] = Math.min(r, cap);
          rgba[off + 2] = Math.min(b, cap);
        } else if (isGreenBg && g > r + 28 && g > b + 28) {
          rgba[off + 1] = Math.min(g, Math.max(r, b) + 16);
        }
      }
    }
  }

  // 5) Auto-trim empty transparent margins (keep small 10px breathing pad)
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const a = rgba[(y * width + x) * 4 + 3];
      if (a > 24) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  let outBuf = rgba;
  let outW = width;
  let outH = height;
  if (maxX > minX + 16 && maxY > minY + 16) {
    const pad = 10;
    const x0 = Math.max(0, minX - pad);
    const y0 = Math.max(0, minY - pad);
    const x1 = Math.min(width - 1, maxX + pad);
    const y1 = Math.min(height - 1, maxY + pad);
    outW = x1 - x0 + 1;
    outH = y1 - y0 + 1;
    const cropped = Buffer.alloc(outW * outH * 4);
    for (let row = 0; row < outH; row++) {
      const srcStart = ((y0 + row) * width + x0) * 4;
      const dstStart = row * outW * 4;
      rgba.copy(cropped, dstStart, srcStart, srcStart + outW * 4);
    }
    outBuf = cropped;
  }

  // 6) Encode transparent RGBA back to compact lossless PNG via ffmpeg
  const encode = spawnSync(ffmpegBin, [
    '-v', 'error',
    '-f', 'rawvideo',
    '-pix_fmt', 'rgba',
    '-s', `${outW}x${outH}`,
    '-i', 'pipe:0',
    '-frames:v', '1',
    '-c:v', 'png',
    '-f', 'image2pipe',
    'pipe:1'
  ], { input: outBuf, maxBuffer: outW * outH * 4 + 1024 * 1024, windowsHide: true });

  if (encode.status !== 0 || !encode.stdout || encode.stdout.length < 128) {
    throw new Error(`ffmpeg png encode başarısız: ${String(encode.stderr || '').slice(0, 140)}`);
  }

  return {
    png: encode.stdout,
    width: outW,
    height: outH,
    bgDetected: [bgR, bgG, bgB],
    transparentRatio: Number((qTail / Math.max(1, n)).toFixed(3))
  };
}

function buildStickerPrompt(req, storyboard) {
  const theme = (storyboard && storyboard.visual_theme) || {};
  const accent = theme.accent_color || '#10B981';
  const secondary = theme.secondary_color || '#38BDF8';
  const subjectClean = String(req.visual_subject || '').replace(/[_-]+/g, ' ').trim();
  const phrase = String(req.trigger_phrase || '').trim();
  const goal = String(req.visual_goal || '').trim();
  const spoken = String(req.spoken_line || '').trim();

  return [
    `Create ONE single isolated flat editorial cartoon vector sticker illustration depicting: "${subjectClean || phrase}".`,
    phrase ? `Exact story moment: "${phrase}".` : '',
    goal ? `Visual scene intent: ${goal}.` : '',
    spoken ? `Narration context: "${spoken}".` : '',
    `ART STYLE: Crisp, unmistakable Kurzgesagt / modern infographic flat cartoon vector illustration.`,
    `Bold clean dark ink outlines (#1E293B), smooth flat cel-shading with subtle highlights, vivid harmonious palette accented with ${accent}, ${secondary}, warm amber (#F59E0B), and crisp white highlights.`,
    `COMPOSITION: One iconic centered object/scene filling ~75% of the square frame with clean margin on all 4 sides.`,
    `CRITICAL BACKGROUND RULE: Placed on a 100% FLAT PURE SOLID UNIFORM HOT MAGENTA CHROMA-KEY BACKGROUND (#FF00FF) — completely uniform #FF00FF everywhere outside the sticker.`,
    `STRICTLY FORBIDDEN: ZERO text, ZERO letters, ZERO numbers, ZERO words, ZERO watermarks, ZERO borders, ZERO rectangular frames, ZERO background gradients, ZERO ground shadow on the magenta background.`
  ].filter(Boolean).join(' ');
}

async function fetchPollinationsStickerImage(prompt, opts) {
  const options = opts && typeof opts === 'object' ? opts : {};
  const fetchImpl = options.fetchImpl || fetch;
  const seed = Number.isFinite(Number(options.seed)) ? Math.abs(Math.floor(Number(options.seed))) : Math.floor(Math.random() * 999999);
  const encoded = encodeURIComponent(String(prompt || '').slice(0, 900));
  const provider = String(process.env.IMAGE_PROVIDER || 'classic').trim().toLowerCase();
  const pollKey = String(options.pollinationsKey || process.env.POLLINATIONS_API_KEY || '').trim();
  const headers = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0.0.0 Safari/537.36' };
  let url;
  if (provider === 'enter' && pollKey) {
    url = `https://gen.pollinations.ai/image/${encoded}?model=flux&width=512&height=512&seed=${seed}`;
    headers.Authorization = `Bearer ${pollKey}`;
  } else {
    url = `https://image.pollinations.ai/prompt/${encoded}?model=flux&width=512&height=512&nologo=true&seed=${seed}`;
  }
  const res = await fetchImpl(url, {
    method: 'GET',
    headers,
    signal: AbortSignal.timeout(options.timeoutMs || 55000)
  });
  if (!res.ok) {
    throw new Error(`Pollinations HTTP ${res.status}`);
  }
  const ab = await res.arrayBuffer();
  const bytes = Buffer.from(ab);
  if (bytes.length < 2048) {
    throw new Error('Pollinations boş görsel döndü');
  }
  return { bytes, model: 'pollinations-flux' };
}

async function fetchGeminiStickerImage(prompt, opts) {
  const options = opts && typeof opts === 'object' ? opts : {};
  const key = String(options.apiKey || '').trim();
  const fetchImpl = options.fetchImpl || fetch;
  const preferredProvider = options.stickyProvider && options.stickyProvider.value ? options.stickyProvider.value : null;
  const errors = [];

  const tryGeminiModel = async (cfg) => {
    const model = typeof cfg === 'string'
      ? { id: cfg, useImageConfig: !/2\.0-flash-exp/.test(cfg), modalities: /2\.0-flash-exp/.test(cfg) ? ['TEXT', 'IMAGE'] : ['IMAGE'] }
      : cfg;
    const generationConfig = { responseModalities: model.modalities };
    if (model.useImageConfig) {
      generationConfig.imageConfig = { aspectRatio: '1:1' };
    }
    const res = await fetchImpl(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model.id)}:generateContent`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig
        }),
        signal: AbortSignal.timeout(options.timeoutMs || 55000)
      }
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg = (data && data.error && data.error.message) ? String(data.error.message).slice(0, 90) : '';
      throw new Error(`${model.id} HTTP ${res.status}${msg ? ` (${msg})` : ''}`);
    }
    const bytes = therapyIntro.imageBytes(data);
    if (!bytes || bytes.length < 2048) {
      throw new Error(`${model.id} boş görsel döndü`);
    }
    return { bytes, model: model.id, provider: `gemini:${model.id}` };
  };

  const tryImagenModel = async (modelId) => {
    const res = await fetchImpl(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelId)}:predict`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify({
          instances: [{ prompt }],
          parameters: { sampleCount: 1, aspectRatio: '1:1' }
        }),
        signal: AbortSignal.timeout(options.timeoutMs || 55000)
      }
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg = (data && data.error && data.error.message) ? String(data.error.message).slice(0, 90) : '';
      throw new Error(`${modelId} HTTP ${res.status}${msg ? ` (${msg})` : ''}`);
    }
    const b64 = data && Array.isArray(data.predictions) && data.predictions[0] && data.predictions[0].bytesBase64Encoded;
    const bytes = b64 ? Buffer.from(b64, 'base64') : null;
    if (!bytes || bytes.length < 2048) {
      throw new Error(`${modelId} boş görsel döndü`);
    }
    return { bytes, model: modelId, provider: `imagen:${modelId}` };
  };

  // Build ordered attempt list — put sticky working provider first to avoid repeating 404/429 probes!
  const attempts = [];
  if (preferredProvider === 'pollinations' && options.allowPollinations !== false) {
    attempts.push({ id: 'pollinations', fn: () => fetchPollinationsStickerImage(prompt, options) });
  }
  if (key) {
    const geminiList = Array.isArray(options.models) && options.models.length ? options.models : GEMINI_IMAGE_MODELS;
    for (const m of geminiList) {
      const mid = typeof m === 'string' ? m : m.id;
      const entry = { id: `gemini:${mid}`, fn: () => tryGeminiModel(m) };
      if (preferredProvider === entry.id) attempts.unshift(entry);
      else attempts.push(entry);
    }
    if (options.enableImagen !== false) {
      for (const im of IMAGEN_MODELS) {
        const entry = { id: `imagen:${im}`, fn: () => tryImagenModel(im) };
        if (preferredProvider === entry.id) attempts.unshift(entry);
        else attempts.push(entry);
      }
    }
  }
  if (preferredProvider !== 'pollinations' && options.allowPollinations !== false) {
    attempts.push({ id: 'pollinations', fn: () => fetchPollinationsStickerImage(prompt, options) });
  }

  for (const att of attempts) {
    try {
      const result = await att.fn();
      if (result && result.bytes && result.bytes.length >= 2048) {
        if (options.stickyProvider) options.stickyProvider.value = att.id;
        return result;
      }
    } catch (err) {
      errors.push(String(err && err.message || err).slice(0, 110));
    }
  }
  throw new Error(errors.slice(0, 4).join(' | ') || 'Görsel üretici erişilemedi.');
}

/**
 * Generates bespoke transparent PNG animated stickers for all key cues across a storyboard
 * using Gemini Image (parallel concurrency 3) + border flood-fill transparency cutout.
 * Attaches `cue.sticker_data_uri` (+ optional saved PNG path) onto each cue.
 */
async function generateStickersForStoryboard(storyboard, opts) {
  const options = opts && typeof opts === 'object' ? opts : {};
  if (!storyboard || !Array.isArray(storyboard.blocks) || !storyboard.blocks.length) {
    return { requested: 0, generated: 0, source: 'skipped' };
  }
  const apiKey = String(options.apiKey || '').trim();
  const customImageFetcher = typeof options.fetchImage === 'function' ? options.fetchImage : null;
  if (!apiKey && !customImageFetcher) {
    return { requested: 0, generated: 0, source: 'no_api_key' };
  }

  // Collect up to 9 distinct visual requests across blocks (1-2 per block)
  const blocks = storyboard.blocks;
  const requests = [];
  const limit = Math.max(4, Math.min(10, Number(options.maxItems) || 9));
  for (let bi = 0; bi < blocks.length; bi++) {
    const blk = blocks[bi];
    if (!blk) continue;
    const spoken = String((blk.text_layers && blk.text_layers.spoken_line) || blk.narration_excerpt || '').trim();
    const goal = String(blk.visual_goal || '').trim();
    const cues = Array.isArray(blk.instant_visuals) ? blk.instant_visuals : [];
    const perBlock = 2;
    let picked = 0;
    for (let ci = 0; ci < cues.length && picked < perBlock && requests.length < limit; ci++) {
      const cue = cues[ci];
      if (!cue) continue;
      if (cue.sticker_data_uri) {
        picked++;
        continue;
      }
      requests.push({
        cue_key: `b${bi}_c${ci}`,
        blockIndex: bi,
        cueIndex: ci,
        trigger_phrase: String(cue.trigger_phrase || '').trim(),
        visual_subject: String(cue.visual_subject || '').trim(),
        spoken_line: spoken,
        visual_goal: goal
      });
      picked++;
    }
  }

  if (!requests.length) {
    return { requested: 0, generated: 0, source: 'already_present' };
  }

  const stickersDir = options.stickersDir ? String(options.stickersDir) : '';
  if (stickersDir) {
    fs.mkdirSync(stickersDir, { recursive: true });
  }

  const concurrency = Math.max(1, Math.min(4, Number(options.concurrency) || 3));
  const stickyProvider = { value: null };
  let cursor = 0;
  let generated = 0;
  let usedModel = '';

  const worker = async () => {
    while (cursor < requests.length) {
      const idx = cursor++;
      const req = requests[idx];
      const prompt = buildStickerPrompt(req, storyboard);
      try {
        const fetched = customImageFetcher
          ? await customImageFetcher(prompt, req)
          : await fetchGeminiStickerImage(prompt, {
            apiKey,
            fetchImpl: options.fetchImpl,
            timeoutMs: options.timeoutMs || 55000,
            allowPollinations: options.allowPollinations !== false,
            enableImagen: options.enableImagen !== false,
            stickyProvider,
            seed: (idx + 1) * 7919
          });
        const rawBytes = Buffer.isBuffer(fetched) ? fetched : (fetched && fetched.bytes);
        if (!rawBytes || rawBytes.length < 1024) continue;
        if (fetched && fetched.model) usedModel = fetched.model;

        const cutout = removeBackgroundToTransparentPng(rawBytes, {
          ffmpegPath: options.ffmpegPath,
          workSize: options.workSize || WORK_SIZE
        });
        const dataUri = `data:image/png;base64,${cutout.png.toString('base64')}`;
        let savedPath = '';
        if (stickersDir) {
          savedPath = path.join(stickersDir, `${req.cue_key}_${String(req.visual_subject || 'art').replace(/[^a-z0-9_-]/gi, '').slice(0, 32)}.png`);
          fs.writeFileSync(savedPath, cutout.png);
        }

        const blk = storyboard.blocks[req.blockIndex];
        const cue = blk && Array.isArray(blk.instant_visuals) ? blk.instant_visuals[req.cueIndex] : null;
        if (cue) {
          cue.sticker_data_uri = dataUri;
          if (savedPath) cue.sticker_file = savedPath;
          cue.visual_type = 'svg_metaphor';
          cue.data = null;
          generated++;
          if (req.blockIndex === 0 && req.cueIndex === 0) {
            storyboard.hook_sticker_data_uri = dataUri;
          }
        }
      } catch (err) {
        console.warn(`[ai-sticker] ${req.cue_key} skipped: ${String(err && err.message || err).slice(0, 120)}`);
      }
    }
  };

  await Promise.all(Array.from({ length: Math.min(concurrency, requests.length) }, () => worker()));

  // Enable clean 2-node connected stage on blocks with 2+ bespoke stickers
  for (let bi = 1; bi < storyboard.blocks.length; bi++) {
    const blk = storyboard.blocks[bi];
    if (!blk || !Array.isArray(blk.instant_visuals)) continue;
    const stickerCues = blk.instant_visuals.filter((c) => c && c.sticker_data_uri);
    if (stickerCues.length >= 2) {
      blk.multi_node_stage = true;
      if (blk.instant_visuals.length > stickerCues.length) {
        const step = 1 / stickerCues.length;
        blk.instant_visuals = stickerCues.map((c, idx) => Object.assign({}, c, {
          position: idx === 0 ? 'upper_left' : (idx === 1 ? 'upper_right' : 'lower_center'),
          dock_on_context: idx === 0,
          dock_anchor_index: idx === 1 ? 0 : undefined,
          enter_ratio: Number((idx * step).toFixed(2)),
          exit_ratio: idx === stickerCues.length - 1 ? 1.0 : Number(((idx + 1) * step).toFixed(2))
        }));
      }
    }
  }

  storyboard.ai_sticker_stats = {
    requested: requests.length,
    generated,
    model: usedModel || (stickyProvider.value || ''),
    source: generated > 0 ? 'ai_transparent_sticker' : 'fallback'
  };

  return storyboard.ai_sticker_stats;
}

module.exports = {
  GEMINI_IMAGE_MODELS,
  IMAGEN_MODELS,
  IMAGE_MODELS,
  WORK_SIZE,
  colorDist,
  removeBackgroundToTransparentPng,
  buildStickerPrompt,
  fetchPollinationsStickerImage,
  fetchGeminiStickerImage,
  generateStickersForStoryboard
};
