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
      { x: 0, z: 0.24, rotationY: 0, pose: 'explain', expression: 'happy', actionBeats: [{ startPct: 0, pose: 'explain', expression: 'curious' }, { startPct: 0.5, pose: 'point_up', expression: 'happy' }] },
      { x: -0.78, z: -0.05, rotationY: 0.42, pose: 'thinking', expression: 'curious' },
      { x: 0.78, z: -0.05, rotationY: -0.42, pose: 'explain', expression: 'curious' },
      { x: -1.18, z: -0.38, rotationY: 0.36, pose: 'wave', expression: 'happy' }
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
    camera: { shot: 'medium_two', motion: 'push_in', fov: 47, startPos: [0, 1.66, 4.35], endPos: [0, 1.60, 4.02], startLook: [0, 1.04, 0.12], endLook: [0, 1.04, 0.12] },
    actors: [
      { x: -0.58, z: 0.16, rotationY: 0.34, pose: 'sit', expression: 'happy' },
      { x: 0.58, z: 0.16, rotationY: -0.34, pose: 'lean_forward_sit', expression: 'curious' },
      { x: -1.24, z: -0.26, rotationY: 0.25, pose: 'sit', expression: 'happy' },
      { x: 1.24, z: -0.26, rotationY: -0.25, pose: 'sit', expression: 'curious' }
    ]
  },
  SEATED_TEA_CHAT: {
    id: 'SEATED_TEA_CHAT',
    preserveSeated: true,
    camera: { shot: 'three_quarter_action', motion: 'pan_right', fov: 46, startPos: [-0.22, 1.64, 4.42], endPos: [0.18, 1.60, 4.18], startLook: [0, 1.06, 0.14], endLook: [0, 1.06, 0.14] },
    actors: [
      { x: -0.58, z: 0.16, rotationY: 0.38, pose: 'sit', rightHandItem: 'tea_glass', rightArmPose: 'drink_sip', expression: 'happy', talking: true },
      { x: 0.58, z: 0.16, rotationY: -0.36, pose: 'lean_forward_sit', leftArmPose: 'relaxed_down', rightArmPose: 'point_target', expression: 'curious' },
      { x: -1.24, z: -0.26, rotationY: 0.24, pose: 'sit', expression: 'happy' },
      { x: 1.24, z: -0.26, rotationY: -0.24, pose: 'sit', expression: 'happy' }
    ]
  },
  SEATED_WINDOW_LOOK_AND_LEAN: {
    id: 'SEATED_WINDOW_LOOK_AND_LEAN',
    preserveSeated: true,
    camera: { shot: 'medium_two', motion: 'orbit_left', fov: 46, startPos: [0.24, 1.66, 4.38], endPos: [-0.14, 1.60, 4.02], startLook: [0, 1.08, 0.14], endLook: [0, 1.08, 0.14] },
    actors: [
      {
        x: -0.58, z: 0.16, rotationY: 0.28, pose: 'sit', expression: 'curious',
        actionBeats: [
          { startPct: 0.0, pose: 'sit', expression: 'curious', headTurnY: -0.68, eyebrowLift: -0.26 },
          { startPct: 0.50, pose: 'lean_forward_sit', expression: 'curious', headTurnY: 0.58, torsoLeanSide: 0.18, talking: true }
        ]
      },
      { x: 0.58, z: 0.16, rotationY: -0.34, pose: 'sit', expression: 'worried', eyebrowLift: 0.16 },
      { x: -1.24, z: -0.26, rotationY: 0.24, pose: 'sit', expression: 'worried' },
      { x: 1.24, z: -0.26, rotationY: -0.24, pose: 'sit', expression: 'shocked' }
    ]
  },
  SEATED_DEADPAN_PUNCHLINE: {
    id: 'SEATED_DEADPAN_PUNCHLINE',
    preserveSeated: true,
    camera: { shot: 'medium_two', motion: 'push_in', fov: 44, startPos: [-0.12, 1.62, 4.28], endPos: [-0.26, 1.56, 3.84], startLook: [-0.12, 1.12, 0.16], endLook: [-0.28, 1.14, 0.16] },
    actors: [
      { x: -0.58, z: 0.16, rotationY: 0.34, pose: 'sit', rightArmPose: 'point_up', leftArmPose: 'relaxed_down', expression: 'happy', talking: true, eyebrowLift: 0.18, wink: 'right', winkAtPct: [0.55, 0.85] },
      { x: 0.58, z: 0.16, rotationY: -0.36, pose: 'lean_forward_sit', expression: 'shocked', leftArmPose: 'cover_mouth', rightArmPose: 'raise_high', eyebrowLift: 0.28, reactionBadge: { text: '?!', color: '#F59E0B' } },
      { x: -1.24, z: -0.26, rotationY: 0.24, pose: 'sit', expression: 'shocked' },
      { x: 1.24, z: -0.26, rotationY: -0.24, pose: 'sit', expression: 'happy' }
    ]
  },
  SEATED_FACEPALM_CABIN_LAUGH: {
    id: 'SEATED_FACEPALM_CABIN_LAUGH',
    preserveSeated: true,
    camera: { shot: 'wide_group', motion: 'pull_out', fov: 48, startPos: [0, 1.68, 4.48], endPos: [0, 1.72, 4.92], startLook: [0, 1.06, 0.06], endLook: [0, 1.06, 0.06] },
    actors: [
      { x: -0.58, z: 0.16, rotationY: 0.28, pose: 'laugh_sit', expression: 'happy', talking: true, reactionBadge: { text: 'HAHA!', color: '#10B981' } },
      { x: 0.58, z: 0.16, rotationY: -0.28, pose: 'sit', rightArmPose: 'facepalm', leftArmPose: 'relaxed_down', expression: 'shocked', eyebrowLift: 0.22 },
      { x: -1.24, z: -0.26, rotationY: 0.25, pose: 'laugh_sit', expression: 'happy' },
      { x: 1.24, z: -0.26, rotationY: -0.25, pose: 'laugh_sit', expression: 'happy' }
    ]
  },
  SEATED_PANIC_VS_CALM: {
    id: 'SEATED_PANIC_VS_CALM',
    preserveSeated: true,
    camera: { shot: 'medium_two', motion: 'push_in', fov: 46, startPos: [0, 1.66, 4.35], endPos: [0, 1.60, 3.98], startLook: [0, 1.04, 0.12], endLook: [0, 1.06, 0.12] },
    actors: [
      { x: -0.58, z: 0.16, rotationY: 0.34, pose: 'sit', rightHandItem: 'tea_glass', rightArmPose: 'drink_sip', leftArmPose: 'relaxed_down', expression: 'happy', actionBeats: [{ startPct: 0.0, pose: 'sit', expression: 'happy', rightArmPose: 'drink_sip', headTurnY: 0.08 }, { startPct: 0.48, pose: 'sit', expression: 'happy', rightArmPose: 'drink_sip', headTurnY: 0.24 }, { startPct: 0.78, pose: 'sit', expression: 'happy', rightArmPose: 'relaxed_down', headTurnY: 0.32 }] },
      { x: 0.58, z: 0.16, rotationY: -0.36, pose: 'lean_forward_sit', expression: 'shocked', leftArmPose: 'cover_mouth', rightArmPose: 'raise_high', sweatDrops: true, reactionBadge: { text: '!?!', color: '#DC2626' }, actionBeats: [{ startPct: 0.0, pose: 'lean_forward_sit', expression: 'shocked', leftArmPose: 'cover_mouth', rightArmPose: 'raise_high' }, { startPct: 0.48, pose: 'lean_forward_sit', expression: 'worried', leftArmPose: 'raise_high', rightArmPose: 'cover_mouth', headTurnY: -0.22 }, { startPct: 0.78, pose: 'lean_forward_sit', expression: 'shocked', leftArmPose: 'cover_mouth', rightArmPose: 'raise_high' }] },
      { x: -1.24, z: -0.26, rotationY: 0.26, pose: 'sit', expression: 'shocked' },
      { x: 1.24, z: -0.26, rotationY: -0.26, pose: 'sit', expression: 'worried' }
    ]
  },
  SEATED_ANNOUNCE_LISTEN: {
    id: 'SEATED_ANNOUNCE_LISTEN',
    preserveSeated: true,
    camera: { shot: 'wide_group', motion: 'push_in', fov: 47, startPos: [0.16, 1.62, 4.52], endPos: [-0.08, 1.58, 4.22], startLook: [0, 1.14, 0.08], endLook: [0, 1.16, 0.08] },
    actors: [
      { x: -0.58, z: 0.16, rotationY: 0.18, pose: 'sit', expression: 'curious', headTiltX: -0.22, eyebrowLift: 0.18, talking: false, leftArmPose: 'relaxed_down', rightArmPose: 'relaxed_down', actionBeats: [{ startPct: 0.0, pose: 'sit', expression: 'curious', headTiltX: -0.22, headTurnY: -0.10, talking: false }, { startPct: 0.50, pose: 'sit', expression: 'curious', headTiltX: -0.18, headTurnY: 0.18, talking: false }, { startPct: 0.80, pose: 'sit', expression: 'happy', headTiltX: -0.06, headTurnY: 0.34, talking: false }] },
      { x: 0.58, z: 0.16, rotationY: -0.18, pose: 'sit', expression: 'worried', headTiltX: -0.24, eyebrowLift: 0.24, talking: false, leftArmPose: 'relaxed_down', rightArmPose: 'cover_mouth', actionBeats: [{ startPct: 0.0, pose: 'sit', expression: 'worried', headTiltX: -0.24, rightArmPose: 'relaxed_down', talking: false }, { startPct: 0.46, pose: 'sit', expression: 'shocked', headTiltX: -0.22, rightArmPose: 'cover_mouth', talking: false }, { startPct: 0.78, pose: 'lean_forward_sit', expression: 'worried', headTiltX: -0.04, headTurnY: -0.38, talking: false }] },
      { x: -1.24, z: -0.26, rotationY: 0.20, pose: 'sit', expression: 'curious', headTiltX: -0.20, talking: false },
      { x: 1.24, z: -0.26, rotationY: -0.20, pose: 'sit', expression: 'worried', headTiltX: -0.20, talking: false }
    ]
  },
  SEATED_CLUTCH_ARMREST_SWEAT: {
    id: 'SEATED_CLUTCH_ARMREST_SWEAT',
    preserveSeated: true,
    camera: { shot: 'three_quarter_action', motion: 'pan_right', fov: 46, startPos: [-0.34, 1.64, 4.36], endPos: [0.16, 1.58, 4.02], startLook: [0, 1.06, 0.12], endLook: [0.06, 1.06, 0.12] },
    actors: [
      { x: -0.58, z: 0.16, rotationY: 0.30, pose: 'sit', expression: 'happy', rightHandItem: 'tea_glass', rightArmPose: 'drink_sip', leftArmPose: 'relaxed_down', talking: false, actionBeats: [{ startPct: 0.0, pose: 'sit', expression: 'happy', rightArmPose: 'drink_sip', headTurnY: 0.06 }, { startPct: 0.50, pose: 'sit', expression: 'happy', rightArmPose: 'relaxed_down', headTurnY: 0.26 }, { startPct: 0.80, pose: 'sit', expression: 'happy', rightArmPose: 'drink_sip', headTurnY: 0.10 }] },
      { x: 0.58, z: 0.16, rotationY: -0.32, pose: 'lean_forward_sit', expression: 'worried', leftArmPose: 'cover_mouth', rightArmPose: 'facepalm', sweatDrops: true, eyebrowLift: 0.24, talking: false, reactionBadge: { text: '?!', color: '#F59E0B' }, actionBeats: [{ startPct: 0.0, pose: 'lean_forward_sit', expression: 'worried', leftArmPose: 'cover_mouth', rightArmPose: 'facepalm' }, { startPct: 0.48, pose: 'lean_forward_sit', expression: 'shocked', leftArmPose: 'raise_high', rightArmPose: 'raise_high' }, { startPct: 0.78, pose: 'lean_forward_sit', expression: 'worried', leftArmPose: 'cover_mouth', rightArmPose: 'facepalm' }] },
      { x: -1.24, z: -0.26, rotationY: 0.24, pose: 'sit', expression: 'worried', talking: false },
      { x: 1.24, z: -0.26, rotationY: -0.24, pose: 'sit', expression: 'shocked', talking: false }
    ]
  },
  PRESS_SWITCH_OR_BELL: {
    id: 'PRESS_SWITCH_OR_BELL',
    preserveSubShots: true,
    camera: { shot: 'three_quarter_action', motion: 'push_in', fov: 46, startPos: [0.15, 1.64, 5.10], endPos: [0.05, 1.58, 4.75], startLook: [0.10, 1.12, -0.10], endLook: [0.10, 1.12, -0.10] },
    actors: [
      { x: 0.12, z: 0.18, rotationY: 0.55, pose: 'explain', expression: 'curious' },
      { x: -0.68, z: 0.22, rotationY: 0.45, pose: 'thinking', expression: 'curious' },
      { x: 0.92, z: -0.18, rotationY: -0.46, pose: 'explain', expression: 'curious' },
      { x: -1.16, z: -0.28, rotationY: 0.38, pose: 'shrug_confused', expression: 'curious' }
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

const SEATED_SIBLINGS = Object.freeze({
  SEATED_TEA_CHAT: ['SEATED_CONVERSATION', 'SEATED_ANNOUNCE_LISTEN'],
  SEATED_CONVERSATION: ['SEATED_TEA_CHAT', 'SEATED_WINDOW_LOOK_AND_LEAN'],
  SEATED_ANNOUNCE_LISTEN: ['SEATED_CLUTCH_ARMREST_SWEAT', 'SEATED_PANIC_VS_CALM'],
  SEATED_PANIC_VS_CALM: ['SEATED_CLUTCH_ARMREST_SWEAT', 'SEATED_ANNOUNCE_LISTEN'],
  SEATED_CLUTCH_ARMREST_SWEAT: ['SEATED_PANIC_VS_CALM', 'SEATED_ANNOUNCE_LISTEN'],
  SEATED_WINDOW_LOOK_AND_LEAN: ['SEATED_CONVERSATION', 'SEATED_DEADPAN_PUNCHLINE'],
  SEATED_DEADPAN_PUNCHLINE: ['SEATED_WINDOW_LOOK_AND_LEAN', 'SEATED_CONVERSATION'],
  SEATED_FACEPALM_CABIN_LAUGH: ['SEATED_DEADPAN_PUNCHLINE', 'SEATED_CONVERSATION']
});

const STANDING_SIBLINGS = Object.freeze({
  GIVE_OBJECT: ['RECEIVE_AND_CARRY', 'INSPECT_OBJECT'],
  RECEIVE_AND_CARRY: ['WALK_AND_TALK', 'GIVE_OBJECT'],
  CONFRONT_AT_DOOR: ['SHOCK_REVEAL', 'INSPECT_OBJECT'],
  SAD_BAD_NEWS: ['CONFRONT_AT_DOOR', 'WITTY_PUNCHLINE'],
  WITTY_PUNCHLINE: ['CELEBRATE_VICTORY', 'CROWD_LAUGH'],
  CROWD_LAUGH: ['CELEBRATE_VICTORY', 'WITTY_PUNCHLINE'],
  WHISPER_SECRET: ['INSPECT_OBJECT', 'CONFRONT_AT_DOOR'],
  INSPECT_OBJECT: ['SHOCK_REVEAL', 'GIVE_OBJECT'],
  SHOCK_REVEAL: ['INSPECT_OBJECT', 'DROP_OR_SPILL'],
  SOLO_MONOLOGUE: ['INSPECT_OBJECT', 'WALK_AND_TALK'],
  WALK_AND_TALK: ['RECEIVE_AND_CARRY', 'INSPECT_OBJECT'],
  CELEBRATE_VICTORY: ['CROWD_LAUGH', 'GIVE_OBJECT'],
  PHONE_NOTIFICATION: ['SHOCK_REVEAL', 'INSPECT_OBJECT'],
  DROP_OR_SPILL: ['SHOCK_REVEAL', 'SAD_BAD_NEWS'],
  SCOOP_AND_POUR: ['INSPECT_OBJECT', 'GIVE_OBJECT'],
  PRESS_SWITCH_OR_BELL: ['INSPECT_OBJECT', 'SHOCK_REVEAL']
});

const HANDHELD_SMALL_PROP_RE = /(glass|bardak|tulip_tea|tea_cup|tea\b|cay\b|çay\b|coffee|kahve|cup|fincan|mug|kupa|phone|telefon|spoon|kasik|kaşık|ladle|kepce|kepçe|pen\b|kalem|ticket|bilet|newspaper|gazete|wallet|cuzdan|cüzdan|bottle|sise|şişe|key\b|anahtar)/i;

function mapPropIdToHandItem(rawId = '') {
  const s = String(rawId || '').toLowerCase();
  if (/tulip_tea|tea_glass|tea_cup|cay_bard|tea\b/.test(s)) return 'tea_glass';
  if (/coffee|kahve|fincan|mug|cup/.test(s)) return 'cup';
  if (/phone|telefon|smartphone/.test(s)) return 'phone';
  if (/ladle|kepce|kepçe/.test(s)) return 'ladle';
  if (/spoon|kasik|kaşık/.test(s)) return 'spoon';
  if (/newspaper|gazete/.test(s)) return 'newspaper';
  if (/book|kitap/.test(s)) return 'book';
  if (/pen\b|kalem/.test(s)) return 'pen';
  if (/key\b|anahtar/.test(s)) return 'key';
  if (/bottle|sise|şişe/.test(s)) return 'bottle';
  return '';
}

function sanitizeSummaryText(raw = '') {
  return String(raw || '')
    .toLowerCase()
    .replace(/\b(pencere\w*|cam\w*|duvar\w*|anahtar\w*|lamba\w*|koltuk\w*|anons\w*|window|wall|switch|lamp|seat|announcement)\b/gi, ' ');
}

function pickNonMonotonePreset(candidateId, isSeated, presetHistory = []) {
  const hist = Array.isArray(presetHistory) ? presetHistory : [];
  const prev1 = hist.length ? hist[hist.length - 1] : '';
  const usageCounts = new Map();
  for (const h of hist) usageCounts.set(h, (usageCounts.get(h) || 0) + 1);
  const count = usageCounts.get(candidateId) || 0;
  if (candidateId !== prev1 && count < 2) return candidateId;

  const siblingMap = isSeated ? SEATED_SIBLINGS : STANDING_SIBLINGS;
  const alts = siblingMap[candidateId] || [];
  for (const alt of alts) {
    if (alt !== prev1 && (usageCounts.get(alt) || 0) < 2) return alt;
  }
  const pool = isSeated ? Object.keys(SEATED_SIBLINGS) : Object.keys(STANDING_SIBLINGS);
  for (const alt of pool) {
    if (alt !== prev1 && (usageCounts.get(alt) || 0) < 2) return alt;
  }
  return alts[0] || candidateId;
}

/**
 * Ensures iconic folk/story characters look instantly recognizable AND guarantees
 * pairwise visual diversity so two cast members never spawn as identical clones.
 */
function upgradeRecognizableCastAppearance(cast = {}, topicText = '') {
  if (!cast || typeof cast !== 'object') return {};
  const topicLow = String(topicText || '').toLowerCase();
  const isHodjaStory = /(nasreddin|hoca|hodja|akşehir|aksehir)/i.test(topicLow);
  const isHistorical = isHodjaStory || /(13th|ottoman|osmanlı|medieval|ancient|tarih|sultan|padişah)/i.test(topicLow);
  const out = {};
  let hodjaAssigned = false;

  const entries = Object.entries(cast);
  for (const [cid, rawSpec] of entries) {
    const spec = rawSpec && typeof rawSpec === 'object' ? { ...rawSpec } : {};
    const fh = String(spec.facialHair || '').trim().toLowerCase();
    if (fh === 'beard' || fh === 'sakal' || fh === 'white_beard' || fh === 'long_beard') {
      spec.facialHair = 'full_beard';
    } else if (fh === 'bıyık' || fh === 'biyik' || fh === 'thick_mustache') {
      spec.facialHair = 'curled_mustache';
    }

    const identity = `${cid} ${spec.role || ''} ${spec.contourNotesTr || ''}`;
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
    } else if (/(^temel\b|\btemel$)/i.test(`${cid} ${spec.role || ''}`)) {
      spec.headwear = 'cap';
      spec.headwearColor = '#1D4ED8';
      spec.facialHair = 'curled_mustache';
      spec.outfit = 'hoodie';
      spec.topColor = '#2563EB';
      spec.innerColor = '#F8FAFC';
      spec.bottomColor = spec.bottomColor || '#1E293B';
      spec.shoeColor = spec.shoeColor || '#FFFFFF';
    } else if (/(^dursun\b|\bdursun$)/i.test(`${cid} ${spec.role || ''}`)) {
      spec.headwear = 'beanie';
      spec.headwearColor = '#991B1B';
      spec.outfit = 'vest';
      spec.topColor = '#DC2626';
      spec.innerColor = '#FEF3C7';
      spec.bottomColor = spec.bottomColor || '#1E293B';
      spec.shoeColor = spec.shoeColor || '#78350F';
      spec.heightScale = 1.04;
      spec.eyebrowLift = 0.12;
    } else if (/(neighbor|komşu|komsu|miser|cimri)/i.test(`${cid} ${spec.role || ''}`)) {
      if (!spec.facialHair || spec.facialHair === 'none') spec.facialHair = 'curled_mustache';
      if (!spec.outfit || spec.outfit === 'tunic_armor') spec.outfit = 'vest';
      if (!spec.topColor) spec.topColor = '#B91C1C';
      spec.innerColor = spec.innerColor || '#FEF3C7';
    } else if (/(dad|father|baba|dede|elder|grandfather)/i.test(`${cid} ${spec.role || ''}`)) {
      spec.hairColor = '#CBD5E1';
      spec.glasses = spec.glasses && spec.glasses !== 'none' ? spec.glasses : 'round';
      if (!spec.outfit || spec.outfit === 'hoodie') spec.outfit = 'suit';
    } else if (/(mom|mother|anne|kadın|kadin|woman|wife|hanım)/i.test(`${cid} ${spec.role || ''}`)) {
      spec.hairStyle = 'bun';
      if (!spec.outfit || spec.outfit === 'jacket' || spec.outfit === 'hoodie') spec.outfit = 'dress';
    } else if (/(doctor|doktor|scientist|bilim)/i.test(`${cid} ${spec.role || ''}`)) {
      spec.outfit = 'lab_coat';
      spec.glasses = spec.glasses && spec.glasses !== 'none' ? spec.glasses : 'round';
    }

    out[cid] = spec;
  }

  // Pairwise Anti-Clone Differentiator for ALL stories & extras
  const modernOutfits = ['hoodie', 'vest', 'jacket', 'tshirt', 'explorer_vest'];
  const histOutfits = ['vest', 'scholar_robe', 'apron', 'explorer_vest'];
  const outfitPool = isHistorical ? histOutfits : modernOutfits;
  const hairStylePool = ['short', 'curly', 'parted', 'spiky', 'bun'];
  const hairColorPool = ['#1C1917', '#5C3A21', '#92400E', '#334155', '#78350F'];
  const heightPool = [1.0, 1.04, 0.96, 1.02];
  const headPool = [1.0, 1.03, 0.98];
  const seenSignatures = new Set();

  let ei = 0;
  for (const [cid, spec] of Object.entries(out)) {
    const isLockedIcon = /(hodja|hoca|nasreddin|^temel$|^dursun$)/i.test(String(cid || ''));
    const curOutfit = String(spec.outfit || 'jacket');
    const curHair = String(spec.hairStyle || 'short');
    const sig = `${curOutfit}|${curHair}`;
    if (!isLockedIcon && seenSignatures.has(sig)) {
      let nextOutfit = curOutfit;
      let nextHair = curHair;
      for (let attempt = 0; attempt < 8; attempt++) {
        const candO = outfitPool[(ei + attempt) % outfitPool.length];
        const candH = hairStylePool[(ei + attempt + 1) % hairStylePool.length];
        if (!seenSignatures.has(`${candO}|${candH}`)) {
          nextOutfit = candO;
          nextHair = candH;
          break;
        }
      }
      spec.outfit = nextOutfit;
      spec.hairStyle = nextHair;
      spec.hairColor = hairColorPool[(ei + 2) % hairColorPool.length];
      spec.heightScale = heightPool[ei % heightPool.length];
      spec.headScale = headPool[ei % headPool.length];
    }
    seenSignatures.add(`${spec.outfit || 'jacket'}|${spec.hairStyle || 'short'}`);
    ei += 1;
  }

  return out;
}

function inferTheaterPresetForScene(scene = {}, narrationText = '', topicText = '', sceneIdx = 0, prevPresetOrHistory = '') {
  // Only an explicit manual lock may pin a preset; stale presets from the studio preview are always recomputed.
  const explicit = String((scene && scene.theaterPresetLocked === true && scene.theaterPreset) || '').trim().toUpperCase();
  if (explicit && THEATER_PRESETS[explicit]) return explicit;

  const presetHistory = Array.isArray(prevPresetOrHistory)
    ? prevPresetOrHistory
    : (prevPresetOrHistory ? [String(prevPresetOrHistory)] : []);

  const narrLow = String(narrationText || '').toLowerCase();
  const safeSumLow = sanitizeSummaryText(scene.summaryTr || scene.actionSummary || '');
  const setting = String(scene.setting || '').toLowerCase();
  const actors = Array.isArray(scene.actors) ? scene.actors : [];
  const isSeatedSetting = /^(airplane_cabin_3d|cafe_interior_3d|dining_room_3d|cozy_living_room_3d)$/i.test(setting)
    || /airplane|cabin|uçak|ucak|kabin/.test(setting);
  const anySeated = actors.some((a) => a && /(sit|laugh_sit|lean_forward_sit)/i.test(String(a.pose || '')));

  const matchSeated = (txt) => {
    if (!txt) return '';
    if (/(kahkaha|gülmekten kırıl|gülerek|bütün kabin.*gül|herkes gül|whole cabin|everyone laugh|burst out|haha)/i.test(txt)) {
      return 'SEATED_FACEPALM_CABIN_LAUGH';
    }
    if (/(\bder\b|\bder,|demiş|cevap ver|inşallah.*durmaz|havada asılı|uyuyacağız|sabaha kadar|punchline|deadpan)/i.test(txt)) {
      return 'SEATED_DEADPAN_PUNCHLINE';
    }
    if (/(pencereden.*bakar|camdan.*bakar|kulağına eğil|dışarı bakar|doğru eğilir|looked out.*leaned|leaned in)/i.test(txt)) {
      return 'SEATED_WINDOW_LOOK_AND_LEAN';
    }
    const hasPanic = /(panik|terle|yapış|korku|bağır|scream|panic|sweat)/i.test(txt);
    const hasCalm = /(sakin|keyif|çay|tea|calm|yudum|rahat)/i.test(txt);
    if (hasPanic && (hasCalm || /panikle koltuğa/.test(txt))) {
      return presetHistory.includes('SEATED_PANIC_VS_CALM') ? 'SEATED_CLUTCH_ARMREST_SWEAT' : 'SEATED_PANIC_VS_CALM';
    }
    if (/(anons|hoparlör|kaptan|duyurur|announcement|intercom|motor\w*.*dur(?:du|unca|duğunda)|engine\w*.*(?:stop|fail))/i.test(txt)) {
      const announceCount = presetHistory.filter((p) => p === 'SEATED_ANNOUNCE_LISTEN').length;
      if (announceCount === 0) return 'SEATED_ANNOUNCE_LISTEN';
      if (!presetHistory.includes('SEATED_CLUTCH_ARMREST_SWEAT')) return 'SEATED_CLUTCH_ARMREST_SWEAT';
      return 'SEATED_PANIC_VS_CALM';
    }
    if (/(çay|tea|kahve|coffee|sohbet|yolculuk|yan yana|seyahat|flight|bekler)/i.test(txt)) {
      return 'SEATED_TEA_CHAT';
    }
    return '';
  };

  // Check seated settings BEFORE PRESS_SWITCH_OR_BELL so cabin light-switch descriptions never steal the scene!
  if (isSeatedSetting && (anySeated || /airplane|cabin|uçak|ucak/.test(setting))) {
    const picked = matchSeated(narrLow) || matchSeated(safeSumLow) || (sceneIdx === 0 ? 'SEATED_TEA_CHAT' : 'SEATED_CONVERSATION');
    return pickNonMonotonePreset(picked, true, presetHistory);
  }

  const text = narrLow || safeSumLow;
  const hasMacroSub = Array.isArray(scene.subShots) && scene.subShots.some((ss) => ss && String(ss.shot || ss.camShot || '').toLowerCase() === 'macro_hand_action') && strongMacroNarration(text);
  const activePressRe = /(zile bas|zil çal|anahtara bas|düğmeye bas|lamba düğme|doorbell|press the button|flick the switch)/i;
  if (hasMacroSub || activePressRe.test(text)) {
    return 'PRESS_SWITCH_OR_BELL';
  }

  const matchStanding = (txt) => {
    if (!txt) return '';
    if (setting === 'lake_shore' && /(yoğurt|yogurt|maya|kaşık|ladle|göle|dök|pour|stir)/i.test(`${txt} ${topicText || ''}`)) {
      if (/(herkes|bütün köy|kahkaha|gül|laugh|everyone|whole village)/i.test(txt)) return 'CROWD_LAUGH';
      if (/(neden|ne yapıyorsun|şaşkın|why|asked)/i.test(txt)) return 'CONFRONT_AT_DOOR';
      return 'SCOOP_AND_POUR';
    }
    if (/(kahkaha|yerlere yat|bütün köy|bütün kabin|herkes gül|whole village|whole cabin|everyone laugh|burst out laughing)/i.test(txt)) return 'CROWD_LAUGH';
    if (/(doğurduğuna inandın|inandın da|öldüğüne mi inanmıyorsun|inanmıyorsun|gülümseyip.*der|gülerek.*der|cevap ver.*gül|punchline|smirk|wink|göz kırp)/i.test(txt)) return 'WITTY_PUNCHLINE';
    if (/(başın sağ olsun|öldü|vefat|üzgün|ağla|sadly|passed away|died|sorrow|sorry)/i.test(txt)) return 'SAD_BAD_NEWS';
    if (/(bağır|haykır|nerede|kapıya dayan|öfke|kız|sinir|tartış|shout|yell|angry|furious|where is|demanded|argue|hiç ölür mü)/i.test(txt)) return 'CONFRONT_AT_DOOR';
    if (/(düşür|düşer|dökül|devril|kırıl|drop|spill|fell|shatter)/i.test(txt)) return 'DROP_OR_SPILL';
    if (/(telefon|mesaj|bildirim|arama|ekran|phone|notification|texted|called)/i.test(txt)) return 'PHONE_NOTIFICATION';
    if (/(fısılda|sırrı|gizli|kulak|whisper|secret)/i.test(txt)) return 'WHISPER_SECRET';
    if (/(koşa koşa|içeri taş|eve götür|sevinçle teşekkür|ran inside|carried.*inside|took it home|walked away)/i.test(txt)) return 'RECEIVE_AND_CARRY';
    if (/(ödünç|verir|geri götür|uzat|hediye|teslim|doğurdu|borrow|give|gave|return|hand over|gave birth|gift)/i.test(txt)) return 'GIVE_OBJECT';
    if (/(teşekkür|carry)/i.test(txt)) return 'RECEIVE_AND_CARRY';
    if (/(neyin nesi|bu ne|şaşkınlıkla.*sor|incele|baktı|gördü|merak|inspect|wondered|what is this|examined)/i.test(txt)) return 'INSPECT_OBJECT';
    if (/(birden|aniden|şok|donup kal|gerçek|sır ortaya|shock|reveal|suddenly|stared)/i.test(txt)) return 'SHOCK_REVEAL';
    if (/(kutla|başardı|kazandı|alkış|mutlu son|celebrate|victory|cheered|applause)/i.test(txt)) return 'CELEBRATE_VICTORY';
    if (/(yürü|giderken|yolculuk|geldi|walk|stroll|heading)/i.test(txt)) return 'WALK_AND_TALK';
    return '';
  };

  const pickedStanding = matchStanding(narrLow) || matchStanding(safeSumLow) || (actors.length <= 1 ? 'SOLO_MONOLOGUE' : (sceneIdx === 0 ? 'GIVE_OBJECT' : 'INSPECT_OBJECT'));
  // Preserve climax punchline directly when it's the payoff line of the joke
  if (pickedStanding === 'WITTY_PUNCHLINE' && sceneIdx >= 5) return 'WITTY_PUNCHLINE';
  return pickNonMonotonePreset(pickedStanding, false, presetHistory);
}

function swapBadPose(pose) {
  const p = String(pose || '').trim().toLowerCase().split('|').pop() || '';
  if (!p || p === 'stand' || p === 'idle' || p === 'neutral' || p === 'default') return 'explain';
  return p;
}

const CROWD_TEXT_RE = /(herkes|bütün\s+köy|tüm\s+köy|köylüler|kalabalık|bütün\s+kabin|yolcular|everyone|whole\s+(?:village|cabin)|crowd|villagers)/i;

function strongMacroNarration(text = '') {
  return /(^|[^a-zçğıöşü])(zil(?:e|i)?|zile\s+bas|anahtar(?:a|ı)?\s+bas|düğme(?:ye|yi)?|buton(?:a|u)?|doorbell|switch|press(?:es|ed)?\s+the)([^a-zçğıöşü]|$)/i.test(String(text || ''));
}

const ACTOR_NARRATION_SYNONYMS = [
  [/(hero|hoca|hodja|nasreddin)/i, /(hoca|nasreddin|hodja)/i],
  [/(neighbor|komsu|komşu|miser|cimri|greedy)/i, /(komşu|komsu|cimri|açgözlü|neighbor)/i],
  [/(villager|koylu|köylü|bystander)/i, /(köylü|koylu|köy|villager|herkes)/i],
  [/(wife|hanim|hanım|karı|kadın)/i, /(karısı|hanım|kadın|wife)/i],
  [/(child|çocuk|cocuk|oğul|oglu)/i, /(çocuk|oğul|oğlu|child|son)/i],
  [/(captain|kaptan|pilot)/i, /(kaptan|pilot|captain)/i],
  [/(temel)/i, /(temel)/i],
  [/(dursun)/i, /(dursun)/i]
];

function actorMentionedInNarration(actor, castSpec = {}, narrationText = '') {
  const text = String(narrationText || '').toLowerCase();
  if (!text) return true;
  const idBlob = `${actor && actor.castId || ''} ${castSpec.role || ''}`.toLowerCase();
  const castTok = String(actor && actor.castId || '').toLowerCase().split(/[_\s]+/).filter((t) => t.length >= 4);
  if (castTok.some((t) => text.includes(t))) return true;
  for (const [idRe, textRe] of ACTOR_NARRATION_SYNONYMS) {
    if (idRe.test(idBlob) && textRe.test(text)) return true;
  }
  return false;
}

/**
 * Keeps ONLY characters the narration actually talks about (min 1, max 2) unless it's a crowd/laughter beat,
 * scoring story leads & named co-stars well above generic numbered extras (e.g. VILLAGER_1).
 */
function focusActorsOnNarration(actors, cast, narrationText, presetId) {
  if (!Array.isArray(actors) || actors.length <= 2) return actors;
  const isCrowdPreset = /^(CROWD_LAUGH|CELEBRATE_VICTORY|SEATED_FACEPALM_CABIN_LAUGH)$/.test(presetId);
  if (CROWD_TEXT_RE.test(narrationText) || isCrowdPreset) return actors;

  const scored = actors.map((a, idx) => {
    const cid = String(a && a.castId || '');
    const spec = (cast && cast[cid]) || {};
    const blob = `${cid} ${spec.role || ''}`;
    let score = 0;
    if (actorMentionedInNarration(a, spec, narrationText)) score += 10;
    if (/(hero|hoca|hodja|nasreddin|temel)/i.test(blob) || (spec.headwear === 'turban' && spec.outfit === 'scholar_robe')) score += 5;
    if (/(neighbor|komşu|komsu|cimri|greedy|miser|dursun|wife|boss|doctor|judge)/i.test(blob)) score += 4;
    if (/(villager_\d|bystander|extra|passenger_\d|crowd)/i.test(blob)) score -= 3;
    return { a, idx, score };
  });
  scored.sort((x, y) => (y.score - x.score) || (x.idx - y.idx));
  return scored.slice(0, 2).map((item) => item.a);
}

function buildInsertCutawaysForScene(sc, narrationText = '', topicText = '', sceneIdx = 0, totalScenes = 8) {
  // Strictly narration-only so LLM ambient prose in summaryTr never triggers false cutaways!
  const text = String(narrationText || '').toLowerCase();
  const topicLow = String(topicText || '').toLowerCase();
  const setting = String(sc.setting || '').toLowerCase();
  const cutaways = [];

  if (/airplane|cabin|uçak|ucak/.test(setting)) {
    const hasEngineNegation = /\b(durmaz|durmasa|durursa|bozulmaz|won't stop|never stop|if\s+.*stops?)\b/i.test(text);
    const hasEngineStopActive = !hasEngineNegation && /(motor\w*.*(?:dur(?:du|unca|duğunda|muş|uyor|ması)|arızalan(?:dı|ınca)|bozul(?:du|unca))|engine\w*.*(?:stop|fail|shut\s*down))/i.test(text);
    const hasAnnounce = /(anons|hoparlör|intercom|duyurur|announcement|kaptan\s+(?:anons|ses|duyur))/i.test(text);

    if (hasAnnounce) {
      cutaways.push({
        type: 'speaker_alarm',
        startPct: 0.06,
        endPct: 0.44,
        label: 'PA ANONS',
        sfx: 'alarm_beep'
      });
    }
    if (hasEngineStopActive) {
      let stoppedCount = 1;
      if (/(üçüncü|ucuncu|üç\s+motor|3\.\s*motor|3\s+motor|third|three)/i.test(text)) stoppedCount = 3;
      else if (/(ikinci|iki\s+motor|2\.\s*motor|2\s+motor|second|two)/i.test(text)) stoppedCount = 2;
      else if (/(dördüncü|dorduncu|4\.\s*motor|4\s+motor|fourth|four)/i.test(text)) stoppedCount = 4;
      else if (/(birinci|bir\s+motor|1\.\s*motor|1\s+motor|first|one)/i.test(text)) stoppedCount = 1;
      else stoppedCount = Math.min(3, Math.max(1, sceneIdx));
      cutaways.push({
        type: 'engine_stop',
        startPct: cutaways.length ? 0.48 : 0.12,
        endPct: cutaways.length ? 0.88 : 0.56,
        stoppedCount,
        totalEngines: 4,
        label: `MOTOR #${stoppedCount} DURDU`,
        sfx: 'turbulence_rumble'
      });
    } else if (/kokpit|cockpit|pilot koltuğu/i.test(text)) {
      cutaways.push({
        type: 'cockpit_captain',
        startPct: cutaways.length ? 0.48 : 0.12,
        endPct: cutaways.length ? 0.88 : 0.52,
        label: 'KAPTAN PİLOT',
        sfx: 'alarm_beep'
      });
    }
  }

  const isDeathClimaxLine = /(\böldü\b|ölür|öldüğüne|vefat|died|\bdie\b)/i.test(text);
  if (/(kazan|cauldron)/.test(topicLow) && !isDeathClimaxLine && /(küçük tencere|yavru tencere|yavru kazan|\bdoğurdu\b|gave birth|small pot|baby pot|içine.*küçük|içinde.*tencere)/i.test(text)) {
    cutaways.push({
      type: 'cauldron_baby_pot',
      startPct: 0.22,
      endPct: 0.62,
      label: 'KAZAN DOĞURDU!',
      sfx: 'comedy_pop'
    });
  }

  if (/(maya|yoğurt|yogurt)/.test(topicLow) && /(maya|yoğurt|yogurt|göle.*dök|kaşık|ladle|pour)/i.test(text)) {
    cutaways.push({
      type: 'lake_yogurt_pour',
      startPct: 0.20,
      endPct: 0.58,
      label: 'YA TUTARSA?',
      sfx: 'sparkle'
    });
  }

  // 4 Universal Infinite-Scenario Cutaways
  if (cutaways.length < 2 && /(fincan\w*.*düş|bardak\w*.*kırıl|bardak\w*.*düş|devrildi|döküldü|shattered|spilled|dropped.*cup|dropped.*glass)/i.test(text)) {
    cutaways.push({
      type: 'shatter_spill_impact',
      startPct: 0.20,
      endPct: 0.62,
      label: 'ŞANGIR!',
      sfx: 'comedy_pop'
    });
  }
  if (cutaways.length < 2 && /(telefonuna.*bildirim|mesaj geldi|banka.*hesab|\$\d|5\s*milyon|notification|bank alert|incoming text)/i.test(text)) {
    cutaways.push({
      type: 'phone_incoming_alert',
      startPct: 0.16,
      endPct: 0.58,
      label: 'YENİ BİLDİRİM!',
      sfx: 'ding'
    });
  }
  if (cutaways.length < 2 && /(servet|altın kese|para dolu çanta|hazine|briefcase|treasure|fortune|cash stack)/i.test(text)) {
    cutaways.push({
      type: 'money_treasure_reveal',
      startPct: 0.18,
      endPct: 0.60,
      label: 'SERVET!',
      sfx: 'sparkle'
    });
  }
  if (cutaways.length === 0 && /(yarım saat sonra|bir saat sonra|\d+\s*yıl sonra|ertesi gün|ertesi sabah|hours later|years later|next morning|half an hour later)/i.test(text)) {
    const labelMatch = text.match(/(yarım saat sonra|bir saat sonra|\d+\s*yıl sonra|ertesi gün|ertesi sabah|hours later|years later|next morning)/i);
    cutaways.push({
      type: 'clock_time_jump',
      startPct: 0.08,
      endPct: 0.44,
      label: String(labelMatch ? labelMatch[1] : 'ZAMAN GEÇTİ').toLocaleUpperCase('tr-TR'),
      sfx: 'whoosh'
    });
  }

  // Strictly de-overlap & cap at max 2 sequential cutaways per scene!
  const finalCuts = cutaways.slice(0, 2);
  if (finalCuts.length === 2) {
    finalCuts[0] = { ...finalCuts[0], startPct: 0.06, endPct: 0.44 };
    finalCuts[1] = { ...finalCuts[1], startPct: 0.48, endPct: 0.88 };
  }
  return finalCuts;
}

function isOffscreenAnnouncerActor(actor, cast = {}) {
  if (!actor) return false;
  const cid = String(actor.castId || '');
  const role = String((cast[cid] && cast[cid].role) || actor.role || '');
  return /(captain|kaptan|pilot|announcer|anons|voiceover|narrator|speaker)/i.test(`${cid} ${role}`);
}

function enforceMinActorSeparation(actors = [], minDist = 0.52) {
  if (!Array.isArray(actors) || actors.length < 2) return actors;
  const out = actors.map((a) => ({ ...a }));
  for (let pass = 0; pass < 3; pass++) {
    for (let i = 0; i < out.length; i++) {
      for (let j = i + 1; j < out.length; j++) {
        const dx = (Number(out[j].x) || 0) - (Number(out[i].x) || 0);
        const dz = (Number(out[j].z) || 0) - (Number(out[i].z) || 0);
        const dist = Math.hypot(dx, dz);
        if (dist < minDist) {
          const push = (minDist - dist) * 0.55 + 0.04;
          const dirX = Math.abs(dx) < 0.01 ? (j % 2 === 0 ? 1 : -1) : Math.sign(dx);
          out[i].x = Number(((Number(out[i].x) || 0) - dirX * push).toFixed(2));
          out[j].x = Number(((Number(out[j].x) || 0) + dirX * push).toFixed(2));
        }
      }
    }
  }
  return out;
}

/**
 * Applies locked theatrical presets across every scene in a blueprint.
 * Guarantees crisp 9:16 portrait framing, expressive dual-arm acting, zero overlap,
 * recognizable cast costumes, canonical prop IDs, role locking & insert cutaways.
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
  const presetHistory = [];

  for (let i = 0; i < scenes.length; i++) {
    const sc = scenes[i];
    if (!sc || typeof sc !== 'object') continue;
    const narrationText = String((timedScenes[i] && (timedScenes[i].text || timedScenes[i].narration)) || sc.narration || '').trim();
    const settingLow = String(sc.setting || '').toLowerCase();
    const isPlaneScene = /airplane|cabin|uçak|ucak/.test(settingLow);
    const presetId = inferTheaterPresetForScene(sc, narrationText, topicText, i, presetHistory);
    const preset = THEATER_PRESETS[presetId] || THEATER_PRESETS.GIVE_OBJECT;
    sc.theaterPreset = preset.id;
    presetHistory.push(preset.id);

    const hasExplicitDropVerb = preset.id === 'DROP_OR_SPILL' || /(düşür|düşer|devril|dökül|kırıl|fırlat|drop|fell|spill|shatter)/i.test(narrationText);
    const promotedHandItems = [];

    // Without a real switch/bell beat, strip macro cuts + wall interactables (prevents dark wall-void macro shots!)
    if (!strongMacroNarration(narrationText)) {
      if (Array.isArray(sc.subShots)) {
        const hadMacro = sc.subShots.some((ss) => ss && String(ss.shot || ss.camShot || '').toLowerCase() === 'macro_hand_action');
        sc.subShots = hadMacro
          ? []
          : sc.subShots.filter((ss) => ss && String(ss.shot || ss.camShot || '').toLowerCase() !== 'macro_hand_action');
        if (sc.subShots.length < 2) sc.subShots = [];
      }
      delete sc.reachAction;
      if (Array.isArray(sc.props)) {
        sc.props = sc.props.filter((p) => !(p && /(switch|doorbell|door_with_handle|courtyard_door|wall_light|anahtar|zil)/i.test(String(p.id || '')) && String(p.surface || '') === 'wall'));
      }
      sc.actors = (Array.isArray(sc.actors) ? sc.actors : []).map((a) => {
        if (a && a.reachAction) { const c = { ...a }; delete c.reachAction; return c; }
        return a;
      });
    }

    // Canonicalize scene props, strip false drop trajectories, & remove misplaced handheld floor props!
    if (Array.isArray(sc.props)) {
      const seenCanon = new Set();
      const canonProps = [];
      for (const p of sc.props) {
        if (!p || typeof p !== 'object') continue;
        const rawPid = String(p.id || p.propId || p.name || '').toLowerCase();
        if (isPlaneScene && /(door_with_handle|window_oval|newspaper|tea_cup|coffee_cup|light_switch|wall_switch|lamp_switch|wall_speaker_intercom)/i.test(rawPid)) {
          continue;
        }
        const isGroundSmallHandheld = HANDHELD_SMALL_PROP_RE.test(rawPid) && String(p.surface || 'ground').toLowerCase() === 'ground';
        if (isGroundSmallHandheld && !hasExplicitDropVerb) {
          const handId = mapPropIdToHandItem(rawPid);
          if (handId && /(çay|tea|kahve|coffee|fincan|cup|bardak|telefon|phone|tut|hold|bekler|yudum|iç|drink)/i.test(narrationText)) {
            promotedHandItems.push(handId);
          }
          continue;
        }
        const cid = canonicalizeStoryPropId(p.id || p.propId || p.name, p.labelTr, topicText);
        if (seenCanon.has(cid) && !/seat|chair/i.test(cid)) continue;
        seenCanon.add(cid);
        const nextProp = { ...p, id: cid, rawId: p.id || cid };
        if (!hasExplicitDropVerb && nextProp.trajectory && /^(drop_to_floor|tilt_fall)$/i.test(String(nextProp.trajectory.type || ''))) {
          delete nextProp.trajectory;
        }
        canonProps.push(nextProp);
      }
      sc.props = canonProps;
    } else {
      sc.props = [];
    }

    // Universal narration prop continuity: keep cauldron/pot visible across object-interaction beats even if LLM omitted it
    if (/(kazan|tencere|cauldron)/i.test(narrationText)
      && /^(GIVE_OBJECT|RECEIVE_AND_CARRY|INSPECT_OBJECT)$/i.test(preset.id)
      && !sc.props.some((p) => p && p.id === 'copper_cauldron')) {
      sc.props.push({ id: 'copper_cauldron', rawId: 'copper_cauldron', labelTr: 'Bakır Kazan', surface: 'ground', x: 0, z: 0.58 });
    }

    // Strip offscreen announcers (captain/pilot/anons) from passenger cabin scenes!
    let actors = Array.isArray(sc.actors) ? sc.actors.slice(0, 6) : [];
    if (isPlaneScene) {
      actors = actors.filter((a) => !isOffscreenAnnouncerActor(a, blueprint.cast));
    }
    actors = actors.slice(0, 4);

    const nonAnnouncerCastIds = isPlaneScene
      ? castIds.filter((cid) => !isOffscreenAnnouncerActor({ castId: cid }, blueprint.cast))
      : castIds;

    // In airplane cabins, ensure both named leads (TEMEL & DURSUN) appear when present in cast
    if (isPlaneScene) {
      const leadIds = nonAnnouncerCastIds.filter((cid) => /^(temel|dursun)$/i.test(String(cid || '')));
      for (const lid of leadIds) {
        if (!actors.some((a) => String(a && a.castId || '') === lid)) {
          if (actors.length >= 2) {
            const replaceIdx = actors.findIndex((a) => !/^(temel|dursun)$/i.test(String(a && a.castId || '')));
            if (replaceIdx >= 0) actors[replaceIdx] = { castId: lid, pose: 'sit', expression: 'happy' };
            else actors.push({ castId: lid, pose: 'sit', expression: 'happy' });
          } else {
            actors.push({ castId: lid, pose: 'sit', expression: 'happy' });
          }
        }
      }
      actors = actors.slice(0, 4);
    }

    // Ensure crowd / seated laugh scenes actually populate 3–4 actors when cast exists
    if ((preset.id === 'CROWD_LAUGH' || preset.id === 'SEATED_FACEPALM_CABIN_LAUGH' || isPlaneScene) && actors.length < Math.min(preset.id === 'SEATED_FACEPALM_CABIN_LAUGH' || preset.id === 'CROWD_LAUGH' ? 4 : 2, nonAnnouncerCastIds.length)) {
      const existing = new Set(actors.map((a) => String(a && a.castId || '')));
      for (const cid of nonAnnouncerCastIds) {
        if (actors.length >= 4) break;
        if (!existing.has(cid)) {
          actors.push({ castId: cid, pose: isPlaneScene ? 'sit' : 'laugh_doubled_over', expression: 'happy' });
          existing.add(cid);
        }
      }
    }
    if (!actors.length && nonAnnouncerCastIds.length) {
      actors.push({ castId: nonAnnouncerCastIds[0], pose: isPlaneScene ? 'sit' : 'explain', expression: 'curious' });
    }
    if (!isPlaneScene && !preset.preserveSeated) {
      actors = focusActorsOnNarration(actors, blueprint.cast, narrationText, preset.id);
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
      return /(neighbor|komşu|komsu|miser|cimri|greedy)/i.test(`${cid} ${spec.role || ''}`);
    };
    const isTemelActor = (a) => {
      if (!a) return false;
      const cid = String(a.castId || '');
      const spec = (blueprint.cast && blueprint.cast[cid]) || {};
      return /(temel)/i.test(`${cid} ${spec.role || ''}`);
    };
    const isDursunActor = (a) => {
      if (!a) return false;
      const cid = String(a.castId || '');
      const spec = (blueprint.cast && blueprint.cast[cid]) || {};
      return /(dursun)/i.test(`${cid} ${spec.role || ''}`);
    };
    const orderDuoPair = (list, leftPred, rightPred) => {
      if (!Array.isArray(list) || list.length < 2) return list;
      const lIdx = list.findIndex(leftPred);
      const rIdx = list.findIndex((a, idx) => idx !== lIdx && rightPred(a));
      if (lIdx >= 0 && rIdx >= 0) {
        const rest = list.filter((_, idx) => idx !== lIdx && idx !== rIdx);
        return [list[lIdx], list[rIdx], ...rest];
      }
      return list;
    };

    // Lock TEMEL -> LEFT (calm straight-man) and DURSUN -> RIGHT (panicked reactor) in ALL plane/seated scenes!
    if (isPlaneScene && actors.length >= 2) {
      const tIdx = actors.findIndex(isTemelActor);
      const dIdx = actors.findIndex(isDursunActor);
      if (tIdx >= 0 && tIdx !== 0) {
        const tmp = actors[0]; actors[0] = actors[tIdx]; actors[tIdx] = tmp;
      }
      const dIdx2 = actors.findIndex(isDursunActor);
      if (dIdx >= 0 && dIdx2 > 1) {
        const tmp = actors[1]; actors[1] = actors[dIdx2]; actors[dIdx2] = tmp;
      } else if (dIdx === 0 && tIdx < 0) {
        const tmp = actors[0]; actors[0] = actors[1]; actors[1] = tmp;
      }
    }

    // Deterministic Left/Right Role-Slot Ordering across ALL standing duo presets
    if (!isPlaneScene && actors.length >= 2) {
      const hasNeighborGiving = /(komşu.*(?:verir|uzatır)|neighbor.*(?:gives|hands))/i.test(narrationText);
      if (preset.id === 'GIVE_OBJECT') {
        actors = hasNeighborGiving
          ? orderDuoPair(actors, isNeighborActor, isHodjaActor)
          : orderDuoPair(actors, isHodjaActor, isNeighborActor);
      } else if (preset.id === 'RECEIVE_AND_CARRY') {
        actors = orderDuoPair(actors, isHodjaActor, isNeighborActor);
      } else if (preset.id === 'INSPECT_OBJECT' || preset.id === 'CONFRONT_AT_DOOR' || preset.id === 'SAD_BAD_NEWS' || preset.id === 'WITTY_PUNCHLINE') {
        actors = orderDuoPair(actors, isNeighborActor, isHodjaActor);
      }
    }

    // Attach animated 30fps insert cutaways + cabin emergency mood / shake!
    const cutaways = buildInsertCutawaysForScene(sc, narrationText, topicText, i, scenes.length);
    if (cutaways.length) {
      sc.insertCutaways = cutaways;
    } else if (!Array.isArray(sc.insertCutaways)) {
      sc.insertCutaways = [];
    }
    if (isPlaneScene && cutaways.some((c) => c.type === 'engine_stop' || c.type === 'speaker_alarm')) {
      sc.cabinEmergencyRed = true;
      sc.cameraShake = cutaways.some((c) => c.type === 'engine_stop') ? 0.85 : 0.25;
    } else {
      sc.cabinEmergencyRed = false;
      sc.cameraShake = 0;
    }

    const badges = [];
    let mappedActors = actors.map((act, ai) => {
      const slot = preset.actors[Math.min(ai, preset.actors.length - 1)] || preset.actors[0];
      const next = { ...act };
      next.x = slot.x;
      next.z = slot.z;
      next.rotationY = slot.rotationY;
      next.headTurnY = 0;
      next.pose = preset.preserveSeated ? slot.pose : swapBadPose(slot.pose);
      next.expression = slot.expression || next.expression || 'happy';
      next.sweatDrops = Boolean(slot.sweatDrops);
      if (slot.torsoLean != null) next.torsoLean = slot.torsoLean;
      if (slot.torsoLeanSide != null) next.torsoLeanSide = slot.torsoLeanSide;
      if (slot.headTiltX != null) next.headTiltX = slot.headTiltX;
      if (slot.eyebrowLift != null) next.eyebrowLift = slot.eyebrowLift;
      if (slot.wink) next.wink = slot.wink;
      if (slot.winkAtPct) next.winkAtPct = slot.winkAtPct;
      if (typeof slot.talking === 'boolean') next.talking = slot.talking;
      if (slot.moveTo) next.moveTo = slot.moveTo.slice();
      if (slot.moveWindow) next.moveWindow = slot.moveWindow.slice();
      if (slot.walk) next.walk = true;

      if (!preset.preserveExistingHands) {
        // Strict reset: wipe stale LLM arm poses & hand props so none leak across scenes!
        next.leftArmPose = slot.leftArmPose || '';
        next.rightArmPose = slot.rightArmPose || '';
        next.leftHandItem = slot.leftHandItem || 'none';
        next.rightHandItem = slot.rightHandItem || slot.heldItem || 'none';
        next.heldItem = slot.heldItem || slot.rightHandItem || 'none';
      } else {
        if (slot.leftHandItem && (!next.leftHandItem || next.leftHandItem === 'none')) next.leftHandItem = slot.leftHandItem;
        if (slot.rightHandItem && (!next.rightHandItem || next.rightHandItem === 'none')) next.rightHandItem = slot.rightHandItem;
        if (slot.leftArmPose && !next.leftArmPose) next.leftArmPose = slot.leftArmPose;
        if (slot.rightArmPose && !next.rightArmPose) next.rightArmPose = slot.rightArmPose;
      }

      // Promote sanitized handheld prop to actor[0]'s empty right hand when narration references it
      if (ai === 0 && promotedHandItems.length && (!next.rightHandItem || next.rightHandItem === 'none')) {
        const promo = promotedHandItems[0];
        next.rightHandItem = promo;
        next.heldItem = promo;
        if (!next.rightArmPose) {
          next.rightArmPose = (promo === 'tea_glass' || promo === 'cup') ? 'drink_sip' : 'hold_object';
        }
      }

      // Silence passenger lip-sync during offscreen PA announcements unless narration has a direct passenger reply
      const isAnnounceOnly = cutaways.some((c) => c.type === 'speaker_alarm')
        && !/(\bder\b|\bder,|demiş|cevap ver|diye sor|bağır)/i.test(narrationText);
      if (isAnnounceOnly) {
        next.talking = false;
        next.dialogueWindow = null;
      }

      // Clear stale box-actionBeats so locked theatrical pose is never overwritten back to "stand"
      if (Array.isArray(slot.actionBeats)) {
        next.actionBeats = slot.actionBeats.map((b) => (isAnnounceOnly ? { ...b, talking: false } : { ...b }));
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

    // Hard post-separation check so NO two actors can ever overlap/fuse!
    mappedActors = enforceMinActorSeparation(mappedActors, 0.52);
    sc.actors = mappedActors;

    if (badges.length) {
      sc.reactionBadges = badges;
    } else if (!Array.isArray(sc.reactionBadges)) {
      sc.reactionBadges = [];
    }

    // Apply locked heroic 9:16 portrait camera with visible parallax angle shifts across consecutive scenes
    const baseCam = {
      ...preset.camera,
      startPos: preset.camera.startPos.slice(),
      endPos: preset.camera.endPos.slice(),
      startLook: preset.camera.startLook.slice(),
      endLook: preset.camera.endLook.slice()
    };
    const parallaxMotions = ['push_in', 'orbit_left', 'orbit_right', 'pan_right', 'pan_left'];
    const camKey = `${baseCam.shot}:${baseCam.startPos.join(',')}`;
    if (!isPlaneScene) {
      const shiftX = i % 2 === 0 ? 0.42 : -0.42;
      baseCam.startPos[0] = Number((baseCam.startPos[0] + shiftX).toFixed(2));
      baseCam.endPos[0] = Number((baseCam.endPos[0] - shiftX * 0.55).toFixed(2));
      baseCam.motion = parallaxMotions[i % parallaxMotions.length];
    } else if (camKey === prevCameraKey) {
      const shiftX = i % 2 === 0 ? 0.18 : -0.18;
      baseCam.startPos[0] = Number((baseCam.startPos[0] + shiftX).toFixed(2));
      baseCam.endPos[0] = Number((baseCam.endPos[0] - shiftX * 0.6).toFixed(2));
      baseCam.startPos[2] = Number(Math.max(4.35, Math.min(6.25, baseCam.startPos[2] - 0.15)).toFixed(2));
      baseCam.motion = baseCam.motion === 'push_in' ? 'orbit_left' : 'push_in';
    }
    prevCameraKey = `${baseCam.shot}:${baseCam.startPos.join(',')}`;
    sc.camera = baseCam;
  }

  // Deduplicate cauldron_baby_pot cutaway to the single strongest reveal beat (prefer explicit "doğurdu" / "gave birth")
  const babyMatches = [];
  for (let i = 0; i < scenes.length; i++) {
    const sc = scenes[i];
    if (sc && Array.isArray(sc.insertCutaways) && sc.insertCutaways.some((c) => c && c.type === 'cauldron_baby_pot')) {
      const txt = String((timedScenes[i] && (timedScenes[i].text || timedScenes[i].narration)) || sc.narration || '').toLowerCase();
      babyMatches.push({ i, strong: /(\bdoğurdu\b|gave birth|yavru kazan)/i.test(txt) });
    }
  }
  if (babyMatches.length > 1) {
    const winner = (babyMatches.find((m) => m.strong) || babyMatches[0]).i;
    for (const m of babyMatches) {
      if (m.i !== winner) {
        scenes[m.i].insertCutaways = scenes[m.i].insertCutaways.filter((c) => !c || c.type !== 'cauldron_baby_pot');
      }
    }
  }

  return blueprint;
}

module.exports = {
  THEATER_PRESETS,
  VALID_THEATER_PRESET_IDS,
  canonicalizeStoryPropId,
  upgradeRecognizableCastAppearance,
  inferTheaterPresetForScene,
  buildInsertCutawaysForScene,
  enforceMinActorSeparation,
  applyTheaterBlockingToBlueprint
};
