/**
 * Sosyal Medya Hesap ve Kanal Yönetimi.
 * Epoch, Chaos, Therapy ve yeni eklenen markaların Instagram, YouTube ve Facebook
 * kimlik bilgilerini tek merkezden okur, düzenler, keys/social-accounts.json + .env + process.env
 * üzerinde senkronlar. Sunucuyu yeniden başlatmadan sıradaki paylaşımda geçerli olur.
 */

const fs = require('fs');
const path = require('path');

const DEFAULT_STORE_PATH = path.join(__dirname, 'keys', 'social-accounts.json');
const DEFAULT_ENV_PATH = path.join(__dirname, '.env');

const BUILTIN_CHANNELS = Object.freeze([
  { key: 'EPOCH',   name: 'Epoch Lab',   folder: '01_Myths/Epoch',     nicheId: 'myths',   accent: 'epoch',   slot: '18:00', builtin: true, youtubeOnly: false },
  { key: 'LOGIC',   name: 'Logic Lab',   folder: '01_Myths/Logic',     nicheId: 'myths',   accent: 'myths',   slot: '18:30', builtin: true, youtubeOnly: true  },
  { key: 'CHAOS',   name: 'Chaos Lab',   folder: '02_Chaos/Chaos',     nicheId: 'chaos',   accent: 'chaos',   slot: '19:00', builtin: true, youtubeOnly: false },
  { key: 'SIGNAL',  name: 'Signal Lab',  folder: '02_Chaos/Signal',    nicheId: 'chaos',   accent: 'chaos',   slot: '19:30', builtin: true, youtubeOnly: true  },
  { key: 'THERAPY', name: 'Therapy Lab', folder: '03_Therapy/Therapy', nicheId: 'therapy', accent: 'therapy', slot: '20:00', builtin: true, youtubeOnly: false },
  { key: 'NEURO',   name: 'Neuro Lab',   folder: '03_Therapy/Neuro',   nicheId: 'therapy', accent: 'therapy', slot: '20:30', builtin: true, youtubeOnly: true  },
  { key: 'ORIGIN',  name: 'Origin Lab',  folder: '04_Origins/Origin',  nicheId: 'origins', accent: 'origins', slot: '21:00', builtin: true, youtubeOnly: true  },
  { key: 'CHRONO',  name: 'Chrono Lab',  folder: '04_Origins/Chrono',  nicheId: 'origins', accent: 'origins', slot: '21:30', builtin: true, youtubeOnly: true  },
  { key: 'COSMOS',  name: 'Cosmos Lab',  folder: '05_WhatIf/Cosmos',   nicheId: 'whatif',  accent: 'whatif',  slot: '22:00', builtin: true, youtubeOnly: true  },
  { key: 'BIO',     name: 'Bio Lab',     folder: '05_WhatIf/Bio',      nicheId: 'whatif',  accent: 'whatif',  slot: '22:30', builtin: true, youtubeOnly: true  },
  { key: 'FIKRA',   name: 'Fıkra Lab',   folder: '06_Jokes/Fikra',     nicheId: 'jokes',   accent: 'jokes',   slot: '23:00', builtin: true, youtubeOnly: true  }
]);

const BUILTIN_BY_KEY = new Map(BUILTIN_CHANNELS.map((c) => [c.key, c]));
const BUILTIN_KEYS = new Set(BUILTIN_CHANNELS.map((c) => c.key));

function normalizeBrandKey(raw) {
  const trMap = {
    'ç': 'c', 'Ç': 'C', 'ğ': 'g', 'Ğ': 'G', 'ı': 'i', 'İ': 'I',
    'ö': 'o', 'Ö': 'O', 'ş': 's', 'Ş': 'S', 'ü': 'u', 'Ü': 'U'
  };
  const ascii = String(raw || '').replace(/[çÇğĞıİöÖşŞüÜ]/g, (ch) => trMap[ch] || ch);
  const key = ascii.toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 24);
  return key;
}

function cleanText(raw, maxLen = 200) {
  return String(raw == null ? '' : raw).replace(/\r?\n/g, ' ').trim().slice(0, maxLen);
}

function cleanSecret(raw) {
  return String(raw == null ? '' : raw).replace(/[\r\n]/g, '').trim();
}

function parseEnvFile(envPath) {
  const map = {};
  try {
    if (!fs.existsSync(envPath)) return map;
    const raw = fs.readFileSync(envPath, 'utf8');
    raw.split(/\r?\n/).forEach((line) => {
      const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=(.*)$/);
      if (!m) return;
      let val = m[2].trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      map[m[1]] = val;
    });
  } catch {}
  return map;
}

