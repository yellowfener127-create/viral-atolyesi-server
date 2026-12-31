'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const esbuild = require('esbuild');

const ROOT = path.resolve(__dirname, '..');
const theaterPresets = require('../world3d-theater-presets');
const hybridBackdrop = require('../world3d-hybrid-backdrop');
const directorCompiler = require('../world3d-director-compiler');
const scoreEngine = require('../cinematic-score-engine');
const profileCover = require('../profile-cover');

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
  assert.equal(docRun.includes("path.join(dir, 'directed_3d', 'directed_3d', 'blueprint.json')"), true);

  const localDl = fs.readFileSync(path.join(ROOT, 'local-downloader.js'), 'utf8');
  assert.equal(localDl.includes('ai-roblox-cinema-planner'), false);

  const scoreSrc = fs.readFileSync(path.join(ROOT, 'cinematic-score-engine.js'), 'utf8');
  assert.equal(scoreSrc.includes('alarm_beep'), true);
  assert.equal(scoreSrc.includes('comedy_pop'), true);
  assert.equal(scoreSrc.includes('turbulence_rumble'), true);
  assert.equal(typeof scoreEngine.renderCinemaScoreWav, 'function');
});

test('StylizedCharacter3D.jsx fixes arm-into-chest clipping, forehead facepalm, blink desync & rich live expressions', () => {
  const src = fs.readFileSync(path.join(ROOT, 'remotion/world3d/StylizedCharacter3D.jsx'), 'utf8');
  assert.match(src, /Universal Torso Anti-Clip Clamp/);
  assert.match(src, /Math\.min\(-0\.08,\s*lArmRot\[1\]\)/);
  assert.match(src, /Math\.max\(0\.08,\s*rArmRot\[1\]\)/);
  assert.match(src, /la = \[-0\.58,\s*-0\.18,\s*-0\.62\]/);
  assert.match(src, /ra = \[-0\.58,\s*0\.18,\s*-0\.62\]/);
  assert.match(src, /return \[-2\.32,\s*side \* -0\.44,\s*-0\.45\]/);
  assert.match(src, /blinkSeed/);
  assert.match(src, /\(f \+ blinkSeed\) % 112/);
  assert.match(src, /effExpression === 'worried' && effPose === 'lean_forward_sit'/);
});

