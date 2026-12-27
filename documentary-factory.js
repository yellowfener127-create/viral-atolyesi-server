/**
 * Belgesel Fabrikası: kanal (epoch / chaos / therapy), Gemini yönetmen planı,
 * Pollinations 9:16 görsel, pan, ElevenLabs, FFmpeg.
 * Meme ve Voice Enjektör dosyalarına bağlı değildir.
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');
const crypto = require('crypto');
const { copyVoiceSettings } = require('./config/brandProfiles');
const {
  synthesizeSpeechAligned,
  spokenHookText,
  checkElevenCredits,
  ElevenLabsHookError
} = require('./elevenlabs-hook');
const { loadDocConfig } = require('./documentary-config');
const { averageHash, isFlat, tooSimilar, isStacked } = require('./documentary-image');
const storyLib = require('./documentary-story');
const reelQuality = require('./reel-quality');
const therapyIntro = require('./therapy-intro');
const { produceRecipe } = require('./documentary-run');
const aiProviderRouter = require('./ai-provider-router');

const OUT_W = 1080;
const OUT_H = 1920;
const OUT_FPS = 30;
const DOC_VOICES = Object.freeze({
  adam: 'pNInz6obpgDQGcFmaJgB',
  george: 'JBFqnCBsd6RMkjVDRZzb',
  brian: 'nPczCjzI2devNBz1zQrb',
  story: 'SAxJUlDKRc79XAyeWyMu',
  harrison: 'fCxG8OHm4STbIsWe4aT9'
});
const DOC_VOICE_LABELS = Object.freeze({
  [DOC_VOICES.adam]: 'Ses 1 - Adam (Tok & Derin)',
  [DOC_VOICES.george]: 'Ses 2 - George (Sinematik Anlatıcı)',
  [DOC_VOICES.brian]: 'Ses 3 - Brian (Derin & Tok)',
  [DOC_VOICES.story]: 'Ses 4 - Derin Hikâye',
  [DOC_VOICES.harrison]: 'Ses 5 - Harrison Gale (Kadifemsi & Derin)'
});
const DOC_VOICE_KEYS = Object.freeze({
  [DOC_VOICES.adam]: 'adam',
  [DOC_VOICES.george]: 'george',
  [DOC_VOICES.brian]: 'brian',
  [DOC_VOICES.story]: 'story',
  [DOC_VOICES.harrison]: 'harrison'
});
const DOC_VOICE_ALIASES = Object.freeze({
  ErXwobaYiN019PkySvjV: DOC_VOICES.george,
  VR6AewLTigWG4xSOukaG: DOC_VOICES.brian,
  auq43ws1oslv0tO4BDa7: DOC_VOICES.story
});
const DOC_VOICE_SETTINGS = Object.freeze({
  stability: 0.45,
  similarity_boost: 0.75,
  style: 0.35,
  use_speaker_boost: true,
  speed: 1.1
});
const DOC_PREVIEW_LINES = Object.freeze({
  en: 'The corridor was silent, and a buried truth finally found its voice.',
  tr: 'Koridor sessizdi ve gömülü bir gerçek sonunda sesini buldu.'
});

function resolveDocVoice(choice) {
  const raw = String(choice || '').trim();
  const key = raw.toLowerCase();
  const pool = Object.values(DOC_VOICES);
  let id = '';
  let pickedAtRandom = false;
  if (!key) {
    id = DOC_VOICES.adam;
  } else if (key === 'random' || key === 'rastgele') {
    id = pool[Math.floor(Math.random() * pool.length)];
    pickedAtRandom = true;
  } else if (DOC_VOICE_ALIASES[raw]) {
    id = DOC_VOICE_ALIASES[raw];
  } else if (pool.indexOf(raw) >= 0) {
    id = raw;
  } else if (key === 'adam' || key === 'deep' || key === 'ses1' || key === '1') {
    id = DOC_VOICES.adam;
  } else if (key === 'george' || key === 'antony' || key === 'cinematic' || key === 'ses2' || key === '2') {
    id = DOC_VOICES.george;
  } else if (key === 'brian' || key === 'arnold' || key === 'resonant' || key === 'tok' || key === 'ses3' || key === '3') {
    id = DOC_VOICES.brian;
  } else if (key === 'story' || key === 'narrator' || key === 'morgan' || key === 'ses4' || key === '4') {
    id = DOC_VOICES.story;
  } else if (key === 'harrison' || key === 'gale' || key === 'velvet' || key === 'ses5' || key === '5') {
    id = DOC_VOICES.harrison;
  } else if (/^[A-Za-z0-9]{10,40}$/.test(raw)) {
    id = raw;
  }
  if (!id) throw new DocumentaryError('Belgesel için listeden bir anlatıcı seç.', 400);
  return {
    id,
    label: DOC_VOICE_LABELS[id] || 'Özel ses',
    choice: pickedAtRandom ? 'random' : (DOC_VOICE_KEYS[id] || 'custom')
  };
}

function documentaryVoiceFromRequest(body) {
  const requested = String(
    (body && (body.voice_id || body.voiceId || body.narrator || body.voice)) || ''
  ).trim();
  const voice = resolveDocVoice(requested);
  console.log(`[belgesel] gelen voice_id=${requested || '(yok, Adam)'} -> ElevenLabs voice_id=${voice.id}`);
  return voice;
}

function shapeNarration(narration, tone) {
  let text = String(narration || '').replace(/\s+/g, ' ').trim();
  if (!text) return '';
  const hint = String(tone || '').toLowerCase();
  const wantsPause = /pause|duraks|breath|beat|dramatic|emphasis|emphas|vurg/.test(hint);
  const atStart = /beginning|start|opening|baş/.test(hint);
  if (wantsPause && atStart) text = `<break time="0.8s" /> ${text}`;
  if (wantsPause) text = text.replace(/([.!?])(\s+)/g, '$1 <break time="0.4s" />$2');
  return text;
}

function voiceSettingsForTone() {
  return DOC_VOICE_SETTINGS;
}

function isVoiceRestricted(err) {
  if (!(err instanceof ElevenLabsHookError)) return false;
  const status = Number(err.details && err.details.status);
  const msg = String(err.message || '');
  if (status === 402) return true;
  return /library voice|free users|cannot use|can not use|voice restriction|not available for|paid plan/i.test(msg);
}

function isVoiceFallbackError(err) {
  if (isVoiceRestricted(err)) return true;
  if (!(err instanceof ElevenLabsHookError)) return false;
  const status = Number(err.details && err.details.status);
  const msg = String(err.message || '');
  if (status === 404) return true;
  if (status === 400 && /voice|ses id|voice_id|voice id/i.test(msg)) return true;
  return /voice_not_found|invalid voice|unknown voice|voice does not exist|no voice/i.test(msg);
}

class DocumentaryError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.name = 'DocumentaryError';
    this.statusCode = statusCode || 500;
  }
}

function geminiModel() {
  const explicit = String(process.env.GEMINI_VOICE_MODEL || '').trim();
  if (explicit) return explicit;
  const shared = String(process.env.GEMINI_MODEL || '').trim();
  if (shared && shared !== 'gemini-2.0-flash') return shared;
  return 'gemini-3.5-flash-lite';
}

function geminiFailReason(err) {
  const name = String(err && err.name || '');
  const code = err && err.cause ? String(err.cause.code || err.cause.name || '') : '';
  const msg = String(err && err.message || '')
    .replace(/AIza[0-9A-Za-z_-]{8,}/g, 'AIzaREDACTED')
    .replace(/key=[^\s&]+/gi, 'key=REDACTED');
  return `${name} ${code} ${msg}`.replace(/\s+/g, ' ').trim().slice(0, 220);
}

function geminiCauseCode(err) {
  const seen = new Set();
  const stack = [err];
  while (stack.length) {
    const cur = stack.pop();
    if (!cur || typeof cur !== 'object' || seen.has(cur)) continue;
    seen.add(cur);
    if (cur.code) return String(cur.code);
    if (cur.cause) stack.push(cur.cause);
    if (Array.isArray(cur.errors)) stack.push(...cur.errors);
  }
  return '';
}

function geminiFailText(err) {
  const name = String(err && err.name || '');
  const code = geminiCauseCode(err);
  if (name === 'TimeoutError' || name === 'AbortError' || /timeout|aborted/i.test(String(err && err.message || ''))) {
    return 'Gemini süre dolmadan cevap yazmadı. Tekrar dene.';
  }
  if (code) return `Gemini bağlantısı koptu (${code}). Tekrar dene.`;
  return 'Gemini bağlantısı koptu. Tekrar dene.';
}

const DOC_MODEL_COOLDOWN_UNTIL = new Map();
const DOC_MODEL_COOLDOWN_MS = 180000;
const GLOBAL_GEMINI_KEY_POOL = [];
const GEMINI_KEY_COOLDOWN_UNTIL = new Map();
const GEMINI_KEY_INVALID = new Set();

function registerGeminiKeyPool(keys) {
  const flat = []
    .concat(Array.isArray(keys) ? keys : [])
    .concat(typeof keys === 'string' ? keys.split(/[\s,;]+/) : []);
  for (const raw of flat) {
    const k = String(raw || '').trim();
    if (k.length >= 15 && !GLOBAL_GEMINI_KEY_POOL.includes(k)) {
      GLOBAL_GEMINI_KEY_POOL.push(k);
    }
  }
  return GLOBAL_GEMINI_KEY_POOL.slice();
}

function markGeminiKeyQuota(key, ms = 15 * 60 * 1000) {
  const k = String(key || '').trim();
  if (k.length >= 15) GEMINI_KEY_COOLDOWN_UNTIL.set(k, Date.now() + ms);
}

function markGeminiKeyInvalid(key) {
  const k = String(key || '').trim();
  if (k.length >= 15) GEMINI_KEY_INVALID.add(k);
}

function resetGeminiKeyCooldowns() {
  GLOBAL_GEMINI_KEY_POOL.length = 0;
  GEMINI_KEY_COOLDOWN_UNTIL.clear();
  GEMINI_KEY_INVALID.clear();
}

function resolveOrderedGeminiKeys(primaryKey = '') {
  let dirKeys = [];
  try {
    const dk = require('./documentary-keys');
    if (dk && typeof dk.resolveDirectorGeminiKeys === 'function') {
      dirKeys = dk.resolveDirectorGeminiKeys() || [];
    }
  } catch {}
  const merged = []
    .concat(typeof primaryKey === 'string' ? primaryKey.split(/[\s,;]+/) : (Array.isArray(primaryKey) ? primaryKey : []))
    .concat(GLOBAL_GEMINI_KEY_POOL)
    .concat(dirKeys)
    .concat(String(process.env.GEMINI_API_KEYS || '').split(/[\s,;]+/))
    .concat([process.env.GEMINI_API_KEY || '', process.env.GOOGLE_API_KEY || ''])
    .map((k) => String(k || '').trim())
    .filter((k, idx, arr) => k.length >= 15 && arr.indexOf(k) === idx);
  const valid = merged.filter((k) => !GEMINI_KEY_INVALID.has(k));
  const pool = valid.length ? valid : merged;
  const now = Date.now();
  const healthy = [];
  const cooling = [];
  for (const k of pool) {
    const until = GEMINI_KEY_COOLDOWN_UNTIL.get(k) || 0;
    if (until > now) cooling.push({ k, until });
    else healthy.push(k);
  }
  cooling.sort((a, b) => a.until - b.until);
  return healthy.concat(cooling.map((x) => x.k));
}

function geminiCandidates() {
  const base = [...new Set(
    ['gemini-3-flash-preview', 'gemini-3.6-flash', geminiModel(), 'gemini-3.8-flash', 'gemini-3.5-flash-lite']
      .map((name) => String(name || '').trim())
      .filter(Boolean)
  )];
  const now = Date.now();
  const ready = [];
  const cooling = [];
  for (const m of base) {
    const until = DOC_MODEL_COOLDOWN_UNTIL.get(m) || 0;
    if (until > now) cooling.push({ m, until });
    else ready.push(m);
  }
  cooling.sort((a, b) => a.until - b.until);
  return ready.concat(cooling.map((x) => x.m));
}

function geminiIsDemand(status, message) {
  const msg = String(message || '');
  if (/high demand|spikes in demand|try again later|unavailable|overloaded|currently experiencing/i.test(msg)) return true;
  return status === 500 || status === 502 || status === 503 || status === 504;
}

function geminiIsQuota(status, message) {
  const msg = String(message || '');
  if (/high demand|spikes in demand/i.test(msg)) return false;
  return status === 429 || /quota|free_tier|exceeded your current quota|resource_exhausted/i.test(msg);
}

function geminiErrorMessage(data) {
  const msg = data && data.error && (data.error.message || data.error.status);
  return String(msg || '').replace(/\s+/g, ' ').trim().slice(0, 180);
}

async function geminiFetch(key, body, timeoutMs, model) {
  const name = model || geminiModel();
  return fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(name)}:generateContent`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': String(key || '').trim()
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs)
    }
  );
}

function runFfmpeg(ffmpegPath, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(ffmpegPath, args, { stdio: ['ignore', 'ignore', 'pipe'], windowsHide: true });
    let stderr = '';
    child.stderr.on('data', (d) => {
      stderr += d.toString();
      if (stderr.length > 160000) stderr = stderr.slice(-160000);
    });
    child.on('error', reject);
    child.on('close', (code) => {
      if (code === 0) return resolve();
      const lines = String(stderr || '').split(/\r?\n/).map((l) => l.trim()).filter((l) =>
        l && !/^ffmpeg version/i.test(l) && !/^built with/i.test(l) && !/^configuration:/i.test(l) && !/^libav/i.test(l)
      );
      const interesting = lines.filter((l) => /error|invalid|unable|no such|matches no/i.test(l));
      reject(new DocumentaryError((interesting.slice(-4).join(' ') || lines.slice(-4).join(' ') || `ffmpeg exit ${code}`).slice(0, 500)));
    });
  });
}

function probeDurationSec(ffprobePath, filePath) {
  return new Promise((resolve) => {
    const child = spawn(ffprobePath || 'ffprobe', [
      '-v', 'error',
      '-show_entries', 'format=duration',
      '-of', 'default=noprint_wrappers=1:nokey=1',
      filePath
    ], { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
    let out = '';
    child.stdout.on('data', (d) => { out += d.toString(); });
    child.on('close', () => {
      const n = Number(String(out).trim());
      resolve(Number.isFinite(n) ? n : 0);
    });
    child.on('error', () => resolve(0));
  });
}

function pickFont() {
  const candidates = process.platform === 'win32'
    ? ['C:\\Windows\\Fonts\\arialbd.ttf', 'C:\\Windows\\Fonts\\arial.ttf']
    : [
      '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',
      '/usr/share/fonts/truetype/freefont/FreeSansBold.ttf'
    ];
  return candidates.find((p) => {
    try { return fs.existsSync(p); } catch { return false; }
  }) || '';
}

function quoteDrawtext(value) {
  const body = String(value)
    .replace(/\\/g, '\\\\')
    .replace(/:/g, '\\:')
    .replace(/%/g, '\\%')
    .replace(/,/g, '\\,')
    .replace(/'/g, '\u2019');
  return `'${body}'`;
}

function wordCount(text) {
  return String(text || '')
    .replace(/\[[^\]]*\]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .length;
}

function captionCueWords(words) {
  let depth = 0;
  const out = [];
  for (const item of words || []) {
    let kept = '';
    for (const ch of String(item && item.word || '')) {
      if (ch === '[') {
        depth += 1;
        continue;
      }
      if (ch === ']' && depth > 0) {
        depth -= 1;
        continue;
      }
      if (depth === 0) kept += ch;
    }
    kept = kept.trim();
    if (kept) out.push({ word: kept, start: item.start, end: item.end });
  }
  return out;
}

function evenWordCues(text, duration) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const dur = Math.max(0.4, Number(duration) || 1);
  const slice = dur / Math.max(1, words.length);
  return words.map((word, i) => ({
    word,
    start: i * slice,
    end: Math.min(dur, (i + 1) * slice)
  }));
}

function captionPhrases(words, duration) {
  const list = captionCueWords(words).filter((item) => item && item.word);
  const dur = Math.max(0.4, Number(duration) || 0.4);
  if (!list.length) return [];
  const phrases = [];
  for (let i = 0; i < list.length; i += 4) {
    const chunk = list.slice(i, i + 4);
    chunk.forEach((item, k) => {
      const start = Math.max(0, Math.min(dur, Number(item.start) || 0));
      const next = k < chunk.length - 1
        ? Number(chunk[k + 1].start)
        : (i + 4 < list.length ? Number(list[i + 4].start) : dur);
      const end = Math.max(start + 0.05, Math.min(dur, Number.isFinite(next) ? next : dur));
      phrases.push({
        phrase: chunk.slice(0, k + 1).map((part) => part.word).join(' '),
        start,
        end: (i + k === list.length - 1) ? dur : end
      });
    });
  }
  return phrases;
}

function buildCaptionFilter(words, duration, fontFile) {
  const phrases = captionPhrases(words, duration);
  const font = fontFile
    ? `fontfile=${quoteDrawtext(fontFile.replace(/\\/g, '/'))}`
    : 'font=Arial';
  const base = Math.round(OUT_H * 0.74);
  const draws = phrases.map((cue) => {
    const start = cue.start.toFixed(3);
    const enable = `gte(t,${start})*lt(t,${cue.end.toFixed(3)})`;
    const fade = `min(1,(t-${start})/0.045)`;
    const shown = cue.phrase.replace(/'/g, '\u2019');
    return (
      `drawtext=${font}:text=${quoteDrawtext(shown)}` +
      `:fontsize=58:fontcolor=0xFFFFFF:borderw=4:bordercolor=0x000000` +
      `:shadowx=2:shadowy=2:shadowcolor=0x000000` +
      `:x=(w-text_w)/2:y='${base}-18*exp(-(t-${start})/0.07)'` +
      `:alpha='${fade}'` +
      `:expansion=none:enable='${enable}'`
    );
  });
  return draws.concat([
    `fps=${OUT_FPS}:start_time=0:round=near`,
    'setpts=PTS-STARTPTS',
    'setsar=1',
    'format=yuv420p'
  ]).join(',');
}

const STYLE_LOCK = ', period documentary photograph, natural light for that place and hour, realistic muted colors, no neon, no candy colors, no cartoon saturation, hyper-realistic, film grain';
const THERAPY_STYLE_LOCK = ', clean informative editorial photograph, bright balanced studio or natural daylight, crisp visual clarity, modern realistic colors, zero text, zero letters, no watermark, no logos';
const CHAOS_STYLE_LOCK = ', clean bright informative cinematic documentary photograph, crisp balanced natural or studio daylight, clear legible visual storytelling, modern realistic colors, zero text, zero letters, no watermark, no logos';
const STYLE_MARKS = [
  'cinematic dark horror/mystery documentary still',
  'cinematic dark historical documentary still',
  'surreal psychological thriller cinematography',
  'period documentary photograph',
  'restrained documentary photograph',
  'clean informative editorial photograph',
  'clean bright informative cinematic documentary photograph',
  'cinematic documentary photograph'
];

function cleanImagePrompt(raw) {
  let text = String(raw || '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/^["']+|["']+$/g, '')
    .trim();
  const lower = text.toLowerCase();
  let cut = text.length;
  for (const mark of STYLE_MARKS) {
    const at = lower.indexOf(mark);
    if (at >= 0 && at < cut) cut = at;
  }
  if (cut < text.length) text = text.slice(0, cut).replace(/[\s,.:;-]+$/g, '').trim();
  if (text.length > 1400) text = text.slice(0, 1400).replace(/\s+\S*$/, '').trim();
  const words = text.split(/\s+/).filter((word) => word.length > 1);
  if (words.length < 8) return '';
  return text;
}

function imageDetailRules() {
  return [
    'image_prompt is one concrete English frame, not a search keyword and not a caption.',
    'Write 80 to 120 words. Name the place, the era or the hour, the light that belongs there, at least three objects and their condition, what sits closest to the lens, and how far the camera is. Daylight, overcast, fire, candle, and a plain work lamp are allowed when the scene calls for them. Do not force night. Avoid neon, candy colors, and a cheerful advertisement look.',
    'If a person is in that moment, show that one person with a clear face: eyes, nose, mouth, and hair are visible. Not a silhouette and not a blurred face. Not a famous face. A line with no person does not gain one. No readable text and no logo.',
    'Do not add color grading or a style suffix. The editor locks the look.'
  ].join('\n');
}

function styleLockFor(channel) {
  const name = resolveDocChannel(channel);
  if (name === 'therapy') return THERAPY_STYLE_LOCK;
  if (name === 'chaos') return CHAOS_STYLE_LOCK;
  return STYLE_LOCK;
}

function withStyleLock(prompt, channel) {
  return String(prompt || '').replace(/[\s,.:;-]+$/g, '') + styleLockFor(channel);
}

function cleanTimestamp(raw) {
  const text = String(raw || '').trim();
  const match = text.match(/(\d+(?:\.\d+)?)\s*[-–]\s*(\d+(?:\.\d+)?)/);
  if (!match) return '';
  return `${match[1]}-${match[2]}`;
}

function cleanVoiceTone(raw) {
  return String(raw || '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 160);
}

function repairTruncatedJson(input) {
  let out = '';
  const stack = [];
  let inStr = false;
  let esc = false;
  for (const ch of String(input || '')) {
    out += ch;
    if (inStr) {
      if (esc) {
        esc = false;
        continue;
      }
      if (ch === '\\') {
        esc = true;
        continue;
      }
      if (ch === '"') inStr = false;
      continue;
    }
    if (ch === '"') {
      inStr = true;
      continue;
    }
    if (ch === '{' || ch === '[') stack.push(ch === '{' ? '}' : ']');
    else if ((ch === '}' || ch === ']') && stack.length) stack.pop();
  }
  if (inStr) {
    out = out.replace(/\\+$/, (slashes) => (slashes.length % 2 ? slashes.slice(0, -1) : slashes));
    out += '"';
  }
  out = out.replace(/,\s*$/, '');
  while (stack.length) out += stack.pop();
  return out;
}

function parseJsonLoose(text) {
  const cleaned = String(text || '')
    .replace(/^\uFEFF/, '')
    .replace(/```(?:json)?/gi, '')
    .replace(/```/g, '')
    .trim();
  const objAt = cleaned.indexOf('{');
  const arrAt = cleaned.indexOf('[');
  let start = objAt;
  if (arrAt >= 0 && (objAt < 0 || arrAt < objAt)) start = arrAt;
  if (start < 0) return null;
  let slice = cleaned.slice(start).replace(/,\s*([}\]])/g, '$1');
  for (let cut = 0; cut < 8; cut++) {
    const attempts = [slice, repairTruncatedJson(slice)];
    for (const attempt of attempts) {
      try {
        return JSON.parse(attempt);
      } catch {}
    }
    const prev = slice.lastIndexOf('}');
    if (prev <= 0) break;
    slice = slice.slice(0, prev).replace(/,\s*$/, '');
  }
  return null;
}

const MUSIC_MOODS = Object.freeze(['mystery', 'epic', 'sad', 'science']);
const MUSIC_VOLUME = 0.05;
const MUSIC_DIR = path.join(__dirname, 'assets', 'music');
const MUSIC_EXTS = new Set(['.mp3', '.wav', '.m4a', '.aac', '.ogg', '.flac']);
const MOOD_HINTS = Object.freeze({
  mystery: ['mystery', 'suspense', 'thriller', 'mysterious', 'dark', 'tension'],
  epic: ['epic', 'intense', 'cinematic', 'battle'],
  sad: ['sad', 'anxiety', 'grief', 'tense'],
  science: ['science', 'investigation', 'crime']
});

function cleanMusicMood(value, narrationBlob) {
  const key = String(value || '').toLowerCase();
  if (/epic|war|battle|savaş|kırıl/.test(key)) return 'epic';
  if (/sad|grief|collapse|çök|felaket|famine|kıtlık/.test(key)) return 'sad';
  if (/science|bilim|kanıt|evidence|discover/.test(key)) return 'science';
  if (/mystery|gizem|secret|tarih/.test(key)) return 'mystery';
  const blob = String(narrationBlob || '').toLowerCase();
  if (/war|battle|empire fell|invasion|revolution|conquest|army/.test(blob)) return 'epic';
  if (/famine|plague|death|collapse|ruin|disaster|starv|grief|extinct/.test(blob)) return 'sad';
  if (/science|experiment|discover|evidence|atom|orbit|vaccine|laboratory/.test(blob)) return 'science';
  return 'mystery';
}

function musicTokens(file) {
  return path.basename(file, path.extname(file))
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

function listMusicFiles() {
  let names = [];
  try {
    names = fs.readdirSync(MUSIC_DIR);
  } catch {
    throw new DocumentaryError('Müzik klasörü yok: assets/music');
  }
  const files = names
    .filter((name) => MUSIC_EXTS.has(path.extname(name).toLowerCase()))
    .map((name) => path.join(MUSIC_DIR, name))
    .filter((file) => {
      try { return fs.statSync(file).isFile(); } catch { return false; }
    });
  if (!files.length) throw new DocumentaryError('assets/music içinde müzik dosyası yok.');
  return files;
}

function musicFileForMood(mood) {
  const name = MUSIC_MOODS.indexOf(mood) >= 0 ? mood : 'mystery';
  const files = listMusicFiles();
  const hints = MOOD_HINTS[name] || MOOD_HINTS.mystery;
  const ranked = files.map((file) => {
    const tokens = musicTokens(file);
    const score = hints.reduce((n, hint) => n + (tokens.indexOf(hint) >= 0 ? 1 : 0), 0);
    return { file, score };
  });
  const matched = ranked.filter((row) => row.score > 0);
  const pool = matched.length ? matched : ranked;
  const pick = pool[Math.floor(Math.random() * pool.length)];
  return { mood: name, file: pick.file, title: path.basename(pick.file) };
}

function parseScenePlan(raw) {
  const parsed = parseJsonLoose(raw);
  if (!parsed) throw new DocumentaryError('Gemini sahne planı JSON döndürmedi.');
  const scenes = normalizeScenes(parsed);
  const blob = scenes.map((scene) => scene.narration).join(' ');
  const hinted = Array.isArray(parsed) ? '' : (parsed.music_mood || parsed.mood || '');
  return { scenes, music_mood: cleanMusicMood(hinted, blob) };
}

function normalizeScenes(data) {
  const raw = Array.isArray(data) ? data : (data && Array.isArray(data.scenes) ? data.scenes : []);
  const scenes = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const narration = spokenHookText(item.narration || item.text || '');
    const image_prompt = cleanImagePrompt(
      item.image_prompt || item.image_search_query || item.visual_search_query || item.prompt || ''
    );
    if (!narration || wordCount(narration) < 4 || !image_prompt) continue;
    scenes.push({
      timestamp_sec: cleanTimestamp(item.timestamp_sec || item.timestamp || ''),
      narration,
      image_prompt,
      voice_tone: cleanVoiceTone(item.voice_tone || item.tone || '') || 'deep documentary'
    });
  }
  if (scenes.length < 3) {
    throw new DocumentaryError('Sahne planı 3 sahneden kısa kaldı. Konuyu biraz daha açıp yeniden dene.');
  }
  return scenes.slice(0, 24);
}

function geminiParts(data) {
  const parts = data && data.candidates && data.candidates[0] && data.candidates[0].content
    ? data.candidates[0].content.parts
    : null;
  return Array.isArray(parts) ? parts : [];
}

function visibleGeminiText(data) {
  const parts = geminiParts(data);
  const visible = parts.filter((part) => part && part.text && !part.thought).map((part) => part.text).join('\n').trim();
  if (visible) return visible;
  return parts.filter((part) => part && part.text).map((part) => part.text).join('\n').trim();
}

function stripTopicDecor(line) {
  let text = String(line || '').trim();
  for (let i = 0; i < 4; i++) {
    const next = text
      .replace(/^[*_#>\-\d\.\)\s]+/, '')
      .replace(/^(\([^)]{0,48}\)\s*[:*\-–.]+\s*)+/i, '')
      .replace(/^(hidden fact|what-if|what if|topic|title|hook|konu|başlık|baslik)\s*[:*\-–.]+\s*/i, '')
      .replace(/^["'`“”]+|["'`“”*_:]+$/g, '')
      .trim();
    if (next === text) break;
    text = next;
  }
  return text.replace(/\s+/g, ' ').trim();
}

