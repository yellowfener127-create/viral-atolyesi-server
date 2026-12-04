'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const renderer = require('../storyboard-renderer');
const timeline = require('../documentary-timeline');
const therapyIntro = require('../therapy-intro');
const docRun = require('../documentary-run');
const fbReels = require('../facebook-reels');

function probeJson(filePath) {
  const out = execFileSync('ffprobe', [
    '-v', 'error',
    '-show_entries', 'stream=codec_type,width,height,r_frame_rate,sample_rate,channels:format=duration',
    '-of', 'json',
    filePath
  ], { encoding: 'utf8', windowsHide: true });
  return JSON.parse(out);
}

test('alignStoryboardToAudio locks blocks to uneven sceneAudio durations and binds highlight appearAt to spoken words', () => {
  const storyboard = {
    topic: 'Trafik Algısı',
    channel: 'chaos',
    visual_theme: { bg_color: '#F4F8FF', card_color: '#FFFFFF', accent_color: '#2563EB', secondary_color: '#FACC15' },
    blocks: [
      {
        index: 0,
        start_sec: 0,
        end_sec: 3,
        duration_sec: 3,
        text_layers: { top_text: 'BÖLÜM 1', body_text: 'Yan şerit her zaman hızlı görünür.' },
        emphasis: { highlight_words: ['şerit', 'hızlı'], highlight_color: '#FACC15', style: 'pill_accent' },
        elements: [{ kind: 'object', name: 'trafik arabaları', motion: { action: 'drive', timing_sec: '0-3' } }]
      },
      {
        index: 1,
        start_sec: 3,
        end_sec: 6,
        duration_sec: 3,
        text_layers: { top_text: 'BÖLÜM 2', body_text: 'Beyin geçen araçları sayar.' },
        emphasis: { highlight_words: ['beyin', 'sayar'], highlight_color: '#FACC15', style: 'pill_accent' },
        elements: [{ kind: 'icon', name: 'beyin', motion: { action: 'pulse', timing_sec: '0.5-2.5' } }]
      },
      {
        index: 2,
        start_sec: 6,
        end_sec: 9,
        duration_sec: 3,
        text_layers: { top_text: 'BÖLÜM 3', body_text: 'Bekleme anı daha uzun hissedilir.' },
        emphasis: { highlight_words: ['uzun'], highlight_color: '#FACC15', style: 'pill_accent' },
        elements: [{ kind: 'object', name: 'saat', motion: { action: 'rotate', timing_sec: '0-3' } }]
      }
    ]
  };

  // Uneven real ElevenLabs scene durations: 4.2s + 2.3s + 3.5s = 10.0s
  const sceneAudio = [
    {
      duration: 4.2,
      words: [
        { word: 'Yan', start: 0.1, end: 0.4 },
        { word: 'şerit', start: 0.5, end: 1.0 },
        { word: 'her', start: 1.1, end: 1.4 },
        { word: 'zaman', start: 1.5, end: 2.0 },
        { word: 'hızlı', start: 2.4, end: 3.1 },
        { word: 'görünür.', start: 3.2, end: 4.0 }
      ]
    },
    {
      duration: 2.3,
      words: [
        { word: 'Beyin', start: 0.15, end: 0.55 },
        { word: 'geçen', start: 0.6, end: 1.0 },
        { word: 'araçları', start: 1.05, end: 1.6 },
        { word: 'sayar.', start: 1.7, end: 2.15 }
      ]
    },
    {
      duration: 3.5,
      words: [
        { word: 'Bekleme', start: 0.1, end: 0.8 },
        { word: 'anı', start: 0.9, end: 1.3 },
        { word: 'daha', start: 1.4, end: 1.8 },
        { word: 'uzun', start: 2.1, end: 2.6 },
        { word: 'hissedilir.', start: 2.7, end: 3.4 }
      ]
    }
  ];

  const synced = renderer.alignStoryboardToAudio(storyboard, sceneAudio);
  assert.equal(synced.aligned, true);
  assert.equal(synced.method, 'scene_exact');
  assert.equal(synced.totalDuration, 10.0);
  assert.equal(synced.syncedHighlightsCount, 5);

  const b = synced.storyboard.blocks;
  assert.equal(b[0].start_sec, 0);
  assert.equal(b[0].end_sec, 4.2);
  assert.equal(b[0].duration_sec, 4.2);
  assert.equal(b[1].start_sec, 4.2);
  assert.equal(b[1].end_sec, 6.5);
  assert.equal(b[2].start_sec, 6.5);
  assert.equal(b[2].end_sec, 10.0);

  // Element motion timing scaled cleanly from 0-3 -> 0.00-4.20
  assert.equal(b[0].elements[0].motion.timing_sec, '0.00-4.20');

  // Word highlight appearAt locked to spoken timestamps (2.4 - 0.06 = 2.34 for "hızlı")
  const wl = renderer.layoutHighlightedWords(b[0], { x: 86, y: 242, maxW: 850, maxChars: 28, maxLines: 4 });
  const hizli = wl.tokens.find((t) => t.word.toLowerCase().includes('hızlı'));
  const serit = wl.tokens.find((t) => t.word.toLowerCase().includes('şerit'));
  assert.ok(serit && serit.isHighlighted && serit.audioSynced);
  assert.ok(hizli && hizli.isHighlighted && hizli.audioSynced);
  assert.equal(serit.appearAt, 0.44);
  assert.equal(hizli.appearAt, 2.34);
});

