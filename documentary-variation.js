/**
 * Tam otomatik rastgele hareket (Ken Burns) ve sahne geçiş motoru.
 * Kullanıcıdan manuel seçim istemez; her üretimde yeni bir tohumla
 * ardışık sahnelerde asla tekrar etmeyen hareketler ve dengeli geçişler üretir.
 */

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const CHAOS_VARIATION_HISTORY_FILE = path.join(__dirname, 'jobs', 'chaos_variation_history.json');
const chaosVariationMemory = new Map();

const CHAOS_SUBNICHES = Object.freeze([
  {
    id: 'speech_cues',
    label: 'Konuşurken Verilen İpuçları',
    prompt: 'Hidden verbal cues people leak while talking: subtle pronoun shifts, filler choices, defensive qualifiers, pacing drops, and phrasing slips.'
  },
  {
    id: 'persuasion_framing',
    label: 'İkna ve Yanılgı Kalıpları',
    prompt: 'Everyday persuasion and cognitive framing patterns: the "because" effect, contrast anchoring, illusion of choice, labeling, and how one word flips agreement.'
  },
  {
    id: 'word_shifts',
    label: 'Kelimelerin İlginç Anlam Kaymaları',
    prompt: 'Surprising word-meaning shifts and semantic drift: everyday words whose original meaning was completely different or opposite of what people assume today.'
  },
  {
    id: 'hidden_dynamics',
    label: 'İletişimdeki Gizli Dinamikler',
    prompt: 'Hidden dynamics in everyday conversations: strategic two-second silence, asking "what/how" instead of "why", verbal mirroring, and calm status cues.'
  }
]);

const CHAOS_OPENING_PATTERNS = Object.freeze([
  {
    id: 'direct_callout',
    label: 'Doğrudan İpucu Kancası',
    instruction: 'Open immediately with a sharp everyday conversational cue viewers recognize in under 2 seconds (e.g., noticing a single word someone slips into a sentence).'
  },
  {
    id: 'word_twist',
    label: 'Anlam Kayması Kancası',
    instruction: 'Open in under 2 seconds by contrasting what a familiar word means today with its surprising original meaning.'
  },
  {
    id: 'micro_swap',
    label: 'Tek Kelime Değişimi Kancası',
    instruction: 'Open in under 2 seconds by showing how swapping one tiny word flips how listeners react.'
  },
  {
    id: 'contrarian_fact',
    label: 'Ters Köşe Bilgi Kancası',
    instruction: 'Open in under 2 seconds by challenging a common communication myth with a crisp, concrete observation.'
  },
  {
    id: 'silent_trigger',
    label: 'Gizli Tepki Kancası',
    instruction: 'Open in under 2 seconds with a subtle conversational moment (a pause, a phrasing shift, or a framing trick) that quietly guides the outcome.'
  },
  {
    id: 'curiosity_question',
    label: 'Merak Sorusu Kancası',
    instruction: 'Open in under 2 seconds with one tight, intriguing question about why a specific word or phrasing pattern works so reliably.'
  }
]);

const CHAOS_VISUAL_TREATMENTS = Object.freeze([
  {
    id: 'sunlit_conversation',
    label: 'Aydınlık Günlük Sohbet',
    direction: 'Warm sunlit modern cafe or bright workspace conversations, crisp expressive hand gestures, natural eye contact, clear relatable faces.'
  },
  {
    id: 'editorial_tabletop',
    label: 'Temiz Stüdyo Masa Üstü',
    direction: 'Crisp bright studio tabletop photography: open blank leather books, wooden chess pieces, clean notebooks, hourglasses, or tangible symbolic objects without readable text.'
  },
  {
    id: 'modern_dialogue',
    label: 'Dengeli Toplantı ve Diyalog',
    direction: 'Clean sunlit office or bright studio discussion table, subtle body posture shifts, attentive listeners leaning forward, crisp shallow depth of field.'
  },
  {
    id: 'clear_visual_metaphor',
    label: 'Net Bilgilendirici Metafor',
    direction: 'Clean minimalist daylight editorial metaphors: balanced brass scales, two contrasting bright pathways, prism light refracting cleanly, or crisp everyday objects illustrating framing.'
  },
  {
    id: 'natural_portrait_cue',
    label: 'Doğal Işık İfade Yakın Plan',
    direction: 'Bright window-lit editorial close-ups highlighting calm attentive listening, a confident pause, eyebrow lift, or open-palm gesture in crisp natural light.'
  }
]);

