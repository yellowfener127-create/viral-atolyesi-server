/**
 * Ücretsiz ve sınırsız Yerel "Vektör Kart & Karakter Animasyonu" Motoru.
 * Dış ücretli video/görsel API'si gerektirmez; yerel ortamda saf Node (anti-aliased
 * 2D vektör PNG katmanları + eşlikçi SVG) ve FFmpeg katman animasyonu + libfreetype
 * tipografi ile 9:16 dikey güvenli sahne iskeleti üretir:
 * - Tutarlı vektör karakter (5 farklı ifade/poz, nefes alan yumuşak hareket)
 * - 4 hareketli kart tipi: Konuşma Balonu, Karşılaştırma Kartı, Liste/Sıralama Çubuğu, Bilgi/Vurgu Kartı
 * - Vurgu/onay rozeti + üst sahne göstergesi + alt sürekli ilerleme çubuğu
 * - Altyazı (y=1100..1270) ve sağ/alt platform butonlarına çarpmayan güvenli alan.
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { encodePng } = require('./local-scene-animator');

const WIDTH = 1080;
const HEIGHT = 1920;
const FPS = 30;

const CARD_TYPES = Object.freeze([
  { id: 'speech_bubble', label: 'Konuşma Balonu' },
  { id: 'comparison_card', label: 'Karşılaştırma Kartı' },
  { id: 'ranking_card', label: 'Sıralama & Oran Kartı' },
  { id: 'insight_card', label: 'Bilgi & Vurgu Kartı' }
]);

const CARD_TYPE_IDS = Object.freeze(CARD_TYPES.map((c) => c.id));
const CARD_TYPE_LABELS = Object.freeze(
  CARD_TYPES.reduce((acc, item) => {
    acc[item.id] = item.label;
    return acc;
  }, {})
);

const CHARACTER_POSES = Object.freeze(['curious', 'explaining', 'surprised', 'confident', 'thinking']);

const VECTOR_THEMES = Object.freeze({
  therapy: {
    id: 'therapy',
    bgTop: [244, 251, 248],
    bgBottom: [224, 242, 236],
    gridDot: [15, 118, 110],
    primary: [16, 185, 129],
    secondary: [6, 182, 212],
    danger: [239, 68, 68],
    cardBg: [255, 255, 255],
    cardBorder: [203, 229, 220],
    inkHex: '0x0F172A',
    mutedHex: '0x334155',
    badgeHex: '0xFFFFFF',
    shirt: [15, 118, 110],
    shirtLight: [20, 184, 166],
    hair: [30, 41, 59],
    skin: [246, 206, 178],
    skinShade: [226, 178, 146]
  },
  chaos: {
    id: 'chaos',
    bgTop: [255, 248, 242],
    bgBottom: [253, 234, 218],
    gridDot: [234, 88, 12],
    primary: [249, 115, 22],
    secondary: [245, 158, 11],
    danger: [225, 29, 72],
    cardBg: [255, 255, 255],
    cardBorder: [248, 216, 192],
    inkHex: '0x18181B',
    mutedHex: '0x52525B',
    badgeHex: '0xFFFFFF',
    shirt: [234, 88, 12],
    shirtLight: [251, 146, 60],
    hair: [39, 39, 42],
    skin: [244, 202, 172],
    skinShade: [222, 174, 140]
  },
  epoch: {
    id: 'epoch',
    bgTop: [250, 246, 238],
    bgBottom: [236, 226, 206],
    gridDot: [180, 83, 9],
    primary: [217, 119, 6],
    secondary: [51, 65, 85],
    danger: [185, 28, 28],
    cardBg: [255, 253, 248],
    cardBorder: [224, 210, 184],
    inkHex: '0x1C1917',
    mutedHex: '0x44403C',
    badgeHex: '0xFFFFFF',
    shirt: [30, 41, 59],
    shirtLight: [71, 85, 105],
    hair: [41, 37, 36],
    skin: [242, 204, 178],
    skinShade: [218, 176, 148]
  }
});

function themeForChannel(channel) {
  const key = String(channel || '').trim().toLowerCase();
  return VECTOR_THEMES[key] || VECTOR_THEMES.therapy;
}

function hashU32(text) {
  return crypto.createHash('sha256').update(String(text || '')).digest().readUInt32BE(0) || 0x9e3779b9;
}

function prng(seedInt) {
  let state = seedInt >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function resolveFontFile(bold) {
  const candidates = bold
    ? ['C:/Windows/Fonts/segoeuib.ttf', 'C:/Windows/Fonts/arialbd.ttf', 'C:/Windows/Fonts/calibrib.ttf']
    : ['C:/Windows/Fonts/segoeui.ttf', 'C:/Windows/Fonts/arial.ttf', 'C:/Windows/Fonts/tahoma.ttf'];
  for (const file of candidates) {
    if (fs.existsSync(file)) return file;
  }
  return candidates[0];
}

function escapeDrawtext(text) {
  return String(text || '')
    .replace(/\\/g, '\\\\')
    .replace(/:/g, '\\:')
    .replace(/'/g, '\u2019')
    .replace(/%/g, '\\%')
    .replace(/\[/g, '\\[')
    .replace(/\]/g, '\\]')
    .replace(/\r?\n/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function wrapLines(text, maxChars, maxLines) {
  const words = String(text || '').replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  if (!words.length) return [''];
  const lines = [];
  let cur = '';
  for (const word of words) {
    const next = cur ? `${cur} ${word}` : word;
    if (next.length <= maxChars) {
      cur = next;
    } else {
      if (cur) lines.push(cur);
      cur = word.length > maxChars ? `${word.slice(0, maxChars - 1)}…` : word;
      if (lines.length >= maxLines - 1) break;
    }
  }
  if (cur && lines.length < maxLines) lines.push(cur);
  if (lines.length === maxLines) {
    const joined = lines.join(' ');
    if (joined.length + 3 < words.join(' ').length && !lines[maxLines - 1].endsWith('…')) {
      lines[maxLines - 1] = `${lines[maxLines - 1].replace(/[.,;:!?]+$/, '').slice(0, maxChars - 1)}…`;
    }
  }
  return lines;
}

function pickCardSpec(opts) {
  const options = opts || {};
  const text = String(options.narration || '');
  const lower = text.toLowerCase();
  const idx = Math.max(0, Number(options.sceneIndex) || 0);
  const total = Math.max(1, Number(options.totalScenes) || 5);
  const prevCard = String(options.prevCard || '');
  const prevPose = String(options.prevPose || '');
  const seed = String(options.seed || 'VEC');
  const rand = prng(hashU32(`${seed}:vec:${idx}:${lower.slice(0, 40)}`));

  const isContrast = /\b(myth|fact|actually|instead|opposite|but|versus|vs|wrong|false|truth|reality|efsane|gerçek|yerine|oysa|tersi|yanlış|doğru)\b/i.test(lower);
  const isRanking = /(\d+%|\b(percent|three|four|five|first|second|third|top|rank|steps?|years?|seconds?|yüzde|adım|sıra|saniye|yıl)\b)/i.test(lower);
  const isQuestion = /\?/.test(text) || /\b(ever|why|what|how|notice|neden|nasıl|fark|biliyor)\b/i.test(lower);

  let cardType = '';
  if (isContrast && prevCard !== 'comparison_card') cardType = 'comparison_card';
  else if (isRanking && prevCard !== 'ranking_card') cardType = 'ranking_card';
  else if ((idx === 0 || isQuestion) && prevCard !== 'speech_bubble') cardType = 'speech_bubble';
  else if (idx === total - 1 && prevCard !== 'insight_card') cardType = 'insight_card';
  else {
    const pool = CARD_TYPE_IDS.filter((id) => id !== prevCard);
    cardType = pool[Math.floor(rand() * pool.length)] || 'speech_bubble';
  }

  let pose = '';
  if (idx === 0 || isQuestion) pose = 'curious';
  else if (isContrast) pose = 'surprised';
  else if (idx === total - 1) pose = 'confident';
  else if (isRanking) pose = 'explaining';
  else pose = 'thinking';
  if (pose === prevPose) {
    const alt = CHARACTER_POSES.filter((p) => p !== prevPose);
    pose = alt[Math.floor(rand() * alt.length)] || 'explaining';
  }

  let badgeText = 'BILGI';
  const isTurkish = /[çğıöşüÇĞİÖŞÜ]/.test(text);
  if (cardType === 'comparison_card') badgeText = isTurkish ? 'EFSANE VS GERCEK' : 'MYTH VS FACT';
  else if (cardType === 'ranking_card') badgeText = isTurkish ? 'ADIM & VERI' : 'KEY DATA';
  else if (cardType === 'speech_bubble') badgeText = idx === 0 ? (isTurkish ? 'DIKKAT ET' : 'QUICK HOOK') : (isTurkish ? 'IPUCU' : 'KEY INSIGHT');
  else badgeText = idx === total - 1 ? (isTurkish ? 'SONUC' : 'TAKEAWAY') : (isTurkish ? 'ONAYLI BILGI' : 'VERIFIED FACT');

  const headline = String(text || options.anchor_words || 'Visual Insight')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 128);

  return {
    index: idx,
    cardType,
    cardLabel: CARD_TYPE_LABELS[cardType] || cardType,
    pose,
    badgeText,
    headline,
    isTurkish,
    barValues: [
      Math.round(42 + rand() * 48),
      Math.round(52 + rand() * 40),
      Math.round(64 + rand() * 32)
    ]
  };
}

function buildVectorPlan(shots, opts) {
  const options = opts || {};
  const list = Array.isArray(shots) ? shots : [];
  const seed = String(options.seed || 'VEC');
  const channel = String(options.channel || 'therapy');
  const total = Math.max(1, list.length);
  const scenes = [];
  let prevCard = '';
  let prevPose = '';
  for (let i = 0; i < list.length; i++) {
    const shot = list[i] || {};
    const spec = pickCardSpec({
      narration: shot.narration || shot.anchor_words || shot.visual_prompt || '',
      anchor_words: shot.anchor_words || '',
      sceneIndex: i,
      totalScenes: total,
      seed,
      prevCard,
      prevPose
    });
    spec.channel = channel;
    spec.progressStart = i / total;
    spec.progressEnd = (i + 1) / total;
    scenes.push(spec);
    prevCard = spec.cardType;
    prevPose = spec.pose;
  }
  return {
    mode: 'vector_card',
    seed,
    channel,
    scenes,
    summary: scenes.map((s) => `${s.cardLabel} (${s.pose})`).join(' → ')
  };
}

/* ============================================================
   SAF NODE 2D ANTI-ALIASED VEKTÖR ÇİZİM MOTORU
   ============================================================ */
