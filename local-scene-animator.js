/**
 * Ücretsiz ve sınırsız Yerel Animasyonlu Sahne Motoru.
 * Hiçbir ücretli veya kotalı harici video API'sine bağlanmaz;
 * tamamen yerel ortamda saf Node (RGBA PNG katman üretimi) + FFmpeg çoklu katman
 * birleştirme (paralaks, ışık taraması, odak çerçevesi, karşıtlık kayması,
 * ilerleme çubuğu ve organik süzülme) ile sahne içi gerçek hareket üretir.
 */

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');

const WIDTH = 1080;
const HEIGHT = 1920;
const FPS = 30;

const RENDER_MODES = Object.freeze(['kenburns', 'animated', 'vector_card', 'storyboard_anim', 'remotion', 'remotion_v2']);

const ARCHETYPES = Object.freeze([
  { id: 'punch_reveal', label: 'Dinamik Kanca Açılışı' },
  { id: 'kinetic_parallax', label: 'Paralaks Katman Kayması' },
  { id: 'split_contrast', label: 'Karşıtlık & Katman Geçişi' },
  { id: 'spotlight_focus', label: 'Odak & Işık Taraması' },
  { id: 'timeline_progress', label: 'İlerleme & Akış Şeridi' },
  { id: 'float_layers', label: 'Çok Katmanlı Süzülme' }
]);

const ARCHETYPE_IDS = Object.freeze(ARCHETYPES.map((a) => a.id));
const ARCHETYPE_LABELS = Object.freeze(
  ARCHETYPES.reduce((acc, item) => {
    acc[item.id] = item.label;
    return acc;
  }, {})
);

const CHANNEL_PALETTES = Object.freeze({
  therapy: {
    primary: [16, 185, 129],    // emerald
    secondary: [6, 182, 212],   // cyan
    glow: [167, 243, 208],
    brightBg: true
  },
  chaos: {
    primary: [249, 115, 22],    // orange
    secondary: [251, 191, 36],  // amber
    glow: [254, 215, 170],
    brightBg: true
  },
  epoch: {
    primary: [245, 158, 11],    // antique gold
    secondary: [148, 163, 184], // slate
    glow: [253, 230, 138],
    brightBg: false
  }
});

function normalizeRenderMode(raw) {
  const val = String(raw || '').trim().toLowerCase();
  if (val === 'remotion_v2' || val === 'remotion-v2' || val === 'remotion2' || val === 'instant_visual' || val === 'anlik_gorsel' || val === 'v2') {
    return 'remotion_v2';
  }
  if (val === 'remotion' || val === 'remotion_anim' || val === 'remotion-anim' || val === 'remotion_react' || val === 'remotion_v1') {
    return 'remotion';
  }
  if (val === 'storyboard_anim' || val === 'storyboard-anim' || val === 'storyboard' || val === 'hikaye_animasyon' || val === 'visual_storyboard') {
    return 'storyboard_anim';
  }
  if (val === 'vector_card' || val === 'vector-card' || val === 'vector' || val === 'vektor_kart' || val === 'vektor') {
    return 'vector_card';
  }
  if (val === 'animated' || val === 'local_animated' || val === 'local-animated' || val === 'yerel_animasyon') {
    return 'animated';
  }
  return 'kenburns';
}

function paletteForChannel(channel) {
  const key = String(channel || '').trim().toLowerCase();
  return CHANNEL_PALETTES[key] || CHANNEL_PALETTES.therapy;
}

function hashUint32(text) {
  return crypto.createHash('sha256').update(String(text || '')).digest().readUInt32BE(0) || 0x9e3779b9;
}

