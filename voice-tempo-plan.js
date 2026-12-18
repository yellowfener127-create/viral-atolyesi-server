'use strict';

/**
 * Gemini ElevenLabs v3 Odaklı "Uzun Ses, Tonlama ve Tempo Planı" Modülü.
 *
 * Mevcut TTS sentez hattını veya FFmpeg/Remotion akışını bozmadan, verilen senaryo
 * ve/veya görsel hikâye senaryosu (storyboard) için sahne/blok bazlı ayrıntılı
 * seslendirme yönetimi üretir:
 *   Pass 1 — Genel ses yayı (vocal arc), dramatik roller ve sahne bazlı tempo haritası.
 *   Pass 2 — Her sahne/konuşma bloğu için ElevenLabs v3 uyumlu metin etiketleri ([curious],
 *            [pauses], [excited], [serious] vb.), konuşma hızı (0.82–1.18), stability/style,
 *            vurgulanacak kilit kelimeler ve nefes/duraklama süreleri.
 *   Pass 3 — Monotonluk önleme, altyazı/Remotion zamanlama senkronu doğrulaması ve
 *            JSON + okunabilir Markdown kaydı.
 *
 * Gemini anahtarı yoksa veya kota/hata oluşursa yerel kural motoru noktalama, soru/ünlem,
 * sayı/vurgu ve anlatım konumuna göre doğal, çeşitlendirilmiş bir v3 planı üretir.
 */

const fs = require('fs');
const path = require('path');

const ELEVENLABS_V3_MODEL = 'eleven_v3';

const ALLOWED_V3_TAGS = Object.freeze([
  'curious',
  'excited',
  'amazed',
  'whispers',
  'serious',
  'calm',
  'warm',
  'thoughtful',
  'dramatic',
  'urgent',
  'playful',
  'intrigued',
  'confident',
  'reflective',
  'pauses',
  'short pause',
  'long pause',
  'sighs',
  'inhales',
  'slowly',
  'quietly',
  'emphatic'
]);

const EMOTION_TONES = Object.freeze({
  curious: 'Meraklı ve Sürükleyici',
  suspenseful: 'Gerilimli ve Beklenti Yaratan',
  amazed: 'Şaşkın ve Hayret Verici',
  energetic: 'Enerjik ve Hızlı Akışlı',
  calm_explanatory: 'Sakin, Net ve Açıklayıcı',
  dramatic_serious: 'Dramatik, Ağır ve Vurgulu',
  warm_reflective: 'Sıcak ve Düşündürücü',
  punchy_closer: 'Keskin ve Akılda Kalıcı Kapanış'
});

const PACING_MODES = Object.freeze({
  fast_hook: { label: 'Canlı Kanca Girişi', speed: 1.08, pauseBefore: 0.0, pauseAfter: 0.04 },
  accelerating_curiosity: { label: 'Akıcı Merak Temposu', speed: 1.09, pauseBefore: 0.0, pauseAfter: 0.04 },
  steady_clear: { label: 'Net ve Akıcı Anlatım', speed: 1.06, pauseBefore: 0.0, pauseAfter: 0.05 },
  slow_emphasis: { label: 'Dengeli ve Vurgulu Tempo', speed: 1.04, pauseBefore: 0.02, pauseAfter: 0.06 },
  dramatic_pause_reveal: { label: 'Şaşırtıcı Açılım', speed: 1.05, pauseBefore: 0.02, pauseAfter: 0.06 },
  crisp_closer: { label: 'Temiz ve Net Kapanış', speed: 1.07, pauseBefore: 0.02, pauseAfter: 0.04 }
});

const CHANNEL_BASELINES = Object.freeze({
  therapy: {
    style_note: 'Konu ne olursa olsun çok heyecanlı, canlı, net ve akıcı anlatım; bozulmasız doğal hız, minimum duraklama, yüksek merak enerjisi.',
    base_speed: 1.08,
    base_stability: 0.5,
    base_similarity: 0.78,
    base_style: 0.55
  },
  chaos: {
    style_note: 'Çok enerjik, tempolu ve coşkulu yayıncı akışı; hızlı kanca, keskin vurgu ve minimum bekleme.',
    base_speed: 1.10,
    base_stability: 0.5,
    base_similarity: 0.78,
    base_style: 0.60
  },
  epoch: {
    style_note: 'Konu ne olursa olsun hüzünlü/ağır değil; çok heyecanlı, sürükleyici, merak uyandıran ve akıcı hikâye anlatımı.',
    base_speed: 1.08,
    base_similarity: 0.78,
    base_stability: 0.5,
    base_style: 0.55
  }
});

const ARC_PASS_SCHEMA = Object.freeze({
  type: 'OBJECT',
  properties: {
    arc_summary: { type: 'STRING' },
    voice_direction_overview: { type: 'STRING' },
    base_speed: { type: 'NUMBER' },
    segments: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          index: { type: 'INTEGER' },
          dramatic_role: { type: 'STRING' },
          emotion_tone: { type: 'STRING' },
          pacing_mode: { type: 'STRING' },
          target_speed: { type: 'NUMBER' },
          brief_reason: { type: 'STRING' }
        },
        required: ['index', 'dramatic_role', 'emotion_tone', 'pacing_mode', 'target_speed']
      }
    }
  },
  required: ['arc_summary', 'segments']
});

const SEGMENT_DETAIL_SCHEMA = Object.freeze({
  type: 'OBJECT',
  properties: {
    emotion_tone: { type: 'STRING' },
    pacing_mode: { type: 'STRING' },
    speed: { type: 'NUMBER' },
    v3_stability: { type: 'NUMBER' },
    similarity_boost: { type: 'NUMBER' },
    style: { type: 'NUMBER' },
    pause_before_sec: { type: 'NUMBER' },
    pause_after_sec: { type: 'NUMBER' },
    v3_audio_tags: { type: 'ARRAY', items: { type: 'STRING' } },
    v3_tagged_text: { type: 'STRING' },
    emphasis_words: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          word: { type: 'STRING' },
          delivery: { type: 'STRING' }
        },
        required: ['word', 'delivery']
      }
    },
    director_note: { type: 'STRING' }
  },
  required: ['emotion_tone', 'pacing_mode', 'speed', 'v3_tagged_text', 'emphasis_words', 'director_note']
});

