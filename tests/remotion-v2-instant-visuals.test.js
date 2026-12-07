'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const animator = require('../local-scene-animator');
const variation = require('../documentary-variation');
const visualStoryboard = require('../visual-storyboard');
const remotionRenderer = require('../remotion-renderer');
const artDirector = require('../art-director');

test('Version 1 (remotion) is preserved intact alongside new Version 2 (remotion_v2)', () => {
  assert.ok(animator.RENDER_MODES.includes('remotion'), 'remotion (V1) still in RENDER_MODES');
  assert.ok(animator.RENDER_MODES.includes('remotion_v2'), 'remotion_v2 (V2) added to RENDER_MODES');
  assert.equal(animator.normalizeRenderMode('remotion'), 'remotion');
  assert.equal(animator.normalizeRenderMode('remotion_v1'), 'remotion');
  assert.equal(animator.normalizeRenderMode('remotion_v2'), 'remotion_v2');
  assert.equal(animator.normalizeRenderMode('instant_visual'), 'remotion_v2');

  const v1Plan = variation.buildVariationPlan(3, 'V1TEST');
  v1Plan.render_mode = 'remotion';
  assert.equal(variation.summarizeVariation(v1Plan).render_mode, 'remotion');

  const v2Plan = variation.buildVariationPlan(3, 'V2TEST');
  v2Plan.render_mode = 'remotion_v2';
  const v2Summary = variation.summarizeVariation(v2Plan);
  assert.equal(v2Summary.render_mode, 'remotion_v2');
  assert.match(v2Summary.summary, /Versiyon 2/i);
});

test('Gemini Visual Storyboard supports v2_instant box-free instant_visuals planning and deterministic local fallback', async () => {
  const seenPrompts = [];
  const sb = await visualStoryboard.generateVisualStoryboard({
    topic: 'Tap your phone screen to unlock focus',
    scenes: [
      { narration: 'One finger tap on your phone screen triggers an instant dopamine lock.' },
      { narration: 'Write your next goal with a pen instead of scrolling to beat the trap.' }
    ],
    channel: 'therapy',
    lang: 'en',
    visualStyle: 'v2_instant',
    apiKey: 'fake-key',
    askJson: async (_key, prompt) => {
      seenPrompts.push(prompt);
      if (prompt.includes('PASS 1 OF 2')) {
        return {
          visual_theme: {
            style_name: 'open_canvas_instant',
            bg_color: '#070B1A',
            card_color: '#111827',
            accent_color: '#38BDF8',
            secondary_color: '#FACC15',
            text_color: '#F8FAFC'
          },
          blocks: [
            {
              index: 0,
              start_sec: 0,
              end_sec: 3.6,
              spoken_segment: 'One finger tap on your phone screen triggers an instant dopamine lock.',
              visual_goal: 'Show finger tap, phone screen, then padlock'
            },
            {
              index: 1,
              start_sec: 3.6,
              end_sec: 7.2,
              spoken_segment: 'Write your next goal with a pen instead of scrolling to beat the trap.',
              visual_goal: 'Show writing pen, versus comparison, then unlocked focus'
            }
          ]
        };
      }
      return {
        layout: { zone: 'center', card_type: 'diagram_stage', bg_color: '#070B1A', card_color: '#111827', accent_color: '#38BDF8' },
        elements: [{ kind: 'object', name: 'tapping finger', position: 'center', color: '#38BDF8', motion: { action: 'tap down', direction: 'down' } }],
        instant_visuals: [
          { trigger_phrase: 'finger tap', visual_subject: 'finger_tap', container_style: 'free_floating', action: 'tap_ripple', position: 'center', callout_text: 'TAP', enter_ratio: 0, exit_ratio: 0.35 },
          { trigger_phrase: 'phone screen', visual_subject: 'phone_screen', container_style: 'subtle_halo', action: 'swoosh_enter', position: 'upper_right', callout_text: '', enter_ratio: 0.35, exit_ratio: 0.7 },
          { trigger_phrase: 'dopamine lock', visual_subject: 'lock_unlock', container_style: 'free_floating', action: 'unlock_pop', position: 'center', callout_text: 'LOCKED', enter_ratio: 0.7, exit_ratio: 1.0 }
        ],
        text_layers: { top_text: '', body_text: 'Tap triggers lock', bottom_text: '', spoken_line: 'One finger tap on your phone screen triggers an instant dopamine lock.' },
        emphasis: { highlight_words: ['tap', 'screen', 'lock'], highlight_count: 3, style: 'pill_accent', highlight_color: '#FACC15' },
        typography: { font_family: 'Segoe UI', title_size: 36, body_size: 28, weight: 'bold', alignment: 'center', text_color: '#F8FAFC' },
        transition_out: { type: 'fade', duration_sec: 0.2 },
        director_note: 'Box-free instant visuals react to every spoken phrase.'
      };
    }
  });

  assert.equal(sb.visual_style, 'v2_instant');
  assert.ok(seenPrompts.some((p) => p.includes('INDEPENDENCE & UNIQUENESS MANDATE:') && p.includes('NO OFF-TOPIC VISUALS')), 'Pass 1 prompt uses independence mandate and core rules');
  assert.ok(seenPrompts.some((p) => p.includes('instant_visuals') && p.includes('INDEPENDENCE & STRICT RULES:')), 'Pass 2 prompt requests focused synchronized instant_visuals');
  assert.equal(sb.blocks[0].instant_visuals.length, 3);
  assert.equal(sb.blocks[0].instant_visuals[0].visual_subject, 'finger_tap');
  assert.equal(sb.blocks[0].instant_visuals[0].container_style, 'free_floating');

  // Offline local fallback also generates rapid, concept-accurate non-repeating instant visuals
  const localCues = visualStoryboard.buildLocalInstantVisuals({
    index: 0,
    spoken_segment: 'Tap your phone screen, write with a pen, unlock the secret gauge versus noise.'
  }, 'en');
  assert.ok(localCues.length >= 3, 'at least 3 rapid instant visual cues per block');
  for (let i = 1; i < localCues.length; i++) {
    assert.notEqual(localCues[i].visual_subject, localCues[i - 1].visual_subject, 'no consecutive identical instant visual');
  }
});

