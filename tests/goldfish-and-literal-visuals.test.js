'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const visualStoryboard = require(path.join(ROOT, 'visual-storyboard'));
const remotionRenderer = require(path.join(ROOT, 'remotion-renderer'));

const GOLDFISH_SCENES = [
  { narration: 'Everyone repeats the three-second goldfish memory myth, yet it is completely false.' },
  { narration: 'The reality is completely different: experiments prove goldfish remember learned skills for months.' },
  { narration: 'Scientists trained goldfish to push a lever at specific sound cues, and they recalled it five months later.' },
  { narration: 'The three-second myth likely spread to make cramped fishbowls seem harmless.' },
  { narration: 'Next time you hear a common animal cliche, remember real science is far more fascinating.' }
];

const FORBIDDEN_CANNED_ICONS = new Set([
  'bee_honey',
  'honeycomb',
  'shield_protect',
  'dna_evolution',
  'seed_sprout',
  'prism_light',
  'compass_map',
  'book_pages',
  'lightbulb',
  'spark_gear',
  'brain_signal',
  'eye_perception',
  'coffee_steam',
  'cosmos_space',
  'cold_splash',
  'megaphone_voice',
  'chess_strategy'
]);

test('Goldfish golden scenario renders literal goldfish, lever, fishbowl-vs-tank, calendar timeline, and crossed timer with ZERO canned filler icons', async () => {
  const mockBeatMap = {
    visual_theme: {
      style_name: 'Clean Aquatic Editorial',
      bg_color: '#FAF6EE',
      card_color: '#FFFDF8',
      accent_color: '#D97706',
      secondary_color: '#0EA5E9',
      text_color: '#1C1917',
      typography_family: 'Inter, sans-serif'
    },
    hero_word: 'myth',
    hook_visual: 'goldfish_swim',
    blocks: [
      { index: 0, start_sec: 0, end_sec: 5.5, spoken_segment: GOLDFISH_SCENES[0].narration, visual_goal: 'Show a goldfish swimming with a large crossed-out 3-second timer.', layout_hint: 'center', card_type_hint: 'diagram_stage', transition_out: 'fade' },
      { index: 1, start_sec: 5.5, end_sec: 11.2, spoken_segment: GOLDFISH_SCENES[1].narration, visual_goal: 'Display a calendar timeline highlighting months of memory.', layout_hint: 'split_horizontal', card_type_hint: 'insight_card', transition_out: 'fade' },
      { index: 2, start_sec: 11.2, end_sec: 17.0, spoken_segment: GOLDFISH_SCENES[2].narration, visual_goal: 'Illustrate a goldfish interacting with an underwater experimental lever.', layout_hint: 'full_stage', card_type_hint: 'diagram_stage', transition_out: 'fade' },
      { index: 3, start_sec: 17.0, end_sec: 22.0, spoken_segment: GOLDFISH_SCENES[3].narration, visual_goal: 'Compare a small bowl with a wide tank to show why the myth persisted.', layout_hint: 'split_horizontal', card_type_hint: 'comparison_card', transition_out: 'fade' },
      { index: 4, start_sec: 22.0, end_sec: 26.9, spoken_segment: GOLDFISH_SCENES[4].narration, visual_goal: 'Display a happy goldfish with scientific data floating around.', layout_hint: 'center', card_type_hint: 'diagram_stage', transition_out: 'fade' }
    ]
  };

  let call = 0;
  const mockAskJson = async () => {
    call++;
    if (call === 1) return mockBeatMap;
    const blockIdx = call - 2;
    if (blockIdx === 1) {
      return {
        layout: { zone: 'split_horizontal', card_type: 'insight_card', bg_color: '#FAF6EE', card_color: '#FFFDF8', accent_color: '#D97706' },
        elements: [{ id: 'cal_1', kind: 'icon', name: 'calendar_timeline', position: 'center', color: '#D97706', state: 'active' }],
        instant_visuals: [
          { trigger_phrase: 'remember learned skills for months', visual_type: 'svg_metaphor', visual_subject: 'calendar_timeline', action: 'count_surge', position: 'center_hero', enter_ratio: 0, exit_ratio: 1 }
        ],
        text_layers: { top_text: 'MONTHS OF MEMORY', body_text: GOLDFISH_SCENES[1].narration, bottom_text: '', spoken_line: GOLDFISH_SCENES[1].narration },
        emphasis: { highlight_words: ['goldfish', 'months'], highlight_count: 2, style: 'pill_accent', highlight_color: '#D97706' },
        typography: { font_family: 'Inter, sans-serif', title_size: 36, body_size: 28, weight: 'bold', alignment: 'center', text_color: '#1C1917' },
        transition_out: { type: 'fade', duration_sec: 0.25 },
        director_note: 'Show a clear calendar timeline highlighting months to debunk the three-second myth.'
      };
    }
    if (blockIdx === 2) {
      return {
        layout: { zone: 'full_stage', card_type: 'diagram_stage', bg_color: '#FAF6EE', card_color: '#FFFDF8', accent_color: '#D97706' },
        elements: [{ id: 'gl_1', kind: 'icon', name: 'goldfish_lever', position: 'center', color: '#D97706', state: 'active' }],
        instant_visuals: [
          { trigger_phrase: 'push a lever', visual_type: 'svg_metaphor', visual_subject: 'goldfish_lever', action: 'tap_ripple', position: 'center_hero', enter_ratio: 0, exit_ratio: 0.5 },
          { trigger_phrase: 'five months later', visual_type: 'svg_metaphor', visual_subject: 'calendar_timeline', action: 'count_surge', position: 'upper_right', enter_ratio: 0.5, exit_ratio: 1 }
        ],
        text_layers: { top_text: 'LEVER EXPERIMENT', body_text: GOLDFISH_SCENES[2].narration, bottom_text: '', spoken_line: GOLDFISH_SCENES[2].narration },
        emphasis: { highlight_words: ['lever', 'five'], highlight_count: 2, style: 'pill_accent', highlight_color: '#D97706' },
        typography: { font_family: 'Inter, sans-serif', title_size: 36, body_size: 28, weight: 'bold', alignment: 'center', text_color: '#1C1917' },
        transition_out: { type: 'fade', duration_sec: 0.25 },
        director_note: 'Show goldfish pushing a lever with a sound wave visual cue and a calendar icon showing five months later.'
      };
    }
    // Simulate real Gemini 429 fallback on Blocks 0, 3, and 4
    throw new Error('simulated 429');
  };

  const sb = await visualStoryboard.generateVisualStoryboard({
    topic: GOLDFISH_SCENES[0].narration,
    scenes: GOLDFISH_SCENES,
    channel: 'epoch',
    nicheId: 'epoch',
    lang: 'en',
    visualStyle: 'v2_instant',
    apiKey: 'mock-key',
    askJson: mockAskJson
  });

  const props = remotionRenderer.buildRemotionProps(sb, {
    channel: 'epoch',
    nicheId: 'epoch',
    lang: 'en',
    visualVersion: 'v2'
  });

  const allSubjects = new Set();
  for (const blk of props.blocks) {
    for (const iv of (blk.instantVisuals || [])) {
      allSubjects.add(iv.visual_subject);
      assert.equal(
        FORBIDDEN_CANNED_ICONS.has(iv.visual_subject),
        false,
        `Block ${blk.index}: forbidden canned filler icon "${iv.visual_subject}" must NEVER appear on a goldfish video`
      );
      if (iv.visual_type === 'before_after' && iv.data) {
        assert.notEqual(iv.data.before, 'OLD WAY', 'generic OLD WAY must never appear');
      }
    }
    for (const il of (blk.illustrations || [])) {
      assert.equal(
        FORBIDDEN_CANNED_ICONS.has(il.motif),
        false,
        `Block ${blk.index}: forbidden illustration motif "${il.motif}" must NEVER appear`
      );
    }
  }

  for (const required of ['goldfish_swim', 'goldfish_lever', 'fishbowl_vs_tank', 'calendar_timeline']) {
    assert.ok(
      allSubjects.has(required),
      `expected concrete motif "${required}" in rendered goldfish video, got [${[...allSubjects].join(', ')}]`
    );
  }
});

