'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const esbuild = require('esbuild');

const compiler = require('../world3d-director-compiler');
const planner = require('../cinematic-screenplay-planner');

const ROOT = path.join(__dirname, '..');

test('ActionVFX3D, StylizedCharacter3D, and DirectedFilm3D compile cleanly via esbuild', () => {
  for (const file of ['ActionVFX3D.jsx', 'StylizedCharacter3D.jsx', 'DirectedFilm3D.jsx']) {
    const full = path.join(ROOT, 'remotion', 'world3d', file);
    const code = fs.readFileSync(full, 'utf8');
    assert.doesNotThrow(() => {
      esbuild.transformSync(code, { loader: 'jsx', jsx: 'automatic' });
    }, `${file} must compile cleanly with esbuild`);
  }
});

test('StylizedCharacter3D & DirectedFilm3D wire dual-hand items, independent arm poses, and dialogueWindow lip-sync', () => {
  const charSrc = fs.readFileSync(path.join(ROOT, 'remotion', 'world3d', 'StylizedCharacter3D.jsx'), 'utf8');
  const filmSrc = fs.readFileSync(path.join(ROOT, 'remotion', 'world3d', 'DirectedFilm3D.jsx'), 'utf8');
  assert.ok(charSrc.includes('const HeldItem3D ='));
  assert.ok(charSrc.includes('computeSingleArmOverride'));
  assert.ok(charSrc.includes('leftHandItem'));
  assert.ok(charSrc.includes('rightHandItem'));
  assert.ok(charSrc.includes('leftArmPose'));
  assert.ok(charSrc.includes('rightArmPose'));
  assert.ok(charSrc.includes('arm_on_neighbor_outward'));
  assert.ok(charSrc.includes('scoop_and_pour'));
  assert.ok(filmSrc.includes('ActionVFX3D'));
  assert.ok(filmSrc.includes('dialogueWindow'));
  assert.ok(filmSrc.includes('leftHandItem={'));
  assert.ok(filmSrc.includes('rightArmPose={'));
});

test('resolveTargetOrientation unlocks full 360° orientation toward lake and independent headTurnY gaze', () => {
  const scene = {
    actors: [
      { castId: 'HODJA', x: 0, z: 0, bodyTarget: 'lake', lookTarget: 'VILLAGER_1', rotationY: 0 },
      { castId: 'VILLAGER_1', x: -0.9, z: 0.2, bodyTarget: 'HODJA', lookTarget: 'HODJA', rotationY: 0 }
    ],
    props: []
  };
  compiler.resolveTargetOrientation(scene, { HODJA: {}, VILLAGER_1: {} });
  // Lake is at z = -2.8 -> rotationY should be ~PI (or -PI), NOT clamped to ±1.15!
  assert.ok(Math.abs(scene.actors[0].rotationY) > 2.5, `Expected Hoca to face lake (~PI), got ${scene.actors[0].rotationY}`);
  assert.ok(Math.abs(scene.actors[0].headTurnY) > 0.2, `Expected independent head turn toward VILLAGER_1, got ${scene.actors[0].headTurnY}`);
  // VILLAGER_1 stands left of Hoca -> faces right (+X)
  assert.ok(scene.actors[1].rotationY > 1.2, `Expected VILLAGER_1 to face Hoca, got ${scene.actors[1].rotationY}`);
});

test('solveInteractionContacts places arm_on_shoulder pair close without solveActorLayout pushing them apart and sets pour_into hands', () => {
  const scene = {
    actors: [
      { castId: 'HODJA', x: 0, z: 0, pose: 'crouch', leftHandItem: 'none', rightHandItem: 'none' },
      { castId: 'VILLAGER_1', x: -1.1, z: 0.2, pose: 'explain', leftHandItem: 'none', rightHandItem: 'none' },
      { castId: 'VILLAGER_2', x: 1.05, z: 0.35, pose: 'shrug_confused', leftHandItem: 'none', rightHandItem: 'none' }
    ],
    interactions: [
      { type: 'arm_on_shoulder', actor: 'VILLAGER_1', target: 'HODJA', hand: 'left' },
      { type: 'pour_into', actor: 'HODJA', target: 'lake', sourceHand: 'left', toolHand: 'right', liquidColor: '#FFFDF7' }
    ],
    props: []
  };
  const bp = compiler.tidyAndSolveBlueprint({
    era: '13th_century_anatolia',
    isHistorical: true,
    cast: {
      HODJA: { outfit: 'scholar_robe', headwear: 'turban' },
      VILLAGER_1: { outfit: 'vest' },
      VILLAGER_2: { outfit: 'dress' }
    },
    scenes: [{ ...scene, sceneIndex: 0, setting: 'lake_shore', camera: { shot: 'three_quarter_action', motion: 'orbit_left' } }]
  }, {
    topic: 'Nasreddin Hoca göle maya çalıyor',
    timedScenes: [{ text: 'Hoca göle yoğurt döker.', words: [] }]
  });
  const hoca = bp.scenes[0].actors.find((a) => a.castId === 'HODJA');
  const v1 = bp.scenes[0].actors.find((a) => a.castId === 'VILLAGER_1');
  const dist = Math.hypot(v1.x - hoca.x, v1.z - hoca.z);
  assert.ok(dist < 0.72, `Expected arm_on_shoulder close contact (<0.72m), got ${dist.toFixed(2)}m`);
  assert.equal(v1.leftArmPose, 'arm_on_neighbor_outward');
  assert.equal(hoca.leftHandItem, 'yogurt_bowl');
  assert.equal(hoca.rightHandItem, 'ladle');
  assert.equal(hoca.rightArmPose, 'scoop_and_pour');
  assert.ok(Math.abs(hoca.rotationY) > 2.5);
  assert.ok(Math.abs(bp.scenes[0].camera.startPos[0]) > 1.0, 'Expected 3/4 camera X angle offset');
});

