'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const cp = require('child_process');

const router = require('../ai-provider-router');
const compiler = require('../world3d-director-compiler');
const telemetry = require('../production-telemetry');

function getFfmpeg() {
  const ff = require('ffmpeg-static');
  assert.ok(ff && fs.existsSync(ff), 'ffmpeg-static must exist');
  return ff;
}

function makeTempDir(prefix) {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

function createSyntheticTestMedia(dir) {
  const ff = getFfmpeg();
  const mp4 = path.join(dir, 'sample.mp4');
  const wav = path.join(dir, 'narration.wav');
  const p0 = path.join(dir, 'p0.png');
  const p1 = path.join(dir, 'p1.png');
  const p2 = path.join(dir, 'p2.png');
  cp.execFileSync(ff, [
    '-y', '-f', 'lavfi', '-i', 'testsrc=duration=6:size=360x640:rate=10',
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', mp4
  ], { stdio: 'ignore' });
  cp.execFileSync(ff, [
    '-y', '-f', 'lavfi', '-i', 'sine=frequency=440:duration=6',
    '-ar', '16000', '-ac', '1', wav
  ], { stdio: 'ignore' });
  for (const [color, out] of [['red', p0], ['green', p1], ['blue', p2]]) {
    cp.execFileSync(ff, [
      '-y', '-f', 'lavfi', '-i', `color=c=${color}:s=360x640:d=1`,
      '-frames:v', '1', out
    ], { stdio: 'ignore' });
  }
  return { ff, mp4, wav, p0, p1, p2 };
}

test('ai-provider-router has live-verified free video+audio OpenRouter models and emits video_url blocks', () => {
  const vids = router.PROVIDER_CATALOG.openrouter.videoModels;
  assert.ok(Array.isArray(vids) && vids.length >= 2);
  assert.equal(vids[0], 'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free');
  assert.equal(vids[1], 'nvidia/nemotron-3.5-super-vl:free');

  const parts = [
    { text: 'Watch this' },
    { videoData: { mimeType: 'video/mp4', data: 'AAAA' } }
  ];
  assert.equal(router.hasVideoContent(parts), true);
  assert.equal(router.hasVideoContent([{ text: 'only text' }]), false);

  const content = router.partsToOpenAiContent({ parts });
  assert.ok(Array.isArray(content));
  assert.equal(content[0].type, 'text');
  assert.equal(content[1].type, 'video_url');
  assert.equal(content[1].video_url.url, 'data:video/mp4;base64,AAAA');
});

test('stitchThreePanelFilmstrip, prepareVideoProxyMp4 (with audio), and extractTwoSecondContactSheets work with real ffmpeg', () => {
  const dir = makeTempDir('va_vidtest_');
  try {
    const { ff, mp4, wav, p0, p1, p2 } = createSyntheticTestMedia(dir);

    const stripOut = path.join(dir, 'strip.jpg');
    const strip = router.stitchThreePanelFilmstrip([p0, p1, p2], stripOut, ff);
    assert.ok(strip && strip.panelCount === 3);
    assert.ok(strip.bytes > 1000);
    assert.ok(fs.existsSync(stripOut));

    const proxyOut = path.join(dir, 'proxy.mp4');
    const proxy = router.prepareVideoProxyMp4({ videoPath: mp4, audioPath: wav, outPath: proxyOut, ffmpegBin: ff });
    assert.equal(proxy.mimeType, 'video/mp4');
    assert.equal(proxy.hasAudio, true);
    assert.ok(proxy.bytes > 1000);

    const sheetPack = router.extractTwoSecondContactSheets({ videoPath: mp4, workDir: path.join(dir, 'sheets'), ffmpegBin: ff, intervalSec: 2, maxSheets: 3 });
    assert.ok(sheetPack.totalFrames >= 2);
    assert.ok(sheetPack.sheets.length >= 1 && sheetPack.sheets.length <= 3);
    assert.equal(sheetPack.sheets[0].mimeType, 'image/jpeg');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('callAiVideoWatch retries native Omni video+audio patiently across cooldown waves before succeeding', async () => {
  const dir = makeTempDir('va_wave_');
  router.resetRouterCaches();
  router.registerProviderKeys('openrouter', ['sk-or-v1-testkey-1234567890abcdef']);
  router.registerProviderKeys('groq', ['gsk_testkey_1234567890abcdef']);
  try {
    const { ff, mp4, wav } = createSyntheticTestMedia(dir);
    const seenModels = [];
    const statuses = [];
    let calls = 0;

    const totalKeys = router.resolveOrderedKeys('openrouter').length;
    const totalModels = router.PROVIDER_CATALOG.openrouter.videoModels.length;
    const failCount = totalKeys * totalModels * 2;
    const fakeFetch = async (url, init) => {
      const body = JSON.parse(init.body);
      seenModels.push({ url, model: body.model, hasVideo: JSON.stringify(body.messages).includes('video_url') });
      calls += 1;
      // Fail waves 1 & 2 (all keys x all models x 2 waves) with 429, succeed on wave 3 first call (Omni!)
      if (calls <= failCount) {
        return new Response(JSON.stringify({ error: { message: 'rate limited' } }), { status: 429 });
      }
      return new Response(JSON.stringify({
        choices: [{ message: { content: JSON.stringify({ overall_score: 9, approved: true, summary: 'Harika video ve ses senkronu.' }) } }]
      }), { status: 200 });
    };

    const res = await router.callAiVideoWatch({
      videoPath: mp4,
      audioPath: wav,
      prompt: 'Audit video',
      workDir: dir,
      ffmpegBin: ff,
      maxNativeWaves: 3,
      waveDelaysMs: [1, 1],
      onStatus: (st) => statuses.push(st.phase),
      fetchImpl: fakeFetch
    });

    assert.equal(res.ok, true);
    assert.equal(res.mode, 'native_video_audio');
    assert.equal(res.model, 'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free');
    assert.equal(res.wavesUsed, 3);
    assert.equal(seenModels[0].model, 'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free');
    assert.equal(seenModels[0].hasVideo, true);
    assert.ok(statuses.includes('cooldown'));
    assert.ok(!statuses.includes('fallback_2s'));
  } finally {
    router.resetRouterCaches();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('callAiVideoWatch falls back to 2-second frames -> Groq Qwen 3.8 ONLY after ALL native video waves fail', async () => {
  const dir = makeTempDir('va_fb2s_');
  router.resetRouterCaches();
  router.registerProviderKeys('openrouter', ['sk-or-v1-testkey-1234567890abcdef']);
  router.registerProviderKeys('groq', ['gsk_testkey_1234567890abcdef']);
  try {
    const { ff, mp4, wav } = createSyntheticTestMedia(dir);
    const seen = [];
    const statuses = [];

    const fakeFetch = async (url, init) => {
      const body = JSON.parse(init.body);
      seen.push({ url, model: body.model, contentStr: JSON.stringify(body.messages) });
      if (url.includes('openrouter.ai')) {
        return new Response(JSON.stringify({ error: { message: 'overloaded' } }), { status: 429 });
      }
      if (url.includes('api.groq.com')) {
        return new Response(JSON.stringify({
          choices: [{ message: { content: JSON.stringify({ overall_score: 9, approved: true, summary: '2sn kareler incelendi, temiz.' }) } }]
        }), { status: 200 });
      }
      return new Response('unexpected', { status: 500 });
    };

    const res = await router.callAiVideoWatch({
      videoPath: mp4,
      audioPath: wav,
      prompt: 'Audit video',
      workDir: dir,
      ffmpegBin: ff,
      maxNativeWaves: 2,
      waveDelaysMs: [1],
      onStatus: (st) => statuses.push(st.phase),
      fetchImpl: fakeFetch
    });

    assert.equal(res.ok, true);
    assert.equal(res.mode, 'fallback_2s_frames');
    assert.equal(res.provider, 'groq');
    assert.equal(res.model, 'qwen/qwen3.8-27b');
    assert.ok(statuses.includes('fallback_2s'));
    const groqCall = seen.find((s) => s.url.includes('api.groq.com'));
    assert.ok(groqCall);
    assert.ok(groqCall.contentStr.includes('image_url'));
    assert.ok(groqCall.contentStr.includes('2-SECOND VIDEO CONTACT SHEETS'));
  } finally {
    router.resetRouterCaches();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('tidyAndSolveBlueprint fixes aliased worlds, strips tunic_armor from civilians, populates setDressing, and synthesizes actionBeats', () => {
  const raw = {
    era: '13th_century_anatolia',
    isHistorical: true,
    cast: {
      HODJA: { outfit: 'robe_cape', headwear: 'turban' },
      VILLAGER1: { outfit: 'tunic_armor', topColor: '#64748B' },
      VILLAGER2: { outfit: 'tunic_armor', topColor: '#64748B' }
    },
    scenes: [
      {
        sceneIndex: 0,
        setting: 'living_room_3d',
        mood: 'bright_day',
        camera: { shot: 'medium_two', motion: 'static' },
        actors: [
          { castId: 'HODJA', slot: 'left_mid', pose: 'explain', expression: 'happy' },
          { castId: 'VILLAGER1', slot: 'right_mid', pose: 'neutral', expression: 'neutral' }
        ],
        props: []
      },
      {
        sceneIndex: 1,
        setting: 'neural_tunnel_3d',
        mood: 'warm_indoor',
        actors: [{ castId: 'VILLAGER2', slot: 'center_mid', pose: 'thinking' }],
        props: []
      }
    ]
  };
  const solved = compiler.tidyAndSolveBlueprint(raw, {
    topic: 'Nasreddin Hoca köyde fıkra anlatıyor',
    timedScenes: [{ text: 'Hoca şaka yapar.' }, { text: 'Köylü düşünür.' }],
    isHistorical: true
  });
  assert.equal(solved.scenes[0].setting, 'cozy_living_room_3d');
  assert.equal(solved.scenes[1].setting, 'brain_neural_tunnel_3d');
  assert.equal(solved.cast.HODJA.outfit, 'scholar_robe');
  assert.notEqual(solved.cast.VILLAGER1.outfit, 'tunic_armor');
  assert.notEqual(solved.cast.VILLAGER2.outfit, 'tunic_armor');
  assert.ok(solved.scenes[0].setDressing.length >= 1);
  assert.notEqual(solved.scenes[0].camera.motion, 'static');
  assert.ok(solved.scenes[0].actors[0].actionBeats.length >= 2);
  assert.ok(solved.scenes[0].actors[1].actionBeats.length >= 2);

  // Test set_actor_beats and set_set_dressing ops
  const fixed = compiler.applyDirectorCorrections(solved, {
    scenes: [{
      sceneIndex: 0,
      score: 6,
      defects: ['3 karede aynı donuk poz'],
      fixes: [
        { op: 'set_actor_beats', castId: 'VILLAGER1', beats: [{ startPct: 0, pose: 'gasp_cover_mouth', expression: 'shocked' }, { startPct: 0.5, pose: 'laugh_doubled_over', expression: 'happy' }] },
        { op: 'set_set_dressing', modules: ['mountain_peaks_vista', 'market_stalls_awnings'] }
      ]
    }]
  }, { minQaScore: 9, timedScenes: [{ text: 'Hoca şaka yapar.' }, { text: 'Köylü düşünür.' }] });
  assert.equal(fixed.blueprint.scenes[0].actors[1].actionBeats[0].pose, 'gasp_cover_mouth');
  assert.equal(fixed.blueprint.scenes[0].actors[1].actionBeats[1].pose, 'laugh_doubled_over');
  assert.deepEqual(fixed.blueprint.scenes[0].setDressing, ['mountain_peaks_vista', 'market_stalls_awnings']);

  // Yogurt stories upgrade empty food_bowl GLB to creamy clay_yogurt_bowl
  const yogSolved = compiler.tidyAndSolveBlueprint({
    cast: { HOCA: { outfit: 'scholar_robe' } },
    scenes: [{ sceneIndex: 0, setting: 'lake_shore', actors: [{ castId: 'HOCA', slot: 'center_mid' }], props: [{ id: 'food_bowl', glbFile: '/assets/3d/models/food_bowl.glb', targetHeight: 0.34 }] }]
  }, { topic: 'Nasreddin Hoca göle yoğurt mayalıyor', timedScenes: [{ text: 'Hoca yoğurt çalar.' }] });
  assert.equal(yogSolved.scenes[0].props[0].id, 'clay_yogurt_bowl');
  assert.equal(yogSolved.scenes[0].props[0].glbFile, undefined);
  assert.equal(yogSolved.scenes[0].props[0].fillLevel, 1.0);
});

test('QA prompt has framing anti-hallucination rule and StylizedCharacter3D handles organic vest cleanly', () => {
  const dcSrc = fs.readFileSync(path.join(__dirname, '..', 'world3d-director-compiler.js'), 'utf8');
  const charSrc = fs.readFileSync(path.join(__dirname, '..', 'remotion', 'world3d', 'StylizedCharacter3D.jsx'), 'utf8');
  assert.ok(dcSrc.includes('FRAMING ANTI-HALLUCINATION RULE'));
  assert.ok(charSrc.includes("outfit === 'vest' ? (\n            isOrganicTorso ? (") || charSrc.includes("outfit === 'vest' ? (\r\n            isOrganicTorso ? ("));
});

test('DirectedFilm3D wires intra-scene motion props and telemetry formats Omni video+audio model cleanly', () => {
  const jsx = fs.readFileSync(path.join(__dirname, '..', 'remotion', 'world3d', 'DirectedFilm3D.jsx'), 'utf8');
  assert.ok(jsx.includes('actionBeats={'));
  assert.ok(jsx.includes('moveTo={'));
  assert.ok(jsx.includes('toRotationY={'));
  assert.ok(jsx.includes('headTurnY={'));
  assert.ok(jsx.includes('phoneText={'));
  assert.ok(jsx.includes("orbit_left"));
  assert.equal(telemetry.formatFriendlyModelName('nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free'), 'Nemotron Omni (Video+Ses)');
  assert.equal(telemetry.formatFriendlyModelName('nvidia/nemotron-3.5-super-vl:free'), 'Nemotron Super VL (Video)');
});

test('public/index.html and index.html are byte-identical, scripts compile, and prompts separate narration from rich 3D visual screenplay', () => {
  const pub = fs.readFileSync(path.join(__dirname, '..', 'public', 'index.html'), 'utf8');
  const root = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  assert.equal(pub, root, 'public/index.html and index.html must be byte-identical');
  assert.ok(pub.includes('STRICT VOICEOVER vs. 3D VISUAL SCREENPLAY SEPARATION'));
  assert.ok(pub.includes('async function generateStudioScriptAi'));
  assert.ok(pub.includes('ACTION BEATS: (Start)'));

  const scriptMatches = [...pub.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)];
  assert.ok(scriptMatches.length > 0);
  for (let i = 0; i < scriptMatches.length; i++) {
    const code = scriptMatches[i][1];
    if (!code.trim()) continue;
    assert.doesNotThrow(() => new Function(code), `Inline script #${i} must parse without syntax errors`);
  }
});

test('OpenRouter HTTP 402 video balance gate does NOT poison text/image key and skips cooldown waves immediately', async () => {
  const dir = makeTempDir('va_402vid_');
  router.resetRouterCaches();
  const key = 'sk-or-v1-onlytextkey-1234567890abcdef';
  router.registerProviderKeys('openrouter', [key]);
  router.registerProviderKeys('groq', ['gsk_testkey_1234567890abcdef']);
  try {
    const { ff, mp4, wav } = createSyntheticTestMedia(dir);
    let orCalls = 0;
    const statuses = [];
    const fakeFetch = async (url) => {
      if (url.includes('openrouter.ai')) {
        orCalls += 1;
        return new Response(JSON.stringify({
          error: { message: 'This request requires at least $1.00 in balance for video.' }
        }), { status: 402 });
      }
      if (url.includes('api.groq.com')) {
        return new Response(JSON.stringify({
          choices: [{ message: { content: JSON.stringify({ overall_score: 9, approved: true, summary: 'Groq 2sn kareler OK' }) } }]
        }), { status: 200 });
      }
      return new Response('unexpected', { status: 500 });
    };

    const res = await router.callAiVideoWatch({
      videoPath: mp4,
      audioPath: wav,
      prompt: 'Audit',
      workDir: dir,
      ffmpegBin: ff,
      maxNativeWaves: 4,
      waveDelaysMs: [60000, 60000, 60000],
      onStatus: (st) => statuses.push(st.phase),
      fetchImpl: fakeFetch
    });

    assert.equal(res.ok, true);
    assert.equal(res.mode, 'fallback_2s_frames');
    const expectedKeys = router.resolveOrderedKeys('openrouter').length;
    assert.equal(orCalls, expectedKeys, `Should hit each OpenRouter key once (${expectedKeys}) and stop immediately after 402 video balance error`);
    assert.ok(!statuses.includes('cooldown'), 'Must NOT sleep through 60s cooldown waves when all video keys returned 402');
    assert.ok(router.resolveOrderedKeys('openrouter').includes(key), 'OpenRouter key must remain valid for text/image calls');
  } finally {
    router.resetRouterCaches();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('callAiVideoWatch Phase 2B audits 2s contact sheets ONE AT A TIME on local LLM when cloud 429s and merges results', async () => {
  const dir = makeTempDir('va_locsheet_');
  router.resetRouterCaches();
  router.registerProviderKeys('openrouter', ['sk-or-v1-testkey-1234567890abcdef']);
  router.registerProviderKeys('groq', ['gsk_testkey_1234567890abcdef']);
  try {
    const { ff, mp4, wav } = createSyntheticTestMedia(dir);
    let localCalls = 0;
    const statuses = [];
    const localLlm = {
      mode: 'hybrid',
      endpoint: 'http://127.0.0.1:1234/v1',
      textModel: 'gemma-3-12b-it-qat',
      visionModel: 'gemma-3-12b-it-qat',
      timeoutSec: 240
    };
    const fakeFetch = async (url, init) => {
      const body = JSON.parse(init.body);
      if (url.includes('openrouter.ai')) {
        return new Response(JSON.stringify({
          error: { message: 'This request requires at least $1.00 in balance for video.' }
        }), { status: 402 });
      }
      if (url.includes('api.groq.com')) {
        return new Response(JSON.stringify({
          error: { message: 'Rate limit reached on tokens per day (TPD): Limit 200000' }
        }), { status: 429 });
      }
      if (url.includes('127.0.0.1:1234')) {
        localCalls += 1;
        const imgParts = (body.messages[0].content || []).filter((p) => p && p.type === 'image_url');
        assert.equal(imgParts.length, 1, 'Local 6 GB VRAM fallback must send EXACTLY 1 sheet per call');
        return new Response(JSON.stringify({
          choices: [{
            message: {
              content: JSON.stringify({
                overall_score: 9,
                approved: true,
                audio_sync_ok: true,
                motion_notes: `Şerit ${localCalls} akıcı`,
                summary: `Şerit ${localCalls} onaylandı`,
                scenes: [{ sceneIndex: localCalls - 1, score: 9, defects: [], fixes: [] }]
              })
            }
          }]
        }), { status: 200 });
      }
      return new Response('unexpected', { status: 500 });
    };

    const res = await router.callAiVideoWatch({
      videoPath: mp4,
      audioPath: wav,
      prompt: 'Audit',
      workDir: dir,
      ffmpegBin: ff,
      localLlm,
      maxNativeWaves: 2,
      waveDelaysMs: [1000],
      onStatus: (st) => statuses.push(st.phase),
      fetchImpl: fakeFetch
    });

    assert.equal(res.ok, true);
    assert.equal(res.mode, 'fallback_2s_frames');
    assert.equal(res.provider, 'local');
    assert.equal(res.model, 'gemma-3-12b-it-qat');
    assert.ok(localCalls >= 1);
    assert.ok(statuses.includes('fallback_2s_local_sheet'));
    const parsed = JSON.parse(res.text);
    assert.equal(parsed.overall_score, 9);
    assert.equal(parsed.approved, true);
  } finally {
    router.resetRouterCaches();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('daily TPD on Groq gpt-oss-120b cools down only that model on that key (leaving gpt-oss-20b usable)', async () => {
  router.resetRouterCaches();
  const testKey = 'gsk_dailytest_1234567890abcdef';
  router.registerProviderKeys('groq', [testKey]);
  try {
    const localLlm = {
      mode: 'hybrid',
      endpoint: 'http://127.0.0.1:1234/v1',
      textModel: 'gemma-3-12b-it-qat',
      visionModel: 'gemma-3-12b-it-qat',
      timeoutSec: 240
    };
    const keyCount = router.resolveOrderedKeys('groq').length;
    const seen = [];
    const fakeFetch = async (url, init) => {
      const body = JSON.parse(init.body);
      const auth = (init.headers && init.headers.Authorization) || '';
      seen.push({ url, model: body.model, isTestKey: auth.includes(testKey) });
      if (body.model === 'openai/gpt-oss-120b') {
        return new Response(JSON.stringify({
          error: { message: 'Rate limit reached for model openai/gpt-oss-120b on tokens per day (TPD): Limit 200000' }
        }), { status: 429 });
      }
      if (body.model === 'openai/gpt-oss-20b') {
        return new Response(JSON.stringify({
          choices: [{ message: { content: 'gpt-oss-20b succeeded' } }]
        }), { status: 200 });
      }
      return new Response('unexpected', { status: 500 });
    };

    const r1 = await router.callAiProvider({ prompt: 'hello', localLlm, providerOrder: ['groq', 'local'], fetchImpl: fakeFetch });
    assert.equal(r1.model, 'openai/gpt-oss-20b');
    assert.deepEqual(seen.filter((s) => s.isTestKey).map((s) => s.model), ['openai/gpt-oss-120b', 'openai/gpt-oss-20b']);

    // Rotate through all remaining keys back to testKey — testKey MUST skip TPD-exhausted gpt-oss-120b immediately!
    seen.length = 0;
    for (let i = 0; i < keyCount; i++) {
      const rn = await router.callAiProvider({ prompt: `hello again ${i}`, localLlm, providerOrder: ['groq', 'local'], fetchImpl: fakeFetch });
      assert.equal(rn.model, 'openai/gpt-oss-20b');
    }
    assert.deepEqual(seen.filter((s) => s.isTestKey).map((s) => s.model), ['openai/gpt-oss-20b']);
  } finally {
    router.resetRouterCaches();
  }
});

test('Stage B reports fallback_2s_local_sheet telemetry and clear error text when video audit mode is skipped', () => {
  const dcSrc = fs.readFileSync(path.join(__dirname, '..', 'world3d-director-compiler.js'), 'utf8');
  assert.ok(dcSrc.includes("st.phase === 'fallback_2s_local_sheet'"));
  assert.ok(dcSrc.includes("lastVideoMode === 'skipped'"));
  assert.ok(dcSrc.includes('bağlantı/kota hatası nedeniyle videoyu izleyemedi'));

  const routerSrc = fs.readFileSync(path.join(__dirname, '..', 'ai-provider-router.js'), 'utf8');
  assert.ok(routerSrc.includes('function postLocalHttpJson('));
  assert.ok(routerSrc.includes("'Connection': 'close'"));
  assert.ok(routerSrc.includes('VIDEO_KEY_UNSUPPORTED'));
  assert.ok(routerSrc.includes('DAILY_MODEL_COOLDOWN_UNTIL'));
  assert.ok(routerSrc.includes('PROVIDER_RR_CURSOR'));
});

test('Groq 3-key round-robin rotates evenly across calls & Stage B screenplay self-repair loop is wired', async () => {
  router.resetRouterCaches();
  const k1 = 'gsk_roundrobin_key_one_111111';
  const k2 = 'gsk_roundrobin_key_two_222222';
  const k3 = 'gsk_roundrobin_key_three_333333';
  router.registerProviderKeys('groq', [k1, k2, k3]);
  try {
    const expectedTail = router.resolveOrderedKeys('groq').map((k) => k.slice(-6));
    const usedAuth = [];
    const fakeFetch = async (url, init) => {
      usedAuth.push(init.headers.Authorization.slice(-6));
      return new Response(JSON.stringify({
        choices: [{ message: { content: 'OK' } }]
      }), { status: 200 });
    };
    for (let i = 0; i < expectedTail.length + 1; i++) {
      await router.callAiProvider({ prompt: `call-${i}`, providerOrder: ['groq'], fetchImpl: fakeFetch });
    }
    for (let i = 0; i < expectedTail.length; i++) {
      assert.equal(usedAuth[i], expectedTail[i], `Call #${i} should rotate to key ${expectedTail[i]}`);
    }
    assert.equal(usedAuth[expectedTail.length], expectedTail[0], 'Round-robin must wrap back to first key');
  } finally {
    router.resetRouterCaches();
  }

  const planner = require('../cinematic-screenplay-planner');
  assert.equal(typeof planner.repairFaultyScenesInScreenplay, 'function');
  const dcSrc = fs.readFileSync(path.join(__dirname, '..', 'world3d-director-compiler.js'), 'utf8');
  assert.ok(dcSrc.includes('screenplayPlanner.repairFaultyScenesInScreenplay('));
  assert.ok(dcSrc.includes('const qaBatchSize = 2;'));
});
