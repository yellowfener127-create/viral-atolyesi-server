'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');

const aiRouter = require('../ai-provider-router');
const coder = require('../autonomous-story-coder');
const telemetry = require('../production-telemetry');

test('stripCodeFences and extractJsonClean handle closed fences, unclosed fences, and truncated JSON', () => {
  const closedFence = '```json\n{"overall_score": 9, "scenes": []}\n```';
  assert.equal(coder.stripCodeFences(closedFence), '{"overall_score": 9, "scenes": []}');
  assert.deepEqual(aiRouter.extractJsonClean(closedFence), { overall_score: 9, scenes: [] });

  const unclosedFence = '```json\n{"overall_score": 8, "scenes": [{"sceneIndex": 0, "score": 8}]';
  const stripped = coder.stripCodeFences(unclosedFence);
  assert.ok(stripped.startsWith('{'), `expected raw JSON start, got: ${stripped}`);
  const repaired = aiRouter.extractJsonClean(unclosedFence);
  assert.ok(repaired && repaired.overall_score === 8 && Array.isArray(repaired.scenes), 'truncated JSON must repair cleanly');

  const withThink = '<think>checking frame...</think>\n```json\n{"approved": true}\n```';
  assert.deepEqual(aiRouter.extractJsonClean(withThink), { approved: true });
});

test('ai-provider-router marks 402 keys invalid, permanently skips 404 models, skips 413, and omits response_format for local LM Studio', async () => {
  aiRouter.resetRouterCaches();
  aiRouter.registerProviderKeys('groq', ['gsk_test_key_111111111111']);
  aiRouter.registerProviderKeys('mistral', ['mstrl_test_key_222222222222']);

  const seenBodies = [];
  const calls = [];
  const mockFetch = async (url, init) => {
    const body = JSON.parse(init.body);
    seenBodies.push({ url, body });
    calls.push(`${url}|${body.model}`);

    // Groq 1st model returns 413, 2nd model returns 404, 3rd returns 429 daily
    if (url.includes('api.groq.com')) {
      if (body.model === 'qwen/qwen3.8-27b') {
        return new Response('{"error":{"message":"Request Entity Too Large"}}', { status: 413 });
      }
      if (body.model === 'openai/gpt-oss-120b') {
        return new Response('{"error":{"message":"model not found"}}', { status: 404 });
      }
      return new Response('{"error":{"message":"rate limit per day exceeded"}}', { status: 429 });
    }
    // Mistral returns 402 billing_no_api_budget_configured
    if (url.includes('api.mistral.ai')) {
      return new Response('{"object":"error","type":"billing_no_api_budget_configured"}', { status: 402 });
    }
    // Local LM Studio succeeds — assert NO response_format sent!
    if (url.includes('localhost:1234')) {
      return new Response(JSON.stringify({
        choices: [{ message: { content: '{"ok":true,"source":"local"}' } }]
      }), { status: 200 });
    }
    return new Response('not found', { status: 404 });
  };

  const localLlm = {
    mode: 'hybrid',
    endpoint: 'http://localhost:1234/v1',
    textModel: 'gemma-3-12b-it-qat',
    visionModel: 'gemma-3-12b-it-qat',
    timeoutSec: 60
  };

  const res = await aiRouter.callAiProvider({
    prompt: 'Return JSON',
    jsonMode: true,
    maxOutputTokens: 400,
    localLlm,
    fetchImpl: mockFetch
  });

  assert.equal(res.provider, 'local');
  assert.equal(res.model, 'gemma-3-12b-it-qat');

  const localReq = seenBodies.find((x) => x.url.includes('localhost:1234'));
  assert.ok(localReq, 'local request must have been called');
  assert.equal(localReq.body.response_format, undefined, 'local LM Studio MUST NOT receive response_format');
  assert.ok(localReq.body.max_tokens >= 1600, `local jsonMode max_tokens must be >= 1600, got ${localReq.body.max_tokens}`);

  // Second call MUST permanently skip dead 404 groq model & invalid 402 mistral key
  calls.length = 0;
  await aiRouter.callAiProvider({
    prompt: 'Return JSON again',
    jsonMode: true,
    localLlm,
    fetchImpl: mockFetch
  });
  assert.ok(!calls.some((c) => c.includes('openai/gpt-oss-120b')), 'dead 404 model must be skipped permanently');
  assert.ok(!calls.some((c) => c.includes('api.mistral.ai')), 'invalid 402 mistral key must be skipped');

  aiRouter.resetRouterCaches();
});

