'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const artDirector = require(path.join(ROOT, 'art-director'));
const visualStoryboard = require(path.join(ROOT, 'visual-storyboard'));
const remotionRenderer = require(path.join(ROOT, 'remotion-renderer'));

test('Gemini Pass 1, Pass 2, and Art Director prompts enforce single-entry dock-and-link and 15-video element cooldown ban', () => {
  const ctx = {
    topic: 'How cold water shifts your heartbeat reflex',
    narration: 'Your heartbeat spikes first, then your heartbeat slows down as your vagus nerve activates.',
    sceneLines: ['Your heartbeat spikes first, then your heartbeat slows down as your vagus nerve activates.'],
    channel: 'therapy',
    lang: 'en',
    totalDuration: 18,
    visualStyle: 'v2_instant',
    bannedVisualElements: ['heart_pulse', 'brain_signal', 'cold_splash'],
    usedInVideo: ['nerve_signal']
  };

  const p1 = visualStoryboard.buildBeatMapPrompt(ctx);
  assert.match(p1, /SINGLE-ENTRY DOCK & CONTEXTUAL LINKING/i, 'Pass 1 instructs dock-to-side linking instead of delete-and-reenter');
  assert.match(p1, /15-VIDEO COOLDOWN BAN/i, 'Pass 1 specifies 15-video cooldown rule');
  assert.match(p1, /heart_pulse, brain_signal, cold_splash/, 'Pass 1 injects forbidden elements from last 15 videos');

  const p2 = visualStoryboard.buildBlockDetailPrompt(
    ctx,
    { style_name: 'Clean', bg_color: '#0F172A', accent_color: '#38BDF8' },
    { index: 1, start_sec: 3, end_sec: 6, spoken_segment: ctx.narration, visual_goal: 'Show heartbeat docking left and vagus nerve linking right', layout_hint: 'split_horizontal', card_type_hint: 'diagram_stage', transition_out: 'fade' },
    null
  );
  assert.match(p2, /SINGLE-ENTRY DOCK & CONTEXTUAL LINKING/i, 'Pass 2 instructs dock-to-side linking');
  assert.match(p2, /ALREADY USED IN THIS VIDEO.*nerve_signal/i, 'Pass 2 lists elements already used in this video');
  assert.match(p2, /BANNED FOR 15 VIDEOS.*heart_pulse/i, 'Pass 2 lists elements banned for 15 videos');

  const artPrompt = artDirector.buildArtDirectorPrompt(
    ctx.topic,
    [{ narration: ctx.narration }],
    'therapy',
    'tr',
    { recentMotifs: ['heart_pulse', 'brain_signal'] }
  );
  assert.match(artPrompt, /KENARA KAYDIRARAK BAĞLAM KURMA/i, 'Art Director instructs dock-to-side linking');
  assert.match(artPrompt, /15 VİDEO/i, 'Art Director enforces 15-video cooldown rule');
  assert.match(artPrompt, /heart_pulse, brain_signal/, 'Art Director lists 15-video banned elements');
});

test('Same-sentence repeated graphic (e.g. heartbeat chart twice) docks existing graphic to left and links a distinct new graphic on right', () => {
  const sb = {
    version: '1.0',
    visual_style: 'v2_instant',
    source: 'gemini_multipass',
    topic: 'Heartbeat spike and calm response',
    channel: 'therapy',
    lang: 'en',
    total_duration_sec: 5,
    blocks: [
      {
        index: 0,
        start_sec: 0,
        end_sec: 5,
        duration_sec: 5,
        layout: { zone: 'center', card_type: 'diagram_stage', bg_color: '#0F172A', card_color: '#1E293B', accent_color: '#38BDF8' },
        elements: [{ id: 'e1', kind: 'object', name: 'Heartbeat chart', position: 'center', color: '#38BDF8', state: 'active', motion: { action: 'pulse', direction: 'up', easing: 'ease_out', timing_sec: '0-5', loop: true } }],
        instant_visuals: [
          {
            trigger_phrase: 'Your heartbeat spikes first',
            visual_type: 'svg_metaphor',
            visual_subject: 'heart_pulse',
            action: 'tap_ripple',
            position: 'center_hero',
            persist_on_stage: true,
            enter_ratio: 0,
            exit_ratio: 0.5
          },
          {
            trigger_phrase: 'then your heartbeat slows with vagus calm',
            visual_type: 'svg_metaphor',
            visual_subject: 'heart_pulse',
            action: 'write_stroke',
            position: 'center_hero',
            persist_on_stage: true,
            enter_ratio: 0.5,
            exit_ratio: 1.0
          }
        ],
        text_layers: {
          top_text: 'HEARTBEAT REFLEX',
          body_text: 'Your heartbeat spikes first, then your heartbeat slows with vagus calm.',
          spoken_line: 'Your heartbeat spikes first, then your heartbeat slows with vagus calm.'
        },
        emphasis: { highlight_words: ['heartbeat', 'vagus'], style: 'pill_accent', highlight_color: '#38BDF8' }
      }
    ]
  };

  const props = remotionRenderer.buildRemotionProps(sb, { channel: 'therapy', lang: 'en', visualVersion: 'v2' });
  const blk = props.blocks[0];
  assert.equal(blk.multi_node_stage, true, 'docked contextual pair activates multi_node_stage');
  assert.ok(blk.instantVisuals.length >= 2, 'block has anchor + linked contextual cue');

  const anchor = blk.instantVisuals[0];
  const linked = blk.instantVisuals[1];
  assert.equal(anchor.visual_subject, 'heart_pulse', 'first graphic stays on screen as anchor');
  assert.equal(anchor.dock_on_context, true, 'anchor graphic docks to side instead of being deleted');
  assert.equal(anchor.position, 'upper_left', 'anchor graphic shifts to left side (upper_left)');

  assert.equal(linked.dock_anchor_index, 0, 'linked cue references docked anchor index 0');
  assert.equal(linked.connects_from_index, 0, 'linked cue draws causal arrow from docked anchor');
  assert.equal(linked.position, 'upper_right', 'new contextual graphic enters on opposite side (upper_right)');
  assert.notEqual(linked.visual_subject, anchor.visual_subject, 'linked cue uses a fresh distinct visual subject (no duplicate cloning)');
  assert.ok(linked.relation_label.length > 0, 'linked cue includes concise relation_label');

  // InstantVisualScene implements smooth slide from center to left dock
  const ivSrc = fs.readFileSync(path.join(ROOT, 'remotion', 'InstantVisualScene.jsx'), 'utf8');
  assert.ok(ivSrc.includes('dockSlideProgress') && ivSrc.includes('isDockedAnchor'), 'InstantVisualScene smoothly slides anchor from center to upper_left dock');
});

