'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const visualStoryboard = require(path.join(ROOT, 'visual-storyboard'));
const remotionRenderer = require(path.join(ROOT, 'remotion-renderer'));
const audioPacing = require(path.join(ROOT, 'audio-pacing'));

const KNUCKLE_SCENES = [
  { narration: 'A doctor cracked only his left hand for sixty years to test the arthritis myth.' },
  { narration: 'The medical fact: that pop comes from tiny gas bubbles forming inside joint fluid, not grinding bones.' },
  { narration: 'For six decades he popped his left knuckles every day while leaving his right hand untouched.' },
  { narration: 'When doctors compared left and right hand X-ray scans, both hands showed zero difference in arthritis.' },
  { narration: 'Larger clinical studies later confirmed the exact same evidence and earned him an Ig Nobel Prize.' }
];

const FORBIDDEN_OFFTOPIC_MEDICAL = new Set([
  'chess_strategy',
  'seed_sprout',
  'mirror_reflection',
  'compass_map',
  'coffee_steam',
  'cosmos_space',
  'cold_splash',
  'megaphone_voice'
]);

test('Gemini storyboard theme, layout, elements, director_note, and medical visuals flow directly into Remotion without forced canned EventDrama templates', async () => {
  const mockBeatMap = {
    visual_theme: {
      style_name: 'Scientific Clean Editorial',
      bg_color: '#FAF6EE',
      card_color: '#FFFDF8',
      accent_color: '#D97706',
      secondary_color: '#4B5563',
      text_color: '#1C1917',
      typography_family: 'Inter, sans-serif'
    },
    hero_word: 'myth',
    hook_visual: 'hand_joint',
    blocks: KNUCKLE_SCENES.map((s, i) => ({
      index: i,
      start_sec: i * 5,
      end_sec: (i + 1) * 5,
      spoken_segment: s.narration,
      visual_goal: i === 0
        ? 'Introduce left hand knuckle anatomy and 60-year counter'
        : i === 1
          ? 'Show synovial joint fluid forming nitrogen gas bubbles'
          : i === 2
            ? 'Show 60-year daily calendar experiment'
            : i === 3
              ? 'Compare left and right hand X-ray scans side by side'
              : 'Show verified clinical study research report',
      layout_hint: i % 2 === 0 ? 'center' : 'split_horizontal',
      card_type_hint: i === 3 ? 'comparison_card' : 'diagram_stage',
      transition_out: 'fade'
    }))
  };

  let callCount = 0;
  const mockAskJson = async () => {
    callCount++;
    if (callCount === 1) return mockBeatMap;
    const idx = callCount - 2;
    if (idx === 0) {
      return {
        layout: { zone: 'center', card_type: 'diagram_stage', bg_color: '#FAF6EE', card_color: '#FFFDF8', accent_color: '#D97706' },
        elements: [
          { id: 'hand_1', kind: 'icon', name: 'left_hand_anatomy', position: 'center', color: '#1C1917', state: 'active' },
          { id: 'counter_1', kind: 'badge', name: 'sixty_years_counter', position: 'top-right', color: '#D97706', state: 'active' }
        ],
        instant_visuals: [
          { trigger_phrase: 'left hand', visual_type: 'svg_metaphor', visual_subject: 'prism_light', action: 'tap_ripple', position: 'center', enter_ratio: 0, exit_ratio: 0.5 },
          { trigger_phrase: 'sixty years', visual_type: 'number_card', visual_subject: 'compass_map', data: { value: 60, word: 'Years' }, action: 'count_surge', position: 'center_hero', enter_ratio: 0.5, exit_ratio: 1 }
        ],
        text_layers: {
          top_text: 'THE 60-YEAR EXPERIMENT',
          body_text: KNUCKLE_SCENES[0].narration,
          bottom_text: '60 years',
          spoken_line: KNUCKLE_SCENES[0].narration
        },
        emphasis: { highlight_words: ['left hand', 'sixty years'], highlight_count: 2, style: 'color_pop', highlight_color: '#D97706' },
        typography: { font_family: 'Inter, sans-serif', title_size: 36, body_size: 24, weight: 'bold', alignment: 'center', text_color: '#1C1917' },
        transition_out: { type: 'fade', duration_sec: 0.3 },
        director_note: 'Left hand anatomy fades in alongside a ticking sixty-year counter.'
      };
    }
    // Simulate partial Pass 2 fallback on blocks 1..4 just like real 429 fallback
    throw new Error('simulated 429 rate limit');
  };

  const sb = await visualStoryboard.generateVisualStoryboard({
    topic: KNUCKLE_SCENES[0].narration,
    scenes: KNUCKLE_SCENES,
    channel: 'epoch',
    nicheId: 'epoch',
    lang: 'en',
    visualStyle: 'v2_instant',
    apiKey: 'mock-key',
    askJson: mockAskJson
  });

  // Pass a conflicting dark artDirection (deep_ocean_science) to verify Gemini's storyboard theme is NOT overwritten
  const conflictingDarkArt = {
    theme_preset: 'deep_ocean_science',
    lang: 'en',
    palette: {
      is_dark: true,
      bg_primary: '#0B132B',
      bg_secondary: '#1C2541',
      bg_texture: 'organic_topography',
      surface_bg: '#162040',
      accent_primary: '#48CAE4',
      accent_secondary: '#90E0EF',
      text_primary: '#F8FAFC',
      highlight_bg: '#22D3EE',
      highlight_text: '#0F172A'
    },
    scenes: KNUCKLE_SCENES.map((_, i) => ({
      index: i,
      stage_layout: 'immersive_hero',
      composition_mode: 'hero_center_open',
      camera_motion: 'slow_push_in',
      scene_accent: '#48CAE4',
      scene_bg_tint: '#0B132B'
    }))
  };

  const props = remotionRenderer.buildRemotionProps(sb, {
    channel: 'epoch',
    nicheId: 'epoch',
    artDirection: conflictingDarkArt,
    visualVersion: 'v2'
  });

  // 1) Gemini visual_theme colors & typography preserved (not overwritten by deep_ocean_science!)
  assert.equal(props.theme.theme_source, 'storyboard_visual_theme');
  assert.equal(props.theme.bg_color, '#FAF6EE', 'storyboard bg_color preserved');
  assert.equal(props.theme.card_color, '#FFFDF8', 'storyboard card_color preserved');
  assert.equal(props.theme.accent_color, '#D97706', 'storyboard accent_color preserved');
  assert.equal(props.theme.is_dark, false, 'light editorial storyboard stays light');
  assert.equal(props.theme.font_family, 'Inter, sans-serif', 'storyboard typography_family preserved');

  // 2) Storyboard block fields wired into Remotion props + mandatory elderly_scientist enabled + canned EventDramaScene NOT forced
  assert.equal(props.noHostCharacter, false);
  assert.equal(props.characterVariant, 'elderly_scientist');
  assert.equal(props.blocks[0].scene_title, 'THE 60-YEAR EXPERIMENT');
  assert.equal(props.blocks[1].scene_title, '', 'generic SAHNE 2 placeholder stripped from scene_title');
  assert.match(props.blocks[0].director_note, /sixty-year counter/i);
  assert.ok(Array.isArray(props.blocks[0].elements) && props.blocks[0].elements.length >= 2);
  assert.equal(props.blocks[0].card_type, 'diagram_stage');
  assert.equal(props.blocks[0].zone, 'center');

  // Number card normalized data.word -> data.label so 60 Years renders properly
  const numCue = props.blocks[0].instantVisuals.find((c) => c.visual_type === 'number_card');
  assert.ok(numCue, 'Block 0 keeps Gemini 60 Years number_card');
  assert.equal(numCue.data.value, 60);
  assert.equal(numCue.data.label, 'Years');

  const emittedSubjects = new Set();
  for (let i = 0; i < props.blocks.length; i++) {
    const blk = props.blocks[i];
    assert.equal(Boolean(blk.event_drama && blk.event_drama.useDedicatedDrama), false, `block ${i} must render Gemini storyboard visuals, NOT canned cracking box/dominos`);
    for (const iv of blk.instantVisuals) {
      emittedSubjects.add(iv.visual_subject);
      assert.equal(FORBIDDEN_OFFTOPIC_MEDICAL.has(iv.visual_subject), false, `block ${i}: off-topic "${iv.visual_subject}" forbidden`);
    }
    if (i > 0) {
      const prevLastAction = props.blocks[i - 1].instantVisuals.at(-1).action;
      const curFirstAction = blk.instantVisuals[0].action;
      assert.notEqual(curFirstAction, prevLastAction, `block ${i} must vary action from block ${i - 1}`);
    }
  }

  // 3) Concrete medical / anatomy / experiment motifs matched across scenes
  const medicalHits = ['hand_joint', 'synovial_bubbles', 'xray_compare', 'clinical_study', 'calendar_years']
    .filter((m) => emittedSubjects.has(m));
  assert.ok(
    medicalHits.length >= 4,
    `expected at least 4 concrete medical/experiment motifs, got [${[...emittedSubjects].join(', ')}]`
  );
});

