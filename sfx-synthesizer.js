'use strict';

/**
 * Prosedürel Stüdyo SFX Sentezleyicisi ($0 Harici Maliyetsiz)
 *
 * Saf Node.js 16-bit PCM WAV üreticisi + FFmpeg çoklu zaman-damgalı mikser.
 * assets/sfx/ içine 10 temiz stüdyo ses efekti üretir ve sahnelerle milisaniye
 * hassasiyetinde miksler.
 */

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const SAMPLE_RATE = 44100;
const DEFAULT_SFX_DIR = path.join(__dirname, 'assets', 'sfx');

const SFX_CATALOG = Object.freeze([
  'whoosh',
  'pop',
  'ding',
  'boom',
  'thunder',
  'tick',
  'sparkle',
  'alarm',
  'splash',
  'swish_up'
]);

function clampSample(v) {
  return Math.max(-1, Math.min(1, v));
}

function encodeMonoWav16(samples, sampleRate = SAMPLE_RATE) {
  const count = samples.length;
  const dataBytes = count * 2;
  const buf = Buffer.alloc(44 + dataBytes);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + dataBytes, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16); // PCM
  buf.writeUInt16LE(1, 20);  // linear PCM
  buf.writeUInt16LE(1, 22);  // mono
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(dataBytes, 40);
  for (let i = 0; i < count; i++) {
    const s = Math.round(clampSample(samples[i]) * 32767);
    buf.writeInt16LE(s, 44 + i * 2);
  }
  return buf;
}

// Deterministik gürültü üreteci (her seferinde temiz tekrarlanabilir SFX)
function createNoiseGen(seed = 1337) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return (s / 0xffffffff) * 2 - 1;
  };
}

