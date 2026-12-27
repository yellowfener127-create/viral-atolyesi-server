'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');

const ROOT = path.resolve(__dirname, '..');
const parametricKit = require(path.join(ROOT, 'world3d-parametric-kit.js'));
const assetForge = require(path.join(ROOT, 'world3d-asset-forge.js'));
const screenplayPlanner = require(path.join(ROOT, 'cinematic-screenplay-planner.js'));
const compiler = require(path.join(ROOT, 'world3d-director-compiler.js'));
const scriptRefine = require(path.join(ROOT, 'script-refine.js'));

function findEsbuild() {
  try {
    return require('esbuild');
  } catch {
    return require(path.join(ROOT, 'node_modules', 'esbuild'));
  }
}

test('V3 JSX files compile cleanly with esbuild', () => {
  const esbuild = findEsbuild();
  const jsxFiles = [
    'remotion/world3d/Props3DLibrary.jsx',
    'remotion/world3d/StylizedCharacter3D.jsx',
    'remotion/world3d/Worlds3DLibrary.jsx',
    'remotion/world3d/DirectedFilm3D.jsx'
  ];
  for (const rel of jsxFiles) {
    const abs = path.join(ROOT, rel);
    const src = fs.readFileSync(abs, 'utf8');
    const out = esbuild.transformSync(src, {
      loader: 'jsx',
      jsx: 'transform',
      target: 'es2020',
      sourcefile: rel
    });
    assert.ok(out && typeof out.code === 'string' && out.code.length > 200, `${rel} compiled empty`);
  }
});

test('world3d-parametric-kit exposes 8 measured multi-part CAD archetypes and unstacks overlapping parts', () => {
  const expectedIds = [
    'wall_light_switch',
    'doorbell_panel',
    'door_with_handle',
    'wall_speaker_intercom',
    'airplane_passenger_seat',
    'airplane_tray_table',
    'tulip_tea_glass',
    'folded_newspaper'
  ];
  for (const id of expectedIds) {
    const arch = parametricKit.getMeasuredArchetype(id);
    assert.ok(arch, `Missing measured archetype: ${id}`);
    assert.ok(Array.isArray(arch.parts) && arch.parts.length >= 8, `${id} should have >= 8 parts`);
    assert.ok(Array.isArray(arch.dimensionsM) && arch.dimensionsM.length === 3, `${id} missing dimensionsM`);
    assert.ok(Array.isArray(arch.dimensionsCm) && arch.dimensionsCm.length === 3, `${id} missing dimensionsCm`);
  }

  const sw = parametricKit.getMeasuredArchetype('wall_light_switch');
  assert.ok(sw.parts.some((p) => p.partRole === 'rocker_switch' && p.anim === 'toggle_rocker'));
  assert.equal(sw.defaultSurface, 'wall');
  assert.ok(sw.defaultMountY >= 1.25 && sw.defaultMountY <= 1.45);

  const bell = parametricKit.getMeasuredArchetype('doorbell_panel');
  assert.ok(bell.parts.some((p) => p.partRole === 'button' && p.anim === 'press_button'));
  assert.equal(bell.defaultSurface, 'wall');

  const door = parametricKit.getMeasuredArchetype('door_with_handle');
  assert.ok(door.parts.some((p) => p.partRole === 'handle' && p.anim === 'turn_handle'));

  const seat = parametricKit.getMeasuredArchetype('airplane_passenger_seat');
  assert.ok(seat.dimensionsM[1] >= 1.10, `Seat height should be >= 1.10m, got ${seat.dimensionsM[1]}`);

  const badBp = {
    id: 'test_stacked_box',
    labelTr: 'Test Kutu',
    parts: [
      { shape: 'box', pos: [0, 0, 0], size: [0.4, 0.2, 0.3], color: '#F59E0B' },
      { shape: 'box', pos: [0, 0, 0], size: [0.4, 0.2, 0.3], color: '#1E293B' },
      { shape: 'box', pos: [0, 0, 0], size: [0.4, 0.2, 0.3], color: '#38BDF8' }
    ]
  };
  const stackedBefore = parametricKit.detectStackedParts(badBp.parts);
  assert.equal(stackedBefore, true, 'Should detect overlapping stacked parts');
  const repaired = parametricKit.validateAndRepairMeasuredBlueprint(badBp);
  assert.ok(Array.isArray(repaired.dimensionsM) && repaired.dimensionsM.length === 3);
  assert.equal(parametricKit.detectStackedParts(repaired.parts), false, 'Repaired blueprint should have 0 stacked parts');
});

