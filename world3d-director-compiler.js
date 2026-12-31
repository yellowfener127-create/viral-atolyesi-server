'use strict';

/**
 * 3-Role Unified 3D Film Engine:
 *   Role 1 (Director): Plans WHERE every character & prop goes (1 single Gemini JSON call).
 *   Role 2 (Site Compiler): Deterministically tidies costumes, era lock, collisions, grounding,
 *                           and 9:16 portrait camera frustum (0 API calls), then renders via DirectedFilm3D.jsx.
 *   Role 3 (Director QA + Real Auto-Fixer): Inspects rendered stills in 1 Vision call per round,
 *                           applies explicit fixes[] AND deterministic autoHealFromDefectText(),
 *                           updates blueprint inputProps (NO re-bundling!), and re-renders ONLY fixed scenes!
 */
const fs = require('fs');
const path = require('path');
const cp = require('child_process');

const coder = require('./autonomous-story-coder');
const world3dDirector = require('./world3d-director');
const glbRegistry = require('./world3d-glb-registry');
const cinemaScoreEngine = require('./cinematic-score-engine');
const remotionRenderer = require('./remotion-renderer');
const aiProviderRouter = require('./ai-provider-router');
const telemetry = require('./production-telemetry');
const screenplayPlanner = require('./cinematic-screenplay-planner');
const assetForge = require('./world3d-asset-forge');
const theaterPresets = require('./world3d-theater-presets');
const spriteForge = require('./world3d-sprite-forge');
const hybridBackdrop = require('./world3d-hybrid-backdrop');

const WORLD3D_COMPONENTS_DIR = path.join(__dirname, 'remotion', 'world3d');
const NODE_MODULES_DIR = path.join(__dirname, 'node_modules');

const SLOT_COORDS = Object.freeze({
  center_back: [0.0, -0.55],
  center_mid: [0.0, -0.15],
  center_front: [0.0, 0.30],
  left_back: [-0.95, -0.45],
  left_mid: [-0.88, 0.05],
  left_front: [-1.02, 0.42],
  right_back: [0.95, -0.45],
  right_mid: [0.88, 0.05],
  right_front: [1.02, 0.42],
  far_left: [-1.14, 0.30],
  far_right: [1.14, 0.30],
  prop_front_center: [0.0, 0.65],
  prop_right_near: [0.56, 0.20],
  prop_left_near: [-0.56, 0.20]
});

const FACING_PRESETS = Object.freeze({
  camera: 0,
  front: 0,
  front_right: 0.35,
  front_left: -0.35,
  right: 0.78,
  left: -0.78,
  back: 2.8
});

const STORYKIT_PROP_IDS = new Set([
  'clay_yogurt_bowl',
  'yogurt_bowl_3d',
  'wooden_ladle',
  'ladle_3d',
  'anatolian_cottage',
  'tree_cluster',
  'open_notebook',
  'parchment_scroll',
  'campfire',
  'candle_stick',
  'book_row'
]);

const MODERN_FORBIDDEN_PROPS = new Set([
  'smartphone_alert',
  'smartphone',
  'phone',
  'laptop',
  'computer_monitor',
  'cash_stack_3d',
  'megaphone_3d',
  'lightning_rod_tower',
  'tote_bag',
  'grocery_shelf',
  'office_boardroom_3d',
  'hologram_classroom',
  'neon_sign',
  'car_sedan'
]);

const TABLE_SUPPORT_IDS = new Set([
  'dining_table_set_3d',
  'school_desk',
  'study_desk',
  'cafe_table',
  'table',
  'wooden_table'
]);

const CLEAR_HANDS_POSES = new Set([
  'shrug_confused',
  'facepalm',
  'gasp_cover_mouth'
]);

const SEATING_PROP_RE = /(chair|bench|sofa|couch|stool|seat|pew|throne|dining_table_set_3d|cafe_table|office_boardroom_3d|school_desk)/i;
const SEATING_SETTING_RE = /^(airplane_cabin_3d|cafe_interior_3d|dining_room_3d|cozy_living_room_3d)$/i;

function sanitizeChairlessPose(pose, isLake = false, sceneText = '') {
  const low = String(pose || '').trim().toLowerCase();
  if (low === 'laugh_sit') return 'laugh_doubled_over';
  if (low === 'sit') {
    return (isLake && /(çömel|diz|eğil|kneel|crouch)/i.test(String(sceneText || ''))) ? 'crouch' : 'explain';
  }
  if (low === 'lean_forward_sit') return 'explain';
  return low || pose;
}

const SHOT_PRESETS = Object.freeze({
  wide_group: { y: 1.92, dist: 5.85, lookY: 1.15, fov: 50, angleOffsetX: 0 },
  medium_two: { y: 1.80, dist: 5.05, lookY: 1.18, fov: 48, angleOffsetX: 0 },
  closeup_hero: { y: 1.72, dist: 3.95, lookY: 1.28, fov: 46, angleOffsetX: 0 },
  heroic_low: { y: 1.32, dist: 4.35, lookY: 1.50, fov: 48, angleOffsetX: 0 },
  macro_prop: { y: 1.42, dist: 3.25, lookY: 0.55, fov: 44, angleOffsetX: 0 },
  three_quarter_action: { y: 1.82, dist: 5.20, lookY: 1.06, fov: 48, angleOffsetX: 1.75 },
  side_two_shot: { y: 1.74, dist: 4.95, lookY: 1.14, fov: 46, angleOffsetX: 1.55 },
  over_shoulder_left: { y: 1.78, dist: 4.55, lookY: 1.22, fov: 46, angleOffsetX: -1.18 },
  over_shoulder_right: { y: 1.78, dist: 4.55, lookY: 1.22, fov: 46, angleOffsetX: 1.18 },
  closeup_dialogue: { y: 1.66, dist: 3.45, lookY: 1.30, fov: 44, angleOffsetX: 0.25 },
  macro_hand_action: { y: 1.34, dist: 1.15, lookY: 1.32, fov: 38, angleOffsetX: -0.10 },
  insert_object_closeup: { y: 1.12, dist: 1.75, lookY: 0.86, fov: 40, angleOffsetX: 0.12 },
  reaction_closeup: { y: 1.56, dist: 2.55, lookY: 1.44, fov: 42, angleOffsetX: 0.18 }
});

const INDOOR_WALL_WORLD_RE = /^(airplane_cabin_3d|cafe_interior_3d|dining_room_3d|cozy_living_room_3d|modern_studio_3d|cottage_fireplace_3d|kitchen_3d|classroom_3d|office_3d|hospital_room_3d|courtroom_3d|library_3d|bakery_3d|barber_shop_3d|bedroom_3d|hallway_3d|apartment_interior_3d)$/i;

function splitPipePoseToken(val, fallback = 'neutral') {
  const raw = String(val || '').trim();
  if (!raw) return fallback;
  if (!raw.includes('|')) return raw.toLowerCase();
  const parts = raw.split('|').map((s) => s.trim().toLowerCase()).filter(Boolean);
  if (!parts.length) return fallback;
  return parts[parts.length - 1];
}

const NICHE_VISUAL_STYLE_MAP = Object.freeze({
  whatif: 'roblox_toy',
  cosmos: 'roblox_toy',
  origin: 'roblox_toy',
  jokes: 'pixar_oval',
  fikra: 'pixar_oval',
  myths: 'clay_stopmotion',
  history: 'clay_stopmotion',
  epoch: 'clay_stopmotion',
  logic: 'clay_stopmotion',
  chaos: 'toon_comic',
  signal: 'toon_comic',
  therapy: 'ceramic_diorama',
  bio: 'ceramic_diorama',
  science: 'ceramic_diorama',
  chrono: 'sculpted_noir',
  chorono: 'sculpted_noir',
  neuro: 'sculpted_noir'
});

const VALID_WEATHER_MODES = new Set([
  'sunny',
  'golden_sunset',
  'rain',
  'storm',
  'snow',
  'fog',
  'night_lantern'
]);

const VALID_WORLD_IDS = new Set([
  'lake_shore',
  'ancient_arena_3d',
  'great_wall_mountains_3d',
  'science_lab_3d',
  'museum_gallery_3d',
  'cozy_living_room_3d',
  'city_street_park_3d',
  'split_comparison_stage_3d',
  'ocean_abyss_3d',
  'space_cosmos_3d',
  'bedroom_night_3d',
  'forest_meadow_3d',
  'historic_workshop_3d',
  'airplane_cabin_3d',
  'factory_floor_3d',
  'time_tunnel_3d',
  'luxury_mansion_3d',
  'rooftop_hero_3d',
  'football_stadium_3d',
  'hospital_room_3d',
  'bank_vault_3d',
  'cafe_interior_3d',
  'brain_neural_tunnel_3d',
  'stormy_skyline_3d',
  'dining_room_3d',
  'cottage_fireplace_3d',
  'village_path_exterior_3d',
  'apartment_curb_3d',
  'alien_balcony_3d',
  'alien_plaza_3d',
  'hologram_classroom_3d',
  'crystal_observatory_3d',
  'deep_space_signal_3d',
  'balcony_facade_3d',
  'custom_stage_3d',
  'modern_studio_3d'
]);

const WORLD_ID_ALIASES = Object.freeze({
  living_room_3d: 'cozy_living_room_3d',
  living_room: 'cozy_living_room_3d',
  kitchen_table_3d: 'dining_room_3d',
  kitchen_3d: 'dining_room_3d',
  kitchen: 'dining_room_3d',
  dining_3d: 'dining_room_3d',
  bedroom_3d: 'bedroom_night_3d',
  bedroom: 'bedroom_night_3d',
  spaceship_interior_3d: 'space_cosmos_3d',
  spaceship_3d: 'space_cosmos_3d',
  spaceship: 'space_cosmos_3d',
  space_3d: 'space_cosmos_3d',
  neural_tunnel_3d: 'brain_neural_tunnel_3d',
  brain_3d: 'brain_neural_tunnel_3d',
  brain_tunnel_3d: 'brain_neural_tunnel_3d',
  balcony_exterior_3d: 'balcony_facade_3d',
  balcony_3d: 'balcony_facade_3d',
  balcony: 'balcony_facade_3d',
  street_3d: 'city_street_park_3d',
  park_3d: 'city_street_park_3d',
  office_3d: 'modern_studio_3d',
  office_boardroom_3d: 'modern_studio_3d',
  studio_3d: 'modern_studio_3d',
  airplane_cabin: 'airplane_cabin_3d',
  aircraft_cabin: 'airplane_cabin_3d',
  plane_cabin: 'airplane_cabin_3d',
  passenger_cabin: 'airplane_cabin_3d',
  flight_cabin: 'airplane_cabin_3d',
  cockpit: 'airplane_cabin_3d',
  cockpit_3d: 'airplane_cabin_3d',
  airplane: 'airplane_cabin_3d',
  aircraft: 'airplane_cabin_3d',
  ucak_kabini: 'airplane_cabin_3d',
  dining_room: 'dining_room_3d',
  cafe: 'cafe_interior_3d',
  village_path: 'village_path_exterior_3d',
  village_3d: 'village_path_exterior_3d',
  lake_3d: 'lake_shore',
  lakeside_3d: 'lake_shore',
  lakeside: 'lake_shore',
  cottage_3d: 'cottage_fireplace_3d',
  cafe_3d: 'cafe_interior_3d',
  hospital_3d: 'hospital_room_3d',
  stadium_3d: 'football_stadium_3d',
  lab_3d: 'science_lab_3d',
  forest_3d: 'forest_meadow_3d',
  ocean_3d: 'ocean_abyss_3d',
  workshop_3d: 'historic_workshop_3d',
  arena_3d: 'ancient_arena_3d',
  museum_3d: 'museum_gallery_3d',
  mansion_3d: 'luxury_mansion_3d'
});

const VALID_SET_DRESSING_IDS = new Set([
  'stadium_grandstands_crowd',
  'goal_post_net',
  'city_skyline_lit',
  'neighborhood_street_houses',
  'luxury_gallery_interior',
  'mountain_peaks_vista',
  'ancient_pillars_ruins',
  'dense_forest_canopy',
  'bookshelf_study_wall',
  'trophy_cabinet_wall',
  'sci_fi_holo_panels',
  'cafe_bistro_decor',
  'hospital_medical_bay',
  'crowd_silhouettes_cheering',
  'floating_celestial_planets',
  'ocean_coral_reef',
  'workshop_tools_wall',
  'market_stalls_awnings',
  'locker_room_lockers',
  'dramatic_stage_spotlights',
  'luxury_showroom_vitrine'
]);

const DEFAULT_SET_DRESSING_BY_WORLD = Object.freeze({
  cozy_living_room_3d: ['bookshelf_study_wall', 'neighborhood_street_houses'],
  dining_room_3d: ['bookshelf_study_wall', 'cafe_bistro_decor'],
  bedroom_night_3d: ['bookshelf_study_wall', 'city_skyline_lit'],
  cafe_interior_3d: ['cafe_bistro_decor', 'neighborhood_street_houses'],
  city_street_park_3d: ['neighborhood_street_houses', 'city_skyline_lit'],
  apartment_curb_3d: ['neighborhood_street_houses', 'city_skyline_lit'],
  balcony_facade_3d: ['neighborhood_street_houses', 'city_skyline_lit'],
  village_path_exterior_3d: ['mountain_peaks_vista', 'market_stalls_awnings'],
  cottage_fireplace_3d: ['bookshelf_study_wall', 'workshop_tools_wall'],
  forest_meadow_3d: ['dense_forest_canopy', 'mountain_peaks_vista'],
  historic_workshop_3d: ['workshop_tools_wall', 'bookshelf_study_wall'],
  ancient_arena_3d: ['ancient_pillars_ruins', 'crowd_silhouettes_cheering'],
  great_wall_mountains_3d: ['mountain_peaks_vista', 'ancient_pillars_ruins'],
  science_lab_3d: ['sci_fi_holo_panels', 'bookshelf_study_wall'],
  hospital_room_3d: ['hospital_medical_bay', 'bookshelf_study_wall'],
  brain_neural_tunnel_3d: ['sci_fi_holo_panels', 'dramatic_stage_spotlights'],
  space_cosmos_3d: ['floating_celestial_planets', 'sci_fi_holo_panels'],
  ocean_abyss_3d: ['ocean_coral_reef', 'mountain_peaks_vista'],
  football_stadium_3d: ['stadium_grandstands_crowd', 'goal_post_net'],
  luxury_mansion_3d: ['luxury_gallery_interior', 'luxury_showroom_vitrine'],
  bank_vault_3d: ['luxury_gallery_interior', 'dramatic_stage_spotlights'],
  museum_gallery_3d: ['luxury_gallery_interior', 'ancient_pillars_ruins'],
  stormy_skyline_3d: ['city_skyline_lit', 'dramatic_stage_spotlights'],
  modern_studio_3d: ['dramatic_stage_spotlights', 'bookshelf_study_wall'],
  factory_floor_3d: ['workshop_tools_wall', 'dramatic_stage_spotlights'],
  rooftop_hero_3d: ['city_skyline_lit', 'mountain_peaks_vista'],
  hologram_classroom_3d: ['sci_fi_holo_panels', 'bookshelf_study_wall'],
  crystal_observatory_3d: ['floating_celestial_planets', 'sci_fi_holo_panels'],
  deep_space_signal_3d: ['floating_celestial_planets', 'sci_fi_holo_panels'],
  alien_balcony_3d: ['floating_celestial_planets', 'city_skyline_lit'],
  alien_plaza_3d: ['floating_celestial_planets', 'ancient_pillars_ruins'],
  airplane_cabin_3d: []
});

const CIVILIAN_OUTFITS_POOL = Object.freeze(['vest', 'apron', 'dress', 'jacket', 'tshirt']);
const CIVILIAN_COLORS_POOL = Object.freeze(['#B45309', '#0F766E', '#9F1239', '#334155', '#4D7C0F', '#1D4ED8', '#7C2D12']);
const VALID_HAIR_STYLES = new Set(['short', 'side_part', 'curly', 'bob', 'bun', 'twin_buns', 'spiky', 'long', 'ponytail', 'bald']);
const DEFAULT_HAIR_COLORS = Object.freeze(['#2B1F1B', '#4A2E1B', '#1F2937', '#78350F', '#92400E']);
const DEFAULT_HAIR_POOL = Object.freeze(['short', 'side_part', 'curly', 'spiky', 'bob', 'bun']);

function normalizeOutfitId(raw, isHistorical = false, isWarriorStory = false, isSoldierName = false, cid = '', civIdx = 0) {
  const low = String(raw || '').trim().toLowerCase();
  if (isHistorical && (low === 'robe_cape' || low === 'hoodie' || /hoca|hodja|scholar|bilge|derviş/i.test(String(cid || '')))) {
    return 'scholar_robe';
  }
  if (/^(villager_tunic|peasant_tunic|tunic|peasant_shirt|shirt|waistcoat)$/.test(low)) return 'vest';
  if (/^(villager_dress|peasant_dress|gown|skirt)$/.test(low)) return 'dress';
  if (/^(villager_robe|robe|kaftan|cloak|cape|robe_cape)$/.test(low)) return 'scholar_robe';
  if (/^(coat|overcoat|blazer|trench)$/.test(low)) return 'jacket';
  if (/^(business_suit|tuxedo)$/.test(low)) return 'suit';
  if (/^(doctor_coat|labcoat)$/.test(low)) return 'lab_coat';
  if (/^(armor|knight_armor|chainmail|tunic_armor)$/.test(low)) {
    return (isWarriorStory || isSoldierName) ? 'tunic_armor' : CIVILIAN_OUTFITS_POOL[civIdx % CIVILIAN_OUTFITS_POOL.length];
  }
  const valid = new Set(['scholar_robe', 'vest', 'apron', 'dress', 'jacket', 'suit', 'hoodie', 'tshirt', 'lab_coat', 'tunic_armor', 'explorer_vest', 'chef', 'uniform', 'jersey', 'cardigan']);
  if (valid.has(low)) return low;
  return isHistorical ? CIVILIAN_OUTFITS_POOL[civIdx % CIVILIAN_OUTFITS_POOL.length] : 'jacket';
}

function normalizeHeadwearId(raw) {
  const low = String(raw || '').trim().toLowerCase();
  if (!low || low === 'none' || low === 'no') return 'none';
  if (/^(felt_cap|wool_cap|peasant_cap|knit_cap|skullcap|beanie)$/.test(low)) return 'beanie';
  if (/^(baseball_cap|flat_cap|hat|cap)$/.test(low)) return 'cap';
  if (/^(straw_hat|sun_hat|fedora|cowboy_hat|explorer_hat)$/.test(low)) return 'explorer_hat';
  if (/^(scarf|veil|shawl|kerchief|headscarf)$/.test(low)) return 'headscarf';
  if (/^(sarık|sarik|turban)$/.test(low)) return 'turban';
  if (/^(fes|fez)$/.test(low)) return 'fez';
  const valid = new Set(['none', 'headband', 'beanie', 'cap', 'headscarf', 'iron_helmet', 'horned_helmet', 'crown', 'explorer_hat', 'beret', 'chef_hat', 'turban', 'police_cap', 'fez', 'bow']);
  return valid.has(low) ? low : 'none';
}

function normalizeExpressionId(raw) {
  const low = String(raw || '').trim().toLowerCase();
  if (/^(joyful|laughing|amused|cheerful|grinning|excited|delighted|happy|smile|smiling)$/.test(low)) return 'happy';
  if (/^(surprised|amazed|stunned|disbelief|astonished|shocked|gasp)$/.test(low)) return 'shocked';
  if (/^(furious|mad|frustrated|annoyed|angry|stern)$/.test(low)) return 'angry';
  if (/^(sad|scared|anxious|nervous|confused|worried|embarrassed)$/.test(low)) return 'worried';
  if (/^(curious|thinking|focused|serious|smug|proud|neutral)$/.test(low)) return low;
  return low || 'curious';
}

function normalizeHairStyle(raw, outfit = '', headwear = '', idx = 0, ageRole = '') {
  const low = String(raw || '').trim().toLowerCase();
  if (low === 'bald') return 'bald';
  if (VALID_HAIR_STYLES.has(low)) return low;
  if (String(ageRole || '').toLowerCase() === 'elder' && headwear === 'turban') return 'short';
  if (outfit === 'dress' || headwear === 'headscarf') return idx % 2 === 0 ? 'bob' : 'bun';
  return DEFAULT_HAIR_POOL[idx % DEFAULT_HAIR_POOL.length];
}

function normalizeSettingId(raw, isLake = false) {
  if (isLake) return 'lake_shore';
  const low = String(raw || '').trim().toLowerCase().replace(/[^a-z0-9_]/g, '');
  if (!low) return 'modern_studio_3d';
  if (VALID_WORLD_IDS.has(low)) return low;
  if (WORLD_ID_ALIASES[low]) return WORLD_ID_ALIASES[low];
  for (const [alias, target] of Object.entries(WORLD_ID_ALIASES)) {
    if (low.includes(alias.replace(/_3d$/, ''))) return target;
  }
  return 'modern_studio_3d';
}

function buildAutoActionBeats(actor, sceneText = '') {
  const basePose = String(actor && actor.pose || 'explain').trim().toLowerCase();
  const baseExpr = String(actor && actor.expression || 'curious').trim().toLowerCase();
  const held = actor && actor.heldItem ? String(actor.heldItem) : 'none';
  const lowText = String(sceneText || '').toLowerCase();
  const isSeated = basePose === 'sit' || basePose === 'laugh_sit' || basePose === 'lean_forward_sit';
  if (isSeated) {
    const startSeated = basePose === 'laugh_sit' ? 'sit' : basePose;
    const endSeated = /(kahkaha|gül|laugh|funny|smile)/i.test(lowText)
      ? 'laugh_sit'
      : (basePose === 'sit' ? 'lean_forward_sit' : basePose);
    const endExpr = (baseExpr === 'neutral' || !baseExpr)
      ? (endSeated === 'laugh_sit' ? 'happy' : 'curious')
      : baseExpr;
    return [
      { startPct: 0.0, pose: startSeated, expression: baseExpr || 'curious', heldItem: held },
      { startPct: 0.45, pose: endSeated, expression: endExpr, heldItem: held }
    ];
  }
  const startPose = (basePose === 'neutral' || basePose === 'idle' || basePose === 'stand')
    ? 'thinking'
    : (basePose === 'laugh_doubled_over' ? 'gasp_cover_mouth' : (basePose === 'facepalm' ? 'shrug_confused' : (basePose === 'cheer' ? 'explain' : 'explain')));
  const endPose = (basePose === 'neutral' || basePose === 'idle' || basePose === 'stand')
    ? (/(kahkaha|gül|laugh|funny|smile)/i.test(lowText) ? 'point_laugh' : (/(şaşır|shock|gasp|inan|disbelief)/i.test(lowText) ? 'gasp_cover_mouth' : 'explain'))
    : basePose;
  const endExpr = (baseExpr === 'neutral' || !baseExpr)
    ? (endPose === 'point_laugh' || endPose === 'laugh_doubled_over' || endPose === 'cheer' ? 'happy' : 'curious')
    : baseExpr;
  return [
    { startPct: 0.0, pose: CLEAR_HANDS_POSES.has(startPose) && held !== 'none' ? 'explain' : startPose, expression: 'curious', heldItem: held },
    { startPct: 0.45, pose: endPose, expression: endExpr, heldItem: CLEAR_HANDS_POSES.has(endPose) ? 'none' : held }
  ];
}

function resolveNicheVisualStyle(nicheId = '', hostAccount = '') {
  const n = String(nicheId || '').trim().toLowerCase();
  const a = String(hostAccount || '').trim().toLowerCase();
  return NICHE_VISUAL_STYLE_MAP[n] || NICHE_VISUAL_STYLE_MAP[a] || 'roblox_toy';
}

