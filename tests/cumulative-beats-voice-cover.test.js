'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');

const remotionRenderer = require('../remotion-renderer');
const voiceTempoPlan = require('../voice-tempo-plan');
const profileCover = require('../profile-cover');

const ROOT = path.join(__dirname, '..');

test('Cumulative subtitles reveal word-by-word just before speech and lock to a consistent FIXED_SUBTITLE_ANCHOR', () => {
  const anchor = remotionRenderer.FIXED_SUBTITLE_ANCHOR;
  assert.ok(remotionRenderer.PRE_SPEECH_LEAD_FRAMES >= 2 && remotionRenderer.PRE_SPEECH_LEAD_FRAMES <= 8);
  assert.ok(anchor.xMin >= 60);
  assert.ok(1080 - anchor.xMax >= 120, 'subtitle anchor preserves right platform safe margin');
  assert.ok(1920 - anchor.yMax >= 240, 'subtitle anchor preserves bottom platform safe margin without 35% dead void');

  const sb = {
    topic: 'Cold water calms your heart',
    channel: 'therapy',
    lang: 'en',
    blocks: [
      {
        start_sec: 0,
        end_sec: 3.6,
        duration_sec: 3.6,
        narration_excerpt: 'What happens when cold water splashes on your face?',
        text_layers: { body_text: 'What happens when cold water splashes on your face?' },
        emphasis: { highlight_words: ['cold', 'splashes', 'face'] },
        elements: [{ kind: 'character', position: 'left' }]
      }
    ]
  };
  const sceneAudio = [
    {
      duration: 3.6,
      words: [
        { word: 'What', start: 0.0, end: 0.25 },
        { word: 'happens', start: 0.35, end: 0.7 },
        { word: 'when', start: 0.8, end: 1.05 },
        { word: 'cold', start: 1.15, end: 1.45 },
        { word: 'water', start: 1.55, end: 1.9 },
        { word: 'splashes', start: 2.0, end: 2.45 },
        { word: 'on', start: 2.55, end: 2.75 },
        { word: 'your', start: 2.8, end: 3.0 },
        { word: 'face?', start: 3.05, end: 3.5 }
      ]
    }
  ];

  const props = remotionRenderer.buildRemotionProps(sb, { sceneAudio, fps: 30, lang: 'en' });
  assert.deepEqual(props.subtitleAnchor, anchor);
  const blk = props.blocks[0];
  assert.ok(blk.phraseChunks.length >= 2);

  for (const ch of blk.phraseChunks) {
    assert.equal(ch.cumulative, true, 'phrase chunk uses cumulative reveal');
    assert.equal(ch.tokens[0].revealFrame, 0, 'first word appears immediately at chunk start');
    for (let i = 1; i < ch.tokens.length; i++) {
      const prev = ch.tokens[i - 1];
      const cur = ch.tokens[i];
      assert.ok(cur.revealFrame > prev.revealFrame, `word "${cur.word}" reveals strictly after "${prev.word}"`);
      assert.ok(cur.revealFrame <= cur.chunkSpokenFrame, `word "${cur.word}" enters at or before spoken frame (pre-speech lead)`);
    }
  }

  // StoryboardVideo.jsx uses FIXED_SUBTITLE_ANCHOR consistently across all 5 compositions
  const jsx = fs.readFileSync(path.join(ROOT, 'remotion', 'StoryboardVideo.jsx'), 'utf8');
  assert.ok(jsx.includes('export const FIXED_SUBTITLE_ANCHOR ='), 'exports FIXED_SUBTITLE_ANCHOR');
  assert.ok(jsx.includes('if (localFrame < revealAt) return null;'), 'reveals words cumulatively without erasing prior words');
  assert.ok(jsx.includes('{fixedSubtitleEl}'), 'renders single consistent fixed subtitle anchor across all compositions');
});

