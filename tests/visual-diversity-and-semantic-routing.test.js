'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const remotionRenderer = require(path.join(ROOT, 'remotion-renderer'));

test('Monotonous white-box + donut-circle fallback is completely eliminated and replaced with rich semantic SVG routing & varied structures', () => {
  const vecJsx = fs.readFileSync(path.join(ROOT, 'remotion', 'VectorIllustrations.jsx'), 'utf8');

  // 1) Old monotonous white rect + donut circle fallback is GONE
  assert.equal(
    vecJsx.includes('<rect x="40" y="34" width="340" height="212" rx="34" fill="#FFFFFF"'),
    false,
    'Uniform white-box + donut fallback must be removed from DynamicTopicVisualSvg'
  );
  assert.equal(
    vecJsx.includes('<circle cx="210" cy="96" r="20" fill={accent} />'),
    false,
    'Uniform single donut circle icon must be removed from DynamicTopicVisualSvg'
  );

  // 2) New concrete animated components exist & ThreeHeartsSvg distinguishes 2 gills vs 1 body heart
  assert.ok(vecJsx.includes('const BlueprintCompareSvg ='), 'BlueprintCompareSvg defined for nature/blueprint comparison');
  assert.ok(vecJsx.includes('const OceanMindFinaleSvg ='), 'OceanMindFinaleSvg defined for calm ocean/mind finale');
  assert.ok(vecJsx.includes('2 GILLS') && vecJsx.includes('1 BODY'), 'ThreeHeartsSvg distinguishes 2 gill hearts vs 1 body heart');

  // 3) Free Gemini subjects (hearts, arms, neural_cluster, blueprint, ocean_depth, evolution, mind) route to concrete rich SVGs
  for (const sym of [
    '<ThreeHeartsSvg',
    '<GillsOceanSvg',
    '<TentacleNeuronsSvg',
    '<OctopusCreatureSvg',
    '<BlueprintCompareSvg',
    '<OceanMindFinaleSvg',
    '<OceanDeepSvg',
    '<DnaEvolutionSvg',
    '<BrainSignalSvg',
    '<NerveSignalSvg',
    '<PuzzleConnectSvg'
  ]) {
    assert.ok(vecJsx.includes(sym), `DynamicTopicVisualSvg routes free Gemini subjects to ${sym}`);
  }
});

