'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..');
const docConfig = require(path.join(ROOT, 'documentary-config'));
const visualStoryboard = require(path.join(ROOT, 'visual-storyboard'));
const artDirector = require(path.join(ROOT, 'art-director'));
const remotionRenderer = require(path.join(ROOT, 'remotion-renderer'));
const audioPacing = require(path.join(ROOT, 'audio-pacing'));
const claimsCritic = require(path.join(ROOT, 'claims-critic'));
const story = require(path.join(ROOT, 'documentary-story'));
const { buildMetadata } = require(path.join(ROOT, 'documentary-meta'));
const { judgeQc } = require(path.join(ROOT, 'documentary-qc'));
const measure = require(path.join(ROOT, 'documentary-measure'));
const fx = require(path.join(ROOT, 'tests', 'fixtures', 'video-a-b-narrations.json'));

test('Task A: visual_type/data schema validators, >=44px font lint, and spoken number extraction work accurately', () => {
  for (const vt of ['svg_metaphor', 'number_card', 'compare_bars', 'word_card', 'ab_bubbles', 'steps', 'before_after']) {
    assert.ok(visualStoryboard.VISUAL_TYPES.includes(vt), `VISUAL_TYPES includes ${vt}`);
  }

  // Validator rejects missing data or >2-word callouts
  assert.ok(visualStoryboard.validateVisualItemData({ visual_type: 'number_card', data: null }).length > 0);
  assert.ok(visualStoryboard.validateVisualItemData({ visual_type: 'compare_bars', data: { bars: [{ value: 1 }] } }).length > 0);
  assert.ok(visualStoryboard.validateVisualItemData({ visual_type: 'word_card', data: { word: '' } }).length > 0);
  assert.ok(visualStoryboard.validateVisualItemData({ visual_type: 'ab_bubbles', data: { bubble_a: {} } }).length > 0);
  assert.ok(visualStoryboard.validateVisualItemData({ visual_type: 'svg_metaphor', callout_text: 'TOO MANY WORDS HERE' }).length > 0);
  assert.deepEqual(visualStoryboard.validateVisualItemData({ visual_type: 'number_card', data: { value: 20, unit: '%', label: 'ENERGY USED' } }), []);
  assert.deepEqual(visualStoryboard.validateVisualItemData({ visual_type: 'word_card', data: { word: 'BECAUSE', sublabel: 'KEY WORD' } }), []);

  // Component-level >= 44px lint passes on DataVisualCards.jsx and catches micro fonts
  const cardsSrc = fs.readFileSync(path.join(ROOT, 'remotion', 'DataVisualCards.jsx'), 'utf8');
  const lintRes = visualStoryboard.lintMinCanvasFontSizes(cardsSrc, 44);
  assert.equal(lintRes.ok, true, `DataVisualCards.jsx must have zero labels < 44px, found: ${JSON.stringify(lintRes.violations)}`);
  assert.equal(visualStoryboard.lintMinCanvasFontSizes('style={{ fontSize: 22 }}', 44).ok, false);

  // Spoken numbers extract both written English/Turkish numbers and digits
  const numsA = visualStoryboard.extractSpokenNumbers('Your brain makes up just two percent of your body weight yet burns roughly twenty percent of your energy.');
  assert.equal(numsA.length, 2);
  assert.equal(numsA[0].value, 2);
  assert.equal(numsA[0].unit, '%');
  assert.equal(numsA[1].value, 20);
  assert.equal(numsA[1].unit, '%');

  const numsB = visualStoryboard.extractSpokenNumbers('Adding one word to a request lifts yes percent from sixty to ninety-three.');
  assert.ok(numsB.some((n) => n.value === 60 && n.unit === '%'));
  assert.ok(numsB.some((n) => n.value === 93 && n.unit === '%'));
});

