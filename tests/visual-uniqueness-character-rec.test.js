'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const artDirector = require(path.join(ROOT, 'art-director'));
const visualStoryboard = require(path.join(ROOT, 'visual-storyboard'));
const remotionRenderer = require(path.join(ROOT, 'remotion-renderer'));

test('Anti-repetition engine guarantees consecutive videos never copy theme, texture, character, or layout archetype', () => {
  const histFile = path.join(os.tmpdir(), `visual-unique-test-${process.pid}-${Date.now()}.json`);
  try {
    const runs = [];
    for (let i = 0; i < 4; i++) {
      const art = artDirector.buildLocalArtDirection({
        topic: 'Your heart beat and cold water vagus nerve reflex',
        scenes: [
          { narration: 'Cold water hits your face and shifts your heart rate.' },
          { narration: 'Your lungs expand slowly as your body restores calm.' },
          { narration: 'Your mind builds lasting balance every single day.' }
        ],
        channel: 'therapy',
        lang: 'en',
        variationSeed: `video-run-${i}`,
        enforceUnique: true,
        recordUnique: true,
        historyFile: histFile
      });
      runs.push(art);
    }

    // Even for the EXACT same topic & channel, consecutive videos MUST NOT share theme, texture, character, or layout archetype!
    for (let i = 1; i < runs.length; i++) {
      assert.notEqual(runs[i].theme_preset, runs[i - 1].theme_preset, `run ${i} must not repeat previous theme_preset`);
      assert.notEqual(runs[i].palette.bg_texture, runs[i - 1].palette.bg_texture, `run ${i} must not repeat previous bg_texture`);
      assert.notEqual(runs[i].character_variant, runs[i - 1].character_variant, `run ${i} must alternate character_variant`);
      assert.notEqual(runs[i].layout_archetype, runs[i - 1].layout_archetype, `run ${i} must not repeat previous layout_archetype`);
    }

    // Both characters must appear across runs
    const chars = new Set(runs.map((r) => r.character_variant));
    assert.ok(chars.has('classic_beanie') && chars.has('long_hair_glasses'), 'both classic_beanie and long_hair_glasses characters used');

    // All 18 theme presets have valid WCAG text & highlight contrast
    assert.ok(Object.keys(artDirector.THEME_PRESETS).length >= 18, 'expanded library has >= 18 distinct theme presets');
    assert.ok(artDirector.BG_TEXTURES.length >= 12, 'expanded library has >= 12 distinct background textures');
    for (const presetId of Object.keys(artDirector.THEME_PRESETS)) {
      const pal = artDirector.ensureReadablePalette(artDirector.THEME_PRESETS[presetId], presetId);
      assert.ok(artDirector.contrastRatio(pal.bg_primary, pal.text_primary) >= 7.0, `high text contrast for ${presetId}`);
      assert.ok(artDirector.contrastRatio(pal.highlight_bg, pal.highlight_text) >= 4.5, `high highlight contrast for ${presetId}`);
    }
  } finally {
    fs.rmSync(histFile, { force: true });
  }
});