test('production-telemetry tracks timer, real-time percent, scene/frame counts, preview seq, and friendly model names', () => {
  telemetry.resetTelemetryForTests();
  const tmpFile = path.join(os.tmpdir(), `va_tel_${Date.now()}.png`);
  fs.writeFileSync(tmpFile, Buffer.from('png'));
  try {
    assert.equal(telemetry.formatFriendlyModelName('local/gemma-3-12b-it-qat'), 'Gemma-3 12B');
    assert.equal(telemetry.formatFriendlyModelName('groq/qwen/qwen3.8-27b'), 'Qwen 3.8');
    assert.equal(telemetry.formatElapsedMmSs(125), '02:05');

    telemetry.startJob({ title: 'Nasreddin Hoca', sceneTotal: 8 });
    telemetry.update({ stage: 'render', percent: 44, sceneCurrent: 3, round: 1, maxRounds: 4, previewPath: tmpFile, previewLabel: 'Sahne 3/8 · Tur 1' });
    telemetry.event('❌ 2/8 Qwen 3.8 tarafından beğenilmedi (sebebi: kase havada)', 'warn');

    const snap = telemetry.getSnapshot();
    assert.equal(snap.running, true);
    assert.equal(snap.percent, 44);
    assert.equal(snap.sceneCurrent, 3);
    assert.equal(snap.sceneTotal, 8);
    assert.equal(snap.hasPreview, true);
    assert.equal(snap.previewSeq, 1);
    assert.equal(snap.events.length, 2);
    assert.ok(snap.events[1].text.includes('Qwen 3.8'));

    const fin = telemetry.finishJob({ ok: true, outPath: 'C:/out.mp4' });
    assert.equal(fin.running, false);
    assert.equal(fin.percent, 100);
  } finally {
    try { fs.unlinkSync(tmpFile); } catch {}
    telemetry.resetTelemetryForTests();
  }
});

test('public/index.html and index.html stay byte-identical and include Live Production Monitor UI', () => {
  const pub = fs.readFileSync(path.join(__dirname, '..', 'public', 'index.html'));
  const root = fs.readFileSync(path.join(__dirname, '..', 'index.html'));
  assert.ok(pub.equals(root), 'public/index.html and index.html must be byte-identical');
  const html = pub.toString('utf8');
  for (const id of ['liveProdMonitor', 'liveProdTimer', 'liveProdPct', 'liveProdSceneBadge', 'liveProdFeed', 'liveProdPreviewImg', 'liveProdBar']) {
    assert.ok(html.includes(`id="${id}"`), `missing UI element #${id}`);
  }
  assert.ok(html.includes('/api/live-preview-frame'), 'UI must fetch live preview frame');
});