function formatEnvValue(value) {
  const str = String(value == null ? '' : value).replace(/[\r\n]/g, '').trim();
  if (!str) return '';
  if (/[\s#"'`]/.test(str)) return `"${str.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
  return str;
}

function writeEnvPatch(envPath, updates, applyToProcess = true) {
  const entries = Object.entries(updates || {});
  if (!entries.length) return;
  let lines = [];
  if (fs.existsSync(envPath)) {
    lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  }
  const seen = new Set();
  const nextLines = lines.map((line) => {
    const m = line.match(/^(\s*)([A-Za-z_][A-Za-z0-9_]*)(\s*=)(.*)$/);
    if (!m) return line;
    const key = m[2];
    if (!Object.prototype.hasOwnProperty.call(updates, key)) return line;
    seen.add(key);
    const val = updates[key];
    return `${m[1]}${key}=${formatEnvValue(val)}`;
  });
  entries.forEach(([key, val]) => {
    if (seen.has(key)) return;
    nextLines.push(`${key}=${formatEnvValue(val)}`);
  });
  const out = nextLines.join('\n').replace(/\n*$/, '\n');
  fs.mkdirSync(path.dirname(envPath), { recursive: true });
  const tmp = `${envPath}.tmp`;
  fs.writeFileSync(tmp, out, 'utf8');
  fs.renameSync(tmp, envPath);

  if (applyToProcess) {
    entries.forEach(([key, val]) => {
      process.env[key] = String(val == null ? '' : val).trim();
    });
  }
}

function readRawStore(storePath) {
  try {
    if (!fs.existsSync(storePath)) return { channels: {}, order: [] };
    const parsed = JSON.parse(fs.readFileSync(storePath, 'utf8'));
    if (!parsed || typeof parsed !== 'object') return { channels: {}, order: [] };
    return {
      channels: (parsed.channels && typeof parsed.channels === 'object') ? parsed.channels : {},
      order: Array.isArray(parsed.order) ? parsed.order : []
    };
  } catch {
    return { channels: {}, order: [] };
  }
}

function writeRawStore(storePath, data) {
  fs.mkdirSync(path.dirname(storePath), { recursive: true });
  const tmp = `${storePath}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmp, storePath);
}

function readEnvVal(envMap, name, useProcessEnv) {
  if (useProcessEnv && Object.prototype.hasOwnProperty.call(process.env, name)) {
    const v = String(process.env[name] || '').trim();
    if (v) return v;
  }
  return String((envMap && envMap[name]) || '').trim();
}

function readFreshEnvVal(envMap, name, useProcessEnv) {
  const fromFile = String((envMap && envMap[name]) || '').trim();
  if (fromFile) return fromFile;
  if (useProcessEnv && Object.prototype.hasOwnProperty.call(process.env, name)) {
    const v = String(process.env[name] || '').trim();
    if (v) return v;
  }
  return '';
}

function hydrateChannel(meta, stored, envMap, useProcessEnv) {
  const key = meta.key;
  const saved = stored && typeof stored === 'object' ? stored : {};
  const fbSaved = saved.facebook && typeof saved.facebook === 'object' ? saved.facebook : {};
  const igSaved = saved.instagram && typeof saved.instagram === 'object' ? saved.instagram : {};
  const ytSaved = saved.youtube && typeof saved.youtube === 'object' ? saved.youtube : {};

  const envFbId = readEnvVal(envMap, `FACEBOOK_${key}_PAGE_ID`, useProcessEnv);
  const envFbTok = readEnvVal(envMap, `FACEBOOK_${key}_PAGE_TOKEN`, useProcessEnv)
    || readEnvVal(envMap, `FACEBOOK_${key}_ACCESS_TOKEN`, useProcessEnv);
  const envIgId = readEnvVal(envMap, `INSTAGRAM_${key}_ACCOUNT_ID`, useProcessEnv);
  const envIgTok = readEnvVal(envMap, `INSTAGRAM_${key}_ACCESS_TOKEN`, useProcessEnv);
  const envYtTok = readEnvVal(envMap, `YOUTUBE_${key}_REFRESH_TOKEN`, useProcessEnv);
  const envYtClientId = readFreshEnvVal(envMap, `YOUTUBE_${key}_CLIENT_ID`, useProcessEnv);
  const envYtClientSecret = readFreshEnvVal(envMap, `YOUTUBE_${key}_CLIENT_SECRET`, useProcessEnv);

  const youtubeOnly = Boolean(meta.youtubeOnly || saved.youtubeOnly);
  const fbEnabled = youtubeOnly ? false : (typeof fbSaved.enabled === 'boolean' ? fbSaved.enabled : Boolean(envFbId && envFbTok));
  const igEnabled = youtubeOnly ? false : (typeof igSaved.enabled === 'boolean' ? igSaved.enabled : Boolean(envIgId && envIgTok));
  const ytEnabled = typeof ytSaved.enabled === 'boolean' ? ytSaved.enabled : Boolean(envYtTok);

  return {
    key,
    name: cleanText(saved.name || meta.name, 80) || meta.name,
    folder: meta.builtin ? meta.folder : (cleanText(saved.folder || meta.folder, 120) || meta.folder),
    nicheId: cleanText(meta.nicheId || saved.nicheId || '', 32),
    accent: meta.accent || saved.accent || 'custom',
    slot: cleanText(saved.slot || meta.slot || '', 10),
    builtin: Boolean(meta.builtin),
    youtubeOnly,
    instagram: {
      name: cleanText(igSaved.name || '', 80),
      accountId: youtubeOnly ? '' : cleanText(igEnabled ? (envIgId || igSaved.accountId || '') : (igSaved.accountId || envIgId || ''), 80),
      token: youtubeOnly ? '' : cleanSecret(igEnabled ? (envIgTok || igSaved.token || '') : (igSaved.token || envIgTok || '')),
      enabled: igEnabled
    },
    youtube: {
      name: cleanText(ytSaved.name || '', 80),
      channelId: cleanText(ytSaved.channelId || '', 80),
      refreshToken: cleanSecret(ytEnabled ? (envYtTok || ytSaved.refreshToken || '') : (ytSaved.refreshToken || envYtTok || '')),
      clientId: cleanSecret(ytSaved.clientId || envYtClientId || ''),
      clientSecret: cleanSecret(ytSaved.clientSecret || envYtClientSecret || ''),
      enabled: ytEnabled
    },
    facebook: {
      name: cleanText(fbSaved.name || '', 80),
      pageId: youtubeOnly ? '' : cleanText(fbEnabled ? (envFbId || fbSaved.pageId || '') : (fbSaved.pageId || envFbId || ''), 80),
      token: youtubeOnly ? '' : cleanSecret(fbEnabled ? (envFbTok || fbSaved.token || '') : (fbSaved.token || envFbTok || '')),
      enabled: fbEnabled
    }
  };
}

function nextSlotAfter(existingSlots) {
  const parsed = existingSlots
    .map((s) => {
      const m = String(s || '').match(/^(\d{1,2}):(\d{2})$/);
      return m ? (Number(m[1]) * 60 + Number(m[2])) : -1;
    })
    .filter((v) => v >= 0);
  const maxAbs = parsed.length ? Math.max(...parsed) : (23 * 60);
  const nextAbs = (maxAbs + 30) % (24 * 60);
  const h = String(Math.floor(nextAbs / 60)).padStart(2, '0');
  const m = String(nextAbs % 60).padStart(2, '0');
  return `${h}:${m}`;
}

function listAccounts(options = {}) {
  const storePath = options.storePath || DEFAULT_STORE_PATH;
  const envPath = options.envPath || DEFAULT_ENV_PATH;
  const useProcessEnv = options.useProcessEnv !== false;
  const envMap = parseEnvFile(envPath);
  const store = readRawStore(storePath);

  const channels = [];
  const added = new Set();

  BUILTIN_CHANNELS.forEach((meta) => {
    channels.push(hydrateChannel(meta, store.channels[meta.key], envMap, useProcessEnv));
    added.add(meta.key);
  });

  const customKeys = []
    .concat(Array.isArray(store.order) ? store.order : [])
    .concat(Object.keys(store.channels || {}))
    .filter((k, idx, arr) => k && !added.has(k) && arr.indexOf(k) === idx);

  customKeys.forEach((key) => {
    const saved = store.channels[key];
    if (!saved) return;
    channels.push(hydrateChannel(
      { key, name: saved.name || key, folder: saved.folder || saved.name || key, accent: 'custom', slot: saved.slot || '', builtin: false },
      saved,
      envMap,
      useProcessEnv
    ));
    added.add(key);
  });

  const youtubeClientId = readFreshEnvVal(envMap, 'YOUTUBE_CLIENT_ID', useProcessEnv);
  const youtubeClientSecret = readFreshEnvVal(envMap, 'YOUTUBE_CLIENT_SECRET', useProcessEnv);
  const youtubeClientReady = Boolean(youtubeClientId && youtubeClientSecret);
  const ytPort = readFreshEnvVal(envMap, 'LOCAL_DOWNLOADER_PORT', useProcessEnv) || '8787';
  const youtubeRedirectUri =
    readFreshEnvVal(envMap, 'YOUTUBE_REDIRECT_URI', useProcessEnv) ||
    `http://localhost:${ytPort}/api/social-accounts/youtube/callback`;
  const graphVersion = readEnvVal(envMap, 'META_GRAPH_VERSION', useProcessEnv) || 'v21.0';

  return {
    ok: true,
    graphVersion,
    youtubeClientReady,
    youtubeClientId,
    youtubeClientSecret,
    youtubeClientSecretSet: Boolean(youtubeClientSecret),
    youtubeRedirectUri,
    channels
  };
}

function syncChannelsToEnv(channels, envPath, applyToProcess = true) {
  const envMap = parseEnvFile(envPath);
  const updates = {};
  channels.forEach((ch) => {
    const key = ch.key;
    const ytOnly = Boolean(ch.youtubeOnly);
    const fbActive = !ytOnly && Boolean(ch.facebook && ch.facebook.enabled && ch.facebook.pageId && ch.facebook.token);
    const igActive = !ytOnly && Boolean(ch.instagram && ch.instagram.enabled && ch.instagram.accountId && ch.instagram.token);
    const ytActive = Boolean(ch.youtube && ch.youtube.enabled && ch.youtube.refreshToken);

    if (!ytOnly) {
      updates[`FACEBOOK_${key}_PAGE_ID`] = fbActive ? ch.facebook.pageId : '';
      const fbTokenKey = Object.prototype.hasOwnProperty.call(envMap, `FACEBOOK_${key}_PAGE_TOKEN`)
        ? `FACEBOOK_${key}_PAGE_TOKEN`
        : `FACEBOOK_${key}_ACCESS_TOKEN`;
      updates[fbTokenKey] = fbActive ? ch.facebook.token : '';
      if (fbTokenKey === `FACEBOOK_${key}_PAGE_TOKEN` && Object.prototype.hasOwnProperty.call(envMap, `FACEBOOK_${key}_ACCESS_TOKEN`)) {
        updates[`FACEBOOK_${key}_ACCESS_TOKEN`] = fbActive ? ch.facebook.token : '';
      }
      if (fbTokenKey === `FACEBOOK_${key}_ACCESS_TOKEN` && Object.prototype.hasOwnProperty.call(envMap, `FACEBOOK_${key}_PAGE_TOKEN`)) {
        updates[`FACEBOOK_${key}_PAGE_TOKEN`] = fbActive ? ch.facebook.token : '';
      }

      updates[`INSTAGRAM_${key}_ACCOUNT_ID`] = igActive ? ch.instagram.accountId : '';
      updates[`INSTAGRAM_${key}_ACCESS_TOKEN`] = igActive ? ch.instagram.token : '';
    }

    updates[`YOUTUBE_${key}_REFRESH_TOKEN`] = ytActive ? ch.youtube.refreshToken : '';
    if (ch.youtube && (ch.youtube.clientId || Object.prototype.hasOwnProperty.call(envMap, `YOUTUBE_${key}_CLIENT_ID`))) {
      updates[`YOUTUBE_${key}_CLIENT_ID`] = ytActive && ch.youtube.clientId ? ch.youtube.clientId : '';
    }
    if (ch.youtube && (ch.youtube.clientSecret || Object.prototype.hasOwnProperty.call(envMap, `YOUTUBE_${key}_CLIENT_SECRET`))) {
      updates[`YOUTUBE_${key}_CLIENT_SECRET`] = ytActive && ch.youtube.clientSecret ? ch.youtube.clientSecret : '';
    }
  });

  updates.FACEBOOK_SOURCE_DIRS = channels.map((ch) => ch.folder).join('|');
  const slots = channels.map((ch) => ch.slot).filter(Boolean);
  if (slots.length === channels.length) {
    updates.FACEBOOK_POST_SLOTS = slots.join(',');
  }

  writeEnvPatch(envPath, updates, applyToProcess);
}

function saveChannel(rawKey, patch, options = {}) {
  const storePath = options.storePath || DEFAULT_STORE_PATH;
  const envPath = options.envPath || DEFAULT_ENV_PATH;
  const useProcessEnv = options.useProcessEnv !== false;
  const key = normalizeBrandKey(rawKey);
  if (!key) throw new Error('Geçersiz kanal anahtarı.');

  const currentList = listAccounts({ storePath, envPath, useProcessEnv }).channels;
  const existing = currentList.find((c) => c.key === key);
  if (!existing) throw new Error(`Kanal bulunamadı: ${key}`);

  const rawSlot = cleanText(patch && patch.slot != null ? patch.slot : existing.slot, 10) || existing.slot;
  const slotMatch = String(rawSlot || '').match(/^(\d{1,2}):(\d{2})$/);
  const cleanSlot = slotMatch
    ? `${String(Math.min(23, Number(slotMatch[1]))).padStart(2, '0')}:${String(Math.min(59, Number(slotMatch[2]))).padStart(2, '0')}`
    : existing.slot;
  const youtubeOnly = Boolean(existing.youtubeOnly);

  const next = {
    key,
    name: cleanText(patch && patch.name != null ? patch.name : existing.name, 80) || existing.name,
    folder: existing.builtin ? existing.folder : (cleanText(patch && patch.folder != null ? patch.folder : existing.folder, 120) || existing.folder),
    nicheId: existing.nicheId || '',
    accent: existing.accent,
    slot: cleanSlot,
    builtin: existing.builtin,
    youtubeOnly,
    instagram: youtubeOnly
      ? { name: '', accountId: '', token: '', enabled: false }
      : {
        name: cleanText(patch && patch.instagram && patch.instagram.name != null ? patch.instagram.name : existing.instagram.name, 80),
        accountId: cleanText(patch && patch.instagram && patch.instagram.accountId != null ? patch.instagram.accountId : existing.instagram.accountId, 80),
        token: cleanSecret(patch && patch.instagram && patch.instagram.token != null ? patch.instagram.token : existing.instagram.token),
        enabled: patch && patch.instagram && typeof patch.instagram.enabled === 'boolean' ? patch.instagram.enabled : existing.instagram.enabled
      },
    youtube: (() => {
      const nextRefresh = cleanSecret(patch && patch.youtube && patch.youtube.refreshToken != null ? patch.youtube.refreshToken : existing.youtube.refreshToken);
      const hadRefresh = Boolean(existing.youtube && existing.youtube.refreshToken);
      const requestedEnabled = patch && patch.youtube && typeof patch.youtube.enabled === 'boolean'
        ? patch.youtube.enabled
        : existing.youtube.enabled;
      // İlk kez Refresh Token girildiğinde kanal pasif unutulmasın diye otomatik aktif et
      const autoEnable = !hadRefresh && Boolean(nextRefresh);
      return {
        name: cleanText(patch && patch.youtube && patch.youtube.name != null ? patch.youtube.name : existing.youtube.name, 80),
        channelId: cleanText(patch && patch.youtube && patch.youtube.channelId != null ? patch.youtube.channelId : existing.youtube.channelId, 80),
        refreshToken: nextRefresh,
        clientId: cleanSecret(patch && patch.youtube && patch.youtube.clientId != null ? patch.youtube.clientId : (existing.youtube.clientId || '')),
        clientSecret: cleanSecret(patch && patch.youtube && patch.youtube.clientSecret != null ? patch.youtube.clientSecret : (existing.youtube.clientSecret || '')),
        enabled: autoEnable ? true : requestedEnabled
      };
    })(),
    facebook: youtubeOnly
      ? { name: '', pageId: '', token: '', enabled: false }
      : {
        name: cleanText(patch && patch.facebook && patch.facebook.name != null ? patch.facebook.name : existing.facebook.name, 80),
        pageId: cleanText(patch && patch.facebook && patch.facebook.pageId != null ? patch.facebook.pageId : existing.facebook.pageId, 80),
        token: cleanSecret(patch && patch.facebook && patch.facebook.token != null ? patch.facebook.token : existing.facebook.token),
        enabled: patch && patch.facebook && typeof patch.facebook.enabled === 'boolean' ? patch.facebook.enabled : existing.facebook.enabled
      }
  };

  const store = readRawStore(storePath);
  store.channels[key] = next;
  if (!next.builtin && store.order.indexOf(key) < 0) store.order.push(key);
  writeRawStore(storePath, store);

  const updatedChannels = currentList.map((c) => (c.key === key ? next : c));
  syncChannelsToEnv(updatedChannels, envPath, useProcessEnv);

  return { ok: true, channel: next, channels: updatedChannels };
}

function addChannel(input, options = {}) {
  const storePath = options.storePath || DEFAULT_STORE_PATH;
  const envPath = options.envPath || DEFAULT_ENV_PATH;
  const useProcessEnv = options.useProcessEnv !== false;
  const name = cleanText(input && input.name, 80);
  if (name.length < 2) throw new Error('Kanal adı en az 2 karakter olmalı.');
  const key = normalizeBrandKey((input && input.key) || name);
  if (!key || key.length < 2) throw new Error('Geçerli bir kanal adı gir.');

  const currentList = listAccounts({ storePath, envPath, useProcessEnv }).channels;
  if (currentList.some((c) => c.key === key)) {
    throw new Error(`Bu kanal zaten mevcut (${key}).`);
  }
  const folder = cleanText((input && input.folder) || name, 80) || name;
  const slot = cleanText(input && input.slot, 10) || nextSlotAfter(currentList.map((c) => c.slot));
  const entry = {
    key,
    name,
    folder,
    accent: 'custom',
    slot,
    builtin: false,
    instagram: { name: '', accountId: '', token: '', enabled: false },
    youtube: { name: '', channelId: '', refreshToken: '', enabled: false },
    facebook: { name: '', pageId: '', token: '', enabled: false }
  };

  const store = readRawStore(storePath);
  store.channels[key] = entry;
  if (store.order.indexOf(key) < 0) store.order.push(key);
  writeRawStore(storePath, store);

  const nextChannels = currentList.concat([entry]);
  syncChannelsToEnv(nextChannels, envPath, useProcessEnv);
  return { ok: true, channel: entry, channels: nextChannels };
}

function deleteChannel(rawKey, options = {}) {
  const storePath = options.storePath || DEFAULT_STORE_PATH;
  const envPath = options.envPath || DEFAULT_ENV_PATH;
  const useProcessEnv = options.useProcessEnv !== false;
  const key = normalizeBrandKey(rawKey);
  if (!key) throw new Error('Geçersiz kanal anahtarı.');
  if (BUILTIN_KEYS.has(key)) throw new Error('Yerleşik ana kanallar (Epoch, Chaos, Therapy) silinemez.');

  const store = readRawStore(storePath);
  if (!store.channels[key]) throw new Error('Kanal bulunamadı.');
  delete store.channels[key];
  store.order = (store.order || []).filter((k) => k !== key);
  writeRawStore(storePath, store);

  // Temizlenen kanalın env değişkenlerini boşalt
  writeEnvPatch(envPath, {
    [`FACEBOOK_${key}_PAGE_ID`]: '',
    [`FACEBOOK_${key}_ACCESS_TOKEN`]: '',
    [`INSTAGRAM_${key}_ACCOUNT_ID`]: '',
    [`INSTAGRAM_${key}_ACCESS_TOKEN`]: '',
    [`YOUTUBE_${key}_REFRESH_TOKEN`]: '',
    [`YOUTUBE_${key}_CLIENT_ID`]: '',
    [`YOUTUBE_${key}_CLIENT_SECRET`]: ''
  }, useProcessEnv);

  const nextList = listAccounts({ storePath, envPath, useProcessEnv }).channels;
  syncChannelsToEnv(nextList, envPath, useProcessEnv);
  return { ok: true, channels: nextList };
}

async function testFacebookConnection(input, options = {}) {
  const doFetch = options.fetchImpl || fetch;
  const storePath = options.storePath || DEFAULT_STORE_PATH;
  const envPath = options.envPath || DEFAULT_ENV_PATH;
  const useProcessEnv = options.useProcessEnv !== false;
  const publishQueue = require('./publish-queue');
  const envMap = parseEnvFile(envPath);
  const version = readEnvVal(envMap, 'META_GRAPH_VERSION', useProcessEnv) || 'v21.0';

  let pageId = cleanText(input && input.pageId, 80);
  let token = cleanSecret(input && input.token);
  if ((!pageId || !token) && input && input.key) {
    const found = listAccounts({ storePath, envPath, useProcessEnv }).channels.find((c) => c.key === normalizeBrandKey(input.key));
    if (found && found.facebook) {
      if (!pageId) pageId = found.facebook.pageId;
      if (!token) token = found.facebook.token;
    }
  }
  if (!pageId || !token) {
    return { ok: false, error: 'Page ID ve Page Access Token birlikte dolu olmalı.' };
  }

  const warnings = [];
  const pRes = await doFetch(
    `https://graph.facebook.com/${version}/${encodeURIComponent(pageId)}?fields=id,name,is_published`,
    { headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(15000) }
  );
  const pJson = await pRes.json().catch(() => ({}));
  if (!pRes.ok || !pJson || !pJson.id) {
    const errMsg = (pJson && pJson.error && (pJson.error.error_user_msg || pJson.error.message)) || `HTTP ${pRes.status}`;
    return { ok: false, error: `Sayfa bağlantısı başarısız: ${errMsg}` };
  }
  if (pJson.is_published === false) warnings.push('Facebook sayfası yayında değil (is_published=false).');

  let tokenInfo = null;
  try {
    const dRes = await doFetch(
      `https://graph.facebook.com/${version}/debug_token?input_token=${encodeURIComponent(token)}&access_token=${encodeURIComponent(token)}`,
      { signal: AbortSignal.timeout(15000) }
    );
    const dJson = await dRes.json().catch(() => ({}));
    if (dRes.ok && dJson && dJson.data) {
      tokenInfo = {
        valid: Boolean(dJson.data.is_valid),
        type: dJson.data.type || '',
        appId: dJson.data.app_id || '',
        appName: dJson.data.application || '',
        expiresAt: dJson.data.expires_at || 0,
        scopes: Array.isArray(dJson.data.scopes) ? dJson.data.scopes : []
      };
      if (!tokenInfo.valid) warnings.push('Token geçersiz veya süresi dolmuş.');
      if (!tokenInfo.scopes.includes('pages_manage_posts')) warnings.push('pages_manage_posts izni eksik.');
      if (!tokenInfo.scopes.includes('pages_read_engagement')) warnings.push('pages_read_engagement izni eksik.');
    }
  } catch {}

  let publicVisible = null;
  try {
    const rRes = await doFetch(
      `https://graph.facebook.com/${version}/${encodeURIComponent(pageId)}/video_reels?fields=id,views&limit=1`,
      { headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(15000) }
    );
    const rJson = await rRes.json().catch(() => ({}));
    const latest = rRes.ok && rJson && Array.isArray(rJson.data) ? rJson.data[0] : null;
    if (latest && latest.id && typeof publishQueue.checkFacebookPublicReel === 'function') {
      const pub = await publishQueue.checkFacebookPublicReel(latest.id, doFetch);
      if (pub && pub.checked) {
        publicVisible = pub.publicVisible;
        if (pub.publicVisible === false) {
          warnings.push(`Son API Reels (${latest.id}) herkese açık görünmüyor — Meta uygulaması (${(tokenInfo && tokenInfo.appName) || 'App'}) Geliştirme Modunda (Development Mode) olabilir.`);
        }
      }
    }
  } catch {}

  return {
    ok: true,
    pageId: pJson.id,
    pageName: pJson.name || '',
    pagePublished: pJson.is_published !== false,
    tokenInfo,
    publicVisible,
    warnings,
    summary: warnings.length
      ? `Bağlandı (${pJson.name}) · Uyarı: ${warnings.join(' ')}`
      : `Bağlandı: ${pJson.name} · Token geçerli ve izinler tam.`
  };
}

const YOUTUBE_OAUTH_SCOPES = Object.freeze([
  'https://www.googleapis.com/auth/youtube.upload',
  'https://www.googleapis.com/auth/youtube.readonly',
  'https://www.googleapis.com/auth/yt-analytics.readonly'
]);

function cleanOAuthCredential(raw) {
  let val = cleanSecret(raw);
  if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
    val = val.slice(1, -1).trim();
  }
  return val;
}

function getYouTubeOAuthCredentials(options = {}) {
  const storePath = options.storePath || DEFAULT_STORE_PATH;
  const envPath = options.envPath || DEFAULT_ENV_PATH;
  const useProcessEnv = options.useProcessEnv !== false;
  const key = normalizeBrandKey(options.key || '');
  const envMap = parseEnvFile(envPath);
  const store = key ? readRawStore(storePath) : null;
  const chYt = (key && store && store.channels && store.channels[key] && store.channels[key].youtube) || null;

  const optClientId = cleanOAuthCredential(options.clientId);
  const optClientSecret = cleanOAuthCredential(options.clientSecret);
  const chClientId = key
    ? (cleanOAuthCredential(chYt && chYt.clientId) || cleanOAuthCredential(readFreshEnvVal(envMap, `YOUTUBE_${key}_CLIENT_ID`, useProcessEnv)))
    : '';
  const chClientSecret = key
    ? (cleanOAuthCredential(chYt && chYt.clientSecret) || cleanOAuthCredential(readFreshEnvVal(envMap, `YOUTUBE_${key}_CLIENT_SECRET`, useProcessEnv)))
    : '';
  const envClientId = cleanOAuthCredential(readFreshEnvVal(envMap, 'YOUTUBE_CLIENT_ID', useProcessEnv));
  const envClientSecret = cleanOAuthCredential(readFreshEnvVal(envMap, 'YOUTUBE_CLIENT_SECRET', useProcessEnv));

  const clientId = optClientId || chClientId || envClientId;
  const clientSecret = optClientSecret || chClientSecret || envClientSecret;
  const source = (optClientId || optClientSecret)
    ? 'input'
    : (chClientId || chClientSecret)
      ? 'channel'
      : (envMap && (envMap.YOUTUBE_CLIENT_ID || envMap.YOUTUBE_CLIENT_SECRET))
        ? 'env_file'
        : 'process_env';

  // .env dosyasında güncellenmiş ortak değer varsa process.env'yi de canlı senkronla (yalnızca varsayılan .env için)
  if (useProcessEnv && envPath === DEFAULT_ENV_PATH) {
    if (envMap.YOUTUBE_CLIENT_ID) process.env.YOUTUBE_CLIENT_ID = cleanOAuthCredential(envMap.YOUTUBE_CLIENT_ID);
    if (envMap.YOUTUBE_CLIENT_SECRET) process.env.YOUTUBE_CLIENT_SECRET = cleanOAuthCredential(envMap.YOUTUBE_CLIENT_SECRET);
  }

  const optRedirect = cleanText(options.redirectUri || '', 300);
  const redirectUri = optRedirect || cleanText(readFreshEnvVal(envMap, 'YOUTUBE_REDIRECT_URI', useProcessEnv), 300);
  return {
    clientId,
    clientSecret,
    redirectUri,
    source,
    configured: Boolean(clientId && clientSecret)
  };
}

function saveYouTubeOAuthApp(input = {}, options = {}) {
  const storePath = options.storePath || DEFAULT_STORE_PATH;
  const envPath = options.envPath || DEFAULT_ENV_PATH;
  const useProcessEnv = options.useProcessEnv !== false;
  const envMap = parseEnvFile(envPath);

  const nextClientId = input.clientId != null
    ? cleanOAuthCredential(input.clientId)
    : cleanOAuthCredential(readFreshEnvVal(envMap, 'YOUTUBE_CLIENT_ID', useProcessEnv));
  const nextClientSecret = input.clientSecret != null
    ? cleanOAuthCredential(input.clientSecret)
    : cleanOAuthCredential(readFreshEnvVal(envMap, 'YOUTUBE_CLIENT_SECRET', useProcessEnv));
  const updates = {};
  if (input.clientId != null) updates.YOUTUBE_CLIENT_ID = nextClientId;
  if (input.clientSecret != null) updates.YOUTUBE_CLIENT_SECRET = nextClientSecret;
  if (input.redirectUri != null) updates.YOUTUBE_REDIRECT_URI = cleanText(input.redirectUri, 300);

  if (!nextClientId || !nextClientSecret) {
    throw new Error('YouTube Client ID ve Client Secret birlikte dolu olmalı.');
  }
  writeEnvPatch(envPath, updates, useProcessEnv);
  const fresh = listAccounts({ storePath, envPath, useProcessEnv });
  return {
    ok: true,
    youtubeClientReady: fresh.youtubeClientReady,
    youtubeClientId: fresh.youtubeClientId,
    youtubeClientSecretSet: fresh.youtubeClientSecretSet,
    youtubeRedirectUri: fresh.youtubeRedirectUri,
    channels: fresh.channels
  };
}

function createYouTubeOAuthClient({ clientId, clientSecret, redirectUri, oauthClientFactory }) {
  if (typeof oauthClientFactory === 'function') {
    return oauthClientFactory({ clientId, clientSecret, redirectUri });
  }
  const { OAuth2Client } = require('google-auth-library');
  return new OAuth2Client(clientId, clientSecret, redirectUri);
}

function extractOAuthErrorMessage(err) {
  if (!err) return 'Bilinmeyen OAuth hatası';
  const data = err.response && err.response.data;
  if (data && typeof data === 'object') {
    const code = data.error ? String(data.error) : '';
    const desc = data.error_description ? String(data.error_description) : '';
    if (code && desc) return `${code}: ${desc}`;
    if (code || desc) return code || desc;
  }
  return (err && err.message) ? String(err.message) : String(err);
}

async function fetchYouTubeChannelInfo(accessToken, fetchImpl) {
  const token = cleanSecret(accessToken);
  if (!token) return null;
  const doFetch = fetchImpl || fetch;
  try {
    const res = await doFetch(
      'https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true',
      {
        headers: { Authorization: `Bearer ${token}` },
        signal: AbortSignal.timeout(12000)
      }
    );
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json || !Array.isArray(json.items) || !json.items.length) return null;
    const item = json.items[0] || {};
    const snippet = item.snippet || {};
    return {
      channelId: cleanText(item.id || '', 80),
      channelTitle: cleanText(snippet.title || '', 80),
      customUrl: cleanText(snippet.customUrl || '', 80)
    };
  } catch {
    return null;
  }
}