function isSpokenTopic(text) {
  if (!text || text.length < 8 || text.length > 180) return false;
  if (/^(hidden fact|what-if|topic|title|konu|başlık)\b/i.test(text)) return false;
  if (/^[\(\*_:]/.test(text)) return false;
  const words = text.split(/\s+/).filter(Boolean);
  return words.length >= 4 && words.length <= 22;
}

function cleanTopicLine(raw) {
  const source = String(raw || '').replace(/```[\s\S]*?```/g, ' ').trim();
  let parsed = '';
  const jsonStart = source.indexOf('{');
  const jsonEnd = source.lastIndexOf('}');
  if (jsonStart >= 0 && jsonEnd > jsonStart) {
    try {
      const obj = JSON.parse(source.slice(jsonStart, jsonEnd + 1));
      if (obj && obj.topic) parsed = String(obj.topic);
    } catch {}
  }
  const blob = parsed || source;
  const quoted = [];
  const quoteRe = /["“]([^"”\n]{8,180})["”]/g;
  let match;
  while ((match = quoteRe.exec(blob))) quoted.push(match[1]);
  const pieces = quoted.concat(blob.split(/\r?\n/));
  const cleaned = pieces.map(stripTopicDecor).filter(isSpokenTopic);
  cleaned.sort((a, b) => b.length - a.length);
  return (cleaned[0] || '').slice(0, 240);
}

const DOC_CHANNELS = Object.freeze(['epoch', 'chaos', 'therapy']);
const CHAOS_SUBREDDITS = Object.freeze(['LetsNotMeet', 'NoSleep', 'UnresolvedMysteries']);

function resolveDocChannel(raw) {
  const value = String(raw || 'epoch').trim().toLowerCase();
  if (!value || value === 'epoch' || value === 'umut' || value === 'epochlab' || value === 'epoch lab') return 'epoch';
  if (value === 'chaos' || value === 'kaos' || value === 'chaoslab' || value === 'chaos lab') return 'chaos';
  if (value === 'therapy' || value === 'terapi' || value === 'therapylab' || value === 'therapy lab') return 'therapy';
  throw new DocumentaryError('Kanal epoch, chaos veya therapy olmalı.', 400);
}

function isChaosPost(post) {
  if (!post || post.stickied || post.over_18 || post.promoted) return false;
  if (post.removed_by_category || post.banned_by) return false;
  const title = String(post.title || '').replace(/\s+/g, ' ').trim();
  const text = String(post.selftext || '').trim();
  if (title.length < 8 || text.length < 400) return false;
  if (/^\[(removed|deleted)\]$/i.test(text)) return false;
  const blob = `${title}\n${text}`.toLowerCase();
  if (/\b(child porn|csam|underage sex|preteen sex)\b/.test(blob)) return false;
  return true;
}

function pickChaosPost(posts, avoid) {
  const skip = String(avoid || '').trim().toLowerCase();
  const ranked = (Array.isArray(posts) ? posts : [])
    .filter(isChaosPost)
    .sort((a, b) => (Number(b.score) || 0) - (Number(a.score) || 0));
  const fresh = ranked.filter((post) => {
    const title = String(post.title || '').trim().toLowerCase();
    return title !== skip && String(post.id || '').toLowerCase() !== skip;
  });
  const pool = (fresh.length ? fresh : ranked).slice(0, 6);
  if (!pool.length) return null;
  return pool[Math.floor(Math.random() * Math.min(pool.length, 4))];
}

function shapeChaosStory(post) {
  const text = String(post.selftext || '').replace(/\s+/g, ' ').trim();
  return {
    id: String(post.id || ''),
    title: String(post.title || '').replace(/\s+/g, ' ').trim().slice(0, 300),
    subreddit: String(post.subreddit || ''),
    score: Number(post.score) || 0,
    permalink: String(post.permalink || ''),
    selftext: text.slice(0, 6000)
  };
}

function postsFromListing(json) {
  const children = json && json.data && Array.isArray(json.data.children) ? json.data.children : [];
  return children.map((child) => child && child.data).filter(Boolean);
}

async function officialReddit(pathname) {
  try {
    const res = await fetch(`https://www.reddit.com${pathname}`, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        Accept: 'application/json'
      },
      signal: AbortSignal.timeout(12000)
    });
    const type = String(res.headers.get('content-type') || '');
    if (!res.ok || type.includes('text/html')) return null;
    return await res.json();
  } catch {
    return null;
  }
}

