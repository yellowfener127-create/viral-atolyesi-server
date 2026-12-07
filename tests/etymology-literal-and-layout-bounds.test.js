'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const visualStoryboard = require(path.join(ROOT, 'visual-storyboard'));
const remotionRenderer = require(path.join(ROOT, 'remotion-renderer'));

const BANNED_CANNED_FILLERS = new Set([
  'compass_map',
  'scale_balance',
  'prism_light',
  'hourglass_sand',
  'spark_gear',
  'eye_perception',
  'book_pages',
  'shield_protect',
  'seed_sprout',
  'bee_honey',
  'honeycomb',
  'mirror_reflection',
  'mountain_peak'
]);

test('Chaos Lab "nice" etymology storyboard preserves Gemini cues/elements (latin_scroll, latin_root, evolution_path, sharp_edge_softening, thumbs_up) and injects ZERO canned icons', () => {
  const niceStoryboard = {
    version: '1.0',
    visual_style: 'v2_instant',
    topic: 'Calling someone nice today is polite, yet centuries ago it was a sharp insult.',
    channel: 'chaos',
    niche_id: 'chaos',
    hero_word: 'nice',
    hook_visual: 'a_sharp_dagger_transforming_into_a_warm_smile_sy',
    lang: 'en',
    total_duration_sec: 29.8,
    source: 'gemini_multipass',
    visual_theme: {
      style_name: 'clean_editorial',
      bg_color: '#FFF8F2',
      card_color: '#FFFFFF',
      accent_color: '#F97316',
      secondary_color: '#FED7AA',
      text_color: '#18181B',
      typography_family: 'sans-serif'
    },
    blocks: [
      {
        index: 0,
        start_sec: 0,
        end_sec: 5.5,
        duration_sec: 5.5,
        visual_goal: 'Show contrast between a modern polite smile and a sharp historical insult symbol.',
        layout: { zone: 'split_horizontal', card_type: 'comparison_card', bg_color: '#FFF8F2', card_color: '#FFFFFF', accent_color: '#F97316' },
        elements: [
          { id: 'el_1', kind: 'icon', name: 'smile_icon', position: 'left', color: '#F97316', motion: { action: 'fade_in', direction: 'up' } },
          { id: 'el_2', kind: 'icon', name: 'dagger_icon', position: 'right', color: '#18181B', motion: { action: 'slide_in', direction: 'left' } }
        ],
        instant_visuals: [
          { trigger_phrase: 'polite', visual_type: 'svg_metaphor', visual_subject: 'smile', action: 'tap_ripple', position: 'center_hero', callout_text: 'Modern', enter_ratio: 0, exit_ratio: 0.54 },
          { trigger_phrase: 'nice', visual_type: 'word_card', visual_subject: 'dagger', data: { word: 'NICE', sublabel: '' }, action: 'write_stroke', position: 'center_hero', callout_text: 'Historical', enter_ratio: 0.5, exit_ratio: 1 }
        ],
        text_layers: {
          top_text: 'ETIOLOGY OF NICE',
          body_text: 'Calling someone nice today is polite, yet centuries ago it was a sharp insult.',
          spoken_line: 'Calling someone nice today is polite, yet centuries ago it was a sharp insult.'
        },
        emphasis: { highlight_words: ['polite', 'sharp insult'], highlight_count: 2, style: 'color_pop', highlight_color: '#F97316' }
      },
      {
        index: 1,
        start_sec: 5.5,
        end_sec: 11.1,
        duration_sec: 5.6,
        visual_goal: 'Display etymology from Latin nescius to ignorant.',
        layout: { zone: 'center', card_type: 'insight_card', bg_color: '#FFF8F2', card_color: '#FFFFFF', accent_color: '#F97316' },
        elements: [
          { id: 'elem_scroll', kind: 'icon', name: 'latin_scroll', position: 'top-center', color: '#F97316', motion: { action: 'fade', direction: 'in' } }
        ],
        instant_visuals: [
          { trigger_phrase: 'nescius', visual_type: 'svg_metaphor', visual_subject: 'latin_root', action: 'tap_ripple', position: 'center_hero', enter_ratio: 0, exit_ratio: 1 }
        ],
        text_layers: {
          top_text: 'SAHNE 2',
          body_text: 'Latin: nescius -> ignorant',
          spoken_line: 'The word entered English from Latin nescius, meaning ignorant, and was used as an insult.'
        },
        emphasis: { highlight_words: ['nescius', 'ignorant', 'insult'], highlight_count: 3, style: 'underline', highlight_color: '#F97316' }
      },
      {
        index: 2,
        start_sec: 11.1,
        end_sec: 17.9,
        duration_sec: 6.8,
        visual_goal: 'Show semantic shift progression from foolish to refined.',
        layout: { zone: 'top', card_type: 'ranking_card', bg_color: '#FFF8F2', card_color: '#FFFFFF', accent_color: '#F97316' },
        elements: [
          { id: 'evo_1', kind: 'icon', name: 'evolution_path', position: 'center', color: '#F97316', motion: { action: 'slide', direction: 'left' } }
        ],
        instant_visuals: [
          { trigger_phrase: 'foolish', visual_type: 'svg_metaphor', visual_subject: 'foolish_icon', action: 'tap_ripple', position: 'center_hero', enter_ratio: 0.1, exit_ratio: 0.3 },
          { trigger_phrase: 'refined', visual_type: 'svg_metaphor', visual_subject: 'refined_icon', action: 'write_stroke', position: 'center_hero', enter_ratio: 0.7, exit_ratio: 1 }
        ],
        text_layers: {
          top_text: 'History of Nice',
          body_text: 'Over centuries, foolish shifted to overly fussy, then to finely precise, and finally to refined.',
          spoken_line: 'Over centuries, foolish shifted to overly fussy, then to finely precise, and finally to refined.'
        },
        emphasis: { highlight_words: ['foolish', 'fussy', 'precise', 'refined'], highlight_count: 4, style: 'color_pop', highlight_color: '#F97316' }
      },
      {
        index: 3,
        start_sec: 17.9,
        end_sec: 23.9,
        duration_sec: 6.0,
        visual_goal: 'Depict the transition from harsh edge to warm and pleasant.',
        layout: { zone: 'center', card_type: 'diagram_stage', bg_color: '#FFF8F2', card_color: '#FFFFFF', accent_color: '#F97316' },
        elements: [
          { id: 'el_3_0', kind: 'icon', name: 'edge_to_warmth', position: 'center', color: '#F97316', motion: { action: 'morph', direction: 'in' } }
        ],
        instant_visuals: [
          { trigger_phrase: 'harsh edge vanished', visual_type: 'svg_metaphor', visual_subject: 'sharp_edge_softening', action: 'tap_ripple', position: 'center', enter_ratio: 0, exit_ratio: 0.5 },
          { trigger_phrase: 'nice', visual_type: 'svg_metaphor', visual_subject: 'word_speech', action: 'write_stroke', position: 'center_hero', enter_ratio: 0.5, exit_ratio: 1 }
        ],
        text_layers: {
          top_text: 'SAHNE 4',
          body_text: 'By the seventeen-hundreds, its harsh edge vanished and nice settled into warm and pleasant.',
          spoken_line: 'By the seventeen-hundreds, its harsh edge vanished and nice settled into warm and pleasant.'
        },
        emphasis: { highlight_words: ['harsh', 'edge', 'warm', 'pleasant'], highlight_count: 4, style: 'scale_pulse', highlight_color: '#F97316' }
      },
      {
        index: 4,
        start_sec: 23.9,
        end_sec: 29.8,
        duration_sec: 5.9,
        visual_goal: 'Highlight the modern casual compliment mirroring the historical meaning flip.',
        layout: { zone: 'bottom', card_type: 'speech_bubble', bg_color: '#FFF8F2', card_color: '#FFFFFF', accent_color: '#F97316' },
        elements: [
          { id: 'narrator_1', kind: 'object', name: 'vector_narrator', position: 'center', color: '#18181B', motion: { action: 'fade_in', direction: 'up' } }
        ],
        instant_visuals: [
          { trigger_phrase: 'compliment', visual_type: 'svg_metaphor', visual_subject: 'thumbs_up', action: 'tap_ripple', position: 'center_hero', enter_ratio: 0.2, exit_ratio: 0.8 }
        ],
        text_layers: {
          top_text: 'SAHNE 5',
          body_text: 'Every time you give a casual compliment, you may be echoing a centuries-old flip in meaning.',
          spoken_line: 'Every time you give a casual compliment, you may be echoing a centuries-old flip in meaning.'
        },
        emphasis: { highlight_words: ['compliment', 'flip'], highlight_count: 2, style: 'bold_glow', highlight_color: '#F97316' }
      }
    ]
  };

  assert.equal(visualStoryboard.detectTopicDomain(`${niceStoryboard.topic} Latin nescius meaning ignorant`), 'language_etymology');

  const props = remotionRenderer.buildRemotionProps(niceStoryboard, {
    channel: 'chaos',
    lang: 'en',
    visualVersion: 'v2'
  });

  // 1) ZERO canned filler icons (compass, scale, prism, hourglass, gears, eye, etc.) anywhere in instantVisuals
  for (const blk of props.blocks) {
    assert.ok(blk.spoken_line && blk.spoken_line.length > 10, `block ${blk.index} exposes spoken_line for dynamic SVG rendering`);
    assert.ok(Array.isArray(blk.highlight_words) && blk.highlight_words.length >= 2, `block ${blk.index} exposes highlight_words`);
    for (const cue of (blk.instantVisuals || [])) {
      assert.equal(
        BANNED_CANNED_FILLERS.has(cue.visual_subject),
        false,
        `Block ${blk.index}: banned canned filler icon "${cue.visual_subject}" must NEVER be injected`
      );
    }
  }

  // 2) Gemini's 1-cue blocks AND chronological progression stages are preserved verbatim without duplicating same visual family!
  const b1Subjects = props.blocks[1].instantVisuals.map((c) => c.visual_subject);
  assert.ok(b1Subjects.includes('latin_root'), `Block 1 preserves Gemini cue "latin_root", got [${b1Subjects.join(', ')}]`);
  assert.ok(b1Subjects.some((s) => /ignorant|latin_scroll/.test(s)), `Block 1 advances to ignorant/scroll stage, got [${b1Subjects.join(', ')}]`);

  const b2Subjects = props.blocks[2].instantVisuals.map((c) => c.visual_subject);
  assert.ok(b2Subjects.includes('foolish_icon'), `Block 2 preserves "foolish_icon"`);
  assert.ok(b2Subjects.includes('refined_icon'), `Block 2 preserves "refined_icon"`);
  assert.ok(b2Subjects.some((s) => /fussy|precise|evolution_path/.test(s)), `Block 2 fills intermediate semantic evolution stages, got [${b2Subjects.join(', ')}]`);

  const b3Subjects = props.blocks[3].instantVisuals.map((c) => c.visual_subject);
  assert.ok(b3Subjects.includes('sharp_edge_softening'), `Block 3 preserves "sharp_edge_softening"`);
  assert.ok(b3Subjects.includes('word_speech'), `Block 3 preserves "word_speech"`);

  const b4Subjects = props.blocks[4].instantVisuals.map((c) => c.visual_subject);
  assert.ok(b4Subjects.includes('thumbs_up'), `Block 4 preserves 1-cue Gemini subject "thumbs_up", got [${b4Subjects.join(', ')}]`);
});

