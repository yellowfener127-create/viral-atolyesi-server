/**
 * Yerel Kare-Kare "Görsel Hikâye Senaryosu" Animasyon Motoru (Storyboard Renderer).
 * Dış ücretli video/görsel API'si gerektirmeden `visual-storyboard.js` tarafından
 * üretilen her zaman dilimini (0-3s, 3-6s...) ve her sahne detayını (kart yerleşimi,
 * renkler, çift şerit trafikte sıralanan araçlar, yanıp sönen farlar, karakterler,
 * oklar/rozetler, üst/alt metin ve seçili kelime vurguları) 30fps kare-kare çizip
 * FFmpeg ile 1080x1920 akıcı animasyona dönüştürür.
 */

const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const { resolveFontFile, escapeDrawtext, wrapLines } = require('./vector-card-animator');

const OUT_W = 1080;
const OUT_H = 1920;
const CANVAS_W = 540;   // 1:2 yüksek hızlı vektör çizim yüzeyi -> Lanczos ile 1080x1920'ye pürüzsüz büyütülür
const CANVAS_H = 960;
const FPS = 30;

function parseHexRgb(hex, fallback) {
  const clean = String(hex || '').trim().replace(/^#/, '');
  if (/^[0-9A-Fa-f]{6}$/.test(clean)) {
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16)
    ];
  }
  return fallback || [59, 130, 246];
}

function hexToFfmpegColor(hex, fallback) {
  const clean = String(hex || '').trim().replace(/^#/, '');
  if (/^[0-9A-Fa-f]{6}$/.test(clean)) return `0x${clean.toUpperCase()}`;
  return fallback || '0x0F172A';
}

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function easeOutCubic(t) {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 3);
}

function easeOutBack(t) {
  const x = clamp01(t);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

function parseTimingWindow(timingStr, blockDur) {
  const m = String(timingStr || '').match(/(\d+(?:\.\d+)?)\s*[-–]\s*(\d+(?:\.\d+)?)/);
  if (!m) return { start: 0, end: Math.max(0.4, blockDur) };
  const s = Math.max(0, Number(m[1]) || 0);
  const e = Math.max(s + 0.15, Number(m[2]) || blockDur);
  return { start: s, end: e };
}

/* ============================================================
   HIZLI ANTI-ALIASED RGB24 VEKTÖR ÇİZİM PRİMİTİFLERİ (540x960)
   ============================================================ */
function blendRgb(buf, w, h, x, y, rgb, alpha01) {
  if (x < 0 || y < 0 || x >= w || y >= h || alpha01 <= 0.002) return;
  const idx = (y * w + x) * 3;
  const a = alpha01 >= 1 ? 1 : alpha01;
  const inv = 1 - a;
  buf[idx] = (rgb[0] * a + buf[idx] * inv + 0.5) | 0;
  buf[idx + 1] = (rgb[1] * a + buf[idx + 1] * inv + 0.5) | 0;
  buf[idx + 2] = (rgb[2] * a + buf[idx + 2] * inv + 0.5) | 0;
}

function drawRect(buf, w, h, x0, y0, rw, rh, rgb, alpha) {
  const xs = Math.max(0, Math.floor(x0));
  const ys = Math.max(0, Math.floor(y0));
  const xe = Math.min(w, Math.ceil(x0 + rw));
  const ye = Math.min(h, Math.ceil(y0 + rh));
  for (let y = ys; y < ye; y++) {
    for (let x = xs; x < xe; x++) {
      blendRgb(buf, w, h, x, y, rgb, alpha);
    }
  }
}

function drawRoundedRect(buf, w, h, x0, y0, rw, rh, radius, rgb, alpha) {
  if (rw <= 0 || rh <= 0 || alpha <= 0) return;
  const r = Math.max(0, Math.min(radius, rw / 2, rh / 2));
  const xs = Math.max(0, Math.floor(x0 - 1));
  const ys = Math.max(0, Math.floor(y0 - 1));
  const xe = Math.min(w - 1, Math.ceil(x0 + rw + 1));
  const ye = Math.min(h - 1, Math.ceil(y0 + rh + 1));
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
      const cov = dist <= -0.5 ? 1 : clamp01(0.5 - dist);
      blendRgb(buf, w, h, x, y, rgb, alpha * cov);
    }
  }
}

function drawRoundedBorder(buf, w, h, x0, y0, rw, rh, radius, thick, rgb, alpha) {
  if (rw <= 0 || rh <= 0 || alpha <= 0) return;
  const r = Math.max(0, Math.min(radius, rw / 2, rh / 2));
  const half = thick / 2;
  const xs = Math.max(0, Math.floor(x0 - thick - 1));
  const ys = Math.max(0, Math.floor(y0 - thick - 1));
  const xe = Math.min(w - 1, Math.ceil(x0 + rw + thick + 1));
  const ye = Math.min(h - 1, Math.ceil(y0 + rh + thick + 1));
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
      const cov = d <= -0.5 ? 1 : clamp01(0.5 - d);
      blendRgb(buf, w, h, x, y, rgb, alpha * cov);
    }
  }
}

function drawCircle(buf, w, h, cx, cy, r, rgb, alpha, soft) {
  if (r <= 0 || alpha <= 0) return;
  const xs = Math.max(0, Math.floor(cx - r - 1));
  const ys = Math.max(0, Math.floor(cy - r - 1));
  const xe = Math.min(w - 1, Math.ceil(cx + r + 1));
  const ye = Math.min(h - 1, Math.ceil(cy + r + 1));
  for (let y = ys; y <= ye; y++) {
    for (let x = xs; x <= xe; x++) {
      const d = Math.hypot(x - cx, y - cy);
      if (d > r + 1) continue;
      let cov;
      if (soft) {
        const k = clamp01(1 - d / Math.max(1, r));
        cov = k * k;
      } else {
        const dist = d - r;
        cov = dist <= -0.5 ? 1 : clamp01(0.5 - dist);
      }
      blendRgb(buf, w, h, x, y, rgb, alpha * cov);
    }
  }
}

function drawCapsule(buf, w, h, x1, y1, x2, y2, radius, rgb, alpha) {
  const xs = Math.max(0, Math.floor(Math.min(x1, x2) - radius - 1));
  const ys = Math.max(0, Math.floor(Math.min(y1, y2) - radius - 1));
  const xe = Math.min(w - 1, Math.ceil(Math.max(x1, x2) + radius + 1));
  const ye = Math.min(h - 1, Math.ceil(Math.max(y1, y2) + radius + 1));
  const vx = x2 - x1;
  const vy = y2 - y1;
  const len2 = vx * vx + vy * vy || 1;
  for (let y = ys; y <= ye; y++) {
    for (let x = xs; x <= xe; x++) {
      const t = clamp01(((x - x1) * vx + (y - y1) * vy) / len2);
      const dist = Math.hypot(x - (x1 + vx * t), y - (y1 + vy * t)) - radius;
      if (dist > 1) continue;
      const cov = dist <= -0.5 ? 1 : clamp01(0.5 - dist);
      blendRgb(buf, w, h, x, y, rgb, alpha * cov);
    }
  }
}

function drawTriangle(buf, w, h, ax, ay, bx, by, cx, cy, rgb, alpha) {
  const xs = Math.max(0, Math.floor(Math.min(ax, bx, cx)));
  const ys = Math.max(0, Math.floor(Math.min(ay, by, cy)));
  const xe = Math.min(w - 1, Math.ceil(Math.max(ax, bx, cx)));
  const ye = Math.min(h - 1, Math.ceil(Math.max(ay, by, cy)));
  const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
  if (Math.abs(area) < 0.05) return;
  const sign = area > 0 ? 1 : -1;
  for (let y = ys; y <= ye; y++) {
    for (let x = xs; x <= xe; x++) {
      const e1 = ((bx - ax) * (y - ay) - (by - ay) * (x - ax)) * sign;
      const e2 = ((cx - bx) * (y - by) - (cy - by) * (x - bx)) * sign;
      const e3 = ((ax - cx) * (y - cy) - (ay - cy) * (x - cx)) * sign;
      if (e1 >= 0 && e2 >= 0 && e3 >= 0) {
        blendRgb(buf, w, h, x, y, rgb, alpha);
      }
    }
  }
}

const SAFE_ZONES = Object.freeze({
  hookBanner: Object.freeze({ yMin: 0, yMax: 364 }),
  stepBar: Object.freeze({ yMin: 376, yMax: 454 }),
  bodyText: Object.freeze({ yMin: 472, yMax: 652 }),
  cardStage: Object.freeze({ yMin: 670, yMax: 1068 }),
  subtitleCorridor: Object.freeze({ yMin: 1106, yMax: 1272 }),
  bottomLabel: Object.freeze({ yMin: 1308, yMax: 1358 }),
  progressBar: Object.freeze({ yMin: 1384, yMax: 1408 })
});

function drawPolygon(buf, w, h, pts, rgb, alpha) {
  if (!Array.isArray(pts) || pts.length < 3) return;
  let minX = w, minY = h, maxX = 0, maxY = 0;
  for (const p of pts) {
    if (p[0] < minX) minX = p[0];
    if (p[0] > maxX) maxX = p[0];
    if (p[1] < minY) minY = p[1];
    if (p[1] > maxY) maxY = p[1];
  }
  const xs = Math.max(0, Math.floor(minX));
  const ys = Math.max(0, Math.floor(minY));
  const xe = Math.min(w - 1, Math.ceil(maxX));
  const ye = Math.min(h - 1, Math.ceil(maxY));
  for (let y = ys; y <= ye; y++) {
    for (let x = xs; x <= xe; x++) {
      let inside = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const xi = pts[i][0], yi = pts[i][1];
        const xj = pts[j][0], yj = pts[j][1];
        if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / ((yj - yi) || 1e-6) + xi)) {
          inside = !inside;
        }
      }
      if (inside) blendRgb(buf, w, h, x, y, rgb, alpha);
    }
  }
}

function drawHexagon(buf, w, h, cx, cy, r, rgb, alpha) {
  const pts = [];
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i - Math.PI / 6;
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  drawPolygon(buf, w, h, pts, rgb, alpha);
}

function drawEllipse(buf, w, h, cx, cy, rx, ry, rgb, alpha) {
  const xs = Math.max(0, Math.floor(cx - rx - 1));
  const xe = Math.min(w - 1, Math.ceil(cx + rx + 1));
  const ys = Math.max(0, Math.floor(cy - ry - 1));
  const ye = Math.min(h - 1, Math.ceil(cy + ry + 1));
  for (let y = ys; y <= ye; y++) {
    const ny = (y - cy) / Math.max(1, ry);
    for (let x = xs; x <= xe; x++) {
      const nx = (x - cx) / Math.max(1, rx);
      const d = Math.hypot(nx, ny);
      if (d > 1.04) continue;
      const cov = d <= 0.94 ? 1 : clamp01((1.04 - d) / 0.1);
      blendRgb(buf, w, h, x, y, rgb, alpha * cov);
    }
  }
}

function drawDrop(buf, w, h, cx, cy, r, rgb, alpha) {
  drawCircle(buf, w, h, cx, cy + r * 0.28, r, rgb, alpha, false);
  drawTriangle(buf, w, h, cx, cy - r * 1.35, cx - r * 0.94, cy + r * 0.12, cx + r * 0.94, cy + r * 0.12, rgb, alpha);
  drawCircle(buf, w, h, cx - r * 0.28, cy + r * 0.05, Math.max(2, r * 0.22), [255, 255, 255], alpha * 0.55, false);
}

/* ============================================================
   SAHNE ZEMİNİ + GÜVENLİ ALAN İSKELETİ (BİR KEZ ÇİZİLİR)
   ============================================================ */