function blend(buf, w, h, x, y, rgb, alpha) {
  if (x < 0 || y < 0 || x >= w || y >= h || alpha <= 0) return;
  const idx = (y * w + x) * 4;
  const sa = Math.min(1, alpha / 255);
  const da = buf[idx + 3] / 255;
  const oa = sa + da * (1 - sa);
  if (oa <= 0) return;
  buf[idx] = Math.round((rgb[0] * sa + buf[idx] * da * (1 - sa)) / oa);
  buf[idx + 1] = Math.round((rgb[1] * sa + buf[idx + 1] * da * (1 - sa)) / oa);
  buf[idx + 2] = Math.round((rgb[2] * sa + buf[idx + 2] * da * (1 - sa)) / oa);
  buf[idx + 3] = Math.round(oa * 255);
}

function drawRoundedRect(buf, w, h, x0, y0, rw, rh, radius, rgb, alpha) {
  const r = Math.max(0, Math.min(radius, rw / 2, rh / 2));
  const xs = Math.max(0, Math.floor(x0 - 2));
  const ys = Math.max(0, Math.floor(y0 - 2));
  const xe = Math.min(w - 1, Math.ceil(x0 + rw + 2));
  const ye = Math.min(h - 1, Math.ceil(y0 + rh + 2));
  const cx = x0 + rw / 2;
  const cy = y0 + rh / 2;
  const hx = rw / 2 - r;
  const hy = rh / 2 - r;
  for (let y = ys; y <= ye; y++) {
    for (let x = xs; x <= xe; x++) {
      const dx = Math.max(Math.abs(x - cx) - hx, 0);
      const dy = Math.max(Math.abs(y - cy) - hy, 0);
      const dist = Math.hypot(dx, dy) - r;
      if (dist > 1) continue;
      const cov = dist <= -0.5 ? 1 : Math.max(0, Math.min(1, 0.5 - dist));
      blend(buf, w, h, x, y, rgb, alpha * cov);
    }
  }
}

