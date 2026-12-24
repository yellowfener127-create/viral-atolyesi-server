/**
 * Tam Boyutlu 3D Oyun Motoru Yönetmeni (World3D Director).
 * - 29 3D dünya + 70 çok parçalı PBR/animasyonlu 3D obje + Gemini'nin kayıtlı/yeni JSON blueprint'lerini yönetir.
 * - Her sahnede çoklu karakter oyunculuğu (1-4 aktör, yürüme, el eşyaları, oturma, masaya koyma, karıştırma)
 *   ve fiziksel tabanlı yerleşik obje koreografisi (ground y=0, tabletop y=0.89, moveTo, animAction) kurgular.
 * - `renderWorld3DFilm` ile 1080x1920 30fps ANGLE WebGL H.264 MP4 + senkron SFX üretir.
 */

const fs = require('fs');
const path = require('path');
const cp = require('child_process');
const coder = require('./autonomous-story-coder');
const directorEngine = require('./director-engine');
const world3dCatalog = require('./world3d-catalog');
const sfxSynthesizer = require('./sfx-synthesizer');
const cinemaScoreEngine = require('./cinematic-score-engine');
const remotionRenderer = require('./remotion-renderer');
const shareNudgeLib = require('./share-nudge');
const ACCOUNT_MASCOT_LIST = Object.freeze([
  { key: 'EPOCH', niche: 'myths', outfit: 'Bordo Hoodie + Yuvarlak Gözlük', topColor: '#9F1239' },
  { key: 'LOGIC', niche: 'myths', outfit: 'Gri Hoodie + Bere + Gözlük', topColor: '#F1F5F9' },
  { key: 'CHAOS', niche: 'chaos', outfit: 'Turuncu Hoodie + Dikenli Saç', topColor: '#EA580C' },
  { key: 'SIGNAL', niche: 'chaos', outfit: 'Mavi Ceket + Saç Bandı + Kare Gözlük', topColor: '#0284C7' },
  { key: 'THERAPY', niche: 'therapy', outfit: 'Zümrüt Hoodie + Bob Saç', topColor: '#10B981' },
  { key: 'NEURO', niche: 'therapy', outfit: 'Mor Hoodie + Kıvırcık Saç + Gözlük', topColor: '#7C3AED' },
  { key: 'ORIGIN', niche: 'origins', outfit: 'Amber Hoodie + Şapka', topColor: '#D97706' },
  { key: 'CHRONO', niche: 'origins', outfit: 'Krem Trençkot + Gözlük', topColor: '#EAB308' },
  { key: 'COSMOS', niche: 'whatif', outfit: 'Lacivert Ceket + Atkuyruğu', topColor: '#1D4ED8' },
  { key: 'BIO', niche: 'whatif', outfit: 'Beyaz Laboratuvar Ceketi', topColor: '#14B8A6' }
]);

const NICHE_WORLD_POOLS = Object.freeze({
  myths: ['ancient_arena_3d', 'great_wall_mountains_3d', 'stormy_skyline_3d', 'science_lab_3d', 'museum_gallery_3d', 'cottage_fireplace_3d', 'hologram_classroom_3d', 'crystal_observatory_3d', 'modern_studio_3d'],
  chaos: ['office_boardroom_3d', 'cafe_interior_3d', 'dining_room_3d', 'cozy_living_room_3d', 'city_street_park_3d', 'split_comparison_stage_3d', 'alien_plaza_3d', 'modern_studio_3d'],
  therapy: ['brain_neural_tunnel_3d', 'ocean_abyss_3d', 'space_cosmos_3d', 'bedroom_night_3d', 'forest_meadow_3d', 'alien_balcony_3d', 'deep_space_signal_3d', 'cozy_living_room_3d', 'modern_studio_3d'],
  origins: ['historic_workshop_3d', 'airplane_cabin_3d', 'factory_floor_3d', 'time_tunnel_3d', 'village_path_exterior_3d', 'cottage_fireplace_3d', 'museum_gallery_3d', 'crystal_observatory_3d', 'hologram_classroom_3d'],
  whatif: ['dining_room_3d', 'apartment_curb_3d', 'cozy_living_room_3d', 'luxury_mansion_3d', 'village_path_exterior_3d', 'cottage_fireplace_3d', 'rooftop_hero_3d', 'football_stadium_3d', 'hospital_room_3d', 'bank_vault_3d', 'office_boardroom_3d', 'alien_balcony_3d', 'alien_plaza_3d', 'hologram_classroom_3d', 'crystal_observatory_3d', 'deep_space_signal_3d'],
  jokes: ['balcony_facade_3d', 'custom_stage_3d', 'cafe_interior_3d', 'city_street_park_3d', 'dining_room_3d', 'cozy_living_room_3d', 'airplane_cabin_3d', 'hospital_room_3d', 'village_path_exterior_3d', 'cottage_fireplace_3d', 'office_boardroom_3d']
});

const VALID_VFX = new Set(['none', 'floating_dust', 'sunbeams', 'neural_pulses', 'sparks', 'bubbles', 'lightning_storm', 'money_rain', 'confetti']);
const VALID_POSES = new Set([
  'neutral', 'explain', 'point_up', 'point_target', 'shock', 'defensive', 'thinking', 'wave', 'hold_phone',
  'show_phone', 'tap_phone', 'answer_phone', 'adjust_glasses', 'drop_item', 'admire_window', 'gasp_cover_mouth',
  'place_on_table', 'hand_over', 'pick_up', 'stir_pot', 'sit', 'guard_stance', 'open_door', 'ride_horse',
  'hammer_forge', 'inspect_artifact', 'kneel_dig', 'hold_object', 'argue_gesture', 'cheer',
  'balcony_gaze', 'low_grav_hop', 'reach_object', 'summon_holo', 'operate_instrument', 'send_beacon',
  'laugh_sit', 'lean_forward_sit',
  'fall_air', 'catch_arms', 'sip_tea', 'shrug_confused', 'facepalm', 'point_laugh'
]);
const VALID_EXPRESSIONS = new Set(['neutral', 'happy', 'shocked', 'worried', 'curious', 'angry']);
const VALID_HELD_ITEMS = new Set([
  'none', 'briefcase', 'paper', 'ladle', 'lantern', 'cup', 'bag', 'hammer', 'trowel', 'sword', 'shield', 'phone',
  'tea_glass', 'mug', 'broom', 'gavel', 'stethoscope', 'tray', 'newspaper'
]);
const STAMP_FLOATING_PROP_IDS = new Set(['red_cross_stamp_3d', 'green_check_stamp_3d']);
const PROP_ACTION_POSES = new Set(['hammer_forge', 'inspect_artifact', 'kneel_dig', 'stir_pot', 'place_on_table', 'open_door', 'pick_up']);

function computeStoryRotationY(act, allActors = [], props = []) {
  if (!act || !Array.isArray(act.position)) return 0;
  const ax = Number(act.position[0]) || 0;
  const az = Number(act.position[2]) || 0;
  const pose = String(act.pose || 'neutral');
  const validProps = (Array.isArray(props) ? props : []).filter((p) => p && Array.isArray(p.position) && !STAMP_FLOATING_PROP_IDS.has(p.id));
  const focusProp = validProps.find((p) => p.id !== 'dining_table_set_3d') || validProps[0] || null;

  // 1) Prop-action pose: orient 70% toward prop, 30% toward camera
  if (PROP_ACTION_POSES.has(pose) && focusProp) {
    const dx = (Number(focusProp.position[0]) || 0) - ax;
    const dz = (Number(focusProp.position[2]) || 0) - az;
    if (Math.hypot(dx, dz) > 0.08) {
      const propAngle = Math.atan2(dx, dz);
      const blended = propAngle * 0.7;
      return Number(Math.max(-1.35, Math.min(1.35, blended)).toFixed(2));
    }
  }

  // 1.5) Seated actors face cleanly away from furniture backrest (assigned by real seat)
  if (pose === 'sit' && act._seatRotY != null && Number.isFinite(Number(act._seatRotY))) {
    return Number(Number(act._seatRotY).toFixed(2));
  }

  // 2) Multi-actor conversation/interaction: natural 3/4 profile facing each other (unless solo wave to viewer)
  const actorsList = Array.isArray(allActors) ? allActors : [];
  if (actorsList.length >= 2 && pose !== 'wave') {
    const others = actorsList.filter((other) => {
      if (!other || other === act || !Array.isArray(other.position)) return false;
      return Math.hypot((Number(other.position[0]) || 0) - ax, (Number(other.position[2]) || 0) - az) >= 0.05;
    });
    if (others.length) {
      others.sort((o1, o2) => Math.hypot(o1.position[0] - ax, o1.position[2] - az) - Math.hypot(o2.position[0] - ax, o2.position[2] - az));
      const partner = others[0];
      const dx = (Number(partner.position[0]) || 0) - ax;
      const dz = (Number(partner.position[2]) || 0) - az;
      if (Math.abs(dx) >= 0.08) {
        const sign = dx > 0 ? 1 : -1;
        const rawAngle = Math.atan2(dx, Math.max(0.18, Math.abs(dz)));
        const mag = Math.max(0.72, Math.min(0.82, Math.abs(rawAngle) * 0.68));
        return Number((sign * mag).toFixed(2));
      }
    }
  }

  // 3) Fallback gentle angle toward prop or natural camera-offset turn
  if (focusProp && pose !== 'wave') {
    const dx = (Number(focusProp.position[0]) || 0) - ax;
    if (Math.abs(dx) > 0.15) return Number((dx > 0 ? 0.36 : -0.36).toFixed(2));
  }
  return ax < -0.1 ? 0.24 : (ax > 0.1 ? -0.24 : 0.14);
}

const GROUNDED_PROP_IDS = new Set([
  'luxury_sedan_3d',
  'luxury_sports_car_3d',
  'old_rusty_car_3d',
  'car_3d',
  'horse_3d',
  'dining_table_set_3d',
  'fireplace_hearth_3d',
  'cooking_pot_stove_3d',
  'wooden_doorway_3d',
  'grocery_shelf_coupons_3d',
  'safe_vault_3d',
  'great_wall_section_3d',
  'windmill_3d',
  'tree_oak_3d',
  'lightning_rod_tower'
]);

const INDOOR_WORLD_IDS = new Set([
  'dining_room_3d',
  'cozy_living_room_3d',
  'bedroom_night_3d',
  'cafe_interior_3d',
  'office_boardroom_3d',
  'hospital_room_3d',
  'science_lab_3d',
  'museum_gallery_3d',
  'historic_workshop_3d',
  'airplane_cabin_3d',
  'factory_floor_3d',
  'luxury_mansion_3d',
  'bank_vault_3d',
  'cottage_fireplace_3d',
  'modern_studio_3d',
  'split_comparison_stage_3d',
  'hologram_classroom_3d',
  'crystal_observatory_3d'
]);

const OUTDOOR_ONLY_PROP_IDS = new Set([
  'horse_3d',
  'luxury_sedan_3d',
  'luxury_sports_car_3d',
  'old_rusty_car_3d',
  'car_3d',
  'lightning_rod_tower',
  'great_wall_section_3d',
  'windmill_3d',
  'tree_oak_3d',
  'ship_sailing_3d',
  'rocket_3d',
  'ufo_saucer_3d'
]);

const PROP_MAX_SCALE_ANCHORED = Object.freeze({
  coffee_cup_steam: 0.32,
  smartphone_alert: 0.34,
  cash_stack_3d: 0.54,
  gold_coin_stack_3d: 0.54,
  red_alarm_siren_3d: 0.54,
  clock_floating: 0.48,
  vintage_pocket_watch_3d: 0.48,
  bank_deeds_papers_3d: 0.85,
  black_briefcase_3d: 0.90,
  book_open_3d: 0.55,
  patent_scroll_3d: 0.55,
  gift_box_3d: 0.55,
  goldfish_bowl_3d: 0.62,
  microscope_3d: 0.65,
  telescope_3d: 0.65,
  scale_balance_3d: 0.68,
  glowing_brain: 0.66,
  sleep_zzz_3d: 0.65
});

const PROP_MAX_SCALE_FLOATING = Object.freeze({
  coffee_cup_steam: 0.48,
  smartphone_alert: 0.52,
  cash_stack_3d: 0.68,
  gold_coin_stack_3d: 0.68,
  red_alarm_siren_3d: 0.65,
  glowing_brain: 0.78,
  sleep_zzz_3d: 0.72
});

const WORLD_OBSTACLES_3D = Object.freeze({
  office_boardroom_3d: [{ cx: 0, cz: -1.7, halfW: 2.25, halfD: 0.68, kind: 'desk' }],
  cozy_living_room_3d: [
    { cx: 0, cz: -2.0, halfW: 2.15, halfD: 0.65, kind: 'sofa' },
    { cx: 0, cz: -0.62, halfW: 0.80, halfD: 0.34, kind: 'coffee_table' }
  ],
  cafe_interior_3d: [{ cx: 0, cz: -2.1, halfW: 2.75, halfD: 0.56, kind: 'counter' }],
  science_lab_3d: [{ cx: 0, cz: -2.1, halfW: 2.95, halfD: 0.56, kind: 'bench' }],
  museum_gallery_3d: [{ cx: 0, cz: -0.4, halfW: 0.64, halfD: 0.64, kind: 'pedestal' }],
  hospital_room_3d: [{ cx: 0, cz: -2.0, halfW: 1.75, halfD: 0.86, kind: 'bed' }],
  bedroom_night_3d: [{ cx: 0, cz: -2.0, halfW: 1.75, halfD: 0.96, kind: 'bed' }],
  historic_workshop_3d: [{ cx: 0, cz: -2.0, halfW: 2.65, halfD: 0.62, kind: 'workbench' }],
  airplane_cabin_3d: [{ cx: 0, cz: -1.8, halfW: 2.25, halfD: 0.52, kind: 'seats' }],
  factory_floor_3d: [{ cx: 0, cz: -2.0, halfW: 3.6, halfD: 0.62, kind: 'conveyor' }],
  hologram_classroom_3d: [{ cx: 0, cz: -0.35, halfW: 0.96, halfD: 0.96, kind: 'dais' }],
  crystal_observatory_3d: [{ cx: -0.65, cz: -0.95, halfW: 0.80, halfD: 0.42, kind: 'desk' }]
});

const WORLD_SURFACES_3D = Object.freeze({
  office_boardroom_3d: [
    { id: 'office_desk', cx: 0, cz: -1.7, topY: 0.88, halfW: 2.05, halfD: 0.56, priority: 5, avoidZones: [{ x: -1.1, z: -1.7, r: 0.38 }] }
  ],
  science_lab_3d: [
    { id: 'lab_bench', cx: 0, cz: -2.1, topY: 1.10, halfW: 2.75, halfD: 0.44, priority: 5, avoidZones: [{ x: -1.8, z: -2.0, r: 0.22 }, { x: -1.45, z: -2.0, r: 0.22 }, { x: 1.5, z: -2.0, r: 0.22 }] }
  ],
  cafe_interior_3d: [
    { id: 'cafe_counter', cx: 0, cz: -2.1, topY: 1.19, halfW: 2.60, halfD: 0.46, priority: 5, avoidZones: [{ x: 1.35, z: -2.1, r: 0.46 }, { x: -1.35, z: -2.1, r: 0.65 }] }
  ],
  museum_gallery_3d: [
    { id: 'museum_pedestal', cx: 0, cz: -0.4, topY: 1.12, halfW: 0.44, halfD: 0.44, priority: 5, avoidZones: [] }
  ],
  cozy_living_room_3d: [
    { id: 'coffee_table', cx: 0, cz: -0.62, topY: 0.48, halfW: 0.76, halfD: 0.30, priority: 5, avoidZones: [] }
  ],
  bedroom_night_3d: [
    { id: 'nightstand', cx: 2.0, cz: -2.2, topY: 0.70, halfW: 0.30, halfD: 0.26, priority: 5, avoidZones: [{ x: 2.14, z: -2.30, r: 0.16 }] }
  ],
  hospital_room_3d: [
    { id: 'hospital_side_table', cx: 1.95, cz: -1.65, topY: 0.82, halfW: 0.34, halfD: 0.24, priority: 5, avoidZones: [] }
  ],
  dining_room_3d: [
    { id: 'dining_sideboard', cx: 0, cz: -2.85, topY: 1.04, halfW: 1.00, halfD: 0.24, priority: 1, avoidZones: [] }
  ],
  historic_workshop_3d: [
    { id: 'workshop_bench', cx: 1.45, cz: -2.2, topY: 1.10, halfW: 1.60, halfD: 0.44, priority: 5, avoidZones: [] },
    { id: 'anvil', cx: 0.15, cz: -1.25, topY: 0.90, halfW: 0.28, halfD: 0.12, priority: 4, avoidZones: [] }
  ],
  factory_floor_3d: [
    { id: 'conveyor_belt', cx: 0, cz: -2.0, topY: 0.90, halfW: 3.35, halfD: 0.46, priority: 5, avoidZones: [] }
  ],
  hologram_classroom_3d: [
    { id: 'hologram_dais', cx: 0, cz: -0.35, topY: 0.88, halfW: 0.72, halfD: 0.72, priority: 5, avoidZones: [] }
  ],
  crystal_observatory_3d: [
    { id: 'star_chart_desk', cx: -0.65, cz: -0.95, topY: 0.92, halfW: 0.68, halfD: 0.34, priority: 5, avoidZones: [] }
  ]
});

const WORLD_SEATS_3D = Object.freeze({
  cozy_living_room_3d: [
    { x: 0.0, z: -1.52, rotY: 0.0, exemptKind: 'sofa' },
    { x: -0.78, z: -1.52, rotY: 0.14, exemptKind: 'sofa' },
    { x: 0.78, z: -1.52, rotY: -0.14, exemptKind: 'sofa' }
  ],
  bedroom_night_3d: [
    { x: -0.52, z: -1.20, rotY: 0.10, exemptKind: 'bed' },
    { x: 0.52, z: -1.20, rotY: -0.10, exemptKind: 'bed' }
  ],
  hospital_room_3d: [
    { x: 0.0, z: -1.30, rotY: 0.0, exemptKind: 'bed' },
    { x: -0.68, z: -1.30, rotY: 0.12, exemptKind: 'bed' }
  ],
  cafe_interior_3d: [
    { x: -0.82, z: -1.22, rotY: 0.20, exemptKind: 'stool' },
    { x: 0.82, z: -1.22, rotY: -0.20, exemptKind: 'stool' }
  ],
  office_boardroom_3d: [
    { x: 0.0, z: -2.48, rotY: 0.0, exemptKind: 'desk' }
  ],
  airplane_cabin_3d: [
    { x: -0.75, z: -1.45, rotY: 0.08, exemptKind: 'seats' },
    { x: 0.0, z: -1.45, rotY: 0.0, exemptKind: 'seats' },
    { x: 0.75, z: -1.45, rotY: -0.08, exemptKind: 'seats' }
  ],
  city_street_park_3d: [
    { x: -0.38, z: -2.40, rotY: 0.10, exemptKind: 'bench' },
    { x: 0.38, z: -2.40, rotY: -0.10, exemptKind: 'bench' }
  ],
  hologram_classroom_3d: [
    { x: -1.55, z: 0.25, rotY: 0.42, exemptKind: 'bench' },
    { x: 1.55, z: 0.25, rotY: -0.42, exemptKind: 'bench' }
  ]
});

const HOLOGRAPHIC_CAPABLE_PROP_IDS = new Set([
  'glowing_brain', 'dna_helix_3d', 'heart_pulsing_3d', 'earth_globe_3d', 'planet_saturn_3d',
  'sleep_zzz_3d', 'thought_cloud_3d', 'speech_bubble_3d', 'lightbulb_glow', 'clock_floating',
  'battery_charging_3d', 'hourglass_3d', 'compass_3d', 'magnifying_glass_3d', 'broken_chain_3d',
  'shield_metallic', 'defense_brick_wall', 'megaphone_3d', 'tongue_taste_map_3d',
  'airplane_window_pinhole_3d', 'red_cross_stamp_3d', 'green_check_stamp_3d', 'fire_flame_3d',
  'superhero_mask_3d', 'key_gold_3d', 'lock_padlock_3d', 'diamond_gem_3d', 'crown_gold_3d',
  'trophy_gold_3d', 'beanie_pompom_3d', 'viking_helmet_3d', 'sword_medieval_3d', 'whale_3d',
  'rocket_3d', 'ufo_saucer_3d', 'private_jet_3d', 'ship_sailing_3d', 'volcano_3d', 'pyramid_3d',
  'bank_vault_door_3d', 'hospital_monitor_3d', 'football_ball_3d', 'espresso_beans_3d', 'camera_cinema_3d'
]);

const HELD_ITEM_PROP_FAMILIES = Object.freeze({
  cup: /coffee_cup|espresso|mug|\bcup\b|glass|water_glass|\btea\b|drink|bottle/i,
  briefcase: /briefcase|suitcase|evrak_canta/i,
  paper: /deed|paper|document|scroll|contract|statement|letter|note|book/i,
  hammer: /hammer|mallet|cekic/i,
  sword: /sword|blade|kilic/i,
  shield: /shield|kalkan/i,
  lantern: /lantern|fener|lamp/i,
  bag: /\bbag\b|sack|backpack|canta/i,
  ladle: /ladle|spoon|kepce/i,
  trowel: /trowel|shovel|mala/i
});

const PROP_FOOTPRINTS_3D = Object.freeze({
  dining_table_set_3d: { halfW: 1.38, halfD: 0.52 },
  luxury_sedan_3d: { halfW: 1.34, halfD: 0.72 },
  old_rusty_car_3d: { halfW: 1.32, halfD: 0.68 },
  luxury_sports_car_3d: { halfW: 0.95, halfD: 0.52 },
  horse_3d: { halfW: 0.88, halfD: 0.44 },
  fireplace_hearth_3d: { halfW: 0.96, halfD: 0.45 },
  cooking_pot_stove_3d: { halfW: 0.66, halfD: 0.46 },
  wooden_doorway_3d: { halfW: 0.78, halfD: 0.68 },
  grocery_shelf_coupons_3d: { halfW: 0.98, halfD: 0.36 },
  great_wall_section_3d: { halfW: 0.68, halfD: 0.36 },
  lightning_rod_tower: { halfW: 0.44, halfD: 0.44 }
});

const TABLETOP_PROP_IDS = new Set([
  'black_briefcase_3d',
  'bank_deeds_papers_3d',
  'coffee_cup_steam',
  'cash_stack_3d',
  'laptop_glow',
  'goldfish_bowl_3d',
  'gold_coin_stack_3d',
  'patent_scroll_3d',
  'book_open_3d',
  'telescope_3d',
  'microscope_3d',
  'scale_balance_3d',
  'smartphone_alert'
]);

let cachedWorld3DBundle = null;

function isMoneyTopic(text) {
  return /\b(money|dollar|cash|billion|million|wealth|rich|salary|income|bank|lottery|euro|coin|finance|profit|para|milyar|milyon|zengin|maaş|banka|dolar)\b/i.test(String(text || ''));
}

function explicitMoneyRainCue(text) {
  return /\b(money rain|cash rain|raining cash|raining money|shower of bills|bills fall|throwing cash|para yağ|paralar uçuş)\b/i.test(String(text || ''));
}