test('Long-hair glasses character and 12 brand-new topic-specific SVG motifs exist and wire cleanly into storyboards', () => {
  const vecJsx = fs.readFileSync(path.join(ROOT, 'remotion', 'VectorIllustrations.jsx'), 'utf8');
  assert.ok(vecJsx.includes('export const LongHairGlassesCharacterSvg ='), 'LongHairGlassesCharacterSvg exported');
  assert.ok(vecJsx.includes("variant === 'long_hair_glasses'"), 'CharacterSvg switches to long_hair_glasses variant');
  assert.ok(vecJsx.includes("pose === 'approve_nod'"), 'Characters support approve_nod pose');

  const newMotifs = [
    'book_pages',
    'compass_map',
    'hourglass_sand',
    'mirror_reflection',
    'coffee_steam',
    'seed_sprout',
    'prism_light',
    'chess_strategy',
    'megaphone_voice',
    'battery_charge',
    'mountain_peak',
    'puzzle_connect'
  ];
  for (const motif of newMotifs) {
    assert.ok(vecJsx.includes(`case '${motif}':`), `IllustrationMotif renders ${motif}`);
    assert.ok(visualStoryboard.INSTANT_VISUAL_SUBJECTS.includes(motif), `visual-storyboard catalogs ${motif}`);
  }

  // Topic inference maps fresh concepts directly to the new motifs
  assert.equal(artDirector.inferRichMotifFromText('Open a book and read one chapter daily'), 'book_pages');
  assert.equal(artDirector.inferRichMotifFromText('A compass guides your journey north'), 'compass_map');
  assert.equal(artDirector.inferRichMotifFromText('Watch sand fall through an hourglass'), 'hourglass_sand');
  assert.equal(artDirector.inferRichMotifFromText('Look into the mirror and see your reflection'), 'mirror_reflection');
  assert.equal(artDirector.inferRichMotifFromText('Your morning coffee cup sparks focus'), 'coffee_steam');
  assert.equal(artDirector.inferRichMotifFromText('Plant a small seed and watch it sprout'), 'seed_sprout');
  assert.equal(artDirector.inferRichMotifFromText('A glass prism refracts light into a spectrum'), 'prism_light');
  assert.equal(artDirector.inferRichMotifFromText('Think three chess moves ahead in negotiation'), 'chess_strategy');
  assert.equal(artDirector.inferRichMotifFromText('Use a megaphone to persuade the audience'), 'megaphone_voice');
  assert.equal(artDirector.inferRichMotifFromText('Recharge your mental battery to stop burnout'), 'battery_charge');
  assert.equal(artDirector.inferRichMotifFromText('Climb toward the mountain summit goal'), 'mountain_peak');
  assert.equal(artDirector.inferRichMotifFromText('Two puzzle pieces click together in insight'), 'puzzle_connect');
});

test('Top-left camera REC-style channel/page badge renders cleanly for every channel without touching safe stage or subtitles', async () => {
  assert.equal(remotionRenderer.resolveChannelRecLabel('therapy'), 'THERAPY LAB');
  assert.equal(remotionRenderer.resolveChannelRecLabel('chaos'), 'CHAOS LAB');
  assert.equal(remotionRenderer.resolveChannelRecLabel('epoch'), 'EPOCH LAB');
  assert.equal(remotionRenderer.resolveChannelRecLabel('therapy', 'Bilim Lab'), 'BILIM LAB');

  const sb = await visualStoryboard.generateVisualStoryboard({
    topic: 'A chess strategy opens new doors',
    scenes: [{ narration: 'One calm chess strategy move reframes the whole conversation.' }],
    channel: 'chaos',
    lang: 'en',
    visualStyle: 'v2_instant'
  });

  const props = remotionRenderer.buildRemotionProps(sb, {
    channel: 'chaos',
    visualVersion: 'v2',
    characterVariant: 'long_hair_glasses'
  });
  assert.equal(props.channelRecLabel, 'CHAOS LAB');
  assert.equal(props.characterVariant, 'long_hair_glasses');
  assert.equal(props.blocks[0].character_variant, 'long_hair_glasses');

  const sbJsx = fs.readFileSync(path.join(ROOT, 'remotion', 'StoryboardVideo.jsx'), 'utf8');
  assert.ok(sbJsx.includes('export const CameraRecChannelBadge ='), 'CameraRecChannelBadge component exported');
  assert.ok(sbJsx.includes('<CameraRecChannelBadge'), 'StoryboardVideo renders CameraRecChannelBadge across V1 and V2');
  assert.ok(sbJsx.includes("backgroundColor: '#EF4444'"), 'CameraRecChannelBadge renders blinking red REC dot');
  assert.ok(sbJsx.includes('left: 44,') && sbJsx.includes('top: 44,'), 'CameraRecChannelBadge sits cleanly at top-left (y=44..88) above stage');
});
