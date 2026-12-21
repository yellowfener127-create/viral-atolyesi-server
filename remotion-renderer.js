'use strict';

/**
 * İzole Yerel Remotion Sahne Render Motoru Köprüsü.
 *
 * - Mevcut üretim modlarını (kenburns, animated, vector_card, storyboard_anim) bozmaz.
 * - Görsel hikâye senaryosunu / sahne planını seslendirme zaman damgalarıyla (sceneAudio)
 *   kare-kare hizalayarak 9:16 dikey Remotion (React/HTML/CSS/SVG) inputProps'una dönüştürür.
 * - Harici ücretli video API'sine bağlanmadan tamamen yerel Chrome + Remotion ile MP4 üretir.
 * - Bağımlılık/paket/tarayıcı/render hatası durumunda üst akışın güvenli yedek motora
 *   düşmesi için net, yapılandırılmış hata ve durum bilgisi döner.
 */

const fs = require('fs');
const path = require('path');
const storyboardRenderer = require('./storyboard-renderer');
const artDirector = require('./art-director');
const visualStoryboard = require('./visual-storyboard');
const docConfig = require('./documentary-config');

const FPS = 30;
const OUT_W = 1080;
const OUT_H = 1920;
const ENTRY_POINT = path.join(__dirname, 'remotion', 'index.js');
const COMPOSITION_ID = 'StoryboardVideo';

const SAFE_ZONES = Object.freeze({
  hookBanner: Object.freeze({ yMin: 0, yMax: 364 }),
  stepBar: Object.freeze({ yMin: 374, yMax: 448 }),
  bodyText: Object.freeze({ yMin: 458, yMax: 626 }),
  cardStage: Object.freeze({ yMin: 638, yMax: 1084 }),
  subtitleCorridor: Object.freeze({ yMin: 1106, yMax: 1272 }),
  bottomLabel: Object.freeze({ yMin: 1308, yMax: 1360 }),
  progressBar: Object.freeze({ yMin: 1384, yMax: 1408 }),
  leftMargin: 64,
  rightMargin: 120,
  bottomMargin: 512
});

const FREEFORM_SAFE_BOUNDS = Object.freeze({
  xMin: 64,
  xMax: 960,
  yMin: 120,
  yMax: 1665,
  width: 896,
  height: 1545,
  rightMargin: 120,
  bottomMargin: 255
});

// Sabit ve tutarlı alt güvenli altyazı konumu: tüm sahnelerde mobil izleme için alt güvenli bantta
// (y: 1445..1665, alt platform arayüz boşluğu 255px) sabit kalır; böylece üst + orta + alt yarı
// (y: 100..1420) dev görseller ve anlatıcı karakter için tam ekran dengeli kullanılır, alt %35 boş kalmaz.
const FIXED_SUBTITLE_ANCHOR = Object.freeze({
  xMin: 64,
  xMax: 960,
  yMin: 1445,
  yMax: 1665,
  width: 896,
  height: 220
});

// Kelime seslendirilmeden hemen önce (~133ms @ 30fps) ekrana kümülatif olarak girer.
const PRE_SPEECH_LEAD_FRAMES = 4;

const REQUIRED_PACKAGES = Object.freeze([
  'remotion',
  '@remotion/bundler',
  '@remotion/renderer',
  'react',
  'react-dom'
]);

const CHROME_CANDIDATES = Object.freeze([
  process.env.REMOTION_BROWSER_EXECUTABLE || '',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
]);

let cachedBundle = null;
let cachedBundleMtime = 0;

function detectBrowserExecutable() {
  for (const candidate of CHROME_CANDIDATES) {
    const clean = String(candidate || '').trim();
    if (clean && fs.existsSync(clean)) return clean;
  }
  return null;
}

function checkRemotionAvailability() {
  const missingPackages = [];
  for (const pkg of REQUIRED_PACKAGES) {
    try {
      require.resolve(pkg);
    } catch {
      missingPackages.push(pkg);
    }
  }
  const browserExecutable = detectBrowserExecutable();
  const entryExists = fs.existsSync(ENTRY_POINT);
  const available = missingPackages.length === 0 && entryExists;
  let reason = '';
  if (!entryExists) reason = 'Remotion giriş dosyası bulunamadı (remotion/index.js).';
  else if (missingPackages.length) reason = `Eksik Remotion paketleri: ${missingPackages.join(', ')}`;
  return {
    available,
    missingPackages,
    browserExecutable,
    entryPoint: ENTRY_POINT,
    compositionId: COMPOSITION_ID,
    reason
  };
}

function normalizeToken(word) {
  return String(word || '').toLowerCase().replace(/[^0-9a-zçğıöşü]+/gi, '');
}

/**
 * Konuşma kelimelerini 3–5 kelimelik akıcı kinetik cümle gruplarına böler;
 * kelime zaman damgaları (spokenFrame) varsa geçişleri konuşmaya kilitler.
 */
function chunkTokensForKineticFlow(tokens, durationInFrames, fps, opts) {
  const options = opts || {};
  const isLastBlock = Boolean(options.isLastBlock);
  const list = Array.isArray(tokens) ? tokens : [];
  const totalF = Math.max(15, Number(durationInFrames) || 60);
  if (!list.length) return [];

  // 3–5 kelimelik okunaklı gruplar oluştur (noktalama sonlarında doğal kırılım)
  const rawChunks = [];
  let cur = [];
  for (let i = 0; i < list.length; i++) {
    const tok = list[i];
    cur.push(tok);
    const endsSentence = /[.!?;:,…]$/.test(String(tok.word || ''));
    const remain = list.length - 1 - i;
    if (cur.length >= 4 || (cur.length >= 3 && endsSentence) || (cur.length >= 3 && remain === 2)) {
      rawChunks.push(cur);
      cur = [];
    }
  }
  if (cur.length) {
    if (rawChunks.length && cur.length === 1 && rawChunks[rawChunks.length - 1].length <= 4) {
      rawChunks[rawChunks.length - 1].push(cur[0]);
    } else {
      rawChunks.push(cur);
    }
  }

  const n = rawChunks.length;
  const minSpan = Math.min(12, Math.floor(totalF / Math.max(1, n)));
  const starts = [0];
  for (let c = 1; c < n; c++) {
    const firstTok = rawChunks[c][0];
    const spokenF = firstTok && Number.isFinite(firstTok.spokenFrame)
      ? Math.max(0, firstTok.spokenFrame - PRE_SPEECH_LEAD_FRAMES)
      : null;
    const evenF = Math.round((totalF * c) / n);
    let candidate = spokenF != null ? spokenF : evenF;
    const minAllowed = starts[c - 1] + minSpan;
    const maxAllowed = totalF - (n - c) * minSpan;
    candidate = Math.max(minAllowed, Math.min(maxAllowed, candidate));
    starts.push(candidate);
  }

  const STOPWORDS = new Set([
    'the', 'and', 'for', 'with', 'that', 'this', 'from', 'your', 'into', 'when', 'what', 'then',
    'bir', 'için', 'ile', 'ama', 'gibi', 'daha', 'çok', 'olarak', 'bu', 've', 'da', 'de'
  ]);

  return rawChunks.map((chunkTokens, idx) => {
    const fromFrame = starts[idx];
    const toFrame = idx === n - 1 ? totalF : starts[idx + 1];
    const span = Math.max(8, toFrame - fromFrame);
    // Son sahnenin kapanış cümlesi yarım kesilmesin: son kelime en geç bitişten ~0.45s önce ekrana gelir
    const tailHold = (isLastBlock && idx === n - 1) ? Math.min(14, Math.floor(span * 0.35)) : 3;
    const maxReveal = Math.max(2, span - tailHold);
    let prevReveal = -2;
    const localTokens = chunkTokens.map((tok, tIdx) => {
      const relSpoken = Number.isFinite(tok.spokenFrame)
        ? Math.max(0, Math.min(span - 2, tok.spokenFrame - fromFrame))
        : Math.round((maxReveal * tIdx) / Math.max(1, chunkTokens.length));
      // Kelime okunmadan hemen önce (~4 kare / ~133ms) ekrana girer ve blok sonuna dek silinmeden kalır
      let revealFrame;
      if (tIdx === 0) {
        revealFrame = 0;
      } else if (Number.isFinite(tok.spokenFrame)) {
        const rawLead = Math.max(0, relSpoken - PRE_SPEECH_LEAD_FRAMES);
        revealFrame = Math.max(prevReveal + 2, Math.min(maxReveal, rawLead));
      } else {
        const evenLead = Math.round((maxReveal * tIdx) / Math.max(1, chunkTokens.length));
        revealFrame = Math.max(prevReveal + 2, Math.min(maxReveal, evenLead));
      }
      prevReveal = revealFrame;

      const relAppear = tok.isHighlighted
        ? Math.max(revealFrame, Math.min(Math.max(2, span - 3), (tok.appearFrame || 0) - fromFrame))
        : revealFrame;
      return Object.assign({}, tok, {
        revealFrame,
        chunkSpokenFrame: relSpoken,
        chunkAppearFrame: tok.isHighlighted ? (tok.audioSynced ? relAppear : revealFrame) : revealFrame
      });
    });

    // Her cümle grubunda en az 1 güçlü anahtar kelime vurgulu olsun (hiçbir sahne donuk/düz kalmasın)
    if (localTokens.length && !localTokens.some((t) => t.isHighlighted)) {
      let bestIdx = 0;
      let bestScore = -1;
      for (let tIdx = 0; tIdx < localTokens.length; tIdx++) {
        const clean = normalizeToken(localTokens[tIdx].word);
        const score = (STOPWORDS.has(clean) ? 0 : 10) + clean.length;
        if (score > bestScore) {
          bestScore = score;
          bestIdx = tIdx;
        }
      }
      localTokens[bestIdx] = Object.assign({}, localTokens[bestIdx], {
        isHighlighted: true,
        autoHighlighted: true,
        chunkAppearFrame: localTokens[bestIdx].revealFrame
      });
    }

    return {
      index: idx,
      fromFrame,
      toFrame,
      durationInFrames: span,
      cumulative: true,
      tokens: localTokens
    };
  });
}

const BEAT_EFFECTS = Object.freeze(['pulse_ring', 'spark_burst', 'arrow_sweep', 'wave_ripple']);
const SEMANTIC_BEAT_FAMILIES = Object.freeze({
  cold_splash: ['cold_splash', 'water_molecule', 'nerve_signal', 'heart_pulse'],
  water_molecule: ['water_molecule', 'cold_splash', 'breath_lungs', 'shield_protect'],
  nerve_signal: ['nerve_signal', 'brain_signal', 'heart_pulse', 'eye_perception'],
  heart_pulse: ['heart_pulse', 'breath_lungs', 'nerve_signal', 'scale_balance'],
  breath_lungs: ['breath_lungs', 'heart_pulse', 'scale_balance', 'sleep_moon'],
  brain_signal: ['brain_signal', 'eye_perception', 'nerve_signal', 'lightbulb'],
  eye_perception: ['eye_perception', 'brain_signal', 'lightbulb', 'nerve_signal'],
  scale_balance: ['scale_balance', 'breath_lungs', 'shield_protect', 'heart_pulse'],
  bee_honey: ['bee_honey', 'honeycomb', 'shield_protect', 'water_molecule'],
  honeycomb: ['honeycomb', 'bee_honey', 'shield_protect', 'process_timeline'],
  shield_protect: ['shield_protect', 'scale_balance', 'heart_pulse', 'breath_lungs'],
  sleep_moon: ['sleep_moon', 'breath_lungs', 'brain_signal', 'scale_balance'],
  money_growth: ['money_growth', 'comparison_bars', 'scale_balance', 'clock_anim'],
  cosmos_space: ['cosmos_space', 'lightbulb', 'clock_anim', 'eye_perception'],
  traffic_scene: ['traffic_scene', 'comparison_bars', 'clock_anim', 'scale_balance']
});
const BEAT_MICRO_MOTIFS = Object.freeze([
  'nerve_signal',
  'heart_pulse',
  'breath_lungs',
  'brain_signal',
  'eye_perception',
  'water_molecule',
  'scale_balance',
  'shield_protect',
  'lightbulb',
  'clock_anim'
]);

/**
 * Her saniye (~1.0s) ve konuşmadaki kelimelerle uyumlu yeni görsel vuruşlar (visualBeats) üretir:
 * 3-4 saniyelik sahnelerin donuk kalmasını engeller; her saniye yeni kavram etiketi,
 * konuya uygun mini simge, hareket efekti ve akış adımı devreye girer.
 */
