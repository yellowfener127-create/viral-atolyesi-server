const fs = require('fs');
const path = require('path');

/**
 * Epoch, Therapy ve Chaos için anlatıcı profili.
 * Epoch ve Therapy boşsa yerleşik ses kullanılır. Chaos boşsa ELEVENLABS_VOICE_ID kullanılır.
 * Panelden kaydedilen ses, yerleşik sesten önce gelir. Kanalın env satırı varsa o kazanır.
 */

const ALLOWED_MODELS = Object.freeze(['eleven_multilingual_v2', 'eleven_v3']);
const DEFAULT_BRAND_MODEL_ID = 'eleven_v3';

class BrandProfileError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.name = 'BrandProfileError';
    this.statusCode = statusCode || 400;
  }
}

function brandId(raw) {
  const value = String(raw || '').trim().toLowerCase();
  if (value === 'epoch' || value === 'umut' || value === 'epochlab' || value === 'epoch lab') return 'epoch';
  if (value === 'therapy' || value === 'terapi' || value === 'therapylab' || value === 'therapy lab') return 'therapy';
  if (value === 'chaos' || value === 'kaos' || value === 'chaoslab' || value === 'chaos lab') return 'chaos';
  throw new BrandProfileError('Marka epoch, therapy veya chaos olmalı.', 400);
}

function readVoiceId(names) {
  for (const name of names) {
    const value = String(process.env[name] || '').trim();
    if (/^[A-Za-z0-9]{10,40}$/.test(value)) return value;
  }
  return '';
}

function resolveModelId(explicit) {
  const asked = String(explicit || '').trim();
  if (asked) {
    if (!ALLOWED_MODELS.includes(asked)) {
      throw new BrandProfileError('Model eleven_multilingual_v2 veya eleven_v3 olmalı.', 400);
    }
    return asked;
  }
  const fromEnv = String(process.env.ELEVENLABS_MODEL_ID || '').trim();
  if (ALLOWED_MODELS.includes(fromEnv)) return fromEnv;
  return DEFAULT_BRAND_MODEL_ID;
}

const EPOCH_VOICE_ID = 'G4MBEL8urIiRY12lcDzS';
const THERAPY_VOICE_ID = 'HzpAee5YG5VpNulBPM3I';

const VOICE = {
  epoch: Object.freeze({
    stability: 0.65,
    similarity_boost: 0.80,
    style: 0.35,
    use_speaker_boost: true,
    speed: 0.94
  }),
  therapy: Object.freeze({
    stability: 0.55,
    similarity_boost: 0.80,
    style: 0.45,
    use_speaker_boost: true,
    speed: 1.00
  }),
  chaos: Object.freeze({
    stability: 0.32,
    similarity_boost: 0.75,
    style: 0.75,
    use_speaker_boost: true,
    speed: 1.08
  })
};

const CHARACTER = {
  epoch: 'Karanlık ve sakin bir anlatıcı. Cümleler düz ve somut.',
  therapy: 'Net, akıcı, izleyiciye sunum yapan öğretici bir anlatıcı. Cümleler düz ve somut.',
  chaos: 'Enerjik, izleyiciyle konuşan bir yayıncı. Taslaktaki espri kalır. Cümleler düz ve somut.'
};

function geminiInstruction(id, speed) {
  return [
    `Sen ${id} markasının anlatıcısısın. ${CHARACTER[id]}`,
    'Ses karanlık, öğretici veya enerjik olabilir. Metnin kendisi düz kalsın. Masal, şiir veya mecaz olmasın.',
    'Kullanıcının anlattığı olayı aynı sırayla, düz konuşma İngilizcesiyle yaz.',
    'Kaynak metinde olmayan niyet, duygu, karakter yorumu veya psikoloji ekleme. Taslak söylemiyorsa wanted, felt, believed, obsessed veya benzeri bir iç dünya yazma.',
    'Olayı masala çevirme. Mecaz, ahlak dersi, gölge, günah, hayalet, illüzyon veya fable ekleme. Taslakta olmayan felsefi soru sorma.',
    'Taslak bir soruyla açılıyorsa o soruyu düz kelimelerle koru. Onu bilmeceye çevirme.',
    'Yeni bir kişi, yeni bir son veya taslakta olmayan bir neden ekleme.',
    'Kayıtta isim varsa taslaktaki çocuk, adam veya kadın yerine o ismi yaz. Kayıtta zaman varsa ne zaman olduğunu bir kez söyle. Kayıtta yoksa isim veya tarih uydurma.',
    'Yazım ve İngilizce gramer hatalarını düzelt. Türkçeyi doğal İngilizceye çevir. Yeni yazım hatası ekleme.',
    'Önemli olmayan tekrarları at. Kimin ne yaptığı, itiraz, ısrar ve sonuç kalsın.',
    `Tam 5 sahne yaz. Bu markanın okuma hızı ${speed}. Beş sahne birlikte yaklaşık 55-75 kelime olsun.`,
    'Sahne 1 giriş. Sahne 2, 3 ve 4 gelişme. Sahne 5 sonuç.',
    'Taslakta soru, şaşırma veya duraksama varsa ?, ! ve ... işaretlerini koru. Düz cümleye soru işareti ekleme.',
    'Yalnızca geçerli JSON döndür: { "scenes": ["...", "...", "...", "...", "..."] }'
  ].join('\n');
}

