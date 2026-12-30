'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const esbuild = require('esbuild');

const ROOT = path.resolve(__dirname, '..');
const theaterPresets = require('../world3d-theater-presets');
const hybridBackdrop = require('../world3d-hybrid-backdrop');
const directorCompiler = require('../world3d-director-compiler');
const scoreEngine = require('../cinematic-score-engine');

test('Path 1 files are completely removed and Hybrid 3D wiring is active', () => {
  const deletedFiles = [
    'ai-free-image-router.js',
    'ai-roblox-cinema-planner.js',
    'ai-roblox-cinema-engine.js',
    'remotion/ai-cinema/AiRobloxCinemaFilm.jsx',
    'tests/ai-roblox-cinema-engine.test.js'
  ];
  for (const rel of deletedFiles) {
    assert.equal(fs.existsSync(path.join(ROOT, rel)), false, `Expected ${rel} to be deleted`);
  }

  const docRun = fs.readFileSync(path.join(ROOT, 'documentary-run.js'), 'utf8');
  assert.equal(docRun.includes('ai-roblox-cinema-engine'), false);
  assert.equal(docRun.includes('hybrid3d: opts.hybrid3d !== false'), true);

  const localDl = fs.readFileSync(path.join(ROOT, 'local-downloader.js'), 'utf8');
  assert.equal(localDl.includes('ai-roblox-cinema-planner'), false);

  // Confirm new SFX from 2b3b6cf are preserved in cinematic-score-engine.js
  const scoreSrc = fs.readFileSync(path.join(ROOT, 'cinematic-score-engine.js'), 'utf8');
  assert.equal(scoreSrc.includes('alarm_beep'), true);
  assert.equal(scoreSrc.includes('comedy_pop'), true);
  assert.equal(scoreSrc.includes('turbulence_rumble'), true);
  assert.equal(typeof scoreEngine.renderCinemaScoreWav, 'function');
});

test('StylizedCharacter3D.jsx fixes arm-into-chest clipping signs & adds Universal Torso Anti-Clip Clamp', () => {
  const src = fs.readFileSync(path.join(ROOT, 'remotion/world3d/StylizedCharacter3D.jsx'), 'utf8');
  assert.match(src, /Universal Torso Anti-Clip Clamp/);
  assert.match(src, /Math\.min\(-0\.08,\s*lArmRot\[1\]\)/);
  assert.match(src, /Math\.max\(0\.08,\s*rArmRot\[1\]\)/);
  assert.match(src, /la = \[-0\.58,\s*-0\.18,\s*-0\.62\]/);
  assert.match(src, /ra = \[-0\.58,\s*0\.18,\s*-0\.62\]/);
  assert.match(src, /la = \[-0\.86,\s*-0\.22,\s*-0\.84\]/);
  assert.match(src, /ra = \[-0\.86,\s*0\.22,\s*-0\.84\]/);
  assert.match(src, /return \[-2\.12,\s*side \* -0\.22,\s*-1\.48\]/);
});

test('DirectedFilm3D.jsx and StylizedCharacter3D.jsx bundle cleanly with esbuild', async () => {
  for (const rel of ['remotion/world3d/DirectedFilm3D.jsx', 'remotion/world3d/StylizedCharacter3D.jsx']) {
    const res = await esbuild.build({
      entryPoints: [path.join(ROOT, rel)],
      bundle: false,
      format: 'esm',
      loader: { '.jsx': 'jsx' },
      write: false
    });
    assert.ok(res.outputFiles && res.outputFiles.length > 0 && res.outputFiles[0].text.length > 1000);
  }
});

