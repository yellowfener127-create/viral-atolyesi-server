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

test('Fix #1: preset routes enrich visual screenplay, enqueueReel & planFromReelScenes forward it, and compiler auto-invokes planner', () => {
  const docFactory = require('../documentary-factory');
  const sampleContract = { sceneIndex: 0, setting: 'lake_shore', actors: [{ castId: 'HODJA' }], interactions: [] };
  const sampleCast = { HODJA: { outfit: 'scholar_robe' } };
  const plan = docFactory.planFromReelScenes([
    {
      narration: 'Hoca göl kenarında oturur.',
      image_prompt: '3D lakeside',
      visual_screenplay: sampleContract,
      visual_screenplay_cast: sampleCast,
      visual_screenplay_era: '13th_century_anatolia',
      visual_screenplay_historical: true
    }
  ], 'jokes');
  assert.deepEqual(plan.scenes[0].visual_screenplay, sampleContract);
  assert.deepEqual(plan.scenes[0].visual_screenplay_cast, sampleCast);
  assert.equal(plan.scenes[0].visual_screenplay_era, '13th_century_anatolia');
  assert.equal(plan.scenes[0].visual_screenplay_historical, true);

  const pub = fs.readFileSync(path.join(ROOT, 'public', 'index.html'), 'utf8');
  const enrichMatches = pub.match(/await enrichBundleWithVisualScreenplay\(/g) || [];
  assert.ok(enrichMatches.length >= 6, `Expected >=6 enrichBundleWithVisualScreenplay calls (3 preset + 3 AI paths), got ${enrichMatches.length}`);
  assert.ok(pub.includes('visual_screenplay: (prevEn[i] && prevEn[i].visual_screenplay)'));
  assert.ok(pub.includes('visual_screenplay_cast: (prevEn[i] && prevEn[i].visual_screenplay_cast)'));

  const dcSrc = fs.readFileSync(path.join(ROOT, 'world3d-director-compiler.js'), 'utf8');
  assert.ok(dcSrc.includes('screenplayPlanner.generateCinematicVisualScreenplay('));
  assert.ok(dcSrc.includes('firstMeta.visualScreenplayEra'));
});

test('Fix #2: resolveTargetOrientation prevents edge characters staring off-screen via profile_left/right while keeping real targets', () => {
  const scene = {
    actors: [
      { castId: 'HERO', x: 0, z: -0.15, facing: 'camera', rotationY: 0 },
      { castId: 'VILLAGER_1', x: -1.02, z: 0.42, facing: 'profile_left', bodyTarget: 'profile_left', lookTarget: 'profile_left', rotationY: -1.571 },
      { castId: 'VILLAGER_2', x: 1.02, z: 0.42, facing: 'profile_right', bodyTarget: '', lookTarget: '', rotationY: 1.571 }
    ],
    props: []
  };
  compiler.resolveTargetOrientation(scene, { HERO: {}, VILLAGER_1: {}, VILLAGER_2: {} });
  assert.ok(scene.actors[1].rotationY > 0.5, `Left-edge VILLAGER_1 must turn inward (+rad), got ${scene.actors[1].rotationY}`);
  assert.ok(scene.actors[2].rotationY < -0.5, `Right-edge VILLAGER_2 must turn inward (-rad), got ${scene.actors[2].rotationY}`);
  assert.equal(scene.actors[1].headTurnY, 0);

  // When a real outer prop/actor exists to the left, profile_left stays allowed!
  const withOuterProp = {
    actors: [
      { castId: 'HERO', x: 0, z: 0, facing: 'camera', rotationY: 0 },
      { castId: 'VILLAGER_1', x: -0.60, z: 0.2, facing: 'profile_left', bodyTarget: 'profile_left', rotationY: 0 }
    ],
    props: [{ id: 'campfire', x: -1.25, z: 0.2 }]
  };
  compiler.resolveTargetOrientation(withOuterProp, { HERO: {}, VILLAGER_1: {} });
  assert.ok(withOuterProp.actors[1].rotationY < -1.0, `Actor with real outer prop on left should face left, got ${withOuterProp.actors[1].rotationY}`);

  // Lake 360° target remains untouched
  const lakeScene = {
    actors: [{ castId: 'HODJA', x: 0, z: 0, bodyTarget: 'lake', rotationY: 0 }],
    props: []
  };
  compiler.resolveTargetOrientation(lakeScene, { HODJA: {} });
  assert.ok(Math.abs(lakeScene.actors[0].rotationY) > 2.5);
});

test('Fix #3: tidyAndSolveBlueprint bans chairless laugh_sit/sit/lean_forward_sit and preserves them when seating exists', () => {
  const standingBp = compiler.tidyAndSolveBlueprint({
    era: '13th_century_anatolia',
    isHistorical: true,
    cast: { HERO: { outfit: 'scholar_robe' }, V1: { outfit: 'vest' } },
    scenes: [{
      sceneIndex: 0,
      setting: 'lake_shore',
      actors: [
        { castId: 'HERO', slot: 'center_mid', pose: 'laugh_sit', actionBeats: [{ startPct: 0, pose: 'laugh_sit' }, { startPct: 0.5, pose: 'lean_forward_sit' }] },
        { castId: 'V1', slot: 'left_front', pose: 'sit', actionBeats: [{ startPct: 0, pose: 'sit' }, { startPct: 0.5, pose: 'laugh_sit' }] }
      ],
      props: []
    }]
  }, { topic: 'Nasreddin Hoca göle maya çalıyor', timedScenes: [{ text: 'Herkes kahkahadan yerlere yatar.' }] });

  const h = standingBp.scenes[0].actors.find((a) => a.castId === 'HERO');
  const v = standingBp.scenes[0].actors.find((a) => a.castId === 'V1');
  assert.equal(h.pose, 'laugh_doubled_over');
  assert.deepEqual(h.actionBeats.map((b) => b.pose), ['laugh_doubled_over', 'explain']);
  assert.equal(v.pose, 'explain');
  assert.deepEqual(v.actionBeats.map((b) => b.pose), ['explain', 'laugh_doubled_over']);

  // Seating prop present -> preserve laugh_sit / sit!
  const seatedBp = compiler.tidyAndSolveBlueprint({
    era: 'modern_everyday',
    isHistorical: false,
    cast: { HERO: { outfit: 'hoodie' } },
    scenes: [{
      sceneIndex: 0,
      setting: 'cozy_living_room_3d',
      actors: [{ castId: 'HERO', slot: 'center_mid', pose: 'laugh_sit', actionBeats: [{ startPct: 0, pose: 'sit' }, { startPct: 0.5, pose: 'laugh_sit' }] }],
      props: [{ id: 'wooden_chair', slot: 'center_mid', surface: 'ground' }]
    }]
  }, { topic: 'Comedy chat', timedScenes: [{ text: 'Everyone sits and laughs.' }] });
  assert.equal(seatedBp.scenes[0].actors[0].pose, 'laugh_sit');
  assert.deepEqual(seatedBp.scenes[0].actors[0].actionBeats.map((b) => b.pose), ['sit', 'laugh_sit']);

  // Airplane cabin setting inherently has seats -> preserve sit!
  const planeBp = compiler.tidyAndSolveBlueprint({
    era: 'modern_everyday',
    isHistorical: false,
    cast: { HERO: { outfit: 'jacket' } },
    scenes: [{
      sceneIndex: 0,
      setting: 'airplane_cabin_3d',
      actors: [{ castId: 'HERO', slot: 'center_mid', pose: 'sit', actionBeats: [{ startPct: 0, pose: 'sit' }, { startPct: 0.5, pose: 'laugh_sit' }] }],
      props: []
    }]
  }, { topic: 'Airplane joke', timedScenes: [{ text: 'Passengers laugh.' }] });
  assert.equal(planeBp.scenes[0].actors[0].pose, 'sit');
});

test('Fix #4: solveActorLayout prevents same-X front/back visual occlusion for 4 actors', () => {
  const placed = compiler.solveActorLayout([
    { castId: 'HERO', slot: 'center_mid', x: 0, z: -0.15, facing: 'camera' },
    { castId: 'V1', slot: 'left_front', x: -1.02, z: 0.42, facing: 'front_right' },
    { castId: 'V2', slot: 'right_front', x: 1.02, z: 0.42, facing: 'front_left' },
    { castId: 'V3', slot: 'left_back', x: -0.95, z: -0.45, facing: 'front_right' }
  ], true, null);
  for (let i = 0; i < placed.length; i++) {
    for (let j = i + 1; j < placed.length; j++) {
      const dx = Math.abs(placed[i].x - placed[j].x);
      assert.ok(dx >= 0.56, `Actors ${placed[i].castId} and ${placed[j].castId} overlap on X (${dx.toFixed(2)}m < 0.56m)`);
    }
  }
});

test('Cinematic upgrades: StoryKit3D & WeatherAtmosphere3D compile cleanly, costume/headwear/hair/expression normalization works, and camera travels dynamically', () => {
  for (const file of ['StoryKit3D.jsx', 'WeatherAtmosphere3D.jsx', 'StylizedCharacter3D.jsx', 'DirectedFilm3D.jsx']) {
    const code = fs.readFileSync(path.join(ROOT, 'remotion', 'world3d', file), 'utf8');
    assert.doesNotThrow(() => esbuild.transformSync(code, { loader: 'jsx', jsx: 'automatic' }), `${file} must compile cleanly`);
  }

  assert.equal(compiler.normalizeOutfitId('villager_tunic', true, false, false, 'V1', 0), 'vest');
  assert.equal(compiler.normalizeOutfitId('villager_dress', true, false, false, 'V2', 1), 'dress');
  assert.equal(compiler.normalizeHeadwearId('felt_cap'), 'beanie');
  assert.equal(compiler.normalizeHeadwearId('sarık'), 'turban');
  assert.equal(compiler.normalizeExpressionId('joyful'), 'happy');
  assert.equal(compiler.normalizeExpressionId('disbelief'), 'shocked');

  const bp = compiler.tidyAndSolveBlueprint({
    era: '13th_century_anatolia',
    isHistorical: true,
    cast: {
      HERO: { outfit: 'villager_robe', headwear: 'sarık', ageRole: 'elder' },
      V1: { outfit: 'villager_tunic', headwear: 'felt_cap' },
      V2: { outfit: 'villager_dress', headwear: 'scarf' }
    },
    scenes: [
      { sceneIndex: 0, setting: 'lake_shore', camera: { shot: 'wide_group', motion: 'push_in' }, actors: [{ castId: 'HERO', slot: 'center_mid', bodyTarget: 'lake', expression: 'joyful' }], props: [] },
      { sceneIndex: 1, setting: 'lake_shore', camera: { shot: 'wide_group', motion: 'push_in' }, actors: [{ castId: 'V1', slot: 'left_mid', expression: 'amused' }, { castId: 'V2', slot: 'right_mid', expression: 'disbelief' }], props: [] }
    ]
  }, { topic: 'Nasreddin Hoca göle maya çalıyor', timedScenes: [{ text: 'Hoca göle döker.' }, { text: 'Köylüler güler.' }] });

  assert.equal(bp.cast.HERO.outfit, 'scholar_robe');
  assert.equal(bp.cast.HERO.headwear, 'turban');
  assert.equal(bp.cast.V1.outfit, 'vest');
  assert.equal(bp.cast.V1.headwear, 'beanie');
  assert.ok(bp.cast.V1.hairStyle && bp.cast.V1.hairStyle !== 'bald');
  assert.equal(bp.cast.V2.outfit, 'dress');
  assert.equal(bp.cast.V2.headwear, 'headscarf');
  assert.equal(bp.scenes[0].actors[0].expression, 'happy');
  assert.equal(bp.scenes[1].actors[0].expression, 'happy');
  assert.equal(bp.scenes[1].actors[1].expression, 'shocked');

  // Auto 3/4 diagonal angle on lakeside when actor faces away (-Z) + real camera travel (>= 0.7m)
  assert.ok(Math.abs(bp.scenes[0].camera.startPos[0]) >= 2.0, `Expected 3/4 side angle when HERO faces lake, got ${bp.scenes[0].camera.startPos[0]}`);
  const cam0 = bp.scenes[0].camera;
  const travel0 = Math.hypot(cam0.endPos[0] - cam0.startPos[0], cam0.endPos[1] - cam0.startPos[1], cam0.endPos[2] - cam0.startPos[2]);
  assert.ok(travel0 >= 0.7, `Expected real cinematic camera travel >= 0.7m, got ${travel0.toFixed(2)}m`);

  // Consecutive wide_group scenes must vary shot/motion
  assert.notEqual(`${bp.scenes[0].camera.shot}:${bp.scenes[0].camera.motion}`, `${bp.scenes[1].camera.shot}:${bp.scenes[1].camera.motion}`);
});

test('3D mode skips legacy 2D character sheet, Pollinations shot_*.jpg loop, and legacy 2D vision QA', () => {
  const drSrc = fs.readFileSync(path.join(ROOT, 'documentary-run.js'), 'utf8');
  assert.ok(drSrc.includes('const needsPerson = !isWorld3DPrimary && !vectorPlan && !isStoryboardRender'));
  assert.ok(drSrc.includes('const wantStoryboard = !isWorld3DPrimary &&'));
  assert.ok(drSrc.includes('if (!isWorld3DPrimary) {'));
  assert.ok(drSrc.includes('eski 2D Pollinations fotoğraf indirme aşaması atlandı (0s).'));
  assert.ok(drSrc.includes('if (!isWorld3DPrimary && !vectorPlan && !isStoryboardRender && rank(from) <= rank(\'images\') && deps.askGeminiVision)'));

  const ldSrc = fs.readFileSync(path.join(ROOT, 'local-downloader.js'), 'utf8');
  assert.ok(!ldSrc.includes("req.body?.render_mode || req.body?.renderMode || 'kenburns'"));
  assert.ok((ldSrc.match(/req\.body\?\.render_mode \|\| req\.body\?\.renderMode \|\| 'remotion_v2'/g) || []).length >= 2);

  const pub = fs.readFileSync(path.join(ROOT, 'public', 'index.html'), 'utf8');
  const rootHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert.equal(pub, rootHtml, 'public/index.html and index.html must stay byte-identical');
  assert.ok(pub.includes('const RENDER_MODE_STORAGE_KEY = "va_render_mode_v2";'));
  assert.ok(!pub.includes('class="rm-btn active" data-rm-opt="kenburns"'));
  assert.ok(!pub.includes('visual_storyboard: true,'));
});

test('3D mode handles builtStoryboard === null safely and skips legacy 2D storyboard in queue auto-plan', () => {
  const drSrc = fs.readFileSync(path.join(ROOT, 'documentary-run.js'), 'utf8');
  assert.ok(drSrc.includes('const sbBlockCount = (builtStoryboard && Array.isArray(builtStoryboard.blocks) && builtStoryboard.blocks.length)'));
  assert.ok(drSrc.includes('`${sbBlockCount} sahne (3D Remotion V2)`'));
  assert.ok(drSrc.includes('if (!renderedFullStoryboard && !isWorld3DPrimary && builtStoryboard) {'));
  assert.ok(drSrc.includes('appliedVariation.storyboard_sync = remRes.audioSync || (builtStoryboard && builtStoryboard.audio_sync) || null;'));
  assert.ok(drSrc.includes('appliedVariation.storyboard_sync = sbRes.audioSync || (builtStoryboard && builtStoryboard.audio_sync) || null;'));
  assert.ok(drSrc.includes('(blok=${builtStoryboard && Array.isArray(builtStoryboard.blocks) ? builtStoryboard.blocks.length : 0},'));

  // Zero unguarded builtStoryboard.blocks.length in the variation summary block (lines 960-995)
  const drLines = drSrc.split(/\r?\n/);
  const summarySlice = drLines.slice(959, 996).join('\n');
  assert.ok(!summarySlice.includes('? `${builtStoryboard.blocks.length}'));
  assert.ok(!summarySlice.includes('= `${builtStoryboard.blocks.length}'));
  assert.ok(summarySlice.includes('isStoryboardRender && builtStoryboard && Array.isArray(builtStoryboard.blocks)'));

  const pub = fs.readFileSync(path.join(ROOT, 'public', 'index.html'), 'utf8');
  const rootHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert.equal(pub, rootHtml, 'public/index.html and index.html must stay byte-identical');
  assert.ok(pub.includes('const effMode = item.renderMode || getSelectedRenderMode();'));
  assert.ok(pub.includes('const is3dMode = effMode === "remotion_v2" || effMode === "remotion";'));
  assert.ok(pub.includes('const needSb = !is3dMode && !item.storyboard;'));
});
