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

  const cropBottomPx = Math.max(0, Math.min(180, Math.round(Number(options.cropBottomPx) || 0)));

  // 1) Decode input image cleanly to fixed square RGBA buffer via ffmpeg
  // Optional bottom crop removes provider corner watermarks (e.g. pollinations.ai) cleanly before cutout!
  const cropFilter = cropBottomPx > 0
    ? `scale=${workSize}:${workSize}:force_original_aspect_ratio=decrease,crop=iw:max(64\\,ih-${cropBottomPx}):0:0`
    : `scale=${workSize}:${workSize}:force_original_aspect_ratio=decrease`;
  const decode = spawnSync(ffmpegBin, [
    '-v', 'error',
    '-i', 'pipe:0',
    '-vf', cropFilter,
    '-f', 'rawvideo',
    '-pix_fmt', 'rgba',
    'pipe:1'
  ], { input: inputBuffer, maxBuffer: workSize * workSize * 4 + 1024 * 1024, windowsHide: true });

  if (decode.status !== 0 || !decode.stdout || decode.stdout.length < 64) {
    throw new Error(`ffmpeg decode başarısız: ${String(decode.stderr || '').slice(0, 140)}`);
  }

  // Probe exact decoded dimensions (deterministic via square/cropped calculation)
  const totalPixels = Math.floor(decode.stdout.length / 4);
  const side = Math.round(Math.sqrt(totalPixels));
  let width = workSize;
  let height = workSize;
  if (cropBottomPx === 0 && side * side === totalPixels) {
    width = side;
    height = side;
  } else if (cropBottomPx > 0 && totalPixels === workSize * Math.max(64, workSize - cropBottomPx)) {
    width = workSize;
    height = Math.max(64, workSize - cropBottomPx);
  } else {
    // Re-decode padded to exact square (after optional bottom crop) so width & height are 100% deterministic
    const padFilter = cropBottomPx > 0
      ? `scale=${workSize}:${workSize}:force_original_aspect_ratio=decrease,pad=${workSize}:${workSize}:(ow-iw)/2:(oh-ih)/2:color=0xFFFFFF,crop=${workSize}:${Math.max(64, workSize - cropBottomPx)}:0:0`
      : `scale=${workSize}:${workSize}:force_original_aspect_ratio=decrease,pad=${workSize}:${workSize}:(ow-iw)/2:(oh-ih)/2:color=0xFF00FF`;
    const targetH = cropBottomPx > 0 ? Math.max(64, workSize - cropBottomPx) : workSize;
    const padDecode = spawnSync(ffmpegBin, [
      '-v', 'error',
      '-i', 'pipe:0',
      '-vf', padFilter,
      '-f', 'rawvideo',
      '-pix_fmt', 'rgba',
      'pipe:1'
    ], { input: inputBuffer, maxBuffer: workSize * workSize * 4 + 1024 * 1024, windowsHide: true });
    if (padDecode.status !== 0 || padDecode.stdout.length !== workSize * targetH * 4) {
      throw new Error('ffmpeg square pad decode başarısız.');
    }
    decode.stdout = padDecode.stdout;
    width = workSize;
    height = targetH;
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
  const bgSpread = Math.max(bgR, bgG, bgB) - Math.min(bgR, bgG, bgB);
  const isLightNeutralBg = bgR > 215 && bgG > 215 && bgB > 215 && bgSpread <= 26;

  const hardTol = Number(options.hardTol) || (isMagentaBg || isGreenBg ? 74 : (isLightNeutralBg ? 54 : 52));
  const softTol = Number(options.softTol) || (isMagentaBg || isGreenBg ? 118 : (isLightNeutralBg ? 86 : 82));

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
  const concreteDesc = String(req.visual_prompt || '').trim();
  const subjectClean = String(req.visual_subject || '').replace(/[_-]+/g, ' ').trim();
  const phrase = String(req.trigger_phrase || '').trim();
  const goal = String(req.visual_goal || '').trim();
  const spoken = String(req.spoken_line || '').trim();

  return [
    `Create ONE single isolated flat editorial cartoon vector sticker illustration depicting: "${concreteDesc || subjectClean || phrase}".`,
    !concreteDesc && phrase ? `Exact story moment: "${phrase}".` : '',
    !concreteDesc && goal ? `Visual scene intent: ${goal}.` : '',
    !concreteDesc && spoken ? `Narration context: "${spoken}".` : '',
    `ART STYLE: Crisp, unmistakable Kurzgesagt / modern infographic flat cartoon vector illustration.`,
    `Bold clean dark ink outlines (#1E293B), smooth flat cel-shading with subtle highlights, vivid harmonious palette accented with ${accent}, ${secondary}, warm amber (#F59E0B), and crisp white highlights.`,
    `COMPOSITION: One iconic centered object filling ~74% of the square frame with clean margin on all 4 sides.`,
    `CRITICAL BACKGROUND RULE: Placed on a 100% FLAT PURE SOLID UNIFORM HOT MAGENTA CHROMA-KEY BACKGROUND (#FF00FF) — completely uniform #FF00FF everywhere outside the sticker.`,
    `STRICTLY FORBIDDEN: ZERO text, ZERO letters, ZERO numbers, ZERO words, ZERO watermarks, ZERO borders, ZERO rectangular frames, ZERO background gradients, ZERO ground shadow on the magenta background.`
  ].filter(Boolean).join(' ');
}

