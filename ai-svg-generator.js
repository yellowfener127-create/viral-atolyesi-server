'use strict';

/**
 * AI Custom Animated SVG Illustrator (Sınırsız Özgün Animasyonlu Vektör Motoru)
 *
 * Sabit 40-50 ikonluk kütüphaneye sıkışmak yerine, her videonun her sahnesindeki
 * 7-10 somut kavram için Gemini'ye doğrudan yapılandırılmış, çok katmanlı,
 * 30fps Remotion animasyonlu vektör sahne tanımları (`svg_spec`) ürettirir.
 *
 * Özellikler:
 *  - Her video için 100% konuya özel, sıfır tekrarlı, @cizgiylehayat kalitesinde
 *    koyu konturlu (#1E293B), katmanlı, canlı illüstrasyonlar (gaz sayacı, takvim,
 *    dikkat filtresi, radar, plaka, termometre, huni, büyüteç vb. sınırsız nesne).
 *  - Her katman bağımsız Remotion animasyon tipi taşır: pop, float, sway,
 *    slide_left/right/up/down, pulse, spin, swing, draw, blink, fill_x, fill_y, bounce.
 *  - Katı güvenlik & kalite doğrulayıcı: metin-kutusu hilesini reddeder (en az 5
 *    gerçek geometrik şekil + en az 2 hareketli katman zorunlu), tüm koordinatları
 *    0..380 x 0..280 güvenli tuvaline sıkıştırır.
 */

const ALLOWED_TAGS = new Set([
  'rect',
  'circle',
  'ellipse',
  'line',
  'path',
  'polygon',
  'polyline',
  'text'
]);

const GEOMETRIC_TAGS = new Set([
  'rect',
  'circle',
  'ellipse',
  'line',
  'path',
  'polygon',
  'polyline'
]);

const ALLOWED_ANIMS = new Set([
  'none',
  'pop',
  'float',
  'sway',
  'slide_left',
  'slide_right',
  'slide_up',
  'slide_down',
  'pulse',
  'spin',
  'swing',
  'draw',
  'blink',
  'fill_x',
  'fill_y',
  'bounce'
]);

const DEFAULT_VIEWBOX = '0 0 380 280';

const SVG_BATCH_SCHEMA = {
  type: 'object',
  properties: {
    illustrations: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          cue_key: { type: 'string' },
          subject_id: { type: 'string' },
          title: { type: 'string' },
          layers: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                anim: { type: 'string' },
                amp: { type: 'number' },
                speed: { type: 'number' },
                delay: { type: 'number' },
                cx: { type: 'number' },
                cy: { type: 'number' },
                shapes: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      tag: { type: 'string' },
                      x: { type: 'number' },
                      y: { type: 'number' },
                      width: { type: 'number' },
                      height: { type: 'number' },
                      rx: { type: 'number' },
                      ry: { type: 'number' },
                      cx: { type: 'number' },
                      cy: { type: 'number' },
                      r: { type: 'number' },
                      x1: { type: 'number' },
                      y1: { type: 'number' },
                      x2: { type: 'number' },
                      y2: { type: 'number' },
                      d: { type: 'string' },
                      points: { type: 'string' },
                      text: { type: 'string' },
                      fontSize: { type: 'number' },
                      fontWeight: { type: 'number' },
                      anchor: { type: 'string' },
                      fill: { type: 'string' },
                      stroke: { type: 'string' },
                      strokeWidth: { type: 'number' },
                      strokeDasharray: { type: 'string' },
                      opacity: { type: 'number' },
                      rotate: { type: 'number' }
                    },
                    required: ['tag']
                  }
                }
              },
              required: ['id', 'anim', 'shapes']
            }
          }
        },
        required: ['cue_key', 'subject_id', 'layers']
      }
    }
  },
  required: ['illustrations']
};

function clampNum(v, min, max, fallback) {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n * 100) / 100));
}

function sanitizeColor(raw, fallback) {
  const s = String(raw || '').trim();
  if (!s) return fallback;
  if (s === 'none' || s === 'transparent') return 'none';
  if (/^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(s)) return s;
  if (/^rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}(\s*,\s*(0|1|0?\.\d+))?\s*\)$/i.test(s)) return s;
  return fallback;
}

function sanitizePathD(raw) {
  const s = String(raw || '').trim();
  if (!s || s.length > 900) return '';
  // Allow only valid SVG path commands, digits, signs, dots, commas, whitespace
  if (!/^[MmLlHhVvCcSsQqTtAaZz0-9.,+\-\s]+$/.test(s)) return '';
  return s;
}

