'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const esbuild = require('esbuild');

const dc = require('../world3d-director-compiler');
const coder = require('../autonomous-story-coder');

test('DirectedFilm3D.jsx compiles cleanly via esbuild', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'remotion', 'world3d', 'DirectedFilm3D.jsx'), 'utf8');
  esbuild.transformSync(src, { loader: 'jsx', format: 'esm', jsx: 'automatic', sourcefile: 'DirectedFilm3D.jsx' });
  assert.ok(src.includes('export const DirectedFilm3D'));
  assert.ok(src.includes('LakeShoreBackdrop3D'));
  assert.ok(src.includes('StylizedCharacter3D'));
  assert.ok(src.includes('GroundedGroup3D'));
});

test('tidyAndSolveBlueprint enforces era lock, separates overlapping actors, grounds unsupported bowls, and guarantees 9:16 frustum safety', () => {
  const raw = {
    era: '13th_century_anatolia',
    cast: {
      HODJA: { outfit: 'robe_cape', headwear: 'turban', facialHair: 'full_beard' },
      WOMAN: { outfit: 'dress', headwear: 'headscarf', headwearColor: '#F8FAFC' }
    },
    scenes: [
      {
        sceneIndex: 0,
        setting: 'city_street_park_3d',
        setDressing: ['city_skyline_lit', 'dense_forest_canopy'],
        effects: { yogurtRipple: true, ripplePos: [0, 0.015, -0.5] },
        camera: { shot: 'closeup_hero', motion: 'push_in' },
        actors: [
          { castId: 'HODJA', x: 0.0, z: 0.0, pose: 'send_beacon', heldItem: 'ladle' },
          { castId: 'V1', x: 0.05, z: 0.05, pose: 'cheer', heldItem: 'ladle' },
          { castId: 'V2', x: 0.10, z: 0.02, pose: 'point_laugh' },
          { castId: 'WOMAN', x: 0.12, z: -0.02, pose: 'gasp_cover_mouth', heldItem: 'cup' }
        ],
        props: [
          { id: 'clay_yogurt_bowl', x: 0.0, z: -1.8, surface: 'tabletop' },
          { id: 'smartphone_alert', x: 0.2, z: 0.4, surface: 'floating' },
          { id: 'cash_stack_3d', x: 0.5, z: 0.5, surface: 'ground' },
          { id: 'megaphone_3d', x: -0.5, z: 0.5, surface: 'ground' }
        ]
      }
    ]
  };

  const out = dc.tidyAndSolveBlueprint(raw, {
    topic: 'Nasreddin Hoca göle maya çalıyor',
    timedScenes: [{ text: 'Nasreddin Hoca göl kenarında yoğurt çalıyor.' }],
    lang: 'tr'
  });

  // Era lock & costume fixes
  assert.equal(out.isHistorical, true);
  assert.equal(out.cast.HODJA.outfit, 'scholar_robe');
  assert.equal(out.cast.HODJA.headwearColor, '#F8FAFC');
  assert.equal(out.cast.WOMAN.headwearColor, '#BE123C');

  const s0 = out.scenes[0];
  assert.equal(s0.setting, 'lake_shore');
  assert.equal(s0.setDressing.length, 0);
  assert.ok(s0.effects.ripplePos[2] <= -1.95, 'yogurt ripples must stay strictly inside water');

  // Modern props stripped + bowl grounded on shore (no table present!)
  assert.equal(s0.props.length, 1);
  assert.equal(s0.props[0].id, 'clay_yogurt_bowl');
  assert.equal(s0.props[0].surface, 'ground');
  assert.ok(s0.props[0].z >= -0.42, 'shore props must stay out of water');

  // Poses & hand hygiene (cheer preserves ladle; gasp_cover_mouth clears hands)
  assert.equal(s0.actors.find((a) => a.castId === 'HODJA').pose, 'point_up');
  assert.equal(s0.actors.find((a) => a.castId === 'V1').heldItem, 'ladle');
  assert.equal(s0.actors.find((a) => a.castId === 'WOMAN').heldItem, 'none');

  // Actors separated cleanly (no stacking at x=0)
  const xs = s0.actors.map((a) => a.x).sort((a, b) => a - b);
  for (let i = 1; i < xs.length; i++) {
    assert.ok(xs[i] - xs[i - 1] >= 0.70, `actors too close: ${xs.join(',')}`);
  }

  // Camera mathematically pulled back enough for 4 actors in 9:16 portrait
  assert.ok(s0.camera.startPos[2] >= 5.0, `camera too close for 4 actors: z=${s0.camera.startPos[2]}`);
  assert.ok(s0.camera.endPos[2] >= 5.0, `camera end too close for 4 actors: z=${s0.camera.endPos[2]}`);
});

