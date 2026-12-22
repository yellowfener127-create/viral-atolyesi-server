/**
 * Gemini kanca metnini ElevenLabs TTS ile seslendirir ve .mp3 kaydeder.
 * Ana crush akışına bağlı değildir. Çağrı:
 *   const { synthesizeHook } = require('./elevenlabs-hook');
 *   const filePath = await synthesizeHook({ text, voiceId });
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { spawnSync } = require('child_process');

const TTS_URL = 'https://api.elevenlabs.io/v1/text-to-speech';
const OUTPUT_FORMAT = 'mp3_44100_128';
const DEFAULT_MODEL_ID = 'eleven_v3';
const MAX_HOOK_CHARS = 120;

const ALLOWED_V3_AUDIO_TAGS = new Set([
  'curious',
  'excited',
  'amazed',
  'whispers',
  'serious',
  'calm',
  'warm',
  'thoughtful',
  'dramatic',
  'urgent',
  'playful',
  'intrigued',
  'confident',
  'reflective',
  'pauses',
  'short pause',
  'long pause',
  'sighs',
  'inhales',
  'slowly',
  'quietly',
  'emphatic'
]);

function isV3Model(modelId) {
  return String(modelId || '').trim().toLowerCase().includes('v3');
}

function snapV3Stability(raw) {
  const n = Number(raw);
  if (!Number.isFinite(n)) return 0.5;
  if (n < 0.28) return 0.0;
  if (n > 0.78) return 1.0;
  return 0.5;
}

function normalizeVoiceSettingsForModel(settings, modelId) {
  const base = settings && typeof settings === 'object' ? { ...settings } : { ...HOOK_VOICE_SETTINGS };
  if (isV3Model(modelId)) {
    base.stability = snapV3Stability(base.stability);
  }
  return base;
}

function spokenTextForModel(raw, modelId) {
  if (!isV3Model(modelId)) return spokenHookText(raw);
  const kept = [];
  const masked = String(raw || '').replace(/\[([^\[\]]{1,24})\]/g, (match, inner) => {
    const cleanTag = String(inner || '').toLowerCase().replace(/\s+/g, ' ').trim();
    if (!ALLOWED_V3_AUDIO_TAGS.has(cleanTag)) return ' ';
    const idx = kept.length;
    kept.push(`[${cleanTag}]`);
    return ` __V3TAG${idx}__ `;
  });
  const cleaned = spokenHookText(masked);
  return cleaned
    .replace(/__V3TAG(\d+)__/g, (_, n) => kept[Number(n)] || '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Dikey video kancası: düşük stability = ElevenLabs arayüzündeki Creative ton.
 * similarity_boost sesi seçilen karaktere kilitler (netlik).
 * style kısa cümleye vurgu verir. Konuşmacı boost'u boğuk kaydı toparlar.
 */
const HOOK_VOICE_SETTINGS = Object.freeze({
  stability: 0.32,
  similarity_boost: 0.84,
  style: 0.48,
  use_speaker_boost: true
});

class ElevenLabsHookError extends Error {
  constructor(message, details) {
    super(message);
    this.name = 'ElevenLabsHookError';
    this.details = details || null;
  }
}

function loadEnvFile(filePath) {
  let raw = '';
  try {
    raw = fs.readFileSync(filePath, 'utf8');
  } catch {
    return;
  }
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) continue;
    let value = trimmed.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (process.env[key] == null || process.env[key] === '') {
      process.env[key] = value;
    }
  }
}

loadEnvFile(path.join(__dirname, '.env'));

const narrationCleanCache = new Map();

function stripSquareTags(raw) {
  let text = String(raw || '');
  for (let i = 0; i < 4; i++) {
    const next = text.replace(/\[[^\[\]]*\]/g, ' ');
    if (next === text) break;
    text = next;
  }
  return text.replace(/[\[\]]/g, ' ');
}