function mulberry32(initial) {
  let state = initial >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Metindeki kavram ve sahne sırasına göre en uygun animasyon arketipini seçer;
 * ardışık iki sahnede asla aynı arketipi tekrarlamaz.
 */
function pickSceneArchetype(opts) {
  const options = opts || {};
  const text = String(options.narration || '').toLowerCase();
  const index = Math.max(0, Number(options.sceneIndex) || 0);
  const prev = String(options.prevArchetype || '');
  const seed = String(options.seed || 'LOCAL');
  const rand = mulberry32(hashUint32(`${seed}:anim:${index}:${text.slice(0, 48)}`));

  const preferred = [];
  if (index === 0) {
    preferred.push('punch_reveal', 'spotlight_focus', 'kinetic_parallax');
  }
  if (/\b(myth|fact|actually|opposite|instead|however|but|versus|vs|wrong|false|truth|reality|efsane|gerçek|yerine|oysa|tersi|fark|yanlış)\b/i.test(text)) {
    preferred.push('split_contrast', 'kinetic_parallax');
  }
  if (/\b(first|then|later|century|years?|seconds?|percent|step|until|before|after|18\d\d|19\d\d|20\d\d|yüzyıl|saniye|önce|sonra|yıl|yüzde|adım)\b/i.test(text)) {
    preferred.push('timeline_progress', 'kinetic_parallax');
  }
  if (/\b(tiny|secret|hidden|notice|clue|hole|detail|signal|cue|look|focus|ipucu|sır|gizli|delik|detay|dikkat|küçük|nokta)\b/i.test(text)) {
    preferred.push('spotlight_focus', 'punch_reveal');
  }
  if (/\b(calm|sleep|breath|mind|flow|ocean|forest|drift|music|sakin|uyku|nefes|zihin|doğa|akış|ritim)\b/i.test(text)) {
    preferred.push('float_layers', 'spotlight_focus');
  }

  const dedupedPreferred = preferred.filter((id, pos) => preferred.indexOf(id) === pos && id !== prev);
  if (dedupedPreferred.length && rand() < 0.78) {
    return dedupedPreferred[Math.floor(rand() * dedupedPreferred.length)];
  }
  const fallbackPool = ARCHETYPE_IDS.filter((id) => id !== prev);
  return fallbackPool[Math.floor(rand() * fallbackPool.length)] || ARCHETYPE_IDS[0];
}

function buildAnimationPlan(shots, opts) {
  const options = opts || {};
  const list = Array.isArray(shots) ? shots : [];
  const seed = String(options.seed || 'LOCAL');
  const channel = String(options.channel || 'therapy');
  const total = Math.max(1, list.length);
  const items = [];
  let prev = '';
  for (let i = 0; i < list.length; i++) {
    const shot = list[i] || {};
    const archetype = pickSceneArchetype({
      narration: shot.narration || shot.anchor_words || shot.visual_prompt || '',
      sceneIndex: i,
      totalScenes: total,
      seed,
      prevArchetype: prev
    });
    const rand = mulberry32(hashUint32(`${seed}:dir:${i}:${archetype}`));
    const direction = rand() < 0.5 ? 1 : -1;
    items.push({
      index: i,
      archetype,
      label: ARCHETYPE_LABELS[archetype] || archetype,
      direction,
      channel
    });
    prev = archetype;
  }
  return {
    mode: 'animated',
    seed,
    channel,
    scenes: items,
    summary: items.map((it) => it.label).join(' → ')
  };
}

/* ============================================================
   SAF NODE PNG ÜRETİCİ (HARİCİ KÜTÜPHANESİZ, ANTI-ALIASED RGBA)
   ============================================================ */
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgba) {
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowOff = y * (stride + 1);
    raw[rowOff] = 0; // filter: None
    rgba.copy(raw, rowOff + 1, y * stride, (y + 1) * stride);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const compressed = zlib.deflateSync(raw, { level: 3 });
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', compressed),
    pngChunk('IEND', Buffer.alloc(0))
  ]);
}

function blendPixel(buf, width, height, x, y, r, g, b, a) {
  if (x < 0 || y < 0 || x >= width || y >= height || a <= 0) return;
  const idx = (y * width + x) * 4;
  const srcA = Math.min(1, a / 255);
  const dstA = buf[idx + 3] / 255;
  const outA = srcA + dstA * (1 - srcA);
  if (outA <= 0) return;
  buf[idx] = Math.round((r * srcA + buf[idx] * dstA * (1 - srcA)) / outA);
  buf[idx + 1] = Math.round((g * srcA + buf[idx + 1] * dstA * (1 - srcA)) / outA);
  buf[idx + 2] = Math.round((b * srcA + buf[idx + 2] * dstA * (1 - srcA)) / outA);
  buf[idx + 3] = Math.round(outA * 255);
}

function fillRect(buf, w, h, x0, y0, rw, rh, rgb, alpha) {
  const xs = Math.max(0, Math.floor(x0));
  const ys = Math.max(0, Math.floor(y0));
  const xe = Math.min(w, Math.ceil(x0 + rw));
  const ye = Math.min(h, Math.ceil(y0 + rh));
  for (let y = ys; y < ye; y++) {
    for (let x = xs; x < xe; x++) {
      blendPixel(buf, w, h, x, y, rgb[0], rgb[1], rgb[2], alpha);
    }
  }
}

