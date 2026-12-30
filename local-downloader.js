const fs = require('fs');
const path = require('path');

function logProcessFault(kind, err) {
  const detail = err && err.stack ? err.stack : String(err);
  const line = `[${new Date().toISOString()}] ${kind}\n${detail}\n`;
  try {
    const dir = path.join(__dirname, 'output');
    fs.mkdirSync(dir, { recursive: true });
    fs.appendFileSync(path.join(dir, 'downloader-process.log'), line);
  } catch {}
  console.error(line);
}

process.on('unhandledRejection', (reason) => {
  logProcessFault('unhandledRejection', reason);
});

process.on('uncaughtException', (err) => {
  logProcessFault('uncaughtException', err);
  setTimeout(() => process.exit(1), 300);
});

const express = require('express');
const cors = require('cors');
const { spawn } = require('child_process');
const https = require('https');
const os = require('os');
const crypto = require('crypto');
const crush = require('./crush-pipeline');
const compilationMixer = require('./compilation-mixer');
const voiceInjector = require('./voice-injector');
const documentaryFactory = require('./documentary-factory');
const visualStoryboard = require('./visual-storyboard');
const cinematicScreenplay = require('./cinematic-screenplay-planner');
const world3dAssetForge = require('./world3d-asset-forge');
const world3dTheaterPresets = require('./world3d-theater-presets');
const aiRobloxCinemaPlanner = require('./ai-roblox-cinema-planner');
const aiSvgGenerator = require('./ai-svg-generator');
const aiStickerGenerator = require('./ai-sticker-generator');
const storyboardRenderer = require('./storyboard-renderer');
const remotionRenderer = require('./remotion-renderer');
const voiceTempoPlan = require('./voice-tempo-plan');
const claimsCritic = require('./claims-critic');
const artDirector = require('./art-director');
const docKeys = require('./documentary-keys');
const aiProviderRouter = require('./ai-provider-router');
const telemetry = require('./production-telemetry');
const { listJobs } = require('./documentary-job');
const { JOBS_ROOT } = require('./documentary-run');
const { fileNameFor } = require('./documentary-meta');
const { stampDay } = require('./documentary-job');
const publishQueue = require('./publish-queue');
const profileCover = require('./profile-cover');
const socialAccounts = require('./social-accounts');
const socialAnalytics = require('./social-analytics');
const world3dCatalog = require('./world3d-catalog');
const world3dDirector = require('./world3d-director');
const wikiPages = require('./wikipedia-page');
const historyPages = require('./history-page');
const historyCrawl = require('./history-crawl');
const reelQuality = require('./reel-quality');
const scriptRefine = require('./script-refine');
const { narrationForBrand, BrandProfileError, readSavedVoices, writeSavedVoice, brandVoiceId } = require('./config/brandProfiles');
const elevenHook = require('./elevenlabs-hook');
const { synthesizeSpeechAligned, ElevenLabsHookError } = elevenHook;

const app = express();
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Private-Network', 'true');
  next();
});
app.use(cors({
  origin(origin, callback) {
    if (!origin || origin === 'null') return callback(null, true);
    let parsed = null;
    try { parsed = new URL(origin); } catch { parsed = null; }
    const host = parsed ? parsed.hostname.replace(/^\[|\]$/g, '') : '';
    const local = host === 'localhost' || host === '127.0.0.1' || host === '::1';
    const page = parsed && (
      parsed.origin === 'https://yellowfener127-create.github.io' ||
      parsed.origin === 'https://viral-atolyesi-server.onrender.com'
    );
    if (local || page) return callback(null, true);
    return callback(null, false);
  }
}));
app.use(express.json({ limit: '256kb' }));
app.use('/assets/3d/models', express.static(path.join(__dirname, 'assets', '3d', 'models')));
// Her istekte gönderilen tüm Gemini anahtarlarını otomatik rotasyon havuzuna kaydet
app.use((req, _res, next) => {
  try {
    const b = req.body;
    if (b && typeof b === 'object' && typeof documentaryFactory.registerGeminiKeyPool === 'function') {
      const incoming = []
        .concat(b.gemini_api_key ? [b.gemini_api_key] : [])
        .concat(b.geminiApiKey ? [b.geminiApiKey] : [])
        .concat(Array.isArray(b.gemini_api_keys) ? b.gemini_api_keys : [])
        .concat(b.director_gemini_api_key ? [b.director_gemini_api_key] : [])
        .concat(Array.isArray(b.director_gemini_api_keys) ? b.director_gemini_api_keys : []);
      if (incoming.length) documentaryFactory.registerGeminiKeyPool(incoming);
    }
  } catch {}
  next();
});

const PORT = process.env.LOCAL_DOWNLOADER_PORT || 8787;
const DEFAULT_DIR = path.join(process.env.USERPROFILE || process.cwd(), 'Videos', 'Viral Atölyesi İndirilenler');
const DOWNLOAD_DIR = process.env.VA_DOWNLOAD_DIR || DEFAULT_DIR;
function getMixDir() {
  const dir = process.env.VA_MIX_DIR || path.join(DOWNLOAD_DIR, 'mix');
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}
function getVoiceDir() {
  const dir = process.env.VA_VOICE_DIR || path.join(DOWNLOAD_DIR, 'voice');
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}
const PUBLIC_DIR = path.join(__dirname, 'public');
/** Önizleme kare çıkarımı: sabit 1000×1000 letterbox (analiz / hizalama). */
const GEMINI_ANALYSIS_PX = 1000;
const YTDLP_NET_ARGS = [
  '--retries', '8',
  '--fragment-retries', '8',
  '--file-access-retries', '3',
  '--retry-sleep', 'fragment:2',
  '--socket-timeout', '40',
  '--force-ipv4',
  // Tek fragment çok yavaş kalıyor (özellikle YouTube/IG). 4 daha iyi denge.
  '--concurrent-fragments', '4'
];

/** yt-dlp: YouTube için — cookies.txt veya tarayıcıdan çerez (ortam değişkeni) */
function ytdlpCookieCliArgs() {
  const file = String(process.env.YTDLP_COOKIES_FILE || process.env.YOUTUBE_COOKIES_FILE || '').trim();
  if (file && fs.existsSync(file)) return ['--cookies', file];
  const browser = String(process.env.YTDLP_COOKIES_FROM_BROWSER || '').trim();
  if (browser) return ['--cookies-from-browser', browser];
  return [];
}

function resolveYtDlpBin() {
  const names = process.platform === 'win32' ? ['yt-dlp.exe', 'yt-dlp.cmd'] : ['yt-dlp'];
  const dirs = String(process.env.PATH || '').split(path.delimiter);
  for (const dir of dirs) {
    if (!dir) continue;
    for (const name of names) {
      const candidate = path.join(dir, name);
      try {
        if (fs.existsSync(candidate)) return candidate;
      } catch {}
    }
  }
  const local = path.join(__dirname, process.platform === 'win32' ? 'yt-dlp.exe' : 'yt-dlp');
  if (fs.existsSync(local)) return local;
  return 'yt-dlp';
}

// 1080p'ye kadar parçalı video+ses. Tek parça "best" hem düşük kalite hem tek bağlantıda yavaş.
const YTDLP_FAST_FORMAT =
  'bv*[ext=mp4][vcodec!=none][width=1080]+ba[ext=m4a][acodec!=none]/' +
  'bv*[ext=mp4][vcodec!=none][height=1080]+ba[ext=m4a][acodec!=none]/' +
  'bv*[ext=mp4][vcodec!=none][width<=1080][height<=1920]+ba[ext=m4a][acodec!=none]/' +
  'bv*[ext=mp4][vcodec!=none][height<=1080]+ba[ext=m4a][acodec!=none]/' +
  'bv*[ext=mp4][vcodec!=none]+ba[ext=m4a][acodec!=none]/' +
  'b[ext=mp4][acodec!=none][vcodec!=none]/best';

const YTDLP_BIN = resolveYtDlpBin();
const YTDLP_PLAYER_ARGS = ['--extractor-args', 'youtube:player_client=default,-android_vr'];
const YTDLP_JS_ARGS = ['--js-runtimes', 'node', '--remote-components', 'ejs:github'];
const YTDLP_PROGRESSIVE_FORMAT = 'b[ext=mp4][acodec!=none][vcodec!=none]/best[ext=mp4]/best';

function isYoutubeAgeSignInError(msg) {
  const m = String(msg || '').toLowerCase();
  return /sign in to confirm your age|confirm your age|age-restricted|inappropriate for some users|login required/i.test(m);
}
function safeJsonParse(s) {
  try { return JSON.parse(s); } catch { return null; }
}

function stripJsonFences(s) {
  const t = String(s || '').trim();
  const m = t.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  return (m && m[1]) ? m[1].trim() : t;
}

function escapeRegExp(s) {
  return String(s || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function decodeJsonLikeString(s) {
  return String(s || '')
    .replace(/\r/g, '')
    .replace(/\\n/g, '\n')
    .replace(/\\r/g, '')
    .replace(/\\t/g, ' ')
    .replace(/\\"/g, '"')
    .replace(/\\\\/g, '\\')
    .trim();
}

function extractBalancedJsonObject(text) {
  const src = String(text || '');
  const start = src.indexOf('{');
  if (start < 0) return '';
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = start; i < src.length; i++) {
    const ch = src[i];
    if (inString) {
      if (escaped) {
        escaped = false;
        continue;
      }
      if (ch === '\\') {
        escaped = true;
        continue;
      }
      if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') {
      inString = true;
      continue;
    }
    if (ch === '{') depth += 1;
    if (ch === '}') {
      depth -= 1;
      if (depth === 0) return src.slice(start, i + 1).trim();
    }
  }
  return src.slice(start).trim();
}

function extractJsonLikeStringField(src, key) {
  const re = new RegExp(`["']${escapeRegExp(key)}["']\\s*:\\s*["']`, 'i');
  const m = re.exec(String(src || ''));
  if (!m) return '';
  let i = m.index + m[0].length;
  let out = '';
  let escaped = false;
  while (i < src.length) {
    const ch = src[i];
    if (escaped) {
      out += ch;
      escaped = false;
      i += 1;
      continue;
    }
    if (ch === '\\') {
      out += ch;
      escaped = true;
      i += 1;
      continue;
    }
    if (ch === '"' || ch === "'") break;
    out += ch;
    i += 1;
  }
  return decodeJsonLikeString(out);
}

function extractJsonLikeNumberField(src, key) {
  const m = String(src || '').match(new RegExp(`["']${escapeRegExp(key)}["']\\s*:\\s*(-?\\d+(?:\\.\\d+)?)`, 'i'));
  if (!m) return null;
  const n = Number(m[1]);
  return Number.isFinite(n) ? n : null;
}

function parseLooseBoxFragment(fragment) {
  const x = extractJsonLikeNumberField(fragment, 'x');
  const y = extractJsonLikeNumberField(fragment, 'y');
  const w = extractJsonLikeNumberField(fragment, 'w');
  const h = extractJsonLikeNumberField(fragment, 'h');
  if (![x, y, w, h].every(Number.isFinite)) return null;
  const text = extractJsonLikeStringField(fragment, 'text');
  const kind = extractJsonLikeStringField(fragment, 'kind');
  return {
    x, y, w, h,
    ...(text ? { text } : {}),
    ...(kind ? { kind } : {})
  };
}

function extractJsonLikeBoxField(src, key) {
  const idx = String(src || '').toLowerCase().indexOf(`"${String(key || '').toLowerCase()}"`);
  if (idx < 0) return null;
  const tail = String(src || '').slice(idx, idx + 260);
  const frag = tail.match(/\{[\s\S]*?\}/);
  return frag ? parseLooseBoxFragment(frag[0]) : null;
}

function extractJsonLikeBoxArrayField(src, key, maxItems = 6) {
  const idx = String(src || '').toLowerCase().indexOf(`"${String(key || '').toLowerCase()}"`);
  if (idx < 0) return [];
  const tail = String(src || '').slice(idx, idx + 1200);
  const arrStart = tail.indexOf('[');
  if (arrStart < 0) return [];
  const arrChunk = tail.slice(arrStart, tail.includes(']') ? tail.indexOf(']') + 1 : undefined);
  const fragments = arrChunk.match(/\{[^{}]{0,240}\}/g) || [];
  const out = [];
  for (const frag of fragments) {
    const box = parseLooseBoxFragment(frag);
    if (!box) continue;
    out.push(box);
    if (out.length >= maxItems) break;
  }
  return out;
}

function extractJsonLikeStringArrayField(src, key, maxItems = 8) {
  const idx = String(src || '').toLowerCase().indexOf(`"${String(key || '').toLowerCase()}"`);
  if (idx < 0) return [];
  const tail = String(src || '').slice(idx, idx + 800);
  const arrStart = tail.indexOf('[');
  if (arrStart < 0) return [];
  const arrChunk = tail.slice(arrStart, tail.includes(']') ? tail.indexOf(']') + 1 : undefined);
  const out = [];
  const re = /"((?:\\.|[^"\\])*)"/g;
  let m;
  while ((m = re.exec(arrChunk)) && out.length < maxItems) {
    const item = decodeJsonLikeString(m[1]);
    if (!item) continue;
    out.push(item);
  }
  return out;
}