test('InstantVisualScene & VectorIllustrations wire medical motifs, hide host in character-free mode, and avoid forced canned templates', () => {
  const v2Src = fs.readFileSync(path.join(ROOT, 'remotion', 'InstantVisualScene.jsx'), 'utf8');
  const vecSrc = fs.readFileSync(path.join(ROOT, 'remotion', 'VectorIllustrations.jsx'), 'utf8');

  for (const sym of ['HandJointSvg', 'SynovialBubblesSvg', 'XrayCompareSvg', 'ClinicalStudySvg', 'CalendarYearsSvg']) {
    assert.ok(vecSrc.includes(`const ${sym} =`), `VectorIllustrations defines ${sym}`);
  }
  assert.ok(v2Src.includes('useDedicatedEventDrama'), 'InstantVisualScene only switches to EventDramaScene when useDedicatedDrama is true');
  assert.ok(v2Src.includes('!isEventDramaMode && layoutEnhanced'), 'corner scientist character hidden when explicit character-free mode is active');
  assert.ok(v2Src.includes('sceneTitleText'), 'InstantVisualScene renders clean Gemini scene header title');
  assert.ok(v2Src.includes('blockFontFamily'), 'InstantVisualScene respects storyboard typography font_family');
});

test('Audio transition guards protect initial syllables from clipping during pause compression and scene trims', () => {
  // 1) planPauseCompression keeps >= 40ms lead before word 0 and >= 40ms pre-roll before next sentence after pause cut
  const words = [
    { word: 'First', start: 0.04, end: 0.35 },
    { word: 'sentence.', start: 0.38, end: 0.90 },
    { word: 'The', start: 1.80, end: 1.92 },
    { word: 'medical', start: 1.95, end: 2.35 },
    { word: 'fact.', start: 2.38, end: 2.80 }
  ];
  const plan = audioPacing.planPauseCompression(words, 3.0, {
    maxSentenceGapSec: 0.25,
    targetSentenceGapSec: 0.14,
    targetTailSec: 0.55
  });

  assert.equal(plan.segments.length, 2, 'long gap between sentence 1 and 2 compressed');
  assert.equal(plan.segments[0].start, 0, 'opening 40ms lead-in preserved intact (never clipped)');
  const preRollBeforeThe = 1.80 - plan.segments[1].start;
  assert.ok(
    preRollBeforeThe >= 0.04,
    `pre-roll before "The" must be >= 40ms to protect first syllable, got ${(preRollBeforeThe * 1000).toFixed(1)}ms`
  );
  assert.equal(plan.words.length, words.length, '100% word coverage preserved');

  // 2) Verify documentary-factory fitNarration & breatheSentences apply pre-speech cushion and pre-roll
  const factorySrc = fs.readFileSync(path.join(ROOT, 'documentary-factory.js'), 'utf8');
  assert.ok(factorySrc.includes('first - 0.050'), 'fitNarration preserves 50ms natural lead headroom');
  assert.ok(factorySrc.includes('adelay='), 'fitNarration prepends silent lead cushion when speech starts at 0.00s');
  assert.ok(factorySrc.includes('rawStart - 0.040'), 'breatheSentences keeps 40ms pre-roll before sentence starts');
});

