'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const remotionRenderer = require(path.join(ROOT, 'remotion-renderer'));
const visualStoryboard = require(path.join(ROOT, 'visual-storyboard'));
const artDirector = require(path.join(ROOT, 'art-director'));

test('Mandatory elderly bespectacled scientist in white lab coat is active by default across ALL niches and topics', async () => {
  const vecSrc = fs.readFileSync(path.join(ROOT, 'remotion', 'VectorIllustrations.jsx'), 'utf8');
  const ivSrc = fs.readFileSync(path.join(ROOT, 'remotion', 'InstantVisualScene.jsx'), 'utf8');
  const sbSrc = fs.readFileSync(path.join(ROOT, 'remotion', 'StoryboardVideo.jsx'), 'utf8');

  // ElderlyScientistCharacterSvg exists with white lab coat, silver-white hair & beard, glasses, and 6 poses
  assert.ok(vecSrc.includes('export const ElderlyScientistCharacterSvg ='), 'ElderlyScientistCharacterSvg exported');
  assert.ok(vecSrc.includes('data-character="elderly_scientist"'), 'ElderlyScientistCharacterSvg tagged cleanly');
  assert.ok(vecSrc.includes('id="sciCoatGrad"') && vecSrc.includes('stopColor="#FFFFFF"'), 'white doctor/scientist lab coat gradient defined');
  assert.ok(vecSrc.includes('id="sciHairGrad"') && vecSrc.includes('id="sciBeardGrad"'), 'elderly silver-white hair and beard defined');
  assert.ok(vecSrc.includes('Classic Round Scholarly Scientist Eyeglasses'), 'eyeglasses rendered on scientist');
  assert.ok(vecSrc.includes("variant = 'elderly_scientist'"), 'CharacterSvg defaults to elderly_scientist');
  assert.ok(vecSrc.includes("characterVariant = 'elderly_scientist'"), 'IllustrationMotif defaults to elderly_scientist');
  assert.ok(ivSrc.includes("block.character_variant || 'elderly_scientist'"), 'InstantVisualScene defaults to elderly_scientist');
  assert.ok(sbSrc.includes("characterVariant = 'elderly_scientist'"), 'StoryboardVideo LiveMetricDock defaults to elderly_scientist');
  assert.ok(artDirector.CHARACTER_VARIANTS.includes('elderly_scientist'), 'art-director catalogs elderly_scientist');

  // Every channel & scientific/octopus/etymology/myth topic keeps elderly_scientist enabled by default
  const topics = [
    { channel: 'therapy', topic: 'Why an octopus has three hearts and a distributed brain' },
    { channel: 'epoch', topic: 'Does cracking your knuckles cause arthritis?' },
    { channel: 'chaos', topic: 'How the word nice flipped from an insult to a compliment' }
  ];
  for (const cfg of topics) {
    const sb = await visualStoryboard.generateVisualStoryboard({
      topic: cfg.topic,
      scenes: [
        { narration: 'Imagine having three hearts and a brain that extends into every arm.' },
        { narration: 'Nature was never limited to one blueprint for intelligence.' },
        { narration: 'Beneath the quiet ocean surface, evolution created a mind completely unlike our own!' }
      ],
      channel: cfg.channel,
      lang: 'en',
      visualStyle: 'v2_instant'
    });
    assert.equal(sb.no_host_character, false, `${cfg.channel}: storyboard must NOT auto-hide elderly scientist`);
    assert.match(sb.visual_theme.recurring_character, /scientist|lab coat/i, `${cfg.channel}: recurring_character describes scientist in white lab coat`);

    const props = remotionRenderer.buildRemotionProps(sb, {
      channel: cfg.channel,
      lang: 'en',
      visualVersion: 'v2'
    });
    assert.equal(props.noHostCharacter, false, `${cfg.channel}: Remotion props must enable elderly scientist`);
    assert.equal(props.characterVariant, 'elderly_scientist', `${cfg.channel}: Remotion props must pick elderly_scientist`);
    for (const blk of props.blocks) {
      assert.equal(blk.no_host_character, false, `${cfg.channel} block ${blk.index}: character visible`);
      assert.equal(blk.character_variant, 'elderly_scientist', `${cfg.channel} block ${blk.index}: consistent elderly_scientist across entire video`);
      assert.ok(blk.character_guide && blk.character_guide.alwaysVisible === true, `${cfg.channel} block ${blk.index}: character guide active`);
    }
  }
});

