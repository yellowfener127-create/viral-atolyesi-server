const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');

const socialAccounts = require('../social-accounts');

function makeTempEnv() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'va-yt-oauth-'));
  const storePath = path.join(dir, 'social-accounts.json');
  const envPath = path.join(dir, '.env');
  fs.writeFileSync(
    envPath,
    'YOUTUBE_CLIENT_ID=test-client-id.apps.googleusercontent.com\nYOUTUBE_CLIENT_SECRET=test-client-secret\n',
    'utf8'
  );
  return { dir, storePath, envPath };
}

test('buildYouTubeAuthUrl builds offline consent URL with required scopes and state', () => {
  const { dir, storePath, envPath } = makeTempEnv();
  try {
    let capturedOpts = null;
    const result = socialAccounts.buildYouTubeAuthUrl(
      {
        key: 'CHAOS',
        redirectUri: 'http://localhost:8787/api/social-accounts/youtube/callback',
        state: 'csrf_state_123'
      },
      {
        storePath,
        envPath,
        useProcessEnv: false,
        oauthClientFactory: ({ clientId, clientSecret, redirectUri }) => ({
          generateAuthUrl(opts) {
            capturedOpts = { clientId, clientSecret, redirectUri, opts };
            return `https://accounts.google.com/o/oauth2/v2/auth?state=${opts.state}&access_type=${opts.access_type}`;
          }
        })
      }
    );

    assert.equal(result.ok, true);
    assert.equal(result.key, 'CHAOS');
    assert.equal(result.redirectUri, 'http://localhost:8787/api/social-accounts/youtube/callback');
    assert.match(result.url, /^https:\/\/accounts\.google\.com\/o\/oauth2\/v2\/auth\?/);
    assert.equal(capturedOpts.clientId, 'test-client-id.apps.googleusercontent.com');
    assert.equal(capturedOpts.clientSecret, 'test-client-secret');
    assert.equal(capturedOpts.opts.access_type, 'offline');
    assert.equal(capturedOpts.opts.prompt, 'consent select_account');
    assert.equal(capturedOpts.opts.include_granted_scopes, true);
    assert.deepEqual(capturedOpts.opts.scope, [
      'https://www.googleapis.com/auth/youtube.upload',
      'https://www.googleapis.com/auth/youtube.readonly',
      'https://www.googleapis.com/auth/yt-analytics.readonly'
    ]);
    assert.equal(capturedOpts.opts.state, 'csrf_state_123');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('buildYouTubeAuthUrl rejects unknown channel or missing OAuth credentials', () => {
  const { dir, storePath, envPath } = makeTempEnv();
  try {
    assert.throws(
      () => socialAccounts.buildYouTubeAuthUrl({ key: 'NONEXISTENT', state: 'abc' }, { storePath, envPath, useProcessEnv: false }),
      /Kanal bulunamadı/
    );

    const emptyEnv = path.join(dir, 'empty.env');
    fs.writeFileSync(emptyEnv, '', 'utf8');
    assert.throws(
      () => socialAccounts.buildYouTubeAuthUrl({ key: 'CHAOS', state: 'abc' }, { storePath, envPath: emptyEnv, useProcessEnv: false }),
      /YOUTUBE_CLIENT_ID/
    );
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('exchangeYouTubeAuthCode saves new refresh token to store and .env and fills channel metadata', async () => {
  const { dir, storePath, envPath } = makeTempEnv();
  try {
    let seenCode = null;
    const saved = await socialAccounts.exchangeYouTubeAuthCode(
      {
        key: 'CHAOS',
        code: '4/0MockAuthCode',
        redirectUri: 'http://localhost:8787/api/social-accounts/youtube/callback'
      },
      {
        storePath,
        envPath,
        useProcessEnv: false,
        oauthClientFactory: () => ({
          async getToken(code) {
            seenCode = code;
            return {
              tokens: {
                access_token: 'ya29.mock-access-token',
                refresh_token: '1//09-fresh-refresh-token'
              }
            };
          }
        }),
        fetchImpl: async (url, init) => {
          assert.match(String(url), /youtube\/v3\/channels\?part=snippet&mine=true/);
          assert.equal(init.headers.Authorization, 'Bearer ya29.mock-access-token');
          return {
            ok: true,
            status: 200,
            async json() {
              return {
                items: [{ id: 'UC_CHAOS_12345', snippet: { title: 'Chaos Lab Official' } }]
              };
            }
          };
        }
      }
    );

    assert.equal(seenCode, '4/0MockAuthCode');
    assert.equal(saved.ok, true);
    assert.equal(saved.key, 'CHAOS');
    assert.equal(saved.channelId, 'UC_CHAOS_12345');
    assert.equal(saved.channelTitle, 'Chaos Lab Official');
    assert.equal(saved.channel.youtube.enabled, true);
    assert.equal(saved.channel.youtube.refreshToken, '1//09-fresh-refresh-token');

    const envMap = socialAccounts.parseEnvFile(envPath);
    assert.equal(envMap.YOUTUBE_CHAOS_REFRESH_TOKEN, '1//09-fresh-refresh-token');

    const rawStore = JSON.parse(fs.readFileSync(storePath, 'utf8'));
    assert.equal(rawStore.channels.CHAOS.youtube.channelId, 'UC_CHAOS_12345');
    assert.equal(rawStore.channels.CHAOS.youtube.name, 'Chaos Lab Official');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('exchangeYouTubeAuthCode fails clearly when Google omits refresh_token', async () => {
  const { dir, storePath, envPath } = makeTempEnv();
  try {
    await assert.rejects(
      () => socialAccounts.exchangeYouTubeAuthCode(
        { key: 'THERAPY', code: '4/0NoRefresh' },
        {
          storePath,
          envPath,
          useProcessEnv: false,
          oauthClientFactory: () => ({
            async getToken() {
              return { tokens: { access_token: 'ya29.only-access' } };
            }
          })
        }
      ),
      /Refresh Token döndürmedi/
    );
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('testYouTubeConnection handles valid token and flags invalid_grant cleanly', async () => {
  const { dir, storePath, envPath } = makeTempEnv();
  try {
    const okRes = await socialAccounts.testYouTubeConnection(
      { key: 'CHAOS', refreshToken: '1//09-valid-token' },
      {
        storePath,
        envPath,
        useProcessEnv: false,
        oauthClientFactory: () => ({
          setCredentials(c) { this.creds = c; },
          async getAccessToken() {
            assert.equal(this.creds.refresh_token, '1//09-valid-token');
            return { token: 'ya29.valid-access' };
          }
        }),
        fetchImpl: async () => ({
          ok: true,
          status: 200,
          async json() {
            return { items: [{ id: 'UC_OK_99', snippet: { title: 'Chaos Lab' } }] };
          }
        })
      }
    );
    assert.equal(okRes.ok, true);
    assert.equal(okRes.channelTitle, 'Chaos Lab');
    assert.equal(okRes.channelId, 'UC_OK_99');
    assert.match(okRes.summary, /Chaos Lab/);

    const badRes = await socialAccounts.testYouTubeConnection(
      { key: 'CHAOS', refreshToken: '1//09-expired-token' },
      {
        storePath,
        envPath,
        useProcessEnv: false,
        oauthClientFactory: () => ({
          setCredentials() {},
          async getAccessToken() {
            const err = new Error('invalid_grant');
            err.response = { data: { error: 'invalid_grant', error_description: 'Token has been expired or revoked.' } };
            throw err;
          }
        })
      }
    );
    assert.equal(badRes.ok, false);
    assert.equal(badRes.invalidGrant, true);
    assert.match(badRes.error, /invalid_grant/i);
    assert.match(badRes.error, /YouTube Yeniden Bağla \(OAuth\)/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('local-downloader routes and synced Studio UI expose YouTube OAuth reconnect & test', () => {
  const root = path.join(__dirname, '..');
  const serverSrc = fs.readFileSync(path.join(root, 'local-downloader.js'), 'utf8');
  assert.match(serverSrc, /\/api\/social-accounts\/youtube\/auth-url/);
  assert.match(serverSrc, /\/api\/social-accounts\/youtube\/callback/);
  assert.match(serverSrc, /\/api\/social-accounts\/test-youtube/);
  assert.match(serverSrc, /va-youtube-oauth-done/);

  const idx = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const pubIdx = fs.readFileSync(path.join(root, 'public', 'index.html'), 'utf8');
  assert.equal(idx, pubIdx, 'index.html and public/index.html must remain byte-for-byte synced');

  assert.match(idx, /YouTube Yeniden Bağla \(OAuth\)/);
  assert.match(idx, /function reconnectSocialYouTube\(/);
  assert.match(idx, /function testSocialYouTube\(/);
  assert.match(idx, /va-youtube-oauth-done/);

  const scriptRegex = /<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi;
  let match;
  let count = 0;
  while ((match = scriptRegex.exec(idx)) !== null) {
    count += 1;
    assert.doesNotThrow(() => new vm.Script(match[1]), `Inline script #${count} must compile cleanly`);
  }
  assert.ok(count > 0);
  assert.match(serverSrc, /\/api\/social-accounts\/youtube\/oauth-app/);
  assert.match(idx, /id="accYtGlobalClientId"/);
  assert.match(idx, /id="accYtGlobalClientSecret"/);
  assert.match(idx, /function saveYouTubeOAuthApp\(/);
  assert.match(idx, /-yt-client-secret/);
});

test('fresh .env client secret overrides stale process.env and empty inputs never clobber saved secrets', async () => {
  const { dir, storePath, envPath } = makeTempEnv();
  const prevSecret = process.env.YOUTUBE_CLIENT_SECRET;
  const prevId = process.env.YOUTUBE_CLIENT_ID;
  try {
    // Simulate stale boot-time process.env vs freshly updated .env on disk
    process.env.YOUTUBE_CLIENT_ID = 'stale-boot-client-id';
    process.env.YOUTUBE_CLIENT_SECRET = 'GOCSPX-stale-boot-secret';
    fs.writeFileSync(
      envPath,
      'YOUTUBE_CLIENT_ID=fresh-env-client-id.apps.googleusercontent.com\nYOUTUBE_CLIENT_SECRET="GOCSPX-fresh-env-secret"\n',
      'utf8'
    );

    const seenClients = [];
    const resFresh = await socialAccounts.testYouTubeConnection(
      { key: 'CHAOS', refreshToken: '1//09-tok', clientId: '', clientSecret: '' },
      {
        storePath,
        envPath,
        useProcessEnv: true,
        oauthClientFactory: (cfg) => {
          seenClients.push(cfg);
          return {
            setCredentials() {},
            async getAccessToken() { return { token: 'ya29.ok' }; }
          };
        },
        fetchImpl: async () => ({ ok: true, status: 200, async json() { return { items: [] }; } })
      }
    );
    assert.equal(resFresh.ok, true);
    assert.equal(seenClients[0].clientId, 'fresh-env-client-id.apps.googleusercontent.com');
    assert.equal(seenClients[0].clientSecret, 'GOCSPX-fresh-env-secret');

    // Explicit UI input overrides saved .env immediately on test
    const resInput = await socialAccounts.testYouTubeConnection(
      { key: 'CHAOS', refreshToken: '1//09-tok', clientId: 'ui-cid', clientSecret: 'GOCSPX-ui-secret' },
      {
        storePath,
        envPath,
        useProcessEnv: true,
        oauthClientFactory: (cfg) => {
          seenClients.push(cfg);
          return {
            setCredentials() {},
            async getAccessToken() { return { token: 'ya29.ok2' }; }
          };
        },
        fetchImpl: async () => ({ ok: true, status: 200, async json() { return { items: [] }; } })
      }
    );
    assert.equal(resInput.ok, true);
    assert.equal(resInput.credentialSource, 'input');
    assert.equal(seenClients[1].clientId, 'ui-cid');
    assert.equal(seenClients[1].clientSecret, 'GOCSPX-ui-secret');
  } finally {
    if (prevId === undefined) delete process.env.YOUTUBE_CLIENT_ID; else process.env.YOUTUBE_CLIENT_ID = prevId;
    if (prevSecret === undefined) delete process.env.YOUTUBE_CLIENT_SECRET; else process.env.YOUTUBE_CLIENT_SECRET = prevSecret;
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('saveYouTubeOAuthApp and per-channel clientSecret persist cleanly and invalid_client is flagged', async () => {
  const { dir, storePath, envPath } = makeTempEnv();
  try {
    const savedApp = socialAccounts.saveYouTubeOAuthApp(
      { clientId: '  global-cid.apps.googleusercontent.com  ', clientSecret: ' "GOCSPX-global-new-secret" ' },
      { storePath, envPath, useProcessEnv: false }
    );
    assert.equal(savedApp.ok, true);
    assert.equal(savedApp.youtubeClientId, 'global-cid.apps.googleusercontent.com');
    assert.equal(savedApp.youtubeClientSecretSet, true);

    const envMap1 = socialAccounts.parseEnvFile(envPath);
    assert.equal(envMap1.YOUTUBE_CLIENT_ID, 'global-cid.apps.googleusercontent.com');
    assert.equal(envMap1.YOUTUBE_CLIENT_SECRET, 'GOCSPX-global-new-secret');

    // Per-channel override takes precedence for that channel only
    socialAccounts.saveChannel(
      'CHAOS',
      { youtube: { refreshToken: '1//09-chaos', clientId: 'chaos-cid', clientSecret: 'GOCSPX-chaos-secret', enabled: true } },
      { storePath, envPath, useProcessEnv: false }
    );
    const chaosCreds = socialAccounts.getYouTubeOAuthCredentials({ key: 'CHAOS', storePath, envPath, useProcessEnv: false });
    const therapyCreds = socialAccounts.getYouTubeOAuthCredentials({ key: 'THERAPY', storePath, envPath, useProcessEnv: false });
    assert.equal(chaosCreds.clientId, 'chaos-cid');
    assert.equal(chaosCreds.clientSecret, 'GOCSPX-chaos-secret');
    assert.equal(chaosCreds.source, 'channel');
    assert.equal(therapyCreds.clientId, 'global-cid.apps.googleusercontent.com');
    assert.equal(therapyCreds.clientSecret, 'GOCSPX-global-new-secret');

    // invalid_client detection
    const invalidRes = await socialAccounts.testYouTubeConnection(
      { key: 'THERAPY', refreshToken: '1//09-any' },
      {
        storePath,
        envPath,
        useProcessEnv: false,
        oauthClientFactory: () => ({
          setCredentials() {},
          async getAccessToken() {
            const err = new Error('invalid_client');
            err.response = { data: { error: 'invalid_client', error_description: 'The provided client secret is invalid.' } };
            throw err;
          }
        })
      }
    );
    assert.equal(invalidRes.ok, false);
    assert.equal(invalidRes.invalidClient, true);
    assert.equal(invalidRes.invalidGrant, false);
    assert.match(invalidRes.error, /invalid_client/i);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
