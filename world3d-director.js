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
  'place_on_table', 'hand_over', 'stir_pot', 'sit', 'guard_stance', 'open_door', 'ride_horse'
]);
const VALID_EXPRESSIONS = new Set(['neutral', 'happy', 'shocked', 'worried', 'curious', 'angry']);
const VALID_HELD_ITEMS = new Set(['none', 'briefcase', 'paper', 'ladle', 'lantern', 'cup', 'bag']);

const GROUNDED_PROP_IDS = new Set([
  'luxury_sedan_3d',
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
      position: [0, 0, -0.3],
      placement: 'ground',
      scale: 1.0
    });
    autoProps.push({
      id: 'black_briefcase_3d',
      position: isReveal ? [-0.08, 0.90, -0.18] : [-0.88, 1.06, 0.15],
      moveTo: [-0.08, 0.90, -0.18],
      placement: 'tabletop',
      animAction: isReveal ? 'open_lid' : 'none',
      scale: 0.95
    });
    if (isReveal) {
      autoProps.push({
        id: 'bank_deeds_papers_3d',
        position: [0.35, 0.90, -0.1],
        moveTo: [0.55, 0.90, -0.05],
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
      { isHost: false, castId: 'DAD', position: [-0.88, 0, 0.25], rotationY: 0.35, pose: isReveal ? 'explain' : 'place_on_table', heldItem: isReveal ? 'paper' : 'briefcase', expression: isReveal ? 'serious' : 'neutral', talking: true },
      { isHost: true, castId: 'host', position: [0.88, 0, 0.28], rotationY: -0.32, pose: isReveal ? 'shock' : 'thinking', expression: isReveal ? 'shocked' : 'curious', talking: false }
    );
    if (/mom|doorway|anne|family/.test(s)) {
      autoActors.push({ isHost: false, castId: 'MOM', position: [0.05, 0, -1.55], rotationY: 0, pose: 'wave', expression: 'happy', talking: false });
    }
    suggestedCam = isReveal ? 'dolly_push_in' : 'establishing_wide';
  }
  // 2) Sabah kapı önü / 2 koruma / Lüks siyah araba
  else if (/(bodyguard|luxury car|gleaming.*car|outside your apartment|koruma|lüks araba|apartman)/.test(s)) {
    suggestedWorld = 'apartment_curb_3d';
    autoProps.push({
      id: 'luxury_sedan_3d',
      position: [-0.65, 0, -1.25],
      moveTo: [0.05, 0, -1.15],
      rotationY: 0.14,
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
      { isHost: true, castId: 'host', position: [-1.05, 0, 0.55], rotationY: 0.28, pose: 'shock', expression: 'shocked', talking: false },
      { isHost: false, castId: 'DAD', position: [-0.35, 0, 0.18], moveTo: [-0.15, 0, -0.25], rotationY: 0.2, pose: 'explain', expression: 'happy', talking: true },
      { isHost: false, castId: 'BODYGUARD_1', position: [0.42, 0, -0.15], rotationY: -0.22, pose: 'open_door', expression: 'neutral', talking: false },
      { isHost: false, castId: 'BODYGUARD_2', position: [1.05, 0, 0.25], rotationY: -0.32, pose: 'guard_stance', expression: 'neutral', talking: false }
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
      { isHost: true, castId: 'host', position: [-0.9, 0, 0.45], rotationY: 0.25, pose: 'thinking', expression: 'curious', talking: true },
      { isHost: false, castId: 'DAD', position: [-0.15, 0, 0.35], rotationY: -0.15, pose: 'explain', heldItem: isCar ? 'none' : 'bag', expression: 'worried', talking: false }
    );
    suggestedCam = 'orbit_right';
  }
  // 4) Atıyla köye geliş & eve giriş
  else if (/(horse|rider|saddle|dismount|atını|atından|köy evine|atıyla)/.test(s)) {
    suggestedWorld = 'village_path_exterior_3d';
    autoProps.push({
      id: 'horse_3d',
      position: [-1.15, 0, -0.45],
      moveTo: [-0.55, 0, -0.45],
      rotationY: 0.35,
      placement: 'ground',
      animAction: 'trot_in',
      scale: 1.0
    });
    autoProps.push({
      id: 'wooden_doorway_3d',
      position: [1.35, 0, -2.0],
      rotationY: -0.3,
      placement: 'ground',
      animAction: 'door_open',
      scale: 0.95
    });
    autoActors.push({
      isHost: true,
      castId: 'host',
      position: [0.25, 0, 0.35],
      moveTo: [0.85, 0, -0.15],
      rotationY: -0.25,
      pose: 'explain',
      heldItem: 'lantern',
      expression: 'curious',
      talking: true
    });
    suggestedCam = 'tracking_walk';
  }
  // 5) Evin içi, şömine ve yemek hazırlayan yaşlı teyze
  else if (/(fireplace|hearth|elder|aunt|grandma|cooking|stew|pot|şömine|teyze|yemek hazırl|çorba)/.test(s)) {
    suggestedWorld = 'cottage_fireplace_3d';
    autoProps.push(
      { id: 'fireplace_hearth_3d', position: [-0.08, 0, -1.95], rotationY: 0, placement: 'ground', scale: 0.96 },
      { id: 'cooking_pot_stove_3d', position: [1.15, 0, -0.85], rotationY: -0.25, placement: 'ground', scale: 0.96 }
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
      { isHost: false, castId: 'ELDER_AUNT', position: [0.75, 0, -0.15], rotationY: 0.28, pose: 'stir_pot', heldItem: 'ladle', expression: 'happy', talking: false },
      { isHost: true, castId: 'host', position: [-0.92, 0, 0.42], rotationY: 0.32, pose: 'wave', expression: 'curious', talking: true }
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
    const sceneText = `${ts.text || ''} ${ts.visualHint || ''}`.trim();
    const combined = `${topic} ${sceneText}`;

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
    const actors = chosenRawActors.map((a, aIdx) => {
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

      const defRot = actorCount === 1 ? 0.18 : (pos[0] < -0.1 ? 0.28 : (pos[0] > 0.1 ? -0.28 : 0.04));
      return {
        isHost,
        castId,
        position: pos,
        moveTo,
        moveWindow: Array.isArray(a.moveWindow) && a.moveWindow.length >= 2 ? a.moveWindow : [0, 0.55],
        rotationY: Number.isFinite(Number(a.rotationY)) ? Number(a.rotationY) : defRot,
        toRotationY: a.toRotationY != null && Number.isFinite(Number(a.toRotationY)) ? Number(a.toRotationY) : null,
        pose: VALID_POSES.has(a.pose) ? a.pose : (aIdx === 0 ? 'explain' : 'neutral'),
        expression: VALID_EXPRESSIONS.has(a.expression) ? a.expression : 'curious',
        talking: a.talking !== false && aIdx === 0,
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
    const props = [];
    rawPropInputs.slice(0, 6).forEach((rp, rpIdx) => {
      const cleanP = sanitizePropEntry(rp, validPropIds, customBlueprints, hasTableInScene, rpIdx);
      if (cleanP) props.push(cleanP);
    });

    if (!props.length) {
      const fallbackId = guessProp3DFromText(sceneText || combined, idx);
      const fallbackClean = sanitizePropEntry({
        id: fallbackId,
        position: GROUNDED_PROP_IDS.has(fallbackId)
          ? [0.4, 0, -0.85]
          : [actorCount >= 2 ? 0 : 0.55, 1.82, -0.25],
        scale: 0.95
      }, validPropIds, customBlueprints, hasTableInScene, 0);
      if (fallbackClean) props.push(fallbackClean);
    }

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
    `- Place characters in the EXACT physical location from the sentence using up to 4 actors per scene with physical poses ("place_on_table", "hand_over", "stir_pot", "sit", "guard_stance", "open_door", "point_target", "shock", "wave", "explain") and held items ("briefcase", "paper", "ladle", "lantern", "cup", "bag") and walk paths ("moveTo": [x, 0, z]).`,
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
  guessWorld3DFromText,
  guessProp3DFromText,
  sanitizeWorld3DPlan,
  planWorld3DFilm,
  generateSingleCustomBlueprint,
  renderWorld3DFilm
};
