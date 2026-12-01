const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { brandProfile, narrationForBrand, copyVoiceSettings, EPOCH_VOICE_ID, THERAPY_VOICE_ID } = require('../config/brandProfiles');
const { normalizeScenes, refineScript, voicePlan, buildPrompt } = require('../script-refine');

const FIVE = [
  'In 1961 a quiet lab asked ordinary people to obey a stranger.',
  'They were told the shocks were real... and most of them stayed.',
  'A man in a gray coat kept saying the test required it. Why?',
  'The room did not stop him. The white coat did!',
  'The lesson was not the machine. It was how fast obedience sounds reasonable.'
];

function withVoiceEnv(fn) {
  const saved = {
    ELEVENLABS_EPOCH_VOICE_ID: process.env.ELEVENLABS_EPOCH_VOICE_ID,
    ELEVENLABS_THERAPY_VOICE_ID: process.env.ELEVENLABS_THERAPY_VOICE_ID,
    ELEVENLABS_CHAOS_VOICE_ID: process.env.ELEVENLABS_CHAOS_VOICE_ID,
    ELEVENLABS_VOICE_ID: process.env.ELEVENLABS_VOICE_ID,
    ELEVENLABS_MODEL_ID: process.env.ELEVENLABS_MODEL_ID,
    BRAND_VOICES_FILE: process.env.BRAND_VOICES_FILE
  };
  process.env.BRAND_VOICES_FILE = path.join(os.tmpdir(), `brand-voices-missing-${process.pid}.json`);
  return Promise.resolve()
    .then(fn)
    .finally(() => {
      for (const key of Object.keys(saved)) {
        if (saved[key] == null) delete process.env[key];
        else process.env[key] = saved[key];
      }
    });
}

test('brand voice settings stay on the requested Pro values', () => {
  const epoch = brandProfile('umut');
  const therapy = brandProfile('terapi');
  const chaos = brandProfile('kaos');
  assert.equal(epoch.id, 'epoch');
  assert.equal(therapy.id, 'therapy');
  assert.equal(chaos.id, 'chaos');
  assert.deepEqual(epoch.voiceSettings, {
    stability: 0.65,
    similarity_boost: 0.80,
    style: 0.35,
    use_speaker_boost: true,
    speed: 0.94
  });
  assert.equal(therapy.voiceSettings.speed, 1);
  assert.equal(chaos.voiceSettings.stability, 0.32);
  assert.equal(chaos.voiceSettings.style, 0.75);
  assert.equal(chaos.voiceSettings.speed, 1.08);
  assert.match(chaos.geminiInstruction, /Tam 5 sahne/);
  assert.match(chaos.geminiInstruction, /\?/);
  assert.match(epoch.geminiInstruction, /psikoloji ekleme/);
  assert.match(epoch.geminiInstruction, /masala çevirme/);
  assert.match(epoch.geminiInstruction, /düz kelimelerle/);
});

test('brand voice id prefers the brand variable and falls back to the shared one', () => withVoiceEnv(() => {
  process.env.ELEVENLABS_CHAOS_VOICE_ID = 'chaosvoice1234567890';
  process.env.ELEVENLABS_VOICE_ID = 'sharedvoice123456789';
  assert.equal(brandProfile('chaos').voiceId, 'chaosvoice1234567890');
  delete process.env.ELEVENLABS_CHAOS_VOICE_ID;
  assert.equal(brandProfile('chaos').voiceId, 'sharedvoice123456789');
  delete process.env.ELEVENLABS_VOICE_ID;
  assert.equal(brandProfile('chaos').voiceId, '');
}));

test('model stays multilingual unless eleven_v3 is asked', () => withVoiceEnv(() => {
  process.env.ELEVENLABS_MODEL_ID = 'eleven_multilingual_v2';
  assert.equal(brandProfile('epoch').modelId, 'eleven_multilingual_v2');
  assert.equal(brandProfile('epoch', { modelId: 'eleven_v3' }).modelId, 'eleven_v3');
  assert.equal(narrationForBrand('epoch', 'eleven_v3').modelId, 'eleven_v3');
  assert.equal(narrationForBrand('epoch').modelId, 'eleven_multilingual_v2');
  assert.throws(() => brandProfile('epoch', { modelId: 'eleven_turbo' }), /eleven_v3/);
}));

test('five scenes keep punctuation and join into one spoken text', () => {
  const packed = normalizeScenes({ scenes: FIVE });
  assert.equal(packed.scenes.length, 5);
  assert.match(packed.text, /real\.\.\./);
  assert.match(packed.text, /Why\?/);
  assert.match(packed.text, /did!/);
  assert.throws(() => normalizeScenes({ scenes: FIVE.slice(0, 4) }), /5 sahne/);
});