function buildStaticBackdrop(bgRgb, accentRgb, secondaryRgb, blockIndex, totalBlocks) {
  const buf = Buffer.alloc(CANVAS_W * CANVAS_H * 3);
  const darker = bgRgb.map((c) => Math.max(0, c - 18));
  for (let y = 0; y < CANVAS_H; y++) {
    const t = y / (CANVAS_H - 1);
    const r = (bgRgb[0] * (1 - t) + darker[0] * t + 0.5) | 0;
    const g = (bgRgb[1] * (1 - t) + darker[1] * t + 0.5) | 0;
    const b = (bgRgb[2] * (1 - t) + darker[2] * t + 0.5) | 0;
    for (let x = 0; x < CANVAS_W; x++) {
      const idx = (y * CANVAS_W + x) * 3;
      buf[idx] = r;
      buf[idx + 1] = g;
      buf[idx + 2] = b;
    }
  }
  // İnce düzenli nokta dokusu
  for (let y = 190; y < CANVAS_H - 40; y += 24) {
    for (let x = 32; x < CANVAS_W - 32; x += 24) {
      drawCircle(buf, CANVAS_W, CANVAS_H, x, y, 1.2, accentRgb, 0.12, false);
    }
  }

  // Sabit üst kanca şeridinin (1080p y=0..364) ALTINDA güvenli sahne adım göstergesi (540p y=188..208 -> 1080p y=376..416)
  const count = Math.max(1, Math.min(14, Number(totalBlocks) || 5));
  const pillW = Math.min(28, Math.floor(270 / count) - 5);
  const gap = 6;
  const rowW = count * pillW + (count - 1) * gap;
  const sx = Math.round((CANVAS_W - rowW) / 2);
  drawRoundedRect(buf, CANVAS_W, CANVAS_H, sx - 14, 188, rowW + 28, 20, 10, [255, 255, 255], 0.86);
  for (let i = 0; i < count; i++) {
    const px = sx + i * (pillW + gap);
    const col = i < blockIndex ? secondaryRgb : i === blockIndex ? accentRgb : [203, 213, 225];
    drawRoundedRect(buf, CANVAS_W, CANVAS_H, px, 194, pillW, 8, 4, col, i === blockIndex ? 1 : 0.85);
  }

  // Alt güvenli alanda SADECE ASS altyazısı için ayrılmış koridor (540p y=553..636 -> 1080p y=1106..1272)
  drawRoundedRect(buf, CANVAS_W, CANVAS_H, 36, 553, 434, 83, 14, [15, 23, 42], 0.08);

  // Alt sürekli ilerleme çubuğu rayı (540p y=692 -> 1080p y=1384, altyazı ve alt etiketten tamamen ayrı)
  drawRoundedRect(buf, CANVAS_W, CANVAS_H, 42, 692, 426, 12, 6, [255, 255, 255], 0.88);
  drawRoundedBorder(buf, CANVAS_W, CANVAS_H, 42, 692, 426, 12, 6, 1.5, accentRgb, 0.35);

  return buf;
}

/* ============================================================
   HAREKETLİ VEKTÖR NESNE / KARAKTER / SİMGE KÜTÜPHANESİ (t bazlı)
   ============================================================ */
function matchMotifFromText(text) {
  const blob = String(text || '').toLowerCase();
  if (!blob) return '';
  if (/\b(car|cars|traffic|vehicle|road|lane|highway|brake|araba|araç|trafik|şerit|fren)\b/i.test(blob)) return 'traffic_scene';
  if (/\b(honeycomb|comb|hive|hexagon|petek|kovan|altıgen)\b/i.test(blob)) return 'honeycomb';
  if (/\b(bee|bees|honey|nectar|jar|arı|bal|nektar|kavanoz)\b/i.test(blob)) return 'bee_honey';
  if (/\b(shield|protect|bacteria|microbe|germ|spoil|acid|defense|barrier|immune|kalkan|koruma|bakteri|mikrop|asit|bozulma|savunma|bariyer)\b/i.test(blob)) return 'shield_protect';
  if (/\b(compare|comparison|myth|fact|vs|chart|graph|bar|percent|ratio|rank|column|karşılaştır|efsane|gerçek|grafik|sütun|yüzde|oran|sırala)\b/i.test(blob)) return 'comparison_bars';
  if (/\b(process|step|stage|timeline|ancient|egypt|pyramid|tomb|century|history|evolution|süreç|adım|aşama|zaman çizelgesi|antik|mısır|piramit|mezar|yüzyıl|tarih|köken)\b/i.test(blob)) return 'process_timeline';
  if (/\b(water|moisture|evaporat|sugar|crystal|drop|liquid|enzyme|chemistry|molecule|su|nem|buhar|şeker|kristal|damla|sıvı|enzim|kimya|molekül)\b/i.test(blob)) return 'water_molecule';
  if (/\b(eye|see|illusion|frequency|focus|attention|notice|filter|pattern|radar|vision|göz|gör|illüzyon|frekans|odak|dikkat|fark|filtre|kalıp|algı)\b/i.test(blob)) return 'eye_perception';
  if (/\b(brain|mind|neuron|memory|cognitive|beyin|zihin|nöron|hafıza|bilişsel)\b/i.test(blob)) return 'brain_signal';
  if (/\b(clock|time|timer|second|minute|hour|saat|zaman|saniye|dakika)\b/i.test(blob)) return 'clock_anim';
  if (/\b(idea|bulb|lightbulb|spark|insight|ampul|fikir|ilham)\b/i.test(blob)) return 'lightbulb';
  if (/\b(word|language|speech|persua|dialogue|quote|bubble|kelime|dil|ikna|iletişim|diyalog|balon|cümle)\b/i.test(blob)) return 'word_speech';
  if (/\b(wave|voice|sound|talk|hear|ses|konuşma|dalga|duy)\b/i.test(blob)) return 'sound_waves';
  if (/\b(headlight|lamp|flash|blink|far|ışık|yanıp)\b/i.test(blob)) return 'blinking_lights';
  if (/\b(arrow|point|direction|ok|yön)\b/i.test(blob)) return 'arrow';
  if (/\b(badge|check|cross|verified|rozet|onay|tik)\b/i.test(blob)) return 'badge';
  return '';
}

function classifyVisualMotif(el, block) {
  const item = el && typeof el === 'object' ? el : {};
  if (item.kind === 'character') return 'character';
  const elBlob = `${item.kind || ''} ${item.name || ''} ${item.state || ''} ${(item.motion && item.motion.action) || ''}`;
  const direct = matchMotifFromText(elBlob);
  if (direct) return direct;
  if (item.kind === 'arrow') return 'arrow';
  if (item.kind === 'badge') return 'badge';
  if (block && typeof block === 'object') {
    const ctxBlob = [
      block.visual_goal || '',
      (block.text_layers && block.text_layers.top_text) || '',
      (block.text_layers && block.text_layers.body_text) || '',
      block.narration_excerpt || ''
    ].join(' ');
    const contextual = matchMotifFromText(ctxBlob);
    if (contextual) return contextual;
  }
  return 'smart_emblem';
}

function resolveBlockIllustrations(block) {
  const rawElements = Array.isArray(block && block.elements) ? block.elements.filter((e) => e && typeof e === 'object') : [];
  const ctxBlob = [
    (block && block.visual_goal) || '',
    (block && block.text_layers && block.text_layers.top_text) || '',
    (block && block.text_layers && block.text_layers.body_text) || '',
    (block && block.narration_excerpt) || ''
  ].join(' ');
  const ctxMotif = matchMotifFromText(ctxBlob);

  // Eğer öğe listesi boşsa veya hepsi tekdüze soyut kaldıysa konuya uygun zengin sahne kur
  if (!rawElements.length) {
    const primary = ctxMotif || 'process_timeline';
    return [
      { kind: 'object', name: primary, position: 'center', _resolvedMotif: primary },
      { kind: 'badge', name: 'check', position: 'top_right', _resolvedMotif: 'badge' }
    ];
  }

  const mapped = rawElements.slice(0, 4).map((el, idx) => {
    const motif = classifyVisualMotif(el, idx === 0 ? block : null);
    return Object.assign({}, el, { _resolvedMotif: motif });
  });

  // Kartta hiç güçlü konu motifi yoksa, konudan çıkarılan ana çizimi merkeze ekle
  const hasRichMotif = mapped.some((m) => m._resolvedMotif !== 'smart_emblem' && m._resolvedMotif !== 'badge');
  if (!hasRichMotif && ctxMotif) {
    mapped[0]._resolvedMotif = ctxMotif;
  }

  // Konuma göre çakışmayı önleyen dengeli yatay yerleştirme
  if (mapped.length === 1 && !mapped[0].position) {
    mapped[0].position = 'center';
  } else if (mapped.length >= 2) {
    const slots = mapped.length === 2 ? ['left', 'right'] : ['left', 'center', 'right', 'top_right'];
    mapped.forEach((m, idx) => {
      if (!m.position || m.position === 'center') {
        m.position = slots[idx] || 'center';
      }
    });
  }
  return mapped;
}

/**
 * Çift şerit trafikte sıralanan araçlar + yanıp sönen farlar ve fren ışıkları (t ile canlı hareketli!).
 */
function drawTrafficAnimation(buf, stage, t, duration, el, accentRgb) {
  const { x, y, w, h } = stage;
  const win = parseTimingWindow(el.motion && el.motion.timing_sec, duration);
  const localT = clamp01((t - win.start) / Math.max(0.25, win.end - win.start));
  const enter = easeOutCubic(localT);

  // Çift şeritli asfalt yol zemini
  const roadX = x + 16;
  const roadY = y + Math.round(h * 0.24);
  const roadW = w - 32;
  const roadH = Math.round(h * 0.58);
  drawRoundedRect(buf, CANVAS_W, CANVAS_H, roadX, roadY, roadW, roadH, 14, [45, 55, 72], 0.96);
  // Yol kenar beyaz çizgileri
  drawRect(buf, CANVAS_W, CANVAS_H, roadX + 8, roadY + 6, roadW - 16, 3, [226, 232, 240], 0.85);
  drawRect(buf, CANVAS_W, CANVAS_H, roadX + 8, roadY + roadH - 9, roadW - 16, 3, [226, 232, 240], 0.85);

  // Orta çift şerit kesik çizgisi (hafif kayan hareketle yol akışı hissi)
  const midY = roadY + Math.round(roadH / 2) - 2;
  const dashShift = Math.round((t * 34) % 36);
  for (let dx = roadX + 12 - dashShift; dx < roadX + roadW - 18; dx += 36) {
    const sx = Math.max(roadX + 10, dx);
    const ex = Math.min(roadX + roadW - 10, dx + 20);
    if (ex > sx) drawRect(buf, CANVAS_W, CANVAS_H, sx, midY, ex - sx, 4, [250, 204, 21], 0.9);
  }

  // Çift şeride sırayla dizilen 6 araç (üst şeritte 3, alt şeritte 3)
  const laneTopY = roadY + Math.round(roadH * 0.14);
  const laneBotY = roadY + Math.round(roadH * 0.58);
  const carColors = [
    accentRgb,
    [239, 68, 68],
    [59, 130, 246],
    [16, 185, 129],
    [245, 158, 11],
    [139, 92, 246]
  ];
  const carW = 68;
  const carH = 30;
  const blinkWave = Math.sin(t * 9.5);
  const headlightsOn = blinkWave > -0.15;
  const brakeOn = Math.sin(t * 6.5 + 1.2) > -0.1;

  for (let lane = 0; lane < 2; lane++) {
    const cy = lane === 0 ? laneTopY : laneBotY;
    for (let k = 0; k < 3; k++) {
      const stagger = clamp01((enter - k * 0.14 - lane * 0.08) / 0.58);
      const e = easeOutCubic(stagger);
      const targetX = roadX + 26 + k * 108 + (lane === 1 ? 18 : 0);
      const startX = roadX - 75;
      const microDrift = Math.sin(t * 3.0 + k * 1.3 + lane) * 3.5;
      const cx = startX + (targetX - startX) * e + microDrift;
      if (cx + carW < roadX || cx > roadX + roadW) continue;

      const col = carColors[(lane * 3 + k) % carColors.length];
      // Araç gölgesi
      drawRoundedRect(buf, CANVAS_W, CANVAS_H, cx + 3, cy + 4, carW, carH, 8, [15, 23, 42], 0.45);
      // Araç gövdesi
      drawRoundedRect(buf, CANVAS_W, CANVAS_H, cx, cy, carW, carH, 8, col, 0.98);
      // Ön/arka cam
      drawRoundedRect(buf, CANVAS_W, CANVAS_H, cx + 16, cy + 5, 32, carH - 10, 4, [203, 232, 255], 0.88);
      // Yanıp sönen sarı ön farlar + üçgen ışık hüzmesi (sağ uç)
      const frontX = cx + carW;
      const flashAlpha = headlightsOn ? (0.78 + 0.22 * Math.abs(Math.sin(t * 10 + k))) : 0.22;
      drawTriangle(buf, CANVAS_W, CANVAS_H, frontX, cy + 7, frontX + 34, cy - 3, frontX + 34, cy + 16, [254, 240, 138], flashAlpha * 0.42);
      drawTriangle(buf, CANVAS_W, CANVAS_H, frontX, cy + carH - 7, frontX + 34, cy + carH - 16, frontX + 34, cy + carH + 3, [254, 240, 138], flashAlpha * 0.42);
      drawCircle(buf, CANVAS_W, CANVAS_H, frontX + 10, cy + 7, 13, [254, 240, 138], flashAlpha * 0.7, true);
      drawCircle(buf, CANVAS_W, CANVAS_H, frontX + 10, cy + carH - 7, 13, [254, 240, 138], flashAlpha * 0.7, true);
      drawCircle(buf, CANVAS_W, CANVAS_H, frontX - 2, cy + 7, 3.8, [255, 251, 235], flashAlpha, false);
      drawCircle(buf, CANVAS_W, CANVAS_H, frontX - 2, cy + carH - 7, 3.8, [255, 251, 235], flashAlpha, false);

      // Kırmızı arka fren lambaları (sol uç)
      const brakeAlpha = brakeOn ? 0.92 : 0.35;
      drawCircle(buf, CANVAS_W, CANVAS_H, cx - 5, cy + 7, 9, [239, 68, 68], brakeAlpha * 0.5, true);
      drawCircle(buf, CANVAS_W, CANVAS_H, cx - 5, cy + carH - 7, 9, [239, 68, 68], brakeAlpha * 0.5, true);
      drawCircle(buf, CANVAS_W, CANVAS_H, cx + 1, cy + 7, 2.8, [254, 202, 202], brakeAlpha, false);
      drawCircle(buf, CANVAS_W, CANVAS_H, cx + 1, cy + carH - 7, 2.8, [254, 202, 202], brakeAlpha, false);
    }
  }
}