test('cinematic-screenplay-planner heals pipe enums, translates pseudo-fields, guards wearables, expands crowds, corrects comedy mood & builds 1500+ line 12-scene doc with macro_hand_action', () => {
  const timedScenes = Array.from({ length: 12 }, (_, i) => ({
    index: i,
    startSec: i * 4,
    durationSec: 4,
    text: i === 2
      ? 'Temel duvardaki lamba anahtarına uzanıp bastı.'
      : i === 7
        ? 'Bütün kabin kahkahalardan yıkıldı ve alkışladı.'
        : `Sahne ${i + 1} komik uçak yolculuğu fıkrası devam ediyor.`
  }));

  const rawPlan = {
    topic: 'Temel ve Dursun uçakta komik fıkra',
    era: 'modern_everyday',
    isHistorical: false,
    musicMood: 'science',
    cast: {
      TEMEL: {
        role: 'Yolcu',
        skinColor: '#F3CFB6',
        topColor: '#2563EB',
        bottomColor: '#1E293B',
        accessories: [
          { id: 'newspaper_prop', mountPoint: 'chest' },
          { id: 'tea_glass', mountPoint: 'chest' },
          { id: 'pilot_epaulettes', mountPoint: 'shoulder' }
        ]
      },
      CAPTAIN: {
        role: 'Pilot Kaptan',
        skinColor: '#F3CFB6',
        topColor: '#0F172A',
        bottomColor: '#0F172A',
        accessories: [
          { id: 'pilot_epaulettes', mountPoint: 'chest' }
        ]
      }
    },
    scenes: timedScenes.map((ts, i) => ({
      sceneIndex: i,
      setting: i === 2 ? 'hallway_3d' : 'airplane_cabin_3d',
      mood: 'bright_day',
      actors: [
        {
          castId: 'TEMEL',
          slot: 'left_mid',
          x: -0.55,
          z: 0.25,
          pose: i === 1 ? 'sit|lean_forward_sit' : 'sit|laugh_sit',
          expression: 'happy',
          actionBeats: [
            { startPct: 0.0, type: 'slap_forehead', armPose: 'facepalm', lineTr: 'Hay aksi!' },
            { startPct: 0.5, type: 'speak', target: 'CAPTAIN', lineTr: 'Kaptan bu ne?' }
          ]
        }
      ],
      props: [
        { id: 'newspaper_prop', location: 'right_hand_temel' },
        { id: 'airplane_tray_table', x: -0.5, z: 0.65 },
        { id: 'tulip_tea_glass', x: -0.45, z: 0.65 }
      ]
    }))
  };

  const normalized = screenplayPlanner.normalizeScreenplayObject(rawPlan, timedScenes, {
    topic: rawPlan.topic,
    nicheId: 'jokes',
    hostAccount: 'FIKRA'
  });

  // Comedy musicMood correction
  assert.equal(normalized.musicMood, 'comedy_playful');

  // Chest-wearable guard
  const temelAccIds = (normalized.cast.TEMEL.accessories || []).map((a) => a.id);
  assert.ok(!temelAccIds.includes('newspaper_prop'), 'newspaper_prop must not be wearable');
  assert.ok(!temelAccIds.includes('tea_glass'), 'tea_glass must not be wearable');
  assert.ok(!temelAccIds.includes('pilot_epaulettes'), 'civilian TEMEL must not wear pilot_epaulettes');
  const capEp = (normalized.cast.CAPTAIN.accessories || []).find((a) => a.id === 'pilot_epaulettes');
  assert.ok(capEp, 'CAPTAIN should keep pilot_epaulettes');
  assert.equal(capEp.mountPoint, 'shoulder', 'pilot_epaulettes must mount on shoulder');

  // Pipe-enum healing
  assert.equal(normalized.scenes[0].actors[0].pose, 'laugh_sit');
  assert.equal(normalized.scenes[1].actors[0].pose, 'lean_forward_sit');

  // Pseudo-field translation for actionBeats and hand prop
  const s0Beats = normalized.scenes[0].actors[0].actionBeats || [];
  assert.ok(s0Beats.length >= 2);
  assert.ok(s0Beats.some((b) => b.pose === 'facepalm' || b.rightArmPose === 'facepalm'));

  // Crowd auto-expansion on scene 7 ("Bütün kabin...")
  assert.ok(normalized.scenes[7].actors.length >= 3, `Expected crowd expansion, got ${normalized.scenes[7].actors.length}`);
  assert.ok(normalized.scenes[7].actors.some((a) => /PASSENGER_/i.test(a.castId)));

  // Auto macro_hand_action subShots + wall_light_switch + reachAction on scene 2
  const s2 = normalized.scenes[2];
  assert.ok(Array.isArray(s2.subShots) && s2.subShots.length >= 3, 'Expected 3 subShots on light-switch scene');
  assert.ok(s2.subShots.some((ss) => ss.shot === 'macro_hand_action'));
  const swProp = (s2.props || []).find((p) => p.id === 'wall_light_switch');
  assert.ok(swProp && swProp.surface === 'wall' && swProp.y >= 1.30);
  assert.ok(s2.actors[0].reachAction && s2.actors[0].reachAction.targetPropId === 'wall_light_switch');

  // Compile master 0.20s screenplay document >= 1500 lines with CAD dims, elIK & interactive state
  const masterRes = screenplayPlanner.compileMasterVisualScreenplayDocument({
    screenplay: normalized,
    timedScenes,
    fps: 30,
    assetForgeResult: {
      glbMatched: [],
      customBlueprints: {
        wall_light_switch: parametricKit.getMeasuredArchetype('wall_light_switch'),
        airplane_passenger_seat: parametricKit.getMeasuredArchetype('airplane_passenger_seat')
      },
      missingCatalog: []
    }
  });
  const masterDoc = String((masterRes && masterRes.markdown) || masterRes || '');
  const docLines = masterDoc.split('\n');
  assert.ok(docLines.length >= 1500, `Expected >= 1500 lines, got ${docLines.length}`);
  assert.match(masterDoc, /elIK\((left|right)\)=/);
  assert.match(masterDoc, /ANAHTAR=AÇIK|ZİL=BASILI/);
  assert.match(masterDoc, /cm/);

  // Asset forge master CAD doc prints cm/m table
  const forgeRes = assetForge.compileAssetForgeMasterDocument({
    topic: rawPlan.topic,
    screenplay: normalized,
    forgeResult: {
      matchedGlbs: [],
      matchedBuiltins: [],
      matchedSavedBlueprints: [],
      forgedBlueprints: {
        wall_light_switch: parametricKit.getMeasuredArchetype('wall_light_switch')
      },
      sources: { wall_light_switch: 'parametric_kit' },
      inventorySummary: { totalGlbFiles: 0, totalSavedBlueprints: 0 }
    }
  });
  const forgeDoc = String((forgeRes && forgeRes.markdown) || forgeRes || '');
  assert.match(forgeDoc, /Toplam Gerçek Ölçü/);
  assert.match(forgeDoc, /9(\.0)?×14(\.0)?×2\.8 cm/);
});