test('Top header layout guarantees zero collision between CHAOS LAB badge, scene title, and callouts; SVG & card text never overflows', () => {
  const ivJsx = fs.readFileSync(path.join(ROOT, 'remotion', 'InstantVisualScene.jsx'), 'utf8');
  const sbJsx = fs.readFileSync(path.join(ROOT, 'remotion', 'StoryboardVideo.jsx'), 'utf8');
  const vecJsx = fs.readFileSync(path.join(ROOT, 'remotion', 'VectorIllustrations.jsx'), 'utf8');
  const cardsJsx = fs.readFileSync(path.join(ROOT, 'remotion', 'DataVisualCards.jsx'), 'utf8');

  // 1) Channel badge is passed into InstantVisualScene and scene title clears badgeBottomAbs + 14px
  assert.ok(sbJsx.includes('channelBadge={props && props.channelBadge}'), 'StoryboardVideo passes channelBadge bounds to InstantVisualScene');
  assert.ok(ivJsx.includes('const sceneTitleTopLocal = Math.max(86, badgeBottomAbs - STAGE_CANVAS_BOUNDS.top + 14);'), 'Scene title is positioned strictly below CHAOS LAB channel badge');
  assert.ok(ivJsx.includes('const contentClearTopLocal = hasVisibleSceneTitle ? (sceneTitleTopLocal + 72)'), 'Visual content starts strictly below scene title when present');
  assert.ok(ivJsx.includes('clampNodeRectBelowHeader('), 'Nodes and arrows clamp strictly below top header band');

  // 2) Callout pills ("HISTORICAL", "MODERN") sit safely at bottom inside node, never top: -8 colliding with header
  assert.equal(ivJsx.includes('top: -8,'), false, 'callout_text no longer pokes above node into top header/channel badge');
  assert.ok(ivJsx.includes('bottom: 10,') && ivJsx.includes('fitLineFontPx(sceneTitleText, 740, 36, 22)'), 'scene title & callouts use full-line fitLineFontPx and safe bottom placement');

  // 3) VectorIllustrations defines concrete etymology/transformation SVGs and multi-line wrapped DynamicTopicVisualSvg without raw .slice(0, 26)
  for (const sym of ['DaggerToSmileSvg', 'SmileEmblemSvg', 'DaggerInsultSvg', 'LatinScrollEtymologySvg', 'SemanticEvolutionPathSvg', 'SharpEdgeSofteningSvg', 'WarmComplimentSvg', 'wrapSvgLabelLines', 'fitSvgTextPx']) {
    assert.ok(vecJsx.includes(`const ${sym} =`), `VectorIllustrations defines ${sym}`);
  }
  assert.equal(vecJsx.includes('.slice(0, 26)'), false, 'DynamicTopicVisualSvg no longer hard-chops long labels mid-word at 26 chars');

  // 4) DataVisualCards still enforces >=44px canvas label font floor and exports fitLineFontPx
  assert.ok(cardsJsx.includes('export const fitLineFontPx ='), 'DataVisualCards exports fitLineFontPx for single-line width fitting');
  const lintRes = visualStoryboard.lintMinCanvasFontSizes(cardsJsx, 44);
  assert.equal(lintRes.ok, true, `DataVisualCards.jsx must keep >=44px font floor, found: ${JSON.stringify(lintRes.violations)}`);
});