function drawRoundedBorder(buf, w, h, x0, y0, rw, rh, radius, thickness, rgb, alpha) {
  const r = Math.max(0, Math.min(radius, rw / 2, rh / 2));
  const half = thickness / 2;
  const xs = Math.max(0, Math.floor(x0 - thickness - 2));
  const ys = Math.max(0, Math.floor(y0 - thickness - 2));
  const xe = Math.min(w - 1, Math.ceil(x0 + rw + thickness + 2));
  const ye = Math.min(h - 1, Math.ceil(y0 + rh + thickness + 2));
  const cx = x0 + rw / 2;
  const cy = y0 + rh / 2;
  const hx = rw / 2 - r;
  const hy = rh / 2 - r;
  for (let y = ys; y <= ye; y++) {
    for (let x = xs; x <= xe; x++) {
      const dx = Math.max(Math.abs(x - cx) - hx, 0);
      const dy = Math.max(Math.abs(y - cy) - hy, 0);
      const sdf = Math.hypot(dx, dy) - r;
      const d = Math.abs(sdf) - half;
      if (d > 1) continue;
      const cov = d <= -0.5 ? 1 : Math.max(0, Math.min(1, 0.5 - d));
      blend(buf, w, h, x, y, rgb, alpha * cov);
    }
  }
}

function drawCircle(buf, w, h, cx, cy, r, rgb, alpha) {
  const xs = Math.max(0, Math.floor(cx - r - 2));
  const ys = Math.max(0, Math.floor(cy - r - 2));
  const xe = Math.min(w - 1, Math.ceil(cx + r + 2));
  const ye = Math.min(h - 1, Math.ceil(cy + r + 2));
  for (let y = ys; y <= ye; y++) {
    for (let x = xs; x <= xe; x++) {
      const dist = Math.hypot(x - cx, y - cy) - r;
      if (dist > 1) continue;
      const cov = dist <= -0.5 ? 1 : Math.max(0, Math.min(1, 0.5 - dist));
      blend(buf, w, h, x, y, rgb, alpha * cov);
    }
  }
}

function drawEllipse(buf, w, h, cx, cy, rx, ry, rgb, alpha) {
  const xs = Math.max(0, Math.floor(cx - rx - 2));
  const ys = Math.max(0, Math.floor(cy - ry - 2));
  const xe = Math.min(w - 1, Math.ceil(cx + rx + 2));
  const ye = Math.min(h - 1, Math.ceil(cy + ry + 2));
  const minR = Math.max(1, Math.min(rx, ry));
  for (let y = ys; y <= ye; y++) {
    for (let x = xs; x <= xe; x++) {
      const nx = (x - cx) / Math.max(1, rx);
      const ny = (y - cy) / Math.max(1, ry);
      const dist = (Math.hypot(nx, ny) - 1) * minR;
      if (dist > 1) continue;
      const cov = dist <= -0.5 ? 1 : Math.max(0, Math.min(1, 0.5 - dist));
      blend(buf, w, h, x, y, rgb, alpha * cov);
    }
  }
}

function drawCapsule(buf, w, h, x1, y1, x2, y2, radius, rgb, alpha) {
  const xs = Math.max(0, Math.floor(Math.min(x1, x2) - radius - 2));
  const ys = Math.max(0, Math.floor(Math.min(y1, y2) - radius - 2));
  const xe = Math.min(w - 1, Math.ceil(Math.max(x1, x2) + radius + 2));
  const ye = Math.min(h - 1, Math.ceil(Math.max(y1, y2) + radius + 2));
  const vx = x2 - x1;
  const vy = y2 - y1;
  const len2 = vx * vx + vy * vy || 1;
  for (let y = ys; y <= ye; y++) {
    for (let x = xs; x <= xe; x++) {
      const t = Math.max(0, Math.min(1, ((x - x1) * vx + (y - y1) * vy) / len2));
      const px = x1 + vx * t;
      const py = y1 + vy * t;
      const dist = Math.hypot(x - px, y - py) - radius;
      if (dist > 1) continue;
      const cov = dist <= -0.5 ? 1 : Math.max(0, Math.min(1, 0.5 - dist));
      blend(buf, w, h, x, y, rgb, alpha * cov);
    }
  }
}

function drawTriangle(buf, w, h, ax, ay, bx, by, cx, cy, rgb, alpha) {
  const xs = Math.max(0, Math.floor(Math.min(ax, bx, cx)));
  const ys = Math.max(0, Math.floor(Math.min(ay, by, cy)));
  const xe = Math.min(w - 1, Math.ceil(Math.max(ax, bx, cx)));
  const ye = Math.min(h - 1, Math.ceil(Math.max(ay, by, cy)));
  const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
  if (Math.abs(area) < 0.1) return;
  const sign = area > 0 ? 1 : -1;
  for (let y = ys; y <= ye; y++) {
    for (let x = xs; x <= xe; x++) {
      const e1 = ((bx - ax) * (y - ay) - (by - ay) * (x - ax)) * sign;
      const e2 = ((cx - bx) * (y - by) - (cy - by) * (x - bx)) * sign;
      const e3 = ((ax - cx) * (y - cy) - (ay - cy) * (x - cx)) * sign;
      if (e1 >= 0 && e2 >= 0 && e3 >= 0) {
        blend(buf, w, h, x, y, rgb, alpha);
      }
    }
  }
}