test('Zero within-video repeat and 15-video cross-video cooldown ban are enforced in both storyboard and render engine', async () => {
  const histFile = path.join(os.tmpdir(), `cooldown-15-test-${process.pid}-${Date.now()}.json`);
  try {
    assert.equal(artDirector.VISUAL_COOLDOWN_VIDEOS, 15);
    assert.equal(visualStoryboard.VISUAL_COOLDOWN_VIDEOS, 15);

    // Video #1: record 'heart_pulse' and 'brain_signal' in history
    artDirector.recordUsedVisualElements(['heart_pulse', 'brain_signal', 'nerve_signal'], {
      channel: 'therapy',
      topic: 'Video 1 heartbeat',
      historyFile: histFile,
      mergeLatest: false
    });

    // Video #2 immediately after Video #1 MUST NOT use 'heart_pulse', 'brain_signal', or 'nerve_signal'
    const sb2 = await visualStoryboard.generateVisualStoryboard({
      topic: 'How your heartbeat and brain nerve signals react to stress',
      scenes: [
        { narration: 'Your heartbeat speeds up when your brain senses stress.' },
        { narration: 'A nerve signal runs from your brain to your heart immediately.' },
        { narration: 'Then calm breathing restores balance across your heartbeat.' }
      ],
      channel: 'therapy',
      lang: 'en',
      visualStyle: 'v2_instant',
      enforceCooldown: true,
      historyFile: histFile
    });

    const sb2Subjects = sb2.blocks.flatMap((b) => (b.instant_visuals || []).map((iv) => iv.visual_subject));
    assert.equal(sb2Subjects.includes('heart_pulse'), false, 'storyboard bans heart_pulse during 15-video cooldown');
    assert.equal(sb2Subjects.includes('brain_signal'), false, 'storyboard bans brain_signal during 15-video cooldown');
    assert.equal(sb2Subjects.includes('nerve_signal'), false, 'storyboard bans nerve_signal during 15-video cooldown');
    assert.equal(new Set(sb2Subjects).size, sb2Subjects.length, 'zero duplicate visual_subject within the same video storyboard');

    // Even if a dirty storyboard tries to smuggle banned 'heart_pulse' into remotion-renderer, renderer blocks it!
    sb2.blocks[0].instant_visuals[0].visual_subject = 'heart_pulse';
    const props2 = remotionRenderer.buildRemotionProps(sb2, {
      channel: 'therapy',
      lang: 'en',
      visualVersion: 'v2',
      enforceCooldown: true,
      historyFile: histFile
    });
    const renderedSubjects2 = props2.blocks.flatMap((b) => (b.instantVisuals || []).map((iv) => iv.visual_subject));
    assert.equal(renderedSubjects2.includes('heart_pulse'), false, 'render engine strictly blocks 15-video banned heart_pulse');
    assert.equal(new Set(renderedSubjects2).size, renderedSubjects2.length, 'render engine enforces zero duplicate visual_subject within the same video');

    // Add 14 more videos (total 15 videos INCLUDING video #1 -> heart_pulse is STILL banned on video #15!)
    for (let v = 2; v <= 15; v++) {
      artDirector.recordUsedVisualElements([`unique_elem_${v}_a`, `unique_elem_${v}_b`], {
        channel: 'therapy',
        topic: `Video ${v}`,
        historyFile: histFile,
        mergeLatest: false
      });
    }
    const bannedAt15 = artDirector.getBannedVisualElements(15, histFile);
    assert.equal(bannedAt15.includes('heart_pulse'), true, 'heart_pulse stays banned through all 15 videos in cooldown window');

    // Add 16th video -> Video #1 finally ages out after 15 intervening videos!
    artDirector.recordUsedVisualElements(['unique_elem_16_a', 'unique_elem_16_b'], {
      channel: 'therapy',
      topic: 'Video 16',
      historyFile: histFile,
      mergeLatest: false
    });
    const bannedAfter15Elapsed = artDirector.getBannedVisualElements(15, histFile);
    assert.equal(bannedAfter15Elapsed.includes('heart_pulse'), false, 'heart_pulse becomes eligible again only after 15 full videos have elapsed');
    assert.equal(bannedAfter15Elapsed.includes('unique_elem_2_a'), true, 'video #2 elements remain banned');
    assert.equal(bannedAfter15Elapsed.includes('unique_elem_16_a'), true, 'video #16 elements are banned');
  } finally {
    fs.rmSync(histFile, { force: true });
  }
});
