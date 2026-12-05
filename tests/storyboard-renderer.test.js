'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const renderer = require('../storyboard-renderer');
const animator = require('../local-scene-animator');
const variation = require('../documentary-variation');

function probeVideo(filePath) {
  const out = execFileSync('ffprobe', [
    '-v', 'error',
    '-show_entries', 'stream=codec_type,width,height,r_frame_rate:format=duration',
    '-of', 'json',
    filePath
  ], { encoding: 'utf8', windowsHide: true });
  return JSON.parse(out);
}

test('render_mode normalizes storyboard_anim and summarizes label', () => {
  assert.ok(animator.RENDER_MODES.includes('storyboard_anim'));
  assert.equal(animator.normalizeRenderMode('storyboard_anim'), 'storyboard_anim');
  assert.equal(animator.normalizeRenderMode('STORYBOARD_ANIM'), 'storyboard_anim');
  assert.equal(animator.normalizeRenderMode('kenburns'), 'kenburns');

  const plan = variation.buildVariationPlan(5, 'AB12CD34');
  plan.render_mode = 'storyboard_anim';
  const summary = variation.summarizeVariation(plan);
  assert.equal(summary.render_mode, 'storyboard_anim');
  assert.match(summary.summary, /Görsel Senaryo Animasyonu/i);
});

test('classifyVisualMotif maps traffic, headlights, brain, clock, lightbulb, waves, arrow, badge and character', () => {
  assert.equal(renderer.classifyVisualMotif({
    kind: 'object',
    name: 'Çift şerit trafikte dizili araçlar',
    motion: { action: 'farlar yanıp söner' }
  }), 'traffic_scene');

  assert.equal(renderer.classifyVisualMotif({
    kind: 'object',
    name: 'Parlayan ışık flash',
    motion: { action: 'blink' }
  }), 'blinking_lights');

  assert.equal(renderer.classifyVisualMotif({
    kind: 'icon',
    name: 'Beyin nöron ağı',
    motion: { action: 'pulse' }
  }), 'brain_signal');

  assert.equal(renderer.classifyVisualMotif({
    kind: 'object',
    name: 'Zaman sayacı saat',
    motion: { action: 'rotate' }
  }), 'clock_anim');

  assert.equal(renderer.classifyVisualMotif({
    kind: 'icon',
    name: 'Parlayan ampul fikri',
    motion: { action: 'glow' }
  }), 'lightbulb');

  assert.equal(renderer.classifyVisualMotif({
    kind: 'icon',
    name: 'Ses dalgası konuşma',
    motion: { action: 'pulse' }
  }), 'sound_waves');

  assert.equal(renderer.classifyVisualMotif({
    kind: 'arrow',
    name: 'Yükselen ok',
    motion: { action: 'slide_right' }
  }), 'arrow');

  assert.equal(renderer.classifyVisualMotif({
    kind: 'badge',
    name: 'Onay rozeti',
    motion: { action: 'pop_in' }
  }), 'badge');

  assert.equal(renderer.classifyVisualMotif({
    kind: 'character',
    name: 'Anlatıcı karakter',
    motion: { action: 'bob' }
  }), 'character');
});

test('computeStageGeometry respects 9:16 safe margins on all layout zones', () => {
  const zones = ['top', 'center', 'bottom', 'split_horizontal', 'split_vertical', 'full_stage'];
  for (const zone of zones) {
    const geom = renderer.computeStageGeometry({
      layout: { zone, card_type: 'diagram_stage' }
    });
    // cardBox is in 540x960 space (2x = 1080x1920): right margin >= 120px (x+w <= 480), bottom above subtitle lane (<= 545)
    assert.ok(geom.cardBox.x >= 30, `card x safe for ${zone}`);
    assert.ok(geom.cardBox.x + geom.cardBox.w <= 480, `card right safe for ${zone}`);
    assert.ok(geom.cardBox.y >= 100, `card top safe for ${zone}`);
    assert.ok(geom.cardBox.y + geom.cardBox.h <= 548, `card above subtitle lane for ${zone}`);
    // textBox1080 is in 1080x1920 space: right margin >= 120px
    assert.ok(geom.textBox1080.x >= 60, `text x safe for ${zone}`);
    assert.ok(geom.textBox1080.x + geom.textBox1080.maxW <= 1080 - 120, `text right safe for ${zone}`);
  }
});