function hasDirectDialogueCue(text) {
  const s = String(text || '');
  if (!s.trim()) return false;
  if (/["“”«»]/.test(s)) return true;
  return /\b(says|asks|whispers|shouts|explains his rule|explains her rule|tells you|replied|answered|speaks|calls out|diyor|dedi|soruyor|sordu|fısıldıyor|bağırıyor|açıklıyor|cevap veriyor|anlatıyor|söylüyor)\b/i.test(s);
}

function buildObstacleBoxes3D(props = [], worldId = '', customBlueprints = {}) {
  const boxes = [];
  const staticObs = WORLD_OBSTACLES_3D[worldId] || [];
  for (const o of staticObs) {
    boxes.push({
      minX: o.cx - o.halfW,
      maxX: o.cx + o.halfW,
      minZ: o.cz - o.halfD,
      maxZ: o.cz + o.halfD,
      kind: o.kind || 'world_obstacle'
    });
  }

  for (const p of (Array.isArray(props) ? props : [])) {
    if (!p || !Array.isArray(p.position)) continue;
    const isGround = p.placement === 'ground' || GROUNDED_PROP_IDS.has(p.id);
    if (!isGround) continue;
    const px = Number(p.position[0]) || 0;
    const pz = Number(p.position[2]) || 0;
    const sc = Math.max(0.55, Math.min(1.8, Number(p.scale) || 1.0));
    const rot = Number(p.rotationY) || 0;
    const cos = Math.abs(Math.cos(rot));
    const sin = Math.abs(Math.sin(rot));

    let fp = PROP_FOOTPRINTS_3D[p.id] || null;
    if (!fp && p.id === 'custom' && p.customKey && customBlueprints && customBlueprints[p.customKey]) {
      const bp = customBlueprints[p.customKey];
      const parts = Array.isArray(bp.parts) ? bp.parts : [];
      if (parts.length) {
        let minPx = Infinity, maxPx = -Infinity, minPz = Infinity, maxPz = -Infinity;
        for (const pt of parts) {
          const pos = Array.isArray(pt.pos) ? pt.pos : [0, 0, 0];
          const sz = Array.isArray(pt.size) ? pt.size : [0.4, 0.4, 0.4];
          minPx = Math.min(minPx, (Number(pos[0]) || 0) - (Number(sz[0]) || 0.4) * 0.5);
          maxPx = Math.max(maxPx, (Number(pos[0]) || 0) + (Number(sz[0]) || 0.4) * 0.5);
          minPz = Math.min(minPz, (Number(pos[2]) || 0) - (Number(sz[2]) || 0.4) * 0.5);
          maxPz = Math.max(maxPz, (Number(pos[2]) || 0) + (Number(sz[2]) || 0.4) * 0.5);
        }
        const bpScale = Number(bp.scale) || 1.0;
        fp = {
          halfW: Math.max(0.28, (maxPx - minPx) * 0.5 * bpScale),
          halfD: Math.max(0.28, (maxPz - minPz) * 0.5 * bpScale)
        };
      }
    }
    if (!fp) fp = { halfW: 0.48, halfD: 0.42 };

    const effHalfW = (fp.halfW * cos + fp.halfD * sin) * sc;
    const effHalfD = (fp.halfW * sin + fp.halfD * cos) * sc;
    boxes.push({
      minX: px - effHalfW,
      maxX: px + effHalfW,
      minZ: pz - effHalfD,
      maxZ: pz + effHalfD,
      kind: p.id || 'prop'
    });
  }
  return boxes;
}

function clampActorXZ(pos) {
  pos[0] = Math.max(-2.4, Math.min(2.4, Number(pos[0].toFixed(2))));
  pos[1] = 0;
  pos[2] = Math.max(-2.6, Math.min(1.35, Number(pos[2].toFixed(2))));
  return pos;
}

function pushPointOutsideBoxes(pt, boxes, radius = 0.34) {
  const out = [Number(pt[0]) || 0, 0, Number(pt[2]) || 0];
  for (let pass = 0; pass < 3; pass++) {
    let moved = false;
    for (const b of boxes) {
      const eMinX = b.minX - radius;
      const eMaxX = b.maxX + radius;
      const eMinZ = b.minZ - radius;
      const eMaxZ = b.maxZ + radius;
      if (out[0] > eMinX && out[0] < eMaxX && out[2] > eMinZ && out[2] < eMaxZ) {
        const dLeft = out[0] - eMinX;
        const dRight = eMaxX - out[0];
        const dBack = out[2] - eMinZ;
        const dFront = eMaxZ - out[2];
        const candidates = [
          { d: dFront, x: out[0], z: eMaxZ, valid: eMaxZ <= 1.35 },
          { d: dBack, x: out[0], z: eMinZ, valid: eMinZ >= -2.6 },
          { d: dLeft, x: eMinX, z: out[2], valid: eMinX >= -2.4 },
          { d: dRight, x: eMaxX, z: out[2], valid: eMaxX <= 2.4 }
        ].filter((c) => c.valid).sort((a, c) => a.d - c.d);
        if (candidates.length) {
          out[0] = candidates[0].x;
          out[2] = candidates[0].z;
          moved = true;
        }
      }
    }
    if (!moved) break;
  }
  return clampActorXZ(out);
}

function pointInsideAnyBox(x, z, boxes, radius = 0.30) {
  return boxes.some((b) => (
    x > b.minX - radius && x < b.maxX + radius && z > b.minZ - radius && z < b.maxZ + radius
  ));
}

function extractSceneSurfaces3D(props = [], worldId = '', customBlueprints = {}) {
  const surfaces = [];
  for (const p of (Array.isArray(props) ? props : [])) {
    if (!p || !Array.isArray(p.position)) continue;
    const px = Number(p.position[0]) || 0;
    const pz = Number(p.position[2]) || 0;
    const sc = Math.max(0.55, Math.min(1.8, Number(p.scale) || 1.0));
    if (p.id === 'dining_table_set_3d') {
      surfaces.push({
        id: 'dining_table_set_3d',
        cx: px,
        cz: pz,
        topY: Number((0.87 * sc).toFixed(2)),
        halfW: 0.86 * sc,
        halfD: 0.40 * sc,
        priority: 10,
        avoidZones: [
          { x: px - 0.48 * sc, z: pz + 0.16 * sc, r: 0.21 * sc },
          { x: px + 0.48 * sc, z: pz + 0.16 * sc, r: 0.21 * sc }
        ]
      });
    } else if (p.id === 'cooking_pot_stove_3d') {
      surfaces.push({
        id: 'cooking_pot_stove_3d',
        cx: px,
        cz: pz,
        topY: Number((0.88 * sc).toFixed(2)),
        halfW: 0.44 * sc,
        halfD: 0.32 * sc,
        priority: 8,
        avoidZones: []
      });
    } else if (p.id === 'custom' && p.customKey && customBlueprints && customBlueprints[p.customKey]) {
      const bp = customBlueprints[p.customKey];
      const bpText = `${p.customKey} ${bp.name || ''}`;
      if (bp.placement === 'ground' && /table|desk|counter|pedestal|bench|shelf|stand|altar|masa|tezgah|sehpa/i.test(bpText)) {
        const parts = Array.isArray(bp.parts) ? bp.parts : [];
        let minPx = Infinity, maxPx = -Infinity, minPz = Infinity, maxPz = -Infinity, maxPy = 0, minPy = Infinity;
        for (const pt of parts) {
          const ptPos = Array.isArray(pt.pos) ? pt.pos : [0, 0, 0];
          const ptSz = Array.isArray(pt.size) ? pt.size : [0.4, 0.4, 0.4];
          minPx = Math.min(minPx, (Number(ptPos[0]) || 0) - (Number(ptSz[0]) || 0.4) * 0.5);
          maxPx = Math.max(maxPx, (Number(ptPos[0]) || 0) + (Number(ptSz[0]) || 0.4) * 0.5);
          minPz = Math.min(minPz, (Number(ptPos[2]) || 0) - (Number(ptSz[2]) || 0.4) * 0.5);
          maxPz = Math.max(maxPz, (Number(ptPos[2]) || 0) + (Number(ptSz[2]) || 0.4) * 0.5);
          minPy = Math.min(minPy, (Number(ptPos[1]) || 0) - (Number(ptSz[1]) || 0.4) * 0.5);
          maxPy = Math.max(maxPy, (Number(ptPos[1]) || 0) + (Number(ptSz[1]) || 0.4) * 0.5);
        }
        const bpScale = Number(bp.scale) || 1.0;
        const liftY = Number.isFinite(minPy) && minPy < 0 ? -minPy : 0;
        const topY = Number(Math.max(0.35, (maxPy + liftY) * bpScale * sc).toFixed(2));
        surfaces.push({
          id: `custom_${p.customKey}`,
          cx: px,
          cz: pz,
          topY,
          halfW: Math.max(0.28, (maxPx - minPx) * 0.5 * bpScale * sc),
          halfD: Math.max(0.24, (maxPz - minPz) * 0.5 * bpScale * sc),
          priority: 9,
          avoidZones: []
        });
      }
    }
  }
  const staticSurfs = WORLD_SURFACES_3D[worldId] || [];
  for (const s of staticSurfs) {
    surfaces.push({ ...s, avoidZones: Array.isArray(s.avoidZones) ? s.avoidZones : [] });
  }
  surfaces.sort((a, b) => (b.priority || 0) - (a.priority || 0));
  return surfaces;
}

function extractSceneSeats3D(props = [], worldId = '', customBlueprints = {}) {
  const seats = [];
  for (const p of (Array.isArray(props) ? props : [])) {
    if (!p || !Array.isArray(p.position)) continue;
    const px = Number(p.position[0]) || 0;
    const pz = Number(p.position[2]) || 0;
    const sc = Math.max(0.55, Math.min(1.8, Number(p.scale) || 1.0));
    if (p.id === 'dining_table_set_3d') {
      seats.push(
        { x: Number((px - 0.58 * sc).toFixed(2)), z: Number((pz - 0.82 * sc).toFixed(2)), rotY: 0.14, exemptKind: 'dining_table_set_3d' },
        { x: Number((px + 0.58 * sc).toFixed(2)), z: Number((pz - 0.82 * sc).toFixed(2)), rotY: -0.14, exemptKind: 'dining_table_set_3d' },
        { x: Number((px - 1.12 * sc).toFixed(2)), z: Number(pz.toFixed(2)), rotY: 1.35, exemptKind: 'dining_table_set_3d' },
        { x: Number((px + 1.12 * sc).toFixed(2)), z: Number(pz.toFixed(2)), rotY: -1.35, exemptKind: 'dining_table_set_3d' }
      );
    } else if (p.id === 'custom' && p.customKey && customBlueprints && customBlueprints[p.customKey]) {
      const bp = customBlueprints[p.customKey];
      if (bp.placement === 'ground' && /chair|stool|bench|sofa|couch|bed|throne|seat|sandalye|koltuk|bank|yatak/i.test(`${p.customKey} ${bp.name || ''}`)) {
        seats.push({ x: Number(px.toFixed(2)), z: Number(pz.toFixed(2)), rotY: Number(p.rotationY) || 0, exemptKind: 'custom' });
      }
    }
  }
  for (const s of (WORLD_SEATS_3D[worldId] || [])) {
    seats.push({ ...s });
  }
  return seats;
}

function snapPointToSurface3D(x, z, surf) {
  if (!surf) return [Number((Number(x) || 0).toFixed(2)), 0.88, Number((Number(z) || 0).toFixed(2))];
  const padX = Math.max(0.06, surf.halfW - 0.10);
  const padZ = Math.max(0.05, surf.halfD - 0.08);
  const clampOn = (cxVal, czVal) => [
    Math.max(surf.cx - padX, Math.min(surf.cx + padX, cxVal)),
    Math.max(surf.cz - padZ, Math.min(surf.cz + padZ, czVal))
  ];
  let [nx, nz] = clampOn(Number(x) || 0, Number(z) || 0);
  const avoid = Array.isArray(surf.avoidZones) ? surf.avoidZones : [];
  const hitsAvoid = (tx, tz) => avoid.some((az) => Math.hypot(tx - az.x, tz - az.z) < (Number(az.r) || 0.2) + 0.12);

  if (hitsAvoid(nx, nz)) {
    const candidates = [
      [surf.cx, surf.cz],
      [surf.cx, surf.cz - padZ * 0.5],
      [surf.cx, surf.cz + padZ * 0.35],
      [nx + 0.36, nz],
      [nx - 0.36, nz],
      [nx, nz - 0.30],
      [nx, nz + 0.30],
      [surf.cx + 0.38, surf.cz - 0.12],
      [surf.cx - 0.38, surf.cz - 0.12],
      [surf.cx + 0.65, surf.cz],
      [surf.cx - 0.65, surf.cz]
    ]
      .map(([cxVal, czVal]) => clampOn(cxVal, czVal))
      .filter(([tx, tz]) => !hitsAvoid(tx, tz))
      .sort((a, b) => Math.hypot(a[0] - nx, a[1] - nz) - Math.hypot(b[0] - nx, b[1] - nz));
    if (candidates.length) {
      nx = candidates[0][0];
      nz = candidates[0][1];
    }
  }
  return [Number(nx.toFixed(2)), Number(surf.topY.toFixed(2)), Number(nz.toFixed(2))];
}

function propMatchesHeldItem(p, heldItem, customBlueprints = {}) {
  const family = HELD_ITEM_PROP_FAMILIES[String(heldItem || '').toLowerCase()];
  if (!family || !p) return false;
  const bp = (p.id === 'custom' && p.customKey && customBlueprints) ? customBlueprints[p.customKey] : null;
  const hay = `${p.id || ''} ${p.customKey || ''} ${(bp && bp.name) || ''}`;
  return family.test(hay);
}

function computeHandAnchorForActor(act, surfTopY = 0.88) {
  const ax = Number(act && act.position && act.position[0]) || 0;
  const az = Number(act && act.position && act.position[2]) || 0;
  const rotY = Number(act && act.rotationY) || 0;
  return [
    Number(Math.max(-2.2, Math.min(2.2, ax + Math.sin(rotY) * 0.30)).toFixed(2)),
    Number(Math.max(surfTopY + 0.16, 1.02).toFixed(2)),
    Number(Math.max(-2.4, Math.min(1.4, az + Math.cos(rotY) * 0.30)).toFixed(2))
  ];
}

function enforceGravityAndSurfaces3D(actors = [], props = [], worldId = '', customBlueprints = {}) {
  let repairedCount = 0;
  const nextActors = (Array.isArray(actors) ? actors : []).map((a) => ({
    ...a,
    position: Array.isArray(a && a.position) ? a.position.slice() : [0, 0, 0.35]
  }));
  let nextProps = (Array.isArray(props) ? props : []).filter(Boolean).map((p) => ({
    ...p,
    position: Array.isArray(p.position) ? p.position.slice() : [0, 0, -0.35],
    moveTo: Array.isArray(p.moveTo) ? p.moveTo.slice() : null
  }));

  // A) Universal duplicate held-item guard (works for ALL held items & custom blueprints regardless of pose!)
  const movingTableProps = nextProps.filter((pr) => pr.placement === 'tabletop' && Array.isArray(pr.moveTo));
  for (const act of nextActors) {
    if (!act.heldItem || act.heldItem === 'none') continue;
    if ((act.pose === 'place_on_table' || act.pose === 'hand_over') && movingTableProps.length) {
      for (const mp of movingTableProps) {
        if (propMatchesHeldItem(mp, act.heldItem, customBlueprints) || (act.pose === 'place_on_table' && act.heldItem === 'briefcase')) {
          act.heldItem = 'none';
          mp.moveWindow = act.pose === 'place_on_table' ? [0.04, 0.48] : [0.06, 0.52];
          repairedCount += 1;
          break;
        }
      }
    }
  }

  let surfaces = extractSceneSurfaces3D(nextProps, worldId, customBlueprints);
  const activeHeldItems = nextActors.map((a) => a.heldItem).filter((h) => h && h !== 'none');
  if (activeHeldItems.length) {
    const beforeDup = nextProps.length;
    nextProps = nextProps.filter((p) => {
      if (p.overrideLocks === true || p.placement === 'ground' || GROUNDED_PROP_IDS.has(p.id) || STAMP_FLOATING_PROP_IDS.has(p.id)) return true;
      const matchesActor = activeHeldItems.some((h) => propMatchesHeldItem(p, h, customBlueprints));
      if (!matchesActor) return true;
      if (p.placement !== 'tabletop') return false;
      if (Array.isArray(p.moveTo)) return true;
      const onSurfExact = surfaces.some((s) => (
        Math.abs((Number(p.position[0]) || 0) - s.cx) <= s.halfW
        && Math.abs((Number(p.position[2]) || 0) - s.cz) <= s.halfD
        && Math.abs((Number(p.position[1]) || 0) - s.topY) <= 0.16
      ));
      return onSurfExact;
    });
    if (nextProps.length !== beforeDup) repairedCount += beforeDup - nextProps.length;
  }

  // B) Auto-spawn support table for orphaned physical tabletop props in indoor worlds without foreground table/desk/bench
  surfaces = extractSceneSurfaces3D(nextProps, worldId, customBlueprints);
  const hasForegroundSurface = surfaces.some((s) => (s.priority || 0) >= 5);
  const hasPhysicalTabletop = nextProps.some((p) => p.placement === 'tabletop' && !HOLOGRAPHIC_CAPABLE_PROP_IDS.has(p.id));
  const needsDiningTable = worldId === 'dining_room_3d' && !nextProps.some((p) => p.id === 'dining_table_set_3d') && hasPhysicalTabletop;
  if ((needsDiningTable || (!hasForegroundSurface && surfaces.length === 0 && hasPhysicalTabletop)) && INDOOR_WORLD_IDS.has(worldId)) {
    nextProps.unshift({
      id: 'dining_table_set_3d',
      label: '',
      subtitle: '',
      accentColor: '#FACC15',
      position: [0, 0, -0.25],
      moveTo: null,
      moveWindow: [0, 0.58],
      rotationY: 0,
      animAction: 'none',
      placement: 'ground',
      scale: 1.0
    });
    repairedCount += 1;
    surfaces = extractSceneSurfaces3D(nextProps, worldId, customBlueprints);
  }

  // C) Snap EVERY tabletop prop onto a real support surface (or convert cleanly if zero surfaces exist outdoors)
  const placingActor = nextActors.find((a) => a.pose === 'place_on_table') || nextActors.find((a) => a.pose === 'hand_over') || null;
  for (const p of nextProps) {
    if (p.overrideLocks === true) continue;
    if (p.placement === 'ground') {
      if (p.position[1] !== 0) {
        p.position[1] = 0;
        repairedCount += 1;
      }
      if (Array.isArray(p.moveTo) && p.moveTo[1] !== 0) {
        p.moveTo[1] = 0;
        repairedCount += 1;
      }
      continue;
    }
    if (p.placement !== 'tabletop') continue;

    if (surfaces.length === 0) {
      if (HOLOGRAPHIC_CAPABLE_PROP_IDS.has(p.id)) {
        p.placement = 'floating';
        p.position[1] = Math.max(1.65, Number(p.position[1]) || 1.82);
      } else {
        p.placement = 'ground';
        p.position[1] = 0;
        if (Array.isArray(p.moveTo)) p.moveTo[1] = 0;
      }
      repairedCount += 1;
      continue;
    }

    // Pick best support surface: highest priority tier first, then closest in XZ
    const topPriority = surfaces[0].priority || 0;
    const refX = Number(Array.isArray(p.moveTo) ? p.moveTo[0] : p.position[0]) || 0;
    const refZ = Number(Array.isArray(p.moveTo) ? p.moveTo[2] : p.position[2]) || 0;
    const candidates = surfaces.filter((s) => (s.priority || 0) >= topPriority - 2);
    candidates.sort((a, b) => (
      (b.priority || 0) - (a.priority || 0)
      || (Math.hypot(a.cx - refX, a.cz - refZ) - Math.hypot(b.cx - refX, b.cz - refZ))
    ));
    let chosenSurf = candidates[0] || surfaces[0];
    if (worldId === 'museum_gallery_3d') {
      const ped = surfaces.find((s) => s.id === 'museum_pedestal');
      if (ped && Math.abs((Number(p.position[0]) || 0) - ped.cx) < 0.85 && Math.abs((Number(p.position[2]) || 0) - ped.cz) < 0.85) {
        chosenSurf = ped;
      }
    }
    p._surface = chosenSurf;

    const beforePos = p.position.slice();
    const beforeMove = p.moveTo ? p.moveTo.slice() : null;

    if (chosenSurf.id === 'museum_pedestal') {
      p.position = [chosenSurf.cx, chosenSurf.topY, chosenSurf.cz];
      if (Array.isArray(p.moveTo)) p.moveTo = [chosenSurf.cx, chosenSurf.topY, chosenSurf.cz];
    } else if (Array.isArray(p.moveTo)) {
      p.moveTo = snapPointToSurface3D(p.moveTo[0], p.moveTo[2], chosenSurf);
      if (placingActor && placingActor.pose === 'place_on_table') {
        p.position = computeHandAnchorForActor(placingActor, chosenSurf.topY);
      } else {
        p.position = snapPointToSurface3D(p.position[0], p.position[2], chosenSurf);
      }
    } else {
      p.position = snapPointToSurface3D(p.position[0], p.position[2], chosenSurf);
    }

    if (
      Math.abs(p.position[0] - beforePos[0]) > 0.01
      || Math.abs(p.position[1] - beforePos[1]) > 0.01
      || Math.abs(p.position[2] - beforePos[2]) > 0.01
      || (beforeMove && p.moveTo && (Math.abs(p.moveTo[0] - beforeMove[0]) > 0.01 || Math.abs(p.moveTo[1] - beforeMove[1]) > 0.01 || Math.abs(p.moveTo[2] - beforeMove[2]) > 0.01))
    ) {
      repairedCount += 1;
    }
  }

  return { actors: nextActors, props: nextProps, repairedCount };
}

function resolveSceneCollisions3D(actors = [], props = [], worldId = '', customBlueprints = {}) {
  if (!Array.isArray(actors) || !actors.length) return [];
  const ACTOR_RADIUS = 0.34;
  const MIN_ACTOR_DIST = 0.76;
  const boxes = buildObstacleBoxes3D(props, worldId, customBlueprints);
  const seats = extractSceneSeats3D(props, worldId, customBlueprints);
  const usedSeatIdx = new Set();

  // 1) Handle real seating physics FIRST (exempt seated actors from their own furniture AABB; convert seatless air-sit!)
  const resolved = actors.map((act) => {
    if (act && (act.overrideLocks === true || act.pose === 'fall_air')) {
      return { ...act, _seatedExemptKind: 'override_all' };
    }
    const rawPos = Array.isArray(act.position) ? act.position : [0, 0, 0.35];
    if (act.pose === 'sit' || act.pose === 'laugh_sit' || act.pose === 'lean_forward_sit') {
      let bestIdx = -1;
      let bestDist = Infinity;
      seats.forEach((s, sIdx) => {
        if (usedSeatIdx.has(sIdx)) return;
        const d = Math.hypot((Number(rawPos[0]) || 0) - s.x, (Number(rawPos[2]) || 0) - s.z);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = sIdx;
        }
      });
      if (bestIdx >= 0) {
        usedSeatIdx.add(bestIdx);
        const seat = seats[bestIdx];
        return {
          ...act,
          position: [seat.x, 0, seat.z],
          moveTo: null,
          walk: false,
          _seatedExemptKind: seat.exemptKind,
          _seatRotY: seat.rotY
        };
      }
      // NO real seat exists in this world -> convert air-sit to natural standing pose!
      const fallbackPose = (act.expression === 'worried' || act.expression === 'curious') ? 'thinking' : 'explain';
      return {
        ...act,
        pose: fallbackPose,
        position: pushPointOutsideBoxes(rawPos, boxes, ACTOR_RADIUS),
        moveTo: Array.isArray(act.moveTo) && act.moveTo.length >= 3 ? pushPointOutsideBoxes(act.moveTo, boxes, ACTOR_RADIUS) : null
      };
    }

    const pos = pushPointOutsideBoxes(rawPos, boxes, ACTOR_RADIUS);
    let moveTo = null;
    if (Array.isArray(act.moveTo) && act.moveTo.length >= 3) {
      moveTo = pushPointOutsideBoxes(act.moveTo, boxes, ACTOR_RADIUS);
      // Path-crossing guard: sample 5 intermediate points along [pos -> moveTo]
      let blockedT = -1;
      for (const sT of [0.2, 0.35, 0.5, 0.65, 0.8]) {
        const sx = pos[0] + (moveTo[0] - pos[0]) * sT;
        const sz = pos[2] + (moveTo[2] - pos[2]) * sT;
        if (pointInsideAnyBox(sx, sz, boxes, ACTOR_RADIUS - 0.04)) {
          blockedT = Math.max(0, sT - 0.16);
          break;
        }
      }
      if (blockedT >= 0) {
        if (blockedT < 0.08) {
          moveTo = null;
        } else {
          moveTo = clampActorXZ([
            pos[0] + (moveTo[0] - pos[0]) * blockedT,
            0,
            pos[2] + (moveTo[2] - pos[2]) * blockedT
          ]);
        }
      }
    }
    return { ...act, position: pos, moveTo };
  });

  // 2) Relax actor-to-actor separation (never shove a seated actor off their real chair/sofa/bed!)
  const separatePass = (getPt, setPt, respectSeated) => {
    for (let iter = 0; iter < 4; iter++) {
      for (let i = 0; i < resolved.length; i++) {
        const pi = getPt(resolved[i]);
        if (!pi) continue;
        const iSeated = respectSeated && Boolean(resolved[i]._seatedExemptKind);
        for (let j = i + 1; j < resolved.length; j++) {
          const pj = getPt(resolved[j]);
          if (!pj) continue;
          const jSeated = respectSeated && Boolean(resolved[j]._seatedExemptKind);
          if (iSeated && jSeated) continue;
          let dx = pj[0] - pi[0];
          let dz = pj[2] - pi[2];
          let dist = Math.hypot(dx, dz);
          if (dist < MIN_ACTOR_DIST) {
            if (dist < 0.001) {
              dx = 1;
              dz = 0;
              dist = 1;
            }
            const nx = dx / dist;
            const nz = dz / dist;
            if (iSeated) {
              const push = MIN_ACTOR_DIST - dist + 0.02;
              setPt(resolved[j], pushPointOutsideBoxes([pj[0] + nx * push, 0, pj[2] + nz * push], boxes, ACTOR_RADIUS));
            } else if (jSeated) {
              const push = MIN_ACTOR_DIST - dist + 0.02;
              setPt(resolved[i], pushPointOutsideBoxes([pi[0] - nx * push, 0, pi[2] - nz * push], boxes, ACTOR_RADIUS));
            } else {
              const push = (MIN_ACTOR_DIST - dist) * 0.52;
              setPt(resolved[i], pushPointOutsideBoxes([pi[0] - nx * push, 0, pi[2] - nz * push], boxes, ACTOR_RADIUS));
              setPt(resolved[j], pushPointOutsideBoxes([pj[0] + nx * push, 0, pj[2] + nz * push], boxes, ACTOR_RADIUS));
            }
          }
        }
      }
    }
  };

  separatePass((a) => a.position, (a, pt) => { a.position = pt; }, true);
  separatePass((a) => a.moveTo, (a, pt) => { a.moveTo = pt; }, false);

  // 3) 9:16 Dikey Kadraj Kompaktlık Dengelemesi (oturan aktörleri koltuktan kaydırmadan!)
  if (resolved.length === 2) {
    const a0 = resolved[0];
    const a1 = resolved[1];
    if (!a0._seatedExemptKind && !a1._seatedExemptKind) {
      const span = Math.abs(a1.position[0] - a0.position[0]);
      if (span > 1.75) {
        const sign = a1.position[0] >= a0.position[0] ? 1 : -1;
        const midZ0 = a0.position[2];
        const midZ1 = a1.position[2];
        const cand0 = [-0.82 * sign, 0, midZ0];
        const cand1 = [0.82 * sign, 0, midZ1];
        if (!pointInsideAnyBox(cand0[0], cand0[2], boxes, ACTOR_RADIUS) && !pointInsideAnyBox(cand1[0], cand1[2], boxes, ACTOR_RADIUS)) {
          a0.position = clampActorXZ(cand0);
          a1.position = clampActorXZ(cand1);
        }
      }
    }
  } else if (resolved.length >= 3) {
    const hasVehicle = (Array.isArray(props) ? props : []).some((pr) => pr && /car|sedan|horse/i.test(String(pr.id || '')));
    const sortedIdx = resolved.map((a, i) => ({ i, x: a.position[0] })).sort((u, v) => u.x - v.x);
    if (hasVehicle) {
      const slots = resolved.length === 3
        ? [[-1.08, 0.35], [0.02, 0.15], [1.08, 0.35]]
        : [[-1.18, 0.52], [-0.46, 0.18], [0.46, 0.18], [1.18, 0.52]];
      sortedIdx.forEach((entry, rank) => {
        const a = resolved[entry.i];
        if (a._seatedExemptKind) return;
        const slot = slots[rank] || slots[slots.length - 1];
        const cand = [slot[0], 0, Math.max(a.position[2], slot[1])];
        if (!pointInsideAnyBox(cand[0], cand[2], boxes, ACTOR_RADIUS)) {
          a.position = clampActorXZ(cand);
        } else {
          a.position[0] = Math.max(-1.22, Math.min(1.22, Number(a.position[0].toFixed(2))));
        }
      });
    } else {
      for (const a of resolved) {
        if (a._seatedExemptKind) continue;
        a.position[0] = Math.max(-1.28, Math.min(1.28, Number(a.position[0].toFixed(2))));
      }
    }
  }

  for (const a of resolved) delete a._seatedExemptKind;
  return resolved;
}

function isFurniturePropEntry(p, customBlueprints = {}) {
  if (!p) return false;
  if (GROUNDED_PROP_IDS.has(p.id)) return true;
  if (p.id === 'custom' && p.customKey && customBlueprints && customBlueprints[p.customKey]) {
    const bp = customBlueprints[p.customKey];
    if (bp.placement === 'ground' || /table|desk|bed|sofa|counter|mirror|hearth|stove|door|shelf/i.test(`${p.customKey} ${bp.name || ''}`)) {
      return true;
    }
  }
  return false;
}

function resolvePropPlacements3D(actors = [], props = [], worldId = '', customBlueprints = {}, cameraMove = '') {
  const isIndoor = INDOOR_WORLD_IDS.has(worldId);
  const nextProps = [];
  for (const p of (Array.isArray(props) ? props : [])) {
    if (!p) continue;
    if (p.overrideLocks === true) {
      nextProps.push({
        ...p,
        position: Array.isArray(p.position) ? p.position.slice() : [0, 0, -0.35],
        moveTo: Array.isArray(p.moveTo) ? p.moveTo.slice() : null
      });
      continue;
    }
    // 1) İç mekân / dış mekân fizik kilidi
    if (isIndoor && OUTDOOR_ONLY_PROP_IDS.has(p.id)) continue;
    const copy = {
      ...p,
      position: Array.isArray(p.position) ? p.position.slice() : [0, 0, -0.35],
      moveTo: Array.isArray(p.moveTo) ? p.moveTo.slice() : null
    };
    // 2) Gerçek metrik ölçek tavanı (Gemini dahil tüm proplara zorunlu)
    const isAnchored = copy.placement === 'tabletop' || copy.placement === 'ground';
    const maxMap = isAnchored ? PROP_MAX_SCALE_ANCHORED : PROP_MAX_SCALE_FLOATING;
    if (maxMap[copy.id] != null && copy.scale > maxMap[copy.id]) {
      copy.scale = maxMap[copy.id];
    }
    // 2.5) Kapı arka duvar kilidi: wooden_doorway_3d ASLA aktörlerin önüne konup yüz kesemez!
    if (copy.id === 'wooden_doorway_3d' && Array.isArray(actors) && actors.length) {
      const minActorZ = Math.min(...actors.map((a) => Number(a && a.position && a.position[2]) || 0));
      copy.position[2] = Math.min(copy.position[2], Number((minActorZ - 0.85).toFixed(2)), -1.85);
      copy.position[1] = 0;
    }
    nextProps.push(copy);
  }

  const movableIndices = [];
  nextProps.forEach((p, i) => {
    if (!isFurniturePropEntry(p, customBlueprints)) movableIndices.push(i);
  });

  // 3) Prop-Prop çakışma ayırıcı (ör. kafedeki iki kahve fincanının birleşmesini önler!)
  for (let pass = 0; pass < 3; pass++) {
    for (let ii = 0; ii < movableIndices.length; ii++) {
      for (let jj = ii + 1; jj < movableIndices.length; jj++) {
        const pA = nextProps[movableIndices[ii]];
        const pB = nextProps[movableIndices[jj]];
        const dx = (Number(pB.position[0]) || 0) - (Number(pA.position[0]) || 0);
        const dy = Math.abs((Number(pB.position[1]) || 0) - (Number(pA.position[1]) || 0));
        const dz = (Number(pB.position[2]) || 0) - (Number(pA.position[2]) || 0);
        const distXZ = Math.hypot(dx, dz);
        const minGap = (pA.id === 'coffee_cup_steam' && pB.id === 'coffee_cup_steam') ? 0.42 : 0.44;
        if (distXZ < minGap && dy < 0.45) {
          const shift = Math.max(0.24, (minGap - distXZ) * 0.55);
          const dirX = Math.abs(dx) < 0.01 ? 1 : (dx >= 0 ? 1 : -1);
          pA.position[0] = Number(Math.max(-1.05, Math.min(1.05, pA.position[0] - dirX * shift)).toFixed(2));
          pB.position[0] = Number(Math.max(-1.05, Math.min(1.05, pB.position[0] + dirX * shift)).toFixed(2));
        }
      }
    }
  }

  // 4) Prop-Aktör kafa halesi + yüz/gövde örtüşme koruyucusu
  for (const idx of movableIndices) {
    const p = nextProps[idx];
    if (p.overrideLocks === true) continue;
    if (p.id === 'black_briefcase_3d' || p.id === 'bank_deeds_papers_3d') continue;
    const isTabletop = p.placement === 'tabletop';
    const py = Number(p.position[1]) || 0;
    const pz = Number(p.position[2]) || 0;
    const isStamp = STAMP_FLOATING_PROP_IDS.has(p.id);

    // 4A) thought_cloud_3d: kafa/saç (y ≈ 2.22) üstünde süzülmeli — asla kafanın içine şapka gibi binmesin!
    if (p.id === 'thought_cloud_3d' && Array.isArray(actors) && actors.length) {
      const nearActor = actors.some((act) => Math.abs((Number(p.position[0]) || 0) - (Number(act && act.position && act.position[0]) || 0)) < 0.85);
      if (nearActor && p.position[1] < 2.58) {
        p.position[1] = 2.62;
        if (Array.isArray(p.moveTo) && p.moveTo[1] < 2.58) p.moveTo[1] = 2.62;
      }
      continue;
    }

    // 4B) Damgalar (tik/çarpı) ve yüzen ikonlar: Z ne olursa olsun kulak/baş arkasından fırlamasın!
    if (!isTabletop && (isStamp || (py >= 1.50 && py <= 2.48)) && Array.isArray(actors) && actors.length) {
      for (const act of actors) {
        const ax = Number(act && act.position && act.position[0]) || 0;
        const dxHead = (Number(p.position[0]) || 0) - ax;
        if (Math.abs(dxHead) < 0.76 && p.position[1] >= 1.50 && p.position[1] <= 2.48) {
          const dir = dxHead >= 0 ? 1 : -1;
          if (isStamp && cameraMove === 'intimate_closeup_reaction') {
            p.position[1] = Math.max(2.58, p.position[1]);
            p.position[0] = Number(Math.max(-0.45, Math.min(0.45, ax + dir * 0.34)).toFixed(2));
          } else {
            const candSide = Number(Math.max(-1.18, Math.min(1.18, ax + dir * 0.84)).toFixed(2));
            const otherClear = actors.every((other) => other === act || Math.abs(candSide - (Number(other.position && other.position[0]) || 0)) >= 0.72);
            if (otherClear && Math.abs(candSide - ax) >= 0.76) {
              p.position[0] = candSide;
            } else {
              p.position[1] = Math.max(2.60, p.position[1]);
            }
          }
          if (Array.isArray(p.moveTo)) {
            p.moveTo[0] = p.position[0];
            p.moveTo[1] = p.position[1];
          }
        }
      }
    }

    if (isTabletop && p.id === 'coffee_cup_steam' && py <= 1.05) continue;
    if (py < (isTabletop ? 0.85 : 0.68) || py > 2.18) continue;

    for (const act of (Array.isArray(actors) ? actors : [])) {
      const ax = Number(act.position && act.position[0]) || 0;
      const az = Number(act.position && act.position[2]) || 0;
      const blocksActor = Math.abs(p.position[0] - ax) < 0.48 && pz > az - 0.15;
      if (!blocksActor) continue;

      const sideRight = Number(Math.max(-1.05, Math.min(1.05, ax + 0.58)).toFixed(2));
      const sideLeft = Number(Math.max(-1.05, Math.min(1.05, ax - 0.58)).toFixed(2));
      const clearOfOthers = (cx) => actors.every((other) => other === act || Math.abs(cx - (Number(other.position && other.position[0]) || 0)) >= 0.44);
      const rightScore = (clearOfOthers(sideRight) ? 10 : 0) - Math.abs(sideRight);
      const leftScore = (clearOfOthers(sideLeft) ? 10 : 0) - Math.abs(sideLeft);
      const chosenX = rightScore >= leftScore ? sideRight : sideLeft;
      p.position[0] = chosenX;
      if (isTabletop && p.id === 'smartphone_alert') {
        p.position[1] = Math.min(0.92, p.position[1]);
        p.scale = Math.min(0.34, p.scale);
      } else if (!isTabletop && p.position[2] > az + 0.05) {
        p.position[2] = Number((az - 0.18).toFixed(2));
      }
      if (Array.isArray(p.moveTo)) {
        p.moveTo[0] = chosenX;
      }
    }
  }

  // 5) Re-clamp tabletop props onto their real support surface (prevent separation/shift from pushing items off table edges!)
  const surfacesAfter = extractSceneSurfaces3D(nextProps, worldId, customBlueprints);
  const placingActor = (Array.isArray(actors) ? actors : []).find((a) => a && a.pose === 'place_on_table') || null;
  for (const p of nextProps) {
    if (!p) continue;
    const surf = p._surface || null;
    if (p.placement === 'tabletop') {
      const targetSurf = surf || surfacesAfter[0] || null;
      if (targetSurf) {
        if (targetSurf.id === 'museum_pedestal') {
          p.position = [targetSurf.cx, targetSurf.topY, targetSurf.cz];
          if (Array.isArray(p.moveTo)) p.moveTo = [targetSurf.cx, targetSurf.topY, targetSurf.cz];
        } else if (Array.isArray(p.moveTo)) {
          p.moveTo = snapPointToSurface3D(p.moveTo[0], p.moveTo[2], targetSurf);
          if (placingActor) {
            p.position = computeHandAnchorForActor(placingActor, targetSurf.topY);
          } else {
            p.position = snapPointToSurface3D(p.position[0], p.position[2], targetSurf);
          }
        } else {
          p.position = snapPointToSurface3D(p.position[0], p.position[2], targetSurf);
        }
      }
    }
    delete p._surface;
  }

  return nextProps;
}

function validateWorld3DSceneGeometry(scene, customBlueprints = {}) {
  const issues = [];
  let repairedCount = 0;
  if (!scene || typeof scene !== 'object') return { ok: false, issues: ['missing_scene'], repairedCount: 0 };

  // Direktör #2 veya Yazar #1 bilinçli olarak overrideLocks: true verdiyse deterministik fizik kilitlerini atla!
  if (scene.overrideLocks === true) {
    scene.heroProp = (scene.props && scene.props[0]) || null;
    return { ok: true, issues: ['director_override_locks_active'], repairedCount: 0 };
  }

  const worldId = String(scene.worldId || '');
  const isIndoor = INDOOR_WORLD_IDS.has(worldId);

  // 1) İç mekânda dış mekân dev obje kontrolü (overrideLocks: true olan proplar korunur)
  const beforeLen = (scene.props || []).length;
  if (isIndoor) {
    scene.props = (scene.props || []).filter((p) => {
      if (p && p.overrideLocks !== true && OUTDOOR_ONLY_PROP_IDS.has(p.id)) {
        issues.push(`indoor_outdoor_prop:${p.id}`);
        return false;
      }
      return true;
    });
    repairedCount += beforeLen - scene.props.length;
  }

  // 2) Damga (stamp) uçan zorunluluğu + Prop ölçek tavanı kontrolü
  for (const p of (scene.props || [])) {
    if (!p || p.overrideLocks === true) continue;
    if (STAMP_FLOATING_PROP_IDS.has(p.id)) {
      if (p.placement !== 'floating' || p.position[1] < 1.85 || p.scale > 0.52) {
        issues.push(`stamp_grounded_or_oversized:${p.id}`);
        repairedCount += 1;
      }
      p.placement = 'floating';
      p.position[1] = Math.max(1.85, Number(p.position[1]) || 1.95);
      p.scale = Math.min(0.52, Number(p.scale) || 0.48);
      continue;
    }
    const isAnchored = p.placement === 'tabletop' || p.placement === 'ground';
    const maxMap = isAnchored ? PROP_MAX_SCALE_ANCHORED : PROP_MAX_SCALE_FLOATING;
    if (maxMap[p.id] != null && p.scale > maxMap[p.id]) {
      issues.push(`oversized_prop:${p.id}:${p.scale}`);
      p.scale = maxMap[p.id];
      repairedCount += 1;
    }
  }

  // 3) Evrensel Yerçekimi & Destek Yüzeyi Yasası + Çift Eşya Temizliği + Çarpışma & Gerçek Oturma Fiziği
  const grav1 = enforceGravityAndSurfaces3D(scene.actors || [], scene.props || [], worldId, customBlueprints);
  if (grav1.repairedCount > 0) {
    issues.push(`gravity_surface_repaired:${grav1.repairedCount}`);
    repairedCount += grav1.repairedCount;
  }
  const beforePropsSnap = JSON.stringify(grav1.props.map((p) => p.position));
  const beforeActorsSnap = JSON.stringify(grav1.actors.map((a) => [a.position, a.pose]));
  const collidedActors = resolveSceneCollisions3D(grav1.actors, grav1.props, worldId, customBlueprints);
  scene.actors = collidedActors.map((a) => {
    if (a._seatRotY != null) {
      const nextA = { ...a, rotationY: Number(Number(a._seatRotY).toFixed(2)) };
      delete nextA._seatRotY;
      return nextA;
    }
    return a;
  });
  scene.props = resolvePropPlacements3D(scene.actors, grav1.props, worldId, customBlueprints);
  if (JSON.stringify(scene.props.map((p) => p.position)) !== beforePropsSnap) {
    issues.push('prop_overlap_or_occlusion_repaired');
    repairedCount += 1;
  }
  if (JSON.stringify(scene.actors.map((a) => [a.position, a.pose])) !== beforeActorsSnap) {
    issues.push('actor_collision_or_seat_repaired');
    repairedCount += 1;
  }

  // 4) Aktör sayısı ve konuşma tutarlılığı
  const talkingActors = (scene.actors || []).filter((a) => a.talking);
  if (talkingActors.length > 1) {
    issues.push(`multi_talking:${talkingActors.length}`);
    talkingActors.slice(1).forEach((a) => { a.talking = false; repairedCount += 1; });
  }

  scene.heroProp = (scene.props && scene.props[0]) || null;
  return { ok: repairedCount === 0, issues, repairedCount };
}

const UNIVERSAL_PROP_RULES = [
  { re: /\b(luxury car|gleaming car|sedan|limo|limousine)\b|lüks araba|siyah araba|makam arac/i, id: 'luxury_sedan_3d', ground: true, scale: 1.0, pos: [0.48, 0, -0.78], rotY: -0.26, animAction: 'door_open' },
  { re: /\b(sports car|supercar|ferrari|lamborghini)\b|spor araba|süper araba/i, id: 'luxury_sports_car_3d', ground: true, scale: 1.0, pos: [0.65, 0, -0.82], rotY: -0.28 },
  { re: /\b(rusty car|old car|beat-up car|broken car)\b|eski araba|paslı araba|hurda araba/i, id: 'old_rusty_car_3d', ground: true, scale: 0.94, pos: [0.58, 0, -0.92], rotY: -0.18 },
  { re: /(?:^|[^\p{L}])(horse|stallion|mare|atını|atından|atıyla|ata bin|binici)(?:$|[^\p{L}])/iu, id: 'horse_3d', ground: true, scale: 1.0, pos: [-0.88, 0, -0.52], rotY: 0.34, animAction: 'trot_in' },
  { re: /\b(ship|boat|vessel|sail|viking ship)\b|gemi|tekne|yelkenli/i, id: 'ship_sailing_3d', ground: false, scale: 0.95, pos: [0.62, 1.72, -0.55] },
  { re: /pinhole|iğne deliği|uçak pencere/i, id: 'airplane_window_pinhole_3d', ground: false, scale: 0.95, pos: [0.62, 1.72, -0.45] },
  { re: /\b(rocket|spaceship|launch|mars)\b|roket|uzay aracı/i, id: 'rocket_3d', ground: false, scale: 0.95, pos: [0.68, 1.78, -0.48] },
  { re: /\b(ufo|alien|flying saucer)\b|uzaylı|uçan daire/i, id: 'ufo_saucer_3d', ground: false, scale: 0.95, pos: [0.55, 2.02, -0.52] },
  { re: /\b(dining table|family table|dinner table)\b|yemek masası|aile masası/i, id: 'dining_table_set_3d', ground: true, scale: 1.0, pos: [0, 0, -0.25] },
  { re: /\b(fireplace|hearth)\b|şömine/i, id: 'fireplace_hearth_3d', ground: true, scale: 0.96, pos: [-0.25, 0, -2.05] },
  { re: /\b(stove|stew|soup|cooking pot|pot of)\b|tencere|ocak|çorba|yemek piş/i, id: 'cooking_pot_stove_3d', ground: true, scale: 0.96, pos: [1.18, 0, -0.95], rotY: -0.25 },
  { re: /\b(doorway|front door|wooden door|opens the door|kapıyı aç)\b|kapıdan|ahşap kapı/i, id: 'wooden_doorway_3d', ground: true, scale: 0.95, pos: [1.25, 0, -1.95], rotY: -0.28, animAction: 'door_open' },
  { re: /\b(grocery|supermarket|shelf|coupon|coupons)\b|market raf|indirim|kupon/i, id: 'grocery_shelf_coupons_3d', ground: true, scale: 0.94, pos: [0.95, 0, -1.45] },
  { re: /\b(briefcase|suitcase)\b|siyah çanta|evrak çantası|\bçanta/i, id: 'black_briefcase_3d', tabletop: true, scale: 0.95, pos: [0, 0.89, -0.22] },
  { re: /\b(deed|deeds|bank statement|proposal|contract|document|papers)\b|tapu|döküm|sözleşme|belge|teklif/i, id: 'bank_deeds_papers_3d', tabletop: true, scale: 0.92, pos: [0.35, 0.89, -0.14] },
  { re: /\b(coffee|espresso|latte|mug|cup of)\b|kahve|espresso|fincan/i, id: 'coffee_cup_steam', tabletop: true, scale: 0.92, pos: [0.42, 0.89, -0.18] },
  { re: /\b(smartphone|cell phone|phone screen|phone rings)\b|telefonun çal|telefonunu aç|akıllı telefon/i, id: 'smartphone_alert', tabletop: true, scale: 0.34, pos: [0.58, 0.89, -0.25] },
  { re: /\b(alarm clock|wall clock|countdown|clock)\b|duvar saati|çalar saat|geri sayım/i, id: 'clock_floating', ground: false, scale: 0.48, pos: [0.64, 1.85, -0.35] },
  { re: /\b(goldfish)\b|japon balığı/i, id: 'goldfish_bowl_3d', tabletop: true, scale: 0.95, pos: [0.58, 1.62, -0.28] },
  { re: /\b(viking|horned helmet|helmet)\b|miğfer|viking/i, id: 'viking_helmet_3d', ground: false, scale: 0.95, pos: [0.60, 1.82, -0.28] },
  { re: /\b(great wall)\b|çin seddi/i, id: 'great_wall_section_3d', ground: true, scale: 1.0, pos: [0.65, 0, -1.25] },
  { re: /\b(whale)\b|balina/i, id: 'whale_3d', ground: false, scale: 1.0, pos: [0.45, 1.82, -0.55] },
  { re: /\b(brain|neuron|amygdala|mind)\b|beyin|sinir|hafıza/i, id: 'glowing_brain', ground: false, scale: 0.94, pos: [0.60, 1.88, -0.35] },
  { re: /\b(heart|heartbeat|pulse)\b|kalp|nabız/i, id: 'heart_pulsing_3d', ground: false, scale: 0.92, pos: [0.58, 1.85, -0.30] },
  { re: /\b(dna|helix|gene|genetic)\b|genetik|sarmal/i, id: 'dna_helix_3d', ground: false, scale: 0.95, pos: [0.62, 1.82, -0.35] },
  { re: /\b(football|soccer)\b|futbol|topu/i, id: 'football_ball_3d', ground: false, scale: 0.92, pos: [0.56, 1.62, -0.22] },
  { re: /\b(trophy|champion|award)\b|kupa|şampiyon|ödül/i, id: 'trophy_gold_3d', ground: false, scale: 0.95, pos: [0.60, 1.78, -0.25] },
  { re: /\b(crown|king|queen|royal)\b|taç|kral|kraliçe/i, id: 'crown_gold_3d', ground: false, scale: 0.95, pos: [0.58, 1.92, -0.25] },
  { re: /\b(diamond|gem|jewel)\b|elmas|mücevher/i, id: 'diamond_gem_3d', ground: false, scale: 0.92, pos: [0.58, 1.84, -0.25] },
  { re: /\b(microscope)\b|mikroskop/i, id: 'microscope_3d', tabletop: true, scale: 0.95, pos: [0.56, 1.72, -0.25] },
  { re: /\b(telescope)\b|teleskop/i, id: 'telescope_3d', tabletop: true, scale: 0.95, pos: [0.58, 1.72, -0.25] },
  { re: /\b(volcano|lava|eruption)\b|volkan|yanardağ|lav/i, id: 'volcano_3d', ground: false, scale: 0.96, pos: [0.62, 1.75, -0.45] },
  { re: /\b(pyramid|pharaoh|egypt)\b|piramit|firavun/i, id: 'pyramid_3d', ground: false, scale: 0.96, pos: [0.62, 1.78, -0.45] },
  { re: /\b(sword|blade|knight)\b|kılıç|şövalye/i, id: 'sword_medieval_3d', ground: false, scale: 0.95, pos: [0.60, 1.80, -0.28] },
  { re: /\b(master key|golden key|\bkey\b)\b|anahtar/i, id: 'key_gold_3d', ground: false, scale: 0.92, pos: [0.58, 1.82, -0.24] },
  { re: /\b(padlock|lock)\b|kilit|asma kilit/i, id: 'lock_padlock_3d', ground: false, scale: 0.92, pos: [0.58, 1.82, -0.24] },
  { re: /\b(book|encyclopedia|notebook)\b|kitap|ansiklopedi|defter/i, id: 'book_open_3d', tabletop: true, scale: 0.92, pos: [0.52, 1.72, -0.24] },
  { re: /\b(gift|present)\b|hediye|paket/i, id: 'gift_box_3d', tabletop: true, scale: 0.92, pos: [0.54, 1.66, -0.22] },
  { re: /\b(shield|protect|armor)\b|kalkan|zırh/i, id: 'shield_metallic', ground: false, scale: 0.92, pos: [0.58, 1.78, -0.25] },
  { re: /\b(brick wall|defensive wall|defense wall)\b|savunma duvarı|tuğla duvar/i, id: 'defense_brick_wall', ground: false, scale: 0.92, pos: [0.58, 1.72, -0.35] }
];

const UNIVERSAL_GUEST_RULES = [
  { re: /\b(boss|manager|ceo|executive)\b|patron|müdür|yönetici/i, id: 'BOSS', traits: { outfit: 'suit', topColor: '#1E293B', hairStyle: 'short', hairColor: '#334155', glasses: 'square', accentColor: '#EF4444' } },
  { re: /\b(doctor|surgeon|nurse|physician)\b|doktor|cerrah|hemşire/i, id: 'DOCTOR', traits: { outfit: 'jacket', topColor: '#F8FAFC', innerColor: '#0EA5E9', hairStyle: 'short', hairColor: '#1F2937', glasses: 'round' } },
  { re: /\b(scientist|researcher|biologist|chemist)\b|bilim insanı|araştırmacı/i, id: 'SCIENTIST', traits: { outfit: 'jacket', topColor: '#E2E8F0', innerColor: '#0D9488', hairStyle: 'curly', hairColor: '#4B5563', glasses: 'round' } },
  { re: /\b(teacher|professor|mentor)\b|öğretmen|profesör/i, id: 'PROFESSOR', traits: { outfit: 'cardigan', topColor: '#7C2D12', hairStyle: 'short', hairColor: '#9CA3AF', glasses: 'round', ageRole: 'elder' } },
  { re: /\b(dad|father)\b|baba/i, id: 'DAD', traits: { outfit: 'jacket', topColor: '#334155', hairStyle: 'short', hairColor: '#4B5563', glasses: 'round', ageRole: 'adult' } },
  { re: /\b(mom|mother)\b|anne/i, id: 'MOM', traits: { outfit: 'cardigan', topColor: '#E11D48', hairStyle: 'bob', hairColor: '#3F2E26', headwear: 'headscarf', headwearColor: '#FDA4AF' } },
  { re: /\b(aunt|grandma|grandmother|elderly woman)\b|teyze|nine|babaanne|anneanne/i, id: 'ELDER_AUNT', traits: { outfit: 'apron', topColor: '#9F1239', hairStyle: 'bob', hairColor: '#E5E7EB', headwear: 'headscarf', headwearColor: '#FDE68A', glasses: 'round', ageRole: 'elder' } },
  { re: /\b(bodyguard|guard|security)\b|koruma|güvenlik/i, id: 'BODYGUARD_1', traits: { outfit: 'suit', topColor: '#0F172A', hairStyle: 'buzz', glasses: 'sunglasses', accentColor: '#E2E8F0' } },
  { re: /\b(friend|buddy|bestie|coworker|colleague|stranger|partner)\b|arkadaş|kanka|iş arkadaşı|yabancı/i, id: 'FRIEND', traits: { outfit: 'hoodie', topColor: '#2563EB', hairStyle: 'short', hairColor: '#451A03' } }
];

function bindUniversalNarrationEntities({ sceneText = '', worldId = '', actors = [], props = [], castMap = {}, hasTableInScene = false, hadRawProps = false, validPropIds = null, customBlueprints = {} }) {
  const s = String(sceneText || '');
  const nextProps = Array.isArray(props) ? props.slice() : [];
  const nextActors = Array.isArray(actors) ? actors.slice() : [];
  const hasDeskInWorld = worldId === 'office_boardroom_3d' || worldId === 'cafe_interior_3d' || worldId === 'science_lab_3d' || worldId === 'historic_workshop_3d';
  const anchorTable = hasTableInScene || hasDeskInWorld;
  const isIndoor = INDOOR_WORLD_IDS.has(worldId);

  // 1) Sadece Gemini prop vermediyse (boşsa) anlatıdan eksik objeleri tamamla! (Gemini'nin sahnesini ezme!)
  const hasCustom = nextProps.some((p) => p && p.id === 'custom');
  if (!hadRawProps) {
    for (const rule of UNIVERSAL_PROP_RULES) {
      if (nextProps.length >= 6) break;
      if (!rule.re.test(s)) continue;
      if (validPropIds && !validPropIds.has(rule.id)) continue;
      if (isIndoor && OUTDOOR_ONLY_PROP_IDS.has(rule.id)) continue;
      const alreadyExists = nextProps.some((p) => p && p.id === rule.id);
      const carGroup = new Set(['luxury_sedan_3d', 'luxury_sports_car_3d', 'old_rusty_car_3d']);
      const similarCarExists = carGroup.has(rule.id) && nextProps.some((p) => p && carGroup.has(p.id));
      if (alreadyExists || similarCarExists) continue;
      if (rule.id === 'wooden_doorway_3d' && worldId === 'dining_room_3d') continue;
      if (!rule.ground && !rule.tabletop && hasCustom && nextProps.length >= 2) continue;

      const pos = rule.pos.slice();
      const maxAnchored = PROP_MAX_SCALE_ANCHORED[rule.id];
      let propScale = rule.scale || 0.95;
      const willBeTabletop = Boolean(rule.tabletop && anchorTable);
      if (rule.ground) pos[1] = 0;
      else if (willBeTabletop) {
        if (maxAnchored != null) propScale = Math.min(propScale, maxAnchored);
        const existingTableCount = nextProps.filter((p) => p && p.placement === 'tabletop').length;
        const tabletopSlotsX = [-0.52, 0.12, 0.62, -0.22, 0.38];
        pos[0] = tabletopSlotsX[existingTableCount % tabletopSlotsX.length];
        if (hasTableInScene) pos[1] = 0.89;
        else if (hasDeskInWorld) {
          pos[1] = worldId === 'office_boardroom_3d' ? 0.89 : 1.22;
          pos[2] = worldId === 'office_boardroom_3d' ? -1.62 : -1.95;
        }
      }

      nextProps.push({
        id: rule.id,
        label: '',
        subtitle: '',
        accentColor: '#FACC15',
        position: pos,
        moveTo: null,
        moveWindow: [0, 0.58],
        rotationY: rule.rotY || 0,
        animAction: rule.animAction || 'none',
        placement: rule.ground ? 'ground' : (willBeTabletop ? 'tabletop' : 'floating'),
        scale: propScale
      });
    }
  }

  // 2) Guarantee mentioned guest character appears if scene only has 1 actor
  if (nextActors.length < 2) {
    for (const g of UNIVERSAL_GUEST_RULES) {
      if (!g.re.test(s)) continue;
      if (nextActors.some((a) => a.castId === g.id)) break;
      if (!castMap[g.id]) castMap[g.id] = normalizeCastTraits(g.traits, nextActors.length + 1);
      const hostPos = (nextActors[0] && nextActors[0].position) || [-0.65, 0, 0.35];
      if (nextActors[0]) {
        nextActors[0].position = [Math.min(-0.62, hostPos[0]), 0, hostPos[2]];
        nextActors[0].rotationY = 0.28;
      }
      nextActors.push({
        isHost: false,
        castId: g.id,
        position: [0.68, 0, hostPos[2]],
        moveTo: null,
        moveWindow: [0, 0.55],
        rotationY: -0.28,
        toRotationY: null,
        pose: 'neutral',
        expression: 'curious',
        talking: false,
        walk: false,
        heldItem: 'none',
        ageRole: g.traits.ageRole || null,
        phoneText: ''
      });
      break;
    }
  }

  // 3) Universal verb-to-pose binding when acting character still has generic neutral/explain pose
  const actingTarget = nextActors.find((a) => !a.isHost) || nextActors[0];
  if (actingTarget && (actingTarget.pose === 'neutral' || actingTarget.pose === 'explain')) {
    if (/\b(places|puts down|sets down|placed|sets a)\b|masaya koy|koyar|bırakır/i.test(s)) actingTarget.pose = 'place_on_table';
    else if (/\b(slides|hands you|hands over|hands him|hands her|offers)\b|uzatır|verir/i.test(s)) actingTarget.pose = 'hand_over';
    else if (/\b(opens the door|opens door|push open)\b|kapıyı aç/i.test(s)) actingTarget.pose = 'open_door';
    else if (/\b(stirs|cooks|cooking|simmers)\b|karıştırır|pişirir|yemek hazırl/i.test(s)) actingTarget.pose = 'stir_pot';
    else if (/\b(checks phone|on your phone|notification pops)\b|telefona bak|bildirim gel/i.test(s)) actingTarget.pose = 'hold_phone';
    else if (/\b(picks up|grabs|lifts)\b|alır|kaldırır/i.test(s)) actingTarget.pose = 'pick_up';
    else if (/\b(waves|waving)\b|el sallar/i.test(s)) actingTarget.pose = 'wave';
    else if (/\b(sits down|seated)\b|oturur|oturmuş/i.test(s)) actingTarget.pose = 'sit';
    else if (/\b(shocked|stunned|freezes)\b|şok olur|şaşırır/i.test(s)) actingTarget.pose = 'shock';
  }

  return { actors: nextActors, props: nextProps, customBlueprints };
}

const SET_DRESSING_MODULES = new Set([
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

const VALID_SKY_MOODS = new Set([
  'dawn', 'bright_day', 'golden_hour', 'sunset', 'twilight',
  'starry_night', 'neon_night', 'stormy', 'warm_indoor', 'dramatic_spot'
]);

// Dünya bazlı uyumlu SetDressing beyaz listesi (ofise hastane, yatak odasına konser spotu, salona müze galerisi ASLA sızmaz!)
const WORLD_COMPATIBLE_SET_DRESSING = {
  football_stadium_3d: new Set(['dramatic_stage_spotlights', 'city_skyline_lit', 'mountain_peaks_vista']),
  apartment_curb_3d: new Set(['neighborhood_street_houses', 'city_skyline_lit', 'market_stalls_awnings', 'luxury_showroom_vitrine', 'dense_forest_canopy']),
  city_street_park_3d: new Set(['luxury_showroom_vitrine', 'city_skyline_lit', 'market_stalls_awnings', 'dense_forest_canopy', 'crowd_silhouettes_cheering']),
  luxury_mansion_3d: new Set(['trophy_cabinet_wall', 'bookshelf_study_wall', 'luxury_gallery_interior', 'city_skyline_lit']),
  modern_studio_3d: new Set(['dramatic_stage_spotlights', 'sci_fi_holo_panels', 'trophy_cabinet_wall', 'city_skyline_lit']),
  dining_room_3d: new Set(['bookshelf_study_wall', 'trophy_cabinet_wall', 'cafe_bistro_decor']),
  cozy_living_room_3d: new Set(['bookshelf_study_wall']),
  office_boardroom_3d: new Set(['city_skyline_lit', 'bookshelf_study_wall', 'trophy_cabinet_wall', 'sci_fi_holo_panels']),
  cafe_interior_3d: new Set(['cafe_bistro_decor', 'bookshelf_study_wall', 'city_skyline_lit', 'market_stalls_awnings']),
  hospital_room_3d: new Set(['hospital_medical_bay', 'city_skyline_lit']),
  bedroom_night_3d: new Set(['bookshelf_study_wall']),
  rooftop_hero_3d: new Set(['city_skyline_lit', 'floating_celestial_planets', 'mountain_peaks_vista']),
  ancient_arena_3d: new Set(['ancient_pillars_ruins', 'crowd_silhouettes_cheering', 'mountain_peaks_vista']),
  great_wall_mountains_3d: new Set(['mountain_peaks_vista', 'ancient_pillars_ruins', 'dense_forest_canopy']),
  forest_meadow_3d: new Set(['dense_forest_canopy', 'mountain_peaks_vista', 'ancient_pillars_ruins']),
  village_path_exterior_3d: new Set(['neighborhood_street_houses', 'dense_forest_canopy', 'mountain_peaks_vista', 'market_stalls_awnings']),
  cottage_fireplace_3d: new Set(['bookshelf_study_wall', 'workshop_tools_wall']),
  historic_workshop_3d: new Set(['workshop_tools_wall', 'bookshelf_study_wall', 'ancient_pillars_ruins']),
  museum_gallery_3d: new Set(['luxury_gallery_interior', 'ancient_pillars_ruins', 'trophy_cabinet_wall']),
  science_lab_3d: new Set(['sci_fi_holo_panels', 'dramatic_stage_spotlights', 'bookshelf_study_wall']),
  factory_floor_3d: new Set(['workshop_tools_wall', 'dramatic_stage_spotlights']),
  bank_vault_3d: new Set(['dramatic_stage_spotlights', 'trophy_cabinet_wall']),
  ocean_abyss_3d: new Set(['ocean_coral_reef', 'dramatic_stage_spotlights']),
  space_cosmos_3d: new Set(['floating_celestial_planets', 'sci_fi_holo_panels']),
  time_tunnel_3d: new Set(['floating_celestial_planets', 'sci_fi_holo_panels']),
  brain_neural_tunnel_3d: new Set(['sci_fi_holo_panels', 'dramatic_stage_spotlights']),
  stormy_skyline_3d: new Set(['city_skyline_lit', 'dramatic_stage_spotlights']),
  split_comparison_stage_3d: new Set(['dramatic_stage_spotlights', 'sci_fi_holo_panels', 'trophy_cabinet_wall']),
  alien_balcony_3d: new Set(['floating_celestial_planets', 'sci_fi_holo_panels']),
  alien_plaza_3d: new Set(['floating_celestial_planets', 'sci_fi_holo_panels', 'ancient_pillars_ruins']),
  hologram_classroom_3d: new Set(['sci_fi_holo_panels', 'bookshelf_study_wall']),
  crystal_observatory_3d: new Set(['floating_celestial_planets', 'bookshelf_study_wall', 'mountain_peaks_vista']),
  deep_space_signal_3d: new Set(['floating_celestial_planets', 'dramatic_stage_spotlights']),
  balcony_facade_3d: new Set(['city_skyline_lit', 'hanging_fairy_lights', 'garden_trees_fence']),
  custom_stage_3d: new Set(['bookshelf_study_wall', 'hanging_fairy_lights', 'city_skyline_lit', 'garden_trees_fence', 'dramatic_stage_spotlights', 'framed_art_gallery', 'mountain_peaks_vista', 'ancient_pillars_ruins', 'dense_forest_canopy', 'neighborhood_street_houses', 'market_stalls_awnings', 'workshop_tools_wall', 'cafe_bistro_decor'])
};

const PERIOD_BLOCKED_SET_DRESSING = new Set([
  'city_skyline_lit',
  'dramatic_stage_spotlights',
  'sci_fi_holo_panels',
  'luxury_showroom_vitrine',
  'hospital_medical_bay',
  'stadium_grandstands_crowd',
  'locker_room_lockers'
]);

const MODERN_PROP_FALLBACK_BLOCK = new Set([
  'smartphone_alert',
  'clock_floating',
  'shield_metallic',
  'hospital_monitor_3d',
  'luxury_sports_car_3d',
  'luxury_sedan_3d',
  'private_jet_3d'
]);

function isHistoricalOrFolkTopic(text = '') {
  const s = String(text || '').toLowerCase();
  if (!s) return false;
  return /nasreddin|hodja|\bhoca\b|fable|folktale|folk\s*tale|masal|efsan|village|köy|köylü|medieval|orta\s*çağ|ancient|antik|viking|ottoman|osmanlı|roman\s+empire|roma\s+imparator|sultan|padişah|shepherd|çoban|cauldron|kazan|maya\s+çal|yoğurt|yogurt|donkey|eşek|blacksmith|demirci|castle|kale|knight|şövalye|pharaoh|firavun|gladiator|gladyatör|samurai|samuray|great\s+wall|çin\s+seddi/.test(s);
}

function hasExplicitPhoneCue(text = '') {
  const s = String(text || '').toLowerCase();
  if (!s) return false;
  return /telefon|smartphone|\bphone\b|cep\s*telefon|mobil\s*uygulama|mobile\s*app|bildirim|notification|sms|mesaj\s*(?:geldi|at|aldı)|incoming\s*call|gelen\s*arama|telefonu\s*(?:aç|çal|bak|göster)|phone\s*(?:ring|vibrat|screen|buzz|call|alert)|ekranında|ekranı\s*göster|show.*screen|shows.*screen|banking\s*app|yeniliyorsun|refresh(?:ing)?\s*(?:the\s*)?app/.test(s);
}

// Dünya içinde zaten gömülü olan mobilyaların kopyalarını engelle
const WORLD_BUILTIN_FURNITURE_BLOCK = {
  bedroom_night_3d: /bed|yatak|mattress|karyola|nightstand|komodin/i,
  hospital_room_3d: /bed|yatak|mattress|stretcher/i,
  office_boardroom_3d: /dining_table_set_3d/i,
  cozy_living_room_3d: /sofa|couch|kanepe/i
};

function hashStringSeed(str) {
  let h = 2166136261;
  const s = String(str || '');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h % 99999) + 1;
}

function pickAutoSetDressing({ worldId = '', customEnv = null, sceneText = '', topic = '', sceneIndex = 0 } = {}) {
  const s = `${sceneText || ''} ${topic || ''}`.toLowerCase();
  const sOnly = String(sceneText || '').toLowerCase();
  const isHistorical = isHistoricalOrFolkTopic(`${topic || ''} ${sceneText || ''}`);
  const allowed = WORLD_COMPATIBLE_SET_DRESSING[worldId] || null;
  const out = [];
  const add = (m) => {
    if (!SET_DRESSING_MODULES.has(m)) return;
    if (isHistorical && PERIOD_BLOCKED_SET_DRESSING.has(m)) return;
    if (allowed && !allowed.has(m)) return;
    if (!out.includes(m)) out.push(m);
  };

  // Context keyword enrichment (yalnızca sahneye ve döneme uyumlu modüller eklenir!)
  if (!isHistorical && /vitrin|showroom|storefront|shop|boutique|mağaza|alışveriş|lüks araba|spor araba|sports car|uçak bileti|flight ticket/.test(sOnly)) {
    add('luxury_showroom_vitrine');
  }
  if (!isHistorical && /stadium|goal|match|soccer|football|stadyum|gol|maç|futbol|taraftar|tribün/.test(s)) {
    if (worldId !== 'football_stadium_3d') {
      add('stadium_grandstands_crowd');
      add('goal_post_net');
      add('crowd_silhouettes_cheering');
    }
  }
  if (/trophy|trophies|champion|award|kupa|şampiyon|ödül/.test(sOnly)) add('trophy_cabinet_wall');
  if (!isHistorical && /locker|soyunma/.test(sOnly) && /sport|football|match|futbol|stadyum/.test(s)) add('locker_room_lockers');
  if (/neighbor|balcony|mahalle|komşu|balkon/.test(sOnly)) add('neighborhood_street_houses');
  if (/crowd|fan|cheer|kalabalık|hayran|alkış/.test(sOnly) && worldId !== 'football_stadium_3d') add('crowd_silhouettes_cheering');
  if (/book|library|study|kitap|kütüphane|çalışma/.test(sOnly)) add('bookshelf_study_wall');
  if (/market|bazaar|pazar|tezgah/.test(sOnly)) add('market_stalls_awnings');

  // Architecture-aware defaults for custom_stage_3d & balcony_facade_3d
  const arch = customEnv && typeof customEnv === 'object' ? String(customEnv.architecture || '').toLowerCase() : '';
  const BY_CUSTOM_ARCH = {
    lake_shore_3d: ['mountain_peaks_vista'],
    courtyard_wall: ['neighborhood_street_houses', 'dense_forest_canopy'],
    desert_island: ['mountain_peaks_vista'],
    snow_peak: ['mountain_peaks_vista', 'dense_forest_canopy'],
    street_plaza: isHistorical ? ['neighborhood_street_houses', 'market_stalls_awnings'] : ['city_skyline_lit', 'neighborhood_street_houses'],
    archway_cafe: ['cafe_bistro_decor', 'bookshelf_study_wall'],
    shop_counter: ['market_stalls_awnings', 'bookshelf_study_wall'],
    court_bench: ['bookshelf_study_wall', 'ancient_pillars_ruins'],
    clinic_room: ['bookshelf_study_wall'],
    train_car: ['mountain_peaks_vista'],
    ship_deck: ['mountain_peaks_vista'],
    balcony_facade: isHistorical ? ['neighborhood_street_houses', 'mountain_peaks_vista'] : ['city_skyline_lit', 'neighborhood_street_houses'],
    stage_room: isHistorical ? ['bookshelf_study_wall', 'ancient_pillars_ruins'] : ['bookshelf_study_wall']
  };

  // World-based guaranteed backdrop layering (ensuring ZERO bare voids!)
  const BY_WORLD = {
    football_stadium_3d: ['dramatic_stage_spotlights', 'city_skyline_lit'],
    apartment_curb_3d: ['neighborhood_street_houses', 'city_skyline_lit'],
    city_street_park_3d: ['luxury_showroom_vitrine', 'city_skyline_lit'],
    luxury_mansion_3d: ['trophy_cabinet_wall', 'bookshelf_study_wall'],
    modern_studio_3d: ['dramatic_stage_spotlights', 'sci_fi_holo_panels'],
    dining_room_3d: ['bookshelf_study_wall', 'cafe_bistro_decor'],
    cozy_living_room_3d: ['bookshelf_study_wall'],
    office_boardroom_3d: ['city_skyline_lit', 'bookshelf_study_wall'],
    cafe_interior_3d: ['cafe_bistro_decor', 'bookshelf_study_wall'],
    hospital_room_3d: ['hospital_medical_bay', 'city_skyline_lit'],
    bedroom_night_3d: ['bookshelf_study_wall'],
    rooftop_hero_3d: ['city_skyline_lit', 'floating_celestial_planets'],
    ancient_arena_3d: ['ancient_pillars_ruins', 'crowd_silhouettes_cheering'],
    great_wall_mountains_3d: ['mountain_peaks_vista', 'ancient_pillars_ruins'],
    forest_meadow_3d: ['dense_forest_canopy', 'mountain_peaks_vista'],
    village_path_exterior_3d: ['neighborhood_street_houses', 'dense_forest_canopy'],
    cottage_fireplace_3d: ['bookshelf_study_wall', 'workshop_tools_wall'],
    historic_workshop_3d: ['workshop_tools_wall', 'bookshelf_study_wall'],
    museum_gallery_3d: ['luxury_gallery_interior', 'ancient_pillars_ruins'],
    science_lab_3d: ['sci_fi_holo_panels', 'dramatic_stage_spotlights'],
    factory_floor_3d: ['workshop_tools_wall', 'dramatic_stage_spotlights'],
    bank_vault_3d: ['dramatic_stage_spotlights', 'trophy_cabinet_wall'],
    ocean_abyss_3d: ['ocean_coral_reef', 'dramatic_stage_spotlights'],
    space_cosmos_3d: ['floating_celestial_planets', 'sci_fi_holo_panels'],
    time_tunnel_3d: ['floating_celestial_planets', 'sci_fi_holo_panels'],
    brain_neural_tunnel_3d: ['sci_fi_holo_panels', 'dramatic_stage_spotlights'],
    stormy_skyline_3d: ['city_skyline_lit', 'dramatic_stage_spotlights'],
    split_comparison_stage_3d: ['dramatic_stage_spotlights', 'sci_fi_holo_panels'],
    alien_balcony_3d: ['floating_celestial_planets', 'sci_fi_holo_panels'],
    alien_plaza_3d: ['floating_celestial_planets', 'sci_fi_holo_panels'],
    hologram_classroom_3d: ['sci_fi_holo_panels', 'bookshelf_study_wall'],
    crystal_observatory_3d: ['floating_celestial_planets', 'bookshelf_study_wall'],
    deep_space_signal_3d: ['floating_celestial_planets', 'dramatic_stage_spotlights'],
    balcony_facade_3d: isHistorical ? ['neighborhood_street_houses', 'mountain_peaks_vista'] : ['city_skyline_lit', 'neighborhood_street_houses']
  };
  const defaults = worldId === 'custom_stage_3d'
    ? (BY_CUSTOM_ARCH[arch] || ['mountain_peaks_vista'])
    : (BY_WORLD[worldId] || ['mountain_peaks_vista']);
  defaults.forEach(add);

  const bgSeed = hashStringSeed(`${topic}|${worldId}|${sceneIndex}`);
  // SAAT / ZAMAN ÖNCELİĞİ: Sahne metnindeki sabah/öğle/günbatımı ifadeleri worldId'deki "night" kelimesini EZER!
  let skyMood = null;
  if (/sabah|07:00|7:00|yedide|morning|sunrise|dawn|uyan|kahvaltı|breakfast|güneş doğ/.test(sOnly)) {
    skyMood = 'dawn';
  } else if (/öğle|gündüz|noon|bright day|afternoon|sunny|güneşli|sokağa çık/.test(sOnly)) {
    skyMood = 'bright_day';
  } else if (/günbatımı|akşamüstü|sunset|dusk|rooftop/.test(sOnly)) {
    skyMood = 'sunset';
  } else if (/fırtına|storm|alarm|tehlike|şok|güvenlik|security|jail|hapis|threat/.test(sOnly)) {
    skyMood = 'stormy';
  } else if (/night|dark|gece|karanlık|uzay|space|alien|stadium|stadyum/.test(`${worldId} ${sOnly}`)) {
    skyMood = 'starry_night';
  } else if (worldId === 'city_street_park_3d' || worldId === 'office_boardroom_3d' || arch === 'lake_shore_3d') {
    skyMood = 'bright_day';
  } else if (worldId === 'dining_room_3d' || worldId === 'cozy_living_room_3d' || worldId === 'cafe_interior_3d') {
    skyMood = 'warm_indoor';
  }

  return { modules: out.slice(0, 4), skyMood, bgSeed };
}

/**
 * Her sahnenin telefon / bildirim içeriğini gerçek anlatı metninden dinamik çıkarır.
 * ASLA alakasız veya güvenlik/çağrı sahnelerine sabit "+$5,000,000" yazmaz!
 */
function derivePhoneScreenSpec(sceneText = '', topic = '', lang = 'en', skyMood = null) {
  const txt = String(sceneText || '').trim();
  const low = txt.toLowerCase();
  const isTr = String(lang || 'en').toLowerCase() === 'tr';

  // Tarihsel / halk hikâyesi sahnelerinde telefon/bildirim ASLA otomatik üretilmez
  // (ancak anlatım kelimenin tam anlamıyla "telefon"/"phone"/"smartphone" diyorsa izin verilir!)
  if (isHistoricalOrFolkTopic(`${topic || ''} ${txt}`) && !/\btelefon|\bphone\b|smartphone/.test(low)) {
    return null;
  }

  // Saat tespiti
  let timeLabel = '09:41';
  const hmMatch = txt.match(/\b(\d{1,2})[:.](\d{2})\b/);
  if (hmMatch) {
    timeLabel = `${String(hmMatch[1]).padStart(2, '0')}:${hmMatch[2]}`;
  } else if (/sabah yedide|7\s*am|at\s*7|yedide/.test(low)) {
    timeLabel = '07:00';
  } else if (/sabah|morning|dawn/.test(low)) {
    timeLabel = '07:30';
  } else if (/gece|night/.test(low)) {
    timeLabel = '23:15';
  } else if (skyMood === 'dawn') {
    timeLabel = '07:00';
  }

  // Tırnak içi uyarı metni varsa öncelik ver
  const quoteMatch = txt.match(/['"“”‘’]([^'"“”‘’]{3,28})['"“”‘’]/);
  const quoted = quoteMatch ? quoteMatch[1].trim() : '';

  // 1) Güvenlik uyarısı / dolandırıcılık / banka tehlikesi
  if (/güvenlik\s*uyar|security\s*alert|fraud|dolandır|bloke|blocked|suspicious|şüpheli\s*işlem|hapis|jail|phone\s*alert|telefon.*uyar/.test(low)) {
    return {
      theme: 'security_alert',
      badge: isTr ? 'GÜVENLİK UYARISI' : 'SECURITY ALERT',
      title: (quoted || (isTr ? 'BANKA GÜVENLİK' : 'SECURITY ALERT')).toUpperCase(),
      subtitle: isTr ? 'Şüpheli işlem · Acil arama' : 'Unusual activity · Urgent call',
      timeLabel,
      accentColor: '#EF4444'
    };
  }

  // 2) Gelen arama (standalone "çalıyor" ASLA kullanılmaz — "maya çalıyorum" yanlış tetiklemez!)
  if (/telefonu?\s*çalıyor|phone\s*(?:is\s*)?ringing|ringing\s*phone|incoming\s*call|gelen\s*arama|telefonu\s*açtı|telefon.*arıyor|calling\s*your\s*phone/.test(low)) {
    return {
      theme: 'incoming_call',
      badge: isTr ? 'GELEN ARAMA' : 'INCOMING CALL',
      title: quoted || (isTr ? 'BANKA YETKİLİSİ' : 'BANK OFFICER'),
      subtitle: isTr ? 'ÇALINCA HEMEN AÇ...' : 'RINGING NOW...',
      timeLabel,
      accentColor: '#22C55E'
    };
  }

  // 3) Uygulama yenileme / kontrol
  if (/yeniliyorsun|uygulamayı\s*yenile|refresh(?:ing)?\s*(?:the\s*)?app|reloading|checking\s*app|banking\s*app|sıfırlar/.test(low)) {
    return {
      theme: 'app_refresh',
      badge: isTr ? 'MOBİL BANKACILIK' : 'BANKING APP',
      title: isTr ? 'YENİLENİYOR...' : 'REFRESHING...',
      subtitle: isTr ? 'Bakiye doğrulanıyor' : 'Verifying balance',
      timeLabel,
      accentColor: '#0EA5E9'
    };
  }

  // 4) Para yatma / bakiye / milyon dolar (sahnede para varsa VEYA ekranı gösterme sahnesinde konu para içeriyorsa!)
  const showingScreenFromTopic = /ekranı göster|shows.*screen|show.*screen|ekranını göster/.test(low);
  const topicLow = String(topic || '').toLowerCase();
  const hasMoneyWord = /dolar|dollar|euro|tl|lira|₺|\$|€|milyon|million|milyar|billion|bakiye|balance|hesab|account|deposit|ödeme|payment|para|money/.test(low)
    || (showingScreenFromTopic && /dolar|dollar|euro|tl|lira|₺|\$|€|milyon|million|milyar|billion|bakiye|balance|hesab|account|deposit/.test(topicLow));
  if (hasMoneyWord) {
    let amtTitle = '';
    const numSym = txt.match(/(\$|€|₺)\s*[\d.,]+(?:\s*(?:million|billion|m|b|k|milyon|milyar))?/i);
    if (numSym) amtTitle = numSym[0].replace(/\s+/g, ' ').trim();
    else if (/beş milyon dolar|five million|\$5\s*m|5\s*milyon\s*dolar|5 million/i.test(`${low} ${topicLow}`)) {
      amtTitle = '+$5,000,000';
    } else if (/milyar|billion/i.test(low)) {
      amtTitle = isTr ? '+1 MİLYAR $' : '+$1,000,000,000';
    } else {
      amtTitle = isTr ? 'YENİ BAKİYE' : 'NEW BALANCE';
    }
    return {
      theme: 'bank_deposit',
      badge: isTr ? 'BANKA BİLDİRİMİ' : 'BANK DEPOSIT',
      title: amtTitle,
      subtitle: isTr ? `${timeLabel} · Hesaba yatırıldı` : `${timeLabel} · Transfer completed`,
      timeLabel,
      accentColor: '#10B981'
    };
  }

  // 5) Mesaj / SMS / e-posta / bildirim
  if (/mesaj|message|text\s*message|sms|istifa|email|e-posta|bildirim|notification/.test(low)) {
    return {
      theme: 'message',
      badge: isTr ? 'YENİ MESAJ' : 'NEW MESSAGE',
      title: quoted || (isTr ? 'MESAJ ALINDI' : 'MESSAGE RECEIVED'),
      subtitle: txt.slice(0, 44),
      timeLabel,
      accentColor: '#3B82F6'
    };
  }

  // 6) Evrensel jenerik bildirim (ASLA "$5,000,000" veya kesik topic sızdırmaz!)
  return {
    theme: 'generic',
    badge: isTr ? 'BİLDİRİM' : 'NOTIFICATION',
    title: quoted || (isTr ? 'YENİ BİLDİRİM' : 'NEW ALERT'),
    subtitle: `${timeLabel} · ${isTr ? 'Ekran bildirimi' : 'Screen alert'}`,
    timeLabel,
    accentColor: '#6366F1'
  };
}

/**
 * Kelime zaman damgalarından (ElevenLabs) tek sahne içinde çoklu cümle/vuruş koreografisi sentezler:
 * - Her alt cümle için `actor.actionBeats` (fincan düşürme, gözlük düzeltme, telefon açma/gösterme/çalma/yenileme)
 * - Her vuruş için `camera.beats` (wide -> closeup -> prop_closeup -> dad closeup gibi canlı sinema kesmeleri!)
 * - Düşen fincan/nesne (`drop_fall`) & çalan telefon (`phone_ring`) için tam kelime anı `triggerAtPct`
 */
function synthesizeSceneBeats3D(scene = {}, timedScene = {}, { topic = '', lang = 'en', skyMood = null } = {}) {
  const words = Array.isArray(timedScene && timedScene.words) ? timedScene.words : [];
  const durSec = Math.max(1.0, (Number(timedScene && timedScene.durationFrames) || Number(scene.durationFrames) || 90) / 30);
  const fullText = String((timedScene && timedScene.text) || scene.text || '').trim();
  const lowFull = fullText.toLowerCase();
  const actors = Array.isArray(scene.actors) ? scene.actors : [];
  const props = Array.isArray(scene.props) ? scene.props : [];
  const clampPct = (v) => Number(Math.max(0, Math.min(0.92, v)).toFixed(3));

  const findWordPct = (regex, fallbackPct = 0.25) => {
    for (const w of words) {
      const wTxt = String(w && w.word || '').toLowerCase();
      if (regex.test(wTxt)) return clampPct((Number(w.start) || 0) / durSec);
    }
    return clampPct(fallbackPct);
  };

  const isHistorical = isHistoricalOrFolkTopic(`${topic || ''} ${fullText}`);
  const phoneMentioned = hasExplicitPhoneCue(fullText) && (!isHistorical || /\btelefon|\bphone\b|smartphone/.test(lowFull));
  const phoneSpec = phoneMentioned ? derivePhoneScreenSpec(fullText, topic, lang, skyMood) : null;

  // Telefon prop'larını ve elde tutulan telefonları her zaman senaryoya uygun gerçek metin + dil uyumlu badge ile güncelle
  if (phoneSpec) {
    props.forEach((pr) => {
      if (pr && pr.id === 'smartphone_alert') {
        if (!pr.label || /^\+?\$5[,.]?0{3}/.test(String(pr.label))) pr.label = phoneSpec.title;
        if (!pr.subtitle || /7:00 AM.*BANK DEPOSIT/i.test(String(pr.subtitle))) pr.subtitle = phoneSpec.subtitle;
        pr.badge = pr.badge || phoneSpec.badge;
        pr.phoneTheme = pr.phoneTheme || phoneSpec.theme;
        pr.phoneTime = pr.phoneTime || phoneSpec.timeLabel;
        if (phoneSpec.theme === 'incoming_call' || phoneSpec.theme === 'security_alert') {
          if (/çalıyor|ringing|arıyor|calling|yanıp sönüyor|flashing/.test(lowFull)) {
            pr.animAction = 'phone_ring';
            pr.triggerAtPct = pr.triggerAtPct != null ? pr.triggerAtPct : findWordPct(/çalıyor|ring|ekran|uyarı|alert|güvenlik/, 0.28);
          }
        } else if (phoneSpec.theme === 'app_refresh') {
          pr.animAction = 'refresh_pulse';
          pr.triggerAtPct = 0.08;
        }
      }
    });
  }

  // Aktör rolü eşleştiricisi (anne/baba/host/arkadaş/görevli)
  const findActorByRole = (roleRx) => actors.find((a) => roleRx.test(String(a && a.castId || '').toLowerCase())) || null;
  const hostActor = actors.find((a) => a && a.isHost) || actors[0] || null;
  const momActor = findActorByRole(/mom|mother|anne|wife|woman|elder_aunt|teyze/);
  const dadActor = findActorByRole(/dad|father|baba|husband|uncle/);
  const friendActor = findActorByRole(/friend|arkadaş|buddy|kanka/);

  const camBeats = [];
  const addCamBeat = (startPct, target, shot, shake = false) => {
    const sp = clampPct(startPct);
    if (camBeats.some((b) => Math.abs(b.startPct - sp) < 0.09)) return;
    camBeats.push({ startPct: sp, target, shot, ...(shake ? { shake: true } : {}) });
  };
  const pushActorBeat = (act, beat) => {
    if (!act) return;
    if (!Array.isArray(act.actionBeats)) act.actionBeats = [];
    const sp = clampPct(beat.startPct);
    if (act.actionBeats.some((b) => Math.abs(b.startPct - sp) < 0.08)) return;
    act.actionBeats.push({ ...beat, startPct: sp });
  };

  // 1) Anlık Eylem: Fincan / Bardak / Eşya Düşürme ("düşürüyor", "drops", "dropped", "spills")
  const hasCupDrop = /fincan|cup|mug|bardak|glass/.test(lowFull) && /düşür|drop|dök|spill|kır|slip/.test(lowFull);
  if (hasCupDrop) {
    const momPct = findWordPct(/annen|mom|mother|fincan|cup|mug|bardak/, 0.30);
    const dropPct = findWordPct(/düşür|drop|dök|spill|fırlat/, Math.min(0.55, momPct + 0.08));
    const dropper = momActor || findActorByRole(/friend|guest|host/) || hostActor;
    if (dropper) {
      if (dropPct > 0.08) {
        pushActorBeat(dropper, { startPct: 0.0, pose: 'hold_object', expression: 'curious', heldItem: 'cup' });
      }
      pushActorBeat(dropper, { startPct: dropPct, pose: 'drop_item', expression: 'shocked', heldItem: 'none' });
      if (hostActor && hostActor !== dropper) {
        pushActorBeat(hostActor, { startPct: Math.max(0.08, dropPct - 0.05), pose: 'shock', expression: 'shocked', heldItem: 'none' });
      }
      const dropPos = [Number(dropper.position[0]) || 0, 1.24, (Number(dropper.position[2]) || 0) + 0.32];
      const existingCup = props.find((p) => p && p.id === 'coffee_cup_steam');
      if (existingCup) {
        existingCup.animAction = 'drop_fall';
        existingCup.triggerAtPct = dropPct;
        existingCup.position = dropPos;
        existingCup.placement = 'floating';
      } else {
        props.push({
          id: 'coffee_cup_steam',
          label: '',
          subtitle: '',
          accentColor: '#F8FAFC',
          position: dropPos,
          moveTo: null,
          moveWindow: [0, 0.6],
          rotationY: 0,
          animAction: 'drop_fall',
          triggerAtPct: dropPct,
          appearAtPct: 0,
          placement: 'floating',
          renderStyle: 'solid',
          scale: 0.38
        });
      }
      // 'medium' kadraj seçilir ki hem annenin şok olmuş elleri hem düşen/dökülen fincan birlikte görünsün!
      addCamBeat(Math.max(0.18, momPct - 0.06), `actor:${dropper.castId || 'mom'}`, 'medium', true);
    }
  }

  // 2) Anlık Eylem: Gözlük Düzeltme ("gözlüğünü düzeltip", "adjusts glasses", "pushes up glasses")
  const hasGlassesAdj = /gözlüğ|gözlük|glasses|spectacles/.test(lowFull) && /düzelt|adjust|push|kaldır|dokun|it/.test(lowFull);
  if (hasGlassesAdj) {
    const gPct = findWordPct(/baban|dad|father|gözlüğ|gözlük|glasses|düzelt|adjust/, 0.56);
    const adjuster = dadActor || actors.find((a) => a !== momActor && a !== hostActor) || hostActor;
    if (adjuster) {
      pushActorBeat(adjuster, { startPct: Math.max(0, gPct - 0.12), pose: 'explain', expression: 'curious' });
      pushActorBeat(adjuster, { startPct: gPct, pose: 'adjust_glasses', expression: 'shocked' });
      addCamBeat(Math.max(0.2, gPct - 0.05), `actor:${adjuster.castId || 'dad'}`, 'closeup', false);
    }
  }

  // 3) Anlık Eylem: Ekran Gösterme / Telefona Bakma / Arama Yanıtlama / Yenileme
  if (phoneSpec && hostActor) {
    const showPct = findWordPct(/göster|show|display|ekranı/, 0.08);
    if (/göster|show/.test(lowFull)) {
      pushActorBeat(hostActor, { startPct: 0.0, pose: 'show_phone', expression: 'curious', heldItem: 'phone', phoneText: phoneSpec.title, phoneTheme: phoneSpec.theme });
      hostActor.phoneText = phoneSpec.title;
      hostActor.phoneBadge = phoneSpec.badge;
      hostActor.phoneTheme = phoneSpec.theme;
      hostActor.phoneSubtitle = phoneSpec.subtitle;
      hostActor.phoneTime = phoneSpec.timeLabel;
      if (showPct < 0.25) addCamBeat(0.0, `actor:${hostActor.castId || 'host'}`, 'medium', false);
    } else if (/çalıyor|ringing|arıyor|calling|açıyorsun|açtın/.test(lowFull) && !/telefonunu açıyorsun/.test(lowFull)) {
      const ringPct = findWordPct(/çalıyor|ring|uyarı|güvenlik|security/, 0.28);
      pushActorBeat(hostActor, { startPct: 0.0, pose: 'tap_phone', expression: 'curious', heldItem: 'phone', phoneText: phoneSpec.title, phoneTheme: phoneSpec.theme });
      pushActorBeat(hostActor, { startPct: ringPct, pose: 'shock', expression: 'shocked', heldItem: 'none' });
      hostActor.phoneText = phoneSpec.title;
      hostActor.phoneBadge = phoneSpec.badge;
      hostActor.phoneTheme = phoneSpec.theme;
      hostActor.phoneSubtitle = phoneSpec.subtitle;
      hostActor.phoneTime = phoneSpec.timeLabel;
      const phoneProp = props.find((p) => p && p.id === 'smartphone_alert');
      if (phoneProp) {
        addCamBeat(0.0, `actor:${hostActor.castId || 'host'}`, 'medium', false);
        addCamBeat(ringPct, 'prop:smartphone_alert', 'prop_closeup', true);
      }
    } else if (/telefon|phone|uygulama|app|yeniliyorsun|refresh|açıyorsun/.test(lowFull)) {
      const shockPct = findWordPct(/tam|beş|milyon|million|şok|shock|kesiliyor|sıfırlar|donuyor/, 0.45);
      hostActor.phoneText = phoneSpec.title;
      hostActor.phoneBadge = phoneSpec.badge;
      hostActor.phoneTheme = phoneSpec.theme;
      hostActor.phoneSubtitle = phoneSpec.subtitle;
      hostActor.phoneTime = phoneSpec.timeLabel;
      pushActorBeat(hostActor, { startPct: 0.0, pose: 'tap_phone', expression: 'curious', heldItem: 'phone', phoneText: phoneSpec.title, phoneTheme: phoneSpec.theme });
      pushActorBeat(hostActor, { startPct: shockPct, pose: 'gasp_cover_mouth', expression: 'shocked', heldItem: 'phone', phoneText: phoneSpec.title, phoneTheme: phoneSpec.theme });
      addCamBeat(0.0, `actor:${hostActor.castId || 'host'}`, 'wide', false);
      addCamBeat(shockPct, `actor:${hostActor.castId || 'host'}`, 'closeup', true);
    }
  }

  // 4) Anlık Eylem: Vitrine / Arabaya Hayranlıkla Bakma (büyük araç + kahraman + altın vitrin BİRLİKTE görünsün!)
  if (/vitrin|showroom|lüks araba|spor araba|sports car|bakıyorsun|admiring/.test(lowFull) && hostActor) {
    const carPct = findWordPct(/araba|car|vitrin|showroom|uçak/, 0.35);
    pushActorBeat(hostActor, { startPct: 0.0, pose: 'admire_window', expression: 'happy' });
    addCamBeat(0.0, 'stage', 'wide', false);
    addCamBeat(carPct, 'stage', 'low_hero', false);
  }

  // 5) Hiçbir sahne tek/ölü kamera açısından donmasın: eğer >= 2.6s ve beat yoksa otomatik ritimli 2 beat!
  const hasExplicitCamBeats = Boolean(scene.camera && Array.isArray(scene.camera.beats) && scene.camera.beats.length > 0);
  if (!hasExplicitCamBeats && camBeats.length === 0 && durSec >= 2.6 && actors.length > 0) {
    if (actors.length >= 2) {
      addCamBeat(0.0, 'stage', 'wide', false);
      addCamBeat(0.46, `actor:${(friendActor || momActor || dadActor || actors[1]).castId || '1'}`, 'closeup', false);
    } else if (hostActor) {
      addCamBeat(0.0, `actor:${hostActor.castId || 'host'}`, 'wide', false);
      addCamBeat(0.50, `actor:${hostActor.castId || 'host'}`, 'closeup', false);
    }
  }

  // Başı 0.0'dan başlatmayı garantile
  if (!hasExplicitCamBeats && camBeats.length > 0) {
    camBeats.sort((a, b) => a.startPct - b.startPct);
    if (camBeats[0].startPct > 0.14) {
      camBeats.unshift({ startPct: 0.0, target: 'stage', shot: actors.length >= 2 ? 'wide' : 'medium' });
    } else {
      camBeats[0].startPct = 0.0;
    }
    scene.camera = scene.camera || {};
    scene.camera.beats = camBeats.slice(0, 5);
  }

  // Üst glassmorphic phoneOverlay yalnızca gerçek bildirim/uyarı sahnelerinde çıkar (aile tepki sahnelerini ASLA örtmez!)
  const isFamilyReactionScene = Boolean(hasCupDrop || hasGlassesAdj);
  const showOverlayNow = Boolean(
    phoneSpec && phoneSpec.theme !== 'generic' && !isFamilyReactionScene && (
      /ekran|screen|bildirim|notification|uyarı|alert|mesaj|message|çalıyor|ringing|banka hesab|account|yeniliyorsun|refresh/.test(lowFull)
    )
  );
  if (showOverlayNow && !scene.phoneOverlay) {
    scene.phoneOverlay = {
      ...phoneSpec,
      triggerAtPct: findWordPct(/uyarı|alert|güvenlik|security|beş|milyon|million|çalıyor|ring|ekran|screen|mesaj|message/, 0.10)
    };
  }

  return scene;
}

function sanitizeTopBanner(rawBanner, spokenText = '') {
  const b = String(rawBanner || '').trim();
  if (!b) return '';
  const words = b.split(/\s+/).filter(Boolean);
  const sp = String(spokenText || '').trim().toLowerCase();
  const bl = b.toLowerCase();
  // Drop raw truncated narration sentences leaked into topBanner!
  if (sp && (words.length >= 5 || b.length > 26)) {
    const prefix = bl.replace(/[^a-zçğıöşü0-9\s]/gi, '').trim().slice(0, 18);
    if (prefix.length >= 10 && sp.replace(/[^a-zçğıöşü0-9\s]/gi, '').includes(prefix)) {
      return '';
    }
  }
  if (words.length >= 4 && b.length >= 24 && !/[!?]$/.test(b) && /[a-zçğıöşü]/.test(b)) {
    return '';
  }
  return b.slice(0, 28);
}

const VALID_CUSTOM_OUTFITS = new Set([
  'apron', 'tunic_armor', 'robe_cape', 'scholar_robe', 'jersey', 'explorer_vest', 'lab_coat',
  'dress', 'chef', 'uniform', 'vest', 'tshirt'
]);
const VALID_CUSTOM_HEADWEAR = new Set([
  'headscarf', 'iron_helmet', 'horned_helmet', 'crown', 'explorer_hat',
  'beret', 'chef_hat', 'turban', 'police_cap', 'fez', 'bow'
]);
const VALID_FACIAL_HAIR = new Set(['none', 'mustache', 'curled_mustache', 'full_beard', 'goatee', 'stubble']);
const VALID_BUILDS = new Set(['slim', 'average', 'stout']);
const VALID_HAIR_STYLES = new Set(['short', 'spiky', 'buzz', 'curly', 'long', 'bob', 'ponytail', 'bun', 'bald', 'twin_buns', 'side_part']);
const VALID_SPECIES = new Set(['human', 'alien', 'robot']);
const VALID_CUSTOM_ARCH = new Set([
  'balcony_facade', 'street_plaza', 'archway_cafe', 'clinic_room', 'court_bench',
  'shop_counter', 'courtyard_wall', 'train_car', 'ship_deck', 'desert_island', 'snow_peak', 'stage_room', 'lake_shore_3d'
]);
const VALID_FLOOR_MATERIALS = new Set(['wood', 'tile', 'grass', 'stone', 'sand', 'asphalt', 'carpet', 'water', 'snow']);

const DEFAULT_HEADWEAR_COLORS = {
  turban: '#F8FAFC',
  chef_hat: '#FFFFFF',
  fez: '#B91C1C',
  beret: '#1E293B',
  police_cap: '#1E3A5F'
};

function sanitizeHexColorSafe(val, fallback) {
  const s = String(val || '').trim();
  return /^#[0-9a-f]{6}$/i.test(s) ? s.toUpperCase() : fallback;
}

function inferCustomEnvFromWorldHint(rawWorldId = '', sceneText = '') {
  const blob = `${String(rawWorldId || '')} ${String(sceneText || '')}`.toLowerCase();
  if (/lake|göl|shore|pond|river|nehir|kıyı|göl\s*kenar/.test(blob)) {
    return { architecture: 'lake_shore_3d', floorMaterial: 'grass', floorColor: '#65A30D', wallColor: '#7DD3FC', trimColor: '#78350F', accentColor: '#0EA5E9' };
  }
  if (/balcon|balkon|terrace|teras/.test(blob)) {
    return { architecture: 'balcony_facade', floorMaterial: 'tile', floorColor: '#D6CFC2', wallColor: '#F5E6D3', trimColor: '#7C2D12', accentColor: '#DC2626' };
  }
  if (/court|judge|trial|gavel|lawyer|mahkeme|hâkim|hakim|dava/.test(blob)) {
    return { architecture: 'court_bench', floorMaterial: 'wood', floorColor: '#8B5A32', wallColor: '#6D4C41', trimColor: '#451A03', accentColor: '#FACC15' };
  }
  if (/barber|shop|bakery|store|market|butcher|pharmacy|berber|fırın|dükkan|bakkal|mağaza/.test(blob)) {
    return { architecture: 'shop_counter', floorMaterial: 'tile', floorColor: '#E2E8F0', wallColor: '#FEF3C7', trimColor: '#78350F', accentColor: '#DC2626' };
  }
  if (/train|metro|subway|bus|tram|compartment|tren|vagon|otobüs|kondüktör/.test(blob)) {
    return { architecture: 'train_car', floorMaterial: 'carpet', floorColor: '#334155', wallColor: '#475569', trimColor: '#1E293B', accentColor: '#B91C1C' };
  }
  if (/ship|boat|yacht|ferry|pirate|deck|gemi|tekne|vapur|kaptan|korsan/.test(blob)) {
    return { architecture: 'ship_deck', floorMaterial: 'wood', floorColor: '#92400E', wallColor: '#0EA5E9', trimColor: '#78350F', accentColor: '#EF4444' };
  }
  if (/island|beach|palm|desert|sand|ada|sahil|plaj|çöl|palmiye/.test(blob)) {
    return { architecture: 'desert_island', floorMaterial: 'sand', floorColor: '#FDE68A', wallColor: '#38BDF8', trimColor: '#92400E', accentColor: '#16A34A' };
  }
  if (/snow|ski|alps|winter|glacier|kar|kayak|kış|buzul/.test(blob)) {
    return { architecture: 'snow_peak', floorMaterial: 'snow', floorColor: '#F1F5F9', wallColor: '#BAE6FD', trimColor: '#475569', accentColor: '#0284C7' };
  }
  if (/clinic|dentist|doctor|exam|ward|klinik|dişçi|doktor|muayene/.test(blob)) {
    return { architecture: 'clinic_room', floorMaterial: 'tile', floorColor: '#F1F5F9', wallColor: '#E0F2FE', trimColor: '#0284C7', accentColor: '#38BDF8' };
  }
  if (/courtyard|village|mosque|hodja|hoca|avlu|köy|bahçe/.test(blob)) {
    return { architecture: 'courtyard_wall', floorMaterial: 'stone', floorColor: '#CBD5E1', wallColor: '#E7E5E4', trimColor: '#78350F', accentColor: '#10B981' };
  }
  if (/cafe|tavern|restaurant|bistro|diner|kafe|lokanta|restoran|çayhane|kahvehane/.test(blob)) {
    return { architecture: 'archway_cafe', floorMaterial: 'tile', floorColor: '#E7E5E4', wallColor: '#F5E6D3', trimColor: '#7C2D12', accentColor: '#F59E0B' };
  }
  if (/street|plaza|square|alley|pazar|sokak|meydan|cadde/.test(blob)) {
    return { architecture: 'street_plaza', floorMaterial: 'stone', floorColor: '#94A3B8', wallColor: '#F5D0A9', trimColor: '#475569', accentColor: '#F59E0B' };
  }
  return { architecture: 'stage_room', floorMaterial: 'wood', floorColor: '#B47A48', wallColor: '#F3E8D8', trimColor: '#5C3A21', accentColor: '#F59E0B' };
}

function sanitizeCustomEnv(rawEnv, rawWorldId = '', sceneText = '') {
  const inferred = inferCustomEnvFromWorldHint(rawWorldId, sceneText);
  if (!rawEnv || typeof rawEnv !== 'object') return inferred;
  const reqArch = String(rawEnv.architecture || '').trim().toLowerCase();
  const reqFloor = String(rawEnv.floorMaterial || '').trim().toLowerCase();
  return {
    architecture: VALID_CUSTOM_ARCH.has(reqArch) ? reqArch : inferred.architecture,
    floorMaterial: VALID_FLOOR_MATERIALS.has(reqFloor) ? reqFloor : inferred.floorMaterial,
    floorColor: sanitizeHexColorSafe(rawEnv.floorColor, inferred.floorColor),
    wallColor: sanitizeHexColorSafe(rawEnv.wallColor, inferred.wallColor),
    trimColor: sanitizeHexColorSafe(rawEnv.trimColor, inferred.trimColor),
    accentColor: sanitizeHexColorSafe(rawEnv.accentColor, inferred.accentColor)
  };
}

function sanitizeAccessories(rawAcc) {
  if (!rawAcc) return null;
  if (Array.isArray(rawAcc)) {
    const out = {};
    for (const k of rawAcc) {
      const clean = String(k || '').trim();
      if (clean) out[clean] = true;
    }
    return Object.keys(out).length ? out : null;
  }
  if (typeof rawAcc === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(rawAcc)) {
      if (v) out[String(k).trim()] = true;
    }
    return Object.keys(out).length ? out : null;
  }
  return null;
}

function normalizeCastTraits(raw = {}, idx = 0) {
  const norm = directorEngine.normalizeCastCharacter(raw || {}, idx);
  const reqHeadwear = raw && raw.headwear ? String(raw.headwear).toLowerCase().trim() : '';
  if (!reqHeadwear || reqHeadwear === 'none') {
    norm.headwear = 'none';
  } else if (VALID_CUSTOM_HEADWEAR.has(reqHeadwear)) {
    norm.headwear = reqHeadwear;
    if (raw.headwearColor) {
      norm.headwearColor = String(raw.headwearColor);
    } else if (DEFAULT_HEADWEAR_COLORS[reqHeadwear]) {
      norm.headwearColor = DEFAULT_HEADWEAR_COLORS[reqHeadwear];
    }
  }
  if (raw && String(raw.glasses || '').toLowerCase() === 'sunglasses') {
    norm.glasses = 'sunglasses';
  }
  const reqOutfit = raw && raw.outfit ? String(raw.outfit).toLowerCase().trim() : '';
  if (VALID_CUSTOM_OUTFITS.has(reqOutfit)) {
    norm.outfit = reqOutfit;
  }
  const reqHair = raw && raw.hairStyle ? String(raw.hairStyle).toLowerCase().trim() : '';
  if (VALID_HAIR_STYLES.has(reqHair)) {
    norm.hairStyle = reqHair;
  }
  const reqFacial = raw && raw.facialHair ? String(raw.facialHair).toLowerCase().trim() : '';
  if (VALID_FACIAL_HAIR.has(reqFacial)) {
    norm.facialHair = reqFacial;
  }
  const reqBuild = raw && raw.build ? String(raw.build).toLowerCase().trim() : '';
  if (VALID_BUILDS.has(reqBuild)) {
    norm.build = reqBuild;
  }
  if (raw && (raw.ageRole === 'elder' || raw.ageRole === 'child' || raw.ageRole === 'adult')) {
    norm.ageRole = raw.ageRole;
    if (raw.ageRole === 'elder' && (!raw.hairColor || raw.hairColor === '#2B1F1B')) {
      norm.hairColor = '#D1D5DB';
    }
  }
  const reqSpecies = raw && raw.species ? String(raw.species).toLowerCase().trim() : '';
  if (VALID_SPECIES.has(reqSpecies)) {
    norm.species = reqSpecies;
    if (reqSpecies === 'alien' && (!raw.skinColor || raw.skinColor === '#F3CFB6')) {
      norm.skinColor = '#7DD3D8';
    } else if (reqSpecies === 'robot' && (!raw.skinColor || raw.skinColor === '#F3CFB6')) {
      norm.skinColor = '#CBD5E1';
    }
  }
  const acc = sanitizeAccessories(raw && raw.accessories);
  if (acc) norm.accessories = acc;
  if (raw && raw.glowColor) norm.glowColor = String(raw.glowColor).slice(0, 16);
  if (raw && raw.eyeColor) norm.eyeColor = String(raw.eyeColor).slice(0, 16);
  return norm;
}

function guessWorld3DFromText(text, nicheId = 'chaos', fallbackIdx = 0) {
  const s = String(text || '').toLowerCase();
  if (/balcony|twin moon|alien.*night|alien.*planet|uzaylı.*balkon|ikiz ay|yabancı gezegen/.test(s) && /alien|twin|uzaylı|planet|gezegen|ikiz/.test(s)) return 'alien_balcony_3d';
  if (/balcony|balkon|camdan|pencereden.*atla|apartman.*balkon|jump.*balcony|caught.*balcony/.test(s)) return 'balcony_facade_3d';
  if (/alien.*city|alien.*plaza|bioluminesc|crystal arch|uzaylı şehir|kristal meydan/.test(s)) return 'alien_plaza_3d';
  if (/hologram.*class|classroom|amphitheater|teacher.*earth|sınıf|hologram.*ders|amfi/.test(s)) return 'hologram_classroom_3d';
  if (/observatory|telescope|star chart|gözlemevi|teleskop|yıldız harita/.test(s)) return 'crystal_observatory_3d';
  if (/beacon|radio signal|deep space.*signal|sinyal kule|radyo sinyal|uzaya sinyal/.test(s)) return 'deep_space_signal_3d';
  if (/fireplace|hearth|stew|soup|cooking|aunt|grandma|cottage|şömine|teyze|yemek hazırl|çorba|tencere/.test(s)) return 'cottage_fireplace_3d';
  if (/horse|rider|saddle|dismount|village|countryside|atını|atından|köy|evine doğru/.test(s)) return 'village_path_exterior_3d';
  if (/bodyguard|gleaming luxury car|luxury car|outside your apartment|koruma|apartman kapısı|lüks araba/.test(s)) return 'apartment_curb_3d';
  if (/dining table|dining lamp|family dining|briefcase|bank statement|real estate deed|akşam yemeği|yemek masası|siyah çanta/.test(s)) return 'dining_room_3d';
  if (/lightning|thunder|storm|skyscraper|yıldırım|şimşek|gökdelen/.test(s)) return 'stormy_skyline_3d';
  if (/brain|mind|neuron|amygdala|memory|beyin|sinir|hafıza/.test(s)) return 'brain_neural_tunnel_3d';
  if (/ocean|whale|fish|sea|underwater|okyanus|balina|balık|deniz/.test(s)) return 'ocean_abyss_3d';
  if (/space|planet|astronaut|cosmos|rocket|moon|uzay|gezegen|astronot/.test(s)) return 'space_cosmos_3d';
  if (/airplane|flight|cabin|window|plane|uçak|kabin|pencere/.test(s)) return 'airplane_cabin_3d';
  if (/great wall|china|çin seddi|mountain|dağ/.test(s)) return 'great_wall_mountains_3d';
  if (/viking|roman|gladiator|ancient|arena|myth|antik|efsane|tarih/.test(s)) return 'ancient_arena_3d';
  if (/stadium|football|soccer|goal|stadyum|futbol/.test(s)) return 'football_stadium_3d';
  if (/hospital|doctor|patient|hastane|doktor/.test(s)) return 'hospital_room_3d';
  if (/vault|atm|safe door|banka kasa/.test(s)) return 'bank_vault_3d';
  if (/mansion|private jet|villa|malikane|lüks/.test(s)) return 'luxury_mansion_3d';
  if (/hero|spider|rooftop|kahraman|çatı/.test(s)) return 'rooftop_hero_3d';
  if (/lab|scientist|experiment|dna|taste|tongue|bilim|deney/.test(s)) return 'science_lab_3d';
  if (/workshop|invent|patent|beanie|watch|atölye|icat/.test(s)) return 'historic_workshop_3d';
  if (/factory|machine|production|fabrika|üretim/.test(s)) return 'factory_floor_3d';
  if (/time|century|timeline|era|zaman|yüzyıl/.test(s)) return 'time_tunnel_3d';
  if (/sleep|bed|night|dream|uyku|gece|yatak/.test(s)) return 'bedroom_night_3d';
  if (/forest|tree|nature|orman|doğa/.test(s)) return 'forest_meadow_3d';
  if (/cafe|coffee|espresso|kafe|kahve/.test(s)) return 'cafe_interior_3d';
  if (/living room|sofa|family|home|childhood|coupons|grocery|ev|oturma|kanepe|market|indirim/.test(s)) return 'cozy_living_room_3d';
  if (/street|park|crowd|walk|sokak|kalabalık/.test(s)) return 'city_street_park_3d';
  if (/vs|versus|myth vs|compare|karşılaştır/.test(s)) return 'split_comparison_stage_3d';
  if (/office|boss|manager|meeting|work|ofis|patron|toplantı/.test(s)) return 'office_boardroom_3d';

  const pool = NICHE_WORLD_POOLS[String(nicheId || '').toLowerCase()] || NICHE_WORLD_POOLS.chaos;
  return pool[Math.abs(fallbackIdx) % pool.length];
}

function guessProp3DFromText(text, fallbackIdx = 0, opts = {}) {
  const s = String(text || '').toLowerCase();
  const isHistorical = Boolean(opts.isHistorical) || isHistoricalOrFolkTopic(s);
  const isComedy = Boolean(opts.isComedy);
  if (/briefcase|siyah çanta|çanta/.test(s)) return 'black_briefcase_3d';
  if (/deed|bank statement|statement|tapu|döküm/.test(s)) return 'bank_deeds_papers_3d';
  if (/luxury car|gleaming car|sedan|limo|lüks araba/.test(s) && !isHistorical) return 'luxury_sedan_3d';
  if (/rusty car|old car|eski araba/.test(s) && !isHistorical) return 'old_rusty_car_3d';
  if (/horse|rider|saddle|atından|atını| at /.test(s)) return 'horse_3d';
  if (/fireplace|hearth|şömine/.test(s)) return 'fireplace_hearth_3d';
  if (/cooking|stew|soup|pot|yemek hazırl|tencere|kazan|çorba/.test(s)) return 'cooking_pot_stove_3d';
  if (/dining table|family table|masa/.test(s)) return 'dining_table_set_3d';
  if (/gold|money|dollar|cash|billion|million|para|dolar|milyar|milyon|servet/.test(s) && !isHistorical) return 'cash_stack_3d';
  if (/grocery|coupon|supermarket|market|indirim/.test(s) && !isHistorical) return 'grocery_shelf_coupons_3d';
  if (/great wall|çin seddi/.test(s)) return 'great_wall_section_3d';
  if (/viking|helmet|miğfer/.test(s)) return 'viking_helmet_3d';
  if (/airplane|window|pinhole|uçak|delik/.test(s) && !isHistorical) return 'airplane_window_pinhole_3d';
  if (/whale|balina/.test(s)) return 'whale_3d';
  if (/beanie|pompon|ponpon|bere/.test(s)) return 'beanie_pompom_3d';
  if (/goldfish|japon balığı/.test(s)) return 'goldfish_bowl_3d';
  if (/taste|tongue|tat|dil/.test(s)) return 'tongue_taste_map_3d';
  if (/lightning|thunder|tower|yıldırım/.test(s)) return 'lightning_rod_tower';
  if (/brain|mind|neuron|memory|beyin/.test(s) && !isHistorical) return 'glowing_brain';
  if (/shield|protect|kalkan/.test(s) && !isHistorical) return 'shield_metallic';
  if (/coffee|espresso|kahve/.test(s)) return 'coffee_cup_steam';
  if (/money|dollar|million|cash|para|milyon|bank/.test(s) && !isHistorical) return 'cash_stack_3d';
  if (hasExplicitPhoneCue(s) && (!isHistorical || /\btelefon|\bphone\b|smartphone/.test(s))) return 'smartphone_alert';
  if (/clock|minute|second|saat|saniye/.test(s) && !isHistorical) return 'clock_floating';
  if (/heart|pulse|kalp/.test(s)) return 'heart_pulsing_3d';
  if (/dna|gene/.test(s)) return 'dna_helix_3d';
  if (/earth|world|dünya/.test(s)) return 'earth_globe_3d';
  if (/football|soccer|futbol/.test(s)) return 'football_ball_3d';
  if (/trophy|win|kupa/.test(s)) return 'trophy_gold_3d';
  if (/rocket|space|roket|uzay/.test(s) && !isHistorical) return 'rocket_3d';
  if (/alien|ufo|uzaylı/.test(s) && !isHistorical) return 'ufo_saucer_3d';
  if (/spider|hero|mask|kahraman/.test(s)) return 'superhero_mask_3d';
  if (/scale|balance|fair|terazi/.test(s)) return 'scale_balance_3d';
  if (/speak|voice|loud|say|megafon/.test(s) && !isHistorical) return 'megaphone_3d';
  if (/thought|read mind|düşünce/.test(s)) return 'thought_cloud_3d';
  if (/sleep|tired|uyku/.test(s)) return 'sleep_zzz_3d';
  if (/wall|defens|attack|asking why|why did|duvar|savunma/.test(s)) return 'defense_brick_wall';

  const cat = world3dCatalog.getCatalog().props;
  const safePool = (isHistorical || isComedy)
    ? cat.filter((p) => p && !MODERN_PROP_FALLBACK_BLOCK.has(p.id))
    : cat;
  const pool = safePool.length ? safePool : cat;
  return (pool[Math.abs(fallbackIdx) % pool.length] || {}).id || 'thought_cloud_3d';
}

function guessVfxFromWorld(worldId, text, allowMoneyRain) {
  if (worldId === 'stormy_skyline_3d') return 'lightning_storm';
  if (worldId === 'brain_neural_tunnel_3d') return 'neural_pulses';
  if (worldId === 'ocean_abyss_3d') return 'bubbles';
  if (worldId === 'space_cosmos_3d' || worldId === 'time_tunnel_3d') return 'sparks';
  if (allowMoneyRain && explicitMoneyRainCue(text)) return 'money_rain';
  if (worldId === 'cafe_interior_3d' || worldId === 'forest_meadow_3d' || worldId === 'dining_room_3d' || worldId === 'village_path_exterior_3d' || worldId === 'apartment_curb_3d') return 'sunbeams';
  return 'floating_dust';
}

function normalizeVec3(val, fallback) {
  if (!Array.isArray(val) || val.length < 3) return fallback.slice();
  const x = Number(val[0]);
  const y = Number(val[1]);
  const z = Number(val[2]);
  if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) return fallback.slice();
  return [
    Math.max(-3.6, Math.min(3.6, Number(x.toFixed(2)))),
    Math.max(0, Math.min(3.2, Number(y.toFixed(2)))),
    Math.max(-3.0, Math.min(2.2, Number(z.toFixed(2))))
  ];
}

