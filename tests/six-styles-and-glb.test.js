'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const esbuild = require('esbuild');

const ROOT = path.join(__dirname, '..');
const WORLD3D_DIR = path.join(ROOT, 'remotion', 'world3d');
const MODELS_DIR = path.join(ROOT, 'assets', '3d', 'models');

const dc = require('../world3d-director-compiler');
const glbRegistry = require('../world3d-glb-registry');

test('resolveNicheVisualStyle maps all 6 niches & accounts to distinct visual styles', () => {
  assert.equal(dc.resolveNicheVisualStyle('whatif', 'COSMOS'), 'roblox_toy');
  assert.equal(dc.resolveNicheVisualStyle('jokes', 'FIKRA'), 'pixar_oval');
  assert.equal(dc.resolveNicheVisualStyle('myths', 'EPOCH'), 'clay_stopmotion');
  assert.equal(dc.resolveNicheVisualStyle('chaos', 'SIGNAL'), 'toon_comic');
  assert.equal(dc.resolveNicheVisualStyle('therapy', 'BIO'), 'ceramic_diorama');
  assert.equal(dc.resolveNicheVisualStyle('chrono', 'NEURO'), 'sculpted_noir');

  const unique = new Set([
    dc.resolveNicheVisualStyle('whatif'),
    dc.resolveNicheVisualStyle('jokes'),
    dc.resolveNicheVisualStyle('myths'),
    dc.resolveNicheVisualStyle('chaos'),
    dc.resolveNicheVisualStyle('therapy'),
    dc.resolveNicheVisualStyle('chrono')
  ]);
  assert.equal(unique.size, 6, 'all 6 niches must have distinct visual styles');
});

test('inferWeatherFromText detects all 7 weather modes across EN & TR', () => {
  assert.equal(dc.inferWeatherFromText('Thunderstorm and lightning hit the tower'), 'storm');
  assert.equal(dc.inferWeatherFromText('Dışarıda sağanak yağmur yağıyor'), 'rain');
  assert.equal(dc.inferWeatherFromText('Heavy snow covered the village roof'), 'snow');
  assert.equal(dc.inferWeatherFromText('Sabah sisli göl kenarında'), 'fog');
  assert.equal(dc.inferWeatherFromText('Golden sunset over the mountains'), 'golden_sunset');
  assert.equal(dc.inferWeatherFromText('Gece fener ışığında yürüyor'), 'night_lantern');
  assert.equal(dc.inferWeatherFromText('Bright sunny morning'), 'sunny');
});

test('all 4 upgraded 3D components compile cleanly via esbuild', () => {
  for (const name of ['StylizedCharacter3D.jsx', 'WeatherAtmosphere3D.jsx', 'GlbAsset3D.jsx', 'DirectedFilm3D.jsx']) {
    const file = path.join(WORLD3D_DIR, name);
    assert.ok(fs.existsSync(file), `${name} must exist`);
    const res = esbuild.buildSync({
      entryPoints: [file],
      bundle: false,
      format: 'esm',
      loader: { '.jsx': 'jsx', '.js': 'js' },
      write: false
    });
    assert.ok(res.outputFiles.length > 0 && res.outputFiles[0].text.length > 200, `${name} compiled`);
  }
});

test('StylizedCharacter3D exposes all 6 styles and new universal poses', () => {
  const src = fs.readFileSync(path.join(WORLD3D_DIR, 'StylizedCharacter3D.jsx'), 'utf8');
  for (const style of ['roblox_toy', 'pixar_oval', 'clay_stopmotion', 'toon_comic', 'ceramic_diorama', 'sculpted_noir']) {
    assert.ok(src.includes(`${style}:`), `missing style ${style}`);
  }
  for (const pose of ['crouch', 'laugh_doubled_over', 'wave_both', 'shiver_cold', 'shield_rain']) {
    assert.ok(src.includes(`pName === '${pose}'`), `missing pose ${pose}`);
  }
});

test('downloaded CC0 GLB pack is valid binary glTF and wired cleanly by tidyAndSolveBlueprint', () => {
  const assets = glbRegistry.listGlbAssets(MODELS_DIR);
  assert.ok(assets.length >= 10, `expected >= 10 CC0 .glb models, got ${assets.length}`);
  for (const a of assets) {
    const abs = path.join(MODELS_DIR, a.file);
    const buf = fs.readFileSync(abs);
    assert.equal(buf.subarray(0, 4).toString('ascii'), 'glTF', `${a.file} must start with glTF header`);
    assert.ok(buf.length < 2 * 1024 * 1024, `${a.file} must stay compact (< 2 MB)`);
  }

  const bp = dc.tidyAndSolveBlueprint({
    cast: { HOCA: { outfit: 'scholar_robe', headwear: 'turban' } },
    scenes: [
      {
        sceneIndex: 0,
        setting: 'lake_shore',
        actors: [{ castId: 'HOCA', slot: 'center_mid', pose: 'crouch' }],
        props: [{ id: 'tree_pine', slot: 'prop_right_near' }]
      }
    ]
  }, {
    topic: 'Yağmurlu gecede göl kenarında fenerle',
    nicheId: 'jokes',
    hostAccount: 'FIKRA',
    timedScenes: [{ text: 'Yağmur altında göl kenarında fener yanıyor.' }]
  });

  assert.equal(bp.visualStyle, 'pixar_oval');
  assert.equal(bp.scenes[0].weather, 'rain');
  const treeProp = bp.scenes[0].props.find((p) => p.id === 'tree_pine');
  assert.ok(treeProp && treeProp.glbFile === '/assets/3d/models/tree_pine.glb', 'tree_pine must auto-resolve to GLB');
});
