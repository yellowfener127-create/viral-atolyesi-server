'use strict';

/**
 * Evrensel Prosedürel Stereo Sinema Müziği + Sidechain Ducking + SFX Motoru
 * - $0 API maliyeti, %0 telif riski, sıfır harici bağımlılık.
 * - Her video için konu/niş ruh haline göre (cosmic_wonder, mystery_history,
 *   tension_psychology, warm_therapy, epic_reveal) stereo pad + arpej + final climax swell üretir.
 * - Kelime zaman damgalarına (timedScenes[].words) göre konuşma anlarında müziği yumuşakça
 *   kısar (-7.5 dB sidechain ducking) ve doğal duraksamalarda yükselterek sinema hissi verir.
 */

const fs = require('fs');
const path = require('path');

const SAMPLE_RATE = 44100;

const MUSIC_MOODS = Object.freeze({
  cosmic_wonder: {
    id: 'cosmic_wonder',
    label: 'Cosmic Wonder',
    chords: [
      [73.42, 146.83, 220.0, 261.63, 329.63],   // Dm9
      [58.27, 116.54, 174.61, 220.0, 293.66],  // Bbmaj7
      [87.31, 174.61, 220.0, 261.63, 329.63],  // Fmaj7
      [65.41, 130.81, 196.0, 246.94, 293.66]   // Cadd9
    ],
    arpFreqs: [587.33, 659.25, 880.0, 698.46, 523.25, 783.99],
    arpStepSec: 1.15,
    baseLp: 0.046,
    climaxLp: 0.095,
    pulseHz: 0,
    padGain: 0.72,
    arpAmp: 0.055
  },
  mystery_history: {
    id: 'mystery_history',
    label: 'Mystery History',
    chords: [
      [65.41, 130.81, 196.0, 311.13],   // Cm
      [51.91, 103.83, 155.56, 261.63],  // Abmaj
      [58.27, 116.54, 174.61, 293.66],  // Bbmaj
      [49.00, 98.00, 146.83, 246.94]    // Gmaj
    ],
    arpFreqs: [392.0, 466.16, 523.25, 311.13, 349.23],
    arpStepSec: 1.45,
    baseLp: 0.036,
    climaxLp: 0.072,
    pulseHz: 0.9,
    padGain: 0.78,
    arpAmp: 0.048
  },
  tension_psychology: {
    id: 'tension_psychology',
    label: 'Tension Psychology',
    chords: [
      [82.41, 164.81, 246.94, 369.99],  // Em9
      [65.41, 130.81, 196.0, 293.66],   // Cadd9
      [55.00, 110.00, 164.81, 246.94],  // Am9
      [61.74, 123.47, 185.00, 311.13]   // B
    ],
    arpFreqs: [493.88, 523.25, 329.63, 392.0, 440.0],
    arpStepSec: 0.92,
    baseLp: 0.042,
    climaxLp: 0.085,
    pulseHz: 1.65,
    padGain: 0.66,
    arpAmp: 0.045
  },
  warm_therapy: {
    id: 'warm_therapy',
    label: 'Warm Therapy',
    chords: [
      [87.31, 174.61, 220.0, 261.63, 329.63],  // Fmaj7
      [65.41, 130.81, 164.81, 196.0, 246.94],  // Cmaj7
      [73.42, 146.83, 174.61, 220.0, 261.63],  // Dm7
      [58.27, 116.54, 146.83, 174.61, 220.0]   // Bbmaj7
    ],
    arpFreqs: [523.25, 659.25, 587.33, 440.0, 392.0],
    arpStepSec: 1.55,
    baseLp: 0.032,
    climaxLp: 0.058,
    pulseHz: 0,
    padGain: 0.74,
    arpAmp: 0.042
  },
  epic_reveal: {
    id: 'epic_reveal',
    label: 'Epic Reveal',
    chords: [
      [73.42, 146.83, 220.0, 293.66, 369.99],  // D
      [49.00, 98.00, 146.83, 196.0, 246.94],   // G
      [55.00, 110.00, 164.81, 220.0, 277.18],  // A
      [61.74, 123.47, 185.00, 246.94, 293.66]  // Bm
    ],
    arpFreqs: [587.33, 739.99, 880.0, 1174.66, 659.25],
    arpStepSec: 1.0,
    baseLp: 0.052,
    climaxLp: 0.11,
    pulseHz: 1.25,
    padGain: 0.8,
    arpAmp: 0.06
  },
  comedy_playful: {
    id: 'comedy_playful',
    label: 'Comedy Playful',
    chords: [
      [130.81, 196.0, 261.63, 329.63],   // C
      [98.00, 146.83, 196.0, 246.94],    // G
      [110.00, 164.81, 220.0, 261.63],   // Am
      [87.31, 130.81, 174.61, 220.0]     // F
    ],
    arpFreqs: [523.25, 659.25, 783.99, 659.25, 880.0, 783.99],
    arpStepSec: 0.48,
    baseLp: 0.072,
    climaxLp: 0.13,
    pulseHz: 2.1,
    padGain: 0.64,
    arpAmp: 0.072
  }
});

