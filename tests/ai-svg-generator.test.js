'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const aiSvgGenerator = require(path.join(ROOT, 'ai-svg-generator'));
const visualStoryboard = require(path.join(ROOT, 'visual-storyboard'));
const remotionRenderer = require(path.join(ROOT, 'remotion-renderer'));

function makeSampleSvg(cueKey, subjectId, accent = '#10B981') {
  return {
    cue_key: cueKey,
    subject_id: subjectId,
    title: subjectId.replace(/_/g, ' ').toUpperCase(),
    layers: [
      {
        id: 'base',
        anim: 'pop',
        amp: 8,
        speed: 1,
        delay: 0,
        cx: 190,
        cy: 140,
        shapes: [
          { tag: 'ellipse', cx: 190, cy: 245, rx: 105, ry: 16, fill: '#0F172A', stroke: 'none', strokeWidth: 0, opacity: 0.16 },
          { tag: 'rect', x: 96, y: 52, width: 188, height: 168, rx: 22, fill: '#FFFFFF', stroke: '#1E293B', strokeWidth: 4 },
          { tag: 'rect', x: 96, y: 52, width: 188, height: 42, rx: 14, fill: accent, stroke: '#1E293B', strokeWidth: 4 }
        ]
      },
      {
        id: 'accent_motion',
        anim: 'pulse',
        amp: 9,
        speed: 1.2,
        delay: 0.18,
        cx: 190,
        cy: 150,
        shapes: [
          { tag: 'circle', cx: 150, cy: 150, r: 22, fill: '#F59E0B', stroke: '#1E293B', strokeWidth: 3.5 },
          { tag: 'circle', cx: 230, cy: 150, r: 22, fill: accent, stroke: '#1E293B', strokeWidth: 3.5 },
          { tag: 'line', x1: 172, y1: 150, x2: 208, y2: 150, stroke: '#1E293B', strokeWidth: 4 }
        ]
      }
    ]
  };
}

test('sanitizeSvgSpec rejects dry text-only boxes and unsafe paths while accepting rich multi-layer illustrations', () => {
  // Dry text box must be rejected
  const textOnly = {
    subject_id: 'lazy_box',
    layers: [
      {
        id: 'box',
        anim: 'pop',
        shapes: [
          { tag: 'rect', x: 40, y: 90, width: 300, height: 90, rx: 20, fill: '#FFFFFF', stroke: '#1E293B', strokeWidth: 4 },
          { tag: 'text', x: 190, y: 140, text: 'DID NOT CHANGE', fontSize: 24, fill: '#1E293B' }
        ]
      }
    ]
  };
  assert.equal(aiSvgGenerator.sanitizeSvgSpec(textOnly), null, 'single-box text-only fallback must be rejected');

  // Script-injection path must be dropped
  const badPath = aiSvgGenerator.sanitizeShape({ tag: 'path', d: 'M 10 10; alert(1)' });
  assert.equal(badPath, null, 'non-SVG path content must be sanitized out');

  // Rich 2-layer 6-shape illustration passes cleanly
  const valid = aiSvgGenerator.sanitizeSvgSpec(makeSampleSvg('b0_c0', 'calendar_multiply_three'));
  assert.ok(valid, 'rich multi-layer SVG spec passes validation');
  assert.equal(valid.viewBox, '0 0 380 280');
  assert.equal(valid.layers.length, 2);
  assert.ok(valid.stats.geoShapes >= 6);
});

