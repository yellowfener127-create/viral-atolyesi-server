const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const accounts = require('../social-accounts');

function makeSandbox() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'social-acc-'));
  const envPath = path.join(dir, '.env');
  const storePath = path.join(dir, 'social-accounts.json');
  fs.writeFileSync(envPath, [
    '# Mevcut ayarlar',
    'META_GRAPH_VERSION=v21.0',
    'ELEVENLABS_API_KEY=keep-me-intact',
    'FACEBOOK_EPOCH_PAGE_ID=1184524904733840',
    'FACEBOOK_EPOCH_ACCESS_TOKEN=epoch-fb-tok',
    'INSTAGRAM_EPOCH_ACCOUNT_ID=17841429053053134',
    'INSTAGRAM_EPOCH_ACCESS_TOKEN=epoch-ig-tok',
    'YOUTUBE_EPOCH_REFRESH_TOKEN=epoch-yt-tok',
    'YOUTUBE_CLIENT_ID=yt-client',
    'YOUTUBE_CLIENT_SECRET=yt-secret',
    ''
  ].join('\n'), 'utf8');
  return { dir, envPath, storePath };
}

test('listAccounts hydrates Chaos, Therapy, Epoch automatically from .env', () => {
  const { envPath, storePath } = makeSandbox();
  const res = accounts.listAccounts({ envPath, storePath, useProcessEnv: false });
  assert.equal(res.ok, true);
  assert.equal(res.youtubeClientReady, true);
  assert.deepEqual(res.channels.map((c) => c.key), ['EPOCH', 'CHAOS', 'THERAPY']);
  const epoch = res.channels[0];
  assert.equal(epoch.facebook.pageId, '1184524904733840');
  assert.equal(epoch.facebook.token, 'epoch-fb-tok');
  assert.equal(epoch.facebook.enabled, true);
  assert.equal(epoch.instagram.accountId, '17841429053053134');
  assert.equal(epoch.youtube.refreshToken, 'epoch-yt-tok');
  const chaos = res.channels[1];
  assert.equal(chaos.facebook.enabled, false);
});

test('saveChannel updates .env cleanly without touching unrelated keys and supports passive toggle', () => {
  const { envPath, storePath } = makeSandbox();
  // Disable Facebook on Epoch: keeps token stored in JSON, clears active .env so scheduler skips it
  accounts.saveChannel('EPOCH', {
    facebook: { name: 'Epoch Lab FB', pageId: '1184524904733840', token: 'epoch-fb-tok', enabled: false },
    instagram: { name: '@epochllab', accountId: '99999', token: 'new-ig-tok', enabled: true }
  }, { envPath, storePath, useProcessEnv: false });

  const envMap = accounts.parseEnvFile(envPath);
  assert.equal(envMap.ELEVENLABS_API_KEY, 'keep-me-intact');
  assert.equal(envMap.FACEBOOK_EPOCH_PAGE_ID, '');
  assert.equal(envMap.FACEBOOK_EPOCH_ACCESS_TOKEN, '');
  assert.equal(envMap.INSTAGRAM_EPOCH_ACCOUNT_ID, '99999');
  assert.equal(envMap.INSTAGRAM_EPOCH_ACCESS_TOKEN, 'new-ig-tok');

  // Saved token stays intact in store when re-reading for UI
  const loaded = accounts.listAccounts({ envPath, storePath, useProcessEnv: false });
  const epoch = loaded.channels[0];
  assert.equal(epoch.facebook.enabled, false);
  assert.equal(epoch.facebook.name, 'Epoch Lab FB');
  assert.equal(epoch.facebook.token, 'epoch-fb-tok');

  // Re-enable Facebook restores active .env immediately
  accounts.saveChannel('EPOCH', {
    facebook: { enabled: true }
  }, { envPath, storePath, useProcessEnv: false });
  const restored = accounts.parseEnvFile(envPath);
  assert.equal(restored.FACEBOOK_EPOCH_PAGE_ID, '1184524904733840');
  assert.equal(restored.FACEBOOK_EPOCH_ACCESS_TOKEN, 'epoch-fb-tok');
});

