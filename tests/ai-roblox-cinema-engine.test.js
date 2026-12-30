'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const cp = require('node:child_process');

const planner = require('../ai-roblox-cinema-planner');
const imageRouter = require('../ai-free-image-router');
const cinemaScore = require('../cinematic-score-engine');
const cinemaEngine = require('../ai-roblox-cinema-engine');

const TEMEL_SCENES = [
  { text: 'Temel ile Dursun uzun bir uçak yolculuğunda yan yana koltukta keyifle çay beklerler.', durationSec: 5.67 },
  { text: 'Aniden hoparlörden kaptan anons eder: Birinci motorumuz durdu, bir saat geç ineceğiz.', durationSec: 6.05 },
  { text: 'Yarım saat sonra ikinci anons gelir: İkinci motor da durdu, iki saat rötarımız var.', durationSec: 5.68 },
  { text: 'Dursun panikle koltuğa yapışıp terlemeye başlar ama Temel gayet sakindir.', durationSec: 4.67 },
  { text: 'Üçüncü motor da durunca kaptan üç saat geç ineceğiz diye duyurur.', durationSec: 3.96 },
  { text: 'Temel kaşlarını çatıp pencereden dışarı bakar ve Dursun’a doğru eğilir.', durationSec: 4.47 },
  { text: 'İnşallah dördüncü motor da durmaz der, yoksa sabaha kadar burada havada asılı kalacağız.', durationSec: 5.73 },
  { text: 'Dursun gözlerini kocaman açıp elini alnına vururken bütün kabin gülmekten kırılır.', durationSec: 5.82 }
];

test('multi-shot planner expands 8 scenes into 16–24 cuts with locked DNA & offscreen captain rule', async () => {
  const plan = await planner.planAiRobloxCinemaScript({
    topic: 'Temel ve Dursun: Uçak Motorları Durunca',
    scenes: TEMEL_SCENES,
    nicheId: 'jokes',
    lang: 'tr',
    visualStyle: 'roblox_toy',
    skipLlm: true
  });

  assert.equal(plan.engine, 'ai_roblox_cinema_v4');
  assert.equal(plan.musicMood, 'comedy_playful');
  assert.ok(plan.shots.length >= 16 && plan.shots.length <= 24, `expected 16..24 shots, got ${plan.shots.length}`);

  // Character DNA must be locked verbatim for Temel, Dursun, and offscreen Captain
  assert.ok(plan.characterBible.TEMEL.visualDnaEn.includes('royal-blue'));
  assert.ok(plan.characterBible.DURSUN.visualDnaEn.includes('crimson-red'));
  assert.equal(plan.characterBible.CAPTAIN.isOffscreenOnly, true);

  // Captain MUST NEVER appear in passenger cabin shots
  for (const sh of plan.shots) {
    if (sh.shotType !== 'cockpit_cutaway' && sh.shotType !== 'action_closeup') {
      assert.ok(!sh.presentCastIds.includes('CAPTAIN'), `CAPTAIN leaked into ${sh.shotType} at shot #${sh.shotIndex}`);
    }
  }

  // Must produce speaker insert / exterior wing cutaways
  assert.ok(plan.shots.some((s) => s.shotType === 'insert_macro'), 'missing speaker insert_macro');
  assert.ok(plan.shots.some((s) => s.shotType === 'exterior_cutaway'), 'missing wing exterior_cutaway');

  // Consecutive camera motions must vary
  for (let i = 1; i < plan.shots.length; i++) {
    assert.notEqual(plan.shots[i].cameraMotion, plan.shots[i - 1].cameraMotion, `repeated cameraMotion at shot #${i}`);
  }

  // Non-repetitive master markdown docs
  const docs = planner.compileAiCinemaMasterDocs(plan, {});
  assert.ok(docs.masterMarkdown.includes('Çekim 1/'));
  assert.ok(docs.masterMarkdown.includes('KİLİTLİ KARAKTER DNA'));
  assert.ok(!docs.masterMarkdown.includes('Kare 0000–0005'));
});

test('multi-shot planner locks iconic Nasreddin Hoca DNA with LLM response', async () => {
  const plan = await planner.planAiRobloxCinemaScript({
    topic: 'Nasreddin Hoca kazan doğurdu fıkrası',
    scenes: [
      { text: 'Nasreddin Hoca komşusundan büyük kazanı ödünç alır.', durationSec: 4.5 },
      { text: 'Ertesi gün içine küçük bir tencere koyup senin kazan doğurdu der.', durationSec: 5.0 }
    ],
    nicheId: 'jokes',
    lang: 'tr',
    callModelImpl: async () => ({
      model: 'mock-director',
      text: JSON.stringify({
        era: 'historical',
        isHistorical: true,
        musicMood: 'comedy_playful',
        characterBible: {
          HERO: { name: 'Hoca', role: 'Nasreddin Hoca', visualDnaEn: 'generic old man' },
          NEIGHBOR: { name: 'Komşu', role: 'komşu', visualDnaEn: 'generic villager' }
        },
        locationBible: {
          VILLAGE: { settingNameTr: 'Köy Avlusu', backgroundDnaEn: 'cobblestone Anatolian village courtyard with houses and olive tree', lightingEn: 'warm afternoon sun' }
        },
        shots: [
          { sceneIndex: 0, locId: 'VILLAGE', narrationSlice: 'Hoca kazanı ödünç alır.', shotType: 'establishing_wide', presentCastIds: ['HERO', 'NEIGHBOR'], actionEn: 'smiling Hoca borrows copper cauldron', actionTr: 'Hoca kazanı ödünç alır', cameraMotion: 'push_in', vfx: ['ambient_dust'], sfx: 'warm_swell' },
          { sceneIndex: 1, locId: 'VILLAGE', narrationSlice: 'Senin kazan doğurdu der.', shotType: 'medium_two_shot', presentCastIds: ['HERO', 'NEIGHBOR'], actionEn: 'Hoca presents cauldron with baby pot inside', actionTr: 'Hoca yavru tencereyi gösterir', cameraMotion: 'pan_right', vfx: ['golden_sparkles'], reactionBadge: { text: '!!', color: '#F59E0B', xPct: 72, yPct: 16 }, sfx: 'comedy_pop' }
        ]
      })
    })
  });

  assert.ok(plan.characterBible.HERO.visualDnaEn.includes('white wrapped turban'), 'Hoca white turban lock missing');
  assert.ok(plan.shots[1].imagePromptEn.includes('white wrapped turban'), 'DNA not injected into imagePromptEn');
  assert.ok(plan.shots[1].imagePromptEn.includes('NO watermark'), 'NO watermark suffix missing');
});

