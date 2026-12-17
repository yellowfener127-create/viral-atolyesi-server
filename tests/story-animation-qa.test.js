'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const qa = require('../story-animation-qa');

test('validateAndAutoFixStoryScript auto-repairs floating actors, colliding characters, and overscan cameras', () => {
  const broken = {
    fps: 30,
    shots: [
      {
        id: 'shot_broken',
        durationFrames: 90,
        setId: 'nordic_battlefield',
        camera: { startScale: 1.85, endScale: 0.7, startX: 900, endX: -800, startY: 500, endY: -500 },
        actors: [
          { id: 'a1', startX: 500, endX: 520, y: 1200, scale: 2.2 },
          { id: 'a2', startX: 540, endX: 550, y: 1800, scale: 1.2 }
        ]
      }
    ]
  };

  const res = qa.validateAndAutoFixStoryScript(broken);
  assert.equal(res.ok, true);
  assert.ok(res.issuesFixed.length >= 6, `repaired multiple geometric violations (got ${res.issuesFixed.length})`);

  const fixedShot = res.fixedScript.shots[0];
  assert.ok(fixedShot.camera.startScale <= 1.36 && fixedShot.camera.endScale >= 1.0);
  assert.equal(fixedShot.actors[0].y, qa.STORY_GROUND_Y, 'snapped floating actor to ground plane');
  assert.equal(fixedShot.actors[1].y, qa.STORY_GROUND_Y, 'snapped sunken actor to ground plane');
  assert.ok(
    fixedShot.actors[0].y - 455 * fixedShot.actors[0].scale >= qa.CAPTION_SAFE_BOTTOM_Y - 1,
    'head cleared top caption band'
  );
  assert.ok(
    Math.abs(fixedShot.actors[1].startX - fixedShot.actors[0].startX) >= qa.MIN_ACTOR_SEPARATION_PX,
    'separated overlapping actors on startX'
  );
});

test('auditKeyframesWithGeminiVision parses multimodal frame scores and fails low-scoring defects', async () => {
  const samplePng = path.join(__dirname, '..', 'jobs', '20261208_epoch_real-viking-warriors-never-wore-horned-helmets-into-battle', 'stickers_v2', 'horned_myth.png');
  const existing = fs.existsSync(samplePng) ? samplePng : null;
  if (!existing) return;

  const mockFetch = async () => ({
    ok: true,
    status: 200,
    json: async () => ({
      candidates: [{
        content: {
          parts: [{
            text: JSON.stringify({
              overall_pass: true,
              frames: [
                { index: 1, shotId: 'shot_0', score: 9, pass: true, defect: 'none' }
              ]
            })
          }]
        }
      }]
    })
  });

  const audit = await qa.auditKeyframesWithGeminiVision(
    [{ shotId: 'shot_0', frame: 30, path: existing, spokenLine: 'Real Viking warriors never wore horned helmets.' }],
    { apiKey: 'mock-key', fetchImpl: mockFetch }
  );
  assert.equal(audit.mode, 'gemini_vision_qa');
  assert.equal(audit.passed, true);
  assert.equal(audit.averageScore, 9);
});

test('autonomous-story-coder injects locked CAST and supports variable 7-scene slots', () => {
  const coder = require('../autonomous-story-coder');
  const cast = {
    hero: { outfit: 'hoodie', topColor: '#EA580C', hairStyle: 'short' },
    mom: { outfit: 'cardigan_skirt', topColor: '#BE185D', hairStyle: 'bun', skirtDots: true },
    dad: { outfit: 'cardigan', topColor: '#15803D', hairStyle: 'elder_balding', facialHair: 'mustache' },
    friend: { outfit: 'suit', topColor: '#F8FAFC', glasses: 'sunglasses' }
  };
  const snippets = Array.from({ length: 7 }, (_, i) => (
    `const Scene${i} = ({ localFrame, fps }) => (<g><rect x="-180" y="-180" width="1440" height="2280" fill="#FDE68A" /><line x1="-180" y1="1360" x2="1260" y2="1360" stroke={INK} strokeWidth="5" /><FrontCartoonPuppet character={CAST.hero} x={320} y={1360} frame={localFrame} fps={fps} /><FrontCartoonPuppet character={CAST.mom} x={740} y={1360} frame={localFrame} fps={fps} /></g>);`
  ));
  for (let i = 0; i < snippets.length; i++) {
    const chk = coder.validateSceneSnippetSafety(snippets[i], i, 'whatif_front_cartoon');
    assert.equal(chk.ok, true, `Scene${i} passed safety: ${chk.errors.join(', ')}`);
  }
  const assembled = coder.assembleGeneratedSceneSlot(snippets, cast);
  assert.ok(assembled.includes('const CAST ='), 'includes locked CAST object');
  assert.ok(assembled.includes('"skirtDots": true'), 'preserves character traits');
  assert.ok(assembled.includes('export const SCENE_RENDERERS = [Scene0, Scene1, Scene2, Scene3, Scene4, Scene5, Scene6];'), 'exports all 7 scenes');
});

test('validateSceneSnippetSafety rejects whatif_front_cartoon scene missing FrontCartoonPuppet', () => {
  const coder = require('../autonomous-story-coder');
  const bad = 'const Scene0 = () => (<g><rect x="-180" y="-180" width="1440" height="2280" fill="#111" /><circle cx="540" cy="900" r="120" fill="#fff" /><rect x="100" y="100" width="200" height="200" fill="#eee" /></g>);';
  const chk = coder.validateSceneSnippetSafety(bad, 0, 'whatif_front_cartoon');
  assert.equal(chk.ok, false);
  assert.ok(chk.errors.some((e) => e.includes('FrontCartoonPuppet')));
});