function cleanNarrationWithPython(raw) {
  const script = path.join(__dirname, 'clean_narration.py');
  const bins = process.platform === 'win32'
    ? [['py', ['-3']], ['python', []]]
    : [['python3', []], ['python', []]];
  for (const [bin, prefix] of bins) {
    let result;
    try {
      result = spawnSync(bin, [...prefix, script], {
        input: String(raw || ''),
        encoding: 'utf8',
        timeout: 8000,
        windowsHide: true,
        maxBuffer: 1024 * 1024,
        env: { ...process.env, PYTHONIOENCODING: 'utf-8', PYTHONUTF8: '1' }
      });
    } catch {
      return null;
    }
    if (result.error && result.error.code === 'ENOENT') continue;
    if (result.status === 0 && typeof result.stdout === 'string') return result.stdout;
    return null;
  }
  return null;
}

function spokenHookText(raw) {
  const key = String(raw || '');
  if (narrationCleanCache.has(key)) return narrationCleanCache.get(key);
  const fromPython = cleanNarrationWithPython(key);
  const text = stripSquareTags(fromPython == null ? key : fromPython)
    .replace(/<break\b[^>]*\/?>/gi, ' ')
    .replace(/<\/?emphasis\b[^>]*>/gi, '')
    .replace(/\p{Extended_Pictographic}/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (narrationCleanCache.size > 200) narrationCleanCache.clear();
  narrationCleanCache.set(key, text);
  return text;
}

function parseSpeechKeyList(raw) {
  return String(raw || '')
    .split(/[\r\n,;]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function readApiKeys() {
  const raw = `${process.env.ELEVENLABS_API_KEY || ''}\n${process.env.ELEVENLABS_API_KEYS || ''}\n${process.env.XI_API_KEY || ''}`;
  const keys = parseSpeechKeyList(raw);
  if (!keys.length) {
    throw new ElevenLabsHookError('ELEVENLABS_API_KEY .env içinde yok.');
  }
  return keys;
}

function readApiKey() {
  return readApiKeys()[0];
}

function resolveSpeechApiKeys(explicit, explicitList) {
  const out = [];
  const seen = new Set();
  const pushValid = (val) => {
    const k = String(val || '').trim();
    if (!k) return;
    if (k.length > 256 || !/^[A-Za-z0-9_-]+$/.test(k)) {
      throw new ElevenLabsHookError('Belgesel ElevenLabs anahtarı geçersiz.');
    }
    if (!seen.has(k)) {
      seen.add(k);
      out.push(k);
    }
  };
  if (Array.isArray(explicitList)) explicitList.forEach(pushValid);
  if (explicit) parseSpeechKeyList(explicit).forEach(pushValid);
  if (!out.length) {
    readApiKeys().forEach(pushValid);
  }
  return out;
}

function resolveSpeechApiKey(explicit) {
  return resolveSpeechApiKeys(explicit)[0];
}

function resolveVoiceId(explicit) {
  const voiceId = String(explicit || process.env.ELEVENLABS_VOICE_ID || '').trim();
  if (!/^[A-Za-z0-9]{10,40}$/.test(voiceId)) {
    throw new ElevenLabsHookError(
      'Geçerli bir voice_id yok. ElevenLabs kütüphanesinden ID kopyalayıp ELEVENLABS_VOICE_ID olarak yazın veya voiceId parametresi verin.'
    );
  }
  return voiceId;
}

function resolveOutDir(explicit) {
  const dir = String(explicit || process.env.ELEVENLABS_HOOK_DIR || path.join(__dirname, 'output', 'hooks')).trim();
  return path.resolve(dir);
}

function uniqueFileName() {
  const stamp = new Date().toISOString().replace(/[-:.TZ]/g, '').slice(0, 14);
  const salt = crypto.randomBytes(3).toString('hex');
  return `hook_${stamp}_${salt}.mp3`;
}

function safeFileName(name) {
  const base = path.basename(String(name || ''));
  if (!base || base === '.' || base === '..') return uniqueFileName();
  return base.toLowerCase().endsWith('.mp3') ? base : `${base}.mp3`;
}

async function readErrorBody(res) {
  const raw = await res.text();
  const clipped = raw.replace(/\s+/g, ' ').trim().slice(0, 500);
  let detailStatus = '';
  let detailMessage = '';
  try {
    const data = JSON.parse(raw);
    const detail = data && data.detail;
    if (typeof detail === 'string') detailMessage = detail;
    else if (detail && typeof detail === 'object' && !Array.isArray(detail)) {
      detailStatus = String(detail.status || detail.code || '');
      detailMessage = String(detail.message || '');
    } else if (Array.isArray(detail) && detail[0] && detail[0].msg) {
      detailMessage = String(detail[0].msg);
    }
  } catch {
    /* JSON değilse düz metin döner */
  }
  return {
    status: res.status,
    detailStatus,
    detailMessage,
    text: detailMessage || clipped || `HTTP ${res.status}`
  };
}

function wordsFromAlignment(text, alignment) {
  const expected = spokenHookText(text).split(' ').filter(Boolean);
  const chars = alignment && Array.isArray(alignment.characters) ? alignment.characters : [];
  const starts = alignment && Array.isArray(alignment.character_start_times_seconds)
    ? alignment.character_start_times_seconds
    : [];
  const ends = alignment && Array.isArray(alignment.character_end_times_seconds)
    ? alignment.character_end_times_seconds
    : [];
  const timed = [];
  let buf = '';
  let wStart = null;
  let wEnd = null;
  let bracketDepth = 0;
  for (let i = 0; i < chars.length; i++) {
    const ch = String(chars[i] || '');
    if (ch === '[') {
      if (buf) {
        timed.push({ start: wStart, end: wEnd });
        buf = '';
        wStart = null;
        wEnd = null;
      }
      bracketDepth += 1;
      continue;
    }
    if (ch === ']') {
      if (bracketDepth > 0) bracketDepth -= 1;
      continue;
    }
    if (bracketDepth > 0) continue;
    if (!ch || /\s/.test(ch)) {
      if (buf) {
        timed.push({ start: wStart, end: wEnd });
        buf = '';
        wStart = null;
        wEnd = null;
      }
      continue;
    }
    const start = Number(starts[i]);
    const end = Number(ends[i]);
    if (wStart == null) wStart = Number.isFinite(start) ? start : 0;
    wEnd = Number.isFinite(end) ? end : wStart;
    buf += ch;
  }
  if (buf) timed.push({ start: wStart, end: wEnd });
  if (!expected.length) return [];
  if (timed.length === expected.length) {
    return expected.map((word, i) => ({
      word,
      start: Math.max(0, Number(timed[i].start) || 0),
      end: Math.max(0, Number(timed[i].end) || 0)
    }));
  }
  if (!timed.length) return [];
  const t0 = Math.max(0, Number(timed[0].start) || 0);
  const t1 = Math.max(t0 + 0.2, Number(timed[timed.length - 1].end) || t0);
  const span = t1 - t0;
  return expected.map((word, i) => ({
    word,
    start: t0 + (span * i) / expected.length,
    end: t0 + (span * (i + 1)) / expected.length
  }));
}

/**
 * @param {string|{ text: string, voiceId?: string, outDir?: string, fileName?: string, modelId?: string }} input
 * @returns {Promise<string>} kaydedilen mp3'ün mutlak yolu
 */
async function synthesizeHook(input) {
  const aligned = await synthesizeHookAligned(input);
  return aligned.filePath;
}

/**
 * Sesle birlikte kelime zamanlarını döndürür. Zaman damgası gelmezse ses yine kaydedilir.
 * @returns {Promise<{ filePath: string, words: { word: string, start: number, end: number }[] }>}
 */
async function synthesizeHookAligned(input) {
  const opts = typeof input === 'string' ? { text: input } : (input || {});
  try {
    const text = spokenHookText(opts.text);
    if (!text) {
      throw new ElevenLabsHookError('Seslendirilecek kanca metni boş.');
    }
    if (text.length > MAX_HOOK_CHARS) {
      throw new ElevenLabsHookError(`Kanca ${MAX_HOOK_CHARS} karakterden uzun. Bu modül 5-6 kelimelik satır içindir.`);
    }

    const apiKey = resolveSpeechApiKey(opts.apiKey);
    const voiceId = resolveVoiceId(opts.voiceId);
    const modelId = String(opts.modelId || process.env.ELEVENLABS_MODEL_ID || DEFAULT_MODEL_ID).trim();
    const outDir = resolveOutDir(opts.outDir);
    const fileName = opts.fileName ? safeFileName(opts.fileName) : uniqueFileName();
    const filePath = path.join(outDir, fileName);
    const url = `${TTS_URL}/${encodeURIComponent(voiceId)}/with-timestamps?output_format=${OUTPUT_FORMAT}`;

    let data = null;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const res = await fetch(url, {
          method: 'POST',
          headers: {
            'xi-api-key': apiKey,
            'Content-Type': 'application/json',
            Accept: 'application/json'
          },
          body: JSON.stringify({
            text,
            model_id: modelId,
            voice_settings: normalizeVoiceSettingsForModel(HOOK_VOICE_SETTINGS, modelId)
          }),
          signal: AbortSignal.timeout(30000)
        });

        if (!res.ok) {
          const detail = await readErrorBody(res);
          console.warn(`[elevenlabs] http=${detail.status} detail.status=${detail.detailStatus || '-'} detail.message=${detail.detailMessage || detail.text} model_id=${modelId} anahtar=****${String(apiKey).slice(-4)}`);
          const error = new ElevenLabsHookError(`ElevenLabs ${detail.status}: ${detail.text}`, {
            status: detail.status,
            detailStatus: detail.detailStatus,
            detailMessage: detail.detailMessage
          });
          const retry = detail.status === 429 || detail.status >= 500;
          const quota = /quota|credits remaining|exceeds your quota/i.test(detail.text);
          if (!retry || quota || attempt === 2) throw error;
          await new Promise((resolve) => setTimeout(resolve, 1000 * (2 ** attempt)));
          continue;
        }
        data = await res.json();
        break;
      } catch (err) {
        if (err instanceof ElevenLabsHookError) throw err;
        if (attempt < 2 && isTransientNetworkError(err)) {
          await new Promise((resolve) => setTimeout(resolve, 1000 * (2 ** attempt)));
          continue;
        }
        throw err;
      }
    }
    const audio = Buffer.from(String((data && data.audio_base64) || ''), 'base64');
    if (audio.length < 64) {
      throw new ElevenLabsHookError('ElevenLabs boş bir ses dosyası döndürdü.');
    }
    await fs.promises.mkdir(outDir, { recursive: true });
    await fs.promises.writeFile(filePath, audio);
    const alignment = data.normalized_alignment || data.alignment || null;
    return { filePath, words: wordsFromAlignment(text, alignment) };
  } catch (err) {
    if (err instanceof ElevenLabsHookError) throw err;
    if (err && err.name === 'TimeoutError') {
      throw new ElevenLabsHookError('ElevenLabs 30 saniye içinde yanıt vermedi.');
    }
    throw new ElevenLabsHookError(err && err.message ? err.message : 'Kanca sesi üretilemedi.');
  }
}

const MAX_SPEECH_CHARS = 900;

/**
 * Belgesel sahnesi gibi daha uzun metin. Kanca limiti burada uygulanmaz.
 * @returns {Promise<{ filePath: string, words: { word: string, start: number, end: number }[] }>}
 */
function speechCachePaths(text, voiceId, modelId, settings) {
  const hash = crypto.createHash('sha256')
    .update(JSON.stringify({ text, voiceId, modelId, settings }))
    .digest('hex');
  const dir = path.join(os.tmpdir(), 'va-doc-tts-cache');
  return { dir, mp3: path.join(dir, `${hash}.mp3`), json: path.join(dir, `${hash}.json`) };
}

function isTransientNetworkError(err) {
  const msg = String((err && err.message) || err || '');
  const code = String((err && (err.code || (err.cause && err.cause.code))) || '');
  const name = String((err && err.name) || '');
  if (name === 'TimeoutError' || name === 'AbortError') return true;
  return /terminated|fetch failed|econnreset|etimedout|epipe|socket|other side closed|und_err|network|aborted|premature close/i.test(`${msg} ${code}`);
}

function isQuotaOrAuthRotationError(status, detailText, detailStatus) {
  const txt = `${detailText || ''} ${detailStatus || ''}`;
  if (status === 401 || status === 402 || status === 429) return true;
  return /quota|credits remaining|exceeds your quota|invalid_api_key|unauthorized|limit_exceeded/i.test(txt);
}

const NICHE_DEFAULT_VOICE_PREFS = Object.freeze({
  myths: { names: ['George', 'Adam', 'Daniel', 'Brian', 'Arnold'], fallbackId: 'JBFqnCBsd6RMkjVDRZzb' },
  chaos: { names: ['Josh', 'Liam', 'Charlie', 'Chris', 'Callum'], fallbackId: 'TxGEqnHWrfWFTfGW9XjX' },
  therapy: { names: ['Rachel', 'Bella', 'Matilda', 'Sarah', 'Grace'], fallbackId: '21m00Tcm4TlvDq8ikWAM' },
  origins: { names: ['Callum', 'Fin', 'Daniel', 'Dorothy', 'Michael'], fallbackId: 'N2lVS1w4EtoT3dr4eOWO' },
  whatif: { names: ['Brian', 'Charlotte', 'Eric', 'Jessica', 'Liam'], fallbackId: 'nPczCjzI2devNBz1zQrb' },
  jokes: { names: ['Charlie', 'George', 'Liam', 'Callum', 'Brian'], fallbackId: 'JBFqnCBsd6RMkjVDRZzb' }
});

const VOICES_CACHE = { at: 0, voices: [] };

async function fetchElevenVoices(apiKeyOrList, opts = {}) {
  const refresh = Boolean(opts && opts.refresh);
  const now = Date.now();
  if (!refresh && VOICES_CACHE.voices.length && (now - VOICES_CACHE.at) < 10 * 60 * 1000) {
    return VOICES_CACHE.voices;
  }
  const keys = Array.isArray(apiKeyOrList)
    ? resolveSpeechApiKeys('', apiKeyOrList)
    : resolveSpeechApiKeys(apiKeyOrList);
  let lastErr = null;
  for (const key of keys) {
    try {
      const res = await fetch('https://api.elevenlabs.io/v1/voices', {
        headers: { 'xi-api-key': key, Accept: 'application/json' },
        signal: AbortSignal.timeout(20000)
      });
      if (!res.ok) {
        const detail = await readErrorBody(res);
        lastErr = new ElevenLabsHookError(`ElevenLabs ${detail.status}: ${detail.text}`, { status: detail.status });
        if (detail.status === 401 || detail.status === 403 || detail.status >= 500) continue;
        throw lastErr;
      }
      const data = await res.json().catch(() => ({}));
      const rawList = Array.isArray(data && data.voices) ? data.voices : [];
      const mapped = rawList
        .filter((v) => v && v.voice_id)
        .map((v) => {
          const cat = String(v.category || '').toLowerCase();
          return {
            voice_id: String(v.voice_id),
            name: String(v.name || 'Voice'),
            category: cat || 'premade',
            isDefault: cat === 'premade' || cat === 'professional' || cat === 'high_quality' || cat === '',
            labels: v.labels && typeof v.labels === 'object' ? v.labels : {},
            preview_url: String(v.preview_url || ''),
            description: String(v.description || '')
          };
        });
      mapped.sort((a, b) => {
        const aPre = a.category === 'premade' ? 0 : 1;
        const bPre = b.category === 'premade' ? 0 : 1;
        if (aPre !== bPre) return aPre - bPre;
        return a.name.localeCompare(b.name);
      });
      if (mapped.length) {
        VOICES_CACHE.at = Date.now();
        VOICES_CACHE.voices = mapped;
      }
      return mapped;
    } catch (err) {
      lastErr = err;
    }
  }
  if (VOICES_CACHE.voices.length) return VOICES_CACHE.voices;
  throw lastErr || new ElevenLabsHookError('ElevenLabs ses listesi alınamadı.');
}

function pickDefaultVoiceForNiche(nicheId, availableVoices) {
  const nid = String(nicheId || 'myths').trim().toLowerCase();
  const pref = NICHE_DEFAULT_VOICE_PREFS[nid] || NICHE_DEFAULT_VOICE_PREFS.myths;
  const list = Array.isArray(availableVoices) ? availableVoices : [];
  const premade = list.filter((v) => v && v.category === 'premade');
  const pool = premade.length ? premade : list;

  for (const targetName of pref.names) {
    const found = pool.find((v) => String(v.name || '').toLowerCase().startsWith(targetName.toLowerCase()));
    if (found) {
      return { voice_id: found.voice_id, name: found.name, category: found.category, auto: true };
    }
  }
  if (pool.length) {
    const idxMap = { myths: 0, chaos: 1, therapy: 2, origins: 3, whatif: 4, jokes: 5 };
    const picked = pool[(idxMap[nid] || 0) % pool.length];
    return { voice_id: picked.voice_id, name: picked.name, category: picked.category, auto: true };
  }
  return { voice_id: pref.fallbackId, name: pref.names[0], category: 'premade', auto: true };
}

async function checkSingleKeySubscription(key) {
  let res = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      res = await fetch('https://api.elevenlabs.io/v1/user/subscription', {
        headers: { 'xi-api-key': key, Accept: 'application/json' },
        signal: AbortSignal.timeout(15000)
      });
      break;
    } catch (err) {
      if (attempt < 2 && isTransientNetworkError(err)) {
        console.warn(`[elevenlabs] kredi kontrolü geçici bağlantı hatası (deneme ${attempt + 1}/3): ${err && err.message}`);
        await new Promise((resolve) => setTimeout(resolve, 800 * (attempt + 1)));
        continue;
      }
      if (isTransientNetworkError(err)) {
        console.warn(`[elevenlabs] kredi ön-kontrolü ağ nedeniyle atlandı, TTS adımı devam ediyor: ${err && err.message}`);
        return { ok: true, skippedNetwork: true, key };
      }
      throw err;
    }
  }
  if (!res) return { ok: true, skippedNetwork: true, key };
  if (res.status === 401) return { ok: false, status: 401, error: 'ElevenLabs anahtarı geçersiz.', key };
  if (!res.ok) return { ok: true, status: res.status, key };
  const data = await res.json().catch(() => ({}));
  const limit = Number(data.character_limit);
  const used = Number(data.character_count);
  const remaining = (Number.isFinite(limit) && Number.isFinite(used)) ? Math.max(0, limit - used) : null;
  return {
    ok: true,
    status: 200,
    key,
    limit: Number.isFinite(limit) ? limit : null,
    used: Number.isFinite(used) ? used : null,
    remaining,
    tier: String(data.tier || '')
  };
}

