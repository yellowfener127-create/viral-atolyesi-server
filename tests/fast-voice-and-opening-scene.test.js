const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const docConfig = require('../documentary-config');
const voiceTempoPlan = require('../voice-tempo-plan');
const audioPacing = require('../audio-pacing');
const scriptRefine = require('../script-refine');

const ROOT = path.join(__dirname, '..');

test('docConfig enables energetic_fast_voice and voice_tempo_boost by default with clean rollback flags', () => {
  const def = docConfig.loadDocConfig({});
  assert.equal(def.energetic_fast_voice, true);
  assert.equal(def.voice_tempo_boost, 1.08);

  const rolled = docConfig.loadDocConfig({ ENERGETIC_FAST_VOICE: '0', VOICE_TEMPO_BOOST: '1.0' });
  assert.equal(rolled.energetic_fast_voice, false);
  assert.equal(rolled.voice_tempo_boost, 1.0);
});

test('voice-tempo-plan delivers excited, fast, hyperactive pacing with minimal pauses and zero gloomy tags across all channels', async () => {
  const scenes = [
    { narration: 'Archaeologists found 3,000-year-old honey in ancient tombs, and it was still edible.' },
    { narration: 'Pure honey holds almost no free moisture, making it impossible for bacteria to survive.' },
    { narration: 'Wait... bees fan nectar dry and add natural enzymes that keep honey gently acidic!' },
    { narration: 'Together, simple chemistry creates one of nature’s most enduring preservatives.' },
    { narration: 'Sometimes the quietest natural formulas outlast everything humans try to engineer.' }
  ];

  const bannedSlowTags = new Set([
    'slowly', 'sighs', 'whispers', 'quietly', 'calm', 'serious', 'dramatic', 'reflective', 'thoughtful', 'pauses', 'short pause', 'long pause'
  ]);

  for (const ch of ['epoch', 'therapy', 'chaos']) {
    const plan = await voiceTempoPlan.generateVoiceTempoPlan({
      topic: '3,000-year-old honey',
      scenes,
      channel: ch,
      lang: 'en'
    });
    assert.equal(plan.segments.length, 5);
    assert.ok(plan.speed_range.min >= 1.10, `${ch} min speed stays fast (${plan.speed_range.min})`);
    assert.ok(plan.speed_range.max <= 1.20, `${ch} max speed within ElevenLabs limit (${plan.speed_range.max})`);
    for (const seg of plan.segments) {
      assert.equal(seg.elevenlabs_v3.stability, 0.0, `${ch} uses Creative stability 0.0`);
      assert.ok(seg.elevenlabs_v3.style >= 0.68, `${ch} style stays lively (${seg.elevenlabs_v3.style})`);
      assert.ok(seg.pause_before_sec <= 0.05, `${ch} pause_before minimal (${seg.pause_before_sec})`);
      assert.ok(seg.pause_after_sec <= 0.06, `${ch} pause_after minimal (${seg.pause_after_sec})`);
      for (const tag of seg.v3_audio_tags) {
        assert.ok(!bannedSlowTags.has(tag), `${ch} never emits slow/gloomy tag [${tag}]`);
      }
      assert.ok(!/\[(slowly|sighs|whispers|pauses|short pause|long pause|calm|serious)\]/i.test(seg.v3_tagged_text));
    }
  }

  // resolveSceneTtsDelivery upgrades gloomy tags and enforces energetic speed while keeping 100% words
  const gloomyPlan = {
    segments: [{
      index: 0,
      emotion_tone: 'dramatic_serious',
      pacing_mode: 'slow_emphasis',
      speed: 0.88,
      v3_audio_tags: ['serious', 'slowly'],
      v3_tagged_text: '[serious] [slowly] Pure honey never spoils inside sealed tombs.',
      elevenlabs_v3: { stability: 0.5, style: 0.35, speed: 0.88 }
    }]
  };
  const delivery = voiceTempoPlan.resolveSceneTtsDelivery(
    gloomyPlan,
    0,
    { speed: 0.94, stability: 0.65, style: 0.35, similarity_boost: 0.8 },
    { modelId: 'eleven_v3', fallbackText: 'Pure honey never spoils inside sealed tombs.', energetic: true }
  );
  assert.ok(delivery.voiceSettings.speed >= 1.12, `energetic delivery boosts slow speed (${delivery.voiceSettings.speed})`);
  assert.equal(delivery.voiceSettings.stability, 0.0);
  assert.ok(delivery.voiceSettings.style >= 0.72);
  assert.match(delivery.text, /\[excited\]/);
  assert.doesNotMatch(delivery.text, /\[(serious|slowly)\]/i);
  assert.equal(voiceTempoPlan.stripV3AudioTags(delivery.text), 'Pure honey never spoils inside sealed tombs.');
});