function buildPollinationsStickerPrompt(req, storyboard) {
  const theme = (storyboard && storyboard.visual_theme) || {};
  const accent = theme.accent_color || '#10B981';
  const secondary = theme.secondary_color || '#38BDF8';
  const concreteDesc = String(req.visual_prompt || '').trim();
  const subjectClean = String(req.visual_subject || '').replace(/[_-]+/g, ' ').trim();
  const phrase = String(req.trigger_phrase || '').trim();
  const goal = String(req.visual_goal || '').trim();

  return [
    `Single isolated physical object die-cut vinyl sticker illustration of ${concreteDesc || subjectClean || phrase}.`,
    !concreteDesc && goal ? `Scene object: ${goal}.` : '',
    `Vibrant flat editorial Kurzgesagt vector art style, clean crisp solid silhouette, bold dark navy ink outlines, rich warm cel-shading accented with ${accent} and ${secondary}.`,
    `Centered cleanly in the upper 78% of the canvas with wide empty pure solid flat #FFFFFF white background on all four sides.`,
    `Zero text, zero letters, zero numbers, zero square paper card, zero rectangular border, zero frame, zero grey backdrop, zero vignette, zero cast shadow, pure flat #FFFFFF white background.`
  ].filter(Boolean).join(' ');
}

const MULTI_BEAT_PROP_SCHEMA = {
  type: 'object',
  properties: {
    blocks: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          block_index: { type: 'number' },
          cues: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                visual_subject: { type: 'string' },
                visual_prompt: { type: 'string' },
                trigger_phrase: { type: 'string' },
                callout_text: { type: 'string' },
                relation_label: { type: 'string' }
              },
              required: ['visual_subject', 'visual_prompt', 'trigger_phrase']
            }
          }
        },
        required: ['block_index', 'cues']
      }
    }
  },
  required: ['blocks']
};

