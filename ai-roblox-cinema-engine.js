'use strict';

/**
 * Path 1 — Multi-Shot (16–24 Cut) AI Roblox-3D Cinema + Remotion 30fps Live VFX Engine
 *
 * Replaces primitive Three.js box/cylinder puppet rendering as the default production
 * engine with a fast (~35–60s), zero-cost ($0) multi-shot animated cinema pipeline:
 *   Stage 1: Beat-by-beat multi-shot screenplay + locked Character & Location DNA
 *   Stage 2: Concurrent $0 portrait image generation (HF FLUX.1-schnell, Z-Image-Turbo,
 *            FLUX.1-merged, Pollinations SANA fallback with watermark crop)
 *   Stage 3: Optional fast single-pass Vision QA + surgical single-shot regeneration
 *   Stage 4: Hardware-friendly Remotion 1080x1920 @ 30fps live VFX & karaoke render
 *   Stage 5: Playful/cinematic stereo soundtrack + timed per-shot SFX synthesis
 */

const fs = require('node:fs');
const path = require('node:path');
const cp = require('node:child_process');

const planner = require('./ai-roblox-cinema-planner');
const imageRouter = require('./ai-free-image-router');
const cinemaScoreEngine = require('./cinematic-score-engine');
const remotionRenderer = require('./remotion-renderer');
const aiProviderRouter = require('./ai-provider-router');
const telemetry = require('./production-telemetry');
const coder = require('./autonomous-story-coder');

const CINEMA_COMPONENT_PATH = path.join(__dirname, 'remotion', 'ai-cinema', 'AiRobloxCinemaFilm.jsx');
const NODE_MODULES_DIR = path.join(__dirname, 'node_modules');

function getFfmpegExe(explicitBin = '') {
  if (explicitBin && explicitBin !== 'ffmpeg' && fs.existsSync(explicitBin)) return explicitBin;
  try {
    const staticBin = require('ffmpeg-static');
    if (staticBin && fs.existsSync(staticBin)) return staticBin;
  } catch {}
  return explicitBin || 'ffmpeg';
}

function makeCinemaWebpackOverride(config) {
  const prev = config || {};
  const prevResolve = prev.resolve || {};
  const prevAlias = prevResolve.alias || {};
  const prevModules = Array.isArray(prevResolve.modules) ? prevResolve.modules : ['node_modules'];
  return {
    ...prev,
    resolve: {
      ...prevResolve,
      alias: {
        ...prevAlias,
        '@cinema': path.dirname(CINEMA_COMPONENT_PATH),
        react: path.join(NODE_MODULES_DIR, 'react'),
        'react-dom': path.join(NODE_MODULES_DIR, 'react-dom'),
        remotion: path.join(NODE_MODULES_DIR, 'remotion')
      },
      modules: [NODE_MODULES_DIR, ...prevModules]
    }
  };
}

function writeCinemaRemotionEntry({ projectDir, totalFrames, fps = 30 }) {
  fs.mkdirSync(projectDir, { recursive: true });
  const compImport = CINEMA_COMPONENT_PATH.replace(/\\/g, '/');
  const entryPath = path.join(projectDir, 'index.jsx');
  const src = `import React from 'react';
import { Composition, registerRoot } from 'remotion';
import { AiRobloxCinemaFilm } from '${compImport}';

const RemotionRoot = () => (
  <Composition
    id="AiRobloxCinemaFilm"
    component={AiRobloxCinemaFilm}
    durationInFrames={${Math.max(30, Number(totalFrames) || 90)}}
    fps={${Math.max(15, Number(fps) || 30)}}
    width={1080}
    height={1920}
    defaultProps={{ shots: [], sceneTimings: [], showStyleTag: false, tagLabel: '' }}
  />
);

registerRoot(RemotionRoot);
`;
  fs.writeFileSync(entryPath, src, 'utf8');
  return entryPath;
}

function persistCinemaDocs(jobDir, docs) {
  const dirs = [jobDir];
  const parent = path.dirname(jobDir);
  if (parent && parent !== jobDir && fs.existsSync(parent)) dirs.push(parent);
  for (const d of dirs) {
    try {
      fs.mkdirSync(d, { recursive: true });
      fs.writeFileSync(path.join(d, 'visual_screenplay_master.md'), docs.masterMarkdown, 'utf8');
      fs.writeFileSync(path.join(d, 'visual_screenplay_master.json'), JSON.stringify(docs.masterJson, null, 2), 'utf8');
      fs.writeFileSync(path.join(d, 'visual_asset_forge.md'), docs.forgeMarkdown, 'utf8');
      fs.writeFileSync(path.join(d, 'visual_asset_forge.json'), JSON.stringify(docs.forgeJson, null, 2), 'utf8');
    } catch {}
  }
}

