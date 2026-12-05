'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const remotionRenderer = require('../remotion-renderer');

const ROOT = path.join(__dirname, '..');

test('Remotion subtitles keep 100% of ElevenLabs spoken words even when Gemini body_text is shortened', () => {
  const sb = {
    topic: 'Cold water facial nerve reflex',
    channel: 'therapy',
    lang: 'en',
    blocks: [
      {
        start_sec: 0,
        end_sec: 4.8,
        duration_sec: 4.8,
        // Shortened Gemini summary (only 5 words) — MUST NOT drop the other 6 spoken words!
        text_layers: { body_text: 'Mammalian dive reflex triggered instantly.' },
        emphasis: { highlight_words: ['cold contact', 'dive reflex', 'nerves'] },
        elements: [{ kind: 'character', position: 'left' }],
        word_timings: [
          { word: 'Cold', norm: 'cold', localStart: 0.0, localEnd: 0.3 },
          { word: 'contact', norm: 'contact', localStart: 0.35, localEnd: 0.7 },
          { word: 'instantly', norm: 'instantly', localStart: 0.75, localEnd: 1.2 },
          { word: 'triggers', norm: 'triggers', localStart: 1.25, localEnd: 1.6 },
          { word: 'the', norm: 'the', localStart: 1.65, localEnd: 1.8 },
          { word: 'mammalian', norm: 'mammalian', localStart: 1.85, localEnd: 2.35 },
          { word: 'dive', norm: 'dive', localStart: 2.4, localEnd: 2.7 },
          { word: 'reflex', norm: 'reflex', localStart: 2.75, localEnd: 3.15 },
          { word: 'through', norm: 'through', localStart: 3.2, localEnd: 3.5 },
          { word: 'facial', norm: 'facial', localStart: 3.55, localEnd: 3.95 },
          { word: 'nerves.', norm: 'nerves', localStart: 4.0, localEnd: 4.5 },
          // Boundary-bleed word from next block (at 4.76s) — should be cleaned so it isn't duplicated
          { word: 'This', norm: 'this', localStart: 4.76, localEnd: 4.8 }
        ]
      },
      {
        start_sec: 4.8,
        end_sec: 8.8,
        duration_sec: 4.0,
        text_layers: { body_text: 'Heart rate slows down.' },
        emphasis: { highlight_words: ['heart rate'] },
        elements: [{ kind: 'character', position: 'left' }],
        word_timings: [
          { word: 'This', norm: 'this', localStart: 0.0, localEnd: 0.25 },
          { word: 'reflex', norm: 'reflex', localStart: 0.3, localEnd: 0.7 },
          { word: 'calms', norm: 'calms', localStart: 0.75, localEnd: 1.15 },
          { word: 'your', norm: 'your', localStart: 1.2, localEnd: 1.45 },
          { word: 'heart', norm: 'heart', localStart: 1.5, localEnd: 1.85 },
          { word: 'rate', norm: 'rate', localStart: 1.9, localEnd: 2.3 },
          { word: 'right', norm: 'right', localStart: 2.35, localEnd: 2.7 },
          { word: 'now.', norm: 'now', localStart: 2.75, localEnd: 3.2 }
        ]
      }
    ]
  };

  const props = remotionRenderer.buildRemotionProps(sb, { fps: 30, lang: 'en' });

  // Block 0 must contain ALL 11 real spoken words (and strip the boundary-bleed "This")
  const b0Words = props.blocks[0].tokens.map((t) => t.word);
  assert.deepEqual(b0Words, [
    'Cold', 'contact', 'instantly', 'triggers', 'the', 'mammalian', 'dive', 'reflex', 'through', 'facial', 'nerves.'
  ]);
  // Multi-word highlight "cold contact" matches both "Cold" and "contact"
  assert.equal(props.blocks[0].tokens[0].isHighlighted, true);
  assert.equal(props.blocks[0].tokens[1].isHighlighted, true);

  // Every phrase chunk reveals cumulatively right before audio without 2-second freezes
  const flattened = props.blocks[0].phraseChunks.flatMap((c) => c.tokens.map((t) => t.word));
  assert.deepEqual(flattened, b0Words, '100% of spoken words appear across cumulative chunks');
  assert.equal(props.blocks[0].phraseChunks[0].tokens[0].word, 'Cold');
  assert.equal(props.blocks[0].phraseChunks[0].tokens[0].revealFrame, 0);

  // Block 1 contains ALL 8 real spoken words
  assert.deepEqual(
    props.blocks[1].tokens.map((t) => t.word),
    ['This', 'reflex', 'calms', 'your', 'heart', 'rate', 'right', 'now.']
  );
});

test('NerveSignalSvg uses clean biological neuron anatomy and StoryboardVideo removes stacked card clutter & keeps radiant finale', () => {
  const svg = fs.readFileSync(path.join(ROOT, 'remotion', 'VectorIllustrations.jsx'), 'utf8');
  assert.ok(svg.includes('neuronSomaGrad'), 'NerveSignalSvg renders clean biological neuron soma & myelinated axon');
  assert.ok(!svg.includes('Facial eye-area sensory nerve branches'), 'removed weird googly-eye stick-figure nerve drawing');

  const jsx = fs.readFileSync(path.join(ROOT, 'remotion', 'StoryboardVideo.jsx'), 'utf8');
  // editorial_offset no longer stacks 3 separate VisualStagePanel cards + duplicate mini-icon
  const edStart = jsx.indexOf("compMode === 'editorial_offset'");
  const edEnd = jsx.indexOf("compMode === 'focus_callout'");
  const edSlice = jsx.slice(edStart, edEnd);
  const edPanels = (edSlice.match(/<VisualStagePanel/g) || []).length;
  assert.equal(edPanels, 1, 'editorial_offset uses 1 clean panoramic stage panel instead of stacked card clutter');

  // Redundant bottom-right beat pill removed; borderless bottom flow ribbon; radiant closing finale present
  assert.ok(!jsx.includes('Bottom-inner dynamic per-second concept chip'), 'no redundant bottom-right beat pill clutter');
  assert.ok(jsx.includes('Boolean(block.isLast)'), 'keeps closing scene bright, radiant, and animated');
  assert.ok(jsx.includes('FIXED_SUBTITLE_ANCHOR'), 'preserves fixed subtitle position untouched');
});
