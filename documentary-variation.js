/**
 * Tam otomatik rastgele hareket (Ken Burns) ve sahne geçiş motoru.
 * Kullanıcıdan manuel seçim istemez; her üretimde yeni bir tohumla
 * ardışık sahnelerde asla tekrar etmeyen hareketler ve dengeli geçişler üretir.
 */

const crypto = require('crypto');

const MOTION_MODES = Object.freeze([
  { id: 'zoom-in', label: 'Yavaş Yaklaşma' },
  { id: 'zoom-out', label: 'Yavaş Uzaklaşma' },
  { id: 'pan-left', label: 'Sola Kaydırma' },
  { id: 'pan-right', label: 'Sağa Kaydırma' },
  { id: 'pan-up', label: 'Yukarı Kaydırma' },
  { id: 'pan-down', label: 'Aşağı Kaydırma' },
  { id: 'diag-in-right', label: 'Diyagonal Yaklaşma (Sağ)' },
  { id: 'diag-out-left', label: 'Diyagonal Uzaklaşma (Sol)' }
]);

const MOTION_IDS = Object.freeze(MOTION_MODES.map((m) => m.id));
const MOTION_LABELS = Object.freeze(
  MOTION_MODES.reduce((acc, item) => {
    acc[item.id] = item.label;
    return acc;
  }, {})
);

const TRANSITION_MODES = Object.freeze([
  { id: 'cut', label: 'Sade Kesme', minDur: 0, maxDur: 0, weight: 28 },
  { id: 'fade', label: 'Yumuşak Crossfade', minDur: 0.24, maxDur: 0.40, weight: 28 },
  { id: 'dissolve', label: 'Hafif Doku Geçişi', minDur: 0.24, maxDur: 0.38, weight: 16 },
  { id: 'fadeblack', label: 'Kısa Kararma', minDur: 0.20, maxDur: 0.30, weight: 8 },
  { id: 'smoothleft', label: 'Yumuşak Sola Geçiş', minDur: 0.24, maxDur: 0.36, weight: 7 },
  { id: 'smoothright', label: 'Yumuşak Sağa Geçiş', minDur: 0.24, maxDur: 0.36, weight: 7 },
  { id: 'smoothup', label: 'Yumuşak Yukarı Geçiş', minDur: 0.24, maxDur: 0.34, weight: 3 },
  { id: 'smoothdown', label: 'Yumuşak Aşağı Geçiş', minDur: 0.24, maxDur: 0.34, weight: 3 }
]);

const TRANSITION_LABELS = Object.freeze(
  TRANSITION_MODES.reduce((acc, item) => {
    acc[item.id] = item.label;
    return acc;
  }, {})
);

function generateSeed() {
  return crypto.randomBytes(4).toString('hex').toUpperCase();
}

function normalizeSeed(raw) {
  const cleaned = String(raw || '').replace(/[^A-Za-z0-9_-]/g, '').trim().slice(0, 24);
  return cleaned || generateSeed();
}