test('Task I.2 Golden Storyboards: Video A renders compare_bars + number_card (no prism hook); Video B renders word_card (because) + ab_bubbles + compare_bars', async () => {
  // Video A
  const sbA = await visualStoryboard.generateVisualStoryboard({
    topic: fx.videoA.topic,
    scenes: fx.videoA.scenes,
    channel: 'therapy',
    lang: 'en',
    visualStyle: 'v2_instant'
  });
  assert.notEqual(sbA.hook_visual, 'prism_light', 'Video A hook must not fall back to unrelated prism_light');
  assert.equal(sbA.hook_visual, 'battery_charge', 'Video A hook matches physically exhausted claim');
  const typesA = sbA.blocks.flatMap((b) => (b.instant_visuals || []).map((c) => c.visual_type));
  assert.ok(typesA.includes('compare_bars'), 'Video A includes compare_bars for 2% vs 20%');
  assert.ok(typesA.includes('number_card'), 'Video A includes number_card for numeric stats');
  const compareCueA = sbA.blocks.flatMap((b) => b.instant_visuals || []).find((c) => c.visual_type === 'compare_bars');
  assert.equal(compareCueA.data.bars[0].value, 2);
  assert.equal(compareCueA.data.bars[1].value, 20);

  // Video B
  const sbB = await visualStoryboard.generateVisualStoryboard({
    topic: fx.videoB.topic,
    scenes: fx.videoB.scenes,
    channel: 'therapy',
    lang: 'en',
    visualStyle: 'v2_instant'
  });
  assert.equal(sbB.hero_word, 'because', 'Video B Pass 1 identifies hero_word=because');
  const cuesB = sbB.blocks.flatMap((b) => b.instant_visuals || []);
  const typesB = cuesB.map((c) => c.visual_type);
  assert.ok(typesB.includes('word_card'), 'Video B displays hero_word via word_card');
  assert.ok(typesB.includes('ab_bubbles'), 'Video B displays A/B copy-line bubbles');
  assert.ok(typesB.includes('compare_bars'), 'Video B displays 60% -> 93% compare_bars');
  const wordCueB = cuesB.find((c) => c.visual_type === 'word_card');
  assert.equal(wordCueB.data.word, 'BECAUSE');
});

test('Task B & C: 4 new layout archetypes, >=2.5s tempo cap even on 12s blocks, kinetic_text hook hides duplicate subtitles, and smoke timeline covers 0.5/3/12/25s', async () => {
  for (const la of ['hero_large', 'split_compare', 'center_number', 'bubble_duel']) {
    assert.ok(artDirector.LAYOUT_ARCHETYPES.includes(la), `LAYOUT_ARCHETYPES includes ${la}`);
  }

  const sbB = await visualStoryboard.generateVisualStoryboard({
    topic: fx.videoB.topic,
    scenes: fx.videoB.scenes,
    channel: 'therapy',
    lang: 'en',
    visualStyle: 'v2_instant'
  });
  // Simulate Video B's 12.0s opening block + 7s blocks (total ~36s)
  const mockSceneAudio = [
    { duration: 12.0, words: fx.videoB.scenes[0].narration.split(/\s+/).map((w, i) => ({ word: w, start: i * 0.45, end: i * 0.45 + 0.35 })) },
    { duration: 6.5, words: fx.videoB.scenes[1].narration.split(/\s+/).map((w, i) => ({ word: w, start: i * 0.35, end: i * 0.35 + 0.25 })) },
    { duration: 6.5, words: fx.videoB.scenes[2].narration.split(/\s+/).map((w, i) => ({ word: w, start: i * 0.35, end: i * 0.35 + 0.25 })) },
    { duration: 6.0, words: fx.videoB.scenes[3].narration.split(/\s+/).map((w, i) => ({ word: w, start: i * 0.32, end: i * 0.32 + 0.24 })) },
    { duration: 5.5, words: fx.videoB.scenes[4].narration.split(/\s+/).map((w, i) => ({ word: w, start: i * 0.30, end: i * 0.30 + 0.22 })) }
  ];
  const props = remotionRenderer.buildRemotionProps(sbB, {
    sceneAudio: mockSceneAudio,
    channel: 'therapy',
    visualVersion: 'v2'
  });

  // Every block obeys <= 2.5s visual event interval (including 12s block 0!)
  for (const blk of props.blocks) {
    const maxInterval = remotionRenderer.computeMaxVisualEventIntervalSec(blk, props.fps);
    assert.ok(maxInterval <= 2.5, `block ${blk.index} max visual event interval ${maxInterval}s must be <= 2.5s`);
  }
  assert.ok(props.blocks[0].instantVisuals.length >= 4, '12s block expands beyond 2 static cues');
  assert.equal(props.blocks[0].hook_mode, 'kinetic_text');
  assert.ok(props.blocks[0].hook_text.length > 10);

  // Smoke timeline verification at 0.5s, 3s, 12s, 25s
  for (const tSec of [0.5, 3, 12, 25]) {
    const f = Math.round(tSec * props.fps);
    const activeBlock = props.blocks.find((b) => f >= b.fromFrame && f < b.fromFrame + b.durationInFrames);
    assert.ok(activeBlock, `active block present at t=${tSec}s`);
    assert.ok(activeBlock.instantVisuals.length >= 2, `visual elements present at t=${tSec}s`);
  }

  // Empty block ratio detector accurately distinguishes blank vs populated frames
  const w = 270, h = 330;
  const blankBuf = Buffer.alloc(w * h, 16);
  const blankStats = measure.computeVisualStatsFromGrayBuffer(blankBuf, w, h, 1);
  assert.ok(blankStats.empty_block_ratio > 0.95, 'uniform blank frame measures >95% empty');
  const richBuf = Buffer.alloc(w * h);
  for (let i = 0; i < richBuf.length; i++) richBuf[i] = (i * 37) % 256;
  const richStats = measure.computeVisualStatsFromGrayBuffer(richBuf, w, h, 1);
  assert.ok(richStats.empty_block_ratio < 0.05, 'textured populated frame measures <5% empty');
});

