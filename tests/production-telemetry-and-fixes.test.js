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