test('addChannel and deleteChannel manage custom brands and sync FACEBOOK_SOURCE_DIRS', () => {
  const { envPath, storePath } = makeSandbox();
  const added = accounts.addChannel({ name: 'Bilim Köşesi' }, { envPath, storePath, useProcessEnv: false });
  assert.equal(added.channel.key, 'BILIM_KOSESI');
  assert.equal(added.channel.slot, '23:30');
  assert.equal(added.channels.length, 4);

  accounts.saveChannel('BILIM_KOSESI', {
    facebook: { name: 'Bilim FB', pageId: '555111', token: 'bilim-tok', enabled: true }
  }, { envPath, storePath, useProcessEnv: false });

  const envAfterAdd = accounts.parseEnvFile(envPath);
  assert.equal(envAfterAdd.FACEBOOK_BILIM_KOSESI_PAGE_ID, '555111');
  assert.equal(envAfterAdd.FACEBOOK_BILIM_KOSESI_ACCESS_TOKEN, 'bilim-tok');
  assert.match(envAfterAdd.FACEBOOK_SOURCE_DIRS, /Bilim Köşesi/);

  assert.throws(() => accounts.deleteChannel('EPOCH', { envPath, storePath, useProcessEnv: false }), /silinemez/);
  const deleted = accounts.deleteChannel('BILIM_KOSESI', { envPath, storePath, useProcessEnv: false });
  assert.equal(deleted.channels.length, 3);
  const envAfterDel = accounts.parseEnvFile(envPath);
  assert.equal(envAfterDel.FACEBOOK_BILIM_KOSESI_PAGE_ID, '');
  assert.equal(envAfterDel.FACEBOOK_SOURCE_DIRS.includes('Bilim Köşesi'), false);
});

test('testFacebookConnection reports valid page, scopes, and development-mode public warning', async () => {
  const { envPath, storePath } = makeSandbox();
  const fakeFetch = async (url) => {
    if (String(url).includes('/1184524904733840?fields=')) {
      return new Response(JSON.stringify({ id: '1184524904733840', name: 'Epoch Lab', is_published: true }), { status: 200 });
    }
    if (String(url).includes('/debug_token')) {
      return new Response(JSON.stringify({
        data: { is_valid: true, type: 'PAGE', app_id: '123', application: 'viralllatolyesi', scopes: ['pages_manage_posts', 'pages_read_engagement'] }
      }), { status: 200 });
    }
    if (String(url).includes('/video_reels')) {
      return new Response(JSON.stringify({ data: [{ id: 'vid-1', views: 1 }] }), { status: 200 });
    }
    if (String(url).includes('https://www.facebook.com/reel/vid-1/')) {
      return new Response('<html><head><title>Facebook</title></head></html>', { status: 200 });
    }
    return new Response('{}', { status: 404 });
  };
  const res = await accounts.testFacebookConnection(
    { key: 'EPOCH' },
    { envPath, storePath, useProcessEnv: false, fetchImpl: fakeFetch }
  );
  assert.equal(res.ok, true);
  assert.equal(res.pageName, 'Epoch Lab');
  assert.equal(res.publicVisible, false);
  assert.equal(res.warnings.length, 1);
  assert.match(res.warnings[0], /Development Mode|Geliştirme Modunda/i);
});