test('alignStoryboardToAudio handles word_anchor alignment when block count differs from scene count', () => {
  const storyboard = {
    blocks: [
      { index: 0, duration_sec: 2, text_layers: { body_text: 'İlk cümle burada başlar' }, emphasis: { highlight_words: ['başlar'] } },
      { index: 1, duration_sec: 2, text_layers: { body_text: 'İkinci fikir hemen gelir' }, emphasis: { highlight_words: ['fikir'] } },
      { index: 2, duration_sec: 2, text_layers: { body_text: 'Üçüncü örnek trafiği gösterir' }, emphasis: { highlight_words: ['trafiği'] } }
    ]
  };
  const sceneAudio = [
    {
      duration: 6.0,
      words: [
        { word: 'İlk', start: 0.0, end: 0.4 },
        { word: 'cümle', start: 0.5, end: 0.9 },
        { word: 'burada', start: 1.0, end: 1.4 },
        { word: 'başlar', start: 1.5, end: 1.9 },
        { word: 'İkinci', start: 2.1, end: 2.5 },
        { word: 'fikir', start: 2.6, end: 3.1 },
        { word: 'hemen', start: 3.2, end: 3.6 },
        { word: 'gelir', start: 3.7, end: 4.0 },
        { word: 'Üçüncü', start: 4.2, end: 4.6 },
        { word: 'örnek', start: 4.7, end: 5.1 },
        { word: 'trafiği', start: 5.2, end: 5.6 },
        { word: 'gösterir', start: 5.65, end: 6.0 }
      ]
    }
  ];

  const synced = renderer.alignStoryboardToAudio(storyboard, sceneAudio);
  assert.equal(synced.aligned, true);
  assert.equal(synced.method, 'word_anchor');
  assert.equal(synced.storyboard.blocks[0].start_sec, 0);
  assert.equal(synced.storyboard.blocks[1].start_sec, 2.1);
  assert.equal(synced.storyboard.blocks[2].start_sec, 4.2);
  assert.equal(synced.storyboard.blocks[2].end_sec, 6.0);
});