async function checkElevenCredits(apiKeyOrList, needed) {
  const keys = Array.isArray(apiKeyOrList)
    ? resolveSpeechApiKeys('', apiKeyOrList)
    : resolveSpeechApiKeys(apiKeyOrList);
  const need = Number(needed || 0);
  let sawInvalid = false;
  let sawLowQuota = false;

  for (let i = 0; i < keys.length; i++) {
    const k = keys[i];
    const info = await checkSingleKeySubscription(k);
    if (!info.ok && info.status === 401) {
      sawInvalid = true;
      console.warn(`[elevenlabs] anahtar #${i + 1} (****${k.slice(-4)}) geçersiz (401) -> sonraki anahtar deneniyor.`);
      continue;
    }
    if (info.remaining != null && info.remaining < need) {
      sawLowQuota = true;
      console.warn(`[elevenlabs] anahtar #${i + 1} (****${k.slice(-4)}) kalan=${info.remaining} < gereken=${need} -> sonraki anahtar deneniyor.`);
      continue;
    }
    return {
      apiKey: k,
      remaining: info.remaining,
      limit: info.limit,
      used: info.used
    };
  }

  if (sawLowQuota) {
    throw new ElevenLabsHookError('ElevenLabs karakter hakkı bu film için yetmiyor.', { status: 429 });
  }
  if (sawInvalid) {
    throw new ElevenLabsHookError('ElevenLabs anahtarı geçersiz.', { status: 401 });
  }
  return { apiKey: keys[0] || '' };
}

