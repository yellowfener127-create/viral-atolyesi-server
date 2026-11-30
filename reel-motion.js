const fs = require('fs');
const path = require('path');

const STORE_FILE = path.join(__dirname, 'data', 'motion-clips.json');
const DAILY_CAP = 3;
const RUNWAY_URL = 'https://api.dev.runwayml.com/v1/image_to_video';
const RUNWAY_VERSION = '2024-11-06';

function shotDuration(shot) {
  const span = (Number(shot && shot.end) || 0) - (Number(shot && shot.start) || 0);
  if (span > 0.2) return span;
  return Math.max(0, (Number(shot && shot.local_end) || 0) - (Number(shot && shot.local_start) || 0));
}

function pickOpening(shots) {
  const shot = shots && shots[0];
  const duration = shotDuration(shot);
  if (duration < 2) return null;
  const seconds = duration >= 3.5 ? 4 : (duration >= 2.5 ? 3 : 2);
  return {
    index: 0,
    duration,
    seconds,
    cover: Math.min(duration, seconds)
  };
}

function motionPrompt(visual) {
  const subject = String(visual || '').replace(/\s+/g, ' ').trim().slice(0, 400);
  return [
    subject,
    'The still photograph slowly comes to life with a gentle push closer.',
    'Keep the same person, place, and light.',
    'No new people, no text, no blood, no injury, no corpse.'
  ].filter(Boolean).join(' ').slice(0, 1000);
}

function requestBody(imageBase64, prompt, seconds) {
  return {
    model: 'gen4_turbo',
    promptImage: `data:image/jpeg;base64,${imageBase64}`,
    promptText: String(prompt || '').slice(0, 1000),
    ratio: '720:1280',
    duration: seconds
  };
}

function istanbulDay(date) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Istanbul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(date || new Date());
}

function readStore(file) {
  try {
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    return { day: String(data.day || ''), ids: Array.isArray(data.ids) ? data.ids.map(String) : [] };
  } catch {
    return { day: '', ids: [] };
  }
}

function writeStore(file, store) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify({ day: store.day, ids: store.ids }));
  if (fs.existsSync(file)) fs.rmSync(file);
  fs.renameSync(tmp, file);
}

function quotaAllows(store, day, jobId, cap) {
  const current = store.day === day ? store : { day, ids: [] };
  if (current.ids.includes(jobId)) return { store: current, allow: true, repeat: true };
  if (current.ids.length >= cap) return { store: current, allow: false, repeat: false };
  return { store: current, allow: true, repeat: false };
}

function rememberClip(store, day, jobId) {
  const current = store.day === day ? { day, ids: store.ids.slice() } : { day, ids: [] };
  if (!current.ids.includes(jobId)) current.ids.push(jobId);
  return current;
}

function keyFrom(env) {
  const source = env || process.env;
  return String(source.RUNWAY_API_KEY || source.RUNWAYML_API_SECRET || '').trim();
}

function clipEnabled(env) {
  return String((env || process.env).MOTION_CLIP || '') !== '0';
}

function dailyCap(env) {
  const raw = Number((env || process.env).MOTION_CLIP_DAILY);
  if (!Number.isFinite(raw)) return DAILY_CAP;
  return Math.max(1, Math.min(DAILY_CAP, Math.round(raw)));
}

async function createRunwayClip(opts) {
  const fetchImpl = opts.fetchImpl || fetch;
  const sleep = opts.sleep || ((ms) => new Promise((resolve) => setTimeout(resolve, ms)));
  const body = requestBody(opts.imageBase64, opts.prompt, opts.seconds);
  const started = await fetchImpl(RUNWAY_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${opts.key}`,
      'Content-Type': 'application/json',
      'X-Runway-Version': RUNWAY_VERSION
    },
    body: JSON.stringify(body)
  });
  const created = await started.json().catch(() => ({}));
  if (!started.ok || !created.id) {
    const error = new Error(started.status === 401 ? 'Runway anahtarı geçersiz.' : `Runway klip başlamadı (${started.status}).`);
    error.statusCode = started.status;
    throw error;
  }
  const taskUrl = `${RUNWAY_URL.replace(/\/image_to_video$/, '')}/tasks/${created.id}`;
  for (let poll = 0; poll < 36; poll++) {
    await sleep(opts.pollMs == null ? 5000 : opts.pollMs);
    const res = await fetchImpl(taskUrl, {
      headers: { Authorization: `Bearer ${opts.key}`, 'X-Runway-Version': RUNWAY_VERSION }
    });
    const task = await res.json().catch(() => ({}));
    if (task.status === 'SUCCEEDED' && task.output && task.output[0]) {
      const fileRes = await fetchImpl(task.output[0]);
      if (!fileRes.ok) throw new Error(`Runway klibi inemedi (${fileRes.status}).`);
      const bytes = Buffer.from(await fileRes.arrayBuffer());
      if (bytes.length < 2048) throw new Error('Runway boş bir klip verdi.');
      return bytes;
    }
    if (task.status === 'FAILED' || task.status === 'CANCELLED') {
      throw new Error('Runway klip üretemedi.');
    }
  }
  throw new Error('Runway klip zaman aşımına uğradı.');
}

async function prepare(opts) {
  const env = opts.env || process.env;
  if (!clipEnabled(env)) return null;
  const picked = pickOpening(opts.shots);
  if (!picked) {
    console.log('[belgesel] hareket klibi yok. Açılış 2 saniyeden kısa.');
    return null;
  }
  const key = keyFrom(env);
  if (!key) {
    console.log('[belgesel] hareket klibi yok. RUNWAY_API_KEY boş, açılış zoompan kaldı.');
    return null;
  }
  const imagePath = opts.imagePath;
  if (!imagePath || !fs.existsSync(imagePath)) return null;
  const day = istanbulDay(opts.now || new Date());
  const storeFile = opts.storeFile || STORE_FILE;
  const stored = readStore(storeFile);
  const gate = quotaAllows(stored, day, opts.jobId, dailyCap(env));
  const rawDest = opts.rawDest;
  if (gate.repeat && rawDest && fs.existsSync(rawDest) && fs.statSync(rawDest).size > 2048) {
    console.log(`[belgesel] hareket klibi sahne=0 sn=${picked.seconds} tekrar=1`);
    return { ...picked, raw: rawDest, reused: true };
  }
  if (!gate.allow) {
    console.log('[belgesel] hareket klibi yok. Günlük 3 klip doldu.');
    return null;
  }
  const prompt = motionPrompt(opts.visual);
  const bytes = await createRunwayClip({
    key,
    imageBase64: fs.readFileSync(imagePath).toString('base64'),
    prompt,
    seconds: picked.seconds,
    fetchImpl: opts.fetchImpl,
    sleep: opts.sleep,
    pollMs: opts.pollMs
  });
  fs.mkdirSync(path.dirname(rawDest), { recursive: true });
  fs.writeFileSync(rawDest, bytes);
  writeStore(storeFile, rememberClip(gate.store, day, opts.jobId));
  const used = readStore(storeFile).ids.length;
  console.log(`[belgesel] hareket klibi sahne=0 sn=${picked.seconds} kota=${used}/${dailyCap(env)}`);
  return { ...picked, raw: rawDest, reused: false };
}

module.exports = {
  STORE_FILE,
  DAILY_CAP,
  shotDuration,
  pickOpening,
  motionPrompt,
  requestBody,
  istanbulDay,
  readStore,
  writeStore,
  quotaAllows,
  rememberClip,
  keyFrom,
  createRunwayClip,
  prepare
};