const CHAOS_TOPIC_POOL = Object.freeze({
  en: Object.freeze([
    { subniche: 'persuasion_framing', topic: 'Why adding the word "because" makes people agree even to tiny requests' },
    { subniche: 'word_shifts', topic: 'Why the word "nice" originally meant foolish before flipping its meaning' },
    { subniche: 'speech_cues', topic: 'What it signals when someone suddenly switches from "I" to "we" mid-sentence' },
    { subniche: 'hidden_dynamics', topic: 'Why a two-second pause after someone finishes speaking reveals the real truth' },
    { subniche: 'persuasion_framing', topic: 'How replacing "but" with "and" instantly lowers defensiveness in an argument' },
    { subniche: 'word_shifts', topic: 'How the word "clue" started as a ball of yarn in Greek myth' },
    { subniche: 'speech_cues', topic: 'Why people who say "to be honest" often signal hesitation before a hard point' },
    { subniche: 'hidden_dynamics', topic: 'Why asking "what made you decide that" works better than asking "why"' },
    { subniche: 'persuasion_framing', topic: 'How offering two specific options quietly steers people away from saying no' },
    { subniche: 'word_shifts', topic: 'Why "awful" once meant inspiring awe instead of something terrible' },
    { subniche: 'speech_cues', topic: 'What repeating the last three words of a sentence does to a speaker' },
    { subniche: 'hidden_dynamics', topic: 'Why saying "thank you for waiting" persuades better than "sorry I am late"' }
  ]),
  tr: Object.freeze([
    { subniche: 'persuasion_framing', topic: 'Cümleye tek bir "çünkü" kelimesi eklemek ikna oranını neden katlar?' },
    { subniche: 'word_shifts', topic: 'İngilizcedeki "nice" kelimesi yüzyıllar önce neden tam tersi anlama geliyordu?' },
    { subniche: 'speech_cues', topic: 'Birinin cümle ortasında "ben" yerine "biz" demeye başlaması neyi ele verir?' },
    { subniche: 'hidden_dynamics', topic: 'Karşındaki sustuktan sonra iki saniye beklemek gerçek niyeti nasıl ortaya çıkarır?' },
    { subniche: 'persuasion_framing', topic: 'Tartışmada "ama" yerine "ve" kullanmak savunma duvarını nasıl indirir?' },
    { subniche: 'word_shifts', topic: 'Günlük dildeki "ipucu" ve "clue" kelimelerinin şaşırtıcı köken yolculuğu' },
    { subniche: 'speech_cues', topic: 'Konuşurken sık sık "açıkçası" diyen birinin zihninde o an ne olur?' },
    { subniche: 'hidden_dynamics', topic: '"Neden" yerine "seni buna ne yönlendirdi" diye sormak iletişimi nasıl açar?' },
    { subniche: 'persuasion_framing', topic: 'Tek soru yerine iki net seçenek sunmak "hayır" cevabını nasıl azaltır?' },
    { subniche: 'word_shifts', topic: 'Övgü sanılan bazı kelimelerin tarih boyunca nasıl tam tersi anlama kaydığı' },
    { subniche: 'speech_cues', topic: 'Karşındakinin son üç kelimesini aynalamak konuşmayı nasıl derinleştirir?' },
    { subniche: 'hidden_dynamics', topic: '"Geç kaldığım için özür dilerim" yerine "beklediğin için teşekkürler" demenin etkisi' }
  ])
});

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
    chaos_niche: plan.chaos_niche || undefined,
    render_mode: plan.render_mode || 'kenburns',
    animated_summary: plan.animated_summary || undefined,
    summary: `#${plan.seed}` +
      (plan.render_mode === 'remotion_v2'
        ? ' · Remotion Versiyon 2 (Anlık Görsel)'
        : plan.render_mode === 'remotion'
          ? ' · Remotion (React/SVG)'
          : plan.render_mode === 'storyboard_anim'
          ? ' · Görsel Senaryo Animasyonu'
          : plan.render_mode === 'vector_card'
            ? ' · Vektör Kart & Karakter'
            : plan.render_mode === 'animated'
              ? ' · Yerel Animasyon'
              : '') +
      ` · Hareket: ${scenes.map((s) => MOTION_LABELS[s.motion] || s.motion).join(' → ')}` +
      (transitions.length
        ? ` | Geçiş: ${transitions.map((t) => (t.type === 'cut' ? 'Kesme' : `${TRANSITION_LABELS[t.type] || t.type} ${t.duration.toFixed(2)}s`)).join(', ')}`
        : '') +
      (plan.chaos_niche && plan.chaos_niche.subniche_label
        ? ` | Açı: ${plan.chaos_niche.subniche_label} (${plan.chaos_niche.opening_label})`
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

function readChaosVariationHistory(historyFile) {
  const key = historyFile === null ? '__mem__' : (historyFile || CHAOS_VARIATION_HISTORY_FILE);
  if (historyFile === null) return chaosVariationMemory.get(key) || [];
  try {
    if (fs.existsSync(key)) {
      const parsed = JSON.parse(fs.readFileSync(key, 'utf8'));
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {}
  return chaosVariationMemory.get(key) || [];
}

function writeChaosVariationHistory(entries, historyFile) {
  const trimmed = Array.isArray(entries) ? entries.slice(-12) : [];
  const key = historyFile === null ? '__mem__' : (historyFile || CHAOS_VARIATION_HISTORY_FILE);
  chaosVariationMemory.set(key, trimmed);
  if (historyFile === null) return;
  try {
    fs.mkdirSync(path.dirname(key), { recursive: true });
    fs.writeFileSync(key, JSON.stringify(trimmed, null, 2));
  } catch {}
}

function pickFromDistinct(rand, items, avoidIds) {
  const blocked = new Set((avoidIds || []).filter(Boolean));
  const fresh = items.filter((item) => !blocked.has(item.id));
  const pool = fresh.length ? fresh : items;
  return pool[Math.floor(rand() * pool.length)] || items[0];
}

function pickChaosVariation(opts) {
  const options = opts || {};
  const seed = normalizeSeed(options.seed);
  const rand = mulberry32(seedToUint32(`${seed}:chaos-niche`));
  const history = readChaosVariationHistory(options.historyFile);
  const last = history.length ? history[history.length - 1] : null;
  const prevTwoOpenings = history.slice(-2).map((row) => row && row.openingPattern).filter(Boolean);
  const prevTwoVisuals = history.slice(-2).map((row) => row && row.visualTreatment).filter(Boolean);

  const subniche = pickFromDistinct(rand, CHAOS_SUBNICHES, last ? [last.subniche] : []);
  const openingPattern = pickFromDistinct(rand, CHAOS_OPENING_PATTERNS, prevTwoOpenings);
  const visualTreatment = pickFromDistinct(rand, CHAOS_VISUAL_TREATMENTS, prevTwoVisuals);
  const avoidOpenings = history
    .map((row) => String(row && row.openingLine || '').trim())
    .filter(Boolean)
    .slice(-6);

  const entry = {
    seed,
    subniche: subniche.id,
    openingPattern: openingPattern.id,
    visualTreatment: visualTreatment.id,
    openingLine: '',
    at: new Date().toISOString()
  };
  if (options.remember !== false) {
    writeChaosVariationHistory(history.concat([entry]), options.historyFile);
  }

  const promptDirective = [
    `Automatic Variation Seed: #${seed}.`,
    `Focus Lens (${subniche.label}): ${subniche.prompt}`,
    `Opening Hook Angle (${openingPattern.label}): ${openingPattern.instruction}`,
    `Visual Framing Treatment (${visualTreatment.label}): ${visualTreatment.direction}`,
    avoidOpenings.length
      ? `Do NOT repeat or closely paraphrase these recent opening sentences: ${avoidOpenings.join(' | ')}`
      : 'Start with a fresh, unexpected opening line that does not rely on generic clichés.'
  ].join('\n');

  return {
    seed,
    subniche,
    openingPattern,
    visualTreatment,
    avoidOpenings,
    promptDirective
  };
}

function rememberChaosOpening(openingLine, opts) {
  const line = String(openingLine || '').replace(/\s+/g, ' ').trim().slice(0, 180);
  if (!line) return;
  const options = opts || {};
  const history = readChaosVariationHistory(options.historyFile);
  if (history.length && (!options.seed || history[history.length - 1].seed === options.seed)) {
    history[history.length - 1].openingLine = line;
    writeChaosVariationHistory(history, options.historyFile);
  } else {
    writeChaosVariationHistory(history.concat([{
      seed: options.seed || generateSeed(),
      subniche: '',
      openingPattern: '',
      visualTreatment: '',
      openingLine: line,
      at: new Date().toISOString()
    }]), options.historyFile);
  }
}

function pickChaosTopic(opts) {
  const options = opts || {};
  const lang = String(options.lang || 'en').toLowerCase() === 'tr' ? 'tr' : 'en';
  const pool = CHAOS_TOPIC_POOL[lang] || CHAOS_TOPIC_POOL.en;
  const avoidText = String(options.avoid || '').trim().toLowerCase();
  const avoidList = new Set((Array.isArray(options.recent) ? options.recent : []).map((t) => String(t || '').trim().toLowerCase()));
  if (avoidText) avoidList.add(avoidText);
  const preferredSubniche = options.subniche ? String(options.subniche) : '';
  let candidates = pool.filter((item) => !avoidList.has(item.topic.toLowerCase()));
  if (!candidates.length) candidates = pool.slice();
  if (preferredSubniche) {
    const narrowed = candidates.filter((item) => item.subniche === preferredSubniche);
    if (narrowed.length) candidates = narrowed;
  }
  const seed = normalizeSeed(options.seed);
  const rand = mulberry32(seedToUint32(`${seed}:chaos-topic`));
  const picked = candidates[Math.floor(rand() * candidates.length)] || candidates[0];
  return { topic: picked.topic, subniche: picked.subniche, seed };
}

module.exports = {
  MOTION_MODES,
  MOTION_IDS,
  MOTION_LABELS,
  TRANSITION_MODES,
  TRANSITION_LABELS,
  CHAOS_SUBNICHES,
  CHAOS_OPENING_PATTERNS,
  CHAOS_VISUAL_TREATMENTS,
  CHAOS_TOPIC_POOL,
  CHAOS_VARIATION_HISTORY_FILE,
  generateSeed,
  normalizeSeed,
  buildVariationPlan,
  summarizeVariation,
  buildMotionFilter,
  clampTransitions,
  computeRenderDurations,
  buildTransitionJoinArgs,
  pickChaosVariation,
  rememberChaosOpening,
  pickChaosTopic
};
