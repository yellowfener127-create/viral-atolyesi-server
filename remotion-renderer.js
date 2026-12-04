'use strict';

/**
 * İzole Yerel Remotion Sahne Render Motoru Köprüsü.
 *
 * - Mevcut üretim modlarını (kenburns, animated, vector_card, storyboard_anim) bozmaz.
 * - Görsel hikâye senaryosunu / sahne planını seslendirme zaman damgalarıyla (sceneAudio)
 *   kare-kare hizalayarak 9:16 dikey Remotion (React/HTML/CSS/SVG) inputProps'una dönüştürür.
 * - Harici ücretli video API'sine bağlanmadan tamamen yerel Chrome + Remotion ile MP4 üretir.
 * - Bağımlılık/paket/tarayıcı/render hatası durumunda üst akışın güvenli yedek motora
 *   düşmesi için net, yapılandırılmış hata ve durum bilgisi döner.
 */

const fs = require('fs');
const path = require('path');
const storyboardRenderer = require('./storyboard-renderer');

const FPS = 30;
const OUT_W = 1080;
const OUT_H = 1920;
const ENTRY_POINT = path.join(__dirname, 'remotion', 'index.js');
const COMPOSITION_ID = 'StoryboardVideo';

const SAFE_ZONES = Object.freeze({
  hookBanner: Object.freeze({ yMin: 0, yMax: 364 }),
  stepBar: Object.freeze({ yMin: 376, yMax: 456 }),
  bodyText: Object.freeze({ yMin: 472, yMax: 656 }),
  cardStage: Object.freeze({ yMin: 670, yMax: 1068 }),
  subtitleCorridor: Object.freeze({ yMin: 1106, yMax: 1272 }),
  bottomLabel: Object.freeze({ yMin: 1308, yMax: 1360 }),
  progressBar: Object.freeze({ yMin: 1384, yMax: 1408 }),
  leftMargin: 76,
  rightMargin: 136,
  bottomMargin: 512
});

const REQUIRED_PACKAGES = Object.freeze([
  'remotion',
  '@remotion/bundler',
  '@remotion/renderer',
  'react',
  'react-dom'
]);

const CHROME_CANDIDATES = Object.freeze([
  process.env.REMOTION_BROWSER_EXECUTABLE || '',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
]);

let cachedBundle = null;
let cachedBundleMtime = 0;

function detectBrowserExecutable() {
  for (const candidate of CHROME_CANDIDATES) {
    const clean = String(candidate || '').trim();
    if (clean && fs.existsSync(clean)) return clean;
  }
  return null;
}

function checkRemotionAvailability() {
  const missingPackages = [];
  for (const pkg of REQUIRED_PACKAGES) {
    try {
      require.resolve(pkg);
    } catch {
      missingPackages.push(pkg);
    }
  }
  const browserExecutable = detectBrowserExecutable();
  const entryExists = fs.existsSync(ENTRY_POINT);
  const available = missingPackages.length === 0 && entryExists;
  let reason = '';
  if (!entryExists) reason = 'Remotion giriş dosyası bulunamadı (remotion/index.js).';
  else if (missingPackages.length) reason = `Eksik Remotion paketleri: ${missingPackages.join(', ')}`;
  return {
    available,
    missingPackages,
    browserExecutable,
    entryPoint: ENTRY_POINT,
    compositionId: COMPOSITION_ID,
    reason
  };
}

function normalizeToken(word) {
  return String(word || '').toLowerCase().replace(/[^0-9a-zçğıöşü]+/gi, '');
}

/**
 * Görsel hikâye senaryosunu + seslendirme zamanlamalarını (sceneAudio)
 * 9:16 dikey Remotion bileşen props'larına (fromFrame, durationInFrames, appearFrame, SVG motifler) çevirir.
 */
