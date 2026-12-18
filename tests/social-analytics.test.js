const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const vm = require('vm');

const socialAnalytics = require('../social-analytics');

function makeTempAccountsEnv() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'va-analytics-'));
  const storePath = path.join(dir, 'social-accounts.json');
  const envPath = path.join(dir, '.env');
  fs.writeFileSync(
    envPath,
    [
      'META_GRAPH_VERSION=v21.0',
      'YOUTUBE_CLIENT_ID=test-cid.apps.googleusercontent.com',
      'YOUTUBE_CLIENT_SECRET=test-csec',
      'YOUTUBE_CHAOS_REFRESH_TOKEN=1//chaos-refresh',
      'YOUTUBE_SIGNAL_REFRESH_TOKEN=1//signal-refresh',
      'INSTAGRAM_CHAOS_ACCOUNT_ID=178414000001',
      'INSTAGRAM_CHAOS_ACCESS_TOKEN=ig-tok-123',
      'FACEBOOK_CHAOS_PAGE_ID=99887766',
      'FACEBOOK_CHAOS_PAGE_TOKEN=fb-tok-456',
      ''
    ].join('\n'),
    'utf8'
  );
  return { dir, storePath, envPath };
}

function makeMockOAuthFactory(accessToken = 'yt-access-tok') {
  return () => ({
    setCredentials() {},
    async getAccessToken() {
      return { token: accessToken };
    }
  });
}

function mockRes(status, json) {
  return {
    ok: status >= 200 && status < 300,
    status,
    async json() {
      return json;
    }
  };
}

test('parseIsoDurationSec and getCountryNameTr handle ISO durations and TR region names', () => {
  assert.equal(socialAnalytics.parseIsoDurationSec('PT34S'), 34);
  assert.equal(socialAnalytics.parseIsoDurationSec('PT1M5S'), 65);
  assert.equal(socialAnalytics.parseIsoDurationSec('PT1H2M3S'), 3723);
  assert.equal(socialAnalytics.parseIsoDurationSec('bad'), 0);

  assert.equal(socialAnalytics.getCountryNameTr('TR'), 'Türkiye');
  assert.equal(socialAnalytics.getCountryNameTr('DE'), 'Almanya');
  assert.equal(socialAnalytics.countryCodeToFlag('TR'), '🇹🇷');
});

test('analyzeRetentionCurve finds exact swipe-away second, 3s hook retention, and ignores end falloff', () => {
  const curve = [
    { ratio: 0.0, watchRatio: 1.04 },
    { ratio: 0.1, watchRatio: 0.92 },
    { ratio: 0.2, watchRatio: 0.74 },
    { ratio: 0.3, watchRatio: 0.49 },
    { ratio: 0.5, watchRatio: 0.45 },
    { ratio: 0.7, watchRatio: 0.42 },
    { ratio: 0.95, watchRatio: 0.10 }
  ];
  const res = socialAnalytics.analyzeRetentionCurve(curve, 30, 14.2);
  assert.equal(res.hook3sPct, 92);
  assert.equal(res.hook3sSwipeAwayPct, 8);
  assert.equal(res.dropOffSec, 9);
  assert.equal(res.dropOffDropPct, 43);
  assert.equal(res.dropOffRemainingPct, 49);
  assert.equal(res.dropOffSource, 'retention_curve');
  assert.equal(res.halfRetentionSec, 9);
});

