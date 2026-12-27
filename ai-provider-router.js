'use strict';

const fs = require('fs');
const http = require('http');
const https = require('https');
const os = require('os');
const path = require('path');
const cp = require('child_process');

const DEFAULT_PROVIDER_ORDER = Object.freeze(['groq', 'openrouter', 'mistral', 'local']);

const PROVIDER_CATALOG = Object.freeze({
  groq: Object.freeze({
    id: 'groq',
    label: 'Groq',
    signupUrl: 'https://console.groq.com/keys',
    endpoint: 'https://api.groq.com/openai/v1/chat/completions',
    keyPrefixHint: 'gsk_...',
    textModels: Object.freeze([
      'openai/gpt-oss-120b',
      'openai/gpt-oss-20b',
      'qwen/qwen3.8-27b'
    ]),
    visionModels: Object.freeze([
      'qwen/qwen3.8-27b'
    ]),
    maxImagesPerCall: 3,
    extraHeaders: Object.freeze({})
  }),
  openrouter: Object.freeze({
    id: 'openrouter',
    label: 'OpenRouter (:free)',
    signupUrl: 'https://openrouter.ai/keys',
    endpoint: 'https://openrouter.ai/api/v1/chat/completions',
    keyPrefixHint: 'sk-or-v1-...',
    textModels: Object.freeze([
      'nvidia/nemotron-3.5-lightning:free',
      'google/gemma-4-31b-it:free',
      'z-ai/glm-5.3:free'
    ]),
    visionModels: Object.freeze([
      'google/gemma-4-31b-it:free',
      'google/gemma-4-26b-a4b-it:free',
      'nvidia/nemotron-3.5-super-vl:free',
      'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free'
    ]),
    // Live-verified OpenRouter :free video models (audio+video Omni FIRST, then video-only)
    videoModels: Object.freeze([
      'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free',
      'nvidia/nemotron-3.5-super-vl:free',
      'google/gemma-4-31b-it:free',
      'google/gemma-4-26b-a4b-it:free'
    ]),
    maxImagesPerCall: 4,
    extraHeaders: Object.freeze({
      'HTTP-Referer': 'http://localhost:8787',
      'X-Title': 'Viral Atolyesi'
    })
  }),
  mistral: Object.freeze({
    id: 'mistral',
    label: 'Mistral AI',
    signupUrl: 'https://console.mistral.ai/api-keys',
    endpoint: 'https://api.mistral.ai/v1/chat/completions',
    keyPrefixHint: 'API key...',
    textModels: Object.freeze([
      'mistral-small-latest',
      'open-mistral-nemo'
    ]),
    visionModels: Object.freeze([
      'pixtral-12b-2409',
      'mistral-small-latest'
    ]),
    maxImagesPerCall: 4,
    extraHeaders: Object.freeze({})
  }),
  local: Object.freeze({
    id: 'local',
    label: 'Yerel AI (Ollama / LM Studio)',
    signupUrl: '',
    endpoint: 'http://localhost:1234/v1/chat/completions',
    keyPrefixHint: '',
    textModels: Object.freeze([]),
    visionModels: Object.freeze([]),
    maxImagesPerCall: 4,
    extraHeaders: Object.freeze({})
  })
});

const KEY_COOLDOWN_MS = 15 * 60 * 1000;
const MODEL_404_COOLDOWN_MS = 24 * 60 * 60 * 1000;
const MODEL_TRANSIENT_COOLDOWN_MS = 3 * 60 * 1000;

const KEY_COOLDOWN_UNTIL = new Map(); // `${provider}:${key}` -> timestamp
const KEY_INVALID = new Set();        // `${provider}:${key}`
const VIDEO_KEY_UNSUPPORTED = new Set(); // `${provider}:${key}` (e.g. OpenRouter 402 video balance gate)
const MODEL_COOLDOWN_UNTIL = new Map(); // `${provider}:${key|*}:${model}` -> timestamp
const MODEL_DEAD = new Set();         // `${provider}:${model}` -> permanently retired/404
const DAILY_MODEL_COOLDOWN_UNTIL = new Map(); // `${provider}:${key|*}:${model}` -> timestamp (TPD/RPD)
const DAILY_KEY_COOLDOWN_UNTIL = new Map();   // `${provider}:${key}` -> timestamp (free-models-per-day)
const PROVIDER_RR_CURSOR = new Map();         // provider -> next start index
const RUNTIME_KEY_POOLS = new Map();  // provider -> string[]
const LOCAL_UNREACHABLE_COOLDOWN_MS = 5 * 60 * 1000;
let LOCAL_UNREACHABLE_UNTIL = 0;

function modelKeyTag(pid, key, model) {
  return `${pid}:${key || '*'}:${model}`;
}

function isLocalCurrentlyReachable(localLlm) {
  return isLocalProviderActive(localLlm) && LOCAL_UNREACHABLE_UNTIL <= Date.now();
}

function clearLocalUnreachableCooldown() {
  LOCAL_UNREACHABLE_UNTIL = 0;
}

function getDocKeysSafe() {
  try {
    return require('./documentary-keys');
  } catch {
    return null;
  }
}

function resetRouterCaches() {
  KEY_COOLDOWN_UNTIL.clear();
  KEY_INVALID.clear();
  VIDEO_KEY_UNSUPPORTED.clear();
  MODEL_COOLDOWN_UNTIL.clear();
  MODEL_DEAD.clear();
  DAILY_MODEL_COOLDOWN_UNTIL.clear();
  DAILY_KEY_COOLDOWN_UNTIL.clear();
  PROVIDER_RR_CURSOR.clear();
  RUNTIME_KEY_POOLS.clear();
  LOCAL_UNREACHABLE_UNTIL = 0;
}

function rotateHealthyKeysRoundRobin(provider, keys) {
  const pid = String(provider || '').trim().toLowerCase();
  const list = Array.isArray(keys) ? keys : [];
  if (list.length <= 1) return list;
  const offset = (PROVIDER_RR_CURSOR.get(pid) || 0) % list.length;
  PROVIDER_RR_CURSOR.set(pid, (offset + 1) % list.length);
  return offset === 0 ? list : list.slice(offset).concat(list.slice(0, offset));
}

function markProviderKeyQuota(provider, key, ms = KEY_COOLDOWN_MS) {
  const pid = String(provider || '').trim().toLowerCase();
  const k = String(key || '').trim();
  if (!pid || !k) return;
  KEY_COOLDOWN_UNTIL.set(`${pid}:${k}`, Date.now() + Math.max(1000, Number(ms) || KEY_COOLDOWN_MS));
}

function markProviderKeyInvalid(provider, key) {
  const pid = String(provider || '').trim().toLowerCase();
  const k = String(key || '').trim();
  if (!pid || !k) return;
  KEY_INVALID.add(`${pid}:${k}`);
}

function markProviderModelCooldown(provider, model, ms = MODEL_TRANSIENT_COOLDOWN_MS, key = '*') {
  const pid = String(provider || '').trim().toLowerCase();
  const m = String(model || '').trim();
  if (!pid || !m) return;
  const k = String(key || '*').trim() || '*';
  MODEL_COOLDOWN_UNTIL.set(modelKeyTag(pid, k, m), Date.now() + Math.max(1000, Number(ms) || MODEL_TRANSIENT_COOLDOWN_MS));
}

function registerProviderKeys(provider, keys) {
  const pid = String(provider || '').trim().toLowerCase();
  if (!pid || pid === 'local') return;
  const arr = (Array.isArray(keys) ? keys : String(keys || '').split(/[\r\n,;]+/))
    .map((k) => String(k || '').trim())
    .filter((k) => k.length >= 10);
  if (!arr.length) {
    RUNTIME_KEY_POOLS.delete(pid);
    return;
  }
  RUNTIME_KEY_POOLS.set(pid, [...new Set(arr)]);
}

function resolveOrderedKeys(provider) {
  const pid = String(provider || '').trim().toLowerCase();
  if (pid === 'local') return ['local'];
  const merged = [];
  const push = (k) => {
    const s = String(k || '').trim();
    if (s.length >= 10 && !merged.includes(s)) merged.push(s);
  };
  const runtime = RUNTIME_KEY_POOLS.get(pid) || [];
  runtime.forEach(push);
  const dk = getDocKeysSafe();
  if (dk && typeof dk.resolveAiProviderKeys === 'function') {
    (dk.resolveAiProviderKeys(pid) || []).forEach(push);
  } else {
    const envPrefix = pid.toUpperCase();
    const envRaw = `${process.env[`${envPrefix}_API_KEY`] || ''}\n${process.env[`${envPrefix}_API_KEYS`] || ''}`;
    envRaw.split(/[\r\n,;]+/).forEach(push);
  }
  const now = Date.now();
  const healthy = [];
  const cooling = [];
  for (const k of merged) {
    const tag = `${pid}:${k}`;
    if (KEY_INVALID.has(tag)) continue;
    const until = KEY_COOLDOWN_UNTIL.get(tag) || 0;
    if (until > now) cooling.push({ k, until });
    else healthy.push(k);
  }
  cooling.sort((a, b) => a.until - b.until);
  return healthy.concat(cooling.map((x) => x.k));
}

