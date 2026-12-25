'use strict';

const aiProviderRouter = require('./ai-provider-router');

const VALID_CAM_SHOTS = [
  'wide_group',
  'medium_two',
  'closeup_hero',
  'heroic_low',
  'three_quarter_action',
  'side_two_shot',
  'over_shoulder_left',
  'over_shoulder_right',
  'closeup_dialogue'
];

const VALID_CAM_MOTIONS = [
  'push_in',
  'pull_out',
  'pan_left',
  'pan_right',
  'orbit_left',
  'orbit_right',
  'crane_up'
];

const VALID_ARM_POSES = [
  'hold_bowl_front',
  'scoop_and_pour',
  'stir_circle',
  'arm_on_neighbor_outward',
  'arm_on_shoulder',
  'point_target',
  'hand_over',
  'raise_high',
  'rest_on_hip',
  'cover_mouth',
  'facepalm',
  'drink_sip',
  'slam_down',
  'wave',
  'write_note',
  'pat_back',
  'relaxed_down'
];

const VALID_INTERACTIONS = [
  'arm_on_shoulder',
  'pour_into',
  'hand_over_object',
  'whisper_to',
  'face_to_face_argue',
  'lean_together',
  'drop_impact'
];

const VALID_HAND_ITEMS = [
  'none', 'yogurt_bowl', 'bowl', 'ladle', 'spoon', 'cup', 'mug', 'tea_glass',
  'phone', 'briefcase', 'book', 'pen', 'paper', 'newspaper', 'lantern',
  'sword', 'shield', 'gavel', 'tray', 'hammer', 'trowel', 'broom',
  'stethoscope', 'bag', 'bottle', 'key', 'flower', 'apple', 'ring_box'
];