function synthesizeSfxSamples(name) {
  const sr = SAMPLE_RATE;
  const rand = createNoiseGen(name.split('').reduce((a, c) => a * 31 + c.charCodeAt(0), 7));

  if (name === 'whoosh') {
    const dur = 0.34;
    const n = Math.round(dur * sr);
    const out = new Float32Array(n);
    let lp = 0;
    let bp = 0;
    for (let i = 0; i < n; i++) {
      const u = i / n;
      const env = Math.sin(Math.PI * u) * Math.pow(Math.sin(Math.PI * u), 0.6);
      const raw = rand();
      // Basit yumuşak alçak-geçiren + hafif merkez süpürme
      const cutoff = 0.04 + 0.14 * Math.sin(Math.PI * u);
      lp += cutoff * (raw - lp);
      bp += 0.12 * (lp - bp);
      const tone = Math.sin(2 * Math.PI * (140 + 220 * u) * (i / sr)) * 0.12;
      out[i] = (lp * 0.75 + bp * 0.45 + tone) * env * 0.78;
    }
    return out;
  }

  if (name === 'pop') {
    const dur = 0.15;
    const n = Math.round(dur * sr);
    const out = new Float32Array(n);
    let phase = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      const u = i / n;
      const freq = 240 + 440 * Math.pow(u, 0.55);
      phase += (2 * Math.PI * freq) / sr;
      const env = Math.exp(-t * 28) * Math.min(1, t / 0.004);
      out[i] = (Math.sin(phase) * 0.8 + Math.sin(phase * 2) * 0.2) * env * 0.82;
    }
    return out;
  }

  if (name === 'ding') {
    const dur = 0.58;
    const n = Math.round(dur * sr);
    const out = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      const attack = Math.min(1, t / 0.006);
      const env = attack * Math.exp(-t * 5.8);
      const s =
        Math.sin(2 * Math.PI * 880 * t) * 0.58 +
        Math.sin(2 * Math.PI * 1320 * t) * 0.26 * Math.exp(-t * 3.5) +
        Math.sin(2 * Math.PI * 1760 * t) * 0.16 * Math.exp(-t * 7.5);
      out[i] = s * env * 0.78;
    }
    return out;
  }

  if (name === 'boom') {
    const dur = 0.62;
    const n = Math.round(dur * sr);
    const out = new Float32Array(n);
    let phase = 0;
    let lp = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      const freq = 42 + 96 * Math.exp(-t * 11);
      phase += (2 * Math.PI * freq) / sr;
      const sub = Math.sin(phase);
      lp += 0.06 * (rand() - lp);
      const transient = lp * Math.exp(-t * 22) * 0.55;
      const env = Math.min(1, t / 0.008) * Math.exp(-t * 5.2);
      out[i] = (sub * 0.85 + transient) * env * 0.88;
    }
    return out;
  }

  if (name === 'thunder') {
    const dur = 0.96;
    const n = Math.round(dur * sr);
    const out = new Float32Array(n);
    let lp1 = 0;
    let lp2 = 0;
    let subPhase = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      const raw = rand();
      // İlk 90ms elektrik çatırtısı + ardından yuvarlanan derin gök gürültüsü
      lp1 += 0.032 * (raw - lp1);
      lp2 += 0.009 * (raw - lp2);
      subPhase += (2 * Math.PI * (52 + 28 * Math.sin(t * 9))) / sr;
      const crack = raw * Math.exp(-t * 24) * Math.min(1, t / 0.003) * 0.65;
      const rumbleEnv = Math.min(1, t / 0.04) * Math.exp(-t * 2.5) * (0.72 + 0.28 * Math.sin(t * 26));
      const rumble = (lp1 * 0.45 + lp2 * 0.85 + Math.sin(subPhase) * 0.25) * rumbleEnv;
      out[i] = (crack + rumble) * 0.86;
    }
    return out;
  }

  if (name === 'tick') {
    const dur = 0.085;
    const n = Math.round(dur * sr);
    const out = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      const env = Math.min(1, t / 0.0015) * Math.exp(-t * 68);
      const s = Math.sin(2 * Math.PI * 1450 * t) * 0.6 + Math.sin(2 * Math.PI * 2900 * t) * 0.35 + rand() * 0.15;
      out[i] = s * env * 0.72;
    }
    return out;
  }

  if (name === 'sparkle') {
    const dur = 0.50;
    const n = Math.round(dur * sr);
    const out = new Float32Array(n);
    const notes = [1046.5, 1318.5, 1568.0, 2093.0];
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      let sum = 0;
      for (let k = 0; k < notes.length; k++) {
        const dt = t - k * 0.065;
        if (dt >= 0) {
          const env = Math.min(1, dt / 0.005) * Math.exp(-dt * 8.5);
          sum += Math.sin(2 * Math.PI * notes[k] * dt) * env * 0.35;
        }
      }
      out[i] = sum * 0.82;
    }
    return out;
  }

  if (name === 'alarm') {
    const dur = 0.46;
    const n = Math.round(dur * sr);
    const out = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      const pulse = (t < 0.18 || (t > 0.23 && t < 0.42)) ? 1 : 0;
      const freq = t < 0.21 ? 780 : 980;
      const localT = t < 0.21 ? t : Math.max(0, t - 0.23);
      const env = pulse * Math.min(1, localT / 0.008) * Math.exp(-localT * 6);
      out[i] = (Math.sin(2 * Math.PI * freq * t) * 0.75 + Math.sin(4 * Math.PI * freq * t) * 0.15) * env * 0.65;
    }
    return out;
  }

  if (name === 'splash') {
    const dur = 0.46;
    const n = Math.round(dur * sr);
    const out = new Float32Array(n);
    let lp = 0;
    let bPhase = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      lp += 0.12 * (rand() - lp);
      const bubbleFreq = 320 + 280 * Math.abs(Math.sin(t * 28));
      bPhase += (2 * Math.PI * bubbleFreq) / sr;
      const env = Math.min(1, t / 0.015) * Math.exp(-t * 5.6);
      out[i] = (lp * 0.65 + Math.sin(bPhase) * 0.28) * env * 0.78;
    }
    return out;
  }

  // swish_up
  const dur = 0.30;
  const n = Math.round(dur * sr);
  const out = new Float32Array(n);
  let phase = 0;
  let lp = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    const u = i / n;
    const freq = 260 + 540 * u * u;
    phase += (2 * Math.PI * freq) / sr;
    lp += (0.04 + 0.16 * u) * (rand() - lp);
    const env = Math.sin(Math.PI * u);
    out[i] = (Math.sin(phase) * 0.38 + lp * 0.62) * env * 0.74;
  }
  return out;
}