test('resolveCastKey, applyDirectorCorrections, and autoHealFromDefectText apply exact positional/cast/prop fixes and preserve ladle on cheer', () => {
  const dc = require('../world3d-director-compiler');
  const cast = {
    HODJA: { outfit: 'scholar_robe', headwear: 'turban' },
    VILLAGER_STOUT: { outfit: 'vest' },
    VILLAGER_SLIM: { outfit: 'tshirt' }
  };

  assert.equal(dc.resolveCastKey(cast, 'nasreddin_hoca'), 'HODJA');
  assert.equal(dc.resolveCastKey(cast, 'hoca'), 'HODJA');
  assert.equal(dc.resolveCastKey(cast, 'villager1'), 'VILLAGER_STOUT');
  assert.equal(dc.resolveCastKey(cast, 'villager2'), 'VILLAGER_SLIM');

  const bp = {
    era: '13th_century_anatolia',
    isHistorical: true,
    cast,
    scenes: [
      {
        sceneIndex: 5,
        setting: 'lake_shore',
        mood: 'bright_day|golden',
        actors: [{ castId: 'HODJA', x: 0, z: -0.15, pose: 'neutral', expression: 'neutral', heldItem: 'hammer' }],
        props: []
      },
      {
        sceneIndex: 7,
        setting: 'lake_shore',
        mood: 'bright_day',
        actors: [{ castId: 'HODJA', x: 0, z: -0.15, pose: 'neutral', expression: 'neutral', heldItem: 'none' }],
        props: []
      }
    ]
  };

  const verdict = {
    overall_score: 5,
    scenes: [
      {
        sceneIndex: 5,
        score: 6,
        defects: ['Character is holding a hammer instead of a ladle', 'Character turns back'],
        fixes: [
          { op: 'set_actor_pose', castId: 'nasreddin_hoca', pose: 'cheer', expression: 'happy', heldItem: 'ladle' },
          { op: 'add_prop', propId: 'clay_yogurt_bowl', slot: 'prop_front_center', x: 0, z: 0.65, surface: 'ground' }
        ]
      },
      {
        sceneIndex: 7,
        score: 4,
        defects: ["Missing cast: 'whole village' is not present to laugh.", "Poor framing: feet are cut off at the bottom.", "Character is standing still"],
        fixes: [
          { op: 'add_actor', castId: 'villager1', slot: 'left_mid', x: -0.9, z: 0.2, pose: 'laugh_doubled_over', expression: 'happy' }
        ]
      }
    ]
  };

  const out = dc.applyDirectorCorrections(bp, verdict, { minQaScore: 9, timedScenes: [{ text: '' }] });
  const sc5 = out.blueprint.scenes.find((s) => s.sceneIndex === 5);
  assert.equal(sc5.mood, 'bright_day', 'pipe-delimited mood must sanitize');
  const hoca5 = sc5.actors.find((a) => a.castId === 'HODJA');
  assert.equal(hoca5.pose, 'cheer');
  assert.equal(hoca5.heldItem, 'ladle', 'cheer must NOT wipe ladle');
  assert.ok(sc5.props.some((p) => p.id === 'clay_yogurt_bowl'), 'flat add_prop must add clay_yogurt_bowl');

  const sc7 = out.blueprint.scenes.find((s) => s.sceneIndex === 7);
  assert.ok(sc7.actors.length >= 3, `missing crowd auto-heal must add villagers even when HODJA is present, got ${sc7.actors.length}`);
  assert.ok(sc7.actors.some((a) => a.castId === 'VILLAGER_STOUT' && a.pose === 'laugh_doubled_over'));
  const hoca7 = sc7.actors.find((a) => a.castId === 'HODJA');
  assert.notEqual(hoca7.pose, 'neutral', 'static neutral pose must upgrade');
  assert.equal(sc7.camera.shot, 'wide_group', 'cropped feet must pull camera wide');

  const fl7 = out.fixLog.find((f) => f.sceneIndex === 7);
  assert.ok(fl7 && Array.isArray(fl7.appliedTr) && fl7.appliedTr.length > 0, 'Turkish appliedTr descriptions must be generated');
});

