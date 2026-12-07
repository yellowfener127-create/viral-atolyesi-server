'use strict';

/**
 * Instagram / Facebook / YouTube Profil & Grid Görünümü İçin
 * Dikkat Çekici / Hafif Mizahi Kapak Görseli (Thumbnail / Cover) Üreticisi.
 *
 * - Videonun ilk 0.1 saniyesine zorla gömülmez; video akışına dokunmadan
 *   çıktı klasörüne ayrı kapak dosyası (.cover.jpg / .jpg / .png) olarak kaydedilir.
 * - 1080x1920 dikey kapak üzerinde tüm başlık, esprili balon ve karakter öğeleri
 *   orta 1:1 profil grid karesine (y: 420..1500) yerleştirilir.
 * - Gemini anahtarı varsa dile uyumlu, merak uyandıran ve hafif mizahi başlık üretir;
 *   yoksa veya kota/hata olursa konuya duyarlı yerel kural motoruna güvenle düşer.
 */

const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');
const artDirector = require('./art-director');
const remotionRenderer = require('./remotion-renderer');

const GRID_SAFE_SQUARE = Object.freeze({
  x: 0,
  y: 420,
  width: 1080,
  height: 1080
});

const COVER_CONCEPT_SCHEMA = Object.freeze({
  type: 'OBJECT',
  properties: {
    headline: { type: 'STRING' },
    witty_subline: { type: 'STRING' },
    badge: { type: 'STRING' },
    hero_motif: { type: 'STRING' },
    character_emotion: { type: 'STRING' },
    character_pose: { type: 'STRING' }
  },
  required: ['headline', 'witty_subline', 'badge', 'hero_motif']
});

function hasTurkishChars(str) {
  return /[çğıöşüÇĞİÖŞÜ]/.test(String(str || ''));
}