const CINEMA_SFX_EVENTS = Object.freeze([
  'crystal_chime',
  'hologram_bloom',
  'warp_dive',
  'radio_ping',
  'sub_drop',
  'low_grav_whoosh',
  'warm_swell',
  'whoosh',
  'swish_up',
  'boom',
  'thunder',
  'ding',
  'sparkle',
  'alarm_beep',
  'comedy_pop',
  'turbulence_rumble'
]);

function pickMusicMoodForNicheAndTopic(nicheId = 'chaos', topic = '') {
  const s = String(topic || '').toLowerCase();
  if (/alien|space|planet|cosmos|galaxy|signal|ufo|star|uzay|gezegen|yıldız|sinyal/.test(s)) return 'cosmic_wonder';
  if (/viking|roman|ancient|myth|great wall|history|origin|medieval|piramit|antik|efsane|tarih|köken/.test(s)) return 'mystery_history';
  if (/sleep|calm|heal|burnout|rest|therapy|peace|meditat|uyku|dinlen|stres|terapi|huzur/.test(s)) return 'warm_therapy';
  if (/billionaire|secret|million|hero|champion|reveal|truth|empire|milyarder|milyon|sır|şampiyon|gerçek/.test(s)) return 'epic_reveal';
  if (/psych|brain|mind|habit|argue|boss|conversation|defensive|trap|psikoloji|beyin|tartışma|iletişim/.test(s)) return 'tension_psychology';

  const n = String(nicheId || '').toLowerCase();
  if (n === 'jokes' || n === 'fikra' || n === 'comedy') return 'comedy_playful';
  if (n === 'myths' || n === 'origins' || n === 'epoch' || n === 'logic' || n === 'origin' || n === 'chrono') return 'mystery_history';
  if (n === 'therapy' || n === 'neuro') return 'warm_therapy';
  if (n === 'whatif' || n === 'cosmos' || n === 'bio') return 'cosmic_wonder';
  return 'tension_psychology';
}

function writeWavStereo(filePath, left, right) {
  const numSamples = Math.min(left.length, right.length);
  const dataBytes = numSamples * 4;
  const buf = Buffer.alloc(44 + dataBytes);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + dataBytes, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(SAMPLE_RATE, 24);
  buf.writeUInt32LE(SAMPLE_RATE * 4, 28);
  buf.writeUInt16LE(4, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(dataBytes, 40);

  let off = 44;
  for (let i = 0; i < numSamples; i++) {
    const l = Math.tanh(left[i] * 1.05);
    const r = Math.tanh(right[i] * 1.05);
    buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, l)) * 32767), off);
    buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, r)) * 32767), off + 2);
    off += 4;
  }
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, buf);
}

function panGains(pan = 0) {
  const p = Math.max(-1, Math.min(1, Number(pan) || 0));
  return [Math.cos(((p + 1) * Math.PI) / 4), Math.sin(((p + 1) * Math.PI) / 4)];
}

function addBell(L, R, startSec, freq, durSec, amp, pan = 0) {
  const s0 = Math.max(0, Math.floor(startSec * SAMPLE_RATE));
  const n = Math.floor(durSec * SAMPLE_RATE);
  const [gL, gR] = panGains(pan);
  for (let i = 0; i < n && s0 + i < L.length; i++) {
    const t = i / SAMPLE_RATE;
    const env = Math.min(1, t / 0.015) * Math.exp(-t * (2.6 / Math.max(0.2, durSec)));
    const sig = (
      Math.sin(2 * Math.PI * freq * t) * 0.72 +
      Math.sin(2 * Math.PI * freq * 2.002 * t) * 0.22 +
      Math.sin(2 * Math.PI * freq * 3.01 * t) * 0.06
    ) * env * amp;
    L[s0 + i] += sig * gL;
    R[s0 + i] += sig * gR;
  }
}