test('generateVisualStoryboard runs Pass 3 custom AI SVG illustrator and preserves svg_spec all the way into Remotion props', async () => {
  const mockAskJson = async (_key, prompt) => {
    // Pass 3 AI SVG prompt
    if (/Lead Motion Vector Illustrator/i.test(prompt)) {
      const keys = [...prompt.matchAll(/cue_key="(b\d+_c\d+)"/g)].map((m) => m[1]);
      return {
        illustrations: keys.map((k, idx) => makeSampleSvg(k, `bespoke_object_${idx + 1}`, idx % 2 === 0 ? '#10B981' : '#38BDF8'))
      };
    }
    // Pass 1 beat map
    if (/Pass 1|beat/i.test(prompt)) {
      return {
        hero_word: 'frequency',
        hook_visual: 'calendar_multiply_x3',
        visual_theme: {
          style_name: 'clean_editorial',
          bg_color: '#F4FBF8',
          card_color: '#FFFFFF',
          accent_color: '#10B981',
          secondary_color: '#0EA5E9',
          text_color: '#0F172A'
        },
        blocks: [
          { index: 0, start_sec: 0, end_sec: 4.5, spoken_segment: 'Ever learn a new word and suddenly hear it three times the very same day?', visual_goal: 'Calendar multiplying into three' },
          { index: 1, start_sec: 4.5, end_sec: 10.5, spoken_segment: 'Psychologists call this the Frequency Illusion. Your attention filter changed.', visual_goal: 'Attention funnel filtering green signals from grey noise' },
          { index: 2, start_sec: 10.5, end_sec: 16.0, spoken_segment: 'Those patterns were always around you until your brain tagged them as meaningful.', visual_goal: 'Dormant grid lighting up when tagged' }
        ]
      };
    }
    // Pass 2 detail fallback trigger (proves Pass 3 still enriches all blocks cleanly!)
    return null;
  };

  const sb = await visualStoryboard.generateVisualStoryboard({
    topic: 'Ever learn a new word and suddenly hear it three times the very same day?',
    scenes: [
      { narration: 'Ever learn a new word and suddenly hear it three times the very same day?' },
      { narration: 'Psychologists call this the Frequency Illusion. Your attention filter changed.' },
      { narration: 'Those patterns were always around you until your brain tagged them as meaningful.' }
    ],
    channel: 'therapy',
    lang: 'en',
    visualStyle: 'v2_instant',
    apiKey: 'mock-key',
    askJson: mockAskJson
  });

  assert.ok(sb.ai_svg_stats && sb.ai_svg_stats.generated >= 6, `expected >= 6 bespoke AI SVGs, got ${sb.ai_svg_stats && sb.ai_svg_stats.generated}`);
  assert.ok(sb.hook_svg_spec && sb.hook_svg_spec.layers.length >= 2, 'opening hook receives bespoke svg_spec');

  const props = remotionRenderer.buildRemotionProps(sb, {
    channel: 'therapy',
    visualVersion: 'v2',
    fps: 30
  });

  assert.ok(props.blocks[0].hook_svg_spec && props.blocks[0].hook_svg_spec.layers.length >= 2, 'Remotion block 0 carries hook_svg_spec');
  const bespokeCount = props.blocks.reduce((sum, blk) => sum + (blk.instantVisuals || []).filter((iv) => iv && iv.svg_spec && iv.svg_spec.layers.length >= 2).length, 0);
  assert.ok(bespokeCount >= 6, `expected >= 6 custom svg_spec cues in Remotion props, got ${bespokeCount}`);
  assert.equal(props.blocks[1].multi_node_stage, true, 'block with 2+ bespoke SVGs automatically enables multi_node_stage');

  // Verify CustomAnimatedSvg component & wiring exist in Remotion JSX
  const vecJsx = fs.readFileSync(path.join(ROOT, 'remotion', 'VectorIllustrations.jsx'), 'utf8');
  const ivJsx = fs.readFileSync(path.join(ROOT, 'remotion', 'InstantVisualScene.jsx'), 'utf8');
  assert.ok(vecJsx.includes('export const CustomAnimatedSvg'), 'CustomAnimatedSvg exists in VectorIllustrations.jsx');
  assert.ok(ivJsx.includes('svgSpec={node.svg_spec || null}'), 'InstantVisualScene passes node.svg_spec into IllustrationMotif');
});
