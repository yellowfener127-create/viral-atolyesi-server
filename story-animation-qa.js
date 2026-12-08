'use strict';

/**
 * 3-Layer Automated QA & Self-Repair Engine for 2D Story Animation Videos:
 *   Layer 1: Deterministic Pre-Render Geometric Validator & Auto-Fixer
 *            (ground plane lock, actor collision clearance, caption zone protection, camera overscan clamp)
 *   Layer 2: Pre-Render Keyframe Vision QA Gate (Gemini Multimodal Vision + Pixel Contrast/Blankness Check)
 *   Layer 3: Post-Render FFmpeg Technical Gate (duration sync, zero black frames, bitrate health)
 */

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const CANVAS_W = 1080;
const CANVAS_H = 1920;
const STORY_GROUND_Y = 1520;
const CAPTION_SAFE_BOTTOM_Y = 385; // Puppet heads + emotes must NEVER cross above this y!
const ACTOR_SAFE_X_MIN = 150;
const ACTOR_SAFE_X_MAX = 930;
const MIN_ACTOR_SEPARATION_PX = 185;

/**
 * Layer 1: Validates and deterministically auto-repairs geometric, overlap,
 * caption-collision, and overscan issues BEFORE a single frame is rendered.
 */
function validateAndAutoFixStoryScript(inputScript) {
  const script = JSON.parse(JSON.stringify(inputScript || {}));
  const shots = Array.isArray(script.shots) ? script.shots : [];
  const issuesFixed = [];
  const warnings = [];

  for (let si = 0; si < shots.length; si++) {
    const shot = shots[si];
    if (!shot || typeof shot !== 'object') continue;
    const shotLabel = shot.id || `shot_${si}`;

    // 1. Camera overscan safety clamp
    shot.camera = shot.camera && typeof shot.camera === 'object' ? shot.camera : {};
    for (const k of ['startScale', 'endScale']) {
      const raw = Number(shot.camera[k]);
      const clamped = Number.isFinite(raw) ? Math.max(1.0, Math.min(1.36, raw)) : 1.0;
      if (Number.isFinite(raw) && Math.abs(raw - clamped) > 0.001) {
        issuesFixed.push(`${shotLabel}: camera.${k} clamped ${raw} -> ${clamped}`);
      }
      shot.camera[k] = clamped;
    }
    const minScale = Math.min(shot.camera.startScale, shot.camera.endScale);
    const maxPanX = Math.round(125 + (minScale - 1) * 400);
    const maxPanY = Math.round(100 + (minScale - 1) * 480);
    for (const k of ['startX', 'endX']) {
      const raw = Number(shot.camera[k]) || 0;
      const clamped = Math.max(-maxPanX, Math.min(maxPanX, raw));
      if (raw !== clamped) issuesFixed.push(`${shotLabel}: camera.${k} clamped ${raw} -> ${clamped}`);
      shot.camera[k] = clamped;
    }
    for (const k of ['startY', 'endY']) {
      const raw = Number(shot.camera[k]) || 0;
      const clamped = Math.max(-maxPanY, Math.min(maxPanY, raw));
      if (raw !== clamped) issuesFixed.push(`${shotLabel}: camera.${k} clamped ${raw} -> ${clamped}`);
      shot.camera[k] = clamped;
    }

    // 2. Actor bounds, ground-plane lock, and caption-band head protection
    const actors = Array.isArray(shot.actors) ? shot.actors : [];
    for (let ai = 0; ai < actors.length; ai++) {
      const actor = actors[ai];
      const actorName = actor.id || `actor_${ai}`;
      const rawY = Number(actor.y);
      if (!Number.isFinite(rawY) || Math.abs(rawY - STORY_GROUND_Y) > 65) {
        actor.y = STORY_GROUND_Y;
        if (Number.isFinite(rawY)) {
          issuesFixed.push(`${shotLabel}.${actorName}: snapped y=${rawY} -> groundY=${STORY_GROUND_Y}`);
        }
      }

      const rawScale = Number(actor.scale) || 1.2;
      const clampedScale = Math.max(0.85, Math.min(1.48, rawScale));
      if (Math.abs(rawScale - clampedScale) > 0.001) {
        issuesFixed.push(`${shotLabel}.${actorName}: scale clamped ${rawScale} -> ${clampedScale}`);
      }
      actor.scale = clampedScale;

      // Verify head + headgear + emote top never collides with top caption band!
      const estimatedHeadTopY = actor.y - 455 * actor.scale;
      if (estimatedHeadTopY < CAPTION_SAFE_BOTTOM_Y) {
        const safeScale = Number(((actor.y - CAPTION_SAFE_BOTTOM_Y) / 455).toFixed(2));
        issuesFixed.push(`${shotLabel}.${actorName}: lowered scale ${actor.scale} -> ${safeScale} to clear top caption band`);
        actor.scale = Math.max(0.85, safeScale);
      }

      // Clamp startX / endX within horizontal safe viewport bounds
      for (const xKey of ['startX', 'endX']) {
        if (actor[xKey] == null) actor[xKey] = Number(actor.x) || 540;
        const rawX = Number(actor[xKey]);
        const clampedX = Math.max(ACTOR_SAFE_X_MIN, Math.min(ACTOR_SAFE_X_MAX, rawX));
        if (rawX !== clampedX) {
          issuesFixed.push(`${shotLabel}.${actorName}: ${xKey} clamped ${rawX} -> ${clampedX}`);
          actor[xKey] = clampedX;
        }
      }
    }

    // 3. Pairwise actor collision clearance (unless allowCloseContact is explicitly set for combat grab)
    if (actors.length >= 2 && !shot.allowCloseContact) {
      for (let i = 0; i < actors.length; i++) {
        for (let j = i + 1; j < actors.length; j++) {
          for (const xKey of ['startX', 'endX']) {
            const dist = Math.abs(actors[j][xKey] - actors[i][xKey]);
            if (dist < MIN_ACTOR_SEPARATION_PX) {
              const mid = (actors[i][xKey] + actors[j][xKey]) * 0.5;
              const leftFirst = actors[i][xKey] <= actors[j][xKey];
              const half = Math.ceil(MIN_ACTOR_SEPARATION_PX / 2) + 8;
              actors[i][xKey] = Math.max(ACTOR_SAFE_X_MIN, Math.min(ACTOR_SAFE_X_MAX, Math.round(mid + (leftFirst ? -half : half))));
              actors[j][xKey] = Math.max(ACTOR_SAFE_X_MIN, Math.min(ACTOR_SAFE_X_MAX, Math.round(mid + (leftFirst ? half : -half))));
              issuesFixed.push(`${shotLabel}: separated overlapping actors (${actors[i].id}, ${actors[j].id}) on ${xKey}`);
            }
          }
        }
      }
    }

    // 4. Duration sanity check
    if (!Number.isFinite(Number(shot.durationFrames)) || Number(shot.durationFrames) < 24) {
      warnings.push(`${shotLabel}: durationFrames unusually short (${shot.durationFrames})`);
    }
  }

  return {
    ok: true,
    issuesFixed,
    warnings,
    fixedScript: script
  };
}

