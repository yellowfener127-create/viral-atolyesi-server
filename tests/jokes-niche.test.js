const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const world3dDirector = require('../world3d-director');
const shareNudge = require('../share-nudge');
const profileCover = require('../profile-cover');
const scoreEngine = require('../cinematic-score-engine');
const socialAccounts = require('../social-accounts');

const pubPath = path.join(__dirname, '..', 'public', 'index.html');
const rootPath = path.join(__dirname, '..', 'index.html');

test('Fıkralar UI card, panel DOM IDs, byte-identical HTML sync, and 10 clean Turkish jokes pool', () => {
  const pub = fs.readFileSync(pubPath, 'utf8');
  const root = fs.readFileSync(rootPath, 'utf8');
  assert.equal(pub, root, 'public/index.html and index.html must remain byte-for-byte identical');

  // Home card + panel card
  assert.match(pub, /06 · FIKRALAR · 3D KOMEDİ/);
  assert.match(pub, /onclick="openJokesDailyFact\(\)"/);
  assert.ok(pub.includes('id="jokesDailyCard"'));
  assert.ok(pub.includes('id="jokesDailyBody"'));

  const suffixes = [
    'Stats', 'ToggleBtn', 'NarrationLang', 'HideUsed', 'ManualTopic',
    'BuildBtn', 'SaveCustomBtn', 'QuickVoiceBtn', 'QuickProduceBtn',
    'ActiveBox', 'ActiveCat', 'ActiveTitle', 'ActiveText',
    'ActiveUsedPill', 'ActiveMarkBtn', 'CatBar', 'PoolList', 'StatusMsg'
  ];
  for (const s of suffixes) {
    assert.ok(pub.includes(`id="jf${s}"`), `Missing DOM id: jf${s}`);
  }

  // Inline JS compiles cleanly & validates JOKES_DAILY_FACTS
  const script = pub.match(/<script[^>]*>([\s\S]*?)<\/script>/i)[1];
  assert.doesNotThrow(() => new Function(script), 'Inline JS syntax must compile cleanly');

  const start = script.indexOf('const JOKES_DAILY_FACTS = [');
  const end = script.indexOf('const JOKES_DAILY_GEMINI_SYSTEM = [');
  assert.ok(start > 0 && end > start);
  const jokes = new Function(script.slice(start, end) + '; return JOKES_DAILY_FACTS;')();
  assert.ok(Array.isArray(jokes) && jokes.length >= 10, `Expected >= 10 jokes, got ${jokes.length}`);
  assert.equal(jokes[0].id, 'jk-balcony-trio', 'Preset #1 must be the balcony Italian/German/Turkish joke');

  const ids = new Set();
  for (const j of jokes) {
    assert.ok(j.id && !ids.has(j.id), `Bad/dup id: ${j.id}`);
    ids.add(j.id);
    assert.ok(j.title && j.fact && j.opening && j.hook && j.caption, `Missing fields in ${j.id}`);
    assert.ok(j.hook.length <= 53, `Hook too long in ${j.id}: ${j.hook.length}`);
    assert.ok(j.scenes_tr.length >= 7 && j.scenes_tr.length <= 9, `scenes_tr out of range in ${j.id}`);
    assert.equal(j.scenes_en.length, j.scenes_tr.length, `scenes_en length mismatch in ${j.id}`);
    assert.equal(j.image_prompts.length, j.scenes_tr.length, `image_prompts length mismatch in ${j.id}`);
    for (const line of [...j.scenes_tr, ...j.scenes_en, j.opening, j.caption]) {
      assert.equal(/[\u2014\u2013-]/.test(line), false, `Found dash/hyphen in ${j.id}: ${line}`);
    }
  }
});

