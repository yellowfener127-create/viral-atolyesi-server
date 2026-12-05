'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const voicePlan = require('../voice-tempo-plan');

test('multi-pass Gemini voice/tempo director generates non-monotonous ElevenLabs v3 plan synced with storyboard', async () => {
  const storyboard = {
    topic: 'Bal Neden Bozulmaz?',
    channel: 'therapy',
    lang: 'tr',
    total_duration_sec: 12.0,
    blocks: [
      {
        index: 0,
        start_sec: 0,
        end_sec: 3.0,
        duration_sec: 3.0,
        visual_goal: 'Kanca sorusu ile merak uyandır',
        text_layers: { top_text: '3000 YILLIK BAL', body_text: 'Üç bin yıllık balın hiç bozulmadığını biliyor muydun?' },
        emphasis: { highlight_words: ['bozulmadığını'] }
      },
      {
        index: 1,
        start_sec: 3.0,
        end_sec: 6.5,
        duration_sec: 3.5,
        visual_goal: 'Arıların nemi uçurma süreci',
        text_layers: { top_text: 'DOĞAL KALKAN', body_text: 'Arılar nektardaki suyu uçurur, bakteriler yaşayamaz.' },
        emphasis: { highlight_words: ['suyu', 'bakteriler'] }
      },
      {
        index: 2,
        start_sec: 6.5,
        end_sec: 9.5,
        duration_sec: 3.0,
        visual_goal: 'Kritik kimyasal sır',
        text_layers: { top_text: 'ASİDİK KORUMA', body_text: 'Ama asıl sır... balın doğal hidrojen peroksit üretmesidir.' },
        emphasis: { highlight_words: ['sır', 'hidrojen'] }
      },
      {
        index: 3,
        start_sec: 9.5,
        end_sec: 12.0,
        duration_sec: 2.5,
        visual_goal: 'Akılda kalıcı kapanış',
        text_layers: { top_text: 'SONUÇ', body_text: 'Kavanoz kapalı kaldıkça bal sonsuza dek taze kalır.' },
        emphasis: { highlight_words: ['sonsuza'] }
      }
    ]
  };

  let callCount = 0;
  const mockAskJson = async (_key, _prompt, schema) => {
    callCount++;
    if (schema === voicePlan.ARC_PASS_SCHEMA) {
      return {
        arc_summary: 'Hızlı merak kancası ile başlar, açıklamada dengelenir, gizli sırda yavaşlayıp duraklar ve güçlü kapanır.',
        voice_direction_overview: 'Dinamik öğretici ElevenLabs v3 sunumu.',
        base_speed: 1.0,
        segments: [
          { index: 0, dramatic_role: 'hook_curiosity', emotion_tone: 'curious', pacing_mode: 'fast_hook', target_speed: 1.12 },
          { index: 1, dramatic_role: 'clear_explanation', emotion_tone: 'calm_explanatory', pacing_mode: 'steady_clear', target_speed: 1.0 },
          { index: 2, dramatic_role: 'dramatic_reveal', emotion_tone: 'dramatic_serious', pacing_mode: 'dramatic_pause_reveal', target_speed: 0.87 },
          { index: 3, dramatic_role: 'memorable_closer', emotion_tone: 'punchy_closer', pacing_mode: 'crisp_closer', target_speed: 0.96 }
        ]
      };
    }
    // Pass 2 per-block responses
    const idx = callCount - 2;
    const configs = [
      {
        emotion_tone: 'curious',
        pacing_mode: 'fast_hook',
        speed: 1.12,
        v3_stability: 0.1, // snaps to 0.0
        similarity_boost: 0.84,
        style: 0.62,
        pause_before_sec: 0.0,
        pause_after_sec: 0.14,
        v3_audio_tags: ['curious', 'excited', 'invalid_custom_tag'],
        v3_tagged_text: '[curious] Üç bin yıllık balın [excited] hiç bozulmadığını biliyor muydun?',
        emphasis_words: [{ word: 'bozulmadığını', delivery: 'bright_punch' }],
        director_note: 'İlk 2 saniyede dikkat yakalamak için meraklı ve hafif hızlı giriş.'
      },
      {
        emotion_tone: 'calm_explanatory',
        pacing_mode: 'steady_clear',
        speed: 1.0,
        v3_stability: 0.5,
        similarity_boost: 0.82,
        style: 0.44,
        pause_before_sec: 0.1,
        pause_after_sec: 0.15,
        v3_audio_tags: ['calm'],
        v3_tagged_text: '[calm] Arılar nektardaki suyu uçurur, [short pause] bakteriler yaşayamaz.',
        emphasis_words: [{ word: 'bakteriler', delivery: 'clear_stress' }],
        director_note: 'Mekanizma net anlaşılsın diye dengeli hız.'
      },
      {
        emotion_tone: 'dramatic_serious',
        pacing_mode: 'dramatic_pause_reveal',
        speed: 0.87,
        v3_stability: 0.9, // snaps to 1.0
        similarity_boost: 0.85,
        style: 0.58,
        pause_before_sec: 0.22,
        pause_after_sec: 0.25,
        v3_audio_tags: ['serious', 'pauses'],
        v3_tagged_text: '[serious] Ama asıl sır... [pauses] balın doğal hidrojen peroksit üretmesidir.',
        emphasis_words: [{ word: 'hidrojen', delivery: 'slow_and_heavy' }],
        director_note: 'Kritik sırda belirgin yavaşlama ve duraklama.'
      },
      {
        emotion_tone: 'punchy_closer',
        pacing_mode: 'crisp_closer',
        speed: 0.95,
        v3_stability: 0.5,
        similarity_boost: 0.83,
        style: 0.5,
        pause_before_sec: 0.12,
        pause_after_sec: 0.1,
        v3_audio_tags: ['confident'],
        v3_tagged_text: '[confident] Kavanoz kapalı kaldıkça bal sonsuza dek taze kalır.',
        emphasis_words: [{ word: 'sonsuza', delivery: 'slow_and_heavy' }],
        director_note: 'Akılda kalıcı net kapanış.'
      }
    ];
    return configs[idx] || configs[0];
  };

  const plan = await voicePlan.generateVoiceTempoPlan({
    storyboard,
    channel: 'therapy',
    lang: 'tr',
    apiKey: 'fake-key-for-test',
    askJson: mockAskJson
  });

  assert.equal(callCount, 5, 'Pass 1 + 4 separate Pass 2 calls');
  assert.equal(plan.model_id, 'eleven_v3');
  assert.equal(plan.source, 'gemini_multipass');
  assert.equal(plan.pass_stats.pass1_gemini, true);
  assert.equal(plan.pass_stats.detail_gemini, 4);
  assert.equal(plan.pass_stats.detail_fallback, 0);
  assert.equal(plan.total_duration_sec, 12.0);
  assert.equal(plan.segments.length, 4);

  // Speed contrast preserved (not monotonous)
  assert.ok(plan.speed_range.max - plan.speed_range.min >= 0.2, 'distinct speed variation between fast hook and slow reveal');
  assert.equal(plan.segments[0].elevenlabs_v3.stability, 0.0);
  assert.equal(plan.segments[2].elevenlabs_v3.stability, 1.0);
  assert.equal(plan.segments[0].elevenlabs_v3.model_id, 'eleven_v3');

  // Invalid v3 tag filtered out cleanly
  assert.ok(!plan.segments[0].v3_audio_tags.includes('invalid_custom_tag'));

  // Subtitle text has zero [tag] leakage and storyboard sync bounds match 1:1
  for (let i = 0; i < plan.segments.length; i++) {
    const s = plan.segments[i];
    assert.ok(!/[\[\]]/.test(s.clean_subtitle_text), 'no audio tag brackets in clean subtitle text');
    assert.equal(s.sync_start_sec, storyboard.blocks[i].start_sec);
    assert.equal(s.sync_end_sec, storyboard.blocks[i].end_sec);
    assert.ok(s.emphasis_words.length >= 1);
  }
});