function fillCircle(buf, w, h, cx, cy, radius, rgb, alpha, softEdge) {
  const xs = Math.max(0, Math.floor(cx - radius - 2));
  const ys = Math.max(0, Math.floor(cy - radius - 2));
  const xe = Math.min(w - 1, Math.ceil(cx + radius + 2));
  const ye = Math.min(h - 1, Math.ceil(cy + radius + 2));
  for (let y = ys; y <= ye; y++) {
    for (let x = xs; x <= xe; x++) {
      const d = Math.hypot(x - cx, y - cy);
      if (d > radius + 1) continue;
      let a = alpha;
      if (softEdge) {
        const t = Math.max(0, 1 - d / Math.max(1, radius));
        a = alpha * t * t;
      } else if (d > radius - 1) {
        a = alpha * Math.max(0, radius + 1 - d) * 0.5;
      }
      blendPixel(buf, w, h, x, y, rgb[0], rgb[1], rgb[2], a);
    }
  }
}

function drawRing(buf, w, h, cx, cy, radius, thickness, rgb, alpha) {
  const outer = radius + thickness * 0.5;
  const inner = Math.max(0, radius - thickness * 0.5);
  const xs = Math.max(0, Math.floor(cx - outer - 2));
  const ys = Math.max(0, Math.floor(cy - outer - 2));
  const xe = Math.min(w - 1, Math.ceil(cx + outer + 2));
  const ye = Math.min(h - 1, Math.ceil(cy + outer + 2));
  for (let y = ys; y <= ye; y++) {
    for (let x = xs; x <= xe; x++) {
      const d = Math.hypot(x - cx, y - cy);
      if (d < inner - 1 || d > outer + 1) continue;
      let factor = 1;
      if (d < inner) factor = Math.max(0, 1 - (inner - d));
      else if (d > outer) factor = Math.max(0, 1 - (d - outer));
      blendPixel(buf, w, h, x, y, rgb[0], rgb[1], rgb[2], alpha * factor);
    }
  }
}

/**
 * Hareketli ışık taraması / parıltı (glint) PNG katmanı üretir (260x1920).
 */
function buildLightSweepPng(palette) {
  const w = 320;
  const h = 1920;
  const buf = Buffer.alloc(w * h * 4);
  const glow = palette.glow;
  for (let y = 0; y < h; y++) {
    const center = (w * 0.5) + ((y / h) - 0.5) * 120;
    for (let x = 0; x < w; x++) {
      const dist = Math.abs(x - center);
      if (dist > 110) continue;
      const t = 1 - dist / 110;
      const alpha = Math.round(t * t * 72);
      blendPixel(buf, w, h, x, y, glow[0], glow[1], glow[2], alpha);
    }
  }
  return encodePng(w, h, buf);
}

/**
 * Yumuşak odak ışığı / bokeh halkası PNG katmanı üretir (520x520).
 */
function buildSpotlightOrbPng(palette) {
  const size = 520;
  const buf = Buffer.alloc(size * size * 4);
  const c = size / 2;
  fillCircle(buf, size, size, c, c, 245, palette.glow, 68, true);
  drawRing(buf, size, size, c, c, 155, 4, palette.primary, 130);
  drawRing(buf, size, size, c, c, 195, 2, palette.secondary, 95);
  return encodePng(size, size, buf);
}

/**
 * Sahneye özel üst adım göstergesi ve modern köşe odak çerçevesi PNG katmanı (1080x1920).
 * Altyazı alanına (y=1100..1270) ve alt sosyal medya ikonlarına asla girmez.
 */
