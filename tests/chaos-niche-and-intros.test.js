const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const intro = require('../therapy-intro');
const variation = require('../documentary-variation');
const factory = require('../documentary-factory');
const story = require('../documentary-story');
const { loadDocConfig } = require('../documentary-config');

test('chaos and epoch intro directories exist beside therapy-intro and skip cleanly when empty', () => {
  assert.equal(path.basename(intro.INTRO_DIR), 'therapy-intro');
  assert.equal(path.basename(intro.CHAOS_INTRO_DIR), 'chaos-intro');
  assert.equal(path.basename(intro.EPOCH_INTRO_DIR), 'epoch-intro');
  assert.equal(fs.existsSync(intro.CHAOS_INTRO_DIR), true);
  assert.equal(fs.existsSync(intro.EPOCH_INTRO_DIR), true);
  assert.equal(intro.introDirFor('chaos'), intro.CHAOS_INTRO_DIR);
  assert.equal(intro.introDirFor('epoch'), intro.EPOCH_INTRO_DIR);
  assert.equal(intro.introDirFor('therapy'), intro.INTRO_DIR);

  const emptyDir = fs.mkdtempSync(path.join(os.tmpdir(), 'empty-intro-'));
  try {
    assert.equal(intro.hasChannelIntro('chaos', emptyDir), false);
    assert.equal(intro.hasChannelIntro('epoch', emptyDir), false);
    assert.equal(intro.pickChannelIntro('chaos', { dir: emptyDir, stateFile: null }), '');
    assert.equal(intro.pickChannelIntro('epoch', { dir: emptyDir, stateFile: null }), '');
  } finally {
    fs.rmSync(emptyDir, { recursive: true, force: true });
  }
});

