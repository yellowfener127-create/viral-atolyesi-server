'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const artDirector = require('../art-director');
const remotionRenderer = require('../remotion-renderer');

const ROOT = path.join(__dirname, '..');

test('Top fixed hook banner stamping is completely removed in local-downloader and studio UI', () => {
  const dlSrc = fs.readFileSync(path.join(ROOT, 'local-downloader.js'), 'utf8');
  const fnIdx = dlSrc.indexOf('async function frameReelToBrand');
  assert.ok(fnIdx > 0, 'frameReelToBrand exists');
  const fnSlice = dlSrc.slice(fnIdx, fnIdx + 1200);
  assert.ok(!/buildCrushRenderPlan/.test(fnSlice), 'frameReelToBrand no longer stamps a fixed top hook banner');
  assert.ok(/copyFile\(inFile,\s*framed\)/.test(fnSlice), 'frameReelToBrand preserves video losslessly without top hook burn');
  assert.ok(/\.caption\.txt/.test(fnSlice), 'frameReelToBrand preserves publish queue caption sidecar');

  const html = fs.readFileSync(path.join(ROOT, 'public', 'index.html'), 'utf8');
  const rootHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert.equal(html, rootHtml, 'public/index.html and root index.html stay byte-identical');
  assert.ok(!/hook_text:\s*pickHook/.test(html), 'Studio UI does not send a top hook_text to stamp');
});