function cleanTwoWordLabel(raw) {
  const words = String(raw || '')
    .replace(/[^a-zA-Z0-9çğıöşüÇĞİÖŞÜ\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean)
    .slice(0, 2);
  const dangling = new Set(['&', 'and', 'of', 'to', 'in', 'for', 'the', 'a', 'an', 'with', 'at', 'by', 'on', 'from', 've', 'ile']);
  while (words.length > 1 && dangling.has(words[words.length - 1].toLowerCase())) {
    words.pop();
  }
  return words.join(' ').trim().toUpperCase().slice(0, 18);
}

/**
 * Ensures every block >= 3.8s has at least 2 distinct cues (or 3 cues on blocks >= 5.6s)
 * so the viewer sees a fresh visual element entering every ~1.8-2.3 seconds (zero static screens!).
 */
function ensureMultiElementStoryboardCues(storyboard) {
  const blocks = Array.isArray(storyboard && storyboard.blocks) ? storyboard.blocks : [];
  const actions = ['tap_ripple', 'swoosh_enter', 'unlock_pop', 'drop_splash', 'compare_tilt', 'write_stroke'];
  for (let bi = 0; bi < blocks.length; bi++) {
    const blk = blocks[bi];
    if (!blk) continue;
    const dur = Math.max(1.5, Number(blk.duration_sec) || (Number(blk.end_sec || 0) - Number(blk.start_sec || 0)) || 5.0);
    const desiredCount = bi === 0 ? 2 : (dur >= 5.6 ? 3 : (dur >= 3.6 ? 2 : 1));
    const existing = Array.isArray(blk.instant_visuals) ? blk.instant_visuals.filter(Boolean) : [];
    if (existing.length >= desiredCount) continue;

    const spoken = String((blk.text_layers && blk.text_layers.spoken_line) || blk.narration_excerpt || '').trim();
    const words = spoken.split(/\s+/).filter(Boolean);
    const rebuilt = [];
    for (let k = 0; k < desiredCount; k++) {
      const startW = Math.floor((words.length * k) / desiredCount);
      const endW = k === desiredCount - 1 ? words.length : Math.max(startW + 2, Math.floor((words.length * (k + 1)) / desiredCount));
      const clause = words.slice(startW, endW).join(' ').trim() || spoken;
      const baseCue = existing[k] ? Object.assign({}, existing[k]) : null;
      const slugBase = clause
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, ' ')
        .split(/\s+/)
        .filter((w) => w.length >= 4 && !['that', 'this', 'with', 'from', 'they', 'them', 'were', 'have', 'into', 'never', 'actually', 'their', 'about', 'what', 'when', 'just'].includes(w))
        .slice(0, 3)
        .join('_') || `scene_${bi + 1}_prop_${k + 1}`;
      const enterRatio = Number((k / desiredCount).toFixed(2));
      const exitRatio = k === desiredCount - 1 ? 1.0 : Number(((k + 1) / desiredCount).toFixed(2));
      rebuilt.push({
        trigger_phrase: (baseCue && baseCue.trigger_phrase) || clause.slice(0, 56),
        visual_type: 'svg_metaphor',
        visual_subject: (baseCue && baseCue.visual_subject) || slugBase,
        visual_prompt: (baseCue && baseCue.visual_prompt) || `iconic physical object illustrating "${clause}"`,
        sticker_data_uri: (baseCue && baseCue.sticker_data_uri) || undefined,
        data: null,
        container_style: k % 2 === 0 ? 'free_floating' : 'subtle_halo',
        action: (baseCue && baseCue.action) || actions[(bi * 3 + k) % actions.length],
        position: bi === 0 ? 'center_hero' : (k === 0 ? 'upper_left' : (k === 1 ? 'upper_right' : 'lower_center')),
        callout_text: cleanTwoWordLabel((baseCue && baseCue.callout_text) || ''),
        persist_on_stage: true,
        dock_on_context: bi > 0 && k === 0,
        dock_anchor_index: bi > 0 && k === 1 ? 0 : undefined,
        connects_from: k > 0 ? (rebuilt[k - 1] && rebuilt[k - 1].visual_subject) || '' : '',
        relation_label: cleanTwoWordLabel((baseCue && baseCue.relation_label) || ''),
        enter_ratio: enterRatio,
        exit_ratio: exitRatio
      });
    }
    blk.instant_visuals = rebuilt;
    if (bi > 0 && rebuilt.length >= 2) blk.multi_node_stage = true;
  }
}

/**
 * Uses Gemini (1 fast JSON call) to plan 10-13 ultra-concrete physical sticker props across all blocks
 * (2 props for opening hook, 2-3 progressive connected props for every body/closing scene).
 */