test('Task D: audio pause compression enforces <=0.45s mid-sentence, <=0.60s sentence-end, 0.5-0.8s tail, and 100% coverage.json match', () => {
  const words = [
    { word: 'One', start: 0.0, end: 0.3 },
    { word: 'word', start: 0.35, end: 0.7 },
    { word: 'works.', start: 0.75, end: 1.2 },
    // Excessive 1.12s post-hook pause!
    { word: 'Our', start: 2.32, end: 2.6 },
    { word: 'brain', start: 2.65, end: 3.0 },
    { word: 'hears', start: 3.05, end: 3.4 },
    // Excessive 0.88s mid-sentence pause!
    { word: 'because', start: 4.28, end: 4.8 },
    { word: 'fast.', start: 4.85, end: 5.2 }
  ];
  // Excessive 1.49s tail (totalDuration = 6.69s)
  const plan = audioPacing.planPauseCompression(words, 6.69, { targetTailSec: 0.65 });
  assert.equal(plan.before.pauseMaxOk, false);
  assert.equal(plan.before.tailOk, false);
  assert.equal(plan.compressedCount, 2);
  assert.equal(plan.after.pauseMaxOk, true);
  assert.equal(plan.after.tailOk, true);
  assert.ok(plan.after.maxMidGapSec <= 0.45, `mid gap compressed to ${plan.after.maxMidGapSec}s`);
  assert.ok(plan.after.maxSentenceGapSec <= 0.60, `sentence gap compressed to ${plan.after.maxSentenceGapSec}s`);
  assert.ok(plan.after.tailSec >= 0.50 && plan.after.tailSec <= 0.80, `tail normalized to ${plan.after.tailSec}s`);

  // coverage.json 100% word preservation guarantee
  const cov = story.coverageReport('One word works. Our brain hears because fast.', plan.words);
  assert.equal(cov.match, true, 'coverageReport must stay 100% matched after pause compression');
  assert.equal(cov.script_words, cov.alignment_words);
});

