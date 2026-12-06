'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const artDirector = require('../art-director');
const remotionRenderer = require('../remotion-renderer');

test('Remotion StoryboardVideo removes fixed 6-row template skeleton and implements 5 freeform open compositions', () => {
  const jsx = fs.readFileSync(path.join(__dirname, '..', 'remotion', 'StoryboardVideo.jsx'), 'utf8');

  // Old repetitive template skeleton elements must be gone
  assert.ok(!jsx.includes('subtitleCorridor'), 'no heavy empty subtitle box corridor');
  assert.ok(!jsx.includes('progressBar'), 'no repetitive thin bottom progress bar');
  assert.ok(!jsx.includes('bottomLabel'), 'no repetitive bottom pill bar');
  assert.ok(!jsx.includes('stepBar'), 'no repetitive top step segment bar');

  // All 5 freeform open-canvas compositions + dynamic kinetic typography + action tags must exist
  for (const mode of artDirector.COMPOSITION_MODES) {
    assert.ok(jsx.includes(`compMode === '${mode}'`), `implements freeform composition ${mode}`);
  }
  assert.ok(jsx.includes('const KineticPhraseBlock ='), 'embedded kinetic phrase typography component exists');
  assert.ok(jsx.includes('const ActionTagStrip ='), 'contextual action tag strip exists');
});

test('chunkTokensForKineticFlow splits spoken blocks into audio-synced 3-5 word kinetic phrases and auto-highlights numbers', () => {
  const sb = {
    topic: '3000 yıllık bal ve 120 BPM kalp ritmi',
    channel: 'therapy',
    blocks: [
      {
        index: 0,
        duration_sec: 4.0,
        text_layers: {
          body_text: 'Kulaklıktaki 120 BPM şarkı kalp atışını fark etmeden kendi ritmine çeker.'
        },
        emphasis: { highlight_words: ['kalp', 'ritmine'] },
        elements: []
      }
    ]
  };
  const sceneAudio = [
    {
      duration: 4.0,
      words: [
        { word: 'Kulaklıktaki', start: 0.0, end: 0.35 },
        { word: '120', start: 0.4, end: 0.7 },
        { word: 'BPM', start: 0.75, end: 1.0 },
        { word: 'şarkı', start: 1.05, end: 1.35 },
        { word: 'kalp', start: 1.45, end: 1.8 },
        { word: 'atışını', start: 1.85, end: 2.2 },
        { word: 'fark', start: 2.25, end: 2.5 },
        { word: 'etmeden', start: 2.55, end: 2.95 },
        { word: 'kendi', start: 3.0, end: 3.3 },
        { word: 'ritmine', start: 3.35, end: 3.7 },
        { word: 'çeker.', start: 3.72, end: 4.0 }
      ]
    }
  ];

  const props = remotionRenderer.buildRemotionProps(sb, { sceneAudio, fps: 30 });
  const blk = props.blocks[0];
  assert.ok(Array.isArray(blk.phraseChunks) && blk.phraseChunks.length >= 2, 'splits 11 words into multiple kinetic chunks');
  assert.equal(blk.phraseChunks[0].fromFrame, 0);
  assert.equal(blk.phraseChunks[blk.phraseChunks.length - 1].toFrame, blk.durationInFrames);

  // Monotonic non-overlapping chunks covering all words
  let totalWords = 0;
  for (let i = 0; i < blk.phraseChunks.length; i++) {
    const ch = blk.phraseChunks[i];
    assert.ok(ch.tokens.length >= 2 && ch.tokens.length <= 5, `chunk ${i} concise (${ch.tokens.length} words)`);
    assert.ok(ch.toFrame > ch.fromFrame);
    if (i > 0) assert.equal(ch.fromFrame, blk.phraseChunks[i - 1].toFrame, 'contiguous phrase transitions');
    totalWords += ch.tokens.length;
  }
  assert.equal(totalWords, 11);

  // Numeric token "120" auto-highlighted alongside keyword "kalp"
  const numTok = blk.tokens.find((t) => t.word === '120');
  const keyTok = blk.tokens.find((t) => t.word === 'kalp');
  assert.ok(numTok && numTok.isNumber && numTok.isHighlighted, 'numbers auto-highlighted');
  assert.ok(keyTok && keyTok.isHighlighted && keyTok.audioSynced, 'keywords audio-synced');
});

test('FREEFORM_SAFE_BOUNDS protects Reels/Shorts/TikTok right, bottom, and top status-bar margins', () => {
  const b = remotionRenderer.FREEFORM_SAFE_BOUNDS;
  assert.ok(b.xMin >= 60);
  assert.ok(1080 - b.xMax >= 120, 'right UI button margin >= 120px');
  assert.ok(b.yMin >= 120, 'top status-bar safe margin >= 120px (fixed top hook banner removed)');
  assert.ok(1920 - b.yMax >= 240, 'bottom platform UI margin >= 240px without leaving bottom 35% empty');
});

test('Art Director produces varied freeform composition modes and concise action tags, and Remotion skips duplicate ASS burn', () => {
  const ad = artDirector.buildLocalArtDirection({
    topic: 'Efsane vs Gerçek: Trafik yanılgısı',
    scenes: [
      { narration: 'Yan şerit hep hızlı görünür ama bu bir yanılgı!' },
      { narration: 'Nasıl olur da beynin seni bu kadar kolay yönlendirir?' },
      { narration: 'Sonuç olarak sabırlı kalmak zaman kazandırır.' }
    ],
    channel: 'chaos'
  });
  assert.equal(ad.scenes.length, 3);
  assert.ok(new Set(ad.scenes.map((s) => s.composition_mode)).size >= 2, 'varies composition_mode across scenes');
  for (const sc of ad.scenes) {
    assert.ok(artDirector.COMPOSITION_MODES.includes(sc.composition_mode));
    assert.ok(Array.isArray(sc.action_tags) && sc.action_tags.length >= 1);
    for (const tg of sc.action_tags) {
      assert.ok(artDirector.ACTION_TAG_KINDS.includes(tg.kind));
      assert.ok(tg.text.length > 0 && tg.text.length <= 18);
    }
  }

  const docRunSrc = fs.readFileSync(path.join(__dirname, '..', 'documentary-run.js'), 'utf8');
  assert.ok(docRunSrc.includes('const gradeVf = appliedVariation.remotion_used'), 'skips duplicate ASS subtitle box when Remotion embeds kinetic typography');
});
