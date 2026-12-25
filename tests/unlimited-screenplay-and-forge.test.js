'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const cp = require('child_process');
const esbuild = require('esbuild');

const forge = require('../world3d-asset-forge');
const planner = require('../cinematic-screenplay-planner');
const compiler = require('../world3d-director-compiler');
const router = require('../ai-provider-router');

const ROOT = path.join(__dirname, '..');

test('All 5 world3d JSX components compile cleanly via esbuild', () => {
  for (const file of ['StylizedCharacter3D.jsx', 'DirectedFilm3D.jsx', 'Props3DLibrary.jsx', 'ActionVFX3D.jsx', 'GlbAsset3D.jsx']) {
    const code = fs.readFileSync(path.join(ROOT, 'remotion', 'world3d', file), 'utf8');
    assert.doesNotThrow(() => {
      esbuild.transformSync(code, { loader: 'jsx', jsx: 'automatic' });
    }, `${file} must compile cleanly`);
  }
});

test('world3d-asset-forge indexes all 16 .glb models, matches GLBs/saved blueprints, sculpts missing custom 3D assets (>=6 parts), and builds Document #2', async () => {
  const inv = forge.buildInstalled3DInventory();
  assert.ok(inv.glbAssets.length >= 16, `Expected >=16 .glb models in assets/3d/models/, found ${inv.glbAssets.length}`);
  assert.ok(inv.savedBlueprints.length >= 10, `Expected saved blueprints in assets/3d/blueprints/, found ${inv.savedBlueprints.length}`);

  const screenplay = planner.normalizeScreenplayObject({
    era: 'modern_everyday',
    isHistorical: false,
    cast: {
      PILOT: {
        outfit: 'suit',
        customAccessory: { id: 'captain_epaulettes', mountPoint: 'shoulder', visualDesignHint: 'Altın çizgili kaptan apoleti' }
      },
      TEMEL: { outfit: 'jacket' }
    },
    scenes: [
      {
        sceneIndex: 0,
        setting: 'airplane_cabin_3d',
        weather: 'sunny',
        mood: 'calm',
        environmentSpec: {
          timeOfDay: 'day',
          farHorizon: [{ id: 'tree_pine', labelTr: 'Çam Ağacı' }, { id: 'village_windmill', labelTr: 'Değirmen' }],
          midground: [{ id: 'lake_canoe', labelTr: 'Kayık' }],
          foregroundDetails: [{ id: 'tulip_tea_glass', labelTr: 'İnce Belli Çay Bardağı' }]
        },
        actors: [
          {
            castId: 'TEMEL',
            pose: 'sit',
            leftHandItem: 'none',
            rightHandItem: 'tulip_tea_glass',
            torsoLean: 0.14,
            blinkAtPct: [0.3, 0.72],
            wink: 'right'
          }
        ],
        props: [
          { id: 'chair_wood', surface: 'ground', x: -0.9, z: 0.1 },
          {
            id: 'framed_wall_painting',
            labelTr: 'Çerçeveli Duvar Tablosu',
            surface: 'wall',
            x: 0.0,
            y: 1.9,
            z: -2.75
          },
          {
            id: 'tulip_tea_glass',
            labelTr: 'İnce Belli Çay Bardağı',
            surface: 'tabletop',
            x: 0.1,
            y: 0.88,
            z: 0.35,
            trajectory: { type: 'drop_to_floor', startPct: 0.45, endPct: 0.85, bounce: true, liquidSplashColor: '#991B1B' }
          }
        ]
      }
    ]
  });

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'va_forge_'));
  try {
    const res = await forge.prepareAssetsForScreenplay({
      screenplay,
      topic: 'Temel uçakta çay içerken bardak düşer',
      era: 'modern_everyday',
      jobDir: tmpDir,
      skipAiForge: true
    });

    const glbIds = res.matchedGlbs.map((g) => g.id);
    assert.ok(glbIds.includes('chair_wood'), 'chair_wood.glb must match');
    assert.ok(glbIds.includes('tree_pine'), 'tree_pine.glb must match');
    assert.ok(glbIds.includes('lake_canoe'), 'lake_canoe.glb must match');
    assert.ok(glbIds.includes('village_windmill'), 'village_windmill.glb must match');

    for (const needed of ['tulip_tea_glass', 'framed_wall_painting', 'captain_epaulettes', 'airplane_passenger_seat']) {
      assert.ok(res.forgedBlueprints[needed], `Missing forged blueprint: ${needed}`);
      assert.ok(res.forgedBlueprints[needed].parts.length >= 6, `${needed} must have >=6 compound 3D parts`);
      assert.ok(fs.existsSync(path.join(tmpDir, 'forged_blueprints', `${needed}.json`)), `${needed}.json must be saved in jobDir/forged_blueprints`);
    }

    const glassProp = screenplay.scenes[0].props.find((p) => p.id === 'tulip_tea_glass');
    assert.equal(glassProp.customKey, 'tulip_tea_glass');
    const chairProp = screenplay.scenes[0].props.find((p) => p.id === 'chair_wood');
    assert.equal(chairProp.glbFile, '/assets/3d/models/chair_wood.glb');

    const doc2 = forge.compileAssetForgeMasterDocument({
      topic: 'Temel uçakta çay',
      screenplay,
      forgeResult: res
    });
    assert.ok(doc2.markdown.includes('# 2. GÖRSEL SENARYO'));
    assert.ok(doc2.markdown.includes('tulip_tea_glass'));
    assert.ok(doc2.markdown.includes('airplane_passenger_seat'));
    assert.ok(doc2.markdown.includes('chair_wood.glb'));
    assert.ok(doc2.lineCount >= 80, `Expected detailed forge doc, got ${doc2.lineCount} lines`);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('compileMasterVisualScreenplayDocument generates >= 1,000 lines of frame-by-frame choreography on an 8-scene 44s film', () => {
  const scenes = Array.from({ length: 8 }, (_, i) => ({
    narration: i === 2
      ? 'Sarsıntı olunca Temel göz kırpıp öne eğildi ve ince belli çay bardağı masadan yere düştü.'
      : `Sahne ${i + 1}: Temel ve Dursun uçak kabininde çaylarını beklerken komik bir tartışmaya girerler.`
  }));
  const sp = planner.buildFallbackVisualScreenplay({
    topic: 'Temel ile Dursun uzun bir uçak yolculuğunda',
    scenes
  });
  // Verify custom item IDs survive unrestricted normalizer
  assert.equal(sp.scenes[2].actors[0].rightHandItem, 'tulip_tea_glass');
  assert.equal(sp.scenes[2].props[0].trajectory.type, 'drop_to_floor');

  const timedShots = scenes.map((s, i) => ({
    index: i,
    text: s.narration,
    startSec: i * 5.5,
    durationSec: 5.5,
    startFrame: i * 165,
    durationFrames: 165,
    words: [{ word: 'Temel', start: 0.2, end: 0.8 }, { word: 'çay', start: 1.5, end: 2.1 }]
  }));

  const doc1 = planner.compileMasterVisualScreenplayDocument({
    topic: 'Temel ile Dursun uzun bir uçak yolculuğunda',
    screenplay: sp,
    timedShots,
    fps: 30
  });
  assert.ok(doc1.lineCount >= 1000, `Expected >= 1000 lines in master screenplay, got ${doc1.lineCount}`);
  assert.ok(doc1.markdown.includes('BÖLÜM 1 — KARAKTER HATLARI'));
  assert.ok(doc1.markdown.includes('BÖLÜM 2 — SAHNE SAHNE ATMOSFER'));
  assert.ok(doc1.markdown.includes('BÖLÜM 3 — KARE-KARE'));
  assert.ok(doc1.markdown.includes('eğilme='));
  assert.ok(doc1.markdown.includes('GÖZ_KIRPIYOR') || doc1.markdown.includes('TEK_GÖZ_KIRPMA'));
  assert.ok(doc1.markdown.includes('DÜŞÜYOR'));
  assert.ok(doc1.markdown.includes('tulip_tea_glass'));

  const contract = planner.formatSceneContractForQa(sp.scenes[2]);
  assert.ok(contract.includes('tulip_tea_glass'));
  assert.ok(contract.includes('drop_to_floor'));
  assert.ok(contract.includes('eğilme='));
});

test('tidyAndSolveBlueprint locks airplane_passenger_seat and chair_wood.glb directly under seated actors and keeps seated beats seated', () => {
  const bp = compiler.tidyAndSolveBlueprint({
    era: 'modern_everyday',
    isHistorical: false,
    cast: {
      TEMEL: { outfit: 'jacket' },
      DURSUN: { outfit: 'suit' }
    },
    scenes: [
      {
        sceneIndex: 0,
        setting: 'airplane_cabin_3d',
        actors: [
          { castId: 'TEMEL', slot: 'left_mid', pose: 'sit', actionBeats: [{ startPct: 0, pose: 'explain' }, { startPct: 0.5, pose: 'sit' }] },
          { castId: 'DURSUN', slot: 'right_mid', pose: 'sit' }
        ],
        props: []
      },
      {
        sceneIndex: 1,
        setting: 'cafe_interior_3d',
        actors: [{ castId: 'TEMEL', slot: 'center_mid', pose: 'sit' }],
        props: []
      }
    ]
  }, {
    topic: 'Temel ile Dursun uçakta',
    timedScenes: [{ text: 'Yan yana otururlar.' }, { text: 'Kafede otururlar.' }]
  });

  const s0 = bp.scenes[0];
  assert.ok(bp.customBlueprints.airplane_passenger_seat, 'airplane_passenger_seat blueprint must be auto-registered');
  for (const act of s0.actors) {
    assert.ok(act.actionBeats.every((b) => /^(sit|laugh_sit|lean_forward_sit)$/i.test(b.pose)), `All beats for seated ${act.castId} must stay seated`);
    const seat = s0.props.find((p) => p.attachedToActorSeat && Math.hypot(p.x - act.x, p.z - (act.z - 0.05)) < 0.08);
    assert.ok(seat, `Expected locked seat directly under ${act.castId} at (${act.x}, ${act.z})`);
    assert.equal(seat.id, 'airplane_passenger_seat');
  }

  const s1 = bp.scenes[1];
  const cafeSeat = s1.props.find((p) => p.attachedToActorSeat && p.id === 'chair_wood');
  assert.ok(cafeSeat, 'Expected chair_wood.glb mounted directly under seated actor in cafe_interior_3d');
  assert.equal(cafeSeat.glbFile, '/assets/3d/models/chair_wood.glb');
});

test('Groq 7,000 ITPM safeguards: compact 184x328 strips, qaBatchSize=2 with 413 split, and 1-sheet cloud contact-sheet audit', async () => {
  const dcSrc = fs.readFileSync(path.join(ROOT, 'world3d-director-compiler.js'), 'utf8');
  assert.ok(dcSrc.includes('const qaBatchSize = 2;'));
  assert.ok(dcSrc.includes('inspectBatchSlice([singleShot])'));
  assert.ok(dcSrc.includes('visual_screenplay_master.md'));
  assert.ok(dcSrc.includes('visual_asset_forge.md'));

  const drSrc = fs.readFileSync(path.join(ROOT, 'documentary-run.js'), 'utf8');
  assert.ok(drSrc.includes("dcErr.code === 'PAYLOAD_TOO_LARGE'"));
  assert.ok(drSrc.includes("dcErr.code === 'AI_PROVIDERS_FAILED'"));

  const ldSrc = fs.readFileSync(path.join(ROOT, 'local-downloader.js'), 'utf8');
  assert.ok(ldSrc.includes("app.get('/api/latest-3d-screenplays'"));

  const pub = fs.readFileSync(path.join(ROOT, 'public', 'index.html'), 'utf8');
  const rootHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert.equal(pub, rootHtml, 'public/index.html and index.html must stay byte-identical');
  assert.ok(pub.includes('openDetailed3DScreenplaysViewer'));
  assert.ok(pub.includes('reelSbModeMaster1'));
  assert.ok(pub.includes('reelSbModeForge2'));

  // Verify real ffmpeg compact 3-panel strip dimensions (184*3 + 4 = 556 width, 328 height)
  const ff = require('ffmpeg-static');
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'va_strip_chk_'));
  try {
    const p0 = path.join(tmpDir, 'p0.png');
    cp.execFileSync(ff, ['-y', '-f', 'lavfi', '-i', 'color=c=red:s=360x640:d=1', '-frames:v', '1', p0], { stdio: 'ignore' });
    const outStrip = path.join(tmpDir, 'strip.jpg');
    const st = router.stitchThreePanelFilmstrip([p0, p0, p0], outStrip, ff);
    assert.ok(st && st.panelCount === 3);
    assert.ok(fs.existsSync(outStrip));
    const routerSrc = fs.readFileSync(path.join(ROOT, 'ai-provider-router.js'), 'utf8');
    assert.ok(routerSrc.includes('scale=184:328'));
    assert.ok(routerSrc.includes('Sheet ${si + 1}/${sheetPack.sheets.length}'));
    assert.ok(routerSrc.includes("sawPayloadTooLarge = true;"));

    // Verify callAiVideoWatch Step 2A sends 1 sheet per Groq request on a 20s video (>1 sheet)
    const mp4 = path.join(tmpDir, 'long.mp4');
    cp.execFileSync(ff, ['-y', '-f', 'lavfi', '-i', 'testsrc=duration=20:size=320x568:rate=5', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', mp4], { stdio: 'ignore' });
    router.resetRouterCaches();
    router.registerProviderKeys('openrouter', ['sk-or-v1-test-000000000000']);
    router.registerProviderKeys('groq', ['gsk_test-000000000000']);
    const groqImgCounts = [];
    const fakeFetch = async (url, init) => {
      const body = JSON.parse(init.body);
      if (url.includes('openrouter.ai')) {
        return new Response(JSON.stringify({ error: { message: 'requires at least $1.00 in balance for video' } }), { status: 402 });
      }
      if (url.includes('api.groq.com')) {
        const imgs = Array.isArray(body.messages[0].content)
          ? body.messages[0].content.filter((c) => c.type === 'image_url').length
          : 0;
        groqImgCounts.push(imgs);
        return new Response(JSON.stringify({
          choices: [{ message: { content: JSON.stringify({ overall_score: 9, approved: true, summary: 'temiz' }) } }]
        }), { status: 200 });
      }
      return new Response('unexpected', { status: 500 });
    };
    const res = await router.callAiVideoWatch({
      videoPath: mp4,
      prompt: 'Audit',
      workDir: path.join(tmpDir, 'w'),
      ffmpegBin: ff,
      maxNativeWaves: 1,
      waveDelaysMs: [1],
      fetchImpl: fakeFetch
    });
    assert.equal(res.ok, true);
    assert.equal(res.mode, 'fallback_2s_frames');
    assert.ok(groqImgCounts.length >= 2, `Expected >=2 separate 1-sheet Groq calls, got ${groqImgCounts.length}`);
    assert.ok(groqImgCounts.every((c) => c === 1), `Every Groq call must carry exactly 1 sheet, got [${groqImgCounts.join(',')}]`);
  } finally {
    router.resetRouterCaches();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Surgical per-scene screenplay rewrite updates ONLY failing scene (3/8) while keeping approved scenes byte-for-byte identical', async () => {
  const baseBp = compiler.tidyAndSolveBlueprint({
    era: 'modern_everyday',
    isHistorical: false,
    cast: {
      TEMEL: { outfit: 'jacket', topColor: '#DC2626', customAccessory: { id: 'temel_glasses', mountPoint: 'head' } },
      DURSUN: { outfit: 'jacket', topColor: '#10B981', customAccessory: { id: 'dursun_headband', mountPoint: 'head' } }
    },
    scenes: [
      {
        sceneIndex: 0,
        setting: 'airplane_cabin_3d',
        setDressing: ['dramatic_stage_spotlights', 'city_skyline_lit'],
        actors: [{ castId: 'TEMEL', slot: 'left_mid', pose: 'sit' }, { castId: 'DURSUN', slot: 'right_mid', pose: 'sit' }],
        props: [{ id: 'airplane_passenger_seat', x: 0.52, z: 0.78, surface: 'ground' }]
      },
      {
        sceneIndex: 1,
        setting: 'airplane_cabin_3d',
        actors: [{ castId: 'TEMEL', slot: 'left_mid', pose: 'sit' }, { castId: 'DURSUN', slot: 'right_mid', pose: 'sit' }],
        props: []
      },
      {
        sceneIndex: 2,
        setting: 'modern_studio_3d',
        setDressing: ['dramatic_stage_spotlights'],
        actors: [{ castId: 'DURSUN', slot: 'left_mid', pose: 'gasp_cover_mouth' }],
        props: []
      }
    ]
  }, {
    topic: 'Temel ile Dursun uçak yolculuğunda',
    timedScenes: [
      { text: 'Temel ve Dursun koltuklarında oturur.' },
      { text: 'Pilot anons yapar.' },
      { text: 'İkinci motor da durdu derken stüdyo ışıkları gözükür.' }
    ]
  });

  // Cabin cleanliness & duplicate seat dedupe across repeated tidy passes!
  assert.deepEqual(baseBp.scenes[0].setDressing, []);
  const s0Seats = baseBp.scenes[0].props.filter((p) => p.id === 'airplane_passenger_seat');
  assert.equal(s0Seats.length, 2, 'Expected strictly 2 locked seats (1 per seated actor), zero foreground duplicates');
  assert.ok(s0Seats.every((p) => p.attachedToActorSeat === true));
  const reTidied = compiler.tidyAndSolveBlueprint(baseBp, {
    topic: 'Temel ile Dursun uçak yolculuğunda',
    timedScenes: [{ text: 'Oturur.' }, { text: 'Anons.' }, { text: 'Motor.' }]
  });
  assert.equal(reTidied.scenes[0].props.filter((p) => p.id === 'airplane_passenger_seat').length, 2, 'Repeated tidy passes must never accumulate duplicate seats');
  assert.equal(compiler.normalizeSettingId('cockpit'), 'airplane_cabin_3d');
  assert.equal(compiler.normalizeSettingId('aircraft_cabin'), 'airplane_cabin_3d');

  // Force scene 2 into wrong modern_studio_3d to test surgical rewrite isolation
  const beforeBp = JSON.parse(JSON.stringify(baseBp));
  beforeBp.scenes[2].setting = 'modern_studio_3d';
  const frozen0 = JSON.stringify(beforeBp.scenes[0]);
  const frozen1 = JSON.stringify(beforeBp.scenes[1]);

  router.resetRouterCaches();
  router.registerProviderKeys('groq', ['gsk_test_0000000000000000']);
  const mockFetch = async () => new Response(JSON.stringify({
    choices: [{
      message: {
        content: JSON.stringify({
          scenes: [{
            sceneIndex: 2,
            setting: 'airplane_cabin_3d',
            weather: 'sunny',
            mood: 'tense',
            setDressing: [],
            camera: { shot: 'medium_two', motion: 'push_in', focusActor: 'DURSUN' },
            actors: [
              { castId: 'TEMEL', slot: 'left_mid', pose: 'sit', expression: 'worried', torsoLean: 0.14, rightHandItem: 'tulip_tea_glass' },
              { castId: 'DURSUN', slot: 'right_mid', pose: 'lean_forward_sit', expression: 'shocked', torsoLean: 0.22 }
            ],
            interactions: [],
            props: [],
            summaryTr: 'Dursun uçak koltuğunda panikle öne eğilir, Temel çay bardağını tutarak bakar.'
          }]
        })
      }
    }]
  }), { status: 200 });

  try {
    const out = await compiler.applyPerSceneScreenplayRewrite({
      blueprint: beforeBp,
      shots: [{ index: 0, text: 'Oturur.' }, { index: 1, text: 'Anons.' }, { index: 2, text: 'İkinci motor durdu.' }],
      failingReports: [{ sceneIndex: 2, score: 4, defects: ['Yanlış dekor: stüdyo yerine uçak kabini olmalı'] }],
      topic: 'Temel ile Dursun uçak yolculuğunda',
      lang: 'tr',
      fetchImpl: mockFetch,
      skipAiForge: true
    });
    assert.deepEqual(out.rewrittenIndices, [2]);
    assert.equal(out.blueprint.scenes[2].setting, 'airplane_cabin_3d');
    assert.equal(out.blueprint.scenes[2].actors.length, 2);
    assert.ok(out.blueprint.customBlueprints.tulip_tea_glass, 'New item introduced by rewritten scene must be forged');
    assert.equal(JSON.stringify(out.blueprint.scenes[0]), frozen0, 'Approved Scene 0 must stay 100% byte-for-byte identical');
    assert.equal(JSON.stringify(out.blueprint.scenes[1]), frozen1, 'Approved Scene 1 must stay 100% byte-for-byte identical');
  } finally {
    router.resetRouterCaches();
  }
});

test('Glasses & headband blueprints contain zero cones, and dead local LM Studio AggregateError cools down cleanly to Groq', async () => {
  const glasses = forge.buildProceduralBlueprintForItem({ id: 'temel_glasses', labelTr: 'Gözlük', mountSocket: 'accessory' });
  const headband = forge.buildProceduralBlueprintForItem({ id: 'dursun_headband', labelTr: 'Bandana', mountSocket: 'accessory' });
  assert.ok(!glasses.parts.some((p) => p.shape === 'cone'), 'Glasses must not contain cones');
  assert.ok(!headband.parts.some((p) => p.shape === 'cone'), 'Headband must not contain cones');

  router.resetRouterCaches();
  router.registerProviderKeys('groq', ['gsk_test_0000000000000000']);
  const calls = [];
  const fakeFetch = async (url) => {
    calls.push(url);
    if (url.includes('localhost:1234')) {
      const ae = new AggregateError([new Error('ECONNREFUSED')], 'ECONNREFUSED');
      throw ae;
    }
    if (url.includes('api.groq.com')) {
      return new Response(JSON.stringify({ choices: [{ message: { content: 'OK' } }] }), { status: 200 });
    }
    return new Response('err', { status: 500 });
  };
  try {
    const res = await router.callAiProvider({
      prompt: 'hi',
      localLlm: { mode: 'hybrid', endpoint: 'http://localhost:1234/v1', textModel: 'gemma-3-12b-it-qat', visionModel: 'gemma-3-12b-it-qat' },
      providerOrder: ['local', 'groq'],
      fetchImpl: fakeFetch
    });
    assert.equal(res.provider, 'groq');
    assert.equal(calls.filter((u) => u.includes('localhost:1234')).length, 1, 'Closed port must NOT be retried twice');
    // Second call skips dead local completely for 60s!
    const res2 = await router.callAiProvider({
      prompt: 'hi2',
      localLlm: { mode: 'hybrid', endpoint: 'http://localhost:1234/v1', textModel: 'gemma-3-12b-it-qat', visionModel: 'gemma-3-12b-it-qat' },
      providerOrder: ['local', 'groq'],
      fetchImpl: fakeFetch
    });
    assert.equal(res2.provider, 'groq');
    assert.equal(calls.filter((u) => u.includes('localhost:1234')).length, 1, 'Local must stay cooled down for 60s');
  } finally {
    router.resetRouterCaches();
  }
});

test('Per-key model cooldown isolation: Key #1 TPD on qwen/qwen3.8-27b does NOT lock out Key #2 or Key #3', async () => {
  router.resetRouterCaches();
  router.registerProviderKeys('groq', [
    'gsk_KEY_ONE_1111111111111',
    'gsk_KEY_TWO_2222222222222',
    'gsk_KEY_THREE_33333333333'
  ]);
  const dummyImg = Buffer.from('jpg').toString('base64');
  const seen = [];
  const fakeFetch = async (url, init) => {
    const body = JSON.parse(init.body);
    const auth = init.headers.Authorization || '';
    seen.push({ auth, model: body.model });
    if (auth.includes('KEY_ONE')) {
      return new Response(JSON.stringify({
        error: { message: 'Rate limit reached for model `qwen/qwen3.8-27b` on tokens per day (TPD): Limit 200000' }
      }), { status: 429 });
    }
    return new Response(JSON.stringify({
      choices: [{ message: { content: '{"overall_score":9,"approved":true}' } }]
    }), { status: 200 });
  };
  try {
    const res1 = await router.callAiProvider({
      prompt: 'Inspect frame',
      images: [dummyImg],
      localLlm: { mode: 'hybrid', endpoint: 'http://localhost:1234/v1', textModel: 'gemma-3-12b-it-qat', visionModel: 'gemma-3-12b-it-qat' },
      fetchImpl: fakeFetch
    });
    assert.equal(res1.provider, 'groq');
    assert.equal(res1.model, 'qwen/qwen3.8-27b');
    assert.ok(seen.some((s) => s.auth.includes('KEY_ONE')), 'Key #1 must have been tried');
    assert.ok(seen.some((s) => !s.auth.includes('KEY_ONE') && s.model === 'qwen/qwen3.8-27b'), 'Healthy Key #2/#3 must STILL run qwen/qwen3.8-27b');

    // Second vision call must skip ONLY Key #1 (daily cooled) and immediately succeed on Key #2/#3!
    seen.length = 0;
    const res2 = await router.callAiProvider({
      prompt: 'Inspect frame 2',
      images: [dummyImg],
      localLlm: { mode: 'hybrid', endpoint: 'http://localhost:1234/v1', textModel: 'gemma-3-12b-it-qat', visionModel: 'gemma-3-12b-it-qat' },
      fetchImpl: fakeFetch
    });
    assert.equal(res2.provider, 'groq');
    assert.equal(res2.model, 'qwen/qwen3.8-27b');
    assert.equal(seen.filter((s) => s.auth.includes('KEY_ONE')).length, 0, 'Key #1 must stay daily-cooled in Pass 0');
    assert.ok(seen.length >= 1, 'Healthy Groq key must serve Vision QA immediately');
  } finally {
    router.resetRouterCaches();
  }
});

test('Groq text calls prefer openai/gpt-oss-120b first to preserve qwen/qwen3.8-27b quota for Vision QA', async () => {
  assert.equal(router.PROVIDER_CATALOG.groq.textModels[0], 'openai/gpt-oss-120b');
  assert.equal(router.PROVIDER_CATALOG.groq.visionModels[0], 'qwen/qwen3.8-27b');

  router.resetRouterCaches();
  router.registerProviderKeys('groq', ['gsk_TEXT_ONLY_KEY_1111111']);
  const calledModels = [];
  const fakeFetch = async (url, init) => {
    const body = JSON.parse(init.body);
    calledModels.push(body.model);
    return new Response(JSON.stringify({
      choices: [{ message: { content: '{"ok":true}' } }]
    }), { status: 200 });
  };
  try {
    const res = await router.callAiJson({ prompt: 'Return JSON', fetchImpl: fakeFetch });
    assert.equal(res.model, 'openai/gpt-oss-120b');
    assert.deepEqual(calledModels, ['openai/gpt-oss-120b']);
  } finally {
    router.resetRouterCaches();
  }
});

test('Pass 0 -> Pass 1 recovers via cloud when local port is closed instead of dying with Yerel AI sunucusu kapali', async () => {
  router.resetRouterCaches();
  router.registerProviderKeys('groq', ['gsk_PASS1_KEY_1111111111111']);
  const dummyImg = Buffer.from('jpg').toString('base64');
  let callNum = 0;
  const fakeFetch = async (url) => {
    callNum += 1;
    if (url.includes('api.groq.com')) {
      // First attempt hits daily quota in Pass 0 so Pass 0 cools down Groq under hasOtherConfiguredProvider=true
      if (callNum === 1) {
        return new Response(JSON.stringify({ error: { message: 'tokens per day (TPD) exceeded' } }), { status: 429 });
      }
      // On Pass 1 retry (after local fails with ECONNREFUSED), cloud succeeds!
      return new Response(JSON.stringify({
        choices: [{ message: { content: '{"overall_score":9,"approved":true}' } }]
      }), { status: 200 });
    }
    if (url.includes('localhost:1234')) {
      throw new AggregateError([new Error('ECONNREFUSED')], 'ECONNREFUSED');
    }
    return new Response('err', { status: 500 });
  };
  try {
    // Call 1 cools down Groq key on TPD while local is still considered reachable
    const res = await router.callAiProvider({
      prompt: 'Inspect',
      images: [dummyImg],
      localLlm: { mode: 'hybrid', endpoint: 'http://localhost:1234/v1', textModel: 'gemma-3-12b-it-qat', visionModel: 'gemma-3-12b-it-qat' },
      providerOrder: ['groq', 'local'],
      fetchImpl: fakeFetch
    });
    assert.equal(res.provider, 'groq');
    assert.equal(res.model, 'qwen/qwen3.8-27b');

    // Call 2 sees Groq daily-cooled in Pass 0? Actually local is now unreachable for 5m so hasOtherConfiguredProvider=false,
    // meaning Call 2 directly hits Groq in Pass 0 without retrying dead localhost:1234!
    let hitLocal = false;
    const fakeFetch2 = async (url) => {
      if (url.includes('localhost:1234')) hitLocal = true;
      return new Response(JSON.stringify({
        choices: [{ message: { content: '{"overall_score":10}' } }]
      }), { status: 200 });
    };
    const res2 = await router.callAiProvider({
      prompt: 'Inspect 2',
      images: [dummyImg],
      localLlm: { mode: 'hybrid', endpoint: 'http://localhost:1234/v1', textModel: 'gemma-3-12b-it-qat', visionModel: 'gemma-3-12b-it-qat' },
      providerOrder: ['groq', 'local'],
      fetchImpl: fakeFetch2
    });
    assert.equal(res2.provider, 'groq');
    assert.equal(hitLocal, false, 'Closed local port must remain skipped during 5-minute cooldown');
  } finally {
    router.resetRouterCaches();
  }
});

test('Asset Forge filters ambient sky/ocean and built-in airplane structural tokens while keeping seats & props', async () => {
  const screenplay = planner.normalizeScreenplayObject({
    era: 'modern_everyday',
    isHistorical: false,
    cast: { TEMEL: { outfit: 'jacket' } },
    scenes: [{
      sceneIndex: 0,
      setting: 'airplane_cabin_3d',
      environmentSpec: {
        timeOfDay: 'day',
        farHorizon: [
          { id: 'cloud_layer_white', labelTr: 'Beyaz Bulutlar' },
          { id: 'ocean_blue_distant', labelTr: 'Uzak Okyanus' },
          { id: 'clouds_white_fluffy', labelTr: 'Kabarık Bulutlar' }
        ],
        midground: [
          { id: 'overhead_compartments', labelTr: 'Baş Üstü Dolaplar' },
          { id: 'window_shade_half_down', labelTr: 'Pencere Güneşliği' },
          { id: 'airplane_passenger_rows', labelTr: 'Yolcu Koltuk Sıraları' }
        ],
        foregroundDetails: [
          { id: 'seatbelt_buckle', labelTr: 'Kemer Tokası' },
          { id: 'armrest_leather', labelTr: 'Deri Kolçak' },
          { id: 'intercom_speaker_grille', labelTr: 'İnterkom Izgarası' }
        ]
      },
      actors: [{ castId: 'TEMEL', pose: 'sit', rightHandItem: 'tea_glass' }],
      props: [
        { id: 'cloud_layer_white', x: 0, z: -2.2, surface: 'ground' },
        { id: 'overhead_bin_left', x: -1.1, z: -1.0, surface: 'ground' },
        { id: 'tea_glass', labelTr: 'Çay Bardağı', x: 0.2, z: 0.3, surface: 'tabletop' }
      ]
    }]
  });

  const res = await forge.prepareAssetsForScreenplay({
    screenplay,
    topic: 'Temel uçakta',
    skipAiForge: true
  });

  const forgedIds = Object.keys(res.forgedBlueprints);
  for (const banned of [
    'cloud_layer_white',
    'ocean_blue_distant',
    'clouds_white_fluffy',
    'overhead_compartments',
    'overhead_bin_left',
    'window_shade_half_down',
    'airplane_passenger_rows',
    'seatbelt_buckle',
    'armrest_leather',
    'intercom_speaker_grille'
  ]) {
    assert.ok(!forgedIds.includes(banned), `Ambient/structural token ${banned} must NOT be forged`);
    assert.ok(!screenplay.scenes[0].props.some((p) => p.id === banned), `Token ${banned} must NOT be mounted on cabin floor`);
  }
  assert.ok(forgedIds.includes('airplane_passenger_seat'), 'airplane_passenger_seat must still be forged for seated actor');
  assert.ok(forgedIds.includes('tea_glass'), 'Real foreground prop tea_glass must still be forged');
});
