const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');

const world3dCatalog = require('../world3d-catalog');
const world3dDirector = require('../world3d-director');
const autonomousCoder = require('../autonomous-story-coder');

test('world3d-catalog exposes Phase 4 34 3D worlds, 70 props, 17 camera moves, and 5 portal transitions', () => {
  const cat = world3dCatalog.getCatalog();
  assert.equal(cat.worlds.length, 34);
  assert.equal(cat.props.length, 70);
  assert.equal(cat.cameraMoves.length, 17);
  assert.equal(cat.portalTransitions.length, 5);

  for (const w of cat.worlds) {
    const meta = world3dCatalog.getWorldMeta(w.id);
    assert.equal(meta.id, w.id);
    assert.ok(meta.anchors && Array.isArray(meta.anchors.actorA));
    assert.ok(meta.cameraBounds && typeof meta.cameraBounds.minZ === 'number');
  }
});

test('sanitizeCustomBlueprint clamps invalid dimensions, normalizes colors, and caps parts at 28', () => {
  assert.equal(world3dCatalog.sanitizeCustomBlueprint(null), null);
  assert.equal(world3dCatalog.sanitizeCustomBlueprint({ parts: [] }), null);

  const manyParts = Array.from({ length: 40 }, (_, i) => ({
    shape: i % 2 === 0 ? 'sphere' : 'invalid_shape',
    pos: [100, -100, 1.2],
    size: [99, 0.001, 0.5],
    color: '#abc',
    emissive: '#f0f',
    emissiveIntensity: 99,
    anim: 'SPIN'
  }));

  const safe = world3dCatalog.sanitizeCustomBlueprint({
    id: 'Giant Demo!!',
    name: 'Test Blueprint',
    scale: 12,
    parts: manyParts
  });

  assert.equal(safe.id, 'giant_demo');
  assert.equal(safe.placement, 'floating');
  assert.equal(safe.scale, 2.4);
  assert.equal(safe.parts.length, 28);
  assert.equal(safe.parts[0].shape, 'sphere');
  assert.equal(safe.parts[1].shape, 'roundedBox');
  assert.deepEqual(safe.parts[0].pos, [2.5, -2.5, 1.2]);
  assert.deepEqual(safe.parts[0].size, [2.6, 0.04, 0.5]);
  assert.equal(safe.parts[0].color, '#AABBCC');
  assert.equal(safe.parts[0].emissive, '#FF00FF');
  assert.equal(safe.parts[0].emissiveIntensity, 4.0);
  assert.equal(safe.parts[0].anim, 'spin');

  const groundedBp = world3dCatalog.sanitizeCustomBlueprint({
    id: 'village_campfire',
    name: 'Village Campfire',
    placement: 'ground',
    lightColor: '#fb923c',
    lightIntensity: 2.0,
    parts: [
      { shape: 'cylinder', pos: [0, 0.1, 0], size: [0.2, 0.6, 0.2], color: '#573B26', anim: 'none' },
      { shape: 'cone', pos: [0, 0.4, 0], size: [0.35, 0.6, 0.35], color: '#F97316', anim: 'flicker' },
      { shape: 'sphere', pos: [0, 0.8, 0], size: [0.15, 0.15, 0.15], color: '#FFFFFF', anim: 'steam_rise' }
    ]
  });
  assert.equal(groundedBp.placement, 'ground');
  assert.equal(groundedBp.floatBob, false);
  assert.equal(groundedBp.spinSpeed, 0);
  assert.equal(groundedBp.lightColor, '#FB923C');
  assert.equal(groundedBp.lightIntensity, 2.0);
  assert.equal(groundedBp.parts[1].anim, 'flicker');
  assert.equal(groundedBp.parts[2].anim, 'steam_rise');
});

test('saveCustomBlueprint, loadCustomBlueprint, deleteCustomBlueprint, listGlbModels, and buildCatalogSummaryForPrompt work cleanly', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'va-3d-bp-'));
  const modelsDir = fs.mkdtempSync(path.join(os.tmpdir(), 'va-3d-glb-'));
  try {
    const saved = world3dCatalog.saveCustomBlueprint('Viking Helmet 3D', {
      name: 'Horned Iron Helmet',
      parts: [
        { shape: 'sphere', pos: [0, 0, 0], size: [0.6, 0.6, 0.6], color: '#64748B', metalness: 0.8 },
        { shape: 'cone', pos: [-0.35, 0.2, 0], size: [0.14, 0.4, 0.14], color: '#FEF3C7' },
        { shape: 'cone', pos: [0.35, 0.2, 0], size: [0.14, 0.4, 0.14], color: '#FEF3C7' }
      ]
    }, dir);

    assert.equal(saved.id, 'viking_helmet_3d');
    const loaded = world3dCatalog.loadCustomBlueprint('viking_helmet_3d', dir);
    assert.equal(loaded.parts.length, 3);
    assert.equal(world3dCatalog.listSavedBlueprints(dir).length, 1);

    fs.writeFileSync(path.join(modelsDir, 'custom_rocket.glb'), Buffer.from('glTF'));
    const glbs = world3dCatalog.listGlbModels(modelsDir);
    assert.equal(glbs.length, 1);
    assert.equal(glbs[0].id, 'custom_rocket');

    const summary = world3dCatalog.buildCatalogSummaryForPrompt({ blueprintsDir: dir, modelsDir });
    assert.equal(summary.worlds.length, 34);
    assert.equal(summary.props.length, 70);
    assert.equal(summary.cameraMoves.length, 17);
    assert.ok(summary.savedCustomBlueprints.some((s) => s.startsWith('viking_helmet_3d')));
    assert.ok(summary.glbModels.some((s) => s.startsWith('custom_rocket')));

    assert.equal(world3dCatalog.deleteCustomBlueprint('viking_helmet_3d', dir), true);
    assert.equal(world3dCatalog.deleteCustomBlueprint('viking_helmet_3d', dir), false);
    assert.equal(world3dCatalog.listSavedBlueprints(dir).length, 0);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
    fs.rmSync(modelsDir, { recursive: true, force: true });
  }
});

test('world3d-director exposes 10 account mascots, 5 niche pools, and keyword routing', () => {
  assert.equal(world3dDirector.ACCOUNT_MASCOT_LIST.length, 10);
  assert.equal(Object.keys(world3dDirector.NICHE_WORLD_POOLS).length, 5);
  assert.equal(world3dDirector.guessWorld3DFromText('Deep under the ocean, one whale sings', 'therapy', 0), 'ocean_abyss_3d');
  assert.equal(world3dDirector.guessWorld3DFromText('Vikings in ancient arena battles', 'myths', 0), 'ancient_arena_3d');
  assert.equal(world3dDirector.guessProp3DFromText('Why airplane windows have a tiny pinhole', 0), 'airplane_window_pinhole_3d');
});

test('sanitizeWorld3DPlan deduplicates adjacent worlds, enforces money_rain lock, and pairs portal transitions', () => {
  const timedScenes = [
    { startFrame: 0, durationFrames: 90, spokenText: 'Deep under the ocean waves, whale songs travel far.', words: [] },
    { startFrame: 90, durationFrames: 90, spokenText: 'Inside their brain, sonar frequencies echo cleanly.', words: [] },
    { startFrame: 180, durationFrames: 90, spokenText: 'Water carries acoustic pulses much faster than air.', words: [] }
  ];

  const rawScience = {
    scenes: [
      { sceneIndex: 0, worldId: 'ocean_abyss_3d', vfx: 'money_rain', camera: { move: 'orbit_right', exitPortal: 'dive_into_head' }, actors: [{ isHost: true }], heroProp: { id: 'whale_3d' } },
      { sceneIndex: 1, worldId: 'ocean_abyss_3d', vfx: 'money_rain', camera: { move: 'dolly_push_in' }, actors: [{ isHost: true }], heroProp: { id: 'brain_glow_3d' } },
      { sceneIndex: 2, worldId: 'ocean_abyss_3d', vfx: 'bubbles', camera: { move: 'crane_pull_reveal' }, actors: [{ isHost: true }], heroProp: { id: 'sound_wave_3d' } }
    ]
  };

  const plan = world3dDirector.sanitizeWorld3DPlan(rawScience, {
    topic: 'How whale songs travel across the ocean',
    timedScenes,
    nicheId: 'therapy',
    hostAccount: 'THERAPY'
  });

  assert.equal(plan.scenes.length, 3);
  for (let i = 1; i < plan.scenes.length; i++) {
    assert.notEqual(plan.scenes[i].worldId, plan.scenes[i - 1].worldId, `Scene ${i} must change 3D world`);
  }
  assert.equal(plan.scenes.some((s) => s.vfx === 'money_rain'), false, 'money_rain blocked on non-money topic');
  assert.equal(plan.scenes[0].camera.exitPortal, 'dive_into_head');
  assert.equal(plan.scenes[1].camera.enterPortal, 'emerge_forward');
  assert.ok(Array.isArray(plan.sfxCues) && plan.sfxCues.length > 0);

  const moneyPlan = world3dDirector.sanitizeWorld3DPlan(
    { scenes: [{ sceneIndex: 0, worldId: 'luxury_mansion_3d', vfx: 'money_rain', heroProp: { id: 'cash_stack_3d' } }] },
    {
      topic: 'What if money rain fell from the sky at 7 AM?',
      timedScenes: [{ startFrame: 0, durationFrames: 90, spokenText: 'Money rain poured over five million dollars at 7 AM.', words: [] }],
      nicheId: 'whatif',
      hostAccount: 'COSMOS'
    }
  );
  assert.equal(moneyPlan.scenes[0].vfx, 'money_rain');
});

test('sanitizeWorld3DPlan choreographs literal multi-character story scenes and keeps heavy props grounded at y=0', () => {
  const storyScenes = [
    { startFrame: 0, durationFrames: 90, text: 'Your mom smiles by the doorway as your dad places a black briefcase on the dining table.', words: [] },
    { startFrame: 90, durationFrames: 90, text: 'Outside your apartment door, two suited bodyguards open a gleaming luxury car for your dad.', words: [] },
    { startFrame: 180, durationFrames: 90, text: 'A traveler rides his horse along the village road toward a cottage.', words: [] },
    { startFrame: 270, durationFrames: 90, text: 'Inside beside the crackling fireplace, an elder aunt is cooking stew in a pot.', words: [] }
  ];

  // Test even if raw Gemini tries to float a luxury car at y=2.5 or trigger money_rain on billionaire mention
  const messy = {
    scenes: [
      { sceneIndex: 0, vfx: 'money_rain' },
      { sceneIndex: 1, worldId: 'apartment_curb_3d', props: [{ id: 'luxury_sedan_3d', position: [0, 2.5, 0] }] }
    ]
  };
  const plan = world3dDirector.sanitizeWorld3DPlan(messy, {
    topic: 'What if your dad was a secret billionaire?',
    timedScenes: storyScenes,
    nicheId: 'whatif',
    hostAccount: 'COSMOS'
  });

  assert.equal(plan.scenes[0].vfx === 'money_rain', false, 'money_rain blocked unless cash literally rains');
  assert.equal(plan.scenes[0].worldId, 'dining_room_3d');
  assert.ok(plan.scenes[0].actors.some((a) => a.castId === 'DAD' && a.pose === 'place_on_table'));
  assert.ok(plan.scenes[0].actors.some((a) => a.castId === 'MOM'));
  assert.ok(plan.scenes[0].props.some((p) => p.id === 'dining_table_set_3d' && p.position[1] === 0));
  assert.ok(plan.scenes[0].props.some((p) => p.id === 'black_briefcase_3d' && p.placement === 'tabletop'));

  assert.equal(plan.scenes[1].worldId, 'apartment_curb_3d');
  assert.equal(plan.scenes[1].actors.length, 4);
  const sedan = plan.scenes[1].props.find((p) => p.id === 'luxury_sedan_3d');
  assert.ok(sedan, 'luxury_sedan_3d present');
  assert.equal(sedan.position[1], 0, 'luxury_sedan_3d must never float in the sky');

  assert.equal(plan.scenes[2].worldId, 'village_path_exterior_3d');
  const horse = plan.scenes[2].props.find((p) => p.id === 'horse_3d');
  assert.ok(horse && horse.position[1] === 0, 'horse_3d must stand cleanly at y=0');

  assert.equal(plan.scenes[3].worldId, 'cottage_fireplace_3d');
  assert.ok(plan.scenes[3].actors.some((a) => a.castId === 'ELDER_AUNT' && a.pose === 'stir_pot' && a.heldItem === 'ladle'));
  assert.ok(plan.scenes[3].props.some((p) => p.id === 'fireplace_hearth_3d' && p.position[1] === 0));
  assert.ok(plan.scenes[3].props.some((p) => p.id === 'cooking_pot_stove_3d' && p.position[1] === 0));

  const customGroundPlan = world3dDirector.sanitizeWorld3DPlan({
    customBlueprints: {
      village_campfire: {
        id: 'village_campfire',
        name: 'Campfire',
        placement: 'ground',
        parts: [{ shape: 'cone', pos: [0, 0.4, 0], size: [0.3, 0.6, 0.3], color: '#F97316', anim: 'flicker' }]
      }
    },
    scenes: [
      { sceneIndex: 0, worldId: 'village_path_exterior_3d', props: [{ id: 'custom', customKey: 'village_campfire', position: [0.5, 2.4, -0.8] }] }
    ]
  }, {
    topic: 'Campfire by the village cottage',
    timedScenes: [{ startFrame: 0, durationFrames: 90, text: 'A warm campfire crackles outside.', words: [] }],
    nicheId: 'whatif',
    hostAccount: 'COSMOS'
  });
  const cfProp = customGroundPlan.scenes[0].props.find((p) => p.customKey === 'village_campfire');
  assert.ok(cfProp, 'custom blueprint attached');
  assert.equal(cfProp.placement, 'ground');
  assert.equal(cfProp.position[1], 0, 'custom grounded blueprint must snap to y=0');
});