async function arcticRows(params) {
  try {
    const res = await fetch(`https://arctic-shift.photon-reddit.com/api/posts/search?${params}`, {
      headers: {
        'User-Agent': 'ViralAtolyesiDocumentary/1.0 (local documentary tool)',
        Accept: 'application/json'
      },
      signal: AbortSignal.timeout(30000)
    });
    if (!res.ok) return [];
    const data = await res.json().catch(() => ({}));
    return Array.isArray(data.data) ? data.data : [];
  } catch {
    return [];
  }
}

async function arcticWindow(sub, query) {
  const now = Math.floor(Date.now() / 1000);
  const after = now - 14 * 24 * 3600;
  let before = now;
  const rows = [];
  for (let page = 0; page < 2; page++) {
    const params = new URLSearchParams({
      subreddit: sub,
      after: String(after),
      before: String(before),
      limit: '100',
      sort: 'desc'
    });
    const batch = await arcticRows(params);
    rows.push(...batch);
    if (batch.length < 100) break;
    const oldest = batch.reduce((min, row) => {
      const stamp = Number(row.created_utc) || min;
      return stamp < min ? stamp : min;
    }, before);
    if (!(oldest < before)) break;
    before = oldest;
  }
  const needle = String(query || '').replace(/\s+/g, ' ').trim().toLowerCase();
  if (!needle) return rows;
  const words = needle.split(/[^a-z0-9]+/).filter((word) => word.length > 3).slice(0, 6);
  return rows.filter((row) => {
    const blob = `${row.title || ''} ${String(row.selftext || '').slice(0, 1500)}`.toLowerCase();
    if (blob.includes(needle.slice(0, 80))) return true;
    if (!words.length) return false;
    const hits = words.filter((word) => blob.includes(word)).length;
    return hits >= Math.min(2, words.length);
  });
}

async function postsForSub(sub, query, state) {
  if (state.official) {
    const path = query
      ? `/r/${sub}/search.json?q=${encodeURIComponent(query)}&restrict_sr=1&sort=top&t=year&limit=25&raw_json=1`
      : `/r/${sub}/hot.json?limit=25&raw_json=1`;
    const data = await officialReddit(path);
    const posts = data ? postsFromListing(data) : null;
    if (posts && posts.length) return posts;
    state.official = false;
  }
  state.archive = true;
  return arcticWindow(sub, query);
}

async function storyById(id) {
  const clean = String(id || '').trim();
  if (!/^[a-z0-9]{4,12}$/i.test(clean)) return null;
  try {
    const data = await officialReddit(`/comments/${encodeURIComponent(clean)}.json?raw_json=1&limit=1`);
    const children = Array.isArray(data) && data[0] && data[0].data && data[0].data.children;
    const post = children && children[0] && children[0].data;
    if (post && isChaosPost(post)) return shapeChaosStory(post);
  } catch {}
  try {
    const res = await fetch(
      `https://arctic-shift.photon-reddit.com/api/posts/ids?ids=${encodeURIComponent(clean)}`,
      {
        headers: {
          'User-Agent': 'ViralAtolyesiDocumentary/1.0 (local documentary tool)',
          Accept: 'application/json'
        },
        signal: AbortSignal.timeout(20000)
      }
    );
    if (!res.ok) return null;
    const data = await res.json().catch(() => ({}));
    const post = Array.isArray(data.data) ? data.data[0] : null;
    if (!post || !isChaosPost(post)) return null;
    return shapeChaosStory(post);
  } catch {
    return null;
  }
}

async function pullChaosStory({ query, redditId, avoid } = {}) {
  const direct = await storyById(redditId);
  if (direct) {
    console.log(`[belgesel] reddit=r/${direct.subreddit} id=${direct.id} score=${direct.score}`);
    return direct;
  }
  const q = String(query || '').replace(/\s+/g, ' ').trim();
  const state = { official: true, archive: false };
  const searched = [];
  if (q.length >= 3) {
    for (const sub of CHAOS_SUBREDDITS) searched.push(...await postsForSub(sub, q, state));
  }
  let picked = pickChaosPost(searched, '');
  if (!picked && q.length < 3) {
    const hot = [];
    for (const sub of CHAOS_SUBREDDITS) hot.push(...await postsForSub(sub, '', state));
    picked = pickChaosPost(hot, avoid || q);
  }
  if (state.archive) console.log('[belgesel] Reddit JSON kapalı, halka açık arşiv kullanıldı.');
  if (!picked) {
    throw new DocumentaryError(
      q.length >= 3
        ? 'Bu aramayla Reddit hikayesi bulunamadı.'
        : 'Reddit korku ve gizem akışında kullanılabilir hikaye bulunamadı.',
      502
    );
  }
  const story = shapeChaosStory(picked);
  console.log(`[belgesel] reddit=r/${story.subreddit} id=${story.id} score=${story.score}`);
  return story;
}

async function suggestDocumentaryTopic({ lang, apiKey, avoid, channel }) {
  const resolved = resolveDocChannel(channel || 'epoch');
  const therapy = resolved === 'therapy';
  const chaos = resolved === 'chaos';
  const key = String(apiKey || '').trim();
  const history = storyLib.readTopicHistory(path.join(__dirname, 'jobs', 'topic_history.jsonl'));
  const freeReady = aiProviderRouter.hasAnyFreeProvider();
  if (!key && !freeReady) {
    if (chaos) {
      const variationLib = require('./documentary-variation');
      const v = variationLib.pickChaosVariation({ remember: false });
      return variationLib.pickChaosTopic({
        lang,
        avoid,
        recent: history.slice(-12),
        subniche: v.subniche.id,
        seed: v.seed
      }).topic;
    }
    throw new DocumentaryError('Aktif AI anahtarı yok. Araçlar → AI Motoru (0 TL) bölümünden ücretsiz bir Groq, OpenRouter veya Mistral anahtarı ekle.', 401);
  }
  const language = lang === 'tr' ? 'Turkish' : 'English';
  const previous = cleanTopicLine(avoid);
  const chaosVar = chaos ? require('./documentary-variation').pickChaosVariation({ remember: false }) : null;
  const examples = therapy
    ? (lang === 'tr'
      ? [
        'Öğrencileri gardiyan yapan bodrum',
        'İtaati ölçen elektrik deneyi',
        'Üçüzlerin bilmediği çalışma'
      ]
      : [
        'The basement that turned students into guards',
        'The shock test that measured obedience',
        'Three identical strangers and the study they never knew'
      ])
    : chaos
      ? (lang === 'tr'
        ? [
          'Cümleye tek bir "çünkü" eklemek iknayı neden katlar?',
          'Birinin "ama" yerine "ve" demesi tartışmayı nasıl çevirir?',
          'Günlük dildeki bir kelimenin tam tersi anlamdan gelmesi'
        ]
        : [
          'Why adding one word "because" doubles everyday persuasion',
          'What a sudden switch from "I" to "we" quietly reveals',
          'Why the word "nice" once meant the exact opposite'
        ])
      : (lang === 'tr'
        ? [
          'Nil on yıl kurusaydı ne olurdu?',
          'Konstantinopolis’i kurtaran fırtına',
          'İskenderiye kütüphanesi neden yok oldu?'
        ]
        : [
          'What if the Nile had dried up for ten years?',
          'The storm that saved Constantinople',
          'Why the Library of Alexandria vanished'
        ]);
  const prompt = (therapy
    ? [
      'Invent one new title for a short, sharp vertical documentary.',
      'The subject is dark psychology and one real psychological experiment.',
      'Think of documented studies such as the Stanford Prison Experiment, the Milgram obedience study, or the secret triplets study.',
      `Write it in ${language}, the way a viewer would read it on screen.`,
      '8 to 16 words. Name the experiment, the test, or the people who were studied.',
      'No self-help, no therapy advice, and no fictional horror.'
    ]
    : chaos
      ? [
        'Invent one fresh, curiosity-inducing title for a bright, crisp 18-19 second Chaos Lab short video.',
        'Niche: Language, Words & Communication Secrets (speech cues people give when talking, persuasion and cognitive framing patterns, surprising word-meaning shifts/etymology, hidden everyday communication dynamics).',
        chaosVar ? `Focus angle for this run: ${chaosVar.subniche.prompt}` : '',
        chaosVar ? `Hook style: ${chaosVar.openingPattern.instruction}` : '',
        `Write it in ${language}, the way a viewer would read it on screen.`,
        '7 to 14 words. Crisp, concrete, curious, informative—never dark horror or scary clickbait.'
      ].filter(Boolean)
      : [
        'Invent one new title for a short, sharp vertical history documentary.',
        `Write it in ${language}, the way a viewer would read it on screen.`,
        '8 to 16 words. Concrete place, person from history, or a what-if question.'
      ]).concat([
    'Return JSON only: {"topic":"..."}',
    'The topic value is plain text. No label, no parentheses, no asterisk, no quotes inside it.',
    'Do not copy these examples. Match their tone:',
    examples.join('\n'),
    previous ? `Do not repeat: ${previous}` : '',
    history.length ? `Do not repeat these titles: ${history.slice(-12).join(' | ')}` : ''
  ]).filter(Boolean).join('\n');
  if (freeReady) {
    let lastFreeErr = null;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const res = await aiProviderRouter.callAiJson({
          prompt: attempt === 0 ? prompt : `${prompt}\nGive a completely different fresh title.`,
          maxOutputTokens: 320,
          temperature: attempt === 0 ? 0.7 : 0.9,
          timeoutMs: 30000
        });
        const candidate = (res.data && typeof res.data.topic === 'string') ? res.data.topic : res.text;
        const topic = cleanTopicLine(candidate);
        if (topic.length >= 8 && topic.toLowerCase() !== previous.toLowerCase() && !storyLib.similarTopic(topic, history)) {
          console.log(`[belgesel] konu (${res.provider}/${res.model})`);
          storyLib.rememberTopic(path.join(__dirname, 'jobs', 'topic_history.jsonl'), topic);
          return topic;
        }
        lastFreeErr = new DocumentaryError('AI çok kısa veya tekrarlı bir konu döndürdü.');
      } catch (err) {
        lastFreeErr = new DocumentaryError(err && err.message ? err.message : 'Ücretsiz AI konu yazamadı.', (err && err.statusCode) || 503);
        break;
      }
    }
    throw lastFreeErr || new DocumentaryError('Ücretsiz AI konu yazamadı.');
  }
  let lastError = null;
  const models = geminiCandidates();
  for (let modelIndex = 0; modelIndex < models.length; modelIndex++) {
    const model = models[modelIndex];
    let jsonMode = true;
    for (let attempt = 0; attempt < 2; attempt++) {
      let res;
      let data;
      const generationConfig = { maxOutputTokens: 256 };
      if (jsonMode) generationConfig.responseMimeType = 'application/json';
      try {
        res = await geminiFetch(key, {
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig
        }, 25000, model);
        data = await res.json().catch(() => ({}));
      } catch (err) {
        console.log(`[belgesel] gemini konu model=${model} ${geminiFailReason(err)}`);
        lastError = new DocumentaryError(geminiFailText(err), 503);
        jsonMode = false;
        continue;
      }
      if (res.ok) {
        const topic = cleanTopicLine(visibleGeminiText(data));
        if (topic.length >= 8 && topic.toLowerCase() !== previous.toLowerCase() && !storyLib.similarTopic(topic, history)) {
          if (model !== models[0]) console.log(`[belgesel] gemini konu model=${model}`);
          storyLib.rememberTopic(path.join(__dirname, 'jobs', 'topic_history.jsonl'), topic);
          return topic;
        }
        lastError = new DocumentaryError('Gemini çok kısa bir konu döndürdü.');
        break;
      }
      const detail = geminiErrorMessage(data);
      console.log(`[belgesel] gemini konu model=${model} http=${res.status} ${detail}`);
      const blob = JSON.stringify(data).slice(0, 500);
      if (geminiIsQuota(res.status, detail)) throw new DocumentaryError(quotaMessage(blob), 429);
      if (res.status === 401 || res.status === 403) {
        throw new DocumentaryError('Gemini API anahtarı geçersiz. Araçlar listesinden başka bir anahtar seç.', 401);
      }
      if (res.status === 400 && jsonMode) {
        jsonMode = false;
        continue;
      }
      if (res.status === 404) break;
      if (geminiIsDemand(res.status, detail)) {
        lastError = new DocumentaryError('Gemini şu an çok yoğun. Birkaç saniye sonra tekrar dene.', 503);
        if (attempt === 0) {
          await new Promise((resolve) => setTimeout(resolve, 1000));
          continue;
        }
        break;
      }
      throw new DocumentaryError(`Gemini konu yazamadı (${res.status}).`, res.status);
    }
  }
  throw lastError || new DocumentaryError('Gemini konu yazamadı.');
}