test('Remotion props align instantVisuals directly to ElevenLabs spoken words while preserving fixed cumulative subtitles and V1 default', async () => {
  const sb = await visualStoryboard.generateVisualStoryboard({
    topic: 'Finger tap vs pen write focus',
    scenes: [
      { narration: 'One finger tap on your phone screen locks your focus instantly.' }
    ],
    channel: 'therapy',
    lang: 'en',
    visualStyle: 'v2_instant'
  });

  const sceneAudio = [{
    duration: 3.6,
    words: [
      { word: 'One', start: 0.0, end: 0.2 },
      { word: 'finger', start: 0.22, end: 0.5 },
      { word: 'tap', start: 0.52, end: 0.8 },
      { word: 'on', start: 0.85, end: 1.0 },
      { word: 'your', start: 1.02, end: 1.2 },
      { word: 'phone', start: 1.25, end: 1.6 },
      { word: 'screen', start: 1.62, end: 2.0 },
      { word: 'locks', start: 2.1, end: 2.45 },
      { word: 'your', start: 2.5, end: 2.7 },
      { word: 'focus', start: 2.75, end: 3.15 },
      { word: 'instantly.', start: 3.2, end: 3.55 }
    ]
  }];

  const v1Props = remotionRenderer.buildRemotionProps(sb, { sceneAudio, visualVersion: 'v1' });
  assert.equal(v1Props.visualVersion, 'v1');
  assert.deepEqual(v1Props.subtitleAnchor, remotionRenderer.FIXED_SUBTITLE_ANCHOR);

  const v2Props = remotionRenderer.buildRemotionProps(sb, { sceneAudio, visualVersion: 'v2' });
  assert.equal(v2Props.visualVersion, 'v2');
  assert.deepEqual(v2Props.subtitleAnchor, remotionRenderer.FIXED_SUBTITLE_ANCHOR);
  const cues = v2Props.blocks[0].instantVisuals;
  assert.ok(Array.isArray(cues) && cues.length >= 3, 'V2 block includes synchronized instantVisuals timeline');
  assert.equal(cues[0].enterFrame, 0);
  for (let i = 1; i < cues.length; i++) {
    assert.ok(cues[i].enterFrame > cues[i - 1].enterFrame, 'cues advance strictly forward in frame time');
    assert.equal(cues[i - 1].exitFrame, cues[i].enterFrame, 'zero dead gap between instant visual handoffs');
  }

  // New concrete motifs classify accurately
  assert.equal(artDirector.inferRichMotifFromText('Tap the button with your finger'), 'finger_tap');
  assert.equal(artDirector.inferRichMotifFromText('Write notes with a pen'), 'pen_write');
  assert.equal(artDirector.inferRichMotifFromText('Unlock the secret vault'), 'lock_unlock');
  assert.equal(artDirector.inferRichMotifFromText('Your phone screen notification'), 'phone_screen');
  assert.equal(artDirector.inferRichMotifFromText('Speedometer gauge level surge'), 'gauge_counter');
});