test('layoutHighlightedWords highlights exact target words without horizontal overlaps', () => {
  const block = {
    text_layers: {
      top_text: 'Çift şerit yanılgısı',
      body_text: 'Trafikteki en hızlı şerit aslında en yavaş şerittir.'
    },
    emphasis: {
      highlight_words: ['hızlı', 'yavaş'],
      highlight_color: '#FACC15',
      style: 'pill_accent'
    }
  };
  const layout = renderer.layoutHighlightedWords(block, { x: 86, y: 242, maxW: 850, maxChars: 28, maxLines: 4 });
  assert.ok(layout.tokens.length >= 7);

  const highlighted = layout.tokens.filter((t) => t.isHighlighted).map((t) => t.word.toLowerCase());
  assert.ok(highlighted.some((w) => w.includes('hızlı')));
  assert.ok(highlighted.some((w) => w.includes('yavaş')));
  assert.equal(highlighted.length, 2, 'only requested highlight_words are highlighted');

  // Same-line tokens must not overlap horizontally
  for (let i = 1; i < layout.tokens.length; i++) {
    const prev = layout.tokens[i - 1];
    const curr = layout.tokens[i];
    if (prev.y === curr.y) {
      assert.ok(curr.x > prev.x + prev.w * 0.85, `no overlap between "${prev.word}" and "${curr.word}"`);
    }
  }
});

test('drawStoryboardFrame produces animated frame-by-frame differences over time', () => {
  const block = {
    index: 0,
    start_sec: 0,
    end_sec: 3,
    duration_sec: 3,
    layout: {
      zone: 'bottom',
      card_type: 'diagram_stage',
      bg_color: '#F4F8FF',
      card_color: '#FFFFFF',
      accent_color: '#2563EB'
    },
    text_layers: {
      top_text: 'TRAFİK YANILGISI',
      body_text: 'Trafikte şerit değiştirince neden yavaşlarız?'
    },
    emphasis: {
      highlight_words: ['şerit', 'yavaşlarız'],
      highlight_color: '#FACC15',
      style: 'pill_accent'
    },
    elements: [
      { kind: 'object', name: 'Çift şerit trafikte araçlar', motion: { action: 'farlar yanıp söner', timing_sec: '0-3' } }
    ]
  };
  const theme = { bg_color: '#F4F8FF', accent_color: '#2563EB', secondary_color: '#06B6D4' };
  const backdrop = renderer.buildStaticBackdrop([244, 248, 255], [37, 99, 235], [6, 182, 212], 0, 2);
  const geom = renderer.computeStageGeometry(block);
  const wl = renderer.layoutHighlightedWords(block, geom.textBox1080);

  const f1 = Buffer.alloc(renderer.CANVAS_W * renderer.CANVAS_H * 3);
  const f2 = Buffer.alloc(renderer.CANVAS_W * renderer.CANVAS_H * 3);
  renderer.drawStoryboardFrame(f1, backdrop, block, theme, 0.15, 3.0, geom, wl, 2);
  renderer.drawStoryboardFrame(f2, backdrop, block, theme, 1.85, 3.0, geom, wl, 2);

  let diffBytes = 0;
  for (let i = 0; i < f1.length; i += 9) {
    if (Math.abs(f1[i] - f2[i]) > 8) diffBytes++;
  }
  assert.ok(diffBytes > 500, `expected substantial motion between frames, got ${diffBytes} differing samples`);
});

