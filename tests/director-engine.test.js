'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');

const sfxSynth = require('../sfx-synthesizer');
const directorEngine = require('../director-engine');

test('sfx-synthesizer generates all 10 valid 16-bit PCM WAV files with non-zero waveforms', () => {
  const tmpDir = path.join(os.tmpdir(), `va_sfx_test_${Date.now()}`);
  const files = sfxSynth.ensureSfxLibrary(tmpDir);
  assert.equal(Object.keys(files).length, 10);
  for (const name of sfxSynth.SFX_CATALOG) {
    const buf = fs.readFileSync(files[name]);
    assert.equal(buf.toString('ascii', 0, 4), 'RIFF', `${name}.wav RIFF header`);
    assert.equal(buf.toString('ascii', 8, 12), 'WAVE', `${name}.wav WAVE header`);
    assert.ok(buf.length > 2000, `${name}.wav has audio data (${buf.length} bytes)`);
    let nonZero = false;
    for (let i = 44; i < buf.length - 1; i += 2) {
      if (buf.readInt16LE(i) !== 0) {
        nonZero = true;
        break;
      }
    }
    assert.equal(nonZero, true, `${name}.wav has audible non-zero samples`);
  }
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test('sanitizeAndEnforceDirectorPlan prevents duplicate adjacent environments, blocks money_rain on science topics, and generates SFX cues', () => {
  const timedScenes = [
    { index: 0, text: 'Can lightning really strike the same place twice?', startFrame: 0, durationFrames: 120, words: [] },
    { index: 1, text: 'Physics says the exact opposite.', startFrame: 120, durationFrames: 120, words: [] },
    { index: 2, text: 'Lightning always takes the path of least resistance.', startFrame: 240, durationFrames: 120, words: [] },
    { index: 3, text: 'Tall skyscrapers get hit over 25 times every single year.', startFrame: 360, durationFrames: 120, words: [] },
    { index: 4, text: 'Next time a storm rolls in, watch the highest tower.', startFrame: 480, durationFrames: 120, words: [] }
  ];

  // Kasıtlı bozuk Gemini çıktısı: Sahne 0 studio_stage, ardışık aynı ortamlar, bilim videosunda money_rain, çoklu aktör
  const messyRaw = {
    scenes: [
      { sceneIndex: 0, environment: 'studio_stage', weatherFx: 'money_rain' },
      { sceneIndex: 1, environment: 'studio_stage', weatherFx: 'money_rain', board: { mode: 'animated_line_chart', title: 'CONDUCTIVITY' } },
      { sceneIndex: 2, environment: 'stormy_skyline', weatherFx: 'lightning_storm' },
      { sceneIndex: 3, environment: 'stormy_skyline', weatherFx: 'lightning_storm', actors: [{ isHost: true }, { isHost: false }, { isHost: false }] },
      { sceneIndex: 4, environment: 'studio_stage', weatherFx: 'money_rain' }
    ]
  };

  const plan = directorEngine.sanitizeAndEnforceDirectorPlan(messyRaw, {
    topic: 'Does lightning ever strike the same place twice?',
    timedScenes,
    hostAccount: 'LOGIC'
  });

  assert.equal(plan.hostAccount, 'LOGIC');
  assert.equal(plan.scenes.length, 5);
  assert.notEqual(plan.scenes[0].environment, 'studio_stage', 'Scene 0 must NEVER start on studio_stage');
  for (let i = 1; i < plan.scenes.length; i++) {
    assert.notEqual(plan.scenes[i].environment, plan.scenes[i - 1].environment, `Scene ${i} must differ from Scene ${i - 1}`);
  }
  assert.equal(plan.scenes.some((s) => s.weatherFx === 'money_rain'), false, 'money_rain must be blocked on non-money topic');
  assert.ok(plan.scenes[3].actors.length === 3);
  const xs = plan.scenes[3].actors.map((a) => a.x);
  assert.ok(Math.abs(xs[1] - xs[0]) >= 280 && Math.abs(xs[2] - xs[1]) >= 280, 'multi-actor horizontal spacing prevents overlap');
  assert.ok(plan.sfxCues.some((c) => c.name === 'thunder'), 'storm scene automatically receives thunder SFX cue');
  assert.ok(plan.sfxCues.some((c) => c.name === 'whoosh' || c.name === 'boom' || c.name === 'swish_up'), 'transitions receive SFX cues');
});

test('sanitizeAndEnforceDirectorPlan allows money_rain when topic explicitly involves money', () => {
  const timedScenes = [
    { index: 0, text: 'What if five million dollars landed in your bank account at 7 AM?', startFrame: 0, durationFrames: 150, words: [] },
    { index: 1, text: 'You refresh your banking app in disbelief.', startFrame: 150, durationFrames: 150, words: [] }
  ];
  const plan = directorEngine.sanitizeAndEnforceDirectorPlan(
    { scenes: [{ sceneIndex: 0, environment: 'bedroom_night', weatherFx: 'money_rain' }] },
    { topic: 'What if $5 million landed in your bank account?', timedScenes, hostAccount: 'COSMOS' }
  );
  assert.equal(plan.scenes[0].weatherFx, 'money_rain');
  assert.equal(plan.hostAccount, 'COSMOS');
});

test('directorEngine exposes complete 16 worlds, 24 hero props, and 6 board modes', () => {
  assert.equal(directorEngine.ENVIRONMENT_IDS.length, 16);
  assert.equal(directorEngine.HERO_PROP_IDS.length, 24);
  assert.equal(directorEngine.BOARD_MODES.length, 6);
});
