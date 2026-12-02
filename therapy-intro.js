const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const INTRO_DIR = path.join(__dirname, 'therapy-intro');
const FADE_SEC = 0.8;
const WIDTH = 1080;
const HEIGHT = 1920;
const IMAGE_MODELS = ['gemini-3.1-flash-image', 'gemini-2.5-flash-image'];

function usesChannel(channel) {
  return channel === 'therapy' || channel === 'chaos';
}

function findVideo() {
  if (!fs.existsSync(INTRO_DIR)) return '';
  const names = fs.readdirSync(INTRO_DIR);
  const preferred = names.find((name) => /^intro\.(mp4|mov|webm)$/i.test(name));
  const any = names.find((name) => /\.(mp4|mov|webm)$/i.test(name));
  const picked = preferred || any;
  return picked ? path.join(INTRO_DIR, picked) : '';
}

function isGreen(r, g, b) {
  return g > 70 && r < 160 && b < 160 && g > r + 40 && g > b + 40;
}

function greenBox(frame, width, height) {
  const rows = new Uint32Array(height);
  for (let y = 0; y < height; y++) {
    let count = 0;
    const row = y * width * 3;
    for (let x = 0; x < width; x += 2) {
      const i = row + x * 3;
      if (isGreen(frame[i], frame[i + 1], frame[i + 2])) count++;
    }
    rows[y] = count;
  }
  let max = 0;
  for (let y = 0; y < height; y++) if (rows[y] > max) max = rows[y];
  if (max < 6) return null;
  const gate = max * 0.35;
  let y0 = 0;
  let y1 = height - 1;
  while (y0 < height && rows[y0] < gate) y0++;
  while (y1 > y0 && rows[y1] < gate) y1--;
  if (y1 - y0 < 6) return null;
  let x0 = width;
  let x1 = 0;
  for (let y = y0; y <= y1; y += 2) {
    const row = y * width * 3;
    for (let x = 0; x < width; x += 2) {
      const i = row + x * 3;
      if (!isGreen(frame[i], frame[i + 1], frame[i + 2])) continue;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
    }
  }
  if (x1 - x0 < 6) return null;
  return { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

function paintFrame(frame, cover, width, height, coverW, coverH) {
  const box = greenBox(frame, width, height);
  if (!box) return false;
  for (let y = box.y; y < box.y + box.h && y < height; y++) {
    for (let x = box.x; x < box.x + box.w && x < width; x++) {
      const i = (y * width + x) * 3;
      if (!isGreen(frame[i], frame[i + 1], frame[i + 2])) continue;
      const sx = Math.min(coverW - 1, Math.max(0, Math.floor(((x - box.x) / box.w) * coverW)));
      const sy = Math.min(coverH - 1, Math.max(0, Math.floor(((y - box.y) / box.h) * coverH)));
      const j = (sy * coverW + sx) * 3;
      frame[i] = cover[j];
      frame[i + 1] = cover[j + 1];
      frame[i + 2] = cover[j + 2];
    }
  }
  return true;
}

function coverPrompt(story) {
  const subject = String(story || '').replace(/\s+/g, ' ').trim().slice(0, 500);
  return [
    'Design one clean, bright, balanced horizontal editorial photograph directly illustrating this informative topic.',
    `Subject: ${subject}`,
    'Crisp modern studio or natural daylight, clear concrete visual focus, realistic colors. No dark horror mood. No text, no letters, no logo, no watermark, no collage.',
    'No blood, no corpse, no wound, no injury.'
  ].join(' ');
}

function imageBytes(data) {
  const candidates = data && data.candidates;
  const parts = candidates && candidates[0] && candidates[0].content && candidates[0].content.parts;
  if (!Array.isArray(parts)) return null;
  for (const part of parts) {
    if (part && part.thought) continue;
    const inline = part && (part.inlineData || part.inline_data);
    if (inline && inline.data) return Buffer.from(inline.data, 'base64');
  }
  return null;
}

async function makeCover(opts) {
  const key = String(opts.apiKey || '').trim();
  if (!key) throw new Error('Gemini API anahtarı yok.');
  const fetchImpl = opts.fetchImpl || fetch;
  const prompt = coverPrompt(opts.story);
  let last = 'Gemini kapak yazmadı.';
  for (const model of IMAGE_MODELS) {
    const res = await fetchImpl(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: { responseModalities: ['IMAGE'], imageConfig: { aspectRatio: '4:3' } }
        }),
        signal: AbortSignal.timeout(opts.timeoutMs || 90000)
      }
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      last = `Gemini kapak vermedi (${res.status}).`;
      continue;
    }
    const bytes = imageBytes(data);
    if (!bytes || bytes.length < 2048) {
      last = 'Gemini kapak görseli boş.';
      continue;
    }
    fs.mkdirSync(path.dirname(opts.dest), { recursive: true });
    fs.writeFileSync(opts.dest, bytes);
    return opts.dest;
  }
  throw new Error(last);
}