function buildYouTubeAuthUrl(input = {}, options = {}) {
  const storePath = options.storePath || DEFAULT_STORE_PATH;
  const envPath = options.envPath || DEFAULT_ENV_PATH;
  const useProcessEnv = options.useProcessEnv !== false;
  const key = normalizeBrandKey(input && input.key);
  if (!key) throw new Error('Geçersiz kanal anahtarı.');

  const channels = listAccounts({ storePath, envPath, useProcessEnv }).channels;
  const existing = channels.find((c) => c.key === key);
  if (!existing) throw new Error(`Kanal bulunamadı: ${key}`);

  const creds = getYouTubeOAuthCredentials({
    key,
    storePath,
    envPath,
    useProcessEnv,
    clientId: cleanOAuthCredential(input && input.clientId) || cleanOAuthCredential(options.clientId),
    clientSecret: cleanOAuthCredential(input && input.clientSecret) || cleanOAuthCredential(options.clientSecret),
    redirectUri: options.redirectUri
  });
  if (!creds.configured) {
    throw new Error('YOUTUBE_CLIENT_ID veya YOUTUBE_CLIENT_SECRET .env dosyasında tanımlı değil.');
  }

  const redirectUri = cleanText(
    (input && input.redirectUri) || creds.redirectUri || 'http://localhost:8787/api/social-accounts/youtube/callback',
    300
  );
  const state = cleanText(input && input.state, 200);
  if (!state) throw new Error('OAuth state değeri eksik.');

  const client = createYouTubeOAuthClient({
    clientId: creds.clientId,
    clientSecret: creds.clientSecret,
    redirectUri,
    oauthClientFactory: options.oauthClientFactory
  });

  const url = client.generateAuthUrl({
    access_type: 'offline',
    prompt: 'consent select_account',
    include_granted_scopes: true,
    scope: Array.from(YOUTUBE_OAUTH_SCOPES),
    state
  });

  return {
    ok: true,
    key,
    channelName: existing.name,
    url,
    redirectUri,
    state
  };
}