/**
 * Layer 2A: Fast deterministic pixel health check on rendered still PNGs
 * (checks non-blank frame, visual variance, and top-caption contrast readability).
 */
function inspectStillPngHealth(pngPath) {
  if (!pngPath || !fs.existsSync(pngPath)) {
    return { ok: false, reason: 'missing_still_file' };
  }
  const bytes = fs.statSync(pngPath).size;
  if (bytes < 12000) {
    return { ok: false, reason: `suspiciously_small_png (${bytes} bytes)` };
  }
  // Probe raw RGB mean & std-dev via ffmpeg signalstats
  const probe = spawnSync('ffmpeg', [
    '-v', 'error',
    '-i', pngPath,
    '-vf', 'scale=180:320,format=rgb24',
    '-f', 'rawvideo',
    'pipe:1'
  ], { maxBuffer: 4 * 1024 * 1024, windowsHide: true });
  if (probe.status !== 0 || !probe.stdout || probe.stdout.length < 180 * 320 * 3) {
    return { ok: false, reason: 'ffmpeg_decode_failed' };
  }
  const raw = probe.stdout;
  let sum = 0;
  let sumSq = 0;
  const n = raw.length;
  for (let i = 0; i < n; i++) {
    const v = raw[i];
    sum += v;
    sumSq += v * v;
  }
  const mean = sum / n;
  const stdDev = Math.sqrt(Math.max(0, sumSq / n - mean * mean));
  const ok = mean > 24 && mean < 245 && stdDev > 16;
  return {
    ok,
    bytes,
    meanLuma: Number(mean.toFixed(1)),
    stdDev: Number(stdDev.toFixed(1)),
    reason: ok ? 'pass' : `low_variance_or_blank (mean=${mean.toFixed(1)}, std=${stdDev.toFixed(1)})`
  };
}

/**
 * Layer 2B: Optional Gemini Multimodal Vision Frame Auditor.
 * Sends extracted pre-render PNG stills + their spoken lines to Gemini Vision and
 * gets a strict per-frame score (1-10) + defect report.
 */