function copyVoiceSettings(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const speed = Number(raw.speed);
  const stability = Number(raw.stability);
  const similarity = Number(raw.similarity_boost);
  const style = Number(raw.style);
  if (![speed, stability, similarity, style].every((value) => Number.isFinite(value))) return null;
  return {
    stability,
    similarity_boost: similarity,
    style,
    use_speaker_boost: raw.use_speaker_boost !== false,
    speed
  };
}

function narrationForBrand(raw, modelId) {
  const profile = brandProfile(raw, { modelId: modelId || '' });
  if (!profile.voiceId) {
    throw new BrandProfileError(
      `${profile.name} sesi yok. .env içine ${profile.voiceEnv[0]} yaz. Boşsa ${profile.voiceEnv[1]} kullanılır.`,
      400
    );
  }
  return {
    narrator: profile.voiceId,
    voiceSettings: copyVoiceSettings(profile.voiceSettings),
    modelId: profile.modelId
  };
}

function voiceSources(id) {
  const names = [`ELEVENLABS_${id.toUpperCase()}_VOICE_ID`];
  if (id === 'chaos') names.push('ELEVENLABS_VOICE_ID');
  return names;
}

function voicesFile() {
  return process.env.BRAND_VOICES_FILE || path.join(__dirname, '..', 'data', 'brand-voices.json');
}

function readSavedVoices() {
  try {
    const data = JSON.parse(fs.readFileSync(voicesFile(), 'utf8'));
    const saved = {};
    ['epoch', 'therapy', 'chaos'].forEach((id) => {
      const value = String(data[id] || '').trim();
      if (/^[A-Za-z0-9]{10,40}$/.test(value)) saved[id] = value;
    });
    return saved;
  } catch {
    return {};
  }
}

function writeSavedVoice(raw, voiceId) {
  const id = brandId(raw);
  const value = String(voiceId || '').trim();
  if (value === 'auq43ws1oslv0tO4BDa7' || !/^[A-Za-z0-9]{10,40}$/.test(value)) {
    throw new BrandProfileError('Ses kimliği 10-40 harf ve rakam olmalı.', 400);
  }
  const saved = readSavedVoices();
  saved[id] = value;
  const file = voicesFile();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(saved));
  if (fs.existsSync(file)) fs.rmSync(file);
  fs.renameSync(tmp, file);
  return saved;
}

function brandVoiceId(id) {
  const explicit = readVoiceId([`ELEVENLABS_${id.toUpperCase()}_VOICE_ID`]);
  if (explicit) return explicit;
  const saved = readSavedVoices()[id];
  if (saved) return saved;
  if (id === 'epoch') return EPOCH_VOICE_ID;
  if (id === 'therapy') return THERAPY_VOICE_ID;
  return readVoiceId(['ELEVENLABS_VOICE_ID']);
}

function brandProfile(raw, options) {
  const id = brandId(raw);
  const opts = options || {};
  const voiceEnv = voiceSources(id);
  const voiceSettings = Object.assign({}, VOICE[id]);
  return {
    id,
    name: id === 'epoch' ? 'Epoch' : id === 'therapy' ? 'Therapy' : 'Chaos',
    voiceEnv,
    voiceId: brandVoiceId(id),
    modelId: resolveModelId(opts.modelId),
    voiceSettings,
    character: CHARACTER[id],
    geminiInstruction: geminiInstruction(id, voiceSettings.speed)
  };
}

module.exports = {
  ALLOWED_MODELS,
  BrandProfileError,
  brandId,
  brandProfile,
  EPOCH_VOICE_ID,
  THERAPY_VOICE_ID,
  copyVoiceSettings,
  narrationForBrand,
  readSavedVoices,
  writeSavedVoice,
  brandVoiceId
};
