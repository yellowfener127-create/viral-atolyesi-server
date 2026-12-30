'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const cp = require('node:child_process');
const esbuild = require('esbuild');

const ROOT = path.resolve(__dirname, '..');
const theaterPresets = require(path.join(ROOT, 'world3d-theater-presets.js'));
const spriteForge = require(path.join(ROOT, 'world3d-sprite-forge.js'));
const compiler = require(path.join(ROOT, 'world3d-director-compiler.js'));

test('Option 1 JSX files (StylizedCharacter3D & DirectedFilm3D) compile cleanly with esbuild', () => {
  for (const rel of ['remotion/world3d/StylizedCharacter3D.jsx', 'remotion/world3d/DirectedFilm3D.jsx']) {
    const abs = path.join(ROOT, rel);
    const res = esbuild.buildSync({
      entryPoints: [abs],
      bundle: false,
      format: 'esm',
      loader: { '.jsx': 'jsx', '.js': 'js' },
      write: false
    });
    assert.ok(res.outputFiles.length > 0 && res.outputFiles[0].text.length > 200, `${rel} must compile`);
  }
});

test('world3d-theater-presets locks 22 presets, upgrades Nasreddin Hoca, canonicalizes synonyms & eliminates stand pose', () => {
  assert.equal(theaterPresets.VALID_THEATER_PRESET_IDS.length, 22);

  // Synonym unification across scenes
  for (const syn of ['large_kazan_glb', 'big_copper_cauldron', 'large_kazan', 'kazan', 'big_copper_kazan']) {
    assert.equal(theaterPresets.canonicalizeStoryPropId(syn, '', 'Nasreddin Hoca kazan'), 'copper_cauldron');
  }
  for (const syn of ['small_pot_glb', 'small_baby_saucepan', 'small_pot']) {
    assert.equal(theaterPresets.canonicalizeStoryPropId(syn, '', 'Nasreddin Hoca kazan'), 'baby_copper_pot');
  }

  // Raw broken Nasreddin Hoca JSON with dark turban, "beard", "stand", z=8.65 camera
  const rawBp = {
    topic: 'Nasreddin Hoca cimri komşusundan büyük bir kazan ödünç alır',
    era: '13th Century Anatolia',
    isHistorical: true,
    cast: {
      HERO: { role: 'Nasreddin Hoca', outfit: 'scholar_robe', topColor: '#2563EB', headwear: 'turban', headwearColor: '#1E293B', facialHair: 'beard' },
      NEIGHBOR: { role: 'Cimri Komşu', outfit: 'vest', topColor: '#B91C1C', facialHair: 'mustache' }
    },
    scenes: [
      {
        sceneIndex: 0,
        setting: 'village_path_exterior_3d',
        camera: { shot: 'closeup_dialogue', startPos: [-0.28, 1.66, 8.65], endPos: [-0.35, 1.56, 8.61] },
        actors: [
          { castId: 'HERO', pose: 'stand', x: -0.5, z: 0.1 },
          { castId: 'NEIGHBOR', pose: 'stand', x: 0.5, z: 0.1 }
        ],
        props: [
          { id: 'large_kazan_glb', labelTr: 'Büyük Bakır Kazan' },
          { id: 'small_pot_glb', labelTr: 'Küçük Tencere' }
        ]
      },
      {
        sceneIndex: 1,
        setting: 'village_path_exterior_3d',
        actors: [
          { castId: 'HERO', pose: 'stand' },
          { castId: 'NEIGHBOR', pose: 'stand' }
        ],
        props: [{ id: 'kazan' }]
      },
      {
        sceneIndex: 2,
        setting: 'village_path_exterior_3d',
        actors: [
          { castId: 'HERO', pose: 'stand' },
          { castId: 'NEIGHBOR', pose: 'stand' }
        ],
        props: []
      }
    ]
  };

  const timedScenes = [
    { index: 0, text: 'Nasreddin Hoca kazanı geri götürür, komşuya senin kazan dün gece doğurdu der.' },
    { index: 1, text: 'Meraklanan komşu kapıya dayanıp benim büyük kazan nerede diye bağırır.' },
    { index: 2, text: 'Hoca gülümseyip doğurduğuna inandın da öldüğüne mi inanmıyorsun der.' }
  ];

  theaterPresets.applyTheaterBlockingToBlueprint(rawBp, { timedScenes, topic: rawBp.topic, visualStyle: 'roblox_toy' });

  assert.equal(rawBp.visualStyle, 'roblox_toy');
  assert.equal(rawBp.cast.HERO.headwear, 'turban');
  assert.equal(rawBp.cast.HERO.headwearColor, '#F8FAFC');
  assert.equal(rawBp.cast.HERO.facialHair, 'full_beard');
  assert.equal(rawBp.cast.HERO.hairColor, '#F1F5F9');

  assert.equal(rawBp.scenes[0].theaterPreset, 'GIVE_OBJECT');
  assert.equal(rawBp.scenes[1].theaterPreset, 'CONFRONT_AT_DOOR');
  assert.equal(rawBp.scenes[2].theaterPreset, 'WITTY_PUNCHLINE');

  // Every camera z must be in heroic portrait range 4.3..6.3 (never 8.65!)
  for (const sc of rawBp.scenes) {
    assert.ok(sc.camera.startPos[2] >= 4.2 && sc.camera.startPos[2] <= 6.35, `bad camera z: ${sc.camera.startPos[2]}`);
    for (const a of sc.actors) {
      assert.notEqual(a.pose, 'stand', 'stand pose must never survive theater blocking');
    }
  }
  assert.equal(rawBp.scenes[0].props[0].id, 'copper_cauldron');
  assert.equal(rawBp.scenes[0].props[1].id, 'baby_copper_pot');
  assert.equal(rawBp.scenes[1].props[0].id, 'copper_cauldron');
  assert.ok(rawBp.scenes[1].reactionBadges.some((b) => b.text === '!?!'), 'CONFRONT_AT_DOOR must attach !?! badge');
});