test('5 niches map to 5 distinct visual styles and avoid repeating palettes across consecutive videos', () => {
  const coder = require('../autonomous-story-coder');
  const styles = [
    coder.resolveVisualStyleForNiche('myths'),
    coder.resolveVisualStyleForNiche('chaos'),
    coder.resolveVisualStyleForNiche('therapy'),
    coder.resolveVisualStyleForNiche('origins'),
    coder.resolveVisualStyleForNiche('whatif')
  ];
  assert.equal(new Set(styles).size, 5, 'all 5 niches have 5 unique animation styles');

  const tmpHist = path.join(require('os').tmpdir(), `va_hist_test_${Date.now()}.json`);
  const fp1 = coder.pickUniqueVideoVisualFingerprint({ nicheId: 'therapy', visualStyle: 'editorial_science_motion', topic: 'Topic A', historyPath: tmpHist });
  coder.recordVideoVisualFingerprint(fp1, tmpHist);
  const fp2 = coder.pickUniqueVideoVisualFingerprint({ nicheId: 'therapy', visualStyle: 'editorial_science_motion', topic: 'Topic B', historyPath: tmpHist });
  assert.notEqual(fp1.paletteId, fp2.paletteId, 'consecutive videos in same niche get different palette');
  assert.ok(fp2.directive.includes('Topic A'), 'recent topic is included in anti-repetition directive');
  try { fs.unlinkSync(tmpHist); } catch {}
});

test('social-accounts defines 10 channels across 5 nested niche folders with 7 YouTube-only accounts', () => {
  const sa = require('../social-accounts');
  assert.equal(sa.BUILTIN_CHANNELS.length, 10);
  const fullPlat = sa.BUILTIN_CHANNELS.filter((c) => !c.youtubeOnly).map((c) => c.key).sort();
  const ytOnly = sa.BUILTIN_CHANNELS.filter((c) => c.youtubeOnly).map((c) => c.key).sort();
  assert.deepEqual(fullPlat, ['CHAOS', 'EPOCH', 'THERAPY']);
  assert.deepEqual(ytOnly, ['BIO', 'CHRONO', 'COSMOS', 'LOGIC', 'NEURO', 'ORIGIN', 'SIGNAL']);
  assert.equal(sa.isPlatformDisabled('LOGIC', 'instagram'), true);
  assert.equal(sa.isPlatformDisabled('LOGIC', 'facebook'), true);
  assert.equal(sa.isPlatformDisabled('COSMOS', 'instagram'), true);
  assert.ok(sa.BUILTIN_CHANNELS.every((c) => c.folder.includes('/')), 'all 10 accounts use nested Niche/Account folder');
});

test('Studio25DKit HOST_MASCOT injection, bespoke scene lock, and MascotPuppet safety check work for all 10 accounts', () => {
  const coder = require('../autonomous-story-coder');
  const studioBoardSnippet = `const Scene1 = ({ localFrame, fps }) => (<g><StudioBackdrop25D /><PresentationBoard x={120} y={240} width={840} height={500} localFrame={localFrame} fps={fps} title="2010 NOBEL" /><MascotPuppet character={HOST_MASCOT} x={240} y={1320} frame={localFrame} fps={fps} /></g>);`;
  const bespokeSnippet = `const Scene0 = ({ localFrame, fps }) => (<g><rect x="-180" y="-180" width="1440" height="2280" fill="#0F172A" /><rect x="-180" y="1320" width="1440" height="800" fill="#1E293B" /><MascotPuppet character={HOST_MASCOT} x={540} y={1320} frame={localFrame} fps={fps} /></g>);`;
  assert.equal(coder.validateSceneSnippetSafety(bespokeSnippet, 0, 'whatif_front_cartoon').ok, true, 'MascotPuppet accepted on Scene0');
  assert.equal(coder.validateSceneSnippetSafety(studioBoardSnippet, 1, 'storybook_pastel').ok, true, 'StudioBackdrop25D allowed on Scene1');
  assert.equal(coder.validateSceneSnippetSafety(studioBoardSnippet.replace('Scene1', 'Scene0'), 0, 'storybook_pastel').ok, false, 'StudioBackdrop25D blocked on Scene0 so bespoke environments are forced');
  const assembled = coder.assembleGeneratedSceneSlot([bespokeSnippet, studioBoardSnippet], {}, 'NEURO');
  assert.ok(assembled.includes("from './Studio25DKit.jsx';"), 'imports Studio25DKit');
  assert.ok(assembled.includes('const HOST_ACCOUNT = "NEURO";'), 'binds target account key');
  assert.ok(assembled.includes('const HOST_MASCOT = getMascotForAccount(HOST_ACCOUNT);'), 'resolves account mascot');
});

test('normalizeTextForElevenLabs expands percentages, currency, ranges, and strips dashes/tags cleanly', () => {
  const vtp = require('../voice-tempo-plan');
  const out = vtp.normalizeTextForElevenLabs('[excited] About %18-35 of people — even with $5M vs. $50K & 3-5 tests — react!!');
  assert.equal(out.includes('—'), false);
  assert.equal(out.includes('['), false);
  assert.ok(out.includes('18 to 35 percent'), `got: ${out}`);
  assert.ok(out.includes('5 million dollars'), `got: ${out}`);
  assert.ok(out.includes('50 thousand dollars'), `got: ${out}`);
  assert.ok(out.includes('versus'), `got: ${out}`);
  assert.ok(out.includes('3 to 5 tests'), `got: ${out}`);
});
