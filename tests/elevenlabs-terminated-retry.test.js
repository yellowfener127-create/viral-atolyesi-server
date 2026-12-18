'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const eleven = require(path.join(__dirname, '..', 'elevenlabs-hook'));

test('checkElevenCredits retries on transient terminated error and never crashes documentary on transient network drop', async () => {
  const origFetch = global.fetch;
  let calls = 0;
  try {
    global.fetch = async () => {
      calls++;
      if (calls === 1) throw new TypeError('terminated');
      return {
        ok: true,
        status: 200,
        json: async () => ({ character_limit: 50000, character_count: 1000 })
      };
    };
    await eleven.checkElevenCredits('fake-key-1234', 200);
    assert.equal(calls, 2, 'checkElevenCredits retried after terminated and succeeded');

    // Even if all 3 pre-flight credit checks drop with terminated, do not abort production
    let dropCalls = 0;
    global.fetch = async () => {
      dropCalls++;
      throw new TypeError('terminated');
    };
    await eleven.checkElevenCredits('fake-key-1234', 200);
    assert.equal(dropCalls, 3, 'checkElevenCredits attempted 3 times before safely continuing');

    // 401 invalid key must still reject immediately
    global.fetch = async () => ({ ok: false, status: 401, json: async () => ({}) });
    await assert.rejects(() => eleven.checkElevenCredits('bad-key-1234', 200), /geçersiz/);
  } finally {
    global.fetch = origFetch;
  }
});

test('synthesizeSpeechAligned retries when res.json() stream drops with TypeError terminated', async () => {
  const origFetch = global.fetch;
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'va-el-retry-'));
  let calls = 0;
  try {
    const fakeMp3 = Buffer.alloc(256, 0x55).toString('base64');
    global.fetch = async () => {
      calls++;
      if (calls === 1) {
        // HTTP 200 arrives, then stream terminates mid-body during res.json()!
        return {
          ok: true,
          status: 200,
          json: async () => {
            throw new TypeError('terminated');
          }
        };
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({
          audio_base64: fakeMp3,
          alignment: {
            characters: ['H', 'i'],
            character_start_times_seconds: [0.0, 0.1],
            character_end_times_seconds: [0.1, 0.25]
          }
        })
      };
    };

    const res = await eleven.synthesizeSpeechAligned({
      text: 'Hi',
      voiceId: 'HzpAee5YG5VpNulBPM3I',
      apiKey: 'fake-key-1234',
      outDir: tmpDir,
      fileName: 'scene1.mp3',
      modelId: 'eleven_v3',
      cache: false
    });
    assert.equal(calls, 2, 'retried after mid-stream terminated error');
    assert.ok(fs.existsSync(res.filePath), 'audio file written after retry');
  } finally {
    global.fetch = origFetch;
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('checkElevenCredits & synthesizeSpeechAligned rotate across ElevenLabs key pool on low quota', async () => {
  const origFetch = global.fetch;
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'va-el-pool-'));
  try {
    global.fetch = async (url, opts) => {
      const key = opts && opts.headers && opts.headers['xi-api-key'];
      if (String(url).includes('/user/subscription')) {
        if (key === 'sk_exhausted_key_111111111111') {
          return { ok: true, status: 200, json: async () => ({ character_limit: 10000, character_count: 9950 }) };
        }
        return { ok: true, status: 200, json: async () => ({ character_limit: 10000, character_count: 100 }) };
      }
      if (key === 'sk_exhausted_key_111111111111') {
        return { ok: false, status: 401, text: async () => JSON.stringify({ detail: { status: 'quota_exceeded', message: 'Insufficient credits' } }) };
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({
          audio_base64: Buffer.alloc(256, 0x55).toString('base64'),
          alignment: {
            characters: ['O', 'k'],
            character_start_times_seconds: [0.0, 0.1],
            character_end_times_seconds: [0.1, 0.2]
          }
        })
      };
    };

    const picked = await eleven.checkElevenCredits([
      'sk_exhausted_key_111111111111',
      'sk_fresh_backup_key_2222222222'
    ], 500);
    assert.equal(picked.apiKey, 'sk_fresh_backup_key_2222222222');

    const speech = await eleven.synthesizeSpeechAligned({
      text: 'Ok',
      voiceId: 'JBFqnCBsd6RMkjVDRZzb',
      apiKeys: ['sk_exhausted_key_111111111111', 'sk_fresh_backup_key_2222222222'],
      outDir: tmpDir,
      fileName: 'pool.mp3',
      cache: false
    });
    assert.ok(fs.existsSync(speech.filePath));
  } finally {
    global.fetch = origFetch;
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('fetchElevenVoices and pickDefaultVoiceForNiche resolve distinct premade voices per niche', async () => {
  const origFetch = global.fetch;
  try {
    global.fetch = async (url) => {
      assert.match(String(url), /\/v1\/voices/);
      return {
        ok: true,
        status: 200,
        json: async () => ({
          voices: [
            { voice_id: 'JBFqnCBsd6RMkjVDRZzb', name: 'George', category: 'premade', labels: { accent: 'british' } },
            { voice_id: 'TxGEqnHWrfWFTfGW9XjX', name: 'Josh', category: 'premade', labels: { accent: 'american' } },
            { voice_id: '21m00Tcm4TlvDq8ikWAM', name: 'Rachel', category: 'premade', labels: { gender: 'female' } },
            { voice_id: 'N2lVS1w4EtoT3dr4eOWO', name: 'Callum', category: 'premade', labels: { accent: 'transatlantic' } },
            { voice_id: 'nPczCjzI2devNBz1zQrb', name: 'Brian', category: 'premade', labels: { accent: 'american' } }
          ]
        })
      };
    };

    const voices = await eleven.fetchElevenVoices(['sk_test_voices_key_1234567890'], { refresh: true });
    assert.equal(voices.length, 5);
    assert.equal(eleven.pickDefaultVoiceForNiche('myths', voices).name, 'George');
    assert.equal(eleven.pickDefaultVoiceForNiche('chaos', voices).name, 'Josh');
    assert.equal(eleven.pickDefaultVoiceForNiche('therapy', voices).name, 'Rachel');
    assert.equal(eleven.pickDefaultVoiceForNiche('origins', voices).name, 'Callum');
    assert.equal(eleven.pickDefaultVoiceForNiche('whatif', voices).name, 'Brian');
  } finally {
    global.fetch = origFetch;
  }
});