test('world3d-sprite-forge keeps verified 3D/GLB/CAD props and converts novel props to 2.5D transparent sprites', async () => {
  spriteForge.resetSpriteCache();
  assert.equal(spriteForge.isVerified3DProp('wall_light_switch'), true);
  assert.equal(spriteForge.isVerified3DProp('chair_wood', { glbFile: '/assets/3d/models/chair_wood.glb' }), true);
  assert.equal(spriteForge.isVerified3DProp('tea_glass'), true);
  assert.equal(spriteForge.isVerified3DProp('big_copper_cauldron'), false);
  assert.equal(spriteForge.isVerified3DProp('small_baby_saucepan'), false);

  const bp = {
    topic: 'Nasreddin Hoca kazan doğurdu',
    scenes: [
      {
        sceneIndex: 0,
        theaterPreset: 'GIVE_OBJECT',
        actors: [
          { castId: 'HERO', pose: 'explain', leftHandItem: 'none', rightHandItem: 'big_copper_cauldron' },
          { castId: 'NEIGHBOR', pose: 'shock', leftHandItem: 'none', rightHandItem: 'none' }
        ],
        props: [
          { id: 'copper_cauldron', labelTr: 'Bakır Kazan' },
          { id: 'baby_copper_pot', labelTr: 'Yavru Tencere' },
          { id: 'village_windmill', glbFile: '/assets/3d/models/village_windmill.glb' }
        ]
      }
    ]
  };

  await spriteForge.attach25DSpritesToBlueprint(bp, {
    topic: bp.topic,
    timedShots: [{ text: 'Hoca içine küçük bir tencere koyarak kazanı verir.' }],
    skipNetwork: true
  });

  // Verified GLB stays in scene.props; novel cauldron/baby pot box-salad removed!
  assert.deepEqual(bp.scenes[0].props.map((p) => p.id), ['village_windmill']);
  assert.equal(bp.scenes[0].actors[0].rightHandItem, 'none');
  assert.equal(bp.scenes[0].actors[0].leftArmPose, 'hand_over');
  assert.equal(bp.scenes[0].spriteProps.length, 1);
  assert.ok(bp.scenes[0].spriteProps[0].dataUri.startsWith('data:image/svg+xml;base64,'));
  assert.equal(bp.scenes[0].spriteProps[0].id, 'copper_cauldron');

  // Verify real ffmpeg colorkey path with mocked #FF00FF PNG buffer
  spriteForge.resetSpriteCache();
  const ff = require('ffmpeg-static');
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'va_sp_'));
  try {
    const rawPng = path.join(tmpDir, 'mock_magenta.png');
    cp.execFileSync(ff, [
      '-y', '-f', 'lavfi', '-i', 'color=c=0xFF00FF:s=512x512:d=1',
      '-vf', 'drawbox=x=120:y=120:w=272:h=272:color=0xD97706:t=fill,drawbox=x=160:y=160:w=192:h=192:color=0xF59E0B:t=fill,noise=alls=4:allf=u',
      '-frames:v', '1', rawPng
    ], { stdio: 'ignore' });
    const mockBytes = fs.readFileSync(rawPng);
    assert.ok(mockBytes.length > 2048, 'mock PNG must exceed 2048 byte Pollinations guard');
    const dataUri = await spriteForge.generate25DSpriteDataUri(
      { id: 'golden_magic_box', labelTr: 'Altın Kutu' },
      {
        jobDir: tmpDir,
        ffmpegBin: ff,
        noCache: true,
        fetchImpl: async () => new Response(mockBytes, { status: 200 })
      }
    );
    assert.ok(dataUri.startsWith('data:image/png;base64,'), 'expected keyed PNG data URI');
    assert.ok(fs.existsSync(path.join(tmpDir, 'sprites', 'golden_magic_box.txt')), 'expected sprite disk cache');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('tidyAndSolveBlueprint applies roblox_toy theaterMode without breaking legacy niche-style resolution', () => {
  const raw = {
    topic: 'Nasreddin Hoca kazan doğurdu',
    cast: {
      HERO: { role: 'Nasreddin Hoca', outfit: 'scholar_robe', headwear: 'turban', headwearColor: '#1E293B', facialHair: 'beard' },
      NEIGHBOR: { role: 'Komşu', outfit: 'vest', topColor: '#B91C1C' }
    },
    scenes: [
      {
        sceneIndex: 0,
        setting: 'village_path_exterior_3d',
        actors: [{ castId: 'HERO', pose: 'stand' }, { castId: 'NEIGHBOR', pose: 'stand' }],
        props: [{ id: 'large_kazan_glb' }]
      }
    ]
  };
  const theaterSolved = compiler.tidyAndSolveBlueprint(raw, {
    timedScenes: [{ text: 'Hoca kazanı komşusuna uzatır ve doğurdu der.' }],
    topic: raw.topic,
    nicheId: 'jokes',
    hostAccount: 'FIKRA',
    theaterMode: true,
    visualStyle: 'roblox_toy'
  });
  assert.equal(theaterSolved.visualStyle, 'roblox_toy');
  assert.equal(theaterSolved.theaterMode, true);
  assert.equal(theaterSolved.cast.HERO.headwearColor, '#F8FAFC');
  assert.equal(theaterSolved.cast.HERO.facialHair, 'full_beard');
  assert.equal(theaterSolved.scenes[0].theaterPreset, 'GIVE_OBJECT');

  // Legacy call without theaterMode stays untouched (pixar_oval for jokes/FIKRA)
  const legacySolved = compiler.tidyAndSolveBlueprint(raw, {
    timedScenes: [{ text: 'Hoca kazanı komşusuna uzatır.' }],
    topic: raw.topic,
    nicheId: 'jokes',
    hostAccount: 'FIKRA'
  });
  assert.equal(legacySolved.visualStyle, 'pixar_oval');
});
