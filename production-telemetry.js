'use strict';

const fs = require('fs');
const path = require('path');

const MAX_EVENTS = 80;

function clampPct(n) {
  const v = Number(n);
  if (!Number.isFinite(v)) return 0;
  return Math.max(0, Math.min(100, Math.round(v)));
}

function formatFriendlyModelName(rawModel = '') {
  const s = String(rawModel || '').trim();
  if (!s) return 'AI';
  const low = s.toLowerCase();
  if (low.includes('gemma-3-12b')) return 'Gemma-3 12B';
  if (low.includes('gemma-4-31b')) return 'Gemma-4 31B';
  if (low.includes('gemma-4-26b')) return 'Gemma-4 26B';
  if (low.includes('qwen3.8-27b') || low.includes('qwen-3.8')) return 'Qwen 3.8';
  if (low.includes('gpt-oss-120b')) return 'GPT-OSS 120B';
  if (low.includes('gpt-oss-20b')) return 'GPT-OSS 20B';
  if (low.includes('nemotron-3-nano-omni') || low.includes('omni')) return 'Nemotron Omni (Video+Ses)';
  if (low.includes('nemotron-3.5-super-vl')) return 'Nemotron Super VL (Video)';
  if (low.includes('nemotron-3.5-lightning')) return 'Nemotron 3.5';
  if (low.includes('pixtral-12b')) return 'Pixtral 12B';
  if (low.includes('mistral-small')) return 'Mistral Small';
  return s.split('/').pop().replace(/:free$/i, '').slice(0, 24);
}