function seedToUint32(seedText) {
  const hash = crypto.createHash('sha256').update(String(seedText)).digest();
  return hash.readUInt32BE(0) || 0x9e3779b9;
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

function pickWeighted(rand, items, avoidId) {
  const filtered = items.filter((item) => item.id !== avoidId);
  const pool = filtered.length ? filtered : items;
  const total = pool.reduce((sum, item) => sum + (item.weight || 1), 0);
  let target = rand() * total;
  for (const item of pool) {
    target -= (item.weight || 1);
    if (target <= 0) return item;
  }
  return pool[pool.length - 1];
}

function round2(n) {
  return Math.round(n * 100) / 100;
}

function buildVariationPlan(shotCount, rawSeed) {
  const count = Math.max(1, Math.round(Number(shotCount) || 1));
  const seed = normalizeSeed(rawSeed);
  const rand = mulberry32(seedToUint32(seed));

  const scenes = [];
  let prevMotion = '';
  for (let i = 0; i < count; i++) {
    const candidates = MOTION_MODES.filter((mode) => mode.id !== prevMotion);
    const picked = candidates[Math.floor(rand() * candidates.length)] || MOTION_MODES[0];
    const zoom = round2(0.20 + rand() * 0.14); // 0.20..0.34 subtle variation
    scenes.push({
      index: i,
      motion: picked.id,
      label: picked.label,
      zoom
    });
    prevMotion = picked.id;
  }

  const transitions = [];
  let prevTrans = '';
  for (let i = 0; i < Math.max(0, count - 1); i++) {
    const avoid = (prevTrans && prevTrans !== 'cut' && prevTrans !== 'fade') ? prevTrans : '';
    const picked = pickWeighted(rand, TRANSITION_MODES, avoid);
    const dur = picked.id === 'cut'
      ? 0
      : round2(picked.minDur + rand() * (picked.maxDur - picked.minDur));
    transitions.push({
      index: i,
      type: picked.id,
      label: picked.label,
      duration: dur
    });
    prevTrans = picked.id;
  }

  // En az 2 sahne varsa tamamı kesme olmasın; doğal çeşitlilik garantisi
  if (transitions.length >= 2 && transitions.every((t) => t.type === 'cut')) {
    const slot = Math.floor(rand() * transitions.length);
    const soft = rand() < 0.65 ? TRANSITION_MODES[1] : TRANSITION_MODES[2];
    transitions[slot] = {
      index: slot,
      type: soft.id,
      label: soft.label,
      duration: round2(soft.minDur + rand() * (soft.maxDur - soft.minDur))
    };
  }

  const motionSummary = scenes.map((s) => s.motion).join(' → ');
  const transitionSummary = transitions.length
    ? transitions.map((t) => (t.type === 'cut' ? 'cut' : `${t.type}(${t.duration.toFixed(2)}s)`)).join(', ')
    : 'none';

  return {
    seed,
    shotCount: count,
    scenes,
    transitions,
    motionSummary,
    transitionSummary
  };
}

function summarizeVariation(plan) {
  if (!plan) return null;
  const scenes = Array.isArray(plan.scenes) ? plan.scenes : [];
  const transitions = Array.isArray(plan.transitions) ? plan.transitions : [];
  return {
    seed: plan.seed,
    shot_count: scenes.length,
    motions: scenes.map((s) => s.motion),
    motion_labels: scenes.map((s) => MOTION_LABELS[s.motion] || s.motion),
    transitions: transitions.map((t) => ({
      type: t.type,
      label: TRANSITION_LABELS[t.type] || t.type,
      duration: t.duration
    })),
    summary: `#${plan.seed} · Hareket: ${scenes.map((s) => MOTION_LABELS[s.motion] || s.motion).join(' → ')}` +
      (transitions.length
        ? ` | Geçiş: ${transitions.map((t) => (t.type === 'cut' ? 'Kesme' : `${TRANSITION_LABELS[t.type] || t.type} ${t.duration.toFixed(2)}s`)).join(', ')}`
        : '')
  };
}

function buildMotionFilter(duration, motion, zoomDelta) {
  const frames = Math.max(8, Math.round(Math.max(0.4, Number(duration) || 1) * 30));
  const delta = Math.max(0.14, Math.min(0.36, Number(zoomDelta) || 0.32));
  const maxZ = (1 + delta).toFixed(3);
  const deltaText = delta.toFixed(3);
  const head = 'scale=1426:2534:flags=lanczos,zoompan=fps=30:d=1:s=1080x1920';
  const p = `min(1\\,on/${frames})`;

  if (motion === 'zoom-in') {
    return `${head}:z='1+${deltaText}*${p}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)',format=yuv420p`;
  }
  if (motion === 'zoom-out') {
    return `${head}:z='${maxZ}-${deltaText}*${p}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)',format=yuv420p`;
  }
  if (motion === 'pan-left') {
    return `${head}:z='${maxZ}':x='(iw-iw/zoom)*(1-${p})':y='(ih-ih/zoom)/2',format=yuv420p`;
  }
  if (motion === 'pan-up') {
    return `${head}:z='${maxZ}':x='(iw-iw/zoom)/2':y='(ih-ih/zoom)*(1-${p})',format=yuv420p`;
  }
  if (motion === 'pan-down') {
    return `${head}:z='${maxZ}':x='(iw-iw/zoom)/2':y='(ih-ih/zoom)*${p}',format=yuv420p`;
  }
  if (motion === 'diag-in-right') {
    const startZ = 1.04;
    const spanZ = Math.max(0.14, delta - 0.04).toFixed(3);
    return `${head}:z='${startZ.toFixed(2)}+${spanZ}*${p}':x='(iw-iw/zoom)*(0.25+0.50*${p})':y='(ih-ih/zoom)*(0.25+0.50*${p})',format=yuv420p`;
  }
  if (motion === 'diag-out-left') {
    const spanZ = Math.max(0.14, delta - 0.04).toFixed(3);
    const topZ = (1.04 + Number(spanZ)).toFixed(3);
    return `${head}:z='${topZ}-${spanZ}*${p}':x='(iw-iw/zoom)*(0.75-0.50*${p})':y='(ih-ih/zoom)*(0.75-0.50*${p})',format=yuv420p`;
  }
  // Default / pan-right
  return `${head}:z='${maxZ}':x='(iw-iw/zoom)*${p}':y='(ih-ih/zoom)/2',format=yuv420p`;
}

function clampTransitions(baseDurations, transitions) {
  const count = Array.isArray(baseDurations) ? baseDurations.length : 0;
  const clamped = [];
  for (let i = 0; i < Math.max(0, count - 1); i++) {
    const raw = (Array.isArray(transitions) && transitions[i]) ? transitions[i] : { type: 'cut', duration: 0 };
    const type = TRANSITION_LABELS[raw.type] ? raw.type : 'cut';
    if (type === 'cut') {
      clamped.push({ index: i, type: 'cut', label: TRANSITION_LABELS.cut, duration: 0 });
      continue;
    }
    const maxAllowed = Math.min(Number(baseDurations[i]) || 0.4, Number(baseDurations[i + 1]) || 0.4) * 0.35;
    const dur = Math.min(Math.max(0.16, Number(raw.duration) || 0.28), maxAllowed);
    if (dur < 0.12) {
      clamped.push({ index: i, type: 'cut', label: TRANSITION_LABELS.cut, duration: 0 });
    } else {
      clamped.push({
        index: i,
        type,
        label: TRANSITION_LABELS[type],
        duration: Math.round(dur * 1000) / 1000
      });
    }
  }
  return clamped;
}

function computeRenderDurations(baseDurations, clampedTransitions) {
  return baseDurations.map((dur, index) => {
    const base = Math.max(0.4, Number(dur) || 0.4);
    const tr = clampedTransitions[index];
    const extra = (tr && tr.type !== 'cut' && tr.duration > 0) ? tr.duration : 0;
    return Math.round((base + extra) * 1000) / 1000;
  });
}

function buildTransitionJoinArgs(segments, baseDurations, clampedTransitions, dest) {
  if (!Array.isArray(segments) || segments.length < 2) return null;
  const hasXfade = clampedTransitions.some((tr) => tr && tr.type !== 'cut' && tr.duration > 0);
  if (!hasXfade) return null;

  const args = ['-y'];
  segments.forEach((seg) => {
    args.push('-i', seg);
  });

  const filters = [];
  for (let i = 0; i < segments.length; i++) {
    filters.push(`[${i}:v]fps=30,settb=1/30,format=yuv420p,setpts=PTS-STARTPTS[v${i}]`);
  }

  let current = 'v0';
  let cumulativeBase = Math.max(0.4, Number(baseDurations[0]) || 0.4);
  for (let j = 0; j < segments.length - 1; j++) {
    const tr = clampedTransitions[j] || { type: 'cut', duration: 0 };
    const outLabel = `m${j}`;
    if (tr.type === 'cut' || !(tr.duration > 0)) {
      filters.push(`[${current}][v${j + 1}]concat=n=2:v=1:a=0,fps=30,settb=1/30,setpts=PTS-STARTPTS[${outLabel}]`);
    } else {
      const offset = Math.max(0.05, cumulativeBase).toFixed(3);
      const dur = tr.duration.toFixed(3);
      filters.push(`[${current}][v${j + 1}]xfade=transition=${tr.type}:duration=${dur}:offset=${offset},settb=1/30[${outLabel}]`);
    }
    current = outLabel;
    cumulativeBase += Math.max(0.4, Number(baseDurations[j + 1]) || 0.4);
  }

  filters.push(`[${current}]format=yuv420p[vout]`);
  args.push(
    '-filter_complex', filters.join(';'),
    '-map', '[vout]',
    '-an',
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', '30',
    '-movflags', '+faststart',
    dest
  );
  return args;
}

module.exports = {
  MOTION_MODES,
  MOTION_IDS,
  MOTION_LABELS,
  TRANSITION_MODES,
  TRANSITION_LABELS,
  generateSeed,
  normalizeSeed,
  buildVariationPlan,
  summarizeVariation,
  buildMotionFilter,
  clampTransitions,
  computeRenderDurations,
  buildTransitionJoinArgs
};
