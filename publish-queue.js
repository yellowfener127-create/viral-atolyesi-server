/**
 * Kancalı videoyu kuyruğa alır.
 * Otomatik paylaşım marka klasöründeki sıradaki mp4 içindir:
 * Facebook Sayfa Reels, Instagram Reels ve YouTube Shorts.
 * X kodu durur, zamanlayıcı onu çağırmaz.
 *
 *   const q = require('./publish-queue');
 *   await q.finishHookedPublish({ videoPath, hookText, caption });
 *   q.startScheduler();
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { synthesizeHook, spokenHookText } = require('./elevenlabs-hook');
const { composeHookVideo } = require('./hook-compose');
const profileCover = require('./profile-cover');

const PLATFORMS = ['instagram', 'facebook', 'x'];
const SLOT_HOUR = 21;
const SLOT_MINUTE = 30;
const DEFAULT_GAP_MS = 3 * 60 * 1000;
const GRAPH_VERSION = () => String(process.env.META_GRAPH_VERSION || 'v21.0').trim();

class PublishError extends Error {
  constructor(message, extra) {
    super(message);
    this.name = 'PublishError';
    if (extra) Object.assign(this, extra);
  }
}

function stateFile() {
  return process.env.PUBLISH_STATE_PATH
    || path.join(__dirname, 'output', 'publish', 'queue.json');
}

function logFile() {
  return process.env.PUBLISH_LOG_PATH
    || path.join(__dirname, 'output', 'publish', 'log.jsonl');
}

function emptyState() {
  return { items: [], slotDate: '', missedDate: '', postedDays: {}, hooked: {} };
}

function loadState() {
  try {
    const data = JSON.parse(fs.readFileSync(stateFile(), 'utf8'));
    return Object.assign(emptyState(), data);
  } catch {
    return emptyState();
  }
}

function saveState(state) {
  const file = stateFile();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(state, null, 2));
}

function scrub(text) {
  return String(text || '')
    .replace(/access_token=[^&\s"']+/gi, 'access_token=***')
    .replace(/refresh_token=[^&\s"']+/gi, 'refresh_token=***')
    .replace(/client_secret=[^&\s"']+/gi, 'client_secret=***')
    .replace(/GOCSPX-[A-Za-z0-9\-_]+/g, 'GOCSPX-***')
    .replace(/Bearer\s+[A-Za-z0-9\-._~+/=]+/gi, 'Bearer ***')
    .slice(0, 500);
}

function logEvent(entry) {
  const row = Object.assign({ at: new Date().toISOString() }, entry);
  if (row.message) row.message = scrub(row.message);
  try {
    fs.mkdirSync(path.dirname(logFile()), { recursive: true });
    fs.appendFileSync(logFile(), `${JSON.stringify(row)}\n`);
  } catch {}
  const label = [row.platform, row.event, row.message].filter(Boolean).join(' ');
  if (label) console.log('[publish]', label);
}

function trtParts(date = new Date()) {
  const fmt = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Istanbul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23'
  });
  const bag = {};
  for (const part of fmt.formatToParts(date)) bag[part.type] = part.value;
  let hour = Number(bag.hour);
  if (hour === 24) hour = 0;
  return {
    date: `${bag.year}-${bag.month}-${bag.day}`,
    hour,
    minute: Number(bag.minute)
  };
}

function shouldStartSlot(parts, state) {
  if (!parts || parts.hour !== SLOT_HOUR || parts.minute !== SLOT_MINUTE) return false;
  if (state && state.slotDate === parts.date) return false;
  return true;
}

function gapMs() {
  const raw = Number(process.env.PUBLISH_PLATFORM_GAP_MS);
  if (Number.isFinite(raw) && raw >= 1000) return raw;
  return DEFAULT_GAP_MS;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isRetryable(err) {
  if (!err || err.skip || err.uncertain) return false;
  if (err.status === 429 || (err.status >= 500 && err.status <= 599)) return true;
  if (!err.status && /timeout|network|fetch|ECONN|ENOTFOUND|EAI_AGAIN/i.test(err.message || '')) return true;
  return false;
}

async function attempt(fn, { retryDelays, sleepFn }) {
  const delays = retryDelays || [20000, 40000];
  const wait = sleepFn || sleep;
  let last;
  for (let i = 0; i <= delays.length; i++) {
    try {
      return await fn();
    } catch (err) {
      last = err;
      if (!isRetryable(err) || i === delays.length) throw err;
      logEvent({ event: 'retry', message: scrub(err.message), waitMs: delays[i] });
      await wait(delays[i]);
    }
  }
  throw last;
}

function brandPairReady(prefix, idName, tokenNames, fallbackId, fallbackTokens) {
  const brands = ['EPOCH', 'CHAOS', 'THERAPY'];
  const own = brands.some((key) => {
    const id = String(process.env[`${prefix}_${key}_${idName}`] || '').trim();
    const token = tokenNames.map((name) => String(process.env[`${prefix}_${key}_${name}`] || '').trim()).find(Boolean);
    return Boolean(id && token);
  });
  if (own) return true;
  const id = String(process.env[fallbackId] || '').trim();
  const token = fallbackTokens.map((name) => String(process.env[name] || '').trim()).find(Boolean);
  return Boolean(id && token);
}

function configured(name) {
  if (name === 'instagram') {
    return brandPairReady(
      'INSTAGRAM',
      'ACCOUNT_ID',
      ['ACCESS_TOKEN'],
      'INSTAGRAM_ACCOUNT_ID',
      ['INSTAGRAM_ACCESS_TOKEN', 'META_ACCESS_TOKEN']
    );
  }
  if (name === 'youtube') {
    const client = String(process.env.YOUTUBE_CLIENT_ID || '').trim() && String(process.env.YOUTUBE_CLIENT_SECRET || '').trim();
    const own = ['EPOCH', 'CHAOS', 'THERAPY'].some((key) => String(process.env[`YOUTUBE_${key}_REFRESH_TOKEN`] || '').trim());
    const shared = String(process.env.YOUTUBE_REFRESH_TOKEN || '').trim();
    return Boolean(client && (own || shared));
  }
  if (name === 'facebook') {
    const brands = ['EPOCH', 'CHAOS', 'THERAPY'];
    const own = brands.some((key) => {
      const id = process.env[`FACEBOOK_${key}_PAGE_ID`];
      const token = process.env[`FACEBOOK_${key}_PAGE_TOKEN`] || process.env[`FACEBOOK_${key}_ACCESS_TOKEN`];
      return id && token;
    });
    return own || !!(process.env.FACEBOOK_PAGE_ID && (process.env.FACEBOOK_PAGE_TOKEN || process.env.META_ACCESS_TOKEN));
  }
  if (name === 'x') {
    return !!(
      process.env.X_API_KEY &&
      process.env.X_API_SECRET &&
      process.env.X_ACCESS_TOKEN &&
      process.env.X_ACCESS_SECRET
    );
  }
  return false;
}

async function readResponse(res) {
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch {}
  return { status: res.status, json, text: scrub(text) };
}

function httpError(prefix, res) {
  const errObj = res && res.json && res.json.error;
  const msg = (errObj && (errObj.error_user_msg || errObj.message || errObj)) || res.text || `HTTP ${res.status}`;
  const metaParts = [];
  if (errObj && errObj.code != null) metaParts.push(`code=${errObj.code}`);
  if (errObj && errObj.error_subcode != null) metaParts.push(`subcode=${errObj.error_subcode}`);
  if (errObj && errObj.fbtrace_id) metaParts.push(`trace=${errObj.fbtrace_id}`);
  const detail = metaParts.length ? ` (${metaParts.join(', ')})` : '';
  const err = new PublishError(`${prefix}: ${typeof msg === 'string' ? msg : JSON.stringify(msg)}${detail}`, {
    status: res.status,
    fbCode: errObj && errObj.code,
    fbSubcode: errObj && errObj.error_subcode
  });
  return err;
}

const EMBEDDED_COVER_OFFSET_SEC = 0.1;
const EMBEDDED_COVER_OFFSET_MS = 100;

function resolveCoverPathForItem(item) {
  const explicit = String((item && item.coverPath) || '').trim();
  if (explicit) {
    try {
      if (fs.existsSync(explicit) && fs.statSync(explicit).isFile() && fs.statSync(explicit).size >= 16) {
        return explicit;
      }
    } catch {}
  }
  const videoPath = String((item && item.videoPath) || '').trim();
  if (!videoPath) return '';
  return profileCover.findExistingCoverForVideo(videoPath) || '';
}

async function resolveCoverJpegBufferForItem(item, options = {}) {
  const offsetSec = Number.isFinite(options.coverOffsetSec)
    ? Math.max(0, options.coverOffsetSec)
    : (Number.isFinite(item && item.coverOffsetSec) ? Math.max(0, item.coverOffsetSec) : EMBEDDED_COVER_OFFSET_SEC);
  const videoPath = String((item && item.videoPath) || '').trim();
  const extractFn = typeof options.extractFrameFn === 'function'
    ? options.extractFrameFn
    : profileCover.extractVideoCoverFrameBuffer;

  if (videoPath && options.preferSidecarCover !== true && typeof extractFn === 'function') {
    try {
      const buf = await extractFn(videoPath, { offsetSec, ffmpegPath: options.ffmpegPath || 'ffmpeg' });
      if (Buffer.isBuffer(buf) && buf.length >= 256) {
        return { buffer: buf, source: 'embedded_0.1s', offsetSec };
      }
    } catch {}
  }

  const coverPath = resolveCoverPathForItem(item);
  if (coverPath) {
    try {
      const buf = await fs.promises.readFile(coverPath);
      if (buf && buf.length >= 16) {
        return { buffer: buf, source: 'sidecar_file', coverPath, offsetSec };
      }
    } catch {}
  }
  return null;
}

async function uploadPublicCoverUrl(coverPath, options = {}) {
  const doFetch = options.fetchImpl || fetch;
  const wait = options.sleepFn || sleep;
  const host = String(
    options.publicCoverHost || process.env.COVER_PUBLIC_HOST || 'https://viral-atolyesi-server.onrender.com'
  ).trim().replace(/\/+$/, '');
  if (!host || !coverPath) return '';
  let buf;
  try {
    buf = await fs.promises.readFile(coverPath);
  } catch {
    return '';
  }
  if (!buf || buf.length < 16) return '';
  const attempts = Number.isFinite(options.attempts) ? options.attempts : 2;
  for (let i = 0; i < attempts; i++) {
    if (i > 0) await wait(Number.isFinite(options.retryDelayMs) ? options.retryDelayMs : 2000);
    try {
      const res = await doFetch(`${host}/api/public-cover`, {
        method: 'POST',
        headers: {
          'Content-Type': 'image/jpeg',
          'Content-Length': String(buf.length)
        },
        body: buf,
        signal: AbortSignal.timeout(25000)
      });
      const parsed = await readResponse(res);
      if (res.ok && parsed.json && parsed.json.ok && parsed.json.url) {
        return String(parsed.json.url);
      }
    } catch {}
  }
  return '';
}

async function postInstagram(item, options = {}) {
  const doFetch = options.fetchImpl || fetch;
  const wait = options.sleepFn || sleep;
  const token = String((item && item.token) || process.env.INSTAGRAM_ACCESS_TOKEN || process.env.META_ACCESS_TOKEN || '').trim();
  const igId = String((item && item.accountId) || process.env.INSTAGRAM_ACCOUNT_ID || '').trim();
  if (!igId || !token) {
    throw new PublishError('Instagram hesabı ayarlı değil (INSTAGRAM_ACCOUNT_ID, INSTAGRAM_ACCESS_TOKEN).', { skip: true });
  }
  const version = GRAPH_VERSION();
  const video = await fs.promises.readFile(item.videoPath);

  const thumbOffsetMs = Number.isFinite(options.thumbOffsetMs)
    ? Math.max(0, Math.round(options.thumbOffsetMs))
    : (Number.isFinite(item && item.coverOffsetSec)
      ? Math.max(0, Math.round(item.coverOffsetSec * 1000))
      : EMBEDDED_COVER_OFFSET_MS);

  // Varsayılan: Videonun başına gömülü 0.1s kapağı doğrudan thumb_offset=100 ile seç (harici upload gerekmez).
  let coverUrl = String((item && item.coverUrl) || '').trim();
  if (!coverUrl && options.useExternalCoverUrl === true && options.uploadCover !== false) {
    const coverPath = resolveCoverPathForItem(item);
    if (coverPath) {
      coverUrl = await uploadPublicCoverUrl(coverPath, {
        fetchImpl: doFetch,
        sleepFn: wait,
        publicCoverHost: options.publicCoverHost
      });
      if (!coverUrl) {
        logEvent({
          event: 'cover-warning',
          platform: 'instagram',
          message: `Instagram için genel cover_url yüklenemedi; thumb_offset=${thumbOffsetMs} (0.1s) kullanılacak.`
        });
      }
    }
  }

  const basePayload = {
    media_type: 'REELS',
    upload_type: 'resumable',
    caption: String(item.caption || '').slice(0, 2200),
    share_to_feed: true
  };
  const openContainer = async (useCoverUrl) => {
    const body = Object.assign({}, basePayload);
    if (useCoverUrl) body.cover_url = useCoverUrl;
    else body.thumb_offset = thumbOffsetMs;
    const res = await doFetch(`https://graph.facebook.com/${version}/${encodeURIComponent(igId)}/media`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(30000)
    });
    return { res, parsed: await readResponse(res) };
  };

  let usedCoverUrl = '';
  let { res: open, parsed: opened } = await openContainer(coverUrl);
  if (coverUrl && (!open.ok || !opened.json || !opened.json.id || !opened.json.uri)) {
    logEvent({
      event: 'cover-warning',
      platform: 'instagram',
      message: `Instagram cover_url kabul etmedi (${opened.text || open.status}); thumb_offset=${thumbOffsetMs} (0.1s) ile devam ediliyor.`
    });
    ({ res: open, parsed: opened } = await openContainer(''));
  } else if (coverUrl) {
    usedCoverUrl = coverUrl;
  }
  if (!open.ok || !opened.json || !opened.json.id || !opened.json.uri) throw httpError('Instagram yükleme açılmadı', opened);

  const upload = await doFetch(opened.json.uri, {
    method: 'POST',
    headers: {
      Authorization: `OAuth ${token}`,
      offset: '0',
      file_size: String(video.length),
      'Content-Type': 'application/octet-stream'
    },
    body: video,
    signal: AbortSignal.timeout(180000)
  });
  const uploaded = await readResponse(upload);
  if (!upload.ok) throw httpError('Instagram video yüklenemedi', uploaded);

  const containerId = opened.json.id;
  let finished = false;
  const maxPolls = Number.isFinite(options.pollAttempts) ? options.pollAttempts : 40;
  const pollMs = Number.isFinite(options.pollIntervalMs) ? options.pollIntervalMs : 3000;
  for (let i = 0; i < maxPolls; i++) {
    await wait(pollMs);
    const statusRes = await doFetch(
      `https://graph.facebook.com/${version}/${encodeURIComponent(containerId)}?fields=status_code,status`,
      { headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(30000) }
    );
    const status = await readResponse(statusRes);
    const code = status.json && status.json.status_code;
    if (code === 'FINISHED') { finished = true; break; }
    if (code === 'ERROR' || code === 'EXPIRED') throw httpError('Instagram kanca videosunu işlemedi', status);
  }
  if (!finished) throw new PublishError('Instagram video işleme süresi doldu.', { status: 504 });

  const published = await doFetch(`https://graph.facebook.com/${version}/${encodeURIComponent(igId)}/media_publish`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ creation_id: containerId }),
    signal: AbortSignal.timeout(30000)
  });
  const result = await readResponse(published);
  if (!published.ok || !result.json || !result.json.id) {
    throw new PublishError(`Instagram yayınlanamadı: ${result.text || published.status}`, { status: published.status, uncertain: published.status === 0 });
  }
  const coverSource = usedCoverUrl ? 'cover_url' : 'embedded_0.1s';
  logEvent({
    event: 'cover-applied',
    platform: 'instagram',
    message: usedCoverUrl
      ? `Özel cover_url eklendi (${result.json.id}).`
      : `0.1s gömülü kapak seçildi (thumb_offset=${thumbOffsetMs}ms, ${result.json.id}).`
  });
  return {
    id: result.json.id,
    coverApplied: true,
    coverSource,
    thumbOffsetMs: usedCoverUrl ? undefined : thumbOffsetMs,
    coverUrl: usedCoverUrl || undefined
  };
}

function facebookCopy(caption) {
  let text = String(caption || '').replace(/\r?\n+/g, ' ').replace(/\s+/g, ' ').trim();
  // Ham tarih-slug dosya adını okunaklı açıklamaya çevir (örn. 20261201_epoch_bruno-vanished-...)
  const slugMatch = text.match(/^\d{8}_(?:epoch|chaos|therapy|terapi|kaos|umut)_([a-z0-9-]+)$/i);
  if (slugMatch) {
    const readable = slugMatch[1].replace(/-+/g, ' ').trim();
    text = readable ? (readable.charAt(0).toUpperCase() + readable.slice(1)) : text;
  }
  // Windows dosya adı kırpılmasından kalan kopuk "Source:" veya tek harf kuyruklarını temizle
  text = text
    .replace(/\s+So(?:ur(?:ce)?)?$/i, '')
    .replace(/([A-Za-z0-9])_(?=\s|$)/g, (m, ch, offset, full) => {
      const before = full.slice(0, offset);
      return /\b(what|why|how|who|where|when|was|were|did|do|does|can|could|would|should|is|are)\b[^.!?]*$/i.test(before)
        ? `${ch}?`
        : ch;
    })
    .replace(/\s+/g, ' ')
    .trim();
  const description = text.slice(0, 5000);
  const withoutTags = description.replace(/(?:^|\s)#[A-Za-z0-9_]+/g, ' ').replace(/\s+/g, ' ').trim();
  const firstSentence = (withoutTags.split(/(?<=[.!?])\s+/)[0] || withoutTags || description).trim();
  const title = firstSentence.slice(0, 100);
  return { title, description };
}

async function pollFacebookReelStatus({ videoId, token, version, fetchImpl, sleepFn, maxAttempts = 12, intervalMs = 3000 }) {
  const doFetch = fetchImpl || fetch;
  const wait = sleepFn || sleep;
  let last = null;
  for (let i = 0; i < maxAttempts; i++) {
    if (i > 0) await wait(intervalMs);
    const res = await doFetch(
      `https://graph.facebook.com/${version}/${encodeURIComponent(videoId)}?fields=status,published,privacy,permalink_url,post_id`,
      { headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(30000) }
    );
    const parsed = await readResponse(res);
    if (!res.ok || !parsed.json) continue;
    last = parsed.json;
    const st = last.status || {};
    const procErr = st.processing_phase && st.processing_phase.error;
    const pubErr = st.publishing_phase && st.publishing_phase.error;
    if (procErr) {
      throw new PublishError(`Facebook video işleme hatası: ${procErr.message || JSON.stringify(procErr)}`, { status: 422 });
    }
    if (pubErr) {
      throw new PublishError(`Facebook Reels yayınlama hatası: ${pubErr.message || JSON.stringify(pubErr)}`, { status: 422 });
    }
    const pubStatus = st.publishing_phase && st.publishing_phase.status;
    const videoStatus = String(st.video_status || '').toLowerCase();
    if (videoStatus === 'error') {
      throw new PublishError(`Facebook video durumu error döndü: ${scrub(JSON.stringify(st))}`, { status: 422 });
    }
    if (pubStatus === 'complete' || videoStatus === 'ready') {
      return last;
    }
  }
  return last;
}

async function checkFacebookPublicReel(videoId, fetchImpl) {
  const doFetch = fetchImpl || fetch;
  try {
    const res = await doFetch(`https://www.facebook.com/reel/${encodeURIComponent(videoId)}/`, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' },
      redirect: 'follow',
      signal: AbortSignal.timeout(15000)
    });
    const html = await res.text();
    const hasOgTitle = /property="og:title"\s+content="[^"]+"/i.test(html);
    return { checked: true, httpStatus: res.status, publicVisible: hasOgTitle };
  } catch (err) {
    return { checked: false, publicVisible: null, error: scrub(err && err.message ? err.message : String(err)) };
  }
}

async function applyFacebookReelThumbnail({ videoId, coverPath, coverBuffer, token, version, fetchImpl }) {
  const doFetch = fetchImpl || fetch;
  if (!videoId || (!coverBuffer && !coverPath) || !token) return { ok: false, error: 'Eksik kapak veya video bilgisi.' };
  const coverBuf = Buffer.isBuffer(coverBuffer) ? coverBuffer : await fs.promises.readFile(coverPath);
  if (!coverBuf || coverBuf.length < 16) return { ok: false, error: 'Kapak dosyası boş.' };
  const form = new FormData();
  form.append('is_preferred', 'true');
  form.append('source', new Blob([coverBuf], { type: 'image/jpeg' }), 'cover.jpg');
  const res = await doFetch(`https://graph.facebook.com/${version}/${encodeURIComponent(videoId)}/thumbnails`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: form,
    signal: AbortSignal.timeout(45000)
  });
  const parsed = await readResponse(res);
  if (!res.ok || (parsed.json && parsed.json.success === false)) {
    const errObj = parsed.json && parsed.json.error;
    const msg = (errObj && (errObj.error_user_msg || errObj.message)) || parsed.text || `HTTP ${res.status}`;
    return { ok: false, error: scrub(msg) };
  }
  return { ok: true, id: (parsed.json && parsed.json.id) || '' };
}

async function postFacebook(item, options = {}) {
  const doFetch = options.fetchImpl || fetch;
  const wait = options.sleepFn || sleep;
  const token = String((item && item.token) || process.env.FACEBOOK_PAGE_TOKEN || process.env.META_ACCESS_TOKEN || '').trim();
  const pageId = String((item && item.pageId) || process.env.FACEBOOK_PAGE_ID || '').trim();
  if (!pageId || !token) {
    throw new PublishError('Facebook sayfası ayarlı değil (FACEBOOK_PAGE_ID, FACEBOOK_PAGE_TOKEN).', { skip: true });
  }
  const version = GRAPH_VERSION();
  const copy = facebookCopy(item && item.caption);
  const video = await fs.promises.readFile(item.videoPath);
  const start = await doFetch(`https://graph.facebook.com/${version}/${encodeURIComponent(pageId)}/video_reels`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ upload_phase: 'start' }),
    signal: AbortSignal.timeout(30000)
  });
  const started = await readResponse(start);
  if (!start.ok || !started.json || !started.json.video_id || !started.json.upload_url) {
    throw httpError('Facebook yükleme açılmadı', started);
  }
  const videoId = String(started.json.video_id);
  const upload = await doFetch(started.json.upload_url, {
    method: 'POST',
    headers: {
      Authorization: `OAuth ${token}`,
      offset: '0',
      file_size: String(video.length),
      'Content-Length': String(video.length),
      'Content-Type': 'application/octet-stream'
    },
    body: video,
    signal: AbortSignal.timeout(180000)
  });
  const uploaded = await readResponse(upload);
  if (!upload.ok || (uploaded.json && uploaded.json.success === false)) {
    throw httpError('Facebook video yüklenemedi', uploaded);
  }
  const finishPayload = {
    upload_phase: 'finish',
    video_id: videoId,
    video_state: 'PUBLISHED',
    description: copy.description
  };
  if (copy.title) finishPayload.title = copy.title;
  const finish = await doFetch(`https://graph.facebook.com/${version}/${encodeURIComponent(pageId)}/video_reels`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(finishPayload),
    signal: AbortSignal.timeout(30000)
  });
  const finished = await readResponse(finish);
  if (!finish.ok || (finished.json && finished.json.success === false)) {
    throw new PublishError(
      `Facebook yayınlanamadı: ${(finished.json && finished.json.error && finished.json.error.message) || finished.text || finish.status}`,
      { status: finish.status, uncertain: true }
    );
  }

  const warnings = [];
  let node = null;
  if (options.pollStatus !== false) {
    try {
      node = await pollFacebookReelStatus({
        videoId,
        token,
        version,
        fetchImpl: doFetch,
        sleepFn: wait,
        maxAttempts: Number.isFinite(options.pollAttempts) ? options.pollAttempts : 12,
        intervalMs: Number.isFinite(options.pollIntervalMs) ? options.pollIntervalMs : 3000
      });
    } catch (err) {
      if (err instanceof PublishError) throw err;
      warnings.push(`Durum sorgusu atlandı: ${scrub(err && err.message ? err.message : String(err))}`);
    }
  }
  if (node) {
    if (node.published === false) {
      warnings.push('Video Meta tarafında published=false (yayınlanmamış) görünüyor.');
    }
    const privacyVal = node.privacy && node.privacy.value;
    if (privacyVal && privacyVal !== 'EVERYONE') {
      warnings.push(`Görünürlük EVERYONE değil (${privacyVal}).`);
    }
    const copyright = node.status && node.status.copyright_check_status;
    if (copyright && copyright.matches_found) {
      warnings.push('Meta telif kontrolünde eşleşme bulundu (erişim kısıtlanabilir).');
    }
  }
  let coverApplied = false;
  let coverSource = '';
  if (options.uploadCover !== false) {
    try {
      const coverAsset = await resolveCoverJpegBufferForItem(item, options);
      if (coverAsset && coverAsset.buffer) {
        const thumbRes = await applyFacebookReelThumbnail({
          videoId,
          coverBuffer: coverAsset.buffer,
          token,
          version,
          fetchImpl: doFetch
        });
        if (thumbRes.ok) {
          coverApplied = true;
          coverSource = coverAsset.source || 'embedded_0.1s';
          logEvent({ event: 'cover-applied', platform: 'facebook', videoId, message: `0.1s kapak eklendi (${coverSource}, ${videoId}).` });
        } else {
          warnings.push(`Facebook kapak yüklenemedi: ${thumbRes.error}`);
        }
      }
    } catch (err) {
      warnings.push(`Facebook kapak atlandı: ${scrub(err && err.message ? err.message : String(err))}`);
    }
  }

  let publicCheck = null;
  if (options.checkPublic !== false) {
    publicCheck = await checkFacebookPublicReel(videoId, doFetch);
    if (publicCheck && publicCheck.checked && publicCheck.publicVisible === false) {
      warnings.push('DİKKAT: Video oturumsuz/herkese açık görünmüyor (og:title yok). Meta Developer uygulamanız Geliştirme Modunda (Development Mode) veya pages_manage_posts izni Standart Erişimde olabilir; bu durum otomatik paylaşımlarda erişimi 0-5 görüntülenmeye düşürür. Meta for Developers panelinden uygulamayı Live (Canlı) moda alın.');
    }
  }
  if (warnings.length) {
    logEvent({
      event: 'warning',
      platform: 'facebook',
      videoId,
      message: warnings.join(' | ')
    });
  } else {
    logEvent({
      event: 'verified',
      platform: 'facebook',
      videoId,
      message: `Reels hazır ve herkese açık doğrulandı (${(node && node.permalink_url) || `/reel/${videoId}/`}).`
    });
  }
  return {
    id: videoId,
    postId: (finished.json && finished.json.post_id) || (node && node.post_id) || '',
    permalink: (node && node.permalink_url) || `/reel/${videoId}/`,
    published: node ? node.published : undefined,
    privacy: node && node.privacy ? node.privacy.value : '',
    publicVisible: publicCheck ? publicCheck.publicVisible : null,
    coverApplied,
    coverSource: coverSource || undefined,
    coverOffsetSec: EMBEDDED_COVER_OFFSET_SEC,
    warnings
  };
}

async function diagnoseFacebookAccounts(options = {}) {
  const doFetch = options.fetchImpl || fetch;
  const version = GRAPH_VERSION();
  const fb = require('./facebook-reels');
  const built = fb.pages(options.downloadDir);
  const report = [];
  for (const page of built.pages) {
    if (!page.ready) {
      report.push({ folder: page.folder, ready: false, via: page.via, issues: ['Page ID veya token eksik.'] });
      continue;
    }
    const row = { folder: page.folder, pageId: page.pageId, ready: true, via: page.via, issues: [] };
    try {
      const pRes = await doFetch(`https://graph.facebook.com/${version}/${encodeURIComponent(page.pageId)}?fields=id,name,is_published`, {
        headers: { Authorization: `Bearer ${page.token}` },
        signal: AbortSignal.timeout(15000)
      });
      const p = await readResponse(pRes);
      if (pRes.ok && p.json) {
        row.pageName = p.json.name || '';
        row.pagePublished = p.json.is_published;
        if (p.json.is_published === false) row.issues.push('Facebook sayfası yayında değil (is_published=false).');
      } else {
        row.issues.push(httpError('Sayfa okunamadı', p).message);
      }

      const dRes = await doFetch(`https://graph.facebook.com/${version}/debug_token?input_token=${encodeURIComponent(page.token)}&access_token=${encodeURIComponent(page.token)}`, {
        signal: AbortSignal.timeout(15000)
      });
      const d = await readResponse(dRes);
      if (dRes.ok && d.json && d.json.data) {
        const info = d.json.data;
        row.appId = info.app_id || '';
        row.appName = info.application || '';
        row.tokenType = info.type || '';
        row.tokenValid = Boolean(info.is_valid);
        row.scopes = Array.isArray(info.scopes) ? info.scopes : [];
        if (!info.is_valid) row.issues.push('Token geçersiz veya süresi dolmuş.');
        if (!row.scopes.includes('pages_manage_posts')) row.issues.push('pages_manage_posts izni eksik.');
        if (!row.scopes.includes('pages_read_engagement')) row.issues.push('pages_read_engagement izni eksik.');
      }

      const rRes = await doFetch(`https://graph.facebook.com/${version}/${encodeURIComponent(page.pageId)}/video_reels?fields=id,created_time,published,privacy,views,status&limit=1`, {
        headers: { Authorization: `Bearer ${page.token}` },
        signal: AbortSignal.timeout(15000)
      });
      const r = await readResponse(rRes);
      const latest = rRes.ok && r.json && Array.isArray(r.json.data) ? r.json.data[0] : null;
      if (latest && latest.id) {
        const pub = await checkFacebookPublicReel(latest.id, doFetch);
        row.latestReel = {
          id: latest.id,
          created: latest.created_time,
          views: latest.views,
          published: latest.published,
          privacy: latest.privacy && latest.privacy.value,
          publicVisible: pub.publicVisible
        };
        if (pub.checked && pub.publicVisible === false) {
          row.issues.push(`Son API Reels (${latest.id}) herkese açık görünmüyor. Meta uygulaması (${row.appName || row.appId || 'App'}) Geliştirme Modunda (Development Mode) olabilir; Live moda geçirin.`);
        }
      }
    } catch (err) {
      row.issues.push(scrub(err && err.message ? err.message : String(err)));
    }
    report.push(row);
  }
  return { ok: true, graphVersion: version, pages: report };
}

function youtubePrivacy() {
  const raw = String(process.env.YOUTUBE_PRIVACY_STATUS || 'public').trim().toLowerCase();
  if (raw === 'public' || raw === 'unlisted' || raw === 'private') return raw;
  return 'public';
}

function youtubeCopy(caption) {
  const text = String(caption || '').replace(/\s+/g, ' ').trim();
  const title = text.slice(0, 100) || 'Short';
  let description = text.slice(0, 4800);
  if (!/#shorts\b/i.test(description)) description = `${description} #Shorts`.trim();
  return { title, description, privacyStatus: youtubePrivacy() };
}

function stripSecretQuotes(raw) {
  let s = String(raw || '').replace(/[\r\n]/g, '').trim();
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    s = s.slice(1, -1).trim();
  }
  return s;
}

async function youtubeAccessToken(item) {
  const clientId = stripSecretQuotes((item && item.clientId) || process.env.YOUTUBE_CLIENT_ID || '');
  const clientSecret = stripSecretQuotes((item && item.clientSecret) || process.env.YOUTUBE_CLIENT_SECRET || '');
  const refreshToken = stripSecretQuotes((item && item.refreshToken) || process.env.YOUTUBE_REFRESH_TOKEN || '');
  if (!refreshToken) {
    throw new PublishError('YouTube refresh token boş. Bu marka atlandı.', { skip: true });
  }
  if (!clientId || !clientSecret) {
    throw new PublishError('YouTube uygulama bilgisi boş (YOUTUBE_CLIENT_ID, YOUTUBE_CLIENT_SECRET).', { skip: true });
  }
  const { OAuth2Client } = require('google-auth-library');
  const client = new OAuth2Client(clientId, clientSecret);
  client.setCredentials({ refresh_token: refreshToken });
  let access;
  try {
    access = await client.getAccessToken();
  } catch (err) {
    const data = err && err.response && err.response.data;
    const detail = (data && typeof data === 'object' && (data.error || data.error_description))
      ? [data.error, data.error_description].filter(Boolean).join(': ')
      : (err && err.message ? err.message : String(err));
    throw new PublishError(`YouTube erişim anahtarı alınamadı: ${scrub(detail)}`);
  }
  const token = typeof access === 'string' ? access : (access && access.token);
  if (!token) throw new PublishError('YouTube erişim anahtarı alınamadı.');
  return token;
}

async function waitForYouTubeProcessing({ videoId, token, fetchImpl, sleepFn, maxAttempts = 15, intervalMs = 4000 }) {
  const doFetch = fetchImpl || fetch;
  const wait = sleepFn || sleep;
  let lastStatus = '';
  for (let i = 0; i < maxAttempts; i++) {
    if (i > 0) await wait(intervalMs);
    try {
      const res = await doFetch(
        `https://www.googleapis.com/youtube/v3/videos?part=processingDetails&id=${encodeURIComponent(videoId)}`,
        {
          headers: { Authorization: `Bearer ${token}` },
          signal: AbortSignal.timeout(20000)
        }
      );
      const parsed = await readResponse(res);
      if (!res.ok || !parsed.json || !Array.isArray(parsed.json.items) || !parsed.json.items.length) continue;
      const details = parsed.json.items[0] && parsed.json.items[0].processingDetails;
      lastStatus = String((details && details.processingStatus) || '').toLowerCase();
      if (lastStatus === 'succeeded') return { ready: true, status: lastStatus };
      if (lastStatus === 'failed' || lastStatus === 'rejected') return { ready: false, status: lastStatus };
    } catch {}
  }
  return { ready: false, status: lastStatus || 'timeout' };
}

async function applyYouTubeThumbnail({ videoId, coverPath, coverBuffer, token, fetchImpl }) {
  const doFetch = fetchImpl || fetch;
  if (!videoId || (!coverBuffer && !coverPath) || !token) return { ok: false, error: 'Eksik kapak veya video bilgisi.' };
  const coverBuf = Buffer.isBuffer(coverBuffer) ? coverBuffer : await fs.promises.readFile(coverPath);
  if (!coverBuf || coverBuf.length < 16) return { ok: false, error: 'Kapak dosyası boş.' };
  const res = await doFetch(
    `https://www.googleapis.com/upload/youtube/v3/thumbnails/set?videoId=${encodeURIComponent(videoId)}&uploadType=media`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'image/jpeg',
        'Content-Length': String(coverBuf.length)
      },
      body: coverBuf,
      signal: AbortSignal.timeout(45000)
    }
  );
  const parsed = await readResponse(res);
  if (!res.ok) {
    const errObj = parsed.json && parsed.json.error;
    const msg = (errObj && errObj.message) || parsed.text || `HTTP ${res.status}`;
    return { ok: false, status: res.status, error: scrub(msg) };
  }
  return { ok: true };
}

async function postYouTube(item, options = {}) {
  const doFetch = options.fetchImpl || fetch;
  const wait = options.sleepFn || sleep;
  const copy = youtubeCopy(item && item.caption);
  const token = options.accessToken || await youtubeAccessToken(item);
  const video = await fs.promises.readFile(item.videoPath);
  const start = await doFetch('https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json; charset=UTF-8',
      'X-Upload-Content-Type': 'video/mp4',
      'X-Upload-Content-Length': String(video.length)
    },
    body: JSON.stringify({
      snippet: { title: copy.title, description: copy.description, categoryId: '22' },
      status: { privacyStatus: copy.privacyStatus, selfDeclaredMadeForKids: false }
    }),
    signal: AbortSignal.timeout(30000)
  });
  const started = await readResponse(start);
  if (!start.ok) throw httpError('YouTube yükleme açılmadı', started);
  const location = start.headers.get('location');
  if (!location) throw new PublishError('YouTube yükleme adresi dönmedi.');
  const upload = await doFetch(location, {
    method: 'PUT',
    headers: {
      'Content-Type': 'video/mp4',
      'Content-Length': String(video.length)
    },
    body: video,
    signal: AbortSignal.timeout(180000)
  });
  const uploaded = await readResponse(upload);
  if (!upload.ok || !uploaded.json || !uploaded.json.id) throw httpError('YouTube video yüklenemedi', uploaded);
  const videoId = String(uploaded.json.id);

  let coverApplied = false;
  let coverSource = '';
  let coverWarning = '';
  if (options.uploadCover !== false) {
    try {
      const coverAsset = await resolveCoverJpegBufferForItem(item, options);
      if (coverAsset && coverAsset.buffer) {
        if (options.waitProcessing !== false) {
          await waitForYouTubeProcessing({
            videoId,
            token,
            fetchImpl: doFetch,
            sleepFn: wait,
            maxAttempts: Number.isFinite(options.thumbWaitAttempts) ? options.thumbWaitAttempts : 15,
            intervalMs: Number.isFinite(options.thumbWaitMs) ? options.thumbWaitMs : 4000
          });
        }
        const thumbRes = await applyYouTubeThumbnail({
          videoId,
          coverBuffer: coverAsset.buffer,
          token,
          fetchImpl: doFetch
        });
        if (thumbRes.ok) {
          coverApplied = true;
          coverSource = coverAsset.source || 'embedded_0.1s';
          logEvent({ event: 'cover-applied', platform: 'youtube', message: `0.1s kapak eklendi (${coverSource}, ${videoId}).` });
        } else {
          coverWarning = `YouTube kapak yüklenemedi: ${thumbRes.error}`;
          logEvent({ event: 'cover-warning', platform: 'youtube', message: coverWarning });
        }
      }
    } catch (err) {
      coverWarning = `YouTube kapak atlandı: ${scrub(err && err.message ? err.message : String(err))}`;
      logEvent({ event: 'cover-warning', platform: 'youtube', message: coverWarning });
    }
  }
  return {
    id: videoId,
    coverApplied,
    coverSource: coverSource || undefined,
    coverOffsetSec: EMBEDDED_COVER_OFFSET_SEC,
    coverWarning: coverWarning || undefined
  };
}

function rfc3986(value) {
  return encodeURIComponent(String(value))
    .replace(/[!'()*]/g, (ch) => `%${ch.charCodeAt(0).toString(16).toUpperCase()}`);
}

function oauthHeader({ method, url, params, consumerKey, consumerSecret, token, tokenSecret }) {
  const oauth = {
    oauth_consumer_key: consumerKey,
    oauth_nonce: crypto.randomBytes(16).toString('hex'),
    oauth_signature_method: 'HMAC-SHA1',
    oauth_timestamp: String(Math.floor(Date.now() / 1000)),
    oauth_token: token,
    oauth_version: '1.0'
  };
  const all = Object.assign({}, params || {}, oauth);
  const paramStr = Object.keys(all).sort().map((key) => `${rfc3986(key)}=${rfc3986(all[key])}`).join('&');
  const base = `${method.toUpperCase()}&${rfc3986(url)}&${rfc3986(paramStr)}`;
  const key = `${rfc3986(consumerSecret)}&${rfc3986(tokenSecret)}`;
  oauth.oauth_signature = crypto.createHmac('sha1', key).update(base).digest('base64');
  return `OAuth ${Object.keys(oauth).sort().map((k) => `${rfc3986(k)}="${rfc3986(oauth[k])}"`).join(', ')}`;
}

function xKeys() {
  return {
    consumerKey: process.env.X_API_KEY,
    consumerSecret: process.env.X_API_SECRET,
    token: process.env.X_ACCESS_TOKEN,
    tokenSecret: process.env.X_ACCESS_SECRET
  };
}

async function xForm(url, params) {
  const keys = xKeys();
  const body = new URLSearchParams(params);
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: oauthHeader({ method: 'POST', url, params, ...keys }),
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body,
    signal: AbortSignal.timeout(30000)
  });
  const parsed = await readResponse(res);
  if (!res.ok) throw httpError('X', parsed);
  return parsed.json || {};
}

async function postX(item) {
  if (!configured('x')) {
    throw new PublishError('X hesabı ayarlı değil (X_API_KEY, X_API_SECRET, X_ACCESS_TOKEN, X_ACCESS_SECRET).', { skip: true });
  }
  const uploadUrl = 'https://upload.twitter.com/1.1/media/upload.json';
  const video = await fs.promises.readFile(item.videoPath);
  const init = await xForm(uploadUrl, {
    command: 'INIT',
    media_type: 'video/mp4',
    total_bytes: String(video.length),
    media_category: 'tweet_video'
  });
  const mediaId = String(init.media_id_string || init.media_id || '');
  if (!mediaId) throw new PublishError('X video kimliği dönmedi.');
  const chunkSize = 4 * 1024 * 1024;
  const keys = xKeys();
  for (let index = 0, offset = 0; offset < video.length; index++, offset += chunkSize) {
    const chunk = video.subarray(offset, offset + chunkSize);
    const form = new FormData();
    form.append('command', 'APPEND');
    form.append('media_id', mediaId);
    form.append('segment_index', String(index));
    form.append('media', new Blob([chunk], { type: 'application/octet-stream' }), 'chunk.mp4');
    const res = await fetch(uploadUrl, {
      method: 'POST',
      headers: { Authorization: oauthHeader({ method: 'POST', url: uploadUrl, params: {}, ...keys }) },
      body: form,
      signal: AbortSignal.timeout(180000)
    });
    const parsed = await readResponse(res);
    if (!res.ok) throw httpError('X parça yüklenemedi', parsed);
  }
  await xForm(uploadUrl, { command: 'FINALIZE', media_id: mediaId });
  for (let i = 0; i < 20; i++) {
    const statusUrl = uploadUrl;
    const params = { command: 'STATUS', media_id: mediaId };
    const query = `?command=STATUS&media_id=${encodeURIComponent(mediaId)}`;
    const res = await fetch(statusUrl + query, {
      headers: { Authorization: oauthHeader({ method: 'GET', url: statusUrl, params, ...keys }) },
      signal: AbortSignal.timeout(30000)
    });
    const parsed = await readResponse(res);
    if (!res.ok) throw httpError('X işleme bakılamadı', parsed);
    const info = parsed.json && parsed.json.processing_info;
    if (!info || info.state === 'succeeded') break;
    if (info.state === 'failed') {
      throw new PublishError(`X videoyu işlemedi: ${scrub(JSON.stringify(info.error || info))}`);
    }
    await sleep(Math.min(15000, Math.max(1000, Number(info.check_after_secs || 2) * 1000)));
  }
  const chars = Array.from(String(item.caption || ''));
  const text = chars.slice(0, 250).join('').trim();
  const tweetUrl = 'https://api.twitter.com/2/tweets';
  const tweetRes = await fetch(tweetUrl, {
    method: 'POST',
    headers: {
      Authorization: oauthHeader({ method: 'POST', url: tweetUrl, params: {}, ...keys }),
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ text, media: { media_ids: [mediaId] } }),
    signal: AbortSignal.timeout(30000)
  });
  const tweet = await readResponse(tweetRes);
  if (!tweetRes.ok || !tweet.json || !tweet.json.data || !tweet.json.data.id) {
    throw new PublishError(`X gönderilemedi: ${tweet.text || tweetRes.status}`, { status: tweetRes.status, uncertain: true });
  }
  return { id: tweet.json.data.id };
}

const ADAPTERS = {
  instagram: postInstagram,
  facebook: postFacebook,
  x: postX
};

function nextItem(state) {
  return (state.items || []).find((item) => item && (item.status === 'queued' || item.status === 'partial'));
}

function rollup(item) {
  const statuses = PLATFORMS.filter((name) => name !== 'x').map((name) => item.platforms[name] && item.platforms[name].status);
  if (statuses.every((status) => status === 'posted')) item.status = 'posted';
  else if (statuses.some((status) => status === 'posted')) item.status = 'partial';
  else item.status = 'queued';
}

async function runPublishSlot(options = {}) {
  const state = options.state || loadState();
  const today = (options.today || trtParts().date);
  const item = nextItem(state);
  if (!item) return { ok: true, empty: true };
  if (!fs.existsSync(item.videoPath)) {
    item.status = 'failed';
    item.error = 'Video dosyası yerinde değil.';
    saveState(state);
    logEvent({ event: 'missing-file', itemId: item.id, message: item.error });
    return { ok: false, error: item.error };
  }
  const adapters = options.adapters || ADAPTERS;
  const wait = options.sleepFn || sleep;
  const pause = Number.isFinite(options.gapMs) ? options.gapMs : gapMs();
  let needGap = false;
  state.postedDays = state.postedDays || {};
  for (const name of PLATFORMS) {
    const entry = item.platforms[name] || { status: 'pending' };
    item.platforms[name] = entry;
    if (name === 'x') {
      entry.status = 'skipped';
      continue;
    }
    if (name !== 'facebook') {
      logEvent({ event: 'skipped', platform: name, itemId: item.id, message: 'Eski kanca kuyruğu bu platformu çağırmaz. Klasör yayını ayrı çalışır.' });
      continue;
    }
    if (entry.status === 'posted') continue;
    if (state.postedDays[name] === today) {
      logEvent({ event: 'day-limit', platform: name, itemId: item.id, message: 'Bu hesap bugün zaten paylaştı.' });
      continue;
    }
    if (needGap && pause > 0) await wait(pause);
    try {
      const result = await attempt(() => adapters[name](item), {
        retryDelays: options.retryDelays,
        sleepFn: wait
      });
      entry.status = 'posted';
      entry.id = result && result.id ? result.id : '';
      entry.postedAt = new Date().toISOString();
      entry.lastError = '';
      state.postedDays[name] = today;
      needGap = true;
      logEvent({ event: 'posted', platform: name, itemId: item.id, message: entry.id || 'ok' });
    } catch (err) {
      if (err && err.skip) {
        entry.status = 'pending';
        entry.lastError = err.message;
        logEvent({ event: 'skipped', platform: name, itemId: item.id, message: err.message });
      } else {
        entry.status = 'failed';
        entry.lastError = scrub(err && err.message ? err.message : String(err));
        needGap = true;
        logEvent({ event: 'failed', platform: name, itemId: item.id, message: entry.lastError });
      }
    }
    rollup(item);
    saveState(state);
  }
  rollup(item);
  saveState(state);
  return { ok: item.status === 'posted', itemId: item.id, status: item.status };
}

function enqueue(item) {
  const state = loadState();
  const videoPath = path.resolve(item.videoPath);
  const existing = (state.items || []).find((row) => row.videoPath === videoPath && row.status !== 'posted');
  if (existing) return existing;
  const row = {
    id: crypto.randomBytes(6).toString('hex'),
    videoPath,
    caption: String(item.caption || '').replace(/\s+/g, ' ').trim(),
    hookText: String(item.hookText || '').replace(/\s+/g, ' ').trim(),
    createdAt: new Date().toISOString(),
    status: 'queued',
    platforms: {
      instagram: { status: 'pending' },
      facebook: { status: 'pending' },
      x: { status: 'pending' }
    }
  };
  state.items.push(row);
  saveState(state);
  logEvent({ event: 'queued', itemId: row.id, message: path.basename(videoPath) });
  return row;
}

async function replaceWithHooked(videoPath, tmpOut) {
  const backup = `${videoPath}.bak`;
  await fs.promises.rename(videoPath, backup);
  try {
    await fs.promises.rename(tmpOut, videoPath);
  } catch (err) {
    await fs.promises.rename(backup, videoPath).catch(() => {});
    throw err;
  }
  await fs.promises.unlink(backup).catch(() => {});
}

/**
 * Crush çıktısının üstüne kanca sesini koyar ve 21:30 kuyruğuna yazar.
 * ElevenLabs anahtarı yoksa crush dosyasına dokunmaz.
 */
