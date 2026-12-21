const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const profileCover = require('../profile-cover');
const facebookReels = require('../facebook-reels');
const brandPublish = require('../brand-publish');
const publishQueue = require('../publish-queue');

function makeTempDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'va-pub-cover-'));
}

function makeFakeJpegBytes() {
  return Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(1024, 0x42)]);
}

function makeJsonResponse(obj, status = 200, headers = {}) {
  const map = new Map(Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v]));
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: (name) => map.get(String(name).toLowerCase()) || null },
    async text() { return JSON.stringify(obj); },
    async json() { return obj; }
  };
}

test('profileCover rotates 6 consecutive layouts/palettes/mimics, never chops words mid-word, and has zero hardcoded defaults', () => {
  const dir = makeTempDir();
  try {
    const historyFile = path.join(dir, 'cover_history.json');
    const topics = [
      { topic: 'bir babanın zengin olduğunu oğlundan saklayıp 20 yıl sonra açıkladığı ve oğlanın durumu', lang: 'tr', hostAccount: 'COSMOS' },
      { topic: 'Sabah yedide yatakta telefonunu açıyorsun ve banka hesabında 5 milyon dolar uyarısı', lang: 'tr', hostAccount: 'EPOCH' },
      { topic: 'Think chameleons change color just to hide?', lang: 'en', hostAccount: 'LOGIC' },
      { topic: 'Your coworker slams the folder on your desk', lang: 'en', hostAccount: 'CHAOS' },
      { topic: 'An octopus reaches its flexible tentacles into a tight rock crevice', lang: 'en', hostAccount: 'THERAPY' },
      { topic: 'That vertical red line on your notebook page is not just a decoration', lang: 'en', hostAccount: 'ORIGIN' }
    ];
    const results = topics.map((t) => profileCover.buildLocalCoverConcept({ ...t, historyFile }));
    assert.equal(new Set(results.map((r) => r.layout_id)).size, 6, 'all 6 consecutive layouts must be unique');
    assert.equal(new Set(results.map((r) => r.palette_id)).size, 6, 'all 6 consecutive palettes must be unique');
    assert.ok(new Set(results.map((r) => r.cover_mimic)).size >= 4, 'consecutive mimics vary strongly');
    assert.ok(!/CHANG\?/i.test(results[2].headline), 'no mid-word chopping on chameleons');
    assert.match(results[0].headline, /20 YIL|MİLYARDER/i);
    assert.equal(results[0].featured_prop, 'black_briefcase_3d');
    assert.ok(results[0].secondary_character && results[0].secondary_character.ageRole === 'elder');
    assert.equal(results[1].featured_prop, 'smartphone_alert');
    assert.ok(!/BAL|HONEY/i.test(results[1].headline), 'Turkish uyarısı must not match honey');

    // Whole-word fitter regression check
    assert.equal(
      profileCover.fitWholeWordsHeadline(['THINK', 'CHAMELEONS', 'CHANGE', 'COLOR'], 'en', 20),
      'THINK CHAMELEONS?!'
    );

    // ProfileCover.jsx must have ZERO hardcoded Billionaire-Dad defaults
    const coverSrc = fs.readFileSync(path.join(__dirname, '..', 'remotion', 'ProfileCover.jsx'), 'utf8');
    const defBlock = coverSrc.match(/export const DEFAULT_PROFILE_COVER_PROPS = \{[\s\S]*?\};/);
    assert.ok(defBlock, 'DEFAULT_PROFILE_COVER_PROPS exists');
    assert.ok(!/20 YEARS LATER|black_briefcase_3d|dining_room_3d/i.test(defBlock[0]), 'no hardcoded billionaire-dad defaults');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('ffmpeg prependEmbeddedCoverToVideo embeds 0.167s cover flash and extracts valid 0.1s JPEG frame', async () => {
  const dir = makeTempDir();
  try {
    const baseMp4 = path.join(dir, 'base.mp4');
    const coverJpg = path.join(dir, 'cover.jpg');
    const outMp4 = path.join(dir, 'embedded.mp4');

    // Tiny 1.5s blue video with stereo audio
    execFileSync('ffmpeg', [
      '-y',
      '-f', 'lavfi', '-i', 'color=c=0x0044FF:s=360x640:r=30:d=1.5',
      '-f', 'lavfi', '-i', 'anullsrc=channel_layout=stereo:sample_rate=44100',
      '-t', '1.5',
      '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p',
      '-c:a', 'aac', '-shortest',
      baseMp4
    ], { stdio: 'ignore' });

    // Solid bright yellow cover image
    execFileSync('ffmpeg', [
      '-y',
      '-f', 'lavfi', '-i', 'color=c=0xFACC15:s=360x640:d=0.1',
      '-frames:v', '1',
      coverJpg
    ], { stdio: 'ignore' });

    const info = await profileCover.prependEmbeddedCoverToVideo({
      videoPath: baseMp4,
      coverImagePath: coverJpg,
      outputPath: outMp4,
      durationSec: profileCover.COVER_FLASH_SEC
    });
    assert.equal(info.coverFlashSec, 0.167);
    assert.equal(info.platformCoverOffsetSec, 0.1);
    assert.equal(info.hasAudio, true);

    const probe = JSON.parse(execFileSync('ffprobe', [
      '-v', 'error',
      '-show_entries', 'format=duration:stream=codec_type',
      '-of', 'json',
      outMp4
    ], { encoding: 'utf8' }));
    const dur = Number(probe.format.duration);
    assert.ok(dur >= 1.60 && dur <= 1.78, `embedded duration expected ~1.667s, got ${dur}`);
    assert.ok(probe.streams.some((s) => s.codec_type === 'audio'), 'audio stream preserved');

    const jpgBuf = await profileCover.extractVideoCoverFrameBuffer(outMp4, { offsetSec: 0.1 });
    assert.ok(Buffer.isBuffer(jpgBuf) && jpgBuf.length > 256);
    assert.equal(jpgBuf[0], 0xff);
    assert.equal(jpgBuf[1], 0xd8);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('moveToPublished moves legacy .cover.jpg alongside .mp4 if present', () => {
  const dir = makeTempDir();
  try {
    const mp4 = path.join(dir, 'story.mp4');
    const cap = `${mp4}.caption.txt`;
    const cov = path.join(dir, 'story.cover.jpg');
    fs.writeFileSync(mp4, 'video');
    fs.writeFileSync(cap, 'My story caption');
    fs.writeFileSync(cov, makeFakeJpegBytes());

    const dest = facebookReels.moveToPublished(mp4);
    assert.equal(fs.existsSync(dest), true);
    assert.equal(fs.existsSync(`${dest}.caption.txt`), true);
    assert.equal(fs.existsSync(dest.replace(/\.mp4$/i, '.cover.jpg')), true);
    assert.equal(fs.existsSync(cov), false);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('brandPublish does NOT generate .cover.jpg sidecar and passes coverOffsetSec=0.1 to all platforms', async () => {
  const root = makeTempDir();
  const prevEnv = {
    FACEBOOK_SOURCE_DIRS: process.env.FACEBOOK_SOURCE_DIRS,
    FACEBOOK_POST_SLOTS: process.env.FACEBOOK_POST_SLOTS,
    FACEBOOK_CHAOS_PAGE_ID: process.env.FACEBOOK_CHAOS_PAGE_ID,
    FACEBOOK_CHAOS_PAGE_TOKEN: process.env.FACEBOOK_CHAOS_PAGE_TOKEN,
    INSTAGRAM_CHAOS_ACCOUNT_ID: process.env.INSTAGRAM_CHAOS_ACCOUNT_ID,
    INSTAGRAM_CHAOS_ACCESS_TOKEN: process.env.INSTAGRAM_CHAOS_ACCESS_TOKEN,
    YOUTUBE_CHAOS_REFRESH_TOKEN: process.env.YOUTUBE_CHAOS_REFRESH_TOKEN,
    YOUTUBE_CLIENT_ID: process.env.YOUTUBE_CLIENT_ID,
    YOUTUBE_CLIENT_SECRET: process.env.YOUTUBE_CLIENT_SECRET
  };
  try {
    const chaos = path.join(root, 'Chaos Lab');
    fs.mkdirSync(chaos, { recursive: true });
    const mp4 = path.join(chaos, 'Because persuasion hack.mp4');
    fs.writeFileSync(mp4, Buffer.alloc(12 * 1024, 2));
    const old = new Date(Date.now() - 5 * 60 * 1000);
    fs.utimesSync(mp4, old, old);

    process.env.FACEBOOK_SOURCE_DIRS = chaos;
    process.env.FACEBOOK_POST_SLOTS = '22:30';
    process.env.FACEBOOK_CHAOS_PAGE_ID = 'fb-page';
    process.env.FACEBOOK_CHAOS_PAGE_TOKEN = 'fb-tok';
    process.env.INSTAGRAM_CHAOS_ACCOUNT_ID = 'ig-acc';
    process.env.INSTAGRAM_CHAOS_ACCESS_TOKEN = 'ig-tok';
    process.env.YOUTUBE_CHAOS_REFRESH_TOKEN = 'yt-ref';
    process.env.YOUTUBE_CLIENT_ID = 'yt-id';
    process.env.YOUTUBE_CLIENT_SECRET = 'yt-sec';

    const seen = [];
    await brandPublish.tick({
      force: true,
      silent: true,
      downloadDir: root,
      stateFile: path.join(root, 'state.json'),
      parts: { date: '2026-12-07', hour: 22, minute: 30 },
      now: new Date(),
      gapMs: 0,
      postFacebook: async (item) => { seen.push(['fb', item.coverOffsetSec, item.coverPath]); return { id: 'fb1' }; },
      postInstagram: async (item) => { seen.push(['ig', item.coverOffsetSec, item.coverPath]); return { id: 'ig1' }; },
      postYouTube: async (item) => { seen.push(['yt', item.coverOffsetSec, item.coverPath]); return { id: 'yt1' }; }
    });

    assert.deepEqual(seen, [
      ['fb', 0.1, ''],
      ['ig', 0.1, ''],
      ['yt', 0.1, '']
    ]);
    assert.equal(fs.existsSync(path.join(chaos, 'Because persuasion hack.cover.jpg')), false);
    assert.equal(fs.existsSync(path.join(chaos, 'paylasildi', 'Because persuasion hack.cover.jpg')), false);
  } finally {
    Object.entries(prevEnv).forEach(([k, v]) => {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    });
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('postFacebook extracts 0.1s frame directly from MP4 without any .cover.jpg sidecar', async () => {
  const dir = makeTempDir();
  try {
    const mp4 = path.join(dir, 'demo.mp4');
    fs.writeFileSync(mp4, Buffer.from('mp4bytes'));

    let extractedOffset = null;
    let uploadedThumb = false;
    const fetchImpl = async (url, init = {}) => {
      if (String(url).includes('/video_reels') && init.body && String(init.body).includes('"start"')) {
        return makeJsonResponse({ video_id: 'fb_vid_42', upload_url: 'https://rupload.facebook.com/fb_vid_42' });
      }
      if (String(url).startsWith('https://rupload.facebook.com/')) {
        return makeJsonResponse({ success: true });
      }
      if (String(url).includes('/video_reels') && init.body && String(init.body).includes('"finish"')) {
        return makeJsonResponse({ success: true, post_id: 'fb_post_42' });
      }
      if (String(url).includes('/fb_vid_42?fields=')) {
        return makeJsonResponse({ published: true, privacy: { value: 'EVERYONE' }, status: { video_status: 'ready' } });
      }
      if (String(url).includes('/fb_vid_42/thumbnails')) {
        assert.ok(init.body instanceof FormData, 'thumbnail upload uses FormData');
        assert.equal(init.body.get('is_preferred'), 'true');
        assert.ok(init.body.get('source'), 'thumbnail FormData includes extracted JPEG');
        uploadedThumb = true;
        return makeJsonResponse({ success: true, id: 'thumb_1' });
      }
      return makeJsonResponse({});
    };

    const res = await publishQueue.postFacebook(
      { videoPath: mp4, coverOffsetSec: 0.1, caption: 'Demo caption', pageId: '123', token: 'tok' },
      {
        fetchImpl,
        sleepFn: async () => {},
        checkPublic: false,
        pollAttempts: 1,
        extractFrameFn: async (_p, o) => { extractedOffset = o.offsetSec; return makeFakeJpegBytes(); }
      }
    );
    assert.equal(res.id, 'fb_vid_42');
    assert.equal(extractedOffset, 0.1);
    assert.equal(uploadedThumb, true);
    assert.equal(res.coverApplied, true);
    assert.equal(res.coverSource, 'embedded_0.1s');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('postYouTube extracts 0.1s frame directly from MP4 and uploads JPEG to thumbnails/set', async () => {
  const dir = makeTempDir();
  try {
    const mp4 = path.join(dir, 'yt.mp4');
    fs.writeFileSync(mp4, Buffer.from('mp4bytes'));

    let extractedOffset = null;
    let pollCount = 0;
    let thumbUploaded = false;
    const fetchImpl = async (url, init = {}) => {
      const u = String(url);
      if (u.includes('/upload/youtube/v3/videos')) {
        return makeJsonResponse({}, 200, { location: 'https://upload.youtube.example/session1' });
      }
      if (u === 'https://upload.youtube.example/session1') {
        return makeJsonResponse({ id: 'yt_vid_99' });
      }
      if (u.includes('/youtube/v3/videos?part=processingDetails&id=yt_vid_99')) {
        pollCount += 1;
        const status = pollCount >= 2 ? 'succeeded' : 'processing';
        return makeJsonResponse({ items: [{ processingDetails: { processingStatus: status } }] });
      }
      if (u.includes('/upload/youtube/v3/thumbnails/set?videoId=yt_vid_99')) {
        assert.equal(init.headers['Content-Type'], 'image/jpeg');
        assert.ok(Buffer.isBuffer(init.body) && init.body.length > 100);
        thumbUploaded = true;
        return makeJsonResponse({ items: [{ default: { url: 'https://i.ytimg.com/vi/yt_vid_99/default.jpg' } }] });
      }
      return makeJsonResponse({}, 404);
    };

    const res = await publishQueue.postYouTube(
      { videoPath: mp4, coverOffsetSec: 0.1, caption: 'YouTube Short' },
      {
        fetchImpl,
        sleepFn: async () => {},
        accessToken: 'ya29.mock',
        thumbWaitAttempts: 5,
        thumbWaitMs: 0,
        extractFrameFn: async (_p, o) => { extractedOffset = o.offsetSec; return makeFakeJpegBytes(); }
      }
    );
    assert.equal(res.id, 'yt_vid_99');
    assert.equal(extractedOffset, 0.1);
    assert.equal(pollCount, 2);
    assert.equal(thumbUploaded, true);
    assert.equal(res.coverApplied, true);
    assert.equal(res.coverSource, 'embedded_0.1s');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('postInstagram uses thumb_offset=100 (0.1s) directly with zero external upload, and supports legacy cover_url fallback', async () => {
  const dir = makeTempDir();
  try {
    const mp4 = path.join(dir, 'ig.mp4');
    fs.writeFileSync(mp4, Buffer.from('mp4bytes'));

    let relayCalled = false;
    const mediaPayloads = [];
    const directFetch = async (url, init = {}) => {
      const u = String(url);
      if (u.endsWith('/api/public-cover')) {
        relayCalled = true;
        return makeJsonResponse({ ok: true });
      }
      if (u.endsWith('/ig123/media')) {
        mediaPayloads.push(JSON.parse(init.body));
        return makeJsonResponse({ id: 'cont_1', uri: 'https://rupload.facebook.com/ig_up_1' });
      }
      if (u.startsWith('https://rupload.facebook.com/')) return makeJsonResponse({ success: true });
      if (u.includes('/cont_1?fields=status_code')) return makeJsonResponse({ status_code: 'FINISHED' });
      if (u.endsWith('/ig123/media_publish')) return makeJsonResponse({ id: 'ig_pub_1' });
      return makeJsonResponse({}, 404);
    };

    const res = await publishQueue.postInstagram(
      { videoPath: mp4, caption: 'IG Reel', accountId: 'ig123', token: 'ig_tok' },
      { fetchImpl: directFetch, sleepFn: async () => {}, pollAttempts: 2, pollIntervalMs: 0 }
    );
    assert.equal(res.id, 'ig_pub_1');
    assert.equal(relayCalled, false, 'default Instagram upload must NOT call external cover relay');
    assert.equal(res.coverApplied, true);
    assert.equal(res.coverSource, 'embedded_0.1s');
    assert.equal(res.thumbOffsetMs, 100);
    assert.equal(mediaPayloads[0].thumb_offset, 100);
    assert.equal(mediaPayloads[0].cover_url, undefined);

    // Optional legacy fallback when cover_url is rejected
    const cov = path.join(dir, 'ig.cover.jpg');
    fs.writeFileSync(cov, makeFakeJpegBytes());
    const fbPayloads = [];
    const fallbackFetch = async (url, init = {}) => {
      const u = String(url);
      if (u.endsWith('/api/public-cover')) {
        return makeJsonResponse({ ok: true, id: 'def', url: 'https://public.example/public-cover/def.jpg' });
      }
      if (u.endsWith('/ig123/media')) {
        const parsed = JSON.parse(init.body);
        fbPayloads.push(parsed);
        if (parsed.cover_url) return makeJsonResponse({ error: { message: 'Cover fetch failed' } }, 400);
        return makeJsonResponse({ id: 'cont_2', uri: 'https://rupload.facebook.com/ig_up_2' });
      }
      if (u.startsWith('https://rupload.facebook.com/')) return makeJsonResponse({ success: true });
      if (u.includes('/cont_2?fields=status_code')) return makeJsonResponse({ status_code: 'FINISHED' });
      if (u.endsWith('/ig123/media_publish')) return makeJsonResponse({ id: 'ig_pub_2' });
      return makeJsonResponse({}, 404);
    };

    const res2 = await publishQueue.postInstagram(
      { videoPath: mp4, coverPath: cov, caption: 'IG Reel', accountId: 'ig123', token: 'ig_tok' },
      { fetchImpl: fallbackFetch, sleepFn: async () => {}, useExternalCoverUrl: true, publicCoverHost: 'https://public.example', pollAttempts: 2, pollIntervalMs: 0 }
    );
    assert.equal(res2.id, 'ig_pub_2');
    assert.equal(res2.coverApplied, true);
    assert.equal(res2.coverSource, 'embedded_0.1s');
    assert.equal(fbPayloads[1].thumb_offset, 100);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('server.js public cover relay and synced Studio UI redirect URI helper exist', () => {
  const root = path.join(__dirname, '..');
  const serverSrc = fs.readFileSync(path.join(root, 'server.js'), 'utf8');
  assert.match(serverSrc, /\/api\/public-cover/);
  assert.match(serverSrc, /\/public-cover\/:id\.jpg/);

  const idx = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const pubIdx = fs.readFileSync(path.join(root, 'public', 'index.html'), 'utf8');
  assert.equal(idx, pubIdx);
  assert.match(idx, /function copyYouTubeRedirectUri\(/);
  assert.doesNotMatch(idx, /class=\\"tool-btn mcc-primary\\"[^>]*accYtReconnectBtn/);
});