function resolveLocalConfig(localLlmOverride) {
  const dk = getDocKeysSafe();
  if (localLlmOverride && typeof localLlmOverride === 'object') {
    if (dk && typeof dk.normalizeLocalLlm === 'function') {
      return dk.normalizeLocalLlm(localLlmOverride);
    }
    return {
      mode: String(localLlmOverride.mode || 'gemini').toLowerCase(),
      endpoint: String(localLlmOverride.endpoint || 'http://localhost:1234/v1').replace(/\/+$/, ''),
      textModel: String(localLlmOverride.textModel || 'qwen2.5-7b-instruct'),
      visionModel: String(localLlmOverride.visionModel || 'qwen2.5-vl-7b-instruct'),
      apiKey: String(localLlmOverride.apiKey || ''),
      timeoutSec: Number(localLlmOverride.timeoutSec) || 240,
      maxVisionFrames: Number(localLlmOverride.maxVisionFrames) || 4
    };
  }
  if (dk && typeof dk.getLocalLlmConfig === 'function') {
    return dk.getLocalLlmConfig();
  }
  return { mode: 'gemini', endpoint: 'http://localhost:1234/v1', textModel: '', visionModel: '', apiKey: '', timeoutSec: 240, maxVisionFrames: 4 };
}

function isLocalProviderActive(localLlmOverride) {
  const cfg = resolveLocalConfig(localLlmOverride);
  return cfg && (cfg.mode === 'local' || cfg.mode === 'hybrid') && Boolean(cfg.endpoint);
}

function hasAnyFreeProvider(localLlmOverride) {
  if (resolveOrderedKeys('groq').length > 0) return true;
  if (resolveOrderedKeys('openrouter').length > 0) return true;
  if (resolveOrderedKeys('mistral').length > 0) return true;
  if (isLocalProviderActive(localLlmOverride)) return true;
  return false;
}

function getConfiguredProvidersSummary(localLlmOverride) {
  const summary = [];
  for (const pid of ['groq', 'openrouter', 'mistral']) {
    const keys = resolveOrderedKeys(pid);
    if (keys.length > 0) {
      summary.push({
        id: pid,
        label: PROVIDER_CATALOG[pid].label,
        keyCount: keys.length,
        textModel: PROVIDER_CATALOG[pid].textModels[0],
        visionModel: PROVIDER_CATALOG[pid].visionModels[0]
      });
    }
  }
  if (isLocalProviderActive(localLlmOverride)) {
    const cfg = resolveLocalConfig(localLlmOverride);
    summary.push({
      id: 'local',
      label: PROVIDER_CATALOG.local.label,
      keyCount: 1,
      endpoint: cfg.endpoint,
      textModel: cfg.textModel,
      visionModel: cfg.visionModel
    });
  }
  return summary;
}

function orderModelsForProviderKey(pid, key, models, { includeCooling = true, filterDaily = false, nowTs = Date.now() } = {}) {
  const ready = [];
  const cooling = [];
  let filteredCount = 0;
  const k = String(key || '*').trim() || '*';
  for (const m of models) {
    if (!m) continue;
    if (MODEL_DEAD.has(`${pid}:${m}`)) continue;
    if (filterDaily) {
      const dailyUntil = Math.max(
        DAILY_MODEL_COOLDOWN_UNTIL.get(modelKeyTag(pid, k, m)) || 0,
        DAILY_MODEL_COOLDOWN_UNTIL.get(modelKeyTag(pid, '*', m)) || 0
      );
      if (dailyUntil > nowTs) {
        filteredCount += 1;
        continue;
      }
    }
    const until = Math.max(
      MODEL_COOLDOWN_UNTIL.get(modelKeyTag(pid, k, m)) || 0,
      MODEL_COOLDOWN_UNTIL.get(modelKeyTag(pid, '*', m)) || 0
    );
    if (until > nowTs) {
      if (includeCooling) cooling.push({ m, until });
      else filteredCount += 1;
    } else {
      ready.push(m);
    }
  }
  cooling.sort((a, b) => a.until - b.until);
  return {
    models: includeCooling ? ready.concat(cooling.map((x) => x.m)) : ready,
    filteredCount
  };
}

function orderModelsForProvider(pid, models, opts = {}) {
  return orderModelsForProviderKey(pid, '*', models, opts).models;
}

function hasVisionContent(parts, images) {
  if (Array.isArray(images) && images.length > 0) return true;
  if (Array.isArray(parts)) {
    return parts.some((p) => p && (p.inlineData || p.image_url));
  }
  return false;
}

function hasVideoContent(parts) {
  if (!Array.isArray(parts)) return false;
  return parts.some((p) => p && (
    (p.videoData && p.videoData.data) ||
    (p.video_url && p.video_url.url)
  ));
}

function partsToOpenAiContent({ parts, prompt, images }) {
  const blocks = [];
  if (Array.isArray(parts) && parts.length > 0) {
    for (const p of parts) {
      if (!p) continue;
      if (typeof p.text === 'string' && p.text.length > 0) {
        blocks.push({ type: 'text', text: p.text });
      } else if (p.videoData && p.videoData.data) {
        const mime = p.videoData.mimeType || 'video/mp4';
        blocks.push({
          type: 'video_url',
          video_url: { url: `data:${mime};base64,${p.videoData.data}` }
        });
      } else if (p.video_url && p.video_url.url) {
        blocks.push({ type: 'video_url', video_url: { url: p.video_url.url } });
      } else if (p.inlineData && p.inlineData.data) {
        const mime = p.inlineData.mimeType || 'image/jpeg';
        blocks.push({
          type: 'image_url',
          image_url: { url: `data:${mime};base64,${p.inlineData.data}` }
        });
      } else if (p.image_url && p.image_url.url) {
        blocks.push({ type: 'image_url', image_url: { url: p.image_url.url } });
      }
    }
  } else {
    if (prompt) blocks.push({ type: 'text', text: String(prompt) });
    if (Array.isArray(images)) {
      for (const img of images) {
        if (!img) continue;
        if (typeof img === 'string') {
          const url = img.startsWith('data:') ? img : `data:image/jpeg;base64,${img}`;
          blocks.push({ type: 'image_url', image_url: { url } });
        } else if (img && img.data) {
          const mime = img.mimeType || 'image/jpeg';
          blocks.push({ type: 'image_url', image_url: { url: `data:${mime};base64,${img.data}` } });
        }
      }
    }
  }
  const hasMedia = blocks.some((b) => b.type === 'image_url' || b.type === 'video_url');
  if (!hasMedia && blocks.length === 1 && blocks[0].type === 'text') {
    return blocks[0].text;
  }
  if (!hasMedia) {
    return blocks.map((b) => b.text).join('\n\n');
  }
  return blocks;
}

function unwrapJsonObject(value) {
  let cur = value;
  for (let i = 0; i < 3; i++) {
    if (Array.isArray(cur) && cur.length === 1 && cur[0] && typeof cur[0] === 'object') {
      cur = cur[0];
      continue;
    }
    break;
  }
  return cur;
}

function stripThinkAndFences(rawText) {
  let s = String(rawText || '').trim();
  // Remove reasoning blocks from Qwen3 / DeepSeek models
  s = s.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
  const fenced = s.match(/```(?:json|javascript|js)?\s*\r?\n([\s\S]*?)```/i);
  if (fenced && fenced[1]) {
    s = fenced[1].trim();
  } else {
    s = s.replace(/^```(?:json|javascript|js)?\s*\r?\n/i, '').replace(/\r?\n?```\s*$/, '').trim();
  }
  return s;
}

function repairTruncatedJson(str) {
  const src = String(str || '').trim();
  if (!src || (src[0] !== '{' && src[0] !== '[')) return null;
  let inStr = false;
  let escaped = false;
  const stack = [];
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (escaped) { escaped = false; continue; }
    if (ch === '\\' && inStr) { escaped = true; continue; }
    if (ch === '"') { inStr = !inStr; continue; }
    if (inStr) continue;
    if (ch === '{') stack.push('}');
    else if (ch === '[') stack.push(']');
    else if ((ch === '}' || ch === ']') && stack.length && stack[stack.length - 1] === ch) stack.pop();
  }
  let patched = src.replace(/,\s*$/, '');
  if (inStr) patched += '"';
  patched = patched.replace(/:\s*$/, ': null').replace(/,\s*$/, '');
  while (stack.length) patched += stack.pop();
  try {
    return JSON.parse(patched);
  } catch {
    return null;
  }
}