function formatElapsedMmSs(sec) {
  const s = Math.max(0, Math.floor(Number(sec) || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  const pad = (x) => String(x).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(r)}` : `${pad(m)}:${pad(r)}`;
}

let state = makeInitialState();
let jobsRootRef = '';
let eventSeq = 0;

function makeInitialState() {
  return {
    running: false,
    startedAt: 0,
    finishedAt: 0,
    title: '',
    stage: '',
    label: 'Hazır',
    percent: 0,
    sceneCurrent: 0,
    sceneTotal: 0,
    round: 0,
    maxRounds: 0,
    lockedCount: 0,
    frameCurrent: 0,
    frameTotal: 0,
    activeModel: '',
    previewPath: '',
    previewSeq: 0,
    previewLabel: '',
    error: '',
    outPath: '',
    events: []
  };
}

function setJobsRoot(dir) {
  jobsRootRef = dir ? String(dir) : '';
}

function mirrorActiveJson() {
  if (!jobsRootRef) return;
  try {
    const file = path.join(jobsRootRef, 'active.json');
    let prev = {};
    try { prev = JSON.parse(fs.readFileSync(file, 'utf8')); } catch {}
    fs.mkdirSync(jobsRootRef, { recursive: true });
    fs.writeFileSync(file, JSON.stringify({
      ...prev,
      running: state.running,
      stage: state.stage || prev.stage || '',
      label: state.label || '',
      percent: state.percent,
      outPath: state.outPath || prev.outPath || '',
      updated_at: new Date().toISOString()
    }));
  } catch {}
}

function computeElapsedSec() {
  if (!state.startedAt) return 0;
  const end = state.running ? Date.now() : (state.finishedAt || Date.now());
  return Math.max(0, Math.floor((end - state.startedAt) / 1000));
}

function pushEvent(text, level = 'info') {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return null;
  const elapsedSec = computeElapsedSec();
  const entry = {
    seq: ++eventSeq,
    at: new Date().toISOString(),
    elapsedSec,
    elapsed: formatElapsedMmSs(elapsedSec),
    level: (level === 'ok' || level === 'warn' || level === 'error') ? level : 'info',
    text: clean.slice(0, 260)
  };
  state.events.push(entry);
  if (state.events.length > MAX_EVENTS) {
    state.events = state.events.slice(-MAX_EVENTS);
  }
  return entry;
}

function startJob({ title = '', sceneTotal = 0, stage = 'topic', label = 'Video üretimi başlatılıyor', jobsRoot = '' } = {}) {
  if (jobsRoot) setJobsRoot(jobsRoot);
  eventSeq = 0;
  state = makeInitialState();
  state.running = true;
  state.startedAt = Date.now();
  state.title = String(title || '').slice(0, 140);
  state.sceneTotal = Math.max(0, Number(sceneTotal) || 0);
  state.stage = String(stage || 'topic');
  state.label = String(label || 'Hazırlanıyor');
  state.percent = 2;
  pushEvent(`🚀 Video üretimi başlatıldı${state.title ? `: "${state.title.slice(0, 64)}"` : ''}...`, 'info');
  mirrorActiveJson();
  return getSnapshot();
}

function update(patch = {}) {
  if (!patch || typeof patch !== 'object') return getSnapshot();
  if (typeof patch.running === 'boolean') state.running = patch.running;
  if (typeof patch.title === 'string') state.title = patch.title.slice(0, 140);
  if (typeof patch.stage === 'string') state.stage = patch.stage;
  if (typeof patch.label === 'string') state.label = patch.label.slice(0, 140);
  if (patch.percent != null && Number.isFinite(Number(patch.percent))) {
    state.percent = clampPct(patch.percent);
  }
  if (patch.sceneCurrent != null && Number.isFinite(Number(patch.sceneCurrent))) {
    state.sceneCurrent = Math.max(0, Math.round(Number(patch.sceneCurrent)));
  }
  if (patch.sceneTotal != null && Number.isFinite(Number(patch.sceneTotal))) {
    state.sceneTotal = Math.max(0, Math.round(Number(patch.sceneTotal)));
  }
  if (patch.round != null && Number.isFinite(Number(patch.round))) {
    state.round = Math.max(0, Math.round(Number(patch.round)));
  }
  if (patch.maxRounds != null && Number.isFinite(Number(patch.maxRounds))) {
    state.maxRounds = Math.max(0, Math.round(Number(patch.maxRounds)));
  }
  if (patch.lockedCount != null && Number.isFinite(Number(patch.lockedCount))) {
    state.lockedCount = Math.max(0, Math.round(Number(patch.lockedCount)));
  }
  if (patch.frameCurrent != null && Number.isFinite(Number(patch.frameCurrent))) {
    state.frameCurrent = Math.max(0, Math.round(Number(patch.frameCurrent)));
  }
  if (patch.frameTotal != null && Number.isFinite(Number(patch.frameTotal))) {
    state.frameTotal = Math.max(0, Math.round(Number(patch.frameTotal)));
  }
  if (typeof patch.activeModel === 'string') state.activeModel = patch.activeModel;
  if (typeof patch.error === 'string') state.error = patch.error.slice(0, 300);
  if (typeof patch.outPath === 'string') state.outPath = patch.outPath;
  if (typeof patch.previewLabel === 'string') state.previewLabel = patch.previewLabel.slice(0, 100);
  if (typeof patch.previewPath === 'string' && patch.previewPath) {
    try {
      if (fs.existsSync(patch.previewPath)) {
        state.previewPath = patch.previewPath;
        state.previewSeq += 1;
      }
    } catch {}
  }
  mirrorActiveJson();
  return getSnapshot();
}

function event(text, level = 'info') {
  return pushEvent(text, level);
}

function finishJob({ ok = false, outPath = '', error = '' } = {}) {
  state.running = false;
  state.finishedAt = Date.now();
  if (outPath) state.outPath = String(outPath);
  if (ok) {
    state.percent = 100;
    state.label = 'Video tamamlandı!';
    state.error = '';
    pushEvent(`🎉 Video hazır ve kaydedildi (${formatElapsedMmSs(computeElapsedSec())})!`, 'ok');
  } else {
    state.error = String(error || 'Üretim durduruldu.').slice(0, 300);
    state.label = 'Hata / durduruldu';
    pushEvent(`⛔ Üretim durdu: ${state.error.slice(0, 180)}`, 'error');
  }
  mirrorActiveJson();
  return getSnapshot();
}

function getPreviewPath() {
  return state.previewPath || '';
}

function getSnapshot() {
  let hasPreview = false;
  try {
    hasPreview = Boolean(state.previewPath && fs.existsSync(state.previewPath));
  } catch {}
  const elapsedSec = computeElapsedSec();
  return {
    running: state.running,
    startedAt: state.startedAt,
    finishedAt: state.finishedAt,
    elapsedSec,
    elapsed: formatElapsedMmSs(elapsedSec),
    title: state.title,
    stage: state.stage,
    label: state.label,
    percent: state.percent,
    sceneCurrent: state.sceneCurrent,
    sceneTotal: state.sceneTotal,
    round: state.round,
    maxRounds: state.maxRounds,
    lockedCount: state.lockedCount,
    frameCurrent: state.frameCurrent,
    frameTotal: state.frameTotal,
    activeModel: state.activeModel,
    hasPreview,
    previewSeq: state.previewSeq,
    previewLabel: state.previewLabel,
    error: state.error,
    outPath: state.outPath,
    events: state.events.slice()
  };
}

function resetTelemetryForTests() {
  eventSeq = 0;
  state = makeInitialState();
  jobsRootRef = '';
}

module.exports = {
  setJobsRoot,
  startJob,
  update,
  event,
  finishJob,
  getSnapshot,
  getPreviewPath,
  formatFriendlyModelName,
  formatElapsedMmSs,
  resetTelemetryForTests
};