function inferWeatherFromText(text = '', mood = '') {
  const low = String(text || '').toLowerCase();
  if (/(storm|thunder|lightning|fırtına|şimşek|yıldırım)/i.test(low)) return 'storm';
  if (/(rain|drizzle|umbrella|yağmur|yağış|ıslan|şemsiye)/i.test(low)) return 'rain';
  if (/(snow|blizzard|winter|frost|kar\b|karlı|kış\b|don\b|buz)/i.test(low)) return 'snow';
  if (/(fog|mist|haze|sis\b|sisli|puslu)/i.test(low)) return 'fog';
  if (/(sunset|golden hour|dusk|gün batımı|akşamüstü|kızıl)/i.test(low)) return 'golden_sunset';
  // Ignore quoted/past-tense night mentions ("dün gece doğurdu", "last night") during daytime dialogue
  const strippedNightRef = low.replace(/(dün\s+gece|geçen\s+gece|önceki\s+gece|last\s+night|previous\s+night|yesterday\s+night)/gi, ' ');
  if (/(night|midnight|moon|lantern|gece|ay ışığı|fener|karanlık)/i.test(strippedNightRef)) return 'night_lantern';
  const m = String(mood || '').toLowerCase();
  if (m === 'golden' || m === 'sunset' || m === 'golden_hour') return 'golden_sunset';
  if (m === 'night' || m === 'starry_night') return 'night_lantern';
  if (m === 'storm' || m === 'stormy') return 'storm';
  if (m === 'rain' || m === 'rainy') return 'rain';
  if (m === 'snow') return 'snow';
  if (m === 'fog') return 'fog';
  return 'sunny';
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function unwrapJsonObject(val) {
  if (Array.isArray(val)) {
    return val.find((x) => x && typeof x === 'object' && !Array.isArray(x)) || {};
  }
  return (val && typeof val === 'object') ? val : {};
}

function normalizeActorRotationY(val, facing = '', allowFull360 = true) {
  const n = Number(val);
  if (!Number.isFinite(n)) {
    return (facing && FACING_PRESETS[String(facing).toLowerCase()] != null)
      ? FACING_PRESETS[String(facing).toLowerCase()]
      : 0;
  }
  // Gemini frequently outputs degrees (45, 90, 180, 220) instead of radians!
  let rad = Math.abs(n) > 6.5 ? (n * Math.PI) / 180 : n;
  while (rad > Math.PI) rad -= Math.PI * 2;
  while (rad < -Math.PI) rad += Math.PI * 2;
  if (allowFull360) return clamp(rad, -Math.PI, Math.PI);
  const allowBack = String(facing || '').toLowerCase() === 'back';
  return allowBack ? clamp(rad, -Math.PI, Math.PI) : clamp(rad, -1.15, 1.15);
}

function shortestAngleDiff(fromRad, toRad) {
  let d = (toRad - fromRad) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

function normalizeWordToken(w) {
  return String(w || '')
    .replace(/İ/g, 'i')
    .replace(/I/g, 'ı')
    .toLowerCase()
    .replace(/[^a-z0-9ğüşıöç]/g, '');
}

function resolveWorldPointForTarget(target, actor, actors = [], props = [], castMap = {}, settingId = '') {
  const key = String(target || '').trim().toLowerCase();
  if (!key) return null;
  const ax = Number(actor && actor.x) || 0;
  const az = Number(actor && actor.z) || 0;
  const isPlane = String(settingId || '').trim().toLowerCase() === 'airplane_cabin_3d';
  if (/^(lake|water|göl|gol|su|sea|ocean|deniz|river|nehir)$/.test(key)) return [ax, -2.8];
  if (/^(camera|front|kamera|izleyici)$/.test(key)) return [ax, 6.0];
  if (/^(back|away|arka)$/.test(key)) return [ax, isPlane ? 2.5 : -6.0];
  if (/^(profile_left|left|sol)$/.test(key)) return [ax - 4.0, az];
  if (/^(profile_right|right|sağ|sag)$/.test(key)) return [ax + 4.0, az];
  if (/^(away_left|front_left)$/.test(key)) return key === 'away_left' ? [ax - 2.4, isPlane ? az + 1.2 : az - 2.4] : [ax - 1.5, az + 3.2];
  if (/^(away_right|front_right)$/.test(key)) return key === 'away_right' ? [ax + 2.4, isPlane ? az + 1.2 : az - 2.4] : [ax + 1.5, az + 3.2];
  if (/^(window|pencere|cam)$/.test(key)) return isPlane ? [-1.55, 0.15] : [ax, -2.5];
  if (/^(door|kapı|kapi)$/.test(key)) return [ax, -2.5];
  const ai = findActorById({ actors }, target, castMap);
  if (ai >= 0 && actors[ai] !== actor) {
    return [Number(actors[ai].x) || 0, Number(actors[ai].z) || 0];
  }
  const pi = findPropById({ props }, target);
  if (pi >= 0) {
    return [Number(props[pi].x) || 0, Number(props[pi].z) || 0];
  }
  return null;
}

function findInwardTargetPoint(actor, actors = []) {
  const others = (Array.isArray(actors) ? actors : []).filter((a) => a && a !== actor);
  if (!others.length) return [0, 6.0];
  const lead = others[0];
  if (lead && lead !== actor && Number.isFinite(Number(lead.x)) && Number.isFinite(Number(lead.z))) {
    return [Number(lead.x), Number(lead.z)];
  }
  const sumX = others.reduce((s, a) => s + (Number(a.x) || 0), 0);
  const sumZ = others.reduce((s, a) => s + (Number(a.z) || 0), 0);
  return [sumX / others.length, sumZ / others.length];
}

function hasOuterTarget(side, ax, actor, actors = [], props = []) {
  const isLeft = side === 'left';
  const matchX = (x) => (isLeft ? x < ax - 0.18 : x > ax + 0.18);
  for (const other of (Array.isArray(actors) ? actors : [])) {
    if (!other || other === actor) continue;
    if (matchX(Number(other.x) || 0)) return true;
  }
  for (const p of (Array.isArray(props) ? props : [])) {
    if (!p) continue;
    const pidLow = String(p.id || '').toLowerCase();
    if (BACKDROP_TALL_PROP_IDS.has(pidLow)) continue;
    if (matchX(Number(p.x) || 0)) return true;
  }
  return false;
}

function resolveTargetOrientation(scene, castMap = {}) {
  const actors = Array.isArray(scene && scene.actors) ? scene.actors : [];
  const props = Array.isArray(scene && scene.props) ? scene.props : [];
  for (const act of actors) {
    if (!act || typeof act !== 'object') continue;
    const ax = Number(act.x) || 0;
    const az = Number(act.z) || 0;
    const rawFacing = String(act.facing || '').trim().toLowerCase();
    const rawBt = String(act.bodyTarget || '').trim().toLowerCase();
    const effectiveDir = rawBt || rawFacing;
    const pointsLeft = /^(profile_left|left|sol)$/.test(effectiveDir);
    const pointsRight = /^(profile_right|right|sağ|sag)$/.test(effectiveDir);
    const isLeftEdgeOutward = ax <= -0.30 && pointsLeft && !hasOuterTarget('left', ax, act, actors, props);
    const isRightEdgeOutward = ax >= 0.30 && pointsRight && !hasOuterTarget('right', ax, act, actors, props);

    if (isLeftEdgeOutward || isRightEdgeOutward) {
      const inwardPt = findInwardTargetPoint(act, actors);
      const dx = inwardPt[0] - ax;
      const dz = inwardPt[1] - az;
      if (Math.hypot(dx, dz) > 0.05) {
        act.rotationY = Number(Math.atan2(dx, dz).toFixed(3));
      } else {
        act.rotationY = isLeftEdgeOutward ? 0.85 : -0.85;
      }
      if (rawBt && /^(profile_left|profile_right|left|right|sol|sağ|sag)$/.test(rawBt)) {
        act.bodyTarget = '';
      }
      if (rawFacing && /^(profile_left|profile_right|left|right|sol|sağ|sag)$/.test(rawFacing)) {
        act.facing = isLeftEdgeOutward ? 'front_right' : 'front_left';
      }
      const rawLt = String(act.lookTarget || '').trim().toLowerCase();
      const ltOutward = !rawLt
        || (isLeftEdgeOutward && /^(profile_left|left|sol)$/.test(rawLt))
        || (isRightEdgeOutward && /^(profile_right|right|sağ|sag)$/.test(rawLt));
      if (ltOutward) {
        act.headTurnY = 0;
        act.lookOffset = [0, 0];
        if (rawLt) act.lookTarget = '';
      }
    } else {
      const bt = act.bodyTarget || (act.facing && !FACING_PRESETS[rawFacing] ? act.facing : '');
      if (bt) {
        const pt = resolveWorldPointForTarget(bt, act, actors, props, castMap, scene.setting || '');
        if (pt) {
          const dx = pt[0] - ax;
          const dz = pt[1] - az;
          if (Math.hypot(dx, dz) > 0.05) {
            act.rotationY = Number(Math.atan2(dx, dz).toFixed(3));
          }
        }
      }
    }
    const lt = act.lookTarget || '';
    if (lt) {
      const lpt = resolveWorldPointForTarget(lt, act, actors, props, castMap, scene.setting || '');
      if (lpt) {
        const dx = lpt[0] - ax;
        const dz = lpt[1] - az;
        if (Math.hypot(dx, dz) > 0.05) {
          const lookRad = Math.atan2(dx, dz);
          const diff = shortestAngleDiff(Number(act.rotationY) || 0, lookRad);
          act.headTurnY = Number(clamp(diff, -1.05, 1.05).toFixed(3));
          act.lookOffset = [Number(clamp(diff * 0.02, -0.024, 0.024).toFixed(4)), 0];
        }
      }
    }
  }
  return scene;
}

function solveInteractionContacts(scene, castMap = {}, isLake = false) {
  const actors = Array.isArray(scene && scene.actors) ? scene.actors : [];
  const interactions = Array.isArray(scene && scene.interactions) ? scene.interactions : [];
  const contactPairs = new Set();
  const minZ = isLake ? -0.62 : -0.65;

  for (const inter of interactions) {
    if (!inter || typeof inter !== 'object') continue;
    const type = String(inter.type || '').trim().toLowerCase();
    const ai = findActorById(scene, inter.actor, castMap);
    if (ai < 0) continue;
    const actor = actors[ai];

    if (type === 'arm_on_shoulder' || type === 'whisper_to' || type === 'lean_together') {
      const ti = findActorById(scene, inter.target, castMap);
      if (ti < 0 || ti === ai) continue;
      const target = actors[ti];
      const hand = String(inter.hand || 'left').toLowerCase() === 'right' ? 'right' : 'left';
      // Place actor cleanly beside target's shoulder in target's local orientation frame!
      const tRot = target.bodyTarget && /^(lake|water|göl|gol|su|back|away)$/i.test(String(target.bodyTarget))
        ? Math.PI
        : (Number(target.rotationY) || 0);
      const localRightX = Math.cos(tRot);
      const localRightZ = -Math.sin(tRot);
      // hand='left' uses actor's x=-0.33 arm reaching outward (-X), so stand on target's +X local side
      const sideSign = hand === 'left' ? 1 : -1;
      actor.x = Number(clamp((Number(target.x) || 0) + localRightX * sideSign * 0.56, -1.22, 1.22).toFixed(2));
      actor.z = Number(clamp((Number(target.z) || 0) + localRightZ * sideSign * 0.56, minZ, 0.68).toFixed(2));
      if (type === 'arm_on_shoulder' && target.bodyTarget) {
        actor.bodyTarget = String(target.bodyTarget);
      }
      if (hand === 'left') {
        actor.leftArmPose = 'arm_on_neighbor_outward';
        actor.leftHandItem = 'none';
      } else {
        actor.rightArmPose = 'arm_on_neighbor_outward';
        actor.rightHandItem = 'none';
      }
      if (!actor.lookTarget) actor.lookTarget = target.castId;
      const key = ai < ti ? `${ai}:${ti}` : `${ti}:${ai}`;
      contactPairs.add(key);
    } else if (type === 'pour_into' || type === 'pour_stream') {
      const srcHand = String(inter.sourceHand || 'left').toLowerCase() === 'right' ? 'right' : 'left';
      const toolHand = String(inter.toolHand || 'right').toLowerCase() === 'left' ? 'left' : 'right';
      if (srcHand === 'left') {
        if (!actor.leftHandItem || actor.leftHandItem === 'none') actor.leftHandItem = 'yogurt_bowl';
        if (!actor.leftArmPose) actor.leftArmPose = 'hold_bowl_front';
      } else {
        if (!actor.rightHandItem || actor.rightHandItem === 'none') actor.rightHandItem = 'yogurt_bowl';
        if (!actor.rightArmPose) actor.rightArmPose = 'hold_bowl_front';
      }
      if (toolHand === 'right') {
        if (!actor.rightHandItem || actor.rightHandItem === 'none') actor.rightHandItem = 'ladle';
        actor.rightArmPose = 'scoop_and_pour';
      } else {
        if (!actor.leftHandItem || actor.leftHandItem === 'none') actor.leftHandItem = 'ladle';
        actor.leftArmPose = 'scoop_and_pour';
      }
      if (inter.target && !actor.bodyTarget) actor.bodyTarget = String(inter.target);
    }
  }
  return contactPairs;
}

function resolveDialogueWindows(scene, shotWords = []) {
  const actors = Array.isArray(scene && scene.actors) ? scene.actors : [];
  const words = Array.isArray(shotWords) ? shotWords : [];
  let anyMatched = false;

  for (const act of actors) {
    if (!act || typeof act !== 'object') continue;
    const quote = String(act.dialogueQuote || (act.speechCue && act.speechCue.quoteWords) || '').trim();
    if (!quote) {
      act.dialogueWindow = null;
      continue;
    }
    const qTokens = quote.split(/\s+/).map(normalizeWordToken).filter(Boolean);
    if (!qTokens.length || !words.length) {
      act.dialogueWindow = [0.2, 3.2];
      act.talking = true;
      anyMatched = true;
      continue;
    }
    const wTokens = words.map((w) => normalizeWordToken(w && w.word));
    let bestStart = -1;
    let bestScore = 0;
    for (let i = 0; i < wTokens.length; i++) {
      let score = 0;
      for (let j = 0; j < qTokens.length && i + j < wTokens.length; j++) {
        if (wTokens[i + j] === qTokens[j] || (qTokens[j].length >= 4 && wTokens[i + j].startsWith(qTokens[j].slice(0, 4)))) {
          score += 1;
        }
      }
      if (score > bestScore) {
        bestScore = score;
        bestStart = i;
      }
    }
    if (bestStart >= 0 && bestScore >= Math.max(1, Math.floor(qTokens.length * 0.4))) {
      const endIdx = Math.min(wTokens.length - 1, bestStart + qTokens.length - 1);
      const t0 = Number(words[bestStart].start) || 0;
      const t1 = Number(words[endIdx].end) || (t0 + 1.8);
      act.dialogueWindow = [Number(t0.toFixed(2)), Number(Math.max(t0 + 0.4, t1).toFixed(2))];
      act.talking = true;
      anyMatched = true;
    }
  }
  if (anyMatched) {
    for (const act of actors) {
      if (!act.dialogueWindow) act.talking = false;
    }
  }
  return scene;
}

function getFfmpegExe(ffmpegBin = 'ffmpeg') {
  if (ffmpegBin && ffmpegBin !== 'ffmpeg' && fs.existsSync(ffmpegBin)) return ffmpegBin;
  try {
    const stat = require('ffmpeg-static');
    if (stat && fs.existsSync(stat)) return stat;
  } catch {}
  return ffmpegBin || 'ffmpeg';
}

function sanitizeMoodValue(raw, fallback = 'bright_day') {
  const s = String(raw || '').trim();
  if (!s) return fallback;
  const first = s.split('|')[0].trim().toLowerCase();
  return first || fallback;
}

function resolveCastKey(castMap, rawId, sceneActors = []) {
  const keys = Object.keys(castMap && typeof castMap === 'object' ? castMap : {});
  if (!keys.length) return '';
  const target = String(rawId || '').trim();
  if (!target) return '';
  const low = target.toLowerCase();

  let found = keys.find((k) => k === target);
  if (found) return found;
  found = keys.find((k) => k.toLowerCase() === low);
  if (found) return found;
  found = keys.find((k) => {
    const lk = k.toLowerCase();
    return lk.includes(low) || low.includes(lk);
  });
  if (found) return found;

  // Canonical scholar / hero / Hoca aliases
  if (/^(hoca|hodja|nasreddin|nasrettin|scholar|bilge|hero|host|main|protagonist|nasreddin_hoca|nasrettin_hoca)$/.test(low) || /(hoca|hodja|nasreddin|nasrettin)/.test(low)) {
    found = keys.find((k) => /(hoca|hodja|nasreddin|nasrettin|scholar|bilge|hero|host)/i.test(k));
    return found || keys[0];
  }

  // Villager / crowd / numbered bystander aliases
  const villMatch = low.match(/^(?:villager|villagers|koylu|köylü|crowd|person|bystander|man|woman|friend|guest)_?(\d*)$/);
  if (villMatch) {
    const idx = villMatch[1] ? Math.max(0, Number(villMatch[1]) - 1) : 0;
    const villagers = keys.filter((k) => /(villager|koylu|köylü|crowd|guest|bystander|man|woman|friend)/i.test(k));
    if (villagers.length) return villagers[idx % villagers.length];
    const nonLead = keys.slice(1);
    if (nonLead.length) return nonLead[idx % nonLead.length];
    return keys[0];
  }

  // Fallback: match against existing actor castIds in the scene
  for (const a of (Array.isArray(sceneActors) ? sceneActors : [])) {
    const acid = String(a && a.castId || '').toLowerCase();
    if (acid && (acid.includes(low) || low.includes(acid))) return a.castId;
  }
  return '';
}

function findActorById(scene, castId, castMap = null) {
  const list = Array.isArray(scene && scene.actors) ? scene.actors : [];
  if (!castId || !list.length) return -1;
  const target = String(castId).trim();
  const low = target.toLowerCase();
  let idx = list.findIndex((a) => String(a && a.castId || '') === target);
  if (idx >= 0) return idx;
  idx = list.findIndex((a) => String(a && a.castId || '').toLowerCase() === low);
  if (idx >= 0) return idx;
  idx = list.findIndex((a) => {
    const cid = String(a && a.castId || '').toLowerCase();
    return cid && (cid.includes(low) || low.includes(cid));
  });
  if (idx >= 0) return idx;
  if (castMap && typeof castMap === 'object') {
    const resolved = resolveCastKey(castMap, castId, list);
    if (resolved) {
      idx = list.findIndex((a) => String(a && a.castId || '') === resolved);
      if (idx >= 0) return idx;
    }
  }
  return -1;
}

function findPropById(scene, propId) {
  const list = Array.isArray(scene && scene.props) ? scene.props : [];
  if (!propId || !list.length) return -1;
  const target = String(propId).trim();
  const low = target.toLowerCase();
  let idx = list.findIndex((p) => String(p && p.id || '') === target);
  if (idx >= 0) return idx;
  idx = list.findIndex((p) => String(p && p.id || '').toLowerCase() === low);
  if (idx >= 0) return idx;
  idx = list.findIndex((p) => {
    const pid = String(p && p.id || '').toLowerCase();
    return pid && (pid.includes(low) || low.includes(pid));
  });
  return idx;
}

function resolveActorCoords(act) {
  const slot = act && act.slot ? String(act.slot).trim().toLowerCase() : '';
  const slotPt = SLOT_COORDS[slot] || null;
  let x = (act && act.x != null && Number.isFinite(Number(act.x)))
    ? Number(act.x)
    : (act && Array.isArray(act.position) && Number.isFinite(Number(act.position[0])) ? Number(act.position[0]) : (slotPt ? slotPt[0] : 0));
  let z = (act && act.z != null && Number.isFinite(Number(act.z)))
    ? Number(act.z)
    : (act && Array.isArray(act.position) && Number.isFinite(Number(act.position[2])) ? Number(act.position[2]) : (slotPt ? slotPt[1] : 0));
  return { x, z };
}

function solveActorLayout(actors = [], isLake = false, contactPairs = null) {
  const list = (Array.isArray(actors) ? actors : []).slice(0, 4).map((a, idx) => {
    const { x, z } = resolveActorCoords(a);
    const minZ = isLake ? -0.62 : -0.65;
    const allow360 = Boolean(a.bodyTarget) || String(a.facing || '').toLowerCase() === 'back';
    const rotY = (a.rotationY != null && Number.isFinite(Number(a.rotationY)))
      ? normalizeActorRotationY(a.rotationY, a.facing, allow360)
      : normalizeActorRotationY(undefined, a.facing, allow360);
    return {
      ...a,
      x: clamp(x, -1.22, 1.22),
      z: clamp(z, minZ, 0.72),
      rotationY: rotY,
      _origIdx: idx
    };
  });

  if (list.length <= 1) return list.map(({ _origIdx, ...rest }) => rest);

  const safeContacts = contactPairs instanceof Set ? contactPairs : new Set();
  const minGap = list.length >= 4 ? 0.72 : (list.length === 3 ? 0.96 : 1.05);
  const minVisualXGap = list.length >= 4 ? 0.56 : 0.62;
  let hasCollision = false;
  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++) {
      const pKey = i < j ? `${i}:${j}` : `${j}:${i}`;
      if (safeContacts.has(pKey)) continue;
      const dx = Math.abs(list[i].x - list[j].x);
      const dz = Math.abs(list[i].z - list[j].z);
      if ((dx < minGap && dz < 0.75) || dx < minVisualXGap) {
        hasCollision = true;
        break;
      }
    }
    if (hasCollision) break;
  }

  if (hasCollision && safeContacts.size === 0) {
    const sorted = list.slice().sort((a, b) => a.x - b.x || a._origIdx - b._origIdx);
    const span = Math.min(2.38, minGap * (sorted.length - 1));
    const startX = -span / 2;
    const stepX = sorted.length > 1 ? span / (sorted.length - 1) : 0;
    sorted.forEach((act, idx) => {
      act.x = Number((startX + idx * stepX).toFixed(2));
      // Subtle Z-staggering keeps center characters clear of outer shoulders
      const stagger = sorted.length >= 3
        ? (idx % 2 === 0 ? 0.30 : -0.22)
        : (idx === 0 ? 0.14 : 0.10);
      act.z = Number(clamp(stagger, isLake ? -0.58 : -0.60, 0.62).toFixed(2));
      // Face gently inward so ensemble looks alive
      if (Math.abs(act.rotationY) < 0.01) {
        act.rotationY = act.x < -0.25 ? 0.35 : (act.x > 0.25 ? -0.35 : 0);
      }
    });
    return sorted.map(({ _origIdx, ...rest }) => rest);
  }

  if (hasCollision && safeContacts.size > 0) {
    const contactIdxSet = new Set();
    for (const pKey of safeContacts) {
      const [aStr, bStr] = String(pKey).split(':');
      contactIdxSet.add(Number(aStr));
      contactIdxSet.add(Number(bStr));
    }
    const placedXs = list.filter((_, i) => contactIdxSet.has(i)).map((a) => a.x);
    for (let i = 0; i < list.length; i++) {
      if (contactIdxSet.has(i)) continue;
      const tooClose = placedXs.some((px) => Math.abs(list[i].x - px) < minVisualXGap);
      if (tooClose) {
        let bestX = list[i].x;
        let bestClearance = -1;
        for (let cx = -1.18; cx <= 1.181; cx += 0.06) {
          const clearance = placedXs.length
            ? Math.min(...placedXs.map((px) => Math.abs(cx - px)))
            : 2.0;
          if (clearance > bestClearance || (Math.abs(clearance - bestClearance) < 0.01 && Math.abs(cx - list[i].x) < Math.abs(bestX - list[i].x))) {
            bestClearance = clearance;
            bestX = cx;
          }
        }
        list[i].x = Number(clamp(bestX, -1.18, 1.18).toFixed(2));
      }
      placedXs.push(list[i].x);
    }
  }

  return list.map(({ _origIdx, ...rest }) => rest);
}

const BACKDROP_TALL_PROP_IDS = new Set([
  'tree_pine',
  'tree_oak',
  'tree_cluster',
  'anatolian_cottage',
  'suburban_house',
  'castle_gate',
  'village_windmill'
]);

function solvePropLayout(props = [], actors = [], isLake = false) {
  const safeProps = (Array.isArray(props) ? props : []).slice(0, 14);
  const hasTable = safeProps.some((p) => p && TABLE_SUPPORT_IDS.has(String(p.id || '').toLowerCase()));

  return safeProps.map((raw, idx) => {
    const p = { ...raw };
    const pidLow = String(p.id || '').toLowerCase();
    const isBackdropProp = BACKDROP_TALL_PROP_IDS.has(pidLow) || Boolean(p.fromEnvironmentSpec);
    const slotPt = p.slot && SLOT_COORDS[String(p.slot).toLowerCase()] ? SLOT_COORDS[String(p.slot).toLowerCase()] : null;
    let x = (p.x != null && Number.isFinite(Number(p.x)))
      ? Number(p.x)
      : (Array.isArray(p.position) && Number.isFinite(Number(p.position[0])) ? Number(p.position[0]) : (slotPt ? slotPt[0] : (idx === 0 ? 0.52 : -0.52)));
    let z = (p.z != null && Number.isFinite(Number(p.z)))
      ? Number(p.z)
      : (Array.isArray(p.position) && Number.isFinite(Number(p.position[2])) ? Number(p.position[2]) : (slotPt ? slotPt[1] : 0.42));

    // Locked seat directly underneath a seated actor — never nudge away!
    if (p.attachedToActorSeat === true) {
      return {
        ...p,
        x: Number(x.toFixed(2)),
        z: Number(z.toFixed(2)),
        surface: 'ground',
        scale: clamp(Number(p.scale) || 1.0, 0.35, 1.8)
      };
    }

    let surface = String(p.surface || p.placement || 'ground').toLowerCase();
    if (surface === 'wall') {
      return {
        ...p,
        x: Number(clamp(x, -1.85, 1.85).toFixed(2)),
        z: Number((p.z != null && Number.isFinite(Number(p.z)) ? Number(p.z) : -2.75).toFixed(2)),
        surface: 'wall',
        scale: clamp(Number(p.scale) || 1.0, 0.35, 1.8)
      };
    }
    if ((surface === 'table' || surface === 'tabletop') && !hasTable) {
      surface = 'ground';
    }
    if (isBackdropProp) {
      // Tall backdrop props (trees/houses/gates/environmentSpec) ALWAYS stay behind actors!
      z = Math.min(-1.15, z);
      if (Math.abs(x) < 0.85) x = x < 0 ? -1.18 : 1.18;
      x = clamp(x, -1.85, 1.85);
      p.x = Number(x.toFixed(2));
      p.z = Number(z.toFixed(2));
      p.surface = 'ground';
      p.scale = clamp(Number(p.scale) || 1.0, 0.35, 1.8);
      return p;
    }
    if (isLake && surface !== 'floating') {
      z = Math.max(-0.42, z);
    }

    // Nudge prop clear of every grounded actor (prefer stepping slightly forward so bowls stay visible!)
    if (surface === 'ground') {
      for (let pass = 0; pass < 4; pass++) {
        let hit = false;
        for (const a of actors) {
          const dx = x - a.x;
          const dz = z - a.z;
          const dist = Math.hypot(dx, dz);
          if (dist < 0.62) {
            hit = true;
            if (z < 0.68) {
              z += 0.36;
            } else {
              x += dx >= 0 ? 0.42 : -0.42;
            }
          }
        }
        if (!hit) break;
      }
      x = clamp(x, -1.35, 1.35);
      z = clamp(z, isLake ? -0.42 : -0.85, 0.92);
    }

    p.x = Number(x.toFixed(2));
    p.z = Number(z.toFixed(2));
    p.surface = surface;
    p.scale = clamp(Number(p.scale) || 1.0, 0.35, 1.8);
    return p;
  });
}