test('autonomous-story-coder model cooldown prioritizes gemini-3-flash-preview and avoids 503 cooled models', () => {
  autonomousCoder.resetModelCooldowns();
  try {
    const autoSrc = fs.readFileSync(path.join(__dirname, '..', 'autonomous-story-coder.js'), 'utf8');
    const docSrc = fs.readFileSync(path.join(__dirname, '..', 'documentary-factory.js'), 'utf8');
    assert.match(autoSrc, /\[\s*'gemini-3-flash-preview'/);
    assert.match(docSrc, /geminiCandidates[\s\S]*?'gemini-3-flash-preview'/);

    const initial = autonomousCoder.prioritizeAvailableModels([
      'gemini-3-flash-preview',
      'gemini-3.6-flash',
      'gemini-3.8-flash'
    ]);
    assert.equal(initial[0], 'gemini-3-flash-preview');

    autonomousCoder.markModelCooldown('gemini-3-flash-preview', 'HTTP 503 high demand', 60000);
    const afterCooldown = autonomousCoder.prioritizeAvailableModels([
      'gemini-3-flash-preview',
      'gemini-3.6-flash',
      'gemini-3.8-flash'
    ]);
    assert.equal(afterCooldown[0], 'gemini-3.6-flash');
    assert.equal(afterCooldown[afterCooldown.length - 1], 'gemini-3-flash-preview');
  } finally {
    autonomousCoder.resetModelCooldowns();
  }
});

test('remotion/Root.jsx registers World3DVideo alongside existing compositions', () => {
  const rootSrc = fs.readFileSync(path.join(__dirname, '..', 'remotion', 'Root.jsx'), 'utf8');
  assert.match(rootSrc, /id="World3DVideo"/);
  assert.match(rootSrc, /id="DirectorStageVideo"/);
  assert.match(rootSrc, /id="StoryboardVideo"/);
});

test('DirectorStageVideo safely guards null heroProp and documentary-run + local-downloader wire World3D + Studio UI compiles cleanly', () => {
  const directorJsx = fs.readFileSync(path.join(__dirname, '..', 'remotion', 'DirectorStageVideo.jsx'), 'utf8');
  assert.match(directorJsx, /heroProp\s*!=\s*null\s*&&\s*heroProp\.x\s*!=\s*null/);

  const docRun = fs.readFileSync(path.join(__dirname, '..', 'documentary-run.js'), 'utf8');
  assert.match(docRun, /world3dDirector\.renderWorld3DFilm/);

  const localDl = fs.readFileSync(path.join(__dirname, '..', 'local-downloader.js'), 'utf8');
  assert.match(localDl, /\/api\/world3d\/catalog/);
  assert.match(localDl, /\/api\/world3d\/blueprints\/generate/);
  assert.match(localDl, /\/api\/world3d\/blueprints\/:id/);
  assert.match(localDl, /cameraPrompt/);

  const pubHtml = fs.readFileSync(path.join(__dirname, '..', 'public', 'index.html'), 'utf8');
  const rootHtml = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  assert.equal(pubHtml, rootHtml, 'public/index.html and index.html must stay byte-for-byte identical');
  assert.match(pubHtml, /id="page-world3d"/);
  assert.match(pubHtml, /id="reelCameraPrompt"/);
  assert.match(pubHtml, /loadWorld3DCatalog/);
  assert.match(pubHtml, /STORY_3D_DIRECTOR_HINT/);

  const scripts = [...pubHtml.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)];
  assert.ok(scripts.length >= 1);
  for (let i = 0; i < scripts.length; i++) {
    new vm.Script(scripts[i][1], { filename: `inline_${i}.js` });
  }
});

test('resolveSceneCollisions3D pushes actors out of dining tables, vehicles, desks, custom blueprints, blocks doorway walk-through, and maintains actor spacing', () => {
  const customBps = {
    big_crate: {
      id: 'big_crate',
      placement: 'ground',
      scale: 1.0,
      parts: [{ shape: 'box', pos: [0, 0.5, 0], size: [1.2, 1.0, 1.0], color: '#78350F' }]
    }
  };

  // 1) Actors spawned inside dining_table_set_3d and overlapping each other
  const tableRes = world3dDirector.resolveSceneCollisions3D(
    [
      { isHost: true, castId: 'host', position: [0, 0, -0.25], moveTo: null },
      { isHost: false, castId: 'DAD', position: [0.1, 0, -0.25], moveTo: null }
    ],
    [{ id: 'dining_table_set_3d', placement: 'ground', position: [0, 0, -0.25], scale: 1.0 }],
    'dining_room_3d',
    customBps
  );
  for (const a of tableRes) {
    const insideTable = Math.abs(a.position[0]) < 1.38 + 0.30 && Math.abs(a.position[2] - (-0.25)) < 0.52 + 0.30;
    assert.equal(insideTable, false, `Actor ${a.castId} must be outside dining table`);
  }
  const distTable = Math.hypot(tableRes[1].position[0] - tableRes[0].position[0], tableRes[1].position[2] - tableRes[0].position[2]);
  assert.ok(distTable >= 0.74, `Actors must stay separated (got ${distTable.toFixed(2)})`);

  // 2) Built-in office desk obstacle pushes actor cleanly out
  const deskRes = world3dDirector.resolveSceneCollisions3D(
    [{ isHost: true, castId: 'host', position: [0, 0, -1.7], moveTo: null }],
    [],
    'office_boardroom_3d',
    {}
  );
  assert.ok(deskRes[0].position[2] >= -0.70, `Actor must be pushed clear of office desk (got z=${deskRes[0].position[2]})`);

  // 3) Path-crossing guard prevents walking through wooden_doorway_3d
  const doorRes = world3dDirector.resolveSceneCollisions3D(
    [{ isHost: true, castId: 'host', position: [1.25, 0, -0.2], moveTo: [1.25, 0, -2.5] }],
    [{ id: 'wooden_doorway_3d', placement: 'ground', position: [1.25, 0, -1.95], scale: 0.95 }],
    'village_path_exterior_3d',
    {}
  );
  assert.ok(doorRes[0].moveTo === null || doorRes[0].moveTo[2] > -1.35, `Actor must never walk through doorway (got ${JSON.stringify(doorRes[0].moveTo)})`);

  // 4) Custom grounded blueprint AABB collision & luxury_sedan_3d collision
  const carCrateRes = world3dDirector.resolveSceneCollisions3D(
    [
      { isHost: true, castId: 'host', position: [0.2, 0, -1.35], moveTo: null },
      { isHost: false, castId: 'DAD', position: [-1.4, 0, -0.6], moveTo: null }
    ],
    [
      { id: 'luxury_sedan_3d', placement: 'ground', position: [0.22, 0, -1.35], scale: 1.0 },
      { id: 'custom', customKey: 'big_crate', placement: 'ground', position: [-1.4, 0, -0.6], scale: 1.0 }
    ],
    'apartment_curb_3d',
    customBps
  );
  const insideCar = Math.abs(carCrateRes[0].position[0] - 0.22) < 1.34 + 0.25 && Math.abs(carCrateRes[0].position[2] - (-1.35)) < 0.72 + 0.25;
  assert.equal(insideCar, false, 'Actor must not spawn inside luxury_sedan_3d');
  const insideCrate = Math.abs(carCrateRes[1].position[0] - (-1.4)) < 0.6 + 0.25 && Math.abs(carCrateRes[1].position[2] - (-0.6)) < 0.5 + 0.25;
  assert.equal(insideCrate, false, 'Actor must not spawn inside custom grounded blueprint');
});

test('hasDirectDialogueCue & strict talking gate silence actors during off-screen narration', () => {
  assert.equal(world3dDirector.hasDirectDialogueCue('Your dad places a black briefcase on the dining table.'), false);
  assert.equal(world3dDirector.hasDirectDialogueCue('Dad says "We are rich now!"'), true);
  assert.equal(world3dDirector.hasDirectDialogueCue('Patron sana gülümseyerek soruyor: hazırsın değil mi?'), true);

  const narrPlan = world3dDirector.sanitizeWorld3DPlan(
    { scenes: [{ sceneIndex: 0, worldId: 'office_boardroom_3d', actors: [{ isHost: true, talking: true, speaks: true }] }] },
    {
      topic: 'Why people react defensively',
      timedScenes: [{ startFrame: 0, durationFrames: 90, text: 'Your boss watches you closely across the desk.', words: [] }],
      nicheId: 'chaos',
      hostAccount: 'CHAOS'
    }
  );
  assert.equal(narrPlan.scenes[0].actors.every((a) => a.talking === false), true, 'All actors must stay silent during narration');

  const dlgPlan = world3dDirector.sanitizeWorld3DPlan(
    { scenes: [{ sceneIndex: 0, worldId: 'office_boardroom_3d', actors: [{ isHost: true, talking: true, speaks: true }] }] },
    {
      topic: 'Direct speech scene',
      timedScenes: [{ startFrame: 0, durationFrames: 90, text: 'Your boss says "Take a seat and listen."', words: [] }],
      nicheId: 'chaos',
      hostAccount: 'CHAOS'
    }
  );
  assert.equal(dlgPlan.scenes[0].actors[0].talking, true, 'Actor may talk when direct dialogue cue exists');
});