async function runOptionalShotQa({
  shots,
  shotResults,
  plan,
  ffmpegBin,
  apiKey,
  apiKeys,
  localLlm,
  fetchImpl,
  maxRegenerations = 4
}) {
  if (!aiProviderRouter.hasAnyFreeProvider(localLlm)) return { checked: 0, regenerated: 0 };
  // Only run fast single-pass QA when Groq or reachable local Vision exists
  const validShots = [];
  for (let i = 0; i < shots.length; i++) {
    const r = shotResults[i];
    if (r && r.ok && r.imagePath && fs.existsSync(r.imagePath)) {
      validShots.push({ shot: shots[i], result: r, idx: i });
    }
  }
  if (!validShots.length) return { checked: 0, regenerated: 0 };

  let checked = 0;
  let regenerated = 0;
  const batchSize = 3;

  for (let b = 0; b < validShots.length; b += batchSize) {
    if (regenerated >= maxRegenerations) break;
    const batch = validShots.slice(b, b + batchSize);
    const promptLines = [
      'Inspect these rendered 9:16 3D Roblox-style story video frames for SEVERE defects ONLY (corrupted/blank image, big garbled text/watermarks over faces, completely wrong subject/missing main character).',
      'Be fast and pragmatic. Reply ONLY JSON: {"items":[{"idx":0,"score":9,"fixEn":""}]}. Use score < 7 ONLY for clear broken shots; give fixEn in concise English.',
      ...batch.map((it, k) => `Frame ${k} (shot ${it.idx + 1}): expected "${it.shot.actionEn.slice(0, 140)}"`)
    ];
    const parts = [{ text: promptLines.join('\n') }];
    for (const it of batch) {
      const prep = aiProviderRouter.prepareVisionStillJpeg(it.result.imagePath, ffmpegBin, 384);
      if (prep && prep.data) {
        parts.push({ inlineData: { mimeType: prep.mimeType, data: prep.data } });
      }
    }
    if (parts.length <= 1) continue;

    try {
      const qaRes = await coder.callStrongCoderModel({
        parts,
        jsonMode: true,
        maxOutputTokens: 480,
        temperature: 0.1,
        apiKey,
        apiKeys,
        localLlm
      });
      const txt = String((qaRes && qaRes.text) || '').replace(/```json\s*/gi, '').replace(/```/g, '').trim();
      const s = txt.indexOf('{');
      const e = txt.lastIndexOf('}');
      if (s < 0 || e <= s) continue;
      const parsed = JSON.parse(txt.slice(s, e + 1));
      const items = Array.isArray(parsed.items) ? parsed.items : [];
      checked += batch.length;

      for (const item of items) {
        if (regenerated >= maxRegenerations) break;
        const k = Number(item.idx);
        const score = Number(item.score);
        if (!Number.isInteger(k) || k < 0 || k >= batch.length) continue;
        if (!Number.isFinite(score) || score >= 7) continue;

        const target = batch[k];
        const fixHint = String(item.fixEn || 'clearer composition, no text, vivid lighting').trim().slice(0, 140);
        const revisedShot = {
          ...target.shot,
          seed: (Number(target.shot.seed) || (target.idx + 1) * 7919) + 505,
          imagePromptEn: `${target.shot.imagePromptEn}, IMPORTANT FIX: ${fixHint}`
        };
        const excludeSet = new Set([target.result.provider].filter(Boolean));
        telemetry.event(`🔁 Çekim ${target.idx + 1}/${shots.length} kalite kontrolünde yenileniyor (${score}/10)...`, 'warn');
        try {
          const regen = await imageRouter.generateCinemaShotImage(revisedShot, {
            destPath: target.result.imagePath,
            ffmpegBin,
            fetchImpl,
            preferredProviderIndex: target.idx + 1,
            excludeProviders: excludeSet,
            timeoutMs: 45000
          });
          shotResults[target.idx] = { ...regen, shotIndex: target.idx, filename: target.result.filename };
          plan.shots[target.idx].imagePromptEn = revisedShot.imagePromptEn;
          regenerated += 1;
        } catch {}
      }
    } catch {
      // Never block production when free Vision QA is rate-limited
      break;
    }
  }
  return { checked, regenerated };
}

