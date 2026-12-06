/**
 * Bir mp4 için çözünürlük, fps, süre, LUFS ve siyah/donuk kare ölçümü.
 * Kullanım: node documentary-measure.js <video.mp4> [cikti.json]
 */
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

function run(bin, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(bin, args, { windowsHide: true });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk) => { stdout += chunk.toString(); });
    child.stderr.on('data', (chunk) => { stderr += chunk.toString(); });
    child.on('error', reject);
    child.on('close', (code) => resolve({ code, stdout, stderr }));
  });
}

function parseProbe(stdout) {
  const data = JSON.parse(stdout || '{}');
  const video = (data.streams || []).find((stream) => stream.codec_type === 'video') || {};
  const audio = (data.streams || []).find((stream) => stream.codec_type === 'audio') || null;
  const rate = String(video.avg_frame_rate || video.r_frame_rate || '0/1');
  const parts = rate.split('/');
  const fps = Number(parts[1]) ? Number(parts[0]) / Number(parts[1]) : Number(parts[0]) || 0;
  return {
    width: Number(video.width) || 0,
    height: Number(video.height) || 0,
    fps: Math.round(fps * 1000) / 1000,
    duration_sec: Number(data.format && data.format.duration) || 0,
    has_audio: Boolean(audio)
  };
}

function parseEbur128(stderr) {
  const text = String(stderr || '');
  const summaryAt = text.lastIndexOf('Summary:');
  const body = summaryAt >= 0 ? text.slice(summaryAt) : text;
  const integrated = body.match(/I:\s*(-?\d+(?:\.\d+)?)\s*LUFS/);
  const lra = body.match(/LRA:\s*(-?\d+(?:\.\d+)?)\s*LU/);
  const peak = body.match(/Peak:\s*(-?\d+(?:\.\d+)?)\s*dBFS/);
  return {
    lufs: integrated ? Number(integrated[1]) : null,
    lra: lra ? Number(lra[1]) : null,
    true_peak_db: peak ? Number(peak[1]) : null
  };
}

function countEvents(stderr, marker) {
  return (String(stderr || '').match(new RegExp(marker, 'g')) || []).length;
}

function countFreezes(stderr, duration) {
  const starts = [];
  const pattern = /freeze_start:\s*(-?\d+(?:\.\d+)?)/g;
  const text = String(stderr || '');
  let match = pattern.exec(text);
  while (match) {
    starts.push(Number(match[1]));
    match = pattern.exec(text);
  }
  const limit = Number(duration) || 0;
  if (!limit) return starts.length;
  return starts.filter((start) => start < limit - 1.2).length;
}

function runRaw(bin, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(bin, args, { windowsHide: true });
    const chunks = [];
    let stderr = '';
    child.stdout.on('data', (chunk) => chunks.push(chunk));
    child.stderr.on('data', (chunk) => { stderr += chunk.toString(); });
    child.on('error', reject);
    child.on('close', (code) => resolve({ code, stdout: Buffer.concat(chunks), stderr }));
  });
}

/**
 * 1/4 ölçekli (270x330) gri kare dizisinde 8x8 bloklarla (= 1080x1320 y:100..1420 tuvalinde 32x32 blok)
 * arka plandan ayırt edilemeyen boş blok oranını ve ardışık statik kare süresini (static_interval_max) hesaplar.
 */
function computeVisualStatsFromGrayBuffer(buf, width = 270, height = 330, sampleFps = 1) {
  const frameSize = width * height;
  if (!buf || buf.length < frameSize) {
    return { empty_block_ratio: null, static_interval_max: 0, sampled_frames: 0 };
  }
  const nFrames = Math.floor(buf.length / frameSize);
  const cols = Math.floor(width / 8);
  const rows = Math.floor(height / 8);
  let emptySum = 0;
  let maxStaticFrames = 0;
  let curStaticFrames = 0;
  let prevCoarse = null;

  for (let f = 0; f < nFrames; f++) {
    const off = f * frameSize;
    const means = [];
    const stds = [];
    for (let by = 0; by < rows; by++) {
      for (let bx = 0; bx < cols; bx++) {
        let sum = 0;
        let sum2 = 0;
        for (let y = 0; y < 8; y++) {
          const ro = off + (by * 8 + y) * width + bx * 8;
          for (let x = 0; x < 8; x++) {
            const v = buf[ro + x];
            sum += v;
            sum2 += v * v;
          }
        }
        const mean = sum / 64;
        const std = Math.sqrt(Math.max(0, sum2 / 64 - mean * mean));
        means.push(mean);
        stds.push(std);
      }
    }
    const sorted = [...means].sort((a, b) => a - b);
    const bgMed = sorted[Math.floor(sorted.length * 0.5)] || 0;
    let empty = 0;
    for (let i = 0; i < means.length; i++) {
      if (stds[i] < 4.5 && Math.abs(means[i] - bgMed) < 12) empty++;
    }
    emptySum += empty / Math.max(1, means.length);

    // Kaba blok ortalamaları (film greni ve ince arka plan kaymalarını süzerek gerçek ön plan statikliğini ölçer)
    if (prevCoarse) {
      let diff = 0;
      for (let i = 0; i < means.length; i++) diff += Math.abs(means[i] - prevCoarse[i]);
      const mad = diff / Math.max(1, means.length);
      if (mad < 1.2) {
        curStaticFrames++;
        if (curStaticFrames > maxStaticFrames) maxStaticFrames = curStaticFrames;
      } else {
        curStaticFrames = 0;
      }
    }
    prevCoarse = means;
  }

  return {
    empty_block_ratio: Math.round((emptySum / Math.max(1, nFrames)) * 10000) / 10000,
    static_interval_max: Math.round((maxStaticFrames / Math.max(0.5, sampleFps)) * 100) / 100,
    sampled_frames: nFrames
  };
}

