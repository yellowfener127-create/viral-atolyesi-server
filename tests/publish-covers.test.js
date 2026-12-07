const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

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

test('ensureVideoCover reuses existing cover and generates missing cover automatically', async () => {
  const dir = makeTempDir();
  try {
    const mp4 = path.join(dir, 'Cold water hack.mp4');
    fs.writeFileSync(mp4, Buffer.alloc(128, 1));

    let renderCalls = 0;
    const first = await profileCover.ensureVideoCover(mp4, {
      caption: 'Cold water hack',
      channel: 'therapy',
      renderCoverFn: async ({ dest }) => {
        renderCalls += 1;
        fs.writeFileSync(dest, makeFakeJpegBytes());
      }
    });
    assert.equal(first.generated, true);
    assert.equal(renderCalls, 1);
    assert.equal(first.coverPath, path.join(dir, 'Cold water hack.cover.jpg'));
    assert.equal(fs.existsSync(first.coverPath), true);

    const second = await profileCover.ensureVideoCover(mp4, {
      renderCoverFn: async () => { renderCalls += 1; }
    });
    assert.equal(second.generated, false);
    assert.equal(renderCalls, 1);
    assert.equal(second.coverPath, first.coverPath);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('moveToPublished moves .cover.jpg alongside .mp4 and .caption.txt', () => {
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

test('brandPublish passes coverPath to Facebook, Instagram, and YouTube and auto-generates missing cover', async () => {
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

    const seenCovers = [];
    await brandPublish.tick({
      force: true,
      silent: true,
      downloadDir: root,
      stateFile: path.join(root, 'state.json'),
      parts: { date: '2026-12-07', hour: 22, minute: 30 },
      now: new Date(),
      gapMs: 0,
      renderCoverFn: async ({ dest }) => {
        fs.writeFileSync(dest, makeFakeJpegBytes());
      },
      postFacebook: async (item) => { seenCovers.push(['fb', item.coverPath]); return { id: 'fb1' }; },
      postInstagram: async (item) => { seenCovers.push(['ig', item.coverPath]); return { id: 'ig1' }; },
      postYouTube: async (item) => { seenCovers.push(['yt', item.coverPath]); return { id: 'yt1' }; }
    });

    const expectedCover = path.join(chaos, 'Because persuasion hack.cover.jpg');
    assert.deepEqual(seenCovers, [
      ['fb', expectedCover],
      ['ig', expectedCover],
      ['yt', expectedCover]
    ]);
    assert.equal(fs.existsSync(path.join(chaos, 'paylasildi', 'Because persuasion hack.cover.jpg')), true);
  } finally {
    Object.entries(prevEnv).forEach(([k, v]) => {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    });
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('postFacebook uploads custom cover via POST /{videoId}/thumbnails with is_preferred=true', async () => {
  const dir = makeTempDir();
  try {
    const mp4 = path.join(dir, 'demo.mp4');
    const cov = path.join(dir, 'demo.cover.jpg');
    fs.writeFileSync(mp4, Buffer.from('mp4bytes'));
    fs.writeFileSync(cov, makeFakeJpegBytes());

    const calls = [];
    const fetchImpl = async (url, init = {}) => {
      calls.push({ url: String(url), method: init.method || 'GET', body: init.body });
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
        assert.ok(init.body.get('source'), 'thumbnail FormData includes source image');
        return makeJsonResponse({ success: true, id: 'thumb_1' });
      }
      return makeJsonResponse({});
    };

    const res = await publishQueue.postFacebook(
      { videoPath: mp4, coverPath: cov, caption: 'Demo caption', pageId: '123', token: 'tok' },
      { fetchImpl, sleepFn: async () => {}, checkPublic: false, pollAttempts: 1 }
    );
    assert.equal(res.id, 'fb_vid_42');
    assert.equal(res.coverApplied, true);
    assert.equal(calls.some((c) => c.url.includes('/fb_vid_42/thumbnails')), true);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('postYouTube waits for processingStatus=succeeded and uploads JPEG to thumbnails/set', async () => {
  const dir = makeTempDir();
  try {
    const mp4 = path.join(dir, 'yt.mp4');
    const cov = path.join(dir, 'yt.cover.jpg');
    fs.writeFileSync(mp4, Buffer.from('mp4bytes'));
    fs.writeFileSync(cov, makeFakeJpegBytes());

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
      { videoPath: mp4, coverPath: cov, caption: 'YouTube Short' },
      { fetchImpl, sleepFn: async () => {}, accessToken: 'ya29.mock', thumbWaitAttempts: 5, thumbWaitMs: 0 }
    );
    assert.equal(res.id, 'yt_vid_99');
    assert.equal(pollCount, 2);
    assert.equal(thumbUploaded, true);
    assert.equal(res.coverApplied, true);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('postInstagram uploads cover to public relay, sets cover_url, and falls back to thumb_offset=0 if rejected', async () => {
  const dir = makeTempDir();
  try {
    const mp4 = path.join(dir, 'ig.mp4');
    const cov = path.join(dir, 'ig.cover.jpg');
    fs.writeFileSync(mp4, Buffer.from('mp4bytes'));
    fs.writeFileSync(cov, makeFakeJpegBytes());

    const mediaPayloads = [];
    const okFetch = async (url, init = {}) => {
      const u = String(url);
      if (u.endsWith('/api/public-cover')) {
        return makeJsonResponse({ ok: true, id: 'abc', url: 'https://public.example/public-cover/abc.jpg' });
      }
      if (u.endsWith('/ig123/media')) {
        mediaPayloads.push(JSON.parse(init.body));
        return makeJsonResponse({ id: 'cont_1', uri: 'https://rupload.facebook.com/ig_up_1' });
      }
      if (u.startsWith('https://rupload.facebook.com/')) {
        return makeJsonResponse({ success: true });
      }
      if (u.includes('/cont_1?fields=status_code')) {
        return makeJsonResponse({ status_code: 'FINISHED' });
      }
      if (u.endsWith('/ig123/media_publish')) {
        return makeJsonResponse({ id: 'ig_pub_1' });
      }
      return makeJsonResponse({}, 404);
    };

    const res = await publishQueue.postInstagram(
      { videoPath: mp4, coverPath: cov, caption: 'IG Reel', accountId: 'ig123', token: 'ig_tok' },
      { fetchImpl: okFetch, sleepFn: async () => {}, publicCoverHost: 'https://public.example', pollAttempts: 2, pollIntervalMs: 0 }
    );
    assert.equal(res.id, 'ig_pub_1');
    assert.equal(res.coverApplied, true);
    assert.equal(mediaPayloads[0].cover_url, 'https://public.example/public-cover/abc.jpg');

    // Fallback test when cover_url is rejected by Graph API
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
      { fetchImpl: fallbackFetch, sleepFn: async () => {}, publicCoverHost: 'https://public.example', pollAttempts: 2, pollIntervalMs: 0 }
    );
    assert.equal(res2.id, 'ig_pub_2');
    assert.equal(res2.coverApplied, false);
    assert.equal(fbPayloads.length, 2);
    assert.equal(fbPayloads[1].thumb_offset, 0);
    assert.equal(fbPayloads[1].cover_url, undefined);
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