test('DirectedFilm3D.jsx and StylizedCharacter3D.jsx bundle cleanly with esbuild and include all 4 new cutaways & wall filter', async () => {
  const dfSrc = fs.readFileSync(path.join(ROOT, 'remotion/world3d/DirectedFilm3D.jsx'), 'utf8');
  for (const cw of ['clock_time_jump', 'phone_incoming_alert', 'money_treasure_reveal', 'shatter_spill_impact']) {
    assert.ok(dfSrc.includes(cw), `Missing cutaway renderer: ${cw}`);
  }
  assert.match(dfSrc, /hasHybridBackdrop && prop\.surface === 'wall'/);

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

test('Exact real 8-scene Temel ve Dursun V5 blueprint fixes all 9 root causes', () => {
  const rawBp = {
    topic: 'Temel ile Dursun uzun bir uçak yolculuğunda yan yana koltukta oturuyor',
    cast: {
      TEMEL: { role: 'passenger', outfit: 'jacket', topColor: '#2563EB', hairStyle: 'short', hairColor: '#2B1F1B', headwear: 'none', facialHair: 'none' },
      DURSUN: { role: 'passenger', outfit: 'jacket', topColor: '#DC2626', hairStyle: 'short', hairColor: '#2B1F1B', headwear: 'none', facialHair: 'none' },
      CAPTAIN: { role: 'pilot', outfit: 'jacket', topColor: '#111827' },
      PASSENGER_1: { role: 'passenger', outfit: 'jacket', topColor: '#10B981', hairStyle: 'short', hairColor: '#2B1F1B' },
      PASSENGER_2: { role: 'passenger', outfit: 'jacket', topColor: '#F59E0B', hairStyle: 'short', hairColor: '#2B1F1B' }
    },
    scenes: [
      {
        sceneIndex: 0, setting: 'airplane_cabin_3d', mood: 'calm', summaryTr: 'Temel pencereden dışarı bakar',
        narration: 'Temel ile Dursun uzun bir uçak yolculuğunda yan yana koltukta keyifle çay beklerler.',
        actors: [{ castId: 'TEMEL', pose: 'sit', leftArmPose: 'hand_over', rightArmPose: 'hand_over' }, { castId: 'DURSUN', pose: 'sit', rightArmPose: 'rest_on_hip' }],
        props: [{ id: 'tulip_tea_glass', surface: 'ground', x: 0, z: 0.71, trajectory: { type: 'drop_to_floor', startPct: 0.2, endPct: 0.6 } }]
      },
      {
        sceneIndex: 1, setting: 'airplane_cabin_3d', mood: 'calm', summaryTr: 'Temel pencereden dışarı bakar',
        narration: 'Aniden hoparlörden kaptan anons eder: Birinci motorumuz durdu, bir saat geç ineceğiz.',
        actors: [{ castId: 'TEMEL', pose: 'sit', rightArmPose: 'point_target' }, { castId: 'DURSUN', pose: 'sit', rightArmPose: 'rest_on_hip' }, { castId: 'CAPTAIN', pose: 'sit' }],
        props: []
      },
      {
        sceneIndex: 2, setting: 'airplane_cabin_3d', mood: 'calm', summaryTr: 'Yolcular pencereden bakar',
        narration: 'Yarım saat sonra ikinci anons gelir: İkinci motor da durdu, iki saat rötarımız var.',
        actors: [{ castId: 'TEMEL', pose: 'sit', rightArmPose: 'point_target' }, { castId: 'DURSUN', pose: 'sit', rightArmPose: 'rest_on_hip' }],
        props: []
      },
      {
        sceneIndex: 3, setting: 'airplane_cabin_3d', mood: 'bright_day', summaryTr: 'Pencereden bakıp konuşurlar',
        narration: 'Dursun panikle koltuğa yapışıp terlemeye başlar ama Temel gayet sakindir.',
        actors: [{ castId: 'TEMEL', pose: 'sit', leftHandItem: 'newspaper' }, { castId: 'DURSUN', pose: 'sit', leftArmPose: 'rest_on_hip', rightArmPose: 'rest_on_hip' }],
        props: []
      },
      {
        sceneIndex: 4, setting: 'airplane_cabin_3d', mood: 'tense', summaryTr: 'Kaptan anons yapar',
        narration: 'Üçüncü motor da durunca kaptan üç saat geç ineceğiz diye duyurur.',
        actors: [{ castId: 'TEMEL', pose: 'sit', leftHandItem: 'newspaper' }, { castId: 'DURSUN', pose: 'sit' }],
        props: []
      },
      {
        sceneIndex: 5, setting: 'airplane_cabin_3d', mood: 'bright_day',
        narration: "Temel kaşlarını çatıp pencereden dışarı bakar ve Dursun'a doğru eğilir.",
        actors: [{ castId: 'TEMEL', pose: 'sit', leftHandItem: 'newspaper' }, { castId: 'DURSUN', pose: 'sit', leftArmPose: 'rest_on_hip' }],
        props: []
      },
      {
        sceneIndex: 6, setting: 'airplane_cabin_3d', mood: 'bright_day', summaryTr: 'Kaptan anonsundan sonra',
        narration: 'İnşallah dördüncü motor da durmaz der, yoksa sabaha kadar burada havada asılı kalacağız.',
        actors: [{ castId: 'TEMEL', pose: 'sit', rightArmPose: 'point_target' }, { castId: 'DURSUN', pose: 'sit', rightArmPose: 'cover_mouth' }],
        props: [{ id: 'wall_speaker_intercom', surface: 'wall', x: -0.52, z: -2.75 }]
      },
      {
        sceneIndex: 7, setting: 'airplane_cabin_3d', mood: 'bright_day',
        narration: 'Dursun gözlerini kocaman açıp elini alnına vururken bütün kabin gülmekten kırılır.',
        actors: [{ castId: 'TEMEL', pose: 'laugh_sit', rightArmPose: 'point_target' }, { castId: 'DURSUN', pose: 'sit', rightArmPose: 'facepalm' }],
        props: []
      }
    ]
  };

  const solved = directorCompiler.tidyAndSolveBlueprint(rawBp, {
    topic: rawBp.topic,
    nicheId: 'epoch',
    hostAccount: 'EPOCH',
    theaterMode: true,
    visualStyle: 'roblox_toy',
    timedScenes: rawBp.scenes.map((s) => ({
      text: s.narration,
      words: s.narration.split(/\s+/).map((w, wi) => ({ word: w, start: wi * 0.35, end: (wi + 1) * 0.35 }))
    }))
  });

  // Music mood must be comedy_playful even when nicheId === 'epoch'!
  assert.equal(solved.musicMood, 'comedy_playful');

  // Anti-clone cast differentiator: Temel & Dursun get iconic looks, extras get unique silhouettes
  assert.equal(solved.cast.TEMEL.headwear, 'cap');
  assert.equal(solved.cast.TEMEL.facialHair, 'curled_mustache');
  assert.equal(solved.cast.TEMEL.outfit, 'hoodie');
  assert.equal(solved.cast.DURSUN.headwear, 'beanie');
  assert.equal(solved.cast.DURSUN.outfit, 'vest');
  assert.notEqual(
    `${solved.cast.PASSENGER_1.outfit}|${solved.cast.PASSENGER_1.hairStyle}`,
    `${solved.cast.PASSENGER_2.outfit}|${solved.cast.PASSENGER_2.hairStyle}`
  );

  // Scene 0: SEATED_TEA_CHAT, no falling tulip_tea_glass on floor, promoted to tea_glass in hand!
  assert.equal(solved.scenes[0].theaterPreset, 'SEATED_TEA_CHAT');
  assert.equal(solved.scenes[0].props.some((p) => /tulip_tea_glass/i.test(p.id)), false);
  assert.equal(solved.scenes[0].actors[0].rightHandItem, 'tea_glass');

  // Scene 1: SEATED_ANNOUNCE_LISTEN, ZERO passenger lip-sync, non-overlapping speaker_alarm + MOTOR #1 DURDU!
  assert.equal(solved.scenes[1].theaterPreset, 'SEATED_ANNOUNCE_LISTEN');
  assert.equal(solved.scenes[1].actors.every((a) => a.talking === false), true);
  assert.equal(solved.scenes[1].insertCutaways.length, 2);
  assert.equal(solved.scenes[1].insertCutaways[0].type, 'speaker_alarm');
  assert.equal(solved.scenes[1].insertCutaways[1].type, 'engine_stop');
  assert.equal(solved.scenes[1].insertCutaways[1].stoppedCount, 1);
  assert.ok(solved.scenes[1].insertCutaways[0].endPct < solved.scenes[1].insertCutaways[1].startPct);

  // Scene 2: MOTOR #2 DURDU
  assert.equal(solved.scenes[2].insertCutaways.some((c) => c.type === 'engine_stop' && c.stoppedCount === 2), true);

  // Scene 3: SEATED_PANIC_VS_CALM, stale newspaper & rest_on_hip wiped!
  assert.equal(solved.scenes[3].theaterPreset, 'SEATED_PANIC_VS_CALM');
  assert.equal(solved.scenes[3].actors.find((a) => a.castId === 'TEMEL').leftHandItem, 'none');
  assert.equal(solved.scenes[3].actors.find((a) => a.castId === 'DURSUN').sweatDrops, true);
  assert.notEqual(solved.scenes[3].actors.find((a) => a.castId === 'DURSUN').rightArmPose, 'rest_on_hip');

  // Scene 4: "Üçüncü motor da durunca" MUST trigger MOTOR #3 DURDU!
  assert.equal(solved.scenes[4].insertCutaways.some((c) => c.type === 'engine_stop' && c.stoppedCount === 3), true);

  // Scene 5: SEATED_WINDOW_LOOK_AND_LEAN, stale newspaper wiped!
  assert.equal(solved.scenes[5].theaterPreset, 'SEATED_WINDOW_LOOK_AND_LEAN');
  assert.equal(solved.scenes[5].actors.find((a) => a.castId === 'TEMEL').leftHandItem, 'none');

  // Scene 6: SEATED_DEADPAN_PUNCHLINE, NO false PA ANONS / engine_stop ("durmaz"), NO floating wall speaker, Temel talking!
  assert.equal(solved.scenes[6].theaterPreset, 'SEATED_DEADPAN_PUNCHLINE');
  assert.equal(solved.scenes[6].insertCutaways.length, 0);
  assert.equal(solved.scenes[6].props.some((p) => /wall_speaker/i.test(p.id)), false);
  assert.equal(solved.scenes[6].actors.find((a) => a.castId === 'TEMEL').talking, true);
  assert.ok(Array.isArray(solved.scenes[6].actors.find((a) => a.castId === 'TEMEL').dialogueWindow));
  assert.equal(solved.scenes[6].actors.find((a) => a.castId === 'DURSUN').talking, false);

  // Scene 7: SEATED_FACEPALM_CABIN_LAUGH, stale point_target wiped!
  assert.equal(solved.scenes[7].theaterPreset, 'SEATED_FACEPALM_CABIN_LAUGH');
  assert.equal(solved.scenes[7].actors.find((a) => a.castId === 'TEMEL').rightArmPose, '');
  assert.equal(solved.scenes[7].actors.find((a) => a.castId === 'DURSUN').rightArmPose, 'facepalm');

  // Anti-monotony: NO consecutive duplicate presets & max 2 uses of any preset across all 8 scenes!
  const counts = new Map();
  for (let i = 0; i < solved.scenes.length; i++) {
    const p = solved.scenes[i].theaterPreset;
    if (i > 0) assert.notEqual(p, solved.scenes[i - 1].theaterPreset, `Consecutive repeat preset ${p} at scene ${i}`);
    counts.set(p, (counts.get(p) || 0) + 1);
    assert.ok(counts.get(p) <= 2, `Preset ${p} exceeded max 2 uses`);
    assert.equal(solved.scenes[i].actors.some((a) => a.castId === 'CAPTAIN'), false);
    const seats = solved.scenes[i].props.filter((pr) => pr.id === 'airplane_passenger_seat');
    assert.equal(seats.length, solved.scenes[i].actors.length);
  }
});

test('Universal cutaways trigger cleanly for time jumps, phone alerts, treasure reveals, and dropped cups', () => {
  const cTime = theaterPresets.buildInsertCutawaysForScene({ setting: 'indoor_room' }, 'Ertesi sabah büyük sürprizle uyandı.', '', 1, 6);
  assert.equal(cTime[0].type, 'clock_time_jump');

  const cPhone = theaterPresets.buildInsertCutawaysForScene({ setting: 'indoor_room' }, 'Telefonuna bildirim geldi: hesabında 5 milyon dolar!', '', 1, 6);
  assert.equal(cPhone[0].type, 'phone_incoming_alert');

  const cMoney = theaterPresets.buildInsertCutawaysForScene({ setting: 'dining_room_3d' }, 'Babası masaya para dolu çanta koydu, büyük servet!', '', 2, 6);
  assert.equal(cMoney[0].type, 'money_treasure_reveal');

  const cDrop = theaterPresets.buildInsertCutawaysForScene({ setting: 'dining_room_3d' }, 'Annem fincanını düşürdü ve bardak kırıldı!', '', 1, 6);
  assert.equal(cDrop[0].type, 'shatter_spill_impact');
});

test('world3d-hybrid-backdrop shares 1 room backdrop across moods and never calls Pollinations SANA', async () => {
  hybridBackdrop.resetBackdropCache();
  const calledUrls = [];
  const fakeFetch = async (url) => {
    calledUrls.push(String(url));
    return { ok: true, json: async () => ({ event_id: 'evt1' }), text: async () => 'event: error\ndata: quota exceeded' };
  };

  const bp = {
    topic: 'Test flight',
    scenes: [
      { sceneIndex: 0, setting: 'airplane_cabin_3d', weather: 'sunny', mood: 'calm' },
      { sceneIndex: 1, setting: 'airplane_cabin_3d', weather: 'sunny', mood: 'bright_day' },
      { sceneIndex: 2, setting: 'airplane_cabin_3d', weather: 'storm', mood: 'tense' },
      { sceneIndex: 3, setting: 'lake_shore', weather: 'sunny', mood: 'bright_day' }
    ]
  };
  await hybridBackdrop.attachHybridBackdropsToBlueprint(bp, {
    skipNetwork: false,
    fetchImpl: fakeFetch,
    cacheDir: path.join(os.tmpdir(), `hybrid-v5-cache-${Date.now()}`)
  });

  // Zero Pollinations calls!
  assert.equal(calledUrls.some((u) => u.includes('pollinations.ai')), false);
  // All 3 airplane cabin scenes share EXACTLY 1 identical room backdrop!
  assert.equal(bp.scenes[0].hybridBackdropUri, bp.scenes[1].hybridBackdropUri);
  assert.equal(bp.scenes[1].hybridBackdropUri, bp.scenes[2].hybridBackdropUri);
  assert.notEqual(bp.scenes[0].hybridBackdropUri, bp.scenes[3].hybridBackdropUri);
  assert.equal(bp.scenes[0].hybridBackdropProvider, 'scenic_svg_diorama');
});

test('profileCover reads blueprint.json schema, filters CAPTAIN, and picks conflict headline instead of scene 0 setup', () => {
  const plan = {
    cast: {
      CAPTAIN: { role: 'pilot', topColor: '#111827' },
      TEMEL: { role: 'passenger', outfit: 'hoodie', headwear: 'cap', topColor: '#2563EB' },
      DURSUN: { role: 'passenger', outfit: 'vest', headwear: 'beanie', topColor: '#DC2626' }
    },
    scenes: [
      { setting: 'airplane_cabin_3d', mood: 'calm', actors: [{ castId: 'TEMEL' }, { castId: 'DURSUN' }] },
      { setting: 'airplane_cabin_3d', mood: 'tense', actors: [{ castId: 'TEMEL' }, { castId: 'DURSUN' }] }
    ]
  };
  const concept = profileCover.buildLocalCoverConcept({
    topic: 'Temel ile Dursun uzun bir uçak yolculuğunda yan yana koltukta oturuyor',
    scenes: [
      { narration: 'Temel ile Dursun uzun bir uçak yolculuğunda yan yana koltukta keyifle çay beklerler.' },
      { narration: 'Aniden kaptan anons eder: Üçüncü motor durdu!' }
    ],
    lang: 'tr',
    world3dPlan: plan,
    ignoreHistory: true,
    recordHistory: false
  });
  assert.equal(concept.headline, '3 MOTOR DURDU?!');
  assert.equal(concept.world_id, 'airplane_cabin_3d');
  assert.equal(concept.hero_character.topColor, '#2563EB');
  assert.equal(concept.secondary_character.topColor, '#DC2626');
});

test('Hoca Kazan Dogurdu 8-scene audit: max 2 leads, dynamic 3D locations, no false macro/cutaway, cauldron continuity', () => {
  const narrations = [
    'Nasreddin Hoca cimri komşusundan büyük bir kazan ödünç alır ve ertesi gün içine küçük bir tencere koyarak geri götürür.',
    'Komşu şaşkınlıkla bu küçük tencere de neyin nesi diye sorar.',
    'Hoca ciddi bir yüzle, müjde komşu, senin kazan dün gece doğurdu der.',
    'Açgözlü komşu hemen gülüp teşekkür eder ve iki tencereyi de koşa koşa içeri taşır.',
    'Bir hafta sonra Hoca kazanı tekrar ödünç alır ama günler geçer hiç geri getirmez.',
    'Meraklanan komşu kapıya dayanıp benim büyük kazan nerede diye bağırır.',
    'Hoca başını sallayıp üzgün bir sesle, başın sağ olsun komşu, senin kazan öldü der.',
    'Komşu kazan hiç ölür mü diye haykırınca Hoca gülümseyip, doğurduğuna inandın da öldüğüne mi inanmıyorsun der.'
  ];
  const raw = {
    topic: 'Nasreddin Hoca cimri komşusundan büyük bir kazan ödünç alır',
    isHistorical: true,
    cast: {
      HERO: { role: 'village_sage', outfit: 'scholar_robe', headwear: 'turban', topColor: '#2563EB' },
      GREEDY_NEIGHBOR: { role: 'village_trader', outfit: 'vest', topColor: '#B91C1C' },
      VILLAGER_1: { role: 'bystander', outfit: 'apron', topColor: '#4B5563' },
      VILLAGER_2: { role: 'bystander', outfit: 'vest', topColor: '#059669' }
    },
    scenes: [
      { sceneIndex: 0, setting: 'village_path_exterior_3d', theaterPreset: 'GIVE_OBJECT', actors: [{ castId: 'VILLAGER_1' }, { castId: 'HERO' }, { castId: 'GREEDY_NEIGHBOR' }, { castId: 'VILLAGER_2' }], props: [{ id: 'courtyard_door_with_handle', surface: 'wall' }, { id: 'wall_light_switch', surface: 'wall' }] },
      { sceneIndex: 1, setting: 'village_path_exterior_3d', theaterPreset: 'GIVE_OBJECT', actors: [{ castId: 'VILLAGER_1' }, { castId: 'HERO' }, { castId: 'GREEDY_NEIGHBOR' }, { castId: 'VILLAGER_2' }], props: [] },
      { sceneIndex: 2, setting: 'village_path_exterior_3d', theaterPreset: 'GIVE_OBJECT', actors: [{ castId: 'HERO' }, { castId: 'GREEDY_NEIGHBOR' }], props: [] },
      { sceneIndex: 3, setting: 'village_path_exterior_3d', theaterPreset: 'PRESS_SWITCH_OR_BELL', actors: [{ castId: 'VILLAGER_2' }, { castId: 'GREEDY_NEIGHBOR' }, { castId: 'HERO' }, { castId: 'VILLAGER_1' }], props: [], subShots: [{ shot: 'three_quarter_action' }, { shot: 'macro_hand_action' }, { shot: 'reaction_closeup' }] },
      { sceneIndex: 4, setting: 'village_path_exterior_3d', theaterPreset: 'GIVE_OBJECT', actors: [{ castId: 'HERO' }, { castId: 'GREEDY_NEIGHBOR' }], props: [] },
      { sceneIndex: 5, setting: 'village_path_exterior_3d', theaterPreset: 'CONFRONT_AT_DOOR', actors: [{ castId: 'GREEDY_NEIGHBOR' }, { castId: 'HERO' }], props: [] },
      { sceneIndex: 6, setting: 'village_path_exterior_3d', theaterPreset: 'SAD_BAD_NEWS', actors: [{ castId: 'VILLAGER_1' }, { castId: 'GREEDY_NEIGHBOR' }, { castId: 'HERO' }, { castId: 'VILLAGER_2' }], props: [] },
      { sceneIndex: 7, setting: 'village_path_exterior_3d', theaterPreset: 'SAD_BAD_NEWS', actors: [{ castId: 'VILLAGER_1' }, { castId: 'GREEDY_NEIGHBOR' }, { castId: 'HERO' }, { castId: 'VILLAGER_2' }], props: [] }
    ]
  };
  const solved = directorCompiler.tidyAndSolveBlueprint(raw, {
    timedScenes: narrations.map((text) => ({ text })),
    topic: raw.topic,
    nicheId: 'jokes',
    hostAccount: 'FIKRA',
    theaterMode: true,
    visualStyle: 'roblox_toy'
  });

  // Every duo scene has strictly 2 leads (HERO + GREEDY_NEIGHBOR, zero VILLAGER_1/2!)
  for (let i = 0; i < 8; i++) {
    const ids = solved.scenes[i].actors.map((a) => a.castId).sort();
    assert.deepEqual(ids, ['GREEDY_NEIGHBOR', 'HERO'], `Scene ${i} actors mismatch: ${ids.join(',')}`);
  }
  // Scene 3 transitions indoors, drops macro wall cut, keeps clean indoor setDressing
  assert.equal(solved.scenes[3].setting, 'cottage_fireplace_3d');
  assert.equal(solved.scenes[3].theaterPreset, 'RECEIVE_AND_CARRY');
  assert.equal((solved.scenes[3].subShots || []).length, 0);
  assert.equal((solved.scenes[3].setDressing || []).length, 0);

  // Adjacent village_path_exterior_3d scenes rotate distinct envVariants
  const variantsUsed = new Set();
  for (let i = 0; i < 8; i++) {
    const sc = solved.scenes[i];
    if (sc.setting === 'village_path_exterior_3d') {
      variantsUsed.add(sc.envVariant);
      if (i > 0 && solved.scenes[i - 1].setting === 'village_path_exterior_3d') {
        assert.notEqual(sc.envVariant, solved.scenes[i - 1].envVariant, `Consecutive duplicate envVariant at scene ${i}`);
      }
    }
  }
  assert.ok(variantsUsed.size >= 3, `Expected all 3 village zones used, got ${[...variantsUsed].join(',')}`);

  // Scene 5: courtyard gate (envVariant 1) with GREEDY_NEIGHBOR on LEFT and HERO on RIGHT
  assert.equal(solved.scenes[5].envVariant, 1);
  assert.equal(solved.scenes[5].actors.find((a) => a.castId === 'GREEDY_NEIGHBOR').x < 0, true);
  assert.equal(solved.scenes[5].actors.find((a) => a.castId === 'HERO').x > 0, true);

  // Scene 2: "dün gece doğurdu" stays daytime & gets the SINGLE iconic KAZAN DOĞURDU! cutaway
  assert.notEqual(solved.scenes[2].weather, 'night_lantern');
  assert.equal((solved.scenes[2].insertCutaways || []).some((c) => c.type === 'cauldron_baby_pot'), true);
  assert.equal((solved.scenes[0].insertCutaways || []).some((c) => c.type === 'cauldron_baby_pot'), false);
  assert.equal((solved.scenes[1].insertCutaways || []).some((c) => c.type === 'cauldron_baby_pot'), false);

  // Scene 7: WITTY_PUNCHLINE, HERO on RIGHT, ZERO false cauldron_baby_pot cutaway!
  assert.equal(solved.scenes[7].theaterPreset, 'WITTY_PUNCHLINE');
  assert.equal(solved.scenes[7].actors.find((a) => a.castId === 'HERO').x > 0, true);
  assert.equal((solved.scenes[7].insertCutaways || []).some((c) => c.type === 'cauldron_baby_pot'), false);

  // Cauldron prop continuity across object-interaction scenes 0..4
  for (const si of [0, 1, 2, 3, 4]) {
    assert.equal(solved.scenes[si].props.some((p) => p.id === 'copper_cauldron'), true, `Scene ${si} missing copper_cauldron`);
  }
});

test('world3d-sprite-forge rejects opaque grey background PNG and falls back to transparent SVG', async () => {
  const cp = require('child_process');
  const fs = require('fs');
  const spriteForge = require('../world3d-sprite-forge.js');
  const ff = require('ffmpeg-static');
  spriteForge.resetSpriteCache();
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'va_grey_sp_'));
  try {
    const greyPng = path.join(tmpDir, 'grey_bg.png');
    cp.execFileSync(ff, [
      '-y', '-f', 'lavfi', '-i', 'color=c=0x7A7874:s=256x256:d=1',
      '-vf', 'drawbox=x=64:y=64:w=128:h=128:color=0xB45309:t=fill,noise=alls=4:allf=u',
      '-frames:v', '1', greyPng
    ], { stdio: 'ignore' });
    const greyBytes = fs.readFileSync(greyPng);
    assert.equal(spriteForge.keyOutMagentaWithFfmpeg(greyBytes, { ffmpegBin: ff }), null);
    const dataUri = await spriteForge.generate25DSpriteDataUri(
      { id: 'big_copper_cauldron', labelTr: 'Bakır Kazan' },
      { jobDir: tmpDir, ffmpegBin: ff, noCache: true, fetchImpl: async () => new Response(greyBytes, { status: 200 }) }
    );
    assert.ok(dataUri.startsWith('data:image/svg+xml;base64,'), 'opaque grey PNG must fall back to transparent SVG');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