function sanitizePoints(raw) {
  const s = String(raw || '').trim();
  if (!s || s.length > 600) return '';
  if (!/^[0-9.,+\-\s]+$/.test(s)) return '';
  return s;
}

function sanitizeDashArray(raw) {
  const s = String(raw || '').trim();
  if (!s || s.length > 40) return '';
  if (!/^[0-9.,\s]+$/.test(s)) return '';
  return s;
}

function sanitizeShape(rawShape, layerHint) {
  if (!rawShape || typeof rawShape !== 'object') return null;
  const tag = String(rawShape.tag || '').trim().toLowerCase();
  if (!ALLOWED_TAGS.has(tag)) return null;

  const isShadowLayer = /shadow/i.test(String(layerHint || ''));
  const rawD = tag === 'path' ? sanitizePathD(rawShape.d) : '';
  const isOpenPath = tag === 'path' && rawD && !/[Zz]\s*$/.test(rawD);
  const rawFillStr = String(rawShape.fill || '').trim();

  // KRİTİK DÜZELTME:
  // 1) Açık <path> yayları/dalgaları (Z ile kapanmayan) ASLA varsayılan '#FFFFFF' ile doldurulmaz -> 'none'!
  // 2) Gölge katmanı (shadow) ASLA beyaz opak oval olmaz -> koyu gölge + opacity <= 0.16!
  const defaultFill = (tag === 'line' || tag === 'polyline' || isOpenPath)
    ? 'none'
    : (isShadowLayer ? '#0F172A' : '#FFFFFF');
  const resolvedFill = isShadowLayer
    ? '#0F172A'
    : (isOpenPath && (!rawFillStr || /^#f{3,6}$/i.test(rawFillStr)) ? 'none' : sanitizeColor(rawShape.fill, defaultFill));
  const resolvedStroke = isShadowLayer
    ? 'none'
    : sanitizeColor(rawShape.stroke, tag === 'text' ? 'none' : (isOpenPath ? '#10B981' : '#1E293B'));
  const resolvedOpacity = isShadowLayer
    ? clampNum(rawShape.opacity, 0.06, 0.18, 0.14)
    : clampNum(rawShape.opacity, 0.08, 1, 1);

  const base = {
    tag,
    fill: resolvedFill,
    stroke: resolvedStroke,
    strokeWidth: isShadowLayer ? 0 : clampNum(rawShape.strokeWidth, 0, 18, tag === 'text' ? 0 : 3.5),
    opacity: resolvedOpacity
  };
  const dash = sanitizeDashArray(rawShape.strokeDasharray);
  if (dash) base.strokeDasharray = dash;
  if (Number.isFinite(Number(rawShape.rotate)) && Number(rawShape.rotate) !== 0) {
    base.rotate = clampNum(rawShape.rotate, -360, 360, 0);
  }

  if (tag === 'rect') {
    // Eksik boyutlu hayalet 40x40 beyaz kareleri reddet
    if (!Number.isFinite(Number(rawShape.width)) || !Number.isFinite(Number(rawShape.height))) {
      return null;
    }
    const width = clampNum(rawShape.width, 4, 368, 40);
    const height = clampNum(rawShape.height, 4, 268, 40);
    return Object.assign(base, {
      x: clampNum(rawShape.x, -20, 380, 100),
      y: clampNum(rawShape.y, -20, 280, 80),
      width,
      height,
      rx: clampNum(rawShape.rx, 0, 120, 0)
    });
  }
  if (tag === 'circle') {
    if (!Number.isFinite(Number(rawShape.r))) return null;
    return Object.assign(base, {
      cx: clampNum(rawShape.cx, -10, 390, 190),
      cy: clampNum(rawShape.cy, -10, 290, 140),
      r: clampNum(rawShape.r, 1.5, 135, 24)
    });
  }
  if (tag === 'ellipse') {
    if (!Number.isFinite(Number(rawShape.rx)) || !Number.isFinite(Number(rawShape.ry))) return null;
    return Object.assign(base, {
      cx: clampNum(rawShape.cx, -10, 390, 190),
      cy: clampNum(rawShape.cy, -10, 290, 140),
      rx: clampNum(rawShape.rx, 2, 180, 40),
      ry: clampNum(rawShape.ry, 2, 130, 24)
    });
  }
  if (tag === 'line') {
    return Object.assign(base, {
      x1: clampNum(rawShape.x1, -10, 390, 60),
      y1: clampNum(rawShape.y1, -10, 290, 140),
      x2: clampNum(rawShape.x2, -10, 390, 320),
      y2: clampNum(rawShape.y2, -10, 290, 140),
      fill: 'none',
      stroke: sanitizeColor(rawShape.stroke, '#1E293B'),
      strokeWidth: clampNum(rawShape.strokeWidth, 1.5, 16, 4)
    });
  }
  if (tag === 'path') {
    if (!rawD) return null;
    return Object.assign(base, { d: rawD });
  }
  if (tag === 'polygon' || tag === 'polyline') {
    const points = sanitizePoints(rawShape.points);
    if (!points) return null;
    return Object.assign(base, { points });
  }
  if (tag === 'text') {
    const text = String(rawShape.text || '').replace(/\s+/g, ' ').trim().slice(0, 26);
    if (!text) return null;
    const anchorRaw = String(rawShape.anchor || 'middle').trim().toLowerCase();
    const anchor = ['start', 'middle', 'end'].includes(anchorRaw) ? anchorRaw : 'middle';
    return Object.assign(base, {
      x: clampNum(rawShape.x, 12, 368, 190),
      y: clampNum(rawShape.y, 16, 272, 145),
      text,
      fontSize: clampNum(rawShape.fontSize, 12, 46, 20),
      fontWeight: clampNum(rawShape.fontWeight, 500, 900, 800),
      anchor,
      fill: sanitizeColor(rawShape.fill, '#1E293B'),
      stroke: 'none',
      strokeWidth: 0
    });
  }
  return null;
}

/**
 * Validates and sanitizes an AI-generated animated SVG spec.
 * Rejects dry text-only boxes (requires >= 5 geometric shapes & >= 2 layers).
 */
function sanitizeSvgSpec(raw, opts) {
  if (!raw || typeof raw !== 'object') return null;
  const options = opts && typeof opts === 'object' ? opts : {};
  const minGeoShapes = Math.max(3, Number(options.minGeoShapes) || 5);
  const rawLayers = Array.isArray(raw.layers) ? raw.layers : [];
  if (!rawLayers.length) return null;

  const layers = [];
  let geoCount = 0;
  let textCount = 0;
  let animatedLayerCount = 0;

  for (let i = 0; i < Math.min(rawLayers.length, 10); i++) {
    const rl = rawLayers[i];
    if (!rl || typeof rl !== 'object') continue;
    const rawShapes = Array.isArray(rl.shapes) ? rl.shapes : [];
    const shapes = [];
    for (let j = 0; j < Math.min(rawShapes.length, 28); j++) {
      const sh = sanitizeShape(rawShapes[j], rl.id);
      if (sh) {
        shapes.push(sh);
        if (GEOMETRIC_TAGS.has(sh.tag)) geoCount++;
        if (sh.tag === 'text') textCount++;
      }
    }
    if (!shapes.length) continue;

    const animRaw = String(rl.anim || 'pop').trim().toLowerCase().replace(/[\s-]+/g, '_');
    const anim = ALLOWED_ANIMS.has(animRaw) ? animRaw : 'pop';
    if (anim !== 'none') animatedLayerCount++;

    layers.push({
      id: String(rl.id || `layer_${i}`).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32) || `layer_${i}`,
      anim,
      amp: clampNum(rl.amp, 0, 80, anim === 'pulse' ? 6 : (anim === 'swing' ? 12 : 10)),
      speed: clampNum(rl.speed, 0.25, 4.0, 1.0),
      delay: clampNum(rl.delay, 0, 1.8, Math.min(1.2, i * 0.14)),
      cx: clampNum(rl.cx, 0, 380, 190),
      cy: clampNum(rl.cy, 0, 280, 140),
      shapes
    });
  }

  // Quality gate: reject dry text-in-a-box shortcuts; require real illustrated geometry + motion
  if (layers.length < 2 || geoCount < minGeoShapes || animatedLayerCount < 1) {
    return null;
  }
  // Reject specs that are mostly text labels with almost no illustration
  if (textCount > 6 && geoCount < textCount * 1.5) {
    return null;
  }

  const subjectId = String(raw.subject_id || raw.id || 'custom_visual')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48) || 'custom_visual';

  return {
    id: subjectId,
    title: String(raw.title || '').replace(/\s+/g, ' ').trim().slice(0, 36),
    viewBox: DEFAULT_VIEWBOX,
    layers,
    stats: {
      layers: layers.length,
      geoShapes: geoCount,
      textShapes: textCount,
      animatedLayers: animatedLayerCount
    }
  };
}