test('bindUniversalNarrationEntities catches vehicles, objects, guest characters, and poses across EN & TR niches', () => {
  // EN Chaos niche (boss + coffee + proposal)
  const chaosPlan = world3dDirector.sanitizeWorld3DPlan(
    { scenes: [{ sceneIndex: 0, worldId: 'office_boardroom_3d', actors: [{ isHost: true, position: [0, 0, -1.7] }], props: [] }] },
    {
      topic: 'Workplace psychology',
      timedScenes: [{ startFrame: 0, durationFrames: 90, text: 'Your boss places a coffee cup on the desk and hands you the proposal.', words: [] }],
      nicheId: 'chaos',
      hostAccount: 'SIGNAL'
    }
  );
  assert.ok(chaosPlan.scenes[0].actors.some((a) => a.castId === 'BOSS'), 'BOSS auto-cast in chaos niche');
  assert.ok(chaosPlan.scenes[0].actors.some((a) => a.pose === 'place_on_table'), 'place_on_table pose bound from verb');
  assert.ok(chaosPlan.scenes[0].props.some((p) => p.id === 'coffee_cup_steam' && p.placement === 'tabletop' && p.scale <= 0.5));
  assert.ok(chaosPlan.scenes[0].props.some((p) => p.id === 'bank_deeds_papers_3d' && p.placement === 'tabletop'));

  // TR WhatIf sports car grounded at y=0
  const trPlan = world3dDirector.sanitizeWorld3DPlan(
    { scenes: [{ sceneIndex: 0, worldId: 'city_street_park_3d', props: [] }] },
    {
      topic: 'Ya bir sabah spor araba ile uyansaydın?',
      timedScenes: [{ startFrame: 0, durationFrames: 90, text: 'Kapının önünde kırmızı bir spor araba duruyordu ve arkadaşın şok oldu.', words: [] }],
      nicheId: 'whatif',
      hostAccount: 'COSMOS'
    }
  );
  const sportsCar = trPlan.scenes[0].props.find((p) => p.id === 'luxury_sports_car_3d');
  assert.ok(sportsCar, 'TR sports car auto-bound');
  assert.equal(sportsCar.placement, 'ground');
  assert.equal(sportsCar.position[1], 0);
  assert.ok(trPlan.scenes[0].actors.some((a) => a.castId === 'FRIEND'), 'TR friend auto-cast');

  // EN Myths & Therapy props
  const mythPlan = world3dDirector.sanitizeWorld3DPlan(
    { scenes: [{ sceneIndex: 0, worldId: 'museum_gallery_3d', props: [] }] },
    {
      topic: 'Viking myths',
      timedScenes: [{ startFrame: 0, durationFrames: 90, text: 'Historians studied a viking helmet and a sword inside the museum.', words: [] }],
      nicheId: 'myths',
      hostAccount: 'EPOCH'
    }
  );
  assert.ok(mythPlan.scenes[0].props.some((p) => p.id === 'viking_helmet_3d'));
  assert.ok(mythPlan.scenes[0].props.some((p) => p.id === 'sword_medieval_3d'));

  // Dining room does not duplicate wooden_doorway_3d
  const diningPlan = world3dDirector.sanitizeWorld3DPlan(
    { scenes: [{ sceneIndex: 0, worldId: 'dining_room_3d' }] },
    {
      topic: 'Secret billionaire dad',
      timedScenes: [{ startFrame: 0, durationFrames: 90, text: 'Your mom smiles by the doorway as your dad places a black briefcase on the dining table.', words: [] }],
      nicheId: 'whatif',
      hostAccount: 'COSMOS'
    }
  );
  assert.equal(diningPlan.scenes[0].props.some((p) => p.id === 'wooden_doorway_3d'), false, 'dining_room_3d already has built-in doorway arch');
  const dad = diningPlan.scenes[0].actors.find((a) => a.castId === 'DAD');
  assert.ok(dad && dad.heldItem === 'none', 'No duplicate held briefcase while black_briefcase_3d is animated onto the table');
});