function normalizeScreenplayObject(raw, scenes = [], topic = '') {
  const obj = (raw && typeof raw === 'object' && !Array.isArray(raw)) ? raw : {};
  const outScenes = (Array.isArray(obj.scenes) ? obj.scenes : []).map((sc, idx) => {
    const safeSc = (sc && typeof sc === 'object') ? sc : {};
    const actors = (Array.isArray(safeSc.actors) ? safeSc.actors : []).slice(0, 4).map((a) => ({
      castId: String(a.castId || '').trim(),
      slot: String(a.slot || 'center_mid').trim(),
      bodyTarget: String(a.bodyTarget || a.facing || 'camera').trim(),
      lookTarget: String(a.lookTarget || a.bodyTarget || a.facing || 'camera').trim(),
      pose: String(a.pose || 'explain').trim(),
      leftHandItem: String(a.leftHandItem || 'none').trim(),
      rightHandItem: String(a.rightHandItem != null ? a.rightHandItem : (a.heldItem || 'none')).trim(),
      leftArmPose: String(a.leftArmPose || '').trim(),
      rightArmPose: String(a.rightArmPose || '').trim(),
      expression: String(a.expression || 'curious').trim(),
      dialogueQuote: String(a.dialogueQuote || '').trim(),
      actionBeats: Array.isArray(a.actionBeats) ? a.actionBeats.slice(0, 4) : []
    })).filter((a) => a.castId);
    const interactions = (Array.isArray(safeSc.interactions) ? safeSc.interactions : []).slice(0, 4).map((it) => ({
      type: String(it.type || '').trim(),
      actor: String(it.actor || '').trim(),
      target: String(it.target || '').trim(),
      hand: it.hand === 'left' || it.hand === 'right' ? it.hand : 'right',
      toolHand: it.toolHand === 'left' || it.toolHand === 'right' ? it.toolHand : 'right',
      sourceHand: it.sourceHand === 'left' || it.sourceHand === 'right' ? it.sourceHand : 'left',
      liquidColor: String(it.liquidColor || '#FFFDF7').trim(),
      startPct: it.startPct != null ? Number(it.startPct) : 0,
      endPct: it.endPct != null ? Number(it.endPct) : 1
    })).filter((it) => it.type && it.actor);
    const cam = (safeSc.camera && typeof safeSc.camera === 'object') ? safeSc.camera : {};
    return {
      sceneIndex: Number.isInteger(Number(safeSc.sceneIndex)) ? Number(safeSc.sceneIndex) : idx,
      setting: String(safeSc.setting || 'modern_studio_3d').trim(),
      weather: String(safeSc.weather || 'sunny').trim(),
      mood: String(safeSc.mood || 'bright_day').trim(),
      setDressing: Array.isArray(safeSc.setDressing) ? safeSc.setDressing.map(String).slice(0, 4) : [],
      camera: {
        shot: VALID_CAM_SHOTS.includes(String(cam.shot || '')) ? String(cam.shot) : 'three_quarter_action',
        motion: VALID_CAM_MOTIONS.includes(String(cam.motion || '')) ? String(cam.motion) : 'push_in',
        focusActor: String(cam.focusActor || '').trim()
      },
      actors,
      interactions,
      props: Array.isArray(safeSc.props) ? safeSc.props.slice(0, 8) : [],
      summaryTr: String(safeSc.summaryTr || '').trim()
    };
  });

  // Pad any missing scene indices deterministically
  for (let i = 0; i < scenes.length; i++) {
    if (!outScenes.some((s) => s.sceneIndex === i)) {
      outScenes.push({
        sceneIndex: i,
        setting: 'modern_studio_3d',
        weather: 'sunny',
        mood: 'bright_day',
        setDressing: [],
        camera: { shot: 'three_quarter_action', motion: 'push_in', focusActor: '' },
        actors: [],
        interactions: [],
        props: [],
        summaryTr: String((scenes[i] && (scenes[i].narration || scenes[i].text)) || topic || '').slice(0, 140)
      });
    }
  }
  outScenes.sort((a, b) => a.sceneIndex - b.sceneIndex);

  return {
    era: String(obj.era || 'modern_everyday'),
    isHistorical: Boolean(obj.isHistorical),
    musicMood: String(obj.musicMood || 'mystery_history'),
    cast: (obj.cast && typeof obj.cast === 'object' && !Array.isArray(obj.cast)) ? obj.cast : {},
    scenes: outScenes
  };
}

function formatSceneContractForQa(sc) {
  if (!sc || typeof sc !== 'object') return '';
  const parts = [];
  if (sc.summaryTr) parts.push(sc.summaryTr);
  if (sc.camera && sc.camera.shot) {
    parts.push(`Kamera: ${sc.camera.shot} (${sc.camera.motion || 'push_in'}${sc.camera.focusActor ? `, odak=${sc.camera.focusActor}` : ''})`);
  }
  for (const a of (Array.isArray(sc.actors) ? sc.actors : [])) {
    const bits = [];
    if (a.bodyTarget) bits.push(`vücut->${a.bodyTarget}`);
    if (a.lookTarget && a.lookTarget !== a.bodyTarget) bits.push(`bakış->${a.lookTarget}`);
    if (a.pose) bits.push(`poz=${a.pose}`);
    if (a.leftHandItem && a.leftHandItem !== 'none') bits.push(`solEl=${a.leftHandItem}${a.leftArmPose ? `(${a.leftArmPose})` : ''}`);
    else if (a.leftArmPose) bits.push(`solKol=${a.leftArmPose}`);
    if (a.rightHandItem && a.rightHandItem !== 'none') bits.push(`sağEl=${a.rightHandItem}${a.rightArmPose ? `(${a.rightArmPose})` : ''}`);
    else if (a.rightArmPose) bits.push(`sağKol=${a.rightArmPose}`);
    if (a.dialogueQuote) bits.push(`replik="${a.dialogueQuote}"`);
    parts.push(`${a.castId}: ${bits.join(', ')}`);
  }
  for (const it of (Array.isArray(sc.interactions) ? sc.interactions : [])) {
    parts.push(`Etkileşim: ${it.actor} [${it.type}${it.hand ? `/${it.hand}` : ''}] -> ${it.target}`);
  }
  return parts.join(' | ');
}