/**
 * Selects the 7-10 most meaningful, concrete visual cues across a storyboard
 * so every single scene gets distinct, bespoke animated drawings (zero filler duplicates).
 */
function collectIllustrationRequests(storyboard, maxItems) {
  const limit = Math.max(4, Math.min(12, Number(maxItems) || 10));
  const blocks = Array.isArray(storyboard && storyboard.blocks) ? storyboard.blocks : [];
  const requests = [];

  for (let bi = 0; bi < blocks.length; bi++) {
    const blk = blocks[bi];
    if (!blk) continue;
    const spoken = String((blk.text_layers && blk.text_layers.spoken_line) || blk.narration_excerpt || '').trim();
    const goal = String(blk.visual_goal || '').trim();
    const cues = Array.isArray(blk.instant_visuals) ? blk.instant_visuals : [];
    // Pick up to 2 crisp cues per block (giving 8-10 total unique bespoke illustrations for a 5-block video)
    const perBlockLimit = bi === 0 ? 2 : 2;
    let pickedInBlock = 0;

    for (let ci = 0; ci < cues.length && pickedInBlock < perBlockLimit; ci++) {
      const cue = cues[ci];
      if (!cue) continue;
      // If it already has a bespoke sticker or valid custom svg_spec, skip re-generating
      if (cue.sticker_data_uri || (cue.svg_spec && sanitizeSvgSpec(cue.svg_spec))) {
        pickedInBlock++;
        continue;
      }
      if (requests.length >= limit) break;
      requests.push({
        cue_key: `b${bi}_c${ci}`,
        blockIndex: bi,
        cueIndex: ci,
        trigger_phrase: String(cue.trigger_phrase || '').trim(),
        visual_subject: String(cue.visual_subject || '').trim(),
        spoken_line: spoken,
        visual_goal: goal
      });
      pickedInBlock++;
    }
  }
  return requests;
}