function buildVisualBeatsForBlock(bodyText, tokens, durationInFrames, fps, primaryMotif, secondaryMotif, lang) {
  const safeFps = Math.max(24, Number(fps) || FPS);
  const totalF = Math.max(15, Number(durationInFrames) || 60);
  const beatCount = Math.max(2, Math.min(6, Math.round(totalF / safeFps)));
  const tokList = Array.isArray(tokens) ? tokens : [];
  const isTr = String(lang || '').toLowerCase() === 'tr';
  const stopWords = new Set([
    'the', 'and', 'for', 'with', 'that', 'this', 'from', 'your', 'into', 'when', 'what', 'then', 'about', 'there', 'they',
    'bir', 'için', 'ile', 'ama', 'gibi', 'daha', 'çok', 'olarak', 'bu', 've', 'da', 'de', 'ise', 'senin'
  ]);

  const beats = [];
  let prevMotif = '';
  for (let i = 0; i < beatCount; i++) {
    const fromFrame = Math.round((totalF * i) / beatCount);
    const toFrame = i === beatCount - 1 ? totalF : Math.round((totalF * (i + 1)) / beatCount);

    // Bu saniye aralığında konuşulan kelimeleri topla
    const sliceToks = tokList.filter((t, tIdx) => {
      const f = Number.isFinite(t.spokenFrame)
        ? t.spokenFrame
        : Math.round((totalF * tIdx) / Math.max(1, tokList.length));
      return f >= fromFrame - 4 && f < toFrame + 2;
    });
    const sliceText = sliceToks.map((t) => t.word).join(' ') || String(bodyText || '');

    // Bu saniyedeki en güçlü kavram kelimesini seç
    let keyword = '';
    const highlighted = sliceToks.find((t) => t.isHighlighted && normalizeToken(t.word).length >= 2);
    if (highlighted) {
      keyword = String(highlighted.word).replace(/^[^0-9A-Za-zÇĞİÖŞÜçğıöşü%+-]+|[^0-9A-Za-zÇĞİÖŞÜçğıöşü%+-]+$/g, '');
    } else {
      const content = sliceToks
        .map((t) => String(t.word).replace(/^[^0-9A-Za-zÇĞİÖŞÜçğıöşü%+-]+|[^0-9A-Za-zÇĞİÖŞÜçğıöşü%+-]+$/g, ''))
        .filter((w) => w.length >= 3 && !stopWords.has(normalizeToken(w)))
        .sort((a, b) => b.length - a.length);
      keyword = content[0] || (isTr ? `AN 0${i + 1}` : `BEAT 0${i + 1}`);
    }

    const inferred = artDirector.inferRichMotifFromText(sliceText);
    const family = SEMANTIC_BEAT_FAMILIES[primaryMotif] || SEMANTIC_BEAT_FAMILIES[secondaryMotif] || BEAT_MICRO_MOTIFS;
    const candidateList = [
      inferred !== 'smart_emblem' ? inferred : '',
      i === 0 ? primaryMotif : '',
      i === 1 ? secondaryMotif : '',
      family[i % family.length],
      family[(i + 1) % family.length],
      family[(i + 2) % family.length]
    ].filter((m) => m && m !== 'smart_emblem' && m !== 'character');
    const motif = candidateList.find((m) => m !== prevMotif) || family[i % family.length];
    prevMotif = motif;

    beats.push({
      beatIndex: i,
      fromFrame,
      toFrame,
      keyword: keyword.toUpperCase().slice(0, 16),
      motif,
      effect: BEAT_EFFECTS[i % BEAT_EFFECTS.length],
      flowStepIndex: Math.min(2, Math.floor((i / Math.max(1, beatCount - 1)) * 2.2))
    });
  }
  return beats;
}

const GLOBAL_FRESH_SUBJECT_POOL = Object.freeze([
  'goldfish_swim',
  'goldfish_lever',
  'fishbowl_vs_tank',
  'calendar_timeline',
  'crossed_timer',
  'hand_joint',
  'synovial_bubbles',
  'xray_compare',
  'clinical_study',
  'calendar_years',
  'octopus_creature',
  'three_hearts',
  'gills_ocean',
  'tentacle_neurons',
  'dna_evolution',
  'ocean_deep',
  'prism_light',
  'compass_map',
  'book_pages',
  'hourglass_sand',
  'mirror_reflection',
  'seed_sprout',
  'chess_strategy',
  'megaphone_voice',
  'battery_charge',
  'mountain_peak',
  'puzzle_connect',
  'coffee_steam',
  'brain_signal',
  'nerve_signal',
  'heart_pulse',
  'breath_lungs',
  'cold_splash',
  'finger_tap',
  'pen_write',
  'lock_unlock',
  'phone_screen',
  'gauge_counter',
  'versus_split',
  'eye_perception',
  'scale_balance',
  'shield_protect',
  'lightbulb',
  'clock_anim',
  'sound_waves',
  'magnet_focus',
  'water_molecule',
  'word_speech',
  'money_growth',
  'sleep_moon',
  'cosmos_space',
  'comparison_bars',
  'process_timeline',
  'spark_gear',
  'arrow'
]);

const EVENT_DRAMA_TYPES = Object.freeze([
  'lightning_strike_drama',
  'origin_craft_evolution',
  'myth_shatter_fact',
  'physics_force_motion',
  'biology_internal_action',
  'history_timeline_shift',
  'experiment_compare_drama',
  'causal_chain_reaction'
]);

const NO_HOST_EVENT_NICHES = Object.freeze([
  'epoch',
  'umut',
  'myths',
  'myth',
  'myths_science',
  'myths_history',
  'efsaneler',
  'origins',
  'origin',
  'koken'
]);

function isNoHostEventNiche(opts) {
  const o = opts && typeof opts === 'object' ? opts : {};
  const sb = o.storyboard && typeof o.storyboard === 'object' ? o.storyboard : {};
  if (o.noHostCharacter === false) return false;
  if (o.noHostCharacter === true || o.eventAnimationMode === true) return true;
  if (sb.no_host_character === true || sb.event_animation_mode === true) return true;
  const candidates = [
    o.nicheId,
    o.niche,
    sb.niche_id,
    sb.niche,
    o.channel,
    sb.channel,
    o.artDirection && o.artDirection.channel
  ]
    .map((v) => String(v || '').trim().toLowerCase())
    .filter(Boolean);
  for (const val of candidates) {
    if (NO_HOST_EVENT_NICHES.includes(val)) return true;
    if (/^(epoch|myth|origin|efsane|koken|köken)/i.test(val)) return true;
  }
  const textBlob = [
    o.topic,
    sb.topic,
    Array.isArray(sb.blocks) ? sb.blocks.map((b) => (b && (b.narration_excerpt || (b.text_layers && b.text_layers.spoken_line))) || '').join(' ') : ''
  ].filter(Boolean).join(' ').trim();
  if (textBlob && visualStoryboard.isScientificFactualNoHostTopic(textBlob)) {
    return true;
  }
  return false;
}

function inferEventDramaForSentence(text, index, total, nicheId, prevEventType, lang) {
  const s = String(text || '').toLowerCase();
  const isTr = String(lang || '').toLowerCase() === 'tr';
  const niche = String(nicheId || '').trim().toLowerCase();
  let eventType = '';
  let explicitTrigger = false;

  if (/\b(lightning|thunder|storm|bolt|strike|spire|tower|conductor|electric|charge|cloud)\b|yıldırım|şimşek|fırtına|paratoner|iletken|bulut|çarp/i.test(s)) {
    eventType = 'lightning_strike_drama';
    explicitTrigger = true;
  } else if (/\b(myth|false|wrong|believe|actually|debunk|truth|misconception|really)\b|efsane|yanlış|sanılır|inanılır|aslında|gerçek|yanılgı/i.test(s)) {
    eventType = 'myth_shatter_fact';
  } else if (/\b(origin|invent|invented|design|designed|pocket|button|jeans|collar|habit|everyday|object|craft|tool|purpose|originally)\b|köken|icat|tasarım|cep|düğme|alışkanlık|eşya|aslen|üretil/i.test(s)) {
    eventType = 'origin_craft_evolution';
  } else if (/\b(history|ancient|century|roman|medieval|king|war|empire|ago|years|era|tradition)\b|tarih|antik|yüzyıl|roma|ortaçağ|eski|imparator|savaş|gelenek/i.test(s)) {
    eventType = 'history_timeline_shift';
  } else if (/\b(gravity|light|speed|water|space|cold|heat|sound|pressure|force|energy|wave|magnet|orbit|earth|fire)\b|yerçekimi|ışık|hız|basınç|kuvvet|enerji|dalga|mıknatıs|uzay|sıcak|soğuk|su\b/i.test(s)) {
    eventType = 'physics_force_motion';
  } else if (/\b(brain|memory|body|animal|heart|fish|goldfish|blood|cell|eye|sleep|nerve|muscle|breath|stomach)\b|beyin|hafıza|vücut|hayvan|kalp|balık|kan\b|hücre|göz|uyku|sinir|nefes/i.test(s)) {
    eventType = 'biology_internal_action';
  } else if (/\b(compare|percent|twice|double|more|less|experiment|test|study|proof|data|ratio|times)\b|karşılaştır|yüzde|iki kat|deney|test|kanıt|fark|oran|kez/i.test(s)) {
    eventType = 'experiment_compare_drama';
  }

  const rotation = niche.startsWith('origin')
    ? ['origin_craft_evolution', 'history_timeline_shift', 'causal_chain_reaction', 'experiment_compare_drama', 'physics_force_motion', 'biology_internal_action']
    : ['myth_shatter_fact', 'physics_force_motion', 'experiment_compare_drama', 'causal_chain_reaction', 'biology_internal_action', 'history_timeline_shift'];

  if (!eventType || (!explicitTrigger && eventType === prevEventType)) {
    const startOffset = Number(index) || 0;
    let picked = '';
    for (let off = 0; off < rotation.length; off++) {
      const cand = rotation[(startOffset + off) % rotation.length];
      if (cand !== prevEventType) {
        picked = cand;
        break;
      }
    }
    eventType = picked || 'causal_chain_reaction';
  }

  const PHASE_MAP = {
    lightning_strike_drama: isTr ? ['FIRTINA BULUTU', 'YÜK BİRİKİMİ', '2× ÇARPMA'] : ['STORM CLOUD', 'CHARGE BUILD', '2× STRIKE'],
    origin_craft_evolution: isTr ? ['İLK İHTİYAÇ', 'TASARIM EVRİMİ', 'BUGÜNKÜ HALİ'] : ['ORIGINAL NEED', 'CRAFT SHIFT', 'MODERN OBJECT'],
    myth_shatter_fact: isTr ? ['YAYGIN EFSANE', 'KIRILMA ANI', 'GERÇEK KANIT'] : ['COMMON MYTH', 'SHATTER TEST', 'VERIFIED FACT'],
    physics_force_motion: isTr ? ['ETKİ KUVVETİ', 'ENERJİ AKIŞI', 'FİZİKSEL SONUÇ'] : ['APPLIED FORCE', 'ENERGY WAVE', 'PHYSICAL RESULT'],
    biology_internal_action: isTr ? ['UYARAN SİNYAL', 'İÇ MEKANİZMA', 'CANLI TEPKİ'] : ['TRIGGER SIGNAL', 'INTERNAL FLOW', 'BIO RESPONSE'],
    history_timeline_shift: isTr ? ['ESKİ ÇAĞ', 'DÖNÜM NOKTASI', 'GÜNÜMÜZ'] : ['ORIGIN ERA', 'TURNING POINT', 'TODAY'],
    experiment_compare_drama: isTr ? ['HİPOTEZ', 'CANLI TEST', 'NET SONUÇ'] : ['HYPOTHESIS', 'LIVE TEST', 'CLEAR RESULT'],
    causal_chain_reaction: isTr ? ['İLK TETİK', 'ZİNCİR ETKİ', 'SONUÇ'] : ['FIRST TRIGGER', 'CHAIN EFFECT', 'OUTCOME']
  };

  return {
    eventType,
    phaseLabels: PHASE_MAP[eventType] || PHASE_MAP.causal_chain_reaction
  };
}

function resolveChannelRecLabel(channel, explicitLabel) {
  const custom = String(explicitLabel || '').replace(/\s+/g, ' ').trim();
  if (custom) return custom.toUpperCase().slice(0, 24);
  const raw = String(channel || 'therapy').trim().toLowerCase();
  if (raw === 'therapy' || raw === 'terapi' || raw === 'therapylab' || raw === 'therapy lab') return 'THERAPY LAB';
  if (raw === 'neuro' || raw === 'neurolab' || raw === 'neuro lab') return 'NEURO LAB';
  if (raw === 'chaos' || raw === 'kaos' || raw === 'chaoslab' || raw === 'chaos lab') return 'CHAOS LAB';
  if (raw === 'signal' || raw === 'signallab' || raw === 'signal lab') return 'SIGNAL LAB';
  if (raw === 'epoch' || raw === 'umut' || raw === 'epochlab' || raw === 'epoch lab') return 'EPOCH LAB';
  if (raw === 'logic' || raw === 'logiclab' || raw === 'logic lab') return 'LOGIC LAB';
  if (raw === 'origins' || raw === 'origin' || raw === 'originlab' || raw === 'origin lab' || raw === 'koken') return 'ORIGIN LAB';
  if (raw === 'chrono' || raw === 'chorono' || raw === 'chronolab' || raw === 'chrono lab') return 'CHRONO LAB';
  if (raw === 'cosmos' || raw === 'cosmoslab' || raw === 'cosmos lab') return 'COSMOS LAB';
  if (raw === 'bio' || raw === 'biolab' || raw === 'bio lab') return 'BIO LAB';
  if (raw === 'whatif' || raw === 'what_if' || raw === 'whatiflab' || raw === 'what if lab') return 'WHAT IF LAB';
  if (raw === 'myths_science') return 'MYTHS SCIENCE';
  if (raw === 'myths_history') return 'MYTHS HISTORY';
  if (raw === 'myths' || raw === 'myth' || raw === 'efsaneler') return 'MYTHS LAB';
  if (raw === 'whatif' || raw === 'what_if' || raw === 'yaoyleolsaydi') return 'WHAT IF LAB';
  return raw.toUpperCase().slice(0, 24) || 'THERAPY LAB';
}

/**
 * Versiyon 2 (Kutu Zorunluluğu Olmayan, Kalıcı ve Bağlantılı Görsel Akış) için:
 * - Her anlamlı görsel/simge video boyunca TEK SEFER girer (3-5 kez gereksiz tekrar etmez)
 *   ve sahnede kalıcı (persist_on_stage) kalır.
 * - Yeni fikir/kavram geldikçe önceki kalıcı öğelere ok/ilişki çizgisiyle bağlanarak
 *   büyüyen, kopuk olmayan bir görsel anlatı kurar.
 */