test('Remotion V2 engine, VectorIllustrations new motifs, pipeline routes, and synced Studio UI are wired cleanly', () => {
  const vecSrc = fs.readFileSync(path.join(ROOT, 'remotion', 'VectorIllustrations.jsx'), 'utf8');
  for (const sym of ['FingerTapSvg', 'PenWriteSvg', 'LockUnlockSvg', 'PhoneScreenSvg', 'GaugeCounterSvg', 'VersusSplitSvg']) {
    assert.ok(vecSrc.includes(`export const ${sym}`), `${sym} implemented in VectorIllustrations.jsx`);
  }

  const instantSrc = fs.readFileSync(path.join(ROOT, 'remotion', 'InstantVisualScene.jsx'), 'utf8');
  assert.ok(instantSrc.includes('export const InstantVisualScene'), 'InstantVisualScene exported');
  assert.ok(!instantSrc.includes('VisualStagePanel'), 'InstantVisualScene does not force VisualStagePanel box wrapper');

  const sbVideoSrc = fs.readFileSync(path.join(ROOT, 'remotion', 'StoryboardVideo.jsx'), 'utf8');
  assert.ok(sbVideoSrc.includes("visualVersion === 'v2'"), 'StoryboardVideo routes V2 to InstantVisualScene while preserving V1 FreeformScene');
  assert.ok(sbVideoSrc.includes('<FreeformScene block={block} theme={theme} />'), 'Version 1 FreeformScene preserved');

  const docRunSrc = fs.readFileSync(path.join(ROOT, 'documentary-run.js'), 'utf8');
  assert.ok(docRunSrc.includes("renderMode === 'remotion_v2'"), 'documentary-run supports remotion_v2');
  assert.ok(docRunSrc.includes("visualVersion: isRemotionV2 ? 'v2' : 'v1'"), 'documentary-run forwards visualVersion');

  const rootHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const pubHtml = fs.readFileSync(path.join(ROOT, 'public', 'index.html'), 'utf8');
  assert.equal(rootHtml, pubHtml, 'index.html and public/index.html stay synced');
  assert.equal((rootHtml.match(/data-rm-opt="remotion"/g) || []).length, 4, 'all 4 panels expose Version 1');
  assert.equal((rootHtml.match(/data-rm-opt="remotion_v2"/g) || []).length, 4, 'all 4 panels expose Version 2 (Anlık Görsel)');
  assert.ok(rootHtml.includes('Remotion · Versiyon 1'), 'UI explicitly labels Version 1');
  assert.ok(rootHtml.includes('Remotion · Versiyon 2 (Anlık Görsel)'), 'UI explicitly labels Version 2');

  const scripts = [...rootHtml.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  for (const m of scripts) {
    assert.doesNotThrow(() => new Function(m[1]), 'inline script parses cleanly');
  }
});