/**
 * 1. Temiz dokulu 9:16 sahne iskeleti arka planı (üst sahne göstergesi + alt ilerleme kanalı + güvenli altyazı bandı).
 */
function buildBackdropPng(theme, sceneIndex, totalScenes) {
  const w = WIDTH;
  const h = HEIGHT;
  const buf = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) {
    const t = y / (h - 1);
    const r = Math.round(theme.bgTop[0] * (1 - t) + theme.bgBottom[0] * t);
    const g = Math.round(theme.bgTop[1] * (1 - t) + theme.bgBottom[1] * t);
    const b = Math.round(theme.bgTop[2] * (1 - t) + theme.bgBottom[2] * t);
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      buf[idx] = r;
      buf[idx + 1] = g;
      buf[idx + 2] = b;
      buf[idx + 3] = 255;
    }
  }

  // İnce düzenli nokta dokusu (temiz infografik kağıt/stüdyo hissi)
  for (let y = 80; y < h - 80; y += 44) {
    for (let x = 64; x < w - 64; x += 44) {
      drawCircle(buf, w, h, x, y, 2.2, theme.gridDot, 26);
    }
  }

  // Yumuşak dekoratif üst-sol ve alt-sağ pastel vurgu dairesi
  drawCircle(buf, w, h, 140, 210, 175, theme.primary, 18);
  drawCircle(buf, w, h, 930, 1340, 210, theme.secondary, 18);

  // Üst güvenli alanda sahne adım göstergesi (y = 172)
  const count = Math.max(1, Math.min(14, Number(totalScenes) || 5));
  const pillW = Math.min(54, Math.floor(540 / count) - 10);
  const gap = 12;
  const rowW = count * pillW + (count - 1) * gap;
  const startX = Math.round((w - rowW) / 2);
  drawRoundedRect(buf, w, h, startX - 24, 152, rowW + 48, 42, 21, [255, 255, 255], 205);
  drawRoundedBorder(buf, w, h, startX - 24, 152, rowW + 48, 42, 21, 2, theme.cardBorder, 230);
  for (let i = 0; i < count; i++) {
    const px = startX + i * (pillW + gap);
    const col = i < sceneIndex ? theme.secondary : i === sceneIndex ? theme.primary : [203, 213, 225];
    const alpha = i === sceneIndex ? 255 : i < sceneIndex ? 225 : 190;
    drawRoundedRect(buf, w, h, px, 166, pillW, 14, 7, col, alpha);
  }

  // Alt güvenli alanda altyazı okunaklılığı için yumuşak bant (y = 1095..1310)
  drawRoundedRect(buf, w, h, 72, 1095, 868, 210, 28, [15, 23, 42], 24);

  // Alt ilerleme çubuğu rayı (y = 1388, güvenli alan: x=84..936, bottom=450'nin üstünde!)
  drawRoundedRect(buf, w, h, 84, 1384, 852, 22, 11, [255, 255, 255], 210);
  drawRoundedBorder(buf, w, h, 84, 1384, 852, 22, 11, 2, theme.cardBorder, 240);

  return encodePng(w, h, buf);
}

/**
 * 2. Tutarlı Vektör Karakter katmanı (400x440 transparent PNG) — 5 farklı ifade/poz.
 */