function extractJsonClean(rawText, { unwrapObject = true } = {}) {
  const cleaned = stripThinkAndFences(rawText);
  if (!cleaned) return null;
  try {
    const direct = JSON.parse(cleaned);
    return unwrapObject ? unwrapJsonObject(direct) : direct;
  } catch {
    // Try extracting outer JSON object or array
    const objStart = cleaned.indexOf('{');
    const objEnd = cleaned.lastIndexOf('}');
    const arrStart = cleaned.indexOf('[');
    const arrEnd = cleaned.lastIndexOf(']');
    const candidates = [];
    if (objStart >= 0 && objEnd > objStart) candidates.push(cleaned.slice(objStart, objEnd + 1));
    if (arrStart >= 0 && arrEnd > arrStart && (objStart < 0 || arrStart < objStart)) {
      candidates.push(cleaned.slice(arrStart, arrEnd + 1));
    }
    candidates.sort((a, b) => b.length - a.length);
    for (const slice of candidates) {
      try {
        const parsed = JSON.parse(slice);
        return unwrapObject ? unwrapJsonObject(parsed) : parsed;
      } catch {
        // continue
      }
    }
    const startIdx = objStart >= 0 ? objStart : arrStart;
    if (startIdx >= 0) {
      const repaired = repairTruncatedJson(cleaned.slice(startIdx));
      if (repaired != null) return unwrapObject ? unwrapJsonObject(repaired) : repaired;
    }
  }
  return null;
}

function compactSchemaHint(schema) {
  if (!schema || typeof schema !== 'object') return '';
  try {
    return `\n\nReturn strictly valid JSON matching this schema (no markdown, no explanation):\n${JSON.stringify(schema)}`;
  } catch {
    return '';
  }
}

function extractMessageText(data) {
  const choice = data && Array.isArray(data.choices) ? data.choices[0] : null;
  const content = choice && choice.message ? choice.message.content : '';
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) {
    return content
      .map((part) => (part && typeof part.text === 'string' ? part.text : ''))
      .join('\n');
  }
  return '';
}

function resolveFfmpegBin(ffmpegBin) {
  if (ffmpegBin && fs.existsSync(ffmpegBin)) return ffmpegBin;
  try {
    const ffStatic = require('ffmpeg-static');
    if (ffStatic && fs.existsSync(ffStatic)) return ffStatic;
  } catch {}
  return ffmpegBin || 'ffmpeg';
}

function stitchThreePanelFilmstrip(framePaths = [], outPath, ffmpegBin = 'ffmpeg') {
  const valid = (Array.isArray(framePaths) ? framePaths : []).filter((p) => p && fs.existsSync(p)).slice(0, 3);
  if (!valid.length) return null;
  if (valid.length === 1) {
    const single = prepareVisionStillJpeg(valid[0], ffmpegBin, 540);
    return single ? { ...single, panelCount: 1, path: outPath || '' } : null;
  }
  const ff = resolveFfmpegBin(ffmpegBin);
  const targetOut = outPath || path.join(os.tmpdir(), `va_strip_${Date.now()}_${Math.random().toString(36).slice(2, 8)}.jpg`);
  const shouldCleanup = !outPath;
  try {
    fs.mkdirSync(path.dirname(targetOut), { recursive: true });
    const inputs = [];
    const filterParts = [];
    valid.forEach((p, idx) => {
      inputs.push('-i', p);
      const padRight = idx < valid.length - 1 ? 2 : 0;
      filterParts.push(`[${idx}:v]scale=184:328:force_original_aspect_ratio=increase,crop=184:328,setsar=1${padRight ? `,pad=iw+${padRight}:ih:0:0:color=0x111827` : ''}[v${idx}]`);
    });
    const labels = valid.map((_, idx) => `[v${idx}]`).join('');
    const filter = `${filterParts.join(';')};${labels}hstack=inputs=${valid.length}[out]`;
    const res = cp.spawnSync(ff, [
      '-y', ...inputs,
      '-filter_complex', filter,
      '-map', '[out]',
      '-frames:v', '1',
      '-q:v', '6',
      targetOut
    ], { stdio: 'ignore', windowsHide: true, timeout: 25000 });
    if (res.status === 0 && fs.existsSync(targetOut)) {
      const buf = fs.readFileSync(targetOut);
      if (buf.length > 300) {
        return { mimeType: 'image/jpeg', data: buf.toString('base64'), bytes: buf.length, panelCount: valid.length, path: shouldCleanup ? '' : targetOut };
      }
    }
  } catch {
    // fallback below
  } finally {
    if (shouldCleanup) {
      try { if (fs.existsSync(targetOut)) fs.unlinkSync(targetOut); } catch {}
    }
  }
  const fb = prepareVisionStillJpeg(valid[Math.floor(valid.length / 2)] || valid[0], ffmpegBin, 540);
  return fb ? { ...fb, panelCount: 1, path: '' } : null;
}

function prepareVideoProxyMp4({
  videoPath,
  audioPath = '',
  outPath = '',
  ffmpegBin = 'ffmpeg',
  fps = 4,
  width = 360,
  maxBytes = 4 * 1024 * 1024
} = {}) {
  if (!videoPath || !fs.existsSync(videoPath)) {
    throw new Error(`Proxy MP4 için kaynak video bulunamadı: ${videoPath}`);
  }
  const ff = resolveFfmpegBin(ffmpegBin);
  const targetOut = outPath || path.join(os.tmpdir(), `va_proxy_${Date.now()}_${Math.random().toString(36).slice(2, 8)}.mp4`);
  fs.mkdirSync(path.dirname(targetOut), { recursive: true });
  const hasAudio = Boolean(audioPath && fs.existsSync(audioPath));

  const encodeAttempt = (w, r, crf, aBr) => {
    const args = ['-y', '-i', videoPath];
    if (hasAudio) {
      args.push('-i', audioPath);
    }
    args.push('-vf', `scale=${w}:-2`, '-r', String(r));
    if (hasAudio) {
      args.push('-map', '0:v:0', '-map', '1:a:0', '-c:a', 'aac', '-ac', '1', '-b:a', aBr, '-shortest');
    } else {
      args.push('-an');
    }
    args.push('-c:v', 'libx264', '-preset', 'veryfast', '-crf', String(crf), '-pix_fmt', 'yuv420p', '-movflags', '+faststart', targetOut);
    return cp.spawnSync(ff, args, { stdio: 'pipe', windowsHide: true, timeout: 120000 });
  };

  let res = encodeAttempt(width, fps, 28, '48k');
  if (res.status !== 0 || !fs.existsSync(targetOut)) {
    const errTxt = String((res && res.stderr) || '').slice(-300);
    throw new Error(`Proxy MP4 kodlanamadı: ${errTxt}`);
  }
  let buf = fs.readFileSync(targetOut);
  if (buf.length > maxBytes) {
    res = encodeAttempt(288, 2.5, 32, '32k');
    if (res.status === 0 && fs.existsSync(targetOut)) {
      buf = fs.readFileSync(targetOut);
    }
  }
  return {
    path: targetOut,
    mimeType: 'video/mp4',
    data: buf.toString('base64'),
    bytes: buf.length,
    hasAudio
  };
}

function extractTwoSecondContactSheets({
  videoPath,
  workDir = '',
  ffmpegBin = 'ffmpeg',
  intervalSec = 2,
  maxSheets = 3
} = {}) {
  if (!videoPath || !fs.existsSync(videoPath)) {
    throw new Error(`2 saniyelik kare çıkarma için video bulunamadı: ${videoPath}`);
  }
  const ff = resolveFfmpegBin(ffmpegBin);
  const safeInterval = Math.max(1, Number(intervalSec) || 2);
  const safeMaxSheets = Math.max(1, Math.min(3, Number(maxSheets) || 3));
  const baseDir = workDir || path.join(os.tmpdir(), `va_2s_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`);
  const framesDir = path.join(baseDir, 'frames_2s');
  fs.rmSync(framesDir, { recursive: true, force: true });
  fs.mkdirSync(framesDir, { recursive: true });

  const ex = cp.spawnSync(ff, [
    '-y', '-i', videoPath,
    '-vf', `fps=1/${safeInterval},scale=200:356:force_original_aspect_ratio=increase,crop=200:356`,
    '-q:v', '5',
    path.join(framesDir, 'f_%03d.jpg')
  ], { stdio: 'pipe', windowsHide: true, timeout: 90000 });
  if (ex.status !== 0) {
    throw new Error(`2s kareler çıkarılamadı: ${String(ex.stderr || '').slice(-240)}`);
  }

  let files = fs.readdirSync(framesDir).filter((f) => f.endsWith('.jpg')).sort();
  if (!files.length) {
    // Fallback for very short videos (< intervalSec)
    cp.spawnSync(ff, [
      '-y', '-i', videoPath,
      '-vf', 'scale=200:356:force_original_aspect_ratio=increase,crop=200:356',
      '-frames:v', '1',
      '-q:v', '5',
      path.join(framesDir, 'f_001.jpg')
    ], { stdio: 'ignore', windowsHide: true, timeout: 30000 });
    files = fs.readdirSync(framesDir).filter((f) => f.endsWith('.jpg')).sort();
  }
  if (!files.length) {
    throw new Error('Videodan hiçbir 2s kare çıkarılamadı.');
  }

  const totalFrames = files.length;
  const maxPerSheet = totalFrames <= safeMaxSheets * 8 ? 8 : 12;
  const targetChunk = Math.min(maxPerSheet, Math.max(1, Math.ceil(totalFrames / safeMaxSheets)));
  const sheets = [];

  for (let start = 0, si = 0; start < totalFrames && si < safeMaxSheets; start += targetChunk, si++) {
    const slice = files.slice(start, start + targetChunk);
    const cols = slice.length <= 2 ? slice.length : (slice.length <= 4 ? 2 : 4);
    const rows = Math.max(1, Math.ceil(slice.length / cols));
    const chunkDir = path.join(baseDir, `chunk_${si}`);
    fs.rmSync(chunkDir, { recursive: true, force: true });
    fs.mkdirSync(chunkDir, { recursive: true });
    slice.forEach((fn, idx) => {
      fs.copyFileSync(path.join(framesDir, fn), path.join(chunkDir, `c_${String(idx + 1).padStart(3, '0')}.jpg`));
    });
    const sheetPath = path.join(baseDir, `sheet_${si}.jpg`);
    const tileRes = cp.spawnSync(ff, [
      '-y',
      '-framerate', '1',
      '-i', path.join(chunkDir, 'c_%03d.jpg'),
      '-vf', `tile=${cols}x${rows}:padding=4:margin=4:color=0x0f172a`,
      '-frames:v', '1',
      '-q:v', '6',
      sheetPath
    ], { stdio: 'pipe', windowsHide: true, timeout: 30000 });
    if (tileRes.status === 0 && fs.existsSync(sheetPath)) {
      const buf = fs.readFileSync(sheetPath);
      if (buf.length > 200) {
        sheets.push({
          mimeType: 'image/jpeg',
          data: buf.toString('base64'),
          bytes: buf.length,
          path: sheetPath,
          startSec: start * safeInterval,
          endSec: (start + slice.length - 1) * safeInterval,
          frameCount: slice.length,
          cols,
          rows
        });
      }
    }
  }

  return { sheets, totalFrames, intervalSec: safeInterval };
}