function drawBrainAnimation(buf, cx, cy, t, accentRgb) {
  const pulse = 1 + 0.04 * Math.sin(t * 3.8);
  const r = 46 * pulse;
  drawCircle(buf, CANVAS_W, CANVAS_H, cx, cy, r + 24, accentRgb, 0.18, true);
  drawCircle(buf, CANVAS_W, CANVAS_H, cx - 22, cy - 6, r * 0.72, accentRgb, 0.88, false);
  drawCircle(buf, CANVAS_W, CANVAS_H, cx + 22, cy - 6, r * 0.72, accentRgb, 0.88, false);
  drawCircle(buf, CANVAS_W, CANVAS_H, cx - 14, cy + 16, r * 0.55, accentRgb, 0.88, false);
  drawCircle(buf, CANVAS_W, CANVAS_H, cx + 14, cy + 16, r * 0.55, accentRgb, 0.88, false);
  // Hareketli nöral parıltılar
  for (let i = 0; i < 4; i++) {
    const ang = t * 2.8 + i * 1.57;
    const sx = cx + Math.cos(ang) * 26;
    const sy = cy + Math.sin(ang) * 18;
    drawCircle(buf, CANVAS_W, CANVAS_H, sx, sy, 8, [254, 240, 138], 0.85, true);
    drawCircle(buf, CANVAS_W, CANVAS_H, sx, sy, 3.2, [255, 255, 255], 0.98, false);
  }
}

function drawClockAnimation(buf, cx, cy, t, accentRgb) {
  drawCircle(buf, CANVAS_W, CANVAS_H, cx, cy, 48, [255, 255, 255], 0.95, false);
  drawRoundedBorder(buf, CANVAS_W, CANVAS_H, cx - 48, cy - 48, 96, 96, 48, 5, accentRgb, 0.95);
  const secAng = -Math.PI / 2 + t * 2.2;
  const minAng = -Math.PI / 2 + t * 0.45;
  drawCapsule(buf, CANVAS_W, CANVAS_H, cx, cy, cx + Math.cos(minAng) * 26, cy + Math.sin(minAng) * 26, 3.2, [30, 41, 59], 0.95);
  drawCapsule(buf, CANVAS_W, CANVAS_H, cx, cy, cx + Math.cos(secAng) * 36, cy + Math.sin(secAng) * 36, 2.2, accentRgb, 0.98);
  drawCircle(buf, CANVAS_W, CANVAS_H, cx, cy, 5, accentRgb, 1, false);
}

function drawLightbulbAnimation(buf, cx, cy, t, accentRgb) {
  const glow = 0.55 + 0.35 * Math.sin(t * 5.2);
  drawCircle(buf, CANVAS_W, CANVAS_H, cx, cy - 8, 56, [254, 240, 138], glow * 0.55, true);
  drawCircle(buf, CANVAS_W, CANVAS_H, cx, cy - 10, 30, [250, 204, 21], 0.96, false);
  drawRoundedRect(buf, CANVAS_W, CANVAS_H, cx - 14, cy + 16, 28, 16, 5, [100, 116, 139], 0.95);
  for (let i = 0; i < 6; i++) {
    const ang = -Math.PI + (i / 5) * Math.PI;
    const r0 = 38;
    const r1 = 48 + 5 * Math.sin(t * 6 + i);
    drawCapsule(buf, CANVAS_W, CANVAS_H, cx + Math.cos(ang) * r0, cy - 10 + Math.sin(ang) * r0, cx + Math.cos(ang) * r1, cy - 10 + Math.sin(ang) * r1, 2.5, accentRgb, glow);
  }
}

function drawSoundWavesAnimation(buf, cx, cy, t, accentRgb) {
  for (let i = -3; i <= 3; i++) {
    const bh = 14 + Math.round(34 * Math.abs(Math.sin(t * 5.5 + i * 0.75)));
    drawRoundedRect(buf, CANVAS_W, CANVAS_H, cx + i * 16 - 4, cy - bh / 2, 8, bh, 4, accentRgb, 0.92);
  }
}

function drawArrowAnimation(buf, cx, cy, t, direction, accentRgb) {
  const shift = Math.sin(t * 4.2) * 14;
  const dx = direction === 'left' ? -shift : direction === 'right' ? shift : 0;
  const dy = direction === 'up' ? -shift : direction === 'down' ? shift : 0;
  const x0 = cx - 38 + dx;
  const x1 = cx + 32 + dx;
  const yy = cy + dy;
  drawCapsule(buf, CANVAS_W, CANVAS_H, x0, yy, x1, yy, 5.5, accentRgb, 0.96);
  drawTriangle(buf, CANVAS_W, CANVAS_H, x1 + 14, yy, x1 - 6, yy - 15, x1 - 6, yy + 15, accentRgb, 0.98);
}

function drawBadgeAnimation(buf, cx, cy, t, accentRgb) {
  const s = easeOutBack(clamp01((t - 0.15) / 0.45));
  const r = Math.max(4, 26 * s);
  drawCircle(buf, CANVAS_W, CANVAS_H, cx, cy, r + 10, accentRgb, 0.25, true);
  drawCircle(buf, CANVAS_W, CANVAS_H, cx, cy, r, accentRgb, 0.98, false);
  if (s > 0.5) {
    drawCapsule(buf, CANVAS_W, CANVAS_H, cx - 10, cy + 1, cx - 2, cy + 9, 3, [255, 255, 255], 0.98);
    drawCapsule(buf, CANVAS_W, CANVAS_H, cx - 2, cy + 9, cx + 12, cy - 8, 3, [255, 255, 255], 0.98);
  }
}

/**
 * Tutarlı, göz kırpan ve nefes alan vektör karakter (540x960 ölçekli).
 */
function drawAnimatedCharacter(buf, cx, cy, t, shirtRgb) {
  const bob = Math.sin(t * 2.8) * 4.5;
  const y = cy + bob;
  const blink = (t % 2.6) > 2.46;
  const skin = [246, 206, 178];
  const hair = [30, 41, 59];

  // Zemin gölgesi
  drawCircle(buf, CANVAS_W, CANVAS_H, cx, cy + 84, 42, [15, 23, 42], 0.16, true);
  // Gövde
  drawRoundedRect(buf, CANVAS_W, CANVAS_H, cx - 44, y + 26, 88, 56, 26, shirtRgb, 0.98);
  // Yaka
  drawTriangle(buf, CANVAS_W, CANVAS_H, cx - 14, y + 26, cx + 14, y + 26, cx, y + 46, [255, 255, 255], 0.9);
  // Boyun
  drawRoundedRect(buf, CANVAS_W, CANVAS_H, cx - 10, y + 12, 20, 20, 8, [226, 178, 146], 0.98);
  // Kafa
  drawCircle(buf, CANVAS_W, CANVAS_H, cx, y - 16, 34, skin, 0.99, false);
  // Saç
  drawRoundedRect(buf, CANVAS_W, CANVAS_H, cx - 35, y - 52, 70, 26, 14, hair, 0.99);
  // Gözler (doğal göz kırpma!)
  if (blink) {
    drawCapsule(buf, CANVAS_W, CANVAS_H, cx - 18, y - 16, cx - 8, y - 16, 1.8, hair, 0.95);
    drawCapsule(buf, CANVAS_W, CANVAS_H, cx + 8, y - 16, cx + 18, y - 16, 1.8, hair, 0.95);
  } else {
    drawCircle(buf, CANVAS_W, CANVAS_H, cx - 13, y - 16, 4.5, [255, 255, 255], 0.98, false);
    drawCircle(buf, CANVAS_W, CANVAS_H, cx + 13, y - 16, 4.5, [255, 255, 255], 0.98, false);
    drawCircle(buf, CANVAS_W, CANVAS_H, cx - 12, y - 16, 2.5, hair, 0.98, false);
    drawCircle(buf, CANVAS_W, CANVAS_H, cx + 14, y - 16, 2.5, hair, 0.98, false);
  }
  // Konuşan / gülümseyen ağız
  const talkOpen = 2 + 2.5 * Math.abs(Math.sin(t * 7.5));
  drawRoundedRect(buf, CANVAS_W, CANVAS_H, cx - 9, y - 2, 18, talkOpen + 2, 3, hair, 0.9);
  // Hareketli işaret eden el
  const handY = y + 36 + Math.sin(t * 4.2) * 5;
  drawCapsule(buf, CANVAS_W, CANVAS_H, cx + 38, y + 50, cx + 58, handY, 8, shirtRgb, 0.98);
  drawCircle(buf, CANVAS_W, CANVAS_H, cx + 62, handY - 4, 10, skin, 0.99, false);
}

/**
 * Arı + altın bal kavanozu + düşen bal damlası animasyonu.
 */
