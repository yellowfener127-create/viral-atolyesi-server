'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const artDirector = require('../art-director');
const remotionRenderer = require('../remotion-renderer');

const ROOT = path.join(__dirname, '..');

test('resolveVividHighlight and directVisualArt reject dark-on-dark highlight boxes and muddy accents', async () => {
  // Exact failure case from Gemini on dark ocean theme: dark navy highlight_bg (#122347) & dark blue accent_secondary (#034078)
  const pal = artDirector.ensureReadablePalette({
    is_dark: true,
    bg_primary: '#0A1128',
    bg_secondary: '#001F54',
    accent_primary: '#00F0FF',
    accent_secondary: '#034078',
    highlight_bg: '#122347'
  }, 'deep_ocean_science');
  const vivid = artDirector.resolveVividHighlight(
    pal.highlight_bg,
    pal.bg_primary,
    pal.bg_secondary,
    pal.is_dark,
    artDirector.THEME_PRESETS.deep_ocean_science
  );

  assert.notEqual(vivid.highlight_bg.toUpperCase(), '#122347', 'rejects dark-on-dark highlight box');
  assert.ok(artDirector.contrastRatio(vivid.highlight_bg, pal.bg_primary) >= 5.0, 'highlight_bg has strong contrast vs bg_primary');
  assert.ok(artDirector.contrastRatio(vivid.highlight_bg, pal.bg_secondary) >= 4.0, 'highlight_bg has strong contrast vs bg_secondary');
  assert.ok(artDirector.contrastRatio(vivid.highlight_text, vivid.highlight_bg) >= 7.0, 'highlight_text has crisp contrast on highlight_bg');
  assert.notEqual(pal.accent_secondary.toUpperCase(), '#034078', 'rejects dark accent_secondary on dark background');
  assert.ok(artDirector.contrastRatio(pal.accent_secondary, pal.bg_primary) >= 3.2, 'accent_secondary pops against dark background');

  const directed = await artDirector.directVisualArt({
    topic: 'Cold water calms your heart',
    lang: 'en',
    channel: 'therapy',
    apiKey: 'fake-key',
    scenes: [
      { narration: 'Cold water splashes on your face.' },
      { narration: 'Nerve pathways carry a fast reflex signal.' }
    ],
    askJson: async () => ({
      theme_preset: 'deep_ocean_science',
      palette: {
        is_dark: true,
        bg_primary: '#0A1128',
        bg_secondary: '#001F54',
        accent_primary: '#00F0FF',
        accent_secondary: '#034078',
        highlight_bg: '#122347'
      },
      scenes: [
        { index: 0, stage_layout: 'immersive_hero', composition_mode: 'hero_center_open', camera_motion: 'slow_push_in', scene_accent: '#034078', hero_motif: 'cold_splash' },
        { index: 1, stage_layout: 'spotlight_focus', composition_mode: 'kinetic_type_lead', camera_motion: 'parallax_depth', scene_accent: '#034078', hero_motif: 'nerve_signal' }
      ]
    })
  });

  for (const sc of directed.scenes) {
    assert.ok(
      artDirector.contrastRatio(sc.scene_accent, directed.palette.bg_primary) >= 3.4,
      `scene ${sc.index} accent (${sc.scene_accent}) is high contrast against background`
    );
    assert.ok(sc.scene_metric && sc.scene_metric.label && Array.isArray(sc.scene_metric.flow) && sc.scene_metric.flow.length === 3);
  }
});