test('CameraDirector3D uses closer 9:16 portrait distances and World3DVideo strictly gates talking', () => {
  const camSrc = fs.readFileSync(path.join(__dirname, '..', 'remotion', 'world3d', 'CameraDirector3D.jsx'), 'utf8');
  assert.match(camSrc, /let posZ = 4\.45;/);
  assert.match(camSrc, /Math\.min\(1\.55,\s*spanPull \+ propPull\)/);
  assert.doesNotMatch(camSrc, /lerp\(6\.9,\s*5\.7/);

  const w3dSrc = fs.readFileSync(path.join(__dirname, '..', 'remotion', 'World3DVideo.jsx'), 'utf8');
  assert.match(w3dSrc, /talking=\{Boolean\(act\.talking\) && isSpeakingNow\}/);

  const charSrc = fs.readFileSync(path.join(__dirname, '..', 'remotion', 'world3d', 'StylizedCharacter3D.jsx'), 'utf8');
  assert.match(charSrc, /rotation=\{\[lArmRot\[0\],\s*0,\s*lArmRot\[1\]\]\}/);
});

test('Layer 1/2 guards lock indoor/outdoor props, eliminate false-positive regexes, cap scales, separate overlapping props, and prevent face occlusion', () => {
  // 1) Indoor/outdoor compatibility lock strips horse_3d and cars from indoor worlds
  const indoorPlan = world3dDirector.sanitizeWorld3DPlan(
    {
      scenes: [{
        sceneIndex: 0,
        worldId: 'cozy_living_room_3d',
        actors: [{ isHost: true, position: [0.4, 0, 0.2], pose: 'explain' }],
        props: [
          { id: 'horse_3d', position: [-0.8, 0, -0.5], placement: 'ground', scale: 1 },
          { id: 'luxury_sedan_3d', position: [0.5, 0, -0.8], placement: 'ground', scale: 1 },
          { id: 'cash_stack_3d', position: [-0.7, 0, -0.5], placement: 'ground', scale: 1.0 }
        ]
      }]
    },
    {
      topic: 'O parayı bir saatliğine saklamak',
      timedScenes: [{ startFrame: 0, durationFrames: 90, text: 'O parayı hemen bankaya bildirir miydin, yoksa bir saatliğine yaşar mıydın?', visualHint: 'Character looking at the money stack', words: [] }],
      nicheId: 'whatif',
      hostAccount: 'COSMOS'
    }
  );
  assert.equal(indoorPlan.scenes[0].props.some((p) => p.id === 'horse_3d'), false, 'horse_3d forbidden indoors');
  assert.equal(indoorPlan.scenes[0].props.some((p) => p.id === 'luxury_sedan_3d'), false, 'luxury_sedan_3d forbidden indoors');
  assert.equal(indoorPlan.scenes[0].props.some((p) => p.id === 'clock_floating'), false, 'bir saatliğine must not spawn clock_floating');
  const cash = indoorPlan.scenes[0].props.find((p) => p.id === 'cash_stack_3d');
  assert.ok(cash && cash.scale <= 0.54, 'cash_stack_3d scale capped');

  // 2) False-positive regex elimination & Gemini cast preservation ("lüks arabalara ve uçak biletlerine")
  const streetPlan = world3dDirector.sanitizeWorld3DPlan(
    {
      scenes: [{
        sceneIndex: 0,
        worldId: 'city_street_park_3d',
        actors: [{ isHost: true, position: [-0.7, 0, 0.3], pose: 'explain' }],
        props: [{ id: 'luxury_sports_car_3d', position: [0.5, 0, -1.5], placement: 'ground', scale: 1 }]
      }]
    },
    {
      topic: '5 milyon dolar',
      timedScenes: [{ startFrame: 0, durationFrames: 90, text: 'Sokağa çıktığında vitrinlere, lüks arabalara ve uçak biletlerine bakıyorsun.', words: [] }],
      nicheId: 'whatif',
      hostAccount: 'COSMOS'
    }
  );
  assert.equal(streetPlan.scenes[0].actors.length, 1, 'Gemini actors must not be hijacked with DAD/BODYGUARD');
  assert.equal(streetPlan.scenes[0].props.some((p) => p.id === 'airplane_window_pinhole_3d'), false, 'uçak biletlerine must not spawn pinhole window');
  assert.equal(streetPlan.scenes[0].props.some((p) => p.id === 'luxury_sedan_3d'), false, 'must not inject duplicate sedan');

  // 3) Real-world metric scale caps applied to Gemini props (coffee_cup_steam & smartphone_alert)
  const cafePlan = world3dDirector.sanitizeWorld3DPlan(
    {
      scenes: [{
        sceneIndex: 0,
        worldId: 'cafe_interior_3d',
        actors: [
          { isHost: true, position: [0.76, 0, -1.2], pose: 'explain' },
          { isHost: false, castId: 'FRIEND_1', position: [-0.76, 0, -1.2], pose: 'wave' },
          { isHost: false, castId: 'FRIEND_2', position: [0, 0, -1.2], pose: 'sit' }
        ],
        props: [
          { id: 'coffee_cup_steam', position: [0.1, 0.9, -0.3], scale: 1.0, placement: 'tabletop' },
          { id: 'coffee_cup_steam', position: [-0.1, 0.9, -0.3], scale: 1.0, placement: 'tabletop' }
        ]
      }]
    },
    {
      topic: 'Cafe celebration',
      timedScenes: [{ startFrame: 0, durationFrames: 90, text: 'Kafede kahve içiyorsunuz.', words: [] }],
      nicheId: 'whatif',
      hostAccount: 'COSMOS'
    }
  );
  const cups = cafePlan.scenes[0].props.filter((p) => p.id === 'coffee_cup_steam');
  assert.equal(cups.length, 2);
  cups.forEach((c) => assert.ok(c.scale <= 0.32, `coffee_cup_steam must be capped <= 0.32 (got ${c.scale})`));
  const cupGap = Math.hypot(cups[1].position[0] - cups[0].position[0], cups[1].position[2] - cups[0].position[2]);
  assert.ok(cupGap >= 0.40, `Cafe mugs must be separated (got ${cupGap.toFixed(2)})`);

  const phoneScene = world3dDirector.sanitizeWorld3DPlan(
    {
      scenes: [{
        sceneIndex: 0,
        worldId: 'dining_room_3d',
        actors: [{ isHost: true, position: [0, 0, -1.2], pose: 'shock' }],
        props: [
          { id: 'dining_table_set_3d', position: [0, 0, -0.3], scale: 1, placement: 'ground' },
          { id: 'smartphone_alert', position: [0, 0.9, -0.5], scale: 1.0, placement: 'tabletop' }
        ]
      }]
    },
    {
      topic: 'Phone alert',
      timedScenes: [{ startFrame: 0, durationFrames: 90, text: 'Telefonun çalıyor.', words: [] }],
      nicheId: 'whatif',
      hostAccount: 'COSMOS'
    }
  );
  const phone = phoneScene.scenes[0].props.find((p) => p.id === 'smartphone_alert');
  assert.ok(phone && phone.scale <= 0.34, 'smartphone_alert scale capped <= 0.34');
  assert.ok(Math.abs(phone.position[0]) >= 0.48, 'smartphone_alert shifted clear of hero torso/face');

  // 4) validateWorld3DSceneGeometry detects and repairs defects
  const brokenScene = {
    worldId: 'cozy_living_room_3d',
    actors: [
      { isHost: true, castId: 'host', position: [0, 0, 0.2], talking: true },
      { isHost: false, castId: 'DAD', position: [0.2, 0, 0.2], talking: true }
    ],
    props: [
      { id: 'horse_3d', position: [0, 1.5, 0], scale: 1.0, placement: 'ground' },
      { id: 'coffee_cup_steam', position: [0, 0.9, 0.2], scale: 1.0, placement: 'tabletop' }
    ]
  };
  const val = world3dDirector.validateWorld3DSceneGeometry(brokenScene, {});
  assert.equal(val.ok, false);
  assert.ok(val.repairedCount >= 3);
  assert.equal(brokenScene.props.some((p) => p.id === 'horse_3d'), false);
  assert.ok(brokenScene.props[0].scale <= 0.32);
  assert.equal(brokenScene.actors.filter((a) => a.talking).length, 1);
});

test('applyWorld3DQaPatch, evaluateQaVerdict (strict 9/10 gate), and exact 9:16 projective frustum math work correctly', () => {
  const plan = world3dDirector.sanitizeWorld3DPlan(
    {
      scenes: [{
        sceneIndex: 0,
        worldId: 'split_comparison_stage_3d',
        camera: { move: 'whip_pan_target' },
        actors: [
          { isHost: true, castId: 'host', position: [-0.82, 0, 0], pose: 'shock' },
          { isHost: false, castId: 'BANK_OFFICER', position: [0.82, 0, 0], pose: 'point_target' }
        ],
        props: [
          { id: 'red_alarm_siren_3d', position: [0.8, 0, -0.8], scale: 0.54, placement: 'ground' },
          { id: 'clock_floating', position: [0, 1.8, -0.2], scale: 0.48, placement: 'floating' }
        ]
      }]
    },
    {
      topic: 'Transfer error',
      timedScenes: [{ startFrame: 0, durationFrames: 90, text: 'Görevli bunun hata olduğunu söylüyor.', words: [] }],
      nicheId: 'whatif',
      hostAccount: 'COSMOS'
    }
  );

  // Verdict must reject 8.5 or any scene < 9
  const failAvg = world3dDirector.evaluateQaVerdict({ overall_score: 8.5, approved: true, scenes: [{ sceneIndex: 0, score: 8.5 }] }, 1, 9);
  assert.equal(failAvg.approved, false);
  const failOneScene = world3dDirector.evaluateQaVerdict({ overall_score: 9.2, approved: true, scenes: [{ sceneIndex: 0, score: 9.5 }, { sceneIndex: 1, score: 8 }] }, 2, 9);
  assert.equal(failOneScene.approved, false);
  const passAll = world3dDirector.evaluateQaVerdict({ overall_score: 9.3, approved: true, scenes: [{ sceneIndex: 0, score: 9 }, { sceneIndex: 1, score: 9.5 }] }, 2, 9);
  assert.equal(passAll.approved, true);

  // Patch removes unwanted clock, adjusts camera, clamps giant requested scale back down to 0.54
  const patched = world3dDirector.applyWorld3DQaPatch(plan, [{
    sceneIndex: 0,
    cameraMove: 'establishing_wide',
    removePropIds: ['clock_floating'],
    propAdjustments: [{ id: 'red_alarm_siren_3d', scale: 2.0, position: [0.6, 0, -0.9] }],
    actorAdjustments: [{ castId: 'BANK_OFFICER', pose: 'explain', talking: false }]
  }]);
  assert.deepEqual(patched.patchedIndices, [0]);
  assert.equal(patched.plan.scenes[0].camera.move, 'establishing_wide');
  assert.equal(patched.plan.scenes[0].props.some((p) => p.id === 'clock_floating'), false);
  assert.equal(patched.plan.scenes[0].props[0].scale, 0.54);
  assert.equal(patched.plan.scenes[0].actors[1].pose, 'explain');

  // Verify exact 9:16 projective frustum math in CameraDirector3D.jsx & actorBounds wiring
  const camSrc = fs.readFileSync(path.join(__dirname, '..', 'remotion', 'world3d', 'CameraDirector3D.jsx'), 'utf8');
  assert.match(camSrc, /actorBounds/);
  assert.match(camSrc, /tanHalfV \* aspect/);
  const w3dSrc = fs.readFileSync(path.join(__dirname, '..', 'remotion', 'World3DVideo.jsx'), 'utf8');
  assert.match(w3dSrc, /actorBounds=\{actorBounds\}/);
});

test('global living-film upgrades: 0-actor shots, 3/4 profile facing, period outfits/helmets, floating stamps, museum pedestal snap, QA patch fixes, and clean monitors', () => {
  const tmpBpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'va-3d-viking-'));
  try {
    const timedScenes = [
      { startFrame: 0, durationFrames: 90, text: 'Vikings wore iron helmets.', words: [] },
      { startFrame: 90, durationFrames: 90, text: 'Museum displays an authentic helmet.', words: [] },
      { startFrame: 180, durationFrames: 90, text: 'Two experts debate the myth.', words: [] },
      { startFrame: 270, durationFrames: 90, text: 'A modern studio shot with no fake board.', words: [] }
    ];

    const plan = world3dDirector.sanitizeWorld3DPlan(
      {
        castMap: {
          VIKING: { outfit: 'tunic_armor', headwear: 'iron_helmet', topColor: '#475569' },
          OPERA: { outfit: 'robe_cape', headwear: 'horned_helmet', topColor: '#7F1D1D' },
          ARCH: { outfit: 'explorer_vest', headwear: 'explorer_hat', topColor: '#A16207' },
          SCI: { outfit: 'lab_coat', headwear: 'crown', topColor: '#FFFFFF' }
        },
        customBlueprints: {
          artifact_a: { id: 'artifact_a', name: 'A', placement: 'ground', parts: [{ shape: 'box', pos: [0, 0.2, 0], size: [0.3, 0.4, 0.3], color: '#999999' }] },
          artifact_b: { id: 'artifact_b', name: 'B', placement: 'ground', parts: [{ shape: 'box', pos: [0, 0.2, 0], size: [0.3, 0.4, 0.3], color: '#888888' }] }
        },
        scenes: [
          {
            sceneIndex: 0,
            worldId: 'ancient_arena_3d',
            actors: [
              { isHost: false, castId: 'ARCH', position: [-0.45, 0, 0.2], pose: 'kneel_dig', heldItem: 'trowel', expression: 'curious' },
              { isHost: false, castId: 'VIKING', position: [0.65, 0, 0.2], pose: 'hammer_forge', heldItem: 'hammer', expression: 'angry' }
            ],
            props: [
              { id: 'red_cross_stamp_3d', placement: 'ground', position: [0.3, 0, -0.2], scale: 1.5 },
              { id: 'custom', customKey: 'artifact_a', placement: 'ground', position: [-1.1, 0, -0.9] },
              { id: 'custom', customKey: 'artifact_b', placement: 'ground', position: [1.1, 0, -0.9] }
            ]
          },
          {
            sceneIndex: 1,
            worldId: 'museum_gallery_3d',
            actors: [],
            props: [
              { id: 'viking_helmet_3d', placement: 'tabletop', position: [0.1, 0.3, -0.45], scale: 1.0 }
            ]
          },
          {
            sceneIndex: 2,
            worldId: 'cozy_living_room_3d',
            actors: [
              { isHost: false, castId: 'OPERA', position: [-0.75, 0, 0.3], pose: 'argue_gesture', heldItem: 'shield' },
              { isHost: false, castId: 'SCI', position: [0.75, 0, 0.3], pose: 'cheer', heldItem: 'sword' }
            ],
            props: []
          },
          {
            sceneIndex: 3,
            worldId: 'modern_studio_3d',
            actors: [],
            props: [{ id: 'green_check_stamp_3d', placement: 'ground', position: [0, 0, -0.2], scale: 1.2 }]
          }
        ]
      },
      { topic: 'Viking helmet myth', timedScenes, nicheId: 'myths', hostAccount: 'EPOCH', blueprintsDir: tmpBpDir }
    );

    // Period outfits & headwear preserved
    assert.equal(plan.castMap.VIKING.outfit, 'tunic_armor');
    assert.equal(plan.castMap.VIKING.headwear, 'iron_helmet');
    assert.equal(plan.castMap.OPERA.outfit, 'robe_cape');
    assert.equal(plan.castMap.OPERA.headwear, 'horned_helmet');
    assert.equal(plan.castMap.ARCH.outfit, 'explorer_vest');
    assert.equal(plan.castMap.ARCH.headwear, 'explorer_hat');
    assert.equal(plan.castMap.SCI.outfit, 'lab_coat');
    assert.equal(plan.castMap.SCI.headwear, 'crown');

    // New poses & held items preserved
    assert.equal(plan.scenes[0].actors[0].pose, 'kneel_dig');
    assert.equal(plan.scenes[0].actors[0].heldItem, 'trowel');
    assert.equal(plan.scenes[0].actors[1].pose, 'hammer_forge');
    assert.equal(plan.scenes[0].actors[1].heldItem, 'hammer');
    assert.equal(plan.scenes[2].actors[0].pose, 'argue_gesture');
    assert.equal(plan.scenes[2].actors[0].heldItem, 'shield');
    assert.equal(plan.scenes[2].actors[1].pose, 'cheer');
    assert.equal(plan.scenes[2].actors[1].heldItem, 'sword');

    // Stamps forced floating >= 1.85 and scale <= 0.52
    const redStamp = plan.scenes[0].props.find((p) => p.id === 'red_cross_stamp_3d');
    assert.ok(redStamp && redStamp.placement === 'floating' && redStamp.position[1] >= 1.85 && redStamp.scale <= 0.52);
    const greenStamp = plan.scenes[3].props.find((p) => p.id === 'green_check_stamp_3d');
    assert.ok(greenStamp && greenStamp.placement === 'floating' && greenStamp.position[1] >= 1.85 && greenStamp.scale <= 0.52);

    // Explicit 0-actor showcase shots respected & portalTarget valid
    assert.equal(plan.scenes[1].actors.length, 0);
    assert.ok(Array.isArray(plan.scenes[1].portalTarget) && plan.scenes[1].portalTarget.length === 3);

    // Museum pedestal snap to y = 1.12
    const mHelm = plan.scenes[1].props.find((p) => p.id === 'viking_helmet_3d');
    assert.deepEqual(mHelm.position, [0, 1.12, -0.4]);
    assert.equal(mHelm.placement, 'tabletop');

    // No auto-generated fallback board in modern_studio_3d
    assert.equal(plan.scenes[3].board, null);

    // Natural 3/4 profile facing between interacting actors
    assert.ok(plan.scenes[2].actors[0].rotationY >= 0.72 && plan.scenes[2].actors[0].rotationY <= 0.82);
    assert.ok(plan.scenes[2].actors[1].rotationY <= -0.72 && plan.scenes[2].actors[1].rotationY >= -0.82);

    // Direct computeStoryRotationY check
    const rLeft = world3dDirector.computeStoryRotationY(
      { position: [-0.7, 0, 0.2], pose: 'explain' },
      [{ position: [-0.7, 0, 0.2], pose: 'explain' }, { position: [0.7, 0, 0.2], pose: 'explain' }],
      []
    );
    assert.ok(rLeft >= 0.72 && rLeft <= 0.82);

    // QA patch fixes: ambiguous 'custom' does not wipe both custom props; adj.pose='angry' sets expression; adj.rotationY; removeAllActors
    const patched = world3dDirector.applyWorld3DQaPatch(plan, [
      {
        sceneIndex: 0,
        removePropIds: ['custom'],
        actorAdjustments: [{ castId: 'ARCH', pose: 'angry', rotationY: 0.65 }]
      },
      {
        sceneIndex: 2,
        removeAllActors: true
      }
    ]);
    assert.equal(patched.plan.scenes[0].props.filter((p) => p.id === 'custom').length, 2, 'ambiguous custom must not delete multiple custom props');
    assert.equal(patched.plan.scenes[0].actors[0].expression, 'angry');
    assert.equal(patched.plan.scenes[0].actors[0].rotationY, 0.65);
    assert.equal(patched.plan.scenes[2].actors.length, 0);

    // Validate static source invariants
    const worldsSrc = fs.readFileSync(path.join(__dirname, '..', 'remotion', 'world3d', 'Worlds3DLibrary.jsx'), 'utf8');
    assert.equal(worldsSrc.includes('Why did you -> What led to'), false, 'leaked studio monitor text must be removed');
    assert.equal(worldsSrc.includes('SHIFT THE PHRASE'), false, 'leaked SHIFT THE PHRASE default text must be removed');
    assert.match(worldsSrc, /z = -7\.5 \+ \(\(t \* 2\.2/);

    const propsSrc = fs.readFileSync(path.join(__dirname, '..', 'remotion', 'world3d', 'Props3DLibrary.jsx'), 'utf8');
    assert.match(propsSrc, /let lowest = Infinity/);
    assert.match(propsSrc, /liftY/);

    const dirSrc = fs.readFileSync(path.join(__dirname, '..', 'world3d-director.js'), 'utf8');
    assert.match(dirSrc, /audit\.overallScore >= bestPreScore/);
  } finally {
    fs.rmSync(tmpBpDir, { recursive: true, force: true });
  }
});

test('dual-Gemini Director API, Remotion syncCompProps, full-authority patching, physical guards, and UI wiring work cleanly', () => {
  const docKeys = require('../documentary-keys');
  const keysFile = path.join(__dirname, '..', 'keys', 'documentary.json');
  const hadKeysFile = fs.existsSync(keysFile);
  const origKeysBytes = hadKeysFile ? fs.readFileSync(keysFile) : null;
  const tmpBpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'va-3d-dd-'));

  try {
    // 1) Dedicated Director Gemini API key pool CRUD + resolution
    assert.equal(docKeys.usableGeminiKey('short'), false);
    assert.equal(docKeys.usableGeminiKey('AIzaSyTEST_DIRECTOR_KEY_1234567890ABCD'), true);
    const saved1 = docKeys.saveDirectorGeminiKey('AIzaSyTEST_DIRECTOR_KEY_1234567890ABCD', 'Direktör Test 1');
    assert.equal(saved1.keys.length >= 1, true);
    const added1 = saved1.keys.find((k) => k.label === 'Direktör Test 1');
    assert.ok(added1 && added1.active === true);
    const resolved = docKeys.resolveDirectorGeminiKeys('AIzaSyOVERRIDE_BODY_KEY_9876543210XYZ', []);
    assert.equal(resolved[0], 'AIzaSyOVERRIDE_BODY_KEY_9876543210XYZ');
    assert.ok(resolved.includes('AIzaSyTEST_DIRECTOR_KEY_1234567890ABCD'));
    docKeys.removeDirectorGeminiKey(added1.id);

    // 2) syncCompProps returns a fresh composition carrying patched props
    const synced = world3dDirector.syncCompProps({ id: 'World3DVideo', props: { old: true } }, { old: false, patched: true });
    assert.deepEqual(synced.props, { old: false, patched: true });

    // 3) Physical guards: lang='tr' banner, doorway rear-wall lock, auto dining table, thought_cloud & stamp head clearance, HERO/host consistency, 3-scene room continuity
    const timed = [
      { startFrame: 0, durationFrames: 90, text: 'Baban seni yemek masasına çağırıyor.', words: [] },
      { startFrame: 90, durationFrames: 90, text: 'Annen kapıyı kapatıyor, baban siyah çanta koyuyor.', words: [] },
      { startFrame: 180, durationFrames: 90, text: 'Masanın üstündeki tapu ve banka dökümleri çıkıyor.', words: [] },
      { startFrame: 270, durationFrames: 90, text: 'Dürüst ol: teşekkür mü ederdin yoksa kızar mıydın?', words: [] }
    ];
    const plan = world3dDirector.sanitizeWorld3DPlan(
      {
        castMap: {
          HERO: { outfit: 'hoodie', topColor: '#334155' },
          DAD: { outfit: 'cardigan', topColor: '#4B5563' },
          MOM: { outfit: 'cardigan', topColor: '#991B1B' }
        },
        scenes: [
          {
            sceneIndex: 0,
            worldId: 'dining_room_3d',
            actors: [{ isHost: false, castId: 'HERO', position: [-0.58, 0, -0.82], pose: 'sit' }],
            props: [{ id: 'black_briefcase_3d', placement: 'tabletop', position: [0, 0.9, -0.25] }]
          },
          {
            sceneIndex: 1,
            worldId: 'dining_room_3d',
            actors: [{ isHost: false, castId: 'MOM', position: [-0.8, 0, -0.2], pose: 'wave' }],
            props: [
              { id: 'wooden_doorway_3d', placement: 'ground', position: [-1.1, 0, 0.9] },
              { id: 'black_briefcase_3d', placement: 'tabletop', position: [0.1, 0.9, -0.25] }
            ]
          },
          {
            sceneIndex: 2,
            worldId: 'dining_room_3d',
            actors: [],
            props: [{ id: 'bank_deeds_papers_3d', placement: 'tabletop', position: [0, 0.9, -0.25] }]
          },
          {
            sceneIndex: 3,
            worldId: 'cozy_living_room_3d',
            actors: [{ isHost: true, castId: 'host', position: [0, 0, 0.45], pose: 'explain' }],
            props: [
              { id: 'thought_cloud_3d', placement: 'floating', position: [0, 2.05, 0], scale: 0.5 },
              { id: 'green_check_stamp_3d', placement: 'floating', position: [-0.35, 1.9, 0.2], scale: 0.45 },
              { id: 'red_cross_stamp_3d', placement: 'floating', position: [0.35, 1.9, 0.2], scale: 0.45 }
            ]
          }
        ]
      },
      { topic: 'Gizli milyarder baba', lang: 'tr', timedScenes: timed, nicheId: 'whatif', hostAccount: 'COSMOS', blueprintsDir: tmpBpDir }
    );

    assert.equal(plan.castMap.host.topColor, '#334155', 'host inherits HERO hoodie consistency');
    assert.equal(plan.scenes[3].topBanner, 'SEN NE YAPARDIN?', 'Turkish video must get Turkish default final banner');
    assert.equal(plan.scenes[2].worldId, 'dining_room_3d', '3rd consecutive dining table scene stays in dining_room_3d');
    assert.ok(plan.scenes[0].props.some((p) => p.id === 'dining_table_set_3d'), 'auto-adds dining_table_set_3d when missing');
    assert.ok(plan.scenes[1].props.some((p) => p.id === 'dining_table_set_3d'), 'auto-adds dining_table_set_3d in scene 1 too');
    const door = plan.scenes[1].props.find((p) => p.id === 'wooden_doorway_3d');
    assert.ok(door && door.position[2] <= -1.85, 'wooden_doorway_3d locked behind actors');
    const cloud = plan.scenes[3].props.find((p) => p.id === 'thought_cloud_3d');
    assert.ok(cloud && cloud.position[1] >= 2.58, 'thought_cloud_3d elevated above head/hair');
    const gStamp = plan.scenes[3].props.find((p) => p.id === 'green_check_stamp_3d');
    const rStamp = plan.scenes[3].props.find((p) => p.id === 'red_cross_stamp_3d');
    assert.ok(Math.abs(gStamp.position[0]) >= 0.76 || gStamp.position[1] >= 2.58, 'green_check clears head/ears');
    assert.ok(Math.abs(rStamp.position[0]) >= 0.76 || rStamp.position[1] >= 2.58, 'red_cross clears head/ears');

    // 4) Full-authority applyWorld3DQaPatch (object form with castMapUpdates, upsertCustomBlueprints, addProps, replaceActors, camera fine controls, board, vfx, topBanner)
    const fa = world3dDirector.applyWorld3DQaPatch(plan, {
      castMapUpdates: { HERO: { outfit: 'suit', topColor: '#0F172A' } },
      upsertCustomBlueprints: {
        golden_key_3d: {
          id: 'golden_key_3d',
          name: 'Golden Key',
          placement: 'tabletop',
          parts: [{ shape: 'box', pos: [0, 0.1, 0], size: [0.4, 0.1, 0.1], color: '#FACC15' }]
        }
      },
      patches: [
        {
          sceneIndex: 2,
          vfx: 'floating_dust',
          topBanner: 'DEV MİRAS',
          board: { badge: 'TAPU', title: '10 HANELİ SERVET', subtitle: 'GİZLİ ŞİRKET' },
          camera: { move: 'dolly_push_in', zoomMultiplier: 0.9, offsetX: 0.12, offsetY: 0.08, lookOffsetY: -0.05, fov: 44 },
          addProps: [{ id: 'custom', customKey: 'golden_key_3d', placement: 'tabletop', position: [0.45, 0.9, -0.25] }],
          addActors: [{ isHost: false, castId: 'DAD', position: [0.65, 0, -1.0], pose: 'explain' }]
        }
      ]
    }, { blueprintsDir: tmpBpDir });
    assert.equal(fa.plan.castMap.HERO.topColor, '#0F172A');
    assert.equal(fa.plan.castMap.host.topColor, '#0F172A');
    assert.ok(fa.plan.customBlueprints.golden_key_3d);
    assert.equal(fa.plan.scenes[2].vfx, 'floating_dust');
    assert.equal(fa.plan.scenes[2].topBanner, 'DEV MİRAS');
    assert.equal(fa.plan.scenes[2].board.title, '10 HANELİ SERVET');
    assert.equal(fa.plan.scenes[2].camera.zoomMultiplier, 0.9);
    assert.equal(fa.plan.scenes[2].camera.fov, 44);
    assert.ok(fa.plan.scenes[2].props.some((p) => p.customKey === 'golden_key_3d'));
    assert.equal(fa.plan.scenes[2].actors.length, 1);

    // 5) Exports & cross-file wiring invariants
    assert.equal(typeof world3dDirector.reviseWorld3DScenesWithWriter, 'function');
    const dirSrc = fs.readFileSync(path.join(__dirname, '..', 'world3d-director.js'), 'utf8');
    assert.match(dirSrc, /comp = syncCompProps\(comp, inputProps\)/);
    assert.match(dirSrc, /world3d_director_dialogue\.json/);

    const localDl = fs.readFileSync(path.join(__dirname, '..', 'local-downloader.js'), 'utf8');
    assert.match(localDl, /\/api\/director-gemini-keys/);
    assert.match(localDl, /directorGeminiKeys/);

    const docRun = fs.readFileSync(path.join(__dirname, '..', 'documentary-run.js'), 'utf8');
    assert.match(docRun, /directorApiKeys/);

    const pubHtml = fs.readFileSync(path.join(__dirname, '..', 'public', 'index.html'), 'utf8');
    const rootHtml = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
    assert.equal(pubHtml, rootHtml, 'public/index.html and index.html must stay byte-for-byte identical');
    assert.match(pubHtml, /id="directorGeminiCard"/);
    assert.match(pubHtml, /id="w3dDirectorApiPill"/);
    assert.match(pubHtml, /directorGeminiKeysInOrder/);
    const scripts = [...pubHtml.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)];
    for (let i = 0; i < scripts.length; i++) {
      new vm.Script(scripts[i][1], { filename: `inline_dd_${i}.js` });
    }
  } finally {
    fs.rmSync(tmpBpDir, { recursive: true, force: true });
    if (hadKeysFile && origKeysBytes) fs.writeFileSync(keysFile, origKeysBytes);
    else if (!hadKeysFile && fs.existsSync(keysFile)) fs.unlinkSync(keysFile);
  }
});