function quotaMessage(detail) {
  const m = String(detail || '').match(/retry in\s+([\d.]+)s/i);
  if (!m) return 'Gemini ücretsiz günlük hakkı doldu. Araçlar bölümünden başka anahtarı aktif yap.';
  const sec = Number(m[1]);
  const h = Math.floor(sec / 3600);
  const min = Math.round((sec % 3600) / 60);
  return `Gemini ücretsiz günlük hakkı doldu. Yaklaşık ${h} saat ${min} dakika sonra yeniden açılır.`;
}

function narrationPerformanceRules() {
  return [
    'Sen profesyonel bir belgesel anlatıcısısın. Yazdığın her cümle ElevenLabs tarafından yüksek sesle okunacak.',
    'Köşeli parantez, sahne direktifi ve duygu etiketi yazma. [whisper], [dramatic pause], [tension building] ve buna benzer hiçbir etiket kullanma. ElevenLabs bunları kelime olarak okur.',
    'Duyguyu ve tonu tamamen metnin yapısıyla ver.',
    '1. Kısa, sarsıcı cümleler kur. Heyecan, korku, gizem ve trajedi anlarında cümleyi daha da kısalt.',
    '2. Gerilimi kısa cümle ve virgülle kur. Üç noktayı (...) bütün filmde en fazla iki kez kullan.',
    '3. Stratejik büyük harf vurgusu kullan: yalnızca birkaç kelime, asla bütün bir cümle. Merakı açık tutan akıcı bir dil kullan.',
    'Anlatım keskin olsun. Az kelimeyle, tekrar etmeden, konuyu hızlı söyle ve geç.',
    'Üç noktayı (...) bütün filmde en fazla iki kez kullan. Uzun durak yalnızca oradadır. Diğer cümleler tek nokta, soru işareti veya ünlemle biter.',
    'Narration is only the words to be spoken. No square brackets. No stage directions. No pause commands.',
    'image_prompt stays a visual description and contains none of these labels.',
    'Every word in narration is spoken and counts toward the spoken word total.'
  ].join('\n');
}

function openingShockRules() {
  return [
    'The first 3 seconds decide if the viewer stays. Do not open with a calm introduction.',
    'Scene 1 is one sentence, 6 to 12 spoken words. It states the core causal claim of this film. End it with a period or a question mark, not an ellipsis. Do not write timestamps.',
    'That claim is what the later scenes prove. It is not a side detail and not a twist stolen from the ending.',
    'Bad opening: "Grandpa left." Good opening: "The last message he left is what ruined the house."',
    'Scene 2 is the first cause. Each later scene is the next effect of the scene before it. Do not start a second story. Do not repeat the teaser word for word.',
    'Scene 1 voice_tone is "urgent, hard, no pause at the start".'
  ].join('\n');
}

function causalDocumentaryRules() {
  return [
    'This film is 40 to 50 seconds. Aim for 80 to 90 spoken words. Stay between 75 and 100.',
    'Use 5 scenes. A breath sits between scenes so the tension can rise. Do not dump every fact in one breath.',
    'No logic errors. No dreams. No absurd coincidences. No link that the evidence does not support.',
    'Each beat causes the next. A leads to B through a concrete object, wound, record, or action. If a link is not supported, cut it.',
    'Scene 1 states the core claim of this film, not a side detail. That one sentence is the story.',
    'The last scene is the lock, not a twist. The final fact makes the earlier facts fit. Do not add a dream, a secret double, or a villain the evidence never caused.'
  ].join('\n');
}

function therapyPlanPrompt(topic, language, retryNote) {
  return [
    'You are the director of a clean, curiosity-inducing vertical informative short video for Therapy Lab.',
    'Keep the tone calm, clear, bright, and intellectually engaging. Never force dark, gloomy, horror, or scary imagery.',
    `Topic: ${topic}`,
    `Narration language: ${language}.`,
    causalDocumentaryRules(),
    'Do not write timestamps. Duration is measured from the recording.',
    'Explain the real science, human behavior, body, brain, or everyday mechanism clearly and accurately. Do not invent fake studies.',
    narrationPerformanceRules(),
    'image_prompt MUST literally illustrate the exact action, object, physiological mechanism, or visual metaphor spoken in that specific scene.',
    'Write 50 to 95 concrete English words per image_prompt. Use clean, bright or balanced studio or natural daylight. Every scene must depict a distinct visual subject so consecutive scenes never repeat the same room or object. Modern clothing, modern rooms, clean scientific visual metaphors, and everyday objects are encouraged. Zero readable text, zero letters, no watermark, no logos, no famous faces.',
    'Example: "A person in crisp modern smart-casual attire stifling a quiet yawn right before stepping into a bright sunlit modern conference room, soft natural daylight through glass windows, clean editorial composition, shallow depth of field, zero text, no watermark."',
    'voice_tone is a short English direction for the narrator, such as "calm, curious, clear, warm pacing".',
    'music_mood is exactly one of mystery, epic, sad, science. Prefer science for informative explainers.',
    'Do not ask for famous living people, logos, or copyrighted film stills.',
    'No markdown and no commentary.',
    retryNote ? `Fix: ${retryNote}` : '',
    'Return only a JSON object with music_mood and a scenes array. Each scene has narration, image_prompt, and voice_tone.',
  ].filter(Boolean).join('\n');
}

function chaosNichePlanPrompt(topic, language, retryNote, variationContext) {
  const directive = variationContext && variationContext.promptDirective
    ? String(variationContext.promptDirective)
    : '';
  return [
    'You are the director of a crisp, curiosity-inducing vertical short video for Chaos Lab: Language, Words & Communication Secrets.',
    'Niche focus: subtle speech cues people give while talking, persuasion and cognitive framing patterns, surprising word-meaning shifts (etymology / semantic drift), and hidden everyday communication dynamics.',
    'Keep the tone curious, clear, fluent, energetic, and informative. NEVER write dark horror, gloomy mystery, or fear-mongering.',
    `Topic: ${topic}`,
    `Narration language: ${language}.`,
    'Pacing & length: designed for a tight 18 to 19 second short video. Use 5 crisp scenes totaling 46 to 56 spoken words (stay between 42 and 62 words).',
    'Hook rule (first 2 seconds): Scene 1 MUST be one punchy, curiosity-sparking sentence of 5 to 10 spoken words that hooks the viewer immediately without spoiling the payoff.',
    'Scenes 2, 3, and 4 unfold the real communication mechanism, persuasion pattern, or word-meaning shift clearly with concrete everyday examples. Scene 5 delivers a memorable, crisp takeaway that pays off Scene 1.',
    'Do not write timestamps. Duration is measured from the recording.',
    narrationPerformanceRules(),
    'Visual style: bright, clean, legible editorial photography concretely illustrating conversation cues, persuasion framing, or word-meaning shifts in sunlit or balanced studio lighting. Never dark, gloomy, or horror scenes.',
    'Write 50 to 90 concrete English words per image_prompt. Every scene must feature a distinct angle, subject, or clear visual metaphor so consecutive scenes never fall into the same pattern. Zero readable text, zero letters, no speech bubbles, no watermark, no logos, no famous faces.',
    'Example: "Two colleagues talking across a sunlit modern cafe table as the speaker leans forward with an open-palm gesture while the listener relaxes and nods attentively, warm balanced natural window light, crisp shallow depth of field, clean editorial composition, zero text, no watermark."',
    directive,
    'voice_tone is a short English direction for the narrator, such as "curious, crisp, lively, clear conversational pacing".',
    'music_mood is exactly one of mystery, epic, sad, science. Prefer science for crisp informative communication explainers.',
    'Do not ask for famous living people, logos, or copyrighted film stills.',
    'No markdown and no commentary.',
    retryNote ? `Fix: ${retryNote}` : '',
    'Return only a JSON object with music_mood and a scenes array. Each scene has narration, image_prompt, and voice_tone.'
  ].filter(Boolean).join('\n');
}

function chaosPlanPrompt(story, language, retryNote) {
  return [
    'You are the director of a vertical horror and mystery documentary.',
    'Turn the source post into an original micro-documentary in a dark cinematic voice.',
    'Do not quote the post. Do not say Reddit, subreddit, or the author name.',
    openingShockRules(),
    `Source title: ${story.title}`,
    `Source text: ${story.selftext}`,
    'Keep only source events that cause the next event. Drop dreams, omens, and coincidences. Do not invent a cause the source does not support.',
    'Premise only. Invent new characters and a new order of events. Do not copy sentences from the source.',
    `Narration language: ${language}.`,
    causalDocumentaryRules(),
    'Do not write timestamps. Duration is measured from the recording.',
    narrationPerformanceRules(),
    imageDetailRules(),
    'Example: "An empty motel corridor at 3 a.m., camera low and close to the wet carpet. One fluorescent tube flickers just above the lens, greenish, in a rusted housing. Wet footprints lead to a door ajar at the far end, the chain lock hanging open. A plastic ice bucket lies on its side in the foreground, melt water spreading toward the camera. A long strip of wallpaper has peeled down to the plaster. No person is in frame, only the dark gap of the open door."',
    'voice_tone is a short English direction for the narrator, such as "hushed, tense, pause after the first sentence".',
    'music_mood is exactly one of mystery, epic, sad, science.',
    'mystery is secrets and dread. epic is pursuit and rupture. sad is loss and aftermath. science is evidence and explanation.',
    'The music bed is chosen from the local suspense library: tension, mystery, dark investigation, intense thriller, and cinematic anxiety. Pick the closest mood.',
    'Do not ask for famous living people, logos, or copyrighted film stills.',
    'No markdown and no commentary.',
    retryNote ? `Fix: ${retryNote}` : '',
    'Return only a JSON object with music_mood and a scenes array. Each scene has narration, image_prompt, and voice_tone.',
  ].filter(Boolean).join('\n');
}

async function askGeminiPlan(topic, lang, apiKey, retryNote, source, channel, variationContext) {
  const key = String(apiKey || '').trim();
  const freeReady = aiProviderRouter.hasAnyFreeProvider();
  if (!key && !freeReady) throw new DocumentaryError('Aktif AI anahtarı yok. Araçlar → AI Motoru (0 TL) bölümünden ücretsiz bir Groq, OpenRouter veya Mistral anahtarı ekle.', 401);
  const language = lang === 'tr'
    ? 'Turkish'
    : 'English';
  const prompt = source && source.selftext
    ? chaosPlanPrompt(source, language, retryNote)
    : channel === 'therapy'
      ? therapyPlanPrompt(topic, language, retryNote)
      : channel === 'chaos'
        ? chaosNichePlanPrompt(topic, language, retryNote, variationContext)
        : [
      'You are the director of a vertical documentary.',
      'Write one plan that the editor, image generator, and voice actor must follow together.',
      `Topic: ${topic}`,
      `Narration language: ${language}.`,
      'Stay on one documented chain: a decision, a record, a place, or a physical force. A what-if still moves by that chain, not by legend or luck.',
      causalDocumentaryRules(),
      'Do not write timestamps. Duration is measured from the recording.',
      openingShockRules(),
      narrationPerformanceRules(),
      imageDetailRules(),
      'Example: "A ruined Roman library at night, seen low through drifting smoke. Wet marble columns stand in a row, one cracked, soot caught in the fluting. Scorched scrolls lie in the foreground, edges curled, ash stuck to the stone. A single oil lamp burns on a fallen lectern, lighting only the nearest scroll and the grain of the marble. Rain has pooled in the cracks. No faces and no readable letters."',
      'voice_tone is a short English direction for the narrator, such as "mysterious, deep, dramatic pause at the beginning".',
      'music_mood is exactly one of mystery, epic, sad, science, chosen from the tone of the whole film.',
      'mystery is secrets and old history. epic is war and rupture. sad is collapse, famine, and disaster. science is evidence and explanation.',
      'The music bed is chosen from the local suspense library: tension, mystery, dark investigation, intense thriller, and cinematic anxiety. Pick the closest mood.',
      'Do not ask for famous living people, logos, or copyrighted film stills.',
      'No markdown and no commentary.',
      retryNote ? `Fix: ${retryNote}` : '',
      'Return only a JSON object with music_mood and a scenes array. Each scene has narration, image_prompt, and voice_tone.',
    ].filter(Boolean).join('\n');
  const schema = {
    type: 'OBJECT',
    properties: {
      music_mood: { type: 'STRING', enum: MUSIC_MOODS },
      scenes: {
        type: 'ARRAY',
        items: {
          type: 'OBJECT',
          properties: {
            timestamp_sec: { type: 'STRING' },
            narration: { type: 'STRING' },
            image_prompt: { type: 'STRING' },
            voice_tone: { type: 'STRING' }
          },
          required: ['narration', 'image_prompt', 'voice_tone']
        }
      }
    },
    required: ['music_mood', 'scenes']
  };
  if (freeReady) {
    try {
      const res = await aiProviderRouter.callAiProvider({
        prompt: `${prompt}\n\nReturn strictly valid JSON matching this schema:\n${JSON.stringify(schema)}`,
        jsonMode: true,
        maxOutputTokens: 8192,
        temperature: 0.45,
        timeoutMs: 75000
      });
      console.log(`[belgesel] senaryo (${res.provider}/${res.model})`);
      return res.text;
    } catch (err) {
      throw new DocumentaryError(err && err.message ? err.message : 'Ücretsiz AI senaryo yazamadı.', (err && err.statusCode) || 503);
    }
  }
  const candidateKeys = resolveOrderedGeminiKeys(apiKey);
  if (!candidateKeys.length) throw new DocumentaryError('Aktif AI anahtarı yok. Araçlar → AI Motoru (0 TL) bölümünden ücretsiz bir Groq, OpenRouter veya Mistral anahtarı ekle.', 401);
  const models = geminiCandidates();
  let lastError = new DocumentaryError('Gemini şu an meşgul. Birkaç saniye bekleyip yeniden üret.', 503);
  for (let ki = 0; ki < candidateKeys.length; ki++) {
    const activeKey = candidateKeys[ki];
    const keyTag = `...${activeKey.slice(-4)}`;
    let keyQuotaHit = false;
    let keyInvalidHit = false;
    for (let modelIndex = 0; modelIndex < models.length && !keyQuotaHit && !keyInvalidHit; modelIndex++) {
      const model = models[modelIndex];
      let jsonMode = true;
      let thinking = true;
      for (let attempt = 0; attempt < 2; attempt++) {
        const generationConfig = { maxOutputTokens: 8192 };
        if (thinking) generationConfig.thinkingConfig = { thinkingLevel: 'LOW' };
        if (jsonMode) {
          generationConfig.responseMimeType = 'application/json';
          generationConfig.responseSchema = schema;
        }
        let res;
        let data;
        try {
          res = await geminiFetch(activeKey, {
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig
          }, 60000, model);
          data = await res.json().catch(() => ({}));
        } catch (err) {
          console.log(`[belgesel] gemini senaryo key=${keyTag} model=${model} ${geminiFailReason(err)}`);
          if (thinking) thinking = false;
          else jsonMode = false;
          if (attempt === 0) {
            await new Promise((resolve) => setTimeout(resolve, 1000));
            continue;
          }
          lastError = new DocumentaryError(geminiFailText(err), 503);
          break;
        }
        if (res.ok) {
          const text = visibleGeminiText(data);
          if (!text) {
            lastError = new DocumentaryError('Gemini boş bir senaryo döndürdü.');
            jsonMode = false;
            thinking = false;
            continue;
          }
          if (model !== models[0] || ki > 0) console.log(`[belgesel] gemini senaryo key=${keyTag} model=${model}`);
          return text;
        }
        const detail = geminiErrorMessage(data);
        console.log(`[belgesel] gemini senaryo key=${keyTag} model=${model} http=${res.status} ${detail}`);
        if (res.status === 400 && (jsonMode || thinking)) {
          jsonMode = false;
          thinking = false;
          continue;
        }
        if (geminiIsQuota(res.status, detail)) {
          markGeminiKeyQuota(activeKey);
          keyQuotaHit = true;
          lastError = new DocumentaryError(quotaMessage(JSON.stringify(data).slice(0, 500)), 429);
          if (ki < candidateKeys.length - 1) console.log(`[belgesel] Gemini senaryo anahtarı (${keyTag}) kotası doldu -> sonraki anahtara otomatik geçiliyor!`);
          break;
        }
        if (res.status === 401 || res.status === 403) {
          markGeminiKeyInvalid(activeKey);
          keyInvalidHit = true;
          lastError = new DocumentaryError('Gemini API anahtarı geçersiz. Araçlar listesinden başka bir anahtar seç.', 401);
          break;
        }
        if (res.status === 404) break;
        if (geminiIsDemand(res.status, detail)) {
          lastError = new DocumentaryError('Gemini şu an meşgul. Birkaç saniye bekleyip yeniden üret.', 503);
          if (attempt === 0) {
            await new Promise((resolve) => setTimeout(resolve, 1000));
            continue;
          }
          break;
        }
        throw new DocumentaryError(`Gemini senaryoyu yazamadı (${res.status}).`, res.status);
      }
    }
  }
  throw lastError;
}

