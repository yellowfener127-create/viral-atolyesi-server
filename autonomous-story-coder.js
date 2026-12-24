'use strict';

/**
 * Otonom 2D Hikâye Animasyon Kodlayıcı + Sahne-Bazlı Görsel QA Kendini Onarma Motoru (Yol 1)
 *
 * Mimari:
 *   - Zaman çizelgesi, 8-kare crossfade, kamera, kanal rozeti ve kelime-senkron üst altyazılar
 *     kilitli `remotion/DynamicStoryHost.jsx` içindedir (%0 siyah kare / %0 kayıp altyazı).
 *   - Gemini 3.1 Pro (Vertex AI) her sahne için paralel olarak sadece o sahneye özel
 *     temiz pastel düz-vektör SVG bileşenini (`Scene0`, `Scene1`, ...) yazar (~25-35 sn).
 *   - Webpack derleme + renderStill ön-kareler + Gemini 3.1 Pro Multimodal Vision QA çalışır.
 *   - 8/10 altında kalan sahneler tek tek hedefli olarak onarılır (max 2-3 tur).
 *   - Onay sonrası 1080x1920 30fps final MP4 render + FFmpeg sağlık kontrolü yapılır.
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawnSync } = require('child_process');
const remotionRenderer = require('./remotion-renderer');
const qa = require('./story-animation-qa');
const aiProviderRouter = require('./ai-provider-router');
let docKeys = null;
try { docKeys = require('./documentary-keys'); } catch (_) {}

const GENERATED_SLOT_PATH = path.join(__dirname, 'remotion', 'GeneratedSceneSlot.jsx');
const KEYS_DIR = path.join(__dirname, 'keys');
const VISUAL_HISTORY_PATH = path.join(__dirname, 'output', 'autonomous_2d_history.json');

const NICHE_VISUAL_STYLES = Object.freeze({
  myths: 'storybook_pastel',
  epoch: 'storybook_pastel',
  logic: 'storybook_pastel',
  chaos: 'kinetic_dialogue_comic',
  signal: 'kinetic_dialogue_comic',
  therapy: 'editorial_science_motion',
  neuro: 'editorial_science_motion',
  origins: 'blueprint_timeline_evolution',
  origin: 'blueprint_timeline_evolution',
  chrono: 'blueprint_timeline_evolution',
  whatif: 'whatif_front_cartoon',
  cosmos: 'whatif_front_cartoon',
  bio: 'whatif_front_cartoon',
  jokes: 'whatif_front_cartoon',
  fikra: 'whatif_front_cartoon'
});

const PALETTE_FAMILIES = Object.freeze([
  { id: 'warm_terracotta', label: 'Warm Terracotta & Cream (#FBF3E4, #D97757, #2B2D42, #E9C46A)' },
  { id: 'nordic_slate', label: 'Nordic Slate & Coral (#EEF2F6, #334155, #FB7185, #38BDF8)' },
  { id: 'mint_botanical', label: 'Botanical Mint & Forest (#ECFDF5, #065F46, #34D399, #F59E0B)' },
  { id: 'sunset_amber', label: 'Golden Sunset & Plum (#FFF7ED, #EA580C, #581C87, #FACC15)' },
  { id: 'deep_indigo_gold', label: 'Midnight Indigo & Warm Gold (#1E1B4B, #312E81, #FBBF24, #38BDF8)' },
  { id: 'editorial_ivory_crimson', label: 'Editorial Ivory & Crimson (#FAF8F5, #B91C1C, #1F2937, #D97706)' },
  { id: 'coastal_teal_sand', label: 'Coastal Teal & Warm Sand (#F5F0E6, #0F766E, #F97316, #1E3A5F)' },
  { id: 'sage_ochre', label: 'Sage Olive & Ochre (#F4F6EE, #4D7C0F, #CA8A04, #292524)' },
  { id: 'lavender_dusk', label: 'Lavender Dusk & Neon Peach (#F5F3FF, #6D28D9, #FB923C, #1E293B)' },
  { id: 'cobalt_blueprint', label: 'Architectural Cobalt & Chalk (#0F294A, #1D4ED8, #E0F2FE, #FDE047)' }
]);

const LIGHTING_MOODS = Object.freeze([
  { id: 'sunbeam_window', label: 'Diagonal morning sunbeams with floating dust particles' },
  { id: 'overhead_pendant_cone', label: 'Dramatic warm overhead pendant lamp cone with soft vignette' },
  { id: 'golden_hour_rim', label: 'Rich golden-hour sunset rim lighting and long floor shadows' },
  { id: 'crisp_daylight_studio', label: 'Crisp high-key daylight with clean layered paper depth' },
  { id: 'twilight_neon_glow', label: 'Cool evening twilight contrasted with glowing warm indoor accents' },
  { id: 'spotlight_stage', label: 'Theatrical top spotlight beams over textured dark backdrop' },
  { id: 'overcast_gallery', label: 'Soft museum-gallery skylight with crisp architectural trim' },
  { id: 'ambient_glow_orb', label: 'Soft radial backlit focal aura with crisp foreground silhouettes' }
]);

const COMPOSITION_STYLES = Object.freeze([
  { id: 'wide_architectural', label: 'Wide architectural establishing frame with deep background perspective' },
  { id: 'split_comparison_stage', label: 'Dynamic split-stage / before-after visual framing across scenes' },
  { id: 'isometric_cutaway', label: 'Layered cutaway / cross-section spatial view showing hidden inner depth' },
  { id: 'foreground_table_depth', label: 'Foreground desk/table/ledge framing with rich mid-ground action' },
  { id: 'low_angle_heroic', label: 'Slightly low-angle heroic perspective emphasizing tall landmarks and props' },
  { id: 'layered_diorama', label: '3-plane storybook diorama (foreground framing + focal action + scenic horizon)' },
  { id: 'radial_focus_burst', label: 'Centered radial diagram / burst framing surrounded by orbiting story props' },
  { id: 'diagonal_flow_stage', label: 'Diagonal visual flow guiding the eye from upper-left cause to lower-right payoff' }
]);

function resolveVisualStyleForNiche(nicheOrChannel) {
  const key = String(nicheOrChannel || '').trim().toLowerCase();
  if (NICHE_VISUAL_STYLES[key]) return NICHE_VISUAL_STYLES[key];
  if (key.startsWith('joke') || key.startsWith('fikra')) return 'whatif_front_cartoon';
  if (key.startsWith('what')) return 'whatif_front_cartoon';
  if (key.startsWith('origin') || key.startsWith('chrono')) return 'blueprint_timeline_evolution';
  if (key.startsWith('chaos') || key.startsWith('signal')) return 'kinetic_dialogue_comic';
  if (key.startsWith('therapy') || key.startsWith('neuro')) return 'editorial_science_motion';
  return 'storybook_pastel';
}

function readVisualHistory(historyPath = VISUAL_HISTORY_PATH) {
  try {
    if (!fs.existsSync(historyPath)) return { byNiche: {} };
    const parsed = JSON.parse(fs.readFileSync(historyPath, 'utf8'));
    if (parsed && typeof parsed === 'object' && parsed.byNiche && typeof parsed.byNiche === 'object') {
      return parsed;
    }
  } catch {}
  return { byNiche: {} };
}

function pickUniqueVideoVisualFingerprint({ nicheId = 'myths', visualStyle = 'storybook_pastel', topic = '', historyPath = VISUAL_HISTORY_PATH } = {}) {
  const bucketKey = String(nicheId || visualStyle || 'default').trim().toLowerCase();
  const hist = readVisualHistory(historyPath);
  const recent = Array.isArray(hist.byNiche[bucketKey]) ? hist.byNiche[bucketKey].slice(-15) : [];

  const usedPalettes = new Set(recent.slice(-8).map((r) => r.paletteId));
  const usedLights = new Set(recent.slice(-6).map((r) => r.lightingId));
  const usedComps = new Set(recent.slice(-6).map((r) => r.compositionId));

  const seedNum = crypto.createHash('sha256').update(`${bucketKey}|${topic}|${Date.now()}|${recent.length}`).digest().readUInt32BE(0);
  const availPal = PALETTE_FAMILIES.filter((p) => !usedPalettes.has(p.id));
  const availLight = LIGHTING_MOODS.filter((l) => !usedLights.has(l.id));
  const availComp = COMPOSITION_STYLES.filter((c) => !usedComps.has(c.id));

  const palette = (availPal.length ? availPal : PALETTE_FAMILIES)[seedNum % (availPal.length || PALETTE_FAMILIES.length)];
  const lighting = (availLight.length ? availLight : LIGHTING_MOODS)[(seedNum >>> 4) % (availLight.length || LIGHTING_MOODS.length)];
  const composition = (availComp.length ? availComp : COMPOSITION_STYLES)[(seedNum >>> 8) % (availComp.length || COMPOSITION_STYLES.length)];

  const recentTopics = recent.slice(-8).map((r) => r.topic).filter(Boolean);
  const recentSettings = recent.slice(-8).map((r) => `${r.paletteId}/${r.lightingId}/${r.compositionId}`);

  const directive = [
    'UNIQUE VIDEO VISUAL FINGERPRINT (ANTI-REPETITION LOCK — THIS VIDEO MUST LOOK COMPLETELY DISTINCT FROM PREVIOUS VIDEOS IN THIS NICHE!):',
    `- ASSIGNED COLOR PALETTE FAMILY: ${palette.label}`,
    `- ASSIGNED LIGHTING ATMOSPHERE: ${lighting.label}`,
    `- ASSIGNED COMPOSITION / CAMERA INFRASTRUCTURE: ${composition.label}`,
    recentTopics.length
      ? `- RECENT VIDEOS ALREADY PRODUCED IN THIS NICHE (DO NOT REUSE THEIR ROOMS, PROPS, OR COLOR SCHEMES!): ${recentTopics.join(' | ')}`
      : '- Make this video feel 100% bespoke and handcrafted specifically for this topic.',
    recentSettings.length
      ? `- FORBIDDEN RECENT VISUAL COMBOS: ${recentSettings.slice(-5).join(', ')}`
      : ''
  ].filter(Boolean).join('\n');

  return {
    bucketKey,
    paletteId: palette.id,
    paletteLabel: palette.label,
    lightingId: lighting.id,
    lightingLabel: lighting.label,
    compositionId: composition.id,
    compositionLabel: composition.label,
    topic: String(topic || '').slice(0, 90),
    directive
  };
}

function recordVideoVisualFingerprint(fingerprint, historyPath = VISUAL_HISTORY_PATH) {
  if (!fingerprint || !fingerprint.bucketKey) return;
  try {
    const hist = readVisualHistory(historyPath);
    const list = Array.isArray(hist.byNiche[fingerprint.bucketKey]) ? hist.byNiche[fingerprint.bucketKey] : [];
    list.push({
      at: new Date().toISOString(),
      paletteId: fingerprint.paletteId,
      lightingId: fingerprint.lightingId,
      compositionId: fingerprint.compositionId,
      topic: fingerprint.topic || ''
    });
    hist.byNiche[fingerprint.bucketKey] = list.slice(-20);
    fs.mkdirSync(path.dirname(historyPath), { recursive: true });
    fs.writeFileSync(historyPath, JSON.stringify(hist, null, 2), 'utf8');
  } catch {}
}

let vertexTokenCache = { token: '', expiresAtMs: 0, saPath: '' };

function b64Url(input) {
  const buf = Buffer.isBuffer(input) ? input : Buffer.from(String(input), 'utf8');
  return buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function findVertexServiceAccountPath() {
  // Vertex AI ücretli faturalandırma yaptığı için varsayılan olarak KAPALI;
  // yalnızca ENABLE_VERTEX_AI=1 açıkça verilirse kullanılır.
  if (String(process.env.ENABLE_VERTEX_AI || '').trim() !== '1') {
    return '';
  }
  if (process.env.GOOGLE_APPLICATION_CREDENTIALS && fs.existsSync(process.env.GOOGLE_APPLICATION_CREDENTIALS)) {
    return process.env.GOOGLE_APPLICATION_CREDENTIALS;
  }
  if (!fs.existsSync(KEYS_DIR)) return '';
  const files = fs.readdirSync(KEYS_DIR).filter((f) => /\.json$/i.test(f));
  for (const f of files) {
    const full = path.join(KEYS_DIR, f);
    try {
      const parsed = JSON.parse(fs.readFileSync(full, 'utf8'));
      if (parsed && parsed.type === 'service_account' && parsed.private_key && parsed.client_email && parsed.project_id) {
        return full;
      }
    } catch (_) {}
  }
  return '';
}

async function getVertexAuth(saPathOverride) {
  const saPath = saPathOverride || findVertexServiceAccountPath();
  if (!saPath) return null;
  const sa = JSON.parse(fs.readFileSync(saPath, 'utf8'));
  const now = Date.now();
  if (vertexTokenCache.token && vertexTokenCache.saPath === saPath && now < vertexTokenCache.expiresAtMs - 60000) {
    return { token: vertexTokenCache.token, projectId: sa.project_id };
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
  const unsigned = `${b64Url(JSON.stringify(header))}.${b64Url(JSON.stringify(claim))}`;
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(unsigned);
  signer.end();
  const jwt = `${unsigned}.${b64Url(signer.sign(sa.private_key))}`;

  const form = `grant_type=${encodeURIComponent('urn:ietf:params:oauth:grant-type:jwt-bearer')}&assertion=${encodeURIComponent(jwt)}`;
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: form,
    signal: AbortSignal.timeout(20000)
  });
  const json = await res.json();
  if (!res.ok || !json.access_token) {
    throw new Error(`Vertex OAuth failed HTTP ${res.status}: ${JSON.stringify(json).slice(0, 180)}`);
  }
  vertexTokenCache = {
    token: json.access_token,
    expiresAtMs: now + Math.max(300, Number(json.expires_in) || 3600) * 1000,
    saPath
  };
  return { token: json.access_token, projectId: sa.project_id };
}

const sleepMs = (ms) => new Promise((resolve) => setTimeout(resolve, Math.max(0, Number(ms) || 0)));
const DEAD_GEMINI_KEYS = new Set();
const MODEL_COOLDOWN_UNTIL = new Map();
const MODEL_COOLDOWN_MS = 180000; // 3 dakika soğutma (503/timeout veren model sonraki sahnelerde bekletmez)

function prioritizeAvailableModels(candidates) {
  const now = Date.now();
  const active = [];
  const cooling = [];
  for (const m of candidates) {
    const until = MODEL_COOLDOWN_UNTIL.get(m) || 0;
    if (until > now) cooling.push({ model: m, until });
    else active.push(m);
  }
  cooling.sort((a, b) => a.until - b.until);
  return active.concat(cooling.map((c) => c.model));
}

function markModelCooldown(modelId, reason) {
  const until = Date.now() + MODEL_COOLDOWN_MS;
  MODEL_COOLDOWN_UNTIL.set(modelId, until);
  console.warn(`[autonomous-2d] ${modelId} ${reason} -> 3 dk soğutmaya alındı (sonraki sahneler direkt çalışan modele geçer).`);
}

function resetModelCooldowns() {
  MODEL_COOLDOWN_UNTIL.clear();
  DEAD_GEMINI_KEYS.clear();
}

function stripReasoningTags(text) {
  return String(text || '')
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .replace(/<reasoning>[\s\S]*?<\/reasoning>/gi, '')
    .trim();
}

function getEffectiveLocalLlmConfig(overrideCfg = null) {
  const base = (docKeys && typeof docKeys.getLocalLlmConfig === 'function')
    ? docKeys.getLocalLlmConfig()
    : { mode: 'gemini', endpoint: 'http://localhost:1234/v1', textModel: 'qwen2.5-coder-14b-instruct', visionModel: 'qwen2.5-vl-7b-instruct', apiKey: '', timeoutSec: 240, maxVisionFrames: 8 };
  if (overrideCfg && typeof overrideCfg === 'object') {
    return { ...base, ...overrideCfg };
  }
  return base;
}

function isLocalLlmEnabled(overrideCfg = null) {
  const cfg = getEffectiveLocalLlmConfig(overrideCfg);
  return Boolean(cfg && (cfg.mode === 'local' || cfg.mode === 'hybrid') && /^https?:\/\//i.test(String(cfg.endpoint || '')));
}

function convertGeminiPartsToOpenAIMessages(parts = [], opts = {}) {
  const maxImages = Math.max(1, Math.min(16, Number(opts.maxImages) || 8));
  const textChunks = [];
  const rawImages = [];
  for (const p of (Array.isArray(parts) ? parts : [])) {
    if (!p || typeof p !== 'object') continue;
    if (typeof p.text === 'string' && p.text.trim()) {
      textChunks.push(p.text);
    } else if (p.inlineData && p.inlineData.data && String(p.inlineData.mimeType || '').startsWith('image/')) {
      rawImages.push({
        mimeType: p.inlineData.mimeType,
        data: p.inlineData.data
      });
    }
  }
  let chosenImages = rawImages;
  if (rawImages.length > maxImages) {
    chosenImages = [];
    for (let i = 0; i < maxImages; i++) {
      const idx = Math.round((i / Math.max(1, maxImages - 1)) * (rawImages.length - 1));
      chosenImages.push(rawImages[idx]);
    }
  }
  const joinedText = textChunks.join('\n\n');
  if (!chosenImages.length) {
    return {
      messages: [{ role: 'user', content: joinedText }],
      hasImages: false,
      imageCount: 0
    };
  }
  const content = [];
  if (joinedText) content.push({ type: 'text', text: joinedText });
  for (const img of chosenImages) {
    content.push({
      type: 'image_url',
      image_url: { url: `data:${img.mimeType};base64,${img.data}` }
    });
  }
  return {
    messages: [{ role: 'user', content }],
    hasImages: true,
    imageCount: chosenImages.length
  };
}

async function callLocalOpenAICompatModel({ parts, jsonMode = false, maxOutputTokens = 8192, temperature = 0.35, localConfig = null, timeoutMs = 0 }) {
  const cfg = getEffectiveLocalLlmConfig(localConfig);
  const endpoint = String(cfg.endpoint || 'http://localhost:1234/v1').trim().replace(/\/+$/, '');
  const converted = convertGeminiPartsToOpenAIMessages(parts, { maxImages: cfg.maxVisionFrames || 8 });
  const chosenModel = converted.hasImages
    ? String(cfg.visionModel || cfg.textModel || 'qwen2.5-vl-7b-instruct').trim()
    : String(cfg.textModel || 'qwen2.5-coder-14b-instruct').trim();
  const effTimeout = Math.max(Number(timeoutMs) || 0, (Number(cfg.timeoutSec) || 240) * 1000);
  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${cfg.apiKey || 'lm-studio'}`
  };

  const makeBody = (useResponseFormat) => {
    const payload = {
      model: chosenModel,
      messages: converted.messages,
      temperature,
      max_tokens: Math.min(16384, Math.max(256, Number(maxOutputTokens) || 8192))
    };
    if (useResponseFormat && jsonMode) {
      payload.response_format = { type: 'json_object' };
    }
    return JSON.stringify(payload);
  };

  const url = `${endpoint}/chat/completions`;
  let res = await fetch(url, {
    method: 'POST',
    headers,
    body: makeBody(true),
    signal: AbortSignal.timeout(effTimeout)
  });

  if (res.status === 400 && jsonMode) {
    const errTxt = await res.text().catch(() => '');
    if (/response_format|json_object|unsupported|schema/i.test(errTxt)) {
      console.warn('[autonomous-2d] Yerel AI response_format desteklemedi, düz JSON prompt ile tekrar deneniyor...');
      res = await fetch(url, {
        method: 'POST',
        headers,
        body: makeBody(false),
        signal: AbortSignal.timeout(effTimeout)
      });
    } else {
      throw new Error(`Yerel AI HTTP 400 (${chosenModel}): ${errTxt.replace(/\s+/g, ' ').slice(0, 220)}`);
    }
  }

  const rawText = await res.text();
  if (!res.ok) {
    throw new Error(`Yerel AI HTTP ${res.status} (${chosenModel} @ ${endpoint}): ${rawText.replace(/\s+/g, ' ').slice(0, 220)}`);
  }
  const data = JSON.parse(rawText);
  const msgContent = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
  const rawOut = Array.isArray(msgContent)
    ? msgContent.map((c) => (typeof c === 'string' ? c : (c && c.text) || '')).join('')
    : String(msgContent || '');
  const cleanText = stripReasoningTags(rawOut);
  if (!cleanText) {
    throw new Error(`Yerel AI (${chosenModel}) boş yanıt döndürdü.`);
  }
  return { text: cleanText, model: `local:${chosenModel}` };
}

async function testLocalLlmConnection(overrideCfg = null) {
  const cfg = getEffectiveLocalLlmConfig(overrideCfg);
  const endpoint = String(cfg.endpoint || 'http://localhost:1234/v1').trim().replace(/\/+$/, '');
  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${cfg.apiKey || 'lm-studio'}`
  };
  let models = [];
  try {
    const mRes = await fetch(`${endpoint}/models`, {
      method: 'GET',
      headers,
      signal: AbortSignal.timeout(8000)
    });
    if (!mRes.ok) {
      const mErr = await mRes.text().catch(() => '');
      return { ok: false, endpoint, models: [], error: `HTTP ${mRes.status}: ${mErr.replace(/\s+/g, ' ').slice(0, 180)}` };
    }
    const mData = await mRes.json().catch(() => ({}));
    if (Array.isArray(mData.data)) {
      models = mData.data.map((m) => String((m && m.id) || '')).filter(Boolean);
    }
  } catch (err) {
    return { ok: false, endpoint, models: [], error: String((err && err.message) || err).slice(0, 180) };
  }

  const activeModel = models.includes(cfg.textModel) ? cfg.textModel : (models[0] || cfg.textModel);
  let replyPreview = '';
  try {
    const ping = await callLocalOpenAICompatModel({
      parts: [{ text: 'Reply ONLY with {"ok":true}' }],
      jsonMode: false,
      maxOutputTokens: 32,
      temperature: 0,
      localConfig: { ...cfg, textModel: activeModel, timeoutSec: 25 }
    });
    replyPreview = ping.text.replace(/\s+/g, ' ').slice(0, 80);
  } catch (pingErr) {
    return {
      ok: models.length > 0,
      endpoint,
      models,
      activeModel,
      replyPreview: '',
      error: models.length > 0 ? '' : String((pingErr && pingErr.message) || pingErr).slice(0, 180)
    };
  }
  return { ok: true, endpoint, models, activeModel, replyPreview, error: '' };
}

const DEAD_GEMINI_MODELS = new Set();
const EXHAUSTED_GEMINI_KEYS = new Map();
const EXHAUSTED_KEY_COOLDOWN_MS = 15 * 60 * 1000;

function resetKeyAndModelCaches() {
  DEAD_GEMINI_MODELS.clear();
  EXHAUSTED_GEMINI_KEYS.clear();
}

function orderKeysByHealth(keys = []) {
  const now = Date.now();
  const healthy = [];
  const cooling = [];
  for (const k of keys) {
    const until = EXHAUSTED_GEMINI_KEYS.get(k) || 0;
    if (until > now) cooling.push({ k, until });
    else healthy.push(k);
  }
  cooling.sort((a, b) => a.until - b.until);
  return healthy.concat(cooling.map((x) => x.k));
}

async function callGeminiModel({ parts, jsonMode = false, maxOutputTokens = 24576, temperature = 0.45, apiKey = '', apiKeys = null, models = null, keyOffset = 0, timeoutMs = 28000, localLlm = null }) {
  const localCfg = getEffectiveLocalLlmConfig(localLlm);
  if (localCfg && localCfg.mode === 'local') {
    console.log(`[autonomous-2d] Yerel AI modu aktif -> ${localCfg.endpoint} (${localCfg.textModel})`);
    return await callLocalOpenAICompatModel({ parts, jsonMode, maxOutputTokens, temperature, localConfig: localCfg, timeoutMs });
  }

  // Gemini-free priority routing: Groq -> OpenRouter (:free) -> Mistral -> Local AI
  if (aiProviderRouter.hasAnyFreeProvider(localCfg)) {
    const res = await aiProviderRouter.callAiProvider({
      parts,
      jsonMode,
      maxOutputTokens,
      temperature,
      timeoutMs: Math.max(45000, Number(timeoutMs) || 45000),
      localLlm: localCfg
    });
    console.log(`[ai-router] yanıt alındı -> ${res.provider}/${res.model}`);
    return { text: res.text, model: `${res.provider}/${res.model}`, provider: res.provider };
  }

  const rawCandidates = Array.isArray(models) && models.length
    ? models
    : ['gemini-3-flash-preview', 'gemini-3.6-flash', 'gemini-3.8-flash', 'gemini-3.1-pro-preview'];
  const candidates = prioritizeAvailableModels(rawCandidates).filter((m) => !DEAD_GEMINI_MODELS.has(m));
  const vertexAuth = await getVertexAuth().catch(() => null);
  const keyPool = []
    .concat(Array.isArray(apiKeys) ? apiKeys : [])
    .concat(String(apiKey || '').split(/[\s,;]+/))
    .concat(String(process.env.GEMINI_API_KEYS || '').split(/[\s,;]+/))
    .concat([process.env.GEMINI_API_KEY || '', process.env.GOOGLE_API_KEY || ''])
    .map((k) => String(k || '').trim())
    .filter((k, idx, arr) => k.length >= 15 && arr.indexOf(k) === idx);

  if (!vertexAuth && !keyPool.length) {
    if (localCfg && localCfg.mode === 'hybrid') {
      console.log(`[autonomous-2d] Gemini anahtarı yok -> Hibrit mod Yerel AI'ye (${localCfg.endpoint}) geçiyor...`);
      return await callLocalOpenAICompatModel({ parts, jsonMode, maxOutputTokens, temperature, localConfig: localCfg, timeoutMs });
    }
    throw new Error('Ne Vertex AI service account (keys/*.json) ne de GEMINI_API_KEY bulundu.');
  }

  let lastErr = '';
  const keysToTry = vertexAuth ? [''] : orderKeysByHealth(keyPool);
  const offset = keysToTry.length > 1 ? (Math.abs(Number(keyOffset) || 0) % keysToTry.length) : 0;

  for (const modelId of candidates) {
    let sawTransientFailOnModel = false;
    const genCfg = { maxOutputTokens: Math.max(1024, Number(maxOutputTokens) || 16384), temperature };
    if (/3\.8-flash|3\.6-flash|3\.1-pro|3-flash|2\.5-pro|2\.5-flash/i.test(modelId)) {
      genCfg.thinkingConfig = { thinkingBudget: jsonMode ? 1024 : 2048 };
    }
    if (jsonMode) genCfg.responseMimeType = 'application/json';
    const body = JSON.stringify({
      contents: [{ role: 'user', parts }],
      generationConfig: genCfg
    });

    for (let step = 0; step < keysToTry.length; step++) {
      const ki = (offset + step) % keysToTry.length;
      const activeKey = keysToTry[ki];
      if (!vertexAuth && DEAD_GEMINI_KEYS.has(activeKey)) continue;
      const keyTag = vertexAuth ? 'vertex' : `key#${ki + 1}(...${activeKey.slice(-4)})`;
      const maxAttempts = vertexAuth ? 1 : (keysToTry.length > 1 ? 1 : 2);
      for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        try {
          let res;
          if (vertexAuth) {
            const url = `https://aiplatform.googleapis.com/v1/projects/${encodeURIComponent(vertexAuth.projectId)}/locations/global/publishers/google/models/${encodeURIComponent(modelId)}:generateContent`;
            res = await fetch(url, {
              method: 'POST',
              headers: {
                Authorization: `Bearer ${vertexAuth.token}`,
                'Content-Type': 'application/json'
              },
              body,
              signal: AbortSignal.timeout(timeoutMs)
            });
          } else {
            const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelId)}:generateContent`;
            res = await fetch(url, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'x-goog-api-key': activeKey
              },
              body,
              signal: AbortSignal.timeout(timeoutMs)
            });
          }

          const rawText = await res.text();
          if (!res.ok) {
            lastErr = `${modelId} [${keyTag}] HTTP ${res.status}: ${rawText.replace(/\s+/g, ' ').slice(0, 220)}`;
            console.warn(`[autonomous-2d] ${lastErr}`);
            if (res.status === 404) {
              DEAD_GEMINI_MODELS.add(modelId);
              console.warn(`[autonomous-2d] ${modelId} artık kullanılamıyor (HTTP 404) -> model kalıcı atlandı.`);
              sawTransientFailOnModel = false;
              step = keysToTry.length;
              break;
            }
            if (res.status === 403 && /free tier is not available|API_KEY_INVALID|permission/i.test(rawText)) {
              DEAD_GEMINI_KEYS.add(activeKey);
              console.warn(`[autonomous-2d] ${keyTag} projesinde ücretsiz katman kapalı/geçersiz -> bu anahtar devre dışı bırakıldı.`);
              break;
            }
            if (res.status === 429 || res.status === 503) {
              if (res.status === 503) sawTransientFailOnModel = true;
              const retryMatch = rawText.match(/retry in\s+(\d+(?:\.\d+)?)\s*s/i);
              const rawSuggestedMs = retryMatch ? Math.ceil(Number(retryMatch[1]) * 1000) + 500 : 0;
              const isShort429 = res.status === 429 && rawSuggestedMs > 0 && rawSuggestedMs <= 15000;
              const isLastKey = step === keysToTry.length - 1;
              if (res.status === 429 && !isShort429 && activeKey) {
                EXHAUSTED_GEMINI_KEYS.set(activeKey, Date.now() + EXHAUSTED_KEY_COOLDOWN_MS);
                console.warn(`[autonomous-2d] ${keyTag} kotası doldu (429) -> otomatik sonraki anahtara geçiliyor!`);
                break;
              }
              if (attempt < maxAttempts || (isShort429 && isLastKey && attempt === 1)) {
                const waitMs = Math.min(16000, rawSuggestedMs || (res.status === 429 ? 10000 : 3000));
                console.log(`[autonomous-2d] Ücretsiz API hız limiti/yoğunluk (${res.status}) [${keyTag}] -> ${Math.round(waitMs / 1000)} sn bekleniyor...`);
                await sleepMs(waitMs);
                continue;
              }
              break;
            }
            break;
          }
          const data = JSON.parse(rawText);
          const outParts = data && data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts;
          const text = Array.isArray(outParts)
            ? outParts.filter((p) => p && typeof p.text === 'string' && !p.thought).map((p) => p.text).join('')
            : '';
          if (!text.trim()) {
            lastErr = `${modelId} [${keyTag}] returned empty text`;
            break;
          }
          MODEL_COOLDOWN_UNTIL.delete(modelId);
          return { text, model: modelId };
        } catch (err) {
          sawTransientFailOnModel = sawTransientFailOnModel || /timeout|aborted|503|unavailable/i.test(String(err && (err.name || err.message) || err));
          lastErr = `${modelId} [${keyTag}]: ${String(err && err.message || err).slice(0, 180)}`;
          console.warn(`[autonomous-2d] ${lastErr}`);
        }
      }
    }
    if (sawTransientFailOnModel) {
      markModelCooldown(modelId, 'HTTP 503/timeout');
    }
  }
  if (localCfg && localCfg.mode === 'hybrid') {
    console.warn(`[autonomous-2d] Hibrit mod -> Gemini başarısız (${lastErr.slice(0, 100)}), Yerel AI (${localCfg.endpoint}) devreye giriyor...`);
    return await callLocalOpenAICompatModel({ parts, jsonMode, maxOutputTokens, temperature, localConfig: localCfg, timeoutMs });
  }
  throw new Error(`Gemini çağrısı başarısız: ${lastErr}`);
}

function stripCodeFences(raw) {
  let s = String(raw || '').trim();
  s = s.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
  const fenced = s.match(/```(?:json|jsx|javascript|js|tsx)?\s*\r?\n([\s\S]*?)```/i);
  if (fenced && fenced[1]) {
    s = fenced[1].trim();
  } else {
    s = s.replace(/^```(?:json|jsx|javascript|js|tsx)?\s*\r?\n/i, '').replace(/\r?\n?```\s*$/, '').trim();
  }
  // Strip any accidental import/export lines from per-scene snippets
  s = s.replace(/^\s*import\s+[\s\S]*?;\s*$/gm, '').trim();
  s = s.replace(/^\s*export\s+default\s+/gm, '').trim();
  s = s.replace(/^\s*export\s+(?=const\s+Scene\d+)/gm, '').trim();
  return s;
}

function validateSceneSnippetSafety(code, sceneIndex, visualStyle = 'storybook_pastel') {
  const errors = [];
  const src = String(code || '');
  const fnName = `Scene${sceneIndex}`;
  const isStudioBoardScene = visualStyle !== 'whatif_front_cartoon' && (sceneIndex === 1 || sceneIndex === 4);
  if (src.length < 250) errors.push(`${fnName} is too short (< 250 chars).`);
  if (!new RegExp(`(?:const|function)\\s+${fnName}\\b`).test(src)) {
    errors.push(`Missing required \`const ${fnName} = ({ localFrame, fps, durationFrames, progress, t }) => ...\` definition.`);
  }
  if (visualStyle === 'whatif_front_cartoon' && !/<(?:FrontCartoonPuppet|MascotPuppet)\b/.test(src)) {
    errors.push(`${fnName} MUST render <FrontCartoonPuppet /> or <MascotPuppet /> as the hero character — NEVER draw custom human bodies/arms manually!`);
  }
  if (!isStudioBoardScene && /<(?:StudioBackdrop25D|PresentationBoard)\b/.test(src)) {
    errors.push(`${fnName} MUST draw a BESPOKE full-bleed 2.5D story environment (sky/room/street/city/lab/nature) — do NOT use <StudioBackdrop25D /> or <PresentationBoard /> on Scene ${sceneIndex + 1}!`);
  }
  const forbidden = [
    { re: /\brequire\s*\(/, msg: 'Forbidden require()' },
    { re: /\beval\s*\(/, msg: 'Forbidden eval()' },
    { re: /\bnew\s+Function\b/, msg: 'Forbidden new Function' },
    { re: /\bnew\s+(?:PuppetCharacter|FrontCartoonPuppet|MascotPuppet|PresentationBoard|SpeechBubble|ComicBurst|StudioBackdrop25D|CastShadow|FloatingParticles)\b/, msg: 'React components must be rendered as JSX (<MascotPuppet ... />), NEVER called with `new`' },
    { re: /\bfetch\s*\(/, msg: 'Forbidden fetch()' },
    { re: /\b(?:window|document|globalThis|process)\s*(?:\.|\[)/, msg: 'Forbidden DOM/Node global access' },
    { re: /<img\b/i, msg: 'Forbidden <img> tag — pure SVG only' },
    { re: /<svg\b/i, msg: 'Do NOT render an outer <svg> — return an SVG <g> group directly!' }
  ];
  for (const rule of forbidden) {
    if (rule.re.test(src)) errors.push(`${fnName}: ${rule.msg}`);
  }
  return { ok: errors.length === 0, errors };
}

function assembleGeneratedSceneSlot(sceneSnippets, castMap = null, hostAccountKey = 'EPOCH') {
  const names = sceneSnippets.map((_, idx) => `Scene${idx}`);
  const safeCast = castMap && typeof castMap === 'object' ? castMap : {};
  const normAccount = String(hostAccountKey || 'EPOCH').trim().toUpperCase() || 'EPOCH';
  return [
    "import React from 'react';",
    "import { interpolate, spring } from 'remotion';",
    "import { PuppetCharacter } from './PuppetCharacter.jsx';",
    "import { FrontCartoonPuppet } from './FrontCartoonPuppet.jsx';",
    "import { ClashSparks, STORY_GROUND_Y } from './ParametricSets.jsx';",
    "import { ACCOUNT_MASCOTS, getMascotForAccount, CastShadow, StudioBackdrop25D, PresentationBoard, ComicBurst, SpeechBubble, FloatingParticles, MascotPuppet } from './Studio25DKit.jsx';",
    '',
    'const INK = "#261D1A";',
    `const HOST_ACCOUNT = ${JSON.stringify(normAccount)};`,
    'const HOST_MASCOT = getMascotForAccount(HOST_ACCOUNT);',
    `const CAST = ${JSON.stringify(safeCast, null, 2)};`,
    '',
    ...sceneSnippets.map((snippet, idx) => `// ================= SCENE ${idx} =================\n${snippet.trim()}\n`),
    `export const SCENE_RENDERERS = [${names.join(', ')}];`,
    ''
  ].join('\n');
}

async function planStoryCastAndSets({ topic, fact = '', timedScenes = [], apiKey = '', apiKeys = null }) {
  const sceneListText = timedScenes
    .map((s) => `Scene ${s.index} (index=${s.index}): "${s.text}"`)
    .join('\n');

  const prompt = [
    'You are the Lead Art Director & Cast Designer for a viral 2D Cartoon "What If?" Short Film (1080x1920 vertical, rich multi-character ensemble scenes with detailed environments and clear grounded floor planes).',
    '',
    `TOPIC: ${topic}`,
    fact ? `PREMISE: ${fact}` : '',
    `SCENES (${timedScenes.length} total):`,
    sceneListText,
    '',
    'DESIGN THE FULL CAST SHEET AND PER-SCENE WORLD BLUEPRINT BEFORE ANIMATORS DRAW EACH SCENE:',
    '1. `cast`: Create an object mapping short snake_case IDs (e.g. `hero`, `mom`, `dad`, `best_friend`, `billionaire`, `bodyguard`, `barista`, `doctor`, `coach`, `stranger`) to EVERY distinct character mentioned or implied across the scenes (typically 2 to 6 characters! If the story involves family, friends, strangers, crowds, or new characters arriving in scenes 3-7, include ALL of them!).',
    '   Each cast entry MUST use ONLY valid `FrontCartoonPuppet` character fields:',
    '   - `label`: short uppercase display name (e.g. "YOU", "MOM", "DAD", "BEST FRIEND", "BILLIONAIRE")',
    '   - `skinColor`: realistic human skin hex ONLY (e.g. "#F6D8C4", "#F3CFB6", "#E8B896", "#C98B63", "#8D5524" — NEVER purple/blue/grey unless the character is explicitly an alien "#86EFAC"!)',
    '   - `age`: "child" | "teen" | "adult" | "elder"',
    '   - `build`: "slim" | "normal" | "stocky"',
    '   - `hairStyle`: "short" | "spiky" | "buzz" | "curly" | "long" | "bob" | "ponytail" | "bun" | "elder_balding" | "none"',
    '   - `hairColor`: hex (distinct per character so everyone is immediately recognizable!)',
    '   - `headwear`: "none" | "hijab" | "cap" | "beanie" | "tophat" | "chef" | "crown" | "headband" | "hardhat" | "police_cap" | "antennae" | "spider_mask"',
    '   - `headwearColor`: hex',
    '   - `glasses`: "none" | "round" | "square" | "sunglasses"',
    '   - `facialHair`: "none" | "mustache" | "beard" | "goatee" | "stubble"',
    '   - `earrings`: true | false',
    '   - `outfit`: "tee" | "hoodie" | "jacket" | "suit" | "cardigan" | "cardigan_skirt" | "blouse_skirt" | "dress" | "robe" | "coat" | "jersey" | "apron" | "spider" | "alien"',
    '   - `topColor`, `innerColor`, `bottomColor`, `shoeColor`, `accentColor`: distinct rich harmonious hex colors per character!',
    '   - `skirtDots`: true | false',
    '2. `hookBanner`: Short punchy 2-5 word UPPERCASE opening banner for Scene 0 (e.g. "SECRET BILLIONAIRE?", "3 DAYS TO SPEND IT", "NO LIES ALLOWED").',
    '3. `scenes`: Array with EXACTLY ' + timedScenes.length + ' items (`sceneIndex: 0..' + (timedScenes.length - 1) + '`). Every scene MUST have a DIFFERENT rich location/angle matching its spoken line (e.g. cozy bedroom, apartment doorway hallway, warm living room with sofa & curtains, busy neighborhood street with pastel buildings & fruit stalls, espresso cafe with counter & menu board, packed football stadium, cinema lobby/theater, dramatic pendant-lit dining room table, luxury bank vault, hospital room, etc.)!',
    '   For each scene include:',
    '   - `sceneIndex`: integer 0..' + (timedScenes.length - 1),
    '   - `location`: vivid concrete setting description',
    '   - `groundStyle`: explicit textured floor/ground plane description (e.g. "warm wood floorboards with plank seams and woven rug", "speckled terrazzo tiles with doormat", "asphalt sidewalk with red VIP carpet", "two-tone mowed football turf stripes", "checkered cafe tiles")',
    '   - `groundY`: integer between 1330 and 1385 (the horizon/floor start line where characters stand!)',
    '   - `lightingMood`: concrete lighting & atmosphere (e.g. "hanging warm pendant lamp cone over table", "sunny golden street daylight", "neon cinema marquee glow", "stadium floodlight beams")',
    '   - `backgroundDetails`: array of 6 to 8 specific architectural/prop elements to draw behind/around characters (windows, curtains, doors, furniture, wall clock, framed paintings, shelving, street awnings, labelled table props like "$100M" briefcase or "VIP" ticket)',
    '   - `characters`: array of 1 to 5 cast appearances in THIS scene (`id` MUST exist in `cast`!):',
    '     `{ "id": "hero", "x": 540, "y": 1350, "scale": 1.0, "facing": 1, "posture": "standing"|"seated", "expression": "neutral|happy|laugh|shocked|scared|worried|sad|angry|smirk|smug|closed_happy|crying", "leftArm": "down|wave|raise|point_up|cheer|hold_phone|hold_item|hold_up|chest|hips|point_out|cover_mouth|head_scratch|clap|shrug", "rightArm": "...", "leftHeld": "none|phone|briefcase|money_stack|popcorn|coffee|ticket|bag|book|envelope|flowers|ball|trophy|microphone|sign", "rightHeld": "...", "itemText": "", "phoneText": "", "talking": true|false, "emote": "none|sweat|shock_lines|dollar_spark|question|heart|anger|music" }`',
    '     SPACING RULE: For 1 character use x=540, scale=1.12; for 2 characters use x=320 & x=760, scale=1.02; for 3 characters use x=220, 540, 860, scale=0.92; for 4-5 characters stagger x across 160..920 with scale=0.80..0.88 and y=1320..1385 so NO faces overlap!',
    '   - `speakerLabel`: short UPPERCASE character name ONLY when a specific character speaks (e.g. "MOM", "DAD", "BEST FRIEND", "YOU") — ALWAYS "" (empty string) for narrator lines, NEVER write "NARRATOR"!',
    '   - `speakerColor`: vibrant hex pill color (e.g. "#EC4899", "#0EA5E9", "#F59E0B", "#10B981")',
    '',
    'Return STRICT JSON ONLY: { "hookBanner": "...", "cast": { ... }, "scenes": [ ... ] }'
  ].filter(Boolean).join('\n');

  const res = await callGeminiModel({
    parts: [{ text: prompt }],
    jsonMode: true,
    maxOutputTokens: 16384,
    temperature: 0.4,
    apiKey,
    apiKeys,
    models: ['gemini-3-flash-preview', 'gemini-3.6-flash', 'gemini-3.8-flash', 'gemini-3.5-flash-lite']
  });

  const parsed = JSON.parse(stripCodeFences(res.text));
  const cast = parsed && parsed.cast && typeof parsed.cast === 'object' ? parsed.cast : {};
  if (!Object.keys(cast).length) {
    cast.hero = {
      label: 'YOU',
      skinColor: '#F3CFB6',
      age: 'adult',
      build: 'normal',
      hairStyle: 'short',
      hairColor: '#3B2720',
      headwear: 'none',
      glasses: 'none',
      facialHair: 'none',
      outfit: 'hoodie',
      topColor: '#EA580C',
      innerColor: '#F8FAFC',
      bottomColor: '#1E293B',
      shoeColor: '#261D1A',
      accentColor: '#FACC15'
    };
  }
  const sceneBlueprints = Array.isArray(parsed && parsed.scenes) ? parsed.scenes : [];
  return {
    hookBanner: String((parsed && parsed.hookBanner) || '').trim().slice(0, 36),
    cast,
    sceneBlueprints,
    model: res.model
  };
}

function buildSingleScenePrompt({ topic, fact, sceneIndex, totalScenes, sceneText, allScenesSummary, visualStyle = 'storybook_pastel', castMap = null, sceneBlueprint = null, visualFingerprint = null, hostAccountKey = 'EPOCH' }) {
  const fnName = `Scene${sceneIndex}`;
  const normAccount = String(hostAccountKey || 'EPOCH').trim().toUpperCase() || 'EPOCH';
  const fpBlock = visualFingerprint && visualFingerprint.directive ? `\n${visualFingerprint.directive}\n` : '';
  const isStudioBoardScene = visualStyle !== 'whatif_front_cartoon' && (sceneIndex === 1 || sceneIndex === 4);
  const studioKitSpec = isStudioBoardScene
    ? [
        `SCENE ROLE FOR SCENE ${sceneIndex + 1}: **2.5D STUDIO PRESENTATION BOARD SCENE** (ACCOUNT=${normAccount})`,
        `- Render \`<StudioBackdrop25D wallTop="#..." floorColor="#..." groundY={1320} t={t} />\` using the ASSIGNED COLOR PALETTE FAMILY above (NEVER leave default purple if the palette specifies another color!).`,
        `- Render ONE centered \`<PresentationBoard x={120} y={230} width={840} height={510} localFrame={localFrame} fps={fps} progress={progress} borderColor="#FACC15" title="SHORT UPPERCASE TITLE" subtitle="optional">\`,`,
        `  IMPORTANT BOARD COORDINATES: (x, y) is the TOP-LEFT corner, and ALL children inside \`<PresentationBoard>\` use LOCAL coordinates \`0..840\` (x) and \`120..490\` (y)! NEVER use screen coordinates like x=500,y=600 inside children or they will be clipped!`,
        `  Pass \`counterFrom={0} counterTo={25} counterSuffix="x / YR"\` ONLY when animating a real number; omit \`counterTo\` when drawing a custom diagram/chart inside!`,
        `- Place \`<MascotPuppet character={HOST_MASCOT} x={240} y={1320} scale={0.95} frame={localFrame} fps={fps} expression="..." rightArm="point_up" talking={true} />\` standing cleanly below the board on the left or right.`,
        `- NEVER place \`<SpeechBubble>\` over the mascot's face! If used, put \`<SpeechBubble>\` cleanly above the head (\`y <= 820\`) or to the side with ZERO face overlap.`,
        `- Use \`<FloatingParticles kind="dust" color="#FEF08A" t={t} count={6} />\` ONLY for subtle light dust (NEVER use \`kind="bills"\` unless the topic is literally about money!).`,
        `- LOWER-MIDDLE CAPTION SAFE ZONE: Giant 1-2 word captions render at \`y = 1345..1640\`. Keep character FACES in \`y = 820..1160\` and board in \`y = 230..740\`.`
      ].join('\n')
    : [
        `SCENE ROLE FOR SCENE ${sceneIndex + 1}: **BESPOKE FULL-BLEED 2.5D STORY ENVIRONMENT SCENE** (ACCOUNT=${normAccount})`,
        `- STRICT RULE: Do NOT use \`<StudioBackdrop25D />\` or \`<PresentationBoard />\` in this scene! Paint a 100% custom, vibrant, full-bleed 2.5D cartoon world matching THIS EXACT SENTENCE!`,
        `- Paint rich architectural/natural backgrounds from \`y = -180\` to \`groundY\` (~1320) — e.g. stormy night skyline with tall skyscrapers & glowing lightning bolts, sunny neighborhood street with pastel buildings & sunbeams, cozy living room with sofa & floor lamp, science cutaway close-up, historical workshop, cafe, or nature landscape — PLUS a detailed textured floor/ground plane from \`groundY\` to \`y = 2120\`!`,
        `- Feature this account's locked mascot \`<MascotPuppet character={HOST_MASCOT} x={...} y={1320} scale={0.96} frame={localFrame} fps={fps} expression="..." leftArm="..." rightArm="..." talking={true} />\` reacting inside this real world (and add side characters via \`<FrontCartoonPuppet ... />\` when the story involves other people).`,
        `- Add directional \`<CastShadow x={...} y={...} rx={...} ry={...} />\` under furniture/props, \`<ComicBurst x={...} y={360} text="ZAP!" fill="#FACC15" textColor="#1E1613" localFrame={localFrame} fps={fps} />\` for punchy beats, and \`<FloatingParticles kind="dust" t={t} count={6} />\` (NEVER \`kind="bills"\` unless the topic is about money!).`,
        `- ZERO FACE OVERLAP: NEVER place \`<SpeechBubble>\`, \`<ComicBurst>\`, or particles over any character's face/eyes!`,
        `- LOWER-MIDDLE CAPTION SAFE ZONE: Giant 1-2 word captions render at \`y = 1345..1640\`. Keep main action & character faces in \`y = 220..1240\`.`
      ].join('\n');

  if (visualStyle === 'whatif_front_cartoon') {
    const bp = sceneBlueprint || {};
    const groundY = Math.max(1310, Math.min(1400, Number(bp.groundY) || 1355));
    const castKeys = castMap && typeof castMap === 'object' ? Object.keys(castMap) : [];
    const castBlock = castKeys.length
      ? `LOCKED STORY CAST IN SCOPE (\`CAST\` object is ALREADY defined in this file — pass \`character={CAST.<id>}\`, and \`HOST_MASCOT\` is also available as account ${normAccount}'s signature host!):\n${castKeys.map((k) => `  - CAST.${k} (${castMap[k].label || k}): outfit=${castMap[k].outfit}, hair=${castMap[k].hairStyle}, headwear=${castMap[k].headwear || 'none'}, age=${castMap[k].age || 'adult'}`).join('\n')}`
      : '';
    const bpChars = Array.isArray(bp.characters) && bp.characters.length
      ? bp.characters.map((c) => `  - <MascotPuppet character={CAST.${c.id}} x={${Math.round(Number(c.x) || 540)}} y={${Math.round(Number(c.y) || groundY)}} scale={${Number(c.scale) || 1.0}} facing={${c.facing === -1 ? -1 : 1}} frame={localFrame} fps={fps} posture="${c.posture || 'standing'}" expression="${c.expression || 'neutral'}" leftArm="${c.leftArm || 'down'}" rightArm="${c.rightArm || 'down'}" leftHeld="${c.leftHeld || 'none'}" rightHeld="${c.rightHeld || 'none'}"${c.itemText ? ` itemText="${String(c.itemText).replace(/"/g, '')}"` : ''}${c.phoneText ? ` phoneText="${String(c.phoneText).replace(/"/g, '')}"` : ''} talking={${Boolean(c.talking)}} emote="${c.emote || 'none'}" />`).join('\n')
      : `  - <MascotPuppet character={HOST_MASCOT} x={540} y={${groundY}} scale={1.08} frame={localFrame} fps={fps} expression="shocked" />`;

    return [
      `You are a Lead 2.5D Cartoon Background Painter & Animator crafting ONE ultra-detailed, vibrant SVG scene (\`${fnName}\`) for a vertical 1080x1920 30fps "What If?" cartoon short film.`,
      '',
      `WHAT-IF TOPIC: ${topic}`,
      fact ? `STORY PREMISE: ${fact}` : '',
      `FULL ${totalScenes}-SCENE STORY ARC:\n${allScenesSummary}`,
      fpBlock,
      `YOUR ASSIGNED SCENE: Scene ${sceneIndex + 1} of ${totalScenes}`,
      `SPOKEN NARRATION FOR THIS SCENE: "${sceneText}"`,
      '',
      castBlock,
      '',
      'SCENE BLUEPRINT (FOLLOW THIS WORLD & STAGING CAREFULLY):',
      `- LOCATION: ${bp.location || 'Detailed everyday interior or street matching the narration'}`,
      `- MANDATORY DISTINCT FLOOR / GROUND PLANE (groundY = ${groundY}): ${bp.groundStyle || 'Textured wood plank floor or patterned tile floor with baseboard and directional cast shadows'}`,
      `- LIGHTING & ATMOSPHERE: ${bp.lightingMood || 'Warm directional light cone + rich ambient depth'}`,
      `- REQUIRED BACKGROUND ARCHITECTURE & PROPS (DRAW ALL OF THESE WITH CARE!): ${Array.isArray(bp.backgroundDetails) && bp.backgroundDetails.length ? bp.backgroundDetails.join('; ') : 'Windows with curtains, doorway/walls with trim, furniture, wall clock/art, hanging lamp, table/foreground props'}`,
      `- CHARACTERS IN THIS SCENE (USE THESE EXACT \`CAST.<id>\` PUPPETS!):\n${bpChars}`,
      '',
      'STRICT VISUAL & TECHNICAL RULES:',
      `1. Write ONLY \`const ${fnName} = ({ localFrame, fps, durationFrames, progress, t }) => { ... return (<g>...</g>); };\` (prefix any helper constants/gradient IDs with \`S${sceneIndex}_\` / \`s${sceneIndex}_\`).`,
      '2. Do NOT write `import` or `export` statements — `React`, `interpolate`, `spring`, `MascotPuppet`, `FrontCartoonPuppet`, `PuppetCharacter`, `CastShadow`, `StudioBackdrop25D`, `PresentationBoard`, `ComicBurst`, `SpeechBubble`, `FloatingParticles`, `ClashSparks`, `STORY_GROUND_Y`, `HOST_MASCOT`, `CAST`, and `INK` ("#261D1A") are ALREADY in scope!',
      '3. Do NOT render captions, channel badge, hook banner, or an outer `<svg>`! Return a `<g>` group directly inside the host\'s `1080x1920` SVG.',
      '4. MANDATORY GROUNDED FLOOR PLANE + 2.5D CAST SHADOWS (NEVER FLOAT CHARACTERS ON A FLAT GRADIENT!):\n' +
        `   - Always draw a rich architectural wall/sky backdrop from y=-180 to y=${groundY}, a crisp baseboard/curb/horizon line at y=${groundY} with \`stroke={INK}\` (\`strokeWidth="5"\`), and a DETAILED textured floor/ground plane from y=${groundY} down to y=2100!\n` +
        '   - Use `<MascotPuppet ... />` (which includes automatic directional `<CastShadow />`) and place `<CastShadow />` under furniture & props!',
      '5. BACKGROUND DETAIL MUST RIVAL THE CHARACTERS (ZERO PLAIN/EMPTY WALLS!):\n' +
        '   - Paint rich, bold-outlined (`stroke={INK}`, `strokeWidth="4"` to `4.5`) 2.5D cartoon environments: multi-pane windows with curtains & outdoor skyline, open doorways showing depth, framed wall paintings & clocks, hanging pendant lamps casting warm light cones, sofas/counters/tables/props, plus `<ComicBurst />` or `<SpeechBubble />` for punchy story moments!\n' +
        '   - If there is a table/counter in front of seated characters, draw the characters FIRST, then draw the foreground table + props in front of their lower torso.',
      '6. MULTI-CHARACTER CAST CONSISTENCY:\n' +
        '   - ALWAYS render EVERY character in this scene using `<MascotPuppet character={CAST.<id>} ... />` or `<FrontCartoonPuppet character={CAST.<id>} ... />`! NEVER hand-draw custom human bodies, faces, or arms!\n' +
        '   - Check every `CAST.<id>` you reference exists in the `CAST` list above. Animate expressions/arms/walk/talking smoothly over `progress` or `t`!',
      '7. SAFE ZONES (CRITICAL!):\n' +
        '   - Lower-area impact captions render at `y = 1455..1750` over the floor foreground. Keep character FACES in `y = 640..1120` (standing on `y = 1320..1385`) so captions NEVER touch any character\'s face!\n' +
        '   - Scene 0 has a top hook banner at `y = 158..270`, and all scenes have a small top-left badge at `y = 56..115`; keep upper wall/sky/ceiling clean there.',
      '8. CONTINUOUS 30FPS ANIMATION: Animate smoothly with `t`, `progress`, and `spring({ frame: Math.max(0, Number(localFrame) || 0), fps, config: { damping: 14 } })` (plus `<FloatingParticles />` for atmospheric depth).',
      '9. Keep code clean, rich, and syntactically valid React JSX (~110-200 lines). Never put unescaped `<` or `>` inside JSX text.',
      '',
      `Return ONLY the clean JSX code defining \`const ${fnName} = ...\` (no prose).`
    ].filter(Boolean).join('\n');
  }

  if (visualStyle === 'kinetic_dialogue_comic') {
    return [
      `You are a Modern 2.5D Graphic-Novel & Communication Psychology Animator crafting ONE punchy SVG scene (\`${fnName}\`) for a vertical 1080x1920 30fps "${normAccount}" short video about speech cues, persuasion, and hidden communication dynamics.`,
      '',
      `VIDEO TOPIC: ${topic}`,
      fact ? `CORE INSIGHT: ${fact}` : '',
      `STORY ARC CONTEXT:\n${allScenesSummary}`,
      fpBlock,
      studioKitSpec,
      '',
      `YOUR ASSIGNED SCENE: Scene ${sceneIndex + 1} of ${totalScenes}`,
      `SPOKEN NARRATION FOR THIS SCENE: "${sceneText}"`,
      '',
      'DISTINCT VISUAL IDENTITY (2.5D KINETIC DIALOGUE COMIC):',
      `1. Write ONLY \`const ${fnName} = ({ localFrame, fps, durationFrames, progress, t }) => { ... return (<g>...</g>); };\` (prefix helper constants/gradient IDs with \`S${sceneIndex}_\` / \`s${sceneIndex}_\`).`,
      '2. Do NOT write `import` or `export` — `React`, `interpolate`, `spring`, `HOST_MASCOT`, `MascotPuppet`, `FrontCartoonPuppet`, `PuppetCharacter`, `CastShadow`, `StudioBackdrop25D`, `PresentationBoard`, `ComicBurst`, `SpeechBubble`, `FloatingParticles`, `ClashSparks`, `STORY_GROUND_Y`, and `INK` are ALREADY in scope!',
      '3. Do NOT render captions, channel badge, or an outer `<svg>`! Return a `<g>` directly. Keep `y = 1345..1640` free of character faces/text for lower-middle giant captions.',
      '4. BOLD 2.5D COMMUNICATION STAGE: Alternate between (a) `<StudioBackdrop25D />` + `<PresentationBoard />` comparing phrases/stats while `<MascotPuppet character={HOST_MASCOT} ... />` explains, and (b) vibrant everyday dialogue scenes (cafe, boardroom, street, sofa, text screen) with `<MascotPuppet character={HOST_MASCOT} ... />` + a second `<FrontCartoonPuppet />`, `<SpeechBubble />`, `<ComicBurst />`, and directional `<CastShadow />`!',
      '5. ZERO GENERIC REPEAT SETTINGS & ZERO OVERLAP: Match the EXACT situation in this sentence with concrete props and continuous 30fps spring/sine motion. NEVER let speech bubbles or callouts overlap character faces or each other; NEVER draw generic circular X/check stamps.',
      '6. Keep code crisp and valid React JSX (~100-180 lines). Never put unescaped `<` or `>` in JSX text.',
      '',
      `Return ONLY the clean JSX code defining \`const ${fnName} = ...\` (no prose).`
    ].filter(Boolean).join('\n');
  }

  if (visualStyle === 'editorial_science_motion') {
    return [
      `You are a 2.5D Explainer & Scientific Motion Designer crafting ONE ultra-clean animated SVG scene (\`${fnName}\`) for a vertical 1080x1920 30fps "${normAccount}" science & psychology short video.`,
      '',
      `VIDEO TOPIC: ${topic}`,
      fact ? `SCIENCE FACT: ${fact}` : '',
      `STORY ARC CONTEXT:\n${allScenesSummary}`,
      fpBlock,
      studioKitSpec,
      '',
      `YOUR ASSIGNED SCENE: Scene ${sceneIndex + 1} of ${totalScenes}`,
      `SPOKEN NARRATION FOR THIS SCENE: "${sceneText}"`,
      '',
      'DISTINCT VISUAL IDENTITY (2.5D STUDIO SCIENCE EXPLAINER):',
      `1. Write ONLY \`const ${fnName} = ({ localFrame, fps, durationFrames, progress, t }) => { ... return (<g>...</g>); };\` (prefix helper constants/gradient IDs with \`S${sceneIndex}_\` / \`s${sceneIndex}_\`).`,
      '2. Do NOT write `import` or `export` — `React`, `interpolate`, `spring`, `HOST_MASCOT`, `MascotPuppet`, `FrontCartoonPuppet`, `CastShadow`, `StudioBackdrop25D`, `PresentationBoard`, `ComicBurst`, `SpeechBubble`, `FloatingParticles`, `ClashSparks`, `STORY_GROUND_Y`, and `INK` are ALREADY in scope!',
      '3. Do NOT render captions, channel badge, or an outer `<svg>`! Return a `<g>` directly. Keep `y = 1345..1640` free of character faces/text for lower-middle giant captions.',
      '4. ALTERNATE BETWEEN STUDIO DATA BOARD & SCIENTIFIC STORY WORLD: For data/study/stat sentences, render `<StudioBackdrop25D />` + `<PresentationBoard />` (animated numbers, curves, brain/body diagrams) with `<MascotPuppet character={HOST_MASCOT} x={235} y={1330} scale={0.94} ... />` presenting; for mechanism/everyday sentences, paint rich 2.5D anatomy cutaways, cozy bedroom/street/lab scenes with `<MascotPuppet character={HOST_MASCOT} ... />`, `<ComicBurst />`, and directional `<CastShadow />`!',
      '5. ZERO STICK FIGURES & CLEAN PADDING: NEVER hand-draw stick-figure humans — ALWAYS use `<MascotPuppet />` or `<FrontCartoonPuppet />` for any human. Ensure text inside any box has generous padding and NEVER touches borders. Never paste generic circular X/check stamps.',
      '6. Keep code crisp and valid React JSX (~100-180 lines). Never put unescaped `<` or `>` in JSX text.',
      '',
      `Return ONLY the clean JSX code defining \`const ${fnName} = ...\` (no prose).`
    ].filter(Boolean).join('\n');
  }

  if (visualStyle === 'blueprint_timeline_evolution') {
    return [
      `You are a 2.5D Design Historian & Explainer Animator crafting ONE detailed SVG scene (\`${fnName}\`) for a vertical 1080x1920 30fps "${normAccount}" short video revealing the hidden origin of everyday objects and habits.`,
      '',
      `VIDEO TOPIC: ${topic}`,
      fact ? `ORIGIN FACT: ${fact}` : '',
      `STORY ARC CONTEXT:\n${allScenesSummary}`,
      fpBlock,
      studioKitSpec,
      '',
      `YOUR ASSIGNED SCENE: Scene ${sceneIndex + 1} of ${totalScenes}`,
      `SPOKEN NARRATION FOR THIS SCENE: "${sceneText}"`,
      '',
      'DISTINCT VISUAL IDENTITY (2.5D STUDIO DESIGN & TIMELINE EVOLUTION):',
      `1. Write ONLY \`const ${fnName} = ({ localFrame, fps, durationFrames, progress, t }) => { ... return (<g>...</g>); };\` (prefix helper constants/gradient IDs with \`S${sceneIndex}_\` / \`s${sceneIndex}_\`).`,
      '2. Do NOT write `import` or `export` — `React`, `interpolate`, `spring`, `HOST_MASCOT`, `MascotPuppet`, `FrontCartoonPuppet`, `PuppetCharacter`, `CastShadow`, `StudioBackdrop25D`, `PresentationBoard`, `ComicBurst`, `SpeechBubble`, `FloatingParticles`, `ClashSparks`, `STORY_GROUND_Y`, and `INK` are ALREADY in scope!',
      '3. Do NOT render captions, channel badge, or an outer `<svg>`! Return a `<g>` directly. Keep `y = 1345..1640` free of character faces/text for lower-middle giant captions.',
      '4. STUDIO BOARD + HISTORICAL WORKSHOP ALTERNATION: Use `<StudioBackdrop25D />` + `<PresentationBoard />` (with year stamps like `1873`, blueprint diagrams, exploded object views, before/after splits) hosted by `<MascotPuppet character={HOST_MASCOT} ... />` on presenter beats, and rich 2.5D historical/everyday environments (craftsman workshop, vintage street, modern desk close-up) with directional `<CastShadow />` on story beats!',
      '5. CONTINUOUS 30FPS MOTION (ZERO OVERLAP): Animate blueprint lines, magnifying zoom, sliding timeline markers, rotating gears, and expressive mascot gestures. NEVER overlap labels with the main object; NEVER paste generic circular X/check stamps.',
      '6. Keep code crisp and valid React JSX (~100-180 lines). Never put unescaped `<` or `>` in JSX text.',
      '',
      `Return ONLY the clean JSX code defining \`const ${fnName} = ...\` (no prose).`
    ].filter(Boolean).join('\n');
  }

  return [
    `You are a master 2.5D Studio Cartoon Animator crafting ONE complete SVG scene (\`${fnName}\`) for a vertical 1080x1920 30fps "${normAccount}" "Myths vs Facts" explainer short film.`,
    '',
    `VIDEO TOPIC: ${topic}`,
    fact ? `FACT: ${fact}` : '',
    `STORY ARC CONTEXT:\n${allScenesSummary}`,
    fpBlock,
    studioKitSpec,
    '',
    `YOUR ASSIGNED SCENE: Scene ${sceneIndex + 1} of ${totalScenes}`,
    `SPOKEN NARRATION FOR THIS SCENE: "${sceneText}"`,
    '',
    'EXACT VISUAL & TECHNICAL SPECIFICATION (STRICT):',
    `1. Write ONLY \`const ${fnName} = ({ localFrame, fps, durationFrames, progress, t }) => { ... return (<g>...</g>); };\` (prefix any helper constants/gradient IDs with \`S${sceneIndex}_\` / \`s${sceneIndex}_\`).`,
    '2. Do NOT write `import` or `export` statements — `React`, `interpolate`, `spring`, `HOST_MASCOT`, `MascotPuppet`, `FrontCartoonPuppet`, `PuppetCharacter`, `CastShadow`, `StudioBackdrop25D`, `PresentationBoard`, `ComicBurst`, `SpeechBubble`, `FloatingParticles`, `ClashSparks`, `STORY_GROUND_Y`, and `INK` are ALREADY in scope!',
    '3. Do NOT render captions, channel badge, or an outer `<svg>`! Return a `<g>` group directly inside the host\'s `1080x1920` SVG.',
    '4. ALTERNATE STUDIO PRESENTATION BOARD & BESPOKE 2.5D STORY WORLDS: Use `<StudioBackdrop25D />` + `<PresentationBoard />` (animated stats, study dates, myth-vs-reality diagrams) with `<MascotPuppet character={HOST_MASCOT} ... />` presenting on reveal beats, AND paint rich, changing 2.5D story environments (sunny doorway, cozy room, lab, ocean, ancient city, cutaway close-up) with directional `<CastShadow />`, `<ComicBurst />`, and `<SpeechBubble />` on narrative beats!',
    '5. LOWER-MIDDLE CAPTION SAFE ZONE: Giant 1-2 word captions render at `y = 1345..1640`. Keep character FACES in `y = 640..1120` and `PresentationBoard` in `y = 440..1080` so captions NEVER touch faces or board text!',
    '6. STRICT ANTI-CLUTTER & ZERO-OVERLAP RULES:',
    '   - STRICT BAN ON REPETITIVE STAMPS/BADGES: NEVER draw generic circular "MYTH" red-X stamps, green "FACT" checkmark circles, or floating check/cross stickers! Express myth vs. reality through clever physical scenes and clean PresentationBoard visuals.',
    '   - ZERO CRUDE STICK FIGURES: ALWAYS use `<MascotPuppet />` or `<FrontCartoonPuppet />` for any human character.',
    '   - SCENE-TO-SCENE VARIETY: Every scene MUST change location/framing — NEVER repeat the same static template across consecutive scenes!',
    '7. CONTINUOUS 30FPS ANIMATION: Animate smoothly using `t` (seconds), `progress` (0..1), and safe `spring({ frame: Math.max(0, Number(localFrame) || 0), fps, config: { damping: 14 } })`.',
    '8. Keep code concise, crisp, and syntactically valid React JSX (~100-180 lines). Never put unescaped `<` or `>` in text nodes.',
    '',
    `Return ONLY the clean JSX code defining \`const ${fnName} = ...\` (no prose).`
  ].filter(Boolean).join('\n');
}

function buildSingleSceneRepairPrompt({ sceneIndex, sceneText, currentSnippet, defects, codeFix, compileError, visualStyle = 'storybook_pastel', castMap = null, sceneBlueprint = null }) {
  const fnName = `Scene${sceneIndex}`;
  const isWhatIf = visualStyle === 'whatif_front_cartoon';
  const castKeys = castMap && typeof castMap === 'object' ? Object.keys(castMap) : [];
  const bp = sceneBlueprint || {};
  const groundY = Math.max(1310, Math.min(1400, Number(bp.groundY) || 1355));
  return [
    `Fix ${fnName} (a Remotion 2D Flat-Vector SVG <g> scene component) cleanly.`,
    `SPOKEN LINE: "${sceneText}"`,
    compileError ? `COMPILE/RUNTIME ERROR:\n${compileError}\n` : '',
    defects && defects.length ? `VISION QA DEFECTS TO FIX:\n- ${defects.join('\n- ')}\n` : '',
    codeFix ? `SUGGESTED VISUAL FIX:\n${codeFix}\n` : '',
    'RULES:',
    `- Return ONLY \`const ${fnName} = ({ localFrame, fps, durationFrames, progress, t }) => { ... return (<g>...</g>); };\` (no imports, no exports, no outer <svg>).`,
    isWhatIf
      ? `- MANDATORY: Use \`<MascotPuppet character={CAST.<id>} ... />\` or \`<FrontCartoonPuppet character={CAST.<id>} ... />\` (available CAST keys: ${castKeys.join(', ') || 'hero'}) for EVERY human character! NEVER draw custom human bodies, faces, or floating arms manually! Draw a CLEAR textured floor/ground plane starting at y=${groundY} with baseboard/curb and directional \`<CastShadow />\`, PLUS rich architectural background details. Keep character FACES in y=640..1120 so lower captions at y=1455..1750 NEVER touch any face!`
      : '- Available 2.5D Studio Kit in scope: `HOST_MASCOT`, `MascotPuppet`, `FrontCartoonPuppet`, `StudioBackdrop25D`, `PresentationBoard`, `CastShadow`, `ComicBurst`, `SpeechBubble`, `FloatingParticles`. Keep character FACES in `y = 640..1120` and `PresentationBoard` in `y = 440..1080` so lower-middle giant captions at `y = 1345..1640` NEVER touch faces or board text!',
    '- NEVER draw repetitive circular "MYTH" X stamps or green "FACT" checkmark badges! Keep every secondary element (bubble, clock, calendar, label) cleanly separated with ZERO overlap over the main subject or other bubbles!',
    '- Full overscan background rect `x="-180" y="-180" width="1440" height="2280"`, clean `stroke={INK}` outlines, rich 30fps animation.',
    '- Prefix any helper constants/gradient IDs with `S' + sceneIndex + '_` / `s' + sceneIndex + '_`.',
    '',
    'CURRENT CODE:',
    '```jsx',
    currentSnippet,
    '```',
    '',
    `Return ONLY the complete fixed \`${fnName}\` JSX.`
  ].filter(Boolean).join('\n');
}

async function runVertexVisionQa(keyframes, opts = {}) {
  const pixelResults = keyframes.map((kf) => ({
    sceneIndex: kf.sceneIndex,
    frame: kf.frame,
    path: kf.path,
    pixelHealth: qa.inspectStillPngHealth(kf.path)
  }));
  const pixelBad = pixelResults.filter((r) => !r.pixelHealth.ok);
  const isWhatIf = opts.visualStyle === 'whatif_front_cartoon';

  const parts = [
    {
      text: [
        'You are a strict 2D Cartoon Animation Art Director auditing rendered 1080x1920 keyframes.',
        'Inspect EACH attached frame carefully for:',
        '1. Clear, unmistakable, charming 2D cartoon flat-vector illustration matching that scene\'s spoken line (clean dark outlines, rich full-bleed environment, textured ground/floor, and atmospheric lighting — NEVER flat empty walls or empty bottom 35%!).',
        '2. ZERO OFF-TOPIC PROPS & ZERO BROKEN BOARDS (CRITICAL!): Score <= 4 (FAIL) if you see unrelated floating props (like green dollar bills in a science/nature video!), a meaningless giant orange "0" on a board, or graphics/text spilling OUTSIDE or clipped off a PresentationBoard!',
        '3. ZERO OVERLAPPING ELEMENTS & ZERO REPETITIVE BACKDROPS (CRITICAL!): Score <= 4 (FAIL) if ANY speech bubble, dollar bill, particle, or badge covers a character\'s face/eyes! Score <= 5 (FAIL) if 3+ scenes repeat the exact same purple paneled studio wall instead of painting rich bespoke environments (skyscrapers, streets, rooms, labs, nature)!',
        '4. ZERO CRUDE STICK-FIGURE HUMANS: If a human appears, it MUST be a clean proportional `<MascotPuppet />` or `<FrontCartoonPuppet />` — score <= 6 (FAIL) for crude hand-drawn rectangle/circle stick figures or detached limbs.',
        '5. Captions readable, properly spaced, and NOT overlapping any character\'s face or eyes. Balanced mobile 9:16 framing.',
        '',
        'Frames in order:',
        ...keyframes.map((kf, idx) => `Frame ${idx + 1} (Scene ${kf.sceneIndex}): "${kf.text}"`),
        '',
        'Score 8-10 ONLY if genuinely clean, detailed, grounded, and publishable; score <=7 with concrete defects + code_fix if anything needs visual repair.',
        'Return STRICT JSON ONLY:',
        '{"overall_pass": true|false, "frames": [{"scene_index": 0, "score": 1-10, "pass": true|false, "defects": ["..."], "code_fix": "..."}]}'
      ].join('\n')
    }
  ];

  for (const kf of keyframes) {
    parts.push({
      inlineData: {
        mimeType: 'image/png',
        data: fs.readFileSync(kf.path).toString('base64')
      }
    });
  }

  const { text, model } = await callGeminiModel({
    parts,
    jsonMode: true,
    maxOutputTokens: 4096,
    temperature: 0.2,
    apiKey: opts.apiKey || '',
    apiKeys: opts.apiKeys || null,
    models: ['gemini-3-flash-preview', 'gemini-3.6-flash', 'gemini-3.8-flash', 'gemini-3.5-flash-lite']
  });

  const parsed = JSON.parse(stripCodeFences(text));
  const frames = Array.isArray(parsed.frames) ? parsed.frames : [];
  const avg = frames.length
    ? Number((frames.reduce((a, f) => a + (Number(f.score) || 0), 0) / frames.length).toFixed(2))
    : 0;
  const allPass = pixelBad.length === 0 && Boolean(parsed.overall_pass) && frames.length > 0 && frames.every((f) => f.pass !== false && (Number(f.score) || 0) >= 8);

  return { model, passed: allPass, averageScore: avg, frames, pixelResults };
}

async function generateAndRenderAutonomous2DStory({
  topic,
  fact = '',
  scenes = [],
  channelLabel = 'EPOCH LAB',
  targetAccount = '',
  nicheId = '',
  visualStyle = 'storybook_pastel',
  lang = 'tr',
  fps = 30,
  jobDir,
  outputVideoPath,
  narrationPath = '',
  maxQaRounds = 2,
  apiKey = '',
  apiKeys = null
}) {
  fs.mkdirSync(jobDir, { recursive: true });
  const bundler = require('@remotion/bundler');
  const renderer = require('@remotion/renderer');
  const avail = remotionRenderer.checkRemotionAvailability();
  const browserExecutable = avail.browserExecutable || undefined;
  const resolvedStyle = visualStyle || resolveVisualStyleForNiche(nicheId || channelLabel);
  const hostAccountKey = String(targetAccount || channelLabel || nicheId || 'EPOCH').trim().split(/\s+/)[0].toUpperCase() || 'EPOCH';
  const visualFingerprint = pickUniqueVideoVisualFingerprint({
    nicheId: nicheId || resolvedStyle,
    visualStyle: resolvedStyle,
    topic
  });
  console.log(`[autonomous-2d] Visual Fingerprint (${visualFingerprint.bucketKey} · host=${hostAccountKey}): palette=${visualFingerprint.paletteId}, lighting=${visualFingerprint.lightingId}, comp=${visualFingerprint.compositionId}`);
  try {
    fs.writeFileSync(path.join(jobDir, 'visual_fingerprint.json'), JSON.stringify(visualFingerprint, null, 2), 'utf8');
  } catch {}

  let cursor = 0;
  const timedScenes = scenes.map((sc, idx) => {
    const cleanText = String(sc.text || '').trim();
    const durSec = Number(sc.durationSec) || Math.max(3.6, Math.min(7.0, cleanText.split(/\s+/).length * 0.40 + 1.0));
    const durationFrames = Math.round(durSec * fps);
    const startFrame = cursor;
    cursor += durationFrames;
    let words = Array.isArray(sc.words) && sc.words.length ? sc.words : null;
    if (!words) {
      const toks = cleanText.split(/\s+/).filter(Boolean);
      const step = toks.length ? (durSec * 0.90) / toks.length : durSec;
      words = toks.map((w, wi) => ({
        word: w,
        start: Number((0.08 + wi * step).toFixed(3)),
        end: Number((0.08 + (wi + 0.92) * step).toFixed(3))
      }));
    }
    return { index: idx, text: cleanText, words, startFrame, durationFrames };
  });
  const totalFrames = cursor;
  const allScenesSummary = timedScenes.map((s) => `  - Scene ${s.index + 1}: "${s.text}"`).join('\n');

  // STEP 0 (What-If Multi-Character Blueprint Director): Design locked cast + per-scene world/floor/props
  let castMap = null;
  let sceneBlueprints = [];
  if (visualStyle === 'whatif_front_cartoon') {
    console.log(`\n[autonomous-2d] STEP 0: Planning multi-character cast & detailed set blueprints for ${timedScenes.length} scenes (host=${hostAccountKey})...`);
    try {
      const bpResult = await planStoryCastAndSets({ topic, fact, timedScenes, apiKey, apiKeys });
      castMap = bpResult.cast;
      sceneBlueprints = bpResult.sceneBlueprints;
      const castNames = Object.keys(castMap || {});
      console.log(`[autonomous-2d]   Cast locked (${castNames.length} characters: ${castNames.join(', ')}) via ${bpResult.model}${bpResult.hookBanner ? ` | Banner: "${bpResult.hookBanner}"` : ''}`);
      if (bpResult.hookBanner && timedScenes[0]) {
        timedScenes[0].hookBanner = bpResult.hookBanner;
      }
      for (const sc of timedScenes) {
        const bp = sceneBlueprints.find((b) => Number(b.sceneIndex) === sc.index) || sceneBlueprints[sc.index] || null;
        if (bp) {
          if (bp.speakerLabel) sc.speakerLabel = String(bp.speakerLabel).trim().slice(0, 22);
          if (bp.speakerColor) sc.speakerColor = String(bp.speakerColor).trim();
        }
      }
      fs.writeFileSync(path.join(jobDir, 'story_blueprint.json'), JSON.stringify(bpResult, null, 2), 'utf8');
    } catch (bpErr) {
      console.warn(`[autonomous-2d]   Blueprint director warning (falling back to default cast): ${String(bpErr && bpErr.message || bpErr).slice(0, 180)}`);
      castMap = {
        hero: {
          label: 'YOU',
          skinColor: '#F3CFB6',
          age: 'adult',
          build: 'normal',
          hairStyle: 'short',
          hairColor: '#3B2720',
          headwear: 'none',
          glasses: 'none',
          facialHair: 'none',
          outfit: 'hoodie',
          topColor: '#EA580C',
          innerColor: '#F8FAFC',
          bottomColor: '#1E293B',
          shoeColor: '#261D1A',
          accentColor: '#FACC15'
        }
      };
    }
  }

  const inputProps = { fps, totalFrames, channelLabel, visualStyle: resolvedStyle, topic, scenes: timedScenes };
  const getSceneBp = (idx) => sceneBlueprints.find((b) => Number(b.sceneIndex) === idx) || sceneBlueprints[idx] || null;

  // STEP 1: Patient sequential scene generation (BATCH_SIZE = 1) for $0 free AI Studio keys
  const isPaidVertex = Boolean(findVertexServiceAccountPath());
  const freeKeyCount = []
    .concat(Array.isArray(apiKeys) ? apiKeys : [])
    .concat(String(apiKey || '').split(/[\s,;]+/))
    .filter((k, idx, arr) => String(k || '').trim().length >= 15 && arr.indexOf(k) === idx).length;
  const interSceneDelayMs = isPaidVertex ? 0 : (freeKeyCount > 1 ? 3000 : 10000);
  console.log(`\n[autonomous-2d] STEP 1: Generating ${timedScenes.length} bespoke 2.5D studio scenes (${resolvedStyle}, host=${hostAccountKey}) patiently (${isPaidVertex ? 'Vertex' : `$0 Free AI Studio · ${Math.round(interSceneDelayMs / 1000)}s aralık · ${Math.max(1, freeKeyCount)} anahtar`}) for "${topic}"...`);
  const sceneSnippets = new Array(timedScenes.length).fill('');
  const BATCH_SIZE = isPaidVertex ? 2 : 1;
  for (let start = 0; start < timedScenes.length; start += BATCH_SIZE) {
    const batch = timedScenes.slice(start, start + BATCH_SIZE);
    await Promise.all(
      batch.map(async (sc) => {
        const prompt = buildSingleScenePrompt({
          topic,
          fact,
          sceneIndex: sc.index,
          totalScenes: timedScenes.length,
          sceneText: sc.text,
          allScenesSummary,
          visualStyle: resolvedStyle,
          castMap,
          sceneBlueprint: getSceneBp(sc.index),
          visualFingerprint,
          hostAccountKey
        });
        const res = await callGeminiModel({
          parts: [{ text: prompt }],
          maxOutputTokens: 16384,
          temperature: 0.45,
          apiKey,
          apiKeys,
          keyOffset: sc.index
        });
        const snippet = stripCodeFences(res.text);
        sceneSnippets[sc.index] = snippet;
        console.log(`[autonomous-2d]   Scene ${sc.index} generated (${snippet.length} chars via ${res.model})`);
      })
    );
    if (interSceneDelayMs > 0 && start + BATCH_SIZE < timedScenes.length) {
      await sleepMs(interSceneDelayMs);
    }
  }

  let bestBundle = null;
  let bestComposition = null;
  let bestScore = -1;
  let bestAssembled = '';
  let lastVisionQa = null;
  const qaHistory = [];

  const totalRounds = Math.max(1, maxQaRounds + 1);
  for (let round = 1; round <= totalRounds; round++) {
    let compiledServeUrl = null;
    let compiledComp = null;
    let keyframes = [];
    const roundDir = path.join(jobDir, `qa_round_${round}`);
    fs.mkdirSync(roundDir, { recursive: true });

    for (let cTry = 1; cTry <= 3; cTry++) {
      // Check each snippet safety independently
      for (let i = 0; i < sceneSnippets.length; i++) {
        const sCheck = validateSceneSnippetSafety(sceneSnippets[i], i, resolvedStyle);
        if (!sCheck.ok) {
          console.warn(`[autonomous-2d] Round ${round} Scene ${i} safety fix: ${sCheck.errors.join('; ')}`);
          const rep = await callGeminiModel({
            parts: [{
              text: buildSingleSceneRepairPrompt({
                sceneIndex: i,
                sceneText: timedScenes[i].text,
                currentSnippet: sceneSnippets[i],
                compileError: sCheck.errors.join('; '),
                visualStyle: resolvedStyle,
                castMap,
                sceneBlueprint: getSceneBp(i)
              })
            }],
            maxOutputTokens: 16384,
            temperature: 0.25,
            apiKey,
            apiKeys
          });
          sceneSnippets[i] = stripCodeFences(rep.text);
          if (interSceneDelayMs > 0) await sleepMs(3000);
        }
      }

      const assembled = assembleGeneratedSceneSlot(sceneSnippets, castMap, hostAccountKey);
      fs.writeFileSync(GENERATED_SLOT_PATH, assembled, 'utf8');
      fs.writeFileSync(path.join(jobDir, `GeneratedSceneSlot_r${round}_t${cTry}.jsx`), assembled, 'utf8');

      try {
        console.log(`[autonomous-2d] Round ${round} (try ${cTry}): Bundling DynamicStoryVideo...`);
        compiledServeUrl = await bundler.bundle({
          entryPoint: remotionRenderer.ENTRY_POINT,
          webpackOverride: (cfg) => cfg
        });
        compiledComp = await renderer.selectComposition({
          serveUrl: compiledServeUrl,
          id: 'DynamicStoryVideo',
          inputProps,
          browserExecutable,
          timeoutInMilliseconds: 120000
        });

        console.log(`[autonomous-2d] Round ${round}: Extracting ${timedScenes.length} pre-render QA stills...`);
        keyframes = [];
        for (const sc of timedScenes) {
          const sampleFrame = Math.min(totalFrames - 1, sc.startFrame + Math.round(sc.durationFrames * 0.62));
          const outPng = path.join(roundDir, `scene_${sc.index}_f${sampleFrame}.png`);
          await renderer.renderStill({
            composition: compiledComp,
            serveUrl: compiledServeUrl,
            output: outPng,
            frame: sampleFrame,
            imageFormat: 'png',
            inputProps,
            browserExecutable,
            timeoutInMilliseconds: 120000
          });
          keyframes.push({ sceneIndex: sc.index, frame: sampleFrame, path: outPng, text: sc.text });
        }
        break;
      } catch (err) {
        const errText = String(err && err.message || err).slice(0, 1200);
        console.warn(`[autonomous-2d] Round ${round} compile/render error (try ${cTry}/3): ${errText.slice(0, 240)}`);
        if (cTry === 3) throw err;
        const m = errText.match(/Scene(\d+)/);
        let badIdxList = m && Number(m[1]) < sceneSnippets.length
          ? [Number(m[1])]
          : [];
        if (!badIdxList.length) {
          const ctorMatch = errText.match(/([A-Za-z0-9_]+)\s+is not a constructor/);
          if (ctorMatch && ctorMatch[1]) {
            const badRe = new RegExp(`\\bnew\\s+${ctorMatch[1]}\\b`);
            badIdxList = sceneSnippets
              .map((snip, idx) => (badRe.test(String(snip || '')) ? idx : -1))
              .filter((idx) => idx >= 0);
          }
        }
        if (!badIdxList.length) {
          badIdxList = sceneSnippets.map((_, idx) => idx);
        }
        for (const bi of badIdxList) {
          const rep = await callGeminiModel({
            parts: [{
              text: buildSingleSceneRepairPrompt({
                sceneIndex: bi,
                sceneText: timedScenes[bi].text,
                currentSnippet: sceneSnippets[bi],
                compileError: errText,
                visualStyle: resolvedStyle,
                castMap,
                sceneBlueprint: getSceneBp(bi)
              })
            }],
            maxOutputTokens: 16384,
            temperature: 0.25,
            apiKey,
            apiKeys
          });
          sceneSnippets[bi] = stripCodeFences(rep.text);
          if (interSceneDelayMs > 0) await sleepMs(3000);
        }
      }
    }

    // STEP 2: Live Gemini Multimodal Vision QA Audit!
    console.log(`[autonomous-2d] Round ${round}: Running Gemini Multimodal Vision QA on ${keyframes.length} stills...`);
    const vQa = await runVertexVisionQa(keyframes, { apiKey, apiKeys, visualStyle: resolvedStyle });
    lastVisionQa = vQa;
    qaHistory.push({ round, passed: vQa.passed, averageScore: vQa.averageScore, frames: vQa.frames, roundDir });
    console.log(`[autonomous-2d] Round ${round} VISION QA (${vQa.model}): passed=${vQa.passed}, avg=${vQa.averageScore}/10`);
    for (const f of vQa.frames) {
      const def = Array.isArray(f.defects) && f.defects.length ? f.defects.join(' | ') : 'none';
      console.log(`   - Scene ${f.scene_index}: ${f.score}/10 (${f.pass ? 'PASS' : 'FIX'}) -> ${def}`);
    }

    if (vQa.averageScore >= bestScore) {
      bestScore = vQa.averageScore;
      bestAssembled = assembleGeneratedSceneSlot(sceneSnippets, castMap, hostAccountKey);
      bestBundle = compiledServeUrl;
      bestComposition = compiledComp;
    }

    if (vQa.passed) {
      console.log(`[autonomous-2d] ALL SCENES PASSED VISION QA on Round ${round} (${vQa.averageScore}/10)!`);
      break;
    }

    if (round < totalRounds) {
      const failingFrames = vQa.frames.filter((f) => f.pass === false || (Number(f.score) || 0) < 8);
      if (!failingFrames.length) break;
      console.log(`[autonomous-2d] Round ${round}: Targeted self-repair on ${failingFrames.length} scene(s): [${failingFrames.map((f) => f.scene_index).join(', ')}]...`);
      for (let fsIdx = 0; fsIdx < failingFrames.length; fsIdx += BATCH_SIZE) {
        const repBatch = failingFrames.slice(fsIdx, fsIdx + BATCH_SIZE);
        await Promise.all(repBatch.map(async (f) => {
          const si = Number(f.scene_index);
          if (!Number.isInteger(si) || si < 0 || si >= sceneSnippets.length) return;
          const rep = await callGeminiModel({
            parts: [{
              text: buildSingleSceneRepairPrompt({
                sceneIndex: si,
                sceneText: timedScenes[si].text,
                currentSnippet: sceneSnippets[si],
                defects: Array.isArray(f.defects) ? f.defects : [],
                codeFix: String(f.code_fix || ''),
                visualStyle: resolvedStyle,
                castMap,
                sceneBlueprint: getSceneBp(si)
              })
            }],
            maxOutputTokens: 16384,
            temperature: 0.3,
            apiKey,
            apiKeys
          });
          sceneSnippets[si] = stripCodeFences(rep.text);
          console.log(`[autonomous-2d]   Scene ${si} repaired (${sceneSnippets[si].length} chars)`);
        }));
        if (interSceneDelayMs > 0 && fsIdx + BATCH_SIZE < failingFrames.length) {
          await sleepMs(interSceneDelayMs);
        }
      }
    }
  }

  fs.writeFileSync(GENERATED_SLOT_PATH, bestAssembled, 'utf8');
  fs.writeFileSync(path.join(jobDir, 'GeneratedSceneSlot_final.jsx'), bestAssembled, 'utf8');
  fs.writeFileSync(path.join(jobDir, 'vision_qa_report.json'), JSON.stringify({ topic, bestScore, qaHistory }, null, 2), 'utf8');

  const silentPath = narrationPath ? path.join(jobDir, 'silent_dynamic_2d.mp4') : outputVideoPath;
  console.log(`\n[autonomous-2d] Rendering final 1080x1920 30fps MP4 (${totalFrames} frames, best Vision QA=${bestScore}/10)...`);
  await renderer.renderMedia({
    composition: bestComposition,
    serveUrl: bestBundle,
    codec: 'h264',
    outputLocation: silentPath,
    inputProps,
    browserExecutable,
    concurrency: 2,
    timeoutInMilliseconds: 300000
  });

  if (narrationPath && fs.existsSync(narrationPath)) {
    const mux = spawnSync('ffmpeg', [
      '-y', '-i', silentPath, '-i', narrationPath,
      '-map', '0:v:0', '-map', '1:a:0',
      '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k',
      '-shortest', '-movflags', '+faststart',
      outputVideoPath
    ], { encoding: 'utf8', windowsHide: true });
    if (mux.status !== 0) throw new Error(`FFmpeg mux failed: ${mux.stderr || mux.stdout}`);
    try { fs.unlinkSync(silentPath); } catch (_) {}
  }

  recordVideoVisualFingerprint(visualFingerprint);

  return {
    outputVideoPath,
    totalFrames,
    durationSec: Number((totalFrames / fps).toFixed(2)),
    bestScore,
    qaRoundsRun: qaHistory.length,
    qaPassed: Boolean(lastVisionQa && lastVisionQa.passed),
    visualStyle: resolvedStyle,
    visualFingerprint: {
      paletteId: visualFingerprint.paletteId,
      lightingId: visualFingerprint.lightingId,
      compositionId: visualFingerprint.compositionId
    },
    qaHistory
  };
}

const STRONG_3D_MODELS = Object.freeze([
  'gemini-3-flash-preview',
  'gemini-3.6-flash',
  'gemini-3.8-flash',
  'gemini-3.1-pro-preview'
]);

function filterOutLiteModels(models = STRONG_3D_MODELS) {
  const list = Array.isArray(models) && models.length ? models : STRONG_3D_MODELS;
  const filtered = list.filter((m) => m && !/flash-lite/i.test(String(m)));
  return filtered.length ? filtered : STRONG_3D_MODELS.slice();
}

async function callStrongCoderModel({
  parts,
  jsonMode = false,
  maxOutputTokens = 16384,
  temperature = 0.35,
  apiKey = '',
  apiKeys = null,
  models = null,
  localLlm = null,
  timeoutMs = 45000,
  keyOffset = 0
} = {}) {
  const safeModels = filterOutLiteModels(models || STRONG_3D_MODELS);
  let lastErr = null;
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      return await callGeminiModel({
        parts,
        jsonMode,
        maxOutputTokens,
        temperature,
        apiKey,
        apiKeys,
        models: safeModels,
        localLlm,
        timeoutMs,
        keyOffset: keyOffset + (attempt - 1)
      });
    } catch (err) {
      lastErr = err;
      const msg = String((err && err.message) || err);
      const transient = /timeout|abort|503|429|UNAVAILABLE|overloaded|fetch failed|ECONNRESET/i.test(msg);
      if (attempt < 2 && transient) {
        console.warn(`[strong-coder] Geçici hata (${msg.slice(0, 90)}) → 3s sonra tekrar deneniyor (flash-lite yasak)...`);
        await sleepMs(3000);
        continue;
      }
      throw err;
    }
  }
  throw lastErr || new Error('Güçlü kod/vision modeli yanıt döndürmedi.');
}

module.exports = {
  STRONG_3D_MODELS,
  DEAD_GEMINI_MODELS,
  EXHAUSTED_GEMINI_KEYS,
  resetKeyAndModelCaches,
  filterOutLiteModels,
  callStrongCoderModel,
  GENERATED_SLOT_PATH,
  NICHE_VISUAL_STYLES,
  resolveVisualStyleForNiche,
  pickUniqueVideoVisualFingerprint,
  recordVideoVisualFingerprint,
  findVertexServiceAccountPath,
  stripReasoningTags,
  getEffectiveLocalLlmConfig,
  isLocalLlmEnabled,
  convertGeminiPartsToOpenAIMessages,
  callLocalOpenAICompatModel,
  testLocalLlmConnection,
  callGeminiModel,
  resetModelCooldowns,
  prioritizeAvailableModels,
  markModelCooldown,
  stripCodeFences,
  validateSceneSnippetSafety,
  assembleGeneratedSceneSlot,
  planStoryCastAndSets,
  runVertexVisionQa,
  generateAndRenderAutonomous2DStory
};