test('renderFullStoryboard isolates and recovers a broken block without crashing the whole video', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'va-sb-recover-test-'));
  try {
    const storyboard = {
      topic: 'Hata Toleransı',
      channel: 'therapy',
      visual_theme: { bg_color: '#F4FBF8', card_color: '#FFFFFF', accent_color: '#0D9488', secondary_color: '#FACC15' },
      blocks: [
        {
          index: 0,
          duration_sec: 1.5,
          layout: { zone: 'bottom', card_type: 'diagram_stage', accent_color: '#0D9488' },
          text_layers: { top_text: 'BLOK 1', body_text: 'Sağlam blok ve bozuk tek öğe.' },
          emphasis: { highlight_words: ['sağlam'], highlight_color: '#FACC15' },
          elements: [null, { kind: 'icon', name: 'ampul', motion: { action: 'glow' } }]
        },
        {
          index: 1,
          duration_sec: 1.5,
          layout: { zone: 'center', card_type: 'insight_card', accent_color: '#2563EB' },
          text_layers: { top_text: 'BLOK 2', body_text: 'Simüle edilmiş çizim hatası toparlanır.' },
          emphasis: { highlight_words: ['toparlanır'], highlight_color: '#FACC15' },
          elements: [{ kind: 'badge', name: 'check' }]
        }
      ]
    };

    const dest = path.join(tmpDir, 'recovered.mp4');
    let calls = 0;
    const res = await renderer.renderFullStoryboard({
      storyboard,
      workDir: path.join(tmpDir, 'work'),
      dest,
      targetDuration: 3.0,
      renderBlockFn: async (opts) => {
        calls++;
        if (opts.block.index === 1) throw new Error('Simulated broken block draw error');
        return renderer.renderStoryboardBlock(opts);
      }
    });

    assert.equal(calls, 2);
    assert.equal(res.renderedBlocks, 1);
    assert.equal(res.recoveredBlocks, 1);
    assert.equal(res.warnings.length, 1);
    assert.match(res.warnings[0], /blok_1/i);
    assert.ok(fs.existsSync(dest) && fs.statSync(dest).size > 15000);

    const info = probeJson(dest);
    const v = info.streams.find((s) => s.codec_type === 'video');
    assert.equal(v.width, 1080);
    assert.equal(v.height, 1920);
    assert.equal(v.r_frame_rate, '30/1');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('end-to-end storyboard video integrates cleanly with TTS audio, green-screen intro, ASS subtitles, -14 LUFS mastering, and publish queue', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'va-sb-e2e-'));
  try {
    // 1. Create synthetic 2-scene narration audio (1.6s + 1.6s = 3.2s)
    const audio0 = path.join(tmpDir, 'scene_0.mp3');
    const audio1 = path.join(tmpDir, 'scene_1.mp3');
    execFileSync('ffmpeg', ['-y', '-f', 'lavfi', '-i', 'sine=frequency=240:sample_rate=44100:duration=1.6', '-af', 'volume=-14dB', '-c:a', 'libmp3lame', audio0], { windowsHide: true, stdio: 'ignore' });
    execFileSync('ffmpeg', ['-y', '-f', 'lavfi', '-i', 'sine=frequency=320:sample_rate=44100:duration=1.6', '-af', 'volume=-14dB', '-c:a', 'libmp3lame', audio1], { windowsHide: true, stdio: 'ignore' });

    const sceneAudio = [
      {
        file: audio0,
        duration: 1.6,
        words: [
          { word: 'Trafik', start: 0.1, end: 0.5 },
          { word: 'şeridi', start: 0.6, end: 1.0 },
          { word: 'hızlı', start: 1.1, end: 1.5 }
        ]
      },
      {
        file: audio1,
        duration: 1.6,
        words: [
          { word: 'Beyin', start: 0.1, end: 0.5 },
          { word: 'yanılgıyı', start: 0.6, end: 1.1 },
          { word: 'yaratır.', start: 1.15, end: 1.55 }
        ]
      }
    ];

    const storyboard = {
      topic: 'Trafik Algısı',
      channel: 'chaos',
      visual_theme: { bg_color: '#F4F8FF', card_color: '#FFFFFF', accent_color: '#2563EB', secondary_color: '#FACC15' },
      blocks: [
        {
          index: 0,
          duration_sec: 2.0,
          layout: { zone: 'bottom', card_type: 'diagram_stage', accent_color: '#2563EB' },
          text_layers: { top_text: 'SAHNE 1', body_text: 'Trafik şeridi hızlı görünür.' },
          emphasis: { highlight_words: ['hızlı'], highlight_color: '#FACC15', style: 'pill_accent' },
          elements: [{ kind: 'object', name: 'Çift şerit trafikte araçlar', motion: { action: 'farlar yanıp söner', timing_sec: '0-2' } }],
          transition_out: { type: 'fade', duration_sec: 0.2 }
        },
        {
          index: 1,
          duration_sec: 2.0,
          layout: { zone: 'center', card_type: 'character_spotlight', accent_color: '#0D9488' },
          text_layers: { top_text: 'SAHNE 2', body_text: 'Beyin yanılgıyı yaratır.' },
          emphasis: { highlight_words: ['beyin'], highlight_color: '#FACC15', style: 'pill_accent' },
          elements: [{ kind: 'character', name: 'Anlatıcı', position: 'left' }, { kind: 'icon', name: 'Beyin', position: 'right' }]
        }
      ]
    };

    // 2. Render audio-synced storyboard visual stream
    const joined = path.join(tmpDir, 'joined.mp4');
    const sbRes = await renderer.renderFullStoryboard({
      storyboard,
      sceneAudio,
      workDir: path.join(tmpDir, 'sb_work'),
      dest: joined
    });
    assert.equal(sbRes.audioSync.method, 'scene_exact');
    assert.equal(sbRes.renderedBlocks, 2);
    assert.equal(sbRes.recoveredBlocks, 0);

    // 3. Synthetic green-screen intro + cover still composite via therapyIntro
    const coverJpg = path.join(tmpDir, 'cover.jpg');
    await renderer.renderStoryboardStillJpg({
      block: sbRes.alignedStoryboard.blocks[0],
      theme: storyboard.visual_theme,
      dest: coverJpg,
      totalBlocks: 2
    });
    const rawIntro = path.join(tmpDir, 'intro_green.mp4');
    execFileSync('ffmpeg', [
      '-y', '-f', 'lavfi', '-i', 'color=c=0x1e293b:s=1080x1920:r=30:d=1.2',
      '-vf', 'drawbox=x=240:y=460:w=600:h=900:color=0x00ff00@1:t=fill',
      '-c:v', 'libx264', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-an', rawIntro
    ], { windowsHide: true, stdio: 'ignore' });
    const keyedIntro = path.join(tmpDir, 'intro_keyed.mp4');
    await therapyIntro.keyCover({ ffmpeg: 'ffmpeg', intro: rawIntro, cover: coverJpg, dest: keyedIntro });
    const introDur = Number(probeJson(keyedIntro).format.duration);
    const withIntro = path.join(tmpDir, 'with_intro.mp4');
    execFileSync('ffmpeg', therapyIntro.joinArgs(keyedIntro, joined, withIntro, introDur), { windowsHide: true, stdio: 'ignore' });

    // 4. Concat audio with cueShift delay, mux, burn ASS subtitles, and master -14 LUFS
    const cueShift = Math.max(0, introDur - therapyIntro.FADE_SEC);
    const audioList = path.join(tmpDir, 'alist.txt');
    fs.writeFileSync(audioList, [audio0, audio1].map((f) => `file '${f.replace(/\\/g, '/')}'`).join('\n'));
    const narr = path.join(tmpDir, 'narration.mp3');
    execFileSync('ffmpeg', ['-y', '-f', 'concat', '-safe', '0', '-i', audioList, '-af', `adelay=${Math.round(cueShift * 1000)}|${Math.round(cueShift * 1000)}`, '-c:a', 'libmp3lame', narr], { windowsHide: true, stdio: 'ignore' });

    const cues = [];
    let cur = cueShift;
    for (const sa of sceneAudio) {
      for (const c of timeline.chunkWords(sa.words)) {
        cues.push({ text: c.text, start: c.start + cur, end: c.end + cur });
      }
      cur += sa.duration;
    }
    const assFile = path.join(tmpDir, 'subs.ass');
    fs.writeFileSync(assFile, timeline.buildAss(cues, ''), 'utf8');
    const escAss = assFile.replace(/\\/g, '/').replace(/:/g, '\\:').replace(/'/g, "\\'");

    const subtitled = path.join(tmpDir, 'subtitled.mp4');
    execFileSync('ffmpeg', [
      '-y', '-i', withIntro, '-i', narr,
      '-vf', `subtitles='${escAss}'`,
      '-map', '0:v:0', '-map', '1:a:0', '-shortest',
      '-c:v', 'libx264', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-r', '30',
      '-c:a', 'aac', '-ar', '44100', '-ac', '2', '-b:a', '192k',
      subtitled
    ], { windowsHide: true, stdio: 'ignore' });

    // 5. Master loudness (-14 LUFS) and place into brand publish queue directory
    const publishDir = path.join(tmpDir, 'publish_chaos');
    fs.mkdirSync(publishDir, { recursive: true });
    const finalPubMp4 = path.join(publishDir, '2026-12-04_chaos_trafik-algisi.mp4');
    const loudStats = await docRun.masterLoudness('ffmpeg', subtitled, finalPubMp4);
    assert.ok(fs.existsSync(finalPubMp4) && fs.statSync(finalPubMp4).size > 20000);
    if (loudStats && loudStats.lufs != null) {
      assert.ok(loudStats.lufs >= -16.5 && loudStats.lufs <= -12.0, `LUFS mastered cleanly (got ${loudStats.lufs})`);
    }

    const captionText = 'Yan şerit neden hep daha hızlı görünür? #chaoslab #iletişim';
    fs.writeFileSync(`${finalPubMp4}.caption.txt`, captionText, 'utf8');

    const info = probeJson(finalPubMp4);
    const v = info.streams.find((s) => s.codec_type === 'video');
    const a = info.streams.find((s) => s.codec_type === 'audio');
    assert.equal(v.width, 1080);
    assert.equal(v.height, 1920);
    assert.equal(v.r_frame_rate, '30/1');
    assert.ok(a && Number(a.sample_rate) === 44100 && Number(a.channels) === 2, 'stereo 44.1kHz AAC audio present');

    // 6. Verify publish queue (facebook-reels) discovers the MP4, preserves caption sidecar, and moves both to paylasildi/
    const picked = fbReels.nextMp4(publishDir, Date.now() + 120000);
    assert.equal(picked, finalPubMp4);
    assert.equal(fbReels.captionFromFile(picked), captionText);
    const moved = fbReels.moveToPublished(picked);
    assert.ok(fs.existsSync(moved), 'published MP4 moved into paylasildi/');
    assert.ok(fs.existsSync(`${moved}.caption.txt`), 'caption sidecar moved with MP4');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Studio UI and local-downloader endpoints wire pre-generated storyboard and preview URL cleanly', () => {
  const pubHtml = fs.readFileSync(path.join(__dirname, '..', 'public', 'index.html'), 'utf8');
  const rootHtml = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  assert.equal(pubHtml, rootHtml, 'public/index.html and index.html synced');
  assert.ok(pubHtml.includes('id="reelSbProduceBtn"'), 'one-click full production button in storyboard box');
  assert.ok(pubHtml.includes('function produceCurrentReelStoryboard()'), 'produceCurrentReelStoryboard handler present');
  assert.ok(pubHtml.includes('storyboard: item.storyboard || undefined'), 'queue forwards pre-generated storyboard');
  assert.ok(pubHtml.includes('data.url.indexOf("?") >= 0 ? "&t=" : "?t="'), 'preview URL appends cache-buster safely');

  const serverSrc = fs.readFileSync(path.join(__dirname, '..', 'local-downloader.js'), 'utf8');
  assert.ok(serverSrc.includes("url: '/mix-file?name=' + encodeURIComponent(fileName)"), '/api/render-storyboard returns playable mix-file URL');
  assert.ok(serverSrc.includes('recoveredBlocks: renderRes ? renderRes.recoveredBlocks : 0'), '/api/render-storyboard reports recoveredBlocks');
  assert.ok(serverSrc.includes('storyboard: (req.body?.storyboard && Array.isArray(req.body.storyboard.blocks)'), '/documentary accepts pre-generated storyboard');
});