async function planMultiElementVisualBeats(storyboard, opts) {
  const options = opts && typeof opts === 'object' ? opts : {};
  const apiKey = String(options.apiKey || '').trim();
  const askJson = typeof options.askJson === 'function' ? options.askJson : null;
  const blocks = Array.isArray(storyboard && storyboard.blocks) ? storyboard.blocks : [];
  if (!blocks.length) return false;

  // Always guarantee multi-element structure locally first
  ensureMultiElementStoryboardCues(storyboard);

  if (!apiKey || !askJson || options.skipPropPlanner === true) {
    return false;
  }

  const blockBriefs = blocks.map((blk, bi) => {
    const dur = Math.max(1.5, Number(blk.duration_sec) || (Number(blk.end_sec || 0) - Number(blk.start_sec || 0)) || 5.0);
    const targetCues = bi === 0 ? 2 : (dur >= 5.6 ? 3 : 2);
    const spoken = String((blk.text_layers && blk.text_layers.spoken_line) || blk.narration_excerpt || '').trim();
    return `Block ${bi} (${dur.toFixed(1)}s, MUST output exactly ${targetCues} distinct visual props): "${spoken}"`;
  }).join('\n');

  const lang = String(storyboard.lang || 'en').toLowerCase() === 'tr' ? 'Turkish' : 'English';
  const prompt = [
    `You are a Viral Short-Form Visual Prop Director designing high-retention explainer animations (like Kurzgesagt / Vox / Johnny Harris).`,
    `TOPIC: "${String(storyboard.topic || '').trim()}"`,
    `LABEL LANGUAGE: ${lang}`,
    ``,
    `GOAL: Keep viewers glued to the screen by introducing a NEW, unmistakable, concrete physical object every ~1.8 to 2.2 seconds!`,
    `For every block below, design the exact requested number of COMPLETELY DIFFERENT, CONCRETE physical objects that build a visual story together (1 -> 2 -> 3):`,
    blockBriefs,
    ``,
    `STRICT PROP DESIGN RULES:`,
    `1. EVERY visual_prompt MUST describe ONE unmistakable real-world physical object or clean iconic scene in vivid English (12-24 words) so an image generator draws it cleanly on a pure white sticker background — NEVER abstract concepts like "archaeological fact" or "1876 view"!`,
    `   GOOD examples:`,
    `   - "a battle-worn Viking round iron helmet with riveted metal nasal guard, side 3/4 view, metallic sheen"`,
    `   - "an archaeologist wooden brush and steel trowel uncovering ancient iron artifacts in dark soil"`,
    `   - "a gleaming medieval steel sword glancing harmlessly off a smooth curved iron helmet dome with sparks"`,
    `   - "a dramatic red velvet 1876 opera theater curtain parting under a golden spotlight revealing a horned stage helmet"`,
    `2. ZERO REPEATED OBJECTS across the entire video! Every single prop across all blocks must be visually distinct.`,
    `3. trigger_phrase MUST be an exact 2-6 word phrase copied straight from that block's spoken sentence in chronological order.`,
    `4. callout_text: 1-2 crisp uppercase words in ${lang} (e.g. "IRON HELMET", "ZERO HORNS", "1876 OPERA"). NEVER end with "&", "to", "of", "the". Leave empty "" on Block 0.`,
    `5. relation_label: 1-2 crisp words explaining the causal link from the previous prop in the same block (e.g. "PROVED", "DEFLECTED", "INSPIRED"). Leave empty "" on cue 0 of each block.`,
    ``,
    `Return strict JSON matching the schema.`
  ].join('\n');

  try {
    const plan = await askJson(apiKey, prompt, MULTI_BEAT_PROP_SCHEMA);
    const plannedBlocks = plan && Array.isArray(plan.blocks) ? plan.blocks : [];
    const actions = ['drop_splash', 'swoosh_enter', 'unlock_pop', 'tap_ripple', 'compare_tilt', 'write_stroke'];
    let applied = 0;

    for (const pb of plannedBlocks) {
      const bi = Number(pb && (pb.block_index != null ? pb.block_index : pb.index));
      if (!Number.isInteger(bi) || bi < 0 || bi >= blocks.length) continue;
      const rawCues = Array.isArray(pb.cues) ? pb.cues.filter((c) => c && c.visual_prompt && String(c.visual_prompt).trim().length >= 8) : [];
      if (rawCues.length < 2) continue;

      const blk = blocks[bi];
      const maxForBlock = bi === 0 ? 2 : 3;
      const picked = rawCues.slice(0, maxForBlock);
      const nextCues = picked.map((c, ci) => {
        const slug = String(c.visual_subject || `prop_${bi}_${ci}`)
          .toLowerCase()
          .replace(/[^a-z0-9_]+/g, '_')
          .replace(/^_+|_+$/g, '')
          .slice(0, 42) || `prop_${bi}_${ci}`;
        const prevSlug = ci > 0
          ? String(picked[ci - 1].visual_subject || `prop_${bi}_${ci - 1}`).toLowerCase().replace(/[^a-z0-9_]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 42)
          : '';
        return {
          trigger_phrase: String(c.trigger_phrase || '').trim().slice(0, 64),
          visual_type: 'svg_metaphor',
          visual_subject: slug,
          visual_prompt: String(c.visual_prompt || '').replace(/\s+/g, ' ').trim().slice(0, 220),
          data: null,
          container_style: ci % 2 === 0 ? 'free_floating' : 'subtle_halo',
          action: actions[(bi * 3 + ci) % actions.length],
          position: bi === 0 ? 'center_hero' : (ci === 0 ? 'upper_left' : (ci === 1 ? 'upper_right' : 'lower_center')),
          callout_text: cleanTwoWordLabel(c.callout_text || ''),
          persist_on_stage: true,
          dock_on_context: bi > 0 && ci === 0,
          dock_anchor_index: bi > 0 && ci === 1 ? 0 : undefined,
          connects_from: prevSlug,
          relation_label: ci > 0 ? cleanTwoWordLabel(c.relation_label || '') : '',
          enter_ratio: Number((ci / picked.length).toFixed(2)),
          exit_ratio: ci === picked.length - 1 ? 1.0 : Number(((ci + 1) / picked.length).toFixed(2))
        };
      });
      blk.instant_visuals = nextCues;
      if (bi > 0 && nextCues.length >= 2) blk.multi_node_stage = true;
      applied++;
    }
    if (applied > 0) {
      console.log(`[ai-sticker] Çok-ögeli prop planı oluşturuldu (${applied}/${blocks.length} sahne -> 2-3 bağlantılı öge/sahne)`);
      return true;
    }
  } catch (err) {
    console.warn(`[ai-sticker] Prop planlayıcı yerel bölücüye düştü: ${String(err && err.message || err).slice(0, 120)}`);
  }
  return false;
}

