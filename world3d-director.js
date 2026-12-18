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
const remotionRenderer = require('./remotion-renderer');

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
  myths: ['ancient_arena_3d', 'great_wall_mountains_3d', 'stormy_skyline_3d', 'science_lab_3d', 'museum_gallery_3d', 'cottage_fireplace_3d', 'modern_studio_3d'],
  chaos: ['office_boardroom_3d', 'cafe_interior_3d', 'dining_room_3d', 'cozy_living_room_3d', 'city_street_park_3d', 'split_comparison_stage_3d', 'modern_studio_3d'],
  therapy: ['brain_neural_tunnel_3d', 'ocean_abyss_3d', 'space_cosmos_3d', 'bedroom_night_3d', 'forest_meadow_3d', 'cozy_living_room_3d', 'modern_studio_3d'],
  origins: ['historic_workshop_3d', 'airplane_cabin_3d', 'factory_floor_3d', 'time_tunnel_3d', 'village_path_exterior_3d', 'cottage_fireplace_3d', 'museum_gallery_3d'],
  whatif: ['dining_room_3d', 'apartment_curb_3d', 'cozy_living_room_3d', 'luxury_mansion_3d', 'village_path_exterior_3d', 'cottage_fireplace_3d', 'rooftop_hero_3d', 'football_stadium_3d', 'hospital_room_3d', 'bank_vault_3d', 'office_boardroom_3d']
});

const VALID_VFX = new Set(['none', 'floating_dust', 'sunbeams', 'neural_pulses', 'sparks', 'bubbles', 'lightning_storm', 'money_rain', 'confetti']);
const VALID_POSES = new Set([
  'neutral', 'explain', 'point_up', 'point_target', 'shock', 'defensive', 'thinking', 'wave', 'hold_phone',
  'place_on_table', 'hand_over', 'pick_up', 'stir_pot', 'sit', 'guard_stance', 'open_door', 'ride_horse'
]);
const VALID_EXPRESSIONS = new Set(['neutral', 'happy', 'shocked', 'worried', 'curious', 'angry']);
const VALID_HELD_ITEMS = new Set(['none', 'briefcase', 'paper', 'ladle', 'lantern', 'cup', 'bag']);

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