function sanitizePropEntry(rawProp, validPropIds, customBlueprints, hasTableInScene, idx = 0) {
  if (!rawProp || typeof rawProp !== 'object') return null;
  let pid = String(rawProp.id || '').trim();
  let cKey = rawProp.customKey ? world3dCatalog.sanitizeBlueprintId(rawProp.customKey) : '';
  let customBp = cKey ? customBlueprints[cKey] : null;
  let isCustom = pid === 'custom' && Boolean(customBp);
  // Fallback: AI passed a custom blueprint ID directly as `id` (e.g. { id: "goal_post" })
  if (!isCustom && !validPropIds.has(pid) && pid) {
    const directKey = world3dCatalog.sanitizeBlueprintId(pid);
    if (directKey && customBlueprints && customBlueprints[directKey]) {
      pid = 'custom';
      cKey = directKey;
      customBp = customBlueprints[directKey];
      isCustom = true;
    }
  }
  if (!isCustom && !validPropIds.has(pid)) return null;

  const isOverride = rawProp.overrideLocks === true;
  const renderStyle = String(rawProp.renderStyle || 'solid').toLowerCase() === 'hologram' ? 'hologram' : 'solid';
  const isStamp = STAMP_FLOATING_PROP_IDS.has(pid);
  const bpPlace = customBp && customBp.placement ? String(customBp.placement).toLowerCase() : '';
  const reqPlace = String(rawProp.placement || bpPlace || '').toLowerCase();
  const isGround = !isOverride && !isStamp && (GROUNDED_PROP_IDS.has(pid) || reqPlace === 'ground');
  const isTabletop = !isOverride && !isStamp && !isGround && (TABLETOP_PROP_IDS.has(pid) || reqPlace === 'tabletop');
  const placement = isOverride
    ? (reqPlace || 'floating')
    : (isStamp ? 'floating' : (isGround ? 'ground' : (isTabletop ? 'tabletop' : (reqPlace || 'floating'))));

  const defPos = isStamp
    ? [0.58, 1.98, -0.25]
    : (isGround
      ? [0, 0, -0.35]
      : (isTabletop && hasTableInScene ? [0, 0.90, -0.05] : [0.55 - (idx % 2) * 0.25, 1.82, -0.25]));
  const pos = normalizeVec3(rawProp.position, defPos);
  if (!isOverride) {
    if (isStamp) pos[1] = Math.max(1.85, pos[1] || 1.98);
    else if (isGround) pos[1] = 0;
    else if (isTabletop && hasTableInScene) pos[1] = Math.max(0.86, Math.min(1.05, pos[1] || 0.90));
  }

  let moveTo = null;
  if (Array.isArray(rawProp.moveTo) && rawProp.moveTo.length >= 3) {
    moveTo = normalizeVec3(rawProp.moveTo, pos);
    if (!isOverride) {
      if (isStamp) moveTo[1] = Math.max(1.85, moveTo[1] || 1.98);
      else if (isGround) moveTo[1] = 0;
      else if (isTabletop && hasTableInScene) moveTo[1] = Math.max(0.86, Math.min(1.05, moveTo[1] || 0.90));
    }
  }

  const rawScale = Number(rawProp.scale) || 1.0;
  const maxScaleMap = (isGround || isTabletop) ? PROP_MAX_SCALE_ANCHORED : PROP_MAX_SCALE_FLOATING;
  const capScale = isOverride ? 3.0 : (isStamp ? 0.52 : (maxScaleMap[pid] != null ? maxScaleMap[pid] : 1.35));
  const clampedScale = Math.max(isOverride ? 0.08 : 0.22, Math.min(capScale, rawScale));

  return {
    id: isCustom ? 'custom' : pid,
    ...(isCustom ? { customKey: cKey } : {}),
    label: String(rawProp.label || '').slice(0, 22),
    subtitle: String(rawProp.subtitle || '').slice(0, 32),
    accentColor: rawProp.accentColor || '#FACC15',
    position: pos,
    moveTo,
    moveWindow: Array.isArray(rawProp.moveWindow) && rawProp.moveWindow.length >= 2 ? rawProp.moveWindow : [0, 0.58],
    rotationY: Number.isFinite(Number(rawProp.rotationY)) ? Number(rawProp.rotationY) : 0,
    animAction: String(rawProp.animAction || 'none'),
    placement,
    renderStyle,
    ...(isOverride ? { overrideLocks: true } : {}),
    scale: Number(clampedScale.toFixed(2))
  };
}