async function buildPlan(topic, lang, apiKey, source, channel, variationContext) {
  const isChaosNiche = channel === 'chaos' && !(source && source.selftext);
  const aimWords = isChaosNiche ? 52 : 84;
  const minUsable = isChaosNiche ? 38 : 60;
  const maxUsable = isChaosNiche ? 90 : 140;
  const idealMin = isChaosNiche ? 44 : 75;
  const idealMax = isChaosNiche ? 62 : 100;
  const minHookWords = isChaosNiche ? 5 : 6;
  let note = '';
  let lastError = null;
  let closest = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const raw = await askGeminiPlan(topic, lang, apiKey, note, source, channel, variationContext);
      const plan = parseScenePlan(raw);
      const scenes = plan.scenes;
      const total = scenes.reduce((sum, scene) => sum + wordCount(scene.narration), 0);
      const off = Math.abs(total - aimWords);
      const usable = total >= minUsable && total <= maxUsable;
      const hookWords = wordCount(scenes[0] && scenes[0].narration);
      const hookSentences = narrationParts(scenes[0] && scenes[0].narration).length;
      const hookOk = hookWords >= minHookWords && hookWords <= 14 && hookSentences <= 1;
      if (usable && hookOk && (!closest || off < closest.off)) {
        closest = { scenes, words: total, music_mood: plan.music_mood, off };
      }
      if (usable && hookOk && total >= idealMin && total <= idealMax) {
        return { scenes, words: total, music_mood: plan.music_mood };
      }
      if (!hookOk) {
        note = isChaosNiche
          ? 'Scene 1 failed. Rewrite it as one crisp 2-second hook sentence of 5 to 10 spoken words that sparks curiosity without spoiling the answer.'
          : 'Scene 1 failed. Rewrite it as one sentence of 6 to 12 spoken words. That sentence is the core claim. Scene 2 is the first cause, and each later scene is the next effect. Do not steal a twist from the ending. Do not write timestamps.';
        lastError = new DocumentaryError('Açılış kancası zayıf kaldı. İlk cümle tek, sarsıcı ve yaklaşık 2 saniye olmalı.');
        continue;
      }
      const gap = total < aimWords ? (aimWords - total) : (total - aimWords);
      note = total < aimWords
        ? `The narration is ${total} spoken words. Add about ${gap} spoken words and finish between ${idealMin} and ${idealMax} words.`
        : `The narration is ${total} spoken words. Cut about ${gap} spoken words and finish between ${idealMin} and ${idealMax} words. Keep the crisp hook and clear payoff.`;
      lastError = new DocumentaryError(`Senaryo ${total} kelime çıktı. ${idealMin}-${idealMax} kelime bekleniyor.`);
      continue;
    } catch (err) {
      if (err && (err.statusCode === 401 || err.statusCode === 429 || err.statusCode === 503)) throw err;
      lastError = err;
      note = err && err.message ? err.message : 'Return valid JSON with 5 or 6 scenes.';
    }
  }
  if (closest) return { scenes: closest.scenes, words: closest.words, music_mood: closest.music_mood };
  throw lastError || new DocumentaryError('Senaryo kurulamadı.');
}

function runProcess(bin, args, timeoutMs, extraEnv) {
  return new Promise((resolve, reject) => {
    const child = spawn(bin, args, {
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
      env: extraEnv ? { ...process.env, ...extraEnv } : process.env
    });
    let stderr = '';
    const timer = setTimeout(() => {
      try { child.kill(); } catch {}
    }, timeoutMs);
    child.stderr.on('data', (chunk) => {
      stderr += chunk.toString();
      if (stderr.length > 4000) stderr = stderr.slice(-4000);
    });
    child.on('error', (err) => {
      clearTimeout(timer);
      reject(err);
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      if (code === 0) return resolve();
      reject(new Error(stderr.trim() || `${bin} exit ${code}`));
    });
  });
}

let lastImageHash = '';

function imageCacheFile(prompt, seed) {
  const hash = crypto.createHash('sha256').update(`${prompt}|${seed}`).digest('hex');
  return path.join(os.tmpdir(), 'va-doc-image-cache', `${hash}.jpg`);
}

function grayFrame(ffmpegPath, file, width, height) {
  return new Promise((resolve) => {
    const child = spawn(ffmpegPath || 'ffmpeg', [
      '-v', 'error', '-i', file,
      '-vf', `scale=${width}:${height}:flags=neighbor,format=gray`,
      '-frames:v', '1', '-f', 'rawvideo', '-'
    ], { windowsHide: true });
    const chunks = [];
    child.stdout.on('data', (chunk) => chunks.push(chunk));
    child.on('close', () => resolve(Buffer.concat(chunks)));
    child.on('error', () => resolve(Buffer.alloc(0)));
  });
}

function grayFingerprint(ffmpegPath, file) {
  return new Promise((resolve) => {
    const child = spawn(ffmpegPath || 'ffmpeg', [
      '-v', 'error', '-i', file, '-vf', 'scale=8:8,format=gray', '-frames:v', '1', '-f', 'rawvideo', '-'
    ], { windowsHide: true });
    const chunks = [];
    child.stdout.on('data', (chunk) => chunks.push(chunk));
    child.on('close', () => resolve(Buffer.concat(chunks)));
    child.on('error', () => resolve(Buffer.alloc(0)));
  });
}

