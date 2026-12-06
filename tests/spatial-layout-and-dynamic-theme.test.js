'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const artDirector = require('../art-director');
const visualStoryboard = require('../visual-storyboard');
const remotionRenderer = require('../remotion-renderer');

test('Subtitles sit in the lower mobile safe band (y=1445..1665) leaving full vertical canvas (y=100..1420) with zero overlap', () => {
  const anchor = remotionRenderer.FIXED_SUBTITLE_ANCHOR;
  assert.ok(anchor.yMin >= 1400, `Expected lower mobile subtitle yMin >= 1400, got ${anchor.yMin}`);
  assert.ok(1920 - anchor.yMax >= 240, `Bottom platform UI safe margin preserved (${1920 - anchor.yMax}px)`);
  assert.ok(1080 - anchor.xMax >= 120, `Right platform UI safe margin preserved (${1080 - anchor.xMax}px)`);

  const sbJsx = fs.readFileSync(path.join(ROOT, 'remotion', 'StoryboardVideo.jsx'), 'utf8');
  assert.ok(sbJsx.includes('yMin: 1445') && sbJsx.includes('yMax: 1665'), 'StoryboardVideo uses lower mobile FIXED_SUBTITLE_ANCHOR');

  const ivJsx = fs.readFileSync(path.join(ROOT, 'remotion', 'InstantVisualScene.jsx'), 'utf8');
  assert.ok(ivJsx.includes('height: 1320'), 'InstantVisualScene uses expanded 1320px full vertical canvas (100..1420)');
  assert.ok(ivJsx.includes('yMin: 1445') && ivJsx.includes('yMax: 1665'), 'InstantVisualScene matches lower mobile subtitle anchor');
});

test('Visual elements distribute across distinct spatial screen zones instead of stacking in one top spot', async () => {
  const sb = await visualStoryboard.generateVisualStoryboard({
    topic: 'How tapping your screen changes focus',
    scenes: [
      { narration: 'One finger tap on your phone screen locks your focus instantly.' },
      { narration: 'Write your idea with a pen instead of scrolling endlessly.' }
    ],
    channel: 'therapy',
    lang: 'en',
    visualStyle: 'v2_instant'
  });

  const props = remotionRenderer.buildRemotionProps(sb, { visualVersion: 'v2' });
  const allZones = new Set();
  for (const blk of props.blocks) {
    const cues = blk.instantVisuals || [];
    assert.ok(cues.length >= 3, 'block has multiple instant visual cues');
    for (let i = 0; i < cues.length; i++) {
      allZones.add(cues[i].position);
      if (i > 0) {
        assert.notEqual(cues[i].position, cues[i - 1].position, 'consecutive cues never pile onto the exact same zone');
      }
    }
  }
  assert.ok(allZones.size >= 4, `Expected >= 4 distinct screen zones across scenes, got ${[...allZones].join(', ')}`);

  const ivJsx = fs.readFileSync(path.join(ROOT, 'remotion', 'InstantVisualScene.jsx'), 'utf8');
  for (const z of ['upper_left', 'upper_right', 'mid_left', 'mid_right', 'center_hero', 'lower_center', 'full_span']) {
    assert.ok(ivJsx.includes(`${z}:`), `SPATIAL_ZONE_RECTS defines ${z}`);
  }
});

test('Meaningless decorative bottom waves and generic bead strips are removed from backdrop, dock, and V2 scene', () => {
  const sbJsx = fs.readFileSync(path.join(ROOT, 'remotion', 'StoryboardVideo.jsx'), 'utf8');
  assert.ok(!sbJsx.includes('Atmospheric lower horizon wave'), 'unconditional lower decorative wave removed from DynamicAtmosphereBackdrop');
  assert.ok(!sbJsx.includes('Ambient floating light particles'), 'random unrelated backdrop particles removed');
  assert.ok(!sbJsx.includes('Soft organic flowing wave accent'), 'decorative sine wave removed from LiveMetricDock');

  const ivJsx = fs.readFileSync(path.join(ROOT, 'remotion', 'InstantVisualScene.jsx'), 'utf8');
  assert.ok(!ivJsx.includes('Open living kinetic pulse wave'), 'meaningless bottom wave removed from InstantVisualScene');
  assert.ok(!ivJsx.includes('Minimal glowing live instant-cue progression beads'), 'generic bead strip removed from InstantVisualScene');
});

test('Themes, backgrounds, and keyword highlight styles vary dynamically per video/scenario with strong WCAG contrast', () => {
  const presets = Object.keys(artDirector.THEME_PRESETS);
  assert.ok(presets.length >= 10, `Expected >= 10 rich theme presets, got ${presets.length}`);

  // Different topics produce genuinely different palettes (both dark & light) and highlight styles
  const topics = [
    { topic: 'Write your thoughts with a pen on paper every morning', ch: 'therapy' },
    { topic: 'Why chronic stress triggers a dangerous burnout alarm', ch: 'therapy' },
    { topic: 'How forest plants grow stronger through natural light', ch: 'therapy' },
    { topic: 'Creative energy spark for your morning ideas', ch: 'therapy' },
    { topic: 'Cold water reflex slows your heart beat', ch: 'therapy' },
    { topic: 'Efsane vs gerçek: trafik şerit yanılgısı', ch: 'chaos' }
  ];

  const seenPresets = new Set();
  const seenBgs = new Set();
  const seenHlColors = new Set();
  const seenHlStyles = new Set();
  let sawLight = false;
  let sawDark = false;

  for (const item of topics) {
    const art = artDirector.buildLocalArtDirection({ topic: item.topic, channel: item.ch, scenes: [{ narration: item.topic }] });
    seenPresets.add(art.theme_preset);
    seenBgs.add(art.palette.bg_primary);
    seenHlColors.add(art.palette.highlight_bg);
    seenHlStyles.add(art.palette.highlight_style);
    if (art.palette.is_dark) sawDark = true;
    else sawLight = true;

    assert.ok(artDirector.HIGHLIGHT_STYLES.includes(art.palette.highlight_style), `valid highlight_style ${art.palette.highlight_style}`);
    assert.ok(artDirector.contrastRatio(art.palette.bg_primary, art.palette.text_primary) >= 7.0, `high text contrast for ${art.theme_preset}`);
    assert.ok(artDirector.contrastRatio(art.palette.highlight_bg, art.palette.highlight_text) >= 4.5, `high highlight contrast for ${art.theme_preset}`);
  }

  assert.ok(seenPresets.size >= 5, `Expected >= 5 distinct presets across topics, got ${seenPresets.size}`);
  assert.ok(seenBgs.size >= 5, `Expected >= 5 distinct background colors, got ${seenBgs.size}`);
  assert.ok(seenHlColors.size >= 4, `Expected >= 4 distinct highlight colors, got ${seenHlColors.size}`);
  assert.ok(seenHlStyles.size >= 3, `Expected >= 3 distinct highlight styles, got ${seenHlStyles.size}`);
  assert.ok(sawDark && sawLight, 'Dynamic themes cover both dark and light editorial worlds');

  const sbJsx = fs.readFileSync(path.join(ROOT, 'remotion', 'StoryboardVideo.jsx'), 'utf8');
  for (const styleName of ['isUnderline', 'isColorPop', 'isBoldGlow', 'isOutline']) {
    assert.ok(sbJsx.includes(styleName), `KineticPhraseBlock implements ${styleName}`);
  }
});