async function synthesizeSpeechAligned(input) {
  const opts = typeof input === 'string' ? { text: input } : (input || {});
  try {
    const modelId = String(opts.modelId || process.env.ELEVENLABS_MODEL_ID || DEFAULT_MODEL_ID).trim();
    const cleanText = spokenHookText(opts.text);
    if (!cleanText) throw new ElevenLabsHookError('Seslendirilecek metin boş.');
    const apiText = spokenTextForModel(opts.text, modelId) || cleanText;
    if (apiText.length > MAX_SPEECH_CHARS) {
      throw new ElevenLabsHookError(`Sahne metni ${MAX_SPEECH_CHARS} karakterden uzun.`);
    }
    const apiKeys = resolveSpeechApiKeys(opts.apiKey, opts.apiKeys);
    const voiceId = String(opts.voiceId || '').trim();
    if (!/^[A-Za-z0-9]{10,40}$/.test(voiceId)) {
      throw new ElevenLabsHookError('Belgesel ses ID gelmedi. İstek .env sesine düşmez.');
    }
    const outDir = resolveOutDir(opts.outDir);
    const fileName = opts.fileName ? safeFileName(opts.fileName) : uniqueFileName();
    const filePath = path.join(outDir, fileName);
    const settings = normalizeVoiceSettingsForModel(opts.voiceSettings || HOOK_VOICE_SETTINGS, modelId);
    const cache = opts.cache ? speechCachePaths(apiText, voiceId, modelId, settings) : null;
    if (cache && fs.existsSync(cache.mp3) && fs.existsSync(cache.json) && fs.statSync(cache.mp3).size > 64) {
      await fs.promises.mkdir(outDir, { recursive: true });
      await fs.promises.copyFile(cache.mp3, filePath);
      return { filePath, words: JSON.parse(fs.readFileSync(cache.json, 'utf8')), cached: true };
    }

    let lastError = null;
    const maxAttempts = 4;
    let activeVoiceId = voiceId;
    let activeUrl = `${TTS_URL}/${encodeURIComponent(activeVoiceId)}/with-timestamps?output_format=${OUTPUT_FORMAT}`;
    let data = null;

    for (let keyIdx = 0; keyIdx < apiKeys.length; keyIdx++) {
      const apiKey = apiKeys[keyIdx];
      let rotated = false;
      data = null;

      for (let attempt = 0; attempt < maxAttempts; attempt++) {
        let res;
        try {
          res = await fetch(activeUrl, {
            method: 'POST',
            headers: {
              'xi-api-key': apiKey,
              'Content-Type': 'application/json',
              Accept: 'application/json'
            },
            body: JSON.stringify({
              text: apiText,
              model_id: modelId,
              voice_settings: settings
            }),
            signal: AbortSignal.timeout(90000)
          });
          if (!res.ok) {
            const detail = await readErrorBody(res);
            console.warn(`[elevenlabs] http=${detail.status} detail.status=${detail.detailStatus || '-'} detail.message=${detail.detailMessage || detail.text} model_id=${modelId} anahtar=****${String(apiKey).slice(-4)}`);
            const error = new ElevenLabsHookError(`ElevenLabs ${detail.status}: ${detail.text}`, {
              status: detail.status,
              detailStatus: detail.detailStatus,
              detailMessage: detail.detailMessage
            });
            const voiceMissing = detail.status === 404 || /voice_not_found|does not exist/i.test(`${detail.detailStatus} ${detail.text}`);
            if (voiceMissing && activeVoiceId !== 'JBFqnCBsd6RMkjVDRZzb') {
              activeVoiceId = 'JBFqnCBsd6RMkjVDRZzb';
              activeUrl = `${TTS_URL}/${encodeURIComponent(activeVoiceId)}/with-timestamps?output_format=${OUTPUT_FORMAT}`;
              console.warn(`[elevenlabs] ses ID (****${voiceId.slice(-4)}) bu hesapta yok -> varsayılan premade sese (George) geçiliyor.`);
              continue;
            }
            const canRotateKey = keyIdx < apiKeys.length - 1 && isQuotaOrAuthRotationError(detail.status, detail.text, detail.detailStatus);
            if (canRotateKey) {
              console.warn(`[elevenlabs] anahtar #${keyIdx + 1} kota/yetki sınırı -> anahtar #${keyIdx + 2} deneniyor...`);
              lastError = error;
              rotated = true;
              break;
            }
            const retry = detail.status === 429 || detail.status >= 500;
            const quota = /quota|credits remaining|exceeds your quota/i.test(detail.text);
            if (!retry || quota || attempt === maxAttempts - 1) throw error;
            await new Promise((resolve) => setTimeout(resolve, 1000 * (2 ** attempt)));
            lastError = error;
            continue;
          }
          // res.json() stream okumasını da retry bloğu içinde tut — bağlantı ortada kesilirse (terminated) otomatik yeniden dener!
          data = await res.json();
          break;
        } catch (err) {
          if (err instanceof ElevenLabsHookError) throw err;
          const msg = err && err.name === 'TimeoutError'
            ? 'ElevenLabs 90 saniye içinde yanıt vermedi.'
            : (err && err.message ? err.message : 'Ses üretilemedi.');
          lastError = new ElevenLabsHookError(msg);
          if (attempt < maxAttempts - 1 && isTransientNetworkError(err)) {
            console.warn(`[elevenlabs] geçici ağ/akış kesintisi (deneme ${attempt + 1}/${maxAttempts}): ${msg}`);
            await new Promise((resolve) => setTimeout(resolve, 1000 * (2 ** attempt)));
            continue;
          }
          throw lastError;
        }
      }
      if (data) break;
      if (!rotated) break;
    }

    if (!data) throw lastError || new ElevenLabsHookError('Ses üretilemedi.');
    const audio = Buffer.from(String((data && data.audio_base64) || ''), 'base64');
    if (audio.length < 64) throw new ElevenLabsHookError('ElevenLabs boş bir ses dosyası döndürdü.');
    await fs.promises.mkdir(outDir, { recursive: true });
    await fs.promises.writeFile(filePath, audio);
    const alignment = data.normalized_alignment || data.alignment || null;
    const words = wordsFromAlignment(cleanText, alignment);
    if (cache) {
      await fs.promises.mkdir(cache.dir, { recursive: true });
      await fs.promises.copyFile(filePath, cache.mp3);
      await fs.promises.writeFile(cache.json, JSON.stringify(words));
    }
    return { filePath, words };
  } catch (err) {
    if (err instanceof ElevenLabsHookError) throw err;
    if (err && err.name === 'TimeoutError') {
      throw new ElevenLabsHookError('ElevenLabs 90 saniye içinde yanıt vermedi.');
    }
    throw new ElevenLabsHookError(err && err.message ? err.message : 'Ses üretilemedi.');
  }
}

module.exports = {
  synthesizeHook,
  synthesizeHookAligned,
  synthesizeSpeechAligned,
  checkElevenCredits,
  checkSingleKeySubscription,
  fetchElevenVoices,
  pickDefaultVoiceForNiche,
  resolveSpeechApiKeys,
  NICHE_DEFAULT_VOICE_PREFS,
  wordsFromAlignment,
  spokenHookText,
  spokenTextForModel,
  normalizeVoiceSettingsForModel,
  isV3Model,
  DEFAULT_MODEL_ID,
  HOOK_VOICE_SETTINGS,
  ElevenLabsHookError
};

if (require.main === module) {
  const text = process.argv.slice(2).join(' ').trim();
  synthesizeHook(text)
    .then((filePath) => {
      process.stdout.write(`${filePath}\n`);
    })
    .catch((err) => {
      process.stderr.write(`${err.message}\n`);
      process.exitCode = 1;
    });
}