async function exchangeYouTubeAuthCode(input = {}, options = {}) {
  const storePath = options.storePath || DEFAULT_STORE_PATH;
  const envPath = options.envPath || DEFAULT_ENV_PATH;
  const useProcessEnv = options.useProcessEnv !== false;
  const doFetch = options.fetchImpl || fetch;
  const key = normalizeBrandKey(input && input.key);
  if (!key) throw new Error('Geçersiz kanal anahtarı.');

  const code = cleanSecret(input && input.code);
  if (!code) throw new Error('Google OAuth yetkilendirme kodu (code) eksik.');

  const creds = getYouTubeOAuthCredentials({
    key,
    storePath,
    envPath,
    useProcessEnv,
    clientId: cleanOAuthCredential(input && input.clientId) || cleanOAuthCredential(options.clientId),
    clientSecret: cleanOAuthCredential(input && input.clientSecret) || cleanOAuthCredential(options.clientSecret),
    redirectUri: options.redirectUri
  });
  if (!creds.configured) {
    throw new Error('YOUTUBE_CLIENT_ID veya YOUTUBE_CLIENT_SECRET .env dosyasında tanımlı değil.');
  }

  const redirectUri = cleanText(
    (input && input.redirectUri) || creds.redirectUri || 'http://localhost:8787/api/social-accounts/youtube/callback',
    300
  );

  const client = createYouTubeOAuthClient({
    clientId: creds.clientId,
    clientSecret: creds.clientSecret,
    redirectUri,
    oauthClientFactory: options.oauthClientFactory
  });

  let tokenResp;
  try {
    tokenResp = await client.getToken(code);
  } catch (err) {
    throw new Error(`YouTube token alınamadı: ${extractOAuthErrorMessage(err)}`);
  }

  const tokens = (tokenResp && tokenResp.tokens) ? tokenResp.tokens : (tokenResp || {});
  const refreshToken = cleanSecret(tokens.refresh_token);
  const accessToken = cleanSecret(tokens.access_token);
  if (!refreshToken) {
    throw new Error('Google yeni bir Refresh Token döndürmedi. Google hesap izinlerinden uygulamayı kaldırıp tekrar dene.');
  }

  const info = accessToken ? await fetchYouTubeChannelInfo(accessToken, doFetch) : null;
  const ytPatch = {
    refreshToken,
    enabled: true
  };
  if (info && info.channelId) ytPatch.channelId = info.channelId;
  if (info && info.channelTitle) ytPatch.name = info.channelTitle;

  const saved = saveChannel(key, { youtube: ytPatch }, { storePath, envPath, useProcessEnv });
  return {
    ok: true,
    key,
    channelId: (info && info.channelId) || (saved.channel && saved.channel.youtube && saved.channel.youtube.channelId) || '',
    channelTitle: (info && info.channelTitle) || (saved.channel && saved.channel.youtube && saved.channel.youtube.name) || '',
    channel: saved.channel,
    channels: saved.channels
  };
}