async function finishHookedPublish({ videoPath, hookText, caption }) {
  if (String(process.env.PUBLISH_QUEUE || '1') === '0') {
    return { ok: false, skipped: true, reason: 'Yayın kuyruğu kapalı.' };
  }
  const spoken = spokenHookText(hookText);
  if (!spoken) return { ok: false, skipped: true, reason: 'Kanca metni yok.' };
  const abs = path.resolve(videoPath);
  if (!fs.existsSync(abs)) throw new PublishError('Kuyruğa alınacak video yok.');
  const prior = loadState();
  prior.hooked = prior.hooked || {};
  if (prior.hooked[abs]) {
    const row = enqueue({ videoPath: abs, hookText: spoken, caption });
    return { ok: true, alreadyHooked: true, queued: row.id, videoPath: abs };
  }
  if (!String(process.env.ELEVENLABS_API_KEY || process.env.XI_API_KEY || '').trim()) {
    return { ok: false, skipped: true, reason: 'ELEVENLABS_API_KEY yok. Video kuyruğa alınmadı.' };
  }
  const tmpOut = `${abs}.hook-mix.mp4`;
  try {
    const hookMp3Path = await synthesizeHook({ text: spoken });
    await composeHookVideo({
      videoPath: abs,
      hookMp3Path,
      outputPath: tmpOut,
      hookText: spoken,
      captionText: caption
    });
    await replaceWithHooked(abs, tmpOut);
  } catch (err) {
    await fs.promises.unlink(tmpOut).catch(() => {});
    throw err;
  }
  const fresh = loadState();
  fresh.hooked = fresh.hooked || {};
  fresh.hooked[abs] = new Date().toISOString();
  saveState(fresh);
  const row = enqueue({ videoPath: abs, hookText: spoken, caption });
  return { ok: true, queued: row.id, videoPath: abs };
}

