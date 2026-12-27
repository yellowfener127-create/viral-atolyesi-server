'use strict';

const fs = require('fs');
const path = require('path');
const aiProviderRouter = require('./ai-provider-router');
const glbRegistry = require('./world3d-glb-registry');
const world3dCatalog = require('./world3d-catalog');
const parametricKit = require('./world3d-parametric-kit');

/**
 * 2. Görsel Senaryo — GLB Eşleştirici & Eksik 3D Nesne/Aksesuar/Ortam Çizim Atölyesi (Asset Forge).
 * 1. Görsel Senaryo'da geçen her nesneyi, el eşyasını, arka plan yapısını ve karakter aksesuarını
 * yüklü .glb modelleri, yerleşik 3D kütüphane ve kayıtlı blueprint'lerle karşılaştırır.
 * Eksik kalan HER nesneyi çok parçalı (6-18 primitif) 3D blueprint olarak çizer ve
 * sahnedeki doğru sokete/koordinata oturtulacak biçimde hazırlar.
 */

const GLB_SEMANTIC_ALIASES = Object.freeze({
  chair_wood: ['wooden_chair', 'chair', 'sandalye', 'iskemle', 'wood_chair', 'dining_chair', 'cafe_chair', 'tabure'],
  sofa_lounge: ['sofa', 'couch', 'koltuk', 'kanepe', 'lounge_sofa', 'armchair', 'divan'],
  desk_office: ['desk', 'office_desk', 'calisma_masasi', 'masa', 'work_desk', 'study_desk', 'writing_desk'],
  tree_pine: ['pine_tree', 'pine', 'cam_agaci', 'cam', 'conifer', 'spruce', 'fir_tree'],
  tree_oak: ['oak_tree', 'oak', 'tree', 'agac', 'cinar', 'broadleaf_tree', 'park_tree', 'forest_tree'],
  lake_canoe: ['canoe', 'kayik', 'sandal', 'rowboat', 'kayak'],
  fishing_boat: ['boat', 'tekne', 'ship', 'gemi', 'fishing_vessel', 'wooden_boat'],
  village_windmill: ['windmill', 'degirmen', 'yel_degirmeni', 'old_mill', 'mill'],
  castle_gate: ['castle', 'kale_kapisi', 'kale', 'fortress_gate', 'stone_gate', 'citadel'],
  lantern_glb: ['street_lantern', 'lantern', 'fener', 'sokak_lambasi', 'lamp_post', 'oil_lamp'],
  campfire_glb: ['camp_fire', 'campfire', 'kamp_atesi', 'bonfire', 'firepit', 'ates'],
  suburban_house: ['house', 'villa', 'mustakil_ev', 'home', 'ev', 'cottage_modern', 'bungalow'],
  sports_car: ['race_car', 'spor_araba', 'sport_car', 'supercar', 'coupe', 'ferrari', 'lamborghini'],
  suv_luxury: ['suv', 'jeep', 'cip', 'luxury_suv', 'crossover', '4x4'],
  space_cargo: ['cargo_pod', 'uzay_kargo', 'space_crate', 'sci_fi_crate', 'space_box', 'capsule_cargo'],
  food_bowl: ['ceramic_bowl', 'soup_bowl', 'corba_kasesi', 'dish_bowl', 'eating_bowl']
});