function buildCharacterPng(theme, pose) {
  const w = 400;
  const h = 440;
  const buf = Buffer.alloc(w * h * 4);
  const cx = 200;

  // Zemin yumuşak gölge
  drawEllipse(buf, w, h, cx, 412, 128, 18, [15, 23, 42], 42);

  // Gövde / omuzlar (tutarlı marka kazağı/ceketi)
  drawRoundedRect(buf, w, h, 82, 266, 236, 146, 68, theme.shirt, 255);
  drawRoundedRect(buf, w, h, 102, 284, 196, 126, 56, theme.shirtLight, 75);
  // Yaka vurgusu
  drawTriangle(buf, w, h, 164, 266, 236, 266, 200, 314, [255, 255, 255], 230);

  // Boyun
  drawRoundedRect(buf, w, h, 176, 224, 48, 54, 18, theme.skinShade, 255);

  // Kulaklar
  drawCircle(buf, w, h, 116, 156, 20, theme.skinShade, 255);
  drawCircle(buf, w, h, 284, 156, 20, theme.skinShade, 255);

  // Kafa (temiz anti-aliased vektör oval)
  drawEllipse(buf, w, h, cx, 152, 84, 92, theme.skin, 255);

  // Tutarlı saç silüeti (her sahnede birebir aynı karakter!)
  drawEllipse(buf, w, h, cx, 92, 88, 52, theme.hair, 255);
  drawCircle(buf, w, h, 126, 112, 30, theme.hair, 255);
  drawCircle(buf, w, h, 274, 112, 26, theme.hair, 255);
  drawCapsule(buf, w, h, 134, 72, 246, 66, 24, theme.hair, 255);

  // Yanak hafif sıcaklık
  drawEllipse(buf, w, h, 146, 176, 16, 9, [244, 114, 182], 55);
  drawEllipse(buf, w, h, 254, 176, 16, 9, [244, 114, 182], 55);

  // Gözler ve kaşlar (poza göre ifade değişir)
  const eyeY = 152;
  const eyeR = pose === 'surprised' ? 12 : 9.5;
  const pupilDx = pose === 'thinking' ? 3 : pose === 'curious' ? 2 : 0;
  drawCircle(buf, w, h, 166, eyeY, eyeR + 3, [255, 255, 255], 245);
  drawCircle(buf, w, h, 234, eyeY, eyeR + 3, [255, 255, 255], 245);
  drawCircle(buf, w, h, 166 + pupilDx, eyeY, eyeR - 2, [15, 23, 42], 255);
  drawCircle(buf, w, h, 234 + pupilDx, eyeY, eyeR - 2, [15, 23, 42], 255);
  drawCircle(buf, w, h, 163 + pupilDx, eyeY - 3, 2.8, [255, 255, 255], 255);
  drawCircle(buf, w, h, 231 + pupilDx, eyeY - 3, 2.8, [255, 255, 255], 255);

  // Kaşlar
  if (pose === 'curious') {
    drawCapsule(buf, w, h, 148, 128, 182, 125, 4.5, theme.hair, 255);
    drawCapsule(buf, w, h, 218, 122, 252, 114, 4.5, theme.hair, 255);
  } else if (pose === 'surprised') {
    drawCapsule(buf, w, h, 148, 116, 182, 112, 4.5, theme.hair, 255);
    drawCapsule(buf, w, h, 218, 112, 252, 116, 4.5, theme.hair, 255);
  } else if (pose === 'thinking') {
    drawCapsule(buf, w, h, 148, 126, 182, 130, 4.5, theme.hair, 255);
    drawCapsule(buf, w, h, 218, 122, 252, 120, 4.5, theme.hair, 255);
  } else {
    drawCapsule(buf, w, h, 148, 126, 182, 124, 4.5, theme.hair, 255);
    drawCapsule(buf, w, h, 218, 124, 252, 126, 4.5, theme.hair, 255);
  }

  // Ağız ifadesi
  if (pose === 'surprised') {
    drawEllipse(buf, w, h, cx, 198, 14, 17, [15, 23, 42], 235);
    drawEllipse(buf, w, h, cx, 203, 9, 7, [244, 114, 182], 220);
  } else if (pose === 'thinking') {
    drawCapsule(buf, w, h, 184, 198, 218, 194, 4, [15, 23, 42], 230);
  } else if (pose === 'confident') {
    drawCapsule(buf, w, h, 172, 194, 200, 206, 5, [15, 23, 42], 240);
    drawCapsule(buf, w, h, 200, 206, 228, 194, 5, [15, 23, 42], 240);
  } else {
    drawCapsule(buf, w, h, 176, 195, 200, 204, 4.5, [15, 23, 42], 235);
    drawCapsule(buf, w, h, 200, 204, 224, 195, 4.5, [15, 23, 42], 235);
  }

  // Anlatıcı el jesti (poza göre el yukarı işaret, açık avuç veya düşünme pozu)
  if (pose === 'curious' || pose === 'confident') {
    drawCapsule(buf, w, h, 294, 338, 336, 266, 20, theme.shirt, 255);
    drawCircle(buf, w, h, 342, 248, 24, theme.skin, 255);
    drawCapsule(buf, w, h, 344, 234, 352, 196, 8, theme.skin, 255);
  } else if (pose === 'thinking') {
    drawCapsule(buf, w, h, 108, 340, 152, 250, 19, theme.shirt, 255);
    drawCircle(buf, w, h, 166, 230, 22, theme.skin, 255);
  } else {
    drawCapsule(buf, w, h, 292, 342, 344, 294, 19, theme.shirt, 255);
    drawEllipse(buf, w, h, 354, 284, 24, 18, theme.skin, 255);
  }

  return encodePng(w, h, buf);
}

/**
 * 3. Hareketli UI Bilgi / Karşılaştırma / Konuşma Balonu / Sıralama Kartı PNG (868x520).
 */
function buildCardPng(theme, spec) {
  const w = 868;
  const h = 520;
  const buf = Buffer.alloc(w * h * 4);
  const type = spec.cardType;

  // Yumuşak kart gölgesi
  drawRoundedRect(buf, w, h, 18, 28, w - 28, 430, 34, [15, 23, 42], 32);

  // Ana beyaz kart gövdesi
  drawRoundedRect(buf, w, h, 12, 18, w - 28, 426, 34, theme.cardBg, 255);
  drawRoundedBorder(buf, w, h, 12, 18, w - 28, 426, 34, 3, theme.cardBorder, 255);

  if (type === 'speech_bubble') {
    // Sol renkli vurgu şeridi + karaktere bakan konuşma balonu kuyruğu
    drawRoundedRect(buf, w, h, 28, 44, 12, 372, 6, theme.primary, 245);
    drawTriangle(buf, w, h, 178, 442, 244, 442, 148, 504, theme.cardBg, 255);
    drawCapsule(buf, w, h, 178, 444, 148, 504, 2.5, theme.cardBorder, 255);
    drawCapsule(buf, w, h, 244, 444, 148, 504, 2.5, theme.cardBorder, 255);
  } else if (type === 'comparison_card') {
    // İki sütunlu karşılaştırma iskeleti (Sol: Yanılgı/Efsane kırmızı X, Sağ: Gerçek/Kanıt yeşil tik)
    drawRoundedRect(buf, w, h, 32, 92, 386, 328, 22, [254, 242, 242], 255);
    drawRoundedBorder(buf, w, h, 32, 92, 386, 328, 22, 2, [254, 202, 202], 255);
    drawRoundedRect(buf, w, h, 438, 92, 386, 328, 22, [236, 253, 245], 255);
    drawRoundedBorder(buf, w, h, 438, 92, 386, 328, 22, 2, [167, 243, 208], 255);

    // Sol kırmızı X simgesi
    drawCircle(buf, w, h, 90, 146, 28, theme.danger, 240);
    drawCapsule(buf, w, h, 78, 134, 102, 158, 4.5, [255, 255, 255], 255);
    drawCapsule(buf, w, h, 102, 134, 78, 158, 4.5, [255, 255, 255], 255);

    // Sağ yeşil ✓ onay simgesi
    drawCircle(buf, w, h, 496, 146, 28, theme.primary, 245);
    drawCapsule(buf, w, h, 483, 147, 493, 157, 4.5, [255, 255, 255], 255);
    drawCapsule(buf, w, h, 493, 157, 511, 135, 4.5, [255, 255, 255], 255);
  } else if (type === 'ranking_card') {
    // 3 satırlı sıralama / oran çubuğu iskeleti
    const bars = spec.barValues || [65, 82, 94];
    const barColors = [theme.secondary, theme.primary, theme.primary];
    for (let i = 0; i < 3; i++) {
      const by = 228 + i * 64;
      // Arka ray
      drawRoundedRect(buf, w, h, 52, by, 756, 34, 17, [241, 245, 249], 255);
      // Dolgu çubuğu
      const fillW = Math.max(96, Math.round(756 * (Math.min(98, Math.max(25, bars[i])) / 100)));
      drawRoundedRect(buf, w, h, 52, by, fillW, 34, 17, barColors[i], i === 2 ? 250 : 210);
      // Sıra numarası rozeti
      drawCircle(buf, w, h, 74, by + 17, 13, [255, 255, 255], 245);
    }
  } else {
    // insight_card: üst renkli şerit + sol üst onay rozeti
    drawRoundedRect(buf, w, h, 12, 18, w - 28, 16, 8, theme.primary, 245);
    drawCircle(buf, w, h, 78, 92, 28, theme.primary, 235);
    drawCapsule(buf, w, h, 65, 93, 75, 103, 4.5, [255, 255, 255], 255);
    drawCapsule(buf, w, h, 75, 103, 93, 81, 4.5, [255, 255, 255], 255);
  }

  return encodePng(w, h, buf);
}