test('Temel ve Dursun 8-scene airplane blueprint: no PRESS_SWITCH steal, captain stripped, TEMEL left calm / DURSUN right panicked, seats synced, cutaways wired', () => {
  const rawBp = {
    topic: 'Temel ile Dursun uzun bir uçak yolculuğunda yan yana koltukta oturuyor',
    cast: {
      TEMEL: { role: 'Temel', outfit: 'hoodie', topColor: '#2563EB' },
      DURSUN: { role: 'Dursun', outfit: 'jacket', topColor: '#DC2626' },
      CAPTAIN: { role: 'Kaptan Pilot', outfit: 'jacket', topColor: '#0F172A' },
      PASSENGER_1: { role: 'Yolcu', outfit: 'vest', topColor: '#10B981' },
      PASSENGER_2: { role: 'Yolcu', outfit: 'vest', topColor: '#F59E0B' }
    },
    scenes: [
      { sceneIndex: 0, setting: 'airplane_cabin_3d', narration: 'Temel ile Dursun uçakta yan yana koltukta çay içip sohbet ediyor; kabin aydınlatma anahtarı duvarda.', actors: [{ castId: 'TEMEL', pose: 'sit' }, { castId: 'CAPTAIN', pose: 'sit' }, { castId: 'PASSENGER_1', pose: 'sit' }], props: [{ id: 'door_with_handle' }, { id: 'tea_cup', x: 0.1, z: 0.4 }, { id: 'newspaper', x: -0.2, z: 0.4 }] },
      { sceneIndex: 1, setting: 'airplane_cabin_3d', narration: 'Kaptan hoparlörden anons yapar: Birinci motor durdu, panik yok!', actors: [{ castId: 'DURSUN', pose: 'sit' }, { castId: 'TEMEL', pose: 'sit' }, { castId: 'CAPTAIN', pose: 'sit' }] },
      { sceneIndex: 2, setting: 'airplane_cabin_3d', narration: 'Dursun panikle bağırır, Temel ise sakince çayını yudumlar.', actors: [{ castId: 'DURSUN', pose: 'sit' }, { castId: 'TEMEL', pose: 'sit' }] },
      { sceneIndex: 3, setting: 'airplane_cabin_3d', narration: 'İkinci motor da durdu anonsu gelir, türbülans başlar!', actors: [{ castId: 'TEMEL', pose: 'sit' }, { castId: 'DURSUN', pose: 'sit' }] },
      { sceneIndex: 4, setting: 'airplane_cabin_3d', narration: 'Temel camdan dışarı bakıp Dursun\'un kulağına eğilir.', actors: [{ castId: 'TEMEL', pose: 'sit' }, { castId: 'DURSUN', pose: 'sit' }] },
      { sceneIndex: 5, setting: 'airplane_cabin_3d', narration: 'Üçüncü motor da durdu, uçak iyice sarsılıyor!', actors: [{ castId: 'TEMEL', pose: 'sit' }, { castId: 'DURSUN', pose: 'sit' }] },
      { sceneIndex: 6, setting: 'airplane_cabin_3d', narration: 'Temel der ki: Ya diğer motor da durursa sabaha kadar burada uyuyacağız!', actors: [{ castId: 'TEMEL', pose: 'sit' }, { castId: 'DURSUN', pose: 'sit' }, { castId: 'CAPTAIN', pose: 'sit' }] },
      { sceneIndex: 7, setting: 'airplane_cabin_3d', narration: 'Bütün kabin kahkahadan kırılır, Dursun elini yüzüne kapatır!', actors: [{ castId: 'TEMEL', pose: 'sit' }, { castId: 'DURSUN', pose: 'sit' }] }
    ]
  };

  const solved = directorCompiler.tidyAndSolveBlueprint(rawBp, {
    topic: rawBp.topic,
    theaterMode: true,
    visualStyle: 'roblox_toy',
    timedScenes: rawBp.scenes.map((s) => ({ text: s.narration }))
  });

  // Scene 0 must NOT be PRESS_SWITCH_OR_BELL and stray floor props must be gone
  assert.notEqual(solved.scenes[0].theaterPreset, 'PRESS_SWITCH_OR_BELL');
  assert.equal(solved.scenes[0].theaterPreset, 'SEATED_TEA_CHAT');
  assert.equal(solved.scenes[0].props.some((p) => /door_with_handle|tea_cup|newspaper/i.test(p.id)), false);

  // Every airplane scene must strip CAPTAIN, keep TEMEL left / DURSUN right, enforce minDist >= 0.52, and sync 1 seat per seated actor!
  for (let i = 0; i < solved.scenes.length; i++) {
    const sc = solved.scenes[i];
    assert.equal(sc.actors.some((a) => a.castId === 'CAPTAIN'), false, `Scene ${i} leaked CAPTAIN`);
    const tAct = sc.actors.find((a) => a.castId === 'TEMEL');
    const dAct = sc.actors.find((a) => a.castId === 'DURSUN');
    if (tAct && dAct) {
      assert.ok(tAct.x < dAct.x, `Scene ${i} swapped TEMEL (${tAct.x}) and DURSUN (${dAct.x})`);
    }
    for (let a = 0; a < sc.actors.length; a++) {
      for (let b = a + 1; b < sc.actors.length; b++) {
        const dist = Math.hypot(sc.actors[a].x - sc.actors[b].x, sc.actors[a].z - sc.actors[b].z);
        assert.ok(dist >= 0.50, `Scene ${i} actors overlapped: ${dist}`);
      }
    }
    const seats = sc.props.filter((p) => p.id === 'airplane_passenger_seat');
    assert.equal(seats.length, sc.actors.length, `Scene ${i} seat count mismatch`);
    for (const act of sc.actors) {
      const matchSeat = seats.find((sp) => Math.hypot(sp.x - act.x, sp.z - (act.z - 0.05)) < 0.05);
      assert.ok(matchSeat, `Scene ${i} missing synced seat under ${act.castId}`);
    }
  }

  // Distinct seated presets & animated insert cutaways
  assert.equal(solved.scenes[1].insertCutaways.some((c) => c.type === 'speaker_alarm'), true);
  assert.equal(solved.scenes[1].insertCutaways.some((c) => c.type === 'engine_stop' && c.stoppedCount === 1), true);
  assert.equal(solved.scenes[3].insertCutaways.some((c) => c.type === 'engine_stop' && c.stoppedCount === 2), true);
  assert.equal(solved.scenes[5].insertCutaways.some((c) => c.type === 'engine_stop' && c.stoppedCount === 3), true);
  assert.equal(solved.scenes[4].theaterPreset, 'SEATED_WINDOW_LOOK_AND_LEAN');
  assert.equal(solved.scenes[6].theaterPreset, 'SEATED_DEADPAN_PUNCHLINE');
  assert.equal(solved.scenes[7].theaterPreset, 'SEATED_FACEPALM_CABIN_LAUGH');
  assert.equal(solved.scenes[3].cabinEmergencyRed, true);
  assert.ok(solved.scenes[3].cameraShake > 0.5);
  assert.equal(solved.scenes[2].actors.find((a) => a.castId === 'DURSUN').sweatDrops, true);
});