async function callAiVideoWatch({
  videoPath,
  audioPath = '',
  prompt = '',
  workDir = '',
  jsonMode = true,
  maxOutputTokens = 2000,
  temperature = 0.15,
  ffmpegBin = 'ffmpeg',
  localLlm = null,
  maxNativeWaves = 4,
  waveDelaysMs = [15000, 30000, 45000, 60000],
  nativeTimeoutMs = 120000,
  onStatus = null,
  fetchImpl = fetch
} = {}) {
  const safeWork = workDir || path.join(os.tmpdir(), `va_vidwatch_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`);
  fs.mkdirSync(safeWork, { recursive: true });
  const errors = [];

  // Phase 1: Native Video+Audio Watch via OpenRouter :free (patient cooldown waves!)
  const openrouterSpec = PROVIDER_CATALOG.openrouter;
  const openrouterKeys = resolveOrderedKeys('openrouter').filter((k) => !VIDEO_KEY_UNSUPPORTED.has(`openrouter:${k}`));
  const videoModels = (openrouterSpec.videoModels || []).filter((m) => !MODEL_DEAD.has(`openrouter:${m}`));

  if (openrouterKeys.length > 0 && videoModels.length > 0) {
    let proxy = null;
    try {
      const proxyPath = path.join(safeWork, 'proxy_watch.mp4');
      proxy = prepareVideoProxyMp4({ videoPath, audioPath, outPath: proxyPath, ffmpegBin });
    } catch (pxErr) {
      errors.push(`proxy_mp4: ${String((pxErr && pxErr.message) || pxErr).slice(0, 160)}`);
    }

    if (proxy && proxy.data) {
      const nativeContent = [
        { type: 'text', text: String(prompt || 'Watch this entire video carefully and audit it in strict JSON.') },
        { type: 'video_url', video_url: { url: `data:${proxy.mimeType};base64,${proxy.data}` } }
      ];
      const waves = Math.max(1, Number(maxNativeWaves) || 4);
      for (let wave = 1; wave <= waves; wave++) {
        const waveKeys = resolveOrderedKeys('openrouter').filter((k) => !VIDEO_KEY_UNSUPPORTED.has(`openrouter:${k}`));
        const waveModels = (openrouterSpec.videoModels || []).filter((m) => !MODEL_DEAD.has(`openrouter:${m}`));
        if (!waveKeys.length || !waveModels.length) break;

        for (let ki = 0; ki < waveKeys.length; ki++) {
          const key = waveKeys[ki];
          const keyTag = `...${key.slice(-4)}`;
          let keyBlocked = false;

          for (let mi = 0; mi < waveModels.length && !keyBlocked; mi++) {
            const model = waveModels[mi];
            if (typeof onStatus === 'function') {
              onStatus({
                phase: 'trying_native',
                wave,
                maxWaves: waves,
                model,
                keyTag,
                hasAudio: proxy.hasAudio
              });
            }
            try {
              let useJson = jsonMode;
              let attempt = await callSingleEndpoint({
                endpoint: openrouterSpec.endpoint,
                apiKey: key,
                model,
                content: nativeContent,
                jsonMode: useJson,
                maxOutputTokens,
                temperature,
                timeoutMs: nativeTimeoutMs,
                extraHeaders: openrouterSpec.extraHeaders,
                fetchImpl
              });
              if (!attempt.res.ok && attempt.res.status === 400 && /reasoning_effort/i.test(attempt.rawText)) {
                attempt = await callSingleEndpoint({
                  endpoint: openrouterSpec.endpoint,
                  apiKey: key,
                  model,
                  content: nativeContent,
                  jsonMode: useJson,
                  reasoningEffort: null,
                  maxOutputTokens,
                  temperature,
                  timeoutMs: nativeTimeoutMs,
                  extraHeaders: openrouterSpec.extraHeaders,
                  fetchImpl
                });
              }
              if (!attempt.res.ok && attempt.res.status === 400 && useJson && /response_format|json_object|json mode|unsupported/i.test(attempt.rawText)) {
                useJson = false;
                attempt = await callSingleEndpoint({
                  endpoint: openrouterSpec.endpoint,
                  apiKey: key,
                  model,
                  content: nativeContent,
                  jsonMode: false,
                  reasoningEffort: null,
                  maxOutputTokens,
                  temperature,
                  timeoutMs: nativeTimeoutMs,
                  extraHeaders: openrouterSpec.extraHeaders,
                  fetchImpl
                });
              }

              if (!attempt.res.ok) {
                const snippet = attempt.rawText.replace(/\s+/g, ' ').slice(0, 180);
                const msg = `openrouter/${model} [${keyTag}] HTTP ${attempt.res.status}: ${snippet}`;
                errors.push(msg);
                console.warn(`[video-watch] ${msg}`);
                if (attempt.res.status === 402 && /video|balance|credit|upgrade to a paid/i.test(attempt.rawText)) {
                  // Do NOT poison text/image key; mark video-only unsupported and skip remaining video waves!
                  VIDEO_KEY_UNSUPPORTED.add(`openrouter:${key}`);
                  keyBlocked = true;
                  break;
                }
                if (attempt.res.status === 401 || attempt.res.status === 402 || attempt.res.status === 403) {
                  markProviderKeyInvalid('openrouter', key);
                  keyBlocked = true;
                  break;
                }
                if (attempt.res.status === 404) {
                  MODEL_DEAD.add(`openrouter:${model}`);
                  markProviderModelCooldown('openrouter', model, MODEL_404_COOLDOWN_MS);
                }
                continue;
              }

              const data = JSON.parse(attempt.rawText);
              const rawOut = extractMessageText(data);
              const cleanOut = stripThinkAndFences(rawOut);
              if (!cleanOut.trim()) {
                errors.push(`openrouter/${model} [${keyTag}] boş yanıt döndürdü`);
                continue;
              }
              MODEL_COOLDOWN_UNTIL.delete(modelKeyTag('openrouter', key, model));
              MODEL_COOLDOWN_UNTIL.delete(modelKeyTag('openrouter', '*', model));
              return {
                ok: true,
                mode: (proxy.hasAudio && /omni/i.test(model)) ? 'native_video_audio' : 'native_video',
                provider: 'openrouter',
                model,
                text: cleanOut,
                rawText: rawOut,
                wavesUsed: wave,
                hasAudio: proxy.hasAudio,
                proxyBytes: proxy.bytes
              };
            } catch (err) {
              const msg = `openrouter/${model} [${keyTag}]: ${String((err && err.message) || err).slice(0, 160)}`;
              errors.push(msg);
              console.warn(`[video-watch] ${msg}`);
            }
          }
        }

        const remainingKeys = resolveOrderedKeys('openrouter').filter((k) => !VIDEO_KEY_UNSUPPORTED.has(`openrouter:${k}`));
        const remainingModels = (openrouterSpec.videoModels || []).filter((m) => !MODEL_DEAD.has(`openrouter:${m}`));
        if (!remainingKeys.length || !remainingModels.length) {
          break;
        }

        if (wave < waves) {
          const delayMs = Number(Array.isArray(waveDelaysMs) ? (waveDelaysMs[wave - 1] != null ? waveDelaysMs[wave - 1] : 30000) : 30000);
          const lastError = errors[errors.length - 1] || 'HTTP 429/meşgul';
          if (typeof onStatus === 'function') {
            onStatus({
              phase: 'cooldown',
              wave,
              maxWaves: waves,
              delaySec: Math.max(0, Math.round(delayMs / 1000)),
              lastError
            });
          }
          if (delayMs > 0) {
            await new Promise((r) => setTimeout(r, delayMs));
          }
        }
      }
    }
  } else {
    errors.push('OpenRouter video izleme anahtarı veya modeli yok');
  }

  const mergeContactSheetVerdicts = (sheetResults) => {
    const scores = sheetResults
      .map((r) => Number(r.overall_score) || 0)
      .filter((n) => n > 0);
    const mergedScore = scores.length
      ? Number((scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1))
      : 0;
    const mergedScenesMap = new Map();
    const motionNotes = [];
    const summaries = [];
    for (const r of sheetResults) {
      const mn = String(r.motion_notes || '').trim();
      if (mn && !motionNotes.includes(mn)) motionNotes.push(mn);
      const sm = String(r.summary || '').trim();
      if (sm && !summaries.includes(sm)) summaries.push(sm);
      for (const sc of (Array.isArray(r.scenes) ? r.scenes : [])) {
        if (!sc || typeof sc !== 'object') continue;
        const idx = Number(sc.sceneIndex);
        if (!Number.isFinite(idx)) continue;
        if (!mergedScenesMap.has(idx)) {
          mergedScenesMap.set(idx, {
            sceneIndex: idx,
            score: Number(sc.score) || 0,
            defects: Array.isArray(sc.defects) ? [...new Set(sc.defects.map(String).filter(Boolean))] : [],
            fixes: Array.isArray(sc.fixes) ? [...sc.fixes] : []
          });
        } else {
          const cur = mergedScenesMap.get(idx);
          const scScore = Number(sc.score) || 0;
          if (scScore > 0 && (!cur.score || scScore < cur.score)) cur.score = scScore;
          if (Array.isArray(sc.defects)) {
            for (const d of sc.defects.map(String).filter(Boolean)) {
              if (!cur.defects.includes(d)) cur.defects.push(d);
            }
          }
          if (Array.isArray(sc.fixes)) {
            for (const fx of sc.fixes) {
              const key = JSON.stringify(fx);
              if (!cur.fixes.some((e) => JSON.stringify(e) === key)) cur.fixes.push(fx);
            }
          }
        }
      }
    }
    return {
      overall_score: mergedScore,
      approved: mergedScore >= 9 || sheetResults.every((r) => r.approved === true),
      audio_sync_ok: sheetResults.every((r) => r.audio_sync_ok !== false),
      motion_notes: motionNotes.join(' | '),
      summary: summaries.join(' | '),
      scenes: [...mergedScenesMap.values()].sort((a, b) => a.sceneIndex - b.sceneIndex)
    };
  };

  // Phase 2: Last resort ONLY after ALL native video waves fail -> 2-second frame contact sheets
  // Step 2A: Cloud fast path — audit ONE contact sheet at a time so each call stays << 7,000 Groq ITPM!
  if (typeof onStatus === 'function') {
    onStatus({
      phase: 'fallback_2s',
      message: 'Video+Ses izleyiciler tüm denemelerde meşgul kaldı — son çare olarak her 2 saniyeden 1 kare alınıp Qwen 3.8\'e izletiliyor...'
    });
  }
  const sheetPack = extractTwoSecondContactSheets({
    videoPath,
    workDir: safeWork,
    ffmpegBin,
    intervalSec: 2,
    maxSheets: 3
  });

  let cloudErr = null;
  try {
    const cloudResults = [];
    let lastCloudProvider = '';
    let lastCloudModel = '';
    for (let si = 0; si < sheetPack.sheets.length; si++) {
      const s = sheetPack.sheets[si];
      const singleSheetCloudPrompt = [
        `CHRONOLOGICAL 2-SECOND VIDEO CONTACT SHEETS (Sheet ${si + 1}/${sheetPack.sheets.length}, ${s.frameCount} frames, ${s.cols}x${s.rows} grid covering ${s.startSec}s–${s.endSec}s, ${sheetPack.totalFrames} frames total, 1 frame every ${sheetPack.intervalSec}s):`,
        `Audit ONLY the frames visible in this sheet against the matching timeline segment below.`,
        '',
        String(prompt || 'Inspect all frames chronologically and audit the entire video in strict JSON.')
      ].join('\n');
      const fbRes = await callAiProvider({
        parts: [
          { text: singleSheetCloudPrompt },
          { inlineData: { mimeType: s.mimeType, data: s.data } }
        ],
        jsonMode,
        maxOutputTokens: Math.min(maxOutputTokens, 1400),
        temperature,
        timeoutMs: 65000,
        localLlm,
        providerOrder: ['groq', 'openrouter'],
        fetchImpl
      });
      lastCloudProvider = fbRes.provider || lastCloudProvider;
      lastCloudModel = fbRes.model || lastCloudModel;
      const parsed = extractJsonClean(fbRes.rawText || fbRes.text);
      const obj = Array.isArray(parsed) ? (parsed.find((x) => x && typeof x === 'object') || null) : parsed;
      if (obj && typeof obj === 'object') cloudResults.push(obj);
      else if (sheetPack.sheets.length === 1) {
        return {
          ok: true,
          mode: 'fallback_2s_frames',
          provider: fbRes.provider,
          model: fbRes.model,
          text: fbRes.text,
          rawText: fbRes.rawText,
          totalFrames: sheetPack.totalFrames,
          intervalSec: sheetPack.intervalSec,
          nativeErrors: errors.slice(-6)
        };
      }
    }
    if (cloudResults.length > 0) {
      const mergedJson = JSON.stringify(mergeContactSheetVerdicts(cloudResults));
      return {
        ok: true,
        mode: 'fallback_2s_frames',
        provider: lastCloudProvider,
        model: lastCloudModel,
        text: mergedJson,
        rawText: mergedJson,
        totalFrames: sheetPack.totalFrames,
        intervalSec: sheetPack.intervalSec,
        sheetsAudited: cloudResults.length,
        nativeErrors: errors.slice(-6)
      };
    }
    throw new Error('Bulut 2s kare şeritlerinden geçerli JSON dönmedi.');
  } catch (err) {
    cloudErr = err;
    errors.push(`fallback_cloud: ${String((err && err.message) || err).slice(0, 160)}`);
  }

  // Step 2B: Local 6 GB VRAM safe path — audit ONE contact sheet at a time and merge results!
  if (isLocalCurrentlyReachable(localLlm)) {
    const sheetResults = [];
    let lastLocalModel = '';
    for (let si = 0; si < sheetPack.sheets.length; si++) {
      const s = sheetPack.sheets[si];
      if (typeof onStatus === 'function') {
        onStatus({
          phase: 'fallback_2s_local_sheet',
          sheetIndex: si + 1,
          totalSheets: sheetPack.sheets.length,
          startSec: s.startSec,
          endSec: s.endSec
        });
      }
      const singleSheetPrompt = [
        `CHRONOLOGICAL 2-SECOND CONTACT SHEET ${si + 1}/${sheetPack.sheets.length}: ${s.frameCount} frames (${s.cols}x${s.rows} grid, left-to-right, top-to-bottom) covering ${s.startSec}s–${s.endSec}s (1 frame every ${sheetPack.intervalSec}s).`,
        `Audit ONLY the frames visible in this sheet against the matching timeline segment below. Do not invent flaws for scenes outside this sheet's time window.`,
        '',
        String(prompt || 'Inspect all frames chronologically and audit this video segment in strict JSON.')
      ].join('\n');
      try {
        const localRes = await callAiProvider({
          parts: [
            { text: singleSheetPrompt },
            { inlineData: { mimeType: s.mimeType, data: s.data } }
          ],
          jsonMode,
          maxOutputTokens: Math.min(maxOutputTokens, 1200),
          temperature,
          timeoutMs: 300000,
          localLlm,
          providerOrder: ['local'],
          fetchImpl
        });
        lastLocalModel = localRes.model || lastLocalModel;
        const parsed = extractJsonClean(localRes.rawText || localRes.text);
        const obj = Array.isArray(parsed) ? (parsed.find((x) => x && typeof x === 'object') || null) : parsed;
        if (obj && typeof obj === 'object') {
          sheetResults.push(obj);
        }
      } catch (locErr) {
        const lm = `fallback_local_sheet_${si + 1}: ${String((locErr && locErr.message) || locErr).slice(0, 160)}`;
        errors.push(lm);
        console.warn(`[video-watch] ${lm}`);
      }
    }

    if (sheetResults.length > 0) {
      const mergedJson = JSON.stringify(mergeContactSheetVerdicts(sheetResults));
      return {
        ok: true,
        mode: 'fallback_2s_frames',
        provider: 'local',
        model: lastLocalModel,
        text: mergedJson,
        rawText: mergedJson,
        totalFrames: sheetPack.totalFrames,
        intervalSec: sheetPack.intervalSec,
        sheetsAudited: sheetResults.length,
        nativeErrors: errors.slice(-6)
      };
    }
  }

  throw cloudErr || new Error(`Final video izleme başarısız (${errors.slice(-3).join(' | ')})`);
}

