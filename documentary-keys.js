const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const FILE = path.join(__dirname, 'keys', 'documentary.json');

function maskKey(value) {
  const text = String(value || '').trim();
  if (text.length < 8) return '';
  return `****${text.slice(-4)}`;
}

function usableElevenKey(value) {
  return /^sk_[A-Za-z0-9_-]{16,240}$/.test(String(value || '').trim());
}

function usableGeminiKey(value) {
  const s = String(value || '').trim();
  if (/^AIza[0-9A-Za-z_-]{20,120}$/.test(s)) return true;
  return s.length >= 20 && !/\s/.test(s);
}

function makeKeyId(key) {
  return 'el_' + crypto.createHash('sha1').update(String(key || '')).digest('hex').slice(0, 10);
}

const DEFAULT_LOCAL_LLM = Object.freeze({
  mode: 'gemini',
  endpoint: 'http://localhost:1234/v1',
  textModel: 'qwen2.5-coder-14b-instruct',
  visionModel: 'qwen2.5-vl-7b-instruct',
  apiKey: '',
  timeoutSec: 240,
  maxVisionFrames: 8
});

function normalizeLocalLlm(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const rawMode = String(src.mode || DEFAULT_LOCAL_LLM.mode).trim().toLowerCase();
  const mode = (rawMode === 'local' || rawMode === 'hybrid' || rawMode === 'gemini') ? rawMode : 'gemini';
  let endpoint = String(src.endpoint || DEFAULT_LOCAL_LLM.endpoint).trim().replace(/\/+$/, '');
  if (!/^https?:\/\//i.test(endpoint)) endpoint = DEFAULT_LOCAL_LLM.endpoint;
  const textModel = String(src.textModel != null ? src.textModel : DEFAULT_LOCAL_LLM.textModel).trim().slice(0, 120) || DEFAULT_LOCAL_LLM.textModel;
  const visionModel = String(src.visionModel != null ? src.visionModel : DEFAULT_LOCAL_LLM.visionModel).trim().slice(0, 120);
  const apiKey = String(src.apiKey != null ? src.apiKey : '').trim().slice(0, 240);
  const rawTimeout = Number(src.timeoutSec);
  const timeoutSec = Number.isFinite(rawTimeout) ? Math.max(30, Math.min(900, Math.round(rawTimeout))) : DEFAULT_LOCAL_LLM.timeoutSec;
  const rawFrames = Number(src.maxVisionFrames);
  const maxVisionFrames = Number.isFinite(rawFrames) ? Math.max(4, Math.min(16, Math.round(rawFrames))) : DEFAULT_LOCAL_LLM.maxVisionFrames;
  return { mode, endpoint, textModel, visionModel, apiKey, timeoutSec, maxVisionFrames };
}

const AI_PROVIDER_IDS = Object.freeze(['groq', 'openrouter', 'mistral']);

function usableAiProviderKey(provider, value) {
  const pid = String(provider || '').trim().toLowerCase();
  if (!AI_PROVIDER_IDS.includes(pid)) return false;
  const s = String(value || '').trim();
  return s.length >= 20 && s.length <= 320 && !/\s/.test(s);
}

function makeAiProviderKeyId(provider, key) {
  const prefix = String(provider || 'ai').slice(0, 2).toLowerCase();
  return `${prefix}_${crypto.createHash('sha1').update(String(key || '')).digest('hex').slice(0, 10)}`;
}

function normalizeAiProviderList(provider, rawList) {
  const out = [];
  const seen = new Set();
  if (!Array.isArray(rawList)) return out;
  for (const item of rawList) {
    if (!item || typeof item !== 'object') continue;
    const k = String(item.key || '').trim();
    if (!usableAiProviderKey(provider, k) || seen.has(k)) continue;
    seen.add(k);
    const labelPrefix = provider === 'groq' ? 'Groq' : (provider === 'openrouter' ? 'OpenRouter' : 'Mistral');
    out.push({
      id: String(item.id || makeAiProviderKeyId(provider, k)),
      label: String(item.label || `${labelPrefix} ${out.length + 1}`).slice(0, 40),
      key: k,
      active: Boolean(item.active)
    });
  }
  if (out.length > 0 && !out.some((x) => x.active)) {
    out[0].active = true;
  }
  return out;
}

function makeDirectorKeyId(key) {
  return 'dg_' + crypto.createHash('sha1').update(String(key || '')).digest('hex').slice(0, 10);
}

function normalizeStore(raw) {
  const data = raw && typeof raw === 'object' ? raw : {};
  const list = [];
  const seen = new Set();

  if (Array.isArray(data.elevenlabsKeys)) {
    for (const item of data.elevenlabsKeys) {
      if (!item || typeof item !== 'object') continue;
      const k = String(item.key || '').trim();
      if (!usableElevenKey(k) || seen.has(k)) continue;
      seen.add(k);
      list.push({
        id: String(item.id || makeKeyId(k)),
        label: String(item.label || `ElevenLabs ${list.length + 1}`).slice(0, 40),
        key: k,
        active: Boolean(item.active)
      });
    }
  }

  const legacy = String(data.elevenlabs || '').trim();
  if (usableElevenKey(legacy) && !seen.has(legacy)) {
    seen.add(legacy);
    list.unshift({
      id: makeKeyId(legacy),
      label: 'Anahtar 1',
      key: legacy,
      active: list.every((x) => !x.active)
    });
  }

  if (list.length > 0 && !list.some((x) => x.active)) {
    list[0].active = true;
  }

  const dgList = [];
  const dgSeen = new Set();
  if (Array.isArray(data.directorGeminiKeys)) {
    for (const item of data.directorGeminiKeys) {
      if (!item || typeof item !== 'object') continue;
      const k = String(item.key || '').trim();
      if (!usableGeminiKey(k) || dgSeen.has(k)) continue;
      dgSeen.add(k);
      dgList.push({
        id: String(item.id || makeDirectorKeyId(k)),
        label: String(item.label || `Direktör Gemini ${dgList.length + 1}`).slice(0, 40),
        key: k,
        active: Boolean(item.active)
      });
    }
  }
  const dgLegacy = String(data.directorGemini || '').trim();
  if (usableGeminiKey(dgLegacy) && !dgSeen.has(dgLegacy)) {
    dgSeen.add(dgLegacy);
    dgList.unshift({
      id: makeDirectorKeyId(dgLegacy),
      label: 'Direktör 1',
      key: dgLegacy,
      active: dgList.every((x) => !x.active)
    });
  }
  if (dgList.length > 0 && !dgList.some((x) => x.active)) {
    dgList[0].active = true;
  }

  const nicheVoices = {};
  if (data.nicheVoices && typeof data.nicheVoices === 'object') {
    for (const [k, v] of Object.entries(data.nicheVoices)) {
      const nid = String(k || '').trim().toLowerCase();
      const vid = String(v || '').trim();
      if (nid && /^[A-Za-z0-9]{10,40}$/.test(vid)) {
        nicheVoices[nid] = vid;
      }
    }
  }

  const activeObj = list.find((x) => x.active) || list[0] || null;
  const activeDgObj = dgList.find((x) => x.active) || dgList[0] || null;
  const localLlm = normalizeLocalLlm(data.localLlm);
  const rawProviders = data.aiProviders && typeof data.aiProviders === 'object' ? data.aiProviders : {};
  const aiProviders = {
    groq: normalizeAiProviderList('groq', rawProviders.groq),
    openrouter: normalizeAiProviderList('openrouter', rawProviders.openrouter),
    mistral: normalizeAiProviderList('mistral', rawProviders.mistral)
  };
  return {
    elevenlabs: activeObj ? activeObj.key : '',
    elevenlabsKeys: list,
    directorGemini: activeDgObj ? activeDgObj.key : '',
    directorGeminiKeys: dgList,
    nicheVoices,
    localLlm,
    aiProviders
  };
}

function readStore() {
  try {
    const data = JSON.parse(fs.readFileSync(FILE, 'utf8'));
    return normalizeStore(data);
  } catch {
    return normalizeStore({});
  }
}

function writeStore(data) {
  const norm = normalizeStore(data);
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  const body = JSON.stringify({
    elevenlabs: norm.elevenlabs,
    elevenlabsKeys: norm.elevenlabsKeys,
    directorGemini: norm.directorGemini,
    directorGeminiKeys: norm.directorGeminiKeys,
    nicheVoices: norm.nicheVoices,
    localLlm: norm.localLlm,
    aiProviders: norm.aiProviders
  }, null, 2);
  fs.writeFileSync(FILE, body, { mode: 0o600 });
  return norm;
}

function parseKeyLines(rawText) {
  return String(rawText || '')
    .split(/[\r\n,;]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function saveElevenKey(value, label) {
  const raw = String(value || '').trim();
  const store = readStore();
  if (!raw) {
    // Tekil eski davranış: aktif anahtarı temizle
    const rest = store.elevenlabsKeys.filter((x) => !x.active);
    if (rest.length) rest[0].active = true;
    const saved = writeStore({ ...store, elevenlabs: rest[0] ? rest[0].key : '', elevenlabsKeys: rest });
    return publicKeys(saved);
  }

  const lines = parseKeyLines(raw);
  for (const k of lines) {
    if (!usableElevenKey(k)) {
      const error = new Error('ElevenLabs anahtarı sk_ ile başlamalı. Anahtar kimliğini değil, oluştururken gösterilen anahtarı yapıştır.');
      error.statusCode = 400;
      throw error;
    }
  }

  const list = store.elevenlabsKeys.slice();
  const seen = new Set(list.map((x) => x.key));
  let firstAddedOrMatchedKey = '';

  lines.forEach((k, idx) => {
    if (!firstAddedOrMatchedKey) firstAddedOrMatchedKey = k;
    if (!seen.has(k)) {
      seen.add(k);
      const lbl = label && lines.length === 1
        ? String(label).trim().slice(0, 40)
        : `ElevenLabs ${list.length + 1}`;
      list.push({
        id: makeKeyId(k),
        label: lbl || `ElevenLabs ${list.length + 1}`,
        key: k,
        active: false
      });
    }
  });

  if (firstAddedOrMatchedKey) {
    list.forEach((x) => {
      x.active = x.key === firstAddedOrMatchedKey;
    });
  }

  const saved = writeStore({
    ...store,
    elevenlabs: firstAddedOrMatchedKey || store.elevenlabs,
    elevenlabsKeys: list
  });
  return publicKeys(saved);
}

function setActiveElevenKey(idOrMask) {
  const needle = String(idOrMask || '').trim();
  const store = readStore();
  const found = store.elevenlabsKeys.find((x) => x.id === needle || x.key === needle);
  if (!found) {
    const error = new Error('Seçilen ElevenLabs anahtarı bulunamadı.');
    error.statusCode = 404;
    throw error;
  }
  const nextList = store.elevenlabsKeys.map((x) => ({ ...x, active: x.id === found.id }));
  const saved = writeStore({ ...store, elevenlabs: found.key, elevenlabsKeys: nextList });
  return publicKeys(saved);
}

function removeElevenKey(id) {
  const needle = String(id || '').trim();
  const store = readStore();
  const nextList = store.elevenlabsKeys.filter((x) => x.id !== needle && x.key !== needle);
  if (nextList.length && !nextList.some((x) => x.active)) {
    nextList[0].active = true;
  }
  const saved = writeStore({
    ...store,
    elevenlabs: nextList[0] ? nextList[0].key : '',
    elevenlabsKeys: nextList
  });
  return publicKeys(saved);
}

function publicDirectorGeminiKeys(storeOverride) {
  const store = storeOverride || readStore();
  const keys = store.directorGeminiKeys.map((x) => ({
    id: x.id,
    label: x.label,
    mask: maskKey(x.key),
    active: Boolean(x.active)
  }));
  const active = keys.find((k) => k.active) || keys[0] || null;
  return {
    activeMask: active ? active.mask : '',
    keys
  };
}

function saveDirectorGeminiKey(value, label) {
  const raw = String(value || '').trim();
  const store = readStore();
  if (!raw) {
    const rest = store.directorGeminiKeys.filter((x) => !x.active);
    if (rest.length) rest[0].active = true;
    const saved = writeStore({ ...store, directorGemini: rest[0] ? rest[0].key : '', directorGeminiKeys: rest });
    return publicDirectorGeminiKeys(saved);
  }

  const lines = parseKeyLines(raw);
  for (const k of lines) {
    if (!usableGeminiKey(k)) {
      const error = new Error('Geçersiz Gemini API anahtarı. AIzaSy... ile başlayan en az 20 karakterlik anahtar gir.');
      error.statusCode = 400;
      throw error;
    }
  }

  const list = store.directorGeminiKeys.slice();
  const seen = new Set(list.map((x) => x.key));
  let firstKey = '';

  lines.forEach((k) => {
    if (!firstKey) firstKey = k;
    if (!seen.has(k)) {
      seen.add(k);
      const lbl = label && lines.length === 1
        ? String(label).trim().slice(0, 40)
        : `Direktör Gemini ${list.length + 1}`;
      list.push({
        id: makeDirectorKeyId(k),
        label: lbl || `Direktör Gemini ${list.length + 1}`,
        key: k,
        active: false
      });
    }
  });

  if (firstKey) {
    list.forEach((x) => { x.active = x.key === firstKey; });
  }

  const saved = writeStore({
    ...store,
    directorGemini: firstKey || store.directorGemini,
    directorGeminiKeys: list
  });
  return publicDirectorGeminiKeys(saved);
}

function setActiveDirectorGeminiKey(idOrMask) {
  const needle = String(idOrMask || '').trim();
  const store = readStore();
  const found = store.directorGeminiKeys.find((x) => x.id === needle || x.key === needle);
  if (!found) {
    const error = new Error('Seçilen Direktör Gemini anahtarı bulunamadı.');
    error.statusCode = 404;
    throw error;
  }
  const nextList = store.directorGeminiKeys.map((x) => ({ ...x, active: x.id === found.id }));
  const saved = writeStore({ ...store, directorGemini: found.key, directorGeminiKeys: nextList });
  return publicDirectorGeminiKeys(saved);
}

function removeDirectorGeminiKey(id) {
  const needle = String(id || '').trim();
  const store = readStore();
  const nextList = store.directorGeminiKeys.filter((x) => x.id !== needle && x.key !== needle);
  if (nextList.length && !nextList.some((x) => x.active)) {
    nextList[0].active = true;
  }
  const saved = writeStore({
    ...store,
    directorGemini: nextList[0] ? nextList[0].key : '',
    directorGeminiKeys: nextList
  });
  return publicDirectorGeminiKeys(saved);
}

function resolveDirectorGeminiKeys(bodyKey, bodyKeys) {
  const out = [];
  const seen = new Set();
  const pushValid = (val) => {
    const k = String(val || '').trim();
    if (!k || !usableGeminiKey(k) || seen.has(k)) return;
    seen.add(k);
    out.push(k);
  };
  if (Array.isArray(bodyKeys)) bodyKeys.forEach(pushValid);
  const single = String(bodyKey || '').trim();
  if (single) parseKeyLines(single).forEach(pushValid);
  const store = readStore();
  const activeFirst = [
    ...store.directorGeminiKeys.filter((x) => x.active),
    ...store.directorGeminiKeys.filter((x) => !x.active)
  ];
  activeFirst.forEach((x) => pushValid(x.key));
  const envRaw = `${process.env.DIRECTOR_GEMINI_API_KEY || ''}\n${process.env.DIRECTOR_GEMINI_API_KEYS || ''}`;
  parseKeyLines(envRaw).forEach(pushValid);
  return out;
}

function getLocalLlmConfig() {
  const store = readStore();
  const base = normalizeLocalLlm(store.localLlm);
  const envPatch = {};
  if (process.env.LOCAL_LLM_MODE) envPatch.mode = process.env.LOCAL_LLM_MODE;
  if (process.env.LOCAL_LLM_ENDPOINT) envPatch.endpoint = process.env.LOCAL_LLM_ENDPOINT;
  if (process.env.LOCAL_LLM_TEXT_MODEL) envPatch.textModel = process.env.LOCAL_LLM_TEXT_MODEL;
  if (process.env.LOCAL_LLM_VISION_MODEL) envPatch.visionModel = process.env.LOCAL_LLM_VISION_MODEL;
  if (process.env.LOCAL_LLM_API_KEY) envPatch.apiKey = process.env.LOCAL_LLM_API_KEY;
  if (process.env.LOCAL_LLM_TIMEOUT_SEC) envPatch.timeoutSec = process.env.LOCAL_LLM_TIMEOUT_SEC;
  if (Object.keys(envPatch).length) {
    return normalizeLocalLlm({ ...base, ...envPatch });
  }
  return base;
}

function publicLocalLlmConfig(storeOverride) {
  const cfg = storeOverride ? normalizeLocalLlm(storeOverride.localLlm) : getLocalLlmConfig();
  return {
    mode: cfg.mode,
    endpoint: cfg.endpoint,
    textModel: cfg.textModel,
    visionModel: cfg.visionModel,
    timeoutSec: cfg.timeoutSec,
    maxVisionFrames: cfg.maxVisionFrames,
    hasApiKey: Boolean(cfg.apiKey),
    apiKeyMask: cfg.apiKey ? maskKey(cfg.apiKey) : ''
  };
}

function saveLocalLlmConfig(patch = {}) {
  const store = readStore();
  const src = patch && typeof patch === 'object' ? patch : {};
  const merged = { ...store.localLlm };
  if (src.mode != null) merged.mode = src.mode;
  if (src.endpoint != null) {
    const ep = String(src.endpoint).trim().replace(/\/+$/, '');
    if (ep && !/^https?:\/\//i.test(ep)) {
      const err = new Error('Yerel AI endpoint adresi http:// veya https:// ile başlamalı (örn. http://localhost:1234/v1).');
      err.statusCode = 400;
      throw err;
    }
    if (ep) merged.endpoint = ep;
  }
  if (src.textModel != null) merged.textModel = src.textModel;
  if (src.visionModel != null) merged.visionModel = src.visionModel;
  if (src.timeoutSec != null) merged.timeoutSec = src.timeoutSec;
  if (src.maxVisionFrames != null) merged.maxVisionFrames = src.maxVisionFrames;
  if (src.apiKey != null && String(src.apiKey).trim() !== '****') {
    merged.apiKey = String(src.apiKey).trim();
  }
  const saved = writeStore({ ...store, localLlm: merged });
  return publicLocalLlmConfig(saved);
}

function publicKeys(storeOverride) {
  const store = storeOverride || readStore();
  const keys = store.elevenlabsKeys.map((x) => ({
    id: x.id,
    label: x.label,
    mask: maskKey(x.key),
    active: Boolean(x.active)
  }));
  const active = keys.find((k) => k.active) || keys[0] || null;
  return {
    elevenlabs: active ? active.mask : '',
    keys,
    nicheVoices: store.nicheVoices,
    directorGemini: publicDirectorGeminiKeys(store),
    localLlm: publicLocalLlmConfig(store),
    aiProviders: publicAiProviders(store)
  };
}

function resolveElevenKeys(bodyKey, bodyKeys) {
  const out = [];
  const seen = new Set();
  const pushValid = (val) => {
    const k = String(val || '').trim();
    if (!k) return;
    if (!usableElevenKey(k)) return;
    if (seen.has(k)) return;
    seen.add(k);
    out.push(k);
  };

  if (Array.isArray(bodyKeys)) {
    bodyKeys.forEach(pushValid);
  }
  const single = String(bodyKey || '').trim();
  if (single) {
    for (const line of parseKeyLines(single)) {
      if (!usableElevenKey(line)) {
        const error = new Error('ElevenLabs anahtarı sk_ ile başlamalı. Anahtar kimliğini değil, oluştururken gösterilen anahtarı yapıştır.');
        error.statusCode = 400;
        throw error;
      }
      pushValid(line);
    }
  }

  const store = readStore();
  const activeFirst = [
    ...store.elevenlabsKeys.filter((x) => x.active),
    ...store.elevenlabsKeys.filter((x) => !x.active)
  ];
  activeFirst.forEach((x) => pushValid(x.key));

  const envRaw = `${process.env.ELEVENLABS_API_KEY || ''}\n${process.env.ELEVENLABS_API_KEYS || ''}\n${process.env.XI_API_KEY || ''}`;
  parseKeyLines(envRaw).forEach(pushValid);
  return out;
}

function resolveElevenKey(bodyKey, bodyKeys) {
  const list = resolveElevenKeys(bodyKey, bodyKeys);
  return list[0] || '';
}

function getNicheVoices() {
  return readStore().nicheVoices;
}

function setNicheVoice(nicheId, voiceId) {
  const nid = String(nicheId || '').trim().toLowerCase();
  if (!nid) {
    const err = new Error('Geçersiz niş kimliği.');
    err.statusCode = 400;
    throw err;
  }
  const vid = String(voiceId || '').trim();
  const store = readStore();
  const nextVoices = { ...store.nicheVoices };
  if (!vid || vid === 'auto') {
    delete nextVoices[nid];
  } else {
    if (!/^[A-Za-z0-9]{10,40}$/.test(vid)) {
      const err = new Error('ElevenLabs ses ID geçersiz (10-40 harf/rakam olmalı).');
      err.statusCode = 400;
      throw err;
    }
    nextVoices[nid] = vid;
  }
  const saved = writeStore({ ...store, nicheVoices: nextVoices });
  return saved.nicheVoices;
}

function assertValidAiProvider(provider) {
  const pid = String(provider || '').trim().toLowerCase();
  if (!AI_PROVIDER_IDS.includes(pid)) {
    const err = new Error(`Desteklenmeyen AI sağlayıcısı: ${pid}. Geçerliler: groq, openrouter, mistral.`);
    err.statusCode = 400;
    throw err;
  }
  return pid;
}

function resolveAiProviderKeys(provider) {
  const pid = assertValidAiProvider(provider);
  const store = readStore();
  const list = (store.aiProviders && Array.isArray(store.aiProviders[pid])) ? store.aiProviders[pid] : [];
  const out = [];
  const seen = new Set();
  const pushValid = (val) => {
    const k = String(val || '').trim();
    if (!usableAiProviderKey(pid, k) || seen.has(k)) return;
    seen.add(k);
    out.push(k);
  };
  list.filter((x) => x.active).forEach((x) => pushValid(x.key));
  list.filter((x) => !x.active).forEach((x) => pushValid(x.key));
  const envPrefix = pid.toUpperCase();
  const envRaw = `${process.env[`${envPrefix}_API_KEY`] || ''}\n${process.env[`${envPrefix}_API_KEYS`] || ''}`;
  parseKeyLines(envRaw).forEach(pushValid);
  return out;
}

function hasAnyFreeAiProvider(storeOverride) {
  const store = storeOverride || readStore();
  for (const pid of AI_PROVIDER_IDS) {
    const saved = (store.aiProviders && Array.isArray(store.aiProviders[pid])) ? store.aiProviders[pid] : [];
    if (saved.length > 0) return true;
    const envPrefix = pid.toUpperCase();
    const envRaw = `${process.env[`${envPrefix}_API_KEY`] || ''}\n${process.env[`${envPrefix}_API_KEYS`] || ''}`;
    if (parseKeyLines(envRaw).some((k) => usableAiProviderKey(pid, k))) return true;
  }
  const llm = storeOverride ? normalizeLocalLlm(storeOverride.localLlm) : getLocalLlmConfig();
  return Boolean(llm && (llm.mode === 'local' || llm.mode === 'hybrid') && llm.endpoint);
}

function publicAiProviders(storeOverride) {
  const store = storeOverride || readStore();
  const out = {};
  const activeProviders = [];
  for (const pid of AI_PROVIDER_IDS) {
    const rawList = (store.aiProviders && Array.isArray(store.aiProviders[pid])) ? store.aiProviders[pid] : [];
    const keys = rawList.map((x) => ({
      id: x.id,
      label: x.label,
      mask: maskKey(x.key),
      active: Boolean(x.active)
    }));
    const active = keys.find((k) => k.active) || keys[0] || null;
    const envPrefix = pid.toUpperCase();
    const hasEnv = parseKeyLines(`${process.env[`${envPrefix}_API_KEY`] || ''}\n${process.env[`${envPrefix}_API_KEYS`] || ''}`)
      .some((k) => usableAiProviderKey(pid, k));
    out[pid] = {
      activeMask: active ? active.mask : '',
      hasEnv,
      count: keys.length,
      keys
    };
    if (keys.length > 0 || hasEnv) activeProviders.push(pid);
  }
  const llm = storeOverride ? normalizeLocalLlm(storeOverride.localLlm) : getLocalLlmConfig();
  if (llm && (llm.mode === 'local' || llm.mode === 'hybrid') && llm.endpoint) {
    activeProviders.push('local');
  }
  return {
    ...out,
    activeProviders,
    hasAnyFreeProvider: activeProviders.length > 0
  };
}

function saveAiProviderKey(provider, rawValue, label) {
  const pid = assertValidAiProvider(provider);
  const raw = String(rawValue || '').trim();
  const store = readStore();
  const currentList = (store.aiProviders && Array.isArray(store.aiProviders[pid])) ? store.aiProviders[pid].slice() : [];
  if (!raw) {
    const rest = currentList.filter((x) => !x.active);
    if (rest.length) rest[0].active = true;
    const saved = writeStore({ ...store, aiProviders: { ...store.aiProviders, [pid]: rest } });
    return publicAiProviders(saved);
  }
  const lines = parseKeyLines(raw);
  for (const k of lines) {
    if (!usableAiProviderKey(pid, k)) {
      const error = new Error(`Geçersiz ${pid} API anahtarı (en az 20 karakter olmalı ve boşluk içermemeli).`);
      error.statusCode = 400;
      throw error;
    }
  }
  const seen = new Set(currentList.map((x) => x.key));
  const labelPrefix = pid === 'groq' ? 'Groq' : (pid === 'openrouter' ? 'OpenRouter' : 'Mistral');
  let firstKey = '';
  lines.forEach((k) => {
    if (!firstKey) firstKey = k;
    if (!seen.has(k)) {
      seen.add(k);
      const lbl = label && lines.length === 1
        ? String(label).trim().slice(0, 40)
        : `${labelPrefix} ${currentList.length + 1}`;
      currentList.push({
        id: makeAiProviderKeyId(pid, k),
        label: lbl || `${labelPrefix} ${currentList.length + 1}`,
        key: k,
        active: false
      });
    }
  });
  if (firstKey) {
    currentList.forEach((x) => { x.active = x.key === firstKey; });
  }
  const saved = writeStore({ ...store, aiProviders: { ...store.aiProviders, [pid]: currentList } });
  return publicAiProviders(saved);
}

function setActiveAiProviderKey(provider, idOrKey) {
  const pid = assertValidAiProvider(provider);
  const needle = String(idOrKey || '').trim();
  const store = readStore();
  const list = (store.aiProviders && Array.isArray(store.aiProviders[pid])) ? store.aiProviders[pid] : [];
  const found = list.find((x) => x.id === needle || x.key === needle);
  if (!found) {
    const error = new Error(`Seçilen ${pid} anahtarı bulunamadı.`);
    error.statusCode = 404;
    throw error;
  }
  const nextList = list.map((x) => ({ ...x, active: x.id === found.id }));
  const saved = writeStore({ ...store, aiProviders: { ...store.aiProviders, [pid]: nextList } });
  return publicAiProviders(saved);
}

function removeAiProviderKey(provider, idOrKey) {
  const pid = assertValidAiProvider(provider);
  const needle = String(idOrKey || '').trim();
  const store = readStore();
  const list = (store.aiProviders && Array.isArray(store.aiProviders[pid])) ? store.aiProviders[pid] : [];
  const nextList = list.filter((x) => x.id !== needle && x.key !== needle);
  if (nextList.length && !nextList.some((x) => x.active)) {
    nextList[0].active = true;
  }
  const saved = writeStore({ ...store, aiProviders: { ...store.aiProviders, [pid]: nextList } });
  return publicAiProviders(saved);
}

module.exports = {
  maskKey,
  usableElevenKey,
  usableGeminiKey,
  AI_PROVIDER_IDS,
  usableAiProviderKey,
  saveAiProviderKey,
  setActiveAiProviderKey,
  removeAiProviderKey,
  resolveAiProviderKeys,
  hasAnyFreeAiProvider,
  publicAiProviders,
  saveElevenKey,
  setActiveElevenKey,
  removeElevenKey,
  saveDirectorGeminiKey,
  setActiveDirectorGeminiKey,
  removeDirectorGeminiKey,
  publicDirectorGeminiKeys,
  resolveDirectorGeminiKeys,
  DEFAULT_LOCAL_LLM,
  normalizeLocalLlm,
  getLocalLlmConfig,
  saveLocalLlmConfig,
  publicLocalLlmConfig,
  publicKeys,
  resolveElevenKey,
  resolveElevenKeys,
  getNicheVoices,
  setNicheVoice
};