test('image router fails over from HTTP 503 Gradio Space to Pollinations SANA and crops bottom watermark', async () => {
  imageRouter.resetImageRouterCaches();
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-img-router-'));
  try {
    const ffmpegBin = require('ffmpeg-static');
    // Generate a valid 768x1408 JPEG buffer to serve from the mocked Pollinations fallback
    const sampleSrc = path.join(tmpDir, 'src.jpg');
    cp.execFileSync(ffmpegBin, ['-y', '-v', 'error', '-f', 'lavfi', '-i', 'color=c=0x1D4ED8:s=768x1408:d=1', '-vf', 'drawbox=x=100:y=200:w=568:h=900:color=0xFACC15:t=fill', '-frames:v', '1', sampleSrc]);
    const validJpeg = fs.readFileSync(sampleSrc);

    const calledUrls = [];
    const mockFetch = async (url) => {
      calledUrls.push(String(url));
      if (String(url).includes('.hf.space')) {
        return { ok: false, status: 503, text: async () => 'Space busy', json: async () => ({}) };
      }
      if (String(url).includes('image.pollinations.ai')) {
        assert.ok(!String(url).includes('model=flux'), 'must not send model=flux on classic Pollinations');
        return { ok: true, status: 200, arrayBuffer: async () => validJpeg };
      }
      return { ok: false, status: 404, text: async () => 'not found' };
    };

    const outPath = path.join(tmpDir, 'out_0.jpg');
    const res = await imageRouter.generateCinemaShotImage(
      { shotIndex: 0, imagePromptEn: '3D Roblox airplane cabin test shot' },
      { destPath: outPath, fetchImpl: mockFetch, ffmpegBin }
    );

    assert.equal(res.ok, true);
    assert.equal(res.provider, 'pollinations_sana');
    assert.equal(res.cropBottomPx, 68);
    assert.ok(fs.existsSync(outPath));
    assert.ok(fs.statSync(outPath).size > 4096);
    assert.ok(calledUrls.some((u) => u.includes('.hf.space')), 'should try HF Space first');
    assert.ok(calledUrls.some((u) => u.includes('image.pollinations.ai')), 'should fall back to Pollinations SANA');
  } finally {
    imageRouter.resetImageRouterCaches();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('comedy_playful score synthesizes stereo WAV with alarm_beep, comedy_pop, turbulence_rumble', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-score-'));
  try {
    const outWav = path.join(tmpDir, 'score.wav');
    const res = cinemaScore.renderCinemaScoreWav({
      timedScenes: [{ startSec: 0, words: [{ word: 'Temel', start: 0.1, end: 0.5 }] }],
      totalDurationSec: 4.0,
      musicMood: 'comedy_playful',
      sfxEvents: [
        { name: 'alarm_beep', atSec: 0.4, volume: 0.35 },
        { name: 'turbulence_rumble', atSec: 1.4, volume: 0.35 },
        { name: 'comedy_pop', atSec: 2.6, volume: 0.32 }
      ],
      outWavPath: outWav,
      hasVoice: true
    });
    assert.equal(res.ok, true);
    assert.ok(fs.existsSync(outWav));
    const buf = fs.readFileSync(outWav);
    assert.ok(buf.length > 44 + 44100 * 4 * 3, 'WAV should hold >= 3s stereo audio');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('renderAiRobloxCinemaFilm renders valid 1080x1920 MP4 + score + master docs offline', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-cinema-e2e-'));
  try {
    const outMp4 = path.join(tmpDir, 'test_cinema.mp4');
    const res = await cinemaEngine.renderAiRobloxCinemaFilm({
      topic: 'Temel ve Dursun mini test',
      scenes: [
        { text: 'Temel ile Dursun uçakta çay beklerler.', durationSec: 2.0 },
        { text: 'Hoparlörden kaptan anons eder: Birinci motor durdu.', durationSec: 2.0 }
      ],
      nicheId: 'jokes',
      lang: 'tr',
      fps: 30,
      jobDir: path.join(tmpDir, 'job'),
      outputVideoPath: outMp4,
      skipNetwork: true,
      skipLlm: true,
      enableShotQa: false,
      concurrency: 2
    });

    assert.equal(res.qaApproved, true);
    assert.ok(res.shotCount >= 2);
    assert.ok(fs.existsSync(outMp4));
    assert.ok(fs.statSync(outMp4).size > 20000);
    assert.ok(fs.existsSync(res.cinemaScorePath));
    assert.ok(fs.existsSync(path.join(tmpDir, 'job', 'visual_screenplay_master.md')));
    assert.ok(fs.existsSync(path.join(tmpDir, 'job', 'visual_asset_forge.md')));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
