const assert = require('node:assert/strict');
const test = require('node:test');
const intro = require('../therapy-intro');

test('bright green is the card and wood is not', () => {
  assert.equal(intro.isGreen(0, 255, 0), true);
  assert.equal(intro.isGreen(40, 180, 30), true);
  assert.equal(intro.isGreen(120, 80, 40), false);
  assert.equal(intro.isGreen(220, 190, 160), false);
});

test('the cover is painted only inside the green card', () => {
  const width = 40;
  const height = 30;
  const frame = Buffer.alloc(width * height * 3, 30);
  for (let y = 8; y < 24; y++) {
    for (let x = 10; x < 30; x++) {
      const i = (y * width + x) * 3;
      frame[i] = 0;
      frame[i + 1] = 255;
      frame[i + 2] = 0;
    }
  }
  const cover = Buffer.alloc(width * height * 3);
  for (let i = 0; i < cover.length; i += 3) {
    cover[i] = 10;
    cover[i + 1] = 20;
    cover[i + 2] = 200;
  }
  assert.equal(intro.paintFrame(frame, cover, width, height, width, height), true);
  assert.equal(frame[(12 * width + 16) * 3 + 2], 200);
  assert.equal(frame[0], 30);
  assert.equal(frame[(12 * width + 2) * 3], 30);
});

test('the handoff into the story is a local 0.80s fade', () => {
  const args = intro.joinArgs('intro.mp4', 'story.mp4', 'out.mp4', 5).join(' ');
  assert.match(args, /xfade=transition=fade:duration=0\.80:offset=4\.200/);
  assert.match(args, /-r 30/);
  assert.equal(args.includes('http'), false);
  assert.equal(intro.FADE_SEC, 0.8);
});

test('the cover prompt stays a photograph without injury', () => {
  const line = intro.coverPrompt('A quiet room in the clinic.');
  assert.match(line, /quiet room/);
  assert.match(line, /No blood/);
  assert.match(line, /No text/);
});

test('therapy and chaos share the desk intro', () => {
  assert.equal(intro.usesChannel('therapy'), true);
  assert.equal(intro.usesChannel('chaos'), true);
  assert.equal(intro.usesChannel('epoch'), false);
});

test('therapy picks randomly from the full intro pool without consecutive repeats while chaos stays unchanged', () => {
  const fs = require('fs');
  const os = require('os');
  const path = require('path');
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'therapy-pool-'));
  try {
    for (let i = 18; i <= 22; i++) {
      fs.writeFileSync(path.join(tmpDir, `Video Project ${i}.mp4`), 'stub');
    }
    const list = intro.listVideos(tmpDir);
    assert.equal(list.length, 5);

    const seen = new Set();
    let prev = '';
    for (let step = 0; step < 30; step++) {
      const picked = intro.pickVideo('therapy', { dir: tmpDir, stateFile: null });
      assert.ok(list.includes(picked));
      assert.notEqual(picked, prev, 'consecutive therapy renders must not repeat the same intro');
      prev = picked;
      seen.add(path.basename(picked));
    }
    assert.ok(seen.size >= 3, 'random pool should diversify across multiple intro videos');

    const chaosA = intro.pickVideo('chaos', { dir: tmpDir });
    const chaosB = intro.pickVideo('chaos', { dir: tmpDir });
    assert.equal(chaosA, chaosB);
    assert.equal(chaosA, intro.findVideo(tmpDir));
    assert.equal(intro.pickVideo('epoch', { dir: tmpDir }), '');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