test('world3d-director-compiler enforces indoor front camera z>=2.35, side cabin window gaze & pipe-enum seat attachment', () => {
  const rawBp = {
    topic: 'Temel uçakta pencereden baktı',
    era: 'modern_everyday',
    isHistorical: false,
    cast: {
      TEMEL: { skinColor: '#F3CFB6', topColor: '#2563EB', bottomColor: '#1E293B' }
    },
    scenes: [
      {
        sceneIndex: 0,
        setting: 'airplane_cabin_3d',
        mood: 'bright_day',
        camera: { shot: 'three_quarter_action', motion: 'push_in' },
        actors: [
          {
            castId: 'TEMEL',
            x: -0.4,
            z: 0.2,
            pose: 'sit|laugh_sit',
            bodyTarget: 'window',
            lookTarget: 'window',
            rotationY: Math.PI
          }
        ],
        props: []
      }
    ]
  };
  const solved = compiler.tidyAndSolveBlueprint(rawBp, {
    timedScenes: [{ index: 0, text: 'Temel uçakta pencereden bakıp güldü.' }],
    topic: rawBp.topic,
    nicheId: 'jokes',
    hostAccount: 'FIKRA'
  });
  const s0 = solved.scenes[0];
  assert.ok(s0.camera.startPos[2] >= 2.35, `Camera start Z behind wall: ${s0.camera.startPos[2]}`);
  assert.ok(s0.camera.endPos[2] >= 2.35, `Camera end Z behind wall: ${s0.camera.endPos[2]}`);

  const actor = s0.actors[0];
  assert.equal(actor.pose, 'laugh_sit');
  assert.ok(Math.abs(actor.rotationY) < 2.2, `Cabin window gaze must be side-angled, not backward: ${actor.rotationY}`);
  const seats = s0.props.filter((p) => p.id === 'airplane_passenger_seat' && p.attachedToActorSeat);
  assert.equal(seats.length, 1, 'Expected 1 attached airplane_passenger_seat for pipe-joined seated actor');
});