test('Per-second visualBeats deliver continuous motion, non-repeating motifs, and advancing flow steps every ~1s', () => {
  const sb = {
    topic: 'Cold water dive reflex',
    channel: 'therapy',
    lang: 'en',
    blocks: [
      {
        start_sec: 0,
        end_sec: 4.0,
        duration_sec: 4.0,
        narration_excerpt: 'Cold water hits your face and your vagus nerve slows your heart rate.',
        text_layers: { body_text: 'Cold water hits your face and your vagus nerve slows your heart rate.' },
        emphasis: { highlight_words: ['Cold', 'vagus', 'heart'] },
        elements: [{ kind: 'character', position: 'left' }]
      }
    ]
  };
  const props = remotionRenderer.buildRemotionProps(sb, { fps: 30, lang: 'en' });
  const beats = props.blocks[0].visualBeats;
  assert.ok(Array.isArray(beats) && beats.length >= 4, '4s scene has >= 4 visual beats (~1/sec)');
  assert.equal(beats[0].fromFrame, 0);
  assert.equal(beats[beats.length - 1].toFrame, props.blocks[0].durationInFrames);

  for (let i = 1; i < beats.length; i++) {
    assert.equal(beats[i].fromFrame, beats[i - 1].toFrame, 'beats cover timeline continuously with zero gaps');
    assert.notEqual(beats[i].motif, beats[i - 1].motif, 'consecutive seconds vary their micro-motif');
    assert.notEqual(beats[i].effect, beats[i - 1].effect, 'consecutive seconds vary their kinetic motion effect');
  }
  assert.ok(beats[beats.length - 1].flowStepIndex > beats[0].flowStepIndex, 'metric flow step progresses across scene');

  const jsx = fs.readFileSync(path.join(ROOT, 'remotion', 'StoryboardVideo.jsx'), 'utf8');
  assert.ok(jsx.includes('const VisualBeatOverlay ='), 'VisualBeatOverlay component wired in Remotion');
});

test('resolveSceneTtsDelivery feeds lively, varied ElevenLabs parameters per scene without leaking v3 tags to v2 models', async () => {
  const scenes = [
    { narration: 'Wait — why does cold water calm your heart in seconds?' },
    { narration: 'Your vagus nerve triggers an ancient reflex immediately!' },
    { narration: 'And within 15 seconds, your breathing slows down and your mind settles.' }
  ];
  const vtPlan = await voiceTempoPlan.generateVoiceTempoPlan({
    topic: 'Cold water dive reflex',
    scenes,
    channel: 'therapy',
    lang: 'en'
  });

  const base = { stability: 0.45, similarity_boost: 0.78, style: 0.35, use_speaker_boost: true, speed: 1.05 };
  const v2Deliveries = scenes.map((sc, i) => voiceTempoPlan.resolveSceneTtsDelivery(vtPlan, i, base, {
    modelId: 'eleven_multilingual_v2',
    fallbackText: sc.narration
  }));
  const v3Delivery0 = voiceTempoPlan.resolveSceneTtsDelivery(vtPlan, 0, base, {
    modelId: 'eleven_v3',
    fallbackText: scenes[0].narration
  });

  // Livelier style (>= 0.46) and varied speeds across scenes (not flat monotonous reading)
  const speeds = new Set(v2Deliveries.map((d) => d.voiceSettings.speed));
  assert.ok(speeds.size >= 2, 'scene TTS speeds vary dynamically');
  for (const d of v2Deliveries) {
    assert.equal(d.applied, true);
    assert.ok(d.voiceSettings.style >= 0.44, `lively style boosted (${d.voiceSettings.style})`);
    assert.ok(!/\[[a-z ]+\]/i.test(d.text), 'classic v2 model text never contains spoken [tag] brackets');
  }
  assert.ok(/\[[a-z ]+\]/i.test(v3Delivery0.text), 'eleven_v3 model preserves expressive [tag] cues');

  const docRunSrc = fs.readFileSync(path.join(ROOT, 'documentary-run.js'), 'utf8');
  assert.ok(docRunSrc.includes('resolveSceneTtsDelivery(preTtsVoicePlan'), 'documentary-run wires dynamic delivery into per-scene ElevenLabs TTS');
});

