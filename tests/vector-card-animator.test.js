const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const anim = require('../local-scene-animator');
const vec = require('../vector-card-animator');
const variation = require('../documentary-variation');

test('render mode normalization recognizes vector_card without altering kenburns or animated', () => {
  assert.equal(anim.normalizeRenderMode(''), 'kenburns');
  assert.equal(anim.normalizeRenderMode('animated'), 'animated');
  assert.equal(anim.normalizeRenderMode('vector_card'), 'vector_card');
  assert.equal(anim.normalizeRenderMode('vector'), 'vector_card');
  assert.equal(anim.normalizeRenderMode('vektor_kart'), 'vector_card');
  assert.ok(anim.RENDER_MODES.includes('vector_card'));
});

test('vector plan diversifies card types and character poses without consecutive repeats and tracks continuous progress', () => {
  const shots = [
    { narration: 'Why do people agree faster when you add one simple word?' },
    { narration: 'Myth vs fact: goldfish actually remember cues for months instead of seconds.' },
    { narration: 'In 1991 adding because lifted agreement from 60 percent to 93 percent.' },
    { narration: 'Notice how calm pauses reveal what someone truly thinks.' },
    { narration: 'One clear framing change transforms everyday conversations.' }
  ];
  const plan = vec.buildVectorPlan(shots, { seed: 'VEC12345', channel: 'chaos' });
  assert.equal(plan.mode, 'vector_card');
  assert.equal(plan.scenes.length, 5);
  assert.equal(plan.scenes[0].cardType, 'speech_bubble');
  assert.equal(plan.scenes[1].cardType, 'comparison_card');
  assert.equal(plan.scenes[2].cardType, 'ranking_card');
  assert.equal(plan.scenes[0].progressStart, 0);
  assert.equal(plan.scenes[4].progressEnd, 1);

  for (let i = 1; i < plan.scenes.length; i++) {
    assert.notEqual(plan.scenes[i].cardType, plan.scenes[i - 1].cardType, 'adjacent scenes must not repeat card type');
    assert.notEqual(plan.scenes[i].pose, plan.scenes[i - 1].pose, 'adjacent scenes must not repeat character pose');
    assert.ok(plan.scenes[i].progressStart >= plan.scenes[i - 1].progressStart);
  }
});

test('vector PNG & SVG generators produce valid assets for all themes, poses, and card layouts', () => {
  const pngSig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  for (const ch of ['therapy', 'chaos', 'epoch']) {
    const theme = vec.themeForChannel(ch);
    const bg = vec.buildBackdropPng(theme, 1, 5);
    const bar = vec.buildProgressFillPng(theme);
    assert.deepEqual(bg.subarray(0, 8), pngSig);
    assert.deepEqual(bar.subarray(0, 8), pngSig);
    for (const pose of vec.CHARACTER_POSES) {
      const charBuf = vec.buildCharacterPng(theme, pose);
      assert.deepEqual(charBuf.subarray(0, 8), pngSig);
    }
    for (const cardType of vec.CARD_TYPE_IDS) {
      const cardBuf = vec.buildCardPng(theme, { cardType, barValues: [55, 76, 92] });
      const badgeBuf = vec.buildBadgePng(theme, cardType);
      assert.deepEqual(cardBuf.subarray(0, 8), pngSig);
      assert.deepEqual(badgeBuf.subarray(0, 8), pngSig);
    }
  }

  const svg = vec.buildSceneSvg(vec.themeForChannel('therapy'), {
    badgeText: 'VERIFIED FACT',
    headline: 'Goldfish remember learned cues for months.'
  }, 2, 5);
  assert.match(svg, /^<svg /);
  assert.match(svg, /viewBox="0 0 1080 1920"/);
  assert.match(svg, /VERIFIED FACT/);
});

test('vector card scene renders valid 1080x1920 30fps silent mp4 and still jpg locally via FFmpeg', async () => {
  const check = spawnSync('ffmpeg', ['-version'], { windowsHide: true });
  if (check.status !== 0) return;

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vec-card-test-'));
  try {
    const plan = vec.buildVectorPlan([
      { narration: 'Myth vs fact: humans use virtually their entire brain every day.' }
    ], { seed: 'VEC_RUN', channel: 'therapy' });
    const spec = plan.scenes[0];
    const stillJpg = path.join(tmp, 'shot_0.jpg');
    const outMp4 = path.join(tmp, 'shot_0.mp4');

    const runFfmpeg = async (args) => {
      const r = spawnSync('ffmpeg', args, { windowsHide: true });
      if (r.status !== 0) throw new Error(r.stderr.toString().slice(-400));
    };

    const stillRes = await vec.renderVectorStillJpg({
      workDir: tmp,
      dest: stillJpg,
      spec,
      channel: 'therapy',
      sceneIndex: 0,
      totalScenes: 5,
      runFfmpeg
    });
    assert.equal(fs.existsSync(stillJpg), true);
    assert.ok(fs.statSync(stillJpg).size > 10000);
    assert.equal(fs.existsSync(stillRes.svgFile), true);

    await vec.renderVectorScene({
      workDir: tmp,
      dest: outMp4,
      duration: 1.2,
      spec,
      channel: 'therapy',
      sceneIndex: 0,
      totalScenes: 5,
      runFfmpeg
    });
    assert.equal(fs.existsSync(outMp4), true);

    const probe = spawnSync('ffprobe', [
      '-v', 'error',
      '-show_entries', 'format=duration:stream=codec_type,width,height,avg_frame_rate',
      '-of', 'json',
      outMp4
    ], { windowsHide: true, encoding: 'utf8' });
    const info = JSON.parse(probe.stdout);
    const v = info.streams.find((s) => s.codec_type === 'video');
    const a = info.streams.find((s) => s.codec_type === 'audio');
    assert.equal(v.width, 1080);
    assert.equal(v.height, 1920);
    assert.equal(v.avg_frame_rate, '30/1');
    assert.equal(Boolean(a), false, 'vector scene segment must be silent (-an)');
    assert.ok(Math.abs(Number(info.format.duration) - 1.2) < 0.15);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('UI exposes vector_card mode option in all 4 production panels and variation summary labels it cleanly', () => {
  const pub = fs.readFileSync(path.join(__dirname, '..', 'public', 'index.html'), 'utf8');
  const root = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  assert.equal(pub, root, 'public/index.html and index.html must stay synced');
  const kenBtns = pub.match(/data-rm-opt="kenburns"/g) || [];
  const remBtns = pub.match(/data-rm-opt="remotion"/g) || [];
  assert.equal(kenBtns.length, 4, 'all 4 production panels offer Standart (Ken Burns)');
  assert.equal(remBtns.length, 4, 'all 4 production panels offer Remotion (React/SVG)');

  const basePlan = variation.buildVariationPlan(5, 'VEC777');
  basePlan.render_mode = 'vector_card';
  basePlan.animated_summary = 'Konuşma Balonu (curious) → Karşılaştırma Kartı (surprised)';
  const summary = variation.summarizeVariation(basePlan);
  assert.equal(summary.render_mode, 'vector_card');
  assert.match(summary.summary, /Vektör Kart & Karakter/);
});
