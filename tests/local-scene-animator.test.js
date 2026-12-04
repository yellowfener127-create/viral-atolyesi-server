const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const anim = require('../local-scene-animator');
const variation = require('../documentary-variation');

test('render mode normalization defaults safely to kenburns and recognizes animated mode', () => {
  assert.equal(anim.normalizeRenderMode(''), 'kenburns');
  assert.equal(anim.normalizeRenderMode(undefined), 'kenburns');
  assert.equal(anim.normalizeRenderMode('kenburns'), 'kenburns');
  assert.equal(anim.normalizeRenderMode('animated'), 'animated');
  assert.equal(anim.normalizeRenderMode('local_animated'), 'animated');
  assert.equal(anim.normalizeRenderMode('yerel_animasyon'), 'animated');
});

test('animation plan never repeats consecutive archetypes and adapts to scene concepts', () => {
  const sampleShots = [
    { narration: 'Myth vs fact: goldfish forget in three seconds.' },
    { narration: 'Actually, reality proves they remember cues for months.' },
    { narration: 'In 1991 engineers added a tiny hole at the cap tip.' },
    { narration: 'Notice that hidden detail when you look closely.' },
    { narration: 'Calm sleep lets the mind drift and refresh naturally.' },
    { narration: 'One small shift changes the entire outcome.' }
  ];
  for (let run = 0; run < 25; run++) {
    const plan = anim.buildAnimationPlan(sampleShots, { seed: `LOCAL_${run}`, channel: 'therapy' });
    assert.equal(plan.mode, 'animated');
    assert.equal(plan.scenes.length, sampleShots.length);
    for (let i = 1; i < plan.scenes.length; i++) {
      assert.notEqual(
        plan.scenes[i].archetype,
        plan.scenes[i - 1].archetype,
        `adjacent scenes ${i - 1} and ${i} repeated archetype ${plan.scenes[i].archetype}`
      );
    }
    const unique = new Set(plan.scenes.map((s) => s.archetype));
    assert.ok(unique.size >= 3, 'multi-scene animated plan should use diverse archetypes');
  }
});

test('pure-Node PNG generator creates valid RGBA overlay assets without external APIs', () => {
  const palette = anim.paletteForChannel('chaos');
  const pngSig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  const sweep = anim.buildLightSweepPng(palette);
  const orb = anim.buildSpotlightOrbPng(palette);
  const bar = anim.buildProgressStripPng(palette);
  const hud = anim.buildHudOverlayPng(palette, 'spotlight_focus', 2, 5);

  [sweep, orb, bar, hud].forEach((buf) => {
    assert.ok(Buffer.isBuffer(buf) && buf.length > 100);
    assert.deepEqual(buf.subarray(0, 8), pngSig, 'valid PNG header');
  });
});

test('local animated scene renders valid 1080x1920 30fps silent mp4 cleanly via local FFmpeg', async () => {
  const check = spawnSync('ffmpeg', ['-version'], { windowsHide: true });
  if (check.status !== 0) return;

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'local-anim-test-'));
  try {
    const sampleImg = path.join(tmp, 'shot_0.jpg');
    const outMp4 = path.join(tmp, 'shot_0.mp4');
    const gen = spawnSync('ffmpeg', [
      '-y', '-f', 'lavfi', '-i', 'testsrc2=size=1080x1920:duration=0.1',
      '-frames:v', '1', sampleImg
    ], { windowsHide: true });
    assert.equal(gen.status, 0);

    await anim.renderAnimatedScene({
      workDir: tmp,
      image: sampleImg,
      dest: outMp4,
      duration: 1.2,
      archetype: 'split_contrast',
      direction: 1,
      channel: 'therapy',
      sceneIndex: 1,
      totalScenes: 5,
      runFfmpeg: async (args) => {
        const res = spawnSync('ffmpeg', args, { windowsHide: true });
        if (res.status !== 0) {
          throw new Error(res.stderr.toString().slice(-400));
        }
      }
    });

    assert.equal(fs.existsSync(outMp4), true);
    const probe = spawnSync('ffprobe', [
      '-v', 'error',
      '-show_entries', 'format=duration:stream=codec_type,width,height,avg_frame_rate',
      '-of', 'json',
      outMp4
    ], { windowsHide: true, encoding: 'utf8' });
    const info = JSON.parse(probe.stdout);
    const video = info.streams.find((s) => s.codec_type === 'video');
    const audio = info.streams.find((s) => s.codec_type === 'audio');
    assert.equal(video.width, 1080);
    assert.equal(video.height, 1920);
    assert.equal(video.avg_frame_rate, '30/1');
    assert.equal(Boolean(audio), false, 'animated scene clip must have no audio track');
    assert.ok(Math.abs(Number(info.format.duration) - 1.2) < 0.15);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('UI exposes synced render mode selector and variation summary reports animated mode cleanly', () => {
  const pub = fs.readFileSync(path.join(__dirname, '..', 'public', 'index.html'), 'utf8');
  const root = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  assert.equal(pub, root, 'public/index.html and index.html must stay synced');
  assert.match(pub, /data-rm-opt="kenburns"/);
  assert.match(pub, /data-rm-opt="animated"/);
  assert.match(pub, /Yerel Animasyonlu · Ücretsiz/);
  assert.match(pub, /render_mode:/);

  const basePlan = variation.buildVariationPlan(5, 'ANIM9988');
  basePlan.render_mode = 'animated';
  basePlan.animated_summary = 'Dinamik Kanca Açılışı → Paralaks Katman Kayması';
  const summary = variation.summarizeVariation(basePlan);
  assert.equal(summary.render_mode, 'animated');
  assert.match(summary.summary, /Yerel Animasyon/);
  assert.equal(summary.animated_summary, basePlan.animated_summary);
});
