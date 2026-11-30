const assert = require('node:assert/strict');
const test = require('node:test');
const motion = require('../reel-motion');

test('the opening clip is a local vertical zoom with shake', () => {
  const args = motion.openingArgs('plate.png', 'shot.jpg', 'out.mp4', 3.2).join(' ');
  assert.match(args, /overlay=150:620/);
  assert.match(args, /zoompan=fps=30/);
  assert.match(args, /s=1080x1920/);
  assert.match(args, /sin\(on\/8\)/);
  assert.match(args, /-r 30/);
  assert.equal(args.includes('runway'), false);
  assert.equal(args.includes('http'), false);
});

test('the desk is drawn locally unless a table image is selected', () => {
  const args = motion.plateArgs('desk.png').join(' ');
  if (motion.selectedTable()) {
    assert.match(args, /scale=1080:1920/);
  } else {
    assert.match(args, /color=c=0x6a4a2e/);
    assert.match(args, /overlay=0:1100/);
  }
  assert.equal(args.includes('http'), false);
  assert.equal(motion.createRunwayClip, undefined);
  assert.equal(motion.quotaAllows, undefined);
});
