'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const director = require('../world3d-director');
const catalog = require('../world3d-catalog');
const profileCover = require('../profile-cover');

test('maya çalıyorum does NOT trigger false phone alert while real phone call still triggers incoming_call', () => {
  const hodjaText = 'Nasreddin Hoca göl kenarında elinde kepçeyle gülümseyerek "Göle maya çalıyorum" dedi.';
  assert.equal(director.isHistoricalOrFolkTopic(hodjaText), true);
  assert.equal(director.hasExplicitPhoneCue(hodjaText), false);
  assert.equal(director.derivePhoneScreenSpec(hodjaText, 'Nasreddin Hoca Göle Maya', 'tr', 'bright_day'), null);

  const scene = {
    index: 0,
    durationFrames: 120,
    text: hodjaText,
    actors: [{ isHost: false, castId: 'HODJA', position: [0, 0, 0.2], pose: 'stir_pot', expression: 'happy', talking: false, heldItem: 'ladle' }],
    props: []
  };
  director.synthesizeSceneBeats3D(scene, { text: hodjaText, durationFrames: 120, words: [] }, {
    topic: 'Nasreddin Hoca Göle Maya',
    lang: 'tr',
    skyMood: 'bright_day'
  });
  assert.equal(scene.phoneOverlay, undefined);

  const realCallText = 'Telefonu çalıyor, banka yetkilisi arıyor!';
  assert.equal(director.hasExplicitPhoneCue(realCallText), true);
  const realSpec = director.derivePhoneScreenSpec(realCallText, 'What if $5M landed in your account', 'tr', 'dawn');
  assert.ok(realSpec);
  assert.equal(realSpec.theme, 'incoming_call');
});

test('pickAutoSetDressing blocks skyscrapers and spotlights on historical/folk and unknown worlds', () => {
  const hodjaDress = director.pickAutoSetDressing({
    worldId: 'custom_stage_3d',
    customEnv: { architecture: 'lake_shore_3d', floorMaterial: 'grass' },
    sceneText: 'Güneşli bir sabah köylüler göl kenarında Nasreddin Hocayı izliyor.',
    topic: 'Nasreddin Hoca Göle Maya Çalıyor',
    sceneIndex: 0
  });
  assert.ok(hodjaDress.modules.length > 0);
  assert.equal(hodjaDress.modules.includes('city_skyline_lit'), false);
  assert.equal(hodjaDress.modules.includes('dramatic_stage_spotlights'), false);
  assert.ok(hodjaDress.modules.includes('mountain_peaks_vista'));

  const unknownDress = director.pickAutoSetDressing({
    worldId: 'brand_new_unlisted_world_3d',
    sceneText: 'Bir ormanda kamp kuruldu.',
    topic: 'Kamp Hikayesi',
    sceneIndex: 0
  });
  assert.equal(unknownDress.modules.includes('city_skyline_lit'), false);
  assert.equal(unknownDress.modules.includes('dramatic_stage_spotlights'), false);
});

test('inferCustomEnvFromWorldHint routes lake/göl hints to lake_shore_3d', () => {
  const envTr = director.inferCustomEnvFromWorldHint('lake_shore', 'göl kenarı sabah');
  assert.equal(envTr.architecture, 'lake_shore_3d');
  const envEn = director.inferCustomEnvFromWorldHint('peaceful_lake_3d', 'by the pond shore');
  assert.equal(envEn.architecture, 'lake_shore_3d');
});

test('sanitizeCustomBlueprint supports scale alias, degree-to-radian rotation, and tapered cylinder radii', () => {
  const bp = catalog.sanitizeCustomBlueprint({
    id: 'yogurt_bowl_test',
    name: 'Yogurt Bowl',
    placement: 'ground',
    parts: [
      {
        shape: 'cylinder',
        position: [0, 0.1, 0],
        scale: [0.4, 0.2, 0.4],
        rotation: [90, 0, 0],
        color: '#E5E7EB'
      },
      {
        shape: 'cylinder',
        position: [0, 0.2, 0],
        radiusTop: 0.24,
        radiusBottom: 0.14,
        height: 0.3,
        color: '#B45309'
      }
    ]
  });
  assert.ok(bp);
  assert.deepEqual(bp.parts[0].size, [0.4, 0.2, 0.4]);
  assert.ok(Math.abs(bp.parts[0].rot[0] - Math.PI / 2) < 0.02, `expected ~1.571 rad, got ${bp.parts[0].rot[0]}`);
  assert.equal(bp.parts[1].radiusTop, 0.24);
  assert.equal(bp.parts[1].radiusBottom, 0.14);
  assert.deepEqual(bp.parts[1].size, [0.48, 0.3, 0.48]);
});