function prepareVisionStillJpeg(filePath, ffmpegBin, width = 540) {
  if (!filePath || !fs.existsSync(filePath)) return null;
  const ff = resolveFfmpegBin(ffmpegBin);
  const tmpOut = path.join(os.tmpdir(), `va_vision_${Date.now()}_${Math.random().toString(36).slice(2, 8)}.jpg`);
  try {
    const res = cp.spawnSync(ff, [
      '-y', '-i', filePath,
      '-vf', `scale=${Math.max(320, Math.min(960, Number(width) || 540))}:-2`,
      '-q:v', '6',
      tmpOut
    ], { stdio: 'ignore', windowsHide: true, timeout: 15000 });
    if (res.status === 0 && fs.existsSync(tmpOut)) {
      const buf = fs.readFileSync(tmpOut);
      if (buf.length > 200) {
        return { mimeType: 'image/jpeg', data: buf.toString('base64'), bytes: buf.length };
      }
    }
  } catch {
    // Fallback to raw image below
  } finally {
    try { if (fs.existsSync(tmpOut)) fs.unlinkSync(tmpOut); } catch {}
  }
  try {
    const buf = fs.readFileSync(filePath);
    const ext = path.extname(filePath).toLowerCase();
    const mimeType = ext === '.png' ? 'image/png' : 'image/jpeg';
    return { mimeType, data: buf.toString('base64'), bytes: buf.length };
  } catch {
    return null;
  }
}

