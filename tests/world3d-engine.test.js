const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');

const world3dCatalog = require('../world3d-catalog');
const world3dDirector = require('../world3d-director');
const autonomousCoder = require('../autonomous-story-coder');

test('world3d-catalog exposes Phase 3 29 3D worlds, 70 props, camera moves, and portal transitions', () => {
  const cat = world3dCatalog.getCatalog();
  assert.equal(cat.worlds.length, 29);
  assert.equal(cat.props.length, 70);
  assert.equal(cat.cameraMoves.length, 12);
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
    assert.equal(summary.worlds.length, 29);
    assert.equal(summary.props.length, 70);
    assert.equal(summary.cameraMoves.length, 12);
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