/**
 * 4. Hareketli Vurgu / Onay Rozeti PNG (360x64).
 */
function buildBadgePng(theme, cardType) {
  const w = 360;
  const h = 64;
  const buf = Buffer.alloc(w * h * 4);
  const bg = cardType === 'comparison_card' ? theme.secondary : theme.primary;
  drawRoundedRect(buf, w, h, 6, 8, w - 12, 48, 24, [15, 23, 42], 35);
  drawRoundedRect(buf, w, h, 4, 4, w - 12, 48, 24, bg, 250);
  // Küçük beyaz yıldız/nokta ikonu
  drawCircle(buf, w, h, 34, 28, 10, [255, 255, 255], 245);
  drawCircle(buf, w, h, 34, 28, 4, bg, 255);
  return encodePng(w, h, buf);
}

/**
 * 5. Alt İlerleme Dolgu Çubuğu PNG (1704x22: sol 852px dolu, sağ 852px şeffaf).
 * Sabit 852x22 çıkışlı FFmpeg crop(x=852-fillPx) ile 30fps akıcı dolum sağlar.
 */
function buildProgressFillPng(theme) {
  const halfW = 852;
  const w = halfW * 2;
  const h = 22;
  const buf = Buffer.alloc(w * h * 4);
  for (let x = 0; x < halfW; x++) {
    const t = x / Math.max(1, halfW - 1);
    const r = Math.round(theme.primary[0] * (1 - t) + theme.secondary[0] * t);
    const g = Math.round(theme.primary[1] * (1 - t) + theme.secondary[1] * t);
    const b = Math.round(theme.primary[2] * (1 - t) + theme.secondary[2] * t);
    for (let y = 0; y < h; y++) {
      const distY = Math.abs(y - (h - 1) / 2);
      const edge = distY > (h / 2 - 2) ? 0.65 : 1;
      blend(buf, w, h, x, y, [r, g, b], 245 * edge);
    }
  }
  return encodePng(w, h, buf);
}

/**
 * Eşlikçi temiz SVG belgesi üretir (arşivleme ve görsel denetim için).
 */
function buildSceneSvg(theme, spec, sceneIndex, totalScenes) {
  const rgbStr = (arr) => `rgb(${arr[0]},${arr[1]},${arr[2]})`;
  const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const pct = Math.round(((sceneIndex + 1) / Math.max(1, totalScenes)) * 100);
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} ${HEIGHT}" width="${WIDTH}" height="${HEIGHT}">`,
    `<defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${rgbStr(theme.bgTop)}"/><stop offset="100%" stop-color="${rgbStr(theme.bgBottom)}"/></linearGradient></defs>`,
    `<rect width="${WIDTH}" height="${HEIGHT}" fill="url(#bg)"/>`,
    `<rect x="76" y="270" width="868" height="440" rx="34" fill="${rgbStr(theme.cardBg)}" stroke="${rgbStr(theme.cardBorder)}" stroke-width="3"/>`,
    `<rect x="108" y="238" width="348" height="48" rx="24" fill="${rgbStr(theme.primary)}"/>`,
    `<text x="156" y="270" font-family="Segoe UI, Arial" font-size="24" font-weight="700" fill="#FFFFFF">${esc(spec.badgeText)}</text>`,
    `<text x="120" y="360" font-family="Segoe UI, Arial" font-size="36" font-weight="700" fill="#0F172A">${esc(spec.headline.slice(0, 48))}</text>`,
    `<circle cx="280" cy="790" r="82" fill="${rgbStr(theme.skin)}"/>`,
    `<rect x="172" y="892" width="216" height="140" rx="64" fill="${rgbStr(theme.shirt)}"/>`,
    `<rect x="84" y="1384" width="852" height="22" rx="11" fill="#FFFFFF" stroke="${rgbStr(theme.cardBorder)}" stroke-width="2"/>`,
    `<rect x="84" y="1384" width="${Math.round(852 * (pct / 100))}" height="22" rx="11" fill="${rgbStr(theme.primary)}"/>`,
    `</svg>`
  ].join('\n');
}

function prepareVectorAssets(workDir, channel, spec, sceneIndex, totalScenes) {
  const assetDir = path.join(workDir, 'vector_assets');
  fs.mkdirSync(assetDir, { recursive: true });
  const theme = themeForChannel(channel);
  const bgPng = path.join(assetDir, `bg_${sceneIndex}.png`);
  const charPng = path.join(assetDir, `char_${channel}_${spec.pose}.png`);
  const cardPng = path.join(assetDir, `card_${sceneIndex}_${spec.cardType}.png`);
  const badgePng = path.join(assetDir, `badge_${channel}_${spec.cardType}.png`);
  const barPng = path.join(assetDir, `bar_${channel}.png`);
  const svgFile = path.join(assetDir, `scene_${sceneIndex}.svg`);

  fs.writeFileSync(bgPng, buildBackdropPng(theme, sceneIndex, totalScenes));
  if (!fs.existsSync(charPng)) fs.writeFileSync(charPng, buildCharacterPng(theme, spec.pose));
  fs.writeFileSync(cardPng, buildCardPng(theme, spec));
  if (!fs.existsSync(badgePng)) fs.writeFileSync(badgePng, buildBadgePng(theme, spec.cardType));
  if (!fs.existsSync(barPng)) fs.writeFileSync(barPng, buildProgressFillPng(theme));
  fs.writeFileSync(svgFile, buildSceneSvg(theme, spec, sceneIndex, totalScenes), 'utf8');

  return { theme, bgPng, charPng, cardPng, badgePng, barPng, svgFile };
}