test('Task E: 6 format archetypes prevent consecutive repeats per channel and PALETTES_PER_CHANNEL scopes channel palettes', () => {
  for (const id of ['myth_vs_fact', 'ab_experiment', 'number_shock', 'three_steps', 'question_answer', 'before_after']) {
    assert.ok(artDirector.FORMAT_ARCHETYPES[id], `FORMAT_ARCHETYPES defines ${id}`);
  }
  const histFile = path.join(os.tmpdir(), `fmt-arch-test-${process.pid}-${Date.now()}.json`);
  try {
    const a1 = artDirector.buildLocalArtDirection({
      topic: 'Brain uses 20 percent of energy',
      scenes: [{ narration: 'Brain uses 20 percent of energy.' }],
      channel: 'therapy',
      enforceUnique: true,
      recordUnique: true,
      historyFile: histFile,
      palettesPerChannel: 4,
      formatArchetypeLock: true,
      variationSeed: 'seed-1'
    });
    const a2 = artDirector.buildLocalArtDirection({
      topic: 'Brain uses 20 percent of energy',
      scenes: [{ narration: 'Brain uses 20 percent of energy.' }],
      channel: 'therapy',
      enforceUnique: true,
      recordUnique: true,
      historyFile: histFile,
      palettesPerChannel: 4,
      formatArchetypeLock: true,
      variationSeed: 'seed-2'
    });
    assert.notEqual(a1.format_archetype, a2.format_archetype, 'same channel must not repeat format_archetype consecutively when lock is enabled');
    // Default mode leaves video type strictly to Gemini storyboard (format_archetype_lock = false)
    const defaultArt = artDirector.buildLocalArtDirection({
      topic: 'Brain uses 20 percent of energy',
      scenes: [{ narration: 'Brain uses 20 percent of energy.' }],
      channel: 'therapy',
      palettesPerChannel: 4
    });
    assert.equal(defaultArt.format_archetype, 'gemini_storyboard');
    assert.equal(defaultArt.format_archetype_repeated, false);
    const pool = artDirector.channelPalettePool('therapy', 4);
    assert.equal(pool.length, 4);
    assert.ok(pool.includes(a1.theme_preset), 'therapy palette stays inside 4-palette brand family');
    assert.ok(pool.includes(a2.theme_preset), 'therapy palette stays inside 4-palette brand family');
  } finally {
    fs.rmSync(histFile, { force: true });
  }
});

test('Task F: claims.json + low-temp critic detects Video A/B regression issues, preserves Studio scenes, and adds Therapy disclaimer', async () => {
  // Video A regression (mock Gemini returns empty so deterministic + merge path verified)
  let mockTemp = null;
  const mockAsk = async (_key, _prompt, _schema, opts) => {
    mockTemp = opts && opts.temperature;
    return { claims: [], issues: [] };
  };
  const resA = await claimsCritic.runClaimsCritic({
    narration: fx.videoA.scenes.map((s) => s.narration).join(' '),
    hookVisual: fx.videoA.hook_visual_bad,
    channel: 'therapy',
    fromStudio: true,
    apiKey: 'mock-key',
    askJson: mockAsk
  });
  assert.equal(mockTemp, 0.1, 'critic runs at low temperature 0.1');
  assert.ok(resA.issue_types.includes('causal_leap'), 'Video A detects causal_leap');
  assert.ok(resA.issue_types.includes('unanswered_hook'), 'Video A detects unanswered_hook');
  assert.ok(resA.issue_types.includes('hook_visual_match'), 'Video A detects prism_light hook_visual_match failure');
  assert.equal(resA.action, 'warn_only', 'Studio scenes trigger warn_only without modifying script');
  assert.equal(resA.preserved_studio_script, true);
  assert.ok(resA.claims.claims.length >= 3, 'claims.json populates structured claims');

  // Video B regression
  const resB = await claimsCritic.runClaimsCritic({
    narration: fx.videoB.scenes.map((s) => s.narration).join(' '),
    hookVisual: fx.videoB.hook_visual_good,
    channel: 'therapy',
    fromStudio: true
  });
  assert.ok(resB.issue_types.includes('overclaim'), 'Video B detects overclaim ("almost every single time")');
  assert.ok(resB.issue_types.includes('missing_caveat'), 'Video B detects missing_caveat (Langer small-request limit)');
  assert.equal(resB.hook_visual_match, true);
  assert.equal(resB.action, 'warn_only');

  // Therapy Lab metadata includes informational disclaimer & source hint
  const meta = buildMetadata({ channel: 'therapy', topic: fx.videoA.topic, scriptWords: 82 });
  assert.match(meta.informational_disclaimer, /not medical or psychological advice/i);
  assert.ok(meta.source_hint.length > 5);
});