function buildInstantVisualTimeline(rawInstantVisuals, tokens, durationInFrames, fps, opts) {
  const options = opts || {};
  const totalF = Math.max(15, Number(durationInFrames) || 60);
  const tokList = Array.isArray(tokens) ? tokens : [];
  const accent = options.accent || '#38BDF8';
  const secondary = options.secondary || '#34D399';
  const lang = options.lang || 'en';
  const globalSeen = options.globalEnteredSubjects instanceof Set ? options.globalEnteredSubjects : new Set();
  const prevBlockAnchor = options.prevBlockAnchor || null;

  const dataVisualsOn = options.dataVisuals !== undefined
    ? Boolean(options.dataVisuals)
    : docConfig.loadDocConfig().data_visuals;
  const heroWord = String(options.heroWord || '').trim().toLowerCase();
  const hasInputCues = Boolean(Array.isArray(rawInstantVisuals) && rawInstantVisuals.length >= 1);
  const isGeminiDirected = Boolean(options.isGeminiDirected);
  const baseCues = hasInputCues
    ? rawInstantVisuals
    : visualStoryboard.buildLocalInstantVisuals({
      index: options.blockIndex || 0,
      spoken_segment: tokList.map((t) => t.word).join(' ') || options.bodyText || ''
    }, lang, {
      dataVisuals: dataVisualsOn,
      heroWord,
      hookVisual: options.hookVisual || '',
      isLastBlock: Boolean(options.isLastBlock)
    });

  const topicContextEarly = String(options.topicContext || options.bodyText || '').trim();
  const domainKeyEarly = visualStoryboard.detectTopicDomain(topicContextEarly);
  const domainSafeEarly = visualStoryboard.DOMAIN_SAFE_FALLBACKS[domainKeyEarly] || visualStoryboard.DOMAIN_SAFE_FALLBACKS.general_editorial;

  const tempoPacingOn = options.tempoPacing !== undefined
    ? Boolean(options.tempoPacing)
    : docConfig.loadDocConfig().tempo_pacing;
  const durSec = totalF / Math.max(1, fps);
  const maxCuesForDur = tempoPacingOn
    ? Math.max(4, Math.min(8, Math.ceil(durSec / 2.2)))
    : 4;
  let workingCues = [...baseCues];

  // Gemini'nin kendi elements listesindeki gerçek sahne öğelerini (narrator/character/ui_card hariç) topla
  const geminiElementSubjects = (Array.isArray(options.blockElements) ? options.blockElements : [])
    .filter((el) => el && el.kind !== 'character' && el.type !== 'character' && el.kind !== 'ui_card' && el.kind !== 'badge')
    .map((el) => visualStoryboard.sanitizeFreeSubject(el.name || ''))
    .filter((slug) => slug && !/(?:narrator|character|host|presenter|panel|card|background|stage)/i.test(slug));

  const CANNED_FILLER_SUBJECTS = new Set([
    'compass_map', 'scale_balance', 'prism_light', 'hourglass_sand', 'spark_gear',
    'eye_perception', 'book_pages', 'shield_protect', 'seed_sprout', 'lightbulb',
    'mirror_reflection', 'puzzle_connect', 'lock_unlock', 'mountain_peak', 'bee_honey', 'honeycomb'
  ]);

  const getVisualFamily = (subj) => {
    const s = String(subj || '').trim().toLowerCase().replace(/[_-]+/g, ' ');
    if (/(three.*heart|two.*heart|gills?.*heart|body.*heart|\bhearts?\b)/.test(s)) return 'three_hearts';
    if (/(tentacle|\barms?\b|neural arm|neural cluster|sprawling neural)/.test(s)) return 'tentacle_neurons';
    if (/(blueprint|one blueprint)/.test(s)) return 'blueprint_compare';
    if (/(ocean|deep sea|sea surface|underwater)/.test(s)) return 'ocean_deep';
    if (/(speech bubble|word speech|warm compliment|thumbs up)/.test(s)) return 'speech_compliment';
    if (/(latin scroll|latin root|manuscript scroll|nescius|etymolog)/.test(s)) return 'latin_etymology';
    if (/(foolish|fussy|precise|refined|evolution path|evolution timeline|semantic evolution|chronological)/.test(s)) return 'semantic_evolution';
    if (/(sharp edge softening|edge to warmth|harsh edge|smooth transition)/.test(s)) return 'edge_softening';
    if (/(clock|1700s?|1800s?|1600s?)/.test(s)) return 'era_clock';
    return s;
  };

  const findPhraseWordIdx = (phraseStr) => {
    const norms = String(phraseStr || '').split(/\s+/).map(normalizeToken).filter((w) => w.length >= 2);
    if (!norms.length || !tokList.length) return -1;
    for (let tIdx = 0; tIdx < tokList.length; tIdx++) {
      const tn = normalizeToken(tokList[tIdx].word);
      if (tn && norms.includes(tn)) return tIdx;
    }
    return -1;
  };

  // Tek bir ikonun 4-5 sn boyunca hareketsiz kalmasını engelle: her ~2.2 sn'de anlamlı görsel geçiş sağla
  // Gemini senaryosu varsa ASLA sabit pusula/terazi/prizma/kum saati/dişli/göz havuzundan ikon enjekte etme,
  // aynı görsel aileyi (ör. 3 konuşma balonu) çoğaltma ve eklenen vuruşları KONUŞMA SIRASINA göre yerleştir!
  const hasBespokeCustomSvgs = workingCues.some((c) => c && Boolean(c.sticker_data_uri)) ||
    workingCues.filter((c) => c && c.svg_spec && Array.isArray(c.svg_spec.layers) && c.svg_spec.layers.length >= 2).length >= 2;
  const neededForStaticLimit = tempoPacingOn ? Math.ceil(durSec / 2.2) : 0;
  if (tempoPacingOn && !hasBespokeCustomSvgs && workingCues.length < neededForStaticLimit) {
    const targetCount = Math.min(maxCuesForDur, neededForStaticLimit);
    const extraNeeded = targetCount - workingCues.length;
    const wordsAll = (tokList.map((t) => t.word).join(' ') || options.bodyText || '').split(/\s+/).filter(Boolean);
    const usedWorking = new Set(workingCues.map((c) => String(c && c.visual_subject || '').trim().toLowerCase()).filter(Boolean));
    const usedFamilies = new Set(workingCues.map((c) => getVisualFamily(c && c.visual_subject)).filter(Boolean));
    const hlList = Array.isArray(options.highlightWords) ? options.highlightWords : [];
    const isEvolutionBlock = usedFamilies.has('semantic_evolution') || hlList.length >= 3;

    // Eğer blokta ardışık aşamalı vurgu kelimeleri varsa (ör. foolish -> fussy -> precise -> refined),
    // eksik ara aşamaları gerçek konuşma kelimeleriyle (trigger_phrase = "fussy", "precise") ekle!
    const missingStageHighlights = isEvolutionBlock
      ? hlList.filter((w) => {
        const normW = normalizeToken(w);
        if (!normW || normW.length < 3) return false;
        const alreadyCovered = workingCues.some((c) => {
          const cs = String(c && c.visual_subject || '').toLowerCase();
          const ct = String(c && c.trigger_phrase || '').toLowerCase();
          return cs.includes(normW) || ct.includes(normW);
        });
        return !alreadyCovered && findPhraseWordIdx(w) >= 0;
      })
      : [];

    for (let e = 0; e < extraNeeded; e++) {
      const idxTotal = workingCues.length;
      const ratio = Number(((idxTotal) / targetCount).toFixed(2));
      const sliceStart = Math.floor((wordsAll.length * idxTotal) / targetCount);
      let phrase = wordsAll.slice(sliceStart, sliceStart + 4).join(' ') || `beat ${idxTotal + 1}`;
      const prevSubj = workingCues[workingCues.length - 1] && workingCues[workingCues.length - 1].visual_subject || '';

      let pickedSubj = '';
      if (isGeminiDirected) {
        if (missingStageHighlights.length) {
          const stageWord = missingStageHighlights.shift();
          phrase = String(stageWord).trim();
          pickedSubj = visualStoryboard.sanitizeFreeSubject(`${stageWord}_stage`) || visualStoryboard.sanitizeFreeSubject(stageWord);
        } else {
          // 1) Önce Gemini'nin bu blok için yazdığı kullanılmamış elements öğelerini kullan (ör. latin_scroll, evolution_path, edge_to_warmth)
          const unusedEl = geminiElementSubjects.find((slug) => !usedWorking.has(slug) && !usedFamilies.has(getVisualFamily(slug)) && slug !== prevSubj);
          if (unusedEl) {
            pickedSubj = unusedEl;
          } else {
            // 2) Konuşma diliminden somut kavram çıkar; sabit dolguya veya aynı blokta zaten bulunan aileye düşerse literal kavram üret
            const inferred = visualStoryboard.inferInstantSubject(phrase, domainSafeEarly, (options.blockIndex || 0) * 5 + idxTotal, prevSubj, options.bodyText || topicContextEarly);
            const inferredFam = getVisualFamily(inferred);
            if (inferred && !CANNED_FILLER_SUBJECTS.has(inferred) && !usedWorking.has(inferred) && !usedFamilies.has(inferredFam) && inferred !== prevSubj) {
              pickedSubj = inferred;
            } else {
              const unusedHl = hlList
                .map((w) => visualStoryboard.sanitizeFreeSubject(w))
                .find((slug) => slug && slug.length >= 3 && !usedWorking.has(slug) && !usedFamilies.has(getVisualFamily(slug)) && slug !== prevSubj);
              pickedSubj = unusedHl || visualStoryboard.buildLiteralPhraseSubject(phrase, `${prevSubj || 'scene'}_${idxTotal + 1}`);
            }
          }
        }
      } else {
        pickedSubj = visualStoryboard.inferInstantSubject(phrase, domainSafeEarly, (options.blockIndex || 0) * 5 + idxTotal, prevSubj, options.bodyText || topicContextEarly);
      }
      usedWorking.add(pickedSubj);
      usedFamilies.add(getVisualFamily(pickedSubj));
      const matchedWIdx = findPhraseWordIdx(phrase);
      const exactRatio = matchedWIdx >= 0 && tokList.length > 1
        ? Number((matchedWIdx / tokList.length).toFixed(2))
        : ratio;
      workingCues.push({
        trigger_phrase: phrase,
        visual_type: 'svg_metaphor',
        visual_subject: pickedSubj,
        data: null,
        container_style: idxTotal % 2 === 0 ? 'free_floating' : 'subtle_halo',
        action: idxTotal % 2 === 0 ? 'swoosh_enter' : 'morph_burst',
        position: 'center_hero',
        callout_text: '',
        persist_on_stage: true,
        enter_ratio: exactRatio,
        exit_ratio: 1.0
      });
    }
    // Tüm vuruşları gerçek konuşma sırasına göre sırala: erken geçen ifade ("then to finely precise") ASLA "refined" sonrasına düşmesin!
    if (isGeminiDirected && workingCues.length >= 2 && tokList.length >= 4) {
      workingCues = workingCues
        .map((c, origIdx) => {
          const wIdx = findPhraseWordIdx(c && c.trigger_phrase);
          const sortKey = wIdx >= 0 ? wIdx / tokList.length : (Number.isFinite(Number(c && c.enter_ratio)) ? Number(c.enter_ratio) : (origIdx / workingCues.length));
          return { c, origIdx, sortKey };
        })
        .sort((a, b) => (a.sortKey - b.sortKey) || (a.origIdx - b.origIdx))
        .map((entry, newIdx, arr) => Object.assign({}, entry.c, {
          enter_ratio: Number((newIdx / arr.length).toFixed(2))
        }));
    } else if (workingCues.length >= 3) {
      for (let wi = 0; wi < workingCues.length; wi++) {
        if (!Number.isFinite(Number(workingCues[wi].enter_ratio)) || (wi > 0 && Number(workingCues[wi].enter_ratio) <= Number(workingCues[wi - 1].enter_ratio))) {
          workingCues[wi] = Object.assign({}, workingCues[wi], {
            enter_ratio: Number((wi / workingCues.length).toFixed(2))
          });
        }
      }
    }
  }
  const count = Math.max(1, Math.min(maxCuesForDur, workingCues.length));
  const minSpan = Math.min(18, Math.max(10, Math.floor(totalF / Math.max(2, count))));
  const starts = [];
  let tokenCursor = 0;

  for (let i = 0; i < count; i++) {
    const cue = workingCues[i] || {};
    const isDataCue = Boolean(dataVisualsOn && cue.visual_type && cue.visual_type !== 'svg_metaphor');
    const phraseNorms = String(cue.trigger_phrase || '')
      .split(/\s+/)
      .map(normalizeToken)
      .filter((w) => w.length >= 2);
    let matchedFrame = null;
    if (phraseNorms.length && tokList.length) {
      const searchFrom = isDataCue ? 0 : tokenCursor;
      for (let tIdx = searchFrom; tIdx < tokList.length; tIdx++) {
        const tNorm = normalizeToken(tokList[tIdx].word);
        if (tNorm && phraseNorms.includes(tNorm)) {
          if (Number.isFinite(tokList[tIdx].spokenFrame)) {
            // Sayı/karşılaştırma/hero_word söylendiği kelimeden en fazla +-0.3 sn (+-9 kare) içinde girer
            matchedFrame = Math.max(0, tokList[tIdx].spokenFrame - 3);
            tokenCursor = Math.max(tokenCursor, tIdx + 1);
          }
          break;
        }
      }
    }
    if (i === 0) {
      starts.push(0);
      continue;
    }
    const ratioFrame = Number.isFinite(Number(cue.enter_ratio))
      ? Math.round(Number(cue.enter_ratio) * totalF)
      : Math.round((totalF * i) / count);
    let candidate = matchedFrame != null ? matchedFrame : ratioFrame;
    const minAllowed = starts[i - 1] + (isDataCue ? Math.min(6, minSpan) : minSpan);
    const maxAllowed = totalF - (count - i) * (isDataCue ? Math.min(6, minSpan) : minSpan);
    candidate = Math.max(minAllowed, Math.min(maxAllowed, candidate));
    starts.push(candidate);
  }

  // Birbirini asla kapatmayan ve anlatıcı karaktere (sol-alt/sağ-alt) net alan bırakan büyüyen takımyıldız bölgeleri
  const CONSTELLATION_FLOWS = [
    ['upper_left', 'upper_right', 'lower_center', 'mid_right'],
    ['upper_right', 'mid_left', 'lower_center', 'upper_left'],
    ['upper_left', 'mid_right', 'lower_center', 'upper_right']
  ];
  const SPATIAL_ZONES = ['upper_left', 'upper_right', 'mid_left', 'mid_right', 'center_hero', 'lower_center', 'full_span'];
  const flowSlots = CONSTELLATION_FLOWS[(options.blockIndex || 0) % CONSTELLATION_FLOWS.length];
  const usedInBlock = new Set();

  const pickNonCollidingZone = (rawPos, idx, prevZone) => {
    const p = String(rawPos || '').trim().toLowerCase();
    let mapped = p;
    if (p === 'center') mapped = 'center_hero';
    else if (p === 'lower_stage') mapped = 'lower_center';
    if (SPATIAL_ZONES.includes(mapped) && mapped !== prevZone && !usedInBlock.has(mapped) && mapped !== 'full_span' && mapped !== 'center_hero') {
      usedInBlock.add(mapped);
      return mapped;
    }
    for (const slot of flowSlots) {
      if (slot !== prevZone && !usedInBlock.has(slot)) {
        usedInBlock.add(slot);
        return slot;
      }
    }
    for (const slot of SPATIAL_ZONES) {
      if (slot !== prevZone && !usedInBlock.has(slot)) {
        usedInBlock.add(slot);
        return slot;
      }
    }
    return flowSlots[idx % flowSlots.length];
  };

  let prevSubject = '';
  let prevZone = '';
  let prevAction = String(options.prevAction || '');
  const blockUsedSubjects = new Set();
  const bannedVisualSet = options.bannedVisualSet instanceof Set ? options.bannedVisualSet : null;

  const topicContext = String(options.topicContext || options.bodyText || '').trim();
  const domainKey = visualStoryboard.detectTopicDomain(topicContext);
  const domainSafePool = visualStoryboard.DOMAIN_SAFE_FALLBACKS[domainKey] || visualStoryboard.DOMAIN_SAFE_FALLBACKS.general_editorial;

  const out = [];
  for (let idx = 0; idx < count; idx++) {
    const cue = workingCues[idx] || {};
    const enterFrame = starts[idx];
    const exitFrame = idx === count - 1 ? totalF : starts[idx + 1];
    const cuePhrase = String(cue.trigger_phrase || options.bodyText || '');
    const blockPhraseCtx = `${cuePhrase} ${options.bodyText || ''}`.trim();
    const hasCustomSticker = Boolean(cue.sticker_data_uri && typeof cue.sticker_data_uri === 'string');
    const hasCustomSvgSpec = Boolean(cue.svg_spec && Array.isArray(cue.svg_spec.layers) && cue.svg_spec.layers.length >= 2);
    const hasBespokeArt = hasCustomSticker || hasCustomSvgSpec;
    let subject = String(cue.visual_subject || '').trim().toLowerCase();
    if (hasBespokeArt && !subject) {
      subject = String((cue.svg_spec && cue.svg_spec.id) || `custom_art_${options.blockIndex || 0}_${idx}`);
    }
    if (!hasBespokeArt && (!subject || subject === 'smart_emblem' || subject === 'character' || visualStoryboard.isSubjectOffTopicForDomain(subject, blockPhraseCtx, topicContext))) {
      const candidatePrimary = (idx === 0 ? options.primaryMotif : options.secondaryMotif) || '';
      if (candidatePrimary && !visualStoryboard.isSubjectOffTopicForDomain(candidatePrimary, blockPhraseCtx, topicContext)) {
        subject = candidatePrimary;
      } else {
        subject = visualStoryboard.inferInstantSubject(cuePhrase, domainSafePool, (options.blockIndex || 0) * 3 + idx, prevSubject, options.bodyText || topicContext);
      }
    }

    // 1) Aynı cümle/blok içinde zaten sahnede olan bir grafik 2. kez geçiyorsa (ör. kalp atış grafiği 2 defa):
    // Ekrandan silip tekrar getirme — mevcut grafiği sola (upper_left) kaydır, yeni bağlam ögesini sağa (upper_right) okla bağla!
    let dockAnchorIndex = Number.isInteger(cue.dock_anchor_index) && cue.dock_anchor_index >= 0 && cue.dock_anchor_index < out.length
      ? cue.dock_anchor_index
      : null;
    const sameBlockAnchorIdx = out.findIndex((existing) => existing && existing.visual_subject === subject);
    if (dockAnchorIndex == null && sameBlockAnchorIdx >= 0) {
      dockAnchorIndex = sameBlockAnchorIdx;
    } else if (dockAnchorIndex == null && cue.connects_from && out.length > 0 && cue.relation_label) {
      const refIdx = out.findIndex((existing) => existing && existing.visual_subject === String(cue.connects_from).trim().toLowerCase());
      if (refIdx >= 0) dockAnchorIndex = refIdx;
    }

    let alreadyOnStage = false;
    const isBannedIn15 = Boolean(bannedVisualSet && bannedVisualSet.has(visualStoryboard.sanitizeFreeSubject(subject)));
    if (idx === 0 && prevBlockAnchor && prevBlockAnchor.visual_subject === subject && !isBannedIn15) {
      alreadyOnStage = true;
    } else if (dockAnchorIndex != null && sameBlockAnchorIdx >= 0) {
      // Mevcut grafiği sola sabitle ve yeni gelen karşı taraf ögesine benzersiz yeni grafik seç
      out[dockAnchorIndex] = Object.assign({}, out[dockAnchorIndex], {
        persist_on_stage: true,
        dock_on_context: true,
        position: 'upper_left'
      });
      const combinedUsed = new Set([...globalSeen, ...blockUsedSubjects]);
      subject = visualStoryboard.resolveNonRepeatingSubject(
        visualStoryboard.buildLiteralPhraseSubject(cuePhrase, `${subject}_context`),
        cuePhrase,
        `${blockPhraseCtx} ${topicContext}`,
        (options.blockIndex || 0) * 6 + idx + 1,
        combinedUsed,
        bannedVisualSet
      );
    } else if (!hasBespokeArt && (isBannedIn15 || blockUsedSubjects.has(subject) || subject === prevSubject || globalSeen.has(subject))) {
      // 15 video yasağı + aynı video içinde sıfır tekrar kuralı (render motoru kesin engeli)
      const combinedUsed = new Set([...globalSeen, ...blockUsedSubjects]);
      if (isGeminiDirected) {
        const unusedGeminiEl = geminiElementSubjects.find((slug) => !combinedUsed.has(slug) && !(bannedVisualSet && bannedVisualSet.has(slug)) && slug !== prevSubject);
        subject = unusedGeminiEl || visualStoryboard.resolveNonRepeatingSubject(
          subject,
          cuePhrase,
          `${blockPhraseCtx} ${topicContext}`,
          (options.blockIndex || 0) * 6 + idx,
          combinedUsed,
          bannedVisualSet
        );
      } else {
        subject = visualStoryboard.resolveNonRepeatingSubject(
          subject,
          cuePhrase,
          `${blockPhraseCtx} ${topicContext}`,
          (options.blockIndex || 0) * 6 + idx,
          combinedUsed,
          bannedVisualSet
        );
      }
    }

    if (dockAnchorIndex != null && out[dockAnchorIndex]) {
      out[dockAnchorIndex] = Object.assign({}, out[dockAnchorIndex], {
        persist_on_stage: true,
        dock_on_context: true,
        position: 'upper_left'
      });
    }

    const isFirstAppearance = !globalSeen.has(subject);
    globalSeen.add(subject);
    blockUsedSubjects.add(subject);
    prevSubject = subject;

    const position = dockAnchorIndex != null
      ? 'upper_right'
      : (alreadyOnStage && prevBlockAnchor && SPATIAL_ZONES.includes(prevBlockAnchor.position)
        ? (usedInBlock.add(prevBlockAnchor.position), prevBlockAnchor.position)
        : pickNonCollidingZone(cue.position, idx, prevZone));
    prevZone = position;

    const visualType = (dataVisualsOn && cue.visual_type && visualStoryboard.VISUAL_TYPES.includes(cue.visual_type))
      ? cue.visual_type
      : 'svg_metaphor';
    const visualData = (visualType !== 'svg_metaphor' && cue.data && typeof cue.data === 'object')
      ? cue.data
      : null;

    const actionPool = visualStoryboard.INSTANT_ACTIONS || ['morph_burst', 'tap_ripple', 'write_stroke', 'unlock_pop', 'drop_splash', 'count_surge', 'compare_tilt', 'swoosh_enter'];
    let cueAction = String(cue.action || 'morph_burst').trim();
    if (prevAction && cueAction === prevAction) {
      const curIdx = actionPool.indexOf(cueAction);
      cueAction = actionPool[(curIdx + 1 + ((options.blockIndex || 0) + idx) % 3) % actionPool.length];
    }
    prevAction = cueAction;

    const cleanRelation = visualStoryboard.clampMaxTwoWords(visualStoryboard.sanitizeMetaLabel(String(cue.relation_label || '').trim().slice(0, 14)));
    out.push({
      index: idx,
      enterFrame,
      exitFrame,
      trigger_phrase: String(cue.trigger_phrase || '').trim(),
      visual_type: hasBespokeArt ? 'svg_metaphor' : visualType,
      visual_subject: subject,
      sticker_data_uri: hasCustomSticker ? cue.sticker_data_uri : null,
      svg_spec: hasCustomSvgSpec ? cue.svg_spec : null,
      data: hasBespokeArt ? null : visualData,
      container_style: String(cue.container_style || (idx % 2 === 0 ? 'free_floating' : 'subtle_halo')),
      action: cueAction,
      position: visualType !== 'svg_metaphor' ? 'center_hero' : position,
      callout_text: visualStoryboard.clampMaxTwoWords(visualStoryboard.sanitizeMetaLabel(String(cue.callout_text || '').trim().slice(0, 22))),
      persist_on_stage: cue.persist_on_stage !== false,
      dock_on_context: Boolean(cue.dock_on_context),
      dock_anchor_index: dockAnchorIndex,
      isFirstAppearance,
      alreadyOnStage,
      connects_from_index: idx > 0 ? idx - 1 : null,
      relation_label: cleanRelation || (dockAnchorIndex != null ? (lang === 'tr' ? 'BAĞLAM' : 'LINKED') : ''),
      color: idx % 2 === 0 ? accent : secondary,
      secondaryColor: idx % 2 === 0 ? secondary : accent
    });
  }
  return out;
}