function addNoiseWhoosh(L, R, startSec, durSec, fLow, fHigh, amp, panStart = -0.5, panEnd = 0.5) {
  const s0 = Math.max(0, Math.floor(startSec * SAMPLE_RATE));
  const n = Math.floor(durSec * SAMPLE_RATE);
  let phase = 0;
  let lp = 0;
  for (let i = 0; i < n && s0 + i < L.length; i++) {
    const u = i / Math.max(1, n);
    const freq = fLow + (fHigh - fLow) * Math.pow(u, 1.35);
    phase += (2 * Math.PI * freq) / SAMPLE_RATE;
    const env = Math.sin(Math.PI * u) * Math.sin(Math.PI * u);
    const noise = ((Math.sin(i * 12.9898 + startSec * 78.233) * 43758.5453) % 1);
    lp += (noise - lp) * Math.min(0.45, Math.max(0.015, freq / 6000));
    const sig = (Math.sin(phase) * 0.35 + lp * 0.65) * env * amp;
    const [gL, gR] = panGains(panStart + (panEnd - panStart) * u);
    L[s0 + i] += sig * gL;
    R[s0 + i] += sig * gR;
  }
}

function addSubSweep(L, R, startSec, durSec, f0, f1, amp) {
  const s0 = Math.max(0, Math.floor(startSec * SAMPLE_RATE));
  const n = Math.floor(durSec * SAMPLE_RATE);
  let ph = 0;
  for (let i = 0; i < n && s0 + i < L.length; i++) {
    const u = i / Math.max(1, n);
    const freq = f0 * Math.pow(Math.max(18, f1) / Math.max(18, f0), u);
    ph += (2 * Math.PI * freq) / SAMPLE_RATE;
    const env = Math.sin(Math.PI * Math.min(1, u * 1.15)) * Math.exp(-u * 1.4);
    const sig = Math.tanh(Math.sin(ph) * 1.35) * env * amp;
    L[s0 + i] += sig * 0.85;
    R[s0 + i] += sig * 0.85;
  }
}

function addThunder(L, R, startSec, amp = 0.28) {
  const s0 = Math.max(0, Math.floor(startSec * SAMPLE_RATE));
  const n = Math.floor(1.9 * SAMPLE_RATE);
  let lpL = 0;
  let lpR = 0;
  for (let i = 0; i < n && s0 + i < L.length; i++) {
    const u = i / Math.max(1, n);
    const env = Math.min(1, u / 0.04) * Math.exp(-u * 3.1);
    const n1 = ((Math.sin(i * 19.13 + startSec * 11.7) * 43758.5453) % 1);
    const n2 = ((Math.sin(i * 27.31 + startSec * 5.3) * 29483.172) % 1);
    lpL += (n1 - lpL) * 0.045;
    lpR += (n2 - lpR) * 0.042;
    L[s0 + i] += (lpL * 0.85 + Math.sin(2 * Math.PI * 46 * (i / SAMPLE_RATE)) * 0.25) * env * amp;
    R[s0 + i] += (lpR * 0.85 + Math.sin(2 * Math.PI * 44 * (i / SAMPLE_RATE)) * 0.25) * env * amp;
  }
}