function resolveSfxFile(cueName, sfxDir = DEFAULT_SFX_DIR) {
  const key = String(cueName || '').trim().toLowerCase();
  const safe = SFX_CATALOG.includes(key) ? key : 'whoosh';
  return path.join(sfxDir, `${safe}.wav`);
}

function ensureSfxLibrary(sfxDir = DEFAULT_SFX_DIR) {
  fs.mkdirSync(sfxDir, { recursive: true });
  const files = {};
  for (const name of SFX_CATALOG) {
    const filePath = path.join(sfxDir, `${name}.wav`);
    if (!fs.existsSync(filePath) || fs.statSync(filePath).size < 100) {
      const samples = synthesizeSfxSamples(name);
      fs.writeFileSync(filePath, encodeMonoWav16(samples, SAMPLE_RATE));
    }
    files[name] = filePath;
  }
  return files;
}

function mixSfxTrackWithFfmpeg({
  ffmpegBin = 'ffmpeg',
  cues = [],
  totalDurationSec = 30,
  outWavPath,
  sfxDir = DEFAULT_SFX_DIR
}) {
  if (!outWavPath) throw new Error('outWavPath gerekli.');
  ensureSfxLibrary(sfxDir);
  const totalDur = Math.max(1, Number(totalDurationSec) || 30);
  const validCues = (Array.isArray(cues) ? cues : [])
    .map((c) => ({
      name: SFX_CATALOG.includes(String(c && c.name || '').trim().toLowerCase())
        ? String(c.name).trim().toLowerCase()
        : 'pop',
      atSec: Math.max(0, Math.min(totalDur - 0.15, Number(c && c.atSec) || 0)),
      volume: Math.max(0.08, Math.min(0.85, Number(c && c.volume) || 0.28))
    }))
    .sort((a, b) => a.atSec - b.atSec)
    .slice(0, 28);

  fs.mkdirSync(path.dirname(outWavPath), { recursive: true });

  if (!validCues.length) {
    const res = spawnSync(ffmpegBin, [
      '-y', '-f', 'lavfi', '-i', `anullsrc=r=44100:cl=stereo:d=${totalDur.toFixed(3)}`,
      '-c:a', 'pcm_s16le', outWavPath
    ], { encoding: 'utf8', windowsHide: true });
    if (res.status !== 0) throw new Error(`SFX silence generation failed: ${res.stderr || res.stdout}`);
    return { outWavPath, count: 0 };
  }

  const args = ['-y', '-f', 'lavfi', '-i', `anullsrc=r=44100:cl=stereo:d=${totalDur.toFixed(3)}`];
  const filterParts = [];
  const mixInputs = ['[base]'];
  filterParts.push(`[0:a]atrim=0:${totalDur.toFixed(3)}[base]`);

  validCues.forEach((cue, idx) => {
    const inputIdx = idx + 1;
    args.push('-i', resolveSfxFile(cue.name, sfxDir));
    const delayMs = Math.max(0, Math.round(cue.atSec * 1000));
    const tag = `[s${idx}]`;
    filterParts.push(
      `[${inputIdx}:a]aformat=sample_rates=44100:channel_layouts=stereo,volume=${cue.volume.toFixed(3)},adelay=${delayMs}|${delayMs}${tag}`
    );
    mixInputs.push(tag);
  });

  filterParts.push(
    `${mixInputs.join('')}amix=inputs=${mixInputs.length}:duration=first:dropout_transition=0:normalize=0,atrim=0:${totalDur.toFixed(3)}[outa]`
  );

  args.push('-filter_complex', filterParts.join(';'), '-map', '[outa]', '-c:a', 'pcm_s16le', outWavPath);

  const res = spawnSync(ffmpegBin, args, { encoding: 'utf8', windowsHide: true });
  if (res.status !== 0) {
    throw new Error(`FFmpeg SFX miksajı başarısız: ${String(res.stderr || res.stdout || '').slice(0, 400)}`);
  }
  return { outWavPath, count: validCues.length };
}

module.exports = {
  SAMPLE_RATE,
  DEFAULT_SFX_DIR,
  SFX_CATALOG,
  synthesizeSfxSamples,
  encodeMonoWav16,
  resolveSfxFile,
  ensureSfxLibrary,
  mixSfxTrackWithFfmpeg
};