test('ProfileCover 3D Viral Poster generator creates scenario-accurate EN/TR embedded covers without sidecar exports', async () => {
  const enConcept = profileCover.buildLocalCoverConcept({
    topic: 'Cold water calms your heart in seconds',
    lang: 'en',
    channel: 'therapy',
    recordHistory: false,
    ignoreHistory: true
  });
  assert.equal(enConcept.lang, 'en');
  assert.ok(!/[çğıöşüÇĞİÖŞÜ]/.test(`${enConcept.headline} ${enConcept.kicker}`), 'EN cover is 100% English');
  assert.ok(enConcept.kicker.length >= 3);
  assert.ok(profileCover.COVER_LAYOUT_IDS.includes(enConcept.layout_id));
  assert.ok(profileCover.COVER_PALETTE_IDS.includes(enConcept.palette_id));

  const trConcept = profileCover.buildLocalCoverConcept({
    topic: 'Soğuk su kalp atışını nasıl sakinleştirir?',
    lang: 'tr',
    channel: 'therapy',
    recordHistory: false,
    ignoreHistory: true
  });
  assert.equal(trConcept.lang, 'tr');
  assert.ok(trConcept.headline.includes('SOĞUK SU'));

  // Regression test: Turkish "uyarısı" must NEVER trigger the old honey/bee regex!
  const fiveMConcept = profileCover.buildLocalCoverConcept({
    topic: 'Sabah yedide yatakta telefonunu açıyorsun ve banka hesabında 5 milyon dolar uyarısı',
    lang: 'tr',
    channel: 'epoch',
    recordHistory: false,
    ignoreHistory: true
  });
  assert.ok(!/BAL|HONEY/i.test(fiveMConcept.headline), 'Turkish uyarısı must not match bee/honey cover');
  assert.equal(fiveMConcept.featured_prop, 'smartphone_alert');

  // Gemini English sanitization check
  const gemEn = await profileCover.generateCoverConcept({
    topic: 'Cold water hack',
    lang: 'en',
    apiKey: 'fake-key',
    recordHistory: false,
    ignoreHistory: true,
    askJson: async () => ({
      headline: 'SOĞUK SU HİLESİ?!',
      kicker: 'ŞAKA DEĞİL',
      featured_prop: 'heart_pulsing_3d'
    })
  });
  assert.ok(!/[çğıöşüÇĞİÖŞÜ]/.test(gemEn.headline), 'strips Turkish leakage from EN Gemini cover');

  // Embedded cover metadata (0.167s flash, 0.1s platform offset) + Remotion registration
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'va-cover-'));
  try {
    const dest = path.join(tmpDir, 'profile_cover.jpg');
    const metaPath = path.join(tmpDir, 'profile_cover.json');
    const res = await profileCover.generateProfileCover({
      topic: 'Cold water calms your heart',
      lang: 'en',
      channel: 'therapy',
      dest,
      metaPath,
      historyFile: path.join(tmpDir, 'cover_history.json'),
      renderCoverFn: async () => { throw new Error('use_ffmpeg_fallback_in_test'); }
    });
    assert.ok(fs.existsSync(dest) && fs.statSync(dest).size > 500, 'cover JPG rendered to job dir');
    assert.ok(fs.existsSync(metaPath), 'cover metadata JSON written');
    assert.equal(res.embedded_in_video, true, 'new covers are embedded invisibly at video start');
    assert.equal(res.cover_flash_sec, 0.167);
    assert.equal(res.platform_cover_offset_sec, 0.1);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  const rootJsx = fs.readFileSync(path.join(ROOT, 'remotion', 'Root.jsx'), 'utf8');
  assert.ok(rootJsx.includes('id="ProfileCover"'), 'ProfileCover composition registered in Remotion Root');
  const dlSrc = fs.readFileSync(path.join(ROOT, 'local-downloader.js'), 'utf8');
  assert.ok(!dlSrc.includes("destCover = `${framed.replace(/\\.mp4$/i, '')}.cover.jpg`"), 'frameReelToBrand no longer writes separate .cover.jpg');
});

