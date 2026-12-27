/**
 * Ham taslağı marka anlatıcısına göre 5 İngilizce sahneye böler.
 * Seslendirme planı marka profilindeki ElevenLabs ayarlarını taşır.
 * story-reel-script ve belgesel ses yolu bu modülü kullanmaz.
 */

const { askGeminiJson } = require('./documentary-factory');
const { brandProfile, BrandProfileError } = require('./config/brandProfiles');

const SCENE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    scenes: {
      type: 'ARRAY',
      items: { type: 'STRING' }
    }
  },
  required: ['scenes']
};

class ScriptRefineError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.name = 'ScriptRefineError';
    this.statusCode = statusCode || 400;
  }
}

function fail(message, statusCode) {
  throw new ScriptRefineError(message, statusCode);
}

function wordCount(text) {
  return String(text || '').trim().split(/\s+/).filter(Boolean).length;
}

function normalizeScenes(raw) {
  const scenes = raw && Array.isArray(raw.scenes) ? raw.scenes : null;
  if (!scenes || scenes.length !== 5) fail('Gemini 5 sahne döndürmedi.', 502);
  const clean = scenes.map((line) => String(line || '').replace(/\s+/g, ' ').trim());
  if (clean.some((line) => !line)) fail('Bir sahne boş geldi.', 502);
  if (clean.some((line) => line.length > 280)) fail('Bir sahne tek başına çok uzun.', 422);
  const text = clean.join(' ');
  const words = wordCount(text);
  if (words < 32 || words > 90) {
    fail(`Beş sahne ${words} kelime. Olayı düz cümleyle, yaklaşık 55-75 kelimede anlat. Tekrar dene.`, 422);
  }
  if (text.length > 900) fail('Birleşik metin ses sınırını aşıyor.', 422);
  return { scenes: clean, text };
}

function knownFacts(input) {
  const body = input || {};
  const clip = (value, max) => String(value || '').replace(/\s+/g, ' ').trim().slice(0, max);
  return {
    name: clip(body.name || body.person, 120),
    date: clip(body.date || body.when, 80),
    place: clip(body.place, 120),
    note: clip(body.note || body.summary, 280)
  };
}

function buildPrompt(profile, draft, facts, openingLine) {
  const known = facts || { name: '', date: '', place: '' };
  const lockedOpening = String(openingLine || '').replace(/\s+/g, ' ').trim();
  return [
    profile.geminiInstruction,
    `Marka: ${profile.name}`,
    'Bilinen kayıt. Yalnızca bunlar gerçek sayılır:',
    `İsim: ${known.name || 'yok'}`,
    `Zaman: ${known.date || 'yok'}`,
    `Yer: ${known.place || 'yok'}`,
    known.note ? `Konu notu. Cümlelerini kopyalama, yalnızca ne hakkında olduğunu hatırla: ${known.note}` : '',
    lockedOpening
      ? [
        `SABİT İLK CÜMLE (Sahne 1): "${lockedOpening}"`,
        'İlk cümle zaten hazır ve çok vurucu. Sahne 1 (scenes[0]) olarak bu cümleyi AYNEN koru; Sahne 2, 3, 4 ve 5\'i bu ilk cümleyi tekrar etmeden doğrudan devamı (açıklama, detay/örnek, neden önemli, kapanış) olarak yaz.'
      ].join('\n')
      : '',
    'Ham taslak:',
    draft
  ].filter(Boolean).join('\n\n');
}

async function refineScript(input, deps) {
  let profile;
  try {
    profile = brandProfile(input && input.brand);
  } catch (err) {
    if (err instanceof BrandProfileError) fail(err.message, err.statusCode);
    throw err;
  }
  const draft = String((input && (input.draftText || input.draft)) || '').replace(/\r/g, '').trim();
  if (draft.length < 8) fail('Taslak en az bir cümle olsun.', 400);
  if (draft.length > 4000) fail('Taslak 4.000 karakterden kısa olsun.', 400);
  const openingLine = String((input && (input.openingLine || input.opening_line)) || '').replace(/\s+/g, ' ').trim().slice(0, 280);
  const ask = (deps && deps.ask) || askGeminiJson;
  const key = String(
    (input && (input.apiKey || input.gemini_api_key || input.geminiApiKey))
    || process.env.GEMINI_API_KEY
    || process.env.GOOGLE_API_KEY
    || ''
  ).trim();
  const parsed = await ask(key, buildPrompt(profile, draft, knownFacts(input), openingLine), SCENE_SCHEMA);
  const packed = normalizeScenes(parsed);
  if (openingLine) {
    packed.scenes[0] = openingLine;
    packed.text = packed.scenes.join(' ');
  }
  return {
    ok: true,
    brand: profile.id,
    name: profile.name,
    scenes: packed.scenes,
    text: packed.text
  };
}

function voicePlan(input) {
  const body = input || {};
  let profile;
  try {
    profile = brandProfile(body.brand, { modelId: body.modelId || body.model_id || '' });
  } catch (err) {
    if (err instanceof BrandProfileError) fail(err.message, err.statusCode);
    throw err;
  }
  let text = '';
  if (Array.isArray(body.scenes)) {
    if (body.scenes.length < 2 || body.scenes.length > 30) fail('Seslendirme 2 ile 30 sahne arasında olmalı.', 400);
    const clean = body.scenes.map((line) => String(line || '').replace(/\s+/g, ' ').trim());
    if (clean.some((line) => !line)) fail('Boş sahne seslendirilmez.', 400);
    text = clean.join(' ');
  } else {
    text = String(body.text || '').replace(/\s+/g, ' ').trim();
  }
  if (!text) fail('Seslendirilecek metin boş.', 400);
  if (text.length > 4000) fail('Metin 4000 karakterden uzun.', 400);
  if (!profile.voiceId) {
    fail(`${profile.name} sesi yok. .env içine ${profile.voiceEnv[0]} yaz. Boşsa ${profile.voiceEnv[1]} kullanılır.`, 400);
  }
  return {
    brand: profile.id,
    text,
    voiceId: profile.voiceId,
    modelId: profile.modelId,
    voiceSettings: profile.voiceSettings
  };
}

module.exports = {
  SCENE_SCHEMA,
  ScriptRefineError,
  normalizeScenes,
  knownFacts,
  buildPrompt,
  refineScript,
  voicePlan
};
