'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..');
const {
  brandVoiceId,
  narrationForBrand,
  readSavedVoices,
  writeSavedVoice
} = require(path.join(ROOT, 'config', 'brandProfiles'));

test('Therapy and Chaos custom ElevenLabs voice IDs save persistently and resolve immediately', () => {
  const prev = {
    BRAND_VOICES_FILE: process.env.BRAND_VOICES_FILE,
    ELEVENLABS_THERAPY_VOICE_ID: process.env.ELEVENLABS_THERAPY_VOICE_ID,
    ELEVENLABS_CHAOS_VOICE_ID: process.env.ELEVENLABS_CHAOS_VOICE_ID,
    ELEVENLABS_VOICE_ID: process.env.ELEVENLABS_VOICE_ID
  };
  const tmpFile = path.join(os.tmpdir(), `brand-voices-tc-${process.pid}-${Date.now()}.json`);
  try {
    process.env.BRAND_VOICES_FILE = tmpFile;
    delete process.env.ELEVENLABS_THERAPY_VOICE_ID;
    delete process.env.ELEVENLABS_CHAOS_VOICE_ID;
    process.env.ELEVENLABS_VOICE_ID = 'sharedfallback123456';

    const therapyCustomId = 'AbCdEfGhIj1234567890';
    const chaosCustomId = 'ZyXwVuTsRq0987654321';

    writeSavedVoice('therapy', therapyCustomId);
    writeSavedVoice('chaos', chaosCustomId);

    const saved = readSavedVoices();
    assert.equal(saved.therapy, therapyCustomId);
    assert.equal(saved.chaos, chaosCustomId);
    assert.equal(brandVoiceId('therapy'), therapyCustomId);
    assert.equal(brandVoiceId('chaos'), chaosCustomId);
    assert.equal(narrationForBrand('therapy').narrator, therapyCustomId);
    assert.equal(narrationForBrand('chaos').narrator, chaosCustomId);

    // Reject invalid / too-short voice IDs
    assert.throws(() => writeSavedVoice('therapy', 'short'), /10-40/);
    assert.throws(() => writeSavedVoice('chaos', 'bad id with spaces!'), /10-40/);
  } finally {
    fs.rmSync(tmpFile, { force: true });
    for (const [k, v] of Object.entries(prev)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }
});

test('local-downloader exposes GET and POST /api/brand-voices for epoch, therapy, and chaos', () => {
  const src = fs.readFileSync(path.join(ROOT, 'local-downloader.js'), 'utf8');
  assert.ok(src.includes("app.get('/api/brand-voices'"), 'GET /api/brand-voices route exists');
  assert.ok(src.includes("app.post('/api/brand-voices'"), 'POST /api/brand-voices route exists');
  assert.ok(src.includes("['epoch', 'therapy', 'chaos'].forEach"), 'snapshot covers epoch, therapy, and chaos');
  assert.ok(src.includes('savedVoiceId:') && src.includes('envOverride:'), 'snapshot includes savedVoiceId and envOverride metadata');
});

test('Studio UI exposes Therapy Lab & Chaos Lab ElevenLabs voice switcher + custom ID save card in synced HTML with valid JS', () => {
  const rootHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const pubHtml = fs.readFileSync(path.join(ROOT, 'public', 'index.html'), 'utf8');
  assert.equal(rootHtml, pubHtml, 'index.html and public/index.html are identically synced');

  // Verify UI container & cards exist on page-reel
  assert.ok(rootHtml.includes('id="reelBrandVoiceCard"'), 'reelBrandVoiceCard exists on Hikâye page');
  assert.ok(rootHtml.includes('id="reelBrandVoiceRows"'), 'reelBrandVoiceRows container exists');
  assert.ok(rootHtml.includes('id="reelBrandVoiceMsg"'), 'reelBrandVoiceMsg status box exists');
  assert.ok(rootHtml.includes('["therapy", "Therapy Lab"]'), 'Therapy Lab voice card wired');
  assert.ok(rootHtml.includes('["chaos", "Chaos Lab"]'), 'Chaos Lab voice card wired');
  assert.ok(rootHtml.includes("previewBrandVoice('") && rootHtml.includes("saveBrandVoice('"), 'preview and save buttons wired');
  assert.ok(rootHtml.includes("if (page === 'reel') { showReelStep(reelStep); loadBrandVoices(); }"), 'page-reel loads saved brand voices');

  // Verify inline script syntax is 100% valid
  const scriptMatches = [...rootHtml.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.ok(scriptMatches.length > 0, 'inline script block exists');
  for (const m of scriptMatches) {
    new vm.Script(m[1]);
  }
});