function buildLocalCoverConcept(opts) {
  const options = opts || {};
  const scenes = Array.isArray(options.scenes) ? options.scenes : [];
  const topic = String(options.topic || '').trim();
  const combined = `${topic} ${scenes.map((s) => (s && (s.narration || s.narration_excerpt)) || '').join(' ')}`;
  const lang = artDirector.detectLanguage(combined, options.lang);
  const isTr = lang === 'tr';
  const artHero = options.artDirection && Array.isArray(options.artDirection.scenes) && options.artDirection.scenes[0]
    ? options.artDirection.scenes[0].hero_motif
    : '';
  const inferredMotif = artDirector.inferRichMotifFromText(combined);
  const heroMotif = (artHero && artHero !== 'smart_emblem')
    ? artHero
    : (inferredMotif !== 'smart_emblem' ? inferredMotif : 'lightbulb');

  if (/\b(cold|ice|icy|splash|dive reflex)\b|soğuk|buz/i.test(combined)) {
    return isTr
      ? {
        lang,
        headline: 'SOĞUK SU HİLESİ?!',
        witty_subline: 'Kalbin: tamam, hemen sakinleştim!',
        badge: 'ŞAKA DEĞİL!',
        hero_motif: 'cold_splash',
        character_emotion: 'amazed',
        character_pose: 'amazed_raise',
        source: 'local_cover_director'
      }
      : {
        lang,
        headline: 'COLD WATER HACK?!',
        witty_subline: "Heart rate: okay fine, I'll chill",
        badge: 'WAIT WHAT?!',
        hero_motif: 'cold_splash',
        character_emotion: 'amazed',
        character_pose: 'amazed_raise',
        source: 'local_cover_director'
      };
  }

  if (/\b(heart|pulse|rhythm|music|beat|song|headphone)\b|kalp|nabız|müzik|ritim/i.test(combined)) {
    return isTr
      ? {
        lang,
        headline: 'MÜZİK KALBİNİ YÖNETİYOR!',
        witty_subline: 'Nabzın resmen şarkıya uyuyor',
        badge: 'İNANILMAZ!',
        hero_motif: 'heart_pulse',
        character_emotion: 'amazed',
        character_pose: 'amazed_raise',
        source: 'local_cover_director'
      }
      : {
        lang,
        headline: 'MUSIC HACKS YOUR HEART?!',
        witty_subline: 'Your pulse is literally dancing',
        badge: 'NO WAY?!',
        hero_motif: 'heart_pulse',
        character_emotion: 'amazed',
        character_pose: 'amazed_raise',
        source: 'local_cover_director'
      };
  }

  if (/\b(honey|bee|hive|jar)\b|bal\b|arı|petek/i.test(combined)) {
    return isTr
      ? {
        lang,
        headline: '3000 YILLIK BAL?!',
        witty_subline: 'Bakteriler bile bundan vazgeçti',
        badge: 'GERÇEK BİLGİ',
        hero_motif: 'bee_honey',
        character_emotion: 'curious',
        character_pose: 'thinking_chin',
        source: 'local_cover_director'
      }
      : {
        lang,
        headline: '3,000-YEAR HONEY?!',
        witty_subline: 'Even bacteria gave up on this jar',
        badge: 'REAL FACT',
        hero_motif: 'bee_honey',
        character_emotion: 'curious',
        character_pose: 'thinking_chin',
        source: 'local_cover_director'
      };
  }

  if (/\b(illusion|frequency|brain|trick|filter|mind)\b|illüzyon|frekans|beyin|beyni|algı/i.test(combined)) {
    return isTr
      ? {
        lang,
        headline: 'BEYNİN SENİ KANDIRDI!',
        witty_subline: 'Neden her yerde bunu görüyorum?!',
        badge: 'ALGI OYUNU',
        hero_motif: heroMotif === 'eye_perception' ? 'eye_perception' : 'brain_signal',
        character_emotion: 'amazed',
        character_pose: 'amazed_raise',
        source: 'local_cover_director'
      }
      : {
        lang,
        headline: 'YOUR BRAIN LIED?!',
        witty_subline: 'Wait… why is it everywhere now?',
        badge: 'MIND TRICK',
        hero_motif: heroMotif === 'eye_perception' ? 'eye_perception' : 'brain_signal',
        character_emotion: 'amazed',
        character_pose: 'amazed_raise',
        source: 'local_cover_director'
      };
  }

  if (/\b(sleep|dream|night)\b|uyku|rüya/i.test(combined)) {
    return isTr
      ? {
        lang,
        headline: 'UYKUDA NE OLUYOR?!',
        witty_subline: 'Sen uyurken beynin mesai yapıyor',
        badge: 'GİZLİ SIR',
        hero_motif: 'sleep_moon',
        character_emotion: 'curious',
        character_pose: 'thinking_chin',
        source: 'local_cover_director'
      }
      : {
        lang,
        headline: 'BRAIN NIGHT SHIFT?!',
        witty_subline: 'Your mind never really clocks out',
        badge: 'SLEEP FACT',
        hero_motif: 'sleep_moon',
        character_emotion: 'curious',
        character_pose: 'thinking_chin',
        source: 'local_cover_director'
      };
  }

  // Generic topic-aware witty fallback
  const shortWords = topic
    .replace(/[?!.,:;"'()]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3)
    .slice(0, 3);
  const upper = (s) => (isTr ? String(s).toLocaleUpperCase('tr-TR') : String(s).toUpperCase());
  const headline = shortWords.length >= 2
    ? `${upper(shortWords.join(' ')).slice(0, 22)}?!`
    : (isTr ? 'BUNU BİLİYOR MUYDUN?!' : 'WAIT… REALLY?!');

  return {
    lang,
    headline,
    witty_subline: isTr ? 'Bunu duyunca şaşıracaksın!' : "Bet you didn't see this coming",
    badge: isTr ? 'GERÇEK Mİ?!' : 'WAIT WHAT?!',
    hero_motif: heroMotif,
    character_emotion: 'amazed',
    character_pose: 'amazed_raise',
    source: 'local_cover_director'
  };
}

async function generateCoverConcept(opts) {
  const options = opts || {};
  const fallback = buildLocalCoverConcept(options);
  const apiKey = String(options.apiKey || options.geminiApiKey || '').trim();
  const askJson = typeof options.askJson === 'function' ? options.askJson : null;
  if (!apiKey || !askJson) return fallback;

  const isTr = fallback.lang === 'tr';
  const prompt = [
    'Sen viral Instagram Reels / YouTube Shorts / Facebook kapak (thumbnail) metin yazarısın.',
    `Dil: ${isTr ? 'TÜRKÇE (%100 Türkçe yaz)' : 'ENGLISH (100% English only)'}`,
    `Konu: ${options.topic || ''}`,
    'GÖREV:',
    '- Profil grid görünümünde (küçük karede bile) anında dikkat çeken, merak uyandıran ve hafif mizahi/esprili bir kapak fikri üret.',
    '- headline: 2-4 kısa, vurucu, büyük harfli kelime (max 24 karakter, ör. "COLD WATER HACK?!" veya "SOĞUK SU HİLESİ?!").',
    '- witty_subline: Karakterin konuşma balonunda duracak kısa, sevimli/esprili bir tepki cümlesi (max 38 karakter).',
    '- badge: 1-2 kelimelik üst merak etiketi (max 14 karakter).',
    '- hero_motif: cold_splash, heart_pulse, nerve_signal, breath_lungs, brain_signal, eye_perception, bee_honey, shield_protect, sleep_moon, scale_balance, money_growth, cosmos_space, traffic_scene, lightbulb, spark_gear.',
    '- character_emotion: amazed, curious, confident | character_pose: amazed_raise, thinking_chin, point_side.',
    'Sadece geçerli JSON döndür.'
  ].join('\n');

  try {
    const raw = await askJson(apiKey, prompt, COVER_CONCEPT_SCHEMA);
    if (!raw || typeof raw !== 'object') return fallback;

    const cleanHeadline = String(raw.headline || '').replace(/\s+/g, ' ').trim().slice(0, 26);
    const cleanSub = String(raw.witty_subline || '').replace(/\s+/g, ' ').trim().slice(0, 42);
    const cleanBadge = String(raw.badge || '').replace(/\s+/g, ' ').trim().slice(0, 16);
    const badLang = !isTr && (hasTurkishChars(cleanHeadline) || hasTurkishChars(cleanSub) || hasTurkishChars(cleanBadge));

    return {
      lang: fallback.lang,
      headline: (!badLang && cleanHeadline.length >= 4) ? cleanHeadline.toUpperCase() : fallback.headline,
      witty_subline: (!badLang && cleanSub.length >= 6) ? cleanSub : fallback.witty_subline,
      badge: (!badLang && cleanBadge.length >= 3) ? cleanBadge.toUpperCase() : fallback.badge,
      hero_motif: (String(raw.hero_motif || '').trim() && raw.hero_motif !== 'smart_emblem')
        ? String(raw.hero_motif).trim()
        : fallback.hero_motif,
      character_emotion: artDirector.CHARACTER_EMOTIONS.includes(String(raw.character_emotion || '').trim())
        ? String(raw.character_emotion).trim()
        : fallback.character_emotion,
      character_pose: artDirector.CHARACTER_POSES.includes(String(raw.character_pose || '').trim())
        ? String(raw.character_pose).trim()
        : fallback.character_pose,
      source: 'gemini_cover_director'
    };
  } catch {
    return fallback;
  }
}

function renderFallbackCoverFfmpeg(dest, theme, ffmpegPath) {
  return new Promise((resolve, reject) => {
    const bgHex = String((theme && theme.bg_color) || '#061428').replace('#', '0x');
    const accentHex = String((theme && theme.accent_color) || '#00F0FF').replace('#', '0x');
    const hlHex = String((theme && theme.highlight_bg) || '#FDE047').replace('#', '0x');
    const filter = [
      `color=c=${bgHex}:s=1080x1920:d=0.1`,
      `drawbox=x=44:y=435:w=992:h=1050:color=${accentHex}@0.25:t=fill`,
      `drawbox=x=44:y=435:w=992:h=1050:color=${accentHex}:t=8`,
      `drawbox=x=240:y=500:w=600:h=86:color=${hlHex}:t=fill`
    ].join(',');
    execFile(ffmpegPath || 'ffmpeg', ['-y', '-f', 'lavfi', '-i', filter, '-frames:v', '1', dest], { timeout: 20000 }, (err) => {
      if (err) return reject(err);
      resolve({ dest, engine: 'ffmpeg_cover_fallback' });
    });
  });
}

function deriveCoverPathForVideo(videoPath) {
  const clean = String(videoPath || '').trim();
  if (!clean) return '';
  const dir = path.dirname(clean);
  const ext = path.extname(clean);
  const base = ext ? path.basename(clean, ext) : path.basename(clean);
  return path.join(dir, `${base}.cover.jpg`);
}

/**
 * Ayrı kapak görselini (.jpg/.png) üretir ve çıktı klasörüne kaydeder.
 * Video akışına (0.1s vb.) zorla gömülmez.
 */
async function generateProfileCover(opts) {
  const options = opts || {};
  const dest = options.dest;
  if (!dest) throw new Error('Kapak dosyası hedef yolu (dest) gerekli.');
  fs.mkdirSync(path.dirname(dest), { recursive: true });

  const art = options.artDirection && options.artDirection.palette
    ? options.artDirection
    : artDirector.buildLocalArtDirection({
      topic: options.topic,
      scenes: options.scenes,
      channel: options.channel,
      lang: options.lang
    });
  const basePal = artDirector.ensureReadablePalette(art.palette, art.theme_preset);
  const vividHl = artDirector.resolveVividHighlight(
    basePal.highlight_bg,
    basePal.bg_primary,
    basePal.bg_secondary,
    basePal.is_dark,
    artDirector.THEME_PRESETS[art.theme_preset]
  );
  const pal = Object.assign({}, basePal, vividHl);
  const theme = {
    is_dark: pal.is_dark,
    bg_color: pal.bg_primary,
    bg_secondary: pal.bg_secondary,
    accent_color: pal.accent_primary,
    secondary_color: pal.accent_secondary,
    text_color: pal.text_primary,
    highlight_bg: pal.highlight_bg,
    highlight_text: pal.highlight_text
  };

  const concept = await generateCoverConcept({
    topic: options.topic,
    scenes: options.scenes,
    channel: options.channel,
    lang: options.lang || art.lang,
    artDirection: art,
    apiKey: options.apiKey,
    askJson: options.askJson
  });

  const coverProps = Object.assign({}, concept, { theme });
  let engine = 'remotion_cover';
  const customRender = typeof options.renderCoverFn === 'function' ? options.renderCoverFn : null;
  try {
    if (customRender) {
      await customRender({ coverProps, dest });
    } else {
      await remotionRenderer.renderRemotionProfileCoverJpg({
        coverProps,
        dest,
        browserExecutable: options.browserExecutable
      });
    }
  } catch {
    await renderFallbackCoverFfmpeg(dest, theme, options.ffmpegPath || 'ffmpeg');
    engine = 'ffmpeg_cover_fallback';
  }

  const meta = {
    file: path.basename(dest),
    absPath: dest,
    engine,
    source: concept.source,
    lang: concept.lang,
    headline: concept.headline,
    witty_subline: concept.witty_subline,
    badge: concept.badge,
    hero_motif: concept.hero_motif,
    grid_safe_square: GRID_SAFE_SQUARE,
    embedded_in_video: false
  };
  if (options.metaPath) {
    try { fs.writeFileSync(options.metaPath, JSON.stringify(meta, null, 2), 'utf8'); } catch {}
  }
  return meta;
}

function inferChannelFromPath(videoPath) {
  const full = String(videoPath || '');
  if (/epoch/i.test(full)) return 'epoch';
  if (/chaos|kaos/i.test(full)) return 'chaos';
  if (/therapy|terapi/i.test(full)) return 'therapy';
  return 'therapy';
}

function findExistingCoverForVideo(videoPath) {
  const video = String(videoPath || '').trim();
  if (!video) return '';
  const candidates = [
    deriveCoverPathForVideo(video),
    `${video}.cover.jpg`,
    video.replace(/\.mp4$/i, '.jpg')
  ].filter(Boolean);
  for (const p of candidates) {
    try {
      if (fs.existsSync(p) && fs.statSync(p).isFile() && fs.statSync(p).size >= 500) {
        return p;
      }
    } catch {}
  }
  return '';
}

async function ensureVideoCover(videoPath, opts = {}) {
  const video = String(videoPath || '').trim();
  if (!video) return { coverPath: '', generated: false };
  const existing = findExistingCoverForVideo(video);
  if (existing) {
    return { coverPath: existing, generated: false };
  }
  const dest = deriveCoverPathForVideo(video);
  if (!dest) return { coverPath: '', generated: false };
  const stem = path.basename(video, path.extname(video));
  const topic = String(opts.topic || opts.caption || stem).replace(/#\S+/g, ' ').replace(/\s+/g, ' ').trim() || stem;
  const channel = String(opts.channel || inferChannelFromPath(video)).trim().toLowerCase();
  const meta = await generateProfileCover({
    topic,
    scenes: Array.isArray(opts.scenes) ? opts.scenes : [{ narration: topic }],
    channel,
    lang: opts.lang || undefined,
    artDirection: opts.artDirection || undefined,
    dest,
    apiKey: opts.apiKey || '',
    askJson: opts.askJson,
    ffmpegPath: opts.ffmpegPath || 'ffmpeg',
    renderCoverFn: opts.renderCoverFn,
    browserExecutable: opts.browserExecutable
  });
  return { coverPath: dest, generated: true, meta };
}

module.exports = {
  GRID_SAFE_SQUARE,
  COVER_CONCEPT_SCHEMA,
  buildLocalCoverConcept,
  generateCoverConcept,
  deriveCoverPathForVideo,
  findExistingCoverForVideo,
  ensureVideoCover,
  generateProfileCover
};