function formatVisualScreenplayReadable(screenplay) {
  if (!screenplay || !Array.isArray(screenplay.scenes)) return [];
  return screenplay.scenes.map((sc) => {
    const head = `${sc.setting} (${sc.weather || 'sunny'}) · ${sc.camera ? `${sc.camera.shot} ${sc.camera.motion}` : ''}`;
    const body = formatSceneContractForQa(sc);
    return body ? `${head} — ${body}` : head;
  });
}

function buildFallbackVisualScreenplay({ topic = '', scenes = [] }) {
  const isLake = /(göl|lake|aksehir|akşehir|yoğurt|yogurt|maya|hoca|hodja)/i.test(
    `${topic} ${scenes.map((s) => (s && (s.narration || s.text)) || '').join(' ')}`
  );
  const cast = isLake
    ? {
        HODJA: { skinColor: '#F3CFB6', outfit: 'scholar_robe', topColor: '#1E3A5F', accentColor: '#10B981', headwear: 'turban', headwearColor: '#F8FAFC', facialHair: 'full_beard', hairColor: '#E5E7EB', ageRole: 'elder', build: 'stout' },
        VILLAGER_1: { skinColor: '#E2B896', outfit: 'vest', topColor: '#B45309', headwear: 'cap', facialHair: 'mustache', build: 'regular' },
        VILLAGER_2: { skinColor: '#D1A17A', outfit: 'dress', topColor: '#BE123C', headwear: 'headscarf', headwearColor: '#9F1239', facialHair: 'none', build: 'regular' }
      }
    : {
        HERO: { skinColor: '#F3CFB6', outfit: 'jacket', topColor: '#2563EB', headwear: 'none', facialHair: 'none', build: 'regular' },
        FRIEND: { skinColor: '#E2B896', outfit: 'hoodie', topColor: '#EA580C', headwear: 'none', facialHair: 'none', build: 'regular' }
      };

  const outScenes = scenes.map((sc, idx) => {
    const txt = String((sc && (sc.narration || sc.text)) || '');
    const low = txt.toLowerCase();
    if (isLake) {
      const hasPour = /(dök|boşalt|karıştır|maya|pour|stir)/i.test(low);
      const quoteMatch = txt.match(/["'“”]([^"'“”]{5,80})["'“”]/);
      const hasQuestion = /(tutar mı|ne yapıyorsun|hocam)/i.test(low);
      const actors = [
        {
          castId: 'HODJA',
          slot: 'center_mid',
          bodyTarget: hasPour ? 'lake' : 'VILLAGER_1',
          lookTarget: hasPour ? 'lake' : 'VILLAGER_1',
          pose: hasPour ? 'crouch' : 'explain',
          leftHandItem: 'yogurt_bowl',
          rightHandItem: 'ladle',
          leftArmPose: 'hold_bowl_front',
          rightArmPose: hasPour ? 'scoop_and_pour' : 'stir_circle',
          expression: 'happy',
          dialogueQuote: ''
        },
        {
          castId: 'VILLAGER_1',
          slot: 'left_mid',
          bodyTarget: 'HODJA',
          lookTarget: 'HODJA',
          pose: 'explain',
          leftHandItem: 'none',
          rightHandItem: 'none',
          leftArmPose: hasQuestion ? 'arm_on_neighbor_outward' : 'point_target',
          rightArmPose: 'relaxed_down',
          expression: 'happy',
          dialogueQuote: ''
        },
        {
          castId: 'VILLAGER_2',
          slot: 'right_mid',
          bodyTarget: 'HODJA',
          lookTarget: 'HODJA',
          pose: hasQuestion ? 'shrug_confused' : 'explain',
          leftHandItem: 'none',
          rightHandItem: 'none',
          leftArmPose: 'relaxed_down',
          rightArmPose: hasQuestion ? 'point_target' : 'wave',
          expression: hasQuestion ? 'curious' : 'happy',
          dialogueQuote: quoteMatch ? quoteMatch[1] : (hasQuestion ? txt.slice(0, 60) : '')
        }
      ];
      const interactions = [];
      if (hasPour) {
        interactions.push({ type: 'pour_into', actor: 'HODJA', target: 'lake', sourceHand: 'left', toolHand: 'right', liquidColor: '#FFFDF7', startPct: 0, endPct: 1 });
      }
      if (hasQuestion) {
        interactions.push({ type: 'arm_on_shoulder', actor: 'VILLAGER_1', target: 'HODJA', hand: 'left', startPct: 0, endPct: 1 });
      }
      return {
        sceneIndex: idx,
        setting: 'lake_shore',
        weather: 'sunny',
        mood: 'bright_day',
        setDressing: [],
        camera: { shot: hasPour ? 'three_quarter_action' : 'side_two_shot', motion: idx % 2 === 0 ? 'orbit_left' : 'push_in', focusActor: 'HODJA' },
        actors,
        interactions,
        props: [{ id: 'clay_yogurt_bowl', slot: 'prop_front_center', surface: 'ground', scale: 1.15, fillLevel: 1.0, showSpoon: true }],
        summaryTr: hasPour
          ? 'Hoca göle dönük sol elinde yoğurt kâsesi tutar, sağ elindeki kaşıkla göle beyaz yoğurt döker; köylüler merakla izler.'
          : 'Köylüler Hoca\'ya dönük şaşkın ve gülerek tepki verir.'
      };
    }
    return {
      sceneIndex: idx,
      setting: 'cozy_living_room_3d',
      weather: 'sunny',
      mood: 'bright_day',
      setDressing: ['bookshelf_study_wall', 'neighborhood_street_houses'],
      camera: { shot: 'three_quarter_action', motion: 'push_in', focusActor: 'HERO' },
      actors: [
        { castId: 'HERO', slot: 'left_mid', bodyTarget: 'FRIEND', lookTarget: 'FRIEND', pose: 'explain', leftHandItem: 'none', rightHandItem: 'none', leftArmPose: 'relaxed_down', rightArmPose: 'point_target', expression: 'curious', dialogueQuote: '' },
        { castId: 'FRIEND', slot: 'right_mid', bodyTarget: 'HERO', lookTarget: 'HERO', pose: 'explain', leftHandItem: 'none', rightHandItem: 'none', leftArmPose: 'relaxed_down', rightArmPose: 'wave', expression: 'happy', dialogueQuote: '' }
      ],
      interactions: [],
      props: [],
      summaryTr: 'İki karakter birbirine dönük canlı el kol hareketleriyle sahneyi canlandırır.'
    };
  });

  return normalizeScreenplayObject({
    era: isLake ? '13th_century_anatolia' : 'modern_everyday',
    isHistorical: isLake,
    musicMood: isLake ? 'comedy_playful' : 'mystery_history',
    cast,
    scenes: outScenes
  }, scenes, topic);
}