test('Single clean visual focus prevents node pileup/shrinking, opening hook never truncates mid-sentence, and hook_window_frames aligns to sentence end', () => {
  const ivJsx = fs.readFileSync(path.join(ROOT, 'remotion', 'InstantVisualScene.jsx'), 'utf8');
  const vecJsx = fs.readFileSync(path.join(ROOT, 'remotion', 'VectorIllustrations.jsx'), 'utf8');

  // 1) Default V2 stage renders a SINGLE clean focal node (activeCue) instead of piling 3 shrunken copies + arrows
  assert.equal(ivJsx.includes('enteredCues.slice(-3)'), false, 'InstantVisualScene must not pile 3 shrunken nodes simultaneously');
  assert.ok(ivJsx.includes('(activeCue ? [activeCue] : [])'), 'Default V2 stage keeps one clean focal visual per beat');
  assert.ok(ivJsx.includes('const resolveVisualFamilyKey ='), 'InstantVisualScene stabilizes key by visual family to update evolving diagrams in place');

  // 2) Opening hook text NEVER slices at 12 words mid-sentence ("...it was a")
  assert.equal(ivJsx.includes('.slice(0, 12)'), false, 'Opening hook text must never cut off a 14-word sentence at word 12');
  assert.ok(ivJsx.includes('.slice(0, 24)'), 'Opening hook preserves full opening sentence up to 24 words');

  // 3) EraClockSvg & voice-synced DaggerToSmileSvg / SemanticEvolutionPathSvg prevent diagram cloning
  assert.ok(vecJsx.includes('const EraClockSvg ='), 'VectorIllustrations defines dedicated EraClockSvg for 1700s/clock cues');
  assert.ok(vecJsx.includes('politeFirst'), 'DaggerToSmileSvg aligns left/right contrast timing with spoken sentence order');
  assert.ok(vecJsx.includes('matchedStepIdx'), 'SemanticEvolutionPathSvg highlights the exact active stage in place');

  // 4) Single-sentence opening block (4.99s) holds hook_window_frames to the full sentence end (no abrupt 2.5s mid-sentence cut)
  const openingSb = {
    version: '1.0',
    visual_style: 'v2_instant',
    topic: 'Calling someone nice today is polite, yet centuries ago it was a sharp insult.',
    channel: 'chaos',
    hero_word: 'nice',
    hook_visual: 'a_sharp_dagger_transforming_into_a_warm_smile_sy',
    lang: 'en',
    source: 'gemini_multipass',
    blocks: [
      {
        index: 0,
        start_sec: 0,
        end_sec: 4.987,
        duration_sec: 4.987,
        text_layers: {
          top_text: 'ETIOLOGY OF NICE',
          spoken_line: 'Calling someone nice today is polite, yet centuries ago it was a sharp insult.'
        },
        instant_visuals: [
          { trigger_phrase: 'polite', visual_type: 'svg_metaphor', visual_subject: 'smile', action: 'tap_ripple', enter_ratio: 0, exit_ratio: 0.5 },
          { trigger_phrase: 'sharp insult', visual_type: 'svg_metaphor', visual_subject: 'dagger', action: 'swoosh_enter', enter_ratio: 0.5, exit_ratio: 1 }
        ],
        emphasis: { highlight_words: ['polite', 'sharp insult'], highlight_count: 2, style: 'color_pop' }
      },
      {
        index: 1,
        start_sec: 4.987,
        end_sec: 10.5,
        duration_sec: 5.513,
        text_layers: {
          top_text: 'SAHNE 2',
          spoken_line: 'Every time you give a casual compliment, you may be echoing a centuries-old flip in meaning.'
        },
        instant_visuals: [
          { trigger_phrase: 'compliment', visual_type: 'svg_metaphor', visual_subject: 'speech_bubble', action: 'tap_ripple', enter_ratio: 0, exit_ratio: 1 }
        ],
        emphasis: { highlight_words: ['compliment', 'flip'], highlight_count: 2, style: 'bold_glow' }
      }
    ]
  };
  const props = remotionRenderer.buildRemotionProps(openingSb, { channel: 'chaos', lang: 'en', visualVersion: 'v2' });
  assert.equal(
    props.blocks[0].hook_window_frames,
    props.blocks[0].durationInFrames,
    'Single-sentence opening block holds hook cleanly to sentence end instead of cutting mid-sentence at 2.5s'
  );
  assert.equal(
    props.blocks[0].hook_text,
    'Calling someone nice today is polite, yet centuries ago it was a sharp insult.',
    'Full opening sentence preserved verbatim without mid-sentence cut'
  );
  // Block 1 (speech_bubble) should NOT synthesize duplicate warm_compliment / word_speech bubbles in the same block
  const b1BubbleCount = props.blocks[1].instantVisuals.filter((c) => ['speech_bubble', 'warm_compliment', 'word_speech', 'thumbs_up'].includes(c.visual_subject)).length;
  assert.equal(b1BubbleCount, 1, `Speech/compliment bubble family appears once instead of cloning 3 copies (got ${b1BubbleCount})`);
});