test('script-refine voicePlan accepts 12 scenes without rejecting count', () => {
  const prevVoice = process.env.ELEVENLABS_VOICE_ID;
  process.env.ELEVENLABS_VOICE_ID = 'test_voice_id_123';
  try {
    const twelveScenes = Array.from({ length: 12 }, (_, i) => `Scene ${i + 1} short comedy line here.`);
    const plan = scriptRefine.voicePlan({ brand: 'epoch', scenes: twelveScenes });
    assert.ok(plan && plan.text.includes('Scene 12'));
  } finally {
    if (prevVoice === undefined) delete process.env.ELEVENLABS_VOICE_ID;
    else process.env.ELEVENLABS_VOICE_ID = prevVoice;
  }
});

test('public/index.html and index.html are byte-identical and all inline scripts parse cleanly', () => {
  const pubBuf = fs.readFileSync(path.join(ROOT, 'public', 'index.html'));
  const rootBuf = fs.readFileSync(path.join(ROOT, 'index.html'));
  const h1 = crypto.createHash('sha256').update(pubBuf).digest('hex');
  const h2 = crypto.createHash('sha256').update(rootBuf).digest('hex');
  assert.equal(h1, h2, 'public/index.html and index.html differ!');

  const html = pubBuf.toString('utf8');
  assert.match(html, /id="reelAddSceneBtn"/);
  assert.match(html, /id="reelRemoveSceneBtn"/);
  const re = /<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi;
  let m;
  let count = 0;
  while ((m = re.exec(html)) !== null) {
    const code = m[1];
    if (!code.trim()) continue;
    assert.doesNotThrow(() => new vm.Script(code, { filename: `inline-script-${count}.js` }), `Inline script #${count} syntax error`);
    count += 1;
  }
  assert.ok(count >= 1, 'Expected at least 1 inline script block');
});
