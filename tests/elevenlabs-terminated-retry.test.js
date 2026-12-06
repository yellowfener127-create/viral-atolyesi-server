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
