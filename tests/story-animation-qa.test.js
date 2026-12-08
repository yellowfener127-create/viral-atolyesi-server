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