test('refine uses the brand instruction and does not call the network', async () => {
  let seen = '';
  const result = await refineScript({
    brand: 'therapy',
    draftText: 'Deneklere şokun gerçek olduğu söylendi. Çoğu devam etti.',
    apiKey: 'test-key'
  }, {
    ask: async (key, prompt) => {
      seen = prompt;
      assert.equal(key, 'test-key');
      return { scenes: FIVE };
    }
  });
  assert.equal(result.brand, 'therapy');
  assert.equal(result.scenes.length, 5);
  assert.equal(result.text, FIVE.join(' '));
  assert.match(seen, /öğretici/);
  const prompt = buildPrompt(brandProfile('epoch'), 'çocuk kuma gömüldü', { name: 'Jane Doe', date: '2014', place: 'Brazil' });
  assert.match(prompt, /Jane Doe/);
  assert.match(prompt, /2014/);
  assert.match(prompt, /isim veya tarih uydurma/);
  assert.doesNotMatch(prompt, /Konu notu/);
  const noted = buildPrompt(brandProfile('therapy'), 'draft text here', { name: 'A', date: '', place: '', note: 'A short subject note.' });
  assert.match(noted, /kopyalama/);
  assert.match(noted, /short subject/);
});

test('brand narration keeps chaos delivery settings for the wikipedia draft', () => withVoiceEnv(() => {
  process.env.ELEVENLABS_CHAOS_VOICE_ID = 'chaosvoice1234567890';
  const narration = narrationForBrand('kaos');
  assert.equal(narration.narrator, 'chaosvoice1234567890');
  assert.equal(narration.voiceSettings.style, 0.75);
  assert.equal(narration.voiceSettings.speed, 1.08);
  assert.equal(copyVoiceSettings({ stability: 'no' }), null);
  delete process.env.ELEVENLABS_EPOCH_VOICE_ID;
  delete process.env.ELEVENLABS_THERAPY_VOICE_ID;
  delete process.env.ELEVENLABS_VOICE_ID;
  assert.equal(narrationForBrand('epoch').narrator, EPOCH_VOICE_ID);
  assert.equal(narrationForBrand('therapy').narrator, THERAPY_VOICE_ID);
  process.env.ELEVENLABS_VOICE_ID = 'sharedvoice123456789';
  assert.equal(narrationForBrand('therapy').narrator, THERAPY_VOICE_ID);
  process.env.ELEVENLABS_EPOCH_VOICE_ID = 'epochoverride12345678';
  process.env.ELEVENLABS_THERAPY_VOICE_ID = 'therapyoverride123456';
  assert.equal(narrationForBrand('epoch').narrator, 'epochoverride12345678');
  assert.equal(narrationForBrand('therapy').narrator, 'therapyoverride123456');
}));

test('voice plan carries the brand settings and refuses a missing voice', () => withVoiceEnv(async () => {
  process.env.ELEVENLABS_THERAPY_VOICE_ID = 'therapyvoice12345678';
  process.env.ELEVENLABS_MODEL_ID = 'eleven_multilingual_v2';
  const plan = voicePlan({ brand: 'therapy', scenes: FIVE });
  assert.equal(plan.voiceId, 'therapyvoice12345678');
  assert.equal(plan.modelId, 'eleven_multilingual_v2');
  assert.equal(plan.voiceSettings.similarity_boost, 0.8);
  assert.equal(plan.voiceSettings.use_speaker_boost, true);
  delete process.env.ELEVENLABS_EPOCH_VOICE_ID;
  delete process.env.ELEVENLABS_VOICE_ID;
  assert.equal(voicePlan({ brand: 'epoch', scenes: FIVE }).voiceId, EPOCH_VOICE_ID);
  delete process.env.ELEVENLABS_THERAPY_VOICE_ID;
  delete process.env.ELEVENLABS_VOICE_ID;
  assert.equal(voicePlan({ brand: 'therapy', scenes: FIVE }).voiceId, THERAPY_VOICE_ID);
  delete process.env.ELEVENLABS_CHAOS_VOICE_ID;
  assert.throws(() => voicePlan({ brand: 'chaos', scenes: FIVE }), /ELEVENLABS_CHAOS_VOICE_ID/);
}));

test('a saved channel voice beats the builtin and the shared voice', () => withVoiceEnv(() => {
  const file = path.join(os.tmpdir(), `brand-voices-test-${process.pid}.json`);
  fs.writeFileSync(file, JSON.stringify({
    therapy: 'savedtherapy12345678',
    chaos: 'savedchaos1234567890'
  }));
  process.env.BRAND_VOICES_FILE = file;
  delete process.env.ELEVENLABS_THERAPY_VOICE_ID;
  delete process.env.ELEVENLABS_CHAOS_VOICE_ID;
  process.env.ELEVENLABS_VOICE_ID = 'sharedvoice123456789';
  assert.equal(narrationForBrand('therapy').narrator, 'savedtherapy12345678');
  assert.equal(narrationForBrand('kaos').narrator, 'savedchaos1234567890');
  process.env.ELEVENLABS_THERAPY_VOICE_ID = 'therapyoverride123456';
  assert.equal(narrationForBrand('therapy').narrator, 'therapyoverride123456');
  fs.rmSync(file, { force: true });
}));
