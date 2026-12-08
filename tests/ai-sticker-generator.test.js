'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const ROOT = path.join(__dirname, '..');
const aiSticker = require(path.join(ROOT, 'ai-sticker-generator'));
const aiSvg = require(path.join(ROOT, 'ai-svg-generator'));
const remotionRenderer = require(path.join(ROOT, 'remotion-renderer'));

function makeSyntheticMagentaStickerPng(size = 160) {
  const buf = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const off = (y * size + x) * 4;
      // Default solid hot magenta background (#FF00FF)
      let r = 255;
      let g = 0;
      let b = 255;
      const dx = x - size / 2;
      const dy = y - size / 2;
      const dist = Math.hypot(dx, dy);
      if (dist <= 44 && dist >= 38) {
        // Dark ink outline (#1E293B)
        r = 30; g = 41; b = 59;
      } else if (dist < 38) {
        // Blue body with a pure WHITE interior eye!
        if (Math.hypot(dx + 12, dy + 6) <= 8) {
          r = 255; g = 255; b = 255;
        } else {
          r = 14; g = 165; b = 233;
        }
      }
      buf[off] = r;
      buf[off + 1] = g;
      buf[off + 2] = b;
      buf[off + 3] = 255;
    }
  }
  const enc = spawnSync('ffmpeg', [
    '-v', 'error',
    '-f', 'rawvideo',
    '-pix_fmt', 'rgba',
    '-s', `${size}x${size}`,
    '-i', 'pipe:0',
    '-frames:v', '1',
    '-c:v', 'png',
    '-f', 'image2pipe',
    'pipe:1'
  ], { input: buf, windowsHide: true });
  assert.equal(enc.status, 0, 'synthetic png encode succeeds');
  return enc.stdout;
}

test('removeBackgroundToTransparentPng strips magenta border, auto-trims, and preserves interior white details', () => {
  const rawPng = makeSyntheticMagentaStickerPng(160);
  const res = aiSticker.removeBackgroundToTransparentPng(rawPng, { workSize: 160 });

  assert.ok(Buffer.isBuffer(res.png) && res.png.length > 200, 'outputs valid PNG buffer');
  assert.ok(res.width < 140 && res.height < 140, `auto-trims empty magenta margins (got ${res.width}x${res.height})`);
  assert.ok(res.transparentRatio > 0.5, 'majority of outer magenta background removed');

  // Decode output PNG and check corner is transparent (alpha=0) while interior white eye stays opaque (alpha=255)
  const dec = spawnSync('ffmpeg', [
    '-v', 'error',
    '-i', 'pipe:0',
    '-f', 'rawvideo',
    '-pix_fmt', 'rgba',
    'pipe:1'
  ], { input: res.png, windowsHide: true });
  assert.equal(dec.status, 0);
  const outRgba = dec.stdout;
  assert.equal(outRgba[3], 0, 'outer corner pixel is 100% transparent');
  // Find at least one pure white opaque pixel preserved inside the sticker
  let opaqueWhiteCount = 0;
  for (let i = 0; i < outRgba.length; i += 4) {
    if (outRgba[i] > 245 && outRgba[i + 1] > 245 && outRgba[i + 2] > 245 && outRgba[i + 3] === 255) {
      opaqueWhiteCount++;
    }
  }
  assert.ok(opaqueWhiteCount >= 40, `interior white eye pixels preserved intact (${opaqueWhiteCount})`);
});

test('ai-svg-generator never fills open wave paths with white and never turns shadow layers opaque white', () => {
  const openWave = aiSvg.sanitizeShape({ tag: 'path', d: 'M 70 110 A 40 40 0 0 0 70 170', stroke: '#10B981' }, 'sound_waves');
  assert.ok(openWave);
  assert.equal(openWave.fill, 'none', 'open arc path must default to fill="none", never solid white');

  const shadowOval = aiSvg.sanitizeShape({ tag: 'ellipse', cx: 190, cy: 235, rx: 130, ry: 18, fill: '#FFFFFF', opacity: 1 }, 'ocean_bg_shadow');
  assert.ok(shadowOval);
  assert.equal(shadowOval.fill, '#0F172A', 'shadow layer forced to dark ink');
  assert.ok(shadowOval.opacity <= 0.18, 'shadow layer opacity stays subtle');

  const missingRect = aiSvg.sanitizeShape({ tag: 'rect', x: 50, y: 40 }, 'map_grid');
  assert.equal(missingRect, null, 'malformed rect missing width/height is rejected instead of drawing 40x40 white square');
});