test('applyWorld3DQaPatch enforces full Supreme Director authority', () => {
  const plan = {
    topic: 'Nasreddin Hoca Göle Maya Çalıyor',
    nicheId: 'jokes',
    castMap: { HODJA: { headwear: 'turban', headwearColor: '#F8FAFC' } },
    customBlueprints: {},
    scenes: [
      {
        index: 0,
        worldId: 'office_boardroom_3d',
        setDressing: ['city_skyline_lit', 'dramatic_stage_spotlights'],
        phoneOverlay: { theme: 'incoming_call', title: 'BANKA YETKİLİSİ' },
        camera: { move: 'push_in' },
        actors: [{ isHost: false, castId: 'HODJA', position: [0, 0, 0.2], pose: 'explain', expression: 'happy', talking: false, heldItem: 'ladle' }],
        props: [{ id: 'smartphone_alert', position: [0.4, 0, -0.2], scale: 0.8, placement: 'ground' }]
      },
      {
        index: 1,
        worldId: 'city_street_park_3d',
        setDressing: ['city_skyline_lit'],
        phoneOverlay: { theme: 'security_alert', title: 'ALERT' },
        camera: { move: 'pan_right' },
        actors: [{ isHost: false, castId: 'VILLAGER', position: [0.5, 0, 0.2], pose: 'shock', expression: 'shocked', talking: false, heldItem: 'none' }],
        props: [{ id: 'smartphone_alert', position: [-0.4, 0, -0.2], scale: 0.8, placement: 'ground' }]
      }
    ]
  };

  // Global clearAllPhoneOverlays + unknown worldId routing + customEnv + dressing purge + beats + noFixedHost
  const res = director.applyWorld3DQaPatch(plan, {
    clearAllPhoneOverlays: true,
    patches: [
      {
        sceneIndex: 0,
        worldId: 'akşehir_lake_bank_3d',
        customEnv: { architecture: 'lake_shore_3d', floorMaterial: 'grass' },
        camera: {
          move: 'orbit_left',
          beats: [{ startPct: 0, target: 'stage', shot: 'wide' }, { startPct: 0.5, target: 'actor_0', shot: 'closeup' }]
        },
        addActors: [{ isHost: true, castId: 'EXTRA', position: [0.9, 0, 0.1], pose: 'wave', expression: 'happy' }],
        actorAdjustments: [{
          castId: 'HODJA',
          actionBeats: [{ startPct: 0.1, pose: 'stir_pot', expression: 'happy', heldItem: 'ladle' }]
        }]
      }
    ]
  }, { nicheId: 'jokes', topic: plan.topic });

  assert.ok(res.patchedIndices.includes(0));
  const sc0 = res.plan.scenes[0];
  const sc1 = res.plan.scenes[1];

  // Global phone kill-switch cleared BOTH scenes
  assert.equal(sc0.phoneOverlay, undefined);
  assert.equal(sc1.phoneOverlay, undefined);
  assert.equal(sc0.props.some((p) => p.id === 'smartphone_alert'), false);
  assert.equal(sc1.props.some((p) => p.id === 'smartphone_alert'), false);

  // Unknown worldId routed to custom_stage_3d with lake_shore_3d and purged modern setDressing
  assert.equal(sc0.worldId, 'custom_stage_3d');
  assert.equal(sc0.customEnv.architecture, 'lake_shore_3d');
  assert.equal(sc0.setDressing.includes('city_skyline_lit'), false);
  assert.equal(sc0.setDressing.includes('dramatic_stage_spotlights'), false);

  // Camera beats & actor actionBeats applied
  assert.equal(sc0.camera.beats.length, 2);
  assert.equal(sc0.actors[0].actionBeats.length, 1);
  assert.equal(sc0.actors[0].actionBeats[0].pose, 'stir_pot');

  // noFixedHost enforced for jokes niche even if patch requested isHost: true
  const extraActor = sc0.actors.find((a) => a.castId === 'EXTRA');
  assert.ok(extraActor);
  assert.equal(extraActor.isHost, false);
});