function postLocalHttpJson({ endpoint, apiKey, payload, timeoutMs }) {
  return new Promise((resolve, reject) => {
    const u = new URL(endpoint);
    const mod = u.protocol === 'https:' ? https : http;
    const bodyBuf = Buffer.from(JSON.stringify(payload), 'utf8');
    const headers = {
      'Content-Type': 'application/json',
      'Content-Length': bodyBuf.length,
      'Connection': 'close'
    };
    if (apiKey && apiKey !== 'local') {
      headers.Authorization = `Bearer ${apiKey}`;
    }
    let settled = false;
    const finish = (fn, val) => {
      if (settled) return;
      settled = true;
      fn(val);
    };
    const req = mod.request({
      protocol: u.protocol,
      hostname: u.hostname,
      port: u.port || (u.protocol === 'https:' ? 443 : 80),
      path: `${u.pathname}${u.search}`,
      method: 'POST',
      headers
    }, (res) => {
      const chunks = [];
      res.on('data', (chunk) => chunks.push(chunk));
      res.on('end', () => {
        const rawText = Buffer.concat(chunks).toString('utf8');
        const status = Number(res.statusCode) || 0;
        finish(resolve, { res: { ok: status >= 200 && status < 300, status }, rawText });
      });
      res.on('error', (err) => finish(reject, err));
    });
    req.setTimeout(Math.max(5000, Number(timeoutMs) || 240000), () => {
      req.destroy(new Error(`Local LLM timeout (${Math.round((Number(timeoutMs) || 240000) / 1000)}s)`));
    });
    req.on('error', (err) => finish(reject, err));
    req.write(bodyBuf);
    req.end();
  });
}

async function callSingleEndpoint({
  endpoint,
  apiKey,
  model,
  content,
  jsonMode = false,
  reasoningEffort = 'auto',
  maxOutputTokens = 4096,
  temperature = 0.35,
  timeoutMs = 60000,
  extraHeaders = {},
  fetchImpl = fetch
}) {
  const headers = {
    'Content-Type': 'application/json',
    ...extraHeaders
  };
  if (apiKey && apiKey !== 'local') {
    headers.Authorization = `Bearer ${apiKey}`;
  }
  const isGroq = String(endpoint || '').includes('api.groq.com');
  const requestedTokens = Math.max(128, Math.min(16384, Number(maxOutputTokens) || 4096));
  const isHighReasoning = reasoningEffort === 'high' || reasoningEffort === 'medium';
  const safeTokens = isGroq
    ? Math.min(requestedTokens, Array.isArray(content) ? 950 : (isHighReasoning ? 6000 : 3800))
    : requestedTokens;
  const payload = {
    model,
    messages: [{ role: 'user', content }],
    temperature,
    max_tokens: safeTokens
  };
  if (reasoningEffort === 'auto') {
    if (isGroq) {
      if (/qwen3/i.test(String(model || ''))) payload.reasoning_effort = 'none';
      else if (/gpt-oss/i.test(String(model || ''))) payload.reasoning_effort = 'low';
    }
  } else if (typeof reasoningEffort === 'string' && reasoningEffort.trim()) {
    const reqEff = reasoningEffort.trim();
    if (!isGroq || /gpt-oss/i.test(String(model || '')) || reqEff === 'none') {
      payload.reasoning_effort = reqEff;
    }
  }
  if (jsonMode) {
    payload.response_format = { type: 'json_object' };
  }
  const isLocalHttp = fetchImpl === fetch && /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?\//i.test(String(endpoint || ''));
  if (isLocalHttp) {
    return postLocalHttpJson({ endpoint, apiKey, payload, timeoutMs });
  }
  const res = await fetchImpl(endpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(timeoutMs)
  });
  const rawText = await res.text();
  return { res, rawText };
}