function renderSfxEvent(L, R, ev) {
  const name = String(ev && (ev.name || ev.sfx || ev.type) || '').trim().toLowerCase();
  const atSec = Math.max(0, Number(ev && ev.atSec) || 0);
  const vol = Math.max(0.02, Math.min(0.9, Number(ev && ev.volume) || 0.26));
  const pan = Number(ev && ev.pan) || 0;

  switch (name) {
    case 'crystal_chime':
      addBell(L, R, atSec, 1046.5, 1.35, vol * 0.55, pan - 0.18);
      addBell(L, R, atSec + 0.09, 1318.5, 1.25, vol * 0.42, pan + 0.22);
      addBell(L, R, atSec + 0.22, 1567.98, 1.1, vol * 0.32, pan);
      break;
    case 'hologram_bloom':
      addNoiseWhoosh(L, R, atSec, 0.72, 240, 1180, vol * 0.48, -0.3, 0.3);
      addBell(L, R, atSec + 0.12, 659.25, 1.4, vol * 0.4, 0.1);
      addBell(L, R, atSec + 0.18, 987.77, 1.2, vol * 0.28, -0.15);
      break;
    case 'warp_dive':
      addNoiseWhoosh(L, R, atSec, 0.85, 180, 1650, vol * 0.62, -0.5, 0.5);
      addSubSweep(L, R, atSec, 0.9, 140, 42, vol * 0.65);
      break;
    case 'radio_ping':
      addBell(L, R, atSec, 880, 1.45, vol * 0.52, -0.18);
      addBell(L, R, atSec + 0.015, 1318.5, 1.15, vol * 0.32, 0.22);
      addBell(L, R, atSec + 0.38, 880, 1.05, vol * 0.26, 0.3);
      addBell(L, R, atSec + 0.74, 1318.5, 0.85, vol * 0.16, -0.25);
      break;
    case 'sub_drop':
      addSubSweep(L, R, atSec, 0.95, 132, 34, vol * 0.9);
      break;
    case 'low_grav_whoosh':
      addNoiseWhoosh(L, R, atSec, 0.95, 110, 420, vol * 0.48, -0.35, 0.35);
      break;
    case 'warm_swell':
      addBell(L, R, atSec, 261.63, 1.9, vol * 0.34, -0.22);
      addBell(L, R, atSec + 0.04, 329.63, 1.85, vol * 0.3, 0.22);
      addBell(L, R, atSec + 0.08, 392.0, 1.75, vol * 0.24, 0);
      break;
    case 'swish_up':
      addNoiseWhoosh(L, R, atSec, 0.48, 220, 1400, vol * 0.5, -0.4, 0.4);
      break;
    case 'boom':
      addSubSweep(L, R, atSec, 0.65, 115, 36, vol * 0.92);
      break;
    case 'thunder':
      addThunder(L, R, atSec, vol * 0.88);
      break;
    case 'ding':
      addBell(L, R, atSec, 1174.66, 0.95, vol * 0.52, pan);
      break;
    case 'sparkle':
      [1318.5, 1567.98, 2093.0].forEach((f, idx) => {
        addBell(L, R, atSec + idx * 0.06, f, 0.72, vol * 0.3, -0.3 + idx * 0.3);
      });
      break;
    case 'alarm_beep':
      addBell(L, R, atSec, 880, 0.22, vol * 0.52, -0.1);
      addBell(L, R, atSec + 0.20, 660, 0.22, vol * 0.48, 0.1);
      addBell(L, R, atSec + 0.44, 880, 0.26, vol * 0.52, -0.1);
      break;
    case 'comedy_pop':
      addSubSweep(L, R, atSec, 0.16, 320, 780, vol * 0.52);
      addBell(L, R, atSec + 0.10, 1046.5, 0.35, vol * 0.26, 0.12);
      break;
    case 'turbulence_rumble':
      addThunder(L, R, atSec, vol * 0.58);
      addNoiseWhoosh(L, R, atSec + 0.15, 0.95, 90, 260, vol * 0.45, -0.25, 0.25);
      break;
    case 'whoosh':
    default:
      addNoiseWhoosh(L, R, atSec, 0.44, 190, 960, vol * 0.44, -0.45, 0.45);
      break;
  }
}