test('per-scene clearPhoneOverlay removes phoneOverlay and smartphone_alert', () => {
  const plan = {
    topic: 'Test Story',
    castMap: {},
    customBlueprints: {},
    scenes: [{
      index: 0,
      worldId: 'dining_room_3d',
      phoneOverlay: { theme: 'message', title: 'HI' },
      camera: { move: 'push_in' },
      actors: [],
      props: [{ id: 'smartphone_alert', position: [0, 1, 0], scale: 0.5, placement: 'floating' }]
    }]
  };
  const res = director.applyWorld3DQaPatch(plan, [{ sceneIndex: 0, clearPhoneOverlay: true }]);
  assert.equal(res.plan.scenes[0].phoneOverlay, undefined);
  assert.equal(res.plan.scenes[0].props.length, 0);
});

test('turban defaults to crisp white #F8FAFC in normalizeCastTraits via sanitizeWorld3DPlan', () => {
  const sanitized = director.sanitizeWorld3DPlan({
    castMap: {
      HODJA: { outfit: 'robe_cape', headwear: 'turban', facialHair: 'full_beard', ageRole: 'elder' }
    },
    scenes: [{
      worldId: 'custom_stage_3d',
      customEnv: { architecture: 'lake_shore_3d', floorMaterial: 'grass' },
      actors: [{ isHost: false, castId: 'HODJA', position: [0, 0, 0.2], pose: 'stir_pot', heldItem: 'ladle' }],
      props: []
    }]
  }, {
    topic: 'Nasreddin Hoca Göle Maya Çalıyor',
    lang: 'tr',
    nicheId: 'jokes',
    timedScenes: [{ index: 0, text: 'Hoca göle maya çalıyor.', startFrame: 0, durationFrames: 90, words: [] }]
  });
  assert.equal(sanitized.castMap.HODJA.headwear, 'turban');
  assert.equal(sanitized.castMap.HODJA.headwearColor, '#F8FAFC');
});

test('profile-cover excludes giant floor furniture and documentary-run fixes lang + rethrows DIRECTOR_QA_REJECTED', () => {
  assert.equal(profileCover.VALID_COVER_PROP_IDS.has('cooking_pot_stove_3d'), false);
  assert.equal(profileCover.VALID_COVER_PROP_IDS.has('fireplace_hearth_3d'), false);
  assert.equal(profileCover.VALID_COVER_PROP_IDS.has('dining_table_set_3d'), false);
  assert.equal(profileCover.VALID_COVER_PROP_IDS.has('wooden_doorway_3d'), false);
  assert.equal(profileCover.VALID_COVER_PROP_IDS.has('bank_vault_door_3d'), false);
  assert.equal(profileCover.VALID_COVER_PROP_IDS.has('hospital_monitor_3d'), false);
  assert.equal(profileCover.VALID_COVER_PROP_IDS.has('grocery_shelf_coupons_3d'), false);

  const docSrc = fs.readFileSync(path.join(__dirname, '..', 'documentary-run.js'), 'utf8');
  assert.equal(/\|\|\s*lang\s*\|\|/.test(docSrc), false, 'documentary-run.js must not reference undeclared lang');
  assert.ok(docSrc.includes("if (w3dErr && w3dErr.code === 'DIRECTOR_QA_REJECTED') throw w3dErr;"));
});

test('mergeDirectorAndWriterKeys prioritizes Director keys first and deduplicates', () => {
  const dirKey = 'AIzaDirectorKeyFirst1234567890';
  const writerKey1 = 'AIzaWriterKeyOne123456789012';
  const writerKey2 = 'AIzaWriterKeyTwo123456789012';
  const merged = director.mergeDirectorAndWriterKeys({
    directorApiKey: dirKey,
    directorApiKeys: [dirKey, writerKey1],
    apiKey: writerKey1,
    apiKeys: [writerKey1, writerKey2]
  });
  assert.deepEqual(merged, [dirKey, writerKey1, writerKey2]);
});
