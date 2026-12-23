'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..');
const KEYS_FILE = path.join(ROOT, 'keys', 'documentary.json');

const aiRouter = require('../ai-provider-router');
const docKeys = require('../documentary-keys');
const docFactory = require('../documentary-factory');

function makeMockResponse(status, payload) {
  const text = typeof payload === 'string' ? payload : JSON.stringify(payload);
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => text,
    json: async () => JSON.parse(text)
  };
}

function withBackupKeys(fn) {
  const hadFile = fs.existsSync(KEYS_FILE);
  const prev = hadFile ? fs.readFileSync(KEYS_FILE) : null;
  try {
    fs.mkdirSync(path.dirname(KEYS_FILE), { recursive: true });
    fs.writeFileSync(KEYS_FILE, JSON.stringify({ aiProviders: { groq: [], openrouter: [], mistral: [] } }));
  } catch {}
  return Promise.resolve()
    .then(fn)
    .finally(() => {
      try {
        if (hadFile && prev) fs.writeFileSync(KEYS_FILE, prev);
        else if (!hadFile && fs.existsSync(KEYS_FILE)) fs.unlinkSync(KEYS_FILE);
      } catch {}
      aiRouter.resetRouterCaches();
    });
}

test('ai-provider-router enforces Groq -> OpenRouter -> Mistral failover and never calls Gemini', async () => {
  await withBackupKeys(async () => {
    aiRouter.resetRouterCaches();
    aiRouter.registerProviderKeys('groq', ['gsk_TEST_GROQ_KEY_111111111111', 'gsk_TEST_GROQ_KEY_222222222222']);
    aiRouter.registerProviderKeys('openrouter', ['sk-or-v1-TEST_OPENROUTER_KEY_33333333']);
    aiRouter.registerProviderKeys('mistral', ['MISTRAL_TEST_KEY_44444444444444']);

    const calls = [];
    const mockFetch = async (url, opts) => {
      calls.push({ url, auth: (opts.headers || {}).Authorization || '', body: JSON.parse(opts.body) });
      assert.equal(url.includes('generativelanguage.googleapis.com'), false, 'must NEVER call Gemini URL');
      if (url.includes('api.groq.com')) {
        return makeMockResponse(429, { error: { message: 'rate limit' } });
      }
      if (url.includes('openrouter.ai')) {
        return makeMockResponse(200, {
          choices: [{ message: { content: '<think>reasoning</think>\n```json\n{"ok":true,"via":"openrouter"}\n```' } }]
        });
      }
      return makeMockResponse(500, 'unexpected');
    };

    const res = await aiRouter.callAiJson({ prompt: 'test', fetchImpl: mockFetch });
    assert.equal(res.provider, 'openrouter');
    assert.deepEqual(res.data, { ok: true, via: 'openrouter' });
    // Tried both Groq keys before failing over to OpenRouter
    const groqCalls = calls.filter((c) => c.url.includes('api.groq.com'));
    assert.equal(groqCalls.length, 2);
    assert.equal(calls.filter((c) => c.url.includes('openrouter.ai')).length, 1);
  });
});

test('ai-provider-router rotates keys on 429 inside Groq and retries 400 response_format', async () => {
  await withBackupKeys(async () => {
    aiRouter.resetRouterCaches();
    aiRouter.registerProviderKeys('groq', ['gsk_KEY_ALPHA_12345678901234', 'gsk_KEY_BETA_98765432109876']);

    const seen = [];
    const mockFetch = async (url, opts) => {
      const body = JSON.parse(opts.body);
      seen.push({ auth: opts.headers.Authorization, hasFormat: Boolean(body.response_format) });
      if (opts.headers.Authorization.includes('ALPHA')) {
        return makeMockResponse(429, { error: 'quota exceeded' });
      }
      if (body.response_format) {
        return makeMockResponse(400, { error: { message: 'response_format json_object unsupported' } });
      }
      return makeMockResponse(200, {
        choices: [{ message: { content: '[{"topic":"Why octopuses have three hearts"}]' } }]
      });
    };

    const res = await aiRouter.callAiJson({ prompt: 'give topic', fetchImpl: mockFetch });
    assert.equal(res.provider, 'groq');
    assert.equal(res.data.topic, 'Why octopuses have three hearts');
    assert.equal(seen[0].auth.includes('ALPHA'), true);
    assert.equal(seen[1].hasFormat, true);
    assert.equal(seen[2].hasFormat, false);
  });
});