test('chaos and epoch intro pools auto-detect videos and pick randomly without consecutive repeats independently of therapy', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'channel-intros-'));
  const chaosDir = path.join(root, 'chaos');
  const epochDir = path.join(root, 'epoch');
  const therapyDir = path.join(root, 'therapy');
  fs.mkdirSync(chaosDir, { recursive: true });
  fs.mkdirSync(epochDir, { recursive: true });
  fs.mkdirSync(therapyDir, { recursive: true });
  const chaosState = path.join(root, 'chaos_last.json');
  const epochState = path.join(root, 'epoch_last.json');
  const therapyState = path.join(root, 'therapy_last.json');
  try {
    ['c1.mp4', 'c2.mov', 'c3.webm', 'notes.txt'].forEach((n) => fs.writeFileSync(path.join(chaosDir, n), 'stub'));
    ['e1.mp4', 'e2.mp4', 'e3.mp4', 'e4.mp4'].forEach((n) => fs.writeFileSync(path.join(epochDir, n), 'stub'));
    ['t1.mp4', 't2.mp4', 't3.mp4'].forEach((n) => fs.writeFileSync(path.join(therapyDir, n), 'stub'));

    assert.equal(intro.listChannelVideos('chaos', chaosDir).length, 3);
    assert.equal(intro.listChannelVideos('epoch', epochDir).length, 4);
    assert.equal(intro.hasChannelIntro('chaos', chaosDir), true);
    assert.equal(intro.hasChannelIntro('epoch', epochDir), true);

    const seenChaos = new Set();
    let prevChaos = '';
    for (let i = 0; i < 20; i++) {
      const picked = intro.pickChannelIntro('chaos', { dir: chaosDir, stateFile: chaosState });
      assert.ok(picked.startsWith(chaosDir));
      assert.notEqual(picked, prevChaos, 'consecutive chaos intros must not repeat');
      prevChaos = picked;
      seenChaos.add(path.basename(picked));
    }
    assert.ok(seenChaos.size >= 2);

    const seenEpoch = new Set();
    let prevEpoch = '';
    for (let i = 0; i < 20; i++) {
      const picked = intro.pickChannelIntro('epoch', { dir: epochDir, stateFile: epochState });
      assert.ok(picked.startsWith(epochDir));
      assert.notEqual(picked, prevEpoch, 'consecutive epoch intros must not repeat');
      prevEpoch = picked;
      seenEpoch.add(path.basename(picked));
    }
    assert.ok(seenEpoch.size >= 3);

    // Ensure therapy state file is completely separate and unaffected
    const t1 = intro.pickChannelIntro('therapy', { dir: therapyDir, stateFile: therapyState });
    const t2 = intro.pickChannelIntro('therapy', { dir: therapyDir, stateFile: therapyState });
    assert.notEqual(t1, t2);
    assert.ok(fs.existsSync(chaosState));
    assert.ok(fs.existsSync(epochState));
    assert.ok(fs.existsSync(therapyState));
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('keyCover composites cover onto zooming green-screen intro and strips all intro audio tracks', async () => {
  const probeCheck = spawnSync('ffmpeg', ['-version'], { windowsHide: true });
  if (probeCheck.status !== 0) return;

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'intro-key-test-'));
  try {
    const sampleIntro = path.join(tmp, 'green_zoom_with_audio.mp4');
    const coverImg = path.join(tmp, 'cover.jpg');
    const keyedOut = path.join(tmp, 'keyed.mp4');

    // Generate a 1.2s green-screen intro WITH an audible sine wave track (to verify muting)
    const genIntro = spawnSync('ffmpeg', [
      '-y',
      '-f', 'lavfi', '-i', 'color=c=0x222222:s=360x640:d=1.2:r=30',
      '-f', 'lavfi', '-i', 'color=c=0x00FF00:s=220x360:d=1.2:r=30',
      '-f', 'lavfi', '-i', 'sine=frequency=440:duration=1.2',
      '-filter_complex', '[0:v][1:v]overlay=(W-w)/2:(H-h)/2[v]',
      '-map', '[v]', '-map', '2:a',
      '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac',
      sampleIntro
    ], { windowsHide: true });
    assert.equal(genIntro.status, 0);

    // Generate a solid blue cover image
    const genCover = spawnSync('ffmpeg', [
      '-y', '-f', 'lavfi', '-i', 'color=c=0x1E64DC:s=360x640:d=0.1',
      '-frames:v', '1', coverImg
    ], { windowsHide: true });
    assert.equal(genCover.status, 0);

    await intro.keyCover({
      ffmpeg: 'ffmpeg',
      intro: sampleIntro,
      cover: coverImg,
      dest: keyedOut,
      width: 180,
      height: 320
    });
    assert.equal(fs.existsSync(keyedOut), true);

    // Verify zero audio streams in keyed output
    const probed = spawnSync('ffprobe', [
      '-v', 'error', '-select_streams', 'a', '-show_entries', 'stream=index', '-of', 'csv=p=0', keyedOut
    ], { windowsHide: true, encoding: 'utf8' });
    assert.equal(String(probed.stdout || '').trim(), '', 'keyed intro output must have zero audio streams');

    // Verify joinArgs also explicitly passes -an so no intro audio can leak
    const join = intro.joinArgs(keyedOut, 'story.mp4', 'merged.mp4', 3.0);
    assert.ok(join.includes('-an'));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('chaos niche uses bright legible communication style, 18-19s pacing, and language/persuasion prompts', () => {
  const chaosLock = factory.styleLockFor('chaos');
  assert.match(chaosLock, /clean bright informative/i);
  assert.match(chaosLock, /cinematic documentary photograph/i);
  assert.match(chaosLock, /no watermark/i);
  assert.equal(/horror|dark|gloomy/i.test(chaosLock), false);

  const chaosConfig = loadDocConfig({});
  assert.ok(chaosConfig.duration_range.chaos[0] <= 18, 'chaos QC duration range allows 18-19s videos');
  assert.deepEqual(chaosConfig.duration_range.epoch, [24, 70]);

  const v = variation.pickChaosVariation({ remember: false, seed: 'CH12AB34' });
  const planPrompt = factory.chaosNichePlanPrompt('Why adding "because" persuades faster', 'English', '', v);
  assert.match(planPrompt, /Language, Words & Communication Secrets/i);
  assert.match(planPrompt, /18 to 19 second/i);
  assert.match(planPrompt, /first 2 seconds/i);
  assert.match(planPrompt, /bright, clean, legible/i);
  assert.match(planPrompt, /#CH12AB34/);

  const shotPrompt = story.chaosMomentShotPrompt('Adding one word because doubles agreement.', 9, [], v);
  assert.match(shotPrompt, /Language, Words & Communication Secrets/i);
  assert.match(shotPrompt, /NEVER dark horror/i);
  assert.match(shotPrompt, /NO watermarks/i);
  assert.match(shotPrompt, /#CH12AB34/);

  const cover = intro.coverPrompt('Why the word nice once meant foolish.', 'chaos');
  assert.match(cover, /bright, legible/i);
  assert.match(cover, /language, word-meaning, persuasion/i);
  assert.match(cover, /No text/);

  const reelPlan = factory.planFromReelScenes([
    { narration: 'Swapping but for and quietly disarms defensive listeners.' }
  ], 'chaos');
  assert.equal(reelPlan.music_mood, 'science');
  assert.match(reelPlan.scenes[0].image_prompt, /bright, legible/i);
  assert.equal(/No blood/i.test(reelPlan.scenes[0].image_prompt), false);
});

test('chaos automatic variation engine diversifies seed, sub-niche, opening pattern, and visual treatment without consecutive repeats', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'chaos-var-'));
  const historyFile = path.join(tmp, 'history.json');
  try {
    let prev = null;
    const seenSubniches = new Set();
    const seenOpenings = new Set();
    const seenVisuals = new Set();
    for (let i = 0; i < 12; i++) {
      const current = variation.pickChaosVariation({ historyFile });
      variation.rememberChaosOpening(`Opening hook number ${i} about a hidden word cue.`, {
        historyFile,
        seed: current.seed
      });
      if (prev) {
        assert.notEqual(current.seed, prev.seed);
        assert.notEqual(current.subniche.id, prev.subniche.id, 'consecutive chaos runs must switch sub-niche');
        assert.notEqual(current.openingPattern.id, prev.openingPattern.id, 'consecutive chaos runs must switch opening pattern');
        assert.notEqual(current.visualTreatment.id, prev.visualTreatment.id, 'consecutive chaos runs must switch visual treatment');
        assert.ok(current.avoidOpenings.length >= 1, 'recent openings are fed into anti-repeat directive');
      }
      seenSubniches.add(current.subniche.id);
      seenOpenings.add(current.openingPattern.id);
      seenVisuals.add(current.visualTreatment.id);
      prev = current;
    }
    assert.ok(seenSubniches.size >= 3);
    assert.ok(seenOpenings.size >= 4);
    assert.ok(seenVisuals.size >= 3);

    const t1 = variation.pickChaosTopic({ lang: 'tr', seed: 'SEED1' });
    const t2 = variation.pickChaosTopic({ lang: 'tr', avoid: t1.topic, seed: 'SEED1' });
    assert.ok(t1.topic.length > 10);
    assert.notEqual(t1.topic, t2.topic);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('chaos daily UI mirrors therapy daily flow with 24 language & communication secrets and stays synced', () => {
  const pub = fs.readFileSync(path.join(__dirname, '..', 'public', 'index.html'), 'utf8');
  const root = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  assert.equal(pub, root, 'public/index.html and index.html must stay byte-for-byte synced');

  assert.match(pub, /onclick="openChaosDailyFact\(\)"/);
  assert.match(pub, /02 · CHAOS LAB/);
  assert.match(pub, /Dil, Kelime &amp; İletişim Sırları/);
  assert.equal(pub.includes('<strong>Kendi hikâyen</strong>'), false);

  const neededIds = [
    'chaosDailyCard', 'chaosDailyBody', 'cfStats', 'cfToggleBtn',
    'cfNarrationLang', 'cfHideUsed', 'cfManualTopic', 'cfBuildBtn',
    'cfSaveCustomBtn', 'cfQuickVoiceBtn', 'cfQuickProduceBtn',
    'cfActiveBox', 'cfActiveCat', 'cfActiveTitle', 'cfActiveText',
    'cfActiveUsedPill', 'cfActiveMarkBtn', 'cfCatBar', 'cfPoolList', 'cfStatusMsg'
  ];
  for (const id of neededIds) {
    assert.ok(pub.includes(`id="${id}"`), `Missing DOM id: ${id}`);
  }

  const script = pub.match(/<script[^>]*>([\s\S]*?)<\/script>/i)[1];
  assert.doesNotThrow(() => new Function(script), 'Inline JS syntax must compile cleanly');

  const start = script.indexOf('const CHAOS_DAILY_FACTS = [');
  const end = script.indexOf('const CHAOS_DAILY_GEMINI_SYSTEM = [');
  assert.ok(start > 0 && end > start);
  const facts = new Function(script.slice(start, end) + '; return CHAOS_DAILY_FACTS;')();
  assert.equal(facts.length, 24);
  const ids = new Set();
  const cats = new Set();
  for (const f of facts) {
    assert.ok(f.id && !ids.has(f.id), `Duplicate or missing id: ${f.id}`);
    ids.add(f.id);
    cats.add(f.category);
    assert.ok(f.title && f.fact && f.opening && f.hook && f.caption, `Missing fields in ${f.id}`);
    assert.ok(f.hook.length <= 53, `Hook > 53 chars in ${f.id}: ${f.hook.length}`);
    assert.equal(f.scenes_tr.length, 5, `scenes_tr != 5 in ${f.id}`);
    assert.equal(f.scenes_en.length, 5, `scenes_en != 5 in ${f.id}`);
    assert.equal(f.image_prompts.length, 5, `image_prompts != 5 in ${f.id}`);
    for (const p of f.image_prompts) {
      assert.match(p, /zero text|no readable text/i);
      assert.match(p, /no watermark/i);
    }
  }
  assert.deepEqual([...cats].sort(), ['Anlam Kaymaları', 'Gizli Dinamikler', 'Konuşma İpuçları', 'İkna & Yanılgı']);

  const fbStart = script.indexOf('function buildLocalChaosFiveScenes(');
  const fbEnd = script.indexOf('function applyChaosFiveScenes(');
  const buildLocal = new Function(script.slice(fbStart, fbEnd) + '; return buildLocalChaosFiveScenes;')();
  const sample = buildLocal('Bir konuşmada iki saniye susmak karşı tarafı nasıl açar?');
  assert.equal(sample.scenes_tr.length, 5);
  assert.equal(sample.scenes_en.length, 5);
  assert.equal(sample.image_prompts.length, 5);
});