function clamp(val, min, max, fallback) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function round2(n) {
  return Math.round((Number(n) || 0) * 100) / 100;
}

/**
 * ElevenLabs v3 kararlılık (stability) değerini resmi v3 kademelerine (0.0 Creative, 0.5 Natural, 1.0 Robust) hizalar.
 */
function snapV3Stability(raw) {
  const n = Number(raw);
  if (!Number.isFinite(n)) return 0.5;
  if (n < 0.28) return 0.0;
  if (n > 0.78) return 1.0;
  return 0.5;
}

function normalizeEmotionTone(raw) {
  const key = String(raw || '').trim().toLowerCase();
  if (EMOTION_TONES[key]) return key;
  if (/suspens|gerilim|tense|mystery/.test(key)) return 'suspenseful';
  if (/amaz|shock|surpris|şaşkın|hayret/.test(key)) return 'amazed';
  if (/energ|fast|hızlı|canlı|excit/.test(key)) return 'energetic';
  if (/dramat|serious|ağır|ciddi|dark/.test(key)) return 'dramatic_serious';
  if (/warm|reflect|sıcak|düşün/.test(key)) return 'warm_reflective';
  if (/close|punch|kapan|final/.test(key)) return 'punchy_closer';
  if (/explain|calm|sakin|açıkla|clear/.test(key)) return 'calm_explanatory';
  return 'curious';
}

function normalizePacingMode(raw) {
  const key = String(raw || '').trim().toLowerCase();
  if (PACING_MODES[key]) return key;
  if (/hook|kanca/.test(key)) return 'fast_hook';
  if (/accel|fast|quick|hızlan|curios/.test(key)) return 'accelerating_curiosity';
  if (/dramat|pause|reveal|durak|açılım/.test(key)) return 'dramatic_pause_reveal';
  if (/slow|empha|yavaş|vurgu|kritik/.test(key)) return 'slow_emphasis';
  if (/close|final|kapan/.test(key)) return 'crisp_closer';
  return 'steady_clear';
}

function sanitizeV3Tags(rawTags) {
  const list = Array.isArray(rawTags) ? rawTags : [];
  const out = [];
  for (const t of list) {
    const clean = String(t || '').toLowerCase().replace(/[\[\]]+/g, '').replace(/\s+/g, ' ').trim();
    if (!clean) continue;
    if (ALLOWED_V3_TAGS.includes(clean) && !out.includes(clean)) {
      out.push(clean);
    }
    if (out.length >= 3) break;
  }
  return out;
}

/**
 * ElevenLabs v3 ses etiketlerini ([curious], [pauses] vb.) temizleyerek
 * altyazı ve Remotion kelime senkronuyla birebir uyumlu saf metni döndürür.
 */
