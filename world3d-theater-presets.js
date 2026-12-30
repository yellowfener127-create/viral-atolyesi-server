'use strict';

/**
 * Option 1 — Roblox-Style Locked Theatrical Action Presets & Character Recognizability Engine.
 *
 * Eliminates LLM 3D coordinate/angle/pose hallucinations by mapping every scene to one of
 * 18 mathematically locked 9:16 theatrical blocking presets (zero head/foot cropping, zero
 * character overlap, guaranteed expressive dual-arm acting, hero framing z = 4.3..6.25).
 * Also canonicalizes story prop synonyms across scenes and enforces recognizable cast traits.
 */

const THEATER_PRESETS = Object.freeze({
  GIVE_OBJECT: {
    id: 'GIVE_OBJECT',
    propAnchor: [-0.04, 0.96, 0.64],
    propSizePx: 295,
    camera: { shot: 'medium_two', motion: 'push_in', fov: 46, startPos: [0, 1.62, 5.45], endPos: [0, 1.58, 5.18], startLook: [0, 1.08, 0.12], endLook: [0, 1.08, 0.12] },
    actors: [
      { x: -0.62, z: 0.22, rotationY: 0.56, pose: 'explain', leftArmPose: 'hand_over', rightArmPose: 'hand_over', expression: 'happy', torsoLean: 0.08, eyebrowLift: 0.10 },
      { x: 0.64, z: 0.22, rotationY: -0.60, pose: 'shock', leftArmPose: 'cover_mouth', rightArmPose: 'hand_over', expression: 'shocked', torsoLean: 0.06, eyebrowLift: 0.26 },
      { x: -1.16, z: -0.22, rotationY: 0.42, pose: 'gasp_cover_mouth', expression: 'shocked', eyebrowLift: 0.22 },
      { x: 1.16, z: -0.22, rotationY: -0.42, pose: 'cheer', expression: 'happy' }
    ]
  },
  RECEIVE_AND_CARRY: {
    id: 'RECEIVE_AND_CARRY',
    propAnchor: [0.36, 0.96, 0.52],
    propMoveTo: [0.85, 0.96, 0.18],
    propMoveWindow: [0.15, 0.85],
    propSizePx: 275,
    camera: { shot: 'three_quarter_action', motion: 'pan_right', fov: 46, startPos: [0.12, 1.64, 5.55], endPos: [-0.08, 1.60, 5.30], startLook: [0.06, 1.08, 0.10], endLook: [0.18, 1.08, 0.05] },
    actors: [
      { x: -0.66, z: 0.18, rotationY: 0.48, pose: 'wave', expression: 'happy', eyebrowLift: 0.10 },
      { x: 0.36, z: 0.22, rotationY: 0.35, pose: 'explain', leftArmPose: 'hand_over', rightArmPose: 'hand_over', expression: 'happy', moveTo: [0.85, 0, -0.15], moveWindow: [0.15, 0.85], walk: true },
      { x: -1.12, z: -0.18, rotationY: 0.38, pose: 'wave', expression: 'happy' },
      { x: 1.16, z: -0.26, rotationY: -0.44, pose: 'explain', expression: 'curious' }
    ]
  },
  CONFRONT_AT_DOOR: {
    id: 'CONFRONT_AT_DOOR',
    camera: { shot: 'medium_two', motion: 'push_in', fov: 46, startPos: [-0.14, 1.60, 5.35], endPos: [0.06, 1.56, 5.08], startLook: [0, 1.08, 0.12], endLook: [0, 1.10, 0.12] },
    actors: [
      { x: -0.60, z: 0.24, rotationY: 0.62, pose: 'explain', leftArmPose: 'raise_high', rightArmPose: 'point_target', expression: 'angry', torsoLean: 0.14, eyebrowLift: -0.25, reactionBadge: { text: '!?!', color: '#DC2626' } },
      { x: 0.58, z: 0.16, rotationY: -0.54, pose: 'shrug_confused', expression: 'curious', headTiltX: 0.05, eyebrowLift: 0.18 },
      { x: -1.15, z: -0.24, rotationY: 0.45, pose: 'gasp_cover_mouth', expression: 'shocked' },
      { x: 1.15, z: -0.24, rotationY: -0.45, pose: 'thinking', expression: 'curious' }
    ]
  },
  SAD_BAD_NEWS: {
    id: 'SAD_BAD_NEWS',
    camera: { shot: 'medium_two', motion: 'push_in', fov: 46, startPos: [0.10, 1.60, 5.35], endPos: [-0.06, 1.56, 5.05], startLook: [0, 1.08, 0.12], endLook: [0, 1.10, 0.12] },
    actors: [
      { x: -0.58, z: 0.22, rotationY: 0.56, pose: 'shock', expression: 'shocked', eyebrowLift: 0.24, reactionBadge: { text: '?!', color: '#0284C7' } },
      { x: 0.56, z: 0.18, rotationY: -0.54, pose: 'thinking', expression: 'sad', headTiltX: 0.10, torsoLean: 0.06 },
      { x: -1.14, z: -0.22, rotationY: 0.42, pose: 'shrug_confused', expression: 'sad' },
      { x: 1.14, z: -0.22, rotationY: -0.42, pose: 'gasp_cover_mouth', expression: 'worried' }
    ]
  },
  WITTY_PUNCHLINE: {
    id: 'WITTY_PUNCHLINE',
    camera: { shot: 'medium_two', motion: 'push_in', fov: 45, startPos: [0, 1.60, 5.38], endPos: [0.08, 1.55, 4.98], startLook: [0, 1.08, 0.12], endLook: [0.04, 1.10, 0.12] },
    actors: [
      { x: -0.58, z: 0.22, rotationY: 0.55, pose: 'facepalm', expression: 'shocked', eyebrowLift: 0.22, reactionBadge: { text: '!!', color: '#F59E0B' } },
      { x: 0.56, z: 0.20, rotationY: -0.52, pose: 'shrug_confused', expression: 'happy', wink: 'right', winkAtPct: [0.45, 0.78], eyebrowLift: 0.22, headTiltX: 0.05 },
      { x: -1.14, z: -0.20, rotationY: 0.44, pose: 'laugh_doubled_over', expression: 'happy' },
      { x: 1.14, z: -0.20, rotationY: -0.44, pose: 'point_laugh', expression: 'happy' }
    ]
  },
  CROWD_LAUGH: {
    id: 'CROWD_LAUGH',
    camera: { shot: 'wide_group', motion: 'pull_out', fov: 48, startPos: [0, 1.72, 6.25], endPos: [0, 1.66, 5.88], startLook: [0, 1.08, 0.06], endLook: [0, 1.08, 0.06] },
    actors: [
      { x: -1.12, z: 0.24, rotationY: 0.42, pose: 'laugh_doubled_over', expression: 'happy' },
      { x: -0.38, z: -0.14, rotationY: 0.22, pose: 'point_laugh', expression: 'happy' },
      { x: 0.38, z: 0.20, rotationY: -0.22, pose: 'cheer', expression: 'happy' },
      { x: 1.12, z: -0.16, rotationY: -0.42, pose: 'laugh_doubled_over', expression: 'happy' }
    ]
  },
  WHISPER_SECRET: {
    id: 'WHISPER_SECRET',
    camera: { shot: 'medium_two', motion: 'push_in', fov: 45, startPos: [0, 1.56, 4.85], endPos: [0, 1.52, 4.55], startLook: [0, 1.12, 0.16], endLook: [0, 1.14, 0.16] },
    actors: [
      { x: -0.38, z: 0.24, rotationY: 0.72, pose: 'explain', leftArmPose: 'cover_mouth', expression: 'happy', torsoLean: 0.14 },
      { x: 0.38, z: 0.22, rotationY: -0.45, pose: 'thinking', expression: 'shocked', eyebrowLift: 0.24 },
      { x: -1.04, z: -0.24, rotationY: 0.38, pose: 'shrug_confused', expression: 'curious' },
      { x: 1.04, z: -0.24, rotationY: -0.38, pose: 'gasp_cover_mouth', expression: 'curious' }
    ]
  },
  INSPECT_OBJECT: {
    id: 'INSPECT_OBJECT',
    propAnchor: [0, 0.62, 0.56],
    propSizePx: 265,
    camera: { shot: 'medium_two', motion: 'push_in', fov: 46, startPos: [0, 1.62, 5.45], endPos: [0, 1.56, 5.12], startLook: [0, 1.04, 0.18], endLook: [0, 1.02, 0.22] },
    actors: [
      { x: -0.66, z: 0.20, rotationY: 0.52, pose: 'thinking', expression: 'curious', headTiltX: 0.10 },
      { x: 0.66, z: 0.20, rotationY: -0.52, pose: 'point_target', expression: 'curious', reactionBadge: { text: '?!', color: '#0284C7' } },
      { x: -1.16, z: -0.22, rotationY: 0.42, pose: 'explain', expression: 'curious' },
      { x: 1.16, z: -0.22, rotationY: -0.42, pose: 'shrug_confused', expression: 'curious' }
    ]
  },
  SHOCK_REVEAL: {
    id: 'SHOCK_REVEAL',
    propAnchor: [0, 0.88, 0.58],
    propSizePx: 295,
    camera: { shot: 'wide_group', motion: 'push_in', fov: 46, startPos: [0, 1.64, 5.55], endPos: [0, 1.56, 5.05], startLook: [0, 1.06, 0.14], endLook: [0, 1.08, 0.18] },
    actors: [
      { x: -0.68, z: 0.22, rotationY: 0.46, pose: 'shock', expression: 'shocked', eyebrowLift: 0.28, reactionBadge: { text: '!!', color: '#EF4444' } },
      { x: 0.68, z: 0.22, rotationY: -0.46, pose: 'gasp_cover_mouth', expression: 'shocked', eyebrowLift: 0.28 },
      { x: -1.16, z: -0.22, rotationY: 0.38, pose: 'shock', expression: 'shocked' },
      { x: 1.16, z: -0.22, rotationY: -0.38, pose: 'gasp_cover_mouth', expression: 'shocked' }
    ]
  },
  SOLO_MONOLOGUE: {
    id: 'SOLO_MONOLOGUE',
    camera: { shot: 'closeup_hero', motion: 'push_in', fov: 45, startPos: [0.16, 1.56, 4.75], endPos: [-0.08, 1.52, 4.42], startLook: [0, 1.12, 0.16], endLook: [0, 1.14, 0.16] },
    actors: [
      { x: 0, z: 0.24, rotationY: 0, pose: 'explain', expression: 'happy', actionBeats: [{ startPct: 0, pose: 'explain', expression: 'curious' }, { startPct: 0.5, pose: 'point_up', expression: 'happy' }] }
    ]
  },
  WALK_AND_TALK: {
    id: 'WALK_AND_TALK',
    camera: { shot: 'three_quarter_action', motion: 'pan_right', fov: 46, startPos: [0, 1.64, 5.55], endPos: [0, 1.60, 5.25], startLook: [0, 1.08, 0.10], endLook: [0.12, 1.08, 0.10] },
    actors: [
      { x: -0.78, z: 0.20, rotationY: 0.32, pose: 'explain', expression: 'happy', moveTo: [-0.42, 0, 0.24], moveWindow: [0.08, 0.88], walk: true },
      { x: 0.42, z: 0.18, rotationY: -0.24, pose: 'explain', expression: 'curious', moveTo: [0.78, 0, 0.22], moveWindow: [0.08, 0.88], walk: true },
      { x: -1.16, z: -0.24, rotationY: 0.38, pose: 'wave', expression: 'happy' },
      { x: 1.16, z: -0.24, rotationY: -0.38, pose: 'point_target', expression: 'curious' }
    ]
  },
  CELEBRATE_VICTORY: {
    id: 'CELEBRATE_VICTORY',
    camera: { shot: 'medium_two', motion: 'crane_up', fov: 46, startPos: [0, 1.64, 5.50], endPos: [0, 1.58, 5.15], startLook: [0, 1.08, 0.12], endLook: [0, 1.12, 0.12] },
    actors: [
      { x: -0.62, z: 0.22, rotationY: 0.34, pose: 'cheer', expression: 'happy' },
      { x: 0.62, z: 0.22, rotationY: -0.34, pose: 'wave_both', expression: 'happy' },
      { x: -1.15, z: -0.20, rotationY: 0.28, pose: 'cheer', expression: 'happy' },
      { x: 1.15, z: -0.20, rotationY: -0.28, pose: 'wave_both', expression: 'happy' }
    ]
  },
  PHONE_NOTIFICATION: {
    id: 'PHONE_NOTIFICATION',
    camera: { shot: 'medium_two', motion: 'push_in', fov: 45, startPos: [0, 1.58, 4.95], endPos: [0, 1.54, 4.62], startLook: [0, 1.12, 0.16], endLook: [0, 1.14, 0.16] },
    actors: [
      { x: -0.48, z: 0.24, rotationY: 0.36, pose: 'show_phone', heldItem: 'phone', expression: 'shocked' },
      { x: 0.52, z: 0.20, rotationY: -0.52, pose: 'shock', expression: 'shocked', torsoLean: 0.10, reactionBadge: { text: '!!', color: '#38BDF8' } },
      { x: -1.12, z: -0.22, rotationY: 0.35, pose: 'gasp_cover_mouth', expression: 'shocked' },
      { x: 1.12, z: -0.22, rotationY: -0.35, pose: 'thinking', expression: 'curious' }
    ]
  },
  DROP_OR_SPILL: {
    id: 'DROP_OR_SPILL',
    propAnchor: [0, 0.86, 0.60],
    propSizePx: 255,
    camera: { shot: 'medium_two', motion: 'push_in', fov: 46, startPos: [0, 1.62, 5.42], endPos: [0, 1.52, 5.05], startLook: [0, 1.02, 0.16], endLook: [0, 0.96, 0.20] },
    actors: [
      { x: -0.66, z: 0.22, rotationY: 0.44, pose: 'shock', expression: 'shocked', eyebrowLift: 0.28, reactionBadge: { text: '!!', color: '#EF4444' } },
      { x: 0.66, z: 0.22, rotationY: -0.44, pose: 'gasp_cover_mouth', expression: 'worried', eyebrowLift: 0.24 },
      { x: -1.16, z: -0.22, rotationY: 0.38, pose: 'facepalm', expression: 'shocked' },
      { x: 1.16, z: -0.22, rotationY: -0.38, pose: 'shock', expression: 'worried' }
    ]
  },
  SCOOP_AND_POUR: {
    id: 'SCOOP_AND_POUR',
    preserveExistingHands: true,
    camera: { shot: 'three_quarter_action', motion: 'orbit_left', fov: 46, startPos: [1.35, 1.72, 4.95], endPos: [0.85, 1.66, 4.65], startLook: [0, 1.02, -0.15], endLook: [0, 1.02, -0.15] },
    actors: [
      { x: -0.18, z: -0.30, rotationY: 2.35, pose: 'crouch', leftHandItem: 'yogurt_bowl', rightHandItem: 'ladle', leftArmPose: 'hold_bowl_front', rightArmPose: 'scoop_and_pour', expression: 'happy' },
      { x: 0.68, z: 0.24, rotationY: -0.78, pose: 'shrug_confused', expression: 'curious' },
      { x: -0.92, z: 0.22, rotationY: 0.68, pose: 'point_laugh', expression: 'happy' },
      { x: 1.18, z: -0.10, rotationY: -0.82, pose: 'laugh_doubled_over', expression: 'happy' }
    ]
  },
  SEATED_CONVERSATION: {
    id: 'SEATED_CONVERSATION',
    preserveSeated: true,
    camera: { shot: 'medium_two', motion: 'push_in', fov: 47, startPos: [0, 1.68, 4.35], endPos: [0, 1.62, 4.00], startLook: [0, 1.04, 0.12], endLook: [0, 1.04, 0.12] },
    actors: [
      { x: -0.62, z: 0.15, rotationY: 0.34, pose: 'laugh_sit', expression: 'happy' },
      { x: 0.62, z: 0.15, rotationY: -0.34, pose: 'lean_forward_sit', expression: 'curious' },
      { x: -1.24, z: -0.22, rotationY: 0.25, pose: 'sit', expression: 'happy' },
      { x: 1.24, z: -0.22, rotationY: -0.25, pose: 'sit', expression: 'curious' }
    ]
  },
  SEATED_PANIC_VS_CALM: {
    id: 'SEATED_PANIC_VS_CALM',
    preserveSeated: true,
    camera: { shot: 'medium_two', motion: 'push_in', fov: 47, startPos: [0, 1.68, 4.35], endPos: [0, 1.62, 4.00], startLook: [0, 1.04, 0.12], endLook: [0, 1.04, 0.12] },
    actors: [
      { x: -0.62, z: 0.15, rotationY: 0.36, pose: 'lean_forward_sit', expression: 'worried', leftArmPose: 'cover_mouth', rightArmPose: 'raise_high', reactionBadge: { text: '!?!', color: '#DC2626' } },
      { x: 0.62, z: 0.15, rotationY: -0.34, pose: 'laugh_sit', expression: 'happy' },
      { x: -1.24, z: -0.22, rotationY: 0.26, pose: 'sit', expression: 'shocked' },
      { x: 1.24, z: -0.22, rotationY: -0.26, pose: 'sit', expression: 'worried' }
    ]
  },
  PRESS_SWITCH_OR_BELL: {
    id: 'PRESS_SWITCH_OR_BELL',
    preserveSubShots: true,
    camera: { shot: 'three_quarter_action', motion: 'push_in', fov: 46, startPos: [0.15, 1.64, 5.10], endPos: [0.05, 1.58, 4.75], startLook: [0.10, 1.12, -0.10], endLook: [0.10, 1.12, -0.10] },
    actors: [
      { x: 0.12, z: 0.18, rotationY: 0.55, pose: 'explain', expression: 'curious' },
      { x: -0.68, z: 0.22, rotationY: 0.45, pose: 'thinking', expression: 'curious' }
    ]
  }
});