function buildNarrativeAutoChoreography({ text, worldId, hasRawActors, hasRawProps, castMap, allowMoney }) {
  const s = String(text || '').toLowerCase();
  const autoActors = [];
  const autoProps = [];
  let suggestedWorld = worldId;
  let suggestedCam = null;

  // 1) Yemek masası / Baba / Anne / Siyah çanta / Tapu & Banka dökümü
  if (/(briefcase|dining table|family dining|siyah çanta|yemek masası|bank statement|real estate deed|dining lamp|keep.*grounded)/.test(s)) {
    suggestedWorld = 'dining_room_3d';
    const isReveal = /statement|deed|prank|laugh|explain|rule|lamp|grounded|furious/.test(s);
    autoProps.push({
      id: 'dining_table_set_3d',
      position: [0, 0, -0.25],
      placement: 'ground',
      scale: 1.0
    });
    autoProps.push({
      id: 'black_briefcase_3d',
      position: isReveal ? [-0.22, 0.89, -0.25] : [-0.45, 1.12, -0.78],
      moveTo: isReveal ? null : [0, 0.89, -0.22],
      moveWindow: [0.04, 0.48],
      placement: 'tabletop',
      animAction: isReveal ? 'open_lid' : 'none',
      scale: 0.95
    });
    if (isReveal) {
      autoProps.push({
        id: 'bank_deeds_papers_3d',
        position: [0.15, 0.89, -0.22],
        moveTo: [0.42, 0.89, -0.08],
        moveWindow: [0.06, 0.52],
        placement: 'tabletop',
        animAction: 'slide_out',
        label: '$1,400,000,000',
        subtitle: 'DEED & BANK TRUST',
        scale: 0.92
      });
    }
    if (!castMap.DAD) {
      castMap.DAD = normalizeCastTraits({ outfit: 'jacket', topColor: '#334155', hairStyle: 'short', hairColor: '#4B5563', glasses: 'round', ageRole: 'adult' }, 1);
    }
    if (!castMap.MOM) {
      castMap.MOM = normalizeCastTraits({ outfit: 'cardigan', topColor: '#E11D48', hairStyle: 'bob', hairColor: '#3F2E26', eyewear: 'none', headwear: 'headscarf', headwearColor: '#FDA4AF' }, 2);
    }
    autoActors.push(
      { isHost: false, castId: 'DAD', position: [-0.58, 0, -1.16], rotationY: 0.14, pose: isReveal ? 'hand_over' : 'place_on_table', heldItem: 'none', expression: isReveal ? 'curious' : 'neutral', talking: false },
      { isHost: true, castId: 'host', position: [0.62, 0, -1.14], rotationY: -0.18, pose: isReveal ? 'shock' : 'thinking', expression: isReveal ? 'shocked' : 'curious', talking: false }
    );
    if (/mom|doorway|anne|family/.test(s)) {
      autoActors.push({ isHost: false, castId: 'MOM', position: [1.55, 0, -2.05], rotationY: -0.28, pose: 'wave', expression: 'happy', talking: false });
    }
    suggestedCam = isReveal ? 'dolly_push_in' : 'establishing_wide';
  }
  // 2) Sabah kapı önü / koruma / Lüks araba (YALNIZCA metinde gerçekten baba/koruma geçiyorsa ekle!)
  else if (/(bodyguard|luxury car|gleaming.*car|outside your apartment|koruma|lüks araba|apartman)/.test(s)) {
    const hasGuardCue = /(bodyguard|koruma)/i.test(s);
    const hasDadCue = /(dad|father|baba)/i.test(s);
    suggestedWorld = hasGuardCue || hasDadCue ? 'apartment_curb_3d' : 'city_street_park_3d';
    autoProps.push({
      id: 'luxury_sedan_3d',
      position: [0.22, 0, -1.35],
      rotationY: -0.22,
      placement: 'ground',
      animAction: 'door_open',
      scale: 1.05
    });
    autoActors.push(
      { isHost: true, castId: 'host', position: hasGuardCue ? [-1.42, 0, 0.45] : [-0.82, 0, 0.35], rotationY: 0.34, pose: 'shock', expression: 'shocked', talking: false }
    );
    if (hasDadCue) {
      if (!castMap.DAD) {
        castMap.DAD = normalizeCastTraits({ outfit: 'suit', topColor: '#1E293B', hairStyle: 'short', hairColor: '#64748B', glasses: 'round' }, 1);
      }
      autoActors.push({ isHost: false, castId: 'DAD', position: [-0.66, 0, 0.12], rotationY: 0.28, pose: 'explain', expression: 'happy', talking: false });
    }
    if (hasGuardCue) {
      if (!castMap.BODYGUARD_1) {
        castMap.BODYGUARD_1 = normalizeCastTraits({ outfit: 'suit', topColor: '#0F172A', hairStyle: 'buzz', glasses: 'sunglasses', accentColor: '#E2E8F0' }, 2);
      }
      if (!castMap.BODYGUARD_2) {
        castMap.BODYGUARD_2 = normalizeCastTraits({ outfit: 'suit', topColor: '#0F172A', hairStyle: 'short', glasses: 'sunglasses', accentColor: '#E2E8F0' }, 3);
      }
      autoActors.push(
        { isHost: false, castId: 'BODYGUARD_1', position: [1.38, 0, -0.02], rotationY: -0.45, pose: 'open_door', expression: 'neutral', talking: false },
        { isHost: false, castId: 'BODYGUARD_2', position: [1.62, 0, 0.72], rotationY: -0.35, pose: 'guard_stance', expression: 'neutral', talking: false }
      );
    }
    suggestedCam = 'establishing_wide';
  }
  // 3) Eski paslı araba / Market kuponları
  else if (/(rusty car|old car|clipping coupons|grocery|supermarket|market|indirim|kupon|eski araba)/.test(s)) {
    suggestedWorld = 'cozy_living_room_3d';
    const isCar = /rusty|car|driving|araba/.test(s);
    autoProps.push({
      id: isCar ? 'old_rusty_car_3d' : 'grocery_shelf_coupons_3d',
      position: [0.55, 0, -0.95],
      placement: 'ground',
      scale: 0.92
    });
    if (!castMap.DAD) {
      castMap.DAD = normalizeCastTraits({ outfit: 'cardigan', topColor: '#64748B', hairStyle: 'short', glasses: 'round' }, 1);
    }
    autoActors.push(
      { isHost: true, castId: 'host', position: [-0.95, 0, 0.48], rotationY: 0.25, pose: 'thinking', expression: 'curious', talking: false },
      { isHost: false, castId: 'DAD', position: [-0.15, 0, 0.35], rotationY: -0.15, pose: 'explain', heldItem: isCar ? 'none' : 'bag', expression: 'worried', talking: false }
    );
    suggestedCam = 'orbit_right';
  }
  // 4) Atıyla köye geliş & eve giriş (at kafası kadrajda, aktör kapı dışında güvenle durur!)
  else if (/(horse|rider|saddle|dismount|atını|atından|köy evine|atıyla)/.test(s)) {
    suggestedWorld = 'village_path_exterior_3d';
    autoProps.push({
      id: 'horse_3d',
      position: [-0.95, 0, -0.95],
      moveTo: [-0.72, 0, -0.95],
      rotationY: -0.35,
      placement: 'ground',
      animAction: 'trot_in',
      scale: 0.85
    });
    autoProps.push({
      id: 'wooden_doorway_3d',
      position: [1.18, 0, -1.95],
      rotationY: -0.26,
      placement: 'ground',
      animAction: 'door_open',
      scale: 0.95
    });
    autoActors.push({
      isHost: true,
      castId: 'host',
      position: [0.65, 0, 0.45],
      moveTo: [0.78, 0, -0.58],
      rotationY: -0.35,
      pose: 'open_door',
      heldItem: 'lantern',
      expression: 'curious',
      talking: false
    });
    suggestedCam = 'establishing_wide';
  }
  // 5) Evin içi, şömine ve yemek hazırlayan yaşlı teyze
  else if (/(fireplace|hearth|elder|aunt|grandma|cooking|stew|pot|şömine|teyze|yemek hazırl|çorba)/.test(s)) {
    suggestedWorld = 'cottage_fireplace_3d';
    autoProps.push(
      { id: 'fireplace_hearth_3d', position: [-0.25, 0, -2.05], rotationY: 0, placement: 'ground', scale: 0.96 },
      { id: 'cooking_pot_stove_3d', position: [1.18, 0, -0.95], rotationY: -0.25, placement: 'ground', scale: 0.96 }
    );
    if (!castMap.ELDER_AUNT) {
      castMap.ELDER_AUNT = normalizeCastTraits({
        outfit: 'apron',
        topColor: '#9F1239',
        hairStyle: 'bob',
        hairColor: '#E5E7EB',
        headwear: 'headscarf',
        headwearColor: '#FDE68A',
        glasses: 'round',
        ageRole: 'elder'
      }, 4);
    }
    autoActors.push(
      { isHost: false, castId: 'ELDER_AUNT', position: [0.52, 0, -0.35], rotationY: 0.55, pose: 'stir_pot', heldItem: 'ladle', expression: 'happy', talking: false },
      { isHost: true, castId: 'host', position: [-0.95, 0, 0.42], rotationY: 0.32, pose: 'wave', expression: 'curious', talking: false }
    );
    suggestedCam = 'establishing_wide';
  }

  return {
    suggestedWorld,
    suggestedCam,
    actors: (!hasRawActors || autoActors.length > 0) ? autoActors : null,
    props: (!hasRawProps || autoProps.length > 0) ? autoProps : null
  };
}

