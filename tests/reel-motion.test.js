const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const test = require('node:test');
const motion = require('../reel-motion');

test('the opening under two seconds stays a still', () => {
  assert.equal(motion.pickOpening([{ start: 0, end: 1.4 }]), null);
});

test('the opening clip is three or four seconds', () => {
  assert.equal(motion.pickOpening([{ start: 0, end: 3.8 }]).seconds, 4);
  assert.equal(motion.pickOpening([{ start: 1, end: 4.2 }]).seconds, 3);
  assert.equal(motion.pickOpening([{ start: 0, end: 2.2 }]).seconds, 2);
});

test('the motion line keeps the photograph and bars injury', () => {
  const line = motion.motionPrompt('A girl walks the dark highway.');
  assert.match(line, /dark highway/);
  assert.match(line, /no blood/i);
  assert.match(line, /comes to life/);
});

test('the runway body is a vertical gen4 turbo clip', () => {
  const body = motion.requestBody('abc', 'push closer', 4);
  assert.equal(body.model, 'gen4_turbo');
  assert.equal(body.ratio, '720:1280');
  assert.equal(body.duration, 4);
  assert.equal(body.promptImage, 'data:image/jpeg;base64,abc');
});

test('the fourth new video in a day is refused and a repeat is kept', () => {
  const day = '2026-11-30';
  let store = { day, ids: ['a', 'b', 'c'] };
  assert.equal(motion.quotaAllows(store, day, 'd', 3).allow, false);
  assert.equal(motion.quotaAllows(store, day, 'a', 3).repeat, true);
  store = motion.rememberClip({ day: '2026-11-29', ids: ['old'] }, day, 'fresh');
  assert.deepEqual(store.ids, ['fresh']);
});

test('a finished clip is not requested again for the same job', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'motion-'));
  const storeFile = path.join(dir, 'quota.json');
  const raw = path.join(dir, 'shot_0_motion.mp4');
  const image = path.join(dir, 'shot_0.jpg');
  fs.writeFileSync(image, Buffer.alloc(3000, 1));
  fs.writeFileSync(raw, Buffer.alloc(3000, 2));
  motion.writeStore(storeFile, { day: motion.istanbulDay(new Date('2026-11-30T12:00:00Z')), ids: ['job-1'] });
  let called = 0;
  const plan = await motion.prepare({
    shots: [{ start: 0, end: 3.6, visual_prompt: 'highway' }],
    jobId: 'job-1',
    imagePath: image,
    rawDest: raw,
    storeFile,
    now: new Date('2026-11-30T12:00:00Z'),
    env: { RUNWAY_API_KEY: 'secret-key', MOTION_CLIP: '1' },
    visual: 'highway',
    fetchImpl: async () => { called += 1; return { ok: false, status: 500, json: async () => ({}) }; }
  });
  assert.equal(called, 0);
  assert.equal(plan.reused, true);
  assert.equal(plan.seconds, 4);
});

test('a successful clip is counted once', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'motion-'));
  const storeFile = path.join(dir, 'quota.json');
  const raw = path.join(dir, 'shot_0_motion.mp4');
  const image = path.join(dir, 'shot_0.jpg');
  fs.writeFileSync(image, Buffer.alloc(3000, 1));
  const calls = [];
  const plan = await motion.prepare({
    shots: [{ start: 0, end: 4 }],
    jobId: 'job-2',
    imagePath: image,
    rawDest: raw,
    storeFile,
    now: new Date('2026-11-30T09:00:00Z'),
    env: { RUNWAY_API_KEY: 'secret-key' },
    visual: 'a quiet road',
    pollMs: 0,
    sleep: async () => {},
    fetchImpl: async (url, init) => {
      calls.push(url);
      if (String(url).endsWith('/image_to_video')) {
        const sent = JSON.parse(init.body);
        assert.equal(sent.duration, 4);
        assert.equal(init.headers.Authorization, 'Bearer secret-key');
        return { ok: true, status: 200, json: async () => ({ id: 'task-1' }) };
      }
      if (String(url).includes('/tasks/')) {
        return { ok: true, json: async () => ({ status: 'SUCCEEDED', output: ['https://cdn.example/clip.mp4'] }) };
      }
      return { ok: true, arrayBuffer: async () => new Uint8Array(3000).buffer };
    }
  });
  assert.equal(plan.reused, false);
  assert.equal(fs.readFileSync(storeFile, 'utf8').includes('job-2'), true);
  assert.equal(calls.length, 3);
});