test('universal physics laws: blueprint LLM alias normalization, support-surface gravity, plate avoidance, held-item dedupe, real seating, and anti-rubber-stamp QA', () => {
  const tmpBpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'va-3d-univ-'));
  try {
    // 1) Custom blueprint LLM alias normalization (type/radius/height/position/transparent) + tabletop metric auto-cap
    const glassBp = world3dCatalog.sanitizeCustomBlueprint({
      id: 'water_glass',
      name: 'Glass of Water',
      placement: 'tabletop',
      parts: [
        { type: 'cylinder', radius: 0.25, height: 0.80, position: { x: 0, y: 0.4, z: 0 }, color: '#ccffff', transparent: true },
        { type: 'tube', radius: 0.22, height: 0.50, pos: [0, 0.25, 0], color: '#38bdf8', opacity: 0.65 }
      ]
    });
    assert.ok(glassBp);
    assert.equal(glassBp.parts[0].shape, 'cylinder');
    assert.equal(glassBp.parts[1].shape, 'cylinder');
    assert.deepEqual(glassBp.parts[0].pos, [0, 0.4, 0]);
    assert.deepEqual(glassBp.parts[0].size, [0.5, 0.8, 0.5]);
    assert.ok(glassBp.parts[0].opacity < 0.85, 'transparent:true sets translucent opacity');
    assert.ok(0.8 * glassBp.scale <= 0.43, `drinkware tabletop blueprint must auto-cap <= 0.42m (got ${(0.8 * glassBp.scale).toFixed(3)})`);

    // 2) General tabletop object auto-cap <= 0.78m
    const bigBoxBp = world3dCatalog.sanitizeCustomBlueprint({
      id: 'antique_globe_stand',
      name: 'Antique Globe Stand',
      placement: 'tabletop',
      parts: [{ type: 'cube', width: 1.5, height: 1.4, depth: 1.0, pos: [0, 0.7, 0], color: '#B45309' }]
    });
    assert.equal(bigBoxBp.parts[0].shape, 'box');
    assert.ok(1.5 * bigBoxBp.scale <= 0.79, `general tabletop blueprint must auto-cap <= 0.78m (got ${(1.5 * bigBoxBp.scale).toFixed(3)})`);

    // 3) Universal gravity & support surfaces across multiple worlds + plate avoidance + auto-table indoors + duplicate held-item stripping
    const univPlan = world3dDirector.sanitizeWorld3DPlan(
      {
        customBlueprints: {
          water_glass: {
            id: 'water_glass',
            name: 'Glass of Water',
            placement: 'tabletop',
            parts: [{ type: 'cylinder', radius: 0.14, height: 0.34, pos: [0, 0.17, 0], color: '#ccffff', transparent: true }]
          }
        },
        scenes: [
          // Scene 0: science_lab_3d — floating glowing_brain marked tabletop at z=-0.4 must snap onto lab_bench (z=-2.1, y=1.10)
          {
            sceneIndex: 0,
            worldId: 'science_lab_3d',
            actors: [{ isHost: true, position: [-0.6, 0, 0.3], pose: 'explain' }],
            props: [{ id: 'glowing_brain', placement: 'tabletop', position: [0.2, 0.9, -0.4], scale: 1.2 }]
          },
          // Scene 1: office_boardroom_3d — bank_deeds_papers_3d must snap onto office_desk (z=-1.7, y=0.88)
          {
            sceneIndex: 1,
            worldId: 'office_boardroom_3d',
            actors: [{ isHost: true, position: [0, 0, -1.7], pose: 'sit' }],
            props: [{ id: 'bank_deeds_papers_3d', placement: 'tabletop', position: [0.4, 1.3, -0.2], scale: 0.8 }]
          },
          // Scene 2: cozy_living_room_3d — actor holding cup + duplicate floating coffee_cup_steam stripped; book snapped to coffee_table (y=0.48)
          {
            sceneIndex: 2,
            worldId: 'cozy_living_room_3d',
            actors: [{ isHost: true, position: [0, 0, -0.5], pose: 'sit', heldItem: 'cup' }],
            props: [
              { id: 'coffee_cup_steam', placement: 'floating', position: [0.1, 1.4, -0.2], scale: 0.3 },
              { id: 'book_open_3d', placement: 'tabletop', position: [0.2, 1.2, 0.2], scale: 0.5 }
            ]
          },
          // Scene 3: dining_room_3d — water_glass placed directly on left white plate [-0.48, 0.87, -0.09] must avoid plate; actor sits on real chair
          {
            sceneIndex: 3,
            worldId: 'dining_room_3d',
            actors: [{ isHost: true, position: [-0.55, 0, -0.9], pose: 'sit' }],
            props: [
              { id: 'dining_table_set_3d', placement: 'ground', position: [0, 0, -0.25], scale: 1.0 },
              { id: 'custom', customKey: 'water_glass', placement: 'tabletop', position: [-0.48, 1.3, -0.09], scale: 1.0 }
            ]
          },
          // Scene 4: modern_studio_3d (indoor without built-in furniture) — orphaned physical tabletop prop auto-spawns dining_table_set_3d
          {
            sceneIndex: 4,
            worldId: 'modern_studio_3d',
            actors: [{ isHost: true, position: [-0.8, 0, 0.3], pose: 'place_on_table' }],
            props: [
              { id: 'custom', customKey: 'water_glass', placement: 'tabletop', position: [0, 1.6, 0], moveTo: [0.15, 1.6, -0.25], scale: 1.0 }
            ]
          },
          // Scene 5: ancient_arena_3d (seatless world) — pose='sit' converts cleanly to standing pose (NO air-sitting!)
          {
            sceneIndex: 5,
            worldId: 'ancient_arena_3d',
            actors: [{ isHost: true, position: [0, 0, 0.2], pose: 'sit', expression: 'curious' }],
            props: [{ id: 'shield_metallic', placement: 'floating', position: [0.6, 1.8, -0.3], scale: 0.8 }]
          },
          // Scene 6: bedroom_night_3d — pose='sit' snaps ON the bed (z=-1.20) instead of being pushed off!
          {
            sceneIndex: 6,
            worldId: 'bedroom_night_3d',
            actors: [{ isHost: true, position: [0, 0, -1.3], pose: 'sit' }],
            props: [{ id: 'sleep_zzz_3d', placement: 'floating', position: [0.55, 2.2, -0.5], scale: 0.65 }]
          }
        ]
      },
      {
        topic: 'Universal physics demo',
        timedScenes: Array.from({ length: 7 }, (_, i) => ({ startFrame: i * 90, durationFrames: 90, text: `Scene ${i} text.`, words: [] })),
        nicheId: 'therapy',
        hostAccount: 'THERAPY',
        blueprintsDir: tmpBpDir
      }
    );

    // Assert Scene 0: lab bench snap & glowing_brain scale cap
    const labBrain = univPlan.scenes[0].props.find((p) => p.id === 'glowing_brain');
    assert.ok(labBrain);
    assert.equal(labBrain.position[1], 1.10, 'glowing_brain snaps onto science_lab_3d bench top');
    assert.ok(Math.abs(labBrain.position[2] - (-2.1)) <= 0.45, 'glowing_brain sits within bench depth');
    assert.ok(labBrain.scale <= 0.66, 'glowing_brain anchored scale capped <= 0.66');

    // Assert Scene 1: office desk snap & seated swivel chair
    const deeds = univPlan.scenes[1].props.find((p) => p.id === 'bank_deeds_papers_3d');
    assert.ok(deeds && deeds.position[1] === 0.88 && Math.abs(deeds.position[2] - (-1.7)) <= 0.56, 'deeds snap onto office desk');
    assert.equal(univPlan.scenes[1].actors[0].pose, 'sit');
    assert.equal(univPlan.scenes[1].actors[0].position[2], -2.48, 'office seated actor snaps onto swivel chair');

    // Assert Scene 2: sofa sit, duplicate cup stripped, book snapped to coffee table
    assert.equal(univPlan.scenes[2].actors[0].pose, 'sit');
    assert.equal(univPlan.scenes[2].actors[0].position[2], -1.52, 'living room seated actor snaps onto sofa');
    assert.equal(univPlan.scenes[2].props.some((p) => p.id === 'coffee_cup_steam'), false, 'duplicate floating cup stripped while actor holds cup');
    const book = univPlan.scenes[2].props.find((p) => p.id === 'book_open_3d');
    assert.ok(book && book.position[1] === 0.48 && Math.abs(book.position[2] - (-0.62)) <= 0.30, 'book snaps onto coffee table');

    // Assert Scene 3: plate avoidance on dining table + rear chair seat
    const dGlass = univPlan.scenes[3].props.find((p) => p.customKey === 'water_glass');
    assert.ok(dGlass && dGlass.position[1] === 0.87, 'dining water_glass rests on table top');
    assert.ok(Math.hypot(dGlass.position[0] - (-0.48), dGlass.position[2] - (-0.09)) >= 0.30, 'dining water_glass avoids left white plate');
    assert.equal(univPlan.scenes[3].actors[0].pose, 'sit');
    assert.equal(univPlan.scenes[3].actors[0].position[2], -1.07, 'dining seated actor snaps onto rear chair');

    // Assert Scene 4: auto-table in modern_studio_3d + hand-to-table anchor for place_on_table
    assert.ok(univPlan.scenes[4].props.some((p) => p.id === 'dining_table_set_3d'), 'auto-table added for orphaned physical tabletop prop');
    const mGlass = univPlan.scenes[4].props.find((p) => p.customKey === 'water_glass');
    assert.ok(mGlass && Array.isArray(mGlass.moveTo) && mGlass.moveTo[1] === 0.87, 'place_on_table moveTo lands on table top');
    assert.ok(mGlass.position[1] >= 1.0, 'place_on_table starts near actor hand');

    // Assert Scene 5: seatless world converts pose='sit' -> standing
    assert.notEqual(univPlan.scenes[5].actors[0].pose, 'sit', 'seatless world must never allow air-sitting');

    // Assert Scene 6: bedroom bed sit preserved (NOT pushed off by obstacle box!)
    assert.equal(univPlan.scenes[6].actors[0].pose, 'sit');
    assert.equal(univPlan.scenes[6].actors[0].position[2], -1.20, 'bedroom seated actor stays on bed edge');

    // 4) Anti-rubber-stamp QA guard & lite model removal from Vision QA chains
    assert.equal(world3dDirector.isRubberStampQaVerdict({ overallScore: 10, patches: [] }, 'gemini-3.5-flash-lite', {}), true);
    assert.equal(world3dDirector.isRubberStampQaVerdict({ overallScore: 6, patches: [{ sceneIndex: 0 }] }, 'gemini-3.5-flash-lite', {}), false);
    assert.equal(world3dDirector.isRubberStampQaVerdict(
      { overallScore: 10, patches: [], scenes: [{ score: 10, defects: [] }] },
      'gemini-3.6-flash',
      { hadDeterministicRepairs: true, round: 1 }
    ), true);
    assert.equal(world3dDirector.isRubberStampQaVerdict(
      { overallScore: 9.2, patches: [], scenes: [{ score: 9.2, defects: [] }] },
      'gemini-3.6-flash',
      { hadDeterministicRepairs: true, round: 1 }
    ), false);

    const dirSrc = fs.readFileSync(path.join(__dirname, '..', 'world3d-director.js'), 'utf8');
    const qaFuncMatches = [...dirSrc.matchAll(/async function (auditWorld3DKeyframesWithVision|watchAndGradeRenderedWorld3DVideo)[\s\S]*?\n\}/g)];
    assert.equal(qaFuncMatches.length, 2);
    for (const m of qaFuncMatches) {
      assert.equal(m[0].includes('gemini-3.5-flash-lite'), false, `${m[1]} must not trust gemini-3.5-flash-lite`);
    }
  } finally {
    fs.rmSync(tmpBpDir, { recursive: true, force: true });
  }
});