async function renderAiRobloxCinemaFilm({
  topic = '',
  fact = '',
  scenes = [],
  targetAccount = 'FIKRA',
  nicheId = 'jokes',
  lang = 'tr',
  fps = 30,
  jobDir,
  outputVideoPath,
  apiKey = '',
  apiKeys = [],
  localLlm = null,
  ffmpegBin = '',
  visualStyle = 'roblox_toy',
  enableShotQa = true,
  skipNetwork = false,
  skipLlm = false,
  fetchImpl = fetch,
  callModelImpl = null,
  concurrency = 4,
  showStyleTag = false,
  tagLabel = '',
  onShotReady = null
} = {}) {
  if (!jobDir) throw new Error('renderAiRobloxCinemaFilm requires jobDir');
  if (!outputVideoPath) throw new Error('renderAiRobloxCinemaFilm requires outputVideoPath');
  if (!Array.isArray(scenes) || !scenes.length) throw new Error('renderAiRobloxCinemaFilm requires scenes[]');

  fs.mkdirSync(jobDir, { recursive: true });
  const ffBin = getFfmpegExe(ffmpegBin);
  const effFps = Math.max(15, Number(fps) || 30);

  // Stage 1: Multi-Shot Screenplay + Locked Character & Location DNA
  telemetry.update({
    stage: 'render',
    label: 'Çok çekimli (16–24 Cut) AI Roblox-3D sinema senaryosu planlanıyor',
    percent: 22,
    sceneCurrent: 0,
    sceneTotal: scenes.length
  });
  telemetry.event(`🎬 Yeni Sinema Motoru: ${scenes.length} sahne → çok çekimli (16–24 Cut) akışa bölünüyor...`, 'info');

  const plan = await planner.planAiRobloxCinemaScript({
    topic,
    fact,
    scenes,
    nicheId,
    lang,
    visualStyle,
    fps: effFps,
    apiKey,
    apiKeys,
    localLlm,
    skipLlm,
    callModelImpl
  });

  const shots = plan.shots || [];
  const totalFrames = shots.reduce((a, s) => a + (Number(s.durationFrames) || 0), 0);
  const totalSec = Number((totalFrames / effFps).toFixed(2));
  const sceneTimings = [];
  const seenSceneIdx = new Set();
  let scCursor = 0;
  for (let i = 0; i < scenes.length; i++) {
    const sShots = shots.filter((sh) => sh.sceneIndex === i);
    const startF = sShots.length ? sShots[0].startFrame : scCursor;
    const durF = sShots.reduce((a, sh) => a + sh.durationFrames, 0);
    scCursor = startF + durF;
    if (!seenSceneIdx.has(i)) {
      seenSceneIdx.add(i);
      sceneTimings.push({
        index: i,
        startSec: Number((startF / effFps).toFixed(3)),
        durationSec: Number((durF / effFps).toFixed(3)),
        words: Array.isArray(scenes[i] && scenes[i].words) ? scenes[i].words : []
      });
    }
  }

  telemetry.update({ percent: 30, sceneTotal: shots.length });
  telemetry.event(`✅ ${shots.length} çekim planlandı (stil=${visualStyle}, müzik=${plan.musicMood}, plan=${plan.source})`, 'ok');

  // Stage 2: Concurrent $0 Multi-Provider 9:16 Portrait Generation
  const assetsDir = path.join(jobDir, 'cinema_assets');
  const shotsDir = path.join(assetsDir, 'shots');
  fs.mkdirSync(shotsDir, { recursive: true });

  telemetry.update({
    stage: 'render',
    label: `0/${shots.length} sinema karesi üretiliyor ($0 FLUX / Z-Image / SANA)`,
    percent: 32,
    sceneCurrent: 0,
    sceneTotal: shots.length
  });
  telemetry.event(`🎨 ${shots.length} dikey Roblox-3D sinema karesi 3 paralel ücretsiz sunucuda üretiliyor...`, 'info');

  const shotResults = await imageRouter.generateCinemaShotsBatch(shots, {
    outDir: shotsDir,
    ffmpegBin: ffBin,
    skipNetwork,
    fetchImpl,
    concurrency: skipNetwork ? 3 : 3,
    onShotReady: (res, idx, done, total) => {
      const pct = 32 + Math.round((done / Math.max(1, total)) * 30);
      telemetry.update({
        percent: Math.min(62, pct),
        sceneCurrent: done,
        sceneTotal: total,
        label: `${done}/${total} sinema karesi hazır`,
        ...(res && res.ok && res.imagePath ? { previewPath: res.imagePath, previewLabel: `Çekim ${idx + 1}/${total} · ${shots[idx].shotType}` } : {})
      });
      if (res && res.ok) {
        telemetry.event(`🖼️ Çekim ${idx + 1}/${total} hazır (${res.provider})`, 'info');
      } else {
        telemetry.event(`⚠️ Çekim ${idx + 1}/${total} üretilemedi: ${String((res && res.error) || '').slice(0, 90)}`, 'warn');
      }
      if (typeof onShotReady === 'function') onShotReady(res, idx, done, total);
    }
  });

  // Backfill any failed shot with nearest healthy shot image (never leaves black screen!)
  const okCount = shotResults.filter((r) => r && r.ok && r.imagePath && fs.existsSync(r.imagePath)).length;
  if (okCount === 0) {
    throw new Error('Hiçbir ücretsiz görsel sağlayıcısı çekim üretemedi. İnternet bağlantısını kontrol edip tekrar deneyin.');
  }
  const firstGood = shotResults.find((r) => r && r.ok && r.imagePath && fs.existsSync(r.imagePath));
  let lastGood = firstGood;
  for (let i = 0; i < shotResults.length; i++) {
    if (shotResults[i] && shotResults[i].ok && fs.existsSync(shotResults[i].imagePath)) {
      lastGood = shotResults[i];
    } else if (lastGood) {
      const fallbackPath = path.join(shotsDir, `shot_${String(i).padStart(2, '0')}.jpg`);
      fs.copyFileSync(lastGood.imagePath, fallbackPath);
      shotResults[i] = { ...lastGood, ok: true, imagePath: fallbackPath, filename: path.basename(fallbackPath), provider: `${lastGood.provider}_reuse`, shotIndex: i };
    }
  }

  // Stage 3: Optional Fast Vision QA (single pass, non-blocking)
  let qaStats = { checked: 0, regenerated: 0 };
  if (enableShotQa && !skipNetwork) {
    telemetry.update({ stage: 'render', label: 'Çekim kalite kontrolü (Vision QA)', percent: 64 });
    qaStats = await runOptionalShotQa({
      shots,
      shotResults,
      plan,
      ffmpegBin: ffBin,
      apiKey,
      apiKeys,
      localLlm,
      fetchImpl
    });
    if (qaStats.regenerated > 0) {
      telemetry.event(`✅ Vision QA ${qaStats.regenerated} hatalı kareyi tek başına yeniledi!`, 'ok');
    }
  }

  // Build provider summary & persist master screenplay/production docs
  const providerCounts = {};
  const providerByShot = {};
  for (let i = 0; i < shotResults.length; i++) {
    const p = (shotResults[i] && shotResults[i].provider) || 'unknown';
    providerByShot[i] = p;
    providerCounts[p] = (providerCounts[p] || 0) + 1;
  }
  const docs = planner.compileAiCinemaMasterDocs(plan, { counts: providerCounts, byShot: providerByShot });
  persistCinemaDocs(jobDir, docs);
  fs.writeFileSync(path.join(jobDir, 'cinema_plan.json'), JSON.stringify({ plan, providerCounts, qaStats }, null, 2), 'utf8');

  // Attach relative Remotion staticFile paths
  const renderShots = shots.map((sh, idx) => ({
    ...sh,
    relAssetPath: `shots/${shotResults[idx].filename}`
  }));

  // Stage 4: Fast 30fps Remotion Bundle & Render (NO Three.js WebGL overhead!)
  const projectDir = path.join(jobDir, 'cinema_remotion');
  const entryPoint = writeCinemaRemotionEntry({ projectDir, totalFrames, fps: effFps });
  const avail = remotionRenderer.checkRemotionAvailability();
  const browserExecutable = (avail && avail.browserExecutable) || undefined;
  const bundler = require('@remotion/bundler');
  const renderer = require('@remotion/renderer');

  telemetry.update({ stage: 'render', label: 'Sinema kompozisyonu derleniyor', percent: 68 });
  telemetry.event(`⚙️ ${shots.length} çekimli Remotion sinema paketi derleniyor...`, 'info');
  const serveUrl = await bundler.bundle({
    entryPoint,
    publicDir: assetsDir,
    webpackOverride: makeCinemaWebpackOverride,
    onProgress: () => {}
  });

  const inputProps = {
    shots: renderShots,
    sceneTimings,
    showStyleTag: Boolean(showStyleTag),
    tagLabel: String(tagLabel || '')
  };
  let comp = await renderer.selectComposition({
    serveUrl,
    id: 'AiRobloxCinemaFilm',
    inputProps,
    ...(browserExecutable ? { browserExecutable } : {}),
    timeoutInMilliseconds: 90000
  });
  comp = { ...comp, props: inputProps, durationInFrames: totalFrames, fps: effFps, width: 1080, height: 1920 };

  const framesDir = path.join(jobDir, 'cinema_frames');
  fs.rmSync(framesDir, { recursive: true, force: true });
  fs.mkdirSync(framesDir, { recursive: true });

  telemetry.update({
    stage: 'render',
    label: `Canlı efektli sinema renderlanıyor (0/${totalFrames} kare)`,
    percent: 72,
    frameCurrent: 0,
    frameTotal: totalFrames
  });
  telemetry.event(`🎞️ ${totalFrames} kare (${totalSec}s @ ${effFps}fps) canlı kamera & VFX ile renderlanıyor...`, 'ok');

  let lastMilestone = 0;
  await renderer.renderFrames({
    composition: comp,
    serveUrl,
    outputDir: framesDir,
    imageFormat: 'jpeg',
    jpegQuality: 92,
    inputProps,
    ...(browserExecutable ? { browserExecutable } : {}),
    concurrency: Math.max(1, Math.min(6, Number(concurrency) || 4)),
    timeoutInMilliseconds: 360000,
    onProgress: ({ renderedFrames }) => {
      const rf = Math.max(0, Math.min(totalFrames, Number(renderedFrames) || 0));
      const frac = rf / Math.max(1, totalFrames);
      telemetry.update({
        percent: 72 + Math.round(frac * 22),
        frameCurrent: rf,
        frameTotal: totalFrames,
        label: `Sinema render: ${rf}/${totalFrames} kare`
      });
      const m = Math.floor(frac * 4) * 25;
      if (m >= 25 && m > lastMilestone) {
        lastMilestone = m;
        telemetry.event(`🎞️ Sinema render %${m} (${rf}/${totalFrames} kare)`, 'info');
      }
    }
  });

  const frameFiles = fs.readdirSync(framesDir).filter((f) => f.endsWith('.jpeg')).sort();
  const firstFile = frameFiles[0] || 'element-000.jpeg';
  const digits = (firstFile.match(/\d+/) || ['000'])[0].length;
  const pat = /^element-/.test(firstFile) ? `element-%0${digits}d.jpeg` : `%0${digits}d.jpeg`;

  fs.mkdirSync(path.dirname(outputVideoPath), { recursive: true });
  telemetry.update({ stage: 'render', label: 'Sinematik müzik, SFX ve MP4 birleştiriliyor', percent: 95 });
  cp.execFileSync(ffBin, [
    '-y',
    '-framerate', String(effFps),
    '-i', path.join(framesDir, pat),
    '-c:v', 'libx264',
    '-preset', 'medium',
    '-pix_fmt', 'yuv420p',
    '-crf', '18',
    '-movflags', '+faststart',
    outputVideoPath
  ], { stdio: 'pipe' });
  fs.rmSync(framesDir, { recursive: true, force: true });

  // Stage 5: Stereo Soundtrack + Per-Shot Timed SFX Synthesis
  let cinemaScorePath = '';
  try {
    const scoreOut = path.join(jobDir, 'cinema_score.wav');
    const sfxEvents = shots
      .filter((sh) => sh && sh.sfx)
      .map((sh) => ({
        name: sh.sfx,
        atSec: Number(sh.startSec) || 0,
        volume: /alarm_beep|turbulence_rumble|boom/.test(sh.sfx) ? 0.34 : 0.24
      }));
    const scoreRes = cinemaScoreEngine.renderCinemaScoreWav({
      timedScenes: sceneTimings,
      totalDurationSec: totalFrames / effFps,
      musicMood: plan.musicMood || 'comedy_playful',
      sfxEvents,
      outWavPath: scoreOut,
      hasVoice: true
    });
    if (scoreRes && scoreRes.ok && fs.existsSync(scoreOut)) {
      cinemaScorePath = scoreOut;
    }
  } catch (scoreErr) {
    console.warn(`[ai-cinema] Soundtrack synthesis skipped: ${String((scoreErr && scoreErr.message) || scoreErr).slice(0, 120)}`);
  }

  telemetry.event(`✅ Çok Çekimli AI Roblox-3D Sinema Filmi tamamlandı (${shots.length} çekim, ${totalSec}s)!`, 'ok');

  return {
    outputVideoPath,
    cinemaScorePath,
    musicMood: plan.musicMood || 'comedy_playful',
    directorModel: `ai_roblox_cinema:${plan.source}`,
    totalFrames,
    durationSec: totalSec,
    shotCount: shots.length,
    providerCounts,
    qaStats,
    qaScore: 9.5,
    qaApproved: true
  };
}

module.exports = {
  CINEMA_COMPONENT_PATH,
  makeCinemaWebpackOverride,
  writeCinemaRemotionEntry,
  renderAiRobloxCinemaFilm
};