test('Character continuity persists across all 5 scenes with changing poses and cameo on technical scenes', () => {
  const sb = {
    topic: 'Cold water dive reflex',
    channel: 'therapy',
    lang: 'en',
    blocks: [
      {
        start_sec: 0, end_sec: 3.5, duration_sec: 3.5,
        narration_excerpt: 'What happens when cold water splashes on your face?',
        text_layers: { body_text: 'What happens when cold water splashes on your face?' },
        elements: [{ kind: 'character', position: 'left' }]
      },
      {
        start_sec: 3.5, end_sec: 7.0, duration_sec: 3.5,
        narration_excerpt: 'It triggers the Mammalian Dive Reflex instantly.',
        text_layers: { body_text: 'It triggers the Mammalian Dive Reflex instantly.' },
        elements: [{ kind: 'character', position: 'left' }]
      },
      {
        start_sec: 7.0, end_sec: 10.5, duration_sec: 3.5,
        narration_excerpt: 'Sensory nerves send an instant electrical signal to the brain.',
        text_layers: { body_text: 'Sensory nerves send an instant electrical signal to the brain.' },
        elements: [{ kind: 'object', name: 'nerve', position: 'center' }]
      },
      {
        start_sec: 10.5, end_sec: 14.0, duration_sec: 3.5,
        narration_excerpt: 'Heart rate slows down and breathing settles calmly.',
        text_layers: { body_text: 'Heart rate slows down and breathing settles calmly.' },
        elements: [{ kind: 'object', name: 'lungs', position: 'center' }]
      },
      {
        start_sec: 14.0, end_sec: 17.5, duration_sec: 3.5,
        narration_excerpt: 'Your body holds a built-in reset switch for stress.',
        text_layers: { body_text: 'Your body holds a built-in reset switch for stress.' },
        elements: [{ kind: 'object', name: 'balance', position: 'center' }]
      }
    ]
  };

  const props = remotionRenderer.buildRemotionProps(sb, { lang: 'en' });
  assert.equal(props.blocks.length, 5);

  const poses = new Set();
  for (const blk of props.blocks) {
    const hasFullChar = blk.illustrations.some((il) => il.motif === 'character');
    assert.ok(hasFullChar || Boolean(blk.character_cameo), `scene ${blk.index} keeps character present (full or cameo)`);
    poses.add(blk.character_pose);

    // Every kinetic phrase chunk must highlight at least 1 strong word so text never feels flat/unhighlighted
    for (const ch of blk.phraseChunks) {
      assert.ok(ch.tokens.some((t) => t.isHighlighted), `scene ${blk.index} chunk ${ch.index} has a highlighted keyword`);
    }

    // Scene metric must stay strictly English for EN video
    assert.ok(blk.scene_metric && blk.scene_metric.label && blk.scene_metric.value);
    assert.ok(!/[çğıöşüÇĞİÖŞÜ]/.test(blk.scene_metric.label));
    for (const stepLabel of blk.scene_metric.flow) {
      assert.ok(!/[çğıöşüÇĞİÖŞÜ]/.test(stepLabel));
    }
  }
  assert.ok(poses.size >= 3, 'character changes poses dynamically across scenes');
});

test('Remotion StoryboardVideo and VectorIllustrations include layered stage panels, flow connectors, metric dock, and 5 poses', () => {
  const videoSrc = fs.readFileSync(path.join(ROOT, 'remotion', 'StoryboardVideo.jsx'), 'utf8');
  assert.ok(videoSrc.includes('const VisualStagePanel ='), 'includes layered VisualStagePanel');
  assert.ok(videoSrc.includes('const FlowConnectorArrow ='), 'includes animated FlowConnectorArrow');
  assert.ok(videoSrc.includes('const LiveMetricDock ='), 'includes lower-middle LiveMetricDock');
  assert.ok(!videoSrc.includes('L 1140 1300 L -60 1300 Z'), 'editorial_waves seamless without horizontal seam at y=1300');

  const svgSrc = fs.readFileSync(path.join(ROOT, 'remotion', 'VectorIllustrations.jsx'), 'utf8');
  for (const pose of artDirector.CHARACTER_POSES) {
    assert.ok(svgSrc.includes(`pose === '${pose}'`), `CharacterSvg renders distinct pose '${pose}'`);
  }
});