test('local rule engine fallback builds varied v3 tempo/tone plan when API key is missing or Gemini fails with quota error', async () => {
  const scenes = [
    { narration: 'Did you know traffic jams can start with zero accidents?' },
    { narration: 'Shocking truth! Just one sudden brake triggers a phantom wave.' },
    { narration: 'Because drivers react 1.5 seconds late, the gap shrinks fast.' },
    { narration: 'Wait... that tiny delay ripples backward for miles.' },
    { narration: 'Leave space ahead, and you literally dissolve the jam.' }
  ];

  // 1) Missing API key
  const offlinePlan = await voicePlan.generateVoiceTempoPlan({
    topic: 'Phantom Traffic Waves',
    scenes,
    channel: 'chaos',
    lang: 'en',
    totalDuration: 19.0
  });
  assert.equal(offlinePlan.source, 'local_rule_engine');
  assert.equal(offlinePlan.segments.length, 5);
  assert.equal(offlinePlan.total_duration_sec, 19.0);
  assert.ok(offlinePlan.speed_range.max > offlinePlan.speed_range.min, 'local rule engine varies tempo across scenes');
  assert.ok(new Set(offlinePlan.segments.map((s) => s.emotion_tone)).size >= 3, 'multiple distinct emotion tones');

  // 2) Quota 429 failure during Gemini call falls back cleanly without throwing
  const quotaPlan = await voicePlan.generateVoiceTempoPlan({
    topic: 'Phantom Traffic Waves',
    scenes,
    channel: 'epoch',
    lang: 'en',
    apiKey: 'fake-key',
    askJson: async () => { throw new Error('429 RESOURCE_EXHAUSTED quota exceeded'); }
  });
  assert.equal(quotaPlan.source, 'local_rule_engine');
  assert.equal(quotaPlan.pass_stats.detail_fallback, 5);
  assert.equal(quotaPlan.segments.length, 5);
});