/**
 * Ardışık iki görsel olay arasının <= 2.5 sn kalmasını garanti eden micro_events üretici:
 * yeni öğe girişleri arasındaki > 2.2 sn'lik boşluklara kilit kelime punch-in (0.25 sn),
 * kamera itmesi veya karakter tepki pozu olayı yerleştirir.
 */
function buildVisualMicroEvents(instantVisuals, tokens, durationInFrames, fps, rawMicroEvents) {
  const safeFps = Math.max(24, Number(fps) || FPS);
  const totalF = Math.max(15, Number(durationInFrames) || 60);
  const maxGapF = Math.round(safeFps * 2.35); // <= 2.5s hedefine güvenli pay
  const punchDurF = Math.max(6, Math.round(safeFps * 0.25)); // 0.25 sn punch-in
  const events = [];

  // 1) Storyboard Pass 2'den gelen micro_events
  if (Array.isArray(rawMicroEvents)) {
    for (const me of rawMicroEvents) {
      const f = Math.round(Math.max(0.05, Math.min(0.95, Number(me.at_ratio) || 0.5)) * totalF);
      events.push({
        frame: f,
        durationFrames: punchDurF,
        kind: String(me.kind || 'punch_in'),
        target_word: String(me.target_word || '')
      });
    }
  }

  // 2) Kilit vurgulu kelimelerde 0.25s punch-in (scale 1.00 -> 1.12)
  const hlToks = (Array.isArray(tokens) ? tokens : []).filter((t) => t && t.isHighlighted && Number.isFinite(t.spokenFrame));
  for (const ht of hlToks) {
    if (!events.some((ev) => Math.abs(ev.frame - ht.spokenFrame) < Math.round(safeFps * 0.6))) {
      events.push({
        frame: Math.max(2, Math.min(totalF - punchDurF, ht.spokenFrame)),
        durationFrames: punchDurF,
        kind: 'punch_in',
        target_word: String(ht.word || '')
      });
    }
  }

  // 3) Görsel olaylar arası boşluğu (cue girişleri + micro_events) <= 2.5s sınırına sıkıştır
  const cueFrames = (Array.isArray(instantVisuals) ? instantVisuals : []).map((c) => Number(c.enterFrame) || 0);
  const kinds = ['punch_in', 'camera_push', 'emphasis_pulse', 'pose_shift'];
  let guard = 0;
  while (guard++ < 16) {
    const anchors = [...new Set([0, ...cueFrames, ...events.map((e) => e.frame), totalF])].sort((a, b) => a - b);
    let inserted = false;
    for (let i = 1; i < anchors.length; i++) {
      const gap = anchors[i] - anchors[i - 1];
      if (gap > maxGapF) {
        const mid = Math.round(anchors[i - 1] + Math.min(maxGapF * 0.85, gap * 0.5));
        events.push({
          frame: Math.max(2, Math.min(totalF - 4, mid)),
          durationFrames: punchDurF,
          kind: kinds[events.length % kinds.length],
          target_word: ''
        });
        inserted = true;
        break;
      }
    }
    if (!inserted) break;
  }

  return events.sort((a, b) => a.frame - b.frame);
}