test('world3d-hybrid-backdrop generates offline SVG dioramas and caches 1 backdrop per setting key', async () => {
  hybridBackdrop.resetBackdropCache();
  for (const s of ['airplane_cabin_3d', 'village_path_exterior_3d', 'lake_shore', 'football_stadium_3d', 'indoor_room', 'city_exterior']) {
    const uri = hybridBackdrop.buildRichScenicBackdropSvgDataUri({ settingId: s, weather: 'sunny', mood: 'bright_day' });
    assert.ok(uri.startsWith('data:image/svg+xml;base64,'));
    const decoded = Buffer.from(uri.split(',')[1], 'base64').toString('utf8');
    assert.ok(decoded.includes('viewBox="0 0 1080 1920"'));
  }

  let fetchCalls = 0;
  const fakeFetch = async (url) => {
    fetchCalls += 1;
    if (String(url).includes('pollinations.ai')) {
      const buf = Buffer.alloc(16000, fetchCalls % 250);
      buf[0] = 0xff;
      buf[1] = 0xd8;
      return {
        ok: true,
        headers: { get: () => 'image/jpeg' },
        arrayBuffer: async () => buf
      };
    }
    return { ok: false };
  };

  const bp = {
    topic: 'Test flight',
    scenes: [
      { sceneIndex: 0, setting: 'airplane_cabin_3d', weather: 'sunny', mood: 'bright_day' },
      { sceneIndex: 1, setting: 'airplane_cabin_3d', weather: 'sunny', mood: 'bright_day' },
      { sceneIndex: 2, setting: 'lake_shore', weather: 'sunny', mood: 'bright_day' }
    ]
  };
  await hybridBackdrop.attachHybridBackdropsToBlueprint(bp, {
    skipNetwork: false,
    fetchImpl: fakeFetch,
    cacheDir: path.join(require('node:os').tmpdir(), `hybrid-test-cache-${Date.now()}`)
  });
  assert.equal(bp.hybrid3d, true);
  assert.equal(bp.hybridBackdropCount, 3);
  assert.equal(bp.scenes[0].hybridBackdropUri, bp.scenes[1].hybridBackdropUri);
  assert.notEqual(bp.scenes[0].hybridBackdropUri, bp.scenes[2].hybridBackdropUri);
  assert.ok(fetchCalls >= 2);
});