const WORLD_OBSTACLES_3D = Object.freeze({
  office_boardroom_3d: [{ cx: 0, cz: -1.7, halfW: 2.25, halfD: 0.68, kind: 'desk' }],
  cozy_living_room_3d: [{ cx: 0, cz: -2.0, halfW: 2.15, halfD: 0.65, kind: 'sofa' }],
  cafe_interior_3d: [{ cx: 0, cz: -2.1, halfW: 2.75, halfD: 0.56, kind: 'counter' }],
  science_lab_3d: [{ cx: 0, cz: -2.1, halfW: 2.95, halfD: 0.56, kind: 'bench' }],
  museum_gallery_3d: [{ cx: 0, cz: -0.4, halfW: 0.64, halfD: 0.64, kind: 'pedestal' }],
  hospital_room_3d: [{ cx: 0, cz: -2.0, halfW: 1.75, halfD: 0.86, kind: 'bed' }],
  bedroom_night_3d: [{ cx: 0, cz: -2.0, halfW: 1.75, halfD: 0.96, kind: 'bed' }],
  historic_workshop_3d: [{ cx: 0, cz: -2.0, halfW: 2.65, halfD: 0.62, kind: 'workbench' }],
  airplane_cabin_3d: [{ cx: 0, cz: -1.8, halfW: 2.25, halfD: 0.52, kind: 'seats' }],
  factory_floor_3d: [{ cx: 0, cz: -2.0, halfW: 3.6, halfD: 0.62, kind: 'conveyor' }]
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

function resolveSceneCollisions3D(actors = [], props = [], worldId = '', customBlueprints = {}) {
  if (!Array.isArray(actors) || !actors.length) return [];
  const ACTOR_RADIUS = 0.34;
  const MIN_ACTOR_DIST = 0.76;
  const boxes = buildObstacleBoxes3D(props, worldId, customBlueprints);

  // 1) Push start position & moveTo cleanly outside solid furniture/vehicle/doorway AABBs
  const resolved = actors.map((act) => {
    const pos = pushPointOutsideBoxes(act.position || [0, 0, 0.35], boxes, ACTOR_RADIUS);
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

  // 2) Relax actor-to-actor separation (4 iterations) for start position and moveTo
  const separatePass = (getPt, setPt) => {
    for (let iter = 0; iter < 4; iter++) {
      for (let i = 0; i < resolved.length; i++) {
        const pi = getPt(resolved[i]);
        if (!pi) continue;
        for (let j = i + 1; j < resolved.length; j++) {
          const pj = getPt(resolved[j]);
          if (!pj) continue;
          let dx = pj[0] - pi[0];
          let dz = pj[2] - pi[2];
          let dist = Math.hypot(dx, dz);
          if (dist < MIN_ACTOR_DIST) {
            if (dist < 0.001) {
              dx = 1;
              dz = 0;
              dist = 1;
            }
            const push = (MIN_ACTOR_DIST - dist) * 0.52;
            const nx = dx / dist;
            const nz = dz / dist;
            setPt(resolved[i], pushPointOutsideBoxes([pi[0] - nx * push, 0, pi[2] - nz * push], boxes, ACTOR_RADIUS));
            setPt(resolved[j], pushPointOutsideBoxes([pj[0] + nx * push, 0, pj[2] + nz * push], boxes, ACTOR_RADIUS));
          }
        }
      }
    }
  };

  separatePass((a) => a.position, (a, pt) => { a.position = pt; });
  separatePass((a) => a.moveTo, (a, pt) => { a.moveTo = pt; });

  return resolved;
}

const UNIVERSAL_PROP_RULES = [
  { re: /\b(luxury car|gleaming car|sedan|limo|limousine)\b|lüks araba|siyah araba|makam arac/i, id: 'luxury_sedan_3d', ground: true, scale: 1.0, pos: [0.48, 0, -0.78], rotY: -0.26, animAction: 'door_open' },
  { re: /\b(sports car|supercar|ferrari|lamborghini)\b|spor araba|süper araba/i, id: 'luxury_sports_car_3d', ground: true, scale: 1.0, pos: [0.65, 0, -0.82], rotY: -0.28 },
  { re: /\b(rusty car|old car|beat-up car|broken car)\b|eski araba|paslı araba|hurda araba/i, id: 'old_rusty_car_3d', ground: true, scale: 0.94, pos: [0.58, 0, -0.92], rotY: -0.18 },
  { re: /\b(horse|stallion|mare|saddle|dismount)\b|atını|atından|atıyla|\bat\b/i, id: 'horse_3d', ground: true, scale: 1.0, pos: [-0.88, 0, -0.52], rotY: 0.34, animAction: 'trot_in' },
  { re: /\b(ship|boat|vessel|sail|viking ship)\b|gemi|tekne|yelkenli/i, id: 'ship_sailing_3d', ground: false, scale: 0.95, pos: [0.62, 1.72, -0.55] },
  { re: /\b(airplane|plane|jet|flight|aircraft|pinhole)\b|uçak|kabin/i, id: 'airplane_window_pinhole_3d', ground: false, scale: 0.95, pos: [0.62, 1.72, -0.45] },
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
  { re: /\b(phone|smartphone|notification|text message|alert)\b|telefon|bildirim|mesaj/i, id: 'smartphone_alert', tabletop: true, scale: 0.92, pos: [0.58, 1.65, -0.25] },
  { re: /\b(clock|alarm|countdown|midnight)\b|saat|zamanlayıcı/i, id: 'clock_floating', ground: false, scale: 0.92, pos: [0.64, 1.85, -0.35] },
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

function bindUniversalNarrationEntities({ sceneText = '', worldId = '', actors = [], props = [], castMap = {}, hasTableInScene = false, validPropIds = null, customBlueprints = {} }) {
  const s = String(sceneText || '');
  const nextProps = Array.isArray(props) ? props.slice() : [];
  const nextActors = Array.isArray(actors) ? actors.slice() : [];
  const hasDeskInWorld = worldId === 'office_boardroom_3d' || worldId === 'cafe_interior_3d' || worldId === 'science_lab_3d' || worldId === 'historic_workshop_3d';
  const anchorTable = hasTableInScene || hasDeskInWorld;

  // 1) Guarantee mentioned vehicles, furniture, and key story props exist
  const hasCustom = nextProps.some((p) => p && p.id === 'custom');
  for (const rule of UNIVERSAL_PROP_RULES) {
    if (nextProps.length >= 6) break;
    if (!rule.re.test(s)) continue;
    if (validPropIds && !validPropIds.has(rule.id)) continue;
    const alreadyExists = nextProps.some((p) => p && p.id === rule.id);
    // Avoid duplicating a similar vehicle/car prop if Gemini already put another car
    const carGroup = new Set(['luxury_sedan_3d', 'luxury_sports_car_3d', 'old_rusty_car_3d']);
    const similarCarExists = carGroup.has(rule.id) && nextProps.some((p) => p && carGroup.has(p.id));
    if (alreadyExists || similarCarExists) continue;
    // Skip spawning a duplicate wooden doorway inside dining_room_3d (already has built-in doorway arch!)
    if (rule.id === 'wooden_doorway_3d' && worldId === 'dining_room_3d') continue;
    // Skip adding a generic floating prop if Gemini already authored a custom blueprint specifically for this scene
    if (!rule.ground && !rule.tabletop && hasCustom && nextProps.length >= 2) continue;

    const pos = rule.pos.slice();
    let propScale = rule.scale || 0.95;
    if (rule.ground) pos[1] = 0;
    else if (rule.tabletop && anchorTable) {
      if (rule.id === 'coffee_cup_steam') propScale = 0.42;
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
      placement: rule.ground ? 'ground' : (rule.tabletop && anchorTable ? 'tabletop' : 'floating'),
      scale: propScale
    });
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

function normalizeCastTraits(raw = {}, idx = 0) {
  const norm = directorEngine.normalizeCastCharacter(raw || {}, idx);
  if (!raw || !raw.headwear || raw.headwear === 'none') {
    norm.headwear = 'none';
  } else if (String(raw.headwear).toLowerCase() === 'headscarf') {
    norm.headwear = 'headscarf';
    if (raw.headwearColor) norm.headwearColor = String(raw.headwearColor);
  }
  if (raw && String(raw.glasses || '').toLowerCase() === 'sunglasses') {
    norm.glasses = 'sunglasses';
  }
  if (raw && String(raw.outfit || '').toLowerCase() === 'apron') {
    norm.outfit = 'apron';
  }
  if (raw && (raw.ageRole === 'elder' || raw.ageRole === 'child' || raw.ageRole === 'adult')) {
    norm.ageRole = raw.ageRole;
    if (raw.ageRole === 'elder' && (!raw.hairColor || raw.hairColor === '#2B1F1B')) {
      norm.hairColor = '#D1D5DB';
    }
  }
  return norm;
}

function guessWorld3DFromText(text, nicheId = 'chaos', fallbackIdx = 0) {
  const s = String(text || '').toLowerCase();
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

function guessProp3DFromText(text, fallbackIdx = 0) {
  const s = String(text || '').toLowerCase();
  if (/briefcase|siyah çanta|çanta/.test(s)) return 'black_briefcase_3d';
  if (/deed|bank statement|statement|tapu|döküm/.test(s)) return 'bank_deeds_papers_3d';
  if (/luxury car|gleaming car|sedan|limo|lüks araba/.test(s)) return 'luxury_sedan_3d';
  if (/rusty car|old car|eski araba/.test(s)) return 'old_rusty_car_3d';
  if (/horse|rider|saddle|atından|atını| at /.test(s)) return 'horse_3d';
  if (/fireplace|hearth|şömine/.test(s)) return 'fireplace_hearth_3d';
  if (/cooking|stew|soup|pot|yemek hazırl|tencere|çorba/.test(s)) return 'cooking_pot_stove_3d';
  if (/dining table|family table|masa/.test(s)) return 'dining_table_set_3d';
  if (/grocery|coupon|supermarket|market|indirim/.test(s)) return 'grocery_shelf_coupons_3d';
  if (/great wall|çin seddi/.test(s)) return 'great_wall_section_3d';
  if (/viking|helmet|miğfer/.test(s)) return 'viking_helmet_3d';
  if (/airplane|window|pinhole|uçak|delik/.test(s)) return 'airplane_window_pinhole_3d';
  if (/whale|balina/.test(s)) return 'whale_3d';
  if (/beanie|pompon|ponpon|bere/.test(s)) return 'beanie_pompom_3d';
  if (/goldfish|japon balığı/.test(s)) return 'goldfish_bowl_3d';
  if (/taste|tongue|tat|dil/.test(s)) return 'tongue_taste_map_3d';
  if (/lightning|thunder|tower|yıldırım/.test(s)) return 'lightning_rod_tower';
  if (/brain|mind|neuron|memory|beyin/.test(s)) return 'glowing_brain';
  if (/shield|protect|kalkan/.test(s)) return 'shield_metallic';
  if (/coffee|espresso|kahve/.test(s)) return 'coffee_cup_steam';
  if (/money|dollar|million|cash|para|milyon|bank/.test(s)) return 'cash_stack_3d';
  if (/phone|alert|notification|text|telefon|bildirim/.test(s)) return 'smartphone_alert';
  if (/clock|minute|second|saat|saniye/.test(s)) return 'clock_floating';
  if (/heart|pulse|kalp/.test(s)) return 'heart_pulsing_3d';
  if (/dna|gene/.test(s)) return 'dna_helix_3d';
  if (/earth|world|dünya/.test(s)) return 'earth_globe_3d';
  if (/football|soccer|futbol/.test(s)) return 'football_ball_3d';
  if (/trophy|win|kupa/.test(s)) return 'trophy_gold_3d';
  if (/rocket|space|roket|uzay/.test(s)) return 'rocket_3d';
  if (/alien|ufo|uzaylı/.test(s)) return 'ufo_saucer_3d';
  if (/spider|hero|mask|kahraman/.test(s)) return 'superhero_mask_3d';
  if (/scale|balance|fair|terazi/.test(s)) return 'scale_balance_3d';
  if (/speak|voice|loud|say|megafon/.test(s)) return 'megaphone_3d';
  if (/thought|read mind|düşünce/.test(s)) return 'thought_cloud_3d';
  if (/sleep|tired|uyku/.test(s)) return 'sleep_zzz_3d';
  if (/wall|defens|attack|asking why|why did|duvar|savunma/.test(s)) return 'defense_brick_wall';

  const cat = world3dCatalog.getCatalog().props;
  return (cat[Math.abs(fallbackIdx) % cat.length] || {}).id || 'lightbulb_glow';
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
  const pid = String(rawProp.id || '').trim();
  const cKey = rawProp.customKey ? world3dCatalog.sanitizeBlueprintId(rawProp.customKey) : '';
  const customBp = cKey ? customBlueprints[cKey] : null;
  const isCustom = pid === 'custom' && Boolean(customBp);
  if (!isCustom && !validPropIds.has(pid)) return null;

  const bpPlace = customBp && customBp.placement ? String(customBp.placement).toLowerCase() : '';
  const reqPlace = String(rawProp.placement || bpPlace || '').toLowerCase();
  const isGround = GROUNDED_PROP_IDS.has(pid) || reqPlace === 'ground';
  const isTabletop = !isGround && (TABLETOP_PROP_IDS.has(pid) || reqPlace === 'tabletop');
  const placement = isGround ? 'ground' : (isTabletop ? 'tabletop' : (reqPlace || 'floating'));

  const defPos = isGround
    ? [0, 0, -0.35]
    : (isTabletop && hasTableInScene ? [0, 0.90, -0.05] : [0.55 - (idx % 2) * 0.25, 1.82, -0.25]);
  const pos = normalizeVec3(rawProp.position, defPos);
  if (isGround) pos[1] = 0;
  else if (isTabletop && hasTableInScene) pos[1] = Math.max(0.86, Math.min(1.05, pos[1] || 0.90));

  let moveTo = null;
  if (Array.isArray(rawProp.moveTo) && rawProp.moveTo.length >= 3) {
    moveTo = normalizeVec3(rawProp.moveTo, pos);
    if (isGround) moveTo[1] = 0;
    else if (isTabletop && hasTableInScene) moveTo[1] = Math.max(0.86, Math.min(1.05, moveTo[1] || 0.90));
  }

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
    scale: Math.max(0.55, Math.min(1.35, Number(rawProp.scale) || 1.0))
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
  // 2) Sabah kapı önü / 2 koruma / Lüks araba (araba engelsiz orta-arka planda!)
  else if (/(bodyguard|luxury car|gleaming.*car|outside your apartment|koruma|lüks araba|apartman)/.test(s)) {
    suggestedWorld = 'apartment_curb_3d';
    autoProps.push({
      id: 'luxury_sedan_3d',
      position: [0.22, 0, -1.35],
      rotationY: -0.22,
      placement: 'ground',
      animAction: 'door_open',
      scale: 1.05
    });
    if (!castMap.DAD) {
      castMap.DAD = normalizeCastTraits({ outfit: 'suit', topColor: '#1E293B', hairStyle: 'short', hairColor: '#64748B', glasses: 'round' }, 1);
    }
    if (!castMap.BODYGUARD_1) {
      castMap.BODYGUARD_1 = normalizeCastTraits({ outfit: 'suit', topColor: '#0F172A', hairStyle: 'buzz', glasses: 'sunglasses', accentColor: '#E2E8F0' }, 2);
    }
    if (!castMap.BODYGUARD_2) {
      castMap.BODYGUARD_2 = normalizeCastTraits({ outfit: 'suit', topColor: '#0F172A', hairStyle: 'short', glasses: 'sunglasses', accentColor: '#E2E8F0' }, 3);
    }
    autoActors.push(
      { isHost: true, castId: 'host', position: [-1.42, 0, 0.45], rotationY: 0.34, pose: 'shock', expression: 'shocked', talking: false },
      { isHost: false, castId: 'DAD', position: [-0.66, 0, 0.12], rotationY: 0.28, pose: 'explain', expression: 'happy', talking: false },
      { isHost: false, castId: 'BODYGUARD_1', position: [1.38, 0, -0.02], rotationY: -0.45, pose: 'open_door', expression: 'neutral', talking: false },
      { isHost: false, castId: 'BODYGUARD_2', position: [1.62, 0, 0.72], rotationY: -0.35, pose: 'guard_stance', expression: 'neutral', talking: false }
    );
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
  const nicheId = String(opts.nicheId || 'chaos');
  const hostAccount = String(opts.hostAccount || 'EPOCH').trim().split(/\s+/)[0].toUpperCase() || 'EPOCH';
  const timedScenes = Array.isArray(opts.timedScenes) ? opts.timedScenes : [];
  const blueprintsDir = opts.blueprintsDir || world3dCatalog.BLUEPRINTS_DIR;
  const allowMoney = isMoneyTopic(topic);

  // 1) Cast Map (tüm hikâye yan karakterleri: baba, anne, koruma, teyze vb.)
  const rawCast = (rawPlan.castMap && typeof rawPlan.castMap === 'object') ? rawPlan.castMap : {};
  const castMap = {};
  Object.keys(rawCast).forEach((k, idx) => {
    castMap[k] = normalizeCastTraits(rawCast[k], idx);
  });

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
    const sceneText = `${ts.text || ts.spokenText || ''} ${ts.visualHint || ''}`.trim();
    const combined = `${topic} ${sceneText}`;
    const sceneHasDialogue = hasDirectDialogueCue(sceneText);

    const hasRawActors = Array.isArray(raw.actors) && raw.actors.length > 0;
    const hasRawProps = (Array.isArray(raw.props) && raw.props.length > 0) || Boolean(raw.heroProp && raw.heroProp.id);

    // Hikâye koreografi yardımcısı: somut sahne eylemleri ve karakterleri eksik kalırsa otomatik doldur
    const choreo = buildNarrativeAutoChoreography({
      text: sceneText,
      worldId: validWorldIds.has(raw.worldId) ? raw.worldId : guessWorld3DFromText(sceneText, nicheId, idx),
      hasRawActors,
      hasRawProps,
      castMap,
      allowMoney
    });

    // Dünya seçimi: Aynı odada devam eden sahne (ör. aynı yemek odasında yakınlaşma) en fazla 2 ardışık sahne olabilir
    let worldId = validWorldIds.has(raw.worldId) ? raw.worldId : (choreo.suggestedWorld || guessWorld3DFromText(sceneText || combined, nicheId, idx));
    if (choreo.props && choreo.props.length && choreo.suggestedWorld && !validWorldIds.has(raw.worldId)) {
      worldId = choreo.suggestedWorld;
    }
    if (worldId === prevWorldId) {
      sameWorldRun += 1;
      const allowSameRoom = sameWorldRun <= 1 && (Boolean(raw.sameLocationContinuation) || worldId === 'dining_room_3d' || worldId === 'cottage_fireplace_3d');
      if (!allowSameRoom) {
        const alt = guessWorld3DFromText(ts.text || '', nicheId, idx + 2);
        worldId = alt !== prevWorldId
          ? alt
          : (cat.worlds.find((w) => w.id !== prevWorldId && w.id !== 'modern_studio_3d') || cat.worlds[0]).id;
        sameWorldRun = 0;
      }
    } else {
      sameWorldRun = 0;
    }
    prevWorldId = worldId;
    const wMeta = world3dCatalog.getWorldMeta(worldId);
    const anchors = (wMeta && wMeta.anchors) || {};

    // VFX: Sadece gerçekten para yağmuru tarif edildiğinde money_rain kullan!
    let vfx = VALID_VFX.has(raw.vfx) ? raw.vfx : guessVfxFromWorld(worldId, sceneText, allowMoney);
    if (vfx === 'money_rain' && !explicitMoneyRainCue(sceneText) && !explicitMoneyRainCue(topic)) {
      vfx = guessVfxFromWorld(worldId, sceneText, false);
    }

    // Aktörler (1-4 karakter: ham Gemini + otomatik hikâye kadrosu birleşimi, çakışmasız)
    const chosenRawActors = (hasRawActors && raw.actors.length >= 2)
      ? raw.actors.slice(0, 4)
      : (choreo.actors && choreo.actors.length ? choreo.actors.slice(0, 4) : (hasRawActors ? raw.actors.slice(0, 4) : [{ isHost: true, pose: idx === 0 ? 'explain' : 'neutral', expression: 'curious' }]));

    const actorCount = chosenRawActors.length;
    let dialogueAssigned = false;
    const rawActorsSanitized = chosenRawActors.map((a, aIdx) => {
      const isHost = a.isHost !== false && (!a.castId || a.castId === 'host' || a.castId === hostAccount);
      const castId = isHost ? 'host' : String(a.castId || `GUEST_${aIdx + 1}`);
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
      const pos = Array.isArray(a.position) && a.position.length >= 3 ? normalizeVec3(a.position, defPos) : defPos;
      pos[1] = 0; // Aktör ayak tabanı her zaman yerde (y = 0)
      let moveTo = null;
      if (Array.isArray(a.moveTo) && a.moveTo.length >= 3) {
        moveTo = normalizeVec3(a.moveTo, pos);
        moveTo[1] = 0;
      }

      // Katı Konuşma Kapısı: Anlatım (off-screen voiceover) sırasında ağızlar KAPALI kalır!
      let isTalking = false;
      if (Boolean(a.forceTalking) && !dialogueAssigned) {
        isTalking = true;
        dialogueAssigned = true;
      } else if (!dialogueAssigned && sceneHasDialogue && (a.talking === true || a.speaks === true)) {
        isTalking = true;
        dialogueAssigned = true;
      }

      const defRot = actorCount === 1 ? 0.18 : (pos[0] < -0.1 ? 0.28 : (pos[0] > 0.1 ? -0.28 : 0.04));
      return {
        isHost,
        castId,
        position: pos,
        moveTo,
        moveWindow: Array.isArray(a.moveWindow) && a.moveWindow.length >= 2 ? a.moveWindow : [0, 0.55],
        rotationY: Number.isFinite(Number(a.rotationY)) ? Number(a.rotationY) : defRot,
        toRotationY: a.toRotationY != null && Number.isFinite(Number(a.toRotationY)) ? Number(a.toRotationY) : null,
        headTurnY: a.headTurnY != null && Number.isFinite(Number(a.headTurnY)) ? Number(a.headTurnY) : null,
        pose: VALID_POSES.has(a.pose) ? a.pose : (aIdx === 0 ? 'explain' : 'neutral'),
        expression: VALID_EXPRESSIONS.has(a.expression) ? a.expression : 'curious',
        talking: isTalking,
        walk: Boolean(a.walk),
        heldItem: VALID_HELD_ITEMS.has(a.heldItem) ? a.heldItem : 'none',
        ageRole: (a.ageRole === 'elder' || a.ageRole === 'child') ? a.ageRole : null,
        phoneText: String(a.phoneText || '').slice(0, 28)
      };
    });

    // Proplar (props[] + geriye uyumlu heroProp; yere basan nesneler kesinlikle y=0!)
    const rawPropInputs = [];
    if (Array.isArray(raw.props) && raw.props.length) {
      raw.props.forEach((p) => rawPropInputs.push(p));
    } else if (raw.heroProp && typeof raw.heroProp === 'object') {
      rawPropInputs.push(raw.heroProp);
    }
    if (choreo.props && choreo.props.length) {
      choreo.props.forEach((cpProp) => {
        if (!rawPropInputs.some((rp) => rp && rp.id === cpProp.id)) {
          rawPropInputs.push(cpProp);
        }
      });
    }

    const hasTableInScene = rawPropInputs.some((rp) => rp && rp.id === 'dining_table_set_3d');
    const rawPropsSanitized = [];
    rawPropInputs.slice(0, 6).forEach((rp, rpIdx) => {
      const cleanP = sanitizePropEntry(rp, validPropIds, customBlueprints, hasTableInScene, rpIdx);
      if (cleanP) rawPropsSanitized.push(cleanP);
    });

    // Evrensel Anlatı-Nesne/Karakter/Eylem Bağlayıcısı (TÜM nişlerde TR & EN çalışır)
    const bound = bindUniversalNarrationEntities({
      sceneText,
      worldId,
      actors: rawActorsSanitized,
      props: rawPropsSanitized,
      castMap,
      hasTableInScene,
      validPropIds,
      customBlueprints
    });
    const props = bound.props;

    if (!props.length) {
      const fallbackId = guessProp3DFromText(sceneText || combined, idx);
      const fallbackClean = sanitizePropEntry({
        id: fallbackId,
        position: GROUNDED_PROP_IDS.has(fallbackId)
          ? [0.4, 0, -0.85]
          : [bound.actors.length >= 2 ? 0 : 0.55, 1.82, -0.25],
        scale: 0.95
      }, validPropIds, customBlueprints, hasTableInScene, 0);
      if (fallbackClean) props.push(fallbackClean);
    }

    // Çift eşya engelleme & El-Obje hareket senkronu
    const movingTableProp = props.find((pr) => pr.placement === 'tabletop' && Array.isArray(pr.moveTo));
    const heldDuplicateMap = {
      black_briefcase_3d: 'briefcase',
      bank_deeds_papers_3d: 'paper',
      coffee_cup_steam: 'cup'
    };
    const syncedActors = bound.actors.map((act) => {
      let nextHeld = act.heldItem;
      if (act.pose === 'place_on_table' && movingTableProp) {
        if (heldDuplicateMap[movingTableProp.id] === nextHeld || nextHeld === 'briefcase') {
          nextHeld = 'none';
        }
        movingTableProp.moveWindow = [0.04, 0.48];
      } else if (act.pose === 'hand_over' && movingTableProp && heldDuplicateMap[movingTableProp.id] === nextHeld) {
        nextHeld = 'none';
        movingTableProp.moveWindow = [0.06, 0.52];
      }
      return { ...act, heldItem: nextHeld };
    });

    // Global 3D Çarpışma Önleme (masa/sandalye/araba/kapı/duvar içine spawn & geçme yasağı!)
    const collidedActors = resolveSceneCollisions3D(syncedActors, props, worldId, customBlueprints);

    // Otomatik bakış açısı (headTurnY): aksiyon propuna veya partnere hafif dönüş
    const focusProp = props.find((pr) => pr.id !== 'dining_table_set_3d') || props[0] || null;
    const actors = collidedActors.map((act, aIdx) => {
      if (act.headTurnY != null && Number.isFinite(act.headTurnY)) return act;
      const targetPt = (focusProp && Array.isArray(focusProp.position))
        ? focusProp.position
        : (collidedActors.length >= 2 ? collidedActors[(aIdx + 1) % collidedActors.length].position : null);
      let turn = 0;
      if (targetPt) {
        const dx = (Number(targetPt[0]) || 0) - act.position[0];
        const rawAngle = Math.max(-0.32, Math.min(0.32, dx * 0.22 - act.rotationY * 0.35));
        turn = Number(rawAngle.toFixed(2));
      }
      return { ...act, headTurnY: turn };
    });

    const heroProp = props[0] || null;

    // Kamera & Portal Dalışları
    const rawCam = (raw.camera && typeof raw.camera === 'object') ? raw.camera : {};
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
      : ((worldId === 'modern_studio_3d' || worldId === 'science_lab_3d')
        ? { badge: idx === timedScenes.length - 1 ? 'TAKEAWAY' : 'INSIGHT', title: String(ts.text || topic).split(/\s+/).slice(0, 4).join(' ').toUpperCase(), subtitle: '' }
        : null);

    return {
      index: idx,
      startFrame: Number(ts.startFrame) || 0,
      durationFrames: Math.max(24, Number(ts.durationFrames) || 90),
      worldId,
      vfx,
      topBanner: raw.topBanner ? String(raw.topBanner).slice(0, 32) : (idx === timedScenes.length - 1 ? 'SHARE YOUR THOUGHTS' : ''),
      portalTarget: (anchors.portalTarget && Array.isArray(anchors.portalTarget))
        ? anchors.portalTarget
        : [actors[0].position[0], 1.72, actors[0].position[2]],
      camera: {
        move,
        enterPortal,
        exitPortal,
        shakeAtSec: Number.isFinite(Number(rawCam.shakeAtSec)) ? Number(rawCam.shakeAtSec) : (vfx === 'lightning_storm' ? 0.5 : null),
        shakeIntensity: Number.isFinite(Number(rawCam.shakeIntensity)) ? Number(rawCam.shakeIntensity) : 1.0
      },
      board,
      actors,
      props,
      heroProp,
      words: Array.isArray(ts.words) ? ts.words : []
    };
  });

  // Sahne bazlı SFX izleri
  const sfxCues = [];
  scenes.forEach((sc, idx) => {
    const startSec = Number((sc.startFrame / 30).toFixed(3));
    if (idx > 0) {
      const prevDive = scenes[idx - 1].camera && scenes[idx - 1].camera.exitPortal;
      sfxCues.push({
        name: /dive_/.test(String(prevDive)) ? 'swish_up' : 'whoosh',
        atSec: startSec,
        volume: 0.28
      });
    }
    if (sc.vfx === 'lightning_storm') sfxCues.push({ name: 'thunder', atSec: Number((startSec + 0.45).toFixed(3)), volume: 0.32 });
    if (sc.heroProp && sc.heroProp.id === 'lightbulb_glow') sfxCues.push({ name: 'ding', atSec: Number((startSec + 0.2).toFixed(3)), volume: 0.22 });
    if (sc.heroProp && sc.heroProp.id === 'defense_brick_wall') sfxCues.push({ name: 'boom', atSec: Number((startSec + 0.3).toFixed(3)), volume: 0.25 });
  });

  return {
    hostAccount,
    castMap,
    customBlueprints,
    scenes,
    sfxCues
  };
}

async function planWorld3DFilm({
  topic,
  fact = '',
  timedScenes = [],
  nicheId = 'chaos',
  hostAccount = 'EPOCH',
  cameraPrompt = '',
  apiKey = '',
  apiKeys = null
}) {
  const catalogSummary = world3dCatalog.buildCatalogSummaryForPrompt();
  const promptLines = [
    `You are the Lead 3D Animated Film Director & Choreographer for a 1080x1920 narrative short film.`,
    `DO NOT build a boring 1-character TED-talk with floating icons! Instead, LITERALLY ACT OUT EVERY SENTENCE LIKE A PIXAR/ROBLOX SHORT FILM:`,
    `- Extract EVERY character mentioned in the narration into castMap (e.g. "DAD", "MOM", "BODYGUARD_1", "BODYGUARD_2", "ELDER_AUNT", "FRIEND", "STRANGER") with fitting outfits (suit, cardigan, apron), eyewear (round, square, sunglasses), headwear (none, cap, beanie, headscarf), and ageRole (adult, elder, child).`,
    `- Place characters in the EXACT physical location from the sentence using up to 4 actors per scene with physical poses ("place_on_table", "hand_over", "pick_up", "stir_pot", "sit", "guard_stance", "open_door", "point_target", "shock", "wave", "explain") and held items ("briefcase", "paper", "ladle", "lantern", "cup", "bag") and walk paths ("moveTo": [x, 0, z]).`,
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
    `NICHE: ${nicheId} | HOST MASCOT: ${hostAccount} (always keep isHost=true for narrator hero).`,
    cameraPrompt ? `USER'S EXPLICIT 3D CAMERA INSTRUCTION (MUST FOLLOW FAITHFULLY): "${cameraPrompt}"` : '',
    ``,
    `AVAILABLE 3D CATALOG:`,
    `- Worlds (${catalogSummary.worlds.length}): ${catalogSummary.worlds.map((w) => w.id).join(', ')}`,
    `- Built-in Props (${catalogSummary.props.length}): ${catalogSummary.props.join(', ')}`,
    catalogSummary.savedCustomBlueprints.length ? `- Previously Saved Custom 3D Blueprints (reusable): ${catalogSummary.savedCustomBlueprints.join(', ')}` : '',
    `- Camera Moves (12): ${catalogSummary.cameraMoves.join(' | ')}`,
    `- Portal Exit Transitions: ${catalogSummary.portalTransitions.join(' | ')}`,
    ``,
    `TIMED SCENES (${timedScenes.length}):`,
    ...timedScenes.map((s, idx) => `Scene ${idx} (${(s.durationFrames / 30).toFixed(2)}s): "${s.text}"${s.visualHint ? ` [Visual Idea: ${s.visualHint}]` : ''}`),
    ``,
    `OUTPUT STRICT JSON ONLY:`,
    `{`,
    `  "castMap": { "DAD": { "skinColor": "#F3CFB6", "hairStyle": "short", "hairColor": "#4B5563", "outfit": "suit|jacket|cardigan|apron|tee|hoodie", "topColor": "#1E293B", "glasses": "none|round|square|sunglasses", "headwear": "none|cap|beanie|headscarf", "ageRole": "adult|elder|child" } },`,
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

  const res = await coder.callGeminiModel({
    parts: [{ text: promptLines }],
    jsonMode: true,
    maxOutputTokens: 16384,
    temperature: 0.42,
    apiKey,
    apiKeys,
    models: ['gemini-3-flash-preview', 'gemini-3.6-flash', 'gemini-3.8-flash', 'gemini-3.5-flash-lite']
  });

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
    models: ['gemini-3-flash-preview', 'gemini-3.6-flash', 'gemini-3.8-flash', 'gemini-3.5-flash-lite']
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

async function renderWorld3DFilm({
  topic = '',
  fact = '',
  scenes = [],
  channelLabel = 'EPOCH LAB',
  targetAccount = 'EPOCH',
  nicheId = 'chaos',
  cameraPrompt = '',
  fps = 30,
  jobDir,
  outputVideoPath,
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
  console.log(`\n[world-3d] STEP 1: Planning 3D Story-Acting Film (host=${hostAccount}, worlds=${catSummary.worlds.length}, props=${catSummary.props.length}, scenes=${timedScenes.length})...`);
  let rawPlan = {};
  let directorModel = 'deterministic_fallback';
  try {
    const planned = await planWorld3DFilm({ topic, fact, timedScenes, nicheId, hostAccount, cameraPrompt, apiKey, apiKeys });
    rawPlan = planned.rawPlan;
    directorModel = planned.model;
  } catch (err) {
    console.warn(`[world-3d] Gemini 3D planner skipped (${String(err && err.message || err).slice(0, 140)}), using story-aware deterministic 3D plan.`);
  }

  const plan = sanitizeWorld3DPlan(rawPlan, { topic, timedScenes, nicheId, hostAccount });
  const inputProps = {
    fps,
    totalFrames,
    channelLabel: `${channelLabel}`,
    hostAccount: plan.hostAccount,
    castMap: plan.castMap,
    customBlueprints: plan.customBlueprints,
    scenes: plan.scenes
  };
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

  console.log(`[world-3d] STEP 3: Rendering Full 3D 1080x1920 MP4 (gl=${chosenGl})...`);
  try {
    await renderer.renderMedia({
      composition: comp,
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
    // Compositor FFmpeg pipe hatası olursa renderFrames + ffmpeg-static yedeğine geç
    console.warn(`[world-3d] renderMedia pipe failed (${String(rmErr && rmErr.message || rmErr).slice(0, 90)}), falling back to renderFrames + ffmpeg-static...`);
    const framesDir = path.join(jobDir, 'w3d_frames');
    fs.rmSync(framesDir, { recursive: true, force: true });
    fs.mkdirSync(framesDir, { recursive: true });
    await renderer.renderFrames({
      composition: comp,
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
    const ffBin = fs.existsSync(ffmpegBin) ? ffmpegBin : require('ffmpeg-static');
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

  return {
    outputVideoPath,
    sfxTrackPath,
    directorModel,
    totalFrames,
    durationSec: Number((totalFrames / fps).toFixed(2)),
    sfxCount: plan.sfxCues.length,
    plan
  };
}

module.exports = {
  ACCOUNT_MASCOT_LIST,
  NICHE_WORLD_POOLS,
  GROUNDED_PROP_IDS,
  TABLETOP_PROP_IDS,
  WORLD_OBSTACLES_3D,
  PROP_FOOTPRINTS_3D,
  hasDirectDialogueCue,
  resolveSceneCollisions3D,
  bindUniversalNarrationEntities,
  guessWorld3DFromText,
  guessProp3DFromText,
  sanitizeWorld3DPlan,
  planWorld3DFilm,
  generateSingleCustomBlueprint,
  renderWorld3DFilm
};
