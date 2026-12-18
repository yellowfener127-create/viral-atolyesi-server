const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const world3dCatalog = require('../world3d-catalog');

test('world3d-catalog exposes Phase 1 3D worlds, props, camera moves, and portal transitions', () => {
  const cat = world3dCatalog.getCatalog();
  assert.equal(cat.worlds.length, 5);
  assert.equal(cat.props.length, 15);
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

test('saveCustomBlueprint, loadCustomBlueprint, and buildCatalogSummaryForPrompt persist cleanly', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'va-3d-bp-'));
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

    const summary = world3dCatalog.buildCatalogSummaryForPrompt(dir);
    assert.equal(summary.worlds.length, 5);
    assert.equal(summary.props.length, 15);
    assert.equal(summary.cameraMoves.length, 12);
    assert.ok(summary.savedCustomBlueprints.some((s) => s.startsWith('viking_helmet_3d')));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('remotion/Root.jsx registers World3DVideo alongside existing compositions', () => {
  const rootSrc = fs.readFileSync(path.join(__dirname, '..', 'remotion', 'Root.jsx'), 'utf8');
  assert.match(rootSrc, /id="World3DVideo"/);
  assert.match(rootSrc, /id="DirectorStageVideo"/);
  assert.match(rootSrc, /id="StoryboardVideo"/);
});