function buildDrawtextChain(theme, spec, sceneIndex, totalScenes) {
  const boldFont = resolveFontFile(true).replace(/:/g, '\\:');
  const regFont = resolveFontFile(false).replace(/:/g, '\\:');
  const filters = [];

  // 1. Üst sahne numarası etiketi (y=114 güvenli alan)
  const stepLabel = escapeDrawtext(`${sceneIndex + 1} / ${totalScenes}`);
  filters.push(
    `drawtext=fontfile='${boldFont}':text='${stepLabel}':fontsize=26:fontcolor=${theme.mutedHex}:x=(w-text_w)/2:y=112`
  );

  // 2. Vurgu rozeti metni (kartın üst kenarında, y=248)
  const badgeTxt = escapeDrawtext(spec.badgeText);
  filters.push(
    `drawtext=fontfile='${boldFont}':text='${badgeTxt}':fontsize=24:fontcolor=${theme.badgeHex}:x=166:y=252`
  );

  // 3. Kart içi metinler (kart tipine göre temiz ve taşmayan yerleşim)
  if (spec.cardType === 'comparison_card') {
    const leftHead = escapeDrawtext(spec.isTurkish ? 'YAYGIN YANILGI' : 'COMMON MYTH');
    const rightHead = escapeDrawtext(spec.isTurkish ? 'GERCEK DURUM' : 'THE REALITY');
    filters.push(
      `drawtext=fontfile='${boldFont}':text='${leftHead}':fontsize=24:fontcolor=0xB91C1C:x=208:y=404`,
      `drawtext=fontfile='${boldFont}':text='${rightHead}':fontsize=24:fontcolor=0x047857:x=614:y=404`
    );
    const words = String(spec.headline || '').split(/\s+/).filter(Boolean);
    const mid = Math.max(1, Math.ceil(words.length / 2));
    const leftLines = wrapLines(words.slice(0, mid).join(' '), 19, 4);
    const rightLines = wrapLines(words.slice(mid).join(' ') || words.join(' '), 19, 4);
    leftLines.forEach((line, idx) => {
      filters.push(
        `drawtext=fontfile='${regFont}':text='${escapeDrawtext(line)}':fontsize=28:fontcolor=${theme.inkHex}:x=132:y=${462 + idx * 42}`
      );
    });
    rightLines.forEach((line, idx) => {
      filters.push(
        `drawtext=fontfile='${regFont}':text='${escapeDrawtext(line)}':fontsize=28:fontcolor=${theme.inkHex}:x=538:y=${462 + idx * 42}`
      );
    });
  } else if (spec.cardType === 'ranking_card') {
    const lines = wrapLines(spec.headline, 34, 2);
    lines.forEach((line, idx) => {
      filters.push(
        `drawtext=fontfile='${boldFont}':text='${escapeDrawtext(line)}':fontsize=34:fontcolor=${theme.inkHex}:x=126:y=${336 + idx * 46}`
      );
    });
    const labels = spec.isTurkish ? ['1. ETKI', '2. AKIS', '3. SONUC'] : ['1. SIGNAL', '2. SHIFT', '3. IMPACT'];
    const vals = spec.barValues || [64, 78, 92];
    for (let i = 0; i < 3; i++) {
      const ly = 502 + i * 64;
      filters.push(
        `drawtext=fontfile='${boldFont}':text='${escapeDrawtext(`${labels[i]}  ${vals[i]}%`)}':fontsize=22:fontcolor=0xFFFFFF:x=176:y=${ly}`
      );
    }
  } else {
    const startX = spec.cardType === 'insight_card' ? 142 : 146;
    const startY = spec.cardType === 'insight_card' ? 404 : 364;
    const lines = wrapLines(spec.headline, 31, 4);
    lines.forEach((line, idx) => {
      filters.push(
        `drawtext=fontfile='${boldFont}':text='${escapeDrawtext(line)}':fontsize=38:fontcolor=${theme.inkHex}:x=${startX}:y=${startY + idx * 54}`
      );
    });
  }

  return filters;
}

/**
 * Bir vektör sahnesi için hareketli FFmpeg argümanlarını üretir.
 * Karakter yumuşak nefes/salınım hareketiyle gelir, kart yaylı biçimde yerine oturur,
 * rozet gecikmeli belirir ve alt ilerleme çubuğu video boyunca sürekli dolar.
 */