async function getYouTubeAccessToken(input = {}, options = {}) {
  const storePath = options.storePath || DEFAULT_STORE_PATH;
  const envPath = options.envPath || DEFAULT_ENV_PATH;
  const useProcessEnv = options.useProcessEnv !== false;
  const key = normalizeBrandKey(input && input.key);

  const channels = listAccounts({ storePath, envPath, useProcessEnv }).channels;
  const channel = key ? (channels.find((c) => c.key === key) || null) : null;

  let refreshToken = cleanOAuthCredential(input && input.refreshToken);
  if (!refreshToken && channel && channel.youtube && channel.youtube.refreshToken) {
    refreshToken = cleanOAuthCredential(channel.youtube.refreshToken);
  }
  if (!refreshToken) {
    return {
      ok: false,
      key,
      channel,
      invalidGrant: false,
      invalidClient: false,
      error: 'Önce YouTube OAuth Refresh Token gir veya "YouTube Yeniden Bağla (OAuth)" ile bağla.'
    };
  }

  const creds = getYouTubeOAuthCredentials({
    key,
    storePath,
    envPath,
    useProcessEnv,
    clientId: cleanOAuthCredential(input && input.clientId) || cleanOAuthCredential(options.clientId),
    clientSecret: cleanOAuthCredential(input && input.clientSecret) || cleanOAuthCredential(options.clientSecret),
    redirectUri: options.redirectUri
  });
  if (!creds.configured) {
    return {
      ok: false,
      key,
      channel,
      invalidGrant: false,
      invalidClient: false,
      error: 'YOUTUBE_CLIENT_ID veya YOUTUBE_CLIENT_SECRET eksik. Yukarıdaki YouTube OAuth Uygulama Ayarları bölümünden girip kaydet.'
    };
  }

  const client = createYouTubeOAuthClient({
    clientId: creds.clientId,
    clientSecret: creds.clientSecret,
    redirectUri: creds.redirectUri || 'http://localhost:8787/api/social-accounts/youtube/callback',
    oauthClientFactory: options.oauthClientFactory
  });
  if (typeof client.setCredentials === 'function') {
    client.setCredentials({ refresh_token: refreshToken });
  }

  let accessToken = '';
  try {
    const tokRes = await client.getAccessToken();
    accessToken = cleanSecret(typeof tokRes === 'string' ? tokRes : (tokRes && tokRes.token));
  } catch (err) {
    const detail = extractOAuthErrorMessage(err);
    const invalidGrant = /invalid_grant/i.test(detail);
    const invalidClient = /invalid_client/i.test(detail);
    return {
      ok: false,
      key,
      channel,
      invalidGrant,
      invalidClient,
      credentialSource: creds.source,
      error: invalidClient
        ? 'YouTube OAuth Client ID veya Client Secret geçersiz (invalid_client). Google Cloud Console → Credentials ekranındaki güncel Client ID ve Client Secret değerini kaydedip tekrar dene.'
        : invalidGrant
          ? 'YouTube erişim anahtarı geçersiz veya süresi dolmuş (invalid_grant). "YouTube Yeniden Bağla (OAuth)" ile yenile.'
          : `YouTube bağlantısı başarısız: ${detail}`
    };
  }

  if (!accessToken) {
    return { ok: false, key, channel, invalidGrant: false, invalidClient: false, error: 'YouTube access token alınamadı.' };
  }

  return {
    ok: true,
    accessToken,
    key,
    channel,
    creds
  };
}