function stripV3AudioTags(taggedText) {
  return String(taggedText || '')
    .replace(/\[[^\[\]]*\]/g, ' ')
    .replace(/\s+([.,!?;:])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeWord(w) {
  return String(w || '').toLowerCase().replace(/[^0-9a-zçğıöşü]+/gi, '');
}

function exactSpokenTokens(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[\u2018\u2019\u02bc]/g, "'")
    .replace(/[^a-z0-9çğıöşü']+/gi, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

function spokenTokensMatchExactly(a, b) {
  const ta = exactSpokenTokens(a);
  const tb = exactSpokenTokens(b);
  return ta.length > 0 && ta.length === tb.length && ta.every((w, i) => w === tb[i]);
}

/**
 * Gemini'nin ürettiği v3_tagged_text içinde konuşma kelimelerinin 100% birebir korunduğundan emin olur;
 * eğer Gemini tek bir kelimeyi bile düşürdüyse, eklediyse veya değiştirdiyse orijinal konuşma metnine
 * temiz v3 etiketlerini enjekte ederek coverageReport'un asla bozulmamasını garanti eder.
 */
function enforceSafeV3Text(candidateTagged, cleanSource, tags, pacingMode) {
  const sourceClean = String(cleanSource || '').replace(/\s+/g, ' ').trim();
  const cand = String(candidateTagged || '').replace(/\s+/g, ' ').trim();
  const safeTags = sanitizeV3Tags(tags);

  if (cand) {
    // Yalnızca izinli v3 etiketlerini koru, bilinmeyen köşeli parantezleri ayıkla
    const filtered = cand.replace(/\[([^\[\]]+)\]/g, (_m, inner) => {
      const norm = String(inner || '').toLowerCase().replace(/\s+/g, ' ').trim();
      return ALLOWED_V3_TAGS.includes(norm) ? `[${norm}]` : '';
    }).replace(/\s+/g, ' ').trim();

    if (spokenTokensMatchExactly(sourceClean, stripV3AudioTags(filtered))) {
      return filtered;
    }
  }

  // Orijinal konuşma kelimelerini 1:1 koruyarak canlı v3 etiketleri uygula
  const candTagMatch = cand.match(/^\[([^\[\]]{1,24})\]/);
  const candLead = candTagMatch ? String(candTagMatch[1] || '').toLowerCase().replace(/\s+/g, ' ').trim() : '';
  const pickedTag = (candLead && ALLOWED_V3_TAGS.includes(candLead))
    ? candLead
    : (safeTags[0] || 'excited');
  return `[${pickedTag}] ${sourceClean}`.replace(/\s+/g, ' ').trim();
}

function pickKeyWords(text, preferredWords) {
  const cleanWords = String(text || '').split(/\s+/).filter(Boolean);
  const stop = new Set([
    've', 'veya', 'ama', 'fakat', 'için', 'gibi', 'bir', 'bu', 'şu', 'o', 'da', 'de', 'ki', 'mi', 'mı', 'mu', 'mü', 'ile', 'çok', 'daha', 'en',
    'the', 'and', 'for', 'with', 'that', 'this', 'from', 'your', 'you', 'are', 'was', 'were', 'have', 'has', 'had', 'not', 'but', 'into', 'about', 'what', 'when', 'why', 'how'
  ]);
  const out = [];
  const seen = new Set();

  if (Array.isArray(preferredWords)) {
    for (const item of preferredWords) {
      const rawW = typeof item === 'string' ? item : (item && item.word);
      const delivery = (item && typeof item === 'object' && item.delivery) ? String(item.delivery) : 'clear_stress';
      const norm = normalizeWord(rawW);
      if (!norm || seen.has(norm)) continue;
      // Metinde gerçekten geçen kelimeyi koru
      const actual = cleanWords.find((cw) => normalizeWord(cw) === norm);
      if (actual) {
        seen.add(norm);
        out.push({ word: actual.replace(/^[.,!?;:"'()]+|[.,!?;:"'()]+$/g, ''), delivery });
      }
      if (out.length >= 4) break;
    }
  }

  if (out.length < 2) {
    const candidates = cleanWords
      .map((w) => w.replace(/^[.,!?;:"'()]+|[.,!?;:"'()]+$/g, ''))
      .filter((w) => {
        const n = normalizeWord(w);
        return n.length >= 4 && !stop.has(n) && !seen.has(n);
      })
      .sort((a, b) => (/\d/.test(b) ? 1 : 0) - (/\d/.test(a) ? 1 : 0) || b.length - a.length);
    for (const c of candidates) {
      const n = normalizeWord(c);
      if (seen.has(n)) continue;
      seen.add(n);
      out.push({ word: c, delivery: /\d/.test(c) ? 'slow_and_heavy' : 'bright_punch' });
      if (out.length >= 3) break;
    }
  }
  return out;
}

/**
 * Giriş verisinden (storyboard.blocks[], scenes[] veya düz narration metni)
 * konuşma bloklarını ve varsa görsel zaman sınırlarını çıkarır.
 */
function extractInputSegments(input) {
  const opts = input || {};
  const sbBlocks = Array.isArray(opts.storyboard && opts.storyboard.blocks) ? opts.storyboard.blocks : [];
  if (sbBlocks.length) {
    return sbBlocks.map((b, idx) => {
      const spoken = String(
        b.narration_excerpt ||
        (b.text_layers && (b.text_layers.spoken_line || b.text_layers.body_text)) ||
        ''
      ).replace(/\s+/g, ' ').trim();
      const startSec = Number.isFinite(Number(b.start_sec)) ? Number(b.start_sec) : null;
      const endSec = Number.isFinite(Number(b.end_sec)) ? Number(b.end_sec) : null;
      const durSec = Number(b.duration_sec) || (startSec != null && endSec != null ? Math.max(0.6, endSec - startSec) : null);
      return {
        index: idx,
        spoken_text: spoken || `Sahne ${idx + 1}`,
        visual_goal: String(b.visual_goal || (b.text_layers && b.text_layers.top_text) || '').trim(),
        highlight_words: (b.emphasis && Array.isArray(b.emphasis.highlight_words)) ? b.emphasis.highlight_words : [],
        start_sec: startSec,
        end_sec: endSec,
        duration_sec: durSec
      };
    });
  }

  const rawScenes = Array.isArray(opts.scenes) ? opts.scenes : [];
  if (rawScenes.length) {
    return rawScenes
      .map((s) => (typeof s === 'string' ? { narration: s } : s))
      .filter((s) => s && String(s.narration || s.text || '').trim())
      .map((s, idx) => ({
        index: idx,
        spoken_text: String(s.narration || s.text || '').replace(/\s+/g, ' ').trim(),
        visual_goal: String(s.visual_goal || s.image_prompt || '').slice(0, 140),
        highlight_words: [],
        start_sec: null,
        end_sec: null,
        duration_sec: null
      }));
  }

  const narr = String(opts.narration || opts.story || opts.text || '').replace(/\s+/g, ' ').trim();
  if (!narr) return [];
  const sentences = narr.split(/(?<=[.!?…])\s+/).map((s) => s.trim()).filter(Boolean);
  const grouped = sentences.length >= 2 ? sentences : [narr];
  return grouped.map((line, idx) => ({
    index: idx,
    spoken_text: line,
    visual_goal: '',
    highlight_words: [],
    start_sec: null,
    end_sec: null,
    duration_sec: null
  }));
}

/**
 * Yerel Kural Motoru (Gemini anahtarı yoksa veya kota/hata durumunda devreye girer).
 * Noktalama (?, !, ...), sayısal vurgular, şaşkınlık/uyarı kelimeleri ve anlatım konumuna göre
 * tekdüze olmayan, ElevenLabs v3 uyumlu tempo + tonlama + duraklama planı üretir.
 */
function buildRuleBasedSegment(seg, index, total, channel) {
  const base = CHANNEL_BASELINES[channel] || CHANNEL_BASELINES.therapy;
  const text = seg.spoken_text || '';
  const hasQuestion = /\?/.test(text);
  const hasExclaim = /!/.test(text);
  const hasEllipsis = /\.\.\.|…|—/.test(text);
  const hasNumber = /\b\d+(?:[.,]\d+)?%?\b/.test(text);
  const hasSurprise = /\b(actually|never|secret|myth|wrong|shocking|hidden|trillion|ancient|aslında|gizli|efsane|yanlış|şaşırtıcı|inanılmaz|hiç|sır|yanılgı|tuzak)\b/i.test(text);
  const hasCaution = /\b(but|however|wait|warning|stop|danger|because|ama|ancak|fakat|bekle|dikkat|çünkü|nedeni|sebebi)\b/i.test(text);

  let dramaticRole = 'explanation';
  let emotionTone = 'energetic';
  let pacingMode = 'steady_clear';
  let tags = ['excited', 'curious'];
  let note = 'Konu ne olursa olsun yüksek enerjili, heyecanlı ve hızlı akışlı anlatım.';

  if (index === 0) {
    dramaticRole = 'hook_curiosity';
    emotionTone = hasQuestion ? 'curious' : (hasSurprise ? 'amazed' : 'energetic');
    pacingMode = 'fast_hook';
    tags = hasQuestion ? ['excited', 'curious'] : ['excited', 'amazed'];
    note = 'İlk saniyeden izleyiciyi yakalayan hiperaktif, çok heyecanlı ve yüksek tempolu kanca girişi.';
  } else if (index === total - 1) {
    dramaticRole = 'memorable_closer';
    emotionTone = 'punchy_closer';
    pacingMode = 'crisp_closer';
    tags = ['excited', 'confident'];
    note = 'Kapanış cümlesi düşmeden, enerjik ve akılda kalıcı yüksek hızla bitirilir.';
  } else if (hasSurprise || hasExclaim) {
    dramaticRole = 'surprise_twist';
    emotionTone = 'amazed';
    pacingMode = 'accelerating_curiosity';
    tags = ['amazed', 'excited'];
    note = 'Şaşırtıcı dönüm noktasında coşku zirveye çıkar ve tempo en yüksek hıza ulaşır.';
  } else if (hasEllipsis || (hasCaution && index >= Math.floor(total / 2))) {
    dramaticRole = 'dramatic_reveal';
    emotionTone = 'amazed';
    pacingMode = 'dramatic_pause_reveal';
    tags = ['urgent', 'excited'];
    note = 'Kritik açılım anı karamsarlaşmadan, hızlı ve heyecanlı bir vurguyla patlatılır.';
  } else if (hasNumber || hasCaution) {
    dramaticRole = 'critical_insight';
    emotionTone = 'energetic';
    pacingMode = 'slow_emphasis';
    tags = ['emphatic', 'excited'];
    note = 'Sayısal veri ve temel mekanizma yüksek enerjiyle ve net, dinamik vurguyla hızlıca aktarılır.';
  } else if (hasQuestion) {
    dramaticRole = 'tension_build';
    emotionTone = 'curious';
    pacingMode = 'accelerating_curiosity';
    tags = ['curious', 'excited'];
    note = 'Soru vurgusuyla merak hızlanarak canlı tutulur, beklemeden sonraki cümleye geçilir.';
  } else {
    dramaticRole = index % 2 === 1 ? 'curiosity_escalation' : 'clear_explanation';
    emotionTone = index % 2 === 1 ? 'curious' : 'energetic';
    pacingMode = index % 2 === 1 ? 'accelerating_curiosity' : 'steady_clear';
    tags = index % 2 === 1 ? ['intrigued', 'excited'] : ['playful', 'excited'];
    note = index % 2 === 1
      ? 'Ara sahnede merak ve heyecan hızlanarak tempo canlı tutulur.'
      : 'Bilgi hiç yavaşlamadan, coşkulu ve akıcı bir enerjiyle aktarılır.';
  }

  const paceSpec = PACING_MODES[pacingMode] || PACING_MODES.steady_clear;
  const speed = round2(clamp((paceSpec.speed + (base.base_speed - 1.15) * 0.45), 1.10, 1.20, 1.16));
  const v3Stability = 0.0;
  const styleVal = round2(clamp(
    base.base_style + (emotionTone === 'amazed' || emotionTone === 'energetic' ? 0.08 : 0),
    0.68,
    0.90,
    base.base_style
  ));
  const emphasisWords = pickKeyWords(text, seg.highlight_words);
  const v3Text = enforceSafeV3Text('', text, tags, pacingMode);

  return {
    index,
    dramatic_role: dramaticRole,
    emotion_tone: emotionTone,
    tone_label: EMOTION_TONES[emotionTone] || emotionTone,
    pacing_mode: pacingMode,
    pacing_label: paceSpec.label,
    speed,
    pause_before_sec: round2(paceSpec.pauseBefore),
    pause_after_sec: round2(paceSpec.pauseAfter),
    elevenlabs_v3: {
      model_id: ELEVENLABS_V3_MODEL,
      stability: v3Stability,
      similarity_boost: round2(base.base_similarity),
      style: styleVal,
      use_speaker_boost: true,
      speed
    },
    v3_audio_tags: sanitizeV3Tags(tags),
    v3_tagged_text: v3Text,
    clean_subtitle_text: stripV3AudioTags(v3Text),
    emphasis_words: emphasisWords,
    director_note: note,
    source: 'local_rule_engine'
  };
}

function ensureDynamicVariety(segments) {
  if (!Array.isArray(segments) || segments.length < 3) return segments;
  const speeds = segments.map((s) => Number(s.speed) || 1.15);
  const spread = Math.max(...speeds) - Math.min(...speeds);
  // Tüm parçalar neredeyse aynı hızda kaldıysa yüksek tempoyu bozmadan canlı kontrast ekle (1.11 - 1.20)
  if (spread < 0.06) {
    segments[0].speed = round2(clamp(segments[0].speed + 0.04, 1.11, 1.20, 1.19));
    segments[0].elevenlabs_v3.speed = segments[0].speed;
    const mid = Math.floor(segments.length / 2);
    segments[mid].speed = round2(clamp(segments[mid].speed - 0.04, 1.10, 1.18, 1.12));
    segments[mid].elevenlabs_v3.speed = segments[mid].speed;
  }
  return segments;
}

function attachTimingSync(segments, rawInputs, targetTotalSec) {
  const wordsPerSecBase = 2.65;
  const rawEst = segments.map((seg, i) => {
    const inp = rawInputs[i] || {};
    if (Number(inp.duration_sec) > 0.5) return Number(inp.duration_sec);
    const wc = Math.max(3, String(seg.clean_subtitle_text || '').split(/\s+/).filter(Boolean).length);
    const spd = Math.max(0.8, Number(seg.speed) || 1.0);
    return Math.max(1.2, (wc / (wordsPerSecBase * spd)) + (seg.pause_before_sec || 0) + (seg.pause_after_sec || 0));
  });
  const sumEst = rawEst.reduce((a, b) => a + b, 0) || 1;
  const hasExplicitSbBounds = rawInputs.every((r) => r.start_sec != null && r.end_sec != null && r.end_sec > r.start_sec);
  const finalTotal = hasExplicitSbBounds
    ? Math.max(...rawInputs.map((r) => Number(r.end_sec)))
    : (Number(targetTotalSec) > 1 ? Number(targetTotalSec) : sumEst);

  let cursor = 0;
  segments.forEach((seg, i) => {
    const inp = rawInputs[i] || {};
    let st;
    let en;
    if (hasExplicitSbBounds) {
      st = Number(inp.start_sec);
      en = Number(inp.end_sec);
    } else {
      const share = i === segments.length - 1
        ? Math.max(0.8, finalTotal - cursor)
        : Math.max(0.8, (rawEst[i] / sumEst) * finalTotal);
      st = cursor;
      en = Math.min(finalTotal, cursor + share);
      cursor = en;
    }
    seg.sync_start_sec = round2(st);
    seg.sync_end_sec = round2(en);
    seg.estimated_duration_sec = round2(Math.max(0.5, en - st));
  });

  return round2(finalTotal);
}

function buildPass1Prompt(topic, rawSegments, channel, lang) {
  const base = CHANNEL_BASELINES[channel] || CHANNEL_BASELINES.therapy;
  const lines = rawSegments.map((s, i) =>
    `${i}. [${s.start_sec != null ? `${s.start_sec}-${s.end_sec}s` : `Sahne ${i + 1}`}] "${s.spoken_text}"` +
    (s.visual_goal ? ` | Görsel: ${s.visual_goal}` : '')
  ).join('\n');

  return [
    'Sen ElevenLabs v3 seslendirme yönetmeni ve ses/tempo mimarısın.',
    `Kanal: ${channel} (${base.style_note})`,
    `Dil: ${lang === 'tr' ? 'Türkçe' : 'İngilizce'} (Yönetmen açıklamaları Türkçe olabilir, konuşma metni orijinal dilinde kalır).`,
    `Konu: ${topic || '(senaryodan çıkar)'}`,
    'GÖREV (Pass 1 — Hiperaktif, Çok Heyecanlı ve Hızlı Ses Yayı):',
    '- Konu ne olursa olsun (bilim, tarih, psikoloji, gizem) ses ASLA yavaş, karamsar, hüzünlü veya kötü bir olay anlatır gibi OLMASIN.',
    '- Her sahneyi çok heyecanlı, enerjik, hiperaktif ve sürükleyici bir hızda kurgula; sahneler arası canlı kontrastı yüksek hız bandında tut (1.12 - 1.20).',
    '- Sakin, ağır veya üzücü yavaşlatmalar (0.85 - 1.00) KESİNLİKLE kullanma; en düşük hız bile enerjik olsun (>= 1.12).',
    '- emotion_tone değeri şu listeden canlı/heyecanlı olanlardan seçilmeli: energetic, curious, amazed, punchy_closer.',
    '- pacing_mode değeri şu listeden biri olmalı: fast_hook, accelerating_curiosity, steady_clear, slow_emphasis, dramatic_pause_reveal, crisp_closer.',
    '',
    'SAHNELER:',
    lines,
    '',
    'Sadece geçerli JSON döndür.'
  ].join('\n');
}

function buildPass2Prompt(seg, arcRow, arcSummary, channel, total) {
  const base = CHANNEL_BASELINES[channel] || CHANNEL_BASELINES.therapy;
  return [
    'Sen ElevenLabs v3 (eleven_v3) ses yönetmenisin.',
    `Genel Ses Yayı: ${arcSummary}`,
    `Kanal Profili: ${channel} (${base.style_note})`,
    `Bölüm: ${seg.index + 1} / ${total}`,
    `Konuşma Metni (kelimeleri değiştirme/ekleme, sadece v3 ifadeleri ve doğal noktalama ekle): "${seg.spoken_text}"`,
    seg.visual_goal ? `Görsel Sahne Hedefi: ${seg.visual_goal}` : '',
    seg.highlight_words && seg.highlight_words.length ? `Ekranda Vurgulanan Kelimeler: ${seg.highlight_words.join(', ')}` : '',
    arcRow ? `Pass 1 Planı: rol=${arcRow.dramatic_role}, ton=${arcRow.emotion_tone}, tempo=${arcRow.pacing_mode}, hedef_hız=${arcRow.target_speed}` : '',
    '',
    'KURALLAR:',
    '- Konu ne olursa olsun anlatıcı ÇOK HEYECANLI, HİPERAKTİF ve HIZLI konuşsun; asla yavaş, üzgün, karamsar veya ağır tona düşmesin.',
    '- İzinli yüksek enerjili ElevenLabs v3 ses etiketleri: [excited], [amazed], [curious], [urgent], [playful], [intrigued], [confident], [emphatic].',
    '- [slowly], [sighs], [whispers], [quietly], [calm], [serious], [dramatic], [pauses], [short pause], [long pause] etiketlerini KULLANMA.',
    '- v3_tagged_text içine en fazla 1-2 canlı v3 etiketi yerleştir; konuşma kelimelerini eksiltme veya uydurma (altyazı ve Remotion zamanlamasıyla birebir uyumlu kalmalı).',
    '- speed değeri 1.12 ile 1.20 arasında (çok hızlı ve dinamik) olsun.',
    '- pause_before_sec 0.0, pause_after_sec 0.02 ile 0.06 arasında (en kısa bekleme) olsun.',
    '- v3_stability değeri 0.0 (Creative — maksimum heyecan ve ifade gücü) olsun.',
    '- style değeri 0.72 ile 0.90 arasında olsun.',
    '- emphasis_words içinde metinden 2-4 kilit kelime ve nasıl okunacağını (bright_punch, rising_inflection, clear_stress) belirt.',
    '- director_note alanında Türkçe olarak bu sahnedeki yüksek heyecan ve hızlı akışı kısaca açıkla.',
    'Sadece geçerli JSON döndür.'
  ].filter(Boolean).join('\n');
}

/**
 * Ana üretim fonksiyonu: Gemini Pass 1 + Pass 2 ile ElevenLabs v3 Uzun Ses, Tonlama ve Tempo Planı oluşturur.
 * Gemini yoksa veya hata/kota verirse yerel kural motoruna sorunsuz düşer.
 */
async function generateVoiceTempoPlan(opts) {
  const options = opts || {};
  const channel = ['therapy', 'chaos', 'epoch'].includes(String(options.channel || '').toLowerCase())
    ? String(options.channel).toLowerCase()
    : 'therapy';
  const lang = String(options.lang || 'en').toLowerCase() === 'tr' ? 'tr' : 'en';
  const topic = String(options.topic || (options.storyboard && options.storyboard.topic) || '').replace(/\s+/g, ' ').trim();
  const rawSegments = extractInputSegments(options);
  if (!rawSegments.length) {
    throw new Error('Ses ve tempo planı için senaryo, sahne listesi veya storyboard gerekli.');
  }

  const apiKey = String(options.apiKey || options.geminiApiKey || '').trim();
  const askJson = typeof options.askJson === 'function' ? options.askJson : null;
  const base = CHANNEL_BASELINES[channel] || CHANNEL_BASELINES.therapy;

  let pass1Gemini = false;
  let arcSummary = `${channel.toUpperCase()} kanalı için tekdüze olmayan, merak-gerilim-açıklama-kapanış dinamikli ElevenLabs v3 seslendirme yayı.`;
  let voiceOverview = base.style_note;
  let arcMap = new Map();

  // Pass 1: Genel ses yayı ve tempo haritası
  if (apiKey && askJson) {
    try {
      const p1 = await askJson(apiKey, buildPass1Prompt(topic, rawSegments, channel, lang), ARC_PASS_SCHEMA);
      if (p1 && Array.isArray(p1.segments) && p1.segments.length) {
        pass1Gemini = true;
        if (p1.arc_summary) arcSummary = String(p1.arc_summary).trim();
        if (p1.voice_direction_overview) voiceOverview = String(p1.voice_direction_overview).trim();
        p1.segments.forEach((row, i) => {
          const idx = Number.isInteger(Number(row.index)) ? Number(row.index) : i;
          arcMap.set(idx, row);
        });
      }
    } catch {
      pass1Gemini = false;
    }
  }

  // Pass 2: Her sahne/konuşma bloğu için ayrı ElevenLabs v3 derinleştirme
  const segments = [];
  let detailGemini = 0;
  let detailFallback = 0;

  for (let i = 0; i < rawSegments.length; i++) {
    const seg = rawSegments[i];
    const fallbackSeg = buildRuleBasedSegment(seg, i, rawSegments.length, channel);
    const arcRow = arcMap.get(i) || null;
    let built = null;

    if (apiKey && askJson) {
      try {
        const p2 = await askJson(
          apiKey,
          buildPass2Prompt(seg, arcRow, arcSummary, channel, rawSegments.length),
          SEGMENT_DETAIL_SCHEMA
        );
        if (p2 && typeof p2 === 'object') {
          const emotionTone = normalizeEmotionTone(p2.emotion_tone || (arcRow && arcRow.emotion_tone) || fallbackSeg.emotion_tone);
          const pacingMode = normalizePacingMode(p2.pacing_mode || (arcRow && arcRow.pacing_mode) || fallbackSeg.pacing_mode);
          const paceSpec = PACING_MODES[pacingMode] || PACING_MODES.steady_clear;
          const speed = round2(clamp(p2.speed ?? (arcRow && arcRow.target_speed), 0.82, 1.18, fallbackSeg.speed));
          const v3Stability = snapV3Stability(p2.v3_stability ?? fallbackSeg.elevenlabs_v3.stability);
          const similarityBoost = round2(clamp(p2.similarity_boost, 0.72, 0.92, base.base_similarity));
          const styleVal = round2(clamp(p2.style, 0.2, 0.85, base.base_style));
          const pauseBefore = round2(clamp(p2.pause_before_sec, 0, 0.45, paceSpec.pauseBefore));
          const pauseAfter = round2(clamp(p2.pause_after_sec, 0, 0.45, paceSpec.pauseAfter));
          const tags = sanitizeV3Tags(p2.v3_audio_tags);
          const effectiveTags = tags.length ? tags : fallbackSeg.v3_audio_tags;
          const safeV3Text = enforceSafeV3Text(p2.v3_tagged_text, seg.spoken_text, effectiveTags, pacingMode);
          const emphasisWords = pickKeyWords(seg.spoken_text, (p2.emphasis_words || []).concat(seg.highlight_words || []));

          built = {
            index: i,
            dramatic_role: String((arcRow && arcRow.dramatic_role) || fallbackSeg.dramatic_role),
            emotion_tone: emotionTone,
            tone_label: EMOTION_TONES[emotionTone] || emotionTone,
            pacing_mode: pacingMode,
            pacing_label: paceSpec.label,
            speed,
            pause_before_sec: pauseBefore,
            pause_after_sec: pauseAfter,
            elevenlabs_v3: {
              model_id: ELEVENLABS_V3_MODEL,
              stability: v3Stability,
              similarity_boost: similarityBoost,
              style: styleVal,
              use_speaker_boost: true,
              speed
            },
            v3_audio_tags: effectiveTags,
            v3_tagged_text: safeV3Text,
            clean_subtitle_text: stripV3AudioTags(safeV3Text),
            emphasis_words: emphasisWords,
            director_note: String(p2.director_note || fallbackSeg.director_note).trim(),
            source: 'gemini_v3_director'
          };
          detailGemini++;
        }
      } catch {
        built = null;
      }
    }

    if (!built) {
      built = fallbackSeg;
      detailFallback++;
    }
    segments.push(built);
  }

  // Pass 3: Monotonluk koruması ve zamanlama senkronu
  ensureDynamicVariety(segments);
  const totalDurationSec = attachTimingSync(segments, rawSegments, options.totalDuration);

  const combinedV3Script = segments.map((s) => s.v3_tagged_text).join(' ');
  const combinedCleanScript = segments.map((s) => s.clean_subtitle_text).join(' ');
  const speeds = segments.map((s) => s.speed);

  return {
    version: '1.0',
    generated_at: new Date().toISOString(),
    model_id: ELEVENLABS_V3_MODEL,
    topic: topic || rawSegments[0].spoken_text.slice(0, 80),
    channel,
    lang,
    source: detailGemini > 0 ? 'gemini_multipass' : 'local_rule_engine',
    pass_stats: {
      pass1_gemini: pass1Gemini,
      detail_passes: rawSegments.length,
      detail_gemini: detailGemini,
      detail_fallback: detailFallback
    },
    arc_summary: arcSummary,
    voice_direction_overview: voiceOverview,
    total_duration_sec: totalDurationSec,
    speed_range: {
      min: Math.min(...speeds),
      max: Math.max(...speeds)
    },
    combined_v3_script: combinedV3Script,
    combined_clean_script: combinedCleanScript,
    segments
  };
}

function formatReadableVoicePlan(plan) {
  const p = plan || {};
  const lines = [
    `# ElevenLabs v3 Uzun Ses, Tonlama ve Tempo Planı`,
    '',
    `- **Konu:** ${p.topic || '-'}`,
    `- **Kanal / Dil:** ${p.channel || 'therapy'} / ${p.lang || 'en'}`,
    `- **Model:** \`${p.model_id || ELEVENLABS_V3_MODEL}\``,
    `- **Kaynak:** ${p.source === 'gemini_multipass' ? 'Gemini Çok Aşamalı Ses Yönetmeni' : 'Yerel Kural Motoru (Güvenli Yedek)'}`,
    `- **Toplam Süre:** ${p.total_duration_sec || 0} sn | **Hız Aralığı:** ${p.speed_range ? `${p.speed_range.min}x – ${p.speed_range.max}x` : '-'}`,
    `- **Genel Ses Yayı:** ${p.arc_summary || '-'}`,
    `- **Anlatım Tarzı:** ${p.voice_direction_overview || '-'}`,
    '',
    '## Birleşik ElevenLabs v3 Metni',
    '```text',
    p.combined_v3_script || '',
    '```',
    '',
    '## Sahne / Blok Bazlı Tonlama, Tempo ve Parametre Planı',
    ''
  ];

  (p.segments || []).forEach((s) => {
    const v3 = s.elevenlabs_v3 || {};
    const emph = (s.emphasis_words || []).map((e) => `**${e.word}** (${e.delivery})`).join(', ') || '-';
    const tags = (s.v3_audio_tags || []).map((t) => `[${t}]`).join(' ') || '-';
    lines.push(`### Parça ${s.index + 1} · ${s.sync_start_sec}s – ${s.sync_end_sec}s (${s.estimated_duration_sec}s)`);
    lines.push(`- **Duygu / Ton:** ${s.tone_label} (\`${s.emotion_tone}\`) | **Rol:** \`${s.dramatic_role}\``);
    lines.push(`- **Tempo / Hız:** ${s.pacing_label} — **${s.speed}x** | **Duraklama:** Önce ${s.pause_before_sec}s / Sonra ${s.pause_after_sec}s`);
    lines.push(`- **ElevenLabs v3 Ayarları:** \`stability=${v3.stability}\`, \`similarity_boost=${v3.similarity_boost}\`, \`style=${v3.style}\`, \`speed=${v3.speed}\``);
    lines.push(`- **v3 Ses Etiketleri:** ${tags}`);
    lines.push(`- **Vurgulu Kelimeler:** ${emph}`);
    lines.push(`- **v3 Metni:** ${s.v3_tagged_text}`);
    lines.push(`- **Altyazı Metni (Saf):** ${s.clean_subtitle_text}`);
    lines.push(`- **Yönetmen Notu:** ${s.director_note}`);
    lines.push('');
  });

  return lines.join('\n');
}

function saveVoiceTempoPlan(dir, plan) {
  fs.mkdirSync(dir, { recursive: true });
  const jsonPath = path.join(dir, 'voice_tempo_plan.json');
  const mdPath = path.join(dir, 'voice_tempo_plan.md');
  const readable = formatReadableVoicePlan(plan);
  fs.writeFileSync(jsonPath, JSON.stringify(plan, null, 2), 'utf8');
  fs.writeFileSync(mdPath, readable, 'utf8');
  return { jsonPath, mdPath, readable };
}

/**
 * ElevenLabs TTS'in sembol, sayı aralığı, para birimi, kısaltma ve noktalama işaretlerini
 * bozulmadan, doğal insan spikeri gibi akıcı okumasını sağlar.
 */
function normalizeTextForElevenLabs(raw) {
  let s = stripV3AudioTags(String(raw || ''));
  if (!s) return '';
  s = s
    // Em-dash / en-dash / double hyphen -> doğal virgül nefesi
    .replace(/\s*[—–]+\s*/g, ', ')
    .replace(/\s+--\s+/g, ', ')
    // Yüzde aralıkları ve tekil yüzdeler (%18-35, 18-35%, %40, 40%)
    .replace(/%(\d+(?:\.\d+)?)\s*[-–]\s*(\d+(?:\.\d+)?)/g, '$1 to $2 percent')
    .replace(/(\d+(?:\.\d+)?)\s*[-–]\s*(\d+(?:\.\d+)?)%/g, '$1 to $2 percent')
    .replace(/%(\d+(?:\.\d+)?)/g, '$1 percent')
    .replace(/(\d+(?:\.\d+)?)%/g, '$1 percent')
    // Dolar kısaltmaları ($5M, $2.5B, $50K, $100)
    .replace(/\$(\d+(?:,\d{3})*(?:\.\d+)?)\s*B\b/gi, '$1 billion dollars')
    .replace(/\$(\d+(?:,\d{3})*(?:\.\d+)?)\s*M\b/gi, '$1 million dollars')
    .replace(/\$(\d+(?:,\d{3})*(?:\.\d+)?)\s*K\b/gi, '$1 thousand dollars')
    .replace(/\$(\d+(?:,\d{3})*(?:\.\d+)?)/g, '$1 dollars')
    // Sayı aralıkları (18-35 -> 18 to 35)
    .replace(/\b(\d+(?:\.\d+)?)\s*-\s*(\d+(?:\.\d+)?)\b/g, '$1 to $2')
    // Yaygın kısaltmalar ve semboller
    .replace(/\bvs\.?\b/gi, 'versus')
    .replace(/\be\.g\.?/gi, 'for example')
    .replace(/\bi\.e\.?/gi, 'that is')
    .replace(/\betc\.?/gi, 'and so on')
    .replace(/\s*&\s*/g, ' and ')
    // Fazla noktalama ve boşluk temizliği
    .replace(/([!?]){2,}/g, '$1')
    .replace(/\.{2,}/g, '.')
    .replace(/,\s*,+/g, ', ')
    .replace(/\s+([.,!?;:])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
  return s;
}

/**
 * Sahnenin ses/tempo planını gerçek ElevenLabs TTS çağrısı için canlı, ritmik ve
 * tekdüzelikten uzak ses parametrelerine ve modele uyumlu konuşma metnine dönüştürür.
 */
function resolveSceneTtsDelivery(vtPlan, sceneIndex, baseSettings, opts) {
  const options = opts || {};
  const base = Object.assign(
    { stability: 0.45, similarity_boost: 0.78, style: 0.35, use_speaker_boost: true, speed: 1.05 },
    baseSettings && typeof baseSettings === 'object' ? baseSettings : {}
  );
  const segs = Array.isArray(vtPlan && vtPlan.segments) ? vtPlan.segments : [];
  const seg = segs.find((s) => Number(s && s.index) === sceneIndex) || segs[sceneIndex] || null;
  const modelId = String(options.modelId || '').toLowerCase();
  const isV3 = modelId.includes('v3');
  const fallbackText = normalizeTextForElevenLabs(options.fallbackText || '');

  if (!seg) {
    return {
      text: fallbackText,
      voiceSettings: base,
      emotion_tone: 'steady',
      pacing_mode: 'steady_clear',
      applied: false
    };
  }

  const v3 = seg.elevenlabs_v3 || {};
  const tone = String(seg.emotion_tone || 'energetic');
  const energeticMode = options.energetic !== false;
  const isHighEnergy = energeticMode || tone === 'curious' || tone === 'amazed' || tone === 'energetic' || tone === 'punchy_closer';
  const isDramatic = !energeticMode && (tone === 'suspenseful' || tone === 'dramatic_serious');

  const livelyStability = isV3
    ? (energeticMode ? 0.0 : snapV3Stability(v3.stability != null ? v3.stability : 0.5))
    : round2(clamp(
      energeticMode ? 0.42 : (isHighEnergy ? 0.45 : (isDramatic ? 0.48 : 0.52)),
      0.35,
      0.65,
      base.stability
    ));
  const livelyStyle = round2(clamp(
    energeticMode
      ? Math.max(0.74, Number(v3.style) || 0.76)
      : (v3.style != null ? Math.min(0.75, Math.max(0.30, Number(v3.style))) : 0.48),
    0.30,
    0.85,
    energeticMode ? 0.75 : 0.48
  ));
  const baseSpeed = Math.max(energeticMode ? 1.12 : 0.90, Math.min(1.18, Number(base.speed) || 1.12));
  const targetSpeed = Math.max(energeticMode ? 1.12 : 0.88, Math.min(1.18, Number(seg.speed || v3.speed) || 1.12));
  const livelySpeed = round2(clamp(
    baseSpeed * 0.35 + targetSpeed * 0.65,
    energeticMode ? 1.12 : 0.90,
    1.18,
    baseSpeed
  ));
  const similarity = round2(clamp(v3.similarity_boost != null ? v3.similarity_boost : base.similarity_boost, 0.68, 0.92, 0.8));

  const cleanText = normalizeTextForElevenLabs(fallbackText || seg.clean_subtitle_text || seg.v3_tagged_text || '');
  let deliveredText = isV3
    ? enforceSafeV3Text(seg.v3_tagged_text, cleanText, seg.v3_audio_tags, seg.pacing_mode)
    : cleanText;
  if (isV3 && energeticMode) {
    deliveredText = deliveredText
      .replace(/\[(serious|slowly|whispers|calm|sighs|quietly|pauses|short pause|long pause)\]/gi, '')
      .replace(/\s+/g, ' ')
      .trim();
    if (!/^\[[a-z ]+\]/i.test(deliveredText)) {
      deliveredText = `[excited] ${deliveredText}`;
    }
  }
  const safeSpeed = round2(clamp(livelySpeed, energeticMode ? 1.12 : 0.90, 1.18, energeticMode ? 1.14 : 1.05));
  const safeStyle = round2(clamp(livelyStyle, energeticMode ? 0.72 : 0.30, 0.85, energeticMode ? 0.75 : 0.48));

  return {
    text: deliveredText,
    voiceSettings: {
      stability: livelyStability,
      similarity_boost: similarity,
      style: safeStyle,
      use_speaker_boost: base.use_speaker_boost !== false,
      speed: safeSpeed
    },
    emotion_tone: tone,
    pacing_mode: String(seg.pacing_mode || 'steady_clear'),
    applied: true
  };
}

module.exports = {
  ELEVENLABS_V3_MODEL,
  ALLOWED_V3_TAGS,
  EMOTION_TONES,
  PACING_MODES,
  CHANNEL_BASELINES,
  ARC_PASS_SCHEMA,
  SEGMENT_DETAIL_SCHEMA,
  snapV3Stability,
  stripV3AudioTags,
  normalizeTextForElevenLabs,
  extractInputSegments,
  buildRuleBasedSegment,
  generateVoiceTempoPlan,
  formatReadableVoicePlan,
  saveVoiceTempoPlan,
  resolveSceneTtsDelivery
};