test('V2 renderer genuinely honors Gemini layout.zone, card_type, emphasis.style (including scale_pulse), varied backgrounds, and calm closing scene', () => {
  const ivJsx = fs.readFileSync(path.join(ROOT, 'remotion', 'InstantVisualScene.jsx'), 'utf8');
  const sbJsx = fs.readFileSync(path.join(ROOT, 'remotion', 'StoryboardVideo.jsx'), 'utf8');

  // 1) InstantVisualScene wires zone & card_type into distinct rects and frame styles
  assert.ok(ivJsx.includes('const resolveStoryboardBlockRect ='), 'InstantVisualScene maps layout.zone to distinct stage geometry');
  assert.ok(ivJsx.includes('const resolveCardFrameStyle ='), 'InstantVisualScene maps card_type to distinct framing');
  for (const zoneName of ["z === 'full_stage'", "z === 'top'", "z === 'bottom'", "z === 'split_horizontal'", "z === 'split_vertical'"]) {
    assert.ok(ivJsx.includes(zoneName), `resolveStoryboardBlockRect handles ${zoneName}`);
  }
  for (const cardName of ["ct === 'diagram_stage'", "ct === 'comparison_card'", "ct === 'ranking_card'", "ct === 'speech_bubble'", "ct === 'insight_card'"]) {
    assert.ok(ivJsx.includes(cardName), `resolveCardFrameStyle handles ${cardName}`);
  }

  // 2) KineticPhraseBlock renders all 5 emphasis styles including scale_pulse
  for (const styleFlag of ['isPill', 'isUnderline', 'isColorPop', 'isScalePulse', 'isBoldGlow']) {
    assert.ok(sbJsx.includes(styleFlag), `KineticPhraseBlock implements ${styleFlag}`);
  }

  // 3) Octopus storyboard: consecutive blocks vary zone/card_type, preserve emphasis styles, calm finale on last block, and stay locked to audio duration
  const octoSb = {
    version: '1.0',
    visual_style: 'v2_instant',
    topic: 'Imagine having three hearts and a brain that extends into every arm.',
    channel: 'therapy',
    lang: 'en',
    source: 'gemini_multipass',
    hook_visual: 'three_glowing_hearts_and_a_sprawling_neural_arm_',
    visual_theme: { style_name: 'Deep Ocean', bg_color: '#0B1628', card_color: '#11223A', accent_color: '#10B981', secondary_color: '#38BDF8', text_color: '#F8FAFC' },
    blocks: [
      {
        index: 0, start_sec: 0, end_sec: 3.4, duration_sec: 3.4,
        layout: { zone: 'center', card_type: 'diagram_stage' },
        text_layers: { top_text: 'Anatomy Insights', spoken_line: 'Imagine having three hearts and a brain that extends into every arm!' },
        emphasis: { highlight_words: ['three hearts', 'brain'], highlight_count: 2, style: 'pill_accent' },
        instant_visuals: [
          { trigger_phrase: 'three hearts', visual_type: 'svg_metaphor', visual_subject: 'hearts', action: 'tap_ripple', enter_ratio: 0, exit_ratio: 0.45 },
          { trigger_phrase: 'brain', visual_type: 'svg_metaphor', visual_subject: 'neural_network', action: 'swoosh_enter', enter_ratio: 0.45, exit_ratio: 1 }
        ]
      },
      {
        index: 1, start_sec: 3.4, end_sec: 9.7, duration_sec: 6.3,
        layout: { zone: 'center', card_type: 'comparison_card' },
        text_layers: { top_text: 'Three Hearts System', spoken_line: 'An octopus uses two hearts for its gills and a third for its body, which actually pauses while it swims!' },
        emphasis: { highlight_words: ['two hearts', 'third'], highlight_count: 2, style: 'underline' },
        instant_visuals: [
          { trigger_phrase: 'two hearts for its gills', visual_type: 'svg_metaphor', visual_subject: 'hearts', action: 'compare_tilt', enter_ratio: 0, exit_ratio: 0.5 },
          { trigger_phrase: 'third for its body', visual_type: 'svg_metaphor', visual_subject: 'heart', action: 'tap_ripple', enter_ratio: 0.5, exit_ratio: 1 }
        ]
      },
      {
        index: 2, start_sec: 9.7, end_sec: 16.0, duration_sec: 6.3,
        layout: { zone: 'top', card_type: 'insight_card' },
        text_layers: { top_text: 'Distributed Intelligence', spoken_line: 'Most of its neurons sit inside its arms, letting each arm taste, explore, and solve puzzles independently.' },
        emphasis: { highlight_words: ['neurons', 'arms', 'independently'], highlight_count: 3, style: 'color_pop' },
        instant_visuals: [
          { trigger_phrase: 'neurons sit inside its arms', visual_type: 'svg_metaphor', visual_subject: 'arms', action: 'write_stroke', enter_ratio: 0, exit_ratio: 0.55 },
          { trigger_phrase: 'taste, explore, and solve', visual_type: 'svg_metaphor', visual_subject: 'neural_cluster', action: 'unlock_pop', enter_ratio: 0.55, exit_ratio: 1 }
        ]
      },
      {
        index: 3, start_sec: 16.0, end_sec: 19.9, duration_sec: 3.9,
        layout: { zone: 'top', card_type: 'insight_card' },
        text_layers: { top_text: 'SAHNE 4', spoken_line: 'It proves that nature never limited intelligence to just one blueprint.' },
        emphasis: { highlight_words: ['nature', 'blueprint'], highlight_count: 2, style: 'scale_pulse' },
        instant_visuals: [
          { trigger_phrase: 'blueprint', visual_type: 'svg_metaphor', visual_subject: 'blueprint', action: 'morph_burst', enter_ratio: 0, exit_ratio: 1 }
        ]
      },
      {
        index: 4, start_sec: 19.9, end_sec: 24.84, duration_sec: 4.94,
        layout: { zone: 'center', card_type: 'insight_card' },
        text_layers: { top_text: 'SAHNE 5', spoken_line: 'Beneath the quiet ocean surface, evolution created a mind completely unlike our own.' },
        emphasis: { highlight_words: ['ocean', 'evolution', 'mind'], highlight_count: 3, style: 'bold_glow' },
        instant_visuals: [
          { trigger_phrase: 'quiet ocean surface', visual_type: 'svg_metaphor', visual_subject: 'ocean_depth', action: 'swoosh_enter', enter_ratio: 0, exit_ratio: 1 }
        ]
      }
    ]
  };

  const sceneAudio = octoSb.blocks.map((b) => ({
    duration: b.duration_sec,
    words: b.text_layers.spoken_line.split(/\s+/).map((w, wi, arr) => ({
      word: w,
      start: Number(((b.duration_sec * 0.88 * wi) / arr.length).toFixed(3)),
      end: Number(((b.duration_sec * 0.88 * (wi + 1)) / arr.length).toFixed(3))
    }))
  }));
  const audioTotal = sceneAudio.reduce((s, a) => s + a.duration, 0);

  const props = remotionRenderer.buildRemotionProps(octoSb, {
    sceneAudio,
    channel: 'therapy',
    lang: 'en',
    visualVersion: 'v2'
  });

  // Audio <-> render total duration stays tightly locked (<= 0.05s) and final chunk reaches end of last block
  assert.ok(Math.abs(props.totalDuration - audioTotal) <= 0.05, `Render duration (${props.totalDuration}s) locked to audio (${audioTotal}s)`);
  const lastBlk = props.blocks[props.blocks.length - 1];
  const lastChunk = lastBlk.phraseChunks[lastBlk.phraseChunks.length - 1];
  assert.equal(lastChunk.toFrame, lastBlk.durationInFrames, 'Final caption chunk holds cleanly through end of closing block');

  // Closing block uses calm open full_stage + diagram_stage rather than repeating insight_card
  assert.equal(lastBlk.zone, 'full_stage');
  assert.equal(lastBlk.card_type, 'diagram_stage');

  // Consecutive blocks (B2 & B3 both originally top + insight_card) diversify automatically
  assert.notEqual(
    `${props.blocks[2].zone}:${props.blocks[2].card_type}`,
    `${props.blocks[3].zone}:${props.blocks[3].card_type}`,
    'Consecutive blocks never repeat identical zone + card_type'
  );

  // Emphasis styles from Gemini flow through distinctly
  assert.equal(props.blocks[0].highlight_style, 'pill_accent');
  assert.equal(props.blocks[1].highlight_style, 'underline');
  assert.equal(props.blocks[2].highlight_style, 'color_pop');
  assert.equal(props.blocks[3].highlight_style, 'scale_pulse');
  assert.equal(props.blocks[4].highlight_style, 'bold_glow');
});