test('VectorIllustrations renders all 5 aquatic/timeline motifs and NEVER falls back to PrismLightSvg for unknown custom Gemini subjects', () => {
  const vecSrc = fs.readFileSync(path.join(ROOT, 'remotion', 'VectorIllustrations.jsx'), 'utf8');
  const cardsSrc = fs.readFileSync(path.join(ROOT, 'remotion', 'DataVisualCards.jsx'), 'utf8');

  for (const sym of ['GoldfishSwimSvg', 'GoldfishLeverSvg', 'FishbowlVsTankSvg', 'CalendarTimelineSvg', 'CrossedTimerSvg', 'DynamicTopicVisualSvg']) {
    assert.ok(vecSrc.includes(`const ${sym} =`), `VectorIllustrations defines ${sym}`);
  }
  assert.equal(vecSrc.includes('default:\n      return <PrismLightSvg'), false, 'IllustrationMotif default must NOT fall back to PrismLightSvg');
  assert.ok(vecSrc.includes('<DynamicTopicVisualSvg'), 'IllustrationMotif uses DynamicTopicVisualSvg for novel subjects');
  assert.equal(cardsSrc.includes("'OLD WAY'"), false, 'DataVisualCards no longer prints hardcoded OLD WAY');
  assert.equal(cardsSrc.includes("'NEW WAY'"), false, 'DataVisualCards no longer prints hardcoded NEW WAY');
});