function buildRemotionProps(storyboard, opts) {
  const options = opts || {};
  const fps = Math.max(24, Math.min(60, Number(options.fps) || FPS));
  const srcBlocks = Array.isArray(storyboard && storyboard.blocks) ? storyboard.blocks : [];
  if (!srcBlocks.length) {
    throw new Error('Remotion props üretimi için geçerli storyboard.blocks[] gerekli.');
  }

  // Seslendirme verisi varsa zaman dilimlerini ve kelime vurgularını sesle birebir hizala
  const sync = storyboardRenderer.alignStoryboardToAudio(storyboard, options.sceneAudio, {
    targetDuration: options.targetDuration
  });
  const alignedSb = sync.storyboard;
  const theme = Object.assign(
    {
      bg_color: '#F4FBF8',
      card_color: '#FFFFFF',
      accent_color: '#10B981',
      secondary_color: '#06B6D4',
      text_color: '#0F172A'
    },
    alignedSb.visual_theme || {}
  );

  let frameCursor = 0;
  const totalTargetFrames = Math.max(fps, Math.round(sync.totalDuration * fps));

  const blocks = alignedSb.blocks.map((b, idx) => {
    const isLast = idx === alignedSb.blocks.length - 1;
    const rawFrames = Math.max(15, Math.round((Number(b.duration_sec) || 2.0) * fps));
    const durationInFrames = isLast
      ? Math.max(15, totalTargetFrames - frameCursor)
      : rawFrames;
    const fromFrame = frameCursor;
    frameCursor += durationInFrames;

    const emp = b.emphasis || {};
    const hlSet = new Set((emp.highlight_words || []).map(normalizeToken).filter(Boolean));
    const wordTimings = Array.isArray(b.word_timings) ? b.word_timings : [];
    const bodyText = String((b.text_layers && (b.text_layers.body_text || b.text_layers.spoken_line)) || b.narration_excerpt || '').trim();
    const words = bodyText.split(/\s+/).filter(Boolean).slice(0, 18);

    let hlOrder = 0;
    let timingCursor = 0;
    const tokens = words.map((w) => {
      const norm = normalizeToken(w);
      const isHighlighted = Boolean(norm && hlSet.has(norm));
      let appearFrame = 0;
      let audioSynced = false;
      if (isHighlighted) {
        let hit = null;
        if (wordTimings.length && norm) {
          for (let k = timingCursor; k < wordTimings.length; k++) {
            if (wordTimings[k].norm === norm) {
              hit = wordTimings[k];
              timingCursor = k + 1;
              break;
            }
          }
          if (!hit) hit = wordTimings.find((wt) => wt.norm === norm) || null;
        }
        if (hit) {
          const sec = Math.max(0.05, Math.min((durationInFrames / fps) - 0.15, hit.localStart - 0.06));
          appearFrame = Math.round(sec * fps);
          audioSynced = true;
        } else {
          appearFrame = Math.round((0.18 + hlOrder * 0.22) * fps);
        }
        hlOrder++;
      }
      return { word: w, isHighlighted, appearFrame, audioSynced };
    });

    const resolvedEls = storyboardRenderer.resolveBlockIllustrations(b);
    const illustrations = resolvedEls.map((el) => ({
      motif: el._resolvedMotif || storyboardRenderer.classifyVisualMotif(el, b),
      position: String(el.position || 'center'),
      color: el.color || (b.layout && b.layout.accent_color) || theme.accent_color
    }));

    return {
      index: idx,
      fromFrame,
      durationInFrames,
      start_sec: b.start_sec,
      end_sec: b.end_sec,
      duration_sec: b.duration_sec,
      zone: (b.layout && b.layout.zone) || 'center',
      card_type: (b.layout && b.layout.card_type) || 'diagram_stage',
      accent_color: (b.layout && b.layout.accent_color) || theme.accent_color,
      card_color: (b.layout && b.layout.card_color) || theme.card_color,
      top_text: String((b.text_layers && b.text_layers.top_text) || '').trim().slice(0, 44),
      bottom_text: String((b.text_layers && b.text_layers.bottom_text) || '').trim().slice(0, 44),
      highlight_color: emp.highlight_color || '#FACC15',
      highlight_style: emp.style || 'pill_accent',
      tokens,
      illustrations
    };
  });

  const totalFrames = Math.max(fps, frameCursor);
  return {
    fps,
    totalFrames,
    totalDuration: Number((totalFrames / fps).toFixed(3)),
    theme,
    blocks,
    audioSync: alignedSb.audio_sync || null,
    alignedStoryboard: alignedSb
  };
}

function latestRemotionSourceMtime() {
  const dir = path.join(__dirname, 'remotion');
  let maxMtime = 0;
  try {
    for (const name of fs.readdirSync(dir)) {
      const st = fs.statSync(path.join(dir, name));
      if (st.mtimeMs > maxMtime) maxMtime = st.mtimeMs;
    }
  } catch {}
  return maxMtime;
}

async function ensureRemotionBundle(bundler) {
  const curMtime = latestRemotionSourceMtime();
  if (cachedBundle && fs.existsSync(cachedBundle) && cachedBundleMtime >= curMtime) {
    return cachedBundle;
  }
  const bundleLocation = await bundler.bundle({
    entryPoint: ENTRY_POINT,
    webpackOverride: (config) => config
  });
  cachedBundle = bundleLocation;
  cachedBundleMtime = curMtime;
  return bundleLocation;
}