test('generateStickersForStoryboard attaches transparent data URIs and flows cleanly into Remotion props without stock fillers', async () => {
  const samplePng = makeSyntheticMagentaStickerPng(128);
  const sb = {
    version: '1.0',
    visual_style: 'v2_instant',
    source: 'gemini_multipass',
    topic: "Deep under the ocean, one whale's song can travel across an entire sea.",
    channel: 'therapy',
    lang: 'en',
    visual_theme: { bg_color: '#0D1B2A', card_color: '#172A3A', accent_color: '#10B981', secondary_color: '#38BDF8', text_color: '#F8FAFC' },
    blocks: [
      {
        index: 0,
        start_sec: 0,
        end_sec: 5.2,
        duration_sec: 5.2,
        visual_goal: 'Blue whale singing across ocean',
        layout: { zone: 'center', card_type: 'diagram_stage', bg_color: '#0D1B2A', card_color: '#172A3A', accent_color: '#10B981' },
        elements: [{ id: 'e0', kind: 'object', name: 'blue_whale', position: 'center', color: '#10B981', state: 'active', motion: { action: 'swim', direction: 'right', easing: 'ease_out', timing_sec: '0-5', loop: true } }],
        instant_visuals: [
          { trigger_phrase: "one whale's song", visual_subject: 'giant_blue_whale', enter_ratio: 0, exit_ratio: 0.5 },
          { trigger_phrase: 'across an entire sea', visual_subject: 'ocean_sound_reach', enter_ratio: 0.5, exit_ratio: 1.0 }
        ],
        text_layers: { top_text: 'WHALE SONG', body_text: "Deep under the ocean, one whale's song can travel across an entire sea.", spoken_line: "Deep under the ocean, one whale's song can travel across an entire sea." },
        emphasis: { highlight_words: ['whale', 'song'], highlight_count: 2, style: 'pill_accent', highlight_color: '#10B981' },
        typography: { font_family: 'Inter', title_size: 32, body_size: 24, weight: 'bold', alignment: 'center', text_color: '#F8FAFC' },
        transition_out: { type: 'fade', duration_sec: 0.3 }
      },
      {
        index: 1,
        start_sec: 5.2,
        end_sec: 11.2,
        duration_sec: 6.0,
        visual_goal: 'Water molecules vs air speed',
        layout: { zone: 'split_horizontal', card_type: 'diagram_stage', bg_color: '#0D1B2A', card_color: '#172A3A', accent_color: '#38BDF8' },
        elements: [{ id: 'e1', kind: 'object', name: 'water_sound', position: 'center', color: '#38BDF8', state: 'active', motion: { action: 'pulse', direction: 'right', easing: 'ease_out', timing_sec: '0-6', loop: true } }],
        instant_visuals: [
          { trigger_phrase: 'four times faster in water', visual_subject: 'water_sound_molecules', enter_ratio: 0, exit_ratio: 0.5 },
          { trigger_phrase: 'carrying much farther', visual_subject: 'underwater_wave_beam', enter_ratio: 0.5, exit_ratio: 1.0 }
        ],
        text_layers: { top_text: '4X FASTER IN WATER', body_text: 'Sound travels more than four times faster in water than in air, carrying much farther with less loss.', spoken_line: 'Sound travels more than four times faster in water than in air, carrying much farther with less loss.' },
        emphasis: { highlight_words: ['four', 'water'], highlight_count: 2, style: 'underline', highlight_color: '#38BDF8' },
        typography: { font_family: 'Inter', title_size: 32, body_size: 24, weight: 'bold', alignment: 'center', text_color: '#F8FAFC' },
        transition_out: { type: 'fade', duration_sec: 0.3 }
      }
    ]
  };

  const stats = await aiSticker.generateStickersForStoryboard(sb, {
    fetchImage: async () => samplePng,
    workSize: 128,
    concurrency: 2
  });
  assert.equal(stats.generated, 5);
  assert.ok(sb.hook_sticker_data_uri && sb.hook_sticker_data_uri.startsWith('data:image/png;base64,'));

  const props = remotionRenderer.buildRemotionProps(sb, { channel: 'therapy', visualVersion: 'v2', fps: 30 });
  assert.ok(props.blocks[0].hook_sticker_data_uri.startsWith('data:image/png;base64,'));
  assert.equal(props.blocks[1].multi_node_stage, true);
  assert.equal(props.blocks[1].instantVisuals.length, 3, 'expands 6s block to 3 bespoke progressive stickers with zero stock fillers');
  assert.ok(props.blocks[1].instantVisuals.every((c) => c.sticker_data_uri && c.sticker_data_uri.startsWith('data:image/png;base64,')));

  const vecJsx = fs.readFileSync(path.join(ROOT, 'remotion', 'VectorIllustrations.jsx'), 'utf8');
  assert.ok(vecJsx.includes('export const AnimatedStickerArt'), 'AnimatedStickerArt exists in VectorIllustrations.jsx');
});

