'use strict';

/**
 * 3D Viral Poster Kapak Motoru & Videonun Başına 0.167s Görünmez Kapak Gömücü.
 *
 * - 12 tamamen farklı dev-kafa / makro / derinlikli poster düzeni + 14 canlı palet + 6 çılgın 3D mimik.
 * - Son 6 videonun düzeni, son 6 videonun paleti ve son 3 videonun mimiği tekrar kullanılmaz.
 * - Kelimeler ASLA ortadan kesilmez; gereksiz giriş dolguları elenip vurucu 2-4 kelime seçilir.
 * - Ücretsiz ($0) Gemini anahtarı varsa otomatik vurucu başlık/mimik/obje seçer, yoksa zengin yerel kurallar devreye girer.
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execFile } = require('child_process');
const artDirector = require('./art-director');
const remotionRenderer = require('./remotion-renderer');

let world3dDirector = null;
try { world3dDirector = require('./world3d-director'); } catch {}
let docKeys = null;
try { docKeys = require('./documentary-keys'); } catch {}

const COVER_FLASH_SEC = 0.167;
const PLATFORM_COVER_OFFSET_SEC = 0.1;

const GRID_SAFE_SQUARE = Object.freeze({
  x: 0,
  y: 420,
  width: 1080,
  height: 1080
});

const COVER_LAYOUT_IDS = Object.freeze([
  'giant_head_corner_peek',
  'macro_face_left_word_right',
  'magazine_behind_head',
  'giant_object_tiny_peek',
  'split_vs_shock',
  'side_edge_peek_right',
  'arcade_pop_big_head',
  'breaking_tabloid_flash',
  'spotlight_beam_peek',
  'duo_drama_closeup',
  'bottom_look_up_wow',
  'comic_sash_collage'
]);

const COVER_PALETTE_IDS = Object.freeze([
  'emerald_gold',
  'daylight_arcade',
  'crimson_amber',
  'sunset_coral',
  'neon_lime_cobalt',
  'royal_violet_mint',
  'fiery_orange_dark',
  'ocean_teal_gold',
  'bubblegum_sky',
  'electric_magenta_cyan',
  'toxic_mint_slate',
  'retro_comic_red_cyan',
  'golden_cinema_noir',
  'sunny_peach_indigo'
]);

const COVER_MIMIC_IDS = Object.freeze([
  'jaw_drop_shock',
  'mind_blown',
  'suspicious_rock',
  'crazy_excited',
  'panicked_sweat',
  'sly_secret'
]);

const VALID_COVER_PROP_IDS = new Set([
  'airplane_window_pinhole_3d',
  'bank_deeds_papers_3d',
  'battery_charging_3d',
  'beanie_pompom_3d',
  'black_briefcase_3d',
  'broken_chain_3d',
  'camera_cinema_3d',
  'cash_stack_3d',
  'clock_floating',
  'coffee_cup_steam',
  'compass_3d',
  'crown_gold_3d',
  'diamond_gem_3d',
  'dna_helix_3d',
  'earth_globe_3d',
  'espresso_beans_3d',
  'football_ball_3d',
  'gift_box_3d',
  'glowing_brain',
  'gold_coin_stack_3d',
  'goldfish_bowl_3d',
  'great_wall_section_3d',
  'green_check_stamp_3d',
  'heart_pulsing_3d',
  'horse_3d',
  'hourglass_3d',
  'key_gold_3d',
  'lightbulb_glow',
  'lightning_rod_tower',
  'luxury_sedan_3d',
  'luxury_sports_car_3d',
  'magnifying_glass_3d',
  'megaphone_3d',
  'microscope_3d',
  'patent_scroll_3d',
  'private_jet_3d',
  'pyramid_3d',
  'red_alarm_siren_3d',
  'red_cross_stamp_3d',
  'rocket_3d',
  'scale_balance_3d',
  'shield_metallic',
  'ship_sailing_3d',
  'sleep_zzz_3d',
  'smartphone_alert',
  'speech_bubble_3d',
  'superhero_mask_3d',
  'sword_medieval_3d',
  'thought_cloud_3d',
  'tongue_taste_map_3d',
  'trophy_gold_3d',
  'ufo_saucer_3d',
  'viking_helmet_3d',
  'vintage_pocket_watch_3d',
  'volcano_3d',
  'whale_3d'
]);

const GENERIC_BG_PROP_IDS = new Set([
  'wooden_doorway_3d',
  'dining_table_set_3d',
  'defense_brick_wall',
  'green_check_stamp_3d',
  'red_cross_stamp_3d'
]);

const VALID_EMOTIONS = new Set(['shocked', 'amazed', 'curious', 'confident', 'happy', 'worried', 'angry', 'neutral', 'excited']);
const VALID_POSES = new Set([
  'shock',
  'gasp_cover_mouth',
  'thinking',
  'point_up',
  'point_target',
  'cheer',
  'explain',
  'show_phone',
  'defensive',
  'wave',
  'shrug_confused',
  'facepalm',
  'point_laugh',
  'sip_tea',
  'catch_arms'
]);

const COVER_CONCEPT_SCHEMA = Object.freeze({
  type: 'OBJECT',
  properties: {
    headline: { type: 'STRING' },
    kicker: { type: 'STRING' },
    highlight_word_index: { type: 'NUMBER' },
    cover_mimic: { type: 'STRING' },
    hero_emotion: { type: 'STRING' },
    hero_pose: { type: 'STRING' },
    featured_prop: { type: 'STRING' },
    secondary_prop: { type: 'STRING' },
    wants_secondary_character: { type: 'BOOLEAN' },
    secondary_role_hint: { type: 'STRING' },
    layout_preference: { type: 'STRING' }
  },
  required: ['headline', 'kicker', 'featured_prop', 'cover_mimic']
});

const TR_STOP_WORDS = new Set([
  've', 'ile', 'bir', 'bu', 'şu', 'o', 'de', 'da', 'ki', 'mi', 'mı', 'mu', 'mü',
  'için', 'gibi', 'daha', 'çok', 'ama', 'fakat', 'ancak', 'ya', 'ne', 'nasıl',
  'neden', 'niye', 'olan', 'olarak', 'olsa', 'olsaydı', 'her', 'kadar', 'sonra',
  'önce', 'sana', 'seni', 'senin', 'ben', 'beni', 'onu', 'onun', 'bunu', 'kendi',
  'sabah', 'akşam', 'gece', 'gün', 'biraz', 'durumu', 'hakkında', 'şey',
  'diye', 'yok', 'var', 'işte', 'sanki', 'tüm', 'bütün', 'hiç', 'hep', 'düşün',
  'hayal', 'keşfet', 'biliyormusun', 'bak'
]);

const EN_STOP_WORDS = new Set([
  'the', 'and', 'for', 'that', 'this', 'with', 'from', 'your', 'you', 'what',
  'why', 'how', 'when', 'who', 'where', 'was', 'were', 'are', 'is', 'can', 'could',
  'would', 'should', 'will', 'have', 'has', 'had', 'not', 'but', 'just', 'like',
  'about', 'into', 'over', 'after', 'before', 'every', 'all', 'out', 'off', 'one',
  'only', 'really', 'actually', 'ever', 'never', 'even', 'then', 'than', 'its',
  'their', 'his', 'her', 'our', 'they', 'them', 'did', 'does', 'doing', 'being',
  'because', 'most', 'more', 'very', 'much', 'many', 'some', 'such', 'here', 'there',
  'think', 'behold', 'imagine', 'discover', 'ultimate', 'suddenly', 'step', 'stand',
  'page', 'tiny', 'without', 'holding', 'reaches', 'quiet', 'morning', 'tomorrow',
  'street', 'neighborhood', 'vertical', 'flexible', 'identical', 'actually'
]);

const BILLIONAIRE_DAD_CHAR = Object.freeze({
  ageRole: 'elder',
  skinColor: '#F3CFB6',
  hairStyle: 'short',
  hairColor: '#CBD5E1',
  headwear: 'none',
  glasses: 'round',
  outfit: 'suit',
  topColor: '#1E293B',
  innerColor: '#F8FAFC',
  bottomColor: '#0F172A',
  shoeColor: '#111827',
  accentColor: '#FACC15'
});

function hasTurkishChars(str) {
  return /[çğıöşüÇĞİÖŞÜ]/.test(String(str || ''));
}

function upperCaseForLang(text, lang) {
  const s = String(text || '');
  return lang === 'tr' ? s.toLocaleUpperCase('tr-TR') : s.toUpperCase();
}

function mapToRealPose(pose) {
  const p = String(pose || '').trim().toLowerCase();
  if (p === 'amazed_raise' || p === 'hands_up') return 'shock';
  if (p === 'point_prop' || p === 'point_side') return 'point_target';
  if (p === 'thinking_chin') return 'thinking';
  if (p === 'present_prop') return 'explain';
  if (VALID_POSES.has(p)) return p;
  return 'shock';
}

function defaultHistoryPath(options) {
  return (options && options.historyFile) || path.join(__dirname, 'output', 'cover_history.json');
}

function loadCoverHistory(file) {
  try {
    const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (raw && Array.isArray(raw.recent)) return raw.recent.slice(-30);
  } catch {}
  return [];
}

function saveCoverHistory(file, recent) {
  try {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify({ recent: recent.slice(-30) }, null, 2), 'utf8');
  } catch {}
}

function hashSeed(input) {
  return crypto.createHash('sha256').update(String(input || 'cover')).digest();
}

function pickDistinctCoverStyle(options = {}) {
  const histFile = defaultHistoryPath(options);
  const recent = options.ignoreHistory ? [] : loadCoverHistory(histFile);
  const recentLayouts = new Set(recent.slice(-6).map((r) => r && r.layout_id).filter(Boolean));
  const recentPalettes = new Set(recent.slice(-6).map((r) => r && r.palette_id).filter(Boolean));
  const recentMimics = new Set(recent.slice(-3).map((r) => r && r.cover_mimic).filter(Boolean));

  const entropy = options.seed != null
    ? String(options.seed)
    : `${Date.now()}|${crypto.randomBytes(4).toString('hex')}`;
  const digest = hashSeed(`${options.topic || ''}|${options.channel || ''}|${options.hostAccount || ''}|${entropy}`);

  const prefLayout = String(options.preferredLayout || '').trim();
  let layoutPool = COVER_LAYOUT_IDS.filter((id) => !recentLayouts.has(id));
  if (!layoutPool.length) layoutPool = [...COVER_LAYOUT_IDS];
  const layoutId = (prefLayout && COVER_LAYOUT_IDS.includes(prefLayout))
    ? prefLayout
    : layoutPool[digest[0] % layoutPool.length];

  const prefPalette = String(options.preferredPalette || '').trim();
  let palettePool = COVER_PALETTE_IDS.filter((id) => !recentPalettes.has(id));
  if (!palettePool.length) palettePool = [...COVER_PALETTE_IDS];
  const paletteId = (prefPalette && COVER_PALETTE_IDS.includes(prefPalette))
    ? prefPalette
    : palettePool[digest[1] % palettePool.length];

  const prefMimic = String(options.preferredMimic || '').trim();
  let mimicPool = COVER_MIMIC_IDS.filter((id) => !recentMimics.has(id));
  if (!mimicPool.length) mimicPool = [...COVER_MIMIC_IDS];
  const coverMimic = (prefMimic && COVER_MIMIC_IDS.includes(prefMimic))
    ? prefMimic
    : mimicPool[digest[2] % mimicPool.length];

  if (options.recordHistory !== false) {
    recent.push({
      layout_id: layoutId,
      palette_id: paletteId,
      cover_mimic: coverMimic,
      topic: String(options.topic || '').slice(0, 60),
      at: new Date().toISOString()
    });
    saveCoverHistory(histFile, recent);
  }
  return { layout_id: layoutId, palette_id: paletteId, cover_mimic: coverMimic };
}

/**
 * Kelimeleri ASLA ortadan bölmeden sığdırır ("THINK CHAMELEONS CHANG?!" hatası imkânsız).
 */