test('CharacterSvg is upgraded with expressive emotions and 6 new topic-specific SVG motifs exist', () => {
  const svgSrc = fs.readFileSync(path.join(ROOT, 'remotion', 'VectorIllustrations.jsx'), 'utf8');
  assert.ok(/export const CharacterSvg\s*=\s*\(\{\s*frame,\s*fps,\s*accent[^}]*emotion/.test(svgSrc), 'CharacterSvg accepts emotion prop');
  assert.ok(/charSkinGrad/.test(svgSrc) && /charJacketGrad/.test(svgSrc), 'CharacterSvg uses layered gradients and shading');
  for (const name of [
    'ColdSplashSvg',
    'NerveSignalSvg',
    'BreathLungsSvg',
    'MagnetFocusSvg',
    'ScaleBalanceSvg',
    'SparkGearSvg'
  ]) {
    assert.ok(svgSrc.includes(`export const ${name}`), `exports ${name}`);
  }
  for (const motif of ['cold_splash', 'nerve_signal', 'breath_lungs', 'magnet_focus', 'scale_balance', 'spark_gear']) {
    assert.ok(svgSrc.includes(`case '${motif}':`), `IllustrationMotif handles ${motif}`);
  }
});

test('English videos get 100% English badges and action tags (zero Turkish leakage)', () => {
  const enAd = artDirector.buildLocalArtDirection({
    topic: 'Cold water calms your heart in seconds',
    lang: 'en',
    channel: 'therapy',
    scenes: [
      { narration: 'Splashing cold water on your face instantly calms a racing heart.' },
      { narration: 'Your vagus nerve triggers a fast reflex signal to the brain.' },
      { narration: 'Most people think this is a myth, but the fact is proven by biology.' },
      { narration: 'Within seconds your breathing deepens and heart rate slows down.' }
    ]
  });

  assert.equal(enAd.lang, 'en');
  const trChars = /[çğıöşüÇĞİÖŞÜ]/;
  const trWords = /\b(RİTİM|SENKRONU|MERAK|KANCASI|ADIM|SAHNE|YANILGI|GERÇEK|SONUÇ|YÖNLENDİRME|ÇIKARIM)\b/i;

  for (const sc of enAd.scenes) {
    assert.ok(!trChars.test(sc.callout_badge), `EN callout_badge has no Turkish chars: ${sc.callout_badge}`);
    assert.ok(!trWords.test(sc.callout_badge), `EN callout_badge has no Turkish words: ${sc.callout_badge}`);
    assert.ok(Array.isArray(sc.action_tags) && sc.action_tags.length >= 1);
    for (const tg of sc.action_tags) {
      assert.ok(!trChars.test(tg.text), `EN action_tag has no Turkish chars: ${tg.text}`);
      assert.ok(!trWords.test(tg.text), `EN action_tag has no Turkish words: ${tg.text}`);
    }
  }
});

test('Turkish videos get 100% Turkish badges and action tags and handle Turkish suffixes', () => {
  const trAd = artDirector.buildLocalArtDirection({
    topic: 'Soğuk su kalp atışını nasıl sakinleştirir?',
    lang: 'tr',
    channel: 'therapy',
    scenes: [
      { narration: 'Yüzüne soğuk su çarptığında kalbin saniyeler içinde yavaşlar.' },
      { narration: 'Vagus sinirlerin beynine anında sakinleşme sinyali gönderir.' },
      { narration: 'Sonuç olarak nefesin derinleşir ve stres azalır.' }
    ]
  });

  assert.equal(trAd.lang, 'tr');
  assert.equal(trAd.scenes[0].hero_motif, 'cold_splash');
  assert.equal(trAd.scenes[1].hero_motif, 'nerve_signal');
  assert.equal(trAd.scenes[2].hero_motif, 'breath_lungs');

  const enFallbackWords = /\b(WATCH THIS|KEY TAKEAWAY|STEP 0|COLD REFLEX|NERVE SIGNAL|HEART SYNC|HOW IT WORKS)\b/i;
  for (const sc of trAd.scenes) {
    assert.ok(!enFallbackWords.test(sc.callout_badge), `TR callout_badge is Turkish: ${sc.callout_badge}`);
    for (const tg of sc.action_tags) {
      assert.ok(!enFallbackWords.test(tg.text), `TR action_tag is Turkish: ${tg.text}`);
    }
  }
});

test('Character continuity is preserved while paired objects change every scene with zero smart_emblem repetition', () => {
  const sb = {
    topic: 'Cold water calms your heart',
    channel: 'therapy',
    lang: 'en',
    blocks: [
      {
        start_sec: 0, end_sec: 3, duration_sec: 3,
        narration_excerpt: 'Splashing cold water on your face slows your pulse.',
        text_layers: { body_text: 'Splashing cold water on your face slows your pulse.' },
        elements: [{ kind: 'character', position: 'left' }, { kind: 'diagram', position: 'right' }]
      },
      {
        start_sec: 3, end_sec: 6, duration_sec: 3,
        narration_excerpt: 'Your vagus nerve fires a signal to your brain.',
        text_layers: { body_text: 'Your vagus nerve fires a signal to your brain.' },
        elements: [{ kind: 'character', position: 'left' }, { kind: 'diagram', position: 'right' }]
      },
      {
        start_sec: 6, end_sec: 9, duration_sec: 3,
        narration_excerpt: 'Your heart rate drops and your lungs breathe calmly.',
        text_layers: { body_text: 'Your heart rate drops and your lungs breathe calmly.' },
        elements: [{ kind: 'character', position: 'left' }, { kind: 'diagram', position: 'right' }]
      },
      {
        start_sec: 9, end_sec: 12, duration_sec: 3,
        narration_excerpt: 'Notice this simple automatic trick anytime you feel stressed.',
        text_layers: { body_text: 'Notice this simple automatic trick anytime you feel stressed.' },
        elements: [{ kind: 'character', position: 'left' }, { kind: 'diagram', position: 'right' }]
      }
    ]
  };

  const props = remotionRenderer.buildRemotionProps(sb, { lang: 'en' });
  assert.equal(props.lang, 'en');
  assert.equal(props.blocks.length, 4);

  let prevObj = '';
  const seenEmotions = new Set();
  for (const blk of props.blocks) {
    const motifs = blk.illustrations.map((il) => il.motif);
    assert.ok(motifs.includes('character'), `block ${blk.index} preserves character continuity`);
    assert.ok(!motifs.includes('smart_emblem'), `block ${blk.index} never uses repetitive diamond smart_emblem`);
    const obj = motifs.find((m) => m !== 'character');
    assert.ok(obj, `block ${blk.index} pairs character with a topic object`);
    assert.notEqual(obj, prevObj, `block ${blk.index} object (${obj}) differs from previous (${prevObj})`);
    prevObj = obj;
    seenEmotions.add(blk.character_emotion);
  }
  assert.ok(seenEmotions.size >= 2, 'character emotion evolves across scenes');
});

test('Gemini Art Director strips Turkish tag leakage when video language is English', async () => {
  const res = await artDirector.directVisualArt({
    topic: 'Cold water reflex',
    lang: 'en',
    channel: 'therapy',
    apiKey: 'fake-key',
    scenes: [
      { narration: 'Cold water calms your heart.' },
      { narration: 'Nerves carry the reflex signal.' }
    ],
    askJson: async () => ({
      theme_preset: 'deep_ocean_science',
      palette: {
        is_dark: true,
        bg_primary: '#041424',
        bg_secondary: '#0B2D48',
        accent_primary: '#22D3EE',
        accent_secondary: '#34D399'
      },
      scenes: [
        {
          index: 0,
          stage_layout: 'immersive_hero',
          composition_mode: 'hero_center_open',
          camera_motion: 'slow_push_in',
          hero_motif: 'smart_emblem',
          callout_badge: 'SOĞUK REFLEKS',
          action_tags: [{ text: 'RİTİM SENKRONU', kind: 'status' }]
        },
        {
          index: 1,
          stage_layout: 'floating_editorial',
          composition_mode: 'editorial_offset',
          camera_motion: 'parallax_depth',
          hero_motif: 'nerve_signal',
          callout_badge: 'NERVE SIGNAL',
          action_tags: [{ text: 'FAST SIGNAL', kind: 'direction' }]
        }
      ]
    })
  });

  assert.equal(res.lang, 'en');
  assert.notEqual(res.scenes[0].hero_motif, 'smart_emblem');
  assert.ok(!/[çğıöşüÇĞİÖŞÜ]/.test(res.scenes[0].callout_badge), 'Turkish badge sanitized to English');
  assert.ok(!/[çğıöşüÇĞİÖŞÜ]/.test(res.scenes[0].action_tags[0].text), 'Turkish tag sanitized to English');
  assert.equal(res.scenes[1].callout_badge, 'NERVE SIGNAL');
});