test('Task G & H: judgeQc enforces all 11 visual/audio/claims fields and Studio UI exposes synced minimal toggles', () => {
  const baseMeasure = {
    width: 1080, height: 1920, fps: 30, duration_sec: 34, has_audio: true,
    lufs: -14.0, true_peak_db: -2.5, black_events: 0, freeze_events: 0,
    static_interval_max: 2.2, empty_block_ratio: 0.41, bed_present: true
  };
  const passQc = judgeQc(baseMeasure, {
    visualQc: {
      static_interval_max: 2.2,
      empty_block_ratio: 0.41,
      numbers_on_screen_match: true,
      min_font_ok: true,
      caption_contrast_ok: true,
      hook_visible_by_2_5s: true,
      pause_max_ok: true,
      tail_ok: true,
      bed_present: true,
      format_archetype_repeat: false,
      claims_check: { pass: true, action: 'pass', issues: [] }
    }
  });
  assert.equal(passQc.pass, true);
  for (const field of [
    'static_interval_max', 'empty_block_ratio', 'numbers_on_screen_match', 'min_font_ok',
    'caption_contrast_ok', 'hook_visible_by_2_5s', 'pause_max_ok', 'tail_ok',
    'bed_present', 'format_archetype_repeat', 'claims_check'
  ]) {
    assert.ok(Object.prototype.hasOwnProperty.call(passQc, field), `qc output includes ${field}`);
  }

  // Failing gates flip pass -> false (needs_review)
  const failQc = judgeQc(baseMeasure, {
    visualQc: {
      static_interval_max: 5.5,
      numbers_on_screen_match: false,
      format_archetype_repeat: true,
      pause_max_ok: false,
      tail_ok: false,
      bed_present: false,
      music_bed_check: true,
      claims_check: { pass: false, action: 'review', issues: [{ type: 'overclaim' }] }
    }
  });
  assert.equal(failQc.pass, false);
  for (const exp of ['static_interval_max', 'numbers_on_screen_match', 'format_archetype_repeat', 'pause_max_ok', 'tail_ok', 'claims_check']) {
    assert.ok(failQc.issues.includes(exp), `failed gate reported: ${exp}`);
  }
  assert.ok(failQc.warnings.includes('music_bed_missing_or_quiet'));

  // Config flags default ON and revertible
  const defCfg = docConfig.loadDocConfig({});
  assert.equal(defCfg.data_visuals, true);
  assert.equal(defCfg.hook_mode, 'kinetic_text');
  assert.equal(defCfg.palettes_per_channel, 4);
  assert.equal(defCfg.character.scale, 1.6);
  assert.equal(defCfg.character.mode, 'reactor');
  assert.equal(defCfg.music_bed_level, 0.05);
  const legCfg = docConfig.loadDocConfig({ V2_DATA_VISUALS: '0', HOOK_MODE: 'legacy', AUDIO_PAUSE_COMPRESS: '0' });
  assert.equal(legCfg.data_visuals, false);
  assert.equal(legCfg.hook_mode, 'legacy');
  assert.equal(legCfg.audio_pause_compress, false);

  // Synced UI controls in index.html & public/index.html (Format arketipi removed so Gemini storyboard drives video type)
  const rootHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const pubHtml = fs.readFileSync(path.join(ROOT, 'public', 'index.html'), 'utf8');
  assert.equal(rootHtml, pubHtml, 'index.html and public/index.html must stay byte-for-byte synced');
  for (const id of ['v2VisualControlsBar', 'v2DataVisualsToggle', 'v2HookModeSelect', 'v2ClaimsCheckBtn', 'v2ClaimsWarnBox']) {
    assert.ok(rootHtml.includes(`id="${id}"`), `UI includes #${id}`);
  }
  assert.equal(rootHtml.includes('id="v2FormatArchetypeSelect"'), false, 'Format arketipi selector removed from Studio UI');
  assert.equal(rootHtml.includes('Format arketipi'), false, 'Format arketipi label removed from Studio UI');
  for (const m of rootHtml.matchAll(/<script>([\s\S]*?)<\/script>/g)) {
    new vm.Script(m[1]);
  }
});