test('Audio-visual sync: pause compression runs BEFORE Remotion render and remaps sceneAudio durations/words to 0.00s drift', () => {
  // 1) Verify documentary-run.js executes compressAudioPausesAndTail BEFORE alignStoryboardToAudio and renderRemotionStoryboard
  const runSrc = fs.readFileSync(path.join(ROOT, 'documentary-run.js'), 'utf8');
  const compressIdx = runSrc.indexOf('audioPacing.compressAudioPausesAndTail');
  const alignIdx = runSrc.indexOf('storyboardRenderer.alignStoryboardToAudio');
  const remotionIdx = runSrc.indexOf('remotionRenderer.renderRemotionStoryboard');
  assert.ok(compressIdx > 0 && alignIdx > 0 && remotionIdx > 0);
  assert.ok(compressIdx < alignIdx, 'audio pause compression must run BEFORE storyboard audio alignment');
  assert.ok(alignIdx < remotionIdx, 'storyboard alignment must run BEFORE Remotion render');

  // 2) Verify remapSceneAudioFromPacedWords matches exact paced totalDuration and aligns scene starts to compressed words
  const origScenes = [
    { file: 'scene_0.mp3', duration: 6.2, words: [{ word: 'Doctor', start: 0.04, end: 0.45 }, { word: 'sixty', start: 1.5, end: 1.9 }, { word: 'years.', start: 2.0, end: 2.5 }] },
    { file: 'scene_1.mp3', duration: 5.8, words: [{ word: 'Medical', start: 0.04, end: 0.5 }, { word: 'fact.', start: 0.55, end: 1.0 }] }
  ];
  const pacedWords = [
    { word: 'Doctor', start: 0.04, end: 0.45, sceneIndex: 0 },
    { word: 'sixty', start: 0.55, end: 0.95, sceneIndex: 0 },
    { word: 'years.', start: 1.05, end: 1.55, sceneIndex: 0 },
    { word: 'Medical', start: 1.67, end: 2.13, sceneIndex: 1 },
    { word: 'fact.', start: 2.18, end: 2.63, sceneIndex: 1 }
  ];
  const remapped = audioPacing.remapSceneAudioFromPacedWords(origScenes, pacedWords, 3.15);
  assert.equal(remapped.length, 2);
  const sumDur = Number((remapped[0].duration + remapped[1].duration).toFixed(3));
  assert.equal(sumDur, 3.15, 'remapped sceneAudio sum must equal exact narration-paced.mp3 duration');
  // Scene 1's first word ("Medical") starts near 0.00-0.05s local time (zero 1-2s drift!)
  assert.ok(remapped[1].words[0].start >= 0 && remapped[1].words[0].start <= 0.05, `scene 1 starts synced to speech (got ${remapped[1].words[0].start}s)`);
});