function fitWholeWordsHeadline(rawWords, lang, maxChars = 24, suffix = '?!') {
  const words = (Array.isArray(rawWords) ? rawWords : String(rawWords || '').split(/\s+/))
    .map((w) => String(w || '').replace(/^[?!.,:;"'()[\]{}]+|[?!.,:;"'()[\]{}]+$/g, '').trim())
    .filter(Boolean);
  if (!words.length) return lang === 'tr' ? 'BUNU GÖRMELİSİN?!' : 'WAIT… REALLY?!';

  const chosen = [];
  let len = 0;
  for (let i = 0; i < words.length && chosen.length < 4; i++) {
    const up = upperCaseForLang(words[i], lang);
    const addLen = chosen.length ? up.length + 1 : up.length;
    if (chosen.length >= 2 && (len + addLen + suffix.length) > maxChars) break;
    if (chosen.length >= 1 && (len + addLen + suffix.length) > maxChars + 2) break;
    chosen.push(up);
    len += addLen;
  }
  let out = chosen.join(' ').trim();
  if (!out) out = upperCaseForLang(words[0], lang);
  if (!/[?!]$/.test(out)) out += suffix;
  return out;
}

function extractVisualsFromWorld3DPlan(plan, combinedText) {
  if (!plan || typeof plan !== 'object') return null;
  const rawCast = (plan.castMap && typeof plan.castMap === 'object')
    ? plan.castMap
    : ((plan.cast && typeof plan.cast === 'object') ? plan.cast : {});
  const isOffscreenRole = (k, v) => /(captain|kaptan|pilot|announcer|anons|narrator)/i.test(`${k || ''} ${(v && v.role) || ''}`);
  const castMap = {};
  for (const [k, v] of Object.entries(rawCast)) {
    if (v && typeof v === 'object' && !isOffscreenRole(k, v)) castMap[k] = v;
  }
  const scenes = Array.isArray(plan.scenes) ? plan.scenes : [];
  const hostAccount = String(plan.hostAccount || '').trim().toUpperCase() || '';
  const explicitHostChar = castMap.host || castMap.HERO || castMap.hero || null;
  let heroIsHost = Boolean(explicitHostChar);
  let heroChar = explicitHostChar;
  let chosenHeroKey = explicitHostChar ? (castMap.host ? 'host' : (castMap.HERO ? 'HERO' : 'hero')) : '';

  // Jokes / Zero-Fixed-Mascot plans: pick the first bespoke actor from scene 0 (or first key in castMap)
  const firstSceneActors = (scenes[0] && Array.isArray(scenes[0].actors)) ? scenes[0].actors : [];
  if (!heroChar && firstSceneActors.length) {
    const a0 = firstSceneActors[0];
    if (a0 && a0.castId && castMap[a0.castId]) {
      heroChar = castMap[a0.castId];
      chosenHeroKey = a0.castId;
      heroIsHost = false;
    } else if (a0 && a0.isHost === false && a0.character) {
      heroChar = a0.character;
      heroIsHost = false;
    }
  }
  if (!heroChar) {
    const castKeys = Object.keys(castMap).filter((k) => castMap[k] && typeof castMap[k] === 'object');
    if (castKeys.length) {
      chosenHeroKey = castKeys[0];
      heroChar = castMap[chosenHeroKey];
      heroIsHost = false;
    }
  } else if (firstSceneActors.length && firstSceneActors[0].isHost === false && !explicitHostChar) {
    heroIsHost = false;
  }

  let secondaryChar = null;
  const preferredSecKeys = ['DAD', 'dad', 'FATHER', 'father', 'MOM', 'mom', 'BOSS', 'boss', 'FRIEND', 'friend', 'MENTOR', 'BANKER'];
  for (const k of preferredSecKeys) {
    if (k !== chosenHeroKey && castMap[k] && typeof castMap[k] === 'object') {
      secondaryChar = castMap[k];
      break;
    }
  }
  if (!secondaryChar) {
    for (const [k, v] of Object.entries(castMap)) {
      if (!v || typeof v !== 'object') continue;
      if (/^(host|hero)$/i.test(k) || k === chosenHeroKey) continue;
      secondaryChar = v;
      break;
    }
  }

  const propCounts = new Map();
  let worldId = '';
  let skyMood = '';
  let customEnv = null;
  let phoneSpec = null;

  for (let i = 0; i < scenes.length; i++) {
    const sc = scenes[i];
    if (!sc || typeof sc !== 'object') continue;
    const scWorld = sc.worldId || sc.setting || '';
    if (!worldId && scWorld && scWorld !== 'office_boardroom_3d') {
      worldId = String(scWorld).trim();
      if (sc.customEnv && typeof sc.customEnv === 'object') customEnv = sc.customEnv;
    }
    const scMood = sc.skyMood || sc.mood || '';
    if (!skyMood && scMood) skyMood = String(scMood).trim();
    if (!phoneSpec && sc.phoneOverlay && sc.phoneOverlay.title) {
      phoneSpec = sc.phoneOverlay;
    }
    const candidates = [];
    if (sc.heroProp && sc.heroProp.id) candidates.push(String(sc.heroProp.id).trim());
    if (Array.isArray(sc.props)) {
      for (const p of sc.props) {
        if (p && p.id) candidates.push(String(p.id).trim());
      }
    }
    for (const pid of candidates) {
      if (!VALID_COVER_PROP_IDS.has(pid)) continue;
      const weight = GENERIC_BG_PROP_IDS.has(pid) ? 0.2 : (i === 0 || i === scenes.length - 2 ? 1.5 : 1.0);
      propCounts.set(pid, (propCounts.get(pid) || 0) + weight);
    }
  }

  if (!worldId && scenes[0] && scenes[0].worldId) {
    worldId = String(scenes[0].worldId).trim();
    if (!customEnv && scenes[0].customEnv && typeof scenes[0].customEnv === 'object') customEnv = scenes[0].customEnv;
  }

  const rankedProps = [...propCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([id]) => id);

  const hasMultiPerson = scenes.some((s) => Array.isArray(s && s.actors) && s.actors.length >= 2)
    || /\b(dad|father|mom|mother|friend|boss|billionaire|bodyguard|coworker|colleague|baba|anne|kanka|patron|oğul)\b/i.test(combinedText || '');

  return {
    hostAccount,
    heroChar,
    heroIsHost,
    secondaryChar: hasMultiPerson ? secondaryChar : null,
    worldId,
    skyMood,
    customEnv,
    phoneSpec,
    rankedProps
  };
}

function buildRoleCharacter(roleHint) {
  const hint = String(roleHint || '').toLowerCase();
  if (/dad|father|baba|elder|dede|grandfather/.test(hint)) {
    return Object.assign({}, BILLIONAIRE_DAD_CHAR);
  }
  if (/mom|mother|anne|woman|lady|teyze/.test(hint)) {
    return {
      ageRole: 'adult',
      skinColor: '#F3CFB6',
      hairStyle: 'bun',
      hairColor: '#5C3A21',
      headwear: 'none',
      glasses: 'none',
      outfit: 'sweater',
      topColor: '#BE185D',
      innerColor: '#FDF2F8',
      bottomColor: '#1E293B',
      shoeColor: '#F8FAFC'
    };
  }
  if (/coworker|colleague|boss|banker|suit|bodyguard|patron|bankacı|koruma/.test(hint)) {
    return {
      ageRole: 'adult',
      skinColor: '#E5B89B',
      hairStyle: 'short',
      hairColor: '#0F172A',
      glasses: /coworker|colleague/.test(hint) ? 'square' : 'sunglasses',
      outfit: 'suit',
      topColor: '#1E293B',
      innerColor: '#F8FAFC',
      bottomColor: '#0F172A',
      shoeColor: '#111827'
    };
  }
  return {
    ageRole: 'adult',
    skinColor: '#F1C6A8',
    hairStyle: 'curly',
    hairColor: '#3B2314',
    outfit: 'jacket',
    topColor: '#EA580C',
    innerColor: '#FFF7ED',
    bottomColor: '#1E293B',
    shoeColor: '#F8FAFC'
  };
}

function buildFallbackPhoneSpec(topic, lang) {
  const isTr = lang === 'tr';
  const t = String(topic || '');
  if (/5\s*(million|milyon)|\$5/i.test(t)) {
    return {
      theme: 'bank_deposit',
      badge: isTr ? 'BANKA UYARISI' : 'BANK ALERT',
      title: '+$5,000,000.00',
      subtitle: isTr ? 'Yeni bakiye onaylandı' : 'Instant deposit cleared',
      timeLabel: '07:00'
    };
  }
  if (world3dDirector && typeof world3dDirector.derivePhoneScreenSpec === 'function') {
    try {
      const derived = world3dDirector.derivePhoneScreenSpec(topic, '', lang);
      if (derived && derived.title) return derived;
    } catch {}
  }
  return {
    theme: 'message',
    badge: isTr ? 'YENİ MESAJ' : 'NEW ALERT',
    title: isTr ? 'HEMEN BAK!' : 'CHECK NOW!',
    subtitle: t.slice(0, 32),
    timeLabel: '09:41'
  };
}

function buildDynamicHeadlineFromTopic(topic, lang, scenes = []) {
  const isTr = lang === 'tr';
  const stops = isTr ? TR_STOP_WORDS : EN_STOP_WORDS;
  const crisisRe = /(durdu|düştü|kırıldı|çıktı|sakladı|kazandı|kaçtı|patladı|şok|sır|yasak|öldü|doğurdu|panik|tehlike|kaza|arız|rötar|stopped|fell|broke|secret|won|exploded|shock|panic|died|banned|crash|trapped)/i;
  const cleanTokens = (raw) => String(raw || '')
    .replace(/[#@]\S+/g, ' ')
    .replace(/\b(did you know|what if you|think about|behold the|you step out|you stand at|one quiet evening)\b/gi, ' ')
    .replace(/[?!.,:;"'()[\]{}—–\-_/]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter((w) => w.length >= 2)
    .filter((w) => !stops.has(isTr ? w.toLocaleLowerCase('tr-TR') : w.toLowerCase()));

  // Score words across ALL scenes (boosting climax scenes, numbers, and crisis/twist verbs!)
  const arr = Array.isArray(scenes) ? scenes : [];
  if (arr.length >= 2) {
    let bestLine = '';
    let bestScore = -1;
    for (let i = 1; i < Math.max(2, arr.length - 1); i++) {
      const sTxt = String((arr[i] && (arr[i].narration || arr[i].narration_excerpt || arr[i].text)) || '');
      const toks = cleanTokens(sTxt);
      if (!toks.length) continue;
      let sc = 0;
      if (/\d/.test(sTxt)) sc += 3;
      if (crisisRe.test(sTxt)) sc += 5;
      if (/[?!]/.test(sTxt)) sc += 2;
      if (sc > bestScore) {
        bestScore = sc;
        // Prefer the crisis/number tokens inside that climax sentence
        const hitIdx = toks.findIndex((t) => crisisRe.test(t) || /^\d+$/.test(t));
        const sliceStart = hitIdx > 0 ? Math.max(0, hitIdx - 1) : 0;
        bestLine = fitWholeWordsHeadline(toks.slice(sliceStart, sliceStart + 3), lang, 24, '?!');
      }
    }
    if (bestScore >= 5 && bestLine) return bestLine;
  }

  const tokens = cleanTokens(topic).filter((w) => w.length >= 3);
  return fitWholeWordsHeadline(tokens.slice(0, 3), lang, 24, '?!');
}

function buildLocalCoverConcept(opts) {
  const options = opts || {};
  const scenes = Array.isArray(options.scenes) ? options.scenes : [];
  const topic = String(options.topic || '').trim();
  const combined = `${topic} ${scenes.map((s) => (s && (s.narration || s.narration_excerpt || s.text)) || '').join(' ')}`.trim();
  const lang = artDirector.detectLanguage(combined, options.lang);
  const isTr = lang === 'tr';
  const low = isTr ? combined.toLocaleLowerCase('tr-TR') : combined.toLowerCase();

  const planVis = extractVisualsFromWorld3DPlan(options.world3dPlan, combined);
  const guessedProp = (world3dDirector && typeof world3dDirector.guessProp3DFromText === 'function')
    ? world3dDirector.guessProp3DFromText(combined)
    : 'lightbulb_glow';
  const guessedWorld = (world3dDirector && typeof world3dDirector.guessWorld3DFromText === 'function')
    ? world3dDirector.guessWorld3DFromText(combined, options.nicheId || options.channel || '')
    : 'modern_studio_3d';

  let headline = '';
  let kicker = isTr ? 'ŞAŞIRTICI' : 'WAIT WHAT?!';
  let featuredProp = (planVis && planVis.rankedProps[0]) || (VALID_COVER_PROP_IDS.has(guessedProp) ? guessedProp : 'lightbulb_glow');
  let secondaryProp = (planVis && planVis.rankedProps[1]) || 'lightbulb_glow';
  if (!VALID_COVER_PROP_IDS.has(secondaryProp) || GENERIC_BG_PROP_IDS.has(secondaryProp)) secondaryProp = '';
  let worldId = (planVis && planVis.worldId) || guessedWorld || 'modern_studio_3d';
  let skyMood = (planVis && planVis.skyMood) || 'golden_sunset';
  let heroEmotion = 'shocked';
  let heroPose = 'shock';
  let preferredMimic = options.preferredMimic || '';
  let preferredLayout = options.preferredLayout || '';
  let heroSpecies = (planVis && planVis.heroChar && planVis.heroChar.species) || 'human';
  let secondaryChar = (planVis && planVis.secondaryChar) || null;
  let secondaryEmotion = 'confident';
  let secondaryPose = 'explain';
  let phoneSpec = (planVis && planVis.phoneSpec) || null;

  const isBillionaire = /(milyarder|billionaire|servet|fortune|ten[- ]figure|ultra[- ]?rich|zengin\s+olduğu|secretly\s+rich)/i.test(low);
  const isDad = /(?:^|[^a-zçğıöşü])(baba|babası|baban|babanın|dad|father)(?:$|[^a-zçğıöşü])/i.test(low);

  // 0) Airplane / engine crisis (e.g., Temel & Dursun 3 engines stopped!)
  if (/(uçak|ucak|kabin|pilot|airplane|flight)/i.test(low) && /(motor\w*.*dur|engine\w*.*stop|arız|rötar|havada asılı|panik)/i.test(low)) {
    headline = isTr ? '3 MOTOR DURDU?!' : '3 ENGINES STOPPED?!';
    kicker = isTr ? 'UÇAKTA PANİK!' : 'CABIN PANIC!';
    featuredProp = 'private_jet_3d';
    secondaryProp = 'red_alarm_siren_3d';
    worldId = 'airplane_cabin_3d';
    skyMood = 'dramatic_storm';
    heroPose = 'shock';
    preferredMimic = preferredMimic || 'panicked_sweat';
  }
  // 0b) Cauldron / Nasreddin Hoca
  else if (/kazan/i.test(low) && /(doğur|tencere|öldü|gave birth|died)/i.test(low)) {
    headline = isTr ? 'KAZAN DOĞURDU?!' : 'POT GAVE BIRTH?!';
    kicker = isTr ? 'HOCA ŞAŞIRTTI!' : 'GENIUS TRICK!';
    featuredProp = 'gift_box_3d';
    secondaryProp = 'lightbulb_glow';
    preferredMimic = preferredMimic || 'jaw_drop_shock';
  }
  // 0c) Lake yogurt myth / Hodja
  else if (/göl/i.test(low) && /(maya|yoğurt|yogurt)/i.test(low)) {
    headline = isTr ? 'GÖLE MAYA TUTAR MI?!' : 'YOGURT IN A LAKE?!';
    kicker = isTr ? 'YA TUTARSA?!' : 'WHAT IF IT WORKS?!';
    featuredProp = 'lightbulb_glow';
    secondaryProp = 'magnifying_glass_3d';
    preferredMimic = preferredMimic || 'sly_secret';
  }
  // 1) Billionaire dad / hidden family wealth
  else if (isBillionaire && isDad) {
    headline = isTr ? '20 YIL SAKLADI?!' : 'HID IT 20 YEARS?!';
    kicker = isTr ? 'GİZLİ MİLYARDER' : 'SECRET BILLIONAIRE';
    featuredProp = 'black_briefcase_3d';
    secondaryProp = 'cash_stack_3d';
    worldId = 'dining_room_3d';
    skyMood = 'golden_sunset';
    heroPose = 'gasp_cover_mouth';
    preferredMimic = preferredMimic || 'jaw_drop_shock';
    secondaryChar = secondaryChar || Object.assign({}, BILLIONAIRE_DAD_CHAR);
  }
  // 2) Sudden $5M / bank windfall alert
  else if (/5\s*(milyon|million)|\$5[,0-9]*|banka\s+hesab|bank\s+account|yatakta\s+telefon/i.test(low)) {
    headline = isTr ? 'HESAPTA 5 MİLYON $?!' : '$5 MILLION AT 7 AM?!';
    kicker = isTr ? 'BANKA ŞOKU' : '7:00 AM ALERT';
    featuredProp = 'smartphone_alert';
    secondaryProp = 'cash_stack_3d';
    worldId = 'bedroom_night_3d';
    skyMood = 'dawn_sunrise';
    heroPose = 'shock';
    preferredMimic = preferredMimic || 'panicked_sweat';
    phoneSpec = phoneSpec || buildFallbackPhoneSpec(topic, lang);
  }
  // 3) Chameleon / camouflage myth
  else if (/chameleon|bukalemun|camouflage|kamuflaj/i.test(low)) {
    headline = isTr ? 'BUKALEMUN YALANI?!' : 'CHAMELEON LIE?!';
    kicker = isTr ? 'BÜYÜK EFSANE' : 'MYTH BUSTED';
    featuredProp = 'magnifying_glass_3d';
    secondaryProp = 'lightbulb_glow';
    worldId = 'forest_meadow_3d';
    skyMood = 'clear_daylight';
    preferredMimic = preferredMimic || 'mind_blown';
  }
  // 4) Octopus / tentacles / marine biology
  else if (/octopus|ahtapot|tentacle|dokunaç/i.test(low)) {
    headline = isTr ? 'AHTAPOTUN 9 BEYNİ?!' : '9 BRAINS INSIDE?!';
    kicker = isTr ? 'DOĞA SIRRI' : 'OCEAN FACT';
    featuredProp = 'glowing_brain';
    secondaryProp = 'whale_3d';
    worldId = 'ocean_abyss_3d';
    skyMood = 'clear_daylight';
    preferredMimic = preferredMimic || 'mind_blown';
  }
  // 5) Keyboard tiny bumps (F & J keys)
  else if (/keyboard|klavye|tiny\s+bumps|fingers.*snap|tuş.*çıkıntı/i.test(low)) {
    headline = isTr ? 'KLAVYEDEKİ GİZLİ İZ!' : 'SECRET KEY BUMPS!';
    kicker = isTr ? 'GERÇEK AMAÇ' : 'HIDDEN REASON';
    featuredProp = 'magnifying_glass_3d';
    secondaryProp = 'lightbulb_glow';
    worldId = 'historic_workshop_3d';
    preferredMimic = preferredMimic || 'sly_secret';
  }
  // 6) Notebook vertical red margin line
  else if (/red\s+line|notebook|margin|defter|kırmızı\s+çizgi/i.test(low)) {
    headline = isTr ? 'KIRMIZI ÇİZGİ SIRRI!' : 'WHY THAT RED LINE?!';
    kicker = isTr ? 'ASLINDA NEDEN?' : 'REAL ORIGIN';
    featuredProp = 'patent_scroll_3d';
    secondaryProp = 'magnifying_glass_3d';
    worldId = 'historic_workshop_3d';
    preferredMimic = preferredMimic || 'suspicious_rock';
  }
  // 7) Coworker / office / boss / meeting / persuasion
  else if (/coworker|colleague|office|boss|meeting|iş arkadaşı|ofis|patron|toplantı/i.test(low)) {
    headline = isTr ? 'OFİS ZİHİN TUZAĞI!' : 'OFFICE MIND TRAP!';
    kicker = isTr ? 'PSİKOLOJİ' : 'MIND HACK';
    featuredProp = 'speech_bubble_3d';
    secondaryProp = 'coffee_cup_steam';
    worldId = 'office_boardroom_3d';
    secondaryChar = secondaryChar || buildRoleCharacter('coworker');
    preferredMimic = preferredMimic || 'suspicious_rock';
  }
  // 8) Grocery store / shelf / price / jar
  else if (/grocery|supermarket|shelf|identical\s+jar|price|coupon|market|raf|etiket|indirim/i.test(low)) {
    headline = isTr ? 'MARKET TUZAĞI?!' : 'STORE PRICE TRAP!';
    kicker = isTr ? 'DİKKAT ET' : 'BRAIN TRICK';
    featuredProp = 'grocery_shelf_coupons_3d';
    secondaryProp = 'cash_stack_3d';
    worldId = 'cafe_interior_3d';
    preferredMimic = preferredMimic || 'sly_secret';
  }
  // 9) Born as an alien / UFO
  else if (/(?:^|[^a-zçğıöşü])(uzaylı|alien|ufo|ekstraterrestrial)(?:$|[^a-zçğıöşü])/i.test(low)) {
    headline = isTr ? 'UZAYLI DOĞSAYDIN?!' : 'BORN AS AN ALIEN?!';
    kicker = isTr ? 'YA ÖYLE OLSAYDI?' : 'WHAT IF?';
    featuredProp = 'ufo_saucer_3d';
    secondaryProp = 'earth_globe_3d';
    worldId = 'space_cosmos_3d';
    skyMood = 'starlight_cosmos';
    heroSpecies = 'alien';
    preferredMimic = preferredMimic || 'crazy_excited';
  }
  // 10) Football / soccer prodigy
  else if (/(?:^|[^a-zçğıöşü])(futbol|futbolcu|football|soccer|stadyum|stadium|take the ball)(?:$|[^a-zçğıöşü])/i.test(low)) {
    headline = isTr ? 'DOĞUŞTAN YILDIZ?!' : 'BORN A PRODIGY?!';
    kicker = isTr ? 'SAHA ŞOKU' : 'PRODIGY MODE';
    featuredProp = 'football_ball_3d';
    secondaryProp = 'trophy_gold_3d';
    worldId = 'football_stadium_3d';
    skyMood = 'clear_daylight';
    heroPose = 'cheer';
    preferredMimic = preferredMimic || 'crazy_excited';
  }
  // 11) Viking / horned helmet myth
  else if (/(?:^|[^a-zçğıöşü])(viking|vikings|boynuz|horned|miğfer)(?:$|[^a-zçğıöşü])/i.test(low)) {
    headline = isTr ? 'VİKİNG YALANI?!' : 'VIKING HORNS FAKE?!';
    kicker = isTr ? 'BÜYÜK EFSANE' : 'MYTH BUSTED';
    featuredProp = 'viking_helmet_3d';
    secondaryProp = 'shield_metallic';
    worldId = 'ancient_arena_3d';
    skyMood = 'dramatic_storm';
    preferredMimic = preferredMimic || 'jaw_drop_shock';
  }
  // 12) Great Wall of China
  else if (/çin\s*seddi|great\s*wall/i.test(low)) {
    headline = isTr ? 'UZAYDAN GÖRÜNMÜYOR!' : 'INVISIBLE IN SPACE!';
    kicker = isTr ? 'GERÇEK NE?' : 'MYTH BUSTED';
    featuredProp = 'great_wall_section_3d';
    secondaryProp = 'earth_globe_3d';
    worldId = 'space_cosmos_3d';
    skyMood = 'starlight_cosmos';
    preferredMimic = preferredMimic || 'mind_blown';
  }
  // 13) Lightning strikes twice
  else if (/(?:^|[^a-zçğıöşü])(yıldırım|şimşek|lightning|thunder)(?:$|[^a-zçğıöşü])/i.test(low)) {
    headline = isTr ? 'AYNI YERE 2 KEZ?!' : 'STRIKES TWICE?!';
    kicker = isTr ? 'BİLİM GERÇEĞİ' : 'REAL PHYSICS';
    featuredProp = 'lightning_rod_tower';
    secondaryProp = 'red_alarm_siren_3d';
    worldId = 'stormy_skyline_3d';
    skyMood = 'dramatic_storm';
    preferredMimic = preferredMimic || 'panicked_sweat';
  }
  // 14) Superhero / Spider-Man / superpowers
  else if (/örümcek\s*adam|spider[- ]?man|süper\s*kahraman|superhero|superpower/i.test(low)) {
    headline = isTr ? 'SÜPER GÜÇLE UYANSAN!' : 'WOKE UP SUPER?!';
    kicker = isTr ? 'YA ÖYLE OLSAYDI?' : 'WHAT IF?';
    featuredProp = 'superhero_mask_3d';
    secondaryProp = 'lightning_rod_tower';
    worldId = 'stormy_skyline_3d';
    skyMood = 'golden_sunset';
    preferredMimic = preferredMimic || 'crazy_excited';
  }
  // 15) Goldfish memory / whale facts
  else if (/(?:^|[^a-zçğıöşü])(japon balığı|goldfish|balina|whale)(?:$|[^a-zçğıöşü])/i.test(low)) {
    const isWhale = /balina|whale/i.test(low);
    headline = isWhale
      ? (isTr ? 'DEV BALİNA SIRRI!' : 'GIANT WHALE FACT!')
      : (isTr ? '3 SANİYE YALANI!' : '3-SECOND MYTH?!');
    kicker = isTr ? 'BİLİM TESTİ' : 'REAL SCIENCE';
    featuredProp = isWhale ? 'whale_3d' : 'goldfish_bowl_3d';
    secondaryProp = 'magnifying_glass_3d';
    worldId = 'ocean_abyss_3d';
    skyMood = 'clear_daylight';
    preferredMimic = preferredMimic || 'jaw_drop_shock';
  }
  // 16) Mind / brain / no-lie / can't-say-no / psychology
  else if (/(?:^|[^a-zçğıöşü])(yalan|lie|hayır|say no|zihin|düşünce|beyin|brain|mind|psikoloji|psychology|algı|illusion|ikna|persuasion)(?:$|[^a-zçğıöşü])/i.test(low)) {
    if (/yalan|lie/i.test(low)) {
      headline = isTr ? 'YALAN SÖYLEYEMESEN!' : "CAN'T TELL A LIE?!";
      kicker = isTr ? '24 SAAT TESTİ' : 'WHAT IF?';
      featuredProp = 'speech_bubble_3d';
      secondaryProp = 'red_alarm_siren_3d';
    } else if (/hayır|say no/i.test(low)) {
      headline = isTr ? 'HİÇ HAYIR DİYEMESEN!' : "CAN'T SAY NO?!";
      kicker = isTr ? 'YA ÖYLE OLSAYDI?' : 'WHAT IF?';
      featuredProp = 'broken_chain_3d';
      secondaryProp = 'speech_bubble_3d';
    } else {
      headline = isTr ? 'BEYNİN SENİ KANDIRDI!' : 'YOUR BRAIN LIED?!';
      kicker = isTr ? 'ZİHİN OYUNU' : 'MIND TRICK';
      featuredProp = 'glowing_brain';
      secondaryProp = 'magnifying_glass_3d';
    }
    preferredMimic = preferredMimic || 'mind_blown';
  }
  // 17) Cold water dive reflex
  else if (/(?:^|[^a-zçğıöşü])(cold|ice|icy|splash|dive reflex|soğuk|buz)(?:$|[^a-zçğıöşü])/i.test(low)) {
    headline = isTr ? 'SOĞUK SU HİLESİ?!' : 'COLD WATER HACK?!';
    kicker = isTr ? 'VÜCUT SIRRI' : 'BODY HACK';
    featuredProp = 'heart_pulsing_3d';
    secondaryProp = 'clock_floating';
    preferredMimic = preferredMimic || 'jaw_drop_shock';
  }
  // 18) Honey — strict word boundaries
  else if (/\b(honey|bee|bees|beehive|honeycomb)\b|(?:^|[^a-zçğıöşü])(bal|balı|arı|arılar|petek)(?:$|[^a-zçğıöşü])/i.test(low)) {
    headline = isTr ? '3000 YILLIK BAL?!' : '3,000-YEAR HONEY?!';
    kicker = isTr ? 'GERÇEK BİLGİ' : 'REAL FACT';
    featuredProp = 'hourglass_3d';
    secondaryProp = 'gold_coin_stack_3d';
    preferredMimic = preferredMimic || 'suspicious_rock';
  }
  // 19) Sleep / dream
  else if (/(?:^|[^a-zçğıöşü])(sleep|dream|uyku|rüya)(?:$|[^a-zçğıöşü])/i.test(low)) {
    headline = isTr ? 'UYKUDA NE OLUYOR?!' : 'BRAIN NIGHT SHIFT?!';
    kicker = isTr ? 'GECE SIRRI' : 'SLEEP FACT';
    featuredProp = 'sleep_zzz_3d';
    secondaryProp = 'glowing_brain';
    worldId = 'bedroom_night_3d';
    skyMood = 'midnight_stars';
    preferredMimic = preferredMimic || 'sly_secret';
  }
  // 20) Heart / pulse / music
  else if (/(?:^|[^a-zçğıöşü])(heart|pulse|nabız|kalp|kalbi|kalbin|kalbini)(?:$|[^a-zçğıöşü])/i.test(low)) {
    headline = isTr ? 'KALBİNİ YÖNETİYOR?!' : 'HACKS YOUR HEART?!';
    kicker = isTr ? 'İNANILMAZ' : 'NO WAY?!';
    featuredProp = 'heart_pulsing_3d';
    secondaryProp = 'battery_charging_3d';
    preferredMimic = preferredMimic || 'crazy_excited';
  }
  // 21) Coffee / caffeine / espresso
  else if (/coffee|caffeine|espresso|kahve|kafein/i.test(low)) {
    headline = isTr ? 'KAHVE GERÇEĞİ?!' : 'COFFEE TRICK?!';
    kicker = isTr ? 'BİLİM' : 'BRAIN FACT';
    featuredProp = 'coffee_cup_steam';
    secondaryProp = 'battery_charging_3d';
    worldId = 'cafe_interior_3d';
    preferredMimic = preferredMimic || 'crazy_excited';
  }
  // 22) Universal whole-word scenario fallback
  else {
    headline = buildDynamicHeadlineFromTopic(topic, lang, scenes);
    kicker = isTr ? 'BUNU BİLİYOR MUYDUN?' : 'WAIT WHAT?!';
    if (isBillionaire || /milyon|million|para|money|rich|zengin|gold|altın/i.test(low)) {
      featuredProp = 'cash_stack_3d';
      secondaryProp = 'diamond_gem_3d';
    } else if (/araba|car|ferrari|lamborghini|sport|lüks|luxury/i.test(low)) {
      featuredProp = 'luxury_sports_car_3d';
      secondaryProp = 'key_gold_3d';
    } else if (/uçak|plane|jet|pilot/i.test(low)) {
      featuredProp = 'private_jet_3d';
      secondaryProp = 'compass_3d';
    } else if (/gemi|ship|deniz|ocean|titanik|titanic/i.test(low)) {
      featuredProp = 'ship_sailing_3d';
      secondaryProp = 'compass_3d';
    } else if (/kalp|kan|blood|hücre|dna|gen/i.test(low)) {
      featuredProp = 'dna_helix_3d';
      secondaryProp = 'microscope_3d';
    } else if (/zaman|saat|time|clock|yıl|century/i.test(low)) {
      featuredProp = 'hourglass_3d';
      secondaryProp = 'vintage_pocket_watch_3d';
    } else if (/volkan|volcano|lav|lava/i.test(low)) {
      featuredProp = 'volcano_3d';
      secondaryProp = 'red_alarm_siren_3d';
    } else if (/hastane|hospital|doktor|doctor/i.test(low)) {
      featuredProp = 'hospital_monitor_3d';
      secondaryProp = 'heart_pulsing_3d';
      worldId = 'hospital_room_3d';
    }
    if (!VALID_COVER_PROP_IDS.has(featuredProp)) featuredProp = 'lightbulb_glow';
  }

  if (!featuredProp || !VALID_COVER_PROP_IDS.has(featuredProp)) {
    featuredProp = (planVis && planVis.rankedProps[0]) || 'lightbulb_glow';
  }
  if (featuredProp === 'smartphone_alert' && !phoneSpec) {
    phoneSpec = buildFallbackPhoneSpec(topic, lang);
  }
  if (!VALID_COVER_PROP_IDS.has(secondaryProp) || secondaryProp === featuredProp) {
    secondaryProp = '';
  }

  const styled = pickDistinctCoverStyle({
    topic,
    channel: options.channel,
    hostAccount: (planVis && planVis.hostAccount) || options.hostAccount || options.channel,
    seed: options.seed,
    preferredLayout,
    preferredPalette: options.preferredPalette,
    preferredMimic,
    historyFile: options.historyFile,
    ignoreHistory: options.ignoreHistory,
    recordHistory: options.recordHistory
  });

  const isJokesNiche = /^(jokes|fikra|fıkra|comedy)$/i.test(String(options.nicheId || options.channel || '').trim());
  const heroIsHost = isJokesNiche ? false : (planVis ? planVis.heroIsHost !== false : true);
  if (isJokesNiche && (kicker === 'WAIT WHAT?!' || kicker === 'BUNU BİLİYOR MUYDUN?' || kicker === 'ŞAŞIRTICI')) {
    kicker = isTr ? 'SONUNA BAK 😂' : 'WAIT FOR IT 😂';
  }
  // Note: If duo_drama_closeup is chosen without a secondary char, it gracefully renders hero + giant prop closeup.
  return {
    lang,
    layout_id: styled.layout_id,
    palette_id: styled.palette_id,
    cover_mimic: styled.cover_mimic,
    headline,
    kicker,
    highlight_word_index: -1,
    world_id: worldId,
    sky_mood: skyMood,
    custom_env: (planVis && planVis.customEnv) || null,
    host_account: String((planVis && planVis.hostAccount) || options.hostAccount || options.channel || (isJokesNiche ? 'FIKRA' : 'EPOCH')).trim().toUpperCase(),
    hero_is_host: heroIsHost,
    hero_character: (planVis && planVis.heroChar) || null,
    hero_species: heroSpecies,
    hero_emotion: heroEmotion,
    hero_pose: mapToRealPose(heroPose),
    secondary_character: secondaryChar,
    secondary_emotion: secondaryEmotion,
    secondary_pose: mapToRealPose(secondaryPose),
    featured_prop: featuredProp,
    secondary_prop: secondaryProp,
    phone_spec: phoneSpec,
    topic,
    source: 'local_cover_director_3d'
  };
}

function collectFreeGeminiKeys(options = {}) {
  const seen = new Set();
  const out = [];
  const push = (k) => {
    const clean = String(k || '').trim();
    if (/^AIza[0-9A-Za-z_-]{20,120}$/.test(clean) && !seen.has(clean)) {
      seen.add(clean);
      out.push(clean);
    }
  };
  push(options.apiKey);
  push(options.geminiApiKey);
  if (docKeys && typeof docKeys.resolveDirectorGeminiKeys === 'function') {
    try {
      const list = docKeys.resolveDirectorGeminiKeys();
      if (Array.isArray(list)) list.forEach(push);
    } catch {}
  }
  String(process.env.GEMINI_API_KEYS || '').split(/[\s,;]+/).forEach(push);
  push(process.env.GEMINI_API_KEY);
  return out;
}

async function callFreeGeminiCoverJson(apiKey, prompt, schema) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.9,
        maxOutputTokens: 320,
        responseMimeType: 'application/json',
        responseSchema: schema
      }
    }),
    signal: AbortSignal.timeout(10000)
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  const text = data && data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts
    ? data.candidates[0].content.parts.map((p) => p.text || '').join('').trim()
    : '';
  return text ? JSON.parse(text) : null;
}

async function generateCoverConcept(opts) {
  const options = opts || {};
  const fallback = buildLocalCoverConcept(options);
  const injectedAsk = typeof options.askJson === 'function' ? options.askJson : null;
  const candidateKeys = injectedAsk
    ? [String(options.apiKey || options.geminiApiKey || 'injected').trim()]
    : (options.allowAutoGemini !== false ? collectFreeGeminiKeys(options) : []);
  if (!candidateKeys.length) return fallback;

  const isTr = fallback.lang === 'tr';
  const prompt = [
    'Sen dünyanın en iyi YouTube Shorts / Instagram Reels / TikTok 3D kapak (thumbnail) sanat yönetmenisin.',
    `Dil: ${isTr ? 'TÜRKÇE (%100 Türkçe yaz, merak uyandıran vurucu cümle)' : 'ENGLISH (100% English only, ultra-clickable short hook)'}`,
    `Konu: ${options.topic || ''}`,
    'GÖREV:',
    '- Telefon ekranında küçük önizlemede bile anında tıklatacak, HER VİDEODA BİRBİRİNDEN FARKLI, vurucu ve merak uyandıran bir kapak fikri üret.',
    '- headline: ASLA kelime ortadan kesilmesin! 2-4 kısa, tam, büyük harfli vurucu kelime (max 24 karakter). Örn: "20 YIL SAKLADI?!", "9 BRAINS INSIDE?!", "CHAMELEON LIE?!", "HESAPTA 5 MİLYON $?!".',
    '- kicker: 1-2 kelimelik kısa etiket (max 16 karakter).',
    '- highlight_word_index: En güçlü kelimenin 0-bazlı sırası.',
    `- cover_mimic: Karakterin dev yüz ifadesi; sadece şunlardan biri: ${COVER_MIMIC_IDS.join(', ')}`,
    '- hero_emotion: shocked, amazed, curious, confident, excited, worried.',
    `- hero_pose: ${[...VALID_POSES].join(', ')}`,
    `- featured_prop & secondary_prop sadece şu 3D ID listesinden: ${[...VALID_COVER_PROP_IDS].join(', ')}`,
    '- wants_secondary_character: Hikâyede 2. önemli bir kişi varsa true ve secondary_role_hint (dad/mom/coworker/boss/friend).',
    `- layout_preference: ${COVER_LAYOUT_IDS.join(', ')}`,
    'Sadece geçerli JSON döndür.'
  ].join('\n');

  const askFn = injectedAsk || callFreeGeminiCoverJson;
  for (const key of candidateKeys.slice(0, 2)) {
    try {
      const raw = await askFn(key, prompt, COVER_CONCEPT_SCHEMA);
      if (!raw || typeof raw !== 'object') continue;

      const rawHeadline = String(raw.headline || '').replace(/\s+/g, ' ').trim();
      const rawKicker = String(raw.kicker || '').replace(/\s+/g, ' ').trim().slice(0, 18);
      const badLang = !isTr && (hasTurkishChars(rawHeadline) || hasTurkishChars(rawKicker));
      const cleanHeadline = (!badLang && rawHeadline.length >= 4)
        ? fitWholeWordsHeadline(rawHeadline.split(/\s+/), fallback.lang, 26, rawHeadline.endsWith('!') ? '!' : '?!')
        : fallback.headline;

      const feat = String(raw.featured_prop || '').trim();
      const sec = String(raw.secondary_prop || '').trim();
      const emo = String(raw.hero_emotion || '').trim().toLowerCase();
      const pose = mapToRealPose(raw.hero_pose);
      const mimic = String(raw.cover_mimic || '').trim();
      const prefLayout = String(raw.layout_preference || '').trim();

      let secChar = fallback.secondary_character;
      if (raw.wants_secondary_character === true && !secChar) {
        secChar = buildRoleCharacter(raw.secondary_role_hint || options.topic || '');
      }

      const hlIdx = Number(raw.highlight_word_index);
      const wordsCount = cleanHeadline.split(/\s+/).filter(Boolean).length;

      return Object.assign({}, fallback, {
        layout_id: (prefLayout && COVER_LAYOUT_IDS.includes(prefLayout) && options.preferredLayout == null)
          ? fallback.layout_id // Keep history-enforced cooldown layout unless explicitly requested
          : fallback.layout_id,
        cover_mimic: COVER_MIMIC_IDS.includes(mimic) ? mimic : fallback.cover_mimic,
        headline: cleanHeadline,
        kicker: (!badLang && rawKicker.length >= 3) ? upperCaseForLang(rawKicker, fallback.lang) : fallback.kicker,
        highlight_word_index: (Number.isInteger(hlIdx) && hlIdx >= 0 && hlIdx < wordsCount) ? hlIdx : fallback.highlight_word_index,
        hero_emotion: VALID_EMOTIONS.has(emo) ? emo : fallback.hero_emotion,
        hero_pose: pose,
        featured_prop: (feat && VALID_COVER_PROP_IDS.has(feat)) ? feat : fallback.featured_prop,
        secondary_prop: (sec && VALID_COVER_PROP_IDS.has(sec) && sec !== feat) ? sec : fallback.secondary_prop,
        secondary_character: secChar,
        source: 'gemini_cover_director_3d'
      });
    } catch {
      continue;
    }
  }
  return fallback;
}

function renderFallbackCoverFfmpeg(dest, theme, ffmpegPath) {
  return new Promise((resolve, reject) => {
    const bgHex = String((theme && theme.bg_color) || '#064E3B').replace('#', '0x');
    const accentHex = String((theme && theme.accent_color) || '#FACC15').replace('#', '0x');
    const filter = [
      `color=c=${bgHex}:s=1080x1920:d=0.1`,
      `drawbox=x=0:y=1180:w=1080:h=740:color=0x090D16@0.55:t=fill`,
      `drawbox=x=90:y=300:w=560:h=96:color=${accentHex}:t=fill`
    ].join(',');
    execFile(ffmpegPath || 'ffmpeg', ['-y', '-f', 'lavfi', '-i', filter, '-frames:v', '1', dest], { timeout: 20000 }, (err) => {
      if (err) return reject(err);
      resolve({ dest, engine: 'ffmpeg_cover_fallback' });
    });
  });
}

function probeVideoMeta(videoPath, ffprobePath = 'ffprobe') {
  return new Promise((resolve) => {
    execFile(
      ffprobePath,
      [
        '-v', 'error',
        '-show_entries', 'stream=codec_type,width,height,sample_rate',
        '-show_entries', 'format=duration',
        '-of', 'json',
        videoPath
      ],
      { timeout: 15000 },
      (err, stdout) => {
        if (err) {
          return resolve({ width: 1080, height: 1920, duration: 0, sampleRate: 44100, hasAudio: false });
        }
        try {
          const data = JSON.parse(String(stdout || '{}'));
          const streams = Array.isArray(data.streams) ? data.streams : [];
          const v = streams.find((s) => s && s.codec_type === 'video') || {};
          const a = streams.find((s) => s && s.codec_type === 'audio') || null;
          const dur = Number(data.format && data.format.duration) || 0;
          resolve({
            width: Number(v.width) || 1080,
            height: Number(v.height) || 1920,
            duration: dur,
            sampleRate: Number(a && a.sample_rate) || 44100,
            hasAudio: Boolean(a)
          });
        } catch {
          resolve({ width: 1080, height: 1920, duration: 0, sampleRate: 44100, hasAudio: false });
        }
      }
    );
  });
}

async function prependEmbeddedCoverToVideo(opts = {}) {
  const videoPath = String(opts.videoPath || '').trim();
  const coverImagePath = String(opts.coverImagePath || '').trim();
  const outputPath = String(opts.outputPath || '').trim();
  if (!videoPath || !fs.existsSync(videoPath)) throw new Error('Gömme için video dosyası bulunamadı.');
  if (!coverImagePath || !fs.existsSync(coverImagePath)) throw new Error('Gömme için kapak görseli bulunamadı.');
  if (!outputPath) throw new Error('Gömme çıktı yolu (outputPath) gerekli.');
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });

  const ffmpegPath = opts.ffmpegPath || 'ffmpeg';
  const ffprobePath = opts.ffprobePath || 'ffprobe';
  const meta = await probeVideoMeta(videoPath, ffprobePath);
  const w = meta.width || 1080;
  const h = meta.height || 1920;
  const sr = meta.sampleRate || 44100;
  const flashSec = Math.max(0.134, Math.min(0.25, Number(opts.durationSec) || COVER_FLASH_SEC));
  const flashStr = flashSec.toFixed(3);
  const needsTrim = meta.duration > 1.5 && meta.duration <= 60.05 && (meta.duration + flashSec) > 59.95;
  const trimDur = needsTrim ? Math.max(1.0, meta.duration - flashSec) : 0;

  let args;
  if (meta.hasAudio) {
    const mainV = trimDur > 0
      ? `[1:v]trim=0:${trimDur.toFixed(3)},setpts=PTS-STARTPTS,scale=${w}:${h}:force_original_aspect_ratio=decrease,pad=${w}:${h}:(ow-iw)/2:(oh-ih)/2,fps=30,format=yuv420p[v1]`
      : `[1:v]setpts=PTS-STARTPTS,scale=${w}:${h}:force_original_aspect_ratio=decrease,pad=${w}:${h}:(ow-iw)/2:(oh-ih)/2,fps=30,format=yuv420p[v1]`;
    const mainA = trimDur > 0
      ? `[1:a]atrim=0:${trimDur.toFixed(3)},asetpts=PTS-STARTPTS,aformat=sample_rates=${sr}:channel_layouts=stereo[a1]`
      : `[1:a]asetpts=PTS-STARTPTS,aformat=sample_rates=${sr}:channel_layouts=stereo[a1]`;
    const fc = [
      `[0:v]scale=${w}:${h}:force_original_aspect_ratio=decrease,pad=${w}:${h}:(ow-iw)/2:(oh-ih)/2,fps=30,format=yuv420p,setsar=1[v0]`,
      mainV,
      `[2:a]atrim=0:${flashStr},asetpts=PTS-STARTPTS,aformat=sample_rates=${sr}:channel_layouts=stereo[a0]`,
      mainA,
      `[v0][a0][v1][a1]concat=n=2:v=1:a=1[outv][outa]`
    ].join(';');
    args = [
      '-y',
      '-loop', '1', '-t', flashStr, '-i', coverImagePath,
      '-i', videoPath,
      '-f', 'lavfi', '-t', flashStr, '-i', `anullsrc=channel_layout=stereo:sample_rate=${sr}`,
      '-filter_complex', fc,
      '-map', '[outv]', '-map', '[outa]',
      '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p',
      '-r', '30', '-g', '30', '-keyint_min', '5', '-sc_threshold', '40',
      '-c:a', 'aac', '-b:a', '192k', '-ar', String(sr), '-ac', '2',
      '-movflags', '+faststart',
      outputPath
    ];
  } else {
    const mainV = trimDur > 0
      ? `[1:v]trim=0:${trimDur.toFixed(3)},setpts=PTS-STARTPTS,scale=${w}:${h}:force_original_aspect_ratio=decrease,pad=${w}:${h}:(ow-iw)/2:(oh-ih)/2,fps=30,format=yuv420p[v1]`
      : `[1:v]setpts=PTS-STARTPTS,scale=${w}:${h}:force_original_aspect_ratio=decrease,pad=${w}:${h}:(ow-iw)/2:(oh-ih)/2,fps=30,format=yuv420p[v1]`;
    const fc = [
      `[0:v]scale=${w}:${h}:force_original_aspect_ratio=decrease,pad=${w}:${h}:(ow-iw)/2:(oh-ih)/2,fps=30,format=yuv420p,setsar=1[v0]`,
      mainV,
      `[v0][v1]concat=n=2:v=1:a=0[outv]`
    ].join(';');
    args = [
      '-y',
      '-loop', '1', '-t', flashStr, '-i', coverImagePath,
      '-i', videoPath,
      '-filter_complex', fc,
      '-map', '[outv]',
      '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p',
      '-r', '30', '-g', '30', '-keyint_min', '5', '-sc_threshold', '40',
      '-an', '-movflags', '+faststart',
      outputPath
    ];
  }

  await new Promise((resolve, reject) => {
    execFile(ffmpegPath, args, { timeout: 180000, maxBuffer: 4 * 1024 * 1024 }, (err, _stdout, stderr) => {
      if (err) {
        const tail = String(stderr || err.message || '').slice(-400);
        return reject(new Error(`Kapak gömme başarısız: ${tail}`));
      }
      resolve();
    });
  });

  if (!fs.existsSync(outputPath) || fs.statSync(outputPath).size < 1024) {
    throw new Error('Kapak gömülmüş MP4 oluşturulamadı.');
  }
  return {
    outputPath,
    coverFlashSec: flashSec,
    platformCoverOffsetSec: PLATFORM_COVER_OFFSET_SEC,
    hasAudio: meta.hasAudio,
    trimmedForLimit: needsTrim
  };
}

function extractVideoCoverFrameBuffer(videoPath, opts = {}) {
  const clean = String(videoPath || '').trim();
  const offsetSec = Number.isFinite(opts.offsetSec) ? Math.max(0, opts.offsetSec) : PLATFORM_COVER_OFFSET_SEC;
  const ffmpegPath = opts.ffmpegPath || 'ffmpeg';
  return new Promise((resolve, reject) => {
    if (!clean || !fs.existsSync(clean)) {
      return reject(new Error('Kare çıkarılacak video dosyası bulunamadı.'));
    }
    execFile(
      ffmpegPath,
      [
        '-y',
        '-ss', offsetSec.toFixed(3),
        '-i', clean,
        '-frames:v', '1',
        '-q:v', '2',
        '-f', 'image2pipe',
        '-vcodec', 'mjpeg',
        'pipe:1'
      ],
      { encoding: 'buffer', maxBuffer: 15 * 1024 * 1024, timeout: 25000 },
      (err, stdout) => {
        if (err) return reject(err);
        const buf = Buffer.isBuffer(stdout) ? stdout : Buffer.from(stdout || '');
        if (buf.length < 256 || buf[0] !== 0xff || buf[1] !== 0xd8) {
          return reject(new Error(`0.1s karesinden geçerli JPEG alınamadı (boyut=${buf.length}).`));
        }
        resolve(buf);
      }
    );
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
  const theme = {
    is_dark: basePal.is_dark,
    bg_color: basePal.bg_primary,
    bg_secondary: basePal.bg_secondary,
    accent_color: basePal.accent_primary,
    secondary_color: basePal.accent_secondary,
    text_color: basePal.text_primary,
    highlight_bg: basePal.highlight_bg,
    highlight_text: basePal.highlight_text
  };

  const concept = await generateCoverConcept({
    topic: options.topic,
    scenes: options.scenes,
    channel: options.channel,
    nicheId: options.nicheId,
    hostAccount: options.hostAccount,
    lang: options.lang || art.lang,
    artDirection: art,
    world3dPlan: options.world3dPlan,
    seed: options.seed,
    preferredLayout: options.preferredLayout,
    preferredPalette: options.preferredPalette,
    preferredMimic: options.preferredMimic,
    historyFile: options.historyFile,
    ignoreHistory: options.ignoreHistory,
    recordHistory: options.recordHistory,
    apiKey: options.apiKey,
    askJson: options.askJson,
    allowAutoGemini: options.allowAutoGemini
  });

  const coverProps = Object.assign({}, concept);
  let engine = 'remotion_cover_3d';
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
  } catch (renderErr) {
    if (options.noFfmpegFallback) throw renderErr;
    await renderFallbackCoverFfmpeg(dest, theme, options.ffmpegPath || 'ffmpeg');
    engine = 'ffmpeg_cover_fallback';
  }

  const meta = {
    file: path.basename(dest),
    absPath: dest,
    engine,
    source: concept.source,
    lang: concept.lang,
    layout_id: concept.layout_id,
    palette_id: concept.palette_id,
    cover_mimic: concept.cover_mimic,
    headline: concept.headline,
    kicker: concept.kicker,
    featured_prop: concept.featured_prop,
    secondary_prop: concept.secondary_prop,
    world_id: concept.world_id,
    has_secondary_character: Boolean(concept.secondary_character),
    grid_safe_square: GRID_SAFE_SQUARE,
    embedded_in_video: true,
    cover_flash_sec: COVER_FLASH_SEC,
    platform_cover_offset_sec: PLATFORM_COVER_OFFSET_SEC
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
  if (/cosmos/i.test(full)) return 'cosmos';
  if (/origin/i.test(full)) return 'origin';
  if (/signal/i.test(full)) return 'signal';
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
  COVER_FLASH_SEC,
  PLATFORM_COVER_OFFSET_SEC,
  GRID_SAFE_SQUARE,
  COVER_LAYOUT_IDS,
  COVER_PALETTE_IDS,
  COVER_MIMIC_IDS,
  VALID_COVER_PROP_IDS,
  COVER_CONCEPT_SCHEMA,
  fitWholeWordsHeadline,
  pickDistinctCoverStyle,
  buildLocalCoverConcept,
  generateCoverConcept,
  prependEmbeddedCoverToVideo,
  extractVideoCoverFrameBuffer,
  deriveCoverPathForVideo,
  findExistingCoverForVideo,
  ensureVideoCover,
  generateProfileCover
};