async function generateCinematicVisualScreenplay({
  topic = '',
  fact = '',
  scenes = [],
  nicheId = 'epoch',
  lang = 'en',
  localLlm = null,
  fetchImpl = fetch
} = {}) {
  const safeScenes = Array.isArray(scenes) ? scenes : [];
  if (!safeScenes.length) {
    return { screenplay: buildFallbackVisualScreenplay({ topic, scenes: [] }), readableLines: [], source: 'empty' };
  }
  const isTr = String(lang || 'en').toLowerCase() === 'tr';
  const isHistorical = /(nasreddin|hoca|hodja|ottoman|osmanlı|medieval|viking|roman|ancient|13th|century|fıkra)/i.test(
    `${topic} ${fact} ${safeScenes.map((s) => (s && (s.narration || s.text)) || '').join(' ')}`
  );

  const prompt = [
    `You are the HEAD 3D CINEMATOGRAPHER & CHOREOGRAPHER writing an ultra-detailed VISUAL SCREENPLAY CONTRACT for a stylized 1080x1920 3D animated short film.`,
    `TOPIC: "${topic}"${fact ? ` | FACT: "${fact}"` : ''} | NICHE: ${nicheId} | LANG: ${isTr ? 'TURKISH' : 'ENGLISH'} | HISTORICAL: ${isHistorical ? 'YES' : 'NO'}`,
    ``,
    `CORE CINEMA RULES (FOLLOW STRICTLY!):`,
    `1. CHARACTERS DO NOT NEED TO FACE THE CAMERA! Aim bodyTarget at a REAL target ("lake", "table", "window", "HODJA", "HERO", "VILLAGER_1", or "camera") and aim lookTarget independently (e.g. body faces lake while head glances at friend!). NEVER use "profile_left" or "profile_right" (edge characters end up staring off-screen).`,
    `1b. SEATING RULE: NEVER use "sit", "laugh_sit", or "lean_forward_sit" unless an explicit chair/bench/sofa prop is in the scene — use "laugh_doubled_over" or "crouch" outdoors/standing.`,
    `2. USE BOTH HANDS INDEPENDENTLY! Every actor has leftHandItem, rightHandItem, leftArmPose, rightArmPose. Example: leftHandItem="yogurt_bowl" + leftArmPose="hold_bowl_front", rightHandItem="ladle" + rightArmPose="scoop_and_pour".`,
    `3. PHYSICAL INTERACTIONS & VFX: Whenever a character touches another, pours liquid/yogurt, hands over an object, whispers, or drops something, add an entry in interactions[]!`,
    `   - arm_on_shoulder: places actor right beside target at shoulder-touch distance with arm draped on shoulder!`,
    `   - pour_into: animates glossy liquid/yogurt droplets pouring from toolHand into target ("lake" or prop id) with splash ripples!`,
    `   - hand_over_object | whisper_to | face_to_face_argue | lean_together | drop_impact`,
    `4. EXACT LIP-SYNC DIALOGUE: Whenever a scene's narration quotes a character speaking aloud, put ONLY the exact spoken words inside THAT character's dialogueQuote so ONLY their mouth moves during those exact seconds! Leave dialogueQuote="" for silent listeners.`,
    `5. CINEMATIC CAMERAS: Prefer three_quarter_action, side_two_shot, over_shoulder_left, over_shoulder_right, closeup_dialogue alongside wide_group, medium_two, closeup_hero, heroic_low.`,
    `6. COSTUMES: Distinct realistic outfits per cast member. NEVER put tunic_armor on villagers, bystanders, or everyday civilians!`,
    `7. VALID HAND ITEMS: ${VALID_HAND_ITEMS.join(', ')}`,
    `8. VALID ARM POSES: ${VALID_ARM_POSES.join(', ')}`,
    `9. VALID SETTINGS: lake_shore, village_path_exterior_3d, cottage_fireplace_3d, historic_workshop_3d, ancient_arena_3d, great_wall_mountains_3d, forest_meadow_3d, dining_room_3d, cozy_living_room_3d, cafe_interior_3d, bedroom_night_3d, hospital_room_3d, science_lab_3d, brain_neural_tunnel_3d, space_cosmos_3d, ocean_abyss_3d, airplane_cabin_3d, factory_floor_3d, luxury_mansion_3d, football_stadium_3d, bank_vault_3d, museum_gallery_3d, stormy_skyline_3d, city_street_park_3d, apartment_curb_3d, balcony_facade_3d, rooftop_hero_3d, modern_studio_3d`,
    `10. Write summaryTr in vivid natural TURKISH describing exact hands, gaze, touching, pouring, and who speaks!`,
    ``,
    `SPOKEN SCENES (${safeScenes.length}):`,
    ...safeScenes.map((s, i) => `  ${i}: "${String((s && (s.narration || s.text)) || '').trim()}"`),
    ``,
    `Return STRICT JSON ONLY:`,
    `{`,
    `  "era": "13th_century_anatolia | modern_everyday",`,
    `  "isHistorical": ${isHistorical},`,
    `  "musicMood": "comedy_playful | mystery_history | science_wonder | warm_emotional | tense_drama | epic_reveal",`,
    `  "cast": { "HERO": { "skinColor": "#F3CFB6", "outfit": "scholar_robe", "topColor": "#1E3A5F", "headwear": "turban", "headwearColor": "#F8FAFC", "facialHair": "full_beard", "build": "stout" } },`,
    `  "scenes": [`,
    `    {`,
    `      "sceneIndex": 0,`,
    `      "setting": "lake_shore",`,
    `      "weather": "sunny",`,
    `      "mood": "bright_day",`,
    `      "setDressing": [],`,
    `      "camera": { "shot": "three_quarter_action", "motion": "orbit_left", "focusActor": "HERO" },`,
    `      "actors": [`,
    `        { "castId": "HERO", "slot": "center_mid", "bodyTarget": "lake", "lookTarget": "lake", "pose": "crouch", "leftHandItem": "yogurt_bowl", "rightHandItem": "ladle", "leftArmPose": "hold_bowl_front", "rightArmPose": "scoop_and_pour", "expression": "happy", "dialogueQuote": "" }`,
    `      ],`,
    `      "interactions": [`,
    `        { "type": "pour_into", "actor": "HERO", "target": "lake", "sourceHand": "left", "toolHand": "right", "liquidColor": "#FFFDF7", "startPct": 0.0, "endPct": 1.0 }`,
    `      ],`,
    `      "props": [],`,
    `      "summaryTr": "Kısa ama çok detaylı Türkçe sahne özeti"`,
    `    }`,
    `  ]`,
    `}`
  ].join('\n');

  try {
    const res = await aiProviderRouter.callAiJson({
      prompt,
      maxOutputTokens: 3800,
      temperature: 0.35,
      timeoutMs: 90000,
      localLlm,
      fetchImpl
    });
    const screenplay = normalizeScreenplayObject(res.data, safeScenes, topic);
    return {
      screenplay,
      readableLines: formatVisualScreenplayReadable(screenplay),
      source: `${res.provider}/${res.model}`
    };
  } catch (err) {
    console.warn(`[screenplay-planner] AI fallback kullanılıyor: ${String((err && err.message) || err).slice(0, 140)}`);
    const screenplay = buildFallbackVisualScreenplay({ topic, scenes: safeScenes });
    return {
      screenplay,
      readableLines: formatVisualScreenplayReadable(screenplay),
      source: 'fallback_deterministic'
    };
  }
}

