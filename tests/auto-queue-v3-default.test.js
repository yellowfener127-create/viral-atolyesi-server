'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const { brandProfile, narrationForBrand } = require('../config/brandProfiles');
const elevenHook = require('../elevenlabs-hook');

function withCleanModelEnv(fn) {
  const prev = process.env.ELEVENLABS_MODEL_ID;
  delete process.env.ELEVENLABS_MODEL_ID;
  try {
    return fn();
  } finally {
    if (prev == null) delete process.env.ELEVENLABS_MODEL_ID;
    else process.env.ELEVENLABS_MODEL_ID = prev;
  }
}

test('Brand profiles and ElevenLabs hook default to eleven_v3 when env override is absent', () => withCleanModelEnv(() => {
  assert.equal(brandProfile('therapy').modelId, 'eleven_v3');
  assert.equal(brandProfile('epoch').modelId, 'eleven_v3');
  assert.equal(narrationForBrand('therapy').modelId, 'eleven_v3');
  assert.equal(narrationForBrand('epoch').modelId, 'eleven_v3');
  assert.equal(elevenHook.DEFAULT_MODEL_ID, 'eleven_v3');
}));

test('ElevenLabs v3 helper snaps stability to valid v3 steps and preserves only whitelisted v3 tags while keeping alignment clean', () => {
  assert.equal(elevenHook.normalizeVoiceSettingsForModel({ stability: 0.55, style: 0.45 }, 'eleven_v3').stability, 0.5);
  assert.equal(elevenHook.normalizeVoiceSettingsForModel({ stability: 0.18, style: 0.65 }, 'eleven_v3').stability, 0.0);
  assert.equal(elevenHook.normalizeVoiceSettingsForModel({ stability: 0.91, style: 0.35 }, 'eleven_v3').stability, 1.0);
  assert.equal(elevenHook.normalizeVoiceSettingsForModel({ stability: 0.55 }, 'eleven_multilingual_v2').stability, 0.55);

  const v3Text = elevenHook.spokenTextForModel('[curious] Cold water calms your heart! [random stage note]', 'eleven_v3');
  assert.match(v3Text, /^\[curious\] Cold water calms your heart!$/);

  const v2Text = elevenHook.spokenTextForModel('[curious] Cold water calms your heart!', 'eleven_multilingual_v2');
  assert.equal(v2Text, 'Cold water calms your heart!');

  // Simulated ElevenLabs v3 alignment where [curious] appears in character list
  const rawChars = Array.from('[curious] Cold water');
  const starts = rawChars.map((_, idx) => idx * 0.05);
  const ends = rawChars.map((_, idx) => (idx + 1) * 0.05);
  const words = elevenHook.wordsFromAlignment('Cold water', {
    characters: rawChars,
    character_start_times_seconds: starts,
    character_end_times_seconds: ends
  });
  assert.equal(words.length, 2);
  assert.equal(words[0].word, 'Cold');
  assert.equal(words[1].word, 'water');
  assert.ok(words[0].start >= 0.45 && words[0].start <= 0.55, `Expected Cold start near 0.50s, got ${words[0].start}`);
  assert.ok(words[1].start > words[0].end, 'Second word starts after first word');
});

test('documentary-run executes Visual Storyboard -> Voice/Tempo Plan (v3) -> ElevenLabs v3 TTS -> Audio Alignment in order', () => {
  const docRunSrc = fs.readFileSync(path.join(ROOT, 'documentary-run.js'), 'utf8');
  const sbIdx = docRunSrc.indexOf('visualStoryboard.generateVisualStoryboard');
  const vtIdx = docRunSrc.indexOf('voiceTempoPlan.generateVoiceTempoPlan');
  const ttsIdx = docRunSrc.indexOf('resolveSceneTtsDelivery(preTtsVoicePlan');
  const alignIdx = docRunSrc.indexOf('storyboardRenderer.alignStoryboardToAudio');

  assert.ok(sbIdx > 0, 'visualStoryboard.generateVisualStoryboard present');
  assert.ok(vtIdx > 0, 'voiceTempoPlan.generateVoiceTempoPlan present');
  assert.ok(ttsIdx > 0, 'resolveSceneTtsDelivery present');
  assert.ok(alignIdx > 0, 'alignStoryboardToAudio present');

  assert.ok(sbIdx < vtIdx, 'Visual storyboard runs before Voice/Tempo plan');
  assert.ok(vtIdx < ttsIdx, 'Voice/Tempo plan runs before ElevenLabs TTS synthesis');
  assert.ok(ttsIdx < alignIdx, 'Storyboard audio alignment runs after ElevenLabs TTS synthesis');

  assert.ok(docRunSrc.includes("opts.ttsModel || process.env.ELEVENLABS_MODEL_ID || 'eleven_v3'"), 'documentary-run defaults TTS model to eleven_v3');
  assert.ok(docRunSrc.includes('opts.voiceTempoPlanData'), 'documentary-run reuses studio-provided voice tempo plan when available');
});