function asSinglePhotograph(text) {
  return String(text || '')
    .replace(/\bno collage\b[,.]?/gi, ' ')
    .replace(/\bno triptych\b[,.]?/gi, ' ')
    .replace(/\bno grid\b[,.]?/gi, ' ')
    .replace(/\bno stacked panels\b[,.]?/gi, ' ')
    .replace(/\bno split screen\b[,.]?/gi, ' ')
    .replace(/\bno black bars\b[,.]?/gi, ' ')
    .replace(/\bno repeated picture\b[,.]?/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

async function downloadPollinationsStill(prompt, dest, channel, seed, ffmpegPath) {
  const baseSeed = Number.isFinite(Number(seed)) ? Number(seed) : 0;
  const promptFile = path.join(path.dirname(dest), `prompt_${path.basename(dest, path.extname(dest))}.txt`);
  await fs.promises.mkdir(path.dirname(dest), { recursive: true });
  const script = path.join(__dirname, 'pollinations_image.py');
  const bins = process.platform === 'win32' ? [['py', ['-3']], ['python', []]] : [['python3', []], ['python', []]];
  let lastErr = null;
  for (let attempt = 0; attempt < 6; attempt++) {
    const usedSeed = baseSeed + (attempt * 997);
    const locked = withStyleLock(asSinglePhotograph(prompt) + (attempt ? ' One continuous vertical photograph.' : ''), channel);
    await fs.promises.writeFile(promptFile, locked, 'utf8');
    const cached = imageCacheFile(locked, usedSeed);
    if (fs.existsSync(cached) && fs.statSync(cached).size > 2048) {
      await fs.promises.copyFile(cached, dest);
      const cachedPixels = await grayFingerprint(ffmpegPath, dest);
      const cachedGrid = await grayFrame(ffmpegPath, dest, 180, 320);
      const cachedHash = averageHash(cachedPixels);
      if (!isFlat(cachedPixels) && !isStacked(cachedGrid, 180, 320) && !tooSimilar(lastImageHash, cachedHash)) {
        lastImageHash = cachedHash;
        console.log(`[belgesel] görsel=${path.basename(dest)} onbellek=1`);
        return dest;
      }
    }
    let wrote = false;
    for (const [bin, prefix] of bins) {
      try {
        const args = [...prefix, script, promptFile, dest];
        if (usedSeed) args.push(String(usedSeed));
        await runProcess(bin, args, 300000, { IMAGE_PROVIDER: loadDocConfig().image_provider });
        const size = fs.statSync(dest).size;
        if (size < 2048) throw new Error('Pollinations boş bir görsel yazdı.');
        const pixels = await grayFingerprint(ffmpegPath, dest);
        const grid = await grayFrame(ffmpegPath, dest, 180, 320);
        if (isFlat(pixels)) throw new Error('Pollinations tek renk bir kare verdi.');
        if (isStacked(grid, 180, 320)) throw new Error('Pollinations kolaj veya şeritli kare verdi.');
        const hash = averageHash(pixels);
        if (tooSimilar(lastImageHash, hash)) throw new Error('Pollinations bir önceki kareye çok benzedi.');
        lastImageHash = hash;
        await fs.promises.mkdir(path.dirname(cached), { recursive: true });
        await fs.promises.copyFile(dest, cached);
        console.log(`[belgesel] görsel=${path.basename(dest)} bytes=${size} seed=${usedSeed || 0}`);
        wrote = true;
        return dest;
      } catch (err) {
        lastErr = err;
        if (err && err.code === 'ENOENT') continue;
        try { fs.unlinkSync(dest); } catch {}
        break;
      }
    }
    if (wrote) return dest;
  }
  const detail = lastErr && lastErr.message ? lastErr.message : 'görsel inemedi';
  throw new DocumentaryError(`Pollinations görseli üretemedi. ${detail}`.slice(0, 400));
}

function referencePrompt(prompt, hasReference) {
  const scene = String(prompt || '').replace(/\s+/g, ' ').trim().slice(0, 1200);
  const lead = hasReference
    ? 'Use the person in the reference photograph. Keep the same face, age, gender, and hair. Do not invent a different person.'
    : 'One person only.';
  return [
    lead,
    scene,
    'The face is clear: eyes, nose, mouth, and hair are visible. Not a silhouette and not a blurred face.',
    'One vertical photograph. No text, no logo, no watermark.',
    'No blood, no corpse, no wound, no injury. Do not copy a famous person or a real named person.'
  ].join(' ');
}

async function downloadReferencedStill(opts) {
  const key = String(opts && opts.apiKey || '').trim();
  if (!key) throw new DocumentaryError('Gemini API anahtarı yok.', 401);
  const dest = String(opts.dest || '');
  if (!dest) throw new DocumentaryError('Görsel yolu yok.');
  const reference = opts.reference && fs.existsSync(opts.reference) ? opts.reference : '';
  const fetchImpl = opts.fetchImpl || fetch;
  const parts = [{ text: referencePrompt(opts.prompt, Boolean(reference)) }];
  if (reference) {
    const bytes = await fs.promises.readFile(reference);
    parts.push({ inlineData: { mimeType: 'image/jpeg', data: bytes.toString('base64') } });
  }
  const models = ['gemini-3.1-flash-image', 'gemini-2.5-flash-image'];
  let last = 'Gemini görsel vermedi.';
  for (const model of models) {
    const res = await fetchImpl(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify({
          contents: [{ role: 'user', parts }],
          generationConfig: { responseModalities: ['IMAGE'], imageConfig: { aspectRatio: '9:16' } }
        }),
        signal: AbortSignal.timeout(opts.timeoutMs || 90000)
      }
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      last = `Gemini görsel vermedi (${res.status}).`;
      continue;
    }
    const image = therapyIntro.imageBytes(data);
    if (!image || image.length < 2048) {
      last = 'Gemini görseli boş.';
      continue;
    }
    await fs.promises.mkdir(path.dirname(dest), { recursive: true });
    await fs.promises.writeFile(dest, image);
    return dest;
  }
  throw new DocumentaryError(last);
}

function probeImageSize(ffprobePath, filePath) {
  return new Promise((resolve) => {
    const child = spawn(ffprobePath || 'ffprobe', [
      '-v', 'error',
      '-select_streams', 'v:0',
      '-show_entries', 'stream=width,height',
      '-of', 'json',
      filePath
    ], { stdio: ['ignore', 'pipe', 'ignore'], windowsHide: true });
    let out = '';
    child.stdout.on('data', (d) => { out += d.toString(); });
    child.on('close', () => {
      try {
        const stream = (JSON.parse(out).streams || [])[0] || {};
        resolve({ width: Number(stream.width) || 0, height: Number(stream.height) || 0 });
      } catch {
        resolve({ width: 0, height: 0 });
      }
    });
    child.on('error', () => resolve({ width: 0, height: 0 }));
  });
}

function evenSize(value) {
  const n = Math.max(2, Math.round(value));
  return n + (n % 2);
}

function buildPanFilter(width, height, duration, sceneIndex) {
  const dur = Math.max(0.4, Number(duration) || 1);
  const durText = dur.toFixed(3);
  const aspect = width / Math.max(1, height);
  const frameAspect = OUT_W / OUT_H;
  const grow = 1.32;
  let scaledW;
  let scaledH;
  if (aspect >= frameAspect) {
    scaledH = evenSize(OUT_H * grow);
    scaledW = evenSize(scaledH * aspect);
    if (scaledW < OUT_W + 80) scaledW = evenSize(OUT_W + 240);
  } else {
    scaledW = evenSize(OUT_W * grow);
    scaledH = evenSize(scaledW / aspect);
    if (scaledH < OUT_H + 80) scaledH = evenSize(OUT_H + 360);
  }
  const maxX = Math.max(0, scaledW - OUT_W);
  const maxY = Math.max(0, scaledH - OUT_H);
  const forward = sceneIndex % 2 === 0;
  const progress = `(t/${durText})*(t/${durText})*(3-2*(t/${durText}))`;
  const slide = (span, goForward) => (
    goForward ? `(${span})*${progress}` : `(${span})*(1-${progress})`
  );
  const x = maxX >= maxY ? slide(maxX, forward) : String(Math.round(maxX / 2));
  const y = maxX >= maxY ? String(Math.round(maxY / 2)) : slide(maxY, forward);
  return `scale=${scaledW}:${scaledH}:flags=lanczos,crop=${OUT_W}:${OUT_H}:x='${x}':y='${y}'`;
}

async function fitNarration(ffmpegPath, ffprobePath, src, words, text, dest, options) {
  const rawDur = await probeDurationSec(ffprobePath, src);
  if (!(rawDur > 0.3)) throw new DocumentaryError('Sahne sesinin süresi okunamadı.');
  const spoken = (words && words.length) ? words : evenWordCues(text, rawDur);
  const first = Math.max(0, Number(spoken[0].start) || 0);
  const keepOpeningPause = !!(options && options.keepOpeningPause);
  // İlk hece / sert ünsüz kırpılmasını önlemek için konuşmadan önce 50ms doğal pay koru;
  // ses 0.00s'de hemen başlıyorsa atempo + MP3 kodlama gecikmesine karşı 35ms temiz giriş tamponu ekle.
  const lead = keepOpeningPause ? 0 : Math.max(0, first - 0.050);
  const naturalLeadRoom = Math.max(0, first - lead);
  const prePadSec = (!keepOpeningPause && naturalLeadRoom < 0.035) ? Math.round((0.035 - naturalLeadRoom) * 1000) / 1000 : 0;
  const lastEnd = Number(spoken[spoken.length - 1].end);
  const tailPad = (options && Number.isFinite(Number(options.tailPadSec))) ? Number(options.tailPadSec) : 0.085;
  const tail = Math.min(rawDur, Math.max(lead + 0.35, (Number.isFinite(lastEnd) ? lastEnd : rawDur) + tailPad));
  const rawBoost = Number(options && options.tempoBoost);
  const boost = (Number.isFinite(rawBoost) && rawBoost > 1.005) ? Math.min(1.25, rawBoost) : 1;
  const afParts = [
    `atrim=start=${lead.toFixed(3)}:end=${tail.toFixed(3)}`,
    'asetpts=PTS-STARTPTS'
  ];
  if (prePadSec > 0) {
    const padMs = Math.round(prePadSec * 1000);
    afParts.push(`adelay=${padMs}|${padMs}`);
  }
  if (boost > 1) afParts.push(`atempo=${boost.toFixed(3)}`);
  afParts.push('aresample=44100:first_pts=0');
  await runFfmpeg(ffmpegPath, [
    '-y', '-i', src,
    '-af', afParts.join(','),
    '-c:a', 'libmp3lame', '-b:a', '192k',
    dest
  ]);
  const duration = await probeDurationSec(ffprobePath, dest);
  if (!(duration > 0.25)) throw new DocumentaryError('Sahne sesi kesilemedi.');
  const shifted = spoken.map((item) => ({
    word: item.word,
    start: Math.max(0, (((Number(item.start) || 0) - lead) + prePadSec) / boost),
    end: Math.max(0.01, (((Number(item.end) || 0) - lead) + prePadSec) / boost)
  }));
  return { duration, words: shifted };
}

function narrationParts(narration) {
  const text = String(narration || '').replace(/\s+/g, ' ').trim();
  const parts = [];
  let buf = '';
  for (let i = 0; i < text.length; i++) {
    buf += text[i];
    if (text[i] === '.' && text[i + 1] === '.') {
      while (text[i + 1] === '.') {
        i += 1;
        buf += '.';
      }
      parts.push(buf);
      buf = '';
      continue;
    }
    if (text[i] === '\u2026' || text[i] === '.' || text[i] === '!' || text[i] === '?') {
      parts.push(buf);
      buf = '';
    }
  }
  if (buf.trim()) parts.push(buf);
  return parts.map((part) => part.trim()).filter(Boolean);
}

function pauseForSpan(part) {
  const text = String(part || '').trim();
  if (/(?:\.{2,}|\u2026)\s*$/.test(text)) return 0.55;
  if (/\?\s*$/.test(text)) return 0.52;
  if (/[.!]\s*$/.test(text)) return 0.48;
  if (/[,;:]\s*$/.test(text)) return 0.2;
  return 0;
}

function sentenceSpans(words, narration) {
  const parts = narrationParts(narration);
  const expected = parts.reduce((sum, part) => sum + part.split(/\s+/).filter(Boolean).length, 0);
  if (!words.length || expected !== words.length) {
    const end = Number(words[words.length - 1] && words[words.length - 1].end) || 0;
    return [{ end, fromWord: 0, toWord: words.length, pause: 0 }];
  }
  const spans = [];
  let index = 0;
  for (const part of parts) {
    const count = part.split(/\s+/).filter(Boolean).length;
    const slice = words.slice(index, index + count);
    index += count;
    if (!slice.length) continue;
    spans.push({
      start: Number(slice[0].start) || 0,
      end: Number(slice[slice.length - 1].end) || 0,
      fromWord: index - slice.length,
      toWord: index,
      pause: pauseForSpan(part)
    });
  }
  return spans;
}

async function breatheSentences(ffmpegPath, ffprobePath, src, words, narration, dest, options) {
  const spoken = (words && words.length) ? words : [];
  if (spoken.length < 2) {
    await fs.promises.copyFile(src, dest);
    const duration = await probeDurationSec(ffprobePath, dest);
    return { duration, words: spoken };
  }
  const spans = sentenceSpans(spoken, narration).filter((span) => span.end > 0.05);
  if (!spans.length) {
    await fs.promises.copyFile(src, dest);
    const duration = await probeDurationSec(ffprobePath, dest);
    return { duration, words: spoken };
  }
  const pauseScale = (options && Number.isFinite(Number(options.pauseScale))) ? Math.max(0, Number(options.pauseScale)) : 1;
  const maxPauseSec = (options && Number.isFinite(Number(options.maxPauseSec))) ? Math.max(0, Number(options.maxPauseSec)) : null;
  const nextWords = spoken.map((item) => ({ word: item.word, start: item.start, end: item.end }));
  const filters = [`[0:a]asplit=${spans.length}${spans.map((_, i) => `[s${i}]`).join('')}`];
  let from = 0;
  let shift = 0;
  const srcDur = await probeDurationSec(ffprobePath, src);
  spans.forEach((span, i) => {
    let pause = (Number(span.pause) || 0) * pauseScale;
    if (maxPauseSec != null) pause = Math.min(pause, maxPauseSec);
    pause = Math.round(pause * 1000) / 1000;
    const nextSpan = spans[i + 1] || null;
    // İlk cümlede 0.00s giriş tamponunu koru; sonraki cümlelerde ilk heceyi kesmemek için 40ms ön pay bırak
    const rawStart = Number(span.start) || from;
    const begin = i === 0 ? 0 : Math.max(from, rawStart - 0.040);
    const maxSafeEnd = nextSpan
      ? Math.max(span.end, (Number(nextSpan.start) || span.end) - 0.035)
      : (srcDur > 0 ? srcDur : span.end + 0.060);
    const end = Math.max(begin + 0.05, Math.min(maxSafeEnd, span.end + 0.045));
    const microFade = i > 0 ? ',afade=t=in:st=0:d=0.006' : '';
    filters.push(
      `[s${i}]atrim=start=${begin.toFixed(3)}:end=${end.toFixed(3)},asetpts=PTS-STARTPTS${microFade},apad=pad_dur=${pause.toFixed(3)}[p${i}]`
    );
    const delta = shift - begin;
    for (let w = span.fromWord; w < span.toWord; w++) {
      nextWords[w].start = Math.max(0, (Number(nextWords[w].start) || 0) + delta);
      nextWords[w].end = Math.max(0, (Number(nextWords[w].end) || 0) + delta);
    }
    shift += (end - begin) + pause;
    from = end;
  });
  filters.push(`${spans.map((_, i) => `[p${i}]`).join('')}concat=n=${spans.length}:v=0:a=1[out]`);
  await runFfmpeg(ffmpegPath, [
    '-y', '-i', src,
    '-filter_complex', filters.join(';'),
    '-map', '[out]',
    '-c:a', 'libmp3lame', '-b:a', '192k',
    dest
  ]);
  const duration = await probeDurationSec(ffprobePath, dest);
  if (!(duration > 0.3)) throw new DocumentaryError('Cümle arası nefes eklenemedi.');
  return { duration, words: nextWords };
}

async function mixMusicBed(ffmpegPath, ffprobePath, videoFile, musicFile, dest, options) {
  const duration = await probeDurationSec(ffprobePath, videoFile);
  if (!(duration > 0.5)) throw new DocumentaryError('Müzik bindirilecek video süresi yok.');
  const rawVol = options && Number.isFinite(Number(options.volume)) ? Number(options.volume) : MUSIC_VOLUME;
  const vol = Math.max(0.005, Math.min(0.5, rawVol)).toFixed(3);
  const graph = [
    `[1:a]aresample=44100,aformat=sample_fmts=fltp:channel_layouts=stereo,volume=${vol},atrim=duration=${duration.toFixed(3)},asetpts=PTS-STARTPTS[bg]`,
    '[0:a]aresample=44100,aformat=sample_fmts=fltp:channel_layouts=stereo,asetpts=PTS-STARTPTS[vo]',
    '[vo][bg]amix=inputs=2:duration=first:dropout_transition=0:normalize=0[a]'
  ].join(';');
  await runFfmpeg(ffmpegPath, [
    '-y',
    '-i', videoFile,
    '-stream_loop', '-1',
    '-i', musicFile,
    '-filter_complex', graph,
    '-map', '0:v:0',
    '-map', '[a]',
    '-c:v', 'copy',
    '-c:a', 'aac', '-ar', '44100', '-ac', '2', '-b:a', '192k',
    '-movflags', '+faststart',
    dest
  ]);
}

async function renderScene({ ffmpegPath, ffprobePath, imageFile, audioFile, words, text, duration, sceneIndex, outFile }) {
  const font = pickFont();
  const size = await probeImageSize(ffprobePath, imageFile);
  if (!(size.width > 0 && size.height > 0)) throw new DocumentaryError('Fotoğraf boyutu okunamadı.');
  const cues = (words && words.length) ? words : evenWordCues(text, duration);
  const durText = Number(duration).toFixed(3);
  const vf = [
    buildPanFilter(size.width, size.height, duration, sceneIndex || 0),
    buildCaptionFilter(cues, duration, font)
  ].join(',');
  await runFfmpeg(ffmpegPath, [
    '-y',
    '-loop', '1',
    '-framerate', String(OUT_FPS),
    '-i', imageFile,
    '-i', audioFile,
    '-vf', vf,
    '-map', '0:v:0',
    '-map', '1:a:0',
    '-af', 'aresample=44100:first_pts=0,aformat=channel_layouts=stereo,asetpts=PTS-STARTPTS',
    '-t', durText,
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', String(OUT_FPS),
    '-c:a', 'aac', '-ar', '44100', '-ac', '2', '-b:a', '192k',
    '-muxdelay', '0', '-muxpreload', '0', '-avoid_negative_ts', 'make_zero',
    '-movflags', '+faststart',
    outFile
  ]);
}

function writeConcatList(files, listPath) {
  const body = files.map((file) => {
    const safe = file.replace(/\\/g, '/').replace(/'/g, "'\\''");
    return `file '${safe}'`;
  }).join('\n');
  fs.writeFileSync(listPath, body);
}

async function concatScenes(ffmpegPath, files, outFile, listPath) {
  writeConcatList(files, listPath);
  try {
    await runFfmpeg(ffmpegPath, [
      '-y', '-f', 'concat', '-safe', '0', '-i', listPath,
      '-c', 'copy', '-movflags', '+faststart', outFile
    ]);
  } catch {
    await runFfmpeg(ffmpegPath, [
      '-y', '-f', 'concat', '-safe', '0', '-i', listPath,
      '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', String(OUT_FPS),
      '-c:a', 'aac', '-ar', '44100', '-ac', '2', '-b:a', '192k',
      '-movflags', '+faststart',
      outFile
    ]);
  }
}

function previewCacheFile(voiceId, lang) {
  return path.join(os.tmpdir(), 'va-doc-voice-previews', `${voiceId}_${lang}_110.mp3`);
}

async function trimPreviewAudio(ffmpegPath, ffprobePath, sourceFile, destFile) {
  const duration = await probeDurationSec(ffprobePath || 'ffprobe', sourceFile);
  const args = ['-y', '-i', sourceFile, '-vn'];
  if (duration > 5) args.push('-t', '5', '-af', 'afade=t=out:st=4.6:d=0.4');
  args.push('-c:a', 'libmp3lame', '-b:a', '128k', destFile);
  await runFfmpeg(ffmpegPath || 'ffmpeg', args);
}

async function previewDocumentaryVoice({ narrator, lang, elevenKey, elevenKeys, ffmpegPath, ffprobePath }) {
  const voice = resolveDocVoice(narrator);
  if (voice.choice === 'random') {
    throw new DocumentaryError('5 saniye dinlemek için listeden tek bir anlatıcı seç.', 400);
  }
  const language = lang === 'tr' ? 'tr' : 'en';
  const cached = previewCacheFile(voice.id, language);
  if (fs.existsSync(cached) && fs.statSync(cached).size > 64) {
    console.log(`[belgesel] ses ornegi voice_id=${voice.id} onbellek=1`);
    return { filePath: cached, narrator: voice };
  }
  const documentaryKey = String(elevenKey || '').trim();
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'va-doc-preview-'));
  try {
    console.log(`[belgesel] ses ornegi voice_id=${voice.id} anahtar=${documentaryKey ? 'arayuz' : 'env'}`);
    const speech = await synthesizeSpeechAligned({
      text: DOC_PREVIEW_LINES[language],
      outDir: tmpDir,
      fileName: 'preview.mp3',
      voiceId: voice.id,
      voiceSettings: DOC_VOICE_SETTINGS,
      apiKey: documentaryKey,
      apiKeys: Array.isArray(elevenKeys) ? elevenKeys : undefined
    });
    const trimmed = path.join(tmpDir, 'preview_5s.mp3');
    await trimPreviewAudio(ffmpegPath, ffprobePath, speech.filePath, trimmed);
    fs.mkdirSync(path.dirname(cached), { recursive: true });
    fs.copyFileSync(trimmed, cached);
    return { filePath: cached, narrator: voice, source: 'tts' };
  } catch (err) {
    if (isVoiceFallbackError(err)) {
      const status = Number(err.details && err.details.status) || 402;
      const detailStatus = String(err.details && err.details.detailStatus || '-');
      const detailMessage = String(err.details && err.details.detailMessage || err.message || '');
      throw new DocumentaryError(
        `${voice.label} (${voice.id}) kullanılamadı. HTTP ${status}. detail.status=${detailStatus}. ${detailMessage}`,
        status
      );
    }
    if (/quota|credits remaining|exceeds your quota/i.test(String(err && err.message || ''))) {
      throw new DocumentaryError('Bu anahtarın ElevenLabs kredisi 5 saniyelik örnek için yetmiyor.', 429);
    }
    if (err instanceof DocumentaryError || err instanceof ElevenLabsHookError) throw err;
    throw new DocumentaryError(err && err.message ? err.message : 'Ses örneği üretilemedi.');
  } finally {
    try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch {}
  }
}