/**
 * Remotion ile 1080x1920 30fps sessiz H.264 MP4 üretir (ElevenLabs/FFmpeg ses birleştirmeye hazır).
 */
async function renderRemotionStoryboard(opts) {
  const options = opts || {};
  const avail = checkRemotionAvailability();
  if (!avail.available) {
    throw new Error(avail.reason || 'Remotion paketleri kurulu değil.');
  }

  const built = buildRemotionProps(options.storyboard, {
    sceneAudio: options.sceneAudio,
    targetDuration: options.targetDuration,
    fps: options.fps || FPS
  });

  const dest = options.dest;
  if (!dest) throw new Error('Remotion çıktı dosya yolu (dest) gerekli.');
  fs.mkdirSync(path.dirname(dest), { recursive: true });

  const bundler = options.bundlerModule || require('@remotion/bundler');
  const rendererMod = options.rendererModule || require('@remotion/renderer');
  const serveUrl = await ensureRemotionBundle(bundler);
  const browserExecutable = options.browserExecutable || avail.browserExecutable || undefined;

  const inputProps = {
    fps: built.fps,
    totalFrames: built.totalFrames,
    theme: built.theme,
    blocks: built.blocks
  };

  const composition = await rendererMod.selectComposition({
    serveUrl,
    id: COMPOSITION_ID,
    inputProps,
    browserExecutable,
    timeoutInMilliseconds: 120000
  });

  await rendererMod.renderMedia({
    composition,
    serveUrl,
    codec: 'h264',
    pixelFormat: 'yuv420p',
    outputLocation: dest,
    inputProps,
    muted: true,
    browserExecutable,
    concurrency: Number(options.concurrency) || 2,
    timeoutInMilliseconds: 240000
  });

  if (!fs.existsSync(dest) || fs.statSync(dest).size < 1024) {
    throw new Error('Remotion geçerli MP4 çıktısı üretemedi.');
  }

  return {
    dest,
    engine: 'remotion',
    fps: built.fps,
    totalFrames: built.totalFrames,
    totalDuration: built.totalDuration,
    blocks: built.blocks.length,
    renderedBlocks: built.blocks.length,
    recoveredBlocks: 0,
    audioSync: built.audioSync,
    alignedStoryboard: built.alignedStoryboard
  };
}

/**
 * Tek bir sahne karesini Remotion `renderStill` ile JPG olarak üretir.
 */
async function renderRemotionStillJpg(opts) {
  const options = opts || {};
  const avail = checkRemotionAvailability();
  if (!avail.available) {
    throw new Error(avail.reason || 'Remotion paketleri kurulu değil.');
  }
  const built = buildRemotionProps(options.storyboard, {
    sceneAudio: options.sceneAudio,
    targetDuration: options.targetDuration,
    fps: options.fps || FPS
  });
  const dest = options.dest;
  fs.mkdirSync(path.dirname(dest), { recursive: true });

  const bundler = options.bundlerModule || require('@remotion/bundler');
  const rendererMod = options.rendererModule || require('@remotion/renderer');
  const serveUrl = await ensureRemotionBundle(bundler);
  const browserExecutable = options.browserExecutable || avail.browserExecutable || undefined;

  const inputProps = {
    fps: built.fps,
    totalFrames: built.totalFrames,
    theme: built.theme,
    blocks: built.blocks
  };
  const composition = await rendererMod.selectComposition({
    serveUrl,
    id: COMPOSITION_ID,
    inputProps,
    browserExecutable,
    timeoutInMilliseconds: 120000
  });
  const frame = Math.max(0, Math.min(built.totalFrames - 1, Math.round(Number(options.frame) || Math.floor(built.fps * 0.9))));
  await rendererMod.renderStill({
    composition,
    serveUrl,
    output: dest,
    frame,
    imageFormat: 'jpeg',
    jpegQuality: 90,
    inputProps,
    browserExecutable,
    timeoutInMilliseconds: 120000
  });
  return { dest, frame, engine: 'remotion' };
}

module.exports = {
  FPS,
  OUT_W,
  OUT_H,
  SAFE_ZONES,
  COMPOSITION_ID,
  ENTRY_POINT,
  REQUIRED_PACKAGES,
  detectBrowserExecutable,
  checkRemotionAvailability,
  buildRemotionProps,
  renderRemotionStoryboard,
  renderRemotionStillJpg
};