function sanitizeWorld3DPlan(rawPlan = {}, opts = {}) {
  const cat = world3dCatalog.getCatalog();
  const validWorldIds = new Set(cat.worlds.map((w) => w.id));
  const validPropIds = new Set(cat.props.map((p) => p.id));
  const validMoves = new Set(cat.cameraMoves.map((c) => c.id));
  const validPortals = new Set(cat.portalTransitions.map((p) => p.id));

  const topic = String(opts.topic || '');
  const lang = String(opts.lang || 'en').trim().toLowerCase() === 'tr' ? 'tr' : 'en';
  const nicheId = String(opts.nicheId || 'chaos');
  const noFixedHost = /^(jokes|fikra|fıkra|comedy)$/i.test(nicheId.trim());
  const hostAccount = String(opts.hostAccount || (noFixedHost ? 'FIKRA' : 'EPOCH')).trim().split(/\s+/)[0].toUpperCase() || 'EPOCH';
  const timedScenes = Array.isArray(opts.timedScenes) ? opts.timedScenes : [];
  const blueprintsDir = opts.blueprintsDir || world3dCatalog.BLUEPRINTS_DIR;
  const allowMoney = isMoneyTopic(topic);

  // 1) Cast Map (tüm hikâye yan karakterleri: baba, anne, koruma, teyze vb.) + Başrol tutarlılığı
  const rawCast = (rawPlan.castMap && typeof rawPlan.castMap === 'object') ? rawPlan.castMap : {};
  const castMap = {};
  Object.keys(rawCast).forEach((k, idx) => {
    castMap[k] = normalizeCastTraits(rawCast[k], idx);
  });
  if (!noFixedHost && castMap.HERO && !castMap.host) {
    castMap.host = { ...castMap.HERO };
  }

  // 2) Özel JSON 3D Blueprint'ler
  const customBlueprints = {};
  const rawBps = (rawPlan.customBlueprints && typeof rawPlan.customBlueprints === 'object') ? rawPlan.customBlueprints : {};
  for (const [k, spec] of Object.entries(rawBps)) {
    const saved = world3dCatalog.saveCustomBlueprint(k, spec, blueprintsDir);
    if (saved) {
      customBlueprints[saved.id] = saved;
      customBlueprints[k] = saved;
    }
  }
  for (const savedBp of world3dCatalog.listSavedBlueprints(blueprintsDir)) {
    if (!customBlueprints[savedBp.id]) customBlueprints[savedBp.id] = savedBp;
  }

  const rawScenes = Array.isArray(rawPlan.scenes) ? rawPlan.scenes : [];
  let prevWorldId = '';
  let sameWorldRun = 0;
  let prevExitPortal = 'none';

  const scenes = timedScenes.map((ts, idx) => {
    const raw = rawScenes[idx] || {};
    const spokenOnlyText = String(ts.text || ts.spokenText || '').trim();
    const sceneText = `${spokenOnlyText} ${ts.visualHint || ''}`.trim();
    const combined = `${topic} ${spokenOnlyText}`;
    const sceneHasDialogue = hasDirectDialogueCue(spokenOnlyText);

    const hasExplicitEmptyActors = Array.isArray(raw.actors) && raw.actors.length === 0;
    const hasRawActors = hasExplicitEmptyActors || (Array.isArray(raw.actors) && raw.actors.length > 0);
    const hasRawProps = (Array.isArray(raw.props) && raw.props.length > 0) || Boolean(raw.heroProp && raw.heroProp.id);

    // Hikâye koreografi yardımcısı: YALNIZCA Gemini actors veya props boş bıraktıysa devreye gir (Gemini'yi ezme!)
    const choreo = (!hasRawActors || !hasRawProps)
      ? buildNarrativeAutoChoreography({
          text: spokenOnlyText,
          worldId: validWorldIds.has(raw.worldId) ? raw.worldId : guessWorld3DFromText(spokenOnlyText, nicheId, idx),
          hasRawActors,
          hasRawProps,
          castMap,
          allowMoney
        })
      : { suggestedWorld: null, suggestedCam: null, actors: null, props: null };

    const sceneOverride = raw.overrideLocks === true;
    const rawWorldStr = String(raw.worldId || '').trim();
    const isUnknownCreativeWorld = Boolean(rawWorldStr && !validWorldIds.has(rawWorldStr) && rawWorldStr !== 'custom_stage_3d');
    // Dünya seçimi: Bilinmeyen yaratıcı dünyalar (ör. "courtroom_3d", "barbershop_3d", "desert_island_3d")
    // artık office_boardroom_3d'ye ÇÖKMEZ — otomatik custom_stage_3d + parametrik customEnv olur!
    let worldId = validWorldIds.has(rawWorldStr)
      ? rawWorldStr
      : (isUnknownCreativeWorld
        ? 'custom_stage_3d'
        : (choreo.suggestedWorld || guessWorld3DFromText(sceneText || combined, nicheId, idx)));
    let customEnv = null;
    if (worldId === 'custom_stage_3d' || (raw.customEnv && typeof raw.customEnv === 'object')) {
      customEnv = sanitizeCustomEnv(raw.customEnv, rawWorldStr, sceneText || combined);
    }
    if (choreo.props && choreo.props.length && choreo.suggestedWorld && !rawWorldStr) {
      worldId = choreo.suggestedWorld;
    }
    if (!sceneOverride && worldId === prevWorldId && worldId !== 'custom_stage_3d' && worldId !== 'balcony_facade_3d') {
      sameWorldRun += 1;
      const isTableFollowup = /masa|tapu|evrak|döküm|çanta|table|deed|statement|briefcase|dinner|akşam yemeğ/i.test(spokenOnlyText);
      const allowSameRoom = (sameWorldRun <= 2 && (Boolean(raw.sameLocationContinuation) || worldId === 'dining_room_3d' || worldId === 'cottage_fireplace_3d' || worldId === 'cozy_living_room_3d'))
        || (sameWorldRun <= 3 && isTableFollowup && worldId === 'dining_room_3d');
      if (!allowSameRoom) {
        const alt = guessWorld3DFromText(ts.text || '', nicheId, idx + 2);
        worldId = alt !== prevWorldId
          ? alt
          : (cat.worlds.find((w) => w.id !== prevWorldId && w.id !== 'modern_studio_3d') || cat.worlds[0]).id;
        sameWorldRun = 0;
      }
    } else if (worldId !== prevWorldId) {
      sameWorldRun = 0;
    }
    prevWorldId = worldId;
    const wMeta = world3dCatalog.getWorldMeta(worldId);
    const anchors = (wMeta && wMeta.anchors) || {};

    // VFX: Sadece gerçekten para yağmuru tarif edildiğinde (veya overrideLocks aktifse) money_rain kullan!
    let vfx = VALID_VFX.has(raw.vfx) ? raw.vfx : guessVfxFromWorld(worldId, sceneText, allowMoney);
    if (!sceneOverride && vfx === 'money_rain' && !explicitMoneyRainCue(sceneText) && !explicitMoneyRainCue(topic)) {
      vfx = guessVfxFromWorld(worldId, sceneText, false);
    }

    // Aktörler (0-4 karakter: Gemini explicit actors: [] verdiyse sinematik 0-aktör sahnesi koru!)
    const chosenRawActors = hasExplicitEmptyActors
      ? []
      : (hasRawActors
        ? raw.actors.slice(0, 4)
        : (choreo.actors && choreo.actors.length
          ? choreo.actors.slice(0, 4)
          : [{ isHost: !noFixedHost, castId: noFixedHost ? `CHAR_${idx + 1}` : 'host', pose: idx === 0 ? 'explain' : 'neutral', expression: 'curious' }]));

    const actorCount = chosenRawActors.length;
    let dialogueAssigned = false;
    const rawActorsSanitized = chosenRawActors.map((a, aIdx) => {
      const requestedHost = a.isHost !== false && (!a.castId || a.castId === 'host' || a.castId === hostAccount);
      const isHost = noFixedHost ? false : requestedHost;
      const rawCid = String(a.castId || '').trim();
      const castId = isHost
        ? 'host'
        : ((rawCid && !(noFixedHost && (rawCid === 'host' || rawCid === hostAccount)))
          ? rawCid
          : (noFixedHost ? `CHAR_${aIdx + 1}` : `GUEST_${aIdx + 1}`));
      if (!isHost && !castMap[castId]) {
        castMap[castId] = normalizeCastTraits(a.character || {}, aIdx + idx + 1);
      }

      const spreadSlots = actorCount === 1
        ? [[-0.52, 0, 0.35]]
        : actorCount === 2
          ? [anchors.actorA || [-0.75, 0, 0.35], anchors.actorB || [0.75, 0, 0.35]]
          : actorCount === 3
            ? [[-1.05, 0, 0.45], [0.05, 0, -0.35], [1.05, 0, 0.35]]
            : [[-1.25, 0, 0.55], [-0.35, 0, 0.15], [0.65, 0, -0.25], [1.45, 0, 0.25]];
      const defPos = spreadSlots[aIdx] || [0, 0, 0.35];
      const actorOverride = Boolean(sceneOverride || a.overrideLocks === true);
      const isFallPose = String(a.pose || '') === 'fall_air';
      const pos = Array.isArray(a.position) && a.position.length >= 3 ? normalizeVec3(a.position, defPos) : defPos;
      if (!actorOverride && !isFallPose) pos[1] = 0; // fall_air havada düşebilir; diğerleri yerde!
      let moveTo = null;
      if (Array.isArray(a.moveTo) && a.moveTo.length >= 3) {
        moveTo = normalizeVec3(a.moveTo, pos);
        if (!actorOverride && !isFallPose) moveTo[1] = 0;
      }

      // Katı Konuşma Kapısı: Anlatım sırasında ağızlar KAPALI kalır (overrideLocks veya forceTalking ile Direktör açabilir)
      let isTalking = false;
      if (actorOverride && a.talking === true) {
        isTalking = true;
      } else if (Boolean(a.forceTalking) && !dialogueAssigned) {
        isTalking = true;
        dialogueAssigned = true;
      } else if (!dialogueAssigned && sceneHasDialogue && (a.talking === true || a.speaks === true)) {
        isTalking = true;
        dialogueAssigned = true;
      }

      const lookOffset = Array.isArray(a.lookOffset) && a.lookOffset.length >= 2
        ? [
            Math.max(-0.04, Math.min(0.04, Number(a.lookOffset[0]) || 0)),
            Math.max(-0.04, Math.min(0.04, Number(a.lookOffset[1]) || 0))
          ]
        : [0, 0];
      const reqSpecies = a.species && VALID_SPECIES.has(String(a.species).toLowerCase()) ? String(a.species).toLowerCase() : null;
      const reqAcc = sanitizeAccessories(a.accessories);

      const hasExplicitRot = a.rotationY != null && Number.isFinite(Number(a.rotationY));
      const rawRot = hasExplicitRot ? Number(a.rotationY) : null;
      const defRot = actorCount === 1 ? 0.22 : (pos[0] < -0.1 ? 0.74 : (pos[0] > 0.1 ? -0.74 : 0.04));
      return {
        isHost,
        castId,
        position: pos,
        moveTo,
        moveWindow: Array.isArray(a.moveWindow) && a.moveWindow.length >= 2 ? a.moveWindow : [0, 0.55],
        rotationY: hasExplicitRot ? rawRot : defRot,
        _rawRotProvided: (hasExplicitRot && Math.abs(rawRot) > 0.30) || (actorOverride && hasExplicitRot),
        toRotationY: a.toRotationY != null && Number.isFinite(Number(a.toRotationY)) ? Number(a.toRotationY) : null,
        headTurnY: a.headTurnY != null && Number.isFinite(Number(a.headTurnY)) ? Number(a.headTurnY) : null,
        pose: VALID_POSES.has(a.pose) ? a.pose : (aIdx === 0 ? 'explain' : 'neutral'),
        expression: VALID_EXPRESSIONS.has(a.expression) ? a.expression : 'curious',
        talking: isTalking,
        walk: Boolean(a.walk),
        heldItem: VALID_HELD_ITEMS.has(a.heldItem) ? a.heldItem : 'none',
        ageRole: (a.ageRole === 'elder' || a.ageRole === 'child') ? a.ageRole : null,
        phoneText: String(a.phoneText || '').slice(0, 28),
        lookOffset,
        ...(reqSpecies ? { species: reqSpecies } : {}),
        ...(reqAcc ? { accessories: reqAcc } : {}),
        ...(actorOverride ? { overrideLocks: true } : {})
      };
    });

    // Proplar (props[] + geriye uyumlu heroProp; Gemini verdiyse ezme!)
    const rawPropInputs = [];
    if (Array.isArray(raw.props) && raw.props.length) {
      raw.props.forEach((p) => rawPropInputs.push(p));
    } else if (raw.heroProp && typeof raw.heroProp === 'object') {
      rawPropInputs.push(raw.heroProp);
    }
    if (!hasRawProps && choreo.props && choreo.props.length) {
      choreo.props.forEach((cpProp) => {
        if (!rawPropInputs.some((rp) => rp && rp.id === cpProp.id)) {
          rawPropInputs.push(cpProp);
        }
      });
    }

    const hasTableInScene = rawPropInputs.some((rp) => rp && (
      rp.id === 'dining_table_set_3d'
      || (rp.id === 'custom' && /table|desk|counter|masa/i.test(String(rp.customKey || '')))
    ));
    const rawPropsSanitized = [];
    rawPropInputs.slice(0, 6).forEach((rp, rpIdx) => {
      const cleanP = sanitizePropEntry(rp, validPropIds, customBlueprints, hasTableInScene, rpIdx);
      if (cleanP) rawPropsSanitized.push(cleanP);
    });

    // Evrensel Anlatı-Nesne/Karakter/Eylem Bağlayıcısı (0-aktör sinematik sahnede aktör ekleme!)
    const bound = bindUniversalNarrationEntities({
      sceneText: spokenOnlyText,
      worldId,
      actors: rawActorsSanitized,
      props: rawPropsSanitized,
      castMap,
      hasTableInScene,
      hadRawProps: rawPropsSanitized.length > 0,
      validPropIds,
      customBlueprints
    });
    const boundActors = hasExplicitEmptyActors ? [] : bound.actors;
    const propsBeforeFilter = bound.props;

    // Müze kaidesi snapping: merkez kaideye yakın küçük/custom eserleri y=1.12 üstüne oturt!
    if (worldId === 'museum_gallery_3d') {
      for (const p of propsBeforeFilter) {
        if (!p || STAMP_FLOATING_PROP_IDS.has(p.id) || p.placement === 'ground' || GROUNDED_PROP_IDS.has(p.id)) continue;
        const px = Number(p.position && p.position[0]) || 0;
        const pz = Number(p.position && p.position[2]) || 0;
        if (Math.abs(px) < 0.65 && Math.abs(pz - (-0.4)) < 0.65) {
          p.position = [0, 1.12, -0.4];
          p.placement = 'tabletop';
        }
      }
    }

    // Fallback prop (hiç prop kalmadıysa ve iç mekân/dönem uyumluysa)
    const sceneIsHistorical = isHistoricalOrFolkTopic(`${topic || ''} ${spokenOnlyText || ''} ${sceneText || ''}`);
    if (!propsBeforeFilter.length) {
      const fallbackId = guessProp3DFromText(spokenOnlyText || combined, idx, { isHistorical: sceneIsHistorical, isComedy: noFixedHost });
      if (!(INDOOR_WORLD_IDS.has(worldId) && OUTDOOR_ONLY_PROP_IDS.has(fallbackId))) {
        const fallbackClean = sanitizePropEntry({
          id: fallbackId,
          position: GROUNDED_PROP_IDS.has(fallbackId)
            ? [0.4, 0, -0.85]
            : (worldId === 'museum_gallery_3d' ? [0, 1.12, -0.4] : [boundActors.length >= 2 ? 0 : (boundActors.length === 0 ? 0 : 0.55), 1.82, -0.25]),
          placement: worldId === 'museum_gallery_3d' && !GROUNDED_PROP_IDS.has(fallbackId) ? 'tabletop' : undefined,
          scale: 0.95
        }, validPropIds, customBlueprints, hasTableInScene, 0);
        if (fallbackClean) propsBeforeFilter.push(fallbackClean);
      }
    }

    // Evrensel Yerçekimi & Destek Yüzeyi + Çift Eşya Engelleme + Gerçek Oturma Fiziği + Prop/Yüz Ayırma
    // (sceneOverride === true ise Yönetmenin/Yazarın bilinçli sahne kurgusu ASLA ezilmez!)
    let collidedActors;
    let props;
    if (sceneOverride) {
      collidedActors = boundActors;
      props = propsBeforeFilter;
    } else {
      const grav = enforceGravityAndSurfaces3D(boundActors, propsBeforeFilter, worldId, customBlueprints);
      collidedActors = resolveSceneCollisions3D(grav.actors, grav.props, worldId, customBlueprints);
      const rawCamMoveHint = (raw.camera && raw.camera.move) || choreo.suggestedCam || '';
      props = resolvePropPlacements3D(collidedActors, grav.props, worldId, customBlueprints, rawCamMoveHint);
    }

    // Otomatik hikâye yönelimi (3/4 profil / prop odaklı dönüş / oturan aktör koltuk açısı) + baş açısı (headTurnY)
    const focusProp = props.find((pr) => !STAMP_FLOATING_PROP_IDS.has(pr.id) && pr.id !== 'dining_table_set_3d') || props[0] || null;
    const actors = collidedActors.map((act, aIdx) => {
      const hadStrongCustomRot = Boolean(act._rawRotProvided);
      const seatRot = act._seatRotY;
      const { _rawRotProvided, _seatRotY, ...cleanAct } = act;
      if (!sceneOverride && cleanAct.overrideLocks !== true) {
        if ((cleanAct.pose === 'sit' || cleanAct.pose === 'laugh_sit' || cleanAct.pose === 'lean_forward_sit') && seatRot != null && Number.isFinite(Number(seatRot))) {
          cleanAct.rotationY = Number(Number(seatRot).toFixed(2));
        } else if (!hadStrongCustomRot) {
          cleanAct.rotationY = computeStoryRotationY(act, collidedActors, props);
        }
      }
      if (cleanAct.headTurnY != null && Number.isFinite(cleanAct.headTurnY)) return cleanAct;
      const targetPt = (focusProp && Array.isArray(focusProp.position))
        ? focusProp.position
        : (collidedActors.length >= 2 ? collidedActors[(aIdx + 1) % collidedActors.length].position : null);
      let turn = 0;
      if (targetPt) {
        const dx = (Number(targetPt[0]) || 0) - cleanAct.position[0];
        const rawAngle = Math.max(-0.32, Math.min(0.32, dx * 0.22 - cleanAct.rotationY * 0.35));
        turn = Number(rawAngle.toFixed(2));
      }
      return { ...cleanAct, headTurnY: turn };
    });

    const heroProp = props[0] || null;

    // Kamera & Portal Dalışları + Tam Serbest Özel Kamera Koordinatları
    const rawCam = (raw.camera && typeof raw.camera === 'object') ? raw.camera : {};
    const camOverride = Boolean(sceneOverride || rawCam.overrideLocks === true);
    const move = validMoves.has(rawCam.move)
      ? rawCam.move
      : (choreo.suggestedCam || (actorCount >= 2 && idx % 3 === 1 ? 'over_the_shoulder' : cat.cameraMoves[idx % cat.cameraMoves.length].id));
    let exitPortal = (idx < timedScenes.length - 1 && validPortals.has(rawCam.exitPortal))
      ? rawCam.exitPortal
      : 'cut_punch';

    const enterPortal = (prevExitPortal === 'dive_into_head' || prevExitPortal === 'dive_into_screen' || prevExitPortal === 'dive_into_window')
      ? 'emerge_forward'
      : 'none';
    prevExitPortal = exitPortal;

    const board = (raw.board && typeof raw.board === 'object' && raw.board.title)
      ? {
          badge: String(raw.board.badge || 'KEY').slice(0, 16),
          title: String(raw.board.title).slice(0, 32),
          subtitle: String(raw.board.subtitle || '').slice(0, 40),
          accentColor: raw.board.accentColor || '#FACC15'
        }
      : null;

    const fallbackPortalTarget = (heroProp && Array.isArray(heroProp.position))
      ? [heroProp.position[0], Math.max(1.15, heroProp.position[1] || 1.35), heroProp.position[2]]
      : [0, 1.4, -0.4];

    const parseRawVec3 = (v) => (Array.isArray(v) && v.length >= 3 && v.every((n) => Number.isFinite(Number(n))))
      ? [Number(Number(v[0]).toFixed(2)), Number(Number(v[1]).toFixed(2)), Number(Number(v[2]).toFixed(2))]
      : null;
    const customStartPos = parseRawVec3(rawCam.customStartPos);
    const customEndPos = parseRawVec3(rawCam.customEndPos);
    const customLookAt = parseRawVec3(rawCam.customLookAt);
    const customEndLookAt = parseRawVec3(rawCam.customEndLookAt);
    const VALID_CAPTION_THEMES = new Set(['mint', 'gold', 'cyan']);
    const sceneCaptionTheme = VALID_CAPTION_THEMES.has(String(raw.captionTheme || '').toLowerCase())
      ? String(raw.captionTheme).toLowerCase()
      : null;

    // Dinamik Zengin Arka Plan (SetDressing3D modülleri + skyMood + bgCustomKeys + benzersiz bgSeed)
    const autoDress = pickAutoSetDressing({ worldId, customEnv, sceneText: spokenOnlyText || sceneText, topic, sceneIndex: idx });
    const compatAllowed = WORLD_COMPATIBLE_SET_DRESSING[worldId] || null;
    const rawSetList = Array.isArray(raw.setDressing)
      ? raw.setDressing
      : (Array.isArray(raw.backgroundModules) ? raw.backgroundModules : null);
    const cleanSetList = rawSetList
      ? rawSetList
        .map((m) => String(m || '').trim())
        .filter((m, mi, arr) => SET_DRESSING_MODULES.has(m) && (sceneOverride || ((!compatAllowed || compatAllowed.has(m)) && !(sceneIsHistorical && PERIOD_BLOCKED_SET_DRESSING.has(m)))) && arr.indexOf(m) === mi)
      : [];
    const allowEmptySet = sceneOverride && Array.isArray(raw.setDressing) && raw.setDressing.length === 0;
    const setDressing = allowEmptySet
      ? []
      : (cleanSetList.length >= 2
          ? cleanSetList.slice(0, 5)
          : cleanSetList.concat(autoDress.modules.filter((m) => !cleanSetList.includes(m))).slice(0, 4));
    const reqSky = String(raw.skyMood || '').trim().toLowerCase();
    // Sabah/öğle gibi açık zaman ifadeleri varken AI yanlışlıkla "starry_night" göndermişse dawn/bright_day öncelikli!
    const textDemandsMorning = /sabah|07:00|7:00|yedide|morning|sunrise|dawn|uyan/.test(String(spokenOnlyText || sceneText || '').toLowerCase());
    const skyMood = (!sceneOverride && textDemandsMorning && (reqSky === 'starry_night' || reqSky === 'neon_night' || reqSky === 'twilight'))
      ? 'dawn'
      : (VALID_SKY_MOODS.has(reqSky) ? reqSky : autoDress.skyMood);
    const bgCustomKeys = Array.isArray(raw.bgCustomKeys)
      ? raw.bgCustomKeys.map((k) => world3dCatalog.sanitizeBlueprintId(k)).filter((k) => k && customBlueprints[k]).slice(0, 3)
      : [];
    const cleanBanner = sanitizeTopBanner(raw.topBanner, spokenOnlyText);

    // Gömülü mobilya tekrarlarını temizle (yatak odasında çift yatak, ofiste yemek masası vb.)
    const furnBlockRx = !sceneOverride ? WORLD_BUILTIN_FURNITURE_BLOCK[worldId] : null;
    const dedupedProps = furnBlockRx
      ? props.filter((pr) => {
          if (!pr || pr.overrideLocks === true) return true;
          const key = `${pr.id || ''} ${pr.customKey || ''}`.trim();
          return !furnBlockRx.test(key);
        })
      : props;

    // Dış mekânda spor araba kadrajın sağından yarım kesilmesin — tam görünür 3/4 açıya oturt
    if (!sceneOverride && (worldId === 'city_street_park_3d' || worldId === 'apartment_curb_3d')) {
      dedupedProps.forEach((pr) => {
        if (pr && pr.id === 'luxury_sports_car_3d' && pr.placement === 'ground' && pr.overrideLocks !== true) {
          if ((Number(pr.position[0]) || 0) > 0.85) pr.position[0] = 0.58;
          pr.position[2] = Math.min(-1.55, Number(pr.position[2]) || -1.68);
          pr.rotationY = pr.rotationY && Math.abs(pr.rotationY) > 0.05 ? pr.rotationY : -0.45;
          pr.scale = Math.min(0.9, Number(pr.scale) || 0.85);
        }
      });
    }

    const builtSceneObj = {
      index: idx,
      startFrame: Number(ts.startFrame) || 0,
      durationFrames: Math.max(24, Number(ts.durationFrames) || 90),
      worldId,
      ...(customEnv ? { customEnv } : {}),
      vfx,
      setDressing,
      skyMood: skyMood || null,
      bgCustomKeys,
      bgSeed: autoDress.bgSeed,
      topBanner: cleanBanner || (idx === timedScenes.length - 1 ? (lang === 'tr' ? 'SEN NE YAPARDIN?' : 'SHARE YOUR THOUGHTS') : ''),
      forceBanner: Boolean(raw.forceBanner),
      ...(sceneCaptionTheme ? { captionTheme: sceneCaptionTheme } : {}),
      ...(sceneOverride ? { overrideLocks: true } : {}),
      portalTarget: (anchors.portalTarget && Array.isArray(anchors.portalTarget))
        ? anchors.portalTarget
        : (actors.length ? [actors[0].position[0], 1.72, actors[0].position[2]] : fallbackPortalTarget),
      camera: {
        move,
        enterPortal,
        exitPortal,
        shakeAtSec: Number.isFinite(Number(rawCam.shakeAtSec)) ? Number(rawCam.shakeAtSec) : (vfx === 'lightning_storm' ? 0.5 : null),
        shakeIntensity: Number.isFinite(Number(rawCam.shakeIntensity)) ? Number(rawCam.shakeIntensity) : 1.0,
        ...(Array.isArray(rawCam.beats) && rawCam.beats.length ? { beats: rawCam.beats } : {}),
        ...(rawCam.fov != null && Number.isFinite(Number(rawCam.fov)) ? { fov: Number(rawCam.fov) } : {}),
        ...(rawCam.zoomMultiplier != null && Number.isFinite(Number(rawCam.zoomMultiplier)) ? { zoomMultiplier: Number(rawCam.zoomMultiplier) } : {}),
        ...(rawCam.offsetX != null && Number.isFinite(Number(rawCam.offsetX)) ? { offsetX: Number(rawCam.offsetX) } : {}),
        ...(rawCam.offsetY != null && Number.isFinite(Number(rawCam.offsetY)) ? { offsetY: Number(rawCam.offsetY) } : {}),
        ...(rawCam.lookOffsetY != null && Number.isFinite(Number(rawCam.lookOffsetY)) ? { lookOffsetY: Number(rawCam.lookOffsetY) } : {}),
        ...(customStartPos ? { customStartPos } : {}),
        ...(customEndPos ? { customEndPos } : {}),
        ...(customLookAt ? { customLookAt } : {}),
        ...(customEndLookAt ? { customEndLookAt } : {}),
        ...(camOverride ? { overrideLocks: true } : {})
      },
      board,
      actors,
      props: dedupedProps,
      heroProp: dedupedProps[0] || null,
      sfxEvents: Array.isArray(raw.sfxEvents) ? raw.sfxEvents : [],
      words: Array.isArray(ts.words) ? ts.words : [],
      ...(raw.phoneOverlay && typeof raw.phoneOverlay === 'object' ? { phoneOverlay: raw.phoneOverlay } : {})
    };
    // Evrensel çoklu cümle/vuruş sentezi: kelime zaman damgalarından canlı kamera, el/kol ve eşya aksiyonu üret!
    if (!sceneOverride) {
      synthesizeSceneBeats3D(builtSceneObj, ts, { topic, lang, skyMood: builtSceneObj.skyMood });
    }
    return builtSceneObj;
  });

  // Sinema Müziği Ruh Hali, UI Modu & Altyazı Teması
  const rawMood = String(rawPlan.musicMood || '').trim();
  const musicMood = (cinemaScoreEngine && cinemaScoreEngine.MUSIC_MOODS && cinemaScoreEngine.MUSIC_MOODS[rawMood])
    ? rawMood
    : cinemaScoreEngine.pickMusicMoodForNicheAndTopic(nicheId, topic);
  const cinematicUi = String(rawPlan.cinematicUi || 'clean').toLowerCase() === 'classic' ? 'classic' : 'clean';
  const defaultThemeByMood = {
    cosmic_wonder: 'mint',
    warm_therapy: 'mint',
    tension_psychology: 'cyan',
    mystery_history: 'gold',
    epic_reveal: 'gold',
    comedy_playful: 'gold'
  };
  const VALID_CAPTION_THEMES_TOP = new Set(['mint', 'gold', 'cyan']);
  const captionTheme = VALID_CAPTION_THEMES_TOP.has(String(rawPlan.captionTheme || '').toLowerCase())
    ? String(rawPlan.captionTheme).toLowerCase()
    : (defaultThemeByMood[musicMood] || 'gold');

  // Sahne bazlı zengin stereo sinema SFX izleri
  const sfxCues = [];
  scenes.forEach((sc, idx) => {
    const startSec = Number((sc.startFrame / 30).toFixed(3));
    if (idx > 0) {
      const prevDive = scenes[idx - 1].camera && scenes[idx - 1].camera.exitPortal;
      const isWarp = /dive_/.test(String(prevDive)) || (sc.camera && sc.camera.move === 'lens_warp_portal');
      sfxCues.push({
        name: isWarp ? 'warp_dive' : 'whoosh',
        atSec: startSec,
        volume: isWarp ? 0.34 : 0.24
      });
    }
    if (sc.props && sc.props.some((pr) => pr && pr.renderStyle === 'hologram')) {
      sfxCues.push({ name: 'hologram_bloom', atSec: Number((startSec + 0.12).toFixed(3)), volume: 0.26 });
    }
    if (sc.worldId === 'deep_space_signal_3d' || (sc.actors && sc.actors.some((a) => a.pose === 'send_beacon'))) {
      sfxCues.push({ name: 'radio_ping', atSec: Number((startSec + 0.45).toFixed(3)), volume: 0.28 });
    } else if (sc.worldId === 'alien_balcony_3d' || sc.worldId === 'alien_plaza_3d' || sc.worldId === 'crystal_observatory_3d') {
      sfxCues.push({ name: 'crystal_chime', atSec: Number((startSec + 0.25).toFixed(3)), volume: 0.22 });
    }
    if (sc.actors && sc.actors.some((a) => a.pose === 'low_grav_hop')) {
      sfxCues.push({ name: 'low_grav_whoosh', atSec: Number((startSec + 0.3).toFixed(3)), volume: 0.24 });
    }
    if (sc.vfx === 'lightning_storm') sfxCues.push({ name: 'thunder', atSec: Number((startSec + 0.45).toFixed(3)), volume: 0.32 });
    if (sc.heroProp && sc.heroProp.id === 'lightbulb_glow') sfxCues.push({ name: 'ding', atSec: Number((startSec + 0.2).toFixed(3)), volume: 0.22 });
    if (sc.heroProp && sc.heroProp.id === 'defense_brick_wall') sfxCues.push({ name: 'boom', atSec: Number((startSec + 0.3).toFixed(3)), volume: 0.25 });
    if (idx === scenes.length - 1) sfxCues.push({ name: 'warm_swell', atSec: Number((startSec + 0.1).toFixed(3)), volume: 0.28 });
    if (Array.isArray(sc.sfxEvents)) {
      for (const se of sc.sfxEvents) {
        if (!se || !se.name) continue;
        sfxCues.push({
          name: String(se.name),
          atSec: Number((startSec + Math.max(0, Number(se.offsetSec || se.atSec) || 0)).toFixed(3)),
          volume: Number(se.volume) || 0.26,
          pan: Number(se.pan) || 0
        });
      }
    }
  });
  if (Array.isArray(rawPlan.sfxEvents)) {
    for (const ge of rawPlan.sfxEvents) {
      if (!ge || !ge.name) continue;
      sfxCues.push({
        name: String(ge.name),
        atSec: Math.max(0, Number(ge.atSec) || 0),
        volume: Number(ge.volume) || 0.26,
        pan: Number(ge.pan) || 0
      });
    }
  }

  return {
    hostAccount,
    castMap,
    customBlueprints,
    musicMood,
    cinematicUi,
    captionTheme,
    scenes,
    sfxCues
  };
}