test('resolveDialogueWindows binds Turkish quote lip-sync ONLY to speaking character and silences others', () => {
  const words = [
    { word: 'Köylü', start: 0.1, end: 0.45 },
    { word: 'sordu', start: 0.48, end: 0.85 },
    { word: 'Hocam', start: 1.0, end: 1.42 },
    { word: 'göl', start: 1.45, end: 1.72 },
    { word: 'hiç', start: 1.75, end: 2.0 },
    { word: 'maya', start: 2.02, end: 2.38 },
    { word: 'tutar', start: 2.4, end: 2.75 },
    { word: 'mı?', start: 2.78, end: 3.1 }
  ];
  const scene = {
    actors: [
      { castId: 'HODJA', talking: true, dialogueQuote: '' },
      { castId: 'VILLAGER_1', talking: true, dialogueQuote: '' },
      { castId: 'VILLAGER_2', talking: false, dialogueQuote: 'Hocam göl hiç maya tutar mı' }
    ]
  };
  compiler.resolveDialogueWindows(scene, words);
  assert.equal(scene.actors[0].talking, false);
  assert.equal(scene.actors[1].talking, false);
  assert.equal(scene.actors[2].talking, true);
  assert.deepEqual(scene.actors[2].dialogueWindow, [1.0, 3.1]);
});

test('applyDirectorCorrections executes all 4 new surgical ops cleanly', () => {
  const bp = {
    cast: { HODJA: { outfit: 'scholar_robe' }, VILLAGER_1: { outfit: 'vest' }, VILLAGER_2: { outfit: 'dress' } },
    scenes: [{
      sceneIndex: 0,
      setting: 'lake_shore',
      actors: [
        { castId: 'HODJA', x: 0, z: 0, pose: 'crouch' },
        { castId: 'VILLAGER_1', x: -0.9, z: 0.2, pose: 'explain' },
        { castId: 'VILLAGER_2', x: 0.9, z: 0.2, pose: 'explain' }
      ],
      interactions: [],
      props: []
    }]
  };
  const fixed = compiler.applyDirectorCorrections(bp, {
    scenes: [{
      sceneIndex: 0,
      score: 6,
      defects: ['Sol elde kâse yok, omuza kol atılmamış'],
      fixes: [
        { op: 'set_actor_hands', castId: 'HODJA', leftHandItem: 'yogurt_bowl', rightHandItem: 'ladle', leftArmPose: 'hold_bowl_front', rightArmPose: 'scoop_and_pour' },
        { op: 'set_actor_orientation', castId: 'HODJA', bodyTarget: 'lake', lookTarget: 'lake' },
        { op: 'set_interaction', type: 'arm_on_shoulder', actor: 'VILLAGER_1', target: 'HODJA', hand: 'left' },
        { op: 'set_dialogue_cue', castId: 'VILLAGER_2', quoteWords: 'Hocam göl hiç maya tutar mı' }
      ]
    }]
  }, { minQaScore: 9, timedScenes: [{ text: 'Hocam göl hiç maya tutar mı?' }] });
  const sc = fixed.blueprint.scenes[0];
  const hoca = sc.actors.find((a) => a.castId === 'HODJA');
  const v2 = sc.actors.find((a) => a.castId === 'VILLAGER_2');
  assert.equal(hoca.leftHandItem, 'yogurt_bowl');
  assert.equal(hoca.rightHandItem, 'ladle');
  assert.equal(hoca.bodyTarget, 'lake');
  assert.equal(v2.dialogueQuote, 'Hocam göl hiç maya tutar mı');
  assert.ok(sc.interactions.some((i) => i.type === 'arm_on_shoulder'));
  assert.ok(fixed.fixLog[0].appliedTr.length >= 4);
});

test('cinematic-screenplay-planner fallback, QA contract formatter, and Studio/Server wiring are complete', () => {
  const fb = planner.buildFallbackVisualScreenplay({
    topic: 'Nasreddin Hoca göle maya çalıyor',
    scenes: [{ narration: 'Hoca göle yoğurt dökerken köylü sordu: "Hocam göl hiç maya tutar mı?"' }]
  });
  assert.equal(fb.scenes[0].setting, 'lake_shore');
  assert.ok(fb.scenes[0].interactions.some((i) => i.type === 'pour_into'));
  assert.ok(fb.scenes[0].interactions.some((i) => i.type === 'arm_on_shoulder'));
  const contract = planner.formatSceneContractForQa(fb.scenes[0]);
  assert.ok(contract.includes('solEl=yogurt_bowl'));
  assert.ok(contract.includes('replik="Hocam göl hiç maya tutar mı?"'));

  const dcSrc = fs.readFileSync(path.join(ROOT, 'world3d-director-compiler.js'), 'utf8');
  assert.ok(dcSrc.includes('set_actor_hands'));
  assert.ok(dcSrc.includes('set_actor_orientation'));
  assert.ok(dcSrc.includes('set_interaction'));
  assert.ok(dcSrc.includes('set_dialogue_cue'));
  assert.ok(dcSrc.includes('VISUAL CONTRACT:'));

  const ldSrc = fs.readFileSync(path.join(ROOT, 'local-downloader.js'), 'utf8');
  assert.ok(ldSrc.includes("'/api/cinematic-screenplay'"));

  const pub = fs.readFileSync(path.join(ROOT, 'public', 'index.html'), 'utf8');
  const rootHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert.equal(pub, rootHtml, 'public/index.html and index.html must stay byte-identical');
  assert.ok(pub.includes('enrichBundleWithVisualScreenplay'));
});