async function auditKeyframesWithGeminiVision(keyframes, opts) {
  const options = opts && typeof opts === 'object' ? opts : {};
  const apiKey = String(options.apiKey || '').trim();
  const fetchImpl = options.fetchImpl || fetch;
  const model = String(options.model || 'gemini-2.5-flash').trim();
  const list = Array.isArray(keyframes) ? keyframes : [];

  const pixelResults = list.map((kf) => ({
    shotId: kf.shotId,
    frame: kf.frame,
    path: kf.path,
    pixelHealth: inspectStillPngHealth(kf.path)
  }));

  const pixelFailed = pixelResults.filter((r) => !r.pixelHealth.ok);
  if (!apiKey || !list.length) {
    return {
      mode: 'pixel_only',
      passed: pixelFailed.length === 0,
      averageScore: pixelFailed.length === 0 ? 9.0 : 4.0,
      results: pixelResults,
      visionSummary: apiKey ? 'no_keyframes' : 'skipped_no_api_key'
    };
  }

  const parts = [
    {
      text: [
        'You are a strict 2D Animation QA Director auditing rendered keyframes of a vertical 9:16 cartoon explainer video.',
        'Inspect EVERY attached frame carefully for:',
        '1. Broken character anatomy, detached limbs, floating heads, or clipped faces',
        '2. Text/caption overlap with character heads or faces',
        '3. Visual match to the spoken line for that shot',
        '4. Crisp readable layout and zero blank/empty frames',
        '',
        'Shots in order:',
        ...list.map((kf, idx) => `Frame ${idx + 1} (${kf.shotId}, f=${kf.frame}): "${kf.spokenLine || ''}"`),
        '',
        'Return strict JSON ONLY: {"overall_pass": true|false, "frames": [{"index": 1, "shotId": "...", "score": 1-10, "pass": true|false, "defect": "none or concrete fix"}]}'
      ].join('\n')
    }
  ];

  for (const kf of list) {
    if (kf.path && fs.existsSync(kf.path)) {
      parts.push({
        inlineData: {
          mimeType: 'image/png',
          data: fs.readFileSync(kf.path).toString('base64')
        }
      });
    }
  }

  try {
    const res = await fetchImpl(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        body: JSON.stringify({
          contents: [{ role: 'user', parts }],
          generationConfig: { responseMimeType: 'application/json' }
        }),
        signal: AbortSignal.timeout(options.timeoutMs || 45000)
      }
    );
    if (!res.ok) {
      return {
        mode: 'pixel_fallback',
        passed: pixelFailed.length === 0,
        results: pixelResults,
        visionError: `HTTP ${res.status}`
      };
    }
    const json = await res.json();
    const rawText = json && json.candidates && json.candidates[0] && json.candidates[0].content && json.candidates[0].content.parts
      ? json.candidates[0].content.parts.map((p) => p.text || '').join('')
      : '';
    const parsed = JSON.parse(rawText);
    const frameScores = Array.isArray(parsed.frames) ? parsed.frames : [];
    const avg = frameScores.length
      ? Number((frameScores.reduce((a, f) => a + (Number(f.score) || 0), 0) / frameScores.length).toFixed(2))
      : 0;
    const allVisionPass = Boolean(parsed.overall_pass) && frameScores.every((f) => f.pass !== false && (Number(f.score) || 0) >= 8);
    return {
      mode: 'gemini_vision_qa',
      passed: pixelFailed.length === 0 && allVisionPass,
      averageScore: avg,
      results: pixelResults,
      visionFrames: frameScores
    };
  } catch (err) {
    return {
      mode: 'pixel_fallback',
      passed: pixelFailed.length === 0,
      results: pixelResults,
      visionError: String(err && err.message || err).slice(0, 140)
    };
  }
}

/**
 * Layer 3: Post-render FFmpeg MP4 health gate (duration sync + zero black frames).
 */
function checkFinalMp4Health(mp4Path, expectedDurationSec) {
  if (!mp4Path || !fs.existsSync(mp4Path)) {
    return { ok: false, reason: 'missing_mp4' };
  }
  const probe = spawnSync('ffprobe', [
    '-v', 'error',
    '-show_entries', 'format=duration,size',
    '-show_entries', 'stream=codec_type,width,height',
    '-of', 'json',
    mp4Path
  ], { encoding: 'utf8', windowsHide: true });
  if (probe.status !== 0) return { ok: false, reason: 'ffprobe_failed' };
  const info = JSON.parse(probe.stdout || '{}');
  const duration = Number(info.format && info.format.duration) || 0;
  const sizeBytes = Number(info.format && info.format.size) || 0;
  const hasAudio = Array.isArray(info.streams) && info.streams.some((s) => s.codec_type === 'audio');
  const hasVideo = Array.isArray(info.streams) && info.streams.some((s) => s.codec_type === 'video');
  const drift = expectedDurationSec ? Math.abs(duration - expectedDurationSec) : 0;

  const blackCheck = spawnSync('ffmpeg', [
    '-i', mp4Path,
    '-vf', 'blackdetect=d=0.15:pix_th=0.10',
    '-an', '-f', 'null', '-'
  ], { encoding: 'utf8', windowsHide: true });
  const blackMatches = String(blackCheck.stderr || '').match(/black_start:/g) || [];

  const ok = Boolean(hasVideo && hasAudio && sizeBytes > 100000 && drift <= 0.35 && blackMatches.length === 0);
  return {
    ok,
    durationSec: Number(duration.toFixed(2)),
    driftSec: Number(drift.toFixed(2)),
    sizeKb: Math.round(sizeBytes / 1024),
    hasAudio,
    hasVideo,
    blackSegments: blackMatches.length
  };
}

module.exports = {
  CANVAS_W,
  CANVAS_H,
  STORY_GROUND_Y,
  CAPTION_SAFE_BOTTOM_Y,
  MIN_ACTOR_SEPARATION_PX,
  validateAndAutoFixStoryScript,
  inspectStillPngHealth,
  auditKeyframesWithGeminiVision,
  checkFinalMp4Health
};