test('getChannelPlatformAnalytics fetches YouTube last 5 videos with retention drop-off, subscribers gained, and countries', async () => {
  socialAnalytics.clearAnalyticsCache();
  const { dir, storePath, envPath } = makeTempAccountsEnv();
  try {
    const fetchImpl = async (url) => {
      if (url.includes('/youtube/v3/channels')) {
        return mockRes(200, {
          items: [{
            id: 'UC_CHAOS',
            snippet: { title: 'Chaos Lab', customUrl: '@ChaosLab', thumbnails: { medium: { url: 'https://img/ch.jpg' } } },
            statistics: { subscriberCount: '12400', viewCount: '890000', videoCount: '42' },
            contentDetails: { relatedPlaylists: { uploads: 'UU_CHAOS' } }
          }]
        });
      }
      if (url.includes('/youtube/v3/playlistItems')) {
        return mockRes(200, {
          items: [
            { contentDetails: { videoId: 'v1' } },
            { contentDetails: { videoId: 'v2' } }
          ]
        });
      }
      if (url.includes('/youtube/v3/videos')) {
        return mockRes(200, {
          items: [
            {
              id: 'v1',
              snippet: { title: 'Why Words Hurt', publishedAt: '2026-12-10T18:00:00Z', thumbnails: { high: { url: 'https://img/v1.jpg' } } },
              contentDetails: { duration: 'PT30S' },
              statistics: { viewCount: '5400', likeCount: '310', commentCount: '22' }
            },
            {
              id: 'v2',
              snippet: { title: 'Stop Saying Why', publishedAt: '2026-12-08T18:00:00Z', thumbnails: { high: { url: 'https://img/v2.jpg' } } },
              contentDetails: { duration: 'PT40S' },
              statistics: { viewCount: '2100', likeCount: '110', commentCount: '9' }
            }
          ]
        });
      }
      if (url.includes('youtubeanalytics.googleapis.com/v2/reports')) {
        if (url.includes('dimensions=video')) {
          return mockRes(200, {
            columnHeaders: [
              { name: 'video' }, { name: 'views' }, { name: 'estimatedMinutesWatched' },
              { name: 'averageViewDuration' }, { name: 'averageViewPercentage' },
              { name: 'subscribersGained' }, { name: 'subscribersLost' },
              { name: 'likes' }, { name: 'comments' }, { name: 'shares' }
            ],
            rows: [
              ['v1', 5500, 1400, 16.5, 55.0, 28, 2, 315, 22, 14],
              ['v2', 2100, 500, 18.0, 45.0, 11, 1, 110, 9, 5]
            ]
          });
        }
        if (url.includes('dimensions=elapsedVideoTimeRatio')) {
          return mockRes(200, {
            columnHeaders: [{ name: 'elapsedVideoTimeRatio' }, { name: 'audienceWatchRatio' }],
            rows: [
              [0.0, 1.0], [0.1, 0.90], [0.2, 0.62], [0.5, 0.52], [0.8, 0.44]
            ]
          });
        }
        if (url.includes('dimensions=country')) {
          return mockRes(200, {
            columnHeaders: [{ name: 'country' }, { name: 'views' }],
            rows: [
              ['US', 3000],
              ['GB', 1200],
              ['TR', 800]
            ]
          });
        }
      }
      throw new Error(`Unexpected URL: ${url}`);
    };

    const res = await socialAnalytics.getChannelPlatformAnalytics(
      { key: 'SIGNAL', platform: 'youtube', limit: 5, forceRefresh: true },
      { storePath, envPath, useProcessEnv: false, oauthClientFactory: makeMockOAuthFactory(), fetchImpl }
    );

    assert.equal(res.ok, true);
    assert.equal(res.platform, 'youtube');
    assert.equal(res.account.followersCount, 12400);
    assert.equal(res.videos.length, 2);
    assert.equal(res.summary.netSubscribers, 36);
    assert.equal(res.videos[0].netSubscribers, 26);
    assert.equal(res.videos[0].dropOffSec, 6);
    assert.equal(res.videos[0].countries[0].code, 'US');
    assert.equal(res.videos[0].countries[0].sharePct, 60);
    assert.equal(res.analyticsNotice, null);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('getChannelPlatformAnalytics surfaces reconnect notice when YouTube token lacks yt-analytics scope', async () => {
  socialAnalytics.clearAnalyticsCache();
  const { dir, storePath, envPath } = makeTempAccountsEnv();
  try {
    const fetchImpl = async (url) => {
      if (url.includes('/youtube/v3/channels')) {
        return mockRes(200, {
          items: [{ id: 'UC_1', snippet: { title: 'Signal Lab' }, statistics: {}, contentDetails: { relatedPlaylists: { uploads: 'UU_1' } } }]
        });
      }
      if (url.includes('/youtube/v3/playlistItems')) {
        return mockRes(200, { items: [{ contentDetails: { videoId: 'v1' } }] });
      }
      if (url.includes('/youtube/v3/videos')) {
        return mockRes(200, {
          items: [{
            id: 'v1',
            snippet: { title: 'Demo Short', publishedAt: '2026-12-15T12:00:00Z', thumbnails: {} },
            contentDetails: { duration: 'PT25S' },
            statistics: { viewCount: '900', likeCount: '45', commentCount: '3' }
          }]
        });
      }
      if (url.includes('youtubeanalytics.googleapis.com')) {
        return mockRes(403, {
          error: {
            message: 'Request had insufficient authentication scopes.',
            errors: [{ reason: 'insufficientPermissions' }]
          }
        });
      }
      throw new Error(`Unexpected URL: ${url}`);
    };

    const res = await socialAnalytics.getChannelPlatformAnalytics(
      { key: 'SIGNAL', platform: 'youtube', forceRefresh: true },
      { storePath, envPath, useProcessEnv: false, oauthClientFactory: makeMockOAuthFactory(), fetchImpl }
    );
    assert.equal(res.ok, true);
    assert.equal(res.videos.length, 1);
    assert.equal(res.videos[0].views, 900);
    assert.equal(res.analyticsNotice.needsReauth, true);
    assert.equal(res.analyticsNotice.apiDisabled, false);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('getChannelPlatformAnalytics handles Instagram fallback metrics, ms watch time, and follower country demographics', async () => {
  socialAnalytics.clearAnalyticsCache();
  const { dir, storePath, envPath } = makeTempAccountsEnv();
  try {
    const fetchImpl = async (url) => {
      if (url.includes('/178414000001?fields=')) {
        return mockRes(200, { id: '178414000001', username: 'chaos.lab', name: 'Chaos Lab', followers_count: 8500, media_count: 19 });
      }
      if (url.includes('/178414000001/media?')) {
        return mockRes(200, {
          data: [
            { id: 'ig_v1', caption: 'Hook line #1', media_type: 'VIDEO', media_product_type: 'REELS', permalink: 'https://instagram.com/reel/1', timestamp: '2026-12-12T10:00:00Z', like_count: 120, comments_count: 8 },
            { id: 'ig_img', caption: 'Static post', media_type: 'IMAGE', permalink: 'https://instagram.com/p/2', timestamp: '2026-12-11T10:00:00Z', like_count: 50, comments_count: 2 }
          ]
        });
      }
      if (url.includes('/ig_v1/insights')) {
        if (url.includes('follows') && !url.includes('plays')) {
          return mockRes(400, { error: { code: 100, message: 'Unsupported metric' } });
        }
        return mockRes(200, {
          data: [
            { name: 'views', values: [{ value: 3400 }] },
            { name: 'reach', values: [{ value: 2900 }] },
            { name: 'saved', values: [{ value: 64 }] },
            { name: 'shares', values: [{ value: 21 }] },
            { name: 'ig_reels_avg_watch_time', values: [{ value: 8400 }] }
          ]
        });
      }
      if (url.includes('follower_demographics')) {
        return mockRes(200, {
          data: [{
            total_value: {
              breakdowns: [{
                results: [
                  { dimension_values: ['TR'], value: 400 },
                  { dimension_values: ['DE'], value: 100 }
                ]
              }]
            }
          }]
        });
      }
      throw new Error(`Unexpected URL: ${url}`);
    };

    const res = await socialAnalytics.getChannelPlatformAnalytics(
      { key: 'CHAOS', platform: 'instagram', forceRefresh: true },
      { storePath, envPath, useProcessEnv: false, fetchImpl }
    );
    assert.equal(res.ok, true);
    assert.equal(res.videos.length, 1);
    assert.equal(res.videos[0].views, 3400);
    assert.equal(res.videos[0].avgWatchSec, 8.4);
    assert.equal(res.videos[0].dropOffSec, 8.4);
    assert.equal(res.videos[0].saves, 64);
    assert.equal(res.summary.topCountries[0].code, 'TR');
    assert.equal(res.summary.topCountries[0].sharePct, 80);
    assert.equal(res.summary.countryScope, 'account');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('getChannelPlatformAnalytics parses Facebook video_reels retention graph and page country fallback', async () => {
  socialAnalytics.clearAnalyticsCache();
  const { dir, storePath, envPath } = makeTempAccountsEnv();
  try {
    const fetchImpl = async (url) => {
      if (url.includes('/99887766?fields=')) {
        return mockRes(200, { id: '99887766', name: 'Chaos FB', followers_count: 4200 });
      }
      if (url.includes('/99887766/video_reels')) {
        return mockRes(200, {
          data: [{ id: 'fb_v1', description: 'Facebook Reel Test', created_time: '2026-12-14T15:00:00Z', length: 20, permalink_url: '/reel/fb_v1', views: 1800 }]
        });
      }
      if (url.includes('/99887766/videos')) {
        return mockRes(200, { data: [] });
      }
      if (url.includes('/99887766/insights?metric=page_fans_country')) {
        return mockRes(200, {
          data: [{ name: 'page_fans_country', values: [{ value: { US: 300, TR: 100 } }] }]
        });
      }
      if (url.includes('/fb_v1?fields=')) {
        return mockRes(200, {
          id: 'fb_v1',
          likes: { summary: { total_count: 75 } },
          comments: { summary: { total_count: 6 } }
        });
      }
      if (url.includes('/fb_v1/video_insights')) {
        return mockRes(200, {
          data: [
            { name: 'total_video_views', values: [{ value: 1950 }] },
            { name: 'total_video_avg_time_watched', values: [{ value: 9200 }] },
            {
              name: 'total_video_retention_graph',
              values: [{ value: { 0: 1.0, 1: 0.90, 2: 0.55, 3: 0.50, 4: 0.45 } }]
            }
          ]
        });
      }
      throw new Error(`Unexpected URL: ${url}`);
    };

    const res = await socialAnalytics.getChannelPlatformAnalytics(
      { key: 'CHAOS', platform: 'facebook', forceRefresh: true },
      { storePath, envPath, useProcessEnv: false, fetchImpl }
    );
    assert.equal(res.ok, true);
    assert.equal(res.videos.length, 1);
    assert.equal(res.videos[0].views, 1950);
    assert.equal(res.videos[0].likes, 75);
    assert.equal(res.videos[0].avgWatchSec, 9.2);
    assert.equal(res.videos[0].dropOffSec, 10);
    assert.equal(res.summary.topCountries[0].code, 'US');
    assert.equal(res.summary.topCountries[0].sharePct, 75);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('getChannelPlatformAnalytics flags needsReauth when YouTube channels endpoint fails due to insufficient scopes', async () => {
  socialAnalytics.clearAnalyticsCache();
  const { dir, storePath, envPath } = makeTempAccountsEnv();
  try {
    const fetchImpl = async (url) => {
      if (url.includes('/youtube/v3/channels')) {
        return mockRes(403, {
          error: {
            message: 'Request had insufficient authentication scopes.',
            errors: [{ reason: 'insufficientPermissions' }]
          }
        });
      }
      throw new Error(`Unexpected URL: ${url}`);
    };

    const res = await socialAnalytics.getChannelPlatformAnalytics(
      { key: 'SIGNAL', platform: 'youtube', forceRefresh: true },
      { storePath, envPath, useProcessEnv: false, oauthClientFactory: makeMockOAuthFactory(), fetchImpl }
    );
    assert.equal(res.ok, false);
    assert.equal(res.needsReauth, true);
    assert.equal(res.apiDisabled, false);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('local-downloader routes and synced Studio UI expose Son 5 Video Analizi buttons and modal cleanly', () => {
  const root = path.join(__dirname, '..');
  const serverSrc = fs.readFileSync(path.join(root, 'local-downloader.js'), 'utf8');
  assert.match(serverSrc, /\/api\/social-accounts\/:key\/analytics/);

  const idx = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const pubIdx = fs.readFileSync(path.join(root, 'public', 'index.html'), 'utf8');
  assert.equal(idx, pubIdx, 'index.html and public/index.html must remain byte-for-byte synced');

  assert.match(idx, /openSocialAnalytics\('/);
  assert.match(idx, /id="accAnalyticsModal"/);
  assert.match(idx, /Son 5 Video Analizi/);
  assert.match(idx, /function renderAnalyticsRetentionSvg\(/);

  const scriptRegex = /<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi;
  let match;
  let count = 0;
  while ((match = scriptRegex.exec(idx)) !== null) {
    count += 1;
    assert.doesNotThrow(() => new vm.Script(match[1]), `Inline script #${count} must compile cleanly`);
  }
  assert.ok(count > 0);
});