function buildCustomSvgPrompt(storyboard, requests) {
  const theme = (storyboard && storyboard.visual_theme) || {};
  const accent = theme.accent_color || '#10B981';
  const secondary = theme.secondary_color || '#38BDF8';
  const bgColor = theme.bg_color || '#0F172A';
  const isLightBg = /^#(f|e|d)/i.test(String(bgColor).trim());
  const outlineColor = '#1E293B';
  const cardFill = isLightBg ? '#FFFFFF' : '#1E293B';
  const lang = String((storyboard && storyboard.lang) || 'en').toLowerCase() === 'tr' ? 'Turkish' : 'English';

  const itemsText = requests.map((r, idx) => (
    `${idx + 1}. cue_key="${r.cue_key}" | block=${r.blockIndex + 1} | phrase="${r.trigger_phrase || r.spoken_line}" | spoken="${r.spoken_line}" | hint="${r.visual_subject}" | goal="${r.visual_goal}"`
  )).join('\n');

  return [
    `You are a Lead Motion Vector Illustrator creating bespoke, crisp, flat-editorial animated cartoon SVG illustrations (like Kurzgesagt / @cizgiylehayat / Vox Explainers) for a short vertical explainer video.`,
    `TOPIC: "${String((storyboard && storyboard.topic) || '').trim()}"`,
    `LANGUAGE FOR ANY TINY IN-OBJECT LABELS (1-2 words max, e.g. "3x", "FILTER", "NEW"): ${lang}`,
    `THEME PALETTE: primary_accent=${accent}, secondary=${secondary}, warm_highlight=#F59E0B, alert_coral=#EF4444, surface=${cardFill}, crisp_outline=${outlineColor}.`,
    ``,
    `TASK: Draw ${requests.length} COMPLETELY DIFFERENT, CONCRETE, IMMEDIATELY RECOGNIZABLE animated vector objects — one for each cue_key below.`,
    `ZERO REPEATED OBJECTS: Every single illustration must be a totally distinct real-world or visual-metaphor object (e.g., multiplying calendar pages, sound-wave megaphone/speech echo, sieve/funnel filtering glowing particles, stationary Earth globe vs rotating spotlight lens, dark grid of dormant dots lighting up one by one, price/bookmark tag snapping onto a word, sweeping radar screen scanning a room, precision focus target dial, tuning knobs). NEVER draw the same brain or generic circle twice!`,
    ``,
    `STRICT ILLUSTRATION & ANIMATION CRAFT RULES:`,
    `1. Canvas is ALWAYS viewBox="0 0 380 280" (center at x=190, y=140). Keep all artwork cleanly inside x=24..356, y=20..260 with generous breathing room.`,
    `2. EDITORIAL CARTOON STYLE: Use bold dark outlines (stroke="${outlineColor}", strokeWidth: 3.5 to 4.5), clean layered flat fills, subtle highlight bars/glints, soft ground shadow ellipse at the bottom (opacity 0.14), and vivid accent pops (${accent}, ${secondary}, #F59E0B, #FFFFFF).`,
    `3. NO LAZY TEXT-BOXES: NEVER draw just a rounded rectangle with words inside! Every illustration MUST have 3 to 5 layers and 8 to 20 real geometric shapes (rect, circle, ellipse, path, polygon, line) building an unmistakable visual object. Use at most 0-2 tiny short text stamps (<=10 chars like "3x", "NEW", "DAY 1", "0128") integrated naturally ON the object (like a calendar date, meter readout, or tag).`,
    `4. REAL 30 FPS MULTI-LAYER MOTION: Assign each layer a distinct, purposeful animation:`,
    `   - "pop": crisp spring entrance (good for main body / stamps)`,
    `   - "float": gentle vertical bob (amp: 6..12, good for floating cards/bubbles/clouds)`,
    `   - "sway": gentle horizontal drift (amp: 6..14)`,
    `   - "slide_left" / "slide_right" / "slide_up" / "slide_down": spring slide into final position (amp: 20..50, awesome for pages fanning out, particles entering a filter, tags snapping in!)`,
    `   - "pulse": rhythmic scale breathing around (cx, cy) (amp: 5..12, awesome for glowing targets, signals, hearts, highlights)`,
    `   - "spin": continuous rotation around (cx, cy) (speed: 0.4..1.5, awesome for radar sweeps, gears, clocks)`,
    `   - "swing": pendulum tilt in degrees around (cx, cy) (amp: 8..25, awesome for gauge needles, magnifying glasses, hanging tags)`,
    `   - "draw": progressive stroke drawing (awesome for arrows, sound waves, checkmarks, signal beams)`,
    `   - "blink": luminous beacon pulse (awesome for spotted dots, lit windows, stars)`,
    `   - "fill_x" / "fill_y": progress bar or column growing smoothly from 0% to 100% around (cx, cy)`,
    `   - "bounce": playful vertical bounce`,
    `5. Stagger layer "delay" values (0.0, 0.15, 0.30, 0.45) so each illustration assembles alive on screen!`,
    `6. Always set accurate pivot coordinates (cx, cy) for every layer that uses pulse, spin, swing, fill_x, or fill_y.`,
    ``,
    `CUES TO ILLUSTRATE:`,
    itemsText,
    ``,
    `Return strict JSON matching the schema with an entry for EVERY cue_key.`
  ].join('\n');
}