const STORYKIT_BUILTIN_PROPS = Object.freeze([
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

const BUILTIN_HAND_ITEMS = Object.freeze([
  'none',
  'yogurt_bowl',
  'bowl',
  'ladle',
  'spoon',
  'cup',
  'mug',
  'tea_glass',
  'phone',
  'briefcase',
  'book',
  'pen',
  'paper',
  'newspaper',
  'lantern',
  'sword',
  'shield',
  'gavel',
  'tray',
  'hammer',
  'trowel',
  'broom',
  'stethoscope',
  'bag',
  'bottle',
  'key',
  'flower',
  'apple',
  'ring_box',
  'megaphone'
]);

const SEATING_SETTING_RE = /(dining_room|living_room|cafe|airplane_cabin|hospital_room|office|mansion)/i;
const SEATING_POSE_RE = /^(sit|laugh_sit|lean_forward_sit)$/i;
const IGNORE_GENERIC_TOKENS = new Set([
  '', 'none', 'null', 'undefined', 'n_a', 'na', 'empty', 'default', 'custom',
  'sky', 'clouds', 'air', 'wind', 'sun', 'moon', 'stars', 'ground', 'floor', 'wall',
  'background', 'horizon', 'distance', 'ambient', 'light', 'lighting', 'shadow',
  'seat_belts', 'passenger_seats'
]);

const AMBIENT_LAYER_PREFIX_RE = /^(cloud|clouds|bulut|bulutlar|ocean|sea|deniz|sky|gokyuzu|sun|gunes|sunlight|daylight|moon|ay|star|stars|yildiz|wind|ruzgar|air|hava|fog|sis|mist|horizon|ufuk|atmosphere|atmosfer|ambient_light|cabin_lighting|led_strip)(_|$)/i;
const AMBIENT_LAYER_SUFFIX_RE = /(_sky|_clouds|_cloud|_ocean|_sea|_horizon|_atmosphere|_distant|_patch|_sunlight|_daylight|_air)$/i;
const AMBIENT_LAYER_WORD_RE = /(cloud|bulut|ocean|sea|deniz|sky|gok|horizon|ufuk|fog|sis|mist|wind|air)/i;
const AIRPLANE_STRUCTURAL_RE = /^(overhead_bin|overhead_bins|overhead_compartment|overhead_compartments|cabin_wall|cabin_walls|cabin_ceiling|cabin_window|cabin_windows|airplane_window|airplane_windows|window_shade|airplane_aisle|aisle_carpet|passenger_row|passenger_rows|airplane_passenger_row|airplane_passenger_rows|seat_row|seat_rows|seatbelt|seatbelt_buckle|armrest|armrest_leather|intercom_speaker|intercom_grille)(_|$)/i;

function isNonMountableAmbientOrStructuralId(rawId, setting = '') {
  const id = normId(rawId);
  if (!id || IGNORE_GENERIC_TOKENS.has(id)) return true;
  if (AMBIENT_LAYER_PREFIX_RE.test(id)) return true;
  if (AMBIENT_LAYER_SUFFIX_RE.test(id) && AMBIENT_LAYER_WORD_RE.test(id)) return true;
  if (String(setting || '').toLowerCase() === 'airplane_cabin_3d' && AIRPLANE_STRUCTURAL_RE.test(id)) {
    return true;
  }
  return false;
}

function normId(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  return world3dCatalog.sanitizeBlueprintId(
    s
      .replace(/ç/gi, 'c')
      .replace(/ğ/gi, 'g')
      .replace(/ı/g, 'i')
      .replace(/İ/g, 'i')
      .replace(/ö/gi, 'o')
      .replace(/ş/gi, 's')
      .replace(/ü/gi, 'u')
  );
}

function buildInstalled3DInventory(modelsDir = glbRegistry.DEFAULT_MODELS_DIR, blueprintsDir = world3dCatalog.BLUEPRINTS_DIR) {
  const glbAssets = glbRegistry.listGlbAssets(modelsDir);
  const glbById = new Map();
  const glbAliasMap = new Map();

  for (const asset of glbAssets) {
    const id = normId(asset.id);
    glbById.set(id, asset);
    glbAliasMap.set(id, asset);
    glbAliasMap.set(normId(path.basename(asset.file, path.extname(asset.file))), asset);
    for (const tag of (asset.tags || [])) {
      const nt = normId(tag);
      if (nt && nt.length >= 3 && !glbAliasMap.has(nt)) glbAliasMap.set(nt, asset);
    }
    const extra = GLB_SEMANTIC_ALIASES[id] || [];
    for (const al of extra) {
      const na = normId(al);
      if (na && !glbAliasMap.has(na)) glbAliasMap.set(na, asset);
    }
  }

  let catalogProps = [];
  try {
    catalogProps = world3dCatalog.getCatalog().props.map((p) => normId(p.id)).filter(Boolean);
  } catch {
    catalogProps = [];
  }
  const builtinPropIds = new Set([...catalogProps, ...STORYKIT_BUILTIN_PROPS.map(normId)]);
  const builtinHandIds = new Set(BUILTIN_HAND_ITEMS.map(normId));

  const savedBlueprints = world3dCatalog.listSavedBlueprints(blueprintsDir);
  const savedBpById = new Map();
  for (const bp of savedBlueprints) {
    if (bp && bp.id) savedBpById.set(normId(bp.id), bp);
  }

  return {
    glbAssets,
    glbById,
    glbAliasMap,
    builtinPropIds,
    builtinHandIds,
    savedBlueprints,
    savedBpById
  };
}

function matchGlbForId(rawId, inventory) {
  const id = normId(rawId);
  if (!id || IGNORE_GENERIC_TOKENS.has(id)) return null;
  if (inventory.glbById.has(id)) return inventory.glbById.get(id);
  if (inventory.glbAliasMap.has(id)) return inventory.glbAliasMap.get(id);
  // Check exact token overlap against curated aliases only (avoid overly loose matches)
  for (const [gid, aliases] of Object.entries(GLB_SEMANTIC_ALIASES)) {
    const asset = inventory.glbById.get(gid);
    if (!asset) continue;
    if (aliases.some((a) => normId(a) === id)) return asset;
  }
  return null;
}

function parseAssetEntry(raw) {
  if (!raw) return null;
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return null;
    const id = normId(trimmed);
    if (!id || IGNORE_GENERIC_TOKENS.has(id)) return null;
    return { id, labelTr: trimmed, visualDesignHint: trimmed };
  }
  if (typeof raw === 'object') {
    const rawId = raw.id || raw.propId || raw.name || raw.labelTr || '';
    const id = normId(rawId);
    if (!id || IGNORE_GENERIC_TOKENS.has(id)) return null;
    return {
      id,
      labelTr: String(raw.labelTr || raw.name || raw.id || id).trim(),
      visualDesignHint: String(raw.visualDesignHint || raw.hint || raw.description || raw.labelTr || id).trim(),
      mountPoint: raw.mountPoint ? String(raw.mountPoint).trim() : '',
      surface: raw.surface ? String(raw.surface).trim().toLowerCase() : ''
    };
  }
  return null;
}

function diffScreenplayMissingAssets(screenplay, inventory = buildInstalled3DInventory()) {
  const sp = (screenplay && typeof screenplay === 'object') ? screenplay : {};
  const scenes = Array.isArray(sp.scenes) ? sp.scenes : [];
  const cast = (sp.cast && typeof sp.cast === 'object') ? sp.cast : {};

  const matchedGlbs = new Map();
  const matchedBuiltins = new Map();
  const matchedSavedBlueprints = new Map();
  const missingMap = new Map();

  const registerItem = (entry, meta) => {
    if (!entry || !entry.id || IGNORE_GENERIC_TOKENS.has(entry.id)) return;
    const { id } = entry;
    const { sceneIndex = -1, mountSocket = 'ground', visualDesignHint = '', labelTr = '' } = meta || {};
    const hint = visualDesignHint || entry.visualDesignHint || id;
    const label = labelTr || entry.labelTr || id;

    // 1. Handheld check (skip built-in hand items when used in hand)
    if (mountSocket === 'hand' && inventory.builtinHandIds.has(id)) {
      if (!matchedBuiltins.has(`hand:${id}`)) {
        matchedBuiltins.set(`hand:${id}`, { id, kind: 'builtin_hand', mountSocket, scenesUsed: [] });
      }
      const rec = matchedBuiltins.get(`hand:${id}`);
      if (sceneIndex >= 0 && !rec.scenesUsed.includes(sceneIndex)) rec.scenesUsed.push(sceneIndex);
      return;
    }

    // 2. Active .glb model check (ground / background / tabletop props)
    if (mountSocket !== 'hand' && mountSocket !== 'accessory') {
      const glb = matchGlbForId(id, inventory);
      if (glb) {
        if (!matchedGlbs.has(glb.id)) {
          matchedGlbs.set(glb.id, {
            id: glb.id,
            requestedId: id,
            file: glb.file,
            publicPath: glb.publicPath,
            targetHeight: glb.targetHeight,
            era: glb.era,
            mountSocket,
            scenesUsed: []
          });
        }
        const rec = matchedGlbs.get(glb.id);
        if (sceneIndex >= 0 && !rec.scenesUsed.includes(sceneIndex)) rec.scenesUsed.push(sceneIndex);
        return;
      }
    }

    // 3. Built-in StoryKit3D / Props3DLibrary check
    if (mountSocket !== 'hand' && mountSocket !== 'accessory' && inventory.builtinPropIds.has(id)) {
      if (!matchedBuiltins.has(id)) {
        matchedBuiltins.set(id, { id, kind: 'builtin_prop', mountSocket, scenesUsed: [] });
      }
      const rec = matchedBuiltins.get(id);
      if (sceneIndex >= 0 && !rec.scenesUsed.includes(sceneIndex)) rec.scenesUsed.push(sceneIndex);
      return;
    }

    // 4. Saved multi-part JSON blueprint in assets/3d/blueprints/
    if (inventory.savedBpById.has(id)) {
      if (!matchedSavedBlueprints.has(id)) {
        matchedSavedBlueprints.set(id, {
          id,
          mountSocket,
          blueprint: inventory.savedBpById.get(id),
          scenesUsed: []
        });
      }
      const rec = matchedSavedBlueprints.get(id);
      if (sceneIndex >= 0 && !rec.scenesUsed.includes(sceneIndex)) rec.scenesUsed.push(sceneIndex);
      return;
    }

    // 5. Missing! Needs custom multi-part 3D sculpting in Asset Forge!
    if (!missingMap.has(id)) {
      missingMap.set(id, {
        id,
        labelTr: label,
        visualDesignHint: hint,
        mountSocket,
        mountPoint: entry.mountPoint || '',
        scenesUsed: []
      });
    }
    const rec = missingMap.get(id);
    if (sceneIndex >= 0 && !rec.scenesUsed.includes(sceneIndex)) rec.scenesUsed.push(sceneIndex);
    if (!rec.visualDesignHint && hint) rec.visualDesignHint = hint;
    if (mountSocket === 'hand' && rec.mountSocket !== 'hand') rec.mountSocket = 'hand';
    if (mountSocket === 'wall' && rec.mountSocket === 'ground') rec.mountSocket = 'wall';
  };

  // Scan cast custom accessories
  for (const [cid, spec] of Object.entries(cast)) {
    if (!spec || typeof spec !== 'object') continue;
    const acc = parseAssetEntry(spec.customAccessory);
    if (acc) {
      registerItem(acc, {
        sceneIndex: -1,
        mountSocket: 'accessory',
        visualDesignHint: acc.visualDesignHint || `${cid} karakteri için aksesuar: ${acc.id}`
      });
    }
  }

  // Scan all scenes (props, environmentSpec layers, hands, actionBeats, airplane seating)
  for (let i = 0; i < scenes.length; i++) {
    const sc = scenes[i] || {};
    const sIdx = Number.isInteger(Number(sc.sceneIndex)) ? Number(sc.sceneIndex) : i;
    const isAirplane = String(sc.setting || '').toLowerCase() === 'airplane_cabin_3d';
    const hasSeatedActor = (Array.isArray(sc.actors) ? sc.actors : []).some((a) => a && SEATING_POSE_RE.test(String(a.pose || '')));
    if (isAirplane && hasSeatedActor) {
      registerItem(
        { id: 'airplane_passenger_seat', labelTr: 'Uçak Yolcu Koltuğu', visualDesignHint: 'Mavi kumaşlı sırtlıklı uçak yolcu koltuğu, beyaz başlık örtüsü, kolçaklar ve metal ayaklar' },
        { sceneIndex: sIdx, mountSocket: 'ground' }
      );
    }

    for (const p of (Array.isArray(sc.props) ? sc.props : [])) {
      const entry = parseAssetEntry(p);
      if (!entry || isNonMountableAmbientOrStructuralId(entry.id, sc.setting)) continue;
      const surf = entry.surface === 'wall' ? 'wall' : (entry.surface === 'tabletop' || entry.surface === 'table' ? 'tabletop' : (entry.surface === 'floating' ? 'floating' : 'ground'));
      registerItem(entry, { sceneIndex: sIdx, mountSocket: surf, visualDesignHint: entry.visualDesignHint, labelTr: entry.labelTr });
    }

    const env = sc.environmentSpec && typeof sc.environmentSpec === 'object' ? sc.environmentSpec : null;
    if (env) {
      for (const layerKey of ['farHorizon', 'midground', 'foregroundDetails']) {
        for (const item of (Array.isArray(env[layerKey]) ? env[layerKey] : [])) {
          const entry = parseAssetEntry(item);
          if (!entry || isNonMountableAmbientOrStructuralId(entry.id, sc.setting)) continue;
          const sock = layerKey === 'foregroundDetails' ? 'ground' : 'background';
          registerItem(entry, { sceneIndex: sIdx, mountSocket: sock, visualDesignHint: entry.visualDesignHint, labelTr: entry.labelTr });
        }
      }
    }

    for (const a of (Array.isArray(sc.actors) ? sc.actors : [])) {
      if (!a || typeof a !== 'object') continue;
      for (const hk of ['leftHandItem', 'rightHandItem', 'heldItem']) {
        const entry = parseAssetEntry(a[hk]);
        if (entry) registerItem(entry, { sceneIndex: sIdx, mountSocket: 'hand' });
      }
      for (const beat of (Array.isArray(a.actionBeats) ? a.actionBeats : [])) {
        if (!beat || typeof beat !== 'object') continue;
        for (const hk of ['leftHandItem', 'rightHandItem', 'heldItem']) {
          const entry = parseAssetEntry(beat[hk]);
          if (entry) registerItem(entry, { sceneIndex: sIdx, mountSocket: 'hand' });
        }
      }
    }
  }

  return {
    matchedGlbs: [...matchedGlbs.values()],
    matchedBuiltins: [...matchedBuiltins.values()],
    matchedSavedBlueprints: [...matchedSavedBlueprints.values()],
    missingToForge: [...missingMap.values()]
  };
}

function buildProceduralBlueprintForItem(item = {}) {
  const id = normId(item.id || 'custom_prop');
  const measuredArch = parametricKit.getMeasuredArchetype(id);
  if (measuredArch) return measuredArch;
  const label = String(item.labelTr || item.id || 'Custom 3D Object').slice(0, 64);
  const hint = `${id} ${item.labelTr || ''} ${item.visualDesignHint || ''}`.toLowerCase();
  const mountSocket = String(item.mountSocket || 'ground').toLowerCase();
  const isTable = mountSocket === 'tabletop' || mountSocket === 'hand' || mountSocket === 'accessory';
  let placement = mountSocket === 'wall' ? 'floating' : (isTable ? 'tabletop' : 'ground');
  let parts = [];
  let scale = 1.0;

  if (/(airplane_passenger_seat|airline_seat|aircraft_seat|ucak_koltug)/i.test(hint)) {
    placement = 'ground';
    parts = [
      { shape: 'cylinder', pos: [-0.24, 0.20, -0.02], size: [0.07, 0.40, 0.07], color: '#475569', roughness: 0.35, metalness: 0.78 },
      { shape: 'cylinder', pos: [0.24, 0.20, -0.02], size: [0.07, 0.40, 0.07], color: '#475569', roughness: 0.35, metalness: 0.78 },
      { shape: 'box', pos: [-0.24, 0.03, 0.0], size: [0.10, 0.05, 0.50], color: '#334155', roughness: 0.4, metalness: 0.72 },
      { shape: 'box', pos: [0.24, 0.03, 0.0], size: [0.10, 0.05, 0.50], color: '#334155', roughness: 0.4, metalness: 0.72 },
      { shape: 'box', pos: [0, 0.39, 0.02], size: [0.68, 0.06, 0.56], color: '#CBD5E1', roughness: 0.38, metalness: 0.45 },
      { shape: 'roundedBox', pos: [0, 0.46, 0.04], size: [0.64, 0.14, 0.54], color: '#1D4ED8', roughness: 0.78, metalness: 0.04 },
      { shape: 'roundedBox', pos: [0, 0.84, -0.22], size: [0.62, 0.72, 0.14], rot: [-0.10, 0, 0], color: '#1E40AF', roughness: 0.76, metalness: 0.04 },
      { shape: 'roundedBox', pos: [0, 1.08, -0.17], size: [0.46, 0.22, 0.04], rot: [-0.10, 0, 0], color: '#F8FAFC', roughness: 0.86, metalness: 0.02 },
      { shape: 'box', pos: [-0.34, 0.64, -0.02], size: [0.09, 0.06, 0.46], color: '#0F172A', roughness: 0.42, metalness: 0.35 },
      { shape: 'box', pos: [0.34, 0.64, -0.02], size: [0.09, 0.06, 0.46], color: '#0F172A', roughness: 0.42, metalness: 0.35 }
    ];
  } else if (/(tea_glass|tulip_tea|ince_belli|cay_bardag|glass|bardak|goblet|kadeh|cup|mug|fincan|bottle|sise|flask)/i.test(hint)) {
    placement = 'tabletop';
    const isTea = /(tea|cay|tulip|ince)/i.test(hint);
    parts = [
      { shape: 'cylinder', pos: [0, 0.02, 0], size: [0.18, 0.026, 0.18], radiusTop: 0.09, radiusBottom: 0.055, color: '#F8FAFC', roughness: 0.22, metalness: 0.05 },
      { shape: 'cylinder', pos: [0, 0.05, 0], size: [0.10, 0.055, 0.10], radiusTop: 0.042, radiusBottom: 0.05, color: '#E0F2FE', roughness: 0.08, metalness: 0.18, opacity: 0.44 },
      { shape: 'cylinder', pos: [0, 0.10, 0], size: [0.10, 0.055, 0.10], radiusTop: 0.052, radiusBottom: 0.036, color: '#E0F2FE', roughness: 0.08, metalness: 0.18, opacity: 0.42 },
      { shape: 'cylinder', pos: [0, 0.072, 0], size: [0.086, 0.078, 0.086], radiusTop: 0.040, radiusBottom: 0.044, color: isTea ? '#991B1B' : '#0284C7', emissive: isTea ? '#7F1D1D' : '#000000', emissiveIntensity: isTea ? 0.24 : 0, roughness: 0.12, opacity: 0.84 },
      { shape: 'torus', pos: [0, 0.126, 0], rot: [Math.PI / 2, 0, 0], size: [0.125, 0.04, 0.125], color: '#FDE68A', roughness: 0.2, metalness: 0.78 },
      { shape: 'box', pos: [0.055, 0.06, 0.02], rot: [0.22, 0, -0.45], size: [0.012, 0.11, 0.01], color: '#CBD5E1', roughness: 0.16, metalness: 0.92 },
      { shape: 'sphere', pos: [0, 0.17, 0], size: [0.045, 0.045, 0.045], color: '#FFFFFF', opacity: 0.34, anim: 'steam_rise' },
      { shape: 'sphere', pos: [0.015, 0.21, -0.01], size: [0.055, 0.055, 0.055], color: '#F1F5F9', opacity: 0.28, anim: 'steam_rise' }
    ];
    scale = 0.85;
  } else if (/(painting|frame|tablo|poster|portrait|picture|mirror|ayna|clock|saat|board|sign|tabela|ekran|screen)/i.test(hint)) {
    placement = mountSocket === 'wall' ? 'floating' : 'ground';
    parts = [
      { shape: 'box', pos: [0, 0, -0.03], size: [1.18, 0.86, 0.05], color: '#451A03', roughness: 0.65, metalness: 0.08 },
      { shape: 'box', pos: [0, 0, 0.0], size: [1.02, 0.70, 0.03], color: '#FEF3C7', roughness: 0.82 },
      { shape: 'box', pos: [0, 0.40, 0.02], size: [1.22, 0.08, 0.08], color: '#D97706', roughness: 0.34, metalness: 0.65 },
      { shape: 'box', pos: [0, -0.40, 0.02], size: [1.22, 0.08, 0.08], color: '#D97706', roughness: 0.34, metalness: 0.65 },
      { shape: 'box', pos: [-0.57, 0, 0.02], size: [0.08, 0.86, 0.08], color: '#B45309', roughness: 0.34, metalness: 0.65 },
      { shape: 'box', pos: [0.57, 0, 0.02], size: [0.08, 0.86, 0.08], color: '#B45309', roughness: 0.34, metalness: 0.65 },
      { shape: 'sphere', pos: [-0.18, 0.14, 0.03], size: [0.22, 0.22, 0.04], color: '#F59E0B', roughness: 0.6 },
      { shape: 'cone', pos: [0.18, -0.08, 0.03], size: [0.42, 0.36, 0.04], color: '#0F766E', roughness: 0.75 },
      { shape: 'cone', pos: [-0.08, -0.10, 0.035], size: [0.36, 0.30, 0.04], color: '#1E3A8A', roughness: 0.75 }
    ];
  } else if (/(tray|tepsi|plate|tabak|platter|dish)/i.test(hint)) {
    placement = 'tabletop';
    parts = [
      { shape: 'cylinder', pos: [0, 0.02, 0], size: [0.48, 0.025, 0.48], radiusTop: 0.24, radiusBottom: 0.21, color: '#CBD5E1', roughness: 0.2, metalness: 0.88 },
      { shape: 'torus', pos: [0, 0.036, 0], rot: [Math.PI / 2, 0, 0], size: [0.52, 0.06, 0.52], color: '#94A3B8', roughness: 0.22, metalness: 0.88 },
      { shape: 'torus', pos: [-0.25, 0.055, 0], rot: [0, Math.PI / 2, 0], size: [0.12, 0.04, 0.12], color: '#64748B', roughness: 0.25, metalness: 0.85 },
      { shape: 'torus', pos: [0.25, 0.055, 0], rot: [0, Math.PI / 2, 0], size: [0.12, 0.04, 0.12], color: '#64748B', roughness: 0.25, metalness: 0.85 },
      { shape: 'cylinder', pos: [-0.07, 0.08, 0], size: [0.09, 0.10, 0.09], radiusTop: 0.045, radiusBottom: 0.038, color: '#991B1B', opacity: 0.85, roughness: 0.14 },
      { shape: 'cylinder', pos: [0.08, 0.07, 0.04], size: [0.09, 0.08, 0.09], radiusTop: 0.042, radiusBottom: 0.035, color: '#F8FAFC', roughness: 0.3 }
    ];
  } else if (/(chair|bench|stool|sandalye|bank|tabure|seat|koltuk|sofa|table|masa)/i.test(hint)) {
    placement = 'ground';
    const isTableObj = /(table|masa)/i.test(hint);
    parts = isTableObj
      ? [
          { shape: 'roundedBox', pos: [0, 0.78, 0], size: [1.35, 0.08, 0.82], color: '#92400E', roughness: 0.56 },
          { shape: 'cylinder', pos: [-0.56, 0.38, -0.32], size: [0.09, 0.76, 0.09], color: '#78350F', roughness: 0.65 },
          { shape: 'cylinder', pos: [0.56, 0.38, -0.32], size: [0.09, 0.76, 0.09], color: '#78350F', roughness: 0.65 },
          { shape: 'cylinder', pos: [-0.56, 0.38, 0.32], size: [0.09, 0.76, 0.09], color: '#78350F', roughness: 0.65 },
          { shape: 'cylinder', pos: [0.56, 0.38, 0.32], size: [0.09, 0.76, 0.09], color: '#78350F', roughness: 0.65 },
          { shape: 'box', pos: [0, 0.22, 0], size: [1.05, 0.05, 0.06], color: '#451A03', roughness: 0.7 }
        ]
      : [
          { shape: 'roundedBox', pos: [0, 0.45, 0], size: [0.56, 0.09, 0.52], color: '#B45309', roughness: 0.62 },
          { shape: 'roundedBox', pos: [0, 0.82, -0.23], size: [0.56, 0.62, 0.09], color: '#92400E', roughness: 0.64 },
          { shape: 'cylinder', pos: [-0.23, 0.22, -0.20], size: [0.07, 0.44, 0.07], color: '#78350F', roughness: 0.68 },
          { shape: 'cylinder', pos: [0.23, 0.22, -0.20], size: [0.07, 0.44, 0.07], color: '#78350F', roughness: 0.68 },
          { shape: 'cylinder', pos: [-0.23, 0.22, 0.20], size: [0.07, 0.44, 0.07], color: '#78350F', roughness: 0.68 },
          { shape: 'cylinder', pos: [0.23, 0.22, 0.20], size: [0.07, 0.44, 0.07], color: '#78350F', roughness: 0.68 }
        ];
  } else if (/(glasses|gozluk|gözlük|spectacles|sunglasses)/i.test(hint)) {
    placement = 'tabletop';
    parts = [
      { shape: 'torus', pos: [-0.22, 0.0, 0.04], rot: [0, 0, 0], size: [0.22, 0.036, 0.04], color: '#1E293B', roughness: 0.25, metalness: 0.65 },
      { shape: 'torus', pos: [0.22, 0.0, 0.04], rot: [0, 0, 0], size: [0.22, 0.036, 0.04], color: '#1E293B', roughness: 0.25, metalness: 0.65 },
      { shape: 'cylinder', pos: [-0.22, 0.0, 0.04], rot: [Math.PI / 2, 0, 0], size: [0.16, 0.014, 0.16], color: '#BAE6FD', roughness: 0.06, metalness: 0.2, opacity: 0.34 },
      { shape: 'cylinder', pos: [0.22, 0.0, 0.04], rot: [Math.PI / 2, 0, 0], size: [0.16, 0.014, 0.16], color: '#BAE6FD', roughness: 0.06, metalness: 0.2, opacity: 0.34 },
      { shape: 'box', pos: [0, 0.02, 0.04], size: [0.12, 0.026, 0.026], color: '#1E293B', roughness: 0.25, metalness: 0.72 },
      { shape: 'box', pos: [-0.34, 0.02, -0.14], size: [0.024, 0.024, 0.34], color: '#1E293B', roughness: 0.28, metalness: 0.6 },
      { shape: 'box', pos: [0.34, 0.02, -0.14], size: [0.024, 0.024, 0.34], color: '#1E293B', roughness: 0.28, metalness: 0.6 }
    ];
    scale = 0.85;
  } else if (/(headband|bandana|sweatband|sac_bandi|saç_bandı)/i.test(hint)) {
    placement = 'tabletop';
    parts = [
      { shape: 'torus', pos: [0, 0.02, 0], rot: [Math.PI / 2, 0, 0], size: [0.56, 0.11, 0.56], color: '#F8FAFC', roughness: 0.82, metalness: 0.02 },
      { shape: 'torus', pos: [0, 0.048, 0], rot: [Math.PI / 2, 0, 0], size: [0.565, 0.032, 0.565], color: '#EF4444', roughness: 0.75, metalness: 0.02 },
      { shape: 'torus', pos: [0, -0.008, 0], rot: [Math.PI / 2, 0, 0], size: [0.565, 0.032, 0.565], color: '#2563EB', roughness: 0.75, metalness: 0.02 },
      { shape: 'roundedBox', pos: [0, 0.02, -0.26], size: [0.14, 0.08, 0.06], color: '#F8FAFC', roughness: 0.82 },
      { shape: 'box', pos: [-0.04, -0.03, -0.29], rot: [0.15, 0, 0.25], size: [0.04, 0.12, 0.02], color: '#E2E8F0', roughness: 0.82 },
      { shape: 'box', pos: [0.04, -0.03, -0.29], rot: [0.15, 0, -0.25], size: [0.04, 0.12, 0.02], color: '#E2E8F0', roughness: 0.82 }
    ];
    scale = 0.95;
  } else if (/(epaulette|badge|medal|hat|cap|helmet|crown|scarf|apron|necklace|sapka|rozet|madalya|apolet|kolye|aksesuar)/i.test(hint)) {
    placement = 'tabletop';
    parts = [
      { shape: 'roundedBox', pos: [0, 0.03, 0], size: [0.28, 0.05, 0.14], color: '#1E293B', roughness: 0.45, metalness: 0.2 },
      { shape: 'box', pos: [-0.08, 0.065, 0], size: [0.03, 0.025, 0.12], color: '#FACC15', roughness: 0.22, metalness: 0.9 },
      { shape: 'box', pos: [-0.02, 0.065, 0], size: [0.03, 0.025, 0.12], color: '#FACC15', roughness: 0.22, metalness: 0.9 },
      { shape: 'box', pos: [0.04, 0.065, 0], size: [0.03, 0.025, 0.12], color: '#FACC15', roughness: 0.22, metalness: 0.9 },
      { shape: 'cylinder', pos: [0.10, 0.065, 0], size: [0.05, 0.03, 0.05], color: '#EAB308', roughness: 0.2, metalness: 0.92 },
      { shape: 'torus', pos: [0, 0.055, 0], rot: [Math.PI / 2, 0, 0], size: [0.24, 0.04, 0.14], color: '#CA8A04', roughness: 0.26, metalness: 0.85 }
    ];
  } else if (/(bag|sack|crate|chest|box|suitcase|luggage|valiz|bavul|sandik|cuval|kutu|cart)/i.test(hint)) {
    placement = 'ground';
    parts = [
      { shape: 'roundedBox', pos: [0, 0.28, 0], size: [0.64, 0.48, 0.34], color: '#92400E', roughness: 0.65 },
      { shape: 'box', pos: [-0.22, 0.28, 0.18], size: [0.06, 0.48, 0.03], color: '#451A03', roughness: 0.5 },
      { shape: 'box', pos: [0.22, 0.28, 0.18], size: [0.06, 0.48, 0.03], color: '#451A03', roughness: 0.5 },
      { shape: 'box', pos: [-0.22, 0.32, 0.20], size: [0.08, 0.06, 0.03], color: '#FACC15', roughness: 0.25, metalness: 0.88 },
      { shape: 'box', pos: [0.22, 0.32, 0.20], size: [0.08, 0.06, 0.03], color: '#FACC15', roughness: 0.25, metalness: 0.88 },
      { shape: 'torus', pos: [0, 0.56, 0], rot: [0, 0, 0], size: [0.20, 0.08, 0.10], color: '#1E293B', roughness: 0.4 }
    ];
  } else if (/(lamp|torch|candle|lantern|light|lamba|mesale|mum|avize|fener)/i.test(hint)) {
    placement = isTable ? 'tabletop' : 'ground';
    parts = [
      { shape: 'cylinder', pos: [0, 0.04, 0], size: [0.26, 0.06, 0.26], radiusTop: 0.11, radiusBottom: 0.14, color: '#334155', roughness: 0.32, metalness: 0.8 },
      { shape: 'cylinder', pos: [0, 0.28, 0], size: [0.05, 0.46, 0.05], color: '#475569', roughness: 0.3, metalness: 0.82 },
      { shape: 'cylinder', pos: [0, 0.56, 0], size: [0.24, 0.24, 0.24], radiusTop: 0.14, radiusBottom: 0.09, color: '#FEF08A', emissive: '#F59E0B', emissiveIntensity: 1.4, opacity: 0.78, anim: 'flicker' },
      { shape: 'cone', pos: [0, 0.74, 0], size: [0.34, 0.16, 0.34], color: '#1E293B', roughness: 0.35, metalness: 0.78 },
      { shape: 'sphere', pos: [0, 0.84, 0], size: [0.06, 0.06, 0.06], color: '#FACC15', roughness: 0.2, metalness: 0.9 },
      { shape: 'sphere', pos: [0, 0.56, 0], size: [0.10, 0.10, 0.10], color: '#FFFFFF', emissive: '#FEF08A', emissiveIntensity: 2.0, anim: 'pulse' }
    ];
  } else if (/(spoon|fork|knife|wand|key|tool|kasik|catal|bicak|anahtar|alet|microphone|mikrofon)/i.test(hint)) {
    placement = 'tabletop';
    parts = [
      { shape: 'cylinder', pos: [0, 0.14, 0], size: [0.032, 0.28, 0.032], color: '#94A3B8', roughness: 0.2, metalness: 0.9 },
      { shape: 'sphere', pos: [0, 0.30, 0.01], size: [0.09, 0.11, 0.04], color: '#CBD5E1', roughness: 0.18, metalness: 0.92 },
      { shape: 'cylinder', pos: [0, 0.02, 0], size: [0.048, 0.05, 0.048], color: '#451A03', roughness: 0.68 },
      { shape: 'torus', pos: [0, 0.05, 0], rot: [Math.PI / 2, 0, 0], size: [0.06, 0.03, 0.06], color: '#FACC15', roughness: 0.22, metalness: 0.85 },
      { shape: 'box', pos: [0, 0.18, 0], size: [0.028, 0.04, 0.036], color: '#64748B', roughness: 0.25, metalness: 0.88 },
      { shape: 'sphere', pos: [0, 0.31, 0.025], size: [0.04, 0.04, 0.02], color: '#F8FAFC', roughness: 0.1, metalness: 0.95 }
    ];
  } else if (/(tree|bush|rock|stone|column|arch|mountain|fountain|agac|cali|kaya|tas|sutun|kemer|cesme)/i.test(hint)) {
    placement = 'ground';
    parts = [
      { shape: 'cylinder', pos: [0, 0.08, 0], size: [0.85, 0.16, 0.85], radiusTop: 0.38, radiusBottom: 0.44, color: '#64748B', roughness: 0.82 },
      { shape: 'cylinder', pos: [0, 0.85, 0], size: [0.42, 1.45, 0.42], radiusTop: 0.18, radiusBottom: 0.22, color: '#CBD5E1', roughness: 0.72 },
      { shape: 'torus', pos: [0, 1.56, 0], rot: [Math.PI / 2, 0, 0], size: [0.56, 0.08, 0.56], color: '#94A3B8', roughness: 0.65 },
      { shape: 'box', pos: [0, 1.66, 0], size: [0.64, 0.14, 0.64], color: '#E2E8F0', roughness: 0.68 },
      { shape: 'sphere', pos: [-0.28, 0.22, 0.24], size: [0.34, 0.24, 0.28], color: '#16A34A', roughness: 0.85 },
      { shape: 'sphere', pos: [0.28, 0.18, -0.22], size: [0.30, 0.22, 0.26], color: '#15803D', roughness: 0.88 }
    ];
  } else {
    // Rich universal compound silhouette (never a lone plain box!)
    parts = [
      { shape: 'cylinder', pos: [0, 0.06, 0], size: [0.52, 0.12, 0.52], radiusTop: 0.24, radiusBottom: 0.27, color: '#334155', roughness: 0.52, metalness: 0.25 },
      { shape: 'roundedBox', pos: [0, 0.30, 0], size: [0.42, 0.36, 0.38], color: '#0284C7', roughness: 0.38, metalness: 0.22 },
      { shape: 'torus', pos: [0, 0.48, 0], rot: [Math.PI / 2, 0, 0], size: [0.36, 0.05, 0.36], color: '#FACC15', roughness: 0.25, metalness: 0.8 },
      { shape: 'cylinder', pos: [-0.14, 0.30, 0.19], size: [0.06, 0.20, 0.06], color: '#E2E8F0', roughness: 0.25, metalness: 0.65 },
      { shape: 'cylinder', pos: [0.14, 0.30, 0.19], size: [0.06, 0.20, 0.06], color: '#E2E8F0', roughness: 0.25, metalness: 0.65 },
      { shape: 'sphere', pos: [0, 0.58, 0], size: [0.22, 0.22, 0.22], color: '#38BDF8', roughness: 0.22, metalness: 0.32 }
    ];
  }

  const sanitized = world3dCatalog.sanitizeCustomBlueprint({
    id,
    name: label,
    placement,
    scale,
    floatBob: false,
    spinSpeed: 0,
    parts
  });
  return parametricKit.validateAndRepairMeasuredBlueprint(sanitized, item);
}

async function forgeMissing3DAssets({
  missingToForge = [],
  topic = '',
  era = 'modern_everyday',
  isHistorical = false,
  localLlm = null,
  fetchImpl = fetch
} = {}) {
  const list = Array.isArray(missingToForge) ? missingToForge : [];
  if (!list.length) return { forgedBlueprints: {}, sources: {} };

  const forgedBlueprints = {};
  const sources = {};
  const aiList = [];

  // Resolve precision measured parametric archetypes FIRST (0ms, 0 API tokens!)
  for (const item of list) {
    const arch = parametricKit.getMeasuredArchetype(item.id);
    if (arch) {
      forgedBlueprints[item.id] = arch;
      sources[item.id] = 'parametric_kit_v3';
    } else {
      aiList.push(item);
    }
  }

  const chunkSize = 3; // Keep strictly under Groq 8,000 TPM per call!
  for (let i = 0; i < aiList.length; i += chunkSize) {
    const batch = aiList.slice(i, i + chunkSize);
    const prompt = [
      `You are a SENIOR 3D CAD ENGINEER creating PRECISION-MEASURED compound multi-part 3D blueprints for Three.js / Remotion.`,
      `STORY: "${topic}" | ERA: ${era} | HISTORICAL: ${isHistorical ? 'YES' : 'NO'}`,
      `Build EACH missing object below using 8 to 16 NON-OVERLAPPING compound 3D primitives with real-world METRIC measurements (meters).`,
      `CRITICAL GEOMETRY RULES:`,
      `- Specify overall "dimensionsM": [widthM, heightM, depthM] in meters (1.0 = 100cm).`,
      `- NEVER stack >=3 identical boxes at [0,0,0]! Offset every sub-part cleanly by its real position [x,y,z] so silhouette reads immediately.`,
      `- Chairs/seats MUST include full tall backrest (maxY >= 0.95m), cushion (~0.45m), legs, and armrests.`,
      `- Wall switches/doorbells/intercoms MUST set "placement": "floating", "defaultSurface": "wall", thin depth, and interactive "partRole" ("rocker_switch"|"button"|"handle").`,
      `- Allowed shapes: "roundedBox" | "box" | "sphere" | "cylinder" | "capsule" | "cone" | "torus".`,
      `- Allowed partRole: "body" | "support" | "screen" | "button" | "rocker_switch" | "handle" | "liquid" | "trim".`,
      `- Allowed anims: "none" | "spin" | "bob" | "pulse" | "swing" | "flicker" | "steam_rise" | "open_lid" | "wheel_spin" | "trot" | "press_button" | "toggle_rocker" | "turn_handle".`,
      `- For glass/liquids set opacity (0.35-0.85) and roughness (0.08-0.18). For metal set metalness (0.75-0.95). Use realistic hex colors.`,
      `- For "cylinder" you may specify radiusTop & radiusBottom. Ground-standing objects start at y >= 0.`,
      ``,
      `OBJECTS TO SCULPT (${batch.length}):`,
      ...batch.map((it) => `- id="${it.id}" | label="${it.labelTr}" | mount="${it.mountSocket}" | hint="${it.visualDesignHint}"`),
      ``,
      `Return STRICT JSON ONLY:`,
      `{ "blueprints": [ { "id": "${batch[0].id}", "name": "Readable Name", "placement": "ground|tabletop|floating", "dimensionsM": [0.4, 0.5, 0.4], "scale": 1.0, "parts": [ { "shape": "cylinder", "partRole": "body", "pos": [0, 0.2, 0], "size": [0.3, 0.4, 0.3], "rot": [0, 0, 0], "color": "#CBD5E1", "roughness": 0.3, "metalness": 0.8, "opacity": 1, "anim": "none" } ] } ] }`
    ].join('\n');

    let aiBps = [];
    let batchSource = '';
    try {
      const res = await aiProviderRouter.callAiJson({
        prompt,
        reasoningEffort: 'high',
        maxOutputTokens: 3200,
        temperature: 0.2,
        timeoutMs: 85000,
        localLlm,
        fetchImpl
      });
      const rawArr = Array.isArray(res.data && res.data.blueprints)
        ? res.data.blueprints
        : (Array.isArray(res.data) ? res.data : []);
      aiBps = rawArr;
      batchSource = `${res.provider}/${res.model}`;
    } catch (err) {
      console.warn(`[asset-forge] AI batch fallback kullanılıyor (${batch.map((b) => b.id).join(', ')}): ${String((err && err.message) || err).slice(0, 120)}`);
    }

    for (const item of batch) {
      const match = aiBps.find((b) => b && normId(b.id || b.name) === item.id);
      const sanitized = match ? world3dCatalog.sanitizeCustomBlueprint({ ...match, id: item.id, name: match.name || item.labelTr }) : null;
      if (sanitized && Array.isArray(sanitized.parts) && sanitized.parts.length >= 4) {
        forgedBlueprints[item.id] = parametricKit.validateAndRepairMeasuredBlueprint(
          { ...sanitized, dimensionsM: match.dimensionsM },
          item
        );
        sources[item.id] = batchSource || 'ai_forge';
      } else {
        forgedBlueprints[item.id] = buildProceduralBlueprintForItem(item);
        sources[item.id] = 'procedural_forge';
      }
    }
  }

  return { forgedBlueprints, sources };
}

async function prepareAssetsForScreenplay({
  screenplay,
  topic = '',
  era = '',
  isHistorical = false,
  jobDir = '',
  modelsDir = glbRegistry.DEFAULT_MODELS_DIR,
  blueprintsDir = world3dCatalog.BLUEPRINTS_DIR,
  localLlm = null,
  fetchImpl = fetch,
  skipAiForge = false
} = {}) {
  const inventory = buildInstalled3DInventory(modelsDir, blueprintsDir);
  const diff = diffScreenplayMissingAssets(screenplay, inventory);

  const effEra = era || (screenplay && screenplay.era) || 'modern_everyday';
  const effHist = Boolean(isHistorical || (screenplay && screenplay.isHistorical));

  let forgedBlueprints = {};
  let sources = {};
  if (diff.missingToForge.length) {
    if (skipAiForge) {
      for (const item of diff.missingToForge) {
        forgedBlueprints[item.id] = buildProceduralBlueprintForItem(item);
        sources[item.id] = 'procedural_forge';
      }
    } else {
      const out = await forgeMissing3DAssets({
        missingToForge: diff.missingToForge,
        topic,
        era: effEra,
        isHistorical: effHist,
        localLlm,
        fetchImpl
      });
      forgedBlueprints = out.forgedBlueprints;
      sources = out.sources;
    }
  }

  // Merge saved + newly forged blueprints into screenplay.customBlueprints
  const combinedBlueprints = {
    ...(screenplay && screenplay.customBlueprints && typeof screenplay.customBlueprints === 'object' ? screenplay.customBlueprints : {})
  };
  for (const saved of diff.matchedSavedBlueprints) {
    if (saved && saved.id && saved.blueprint) {
      const repaired = parametricKit.validateAndRepairMeasuredBlueprint(saved.blueprint, saved);
      combinedBlueprints[saved.id] = repaired;
      sources[saved.id] = (repaired !== saved.blueprint) ? 'parametric_kit_v3' : 'saved_blueprint';
    }
  }
  for (const [k, spec] of Object.entries(forgedBlueprints)) {
    combinedBlueprints[k] = parametricKit.validateAndRepairMeasuredBlueprint(spec, { id: k });
  }

  // Save per-job forged blueprints cleanly inside jobDir/forged_blueprints/ (never pollutes git repo!)
  if (jobDir && Object.keys(forgedBlueprints).length) {
    try {
      const outDir = path.join(jobDir, 'forged_blueprints');
      fs.mkdirSync(outDir, { recursive: true });
      for (const [k, spec] of Object.entries(forgedBlueprints)) {
        fs.writeFileSync(path.join(outDir, `${k}.json`), JSON.stringify(spec, null, 2), 'utf8');
      }
    } catch {}
  }

  // Attach GLB paths, customKeys, and non-colliding environmentSpec backdrop props onto screenplay!
  if (screenplay && typeof screenplay === 'object') {
    screenplay.customBlueprints = combinedBlueprints;
    const scenes = Array.isArray(screenplay.scenes) ? screenplay.scenes : [];
    for (let i = 0; i < scenes.length; i++) {
      const sc = scenes[i];
      if (!sc || typeof sc !== 'object') continue;
      const props = (Array.isArray(sc.props) ? sc.props : [])
        .filter((p) => p && !isNonMountableAmbientOrStructuralId(p.id || p.propId || p.name, sc.setting))
        .slice();
      const existingIds = new Set(props.map((p) => normId(p && p.id)));

      for (const p of props) {
        if (!p || typeof p !== 'object') continue;
        const pid = normId(p.id);
        const mount = parametricKit.resolveDefaultMountForProp(pid, p.surface, p.y);
        p.surface = mount.surface;
        if (p.y == null || (mount.surface === 'wall' && Number(p.y) < 0.7) || (mount.surface === 'tabletop' && Number(p.y) < 0.45)) {
          p.y = mount.y;
        }
        const glb = matchGlbForId(pid, inventory);
        if (glb && !p.glbFile) {
          p.glbFile = glb.publicPath;
          p.targetHeight = Number(p.targetHeight) > 0 ? Number(p.targetHeight) : glb.targetHeight;
        } else if (combinedBlueprints[pid] && !p.customKey && !inventory.builtinPropIds.has(pid)) {
          p.customKey = pid;
        }
        if (combinedBlueprints[pid] && Array.isArray(combinedBlueprints[pid].dimensionsM) && !p.dimensionsM) {
          p.dimensionsM = combinedBlueprints[pid].dimensionsM;
        }
      }

      // Mount environmentSpec farHorizon & midground entries as background props (z <= -1.35)
      const env = sc.environmentSpec && typeof sc.environmentSpec === 'object' ? sc.environmentSpec : null;
      if (env) {
        const bgCandidates = [
          ...(Array.isArray(env.farHorizon) ? env.farHorizon : []).map((x) => ({ raw: x, z: -2.45 })),
          ...(Array.isArray(env.midground) ? env.midground : []).map((x) => ({ raw: x, z: -1.55 }))
        ];
        let bgSlot = 0;
        for (const cand of bgCandidates) {
          const entry = parseAssetEntry(cand.raw);
          if (!entry || existingIds.has(entry.id) || isNonMountableAmbientOrStructuralId(entry.id, sc.setting)) continue;
          const glb = matchGlbForId(entry.id, inventory);
          const bp = combinedBlueprints[entry.id];
          if (!glb && !bp && !inventory.builtinPropIds.has(entry.id)) continue;
          if (props.length >= 13) break;
          const bx = bgSlot % 2 === 0 ? -1.42 - Math.min(0.6, bgSlot * 0.14) : 1.42 + Math.min(0.6, bgSlot * 0.14);
          props.push({
            id: glb ? glb.id : entry.id,
            labelTr: entry.labelTr,
            x: Number(bx.toFixed(2)),
            z: cand.z,
            surface: 'ground',
            scale: glb ? 1.0 : 0.92,
            ...(glb ? { glbFile: glb.publicPath, targetHeight: glb.targetHeight } : {}),
            ...(bp && !glb ? { customKey: entry.id } : {}),
            fromEnvironmentSpec: true
          });
          existingIds.add(entry.id);
          bgSlot += 1;
        }
      }

      sc.props = props;
    }
  }

  return {
    inventorySummary: {
      totalGlbFiles: inventory.glbAssets.length,
      totalSavedBlueprints: inventory.savedBlueprints.length,
      totalBuiltinProps: inventory.builtinPropIds.size
    },
    matchedGlbs: diff.matchedGlbs,
    matchedBuiltins: diff.matchedBuiltins,
    matchedSavedBlueprints: diff.matchedSavedBlueprints,
    forgedCount: Object.keys(forgedBlueprints).length,
    forgedBlueprints,
    combinedBlueprints,
    sources
  };
}

function compileAssetForgeMasterDocument({ topic = '', screenplay = {}, forgeResult = {} } = {}) {
  const lines = [];
  const glbs = Array.isArray(forgeResult.matchedGlbs) ? forgeResult.matchedGlbs : [];
  const savedBps = Array.isArray(forgeResult.matchedSavedBlueprints) ? forgeResult.matchedSavedBlueprints : [];
  const builtins = Array.isArray(forgeResult.matchedBuiltins) ? forgeResult.matchedBuiltins : [];
  const forged = forgeResult.forgedBlueprints && typeof forgeResult.forgedBlueprints === 'object'
    ? forgeResult.forgedBlueprints
    : {};
  const sources = forgeResult.sources && typeof forgeResult.sources === 'object' ? forgeResult.sources : {};
  const inv = forgeResult.inventorySummary || {};
  const scenes = Array.isArray(screenplay && screenplay.scenes) ? screenplay.scenes : [];

  lines.push(`# 2. GÖRSEL SENARYO — GLB EŞLEŞTİRME VE EKSİK 3D ÇİZİM PAKETİ (ASSET FORGE)`);
  lines.push(``);
  lines.push(`- **Konu:** ${topic || '(belirtilmedi)'}`);
  lines.push(`- **Dönem / Atmosfer:** ${screenplay.era || 'modern_everyday'} (${screenplay.isHistorical ? 'Tarihi / Dönem' : 'Modern'})`);
  lines.push(`- **Yüklü GLB Arşivi:** ${inv.totalGlbFiles || 0} dosya (\`assets/3d/models/\`)`);
  lines.push(`- **Kayıtlı Hazır 3D Blueprint:** ${inv.totalSavedBlueprints || 0} dosya (\`assets/3d/blueprints/\`)`);
  lines.push(`- **Bu Videoda Kullanılan Aktif GLB:** ${glbs.length} adet`);
  lines.push(`- **Bu Videoda Yeniden Çizilen (Eksik) 3D Nesne:** ${Object.keys(forged).length} adet`);
  lines.push(`- **Kullanılan Kayıtlı Blueprint:** ${savedBps.length} adet`);
  lines.push(`- **Kullanılan Yerleşik Kütüphane Nesnesi / El Eşyası:** ${builtins.length} adet`);
  lines.push(``);

  lines.push(`---`);
  lines.push(`## BÖLÜM 1 — AKTİF .GLB 3D DOSYALARI (assets/3d/models/)`);
  if (!glbs.length) {
    lines.push(`- Bu videoda doğrudan eşleşen harici \`.glb\` modeli yok; tüm eksik nesneler Bölüm 3'te özel olarak çizildi.`);
  } else {
    for (const g of glbs) {
      lines.push(`### GLB: \`${g.id}\``);
      lines.push(`- Dosya Yolu: \`${g.publicPath}\``);
      lines.push(`- Hedef Boy: ${g.targetHeight} m | Dönem: ${g.era} | Montaj Yuvası: \`${g.mountSocket}\``);
      lines.push(`- Kullanıldığı Sahneler: ${g.scenesUsed.length ? g.scenesUsed.map((s) => `Sahne ${s + 1}`).join(', ') : 'Genel'}`);
      lines.push(``);
    }
  }

  lines.push(`---`);
  lines.push(`## BÖLÜM 2 — YERLEŞİK KÜTÜPHANE & KAYITLI BLUEPRINT EŞLEŞMELERİ`);
  if (builtins.length) {
    lines.push(`### Yerleşik 3D Nesneler / El Eşyaları`);
    for (const b of builtins) {
      lines.push(`- \`${b.id}\` · tür=\`${b.kind}\` · yuva=\`${b.mountSocket}\` · sahneler=[${(b.scenesUsed || []).map((s) => s + 1).join(', ') || 'genel'}]`);
    }
    lines.push(``);
  }
  if (savedBps.length) {
    lines.push(`### Kayıtlı JSON Blueprint Dosyaları (\`assets/3d/blueprints/\`)`);
    for (const sb of savedBps) {
      const partCount = sb.blueprint && Array.isArray(sb.blueprint.parts) ? sb.blueprint.parts.length : 0;
      lines.push(`- \`${sb.id}\` · parça=${partCount} · yerleşim=\`${sb.blueprint && sb.blueprint.placement || 'ground'}\` · yuva=\`${sb.mountSocket}\` · sahneler=[${(sb.scenesUsed || []).map((s) => s + 1).join(', ') || 'genel'}]`);
    }
    lines.push(``);
  }
  if (!builtins.length && !savedBps.length) {
    lines.push(`- Yerleşik veya kayıtlı ek eşleşme yok.`);
    lines.push(``);
  }

  lines.push(`---`);
  lines.push(`## BÖLÜM 3 — EKSİK OLUP BU VİDEO İÇİN ÇİZİLEN ÖZEL 3D NESNELER (PARÇA PARÇA CAD)`);
  const forgedEntries = Object.entries(forged);
  if (!forgedEntries.length) {
    lines.push(`- Eksik özel nesne yok; senaryodaki tüm varlıklar mevcut .glb ve blueprint kütüphanesinde bulundu.`);
    lines.push(``);
  } else {
    for (const [id, spec] of forgedEntries) {
      const parts = Array.isArray(spec.parts) ? spec.parts : [];
      const bounds = parametricKit.computePartsBoundsM(parts);
      const dims = Array.isArray(spec.dimensionsM) && spec.dimensionsM.length >= 3 ? spec.dimensionsM : bounds.dimensionsM;
      const dimsCm = dims.map((n) => Math.round((Number(n) || 0) * 1000) / 10);
      const surf = spec.defaultSurface || spec.placement || 'ground';
      const mountY = spec.defaultMountY != null ? Number(spec.defaultMountY).toFixed(2) : '0.00';
      lines.push(`### Özel Çizim: \`${id}\` — ${spec.name || id}`);
      lines.push(`- Üretim Kaynağı: \`${sources[id] || 'forge'}\`${spec.interactive ? ` · **[ETKİLEŞİMLİ: ${spec.interactionType || 'trigger'}]**` : ''}`);
      lines.push(`- **Toplam Gerçek Ölçü:** \`${dimsCm[0]} × ${dimsCm[1]} × ${dimsCm[2]} cm\` (\`${dims.map((n) => Number(n).toFixed(3)).join(' × ')} m\`) | **Montaj Yüzeyi / Yüksekliği:** \`${surf}\` (\`y=${mountY}m\`) | **Toplam Parça:** **${parts.length}**`);
      if (spec.notesTr) lines.push(`- **Tasarım Notu:** ${spec.notesTr}`);
      lines.push(``);
      lines.push(`| # | Şekil | Rol | Konum [x, y, z] (m) | Ölçü [G×Y×D cm] | Döndürme [rx, ry, rz] | Renk | Pürüz. | Metal | Opaklık | Anim |`);
      lines.push(`|---|---|---|---|---|---|---|---|---|---|---|`);
      parts.forEach((p, pi) => {
        const pos = Array.isArray(p.pos) ? `[${p.pos.map((n) => Number(n).toFixed(3)).join(', ')}]` : '[0, 0, 0]';
        const szCm = Array.isArray(p.dimensionsCm) && p.dimensionsCm.length >= 3
          ? `${p.dimensionsCm[0]}×${p.dimensionsCm[1]}×${p.dimensionsCm[2]}`
          : (Array.isArray(p.size) ? p.size.map((n) => Math.round(Number(n) * 1000) / 10).join('×') : '20×20×20');
        const rot = Array.isArray(p.rot) ? `[${p.rot.map((n) => Number(n).toFixed(2)).join(', ')}]` : '[0, 0, 0]';
        lines.push(`| ${pi + 1} | \`${p.shape}\` | \`${p.partRole || 'body'}\` | ${pos} | ${szCm} | ${rot} | \`${p.color || '#38BDF8'}\` | ${Number(p.roughness != null ? p.roughness : 0.42).toFixed(2)} | ${Number(p.metalness || 0).toFixed(2)} | ${Number(p.opacity != null ? p.opacity : 1).toFixed(2)} | \`${p.anim || 'none'}\` |`);
      });
      lines.push(``);
    }
  }

  lines.push(`---`);
  lines.push(`## BÖLÜM 4 — SAHNE SAHNE MONTAJ, EL YUVASI VE FİZİK YÖRÜNGE HARİTASI`);
  for (let i = 0; i < scenes.length; i++) {
    const sc = scenes[i] || {};
    const sIdx = Number.isInteger(Number(sc.sceneIndex)) ? Number(sc.sceneIndex) : i;
    lines.push(`### Sahne ${sIdx + 1} — \`${sc.setting || 'modern_studio_3d'}\` (Hava: \`${sc.weather || 'sunny'}\`, Mod: \`${sc.mood || 'bright_day'}\`)`);
    const props = Array.isArray(sc.props) ? sc.props : [];
    if (!props.length) {
      lines.push(`- Sahne zemini/duvarı: ek prop yok.`);
    } else {
      for (const p of props) {
        const srcTag = p.glbFile ? `GLB(${p.glbFile})` : (p.customKey ? `ÖZEL(${p.customKey})` : `YERLEŞİK(${p.id})`);
        const traj = p.trajectory && p.trajectory.type && p.trajectory.type !== 'static'
          ? ` · YÖRÜNGE=\`${p.trajectory.type}\` [%${Math.round((Number(p.trajectory.startPct) || 0) * 100)}→%${Math.round((Number(p.trajectory.endPct) || 1) * 100)}]`
          : '';
        lines.push(`- Prop \`${p.id}\`: ${srcTag} · konum=(x=${Number(p.x || 0).toFixed(2)}, y=${Number(p.y || 0).toFixed(2)}, z=${Number(p.z || 0).toFixed(2)}) · yüzey=\`${p.surface || 'ground'}\` · ölçek=${Number(p.scale || 1).toFixed(2)}${p.attachedToActorSeat ? ' · [KARAKTER ALTI KOLTUK KİLİTLİ]' : ''}${traj}`);
      }
    }
    for (const a of (Array.isArray(sc.actors) ? sc.actors : [])) {
      const lh = a.leftHandItem && a.leftHandItem !== 'none' ? a.leftHandItem : 'boş';
      const rh = a.rightHandItem && a.rightHandItem !== 'none' ? a.rightHandItem : 'boş';
      const lhSrc = lh !== 'boş' ? (forged[normId(lh)] ? 'ÖZEL' : 'YERLEŞİK') : '-';
      const rhSrc = rh !== 'boş' ? (forged[normId(rh)] ? 'ÖZEL' : 'YERLEŞİK') : '-';
      lines.push(`- Karakter \`${a.castId}\` Eller: sol=\`${lh}\` (${lhSrc}) | sağ=\`${rh}\` (${rhSrc}) | eğilme=${Number(a.torsoLean || 0).toFixed(2)} rad | gözKırpma=[${Array.isArray(a.blinkAtPct) ? a.blinkAtPct.join(', ') : ''}] | tekGöz=${a.wink || 'none'}`);
    }
    lines.push(``);
  }

  const markdown = lines.join('\n');
  return {
    markdown,
    lineCount: lines.length,
    json: {
      topic,
      era: screenplay.era || 'modern_everyday',
      inventorySummary: inv,
      matchedGlbs: glbs,
      matchedBuiltins: builtins,
      matchedSavedBlueprints: savedBps.map((x) => ({ id: x.id, mountSocket: x.mountSocket, scenesUsed: x.scenesUsed })),
      forgedCount: forgedEntries.length,
      forgedBlueprints: forged,
      sources
    }
  };
}

module.exports = {
  GLB_SEMANTIC_ALIASES,
  STORYKIT_BUILTIN_PROPS,
  BUILTIN_HAND_ITEMS,
  buildInstalled3DInventory,
  matchGlbForId,
  diffScreenplayMissingAssets,
  buildProceduralBlueprintForItem,
  forgeMissing3DAssets,
  prepareAssetsForScreenplay,
  compileAssetForgeMasterDocument
};