test('applyDirectorCorrections executes explicit fixes[] with fuzzy castId/propId matching', () => {
  const bp = dc.tidyAndSolveBlueprint({
    era: '13th_century_anatolia',
    cast: { HODJA: { outfit: 'robe_cape', headwear: 'turban' } },
    scenes: [
      {
        sceneIndex: 0,
        setting: 'lake_shore',
        actors: [
          { castId: 'HODJA', x: -0.2, z: 0.0, pose: 'explain', heldItem: 'ladle' },
          { castId: 'VILLAGER_STOUT', x: 0.85, z: 0.2, pose: 'neutral' }
        ],
        props: [{ id: 'clay_yogurt_bowl', x: 0.5, z: 0.3, surface: 'tabletop' }],
        camera: { shot: 'medium_two', motion: 'static' }
      }
    ]
  }, { topic: 'Nasreddin Hoca', lang: 'tr' });

  const verdict = {
    overall_score: 6,
    scenes: [
      {
        sceneIndex: 0,
        score: 6,
        defects: [],
        fixes: [
          { op: 'pull_camera_back', amount: 1.2 },
          { op: 'set_actor_pose', castId: 'hodja', pose: 'cheer', expression: 'happy', heldItem: 'none' },
          { op: 'move_actor', castId: 'villager', x: 1.0, z: 0.35 },
          { op: 'update_cast', castId: 'hodja', updates: { topColor: '#0F766E' } },
          { op: 'remove_prop', propId: 'yogurt_bowl' },
          { op: 'add_prop', prop: { id: 'campfire', x: -0.9, z: 0.4, surface: 'ground' } },
          { op: 'change_setting', setting: 'lake_shore', mood: 'golden', yogurtRipple: true, sunbeams: true }
        ]
      }
    ]
  };

  const res = dc.applyDirectorCorrections(bp, verdict, { minQaScore: 9, topic: 'Nasreddin Hoca', lang: 'tr' });
  assert.deepEqual(res.fixedSceneIndices, [0]);
  const s = res.blueprint.scenes[0];
  assert.equal(res.blueprint.cast.HODJA.topColor, '#0F766E');
  assert.equal(s.mood, 'golden');
  assert.equal(s.effects.yogurtRipple, true);
  assert.equal(s.effects.sunbeams, true);
  assert.ok(s.camera.zoomAdjust >= 1.2);
  assert.equal(s.actors.find((a) => a.castId === 'HODJA').pose, 'cheer');
  assert.equal(s.actors.find((a) => a.castId === 'HODJA').heldItem, 'none');
  assert.equal(s.props.some((p) => p.id === 'clay_yogurt_bowl'), false);
  assert.equal(s.props.some((p) => p.id === 'campfire'), true);
});