test('energetic audio pause compression cuts sentence gaps to <= 0.20s while preserving all words and QC gates', () => {
  const words = [
    { word: 'Honey', start: 0.0, end: 0.35 },
    { word: 'never', start: 0.38, end: 0.70 },
    { word: 'spoils.', start: 0.72, end: 1.10 },
    // 0.65s inter-sentence silence
    { word: 'Bees', start: 1.75, end: 2.00 },
    { word: 'dry', start: 2.02, end: 2.25 },
    // 0.40s mid-sentence silence
    { word: 'nectar', start: 2.65, end: 3.05 },
    { word: 'fast.', start: 3.08, end: 3.45 }
  ];
  const plan = audioPacing.planPauseCompression(words, 4.70, {
    maxMidGapSec: 0.16,
    targetMidGapSec: 0.07,
    maxSentenceGapSec: 0.20,
    targetSentenceGapSec: 0.09,
    targetTailSec: 0.52
  });
  assert.equal(plan.compressedCount, 2);
  assert.equal(plan.words.length, words.length);
  assert.ok(plan.after.maxSentenceGapSec <= 0.20, `sentence gap shrunk to ${plan.after.maxSentenceGapSec}s`);
  assert.ok(plan.after.maxMidGapSec <= 0.16, `mid gap shrunk to ${plan.after.maxMidGapSec}s`);
  assert.equal(plan.after.pauseMaxOk, true);
  assert.equal(plan.after.tailOk, true);
});

test('scriptRefine locks punchy openingLine as Scene 1 and instructs Gemini to continue from Scene 2', async () => {
  const punchyOpening = 'Archaeologists found 3,000-year-old honey in ancient tombs, and it was still edible.';
  let capturedPrompt = '';
  const res = await scriptRefine.refineScript(
    {
      brand: 'therapy',
      draftText: 'Honey lasts forever because it has almost no moisture and bees add enzymes.',
      openingLine: punchyOpening,
      apiKey: 'fake-key'
    },
    {
      ask: async (_key, prompt) => {
        capturedPrompt = prompt;
        return {
          scenes: [
            'Gemini tried to rewrite scene 1 here.',
            'Pure honey holds almost no free moisture, making it impossible for bacteria to survive.',
            'Bees fan nectar dry with their wings and add natural enzymes that keep honey acidic.',
            'Together, simple chemistry and careful design create one of nature’s strongest preservatives.',
            'Sometimes the quietest natural formulas outlast everything humans try to engineer.'
          ]
        };
      }
    }
  );
  assert.match(capturedPrompt, /SABİT İLK CÜMLE/);
  assert.ok(capturedPrompt.includes(punchyOpening));
  assert.equal(res.scenes.length, 5);
  assert.equal(res.scenes[0], punchyOpening, 'punchy İlk cümle is locked verbatim as scenes[0]');
  assert.equal(res.scenes[1], 'Pure honey holds almost no free moisture, making it impossible for bacteria to survive.');
});

test('Studio UI keeps İlk cümle as Scene 1, removes duplicate Sahne 1 box, and starts scene boxes at Sahne 2', () => {
  const idx = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const pubIdx = fs.readFileSync(path.join(ROOT, 'public', 'index.html'), 'utf8');
  assert.equal(idx, pubIdx, 'index.html and public/index.html remain byte-for-byte synced');

  assert.match(idx, /id="reelOpening"/);
  assert.match(idx, /id="reelOpeningLabel"/);
  assert.doesNotMatch(idx, /id="reelScene1"/, 'duplicate Sahne 1 textarea removed');
  assert.doesNotMatch(idx, /id="reelSceneLabel1"/, 'duplicate Sahne 1 label removed');
  for (let i = 2; i <= 5; i++) {
    assert.match(idx, new RegExp(`id="reelScene${i}"`), `Sahne ${i} textarea exists`);
    assert.match(idx, new RegExp(`id="reelSceneLabel${i}"`), `Sahne ${i} label exists`);
  }
  assert.match(idx, /function getReelSceneBox\(index\)/);
  assert.match(idx, /openingLine:\s*existingOpening/);

  const scriptRegex = /<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi;
  let match;
  let count = 0;
  while ((match = scriptRegex.exec(idx)) !== null) {
    count += 1;
    assert.doesNotThrow(() => new vm.Script(match[1]), `Inline script #${count} compiles cleanly`);
  }
  assert.ok(count > 0);
});