async function testYouTubeConnection(input = {}, options = {}) {
  const doFetch = options.fetchImpl || fetch;
  const tok = await getYouTubeAccessToken(input, options);
  if (!tok.ok) {
    const out = {
      ok: false,
      invalidGrant: Boolean(tok.invalidGrant),
      invalidClient: Boolean(tok.invalidClient),
      error: tok.error
    };
    if (tok.credentialSource) out.credentialSource = tok.credentialSource;
    return out;
  }

  const info = await fetchYouTubeChannelInfo(tok.accessToken, doFetch);
  const channelTitle = (info && info.channelTitle) || '';
  const channelId = (info && info.channelId) || '';
  const label = channelTitle ? `${channelTitle}${channelId ? ` (${channelId})` : ''}` : 'YouTube OAuth geçerli';
  return {
    ok: true,
    channelId,
    channelTitle,
    credentialSource: tok.creds.source,
    summary: `Bağlandı: ${label} · Refresh token aktif.`
  };
}

function isPlatformDisabled(brandKey, platform, storePath) {
  const target = storePath || process.env.SOCIAL_ACCOUNTS_STORE || DEFAULT_STORE_PATH;
  const key = normalizeBrandKey(brandKey);
  if (!key || !platform) return false;
  const builtinMeta = BUILTIN_BY_KEY.get(key);
  if (builtinMeta && builtinMeta.youtubeOnly && platform !== 'youtube') return true;
  const store = readRawStore(target);
  const ch = store.channels && store.channels[key];
  if (ch && ch.youtubeOnly && platform !== 'youtube') return true;
  if (!ch || !ch[platform] || typeof ch[platform] !== 'object') return false;
  return ch[platform].enabled === false;
}