function buildHudOverlayPng(palette, archetype, sceneIndex, totalScenes) {
  const w = WIDTH;
  const h = HEIGHT;
  const buf = Buffer.alloc(w * h * 4);
  const p = palette.primary;
  const s = palette.secondary;

  // Üst güvenli alanda sahne adım noktaları (y = 186)
  const count = Math.max(1, Math.min(18, Number(totalScenes) || 5));
  const dotR = 7;
  const gap = Math.min(34, Math.floor(620 / Math.max(1, count)));
  const totalW = (count - 1) * gap;
  const startX = Math.round((w - totalW) / 2);
  const dotY = 184;
  // İnce şeffaf kapsül arka plan
  fillRect(buf, w, h, startX - 30, dotY - 18, totalW + 60, 36, [12, 18, 32], 115);
  for (let i = 0; i < count; i++) {
    const cx = startX + i * gap;
    if (i < sceneIndex) {
      fillCircle(buf, w, h, cx, dotY, dotR - 1, s, 210, false);
    } else if (i === sceneIndex) {
      fillCircle(buf, w, h, cx, dotY, dotR + 5, p, 95, true);
      fillCircle(buf, w, h, cx, dotY, dotR + 1, p, 245, false);
    } else {
      fillCircle(buf, w, h, cx, dotY, dotR - 2, [226, 232, 240], 105, false);
    }
  }

  // Arketipe göre zarif odak köşeleri veya çerçeve vurguları
  const bx0 = 76;
  const by0 = 248;
  const bx1 = w - 76;
  const by1 = 1528;
  const arm = archetype === 'spotlight_focus' ? 68 : 48;
  const thick = 5;
  const cAlpha = archetype === 'spotlight_focus' ? 215 : 155;

  // 4 köşe odak çizgisi
  fillRect(buf, w, h, bx0, by0, arm, thick, p, cAlpha);
  fillRect(buf, w, h, bx0, by0, thick, arm, p, cAlpha);
  fillRect(buf, w, h, bx1 - arm, by0, arm, thick, s, cAlpha);
  fillRect(buf, w, h, bx1 - thick, by0, thick, arm, s, cAlpha);
  fillRect(buf, w, h, bx0, by1 - thick, arm, thick, s, cAlpha);
  fillRect(buf, w, h, bx0, by1 - arm, thick, arm, s, cAlpha);
  fillRect(buf, w, h, bx1 - arm, by1 - thick, arm, thick, p, cAlpha);
  fillRect(buf, w, h, bx1 - thick, by1 - arm, thick, arm, p, cAlpha);

  if (archetype === 'split_contrast') {
    // İnce karşıtlık vurgu çizgisi üst-alt çerçeve
    fillRect(buf, w, h, 140, by0 + 1, w - 280, 2, s, 120);
    fillRect(buf, w, h, 140, by1 - 3, w - 280, 2, p, 120);
  }

  return encodePng(w, h, buf);
}

/**
 * İlerleme çubuğu şeridi PNG (1080x10).
 */
function buildProgressStripPng(palette) {
  const w = WIDTH;
  const h = 10;
  const buf = Buffer.alloc(w * h * 4);
  for (let x = 0; x < w; x++) {
    const t = x / Math.max(1, w - 1);
    const r = Math.round(palette.primary[0] * (1 - t) + palette.secondary[0] * t);
    const g = Math.round(palette.primary[1] * (1 - t) + palette.secondary[1] * t);
    const b = Math.round(palette.primary[2] * (1 - t) + palette.secondary[2] * t);
    for (let y = 0; y < h; y++) {
      blendPixel(buf, w, h, x, y, r, g, b, 235);
    }
  }
  return encodePng(w, h, buf);
}

/**
 * Tek bir sahne için çok katmanlı FFmpeg animasyon argümanları oluşturur.
 * Dönen argümanlar kesin 1080x1920, 30fps, yuv420p, -an, exact duration mp4 üretir.
 */
