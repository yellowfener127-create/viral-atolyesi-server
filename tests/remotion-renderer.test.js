'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const remotionRenderer = require('../remotion-renderer');
const animator = require('../local-scene-animator');
const variation = require('../documentary-variation');
const docRun = require('../documentary-run');

test('render_mode supports remotion cleanly without altering existing modes and keeps green-screen intro off', () => {
  assert.ok(animator.RENDER_MODES.includes('remotion'));
  assert.equal(animator.normalizeRenderMode('remotion'), 'remotion');
  assert.equal(animator.normalizeRenderMode('REMOTION'), 'remotion');
  assert.equal(animator.normalizeRenderMode('remotion_react'), 'remotion');
  assert.equal(animator.normalizeRenderMode('storyboard_anim'), 'storyboard_anim');
  assert.equal(animator.normalizeRenderMode('kenburns'), 'kenburns');

  const plan = variation.buildVariationPlan(5, 'CAFE1234');
  plan.render_mode = 'remotion';
  const summary = variation.summarizeVariation(plan);
  assert.equal(summary.render_mode, 'remotion');
  assert.match(summary.summary, /Remotion/i);

  assert.equal(docRun.shouldAttachGreenScreenIntro({ renderMode: 'remotion' }), false);
});

test('Remotion workspace files, packages, and npm scripts are properly configured', () => {
  const avail = remotionRenderer.checkRemotionAvailability();
  assert.equal(avail.available, true, `expected Remotion available, got reason: ${avail.reason}`);
  assert.deepEqual(avail.missingPackages, []);
  assert.ok(fs.existsSync(path.join(__dirname, '..', 'remotion', 'index.js')));
  assert.ok(fs.existsSync(path.join(__dirname, '..', 'remotion', 'Root.jsx')));
  assert.ok(fs.existsSync(path.join(__dirname, '..', 'remotion', 'StoryboardVideo.jsx')));
  assert.ok(fs.existsSync(path.join(__dirname, '..', 'remotion', 'VectorIllustrations.jsx')));
  assert.ok(fs.existsSync(path.join(__dirname, '..', 'remotion', 'cli.js')));

  const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'package.json'), 'utf8'));
  assert.ok(pkg.dependencies && pkg.dependencies.remotion);
  assert.ok(pkg.dependencies && pkg.dependencies['@remotion/bundler']);
  assert.ok(pkg.dependencies && pkg.dependencies['@remotion/renderer']);
  assert.ok(pkg.dependencies && pkg.dependencies.react);
  assert.ok(pkg.scripts && pkg.scripts['remotion:check']);
  assert.ok(pkg.scripts && pkg.scripts['remotion:render']);
});

test('buildRemotionProps aligns blocks and word highlights frame-accurately to ElevenLabs sceneAudio', () => {
  const storyboard = {
    topic: 'Bal Neden Bozulmaz?',
    channel: 'therapy',
    visual_theme: { bg_color: '#FFFDF5', accent_color: '#D97706', secondary_color: '#10B981' },
    blocks: [
      {
        index: 0,
        duration_sec: 3,
        layout: { zone: 'center', card_type: 'diagram_stage', accent_color: '#D97706' },
        text_layers: {
          top_text: 'BAL VE ARILAR',
          body_text: 'Arılar nektardaki suyu uçurup koruma kalkanı kurar.',
          bottom_text: 'Doğal koruma'
        },
        emphasis: { highlight_words: ['arılar', 'koruma'], highlight_color: '#FACC15' },
        elements: [{ kind: 'object', name: 'uçan arı ve bal kavanozu', position: 'left' }]
      },
      {
        index: 1,
        duration_sec: 3,
        layout: { zone: 'top', card_type: 'insight_card', accent_color: '#2563EB' },
        text_layers: {
          top_text: 'PETEK',
          body_text: 'Altıgen petek en yüksek verimi verir.',
          bottom_text: 'Doğanın matematiği'
        },
        emphasis: { highlight_words: ['altıgen'], highlight_color: '#FACC15' },
        elements: []
      }
    ]
  };

  // Uneven ElevenLabs narration: 3.4s + 2.6s = 6.0s -> 180 frames at 30fps
  const sceneAudio = [
    {
      duration: 3.4,
      words: [
        { word: 'Arılar', start: 0.2, end: 0.6 },
        { word: 'nektardaki', start: 0.7, end: 1.2 },
        { word: 'suyu', start: 1.3, end: 1.7 },
        { word: 'uçurup', start: 1.8, end: 2.2 },
        { word: 'koruma', start: 2.5, end: 2.9 },
        { word: 'kalkanı', start: 2.95, end: 3.2 },
        { word: 'kurar.', start: 3.22, end: 3.4 }
      ]
    },
    {
      duration: 2.6,
      words: [
        { word: 'Altıgen', start: 0.4, end: 0.9 },
        { word: 'petek', start: 1.0, end: 1.4 },
        { word: 'en', start: 1.45, end: 1.6 },
        { word: 'yüksek', start: 1.65, end: 2.0 },
        { word: 'verimi', start: 2.05, end: 2.35 },
        { word: 'verir.', start: 2.38, end: 2.6 }
      ]
    }
  ];

  const built = remotionRenderer.buildRemotionProps(storyboard, { sceneAudio, fps: 30 });
  assert.equal(built.fps, 30);
  assert.equal(built.totalFrames, 180);
  assert.equal(built.totalDuration, 6.0);
  assert.equal(built.blocks.length, 2);
  assert.equal(built.blocks[0].fromFrame, 0);
  assert.equal(built.blocks[0].durationInFrames, 102); // 3.4 * 30
  assert.equal(built.blocks[1].fromFrame, 102);
  assert.equal(built.blocks[1].durationInFrames, 78);  // 2.6 * 30

  // Word highlights synced to exact spoken frames
  const koruma = built.blocks[0].tokens.find((t) => t.word.toLowerCase().includes('koruma'));
  assert.ok(koruma && koruma.isHighlighted && koruma.audioSynced);
  assert.equal(koruma.appearFrame, Math.round((2.5 - 0.06) * 30));

  // Empty elements[] on block 1 auto-resolved to honeycomb SVG motif
  assert.ok(built.blocks[1].illustrations.length >= 1);
  assert.equal(built.blocks[1].illustrations[0].motif, 'honeycomb');
});