function buildVectorSceneArgs(opts) {
  const duration = Math.max(0.4, Number(opts.duration) || 2.5);
  const durStr = duration.toFixed(3);
  const spec = opts.spec;
  const theme = opts.theme;
  const totalScenes = Math.max(1, Number(opts.totalScenes) || 5);
  const sceneIndex = Math.max(0, Number(opts.sceneIndex) || 0);
  const ease = '(1-exp(-5.0*t))';
  const tNorm = `min(1\\,t/${durStr})`;

  // Alt ilerleme çubuğu: sahne başlangıcından bitişine kadar sürekli genişler (0..852px)
  const startFrac = Math.max(0, Math.min(1, Number(spec.progressStart) || (sceneIndex / totalScenes)));
  const endFrac = Math.max(startFrac, Math.min(1, Number(spec.progressEnd) || ((sceneIndex + 1) / totalScenes)));
  const startPx = Math.round(852 * startFrac);
  const spanPx = Math.max(12, Math.round(852 * (endFrac - startFrac)));

  // Karakter pozisyonu: altyazı alanının (y=1100) ÜSTÜNDE, yumuşak nefes salınımıyla
  const charX = spec.cardType === 'comparison_card' ? '340' : '118';
  const charY = `654+9*sin(t*2.6)+60*(1-${ease})`;

  // Kart pozisyonu: yaylı giriş (slide/lift)
  const cardX = spec.cardType === 'comparison_card'
    ? `76-120*(1-${ease})`
    : '76';
  const cardY = spec.cardType === 'comparison_card'
    ? '268'
    : `268+46*(1-${ease})`;

  // Rozet pozisyonu: hafif gecikmeli giriş
  const badgeY = `238-26*(1-${ease})`;

  const texts = buildDrawtextChain(theme, spec, sceneIndex, totalScenes);
  const textChain = texts.length ? `,${texts.join(',')}` : '';

  const filterComplex = [
    `[0:v]format=rgba[bg]`,
    `[1:v]format=rgba[card]`,
    `[2:v]format=rgba[char]`,
    `[3:v]format=rgba[badge]`,
    `[4:v]format=rgba[bar]`,
    `[bg][card]overlay=x='${cardX}':y='${cardY}':shortest=1[s1]`,
    `[s1][char]overlay=x='${charX}':y='${charY}':shortest=1[s2]`,
    `[s2][badge]overlay=x='106':y='${badgeY}':shortest=1[s3]`,
    // Alt ilerleme çubuğunu sabit 852x22 çıkışlı kayan crop ile akıcı doldur
    `[bar]crop=w=852:h=22:x='852-max(12\\,min(852\\,${startPx}+${spanPx}*${tNorm}))':y=0[bar_clip]`,
    `[s3][bar_clip]overlay=x='84':y='1384':shortest=1${textChain},format=yuv420p[vout]`
  ].join(';');

  return [
    '-y',
    '-loop', '1', '-framerate', String(FPS), '-t', durStr, '-i', opts.bgPng,
    '-loop', '1', '-framerate', String(FPS), '-t', durStr, '-i', opts.cardPng,
    '-loop', '1', '-framerate', String(FPS), '-t', durStr, '-i', opts.charPng,
    '-loop', '1', '-framerate', String(FPS), '-t', durStr, '-i', opts.badgePng,
    '-loop', '1', '-framerate', String(FPS), '-t', durStr, '-i', opts.barPng,
    '-filter_complex', filterComplex,
    '-map', '[vout]',
    '-t', durStr,
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', String(FPS),
    '-an', '-movflags', '+faststart',
    opts.dest
  ];
}

/**
 * Tek karelik temiz yerel vektör JPG kapak/yedek fotoğraf üretir (AI görsel/filigran olmadan).
 */
async function renderVectorStillJpg(opts) {
  const assets = prepareVectorAssets(
    opts.workDir,
    opts.channel || 'therapy',
    opts.spec,
    opts.sceneIndex || 0,
    opts.totalScenes || 5
  );
  const texts = buildDrawtextChain(assets.theme, opts.spec, opts.sceneIndex || 0, opts.totalScenes || 5);
  const textChain = texts.length ? `,${texts.join(',')}` : '';
  const charX = opts.spec.cardType === 'comparison_card' ? '340' : '118';
  const fillW = Math.max(12, Math.min(852, Math.round(852 * (opts.spec.progressEnd || 0.2))));
  const cropX = 852 - fillW;
  const fc = [
    `[0:v]format=rgba[bg]`,
    `[1:v]format=rgba[card]`,
    `[2:v]format=rgba[char]`,
    `[3:v]format=rgba[badge]`,
    `[4:v]format=rgba,crop=w=852:h=22:x=${cropX}:y=0[bar]`,
    `[bg][card]overlay=76:268[s1]`,
    `[s1][char]overlay=${charX}:654[s2]`,
    `[s2][badge]overlay=106:238[s3]`,
    `[s3][bar]overlay=84:1384${textChain},format=yuvj420p[vout]`
  ].join(';');
  await opts.runFfmpeg([
    '-y',
    '-i', assets.bgPng,
    '-i', assets.cardPng,
    '-i', assets.charPng,
    '-i', assets.badgePng,
    '-i', assets.barPng,
    '-filter_complex', fc,
    '-map', '[vout]',
    '-frames:v', '1',
    '-q:v', '3',
    opts.dest
  ]);
  return { dest: opts.dest, svgFile: assets.svgFile };
}

async function renderVectorScene(opts) {
  const assets = prepareVectorAssets(
    opts.workDir || path.dirname(opts.dest),
    opts.channel || 'therapy',
    opts.spec,
    opts.sceneIndex || 0,
    opts.totalScenes || 5
  );
  const args = buildVectorSceneArgs({
    dest: opts.dest,
    duration: opts.duration,
    spec: opts.spec,
    theme: assets.theme,
    sceneIndex: opts.sceneIndex,
    totalScenes: opts.totalScenes,
    bgPng: assets.bgPng,
    cardPng: assets.cardPng,
    charPng: assets.charPng,
    badgePng: assets.badgePng,
    barPng: assets.barPng
  });
  await opts.runFfmpeg(args);
  return { dest: opts.dest, cardType: opts.spec.cardType, pose: opts.spec.pose, svgFile: assets.svgFile };
}

module.exports = {
  WIDTH,
  HEIGHT,
  FPS,
  CARD_TYPES,
  CARD_TYPE_IDS,
  CARD_TYPE_LABELS,
  CHARACTER_POSES,
  VECTOR_THEMES,
  themeForChannel,
  resolveFontFile,
  escapeDrawtext,
  wrapLines,
  pickCardSpec,
  buildVectorPlan,
  buildBackdropPng,
  buildCharacterPng,
  buildCardPng,
  buildBadgePng,
  buildProgressFillPng,
  buildSceneSvg,
  prepareVectorAssets,
  buildVectorSceneArgs,
  renderVectorStillJpg,
  renderVectorScene
};