function buildAnimatedSceneArgs(opts) {
  const image = opts.image;
  const dest = opts.dest;
  const duration = Math.max(0.4, Number(opts.duration) || 2.5);
  const durStr = duration.toFixed(3);
  const frames = Math.max(12, Math.round(duration * FPS));
  const archetype = ARCHETYPE_LABELS[opts.archetype] ? opts.archetype : 'kinetic_parallax';
  const dir = Number(opts.direction) < 0 ? -1 : 1;
  const hudPng = opts.hudPng;
  const sweepPng = opts.sweepPng;
  const orbPng = opts.orbPng;
  const barPng = opts.barPng;

  const p = `min(1\\,on/${frames})`;
  const tNorm = `min(1\\,t/${durStr})`;
  const easeOut = `(1-exp(-4.2*t))`;

  // Katman 1 (Arka Plan): yumuşak blur + ters yönlü yavaş paralaks
  const bgScaleW = 1320;
  const bgScaleH = 2346;
  const bgX = dir > 0
    ? `(iw-iw/zoom)*${p}`
    : `(iw-iw/zoom)*(1-${p})`;
  const bgFilter =
    `[0:v]scale=${bgScaleW}:${bgScaleH}:force_original_aspect_ratio=increase,crop=${bgScaleW}:${bgScaleH},` +
    `gblur=sigma=18,eq=brightness=0.03:saturation=1.08,` +
    `zoompan=fps=${FPS}:d=1:s=${WIDTH}x${HEIGHT}:z='1.12+0.08*${p}':x='${bgX}':y='(ih-ih/zoom)/2',format=rgba[bg]`;

  // Katman 2 (Ön Plan Ana Görsel): arketipe göre gerçek katman hareketi + iç kamera hareketi
  let fgW = 940;
  let fgH = 1280;
  let fgMotion = `z='1.04+0.14*${p}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)'`;
  let fgOverlayX = '(W-w)/2';
  let fgOverlayY = '252';

  if (archetype === 'kinetic_parallax') {
    fgW = 940;
    fgH = 1260;
    const panExpr = dir > 0 ? `(iw-iw/zoom)*(1-${p})` : `(iw-iw/zoom)*${p}`;
    fgMotion = `z='1.18':x='${panExpr}':y='(ih-ih/zoom)/2'`;
    fgOverlayX = dir > 0
      ? `(W-w)/2-28+56*${tNorm}`
      : `(W-w)/2+28-56*${tNorm}`;
    fgOverlayY = `256+10*sin(t*1.6)`;
  } else if (archetype === 'split_contrast') {
    fgW = 948;
    fgH = 1264;
    fgMotion = `z='1.08+0.10*${p}':x='(iw-iw/zoom)*${dir > 0 ? p : `(1-${p})`}':y='(ih-ih/zoom)/2'`;
    fgOverlayX = dir > 0
      ? `(W-w)/2-180*(1-${easeOut})`
      : `(W-w)/2+180*(1-${easeOut})`;
    fgOverlayY = '256';
  } else if (archetype === 'spotlight_focus') {
    fgW = 956;
    fgH = 1272;
    fgMotion = `z='1.02+0.16*${p}':x='iw/2-(iw/zoom/2)+34*sin(${p}*3.1415)':y='ih/2-(ih/zoom/2)'`;
    fgOverlayX = '(W-w)/2';
    fgOverlayY = `252+8*sin(t*2.1)`;
  } else if (archetype === 'punch_reveal') {
    fgW = 952;
    fgH = 1268;
    fgMotion = `z='1.22-0.16*${p}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)'`;
    fgOverlayX = '(W-w)/2';
    fgOverlayY = `252+140*(1-${easeOut})`;
  } else if (archetype === 'timeline_progress') {
    fgW = 944;
    fgH = 1264;
    fgMotion = `z='1.16':x='(iw-iw/zoom)*${p}':y='(ih-ih/zoom)*(0.35+0.30*${p})'`;
    fgOverlayX = `(W-w)/2-24+48*${tNorm}`;
    fgOverlayY = '254';
  } else {
    // float_layers
    fgW = 936;
    fgH = 1256;
    fgMotion = `z='1.12-0.08*${p}':x='(iw-iw/zoom)*(0.25+0.50*${p})':y='(ih-ih/zoom)/2'`;
    fgOverlayX = `(W-w)/2+18*cos(t*1.5)`;
    fgOverlayY = `258+16*sin(t*1.9)`;
  }

  const fgSrcW = Math.round(fgW * 1.28);
  const fgSrcH = Math.round(fgH * 1.28);
  const fgFilter =
    `[0:v]scale=${fgSrcW}:${fgSrcH}:force_original_aspect_ratio=increase,crop=${fgSrcW}:${fgSrcH},` +
    `zoompan=fps=${FPS}:d=1:s=${fgW}x${fgH}:${fgMotion},` +
    `pad=w=${fgW + 12}:h=${fgH + 12}:x=6:y=6:color=white@0.22,format=rgba[fg]`;

  // Katman 3: Hareketli vurgu ışığı (sweep veya orb)
  let accentStep;
  if (archetype === 'spotlight_focus' || archetype === 'float_layers') {
    const orbX = dir > 0
      ? `W*0.5-w/2+240*cos(t*1.35)`
      : `W*0.5-w/2-240*cos(t*1.35)`;
    const orbY = `720-h/2+190*sin(t*1.15)`;
    accentStep = `[2:v]format=rgba[acc];[comp1][acc]overlay=x='${orbX}':y='${orbY}':shortest=1[comp2]`;
  } else {
    const sweepX = dir > 0
      ? `-w+(W+w)*min(1\\,t/${Math.min(1.6, duration).toFixed(3)})`
      : `W-(W+w)*min(1\\,t/${Math.min(1.6, duration).toFixed(3)})`;
    accentStep = `[2:v]format=rgba[acc];[comp1][acc]overlay=x='${sweepX}':y='0':shortest=1[comp2]`;
  }

  // Katman 4: Sahne HUD odak çerçevesi + adım noktaları (y=184)
  const hudStep = `[1:v]format=rgba[hud];[comp2][hud]overlay=0:0:shortest=1[comp3]`;

  // Katman 5: Hareketli ilerleme çubuğu (sahne ilerledikçe 0% -> 100% dolar, y=214 güvenli üst çizgi)
  const barStep =
    `[3:v]format=rgba[bar];` +
    `[comp3][bar]overlay=x='-w+W*${tNorm}':y='214':shortest=1,format=yuv420p[vout]`;

  const filterComplex = [
    bgFilter,
    fgFilter,
    `[bg][fg]overlay=x='${fgOverlayX}':y='${fgOverlayY}':shortest=1[comp1]`,
    accentStep,
    hudStep,
    barStep
  ].join(';');

  const accentInput = (archetype === 'spotlight_focus' || archetype === 'float_layers') ? orbPng : sweepPng;

  return [
    '-y',
    '-loop', '1', '-framerate', String(FPS), '-t', durStr, '-i', image,
    '-loop', '1', '-framerate', String(FPS), '-t', durStr, '-i', hudPng,
    '-loop', '1', '-framerate', String(FPS), '-t', durStr, '-i', accentInput,
    '-loop', '1', '-framerate', String(FPS), '-t', durStr, '-i', barPng,
    '-filter_complex', filterComplex,
    '-map', '[vout]',
    '-t', durStr,
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', String(FPS),
    '-an', '-movflags', '+faststart',
    dest
  ];
}