test('cinematic-score-engine synthesizes valid stereo WAV with all 5 moods and sidechain ducking', () => {
  const scoreEngine = require('../cinematic-score-engine');
  assert.equal(Object.keys(scoreEngine.MUSIC_MOODS).length, 5);
  assert.ok(scoreEngine.CINEMA_SFX_EVENTS.length >= 12);

  assert.equal(scoreEngine.pickMusicMoodForNicheAndTopic('whatif', 'Born as an alien on a glowing planet'), 'cosmic_wonder');
  assert.equal(scoreEngine.pickMusicMoodForNicheAndTopic('myths', 'Viking horned helmet origin'), 'mystery_history');
  assert.equal(scoreEngine.pickMusicMoodForNicheAndTopic('therapy', 'Why sleep heals burnout'), 'warm_therapy');
  assert.equal(scoreEngine.pickMusicMoodForNicheAndTopic('whatif', 'Secret billionaire dad reveal'), 'epic_reveal');
  assert.equal(scoreEngine.pickMusicMoodForNicheAndTopic('chaos', 'Psychology trap in conversation'), 'tension_psychology');

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'va-score-'));
  try {
    const outDuck = path.join(tmpDir, 'score_ducked.wav');
    const outDry = path.join(tmpDir, 'score_dry.wav');
    const timed = [{ startSec: 1.0, words: [{ word: 'Testing', start: 0.0, end: 1.5 }, { word: 'ducking', start: 1.5, end: 3.0 }] }];
    const sfx = [{ name: 'crystal_chime', atSec: 0.5, volume: 0.3 }, { name: 'hologram_bloom', atSec: 2.0, volume: 0.28 }, { name: 'radio_ping', atSec: 3.5, volume: 0.28 }];

    const r1 = scoreEngine.renderCinemaScoreWav({ timedScenes: timed, totalDurationSec: 5.0, musicMood: 'cosmic_wonder', sfxEvents: sfx, outWavPath: outDuck, hasVoice: true });
    const r2 = scoreEngine.renderCinemaScoreWav({ timedScenes: timed, totalDurationSec: 5.0, musicMood: 'cosmic_wonder', sfxEvents: [], outWavPath: outDry, hasVoice: false });
    assert.equal(r1.ok, true);
    assert.equal(r2.ok, true);

    const b1 = fs.readFileSync(outDuck);
    const b2 = fs.readFileSync(outDry);
    assert.equal(b1.slice(0, 4).toString('ascii'), 'RIFF');
    assert.equal(b1.slice(8, 12).toString('ascii'), 'WAVE');
    assert.equal(b1.readUInt16LE(22), 2, 'stereo channels');
    assert.equal(b1.readUInt32LE(24), 44100, '44.1kHz sample rate');
    assert.ok(b1.length > 44 + 44100 * 4 * 4, 'full WAV length');

    // Measure RMS energy during speech (2.2s - 3.2s, no SFX overlap) to prove real sidechain ducking
    const rmsWindow = (buf, sSec, eSec) => {
      const startSamp = Math.floor(sSec * 44100);
      const endSamp = Math.floor(eSec * 44100);
      let sum = 0;
      let count = 0;
      for (let i = startSamp; i < endSamp; i++) {
        const off = 44 + i * 4;
        if (off + 2 > buf.length) break;
        const v = buf.readInt16LE(off) / 32768;
        sum += v * v;
        count++;
      }
      return Math.sqrt(sum / Math.max(1, count));
    };
    const duckedRms = rmsWindow(b1, 2.5, 3.2);
    const dryRms = rmsWindow(b2, 2.5, 3.2);
    assert.ok(duckedRms > 0.001, 'non-silent synthesized audio');
    assert.ok(duckedRms < dryRms * 0.72, `expected sidechain ducking during speech (ducked=${duckedRms.toFixed(4)} vs dry=${dryRms.toFixed(4)})`);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('overrideLocks bypasses guardrails deliberately, capability manual lists all features, and local LLM helpers work', () => {
  const manual = world3dDirector.buildEngineCapabilityManual();
  assert.ok(manual.includes('alien_balcony_3d'));
  assert.ok(manual.includes('hologram_classroom_3d'));
  assert.ok(manual.includes('crystal_observatory_3d'));
  assert.ok(manual.includes('deep_space_signal_3d'));
  assert.ok(manual.includes('crane_up_vista'));
  assert.ok(manual.includes('side_profile_3_4'));
  assert.ok(manual.includes('renderStyle'));
  assert.ok(manual.includes('overrideLocks'));
  assert.ok(manual.includes('cosmic_wonder'));
  assert.ok(manual.includes('scholar_robe'));

  const timedScenes = [
    { index: 0, text: 'Alien hovers above floating car indoors', startFrame: 0, durationFrames: 90, words: [] },
    { index: 1, text: 'Normal office scene', startFrame: 90, durationFrames: 90, words: [] }
  ];
  const rawPlan = {
    musicMood: 'cosmic_wonder',
    cinematicUi: 'clean',
    captionTheme: 'mint',
    castMap: {
      HERO: { species: 'alien', outfit: 'scholar_robe', accessories: ['antennae', 'earFins', 'beaconGlow'] }
    },
    scenes: [
      {
        worldId: 'office_boardroom_3d',
        overrideLocks: true,
        forceBanner: true,
        topBanner: 'SURREAL SHOT',
        camera: { move: 'side_profile_3_4', customStartPos: [-3.2, 2.1, 3.0], customEndPos: [1.5, 1.4, 2.8], customLookAt: [0, 1.5, 0], fov: 32, overrideLocks: true },
        actors: [{ isHost: true, castId: 'host', position: [0, 0.85, 0.2], pose: 'low_grav_hop', talking: true, lookOffset: [0.02, -0.01], species: 'alien', accessories: ['antennae'] }],
        props: [{ id: 'luxury_sedan_3d', placement: 'floating', position: [0.4, 1.5, -0.5], scale: 2.2, renderStyle: 'hologram', overrideLocks: true }]
      },
      {
        worldId: 'cafe_interior_3d',
        actors: [{ isHost: true, position: [0, 0.9, 0.2], pose: 'explain' }],
        props: [{ id: 'luxury_sedan_3d', placement: 'floating', position: [0.4, 1.5, -0.5], scale: 2.2 }]
      }
    ]
  };
  const plan = world3dDirector.sanitizeWorld3DPlan(rawPlan, { topic: 'Alien dream', timedScenes, nicheId: 'whatif', hostAccount: 'COSMOS' });
  assert.equal(plan.musicMood, 'cosmic_wonder');
  assert.equal(plan.cinematicUi, 'clean');
  assert.equal(plan.captionTheme, 'mint');

  // Scene 0 (overrideLocks: true) keeps floating indoor car, floating actor y=0.85, scale 2.2, custom camera, talking=true
  const sc0 = plan.scenes[0];
  assert.equal(sc0.overrideLocks, true);
  assert.equal(sc0.forceBanner, true);
  assert.equal(sc0.actors[0].position[1], 0.85);
  assert.equal(sc0.actors[0].talking, true);
  assert.equal(sc0.actors[0].species, 'alien');
  assert.equal(sc0.props[0].id, 'luxury_sedan_3d');
  assert.equal(sc0.props[0].renderStyle, 'hologram');
  assert.equal(sc0.props[0].scale, 2.2);
  assert.deepEqual(sc0.camera.customStartPos, [-3.2, 2.1, 3.0]);
  assert.equal(sc0.camera.fov, 32);

  // Validate preserves override scene untouched
  const v0 = world3dDirector.validateWorld3DSceneGeometry(sc0, plan.customBlueprints);
  assert.equal(v0.ok, true);
  assert.equal(sc0.props[0].id, 'luxury_sedan_3d');

  // Scene 1 (unflagged) STILL enforces indoor-car removal & actor y=0
  const sc1 = plan.scenes[1];
  assert.equal(sc1.actors[0].position[1], 0);
  assert.equal(sc1.props.some((p) => p.id === 'luxury_sedan_3d'), false);

  // Patching global music/UI + camera/prop/actor overrides works cleanly
  world3dDirector.applyWorld3DQaPatch(plan, {
    musicMood: 'epic_reveal',
    cinematicUi: 'classic',
    captionTheme: 'cyan',
    patches: [{
      sceneIndex: 1,
      overrideLocks: true,
      camera: { customStartPos: [0, 3.0, 4.0], fov: 75, overrideLocks: true },
      actorAdjustments: [{ castId: 'host', position: [0.2, 0.5, 0.1], species: 'robot', overrideLocks: true }]
    }]
  });
  assert.equal(plan.musicMood, 'epic_reveal');
  assert.equal(plan.cinematicUi, 'classic');
  assert.equal(plan.captionTheme, 'cyan');
  assert.equal(plan.scenes[1].camera.fov, 75);
  assert.equal(plan.scenes[1].actors[0].position[1], 0.5);
  assert.equal(plan.scenes[1].actors[0].species, 'robot');

  // Local LLM helpers: reasoning tag strip + 6GB VRAM image subsampling
  assert.equal(autonomousCoder.stripReasoningTags('<think>internal plan</think>\n{"ok":true}'), '{"ok":true}');
  const manyImgs = [{ text: 'audit' }, ...Array.from({ length: 16 }, (_, i) => ({ inlineData: { mimeType: 'image/jpeg', data: `img${i}` } }))];
  const conv = autonomousCoder.convertGeminiPartsToOpenAIMessages(manyImgs, { maxImages: 8 });
  assert.equal(conv.hasImages, true);
  assert.equal(conv.imageCount, 8);

  // documentary-keys localLlm normalization & persistence (restoring original file cleanly)
  const docKeys = require('../documentary-keys');
  const storePath = path.join(__dirname, '..', 'keys', 'documentary.json');
  const existed = fs.existsSync(storePath);
  const backup = existed ? fs.readFileSync(storePath, 'utf8') : null;
  try {
    const norm = docKeys.normalizeLocalLlm({ mode: 'hybrid', endpoint: 'http://localhost:11434/v1/', timeoutSec: 9999, maxVisionFrames: 2 });
    assert.equal(norm.mode, 'hybrid');
    assert.equal(norm.endpoint, 'http://localhost:11434/v1');
    assert.equal(norm.timeoutSec, 900);
    assert.equal(norm.maxVisionFrames, 4);

    const saved = docKeys.saveLocalLlmConfig({ mode: 'local', endpoint: 'http://localhost:1234/v1', textModel: 'qwen2.5-coder-14b-instruct', visionModel: 'qwen2.5-vl-7b-instruct' });
    assert.equal(saved.mode, 'local');
    assert.equal(docKeys.getLocalLlmConfig().mode, 'local');
  } finally {
    if (existed && backup != null) fs.writeFileSync(storePath, backup, 'utf8');
    else if (!existed && fs.existsSync(storePath)) fs.unlinkSync(storePath);
  }
});

test('public/index.html and index.html stay byte-identical and all inline scripts parse cleanly', () => {
  const pubHtml = fs.readFileSync(path.join(__dirname, '..', 'public', 'index.html'), 'utf8');
  const rootHtml = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  assert.equal(pubHtml, rootHtml, 'public/index.html and index.html must match byte-for-byte');
  assert.ok(pubHtml.includes('id="localLlmCard"'));
  assert.ok(pubHtml.includes('function saveLocalLlmSettings'));
  assert.ok(pubHtml.includes('function testLocalLlmSettings'));

  const scriptBlocks = [...pubHtml.matchAll(/<script(?:\s+[^>]*)?>([\s\S]*?)<\/script>/gi)];
  assert.ok(scriptBlocks.length > 0);
  scriptBlocks.forEach((m, i) => {
    if (!m[1].trim()) return;
    new vm.Script(m[1], { filename: `inline-script-${i}.js` });
  });
});

test('documentary-run defines music outside fallback block so cinema score path never throws ReferenceError', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'documentary-run.js'), 'utf8');
  const outerDeclIdx = src.indexOf('let music = {');
  const fallbackBlockIdx = src.indexOf('if (current === graded) {');
  const returnMoodIdx = src.indexOf('music_mood: music.mood');
  assert.ok(outerDeclIdx > 0, 'documentary-run.js must declare let music outside if (current === graded)');
  assert.ok(fallbackBlockIdx > outerDeclIdx, 'let music must precede if (current === graded)');
  assert.ok(returnMoodIdx > fallbackBlockIdx, 'music.mood return must follow the mix blocks');
  assert.equal(/if \(current === graded\) \{\s*const music =/.test(src), false, 'must not shadow music with const inside if (current === graded)');
});