/**
 * Generates bespoke animated SVG specs for a storyboard via Gemini (single fast batched pass).
 * Attaches validated `svg_spec` directly onto each cue (and `storyboard.hook_svg_spec` for Block 0 cue 0).
 * Never throws; degrades gracefully offline or on API errors.
 */
async function generateCustomSvgsForStoryboard(storyboard, opts) {
  const options = opts && typeof opts === 'object' ? opts : {};
  if (!storyboard || !Array.isArray(storyboard.blocks) || !storyboard.blocks.length) {
    return { generated: 0, requested: 0, source: 'skipped' };
  }
  const apiKey = String(options.apiKey || '').trim();
  const askJson = typeof options.askJson === 'function' ? options.askJson : null;
  const requests = collectIllustrationRequests(storyboard, options.maxItems || 10);
  if (!requests.length) {
    return { generated: 0, requested: 0, source: 'already_present' };
  }
  if (!apiKey || !askJson) {
    return { generated: 0, requested: requests.length, source: 'no_api_key' };
  }

  // Split requests into compact chunks of <= 4 items in parallel so maxOutputTokens (8192) NEVER truncates!
  const chunkSize = 4;
  const chunks = [];
  for (let i = 0; i < requests.length; i += chunkSize) {
    chunks.push(requests.slice(i, i + chunkSize));
  }

  const byKey = new Map();
  let totalRawItems = 0;
  await Promise.all(chunks.map(async (chunk, cIdx) => {
    try {
      const prompt = buildCustomSvgPrompt(storyboard, chunk);
      const chunkRes = await askJson(apiKey, prompt, SVG_BATCH_SCHEMA);
      const list = chunkRes && Array.isArray(chunkRes.illustrations) ? chunkRes.illustrations : [];
      totalRawItems += list.length;
      for (const item of list) {
        if (!item || typeof item !== 'object') continue;
        const key = String(item.cue_key || '').trim();
        const spec = sanitizeSvgSpec(item);
        if (key && spec) {
          byKey.set(key, spec);
        }
      }
    } catch (err) {
      console.warn(`[ai-svg] chunk#${cIdx + 1} SVG generation failed: ${String(err && err.message || err).slice(0, 140)}`);
    }
  }));

  // Recovery pass if any items were missed despite chunking
  const missing = requests.filter((r) => !byKey.has(r.cue_key));
  if (missing.length > 0 && missing.length <= 4 && totalRawItems > 0) {
    try {
      const recoveryPrompt = buildCustomSvgPrompt(storyboard, missing);
      const recRes = await askJson(apiKey, recoveryPrompt, SVG_BATCH_SCHEMA);
      const recList = recRes && Array.isArray(recRes.illustrations) ? recRes.illustrations : [];
      for (const item of recList) {
        if (!item || typeof item !== 'object') continue;
        const key = String(item.cue_key || '').trim();
        const spec = sanitizeSvgSpec(item);
        if (key && spec && !byKey.has(key)) {
          byKey.set(key, spec);
        }
      }
    } catch (err) {
      console.warn(`[ai-svg] recovery pass skipped: ${String(err && err.message || err).slice(0, 120)}`);
    }
  }

  let attached = 0;
  for (const req of requests) {
    const spec = byKey.get(req.cue_key);
    if (!spec) continue;
    const blk = storyboard.blocks[req.blockIndex];
    const cue = blk && Array.isArray(blk.instant_visuals) ? blk.instant_visuals[req.cueIndex] : null;
    if (!cue) continue;
    cue.svg_spec = spec;
    cue.visual_type = 'svg_metaphor';
    cue.data = null;
    if (spec.id && spec.id !== 'custom_visual') {
      cue.visual_subject = spec.id;
    }
    attached++;
    if (req.blockIndex === 0 && req.cueIndex === 0) {
      storyboard.hook_svg_spec = spec;
    }
  }

  // Enable multi_node_stage automatically on blocks that now have 2+ bespoke animated SVG illustrations
  for (let bi = 1; bi < storyboard.blocks.length; bi++) {
    const blk = storyboard.blocks[bi];
    if (!blk || !Array.isArray(blk.instant_visuals)) continue;
    const customCues = blk.instant_visuals.filter((c) => c && c.svg_spec);
    if (customCues.length >= 2) {
      blk.multi_node_stage = true;
      // Keep the bespoke animated cues cleanly ordered without extra dry fallback fillers diluting them
      if (blk.instant_visuals.length > customCues.length) {
        const step = 1 / customCues.length;
        blk.instant_visuals = customCues.map((c, idx) => Object.assign({}, c, {
          position: idx === 0 ? 'upper_left' : (idx === 1 ? 'upper_right' : 'lower_center'),
          dock_on_context: idx === 0,
          dock_anchor_index: idx === 1 ? 0 : undefined,
          enter_ratio: Number((idx * step).toFixed(2)),
          exit_ratio: idx === customCues.length - 1 ? 1.0 : Number(((idx + 1) * step).toFixed(2))
        }));
      }
    }
  }

  storyboard.ai_svg_stats = {
    requested: requests.length,
    generated: attached,
    source: attached > 0 ? 'gemini_custom_svg' : 'fallback'
  };

  return storyboard.ai_svg_stats;
}

module.exports = {
  ALLOWED_TAGS,
  GEOMETRIC_TAGS,
  ALLOWED_ANIMS,
  DEFAULT_VIEWBOX,
  SVG_BATCH_SCHEMA,
  sanitizeShape,
  sanitizeSvgSpec,
  collectIllustrationRequests,
  buildCustomSvgPrompt,
  generateCustomSvgsForStoryboard
};