let timer = null;

function startScheduler(options = {}) {
  if (timer) return;
  const brandPublish = require('./brand-publish');
  const downloadDir = options.downloadDir;
  const run = () => {
    brandPublish.tick({
      downloadDir,
      gapMs: gapMs(),
      retryMs: Number(process.env.PUBLISH_RETRY_MS) > 0 ? Number(process.env.PUBLISH_RETRY_MS) : 120000,
      postFacebook: (item) => attempt(() => postFacebook(item), { retryDelays: [15000, 30000] }),
      postInstagram: (item) => postInstagram(item),
      postYouTube: (item) => postYouTube(item)
    }).catch((err) => logEvent({ event: 'tick-error', platform: 'publish', message: err && err.message ? err.message : String(err) }));
  };
  timer = setInterval(run, 15000);
  run();
  logEvent({ event: 'scheduler', platform: 'publish', message: 'Facebook, Instagram ve YouTube. Saatler 22:00, 22:30, 23:00.' });
}

function snapshot() {
  const state = loadState();
  const parts = trtParts();
  let facebook = null;
  let brands = null;
  try { facebook = require('./facebook-reels').snapshot({ downloadDir: process.env.VA_DOWNLOAD_DIR }); } catch {}
  try { brands = require('./brand-publish').snapshot({ downloadDir: process.env.VA_DOWNLOAD_DIR }); } catch {}
  return {
    timezone: 'Europe/Istanbul',
    slot: '22:00, 22:30, 23:00',
    today: parts.date,
    clock: `${String(parts.hour).padStart(2, '0')}:${String(parts.minute).padStart(2, '0')}`,
    slotUsedToday: state.slotDate === parts.date,
    gapMs: gapMs(),
    accounts: {
      instagram: configured('instagram'),
      facebook: configured('facebook'),
      youtube: configured('youtube'),
      x: false
    },
    facebook,
    brands,
    items: (state.items || []).map((item) => ({
      id: item.id,
      file: path.basename(item.videoPath || ''),
      status: item.status,
      createdAt: item.createdAt,
      platforms: item.platforms
    }))
  };
}

module.exports = {
  finishHookedPublish,
  enqueue,
  startScheduler,
  runPublishSlot,
  snapshot,
  trtParts,
  shouldStartSlot,
  configured,
  PublishError,
  postFacebook,
  facebookCopy,
  pollFacebookReelStatus,
  checkFacebookPublicReel,
  diagnoseFacebookAccounts,
  postInstagram,
  postYouTube,
  youtubeCopy,
  EMBEDDED_COVER_OFFSET_SEC,
  EMBEDDED_COVER_OFFSET_MS,
  resolveCoverPathForItem,
  resolveCoverJpegBufferForItem,
  uploadPublicCoverUrl,
  applyFacebookReelThumbnail,
  waitForYouTubeProcessing,
  applyYouTubeThumbnail
};