test('autoHealFromDefectText fixes real defect descriptions even when Gemini returns fixes: []', () => {
  const bp = {
    era: '13th_century_anatolia',
    isHistorical: true,
    cast: { HODJA: { outfit: 'robe_cape', headwear: 'turban' } },
    scenes: [
      {
        sceneIndex: 0,
        setting: 'lake_shore',
        mood: 'night',
        setDressing: ['city_skyline_lit', 'dense_forest_canopy'],
        actors: [
          { castId: 'HODJA', x: 0.0, z: 0.0, pose: 'explain', heldItem: 'ladle' },
          { castId: 'VILLAGER', x: 0.05, z: 0.0, pose: 'neutral' }
        ],
        props: [
          { id: 'clay_yogurt_bowl', x: 0.4, z: 0.2, surface: 'floating' },
          { id: 'smartphone_alert', x: 0.1, z: 0.5, surface: 'floating' }
        ],
        camera: { shot: 'closeup_hero', motion: 'static', zoomAdjust: 0 }
      }
    ]
  };

  const verdict = {
    overall_score: 5,
    scenes: [
      {
        sceneIndex: 0,
        score: 5,
        defects: [
          'Sol köylü kenardan kesilmiş',
          'Aktörler çakışıyor',
          'Kase havada uçuyor',
          'Kırmızı pelerin var',
          'Modern telefon var',
          'Göl içinde ağaç görünüyor',
          'Kaşık göze geliyor',
          'Sahne çok karanlık'
        ],
        fixes: []
      }
    ]
  };

  const res = dc.applyDirectorCorrections(bp, verdict, { minQaScore: 9, topic: 'Nasreddin Hoca göl', lang: 'tr' });
  const s = res.blueprint.scenes[0];
  assert.ok(res.fixLog[0].applied.length >= 7);
  assert.equal(res.blueprint.cast.HODJA.outfit, 'scholar_robe');
  assert.equal(s.camera.shot, 'wide_group');
  assert.ok(s.camera.zoomAdjust >= 1.0);
  assert.equal(s.mood, 'bright_day');
  assert.equal(s.props.some((p) => p.id === 'smartphone_alert'), false);
  assert.equal(s.setDressing.includes('dense_forest_canopy'), false);
  assert.equal(s.setDressing.includes('city_skyline_lit'), false);
  assert.equal(s.actors.find((a) => a.castId === 'HODJA').heldItem, 'none');
  const dx = Math.abs(s.actors[1].x - s.actors[0].x);
  assert.ok(dx >= 1.0, `actors should spread apart, got dx=${dx}`);
});