function drawBeeHoneyAnimation(buf, cx, cy, t, accentRgb) {
  const gold = [245, 158, 11];
  const amber = [217, 119, 6];
  const dark = [30, 41, 59];

  // Altın bal kavanozu (sağda)
  const jx = cx + 26;
  const jy = cy + 6;
  drawCircle(buf, CANVAS_W, CANVAS_H, jx, jy + 32, 34, gold, 0.2, true);
  drawRoundedRect(buf, CANVAS_W, CANVAS_H, jx - 26, jy - 18, 52, 56, 14, [254, 243, 199], 0.96);
  drawRoundedRect(buf, CANVAS_W, CANVAS_H, jx - 22, jy - 6, 44, 40, 10, gold, 0.95);
  drawRoundedRect(buf, CANVAS_W, CANVAS_H, jx - 22, jy + 14, 44, 20, 8, amber, 0.85);
  // Kavanoz kapağı ve cam yansıması
  drawRoundedRect(buf, CANVAS_W, CANVAS_H, jx - 22, jy - 28, 44, 12, 5, [146, 64, 14], 0.96);
  drawRoundedRect(buf, CANVAS_W, CANVAS_H, jx - 16, jy - 12, 6, 32, 3, [255, 255, 255], 0.52);

  // Düşen altın bal damlası
  const dropPhase = (t * 0.95) % 1;
  const dy = jy - 36 + easeOutCubic(dropPhase) * 32;
  drawDrop(buf, CANVAS_W, CANVAS_H, jx - 42, dy, 10, gold, 0.96);
  if (dropPhase > 0.72) {
    const rip = (dropPhase - 0.72) / 0.28;
    drawEllipse(buf, CANVAS_W, CANVAS_H, jx - 42, jy + 8, 8 + rip * 16, 3 + rip * 4, gold, 0.5 * (1 - rip));
  }

  // Uçan çizgili vektör arı (solda)
  const bx = cx - 44 + Math.cos(t * 2.6) * 14;
  const by = cy - 16 + Math.sin(t * 4.4) * 10;
  const wingFlap = Math.sin(t * 26) * 5;
  // Uçuş kesikli izi
  for (let d = 1; d <= 3; d++) {
    drawCircle(buf, CANVAS_W, CANVAS_H, bx - 18 - d * 10, by + Math.sin(t * 4.4 - d * 0.6) * 6, 2.5, accentRgb, 0.45 - d * 0.1, false);
  }
  // Kanatlar
  drawEllipse(buf, CANVAS_W, CANVAS_H, bx - 4, by - 14 + wingFlap * 0.4, 11, 8, [224, 242, 254], 0.88);
  drawEllipse(buf, CANVAS_W, CANVAS_H, bx + 8, by - 13 - wingFlap * 0.4, 10, 7, [224, 242, 254], 0.82);
  // Arı gövdesi + siyah şeritler + göz + anten
  drawEllipse(buf, CANVAS_W, CANVAS_H, bx, by, 18, 12, [250, 204, 21], 0.98);
  drawRect(buf, CANVAS_W, CANVAS_H, bx - 8, by - 11, 5, 22, dark, 0.92);
  drawRect(buf, CANVAS_W, CANVAS_H, bx + 1, by - 11, 5, 22, dark, 0.92);
  drawCircle(buf, CANVAS_W, CANVAS_H, bx + 11, by - 2, 2.4, dark, 0.98, false);
  drawCapsule(buf, CANVAS_W, CANVAS_H, bx + 14, by - 8, bx + 20, by - 15, 1.5, dark, 0.9);
}

/**
 * Altıgen bal peteği kafesi (7 hücre sırayla altın nektarla dolar).
 */
function drawHoneycombAnimation(buf, cx, cy, t) {
  const r = 20;
  const dx = r * 1.82;
  const dy = r * 1.58;
  const cells = [
    [0, 0], [-dx, 0], [dx, 0],
    [-dx * 0.5, -dy], [dx * 0.5, -dy],
    [-dx * 0.5, dy], [dx * 0.5, dy]
  ];
  const wave = (t * 2.2) % cells.length;
  cells.forEach((off, idx) => {
    const hx = cx + off[0];
    const hy = cy + off[1];
    const dist = Math.abs(((idx - wave + cells.length) % cells.length));
    const lit = dist < 1.8 ? 1 : 0.45;
    drawHexagon(buf, CANVAS_W, CANVAS_H, hx, hy, r, [180, 83, 9], 0.9);
    drawHexagon(buf, CANVAS_W, CANVAS_H, hx, hy, r - 3, lit > 0.8 ? [251, 191, 36] : [245, 158, 11], 0.95);
    drawCircle(buf, CANVAS_W, CANVAS_H, hx - 5, hy - 5, 3.2, [255, 251, 235], 0.55 * lit, false);
  });
}

/**
 * Koruma kalkanı + seken bakteri/tehdit parçacıkları animasyonu.
 */
function drawShieldProtectAnimation(buf, cx, cy, t, accentRgb) {
  const pulse = 1 + 0.05 * Math.sin(t * 4.0);
  const s = 42 * pulse;
  drawCircle(buf, CANVAS_W, CANVAS_H, cx, cy, s + 22, accentRgb, 0.18, true);
  const outer = [
    [cx, cy - s * 1.05],
    [cx + s * 0.88, cy - s * 0.62],
    [cx + s * 0.78, cy + s * 0.25],
    [cx, cy + s * 1.08],
    [cx - s * 0.78, cy + s * 0.25],
    [cx - s * 0.88, cy - s * 0.62]
  ];
  const inner = outer.map(([px, py]) => [cx + (px - cx) * 0.82, cy + (py - cy) * 0.82]);
  drawPolygon(buf, CANVAS_W, CANVAS_H, outer, accentRgb, 0.96);
  drawPolygon(buf, CANVAS_W, CANVAS_H, inner, [255, 255, 255], 0.94);
  // Kalkan içi onay işareti
  drawCapsule(buf, CANVAS_W, CANVAS_H, cx - 14, cy + 2, cx - 3, cy + 13, 4.2, accentRgb, 0.98);
  drawCapsule(buf, CANVAS_W, CANVAS_H, cx - 3, cy + 13, cx + 17, cy - 11, 4.2, accentRgb, 0.98);
  // Kalkandan geri seken 4 mikro parçacık
  for (let i = 0; i < 4; i++) {
    const ph = (t * 1.4 + i * 0.25) % 1;
    const bounce = ph < 0.5 ? ph * 2 : (1 - ph) * 2;
    const side = i % 2 === 0 ? -1 : 1;
    const px = cx + side * (50 + (1 - bounce) * 34);
    const py = cy - 22 + Math.floor(i / 2) * 44;
    drawCircle(buf, CANVAS_W, CANVAS_H, px, py, 6, [239, 68, 68], 0.82, false);
    drawCircle(buf, CANVAS_W, CANVAS_H, px, py, 2.2, [254, 202, 202], 0.95, false);
  }
}

/**
 * Hareketli karşılaştırma sütun grafiği + yükselen trend oku.
 */
function drawComparisonBarsAnimation(buf, cx, cy, t, accentRgb, secondaryRgb) {
  const fill = easeOutCubic(clamp01((t - 0.08) / 0.75));
  const baseY = cy + 44;
  const startX = cx - 78;
  // Taban ekseni
  drawRoundedRect(buf, CANVAS_W, CANVAS_H, startX - 10, baseY, 176, 4, 2, [148, 163, 184], 0.9);
  const heights = [34, 58, 46, 86];
  const cols = [[148, 163, 184], secondaryRgb, [245, 158, 11], accentRgb];
  const tops = [];
  heights.forEach((mh, idx) => {
    const breath = 1 + 0.04 * Math.sin(t * 3.5 + idx);
    const bh = Math.max(10, Math.round(mh * fill * breath));
    const bx = startX + idx * 42;
    const by = baseY - bh;
    drawRoundedRect(buf, CANVAS_W, CANVAS_H, bx, by, 28, bh, 7, cols[idx], 0.95);
    tops.push([bx + 14, by - 10]);
  });
  // Üst trend çizgisi ve ok ucu
  for (let i = 0; i < tops.length - 1; i++) {
    drawCapsule(buf, CANVAS_W, CANVAS_H, tops[i][0], tops[i][1], tops[i + 1][0], tops[i + 1][1], 2.5, accentRgb, 0.85);
  }
  const last = tops[tops.length - 1];
  drawCircle(buf, CANVAS_W, CANVAS_H, last[0], last[1], 6, [250, 204, 21], 0.98, false);
}

/**
 * 3 adımlı yatay süreç / zaman çizelgesi akışı.
 */
function drawProcessTimelineAnimation(buf, cx, cy, t, accentRgb, secondaryRgb) {
  const leftX = cx - 105;
  const rightX = cx + 105;
  // Bağlantı rayı
  drawRoundedRect(buf, CANVAS_W, CANVAS_H, leftX, cy - 3, 210, 6, 3, [203, 213, 225], 0.95);
  const prog = (t * 0.55) % 1;
  const activeW = Math.max(12, Math.round(210 * prog));
  drawRoundedRect(buf, CANVAS_W, CANVAS_H, leftX, cy - 3, activeW, 6, 3, accentRgb, 0.95);
  // Akış kıvılcımı
  const sparkX = leftX + activeW;
  drawCircle(buf, CANVAS_W, CANVAS_H, sparkX, cy, 13, [250, 204, 21], 0.55, true);
  // 3 süreç düğümü ve yön okları
  const xs = [leftX, cx, rightX];
  xs.forEach((nx, i) => {
    const active = prog >= i * 0.34;
    const r = active ? 22 + Math.sin(t * 4 + i) * 2 : 18;
    drawCircle(buf, CANVAS_W, CANVAS_H, nx, cy, r + 8, active ? accentRgb : secondaryRgb, active ? 0.22 : 0.1, true);
    drawCircle(buf, CANVAS_W, CANVAS_H, nx, cy, r, active ? accentRgb : [226, 232, 240], 0.98, false);
    drawCircle(buf, CANVAS_W, CANVAS_H, nx, cy, r * 0.44, [255, 255, 255], 0.96, false);
    if (i < 2) {
      const mx = (xs[i] + xs[i + 1]) / 2;
      drawTriangle(buf, CANVAS_W, CANVAS_H, mx + 7, cy - 18, mx - 5, cy - 25, mx - 5, cy - 11, accentRgb, 0.82);
    }
  });
}

/**
 * Su / nem damlaları ve moleküler bağ animasyonu.
 */
function drawWaterMoleculeAnimation(buf, cx, cy, t, accentRgb) {
  const blue = [14, 165, 233];
  const bob = Math.sin(t * 3.2) * 5;
  // Merkez büyük damla
  drawCircle(buf, CANVAS_W, CANVAS_H, cx, cy + bob, 44, blue, 0.16, true);
  drawDrop(buf, CANVAS_W, CANVAS_H, cx, cy - 4 + bob, 26, blue, 0.94);
  // Yükselen buhar/molekül halkaları
  for (let i = 0; i < 3; i++) {
    const ang = t * 1.8 + i * ((Math.PI * 2) / 3);
    const ox = cx + Math.cos(ang) * 54;
    const oy = cy + Math.sin(ang) * 32;
    drawCapsule(buf, CANVAS_W, CANVAS_H, cx, cy + bob, ox, oy, 2, accentRgb, 0.38);
    drawCircle(buf, CANVAS_W, CANVAS_H, ox, oy, 11, i === 0 ? accentRgb : [56, 189, 248], 0.92, false);
    drawCircle(buf, CANVAS_W, CANVAS_H, ox - 3, oy - 3, 3, [255, 255, 255], 0.75, false);
  }
}

/**
 * Algı / odak gözü ve tarayan dikkat radarı animasyonu.
 */
function drawEyePerceptionAnimation(buf, cx, cy, t, accentRgb) {
  const scanX = Math.sin(t * 2.6) * 14;
  const blink = (t % 3.1) > 2.95;
  // Odak radar halkaları
  const ringR = 44 + ((t * 28) % 28);
  drawRoundedBorder(buf, CANVAS_W, CANVAS_H, cx - ringR, cy - ringR * 0.62, ringR * 2, ringR * 1.24, Math.round(ringR * 0.62), 2.2, accentRgb, 0.35);
  // Göz dış çerçevesi
  drawEllipse(buf, CANVAS_W, CANVAS_H, cx, cy, 62, blink ? 7 : 34, accentRgb, 0.92);
  if (!blink) {
    drawEllipse(buf, CANVAS_W, CANVAS_H, cx, cy, 54, 27, [255, 255, 255], 0.98);
    drawCircle(buf, CANVAS_W, CANVAS_H, cx + scanX, cy, 17, accentRgb, 0.96, false);
    drawCircle(buf, CANVAS_W, CANVAS_H, cx + scanX, cy, 8, [15, 23, 42], 0.98, false);
    drawCircle(buf, CANVAS_W, CANVAS_H, cx + scanX - 5, cy - 5, 3.5, [255, 255, 255], 0.95, false);
  }
  // Çevrede parlayan hedef noktaları
  for (let i = 0; i < 3; i++) {
    const a = t * 1.4 + i * 2.1;
    const tx = cx + Math.cos(a) * 76;
    const ty = cy + Math.sin(a) * 44;
    drawCircle(buf, CANVAS_W, CANVAS_H, tx, ty, 6.5, [250, 204, 21], 0.92, false);
  }
}

/**
 * Çift konuşma balonu ve canlı kelime/diyalog akışı animasyonu.
 */