test('fetchGeminiStickerImage cascades cleanly from Gemini 404/429 -> Imagen -> Pollinations and caches sticky provider', async () => {
  const samplePng = Buffer.concat([makeSyntheticMagentaStickerPng(96), Buffer.alloc(2400)]);
  const calledUrls = [];
  const stickyProvider = { value: null };

  const mockFetch = async (url) => {
    calledUrls.push(String(url));
    if (String(url).includes('pollinations.ai')) {
      return {
        ok: true,
        status: 200,
        arrayBuffer: async () => samplePng
      };
    }
    return {
      ok: false,
      status: 429,
      json: async () => ({ error: { message: 'quota limit 0' } })
    };
  };

  const first = await aiSticker.fetchGeminiStickerImage('test blue whale', {
    apiKey: 'fake-key',
    fetchImpl: mockFetch,
    stickyProvider
  });
  assert.equal(first.model, 'pollinations-flux');
  assert.equal(stickyProvider.value, 'pollinations', 'caches working provider as sticky');

  const prevCalls = calledUrls.length;
  const second = await aiSticker.fetchGeminiStickerImage('test ocean trench', {
    apiKey: 'fake-key',
    fetchImpl: mockFetch,
    stickyProvider
  });
  assert.equal(second.model, 'pollinations-flux');
  assert.equal(second.cropBottomPx, 64, 'Pollinations stickers enable automatic bottom watermark crop');
  assert.equal(calledUrls.length - prevCalls, 1, 'second sticker hits sticky working provider in 1 call instead of retrying 429 models');
});

test('fetchPollinationsStickerImage patiently retries HTTP 429 FREE_LIMIT and succeeds instead of dropping remaining scenes', async () => {
  const samplePng = Buffer.concat([makeSyntheticMagentaStickerPng(128), Buffer.alloc(2400)]);
  let attemptCount = 0;
  const sleptMs = [];

  const mockFetch = async () => {
    attemptCount++;
    if (attemptCount <= 2) {
      return {
        ok: false,
        status: 429,
        headers: { get: () => '32' },
        text: async () => 'FREE_LIMIT: retry after 35s'
      };
    }
    return {
      ok: true,
      status: 200,
      arrayBuffer: async () => samplePng
    };
  };

  const res = await aiSticker.fetchPollinationsStickerImage('viking iron helmet vector', {
    fetchImpl: mockFetch,
    sleepFn: async (ms) => { sleptMs.push(ms); },
    maxRetries: 5
  });
  assert.equal(attemptCount, 3, 'retried twice on 429 and succeeded on 3rd attempt');
  assert.equal(sleptMs.length, 2, 'slept between 429 retries');
  assert.ok(sleptMs[0] >= 35000, `honored retry-after wait (${sleptMs[0]}ms)`);
  assert.equal(res.cropBottomPx, 64);
});

test('removeBackgroundToTransparentPng cropBottomPx removes bottom-right corner watermark completely', () => {
  const size = 200;
  const buf = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const off = (y * size + x) * 4;
      let r = 255; let g = 255; let b = 255; // pure white bg
      // Subject centered in upper 70% (y: 35..125)
      if (Math.hypot(x - 100, y - 80) <= 38) {
        r = 16; g = 185; b = 129;
      }
      // Simulated dark watermark band at bottom-right (y: 174..196, x: 110..196)
      if (y >= 174 && y <= 196 && x >= 110 && x <= 196) {
        r = 15; g = 23; b = 42;
      }
      buf[off] = r; buf[off + 1] = g; buf[off + 2] = b; buf[off + 3] = 255;
    }
  }
  const enc = spawnSync('ffmpeg', [
    '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${size}x${size}`,
    '-i', 'pipe:0', '-frames:v', '1', '-c:v', 'png', '-f', 'image2pipe', 'pipe:1'
  ], { input: buf, windowsHide: true });
  assert.equal(enc.status, 0);

  const res = aiSticker.removeBackgroundToTransparentPng(enc.stdout, { workSize: 200, cropBottomPx: 34 });
  assert.ok(res.height < 120, `bottom watermark was cropped out so auto-trim tightly frames only the upper subject (got height=${res.height})`);
});