function buildEngineCapabilityManual({ catalogSummary = null } = {}) {
  const cat = catalogSummary || world3dCatalog.buildCatalogSummaryForPrompt();
  const moods = Object.keys(cinemaScoreEngine.MUSIC_MOODS || {}).join(' | ');
  const sfxList = (cinemaScoreEngine.CINEMA_SFX_EVENTS || []).join(' | ');
  return [
    `=== FULL 3D CINEMA ENGINE CAPABILITY MANUAL (READ & USE EVERYTHING FREELY!) ===`,
    `1. WORLDS (${cat.worlds.length}): ${cat.worlds.map((w) => w.id).join(', ')}`,
    `   - New Cinema & Comedy Worlds: balcony_facade_3d (multi-story apartment facade + wrought-iron balcony railing + open French doors + sky drop below!), custom_stage_3d (INFINITE PARAMETRIC STAGE for ANY room/place via "customEnv": { "architecture": "balcony_facade|street_plaza|archway_cafe|clinic_room|court_bench|shop_counter|courtyard_wall|train_car|ship_deck|desert_island|snow_peak|stage_room", "floorMaterial": "wood|tile|grass|stone|sand|asphalt|carpet|water|snow", "floorColor": "#HEX", "wallColor": "#HEX", "trimColor": "#HEX", "accentColor": "#HEX" }), alien_balcony_3d, alien_plaza_3d, hologram_classroom_3d, crystal_observatory_3d, deep_space_signal_3d.`,
    `   - UNLIMITED LOCATIONS: If a joke or story happens in ANY venue not in the built-in list (barbershop, courtroom, train compartment, bakery, desert island, ski slope, ship deck, courtyard), set "worldId": "custom_stage_3d" + "customEnv" + matching "setDressing" + optional "bgCustomKeys"!`,
    `2. PROPS (${cat.props.length} built-in + unlimited 28-part customBlueprints): ${cat.props.join(', ')}`,
    `   - UNIVERSAL HOLOGRAM MODE: Add "renderStyle": "hologram" to ANY built-in or custom prop to wrap it in a translucent glowing projector beam cone + orbiting cyan/gold rings!`,
    `   - UPGRADED LAYERED EARTH: earth_globe_3d now renders detailed continents + rotating cloud layer + atmospheric rim halo!`,
    `   - Custom 3D Sculptor ("customBlueprints"): shapes [roundedBox|box|sphere|cylinder|capsule|cone|torus], anims [none|spin|bob|pulse|swing|flicker|steam_rise|open_lid|wheel_spin|trot], lightColor/lightIntensity, placement [ground|tabletop|floating].`,
    `3. NEXT-GEN 2-SEGMENT ARTICULATED CHARACTER RIG (arms + thighs + knees + shins + boots for ALL poses!):`,
    `   - species: "human" (default) | "alien" (bioluminescent skin, ear fins, glowing antennae) | "robot" (metallic chassis + visor eyes + antenna)`,
    `   - build: "slim" | "average" | "stout" (vary torso width so characters look unmistakably distinct!)`,
    `   - facialHair: "none" | "mustache" | "curled_mustache" | "full_beard" | "goatee" | "stubble"`,
    `   - hairStyle: short | spiky | buzz | curly | long | bob | ponytail | bun | bald | twin_buns | side_part`,
    `   - accessories: ["antennae", "earFins", "freckles", "monocle", "satchel", "haloCollar", "beaconGlow"]`,
    `   - outfits: suit | jacket | cardigan | apron | tee | tshirt | hoodie | jersey | tunic_armor | robe_cape | scholar_robe | explorer_vest | lab_coat | dress | chef | uniform | vest`,
    `   - headwear: none | cap | beanie | headscarf | iron_helmet | horned_helmet | crown | explorer_hat | beret | chef_hat | turban | police_cap | fez | bow`,
    `   - glasses: none | round | square | sunglasses | ageRole: adult | elder | child`,
    `   - eye tracking: "lookOffset": [lx, ly] (-0.03..0.03) with dual specular catchlights`,
    `   - ALL ${VALID_POSES.size} POSES (incl. slapstick fall_air/catch_arms/sip_tea/shrug_confused/facepalm/point_laugh): ${Array.from(VALID_POSES).join(', ')}`,
    `   - HELD ITEMS (${VALID_HELD_ITEMS.size}, incl. Turkish tulip tea_glass!): ${Array.from(VALID_HELD_ITEMS).join(', ')}`,
    `4. DYNAMIC RICH BACKGROUND COMPOSITOR (SetDressing3D — NEVER LEAVE ANY BACKGROUND EMPTY!):`,
    `   - Combine 2 to 5 per-scene "setDressing" modules (${Array.from(SET_DRESSING_MODULES).join(' | ')}) to pack mid & far backgrounds with depth, crowds, architecture, trophies, lighting, and life! (Only use modules compatible with the room/world — e.g. NEVER put hospital_medical_bay inside office_boardroom_3d or luxury_showroom_vitrine for storefront/car scenes!)`,
    `   - Optional "skyMood": ${Array.from(VALID_SKY_MOODS).join(' | ')} (CRITICAL: indoor windows automatically match skyMood! Use "dawn"/"bright_day" for morning scenes — NEVER leave a moon/stars outside at 7:00 AM!)`,
    `   - Optional "bgCustomKeys": ["<customBlueprintKey>"] to spawn bespoke AI-sculpted background scenery (z = -3.5) behind actors!`,
    `5. TRUE FILM CAMERA DIRECTOR (${cat.cameraMoves.length} moves + MULTI-BEAT camera.beats + 5 portals + UNRESTRICTED CUSTOM COORDINATES):`,
    `   - Moves: ${cat.cameraMoves.join(' | ')}`,
    `   - MULTI-BEAT INTRA-SCENE CHOREOGRAPHY (VERY IMPORTANT!): Keep every scene alive! Provide "camera": { "beats": [{ "startPct": 0.0, "target": "stage|actor:<castId>|prop:<id>", "shot": "wide|medium|closeup|prop_closeup|low_hero", "shake": false }] } AND per-actor "actionBeats": [{ "startPct": 0.35, "pose": "drop_item|adjust_glasses|show_phone|tap_phone|answer_phone|admire_window|gasp_cover_mouth|...", "expression": "shocked|happy|curious|worried", "heldItem": "cup|phone|none", "phoneText": "...", "phoneTheme": "bank_deposit|security_alert|incoming_call|message|app_refresh|generic" }] so every clause inside a scene triggers visible movement & camera framing shifts!`,
    `   - TRIGGERABLE PROP PHYSICS: "animAction": "none|open_lid|slide_out|door_open|trot_in|drop_fall|phone_ring|refresh_pulse|drive_pass", with "triggerAtPct": 0.0-0.95 and optional "appearAtPct": 0.0-0.90.`,
    `   - Portals: ${cat.portalTransitions.join(' | ')}`,
    `   - Bespoke Camera: "camera": { "move": "...", "customStartPos": [x,y,z], "customEndPos": [x,y,z], "customLookAt": [x,y,z], "customEndLookAt": [x,y,z], "fov": 24-90, "zoomMultiplier": 0.35-2.5, "offsetX": x, "offsetY": y, "lookOffsetY": y, "shakeAtSec": s, "shakeIntensity": 0.3-2.0, "overrideLocks": true }`,
    `6. PROCEDURAL STEREO CINEMA SCORE + SIDECHAIN DUCKING + 13 STEREO SFX:`,
    `   - Top-level "musicMood": ${moods} (automatically sidechain-ducked -7.5 dB during voice + climax swell!)`,
    `   - Top-level "cinematicUi": "clean" (default filmic look, hides distracting yellow topBanner) | "classic" (shows banners)`,
    `   - Top-level/scene "captionTheme": "mint" | "gold" | "cyan"`,
    `   - Scene/global "sfxEvents": [{ "name": "${sfxList}", "offsetSec": 0.2, "volume": 0.28, "pan": 0 }]`,
    `7. UNRESTRICTED CREATIVE OVERRIDE AUTHORITY ("overrideLocks": true):`,
    `   - You (Writer #1 & Director #2, Gemini OR Local Open-Source AI) have FULL AUTHORITY to break ANY standard guardrail whenever your artistic vision requires it!`,
    `   - Set "overrideLocks": true on a SCENE, CAMERA, ACTOR, or PROP to bypass: indoor-prop bans, gravity/tabletop snapping, actor y=0 lock (e.g. flying/floating), collision/seat clamps, prop scale caps (up to 3.0x), frustum/world camera bounds (extreme close-ups, behind-actor angles), talking-during-narration lock, consecutive-same-world limit, or clean-UI banner hiding ("forceBanner": true).`,
    `   - Keep unflagged scenes clean/grounded; use "overrideLocks": true deliberately when it elevates storytelling to 10/10 cinema quality!`
  ].join('\n');
}

async function planWorld3DFilm({
  topic,
  fact = '',
  timedScenes = [],
  nicheId = 'chaos',
  hostAccount = 'EPOCH',
  lang = 'en',
  cameraPrompt = '',
  apiKey = '',
  apiKeys = null
}) {
  const isTr = String(lang || 'en').trim().toLowerCase() === 'tr';
  const noFixedHost = /^(jokes|fikra|fıkra|comedy)$/i.test(String(nicheId || '').trim());
  const catalogSummary = world3dCatalog.buildCatalogSummaryForPrompt();
  const promptLines = [
    `You are the SOLE SUPREME EXECUTIVE 3D FILM DIRECTOR (Gemini Executive Director) for a 1080x1920 narrative short film.`,
    `You personally plan every single frame, environment, character, prop, custom blueprint, lighting mood, camera move, and beat from Frame 0 — and you will personally inspect and fix every scene until you grade it >= 9/10!`,
    isTr
      ? `LANGUAGE LOCK (CRITICAL!): The video language is TURKISH. Every topBanner, board.title, board.badge, prop label, and subtitle MUST be written in natural TURKISH (e.g. "SEN NE YAPARDIN?", never English like "SHARE YOUR THOUGHTS").`
      : `LANGUAGE LOCK: Write all topBanner, board, and prop labels in concise English.`,
    `ERA & PERIOD LOCK (CRITICAL!): Strictly match the historical/cultural era of the story! For medieval/folk/ancient tales (e.g. Nasreddin Hoca, Vikings, Ottoman, Roman, village fables): NEVER spawn modern smartphones, notifications, phoneOverlay, skyscrapers (city_skyline_lit), stage spotlights (dramatic_stage_spotlights), modern cars, or hoodies! For lakeside folk scenes use "worldId": "custom_stage_3d" with "customEnv": { "architecture": "lake_shore_3d", "floorMaterial": "grass" }! For white turbans explicitly set "headwear": "turban", "headwearColor": "#F8FAFC".`,
    `DO NOT build a boring 1-character TED-talk staring at the camera! Instead, DIRECT A LIVING MOVIE where the off-screen narrator speaks while events unfold naturally on screen:`,
    `- CINEMATIC 0-ACTOR SHOTS (VERY IMPORTANT!): Not every scene needs a character! For 1 to 2 scenes per video (especially museum artifacts, wide historical landscapes, ship voyages, close-ups of objects, discoveries), set "actors": [] so the camera showcases the rich 3D world and hero artifact cleanly!`,
    `- NATURAL 3/4 PROFILE & STORY FACING: Characters do NOT have to stare straight at the camera! Rotate characters toward each other during dialogue ("rotationY": 0.72..0.82 for left actor, -0.72..-0.82 for right actor) or toward the anvil/artifact/table/excavation they are interacting with.`,
    noFixedHost
      ? `- FRESH ENSEMBLE CAST PER JOKE (ZERO FIXED MASCOT! CRITICAL!): DO NOT use "isHost": true or any fixed channel mascot! ALWAYS set "isHost": false on EVERY actor and invent a 100% unique, hilarious castMap for THIS exact joke (e.g. "WOMAN", "ITALIAN_MAN", "GERMAN_MAN", "TURKISH_MAN", "HODJA", "WAITER", "BARBER", "JUDGE", "DOCTOR") with distinct build ("slim|average|stout"), facialHair ("none|mustache|curled_mustache|full_beard|goatee|stubble"), hairStyle ("short|spiky|buzz|curly|long|bob|ponytail|bun|bald|twin_buns|side_part"), outfits ("dress|vest|chef|uniform|tshirt|suit|jacket|cardigan|apron|scholar_robe"), headwear ("beret|chef_hat|turban|police_cap|fez|bow|headscarf|cap|beanie"), comedy poses ("fall_air" with y > 0 mid-air!, "catch_arms", "sip_tea", "shrug_confused", "facepalm", "point_laugh"), and held items ("tea_glass" Turkish tulip tea!, "mug", "broom", "gavel", "stethoscope", "tray", "newspaper").`
      : `- PROTAGONIST CONTINUITY (CRITICAL!): Reuse ONE consistent protagonist ("isHost": true, "castId": "host") across the video! DO NOT invent a new random stranger name (e.g., TIRED_WOMAN, YOUNG_MAN, OFFICE_WOMAN, RELAXED_MAN, THINKING_PERSON) for every scene! Only create additional castMap entries when the narration explicitly names a distinct second role (e.g. "DAD", "MOM", "BOSS", "DOCTOR", "SCIENTIST").`,
    `- UNIVERSAL SEATING & SUPPORT-SURFACE RULES (CRITICAL!):`,
    `  * NEVER set "pose": "sit" unless the world actually has real seating (sofa in cozy_living_room_3d, bed in bedroom_night_3d/hospital_room_3d, bar stools in cafe_interior_3d, swivel chair in office_boardroom_3d, cabin seats in airplane_cabin_3d, park bench in city_street_park_3d, or dining_table_set_3d chairs). Otherwise use "explain" or "thinking"!`,
    `  * Every physical "tabletop" prop MUST sit on a real table/desk/bench/counter/pedestal surface (NEVER hover in mid-air without a surface!). If an actor already holds "heldItem": "cup"/"briefcase"/"paper", DO NOT spawn a duplicate floating copy of the same object!`,
    `- STRICT CUSTOM BLUEPRINT SCHEMA (CRITICAL!): Every part inside "customBlueprints.<id>.parts" MUST use { "shape": "roundedBox|box|sphere|cylinder|capsule|cone|torus", "pos": [x,y,z], "size": [w,h,d], "rot": [rx,ry,rz], "color": "#HEX", "opacity": 0.12-1.0 } (NEVER use "type"/"radius"/"height" alone without "shape"/"size"!).`,
    `- PERIOD-ACCURATE CAST & HEADWEAR: Extract EVERY character mentioned in the narration into castMap (e.g. "VIKING_WARRIOR", "BLACKSMITH", "ARCHAEOLOGIST", "OPERA_SINGER", "DAD", "MOM", "ELDER_AUNT") with fitting outfits ("suit", "jacket", "cardigan", "apron", "tee", "hoodie", "tunic_armor", "robe_cape", "explorer_vest", "lab_coat"), eyewear ("none", "round", "square", "sunglasses"), wearable headwear ("none", "cap", "beanie", "headscarf", "iron_helmet", "horned_helmet", "crown", "explorer_hat"), and ageRole ("adult", "elder", "child"). NEVER put Vikings or opera singers in modern hoodies!`,
    `- RICH ACTION POSES & HELD TOOLS: Place 0 to 4 actors per scene with physical poses ("hammer_forge", "inspect_artifact", "kneel_dig", "hold_object", "argue_gesture", "cheer", "place_on_table", "hand_over", "pick_up", "stir_pot", "sit", "guard_stance", "open_door", "point_target", "shock", "wave", "explain") and held items ("briefcase", "paper", "ladle", "lantern", "cup", "bag", "hammer", "trowel", "sword", "shield") and walk paths ("moveTo": [x, 0, z]).`,
    `- STAMPS / VERDICT BADGES RULE: NEVER place "red_cross_stamp_3d" or "green_check_stamp_3d" on the ground! Always set placement="floating", y >= 1.85, and scale <= 0.52 so stamps float cleanly above the action without burying in floors or pedestals.`,
    `- MUSEUM PEDESTAL RULE: In museum_gallery_3d the central glass-case pedestal top is at [0, 1.12, -0.4] — place featured artifacts right on [0, 1.12, -0.4] with placement="tabletop".`,
    `- SILENT PANTOMIME & HAND-PROP SYNC RULES (CRITICAL!):`,
    `  * Set "talking": false for ALL characters during off-screen narration! ONLY set "talking": true when that exact character is speaking direct quoted dialogue.`,
    `  * Express actions with TWO-HAND BODY LANGUAGE synced to the prop: for "place_on_table", set actor "heldItem": "none" (NO duplicate briefcase in hand!) and animate the tabletop prop with "moveWindow": [0.04, 0.48] from near the actor's hands onto the table surface y=0.89.`,
    `  * For "hand_over", animate the tabletop prop sliding toward the other character with "moveWindow": [0.06, 0.52].`,
    `- ZERO-COLLISION & UNOBSTRUCTED FRAMING RULES (CRITICAL!):`,
    `  * NEVER spawn an actor inside tables, chairs, desks, sofas, beds, counters, stoves, fireplaces, cars, horses, or doorways! Keep >= 0.85m distance between actors.`,
    `  * For dining_table_set_3d at [0, 0, -0.25], place actors behind or cleanly flanking (e.g. [-0.58, 0, -1.16] and [0.62, 0, -1.14]).`,
    `  * NEVER line up actors in a wall hiding a vehicle! Put cars/horses clearly visible unobstructed (e.g. [0.48, 0, -0.78]) and flank actors beside the open door.`,
    `  * NEVER walk an actor through a doorway or furniture ("moveTo" stops cleanly in front of the door mat).`,
    `  * Include EVERY literal vehicle, room, character, and object mentioned in EVERY sentence (never skip a mentioned car, horse, boss, doctor, or prop!).`,
    `- STRICT 3D PHYSICS PLACEMENT RULE (CRITICAL!):`,
    `  * Heavy ground objects/vehicles/furniture/animals (${Array.from(GROUNDED_PROP_IDS).join(', ')}) MUST have placement="ground" and y=0 (NEVER float a car, horse, table, stove, or fireplace in mid-air!).`,
    `  * Handheld/tabletop objects (${Array.from(TABLETOP_PROP_IDS).join(', ')}) MUST have placement="tabletop" and y=0.90 when placed on a table, and animate naturally with moveTo & animAction ("open_lid", "slide_out", "door_open", "trot_in").`,
    `  * NEVER use vfx="money_rain" unless bills are literally raining through the air! Use sunbeams/floating_dust/none for normal dialogue scenes.`,
    `- HOW TO BUILD STORY-GRADE CUSTOM 3D PROPS (OUR 10-PROP RECIPE — USE WHENEVER AN OBJECT IS NOT IN THE 70 BUILT-IN PROPS!):`,
    `  * Any missing object (campfire, wooden treasure chest, bicycle, piano, stone well, cat, wooden boat, market cart, etc.) can be built in "customBlueprints" using 8-18 clean sculpted parts (roundedBox/box/sphere/cylinder/capsule/cone/torus) built UPWARD from y=0 so its base rests on the floor or table!`,
    `  * For grounded/tabletop custom props set "placement": "ground" (or "tabletop"), "floatBob": false, "spinSpeed": 0, optional "lightColor": "#FB923C", "lightIntensity": 1.8, and use part anims: "none" | "flicker" (fire flames) | "steam_rise" (rising soup/tea steam) | "open_lid" (chest/box lid) | "wheel_spin" (bike/cart wheels) | "trot" (animal legs) | "swing" | "spin" | "bob" | "pulse".`,
    `  * Example Grounded Prop ("village_campfire"): { "id": "village_campfire", "name": "Village Campfire", "placement": "ground", "floatBob": false, "spinSpeed": 0, "lightColor": "#FB923C", "lightIntensity": 2.0, "parts": [{ "shape": "cylinder", "pos": [0,0.08,0], "size": [0.14,0.6,0.14], "rot": [0,0.3,1.57], "color": "#573B26" }, { "shape": "cone", "pos": [0,0.38,0], "size": [0.34,0.6,0.34], "color": "#F97316", "emissive": "#EA580C", "emissiveIntensity": 1.8, "anim": "flicker" }] }`,
    `  * Example Tabletop Prop ("wooden_chest"): { "id": "wooden_chest", "name": "Oak Chest", "placement": "tabletop", "floatBob": false, "spinSpeed": 0, "parts": [{ "shape": "box", "pos": [0,0.16,0], "size": [0.64,0.28,0.42], "color": "#78350F" }, { "shape": "box", "pos": [0,0.32,-0.18], "size": [0.64,0.12,0.42], "color": "#92400E", "anim": "open_lid" }] }`,
    `  * Reference custom objects in scenes[].props with: { "id": "custom", "customKey": "village_campfire", "placement": "ground", "position": [0.6, 0, -0.8] }.`,
    ``,
    `TOPIC: "${topic}"`,
    fact ? `FACT/ESSENCE: "${fact}"` : '',
    noFixedHost
      ? `NICHE: ${nicheId} | COMEDY ENSEMBLE MODE: ZERO FIXED MASCOT! NEVER set isHost=true — invent 100% unique bespoke characters in castMap (with facialHair, build, outfit, headwear, hairStyle) for this exact joke.`
      : `NICHE: ${nicheId} | HOST MASCOT: ${hostAccount} (always keep isHost=true for narrator hero).`,
    cameraPrompt ? `USER'S EXPLICIT 3D CAMERA INSTRUCTION (MUST FOLLOW FAITHFULLY): "${cameraPrompt}"` : '',
    ``,
    buildEngineCapabilityManual({ catalogSummary }),
    catalogSummary.savedCustomBlueprints.length ? `- Previously Saved Custom 3D Blueprints (reusable): ${catalogSummary.savedCustomBlueprints.join(', ')}` : '',
    ``,
    `TIMED SCENES (${timedScenes.length}):`,
    ...timedScenes.map((s, idx) => `Scene ${idx} (${(s.durationFrames / 30).toFixed(2)}s): "${s.text}"${s.visualHint ? ` [Visual Idea: ${s.visualHint}]` : ''}`),
    ``,
    `OUTPUT STRICT JSON ONLY:`,
    `{`,
    `  "castMap": { "VIKING": { "skinColor": "#F3CFB6", "hairStyle": "short", "hairColor": "#92400E", "outfit": "suit|jacket|cardigan|apron|tee|hoodie|tunic_armor|robe_cape|explorer_vest|lab_coat", "topColor": "#475569", "glasses": "none|round|square|sunglasses", "headwear": "none|cap|beanie|headscarf|iron_helmet|horned_helmet|crown|explorer_hat", "ageRole": "adult|elder|child" } },`,
    `  "customBlueprints": { "<new_obj_key>": { "id": "<new_obj_key>", "name": "...", "scale": 1.0, "parts": [{ "shape": "roundedBox|box|sphere|cylinder|capsule|cone|torus", "pos": [x,y,z], "size": [w,h,d], "rot": [rx,ry,rz], "color": "#HEX", "metalness": 0.2, "roughness": 0.4, "anim": "none|spin|bob|pulse|swing" }] } },`,
    `  "scenes": [`,
    `    {`,
    `      "sceneIndex": 0,`,
    `      "worldId": "<from catalog worlds>",`,
    `      "sameLocationContinuation": false,`,
    `      "vfx": "none|floating_dust|sunbeams|neural_pulses|sparks|bubbles|lightning_storm|confetti|money_rain",`,
    `      "topBanner": "<optional short uppercase story title>",`,
    `      "camera": { "move": "<from 12 cameraMoves>", "exitPortal": "cut_punch|dive_into_head|dive_into_screen|dive_into_window" },`,
    `      "actors": [`,
    `        { "isHost": true, "position": [-0.9, 0, 0.3], "moveTo": null, "pose": "shock|explain|wave|sit|...", "expression": "curious|shocked|happy|worried", "heldItem": "none|briefcase|paper|ladle|lantern|cup|bag" },`,
    `        { "isHost": false, "castId": "DAD", "position": [0.9, 0, 0.2], "pose": "place_on_table", "heldItem": "briefcase", "expression": "serious" }`,
    `      ],`,
    `      "props": [`,
    `        { "id": "dining_table_set_3d", "placement": "ground", "position": [0, 0, -0.3], "scale": 1.0 },`,
    `        { "id": "black_briefcase_3d", "placement": "tabletop", "position": [0.8, 1.05, 0.1], "moveTo": [0, 0.90, -0.1], "animAction": "open_lid" }`,
    `      ]`,
    `    }`,
    `  ]`,
    `}`
  ].filter(Boolean).join('\n');

  let lastPlanErr = null;
  let res = null;
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      res = await coder.callGeminiModel({
        parts: [{ text: promptLines }],
        jsonMode: true,
        maxOutputTokens: 16384,
        temperature: 0.42,
        apiKey,
        apiKeys,
        models: ['gemini-3-flash-preview', 'gemini-2.5-flash', 'gemini-3.6-flash', 'gemini-3.8-flash']
      });
      break;
    } catch (err) {
      lastPlanErr = err;
      const errMsg = String(err && err.message || err);
      const isTransient = /timeout|abort|503|429|UNAVAILABLE|overloaded|fetch failed|ECONNRESET/i.test(errMsg);
      if (attempt < 2 && isTransient) {
        console.warn(`[world-3d] Executive Director plan deneme ${attempt} geçici hata (${errMsg.slice(0, 80)}) → 2.5s sonra tekrar deneniyor...`);
        await new Promise((r) => setTimeout(r, 2500));
        continue;
      }
      throw err;
    }
  }
  if (!res) throw lastPlanErr || new Error('Gemini 3D plan boş döndü');

  const parsed = JSON.parse(coder.stripCodeFences(res.text));
  return { rawPlan: parsed, model: res.model };
}

async function generateSingleCustomBlueprint({
  prompt,
  name = '',
  apiKey = '',
  apiKeys = null,
  blueprintsDir = world3dCatalog.BLUEPRINTS_DIR
}) {
  const cleanPrompt = String(prompt || '').trim();
  if (!cleanPrompt) throw new Error('3D obje açıklaması boş olamaz.');

  const ask = [
    `Build a sculpted stylized 3D object blueprint (8 to 20 clean Three.js geometry parts, Roblox/Toy-3D hybrid style, assembled UPWARD cleanly from y=0 base) for: "${cleanPrompt}".`,
    name ? `Desired object id/name: "${name}".` : '',
    `If this is furniture, a vehicle, stove, fireplace, animal, or building element set "placement": "ground", "floatBob": false, "spinSpeed": 0; if it sits on a desk/table set "placement": "tabletop", "floatBob": false, "spinSpeed": 0; only abstract/floating icons use "placement": "floating".`,
    `Return ONLY valid JSON: { "id": "snake_case_id", "name": "Human Readable Title", "placement": "ground|tabletop|floating", "scale": 1.0, "floatBob": false, "spinSpeed": 0, "lightColor": "#HEX_OR_EMPTY", "lightIntensity": 0, "parts": [ { "shape": "roundedBox|box|sphere|cylinder|capsule|cone|torus", "pos": [x,y,z], "size": [w,h,d], "rot": [rx,ry,rz], "color": "#HEX", "metalness": 0.0-1.0, "roughness": 0.1-1.0, "emissive": "#HEX_OR_EMPTY", "emissiveIntensity": 0-2, "anim": "none|spin|bob|pulse|swing|flicker|steam_rise|open_lid|wheel_spin|trot" } ] }`,
    `Keep part sizes within [0.06, 2.2] and grounded part base y >= 0 so the assembled 3D model rests naturally without floating or exploding.`
  ].filter(Boolean).join('\n');

  const res = await coder.callGeminiModel({
    parts: [{ text: ask }],
    jsonMode: true,
    maxOutputTokens: 8192,
    temperature: 0.4,
    apiKey,
    apiKeys,
    models: ['gemini-3-flash-preview', 'gemini-2.5-flash', 'gemini-3.6-flash', 'gemini-3.8-flash']
  });

  const parsed = JSON.parse(coder.stripCodeFences(res.text));
  const saved = world3dCatalog.saveCustomBlueprint(name || parsed.id, parsed, blueprintsDir);
  if (!saved) throw new Error('Gemini geçerli bir 3D parça tarifi üretemedi.');
  return { ok: true, model: res.model, blueprint: saved };
}

async function getWorld3DBundle(bundler) {
  if (cachedWorld3DBundle) return cachedWorld3DBundle;
  cachedWorld3DBundle = await bundler.bundle({
    entryPoint: path.join(__dirname, 'remotion', 'index.js'),
    onProgress: () => {}
  });
  return cachedWorld3DBundle;
}

function mergeDirectorAndWriterKeys({ directorApiKey = '', directorApiKeys = null, apiKey = '', apiKeys = null } = {}) {
  const out = [];
  const pushFrom = (single, arr) => {
    const raw = []
      .concat(Array.isArray(arr) ? arr : [])
      .concat(String(single || '').split(/[\s,;]+/));
    for (const k of raw) {
      const clean = String(k || '').trim();
      if (clean.length >= 15 && !out.includes(clean)) out.push(clean);
    }
  };
  // Direktör anahtarları her zaman ilk öncelikli; ardından yazar anahtarları yedek havuz olarak eklenir.
  pushFrom(directorApiKey, directorApiKeys);
  pushFrom(apiKey, apiKeys);
  return out;
}

function hasAvailableGeminiKey(apiKey = '', apiKeys = null) {
  return mergeDirectorAndWriterKeys({ apiKey, apiKeys }).length > 0;
}

function getFfmpegExecutable(ffmpegBin = 'ffmpeg') {
  if (ffmpegBin && ffmpegBin !== 'ffmpeg' && fs.existsSync(ffmpegBin)) return ffmpegBin;
  try {
    const stat = require('ffmpeg-static');
    if (stat && fs.existsSync(stat)) return stat;
  } catch {}
  return ffmpegBin || 'ffmpeg';
}

function compactPlanSummaryForQa(plan) {
  return (plan && Array.isArray(plan.scenes) ? plan.scenes : []).map((sc) => ({
    sceneIndex: sc.index,
    worldId: sc.worldId,
    ...(sc.customEnv ? { customEnv: sc.customEnv } : {}),
    setDressing: Array.isArray(sc.setDressing) ? sc.setDressing : [],
    skyMood: sc.skyMood || null,
    ...(sc.phoneOverlay ? { phoneOverlay: sc.phoneOverlay } : {}),
    topBanner: sc.topBanner || '',
    cameraMove: sc.camera && sc.camera.move,
    ...(sc.camera && Array.isArray(sc.camera.beats) && sc.camera.beats.length ? { cameraBeats: sc.camera.beats } : {}),
    actors: (sc.actors || []).map((a, idx) => ({
      actorIndex: idx,
      castId: a.castId,
      isHost: Boolean(a.isHost),
      position: a.position,
      pose: a.pose,
      expression: a.expression,
      talking: a.talking,
      heldItem: a.heldItem,
      ...(Array.isArray(a.actionBeats) && a.actionBeats.length ? { actionBeats: a.actionBeats } : {})
    })),
    props: (sc.props || []).map((p) => ({
      id: p.id,
      ...(p.customKey ? { customKey: p.customKey } : {}),
      position: p.position,
      scale: p.scale,
      placement: p.placement,
      ...(p.label ? { label: p.label } : {})
    }))
  }));
}

function syncCompProps(comp, inputProps) {
  return { ...(comp || {}), props: inputProps };
}

function clampNum(val, min, max, fallback = null) {
  const n = Number(val);
  if (val == null || !Number.isFinite(n)) return fallback;
  return Number(Math.max(min, Math.min(max, n)).toFixed(3));
}

function sanitizeActionBeatsList(rawBeats) {
  if (!Array.isArray(rawBeats)) return [];
  return rawBeats
    .filter((b) => b && typeof b === 'object')
    .slice(0, 6)
    .map((b) => {
      const out = { startPct: clampNum(b.startPct != null ? b.startPct : 0, 0, 0.96, 0) };
      if (b.pose && VALID_POSES.has(String(b.pose))) out.pose = String(b.pose);
      if (b.expression && VALID_EXPRESSIONS.has(String(b.expression))) out.expression = String(b.expression);
      if (b.heldItem && VALID_HELD_ITEMS.has(String(b.heldItem))) out.heldItem = String(b.heldItem);
      if (b.talking === true || b.talking === false) out.talking = b.talking;
      if (b.rotationY != null && Number.isFinite(Number(b.rotationY))) out.rotationY = clampNum(b.rotationY, -3.14, 3.14, 0);
      return out;
    })
    .sort((x, y) => x.startPct - y.startPct);
}

function sanitizeCameraBeatsList(rawBeats) {
  if (!Array.isArray(rawBeats)) return [];
  return rawBeats
    .filter((b) => b && typeof b === 'object')
    .slice(0, 6)
    .map((b) => {
      const out = {
        startPct: clampNum(b.startPct != null ? b.startPct : 0, 0, 0.96, 0),
        target: String(b.target || 'stage').slice(0, 32),
        shot: String(b.shot || 'medium').slice(0, 24)
      };
      if (b.shake === true) out.shake = true;
      return out;
    })
    .sort((x, y) => x.startPct - y.startPct);
}

function sanitizeActorPatchObj(a, idx = 0, existingActors = [], opts = {}) {
  const noFixedHost = Boolean(opts && opts.noFixedHost);
  const isHost = noFixedHost
    ? false
    : (a.isHost === true || (!a.castId && idx === 0 && a.isHost !== false));
  const castId = isHost ? 'host' : String(a.castId || (noFixedHost ? `CHAR_${idx + 1}` : `GUEST_${idx + 1}`)).trim();
  const isOverride = a.overrideLocks === true;
  const defPos = existingActors.length ? [0.65, 0, 0.25] : [0, 0, 0.3];
  const pos = normalizeVec3(a.position, defPos);
  if (!isOverride) pos[1] = 0;
  let moveTo = null;
  if (Array.isArray(a.moveTo) && a.moveTo.length >= 3) {
    moveTo = normalizeVec3(a.moveTo, pos);
    if (!isOverride) moveTo[1] = 0;
  }
  const lookOffset = Array.isArray(a.lookOffset) && a.lookOffset.length >= 2
    ? [clampNum(a.lookOffset[0], -0.04, 0.04, 0), clampNum(a.lookOffset[1], -0.04, 0.04, 0)]
    : [0, 0];
  const reqSpecies = a.species && VALID_SPECIES.has(String(a.species).toLowerCase()) ? String(a.species).toLowerCase() : null;
  const reqAcc = sanitizeAccessories(a.accessories);
  const cleanBeats = sanitizeActionBeatsList(a.actionBeats);
  return {
    isHost,
    castId,
    position: pos,
    moveTo,
    moveWindow: Array.isArray(a.moveWindow) && a.moveWindow.length >= 2 ? a.moveWindow : [0, 0.55],
    rotationY: clampNum(a.rotationY, -3.14, 3.14, isHost ? 0.14 : 0),
    toRotationY: a.toRotationY != null ? clampNum(a.toRotationY, -3.14, 3.14, null) : null,
    headTurnY: a.headTurnY != null ? clampNum(a.headTurnY, -0.8, 0.8, null) : null,
    pose: VALID_POSES.has(String(a.pose || '')) ? String(a.pose) : 'explain',
    expression: VALID_EXPRESSIONS.has(String(a.expression || '')) ? String(a.expression) : 'curious',
    talking: a.talking === true,
    walk: Boolean(a.walk),
    heldItem: VALID_HELD_ITEMS.has(String(a.heldItem || '')) ? String(a.heldItem) : 'none',
    ageRole: (a.ageRole === 'elder' || a.ageRole === 'child') ? a.ageRole : null,
    phoneText: String(a.phoneText || '').slice(0, 28),
    lookOffset,
    ...(cleanBeats.length ? { actionBeats: cleanBeats } : {}),
    ...(reqSpecies ? { species: reqSpecies } : {}),
    ...(reqAcc ? { accessories: reqAcc } : {}),
    ...(isOverride ? { overrideLocks: true } : {})
  };
}

