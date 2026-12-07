const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('fs');
const os = require('os');
const path = require('path');

const sb = require('../visual-storyboard');

test('multi-pass visual director runs Pass 1 beat map plus separate Pass 2 call per time-slice block', async () => {
  const calls = [];
  const mockAsk = async (apiKey, prompt, schema) => {
    calls.push({ apiKey, prompt, schema });
    if (schema === sb.BEAT_MAP_SCHEMA) {
      return {
        visual_theme: {
          style_name: 'Clean bright urban explainer',
          bg_color: '#FFF8F2',
          card_color: '#FFFFFF',
          accent_color: '#F97316',
          secondary_color: '#06B6D4',
          text_color: '#18181B',
          recurring_character: 'Friendly minimalist vector host in orange sweater',
          typography_family: 'Segoe UI',
          pacing_note: '3-second dynamic visual cuts'
        },
        blocks: [
          { index: 0, start_sec: 0, end_sec: 3, spoken_segment: 'Why does a traffic jam form when nobody even crashed?', visual_goal: 'Show cars queuing and headlights flashing', layout_hint: 'split_horizontal', card_type_hint: 'diagram_stage', transition_out: 'smoothleft' },
          { index: 1, start_sec: 3, end_sec: 6, spoken_segment: 'One driver taps the brake for half a second.', visual_goal: 'Close-up brake light ripple', layout_hint: 'center', card_type_hint: 'speech_bubble', transition_out: 'dissolve' },
          { index: 2, start_sec: 6, end_sec: 9, spoken_segment: 'Each car behind reacts slightly slower and stacks up.', visual_goal: 'Ranking wave delay bars', layout_hint: 'top', card_type_hint: 'ranking_card', transition_out: 'fade' },
          { index: 3, start_sec: 9, end_sec: 12, spoken_segment: 'Myth says bad roads cause it; fact is tiny reaction delays.', visual_goal: 'Myth vs fact split comparison', layout_hint: 'split_vertical', card_type_hint: 'comparison_card', transition_out: 'fade' }
        ]
      };
    }
    const idx = calls.length - 2;
    return {
      layout: {
        zone: idx % 2 === 0 ? 'split_horizontal' : 'center',
        card_type: idx === 0 ? 'diagram_stage' : idx === 3 ? 'comparison_card' : 'speech_bubble',
        bg_color: '#FFF8F2',
        card_color: '#FFFFFF',
        accent_color: '#F97316'
      },
      elements: [
        {
          id: `cars_${idx}`,
          kind: 'object',
          name: 'Row of minimalist cars in traffic',
          position: 'center',
          color: '#334155',
          state: 'queuing',
          motion: { action: 'cars lining up sequentially in traffic lane', direction: 'right', easing: 'ease_out', timing_sec: '0.0-2.5', loop: false }
        },
        {
          id: `lights_${idx}`,
          kind: 'icon',
          name: 'Flashing headlights and brake lights',
          position: 'right',
          color: '#F59E0B',
          state: 'blinking',
          motion: { action: 'headlights blinking rhythmically as chain reaches rear', direction: 'left', easing: 'ease_in_out', timing_sec: '0.4-3.0', loop: true }
        }
      ],
      text_layers: {
        top_text: `BLOK ${idx + 1}`,
        body_text: 'Phantom traffic waves start from one tiny brake tap.',
        bottom_text: '0.5s reaction lag',
        spoken_line: `Spoken beat ${idx + 1}`
      },
      emphasis: {
        highlight_words: ['Phantom', 'brake'],
        highlight_count: 2,
        style: 'pill_accent',
        highlight_color: '#F97316'
      },
      typography: {
        font_family: 'Segoe UI',
        title_size: 40,
        body_size: 30,
        weight: 'bold',
        alignment: 'left',
        text_color: '#18181B'
      },
      transition_out: { type: 'smoothleft', duration_sec: 0.25 },
      director_note: 'Cars line up smoothly while headlights blink and key words pop.'
    };
  };

  const plan = await sb.generateVisualStoryboard({
    topic: 'Why phantom traffic jams happen without a crash',
    narration: 'Why does a traffic jam form when nobody even crashed? One driver taps the brake for half a second. Each car behind reacts slightly slower and stacks up. Myth says bad roads cause it; fact is tiny reaction delays.',
    totalDuration: 12,
    channel: 'chaos',
    lang: 'en',
    apiKey: 'fake-key',
    askJson: mockAsk
  });

  // 1 Pass 1 call + 4 separate Pass 2 calls = 5 total calls
  assert.equal(calls.length, 5);
  assert.equal(calls[0].schema, sb.BEAT_MAP_SCHEMA);
  for (let i = 1; i < calls.length; i++) {
    assert.equal(calls[i].schema, sb.BLOCK_DETAIL_SCHEMA);
    assert.match(calls[i].prompt, /PASS 2 OF 2/);
  }
  // Pass 2 block #2 explicitly instructs avoiding repetitive back-to-back animations
  assert.match(calls[2].prompt, /avoiding repetitive back-to-back animations/);

  assert.equal(plan.source, 'gemini_multipass');
  assert.equal(plan.pass_stats.pass1_gemini, true);
  assert.equal(plan.pass_stats.detail_passes, 4);
  assert.equal(plan.pass_stats.detail_gemini, 4);
  assert.equal(plan.pass_stats.detail_fallback, 0);
  assert.deepEqual(plan.validation_issues, []);
  assert.equal(plan.blocks.length, 4);
  assert.equal(plan.blocks[0].start_sec, 0);
  assert.equal(plan.blocks[3].end_sec, 12);
  assert.match(plan.blocks[0].elements[0].motion.action, /cars lining up/i);
  assert.match(plan.blocks[0].elements[1].motion.action, /headlights blinking/i);
  assert.deepEqual(plan.blocks[0].emphasis.highlight_words, ['Phantom', 'brake']);
  assert.equal(plan.blocks[0].emphasis.highlight_count, 2);
});