test('Subtitle chunker prevents orphan clause-end words like "surface," and KineticPhraseBlock prevents merged words like "neverlimited"', () => {
  const words = 'Beneath the quiet ocean surface, evolution created a mind completely unlike our own!'.split(' ');
  const tokens = words.map((w, idx) => ({
    word: w,
    spokenFrame: idx * 10,
    appearFrame: idx * 10,
    isHighlighted: w === 'surface,' || w === 'mind' || w === 'own!'
  }));

  const chunks = remotionRenderer.chunkTokensForKineticFlow(tokens, 158, 30, { isLastBlock: true });
  assert.ok(chunks.length >= 2 && chunks.length <= 4, `expected 2-4 clean subtitle chunks, got ${chunks.length}`);

  // Chunk 0 must keep "surface," attached to "Beneath the quiet ocean surface," — never stranded as chunk 1's first word!
  const chunkTexts = chunks.map((c) => c.tokens.map((t) => t.word).join(' '));
  assert.equal(chunkTexts[0], 'Beneath the quiet ocean surface,', `expected complete opening clause, got: ${JSON.stringify(chunkTexts)}`);
  for (const ch of chunks) {
    const firstWord = ch.tokens[0] && ch.tokens[0].word;
    assert.equal(/[,;:]$/.test(String(firstWord || '')), false, `no chunk may start with an orphan comma/semicolon word (got "${firstWord}")`);
  }

  // KineticPhraseBlock uses layout-safe scale (<= 1.05 on scale_pulse) and wide horizontal gap (24px) so adjacent highlighted words never collide
  const sbSrc = fs.readFileSync(path.join(ROOT, 'remotion', 'StoryboardVideo.jsx'), 'utf8');
  assert.ok(sbSrc.includes("gap: '12px 24px'"), 'KineticPhraseBlock provides 24px horizontal gap between words');
  assert.equal(sbSrc.includes('isScalePulse ? (1.02 + 0.16 * hlPop)'), false, 'removed oversized 1.18 CSS transform scale that collided adjacent words');
  assert.ok(sbSrc.includes('isScalePulse ? (1.0 + 0.05 * hlPop)'), 'scale_pulse uses layout-safe <=1.05 scale');
});

test('Final scene animates across 3 evolving phases and scene transitions avoid nested borders and callout overlap', () => {
  const vecSrc = fs.readFileSync(path.join(ROOT, 'remotion', 'VectorIllustrations.jsx'), 'utf8');
  const ivSrc = fs.readFileSync(path.join(ROOT, 'remotion', 'InstantVisualScene.jsx'), 'utf8');

  // OceanMindFinaleSvg uses durationInFrames to drive continuous 3-phase finale progression
  assert.ok(vecSrc.includes('const OceanMindFinaleSvg = ({ frame, fps, durationInFrames = 150'), 'OceanMindFinaleSvg accepts durationInFrames');
  assert.ok(vecSrc.includes('const surfaceY = 76 - prog * 34;'), 'Phase 1 glides beneath ocean surface waves');
  assert.ok(vecSrc.includes('const branchProg = clamp01(') && vecSrc.includes('const bloomProg = clamp01('), 'Phase 2 & 3 evolve neural filaments and bloom distributed constellation');
  assert.ok(vecSrc.includes('<OceanMindFinaleSvg frame={frame} fps={fps} durationInFrames={durationInFrames}'), 'DynamicTopicVisualSvg passes durationInFrames to OceanMindFinaleSvg');

  // InstantVisualScene gives callout_text clean 68px bottom clearance and removes nested stageVariantIdx === 2 borders
  assert.ok(ivSrc.includes('paddingBottom: hasCalloutPill ? 68 : 0'), 'InstantVisualScene reserves 68px clearance above callout_text pill');
  assert.ok(ivSrc.includes('const cueFadeIn = (node.alreadyOnStage || sameFamilyContinuation)'), 'InstantVisualScene smooths sequential cue transitions');
  assert.equal(ivSrc.includes('borderRadius: 48,'), false, 'removed nested bordered box from stageVariantIdx === 2 backdrop');
});