test('passive platform toggle blocks auto-push in brand-publish even when shared fallback tokens exist', async () => {
  const brandPublish = require('../brand-publish');
  const { dir, envPath, storePath } = makeSandbox();
  const epochDir = path.join(dir, 'Epoch Lab');
  fs.mkdirSync(epochDir, { recursive: true });
  const mp4 = path.join(epochDir, 'demo story.mp4');
  fs.writeFileSync(mp4, 'video');
  const old = new Date(Date.now() - 5 * 60 * 1000);
  fs.utimesSync(mp4, old, old);

  // Mark Facebook as Pasif, keep Instagram & YouTube Aktif
  accounts.saveChannel('EPOCH', {
    facebook: { enabled: false },
    instagram: { accountId: 'ig-1', token: 'ig-tok', enabled: true },
    youtube: { refreshToken: 'yt-tok', enabled: true }
  }, { envPath, storePath, useProcessEnv: false });

  const prev = {
    store: process.env.SOCIAL_ACCOUNTS_STORE,
    dirs: process.env.FACEBOOK_SOURCE_DIRS,
    slots: process.env.FACEBOOK_POST_SLOTS,
    fbSharedId: process.env.FACEBOOK_PAGE_ID,
    fbSharedTok: process.env.FACEBOOK_PAGE_TOKEN,
    fbEpochId: process.env.FACEBOOK_EPOCH_PAGE_ID,
    fbEpochTok: process.env.FACEBOOK_EPOCH_ACCESS_TOKEN,
    igEpochId: process.env.INSTAGRAM_EPOCH_ACCOUNT_ID,
    igEpochTok: process.env.INSTAGRAM_EPOCH_ACCESS_TOKEN,
    ytEpochTok: process.env.YOUTUBE_EPOCH_REFRESH_TOKEN
  };
  process.env.SOCIAL_ACCOUNTS_STORE = storePath;
  process.env.FACEBOOK_SOURCE_DIRS = epochDir;
  process.env.FACEBOOK_POST_SLOTS = '22:00';
  process.env.FACEBOOK_PAGE_ID = 'shared-fb-should-not-fire';
  process.env.FACEBOOK_PAGE_TOKEN = 'shared-fb-tok';
  process.env.FACEBOOK_EPOCH_PAGE_ID = 'epoch-fb-should-not-fire';
  process.env.FACEBOOK_EPOCH_ACCESS_TOKEN = 'epoch-fb-tok';
  process.env.INSTAGRAM_EPOCH_ACCOUNT_ID = 'ig-1';
  process.env.INSTAGRAM_EPOCH_ACCESS_TOKEN = 'ig-tok';
  process.env.YOUTUBE_EPOCH_REFRESH_TOKEN = 'yt-tok';

  const pushed = [];
  try {
    const res = await brandPublish.tick({
      force: true,
      silent: true,
      downloadDir: dir,
      stateFile: path.join(dir, 'publish-state.json'),
      parts: { date: '2026-12-03', hour: 22, minute: 0 },
      now: new Date(),
      gapMs: 0,
      postFacebook: async () => { pushed.push('facebook'); return { id: 'fb' }; },
      postInstagram: async () => { pushed.push('instagram'); return { id: 'ig' }; },
      postYouTube: async () => { pushed.push('youtube'); return { id: 'yt' }; }
    });
    assert.deepEqual(pushed, ['instagram', 'youtube']);
    assert.equal(res.logs.some((r) => r.platform === 'facebook' && r.event === 'skipped' && /Pasif/i.test(r.message)), true);
  } finally {
    const restore = (k, v) => { if (v === undefined) delete process.env[k]; else process.env[k] = v; };
    restore('SOCIAL_ACCOUNTS_STORE', prev.store);
    restore('FACEBOOK_SOURCE_DIRS', prev.dirs);
    restore('FACEBOOK_POST_SLOTS', prev.slots);
    restore('FACEBOOK_PAGE_ID', prev.fbSharedId);
    restore('FACEBOOK_PAGE_TOKEN', prev.fbSharedTok);
    restore('FACEBOOK_EPOCH_PAGE_ID', prev.fbEpochId);
    restore('FACEBOOK_EPOCH_ACCESS_TOKEN', prev.fbEpochTok);
    restore('INSTAGRAM_EPOCH_ACCOUNT_ID', prev.igEpochId);
    restore('INSTAGRAM_EPOCH_ACCESS_TOKEN', prev.igEpochTok);
    restore('YOUTUBE_EPOCH_REFRESH_TOKEN', prev.ytEpochTok);
  }
});