function getChannelByKey(rawKey, options = {}) {
  const key = normalizeBrandKey(rawKey);
  if (!key) return null;
  const all = listAccounts(options).channels || [];
  return all.find((c) => c.key === key) || null;
}

function ensureChannelFolders(rootDir, options = {}) {
  const root = rootDir
    || process.env.VA_DOWNLOAD_DIR
    || path.join(process.env.USERPROFILE || process.cwd(), 'Videos', 'Viral Atölyesi İndirilenler');
  const all = listAccounts(options).channels || [];
  const created = [];
  all.forEach((ch) => {
    const dir = path.isAbsolute(ch.folder) ? ch.folder : path.join(root, ch.folder);
    const pub = path.join(dir, 'paylasildi');
    try {
      fs.mkdirSync(dir, { recursive: true });
      fs.mkdirSync(pub, { recursive: true });
      created.push({ key: ch.key, dir, publishedDir: pub });
    } catch {}
  });
  return created;
}

module.exports = {
  DEFAULT_STORE_PATH,
  DEFAULT_ENV_PATH,
  BUILTIN_CHANNELS,
  YOUTUBE_OAUTH_SCOPES,
  normalizeBrandKey,
  parseEnvFile,
  writeEnvPatch,
  isPlatformDisabled,
  getChannelByKey,
  ensureChannelFolders,
  listAccounts,
  saveChannel,
  addChannel,
  deleteChannel,
  testFacebookConnection,
  getYouTubeOAuthCredentials,
  saveYouTubeOAuthApp,
  buildYouTubeAuthUrl,
  exchangeYouTubeAuthCode,
  getYouTubeAccessToken,
  testYouTubeConnection
};