function drawWordSpeechAnimation(buf, cx, cy, t, accentRgb, secondaryRgb) {
  const b1Y = cy - 22 + Math.sin(t * 3.1) * 4;
  const b2Y = cy + 16 + Math.cos(t * 3.1) * 4;
  // Sol balon
  drawRoundedRect(buf, CANVAS_W, CANVAS_H, cx - 84, b1Y - 22, 92, 42, 14, accentRgb, 0.95);
  drawTriangle(buf, CANVAS_W, CANVAS_H, cx - 64, b1Y + 18, cx - 48, b1Y + 18, cx - 72, b1Y + 32, accentRgb, 0.95);
  // Sağ balon
  drawRoundedRect(buf, CANVAS_W, CANVAS_H, cx - 6, b2Y - 20, 92, 42, 14, secondaryRgb, 0.95);
  drawTriangle(buf, CANVAS_W, CANVAS_H, cx + 52, b2Y + 20, cx + 68, b2Y + 20, cx + 74, b2Y + 34, secondaryRgb, 0.95);
  // Balon içi canlı konuşma satırları
  const w1 = 28 + Math.round(32 * (0.5 + 0.5 * Math.sin(t * 4.5)));
  const w2 = 28 + Math.round(32 * (0.5 + 0.5 * Math.cos(t * 4.5)));
  drawRoundedRect(buf, CANVAS_W, CANVAS_H, cx - 70, b1Y - 8, w1, 6, 3, [255, 255, 255], 0.92);
  drawRoundedRect(buf, CANVAS_W, CANVAS_H, cx - 70, b1Y + 4, 48, 6, 3, [255, 255, 255], 0.65);
  drawRoundedRect(buf, CANVAS_W, CANVAS_H, cx + 8, b2Y - 6, w2, 6, 3, [255, 255, 255], 0.92);
  drawRoundedRect(buf, CANVAS_W, CANVAS_H, cx + 8, b2Y + 6, 44, 6, 3, [255, 255, 255], 0.65);
}

/**
 * Zengin diyagram amblemi (hiçbir sahne boş veya tek bir kare kalmaz).
 */
function drawSmartDiagramAnimation(buf, cx, cy, t, accentRgb, secondaryRgb) {
  const r = 38 + Math.sin(t * 3.0) * 3;
  drawCircle(buf, CANVAS_W, CANVAS_H, cx, cy, r + 20, accentRgb, 0.16, true);
  drawRoundedBorder(buf, CANVAS_W, CANVAS_H, cx - r, cy - r, r * 2, r * 2, r, 3, accentRgb, 0.55);
  // 3 yörüngeli uydu düğümü ve bağlantı ışınları
  for (let i = 0; i < 3; i++) {
    const a = t * 1.7 + i * ((Math.PI * 2) / 3);
    const sx = cx + Math.cos(a) * (r + 10);
    const sy = cy + Math.sin(a) * (r + 10);
    drawCapsule(buf, CANVAS_W, CANVAS_H, cx, cy, sx, sy, 2.2, accentRgb, 0.45);
    drawCircle(buf, CANVAS_W, CANVAS_H, sx, sy, 9.5, i === 0 ? [250, 204, 21] : secondaryRgb, 0.95, false);
  }
  // Merkez parlak elmas çekirdek
  const d = 18;
  drawPolygon(buf, CANVAS_W, CANVAS_H, [[cx, cy - d], [cx + d, cy], [cx, cy + d], [cx - d, cy]], accentRgb, 0.96);
  drawCircle(buf, CANVAS_W, CANVAS_H, cx, cy, 6, [255, 255, 255], 0.95, false);
}

/* ============================================================
   SAHNE YERLEŞİMİ & KELİME BAZLI VURGU HESAPLAYICI (ZERO OVERLAP)
   ============================================================ */
function computeStageGeometry(block) {
  const zone = (block.layout && block.layout.zone) || 'center';
  // 540x960 koordinatları (x=38..472 => 1080p x=76..944, sağ 136px güvenli!)
  // Sabit üst kanca şeridi (1080p y=0..364) ve üst adım/başlık (y=376..454) KESİNLİKLE korunur!
  // Altyazı koridoru (540p y=553..636 => 1080p y=1106..1272) ve alt etiket (y=1308..1358) KESİNLİKLE korunur!
  if (zone === 'top') {
    return {
      cardBox: { x: 38, y: 237, w: 434, h: 196 },
      textBox1080: { x: 86, y: 896, maxW: 850, maxChars: 30, maxLines: 3 }
    };
  }
  if (zone === 'bottom') {
    return {
      cardBox: { x: 38, y: 335, w: 434, h: 199 },
      textBox1080: { x: 86, y: 474, maxW: 850, maxChars: 30, maxLines: 3 }
    };
  }
  // center / split / full_stage
  return {
    cardBox: { x: 38, y: 335, w: 434, h: 199 },
    textBox1080: { x: 86, y: 474, maxW: 850, maxChars: 30, maxLines: 3 }
  };
}

function charAdvanceFactor(ch) {
  if (' iljtfrI.,:;\'!|1ı'.includes(ch)) return 0.34;
  if (' mwMWGOQD@#%&'.includes(ch)) return 0.82;
  if (ch === ' ') return 0.30;
  return 0.59;
}

function estimateWordWidthPx(word, fontSize) {
  let sum = 0;
  for (const ch of String(word || '')) sum += charAdvanceFactor(ch);
  return Math.max(fontSize * 0.4, Math.round(sum * fontSize));
}

function normalizeToken(word) {
  return String(word || '').toLowerCase().replace(/[^0-9a-zçğıöşü]+/gi, '');
}

/**
 * Seslendirme süreleri ve kelime zaman damgalarına (sceneAudio[]) göre
 * Görsel Hikâye Senaryosundaki tüm zaman dilimlerini, geçişleri ve kelime vurgularını
 * konuşma akışıyla birebir hizalar (kopma veya kayma oluşmaz).
 */
function alignStoryboardToAudio(storyboard, sceneAudio, opts) {
  const options = opts || {};
  const srcBlocks = Array.isArray(storyboard && storyboard.blocks) ? storyboard.blocks : [];
  if (!srcBlocks.length) {
    return { storyboard, aligned: false, totalDuration: 0, syncedHighlightsCount: 0, method: 'empty' };
  }

  const audioList = Array.isArray(sceneAudio) ? sceneAudio.filter(Boolean) : [];
  const sceneWindows = [];
  const globalWords = [];
  let cursor = 0;
  audioList.forEach((audio, idx) => {
    const dur = Math.max(0, Number(audio && audio.duration) || 0);
    sceneWindows.push({ index: idx, start: cursor, end: cursor + dur, duration: dur });
    const words = Array.isArray(audio && audio.words) ? audio.words : [];
    words.forEach((w) => {
      const raw = String((w && w.word) || '').trim();
      const norm = normalizeToken(raw);
      const ws = cursor + Math.max(0, Number(w && w.start) || 0);
      const we = cursor + Math.max(Number(w && w.start) || 0, Number(w && w.end) || (Number(w && w.start) || 0) + 0.12);
      if (raw) {
        globalWords.push({ word: raw, norm, start: ws, end: we, sceneIndex: idx });
      }
    });
    cursor += dur;
  });

  const rawDurs = srcBlocks.map((b) => Math.max(0.6, Number(b.duration_sec || ((Number(b.end_sec) || 0) - (Number(b.start_sec) || 0))) || 2.5));
  const rawSum = rawDurs.reduce((a, b) => a + b, 0) || 1;
  const totalAudioDur = cursor > 0.5
    ? Math.round(cursor * 1000) / 1000
    : (Number(options.targetDuration) > 0.5 ? Math.round(Number(options.targetDuration) * 1000) / 1000 : Math.round(rawSum * 1000) / 1000);

  let intervals = null;
  let method = 'proportional';

  // 1) Sahne sayısı ile blok sayısı birebir aynıysa her bloğu ilgili seslendirme sahnesine kilitle
  if (sceneWindows.length && sceneWindows.length === srcBlocks.length && cursor > 0.5) {
    intervals = sceneWindows.map((win) => ({
      start: win.start,
      end: win.end,
      duration: Math.max(0.6, win.duration)
    }));
    method = 'scene_exact';
  }

  // 2) Bloklarda scene_index tanımlıysa her sahne penceresini kendi bloklarına orantılı böl
  if (!intervals && sceneWindows.length && cursor > 0.5 && srcBlocks.every((b) => Number.isInteger(Number(b.scene_index)))) {
    const grouped = new Map();
    srcBlocks.forEach((b, i) => {
      const sIdx = Math.max(0, Math.min(sceneWindows.length - 1, Number(b.scene_index)));
      if (!grouped.has(sIdx)) grouped.set(sIdx, []);
      grouped.get(sIdx).push(i);
    });
    if (grouped.size >= Math.min(2, sceneWindows.length)) {
      intervals = new Array(srcBlocks.length);
      for (const [sIdx, idxs] of grouped.entries()) {
        const win = sceneWindows[sIdx];
        const sumLocal = idxs.reduce((a, idx) => a + rawDurs[idx], 0) || 1;
        let localCur = win.start;
        idxs.forEach((bIdx, pos) => {
          const share = pos === idxs.length - 1 ? Math.max(0.4, win.end - localCur) : Math.max(0.4, (win.duration * rawDurs[bIdx]) / sumLocal);
          intervals[bIdx] = { start: localCur, end: Math.min(win.end, localCur + share), duration: share };
          localCur += share;
        });
      }
      if (intervals.every(Boolean)) method = 'scene_grouped';
      else intervals = null;
    }
  }

  // 3) Farklı blok sayısında kelime eşleştirme (spoken word anchor) ile hizala
  if (!intervals && globalWords.length >= srcBlocks.length && cursor > 0.5) {
    const anchors = [0];
    let searchFrom = 0;
    let matchedCount = 1;
    for (let i = 1; i < srcBlocks.length; i++) {
      const b = srcBlocks[i] || {};
      const phrase = String(
        b.narration_excerpt ||
        (b.text_layers && (b.text_layers.spoken_line || b.text_layers.body_text)) ||
        ''
      );
      const tokens = phrase.split(/\s+/).map(normalizeToken).filter((t) => t.length >= 2);
      let foundIdx = -1;
      if (tokens.length) {
        const maxLook = Math.min(globalWords.length - 1, searchFrom + Math.max(18, Math.ceil((globalWords.length / srcBlocks.length) * 2.4)));
        // 2 kelimelik tam eşleşme öncelikli
        if (tokens.length >= 2) {
          for (let j = searchFrom + 1; j <= maxLook - 1; j++) {
            if (globalWords[j].norm === tokens[0] && globalWords[j + 1].norm === tokens[1]) {
              foundIdx = j;
              break;
            }
          }
        }
        // Tek güçlü kelime eşleşmesi (>= 3 harf)
        if (foundIdx < 0) {
          const keyTok = tokens.find((t) => t.length >= 3) || tokens[0];
          for (let j = searchFrom + 1; j <= maxLook; j++) {
            if (globalWords[j].norm === keyTok) {
              foundIdx = j;
              break;
            }
          }
        }
      }
      if (foundIdx > searchFrom) {
        anchors.push(globalWords[foundIdx].start);
        searchFrom = foundIdx;
        matchedCount++;
      } else {
        anchors.push(null);
      }
    }
    if (matchedCount >= Math.ceil(srcBlocks.length * 0.5)) {
      // Eşleşmeyen ara blokları komşu çapalar arasında doğrusal doldur
      for (let i = 1; i < anchors.length; i++) {
        if (anchors[i] != null) continue;
        let nextKnown = i + 1;
        while (nextKnown < anchors.length && anchors[nextKnown] == null) nextKnown++;
        const prevT = anchors[i - 1];
        const nextT = nextKnown < anchors.length ? anchors[nextKnown] : totalAudioDur;
        const step = (nextT - prevT) / (nextKnown - (i - 1));
        anchors[i] = prevT + step;
      }
      // Monotonluk ve minimum süre (0.6s) garantisi
      const minDur = Math.min(0.6, totalAudioDur / Math.max(1, srcBlocks.length));
      for (let i = 1; i < anchors.length; i++) {
        const minAllowed = anchors[i - 1] + minDur;
        const maxAllowed = totalAudioDur - (anchors.length - i) * minDur;
        anchors[i] = Math.max(minAllowed, Math.min(maxAllowed, anchors[i]));
      }
      intervals = anchors.map((st, idx) => {
        const en = idx === anchors.length - 1 ? totalAudioDur : anchors[idx + 1];
        return { start: st, end: en, duration: Math.max(0.4, en - st) };
      });
      method = 'word_anchor';
    }
  }

  // 4) Güvenli orantılı dağıtım (toplam ses süresiyle 0 sapma)
  if (!intervals) {
    let run = 0;
    intervals = rawDurs.map((d, idx) => {
      const share = idx === rawDurs.length - 1
        ? Math.max(0.4, totalAudioDur - run)
        : Math.max(0.4, (d / rawSum) * totalAudioDur);
      const out = { start: run, end: Math.min(totalAudioDur, run + share), duration: share };
      run += share;
      return out;
    });
    method = cursor > 0.5 ? 'audio_proportional' : 'storyboard_duration';
  }

  let syncedHighlightsCount = 0;
  const alignedBlocks = srcBlocks.map((b, idx) => {
    const iv = intervals[idx];
    const startSec = Math.round(iv.start * 1000) / 1000;
    const endSec = Math.round(iv.end * 1000) / 1000;
    const durSec = Math.max(0.5, Math.round((endSec - startSec) * 1000) / 1000);
    const oldDur = rawDurs[idx] || durSec;
    const scaleRatio = durSec / Math.max(0.2, oldDur);

    // Blok zaman penceresine düşen seslendirme kelimelerini yerel zamana çevir
    const blockWordTimings = globalWords
      .filter((w) => {
        const mid = (w.start + w.end) * 0.5;
        return mid >= startSec - 0.08 && mid <= endSec + 0.08;
      })
      .map((w) => ({
        word: w.word,
        norm: w.norm,
        localStart: Math.max(0, Math.round((w.start - startSec) * 1000) / 1000),
        localEnd: Math.max(0, Math.round((w.end - startSec) * 1000) / 1000)
      }));

    if (blockWordTimings.length && b.emphasis && Array.isArray(b.emphasis.highlight_words)) {
      const wtSet = new Set(blockWordTimings.map((wt) => wt.norm));
      for (const hw of b.emphasis.highlight_words) {
        if (wtSet.has(normalizeToken(hw))) syncedHighlightsCount++;
      }
    }

    // Öğelerin motion.timing_sec aralıklarını hizalanmış blok süresine orantıla
    const elements = Array.isArray(b.elements)
      ? b.elements.map((el) => {
        if (!el || typeof el !== 'object') return el;
        const motion = el.motion && typeof el.motion === 'object' ? Object.assign({}, el.motion) : el.motion;
        if (motion && typeof motion === 'object' && motion.timing_sec) {
          const oldWin = parseTimingWindow(motion.timing_sec, oldDur);
          const ns = Math.max(0, Math.min(durSec - 0.1, oldWin.start * scaleRatio));
          const ne = Math.max(ns + 0.15, Math.min(durSec, oldWin.end * scaleRatio));
          motion.timing_sec = `${ns.toFixed(2)}-${ne.toFixed(2)}`;
        }
        return Object.assign({}, el, { motion });
      })
      : [];

    return Object.assign({}, b, {
      index: idx,
      start_sec: startSec,
      end_sec: endSec,
      duration_sec: durSec,
      word_timings: blockWordTimings,
      elements
    });
  });

  const alignedStoryboard = Object.assign({}, storyboard, {
    total_duration_sec: totalAudioDur,
    audio_sync: {
      aligned: cursor > 0.5,
      method,
      total_duration_sec: totalAudioDur,
      synced_highlights: syncedHighlightsCount,
      block_count: alignedBlocks.length
    },
    blocks: alignedBlocks
  });

  return {
    storyboard: alignedStoryboard,
    aligned: cursor > 0.5,
    totalDuration: totalAudioDur,
    syncedHighlightsCount,
    method
  };
}