test('Biology/calm topics omit fake gaming telemetry bars, use semantic beat families, and hold crisp zero-dim transitions & ending', () => {
  const artDirector = require('../art-director');
  const ad = artDirector.buildLocalArtDirection({
    topic: 'Cold water calms your heart and nerves',
    lang: 'en',
    channel: 'therapy',
    scenes: [
      { narration: 'Cold water splashes on your face.' },
      { narration: 'Facial nerves carry a calm signal to your brain.' },
      { narration: 'Your heart slows down and oxygen deepens.' }
    ]
  });

  const bannedTelemetry = /\b(0\.4 SEC|FAST PATH|PHASE 0|CALM MODE|-25% BPM|100% RESET|92% ACTIVE)\b/i;
  for (const sc of ad.scenes) {
    assert.equal(sc.scene_metric.visual_language, 'organic_editorial', 'biology/calm topic uses organic editorial language');
    assert.equal(sc.scene_metric.show_telemetry_bar, false, 'no fake telemetry bar on biology/calm scenes without real stats');
    assert.ok(!bannedTelemetry.test(`${sc.scene_metric.label} ${sc.scene_metric.value}`), 'no artificial gaming/telemetry copy');
  }

  // Verify final scene reveals all closing words with clean hold before end (no abrupt half-cut)
  const sb = {
    topic: 'Cold water calms your heart',
    channel: 'therapy',
    lang: 'en',
    blocks: [
      {
        start_sec: 0, end_sec: 3.5, duration_sec: 3.5,
        narration_excerpt: 'Cold water splashes on your face.',
        text_layers: { body_text: 'Cold water splashes on your face.' },
        elements: [{ kind: 'character', position: 'left' }]
      },
      {
        start_sec: 3.5, end_sec: 7.0, duration_sec: 3.5,
        narration_excerpt: 'Your body holds a natural calm switch.',
        text_layers: { body_text: 'Your body holds a natural calm switch.' },
        elements: [{ kind: 'character', position: 'left' }]
      }
    ]
  };
  const props = remotionRenderer.buildRemotionProps(sb, { fps: 30, lang: 'en' });
  const lastBlk = props.blocks[props.blocks.length - 1];
  assert.equal(lastBlk.isLast, true);
  const lastChunk = lastBlk.phraseChunks[lastBlk.phraseChunks.length - 1];
  const lastWord = lastChunk.tokens[lastChunk.tokens.length - 1];
  assert.ok(lastChunk.durationInFrames - lastWord.revealFrame >= 8, 'final word holds cleanly before video ends');

  // Verify no dim exitOpacity fade-to-zero in StoryboardVideo.jsx
  const jsx = fs.readFileSync(path.join(ROOT, 'remotion', 'StoryboardVideo.jsx'), 'utf8');
  assert.ok(!jsx.includes('exitOpacity'), 'no dim fade-to-zero exit transitions or half-cut closing fade');
  assert.ok(jsx.includes('const isOrganic ='), 'adapts panel & ribbon style organically to topic nature');

  // Verify anatomical brain folds, bronchial lungs, and crystalline water droplet in VectorIllustrations.jsx
  const svg = fs.readFileSync(path.join(ROOT, 'remotion', 'VectorIllustrations.jsx'), 'utf8');
  assert.ok(svg.includes('Cortical folds'), 'BrainSignalSvg renders anatomical cortical folds instead of flat disks');
  assert.ok(svg.includes('icyDropGrad'), 'ColdSplashSvg renders crystalline water droplets instead of solid mound');
  assert.ok(svg.includes('Bronchial branching'), 'BreathLungsSvg renders anatomical bronchial airways');
});
