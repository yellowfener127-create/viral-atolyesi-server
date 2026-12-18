/**
 * Tam Boyutlu 3D Oyun Motoru Yönetmeni (World3D Director).
 * - 25 3D dünya + 60 3D obje + Gemini'nin kayıtlı/yeni JSON blueprint'lerini yönetir.
 * - Opsiyonel kullanıcı kamera promptu (`cameraPrompt`) ile gerçek 3D kamera hareketlerini
 *   ve "içine dalma" (dive_into_head, dive_into_screen, dive_into_window) geçişlerini kurgular.
 * - Eksik yeni 3D obje gerektiğinde blueprint üretip `assets/3d/blueprints/` içine kalıcı kaydeder.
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
  myths: ['ancient_arena_3d', 'great_wall_mountains_3d', 'stormy_skyline_3d', 'science_lab_3d', 'museum_gallery_3d', 'modern_studio_3d'],
  chaos: ['office_boardroom_3d', 'cafe_interior_3d', 'cozy_living_room_3d', 'city_street_park_3d', 'split_comparison_stage_3d', 'modern_studio_3d'],
  therapy: ['brain_neural_tunnel_3d', 'ocean_abyss_3d', 'space_cosmos_3d', 'bedroom_night_3d', 'forest_meadow_3d', 'modern_studio_3d'],
  origins: ['historic_workshop_3d', 'airplane_cabin_3d', 'factory_floor_3d', 'time_tunnel_3d', 'museum_gallery_3d', 'modern_studio_3d'],
  whatif: ['luxury_mansion_3d', 'rooftop_hero_3d', 'football_stadium_3d', 'hospital_room_3d', 'bank_vault_3d', 'office_boardroom_3d', 'modern_studio_3d']
});

const VALID_VFX = new Set(['none', 'floating_dust', 'sunbeams', 'neural_pulses', 'sparks', 'bubbles', 'lightning_storm', 'money_rain', 'confetti']);
const VALID_POSES = new Set(['neutral', 'explain', 'point_up', 'shock', 'defensive', 'thinking', 'wave', 'hold_phone']);
const VALID_EXPRESSIONS = new Set(['neutral', 'happy', 'shocked', 'worried', 'curious', 'angry']);

let cachedWorld3DBundle = null;

function isMoneyTopic(text) {
  return /\b(money|dollar|cash|billion|million|wealth|rich|salary|income|bank|lottery|euro|coin|finance|profit|para|milyar|milyon|zengin|maaş|banka|dolar)\b/i.test(String(text || ''));
}

function guessWorld3DFromText(text, nicheId = 'chaos', fallbackIdx = 0) {
  const s = String(text || '').toLowerCase();
  if (/lightning|thunder|storm|skyscraper|yıldırım|şimşek|gökdelen/.test(s)) return 'stormy_skyline_3d';
  if (/brain|mind|neuron|amygdala|memory|beyin|sinir|hafıza/.test(s)) return 'brain_neural_tunnel_3d';
  if (/ocean|whale|fish|sea|underwater|okyanus|balina|balık|deniz/.test(s)) return 'ocean_abyss_3d';
  if (/space|planet|astronaut|cosmos|rocket|moon|uzay|gezegen|astronot/.test(s)) return 'space_cosmos_3d';
  if (/airplane|flight|cabin|window|plane|uçak|kabin|pencere/.test(s)) return 'airplane_cabin_3d';
  if (/great wall|china|çin seddi|mountain|dağ/.test(s)) return 'great_wall_mountains_3d';
  if (/viking|roman|gladiator|ancient|arena|myth|antik|efsane|tarih/.test(s)) return 'ancient_arena_3d';
  if (/stadium|football|soccer|goal|stadyum|futbol/.test(s)) return 'football_stadium_3d';
  if (/hospital|doctor|patient|hastane|doktor/.test(s)) return 'hospital_room_3d';
  if (/vault|bank|atm|5 million|billionaire|banka|kasa/.test(s)) return 'bank_vault_3d';
  if (/mansion|luxury|jet|villa|malikane|lüks/.test(s)) return 'luxury_mansion_3d';
  if (/hero|spider|rooftop|kahraman|çatı/.test(s)) return 'rooftop_hero_3d';
  if (/lab|scientist|experiment|dna|taste|tongue|bilim|deney/.test(s)) return 'science_lab_3d';
  if (/workshop|invent|patent|beanie|watch|atölye|icat/.test(s)) return 'historic_workshop_3d';
  if (/factory|machine|production|fabrika|üretim/.test(s)) return 'factory_floor_3d';
  if (/time|century|timeline|era|zaman|yüzyıl/.test(s)) return 'time_tunnel_3d';
  if (/sleep|bed|night|dream|uyku|gece|yatak/.test(s)) return 'bedroom_night_3d';
  if (/forest|tree|nature|orman|doğa/.test(s)) return 'forest_meadow_3d';
  if (/cafe|coffee|espresso|kafe|kahve/.test(s)) return 'cafe_interior_3d';
  if (/living room|sofa|family|home|ev|oturma|kanepe/.test(s)) return 'cozy_living_room_3d';
  if (/street|park|crowd|walk|sokak|kalabalık/.test(s)) return 'city_street_park_3d';
  if (/vs|versus|myth vs|compare|karşılaştır/.test(s)) return 'split_comparison_stage_3d';
  if (/office|boss|manager|meeting|work|ofis|patron|toplantı/.test(s)) return 'office_boardroom_3d';

  const pool = NICHE_WORLD_POOLS[String(nicheId || '').toLowerCase()] || NICHE_WORLD_POOLS.chaos;
  return pool[Math.abs(fallbackIdx) % pool.length];
}

function guessProp3DFromText(text, fallbackIdx = 0) {
  const s = String(text || '').toLowerCase();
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

function guessVfxFromWorld(worldId, text, allowMoney) {
  if (worldId === 'stormy_skyline_3d') return 'lightning_storm';
  if (worldId === 'brain_neural_tunnel_3d') return 'neural_pulses';
  if (worldId === 'ocean_abyss_3d') return 'bubbles';
  if (worldId === 'space_cosmos_3d' || worldId === 'time_tunnel_3d') return 'sparks';
  if ((worldId === 'bank_vault_3d' || worldId === 'luxury_mansion_3d') && (allowMoney || isMoneyTopic(text))) return 'money_rain';
  if (worldId === 'cafe_interior_3d' || worldId === 'forest_meadow_3d') return 'sunbeams';
  return 'floating_dust';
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

  // 1) Cast Map (yan karakterler normalize + kafa aksesuarı çakışması engeli)
  const rawCast = (rawPlan.castMap && typeof rawPlan.castMap === 'object') ? rawPlan.castMap : {};
  const castMap = {};
  Object.keys(rawCast).forEach((k, idx) => {
    const rawC = rawCast[k];
    const norm = directorEngine.normalizeCastCharacter(rawC, idx);
    if (!rawC || !rawC.headwear || rawC.headwear === 'none') {
      norm.headwear = 'none';
    }
    castMap[k] = norm;
  });

  // 2) Özel JSON 3D Blueprint'leri sanitize edip havuza kalıcı kaydet (kütüphane büyüsün)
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
  let prevExitPortal = 'none';

  const scenes = timedScenes.map((ts, idx) => {
    const raw = rawScenes[idx] || {};
    const combined = `${topic} ${ts.text || ''}`;

    // Dünya seçimi (ardışık 2 sahnede aynı dünya YASAK!)
    let worldId = validWorldIds.has(raw.worldId) ? raw.worldId : guessWorld3DFromText(combined, nicheId, idx);
    if (worldId === prevWorldId) {
      const alt = guessWorld3DFromText(ts.text || '', nicheId, idx + 2);
      worldId = alt !== prevWorldId
        ? alt
        : (cat.worlds.find((w) => w.id !== prevWorldId && w.id !== 'modern_studio_3d') || cat.worlds[0]).id;
    }
    prevWorldId = worldId;
    const wMeta = world3dCatalog.getWorldMeta(worldId);
    const anchors = (wMeta && wMeta.anchors) || {};

    // VFX (money_rain yalnızca para temalı konularda!)
    let vfx = VALID_VFX.has(raw.vfx) ? raw.vfx : guessVfxFromWorld(worldId, combined, allowMoney);
    if (vfx === 'money_rain' && !allowMoney && !isMoneyTopic(ts.text)) {
      vfx = guessVfxFromWorld(worldId, ts.text || '', false);
    }

    // Aktörler (en fazla 2, sıfır çakışma)
    const rawActors = Array.isArray(raw.actors) && raw.actors.length
      ? raw.actors.slice(0, 2)
      : [{ isHost: true, pose: idx === 0 ? 'explain' : 'neutral', expression: 'curious' }];

    const hasTwo = rawActors.length >= 2;
    const actors = rawActors.map((a, aIdx) => {
      const isHost = a.isHost !== false && (!a.castId || a.castId === 'host' || a.castId === hostAccount);
      const castId = isHost ? 'host' : String(a.castId || `GUEST_${aIdx + 1}`);
      if (!isHost && !castMap[castId]) {
        castMap[castId] = directorEngine.normalizeCastCharacter(a.character || {}, aIdx + idx + 1);
        if (!a.character || !a.character.headwear) castMap[castId].headwear = 'none';
      }
      const defPos = hasTwo
        ? (aIdx === 0 ? (anchors.actorA || [-0.62, 0, 0.35]) : (anchors.actorB || [0.62, 0, 0.35]))
        : [-0.46, 0, 0.35];
      return {
        isHost,
        castId,
        position: defPos,
        rotationY: aIdx === 0 ? (hasTwo ? 0.24 : 0.16) : -0.24,
        pose: VALID_POSES.has(a.pose) ? a.pose : (aIdx === 0 ? 'explain' : 'neutral'),
        expression: VALID_EXPRESSIONS.has(a.expression) ? a.expression : 'curious',
        talking: a.talking !== false && aIdx === 0,
        walk: Boolean(a.walk),
        phoneText: String(a.phoneText || '').slice(0, 28)
      };
    });

    // Hero Prop (built-in 60 veya kayıtlı/yeni custom blueprint)
    let heroProp = null;
    if (raw.heroProp && typeof raw.heroProp === 'object') {
      const pid = String(raw.heroProp.id || '').trim();
      const cKey = raw.heroProp.customKey ? world3dCatalog.sanitizeBlueprintId(raw.heroProp.customKey) : '';
      if (pid === 'custom' && cKey && customBlueprints[cKey]) {
        heroProp = {
          id: 'custom',
          customKey: cKey,
          label: String(raw.heroProp.label || '').slice(0, 22),
          position: hasTwo ? [0, 2.15, -0.35] : [0.55, 1.82, -0.25],
          scale: Math.max(0.65, Math.min(1.2, Number(raw.heroProp.scale) || 0.92))
        };
      } else if (validPropIds.has(pid)) {
        heroProp = {
          id: pid,
          label: String(raw.heroProp.label || '').slice(0, 22),
          subtitle: String(raw.heroProp.subtitle || '').slice(0, 32),
          accentColor: raw.heroProp.accentColor || '#FACC15',
          position: hasTwo ? [0, 2.15, -0.35] : [0.55, 1.82, -0.25],
          scale: Math.max(0.65, Math.min(1.2, Number(raw.heroProp.scale) || 0.92))
        };
      }
    }
    if (!heroProp && (!hasTwo || idx % 2 === 0)) {
      heroProp = {
        id: guessProp3DFromText(combined, idx),
        position: hasTwo ? [0, 2.15, -0.35] : [0.55, 1.82, -0.25],
        scale: 0.92
      };
    }

    // Kamera & Portal Dalışları
    const rawCam = (raw.camera && typeof raw.camera === 'object') ? raw.camera : {};
    const move = validMoves.has(rawCam.move)
      ? rawCam.move
      : (hasTwo && idx % 3 === 1 ? 'over_the_shoulder' : cat.cameraMoves[idx % cat.cameraMoves.length].id);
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
      : ((worldId === 'modern_studio_3d' || worldId === 'cafe_interior_3d' || worldId === 'science_lab_3d')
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
    `You are the Lead 3D Game-Engine Film Director for a vertical 1080x1920 animated short video.`,
    `TOPIC: "${topic}"`,
    fact ? `FACT/ESSENCE: "${fact}"` : '',
    `NICHE: ${nicheId} | HOST MASCOT: ${hostAccount} (always keep isHost=true for narrator, never override host appearance).`,
    cameraPrompt ? `USER'S EXPLICIT 3D CAMERA INSTRUCTION (MUST FOLLOW FAITHFULLY): "${cameraPrompt}"` : '',
    ``,
    `AVAILABLE 3D CATALOG:`,
    `- Worlds (25, pick distinct consecutive worlds!): ${catalogSummary.worlds.map((w) => w.id).join(', ')}`,
    `- Props (60 built-in): ${catalogSummary.props.slice(0, 60).join(', ')}`,
    catalogSummary.savedCustomBlueprints.length ? `- Previously Saved Custom 3D Blueprints (reusable): ${catalogSummary.savedCustomBlueprints.join(', ')}` : '',
    `- Camera Moves (12): ${catalogSummary.cameraMoves.join(' | ')}`,
    `- Portal Exit Transitions: ${catalogSummary.portalTransitions.join(' | ')}`,
    ``,
    `TIMED SCENES (${timedScenes.length}):`,
    ...timedScenes.map((s, idx) => `Scene ${idx} (${(s.durationFrames / 30).toFixed(2)}s): "${s.text}"`),
    ``,
    `OUTPUT STRICT JSON ONLY:`,
    `{`,
    `  "castMap": { "<guest_id>": { "skinColor": "#F3CFB6", "hairStyle": "short|spiky|buzz|curly|long|bob|ponytail", "hairColor": "#2B1F1B", "outfit": "tee|hoodie|jacket|suit|cardigan|coat|jersey", "topColor": "#EA580C", "glasses": "none|round|square", "headwear": "none|cap|beanie|headband" } },`,
    `  "customBlueprints": { "<new_obj_key>": { "id": "<new_obj_key>", "name": "...", "scale": 1.0, "parts": [{ "shape": "roundedBox|box|sphere|cylinder|capsule|cone|torus", "pos": [x,y,z], "size": [w,h,d], "rot": [rx,ry,rz], "color": "#HEX", "metalness": 0.2, "roughness": 0.4, "anim": "none|spin|bob|pulse|swing" }] } },`,
    `  "scenes": [`,
    `    {`,
    `      "sceneIndex": 0,`,
    `      "worldId": "<from 25 worlds>",`,
    `      "vfx": "none|floating_dust|sunbeams|neural_pulses|sparks|bubbles|lightning_storm|money_rain|confetti",`,
    `      "topBanner": "<optional short uppercase CTA>",`,
    `      "board": { "badge": "KEY", "title": "SHORT TITLE", "subtitle": "concise takeaway" },`,
    `      "camera": { "move": "<from 12 cameraMoves>", "exitPortal": "<optional dive_into_head|dive_into_screen|dive_into_window|cut_punch when transitioning cleanly into mind/screen/outside>" },`,
    `      "actors": [{ "isHost": true, "pose": "neutral|explain|point_up|shock|defensive|thinking|wave|hold_phone", "expression": "neutral|happy|shocked|worried|curious|angry", "phoneText": "" }],`,
    `      "heroProp": { "id": "<built-in prop id OR custom>", "customKey": "<only if id==='custom'>", "label": "SHORT LABEL", "subtitle": "" }`,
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
    `Build a sculpted stylized 3D object blueprint (8 to 20 clean Three.js geometry parts, Roblox/Toy-3D hybrid style) for: "${cleanPrompt}".`,
    name ? `Desired object id/name: "${name}".` : '',
    `Return ONLY valid JSON: { "id": "snake_case_id", "name": "Human Readable Title", "scale": 1.0, "floatBob": true, "spinSpeed": 0.45, "parts": [ { "shape": "roundedBox|box|sphere|cylinder|capsule|cone|torus", "pos": [x,y,z], "size": [w,h,d], "rot": [rx,ry,rz], "color": "#HEX", "metalness": 0.0-1.0, "roughness": 0.1-1.0, "emissive": "#HEX_OR_EMPTY", "emissiveIntensity": 0-2, "anim": "none|spin|bob|pulse|swing" } ] }`,
    `Keep all part positions within [-0.8, 0.8] and part sizes within [0.08, 1.4] so the assembled 3D model is tight and cohesive.`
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
  const totalFrames = Math.max(30, cursor);

  console.log(`\n[world-3d] STEP 1: Planning Full 3D Game-Engine Film (host=${hostAccount}, worlds=25, props=60, scenes=${timedScenes.length})...`);
  let rawPlan = {};
  let directorModel = 'deterministic_fallback';
  try {
    const planned = await planWorld3DFilm({ topic, fact, timedScenes, nicheId, hostAccount, cameraPrompt, apiKey, apiKeys });
    rawPlan = planned.rawPlan;
    directorModel = planned.model;
  } catch (err) {
    console.warn(`[world-3d] Gemini 3D planner skipped (${String(err && err.message || err).slice(0, 140)}), using deterministic 3D plan.`);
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
  guessWorld3DFromText,
  guessProp3DFromText,
  sanitizeWorld3DPlan,
  planWorld3DFilm,
  generateSingleCustomBlueprint,
  renderWorld3DFilm
};