/**
 * Bir iş klasöründe yeniden kullanılabilir animasyon PNG katmanlarını hazırlar
 * ve sahneyi yerel FFmpeg ile render eder.
 */
function prepareAssetSet(workDir, channel, archetype, sceneIndex, totalScenes) {
  const assetDir = path.join(workDir, 'anim_assets');
  fs.mkdirSync(assetDir, { recursive: true });
  const palette = paletteForChannel(channel);
  const sweepPng = path.join(assetDir, `sweep_${channel}.png`);
  const orbPng = path.join(assetDir, `orb_${channel}.png`);
  const barPng = path.join(assetDir, `bar_${channel}.png`);
  const hudPng = path.join(assetDir, `hud_${sceneIndex}_${archetype}.png`);

  if (!fs.existsSync(sweepPng)) fs.writeFileSync(sweepPng, buildLightSweepPng(palette));
  if (!fs.existsSync(orbPng)) fs.writeFileSync(orbPng, buildSpotlightOrbPng(palette));
  if (!fs.existsSync(barPng)) fs.writeFileSync(barPng, buildProgressStripPng(palette));
  fs.writeFileSync(hudPng, buildHudOverlayPng(palette, archetype, sceneIndex, totalScenes));

  return { sweepPng, orbPng, barPng, hudPng };
}

async function renderAnimatedScene(opts) {
  const workDir = opts.workDir || path.dirname(opts.dest);
  const assets = prepareAssetSet(
    workDir,
    opts.channel || 'therapy',
    opts.archetype || 'kinetic_parallax',
    opts.sceneIndex || 0,
    opts.totalScenes || 5
  );
  const args = buildAnimatedSceneArgs({
    image: opts.image,
    dest: opts.dest,
    duration: opts.duration,
    archetype: opts.archetype,
    direction: opts.direction,
    hudPng: assets.hudPng,
    sweepPng: assets.sweepPng,
    orbPng: assets.orbPng,
    barPng: assets.barPng
  });
  await opts.runFfmpeg(args);
  return { dest: opts.dest, archetype: opts.archetype };
}

module.exports = {
  WIDTH,
  HEIGHT,
  FPS,
  RENDER_MODES,
  ARCHETYPES,
  ARCHETYPE_IDS,
  ARCHETYPE_LABELS,
  CHANNEL_PALETTES,
  normalizeRenderMode,
  paletteForChannel,
  pickSceneArchetype,
  buildAnimationPlan,
  encodePng,
  buildLightSweepPng,
  buildSpotlightOrbPng,
  buildHudOverlayPng,
  buildProgressStripPng,
  buildAnimatedSceneArgs,
  prepareAssetSet,
  renderAnimatedScene
};