function frameReader(stream, size) {
  let buf = Buffer.alloc(0);
  const waiting = [];
  let ended = false;
  let failed = null;
  const pump = () => {
    while (waiting.length && buf.length >= size) {
      const frame = Buffer.from(buf.subarray(0, size));
      buf = buf.subarray(size);
      waiting.shift().resolve(frame);
    }
    if (buf.length < size * 2 && stream.isPaused && stream.isPaused()) stream.resume();
    if (ended && waiting.length) waiting.shift().resolve(null);
    if (failed && waiting.length) waiting.shift().reject(failed);
  };
  stream.on('data', (chunk) => {
    buf = buf.length ? Buffer.concat([buf, chunk]) : chunk;
    if (buf.length > size * 3) stream.pause();
    pump();
  });
  stream.on('end', () => {
    ended = true;
    pump();
  });
  stream.on('error', (err) => {
    failed = err;
    pump();
  });
  return {
    next() {
      return new Promise((resolve, reject) => {
        waiting.push({ resolve, reject });
        pump();
      });
    }
  };
}

function writeAll(stream, buf) {
  return new Promise((resolve, reject) => {
    const onError = (err) => {
      stream.off('drain', onDrain);
      reject(err);
    };
    const onDrain = () => {
      stream.off('error', onError);
      resolve();
    };
    if (stream.write(buf)) {
      resolve();
      return;
    }
    stream.once('drain', onDrain);
    stream.once('error', onError);
  });
}

async function keyCover(opts) {
  const width = opts.width || WIDTH;
  const height = opts.height || HEIGHT;
  const bin = opts.ffmpeg || 'ffmpeg';
  const quiet = ['-hide_banner', '-loglevel', 'error'];
  const decode = spawn(bin, [
    ...quiet, '-i', opts.intro,
    '-vf', `scale=${width}:${height}:force_original_aspect_ratio=increase,crop=${width}:${height},fps=30`,
    '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'
  ], { windowsHide: true });
  const coverProc = spawn(bin, [
    ...quiet, '-i', opts.cover,
    '-vf', `scale=${width}:${height}:force_original_aspect_ratio=increase,crop=${width}:${height}`,
    '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'
  ], { windowsHide: true });
  const encode = spawn(bin, [
    ...quiet, '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${width}x${height}`, '-r', '30', '-i', '-',
    '-an', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', '30',
    '-movflags', '+faststart', opts.dest
  ], { windowsHide: true });
  decode.stderr.resume();
  coverProc.stderr.resume();
  encode.stderr.resume();
  const frameBytes = width * height * 3;
  const coverFrames = frameReader(coverProc.stdout, frameBytes);
  const videoFrames = frameReader(decode.stdout, frameBytes);
  const cover = await coverFrames.next();
  if (!cover) throw new Error('Kapak görseli okunamadı.');
  let painted = 0;
  for (;;) {
    const frame = await videoFrames.next();
    if (!frame) break;
    if (paintFrame(frame, cover, width, height, width, height)) painted++;
    await writeAll(encode.stdin, frame);
  }
  encode.stdin.end();
  const code = await new Promise((resolve) => encode.on('close', resolve));
  decode.kill();
  coverProc.kill();
  if (code !== 0) throw new Error('Yeşil alan basılamadı.');
  if (!painted) throw new Error('Videoda yeşil kart bulunamadı.');
  return opts.dest;
}

function joinArgs(intro, story, dest, introDur) {
  const offset = Math.max(0, Number(introDur) - FADE_SEC).toFixed(3);
  return [
    '-y', '-i', intro, '-i', story,
    '-filter_complex', `[0:v]fps=30,format=yuv420p,setpts=PTS-STARTPTS[a];[1:v]fps=30,format=yuv420p,setpts=PTS-STARTPTS[b];[a][b]xfade=transition=fade:duration=${FADE_SEC.toFixed(2)}:offset=${offset},format=yuv420p[v]`,
    '-map', '[v]',
    '-an', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', '30',
    '-movflags', '+faststart', dest
  ];
}

module.exports = {
  INTRO_DIR,
  FADE_SEC,
  findVideo,
  usesChannel,
  isGreen,
  greenBox,
  paintFrame,
  coverPrompt,
  imageBytes,
  makeCover,
  keyCover,
  joinArgs
};
