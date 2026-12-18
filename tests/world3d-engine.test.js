const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');

const world3dCatalog = require('../world3d-catalog');
const world3dDirector = require('../world3d-director');
const autonomousCoder = require('../autonomous-story-coder');

test('world3d-catalog exposes Phase 2 25 3D worlds, 60 props, camera moves, and portal transitions', () => {
  const cat = world3dCatalog.getCatalog();
  assert.equal(cat.worlds.length, 25);
  assert.equal(cat.props.length, 60);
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
    assert.equal(summary.worlds.length, 25);
    assert.equal(summary.props.length, 60);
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
      topic: 'What if $5 million landed in your bank account?',
      timedScenes: [{ startFrame: 0, durationFrames: 90, spokenText: 'Five million dollars landed at 7 AM.', words: [] }],
      nicheId: 'whatif',
      hostAccount: 'COSMOS'
    }
  );
  assert.equal(moneyPlan.scenes[0].vfx, 'money_rain');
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

  const scripts = [...pubHtml.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)];
  assert.ok(scripts.length >= 1);
  for (let i = 0; i < scripts.length; i++) {
    new vm.Script(scripts[i][1], { filename: `inline_${i}.js` });
  }
});