/**
 * Metni satırlara böler ve metin içindeki her kelimenin kesin (x, y) konumu ile
 * Gemini'nin seçtiği `emphasis.highlight_words` vurgusunu hesaplar.
 * Blokta seslendirme kelime zamanları (`word_timings`) varsa vurgu anını konuşma anına kilitler.
 */
function layoutHighlightedWords(block, textBox1080) {
  const text = (block.text_layers && (block.text_layers.body_text || block.text_layers.spoken_line)) || '';
  const typo = block.typography || {};
  const emp = block.emphasis || {};
  const hlSet = new Set((emp.highlight_words || []).map(normalizeToken).filter(Boolean));
  const wordTimings = Array.isArray(block.word_timings) ? block.word_timings : [];
  const blockDur = Math.max(0.6, Number(block.duration_sec || ((Number(block.end_sec) || 0) - (Number(block.start_sec) || 0))) || 2.5);
  const fontSize = Math.max(24, Math.min(34, Number(typo.title_size) || 32));
  const lineH = Math.round(fontSize * 1.56);
  const lines = wrapLines(text, textBox1080.maxChars || 30, textBox1080.maxLines || 3);
  const spaceW = Math.round(fontSize * 0.48);

  const tokens = [];
  let hlOrder = 0;
  let timingCursor = 0;
  lines.forEach((line, lineIdx) => {
    const words = line.split(/\s+/).filter(Boolean);
    const meta = words.map((w) => {
      const norm = normalizeToken(w);
      const isHighlighted = Boolean(norm && hlSet.has(norm));
      return { word: w, norm, isHighlighted, wPx: estimateWordWidthPx(w, fontSize), pad: isHighlighted ? 12 : 0 };
    });
    const totalLineW = meta.reduce((a, m) => a + m.wPx + m.pad * 2, 0) + Math.max(0, words.length - 1) * spaceW;
    let cursorX = typo.alignment === 'left'
      ? textBox1080.x
      : Math.max(textBox1080.x, Math.round(textBox1080.x + (textBox1080.maxW - totalLineW) / 2));
    const y = textBox1080.y + lineIdx * lineH;

    meta.forEach((m) => {
      cursorX += m.pad;
      let appearAt = 0;
      let audioSynced = false;
      if (m.isHighlighted) {
        let hitTiming = null;
        if (wordTimings.length && m.norm) {
          for (let k = timingCursor; k < wordTimings.length; k++) {
            if (wordTimings[k].norm === m.norm) {
              hitTiming = wordTimings[k];
              timingCursor = k + 1;
              break;
            }
          }
          if (!hitTiming) {
            hitTiming = wordTimings.find((wt) => wt.norm === m.norm) || null;
          }
        }
        if (hitTiming) {
          appearAt = Number(Math.max(0.05, Math.min(blockDur - 0.15, hitTiming.localStart - 0.06)).toFixed(2));
          audioSynced = true;
        } else {
          appearAt = Number((0.18 + hlOrder * 0.22).toFixed(2));
        }
        hlOrder++;
      }
      tokens.push({
        word: m.word,
        x: cursorX,
        y,
        w: m.wPx,
        h: fontSize,
        isHighlighted: m.isHighlighted,
        appearAt,
        audioSynced
      });
      cursorX += m.wPx + m.pad + spaceW;
    });
  });

  return { fontSize, lineH, tokens };
}

/**
 * Tek bir zaman diliminin t anındaki tüm görsel katmanlarını kare-kare çizer.
 */
