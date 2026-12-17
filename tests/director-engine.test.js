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

test('normalizeCastCharacter maps invalid Gemini enums and wall-white skin colors to valid FrontCartoonPuppet traits', () => {
  const messy = directorEngine.normalizeCastCharacter({
    name: 'Friend',
    hairStyle: 'messy',
    outfit: 'formal',
    glasses: true,
    facialHair: 'clean_shaven',
    skinColor: '#F4F6EE',
  }, 1);
  assert.equal(messy.hairStyle, 'curly');
  assert.equal(messy.outfit, 'suit');
  assert.equal(messy.glasses, 'round');
  assert.equal(messy.facialHair, 'none');
  assert.notEqual(messy.skinColor.toUpperCase(), '#F4F6EE');

  const slicked = directorEngine.normalizeCastCharacter({
    hairStyle: 'slicked',
    outfit: 'casual',
    glasses: 'false',
  }, 2);
  assert.equal(slicked.hairStyle, 'short');
  assert.ok(['hoodie', 'jacket'].includes(slicked.outfit));
  assert.equal(slicked.glasses, 'none');

  const longCurly = directorEngine.normalizeCastCharacter({
    hairStyle: 'long_curly',
  }, 3);
  assert.equal(longCurly.hairStyle, 'curly');
});

test('pickPaletteForVideo produces distinct studio wall colors across different long topics', () => {
  const p1 = directorEngine.pickPaletteForVideo('Saying why did you do that makes people build walls instantly.');
  const p2 = directorEngine.pickPaletteForVideo('Why astronauts cannot feel gravity inside an orbiting space station.');
  const p3 = directorEngine.pickPaletteForVideo('How ancient Roman concrete actually heals its own cracks over centuries.');
  const p4 = directorEngine.pickPaletteForVideo('What if you woke up tomorrow morning unable to tell a single lie?');
  const uniqueWalls = new Set([p1.wall, p2.wall, p3.wall, p4.wall]);
  assert.ok(uniqueWalls.size >= 2, `Expected distinct studio walls, got: ${[p1.wall, p2.wall, p3.wall, p4.wall].join(', ')}`);
});

test('sanitizeAndEnforceDirectorPlan deduplicates topBanner/board.badge and lightbulb_idea/eureka_bulb', () => {
  const rawPlan = {
    hostAccount: 'SIGNAL',
    castMap: {
      SIGNAL_HOST: { role: 'host', skinColor: '#F2C19E', hairStyle: 'short', outfit: 'hoodie' },
      SPEAKER_B: { role: 'friend', hairStyle: 'messy', outfit: 'formal', glasses: true, skinColor: '#F4F6EE' },
    },
    scenes: [
      {
        sceneIndex: 0,
        environment: 'studio_stage',
        board: { mode: 'headline_question', badge: 'COMMENT', title: 'Why did you do that?' },
        heroProp: { id: 'lightbulb_idea', x: 820, y: 485, scale: 0.9, label: 'CURIOSITY' },
        overlays: {
          topBanner: 'COMMENT BELOW',
          comicBurst: 'SPARK!',
          statCallout: '0% BLAME',
        },
        actors: [
          {
            characterId: 'SIGNAL_HOST',
            x: 340,
            y: 1320,
            pose: 'idea_point',
            expression: 'curious',
            emote: 'eureka_bulb',
            speech: 'Instead of why, ask what.',
          },
          {
            characterId: 'SPEAKER_B',
            x: 740,
            y: 1320,
            pose: 'defensive_arms',
            expression: 'worried',
            speech: 'I felt attacked immediately.',
          },
        ],
      },
    ],
  };

  const out = directorEngine.sanitizeAndEnforceDirectorPlan(rawPlan, {
    topic: 'Saying why did you do that makes people build walls instantly.',
    timedScenes: [{ sceneIndex: 0, startSec: 0, endSec: 4.5, spokenText: 'Saying why did you do that makes people build walls instantly.' }],
    hostAccount: 'SIGNAL',
  });

  const s0 = out.scenes[0];
  assert.ok(s0.board, 'Expected board to be kept for studio_stage');
  assert.equal(s0.board.badge, '');
  assert.equal(s0.actors[0].emote, 'none');
  assert.equal(out.castMap.SPEAKER_B.hairStyle, 'curly');
  assert.equal(out.castMap.SPEAKER_B.outfit, 'suit');
  assert.notEqual(out.castMap.SPEAKER_B.skinColor.toUpperCase(), '#F4F6EE');
});