function solvePortraitCamera(scene) {
  const camIn = (scene.camera && typeof scene.camera === 'object') ? scene.camera : {};
  const shotName = SHOT_PRESETS[camIn.shot] ? camIn.shot : (scene.actors.length >= 3 ? 'wide_group' : (scene.actors.length === 2 ? 'medium_two' : 'closeup_hero'));
  const preset = SHOT_PRESETS[shotName];
  const fov = clamp(Number(camIn.fov) || preset.fov, 38, 56);
  const zoomAdjust = Number(camIn.zoomAdjust) || 0;
  const motion = String(camIn.motion || 'push_in').toLowerCase();

  let minX = 0;
  let maxX = 0;
  let minZ = 0;
  let maxZ = 0;
  const pts = [];
  for (const a of (scene.actors || [])) pts.push({ x: a.x, z: a.z });
  for (const p of (scene.props || [])) {
    if (p.surface !== 'floating') pts.push({ x: p.x, z: p.z });
  }
  if (pts.length) {
    minX = Math.min(...pts.map((t) => t.x));
    maxX = Math.max(...pts.map((t) => t.x));
    minZ = Math.min(...pts.map((t) => t.z));
    maxZ = Math.max(...pts.map((t) => t.z));
  }
  let centerX = clamp((minX + maxX) * 0.5, -0.45, 0.45);
  if (camIn.focusActor) {
    const focusKey = String(camIn.focusActor).trim().toLowerCase();
    const focused = (scene.actors || []).find((a) => a && String(a.castId || '').toLowerCase() === focusKey);
    if (focused) {
      centerX = shotName === 'closeup_dialogue' || shotName === 'closeup_hero'
        ? clamp(Number(focused.x) || 0, -0.95, 0.95)
        : clamp(centerX * 0.55 + (Number(focused.x) || 0) * 0.45, -0.65, 0.65);
    }
  }
  const aspect = 9 / 16;
  const tanHalfV = Math.tan((fov * Math.PI) / 360);
  const halfSpan = Math.max(Math.abs(minX - centerX), Math.abs(maxX - centerX)) + 0.72;
  const minSafeZ = maxZ + halfSpan / Math.max(0.18, tanHalfV * aspect);

  let baseDist = Math.max(preset.dist, scene.actors.length >= 2 ? minSafeZ : 3.4) + zoomAdjust;
  baseDist = clamp(baseDist, 3.0, 8.2);
  if (scene.actors.length >= 2 && baseDist < minSafeZ) {
    baseDist = clamp(minSafeZ, 3.0, 8.2);
  }

  const angleOffX = Number(preset.angleOffsetX) || 0;
  // Cinema auto-side: whenever ANY actor faces AWAY (-Z, e.g. toward the lake), swing onto a scenic 3/4 side-diagonal
  // angle so faces, dual hands, pouring stream, lake, and villagers are ALL clearly visible instead of staring at backs!
  const anyBackFacing = (scene.actors || []).some((a) => Math.abs(Number(a.rotationY) || 0) > 2.0);
  const sideSign = centerX >= 0 ? -1 : 1;
  let startPos = [centerX + angleOffX, preset.y, baseDist + 0.45];
  let endPos = [centerX + angleOffX * 0.72, preset.y - 0.10, Math.max(scene.actors.length >= 2 ? minSafeZ : 3.0, baseDist - 0.55)];
  const startLook = [centerX, preset.lookY, (minZ + maxZ) * 0.25];
  const endLook = [centerX, preset.lookY + 0.04, (minZ + maxZ) * 0.25];

  const isIndoorRoom = INDOOR_WALL_WORLD_RE.test(String(scene.setting || ''));
  if (anyBackFacing && scene.setting === 'lake_shore') {
    const diagX = centerX + sideSign * 2.95;
    startPos = [diagX, 1.98, Math.max(2.6, Math.min(4.8, baseDist * 0.62))];
    endPos = [diagX - sideSign * 0.75, 1.88, Math.max(2.2, Math.min(4.2, baseDist * 0.52))];
  } else if (anyBackFacing && !isIndoorRoom && (shotName === 'three_quarter_action' || shotName === 'side_two_shot')) {
    startPos = [centerX - 2.95, 1.98, -3.95];
    endPos = [centerX - 2.25, 1.88, -3.35];
  } else if (motion === 'pull_out') {
    startPos = [centerX + angleOffX * 0.80, preset.y - 0.08, Math.max(scene.actors.length >= 2 ? minSafeZ : 3.0, baseDist - 0.45)];
    endPos = [centerX + angleOffX * 1.1, preset.y + 0.16, clamp(baseDist + 0.65, 3.4, 8.6)];
  } else if (motion === 'pan_left') {
    startPos = [centerX + angleOffX + 0.65, preset.y, baseDist + 0.15];
    endPos = [centerX + angleOffX - 0.65, preset.y - 0.06, Math.max(scene.actors.length >= 2 ? minSafeZ : 3.0, baseDist - 0.20)];
  } else if (motion === 'pan_right') {
    startPos = [centerX + angleOffX - 0.65, preset.y, baseDist + 0.15];
    endPos = [centerX + angleOffX + 0.65, preset.y - 0.06, Math.max(scene.actors.length >= 2 ? minSafeZ : 3.0, baseDist - 0.20)];
  } else if (motion === 'orbit_left' || motion === 'orbit_right' || motion === 'crane_up') {
    const dir = motion === 'orbit_right' ? -1 : 1;
    startPos = [centerX + angleOffX + dir * 0.45, preset.y, baseDist + 0.25];
    endPos = [centerX + angleOffX - dir * 0.45, preset.y - 0.08, Math.max(scene.actors.length >= 2 ? minSafeZ : 3.0, baseDist - 0.45)];
  } else if (motion === 'static') {
    // Keep scenes alive with clear smooth dolly push_in instead of frozen camera
    startPos = [centerX + angleOffX, preset.y + 0.04, baseDist + 0.35];
    endPos = [centerX + angleOffX, preset.y - 0.06, Math.max(scene.actors.length >= 2 ? minSafeZ : 3.0, baseDist - 0.45)];
  }

  // Indoor Front-Side Camera Law: NEVER let camera slip behind interior back walls (e.g., z = -3.95)!
  if (isIndoorRoom && shotName !== 'macro_hand_action') {
    startPos[2] = Math.max(2.35, Number(startPos[2]) || 2.35);
    endPos[2] = Math.max(2.35, Number(endPos[2]) || 2.35);
  } else if (shotName === 'macro_hand_action') {
    const wallProp = (scene.props || []).find((p) => p && p.surface === 'wall') || null;
    const tx = wallProp ? (Number(wallProp.x) || 0) : centerX;
    const ty = wallProp ? (Number(wallProp.y) || 1.32) : 1.32;
    const tz = wallProp ? (Number(wallProp.z) || -2.75) : -2.75;
    startPos = [tx - 0.32, ty + 0.10, tz + 0.68];
    endPos = [tx - 0.26, ty + 0.07, tz + 0.56];
    startLook[0] = tx - 0.02; startLook[1] = ty - 0.01; startLook[2] = tz;
    endLook[0] = tx - 0.02; endLook[1] = ty - 0.01; endLook[2] = tz;
  }

  return {
    shot: shotName,
    motion: motion === 'static' ? 'push_in' : motion,
    focusActor: camIn.focusActor ? String(camIn.focusActor) : '',
    fov,
    zoomAdjust: Number(zoomAdjust.toFixed(2)),
    startPos: startPos.map((n) => Number(n.toFixed(2))),
    endPos: endPos.map((n) => Number(n.toFixed(2))),
    startLook: startLook.map((n) => Number(n.toFixed(2))),
    endLook: endLook.map((n) => Number(n.toFixed(2)))
  };
}

/**
 * Role 2 — Deterministic Site Tidy & Mathematical Layout Solver (0 API calls!).
 */