async function askGeminiJson(apiKey, prompt, schema) {
  const freeReady = aiProviderRouter.hasAnyFreeProvider();
  if (freeReady) {
    try {
      const res = await aiProviderRouter.callAiJson({
        prompt,
        schema,
        maxOutputTokens: 8192,
        temperature: 0.35,
        timeoutMs: 75000
      });
      console.log(`[belgesel] json (${res.provider}/${res.model})`);
      return res.data;
    } catch (err) {
      throw new DocumentaryError(err && err.message ? err.message : 'Ücretsiz AI JSON döndürmedi.', (err && err.statusCode) || 503);
    }
  }
  const candidateKeys = resolveOrderedGeminiKeys(apiKey);
  if (!candidateKeys.length) throw new DocumentaryError('Aktif AI anahtarı yok. Araçlar → AI Motoru (0 TL) bölümünden ücretsiz bir Groq, OpenRouter veya Mistral anahtarı ekle.', 401);
  const models = geminiCandidates();
  let lastError = new DocumentaryError('Gemini şu an meşgul. Birkaç saniye bekleyip yeniden üret.', 503);
  let sawQuota = false;
  let sawInvalid = false;

  for (let ki = 0; ki < candidateKeys.length; ki++) {
    const key = candidateKeys[ki];
    const keyTag = `...${key.slice(-4)}`;
    let keyQuotaHit = false;
    let keyInvalidHit = false;

    for (let modelIndex = 0; modelIndex < models.length && !keyQuotaHit && !keyInvalidHit; modelIndex++) {
      const model = models[modelIndex];
      let schemaOn = true;
      let thinking = true;
      for (let attempt = 0; attempt < 2; attempt++) {
        const generationConfig = { maxOutputTokens: 8192 };
        if (schemaOn) {
          generationConfig.responseMimeType = 'application/json';
          generationConfig.responseSchema = schema;
        }
        if (thinking) generationConfig.thinkingConfig = { thinkingLevel: 'LOW' };
        try {
          const res = await geminiFetch(key, { contents: [{ parts: [{ text: prompt }] }], generationConfig }, thinking ? 65000 : 45000, model);
          const data = await res.json().catch(() => ({}));
          if (!res.ok) {
            const detail = geminiErrorMessage(data);
            console.log(`[belgesel] gemini json key=${keyTag} model=${model} http=${res.status} ${detail}`);
            if (geminiIsQuota(res.status, detail)) {
              markGeminiKeyQuota(key);
              sawQuota = true;
              keyQuotaHit = true;
              lastError = new DocumentaryError(quotaMessage(JSON.stringify(data).slice(0, 500)), 429);
              if (ki < candidateKeys.length - 1) console.log(`[belgesel] Gemini anahtarı (${keyTag}) kotası doldu -> sonraki anahtara otomatik geçiliyor!`);
              break;
            }
            if (res.status === 401 || res.status === 403) {
              markGeminiKeyInvalid(key);
              sawInvalid = true;
              keyInvalidHit = true;
              lastError = new DocumentaryError('Gemini API anahtarı geçersiz. Araçlar listesinden başka bir anahtar seç.', 401);
              if (ki < candidateKeys.length - 1) console.log(`[belgesel] Gemini anahtarı (${keyTag}) geçersiz -> sonraki anahtara otomatik geçiliyor!`);
              break;
            }
            if (res.status === 404) {
              DOC_MODEL_COOLDOWN_UNTIL.set(model, Date.now() + 24 * 60 * 60 * 1000);
              break;
            }
            if (res.status === 400 && (schemaOn || thinking)) {
              schemaOn = false;
              thinking = false;
              continue;
            }
            if (geminiIsDemand(res.status, detail)) {
              DOC_MODEL_COOLDOWN_UNTIL.set(model, Date.now() + DOC_MODEL_COOLDOWN_MS);
              lastError = new DocumentaryError('Gemini şu an meşgul. Birkaç saniye bekleyip yeniden üret.', 503);
              break;
            }
            lastError = new DocumentaryError(`Gemini yanıt vermedi (${res.status}).`, 503);
            if (attempt === 0) {
              await new Promise((resolve) => setTimeout(resolve, 1200));
              continue;
            }
            break;
          }
          const parsed = parseJsonLoose(visibleGeminiText(data));
          if (!parsed) {
            schemaOn = false;
            thinking = false;
            lastError = new DocumentaryError('Gemini JSON döndürmedi.');
            continue;
          }
          DOC_MODEL_COOLDOWN_UNTIL.delete(model);
          if (model !== models[0] || ki > 0) console.log(`[belgesel] gemini json key=${keyTag} model=${model}`);
          return parsed;
        } catch (err) {
          if (err && (err.statusCode === 401 || err.statusCode === 429)) {
            if (err.statusCode === 429) { markGeminiKeyQuota(key); sawQuota = true; keyQuotaHit = true; }
            else { markGeminiKeyInvalid(key); sawInvalid = true; keyInvalidHit = true; }
            lastError = err;
            break;
          }
          if (err instanceof DocumentaryError) {
            lastError = err;
            continue;
          }
          const timedOut = err.name === 'TimeoutError' || err.name === 'AbortError' || /timeout|aborted/i.test(String(err.message || ''));
          console.log(`[belgesel] gemini json key=${keyTag} model=${model} ${geminiFailReason(err)}`);
          lastError = new DocumentaryError(geminiFailText(err), 503);
          if (timedOut) {
            DOC_MODEL_COOLDOWN_UNTIL.set(model, Date.now() + DOC_MODEL_COOLDOWN_MS);
            break;
          }
          if (attempt === 0) {
            await new Promise((resolve) => setTimeout(resolve, 1200));
            continue;
          }
        }
      }
    }
  }
  if (sawQuota && !sawInvalid) throw lastError;
  throw lastError;
}

async function askGeminiVision(apiKey, prompt, images) {
  const freeReady = aiProviderRouter.hasAnyFreeProvider();
  const schema = require('./documentary-vision').VISION_SCHEMA;
  if (freeReady) {
    try {
      const imgs = Array.isArray(images) ? images.filter(Boolean) : [];
      const mergedFrames = [];
      let lastModel = '';
      for (let start = 0; start < Math.max(1, imgs.length); start += 3) {
        const chunk = imgs.slice(start, start + 3);
        const res = await aiProviderRouter.callAiJson({
          prompt,
          images: chunk,
          schema,
          maxOutputTokens: 2048,
          temperature: 0.15,
          timeoutMs: 75000
        });
        lastModel = `${res.provider}/${res.model}`;
        if (res.data && Array.isArray(res.data.frames)) {
          mergedFrames.push(...res.data.frames);
        }
      }
      if (!mergedFrames.length) throw new DocumentaryError('Ücretsiz AI görsel puanı frames dizisi döndürmedi.');
      console.log(`[belgesel] vision (${lastModel}, kare=${mergedFrames.length})`);
      return { frames: mergedFrames };
    } catch (err) {
      throw new DocumentaryError(err && err.message ? err.message : 'Ücretsiz AI görsel puanı yazamadı.', (err && err.statusCode) || 503);
    }
  }
  const candidateKeys = resolveOrderedGeminiKeys(apiKey);
  if (!candidateKeys.length) throw new DocumentaryError('Aktif AI anahtarı yok. Araçlar → AI Motoru (0 TL) bölümünden ücretsiz bir Groq, OpenRouter veya Mistral anahtarı ekle.', 401);
  const parts = [{ text: prompt }];
  (images || []).forEach((image) => {
    parts.push({ inlineData: { mimeType: 'image/jpeg', data: image } });
  });
  const models = geminiCandidates();
  let lastError = new DocumentaryError('Gemini görsel puanı yazamadı.', 503);
  for (let ki = 0; ki < candidateKeys.length; ki++) {
    const key = candidateKeys[ki];
    const keyTag = `...${key.slice(-4)}`;
    let keyQuotaHit = false;
    let keyInvalidHit = false;
    for (let modelIndex = 0; modelIndex < models.length && !keyQuotaHit && !keyInvalidHit; modelIndex++) {
      const model = models[modelIndex];
      for (let attempt = 0; attempt < 2; attempt++) {
        const generationConfig = { maxOutputTokens: 2048, responseMimeType: 'application/json', responseSchema: schema };
        if (attempt === 0) generationConfig.thinkingConfig = { thinkingLevel: 'LOW' };
        try {
          const res = await geminiFetch(key, { contents: [{ parts }], generationConfig }, 60000, model);
          const data = await res.json().catch(() => ({}));
          if (!res.ok) {
            const detail = geminiErrorMessage(data);
            if (geminiIsQuota(res.status, detail)) {
              markGeminiKeyQuota(key);
              keyQuotaHit = true;
              lastError = new DocumentaryError(quotaMessage(JSON.stringify(data).slice(0, 500)), 429);
              if (ki < candidateKeys.length - 1) console.log(`[belgesel] Gemini Vision anahtarı (${keyTag}) kotası doldu -> sonraki anahtara geçiliyor!`);
              break;
            }
            if (res.status === 401 || res.status === 403) {
              markGeminiKeyInvalid(key);
              keyInvalidHit = true;
              lastError = new DocumentaryError('Gemini API anahtarı geçersiz. Araçlar listesinden başka bir anahtar seç.', 401);
              break;
            }
            if (res.status === 404) break;
            lastError = new DocumentaryError('Gemini görsel puanı yazamadı.', 503);
            if (attempt === 0) {
              await new Promise((resolve) => setTimeout(resolve, 1000));
              continue;
            }
            break;
          }
          const parsed = parseJsonLoose(visibleGeminiText(data));
          if (!parsed || !Array.isArray(parsed.frames)) throw new DocumentaryError('Gemini görsel puanı JSON döndürmedi.');
          return parsed;
        } catch (err) {
          if (err && (err.statusCode === 401 || err.statusCode === 429)) {
            if (err.statusCode === 429) { markGeminiKeyQuota(key); keyQuotaHit = true; }
            else { markGeminiKeyInvalid(key); keyInvalidHit = true; }
            lastError = err;
            break;
          }
          lastError = err instanceof DocumentaryError ? err : new DocumentaryError(err && err.message ? err.message : 'Gemini görsel puanı yazamadı.', 503);
          if (attempt === 0) continue;
        }
      }
    }
  }
  throw lastError;
}