test('rich 3D set dressing, sky moods, direct custom blueprint IDs, stamp clearance, topBanner sanitizer, anchor lift, and jersey/hair fixes', () => {
  const tmpBpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'va-3d-rich-'));
  try {
    // 1) All 21 modular set-dressing elements & 10 sky moods exported
    assert.equal(world3dDirector.SET_DRESSING_MODULES.size, 21);
    assert.equal(world3dDirector.VALID_SKY_MOODS.size, 10);

    // 2) sanitizeTopBanner drops truncated narration sentences while keeping short punchy titles
    assert.equal(world3dDirector.sanitizeTopBanner('Daha altı yaşındayken mahalle so'), '');
    assert.equal(
      world3dDirector.sanitizeTopBanner('Daha altı yaşındayken mahalle so', 'Daha altı yaşındayken mahalle sokağında topu ayağından kimse alamıyor.'),
      ''
    );
    assert.equal(world3dDirector.sanitizeTopBanner('SEN NE YAPARDIN?'), 'SEN NE YAPARDIN?');
    assert.equal(world3dDirector.sanitizeTopBanner('MAHALLE YILDIZI'), 'MAHALLE YILDIZI');

    // 3) pickAutoSetDressing & sanitizeWorld3DPlan guarantee >= 2 modules + bgSeed and honor explicit AI overrides
    const autoPlan = world3dDirector.sanitizeWorld3DPlan(
      {
        customBlueprints: {
          goal_post: {
            id: 'goal_post',
            name: 'Goal Post',
            placement: 'ground',
            parts: [{ shape: 'box', pos: [0, 1.0, 0], size: [3.0, 0.1, 0.1], color: '#FFFFFF' }]
          }
        },
        scenes: [
          {
            sceneIndex: 0,
            worldId: 'apartment_curb_3d',
            topBanner: 'Daha altı yaşındayken mahalle so',
            actors: [{ isHost: false, castId: 'HERO_CHILD', position: [-0.6, 0, 0.3], pose: 'explain' }],
            // Direct custom blueprint ID without id:'custom'
            props: [{ id: 'goal_post', position: [0.4, 0, -1.8], scale: 1.0 }]
          },
          {
            sceneIndex: 1,
            worldId: 'luxury_mansion_3d',
            setDressing: ['trophy_cabinet_wall', 'bookshelf_study_wall'],
            skyMood: 'golden_hour',
            actors: [{ isHost: true, castId: 'host', position: [0, 0, 0.2], pose: 'cheer' }],
            props: [{ id: 'red_cross_stamp_3d', placement: 'floating', position: [0, 1.9, 0.1], scale: 0.48 }]
          }
        ]
      },
      {
        topic: 'Mahallede yetişen genç futbol yıldızı',
        lang: 'tr',
        timedScenes: [
          { startFrame: 0, durationFrames: 90, text: 'Daha altı yaşındayken mahalle sokağında topu ayağından kimse alamıyor.', words: [] },
          { startFrame: 90, durationFrames: 90, text: 'Kupa odasında herkes onu alkışlıyor.', words: [] }
        ],
        nicheId: 'myths',
        hostAccount: 'EPOCH',
        blueprintsDir: tmpBpDir
      }
    );

    assert.ok(autoPlan.scenes[0].setDressing.length >= 2, 'scene 0 must auto-populate >= 2 setDressing modules');
    assert.ok(autoPlan.scenes[0].bgSeed > 0, 'scene 0 must get deterministic bgSeed');
    assert.equal(autoPlan.scenes[0].topBanner, '', 'truncated narration leaked into topBanner must be stripped');
    const goalProp = autoPlan.scenes[0].props.find((p) => p.customKey === 'goal_post');
    assert.ok(goalProp && goalProp.id === 'custom', 'direct custom blueprint ID must resolve to { id: custom, customKey }');

    assert.deepEqual(autoPlan.scenes[1].setDressing, ['trophy_cabinet_wall', 'bookshelf_study_wall']);
    assert.equal(autoPlan.scenes[1].skyMood, 'golden_hour');
    const stamp = autoPlan.scenes[1].props.find((p) => p.id === 'red_cross_stamp_3d');
    assert.ok(stamp && (Math.abs(stamp.position[0]) >= 0.76 || stamp.position[1] >= 2.58), `stamp near actor must clear head horizontally or vertically (got ${JSON.stringify(stamp && stamp.position)})`);

    // 4) Manual & static source invariants for Props3DLibrary, StylizedCharacter3D, CameraDirector3D, World3DVideo
    const manual = world3dDirector.buildEngineCapabilityManual();
    assert.match(manual, /setDressing/);
    assert.match(manual, /skyMood/);
    assert.match(manual, /stadium_grandstands_crowd/);
    assert.match(manual, /trophy_cabinet_wall/);
    assert.match(manual, /jersey/);

    const propsSrc = fs.readFileSync(path.join(__dirname, '..', 'remotion', 'world3d', 'Props3DLibrary.jsx'), 'utf8');
    assert.match(propsSrc, /PROP_ANCHOR_HALF_HEIGHT/);
    assert.match(propsSrc, /GROUND_BUILT_PROP_IDS/);

    const charSrc = fs.readFileSync(path.join(__dirname, '..', 'remotion', 'world3d', 'StylizedCharacter3D.jsx'), 'utf8');
    assert.match(charSrc, /hairStyle === 'spiky' && headwear === 'none'/);
    assert.match(charSrc, /outfit === 'jersey'/);

    const w3dSrc = fs.readFileSync(path.join(__dirname, '..', 'remotion', 'World3DVideo.jsx'), 'utf8');
    assert.match(w3dSrc, /<SetDressing3D/);
    assert.match(w3dSrc, /actorPoints=/);

    const setDressingSrc = fs.readFileSync(path.join(__dirname, '..', 'remotion', 'world3d', 'SetDressing3D.jsx'), 'utf8');
    assert.match(setDressingSrc, /SET_DRESSING_MODULE_IDS/);
    assert.match(setDressingSrc, /SKY_MOOD_PRESETS/);
  } finally {
    fs.rmSync(tmpBpDir, { recursive: true, force: true });
  }
});

