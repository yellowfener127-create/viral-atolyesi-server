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

function makeKeyId(key) {
  return 'el_' + crypto.createHash('sha1').update(String(key || '')).digest('hex').slice(0, 10);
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
  return {
    elevenlabs: activeObj ? activeObj.key : '',
    elevenlabsKeys: list,
    nicheVoices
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
    nicheVoices: norm.nicheVoices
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
    nicheVoices: store.nicheVoices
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

module.exports = {
  maskKey,
  usableElevenKey,
  saveElevenKey,
  setActiveElevenKey,
  removeElevenKey,
  publicKeys,
  resolveElevenKey,
  resolveElevenKeys,
  getNicheVoices,
  setNicheVoice
};