test('world3d-director jokes mode enforces zero fixed mascot, preserves modular comedy traits & airborne fall_air', () => {
  const rawPlan = {
    castMap: {
      WOMAN: { outfit: 'dress', topColor: '#DC2626', hairStyle: 'long', build: 'slim', headwear: 'bow' },
      ITALIAN_MAN: { outfit: 'vest', topColor: '#15803D', facialHair: 'curled_mustache', headwear: 'beret', build: 'average' },
      TURKISH_MAN: { outfit: 'vest', topColor: '#1D4ED8', facialHair: 'mustache', build: 'stout' },
      JUDGE: { outfit: 'scholar_robe', facialHair: 'full_beard', hairStyle: 'bald', ageRole: 'elder', headwear: 'turban' },
      BAKER: { outfit: 'chef', headwear: 'chef_hat', hairStyle: 'side_part' },
      OFFICER: { outfit: 'uniform', headwear: 'police_cap', hairStyle: 'twin_buns' },
      HOST_FAKE: { outfit: 'tshirt', headwear: 'fez' }
    },
    scenes: [
      {
        worldId: 'balcony_facade_3d',
        actors: [
          { isHost: true, castId: 'host', position: [0.85, 1.45, 0.35], moveTo: [0.85, 0.25, 0.35], pose: 'fall_air', expression: 'shocked' },
          { isHost: false, castId: 'ITALIAN_MAN', position: [-0.55, 0, -0.35], pose: 'catch_arms', heldItem: 'mug', expression: 'curious' }
        ],
        props: []
      },
      {
        worldId: 'balcony_facade_3d',
        actors: [
          { isHost: false, castId: 'TURKISH_MAN', position: [-0.48, 0, -0.32], pose: 'sip_tea', heldItem: 'tea_glass', expression: 'happy' },
          { isHost: false, castId: 'WOMAN', position: [0.58, 0, -0.32], pose: 'shrug_confused', expression: 'shocked' }
        ],
        props: []
      },
      {
        worldId: 'courtroom_3d',
        actors: [
          { isHost: false, castId: 'JUDGE', position: [-0.55, 0, -0.4], pose: 'explain', heldItem: 'gavel' },
          { isHost: false, castId: 'BAKER', position: [0.55, 0, -0.4], pose: 'facepalm', heldItem: 'tray' }
        ],
        props: []
      },
      {
        worldId: 'barbershop_3d',
        actors: [
          { isHost: false, castId: 'OFFICER', position: [0, 0, -0.2], pose: 'point_laugh', heldItem: 'broom' }
        ],
        props: []
      },
      {
        worldId: 'desert_island_3d',
        actors: [
          { isHost: false, castId: 'HOST_FAKE', position: [0, 0, -0.2], pose: 'explain', heldItem: 'newspaper' }
        ],
        props: []
      }
    ]
  };

  const timedScenes = rawPlan.scenes.map((_, i) => ({
    startFrame: i * 90,
    durationFrames: 90,
    text: `Joke beat ${i + 1}`
  }));

  const plan = world3dDirector.sanitizeWorld3DPlan(rawPlan, {
    topic: 'Balcony Italian German Turkish joke',
    nicheId: 'jokes',
    hostAccount: 'FIKRA',
    lang: 'en',
    timedScenes
  });

  // Comedy music mood
  assert.equal(plan.musicMood, 'comedy_playful');
  assert.equal(scoreEngine.pickMusicMoodForNicheAndTopic('jokes', 'funny balcony'), 'comedy_playful');

  // Zero fixed account mascot on ALL actors
  for (const sc of plan.scenes) {
    for (const act of sc.actors) {
      assert.equal(act.isHost, false, `Expected isHost=false in jokes scene ${sc.index}, got castId=${act.castId}`);
      assert.notEqual(act.castId, 'host', `Expected non-host castId in jokes scene ${sc.index}`);
    }
  }

  // Modular comedy character traits preserved
  assert.equal(plan.castMap.WOMAN.outfit, 'dress');
  assert.equal(plan.castMap.WOMAN.build, 'slim');
  assert.equal(plan.castMap.WOMAN.headwear, 'bow');
  assert.equal(plan.castMap.ITALIAN_MAN.facialHair, 'curled_mustache');
  assert.equal(plan.castMap.ITALIAN_MAN.outfit, 'vest');
  assert.equal(plan.castMap.ITALIAN_MAN.headwear, 'beret');
  assert.equal(plan.castMap.TURKISH_MAN.facialHair, 'mustache');
  assert.equal(plan.castMap.TURKISH_MAN.build, 'stout');
  assert.equal(plan.castMap.JUDGE.facialHair, 'full_beard');
  assert.equal(plan.castMap.JUDGE.hairStyle, 'bald');
  assert.equal(plan.castMap.JUDGE.headwear, 'turban');
  assert.equal(plan.castMap.BAKER.outfit, 'chef');
  assert.equal(plan.castMap.BAKER.headwear, 'chef_hat');
  assert.equal(plan.castMap.BAKER.hairStyle, 'side_part');
  assert.equal(plan.castMap.OFFICER.outfit, 'uniform');
  assert.equal(plan.castMap.OFFICER.headwear, 'police_cap');
  assert.equal(plan.castMap.OFFICER.hairStyle, 'twin_buns');
  assert.equal(plan.castMap.HOST_FAKE.outfit, 'tshirt');
  assert.equal(plan.castMap.HOST_FAKE.headwear, 'fez');

  // Slapstick poses & held items & airborne y > 0 preserved
  const fallActor = plan.scenes[0].actors.find((a) => a.pose === 'fall_air');
  assert.ok(fallActor, 'fall_air actor must exist');
  assert.ok(fallActor.position[1] > 1.0, `fall_air must preserve y > 0, got ${fallActor.position[1]}`);
  assert.equal(plan.scenes[0].actors[1].pose, 'catch_arms');
  assert.equal(plan.scenes[0].actors[1].heldItem, 'mug');
  assert.equal(plan.scenes[1].actors[0].pose, 'sip_tea');
  assert.equal(plan.scenes[1].actors[0].heldItem, 'tea_glass');
  assert.equal(plan.scenes[1].actors[1].pose, 'shrug_confused');
  assert.equal(plan.scenes[2].actors[0].heldItem, 'gavel');
  assert.equal(plan.scenes[2].actors[1].pose, 'facepalm');
  assert.equal(plan.scenes[2].actors[1].heldItem, 'tray');
  assert.equal(plan.scenes[3].actors[0].pose, 'point_laugh');
  assert.equal(plan.scenes[3].actors[0].heldItem, 'broom');
  assert.equal(plan.scenes[4].actors[0].heldItem, 'newspaper');

  // Unknown creative worlds auto-route to custom_stage_3d with matching architecture (NEVER office_boardroom_3d!)
  assert.equal(plan.scenes[2].worldId, 'custom_stage_3d');
  assert.equal(plan.scenes[2].customEnv.architecture, 'court_bench');
  assert.equal(plan.scenes[3].worldId, 'custom_stage_3d');
  assert.equal(plan.scenes[3].customEnv.architecture, 'shop_counter');
  assert.equal(plan.scenes[4].worldId, 'custom_stage_3d');
  assert.equal(plan.scenes[4].customEnv.architecture, 'desert_island');
});