test('BEAT_MAP_SCHEMA and BLOCK_DETAIL_SCHEMA have zero enum restrictions and preserve free Gemini visual_subject strings verbatim', async () => {
  const schemaText = JSON.stringify({
    beat: visualStoryboard.BEAT_MAP_SCHEMA,
    block: visualStoryboard.BLOCK_DETAIL_SCHEMA
  });
  assert.equal(schemaText.includes('"enum"'), false, 'Gemini responseSchemas must contain zero fixed enum restrictions');

  // inferHookVisual preserves arbitrary free subject strings like "x_ray_hands" or "goldfish"
  assert.equal(visualStoryboard.inferHookVisual('Compare left and right hands', 'x_ray_hands', 'Arthritis hand X-ray test'), 'x_ray_hands');
  assert.equal(visualStoryboard.inferHookVisual('Goldfish memory myth', 'goldfish', 'Goldfish in a fishbowl'), 'goldfish');

  // normalizeInstantVisuals preserves Gemini's exact free strings even when Gemini returns 1 focused cue
  const singleCue = visualStoryboard.normalizeInstantVisuals(
    [{ trigger_phrase: 'push a lever', visual_type: 'svg_metaphor', visual_subject: 'lever', action: 'tap_ripple', enter_ratio: 0, exit_ratio: 1 }],
    { index: 2, spoken_segment: 'Scientists trained goldfish to push a lever.' },
    'en',
    { topicContext: 'Goldfish lever experiment' }
  );
  assert.equal(singleCue.length, 1, '1 clean Gemini cue is preserved instead of discarded to local fallback');
  assert.equal(singleCue[0].visual_subject, 'lever', 'free Gemini subject "lever" preserved verbatim');

  // When a 1-cue Gemini block ALSO speaks a concrete number ("three-second"), append number_card as beat #2 without overwriting Gemini's beat #1 ("goldfish")
  const singleNumCue = visualStoryboard.normalizeInstantVisuals(
    [{ trigger_phrase: 'goldfish', visual_type: 'svg_metaphor', visual_subject: 'goldfish', action: 'morph_burst', enter_ratio: 0, exit_ratio: 1 }],
    { index: 0, spoken_segment: 'Everyone repeats the three-second goldfish memory myth.' },
    'en',
    { topicContext: 'Goldfish three-second memory myth', dataVisuals: true }
  );
  assert.equal(singleNumCue.length, 2, 'appends spoken number_card beat without dropping Gemini goldfish cue');
  assert.equal(singleNumCue[0].visual_subject, 'goldfish');
  assert.equal(singleNumCue[1].visual_type, 'number_card');
  assert.equal(singleNumCue[1].data.value, 3);
  assert.equal(singleNumCue[1].visual_subject, 'goldfish', 'keeps topic subject instead of injecting gauge_counter');

  // End-to-end: Gemini free subjects ("goldfish", "fishbowl", "lever", "x_ray_hands") survive through buildRemotionProps
  const freeSb = {
    topic: 'A doctor X-rayed both hands while goldfish pushed a lever in a fishbowl',
    channel: 'epoch',
    lang: 'en',
    source: 'gemini_multipass',
    hook_visual: 'x_ray_hands',
    visual_theme: { style_name: 'Clean', bg_color: '#FAF6EE', card_color: '#FFFDF8', accent_color: '#D97706', text_color: '#1C1917' },
    blocks: [
      {
        index: 0,
        start_sec: 0,
        end_sec: 3.0,
        duration_sec: 3.0,
        narration_excerpt: 'Goldfish pushed a lever inside a fishbowl while X-ray hands proved no arthritis.',
        text_layers: { top_text: 'REAL PROOF', spoken_line: 'Goldfish pushed a lever inside a fishbowl while X-ray hands proved no arthritis.' },
        instant_visuals: [
          { trigger_phrase: 'Goldfish', visual_type: 'svg_metaphor', visual_subject: 'goldfish', action: 'morph_burst', enter_ratio: 0, exit_ratio: 0.33 },
          { trigger_phrase: 'fishbowl', visual_type: 'svg_metaphor', visual_subject: 'fishbowl', action: 'swoosh_enter', enter_ratio: 0.33, exit_ratio: 0.66 },
          { trigger_phrase: 'X-ray hands', visual_type: 'svg_metaphor', visual_subject: 'x_ray_hands', action: 'unlock_pop', enter_ratio: 0.66, exit_ratio: 1.0 }
        ]
      }
    ]
  };
  const props = remotionRenderer.buildRemotionProps(freeSb, { channel: 'epoch', lang: 'en', visualVersion: 'v2' });
  const subjects = props.blocks[0].instantVisuals.map((c) => c.visual_subject);
  assert.deepEqual(subjects, ['goldfish', 'fishbowl', 'x_ray_hands'], 'free Gemini subjects flow untouched to Remotion');
});