test('ai-provider-router allows Groq text up to 3800 tokens and skips cooling OpenRouter models when other providers exist', async () => {
  aiRouter.resetRouterCaches();
  aiRouter.registerProviderKeys('groq', ['gsk_cap_test_111111111111']);
  aiRouter.registerProviderKeys('openrouter', ['sk-or-test_222222222222']);

  let groqMaxTokens = 0;
  const openRouterCalls = [];
  const mockFetch = async (url, init) => {
    const body = JSON.parse(init.body);
    if (url.includes('api.groq.com')) {
      groqMaxTokens = Math.max(groqMaxTokens, body.max_tokens || 0);
      return new Response('{"error":{"message":"rate limit per day exceeded"}}', { status: 429 });
    }
    if (url.includes('openrouter.ai')) {
      openRouterCalls.push(body.model);
      return new Response(JSON.stringify({ choices: [{ message: { content: '{"ok":true}' } }] }), { status: 200 });
    }
    return new Response('err', { status: 500 });
  };

  // Cool down the first OpenRouter text model
  aiRouter.markProviderModelCooldown('openrouter', 'nvidia/nemotron-3.5-lightning:free', 180000);
  await aiRouter.callAiProvider({ prompt: 'Plan 8 scenes', jsonMode: true, maxOutputTokens: 6144, fetchImpl: mockFetch });

  assert.equal(groqMaxTokens, 3800, 'Groq non-vision cap must allow 3800 tokens for 8-scene blueprints');
  assert.ok(!openRouterCalls.includes('nvidia/nemotron-3.5-lightning:free'), 'cooling OpenRouter model must be skipped on pass 0 when Groq is configured');

  aiRouter.resetRouterCaches();
});

test('handheld yogurt_bowl, bowl contact shadow, and backdrop tree z-clamping work cleanly', () => {
  const esbuild = require('esbuild');
  const dc = require('../world3d-director-compiler');
  const charSrc = fs.readFileSync(path.join(__dirname, '..', 'remotion', 'world3d', 'StylizedCharacter3D.jsx'), 'utf8');
  assert.ok(charSrc.includes("case 'yogurt_bowl':") || charSrc.includes("effectiveHeld === 'yogurt_bowl'"), 'StylizedCharacter3D must render handheld yogurt_bowl');

  for (const fname of ['StylizedCharacter3D.jsx', 'StoryKit3D.jsx']) {
    const file = path.join(__dirname, '..', 'remotion', 'world3d', fname);
    const out = esbuild.buildSync({ entryPoints: [file], bundle: false, format: 'esm', loader: { '.jsx': 'jsx', '.js': 'js' }, write: false });
    assert.ok(out.outputFiles.length > 0 && out.outputFiles[0].text.length > 200, `${fname} must compile via esbuild`);
  }

  const bp = {
    era: '13th_century_anatolia',
    isHistorical: true,
    cast: { HODJA: { outfit: 'scholar_robe', headwear: 'turban' } },
    scenes: [
      {
        sceneIndex: 0,
        setting: 'lake_shore',
        actors: [{ castId: 'HODJA', x: 0, z: 0, pose: 'neutral', heldItem: 'none' }],
        props: [{ id: 'tree_pine', slot: 'far_left', surface: 'ground', z: 0.92 }]
      }
    ]
  };
  const out = dc.applyDirectorCorrections(bp, {
    overall_score: 7,
    scenes: [
      {
        sceneIndex: 0,
        score: 7,
        defects: [],
        fixes: [{ op: 'set_actor_pose', castId: 'HODJA', pose: 'explain', expression: 'happy', heldItem: 'bowl' }]
      }
    ]
  }, { minQaScore: 9, timedScenes: [{ text: 'Hoca elinde yoğurt kasesi tutar.' }] });

  assert.equal(out.blueprint.scenes[0].actors[0].heldItem, 'yogurt_bowl', 'bowl alias must map to handheld yogurt_bowl');
  const tree = out.blueprint.scenes[0].props.find((p) => p.id === 'tree_pine');
  assert.ok(tree && tree.z <= -1.0, `tree_pine must stay behind actors (z <= -1.0), got z=${tree && tree.z}`);
});