test('ensureMultiElementStoryboardCues expands static 1-cue blocks into 2-3 progressive cues', () => {
  const sb = {
    topic: 'Real Viking warriors never wore horned helmets into battle.',
    blocks: [
      {
        index: 0,
        duration_sec: 5.0,
        text_layers: { spoken_line: 'Real Viking warriors never wore horned helmets into battle.' },
        instant_visuals: [{ visual_subject: 'viking_helmet', enter_ratio: 0, exit_ratio: 1 }]
      },
      {
        index: 2,
        duration_sec: 6.5,
        text_layers: { spoken_line: 'Real Viking helmets were smooth rounded iron caps while horns would get grabbed in combat.' },
        instant_visuals: [{ visual_subject: 'smooth_iron_cap', enter_ratio: 0, exit_ratio: 1 }]
      }
    ]
  };
  aiSticker.ensureMultiElementStoryboardCues(sb);
  assert.equal(sb.blocks[0].instant_visuals.length, 2, 'opening 5s block expanded to 2 cues');
  assert.equal(sb.blocks[1].instant_visuals.length, 3, '6.5s mid block expanded to 3 cues');
  assert.ok(sb.blocks[1].instant_visuals[1].enter_ratio > 0.25, 'second cue staggered cleanly');
  assert.ok(sb.blocks[1].instant_visuals[2].enter_ratio > 0.58, 'third cue staggered cleanly');
  assert.notEqual(sb.blocks[1].instant_visuals[0].visual_subject, sb.blocks[1].instant_visuals[1].visual_subject);
});

test('planMultiElementVisualBeats upgrades storyboard cues with Gemini concrete visual_prompts', async () => {
  const sb = {
    topic: 'Real Viking warriors never wore horned helmets into battle.',
    blocks: [
      {
        index: 0,
        duration_sec: 5.0,
        text_layers: { spoken_line: 'Real Viking warriors never wore horned helmets into battle.' },
        instant_visuals: [{ visual_subject: 'viking_helmet' }]
      },
      {
        index: 1,
        duration_sec: 5.8,
        text_layers: { spoken_line: 'The archaeological fact: not one horned Viking battle helmet has ever been discovered.' },
        instant_visuals: [{ visual_subject: 'ground_dig' }]
      }
    ]
  };
  const mockAskJson = async () => ({
    blocks: [
      {
        index: 0,
        cues: [
          { visual_subject: 'horned_opera_helmet', visual_prompt: 'polished silver Viking helmet with curved bull horns', trigger_phrase: 'horned helmets', callout_text: 'THE MYTH', relation_label: '', action: 'drop_splash' },
          { visual_subject: 'smooth_gjermundbu_iron_cap', visual_prompt: 'historically accurate smooth rounded iron Viking battle helmet with spectacle eye guard and no horns', trigger_phrase: 'into battle', callout_text: 'REAL HELMET', relation_label: 'VS REALITY', action: 'unlock_pop' }
        ]
      },
      {
        index: 1,
        cues: [
          { visual_subject: 'archaeologist_trowel_excavation', visual_prompt: 'archaeologist steel trowel and wooden brush dusting dark soil', trigger_phrase: 'archaeological fact', callout_text: 'EXCAVATION', relation_label: '', action: 'swoosh_enter' },
          { visual_subject: 'museum_glass_case_zero', visual_prompt: 'illuminated museum glass display pedestal showing an iron dome helmet', trigger_phrase: 'not one', callout_text: 'ZERO HORNS', relation_label: 'EVIDENCE', action: 'tap_ripple' },
          { visual_subject: 'magnifying_glass_relic', visual_prompt: 'brass magnifying glass inspecting an ancient riveted iron helmet fragment', trigger_phrase: 'discovered', callout_text: 'PURE IRON', relation_label: 'PROVES', action: 'compare_tilt' }
        ]
      }
    ]
  });

  const planned = await aiSticker.planMultiElementVisualBeats(sb, { apiKey: 'test-key', askJson: mockAskJson });
  assert.equal(planned, true);
  assert.equal(sb.blocks[0].instant_visuals.length, 2);
  assert.equal(sb.blocks[1].instant_visuals.length, 3);
  assert.equal(sb.blocks[1].instant_visuals[2].relation_label, 'PROVES');
  assert.ok(sb.blocks[1].instant_visuals[0].visual_prompt.includes('trowel'));
  const pollPrompt = aiSticker.buildPollinationsStickerPrompt({
    visual_subject: sb.blocks[1].instant_visuals[0].visual_subject,
    visual_prompt: sb.blocks[1].instant_visuals[0].visual_prompt
  });
  assert.ok(pollPrompt.includes('archaeologist steel trowel'), 'Pollinations prompt uses concrete visual_prompt');
});

test('clampMaxTwoWords strips dangling trailing connectors like SMOOTH & and POD TO', () => {
  const visualStoryboard = require('../visual-storyboard');
  assert.equal(visualStoryboard.clampMaxTwoWords('SMOOTH &'), 'SMOOTH');
  assert.equal(visualStoryboard.clampMaxTwoWords('POD TO'), 'POD');
  assert.equal(visualStoryboard.clampMaxTwoWords('IRON CAPS'), 'IRON CAPS');
  assert.equal(visualStoryboard.clampMaxTwoWords('REAL VIKING HELMETS'), 'REAL VIKING');
});