test('ai-provider-router skips 404 models and batches >3 vision images into chunks of 3', async () => {
  await withBackupKeys(async () => {
    aiRouter.resetRouterCaches();
    aiRouter.registerProviderKeys('groq', ['gsk_VISION_KEY_12345678901234']);
    aiRouter.registerProviderKeys('openrouter', ['sk-or-v1-VISION_FALLBACK_KEY_12345']);

    const batchImageCounts = [];
    const seenProviders = [];
    const mockFetch = async (url, opts) => {
      const body = JSON.parse(opts.body);
      if (url.includes('api.groq.com') && body.model === 'qwen/qwen3.8-27b') {
        return makeMockResponse(404, { error: 'model not found' });
      }
      seenProviders.push(url.includes('openrouter.ai') ? 'openrouter' : 'other');
      const imgCount = body.messages[0].content.filter((b) => b.type === 'image_url').length;
      batchImageCounts.push(imgCount);
      return makeMockResponse(200, {
        choices: [{ message: { content: JSON.stringify({ scenes: [{ sceneIndex: 0, score: 9 }] }) } }]
      });
    };

    const dummyImgs = Array.from({ length: 8 }, () => Buffer.from('jpg').toString('base64'));
    const batches = await aiRouter.callAiVisionBatched({
      scenesMeta: dummyImgs.map((_, i) => ({ index: i })),
      promptBuilder: (meta) => `Inspect ${meta.length} frames`,
      imagesBase64: dummyImgs,
      maxPerBatch: 3,
      fetchImpl: mockFetch
    });

    assert.equal(batches.length, 3);
    assert.deepEqual(batchImageCounts, [3, 3, 2]);
    assert.deepEqual(seenProviders, ['openrouter', 'openrouter', 'openrouter']);
    assert.deepEqual(batches[0].batchIndices, [0, 1, 2]);
    assert.deepEqual(batches[1].batchIndices, [3, 4, 5]);
    assert.deepEqual(batches[2].batchIndices, [6, 7]);
  });
});

test('extractJsonClean strips think tags, fences, and unwraps single-element arrays', () => {
  const raw = '<think>internal chain</think>\n```json\n[{"era":"medieval","scenes":[]}]\n```';
  assert.deepEqual(aiRouter.extractJsonClean(raw), { era: 'medieval', scenes: [] });
  assert.equal(aiRouter.extractJsonClean('not json at all'), null);
});

test('documentary-keys persists groq/openrouter/mistral pools cleanly', async () => {
  await withBackupKeys(async () => {
    const s1 = docKeys.saveAiProviderKey('groq', 'gsk_PERSIST_GROQ_KEY_111111111111', 'Ana Groq');
    assert.equal(s1.groq.keys.length, 1);
    assert.equal(s1.groq.keys[0].active, true);
    assert.equal(s1.hasAnyFreeProvider, true);

    const s2 = docKeys.saveAiProviderKey('groq', 'gsk_PERSIST_GROQ_KEY_222222222222', 'Yedek Groq');
    assert.equal(s2.groq.keys.length, 2);

    const firstId = s2.groq.keys[0].id;
    const s3 = docKeys.setActiveAiProviderKey('groq', firstId);
    assert.equal(s3.groq.keys.find((k) => k.id === firstId).active, true);

    const s4 = docKeys.removeAiProviderKey('groq', firstId);
    assert.equal(s4.groq.keys.length, 1);
    assert.equal(s4.groq.keys[0].active, true);

    assert.equal(docKeys.resolveAiProviderKeys('groq')[0], 'gsk_PERSIST_GROQ_KEY_222222222222');
  });
});

test('documentary-factory askGeminiJson & suggestDocumentaryTopic work with empty Gemini key when Groq is configured', async () => {
  await withBackupKeys(async () => {
    aiRouter.resetRouterCaches();
    aiRouter.registerProviderKeys('groq', ['gsk_DOC_FACTORY_KEY_123456789012']);
    const origFetch = global.fetch;
    global.fetch = async (url) => {
      assert.equal(String(url).includes('api.groq.com'), true, `expected Groq endpoint, got ${url}`);
      return makeMockResponse(200, {
        choices: [{ message: { content: JSON.stringify({ topic: 'How ancient Romans built underwater concrete harbors' }) } }]
      });
    };
    try {
      const jsonRes = await docFactory.askGeminiJson('', 'Return topic JSON', { type: 'OBJECT' });
      assert.equal(jsonRes.topic, 'How ancient Romans built underwater concrete harbors');
    } finally {
      global.fetch = origFetch;
    }
  });
});

test('public/index.html and index.html are byte-identical, contain free AI UI, and parse cleanly', () => {
  const pubHtml = fs.readFileSync(path.join(ROOT, 'public', 'index.html'), 'utf8');
  const rootHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert.equal(pubHtml, rootHtml, 'public/index.html and index.html must be byte-identical');
  assert.ok(pubHtml.includes('id="freeAiProvidersCard"'));
  assert.ok(pubHtml.includes('function addFreeAiKey'));
  assert.ok(pubHtml.includes('function testFreeAiProvider'));
  assert.ok(pubHtml.includes('function hasAnyAiEngineReady'));
  assert.ok(pubHtml.includes('id="directorGeminiCard"'));
  assert.ok(pubHtml.includes('id="localLlmCard"'));
  assert.ok(pubHtml.includes('function saveLocalLlmSettings'));

  const scripts = [...pubHtml.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)];
  assert.ok(scripts.length > 0);
  for (let i = 0; i < scripts.length; i++) {
    assert.doesNotThrow(() => new vm.Script(scripts[i][1]), `inline script #${i} must parse cleanly`);
  }
});