function applyWorld3DQaPatch(plan, patchInput = [], opts = {}) {
  if (!plan || !Array.isArray(plan.scenes)) return { plan, patchedIndices: [] };
  const cat = world3dCatalog.getCatalog();
  const validWorldIds = new Set(cat.worlds.map((w) => w.id));
  const validPropIds = new Set(cat.props.map((p) => p.id));
  const validMoves = new Set(cat.cameraMoves.map((c) => c.id));
  const validPortals = new Set(cat.portalTransitions.map((p) => p.id));
  const blueprintsDir = opts.blueprintsDir || world3dCatalog.BLUEPRINTS_DIR;
  const noFixedHost = /^(jokes|fikra|fıkra|comedy)$/i.test(String((opts && opts.nicheId) || plan.nicheId || '').trim());
  const actorOpts = { noFixedHost };
  const topicRef = String((opts && opts.topic) || plan.topic || '');
  if (!plan.customBlueprints || typeof plan.customBlueprints !== 'object') plan.customBlueprints = {};
  if (!plan.castMap || typeof plan.castMap !== 'object') plan.castMap = {};
  const customBlueprints = plan.customBlueprints;

  const purgeIncompatibleDressing = (sc, spokenRef = '') => {
    const allowed = WORLD_COMPATIBLE_SET_DRESSING[sc.worldId] || null;
    const isHist = isHistoricalOrFolkTopic(`${topicRef} ${spokenRef}`);
    const cur = Array.isArray(sc.setDressing) ? sc.setDressing : [];
    const filtered = cur.filter((m) => SET_DRESSING_MODULES.has(m) && (!allowed || allowed.has(m)) && !(isHist && PERIOD_BLOCKED_SET_DRESSING.has(m)));
    if (filtered.length > 0) {
      sc.setDressing = filtered;
    } else {
      const refilled = pickAutoSetDressing({ worldId: sc.worldId, customEnv: sc.customEnv, sceneText: spokenRef, topic: topicRef, sceneIndex: sc.index || 0 });
      sc.setDressing = refilled.modules;
    }
  };

  let castMapUpdates = null;
  let upsertCustomBlueprints = null;
  let patches = [];
  if (Array.isArray(patchInput)) {
    patches = patchInput;
  } else if (patchInput && typeof patchInput === 'object') {
    castMapUpdates = patchInput.castMapUpdates && typeof patchInput.castMapUpdates === 'object' ? patchInput.castMapUpdates : null;
    upsertCustomBlueprints = patchInput.upsertCustomBlueprints && typeof patchInput.upsertCustomBlueprints === 'object' ? patchInput.upsertCustomBlueprints : null;
    patches = Array.isArray(patchInput.patches) ? patchInput.patches : [];
  }

  let globalChanged = false;
  if (patchInput && !Array.isArray(patchInput) && typeof patchInput === 'object') {
    if (patchInput.clearAllPhoneOverlays === true) {
      for (const sc of plan.scenes) {
        if (sc.phoneOverlay) { delete sc.phoneOverlay; globalChanged = true; }
        if (Array.isArray(sc.props)) {
          const prevLen = sc.props.length;
          sc.props = sc.props.filter((p) => p && p.id !== 'smartphone_alert');
          if (sc.props.length !== prevLen) globalChanged = true;
        }
      }
    }
    if (patchInput.musicMood && cinemaScoreEngine.MUSIC_MOODS[String(patchInput.musicMood)]) {
      plan.musicMood = String(patchInput.musicMood);
      globalChanged = true;
    }
    if (patchInput.cinematicUi === 'clean' || patchInput.cinematicUi === 'classic') {
      plan.cinematicUi = patchInput.cinematicUi;
      globalChanged = true;
    }
    if (patchInput.captionTheme === 'mint' || patchInput.captionTheme === 'gold' || patchInput.captionTheme === 'cyan') {
      plan.captionTheme = patchInput.captionTheme;
      globalChanged = true;
    }
    const extraSfx = Array.isArray(patchInput.sfxEvents) ? patchInput.sfxEvents : (Array.isArray(patchInput.addSfxEvents) ? patchInput.addSfxEvents : []);
    if (extraSfx.length) {
      if (!Array.isArray(plan.sfxCues)) plan.sfxCues = [];
      for (const se of extraSfx) {
        if (!se || !se.name) continue;
        plan.sfxCues.push({
          name: String(se.name),
          atSec: Math.max(0, Number(se.atSec) || 0),
          volume: Number(se.volume) || 0.26,
          pan: Number(se.pan) || 0
        });
      }
      globalChanged = true;
    }
  }
  if (opts.castMapUpdates && typeof opts.castMapUpdates === 'object') {
    castMapUpdates = { ...(castMapUpdates || {}), ...opts.castMapUpdates };
  }
  if (opts.upsertCustomBlueprints && typeof opts.upsertCustomBlueprints === 'object') {
    upsertCustomBlueprints = { ...(upsertCustomBlueprints || {}), ...opts.upsertCustomBlueprints };
  }

  if (castMapUpdates) {
    Object.entries(castMapUpdates).forEach(([cid, traits], idx) => {
      if (!cid || !traits || typeof traits !== 'object') return;
      const merged = { ...(plan.castMap[cid] || {}), ...traits };
      plan.castMap[cid] = normalizeCastTraits(merged, idx);
      if (cid === 'HERO') {
        plan.castMap.host = { ...plan.castMap.HERO };
      } else if (cid === 'host' && plan.castMap.HERO) {
        plan.castMap.HERO = { ...plan.castMap.host };
      }
      globalChanged = true;
    });
  }

  if (upsertCustomBlueprints) {
    for (const [k, spec] of Object.entries(upsertCustomBlueprints)) {
      const sanitizedBp = world3dCatalog.sanitizeCustomBlueprint({ ...(spec || {}), id: spec && spec.id ? spec.id : k });
      if (sanitizedBp) {
        customBlueprints[sanitizedBp.id] = sanitizedBp;
        customBlueprints[k] = sanitizedBp;
        if (opts.saveBlueprintsToDisk === true) {
          try { world3dCatalog.saveCustomBlueprint(sanitizedBp.id, sanitizedBp, blueprintsDir); } catch {}
        }
        globalChanged = true;
      }
    }
  }

  const patchedIndices = [];

  for (const patch of patches) {
    if (!patch || typeof patch !== 'object') continue;
    const sIdx = Number(patch.sceneIndex != null ? patch.sceneIndex : patch.scene_index);
    if (!Number.isInteger(sIdx) || sIdx < 0 || sIdx >= plan.scenes.length) continue;
    const sc = plan.scenes[sIdx];
    let changed = false;

    const spokenRef = (opts && Array.isArray(opts.timedScenes) && opts.timedScenes[sIdx] && opts.timedScenes[sIdx].text) || sc.text || '';
    const prevWorldId = sc.worldId;
    const prevArch = sc.customEnv && sc.customEnv.architecture;

    // Tam sahne değişimi (replaceScene)
    if (patch.replaceScene && typeof patch.replaceScene === 'object') {
      const rs = patch.replaceScene;
      if (rs.worldId) {
        const rsWid = String(rs.worldId).trim();
        if (validWorldIds.has(rsWid)) {
          sc.worldId = rsWid;
        } else {
          sc.worldId = 'custom_stage_3d';
          sc.customEnv = sanitizeCustomEnv(rs.customEnv, rsWid, spokenRef);
        }
      }
      if (rs.customEnv && typeof rs.customEnv === 'object') {
        sc.customEnv = sanitizeCustomEnv(rs.customEnv, rs.worldId || sc.worldId, spokenRef);
      }
      if (rs.vfx && VALID_VFX.has(String(rs.vfx))) sc.vfx = String(rs.vfx);
      if (rs.topBanner != null) sc.topBanner = String(rs.topBanner).slice(0, 32);
      if (rs.board === null) sc.board = null;
      else if (rs.board && typeof rs.board === 'object' && rs.board.title) {
        sc.board = {
          badge: String(rs.board.badge || 'KEY').slice(0, 16),
          title: String(rs.board.title).slice(0, 32),
          subtitle: String(rs.board.subtitle || '').slice(0, 40),
          accentColor: rs.board.accentColor || '#FACC15'
        };
      }
      if (rs.phoneOverlay === null || rs.clearPhoneOverlay === true) {
        delete sc.phoneOverlay;
      } else if (rs.phoneOverlay && typeof rs.phoneOverlay === 'object') {
        sc.phoneOverlay = { ...rs.phoneOverlay };
      }
      if (rs.camera && typeof rs.camera === 'object') {
        sc.camera = { ...(sc.camera || {}) };
        if (rs.camera.move && validMoves.has(String(rs.camera.move))) sc.camera.move = String(rs.camera.move);
        if (rs.camera.enterPortal && validPortals.has(String(rs.camera.enterPortal))) sc.camera.enterPortal = String(rs.camera.enterPortal);
        if (rs.camera.exitPortal && validPortals.has(String(rs.camera.exitPortal))) sc.camera.exitPortal = String(rs.camera.exitPortal);
        if (rs.camera.zoomMultiplier != null) sc.camera.zoomMultiplier = clampNum(rs.camera.zoomMultiplier, 0.72, 1.45, 1.0);
        if (rs.camera.offsetX != null) sc.camera.offsetX = clampNum(rs.camera.offsetX, -1.2, 1.2, 0);
        if (rs.camera.offsetY != null) sc.camera.offsetY = clampNum(rs.camera.offsetY, -0.6, 0.8, 0);
        if (rs.camera.lookOffsetY != null) sc.camera.lookOffsetY = clampNum(rs.camera.lookOffsetY, -0.5, 0.6, 0);
        if (rs.camera.fov != null) sc.camera.fov = clampNum(rs.camera.fov, 38, 58, 46);
        if (Array.isArray(rs.camera.beats)) {
          sc.camera.beats = sanitizeCameraBeatsList(rs.camera.beats);
        }
      }
      if (Array.isArray(rs.actors)) {
        sc.actors = rs.actors.slice(0, 4).map((a, idx) => sanitizeActorPatchObj(a, idx, [], actorOpts));
      }
      if (Array.isArray(rs.props)) {
        const hasTbl = rs.props.some((p) => p && p.id === 'dining_table_set_3d');
        sc.props = rs.props.slice(0, 6).map((rp, rpIdx) => sanitizePropEntry(rp, validPropIds, customBlueprints, hasTbl, rpIdx)).filter(Boolean);
      }
      if (Array.isArray(rs.setDressing)) {
        sc.setDressing = rs.setDressing.map((m) => String(m || '').trim()).filter((m, mi, arr) => SET_DRESSING_MODULES.has(m) && arr.indexOf(m) === mi).slice(0, 6);
      } else {
        purgeIncompatibleDressing(sc, spokenRef);
      }
      changed = true;
    }

    if (patch.overrideLocks === true || patch.overrideLocks === false) {
      sc.overrideLocks = patch.overrideLocks;
      changed = true;
    }
    if (patch.forceBanner === true || patch.forceBanner === false) {
      sc.forceBanner = patch.forceBanner;
      changed = true;
    }
    if (patch.captionTheme === 'mint' || patch.captionTheme === 'gold' || patch.captionTheme === 'cyan') {
      sc.captionTheme = patch.captionTheme;
      changed = true;
    }

    if (patch.worldId) {
      const pWid = String(patch.worldId).trim();
      if (validWorldIds.has(pWid)) {
        if (sc.worldId !== pWid) {
          sc.worldId = pWid;
          changed = true;
        }
      } else {
        sc.worldId = 'custom_stage_3d';
        sc.customEnv = sanitizeCustomEnv(patch.customEnv, pWid, spokenRef);
        changed = true;
      }
    }
    if (patch.customEnv && typeof patch.customEnv === 'object') {
      sc.customEnv = sanitizeCustomEnv({ ...(sc.customEnv || {}), ...patch.customEnv }, patch.worldId || sc.worldId, spokenRef);
      changed = true;
    }
    const worldOrArchChanged = (sc.worldId !== prevWorldId) || ((sc.customEnv && sc.customEnv.architecture) !== prevArch);

    if (patch.clearPhoneOverlay === true || patch.phoneOverlay === null) {
      if (sc.phoneOverlay) {
        delete sc.phoneOverlay;
        changed = true;
      }
      if (Array.isArray(sc.props)) {
        const beforePhoneLen = sc.props.length;
        sc.props = sc.props.filter((p) => p && p.id !== 'smartphone_alert');
        if (sc.props.length !== beforePhoneLen) changed = true;
      }
    } else if (patch.phoneOverlay && typeof patch.phoneOverlay === 'object') {
      sc.phoneOverlay = { ...patch.phoneOverlay };
      changed = true;
    }

    if (Array.isArray(patch.setDressing)) {
      sc.setDressing = patch.setDressing.map((m) => String(m || '').trim()).filter((m, mi, arr) => SET_DRESSING_MODULES.has(m) && arr.indexOf(m) === mi).slice(0, 6);
      changed = true;
    } else if (worldOrArchChanged && !(patch.replaceScene && Array.isArray(patch.replaceScene.setDressing))) {
      purgeIncompatibleDressing(sc, spokenRef);
    }
    if (Array.isArray(patch.addSetDressing) && patch.addSetDressing.length) {
      const cur = Array.isArray(sc.setDressing) ? sc.setDressing.slice() : [];
      for (const m of patch.addSetDressing) {
        const ms = String(m || '').trim();
        if (SET_DRESSING_MODULES.has(ms) && !cur.includes(ms)) cur.push(ms);
      }
      sc.setDressing = cur.slice(0, 6);
      changed = true;
    }
    if (patch.skyMood === null) {
      sc.skyMood = null;
      changed = true;
    } else if (patch.skyMood && VALID_SKY_MOODS.has(String(patch.skyMood).toLowerCase())) {
      sc.skyMood = String(patch.skyMood).toLowerCase();
      changed = true;
    }
    if (Array.isArray(patch.bgCustomKeys)) {
      sc.bgCustomKeys = patch.bgCustomKeys.map((k) => world3dCatalog.sanitizeBlueprintId(k)).filter((k) => k && customBlueprints[k]).slice(0, 3);
      changed = true;
    }

    if (patch.vfx && VALID_VFX.has(String(patch.vfx)) && sc.vfx !== String(patch.vfx)) {
      sc.vfx = String(patch.vfx);
      changed = true;
    }

    if (patch.topBanner != null) {
      const spokenRef = (opts && Array.isArray(opts.timedScenes) && opts.timedScenes[sIdx] && opts.timedScenes[sIdx].text) || '';
      sc.topBanner = sanitizeTopBanner(patch.topBanner, spokenRef);
      changed = true;
    }

    if (patch.board === null) {
      if (sc.board !== null) {
        sc.board = null;
        changed = true;
      }
    } else if (patch.board && typeof patch.board === 'object' && patch.board.title) {
      sc.board = {
        badge: String(patch.board.badge || 'KEY').slice(0, 16),
        title: String(patch.board.title).slice(0, 32),
        subtitle: String(patch.board.subtitle || '').slice(0, 40),
        accentColor: patch.board.accentColor || '#FACC15'
      };
      changed = true;
    }

    const camMove = patch.cameraMove || patch.camera_move;
    if (camMove && validMoves.has(String(camMove))) {
      sc.camera = { ...(sc.camera || {}), move: String(camMove) };
      changed = true;
    }

    if (patch.camera && typeof patch.camera === 'object') {
      const pc = patch.camera;
      sc.camera = { ...(sc.camera || {}) };
      const camUnrestricted = Boolean(sc.overrideLocks || pc.overrideLocks === true || sc.camera.overrideLocks);
      if (pc.overrideLocks === true || pc.overrideLocks === false) { sc.camera.overrideLocks = pc.overrideLocks; changed = true; }
      if (pc.move && validMoves.has(String(pc.move))) { sc.camera.move = String(pc.move); changed = true; }
      if (pc.enterPortal && validPortals.has(String(pc.enterPortal))) { sc.camera.enterPortal = String(pc.enterPortal); changed = true; }
      if (pc.exitPortal && validPortals.has(String(pc.exitPortal))) { sc.camera.exitPortal = String(pc.exitPortal); changed = true; }
      if (pc.shakeAtSec === null) { sc.camera.shakeAtSec = null; changed = true; }
      else if (pc.shakeAtSec != null && Number.isFinite(Number(pc.shakeAtSec))) { sc.camera.shakeAtSec = clampNum(pc.shakeAtSec, 0, 15, null); changed = true; }
      if (pc.shakeIntensity != null) { sc.camera.shakeIntensity = clampNum(pc.shakeIntensity, 0.2, 2.0, 1.0); changed = true; }
      if (pc.zoomMultiplier != null) { sc.camera.zoomMultiplier = camUnrestricted ? clampNum(pc.zoomMultiplier, 0.35, 2.5, 1.0) : clampNum(pc.zoomMultiplier, 0.72, 1.45, 1.0); changed = true; }
      if (pc.offsetX != null) { sc.camera.offsetX = camUnrestricted ? clampNum(pc.offsetX, -6, 6, 0) : clampNum(pc.offsetX, -1.2, 1.2, 0); changed = true; }
      if (pc.offsetY != null) { sc.camera.offsetY = camUnrestricted ? clampNum(pc.offsetY, -4, 6, 0) : clampNum(pc.offsetY, -0.6, 0.8, 0); changed = true; }
      if (pc.lookOffsetY != null) { sc.camera.lookOffsetY = camUnrestricted ? clampNum(pc.lookOffsetY, -4, 4, 0) : clampNum(pc.lookOffsetY, -0.5, 0.6, 0); changed = true; }
      if (pc.fov != null) { sc.camera.fov = camUnrestricted ? clampNum(pc.fov, 24, 90, 46) : clampNum(pc.fov, 38, 66, 46); changed = true; }
      const pVec = (v) => (Array.isArray(v) && v.length >= 3 && v.every((n) => Number.isFinite(Number(n))))
        ? [Number(Number(v[0]).toFixed(2)), Number(Number(v[1]).toFixed(2)), Number(Number(v[2]).toFixed(2))]
        : null;
      if (pc.customStartPos === null) { delete sc.camera.customStartPos; changed = true; }
      else { const v = pVec(pc.customStartPos); if (v) { sc.camera.customStartPos = v; changed = true; } }
      if (pc.customEndPos === null) { delete sc.camera.customEndPos; changed = true; }
      else { const v = pVec(pc.customEndPos); if (v) { sc.camera.customEndPos = v; changed = true; } }
      if (pc.customLookAt === null) { delete sc.camera.customLookAt; changed = true; }
      else { const v = pVec(pc.customLookAt); if (v) { sc.camera.customLookAt = v; changed = true; } }
      if (pc.customEndLookAt === null) { delete sc.camera.customEndLookAt; changed = true; }
      else { const v = pVec(pc.customEndLookAt); if (v) { sc.camera.customEndLookAt = v; changed = true; } }
      if (pc.beats === null) { delete sc.camera.beats; changed = true; }
      else if (Array.isArray(pc.beats)) { sc.camera.beats = sanitizeCameraBeatsList(pc.beats); changed = true; }
    }

    if (Array.isArray(patch.replaceProps)) {
      const hasTbl = patch.replaceProps.some((p) => p && p.id === 'dining_table_set_3d');
      sc.props = patch.replaceProps.slice(0, 6).map((rp, rpIdx) => sanitizePropEntry(rp, validPropIds, customBlueprints, hasTbl, rpIdx)).filter(Boolean);
      changed = true;
    }

    const removeIds = Array.isArray(patch.removePropIds)
      ? patch.removePropIds.map((x) => String(x || '').trim())
      : (Array.isArray(patch.remove_prop_ids) ? patch.remove_prop_ids.map((x) => String(x || '').trim()) : []);
    if (removeIds.length && Array.isArray(sc.props)) {
      const remSet = new Set(removeIds);
      const customCount = sc.props.filter((p) => p && p.id === 'custom').length;
      const before = sc.props.length;
      sc.props = sc.props.filter((p) => {
        if (!p) return false;
        if (p.customKey && remSet.has(p.customKey)) return false;
        if (p.id === 'custom' && remSet.has('custom')) {
          return customCount > 1; // Çoklu custom prop varsa belirsiz 'custom' ile tümünü silme!
        }
        return !remSet.has(p.id);
      });
      if (sc.props.length !== before) changed = true;
    }

    if (Array.isArray(patch.addProps) && patch.addProps.length) {
      const hasTbl = (sc.props || []).some((p) => p && p.id === 'dining_table_set_3d') || patch.addProps.some((p) => p && p.id === 'dining_table_set_3d');
      if (!Array.isArray(sc.props)) sc.props = [];
      for (const ap of patch.addProps) {
        if (sc.props.length >= 6) break;
        const cleanP = sanitizePropEntry(ap, validPropIds, customBlueprints, hasTbl, sc.props.length);
        if (cleanP) {
          sc.props.push(cleanP);
          changed = true;
        }
      }
    }

    if (patch.removeAllActors === true && Array.isArray(sc.actors) && sc.actors.length > 0) {
      sc.actors = [];
      changed = true;
    }

    if (Array.isArray(patch.replaceActors)) {
      sc.actors = patch.replaceActors.slice(0, 4).map((a, idx) => sanitizeActorPatchObj(a, idx, [], actorOpts));
      changed = true;
    }

    if (Array.isArray(patch.addActors) && patch.addActors.length) {
      if (!Array.isArray(sc.actors)) sc.actors = [];
      for (const aa of patch.addActors) {
        if (sc.actors.length >= 4) break;
        const cleanA = sanitizeActorPatchObj(aa, sc.actors.length, sc.actors, actorOpts);
        sc.actors.push(cleanA);
        if (!cleanA.isHost && aa.character && !plan.castMap[cleanA.castId]) {
          plan.castMap[cleanA.castId] = normalizeCastTraits(aa.character, sc.actors.length);
        }
        changed = true;
      }
    }

    const propAdj = Array.isArray(patch.propAdjustments) ? patch.propAdjustments : (Array.isArray(patch.prop_adjustments) ? patch.prop_adjustments : []);
    for (const adj of propAdj) {
      if (!adj || typeof adj !== 'object') continue;
      const targetId = String(adj.id || adj.propId || '').trim();
      const target = (sc.props || []).find((p) => p.id === targetId || (p.customKey && p.customKey === targetId));
      if (!target) continue;
      if (adj.replaceId && validPropIds.has(String(adj.replaceId))) {
        target.id = String(adj.replaceId);
        delete target.customKey;
        changed = true;
      }
      if (adj.overrideLocks === true || adj.overrideLocks === false) {
        target.overrideLocks = adj.overrideLocks;
        changed = true;
      }
      if (adj.renderStyle === 'hologram' || adj.renderStyle === 'solid') {
        target.renderStyle = adj.renderStyle;
        changed = true;
      }
      const pOverride = Boolean(sc.overrideLocks || target.overrideLocks);
      if (Array.isArray(adj.position) && adj.position.length >= 3) {
        target.position = normalizeVec3(adj.position, target.position);
        if (!pOverride && target.placement === 'ground') target.position[1] = 0;
        changed = true;
      }
      if (adj.moveTo === null) {
        target.moveTo = null;
        changed = true;
      } else if (Array.isArray(adj.moveTo) && adj.moveTo.length >= 3) {
        target.moveTo = normalizeVec3(adj.moveTo, target.position);
        if (!pOverride && target.placement === 'ground') target.moveTo[1] = 0;
        changed = true;
      }
      if (Array.isArray(adj.moveWindow) && adj.moveWindow.length >= 2) {
        target.moveWindow = [clampNum(adj.moveWindow[0], 0, 0.9, 0), clampNum(adj.moveWindow[1], 0.05, 1, 0.58)];
        changed = true;
      }
      if (adj.placement && (adj.placement === 'ground' || adj.placement === 'tabletop' || adj.placement === 'floating')) {
        target.placement = adj.placement;
        if (!pOverride && adj.placement === 'ground') target.position[1] = 0;
        changed = true;
      }
      if (adj.scale != null && Number.isFinite(Number(adj.scale))) {
        const isAnchored = target.placement === 'tabletop' || target.placement === 'ground';
        const capMap = isAnchored ? PROP_MAX_SCALE_ANCHORED : PROP_MAX_SCALE_FLOATING;
        const cap = pOverride ? 3.0 : (STAMP_FLOATING_PROP_IDS.has(target.id) ? 0.52 : (capMap[target.id] != null ? capMap[target.id] : 1.35));
        target.scale = Number(Math.max(pOverride ? 0.08 : 0.22, Math.min(cap, Number(adj.scale))).toFixed(2));
        changed = true;
      }
      if (adj.rotationY != null && Number.isFinite(Number(adj.rotationY))) {
        target.rotationY = Number(adj.rotationY);
        changed = true;
      }
      if (adj.animAction != null) { target.animAction = String(adj.animAction).slice(0, 24); changed = true; }
      if (adj.label != null) { target.label = String(adj.label).slice(0, 22); changed = true; }
      if (adj.subtitle != null) { target.subtitle = String(adj.subtitle).slice(0, 32); changed = true; }
    }

    const actorAdj = Array.isArray(patch.actorAdjustments) ? patch.actorAdjustments : (Array.isArray(patch.actor_adjustments) ? patch.actor_adjustments : []);
    for (const adj of actorAdj) {
      if (!adj || typeof adj !== 'object') continue;
      let aIdx = -1;
      if (adj.castId) aIdx = (sc.actors || []).findIndex((a) => a.castId === String(adj.castId));
      if (aIdx < 0 && Number.isInteger(Number(adj.actorIndex))) aIdx = Number(adj.actorIndex);
      if (aIdx < 0 || aIdx >= (sc.actors || []).length) continue;

      if (adj.remove === true && sc.actors.length > 0) {
        sc.actors.splice(aIdx, 1);
        changed = true;
        continue;
      }
      const actor = sc.actors[aIdx];
      if (adj.overrideLocks === true || adj.overrideLocks === false) {
        actor.overrideLocks = adj.overrideLocks;
        changed = true;
      }
      const aOverride = Boolean(sc.overrideLocks || actor.overrideLocks);
      if (Array.isArray(adj.position) && adj.position.length >= 3) {
        actor.position = normalizeVec3(adj.position, actor.position);
        if (!aOverride) actor.position[1] = 0;
        changed = true;
      }
      if (adj.moveTo === null) {
        actor.moveTo = null;
        changed = true;
      } else if (Array.isArray(adj.moveTo) && adj.moveTo.length >= 3) {
        actor.moveTo = normalizeVec3(adj.moveTo, actor.position);
        if (!aOverride) actor.moveTo[1] = 0;
        changed = true;
      }
      if (adj.species && VALID_SPECIES.has(String(adj.species).toLowerCase())) {
        actor.species = String(adj.species).toLowerCase();
        changed = true;
      }
      if (adj.accessories != null) {
        const cleanAcc = sanitizeAccessories(adj.accessories);
        if (cleanAcc) { actor.accessories = cleanAcc; changed = true; }
      }
      if (Array.isArray(adj.lookOffset) && adj.lookOffset.length >= 2) {
        actor.lookOffset = [clampNum(adj.lookOffset[0], -0.04, 0.04, 0), clampNum(adj.lookOffset[1], -0.04, 0.04, 0)];
        changed = true;
      }
      if (adj.pose) {
        const poseStr = String(adj.pose);
        if (VALID_POSES.has(poseStr)) {
          actor.pose = poseStr;
          changed = true;
        } else if (VALID_EXPRESSIONS.has(poseStr)) {
          actor.expression = poseStr;
          changed = true;
        }
      }
      if (adj.rotationY != null && Number.isFinite(Number(adj.rotationY))) {
        actor.rotationY = Math.max(-3.14, Math.min(3.14, Number(adj.rotationY)));
        changed = true;
      }
      if (adj.toRotationY === null) { actor.toRotationY = null; changed = true; }
      else if (adj.toRotationY != null && Number.isFinite(Number(adj.toRotationY))) {
        actor.toRotationY = Math.max(-3.14, Math.min(3.14, Number(adj.toRotationY)));
        changed = true;
      }
      if (adj.headTurnY != null && Number.isFinite(Number(adj.headTurnY))) {
        actor.headTurnY = Math.max(-0.8, Math.min(0.8, Number(adj.headTurnY)));
        changed = true;
      }
      if (adj.expression && VALID_EXPRESSIONS.has(String(adj.expression))) { actor.expression = String(adj.expression); changed = true; }
      if (adj.talking === true || adj.talking === false) { actor.talking = adj.talking; changed = true; }
      if (adj.walk === true || adj.walk === false) { actor.walk = adj.walk; changed = true; }
      if (adj.heldItem && VALID_HELD_ITEMS.has(String(adj.heldItem))) { actor.heldItem = String(adj.heldItem); changed = true; }
      if (adj.ageRole === 'elder' || adj.ageRole === 'child' || adj.ageRole === null) { actor.ageRole = adj.ageRole; changed = true; }
      if (adj.phoneText != null) { actor.phoneText = String(adj.phoneText).slice(0, 28); changed = true; }
      if (adj.actionBeats === null) { delete actor.actionBeats; changed = true; }
      else if (Array.isArray(adj.actionBeats)) { actor.actionBeats = sanitizeActionBeatsList(adj.actionBeats); changed = true; }
    }

    if (changed) {
      validateWorld3DSceneGeometry(sc, customBlueprints);
      patchedIndices.push(sIdx);
    }
  }

  // Global cast/blueprint değişikliği varsa tüm sahneleri yeniden doğrula
  if (globalChanged && !patchedIndices.length) {
    plan.scenes.forEach((sc, idx) => {
      validateWorld3DSceneGeometry(sc, customBlueprints);
      patchedIndices.push(idx);
    });
  }

  return { plan, patchedIndices };
}

function isRubberStampQaVerdict(verdict, modelName = '', opts = {}) {
  if (!verdict || typeof verdict !== 'object') return false;
  const noPatches = !Array.isArray(verdict.patches) || verdict.patches.length === 0;
  if (/lite/i.test(String(modelName || '')) && Number(verdict.overallScore) >= 9 && noPatches) {
    return true;
  }
  const allPerfect10 = Array.isArray(verdict.scenes) && verdict.scenes.length > 0
    && verdict.scenes.every((s) => (Number(s && s.score) || 0) >= 10 && (!Array.isArray(s && s.defects) || s.defects.length === 0));
  if (opts.hadDeterministicRepairs && Number(opts.round) === 1 && Number(verdict.overallScore) >= 10 && noPatches && allPerfect10) {
    return true;
  }
  return false;
}

function evaluateQaVerdict(parsed = {}, sceneCount = 0, minScore = 9) {
  const scenes = Array.isArray(parsed.scenes)
    ? parsed.scenes
    : (Array.isArray(parsed.frames) ? parsed.frames : []);
  const numericScores = scenes.map((s) => Number(s && s.score) || 0).filter((n) => n > 0);
  const computedAvg = numericScores.length
    ? Number((numericScores.reduce((a, b) => a + b, 0) / numericScores.length).toFixed(2))
    : 0;
  const rawOverall = Number(parsed.overall_score != null ? parsed.overall_score : parsed.overallScore);
  const overallScore = Number.isFinite(rawOverall) && rawOverall > 0 ? Number(rawOverall.toFixed(2)) : computedAvg;
  const allScenesPass = scenes.length > 0 && scenes.every((s) => (Number(s && s.score) || 0) >= minScore);
  const approved = Boolean(overallScore >= minScore && allScenesPass && parsed.approved !== false);
  const patches = Array.isArray(parsed.patches) ? parsed.patches : [];
  // Normalize inline per-scene patch fields if Gemini embedded them inside scenes[]
  if (!patches.length && scenes.length) {
    for (const s of scenes) {
      if (s && s.patch && typeof s.patch === 'object') {
        patches.push({ sceneIndex: s.scene_index != null ? s.scene_index : s.sceneIndex, ...s.patch });
      }
    }
  }
  return {
    overallScore,
    approved,
    summary: String(parsed.summary || '').trim(),
    messageToWriter: String(parsed.messageToWriter || parsed.message_to_writer || '').trim(),
    needsWriterRevision: Boolean(parsed.needsWriterRevision || parsed.needs_writer_revision),
    castMapUpdates: parsed.castMapUpdates && typeof parsed.castMapUpdates === 'object' ? parsed.castMapUpdates : null,
    upsertCustomBlueprints: parsed.upsertCustomBlueprints && typeof parsed.upsertCustomBlueprints === 'object' ? parsed.upsertCustomBlueprints : null,
    clearAllPhoneOverlays: Boolean(parsed.clearAllPhoneOverlays),
    scenes,
    patches: patches.filter((p) => p && typeof p === 'object' && (p.sceneIndex != null || p.scene_index != null))
  };
}

function buildWorld3DQaPrompt({ topic, timedScenes, plan, modeLabel, lang = 'en', minScore = 9 }) {
  const catalogSummary = world3dCatalog.buildCatalogSummaryForPrompt();
  const isTr = String(lang || 'en').trim().toLowerCase() === 'tr';
  return [
    `You are the SOLE SUPREME EXECUTIVE DIRECTOR & FINAL CUT EDITOR of a 1080x1920 3D animated vertical short (${modeLabel}).`,
    `There is NO middleman — YOU personally plan, inspect, critique, and directly fix EVERY visual, camera, cast, prop, custom 3D blueprint, world, customEnv, setDressing, skyMood, VFX, phoneOverlay, banner, board, and staging defect!`,
    `TOPIC: "${topic}"`,
    isTr
      ? `LANGUAGE LOCK: Video language is TURKISH — all topBanner/board/label text MUST be in Turkish (e.g. "SEN NE YAPARDIN?", NEVER English).`
      : `LANGUAGE LOCK: Write any topBanner/board/label text in concise English.`,
    `YOUR JOB: Inspect every single scene from start to finish and ONLY approve (score >= ${minScore}/10) if EVERY scene is genuinely defect-free, era-accurate, and publishable! If ANY defect remains, give it <= 7/10 and return the exact JSON patch that fixes it RIGHT NOW!`,
    `STYLE CALIBRATION: The target visual style is intentionally stylized low-poly / Roblox-Toy 3D animation (NOT photorealistic Unreal Engine!). Grade relative to clean stylized 3D cartoons: if a scene has zero edge-cropping, zero mesh clipping, zero floating objects, period-accurate costumes/props, clear storytelling matching narration, and pleasant framing/background, you MUST score it 9/10 or 10/10! Reserve <= 6/10 for genuine visual defects (cropped faces, floating/buried objects, wrong modern props/costumes, blank void, or character collisions).`,
    ``,
    `AUTOMATIC FAIL (score <= 6) IF YOU SEE ANY OF THESE:`,
    `1. Edge-cropped / half-cut character (left or right edge slicing head/body).`,
    `2. Oversized/giant prop (e.g. giant coffee mug bigger than a head, huge phone covering torso/face), overlapping merged mugs, or prop buried/sunk inside a floor, pedestal, or table.`,
    `3. Absurd / off-topic prop or wrong character/costume (e.g. a horse indoors, leaked unrelated monitor text, modern hoodie on a Viking/opera singer, buried stamp on the ground, inconsistent hero outfit color across scenes).`,
    `4. Character spawning/standing inside furniture, desk, car, or clipping through a doorway, OR a doorway blocking a character's face, OR thought_cloud/stamp intersecting a character's head/ears.`,
    `5. Mouth flapping non-stop during off-screen narration (unless direct quoted speech).`,
    `6. Broken camera framing, wrong language banner, or awkward blank/empty world.`,
    `7. Air-sitting / squatting character in mid-air without a real chair, sofa, bed, stool, or bench underneath.`,
    `8. Floating tabletop prop hovering in mid-air without a real table/desk/bench/counter underneath, OR duplicate prop floating near an actor who already holds the matching heldItem.`,
    `9. Unmotivated random cast-swapping (inventing unrelated new protagonists across scenes instead of reusing one consistent hero unless narration introduces a distinct role).`,
    `10. EMPTY / FLAT / SPARSE BACKGROUND (CRITICAL!): Any scene whose mid/far background behind the character looks bare, empty grey/black void, flat single-color wall, or missing scenario-appropriate depth (e.g. empty stadium without bleachers/crowd/lights, bare mansion without chandelier/columns/trophies, empty street without houses/lamps). FIX IT by patching 2-4 "setDressing" modules + "skyMood" + "bgCustomKeys"!`,
    `11. TIME-OF-DAY / STALE PHONE / INCOMPATIBLE SET / STATIC POSE MISMATCH (CRITICAL!): Morning/day scenes showing night moon/stars outside indoor windows (fix "skyMood": "dawn"/"bright_day"); phone screens showing wrong/stale "+$5,000,000" text during warnings/calls/unrelated topics (fix "label"/"subtitle"/"phoneTheme"); incompatible background modules (e.g. hospital bay inside office, stage spotlights inside bedroom); duplicate beds/tables; OR static frozen characters failing to perform narrated verbs (e.g. dropping cup, adjusting glasses, tapping/showing phone). FIX with "skyMood", "setDressing", "actionBeats", "camera.beats", and "animAction"!`,
    `NOTE: 0-actor showcase shots (actors: []) highlighting an artifact/world and 3/4 profile acting (characters facing each other or props instead of the camera) are INTENTIONAL cinematic storytelling — DO NOT penalize them!`,
    ``,
    buildEngineCapabilityManual({ catalogSummary }),
    ``,
    `SCENE TIMELINE:`,
    ...timedScenes.map((s) => `Scene ${s.index} [${(s.startFrame / 30).toFixed(1)}s-${((s.startFrame + s.durationFrames) / 30).toFixed(1)}s]: "${s.text}"`),
    ``,
    `CURRENT 3D PLAN (JSON):`,
    JSON.stringify(compactPlanSummaryForQa(plan)),
    ``,
    `FULL-AUTHORITY CONTROLS YOU CAN RETURN (NO MIDDLEMAN — YOUR PATCHES ARE APPLIED DIRECTLY!):`,
    `- "clearAllPhoneOverlays": true (global kill-switch removing EVERY modern phoneOverlay & smartphone_alert from historical/folk/unrelated videos!)`,
    `- "castMapUpdates": { "HERO": { "outfit": "...", "topColor": "#HEX", "headwear": "turban|...", "headwearColor": "#F8FAFC", "facialHair": "full_beard|...", "glasses": "..." } }`,
    `- "upsertCustomBlueprints": { "<key>": { "id": "<key>", "name": "...", "placement": "ground|tabletop|floating", "parts": [{ "shape": "cylinder|sphere|roundedBox|box|cone|torus|capsule", "pos": [x,y,z], "size": [w,h,d], "radiusTop": 0.22, "radiusBottom": 0.14, "rot": [rx,ry,rz], "color": "#HEX" }] } }`,
    `- Per-scene patches: worldId (use "custom_stage_3d" + "customEnv": { "architecture": "lake_shore_3d|courtyard_wall|...", "floorMaterial": "grass|stone|wood|..." }), setDressing (array replacing modules), skyMood, clearPhoneOverlay (true to delete phoneOverlay + smartphone_alert), phoneOverlay (object or null), vfx, topBanner ("" to clear), board (object or null), cameraMove, camera ({ move, zoomMultiplier (> 1.0 pulls camera FURTHER BACK / zooms OUT to fix edge-cropping, e.g. 1.25..1.45; < 1.0 moves camera CLOSER / zooms IN!), offsetX, offsetY, lookOffsetY, fov, exitPortal, beats }), removeAllActors, replaceActors, addActors, actorAdjustments ([{ castId, position, moveTo, rotationY, pose, expression, talking, heldItem, actionBeats, remove }]), replaceProps, removePropIds, addProps, propAdjustments ([{ id, replaceId, position, moveTo, scale, placement, rotationY, animAction, label, subtitle }]), or replaceScene.`,
    `- ERA LOCK CHECK: On historical/folk/ancient stories (e.g. Nasreddin Hoca, Vikings, Ottoman, village tales), immediately fail (<= 5/10) ANY scene with modern phone alerts, skyscrapers (city_skyline_lit), stage spotlights, or boxy cube props — and patch them out directly!`,
    ``,
    `Return STRICT JSON ONLY:`,
    `{`,
    `  "overall_score": 1-10,`,
    `  "approved": true|false,`,
    `  "summary": "Brief Turkish/English verdict",`,
    `  "messageToWriter": "Direct note to Story Writer Gemini #1 explaining what needs fixing",`,
    `  "needsWriterRevision": false,`,
    `  "castMapUpdates": {},`,
    `  "upsertCustomBlueprints": {},`,
    `  "scenes": [`,
    `    { "sceneIndex": 0, "score": 1-10, "pass": true|false, "defects": ["..."] }`,
    `  ],`,
    `  "patches": [`,
    `    {`,
    `      "sceneIndex": 0,`,
    `      "worldId": "<optional>",`,
    `      "vfx": "<optional>",`,
    `      "topBanner": "<optional>",`,
    `      "cameraMove": "<optional>",`,
    `      "camera": { "zoomMultiplier": 1.0, "offsetX": 0, "offsetY": 0, "lookOffsetY": 0, "fov": 46 },`,
    `      "removePropIds": [],`,
    `      "addProps": [],`,
    `      "removeAllActors": false,`,
    `      "propAdjustments": [{ "id": "coffee_cup_steam", "position": [0.4, 0.89, -0.3], "scale": 0.28, "placement": "tabletop" }],`,
    `      "actorAdjustments": [{ "castId": "host", "position": [-0.65, 0, 0.3], "rotationY": 0.72, "pose": "explain", "expression": "curious", "talking": false, "remove": false }]`,
    `    }`,
    `  ]`,
    `}`
  ].join('\n');
}

async function reviseWorld3DScenesWithWriter({
  plan,
  timedScenes,
  directorVerdict,
  topic = '',
  lang = 'en',
  nicheId = 'chaos',
  hostAccount = 'EPOCH',
  apiKey = '',
  apiKeys = null
}) {
  const catalogSummary = world3dCatalog.buildCatalogSummaryForPrompt();
  const failingScenes = (directorVerdict && Array.isArray(directorVerdict.scenes) ? directorVerdict.scenes : [])
    .filter((s) => s && !s.pass);
  const targetIndices = failingScenes.length
    ? failingScenes.map((s) => Number(s.sceneIndex != null ? s.sceneIndex : s.scene_index)).filter((n) => Number.isInteger(n))
    : plan.scenes.map((s) => s.index);
  const isTr = String(lang || 'en').trim().toLowerCase() === 'tr';

  const prompt = [
    `You are the Story Writer & 3D Scene Choreographer (Gemini #1) collaborating with the Executive Visual Director (Gemini #2).`,
    `TOPIC: "${topic}" | NICHE: ${nicheId} | HOST: ${hostAccount} | LANG: ${isTr ? 'TURKISH' : 'ENGLISH'}`,
    `DIRECTOR #2 FEEDBACK (overall ${directorVerdict.overallScore}/10):`,
    `"${directorVerdict.messageToWriter || directorVerdict.summary || 'Fix all failing scenes so every shot reaches 9/10+'}"`,
    ``,
    `FAILING SCENE DEFECTS:`,
    ...failingScenes.map((fs) => `- Scene ${fs.sceneIndex} (${fs.score}/10): ${(fs.defects || []).join('; ')}`),
    ``,
    `CURRENT TARGET SCENES:`,
    JSON.stringify(compactPlanSummaryForQa(plan).filter((s) => targetIndices.includes(s.sceneIndex))),
    `CURRENT CAST MAP: ${JSON.stringify(plan.castMap || {})}`,
    buildEngineCapabilityManual({ catalogSummary }),
    ``,
    `Respond with STRICT JSON ONLY fixing every defect Director #2 reported:`,
    `{`,
    `  "replyToDirector": "Brief summary of the fixes made",`,
    `  "castMapUpdates": {},`,
    `  "upsertCustomBlueprints": {},`,
    `  "patches": [`,
    `    { "sceneIndex": 0, "worldId": "...", "vfx": "...", "topBanner": "...", "camera": { "move": "...", "zoomMultiplier": 1.0 }, "replaceActors": [...], "replaceProps": [...] }`,
    `  ]`,
    `}`
  ].join('\n');

  const res = await coder.callGeminiModel({
    parts: [{ text: prompt }],
    jsonMode: true,
    maxOutputTokens: 8192,
    temperature: 0.25,
    apiKey,
    apiKeys,
    models: ['gemini-3-flash-preview', 'gemini-2.5-flash', 'gemini-3.6-flash', 'gemini-3.8-flash']
  });
  const parsed = JSON.parse(coder.stripCodeFences(res.text));
  return {
    ok: true,
    model: res.model,
    replyToDirector: String(parsed.replyToDirector || '').trim(),
    castMapUpdates: parsed.castMapUpdates && typeof parsed.castMapUpdates === 'object' ? parsed.castMapUpdates : null,
    upsertCustomBlueprints: parsed.upsertCustomBlueprints && typeof parsed.upsertCustomBlueprints === 'object' ? parsed.upsertCustomBlueprints : null,
    patches: Array.isArray(parsed.patches) ? parsed.patches.filter((p) => p && typeof p === 'object') : []
  };
}