test('partial Pass 2 failure and offline fallback both produce valid machine-readable storyboards', async () => {
  let step = 0;
  const flakyAsk = async (apiKey, prompt, schema) => {
    step++;
    if (schema === sb.BEAT_MAP_SCHEMA) {
      return sb.fallbackBeatMap({
        topic: 'Why adding because boosts persuasion',
        narration: 'Adding one word because lifts agreement from 60% to 93%.',
        sceneLines: [
          'Adding one simple word lifts agreement to 93 percent.',
          'In a Harvard study people asked to cut the copy line.',
          'Simply adding because lowered resistance instantly.',
          'Next time attach a short reason to any request.'
        ],
        totalDuration: 16,
        channel: 'chaos'
      });
    }
    if (step === 3) throw new Error('Simulated transient Gemini timeout on block 2');
    return null; // triggers clean fallback on other blocks too
  };

  const partial = await sb.generateVisualStoryboard({
    topic: 'Why adding because boosts persuasion',
    scenes: [
      { narration: 'Adding one simple word lifts agreement to 93 percent.' },
      { narration: 'In a Harvard study people asked to cut the copy line.' },
      { narration: 'Simply adding because lowered resistance instantly.' },
      { narration: 'Next time attach a short reason to any request.' }
    ],
    totalDuration: 16,
    channel: 'chaos',
    apiKey: 'fake-key',
    askJson: flakyAsk
  });
  assert.deepEqual(partial.validation_issues, []);
  assert.equal(partial.blocks.length, 4);
  assert.equal(partial.pass_stats.pass1_gemini, true);
  assert.equal(partial.pass_stats.detail_fallback, 4);

  const offline = await sb.generateVisualStoryboard({
    topic: 'Trafikte gizli dur-kalk dalgası neden oluşur?',
    narration: 'Hiç kaza yokken trafik neden kilitlenir? Tek bir sürücünün yarım saniyelik freni arkadaki araçları sıraya dizer ve farlar peş peşe yanar. Efsane yolların darlığı der; gerçek ise insan tepki gecikmesidir.',
    totalDuration: 15,
    channel: 'therapy',
    lang: 'tr'
  });
  assert.equal(offline.source, 'local_fallback');
  assert.deepEqual(offline.validation_issues, []);
  assert.ok(offline.blocks.length >= 3);
  for (const block of offline.blocks) {
    assert.ok(block.elements.length >= 2);
    assert.ok(block.emphasis.highlight_words.length >= 1);
    assert.equal(block.emphasis.highlight_count, block.emphasis.highlight_words.length);
  }
});

test('saveVisualStoryboard writes both structured JSON and readable Markdown instructions', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vsb-save-'));
  try {
    const plan = await sb.generateVisualStoryboard({
      topic: 'Why jeans have a tiny fifth pocket',
      scenes: [
        { narration: 'That tiny pocket on your jeans was never meant for coins.' },
        { narration: 'In 1873 Levi Strauss designed it to protect pocket watches.' },
        { narration: 'Wristwatches replaced them, yet the pocket stayed.' }
      ],
      totalDuration: 12,
      channel: 'therapy',
      lang: 'en'
    });
    const saved = sb.saveVisualStoryboard(tmp, plan);
    assert.equal(fs.existsSync(saved.jsonPath), true);
    assert.equal(fs.existsSync(saved.mdPath), true);

    const parsed = JSON.parse(fs.readFileSync(saved.jsonPath, 'utf8'));
    assert.equal(parsed.blocks.length, plan.blocks.length);
    assert.deepEqual(sb.validateStoryboard(parsed), []);

    const md = fs.readFileSync(saved.mdPath, 'utf8');
    assert.match(md, /# Görsel Hikâye Senaryosu/);
    assert.match(md, /## Blok 1 · 0\.0s/);
    assert.match(md, /Kelime Vurgusu/);
    assert.match(md, /Sahne Öğeleri ve Hareketleri/);
    assert.match(md, /Tipografi/);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('UI exposes Visual Storyboard trigger and preview panel cleanly in synced HTML', () => {
  const pub = fs.readFileSync(path.join(__dirname, '..', 'public', 'index.html'), 'utf8');
  const root = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  assert.equal(pub, root, 'public/index.html and index.html must stay synced');
  assert.match(pub, /id="reelStoryboardBtn"/);
  assert.match(pub, /id="reelStoryboardBox"/);
  assert.match(pub, /\/api\/visual-storyboard/);
  const script = pub.match(/<script[^>]*>([\s\S]*?)<\/script>/i)[1];
  assert.doesNotThrow(() => new Function(script));
});