test('renderStoryboardStillJpg and renderFullStoryboard produce valid 1080x1920 30fps silent MP4 with xfade', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'va-sb-render-test-'));
  try {
    const storyboard = {
      topic: 'Trafik Yanılgısı',
      channel: 'chaos',
      visual_theme: {
        bg_color: '#F4F8FF',
        card_color: '#FFFFFF',
        accent_color: '#2563EB',
        secondary_color: '#FACC15',
        text_color: '#0F172A'
      },
      blocks: [
        {
          index: 0,
          start_sec: 0,
          end_sec: 2.0,
          duration_sec: 2.0,
          layout: {
            zone: 'bottom',
            card_type: 'diagram_stage',
            bg_color: '#F4F8FF',
            card_color: '#FFFFFF',
            accent_color: '#2563EB'
          },
          text_layers: {
            top_text: 'SAHNE 01 · TRAFİK',
            body_text: 'Yan şerit her zaman daha hızlı görünür.'
          },
          emphasis: {
            highlight_words: ['hızlı', 'şerit'],
            highlight_color: '#FACC15',
            style: 'pill_accent'
          },
          elements: [
            { kind: 'object', name: 'Çift şerit trafikte dizili araçlar', motion: { action: 'farlar yanıp söner', timing_sec: '0-2' } }
          ],
          transition_out: { type: 'slideleft', duration_sec: 0.25 }
        },
        {
          index: 1,
          start_sec: 2.0,
          end_sec: 4.0,
          duration_sec: 2.0,
          layout: {
            zone: 'center',
            card_type: 'character_spotlight',
            bg_color: '#F2FBF8',
            card_color: '#FFFFFF',
            accent_color: '#0D9488'
          },
          text_layers: {
            top_text: 'SAHNE 02 · ALGI',
            body_text: 'Çünkü beyin geçen araçları daha çok fark eder.'
          },
          emphasis: {
            highlight_words: ['beyin', 'fark'],
            highlight_color: '#FACC15',
            style: 'pill_accent'
          },
          elements: [
            { kind: 'character', name: 'Anlatıcı uzman karakter', position: 'left', motion: { action: 'slide_up', timing_sec: '0-2' } },
            { kind: 'icon', name: 'Beyin nöron bağlantısı', position: 'right', motion: { action: 'pulse', timing_sec: '0.2-2' } }
          ],
          transition_out: { type: 'fade', duration_sec: 0.2 }
        }
      ]
    };

    const jpgPath = path.join(tmpDir, 'still.jpg');
    await renderer.renderStoryboardStillJpg({
      block: storyboard.blocks[0],
      theme: storyboard.visual_theme,
      dest: jpgPath,
      totalBlocks: 2
    });
    assert.ok(fs.existsSync(jpgPath) && fs.statSync(jpgPath).size > 5000, 'still JPG rendered');

    const mp4Path = path.join(tmpDir, 'full_storyboard.mp4');
    const res = await renderer.renderFullStoryboard({
      storyboard,
      workDir: path.join(tmpDir, 'work'),
      dest: mp4Path,
      targetDuration: 4.0
    });
    assert.equal(res.segments.length, 2);
    assert.ok(fs.existsSync(mp4Path) && fs.statSync(mp4Path).size > 20000, 'full MP4 rendered');

    const info = probeVideo(mp4Path);
    const vStream = (info.streams || []).find((s) => s.codec_type === 'video');
    const aStream = (info.streams || []).find((s) => s.codec_type === 'audio');
    assert.ok(vStream, 'has video stream');
    assert.equal(vStream.width, 1080);
    assert.equal(vStream.height, 1920);
    assert.equal(vStream.r_frame_rate, '30/1');
    assert.equal(aStream, undefined, 'storyboard visual layer is silent (-an) for TTS mux');
    const dur = Number(info.format && info.format.duration);
    assert.ok(dur >= 3.4 && dur <= 4.4, `duration ~4.0s (got ${dur})`);

    // Must have zero false-positive freeze events under documentary-measure freezedetect (-60dB / 0.5s)
    const measure = require('../documentary-measure');
    const m = await measure.measureFile(mp4Path);
    assert.equal(m.freeze_events, 0, 'continuous ambient motion prevents false freeze QC rejection');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('UI HTML synced with exact 4 storyboard_anim buttons, render button and valid inline script', () => {
  const pubHtml = fs.readFileSync(path.join(__dirname, '..', 'public', 'index.html'), 'utf8');
  const rootHtml = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  assert.equal(pubHtml, rootHtml, 'public/index.html and index.html are identical');

  const kenBtns = pubHtml.match(/data-rm-opt="kenburns"/g) || [];
  const remBtns = pubHtml.match(/data-rm-opt="remotion"/g) || [];
  assert.equal(kenBtns.length, 4, 'exact 4 kenburns mode buttons (1 per production panel)');
  assert.equal(remBtns.length, 4, 'exact 4 remotion mode buttons (1 per production panel)');
  assert.equal((pubHtml.match(/data-rm-opt="animated"/g) || []).length, 0, 'animated button removed from UI');
  assert.equal((pubHtml.match(/data-rm-opt="vector_card"/g) || []).length, 0, 'vector_card button removed from UI');
  assert.equal((pubHtml.match(/data-rm-opt="storyboard_anim"/g) || []).length, 0, 'storyboard_anim button removed from UI');
  assert.ok(pubHtml.includes('id="reelSbRenderBtn"'), 'direct MP4 render button in storyboard box');
  assert.ok(pubHtml.includes('async function renderCurrentReelStoryboard()'), 'renderCurrentReelStoryboard function present');
  assert.ok(pubHtml.includes('.rq-note.err{display:block;'), 'queue error text overrides global .err display:none');

  const scripts = [...pubHtml.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.ok(scripts.length > 0);
  for (const m of scripts) {
    assert.doesNotThrow(() => new Function(m[1]), 'inline script parses cleanly');
  }
});

test('green-screen intro attachment is disabled so videos start directly at 0.00s', () => {
  const docRun = require('../documentary-run');
  assert.equal(docRun.shouldAttachGreenScreenIntro({ renderMode: 'storyboard_anim' }), false);
  assert.equal(docRun.shouldAttachGreenScreenIntro({ renderMode: 'vector_card' }), false);
  assert.equal(docRun.shouldAttachGreenScreenIntro({ renderMode: 'animated' }), false);
  assert.equal(docRun.shouldAttachGreenScreenIntro({ renderMode: 'kenburns' }), false);
  assert.equal(docRun.shouldAttachGreenScreenIntro({ renderMode: 'storyboard_anim', enableGreenScreenIntro: true }), false);
});

test('SAFE_ZONES and computeStageGeometry guarantee zero vertical overlap across hook, text, card, subtitles, bottom label, and progress bar', () => {
  const z = renderer.SAFE_ZONES;
  assert.ok(z.hookBanner.yMax < z.stepBar.yMin, 'hook banner separated from step bar');
  assert.ok(z.stepBar.yMax < z.bodyText.yMin, 'step bar separated from body text');
  assert.ok(z.bodyText.yMax < z.cardStage.yMin, 'body text separated from illustration card');
  assert.ok(z.cardStage.yMax < z.subtitleCorridor.yMin, 'card separated from ASS subtitle corridor');
  assert.ok(z.subtitleCorridor.yMax < z.bottomLabel.yMin, 'subtitle corridor separated from bottom label');
  assert.ok(z.bottomLabel.yMax < z.progressBar.yMin, 'bottom label separated from progress bar');

  for (const zone of ['top', 'center', 'bottom', 'split_horizontal', 'full_stage']) {
    const geom = renderer.computeStageGeometry({ layout: { zone } });
    const cardTop1080 = geom.cardBox.y * 2;
    const cardBot1080 = (geom.cardBox.y + geom.cardBox.h) * 2;
    const wl = renderer.layoutHighlightedWords({
      text_layers: { body_text: 'Arılar nektardaki suyu uçurup doğal koruma kalkanı kurarak balı korur.' },
      emphasis: { highlight_words: ['arılar', 'koruma'] }
    }, geom.textBox1080);
    const textTop = Math.min(...wl.tokens.map((t) => t.y));
    const textBot = Math.max(...wl.tokens.map((t) => t.y + wl.fontSize));

    assert.ok(cardTop1080 > z.stepBar.yMax, `card below step bar & hook banner for ${zone}`);
    assert.ok(cardBot1080 < z.subtitleCorridor.yMin, `card above subtitle corridor for ${zone}`);
    assert.ok(textTop > z.stepBar.yMax, `body text below step bar & hook banner for ${zone}`);
    assert.ok(textBot < z.subtitleCorridor.yMin, `body text above subtitle corridor for ${zone}`);
    // Card and body text never overlap each other
    assert.ok(textBot < cardTop1080 || cardBot1080 < textTop, `body text and card do not overlap for ${zone}`);
  }
});

test('rich concept-accurate motifs classify bee/honey, honeycomb, shield, comparison bars, timeline, water, eye, and dialogue', () => {
  assert.equal(renderer.classifyVisualMotif({ name: 'Uçan arı ve bal kavanozu' }), 'bee_honey');
  assert.equal(renderer.classifyVisualMotif({ name: 'Altıgen bal peteği' }), 'honeycomb');
  assert.equal(renderer.classifyVisualMotif({ name: 'Bakteri koruma kalkanı' }), 'shield_protect');
  assert.equal(renderer.classifyVisualMotif({ name: 'Karşılaştırma sütun grafiği' }), 'comparison_bars');
  assert.equal(renderer.classifyVisualMotif({ name: 'Antik Mısır zaman çizelgesi süreç adımları' }), 'process_timeline');
  assert.equal(renderer.classifyVisualMotif({ name: 'Su nem damlası buharlaşma' }), 'water_molecule');
  assert.equal(renderer.classifyVisualMotif({ name: 'Frekans illüzyonu odak gözü' }), 'eye_perception');
  assert.equal(renderer.classifyVisualMotif({ name: 'İkna dili diyalog konuşma balonu' }), 'word_speech');

  // Empty elements[] auto-composes rich concept-matched illustrations from block context
  const resolved = renderer.resolveBlockIllustrations({
    text_layers: { top_text: 'Bal ve Arılar', body_text: 'Arılar nektardan bal üretir.' },
    elements: []
  });
  assert.ok(resolved.length >= 2);
  assert.equal(resolved[0]._resolvedMotif, 'bee_honey');
});
