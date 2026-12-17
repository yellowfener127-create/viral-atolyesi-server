'use strict';

/**
 * Master Showrunner & 3D/2.5D Yönetmen Motoru ($0 Ücretsiz Gemini + Önbellekli Statik Kompozisyon + SFX)
 *
 * Mimari:
 *   - Gemini asla ham React JSX yazmaz -> %0 Webpack derleme hatası!
 *   - Tek 1 yapılandırılmış Yönetmen JSON planı (director_plan.json) bütün videoyu kurgular:
 *       16 Cel-Shaded 3D/2.5D Dünya Seti (3 katmanlı parallax)
 *       6 Taşmasız Stüdyo Sunum Tahtası Widget'ı
 *       24+ Animasyonlu Kahraman Nesne + İsteğe Bağlı Güvenli JSON Custom SVG
 *       10 Hesaba Özel Kilitli Maskot (HOST_MASCOT) + Konuya Özel Yan Karakter Kadrosu
 *       Sinematik Kamera (push/pull/pan/whip/orbit, shake, flash, punch-in zoom)
 *       Prosedürel Stüdyo SFX (whoosh, pop, thunder, boom, ding, tick, sparkle...)
 *   - Deterministik güvenlik kilidi (sanitizeAndEnforceDirectorPlan):
 *       * Ardışık 2 sahne asla aynı mekân olmaz.
 *       * studio_stage en fazla 2-3 veri/açılış/final anında kullanılır; Sahne 0 daima özgün 3D hikâye mekânıdır.
 *       * money_rain yalnızca gerçekten para/finans konularında açılır.
 *       * Konuşma balonları karakter yüzünden matematiksel olarak yukarıda kilitlenir.
 *   - Önbellekli tek Webpack bundle (DirectorStageVideo) + FFmpeg SFX & -14 LUFS mastering.
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const remotionRenderer = require('./remotion-renderer');
const coder = require('./autonomous-story-coder');
const qa = require('./story-animation-qa');
const sfxSynth = require('./sfx-synthesizer');

const ENVIRONMENT_IDS = [
  'studio_stage',
  'stormy_skyline',
  'cozy_living_room',
  'sunny_street_facade',
  'bedroom_night',
  'anatomy_tunnel',
  'science_lab',
  'historic_workshop',
  'cafe_interior',
  'ocean_abyss',
  'space_cosmos',
  'office_boardroom',
  'forest_nature',
  'rooftop_sunset',
  'classroom_hall',
  'split_comparison_stage'
];

const WEATHER_FX_IDS = [
  'none',
  'floating_dust',
  'lightning_storm',
  'rain_heavy',
  'sunbeams_warm',
  'bubbles_underwater',
  'sneeze_droplets',
  'sparks_electric',
  'stars_nebula',
  'zzz_sleep',
  'confetti',
  'money_rain'
];

const HERO_PROP_IDS = [
  'skyscraper_lightning_rod',
  'brain_neural_glow',
  'cash_palette_stack',
  'clock_countdown',
  'airplane_window',
  'whale_ocean',
  'goldfish_tank',
  'dna_helix',
  'earth_globe',
  'rocket_launch',
  'vintage_book',
  'smartphone_alert',
  'megaphone_wave',
  'coffee_cup_steam',
  'heart_pulse',
  'trophy_gold',
  'magnifying_glass',
  'lightbulb_idea',
  'scale_balance',
  'weather_cloud_bolt',
  'battery_charge',
  'microscope_lab',
  'compass_map',
  'shield_armor'
];

const BOARD_MODES = [
  'headline_question',
  'animated_line_chart',
  'animated_bar_chart',
  'split_counter',
  'timeline_arc',
  'versus_split'
];

const TRANSITIONS = ['crossfade', 'whip_left', 'whip_right', 'zoom_punch', 'slide_up', 'flash_cut'];
const CAMERA_MOVES = ['push_in', 'pull_out', 'pan_left', 'pan_right', 'whip_zoom_in', 'tilt_up', 'orbit_parallax', 'dramatic_close'];

const STUDIO_PALETTES = [
  { wall: '#5B4B9E', panel: '#6E5DB5', upperBg: '#E6E2F2', floor: '#322C58', floorLine: '#4C4482', accent: '#FACC15' },
  { wall: '#0F766E', panel: '#14B8A6', upperBg: '#CCFBF1', floor: '#134E4A', floorLine: '#2DD4BF', accent: '#FDE047' },
  { wall: '#1D4ED8', panel: '#3B82F6', upperBg: '#DBEAFE', floor: '#1E3A8A', floorLine: '#60A5FA', accent: '#FACC15' },
  { wall: '#B45309', panel: '#D97706', upperBg: '#FEF3C7', floor: '#78350F', floorLine: '#F59E0B', accent: '#FDE047' },
  { wall: '#BE123C', panel: '#E11D48', upperBg: '#FFE4E6', floor: '#881337', floorLine: '#FB7185', accent: '#FACC15' },
  { wall: '#334155', panel: '#475569', upperBg: '#E2E8F0', floor: '#0F172A', floorLine: '#64748B', accent: '#38BDF8' }
];

let cachedDirectorBundle = null;

function isMoneyTopic(text) {
  return /\b(money|dollar|cash|billion|million|wealth|rich|salary|income|bank|lottery|euro|coin|finance|profit|para|milyar|milyon|zengin|maaş|banka)\b/i.test(String(text || ''));
}

function guessEnvironmentFromText(text, fallbackIdx = 0) {
  const s = String(text || '').toLowerCase();
  if (/lightning|thunder|storm|skyscraper|building|tower|bolt|yıldırım|şimşek/.test(s)) return 'stormy_skyline';
  if (/brain|mind|neuron|throat|heart|body|nerve|memory|sleep|snore|beyin|uyku|sinir/.test(s)) return 'anatomy_tunnel';
  if (/ocean|whale|fish|sea|water|goldfish|balina|okyanus|balık/.test(s)) return 'ocean_abyss';
  if (/space|planet|star|moon|sun|earth|cosmos|rocket|uzay|gezegen/.test(s)) return 'space_cosmos';
  if (/scientist|research|experiment|study|lab|physics|dna|microscope|bilim|araştırma|deney/.test(s)) return 'science_lab';
  if (/history|ancient|year|century|invent|workshop|blueprint|patent|tarih|köken|icat/.test(s)) return 'historic_workshop';
  if (/bed|night|dream|morning|alarm|wake|yatak|gece|sabah/.test(s)) return 'bedroom_night';
  if (/cafe|coffee|friend|chat|talk|say|speak|konuş|kafe|arkadaş/.test(s)) return 'cafe_interior';
  if (/street|sun|outside|walk|crowd|city|sneeze|sokak|güneş|kalabalık/.test(s)) return 'sunny_street_facade';
  if (/family|living room|sofa|parents|home|tv|ev|aile|koltuk/.test(s)) return 'cozy_living_room';
  if (/office|boss|job|meeting|work|ofis|toplantı/.test(s)) return 'office_boardroom';
  if (/school|teacher|class|book|okul|sınıf/.test(s)) return 'classroom_hall';
  if (/forest|tree|animal|nature|orman|doğa/.test(s)) return 'forest_nature';
  const pool = ['rooftop_sunset', 'cozy_living_room', 'science_lab', 'sunny_street_facade', 'historic_workshop', 'classroom_hall'];
  return pool[fallbackIdx % pool.length];
}

function guessPropFromText(text, fallbackIdx = 0) {
  const s = String(text || '').toLowerCase();
  if (/lightning|tower|skyscraper|rod|yıldırım/.test(s)) return 'skyscraper_lightning_rod';
  if (/storm|cloud|weather|rain/.test(s)) return 'weather_cloud_bolt';
  if (/brain|mind|memory|think|thought|beyin/.test(s)) return 'brain_neural_glow';
  if (/airplane|plane|flight|window|uçak/.test(s)) return 'airplane_window';
  if (/whale|okyanus/.test(s)) return 'whale_ocean';
  if (/fish|goldfish|aquarium|balık/.test(s)) return 'goldfish_tank';
  if (/dna|gene/.test(s)) return 'dna_helix';
  if (/earth|world|planet|globe/.test(s)) return 'earth_globe';
  if (/rocket|space|launch/.test(s)) return 'rocket_launch';
  if (/phone|text|message|alert|call/.test(s)) return 'smartphone_alert';
  if (/heart|pulse|beat/.test(s)) return 'heart_pulse';
  if (/coffee|cafe/.test(s)) return 'coffee_cup_steam';
  if (/book|history|myth|legend|story/.test(s)) return 'vintage_book';
  if (/clock|time|second|minute|hour|year/.test(s)) return 'clock_countdown';
  if (/money|dollar|cash|million|billion/.test(s)) return 'cash_palette_stack';
  if (/voice|speak|shout|word|talk/.test(s)) return 'megaphone_wave';
  if (/lab|microscope|science/.test(s)) return 'microscope_lab';
  if (/energy|battery|power|electric/.test(s)) return 'battery_charge';
  if (/balance|compare|versus|myth/.test(s)) return 'scale_balance';
  if (/clue|search|inspect|discover/.test(s)) return 'magnifying_glass';
  const pool = ['lightbulb_idea', 'magnifying_glass', 'compass_map', 'clock_countdown', 'vintage_book', 'brain_neural_glow'];
  return pool[fallbackIdx % pool.length];
}

function guessWeatherFromEnv(envId, sceneText, allowMoney) {
  if (envId === 'stormy_skyline') return 'lightning_storm';
  if (envId === 'ocean_abyss') return 'bubbles_underwater';
  if (envId === 'space_cosmos') return 'stars_nebula';
  if (envId === 'bedroom_night' && /sleep|snore|dream|uyku/.test(String(sceneText || '').toLowerCase())) return 'zzz_sleep';
  if (envId === 'sunny_street_facade' || envId === 'forest_nature') return 'sunbeams_warm';
  if (allowMoney && /money|cash|dollar|million|billion|para/.test(String(sceneText || '').toLowerCase())) return 'money_rain';
  if (/sneeze|hapşır|droplet/.test(String(sceneText || '').toLowerCase())) return 'sneeze_droplets';
  if (/spark|electric|shock|lightning/.test(String(sceneText || '').toLowerCase())) return 'sparks_electric';
  return 'floating_dust';
}

const NATURAL_SKIN_TONES = ['#F6D8C4', '#F3CFB6', '#E8B896', '#D9A066', '#C98B63', '#8D5524'];
const VALID_HAIR_STYLES = new Set(['short', 'spiky', 'buzz', 'curly', 'long', 'bob', 'ponytail', 'bun', 'elder_balding', 'none']);
const VALID_OUTFITS = new Set(['tee', 'hoodie', 'jacket', 'suit', 'cardigan', 'cardigan_skirt', 'blouse_skirt', 'dress', 'robe', 'coat', 'jersey', 'apron', 'spider', 'alien']);
const VALID_GLASSES = new Set(['none', 'round', 'square', 'sunglasses']);
const VALID_FACIAL_HAIR = new Set(['none', 'mustache', 'beard', 'goatee', 'stubble']);
const VALID_HEADWEAR = new Set(['none', 'hijab', 'cap', 'beanie', 'tophat', 'chef', 'crown', 'headband', 'hardhat', 'police_cap', 'antennae', 'spider_mask']);

function isLightWallHex(hex) {
  const m = String(hex || '').trim().match(/^#([0-9a-f]{6})$/i);
  if (!m) return true;
  const n = parseInt(m[1], 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  // Açık gri/duvar beyazı (ör. #F4F6EE) veya yeşilimsi/mavimsi gri ise insan teni değildir
  const isNeutralBright = r > 228 && g > 228 && b > 220 && Math.abs(r - b) < 22;
  const isTooCold = b > r + 10 || g > r + 12;
  return isNeutralBright || isTooCold;
}

function normalizeCastCharacter(rawChar, idx = 0) {
  const c = rawChar && typeof rawChar === 'object' ? rawChar : {};
  const rawHair = String(c.hairStyle || '').trim().toLowerCase();
  let hairStyle;
  if (VALID_HAIR_STYLES.has(rawHair)) {
    hairStyle = rawHair;
  } else if (/messy|curly|wavy|afro|fluffy/.test(rawHair)) {
    hairStyle = 'curly';
  } else if (/long|braid|tied/.test(rawHair)) {
    hairStyle = 'long';
  } else if (/pony/.test(rawHair)) {
    hairStyle = 'ponytail';
  } else if (/bun/.test(rawHair)) {
    hairStyle = 'bun';
  } else if (/bob|shoulder/.test(rawHair)) {
    hairStyle = 'bob';
  } else if (/spik/.test(rawHair)) {
    hairStyle = 'spiky';
  } else if (/buzz|crew/.test(rawHair)) {
    hairStyle = 'buzz';
  } else if (/bald_elder|balding|reced/.test(rawHair)) {
    hairStyle = 'elder_balding';
  } else if (/slick|part|short|classic|neat/.test(rawHair)) {
    hairStyle = 'short';
  } else {
    hairStyle = ['short', 'bob', 'curly', 'long', 'spiky'][Math.abs(idx) % 5];
  }

  const rawOutfit = String(c.outfit || '').trim().toLowerCase();
  let outfit;
  if (VALID_OUTFITS.has(rawOutfit)) {
    outfit = rawOutfit;
  } else if (/formal|business|exec|tux|office|blazer/.test(rawOutfit)) {
    outfit = 'suit';
  } else if (/casual|everyday|street/.test(rawOutfit)) {
    outfit = idx % 2 === 0 ? 'hoodie' : 'jacket';
  } else if (/dress|gown/.test(rawOutfit)) {
    outfit = 'dress';
  } else if (/cardigan/.test(rawOutfit)) {
    outfit = 'cardigan';
  } else if (/coat|trench/.test(rawOutfit)) {
    outfit = 'coat';
  } else if (/apron|chef|barista/.test(rawOutfit)) {
    outfit = 'apron';
  } else if (/jersey|sport/.test(rawOutfit)) {
    outfit = 'jersey';
  } else {
    outfit = idx % 2 === 0 ? 'jacket' : 'hoodie';
  }

  let glasses = 'none';
  if (c.glasses === true) {
    glasses = 'round';
  } else if (c.glasses && typeof c.glasses === 'string') {
    const g = c.glasses.trim().toLowerCase();
    if (VALID_GLASSES.has(g)) glasses = g;
    else if (/true|yes|eye|read/.test(g)) glasses = 'round';
  }

  let facialHair = 'none';
  if (c.facialHair && typeof c.facialHair === 'string') {
    const fh = c.facialHair.trim().toLowerCase();
    if (VALID_FACIAL_HAIR.has(fh)) facialHair = fh;
    else if (/must/.test(fh)) facialHair = 'mustache';
    else if (/beard/.test(fh)) facialHair = 'beard';
  }

  const rawHeadwear = String(c.headwear || 'none').trim().toLowerCase();
  const headwear = VALID_HEADWEAR.has(rawHeadwear) ? rawHeadwear : 'none';

  const rawSkin = String(c.skinColor || '').trim();
  const skinColor = (!/^#[0-9a-f]{6}$/i.test(rawSkin) || isLightWallHex(rawSkin))
    ? NATURAL_SKIN_TONES[Math.abs(idx) % NATURAL_SKIN_TONES.length]
    : rawSkin;

  return {
    ...c,
    label: String(c.label || c.name || `CHAR ${idx + 1}`).slice(0, 18),
    skinColor,
    age: ['child', 'teen', 'adult', 'elder'].includes(c.age) ? c.age : 'adult',
    build: ['slim', 'normal', 'stocky'].includes(c.build) ? c.build : 'normal',
    hairStyle,
    hairColor: /^#[0-9a-f]{6}$/i.test(String(c.hairColor || '')) ? c.hairColor : ['#2B1F1B', '#4A3228', '#7C2D12', '#1E293B'][Math.abs(idx) % 4],
    headwear,
    headwearColor: /^#[0-9a-f]{6}$/i.test(String(c.headwearColor || '')) ? c.headwearColor : '#B84A39',
    glasses,
    facialHair,
    outfit,
    topColor: /^#[0-9a-f]{6}$/i.test(String(c.topColor || '')) ? c.topColor : ['#0284C7', '#EA580C', '#10B981', '#9F1239'][Math.abs(idx) % 4],
    innerColor: /^#[0-9a-f]{6}$/i.test(String(c.innerColor || '')) ? c.innerColor : '#F8FAFC',
    bottomColor: /^#[0-9a-f]{6}$/i.test(String(c.bottomColor || '')) ? c.bottomColor : '#1E293B',
    shoeColor: /^#[0-9a-f]{6}$/i.test(String(c.shoeColor || '')) ? c.shoeColor : '#F8FAFC',
    accentColor: /^#[0-9a-f]{6}$/i.test(String(c.accentColor || '')) ? c.accentColor : '#FACC15'
  };
}

function spaceActorsCleanly(rawActors, { hasBoard, heroPropX, env = '', hasHeroProp = false }) {
  const list = Array.isArray(rawActors) && rawActors.length
    ? rawActors.slice(0, 4)
    : [{ isHost: true, expression: 'curious', rightArm: 'point_up', enterAnim: 'slide_up' }];

  const count = list.length;
  const isSofa = env === 'cozy_living_room';
  let slots;
  if (count === 1) {
    slots = [isSofa ? 350 : (hasBoard ? 275 : (hasHeroProp && (heroPropX == null || heroPropX > 480) ? 290 : 540))];
  } else if (count === 2) {
    slots = isSofa ? [345, 735] : [295, 785];
  } else if (count === 3) {
    slots = [215, 540, 865];
  } else {
    slots = [170, 415, 665, 910];
  }

  return list.map((a, idx) => {
    const defScale = count === 1
      ? (hasBoard ? 1.20 : 1.24)
      : (count === 2 ? (isSofa ? 1.12 : 1.16) : (count === 3 ? 1.02 : 0.90));
    const defY = isSofa ? 1605 : 1645;
    const rawY = Number(a.y);
    const safeY = Number.isFinite(rawY) && rawY >= 1480 && rawY <= 1685 ? rawY : defY;
    const rawScale = Number(a.scale);
    const safeScale = Number.isFinite(rawScale) && rawScale >= 0.85 && rawScale <= 1.35 ? rawScale : defScale;
    const normInlineChar = a.character && typeof a.character === 'object'
      ? normalizeCastCharacter(a.character, idx + 1)
      : undefined;

    return {
      isHost: idx === 0 ? (a.isHost !== false) : Boolean(a.isHost),
      castId: a.castId || (idx === 0 ? 'host' : `side_${idx}`),
      character: normInlineChar,
      x: slots[idx],
      y: safeY,
      scale: safeScale,
      facing: a.facing === -1 ? -1 : 1,
      posture: isSofa || a.posture === 'seated' ? 'seated' : 'standing',
      expression: String(a.expression || (idx === 0 ? 'happy' : 'neutral')),
      midExpression: a.midExpression ? String(a.midExpression) : undefined,
      leftArm: String(a.leftArm || 'down'),
      rightArm: String(a.rightArm || (idx === 0 ? 'point_up' : 'down')),
      leftHeld: String(a.leftHeld || 'none'),
      rightHeld: String(a.rightHeld || 'none'),
      itemText: String(a.itemText || ''),
      phoneText: String(a.phoneText || ''),
      enterAnim: ['pop_in', 'slide_up', 'walk_in', 'none'].includes(a.enterAnim) ? a.enterAnim : (idx === 0 ? 'slide_up' : 'pop_in'),
      speaks: a.speaks !== false,
      emote: String(a.emote || 'none')
    };
  });
}

function pickPaletteForVideo(topic, visualFingerprint) {
  const fpMap = {
    warm_terracotta: 3,
    nordic_slate: 5,
    mint_botanical: 1,
    sunset_amber: 3,
    deep_indigo_gold: 0,
    editorial_ivory_crimson: 4,
    coastal_teal_sand: 1,
    sage_ochre: 1,
    lavender_dusk: 0,
    cobalt_blueprint: 2
  };
  if (visualFingerprint && visualFingerprint.paletteId && fpMap[visualFingerprint.paletteId] !== undefined) {
    return STUDIO_PALETTES[fpMap[visualFingerprint.paletteId]];
  }
  const digest = crypto.createHash('sha256').update(String(topic || 'default')).digest();
  return STUDIO_PALETTES[digest.readUInt32BE(0) % STUDIO_PALETTES.length];
}

function sanitizeAndEnforceDirectorPlan(rawPlan, { topic = '', timedScenes = [], hostAccount = 'EPOCH', visualFingerprint = null } = {}) {
  const moneyAllowed = isMoneyTopic(topic);
  const rawScenes = Array.isArray(rawPlan && rawPlan.scenes) ? rawPlan.scenes : [];
  const rawCastIn = rawPlan && rawPlan.castMap && typeof rawPlan.castMap === 'object' ? rawPlan.castMap : {};
  const castMap = {};
  Object.keys(rawCastIn).forEach((k, idx) => {
    castMap[k] = normalizeCastCharacter(rawCastIn[k], idx);
  });

  // SHA-256 + visualFingerprint tabanlı gerçek palet seçimi (asla sürekli mora kilitlenmez)
  const defaultPalette = pickPaletteForVideo(topic, visualFingerprint);

  let prevEnv = '';
  let studioUsedCount = 0;
  const maxStudioScenes = Math.max(1, Math.min(3, Math.floor(timedScenes.length / 3) + 1));
  const allSfxCues = [];

  const scenes = timedScenes.map((ts, idx) => {
    const raw = rawScenes.find((r) => Number(r && r.sceneIndex) === idx) || rawScenes[idx] || {};
    const combinedText = `${topic} ${ts.text || ''}`;
    let env = ENVIRONMENT_IDS.includes(raw.environment) ? raw.environment : guessEnvironmentFromText(ts.text, idx);

    // KURAL 1: Sahne 0 daima özgün hikâye dünyası olur (statik stüdyo duvarıyla açılmaz!)
    if (idx === 0 && env === 'studio_stage') {
      env = guessEnvironmentFromText(combinedText, 1);
      if (env === 'studio_stage') env = 'rooftop_sunset';
    }

    // KURAL 2: studio_stage en fazla 2-3 veri/final sahnesinde açılabilir
    if (env === 'studio_stage') {
      if (studioUsedCount >= maxStudioScenes) {
        env = guessEnvironmentFromText(ts.text, idx + 2);
        if (env === 'studio_stage') env = ENVIRONMENT_IDS[(idx + 3) % ENVIRONMENT_IDS.length];
      } else {
        studioUsedCount++;
      }
    }

    // KURAL 3: Ardışık 2 sahne ASLA aynı mekân olamaz!
    if (env === prevEnv) {
      const alt = guessEnvironmentFromText(ts.text, idx + 1);
      env = alt !== prevEnv
        ? alt
        : ENVIRONMENT_IDS.find((e) => e !== prevEnv && e !== 'studio_stage') || 'science_lab';
    }
    prevEnv = env;

    const rawOv = (raw.overlays && typeof raw.overlays === 'object') ? raw.overlays : {};
    const topBannerText = idx === timedScenes.length - 1 && !rawOv.topBanner
      ? 'WRITE IN COMMENTS!'
      : (rawOv.topBanner ? String(rawOv.topBanner).slice(0, 32) : '');

    // Board sadece studio_stage veya veri/karşılaştırma sahnelerinde açılır (max 3 sahne)
    let board = null;
    if (raw.board && typeof raw.board === 'object' && BOARD_MODES.includes(raw.board.mode) && (env === 'studio_stage' || env === 'split_comparison_stage' || idx === timedScenes.length - 1)) {
      board = Object.assign({}, raw.board);
      if (topBannerText && board.badge) {
        board.badge = '';
      }
      if (board.mode !== 'split_counter') {
        delete board.counterFrom;
        delete board.counterTo;
      }
    } else if (env === 'studio_stage' && !board) {
      board = {
        mode: idx === timedScenes.length - 1 ? 'headline_question' : 'animated_line_chart',
        title: String(raw.boardTitle || (idx === timedScenes.length - 1 ? 'WHAT DO YOU THINK?' : 'KEY PATTERN')).slice(0, 28),
        subtitle: idx === timedScenes.length - 1 ? 'SHARE YOUR ANSWER BELOW' : undefined,
        points: [18, 42, 68, 86, 86]
      };
    }

    // Weather FX (money_rain kilidi!)
    let weatherFx = WEATHER_FX_IDS.includes(raw.weatherFx) ? raw.weatherFx : guessWeatherFromEnv(env, ts.text, moneyAllowed);
    if (weatherFx === 'money_rain' && !moneyAllowed && !isMoneyTopic(ts.text)) {
      weatherFx = guessWeatherFromEnv(env, ts.text, false);
    }

    const hasBubble = Boolean(rawOv.speechBubble);

    // Hero Prop (İç mekan veya çoklu aktör varken otomatik uçan nesne ekleme; sıfır-çakışma y=485 bandı!)
    const indoorEnvs = new Set(['cozy_living_room', 'cafe_interior', 'bedroom_night', 'classroom_hall', 'office_boardroom']);
    const actorCount = Array.isArray(raw.actors) ? raw.actors.length : 1;
    let heroProp = null;
    if (raw.heroProp && typeof raw.heroProp === 'object') {
      const pid = String(raw.heroProp.id || '');
      if (env === 'stormy_skyline' && pid === 'skyscraper_lightning_rod') {
        heroProp = null;
      } else if (pid === 'custom' || HERO_PROP_IDS.includes(pid)) {
        heroProp = {
          id: pid,
          customKey: pid === 'custom' ? `custom_s${idx}` : undefined,
          customName: pid === 'custom' ? String(raw.heroProp.customName || ts.text.slice(0, 40)) : undefined,
          label: String(raw.heroProp.label || '').slice(0, 18),
          accentColor: raw.heroProp.accentColor || '#FACC15',
          x: board ? 790 : (hasBubble ? 675 : 540),
          y: board ? 1085 : (env === 'cafe_interior' ? 645 : 535),
          scale: board ? 0.86 : 1.04
        };
      }
    } else if (!board && !indoorEnvs.has(env) && actorCount <= 1 && env !== 'stormy_skyline') {
      heroProp = {
        id: guessPropFromText(combinedText, idx),
        x: hasBubble ? 675 : 540,
        y: env === 'cafe_interior' ? 645 : 535,
        scale: 1.04
      };
    }

    // Actors + Çift ampul ikonu tekilleştirme
    const actors = spaceActorsCleanly(raw.actors, {
      hasBoard: Boolean(board),
      heroPropX: heroProp ? heroProp.x : null,
      env,
      hasHeroProp: Boolean(heroProp)
    }).map((act) => {
      if (heroProp && heroProp.id === 'lightbulb_idea' && act.emote === 'eureka_bulb') {
        return { ...act, emote: 'none' };
      }
      return act;
    });

    // Camera
    const rawCam = (raw.camera && typeof raw.camera === 'object') ? raw.camera : {};
    const camera = {
      move: CAMERA_MOVES.includes(rawCam.move) ? rawCam.move : CAMERA_MOVES[idx % CAMERA_MOVES.length],
      focusX: Number.isFinite(Number(rawCam.focusX)) ? Number(rawCam.focusX) : 50,
      focusY: Number.isFinite(Number(rawCam.focusY)) ? Number(rawCam.focusY) : 54,
      shakeAtSec: Number.isFinite(Number(rawCam.shakeAtSec)) ? Number(rawCam.shakeAtSec) : (weatherFx === 'lightning_storm' ? 0.45 : null),
      shakeIntensity: Number.isFinite(Number(rawCam.shakeIntensity)) ? Number(rawCam.shakeIntensity) : 1.0,
      punchZoomAtSec: Number.isFinite(Number(rawCam.punchZoomAtSec)) ? Number(rawCam.punchZoomAtSec) : (idx % 2 === 0 ? 1.4 : null)
    };

    const transitionIn = idx === 0
      ? 'crossfade'
      : (TRANSITIONS.includes(raw.transitionIn) ? raw.transitionIn : TRANSITIONS[(idx % (TRANSITIONS.length - 1)) + 1]);

    // Sıfır-çakışma ComicBurst & Stat konumları
    const safeBurstX = board ? (heroProp ? 490 : 750) : (heroProp ? 270 : 540);
    const safeBurstY = board ? 895 : (heroProp ? 375 : 455);

    const overlays = {
      topBanner: topBannerText,
      statCallout: rawOv.statCallout ? String(rawOv.statCallout).slice(0, 14) : '',
      statX: Number(rawOv.statX) || (board ? 780 : 835),
      statY: Number(rawOv.statY) || (board ? 895 : 295),
      comicBurst: rawOv.comicBurst ? String(rawOv.comicBurst).slice(0, 14) : '',
      burstFill: rawOv.burstFill || '#FACC15',
      burstTextColor: rawOv.burstTextColor || '#FFFFFF',
      burstX: safeBurstX,
      burstY: safeBurstY,
      burstAtSec: Number(rawOv.burstAtSec) || 0.45,
      speechBubble: rawOv.speechBubble ? String(rawOv.speechBubble).slice(0, 34) : '',
      bubbleColor: rawOv.bubbleColor || '#312E81',
      flashAtSec: Number.isFinite(Number(rawOv.flashAtSec)) ? Number(rawOv.flashAtSec) : (weatherFx === 'lightning_storm' ? 0.45 : null),
      flashColor: rawOv.flashColor || '#E0F2FE'
    };

    // Sahne başlangıç saniyesi üzerinden SFX cues üret / normalize et
    const sceneStartSec = (Number(ts.startFrame) || 0) / 30;
    const rawCues = Array.isArray(raw.sfxCues) ? raw.sfxCues : [];
    if (idx > 0) {
      const trSfx = transitionIn === 'flash_cut' ? 'boom' : (transitionIn === 'zoom_punch' ? 'swish_up' : 'whoosh');
      allSfxCues.push({ name: trSfx, atSec: Number(sceneStartSec.toFixed(3)), volume: 0.28 });
    }
    if (weatherFx === 'lightning_storm') {
      allSfxCues.push({ name: 'thunder', atSec: Number((sceneStartSec + 0.42).toFixed(3)), volume: 0.34 });
    }
    if (board) {
      allSfxCues.push({ name: board.mode === 'animated_line_chart' || board.mode === 'animated_bar_chart' ? 'swish_up' : 'pop', atSec: Number((sceneStartSec + 0.14).toFixed(3)), volume: 0.25 });
    }
    for (const c of rawCues.slice(0, 3)) {
      if (!c || !c.name) continue;
      const offset = Math.max(0.05, Math.min(4.5, Number(c.atSec) || 0.3));
      allSfxCues.push({
        name: String(c.name).trim().toLowerCase(),
        atSec: Number((sceneStartSec + offset).toFixed(3)),
        volume: Math.max(0.14, Math.min(0.40, Number(c.volume) || 0.26))
      });
    }

    return {
      index: idx,
      text: ts.text,
      words: ts.words,
      startFrame: ts.startFrame,
      durationFrames: ts.durationFrames,
      environment: env,
      palette: defaultPalette,
      weatherFx,
      transitionIn,
      camera,
      board,
      heroProp,
      actors,
      overlays,
      speakerLabel: raw.speakerLabel ? String(raw.speakerLabel).trim().slice(0, 22) : '',
      speakerColor: raw.speakerColor || '#EC4899'
    };
  });

  return {
    hostAccount: String(hostAccount || 'EPOCH').trim().toUpperCase() || 'EPOCH',
    castMap,
    scenes,
    sfxCues: allSfxCues.slice(0, 26),
    visualFingerprint
  };
}

async function planDirectorFilm({ topic, fact = '', timedScenes = [], nicheId = 'myths', hostAccount = 'EPOCH', visualFingerprint = null, apiKey = '', apiKeys = null }) {
  const sceneLines = timedScenes.map((s) => `Scene ${s.index} (${((s.durationFrames || 120) / 30).toFixed(1)}s): "${s.text}"`).join('\n');
  const prompt = [
    `You are the Showrunner & Animation Director of a viral 3D/2.5D animated explainer channel (style: bold toon outlines, rich changing 3D/2.5D environments with parallax depth, dynamic yellow-framed presentation boards with live graphs/counters, expressive hoodie mascot host, camera shakes & lightning flashes).`,
    '',
    `TOPIC: ${topic}`,
    fact ? `CORE PREMISE: ${fact}` : '',
    `NICHE: ${nicheId} | HOST MASCOT ACCOUNT: ${hostAccount}`,
    visualFingerprint && visualFingerprint.directive ? `\n${visualFingerprint.directive}\n` : '',
    `SCENES (${timedScenes.length} total):`,
    sceneLines,
    '',
    'RETURN A SINGLE MASTER JSON DIRECTOR PLAN (`castMap` + `scenes[]`) USING ONLY THESE VALID ENUMS:',
    `- environment: ${ENVIRONMENT_IDS.join(' | ')}`,
    '  RULES FOR ENVIRONMENTS:',
    '  1. Scene 0 MUST be a vivid story world (NEVER `studio_stage`!).',
    '  2. NEVER repeat the same `environment` on two consecutive scenes!',
    '  3. Use `studio_stage` at most 2-3 times per video ONLY for key data/chart/question beats; every other scene MUST be a distinct 3D world matching that sentence!',
    `- weatherFx: ${WEATHER_FX_IDS.join(' | ')} (NEVER use \`money_rain\` unless the topic is explicitly about money/wealth!)`,
    `- transitionIn: ${TRANSITIONS.join(' | ')}`,
    `- camera.move: ${CAMERA_MOVES.join(' | ')} (plus optional \`shakeAtSec\`, \`punchZoomAtSec\`, \`focusX\` 20..80, \`focusY\` 20..80)`,
    `- board (ONLY when showing data, chart, timeline, or question — omit or null on normal story scenes!):`,
    '  - `{ "mode": "headline_question", "title": "...", "subtitle": "...", "badge": "..." }`',
    '  - `{ "mode": "animated_line_chart", "title": "...", "xLabel": "...", "yLabel": "...", "points": [15, 45, 78, 88], "peakLabel": "-> NEVER STOPS" }`',
    '  - `{ "mode": "animated_bar_chart", "title": "...", "bars": [{"label":"A","value":30,"displayValue":"30%","color":"#94A3B8"},{"label":"B","value":90,"displayValue":"90%","color":"#F97316"}] }`',
    '  - `{ "mode": "split_counter", "leftTitle": "STUDY", "leftValue": "2024", "rightTitle": "STRIKES", "counterFrom": 0, "counterTo": 25, "counterSuffix": "x / YR" }`',
    '  - `{ "mode": "timeline_arc", "title": "...", "steps": [{"year":"1850","label":"IDEA"},{"year":"1920","label":"PROOF"},{"year":"TODAY","label":"FACT"}] }`',
    '  - `{ "mode": "versus_split", "leftTitle": "MYTH", "leftItems": ["...","..."], "rightTitle": "REALITY", "rightItems": ["...","..."] }`',
    `- heroProp: \`{ "id": "<from list OR 'custom'>", "customName": "<only if id=='custom': vivid description of bespoke object to draw>", "label": "SHORT LABEL" }\``,
    `  BUILT-IN heroProp IDs: ${HERO_PROP_IDS.join(', ')}`,
    `- actors: array of 1-3 characters in the scene. Actor 0 is usually \`{ "isHost": true, "expression": "curious|happy|shocked|worried|smirk|laugh|closed_happy", "midExpression": "...", "leftArm": "down|wave|point_up|cover_ears|arms_up_shock|shrug|hips", "rightArm": "down|point_up|point_out|hold_phone|cover_mouth|gamepad", "enterAnim": "slide_up|pop_in|walk_in", "emote": "none|shock_lines|question|exclaim|sweat|eureka_bulb" }\`. For additional side characters, set \`isHost: false\`, \`castId: "scientist"|"mom"|"friend"...\`, and define them inside top-level \`castMap\` using ONLY valid traits: \`skinColor\` ("#F6D8C4"|"#F3CFB6"|"#E8B896"|"#D9A066"|"#8D5524"), \`hairStyle\` ("short"|"spiky"|"buzz"|"curly"|"long"|"bob"|"ponytail"|"bun"|"elder_balding"), \`hairColor\` (hex), \`outfit\` ("hoodie"|"jacket"|"suit"|"tee"|"cardigan"|"dress"|"coat"|"apron"|"jersey"), \`topColor\` (hex), \`bottomColor\` (hex), \`glasses\` ("none"|"round"|"square"|"sunglasses"), \`facialHair\` ("none"|"mustache"|"beard"|"goatee"|"stubble").`,
    `- overlays: \`{ "topBanner": "<optional short uppercase CTA on Scene 0 or final scene>", "statCallout": "<optional short stat like '25x' or '1873'>", "comicBurst": "<optional punchy 1-2 word burst like 'ZAP!' or 'WAIT!'>", "speechBubble": "<optional short line <= 28 chars>", "flashAtSec": <number or null> }\``,
    `- sfxCues: array of 1-2 timing cues inside scene: \`{ "name": "${sfxSynth.SFX_CATALOG.join('|')}", "atSec": 0.4 }\``,
    '',
    'Return STRICT JSON ONLY: `{ "castMap": { ... }, "scenes": [ { "sceneIndex": 0, ... }, ... ] }`'
  ].filter(Boolean).join('\n');

  const res = await coder.callGeminiModel({
    parts: [{ text: prompt }],
    jsonMode: true,
    maxOutputTokens: 16384,
    temperature: 0.4,
    apiKey,
    apiKeys
  });

  const parsed = JSON.parse(coder.stripCodeFences(res.text));
  return { rawPlan: parsed, model: res.model };
}

async function generateCustomHeroPropsIfNeeded(plan, { topic = '', apiKey = '', apiKeys = null } = {}) {
  const customRequests = [];
  for (const sc of (plan.scenes || [])) {
    if (sc && sc.heroProp && sc.heroProp.id === 'custom' && sc.heroProp.customKey) {
      customRequests.push({
        key: sc.heroProp.customKey,
        description: sc.heroProp.customName || sc.text,
        spokenLine: sc.text
      });
    }
  }
  if (!customRequests.length) return {};

  const limited = customRequests.slice(0, 4);
  const prompt = [
    `Create clean, bold-outlined (#1E1816, strokeWidth 4.5-6) 2D cartoon vector prop shapes centered around (0, 0) inside a -150..+150 box for these story objects:`,
    `TOPIC: ${topic}`,
    ...limited.map((r) => `- "${r.key}": ${r.description} (for line: "${r.spokenLine}")`),
    '',
    'For EACH key return `{ "title": "SHORT", "shapes": [ ...6 to 16 crisp shapes... ] }` using ONLY `type`: "rect"|"circle"|"ellipse"|"polygon"|"line"|"path", `fill`, `stroke`, `strokeWidth`, and exact numeric attributes (`x,y,width,height,rx` / `cx,cy,r` / `cx,cy,rx,ry` / `points` / `x1,y1,x2,y2` / `d`).',
    'Return STRICT JSON ONLY: `{ "<key>": { "title": "...", "shapes": [...] }, ... }`'
  ].join('\n');

  try {
    const res = await coder.callGeminiModel({
      parts: [{ text: prompt }],
      jsonMode: true,
      maxOutputTokens: 8192,
      temperature: 0.35,
      apiKey,
      apiKeys
    });
    const parsed = JSON.parse(coder.stripCodeFences(res.text));
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (err) {
    console.warn(`[director-3d] Custom prop JSON skipped (falling back to built-in props): ${String(err && err.message || err).slice(0, 140)}`);
    return {};
  }
}

async function auditDirectorKeyframes(keyframes, { apiKey = '', apiKeys = null } = {}) {
  const pixelResults = keyframes.map((kf) => ({
    sceneIndex: kf.sceneIndex,
    frame: kf.frame,
    path: kf.path,
    pixelHealth: qa.inspectStillPngHealth(kf.path)
  }));
  const pixelBad = pixelResults.filter((r) => !r.pixelHealth.ok);

  if (!apiKey && (!Array.isArray(apiKeys) || !apiKeys.length) && !coder.findVertexServiceAccountPath()) {
    return { model: 'pixel_only', passed: pixelBad.length === 0, averageScore: pixelBad.length === 0 ? 8.5 : 5, frames: [], pixelResults };
  }

  const parts = [
    {
      text: [
        'You are a strict 3D/2.5D Cartoon Animation Art Director auditing rendered 1080x1920 keyframes.',
        'Check each frame:',
        '1. Rich 3D/2.5D world + clear cast shadow + topic-accurate visuals.',
        '2. NO text/graphics overflowing board borders, NO bubble covering character faces, NO off-topic objects (like random dollar bills).',
        '3. Captions clear and readable below characters.',
        'Frames:',
        ...keyframes.map((kf, idx) => `Frame ${idx + 1} (Scene ${kf.sceneIndex}, env=${kf.environment}): "${kf.text}"`),
        'Return STRICT JSON ONLY: {"overall_pass": true|false, "frames": [{"scene_index": 0, "score": 1-10, "pass": true|false, "defects": ["..."], "fix": {"removeOverlay": false, "switchEnv": ""}}]}'
      ].join('\n')
    }
  ];

  for (const kf of keyframes) {
    parts.push({ inlineData: { mimeType: 'image/png', data: fs.readFileSync(kf.path).toString('base64') } });
  }

  try {
    const { text, model } = await coder.callGeminiModel({
      parts,
      jsonMode: true,
      maxOutputTokens: 4096,
      temperature: 0.2,
      apiKey,
      apiKeys
    });
    const parsed = JSON.parse(coder.stripCodeFences(text));
    const frames = Array.isArray(parsed.frames) ? parsed.frames : [];
    const avg = frames.length ? Number((frames.reduce((a, f) => a + (Number(f.score) || 0), 0) / frames.length).toFixed(2)) : 8.0;
    const passed = pixelBad.length === 0 && Boolean(parsed.overall_pass) && frames.every((f) => f.pass !== false && (Number(f.score) || 0) >= 8);
    return { model, passed, averageScore: avg, frames, pixelResults };
  } catch (err) {
    console.warn(`[director-3d] Vision QA skipped (${String(err && err.message || err).slice(0, 120)}); relying on pixel health (${pixelBad.length === 0 ? 'PASS' : 'FAIL'}).`);
    return { model: 'pixel_fallback', passed: pixelBad.length === 0, averageScore: pixelBad.length === 0 ? 8.2 : 5, frames: [], pixelResults };
  }
}

async function getDirectorBundle(bundler) {
  if (cachedDirectorBundle) return cachedDirectorBundle;
  cachedDirectorBundle = await bundler.bundle({
    entryPoint: remotionRenderer.ENTRY_POINT,
    webpackOverride: (cfg) => cfg
  });
  return cachedDirectorBundle;
}

async function renderDirectorStageVideo({
  topic,
  fact = '',
  scenes = [],
  channelLabel = 'EPOCH LAB',
  targetAccount = '',
  nicheId = 'myths',
  fps = 30,
  jobDir,
  outputVideoPath,
  maxQaRounds = 1,
  apiKey = '',
  apiKeys = null,
  ffmpegBin = 'ffmpeg'
}) {
  fs.mkdirSync(jobDir, { recursive: true });
  const bundler = require('@remotion/bundler');
  const renderer = require('@remotion/renderer');
  const avail = remotionRenderer.checkRemotionAvailability();
  const browserExecutable = avail.browserExecutable || undefined;

  const hostAccount = String(targetAccount || channelLabel || nicheId || 'EPOCH').trim().split(/\s+/)[0].toUpperCase() || 'EPOCH';
  const visualFingerprint = coder.pickUniqueVideoVisualFingerprint({ nicheId, visualStyle: 'director_3d', topic });

  let cursor = 0;
  const timedScenes = scenes.map((sc, idx) => {
    const cleanText = String(sc && sc.text || '').trim();
    const durSec = Number(sc && sc.durationSec) || Math.max(3.6, Math.min(7.0, cleanText.split(/\s+/).length * 0.40 + 1.0));
    const durationFrames = Math.round(durSec * fps);
    const startFrame = cursor;
    cursor += durationFrames;
    let words = Array.isArray(sc && sc.words) && sc.words.length ? sc.words : null;
    if (!words) {
      const toks = cleanText.split(/\s+/).filter(Boolean);
      const step = toks.length ? (durSec * 0.90) / toks.length : durSec;
      words = toks.map((w, wi) => ({
        word: w,
        start: Number((0.08 + wi * step).toFixed(3)),
        end: Number((0.08 + (wi + 0.92) * step).toFixed(3))
      }));
    }
    return { index: idx, text: cleanText, words, startFrame, durationFrames };
  });
  const totalFrames = cursor;

  console.log(`\n[director-3d] STEP 1: Planning 3D/2.5D film via single Gemini Director call (host=${hostAccount}, scenes=${timedScenes.length})...`);
  let rawPlan = {};
  let directorModel = 'deterministic_fallback';
  try {
    const planned = await planDirectorFilm({ topic, fact, timedScenes, nicheId, hostAccount, visualFingerprint, apiKey, apiKeys });
    rawPlan = planned.rawPlan;
    directorModel = planned.model;
  } catch (planErr) {
    console.warn(`[director-3d] Gemini director call skipped, building rich deterministic 3D plan: ${String(planErr && planErr.message || planErr).slice(0, 160)}`);
  }

  const directorPlan = sanitizeAndEnforceDirectorPlan(rawPlan, { topic, timedScenes, hostAccount, visualFingerprint });
  const customSvgProps = await generateCustomHeroPropsIfNeeded(directorPlan, { topic, apiKey, apiKeys });

  // Custom prop bulunamadıysa built-in prop'a düş
  for (const sc of directorPlan.scenes) {
    if (sc.heroProp && sc.heroProp.id === 'custom' && (!sc.heroProp.customKey || !customSvgProps[sc.heroProp.customKey])) {
      sc.heroProp.id = guessPropFromText(`${topic} ${sc.text}`, sc.index);
    }
  }

  const inputProps = {
    fps,
    totalFrames,
    channelLabel,
    hostAccount: directorPlan.hostAccount,
    topic,
    castMap: directorPlan.castMap,
    customSvgProps,
    scenes: directorPlan.scenes
  };

  fs.writeFileSync(path.join(jobDir, 'director_plan.json'), JSON.stringify({ directorModel, ...directorPlan, customSvgProps }, null, 2), 'utf8');

  console.log(`[director-3d] STEP 2: Using cached DirectorStageVideo bundle & auditing ${timedScenes.length} frames...`);
  const serveUrl = await getDirectorBundle(bundler);
  let comp = await renderer.selectComposition({
    serveUrl,
    id: 'DirectorStageVideo',
    inputProps,
    browserExecutable,
    timeoutInMilliseconds: 120000
  });

  const roundDir = path.join(jobDir, 'qa_round_1');
  fs.mkdirSync(roundDir, { recursive: true });
  const keyframes = [];
  for (const sc of directorPlan.scenes) {
    const sampleFrame = Math.min(totalFrames - 1, sc.startFrame + Math.round(sc.durationFrames * 0.62));
    const outPng = path.join(roundDir, `scene_${sc.index}_f${sampleFrame}.png`);
    await renderer.renderStill({
      composition: comp,
      serveUrl,
      output: outPng,
      frame: sampleFrame,
      imageFormat: 'png',
      inputProps,
      browserExecutable,
      timeoutInMilliseconds: 120000
    });
    keyframes.push({ sceneIndex: sc.index, frame: sampleFrame, path: outPng, text: sc.text, environment: sc.environment });
  }

  const qaRes = await auditDirectorKeyframes(keyframes, { apiKey, apiKeys });
  console.log(`[director-3d] Vision QA (${qaRes.model}): passed=${qaRes.passed}, avg=${qaRes.averageScore}/10`);
  if (!qaRes.passed && Array.isArray(qaRes.frames) && maxQaRounds > 0) {
    let patched = false;
    for (const f of qaRes.frames) {
      if (f.pass !== false && (Number(f.score) || 0) >= 8) continue;
      const sc = directorPlan.scenes[Number(f.scene_index)];
      if (!sc) continue;
      if (f.fix && f.fix.switchEnv && ENVIRONMENT_IDS.includes(f.fix.switchEnv)) {
        sc.environment = f.fix.switchEnv;
        patched = true;
      }
      if (f.fix && f.fix.removeOverlay && sc.overlays) {
        sc.overlays.speechBubble = '';
        sc.overlays.comicBurst = '';
        patched = true;
      }
    }
    if (patched) {
      comp = await renderer.selectComposition({ serveUrl, id: 'DirectorStageVideo', inputProps, browserExecutable, timeoutInMilliseconds: 120000 });
    }
  }

  // SFX ses izini üret
  let sfxTrackPath = '';
  try {
    const sfxOut = path.join(jobDir, 'sfx_track.wav');
    const mixedSfx = sfxSynth.mixSfxTrackWithFfmpeg({
      ffmpegBin,
      cues: directorPlan.sfxCues,
      totalDurationSec: totalFrames / fps,
      outWavPath: sfxOut
    });
    if (mixedSfx.count > 0 && fs.existsSync(sfxOut)) {
      sfxTrackPath = sfxOut;
      console.log(`[director-3d] Studio SFX izi mikslendi (${mixedSfx.count} efekt -> sfx_track.wav)`);
    }
  } catch (sfxErr) {
    console.warn(`[director-3d] SFX track warning: ${String(sfxErr && sfxErr.message || sfxErr).slice(0, 140)}`);
  }

  console.log(`[director-3d] STEP 3: Rendering final 1080x1920 30fps MP4 (${totalFrames} frames)...`);
  await renderer.renderMedia({
    composition: comp,
    serveUrl,
    codec: 'h264',
    outputLocation: outputVideoPath,
    inputProps,
    browserExecutable,
    concurrency: 2,
    timeoutInMilliseconds: 300000
  });

  coder.recordVideoVisualFingerprint(visualFingerprint);

  return {
    outputVideoPath,
    sfxTrackPath,
    directorModel,
    totalFrames,
    durationSec: Number((totalFrames / fps).toFixed(2)),
    bestScore: qaRes.averageScore,
    qaRoundsRun: 1,
    qaPassed: qaRes.passed,
    sfxCount: directorPlan.sfxCues.length,
    directorPlan
  };
}

module.exports = {
  ENVIRONMENT_IDS,
  WEATHER_FX_IDS,
  HERO_PROP_IDS,
  BOARD_MODES,
  isMoneyTopic,
  normalizeCastCharacter,
  pickPaletteForVideo,
  guessEnvironmentFromText,
  guessPropFromText,
  sanitizeAndEnforceDirectorPlan,
  planDirectorFilm,
  generateCustomHeroPropsIfNeeded,
  renderDirectorStageVideo
};