function drawStoryboardFrame(frameBuf, staticBackdrop, block, theme, t, duration, geom, wordLayout, totalBlocks) {
  staticBackdrop.copy(frameBuf);
  const layout = block.layout || {};
  const accentRgb = parseHexRgb(layout.accent_color || theme.accent_color, [59, 130, 246]);
  const cardRgb = parseHexRgb(layout.card_color || theme.card_color, [255, 255, 255]);
  const hlRgb = parseHexRgb((block.emphasis && block.emphasis.highlight_color) || '#FACC15', [250, 204, 21]);
  const secondaryRgb = parseHexRgb(theme.secondary_color, [6, 182, 212]);
  const phase = (block.index || 0) * 1.15;

  // 0. Canlı stüdyo ortam hareketi (yumuşak süzülen ışık küreleri + mikro parçacıklar)
  // Hem görsel canlılık sağlar hem de tüm karelerde akıcı hareketi korur (donuk kare algısı oluşmaz).
  const orb1X = Math.round(115 + Math.sin(t * 1.55 + phase) * 85);
  const orb1Y = Math.round(145 + Math.cos(t * 1.25 + phase) * 55);
  const orb2X = Math.round(420 + Math.cos(t * 1.45 + phase) * 80);
  const orb2Y = Math.round(775 + Math.sin(t * 1.65 + phase) * 65);
  drawCircle(frameBuf, CANVAS_W, CANVAS_H, orb1X, orb1Y, 96, accentRgb, 0.14, true);
  drawCircle(frameBuf, CANVAS_W, CANVAS_H, orb2X, orb2Y, 108, secondaryRgb, 0.14, true);
  for (let pIdx = 0; pIdx < 6; pIdx++) {
    const px = Math.round(36 + ((pIdx * 89 + phase * 31) % 458) + Math.sin(t * 1.9 + pIdx * 1.3) * 16);
    const py = Math.round(920 - (((t * (38 + pIdx * 7) + pIdx * 145) % 860)));
    drawCircle(frameBuf, CANVAS_W, CANVAS_H, px, py, 3.2 + (pIdx % 2), pIdx % 2 === 0 ? accentRgb : secondaryRgb, 0.24, false);
  }

  // 1. Vurgulu kelimelerin arka plan sarı/accent pill kutuları (animasyonlu açılış!)
  const empStyle = (block.emphasis && block.emphasis.style) || 'pill_accent';
  for (const tok of wordLayout.tokens) {
    if (!tok.isHighlighted) continue;
    const p = easeOutBack(clamp01((t - tok.appearAt) / 0.30));
    if (p <= 0.02) continue;
    const rx = Math.round(tok.x / 2) - 4;
    const ry = Math.round(tok.y / 2) - 3;
    const rw = Math.round((tok.w / 2 + 8) * Math.min(1, p));
    const rh = Math.round(tok.h / 2) + 8;
    if (empStyle === 'underline') {
      drawRoundedRect(frameBuf, CANVAS_W, CANVAS_H, rx, ry + rh - 3, rw, 4, 2, hlRgb, 0.95);
    } else {
      drawRoundedRect(frameBuf, CANVAS_W, CANVAS_H, rx, ry, rw, rh, 6, hlRgb, 0.92);
    }
  }

  // 2. Ana Kart / Sahne Çerçevesi (renkli dış kenarlık + yaylı giriş + hafif canlı süzülme!)
  const enter = easeOutCubic(clamp01(t / 0.45));
  const cb = geom.cardBox;
  const slideOffset = layout.zone === 'top' ? -45 * (1 - enter) : 55 * (1 - enter);
  const gentleFloat = Math.sin(t * 2.8 + phase) * 4.5 * enter;
  const card = { x: cb.x, y: Math.round(cb.y + slideOffset + gentleFloat), w: cb.w, h: cb.h };

  // Kart yumuşak gölge + renkli dış çerçeve + iç gövde
  drawRoundedRect(frameBuf, CANVAS_W, CANVAS_H, card.x + 4, card.y + 6, card.w, card.h, 18, [15, 23, 42], 0.16);
  // Mavi / vurgulu dış kart çerçevesi (kalın belirgin dış kenar)
  drawRoundedRect(frameBuf, CANVAS_W, CANVAS_H, card.x - 4, card.y - 4, card.w + 8, card.h + 8, 20, accentRgb, 0.96);
  drawRoundedRect(frameBuf, CANVAS_W, CANVAS_H, card.x + 2, card.y + 2, card.w - 4, card.h - 4, 15, cardRgb, 0.98);
  // Kart üst kenarında akıcı ışık yansıması şeridi
  const sheenSpan = Math.max(40, card.w - 92);
  const sheenX = card.x + 14 + Math.round(((t * 145 + phase * 40) % sheenSpan));
  drawRoundedRect(frameBuf, CANVAS_W, CANVAS_H, sheenX, card.y + 8, 64, 5, 3, accentRgb, 0.34);

  if (layout.card_type === 'comparison_card') {
    const halfW = Math.floor((card.w - 28) / 2);
    drawRoundedRect(frameBuf, CANVAS_W, CANVAS_H, card.x + 10, card.y + 14, halfW, card.h - 28, 12, [254, 242, 242], 0.95);
    drawRoundedRect(frameBuf, CANVAS_W, CANVAS_H, card.x + 18 + halfW, card.y + 14, halfW, card.h - 28, 12, [236, 253, 245], 0.95);
  } else if (layout.card_type === 'ranking_card') {
    const barFill = easeOutCubic(clamp01((t - 0.15) / 0.85));
    const vals = [0.58, 0.78, 0.94];
    for (let i = 0; i < 3; i++) {
      const by = card.y + 42 + i * 54;
      drawRoundedRect(frameBuf, CANVAS_W, CANVAS_H, card.x + 24, by, card.w - 48, 26, 13, [226, 232, 240], 0.9);
      const fw = Math.max(24, Math.round((card.w - 48) * vals[i] * barFill));
      drawRoundedRect(frameBuf, CANVAS_W, CANVAS_H, card.x + 24, by, fw, 26, 13, i === 2 ? accentRgb : secondaryRgb, 0.95);
    }
  } else if (layout.card_type === 'speech_bubble') {
    drawTriangle(frameBuf, CANVAS_W, CANVAS_H, card.x + 70, card.y + card.h + 2, card.x + 104, card.y + card.h + 2, card.x + 56, card.y + card.h + 26, accentRgb, 0.96);
  }

  // 3. Konuya uygun zenginleştirilmiş sahne çizimleri (hiçbir kart boş veya tek kare kalmaz!)
  const elements = resolveBlockIllustrations(block);
  let drewTraffic = false;
  elements.forEach((el, idx) => {
    if (!el || typeof el !== 'object') return;
    try {
      const motif = el._resolvedMotif || classifyVisualMotif(el, block);
      const elRgb = parseHexRgb(el.color, accentRgb);
      const pos = String(el.position || 'center').toLowerCase();
      const cx = pos.includes('left')
        ? card.x + Math.round(card.w * 0.27)
        : pos.includes('right')
          ? card.x + Math.round(card.w * 0.73)
          : card.x + Math.round(card.w * 0.5);
      const cy = pos.includes('top')
        ? card.y + Math.round(card.h * 0.36)
        : pos.includes('bottom')
          ? card.y + Math.round(card.h * 0.64)
          : card.y + Math.round(card.h * 0.52);

      if (motif === 'traffic_scene') {
        if (!drewTraffic) {
          drawTrafficAnimation(frameBuf, card, t, duration, el, elRgb);
          drewTraffic = true;
        }
      } else if (motif === 'bee_honey') {
        drawBeeHoneyAnimation(frameBuf, cx, cy, t, elRgb);
      } else if (motif === 'honeycomb') {
        drawHoneycombAnimation(frameBuf, cx, cy, t);
      } else if (motif === 'shield_protect') {
        drawShieldProtectAnimation(frameBuf, cx, cy, t, elRgb);
      } else if (motif === 'comparison_bars') {
        drawComparisonBarsAnimation(frameBuf, cx, cy, t, elRgb, secondaryRgb);
      } else if (motif === 'process_timeline') {
        drawProcessTimelineAnimation(frameBuf, card.x + Math.round(card.w * 0.5), card.y + Math.round(card.h * 0.54), t, elRgb, secondaryRgb);
      } else if (motif === 'water_molecule') {
        drawWaterMoleculeAnimation(frameBuf, cx, cy, t, elRgb);
      } else if (motif === 'eye_perception') {
        drawEyePerceptionAnimation(frameBuf, cx, cy, t, elRgb);
      } else if (motif === 'word_speech') {
        drawWordSpeechAnimation(frameBuf, cx, cy, t, elRgb, secondaryRgb);
      } else if (motif === 'blinking_lights') {
        if (!drewTraffic) {
          const blinkA = 0.35 + 0.65 * Math.abs(Math.sin(t * 9.5));
          drawCircle(frameBuf, CANVAS_W, CANVAS_H, cx - 28, cy, 24, [254, 240, 138], blinkA, true);
          drawCircle(frameBuf, CANVAS_W, CANVAS_H, cx + 28, cy, 24, [254, 240, 138], blinkA, true);
        }
      } else if (motif === 'brain_signal') {
        drawBrainAnimation(frameBuf, cx, cy, t, elRgb);
      } else if (motif === 'clock_anim') {
        drawClockAnimation(frameBuf, cx, cy, t, elRgb);
      } else if (motif === 'lightbulb') {
        drawLightbulbAnimation(frameBuf, cx, cy, t, elRgb);
      } else if (motif === 'sound_waves') {
        drawSoundWavesAnimation(frameBuf, cx, cy, t, elRgb);
      } else if (motif === 'arrow') {
        drawArrowAnimation(frameBuf, cx, cy, t, (el.motion && el.motion.direction) || 'right', elRgb);
      } else if (motif === 'badge') {
        drawBadgeAnimation(frameBuf, card.x + card.w - 34, card.y + 32, t, elRgb);
      } else if (motif === 'character') {
        const charX = drewTraffic ? card.x + 56 : cx;
        const charY = card.y + Math.round(card.h * 0.52);
        drawAnimatedCharacter(frameBuf, charX, charY, t, elRgb);
      } else {
        drawSmartDiagramAnimation(frameBuf, cx, cy, t, elRgb, secondaryRgb);
      }
    } catch {
      // Bozuk tek öğe atlanır, diğer katmanlar ve kart çizilmeye devam eder
    }
  });

  // 3b. Alt etiket hap kutusu (YALNIZCA bottom_text varsa, altyazı koridorunun 36px ALTINDA çizilir)
  const bottomCueText = String((block.text_layers && block.text_layers.bottom_text) || '').trim();
  if (bottomCueText) {
    drawRoundedRect(frameBuf, CANVAS_W, CANVAS_H, 52, 654, 406, 25, 12, [255, 255, 255], 0.88);
    drawRoundedBorder(frameBuf, CANVAS_W, CANVAS_H, 52, 654, 406, 25, 12, 1.4, accentRgb, 0.42);
  }

  // 4. Alt Sürekli İlerleme Çubuğu (video boyunca kesintisiz solarak dolar!)
  const startFrac = block.index / Math.max(1, totalBlocks);
  const endFrac = (block.index + 1) / Math.max(1, totalBlocks);
  const curFrac = startFrac + (endFrac - startFrac) * clamp01(t / Math.max(0.1, duration));
  const fillW = Math.max(8, Math.round(426 * curFrac));
  drawRoundedRect(frameBuf, CANVAS_W, CANVAS_H, 42, 692, fillW, 12, 6, accentRgb, 0.96);
}

function bufOrNull(b) {
  return b;
}

function buildTextOverlayFilter(block, theme, wordLayout, totalBlocks) {
  const boldFont = resolveFontFile(true).replace(/:/g, '\\:');
  const regFont = resolveFontFile(false).replace(/:/g, '\\:');
  const typo = block.typography || {};
  const emp = block.emphasis || {};
  const textHex = hexToFfmpegColor(typo.text_color || theme.text_color, '0x0F172A');
  const empStyle = emp.style || 'pill_accent';
  const hlColorHex = empStyle === 'color_pop'
    ? hexToFfmpegColor(emp.highlight_color || '#EA580C', '0xEA580C')
    : '0x0F172A'; // Sarı/parlak vurgu kutusu üzerinde yüksek kontrastlı koyu yazı

  const filters = [
    `scale=${OUT_W}:${OUT_H}:flags=lanczos`
  ];

  // Üst güvenli sahne etiketi (sabit kanca y=0..364 ve adım çubuğu y=376..416'nın ALTINDA, y=424)
  const rawTopLabel = (block.text_layers && block.text_layers.top_text)
    ? `${block.index + 1}/${totalBlocks} · ${String(block.text_layers.top_text).trim()}`
    : `${block.index + 1} / ${totalBlocks}`;
  const topLabel = escapeDrawtext(rawTopLabel.slice(0, 44));
  filters.push(
    `drawtext=fontfile='${boldFont}':text='${topLabel}':fontsize=24:fontcolor=${textHex}:x=(w-text_w)/2:y=424`
  );

  // Kelime-bazlı vurgulu ana metin (vurgulanan kelimeler ayrı renk/kalınlıkta ve zamanlı!)
  const baseFont = typo.weight === 'regular' ? regFont : boldFont;
  for (const tok of wordLayout.tokens) {
    const safeWord = escapeDrawtext(tok.word);
    if (!safeWord) continue;
    const fontToUse = tok.isHighlighted ? boldFont : baseFont;
    const colorToUse = tok.isHighlighted ? hlColorHex : textHex;
    const baselineY = tok.y + Math.round(wordLayout.fontSize * 0.85);
    filters.push(
      `drawtext=fontfile='${fontToUse}':text='${safeWord}':fontsize=${wordLayout.fontSize}:fontcolor=${colorToUse}:x=${tok.x}:y=${baselineY}-ascent`
    );
  }

  // Alt micro etiket (varsa, altyazı koridoru y=1106..1272'nin 36px altında, ilerleme çubuğu y=1384'ün üstünde y=1322)
  const bottomCue = String((block.text_layers && block.text_layers.bottom_text) || '').trim();
  if (bottomCue) {
    filters.push(
      `drawtext=fontfile='${boldFont}':text='${escapeDrawtext(bottomCue.slice(0, 44))}':fontsize=22:fontcolor=${textHex}:x=(w-text_w)/2:y=1322`
    );
  }

  filters.push('format=yuv420p');
  return filters.join(',');
}

function writeChunk(stream, buf) {
  return new Promise((resolve, reject) => {
    if (stream.write(buf)) return resolve();
    const onErr = (e) => { stream.off('drain', onDrain); reject(e); };
    const onDrain = () => { stream.off('error', onErr); resolve(); };
    stream.once('drain', onDrain);
    stream.once('error', onErr);
  });
}

/**
 * Tek bir Görsel Hikâye Senaryosu zaman dilimini kare-kare 30fps animasyon MP4'e render eder.
 */
async function renderStoryboardBlock(opts) {
  const block = opts.block;
  const theme = opts.theme || {};
  const dest = opts.dest;
  const duration = Math.max(0.5, Number(opts.duration || block.duration_sec) || 3.0);
  const totalBlocks = Math.max(1, Number(opts.totalBlocks) || 5);
  const ffmpegBin = opts.ffmpegPath || 'ffmpeg';
  const totalFrames = Math.max(15, Math.round(duration * FPS));

  const bgRgb = parseHexRgb((block.layout && block.layout.bg_color) || theme.bg_color, [244, 251, 248]);
  const accentRgb = parseHexRgb((block.layout && block.layout.accent_color) || theme.accent_color, [59, 130, 246]);
  const secondaryRgb = parseHexRgb(theme.secondary_color, [6, 182, 212]);

  const staticBackdrop = buildStaticBackdrop(bgRgb, accentRgb, secondaryRgb, block.index || 0, totalBlocks);
  const geom = computeStageGeometry(block);
  const wordLayout = layoutHighlightedWords(block, geom.textBox1080);
  const vf = buildTextOverlayFilter(block, theme, wordLayout, totalBlocks);

  fs.mkdirSync(path.dirname(dest), { recursive: true });
  const args = [
    '-hide_banner', '-loglevel', 'error', '-y',
    '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${CANVAS_W}x${CANVAS_H}`, '-r', String(FPS), '-i', '-',
    '-vf', vf,
    '-t', duration.toFixed(3),
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', String(FPS),
    '-an', '-movflags', '+faststart',
    dest
  ];

  const child = spawn(ffmpegBin, args, { windowsHide: true });
  let stderr = '';
  child.stderr.on('data', (chunk) => {
    stderr += chunk.toString();
    if (stderr.length > 8000) stderr = stderr.slice(-8000);
  });

  const frameBuf = Buffer.alloc(CANVAS_W * CANVAS_H * 3);
  for (let f = 0; f < totalFrames; f++) {
    const t = f / FPS;
    drawStoryboardFrame(frameBuf, staticBackdrop, block, theme, t, duration, geom, wordLayout, totalBlocks);
    await writeChunk(child.stdin, frameBuf);
  }
  child.stdin.end();

  const code = await new Promise((resolve, reject) => {
    child.on('error', reject);
    child.on('close', resolve);
  });
  if (code !== 0) {
    throw new Error(stderr.trim() || `storyboard ffmpeg exit ${code}`);
  }
  return { dest, frames: totalFrames, duration };
}