function extractHashtagsFromText(text, maxItems = 8) {
  const tags = String(text || '').match(/#[a-z0-9_]+/gi) || [];
  const out = [];
  const seen = new Set();
  for (const t of tags) {
    const clean = String(t || '').toLowerCase();
    if (!clean || seen.has(clean)) continue;
    seen.add(clean);
    out.push(clean);
    if (out.length >= maxItems) break;
  }
  return out;
}

function stripHashtagsFromText(text) {
  return String(text || '')
    .replace(/\r/g, '')
    .split('\n')
    .map((line) => line.replace(/(^|\s)#[a-z0-9_]+/gi, ' ').replace(/[|]+/g, ' ').replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .join('\n')
    .trim();
}

function splitCaptionPayload(text) {
  const raw = stripEmoji(String(text || '').trim());
  return {
    caption: stripHashtagsFromText(raw),
    hashtags: extractHashtagsFromText(raw)
  };
}

function toSingleSentenceCaption(text) {
  let s = stripHashtagsFromText(String(text || '').trim())
    .replace(/\r/g, '')
    .replace(/\n+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!s) return '';
  s = s.replace(/[!?]+/g, '.');
  const first = s.split(/[.]+/).map((p) => p.trim()).filter(Boolean)[0] || s;
  const out = first.replace(/[!?]+/g, '').trim();
  return out ? `${out}.` : '';
}

/** Bu metinler caption/hook’ta geçmemeli; yerine alternatif YAZILMAZ — sadece silinir. */
function stripFastBanPhrases(s) {
  return String(s || '')
    .replace(/\bfalls\s+apart\s+fast\b/gi, '')
    .replace(/\bgoes\s+wrong\s+fast\b/gi, '');
}

function cleanupAfterPhraseRemoval(s) {
  let t = String(s || '')
    .replace(/\s+/g, ' ')
    .replace(/,\s*,+/g, ',')
    .replace(/\s+,/g, ',')
    .replace(/,\s+/g, ', ')
    .trim();
  t = t.replace(/^[,.\s;:–-]+|[,.\s;:–-]+$/g, '').trim();
  return t;
}

function stripBannedCaptionPhrases(text) {
  return cleanupAfterPhraseRemoval(stripFastBanPhrases(text));
}

function hookSeedFromCaption(caption) {
  const s = toSingleSentenceCaption(String(caption || '').trim())
    .replace(/[“”"']/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!s) return '';
  // Keep it short and hook-like (avoid long captions)
  const words = s.split(' ').filter(Boolean);
  const maxWords = 9;
  const out = words.slice(0, maxWords).join(' ').trim();
  return out.length > 6 ? out : s.slice(0, 60).trim();
}

/** Caption'dan konu çıkar (ranked/CTA/hashtag temiz). */
function extractCaptionTopic(caption) {
  let s = stripHashtagsFromText(String(caption || ''));
  s = stripBannedCaptionPhrases(s);
  s = toSingleSentenceCaption(s);
  s = s.replace(/[“”"']/g, '').replace(/\s+/g, ' ').trim();
  if (!s) return '';
  s = s
    .replace(/,\s*follow\s+for\s+more\b.*$/i, '')
    .replace(/\bfollow\s+for\s+more\b.*$/i, '')
    .trim();
  s = (s.split(/[.;!?]/)[0] || s).trim();
  s = s
    .replace(/^this\s+ranked\s+/i, '')
    .replace(/^ranked\s+/i, '')
    .replace(/\s+ranked\s+clips?\b.*$/i, '')
    .replace(/\s+moment(s)?\b.*$/i, '')
    .replace(/\s+clips?\b.*$/i, '')
    .trim();
  return s || 'this moment';
}

/** Tekrarlayan "Watch this ranked …" kalıpları. */
function isRepetitiveTemplateHook(s) {
  const t = normTextKey(stripEmoji(String(s || '')));
  if (!t) return true;
  if (/^watch\s+(how\s+)?(this\s+)?ranked\b/.test(t)) return true;
  if (/^watch\s+this\b/.test(t) && /\branked\b/.test(t)) return true;
  if (/^this\s+ranked\b/.test(t) && t.split(/\s+/).length <= 8) return true;
  if (/\branked\s+video\b/.test(t)) return true;
  if (/^watch\s+/.test(t) && /\bmoment\b/.test(t) && /\branked\b/.test(t)) return true;
  return false;
}

/** Caption + konuya göre farklı cümle kalıpları (Gemini yoksa veya şablon hook gelirse). */
function buildVariedHookFromCaption(caption, cache) {
  const topic = extractCaptionTopic(caption);
  const words = topic.split(/\s+/).filter(Boolean);
  const topicShort = words.slice(0, 4).join(' ') || 'this';
  const cap = String(caption || '').toLowerCase();
  const isRanked = /\branked|ranking|top\s*\d|#\s*1\b/.test(cap);
  const isCatch = /\bcatch|catching|reflex|grab|save|hands?\b/.test(topic);
  const isBaby = /\bbab(y|ies)|kid|toddler|child\b/.test(topic);
  const isFail = /\bfail|wrong|chaos|crash|slip|fall\b/.test(topic);
  const nPick = () => pickOne(['2', '3', '4', '5']);
  const adj = () => pickOne(['reflex', 'instinct', 'chaos', 'gold', 'wild', 'clean']);

  const patterns = [];
  if (isRanked) {
    patterns.push(
      'Number 1 is pure ' + adj() + '…',
      "The cleanest " + topicShort + " you'll see today.",
      'Can your reflexes beat number ' + nPick() + '?',
      'They really said: "Not on my watch!"',
      '#1 had zero fear.',
      'This list starts calm… then it does not.',
      'Who wins spot number 1?',
      "Don't blink at number " + nPick() + '.',
      'Start at 5, stay for #1.',
      'You will not believe #1.'
    );
  }
  if (isCatch) {
    patterns.push(
      'Those hands moved before the brain did.',
      'Number 1 is pure reflex…',
      "The cleanest catches you'll see today.",
      'Not on my watch — literally.',
      'Can your reflexes beat number ' + nPick() + '?'
    );
  }
  if (isBaby) {
    patterns.push(
      'Number 1 is pure reflex…',
      'Tiny hands, impossible timing.',
      'The cutest save you will see today.',
      'Who taught them that reflex?'
    );
  }
  if (isFail) {
    patterns.push(
      'It gets worse with every number.',
      'Number 1 is instant regret.',
      'This ranking escalates fast.',
      'Wait until you see #1.'
    );
  }
  patterns.push(
    topicShort.charAt(0).toUpperCase() + topicShort.slice(1) + ' — ranked and ruthless.',
    'Which one is your winner?',
    'The gap between #5 and #1 is insane.',
    'This countdown hits different.'
  );

  const uniq = [...new Set(patterns.filter(Boolean))];
  for (let i = 0; i < uniq.length + 8; i++) {
    const c = pickOne(uniq);
    if (!isRepetitiveTemplateHook(c) && !isRecentlyUsed(cache && cache.hooks, c)) return c;
  }
  return pickOne(uniq);
}

function buildHookFromCaption(caption, cache) {
  return buildVariedHookFromCaption(caption, cache);
}

const GEMINI_HOOK_STYLE_HINTS = [
  'Number spotlight: hype up #1 with a vivid claim (e.g. "Number 1 is pure reflex…")',
  'Superlative: "The cleanest X you\'ll see today" — specific to the video topic',
  'Quoted reaction: They really said: "…" — punchy, in-character',
  'Challenge: ask if the viewer can beat number 2/3/4',
  'Contrast: calm setup then twist ("starts wholesome… then doesn\'t")',
  'Question hook: short curiosity without saying "watch this ranked"'
];

function buildGeminiHookPrompt({ title, caption, brand, emojiPool, recentHooks }) {
  const n = normBrand(brand);
  const tone =
    n === 'umut'
      ? 'hopeful, emotional, inspiring, sincere (no graphic injury topics)'
      : n === 'kaos'
        ? 'playful chaos energy, surprising, punchy (family-friendly)'
        : 'wholesome, gentle, uplifting, family-friendly';
  const styleHint = pickOne(GEMINI_HOOK_STYLE_HINTS);
  const pool = Array.isArray(emojiPool) ? emojiPool.filter(Boolean) : [];
  const emojiRules =
    pool.length > 0
      ? `\nAdd exactly ONE emoji at the very end (single space before it). ` +
        `Choose ONLY from: ${pool.slice(0, 100).join(' ')}\n` +
        `No other emoji mid-sentence.`
      : '';
  const avoidList = (recentHooks || []).slice(-10).filter(Boolean);
  const avoidBlock = avoidList.length
    ? `\nDo NOT repeat or closely paraphrase these recent hooks:\n- ${avoidList.join('\n- ')}\n`
    : '';
  const cap = String(caption || '').slice(0, 280);
  const tit = String(title || '').slice(0, 220);
  return (
    `Write ONE English on-screen hook for a vertical Shorts/Reels/TikTok ranked/list video.\n` +
    `PRIMARY context — video caption (what the clip is about):\n${cap}\n` +
    (tit ? `Secondary — platform title: ${tit}\n` : '') +
    `\nStyle direction for THIS hook: ${styleHint}.\n` +
    `Tone: ${tone}.\n` +
    `Rules:\n` +
    `- Max 55 characters including spaces and the final emoji.\n` +
    `- English only. No hashtags. No quotation marks around the whole line.\n` +
    `- Do NOT start with "POV:" or use the word "POV".\n` +
    `- Do NOT use the word "ignore".\n` +
    `- MUST be a different sentence structure each time — vary openings (Number 1…, The cleanest…, Can you…, They said…, etc.).\n` +
    `\nBANNED templates (never use these patterns):\n` +
    `- "Watch this ranked …"\n` +
    `- "Watch how this ranked …"\n` +
    `- Copying the caption with only "Watch" swapped in\n` +
    `- "… ranked video" as the main phrase\n` +
    `- Generic filler: "wait for it", "watch till the end", "viral moment"\n` +
    `\nGood style examples (do NOT copy verbatim — invent new lines for THIS video):\n` +
    `- Number 1 is pure reflex…\n` +
    `- The cleanest catches you'll see today.\n` +
    `- They really said: Not on my watch!\n` +
    `- Can your reflexes beat number 3?\n` +
    avoidBlock +
    `Use the screenshot + audio preview to match what is actually on screen.\n` +
    emojiRules +
    `\nReturn only the hook line, nothing else.`
  );
}

function isDanglingHookFragment(hook) {
  const s = String(hook || '').trim();
  if (!s) return true;
  const plain = s.replace(/\s+/g, ' ').trim();
  const words = plain.split(' ').filter(Boolean);
  if (words.length <= 2) return true;
  // Ends with a dangling connector / infinitive marker
  const end = words[words.length - 1].toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
  const badEnd = new Set(['to', 'and', 'or', 'but', 'because', 'when', 'while', 'if', 'with', 'for', 'of', 'in', 'on', 'at', 'like', 'that', 'which']);
  if (badEnd.has(end)) return true;
  // Common half-hooks from titles
  if (/^(dad|mom|baby|babies)\s+tries\s+to$/i.test(plain)) return true;
  if (/tries\s+to$/i.test(plain)) return true;
  // No punctuation and looks cut off (very short)
  if (!/[.!?…]$/.test(plain) && words.length <= 4) return true;
  return false;
}

function pickOne(arr) {
  if (!arr || !arr.length) return '';
  return arr[Math.floor(Math.random() * arr.length)];
}

function getDirectorCachePath() {
  return path.join(DOWNLOAD_DIR, '.va_director_cache_v1.json');
}

function loadDirectorCache() {
  try {
    const p = getDirectorCachePath();
    if (!fs.existsSync(p)) return { hooks: [], captions: [] };
    const j = JSON.parse(fs.readFileSync(p, 'utf8'));
    return {
      hooks: Array.isArray(j.hooks) ? j.hooks : [],
      captions: Array.isArray(j.captions) ? j.captions : []
    };
  } catch {
    return { hooks: [], captions: [] };
  }
}

function saveDirectorCache(cache) {
  try {
    fs.mkdirSync(DOWNLOAD_DIR, { recursive: true });
    fs.writeFileSync(getDirectorCachePath(), JSON.stringify(cache || {}, null, 2), 'utf8');
  } catch {}
}

function normTextKey(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

function isRecentlyUsed(list, text, windowSize = 160) {
  const key = normTextKey(text);
  if (!key) return false;
  const recent = (list || []).slice(-windowSize);
  return recent.includes(key);
}

function rememberUsed(cache, kind, text, maxKeep = 400) {
  const key = normTextKey(text);
  if (!key) return;
  if (!cache[kind]) cache[kind] = [];
  cache[kind].push(key);
  if (cache[kind].length > maxKeep) cache[kind] = cache[kind].slice(-maxKeep);
}

function makeVideoSpecificHashtagFromHook(hookText) {
  const stop = new Set([
    'the','a','an','and','or','to','of','in','on','for','with','this','that','these','those',
    'is','are','was','were','be','been','being','so','too','very','just','really','crazy','best',
    'wait','watch','ending','end','moment','moments','ranking','ranked','top','baby','dads','dad'
  ]);
  const words = String(hookText || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s#]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .filter(w => !stop.has(w) && !/^#/.test(w));
  const w = words[0] || '';
  const cleaned = w.replace(/[^a-z0-9]/g, '');
  if (!cleaned) return '#viral';
  return ('#' + cleaned).slice(0, 24);
}

function brandNicheHashtag(brand) {
  const b = String(brand || 'terapi').toLowerCase();
  if (b === 'kaos') return '#chaos';
  if (b === 'umut') return '#motivation';
  return '#therapy';
}

function ensureStartsWithHash(tag) {
  const s = String(tag || '').trim().toLowerCase().replace(/[^a-z0-9_#]/g, '');
  if (!s) return '';
  return s.startsWith('#') ? s : `#${s}`;
}

function ensureHashtagPack(brand, hookText, hashtags) {
  const generic3 = ['#viral', '#kesfet', '#trending'];
  const brandTag = brandNicheHashtag(brand);
  const incoming = Array.isArray(hashtags) ? hashtags.map(ensureStartsWithHash).filter(Boolean) : [];

  const rankedSignal = /(^|\s)(ranked|ranking|top\s*\d|#\s*1|#1|1\.)/i.test(String(hookText || '')) ||
    incoming.some((t) => /^#ranked$/i.test(t));

  let specific = '';
  if (rankedSignal) {
    specific = '#ranked';
  } else {
    specific = incoming.find((t) =>
      t &&
      !generic3.includes(t) &&
      t !== brandTag &&
      t !== '#fyp'
    ) || makeVideoSpecificHashtagFromHook(hookText);
  }
  specific = ensureStartsWithHash(specific) || '#video';
  if (generic3.includes(specific) || specific === brandTag) specific = '#video';

  const out = [...generic3, brandTag, specific];
  const uniq = [];
  const seen = new Set();
  for (const t of out) {
    const k = String(t).toLowerCase();
    if (!k || seen.has(k)) continue;
    seen.add(k);
    uniq.push(k);
  }
  const filler = ['#reels', '#explore', '#shorts', '#video'];
  for (const f of filler) {
    if (uniq.length >= 5) break;
    if (!seen.has(f)) {
      seen.add(f);
      uniq.push(f);
    }
  }
  return uniq.slice(0, 5);
}

function makeUniqueHook(brand, base, cache, isListicle) {
  const b = String(brand || 'terapi').toLowerCase();
  const core = String(base || '').trim();
  // Ranked/#1 gibi listicle hook'ları istemiyoruz.
  const kaos = [
    'That crash was brutal',
    'Instant regret moment',
    'This went so wrong',
    'One slip, pure chaos'
  ];
  const terapi = [
    'Too cute to be real',
    'This is pure joy',
    'The sweetest little moment',
    'My heart can’t handle this'
  ];
  const umut = [
    'This is why hope matters',
    'Humanity still wins',
    'A win you can feel',
    'Faith restored today'
  ];
  const pool = (b === 'kaos') ? kaos : (b === 'umut' ? umut : terapi);

  const candidates = [];
  if (core) candidates.push(core);
  // small structured variations to avoid repeats
  for (const p of pool) candidates.push(p);

  // pick first that is not recently used; else fall back to random
  for (const c of candidates) {
    if (!isRecentlyUsed(cache.hooks, c)) return c;
  }
  return pickOne(candidates);
}

function stripEmoji(s) {
  return String(s || '').replace(/[\p{Extended_Pictographic}\uFE0F]/gu, '').replace(/\s+/g, ' ').trim();
}

/** Caption vb. için tüm emoji kaldır */
function stripAllEmoji(s) {
  return String(s || '')
    .replace(/[\p{Extended_Pictographic}\uFE0F]/gu, '')
    .replace(/\u200D/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Kaos / meta için: emoji ayrı tutulmaz. Terapi/Umut Reels’te emoji font ile videoda kalır. */
function normalizeHookEmoji(s) {
  return { text: stripAllEmoji(String(s || '')), emoji: '' };
}

const CRUSH_EMOJI_POOL_FILE = path.join(__dirname, 'public', 'crush-emoji-pool.txt');

function loadCrushEmojiPool() {
  const fallback = ['😮', '🔥', '❤️', '✨', '👀', '🙌', '💯', '😊', '🥹', '💪', '😅', '👏', '🫶', '💫', '🤯'];
  try {
    if (!fs.existsSync(CRUSH_EMOJI_POOL_FILE)) return fallback;
    const raw = fs.readFileSync(CRUSH_EMOJI_POOL_FILE, 'utf8');
    const seen = new Set();
    const out = [];
    const re = /\p{Extended_Pictographic}(\uFE0F)?/gu;
    for (const line of raw.split(/\n/)) {
      const ln = line.trim();
      if (!ln || ln.startsWith('#')) continue;
      let m;
      const iter = ln.matchAll(re);
      for (m of iter) {
        const tok = m[0];
        if (tok && !seen.has(tok)) {
          seen.add(tok);
          out.push(tok);
        }
      }
    }
    return out.length ? out : fallback;
  } catch {
    return fallback;
  }
}

function stripTrailingEmojiRun(s) {
  const arr = [...String(s || '').trim()];
  while (arr.length) {
    const c = arr[arr.length - 1];
    if (/\s/.test(c) || /[\p{Extended_Pictographic}]/u.test(c) || c === '\uFE0F' || c === '\u200D') {
      arr.pop();
      continue;
    }
    break;
  }
  return arr.join('').trim();
}

/** Sonda tam olarak havuzdan bir emoji olsun (Gemini kaçarsa veya kutu emoji ise düzelt). */
function ensureHookUsesPoolEmoji(text, pool) {
  if (!pool || !pool.length) return String(text || '').trim();
  let s = String(text || '').trim();
  if (!s) return s;
  const uniq = [...new Set(pool)];
  const sorted = uniq.sort((a, b) => b.length - a.length);
  for (const e of sorted) {
    if (e && s.endsWith(e)) return s;
  }
  // Gemini havuz dışı emoji eklediyse veya hiç eklemediyse: sondaki emoji/boşlukları temizle.
  s = stripTrailingEmojiRun(s);
  return `${s} ${pickOne(uniq)}`.trim();
}

function stripBannedHookWords(text) {
  // Hard-ban "ignore" everywhere (any casing, standalone).
  // Aynı hızlı “ban list” caption ile ortak — yerine başka cümle konmaz.
  let s = String(text || '')
    .replace(/\bignore\b/gi, '')
    .trim();
  s = cleanupAfterPhraseRemoval(stripFastBanPhrases(s));
  return s;
}

/** Yarım kalmış başlık: son kelime yardımcı fiil/bağlaç ile bitmesin */
function hookFeelsComplete(textNoEmoji) {
  const w = normTextKey(textNoEmoji).split(/\s+/).filter(Boolean);
  if (w.length < 3) return false;
  const last = w[w.length - 1];
  const badLast = new Set([
    'is', 'are', 'was', 'were', 'be', 'been', 'being', 'am', 'has', 'have', 'had', 'does', 'do', 'did',
    'will', 'would', 'could', 'should', 'shall', 'may', 'might', 'must', 'can',
    'and', 'or', 'but', 'nor', 'the', 'a', 'an', 'to', 'for', 'of', 'in', 'on', 'at', 'by', 'with', 'from', 'as',
    'if', 'when', 'so', 'than', 'that', 'this', 'these', 'those', 'my', 'your', 'our', 'their', 'its',
    'no', 'not', 'very', 'too', 'up', 'out', 'off', 'only', 'just', 'even', 'more', 'most', 'least',
    'here', 'there', 'where', 'how', 'why', 'what', 'which', 'who', 'whom', 'whose', 'into', 'onto', 'too'
  ]);
  if (badLast.has(last)) return false;
  return true;
}

function makeUniqueCaption(brand, base, cache) {
  const core = String(base || '').trim();
  const pool = [
    fallbackCaptionForBrand(brand),
    'You can’t make this up',
    'I’m not okay after this',
    'This is your sign today'
  ];
  const candidates = [];
  if (core) candidates.push(core);
  candidates.push(...pool);
  for (const c of candidates) {
    if (!isRecentlyUsed(cache.captions, c)) return c;
  }
  return pickOne(candidates);
}

function looksGenericHook(s) {
  const t = normTextKey(s);
  if (!t) return true;
  const banned = [
    'wait for it',
    'wait for the end',
    'watch until the end',
    'amazing end',
    'sweet end',
    'end is crazy',
    'ending is crazy',
    'crazy',
    'viral',
    'insane'
  ];
  return banned.some((b) => t.includes(b));
}

function hookMakesSense(s) {
  const t = normTextKey(normalizeHookEmoji(String(s || '')).text);
  if (!t) return false;
  const words = t.split(/\s+/).filter(Boolean);
  if (words.length < 3) return false;
  // Sadece "no x" veya "not x" gibi iki kelimelik negatif parça kabul etme
  if (/^(no|not|never|nope)\s+\w+$/.test(t)) return false;
  if (/^(no|not|never|nope)\s+\w+\s+\w+$/.test(t) && words.length === 3) {
    // "No one expected" vb. 3 kelime negatifler genelde anlamlı, bunları kabul et
  }
  // Tamamen tek konu + negasyon olanları çıkar
  if (/^(no|not)\s+(mother|father|dad|mom|one|body|way|cap|idea)$/.test(t)) return false;
  // Kelimelerin hiçbiri somut değilse (en az 1 isim veya eylem gerekli)
  const anyConcrete = /\b(dog|dogs|cat|cats|baby|kid|elephant|bear|car|bike|skate|ball|stairs|door|water|pool|road|park|phone|woman|man|boy|girl|mom|mother|father|dad|team|player|ring|boxer|bird|birds|chicken|animal|animals|wild|slip|slipped|fall|fell|crash|hit|hits|drop|drops|save|saves|rescue|rescues|jumps|jump|lands|flip|flips|escape|escapes|push|pushes|throw|throws|protect|protects|catch|catches|climb|climbs|climb|runs|runs|scream|screams|cry|cries|laugh|laughs|kicks|kick|punch|punches|grabs|grab|swings|swing|spill|spills)\b/.test(t);
  return anyConcrete;
}

function extractKeywordsFromTitle(title) {
  const t = String(title || '').toLowerCase();
  const raw = t.replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean);
  const stop = new Set([
    'the','a','an','and','or','to','of','in','on','for','with','this','that','these','those',
    'is','are','was','were','be','been','being','so','too','very','just','really','crazy','best',
    'wait','watch','ending','end','moment','moments','ranking','ranked','top','baby','dads','dad',
    'shorts','reels','tiktok','viral','compilation','clips'
  ]);
  const keep = [];
  for (const w of raw) {
    if (stop.has(w)) continue;
    if (w.length < 3) continue;
    keep.push(w);
    if (keep.length >= 6) break;
  }
  return keep;
}

function buildHookFromTitle({ title, isListicle }) {
  const kw = extractKeywordsFromTitle(title);
  const subject = kw[0] || '';
  if (!subject) return '';
  if (isListicle) {
    return `Best ${subject} moment — #1`;
  }
  return `${subject} moment you can't look away from`;
}

function buildFallbackCaptionFromTitle(title, isListicle = false) {
  const kw = extractKeywordsFromTitle(title);
  const topic = kw.slice(0, 2).join(' ') || 'this moment';
  const line1 = isListicle
    ? `This ranked ${topic} moment, follow for more ranked clips like this.`
    : pickOne([
        `This ${topic} moment goes off the rails fast and lands hard.`,
        `This ${topic} clip escalates quickly and hits with perfect timing.`,
        `This ${topic} moment unravels in seconds and stays entertaining throughout.`
      ]);
  const tags = [
    '#' + (kw[0] || 'viral'),
    '#shorts',
    '#fyp',
    '#trending',
    '#wow'
  ].map((t) => String(t).replace(/[^#a-zA-Z0-9]/g, '').toLowerCase()).filter(Boolean);
  // ensure at least 5 unique hashtags
  const uniq = [];
  const seen = new Set();
  for (const t of tags) {
    if (seen.has(t)) continue;
    seen.add(t);
    uniq.push(t);
    if (uniq.length >= 5) break;
  }
  while (uniq.length < 5) uniq.push('#viral');
  return `${line1}\n${uniq.slice(0, 5).join(' ')}`.trim();
}

function captionLooksGood(caption) {
  const s = toSingleSentenceCaption(caption);
  if (s.length < 24) return false;
  const hasBadQuestion = /\?|what would you do|rate this|rate it|1-10|1–10|would you|did you catch|wait for|watch till/i.test(s);
  return !hasBadQuestion && /^[^.!?]+[.]$/.test(s);
}

function remixHookFromOldHook(oldHookText, title, isListicle) {
  const words = stripEmoji(String(oldHookText || ''))
    .replace(/[^\p{L}\p{N}\s#]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean)
    .slice(0, 7);
  if (!words.length) return '';
  const replacements = {
    ranking: 'ranked',
    ranked: 'ranking',
    funniest: 'wildest',
    funny: 'messy',
    best: 'boldest',
    worst: 'roughest',
    challenge: 'round',
    moment: 'scene',
    moments: 'fails',
    copied: 'stole',
    make: 'build',
    word: 'phrase',
    lost: 'dropped',
    lightsaber: 'blade',
    wrong: 'sideways',
    took: 'went',
    seriously: 'too far'
  };
  let changed = 0;
  const out = words.map((w) => {
    const key = String(w || '').toLowerCase();
    if (replacements[key] && changed < 2) {
      changed += 1;
      return replacements[key];
    }
    return w;
  });
  if (changed === 0 && isListicle && out.length) {
    out[0] = out[0].toLowerCase() === 'ranking' ? 'Ranked' : 'Ranking';
  }
  return splitHookTwoLines(out.join(' '), { titleHint: title || '' });
}

function splitHookTwoLines(hookText, opts) {
  const forReels = !!(opts && opts.forReels);
  let raw = String(hookText || '')
    .replace(/\n/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!raw) return '';
  if (forReels) {
    raw = raw.replace(/(\p{Extended_Pictographic}\uFE0F?)/gu, ' $1 ').replace(/\s+/g, ' ').trim();
  }
  const t = forReels ? raw : stripAllEmoji(raw);
  if (!t) return '';
  const maxLen = forReels ? 78 : 52;
  let words = t
    .split(' ')
    .filter(Boolean)
    .slice(0, 7);
  words = words.map((w) => (w.length > 14 ? w.slice(0, 14) : w));
  while (words.join(' ').length > maxLen && words.length > 1) {
    words.pop();
  }
  let out = words.join(' ').trim();
  if (out.length > maxLen) {
    if (forReels) {
      const g = [...out];
      while (g.length > maxLen) g.pop();
      out = g.join('').trim();
      const sp = out.lastIndexOf(' ');
      if (sp > 28) out = out.slice(0, sp).trim();
    } else {
      out = out.slice(0, maxLen);
      const sp = out.lastIndexOf(' ');
      if (sp > 24) out = out.slice(0, sp).trim();
    }
  }
  return out;
}

async function ytDlpGetTitle(url) {
  return await new Promise((resolve) => {
    try {
      const child = spawn(YTDLP_BIN, ['--no-playlist', ...ytdlpCookieCliArgs(), '--print', '%(title)s', url], { stdio: ['ignore', 'pipe', 'ignore'] });
      let out = '';
      const t = setTimeout(() => {
        try {
          if (process.platform === 'win32' && child.pid) {
            try { spawn('taskkill', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore' }); } catch {}
          }
          child.kill();
        } catch {}
        resolve('');
      }, 45_000);
      child.stdout.on('data', (d) => { out += d.toString(); });
      child.on('close', () => { clearTimeout(t); resolve(String(out || '').trim()); });
      child.on('error', () => { clearTimeout(t); resolve(''); });
    } catch {
      resolve('');
    }
  });
}

function guessListicleFromTitle(title) {
  const t = String(title || '').toLowerCase();
  return /(^|\s)(top|rank|ranking|ranked|#\s*1|#1|1\.)/.test(t);
}

function fallbackHookTextForBrand(brand) {
  const b = String(brand || 'terapi').toLowerCase();
  if (b === 'kaos') {
    return pickOne([
      'Ending is unbelievable',
      'Watch for the end',
      'Did not expect that',
      'That ending hits hard'
    ]);
  }
  if (b === 'umut') {
    return pickOne([
      'This moment hits different',
      'Wait for the payoff',
      'Proof people are amazing',
      'Ending feels earned'
    ]);
  }
  return pickOne([
    'Ending is so sweet',
    'Wait for the sweet end',
    'Watch till the end',
    'Too cute to be real'
  ]);
}

async function ffmpegExtractFrame(inFile, outFile, tSec, ffmpegBin = 'ffmpeg') {
  const args = [
    '-y',
    '-ss', String(Math.max(0, tSec).toFixed(3)),
    '-i', inFile,
    '-frames:v', '1',
    // Gemini: sabit 1000×1000 letterbox — tüm bbox koordinatları bu uzayda.
    '-vf',
    `scale=${GEMINI_ANALYSIS_PX}:${GEMINI_ANALYSIS_PX}:force_original_aspect_ratio=decrease,` +
      `pad=${GEMINI_ANALYSIS_PX}:${GEMINI_ANALYSIS_PX}:(ow-iw)/2:(oh-ih)/2:color=black`,
    '-c:v', 'png',
    outFile
  ];
  await run(ffmpegBin, args, { timeoutMs: 45_000 });
}

async function ffmpegExtractAudioPreview(inFile, outFile, durSec = 10, ffmpegBin = 'ffmpeg') {
  const args = [
    '-y',
    '-i', inFile,
    '-t', String(Math.max(1, Math.min(15, durSec)).toFixed(3)),
    '-vn',
    '-ac', '1',
    '-ar', '16000',
    // WAV: küçük ve inlineData için güvenli (PCM 16-bit mono)
    '-c:a', 'pcm_s16le',
    '-f', 'wav',
    outFile
  ];
  await run(ffmpegBin, args, { timeoutMs: 45_000 });
}

function fallbackCaptionForBrand(brand) {
  const b = String(brand || 'terapi').toLowerCase();
  if (b === 'kaos') return 'Chaos in one perfect moment';
  if (b === 'umut') return 'A small moment of hope';
  return 'This made my whole day';
}

function fallbackHashtagsForBrand(brand) {
  const b = String(brand || 'terapi').toLowerCase();
  if (b === 'kaos') return ['#fail', '#funny', '#oops', '#viral', '#chaos'];
  if (b === 'umut') return ['#hope', '#motivation', '#inspiration', '#humanity', '#viral'];
  return ['#cute', '#wholesome', '#animals', '#funny', '#viral'];
}

function normBrand(brand) {
  const b = String(brand || '').toLowerCase().trim();
  if (b === 'kaos') return 'kaos';
  if (b === 'umut') return 'umut';
  return 'terapi';
}

/**
 * Gemini (Google AI Studio key): tek satır İngilizce hook. Başarısız olursa reject.
 * Ortam: GEMINI_API_KEY ve isteğe bağlı GEMINI_MODEL (örn. gemini-2.0-flash).
 */
function fetchGeminiHookEnglish(apiKey, title, brand, emojiPool, media, modelOverride, hookCtx) {
  const ctx = hookCtx && typeof hookCtx === 'object' ? hookCtx : {};
  const prompt = buildGeminiHookPrompt({
    title,
    caption: ctx.caption || title,
    brand,
    emojiPool,
    recentHooks: ctx.recentHooks
  });
  // Note: Some older model aliases (e.g. gemini-1.5-flash) may no longer be available on v1beta generateContent.
  const model = String(modelOverride || process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite').trim();
  const parts = [{ text: prompt }];
  try {
    const fs = require('fs');
    if (media && media.framePng && fs.existsSync(media.framePng)) {
      const b = fs.readFileSync(media.framePng);
      parts.push({ inlineData: { mimeType: 'image/png', data: b.toString('base64') } });
    }
    if (media && media.audioWav && fs.existsSync(media.audioWav)) {
      const b = fs.readFileSync(media.audioWav);
      // Keep it small: Gemini accepts short audio previews.
      parts.push({ inlineData: { mimeType: 'audio/wav', data: b.toString('base64') } });
    }
  } catch {}

  const body = JSON.stringify({
    contents: [{ parts }],
    generationConfig: { temperature: 0.92, maxOutputTokens: 96 }
  });
  return new Promise((resolve, reject) => {
    const req = https.request(
      {
        hostname: 'generativelanguage.googleapis.com',
        path: `/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(body)
        },
        timeout: 28_000
      },
      (res) => {
        let raw = '';
        res.on('data', (c) => {
          raw += c.toString();
        });
        res.on('end', () => {
          try {
            const j = JSON.parse(raw);
            const errMsg = j && (j.error && (j.error.message || j.error.status)) ? String(j.error.message || j.error.status) : '';
            if (res.statusCode && res.statusCode >= 400) {
              const e = new Error(errMsg || `Gemini HTTP ${res.statusCode}`);
              e.statusCode = res.statusCode;
              e.raw = raw;
              e.model = model;
              e.geminiError = (j && j.error) ? j.error : null;
              return reject(e);
            }
            const t =
              (j &&
                j.candidates &&
                j.candidates[0] &&
                j.candidates[0].content &&
                j.candidates[0].content.parts &&
                j.candidates[0].content.parts.map((p) => p.text || '').join('')) ||
              '';
            const line = String(t)
              .replace(/\s+/g, ' ')
              .replace(/^["']|["']$/g, '')
              .trim()
              .replace(/\bignore\b/gi, '')
              .replace(/\s+/g, ' ')
              .slice(0, 120);
            if (line.length >= 6) return resolve(line);
            {
              const e = new Error('Gemini empty hook');
              e.statusCode = res.statusCode || 200;
              e.raw = raw;
              e.model = model;
              return reject(e);
            }
          } catch (e) {
            try {
              e.raw = raw;
              e.statusCode = res.statusCode;
              e.model = model;
            } catch {}
            return reject(e);
          }
        });
      }
    );
    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

// ---------------- Vertex AI Gemini (service account) ----------------

const KEYS_DIR = path.join(__dirname, 'keys');
let __vertexTokenCache = { accessToken: null, expiresAtMs: 0, saPath: null };

function base64UrlEncode(bufOrStr) {
  const b = Buffer.isBuffer(bufOrStr) ? bufOrStr : Buffer.from(String(bufOrStr), 'utf8');
  return b
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function resolveVertexServiceAccountPath() {
  // Auto-pick the newest JSON in ./keys (user placed it there).
  try {
    if (!fs.existsSync(KEYS_DIR)) return null;
    const files = fs
      .readdirSync(KEYS_DIR)
      .filter((f) => /\.json$/i.test(f))
      .map((f) => path.join(KEYS_DIR, f))
      .filter((p) => {
        try { return fs.statSync(p).isFile() && fs.statSync(p).size > 50; } catch { return false; }
      })
      .sort((a, b) => {
        try { return fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs; } catch { return 0; }
      });
    return files[0] || null;
  } catch {
    return null;
  }
}

function readServiceAccountJson(saPath) {
  const p = String(saPath || '').trim();
  if (!p || !fs.existsSync(p)) return null;
  try {
    const raw = fs.readFileSync(p, 'utf8');
    const j = JSON.parse(raw);
    if (!j.client_email || !j.private_key) return null;
    return j;
  } catch {
    return null;
  }
}

function httpRequestJson({ hostname, path: reqPath, method, headers }, body) {
  return new Promise((resolve, reject) => {
    const req = https.request({ hostname, path: reqPath, method, headers, timeout: 30_000 }, (res) => {
      let raw = '';
      res.on('data', (c) => { raw += c.toString(); });
      res.on('end', () => {
        const code = res.statusCode || 0;
        const contentType = (res.headers && (res.headers['content-type'] || res.headers['Content-Type'])) || '';
        let parsed = null;
        try { parsed = raw ? JSON.parse(raw) : null; } catch {}
        if (code >= 400) {
          const msg =
            (parsed && parsed.error && (parsed.error.message || parsed.error_description)) ||
            (parsed && parsed.message) ||
            raw ||
            `HTTP ${code}`;
          const e = new Error(String(msg).slice(0, 1500));
          e.statusCode = code;
          e.raw = raw;
          e.parsed = parsed;
          e.request = { hostname, path: reqPath, method };
          e.contentType = String(contentType || '');
          return reject(e);
        }
        resolve({ statusCode: code, raw, json: parsed });
      });
    });
    req.on('error', reject);
    if (body) req.write(body);
    req.end();
  });
}

function vertexHostForLocation(loc) {
  // Use the global host for reliability; region is already encoded in the URL path.
  // Some environments return HTML 404 on regional hosts.
  return 'aiplatform.googleapis.com';
}

async function getVertexAccessToken(saPath) {
  const now = Date.now();
  if (
    __vertexTokenCache.accessToken &&
    __vertexTokenCache.expiresAtMs &&
    now < (__vertexTokenCache.expiresAtMs - 60_000) &&
    __vertexTokenCache.saPath === saPath
  ) {
    return __vertexTokenCache.accessToken;
  }
  const sa = readServiceAccountJson(saPath);
  if (!sa) {
    const e = new Error('Vertex service account JSON okunamadı (keys/*.json).');
    e.statusCode = 500;
    throw e;
  }
  const iat = Math.floor(now / 1000);
  const exp = iat + 3600;
  const header = { alg: 'RS256', typ: 'JWT', kid: sa.private_key_id || undefined };
  const claim = {
    iss: sa.client_email,
    scope: 'https://www.googleapis.com/auth/cloud-platform',
    aud: 'https://oauth2.googleapis.com/token',
    iat,
    exp
  };
  const unsigned = `${base64UrlEncode(JSON.stringify(header))}.${base64UrlEncode(JSON.stringify(claim))}`;
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(unsigned);
  signer.end();
  const sig = signer.sign(sa.private_key);
  const jwt = `${unsigned}.${base64UrlEncode(sig)}`;

  const form =
    'grant_type=' + encodeURIComponent('urn:ietf:params:oauth:grant-type:jwt-bearer') +
    '&assertion=' + encodeURIComponent(jwt);
  const { json } = await httpRequestJson(
    {
      hostname: 'oauth2.googleapis.com',
      path: '/token',
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Content-Length': Buffer.byteLength(form)
      }
    },
    form
  );
  const tok = json && json.access_token ? String(json.access_token) : '';
  const expiresIn = json && json.expires_in ? Number(json.expires_in) : 3600;
  if (!tok) {
    const e = new Error('Vertex token alınamadı.');
    e.statusCode = 500;
    e.raw = JSON.stringify(json || {});
    throw e;
  }
  __vertexTokenCache = {
    accessToken: tok,
    expiresAtMs: now + Math.max(300, expiresIn) * 1000,
    saPath
  };
  return tok;
}

function extractVertexModelId(nameOrId) {
  const s = String(nameOrId || '').trim();
  if (!s) return '';
  const idx = s.lastIndexOf('/models/');
  if (idx >= 0) return s.slice(idx + '/models/'.length).trim();
  // If it's already an id like "gemini-2.0-flash-001"
  return s;
}

function normalizeGeminiModelName(raw) {
  // User requirement: ensure requests use "gemini-2.0-flash" (no "-001").
  const s = String(raw || '').trim();
  if (!s) return '';
  if (/^gemini-2\.0-flash(-\d+)?$/i.test(s)) return 'gemini-2.0-flash';
  return s;
}

async function listVertexPublisherModels({ saPath, location, pageSize = 100 }) {
  const sa = readServiceAccountJson(saPath);
  if (!sa || !sa.project_id) {
    const e = new Error('Vertex SA JSON içinde project_id bulunamadı.');
    e.statusCode = 500;
    throw e;
  }
  const token = await getVertexAccessToken(saPath);
  const loc = String(location || 'us-central1').trim() || 'us-central1';
  const host = vertexHostForLocation(loc);
  // Correct REST format: publishers models list does NOT include project in path.
  // Ref: Vertex AI REST v1beta1 publishers.models.list
  const reqPath = `/v1beta1/publishers/google/models?pageSize=${encodeURIComponent(String(pageSize))}`;

  let json = null;
  try {
    ({ json } = await httpRequestJson(
      {
        hostname: host,
        path: reqPath,
        method: 'GET',
        headers: { Authorization: `Bearer ${token}` }
      },
      null
    ));
  } catch (e1) {
    throw e1;
  }
  const models = (json && (json.publisherModels || json.models || json.items)) || [];
  const ids = [];
  for (const m of models || []) {
    const nm = m && (m.name || m.model || m.id);
    const id = extractVertexModelId(nm);
    if (id) ids.push(id);
  }
  // uniq, preserve order
  const out = [];
  const seen = new Set();
  for (const id of ids) {
    const k = id.toLowerCase();
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(id);
  }
  return out;
}

async function fetchVertexHookEnglish({ saPath, location, model, title, brand, emojiPool, media, caption, recentHooks }) {
  const sa = readServiceAccountJson(saPath);
  if (!sa || !sa.project_id) {
    const e = new Error('Vertex SA JSON içinde project_id bulunamadı.');
    e.statusCode = 500;
    throw e;
  }
  const token = await getVertexAccessToken(saPath);

  // Vertex models are versioned (often needs suffix like -001 / -002).
  const loc = String(location || 'us-central1').trim() || 'us-central1';
  const mdl = normalizeGeminiModelName(model || 'gemini-2.0-flash') || 'gemini-2.0-flash';

  const prompt = buildGeminiHookPrompt({
    title,
    caption: caption || title,
    brand,
    emojiPool,
    recentHooks
  });

  const parts = [{ text: prompt }];
  try {
    if (media && media.framePng && fs.existsSync(media.framePng)) {
      const b = fs.readFileSync(media.framePng);
      parts.push({ inlineData: { mimeType: 'image/png', data: b.toString('base64') } });
    }
    if (media && media.audioWav && fs.existsSync(media.audioWav)) {
      const b = fs.readFileSync(media.audioWav);
      parts.push({ inlineData: { mimeType: 'audio/wav', data: b.toString('base64') } });
    }
  } catch {}

  const bodyObj = {
    contents: [{ role: 'user', parts }],
    generationConfig: { temperature: 0.92, maxOutputTokens: 96 }
  };
  const body = JSON.stringify(bodyObj);

  const host = vertexHostForLocation(loc);
  // Use v1beta1 for generateContent to match Vertex GenAI REST surface.
  const reqPath =
    `/v1beta1/projects/${encodeURIComponent(sa.project_id)}` +
    `/locations/${encodeURIComponent(loc)}` +
    `/publishers/google/models/${encodeURIComponent(mdl)}:generateContent`;

  let json = null;
  try {
    ({ json } = await httpRequestJson(
      {
        hostname: host,
        path: reqPath,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(body),
          Authorization: `Bearer ${token}`
        }
      },
      body
    ));
  } catch (e1) {
    throw e1;
  }

  const t =
    (json &&
      json.candidates &&
      json.candidates[0] &&
      json.candidates[0].content &&
      json.candidates[0].content.parts &&
      json.candidates[0].content.parts.map((p) => p.text || '').join('')) ||
    '';
  const line = String(t)
    .replace(/\s+/g, ' ')
    .replace(/^["']|["']$/g, '')
    .trim()
    .replace(/\bignore\b/gi, '')
    .replace(/\s+/g, ' ')
    .slice(0, 120);
  if (line.length < 6) {
    const e = new Error('Vertex Gemini empty hook');
    e.statusCode = 502;
    e.model = mdl;
    throw e;
  }
  return {
    hook: line,
    model: mdl,
    location: loc,
    projectId: sa.project_id,
    saEmail: sa.client_email
  };
}

function getBrandFolderName(brand) {
  const acc = socialAccounts.getChannelByKey(brand);
  if (acc && acc.folder) return acc.folder;
  const n = normBrand(brand);
  if (n === 'kaos') return '02_Chaos/Chaos';
  if (n === 'umut') return '01_Myths/Epoch';
  return '03_Therapy/Therapy';
}

function getBrandDir(brand) {
  const folder = getBrandFolderName(brand);
  return path.isAbsolute(folder) ? folder : path.join(DOWNLOAD_DIR, folder);
}

/** Telif Ezici: Kaos / Terapi / Umut için PNG yolu. İşlem hattı Terapi ile aynı; sadece bu dosya değişir. */
function crushWatermarkPngPath(brand) {
  const n = normBrand(brand);
  const name =
    n === 'kaos' ? 'watermark-kaos.png' : n === 'umut' ? 'watermark-umut.png' : 'watermark-terapi.png';
  return path.join(PUBLIC_DIR, name);
}

function existsOnPath(cmd) {
  try {
    const isWin = process.platform === 'win32';
    const probe = spawn(isWin ? 'where' : 'which', [cmd], { stdio: ['ignore', 'ignore', 'ignore'] });
    return new Promise((resolve) => probe.on('close', (code) => resolve(code === 0)));
  } catch {
    return Promise.resolve(false);
  }
}

function safeName(s) {
  return String(s || 'video')
    .replace(/[\\/:*?"<>|]/g, '_')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 180) || 'video';
}

/** Dosya adı caption cümlesi ve hashtaglerdir. Ayrı açıklama dosyası yazılmaz. */
function captionAsFileStem(raw) {
  return String(raw || '')
    .replace(/\s+/g, ' ')
    .trim();
}

function run(bin, args, { timeoutMs } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(bin, args, { stdio: ['ignore', 'ignore', 'pipe'] });
    let stderr = '';
    const timer =
      timeoutMs && timeoutMs > 0
        ? setTimeout(() => {
            try {
              if (process.platform === 'win32' && child.pid) {
                try { spawn('taskkill', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore' }); } catch {}
              }
              child.kill();
            } catch {}
          }, timeoutMs)
        : null;

    child.stderr.on('data', (d) => {
      stderr += d.toString();
      if (stderr.length > 120_000) stderr = stderr.slice(-120_000);
    });
    child.on('error', (e) => {
      if (timer) clearTimeout(timer);
      reject(e);
    });
    child.on('close', (code) => {
      if (timer) clearTimeout(timer);
      if (code === 0) return resolve({ stderr });
      reject(new Error(stderr || `exit ${code}`));
    });
  });
}

function ytDlpMediaForbidden(msg) {
  return /did not get any data blocks|unable to download video data|http error 403|http error 416|po token|403 forbidden/i.test(String(msg || ''));
}

function clearDirFiles(dir) {
  let names = [];
  try { names = fs.readdirSync(dir); } catch { return; }
  for (const name of names) {
    try { fs.rmSync(path.join(dir, name), { force: true }); } catch {}
  }
}

async function downloadYoutubeToDir(url, outDir, timeoutMs) {
  fs.mkdirSync(outDir, { recursive: true });
  const tpl = path.join(outDir, 'in.%(ext)s');
  const attempts = [
    { client: 'default,-android_vr', format: YTDLP_FAST_FORMAT },
    { client: 'tv,web_safari,mweb', format: YTDLP_FAST_FORMAT },
    { client: 'ios', format: YTDLP_FAST_FORMAT },
    { client: 'tv,web_safari,mweb', format: YTDLP_PROGRESSIVE_FORMAT }
  ];
  let lastErr = null;
  for (const attempt of attempts) {
    clearDirFiles(outDir);
    const args = [
      '--no-playlist', '--no-part', '--no-mtime',
      ...YTDLP_NET_ARGS,
      ...YTDLP_JS_ARGS,
      '--extractor-args', `youtube:player_client=${attempt.client}`,
      '--merge-output-format', 'mp4',
      '-f', attempt.format,
      '-o', tpl,
      ...ytdlpCookieCliArgs(),
      url
    ];
    try {
      console.log(`[yt-dlp] voice indirme client=${attempt.client}`);
      await run(YTDLP_BIN, args, { timeoutMs });
      const file = pickNewestFile(outDir);
      if (file) return file;
      lastErr = new Error('İndirilen dosya bulunamadı.');
    } catch (err) {
      lastErr = err;
      const msg = String(err && err.message ? err.message : err);
      if (/video unavailable|removed by the uploader|private video|does not exist/i.test(msg)) throw err;
      if (isYoutubeAgeSignInError(msg)) throw err;
      if (/http error 429|too many requests/i.test(msg)) throw err;
      if (!ytDlpMediaForbidden(msg)) throw err;
      console.log(`[yt-dlp] voice ${attempt.client} reddedildi, sonraki deneme`);
    }
  }
  throw lastErr || new Error('Video indirilemedi.');
}

function pickNewestFile(dir, exts) {
  const files = fs.readdirSync(dir)
    .map((f) => path.join(dir, f))
    .filter((p) => fs.statSync(p).isFile());
  const picked = files
    .map((p) => ({ p, m: fs.statSync(p).mtimeMs, s: fs.statSync(p).size }))
    .filter((x) => x.s > 0 && (!exts || !exts.length || exts.includes(path.extname(x.p).toLowerCase())))
    .sort((a, b) => b.m - a.m)[0];
  return picked ? picked.p : null;
}

function randRange(min, max) {
  const a = Number(min), b = Number(max);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return min;
  return a + Math.random() * (b - a);
}

function clamp(n, lo, hi) {
  const x = Number(n);
  if (!Number.isFinite(x)) return lo;
  return Math.min(hi, Math.max(lo, x));
}

function clampInt(n, lo, hi) {
  const x = Math.round(Number(n));
  if (!Number.isFinite(x)) return lo;
  return Math.min(hi, Math.max(lo, x));
}

/** ffprobe → ilk video akışı genişlik/yükseklik */
async function probeVideoStreamSize(filePath, ffprobeBin = 'ffprobe') {
  const args = [
    '-v', 'error',
    '-select_streams', 'v:0',
    '-show_entries', 'stream=width,height',
    '-of', 'csv=p=0',
    filePath
  ];
  const child = spawn(ffprobeBin, args, { stdio: ['ignore', 'pipe', 'pipe'] });
  let out = '';
  return await new Promise((resolve) => {
    child.stdout.on('data', (d) => { out += d.toString(); });
    child.on('error', () => resolve(null));
    child.on('close', (code) => {
      if (code !== 0) return resolve(null);
      const parts = String(out || '').trim().split(',');
      const width = Number(parts[0]);
      const height = Number(parts[1]);
      if (!Number.isFinite(width) || !Number.isFinite(height) || width < 16 || height < 16) return resolve(null);
      resolve({ width: Math.round(width), height: Math.round(height) });
    });
  });
}

/** Letterbox 1000×1000 analiz karesindeki (ax,ay) → kaynak video (ix,iy) oranları; sonra çıktı crop (outW×outH). */
function mapAnalysisPointToOut(ax, ay, inW, inH, outW, outH) {
  const Wk = GEMINI_ANALYSIS_PX;
  const sA = Math.min(Wk / inW, Wk / inH);
  const fitW = inW * sA;
  const fitH = inH * sA;
  const padX = (Wk - fitW) / 2;
  const padY = (Wk - fitH) / 2;
  const ix = clamp((ax - padX) / sA, 0, inW);
  const iy = clamp((ay - padY) / sA, 0, inH);
  const sC = Math.max(outW / inW, outH / inH);
  const sw = inW * sC;
  const sh = inH * sC;
  const cox = (sw - outW) / 2;
  const coy = (sh - outH) / 2;
  return {
    ox: clampInt(ix * sC - cox, 0, outW - 1),
    oy: clampInt(iy * sC - coy, 0, outH - 1)
  };
}

function map1kVerticalSpanToOutHeight(y0a, y1a, inW, inH, outW, outH) {
  const xa = GEMINI_ANALYSIS_PX / 2;
  const p0 = mapAnalysisPointToOut(xa, clamp(y0a, 0, GEMINI_ANALYSIS_PX), inW, inH, outW, outH);
  const p1 = mapAnalysisPointToOut(xa, clamp(y1a, 0, GEMINI_ANALYSIS_PX), inW, inH, outW, outH);
  return Math.max(0, Math.round(Math.abs(p1.oy - p0.oy)));
}

function clampUsernameBlurBox1k(b) {
  const x = clampInt(b?.x, 0, GEMINI_ANALYSIS_PX - 1);
  const y = clampInt(b?.y, 0, GEMINI_ANALYSIS_PX - 1);
  let w = clampInt(b?.w, 0, GEMINI_ANALYSIS_PX);
  let h = clampInt(b?.h, 0, GEMINI_ANALYSIS_PX);
  w = Math.min(w, GEMINI_ANALYSIS_PX - x);
  h = Math.min(h, GEMINI_ANALYSIS_PX - y);
  if (w < 6 || h < 6) return null;
  return { x, y, w, h };
}

function normalizeUsernameBlurBoxes1k(raw) {
  const arr = Array.isArray(raw?.username_blur_boxes_1k)
    ? raw.username_blur_boxes_1k
    : Array.isArray(raw?.usernameBlurBoxes1k)
      ? raw.usernameBlurBoxes1k
      : [];
  const out = [];
  for (const b of arr) {
    const c = clampUsernameBlurBox1k(b);
    if (c) out.push(c);
    if (out.length >= 10) break;
  }
  return out;
}

/** 1000×1000 letterbox kutusu → ilk scale+crop sonrası outW×outH piksel dikdörtgen */
function mapUsernameBlurBox1kToOutPx(box1k, inW, inH, outW, outH) {
  const corners = [
    mapAnalysisPointToOut(box1k.x, box1k.y, inW, inH, outW, outH),
    mapAnalysisPointToOut(box1k.x + box1k.w, box1k.y, inW, inH, outW, outH),
    mapAnalysisPointToOut(box1k.x, box1k.y + box1k.h, inW, inH, outW, outH),
    mapAnalysisPointToOut(box1k.x + box1k.w, box1k.y + box1k.h, inW, inH, outW, outH)
  ];
  let minOx = Infinity;
  let minOy = Infinity;
  let maxOx = -Infinity;
  let maxOy = -Infinity;
  for (const c of corners) {
    minOx = Math.min(minOx, c.ox);
    minOy = Math.min(minOy, c.oy);
    maxOx = Math.max(maxOx, c.ox);
    maxOy = Math.max(maxOy, c.oy);
  }
  const x = clampInt(Math.floor(minOx), 0, outW - 2);
  const y = clampInt(Math.floor(minOy), 0, outH - 2);
  let w = clampInt(Math.ceil(maxOx - minOx), 4, outW);
  let h = clampInt(Math.ceil(maxOy - minOy), 4, outH);
  w = Math.min(w, outW - x);
  h = Math.min(h, outH - y);
  if (w < 8 || h < 8) return null;
  return { x, y, w, h };
}

function mapUsernameBlurBoxes1kToOutPx(boxes1k, inW, inH, outW, outH) {
  if (!inW || !inH || !boxes1k || !boxes1k.length) return [];
  const out = [];
  for (const b of boxes1k) {
    const m = mapUsernameBlurBox1kToOutPx(b, inW, inH, outW, outH);
    if (m) out.push(m);
  }
  return out.slice(0, 10);
}

async function ytDlpGetDurationSec(url) {
  // duration in seconds if available, else null
  try {
    const { stderr } = await run(YTDLP_BIN, [
      '--no-playlist',
      '--print',
      '%(duration)s',
      url
    ], { timeoutMs: 45_000 });
    // run() returns stderr only; duration is printed to stdout, so we can't read it here.
    // Fallback: use spawn to capture stdout for this one call.
  } catch {}

  return await new Promise((resolve) => {
    try {
      const child = spawn(YTDLP_BIN, ['--no-playlist', ...ytdlpCookieCliArgs(), '--print', '%(duration)s', url], { stdio: ['ignore', 'pipe', 'ignore'] });
      let out = '';
      const t = setTimeout(() => {
        try {
          if (process.platform === 'win32' && child.pid) {
            try { spawn('taskkill', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore' }); } catch {}
          }
          child.kill();
        } catch {}
        resolve(null);
      }, 45_000);
      child.stdout.on('data', (d) => { out += d.toString(); });
      child.on('close', () => {
        clearTimeout(t);
        const v = Number(String(out || '').trim());
        if (!Number.isFinite(v) || v <= 0) return resolve(null);
        resolve(v);
      });
      child.on('error', () => { clearTimeout(t); resolve(null); });
    } catch {
      resolve(null);
    }
  });
}

async function probeDurationSec(filePath) {
  // Requires ffprobe available with ffmpeg install
  const args = [
    '-v', 'error',
    '-show_entries', 'format=duration',
    '-of', 'default=noprint_wrappers=1:nokey=1',
    filePath
  ];
  const child = spawn('ffprobe', args, { stdio: ['ignore', 'pipe', 'pipe'] });
  let out = '';
  let err = '';
  return await new Promise((resolve, reject) => {
    child.stdout.on('data', (d) => { out += d.toString(); });
    child.stderr.on('data', (d) => { err += d.toString(); });
    child.on('error', reject);
    child.on('close', (code) => {
      if (code !== 0) return reject(new Error(err || `ffprobe exit ${code}`));
      const v = Number(String(out).trim());
      if (!Number.isFinite(v) || v <= 0) return reject(new Error('Süre okunamadı'));
      resolve(v);
    });
  });
}

async function probeVideoDurationSec(filePath) {
  // Prefer stream duration to avoid "hours-long" bad container timestamps.
  const args = [
    '-v', 'error',
    '-select_streams', 'v:0',
    '-show_entries', 'stream=duration',
    '-of', 'default=noprint_wrappers=1:nokey=1',
    filePath
  ];
  const child = spawn('ffprobe', args, { stdio: ['ignore', 'pipe', 'pipe'] });
  let out = '';
  let err = '';
  return await new Promise((resolve, reject) => {
    child.stdout.on('data', (d) => { out += d.toString(); });
    child.stderr.on('data', (d) => { err += d.toString(); });
    child.on('error', reject);
    child.on('close', (code) => {
      if (code !== 0) return reject(new Error(err || `ffprobe exit ${code}`));
      const v = Number(String(out).trim());
      if (!Number.isFinite(v) || v <= 0) return reject(new Error('Video süre okunamadı'));
      resolve(v);
    });
  });
}

async function probeHasAudio(filePath) {
  const args = [
    '-v', 'error',
    '-select_streams', 'a:0',
    '-show_entries', 'stream=index',
    '-of', 'csv=p=0',
    filePath
  ];
  const child = spawn('ffprobe', args, { stdio: ['ignore', 'pipe', 'pipe'] });
  let out = '';
  return await new Promise((resolve) => {
    child.stdout.on('data', (d) => { out += d.toString(); });
    child.on('close', (code) => {
      if (code !== 0) return resolve(false);
      resolve(String(out || '').trim().length > 0);
    });
    child.on('error', () => resolve(false));
  });
}

async function probeHasVideo(filePath) {
  const args = [
    '-v', 'error',
    '-select_streams', 'v:0',
    '-show_entries', 'stream=index',
    '-of', 'csv=p=0',
    filePath
  ];
  const child = spawn('ffprobe', args, { stdio: ['ignore', 'pipe', 'pipe'] });
  let out = '';
  return await new Promise((resolve) => {
    child.stdout.on('data', (d) => { out += d.toString(); });
    child.on('close', (code) => {
      if (code !== 0) return resolve(false);
      resolve(String(out || '').trim().length > 0);
    });
    child.on('error', () => resolve(false));
  });
}

async function runYtDlpToResponse(res, url) {
  // Requires: yt-dlp installed on user's machine (in PATH)
  // This avoids server-side bot blocks by running from the user's own network/session.
  fs.mkdirSync(DOWNLOAD_DIR, { recursive: true });
  const outTpl = path.join(DOWNLOAD_DIR, '%(title).120s [%(id)s].%(ext)s');

  // Yerel: dosyayı direkt hedef klasöre indir. Tarayıcı indirme klasörüne bağlı kalmayız.
  const args = [
    '--no-playlist',
    '--newline',
    '--no-part',
    '--no-mtime',
    ...YTDLP_NET_ARGS,
    ...YTDLP_PLAYER_ARGS,
    ...ytdlpCookieCliArgs(),
    // MP4 + AAC ses: Windows/MPC/telefonlarda "Opus desteklenmiyor" hatasını önler.
    '--merge-output-format',
    'mp4',
    '-f',
    // Öncelik: mp4 video + m4a (aac) ses; yoksa tek parça mp4; en sonda best.
    // 1080p hedefi: Shorts'ta genişlik genelde 1080 (yükseklik 1920), yatayda yükseklik 1080 (genişlik 1920).
    // Önce 1080 wide/1080 tall mp4+ m4a dene; yoksa "1080'e kadar" mp4; yoksa genel mp4.
    YTDLP_FAST_FORMAT,
    '-o',
    outTpl,
    url
  ];

  const child = spawn(YTDLP_BIN, args, { stdio: ['ignore', 'ignore', 'pipe'] });
  let stderr = '';

  child.stderr.on('data', (d) => {
    stderr += d.toString();
    if (stderr.length > 120_000) stderr = stderr.slice(-120_000);
  });

  child.on('error', (e) => {
    res.status(500).json({ error: 'yt-dlp çalıştırılamadı: ' + e.message });
  });

  child.on('close', (code) => {
    try {
      if (code !== 0) {
        const s = String(stderr || '');
        const hint = /did not get any data blocks|http error 416/i.test(s)
          ? '\nİpucu: Kaynak veri aralığı/CDN hatası verdi. Sistem fallback denemesi için /crush yolunda daha dayanıklı akış kullanır.'
          : '';
        return res.status(500).json({ error: (s || `yt-dlp exit ${code}`) + hint });
      }
      const newest = pickNewestFile(DOWNLOAD_DIR);
      if (!newest) return res.status(500).json({ error: 'Dosya bulunamadı (0 byte)' });
      return res.json({ ok: true, savedTo: DOWNLOAD_DIR, file: path.basename(newest) });
    } catch (e) {
      res.status(500).json({ error: (e && e.message) ? e.message : String(e) });
    }
  });
}

app.get('/health', (req, res) => res.json({ ok: true }));

app.get('/publish/queue', (req, res) => {
  res.json(publishQueue.snapshot());
});

app.get('/publish/facebook/check', async (req, res) => {
  try {
    const report = await publishQueue.diagnoseFacebookAccounts({ downloadDir: DOWNLOAD_DIR });
    res.json(report);
  } catch (e) {
    res.status(500).json({ ok: false, error: (e && e.message) ? e.message : String(e) });
  }
});

app.get('/api/social-accounts', (req, res) => {
  try {
    res.json(socialAccounts.listAccounts());
  } catch (e) {
    res.status(500).json({ ok: false, error: (e && e.message) ? e.message : String(e) });
  }
});

app.post('/api/social-accounts/channel', (req, res) => {
  try {
    const result = socialAccounts.addChannel(req.body || {});
    res.json(result);
  } catch (e) {
    res.status(400).json({ ok: false, error: (e && e.message) ? e.message : String(e) });
  }
});

app.put('/api/social-accounts/:key', (req, res) => {
  try {
    const result = socialAccounts.saveChannel(req.params.key, req.body || {});
    res.json(result);
  } catch (e) {
    res.status(400).json({ ok: false, error: (e && e.message) ? e.message : String(e) });
  }
});

app.delete('/api/social-accounts/:key', (req, res) => {
  try {
    const result = socialAccounts.deleteChannel(req.params.key);
    res.json(result);
  } catch (e) {
    res.status(400).json({ ok: false, error: (e && e.message) ? e.message : String(e) });
  }
});

app.post('/api/social-accounts/test-facebook', async (req, res) => {
  try {
    const result = await socialAccounts.testFacebookConnection(req.body || {});
    res.json(result);
  } catch (e) {
    res.status(500).json({ ok: false, error: (e && e.message) ? e.message : String(e) });
  }
});

const ytOAuthStates = new Map();
const YT_OAUTH_STATE_TTL_MS = 15 * 60 * 1000;

function pruneYtOAuthStates() {
  const now = Date.now();
  for (const [st, info] of ytOAuthStates.entries()) {
    if (!info || (now - info.createdAt) > YT_OAUTH_STATE_TTL_MS) {
      ytOAuthStates.delete(st);
    }
  }
}

function escapeHtmlBasic(str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderYouTubeOAuthPopupHtml(payload) {
  const ok = Boolean(payload && payload.ok);
  const title = ok ? 'YouTube Bağlandı' : 'YouTube Bağlanamadı';
  const heading = ok
    ? `✓ ${payload.channelTitle || payload.key || 'YouTube'} bağlandı`
    : 'YouTube OAuth tamamlanamadı';
  const detail = ok
    ? 'Yeni refresh token kaydedildi ve sunucu yeniden başlatılmadan anında aktif edildi. Bu pencere kapanacak…'
    : String((payload && payload.error) || 'Bilinmeyen hata');
  const safeJson = JSON.stringify({
    type: 'va-youtube-oauth-done',
    ok,
    key: String((payload && payload.key) || ''),
    channelId: String((payload && payload.channelId) || ''),
    channelTitle: String((payload && payload.channelTitle) || ''),
    error: ok ? '' : String((payload && payload.error) || '')
  }).replace(/</g, '\\u003c');

  return `<!doctype html>
<html lang="tr">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtmlBasic(title)}</title>
  <style>
    body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#0e1118;color:#f1f5f9;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;padding:24px;box-sizing:border-box}
    .box{max-width:460px;width:100%;background:#171c28;border:1px solid ${ok ? '#22c55e66' : '#ef444466'};border-radius:16px;padding:24px;box-shadow:0 20px 50px rgba(0,0,0,.45)}
    h1{margin:0 0 10px;font-size:19px;color:${ok ? '#4ade80' : '#f87171'}}
    p{margin:0 0 18px;font-size:14px;line-height:1.5;color:#cbd5e1;word-break:break-word}
    button{background:#2563eb;color:#fff;border:0;border-radius:10px;padding:10px 16px;font-size:13px;font-weight:600;cursor:pointer}
  </style>
</head>
<body>
  <div class="box">
    <h1>${escapeHtmlBasic(heading)}</h1>
    <p>${escapeHtmlBasic(detail)}</p>
    <button type="button" onclick="window.close()">Pencereyi Kapat</button>
  </div>
  <script>
    (function(){
      var msg = ${safeJson};
      try { if (window.opener && !window.opener.closed) window.opener.postMessage(msg, '*'); } catch (e) {}
      if (msg.ok) { setTimeout(function(){ try { window.close(); } catch (e) {} }, 1400); }
    })();
  </script>
</body>
</html>`;
}

app.put('/api/social-accounts/youtube/oauth-app', (req, res) => {
  try {
    const result = socialAccounts.saveYouTubeOAuthApp(req.body || {});
    res.json(result);
  } catch (e) {
    res.status(400).json({ ok: false, error: (e && e.message) ? e.message : String(e) });
  }
});

app.get('/api/social-accounts/youtube/auth-url', (req, res) => {
  try {
    pruneYtOAuthStates();
    const key = String(req.query.key || '').trim();
    const state = crypto.randomBytes(24).toString('hex');
    const defaultRedirect = `http://localhost:${PORT}/api/social-accounts/youtube/callback`;
    const redirectUri = String(process.env.YOUTUBE_REDIRECT_URI || defaultRedirect).trim();
    const result = socialAccounts.buildYouTubeAuthUrl({ key, redirectUri, state });
    ytOAuthStates.set(state, { key: result.key, redirectUri: result.redirectUri, createdAt: Date.now() });
    res.json({
      ok: true,
      key: result.key,
      channelName: result.channelName,
      url: result.url,
      redirectUri: result.redirectUri
    });
  } catch (e) {
    res.status(400).json({ ok: false, error: (e && e.message) ? e.message : String(e) });
  }
});

app.get('/api/social-accounts/youtube/callback', async (req, res) => {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  try {
    pruneYtOAuthStates();
    const state = String(req.query.state || '').trim();
    const entry = state ? ytOAuthStates.get(state) : null;
    if (state) ytOAuthStates.delete(state);
    if (!entry) {
      return res.status(400).send(renderYouTubeOAuthPopupHtml({
        ok: false,
        error: 'OAuth oturumu geçersiz veya süresi doldu. Stüdyodan "YouTube Yeniden Bağla (OAuth)" butonuna tekrar tıkla.'
      }));
    }
    const oauthErr = String(req.query.error || '').trim();
    if (oauthErr) {
      const desc = String(req.query.error_description || '').trim();
      return res.status(400).send(renderYouTubeOAuthPopupHtml({
        ok: false,
        key: entry.key,
        error: desc ? `${oauthErr}: ${desc}` : `Google yetkilendirmesi iptal edildi (${oauthErr}).`
      }));
    }
    const code = String(req.query.code || '').trim();
    if (!code) {
      return res.status(400).send(renderYouTubeOAuthPopupHtml({
        ok: false,
        key: entry.key,
        error: 'Google yetkilendirme kodu dönmedi.'
      }));
    }
    const saved = await socialAccounts.exchangeYouTubeAuthCode({
      key: entry.key,
      code,
      redirectUri: entry.redirectUri
    });
    return res.status(200).send(renderYouTubeOAuthPopupHtml({
      ok: true,
      key: saved.key,
      channelId: saved.channelId,
      channelTitle: saved.channelTitle
    }));
  } catch (e) {
    return res.status(500).send(renderYouTubeOAuthPopupHtml({
      ok: false,
      error: (e && e.message) ? e.message : String(e)
    }));
  }
});

app.post('/api/social-accounts/test-youtube', async (req, res) => {
  try {
    const result = await socialAccounts.testYouTubeConnection(req.body || {});
    res.json(result);
  } catch (e) {
    res.status(500).json({ ok: false, error: (e && e.message) ? e.message : String(e) });
  }
});

app.post('/api/social-accounts/:key/analytics', async (req, res) => {
  try {
    const body = req.body || {};
    const result = await socialAnalytics.getChannelPlatformAnalytics({
      key: req.params.key,
      platform: body.platform,
      limit: Number(body.limit) || 5,
      forceRefresh: Boolean(body.forceRefresh),
      credentials: body.credentials || {}
    });
    if (!result || !result.ok) {
      return res.status(400).json(result || { ok: false, error: 'Analiz verisi alınamadı.' });
    }
    return res.json(result);
  } catch (e) {
    return res.status(500).json({ ok: false, error: (e && e.message) ? e.message : String(e) });
  }
});

app.get('/api/world3d/catalog', (req, res) => {
  try {
    const cat = world3dCatalog.getCatalog();
    return res.json({
      ok: true,
      version: cat.version,
      style: cat.style,
      worlds: cat.worlds,
      props: cat.props,
      cameraMoves: cat.cameraMoves,
      portalTransitions: cat.portalTransitions,
      savedBlueprints: world3dCatalog.listSavedBlueprints(),
      glbModels: world3dCatalog.listGlbModels(),
      glbAssets: require('./world3d-glb-registry').listGlbAssets(),
      mascots: world3dDirector.ACCOUNT_MASCOT_LIST,
      modelsFolder: world3dCatalog.MODELS_DIR
    });
  } catch (e) {
    return res.status(500).json({ ok: false, error: (e && e.message) ? e.message : String(e) });
  }
});

app.post('/api/world3d/blueprints/generate', async (req, res) => {
  try {
    const body = req.body || {};
    const prompt = String(body.prompt || '').trim();
    if (!prompt) return res.status(400).json({ ok: false, error: '3D obje tarifi yazmalısın.' });
    const geminiKey = resolveGeminiKey(body.gemini_api_key || body.api_key || '');
    const geminiKeys = Array.isArray(body.gemini_api_keys) ? body.gemini_api_keys : [];
    const created = await world3dDirector.generateSingleCustomBlueprint({
      prompt,
      name: String(body.name || '').trim(),
      apiKey: geminiKey,
      apiKeys: geminiKeys
    });
    return res.json(created);
  } catch (e) {
    return res.status(500).json({ ok: false, error: (e && e.message) ? e.message : String(e) });
  }
});

app.delete('/api/world3d/blueprints/:id', (req, res) => {
  try {
    const deleted = world3dCatalog.deleteCustomBlueprint(req.params.id);
    if (!deleted) return res.status(404).json({ ok: false, error: 'Blueprint bulunamadı.' });
    return res.json({ ok: true, id: req.params.id });
  } catch (e) {
    return res.status(500).json({ ok: false, error: (e && e.message) ? e.message : String(e) });
  }
});

app.get('/mix-file', (req, res) => {
  const name = path.basename(String(req.query.name || ''));
  if (!name || !/\.(mp4|mov|webm|mkv|m4v)$/i.test(name)) {
    return res.status(400).json({ error: 'Video adı gerekli.' });
  }
  const abs = path.join(getMixDir(), name);
  if (!fs.existsSync(abs) || !fs.statSync(abs).isFile()) {
    return res.status(404).json({ error: 'Mix videosu yok.' });
  }
  return res.sendFile(abs);
});

app.get('/download', async (req, res) => {
  const url = req.query.url;
  if (!url) return res.status(400).json({ error: 'url gerekli' });
  await runYtDlpToResponse(res, url);
});

// Telif Ezici (PC): indir -> 9:16 + zoom + renk + 1.10x + seken watermark
const __crushInProgress = new Map(); // key: `${brand}::${url}` -> startedAt ms
app.get('/mix-files', (req, res) => {
  const dir = getMixDir();
  let names = [];
  try { names = fs.readdirSync(dir); } catch { names = []; }
  const files = names
    .filter((n) => /\.(mp4|mov|webm|mkv|m4v)$/i.test(n))
    .map((n) => {
      const abs = path.join(dir, n);
      let mtime = 0;
      try { mtime = fs.statSync(abs).mtimeMs; } catch {}
      return { file: n, absPath: abs, mtime };
    })
    .sort((a, b) => b.mtime - a.mtime);
  return res.json({ ok: true, dir, files });
});

app.post(
  '/mix-import',
  express.raw({ type: () => true, limit: '800mb' }),
  (req, res) => {
    const buf = req.body;
    if (!Buffer.isBuffer(buf) || buf.length < 1000) {
      return res.status(400).json({ error: 'Video dosyası gerekli.' });
    }
    const dir = getMixDir();
    const orig = decodeURIComponent(String(req.headers['x-original-name'] || 'video.mp4'));
    const ext = (path.extname(orig) || '.mp4').toLowerCase();
    const safeExt = ['.mp4', '.mov', '.webm', '.mkv', '.m4v'].includes(ext) ? ext : '.mp4';
    const outFile = path.join(dir, `import_${Date.now()}${safeExt}`);
    fs.writeFileSync(outFile, buf);
    return res.json({ ok: true, savedTo: dir, file: path.basename(outFile), absPath: outFile });
  }
);

app.post(
  '/mix-source',
  express.raw({ type: () => true, limit: '800mb' }),
  (req, res) => {
    const buf = req.body;
    if (!Buffer.isBuffer(buf) || buf.length < 1000) {
      return res.status(400).json({ error: 'Video dosyası gerekli.' });
    }
    const dir = path.join(path.dirname(getMixDir()), 'kaynak');
    fs.mkdirSync(dir, { recursive: true });
    const orig = decodeURIComponent(String(req.headers['x-original-name'] || 'video.mp4'));
    const ext = (path.extname(orig) || '.mp4').toLowerCase();
    const safeExt = ['.mp4', '.mov', '.webm', '.mkv', '.m4v'].includes(ext) ? ext : '.mp4';
    const outFile = path.join(dir, `src_${Date.now()}${safeExt}`);
    fs.writeFileSync(outFile, buf);
    return res.json({ ok: true, savedTo: dir, file: path.basename(outFile), absPath: outFile });
  }
);

app.post('/crush-compilation', async (req, res) => {
  const sources = compilationMixer.parseCompilationSources(req.body?.sources);
  const sourceKeyOf = (s) => s.localPath
    ? ('file:' + path.resolve(s.localPath).toLowerCase())
    : ('url:' + String(s.url || '').toLowerCase());
  const distinct = [...new Set(sources.map(sourceKeyOf))];
  if (distinct.length < 2) {
    return res.status(400).json({ error: 'Video A ve Video B ayrı kaynak olmalı. Her birinden en az bir parça seç.' });
  }
  const clipCount = sources.reduce((n, s) => n + s.parts.length, 0);
  if (clipCount < 2) {
    return res.status(400).json({ error: 'En az 2 parça seç.' });
  }
  const shuffle = req.body?.shuffle === true || req.body?.shuffle === '1' || req.body?.shuffle === 'true';
  const needsDownload = sources.some((s) => s.url && !s.localPath);

  const crushKey = `compilation::${distinct.join('|')}`;
  const now = Date.now();
  const prev = __crushInProgress.get(crushKey);
  if (prev && (now - prev) < 15 * 60 * 1000) {
    return res.status(409).json({ error: 'Bu derleme zaten işleniyor.' });
  }
  __crushInProgress.set(crushKey, now);
  let released = false;
  const release = () => {
    if (released) return;
    released = true;
    try { __crushInProgress.delete(crushKey); } catch {}
  };
  res.on('close', release);
  res.on('finish', release);

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'va-comp-'));
  try {
    const hasYtDlp = needsDownload ? await existsOnPath('yt-dlp') : true;
    const hasFfmpeg = await existsOnPath('ffmpeg');
    const hasFfprobe = await existsOnPath('ffprobe');
    if (needsDownload && !hasYtDlp) return res.status(500).json({ error: 'yt-dlp bulunamadı.' });
    if (!hasFfmpeg || !hasFfprobe) return res.status(500).json({ error: 'ffmpeg/ffprobe bulunamadı.' });

    const fileByUrl = new Map();
    const fileForSource = [];
    const videoExts = new Set(['.mp4', '.mov', '.webm', '.mkv', '.m4v']);
    for (let i = 0; i < sources.length; i++) {
      const src = sources[i];
      if (src.localPath) {
        const abs = path.resolve(src.localPath);
        if (!fs.existsSync(abs) || !fs.statSync(abs).isFile()) {
          return res.status(400).json({ error: 'Yerel video bulunamadı.' });
        }
        if (!videoExts.has(path.extname(abs).toLowerCase())) {
          return res.status(400).json({ error: 'Video dosyası seç (.mp4, .mov, .webm, .mkv).' });
        }
        fileForSource[i] = abs;
        continue;
      }
      if (fileByUrl.has(src.url)) {
        fileForSource[i] = fileByUrl.get(src.url);
        continue;
      }
      const dur = await ytDlpGetDurationSec(src.url);
      if (dur && dur > 180) {
        return res.status(400).json({ error: `Kaynak çok uzun (${Math.round(dur)}s). Derleme için 3 dakikanın altını kullan.` });
      }
      const sub = path.join(tmpDir, `src_${i}`);
      fs.mkdirSync(sub, { recursive: true });
      const tpl = path.join(sub, 'in.%(ext)s');
      const dlArgs = [
        '--no-playlist', '--no-part', '--no-mtime',
        ...YTDLP_NET_ARGS,
        ...YTDLP_PLAYER_ARGS,
        '--merge-output-format', 'mp4',
        '-f', YTDLP_FAST_FORMAT,
        '-o', tpl,
        ...ytdlpCookieCliArgs(),
        src.url
      ];
      await run(YTDLP_BIN, dlArgs, { timeoutMs: 4 * 60 * 1000 });
      const file = pickNewestFile(sub);
      if (!file) return res.status(500).json({ error: 'Bir kaynak indirilemedi.' });
      fileByUrl.set(src.url, file);
      fileForSource[i] = file;
    }

    const clips = [];
    sources.forEach((s, si) => {
      const file = fileForSource[si];
      s.parts.forEach((p) => {
        clips.push({
          file,
          start: p.start,
          end: p.end,
          label: `${s.localPath ? 'Dosya' : 'Link'} ${si + 1} ${p.start}-${p.end}`
        });
      });
    });

    const mixed = path.join(tmpDir, 'mixed.mp4');
    const mixInfo = await compilationMixer.mixCompilation({
      ffmpegPath: 'ffmpeg',
      ffprobePath: 'ffprobe',
      clips,
      shuffle,
      outFile: mixed,
      projectRoot: __dirname
    });

    const mixDir = getMixDir();
    const captionName = captionAsFileStem(req.body?.caption_text ?? req.body?.manual_caption ?? '');
    const base = captionName
      ? (safeName(captionName).replace(/[. ]+$/g, '') || `compilation_${Date.now()}`)
      : `compilation_${Date.now()}`;
    let outFile = path.join(mixDir, base.endsWith('.mp4') ? base : (base + '.mp4'));
    if (fs.existsSync(outFile)) {
      const stem = base.replace(/\.mp4$/i, '');
      outFile = path.join(mixDir, safeName(stem).slice(0, 160) + `_${Date.now()}.mp4`);
    }
    fs.copyFileSync(mixed, outFile);
    try {
      fs.writeFileSync(
        outFile + '.memes.json',
        JSON.stringify({ memeWindows: Array.isArray(mixInfo.memeWindows) ? mixInfo.memeWindows : [] }),
        'utf8'
      );
    } catch {}
    return res.json({
      ok: true,
      savedTo: mixDir,
      file: path.basename(outFile),
      absPath: outFile,
      mix: mixInfo
    });
  } catch (e) {
    const code = e && e.statusCode ? e.statusCode : 500;
    return res.status(code).json({ error: (e && e.message) ? e.message : String(e) });
  } finally {
    try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch {}
    release();
  }
});

let __voiceHookJobs = 0;

function voiceHookSourceAllowed(abs) {
  const file = path.resolve(String(abs || ''));
  const root = path.resolve(DOWNLOAD_DIR);
  const rel = path.relative(root, file);
  return !!rel && !rel.startsWith('..') && !path.isAbsolute(rel);
}

app.post('/voice-hook', async (req, res) => {
  if (__voiceHookJobs >= 2) {
    return res.status(429).json({ error: 'İki kesit zaten izleniyor. Biraz bekle.' });
  }
  const start = Number(req.body?.start);
  const end = Number(req.body?.end);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
    return res.status(400).json({ error: 'Başlangıç ve bitiş gerekli.' });
  }
  const len = end - start;
  if (len < 0.4 || len > 30) {
    return res.status(400).json({ error: 'Kesit 0.4 ile 30 saniye arasında olmalı.' });
  }
  const key = String(req.body?.gemini_api_key || req.body?.geminiApiKey || process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').trim();
  if (!key) {
    return res.status(401).json({ error: 'Gemini API anahtarı yok. Araçlar sayfasındaki Gemini kutusuna kaydet.' });
  }
  const avoid = Array.isArray(req.body?.avoid)
    ? req.body.avoid.map((line) => String(line || '').trim()).filter(Boolean).slice(0, 16)
    : [];
  const localPath = String(req.body?.local_path || req.body?.localPath || '').trim();
  const url = localPath ? '' : String(req.body?.url || '').trim();
  if (!localPath && !url) return res.status(400).json({ error: 'Video gerekli.' });

  __voiceHookJobs += 1;
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'va-hookclip-'));
  try {
    let src = '';
    if (localPath) {
      src = path.resolve(localPath);
      if (!voiceHookSourceAllowed(src) || !fs.existsSync(src) || !fs.statSync(src).isFile()) {
        return res.status(400).json({ error: 'Video dosyası bulunamadı.' });
      }
      const ext = path.extname(src).toLowerCase();
      if (!['.mp4', '.mov', '.webm', '.mkv', '.m4v'].includes(ext)) {
        return res.status(400).json({ error: 'Video dosyası seç (.mp4, .mov, .webm, .mkv).' });
      }
    } else {
      const dur = await ytDlpGetDurationSec(url);
      if (dur && dur > 180) {
        return res.status(400).json({ error: `Kaynak çok uzun (${Math.round(dur)}s). Derleme için 3 dakikanın altını kullan.` });
      }
      const sub = path.join(tmpDir, 'src');
      src = await downloadYoutubeToDir(url, sub, 4 * 60 * 1000);
      if (!src) return res.status(500).json({ error: 'Kaynak indirilemedi.' });
    }

    const clip = path.join(tmpDir, 'clip.mp4');
    await voiceInjector.extractAnalysisClip('ffmpeg', src, start, end, clip);
    let hook = '';
    let source = 'gemini';
    let reason = '';
    try {
      hook = await voiceInjector.geminiHookFromClip(clip, key, avoid);
    } catch (err) {
      if (err && err.statusCode === 401) {
        return res.status(401).json({ error: err.message || 'Gemini API anahtarı yok.' });
      }
      reason = (err && err.message) ? err.message : 'Gemini kesiti izleyemedi.';
      hook = '';
    }
    if (!hook) {
      hook = voiceInjector.pickPoolHook('', new Set(avoid));
      source = 'pool';
      console.warn('[voice-hook] ' + reason);
    }
    return res.json({ ok: true, hook, source, reason });
  } catch (e) {
    const code = e && e.statusCode ? e.statusCode : 500;
    return res.status(code).json({ error: (e && e.message) ? e.message : String(e) });
  } finally {
    __voiceHookJobs = Math.max(0, __voiceHookJobs - 1);
    try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch {}
  }
});

app.post('/voice-compilation', async (req, res) => {
  const sources = compilationMixer.parseCompilationSources(req.body?.sources);
  const sourceKeyOf = (s) => s.localPath
    ? ('file:' + path.resolve(s.localPath).toLowerCase())
    : ('url:' + String(s.url || '').toLowerCase());
  const distinct = [...new Set(sources.map(sourceKeyOf))];
  if (distinct.length < 2) {
    return res.status(400).json({ error: 'Video A ve Video B ayrı kaynak olmalı. Her birinden en az bir parça seç.' });
  }
  const clipCount = sources.reduce((n, s) => n + s.parts.length, 0);
  if (clipCount < 2) {
    return res.status(400).json({ error: 'En az 2 parça seç.' });
  }
  const shuffle = req.body?.shuffle === true || req.body?.shuffle === '1' || req.body?.shuffle === 'true';
  const hooks = Array.isArray(req.body?.hooks) ? req.body.hooks : [];
  const needsDownload = sources.some((s) => s.url && !s.localPath);

  const crushKey = `voice::${distinct.join('|')}`;
  const now = Date.now();
  const prev = __crushInProgress.get(crushKey);
  if (prev && (now - prev) < 15 * 60 * 1000) {
    return res.status(409).json({ error: 'Bu voice derleme zaten işleniyor.' });
  }
  __crushInProgress.set(crushKey, now);
  let released = false;
  const release = () => {
    if (released) return;
    released = true;
    try { __crushInProgress.delete(crushKey); } catch {}
  };
  res.on('close', release);
  res.on('finish', release);

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'va-voice-src-'));
  try {
    const hasYtDlp = needsDownload ? await existsOnPath('yt-dlp') : true;
    const hasFfmpeg = await existsOnPath('ffmpeg');
    const hasFfprobe = await existsOnPath('ffprobe');
    if (needsDownload && !hasYtDlp) return res.status(500).json({ error: 'yt-dlp bulunamadı.' });
    if (!hasFfmpeg || !hasFfprobe) return res.status(500).json({ error: 'ffmpeg/ffprobe bulunamadı.' });

    const fileByUrl = new Map();
    const fileForSource = [];
    const videoExts = new Set(['.mp4', '.mov', '.webm', '.mkv', '.m4v']);
    for (let i = 0; i < sources.length; i++) {
      const src = sources[i];
      if (src.localPath) {
        const abs = path.resolve(src.localPath);
        if (!fs.existsSync(abs) || !fs.statSync(abs).isFile()) {
          return res.status(400).json({ error: 'Yerel video bulunamadı.' });
        }
        if (!videoExts.has(path.extname(abs).toLowerCase())) {
          return res.status(400).json({ error: 'Video dosyası seç (.mp4, .mov, .webm, .mkv).' });
        }
        fileForSource[i] = abs;
        continue;
      }
      if (fileByUrl.has(src.url)) {
        fileForSource[i] = fileByUrl.get(src.url);
        continue;
      }
      const dur = await ytDlpGetDurationSec(src.url);
      if (dur && dur > 180) {
        return res.status(400).json({ error: `Kaynak çok uzun (${Math.round(dur)}s). Derleme için 3 dakikanın altını kullan.` });
      }
      const sub = path.join(tmpDir, `src_${i}`);
      const file = await downloadYoutubeToDir(src.url, sub, 4 * 60 * 1000);
      if (!file) return res.status(500).json({ error: 'Bir kaynak indirilemedi.' });
      fileByUrl.set(src.url, file);
      fileForSource[i] = file;
    }

    const clips = [];
    const rawSources = Array.isArray(req.body?.sources) ? req.body.sources : [];
    for (let si = 0; si < sources.length; si++) {
      const s = sources[si];
      const file = fileForSource[si];
      let title = String((rawSources[si] && rawSources[si].title) || '').trim();
      if (!title && s.url) title = await ytDlpGetTitle(s.url);
      if (!title) title = path.basename(file, path.extname(file));
      s.parts.forEach((p) => {
        clips.push({
          file,
          start: p.start,
          end: p.end,
          title,
          label: title
        });
      });
    }

    const mixed = path.join(tmpDir, 'voiced.mp4');
    const mixInfo = await voiceInjector.mixVoiceCompilation({
      ffmpegPath: 'ffmpeg',
      ffprobePath: 'ffprobe',
      clips,
      hooks,
      shuffle,
      geminiKey: String(req.body?.gemini_api_key || req.body?.geminiApiKey || '').trim(),
      geminiKeys: Array.isArray(req.body?.gemini_api_keys) ? req.body.gemini_api_keys : [],
      elevenKey: String(req.body?.elevenlabs_api_key || req.body?.elevenlabsApiKey || '').trim(),
      outFile: mixed
    });

    const voiceDir = getVoiceDir();
    const captionName = captionAsFileStem(req.body?.caption_text ?? req.body?.manual_caption ?? '');
    const base = captionName
      ? (safeName(captionName).replace(/[. ]+$/g, '') || `voice_${Date.now()}`)
      : `voice_${Date.now()}`;
    let outFile = path.join(voiceDir, base.endsWith('.mp4') ? base : (base + '.mp4'));
    if (fs.existsSync(outFile)) {
      const stem = base.replace(/\.mp4$/i, '');
      outFile = path.join(voiceDir, safeName(stem).slice(0, 160) + `_${Date.now()}.mp4`);
    }
    fs.copyFileSync(mixed, outFile);
    try {
      fs.writeFileSync(
        outFile + '.memes.json',
        JSON.stringify({
          memeWindows: (mixInfo.voiceWindows || []).map((w) => ({ start: w.start, end: w.end })),
          voice: true
        }),
        'utf8'
      );
    } catch {}
    return res.json({
      ok: true,
      savedTo: voiceDir,
      file: path.basename(outFile),
      absPath: outFile,
      voice: mixInfo
    });
  } catch (e) {
    const code = e && e.statusCode ? e.statusCode : 500;
    return res.status(code).json({ error: (e && e.message) ? e.message : String(e) });
  } finally {
    try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch {}
    release();
  }
});

function readCompilationMemeWindows(localPath) {
  const raw = String(localPath || '').trim();
  if (!raw) return [];
  const side = raw + '.memes.json';
  try {
    if (!fs.existsSync(side)) return [];
    const parsed = JSON.parse(fs.readFileSync(side, 'utf8'));
    const list = Array.isArray(parsed) ? parsed : (parsed && parsed.memeWindows);
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

// Mix concat parçaları farklı renk uzayı taşıyorsa crush grafiği her sınırda yeniden kurulur,
// kareler düşer, çerçeve deliği boş (Alice mavisi) kalır ve süre kısalır. Render öncesi tek akışa çevir.
async function normalizeLocalCrushSource(inFile, outFile) {
  const hasA = await probeHasAudio(inFile);
  const args = [
    '-y', '-i', inFile,
    '-vf', 'fps=30,format=yuv420p',
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '16', '-pix_fmt', 'yuv420p',
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709'
  ];
  if (hasA) {
    args.push('-af', 'aresample=async=1:first_pts=0', '-c:a', 'aac', '-ar', '44100', '-ac', '2');
  } else {
    args.push('-an');
  }
  args.push('-movflags', '+faststart', outFile);
  await run('ffmpeg', args, { timeoutMs: 12 * 60 * 1000 });
  if (!fs.existsSync(outFile) || fs.statSync(outFile).size < 1024) {
    throw new Error('Kaynak video tek parçaya çevrilemedi.');
  }
}

let __docInProgress = false;

app.post('/documentary-topic', async (req, res) => {
  const lang = String(req.body?.lang || 'en').toLowerCase() === 'tr' ? 'tr' : 'en';
  const avoid = String(req.body?.avoid || req.body?.current || '').replace(/\s+/g, ' ').trim();
  const geminiKey = String(req.body?.gemini_api_key || req.body?.geminiApiKey || '').trim();
  let channel = 'epoch';
  try {
    channel = documentaryFactory.resolveDocChannel(req.body?.channel);
  } catch (e) {
    return res.status(e && e.statusCode ? e.statusCode : 400).json({ error: (e && e.message) ? e.message : String(e) });
  }
  try {
    if (channel === 'chaos' && String(req.body?.source || '').toLowerCase() === 'reddit') {
      const story = await documentaryFactory.pullChaosStory({ avoid });
      return res.json({
        ok: true,
        topic: story.title,
        lang,
        channel,
        reddit_id: story.id,
        subreddit: story.subreddit,
        score: story.score
      });
    }
    const topic = await documentaryFactory.suggestDocumentaryTopic({ lang, apiKey: geminiKey, avoid, channel });
    return res.json({ ok: true, topic, lang, channel });
  } catch (e) {
    const code = e && e.statusCode ? e.statusCode : 500;
    return res.status(code).json({ error: (e && e.message) ? e.message : String(e) });
  }
});

app.post('/documentary-voice-preview', async (req, res) => {
  try {
    const elevenKeys = docKeys.resolveElevenKeys(req.body?.elevenlabs_api_key || req.body?.elevenlabsApiKey, req.body?.elevenlabs_api_keys);
    const info = await documentaryFactory.previewDocumentaryVoice({
      narrator: String(req.body?.voice_id || req.body?.voiceId || '').trim(),
      lang: req.body?.lang,
      elevenKey: elevenKeys[0] || '',
      elevenKeys,
      ffmpegPath: 'ffmpeg',
      ffprobePath: 'ffprobe'
    });
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Cache-Control', 'no-store');
    const stream = fs.createReadStream(info.filePath);
    stream.on('error', () => {
      if (!res.headersSent) res.status(500).json({ error: 'Ses örneği okunamadı.' });
    });
    stream.pipe(res);
  } catch (e) {
    const code = e && e.statusCode ? e.statusCode : 500;
    return res.status(code).json({ error: (e && e.message) ? e.message : String(e) });
  }
});

app.get('/api/director-gemini-keys', (req, res) => {
  try {
    return res.json({ ok: true, ...docKeys.publicDirectorGeminiKeys() });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err && err.message ? err.message : 'Direktör anahtarları okunamadı.' });
  }
});

app.post('/api/director-gemini-keys', (req, res) => {
  try {
    const body = req.body || {};
    const action = String(body.action || '').trim().toLowerCase();
    if (action === 'activate') {
      return res.json({ ok: true, ...docKeys.setActiveDirectorGeminiKey(body.id || body.key || '') });
    }
    if (action === 'remove' || action === 'delete') {
      return res.json({ ok: true, ...docKeys.removeDirectorGeminiKey(body.id || body.key || '') });
    }
    const rawKey = body.api_key != null ? body.api_key : (body.key != null ? body.key : (Array.isArray(body.keys) ? body.keys.join('\n') : body.keys));
    return res.json({ ok: true, ...docKeys.saveDirectorGeminiKey(rawKey, body.label) });
  } catch (err) {
    return res.status(err && err.statusCode ? err.statusCode : 400).json({ ok: false, error: err && err.message ? err.message : 'Direktör Gemini anahtarı kaydedilemedi.' });
  }
});

app.get('/api/local-llm', (req, res) => {
  try {
    return res.json({ ok: true, ...docKeys.publicLocalLlmConfig() });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err && err.message ? err.message : 'Yerel AI ayarları okunamadı.' });
  }
});

app.post('/api/local-llm', (req, res) => {
  try {
    const saved = docKeys.saveLocalLlmConfig(req.body || {});
    aiProviderRouter.clearLocalUnreachableCooldown();
    return res.json({ ok: true, ...saved });
  } catch (err) {
    return res.status(err && err.statusCode ? err.statusCode : 400).json({ ok: false, error: err && err.message ? err.message : 'Yerel AI ayarları kaydedilemedi.' });
  }
});

app.post('/api/local-llm/test', async (req, res) => {
  try {
    const baseCfg = docKeys.getLocalLlmConfig();
    const override = req.body && typeof req.body === 'object' ? req.body : {};
    const mergedCfg = docKeys.normalizeLocalLlm({
      ...baseCfg,
      ...override,
      apiKey: override.apiKey && String(override.apiKey).trim() !== '****' ? String(override.apiKey).trim() : baseCfg.apiKey
    });
    const coderMod = require('./autonomous-story-coder');
    const result = await coderMod.testLocalLlmConnection(mergedCfg);
    return res.status(result.ok ? 200 : 502).json(result);
  } catch (err) {
    return res.status(500).json({ ok: false, error: err && err.message ? err.message : 'Yerel AI bağlantı testi başarısız.' });
  }
});

app.get('/api/ai-providers', (req, res) => {
  try {
    return res.json({
      ok: true,
      ...docKeys.publicAiProviders(),
      providerOrder: aiProviderRouter.DEFAULT_PROVIDER_ORDER,
      catalog: aiProviderRouter.PROVIDER_CATALOG
    });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err && err.message ? err.message : 'Ücretsiz AI sağlayıcıları okunamadı.' });
  }
});

app.post('/api/ai-providers', (req, res) => {
  try {
    const body = req.body || {};
    const provider = String(body.provider || '').trim().toLowerCase();
    const action = String(body.action || '').trim().toLowerCase();
    let result;
    if (action === 'activate') {
      result = docKeys.setActiveAiProviderKey(provider, body.id || body.key || '');
    } else if (action === 'remove' || action === 'delete') {
      result = docKeys.removeAiProviderKey(provider, body.id || body.key || '');
    } else {
      const rawKey = body.api_key != null ? body.api_key : (body.key != null ? body.key : (Array.isArray(body.keys) ? body.keys.join('\n') : body.keys));
      result = docKeys.saveAiProviderKey(provider, rawKey, body.label);
    }
    aiProviderRouter.resetRouterCaches();
    return res.json({ ok: true, ...result });
  } catch (err) {
    return res.status(err && err.statusCode ? err.statusCode : 400).json({ ok: false, error: err && err.message ? err.message : 'AI sağlayıcı anahtarı kaydedilemedi.' });
  }
});

app.post('/api/ai-providers/test', async (req, res) => {
  try {
    const body = req.body || {};
    const provider = String(body.provider || '').trim().toLowerCase();
    const rawKey = String(body.api_key || body.key || '').trim();
    const result = await aiProviderRouter.testProviderConnection({
      provider,
      apiKey: rawKey,
      model: String(body.model || '').trim()
    });
    return res.status(result.ok ? 200 : 502).json(result);
  } catch (err) {
    return res.status(500).json({ ok: false, error: err && err.message ? err.message : 'AI bağlantı testi başarısız.' });
  }
});

app.post('/api/ai-providers/chat', async (req, res) => {
  try {
    const body = req.body || {};
    const system = String(body.system || '').trim();
    const prompt = String(body.prompt || '').trim();
    if (!prompt) return res.status(400).json({ ok: false, error: 'prompt gerekli.' });
    const fullPrompt = system ? `${system}\n\n${prompt}` : prompt;
    const out = await aiProviderRouter.callAiProvider({
      prompt: fullPrompt,
      jsonMode: Boolean(body.jsonMode),
      maxOutputTokens: Math.min(4096, Math.max(128, Number(body.maxOutputTokens) || 1024)),
      temperature: Number.isFinite(Number(body.temperature)) ? Number(body.temperature) : 0.4,
      timeoutMs: 45000
    });
    return res.json({ ok: true, text: out.text, provider: out.provider, model: out.model });
  } catch (err) {
    return res.status((err && err.statusCode) || 503).json({ ok: false, error: err && err.message ? err.message : 'Ücretsiz AI yanıt veremedi.' });
  }
});

app.get('/documentary-keys', async (req, res) => {
  const snapshot = docKeys.publicKeys();
  if (req.query && req.query.checkQuota === '1') {
    try {
      const rawKeys = docKeys.resolveElevenKeys();
      const quotas = await Promise.all(rawKeys.map(async (k) => {
        try {
          const info = await elevenHook.checkSingleKeySubscription(k);
          return {
            mask: docKeys.maskKey(k),
            ok: info.ok !== false,
            status: info.status || 200,
            remaining: info.remaining,
            limit: info.limit,
            used: info.used,
            tier: info.tier || ''
          };
        } catch (err) {
          return { mask: docKeys.maskKey(k), ok: false, error: err && err.message ? err.message : String(err) };
        }
      }));
      snapshot.quotas = quotas;
    } catch {}
  }
  res.json(snapshot);
});

app.post('/documentary-keys', (req, res) => {
  try {
    const body = req.body || {};
    const action = String(body.action || '').trim().toLowerCase();
    if (action === 'activate') {
      return res.json(docKeys.setActiveElevenKey(body.id || body.key || ''));
    }
    if (action === 'remove' || action === 'delete') {
      return res.json(docKeys.removeElevenKey(body.id || body.key || ''));
    }
    return res.json(docKeys.saveElevenKey(body.elevenlabs, body.label));
  } catch (err) {
    return res.status(err && err.statusCode ? err.statusCode : 400).json({ error: err && err.message ? err.message : 'Anahtar kaydedilemedi.' });
  }
});

function buildNicheVoiceAssignments(voices) {
  const saved = docKeys.getNicheVoices();
  const assignments = {};
  const list = Array.isArray(voices) ? voices : [];
  ['myths', 'chaos', 'therapy', 'origins', 'whatif', 'jokes'].forEach((nid) => {
    const savedId = saved[nid] || '';
    const autoPick = elevenHook.pickDefaultVoiceForNiche(nid, list);
    const activeId = savedId || autoPick.voice_id;
    const match = list.find((v) => v.voice_id === activeId);
    assignments[nid] = {
      nicheId: nid,
      voiceId: activeId,
      name: match ? match.name : (savedId ? `Özel (${savedId.slice(0, 6)}…)` : autoPick.name),
      category: match ? match.category : 'premade',
      isAuto: !savedId,
      autoVoiceId: autoPick.voice_id,
      autoVoiceName: autoPick.name
    };
  });
  return assignments;
}

app.get('/api/elevenlabs/voices', async (req, res) => {
  try {
    const refresh = req.query && req.query.refresh === '1';
    const keys = docKeys.resolveElevenKeys();
    const voices = keys.length ? await elevenHook.fetchElevenVoices(keys, { refresh }) : [];
    const nicheAssignments = buildNicheVoiceAssignments(voices);
    return res.json({
      ok: true,
      voices,
      nicheAssignments,
      savedNicheVoices: docKeys.getNicheVoices(),
      hasKey: keys.length > 0
    });
  } catch (err) {
    const fallbackAssignments = buildNicheVoiceAssignments([]);
    return res.status(err && err.statusCode ? err.statusCode : 500).json({
      ok: false,
      error: err && err.message ? err.message : 'ElevenLabs sesleri alınamadı.',
      voices: [],
      nicheAssignments: fallbackAssignments
    });
  }
});

app.post('/api/elevenlabs/niche-voice', async (req, res) => {
  try {
    const nicheId = String(req.body?.nicheId || req.body?.niche_id || '').trim().toLowerCase();
    const voiceId = req.body?.auto === true ? 'auto' : String(req.body?.voiceId || req.body?.voice_id || '').trim();
    const savedNicheVoices = docKeys.setNicheVoice(nicheId, voiceId);
    const keys = docKeys.resolveElevenKeys();
    const voices = keys.length ? await elevenHook.fetchElevenVoices(keys).catch(() => []) : [];
    return res.json({
      ok: true,
      savedNicheVoices,
      nicheAssignments: buildNicheVoiceAssignments(voices)
    });
  } catch (err) {
    return res.status(err && err.statusCode ? err.statusCode : 400).json({
      ok: false,
      error: err && err.message ? err.message : 'Niş sesi kaydedilemedi.'
    });
  }
});

app.get('/documentary-jobs', (req, res) => {
  res.json({ jobs: listJobs(JOBS_ROOT) });
});

app.post('/api/refine-script', async (req, res) => {
  try {
    const result = await scriptRefine.refineScript({
      brand: req.body?.brand,
      draftText: req.body?.draftText || req.body?.draft || '',
      openingLine: req.body?.openingLine || req.body?.opening_line || '',
      name: req.body?.name || '',
      date: req.body?.date || '',
      place: req.body?.place || '',
      note: req.body?.note || req.body?.summary || '',
      apiKey: req.body?.gemini_api_key || req.body?.geminiApiKey || ''
    });
    return res.json(result);
  } catch (err) {
    const code = err && err.statusCode ? err.statusCode : 500;
    return res.status(code).json({ error: (err && err.message) ? err.message : 'Senaryo düzenlenemedi.' });
  }
});

function buildBrandVoicesSnapshot() {
  const saved = readSavedVoices();
  const voices = {};
  ['epoch', 'therapy', 'chaos'].forEach((id) => {
    const envVoice = String(process.env[`ELEVENLABS_${id.toUpperCase()}_VOICE_ID`] || '').trim();
    voices[id] = {
      voiceId: brandVoiceId(id),
      saved: Boolean(saved[id]),
      savedVoiceId: saved[id] || '',
      envOverride: /^[A-Za-z0-9]{10,40}$/.test(envVoice)
    };
  });
  return { saved, voices };
}

app.get('/api/brand-voices', (req, res) => {
  const { voices } = buildBrandVoicesSnapshot();
  return res.json({ ok: true, voices });
});

app.post('/api/brand-voices', (req, res) => {
  try {
    writeSavedVoice(req.body?.channel || req.body?.brand, req.body?.voiceId || req.body?.voice_id);
    const { saved, voices } = buildBrandVoicesSnapshot();
    return res.json({ ok: true, saved, voices });
  } catch (err) {
    const code = err instanceof BrandProfileError && err.statusCode ? err.statusCode : 400;
    return res.status(code).json({ error: (err && err.message) ? err.message : 'Ses kaydedilemedi.' });
  }
});

app.post('/api/voice-script', async (req, res) => {
  try {
    const plan = scriptRefine.voicePlan({
      brand: req.body?.brand,
      scenes: req.body?.scenes,
      text: req.body?.text,
      modelId: req.body?.modelId || req.body?.model_id || 'eleven_v3'
    });
    const explicitKeys = docKeys.resolveElevenKeys(req.body?.elevenlabs_api_key || req.body?.elevenlabsApiKey, req.body?.elevenlabs_api_keys);
    const isV3Preview = String(plan.modelId || '').toLowerCase().includes('v3');
    const previewVoiceSettings = Object.assign({}, plan.voiceSettings, {
      speed: Math.min(1.20, Math.max(1.16, Number(plan.voiceSettings && plan.voiceSettings.speed) || 1.16)),
      style: Math.max(0.76, Number(plan.voiceSettings && plan.voiceSettings.style) || 0.78),
      stability: isV3Preview ? 0.0 : Math.min(0.28, Number(plan.voiceSettings && plan.voiceSettings.stability) || 0.26)
    });
    const previewText = (isV3Preview && !/^\[[a-z ]+\]/i.test(String(plan.text || '').trim()))
      ? `[excited] ${plan.text}`
      : plan.text;
    const spoken = await synthesizeSpeechAligned({
      text: previewText,
      voiceId: plan.voiceId,
      modelId: plan.modelId,
      voiceSettings: previewVoiceSettings,
      apiKey: explicitKeys[0] || undefined,
      apiKeys: explicitKeys.length ? explicitKeys : undefined,
      outDir: path.join(__dirname, 'output', 'brand-speech'),
      fileName: `${plan.brand}_${Date.now()}.mp3`
    });
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Cache-Control', 'no-store');
    const stream = fs.createReadStream(spoken.filePath);
    stream.on('error', () => {
      if (!res.headersSent) res.status(500).json({ error: 'Ses dosyası okunamadı.' });
    });
    stream.pipe(res);
  } catch (err) {
    if (res.headersSent) return;
    const fromVoice = err instanceof ElevenLabsHookError ? Number(err.details && err.details.status) : 0;
    const code = err && err.statusCode ? err.statusCode : (fromVoice || 500);
    const status = code >= 400 && code < 600 ? code : 500;
    return res.status(status).json({ error: (err && err.message) ? err.message : 'Ses üretilemedi.' });
  }
});

app.post('/api/cinematic-screenplay', async (req, res) => {
  try {
    const body = req.body || {};
    const topic = String(body.topic || '').replace(/\s+/g, ' ').trim();
    const fact = String(body.fact || '').replace(/\s+/g, ' ').trim();
    const scenes = Array.isArray(body.scenes) ? body.scenes : (Array.isArray(body.script_scenes) ? body.script_scenes : []);
    if (!scenes.length) {
      return res.status(400).json({ ok: false, error: 'scenes[] gerekli.' });
    }
    const nicheId = String(body.niche_id || body.nicheId || body.channel || 'epoch').trim().toLowerCase();
    const lang = String(body.lang || 'en').toLowerCase() === 'tr' ? 'tr' : 'en';
    if (String(body.engine || '').toLowerCase() !== 'legacy_3d') {
      const plan = await aiRobloxCinemaPlanner.planAiRobloxCinemaScript({
        topic,
        fact,
        scenes,
        nicheId,
        lang,
        visualStyle: String(body.visual_style || 'roblox_toy').trim().toLowerCase(),
        skipLlm: Boolean(body.fast_preview)
      });
      const docs = aiRobloxCinemaPlanner.compileAiCinemaMasterDocs(plan, {});
      return res.json({
        ok: true,
        source: plan.source,
        engine: plan.engine,
        screenplay: plan,
        readableLines: docs.readableLines,
        masterMarkdown: docs.masterMarkdown,
        forgeMarkdown: docs.forgeMarkdown,
        lineCounts: {
          screenplayLines: docs.screenplayLineCount,
          forgeLines: docs.forgeLineCount
        },
        forgeSummary: {
          matchedGlbs: 0,
          forgedCount: plan.shots.length,
          matchedSavedBlueprints: Object.keys(plan.locationBible || {}).length
        }
      });
    }
    const out = await cinematicScreenplay.generateCinematicVisualScreenplay({
      topic,
      fact,
      scenes,
      nicheId,
      lang
    });
    const forgeResult = await world3dAssetForge.prepareAssetsForScreenplay({
      screenplay: out.screenplay,
      topic,
      era: out.screenplay.era,
      isHistorical: out.screenplay.isHistorical,
      skipAiForge: true
    });
    const timedShots = scenes.map((s, idx) => {
      const txt = String((s && (s.narration || s.text)) || '').trim();
      const durSec = Math.max(3.6, Math.min(7.0, txt.split(/\s+/).filter(Boolean).length * 0.4 + 1.0));
      return { index: idx, text: txt, startSec: idx * 5.0, durationSec: durSec, startFrame: idx * 150, durationFrames: Math.round(durSec * 30), words: [] };
    });
    world3dTheaterPresets.applyTheaterBlockingToBlueprint(out.screenplay, {
      timedScenes: timedShots,
      topic,
      visualStyle: 'roblox_toy'
    });
    const masterDoc = cinematicScreenplay.compileMasterVisualScreenplayDocument({
      topic,
      fact,
      screenplay: out.screenplay,
      timedShots,
      fps: 30
    });
    const forgeDoc = world3dAssetForge.compileAssetForgeMasterDocument({
      topic,
      screenplay: out.screenplay,
      forgeResult
    });
    return res.json({
      ok: true,
      source: out.source,
      screenplay: out.screenplay,
      readableLines: out.readableLines,
      masterMarkdown: masterDoc.markdown,
      forgeMarkdown: forgeDoc.markdown,
      lineCounts: {
        screenplayLines: masterDoc.lineCount,
        forgeLines: forgeDoc.lineCount
      },
      forgeSummary: {
        matchedGlbs: forgeResult.matchedGlbs.length,
        forgedCount: forgeResult.forgedCount,
        matchedSavedBlueprints: forgeResult.matchedSavedBlueprints.length
      }
    });
  } catch (err) {
    return res.status(500).json({ ok: false, error: (err && err.message) ? err.message : 'Görsel senaryo üretilemedi.' });
  }
});

app.get('/api/latest-3d-screenplays', (req, res) => {
  try {
    if (!fs.existsSync(JOBS_ROOT)) {
      return res.status(404).json({ ok: false, error: 'Henüz üretilmiş 3D görsel senaryo çıktısı bulunamadı.' });
    }
    const dirs = fs.readdirSync(JOBS_ROOT, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => {
        const full = path.join(JOBS_ROOT, d.name);
        let mtime = 0;
        try { mtime = fs.statSync(full).mtimeMs; } catch {}
        return { name: d.name, full, mtime };
      })
      .sort((a, b) => b.mtime - a.mtime);

    for (const d of dirs) {
      const candidates = [d.full, path.join(d.full, 'directed_3d')];
      for (const c of candidates) {
        const mPath = path.join(c, 'visual_screenplay_master.md');
        if (fs.existsSync(mPath)) {
          const fPath = path.join(c, 'visual_asset_forge.md');
          const masterMarkdown = fs.readFileSync(mPath, 'utf8');
          const forgeMarkdown = fs.existsSync(fPath) ? fs.readFileSync(fPath, 'utf8') : '';
          return res.json({
            ok: true,
            jobName: d.name,
            files: { masterMdPath: mPath, forgeMdPath: fs.existsSync(fPath) ? fPath : '' },
            lineCounts: {
              screenplayLines: masterMarkdown.split(/\r?\n/).length,
              forgeLines: forgeMarkdown ? forgeMarkdown.split(/\r?\n/).length : 0
            },
            masterMarkdown,
            forgeMarkdown
          });
        }
      }
    }
    return res.status(404).json({ ok: false, error: 'Henüz üretilmiş 3D görsel senaryo çıktısı bulunamadı.' });
  } catch (err) {
    return res.status(500).json({ ok: false, error: (err && err.message) ? err.message : 'Görsel senaryo dosyaları okunamadı.' });
  }
});

app.post('/api/visual-storyboard', async (req, res) => {
  try {
    const body = req.body || {};
    const topic = String(body.topic || '').replace(/\s+/g, ' ').trim();
    const narration = String(body.narration || body.story_text || '').replace(/\s+/g, ' ').trim();
    const scenes = Array.isArray(body.scenes) ? body.scenes : (Array.isArray(body.script_scenes) ? body.script_scenes : []);
    if (!topic && !narration && !scenes.length) {
      return res.status(400).json({ error: 'Konu, anlatım veya sahne listesi gerekli.' });
    }
    let channel = 'therapy';
    try {
      channel = documentaryFactory.resolveDocChannel(body.channel || 'therapy');
    } catch {
      channel = 'therapy';
    }
    const lang = String(body.lang || 'en').toLowerCase() === 'tr' ? 'tr' : 'en';
    const geminiKey = String(body.gemini_api_key || body.geminiApiKey || '').trim();
    const totalDuration = Number(body.total_duration || body.totalDuration) || undefined;
    const rawVisualStyle = String(body.visual_style || body.visualStyle || body.render_mode || body.renderMode || '').trim().toLowerCase();
    const visualStyle = (rawVisualStyle === 'v2_instant' || rawVisualStyle === 'v2' || rawVisualStyle === 'remotion_v2') ? 'v2_instant' : 'v1_classic';

    const storyboard = await visualStoryboard.generateVisualStoryboard({
      topic,
      narration,
      scenes,
      totalDuration,
      channel,
      lang,
      visualStyle,
      enforceCooldown: true,
      generateCustomSvgs: body.generate_custom_svgs === true,
      apiKey: geminiKey,
      askJson: documentaryFactory.askGeminiJson
    });

    const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const saveDir = path.join(JOBS_ROOT, 'storyboards', `${stamp}_${channel}`);
    const saved = visualStoryboard.saveVisualStoryboard(saveDir, storyboard);
    return res.json({
      ok: true,
      storyboard,
      readable: saved.readable,
      files: {
        json: saved.jsonPath,
        md: saved.mdPath
      }
    });
  } catch (e) {
    const code = e && e.statusCode ? e.statusCode : 500;
    return res.status(code).json({ error: (e && e.message) ? e.message : 'Görsel hikâye senaryosu oluşturulamadı.' });
  }
});

app.post('/api/claims-critic', async (req, res) => {
  try {
    const body = req.body || {};
    const scenes = Array.isArray(body.scenes) ? body.scenes : [];
    const narration = String(body.narration || scenes.map((s) => (typeof s === 'string' ? s : (s && s.narration) || '')).join(' ')).trim();
    if (!narration) {
      return res.status(400).json({ error: 'Doğruluk kontrolü için anlatım metni veya sahne listesi gerekli.' });
    }
    let channel = 'therapy';
    try {
      channel = documentaryFactory.resolveDocChannel(body.channel || 'therapy');
    } catch {
      channel = 'therapy';
    }
    const geminiKey = resolveGeminiKey(body.gemini_api_key || body.api_key || '');
    const result = await claimsCritic.runClaimsCritic({
      narration,
      hookText: String(body.hook_text || (scenes[0] && (typeof scenes[0] === 'string' ? scenes[0] : scenes[0].narration)) || ''),
      hookVisual: String(body.hook_visual || ''),
      channel,
      sources: Array.isArray(body.sources) ? body.sources : [],
      fromStudio: body.from_studio !== false,
      apiKey: geminiKey,
      askJson: documentaryFactory.askGeminiJson
    });
    return res.json({ ok: true, critic: result });
  } catch (e) {
    return res.status(500).json({ error: (e && e.message) ? e.message : 'Doğruluk kontrolü yapılamadı.' });
  }
});

app.post('/api/voice-tempo-plan', async (req, res) => {
  try {
    const body = req.body || {};
    const topic = String(body.topic || '').replace(/\s+/g, ' ').trim();
    const narration = String(body.narration || body.story_text || '').replace(/\s+/g, ' ').trim();
    const scenes = Array.isArray(body.scenes) ? body.scenes : (Array.isArray(body.script_scenes) ? body.script_scenes : []);
    const storyboard = (body.storyboard && Array.isArray(body.storyboard.blocks) && body.storyboard.blocks.length) ? body.storyboard : null;
    if (!topic && !narration && !scenes.length && !storyboard) {
      return res.status(400).json({ error: 'Ses/tempo planı için senaryo, sahne listesi veya storyboard gerekli.' });
    }
    let channel = 'therapy';
    try {
      channel = documentaryFactory.resolveDocChannel(body.channel || (storyboard && storyboard.channel) || 'therapy');
    } catch {
      channel = 'therapy';
    }
    const lang = String(body.lang || (storyboard && storyboard.lang) || 'en').toLowerCase() === 'tr' ? 'tr' : 'en';
    const geminiKey = String(body.gemini_api_key || body.geminiApiKey || '').trim();
    const totalDuration = Number(body.total_duration || body.totalDuration || (storyboard && storyboard.total_duration_sec)) || undefined;

    const plan = await voiceTempoPlan.generateVoiceTempoPlan({
      topic,
      narration,
      scenes,
      storyboard,
      totalDuration,
      channel,
      lang,
      apiKey: geminiKey,
      askJson: documentaryFactory.askGeminiJson
    });

    const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const saveDir = path.join(JOBS_ROOT, 'voice-plans', `${stamp}_${channel}`);
    const saved = voiceTempoPlan.saveVoiceTempoPlan(saveDir, plan);
    return res.json({
      ok: true,
      plan,
      readable: saved.readable,
      files: {
        json: saved.jsonPath,
        md: saved.mdPath
      }
    });
  } catch (e) {
    const code = e && e.statusCode ? e.statusCode : 500;
    return res.status(code).json({ error: (e && e.message) ? e.message : 'Ses ve tempo planı oluşturulamadı.' });
  }
});

app.post('/api/render-storyboard', async (req, res) => {
  try {
    const body = req.body || {};
    const storyboard = body.storyboard;
    if (!storyboard || !Array.isArray(storyboard.blocks) || !storyboard.blocks.length) {
      return res.status(400).json({ error: 'Geçerli bir storyboard JSON (blocks[]) gerekli.' });
    }
    const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const channel = String(storyboard.channel || 'therapy').replace(/[^a-z0-9_-]/gi, '') || 'therapy';
    const workDir = path.join(JOBS_ROOT, 'storyboards', `${stamp}_${channel}_render`);
    const outDir = getMixDir();
    fs.mkdirSync(outDir, { recursive: true });
    const fileName = `storyboard_${stamp}_${channel}.mp4`;
    const dest = path.join(outDir, fileName);
    const renderRes = await storyboardRenderer.renderFullStoryboard({
      storyboard,
      sceneAudio: Array.isArray(body.scene_audio) ? body.scene_audio : undefined,
      workDir,
      dest,
      targetDuration: Number(body.target_duration || storyboard.total_duration_sec) || undefined,
      ffmpegPath: 'ffmpeg'
    });
    return res.json({
      ok: true,
      file: fileName,
      filename: fileName,
      url: '/mix-file?name=' + encodeURIComponent(fileName),
      duration: renderRes && renderRes.totalDuration ? renderRes.totalDuration : (Number(storyboard.total_duration_sec) || 0),
      fps: storyboardRenderer.FPS,
      savedTo: outDir,
      absPath: dest,
      blocks: storyboard.blocks.length,
      renderedBlocks: renderRes ? renderRes.renderedBlocks : storyboard.blocks.length,
      recoveredBlocks: renderRes ? renderRes.recoveredBlocks : 0,
      warnings: renderRes && Array.isArray(renderRes.warnings) ? renderRes.warnings : [],
      audioSync: renderRes ? renderRes.audioSync : null
    });
  } catch (e) {
    return res.status(500).json({ error: (e && e.message) ? e.message : 'Storyboard render edilemedi.' });
  }
});

app.get('/api/remotion/status', (_req, res) => {
  return res.json(Object.assign({ ok: true }, remotionRenderer.checkRemotionAvailability()));
});

app.post('/api/art-direction', async (req, res) => {
  try {
    const body = req.body || {};
    const art = await artDirector.directVisualArt({
      topic: String(body.topic || '').trim(),
      scenes: Array.isArray(body.scenes) ? body.scenes : [],
      storyboard: body.storyboard || undefined,
      channel: String(body.channel || 'therapy'),
      lang: String(body.lang || 'en'),
      apiKey: String(body.gemini_api_key || body.geminiApiKey || '').trim(),
      askJson: documentaryFactory.askGeminiJson
    });
    return res.json({ ok: true, art_direction: art });
  } catch (e) {
    return res.status(500).json({ error: (e && e.message) ? e.message : 'Sanat yönetimi oluşturulamadı.' });
  }
});

app.post('/api/render-remotion', async (req, res) => {
  res.setTimeout(45 * 60 * 1000);
  try {
    const body = req.body || {};
    const storyboard = body.storyboard;
    if (!storyboard || !Array.isArray(storyboard.blocks) || !storyboard.blocks.length) {
      return res.status(400).json({ error: 'Geçerli bir storyboard JSON (blocks[]) gerekli.' });
    }
    const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const channel = String(storyboard.channel || 'therapy').replace(/[^a-z0-9_-]/gi, '') || 'therapy';
    const outDir = getMixDir();
    fs.mkdirSync(outDir, { recursive: true });
    const fileName = `remotion_${stamp}_${channel}.mp4`;
    const dest = path.join(outDir, fileName);
    const targetDuration = Number(body.target_duration || storyboard.total_duration_sec) || undefined;
    const sceneAudio = Array.isArray(body.scene_audio) ? body.scene_audio : undefined;
    const artDirection = (body.art_direction && body.art_direction.palette)
      ? body.art_direction
      : await artDirector.directVisualArt({
        topic: storyboard.topic || '',
        storyboard,
        channel,
        lang: storyboard.lang || 'en',
        enforceUnique: true,
        recordUnique: true,
        apiKey: String(body.gemini_api_key || body.geminiApiKey || '').trim(),
        askJson: documentaryFactory.askGeminiJson
      });

    let engine = 'remotion';
    let fallbackUsed = false;
    let fallbackReason = '';
    let renderRes = null;

    try {
      const rawVer = String(body.visual_version || body.visualVersion || body.render_mode || body.renderMode || storyboard.visual_style || 'v1').trim().toLowerCase();
      const visualVersion = (rawVer === 'v2' || rawVer === 'remotion_v2' || rawVer === 'v2_instant') ? 'v2' : 'v1';
      const renderGemKey = String(body.gemini_api_key || body.geminiApiKey || process.env.GEMINI_API_KEY || '').trim();
      if (visualVersion === 'v2' && !(storyboard.ai_sticker_stats && storyboard.ai_sticker_stats.generated >= 8)) {
        await aiStickerGenerator.generateStickersForStoryboard(storyboard, {
          apiKey: renderGemKey,
          askJson: documentaryFactory.askGeminiJson,
          stickersDir: path.join(JOBS_ROOT, 'storyboards', `${stamp}_${channel}_stickers`),
          maxItems: 13,
          patientMode: true
        });
      }
      if (visualVersion === 'v2' && renderGemKey) {
        const hasMissingArt = (storyboard.blocks || []).some((b) =>
          (b && Array.isArray(b.instant_visuals) ? b.instant_visuals.slice(0, 2) : [])
            .some((c) => c && !c.sticker_data_uri && !(c.svg_spec && Array.isArray(c.svg_spec.layers) && c.svg_spec.layers.length >= 2))
        );
        if (hasMissingArt) {
          await aiSvgGenerator.generateCustomSvgsForStoryboard(storyboard, {
            apiKey: renderGemKey,
            askJson: documentaryFactory.askGeminiJson,
            maxItems: 10
          });
        }
      }
      renderRes = await remotionRenderer.renderRemotionStoryboard({
        storyboard,
        sceneAudio,
        artDirection,
        visualVersion,
        enforceCooldown: true,
        recordUnique: true,
        dataVisuals: body.data_visuals !== undefined ? Boolean(body.data_visuals) : undefined,
        hookMode: body.hook_mode || body.hookMode || undefined,
        dest,
        targetDuration
      });
    } catch (remErr) {
      fallbackUsed = true;
      engine = 'storyboard_fallback';
      fallbackReason = String((remErr && remErr.message) || 'Remotion hatası').slice(0, 200);
      const workDir = path.join(JOBS_ROOT, 'storyboards', `${stamp}_${channel}_remotion_fb`);
      renderRes = await storyboardRenderer.renderFullStoryboard({
        storyboard,
        sceneAudio,
        workDir,
        dest,
        targetDuration,
        ffmpegPath: 'ffmpeg'
      });
    }

    return res.json({
      ok: true,
      engine,
      fallbackUsed,
      fallbackReason: fallbackReason || undefined,
      file: fileName,
      filename: fileName,
      url: '/mix-file?name=' + encodeURIComponent(fileName),
      duration: renderRes && renderRes.totalDuration ? renderRes.totalDuration : (Number(storyboard.total_duration_sec) || 0),
      fps: remotionRenderer.FPS,
      savedTo: outDir,
      absPath: dest,
      blocks: storyboard.blocks.length,
      renderedBlocks: renderRes ? renderRes.renderedBlocks : storyboard.blocks.length,
      recoveredBlocks: renderRes ? (renderRes.recoveredBlocks || 0) : 0,
      audioSync: renderRes ? renderRes.audioSync : null
    });
  } catch (e) {
    return res.status(500).json({ error: (e && e.message) ? e.message : 'Remotion render edilemedi.' });
  }
});

app.post('/api/render-autonomous-2d', async (req, res) => {
  res.setTimeout(30 * 60 * 1000);
  try {
    const autonomousStoryCoder = require('./autonomous-story-coder');
    const body = req.body || {};
    const topic = String(body.topic || '').trim();
    const scenes = Array.isArray(body.scenes) ? body.scenes : [];
    if (!topic || !scenes.length) {
      return res.status(400).json({ error: 'Geçerli topic ve scenes[] listesi gerekli.' });
    }
    const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const channel = String(body.channel || 'epoch').replace(/[^a-z0-9_-]/gi, '') || 'epoch';
    const outDir = getMixDir();
    fs.mkdirSync(outDir, { recursive: true });
    const fileName = `autonomous2d_${stamp}_${channel}.mp4`;
    const dest = path.join(outDir, fileName);
    const jobDir = path.join(JOBS_ROOT, 'autonomous_2d', `${stamp}_${channel}`);
    const result = await autonomousStoryCoder.generateAndRenderAutonomous2DStory({
      topic,
      fact: String(body.fact || '').trim(),
      scenes,
      channelLabel: String(body.channelLabel || (String(body.visualStyle || '').includes('jokes') || String(body.nicheId || '').includes('jokes') ? 'FIKRA LAB' : (String(body.visualStyle || '').includes('whatif') ? 'WHAT IF LAB' : 'EPOCH LAB'))),
      visualStyle: String(body.visualStyle || 'storybook_pastel'),
      lang: String(body.lang || 'tr').toLowerCase() === 'en' ? 'en' : 'tr',
      fps: 30,
      jobDir,
      outputVideoPath: dest,
      maxQaRounds: Number(body.maxQaRounds) || 2,
      apiKey: String(body.gemini_api_key || body.geminiApiKey || process.env.GEMINI_API_KEY || '').trim()
    });
    return res.json({
      ok: true,
      engine: 'autonomous_2d_story',
      file: fileName,
      url: '/mix-file?name=' + encodeURIComponent(fileName),
      absPath: dest,
      ...result
    });
  } catch (e) {
    return res.status(500).json({ error: (e && e.message) ? e.message : 'Otonom 2D animasyon üretilemedi.' });
  }
});

app.post('/story-reel-script', async (req, res) => {
  const source = String(req.body?.story || '').trim();
  if (source.length < 40) return res.status(400).json({ error: 'Hikâye en az birkaç cümle olsun.' });
  if (source.length > 12000) return res.status(400).json({ error: 'Hikâye 12.000 karakterden kısa olsun.' });
  const lang = String(req.body?.lang || 'tr').toLowerCase() === 'en' ? 'en' : 'tr';
  const key = String(req.body?.gemini_api_key || req.body?.geminiApiKey || '').trim();
  try {
    const plan = await documentaryFactory.buildStoryReel(source, lang === 'tr' ? 'Turkish' : 'English', key);
    const pack = (scene) => ({
      narration: scene.narration,
      image_prompt: scene.image_prompt,
      voice_tone: scene.voice_tone,
      anchor_words: scene.shots && scene.shots[0] ? scene.shots[0].anchor_words : ''
    });
    return res.json({
      ok: true,
      words: plan.words,
      source_lang: plan.source_lang,
      music_mood: plan.music_mood,
      scenes_tr: (plan.scenes_tr || []).map(pack),
      scenes_en: (plan.scenes_en || []).map(pack)
    });
  } catch (e) {
    return res.status(e && e.statusCode ? e.statusCode : 500).json({ error: (e && e.message) ? e.message : String(e) });
  }
});

function writeDocActive(patch) {
  try {
    const file = path.join(JOBS_ROOT, 'active.json');
    let prev = {};
    try { prev = JSON.parse(fs.readFileSync(file, 'utf8')); } catch {}
    fs.mkdirSync(JOBS_ROOT, { recursive: true });
    fs.writeFileSync(file, JSON.stringify(Object.assign({}, prev, patch, { updated_at: new Date().toISOString() })));
  } catch {}
}

function readDocActive() {
  try { return JSON.parse(fs.readFileSync(path.join(JOBS_ROOT, 'active.json'), 'utf8')); } catch { return {}; }
}

const DOC_PROGRESS = {
  topic: [8, 'Konu hazırlanıyor'],
  bible: [16, 'Hikâye iskeleti kuruluyor'],
  script: [24, 'Senaryo işleniyor'],
  critic: [30, 'Senaryo kontrol ediliyor'],
  tts: [46, 'Ses üretiliyor'],
  images: [68, 'Görseller üretiliyor'],
  timeline: [78, 'Montaj kuruluyor'],
  render: [88, 'Video birleştiriliyor'],
  qc: [94, 'Ses ölçülüyor'],
  metadata: [96, 'Kayıt hazırlanıyor'],
  frame: [98, 'Çerçeve basılıyor']
};

app.get('/documentary-active', (req, res) => {
  const active = readDocActive();
  const row = DOC_PROGRESS[active.stage] || [4, 'Hazırlanıyor'];
  const running = __docInProgress;
  const snap = telemetry.getSnapshot();
  const useLivePct = running && snap.running && snap.percent > 0;
  const effPct = !running && active.outPath ? 100 : (useLivePct ? snap.percent : row[0]);
  const effLabel = !running && active.outPath ? 'İndi' : (useLivePct && snap.label ? snap.label : row[1]);
  res.json({
    ...snap,
    running,
    stage: (useLivePct && snap.stage) ? snap.stage : (active.stage || ''),
    percent: effPct,
    label: effLabel,
    outPath: active.outPath || snap.outPath || ''
  });
});

app.get('/api/live-preview-frame', (req, res) => {
  try {
    const p = telemetry.getPreviewPath();
    if (!p || !fs.existsSync(p)) return res.status(404).end();
    const resolved = path.resolve(p);
    const rootResolved = path.resolve(JOBS_ROOT);
    if (!resolved.startsWith(rootResolved + path.sep)) return res.status(403).end();
    const ext = path.extname(resolved).toLowerCase();
    if (ext !== '.png' && ext !== '.jpg' && ext !== '.jpeg') return res.status(403).end();
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Content-Type', ext === '.png' ? 'image/png' : 'image/jpeg');
    return res.sendFile(resolved);
  } catch {
    return res.status(404).end();
  }
});

async function frameReelToBrand(inFile, brand, _hookText, captionText, nicheId) {
  const brandDir = getBrandDir(brand);
  fs.mkdirSync(brandDir, { recursive: true });
  const stem = captionAsFileStem(captionText) || String(captionText || '').trim() || `reel_${Date.now()}`;
  const nameCap = /CC BY-SA/i.test(stem) ? 240 : 160;
  const filenameBase = (safeName(stem).replace(/[. ]+$/g, '') || `reel_${Date.now()}`).slice(0, nameCap);
  let framed = path.join(brandDir, filenameBase.toLowerCase().endsWith('.mp4') ? filenameBase : `${filenameBase}.mp4`);
  if (fs.existsSync(framed)) {
    framed = path.join(brandDir, `${filenameBase.replace(/\.mp4$/i, '')}_${Date.now()}.mp4`);
  }
  // Video zaten 1080x1920 30fps, -14 LUFS mastering ve başına 0.167s gömülü 3D viral kapak içerir.
  // Ayrı .cover.jpg sidecar dosyası oluşturulmaz; yalnızca video ve açıklaması (.caption.txt) kaydedilir.
  await fs.promises.copyFile(inFile, framed);
  const fullCaption = String(captionText || '').replace(/\r?\n+/g, ' ').replace(/\s+/g, ' ').trim();
  if (fullCaption) {
    // Açıklamada etiketle/gönder tetikleyicisi yoksa (Gemini unutursa) hashtag bloğundan önce otomatik ekle.
    let sidecarCaption = fullCaption;
    try {
      sidecarCaption = require('./share-nudge').ensureShareCaption(fullCaption, { nicheId: nicheId || brand });
    } catch {}
    try { fs.writeFileSync(`${framed}.caption.txt`, sidecarCaption, 'utf8'); } catch {}
  }
  return {
    savedTo: brandDir,
    file: path.basename(framed),
    absPath: framed,
    embeddedCover: true,
    coverOffsetSec: 0.1
  };
}

app.post('/documentary', async (req, res) => {
  res.setTimeout(90 * 60 * 1000);
  const storyText = String(req.body?.story_text || req.body?.storyText || '').trim();
  const scriptScenes = Array.isArray(req.body?.script_scenes) ? req.body.script_scenes : null;
  const topic = String(req.body?.topic || '').replace(/\s+/g, ' ').trim();
  const lang = String(req.body?.lang || 'en').toLowerCase() === 'tr' ? 'tr' : 'en';
  let channel = 'epoch';
  try {
    channel = documentaryFactory.resolveDocChannel(req.body?.channel);
  } catch (e) {
    return res.status(e && e.statusCode ? e.statusCode : 400).json({ error: (e && e.message) ? e.message : String(e) });
  }
  if (storyText && storyText.length < 40 && !scriptScenes) {
    return res.status(400).json({ error: 'Hikâye en az birkaç cümle olsun.' });
  }
  if (!storyText && !scriptScenes && (channel === 'epoch' || channel === 'therapy') && topic.length < 8) {
    return res.status(400).json({ error: 'Konu en az birkaç kelime olsun.' });
  }
  if (!storyText && !scriptScenes && channel === 'chaos' && topic.length > 300) return res.status(400).json({ error: 'Arama 300 karakterden kısa olsun.' });
  if (__docInProgress) {
    const active = readDocActive();
    const row = DOC_PROGRESS[active.stage] || [4, 'Hazırlanıyor'];
    return res.status(409).json({ error: 'Bir belgesel zaten üretiliyor.', running: true, stage: active.stage || '', percent: row[0], label: row[1] });
  }
  const hasFfmpeg = await existsOnPath('ffmpeg');
  const hasFfprobe = await existsOnPath('ffprobe');
  if (!hasFfmpeg || !hasFfprobe) return res.status(500).json({ error: 'ffmpeg/ffprobe bulunamadı.' });
  const authorDraft = req.body?.author_draft === true || req.body?.authorDraft === true;
  const brandVoice = String(req.body?.brand_voice || req.body?.brandVoice || '').trim();
  const requestedTtsModel = String(req.body?.tts_model || req.body?.model_id || '').trim() || 'eleven_v3';
  let brandNarration = null;
  if (brandVoice) {
    try {
      brandNarration = narrationForBrand(brandVoice, requestedTtsModel);
    } catch (err) {
      const code = err instanceof BrandProfileError && err.statusCode ? err.statusCode : 400;
      return res.status(code).json({ error: (err && err.message) ? err.message : 'Marka sesi yok.' });
    }
  }
  __docInProgress = true;
  writeDocActive({ stage: 'topic', state: 'running', outPath: '' });
  telemetry.startJob({
    title: topic || storyText.slice(0, 90),
    sceneTotal: Array.isArray(scriptScenes) ? scriptScenes.length : 0,
    stage: 'topic',
    label: 'Video üretimi başlatılıyor',
    jobsRoot: JOBS_ROOT
  });
  const targetAccountRaw = String(req.body?.target_account || req.body?.targetAccount || '').trim().toUpperCase();
  const targetAccountObj = targetAccountRaw ? socialAccounts.getChannelByKey(targetAccountRaw) : null;
  let docDir = getMixDir();
  if (targetAccountObj && targetAccountObj.folder) {
    docDir = path.isAbsolute(targetAccountObj.folder)
      ? targetAccountObj.folder
      : path.join(DOWNLOAD_DIR, targetAccountObj.folder);
    try {
      fs.mkdirSync(docDir, { recursive: true });
      fs.mkdirSync(path.join(docDir, 'paylasildi'), { recursive: true });
    } catch {}
  }
  const stamp = Date.now();
  let fileName = fileNameFor(stampDay(new Date()), targetAccountObj ? targetAccountObj.key.toLowerCase() : channel, topic || channel);
  let outFile = path.join(docDir, fileName);
  if (fs.existsSync(outFile)) {
    fileName = fileName.replace(/\.mp4$/, `_${stamp}.mp4`);
    outFile = path.join(docDir, fileName);
  }
  let producedOk = false;
  try {
    const resolvedNicheId = String(req.body?.niche_id || req.body?.nicheId || (targetAccountObj && targetAccountObj.nicheId) || '').trim().toLowerCase();
    const elevenKeys = docKeys.resolveElevenKeys(req.body?.elevenlabs_api_key || req.body?.elevenlabsApiKey, req.body?.elevenlabs_api_keys);
    const directorGeminiKeys = docKeys.resolveDirectorGeminiKeys(
      req.body?.director_gemini_api_key || req.body?.directorGeminiKey,
      req.body?.director_gemini_api_keys || req.body?.directorGeminiKeys
    );
    const explicitReqVoice = String(req.body?.voice_id || req.body?.voiceId || '').trim();
    const savedNicheVoices = docKeys.getNicheVoices();
    let resolvedNarrator = brandNarration ? brandNarration.narrator : documentaryFactory.documentaryVoiceFromRequest(req.body).id;
    if (!explicitReqVoice && resolvedNicheId) {
      if (savedNicheVoices[resolvedNicheId]) {
        resolvedNarrator = savedNicheVoices[resolvedNicheId];
      } else {
        const cachedVoices = elevenKeys.length ? await elevenHook.fetchElevenVoices(elevenKeys).catch(() => []) : [];
        resolvedNarrator = elevenHook.pickDefaultVoiceForNiche(resolvedNicheId, cachedVoices).voice_id;
      }
    }
    const info = await documentaryFactory.produceDocumentary({
      topic: topic || storyText.slice(0, 90),
      lang,
      channel,
      nicheId: resolvedNicheId,
      targetAccount: targetAccountObj ? targetAccountObj.key : targetAccountRaw,
      channelRecLabel: targetAccountObj ? targetAccountObj.name : undefined,
      cameraPrompt: String(req.body?.camera_prompt || req.body?.cameraPrompt || '').trim(),
      allowVariableScenes: req.body?.allow_variable_scenes === true || (Array.isArray(scriptScenes) && scriptScenes.length > 5) || undefined,
      storyText,
      scriptScenes,
      openingText: String(req.body?.opening_text || req.body?.openingText || '').trim(),
      musicMood: String(req.body?.music_mood || ''),
      redditId: String(req.body?.reddit_id || req.body?.redditId || '').trim(),
      geminiKey: String(req.body?.gemini_api_key || req.body?.geminiApiKey || '').trim(),
      geminiKeys: Array.isArray(req.body?.gemini_api_keys) ? req.body.gemini_api_keys : [],
      directorGeminiKey: directorGeminiKeys[0] || '',
      directorGeminiKeys,
      elevenKey: elevenKeys[0] || '',
      elevenKeys,
      narrator: resolvedNarrator,
      voiceSettings: brandNarration ? brandNarration.voiceSettings : null,
      ttsModel: brandNarration ? brandNarration.modelId : requestedTtsModel,
      authorDraft: authorDraft,
      variationSeed: String(req.body?.variation_seed || req.body?.variationSeed || '').trim(),
      renderMode: String(req.body?.render_mode || req.body?.renderMode || 'remotion_v2').trim(),
      visualStoryboard: req.body?.visual_storyboard === true ? true : (req.body?.visual_storyboard === false ? false : undefined),
      storyboard: (req.body?.storyboard && Array.isArray(req.body.storyboard.blocks) && req.body.storyboard.blocks.length) ? req.body.storyboard : undefined,
      voiceTempoPlan: req.body?.voice_tempo_plan === true ? true : (req.body?.voice_tempo_plan === false ? false : undefined),
      voiceTempoPlanData: (req.body?.voice_tempo_plan_data && Array.isArray(req.body.voice_tempo_plan_data.segments) && req.body.voice_tempo_plan_data.segments.length) ? req.body.voice_tempo_plan_data : undefined,
      jobDir: req.body?.job_dir ? path.join(JOBS_ROOT, path.basename(String(req.body.job_dir))) : undefined,
      fromStage: req.body?.from_stage || undefined,
      onlyScene: Number.isInteger(req.body?.scene) ? req.body.scene : undefined,
      ffmpegPath: 'ffmpeg',
      ffprobePath: 'ffprobe',
      outFile
    });
    producedOk = true;
    const wantFrame = req.body?.frame_after === true && Array.isArray(scriptScenes);
    const hasEmbeddedCover = Boolean(info && info.profile_cover && info.profile_cover.embedded_in_video);
    if (!wantFrame) {
      writeDocActive({ stage: 'metadata', state: 'done', outPath: outFile });
      telemetry.finishJob({ ok: true, outPath: outFile });
      return res.json({
        ok: true,
        savedTo: docDir,
        file: path.basename(outFile),
        absPath: outFile,
        embeddedCover: hasEmbeddedCover,
        coverOffsetSec: 0.1,
        variation: info && info.variation ? info.variation : null,
        documentary: info
      });
    }
    writeDocActive({ stage: 'frame', state: 'running', outPath: '' });
    telemetry.update({ stage: 'frame', label: 'Klasöre kaydediliyor ve kapak ayarlanıyor', percent: 99 });
    const framed = await frameReelToBrand(
      outFile,
      targetAccountObj ? targetAccountObj.key : normBrand(req.body?.brand || channel),
      req.body?.hook_text,
      req.body?.caption_text,
      resolvedNicheId || channel
    );
    try { fs.unlinkSync(outFile); } catch {}
    writeDocActive({ stage: 'frame', state: 'done', outPath: framed.absPath });
    telemetry.finishJob({ ok: true, outPath: framed.absPath });
    return res.json({
      ok: true,
      framed: true,
      savedTo: framed.savedTo,
      file: framed.file,
      absPath: framed.absPath,
      embeddedCover: hasEmbeddedCover,
      coverOffsetSec: 0.1,
      variation: info && info.variation ? info.variation : null,
      documentary: info
    });
  } catch (e) {
    if (!producedOk) {
      try { if (fs.existsSync(outFile)) fs.unlinkSync(outFile); } catch {}
    }
    const errMsg = (e && e.message) ? e.message : String(e);
    telemetry.finishJob({ ok: false, error: errMsg });
    const code = e && e.statusCode ? e.statusCode : 500;
    return res.status(code).json({ error: errMsg });
  } finally {
    __docInProgress = false;
  }
});

app.post('/documentary-resume', async (req, res) => {
  res.setTimeout(90 * 60 * 1000);
  const id = path.basename(String(req.body?.job || ''));
  if (!/^[A-Za-z0-9_-]+$/.test(id)) return res.status(400).json({ error: 'İş adı geçersiz.' });
  const dir = path.join(JOBS_ROOT, id);
  const topicFile = path.join(dir, 'topic.json');
  if (!fs.existsSync(topicFile)) return res.status(404).json({ error: 'İş bulunamadı.' });
  if (__docInProgress) return res.status(409).json({ error: 'Bir belgesel zaten üretiliyor.' });
  const topicInfo = JSON.parse(fs.readFileSync(topicFile, 'utf8'));
  const scene = Number.isInteger(req.body?.scene) ? req.body.scene : undefined;
  __docInProgress = true;
  const outFile = path.join(getMixDir(), `${id}.mp4`);
  try {
    const resumeDirectorKeys = docKeys.resolveDirectorGeminiKeys(
      req.body?.director_gemini_api_key || req.body?.directorGeminiKey,
      req.body?.director_gemini_api_keys || req.body?.directorGeminiKeys
    );
    const info = await documentaryFactory.produceDocumentary({
      topic: topicInfo.topic,
      lang: topicInfo.lang,
      channel: topicInfo.channel,
      redditId: topicInfo.reddit && topicInfo.reddit.id,
      geminiKey: String(req.body?.gemini_api_key || '').trim(),
      directorGeminiKey: resumeDirectorKeys[0] || '',
      directorGeminiKeys: resumeDirectorKeys,
      elevenKey: docKeys.resolveElevenKey(''),
      narrator: String(req.body?.voice_id || 'pNInz6obpgDQGcFmaJgB'),
      renderMode: String(req.body?.render_mode || req.body?.renderMode || 'remotion_v2').trim(),
      ffmpegPath: 'ffmpeg',
      ffprobePath: 'ffprobe',
      outFile,
      jobDir: dir,
      fromStage: scene == null ? String(req.body?.stage || 'script') : 'images',
      onlyScene: scene
    });
    return res.json({ ok: true, absPath: outFile, documentary: info });
  } catch (err) {
    const code = err && err.statusCode ? err.statusCode : 500;
    return res.status(code).json({ error: err && err.message ? err.message : 'İş sürdürülemedi.' });
  } finally {
    __docInProgress = false;
  }
});

app.post('/crush', async (req, res) => {
  const url = req.body?.url || req.query?.url;
  const brand = normBrand(req.body?.brand || req.query?.brand || 'terapi');
  const manualBlurRectsBody = crush.parseManualBlurRectsInput(
    req.body?.manual_blur_rects ?? req.body?.manualBlurRects ?? []
  );
  const manualCropRect720 = crush.parseManualCropRectInput(
    req.body?.manual_crop_rect_720 ?? req.body?.manualCropRect720 ?? req.body?.manual_crop_rect ?? req.body?.manualCropRect ?? null
  );
  const manualReelsCropYNudgePx = crush.parseManualReelsCropYNudgePx(
    req.body?.manual_reels_crop_y_nudge_px ?? req.body?.manualReelsCropYNudgePx
  );
  const manualReelsWindowShiftYPx = crush.parseManualReelsWindowShiftYPx(
    req.body?.manual_reels_window_shift_y_px ?? req.body?.manualReelsWindowShiftYPx
  );
  const manualReelsHookXOff = crush.parseManualReelsHookOffsetPx(
    req.body?.manual_reels_hook_x_offset_px ?? req.body?.manualReelsHookXOffsetPx
  );
  const manualReelsHookYOff = crush.parseManualReelsHookOffsetPx(
    req.body?.manual_reels_hook_y_offset_px ?? req.body?.manualReelsHookYOffsetPx
  );
  const manualStartSecRaw = Number(req.body?.manual_start_sec ?? req.body?.manualStartSec ?? 0);
  const manualStartSec = Number.isFinite(manualStartSecRaw) ? Math.max(0, manualStartSecRaw) : 0;
  const manualHookTextRaw = String(req.body?.hook_text ?? req.body?.manual_hook_text ?? '').trim();
  const manualCaptionRaw = String(req.body?.caption_text ?? req.body?.manual_caption ?? '').replace(/\s+/g, ' ').trim();
  const localPathRaw = String(req.body?.local_path || req.body?.localPath || '').trim();
  let localPath = '';
  if (localPathRaw) {
    const resolved = path.resolve(localPathRaw);
    if (!fs.existsSync(resolved) || !fs.statSync(resolved).isFile()) {
      return res.status(400).json({ error: 'Yerel video bulunamadı.' });
    }
    const ext = path.extname(resolved).toLowerCase();
    if (!['.mp4', '.mov', '.webm', '.mkv', '.m4v'].includes(ext)) {
      return res.status(400).json({ error: 'Video dosyası seç (.mp4, .mov, .webm, .mkv).' });
    }
    localPath = resolved;
  }
  if (!url && !localPath) return res.status(400).json({ error: 'Yerel video seç. Mix klasöründen bir dosya veya bilgisayarından bir video.' });
  let crushDurCap = localPath ? 600 : 60;

  // Aynı video için paralel/çift tıklama koruması:
  const crushKey = `${brand}::${localPath || String(url).trim()}`;
  const now = Date.now();
  const prev = __crushInProgress.get(crushKey);
  if (prev && (now - prev) < 10 * 60 * 1000) {
    return res.status(409).json({ error: 'Bu video zaten işleniyor, lütfen mevcut işlem bitene kadar bekle.' });
  }
  __crushInProgress.set(crushKey, now);
  let __crushLockReleased = false;
  const releaseCrushLock = () => {
    if (__crushLockReleased) return;
    __crushLockReleased = true;
    try { __crushInProgress.delete(crushKey); } catch {}
  };
  res.on('close', releaseCrushLock);
  res.on('finish', releaseCrushLock);

  const brandDir = getBrandDir(brand);
  fs.mkdirSync(brandDir, { recursive: true });

  const hasYtDlp = localPath ? true : await existsOnPath('yt-dlp');
  if (!localPath && !hasYtDlp) return res.status(500).json({ error: 'yt-dlp bulunamadı. Önce bilgisayara yt-dlp kur.' });

  const hasFfmpeg = await existsOnPath('ffmpeg');
  const hasFfprobe = await existsOnPath('ffprobe');
  if (!hasFfmpeg || !hasFfprobe) return res.status(500).json({ error: 'ffmpeg/ffprobe bulunamadı. Önce bilgisayara ffmpeg kur.' });

  const frameOnly = req.body?.frame_only === true || req.body?.frameOnly === true;
  const wmFile = crushWatermarkPngPath(brand);
  if (!frameOnly && !fs.existsSync(wmFile)) return res.status(500).json({ error: 'Watermark dosyası yok (public/watermark-*.png).' });

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'va-local-crush-'));
  const inTpl = path.join(tmpDir, 'in.%(ext)s');
  // outFile will be decided after caption/hashtags are known.
  let outFile = path.join(brandDir, `crushed_${brand}_9x16_${Date.now()}.mp4`);

  try {
    let metaDur = null;
    let metaTitle = '';
    let titleIsListicle = false;
    let inFile = '';
    if (localPath) {
      metaTitle = path.basename(localPath, path.extname(localPath));
      titleIsListicle = guessListicleFromTitle(metaTitle);
      inFile = localPath;
    } else {
    metaDur = await ytDlpGetDurationSec(url);
    metaTitle = await ytDlpGetTitle(url).catch(() => '');
    titleIsListicle = guessListicleFromTitle(metaTitle);
    if (metaDur && metaDur > 60) {
      return res.status(400).json({ error: `Bu araç sadece 60 saniye altı videolarda çalışır. Video süresi: ${Math.round(metaDur)}s` });
    }
    // İndirme kodu baştan: ana sayfadaki indir mantığı (finite MP4 A+V).
    // Download-sections gibi kesme işlerini burada yapmıyoruz; kesmeyi ffmpeg processing tarafında outDur ile garanti ediyoruz.
    const dlTimeoutMs = Math.round(clamp(((metaDur || 20) * 8000) + 60_000, 90_000, 3 * 60 * 1000));

    const buildCrushDlArgs = (youtubeExtractorSuffix) => {
      const client = youtubeExtractorSuffix || 'default,-android_vr';
      return [
        '--no-playlist',
        '--newline',
        '--no-part',
        '--no-mtime',
        ...YTDLP_NET_ARGS,
        '--extractor-args', `youtube:player_client=${client}`,
        '--match-filter', '!is_live',
        '--merge-output-format', 'mp4',
        '-f',
        YTDLP_FAST_FORMAT,
        '-o',
        inTpl,
        ...ytdlpCookieCliArgs(),
        url
      ];
    };

    const dlArgs = buildCrushDlArgs(null);
    try {
      await run(YTDLP_BIN, dlArgs, { timeoutMs: dlTimeoutMs });
    } catch (e0) {
      const msg0 = String((e0 && e0.message) || e0 || '');

      // Video kaldırıldı / erişilemiyor: retry yapma, net hata dön.
      if (/video unavailable|removed by the uploader|this video has been removed|private video|does not exist/i.test(msg0)) {
        return res.status(404).json({
          error:
            'Video indirilemiyor: video kaldırılmış/erişilemiyor (YouTube). Başka video deneyin.',
          detail: msg0.slice(0, 800)
        });
      }

      if (isYoutubeAgeSignInError(msg0)) {
        return res.status(400).json({
          error: 'Bu video yaş kısıtlı veya oturum istiyor; Telif Ezici bu videoları işlemez. Sitede yaş kısıtlı Shorts listelenmez.'
        });
      }
      // Rate limit: retry yerine net 429 dön (kullanıcı beklesin).
      if (/http error 429|too many requests/i.test(msg0)) {
        return res.status(429).json({
          error:
            'YouTube 429 (Too Many Requests): çok hızlı istek atıldığı için geçici engel. 10-30 dk bekleyip tekrar dene. ' +
            'Devam ederse: farklı ağ/IP dene veya cookies-from-browser ile girişli çerez kullan.',
          detail: msg0.slice(0, 800)
        });
      }
      if (/did not get any data blocks|unable to download video data|http error 403|http error 416|http error 429|po token|403 forbidden/i.test(msg0)) {
        const dlArgsFallback = buildCrushDlArgs('tv,web_safari,mweb');
        console.log('[yt-dlp retry] İlk deneme başarısız, tv/web istemcisiyle yeniden deneniyor...');
        await run(YTDLP_BIN, dlArgsFallback, { timeoutMs: dlTimeoutMs });
      } else {
        throw e0;
      }
    }

    inFile = pickNewestFile(tmpDir);
    if (!inFile) return res.status(500).json({ error: 'İndirilen dosya bulunamadı' });
    }

    const hasVideo = await probeHasVideo(inFile);
    if (!hasVideo) {
      return res.status(500).json({
        error: 'Seçilen dosyada video akışı yok.'
      });
    }

    if (localPath) {
      const cleanSrc = path.join(tmpDir, 'clean_src.mp4');
      console.log('[crush] yerel kaynak tek renk uzayına çevriliyor');
      await normalizeLocalCrushSource(inFile, cleanSrc);
      inFile = cleanSrc;
    }

    const streamDur = await probeVideoDurationSec(inFile).catch(() => null);
    const formatDur = await probeDurationSec(inFile).catch(() => null);
    const sane = (n) => Number.isFinite(n) && n > 0.2 && n <= crushDurCap + 0.05;
    const probedDur = (sane(streamDur) && sane(formatDur))
      ? Math.max(streamDur, formatDur)
      : (sane(formatDur) ? formatDur : (sane(streamDur) ? streamDur : null));
    const rawDur = Number(metaDur || probedDur || 0);
    if (rawDur > crushDurCap) {
      return res.status(400).json({
        error: `Bu video ${crushDurCap} saniyeden uzun (${Math.round(rawDur)}s).`
      });
    }
    const inDur = clamp(rawDur || 20, 1, crushDurCap);
    const outW = 1080;
    const outH = 1920;
    const hasAudio = await probeHasAudio(inFile);
    const musicFile = frameOnly ? null : crush.pickRandomMusicFile(PUBLIC_DIR, brand);
    const cache = loadDirectorCache();
    const titleHook = buildHookFromTitle({ title: metaTitle, isListicle: titleIsListicle });
    const fallbackCaptionBits = splitCaptionPayload(
      buildFallbackCaptionFromTitle(metaTitle || fallbackCaptionForBrand(brand), titleIsListicle)
    );
    let finalCaption = stripBannedCaptionPhrases(
      toSingleSentenceCaption(fallbackCaptionBits.caption || fallbackCaptionForBrand(brand))
    );
    if (manualCaptionRaw) finalCaption = manualCaptionRaw;
    const recentHooksForGemini = (cache.hooks || []).slice(-12);
    const hookGemCtx = { caption: finalCaption, recentHooks: recentHooksForGemini };
    const emojiPool = loadCrushEmojiPool();
    const reelsEmojiBrand = normBrand(brand) === 'terapi' || normBrand(brand) === 'umut';
    const isLabBrand = normBrand(brand) === 'terapi' || normBrand(brand) === 'umut' || normBrand(brand) === 'kaos';
    let gemHook = '';
    const gemKeyFromReq = String(req.body?.gemini_api_key ?? req.body?.geminiApiKey ?? '').trim();
    const gemKeyEnv = String(process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').trim();
    const gemKey = gemKeyFromReq || gemKeyEnv;
    const gemKeySource = gemKeyFromReq ? 'request' : (gemKeyEnv ? 'env' : 'missing');
    const gemKeyFp = gemKey
      ? crypto.createHash('sha256').update(gemKey).digest('hex').slice(0, 10)
      : null;
    const gemModelFromReq = normalizeGeminiModelName(req.body?.gemini_model ?? req.body?.geminiModel ?? '');
    const gemModelDefault = normalizeGeminiModelName(process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite');
    let gemModel = gemModelFromReq || gemModelDefault || 'gemini-3.5-flash-lite';
    const mustUseGeminiHook = !manualHookTextRaw && isLabBrand;
    let geminiErr = null;
    const vertexSaPath = resolveVertexServiceAccountPath();
    const vertexLocationReq = String(req.body?.vertex_location ?? req.body?.vertexLocation ?? '').trim();
    const vertexLocationEnv = String(process.env.VERTEX_LOCATION || '').trim();
    const vertexLocation = (vertexLocationReq || vertexLocationEnv || 'us-central1').trim();
    const preferVertex = true; // Vertex uses Cloud Billing; avoids AI Studio prepay issues.
    const isModelNotFound = (e) => {
      const msg = String((e && e.message) || '');
      const sc = Number(e && e.statusCode);
      return (sc === 404) && /model[s]?\/.+?is not found|not supported for generatecontent/i.test(msg.toLowerCase());
    };
    const isGeminiDemand = (e) => {
      const msg = String((e && e.message) || '');
      const sc = Number(e && (e.statusCode || e.code));
      if (/quota|free_tier|exceeded your current quota/i.test(msg) && !/high demand|spikes in demand/i.test(msg)) return false;
      return sc === 500 || sc === 502 || sc === 503 || sc === 504
        || /high demand|spikes in demand|try again later|unavailable|overloaded|currently experiencing/i.test(msg);
    };
    if (!manualHookTextRaw && metaTitle && isLabBrand) {
      try {
        const frameFile = path.join(tmpDir, 'gem_frame.png');
        const audioFile = path.join(tmpDir, 'gem_audio.wav');
        const tSec = Math.min(2.0, Math.max(0.35, inDur * 0.25));
        await ffmpegExtractFrame(inFile, frameFile, tSec, 'ffmpeg').catch(() => {});
        await ffmpegExtractAudioPreview(inFile, audioFile, 6, 'ffmpeg').catch(() => {});
        const media = { framePng: frameFile, audioWav: audioFile };

        if (preferVertex && vertexSaPath) {
          const isVertexModelNotFound = (err) => {
            const sc = Number(err && err.statusCode);
            const m = String((err && err.message) || '');
            return sc === 404 && /publisher model.*was not found|does not have access|model versions/i.test(m.toLowerCase());
          };
          const vertexLocationCandidates = [
            vertexLocationReq,
            vertexLocationEnv,
            vertexLocation,
            'us-east1',
            'us-central1',
            'europe-west4',
            'us-west1',
            'europe-west1'
          ].map((x) => String(x || '').trim()).filter(Boolean);
          const uniqLoc = [];
          const seenLoc = new Set();
          for (const l of vertexLocationCandidates) {
            const k = l.toLowerCase();
            if (seenLoc.has(k)) continue;
            seenLoc.add(k);
            uniqLoc.push(l);
          }
          const vertexModelCandidates = [
            'gemini-3.5-flash-lite',
            String(gemModel || '').trim(),
            'gemini-3.6-flash',
            'gemini-3.8-flash',
            'gemini-2.0-flash',
            'gemini-1.5-flash',
            'gemini-1.5-pro'
          ].filter(Boolean).map(normalizeGeminiModelName);
          const uniqModels = [];
          const seenModels = new Set();
          for (const m of vertexModelCandidates) {
            const k = String(m).toLowerCase();
            if (!k || seenModels.has(k)) continue;
            seenModels.add(k);
            uniqModels.push(m);
          }
          let lastErr = null;
          let usedModel = '';
          let usedLoc = '';
          const listInfoByLoc = [];
          outer:
          for (const loc of uniqLoc) {
            usedLoc = loc;
            // First: list publisher models in this location (tells us if project has access at all)
            let listed = [];
            try {
              listed = await listVertexPublisherModels({ saPath: vertexSaPath, location: loc, pageSize: 200 });
              const gemCount = listed.filter((id) => /^gemini-/i.test(id)).length;
              listInfoByLoc.push({ loc, ok: true, total: listed.length, gemini: gemCount });
            } catch (listErr) {
              listInfoByLoc.push({
                loc,
                ok: false,
                statusCode: listErr && listErr.statusCode ? listErr.statusCode : null,
                message: String((listErr && listErr.message) || listErr || '').slice(0, 240)
              });
              lastErr = listErr;
              continue;
            }

            // Prefer known candidates (filtered to those that exist in list if list is non-empty)
            const listedSet = new Set((listed || []).map((x) => String(x).toLowerCase()));
            const candidates = (listed && listed.length)
              ? uniqModels.filter((m) => listedSet.has(String(m).toLowerCase()))
              : uniqModels;

            for (const cand of candidates) {
              usedModel = cand;
              try {
                const vr = await fetchVertexHookEnglish({
                  saPath: vertexSaPath,
                  location: loc,
                  model: cand,
                  title: metaTitle,
                  brand,
                  emojiPool,
                  media,
                  caption: finalCaption,
                  recentHooks: recentHooksForGemini
                });
                gemHook = isRepetitiveTemplateHook(vr.hook) ? '' : vr.hook;
                gemModel = vr.model || cand;
                lastErr = null;
                if (gemHook) break outer;
              } catch (ex) {
                lastErr = ex;
                if (!isVertexModelNotFound(ex)) break;
              }
            }

            // As a last attempt in this location: try top-listed Gemini models by heuristic
            const picks = (listed || [])
              .filter((id) => /^gemini-/i.test(id))
              .sort((a, b) => {
                const A = a.toLowerCase();
                const B = b.toLowerCase();
                const score = (x) =>
                  (x.includes('2.0') ? 30 : 0) +
                  (x.includes('2.5') ? 25 : 0) +
                  (x.includes('flash') ? 20 : 0) +
                  (x.includes('pro') ? 10 : 0) +
                  (/-00\d$/.test(x) ? 5 : 0);
                return score(B) - score(A);
              })
              .slice(0, 8);
            for (const cand of picks) {
              usedModel = cand;
              try {
                const vr = await fetchVertexHookEnglish({
                  saPath: vertexSaPath,
                  location: loc,
                  model: cand,
                  title: metaTitle,
                  brand,
                  emojiPool,
                  media,
                  caption: finalCaption,
                  recentHooks: recentHooksForGemini
                });
                gemHook = isRepetitiveTemplateHook(vr.hook) ? '' : vr.hook;
                gemModel = vr.model || cand;
                lastErr = null;
                if (gemHook) break outer;
              } catch (ex2) {
                lastErr = ex2;
                if (!isVertexModelNotFound(ex2)) break;
              }
            }
          }
          if (lastErr) {
            const allNoAccess = listInfoByLoc.length && listInfoByLoc.every((x) => x.ok && x.total === 0);
            if (allNoAccess) {
              const e = new Error(
                'Vertex: Bu projede Publisher modelleri listelenemiyor/boş. ' +
                'Çözüm: Vertex AI API etkin mi + service account "Vertex AI User" rolü var mı + proje GenAI erişimi açık mı kontrol et.'
              );
              e.statusCode = 403;
              e.model = usedModel || gemModel;
              e.triedLocations = uniqLoc;
              e.triedModels = uniqModels;
              e.listInfoByLoc = listInfoByLoc;
              throw e;
            }
            throw Object.assign(lastErr, {
              triedModels: uniqModels,
              triedLocations: uniqLoc,
              model: usedModel,
              location: usedLoc,
              listInfoByLoc
            });
          }
        } else {
          if (!gemKey) throw Object.assign(new Error('Gemini API key yok (GEMINI_API_KEY).'), { statusCode: 401, model: gemModel });
          gemHook = await fetchGeminiHookEnglish(gemKey, metaTitle, brand, emojiPool, media, gemModel, hookGemCtx);
          if (isRepetitiveTemplateHook(gemHook)) gemHook = '';
        }
      } catch (e) {
        // If the requested model is not available for v1beta generateContent, retry once with a known-good model.
        if (!preferVertex && isModelNotFound(e) && gemModel !== 'gemini-2.0-flash') {
          try {
            gemModel = 'gemini-2.0-flash';
            gemHook = await fetchGeminiHookEnglish(gemKey, metaTitle, brand, emojiPool, {
              framePng: path.join(tmpDir, 'gem_frame.png'),
              audioWav: path.join(tmpDir, 'gem_audio.wav')
            }, gemModel, hookGemCtx);
            if (isRepetitiveTemplateHook(gemHook)) gemHook = '';
            e = null;
          } catch (e2) {
            e = e2;
          }
        }
        if (e && !preferVertex && isGeminiDemand(e)) {
          const backups = ['gemini-3.6-flash', 'gemini-3.8-flash', 'gemini-2.0-flash'].filter((name) => name !== gemModel);
          for (const name of backups) {
            try {
              gemModel = name;
              gemHook = await fetchGeminiHookEnglish(gemKey, metaTitle, brand, emojiPool, {
                framePng: path.join(tmpDir, 'gem_frame.png'),
                audioWav: path.join(tmpDir, 'gem_audio.wav')
              }, gemModel, hookGemCtx);
              if (isRepetitiveTemplateHook(gemHook)) gemHook = '';
              e = null;
              if (gemHook) break;
            } catch (e2) {
              e = e2;
              if (!isGeminiDemand(e2) && !isModelNotFound(e2)) break;
            }
          }
        }
        if (e && isGeminiDemand(e)) {
          e = Object.assign(new Error('Gemini şu an yoğun. Birkaç saniye sonra tekrar dene.'), { statusCode: 503, model: gemModel });
        }
        if (!e && gemHook && gemHook.length >= 6) {
          // recovered via fallback model
        } else {
        geminiErr = {
          message: (e && e.message) ? String(e.message) : String(e),
          statusCode: (e && (e.statusCode || e.code)) ? (e.statusCode || e.code) : null,
          model: (e && e.model) ? String(e.model) : gemModel,
          keySource: gemKeySource,
          keyFp: gemKeyFp,
            apiError: (e && e.geminiError) ? e.geminiError : (e && e.parsed) ? e.parsed : null,
            provider: (preferVertex && vertexSaPath) ? 'vertex' : 'ai_studio',
            vertex: vertexSaPath ? { location: vertexLocation, sa: path.basename(vertexSaPath) } : null,
            triedModels: (e && e.triedModels) ? e.triedModels : null,
            triedLocations: (e && e.triedLocations) ? e.triedLocations : null,
            listInfoByLoc: (e && e.listInfoByLoc) ? e.listInfoByLoc : null,
            request: (e && e.request) ? e.request : null,
            contentType: (e && e.contentType) ? e.contentType : null
        };
        console.warn('[gemini hook]', geminiErr);
        }
      }
    }
    // Gemini zorunlu ama boş/şablon hook geldiyse caption tabanlı çeşitli kalıba düş.
    if (mustUseGeminiHook && (!gemHook || gemHook.length < 6)) {
      const varied = buildVariedHookFromCaption(finalCaption, cache);
      if (varied && varied.length >= 6) gemHook = varied;
    }
    if (mustUseGeminiHook && (!metaTitle || !gemHook || gemHook.length < 6)) {
      return res.status(502).json({
        ok: false,
        error: !metaTitle
          ? 'Video title alınamadı; hook üretimi yapılamadı.'
          : 'Gemini hook üretimi başarısız oldu. Video render edilmedi.',
        gemini: geminiErr || {
          message: 'Gemini hook empty',
          statusCode: null,
          model: gemModel,
          keySource: gemKeySource,
          keyFp: gemKeyFp,
          provider: (preferVertex && vertexSaPath) ? 'vertex' : 'ai_studio',
          vertex: vertexSaPath ? { location: vertexLocation, sa: path.basename(vertexSaPath) } : null
        }
      });
    }
    // Caption-first hook: Gemini + varied local patterns (never "Watch this ranked …")
    const captionHookSeed = buildVariedHookFromCaption(finalCaption, cache);
    if (gemHook && isRepetitiveTemplateHook(gemHook)) gemHook = '';
    const seed =
      manualHookTextRaw
        ? manualHookTextRaw
        : gemHook && gemHook.length > 8
          ? gemHook
          : (captionHookSeed || buildVariedHookFromCaption(finalCaption, cache) || titleHook || fallbackHookTextForBrand(brand));
    // Hook için listicle/ranked sinyalini tamamen yok say (Best one is #1 vb. istemiyoruz)
    const hookCore = manualHookTextRaw
      ? manualHookTextRaw.replace(/\n/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120)
      : splitHookTwoLines(makeUniqueHook(brand, seed, cache, false), {
          titleHint: metaTitle || '',
          forReels: reelsEmojiBrand
        });
    let hookText =
      manualHookTextRaw
        ? hookCore
        : reelsEmojiBrand
          ? ensureHookUsesPoolEmoji(hookCore, emojiPool)
          : hookCore;
    hookText = stripBannedHookWords(hookText);
    // Avoid half-sentences like "Dad tries to"
    if (!manualHookTextRaw && (isDanglingHookFragment(hookText) || isRepetitiveTemplateHook(hookText))) {
      const better = buildVariedHookFromCaption(finalCaption, cache) || fallbackHookTextForBrand(brand);
      hookText = reelsEmojiBrand ? ensureHookUsesPoolEmoji(better, emojiPool) : better;
      hookText = stripBannedHookWords(hookText) || better;
    }
    // If stripping "ignore" makes it too short, fall back to a safe brand hook.
    if (!hookText || hookText.length < 6) {
        const fb = fallbackHookTextForBrand(brand);
      hookText = reelsEmojiBrand ? ensureHookUsesPoolEmoji(fb, emojiPool) : fb;
      hookText = stripBannedHookWords(hookText) || fb;
    }
    const hook = { text: hookText, bannerY: 0, y: 95, boxOpacity: 1, color: null };
    const finalHashtags = ensureHashtagPack(brand, hookText, fallbackCaptionBits.hashtags);
    rememberUsed(cache, 'hooks', hookText);
    rememberUsed(cache, 'captions', finalCaption);
    saveDirectorCache(cache);

    // Caption kutusu doluysa dosya adı odur. Boşsa eski caption + hashtag adı kalır.
    const filenameBaseRaw = manualCaptionRaw
      ? (captionAsFileStem(manualCaptionRaw) || manualCaptionRaw)
      : [finalCaption, (finalHashtags || []).join(' ')].filter(Boolean).join(' ').trim();
    const filenameBase = (safeName(filenameBaseRaw || `crushed_${brand}_9x16_${Date.now()}`).replace(/[. ]+$/g, '') || `crushed_${brand}_9x16_${Date.now()}`);
    const desired = path.join(brandDir, filenameBase.endsWith('.mp4') ? filenameBase : (filenameBase + '.mp4'));
    if (!fs.existsSync(desired)) {
      outFile = desired;
    } else {
      const stem = filenameBase.replace(/\.mp4$/i, '');
      outFile = path.join(brandDir, safeName(stem).slice(0, 160) + `_${Date.now()}.mp4`);
    }

    const coverBox = null;

    const runFfmpeg = async (plan) => {
      await run('ffmpeg', [...plan.ffmpegArgsTail, outFile], { timeoutMs: 8 * 60 * 1000 });
    };

    const renderPlanWithFallback = async (currentPlan) => {
      try {
        await runFfmpeg(currentPlan);
        return currentPlan;
      } catch (e1) {
        const msg = String((e1 && e1.message) || e1);
        if (/rubberband|No such filter|not found|Invalid argument/i.test(msg)) {
          const retryPlan = await crush.buildCrushRenderPlan({
            inFile,
            wmFile,
            frameOnly,
            musicFile,
            brand,
            outW,
            outH,
            sourceDurSec: inDur,
            maxDurationSec: crushDurCap,
            hook,
            coverBox,
            manual_blur_rects: manualBlurRectsBody,
          manual_crop_rect_720: manualCropRect720,
            manual_reels_crop_y_nudge_px: manualReelsCropYNudgePx,
            manual_reels_window_shift_y_px: manualReelsWindowShiftYPx,
            manual_reels_hook_x_offset_px: manualReelsHookXOff,
            manual_reels_hook_y_offset_px: manualReelsHookYOff,
            manual_start_sec: manualStartSec,
            manualBlurRefW: crush.MANUAL_BLUR_REF_W,
            manualBlurRefH: crush.MANUAL_BLUR_REF_H,
            hasAudio,
            ffmpegPath: 'ffmpeg',
            ffprobePath: 'ffprobe',
            useRubberband: false,
            meme_windows: memeWindows,
            tmpDir
          });
          await runFfmpeg(retryPlan);
          return retryPlan;
        }
        throw e1;
      }
    };

    const memeWindows = readCompilationMemeWindows(localPath);
    let plan = await crush.buildCrushRenderPlan({
      inFile,
      wmFile,
      frameOnly,
      musicFile,
      brand,
      outW,
      outH,
      sourceDurSec: inDur,
      maxDurationSec: crushDurCap,
      hook,
      coverBox,
      manual_blur_rects: manualBlurRectsBody,
      manual_crop_rect_720: manualCropRect720,
      manual_reels_crop_y_nudge_px: manualReelsCropYNudgePx,
      manual_reels_window_shift_y_px: manualReelsWindowShiftYPx,
      manual_reels_hook_x_offset_px: manualReelsHookXOff,
      manual_reels_hook_y_offset_px: manualReelsHookYOff,
      manual_start_sec: manualStartSec,
      manualBlurRefW: crush.MANUAL_BLUR_REF_W,
      manualBlurRefH: crush.MANUAL_BLUR_REF_H,
      meme_windows: memeWindows,
      hasAudio,
      ffmpegPath: 'ffmpeg',
      ffprobePath: 'ffprobe',
      useRubberband: true,
      tmpDir
    });
    plan = await renderPlanWithFallback(plan);

    const verify = await crush.selfCheckCrushOutput('ffmpeg', 'ffprobe', outFile);

    let hookPublish = { ok: false, skipped: true, reason: 'Çıkış doğrulanamadı.' };
    if (verify && verify.ok) {
      try {
        hookPublish = await publishQueue.finishHookedPublish({
          videoPath: outFile,
          hookText: hook && hook.text ? hook.text : '',
          caption: filenameBaseRaw
        });
      } catch (hookErr) {
        hookPublish = { ok: false, error: (hookErr && hookErr.message) ? hookErr.message : String(hookErr) };
        console.warn('[hook-publish]', hookPublish.error);
      }
    }

    return res.json({
      ok: true,
      savedTo: brandDir,
      file: path.basename(outFile),
      settings: { ...plan.debug },
      verify,
      manualBlurRects: manualBlurRectsBody,
      manualReelsCropYNudgePx,
      manualReelsWindowShiftYPx,
      director: {
        ok: true,
        caption: finalCaption || '',
        hashtags: finalHashtags && finalHashtags.length ? finalHashtags : [],
        hookText: hook && hook.text ? hook.text : ''
      },
      musicDir: crush.getCrushMusicDir(PUBLIC_DIR, brand),
      musicHint:
        crush.listMusicFiles(crush.getCrushMusicDir(PUBLIC_DIR, brand)).length < 1
          ? 'BGM yok: public/audio/crush/<konsept>/ içine lisanslı .mp3/.m4a ekleyin (README).'
          : null,
      hookPublish
    });
  } catch (e) {
    return res.status(500).json({ error: (e && e.message) ? e.message : String(e) });
  } finally {
    try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch {}
    releaseCrushLock();
  }
});

app.get('/wikipedia/page', async (req, res) => {
  try {
    const input = req.query.url || req.query.title || req.query.page;
    return res.json(await wikiPages.fetchWikipedia(input));
  } catch (e) {
    return res.status(e && e.statusCode ? e.statusCode : 500).json({ error: (e && e.message) ? e.message : 'Wikipedia okunamadı.' });
  }
});

app.post('/wikipedia/person', async (req, res) => {
  try {
    const body = req.body || {};
    return res.json(await wikiPages.fetchPersonSummary(body.title || body.url || body.page));
  } catch (e) {
    return res.status(e && e.statusCode ? e.statusCode : 500).json({ error: (e && e.message) ? e.message : 'Kişi sayfası okunamadı.' });
  }
});

app.post('/wikipedia/page', async (req, res) => {
  try {
    const body = req.body || {};
    const input = body.url || body.title || body.page;
    return res.json(await wikiPages.fetchWikipedia(input));
  } catch (e) {
    return res.status(e && e.statusCode ? e.statusCode : 500).json({ error: (e && e.message) ? e.message : 'Wikipedia okunamadı.' });
  }
});

app.post('/api/history/fetch', async (req, res) => {
  try {
    const body = req.body || {};
    return res.json(await historyPages.fetchHistoryList(body.url || body.title || body.slug || body.page));
  } catch (e) {
    return res.status(e && e.statusCode ? e.statusCode : 500).json({ error: (e && e.message) ? e.message : 'History.com okunamadı.' });
  }
});

app.post('/api/history/crawl-topic', (req, res) => {
  try {
    const body = req.body || {};
    const job = historyCrawl.startCrawl({
      brand: body.brand || 'therapy',
      topicUrl: body.topicUrl || body.url || '',
      apiKey: body.gemini_api_key || body.geminiApiKey || process.env.GEMINI_API_KEY || ''
    });
    return res.json({ ok: true, jobId: job.id, status: job.status, brand: 'therapy' });
  } catch (e) {
    return res.status(e && e.statusCode ? e.statusCode : 500).json({ error: (e && e.message) ? e.message : 'Tarama başlamadı.' });
  }
});

app.get('/api/history/crawl-status/:jobId', (req, res) => {
  const job = historyCrawl.getJob(req.params.jobId);
  if (!job) return res.status(404).json({ error: 'Tarama bulunamadı.' });
  return res.json(historyCrawl.publicJob(job));
});

app.get('/api/history/summaries', (req, res) => {
  const data = historyCrawl.readStore();
  return res.json({
    ok: true,
    topicUrl: data.topicUrl || '',
    items: (data.items || []).map((item) => ({
      id: item.id,
      name: item.name || '',
      date: item.date || '',
      place: item.place || '',
      summary: item.summary || '',
      url: item.url || '',
      status: item.used ? 'used' : (item.status || 'pending'),
      used: Boolean(item.used),
      error: item.error || '',
      brand: 'therapy'
    }))
  });
});

app.post('/api/history/crawl-used', (req, res) => {
  try {
    return res.json(historyCrawl.markUsed(req.body || {}));
  } catch (e) {
    return res.status(500).json({ error: (e && e.message) ? e.message : 'Durum yazılamadı.' });
  }
});

app.post('/api/history/article', async (req, res) => {
  try {
    const body = req.body || {};
    return res.json(await historyPages.fetchHistoryArticle(body.url || body.title || body.page));
  } catch (e) {
    return res.status(e && e.statusCode ? e.statusCode : 500).json({ error: (e && e.message) ? e.message : 'Makale okunamadı.' });
  }
});

app.get('/wikipedia/used', (req, res) => {
  res.json({ ok: true, open: wikiPages.readOpenPage(), stories: wikiPages.readUsedStories() });
});

app.post('/wikipedia/open', (req, res) => {
  try {
    return res.json(wikiPages.saveOpenPage(req.body?.query || req.body?.url || req.body?.title));
  } catch (e) {
    return res.status(e && e.statusCode ? e.statusCode : 500).json({ error: (e && e.message) ? e.message : 'Link kaydedilemedi.' });
  }
});

app.post('/wikipedia/used', (req, res) => {
  try {
    const body = req.body || {};
    const items = Array.isArray(body.stories) ? body.stories : [body];
    let result = { ok: true, stories: wikiPages.readUsedStories() };
    items.forEach((item) => {
      result = wikiPages.saveUsedStory(item);
    });
    return res.json(result);
  } catch (e) {
    return res.status(e && e.statusCode ? e.statusCode : 500).json({ error: (e && e.message) ? e.message : 'Kayıt yazılamadı.' });
  }
});

if (require.main === module) {
  const server = app.listen(PORT, '127.0.0.1', () => {
    console.log(`Local Downloader running on http://127.0.0.1:${PORT}`);
    console.log('Download dir:', DOWNLOAD_DIR);
    console.log('yt-dlp:', YTDLP_BIN);
    try {
      const folders = socialAccounts.ensureChannelFolders(DOWNLOAD_DIR);
      console.log(`[kanallar] ${folders.length} hesap klasörü ve paylasildi/ alt klasörleri hazır.`);
    } catch {}
    publishQueue.startScheduler({ downloadDir: DOWNLOAD_DIR });
  });
  server.on('error', (err) => {
    logProcessFault('listen', err);
    setTimeout(() => process.exit(1), 300);
  });
  server.requestTimeout = 0;
  server.headersTimeout = 0;
  server.timeout = 0;
}

module.exports = {
  GEMINI_ANALYSIS_PX,
  probeVideoStreamSize,
  ffmpegExtractFrame,
  ffmpegExtractAudioPreview
};