function computeMaxVisualEventIntervalSec(block, fps) {
  const safeFps = Math.max(24, Number(fps) || FPS);
  const totalF = Math.max(15, Number(block && block.durationInFrames) || 60);
  const cueFrames = Array.isArray(block && block.instantVisuals)
    ? block.instantVisuals.map((c) => Number(c.enterFrame) || 0)
    : [];
  const microFrames = Array.isArray(block && block.microEvents)
    ? block.microEvents.map((e) => Number(e.frame) || 0)
    : [];
  const anchors = [...new Set([0, ...cueFrames, ...microFrames, totalF])].sort((a, b) => a - b);
  let maxGap = 0;
  for (let i = 1; i < anchors.length; i++) {
    const g = anchors[i] - anchors[i - 1];
    if (g > maxGap) maxGap = g;
  }
  return Math.round((maxGap / safeFps) * 1000) / 1000;
}

/**
 * Görsel hikâye senaryosunu + seslendirme zamanlamalarını (sceneAudio)
 * 9:16 dikey Remotion bileşen props'larına (fromFrame, durationInFrames, appearFrame, SVG motifler) çevirir.
 */
function buildRemotionProps(storyboard, opts) {
  const options = opts || {};
  const fps = Math.max(24, Math.min(60, Number(options.fps) || FPS));
  const rawVer = String(options.visualVersion || options.renderMode || (storyboard && storyboard.visual_style) || 'v1').trim().toLowerCase();
  const visualVersion = (rawVer === 'v2' || rawVer === 'remotion_v2' || rawVer === 'v2_instant') ? 'v2' : 'v1';
  const srcBlocks = Array.isArray(storyboard && storyboard.blocks) ? storyboard.blocks : [];
  if (!srcBlocks.length) {
    throw new Error('Remotion props üretimi için geçerli storyboard.blocks[] gerekli.');
  }

  // Seslendirme verisi varsa zaman dilimlerini ve kelime vurgularını sesle birebir hizala
  const sync = storyboardRenderer.alignStoryboardToAudio(storyboard, options.sceneAudio, {
    targetDuration: options.targetDuration
  });
  const alignedSb = sync.storyboard;
  const fullNarrationContext = `${alignedSb.topic || ''} ${alignedSb.blocks.map((b) => (b && (b.narration_excerpt || (b.text_layers && b.text_layers.spoken_line))) || '').join(' ')}`.trim();
  visualStoryboard.enforceTopicVisualCoherence(alignedSb, alignedSb.topic, fullNarrationContext);
  const preRenderCheck = visualStoryboard.validatePreRenderStoryboard(alignedSb);
  const art = (options.artDirection && options.artDirection.palette)
    ? options.artDirection
    : artDirector.buildLocalArtDirection({
      storyboard: alignedSb,
      topic: alignedSb.topic,
      channel: options.channel || alignedSb.channel,
      lang: options.lang || alignedSb.lang,
      variationSeed: options.variationSeed || '',
      enforceUnique: options.enforceUnique,
      recordUnique: options.recordUnique,
      historyFile: options.historyFile,
      characterVariant: options.characterVariant || options.character_variant || 'long_hair_glasses',
      layoutArchetype: options.layoutArchetype || options.layout_archetype,
      formatArchetype: options.formatArchetype || options.format_archetype
    });
  // Eski bereli karakter canlı üretimden kaldırıldı: karakter kullanılacaksa modern long_hair_glasses seçilir
  const explicitCharVar = String(options.characterVariant || options.character_variant || '').trim();
  const characterVariant = (explicitCharVar && artDirector.CHARACTER_VARIANTS.includes(explicitCharVar) && explicitCharVar !== 'classic_beanie')
    ? explicitCharVar
    : 'long_hair_glasses';
  const layoutArchetype = artDirector.LAYOUT_ARCHETYPES.includes(String(options.layoutArchetype || art.layout_archetype || '').trim())
    ? String(options.layoutArchetype || art.layout_archetype).trim()
    : 'constellation_diagonal';
  const resolvedNicheId = String(
    options.nicheId || options.niche || alignedSb.niche_id || alignedSb.niche || options.channel || alignedSb.channel || 'therapy'
  ).trim().toLowerCase();
  const noHostCharacter = isNoHostEventNiche({
    channel: options.channel || alignedSb.channel,
    nicheId: resolvedNicheId,
    storyboard: alignedSb,
    artDirection: art,
    noHostCharacter: options.noHostCharacter,
    eventAnimationMode: options.eventAnimationMode
  });
  const eventAnimationMode = noHostCharacter;
  const cfg = options.docConfig || docConfig.loadDocConfig();
  const layoutEnhanced = options.layoutEnhanced !== undefined ? Boolean(options.layoutEnhanced) : cfg.layout_enhanced;
  const tempoPacingOn = options.tempoPacing !== undefined ? Boolean(options.tempoPacing) : cfg.tempo_pacing;
  const hookMode = String(options.hookMode || cfg.hook_mode || 'kinetic_text').trim().toLowerCase() === 'legacy'
    ? 'legacy'
    : 'kinetic_text';
  const characterConfig = Object.assign(
    { scale: cfg.character.scale, mode: cfg.character.mode },
    options.characterConfig || {}
  );
  const channelBadge = Object.assign(
    { fontSize: cfg.channel_badge.fontSize, topOffset: cfg.channel_badge.topOffset, leftOffset: cfg.channel_badge.leftOffset },
    options.channelBadge || {}
  );
  const channelRecLabel = resolveChannelRecLabel(
    options.channelRecLabel ? (options.channel || alignedSb.channel) : (options.nicheId || alignedSb.niche_id || options.channel || alignedSb.channel),
    options.channelRecLabel || options.pageLabel
  );
  const videoLang = art.lang || artDirector.detectLanguage(
    `${alignedSb.topic || ''} ${alignedSb.blocks.map((b) => (b && b.narration_excerpt) || '').join(' ')}`,
    options.lang || alignedSb.lang
  );
  const basePal = artDirector.ensureReadablePalette(art.palette, art.theme_preset);
  // Gemini storyboard'un kendi visual_theme (arka plan, kart, vurgu, tipografi) ayarlarını koru;
  // artDirection yalnızca storyboard'un kendi teması yoksa veya açıkça override istenmişse baskın olsun.
  const sbThemeRaw = (alignedSb.visual_theme && typeof alignedSb.visual_theme === 'object') ? alignedSb.visual_theme : {};
  const isHexColor = (c) => /^#[0-9a-fA-F]{6}$/.test(String(c || '').trim());
  const hexLuma = (hex) => {
    const h = String(hex || '').replace('#', '');
    if (h.length !== 6) return 0.5;
    const r = parseInt(h.slice(0, 2), 16) / 255;
    const g = parseInt(h.slice(2, 4), 16) / 255;
    const b = parseInt(h.slice(4, 6), 16) / 255;
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const shiftHex = (hex, delta) => {
    const h = String(hex || '').replace('#', '');
    if (h.length !== 6) return hex;
    const clampByte = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
    const r = parseInt(h.slice(0, 2), 16) + delta;
    const g = parseInt(h.slice(2, 4), 16) + delta;
    const b = parseInt(h.slice(4, 6), 16) + delta;
    return `#${clampByte(r)}${clampByte(g)}${clampByte(b)}`;
  };
  const useStoryboardTheme = Boolean(
    options.overrideStoryboardTheme !== true &&
    isHexColor(sbThemeRaw.bg_color) &&
    (alignedSb.source === 'gemini_multipass' || options.preferStoryboardTheme === true)
  );
  let effectiveBasePal = basePal;
  if (useStoryboardTheme) {
    const sbBg = sbThemeRaw.bg_color.trim();
    const sbIsDark = hexLuma(sbBg) < 0.42;
    const sbBg2 = shiftHex(sbBg, sbIsDark ? 16 : -10);
    const sbCard = isHexColor(sbThemeRaw.card_color)
      ? sbThemeRaw.card_color.trim()
      : (sbIsDark ? 'rgba(15, 23, 42, 0.78)' : '#FFFFFF');
    const sbAccentRaw = isHexColor(sbThemeRaw.accent_color) ? sbThemeRaw.accent_color.trim() : basePal.accent_primary;
    const sbAccent = artDirector.contrastRatio(sbAccentRaw, sbBg) >= 2.4
      ? sbAccentRaw
      : shiftHex(sbAccentRaw, sbIsDark ? 56 : -56);
    const sbSecondary = isHexColor(sbThemeRaw.secondary_color) ? sbThemeRaw.secondary_color.trim() : basePal.accent_secondary;
    const sbTextCandidate = isHexColor(sbThemeRaw.text_color) ? sbThemeRaw.text_color.trim() : (sbIsDark ? '#F8FAFC' : '#1C1917');
    const sbText = artDirector.contrastRatio(sbTextCandidate, sbBg) >= 4.5
      ? sbTextCandidate
      : (sbIsDark ? '#F8FAFC' : '#0F172A');
    effectiveBasePal = Object.assign({}, basePal, {
      is_dark: sbIsDark,
      bg_primary: sbBg,
      bg_secondary: sbBg2,
      surface_bg: sbCard,
      surface_border: sbIsDark ? `${sbAccent}66` : `${sbAccent}44`,
      accent_primary: sbAccent,
      accent_secondary: sbSecondary,
      text_primary: sbText,
      text_muted: sbIsDark ? '#CBD5E1' : '#475569',
      highlight_bg: sbAccent,
      subtitle_scrim: sbIsDark ? 'rgba(2, 6, 23, 0.52)' : 'rgba(255, 255, 255, 0.82)'
    });
  }
  const vividHl = artDirector.resolveVividHighlight(
    effectiveBasePal.highlight_bg,
    effectiveBasePal.bg_primary,
    effectiveBasePal.bg_secondary,
    effectiveBasePal.is_dark,
    artDirector.THEME_PRESETS[art.theme_preset]
  );
  const pal = Object.assign({}, effectiveBasePal, vividHl);
  const storyboardFontFamily = String(sbThemeRaw.typography_family || '').trim();
  const theme = {
    preset: useStoryboardTheme ? (String(sbThemeRaw.style_name || art.theme_preset || 'storyboard_theme').trim()) : art.theme_preset,
    theme_source: useStoryboardTheme ? 'storyboard_visual_theme' : 'art_direction',
    is_dark: pal.is_dark,
    bg_color: pal.bg_primary,
    bg_secondary: pal.bg_secondary,
    bg_texture: pal.bg_texture,
    surface_bg: pal.surface_bg,
    surface_border: pal.surface_border,
    card_color: pal.surface_bg,
    accent_color: pal.accent_primary,
    secondary_color: pal.accent_secondary,
    text_color: pal.text_primary,
    text_muted: pal.text_muted,
    highlight_bg: pal.highlight_bg,
    highlight_text: pal.highlight_text,
    highlight_style: pal.highlight_style || artDirector.pickHighlightStyleForTheme(art.theme_preset, alignedSb.topic),
    subtitle_scrim: pal.subtitle_scrim,
    font_family: storyboardFontFamily || "'Inter', 'Segoe UI', Arial, sans-serif"
  };

  const cleanSceneHeaderTitle = (raw) => {
    const txt = visualStoryboard.sanitizeMetaLabel(String(raw || '').replace(/\s+/g, ' ').trim());
    if (!txt) return '';
    // "SAHNE 2", "SCENE 1", "BLOCK 3" gibi jenerik yer tutucuları sahne başlığı olarak basma
    if (/^(?:sahne|scene|block|blok|part|bölüm)\s*#?\d+$/i.test(txt)) return '';
    if (txt.length <= 30) return txt;
    // Kelime ortasından veya "..." ile kesilmesini önle: en fazla 28 karakter içinde tam kelimede bitir
    const words = txt.split(/\s+/);
    let out = '';
    for (const w of words) {
      const next = out ? `${out} ${w}` : w;
      if (next.length > 28 && out) break;
      out = next;
    }
    return out.replace(/[:;&,\-–—]+$/, '').trim().slice(0, 30);
  };

  let prevBlockAction = '';
  let prevBlockZone = '';
  let prevBlockCardType = '';

  let frameCursor = 0;
  const totalTargetFrames = Math.max(fps, Math.round(sync.totalDuration * fps));
  const topicDomain = visualStoryboard.detectTopicDomain(fullNarrationContext);
  const domainSafeFallbackPool = visualStoryboard.DOMAIN_SAFE_FALLBACKS[topicDomain] || visualStoryboard.DOMAIN_SAFE_FALLBACKS.general_editorial;
  const rawFallbackPool = artDirector.DIVERSE_FALLBACK_MOTIFS || [
    'spark_gear', 'nerve_signal', 'breath_lungs', 'lightbulb', 'clock_anim',
    'eye_perception', 'scale_balance', 'magnet_focus', 'comparison_bars', 'process_timeline'
  ];
  const fallbackPool = [
    ...domainSafeFallbackPool,
    ...rawFallbackPool.filter((m) => !domainSafeFallbackPool.includes(m) && !visualStoryboard.isSubjectOffTopicForDomain(m, fullNarrationContext, fullNarrationContext))
  ];
  const usedObjectMotifs = new Set();
  const globalEnteredSubjects = new Set();
  // 15 video görsel öge tekrar yasağı (render motoru kesin koruması)
  const enforceCooldown = Boolean(
    options.enforceCooldown ||
    options.enforce15VideoCooldown ||
    options.historyFile ||
    Array.isArray(options.bannedVisualElements)
  );
  const rawBannedList = Array.isArray(options.bannedVisualElements)
    ? options.bannedVisualElements
    : (enforceCooldown ? artDirector.getBannedVisualElements(artDirector.VISUAL_COOLDOWN_VIDEOS, options.historyFile) : []);
  const bannedVisualElements = [...new Set(rawBannedList.map(visualStoryboard.sanitizeFreeSubject).filter(Boolean))];
  const bannedVisualSet = bannedVisualElements.length ? new Set(bannedVisualElements) : null;
  let prevBlockAnchor = null;
  let prevObjectMotif = '';
  let prevPose = '';
  let prevEventType = '';
  const posesPool = artDirector.CHARACTER_POSES || ['point_side', 'amazed_raise', 'thinking_chin', 'calm_chest', 'explain_open'];
  const storyboardUsesCharacter = !noHostCharacter && alignedSb.blocks.some((blk) => {
    const els = Array.isArray(blk && blk.elements) ? blk.elements : [];
    return els.some((el) => el && (el.kind === 'character' || el.type === 'character'));
  });

  const pickFreshObjectMotif = (preferredList, idx, sentenceText) => {
    const phrase = String(sentenceText || fullNarrationContext || '');
    for (const m of preferredList) {
      const clean = String(m || '').trim();
      if (
        clean &&
        clean !== 'smart_emblem' &&
        clean !== 'character' &&
        clean !== 'badge' &&
        clean !== prevObjectMotif &&
        !visualStoryboard.isSubjectOffTopicForDomain(clean, phrase, fullNarrationContext)
      ) {
        return clean;
      }
    }
    const inferred = visualStoryboard.inferInstantSubject(phrase, domainSafeFallbackPool, idx, prevObjectMotif, fullNarrationContext);
    if (inferred && inferred !== prevObjectMotif && !visualStoryboard.isSubjectOffTopicForDomain(inferred, phrase, fullNarrationContext)) {
      return inferred;
    }
    const safePool = fallbackPool.filter((cand) => !visualStoryboard.isSubjectOffTopicForDomain(cand, phrase, fullNarrationContext));
    const effectivePool = safePool.length ? safePool : domainSafeFallbackPool;
    for (let offset = 0; offset < effectivePool.length; offset++) {
      const cand = effectivePool[(idx + offset) % effectivePool.length];
      if (cand !== prevObjectMotif && !usedObjectMotifs.has(cand)) return cand;
    }
    const alt = effectivePool[idx % effectivePool.length];
    return alt === prevObjectMotif ? effectivePool[(idx + 1) % effectivePool.length] : alt;
  };

  const blocks = alignedSb.blocks.map((b, idx) => {
    const isLast = idx === alignedSb.blocks.length - 1;
    const rawFrames = Math.max(15, Math.round((Number(b.duration_sec) || 2.0) * fps));
    const durationInFrames = isLast
      ? Math.max(15, totalTargetFrames - frameCursor)
      : rawFrames;
    const fromFrame = frameCursor;
    frameCursor += durationInFrames;

    const artScene = (Array.isArray(art.scenes) && art.scenes[idx]) ? art.scenes[idx] : {};
    const emp = b.emphasis || {};
    // Çok kelimeli vurgulanan ifadeleri ("cold water" vb.) tek tek kelimelere ayırarak eşleştir
    const hlSet = new Set(
      (emp.highlight_words || [])
        .flatMap((entry) => String(entry || '').split(/\s+/))
        .map(normalizeToken)
        .filter(Boolean)
    );
    const origBlock = srcBlocks[idx] || {};
    const wordTimings = (Array.isArray(b.word_timings) && b.word_timings.length)
      ? b.word_timings
      : (Array.isArray(origBlock.word_timings) ? origBlock.word_timings : []);
    const nextAligned = alignedSb.blocks[idx + 1];
    const nextOrig = srcBlocks[idx + 1];
    const nextTimings = (nextAligned && Array.isArray(nextAligned.word_timings) && nextAligned.word_timings.length)
      ? nextAligned.word_timings
      : (nextOrig && Array.isArray(nextOrig.word_timings) ? nextOrig.word_timings : []);
    const nextFirstNorm = nextTimings[0] ? nextTimings[0].norm : '';
    const blockDurSec = Number(b.duration_sec) || (durationInFrames / fps);
    // Sonraki sahnenin sınır taşmasıyla (<= 0.12s) sızan tekil tekrar kelimesini temizle
    const cleanWordTimings = wordTimings.filter((wt, wIdx) => {
      if (!wt || !String(wt.word || '').trim()) return false;
      if (wIdx === wordTimings.length - 1 && nextFirstNorm && wt.norm === nextFirstNorm && Number(wt.localStart) >= blockDurSec - 0.12) {
        return false;
      }
      return true;
    });

    // Gerçek ElevenLabs konuşma zaman damgaları varsa altyazıyı %100 birebir seslendirilen
    // kelimelerden üret (Gemini'nin özet body_text'i yüzünden hiçbir kelime atlanmasın veya donmasın).
    const fallbackText = String(
      (b.text_layers && (b.text_layers.spoken_line || b.text_layers.body_text)) ||
      b.narration_excerpt ||
      ''
    ).trim();
    const useSpokenSource = cleanWordTimings.length >= 2;
    const bodyText = useSpokenSource
      ? cleanWordTimings.map((wt) => String(wt.word).trim()).join(' ')
      : fallbackText;

    let hlOrder = 0;
    let tokens;
    if (useSpokenSource) {
      tokens = cleanWordTimings.map((wt) => {
        const w = String(wt.word || '').trim();
        const norm = wt.norm || normalizeToken(w);
        const isNumber = /\d/.test(w);
        const isHighlighted = Boolean((norm && hlSet.has(norm)) || isNumber);
        const rawStart = Number(wt.localStart) || 0;
        const spokenSec = Math.max(0, Math.min((durationInFrames / fps) - 0.10, rawStart));
        const spokenFrame = Math.round(spokenSec * fps);
        let appearFrame = spokenFrame;
        let audioSynced = true;
        if (isHighlighted) {
          const hlSec = Math.max(0.05, Math.min((durationInFrames / fps) - 0.15, rawStart - 0.06));
          appearFrame = Math.round(hlSec * fps);
          hlOrder++;
        }
        return { word: w, isHighlighted, isNumber, appearFrame, spokenFrame, audioSynced };
      });
    } else {
      const words = fallbackText.split(/\s+/).filter(Boolean);
      let timingCursor = 0;
      tokens = words.map((w) => {
        const norm = normalizeToken(w);
        const isNumber = /\d/.test(w);
        const isHighlighted = Boolean((norm && hlSet.has(norm)) || isNumber);
        let appearFrame = 0;
        let spokenFrame = null;
        let audioSynced = false;

        let hit = null;
        if (cleanWordTimings.length && norm) {
          for (let k = timingCursor; k < cleanWordTimings.length; k++) {
            if (cleanWordTimings[k].norm === norm) {
              hit = cleanWordTimings[k];
              timingCursor = k + 1;
              break;
            }
          }
          if (!hit) hit = cleanWordTimings.find((wt) => wt.norm === norm) || null;
        }
        if (hit) {
          const sec = Math.max(0, Math.min((durationInFrames / fps) - 0.10, Number(hit.localStart) || 0));
          spokenFrame = Math.round(sec * fps);
        }
        if (isHighlighted) {
          if (hit) {
            const sec = Math.max(0.05, Math.min((durationInFrames / fps) - 0.15, (Number(hit.localStart) || 0) - 0.06));
            appearFrame = Math.round(sec * fps);
            audioSynced = true;
          } else {
            appearFrame = Math.round((0.18 + hlOrder * 0.22) * fps);
          }
          hlOrder++;
        }
        return { word: w, isHighlighted, isNumber, appearFrame, spokenFrame, audioSynced };
      });
    }

    const phraseChunks = chunkTokensForKineticFlow(tokens, durationInFrames, fps, { isLastBlock: isLast });

    const blockLayout = (b.layout && typeof b.layout === 'object')
      ? b.layout
      : ((origBlock.layout && typeof origBlock.layout === 'object') ? origBlock.layout : {});
    const rawSceneAccent = (useStoryboardTheme && isHexColor(blockLayout.accent_color))
      ? blockLayout.accent_color.trim()
      : (artScene.scene_accent || theme.accent_color);
    const sceneAccent = artDirector.contrastRatio(rawSceneAccent, pal.bg_primary) >= 2.4
      ? rawSceneAccent
      : theme.accent_color;
    const characterEmotion = artScene.character_emotion || artDirector.inferCharacterEmotion(bodyText, idx, alignedSb.blocks.length);
    let characterPose = artScene.character_pose || artDirector.inferCharacterPose(bodyText, idx, alignedSb.blocks.length, characterEmotion);
    if (characterPose === prevPose) {
      characterPose = posesPool[(idx + 1) % posesPool.length];
    }
    prevPose = characterPose;
    const resolvedEls = storyboardRenderer.resolveBlockIllustrations(b);
    const rawIllustrations = resolvedEls.map((el) => ({
      motif: el._resolvedMotif || storyboardRenderer.classifyVisualMotif(el, b),
      position: String(el.position || 'center'),
      color: el.color || sceneAccent
    }));

    const rawElements = Array.isArray(b.elements) ? b.elements : [];
    const hasExplicitCharacter = !noHostCharacter && (
      rawIllustrations.some((il) => il.motif === 'character') ||
      rawElements.some((el) => el && (el.kind === 'character' || el.type === 'character'))
    );
    // Karakter sürekliliği: ilk sahnelerde kalıp kaybolmasın; açılış, tepki ve kapanış
    // sahnelerinde değişen duruş/mimikle tekrar sahneye gelsin (ara teknik sahnede cameo rozetle yer alsın).
    // NOT: Karaktersiz olay animasyonu nişlerinde (Epoch / Efsaneler ve Gerçekler / Köken) ekrana ASLA kişi çıkmaz!
    const includeFullCharacter = !noHostCharacter && (hasExplicitCharacter || (
      storyboardUsesCharacter && (
        idx === 0 ||
        idx === alignedSb.blocks.length - 1 ||
        idx % 2 === 1
      )
    ));
    const explicitObjects = rawIllustrations
      .map((il) => il.motif)
      .filter((m) => m && m !== 'character' && m !== 'smart_emblem' && m !== 'badge');

    // Her sahnede tekrar eden düz elmas (smart_emblem) yerine anlatılan kavrama özel,
    // ardışık tekrar etmeyen ve konuyla %100 uyumlu nesne/simge seç; karakter sürekliliğini ise canlı ifadeyle koru.
    const primaryObject = pickFreshObjectMotif(
      [artScene.hero_motif, ...explicitObjects, artScene.support_motif],
      idx,
      bodyText
    );
    usedObjectMotifs.add(primaryObject);
    prevObjectMotif = primaryObject;

    let illustrations;
    if (includeFullCharacter) {
      illustrations = [
        { motif: 'character', position: 'left', color: sceneAccent, emotion: characterEmotion, pose: characterPose, variant: characterVariant },
        { motif: primaryObject, position: 'right', color: theme.secondary_color }
      ];
    } else {
      const secondaryObject = pickFreshObjectMotif(
        [artScene.support_motif, ...explicitObjects.filter((m) => m !== primaryObject)],
        idx + 2,
        bodyText
      );
      illustrations = [
        { motif: primaryObject, position: 'left', color: sceneAccent },
        ...(secondaryObject && secondaryObject !== primaryObject
          ? [{ motif: secondaryObject, position: 'right', color: theme.secondary_color }]
          : [])
      ];
    }
    const sceneMetric = (artScene.scene_metric && typeof artScene.scene_metric === 'object')
      ? artScene.scene_metric
      : artDirector.buildSceneMetric(primaryObject, bodyText, idx, alignedSb.blocks.length, videoLang);
    const visualBeats = buildVisualBeatsForBlock(
      bodyText,
      tokens,
      durationInFrames,
      fps,
      primaryObject,
      (illustrations[1] && illustrations[1].motif) || artScene.support_motif || '',
      videoLang
    );
    const rawInstantCues = (Array.isArray(b.instant_visuals) && b.instant_visuals.length)
      ? b.instant_visuals
      : (Array.isArray(origBlock.instant_visuals) ? origBlock.instant_visuals : []);
    const heroWord = String(options.heroWord || alignedSb.hero_word || storyboard.hero_word || '').trim().toLowerCase();
    const rawHookVisual = String(options.hookVisual || alignedSb.hook_visual || storyboard.hook_visual || '').trim();
    const hookVisual = (bannedVisualSet && bannedVisualSet.has(visualStoryboard.sanitizeFreeSubject(rawHookVisual)))
      ? visualStoryboard.resolveNonRepeatingSubject(rawHookVisual, bodyText, fullNarrationContext, 0, globalEnteredSubjects, bannedVisualSet)
      : rawHookVisual;
    const cfg = options.docConfig || docConfig.loadDocConfig();
    const dataVisualsOn = options.dataVisuals !== undefined ? Boolean(options.dataVisuals) : cfg.data_visuals;
    const blockVisualHintForTimeline = [
      b.visual_goal || origBlock.visual_goal || '',
      b.director_note || origBlock.director_note || '',
      Array.isArray(b.elements) ? b.elements.map((e) => (e && e.name) || '').join(' ') : ''
    ].filter(Boolean).join(' ');
    const blockElementsForTimeline = Array.isArray(b.elements) && b.elements.length
      ? b.elements
      : (Array.isArray(origBlock.elements) ? origBlock.elements : []);
    const instantVisuals = buildInstantVisualTimeline(rawInstantCues, tokens, durationInFrames, fps, {
      blockIndex: idx,
      isLastBlock: isLast,
      isGeminiDirected: alignedSb.source === 'gemini_multipass',
      blockElements: blockElementsForTimeline,
      highlightWords: Array.isArray(emp.highlight_words) ? emp.highlight_words : [],
      bodyText,
      topicContext: `${blockVisualHintForTimeline} ${fullNarrationContext}`.trim(),
      primaryMotif: primaryObject,
      secondaryMotif: (illustrations[1] && illustrations[1].motif) || artScene.support_motif || '',
      accent: sceneAccent,
      secondary: theme.secondary_color,
      lang: videoLang,
      globalEnteredSubjects,
      bannedVisualSet,
      prevBlockAnchor,
      prevAction: prevBlockAction,
      dataVisuals: dataVisualsOn,
      tempoPacing: tempoPacingOn,
      heroWord,
      hookVisual
    });
    const lastActionOfBlock = instantVisuals[instantVisuals.length - 1] && instantVisuals[instantVisuals.length - 1].action;
    if (lastActionOfBlock) prevBlockAction = lastActionOfBlock;
    const rawMicroEvents = Array.isArray(b.micro_events)
      ? b.micro_events
      : (Array.isArray(origBlock.micro_events) ? origBlock.micro_events : []);
    const microEvents = tempoPacingOn
      ? buildVisualMicroEvents(instantVisuals, tokens, durationInFrames, fps, rawMicroEvents)
      : [];
    const hookSentence = idx === 0
      ? String(bodyText || '').split(/(?<=[.!?])\s+/)[0].trim()
      : '';
    // Açılış sahnesi (Blok 0) geçişini cümle ortasında (sabit 2.5s) koparma:
    // Tek cümlelik açılış bloğuysa (<= 6.0s) tüm cümle sonuna kadar, çok cümleli bloksa 1. cümlenin tam sonuna kadar tut!
    let hookWindowFrames = Math.round(fps * 2.5);
    if (idx === 0) {
      const firstSentEndIdx = tokens.findIndex((tk, ti) => ti >= 2 && /[.!?]["'”’)]?$/.test(String(tk.word || '')));
      const isSingleOpeningSentence = firstSentEndIdx === -1 || firstSentEndIdx >= tokens.length - 2;
      if (isSingleOpeningSentence && durationInFrames <= Math.round(fps * 6.0)) {
        hookWindowFrames = durationInFrames;
      } else if (firstSentEndIdx >= 2 && firstSentEndIdx < tokens.length - 1) {
        const nextTok = tokens[firstSentEndIdx + 1];
        const endTok = tokens[firstSentEndIdx];
        const boundaryFrame = (nextTok && Number.isFinite(nextTok.spokenFrame))
          ? Math.max(Math.round(fps * 2.0), nextTok.spokenFrame - 2)
          : (endTok && Number.isFinite(endTok.spokenFrame) ? endTok.spokenFrame + Math.round(fps * 0.45) : Math.round(fps * 2.5));
        hookWindowFrames = Math.max(Math.round(fps * 2.0), Math.min(durationInFrames, Math.min(Math.round(fps * 5.8), boundaryFrame)));
      } else {
        // > 6s tek uzun cümlede cümle ortasında kelime bölmeden ilk doğal noktalama (virgül/noktalı virgül) durağına hizala
        const clauseIdx = tokens.findIndex((tk, ti) => ti >= 3 && /[,;:—–]$/.test(String(tk.word || '')) && Number.isFinite(tk.spokenFrame) && tk.spokenFrame >= Math.round(fps * 2.0) && tk.spokenFrame <= Math.round(fps * 4.8));
        if (clauseIdx >= 0 && tokens[clauseIdx + 1] && Number.isFinite(tokens[clauseIdx + 1].spokenFrame)) {
          hookWindowFrames = Math.max(Math.round(fps * 2.0), Math.min(durationInFrames, tokens[clauseIdx + 1].spokenFrame - 2));
        } else {
          hookWindowFrames = Math.min(durationInFrames, Math.round(fps * 3.0));
        }
      }
    }
    // Açılış sahnesindeki anlam karşıtlığı (yet / but / however / virgül) tam seslendirme karesini hesapla
    let contrastFrame = Math.round(hookWindowFrames * 0.46);
    if (idx === 0 && tokens.length >= 4) {
      const pivotTok = tokens.find((tk, ti) => ti >= 2 && /^(yet|but|however|instead|actually|whereas|oysa|fakat|ama|ancak)$/i.test(normalizeToken(tk.word)) && Number.isFinite(tk.spokenFrame));
      const commaIdx = tokens.findIndex((tk, ti) => ti >= 2 && /[,;:—–]$/.test(String(tk.word || '')));
      const afterComma = commaIdx >= 0 && tokens[commaIdx + 1] && Number.isFinite(tokens[commaIdx + 1].spokenFrame) ? tokens[commaIdx + 1] : null;
      if (pivotTok) {
        contrastFrame = Math.max(12, Math.min(hookWindowFrames - 18, pivotTok.spokenFrame));
      } else if (afterComma) {
        contrastFrame = Math.max(12, Math.min(hookWindowFrames - 18, afterComma.spokenFrame));
      }
    }
    const lastCueOfBlock = instantVisuals[instantVisuals.length - 1] || null;
    prevBlockAnchor = lastCueOfBlock
      ? {
        visual_subject: lastCueOfBlock.visual_subject,
        position: lastCueOfBlock.position,
        color: lastCueOfBlock.color,
        secondaryColor: lastCueOfBlock.secondaryColor
      }
      : prevBlockAnchor;
    const narrativeLinks = (b.narrative_links && typeof b.narrative_links === 'object')
      ? b.narrative_links
      : ((origBlock.narrative_links && typeof origBlock.narrative_links === 'object') ? origBlock.narrative_links : {});
    const characterGuide = noHostCharacter
      ? null
      : {
        role: 'narrator_guide',
        alwaysVisible: true,
        emotion: characterEmotion,
        pose: characterPose,
        color: sceneAccent,
        interaction: String(narrativeLinks.character_interaction || (videoLang === 'tr' ? 'Görselleri işaret ederek anlatıyor' : 'Guides and points to active visuals'))
      };

    let eventDrama = null;
    if (eventAnimationMode) {
      const inferredDrama = inferEventDramaForSentence(
        bodyText,
        idx,
        alignedSb.blocks.length,
        resolvedNicheId,
        prevEventType,
        videoLang
      );
      prevEventType = inferredDrama.eventType;
      // Yalnızca yıldırım gibi özel fiziksel olay animasyonu veya görsel cue'su boş bloklarda
      // hazır EventDramaScene şablonuna geç; diğer tüm sahnelerde Gemini'nin kendi instantVisuals +
      // DataVisualCards + layout + elements + director_note sahnesini karaktersiz tam tuvalde oynat!
      const hasRichStoryboardVisuals = Array.isArray(instantVisuals) && instantVisuals.length > 0;
      const useDedicatedDrama = Boolean(
        inferredDrama.eventType === 'lightning_strike_drama' ||
        !hasRichStoryboardVisuals
      );
      eventDrama = {
        type: inferredDrama.eventType,
        phaseLabels: inferredDrama.phaseLabels,
        focalMotif: primaryObject,
        useDedicatedDrama
      };
    }

    const spokenNumsInBlock = visualStoryboard.extractSpokenNumbers(bodyText);
    const blockSpokenNumber = spokenNumsInBlock.length ? Number(spokenNumsInBlock[0].value) : null;
    const blockCardColor = (useStoryboardTheme && isHexColor(blockLayout.card_color))
      ? blockLayout.card_color.trim()
      : theme.surface_bg;
    const blockBgColor = (useStoryboardTheme && isHexColor(blockLayout.bg_color))
      ? blockLayout.bg_color.trim()
      : theme.bg_color;
    const blockFontFamily = String(
      (b.typography && b.typography.font_family) ||
      (origBlock.typography && origBlock.typography.font_family) ||
      theme.font_family ||
      "'Inter', 'Segoe UI', Arial, sans-serif"
    ).trim();
    const blockDirectorNote = String(b.director_note || origBlock.director_note || '').trim().slice(0, 220);
    const blockVisualGoal = String(b.visual_goal || origBlock.visual_goal || '').trim().slice(0, 180);
    const blockElements = Array.isArray(b.elements) && b.elements.length
      ? b.elements
      : (Array.isArray(origBlock.elements) ? origBlock.elements : []);
    const sceneTitle = cleanSceneHeaderTitle((b.text_layers && b.text_layers.top_text) || (origBlock.text_layers && origBlock.text_layers.top_text) || '');

    // Ardışık bloklarda birebir aynı yerleşim (zone) + kart tipinin tekrarlanmasını engelle (görsel ritim çeşitliliği)
    const rawZone = String(blockLayout.zone || 'center').trim().toLowerCase();
    const rawCardType = String(blockLayout.card_type || 'diagram_stage').trim().toLowerCase();
    const zoneCycle = ['center', 'top', 'split_horizontal', 'bottom', 'full_stage', 'split_vertical'];
    const cardCycle = ['diagram_stage', 'comparison_card', 'insight_card', 'ranking_card', 'speech_bubble'];
    let resolvedZone = isLast ? 'full_stage' : rawZone;
    let resolvedCardType = isLast ? 'diagram_stage' : rawCardType;
    if (!isLast && prevBlockZone && resolvedZone === prevBlockZone && resolvedCardType === prevBlockCardType) {
      resolvedZone = zoneCycle[(zoneCycle.indexOf(resolvedZone) + 1 + idx) % zoneCycle.length];
      resolvedCardType = cardCycle[(cardCycle.indexOf(resolvedCardType) + 1) % cardCycle.length];
    }
    prevBlockZone = resolvedZone;
    prevBlockCardType = resolvedCardType;

    return {
      index: idx,
      isFirst: idx === 0,
      isLast,
      totalBlocks: alignedSb.blocks.length,
      lang: videoLang,
      visual_language: (sceneMetric && sceneMetric.visual_language) || artDirector.detectVisualLanguage(bodyText),
      no_host_character: noHostCharacter,
      event_animation_mode: eventAnimationMode,
      event_drama: eventDrama,
      fromFrame,
      durationInFrames,
      start_sec: b.start_sec,
      end_sec: b.end_sec,
      duration_sec: b.duration_sec,
      zone: resolvedZone,
      stage_layout: artScene.stage_layout || 'immersive_hero',
      composition_mode: artScene.composition_mode || 'hero_center_open',
      camera_motion: artScene.camera_motion || 'parallax_depth',
      card_type: resolvedCardType,
      bg_color: blockBgColor,
      accent_color: sceneAccent,
      scene_bg_tint: useStoryboardTheme ? theme.bg_secondary : (artScene.scene_bg_tint || theme.bg_secondary),
      character_emotion: noHostCharacter ? '' : characterEmotion,
      character_pose: noHostCharacter ? '' : characterPose,
      character_guide: characterGuide,
      character_cameo: !noHostCharacter && !includeFullCharacter && storyboardUsesCharacter
        ? { emotion: characterEmotion, pose: characterPose, color: sceneAccent }
        : null,
      narrative_links: narrativeLinks,
      scene_metric: sceneMetric,
      callout_badge: artScene.callout_badge || '',
      action_tags: Array.isArray(artScene.action_tags) ? artScene.action_tags : [],
      card_color: blockCardColor,
      font_family: blockFontFamily,
      director_note: blockDirectorNote,
      visual_goal: blockVisualGoal,
      spoken_line: bodyText,
      body_text: String((b.text_layers && b.text_layers.body_text) || bodyText).trim().slice(0, 180),
      highlight_words: Array.isArray(emp.highlight_words) ? emp.highlight_words : [],
      elements: blockElements,
      scene_title: sceneTitle,
      spoken_number: Number.isFinite(blockSpokenNumber) ? blockSpokenNumber : null,
      top_text: String((b.text_layers && b.text_layers.top_text) || '').trim().slice(0, 44),
      bottom_text: String((b.text_layers && b.text_layers.bottom_text) || '').trim().slice(0, 44),
      highlight_color: theme.highlight_bg,
      highlight_text: theme.highlight_text,
      character_variant: noHostCharacter ? '' : characterVariant,
      layout_archetype: layoutArchetype,
      layout_enhanced: layoutEnhanced,
      character_scale: characterConfig.scale,
      character_mode: characterConfig.mode,
      hero_word: heroWord,
      hook_visual: hookVisual,
      hook_sticker_data_uri: idx === 0 ? (alignedSb.hook_sticker_data_uri || storyboard.hook_sticker_data_uri || (instantVisuals[0] && instantVisuals[0].sticker_data_uri) || null) : null,
      hook_svg_spec: idx === 0 ? (alignedSb.hook_svg_spec || storyboard.hook_svg_spec || (instantVisuals[0] && instantVisuals[0].svg_spec) || null) : null,
      hook_mode: hookMode,
      hook_text: hookSentence,
      hook_window_frames: hookWindowFrames,
      hook_contrast_frame: contrastFrame,
      tempo_pacing_enabled: tempoPacingOn,
      data_visuals_enabled: dataVisualsOn,
      multi_node_stage: Boolean(
        b.multi_node_stage === true ||
        origBlock.multi_node_stage === true ||
        instantVisuals.filter((iv) => iv && (iv.sticker_data_uri || iv.svg_spec)).length >= 2 ||
        instantVisuals.some((iv) => iv && (iv.dock_on_context === true || iv.dock_anchor_index != null))
      ),
      highlight_style: (useStoryboardTheme && emp.style) ? emp.style : (theme.highlight_style || emp.style || 'pill_accent'),
      tokens,
      phraseChunks,
      visualBeats,
      instantVisuals,
      microEvents,
      illustrations
    };
  });

  const usedVisualElements = [...new Set(
    blocks.flatMap((blk) => (Array.isArray(blk.instantVisuals) ? blk.instantVisuals.map((iv) => iv && iv.visual_subject) : []))
      .map(visualStoryboard.sanitizeFreeSubject)
      .filter(Boolean)
  )];
  if (options.recordUnique === true && usedVisualElements.length) {
    artDirector.recordUsedVisualElements(usedVisualElements, {
      channel: options.channel || alignedSb.channel,
      topic: alignedSb.topic || '',
      historyFile: options.historyFile
    });
  }

  const totalFrames = Math.max(fps, frameCursor);
  return {
    fps,
    lang: videoLang,
    preRenderCheck,
    visualVersion,
    nicheId: resolvedNicheId,
    noHostCharacter,
    eventAnimationMode,
    channelRecLabel,
    channelBadge,
    layoutEnhanced,
    characterConfig,
    characterVariant: noHostCharacter ? '' : characterVariant,
    layoutArchetype,
    totalFrames,
    totalDuration: Number((totalFrames / fps).toFixed(3)),
    subtitleAnchor: FIXED_SUBTITLE_ANCHOR,
    usedVisualElements,
    bannedVisualElements,
    theme,
    blocks,
    artDirection: {
      theme_preset: art.theme_preset,
      theme_label: art.theme_label,
      character_variant: noHostCharacter ? '' : characterVariant,
      layout_archetype: layoutArchetype,
      format_archetype: cfg.format_archetype_lock ? (art.format_archetype || 'question_answer') : 'gemini_storyboard',
      format_archetype_repeated: cfg.format_archetype_lock ? Boolean(art.format_archetype_repeated) : false,
      no_host_character: noHostCharacter,
      event_animation_mode: eventAnimationMode,
      source: art.source,
      lang: videoLang,
      is_dark: pal.is_dark,
      bg_texture: pal.bg_texture
    },
    audioSync: alignedSb.audio_sync || null,
    alignedStoryboard: alignedSb
  };
}

function latestRemotionSourceMtime() {
  const dir = path.join(__dirname, 'remotion');
  let maxMtime = 0;
  try {
    for (const name of fs.readdirSync(dir)) {
      const st = fs.statSync(path.join(dir, name));
      if (st.mtimeMs > maxMtime) maxMtime = st.mtimeMs;
    }
  } catch {}
  return maxMtime;
}

async function ensureRemotionBundle(bundler) {
  const curMtime = latestRemotionSourceMtime();
  if (cachedBundle && fs.existsSync(cachedBundle) && cachedBundleMtime >= curMtime) {
    return cachedBundle;
  }
  const bundleLocation = await bundler.bundle({
    entryPoint: ENTRY_POINT,
    webpackOverride: (config) => config
  });
  cachedBundle = bundleLocation;
  cachedBundleMtime = curMtime;
  return bundleLocation;
}

/**
 * Remotion ile 1080x1920 30fps sessiz H.264 MP4 üretir (ElevenLabs/FFmpeg ses birleştirmeye hazır).
 */
async function renderRemotionStoryboard(opts) {
  const options = opts || {};
  const avail = checkRemotionAvailability();
  if (!avail.available) {
    throw new Error(avail.reason || 'Remotion paketleri kurulu değil.');
  }

  const built = buildRemotionProps(options.storyboard, {
    sceneAudio: options.sceneAudio,
    artDirection: options.artDirection,
    targetDuration: options.targetDuration,
    visualVersion: options.visualVersion || options.renderMode,
    channel: options.channel,
    nicheId: options.nicheId || options.niche,
    noHostCharacter: options.noHostCharacter,
    eventAnimationMode: options.eventAnimationMode,
    channelRecLabel: options.channelRecLabel || options.pageLabel,
    characterVariant: options.characterVariant,
    layoutArchetype: options.layoutArchetype,
    enforceCooldown: options.enforceCooldown !== false,
    bannedVisualElements: options.bannedVisualElements,
    historyFile: options.historyFile,
    recordUnique: false,
    fps: options.fps || FPS
  });

  const dest = options.dest;
  if (!dest) throw new Error('Remotion çıktı dosya yolu (dest) gerekli.');
  fs.mkdirSync(path.dirname(dest), { recursive: true });

  const bundler = options.bundlerModule || require('@remotion/bundler');
  const rendererMod = options.rendererModule || require('@remotion/renderer');
  const serveUrl = await ensureRemotionBundle(bundler);
  const browserExecutable = options.browserExecutable || avail.browserExecutable || undefined;

  const inputProps = {
    fps: built.fps,
    visualVersion: built.visualVersion,
    nicheId: built.nicheId,
    noHostCharacter: built.noHostCharacter,
    eventAnimationMode: built.eventAnimationMode,
    channelRecLabel: built.channelRecLabel,
    channelBadge: built.channelBadge,
    layoutEnhanced: built.layoutEnhanced,
    characterConfig: built.characterConfig,
    characterVariant: built.characterVariant,
    layoutArchetype: built.layoutArchetype,
    totalFrames: built.totalFrames,
    theme: built.theme,
    blocks: built.blocks
  };

  const composition = await rendererMod.selectComposition({
    serveUrl,
    id: COMPOSITION_ID,
    inputProps,
    browserExecutable,
    timeoutInMilliseconds: 120000
  });

  await rendererMod.renderMedia({
    composition,
    serveUrl,
    codec: 'h264',
    pixelFormat: 'yuv420p',
    outputLocation: dest,
    inputProps,
    muted: true,
    browserExecutable,
    concurrency: Number(options.concurrency) || 2,
    timeoutInMilliseconds: 240000
  });

  if (!fs.existsSync(dest) || fs.statSync(dest).size < 1024) {
    throw new Error('Remotion geçerli MP4 çıktısı üretemedi.');
  }

  // Render başarıyla tamamlandı: kullanılan tüm görsel ögeleri 15 video tekrar yasağı geçmişine kaydet
  if (options.recordUnique !== false && Array.isArray(built.usedVisualElements) && built.usedVisualElements.length) {
    artDirector.recordUsedVisualElements(built.usedVisualElements, {
      channel: options.channel || (options.storyboard && options.storyboard.channel) || '',
      topic: (options.storyboard && options.storyboard.topic) || '',
      historyFile: options.historyFile
    });
  }

  return {
    dest,
    engine: 'remotion',
    fps: built.fps,
    totalFrames: built.totalFrames,
    totalDuration: built.totalDuration,
    blocks: built.blocks.length,
    renderedBlocks: built.blocks.length,
    recoveredBlocks: 0,
    artDirection: built.artDirection,
    audioSync: built.audioSync,
    alignedStoryboard: built.alignedStoryboard
  };
}

/**
 * Tek bir sahne karesini Remotion `renderStill` ile JPG olarak üretir.
 */
async function renderRemotionStillJpg(opts) {
  const options = opts || {};
  const avail = checkRemotionAvailability();
  if (!avail.available) {
    throw new Error(avail.reason || 'Remotion paketleri kurulu değil.');
  }
  const built = buildRemotionProps(options.storyboard, {
    sceneAudio: options.sceneAudio,
    artDirection: options.artDirection,
    targetDuration: options.targetDuration,
    visualVersion: options.visualVersion || options.renderMode,
    channel: options.channel,
    nicheId: options.nicheId || options.niche,
    noHostCharacter: options.noHostCharacter,
    eventAnimationMode: options.eventAnimationMode,
    channelRecLabel: options.channelRecLabel || options.pageLabel,
    characterVariant: options.characterVariant,
    layoutArchetype: options.layoutArchetype,
    enforceCooldown: options.enforceCooldown !== false,
    bannedVisualElements: options.bannedVisualElements,
    historyFile: options.historyFile,
    recordUnique: false,
    fps: options.fps || FPS
  });
  const dest = options.dest;
  fs.mkdirSync(path.dirname(dest), { recursive: true });

  const bundler = options.bundlerModule || require('@remotion/bundler');
  const rendererMod = options.rendererModule || require('@remotion/renderer');
  const serveUrl = await ensureRemotionBundle(bundler);
  const browserExecutable = options.browserExecutable || avail.browserExecutable || undefined;

  const inputProps = {
    fps: built.fps,
    visualVersion: built.visualVersion,
    nicheId: built.nicheId,
    noHostCharacter: built.noHostCharacter,
    eventAnimationMode: built.eventAnimationMode,
    channelRecLabel: built.channelRecLabel,
    channelBadge: built.channelBadge,
    layoutEnhanced: built.layoutEnhanced,
    characterConfig: built.characterConfig,
    characterVariant: built.characterVariant,
    layoutArchetype: built.layoutArchetype,
    totalFrames: built.totalFrames,
    theme: built.theme,
    blocks: built.blocks
  };
  const composition = await rendererMod.selectComposition({
    serveUrl,
    id: COMPOSITION_ID,
    inputProps,
    browserExecutable,
    timeoutInMilliseconds: 120000
  });
  const frame = Math.max(0, Math.min(built.totalFrames - 1, Math.round(Number(options.frame) || Math.floor(built.fps * 0.9))));
  await rendererMod.renderStill({
    composition,
    serveUrl,
    output: dest,
    frame,
    imageFormat: 'jpeg',
    jpegQuality: 90,
    inputProps,
    browserExecutable,
    timeoutInMilliseconds: 120000
  });
  return { dest, frame, engine: 'remotion' };
}

/**
 * Instagram / Facebook / YouTube profil grid görünümü için dikkat çekici / hafif mizahi
 * özel kapak görselini (1080x1920, orta 1:1 grid güvenli alanlı) ayrı .jpg/.png olarak üretir.
 */
async function renderRemotionProfileCoverJpg(opts) {
  const options = opts || {};
  const avail = checkRemotionAvailability();
  if (!avail.available) {
    throw new Error(avail.reason || 'Remotion paketleri kurulu değil.');
  }
  const dest = options.dest;
  if (!dest) throw new Error('Kapak çıktı yolu (dest) gerekli.');
  fs.mkdirSync(path.dirname(dest), { recursive: true });

  const bundler = options.bundlerModule || require('@remotion/bundler');
  const rendererMod = options.rendererModule || require('@remotion/renderer');
  const serveUrl = await ensureRemotionBundle(bundler);
  const browserExecutable = options.browserExecutable || avail.browserExecutable || undefined;

  const inputProps = Object.assign({}, options.coverProps || {});
  const ext = path.extname(dest).toLowerCase();
  const imageFormat = ext === '.png' ? 'png' : 'jpeg';
  const glCandidates = ['angle', 'swiftshader'];
  let lastErr = null;
  for (let i = 0; i < glCandidates.length; i++) {
    const gl = glCandidates[i];
    try {
      const composition = await rendererMod.selectComposition({
        serveUrl,
        id: 'ProfileCover',
        inputProps,
        browserExecutable,
        chromiumOptions: { gl },
        timeoutInMilliseconds: 120000
      });
      await rendererMod.renderStill({
        composition,
        serveUrl,
        output: dest,
        frame: 12,
        imageFormat,
        jpegQuality: imageFormat === 'jpeg' ? 92 : undefined,
        inputProps,
        browserExecutable,
        chromiumOptions: { gl },
        timeoutInMilliseconds: 120000
      });
      return { dest, engine: 'remotion_cover', format: imageFormat, gl };
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr || new Error('3D profil kapağı render edilemedi.');
}

module.exports = {
  FPS,
  OUT_W,
  OUT_H,
  SAFE_ZONES,
  FREEFORM_SAFE_BOUNDS,
  FIXED_SUBTITLE_ANCHOR,
  PRE_SPEECH_LEAD_FRAMES,
  COMPOSITION_ID,
  ENTRY_POINT,
  REQUIRED_PACKAGES,
  EVENT_DRAMA_TYPES,
  NO_HOST_EVENT_NICHES,
  isNoHostEventNiche,
  inferEventDramaForSentence,
  resolveChannelRecLabel,
  detectBrowserExecutable,
  checkRemotionAvailability,
  chunkTokensForKineticFlow,
  buildVisualBeatsForBlock,
  buildInstantVisualTimeline,
  buildVisualMicroEvents,
  computeMaxVisualEventIntervalSec,
  buildRemotionProps,
  renderRemotionStoryboard,
  renderRemotionStillJpg,
  renderRemotionProfileCoverJpg
};