async function repairFaultyScenesInScreenplay({
  topic = '',
  era = 'modern_everyday',
  isHistorical = false,
  cast = {},
  scenes = [],
  failedFeedback = [],
  lang = 'en',
  localLlm = null,
  fetchImpl = fetch
} = {}) {
  const feedback = (Array.isArray(failedFeedback) ? failedFeedback : []).filter((f) => f && Number.isFinite(Number(f.sceneIndex)));
  if (!feedback.length) return { ok: false, repairedScenes: [], source: '' };
  const isTr = String(lang || 'en').toLowerCase() === 'tr';
  const castDesc = Object.entries(cast || {}).map(([id, spec]) => `${id}(${spec && spec.outfit || 'vest'}, ${spec && spec.headwear || 'none'})`).join(', ');
  const sceneLines = feedback.map((f) => {
    const idx = Number(f.sceneIndex);
    const cur = f.currentScene ? JSON.stringify(f.currentScene).slice(0, 750) : '{}';
    const defs = Array.isArray(f.defects) && f.defects.length ? f.defects.join('; ') : (f.motionNotes || 'Improve visual clarity, motion, and framing');
    return `SCENE ${idx} (score=${Number(f.score) || 0}/10)\n  NARRATION: "${String(f.narration || '').trim()}"\n  DEFECTS TO FIX: ${defs}\n  CURRENT JSON: ${cur}`;
  }).join('\n\n');

  const prompt = [
    `You are the HEAD 3D FILM DIRECTOR fixing ONLY the faulty scenes in an animated short film.`,
    `TOPIC: "${topic}" | ERA: ${era} | HISTORICAL: ${isHistorical ? 'YES' : 'NO'} | LANG: ${isTr ? 'TURKISH' : 'ENGLISH'}`,
    `LOCKED CAST IDs (use EXACT IDs): ${castDesc || 'HERO'}`,
    ``,
    `STRICT REPAIR RULES:`,
    `1. Fix EVERY defect listed below directly inside each scene's actors, poses, dual hands (leftHandItem/rightHandItem/leftArmPose/rightArmPose), interactions[], camera, props, and summaryTr.`,
    `2. NEVER use "profile_left" or "profile_right" — always aim bodyTarget at a REAL target ("lake", "table", "window", "camera", or another castId).`,
    `3. NEVER use "sit", "laugh_sit", or "lean_forward_sit" unless an explicit chair/bench/sofa prop is in the scene — use "laugh_doubled_over" or "crouch" instead.`,
    `4. Give characters vivid 2-beat progression (actionBeats[0..1]), matching expressions ("happy", "shocked", "angry", "worried", "curious"), and real 3/4 cinematic cameras (${VALID_CAM_SHOTS.join('|')}) with motion (${VALID_CAM_MOTIONS.join('|')}).`,
    `5. VALID HAND ITEMS: ${VALID_HAND_ITEMS.join(', ')}`,
    `6. VALID ARM POSES: ${VALID_ARM_POSES.join(', ')}`,
    `7. VALID INTERACTIONS: ${VALID_INTERACTIONS.join(', ')}`,
    ``,
    sceneLines,
    ``,
    `Return STRICT JSON ONLY:`,
    `{ "scenes": [ { "sceneIndex": ${Number(feedback[0].sceneIndex)}, "setting": "lake_shore", "weather": "sunny", "mood": "bright_day", "setDressing": [], "camera": { "shot": "three_quarter_action", "motion": "orbit_left", "focusActor": "" }, "actors": [], "interactions": [], "props": [], "summaryTr": "..." } ] }`
  ].join('\n');

  try {
    const res = await aiProviderRouter.callAiJson({
      prompt,
      maxOutputTokens: 2800,
      temperature: 0.25,
      timeoutMs: 75000,
      localLlm,
      fetchImpl
    });
    const norm = normalizeScreenplayObject({ era, isHistorical, cast, scenes: res.data && res.data.scenes }, scenes, topic);
    const wanted = new Set(feedback.map((f) => Number(f.sceneIndex)));
    const repairedScenes = norm.scenes.filter((sc) => wanted.has(Number(sc.sceneIndex)) && Array.isArray(sc.actors) && sc.actors.length > 0);
    return {
      ok: repairedScenes.length > 0,
      repairedScenes,
      source: `${res.provider}/${res.model}`
    };
  } catch (err) {
    console.warn(`[screenplay-planner] repairFaultyScenesInScreenplay atlandı: ${String((err && err.message) || err).slice(0, 140)}`);
    return { ok: false, repairedScenes: [], source: '' };
  }
}

module.exports = {
  VALID_CAM_SHOTS,
  VALID_CAM_MOTIONS,
  VALID_ARM_POSES,
  VALID_INTERACTIONS,
  VALID_HAND_ITEMS,
  normalizeScreenplayObject,
  formatSceneContractForQa,
  formatVisualScreenplayReadable,
  buildFallbackVisualScreenplay,
  generateCinematicVisualScreenplay,
  repairFaultyScenesInScreenplay
};