test('Scene title contrast never renders white-on-white, latin_scroll never leaks into "warm and pleasant", cues stay chronological, and character has zero detached floating icons', () => {
  const ivJsx = fs.readFileSync(path.join(ROOT, 'remotion', 'InstantVisualScene.jsx'), 'utf8');
  const vecJsx = fs.readFileSync(path.join(ROOT, 'remotion', 'VectorIllustrations.jsx'), 'utf8');

  // 1) Scene title pill uses guaranteed dark/light contrast pair (never white #F8FAFC text on #FFFFFF card_color)
  assert.ok(ivJsx.includes("background: isDark ? 'rgba(15, 23, 42, 0.90)' : 'rgba(255, 255, 255, 0.96)'"), 'Scene title pill enforces dark glass on dark themes');
  assert.ok(ivJsx.includes("color: isDark ? '#F8FAFC' : '#0F172A'"), 'Scene title pill text enforces high-contrast ink');

  // 2) Opening contrast hook switches from static smile to DaggerToSmileSvg synced with hook_contrast_frame
  assert.ok(ivJsx.includes('hasPoliteInsultContrast'), 'Opening hook card detects polite-vs-insult contrast even when hook_visual is truncated');
  assert.ok(ivJsx.includes('contrastFrame={block.hook_contrast_frame || null}'), 'Opening contrast frame forwarded to IllustrationMotif');

  // 3) LongHairGlassesCharacterSvg has zero detached floating icons (no floating gear/bullseye, no floating checkmark, no chest orb, no hair dashed circle)
  const lhStart = vecJsx.indexOf('export const LongHairGlassesCharacterSvg =');
  const lhEnd = vecJsx.indexOf('export const IllustrationMotif =');
  const lhSrc = vecJsx.slice(lhStart, Math.min(lhEnd, lhStart + 14000));
  assert.equal(lhSrc.includes('r={82 + Math.sin(t * 1.8) * 10}'), false, 'Detached dashed halo ring over character hair removed');
  assert.equal(lhSrc.includes('fill="#10B981" opacity="0.24"'), false, 'Detached green checkmark icon next to hand removed');
  assert.equal(lhSrc.includes('r={26 + Math.sin(t * 2.2) * 8}'), false, 'Detached glowing orb over chest removed');
  assert.equal(lhSrc.includes('cx="362"'), false, 'Detached yellow finger tip dot removed');

  // 4) Block-scoped Latin guard blocks latin_scroll on Block 3 ("warm and pleasant") even when Block 1 mentions Latin
  assert.equal(
    visualStoryboard.isSubjectOffTopicForDomain('latin_scroll', 'By the seventeen-hundreds, nice settled into warm and pleasant.', 'The word entered English from Latin nescius.'),
    true,
    'latin_scroll is strictly rejected on a block that does not mention Latin/etymology'
  );
  assert.equal(
    visualStoryboard.isSubjectOffTopicForDomain('latin_scroll', 'The word entered English from Latin nescius, meaning ignorant.', 'The word entered English from Latin nescius.'),
    false,
    'latin_scroll is allowed on the block that actually speaks about Latin nescius'
  );

  // 5) Chronological stage ordering on Block 2 (foolish -> fussy -> precise -> refined) and zero latin_scroll leak on Block 3
  const testSb = {
    version: '1.0',
    visual_style: 'v2_instant',
    topic: 'Calling someone nice today is polite, yet centuries ago it was a sharp insult.',
    channel: 'chaos',
    hero_word: 'nice',
    hook_visual: 'a_split_screen_comparing_a_modern_smile_with_a_s',
    lang: 'en',
    source: 'gemini_multipass',
    blocks: [
      {
        index: 0,
        start_sec: 0,
        end_sec: 4.8,
        duration_sec: 4.8,
        text_layers: { top_text: 'SAHNE 1', spoken_line: 'Calling someone nice today is polite, yet centuries ago it was a sharp insult!' },
        instant_visuals: [{ trigger_phrase: 'polite', visual_type: 'svg_metaphor', visual_subject: 'thumbs_up', action: 'tap_ripple', enter_ratio: 0, exit_ratio: 1 }],
        emphasis: { highlight_words: ['polite', 'sharp insult'], highlight_count: 2, style: 'color_pop' },
        word_timings: [
          { word: 'Calling', localStart: 0.05 }, { word: 'someone', localStart: 0.3 }, { word: 'nice', localStart: 0.6 },
          { word: 'today', localStart: 0.9 }, { word: 'is', localStart: 1.2 }, { word: 'polite,', localStart: 1.5 },
          { word: 'yet', localStart: 2.3 }, { word: 'centuries', localStart: 2.6 }, { word: 'ago', localStart: 3.1 },
          { word: 'it', localStart: 3.4 }, { word: 'was', localStart: 3.6 }, { word: 'a', localStart: 3.8 },
          { word: 'sharp', localStart: 4.0 }, { word: 'insult!', localStart: 4.3 }
        ]
      },
      {
        index: 1,
        start_sec: 4.8,
        end_sec: 12.0,
        duration_sec: 7.2,
        text_layers: { top_text: 'Chronological Shift', spoken_line: 'Over centuries, foolish shifted to overly fussy, then to finely precise, and finally to refined.' },
        instant_visuals: [
          { trigger_phrase: 'foolish', visual_type: 'svg_metaphor', visual_subject: 'foolish_icon', action: 'tap_ripple', enter_ratio: 0.1, exit_ratio: 0.4 },
          { trigger_phrase: 'refined', visual_type: 'svg_metaphor', visual_subject: 'refined_icon', action: 'write_stroke', enter_ratio: 0.7, exit_ratio: 1.0 }
        ],
        emphasis: { highlight_words: ['foolish', 'fussy', 'precise', 'refined'], highlight_count: 4, style: 'color_pop' }
      },
      {
        index: 2,
        start_sec: 12.0,
        end_sec: 17.8,
        duration_sec: 5.8,
        text_layers: { top_text: 'SAHNE 4', spoken_line: 'By the seventeen-hundreds, its harsh edge vanished and nice settled into warm and pleasant.' },
        instant_visuals: [
          { trigger_phrase: 'harsh edge vanished', visual_type: 'svg_metaphor', visual_subject: 'sharp_edge_softening', action: 'tap_ripple', enter_ratio: 0, exit_ratio: 0.5 },
          { trigger_phrase: 'and pleasant.', visual_type: 'svg_metaphor', visual_subject: 'latin_scroll', action: 'swoosh_enter', enter_ratio: 0.7, exit_ratio: 1.0 }
        ],
        emphasis: { highlight_words: ['harsh', 'warm', 'pleasant'], highlight_count: 3, style: 'scale_pulse' }
      }
    ]
  };
  const props = remotionRenderer.buildRemotionProps(testSb, { channel: 'chaos', lang: 'en', visualVersion: 'v2' });
  // Opening contrast frame snaps right onto "yet" (~2.3s = 69 frames)
  assert.ok(props.blocks[0].hook_contrast_frame >= 60 && props.blocks[0].hook_contrast_frame <= 78, `Opening contrast frame (${props.blocks[0].hook_contrast_frame}) locks to "yet" pivot`);
  // Block 1 (Over centuries) cues stay strictly chronological: foolish -> fussy -> precise -> refined
  const evoTrigs = props.blocks[1].instantVisuals.map((c) => c.trigger_phrase.toLowerCase());
  assert.deepEqual(evoTrigs, ['foolish', 'fussy', 'precise', 'refined'], `Chronological stage order preserved: [${evoTrigs.join(' -> ')}]`);
  // Block 2 ("warm and pleasant") strips leaked latin_scroll completely
  const warmSubjs = props.blocks[2].instantVisuals.map((c) => c.visual_subject);
  assert.equal(warmSubjs.includes('latin_scroll'), false, `latin_scroll must be removed from "warm and pleasant" block, got [${warmSubjs.join(', ')}]`);
});