test('local-downloader routes default TTS model to eleven_v3 and forward voice_tempo_plan fields', () => {
  const srvSrc = fs.readFileSync(path.join(ROOT, 'local-downloader.js'), 'utf8');
  assert.ok(srvSrc.includes("modelId: req.body?.modelId || req.body?.model_id || 'eleven_v3'"), '/api/voice-script defaults to eleven_v3');
  assert.ok(srvSrc.includes("const requestedTtsModel = String(req.body?.tts_model || req.body?.model_id || '').trim() || 'eleven_v3';"), '/documentary defaults to eleven_v3');
  assert.ok(srvSrc.includes('voiceTempoPlanData:'), '/documentary forwards voiceTempoPlanData');
});

test('Studio UI locks ElevenLabs v3 as default and auto-runs full pipeline on Üret · Kuyruğa Ekle while preserving manual preview buttons', () => {
  const rootHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const pubHtml = fs.readFileSync(path.join(ROOT, 'public', 'index.html'), 'utf8');
  assert.equal(rootHtml, pubHtml, 'index.html and public/index.html stay byte-for-byte synced');

  // v3 locked as default (no v2 selected dropdown)
  assert.ok(rootHtml.includes('const DEFAULT_ELEVENLABS_TTS_MODEL = "eleven_v3";'), 'DEFAULT_ELEVENLABS_TTS_MODEL constant set to eleven_v3');
  assert.ok(rootHtml.includes('id="reelSceneModel" value="eleven_v3"'), '#reelSceneModel locked to eleven_v3');
  assert.ok(!rootHtml.includes('<option value="eleven_multilingual_v2" selected>'), 'v2 is no longer pre-selected');

  // Manual preview buttons remain usable independently
  assert.ok(rootHtml.includes('id="reelSpeakBtn"') && rootHtml.includes('onclick="voiceReelScenes()"'), 'Manual Seslendir (ElevenLabs) button preserved');
  assert.ok(rootHtml.includes('id="reelStoryboardBtn"') && rootHtml.includes('onclick="buildReelVisualStoryboard()"'), 'Manual Görsel Hikâye Senaryosu button preserved');
  assert.ok(rootHtml.includes('id="reelVoicePlanBtn"') && rootHtml.includes('onclick="buildReelVoiceTempoPlan()"'), 'Manual Ses, Tonlama & Tempo Planı (v3) button preserved');

  // Queue button automatically orchestrates Storyboard -> Voice/Tempo Plan (v3) -> ElevenLabs v3 + Render
  assert.ok(rootHtml.includes('async function prepareReelQueueAutoPlans(item, keys)'), 'Auto plan orchestrator exists');
  assert.ok(rootHtml.includes('await prepareReelQueueAutoPlans(item, keys);'), 'produceReelQueueItem invokes auto plan orchestrator');
  assert.ok(rootHtml.includes('voice_tempo_plan_data: item.voiceTempoPlan || undefined'), 'Queue sends generated voice/tempo plan to /documentary');
  assert.ok(rootHtml.includes('tts_model: DEFAULT_ELEVENLABS_TTS_MODEL'), 'Direct and queue productions pass eleven_v3 model');

  // All inline scripts parse cleanly
  const scripts = [...rootHtml.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.ok(scripts.length >= 1, 'inline scripts found');
  for (const m of scripts) {
    assert.doesNotThrow(() => new Function(m[1]), 'inline script syntax valid');
  }
});