test('Remotion SAFE_ZONES strictly prevent overlap with fixed hook, subtitles, bottom label, and platform UI', () => {
  const z = remotionRenderer.SAFE_ZONES;
  assert.ok(z.hookBanner.yMax < z.stepBar.yMin);
  assert.ok(z.stepBar.yMax < z.bodyText.yMin);
  assert.ok(z.bodyText.yMax < z.cardStage.yMin);
  assert.ok(z.cardStage.yMax < z.subtitleCorridor.yMin);
  assert.ok(z.subtitleCorridor.yMax < z.bottomLabel.yMin);
  assert.ok(z.bottomLabel.yMax < z.progressBar.yMin);
  assert.ok(z.rightMargin >= 120, 'right platform button safe margin');
  assert.ok(z.bottomMargin >= 450, 'bottom platform UI safe margin');
});

test('Remotion render error surfaces cleanly for safe fallback without breaking callers', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'va-remotion-err-'));
  try {
    const dest = path.join(tmpDir, 'out.mp4');
    await assert.rejects(
      () => remotionRenderer.renderRemotionStoryboard({
        storyboard: { blocks: [{ index: 0, duration_sec: 2, text_layers: { body_text: 'Test' } }] },
        dest,
        bundlerModule: { bundle: async () => { throw new Error('Simulated Remotion bundle error'); } },
        rendererModule: {}
      }),
      /Simulated Remotion bundle error/
    );
    assert.equal(fs.existsSync(dest), false);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Studio UI and backend routes wire Remotion mode and safe fallback cleanly', () => {
  const pubHtml = fs.readFileSync(path.join(__dirname, '..', 'public', 'index.html'), 'utf8');
  const rootHtml = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  assert.equal(pubHtml, rootHtml, 'public/index.html and index.html synced');

  const remBtns = pubHtml.match(/data-rm-opt="remotion"/g) || [];
  assert.equal(remBtns.length, 4, 'exact 4 remotion mode buttons (1 per production panel)');
  assert.ok(pubHtml.includes('/api/render-remotion'), 'preview box supports /api/render-remotion');

  const serverSrc = fs.readFileSync(path.join(__dirname, '..', 'local-downloader.js'), 'utf8');
  assert.ok(serverSrc.includes("app.get('/api/remotion/status'"), '/api/remotion/status route registered');
  assert.ok(serverSrc.includes("app.post('/api/render-remotion'"), '/api/render-remotion route registered');
  assert.ok(serverSrc.includes("engine = 'storyboard_fallback'"), '/api/render-remotion falls back safely');

  const docRunSrc = fs.readFileSync(path.join(__dirname, '..', 'documentary-run.js'), 'utf8');
  assert.ok(docRunSrc.includes('remotionRenderer.renderRemotionStoryboard'), 'documentary-run invokes Remotion when selected');
  assert.ok(docRunSrc.includes('remotion_fallback_reason'), 'documentary-run records fallback cleanly');
  assert.ok(docRunSrc.includes('effectiveDurationRange'), 'intro-free renders adjust QC min duration for short reels');

  const scripts = [...pubHtml.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  for (const m of scripts) {
    assert.doesNotThrow(() => new Function(m[1]), 'inline script parses cleanly');
  }
});