test('saveVoiceTempoPlan writes structured JSON and readable Markdown cleanly', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'va-voice-plan-'));
  try {
    const plan = await voicePlan.generateVoiceTempoPlan({
      topic: 'Frekans İllüzyonu',
      narration: 'Yeni bir kelime öğrendiğinde onu her yerde duyar mısın? Aslında kelime artmadı! Sadece beynin dikkat filtresini açtı.',
      channel: 'therapy',
      lang: 'tr'
    });
    const saved = voicePlan.saveVoiceTempoPlan(tmpDir, plan);
    assert.ok(fs.existsSync(saved.jsonPath));
    assert.ok(fs.existsSync(saved.mdPath));
    const parsed = JSON.parse(fs.readFileSync(saved.jsonPath, 'utf8'));
    assert.equal(parsed.model_id, 'eleven_v3');
    assert.equal(parsed.segments.length, 3);
    assert.match(saved.readable, /ElevenLabs v3 Uzun Ses, Tonlama ve Tempo Planı/);
    assert.match(saved.readable, /Vurgulu Kelimeler/);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Studio UI and backend routes expose ElevenLabs v3 voice/tempo planner cleanly', () => {
  const pubHtml = fs.readFileSync(path.join(__dirname, '..', 'public', 'index.html'), 'utf8');
  const rootHtml = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  assert.equal(pubHtml, rootHtml, 'public/index.html and index.html synced');
  assert.ok(pubHtml.includes('id="reelVoicePlanBtn"'), 'Studio voice tempo plan trigger button exists');
  assert.ok(pubHtml.includes('id="reelVoicePlanBox"'), 'Studio voice tempo plan preview box exists');
  assert.ok(pubHtml.includes('async function buildReelVoiceTempoPlan()'), 'buildReelVoiceTempoPlan handler exists');

  const serverSrc = fs.readFileSync(path.join(__dirname, '..', 'local-downloader.js'), 'utf8');
  assert.ok(serverSrc.includes("app.post('/api/voice-tempo-plan'"), '/api/voice-tempo-plan route registered');

  const docRunSrc = fs.readFileSync(path.join(__dirname, '..', 'documentary-run.js'), 'utf8');
  assert.ok(docRunSrc.includes('voiceTempoPlan.generateVoiceTempoPlan'), 'documentary-run hooks voice tempo planner safely');

  const scripts = [...pubHtml.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  for (const m of scripts) {
    assert.doesNotThrow(() => new Function(m[1]), 'inline script parses cleanly');
  }
});