async function produceDocumentaryLegacy({
  topic,
  lang,
  channel,
  redditId,
  geminiKey,
  narrator,
  elevenKey,
  voiceSettings,
  ttsModel,
  ffmpegPath,
  ffprobePath,
  outFile
}) {
  const selected = resolveDocChannel(channel);
  console.log(`[belgesel] kanal=${selected}`);
  let subject = String(topic || '').replace(/\s+/g, ' ').trim();
  let reddit = null;
  if (selected === 'chaos') {
    if (subject.length > 300) throw new DocumentaryError('Arama 300 karakterden kısa olsun.', 400);
    reddit = await pullChaosStory({ query: subject, redditId, avoid: '' });
    subject = reddit.title;
  } else {
    if (subject.length < 8) throw new DocumentaryError('Konu en az birkaç kelime olsun.', 400);
    if (subject.length > 240) throw new DocumentaryError('Konu 240 karakterden kısa olsun.', 400);
  }
  const language = lang === 'tr' ? 'tr' : 'en';
  let narratorVoice = resolveDocVoice(narrator);
  let voiceWarning = '';
  const documentaryKey = String(elevenKey || '').trim();
  const ffmpeg = ffmpegPath || 'ffmpeg';
  const ffprobe = ffprobePath || 'ffprobe';
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'va-doc-'));
  const imageDir = path.join(tmpDir, 'temp_images');
  fs.mkdirSync(imageDir, { recursive: true });
  async function narrateScene(input) {
    const request = {
      text: input.text,
      outDir: input.outDir,
      fileName: input.fileName,
      voiceId: narratorVoice.id,
      voiceSettings: copyVoiceSettings(voiceSettings) || DOC_VOICE_SETTINGS,
      modelId: ttsModel || undefined,
      apiKey: documentaryKey,
      cache: true
    };
    console.log(`[belgesel] ElevenLabs voice_id=${request.voiceId} anahtar=${documentaryKey ? 'arayuz' : 'env'}`);
    try {
      return await synthesizeSpeechAligned(request);
    } catch (err) {
      const fallbackId = DOC_VOICES.adam;
      const builtinVoices = Object.values(DOC_VOICES);
      if (!isVoiceFallbackError(err) || narratorVoice.id === fallbackId || builtinVoices.indexOf(narratorVoice.id) < 0) throw err;
      const failed = narratorVoice;
      const detail = String(err && err.message || '')
        .replace(/sk_[A-Za-z0-9_-]+/g, 'sk_REDACTED')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 180);
      narratorVoice = resolveDocVoice(fallbackId);
      const detailStatus = String(err.details && err.details.detailStatus || '');
      voiceWarning = `${failed.label} (${failed.id}) kullanılamadı. HTTP ${err.details && err.details.status || '?'}${detailStatus ? ` detail.status=${detailStatus}` : ''}. ${detail} Üretim ${narratorVoice.label} ile sürdürüldü.`;
      console.warn(`[belgesel] uyarı: ${voiceWarning} neden=${detail}`);
      request.voiceId = narratorVoice.id;
      console.log(`[belgesel] ElevenLabs voice_id=${request.voiceId} anahtar=${documentaryKey ? 'arayuz' : 'env'} yedek=1`);
      try {
        return await synthesizeSpeechAligned(request);
      } catch (fallbackErr) {
        const fallbackDetail = String(fallbackErr && fallbackErr.message || 'yedek ses de üretilemedi')
          .replace(/sk_[A-Za-z0-9_-]+/g, 'sk_REDACTED')
          .replace(/\s+/g, ' ')
          .trim()
          .slice(0, 180);
        throw new DocumentaryError(`${voiceWarning} Yedek ses de üretilemedi: ${fallbackDetail}`, 502);
      }
    }
  }
  try {
    const plan = await buildPlan(subject, language, geminiKey, selected === 'chaos' ? reddit : null, selected);
    const segments = [];
    const sceneInfo = [];
    for (let i = 0; i < plan.scenes.length; i++) {
      const scene = plan.scenes[i];
      const spoken = shapeNarration(scene.narration, i === 0 ? 'urgent hard' : scene.voice_tone);
      const openingPause = i === 0 ? false : spoken.startsWith('<break');
      const speech = await narrateScene({
        text: spoken,
        outDir: tmpDir,
        fileName: `narration_${i}.mp3`
      });
      const fitted = path.join(tmpDir, `fit_${i}.mp3`);
      const synced = await fitNarration(
        ffmpeg,
        ffprobe,
        speech.filePath,
        speech.words,
        scene.narration,
        fitted,
        { keepOpeningPause: openingPause }
      );
      const breathedFile = path.join(tmpDir, `breath_${i}.mp3`);
      const breathed = await breatheSentences(
        ffmpeg,
        ffprobe,
        fitted,
        synced.words,
        scene.narration,
        breathedFile
      );
      const photo = path.join(imageDir, `scene_${i}.jpg`);
      await downloadPollinationsStill(scene.image_prompt, photo, selected);
      const segment = path.join(tmpDir, `scene_${i}.mp4`);
      await renderScene({
        ffmpegPath: ffmpeg,
        ffprobePath: ffprobe,
        imageFile: photo,
        audioFile: breathedFile,
        words: breathed.words,
        text: scene.narration,
        duration: breathed.duration,
        sceneIndex: i,
        outFile: segment
      });
      segments.push(segment);
      sceneInfo.push({
        timestamp_sec: scene.timestamp_sec,
        narration: scene.narration,
        image_prompt: scene.image_prompt,
        voice_tone: scene.voice_tone,
        duration: Number(breathed.duration.toFixed(3))
      });
    }
    await fs.promises.mkdir(path.dirname(outFile), { recursive: true });
    const joined = path.join(tmpDir, 'joined.mp4');
    await concatScenes(ffmpeg, segments, joined, path.join(tmpDir, 'list.txt'));
    const music = musicFileForMood(plan.music_mood);
    console.log(`[belgesel] müzik=${music.mood} dosya=${music.title} volume=${MUSIC_VOLUME}`);
    await mixMusicBed(ffmpeg, ffprobe, joined, music.file, outFile);
    const duration = await probeDurationSec(ffprobe, outFile);
    return {
      scenes: sceneInfo,
      narrator: narratorVoice,
      music_mood: music.mood,
      music_file: music.title,
      warning: voiceWarning,
      words: plan.words,
      duration: Number(duration.toFixed(3)),
      lang: language,
      channel: selected,
      reddit: reddit ? { id: reddit.id, subreddit: reddit.subreddit, title: reddit.title, score: reddit.score } : null
    };
  } catch (err) {
    if (err instanceof DocumentaryError || err instanceof ElevenLabsHookError) throw err;
    throw new DocumentaryError(err && err.message ? err.message : 'Belgesel üretilemedi.');
  } finally {
    try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch {}
  }
}

function planFromReelScenes(list, channel) {
  const ch = String(channel || '').trim().toLowerCase();
  const isTherapy = ch === 'therapy';
  const isChaos = ch === 'chaos';
  const scenes = (Array.isArray(list) ? list : []).slice(0, 12).map((scene) => {
    const narration = spokenHookText(scene && scene.narration);
    let image = cleanImagePrompt(scene && (scene.image_prompt || scene.visual_prompt));
    if (!image && narration) {
      image = isTherapy
        ? `Clean informative vertical editorial photograph directly illustrating this exact concept: ${narration} Bright balanced natural or studio light, concrete clear subject, modern realistic detail, zero text, zero letters, no watermark.`
        : isChaos
          ? `Clean, bright, legible vertical editorial photograph concretely illustrating this language, word-meaning, persuasion, or communication cue: ${narration} Sunlit modern setting or crisp balanced studio daylight, expressive relatable visual focus, modern realistic detail, zero text, zero letters, no watermark.`
          : `${narration} Show the same person from this film, doing only that action, in the place it names. Keep their gender, age, and hair identical in every photograph. One vertical photograph. No blood, no corpse, no wound.`;
    }
    const anchor = String(scene && scene.anchor_words || '').replace(/\s+/g, ' ').trim().slice(0, 80);
    const out = {
      narration,
      image_prompt: image,
      voice_tone: String(scene && (scene.voice_tone || scene.voice_direction) || (isTherapy ? 'calm, curious, clear' : isChaos ? 'curious, crisp, lively, clear' : 'quiet, tense')).slice(0, 160),
      timestamp_sec: '',
      shots: image ? [{ visual_prompt: image, anchor_words: anchor }] : []
    };
    const vp = scene && (scene.visual_screenplay || scene.visualScreenplay);
    if (vp && typeof vp === 'object') out.visual_screenplay = vp;
    if (scene && scene.visual_screenplay_cast && typeof scene.visual_screenplay_cast === 'object') {
      out.visual_screenplay_cast = scene.visual_screenplay_cast;
    }
    if (scene && scene.visual_screenplay_era) out.visual_screenplay_era = String(scene.visual_screenplay_era);
    if (scene && scene.visual_screenplay_historical) out.visual_screenplay_historical = true;
    return out;
  }).filter((scene) => scene.narration && scene.image_prompt);
  return {
    scenes,
    words: scenes.reduce((sum, scene) => sum + storyLib.wordCount(scene.narration), 0),
    music_mood: (isTherapy || isChaos) ? 'science' : 'mystery'
  };
}

async function attachReelTranslation(plan, authored, apiKey) {
  const target = authored === 'Turkish' ? 'English' : 'Turkish';
  let translated = null;
  for (let pass = 0; pass < 2 && !translated; pass++) {
    const raw = await askGeminiJson(apiKey, storyLib.reelTranslatePrompt(plan.scenes, target), storyLib.REEL_TRANSLATE_SCHEMA);
    const lines = Array.isArray(raw && raw.scenes) ? raw.scenes : [];
    if (lines.length !== plan.scenes.length) continue;
    if (lines.some((line) => !String(line && line.narration || '').trim() || /\[[^\]]+\]/.test(String(line.narration)))) continue;
    translated = plan.scenes.map((scene, index) => {
      const narration = spokenHookText(lines[index].narration);
      const anchor = String(lines[index].anchor_words || '').replace(/\s+/g, ' ').trim().slice(0, 80);
      return {
        narration,
        image_prompt: scene.image_prompt,
        voice_tone: scene.voice_tone,
        timestamp_sec: '',
        shots: [{ visual_prompt: scene.image_prompt, anchor_words: anchor }]
      };
    });
  }
  if (!translated) throw new DocumentaryError('Senaryonun diğer dili yazılamadı. Tekrar dene.', 422);
  reelQuality.softenScenes(translated);
  reelQuality.softenScenes(plan.scenes);
  const turkish = authored === 'Turkish' ? plan.scenes : translated;
  const english = authored === 'English' ? plan.scenes : translated;
  return {
    ...plan,
    source_lang: authored === 'Turkish' ? 'tr' : 'en',
    scenes_tr: turkish,
    scenes_en: english
  };
}

async function buildStoryReel(source, language, apiKey) {
  const text = String(source || '').trim();
  if (text.length < 40) throw new DocumentaryError('Hikâye en az birkaç cümle olsun.', 400);
  let partial = null;
  for (let pass = 0; pass < 2 && !(partial && partial.events.length >= 3 && partial.shock && partial.ending); pass++) {
    try {
      const rawReading = await askGeminiJson(apiKey, storyLib.reelReadPrompt(text), storyLib.REEL_READ_SCHEMA);
      const events = Array.isArray(rawReading && rawReading.events) ? rawReading.events.map((item) => String(item || '').trim()).filter(Boolean) : [];
      const shock = String(rawReading && rawReading.shock || '').trim();
      const ending = String(rawReading && rawReading.ending || '').trim();
      if (events.length || shock || ending) partial = { shock, ending, events };
    } catch (err) {
      if (pass === 1 && !partial) throw err;
    }
  }
  const reading = storyLib.fallbackReelReading(partial, text);
  if (!reading) throw new DocumentaryError('Hikâye okunamadı. Metni biraz daha açık yapıştır.', 422);
  const authored = storyLib.reelSourceLanguage(text) === 'tr' ? 'Turkish' : 'English';
  const reelConfig = loadDocConfig();
  const trueEvent = reelConfig.reel_true_event !== false;
  const grade = (scenes) => (trueEvent
    ? reelQuality.structureIssues(scenes, { ...reelConfig, source: text })
    : storyLib.reelIssues(scenes));
  let note = '';
  let closest = null;
  for (let turn = 0; turn < 3; turn++) {
    const prompt = trueEvent
      ? reelQuality.trueEventPrompt(reading, authored, note, reelConfig)
      : storyLib.reelPrompt(reading, authored, note);
    const raw = await askGeminiJson(apiKey, prompt, storyLib.REEL_SCHEMA);
    const plan = planFromReelScenes(raw && raw.scenes);
    reelQuality.softenScenes(plan.scenes);
    plan.music_mood = /^(mystery|epic|sad|science)$/.test(String(raw && raw.music_mood)) ? raw.music_mood : 'mystery';
    const issues = grade(plan.scenes);
    if (!issues.length) return attachReelTranslation(plan, authored, apiKey);
    if (!closest || Math.abs(plan.words - 90) < Math.abs(closest.words - 90)) closest = plan;
    note = trueEvent ? reelQuality.issueNote(issues) : storyLib.reelRepairNote(issues, plan.words);
  }
  if (closest && closest.scenes && closest.scenes.length === 5) {
    const repairPrompt = trueEvent
      ? reelQuality.trueEventPrompt(reading, authored, note, reelConfig)
      : storyLib.reelLengthPrompt(closest.scenes, closest.words, authored);
    const raw = await askGeminiJson(apiKey, repairPrompt, storyLib.REEL_SCHEMA);
    const plan = planFromReelScenes(raw && raw.scenes);
    reelQuality.softenScenes(plan.scenes);
    plan.music_mood = closest.music_mood;
    if (!grade(plan.scenes).length) return attachReelTranslation(plan, authored, apiKey);
    if (Math.abs(plan.words - 90) < Math.abs(closest.words - 90)) closest = plan;
  }
  const leftover = grade(closest && closest.scenes);
  const words = closest && closest.words;
  const detail = leftover.some((item) => String(item).startsWith('word count'))
    ? `${Number(words) || 0} kelime çıktı, ${trueEvent ? '70-110' : '80-85'} gerekli`
    : (leftover.join('; ') || 'senaryo yok');
  throw new DocumentaryError(`Hikâye Reels ölçüsüne inemedi: ${detail}.`, 422);
}

async function produceDocumentary(opts) {
  const config = loadDocConfig();
  if (config.STORY_PIPELINE === 'v1' && config.OUTPUT_LAYOUT === 'legacy') {
    return produceDocumentaryLegacy(opts);
  }
  return produceRecipe(opts, config, {
    DocumentaryError,
    resolveDocChannel,
    pullChaosStory,
    buildPlan,
    askGeminiJson,
    askGeminiVision,
    buildStoryReel,
    planFromReelScenes,
    spokenHookText,
    cleanImagePrompt,
    resolveDocVoice,
    shapeNarration,
    DOC_VOICE_SETTINGS,
    copyVoiceSettings,
    DOC_VOICES,
    isVoiceFallbackError,
    synthesizeSpeechAligned,
    checkElevenCredits,
    fitNarration,
    breatheSentences,
    downloadPollinationsStill,
    downloadReferencedStill,
    musicFileForMood,
    mixMusicBed
  });
}

module.exports = {
  produceDocumentary,
  produceDocumentaryLegacy,
  buildStoryReel,
  planFromReelScenes,
  askGeminiJson,
  askGeminiVision,
  registerGeminiKeyPool,
  resolveOrderedGeminiKeys,
  markGeminiKeyQuota,
  resetGeminiKeyCooldowns,
  parseScenePlan,
  buildPanFilter,
  STYLE_LOCK,
  THERAPY_STYLE_LOCK,
  CHAOS_STYLE_LOCK,
  chaosNichePlanPrompt,
  styleLockFor,
  cleanImagePrompt,
  withStyleLock,
  buildCaptionFilter,
  captionPhrases,
  renderScene,
  voiceSettingsForTone,
  shapeNarration,
  pauseForSpan,
  sentenceSpans,
  cleanMusicMood,
  musicFileForMood,
  breatheSentences,
  mixMusicBed,
  MUSIC_VOLUME,
  resolveDocVoice,
  documentaryVoiceFromRequest,
  previewDocumentaryVoice,
  suggestDocumentaryTopic,
  cleanTopicLine,
  resolveDocChannel,
  pullChaosStory,
  pickChaosPost,
  isChaosPost,
  DOC_CHANNELS,
  isVoiceRestricted,
  isVoiceFallbackError,
  DOC_VOICES,
  DocumentaryError,
  downloadReferencedStill,
  OUT_FPS
};