test('Exact numbers (no 21 YEARS), humanized labels (no MEDICAL_PROOF), >=3 cues on 5.5s blocks, and non-duplicate closing card', () => {
  // 1) NumberCardVisual & CalendarYearsSvg do NOT animate through misleading intermediate counts like 21 YEARS
  const cardsSrc = fs.readFileSync(path.join(ROOT, 'remotion', 'DataVisualCards.jsx'), 'utf8');
  const vecSrc = fs.readFileSync(path.join(ROOT, 'remotion', 'VectorIllustrations.jsx'), 'utf8');
  assert.equal(cardsSrc.includes('targetNum * countProg'), false, 'NumberCardVisual must display exact spoken number immediately');
  assert.equal(vecSrc.includes('Math.round(pop * 60)'), false, 'CalendarYearsSvg must not count 1..21..60 through wrong numbers');

  // 2) sanitizeMetaLabel humanizes raw snake_case tags like MEDICAL_PROOF and TIME_ELAPSED
  assert.equal(visualStoryboard.sanitizeMetaLabel('MEDICAL_PROOF'), 'MEDICAL PROOF');
  assert.equal(visualStoryboard.sanitizeMetaLabel('time_elapsed'), 'time elapsed');

  // 3) enforceTopicVisualCoherence fixes raw snake_case labels, removes spark_gear on medical topics, and prevents duplicate closing ARTHRITIS card
  const sb = {
    topic: 'A doctor cracked only his left hand for sixty years to test the arthritis myth.',
    channel: 'epoch',
    lang: 'en',
    blocks: [
      {
        index: 0,
        start_sec: 0,
        end_sec: 5.6,
        duration_sec: 5.6,
        narration_excerpt: 'Six decades later left and right hand X-ray scans showed zero arthritis difference.',
        text_layers: { top_text: 'X-RAY RESULTS', spoken_line: 'Six decades later left and right hand X-ray scans showed zero arthritis difference.' },
        instant_visuals: [
          { trigger_phrase: 'Six decades later', visual_type: 'svg_metaphor', visual_subject: 'spark_gear', relation_label: 'TIME_ELAPSED', enter_ratio: 0, exit_ratio: 0.4 },
          { trigger_phrase: 'arthritis', visual_type: 'word_card', visual_subject: 'xray_compare', relation_label: 'MEDICAL_PROOF', data: { word: 'ARTHRITIS', sublabel: '' }, enter_ratio: 0.4, exit_ratio: 1 }
        ]
      },
      {
        index: 1,
        start_sec: 5.6,
        end_sec: 11.2,
        duration_sec: 5.6,
        narration_excerpt: 'Large clinical studies confirmed the exact same evidence and debunked the arthritis myth.',
        text_layers: { top_text: 'CLINICAL STUDY', spoken_line: 'Large clinical studies confirmed the exact same evidence and debunked the arthritis myth.' },
        instant_visuals: [
          { trigger_phrase: 'Large clinical studies', visual_type: 'svg_metaphor', visual_subject: 'clinical_study', enter_ratio: 0, exit_ratio: 0.5 },
          { trigger_phrase: 'arthritis', visual_type: 'word_card', visual_subject: 'shield_protect', data: { word: 'ARTHRITIS', sublabel: '' }, enter_ratio: 0.5, exit_ratio: 1 }
        ]
      }
    ]
  };

  const coh = visualStoryboard.enforceTopicVisualCoherence(sb, sb.topic);
  assert.ok(coh.repairedCount >= 4, `expected >=4 repairs, got ${coh.repairedCount}`);
  assert.notEqual(sb.blocks[0].instant_visuals[0].visual_subject, 'spark_gear', 'spark_gear replaced on medical topic');
  assert.equal(sb.blocks[0].instant_visuals[0].relation_label, 'TIME ELAPSED');
  assert.equal(sb.blocks[0].instant_visuals[1].relation_label, 'MEDICAL PROOF');
  // Final closing block replaced duplicate ARTHRITIS word_card with clean Myth -> Fact conclusion visual
  assert.equal(sb.blocks[1].instant_visuals[1].visual_type, 'before_after');
  assert.equal(sb.blocks[1].instant_visuals[1].data.before, 'Old Myth');
  assert.equal(sb.blocks[1].instant_visuals[1].data.after, 'Proven Fact');

  const check = visualStoryboard.validatePreRenderStoryboard(sb);
  assert.equal(check.ok, true, `repaired storyboard passes preRender check: ${JSON.stringify(check)}`);

  // 4) buildRemotionProps subdivides 5.6s blocks to >= 3 cues (no single icon static for 4-5s!) and exposes exact spoken_number
  const props = remotionRenderer.buildRemotionProps(sb, { channel: 'epoch', lang: 'en', visualVersion: 'v2' });
  assert.ok(props.blocks[0].instantVisuals.length >= 3, `5.6s block must have >=3 cues, got ${props.blocks[0].instantVisuals.length}`);
  assert.ok(props.blocks[1].instantVisuals.length >= 3, `5.6s closing block must have >=3 cues, got ${props.blocks[1].instantVisuals.length}`);
  for (const blk of props.blocks) {
    for (const iv of blk.instantVisuals) {
      assert.notEqual(iv.visual_subject, 'spark_gear', 'no gears on medical anatomy video');
      assert.equal(/[a-zA-Z]_[a-zA-Z]/.test(iv.relation_label || ''), false, 'zero snake_case in relation_label');
    }
  }
});