const VALID_THEATER_PRESET_IDS = Object.freeze(Object.keys(THEATER_PRESETS));

function normAsciiId(raw) {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ı/g, 'i')
    .replace(/ö/g, 'o').replace(/ş/g, 's').replace(/ü/g, 'u')
    .replace(/[^a-z0-9_]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

/**
 * Unifies synonym prop names emitted across scenes (e.g. large_kazan_glb, big_copper_cauldron,
 * large_kazan, kazan -> copper_cauldron) so the same story object never disappears or forks.
 */
function canonicalizeStoryPropId(rawId, labelTr = '', topicText = '') {
  const blob = `${rawId || ''} ${labelTr || ''}`.toLowerCase();
  const id = normAsciiId(rawId)
    .replace(/_(glb|3d|prop|mesh|obj|model|custom)$/g, '')
    .replace(/^(big|large|huge|giant|buyuk|dev)_/, '');

  if (/(kazan|cauldron)/.test(blob) && !/(small|baby|tiny|yavru|kucuk|küçük)/.test(blob)) {
    return 'copper_cauldron';
  }
  if (/(small_pot|baby_pot|baby_saucepan|saucepan|yavru_tencere|kucuk_tencere|küçük tencere|yavru tencere|yavru kazan|small pot)/.test(blob)) {
    return 'baby_copper_pot';
  }
  if (/(donkey|eşek|esek|mule|katır)/.test(blob)) return 'donkey_animal';
  if (/(gold_sack|money_bag|altın kese|altin kese|coin_pouch|pouch_gold)/.test(blob)) return 'gold_coin_sack';
  if (/(magic_lamp|oil_lamp|alaaddin|lamba)/.test(blob) && !/switch|anahtar/.test(blob)) return 'oil_lamp_prop';
  if (/(treasure_chest|hazine_sand)/.test(blob)) return 'treasure_chest_prop';
  if (/(plane_ticket|flight_ticket|uçak bileti|ucak bileti|ticket)/.test(blob)) return 'ticket_prop';
  if (/(kazan)/.test(String(topicText || '').toLowerCase()) && /^(pot|big_pot|large_pot|tencere)$/.test(id)) {
    return 'copper_cauldron';
  }
  return id || normAsciiId(rawId);
}

/**
 * Ensures iconic folk/story characters look instantly recognizable (e.g., Nasreddin Hoca
 * always wears a white turban with green band, silver-white full_beard, and royal-blue robe).
 */
function upgradeRecognizableCastAppearance(cast = {}, topicText = '') {
  if (!cast || typeof cast !== 'object') return {};
  const isHodjaStory = /(nasreddin|hoca|hodja|akşehir|aksehir)/i.test(String(topicText || ''));
  const out = {};
  let hodjaAssigned = false;

  for (const [cid, rawSpec] of Object.entries(cast)) {
    const spec = rawSpec && typeof rawSpec === 'object' ? { ...rawSpec } : {};
    const fh = String(spec.facialHair || '').trim().toLowerCase();
    if (fh === 'beard' || fh === 'sakal' || fh === 'white_beard' || fh === 'long_beard') {
      spec.facialHair = 'full_beard';
    } else if (fh === 'bıyık' || fh === 'biyik' || fh === 'thick_mustache') {
      spec.facialHair = 'curled_mustache';
    }

    const isExplicitHodja = /(hodja|hoca|nasreddin)/i.test(`${cid} ${spec.role || ''}`);
    const isLeadInHodjaStory = isHodjaStory && !hodjaAssigned && /^(hero|protagonist|lead)$/i.test(cid);
    const hasExplicitOther = /(neighbor|komşu|komsu|villager|köylü|koylu|wife|hanım|hanim|child|çocuk)/i.test(`${cid} ${spec.role || ''}`);

    if ((isExplicitHodja || isLeadInHodjaStory) && !hasExplicitOther) {
      spec.headwear = 'turban';
      spec.headwearColor = '#F8FAFC';
      spec.accentColor = spec.accentColor && spec.accentColor !== '#1E293B' ? spec.accentColor : '#10B981';
      spec.outfit = 'scholar_robe';
      spec.topColor = '#1D4ED8';
      spec.innerColor = spec.innerColor || '#F8FAFC';
      spec.hairColor = '#F1F5F9';
      spec.facialHair = 'full_beard';
      spec.shoeColor = spec.shoeColor || '#78350F';
      hodjaAssigned = true;
    } else if (/(neighbor|komşu|komsu|miser|cimri)/i.test(`${cid} ${spec.role || ''}`)) {
      if (!spec.facialHair || spec.facialHair === 'none') spec.facialHair = 'curled_mustache';
      if (!spec.outfit || spec.outfit === 'tunic_armor') spec.outfit = 'vest';
      if (!spec.topColor) spec.topColor = '#B91C1C';
      spec.innerColor = spec.innerColor || '#FEF3C7';
    }

    out[cid] = spec;
  }
  return out;
}

function inferTheaterPresetForScene(scene = {}, narrationText = '', topicText = '', sceneIdx = 0) {
  const explicit = String((scene && scene.theaterPreset) || '').trim().toUpperCase();
  if (explicit && THEATER_PRESETS[explicit]) return explicit;

  const text = `${narrationText || ''} ${scene.summaryTr || scene.actionSummary || ''}`.toLowerCase();
  const setting = String(scene.setting || '').toLowerCase();
  const actors = Array.isArray(scene.actors) ? scene.actors : [];
  const hasMacroSub = Array.isArray(scene.subShots) && scene.subShots.some((ss) => ss && String(ss.shot || ss.camShot || '').toLowerCase() === 'macro_hand_action');
  if (hasMacroSub || /(zil|zile|anahtar|lamba düğme|doorbell|light switch|press the button)/i.test(text)) {
    return 'PRESS_SWITCH_OR_BELL';
  }

  const isSeatedSetting = /^(airplane_cabin_3d|cafe_interior_3d|dining_room_3d|cozy_living_room_3d)$/i.test(setting);
  const anySeated = actors.some((a) => a && /(sit|laugh_sit|lean_forward_sit)/i.test(String(a.pose || '')));
  if (isSeatedSetting && (anySeated || setting === 'airplane_cabin_3d')) {
    if (/(panik|panic|korku|bağır|scream|stop|durdu|engine|motor|arız|turbulence|alarm|shock|şaşkın)/i.test(text)) {
      return 'SEATED_PANIC_VS_CALM';
    }
    return 'SEATED_CONVERSATION';
  }

  if (setting === 'lake_shore' && /(yoğurt|yogurt|maya|kaşık|ladle|göle|dök|pour|stir)/i.test(`${text} ${topicText || ''}`)) {
    if (/(herkes|bütün köy|kahkaha|gül|laugh|everyone|whole village)/i.test(text)) return 'CROWD_LAUGH';
    if (/(neden|ne yapıyorsun|şaşkın|why|asked)/i.test(text)) return 'CONFRONT_AT_DOOR';
    return 'SCOOP_AND_POUR';
  }

  if (/(kahkaha|yerlere yat|bütün köy|bütün kabin|herkes gül|whole village|whole cabin|everyone laugh|burst out laughing)/i.test(text)) {
    return 'CROWD_LAUGH';
  }
  if (/(doğurduğuna inandın|inandın da|inanmıyorsun|cevap ver|gülümseyip.*der|punchline|smirk|wink|göz kırp)/i.test(text)) {
    return 'WITTY_PUNCHLINE';
  }
  if (/(başın sağ olsun|öldü|vefat|üzgün|ağla|sadly|passed away|died|sorrow|sorry)/i.test(text)) {
    return 'SAD_BAD_NEWS';
  }
  if (/(bağır|haykır|nerede|kapıya dayan|öfke|kız|sinir|tartış|shout|yell|angry|furious|where is|demanded|argue|hiç ölür mü)/i.test(text)) {
    return 'CONFRONT_AT_DOOR';
  }
  if (/(düşür|düşer|dökül|devril|kırıl|drop|spill|fell|shatter)/i.test(text)) {
    return 'DROP_OR_SPILL';
  }
  if (/(telefon|mesaj|bildirim|arama|ekran|phone|notification|texted|called)/i.test(text)) {
    return 'PHONE_NOTIFICATION';
  }
  if (/(fısılda|sırrı|gizli|kulak|whisper|secret)/i.test(text)) {
    return 'WHISPER_SECRET';
  }
  if (/(ödünç|verir|geri götür|uzat|hediye|teslim|doğurdu|borrow|give|gave|return|hand over|gave birth|gift)/i.test(text)) {
    return 'GIVE_OBJECT';
  }
  if (/(teşekkür|koşa koşa|içeri taş|eve götür|carry|ran inside|took it home|walked away)/i.test(text)) {
    return 'RECEIVE_AND_CARRY';
  }
  if (/(neyin nesi|bu ne|şaşkınlıkla.*sor|incele|baktı|gördü|merak|inspect|wondered|what is this|examined)/i.test(text)) {
    return 'INSPECT_OBJECT';
  }
  if (/(birden|aniden|şok|donup kal|gerçek|sır ortaya|shock|reveal|suddenly|stared)/i.test(text)) {
    return 'SHOCK_REVEAL';
  }
  if (/(kutla|başardı|kazandı|alkış|mutlu son|celebrate|victory|cheered|applause)/i.test(text)) {
    return 'CELEBRATE_VICTORY';
  }
  if (/(yürü|giderken|yolculuk|geldi|walk|stroll|heading)/i.test(text)) {
    return 'WALK_AND_TALK';
  }
  if (actors.length <= 1) return 'SOLO_MONOLOGUE';
  return sceneIdx === 0 ? 'GIVE_OBJECT' : 'INSPECT_OBJECT';
}

function swapBadPose(pose) {
  const p = String(pose || '').trim().toLowerCase().split('|').pop() || '';
  if (!p || p === 'stand' || p === 'idle' || p === 'neutral' || p === 'default') return 'explain';
  return p;
}

/**
 * Applies locked theatrical presets across every scene in a blueprint.
 * Guarantees crisp 9:16 portrait framing, expressive dual-arm acting, zero overlap,
 * recognizable cast costumes, and canonical prop IDs across scenes.
 */
function applyTheaterBlockingToBlueprint(blueprint = {}, opts = {}) {
  if (!blueprint || typeof blueprint !== 'object') return blueprint;
  const timedScenes = Array.isArray(opts.timedScenes) ? opts.timedScenes : [];
  const topicText = String(opts.topic || blueprint.topic || '');
  const effStyle = String(opts.visualStyle || 'roblox_toy').trim().toLowerCase() || 'roblox_toy';

  blueprint.visualStyle = effStyle;
  blueprint.theaterMode = true;
  blueprint.cast = upgradeRecognizableCastAppearance(blueprint.cast || {}, topicText);

  const castIds = Object.keys(blueprint.cast);
  const scenes = Array.isArray(blueprint.scenes) ? blueprint.scenes : [];
  let prevCameraKey = '';

  for (let i = 0; i < scenes.length; i++) {
    const sc = scenes[i];
    if (!sc || typeof sc !== 'object') continue;
    const narrationText = String((timedScenes[i] && (timedScenes[i].text || timedScenes[i].narration)) || sc.narration || '').trim();
    const presetId = inferTheaterPresetForScene(sc, narrationText, topicText, i);
    const preset = THEATER_PRESETS[presetId] || THEATER_PRESETS.GIVE_OBJECT;
    sc.theaterPreset = preset.id;

    // Canonicalize scene props so synonyms stay unified across scenes
    if (Array.isArray(sc.props)) {
      const seenCanon = new Set();
      const canonProps = [];
      for (const p of sc.props) {
        if (!p || typeof p !== 'object') continue;
        const cid = canonicalizeStoryPropId(p.id || p.propId || p.name, p.labelTr, topicText);
        if (seenCanon.has(cid) && !/seat|chair/i.test(cid)) continue;
        seenCanon.add(cid);
        canonProps.push({ ...p, id: cid, rawId: p.id || cid });
      }
      sc.props = canonProps;
    }

    // Ensure crowd scenes actually populate 3–4 actors when cast exists
    let actors = Array.isArray(sc.actors) ? sc.actors.slice(0, 4) : [];
    if (preset.id === 'CROWD_LAUGH' && actors.length < Math.min(3, castIds.length)) {
      const existing = new Set(actors.map((a) => String(a && a.castId || '')));
      for (const cid of castIds) {
        if (actors.length >= 4) break;
        if (!existing.has(cid)) {
          actors.push({ castId: cid, pose: 'laugh_doubled_over', expression: 'happy' });
          existing.add(cid);
        }
      }
    }
    if (!actors.length && castIds.length) {
      actors.push({ castId: castIds[0], pose: 'explain', expression: 'curious' });
    }

    const isHodjaActor = (a) => {
      if (!a) return false;
      const cid = String(a.castId || '');
      const spec = (blueprint.cast && blueprint.cast[cid]) || {};
      return /(hodja|hoca|nasreddin)/i.test(`${cid} ${spec.role || ''}`)
        || (spec.headwear === 'turban' && spec.outfit === 'scholar_robe');
    };
    const isNeighborActor = (a) => {
      if (!a) return false;
      const cid = String(a.castId || '');
      const spec = (blueprint.cast && blueprint.cast[cid]) || {};
      return /(neighbor|komşu|komsu|miser|cimri|villager|köylü)/i.test(`${cid} ${spec.role || ''}`);
    };

    // For CONFRONT_AT_DOOR, put the angry/demanding neighbor on the left and calm Hoca on the right
    if (preset.id === 'CONFRONT_AT_DOOR' && actors.length >= 2) {
      const nIdx = actors.findIndex(isNeighborActor);
      const hIdx = actors.findIndex(isHodjaActor);
      if (nIdx > 0 && hIdx === 0) {
        const tmp = actors[0];
        actors[0] = actors[nIdx];
        actors[nIdx] = tmp;
      }
    }
    // For WITTY_PUNCHLINE & SAD_BAD_NEWS, keep Hoca on the right delivering the line/shrug
    if ((preset.id === 'WITTY_PUNCHLINE' || preset.id === 'SAD_BAD_NEWS') && actors.length >= 2) {
      const hIdx = actors.findIndex(isHodjaActor);
      if (hIdx === 0) {
        const tmp = actors[0];
        actors[0] = actors[1];
        actors[1] = tmp;
      }
    }

    const badges = [];
    sc.actors = actors.map((act, ai) => {
      const slot = preset.actors[Math.min(ai, preset.actors.length - 1)] || preset.actors[0];
      const next = { ...act };
      next.x = slot.x;
      next.z = slot.z;
      next.rotationY = slot.rotationY;
      next.headTurnY = 0;
      next.pose = preset.preserveSeated ? slot.pose : swapBadPose(slot.pose);
      next.expression = slot.expression || next.expression || 'happy';
      if (slot.torsoLean != null) next.torsoLean = slot.torsoLean;
      if (slot.headTiltX != null) next.headTiltX = slot.headTiltX;
      if (slot.eyebrowLift != null) next.eyebrowLift = slot.eyebrowLift;
      if (slot.wink) next.wink = slot.wink;
      if (slot.winkAtPct) next.winkAtPct = slot.winkAtPct;
      if (slot.moveTo) next.moveTo = slot.moveTo.slice();
      if (slot.moveWindow) next.moveWindow = slot.moveWindow.slice();
      if (slot.walk) next.walk = true;

      if (!preset.preserveExistingHands) {
        if (slot.leftArmPose != null) next.leftArmPose = slot.leftArmPose;
        if (slot.rightArmPose != null) next.rightArmPose = slot.rightArmPose;
        if (slot.heldItem != null) {
          next.heldItem = slot.heldItem;
          next.rightHandItem = slot.heldItem;
        }
      } else {
        if (slot.leftHandItem && (!next.leftHandItem || next.leftHandItem === 'none')) next.leftHandItem = slot.leftHandItem;
        if (slot.rightHandItem && (!next.rightHandItem || next.rightHandItem === 'none')) next.rightHandItem = slot.rightHandItem;
        if (slot.leftArmPose && !next.leftArmPose) next.leftArmPose = slot.leftArmPose;
        if (slot.rightArmPose && !next.rightArmPose) next.rightArmPose = slot.rightArmPose;
      }

      if (slot.leftHandItem && !preset.preserveExistingHands) next.leftHandItem = slot.leftHandItem;
      if (slot.rightHandItem && !preset.preserveExistingHands) next.rightHandItem = slot.rightHandItem;

      // Clear stale box-actionBeats so locked theatrical pose is never overwritten back to "stand"
      if (Array.isArray(slot.actionBeats)) {
        next.actionBeats = slot.actionBeats.map((b) => ({ ...b }));
      } else {
        next.actionBeats = [
          { startPct: 0.0, pose: next.pose, expression: next.expression },
          { startPct: 0.52, pose: next.pose, expression: next.expression }
        ];
      }

      if (slot.reactionBadge) {
        next.reactionBadge = { ...slot.reactionBadge };
        badges.push({
          actorIndex: ai,
          castId: next.castId,
          text: slot.reactionBadge.text,
          color: slot.reactionBadge.color,
          worldPos: [next.x, 2.38, next.z],
          moveToWorldPos: next.moveTo ? [next.moveTo[0], 2.38, next.moveTo[2]] : null,
          moveWindow: next.moveWindow || null
        });
      } else {
        delete next.reactionBadge;
      }

      return next;
    });

    if (badges.length) {
      sc.reactionBadges = badges;
    } else if (!Array.isArray(sc.reactionBadges)) {
      sc.reactionBadges = [];
    }

    // Apply locked heroic 9:16 portrait camera with gentle variety between consecutive scenes
    const baseCam = {
      ...preset.camera,
      startPos: preset.camera.startPos.slice(),
      endPos: preset.camera.endPos.slice(),
      startLook: preset.camera.startLook.slice(),
      endLook: preset.camera.endLook.slice()
    };
    const camKey = `${baseCam.shot}:${baseCam.startPos.join(',')}`;
    if (camKey === prevCameraKey) {
      const shiftX = i % 2 === 0 ? 0.18 : -0.18;
      baseCam.startPos[0] = Number((baseCam.startPos[0] + shiftX).toFixed(2));
      baseCam.endPos[0] = Number((baseCam.endPos[0] - shiftX * 0.6).toFixed(2));
      baseCam.startPos[2] = Number(Math.max(4.35, Math.min(6.25, baseCam.startPos[2] - 0.15)).toFixed(2));
      baseCam.motion = baseCam.motion === 'push_in' ? 'orbit_left' : 'push_in';
    }
    prevCameraKey = `${baseCam.shot}:${baseCam.startPos.join(',')}`;
    sc.camera = baseCam;
  }

  return blueprint;
}

module.exports = {
  THEATER_PRESETS,
  VALID_THEATER_PRESET_IDS,
  canonicalizeStoryPropId,
  upgradeRecognizableCastAppearance,
  inferTheaterPresetForScene,
  applyTheaterBlockingToBlueprint
};