function sleepMs(ms) {
  return new Promise((resolve) => setTimeout(resolve, Math.max(0, Number(ms) || 0)));
}

function computePollinationsRetryWaitMs(status, bodyText, retryAfterHeader, attempt) {
  const text = String(bodyText || '');
  const isRateLimited = status === 402 || status === 429 || /FREE_LIMIT|free limit|rate limit/i.test(text);
  const isBusy = status === 500 || status === 502 || status === 503 || status === 504;
  if (!isRateLimited && !isBusy) return null;
  let waitSec = isRateLimited ? (attempt === 0 ? 46 : 52) : (attempt === 0 ? 12 : 22);
  const hdrNum = Number(retryAfterHeader);
  if (Number.isFinite(hdrNum) && hdrNum > 0) waitSec = Math.max(waitSec, hdrNum);
  const m = text.match(/retry after\s+(\d+)\s*s/i);
  if (m && Number(m[1]) > 0) waitSec = Math.max(waitSec, Number(m[1]));
  return Math.min(waitSec, 65) * 1000;
}

async function fetchPollinationsStickerImage(prompt, opts) {
  const options = opts && typeof opts === 'object' ? opts : {};
  const fetchImpl = options.fetchImpl || fetch;
  const sleep = typeof options.sleepFn === 'function' ? options.sleepFn : sleepMs;
  const maxAttempts = Math.max(1, Math.min(8, Number(options.maxRetries) || 6));
  const baseSeed = Number.isFinite(Number(options.seed)) ? Math.abs(Math.floor(Number(options.seed))) : Math.floor(Math.random() * 999999);
  const encoded = encodeURIComponent(String(prompt || '').slice(0, 880));
  const provider = String(process.env.IMAGE_PROVIDER || 'classic').trim().toLowerCase();
  const pollKey = String(options.pollinationsKey || process.env.POLLINATIONS_API_KEY || '').trim();
  const headers = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0.0.0 Safari/537.36' };
  const label = options.logLabel || 'sticker';
  let lastErr = 'Pollinations görsel üretemedi.';

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const seed = baseSeed + attempt * 1307;
    let url;
    if (provider === 'enter' && pollKey) {
      url = `https://gen.pollinations.ai/image/${encoded}?model=flux&width=768&height=768&seed=${seed}`;
      headers.Authorization = `Bearer ${pollKey}`;
    } else {
      url = `https://image.pollinations.ai/prompt/${encoded}?model=flux&width=768&height=768&seed=${seed}`;
    }
    try {
      const res = await fetchImpl(url, {
        method: 'GET',
        headers,
        signal: AbortSignal.timeout(options.timeoutMs || 120000)
      });
      if (!res.ok) {
        const errBody = await (typeof res.text === 'function' ? res.text().catch(() => '') : Promise.resolve(''));
        const retryHdr = res.headers && typeof res.headers.get === 'function' ? res.headers.get('retry-after') : '';
        lastErr = `Pollinations HTTP ${res.status}${errBody ? `: ${errBody.slice(0, 90)}` : ''}`;
        const waitMs = computePollinationsRetryWaitMs(res.status, errBody, retryHdr, attempt);
        if (waitMs != null && attempt < maxAttempts - 1) {
          console.log(`[ai-sticker] ${label} Pollinations limit/meşgul (HTTP ${res.status}) — ${Math.round(waitMs / 1000)} sn bekleniyor (deneme ${attempt + 1}/${maxAttempts})...`);
          await sleep(waitMs);
          continue;
        }
        throw new Error(lastErr);
      }
      const ab = await res.arrayBuffer();
      const bytes = Buffer.from(ab);
      if (bytes.length < 2048) {
        lastErr = 'Pollinations boş görsel döndü';
        if (attempt < maxAttempts - 1) {
          await sleep(12000);
          continue;
        }
        throw new Error(lastErr);
      }
      return { bytes, model: 'pollinations-flux', cropBottomPx: 64 };
    } catch (err) {
      lastErr = String(err && err.message || err).slice(0, 140);
      if (attempt < maxAttempts - 1 && /timeout|aborted|network|ECONNRESET|fetch failed/i.test(lastErr)) {
        console.log(`[ai-sticker] ${label} bağlantı gecikmesi — 15 sn sonra tekrar deneniyor (${attempt + 1}/${maxAttempts})...`);
        await sleep(15000);
        continue;
      }
      if (attempt >= maxAttempts - 1) throw new Error(lastErr);
    }
  }
  throw new Error(lastErr);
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
  const pollPrompt = String(options.pollinationsPrompt || prompt);
  const attempts = [];
  if (preferredProvider === 'pollinations' && options.allowPollinations !== false) {
    attempts.push({ id: 'pollinations', fn: () => fetchPollinationsStickerImage(pollPrompt, options) });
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
    attempts.push({ id: 'pollinations', fn: () => fetchPollinationsStickerImage(pollPrompt, options) });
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

  // Her sahneyi yüksek tutma (retention) için 2-3 somut bağlantılı görsel ögeye genişlet!
  if (options.expandMultiElement !== false) {
    await planMultiElementVisualBeats(storyboard, {
      apiKey,
      askJson: options.askJson,
      skipPropPlanner: options.skipPropPlanner === true
    });
  }

  // Collect up to 13 distinct visual requests across blocks (2 on opening hook, 2-3 per body/closing block)
  const blocks = storyboard.blocks;
  const requests = [];
  const limit = Math.max(4, Math.min(15, Number(options.maxItems) || 13));
  for (let bi = 0; bi < blocks.length; bi++) {
    const blk = blocks[bi];
    if (!blk) continue;
    const spoken = String((blk.text_layers && blk.text_layers.spoken_line) || blk.narration_excerpt || '').trim();
    const goal = String(blk.visual_goal || '').trim();
    const cues = Array.isArray(blk.instant_visuals) ? blk.instant_visuals : [];
    const perBlock = bi === 0 ? 2 : 3;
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
        visual_prompt: String(cue.visual_prompt || '').trim(),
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

  // Kalite-öncelikli sabırlı üretim:
  // Hız değil %100 görsel kalite öncelikli! Sıralı + nazik hız sınırlama beklemesiyle
  // 8/8 tüm ögelerin (yalnızca 1. sahnenin değil!) stüdyo kalitesinde üretilmesini garantiler.
  const sleep = typeof options.sleepFn === 'function' ? options.sleepFn : sleepMs;
  const patientMode = options.patientMode !== false;
  const stickyProvider = { value: null };
  let generated = 0;
  let usedModel = '';

  const processOneRequest = async (idx) => {
    const req = requests[idx];
    const prompt = buildStickerPrompt(req, storyboard);
    const pollPrompt = buildPollinationsStickerPrompt(req, storyboard);
    const label = `[${idx + 1}/${requests.length} ${req.cue_key}]`;

    // Rate-limit dostu nazik bekleme (Pollinations ücretsiz katmanda art arda 429'a çarpmamak için)
    if (idx > 0 && patientMode && !customImageFetcher) {
      const gapMs = stickyProvider.value === 'pollinations'
        ? (Number.isFinite(Number(options.pollinationsGapMs)) ? Number(options.pollinationsGapMs) : 16000)
        : (Number.isFinite(Number(options.geminiGapMs)) ? Number(options.geminiGapMs) : 1500);
      if (gapMs > 0) {
        console.log(`[ai-sticker] ${label} kalite beklemesi (${Math.round(gapMs / 1000)} sn)...`);
        await sleep(gapMs);
      }
    }

    const qualityAttempts = customImageFetcher ? 1 : (patientMode ? 2 : 1);
    for (let qa = 0; qa < qualityAttempts; qa++) {
      try {
        const fetched = customImageFetcher
          ? await customImageFetcher(prompt, req)
          : await fetchGeminiStickerImage(prompt, {
            apiKey,
            pollinationsPrompt: pollPrompt,
            fetchImpl: options.fetchImpl,
            sleepFn: sleep,
            maxRetries: patientMode ? 6 : 2,
            timeoutMs: options.timeoutMs || 120000,
            allowPollinations: options.allowPollinations !== false,
            enableImagen: options.enableImagen !== false,
            stickyProvider,
            logLabel: label,
            seed: (idx + 1) * 7919 + qa * 3571
          });
        const rawBytes = Buffer.isBuffer(fetched) ? fetched : (fetched && fetched.bytes);
        if (!rawBytes || rawBytes.length < 1024) continue;
        if (fetched && fetched.model) usedModel = fetched.model;
        const cropBottomPx = Number(fetched && fetched.cropBottomPx) || 0;

        const cutout = removeBackgroundToTransparentPng(rawBytes, {
          ffmpegPath: options.ffmpegPath,
          workSize: options.workSize || WORK_SIZE,
          cropBottomPx
        });

        // Kalite kapısı: tamamen boş/düz veya aşırı kırpılmış görseli reddedip taze seed ile yeniden çizdir!
        const isGoodCutout = cutout.width >= 96 && cutout.height >= 96 && cutout.transparentRatio <= 0.95;
        if (!isGoodCutout && qa < qualityAttempts - 1) {
          console.log(`[ai-sticker] ${label} kesim kalitesi düşük (${cutout.width}x${cutout.height}, tr=${cutout.transparentRatio}) — taze seed ile tekrar üretiliyor...`);
          continue;
        }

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
          console.log(`[ai-sticker] ${label} HAZIR (${usedModel || 'custom'}, ${cutout.width}x${cutout.height}, ${(cutout.png.length / 1024).toFixed(0)} KB)`);
        }
        return;
      } catch (err) {
        console.warn(`[ai-sticker] ${label} deneme ${qa + 1} atlandı: ${String(err && err.message || err).slice(0, 140)}`);
      }
    }
  };

  // Sabırlı sıralı döngü (rate limit 429 fırtınasını %100 engeller; her sahneyi tek tek özenle tamamlar)
  for (let idx = 0; idx < requests.length; idx++) {
    await processOneRequest(idx);
  }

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
  buildPollinationsStickerPrompt,
  cleanTwoWordLabel,
  ensureMultiElementStoryboardCues,
  planMultiElementVisualBeats,
  computePollinationsRetryWaitMs,
  fetchPollinationsStickerImage,
  fetchGeminiStickerImage,
  generateStickersForStoryboard
};
