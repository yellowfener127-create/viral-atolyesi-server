const test = require('node:test');
const assert = require('node:assert/strict');
const variation = require('../documentary-variation');
const factory = require('../documentary-factory');
const story = require('../documentary-story');

test('consecutive scenes never repeat the same motion across 100 seeds', () => {
  for (let run = 0; run < 100; run++) {
    const plan = variation.buildVariationPlan(9, `SEED_${run}`);
    assert.equal(plan.scenes.length, 9);
    assert.equal(plan.transitions.length, 8);
    for (let i = 1; i < plan.scenes.length; i++) {
      assert.notEqual(
        plan.scenes[i].motion,
        plan.scenes[i - 1].motion,
        `adjacent scenes ${i - 1} and ${i} repeated ${plan.scenes[i].motion}`
      );
    }
    assert.ok(plan.transitions.some((t) => t.type !== 'cut'), 'multi-scene plan includes at least one non-cut transition');
  }
});

test('same seed is deterministic and empty seed generates a fresh random seed', () => {
  const a = variation.buildVariationPlan(5, 'AB12CD34');
  const b = variation.buildVariationPlan(5, 'AB12CD34');
  assert.deepEqual(a, b);

  const r1 = variation.buildVariationPlan(5);
  const r2 = variation.buildVariationPlan(5);
  assert.ok(r1.seed.length >= 6);
  assert.notEqual(r1.seed, r2.seed);
});

test('all motion modes generate valid zoompan filters and stay backward-compatible', () => {
  for (const id of variation.MOTION_IDS) {
    const vf = variation.buildMotionFilter(3.2, id, 0.28);
    assert.match(vf, /^scale=1426:2534:flags=lanczos,zoompan=fps=30:d=1:s=1080x1920:/);
    assert.match(vf, /,format=yuv420p$/);
  }
});

test('transition duration compensation preserves exact total timeline duration', () => {
  const base = [2.4, 3.1, 2.8, 1.9, 3.5];
  const plan = variation.buildVariationPlan(base.length, 'SYNC9988');
  const clamped = variation.clampTransitions(base, plan.transitions);
  const render = variation.computeRenderDurations(base, clamped);
  assert.equal(render.length, base.length);

  let totalAfterTransitions = render[0];
  for (let i = 0; i < clamped.length; i++) {
    const overlap = clamped[i].type === 'cut' ? 0 : clamped[i].duration;
    totalAfterTransitions = totalAfterTransitions + render[i + 1] - overlap;
  }
  const expected = base.reduce((sum, d) => sum + d, 0);
  assert.ok(Math.abs(totalAfterTransitions - expected) < 0.005);

  const args = variation.buildTransitionJoinArgs(
    base.map((_, i) => `shot_${i}.mp4`),
    base,
    clamped,
    'joined.mp4'
  );
  assert.ok(Array.isArray(args));
  const fc = args[args.indexOf('-filter_complex') + 1];
  assert.match(fc, /xfade=transition=/);
  assert.match(fc, /\[vout\]$/);

  const allCuts = clamped.map((t) => ({ ...t, type: 'cut', duration: 0 }));
  assert.equal(variation.buildTransitionJoinArgs(['a.mp4', 'b.mp4'], [2, 2], allCuts, 'out.mp4'), null);
});

test('therapy visuals use clean bright informative style without affecting epoch or chaos', () => {
  const therapyLock = factory.styleLockFor('therapy');
  const epochLock = factory.styleLockFor('epoch');
  const chaosLock = factory.styleLockFor('chaos');
  assert.match(therapyLock, /clean informative editorial photograph/i);
  assert.match(therapyLock, /bright balanced/i);
  assert.match(therapyLock, /no watermark/i);
  assert.equal(/clinical|horror|dark/i.test(therapyLock), false);
  assert.match(epochLock, /period documentary photograph/i);
  assert.match(chaosLock, /cinematic documentary photograph/i);

  const shotPrompt = story.therapyMomentShotPrompt('Yawning cools an overworked brain.', 9);
  assert.match(shotPrompt, /scenario-focused/i);
  assert.match(shotPrompt, /NOT dark psychology/i);
  assert.match(shotPrompt, /NO watermarks/i);

  const plan = factory.planFromReelScenes([
    { narration: 'Yawning helps gently cool down an overworked brain.' }
  ], 'therapy');
  assert.equal(plan.music_mood, 'science');
  assert.match(plan.scenes[0].image_prompt, /Clean informative vertical editorial photograph/i);
  assert.equal(/No blood/i.test(plan.scenes[0].image_prompt), false);
});