test('share-nudge, profile-cover, and social-accounts support jokes niche cleanly', () => {
  const nudge = shareNudge.buildShareNudge({
    nicheId: 'jokes',
    topic: 'Balcony Italian German Turkish joke',
    lang: 'en',
    durationSec: 45
  });
  assert.equal(nudge.family, 'jokes');
  assert.ok(nudge.seed && nudge.end && /friend|laugh/i.test(nudge.seed.text + ' ' + nudge.end.text));

  const mockPlan = {
    hostAccount: 'FIKRA',
    castMap: {
      TURKISH_MAN: { outfit: 'vest', topColor: '#1D4ED8', facialHair: 'mustache', build: 'stout' },
      WOMAN: { outfit: 'dress', topColor: '#DC2626', hairStyle: 'long', build: 'slim' }
    },
    scenes: [
      {
        worldId: 'custom_stage_3d',
        customEnv: { architecture: 'court_bench', floorMaterial: 'wood', wallColor: '#6D4C41' },
        actors: [
          { isHost: false, castId: 'TURKISH_MAN', pose: 'sip_tea' },
          { isHost: false, castId: 'WOMAN', pose: 'shrug_confused' }
        ],
        props: [{ id: 'coffee_cup_steam' }]
      }
    ]
  };
  const cover = profileCover.buildLocalCoverConcept({
    nicheId: 'jokes',
    topic: 'Balcony Italian German Turkish joke',
    lang: 'en',
    world3dPlan: mockPlan,
    ignoreHistory: true,
    recordHistory: false
  });
  assert.equal(cover.hero_is_host, false);
  assert.equal(cover.hero_character.facialHair, 'mustache');
  assert.equal(cover.secondary_character.outfit, 'dress');
  assert.equal(cover.custom_env.architecture, 'court_bench');
  assert.equal(socialAccounts.BUILTIN_CHANNELS.some((c) => c.key === 'FIKRA' && c.nicheId === 'jokes'), true);
});