/**
 * Tek karelik yüksek kaliteli önizleme/kapak JPG üretir (yeşil ekran intro ve yedek kare için).
 */
async function renderStoryboardStillJpg(opts) {
  const block = opts.block;
  const theme = opts.theme || {};
  const dest = opts.dest;
  const duration = Math.max(0.5, Number(opts.duration || block.duration_sec) || 3.0);
  const totalBlocks = Math.max(1, Number(opts.totalBlocks) || 5);
  const ffmpegBin = opts.ffmpegPath || 'ffmpeg';

  const bgRgb = parseHexRgb((block.layout && block.layout.bg_color) || theme.bg_color, [244, 251, 248]);
  const accentRgb = parseHexRgb((block.layout && block.layout.accent_color) || theme.accent_color, [59, 130, 246]);
  const secondaryRgb = parseHexRgb(theme.secondary_color, [6, 182, 212]);

  const staticBackdrop = buildStaticBackdrop(bgRgb, accentRgb, secondaryRgb, block.index || 0, totalBlocks);
  const geom = computeStageGeometry(block);
  const wordLayout = layoutHighlightedWords(block, geom.textBox1080);
  const vf = buildTextOverlayFilter(block, theme, wordLayout, totalBlocks).replace(/format=yuv420p$/, 'format=yuvj420p');

  fs.mkdirSync(path.dirname(dest), { recursive: true });
  const frameBuf = Buffer.alloc(CANVAS_W * CANVAS_H * 3);
  drawStoryboardFrame(frameBuf, staticBackdrop, block, theme, Math.min(duration * 0.55, 1.2), duration, geom, wordLayout, totalBlocks);

  const child = spawn(ffmpegBin, [
    '-hide_banner', '-loglevel', 'error', '-y',
    '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${CANVAS_W}x${CANVAS_H}`, '-i', '-',
    '-vf', vf,
    '-frames:v', '1', '-q:v', '2',
    dest
  ], { windowsHide: true });
  let stderr = '';
  child.stderr.on('data', (c) => { stderr += c.toString(); });
  child.stdin.end(frameBuf);
  const code = await new Promise((resolve, reject) => {
    child.on('error', reject);
    child.on('close', resolve);
  });
  if (code !== 0) throw new Error(stderr.trim() || `storyboard still exit ${code}`);
  return { dest };
}

function sanitizeBlockForRecovery(block, index, duration, theme) {
  const b = block && typeof block === 'object' ? block : {};
  const cleanText = (val, maxLen) => String(val || '')
    .replace(/[^\p{L}\p{N}\s.,?!\-:]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
  const rawBody = (b.text_layers && (b.text_layers.body_text || b.text_layers.spoken_line)) || b.narration_excerpt || '';
  const rawTop = (b.text_layers && b.text_layers.top_text) || `SAHNE ${index + 1}`;
  return {
    index,
    duration_sec: Math.max(0.6, Number(duration) || 2.0),
    layout: {
      zone: 'center',
      card_type: 'insight_card',
      bg_color: (theme && theme.bg_color) || '#F4FBF8',
      card_color: '#FFFFFF',
      accent_color: (theme && theme.accent_color) || '#2563EB'
    },
    text_layers: {
      top_text: cleanText(rawTop, 42) || `SAHNE ${index + 1}`,
      body_text: cleanText(rawBody, 95)
    },
    emphasis: {
      highlight_words: [],
      highlight_color: '#FACC15',
      style: 'pill_accent'
    },
    typography: {
      title_size: 34,
      weight: 'bold',
      alignment: 'center',
      text_color: '#0F172A'
    },
    elements: [
      { kind: 'badge', name: 'info badge', position: 'top_right', color: (theme && theme.accent_color) || '#2563EB' }
    ]
  };
}

async function renderFallbackStillSegment(ffmpegBin, dest, duration, theme, fallbackPhoto) {
  const dur = Math.max(0.5, Number(duration) || 2.0);
  if (fallbackPhoto && fs.existsSync(fallbackPhoto)) {
    const child = spawn(ffmpegBin, [
      '-hide_banner', '-loglevel', 'error', '-y',
      '-loop', '1', '-i', fallbackPhoto,
      '-vf', `scale=${OUT_W}:${OUT_H}:force_original_aspect_ratio=increase,crop=${OUT_W}:${OUT_H},format=yuv420p`,
      '-t', dur.toFixed(3), '-r', String(FPS),
      '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p',
      '-an', '-movflags', '+faststart', dest
    ], { windowsHide: true });
    const code = await new Promise((resolve, reject) => {
      child.on('error', reject);
      child.on('close', resolve);
    });
    if (code === 0 && fs.existsSync(dest)) return;
  }
  const bgHex = hexToFfmpegColor(theme && theme.bg_color, '0xF4FBF8');
  const child = spawn(ffmpegBin, [
    '-hide_banner', '-loglevel', 'error', '-y',
    '-f', 'lavfi', '-i', `color=c=${bgHex}:s=${OUT_W}x${OUT_H}:r=${FPS}:d=${dur.toFixed(3)}`,
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p',
    '-an', '-movflags', '+faststart', dest
  ], { windowsHide: true });
  const code = await new Promise((resolve, reject) => {
    child.on('error', reject);
    child.on('close', resolve);
  });
  if (code !== 0) throw new Error(`fallback segment exit ${code}`);
}

/**
 * Bir Görsel Hikâye Senaryosunun TÜM zaman dilimlerini seslendirmeyle hizalayarak sırayla render edip
 * geçişlerle (xfade) tek bir akıcı 1080x1920 30fps sessiz MP4 videosunda birleştirir.
 * Tek bir blokta hata oluşursa tüm render'ı çökertmeden güvenli şekilde toparlar.
 */
async function renderFullStoryboard(opts) {
  const rawStoryboard = opts.storyboard;
  const rawBlocks = Array.isArray(rawStoryboard && rawStoryboard.blocks) ? rawStoryboard.blocks : [];
  if (!rawBlocks.length) throw new Error('Görsel hikâye senaryosunda zaman bloğu yok.');
  const workDir = opts.workDir;
  const dest = opts.dest;
  const ffmpegBin = opts.ffmpegPath || 'ffmpeg';
  const variationLib = require('./documentary-variation');

  fs.mkdirSync(workDir, { recursive: true });

  // Seslendirme verisi varsa zaman dilimlerini ve vurgulanan kelimeleri sesle birebir hizala
  const syncInfo = alignStoryboardToAudio(rawStoryboard, opts.sceneAudio, {
    targetDuration: opts.targetDuration
  });
  const storyboard = syncInfo.storyboard;
  const blocks = storyboard.blocks;

  const baseDurations = blocks.map((b) => Math.max(0.5, Number(b.duration_sec) || 2.0));
  const rawTransitions = blocks.slice(0, -1).map((b, i) => ({
    index: i,
    type: (b.transition_out && b.transition_out.type) || 'fade',
    duration: (b.transition_out && Number(b.transition_out.duration_sec)) || 0.25
  }));
  const clampedTransitions = variationLib.clampTransitions(baseDurations, rawTransitions);
  const renderDurations = variationLib.computeRenderDurations(baseDurations, clampedTransitions);

  const renderFn = typeof opts.renderBlockFn === 'function' ? opts.renderBlockFn : renderStoryboardBlock;
  const segments = [];
  let renderedBlocks = 0;
  let recoveredBlocks = 0;
  const warnings = [];

  for (let i = 0; i < blocks.length; i++) {
    const segPath = path.join(workDir, `sb_block_${i}.mp4`);
    let ok = false;
    try {
      await renderFn({
        block: blocks[i],
        theme: storyboard.visual_theme,
        dest: segPath,
        duration: renderDurations[i],
        totalBlocks: blocks.length,
        ffmpegPath: ffmpegBin
      });
      if (fs.existsSync(segPath) && fs.statSync(segPath).size > 512) {
        ok = true;
        renderedBlocks++;
      } else {
        throw new Error('boş segment çıktısı');
      }
    } catch (err) {
      const reason = String((err && err.message) || 'blok çizim hatası').slice(0, 140);
      warnings.push(`blok_${i}: ${reason}`);
      // 1. Güvenli temizlenmiş kart yedeğiyle aynı stil içinde toparla
      try {
        const safeBlock = sanitizeBlockForRecovery(blocks[i], i, renderDurations[i], storyboard.visual_theme);
        await renderStoryboardBlock({
          block: safeBlock,
          theme: storyboard.visual_theme,
          dest: segPath,
          duration: renderDurations[i],
          totalBlocks: blocks.length,
          ffmpegPath: ffmpegBin
        });
        if (fs.existsSync(segPath) && fs.statSync(segPath).size > 512) {
          ok = true;
          recoveredBlocks++;
        }
      } catch {
        // 2. Son güvenlik ağı: yedek kare veya temiz tema zeminli video
        const fallbackPhoto = opts.fallbackPhotoDir
          ? (fs.existsSync(path.join(opts.fallbackPhotoDir, `shot_${i}.jpg`))
            ? path.join(opts.fallbackPhotoDir, `shot_${i}.jpg`)
            : path.join(opts.fallbackPhotoDir, 'shot_0.jpg'))
          : '';
        await renderFallbackStillSegment(ffmpegBin, segPath, renderDurations[i], storyboard.visual_theme, fallbackPhoto);
        ok = true;
        recoveredBlocks++;
      }
    }
    if (!ok) throw new Error(`Storyboard blok ${i} üretilemedi.`);
    segments.push(segPath);
  }

  const resultMeta = {
    dest,
    segments,
    transitions: clampedTransitions,
    renderedBlocks,
    recoveredBlocks,
    warnings,
    totalDuration: syncInfo.totalDuration,
    audioSync: storyboard.audio_sync,
    alignedStoryboard: storyboard
  };

  if (segments.length === 1) {
    fs.copyFileSync(segments[0], dest);
    return resultMeta;
  }

  const joinArgs = variationLib.buildTransitionJoinArgs(segments, baseDurations, clampedTransitions, dest);
  if (joinArgs) {
    const child = spawn(ffmpegBin, joinArgs, { windowsHide: true });
    let stderr = '';
    child.stderr.on('data', (c) => { stderr += c.toString(); });
    const code = await new Promise((resolve, reject) => {
      child.on('error', reject);
      child.on('close', resolve);
    });
    if (code === 0) {
      return resultMeta;
    }
  }

  // Güvenli concat yedeği
  const listFile = path.join(workDir, 'sb_list.txt');
  fs.writeFileSync(listFile, segments.map((s) => `file '${s.replace(/\\/g, '/').replace(/'/g, "'\\''")}'`).join('\n'));
  const concatChild = spawn(ffmpegBin, ['-y', '-f', 'concat', '-safe', '0', '-i', listFile, '-c', 'copy', '-movflags', '+faststart', dest], { windowsHide: true });
  const cCode = await new Promise((resolve, reject) => {
    concatChild.on('error', reject);
    concatChild.on('close', resolve);
  });
  if (cCode !== 0) throw new Error('Storyboard segmentleri birleştirilemedi.');
  return resultMeta;
}

module.exports = {
  OUT_W,
  OUT_H,
  CANVAS_W,
  CANVAS_H,
  FPS,
  SAFE_ZONES,
  parseHexRgb,
  classifyVisualMotif,
  resolveBlockIllustrations,
  computeStageGeometry,
  alignStoryboardToAudio,
  sanitizeBlockForRecovery,
  layoutHighlightedWords,
  buildStaticBackdrop,
  drawStoryboardFrame,
  renderStoryboardStillJpg,
  renderStoryboardBlock,
  renderFullStoryboard
};