function renderCinemaScoreWav({
  timedScenes = [],
  totalDurationSec = 30,
  musicMood = 'cosmic_wonder',
  sfxEvents = [],
  outWavPath,
  hasVoice = true
}) {
  const mood = MUSIC_MOODS[String(musicMood || '').trim()] || MUSIC_MOODS.cosmic_wonder;
  const totalSec = Math.max(2, Number(totalDurationSec) || 30);
  const totalSamples = Math.ceil(totalSec * SAMPLE_RATE);
  const L = new Float32Array(totalSamples);
  const R = new Float32Array(totalSamples);

  // Build active speech envelope mask for smooth sidechain ducking
  const speechMask = new Float32Array(totalSamples);
  if (hasVoice && Array.isArray(timedScenes)) {
    for (const sc of timedScenes) {
      const baseSec = (Number(sc && sc.startSec) != null && Number.isFinite(Number(sc.startSec)))
        ? Number(sc.startSec)
        : ((Number(sc && sc.startFrame) || 0) / 30);
      const words = Array.isArray(sc && sc.words) ? sc.words : [];
      for (const w of words) {
        const wStart = Number(w && w.start) || 0;
        const wEnd = Number(w && w.end) || (wStart + 0.25);
        const a = Math.max(0, Math.floor((baseSec + wStart - 0.08) * SAMPLE_RATE));
        const b = Math.min(totalSamples - 1, Math.floor((baseSec + wEnd + 0.14) * SAMPLE_RATE));
        for (let i = a; i <= b; i++) speechMask[i] = 1;
      }
    }
  }

  const chords = mood.chords;
  const chordLenSec = Math.max(4.5, totalSec / Math.max(4, Math.min(8, Math.ceil(totalSec / 6.2))));
  const climaxStart = totalSec * 0.72;
  const attackCoeff = 1 / (SAMPLE_RATE * 0.16);
  const releaseCoeff = 1 / (SAMPLE_RATE * 0.34);

  let duck = 1.0;
  let lpL = 0;
  let lpR = 0;

  for (let i = 0; i < totalSamples; i++) {
    const t = i / SAMPLE_RATE;
    const cPos = t / chordLenSec;
    const cIdx = Math.floor(cPos) % chords.length;
    const cFrac = cPos - Math.floor(cPos);
    const nextIdx = (cIdx + 1) % chords.length;
    const fadeW = cFrac > 0.72 ? (cFrac - 0.72) / 0.28 : 0;

    let padL = 0;
    let padR = 0;
    const curChord = chords[cIdx];
    const nxtChord = chords[nextIdx];
    const maxVoices = Math.min(curChord.length, nxtChord.length);
    for (let k = 0; k < maxVoices; k++) {
      const fA = curChord[k];
      const fB = nxtChord[k];
      const detune = (k % 2 === 0 ? 1.0028 : 0.9972);
      const gain = (k === 0 ? 0.22 : (0.11 / (1 + k * 0.22))) * mood.padGain;
      const waveA = Math.sin(2 * Math.PI * fA * t) * 0.56 + Math.sin(2 * Math.PI * fA * detune * t + k * 0.9) * 0.44;
      const waveB = Math.sin(2 * Math.PI * fB * t) * 0.56 + Math.sin(2 * Math.PI * fB * detune * t + k * 0.9) * 0.44;
      const mixed = waveA * (1 - fadeW) + waveB * fadeW;
      const panL = k % 2 === 0 ? 0.78 : 0.42;
      const panR = k % 2 === 0 ? 0.42 : 0.78;
      padL += mixed * gain * panL;
      padR += mixed * gain * panR;
    }

    if (mood.pulseHz > 0) {
      const pMod = 0.84 + 0.16 * Math.sin(2 * Math.PI * mood.pulseHz * t);
      padL *= pMod;
      padR *= pMod;
    }

    const climaxFactor = t >= climaxStart ? Math.min(1, (t - climaxStart) / Math.max(2, totalSec - climaxStart)) : 0;
    const lpAlpha = mood.baseLp + (mood.climaxLp - mood.baseLp) * climaxFactor;
    lpL += (padL - lpL) * lpAlpha;
    lpR += (padR - lpR) * lpAlpha;

    const fadeIn = Math.min(1, t / 0.35);
    const fadeOut = Math.min(1, Math.max(0, (totalSec - t) / 0.9));
    const swellGain = 1.0 + climaxFactor * 0.28;

    const targetDuck = speechMask[i] > 0.5 ? 0.42 : 1.0;
    const coeff = targetDuck < duck ? attackCoeff : releaseCoeff;
    duck += (targetDuck - duck) * coeff;

    const env = fadeIn * fadeOut * swellGain * duck;
    L[i] = lpL * env;
    R[i] = lpR * env;
  }

  // Gentle crystalline stereo arpeggios across the score
  const arpStep = mood.arpStepSec || 1.2;
  for (let s = 0.65, idx = 0; s < totalSec - 0.8; s += arpStep, idx++) {
    const freq = mood.arpFreqs[idx % mood.arpFreqs.length];
    const pan = (idx % 2 === 0 ? -0.32 : 0.32);
    const climaxBoost = s >= climaxStart ? 1.32 : 1.0;
    addBell(L, R, s, freq, 1.3, mood.arpAmp * climaxBoost, pan);
  }

  // Shot-synced stereo SFX events
  const events = Array.isArray(sfxEvents) ? sfxEvents : [];
  for (const ev of events) {
    if (!ev || typeof ev !== 'object') continue;
    renderSfxEvent(L, R, ev);
  }

  writeWavStereo(outWavPath, L, R);
  return {
    ok: true,
    outWavPath,
    durationSec: Number(totalSec.toFixed(2)),
    musicMood: mood.id,
    sfxCount: events.length
  };
}

module.exports = {
  SAMPLE_RATE,
  MUSIC_MOODS,
  CINEMA_SFX_EVENTS,
  pickMusicMoodForNicheAndTopic,
  renderCinemaScoreWav
};