async function callAiProvider({
  parts = null,
  prompt = '',
  images = null,
  jsonMode = false,
  reasoningEffort = 'auto',
  maxOutputTokens = 4096,
  temperature = 0.35,
  timeoutMs = 65000,
  localLlm = null,
  providerOrder = DEFAULT_PROVIDER_ORDER,
  fetchImpl = fetch
} = {}) {
  const needVision = hasVisionContent(parts, images);
  const content = partsToOpenAiContent({ parts, prompt, images });
  const order = Array.isArray(providerOrder) && providerOrder.length ? providerOrder : DEFAULT_PROVIDER_ORDER;
  const errors = [];
  let sawQuota = false;
  let sawPayloadTooLarge = false;

  let groqRetriedAfterWait = false;
  for (let pass = 0; pass < 2; pass++) {
    let shortestPerMinuteWaitMs = 0;
    let skippedInPass0 = false;
    let localClosedInPass0 = false;
    for (let oi = 0; oi < order.length; oi++) {
      const rawPid = order[oi];
      const pid = String(rawPid || '').trim().toLowerCase();
      const spec = PROVIDER_CATALOG[pid];
      if (!spec) continue;

      if (pid === 'local') {
        if (!isLocalCurrentlyReachable(localLlm)) continue;
        const cfg = resolveLocalConfig(localLlm);
        const localModel = needVision
          ? (cfg.visionModel || cfg.textModel)
          : (cfg.textModel || cfg.visionModel);
        if (!localModel) continue;
        const localEndpoint = `${cfg.endpoint.replace(/\/+$/, '')}/chat/completions`;
        const localTimeout = Math.max(timeoutMs, (Number(cfg.timeoutSec) || 240) * 1000, needVision ? 480000 : 240000);
        const localMaxTokens = jsonMode ? Math.max(1600, Number(maxOutputTokens) || 1600) : maxOutputTokens;
        const maxLocalTries = fetchImpl === fetch ? 2 : 1;
        for (let lTry = 0; lTry < maxLocalTries; lTry++) {
          try {
            // Never send response_format: json_object to LM Studio (causes HTTP 400/500 on Gemma-3)
            const attempt = await callSingleEndpoint({
              endpoint: localEndpoint,
              apiKey: cfg.apiKey || 'local',
              model: localModel,
              content,
              jsonMode: false,
              maxOutputTokens: localMaxTokens,
              temperature,
              timeoutMs: localTimeout,
              fetchImpl
            });
            if (!attempt.res.ok) {
              const msg = `local/${localModel} HTTP ${attempt.res.status}: ${attempt.rawText.replace(/\s+/g, ' ').slice(0, 180)}`;
              errors.push(msg);
              console.warn(`[ai-router] ${msg}`);
              break;
            }
            const data = JSON.parse(attempt.rawText);
            const text = stripThinkAndFences(extractMessageText(data));
            if (!text.trim()) {
              errors.push(`local/${localModel} boş yanıt döndürdü`);
              break;
            }
            return { text, rawText: extractMessageText(data), provider: 'local', model: localModel };
          } catch (err) {
            const causeTxt = err && err.cause ? ` (${err.cause.code || err.cause.message || ''})` : '';
            const rawErr = `${String((err && err.message) || err)}${causeTxt}`;
            const isPortClosed = /ECONNREFUSED|AggregateError/i.test(rawErr) || (err && err.name === 'AggregateError');
            if (isPortClosed) {
              LOCAL_UNREACHABLE_UNTIL = Date.now() + LOCAL_UNREACHABLE_COOLDOWN_MS;
              if (pass === 0) localClosedInPass0 = true;
              console.warn('[ai-router] Yerel AI sunucusu kapalı (port erişilemedi) -> 5dk boyunca bulut sağlayıcılar kullanılacak.');
              errors.push(`local/${localModel}: Yerel AI sunucusu kapalı`);
              break;
            }
            const isTransientNet = /fetch failed|ECONNRESET|EPIPE|socket hang up|UND_ERR_SOCKET/i.test(rawErr);
            if (isTransientNet && lTry < maxLocalTries - 1) {
              console.warn(`[ai-router] local/${localModel} geçici bağlantı hatası (${rawErr.slice(0, 120)}) -> 1.5s sonra tekrar deneniyor...`);
              await new Promise((r) => setTimeout(r, 1500));
              continue;
            }
            const msg = `local/${localModel}: ${rawErr.slice(0, 160)}`;
            errors.push(msg);
            console.warn(`[ai-router] ${msg}`);
            break;
          }
        }
        continue;
      }

      const hasOtherConfiguredProvider = order.some((otherPid) => {
        const op = String(otherPid || '').trim().toLowerCase();
        if (!op || op === pid) return false;
        if (op === 'local') return isLocalCurrentlyReachable(localLlm);
        return resolveOrderedKeys(op).length > 0;
      });
      const nowTs = Date.now();
      let keys = resolveOrderedKeys(pid);
      if (pass === 0 && hasOtherConfiguredProvider) {
        const beforeKeys = keys.length;
        keys = keys.filter((k) => (DAILY_KEY_COOLDOWN_UNTIL.get(`${pid}:${k}`) || 0) <= nowTs);
        if (keys.length < beforeKeys) skippedInPass0 = true;
      }
      if (pass === 0 && pid === 'groq' && keys.length > 1) {
        keys = rotateHealthyKeysRoundRobin(pid, keys);
      }
      if (!keys.length) continue;

      const rawModels = needVision ? spec.visionModels : spec.textModels;
      const skipCoolingOpenRouter = pass === 0 && pid === 'openrouter' && hasOtherConfiguredProvider;

      let groqPerMinuteWaitMs = 0;
      for (let ki = 0; ki < keys.length; ki++) {
        const key = keys[ki];
        const keyTag = `...${key.slice(-4)}`;
        const ordered = orderModelsForProviderKey(pid, key, rawModels, {
          includeCooling: !skipCoolingOpenRouter,
          filterDaily: pass === 0 && hasOtherConfiguredProvider,
          nowTs
        });
        if (pass === 0 && ordered.filteredCount > 0) skippedInPass0 = true;
        const models = ordered.models;
        if (!models.length) continue;
        let keyBlocked = false;

        const perModelTimeoutMs = pid === 'openrouter' ? Math.min(timeoutMs, 30000) : timeoutMs;
        for (let mi = 0; mi < models.length && !keyBlocked; mi++) {
          const model = models[mi];
          try {
            let useJsonMode = jsonMode;
            let attempt = await callSingleEndpoint({
              endpoint: spec.endpoint,
              apiKey: key,
              model,
              content,
              jsonMode: useJsonMode,
              reasoningEffort,
              maxOutputTokens,
              temperature,
              timeoutMs: perModelTimeoutMs,
              extraHeaders: spec.extraHeaders,
              fetchImpl
            });

            if (!attempt.res.ok && attempt.res.status === 400 && /reasoning_effort/i.test(attempt.rawText)) {
              attempt = await callSingleEndpoint({
                endpoint: spec.endpoint,
                apiKey: key,
                model,
                content,
                jsonMode: useJsonMode,
                reasoningEffort: null,
                maxOutputTokens,
                temperature,
                timeoutMs: perModelTimeoutMs,
                extraHeaders: spec.extraHeaders,
                fetchImpl
              });
            }

            if (!attempt.res.ok && attempt.res.status === 400 && useJsonMode && /response_format|json_object|json mode|unsupported|failed to validate json/i.test(attempt.rawText)) {
              useJsonMode = false;
              attempt = await callSingleEndpoint({
                endpoint: spec.endpoint,
                apiKey: key,
                model,
                content,
                jsonMode: false,
                reasoningEffort: null,
                maxOutputTokens,
                temperature,
                timeoutMs: perModelTimeoutMs,
                extraHeaders: spec.extraHeaders,
                fetchImpl
              });
            }

            if (!attempt.res.ok) {
              const snippet = attempt.rawText.replace(/\s+/g, ' ').slice(0, 180);
              const msg = `${pid}/${model} [${keyTag}] HTTP ${attempt.res.status}: ${snippet}`;
              errors.push(msg);
              console.warn(`[ai-router] ${msg}`);
              if (attempt.res.status === 413 || (attempt.res.status === 429 && /Request too large/i.test(attempt.rawText))) {
                sawPayloadTooLarge = true;
                continue;
              }
              if (attempt.res.status === 429) {
                sawQuota = true;
                const isDailyQuota = /tokens per day|requests per day|rate limit per day|\bper day\b|TPD|RPD|free-models-per-day/i.test(attempt.rawText);
                const isWholeKeyDaily = /free-models-per-day/i.test(attempt.rawText);
                if (isDailyQuota) {
                  if (isWholeKeyDaily) {
                    DAILY_KEY_COOLDOWN_UNTIL.set(`${pid}:${key}`, Date.now() + 30 * 60 * 1000);
                    markProviderKeyQuota(pid, key, 30 * 60 * 1000);
                    keyBlocked = true;
                    break;
                  }
                  DAILY_MODEL_COOLDOWN_UNTIL.set(modelKeyTag(pid, key, model), Date.now() + 30 * 60 * 1000);
                  markProviderModelCooldown(pid, model, 30 * 60 * 1000, key);
                  continue;
                }
                const isPerMinute = /per minute|OTPM|ITPM|TPM|RPM|try again in \d+(\.\d+)?s/i.test(attempt.rawText);
                if (isPerMinute) {
                  const retryM = attempt.rawText.match(/try again in\s+(\d+(?:\.\d+)?)\s*s/i);
                  const waitMs = retryM ? Math.min(45000, Math.max(4000, Math.ceil(Number(retryM[1]) * 1000) + 1200)) : 16000;
                  if (!shortestPerMinuteWaitMs || waitMs < shortestPerMinuteWaitMs) {
                    shortestPerMinuteWaitMs = waitMs;
                  }
                  if (pid === 'groq' && (!groqPerMinuteWaitMs || waitMs < groqPerMinuteWaitMs)) {
                    groqPerMinuteWaitMs = waitMs;
                  }
                  if (mi < models.length - 1) {
                    markProviderModelCooldown(pid, model, waitMs, key);
                    continue;
                  }
                  markProviderKeyQuota(pid, key, waitMs);
                  keyBlocked = true;
                  break;
                }
                markProviderKeyQuota(pid, key, KEY_COOLDOWN_MS);
                keyBlocked = true;
                break;
              }
              if (attempt.res.status === 401 || attempt.res.status === 403 || attempt.res.status === 402) {
                markProviderKeyInvalid(pid, key);
                keyBlocked = true;
                break;
              }
              if (attempt.res.status === 404) {
                MODEL_DEAD.add(`${pid}:${model}`);
                markProviderModelCooldown(pid, model, MODEL_404_COOLDOWN_MS);
                continue;
              }
              if (attempt.res.status === 500 || attempt.res.status === 502 || attempt.res.status === 503 || attempt.res.status === 504) {
                markProviderModelCooldown(pid, model, MODEL_TRANSIENT_COOLDOWN_MS, key);
                continue;
              }
              continue;
            }

            const data = JSON.parse(attempt.rawText);
            const rawOut = extractMessageText(data);
            const cleanOut = stripThinkAndFences(rawOut);
            if (!cleanOut.trim()) {
              errors.push(`${pid}/${model} [${keyTag}] boş yanıt döndürdü`);
              continue;
            }
            MODEL_COOLDOWN_UNTIL.delete(modelKeyTag(pid, key, model));
            return { text: cleanOut, rawText: rawOut, provider: pid, model };
          } catch (err) {
            const msg = `${pid}/${model} [${keyTag}]: ${String((err && err.message) || err).slice(0, 160)}`;
            errors.push(msg);
            console.warn(`[ai-router] ${msg}`);
            if (err && (err.name === 'TimeoutError' || err.name === 'AbortError' || /timeout|aborted/i.test(String(err.message || '')))) {
              markProviderModelCooldown(pid, model, 5 * 60 * 1000, key);
            }
          }
        }
      }
      // Avoid 4+ minute local Gemma-3 failover when Groq just hit a short per-minute 429 bucket!
      if (pid === 'groq' && !groqRetriedAfterWait && groqPerMinuteWaitMs > 0 && groqPerMinuteWaitMs <= 45000 && fetchImpl === fetch) {
        groqRetriedAfterWait = true;
        const waitSec = Math.round(groqPerMinuteWaitMs / 1000);
        console.log(`[ai-router] Groq dakikalık hız limiti -> ${waitSec}s beklenip Groq tekrar deneniyor (yerel 4 dk beklemek yerine)...`);
        try {
          require('./production-telemetry').event(`⏳ Groq hız limiti: ${waitSec}s bekleniyor...`, 'info');
        } catch {}
        await new Promise((r) => setTimeout(r, groqPerMinuteWaitMs));
        oi -= 1;
        continue;
      }
    }
    if (pass === 0) {
      let waitCandidateMs = shortestPerMinuteWaitMs;
      if (!waitCandidateMs && order.includes('groq') && fetchImpl === fetch) {
        const nowCheck = Date.now();
        let earliestExpiry = Infinity;
        for (const [ck, until] of KEY_COOLDOWN_UNTIL.entries()) {
          if (ck.startsWith('groq:') && until > nowCheck && until < earliestExpiry) earliestExpiry = until;
        }
        for (const [cm, until] of MODEL_COOLDOWN_UNTIL.entries()) {
          if (cm.startsWith('groq:') && !cm.includes(':dead') && until > nowCheck && until < earliestExpiry) earliestExpiry = until;
        }
        if (Number.isFinite(earliestExpiry)) {
          const diffMs = earliestExpiry - nowCheck + 500;
          if (diffMs > 0 && diffMs <= 48000) waitCandidateMs = diffMs;
        }
      }
      // Only wait in real production (skip long wait if caller injected a mock fetchImpl in unit tests)
      if (waitCandidateMs > 0 && fetchImpl === fetch) {
        console.log(`[ai-router] Dakikalık hız limiti (OTPM/ITPM) -> ${Math.round(waitCandidateMs / 1000)}s beklenip tekrar deneniyor...`);
        await new Promise((r) => setTimeout(r, waitCandidateMs));
        continue;
      }
      if (skippedInPass0 || localClosedInPass0) {
        console.log('[ai-router] Pass 0 atlanan/kapalı sağlayıcı sonrası Pass 1 bulut yedeği hemen deneniyor...');
        continue;
      }
    }
    break;
  }

  const err = new Error(
    errors.length
      ? `Tüm ücretsiz AI sağlayıcıları yanıt veremedi (${errors.slice(-3).join(' | ')})`
      : 'Aktif ücretsiz AI sağlayıcısı yok. Araçlar → AI Motoru (0 TL) bölümünden Groq, OpenRouter veya Mistral anahtarı ekle.'
  );
  err.statusCode = errors.length ? (sawQuota ? 429 : (sawPayloadTooLarge ? 413 : 503)) : 401;
  err.code = sawQuota ? 'API_QUOTA_EXHAUSTED' : (sawPayloadTooLarge ? 'PAYLOAD_TOO_LARGE' : (errors.length ? 'AI_PROVIDERS_FAILED' : 'NO_AI_PROVIDER'));
  throw err;
}