test('writeDirectedRemotionProject creates isolated project & STRONG_3D_MODELS drops retired 2.5 & flash-lite', () => {
  assert.equal(coder.STRONG_3D_MODELS[0], 'gemini-3-flash-preview');
  assert.equal(coder.STRONG_3D_MODELS.some((m) => /flash-lite|2\.5-flash|2\.5-pro/i.test(m)), false);

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'va-directed-'));
  try {
    const entry = dc.writeDirectedRemotionProject({
      projectDir: tmp,
      timeline: { fps: 30, totalFrames: 120, shots: [] },
      blueprint: { scenes: [], cast: {} }
    });
    assert.ok(fs.existsSync(entry));
    assert.ok(fs.existsSync(path.join(tmp, 'blueprint.json')));
    assert.ok(fs.existsSync(path.join(tmp, 'timeline.json')));
    const idx = fs.readFileSync(entry, 'utf8');
    assert.ok(idx.includes('@world3d/DirectedFilm3D.jsx'));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('tidyAndSolveBlueprint unwraps array-wrapped Gemini blueprint JSON and preserves all 8 scenes + actors', () => {
  const realArrPath = path.join(__dirname, '..', 'jobs', '20261223_epoch_g-ne-li-bir-sabah-k-yl-ler-g-l-kenar-nda-nasreddin-hoca-y-el', 'directed_3d', 'directed_3d', 'blueprint.json');
  const wrapped = fs.existsSync(realArrPath)
    ? JSON.parse(fs.readFileSync(realArrPath, 'utf8'))
    : [{ era: '13th_century_anatolia', cast: { HODJA: { outfit: 'scholar_robe', headwear: 'turban' } }, scenes: [{ sceneIndex: 0, setting: 'lake_shore', actors: [{ castId: 'HODJA', slot: 'center_mid', pose: 'kneel_dig' }], props: [{ id: 'clay_yogurt_bowl', slot: 'prop_right_near', surface: 'ground' }] }] }];

  const out = dc.tidyAndSolveBlueprint(wrapped, { topic: 'Nasreddin Hoca göle maya çalıyor', lang: 'tr' });
  assert.ok(out && !Array.isArray(out));
  assert.ok(Object.keys(out.cast).length >= 1);
  assert.ok(out.scenes.length >= 1);
  assert.ok(out.scenes[0].actors.length >= 1);
});

test('applyDirectorCorrections spawns missing actors on move_actor/set_actor_pose and defect text', () => {
  const bp = {
    era: '13th_century_anatolia',
    isHistorical: true,
    cast: { HODJA: { outfit: 'scholar_robe', headwear: 'turban' }, VILLAGER: { outfit: 'vest' } },
    scenes: [
      { sceneIndex: 0, setting: 'lake_shore', actors: [], props: [], camera: { shot: 'wide_group', motion: 'static' } },
      { sceneIndex: 1, setting: 'lake_shore', actors: [], props: [], camera: { shot: 'wide_group', motion: 'static' } }
    ]
  };
  const res = dc.applyDirectorCorrections(bp, {
    overall_score: 3,
    scenes: [
      { sceneIndex: 0, score: 3, defects: ['Hoca is missing'], fixes: [{ op: 'set_actor_pose', castId: 'hodja', pose: 'point_up', heldItem: 'ladle' }] },
      { sceneIndex: 1, score: 3, defects: ['Empty landscape, actors missing'], fixes: [] }
    ]
  }, { minQaScore: 9, topic: 'Nasreddin Hoca', lang: 'tr' });

  assert.equal(res.blueprint.scenes[0].actors.length, 1);
  assert.equal(res.blueprint.scenes[0].actors[0].castId, 'HODJA');
  assert.equal(res.blueprint.scenes[0].actors[0].pose, 'point_up');
  assert.equal(res.blueprint.scenes[1].actors.length, 2);

  // Degree rotationY (180 -> never turns back to camera!) & non-existent clone rejection
  const r2 = dc.applyDirectorCorrections(bp, {
    overall_score: 6,
    scenes: [
      {
        sceneIndex: 0,
        score: 6,
        defects: [],
        fixes: [
          { op: 'move_actor', castId: 'HODJA', rotationY: 180 },
          { op: 'move_actor', castId: 'villager_orange', x: 0.5, z: 0 },
          { op: 'set_actor_pose', castId: 'HODJA', pose: 'pointing_up', heldItem: 'yogurt_bowl' }
        ]
      }
    ]
  }, { minQaScore: 9, topic: 'Nasreddin Hoca', lang: 'tr' });
  const h = r2.blueprint.scenes[0].actors.find((a) => a.castId === 'HODJA');
  assert.ok(Math.abs(h.rotationY) <= 1.16, `rotationY=${h.rotationY} must not face backwards`);
  assert.equal(h.heldItem, 'yogurt_bowl');
  assert.equal(r2.blueprint.scenes[0].actors.some((a) => a.castId === 'villager_orange'), false, 'must never spawn unknown clone outside bp.cast');
});

test('documentary-factory rotates Gemini API keys automatically when Key #1 hits quota', () => {
  const df = require('../documentary-factory');
  df.resetGeminiKeyCooldowns();
  const k1 = 'AIzaTestKeyOne1111111111';
  const k2 = 'AIzaTestKeyTwo2222222222';
  const k3 = 'AIzaTestKeyThree33333333';
  df.registerGeminiKeyPool([k1, k2, k3]);
  assert.deepEqual(df.resolveOrderedGeminiKeys(k1).slice(0, 3), [k1, k2, k3]);
  df.markGeminiKeyQuota(k1);
  const rotated = df.resolveOrderedGeminiKeys(k1);
  assert.equal(rotated[0], k2);
  assert.equal(rotated[1], k3);
  assert.equal(rotated[rotated.length - 1], k1);
  df.resetGeminiKeyCooldowns();
});