test('living intra-scene beats, morning skyMood override, dynamic phone UI (no stale $5M), drop_fall physics, and set-dressing compatibility matrix', () => {
  const tmpBpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'va-3d-beats-'));
  try {
    // 1) derivePhoneScreenSpec never leaks stale +$5,000,000 into security/generic topics
    const secPhone = world3dDirector.derivePhoneScreenSpec("Telefonun çalıyor: Ekranda 'BANKA GÜVENLİK' uyarısı yanıp sönüyor.", 'Five million', 'tr', 'stormy');
    assert.equal(secPhone.theme, 'security_alert');
    assert.equal(secPhone.title, 'BANKA GÜVENLİK');
    assert.equal(secPhone.title.includes('5,000,000'), false);

    const genericPhone = world3dDirector.derivePhoneScreenSpec('Arkadaşın sana bir fotoğraf gönderdi.', 'Tarihi keşif', 'tr', 'bright_day');
    assert.equal(genericPhone.theme, 'generic');
    assert.equal(genericPhone.title.includes('5,000,000'), false);

    const morningPhone = world3dDirector.derivePhoneScreenSpec('Sabah yedide yatakta telefonunu açıyorsun ve banka hesabında tam beş milyon dolar duruyor.', 'Beş milyon dolar', 'tr', 'dawn');
    assert.equal(morningPhone.theme, 'bank_deposit');
    assert.equal(morningPhone.timeLabel, '07:00');
    assert.equal(morningPhone.title, '+$5,000,000');

    // 2) Full multi-scene sanitizeWorld3DPlan check
    const plan = world3dDirector.sanitizeWorld3DPlan(
      {
        customBlueprints: {
          modern_bed: { id: 'modern_bed', name: 'Bed', placement: 'ground', parts: [{ shape: 'box', pos: [0, 0.3, 0], size: [2, 0.6, 1.5], color: '#334155' }] }
        },
        castMap: {
          host: { outfit: 'hoodie', topColor: '#2563EB' },
          mom: { outfit: 'cardigan', topColor: '#EC4899' },
          dad: { outfit: 'jacket', topColor: '#1E3A8A', glasses: 'round' }
        },
        scenes: [
          {
            sceneIndex: 0,
            worldId: 'bedroom_night_3d',
            skyMood: 'starry_night', // Wrong night sky on morning text — must override to dawn!
            setDressing: ['dramatic_stage_spotlights', 'bookshelf_study_wall'],
            actors: [{ isHost: true, castId: 'host', position: [0, 0, 0.4], pose: 'shock' }],
            props: [{ id: 'custom', customKey: 'modern_bed', placement: 'ground', position: [0, 0, -0.6] }]
          },
          {
            sceneIndex: 1,
            worldId: 'dining_room_3d',
            actors: [
              { isHost: true, castId: 'host', position: [-0.8, 0, 0.1], pose: 'explain' },
              { isHost: false, castId: 'mom', position: [0.0, 0, 0.1], pose: 'shock', heldItem: 'cup' },
              { isHost: false, castId: 'dad', position: [0.85, 0, 0.1], pose: 'thinking' }
            ],
            props: [{ id: 'dining_table_set_3d', placement: 'ground', position: [0, 0, -0.8] }]
          },
          {
            sceneIndex: 2,
            worldId: 'office_boardroom_3d',
            setDressing: ['hospital_medical_bay', 'city_skyline_lit'],
            actors: [{ isHost: true, castId: 'host', position: [0, 0, 0.2], pose: 'explain' }],
            props: [{ id: 'dining_table_set_3d', placement: 'ground', position: [0, 0, -0.8] }]
          },
          {
            sceneIndex: 3,
            worldId: 'city_street_park_3d',
            actors: [{ isHost: true, castId: 'host', position: [-0.6, 0, 0.2], pose: 'explain' }],
            props: [{ id: 'luxury_sports_car_3d', placement: 'ground', position: [1.3, 0, -1.5], scale: 1.0 }]
          },
          {
            sceneIndex: 4,
            worldId: 'cozy_living_room_3d',
            setDressing: ['luxury_gallery_interior', 'bookshelf_study_wall'],
            actors: [{ isHost: true, castId: 'host', position: [0, 0, 0.2], pose: 'shock' }],
            props: [{ id: 'smartphone_alert', placement: 'tabletop', position: [0.55, 0.88, -0.4], label: '+$5,000,000' }]
          }
        ]
      },
      {
        topic: 'Sabah yedide hesabında beş milyon dolar',
        lang: 'tr',
        timedScenes: [
          {
            startFrame: 0,
            durationFrames: 180,
            text: 'Sabah yedide yatakta telefonunu açıyorsun ve banka hesabında tam beş milyon dolar duruyor.',
            words: [
              { word: 'Sabah', start: 0.1, end: 0.4 },
              { word: 'yedide', start: 0.4, end: 0.8 },
              { word: 'telefonunu', start: 1.1, end: 1.6 },
              { word: 'açıyorsun', start: 1.6, end: 2.1 },
              { word: 'tam', start: 3.6, end: 3.9 },
              { word: 'beş', start: 3.9, end: 4.3 },
              { word: 'milyon', start: 4.3, end: 4.8 },
              { word: 'dolar', start: 4.8, end: 5.2 }
            ]
          },
          {
            startFrame: 180,
            durationFrames: 210,
            text: 'Salona koşup ekranı gösterdiğinde annen fincanını düşürüyor, baban gözlüğünü düzeltip şokla bakakalıyor.',
            words: [
              { word: 'Salona', start: 0.0, end: 0.4 },
              { word: 'ekranı', start: 0.7, end: 1.1 },
              { word: 'gösterdiğinde', start: 1.1, end: 1.8 },
              { word: 'annen', start: 2.0, end: 2.4 },
              { word: 'fincanını', start: 2.5, end: 3.0 },
              { word: 'düşürüyor,', start: 3.1, end: 3.7 },
              { word: 'baban', start: 4.0, end: 4.4 },
              { word: 'gözlüğünü', start: 4.4, end: 4.9 },
              { word: 'düzeltip', start: 4.9, end: 5.5 }
            ]
          },
          {
            startFrame: 390,
            durationFrames: 120,
            text: 'Ofiste görevli durumu anlatıyor.',
            words: [{ word: 'Ofiste', start: 0.0, end: 0.5 }, { word: 'görevli', start: 0.6, end: 1.1 }]
          },
          {
            startFrame: 510,
            durationFrames: 150,
            text: 'Sokağa çıktığında vitrinlere ve lüks arabalara hayranlıkla bakıyorsun.',
            words: [{ word: 'vitrinlere', start: 0.6, end: 1.2 }, { word: 'arabalara', start: 2.0, end: 2.6 }]
          },
          {
            startFrame: 660,
            durationFrames: 150,
            text: "Telefonun çalıyor: Ekranda 'BANKA GÜVENLİK' uyarısı yanıp sönüyor.",
            words: [{ word: 'Telefonun', start: 0.1, end: 0.6 }, { word: 'çalıyor:', start: 0.7, end: 1.3 }, { word: 'uyarısı', start: 2.8, end: 3.4 }]
          }
        ],
        nicheId: 'whatif',
        hostAccount: 'COSMOS',
        blueprintsDir: tmpBpDir
      }
    );

    // Scene 0: morning dawn override + no duplicate bed + no stage spotlights + no trophy cabinet + phoneOverlay
    assert.equal(plan.scenes[0].skyMood, 'dawn');
    assert.equal(plan.scenes[0].props.some((p) => p.customKey === 'modern_bed'), false, 'duplicate bed stripped in bedroom_night_3d');
    assert.equal(plan.scenes[0].setDressing.includes('dramatic_stage_spotlights'), false, 'stage spotlights stripped in bedroom_night_3d');
    assert.equal(plan.scenes[0].setDressing.includes('trophy_cabinet_wall'), false, 'trophy cabinet must not block bedroom window');
    assert.ok(plan.scenes[0].phoneOverlay && plan.scenes[0].phoneOverlay.timeLabel === '07:00');
    assert.ok(Array.isArray(plan.scenes[0].camera.beats) && plan.scenes[0].camera.beats.length >= 2);

    // Scene 1: multi-beat family choreography (cup drop_fall + mom drop_item + dad adjust_glasses + camera beats + no purple overlay!)
    const mom = plan.scenes[1].actors.find((a) => a.castId === 'mom');
    const dad = plan.scenes[1].actors.find((a) => a.castId === 'dad');
    assert.ok(mom && Array.isArray(mom.actionBeats) && mom.actionBeats.some((b) => b.pose === 'drop_item'), 'mom must drop_item');
    assert.ok(dad && Array.isArray(dad.actionBeats) && dad.actionBeats.some((b) => b.pose === 'adjust_glasses'), 'dad must adjust_glasses');
    const cup = plan.scenes[1].props.find((p) => p.id === 'coffee_cup_steam');
    assert.ok(cup && cup.animAction === 'drop_fall' && cup.triggerAtPct > 0.3, 'coffee_cup_steam must drop_fall synced to word timestamp');
    assert.ok(plan.scenes[1].camera.beats.length >= 3, `expected >= 3 camera beats (got ${plan.scenes[1].camera.beats.length})`);
    assert.equal(plan.scenes[1].phoneOverlay, undefined, 'family reaction scene must stay clean without generic popup overlay');

    // Scene 2: compatibility strips hospital_medical_bay & dining_table_set_3d (including heroProp!) in office_boardroom_3d
    assert.equal(plan.scenes[2].setDressing.includes('hospital_medical_bay'), false, 'hospital bay forbidden in office');
    assert.equal(plan.scenes[2].props.some((p) => p.id === 'dining_table_set_3d'), false, 'dining table forbidden in office');
    assert.equal(plan.scenes[2].heroProp, null, 'stripped dining_table_set_3d must not resurrect via heroProp');

    // Scene 3: showroom vitrine selected & supercar positioned clearly in frame
    assert.ok(plan.scenes[3].setDressing.includes('luxury_showroom_vitrine'), 'storefront/car scene gets luxury_showroom_vitrine');
    const car = plan.scenes[3].props.find((p) => p.id === 'luxury_sports_car_3d');
    assert.ok(car && car.position[0] <= 0.85, 'supercar pulled inside portrait frame');

    // Scene 4: stale +$5M stripped, security_alert + phone_ring applied, luxury_gallery_interior stripped from living room
    assert.equal(plan.scenes[4].setDressing.includes('luxury_gallery_interior'), false, 'gallery forbidden in cozy_living_room_3d');
    const phoneProp = plan.scenes[4].props.find((p) => p.id === 'smartphone_alert');
    assert.ok(phoneProp && phoneProp.phoneTheme === 'security_alert' && phoneProp.animAction === 'phone_ring');
    assert.equal(String(phoneProp.label).includes('5,000,000'), false, 'stale $5M must be replaced with BANKA GÜVENLİK');
    assert.ok(plan.scenes[4].phoneOverlay && plan.scenes[4].phoneOverlay.theme === 'security_alert');
  } finally {
    fs.rmSync(tmpBpDir, { recursive: true, force: true });
  }
});