async function callAiJson({
  parts = null,
  prompt = '',
  images = null,
  schema = null,
  reasoningEffort = 'auto',
  maxOutputTokens = 4096,
  temperature = 0.35,
  timeoutMs = 65000,
  localLlm = null,
  providerOrder = DEFAULT_PROVIDER_ORDER,
  unwrapObject = true,
  fetchImpl = fetch
} = {}) {
  const hint = schema ? compactSchemaHint(schema) : '';
  const finalPrompt = prompt ? `${prompt}${hint}` : '';
  const finalParts = Array.isArray(parts) && parts.length
    ? (hint ? parts.concat([{ text: hint }]) : parts)
    : null;
  const res = await callAiProvider({
    parts: finalParts,
    prompt: finalPrompt,
    images,
    jsonMode: true,
    reasoningEffort,
    maxOutputTokens,
    temperature,
    timeoutMs,
    localLlm,
    providerOrder,
    fetchImpl
  });
  const data = extractJsonClean(res.rawText || res.text, { unwrapObject });
  if (data == null) {
    const err = new Error(`${res.provider}/${res.model} geçerli JSON döndürmedi.`);
    err.statusCode = 502;
    throw err;
  }
  return {
    data,
    text: res.text,
    provider: res.provider,
    model: res.model
  };
}

async function callAiVisionBatched({
  scenesMeta = [],
  promptBuilder,
  stillPaths = [],
  imagesBase64 = [],
  maxPerBatch = 3,
  ffmpegBin = 'ffmpeg',
  localLlm = null,
  providerOrder = DEFAULT_PROVIDER_ORDER,
  timeoutMs = 75000,
  maxOutputTokens = 1400,
  temperature = 0.15,
  fetchImpl = fetch
} = {}) {
  const total = Math.max(scenesMeta.length, stillPaths.length, imagesBase64.length);
  const batchSize = Math.max(1, Math.min(3, Number(maxPerBatch) || 3));
  const results = [];

  for (let start = 0; start < total; start += batchSize) {
    const end = Math.min(total, start + batchSize);
    const batchIndices = [];
    const batchMeta = [];
    const parts = [];

    for (let i = start; i < end; i++) {
      batchIndices.push(i);
      if (scenesMeta[i] !== undefined) batchMeta.push(scenesMeta[i]);
    }
    const promptText = typeof promptBuilder === 'function'
      ? promptBuilder(batchMeta, batchIndices)
      : String(promptBuilder || 'Analyze these images and return strict JSON.');
    parts.push({ text: promptText });

    for (const i of batchIndices) {
      if (stillPaths[i]) {
        const prep = prepareVisionStillJpeg(stillPaths[i], ffmpegBin);
        if (prep && prep.data) {
          parts.push({ inlineData: { mimeType: prep.mimeType, data: prep.data } });
          continue;
        }
      }
      if (imagesBase64[i]) {
        const item = imagesBase64[i];
        if (typeof item === 'string') {
          parts.push({ inlineData: { mimeType: 'image/jpeg', data: item } });
        } else if (item && item.data) {
          parts.push({ inlineData: { mimeType: item.mimeType || 'image/jpeg', data: item.data } });
        }
      }
    }

    const res = await callAiJson({
      parts,
      maxOutputTokens,
      temperature,
      timeoutMs,
      localLlm,
      providerOrder,
      fetchImpl
    });
    results.push({
      batchIndices,
      data: res.data,
      text: res.text,
      provider: res.provider,
      model: res.model
    });
  }
  return results;
}

async function testProviderConnection({
  provider,
  apiKey = '',
  model = '',
  fetchImpl = fetch
} = {}) {
  const pid = String(provider || '').trim().toLowerCase();
  const spec = PROVIDER_CATALOG[pid];
  if (!spec || pid === 'local') {
    return { ok: false, provider: pid, error: `Geçersiz sağlayıcı: ${pid}` };
  }
  const key = String(apiKey || '').trim() || resolveOrderedKeys(pid)[0] || '';
  if (!key) {
    return { ok: false, provider: pid, error: `${spec.label} API anahtarı bulunamadı.` };
  }
  const modelList = String(model || '').trim()
    ? [String(model).trim()]
    : spec.textModels.slice();
  const started = Date.now();
  let lastResult = null;
  for (const chosenModel of modelList) {
    try {
      let { res, rawText } = await callSingleEndpoint({
        endpoint: spec.endpoint,
        apiKey: key,
        model: chosenModel,
        content: 'Reply strictly with OK',
        jsonMode: false,
        maxOutputTokens: 128,
        temperature: 0,
        timeoutMs: 20000,
        extraHeaders: spec.extraHeaders,
        fetchImpl
      });
      if (!res.ok && res.status === 400 && /reasoning_effort/i.test(rawText)) {
        ({ res, rawText } = await callSingleEndpoint({
          endpoint: spec.endpoint,
          apiKey: key,
          model: chosenModel,
          content: 'Reply strictly with OK',
          jsonMode: false,
          reasoningEffort: null,
          maxOutputTokens: 128,
          temperature: 0,
          timeoutMs: 20000,
          extraHeaders: spec.extraHeaders,
          fetchImpl
        }));
      }
      const latencyMs = Date.now() - started;
      if (!res.ok) {
        const cleanErr = rawText.replace(/\s+/g, ' ').slice(0, 180);
        const hint = (pid === 'mistral' && res.status === 402)
          ? 'Mistral ücretsiz "Experiment" planı aktif değil. console.mistral.ai -> Billing bölümünden ücretsiz Experiment planını aç (kart gerekmez).'
          : `HTTP ${res.status}: ${cleanErr}`;
        lastResult = {
          ok: false,
          provider: pid,
          model: chosenModel,
          latencyMs,
          status: res.status,
          error: hint
        };
        if (res.status === 404 || res.status === 429 || res.status >= 500) continue;
        return lastResult;
      }
      const parsed = JSON.parse(rawText);
      const reply = stripThinkAndFences(extractMessageText(parsed)).slice(0, 60);
      return {
        ok: true,
        provider: pid,
        model: chosenModel,
        visionModel: spec.visionModels[0] || '',
        latencyMs,
        replyPreview: reply || 'OK'
      };
    } catch (err) {
      lastResult = {
        ok: false,
        provider: pid,
        model: chosenModel,
        latencyMs: Date.now() - started,
        error: String((err && err.message) || err).slice(0, 180)
      };
    }
  }
  return lastResult || { ok: false, provider: pid, error: `${spec.label} test edilemedi.` };
}

module.exports = {
  DEFAULT_PROVIDER_ORDER,
  PROVIDER_CATALOG,
  resetRouterCaches,
  clearLocalUnreachableCooldown,
  markProviderKeyQuota,
  markProviderKeyInvalid,
  markProviderModelCooldown,
  registerProviderKeys,
  resolveOrderedKeys,
  hasAnyFreeProvider,
  hasVideoContent,
  getConfiguredProvidersSummary,
  partsToOpenAiContent,
  stripThinkAndFences,
  unwrapJsonObject,
  extractJsonClean,
  prepareVisionStillJpeg,
  stitchThreePanelFilmstrip,
  prepareVideoProxyMp4,
  extractTwoSecondContactSheets,
  callAiVideoWatch,
  callAiProvider,
  callAiJson,
  callAiVisionBatched,
  testProviderConnection
};