function tidyAndSolveBlueprint(rawBlueprint, opts = {}) {
  const bp = unwrapJsonObject(JSON.parse(JSON.stringify(rawBlueprint || {})));
  const topic = opts.topic || bp.topic || '';
  const timedScenes = Array.isArray(opts.timedScenes) ? opts.timedScenes : [];
  const allText = `${topic} ${bp.era || ''} ${timedScenes.map((s) => s.text || '').join(' ')}`;
  const isHistorical = Boolean(bp.isHistorical) || world3dDirector.isHistoricalOrFolkTopic(allText);
  const isLakesideStory = /göl|lake|aksehir|akşehir|maya|lakeside/i.test(allText);

  bp.isHistorical = isHistorical;
  bp.lang = String(opts.lang || bp.lang || 'en').toLowerCase() === 'tr' ? 'tr' : 'en';
  bp.era = String(bp.era || (isHistorical ? 'historical_folk' : 'modern_everyday'));
  bp.visualStyle = String(opts.visualStyle || bp.visualStyle || resolveNicheVisualStyle(opts.nicheId, opts.hostAccount));
  bp.musicMood = inferSmartMusicMood({
    explicitMood: bp.musicMood,
    isHistorical,
    nicheId: opts.nicheId,
    hostAccount: opts.hostAccount,
    allText
  });
  bp.customBlueprints = bp.customBlueprints && typeof bp.customBlueprints === 'object' ? bp.customBlueprints : {};
  const installedGlbs = glbRegistry.listGlbAssets();
  const glbById = new Map(installedGlbs.map((g) => [String(g.id || '').toLowerCase(), g]));

  // Tidy cast costumes, headwear, hair & era accuracy (NEVER dress civilians/villagers in tunic_armor or leave unknown IDs!)
  const isWarriorStory = /\b(knight|viking|warrior|soldier|gladiator|roman\s+army|spartan|battle|sword|armor|armour|şövalye|asker|savaş|gladyatör)\b/i.test(allText);
  const cast = bp.cast && typeof bp.cast === 'object' ? bp.cast : {};
  let civIdx = 0;
  for (const [cid, specRaw] of Object.entries(cast)) {
    const spec = specRaw && typeof specRaw === 'object' ? { ...specRaw } : {};
    const isSoldierName = /(knight|soldier|warrior|guard|viking|gladiator|spartan|asker|sovalye|şövalye)/i.test(cid);
    const origOutfit = String(spec.outfit || '').toLowerCase();
    spec.outfit = normalizeOutfitId(spec.outfit, isHistorical, isWarriorStory, isSoldierName, cid, civIdx);
    if ((origOutfit === 'tunic_armor' || spec.outfit !== origOutfit) && !isWarriorStory && !isSoldierName) {
      if (!spec.topColor || /^#(64748b|475569|334155)$/i.test(String(spec.topColor))) {
        spec.topColor = CIVILIAN_COLORS_POOL[civIdx % CIVILIAN_COLORS_POOL.length];
      }
      civIdx += 1;
    }
    spec.headwear = normalizeHeadwearId(spec.headwear);
    if (spec.headwear === 'turban' && !spec.headwearColor) {
      spec.headwearColor = '#F8FAFC';
    }
    if (spec.headwear === 'headscarf' && (!spec.headwearColor || /^#f8fafc$|^#ffffff$/i.test(spec.headwearColor))) {
      spec.headwearColor = '#BE123C';
    }
    spec.hairStyle = normalizeHairStyle(spec.hairStyle, spec.outfit, spec.headwear, civIdx, spec.ageRole);
    if (!spec.hairColor) {
      spec.hairColor = String(spec.ageRole || '').toLowerCase() === 'elder'
        ? '#E5E7EB'
        : DEFAULT_HAIR_COLORS[civIdx % DEFAULT_HAIR_COLORS.length];
    }
    if (!spec.species || spec.species === 'human') {
      const sk = String(spec.skinColor || '').toUpperCase();
      if (/^#(EAB308|FACC15|FDE047|F59E0B|3B82F6|8B5CF6|EF4444)$/i.test(sk)) {
        spec.skinColor = '#EDBE9B';
      }
    }
    cast[cid] = spec;
  }
  bp.cast = cast;

  const rawScenes = Array.isArray(bp.scenes) ? bp.scenes.slice() : [];
  const castKeys = Object.keys(cast);
  const leadCastId = castKeys[0] || '';
  if (timedScenes.length && rawScenes.length < timedScenes.length) {
    const existingIdx = new Set(rawScenes.map((x, i) => Number(x && x.sceneIndex != null ? x.sceneIndex : i)));
    for (let i = 0; i < timedScenes.length; i++) {
      if (!existingIdx.has(i)) {
        const sText = String((timedScenes[i] && timedScenes[i].text) || '');
        const needsCrowd = /(köylü|köy\b|herkes|kalabalık|insanlar|villager|village|crowd|everyone)/i.test(sText);
        const isLaugh = /(kahkaha|gül|gülm|komik|funny|laugh|chuckle|smile)/i.test(sText);
        const isFrust = /(kız|bağır|sinir|şaşır|elini başına|shout|angry|frustrat|clutch)/i.test(sText);
        const needsBowl = /(yoğurt|kase|kâse|yogurt|bowl)/i.test(sText);
        const needsLadle = /(kaşık|ladle|spoon|maya)/i.test(sText);
        const desiredCast = needsCrowd ? castKeys.slice(0, 3) : (leadCastId ? [leadCastId] : []);
        const slotPlan = desiredCast.length >= 3
          ? ['center_mid', 'left_mid', 'right_mid']
          : (desiredCast.length === 2 ? ['left_mid', 'right_mid'] : ['center_mid']);
        const fallbackActors = desiredCast.map((cid, ci) => ({
          castId: cid,
          slot: slotPlan[ci] || 'center_mid',
          pose: isLaugh ? (ci === 0 ? 'cheer' : (ci === 1 ? 'laugh_doubled_over' : 'point_laugh')) : (isFrust ? (ci === 0 ? 'explain' : 'facepalm') : (ci === 0 ? 'explain' : 'thinking')),
          expression: isLaugh ? 'happy' : (isFrust ? 'angry' : 'curious'),
          heldItem: (ci === 0 && needsLadle) ? 'ladle' : 'none'
        }));
        const fallbackProps = needsBowl
          ? [{ id: 'clay_yogurt_bowl', slot: 'prop_front_center', surface: 'ground', scale: 1.15, fillLevel: 1.0, showSpoon: true }]
          : [];
        rawScenes.push({
          sceneIndex: i,
          setting: isLakesideStory ? 'lake_shore' : 'village_path_exterior_3d',
          mood: isLakesideStory ? 'bright_day' : 'warm_indoor',
          actors: fallbackActors,
          props: fallbackProps
        });
      }
    }
    rawScenes.sort((a, b) => (Number(a.sceneIndex) || 0) - (Number(b.sceneIndex) || 0));
  }
  // Compute dominant non-studio setting across the whole story so mid-story scenes never slip into dark TV studio!
  const settingCounts = new Map();
  for (const sRaw of rawScenes) {
    const normSt = normalizeSettingId(sRaw && sRaw.setting, false);
    if (normSt && normSt !== 'modern_studio_3d') {
      settingCounts.set(normSt, (settingCounts.get(normSt) || 0) + 1);
    }
  }
  let dominantStorySetting = '';
  let maxStCount = 0;
  for (const [st, cnt] of settingCounts.entries()) {
    if (cnt > maxStCount) { maxStCount = cnt; dominantStorySetting = st; }
  }
  if (!dominantStorySetting && /(uçak|ucak|kabin|pilot|airplane|aircraft|flight\s+cabin)/i.test(allText)) {
    dominantStorySetting = 'airplane_cabin_3d';
  }

  bp.scenes = rawScenes.map((sRaw, idx) => {
    const s = { ...sRaw, sceneIndex: Number(sRaw.sceneIndex != null ? sRaw.sceneIndex : idx) };
    const sceneText = (timedScenes[idx] && timedScenes[idx].text) || '';
    const isLake = s.setting === 'lake_shore'
      || (s.customEnv && s.customEnv.architecture === 'lake_shore_3d')
      || (isLakesideStory && /göl|lake|su|maya|kıyı|shore|kaşık/i.test(`${sceneText} ${s.setting || ''}`));

    if (isLake) {
      s.setting = 'lake_shore';
    } else if (!s.customEnv) {
      s.setting = normalizeSettingId(s.setting, false);
      const explicitStudio = /(stüdyo|studio|sahne ışığı|tv show|podcast)/i.test(sceneText);
      if (s.setting === 'modern_studio_3d' && dominantStorySetting && !explicitStudio) {
        s.setting = dominantStorySetting;
      }
    }
    s.mood = sanitizeMoodValue(s.mood, isLake ? 'bright_day' : 'warm_indoor');
    const rawWeather = String(s.weather || (s.effects && s.effects.weather) || '').trim().toLowerCase();
    s.weather = VALID_WEATHER_MODES.has(rawWeather) ? rawWeather : inferWeatherFromText(sceneText, s.mood);

    // Set dressing cleanup + auto-populate rich background modules (keep airplane_cabin_3d spotless!)
    let dressing = Array.isArray(s.setDressing)
      ? s.setDressing.map((m) => String(m || '').trim()).filter((m) => VALID_SET_DRESSING_IDS.has(m))
      : [];
    const isPlaneCabin = s.setting === 'airplane_cabin_3d';
    if (isPlaneCabin) {
      dressing = dressing.filter((m) => m !== 'dramatic_stage_spotlights' && m !== 'city_skyline_lit' && m !== 'bookshelf_study_wall');
    }
    if (isHistorical || isLake) {
      dressing = dressing.filter((m) => !/city_skyline_lit|dramatic_stage_spotlights|sci_fi_holo_panels|hospital_medical_bay|dense_forest_canopy/i.test(m));
    }
    if (!isLake && !isPlaneCabin && dressing.length === 0) {
      const fallbackMods = DEFAULT_SET_DRESSING_BY_WORLD[s.setting]
        || (isHistorical ? ['mountain_peaks_vista', 'market_stalls_awnings'] : ['bookshelf_study_wall', 'city_skyline_lit']);
      dressing = fallbackMods.filter((m) => VALID_SET_DRESSING_IDS.has(m));
      if (isHistorical) {
        dressing = dressing.filter((m) => !/city_skyline_lit|dramatic_stage_spotlights|sci_fi_holo_panels|hospital_medical_bay/i.test(m));
      }
    }
    s.setDressing = dressing;

    // Effects cleanup (keep yogurt swirl ripples strictly INSIDE water!)
    const eff = s.effects && typeof s.effects === 'object' ? { ...s.effects } : {};
    if (eff.yogurtRipple) {
      const rp = Array.isArray(eff.ripplePos) && eff.ripplePos.length >= 3 ? [...eff.ripplePos] : [0, 0.015, -2.15];
      rp[2] = Math.min(-1.95, Number(rp[2]) || -2.15);
      eff.ripplePos = rp;
    }
    s.effects = eff;

    // Compute surviving props FIRST so seating check accurately reflects real props in the scene
    const isYogurtStory = /(yoğurt|yogurt|maya)/i.test(allText);
    let rawProps = Array.isArray(s.props) ? s.props : [];
    if (isHistorical) {
      rawProps = rawProps.filter((p) => {
        const pid = String(p && p.id || '').toLowerCase();
        return pid && !MODERN_FORBIDDEN_PROPS.has(pid) && !(bp.forbiddenItems || []).some((f) => f && pid.includes(String(f).toLowerCase()));
      });
    }
    const hasSeating = SEATING_SETTING_RE.test(String(s.setting || ''))
      || rawProps.some((p) => p && SEATING_PROP_RE.test(String(p.id || '')));

    // Actors tidy + pipe-enum split + chairless sitting ban + expression normalization + intra-scene actionBeats, reachAction & moveTo safety clamping
    let actors = (Array.isArray(s.actors) ? s.actors : []).slice(0, 4).map((a) => {
      const ca = { ...a };
      ca.pose = splitPipePoseToken(ca.pose, 'neutral');
      if (isHistorical && ca.pose === 'send_beacon') ca.pose = 'point_up';
      if (!hasSeating) ca.pose = sanitizeChairlessPose(ca.pose, isLake, sceneText);
      ca.expression = normalizeExpressionId(ca.expression);
      if (CLEAR_HANDS_POSES.has(String(ca.pose || '').toLowerCase())) {
        ca.heldItem = 'none';
      }
      if (Array.isArray(ca.actionBeats) && ca.actionBeats.length) {
        const keepSeatedActor = /^(sit|laugh_sit|lean_forward_sit)$/i.test(String(ca.pose || ''))
          && !/(ayağa kalk|stand up|stands up|yerinden fırl)/i.test(sceneText);
        ca.actionBeats = ca.actionBeats
          .filter((b) => b && typeof b === 'object')
          .slice(0, 5)
          .map((b, bi) => {
            const bpPose = splitPipePoseToken(b.pose || ca.pose || 'explain', 'explain');
            let safePose = (isHistorical && bpPose === 'send_beacon') ? 'point_up' : bpPose;
            if (keepSeatedActor && (safePose === 'explain' || safePose === 'neutral' || safePose === 'thinking' || safePose === 'stand' || safePose === 'idle')) {
              safePose = 'lean_forward_sit';
            }
            if (!hasSeating) safePose = sanitizeChairlessPose(safePose, isLake, sceneText);
            const rawHeld = b.heldItem != null ? String(b.heldItem) : (ca.heldItem || 'none');
            return {
              ...b,
              startPct: clamp(Number(b.startPct != null ? b.startPct : bi * 0.42), 0, 0.94),
              pose: safePose,
              expression: normalizeExpressionId(b.expression || ca.expression || 'curious'),
              heldItem: CLEAR_HANDS_POSES.has(safePose) ? 'none' : rawHeld
            };
          })
          .sort((a1, b1) => a1.startPct - b1.startPct);
      }
      if (!Array.isArray(ca.actionBeats) || ca.actionBeats.length < 2) {
        ca.actionBeats = buildAutoActionBeats(ca, sceneText);
      }
      if (Array.isArray(ca.moveTo) && ca.moveTo.length >= 3) {
        const minZ = isLake ? -0.62 : -0.65;
        ca.moveTo = [
          Number(clamp(Number(ca.moveTo[0]) || 0, -1.18, 1.18).toFixed(2)),
          0,
          Number(clamp(Number(ca.moveTo[2]) || 0, minZ, 0.68).toFixed(2))
        ];
      }
      return ca;
    });
    // First normalize base coords, then solve close-contact interactions (shoulder touch / pour), 360° target orientation & word-level lip-sync!
    s.interactions = Array.isArray(s.interactions) ? s.interactions.slice(0, 6) : [];
    s.actors = actors;
    const contactPairs = solveInteractionContacts(s, cast, isLake);
    actors = solveActorLayout(s.actors, isLake, contactPairs);
    s.actors = actors;
    resolveTargetOrientation(s, cast);
    const shotWords = (timedScenes[idx] && Array.isArray(timedScenes[idx].words)) ? timedScenes[idx].words : [];
    resolveDialogueWindows(s, shotWords);

    // Guarantee EXACTLY 1 real 3D seat directly underneath EVERY seated actor (never accumulate duplicates or empty foreground seats!)
    const isPlaneSetting = String(s.setting || '').toLowerCase() === 'airplane_cabin_3d';
    const seatMatchRe = /(seat|chair|bench|sofa|stool|koltuk|sandalye|tabure)/i;
    const hasAnySeatedActor = (s.actors || []).some((a) => a && /^(sit|laugh_sit|lean_forward_sit)$/i.test(String(a.pose || '')));
    const effRawProps = hasAnySeatedActor
      ? rawProps.filter((p) => {
          if (!p) return false;
          if (p.attachedToActorSeat === true) return false;
          const pid = String(p.id || '').toLowerCase();
          if (/airplane_passenger_seat|airplane_passenger_row|airplane_passenger_seat_row/.test(pid)) {
            return false;
          }
          if (seatMatchRe.test(pid) && ((p.x == null && p.z == null) || (Number(p.z) > 0.45))) {
            return false;
          }
          return true;
        })
      : rawProps.slice();
    for (const actor of (s.actors || [])) {
      if (!actor || !/^(sit|laugh_sit|lean_forward_sit)$/i.test(String(actor.pose || ''))) continue;
      const ax = Number(actor.x) || 0;
      const az = Number(actor.z) || 0;
      const hasNearbySeat = effRawProps.some((p) => {
        if (!p || !seatMatchRe.test(String(p.id || ''))) return false;
        const px = p.x != null && Number.isFinite(Number(p.x)) ? Number(p.x) : 99;
        const pz = p.z != null && Number.isFinite(Number(p.z)) ? Number(p.z) : 99;
        return Math.hypot(px - ax, pz - az) <= 0.45;
      });
      if (!hasNearbySeat && effRawProps.length < 14) {
        if (isPlaneSetting) {
          if (!bp.customBlueprints.airplane_passenger_seat) {
            bp.customBlueprints.airplane_passenger_seat = assetForge.buildProceduralBlueprintForItem({
              id: 'airplane_passenger_seat',
              labelTr: 'Uçak Yolcu Koltuğu',
              mountSocket: 'ground'
            });
          }
          effRawProps.push({
            id: 'airplane_passenger_seat',
            labelTr: 'Uçak Yolcu Koltuğu',
            customKey: 'airplane_passenger_seat',
            x: ax,
            z: Number((az - 0.05).toFixed(2)),
            rotationY: Number(actor.rotationY) || 0,
            surface: 'ground',
            scale: 1.0,
            attachedToActorSeat: true
          });
        } else {
          effRawProps.push({
            id: 'chair_wood',
            labelTr: 'Ahşap Sandalye',
            glbFile: '/assets/3d/models/chair_wood.glb',
            targetHeight: 0.92,
            x: ax,
            z: Number((az - 0.05).toFixed(2)),
            rotationY: Number(actor.rotationY) || 0,
            surface: 'ground',
            scale: 1.0,
            attachedToActorSeat: true
          });
        }
      }
    }

    // Props tidy (upgrade empty food_bowl to creamy clay_yogurt_bowl on yogurt tales!)
    let props = solvePropLayout(effRawProps, actors, isLake).map((p) => {
      let pid = String(p && p.id || '').toLowerCase();
      if (isYogurtStory && (pid === 'food_bowl' || pid === 'bowl')) {
        const next = { ...p, id: 'clay_yogurt_bowl', fillLevel: 1.0, showSpoon: p.showSpoon !== false };
        delete next.glbFile;
        delete next.targetHeight;
        return next;
      }
      const matchedGlb = glbById.get(pid);
      if (matchedGlb && !p.glbFile) {
        return { ...p, glbFile: matchedGlb.publicPath, targetHeight: p.targetHeight || matchedGlb.targetHeight };
      }
      if (bp.customBlueprints && bp.customBlueprints[pid] && !p.customKey && !p.glbFile) {
        return { ...p, customKey: pid };
      }
      return p;
    });
    s.props = props;

    // Mathematical 9:16 portrait camera frustum solver (with consecutive shot variety!)
    s.camera = solvePortraitCamera(s);
    return s;
  });

  // Consecutive shot & motion variety pass so adjacent scenes never look like a static repeat
  const altShots = ['three_quarter_action', 'medium_two', 'side_two_shot', 'wide_group'];
  const altMotions = ['push_in', 'orbit_left', 'pan_right', 'pull_out', 'orbit_right', 'pan_left'];
  for (let i = 1; i < bp.scenes.length; i++) {
    const prevCam = bp.scenes[i - 1].camera;
    const curCam = bp.scenes[i].camera;
    if (prevCam && curCam && curCam.shot === prevCam.shot && curCam.shot === 'wide_group' && curCam.motion === prevCam.motion) {
      curCam.shot = altShots[i % (altShots.length - 1)];
      curCam.motion = altMotions[i % altMotions.length];
      bp.scenes[i].camera = solvePortraitCamera(bp.scenes[i]);
    }
  }

/**
 * Post-blocking seat synchronizer: ensures EVERY seated actor has EXACTLY 1 grounded seat
 * directly underneath their FINAL `(x, z)` coordinates (after theater preset blocking!).
 */
function syncSeatsUnderSeatedActors(bp = {}) {
  if (!bp || typeof bp !== 'object') return bp;
  bp.customBlueprints = bp.customBlueprints && typeof bp.customBlueprints === 'object' ? bp.customBlueprints : {};
  const seatRe = /(seat|chair|bench|sofa|stool|koltuk|sandalye|tabure)/i;
  for (const s of (Array.isArray(bp.scenes) ? bp.scenes : [])) {
    if (!s || typeof s !== 'object') continue;
    const isPlaneSetting = /airplane|cabin|uçak|ucak/i.test(String(s.setting || ''));
    const seatedActors = (Array.isArray(s.actors) ? s.actors : []).filter((a) => a && /^(sit|laugh_sit|lean_forward_sit)$/i.test(String(a.pose || '')));
    if (!seatedActors.length) continue;

    // Strip all old/stale/misaligned seats first so none remain floating or empty
    const nonSeatProps = (Array.isArray(s.props) ? s.props : []).filter((p) => {
      if (!p) return false;
      if (p.attachedToActorSeat === true) return false;
      if (seatRe.test(String(p.id || ''))) return false;
      return true;
    });

    if (isPlaneSetting && !bp.customBlueprints.airplane_passenger_seat) {
      bp.customBlueprints.airplane_passenger_seat = assetForge.buildProceduralBlueprintForItem({
        id: 'airplane_passenger_seat',
        labelTr: 'Uçak Yolcu Koltuğu',
        mountSocket: 'ground'
      });
    }

    const syncedSeats = seatedActors.map((actor) => {
      const ax = Number(actor.x) || 0;
      const az = Number(actor.z) || 0;
      const rotY = Number(actor.rotationY) || 0;
      if (isPlaneSetting) {
        return {
          id: 'airplane_passenger_seat',
          labelTr: 'Uçak Yolcu Koltuğu',
          customKey: 'airplane_passenger_seat',
          x: ax,
          z: Number((az - 0.05).toFixed(2)),
          rotationY: rotY,
          surface: 'ground',
          scale: 1.0,
          attachedToActorSeat: true
        };
      }
      return {
        id: 'chair_wood',
        labelTr: 'Ahşap Sandalye',
        glbFile: '/assets/3d/models/chair_wood.glb',
        targetHeight: 0.92,
        x: ax,
        z: Number((az - 0.05).toFixed(2)),
        rotationY: rotY,
        surface: 'ground',
        scale: 1.0,
        attachedToActorSeat: true
      };
    });

    s.props = [...syncedSeats, ...nonSeatProps].slice(0, 14);
  }
  return bp;
}

function inferSmartMusicMood({ explicitMood = '', isHistorical = false, nicheId = '', hostAccount = '', allText = '' } = {}) {
  const nicheLow = String(nicheId || '').toLowerCase();
  const hostLow = String(hostAccount || '').toLowerCase();
  const textLow = String(allText || '').toLowerCase();
  if (
    nicheLow === 'jokes'
    || hostLow === 'fikra'
    || (isHistorical && /(hoca|hodja|nasreddin|kazan|maya|eşek)/i.test(textLow))
    || /(fıkra|fikra|temel|dursun|kahkaha|gülmekten|komik|espri|şaka|mizah|joke|funny|hilarious|laugh)/i.test(textLow)
  ) {
    return 'comedy_playful';
  }
  const exp = String(explicitMood || '').trim();
  if (exp && exp !== 'mystery_history') return exp;
  if (/(milyarder|servet|5\s*milyon|billionaire|fortune|hazine|treasure)/i.test(textLow)) return 'epic_reveal';
  if (/(psikoloji|psychology|manipül|tuzağ|yalan|brain trick|illüzyon)/i.test(textLow)) return 'tension_psychology';
  if (/(terapi|therapy|iyileş|kalp|üzüntü|sevgi|anne|baba.*sarıl)/i.test(textLow)) return 'warm_therapy';
  if (/(uzay|galaxy|alien|uzaylı|planet|yıldız|what if|ya öyle olsaydı)/i.test(textLow)) return 'cosmic_wonder';
  return exp || 'mystery_history';
}

function inferIndirectSpeechDialogueWindow(scene, sceneText = '', shotWords = [], cast = {}) {
  if (!scene || !Array.isArray(scene.actors) || !scene.actors.length) return scene;
  const text = String(sceneText || '').trim();
  const low = text.toLowerCase();

  const hasAnnounce = /(hoparlör|kaptan\s+(?:anons|ses|duyur)|pilot\s+(?:anons|duyur)|anons\s+(?:eder|gelir|yapar)|duyurur)/i.test(low);
  const hasPassengerReply = /(\bder\b|\bder,|demiş|cevap ver|diye sor|bağır)/i.test(low);
  if (hasAnnounce && !hasPassengerReply) {
    for (const act of scene.actors) {
      act.talking = false;
      act.dialogueWindow = null;
    }
    return scene;
  }

  // Match indirect speech attribution in Turkish & English: "Temel ... der", "Dursun ... bağırır", "Hoca ... cevap verir"
  const speakVerbRe = /(\bder\b|\bder,|demiş|cevap ver|diye sor|bağır|haykır|fısılda|said|says|replied|shouted|asked|whispered)/i;
  if (!speakVerbRe.test(low)) return scene;

  let speaker = null;
  let bestPos = 99999;
  for (const act of scene.actors) {
    if (!act || !act.castId) continue;
    const cidLow = String(act.castId).toLowerCase();
    const roleLow = String((cast[act.castId] && cast[act.castId].role) || '').toLowerCase();
    const tokens = [cidLow, ...cidLow.split('_'), ...roleLow.split(/\s+/)].filter((t) => t && t.length >= 3 && !/^(hero|passenger|villager|yolcu|koylu|köylü)$/.test(t));
    for (const tok of tokens) {
      const idx = low.indexOf(tok);
      if (idx >= 0 && idx < bestPos) {
        bestPos = idx;
        speaker = act;
      }
    }
  }
  if (!speaker) {
    if (/^seated_deadpan_punchline$/i.test(String(scene.theaterPreset || ''))) speaker = scene.actors[0];
    else return scene;
  }

  const words = Array.isArray(shotWords) ? shotWords : [];
  let win = [0.25, 2.8];
  if (words.length >= 2) {
    const startIdx = Math.min(words.length - 1, Math.max(0, Math.floor(words.length * 0.12)));
    const t0 = Number(words[startIdx].start) || 0;
    const t1 = Number(words[words.length - 1].end) || (t0 + 2.2);
    win = [Number(t0.toFixed(2)), Number(Math.max(t0 + 0.6, t1).toFixed(2))];
  }
  for (const act of scene.actors) {
    if (act === speaker) {
      act.talking = true;
      act.dialogueWindow = win;
    } else {
      act.talking = false;
      act.dialogueWindow = null;
    }
  }
  return scene;
}

/**
 * Progresses story locations dynamically across scenes so outdoor/village stories
 * naturally cut between bazaar streets, courtyard gates, cozy interiors, and hillside vistas.
 */
function diversifyStorySettingsAcrossScenes(bp = {}, timedScenes = [], isHistorical = false, isLakesideStory = false) {
  if (!bp || !Array.isArray(bp.scenes) || !bp.scenes.length) return bp;
  const scenes = bp.scenes;
  let prevVillageVariant = -1;

  for (let i = 0; i < scenes.length; i++) {
    const sc = scenes[i];
    if (!sc || typeof sc !== 'object') continue;
    const rawSetting = String(sc.setting || '').toLowerCase();
    if (/airplane|cabin|uçak|ucak/.test(rawSetting) || isLakesideStory || rawSetting === 'lake_shore') {
      continue;
    }
    const text = String((timedScenes[i] && (timedScenes[i].text || timedScenes[i].narration)) || sc.narration || sc.summaryTr || '').toLowerCase();
    const isVillageFamily = /^(village_path_exterior_3d|cottage_fireplace_3d|medieval_courtyard_3d|market_square_3d)$/i.test(rawSetting) || (isHistorical && /village|cottage|town|bazaar/i.test(rawSetting));

    // Indoor transition cues (e.g. "koşa koşa içeri taşır", "eve girer", "odada")
    if (/(içeri taş|içeri götür|içeri gir|eve gir|evine götür|odada|mutfakta|ocağın|şömine|salonda|evinde otur|ran inside|carried inside|took.*inside|inside the house)/i.test(text)) {
      sc.setting = isHistorical ? 'cottage_fireplace_3d' : 'cozy_living_room_3d';
      sc.mood = 'warm_indoor';
      sc.setDressing = isHistorical ? [] : ['bookshelf_study_wall'];
      sc.envVariant = 0;
      prevVillageVariant = -1;
      continue;
    }

    if (!isVillageFamily && !/^(apartment_curb_3d|city_street_park_3d|outdoor_park_3d)$/i.test(rawSetting)) {
      continue;
    }

    let chosenVariant = -1;
    // Doorstep / courtyard gate cues (e.g. "kapıya dayanıp ... bağırır", "geri götürür")
    if (/(kapıya dayan|kapısını çal|kapıyı çal|kapıyı aç|kapıda|eşikte|komşuya git|geri götür|at the door|knocked|doorstep)/i.test(text)) {
      sc.setting = isHistorical ? 'village_path_exterior_3d' : 'apartment_curb_3d';
      chosenVariant = 1;
      sc.setDressing = isHistorical ? ['mountain_peaks_vista'] : ['neighborhood_street_houses'];
    } else if (/(bir hafta sonra|günler geç|ertesi gün|haftalar sonra|aradan.*geç|tekrar ödünç|pazarda|meydanda|a week later|days passed|next day)/i.test(text)) {
      // Time-jump / return / hillside vista beat
      chosenVariant = 2;
      if (/(akşam|gün batımı|sunset|dusk)/i.test(text)) sc.mood = 'golden_hour';
      else if (sc.mood === 'warm_indoor' || !sc.mood) sc.mood = 'bright_day';
      sc.setDressing = isHistorical ? ['mountain_peaks_vista'] : ['city_skyline_lit'];
    }

    if (String(sc.setting || '').toLowerCase() === 'village_path_exterior_3d') {
      if (chosenVariant < 0) {
        const preferred = i === 0 ? 0 : ((prevVillageVariant + 1) % 3);
        chosenVariant = preferred;
      } else if (chosenVariant === prevVillageVariant) {
        chosenVariant = (chosenVariant + 1) % 3;
      }
      sc.envVariant = chosenVariant;
      prevVillageVariant = chosenVariant;
      if (sc.mood === 'warm_indoor') sc.mood = 'bright_day';
      if (chosenVariant === 1 || chosenVariant === 2) {
        sc.setDressing = (Array.isArray(sc.setDressing) ? sc.setDressing : [])
          .filter((m) => m !== 'market_stalls_awnings' && m !== 'neighborhood_street_houses');
        if (!sc.setDressing.length) sc.setDressing = ['mountain_peaks_vista'];
      }
    } else {
      sc.envVariant = chosenVariant >= 0 ? chosenVariant : 0;
      prevVillageVariant = -1;
    }
  }
  return bp;
}

  diversifyStorySettingsAcrossScenes(bp, timedScenes, isHistorical, isLakesideStory);

  if (opts.theaterMode === true) {
    theaterPresets.applyTheaterBlockingToBlueprint(bp, {
      timedScenes,
      topic,
      visualStyle: opts.visualStyle || 'roblox_toy'
    });
    syncSeatsUnderSeatedActors(bp);
    for (let si = 0; si < bp.scenes.length; si++) {
      const shWords = (timedScenes[si] && Array.isArray(timedScenes[si].words)) ? timedScenes[si].words : [];
      const sText = String((timedScenes[si] && (timedScenes[si].text || timedScenes[si].narration)) || bp.scenes[si].narration || '');
      inferIndirectSpeechDialogueWindow(bp.scenes[si], sText, shWords, bp.cast);
    }
  }

  return bp;
}

/**
 * Guaranteed deterministic defect-text auto-healer (runs even when Gemini returns fixes: []!).
 */
function autoHealFromDefectText(scene, defects = [], blueprint = {}, opts = {}) {
  const joined = (Array.isArray(defects) ? defects : [defects]).map((d) => String(d || '')).join(' | ');
  if (!joined.trim()) return [];
  const low = joined.toLowerCase();
  const applied = [];
  const cast = blueprint.cast || {};
  const explicitBeatCastIds = opts && opts.explicitBeatCastIds instanceof Set ? opts.explicitBeatCastIds : new Set();

  // 1) Edge-cropping / too close (incl. feet/head cropped)
  if (/crop|edge|cut|kesil|kadraj|sığm|slice|too close|yakın|feet.*cut|head.*cut|ayak.*kes|kafa.*kes/.test(low)) {
    scene.camera = scene.camera || {};
    scene.camera.zoomAdjust = (Number(scene.camera.zoomAdjust) || 0) + 1.05;
    scene.camera.shot = 'wide_group';
    for (const a of (scene.actors || [])) {
      a.x = Number((a.x * 0.88).toFixed(2));
    }
    applied.push('auto:pull_camera_back+inward_actors');
  }

  // 2) Overlap / clipping / occlusion
  if (/overlap|clip|collid|occlud|block|crowd|çakış|üst üste|kapat/.test(low)) {
    const sorted = (scene.actors || []).slice().sort((a, b) => a.x - b.x);
    if (sorted.length >= 2) {
      const span = Math.min(2.40, 1.08 * (sorted.length - 1));
      const startX = -span / 2;
      const stepX = span / (sorted.length - 1);
      sorted.forEach((a, i) => {
        a.x = Number((startX + i * stepX).toFixed(2));
        a.z = Number((i % 2 === 0 ? 0.34 : -0.26).toFixed(2));
      });
      scene.actors = sorted;
      applied.push('auto:spread_actors_minGap_1.08');
    }
  }

  // 3) Floating / mid-air props
  if (/float|hover|mid-air|havada|uçuyor/.test(low)) {
    scene.props = (scene.props || []).filter((p) => p.surface !== 'floating').map((p) => ({ ...p, surface: 'ground' }));
    applied.push('auto:ground_props_remove_floating');
  }

  // 4) Modern / era violations
  if (/modern|phone|telefon|skyscraper|spotlight|cash|megaphone|laptop|tote|dönem dışı/.test(low)) {
    scene.props = (scene.props || []).filter((p) => !MODERN_FORBIDDEN_PROPS.has(String(p.id || '').toLowerCase()));
    scene.setDressing = (scene.setDressing || []).filter((m) => !/city_skyline_lit|dramatic_stage_spotlights|sci_fi_holo_panels/i.test(m));
    blueprint.isHistorical = true;
    applied.push('auto:strip_modern_props');
  }

  // 5) Superhero red cape on scholar/hodja
  if (/cape|pelerin/.test(low)) {
    for (const spec of Object.values(cast)) {
      if (spec && spec.outfit === 'robe_cape') spec.outfit = 'scholar_robe';
    }
    applied.push('auto:replace_cape_with_scholar_robe');
  }

  // 6) Tree in lake water
  if (/tree.*water|göl.*ağaç|suya.*ağaç|ağaç.*su/.test(low)) {
    scene.setting = 'lake_shore';
    scene.setDressing = (scene.setDressing || []).filter((m) => m !== 'dense_forest_canopy');
    applied.push('auto:fix_lake_trees');
  }

  // 7) Ladle/spoon touching face/eye (only if literally touching/poking/blocking face/eye, never on missing-prop or head-crop!)
  if (/(ladle|spoon|kaşık).*(face|eye|yüz|göz).*(touch|pok|clip|block|overlap|cover|pierc|into|in front of|geliyor|değiyor)|(ladle|spoon|kaşık).*(touch|pok|clip|block|overlap|cover|pierc|into|in front of|geliyor|değiyor).*(face|eye|yüz|göz)/i.test(low)) {
    for (const a of (scene.actors || [])) {
      if (a.heldItem === 'ladle') a.heldItem = 'none';
    }
    applied.push('auto:clear_ladle_from_face');
  }

  // 7b) Missing ladle/spoon or empty hands when narration expects ladle
  if (/missing.*(ladle|spoon|kaşık)|not holding.*(ladle|spoon)|hands are empty/i.test(low) && (scene.actors || []).length > 0) {
    const hoca = scene.actors.find((a) => /hoca|hodja|hero|host/i.test(String(a.castId || ''))) || scene.actors[0];
    if (hoca) {
      hoca.heldItem = 'ladle';
      if (!hoca.pose || hoca.pose === 'neutral' || hoca.pose === 'idle' || hoca.pose === 'stand') {
        hoca.pose = 'cheer';
      }
      applied.push('auto:equip_ladle');
    }
  }

  // 8) Empty / sparse background
  if (/empty|blank|sparse|boş|sade/.test(low)) {
    scene.effects = { ...(scene.effects || {}), dustMotes: true };
    if (scene.setting !== 'lake_shore' && (!scene.setDressing || !scene.setDressing.length)) {
      scene.setDressing = ['bookshelf_study_wall', 'mountain_peaks_vista'];
    }
    applied.push('auto:enrich_background');
  }

  // 9) Wrong dark/night lighting on day scene
  if (/too dark|karanlık|night.*day|gece/.test(low) && (scene.mood === 'night' || scene.mood === 'starry_night')) {
    scene.mood = 'bright_day';
    applied.push('auto:set_bright_day_mood');
  }

  // 9b) Yellow cones / stage spotlights / occluding props / wrong TV studio decor
  if (/sarı koni|yellow cone|spotlight|spot ışık|gizlen|occlud|yanlış dekor|yanlış mekan|stüdyo|wrong setting|wrong decor/.test(low)) {
    scene.setDressing = (scene.setDressing || []).filter((m) => m !== 'dramatic_stage_spotlights');
    if (scene.setting === 'modern_studio_3d') {
      const counts = new Map();
      for (const other of (blueprint.scenes || [])) {
        const st = String((other && other.setting) || '');
        if (st && st !== 'modern_studio_3d') counts.set(st, (counts.get(st) || 0) + 1);
      }
      let maj = '';
      let maxC = 0;
      for (const [st, cnt] of counts.entries()) {
        if (cnt > maxC) { maxC = cnt; maj = st; }
      }
      if (maj) scene.setting = maj;
    }
    if (/sarı koni|yellow cone|spotlight|gizlen|occlud/.test(low)) {
      const actorsList = Array.isArray(scene.actors) ? scene.actors : [];
      scene.props = (scene.props || []).filter((p) => {
        if (!p || p.attachedToActorSeat) return true;
        if (p.surface !== 'ground') return true;
        return !actorsList.some((a) => Math.hypot((Number(p.x) || 0) - (Number(a.x) || 0), (Number(p.z) || 0) - (Number(a.z) || 0)) < 0.65);
      });
    }
    applied.push('auto:remove_spotlights_and_fix_setting');
  }

  // 10) Missing actors / empty landscape OR missing villagers/crowd when only 1 character is present
  const wantsCrowd = /missing.*(villager|cast|crowd|character)|only.*(one|hoca|hodja|single)|whole village|bütün köy|eksik.*(köylü|kadro|karakter|oyuncu)|tek karakter/.test(low);
  if (wantsCrowd || /missing|eksik|empty landscape|no character|no actor|boş sahne|kimse yok/.test(low)) {
    const castKeys = Object.keys(cast);
    scene.actors = Array.isArray(scene.actors) ? scene.actors : [];
    if (scene.actors.length === 0 && castKeys.length > 0) {
      scene.actors = castKeys.slice(0, 2).map((cid, i) => ({
        castId: cid,
        x: i === 0 ? -0.45 : 0.55,
        z: 0.15,
        pose: i === 0 ? 'explain' : 'neutral',
        expression: 'neutral',
        heldItem: 'none'
      }));
      applied.push(`auto:spawn_missing_actors(${castKeys.slice(0, 2).join(',')})`);
    } else if (wantsCrowd && scene.actors.length < Math.min(3, castKeys.length)) {
      const existingIds = new Set(scene.actors.map((a) => String(a && a.castId || '')));
      const missing = castKeys.filter((k) => !existingIds.has(k));
      const isLaugh = /laugh|kahkaha|gül|gülm|amuse|joy/.test(low);
      const added = [];
      for (const mk of missing) {
        if (scene.actors.length >= 3) break;
        const side = scene.actors.length % 2 === 1 ? -0.92 : 0.92;
        scene.actors.push({
          castId: mk,
          x: side,
          z: 0.22,
          pose: isLaugh ? (added.length === 0 ? 'laugh_doubled_over' : 'point_laugh') : 'explain',
          expression: isLaugh ? 'happy' : 'curious',
          heldItem: 'none'
        });
        added.push(mk);
      }
      if (added.length) {
        scene.camera = scene.camera || {};
        scene.camera.shot = 'wide_group';
        applied.push(`auto:spawn_crowd(${added.join(',')})`);
      }
    }
  }

  // 11) Missing yogurt bowl / prop
  if (/missing.*(bowl|yogurt|prop)|yoğurt.*kase.*(yok|eksik|görünm)|not visible.*bowl|bowl.*not visible/.test(low)) {
    scene.props = Array.isArray(scene.props) ? scene.props : [];
    const hasBowl = scene.props.some((p) => p && /bowl|yogurt/i.test(String(p.id || '')));
    if (!hasBowl) {
      scene.props.push({ id: 'clay_yogurt_bowl', slot: 'prop_front_center', surface: 'ground', scale: 1.15, fillLevel: 1.0, showSpoon: true });
      applied.push('auto:add_yogurt_bowl');
    }
  }

  // 12) Wrong held item (e.g. hammer instead of ladle)
  if (/(hammer.*instead.*ladle|holding.*hammer|kaşık yerine.*çekiç)/.test(low)) {
    for (const a of (scene.actors || [])) {
      if (a.heldItem === 'hammer') a.heldItem = 'ladle';
    }
    applied.push('auto:replace_hammer_with_ladle');
  }

  // 13) Turn back when narration says character turns back
  if (/(turns.*back|arkasını dön)/.test(low) && (scene.actors || []).length > 0) {
    const hoca = scene.actors.find((a) => /hoca|hodja|hero|host/i.test(String(a.castId || ''))) || scene.actors[0];
    if (hoca) {
      hoca.facing = 'back';
      hoca.rotationY = 2.8;
      applied.push('auto:turn_actor_back');
    }
  }

  // 14) Static / neutral / stiff pose OR frozen across 3-panel filmstrip upgrade
  if (/(static|neutral|standing still|stiff|frozen|no movement|same in all|same across|durağan|hareketsiz|tepkisiz|donuk|3 karede aynı|kıpırdam)/.test(low)) {
    const isLaugh = /laugh|kahkaha|gül|amuse|joy|smile|mischievous/.test(low);
    const isFrust = /frustrat|clutch|shout|angry|kız|bağır|sinir/.test(low);
    const isWitty = /witty|answer|cevap|point/.test(low);
    let upgraded = 0;
    for (const a of (scene.actors || [])) {
      if (explicitBeatCastIds.has(String(a.castId || ''))) continue;
      if (!a.pose || a.pose === 'neutral' || a.pose === 'idle' || a.pose === 'stand') {
        a.pose = isLaugh ? 'laugh_doubled_over' : (isFrust ? 'facepalm' : (isWitty ? 'point_laugh' : 'explain'));
        a.expression = isLaugh ? 'happy' : (isFrust ? 'angry' : 'curious');
      }
      a.actionBeats = buildAutoActionBeats(a, joined);
      upgraded += 1;
    }
    scene.camera = scene.camera || {};
    if (!scene.camera.motion || scene.camera.motion === 'static') {
      scene.camera.motion = 'orbit_left';
    }
    if (upgraded > 0) applied.push(`auto:upgrade_static_pose(${upgraded})`);
  }

  return applied;
}

/**
 * Role 3 — Executes structured Director fixes[] + guaranteed defect-text auto-healer,
 * then re-runs tidyAndSolveBlueprint so geometry & camera frustum stay mathematically valid.
 */
function applyDirectorCorrections(blueprint, qaVerdict, opts = {}) {
  const bp = JSON.parse(JSON.stringify(blueprint || {}));
  const minScore = Number(opts.minQaScore) || 9;
  const fixedSet = new Set();
  const fixLog = [];
  const reports = Array.isArray(qaVerdict && qaVerdict.scenes) ? qaVerdict.scenes : [];

  for (const rep of reports) {
    const si = Number(rep && (rep.sceneIndex != null ? rep.sceneIndex : rep.scene_index));
    if (!Number.isInteger(si)) continue;
    const score = Number(rep && rep.score) || 0;
    if (score >= minScore) continue;
    const scene = (bp.scenes || []).find((s) => Number(s.sceneIndex) === si);
    if (!scene) continue;

    const sceneFixes = Array.isArray(rep.fixes) ? rep.fixes : [];
    const sceneLog = [];
    const sceneLogTr = [];
    const explicitBeatCastIds = new Set();

    for (const fx of sceneFixes) {
      if (!fx || typeof fx !== 'object') continue;
      const op = String(fx.op || '').trim().toLowerCase();

      if (op === 'pull_camera_back') {
        scene.camera = scene.camera || {};
        if (scene.camera.shot === 'closeup_hero' || scene.camera.shot === 'macro_prop' || scene.camera.shot === 'heroic_low') {
          scene.camera.shot = (scene.actors || []).length >= 3 ? 'wide_group' : 'medium_two';
        }
        const amt = Number(fx.amount) || 1.0;
        scene.camera.zoomAdjust = clamp((Number(scene.camera.zoomAdjust) || 0) + amt, -0.5, 4.2);
        scene.camera.fov = Math.min(56, Math.max(Number(scene.camera.fov) || 50, 52));
        sceneLog.push(`pull_camera_back(+${amt})`);
        sceneLogTr.push(`kamera geri çekildi (+${amt})`);
      } else if (op === 'push_camera_in') {
        scene.camera = scene.camera || {};
        const amt = Number(fx.amount) || 0.5;
        scene.camera.zoomAdjust = (Number(scene.camera.zoomAdjust) || 0) - amt;
        sceneLog.push(`push_camera_in(-${amt})`);
        sceneLogTr.push(`kamera yaklaştırıldı (-${amt})`);
      } else if (op === 'change_camera_shot') {
        scene.camera = scene.camera || {};
        if (fx.shot) scene.camera.shot = String(fx.shot);
        if (fx.motion) scene.camera.motion = String(fx.motion);
        sceneLog.push(`change_camera_shot(${fx.shot || ''}/${fx.motion || ''})`);
        sceneLogTr.push(`kamera açısı → ${fx.shot || scene.camera.shot}`);
      } else if (op === 'move_actor') {
        let ai = findActorById(scene, fx.castId, bp.cast);
        if (ai < 0 && fx.castId && (scene.actors || []).length < 4) {
          const castKey = resolveCastKey(bp.cast, fx.castId, scene.actors);
          if (castKey && !(scene.actors || []).some((a) => a.castId === castKey)) {
            scene.actors = Array.isArray(scene.actors) ? scene.actors : [];
            scene.actors.push({ castId: castKey, x: 0, z: 0.15, pose: 'neutral', expression: 'neutral', heldItem: 'none' });
            ai = scene.actors.length - 1;
          }
        }
        if (ai >= 0) {
          if (fx.slot && SLOT_COORDS[String(fx.slot).toLowerCase()]) {
            const [sx, sz] = SLOT_COORDS[String(fx.slot).toLowerCase()];
            scene.actors[ai].x = sx;
            scene.actors[ai].z = sz;
          }
          if (fx.x != null && Number.isFinite(Number(fx.x))) scene.actors[ai].x = Number(fx.x);
          if (fx.z != null && Number.isFinite(Number(fx.z))) scene.actors[ai].z = Number(fx.z);
          if (fx.facing) {
            scene.actors[ai].facing = String(fx.facing).toLowerCase();
            scene.actors[ai].rotationY = normalizeActorRotationY(fx.rotationY, scene.actors[ai].facing);
          } else if (fx.rotationY != null && Number.isFinite(Number(fx.rotationY))) {
            scene.actors[ai].rotationY = normalizeActorRotationY(fx.rotationY);
          }
          const cid = scene.actors[ai].castId;
          sceneLog.push(`move_actor(${cid})`);
          sceneLogTr.push(`${cid} taşındı (${scene.actors[ai].x}, ${scene.actors[ai].z})`);
        }
      } else if (op === 'spread_actors') {
        const gap = Math.max(0.85, Math.min(1.25, Number(fx.minGap) || 1.06));
        const sorted = (scene.actors || []).slice().sort((a, b) => a.x - b.x);
        if (sorted.length >= 2) {
          const span = Math.min(2.40, gap * (sorted.length - 1));
          const startX = -span / 2;
          const stepX = span / (sorted.length - 1);
          sorted.forEach((a, i) => {
            a.x = Number((startX + i * stepX).toFixed(2));
            a.z = Number((i % 2 === 0 ? 0.30 : -0.22).toFixed(2));
          });
          scene.actors = sorted;
          sceneLog.push(`spread_actors(gap=${gap})`);
          sceneLogTr.push(`karakterler aralıklı dizildi (${gap}m)`);
        }
      } else if (op === 'set_actor_pose') {
        let ai = findActorById(scene, fx.castId, bp.cast);
        if (ai < 0 && fx.castId && (scene.actors || []).length < 4) {
          const castKey = resolveCastKey(bp.cast, fx.castId, scene.actors);
          if (castKey && !(scene.actors || []).some((a) => a.castId === castKey)) {
            scene.actors = Array.isArray(scene.actors) ? scene.actors : [];
            scene.actors.push({ castId: castKey, x: 0, z: 0.15, pose: 'neutral', expression: 'neutral', heldItem: 'none' });
            ai = scene.actors.length - 1;
          }
        }
        if (ai >= 0) {
          const cleanPose = fx.pose ? String(fx.pose).trim().toLowerCase() : '';
          if (cleanPose && cleanPose !== 'none') scene.actors[ai].pose = cleanPose;
          if (fx.expression) scene.actors[ai].expression = String(fx.expression);
          if (fx.heldItem != null) {
            const hi = String(fx.heldItem).toLowerCase();
            scene.actors[ai].heldItem = (hi === 'bowl' || hi === 'yogurt_bowl' || hi === 'clay_yogurt_bowl') ? 'yogurt_bowl' : String(fx.heldItem);
          }
          if (typeof fx.talking === 'boolean') scene.actors[ai].talking = fx.talking;
          if (fx.facing) {
            scene.actors[ai].facing = String(fx.facing).toLowerCase();
            scene.actors[ai].rotationY = normalizeActorRotationY(fx.rotationY, scene.actors[ai].facing);
          } else if (fx.rotationY != null && Number.isFinite(Number(fx.rotationY))) {
            scene.actors[ai].rotationY = normalizeActorRotationY(fx.rotationY);
          }
          const cid = scene.actors[ai].castId;
          sceneLog.push(`set_actor_pose(${cid}:${cleanPose || scene.actors[ai].pose})`);
          sceneLogTr.push(`${cid} pozu → ${cleanPose || scene.actors[ai].pose}${fx.heldItem && fx.heldItem !== 'none' ? ` + ${scene.actors[ai].heldItem}` : ''}`);
        }
      } else if (op === 'update_cast') {
        const cid = resolveCastKey(bp.cast, fx.castId, scene.actors);
        if (cid && fx.updates && typeof fx.updates === 'object') {
          bp.cast[cid] = { ...bp.cast[cid], ...fx.updates };
          sceneLog.push(`update_cast(${cid})`);
          sceneLogTr.push(`${cid} kostümü güncellendi`);
        }
      } else if (op === 'remove_actor') {
        const ai = findActorById(scene, fx.castId, bp.cast);
        if (ai >= 0) {
          const cid = scene.actors[ai].castId;
          scene.actors.splice(ai, 1);
          sceneLog.push(`remove_actor(${cid})`);
          sceneLogTr.push(`-${cid} çıkarıldı`);
        }
      } else if (op === 'add_actor') {
        scene.actors = Array.isArray(scene.actors) ? scene.actors : [];
        if (scene.actors.length < 4) {
          const rawActor = (fx.actor && typeof fx.actor === 'object') ? fx.actor : fx;
          const existingIds = new Set(scene.actors.map((a) => String(a && a.castId || '')));
          let resolvedCid = rawActor.castId ? resolveCastKey(bp.cast, rawActor.castId, scene.actors) : '';
          if (!resolvedCid || existingIds.has(resolvedCid)) {
            resolvedCid = Object.keys(bp.cast || {}).find((k) => !existingIds.has(k)) || '';
          }
          if (resolvedCid && !existingIds.has(resolvedCid)) {
            const slotName = rawActor.slot && SLOT_COORDS[String(rawActor.slot).toLowerCase()]
              ? String(rawActor.slot).toLowerCase()
              : (scene.actors.length % 2 === 1 ? 'left_mid' : 'right_mid');
            const [sx, sz] = SLOT_COORDS[slotName];
            const cleanPose = rawActor.pose && String(rawActor.pose).toLowerCase() !== 'none' ? String(rawActor.pose) : 'explain';
            scene.actors.push({
              castId: resolvedCid,
              slot: slotName,
              x: (rawActor.x != null && Number.isFinite(Number(rawActor.x))) ? Number(rawActor.x) : sx,
              z: (rawActor.z != null && Number.isFinite(Number(rawActor.z))) ? Number(rawActor.z) : sz,
              facing: rawActor.facing ? String(rawActor.facing).toLowerCase() : 'front',
              pose: cleanPose,
              expression: rawActor.expression ? String(rawActor.expression) : 'neutral',
              heldItem: rawActor.heldItem ? String(rawActor.heldItem) : 'none',
              talking: Boolean(rawActor.talking)
            });
            sceneLog.push(`add_actor(${resolvedCid})`);
            sceneLogTr.push(`+${resolvedCid} eklendi (${cleanPose})`);
          }
        }
      } else if (op === 'remove_prop') {
        const pi = findPropById(scene, fx.propId || fx.id);
        if (pi >= 0) {
          scene.props.splice(pi, 1);
          sceneLog.push(`remove_prop(${fx.propId || fx.id})`);
          sceneLogTr.push(`-${fx.propId || fx.id} kaldırıldı`);
        }
      } else if (op === 'add_prop') {
        scene.props = Array.isArray(scene.props) ? scene.props : [];
        if (scene.props.length < 8) {
          const rawProp = (fx.prop && typeof fx.prop === 'object') ? fx.prop : fx;
          const pid = String(rawProp.id || rawProp.propId || '').trim();
          if (pid && !scene.props.some((p) => String(p.id || '').toLowerCase() === pid.toLowerCase())) {
            const slotName = rawProp.slot && SLOT_COORDS[String(rawProp.slot).toLowerCase()] ? String(rawProp.slot).toLowerCase() : 'prop_front_center';
            const [sx, sz] = SLOT_COORDS[slotName];
            scene.props.push({
              id: pid,
              slot: slotName,
              x: (rawProp.x != null && Number.isFinite(Number(rawProp.x))) ? Number(rawProp.x) : sx,
              z: (rawProp.z != null && Number.isFinite(Number(rawProp.z))) ? Number(rawProp.z) : sz,
              surface: rawProp.surface ? String(rawProp.surface) : 'ground',
              scale: (rawProp.scale != null && Number.isFinite(Number(rawProp.scale))) ? Number(rawProp.scale) : 1.0,
              fillLevel: rawProp.fillLevel != null ? Number(rawProp.fillLevel) : 1.0,
              showSpoon: rawProp.showSpoon !== false
            });
            sceneLog.push(`add_prop(${pid})`);
            sceneLogTr.push(`+${pid} eklendi`);
          }
        }
      } else if (op === 'move_prop') {
        const pi = findPropById(scene, fx.propId || fx.id);
        if (pi >= 0) {
          if (fx.x != null && Number.isFinite(Number(fx.x))) scene.props[pi].x = Number(fx.x);
          if (fx.z != null && Number.isFinite(Number(fx.z))) scene.props[pi].z = Number(fx.z);
          if (fx.surface) scene.props[pi].surface = String(fx.surface);
          if (fx.scale != null && Number.isFinite(Number(fx.scale))) scene.props[pi].scale = Number(fx.scale);
          sceneLog.push(`move_prop(${fx.propId || fx.id})`);
          sceneLogTr.push(`${fx.propId || fx.id} taşındı`);
        }
      } else if (op === 'replace_prop') {
        const pi = findPropById(scene, fx.propId || fx.id);
        if (pi >= 0 && fx.newId) {
          scene.props[pi].id = String(fx.newId);
          sceneLog.push(`replace_prop(${fx.propId || fx.id}->${fx.newId})`);
          sceneLogTr.push(`${fx.propId || fx.id} → ${fx.newId}`);
        }
      } else if (op === 'ground_prop') {
        const pi = findPropById(scene, fx.propId || fx.id);
        if (pi >= 0) {
          scene.props[pi].surface = 'ground';
          sceneLog.push(`ground_prop(${fx.propId || fx.id})`);
          sceneLogTr.push(`${fx.propId || fx.id} yere indirildi`);
        } else {
          for (const p of (scene.props || [])) p.surface = 'ground';
          sceneLog.push('ground_prop(all)');
          sceneLogTr.push('nesneler yere indirildi');
        }
      } else if (op === 'set_actor_micro') {
        const ai = findActorById(scene, fx.castId, bp.cast);
        if (ai >= 0) {
          const act = scene.actors[ai];
          if (fx.torsoLean != null && Number.isFinite(Number(fx.torsoLean))) act.torsoLean = clamp(Number(fx.torsoLean), -0.28, 0.44);
          if (fx.torsoLeanSide != null && Number.isFinite(Number(fx.torsoLeanSide))) act.torsoLeanSide = clamp(Number(fx.torsoLeanSide), -0.22, 0.22);
          if (Array.isArray(fx.blinkAtPct)) act.blinkAtPct = fx.blinkAtPct.map((n) => clamp(Number(n) || 0.35, 0.05, 0.95)).slice(0, 6);
          if (fx.wink === 'none' || fx.wink === 'left' || fx.wink === 'right') act.wink = fx.wink;
          if (Array.isArray(fx.winkAtPct) && fx.winkAtPct.length >= 2) act.winkAtPct = [clamp(Number(fx.winkAtPct[0]) || 0.5, 0, 0.95), clamp(Number(fx.winkAtPct[1]) || 0.7, 0.05, 1.0)];
          if (fx.eyebrowLift != null && Number.isFinite(Number(fx.eyebrowLift))) act.eyebrowLift = clamp(Number(fx.eyebrowLift), -0.30, 0.35);
          sceneLog.push(`set_actor_micro(${act.castId})`);
          sceneLogTr.push(`${act.castId} mikro mimik/eğilme güncellendi`);
        }
      } else if (op === 'set_prop_trajectory') {
        const pi = findPropById(scene, fx.propId || fx.id);
        if (pi >= 0 && fx.trajectory && typeof fx.trajectory === 'object') {
          scene.props[pi].trajectory = { ...fx.trajectory };
          sceneLog.push(`set_prop_trajectory(${scene.props[pi].id})`);
          sceneLogTr.push(`${scene.props[pi].id} fizik yörüngesi güncellendi`);
        }
      } else if (op === 'set_actor_beats') {
        const ai = findActorById(scene, fx.castId, bp.cast);
        const rawBeats = Array.isArray(fx.beats) ? fx.beats : (Array.isArray(fx.actionBeats) ? fx.actionBeats : []);
        if (ai >= 0 && rawBeats.length > 0) {
          scene.actors[ai].actionBeats = rawBeats
            .filter((b) => b && typeof b === 'object')
            .slice(0, 4)
            .map((b, bi) => {
              const bpPose = String(b.pose || scene.actors[ai].pose || 'explain').trim().toLowerCase();
              const hi = b.heldItem != null ? String(b.heldItem).toLowerCase() : (scene.actors[ai].heldItem || 'none');
              const normHeld = (hi === 'bowl' || hi === 'yogurt_bowl' || hi === 'clay_yogurt_bowl') ? 'yogurt_bowl' : hi;
              return {
                startPct: clamp(Number(b.startPct != null ? b.startPct : bi * 0.42), 0, 0.92),
                pose: bpPose,
                expression: String(b.expression || scene.actors[ai].expression || 'curious').trim().toLowerCase(),
                heldItem: CLEAR_HANDS_POSES.has(bpPose) ? 'none' : normHeld
              };
            })
            .sort((a1, b1) => a1.startPct - b1.startPct);
          if (scene.actors[ai].actionBeats.length) {
            scene.actors[ai].pose = scene.actors[ai].actionBeats[0].pose;
          }
          const cid = scene.actors[ai].castId;
          explicitBeatCastIds.add(String(cid || ''));
          sceneLog.push(`set_actor_beats(${cid}:${scene.actors[ai].actionBeats.length})`);
          sceneLogTr.push(`${cid} hareket akışı → ${scene.actors[ai].actionBeats.map((b) => b.pose).join('→')}`);
        }
      } else if (op === 'set_actor_hands') {
        const ai = findActorById(scene, fx.castId, bp.cast);
        if (ai >= 0) {
          const act = scene.actors[ai];
          if (fx.leftHandItem != null) act.leftHandItem = String(fx.leftHandItem);
          if (fx.rightHandItem != null) act.rightHandItem = String(fx.rightHandItem);
          if (fx.leftArmPose != null) act.leftArmPose = String(fx.leftArmPose);
          if (fx.rightArmPose != null) act.rightArmPose = String(fx.rightArmPose);
          const cid = act.castId;
          sceneLog.push(`set_actor_hands(${cid})`);
          sceneLogTr.push(`${cid} eller → sol:${act.leftHandItem || 'none'}${act.leftArmPose ? `(${act.leftArmPose})` : ''} / sağ:${act.rightHandItem || 'none'}${act.rightArmPose ? `(${act.rightArmPose})` : ''}`);
        }
      } else if (op === 'set_actor_orientation') {
        const ai = findActorById(scene, fx.castId, bp.cast);
        if (ai >= 0) {
          const act = scene.actors[ai];
          if (fx.bodyTarget != null) act.bodyTarget = String(fx.bodyTarget);
          if (fx.lookTarget != null) act.lookTarget = String(fx.lookTarget);
          if (fx.rotationY != null && Number.isFinite(Number(fx.rotationY))) act.rotationY = normalizeActorRotationY(fx.rotationY, act.facing, true);
          if (fx.headTurnY != null && Number.isFinite(Number(fx.headTurnY))) act.headTurnY = clamp(Number(fx.headTurnY), -1.05, 1.05);
          const cid = act.castId;
          sceneLog.push(`set_actor_orientation(${cid})`);
          sceneLogTr.push(`${cid} yön → vücut:${act.bodyTarget || act.rotationY}, bakış:${act.lookTarget || '-'}`);
        }
      } else if (op === 'set_interaction') {
        scene.interactions = Array.isArray(scene.interactions) ? scene.interactions : [];
        const iType = String(fx.type || '').trim().toLowerCase();
        const iActor = fx.actor ? resolveCastKey(bp.cast, fx.actor, scene.actors) || String(fx.actor) : '';
        if (iType && iActor) {
          scene.interactions = scene.interactions.filter((x) => !(x && x.type === iType && String(x.actor || '') === iActor));
          scene.interactions.push({
            type: iType,
            actor: iActor,
            target: fx.target ? String(fx.target) : '',
            hand: fx.hand === 'left' || fx.hand === 'right' ? fx.hand : 'left',
            sourceHand: fx.sourceHand === 'left' || fx.sourceHand === 'right' ? fx.sourceHand : 'left',
            toolHand: fx.toolHand === 'left' || fx.toolHand === 'right' ? fx.toolHand : 'right',
            liquidColor: fx.liquidColor ? String(fx.liquidColor) : '#FFFDF7',
            startPct: fx.startPct != null ? Number(fx.startPct) : 0,
            endPct: fx.endPct != null ? Number(fx.endPct) : 1
          });
          sceneLog.push(`set_interaction(${iType}:${iActor}->${fx.target || ''})`);
          sceneLogTr.push(`etkileşim → ${iActor} ${iType} ${fx.target || ''}`);
        }
      } else if (op === 'set_dialogue_cue') {
        const ai = findActorById(scene, fx.castId, bp.cast);
        if (ai >= 0) {
          scene.actors[ai].dialogueQuote = String(fx.quoteWords || fx.dialogueQuote || '').trim();
          scene.actors[ai].talking = Boolean(scene.actors[ai].dialogueQuote);
          const cid = scene.actors[ai].castId;
          sceneLog.push(`set_dialogue_cue(${cid})`);
          sceneLogTr.push(`${cid} dudak senkronu → "${scene.actors[ai].dialogueQuote.slice(0, 32)}"`);
        }
      } else if (op === 'set_set_dressing') {
        const mods = Array.isArray(fx.modules) ? fx.modules : (Array.isArray(fx.setDressing) ? fx.setDressing : []);
        const cleanMods = mods.map((m) => String(m || '').trim()).filter((m) => VALID_SET_DRESSING_IDS.has(m));
        if (cleanMods.length) {
          scene.setDressing = [...new Set(cleanMods)].slice(0, 4);
          sceneLog.push(`set_set_dressing(${scene.setDressing.join(',')})`);
          sceneLogTr.push(`arka plan detayları → ${scene.setDressing.join(', ')}`);
        }
      } else if (op === 'change_setting') {
        if (fx.setting) scene.setting = String(fx.setting);
        if (fx.mood) scene.mood = sanitizeMoodValue(fx.mood, scene.mood || 'bright_day');
        if (fx.weather && VALID_WEATHER_MODES.has(String(fx.weather).toLowerCase())) {
          scene.weather = String(fx.weather).toLowerCase();
        }
        if (fx.visualStyle) bp.visualStyle = String(fx.visualStyle);
        scene.effects = { ...(scene.effects || {}) };
        if (typeof fx.yogurtRipple === 'boolean') scene.effects.yogurtRipple = fx.yogurtRipple;
        if (typeof fx.sunbeams === 'boolean') scene.effects.sunbeams = fx.sunbeams;
        if (Array.isArray(fx.setDressing)) scene.setDressing = fx.setDressing.map(String);
        sceneLog.push(`change_setting(${fx.setting || scene.setting})`);
        sceneLogTr.push(`mekân/ışık → ${scene.setting}`);
      }
    }

    // ALWAYS run deterministic defect-text auto-healer as well (preserving explicit set_actor_beats)!
    const healed = autoHealFromDefectText(scene, rep.defects || [], bp, { explicitBeatCastIds });
    sceneLog.push(...healed);
    for (const h of healed) {
      if (h.startsWith('auto:spawn_crowd')) sceneLogTr.push(`eksik köylüler/oyuncular eklendi`);
      else if (h.startsWith('auto:spawn_missing_actors')) sceneLogTr.push(`eksik oyuncular eklendi`);
      else if (h.startsWith('auto:add_yogurt_bowl')) sceneLogTr.push(`yoğurt kasesi eklendi`);
      else if (h.startsWith('auto:replace_hammer_with_ladle')) sceneLogTr.push(`çekiç → kaşık`);
      else if (h.startsWith('auto:turn_actor_back')) sceneLogTr.push(`arkası döndürüldü`);
      else if (h.startsWith('auto:upgrade_static_pose')) sceneLogTr.push(`durağan poz canlandırıldı`);
      else if (h.startsWith('auto:pull_camera_back')) sceneLogTr.push(`kadraj genişletildi`);
      else if (h.startsWith('auto:spread_actors')) sceneLogTr.push(`oyuncular ayrıldı`);
      else if (h.startsWith('auto:ground_props')) sceneLogTr.push(`nesneler yere oturtuldu`);
      else if (h.startsWith('auto:equip_ladle')) sceneLogTr.push(`kaşık ele verildi`);
      else if (h.startsWith('auto:enrich_background')) sceneLogTr.push(`arka plan zenginleştirildi`);
    }

    if (sceneLog.length) {
      fixedSet.add(si);
      fixLog.push({ sceneIndex: si, score, applied: sceneLog, appliedTr: [...new Set(sceneLogTr)] });
    }
  }

  const tidied = tidyAndSolveBlueprint(bp, opts);
  return {
    blueprint: tidied,
    fixedSceneIndices: Array.from(fixedSet).sort((a, b) => a - b),
    fixLog
  };
}

/**
 * Role 1 — Single Gemini call planning the ENTIRE stage blueprint (NO JSX coding!).
 */
async function planDirectorStageBlueprint({
  topic = '',
  fact = '',
  timedScenes = [],
  nicheId = 'chaos',
  hostAccount = 'EPOCH',
  lang = 'en',
  apiKey = '',
  apiKeys = null,
  localLlm = null
}) {
  const isHistorical = world3dDirector.isHistoricalOrFolkTopic(`${topic} ${fact} ${timedScenes.map((s) => s.text || '').join(' ')}`);
  const isTr = String(lang || 'en').toLowerCase() === 'tr';
  const glbPrompt = glbRegistry.buildGlbCatalogPrompt();
  const visualStyle = resolveNicheVisualStyle(nicheId, hostAccount);

  const prompt = [
    `You are the HEAD STAGE DIRECTOR for a stylized 1080x1920 3D animated short film.`,
    `IMPORTANT ROLE: Tell the site WHERE each character and prop goes, HOW each character moves across the shot (actionBeats + optional moveTo), and WHAT background dressing fills the world. Do NOT write code!`,
    `TOPIC: "${topic}"`,
    fact ? `FACT: "${fact}"` : '',
    `LANGUAGE: ${isTr ? 'TURKISH' : 'ENGLISH'} | NICHE: ${nicheId} | VISUAL STYLE: ${visualStyle} | HISTORICAL/FOLK: ${isHistorical ? 'YES (STRICT PERIOD LOCK!)' : 'NO'}`,
    ``,
    `AVAILABLE SETTINGS (USE ONLY EXACT IDs!): lake_shore, village_path_exterior_3d, cottage_fireplace_3d, historic_workshop_3d, ancient_arena_3d, great_wall_mountains_3d, forest_meadow_3d, dining_room_3d, cozy_living_room_3d, cafe_interior_3d, bedroom_night_3d, hospital_room_3d, science_lab_3d, brain_neural_tunnel_3d, space_cosmos_3d, ocean_abyss_3d, airplane_cabin_3d, factory_floor_3d, luxury_mansion_3d, football_stadium_3d, bank_vault_3d, museum_gallery_3d, stormy_skyline_3d, city_street_park_3d, apartment_curb_3d, balcony_facade_3d, rooftop_hero_3d, modern_studio_3d`,
    `SET_DRESSING MODULES (pick 2-3 matching IDs for EVERY non-lake scene so backgrounds are rich & alive!): stadium_grandstands_crowd, goal_post_net, city_skyline_lit, neighborhood_street_houses, luxury_gallery_interior, mountain_peaks_vista, ancient_pillars_ruins, dense_forest_canopy, bookshelf_study_wall, trophy_cabinet_wall, sci_fi_holo_panels, cafe_bistro_decor, hospital_medical_bay, crowd_silhouettes_cheering, floating_celestial_planets, ocean_coral_reef, workshop_tools_wall, market_stalls_awnings, locker_room_lockers, dramatic_stage_spotlights, luxury_showroom_vitrine`,
    `WEATHER MODES: sunny | golden_sunset | rain | storm | snow | fog | night_lantern`,
    `STORYKIT & COMMON PROPS: clay_yogurt_bowl, wooden_ladle, anatolian_cottage, tree_cluster, open_notebook, parchment_scroll, campfire, candle_stick, book_row, dining_table_set_3d, coffee_cup_steam, wooden_chair, briefcase_3d`,
    glbPrompt ? `CC0 GLB PROPS: ${glbPrompt}` : '',
    `SLOTS: center_back, center_mid, center_front, left_back, left_mid, left_front, right_back, right_mid, right_front, far_left, far_right, prop_front_center, prop_right_near, prop_left_near`,
    `POSES: kneel_dig, crouch, laugh_doubled_over, stir_pot, explain, point_laugh, gasp_cover_mouth, facepalm, shrug_confused, point_up, cheer, thinking, inspect_artifact, neutral, sit, laugh_sit, wave, wave_both, shiver_cold, shield_rain, hold_phone, show_phone, tap_phone, answer_phone, adjust_glasses, drop_item, place_on_table, hand_over`,
    `OUTFITS: scholar_robe, vest, apron, dress, jacket, suit, hoodie, tshirt, lab_coat, tunic_armor (ONLY soldiers/warriors/knights — NEVER civilians or villagers!), explorer_vest, chef, uniform, jersey`,
    `HEADWEAR: none, turban, fez, headscarf, cap, beanie, iron_helmet, horned_helmet, crown, chef_hat`,
    `FACIAL HAIR: none, full_beard, mustache, curled_mustache, goatee, stubble`,
    `HELD ITEMS: none, ladle, yogurt_bowl, cup, lantern, bag, hammer, trowel, sword, shield, phone`,
    `CAMERA SHOT PRESETS (characters do NOT need to face camera!): wide_group | medium_two | closeup_hero | heroic_low | three_quarter_action | side_two_shot | over_shoulder_left | over_shoulder_right | closeup_dialogue`,
    `CAMERA MOTIONS (NEVER use static!): push_in | pull_out | pan_left | pan_right | orbit_left | orbit_right | crane_up`,
    `DUAL HANDS & INTERACTIONS: Every actor supports leftHandItem, rightHandItem, leftArmPose, rightArmPose, bodyTarget ("lake"|"camera"|"HODJA"|"HERO"|"VILLAGER_1"), lookTarget, dialogueQuote (exact quoted words from narration for word-timed lip-sync!). NEVER use "profile_left" or "profile_right" (edge characters end up staring off-screen). Always aim bodyTarget at a REAL target. NEVER use "sit", "laugh_sit", or "lean_forward_sit" unless an explicit chair/bench/sofa prop is in the scene — use "laugh_doubled_over" or "crouch" outdoors/standing. Use interactions[] for arm_on_shoulder, pour_into (glossy pouring liquid stream!), hand_over_object, whisper_to, drop_impact!`,
    `CHOREOGRAPHY RULE: Give EVERY main actor 2 timed actionBeats (startPct: 0.0 -> 0.48) showing clear physical progression matching the spoken line & visualHint! Keep cast costumes distinct and era-accurate.`,
    isHistorical ? `STRICT ERA LOCK: NEVER use smartphones, cash stacks, megaphones, skyscrapers, laptops, spotlights, or robe_cape (use scholar_robe!). NEVER dress villagers in tunic_armor (use vest, apron, dress, jacket with varied colors)!` : '',
    ``,
    `SCENES (${timedScenes.length}):`,
    ...timedScenes.map((s, i) => `  ${i}: "${s.text}"${s.visualHint ? ` [3D plan: ${s.visualHint}]` : ''}`),
    ``,
    `Return STRICT JSON ONLY:`,
    `{`,
    `  "era": "13th_century_anatolia | medieval_europe | modern_everyday",`,
    `  "isHistorical": ${isHistorical},`,
    `  "musicMood": "comedy_playful | mystery_history | science_wonder | warm_emotional | tense_drama | epic_reveal",`,
    `  "forbiddenItems": [],`,
    `  "cast": {`,
    `    "HERO": { "skinColor": "#F3CFB6", "outfit": "scholar_robe", "topColor": "#1E3A5F", "accentColor": "#10B981", "headwear": "turban", "headwearColor": "#F8FAFC", "facialHair": "full_beard", "hairColor": "#E5E7EB", "ageRole": "elder", "build": "stout" },`,
    `    "VILLAGER_1": { "skinColor": "#E2B896", "outfit": "vest", "topColor": "#B45309", "headwear": "cap", "facialHair": "mustache", "build": "regular" }`,
    `  },`,
    `  "scenes": [`,
    `    {`,
    `      "sceneIndex": 0,`,
    `      "setting": "lake_shore",`,
    `      "weather": "sunny",`,
    `      "mood": "bright_day",`,
    `      "setDressing": [],`,
    `      "effects": { "yogurtRipple": false, "sunbeams": false },`,
    `      "camera": { "shot": "wide_group", "motion": "push_in" },`,
    `      "actors": [ { "castId": "HERO", "slot": "center_mid", "facing": "front_right", "pose": "kneel_dig", "expression": "focused", "heldItem": "none", "talking": false, "actionBeats": [ { "startPct": 0.0, "pose": "kneel_dig", "expression": "focused", "heldItem": "none" }, { "startPct": 0.5, "pose": "explain", "expression": "happy", "heldItem": "ladle" } ] } ],`,
    `      "props": [ { "id": "clay_yogurt_bowl", "slot": "prop_right_near", "surface": "ground", "scale": 1.15, "fillLevel": 1.0, "showSpoon": true } ]`,
    `    }`,
    `  ]`,
    `}`
  ].filter(Boolean).join('\n');

  const res = await coder.callStrongCoderModel({
    parts: [{ text: prompt }],
    jsonMode: true,
    maxOutputTokens: 7000,
    temperature: 0.30,
    apiKey,
    apiKeys,
    localLlm
  });
  let parsed = aiProviderRouter.extractJsonClean(res.text);
  if (!parsed || typeof parsed !== 'object') {
    const retryRes = await coder.callStrongCoderModel({
      parts: [{ text: `${prompt}\n\nIMPORTANT: Return ONLY a raw JSON object starting with { and ending with }. NO markdown code fences.` }],
      jsonMode: true,
      maxOutputTokens: 6144,
      temperature: 0.15,
      apiKey,
      apiKeys,
      localLlm
    });
    parsed = aiProviderRouter.extractJsonClean(retryRes.text);
  }
  if (!parsed || typeof parsed !== 'object') {
    throw new Error(`Direktör JSON yanıtı çözümlenemedi (${res.model}).`);
  }
  return { blueprint: unwrapJsonObject(parsed), model: res.model };
}

function writeDirectedRemotionProject({ projectDir, timeline, blueprint }) {
  fs.mkdirSync(projectDir, { recursive: true });
  fs.writeFileSync(path.join(projectDir, 'timeline.json'), JSON.stringify(timeline, null, 2), 'utf8');
  fs.writeFileSync(path.join(projectDir, 'blueprint.json'), JSON.stringify(blueprint, null, 2), 'utf8');

  const indexJs = `import React from 'react';
import { Composition, registerRoot } from 'remotion';
import { DirectedFilm3D } from '@world3d/DirectedFilm3D.jsx';

export const Root = () => (
  <Composition
    id="DirectedFilm3D"
    component={DirectedFilm3D}
    durationInFrames={${Math.max(30, timeline.totalFrames || 150)}}
    fps={${timeline.fps || 30}}
    width={1080}
    height={1920}
    defaultProps={{ timeline: { fps: 30, totalFrames: 150, shots: [] }, blueprint: { scenes: [], cast: {} } }}
  />
);
registerRoot(Root);
`;
  const entry = path.join(projectDir, 'index.js');
  fs.writeFileSync(entry, indexJs, 'utf8');
  return entry;
}

function makeDirectedWebpackOverride(currentConfig) {
  const prevModules = (currentConfig.resolve && currentConfig.resolve.modules) || [];
  const prevAlias = (currentConfig.resolve && currentConfig.resolve.alias) || {};
  return {
    ...currentConfig,
    resolve: {
      ...currentConfig.resolve,
      modules: [NODE_MODULES_DIR, ...prevModules],
      alias: {
        ...prevAlias,
        '@world3d': WORLD3D_COMPONENTS_DIR,
        react: path.join(NODE_MODULES_DIR, 'react'),
        'react-dom': path.join(NODE_MODULES_DIR, 'react-dom'),
        three: path.join(NODE_MODULES_DIR, 'three'),
        remotion: path.join(NODE_MODULES_DIR, 'remotion'),
        '@react-three/fiber': path.join(NODE_MODULES_DIR, '@react-three', 'fiber'),
        '@remotion/three': path.join(NODE_MODULES_DIR, '@remotion', 'three')
      }
    }
  };
}

/**
 * Full 3-Role Orchestrator:
 *   1 Gemini call (Director plans blueprint)
 *   + 0 API calls (Site tidies & solves layout/frustum + bundles ONCE)
 *   + 1 Gemini Vision call per QA round (Director grades & returns concrete fixes[] -> Site applies & re-renders ONLY fixed scenes!)
 */
async function renderDirected3DFilm({
  topic = '',
  fact = '',
  scenes = [],
  targetAccount = 'EPOCH',
  nicheId = 'chaos',
  lang = 'en',
  fps = 30,
  jobDir,
  outputVideoPath,
  apiKey = '',
  apiKeys = null,
  directorApiKey = '',
  directorApiKeys = null,
  localLlm = null,
  narrationPath = '',
  ffmpegBin = 'ffmpeg',
  minQaScore = 9,
  maxQaRounds = 6,
  strictQaGate = undefined,
  enableFinalVideoAudit = undefined,
  enableVisionQa = undefined,
  theaterMode = true,
  hybrid3d = true,
  visualStyle = 'roblox_toy',
  skipSpriteNetwork = false,
  skipBackdropNetwork = false,
  maxVideoAuditRounds = 2,
  videoAuditWaveDelaysMs = undefined,
  videoAuditFetchImpl = undefined
}) {
  const useTheaterMode = Boolean(theaterMode);
  const useVisionQa = enableVisionQa != null ? Boolean(enableVisionQa) : !useTheaterMode;
  const useStrictQaGate = strictQaGate != null ? Boolean(strictQaGate) : !useTheaterMode;
  const useFinalVideoAudit = enableFinalVideoAudit != null ? Boolean(enableFinalVideoAudit) : !useTheaterMode;
  const effVisualStyle = useTheaterMode ? String(visualStyle || 'roblox_toy') : visualStyle;
  fs.mkdirSync(jobDir, { recursive: true });
  const bundler = require('@remotion/bundler');
  const renderer = require('@remotion/renderer');
  const avail = remotionRenderer.checkRemotionAvailability();
  const browserExecutable = avail.browserExecutable || undefined;

  const mergedKeys = world3dDirector.mergeDirectorAndWriterKeys({ directorApiKey, directorApiKeys, apiKey, apiKeys });
  const primaryKey = mergedKeys[0] || '';
  const hostAccount = String(targetAccount || nicheId || 'EPOCH').trim().toUpperCase();
  const effLang = String(lang || 'en').trim().toLowerCase() === 'tr' ? 'tr' : 'en';

  // Stage 1: Exact timeline
  let cursor = 0;
  const shots = scenes.map((sc, i) => {
    const text = String((sc && sc.text) || '').trim();
    const visualHint = String((sc && (sc.visualHint || sc.visual_prompt || sc.image_prompt)) || '').trim();
    const visualScreenplay = (sc && (sc.visualScreenplay || sc.visual_screenplay)) || null;
    const durSec = Number(sc && sc.durationSec) || Math.max(3.6, Math.min(7.0, text.split(/\s+/).length * 0.4 + 1.0));
    const durationFrames = Math.max(18, Math.round(durSec * fps));
    const startFrame = cursor;
    cursor += durationFrames;
    const words = Array.isArray(sc && sc.words) && sc.words.length ? sc.words : [];
    return { index: i, id: `scene_${i}`, text, visualHint, visualScreenplay, startSec: Number((startFrame / fps).toFixed(3)), durationSec: Number(durSec.toFixed(3)), startFrame, durationFrames, words };
  });
  const timeline = { topic, fps, totalFrames: Math.max(30, cursor), shots };

  // Stage 2 (Role 1): Use pre-built Phase 3 Visual Screenplay Contract directly if present, otherwise auto-generate via Expert #2!
  const hasPrebuiltContracts = shots.some((s) => s.visualScreenplay && Array.isArray(s.visualScreenplay.actors) && s.visualScreenplay.actors.length > 0);
  let rawPlan;
  let directorModel = 'local';
  if (hasPrebuiltContracts && scenes.some((s) => s && s.visualScreenplayCast)) {
    const firstCast = scenes.find((s) => s && s.visualScreenplayCast).visualScreenplayCast || {};
    const firstMeta = scenes.find((s) => s && (s.visualScreenplayEra || s.visualScreenplayHistorical)) || scenes[0] || {};
    const topicTextAll = `${topic} ${fact} ${shots.map((s) => s.text || '').join(' ')}`;
    rawPlan = {
      era: firstMeta.visualScreenplayEra || 'modern_everyday',
      isHistorical: Boolean(firstMeta.visualScreenplayHistorical) || world3dDirector.isHistoricalOrFolkTopic(topicTextAll),
      cast: firstCast,
      scenes: shots.map((s) => (s.visualScreenplay ? { ...s.visualScreenplay, sceneIndex: s.index } : { sceneIndex: s.index, actors: [], props: [] }))
    };
    directorModel = 'visual_screenplay_contract';
    telemetry.update({ stage: 'render', label: 'Detaylı 3D görsel senaryo derleniyor', percent: 30 });
    telemetry.event('✅ Stüdyodan gelen detaylı 3D Görsel Senaryo sözleşmesi doğrudan uygulanıyor!', 'ok');
  } else {
    telemetry.update({
      stage: 'render',
      label: 'Detaylı 3D görsel senaryo oluşturuluyor',
      percent: 25,
      sceneCurrent: 0,
      sceneTotal: shots.length,
      round: 0,
      maxRounds: Math.max(1, maxQaRounds),
      lockedCount: 0
    });
    telemetry.event(`🎬 2. Uzman: ${shots.length} sahne için detaylı 3D Görsel Senaryo otomatik hazırlanıyor...`, 'info');
    try {
      const plannedSp = await screenplayPlanner.generateCinematicVisualScreenplay({
        topic,
        fact,
        scenes: shots.map((s) => ({ narration: s.text, text: s.text })),
        nicheId,
        lang: effLang,
        localLlm
      });
      const sp = plannedSp && plannedSp.screenplay;
      const hasCast = sp && sp.cast && Object.keys(sp.cast).length > 0;
      const hasActors = sp && Array.isArray(sp.scenes) && sp.scenes.some((sc) => Array.isArray(sc.actors) && sc.actors.length > 0);
      if (hasCast && hasActors) {
        for (let i = 0; i < shots.length; i++) {
          const matchedSc = sp.scenes.find((sc) => Number(sc.sceneIndex) === i) || sp.scenes[i] || null;
          if (matchedSc) shots[i].visualScreenplay = matchedSc;
        }
        rawPlan = {
          era: sp.era || 'modern_everyday',
          isHistorical: Boolean(sp.isHistorical) || world3dDirector.isHistoricalOrFolkTopic(`${topic} ${fact} ${shots.map((s) => s.text || '').join(' ')}`),
          musicMood: sp.musicMood || 'mystery_history',
          cast: sp.cast,
          scenes: sp.scenes.map((sc, idx) => ({ ...sc, sceneIndex: Number.isInteger(Number(sc.sceneIndex)) ? Number(sc.sceneIndex) : idx }))
        };
        directorModel = plannedSp.source || 'visual_screenplay_auto';
        telemetry.update({ percent: 30, activeModel: telemetry.formatFriendlyModelName(directorModel) });
        telemetry.event(`✅ 2. Uzman: Detaylı 3D Görsel Senaryo otomatik üretildi (${telemetry.formatFriendlyModelName(directorModel)})`, 'ok');
      }
    } catch (spErr) {
      console.warn(`[directed-3d] Otomatik görsel senaryo atlandı, Role 1 planlayıcıya geçiliyor: ${String((spErr && spErr.message) || spErr).slice(0, 140)}`);
    }

    if (!rawPlan) {
      console.log(`[directed-3d] Role 1 (Direktör): ${shots.length} sahne yerleşim planı hazırlanıyor (tek API çağrısı)...`);
      telemetry.update({ stage: 'render', label: '3D sahne yerleşim planı yazılıyor', percent: 26 });
      telemetry.event(`🎬 ${shots.length} sahnelik 3D yerleşim planı hazırlanıyor...`, 'info');
      try {
        const planned = await planDirectorStageBlueprint({
          topic, fact, timedScenes: shots, nicheId, hostAccount, lang: effLang,
          apiKey: primaryKey, apiKeys: mergedKeys, localLlm
        });
        rawPlan = planned.blueprint;
        directorModel = planned.model;
        telemetry.update({ percent: 30, activeModel: telemetry.formatFriendlyModelName(directorModel) });
        telemetry.event(`✅ 3D yerleşim planı hazır (${telemetry.formatFriendlyModelName(directorModel)})`, 'ok');
      } catch (err) {
        const msg = String((err && err.message) || err);
        if (/429|quota|RESOURCE_EXHAUSTED/i.test(msg)) {
          const qErr = new Error('Ücretsiz AI API kotası/hız limiti doldu (HTTP 429). Araçlar → AI Motoru (0 TL) bölümünden yedek Groq / OpenRouter / Mistral anahtarı ekle veya kısa süre bekleyip tekrar dene.');
          qErr.code = 'API_QUOTA_EXHAUSTED';
          throw qErr;
        }
        throw err;
      }
    }
  }

  // Stage 2B (Asset Forge): Match 16 .glb models + saved blueprints & sculpt ALL missing 3D objects/accessories/wall items!
  telemetry.update({ stage: 'render', label: '2. Görsel Senaryo: GLB eşleştirme & eksik 3D nesneler çiziliyor', percent: 31 });
  let forgeResult = { matchedGlbs: [], matchedBuiltins: [], matchedSavedBlueprints: [], forgedCount: 0, forgedBlueprints: {}, combinedBlueprints: {}, sources: {}, inventorySummary: {} };
  try {
    forgeResult = await assetForge.prepareAssetsForScreenplay({
      screenplay: rawPlan,
      topic,
      era: rawPlan.era,
      isHistorical: rawPlan.isHistorical,
      jobDir,
      localLlm,
      skipAiForge: useTheaterMode
    });
  } catch (forgeErr) {
    console.warn(`[directed-3d] Asset Forge atlandı: ${String((forgeErr && forgeErr.message) || forgeErr).slice(0, 140)}`);
  }

  // Stage 3 (Role 2): Deterministic tidy & layout solver + locked theater blocking + 2.5D sprites + bundle ONCE!
  let blueprint = tidyAndSolveBlueprint(rawPlan, {
    timedScenes: shots,
    topic,
    nicheId,
    hostAccount,
    lang: effLang,
    theaterMode: useTheaterMode,
    visualStyle: effVisualStyle
  });
  if (useTheaterMode) {
    if (hybrid3d !== false) {
      try {
        await hybridBackdrop.attachHybridBackdropsToBlueprint(blueprint, {
          topic,
          ffmpegBin: getFfmpegExe(ffmpegBin),
          skipNetwork: Boolean(skipBackdropNetwork)
        });
        const pSum = Object.entries(blueprint.hybridBackdropProviders || {}).map(([k, v]) => `${k}:${v}`).join(', ');
        telemetry.event(`🖼️ Hibrit 3D Diorama arka planları hazır (${blueprint.hybridBackdropCount || 0} sahne · ${pSum || 'scenic'})!`, 'ok');
      } catch (bgErr) {
        console.warn(`[directed-3d] Hibrit arka plan atlandı: ${String((bgErr && bgErr.message) || bgErr).slice(0, 140)}`);
      }
    }
    try {
      await spriteForge.attach25DSpritesToBlueprint(blueprint, {
        topic,
        jobDir,
        timedShots: shots,
        ffmpegBin: getFfmpegExe(ffmpegBin),
        skipNetwork: skipSpriteNetwork
      });
      telemetry.event(`🧸 Roblox 3D Kilitli Tiyatro Kalıpları + 2.5D Eşya aktif (${blueprint.spriteCount || 0} özel illüstrasyon eşya)!`, 'ok');
    } catch (spErr) {
      console.warn(`[directed-3d] 2.5D sprite forge atlandı: ${String((spErr && spErr.message) || spErr).slice(0, 140)}`);
    }
  }
  const projectDir = path.join(jobDir, 'directed_3d');
  const stillsDir = path.join(jobDir, 'directed_stills');
  fs.mkdirSync(stillsDir, { recursive: true });

  // Compile & persist BOTH exhaustive 1,000–2,000+ line production documents (jobDir + parent job root)!
  try {
    const masterDoc = screenplayPlanner.compileMasterVisualScreenplayDocument({
      topic, fact, screenplay: blueprint, timedShots: shots, fps
    });
    const forgeDoc = assetForge.compileAssetForgeMasterDocument({
      topic, screenplay: blueprint, forgeResult
    });
    const saveDirs = [jobDir];
    const parentJobDir = path.dirname(jobDir);
    if (parentJobDir && parentJobDir !== jobDir && fs.existsSync(parentJobDir)) {
      saveDirs.push(parentJobDir);
    }
    for (const d of saveDirs) {
      fs.mkdirSync(d, { recursive: true });
      fs.writeFileSync(path.join(d, 'visual_screenplay_master.md'), masterDoc.markdown, 'utf8');
      fs.writeFileSync(path.join(d, 'visual_screenplay_master.json'), JSON.stringify(masterDoc.json, null, 2), 'utf8');
      fs.writeFileSync(path.join(d, 'visual_asset_forge.md'), forgeDoc.markdown, 'utf8');
      fs.writeFileSync(path.join(d, 'visual_asset_forge.json'), JSON.stringify(forgeDoc.json, null, 2), 'utf8');
    }
    telemetry.event(`📜 1. Görsel Senaryo (${masterDoc.lineCount} satır kare-kare) & 🛠️ 2. 3D Çizim Paketi (${forgeResult.matchedGlbs.length} GLB + ${forgeResult.forgedCount} yeni 3D çizim, ${forgeDoc.lineCount} satır) hazır!`, 'ok');
  } catch (docErr) {
    console.warn(`[directed-3d] Master doküman çıktısı yazılamadı: ${String((docErr && docErr.message) || docErr).slice(0, 140)}`);
  }

  const entryPoint = writeDirectedRemotionProject({ projectDir, timeline, blueprint });
  console.log(`[directed-3d] Role 2 (Sitem): Yerleşim/zemin/kamera çözüldü → tek seferlik bundle derleniyor...`);
  telemetry.update({ stage: 'render', label: '3D sahne motoru derleniyor', percent: 34 });
  telemetry.event('⚙️ 3D motor derleniyor (tek seferlik paket)...', 'info');
  const serveUrl = await bundler.bundle({
    entryPoint,
    publicDir: path.join(__dirname, 'assets'),
    webpackOverride: makeDirectedWebpackOverride,
    onProgress: () => {}
  });

  let chosenGl = 'angle';
  let comp;
  try {
    comp = await renderer.selectComposition({ serveUrl, id: 'DirectedFilm3D', inputProps: { timeline, blueprint }, browserExecutable, chromiumOptions: { gl: 'angle' }, timeoutInMilliseconds: 120000 });
    chosenGl = 'angle';
  } catch {
    comp = await renderer.selectComposition({ serveUrl, id: 'DirectedFilm3D', inputProps: { timeline, blueprint }, browserExecutable, chromiumOptions: { gl: 'swiftshader' }, timeoutInMilliseconds: 120000 });
    chosenGl = 'swiftshader';
  }
  comp = { ...comp, props: { timeline, blueprint }, durationInFrames: timeline.totalFrames, fps, width: 1080, height: 1920 };

  // Stage 4 (Role 3): Vision QA inspect → concrete fixes[] + autoHeal → re-render ONLY fixed scenes (NO re-bundle!)
  const lockedScenes = new Set();
  const qaHistory = [];
  let lastOverall = 0;
  let allPassed = false;
  let toRender = shots.map((s) => s.index);

  if (!useVisionQa) {
    // Option 1 fast single-pass preview: render 1 hero still from scene 0 and go straight to MP4!
    try {
      const previewFrame = Math.min(timeline.totalFrames - 1, shots[0].startFrame + Math.max(1, Math.round(shots[0].durationFrames * 0.45)));
      const previewOut = path.join(stillsDir, 'scene_0.png');
      await renderer.renderStill({
        composition: comp,
        serveUrl,
        output: previewOut,
        frame: previewFrame,
        inputProps: { timeline, blueprint },
        browserExecutable,
        chromiumOptions: { gl: chosenGl },
        timeoutInMilliseconds: 120000
      });
      telemetry.update({
        previewPath: previewOut,
        previewLabel: 'Roblox 3D Tiyatro Sahnesi (Kilitli Kalıp)',
        percent: 68,
        sceneCurrent: shots.length,
        sceneTotal: shots.length,
        lockedCount: shots.length
      });
    } catch {}
    for (const s of shots) lockedScenes.add(s.index);
    allPassed = true;
    lastOverall = 10;
    telemetry.event('🎭 Roblox 3D Kilitli Tiyatro Kalıpları + 2.5D Eşya hazır — tek turda final render başlatılıyor!', 'ok');
  }

  for (let r = 1; r <= (useVisionQa ? Math.max(1, maxQaRounds) : 0); r++) {
    console.log(`[directed-3d] Role 3 (Tur ${r}/${maxQaRounds}): ${toRender.length} sahne karesi render ediliyor (kilitli=${lockedScenes.size}/${shots.length})...`);
    const currentProps = { timeline, blueprint };
    comp = { ...comp, props: currentProps };

    for (let ti = 0; ti < toRender.length; ti++) {
      const sIdx = toRender[ti];
      const sh = shots[sIdx];
      const scObj = (blueprint.scenes || []).find((x) => Number(x.sceneIndex) === sIdx);
      const subShots = (scObj && Array.isArray(scObj.subShots) && scObj.subShots.length >= 2) ? scObj.subShots.slice(0, 3) : null;
      const pFrames = subShots
        ? subShots.map((ss) => {
            const midPct = ((Number(ss.startPct) || 0) + (Number(ss.endPct != null ? ss.endPct : 1))) * 0.5;
            return Math.min(timeline.totalFrames - 1, sh.startFrame + Math.max(1, Math.round(sh.durationFrames * Math.max(0.05, Math.min(0.95, midPct)))));
          })
        : [
            Math.min(timeline.totalFrames - 1, sh.startFrame + Math.max(1, Math.round(sh.durationFrames * 0.15))),
            Math.min(timeline.totalFrames - 1, sh.startFrame + Math.round(sh.durationFrames * 0.50)),
            Math.min(timeline.totalFrames - 1, sh.startFrame + Math.min(sh.durationFrames - 1, Math.round(sh.durationFrames * 0.85)))
          ];
      while (pFrames.length < 3) {
        pFrames.push(Math.min(timeline.totalFrames - 1, sh.startFrame + Math.min(sh.durationFrames - 1, Math.round(sh.durationFrames * 0.85))));
      }
      const stagePct = 36 + Math.round(((lockedScenes.size + (ti / Math.max(1, toRender.length)) * Math.max(1, shots.length - lockedScenes.size) * 0.6) / Math.max(1, shots.length)) * 32);
      telemetry.update({
        stage: 'render',
        label: `Tur ${r}/${maxQaRounds} · Sahne ${sIdx + 1}/${shots.length} (3 an: Baş/Orta/Bitiş)`,
        percent: Math.min(68, stagePct),
        sceneCurrent: sIdx + 1,
        sceneTotal: shots.length,
        round: r,
        maxRounds: maxQaRounds,
        lockedCount: lockedScenes.size
      });
      telemetry.event(`🎨 ${sIdx + 1}/${shots.length} sahne 3 anı renderlanıyor (Tur ${r}: %15 · %50 · %85)...`, 'info');
      const panelPaths = [];
      for (let pi = 0; pi < pFrames.length; pi++) {
        const panelOut = path.join(stillsDir, `scene_${sIdx}_p${pi}.png`);
        await renderer.renderStill({
          composition: comp,
          serveUrl,
          output: panelOut,
          frame: pFrames[pi],
          inputProps: currentProps,
          browserExecutable,
          chromiumOptions: { gl: chosenGl },
          timeoutInMilliseconds: 120000
        });
        panelPaths.push(panelOut);
      }
      const midOut = panelPaths[1];
      const stillOutPath = path.join(stillsDir, `scene_${sIdx}.png`);
      try { fs.copyFileSync(midOut, stillOutPath); } catch {}
      const stripOutPath = path.join(stillsDir, `scene_${sIdx}_strip.jpg`);
      aiProviderRouter.stitchThreePanelFilmstrip(panelPaths, stripOutPath, getFfmpegExe(ffmpegBin));
      telemetry.update({
        previewPath: midOut,
        previewLabel: `Sahne ${sIdx + 1}/${shots.length} · Tur ${r} (3'lü Şerit)`
      });
      telemetry.event(`📸 ${sIdx + 1}/${shots.length} hareketli şerit alındı (Baş | Orta | Bitiş)`, 'info');
    }

    const castKeysList = Object.keys(blueprint.cast || {}).join(', ');
    const describeSceneState = (sIdx) => {
      const sc = (blueprint.scenes || []).find((x) => Number(x.sceneIndex) === sIdx);
      if (!sc) return '';
      const acts = (sc.actors || []).map((a) => `${a.castId}(x=${a.x},z=${a.z},body=${a.bodyTarget || a.rotationY},look=${a.lookTarget || '-'},L=${a.leftHandItem || 'none'}/${a.leftArmPose || '-'},R=${a.rightHandItem || a.heldItem || 'none'}/${a.rightArmPose || '-'},pose=${a.pose}${a.dialogueQuote ? `,quote="${a.dialogueQuote}"` : ''})`).join(', ') || 'NONE';
      const ints = (sc.interactions || []).map((it) => `${it.actor}[${it.type}]->${it.target}`).join(', ');
      const prs = (sc.props || []).map((p) => `${p.id}(x=${p.x},z=${p.z})`).join(', ') || 'NONE';
      const cam = sc.camera ? `shot=${sc.camera.shot},motion=${sc.camera.motion},zoom=${sc.camera.zoomAdjust || 0}` : 'default';
      const sh = shots[sIdx];
      const contract = (sh && sh.visualScreenplay ? screenplayPlanner.formatSceneContractForQa(sh.visualScreenplay) : '') || (sh && sh.visualHint) || '';
      return `[actors: ${acts}${ints ? ` | interactions: ${ints}` : ''} | props: ${prs} | cam: ${cam}]${contract ? `\n  VISUAL CONTRACT: ${contract}` : ''}`;
    };
    const buildQaPrompt = (batchShots) => [
      `You are the HEAD DIRECTOR inspecting ${batchShots.length} 3-panel chronological motion strips (Round ${r}).`,
      `EACH IMAGE = ONE SCENE showing 3 moments left-to-right: [LEFT = 15% Start | CENTER = 50% Mid | RIGHT = 85% End].`,
      `Check BOTH composition AND MOTION across all 3 panels: Does the character/camera progress naturally? Are costumes, props, and expressions accurate to the narration?`,
      `TOPIC: "${topic}" | ERA: ${blueprint.era}`,
      `LANGUAGE RULE: Write ALL strings inside "summary" and "defects[]" in clear, natural TURKISH (Türkçe)! Example: "Eksik oyuncu kadrosu: Bütün köy gülmek için sahnede yok." Keep JSON keys, op names, castId, propId, pose, expression, slot, and shot values in English.`,
      `AVAILABLE CAST IDs (USE THESE EXACT IDs!): ${castKeysList}`,
      `STYLE CALIBRATION: Stylized low-poly / Roblox-Toy / Pixar-Oval 3D animation (NOT photorealistic!).`,
      `IMPORTANT GRADING RULE: NEVER deduct points for stylized low-poly house simplicity, spoon/ladle size, or grounded clay bowls. Focus ONLY on real defects: edge cropping (head/feet cut off on ANY of the 3 panels), character overlap/clipping, floating props, missing narration characters, frozen/identical static poses across all 3 panels, completely wrong pose/expression, sparse empty background, or era errors. If those are clean, you MUST score 9/10 or 10/10!`,
      `FRAMING ANTI-HALLUCINATION RULE: ONLY report edge cropping if a character's head literally touches/is cut off by the TOP border or shoes literally touch/are cut off by the BOTTOM border of a panel. If you see sky/background above every character's head and floor/grass below their shoes, framing is CLEAN — NEVER invent cropping defects!`,
      `YOGURT BOWL RULE: NEVER delete clay_yogurt_bowl when narration mentions yogurt — either keep it grounded or set heldItem: 'yogurt_bowl'.`,
      `ENGINE CAPABILITIES: Hand items: 'none|ladle|yogurt_bowl|cup|lantern|bag|hammer|trowel|sword|shield'. Clay bowls ('clay_yogurt_bowl') sit grounded on shore/floor. Poses: 'neutral|explain|point_up|point_laugh|cheer|laugh_doubled_over|crouch|kneel_dig|facepalm|shrug_confused|gasp_cover_mouth|thinking|wave|wave_both|shiver_cold|shield_rain'. Facing: 'front|front_left|front_right|left|right|back'.`,
      `When scoring < ${minQaScore}, return concrete positional/motion/hand/interaction fixes[] using ONLY the AVAILABLE CAST IDs above:`,
      `Available ops: { "op": "set_actor_hands", "castId": "...", "leftHandItem": "yogurt_bowl", "rightHandItem": "ladle", "leftArmPose": "hold_bowl_front", "rightArmPose": "scoop_and_pour" } | { "op": "set_actor_orientation", "castId": "...", "bodyTarget": "lake|HODJA|profile_right|camera", "lookTarget": "..." } | { "op": "set_interaction", "type": "arm_on_shoulder|pour_into|hand_over_object|whisper_to|drop_impact", "actor": "...", "target": "...", "hand": "left|right", "liquidColor": "#FFFDF7" } | { "op": "set_dialogue_cue", "castId": "...", "quoteWords": "..." } | { "op": "pull_camera_back", "amount": 1.0 } | { "op": "push_camera_in", "amount": 0.5 } | { "op": "change_camera_shot", "shot": "wide_group|medium_two|closeup_hero|heroic_low|three_quarter_action|side_two_shot|over_shoulder_left|over_shoulder_right|closeup_dialogue", "motion": "push_in|pull_out|pan_left|pan_right|orbit_left|orbit_right|crane_up" } | { "op": "set_actor_beats", "castId": "...", "beats": [{ "startPct": 0.0, "pose": "...", "expression": "...", "heldItem": "..." }, { "startPct": 0.5, "pose": "...", "expression": "...", "heldItem": "..." }] } | { "op": "set_set_dressing", "modules": ["mountain_peaks_vista", "market_stalls_awnings"] } | { "op": "add_actor", "castId": "...", "slot": "left_mid|right_mid|center_mid", "x": -0.9, "z": 0.2, "pose": "laugh_doubled_over", "expression": "happy" } | { "op": "remove_actor", "castId": "..." } | { "op": "move_actor", "castId": "...", "slot": "...", "x": 0, "z": 0, "facing": "front|back", "rotationY": 0 } | { "op": "spread_actors", "minGap": 1.08 } | { "op": "set_actor_pose", "castId": "...", "pose": "...", "expression": "...", "heldItem": "none|ladle|yogurt_bowl|...", "facing": "front|back" } | { "op": "add_prop", "propId": "clay_yogurt_bowl", "slot": "prop_front_center", "x": 0, "z": 0.65, "surface": "ground" } | { "op": "move_prop", "propId": "...", "x": 0, "z": 0.65 } | { "op": "remove_prop", "propId": "..." } | { "op": "ground_prop", "propId": "..." } | { "op": "change_setting", "setting": "lake_shore", "mood": "bright_day", "yogurtRipple": true }`,
      `CONTRACT RULE: Characters do NOT need to face the camera if their VISUAL CONTRACT specifies facing the lake or each other. Verify hands, pouring streams, shoulder contacts, and speaking mouth match the VISUAL CONTRACT!`,
      ...batchShots.map((s) => `Scene ${s.index}: "${s.text}" ${describeSceneState(s.index)}`),
      `Return STRICT JSON: { "overall_score": 1-10, "approved": true|false, "summary": "Türkçe özet", "scenes": [ { "sceneIndex": ${batchShots[0] ? batchShots[0].index : 0}, "score": 1-10, "defects": ["Türkçe hata açıklaması"], "fixes": [] } ] }`
    ].join('\n');

    const ffExe = getFfmpegExe(ffmpegBin);
    const unlockedShots = shots.filter((s) => !lockedScenes.has(s.index));
    const inspectShots = unlockedShots.length ? unlockedShots : shots;
    const groqKeyCount = aiProviderRouter.resolveOrderedKeys('groq').length;
    // Strict Groq 7,000 ITPM protection: always send at most 2 compact strips per batch!
    const qaBatchSize = 2;
    const qaBatchDelayMs = groqKeyCount >= 3 ? 600 : (groqKeyCount === 2 ? 1800 : 4000);
    const useBatchedFreeVision = inspectShots.length > qaBatchSize && aiProviderRouter.hasAnyFreeProvider(localLlm);
    let verdict;
    let qaModelLabel = '';
    const parseQaJson = async (rawRes, retryParts) => {
      const clean = aiProviderRouter.extractJsonClean(rawRes && rawRes.text);
      if (clean && typeof clean === 'object') return { parsed: clean, model: rawRes.model };
      const retryRes = await coder.callStrongCoderModel({
        parts: [{ text: `${retryParts[0].text}\n\nIMPORTANT: Output ONLY raw valid JSON starting with { and ending with }. NO markdown fences, NO commentary.` }, ...retryParts.slice(1)],
        jsonMode: true,
        maxOutputTokens: 1600,
        temperature: 0.1,
        apiKey: primaryKey,
        apiKeys: mergedKeys,
        localLlm
      });
      const clean2 = aiProviderRouter.extractJsonClean(retryRes && retryRes.text);
      if (clean2 && typeof clean2 === 'object') return { parsed: clean2, model: retryRes.model };
      throw new Error(`Direktör Vision JSON çözümlenemedi (${retryRes.model || rawRes.model}).`);
    };

    try {
      if (useBatchedFreeVision) {
        const batchResults = [];
        for (let bStart = 0; bStart < inspectShots.length; bStart += qaBatchSize) {
          if (bStart > 0) await new Promise((r) => setTimeout(r, qaBatchDelayMs));
          const batchShots = inspectShots.slice(bStart, bStart + qaBatchSize);
          const batchLabel = batchShots.map((s) => `${s.index + 1}/${shots.length}`).join(' & ');
          telemetry.update({
            label: `Sahne ${batchLabel} yapay zekâ tarafından inceleniyor`,
            sceneCurrent: batchShots[0] ? batchShots[0].index + 1 : 0,
            sceneTotal: shots.length
          });
          telemetry.event(`👁️ ${batchLabel} yapay zekâ tarafından inceleniyor...`, 'info');
          const inspectBatchSlice = async (sliceShots) => {
            const sliceParts = [{ text: buildQaPrompt(sliceShots) }];
            for (const sh of sliceShots) {
              const stripPath = path.join(stillsDir, `scene_${sh.index}_strip.jpg`);
              if (fs.existsSync(stripPath)) {
                sliceParts.push({ inlineData: { mimeType: 'image/jpeg', data: fs.readFileSync(stripPath).toString('base64') } });
                continue;
              }
              const p = path.join(stillsDir, `scene_${sh.index}.png`);
              const prep = aiProviderRouter.prepareVisionStillJpeg(p, ffExe, 480);
              if (prep && prep.data) {
                sliceParts.push({ inlineData: { mimeType: prep.mimeType, data: prep.data } });
              }
            }
            const sRes = await coder.callStrongCoderModel({
              parts: sliceParts, jsonMode: true, maxOutputTokens: 1200, temperature: 0.15,
              apiKey: primaryKey, apiKeys: mergedKeys, localLlm
            });
            return parseQaJson(sRes, sliceParts);
          };

          const parsedBatches = [];
          try {
            parsedBatches.push(await inspectBatchSlice(batchShots));
          } catch (batchErr) {
            const bErrMsg = String((batchErr && batchErr.message) || batchErr);
            if (batchShots.length > 1 && /413|Request too large|Payload Too Large|PAYLOAD_TOO_LARGE|ITPM/i.test(bErrMsg)) {
              telemetry.event(`ℹ️ Groq 7K girdi sınırı nedeniyle ${batchLabel} tek tek inceleniyor...`, 'info');
              for (const singleShot of batchShots) {
                parsedBatches.push(await inspectBatchSlice([singleShot]));
              }
            } else {
              throw batchErr;
            }
          }

          for (const parsedBatch of parsedBatches) {
            qaModelLabel = qaModelLabel || parsedBatch.model;
            const bVerdict = unwrapJsonObject(parsedBatch.parsed);
            batchResults.push({ ...bVerdict, _model: parsedBatch.model });
            const friendly = telemetry.formatFriendlyModelName(parsedBatch.model);
            for (const sr of (Array.isArray(bVerdict.scenes) ? bVerdict.scenes : [])) {
              const si = Number(sr && sr.sceneIndex);
              const scScore = Number(sr && sr.score) || 0;
              const defectText = Array.isArray(sr && sr.defects) && sr.defects.length ? sr.defects.join('; ').slice(0, 140) : '';
              if (scScore >= minQaScore) {
                telemetry.event(`✅ ${si + 1}/${shots.length} ${friendly} tarafından onaylandı (${scScore}/10 — kilitlendi!)`, 'ok');
              } else {
                telemetry.event(`❌ ${si + 1}/${shots.length} ${friendly} tarafından beğenilmedi (${scScore}/10${defectText ? ` — sebebi: ${defectText}` : ''}) → düzeltiliyor`, 'warn');
              }
            }
          }
        }
        const mergedScenes = [];
        const summaries = [];
        for (const bv of batchResults) {
          if (bv && Array.isArray(bv.scenes)) mergedScenes.push(...bv.scenes);
          if (bv && bv.summary) summaries.push(String(bv.summary));
        }
        // Carry forward already-locked >=9/10 scenes so they never regress or waste API quota
        for (const sh of shots) {
          if (lockedScenes.has(sh.index) && !mergedScenes.some((ms) => Number(ms && ms.sceneIndex) === sh.index)) {
            mergedScenes.push({ sceneIndex: sh.index, score: minQaScore, defects: [], fixes: [] });
          }
        }
        mergedScenes.sort((a, b) => Number(a.sceneIndex) - Number(b.sceneIndex));
        const mScores = mergedScenes.map((x) => Number(x && x.score) || 0).filter((n) => n > 0);
        const avg = mScores.length ? Number((mScores.reduce((a, b) => a + b, 0) / mScores.length).toFixed(1)) : 0;
        verdict = {
          overall_score: avg,
          approved: avg >= minQaScore && mergedScenes.every((s) => (Number(s && s.score) || 0) >= minQaScore),
          summary: summaries.join(' | ').slice(0, 500),
          scenes: mergedScenes
        };
      } else {
        const inspectLabel = inspectShots.map((s) => `${s.index + 1}/${shots.length}`).join(', ');
        telemetry.event(`👁️ ${inspectLabel} yapay zekâ tarafından inceleniyor...`, 'info');
        const parts = [{ text: buildQaPrompt(inspectShots) }];
        for (const sh of inspectShots) {
          const stripPath = path.join(stillsDir, `scene_${sh.index}_strip.jpg`);
          if (fs.existsSync(stripPath)) {
            parts.push({ inlineData: { mimeType: 'image/jpeg', data: fs.readFileSync(stripPath).toString('base64') } });
            continue;
          }
          const p = path.join(stillsDir, `scene_${sh.index}.png`);
          const prep = aiProviderRouter.prepareVisionStillJpeg(p, ffExe, 480);
          if (prep && prep.data) {
            parts.push({ inlineData: { mimeType: prep.mimeType, data: prep.data } });
          } else if (fs.existsSync(p)) {
            parts.push({ inlineData: { mimeType: 'image/png', data: fs.readFileSync(p).toString('base64') } });
          }
        }
        const qaRes = await coder.callStrongCoderModel({
          parts, jsonMode: true, maxOutputTokens: 1600, temperature: 0.15,
          apiKey: primaryKey, apiKeys: mergedKeys, localLlm
        });
        const parsedFull = await parseQaJson(qaRes, parts);
        qaModelLabel = parsedFull.model;
        verdict = unwrapJsonObject(parsedFull.parsed);
        const friendly = telemetry.formatFriendlyModelName(qaModelLabel);
        const vScenes = Array.isArray(verdict && verdict.scenes) ? verdict.scenes.slice() : [];
        for (const sr of vScenes) {
          const si = Number(sr && sr.sceneIndex);
          if (!lockedScenes.has(si)) {
            const scScore = Number(sr && sr.score) || 0;
            const defectText = Array.isArray(sr && sr.defects) && sr.defects.length ? sr.defects.join('; ').slice(0, 140) : '';
            if (scScore >= minQaScore) {
              telemetry.event(`✅ ${si + 1}/${shots.length} ${friendly} tarafından onaylandı (${scScore}/10 — kilitlendi!)`, 'ok');
            } else {
              telemetry.event(`❌ ${si + 1}/${shots.length} ${friendly} tarafından beğenilmedi (${scScore}/10${defectText ? ` — sebebi: ${defectText}` : ''}) → düzeltiliyor`, 'warn');
            }
          }
        }
        for (const sh of shots) {
          if (lockedScenes.has(sh.index) && !vScenes.some((ms) => Number(ms && ms.sceneIndex) === sh.index)) {
            vScenes.push({ sceneIndex: sh.index, score: minQaScore, defects: [], fixes: [] });
          }
        }
        vScenes.sort((a, b) => Number(a.sceneIndex) - Number(b.sceneIndex));
        const vScores = vScenes.map((x) => Number(x && x.score) || 0).filter((n) => n > 0);
        const vAvg = vScores.length ? Number((vScores.reduce((a, b) => a + b, 0) / vScores.length).toFixed(1)) : Number(verdict.overall_score || 0);
        verdict = {
          ...verdict,
          overall_score: vAvg,
          approved: vAvg >= minQaScore && vScenes.every((s) => (Number(s && s.score) || 0) >= minQaScore),
          scenes: vScenes
        };
      }
    } catch (err) {
      const msg = String((err && err.message) || err);
      if (/429|quota|RESOURCE_EXHAUSTED/i.test(msg)) {
        const qErr = new Error('Ücretsiz AI API kotası/hız limiti doldu (HTTP 429). Araçlar → AI Motoru (0 TL) bölümünden yedek Groq / OpenRouter / Mistral anahtarı ekle veya kısa süre bekleyip tekrar dene.');
        qErr.code = 'API_QUOTA_EXHAUSTED';
        throw qErr;
      }
      throw err;
    }

    const qaRes = { model: qaModelLabel || 'ai-router' };
    const scenesReport = Array.isArray(verdict.scenes) ? verdict.scenes : [];
    const scores = scenesReport.map((x) => Number(x && x.score) || 0).filter((n) => n > 0);
    lastOverall = Number(verdict.overall_score) || (scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : 0);

    for (const sr of scenesReport) {
      const si = Number(sr.sceneIndex);
      if (Number.isInteger(si) && si >= 0 && si < shots.length && (Number(sr.score) || 0) >= minQaScore) {
        lockedScenes.add(si);
      }
    }

    if (lockedScenes.size === shots.length && lastOverall >= minQaScore) {
      qaHistory.push({ round: r, model: qaRes.model, overallScore: lastOverall, summary: verdict.summary || '', scenes: scenesReport, appliedFixes: [] });
      allPassed = true;
      break;
    }
    if (r >= maxQaRounds) {
      qaHistory.push({ round: r, model: qaRes.model, overallScore: lastOverall, summary: verdict.summary || '', scenes: scenesReport, appliedFixes: [] });
      break;
    }

    // Surgical Per-Scene Visual Screenplay Rewrite: ONLY failing scenes get a new visual screenplay;
    // ALL approved/other scenes are frozen in preservedScenesMap and remain 100% byte-for-byte untouched!
    const failingReports = scenesReport.filter((sr) => {
      const si = Number(sr && sr.sceneIndex);
      return Number.isInteger(si) && si >= 0 && si < shots.length && !lockedScenes.has(si) && (Number(sr.score) || 0) < minQaScore;
    });
    const rewriteOut = await applyPerSceneScreenplayRewrite({
      blueprint,
      shots,
      failingReports,
      verdict,
      topic,
      era: blueprint.era,
      isHistorical: blueprint.isHistorical,
      nicheId,
      hostAccount,
      lang: effLang,
      minQaScore,
      jobDir,
      localLlm
    });
    blueprint = rewriteOut.blueprint;
    fs.writeFileSync(path.join(projectDir, 'blueprint.json'), JSON.stringify(blueprint, null, 2), 'utf8');
    // Refresh master screenplay document on disk so user always sees the latest rewritten frames
    try {
      const refreshedDoc = screenplayPlanner.compileMasterVisualScreenplayDocument({
        topic, fact, screenplay: blueprint, timedShots: shots, fps
      });
      const saveDirs = [jobDir];
      const parentJobDir = path.dirname(jobDir);
      if (parentJobDir && parentJobDir !== jobDir && fs.existsSync(parentJobDir)) saveDirs.push(parentJobDir);
      for (const d of saveDirs) {
        fs.writeFileSync(path.join(d, 'visual_screenplay_master.md'), refreshedDoc.markdown, 'utf8');
        fs.writeFileSync(path.join(d, 'visual_screenplay_master.json'), JSON.stringify(refreshedDoc.json, null, 2), 'utf8');
      }
    } catch {}
    qaHistory.push({ round: r, model: qaRes.model, overallScore: lastOverall, summary: verdict.summary || '', scenes: scenesReport, appliedFixes: rewriteOut.fixLog, rewrittenSceneIndices: rewriteOut.rewrittenIndices });
    toRender = rewriteOut.toRenderIndices.filter((i) => !lockedScenes.has(i));
    if (!toRender.length) {
      toRender = shots.map((s) => s.index).filter((i) => !lockedScenes.has(i));
    }
    console.log(`[directed-3d] Tur ${r} (${lastOverall}/10): ${rewriteOut.rewrittenIndices.length} sahneye yeni görsel senaryo yazıldı, ${rewriteOut.fixLog.length} sahne düzeltildi → tekrar render: [${toRender.join(', ')}]`);
  }

  const qaReportPath = path.join(jobDir, 'directed_qa_report.json');
  fs.writeFileSync(qaReportPath, JSON.stringify({
    topic, lang: effLang, era: blueprint.era, minQaScore, qaScore: lastOverall, qaApproved: allPassed,
    lockedCount: lockedScenes.size, totalScenes: shots.length, history: qaHistory
  }, null, 2), 'utf8');

  if (useStrictQaGate && !allPassed) {
    try { if (outputVideoPath && fs.existsSync(outputVideoPath)) fs.unlinkSync(outputVideoPath); } catch {}
    const err = new Error(`Süper Direktör kalite kapısı geçilmedi (${lastOverall}/10 < ${minQaScore}/10). Video çıktıya verilmedi.`);
    err.code = 'DIRECTOR_QA_REJECTED';
    err.qaScore = lastOverall;
    err.minQaScore = minQaScore;
    err.qaReportPath = qaReportPath;
    throw err;
  }

  // Stage 5: Full 1080x1920 @ 30fps MP4 Encode + Stereo Cinema Soundtrack (re-runnable after Stage B fixes!)
  const ffBin = getFfmpegExe(ffmpegBin);
  let cinemaScorePath = '';
  const encodeFinalMp4AndScore = async (labelSuffix = '') => {
    const finalProps = { timeline, blueprint };
    comp = { ...comp, props: finalProps };
    const framesDir = path.join(jobDir, 'directed_frames');
    fs.rmSync(framesDir, { recursive: true, force: true });
    fs.mkdirSync(framesDir, { recursive: true });
    telemetry.update({
      stage: 'render',
      label: `Final 3D video renderlanıyor${labelSuffix} (0/${timeline.totalFrames} kare)`,
      percent: 72,
      frameCurrent: 0,
      frameTotal: timeline.totalFrames,
      lockedCount: lockedScenes.size
    });
    telemetry.event(`🎞️ Final video (${timeline.totalFrames} kare)${labelSuffix} renderlanıyor...`, 'ok');
    let lastMilestone = 0;
    await renderer.renderFrames({
      composition: comp, serveUrl, outputDir: framesDir, imageFormat: 'jpeg', jpegQuality: 92,
      inputProps: finalProps, browserExecutable, chromiumOptions: { gl: chosenGl }, concurrency: 4, timeoutInMilliseconds: 600000,
      onProgress: ({ renderedFrames }) => {
        const rf = Math.max(0, Math.min(timeline.totalFrames, Number(renderedFrames) || 0));
        const frac = rf / Math.max(1, timeline.totalFrames);
        const pct = 72 + Math.round(frac * 22);
        const activeShot = shots.find((s) => rf >= s.startFrame && rf < s.startFrame + s.durationFrames) || shots[shots.length - 1];
        telemetry.update({
          percent: pct,
          frameCurrent: rf,
          frameTotal: timeline.totalFrames,
          sceneCurrent: activeShot ? activeShot.index + 1 : shots.length,
          label: `Final 3D render${labelSuffix}: ${rf}/${timeline.totalFrames} kare`
        });
        const m = Math.floor(frac * 4) * 25;
        if (m >= 25 && m > lastMilestone) {
          lastMilestone = m;
          telemetry.event(`🎞️ Final render %${m} (${rf}/${timeline.totalFrames} kare)`, 'info');
        }
      }
    });
    const firstFile = fs.readdirSync(framesDir).filter((f) => f.endsWith('.jpeg')).sort()[0] || 'element-000.jpeg';
    const digits = (firstFile.match(/\d+/) || ['000'])[0].length;
    const pat = /^element-/.test(firstFile) ? `element-%0${digits}d.jpeg` : `%0${digits}d.jpeg`;
    telemetry.update({ stage: 'render', label: 'Sinematik müzik ve MP4 birleştiriliyor', percent: 95 });
    telemetry.event('🎵 Sinematik müzik ve MP4 birleştiriliyor...', 'info');
    cp.execFileSync(ffBin, ['-y', '-framerate', String(fps), '-i', path.join(framesDir, pat), '-c:v', 'libx264', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-crf', '18', '-movflags', '+faststart', outputVideoPath], { stdio: 'pipe' });
    fs.rmSync(framesDir, { recursive: true, force: true });

    cinemaScorePath = '';
    try {
      const scoreOut = path.join(jobDir, 'cinema_score.wav');
      const sfxEvents = [];
      for (const sc of (Array.isArray(blueprint.scenes) ? blueprint.scenes : [])) {
        const sh = shots.find((x) => x.index === Number(sc && sc.sceneIndex));
        if (!sh || !Array.isArray(sc.insertCutaways)) continue;
        for (const cw of sc.insertCutaways) {
          if (!cw || !cw.sfx) continue;
          const evTime = Number((sh.startSec + (Number(cw.startPct) || 0) * sh.durationSec).toFixed(3));
          sfxEvents.push({ timeSec: evTime, type: cw.sfx, volume: cw.sfx === 'turbulence_rumble' ? 0.55 : 0.65 });
        }
      }
      const scoreRes = cinemaScoreEngine.renderCinemaScoreWav({
        timedScenes: shots.map((s) => ({ startSec: s.startSec, words: s.words })),
        totalDurationSec: timeline.totalFrames / fps,
        musicMood: blueprint.musicMood || 'comedy_playful',
        sfxEvents,
        outWavPath: scoreOut,
        hasVoice: true
      });
      if (scoreRes && scoreRes.ok && fs.existsSync(scoreOut)) cinemaScorePath = scoreOut;
    } catch {}
  };

  await encodeFinalMp4AndScore('');

  // Stage B: MANDATORY Final MP4 Native Video+Audio Watch Hard Gate!
  // Priority: OpenRouter :free Video+Audio Omni -> Super VL -> Gemma 4 (with patient cooldown waves)
  // Last resort ONLY after all native video waves fail: 1 frame every 2s -> Groq Qwen 3.8!
  const videoAuditHistory = [];
  let videoAuditPassed = !useFinalVideoAudit;
  let lastVideoScore = lastOverall;
  let lastVideoMode = 'skipped';
  let lastVideoModel = '';

  if (useFinalVideoAudit && aiProviderRouter.hasAnyFreeProvider(localLlm)) {
    const rounds = Math.max(1, Number(maxVideoAuditRounds) || 2);
    const audioForWatch = (narrationPath && fs.existsSync(narrationPath)) ? narrationPath : cinemaScorePath;
    for (let vr = 1; vr <= rounds; vr++) {
      telemetry.update({
        stage: 'video_qa',
        label: `Video+Ses Direktörü final MP4'ü izliyor (Tur ${vr}/${rounds})`,
        percent: 97
      });
      telemetry.event(`🎥 Final MP4 hazır! Video+Ses İzleyici (Nemotron Omni / Super VL) videoyu baştan sona izliyor (Tur ${vr}/${rounds})...`, 'info');

      const castKeysListB = Object.keys(blueprint.cast || {}).join(', ');
      const videoQaPrompt = [
        `You are the EXECUTIVE FILM DIRECTOR watching the COMPLETE rendered 1080x1920 3D animated short film (with voiceover audio if attached) from start to finish (Final Audit Round ${vr}/${rounds}).`,
        `TOPIC: "${topic}" | ERA: ${blueprint.era} | TOTAL DURATION: ${(timeline.totalFrames / fps).toFixed(1)}s`,
        `LANGUAGE RULE: Write "summary", "motion_notes", and all "defects[]" in clear natural TURKISH (Türkçe). Keep JSON keys, op names, castId, propId, pose, shot, motion in English.`,
        `AVAILABLE CAST IDs: ${castKeysListB}`,
        `STYLE CALIBRATION: Stylized low-poly / Roblox-Toy / Pixar-Oval 3D animation. NEVER nitpick simple low-poly geometry or wooden spoon size. Focus ONLY on real viewer-visible flaws: motion/action mismatches against narration, frozen characters across shots, edge cropping (head/feet cut off), character overlap/clipping, floating props, era errors, wrong costumes, missing characters, or poor camera pacing.`,
        `If the video is coherent, alive, well-framed, and matches the narration cleanly, score >= 9/10 and set approved=true!`,
        `Available repair ops inside scenes[].fixes[]: set_actor_hands | set_actor_orientation | set_interaction | set_dialogue_cue | pull_camera_back | push_camera_in | change_camera_shot | set_actor_beats | set_set_dressing | add_actor | remove_actor | move_actor | spread_actors | set_actor_pose | add_prop | move_prop | remove_prop | ground_prop | change_setting`,
        `CONTRACT VERIFICATION: Verify EVERY scene against its VISUAL CONTRACT below (body facing, gaze, left/right hand items, shoulder contacts, pouring streams, and who speaks with mouth moving). Characters do NOT need to face the camera!`,
        `TIMELINE & VISUAL CONTRACTS:`,
        ...shots.map((s) => {
          const contract = (s.visualScreenplay ? screenplayPlanner.formatSceneContractForQa(s.visualScreenplay) : '') || s.visualHint || '';
          return `  Scene ${s.index} (${s.startSec.toFixed(1)}s–${(s.startSec + s.durationSec).toFixed(1)}s): "${s.text}"${contract ? `\n    CONTRACT: ${contract}` : ''}`;
        }),
        `Return STRICT JSON ONLY:`,
        `{ "overall_score": 1-10, "approved": true|false, "audio_sync_ok": true|false, "motion_notes": "Türkçe hareket değerlendirmesi", "summary": "Türkçe genel özet", "scenes": [ { "sceneIndex": 0, "score": 1-10, "defects": [], "fixes": [] } ] }`
      ].join('\n');

      let watchRes = null;
      try {
        watchRes = await aiProviderRouter.callAiVideoWatch({
          videoPath: outputVideoPath,
          audioPath: audioForWatch,
          prompt: videoQaPrompt,
          workDir: path.join(jobDir, `video_audit_r${vr}`),
          jsonMode: true,
          maxOutputTokens: 2000,
          temperature: 0.15,
          ffmpegBin: ffBin,
          localLlm,
          waveDelaysMs: videoAuditWaveDelaysMs,
          fetchImpl: videoAuditFetchImpl,
          onStatus: (st) => {
            if (!st || typeof st !== 'object') return;
            if (st.phase === 'trying_native') {
              telemetry.event(`🎬 Video+Ses izleme denemesi: ${telemetry.formatFriendlyModelName(st.model)} (Dalga ${st.wave}/${st.maxWaves}${st.hasAudio ? ' · sesli' : ''})...`, 'info');
            } else if (st.phase === 'cooldown') {
              telemetry.event(`⏳ Video modelleri yoğun — ${st.delaySec}s soğutma beklenip tekrar denenecek (Dalga ${st.wave}/${st.maxWaves})...`, 'warn');
            } else if (st.phase === 'fallback_2s') {
              telemetry.event(`🎞️ ${st.message}`, 'warn');
            } else if (st.phase === 'fallback_2s_local_sheet') {
              telemetry.update({
                stage: 'video_qa',
                label: `Yerel AI 2sn kare şeridi izliyor (${st.sheetIndex}/${st.totalSheets})`,
                percent: 97
              });
              telemetry.event(`🎞️ 2sn kare şeridi ${st.sheetIndex}/${st.totalSheets} (${st.startSec}s–${st.endSec}s) yerel AI tarafından izleniyor...`, 'info');
            }
          }
        });
      } catch (watchErr) {
        const wMsg = String((watchErr && watchErr.message) || watchErr).slice(0, 220);
        videoAuditHistory.push({ round: vr, ok: false, error: wMsg });
        telemetry.event(`❌ Final Video İzleyici ulaşılamadı: ${wMsg}`, 'error');
        break;
      }

      const parsedVideo = aiProviderRouter.extractJsonClean(watchRes && (watchRes.rawText || watchRes.text));
      const vObj = unwrapJsonObject(parsedVideo || {});
      const vScenes = Array.isArray(vObj.scenes) ? vObj.scenes : [];
      const vScores = vScenes.map((x) => Number(x && x.score) || 0).filter((n) => n > 0);
      const vScore = Number(vObj.overall_score) || (vScores.length ? Number((vScores.reduce((a, b) => a + b, 0) / vScores.length).toFixed(1)) : 0);
      lastVideoScore = vScore;
      lastVideoMode = watchRes.mode || 'unknown';
      lastVideoModel = watchRes.model || '';
      const friendly = telemetry.formatFriendlyModelName(lastVideoModel);
      const modeTag = lastVideoMode === 'native_video_audio'
        ? 'Video+Ses'
        : (lastVideoMode === 'native_video' ? 'Video' : '2sn Kare Şeridi');
      const vSummary = String(vObj.summary || vObj.motion_notes || '').slice(0, 180);

      videoAuditHistory.push({
        round: vr,
        ok: true,
        mode: lastVideoMode,
        model: lastVideoModel,
        provider: watchRes.provider,
        overallScore: vScore,
        approved: Boolean(vObj.approved),
        audioSyncOk: vObj.audio_sync_ok,
        summary: vSummary,
        motionNotes: String(vObj.motion_notes || ''),
        scenes: vScenes
      });

      const passedThisRound = (vScore >= minQaScore) || (vObj.approved === true && vScore >= minQaScore - 0.5);
      if (passedThisRound) {
        videoAuditPassed = true;
        telemetry.event(`✅ Final MP4 ${friendly} [${modeTag}] tarafından izlenip onaylandı (${vScore}/10 — indirilmeye hazır!)`, 'ok');
        break;
      }

      if (vr < rounds) {
        telemetry.event(`❌ Final Video Direktörü (${friendly} [${modeTag}]) sorun buldu (${vScore}/10${vSummary ? `: ${vSummary}` : ''}) → görsel senaryo düzenlenip MP4 yenileniyor...`, 'warn');
        const repaired = applyDirectorCorrections(blueprint, { scenes: vScenes }, { minQaScore, timedScenes: shots, topic, nicheId, hostAccount, lang: effLang });
        blueprint = repaired.blueprint;

        // Real Stage B visual-screenplay self-repair loop for failing scenes!
        const faultyFeedback = vScenes
          .filter((vs) => vs && (Number(vs.score) || 0) < minQaScore && Number.isFinite(Number(vs.sceneIndex)))
          .map((vs) => {
            const idx = Number(vs.sceneIndex);
            const curBp = (blueprint.scenes || []).find((sc) => Number(sc.sceneIndex) === idx) || null;
            return {
              sceneIndex: idx,
              narration: (shots[idx] && shots[idx].text) || '',
              currentScene: (shots[idx] && shots[idx].visualScreenplay) || curBp,
              score: Number(vs.score) || 0,
              defects: Array.isArray(vs.defects) ? vs.defects : [],
              motionNotes: String(vObj.motion_notes || '')
            };
          });
        if (!faultyFeedback.length && shots.length > 0) {
          const fallbackIdx = [0, Math.max(0, shots.length - 1)];
          for (const idx of [...new Set(fallbackIdx)]) {
            const curBp = (blueprint.scenes || []).find((sc) => Number(sc.sceneIndex) === idx) || null;
            faultyFeedback.push({
              sceneIndex: idx,
              narration: (shots[idx] && shots[idx].text) || '',
              currentScene: (shots[idx] && shots[idx].visualScreenplay) || curBp,
              score: vScore,
              defects: vSummary ? [vSummary] : ['Hareket, kamera açısı ve oyunculuk kalitesini güçlendir.'],
              motionNotes: String(vObj.motion_notes || '')
            });
          }
        }
        if (faultyFeedback.length > 0 && typeof screenplayPlanner.repairFaultyScenesInScreenplay === 'function') {
          try {
            const spFix = await screenplayPlanner.repairFaultyScenesInScreenplay({
              topic,
              era: blueprint.era,
              isHistorical: Boolean(blueprint.isHistorical),
              cast: blueprint.cast || {},
              scenes: shots.map((s) => ({ narration: s.text, text: s.text })),
              failedFeedback: faultyFeedback.slice(0, 4),
              lang: effLang,
              localLlm
            });
            if (spFix && spFix.ok && Array.isArray(spFix.repairedScenes) && spFix.repairedScenes.length > 0) {
              const patchedIds = [];
              for (const rep of spFix.repairedScenes) {
                const ri = Number(rep.sceneIndex);
                if (!Number.isFinite(ri) || !shots[ri]) continue;
                shots[ri].visualScreenplay = rep;
                const bpIdx = (blueprint.scenes || []).findIndex((sc) => Number(sc.sceneIndex) === ri);
                if (bpIdx >= 0) {
                  blueprint.scenes[bpIdx] = { ...blueprint.scenes[bpIdx], ...rep, sceneIndex: ri };
                } else {
                  blueprint.scenes.push({ ...rep, sceneIndex: ri });
                }
                patchedIds.push(ri + 1);
              }
              if (patchedIds.length > 0) {
                blueprint = tidyAndSolveBlueprint(blueprint, { timedScenes: shots, topic, nicheId, hostAccount, lang: effLang });
                telemetry.event(`✍️ Final Video Direktörü hatalı sahnelerin (Sahne ${patchedIds.join(', ')}) görsel senaryosunu baştan düzenledi (${telemetry.formatFriendlyModelName(spFix.source)}) → MP4 yenileniyor...`, 'info');
              }
            }
          } catch {}
        }

        fs.writeFileSync(path.join(projectDir, 'blueprint.json'), JSON.stringify(blueprint, null, 2), 'utf8');
        await encodeFinalMp4AndScore(` (Onarım ${vr + 1})`);
      } else {
        telemetry.event(`❌ Final Video Direktörü (${friendly} [${modeTag}]) onay vermedi (${vScore}/10 < ${minQaScore}/10)${vSummary ? `: ${vSummary}` : ''}`, 'error');
      }
    }

    // Persist updated Stage B audit into directed_qa_report.json
    try {
      fs.writeFileSync(qaReportPath, JSON.stringify({
        topic, lang: effLang, era: blueprint.era, minQaScore,
        qaScore: lastOverall, qaApproved: allPassed,
        lockedCount: lockedScenes.size, totalScenes: shots.length,
        history: qaHistory,
        finalVideoAudit: {
          enabled: true,
          passed: videoAuditPassed,
          score: lastVideoScore,
          mode: lastVideoMode,
          model: lastVideoModel,
          history: videoAuditHistory
        }
      }, null, 2), 'utf8');
    } catch {}

    if (useStrictQaGate && !videoAuditPassed) {
      try { if (outputVideoPath && fs.existsSync(outputVideoPath)) fs.unlinkSync(outputVideoPath); } catch {}
      const lastHistErr = [...videoAuditHistory].reverse().find((h) => h && !h.ok && h.error);
      const errMsg = lastVideoMode === 'skipped'
        ? `Final Video Direktörü bağlantı/kota hatası nedeniyle videoyu izleyemedi: ${lastHistErr ? lastHistErr.error : 'AI sağlayıcısı yanıt vermedi'}`
        : `Final Video Direktörü onayı geçilmedi (${lastVideoScore}/10 < ${minQaScore}/10 · mod=${lastVideoMode}). Video çıktıya verilmedi.`;
      const vErr = new Error(errMsg);
      vErr.code = 'DIRECTOR_QA_REJECTED';
      vErr.qaScore = lastVideoScore;
      vErr.minQaScore = minQaScore;
      vErr.qaReportPath = qaReportPath;
      throw vErr;
    }
  }

  return {
    outputVideoPath,
    cinemaScorePath,
    musicMood: blueprint.musicMood || '',
    directorModel: `directed3d:${directorModel}`,
    totalFrames: timeline.totalFrames,
    durationSec: Number((timeline.totalFrames / fps).toFixed(2)),
    qaScore: lastOverall,
    qaApproved: allPassed,
    videoAuditScore: lastVideoScore,
    videoAuditMode: lastVideoMode,
    videoAuditModel: lastVideoModel,
    videoAuditPassed,
    qaReportPath
  };
}

/**
 * Surgical Per-Scene Visual Screenplay Rewrite for Stage 4 QA:
 * Rewrites ONLY the failing scenes (e.g. 3/8) with a brand-new visual screenplay tailored to their
 * reported defects and forges any new 3D assets they introduce, while freezing EVERY non-failing
 * scene byte-for-byte in preservedScenesMap!
 */
async function applyPerSceneScreenplayRewrite({
  blueprint,
  shots = [],
  failingReports = [],
  verdict = {},
  topic = '',
  era = 'modern_everyday',
  isHistorical = false,
  nicheId = 'epoch',
  hostAccount = 'EPOCH',
  lang = 'en',
  minQaScore = 9,
  jobDir = '',
  localLlm = null,
  fetchImpl = fetch,
  skipAiForge = false
} = {}) {
  let workingBp = JSON.parse(JSON.stringify(blueprint || {}));
  const safeShots = Array.isArray(shots) ? shots : [];
  const failingIdxSet = new Set(
    (Array.isArray(failingReports) ? failingReports : [])
      .map((sr) => Number(sr && sr.sceneIndex))
      .filter((n) => Number.isInteger(n) && n >= 0)
  );
  if (!failingIdxSet.size) {
    return { blueprint: workingBp, rewrittenIndices: [], fixLog: [], toRenderIndices: [] };
  }

  // Freeze EVERY non-failing scene verbatim!
  const preservedScenesMap = new Map();
  for (const sc of (workingBp.scenes || [])) {
    const idx = Number(sc && sc.sceneIndex);
    if (!failingIdxSet.has(idx)) {
      preservedScenesMap.set(idx, JSON.parse(JSON.stringify(sc)));
    }
  }

  // Compute canonical story setting (majority non-modern_studio_3d setting)
  const stCounts = new Map();
  for (const sc of (workingBp.scenes || [])) {
    const st = String((sc && sc.setting) || '');
    if (st && st !== 'modern_studio_3d') stCounts.set(st, (stCounts.get(st) || 0) + 1);
  }
  let primarySetting = '';
  let maxC = 0;
  for (const [st, cnt] of stCounts.entries()) {
    if (cnt > maxC) { maxC = cnt; primarySetting = st; }
  }

  const failingListLabel = [...failingIdxSet].sort((a, b) => a - b).map((i) => `${i + 1}/${Math.max(1, safeShots.length)}`).join(', ');
  try {
    telemetry.event(`📝 ${failingListLabel} için tespit edilen hataları gideren yeni Görsel Senaryo yazılıyor (diğer sahneler kilitli/korunuyor)...`, 'info');
  } catch {}

  const failedFeedback = failingReports.map((sr) => {
    const idx = Number(sr.sceneIndex);
    return {
      sceneIndex: idx,
      score: Number(sr.score) || 0,
      narration: (safeShots[idx] && safeShots[idx].text) || '',
      defects: Array.isArray(sr.defects) ? sr.defects : [],
      currentScene: (workingBp.scenes || []).find((x) => Number(x.sceneIndex) === idx) || null
    };
  });

  const rewrittenSet = new Set();
  try {
    const spRepair = await screenplayPlanner.repairFaultyScenesInScreenplay({
      topic,
      era: era || workingBp.era || 'modern_everyday',
      isHistorical: Boolean(isHistorical || workingBp.isHistorical),
      cast: workingBp.cast || {},
      primarySetting,
      scenes: safeShots.map((s) => ({ narration: (s && s.text) || '', text: (s && s.text) || '' })),
      failedFeedback,
      lang,
      localLlm,
      fetchImpl
    });
    if (spRepair && spRepair.ok && Array.isArray(spRepair.repairedScenes)) {
      for (const repSc of spRepair.repairedScenes) {
        const rIdx = Number(repSc && repSc.sceneIndex);
        if (!failingIdxSet.has(rIdx)) continue;
        // Forge any new 3D objects introduced specifically for this rewritten scene!
        try {
          const singleForge = await assetForge.prepareAssetsForScreenplay({
            screenplay: {
              era: workingBp.era || era,
              isHistorical: Boolean(workingBp.isHistorical || isHistorical),
              cast: workingBp.cast || {},
              customBlueprints: workingBp.customBlueprints || {},
              scenes: [repSc]
            },
            topic,
            era: workingBp.era || era,
            isHistorical: Boolean(workingBp.isHistorical || isHistorical),
            jobDir,
            localLlm,
            fetchImpl,
            skipAiForge
          });
          if (singleForge && singleForge.combinedBlueprints) {
            workingBp.customBlueprints = { ...(workingBp.customBlueprints || {}), ...singleForge.combinedBlueprints };
          }
        } catch {}

        if (safeShots[rIdx]) safeShots[rIdx].visualScreenplay = repSc;
        const pos = (workingBp.scenes || []).findIndex((x) => Number(x.sceneIndex) === rIdx);
        if (pos >= 0) workingBp.scenes[pos] = repSc;
        else {
          workingBp.scenes = Array.isArray(workingBp.scenes) ? workingBp.scenes : [];
          workingBp.scenes.push(repSc);
        }
        rewrittenSet.add(rIdx);
        try {
          telemetry.event(`✅ ${rIdx + 1}/${Math.max(1, safeShots.length)} için yeni Görsel Senaryo uygulandı: ${String(repSc.summaryTr || repSc.setting || '').slice(0, 110)}`, 'ok');
        } catch {}
      }
    }
  } catch (rwErr) {
    console.warn(`[directed-3d] Sahne bazlı görsel senaryo yeniden yazımı atlandı: ${String((rwErr && rwErr.message) || rwErr).slice(0, 140)}`);
  }

  // Apply deterministic fixes / autoHeal ONLY to failing scenes NOT already rewritten (or to layer defect auto-heals safely)
  const remainingReports = failingReports.filter((sr) => !rewrittenSet.has(Number(sr && sr.sceneIndex)));
  let fixLog = [];
  let fixedByPatches = [];
  if (remainingReports.length > 0) {
    const corrected = applyDirectorCorrections(workingBp, { ...verdict, scenes: remainingReports }, {
      minQaScore,
      timedScenes: safeShots,
      topic,
      nicheId,
      hostAccount,
      lang
    });
    workingBp = corrected.blueprint;
    fixLog = corrected.fixLog || [];
    fixedByPatches = corrected.fixedSceneIndices || [];
    for (const fl of fixLog) {
      const desc = (Array.isArray(fl.appliedTr) && fl.appliedTr.length) ? fl.appliedTr.join(', ') : fl.applied.join(', ');
      try {
        telemetry.event(`🛠️ ${fl.sceneIndex + 1}/${Math.max(1, safeShots.length)} düzeltildi: ${desc}`, 'info');
      } catch {}
    }
  }

  // Re-tidy ONLY so rewritten scenes receive exact seating/orientation/camera math,
  // THEN restore every preserved (non-failing) scene verbatim byte-for-byte!
  workingBp = tidyAndSolveBlueprint(workingBp, { timedScenes: safeShots, topic, nicheId, hostAccount, lang });
  for (let i = 0; i < (workingBp.scenes || []).length; i++) {
    const idx = Number(workingBp.scenes[i] && workingBp.scenes[i].sceneIndex);
    if (preservedScenesMap.has(idx)) {
      workingBp.scenes[i] = preservedScenesMap.get(idx);
    }
  }
  workingBp.scenes.sort((a, b) => Number(a.sceneIndex) - Number(b.sceneIndex));

  const toRenderIndices = [...new Set([...rewrittenSet, ...fixedByPatches, ...failingIdxSet])].sort((a, b) => a - b);
  return {
    blueprint: workingBp,
    rewrittenIndices: [...rewrittenSet].sort((a, b) => a - b),
    fixLog,
    toRenderIndices
  };
}

module.exports = {
  SLOT_COORDS,
  STORYKIT_PROP_IDS,
  MODERN_FORBIDDEN_PROPS,
  NICHE_VISUAL_STYLE_MAP,
  VALID_WORLD_IDS,
  VALID_SET_DRESSING_IDS,
  normalizeSettingId,
  normalizeOutfitId,
  normalizeHeadwearId,
  normalizeExpressionId,
  resolveNicheVisualStyle,
  inferWeatherFromText,
  resolveCastKey,
  resolveTargetOrientation,
  resolveDialogueWindows,
  solveInteractionContacts,
  solveActorLayout,
  sanitizeChairlessPose,
  planDirectorStageBlueprint,
  tidyAndSolveBlueprint,
  applyDirectorCorrections,
  applyPerSceneScreenplayRewrite,
  autoHealFromDefectText,
  writeDirectedRemotionProject,
  makeDirectedWebpackOverride,
  renderDirected3DFilm
};