async function auditWorld3DKeyframesWithVision({
  plan,
  timedScenes,
  keyframeEntries = [],
  topic = '',
  lang = 'en',
  minScore = 9,
  apiKey = '',
  apiKeys = null,
  ffmpegBin = 'ffmpeg'
}) {
  const aiRouter = require('./ai-provider-router');
  const validEntries = (Array.isArray(keyframeEntries) ? keyframeEntries : []).filter((kf) => kf && kf.path && fs.existsSync(kf.path));
  const useBatched = validEntries.length > 2 && aiRouter.hasAnyFreeProvider();
  const runOneBatch = async (entries) => {
    const parts = [{ text: buildWorld3DQaPrompt({ topic, timedScenes, plan, modeLabel: 'Pre-Render Scene Keyframes', lang, minScore }) }];
    for (const kf of entries) {
      const prep = aiRouter.prepareVisionStillJpeg(kf.path, ffmpegBin, 384);
      if (prep && prep.data) {
        parts.push({ inlineData: { mimeType: prep.mimeType, data: prep.data } });
      } else {
        parts.push({ inlineData: { mimeType: 'image/png', data: fs.readFileSync(kf.path).toString('base64') } });
      }
    }
    const res = await coder.callGeminiModel({
      parts,
      jsonMode: true,
      maxOutputTokens: 1600,
      temperature: 0.15,
      apiKey,
      apiKeys,
      models: ['gemini-3-flash-preview', 'gemini-3.6-flash', 'gemini-3.8-flash']
    });
    const parsed = aiRouter.extractJsonClean(res.text);
    if (!parsed || typeof parsed !== 'object') {
      throw new Error(`Vision QA JSON çözümlenemedi (${res.model}).`);
    }
    return { parsed, model: res.model };
  };

  if (useBatched) {
    const mergedScenes = [];
    const summaries = [];
    let modelName = '';
    for (let i = 0; i < validEntries.length; i += 2) {
      if (i > 0) await new Promise((r) => setTimeout(r, 3000));
      const b = await runOneBatch(validEntries.slice(i, i + 2));
      modelName = modelName || b.model;
      if (Array.isArray(b.parsed.scenes)) mergedScenes.push(...b.parsed.scenes);
      if (b.parsed.summary) summaries.push(String(b.parsed.summary));
    }
    const verdict = evaluateQaVerdict({ scenes: mergedScenes, summary: summaries.join(' | ') }, timedScenes.length, minScore);
    return { ok: true, model: modelName || 'ai-router', mode: 'keyframes_jpeg_batched', ...verdict };
  }

  const single = await runOneBatch(validEntries);
  const verdict = evaluateQaVerdict(single.parsed, timedScenes.length, minScore);
  return { ok: true, model: single.model, mode: 'keyframes_jpeg', ...verdict };
}

function createWatchProxyMp4(inputMp4Path, proxyMp4Path, ffmpegBin = 'ffmpeg') {
  const ffBin = getFfmpegExecutable(ffmpegBin);
  cp.execFileSync(
    ffBin,
    [
      '-y', '-i', inputMp4Path,
      '-vf', 'scale=432:768,fps=6',
      '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '29',
      '-pix_fmt', 'yuv420p', '-an', '-movflags', '+faststart',
      proxyMp4Path
    ],
    { stdio: 'pipe' }
  );
  return proxyMp4Path;
}

function extractWatchFilmstripJpegs(inputMp4Path, outDir, ffmpegBin = 'ffmpeg', count = 16) {
  const ffBin = getFfmpegExecutable(ffmpegBin);
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });
  // Extract evenly spaced frames using select filter approximated via fps
  const estFrames = Math.max(4, Math.min(20, count));
  let durSec = 25;
  try {
    const probe = cp.execFileSync(ffBin, ['-i', inputMp4Path], { stdio: 'pipe', encoding: 'utf8' });
    const m = /Duration:\s*(\d+):(\d+):([\d.]+)/.exec(probe || '');
    if (m) durSec = Math.max(1, Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]));
  } catch (err) {
    const stderr = String((err && err.stderr) || '');
    const m = /Duration:\s*(\d+):(\d+):([\d.]+)/.exec(stderr);
    if (m) durSec = Math.max(1, Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]));
  }
  const sampleFps = (estFrames / Math.max(1, durSec)).toFixed(4);
  cp.execFileSync(
    ffBin,
    ['-y', '-i', inputMp4Path, '-vf', `fps=${sampleFps},scale=540:960`, '-q:v', '4', '-frames:v', String(estFrames), path.join(outDir, 'strip_%02d.jpg')],
    { stdio: 'pipe' }
  );
  return fs.readdirSync(outDir).filter((f) => f.endsWith('.jpg')).sort().map((f) => path.join(outDir, f));
}

async function watchAndGradeRenderedWorld3DVideo({
  videoPath,
  plan,
  timedScenes,
  topic = '',
  lang = 'en',
  jobDir,
  round = 1,
  minScore = 9,
  ffmpegBin = 'ffmpeg',
  apiKey = '',
  apiKeys = null
}) {
  const promptText = buildWorld3DQaPrompt({
    topic,
    timedScenes,
    plan,
    modeLabel: `FULL FINAL MP4 WATCH (0.0s to end · Round ${round})`,
    lang,
    minScore
  });

  const localCfg = (coder.getEffectiveLocalLlmConfig && coder.getEffectiveLocalLlmConfig()) || null;
  const isLocalOnlyMode = Boolean(localCfg && localCfg.mode === 'local');
  const proxyPath = path.join(jobDir, `watch_proxy_r${round}.mp4`);
  if (!isLocalOnlyMode) {
    try {
      createWatchProxyMp4(videoPath, proxyPath, ffmpegBin);
      const stat = fs.statSync(proxyPath);
      if (stat.size > 0 && stat.size <= 14 * 1024 * 1024) {
        const parts = [
          { text: promptText },
          { inlineData: { mimeType: 'video/mp4', data: fs.readFileSync(proxyPath).toString('base64') } }
        ];
        const res = await coder.callGeminiModel({
          parts,
          jsonMode: true,
          maxOutputTokens: 4096,
          temperature: 0.15,
          apiKey,
          apiKeys,
          models: ['gemini-3-flash-preview', 'gemini-3.6-flash', 'gemini-3.8-flash']
        });
        const parsed = JSON.parse(coder.stripCodeFences(res.text));
        const verdict = evaluateQaVerdict(parsed, timedScenes.length, minScore);
        return { ok: true, model: res.model, mode: 'video_mp4', ...verdict };
      }
    } catch (vidErr) {
      console.warn(`[world-3d] video/mp4 watch fallback to filmstrip (${String(vidErr && vidErr.message || vidErr).slice(0, 110)})`);
    }
  }

  // Fallback (veya Sadece Yerel AI modu): 8-16 evenly spaced filmstrip JPEGs covering 0%-100% of the rendered MP4
  const stripDir = path.join(jobDir, `watch_strip_r${round}`);
  const stripCount = isLocalOnlyMode ? Math.max(4, Math.min(16, Number(localCfg.maxVisionFrames) || 8)) : 16;
  const jpegs = extractWatchFilmstripJpegs(videoPath, stripDir, ffmpegBin, stripCount);
  const parts = [{ text: `${promptText}\n(Note: ${jpegs.length} evenly spaced chronological frames spanning 0% to 100% of the rendered MP4 are attached.)` }];
  for (const jp of jpegs) {
    parts.push({ inlineData: { mimeType: 'image/jpeg', data: fs.readFileSync(jp).toString('base64') } });
  }
  const res = await coder.callGeminiModel({
    parts,
    jsonMode: true,
    maxOutputTokens: 4096,
    temperature: 0.15,
    apiKey,
    apiKeys,
    models: ['gemini-3-flash-preview', 'gemini-3.6-flash', 'gemini-3.8-flash']
  });
  const parsed = JSON.parse(coder.stripCodeFences(res.text));
  const verdict = evaluateQaVerdict(parsed, timedScenes.length, minScore);
  return { ok: true, model: res.model, mode: 'filmstrip_jpeg', ...verdict };
}

async function encodeWorld3DMp4({ renderer, comp, serveUrl, inputProps, browserExecutable, chosenGl, outputVideoPath, fps, jobDir, ffmpegBin }) {
  const syncedComp = syncCompProps(comp, inputProps);
  try {
    await renderer.renderMedia({
      composition: syncedComp,
      serveUrl,
      codec: 'h264',
      pixelFormat: 'yuv420p',
      muted: true,
      outputLocation: outputVideoPath,
      inputProps,
      browserExecutable,
      chromiumOptions: { gl: chosenGl },
      concurrency: 2,
      timeoutInMilliseconds: 300000
    });
  } catch (rmErr) {
    console.warn(`[world-3d] renderMedia pipe failed (${String(rmErr && rmErr.message || rmErr).slice(0, 90)}), falling back to renderFrames + ffmpeg-static...`);
    const framesDir = path.join(jobDir, 'w3d_frames');
    fs.rmSync(framesDir, { recursive: true, force: true });
    fs.mkdirSync(framesDir, { recursive: true });
    await renderer.renderFrames({
      composition: syncedComp,
      serveUrl,
      outputDir: framesDir,
      imageFormat: 'jpeg',
      jpegQuality: 93,
      inputProps,
      browserExecutable,
      chromiumOptions: { gl: chosenGl },
      concurrency: 2,
      onStart: () => {},
      timeoutInMilliseconds: 300000
    });
    const ffBin = getFfmpegExecutable(ffmpegBin);
    const firstFile = fs.readdirSync(framesDir).filter((f) => f.endsWith('.jpeg')).sort()[0] || 'element-000.jpeg';
    const digits = (firstFile.match(/\d+/) || ['000'])[0].length;
    const pat = /^element-/.test(firstFile) ? `element-%0${digits}d.jpeg` : `%0${digits}d.jpeg`;
    cp.execFileSync(
      ffBin,
      ['-y', '-framerate', String(fps), '-i', path.join(framesDir, pat), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-movflags', '+faststart', outputVideoPath],
      { stdio: 'pipe' }
    );
    fs.rmSync(framesDir, { recursive: true, force: true });
  }
}

async function extractDirectDirectorPatchesFallback({
  plan,
  timedScenes,
  verdict,
  topic = '',
  lang = 'en',
  apiKey = '',
  apiKeys = null
}) {
  const failing = (verdict && Array.isArray(verdict.scenes) ? verdict.scenes : [])
    .filter((s) => s && (s.pass === false || (Number(s.score) || 0) < 9))
    .map((s) => ({
      sceneIndex: s.sceneIndex != null ? s.sceneIndex : s.scene_index,
      score: s.score,
      defects: Array.isArray(s.defects) ? s.defects : []
    }));
  const promptText = [
    `You are the SOLE SUPREME EXECUTIVE DIRECTOR. You just rejected this 3D film (${verdict && verdict.overallScore}/10 < 9/10) with summary: "${(verdict && verdict.summary) || ''}", but returned NO JSON patches.`,
    `Convert EVERY defect below into concrete, directly-applicable JSON patches RIGHT NOW.`,
    `TOPIC: "${topic}" | LANG: ${lang}`,
    `FAILING SCENES & DEFECTS: ${JSON.stringify(failing)}`,
    `CURRENT 3D PLAN: ${JSON.stringify(compactPlanSummaryForQa(plan))}`,
    `RETURN STRICT JSON ONLY: { "clearAllPhoneOverlays": false, "castMapUpdates": {}, "upsertCustomBlueprints": {}, "patches": [ { "sceneIndex": 0, "worldId": "...", "customEnv": { "architecture": "lake_shore_3d|...", "floorMaterial": "grass|..." }, "setDressing": [], "skyMood": "...", "clearPhoneOverlay": false, "removePropIds": [], "addProps": [], "propAdjustments": [], "actorAdjustments": [] } ] }`
  ].join('\n');

  const res = await coder.callGeminiModel({
    parts: [{ text: promptText }],
    jsonMode: true,
    maxOutputTokens: 4096,
    temperature: 0.15,
    apiKey,
    apiKeys,
    models: ['gemini-3-flash-preview', 'gemini-3.6-flash', 'gemini-3.8-flash']
  });
  const parsed = JSON.parse(coder.stripCodeFences(res.text));
  return {
    model: res.model,
    clearAllPhoneOverlays: Boolean(parsed.clearAllPhoneOverlays),
    castMapUpdates: parsed.castMapUpdates && typeof parsed.castMapUpdates === 'object' ? parsed.castMapUpdates : null,
    upsertCustomBlueprints: parsed.upsertCustomBlueprints && typeof parsed.upsertCustomBlueprints === 'object' ? parsed.upsertCustomBlueprints : null,
    patches: Array.isArray(parsed.patches) ? parsed.patches.filter((p) => p && typeof p === 'object' && (p.sceneIndex != null || p.scene_index != null)) : []
  };
}

async function renderWorld3DFilm({
  topic = '',
  fact = '',
  scenes = [],
  channelLabel = 'EPOCH LAB',
  targetAccount = 'EPOCH',
  nicheId = 'chaos',
  lang = 'en',
  cameraPrompt = '',
  fps = 30,
  jobDir,
  outputVideoPath,
  apiKey = '',
  apiKeys = null,
  directorApiKey = '',
  directorApiKeys = null,
  ffmpegBin = 'ffmpeg',
  minQaScore = 9,
  maxPreQaRounds = 8,
  maxFinalVideoRounds = 4,
  enableVisionQa = true,
  strictQaGate = true
}) {
  fs.mkdirSync(jobDir, { recursive: true });
  const bundler = require('@remotion/bundler');
  const renderer = require('@remotion/renderer');
  const avail = remotionRenderer.checkRemotionAvailability();
  const browserExecutable = avail.browserExecutable || undefined;

  const effLang = String(lang || 'en').trim().toLowerCase() === 'tr' ? 'tr' : 'en';
  const hostAccount = String(targetAccount || channelLabel || nicheId || 'EPOCH').trim().split(/\s+/)[0].toUpperCase() || 'EPOCH';
  const hasDedicatedDirectorKey = hasAvailableGeminiKey(directorApiKey, directorApiKeys);
  const mergedKeys = mergeDirectorAndWriterKeys({ directorApiKey, directorApiKeys, apiKey, apiKeys });
  const primaryKey = mergedKeys[0] || '';

  console.log(`[world-3d] Tek Süper Executive Direktör modu (anahtar havuzu=${mergedKeys.length}, özel direktör anahtarı=${hasDedicatedDirectorKey ? 'AKTİF' : 'havuz paylaşılıyor'}, hedef >= ${minQaScore}/10, strictGate=${strictQaGate})`);

  let cursor = 0;
  const timedScenes = scenes.map((sc, idx) => {
    const cleanText = String(sc && sc.text || '').trim();
    const visualHint = String(sc && (sc.visualHint || sc.visual_prompt || sc.image_prompt) || '').trim();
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
    return { index: idx, text: cleanText, visualHint, words, startFrame, durationFrames };
  });
  const totalFrames = Math.max(30, cursor);

  const catSummary = world3dCatalog.getCatalog();
  console.log(`\n[world-3d] STEP 1: Supreme Executive Director Planning 3D Film from Frame 0 (host=${hostAccount}, lang=${effLang}, worlds=${catSummary.worlds.length}, props=${catSummary.props.length}, scenes=${timedScenes.length})...`);
  let rawPlan = {};
  let directorModel = 'deterministic_fallback';
  try {
    const planned = await planWorld3DFilm({
      topic,
      fact,
      timedScenes,
      nicheId,
      hostAccount,
      lang: effLang,
      cameraPrompt,
      apiKey: primaryKey,
      apiKeys: mergedKeys
    });
    rawPlan = planned.rawPlan;
    directorModel = planned.model;
  } catch (err) {
    console.warn(`[world-3d] Gemini 3D planner skipped (${String(err && err.message || err).slice(0, 140)}), using story-aware deterministic 3D plan.`);
  }

  let plan = sanitizeWorld3DPlan(rawPlan, { topic, lang: effLang, timedScenes, nicheId, hostAccount });
  let hadDeterministicRepairs = false;
  for (const sc of plan.scenes) {
    const vRes = validateWorld3DSceneGeometry(sc, plan.customBlueprints);
    if (vRes.repairedCount > 0) hadDeterministicRepairs = true;
  }

  const makeInputProps = (pl) => ({
    fps,
    totalFrames,
    channelLabel: `${channelLabel}`,
    hostAccount: pl.hostAccount,
    cinematicUi: pl.cinematicUi || 'clean',
    captionTheme: pl.captionTheme || 'gold',
    shareNudge: shareNudgeLib.buildShareNudge({
      durationSec: totalFrames / Math.max(1, fps),
      nicheId,
      lang: effLang,
      topic,
      scenes: timedScenes
    }),
    castMap: pl.castMap,
    customBlueprints: pl.customBlueprints,
    scenes: pl.scenes
  });
  let inputProps = makeInputProps(plan);
  fs.writeFileSync(path.join(jobDir, 'world3d_plan.json'), JSON.stringify({ directorModel, ...plan }, null, 2), 'utf8');

  let sfxTrackPath = '';
  try {
    const sfxOut = path.join(jobDir, 'sfx_track.wav');
    const mixed = sfxSynthesizer.mixSfxCuesToWav({ cues: plan.sfxCues, totalDurationSec: totalFrames / fps, outWavPath: sfxOut });
    if (mixed.count > 0 && fs.existsSync(sfxOut)) sfxTrackPath = sfxOut;
  } catch {}

  console.log(`[world-3d] STEP 2: Bundling & Selecting World3DVideo (${totalFrames} frames)...`);
  const serveUrl = await getWorld3DBundle(bundler);
  let chosenGl = 'angle';
  let comp;
  try {
    comp = await renderer.selectComposition({
      serveUrl,
      id: 'World3DVideo',
      inputProps,
      browserExecutable,
      chromiumOptions: { gl: 'angle' },
      timeoutInMilliseconds: 120000
    });
  } catch {
    chosenGl = 'swiftshader';
    comp = await renderer.selectComposition({
      serveUrl,
      id: 'World3DVideo',
      inputProps,
      browserExecutable,
      chromiumOptions: { gl: 'swiftshader' },
      timeoutInMilliseconds: 120000
    });
  }

  const qaHistory = [];
  const dialogueLog = [];
  const localEnabled = Boolean(coder.isLocalLlmEnabled && coder.isLocalLlmEnabled());
  const canRunVisionQa = Boolean(enableVisionQa) && (mergedKeys.length > 0 || localEnabled);
  let bestPlan = JSON.parse(JSON.stringify(plan));
  let bestPreScore = -1;

  // Geçici ağ/503/timeout hatalarına karşı 3 denemeli dayanıklı QA çağrısı
  const callQaWithRetry = async (label, fn) => {
    const backoffs = [2500, 5000];
    let lastErr = null;
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        return await fn();
      } catch (err) {
        lastErr = err;
        const msg = String(err && err.message || err);
        const transient = /timeout|abort|503|429|UNAVAILABLE|overloaded|fetch failed|ECONNRESET/i.test(msg);
        if (attempt < 3 && transient) {
          const waitMs = backoffs[attempt - 1] || 5000;
          console.warn(`[world-3d] ${label} geçici hata (${msg.slice(0, 90)}) → ${waitMs / 1000}s sonra tekrar (${attempt}/3)...`);
          await new Promise((r) => setTimeout(r, waitMs));
          continue;
        }
        throw err;
      }
    }
    throw lastErr;
  };

  // Tek Süper Executive Direktör öz-onarım yardımcısı (Writer #1 aracı YOK — Direktör doğrudan kendi düzeltir!)
  const runSupremeDirectorSelfRepair = async ({ stageLabel, round, verdict, lockedApprovedScenes = null }) => {
    const changedSet = new Set();
    let patchPayload = {
      clearAllPhoneOverlays: Boolean(verdict.clearAllPhoneOverlays),
      castMapUpdates: verdict.castMapUpdates || null,
      upsertCustomBlueprints: verdict.upsertCustomBlueprints || null,
      patches: Array.isArray(verdict.patches) ? verdict.patches.slice() : []
    };

    const hasGlobalUpdates = Boolean(
      patchPayload.clearAllPhoneOverlays
      || (patchPayload.castMapUpdates && Object.keys(patchPayload.castMapUpdates).length)
      || (patchPayload.upsertCustomBlueprints && Object.keys(patchPayload.upsertCustomBlueprints).length)
    );

    if (lockedApprovedScenes && lockedApprovedScenes.size && !hasGlobalUpdates) {
      patchPayload.patches = patchPayload.patches.filter((p) => {
        const idx = Number(p && (p.sceneIndex != null ? p.sceneIndex : p.scene_index));
        return !Number.isInteger(idx) || !lockedApprovedScenes.has(idx);
      });
    }

    // Direktör < minQaScore verip 0 yama döndürdüyse doğrudan patch çıkarma çağrısı yap!
    if (!verdict.approved && patchPayload.patches.length === 0 && !hasGlobalUpdates && (mergedKeys.length > 0 || localEnabled)) {
      try {
        console.log(`[world-3d] Süper Direktör ${verdict.overallScore}/10 verip yama üretmedi → doğrudan patch çıkarma çağrısı yapılıyor (Tur ${round})...`);
        const extracted = await callQaWithRetry('DirectPatchExtract', () => extractDirectDirectorPatchesFallback({
          plan,
          timedScenes,
          verdict,
          topic,
          lang: effLang,
          apiKey: primaryKey,
          apiKeys: mergedKeys
        }));
        patchPayload = {
          clearAllPhoneOverlays: Boolean(extracted.clearAllPhoneOverlays),
          castMapUpdates: extracted.castMapUpdates,
          upsertCustomBlueprints: extracted.upsertCustomBlueprints,
          patches: extracted.patches
        };
      } catch (exErr) {
        console.warn(`[world-3d] Direct patch çıkarma atlandı: ${String(exErr && exErr.message || exErr).slice(0, 120)}`);
      }
    }

    dialogueLog.push({
      at: new Date().toISOString(),
      stage: stageLabel,
      round,
      from: 'supreme_director',
      score: verdict.overallScore,
      message: verdict.summary || verdict.messageToWriter || '',
      patchCount: patchPayload.patches.length,
      clearAllPhoneOverlays: Boolean(patchPayload.clearAllPhoneOverlays)
    });

    const hasAnyPatch = Boolean(
      patchPayload.patches.length
      || patchPayload.clearAllPhoneOverlays
      || (patchPayload.castMapUpdates && Object.keys(patchPayload.castMapUpdates).length)
      || (patchPayload.upsertCustomBlueprints && Object.keys(patchPayload.upsertCustomBlueprints).length)
    );
    if (hasAnyPatch) {
      const dPatched = applyWorld3DQaPatch(plan, patchPayload, { timedScenes, topic, nicheId, hostAccount });
      plan = dPatched.plan;
      for (const i of dPatched.patchedIndices) {
        if (plan.scenes[i]) validateWorld3DSceneGeometry(plan.scenes[i], plan.customBlueprints);
        changedSet.add(i);
      }
    }

    return Array.from(changedSet).sort((a, b) => a - b);
  };

  // STEP 2.5 (Katman 3A): Render öncesi hızlı keyframe Süper Direktör QA (onaylanan sahneler kilitlenir, sadece hatalılar yeniden render edilir!)
  if (canRunVisionQa && maxPreQaRounds > 0) {
    const qaDir = path.join(jobDir, 'qa_keyframes');
    fs.mkdirSync(qaDir, { recursive: true });
    const lockedApprovedScenes = new Set();
    let scenesToRender = plan.scenes.map((s) => s.index);

    for (let r = 1; r <= maxPreQaRounds; r++) {
      try {
        comp = syncCompProps(comp, inputProps);
        console.log(`[world-3d] QA Stage A (Tur ${r}/${maxPreQaRounds}): ${scenesToRender.length} sahne karesi render ediliyor (kilitli onaylı=${lockedApprovedScenes.size})...`);
        for (const sIdx of scenesToRender) {
          const ts = timedScenes[sIdx];
          if (!ts) continue;
          const midFrame = ts.startFrame + Math.floor(ts.durationFrames * 0.45);
          await renderer.renderStill({
            composition: comp,
            serveUrl,
            output: path.join(qaDir, `scene_${sIdx}.png`),
            frame: midFrame,
            inputProps,
            browserExecutable,
            chromiumOptions: { gl: chosenGl },
            timeoutInMilliseconds: 120000
          });
        }
        const entries = plan.scenes.map((s) => ({ sceneIndex: s.index, path: path.join(qaDir, `scene_${s.index}.png`) }));
        const audit = await callQaWithRetry('Stage A Vision QA', () => auditWorld3DKeyframesWithVision({
          plan,
          timedScenes,
          keyframeEntries: entries,
          topic,
          lang: effLang,
          minScore: minQaScore,
          apiKey: primaryKey,
          apiKeys: mergedKeys
        }));
        if (isRubberStampQaVerdict(audit, audit.model, { round: r, hadDeterministicRepairs })) {
          console.warn(`[world-3d] ⚠️ Rubber-stamp Stage A onayı reddedildi (${audit.model} · ${audit.overallScore}/10, yama yok) — Stage B MP4 denetimi zorlanıyor.`);
          audit.approved = false;
          audit.overallScore = Math.min(audit.overallScore, 7.5);
          audit.rubberStampRejected = true;
        }
        qaHistory.push({ stage: 'pre_keyframes', round: r, ...audit });
        console.log(`[world-3d] Süper Direktör Stage A Tur ${r}: ${audit.overallScore}/10 ${audit.approved ? '✅ ONAYLANDI' : '⚠️ DÜZELTİLİYOR'} (${audit.model})`);
        for (const sr of (audit.scenes || [])) {
          const si = Number(sr.sceneIndex != null ? sr.sceneIndex : sr.scene_index);
          const scScore = Number(sr.score) || 0;
          const scDefects = Array.isArray(sr.defects) ? sr.defects.join('; ').slice(0, 120) : '';
          console.log(`[world-3d]   Sahne ${si}: ${scScore}/10${scDefects ? ` — ${scDefects}` : ''}`);
          if (Number.isInteger(si) && scScore >= minQaScore && sr.pass !== false && !audit.rubberStampRejected) {
            lockedApprovedScenes.add(si);
          }
        }

        if (audit.overallScore >= bestPreScore) {
          bestPreScore = audit.overallScore;
          bestPlan = JSON.parse(JSON.stringify(plan));
        }
        if (audit.approved || r >= maxPreQaRounds) break;

        const revisedIndices = await runSupremeDirectorSelfRepair({
          stageLabel: 'pre_keyframes',
          round: r,
          verdict: audit,
          lockedApprovedScenes
        });
        if (!revisedIndices.length) {
          console.warn(`[world-3d] Stage A Tur ${r}: Direktör uygulanabilir yeni yama üretmedi — döngü sonlandırılıyor.`);
          break;
        }
        inputProps = makeInputProps(plan);
        comp = syncCompProps(comp, inputProps);
        scenesToRender = revisedIndices.filter((i) => !lockedApprovedScenes.has(i));
        if (!scenesToRender.length) scenesToRender = revisedIndices;
        console.log(`[world-3d] Süper Direktör öz-onarım uygulandı & comp.props senkronlandı → yeniden render: [${scenesToRender.join(', ')}]`);
      } catch (qaErr) {
        const msg = String(qaErr && qaErr.message || qaErr).slice(0, 180);
        qaHistory.push({ stage: 'pre_keyframes', round: r, error: msg, overallScore: 0, approved: false });
        console.warn(`[world-3d] QA Stage A Tur ${r} hatası (${msg.slice(0, 120)})`);
        if (r >= maxPreQaRounds) break;
      }
    }
    plan = bestPlan;
    inputProps = makeInputProps(plan);
    comp = syncCompProps(comp, inputProps);
    fs.writeFileSync(path.join(jobDir, 'world3d_plan.json'), JSON.stringify({ directorModel, ...plan }, null, 2), 'utf8');
  }

  // Stage B öncesi erken ret: Stage A turları sonunda hâlâ < 8/10 ise boşuna tam MP4 render etme!
  const preGateFloor = Math.max(7, minQaScore - 1);
  const skipStageBForEarlyReject = Boolean(
    canRunVisionQa && strictQaGate && maxPreQaRounds > 0 && bestPreScore > 0 && bestPreScore < preGateFloor
  );

  // STEP 3 + STEP 4 (Katman 3B): Full 1080x1920 MP4 Render → Süper Direktör Baştan Sona İzleme QA (9/10+)
  let qaScore = bestPreScore > 0 ? bestPreScore : 0;
  let qaApproved = false;
  let qaRounds = 0;
  const bestMp4Backup = path.join(jobDir, 'best_world3d.mp4');
  let bestFinalScore = -1;
  const maxRounds = skipStageBForEarlyReject ? 0 : (canRunVisionQa ? Math.max(1, maxFinalVideoRounds) : 1);

  if (skipStageBForEarlyReject) {
    console.warn(`[world-3d] ⛔ Erken ret: Stage A en iyi puan ${bestPreScore}/10 < ${preGateFloor}/10 — bozuk video MP4'e render edilmeyecek!`);
  }

  for (let vRound = 1; vRound <= maxRounds; vRound++) {
    qaRounds = vRound;
    comp = syncCompProps(comp, inputProps);
    console.log(`[world-3d] STEP 3 (Tur ${vRound}/${maxRounds}): Rendering Full 3D 1080x1920 MP4 (gl=${chosenGl})...`);
    await encodeWorld3DMp4({ renderer, comp, serveUrl, inputProps, browserExecutable, chosenGl, outputVideoPath, fps, jobDir, ffmpegBin });

    if (!canRunVisionQa) break;

    try {
      console.log(`[world-3d] STEP 4 (Tur ${vRound}/${maxRounds}): Süper Direktör videoyu baştan sona izliyor ve puanlıyor (hedef >= ${minQaScore}/10)...`);
      const watchRes = await callQaWithRetry('Stage B Video Watch QA', () => watchAndGradeRenderedWorld3DVideo({
        videoPath: outputVideoPath,
        plan,
        timedScenes,
        topic,
        lang: effLang,
        jobDir,
        round: vRound,
        minScore: minQaScore,
        ffmpegBin,
        apiKey: primaryKey,
        apiKeys: mergedKeys
      }));
      qaHistory.push({ stage: 'final_video_watch', round: vRound, ...watchRes });
      qaScore = watchRes.overallScore;
      console.log(`[world-3d] Süper Direktör Video İzleme QA Tur ${vRound} (${watchRes.mode} · ${watchRes.model}): ${watchRes.overallScore}/10 ${watchRes.approved ? '✅ ONAYLANDI!' : '⚠️ REVİZYON GEREKLİ'} — ${watchRes.summary.slice(0, 140)}`);

      if (watchRes.overallScore >= bestFinalScore) {
        bestFinalScore = watchRes.overallScore;
        fs.copyFileSync(outputVideoPath, bestMp4Backup);
      }

      if (watchRes.approved) {
        qaApproved = true;
        break;
      }

      if (vRound < maxRounds) {
        const revisedIndices = await runSupremeDirectorSelfRepair({
          stageLabel: 'final_video_watch',
          round: vRound,
          verdict: watchRes
        });
        if (!revisedIndices.length) break;
        inputProps = makeInputProps(plan);
        comp = syncCompProps(comp, inputProps);
        fs.writeFileSync(path.join(jobDir, 'world3d_plan.json'), JSON.stringify({ directorModel, ...plan }, null, 2), 'utf8');
        console.log(`[world-3d] Süper Direktör yaması uygulandı & comp.props senkronlandı (sahneler: [${revisedIndices.join(', ')}]) → yeniden render ediliyor...`);
      } else {
        break;
      }
    } catch (watchErr) {
      console.warn(`[world-3d] Gemini video izleme QA hatası (${String(watchErr && watchErr.message || watchErr).slice(0, 120)}).`);
      break;
    }
  }

  // En yüksek puanlı render edilmiş MP4'ü seç
  if (fs.existsSync(bestMp4Backup) && bestFinalScore > qaScore) {
    fs.copyFileSync(bestMp4Backup, outputVideoPath);
    qaScore = bestFinalScore;
  }

  const directorDialoguePath = path.join(jobDir, 'world3d_director_dialogue.json');
  fs.writeFileSync(directorDialoguePath, JSON.stringify({
    topic,
    lang: effLang,
    mode: 'supreme_executive_director',
    usedDedicatedDirectorKey: hasDedicatedDirectorKey,
    mergedKeyCount: mergedKeys.length,
    turns: dialogueLog
  }, null, 2), 'utf8');

  const rejected = Boolean(canRunVisionQa && strictQaGate && !qaApproved);
  const qaReportPath = path.join(jobDir, 'world3d_qa_report.json');
  fs.writeFileSync(qaReportPath, JSON.stringify({
    topic,
    lang: effLang,
    mode: 'supreme_executive_director',
    usedDedicatedDirectorKey: hasDedicatedDirectorKey,
    mergedKeyCount: mergedKeys.length,
    strictQaGate: Boolean(strictQaGate),
    minQaScore,
    qaScore,
    qaApproved,
    rejected,
    qaRounds,
    directorDialoguePath,
    history: qaHistory
  }, null, 2), 'utf8');

  // HARD >= 9/10 EXPORT GATE: Onaylanmayan video ASLA çıktıya veya yayına verilmez!
  if (rejected) {
    try { if (outputVideoPath && fs.existsSync(outputVideoPath)) fs.unlinkSync(outputVideoPath); } catch {}
    try { if (fs.existsSync(bestMp4Backup)) fs.unlinkSync(bestMp4Backup); } catch {}
    const qaRejectErr = new Error(`Süper Direktör kalite kapısı geçilmedi (${qaScore}/10 < ${minQaScore}/10). Video çıktıya verilmedi.`);
    qaRejectErr.code = 'DIRECTOR_QA_REJECTED';
    qaRejectErr.qaScore = qaScore;
    qaRejectErr.minQaScore = minQaScore;
    qaRejectErr.qaReportPath = qaReportPath;
    throw qaRejectErr;
  }

  // Final Stereo Sinema Müziği + Sidechain Ducking + SFX izini üret (tüm QA revizyonlarından sonra!)
  let cinemaScorePath = '';
  try {
    const scoreOut = path.join(jobDir, 'cinema_score.wav');
    const scoreRes = cinemaScoreEngine.renderCinemaScoreWav({
      timedScenes: plan.scenes.map((sc) => ({
        startSec: Number(((sc.startFrame || 0) / fps).toFixed(3)),
        words: Array.isArray(sc.words) ? sc.words : []
      })),
      totalDurationSec: totalFrames / fps,
      musicMood: plan.musicMood || cinemaScoreEngine.pickMusicMoodForNicheAndTopic(nicheId, topic),
      sfxEvents: plan.sfxCues || [],
      outWavPath: scoreOut,
      hasVoice: true
    });
    if (scoreRes && scoreRes.ok && fs.existsSync(scoreOut)) {
      cinemaScorePath = scoreOut;
      console.log(`[world-3d] Stereo Sinema Müziği hazır (mood=${scoreRes.musicMood}, sfx=${scoreRes.sfxCount}, sidechain-ducked)`);
    }
  } catch (scErr) {
    console.warn(`[world-3d] Sinema müziği sentezi atlandı: ${String(scErr && scErr.message || scErr).slice(0, 100)}`);
  }

  return {
    outputVideoPath,
    sfxTrackPath,
    cinemaScorePath,
    musicMood: plan.musicMood || '',
    directorModel,
    usedDedicatedDirectorKey: hasDedicatedDirectorKey,
    directorDialoguePath,
    totalFrames,
    durationSec: Number((totalFrames / fps).toFixed(2)),
    sfxCount: plan.sfxCues.length,
    qaScore,
    qaApproved,
    qaRounds,
    qaReportPath,
    plan
  };
}

module.exports = {
  ACCOUNT_MASCOT_LIST,
  NICHE_WORLD_POOLS,
  GROUNDED_PROP_IDS,
  TABLETOP_PROP_IDS,
  INDOOR_WORLD_IDS,
  OUTDOOR_ONLY_PROP_IDS,
  PROP_MAX_SCALE_ANCHORED,
  PROP_MAX_SCALE_FLOATING,
  WORLD_OBSTACLES_3D,
  WORLD_SURFACES_3D,
  WORLD_SEATS_3D,
  HOLOGRAPHIC_CAPABLE_PROP_IDS,
  HELD_ITEM_PROP_FAMILIES,
  PROP_FOOTPRINTS_3D,
  STAMP_FLOATING_PROP_IDS,
  SET_DRESSING_MODULES,
  WORLD_COMPATIBLE_SET_DRESSING,
  VALID_SKY_MOODS,
  PERIOD_BLOCKED_SET_DRESSING,
  MODERN_PROP_FALLBACK_BLOCK,
  isHistoricalOrFolkTopic,
  hasExplicitPhoneCue,
  mergeDirectorAndWriterKeys,
  pickAutoSetDressing,
  derivePhoneScreenSpec,
  synthesizeSceneBeats3D,
  sanitizeTopBanner,
  syncCompProps,
  computeStoryRotationY,
  hasDirectDialogueCue,
  extractSceneSurfaces3D,
  extractSceneSeats3D,
  enforceGravityAndSurfaces3D,
  resolveSceneCollisions3D,
  resolvePropPlacements3D,
  validateWorld3DSceneGeometry,
  applyWorld3DQaPatch,
  evaluateQaVerdict,
  isRubberStampQaVerdict,
  reviseWorld3DScenesWithWriter,
  auditWorld3DKeyframesWithVision,
  watchAndGradeRenderedWorld3DVideo,
  bindUniversalNarrationEntities,
  buildEngineCapabilityManual,
  inferCustomEnvFromWorldHint,
  sanitizeCustomEnv,
  guessWorld3DFromText,
  guessProp3DFromText,
  sanitizeWorld3DPlan,
  planWorld3DFilm,
  generateSingleCustomBlueprint,
  renderWorld3DFilm
};