/**
 * Ses akışında (16kHz f32le mono) boşluklardaki müzik yatağı seviyesini (p15 dB)
 * ve son 100 ms RMS seviyesini (dBFS) ölçer.
 */
function computeAudioBedAndTailFromPcm(abuf, sampleRate = 16000) {
  const nSamp = abuf ? Math.floor(abuf.length / 4) : 0;
  if (nSamp < sampleRate * 0.2) {
    return { bed_rms_db: null, tail_last_100ms_rms_db: null, bed_present: false };
  }
  const win = Math.round(sampleRate * 0.2); // 200ms
  const winDb = [];
  for (let i = 0; i + win <= nSamp; i += win) {
    let s2 = 0;
    for (let j = 0; j < win; j++) {
      const v = abuf.readFloatLE((i + j) * 4);
      s2 += v * v;
    }
    const rms = Math.sqrt(s2 / win);
    winDb.push(rms > 1e-7 ? 20 * Math.log10(rms) : -100);
  }
  const sorted = [...winDb].sort((a, b) => a - b);
  const p15 = sorted[Math.floor(sorted.length * 0.15)];
  const bedDb = Number.isFinite(p15) ? Math.round(p15 * 10) / 10 : -100;

  const last100 = Math.min(Math.round(sampleRate * 0.1), nSamp);
  let ls2 = 0;
  for (let j = nSamp - last100; j < nSamp; j++) {
    const v = abuf.readFloatLE(j * 4);
    ls2 += v * v;
  }
  const tailRms = Math.sqrt(ls2 / Math.max(1, last100));
  const tailDb = tailRms > 1e-7 ? Math.round(20 * Math.log10(tailRms) * 10) / 10 : -100;
  return {
    bed_rms_db: bedDb,
    tail_last_100ms_rms_db: tailDb,
    bed_present: bedDb > -48
  };
}

async function measureVisualMetrics(filePath, bins) {
  const ffmpeg = (bins && bins.ffmpeg) || 'ffmpeg';
  const file = path.resolve(filePath);
  const vid = await runRaw(ffmpeg, [
    '-v', 'error', '-i', file,
    '-vf', 'fps=1,crop=1080:1320:0:100,scale=270:330',
    '-f', 'rawvideo', '-pix_fmt', 'gray', '-'
  ]);
  const vis = vid.code === 0
    ? computeVisualStatsFromGrayBuffer(vid.stdout, 270, 330, 1)
    : { empty_block_ratio: null, static_interval_max: null, sampled_frames: 0 };

  const aud = await runRaw(ffmpeg, [
    '-v', 'error', '-i', file,
    '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'
  ]);
  const audioStats = aud.code === 0
    ? computeAudioBedAndTailFromPcm(aud.stdout, 16000)
    : { bed_rms_db: null, tail_last_100ms_rms_db: null, bed_present: false };

  return { ...vis, ...audioStats };
}

async function measureFile(filePath, bins) {
  const ffmpeg = (bins && bins.ffmpeg) || 'ffmpeg';
  const ffprobe = (bins && bins.ffprobe) || 'ffprobe';
  const file = path.resolve(filePath);
  const probe = await run(ffprobe, [
    '-v', 'error', '-show_entries', 'format=duration:stream=codec_type,width,height,avg_frame_rate,r_frame_rate',
    '-of', 'json', file
  ]);
  if (probe.code !== 0) throw new Error(probe.stderr.trim() || 'ffprobe başarısız');
  const loud = await run(ffmpeg, ['-hide_banner', '-i', file, '-af', 'ebur128=peak=true', '-f', 'null', '-']);
  const black = await run(ffmpeg, ['-hide_banner', '-i', file, '-vf', 'blackdetect=d=0.1:pix_th=0.10', '-an', '-f', 'null', '-']);
  const freeze = await run(ffmpeg, ['-hide_banner', '-i', file, '-vf', 'freezedetect=n=-60dB:d=0.5', '-an', '-f', 'null', '-']);
  const probed = parseProbe(probe.stdout);
  let visualStats = {};
  if (bins && bins.includeVisual !== false && probed.width === 1080 && probed.height === 1920) {
    try {
      visualStats = await measureVisualMetrics(file, bins);
    } catch {}
  }
  return {
    file,
    ...probed,
    ...parseEbur128(loud.stderr),
    black_events: countEvents(black.stderr, 'black_start'),
    freeze_events: countFreezes(freeze.stderr, probed.duration_sec),
    ...visualStats
  };
}

async function main() {
  const file = process.argv[2];
  const out = process.argv[3];
  if (!file) {
    console.error('Kullanım: node documentary-measure.js <video.mp4> [cikti.json]');
    process.exit(1);
  }
  const report = await measureFile(file);
  const body = JSON.stringify(report, null, 2);
  if (out) fs.writeFileSync(out, body);
  console.log(body);
}

if (require.main === module) {
  main().catch((err) => {
    console.error(err && err.message ? err.message : err);
    process.exit(1);
  });
}

module.exports = {
  measureFile,
  measureVisualMetrics,
  computeVisualStatsFromGrayBuffer,
  computeAudioBedAndTailFromPcm,
  parseProbe,
  parseEbur128,
  countEvents,
  countFreezes
};
