'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const esbuild = require('esbuild');

const coder = require('../autonomous-story-coder');
const world3dDirector = require('../world3d-director');
const codegenStudio = require('../world3d-codegen-studio');
const layoutSolver = require('../world3d-layout-solver');
const glbRegistry = require('../world3d-glb-registry');

test('Pillar 1 & 9: documentary-run re-throws DIRECTOR_QA_REJECTED & WORLD3D_FATAL in outer catch and skips 2D storyboard for 3D', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'documentary-run.js'), 'utf8');
  assert.ok(src.includes("require('./world3d-codegen-studio')"));
  assert.ok(src.includes('const isWorld3DPrimary = Boolean('));
  assert.ok(src.includes("err.code === 'DIRECTOR_QA_REJECTED' || err.code === 'WORLD3D_FATAL'"));
  assert.ok(src.includes("fatalErr.code = 'WORLD3D_FATAL'"));
  assert.ok(src.includes('world3dCodegenStudio.renderCodegen3DFilm'));
  assert.ok(src.includes('!isWorld3DPrimary && !renderedFullStoryboard && opts.director3d !== false'));
  assert.ok(src.includes('!isWorld3DPrimary &&'));
});

test('Pillar 3: flash-lite is banned from STRONG_3D_MODELS, filterOutLiteModels, and world3d-director', () => {
  assert.ok(Array.isArray(coder.STRONG_3D_MODELS) && coder.STRONG_3D_MODELS.length >= 4);
  assert.equal(coder.STRONG_3D_MODELS.some((m) => /flash-lite/i.test(m)), false);

  const filtered = coder.filterOutLiteModels(['gemini-3.5-flash-lite', 'gemini-3-flash-preview', 'gemini-2.5-flash']);
  assert.deepEqual(filtered, ['gemini-3-flash-preview', 'gemini-2.5-flash']);

  const dirSrc = fs.readFileSync(path.join(__dirname, '..', 'world3d-director.js'), 'utf8');
  assert.equal(dirSrc.includes('gemini-3.5-flash-lite'), false, 'world3d-director.js must never call gemini-3.5-flash-lite');
});

test('Pillar 4: TextureFactory.js and StoryKit3D.jsx compile cleanly via esbuild and export full kit', () => {
  const texPath = path.join(__dirname, '..', 'remotion', 'world3d', 'TextureFactory.js');
  const kitPath = path.join(__dirname, '..', 'remotion', 'world3d', 'StoryKit3D.jsx');
  const texSrc = fs.readFileSync(texPath, 'utf8');
  const kitSrc = fs.readFileSync(kitPath, 'utf8');

  esbuild.transformSync(texSrc, { loader: 'js', format: 'esm', sourcefile: 'TextureFactory.js' });
  esbuild.transformSync(kitSrc, { loader: 'jsx', format: 'esm', jsx: 'automatic', sourcefile: 'StoryKit3D.jsx' });

  for (const fn of ['getWoodTexture', 'getWaterRippleTexture', 'getGrassShoreTexture', 'getClayCeramicTexture', 'getPlasterWallTexture', 'createCustomSignTexture', 'getNotebookPageTexture', 'getParchmentTexture']) {
    assert.ok(texSrc.includes(`export function ${fn}`), `TextureFactory missing ${fn}`);
  }
  for (const comp of ['LakeShoreBackdrop3D', 'ClayYogurtBowl3D', 'WoodenLadle3D', 'AnatolianCottage3D', 'TreeCluster3D', 'OpenNotebook3D', 'ParchmentScroll3D', 'Campfire3D']) {
    assert.ok(kitSrc.includes(`export const ${comp}`), `StoryKit3D missing ${comp}`);
  }
});

test('Pillar 5: world3d-glb-registry reads manifest, scans temp .glb files, matches era/tags, and GlbAsset3D compiles', () => {
  const glbJsx = fs.readFileSync(path.join(__dirname, '..', 'remotion', 'world3d', 'GlbAsset3D.jsx'), 'utf8');
  esbuild.transformSync(glbJsx, { loader: 'jsx', format: 'esm', jsx: 'automatic', sourcefile: 'GlbAsset3D.jsx' });
  assert.ok(glbJsx.includes('GLTFLoader'));

  const repoManifest = glbRegistry.readManifest();
  assert.equal(repoManifest.license, 'CC0');

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'va-glb-reg-'));
  try {
    fs.writeFileSync(path.join(tmpDir, 'clay_bowl.glb'), Buffer.from('glTF'));
    fs.writeFileSync(path.join(tmpDir, 'manifest.json'), JSON.stringify({
      version: 1,
      license: 'CC0',
      models: [{ file: 'clay_bowl.glb', id: 'clay_bowl', targetHeight: 0.45, era: 'historical', tags: ['bowl', 'yogurt', 'kase'] }]
    }));
    const all = glbRegistry.listGlbAssets(tmpDir);
    assert.equal(all.length, 1);
    assert.equal(all[0].targetHeight, 0.45);
    const matched = glbRegistry.matchGlbAssetsForScene({ text: 'elinde bir yoğurt kase var', era: 'historical', modelsDir: tmpDir });
    assert.equal(matched.length, 1);
    const blockedModern = glbRegistry.matchGlbAssetsForScene({ text: 'yoğurt kase', era: 'modern', modelsDir: tmpDir });
    assert.equal(blockedModern.length, 0);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Pillar 6: world3d-layout-solver detects overlaps, resolves named sockets, checks 9:16 frustum, and AnchorSocket3D compiles', () => {
  const sockJsx = fs.readFileSync(path.join(__dirname, '..', 'remotion', 'world3d', 'AnchorSocket3D.jsx'), 'utf8');
  esbuild.transformSync(sockJsx, { loader: 'jsx', format: 'esm', jsx: 'automatic', sourcefile: 'AnchorSocket3D.jsx' });
  assert.ok(sockJsx.includes('export const GroundedGroup3D'));
  assert.ok(sockJsx.includes('export const SocketMount3D'));

  assert.deepEqual(layoutSolver.resolveNamedSocket(undefined, 'desk.topCenter', [0.2, 0.05, 0]), [0.2, 0.9, 0.14]);
  const overlaps = layoutSolver.detectAabbOverlaps([
    { id: 'hodja', position: [0, 0, 0], size: [0.8, 1.8, 0.6], placement: 'ground' },
    { id: 'bowl', position: [0.1, 0, 0], size: [0.5, 0.4, 0.5], placement: 'ground' },
    { id: 'tree', position: [-3.5, 0, 0], size: [1.0, 2.5, 1.0], placement: 'ground' }
  ]);
  assert.equal(overlaps.length, 1);
  assert.equal(overlaps[0].a, 'hodja');
  assert.equal(overlaps[0].b, 'bowl');

  const inView = layoutSolver.checkPortraitFrustum9x16({ cameraPos: [0, 2.0, 4.4], lookAt: [0, 1.2, 0], fov: 46, point: [0, 1.2, 0] });
  assert.equal(inView.inFrame, true);
  const outView = layoutSolver.checkPortraitFrustum9x16({ cameraPos: [0, 2.0, 4.4], lookAt: [0, 1.2, 0], fov: 46, point: [4.5, 1.2, 0] });
  assert.equal(outView.inFrame, false);
});

test('Pillar 2 & 8: auditGeneratedSceneCode validates clean R3F JSX, catches syntax errors, security issues, and era violations', () => {
  const validCode = `
    import React from 'react';
    import { LakeShoreBackdrop3D, ClayYogurtBowl3D } from '@world3d/StoryKit3D.jsx';
    import { GroundedGroup3D } from '@world3d/AnchorSocket3D.jsx';
    import { StylizedCharacter3D } from '@world3d/StylizedCharacter3D.jsx';
    export const SCENE_CAMERA = { startPos: [0.2, 1.9, 4.4], endPos: [0, 1.8, 3.8], startLook: [0, 1.2, 0], endLook: [0, 1.2, 0], fov: 46 };
    export const SceneComponent = ({ localTime = 0 }) => (
      <group>
        <LakeShoreBackdrop3D localTime={localTime} />
        <GroundedGroup3D position={[-0.3, 0, 0.2]} surfaceY={0}>
          <StylizedCharacter3D isHost={false} character={{ outfit: 'scholar_robe', headwear: 'turban', headwearColor: '#F8FAFC' }} rotationY={0.2} />
        </GroundedGroup3D>
        <GroundedGroup3D position={[0.6, 0, 0.3]} surfaceY={0}>
          <ClayYogurtBowl3D />
        </GroundedGroup3D>
        <mesh position={[0, 0.05, 0.4]}><sphereGeometry args={[0.1, 8, 8]} /><meshStandardMaterial color="#94A3B8" /></mesh>
      </group>
    );
  `;
  const okRes = codegenStudio.auditGeneratedSceneCode(validCode, { sceneIndex: 0, era: '13th_century_anatolia', isHistorical: true });
  assert.equal(okRes.ok, true, `unexpected errors: ${okRes.errors.join('; ')}`);

  // Era violation (smartphone + skyscraper)
  const eraBad = validCode.replace('<mesh position', '<group name="city_skyline_lit" /><mesh name="smartphone" position');
  const eraRes = codegenStudio.auditGeneratedSceneCode(eraBad, { sceneIndex: 0, era: '13th_century_anatolia', isHistorical: true });
  assert.equal(eraRes.ok, false);
  assert.ok(eraRes.errors.some((e) => e.includes('Dönem kilidi')));

  // Security violation (eval + disallowed import)
  const secBad = `import fs from 'fs';\nexport const SCENE_CAMERA = { fov: 46 };\nexport const SceneComponent = () => { eval('1'); return <mesh />; };`;
  const secRes = codegenStudio.auditGeneratedSceneCode(secBad, { sceneIndex: 1 });
  assert.equal(secRes.ok, false);
  assert.ok(secRes.errors.some((e) => e.includes('İzin verilmeyen import')));
  assert.ok(secRes.errors.some((e) => e.includes('eval()')));

  // Syntax error (padded past min length so esbuild transform runs)
  const synBad = `import React from 'react';\nexport const SCENE_CAMERA = { startPos: [0, 2, 4], endPos: [0, 2, 3.5], startLook: [0, 1, 0], endLook: [0, 1, 0], fov: 46 };\nexport const SceneComponent = () => (<mesh><boxGeometry /></wrong>);`;
  const synRes = codegenStudio.auditGeneratedSceneCode(synBad, { sceneIndex: 2 });
  assert.equal(synRes.ok, false);
  assert.ok(synRes.errors.some((e) => e.includes('JSX derleme hatası')));

  // Invalid lowercase R3F tag (<sky />)
  const skyBad = validCode.replace('<group>', '<group><sky sunPosition={[100, 20, 100]} />');
  const skyRes = codegenStudio.auditGeneratedSceneCode(skyBad, { sceneIndex: 1 });
  assert.equal(skyRes.ok, false);
  assert.ok(skyRes.errors.some((e) => e.includes('<sky>')));

  // Texture spread ({...grassTexture})
  const spreadBad = validCode.replace('<meshStandardMaterial color="#94A3B8" />', '<meshStandardMaterial {...grassTexture} />');
  const spreadRes = codegenStudio.auditGeneratedSceneCode(spreadBad, { sceneIndex: 0 });
  assert.equal(spreadRes.ok, false);
  assert.ok(spreadRes.errors.some((e) => e.includes('spread edilemez')));

  // useFrame() banned inside Remotion
  const ufBad = validCode.replace('export const SceneComponent = ({ localTime = 0 }) => (', 'export const SceneComponent = ({ localTime = 0 }) => { useFrame(() => {}); return (').replace('    );\n  ', '    ); }\n  ');
  const ufRes = codegenStudio.auditGeneratedSceneCode(ufBad, { sceneIndex: 0 });
  assert.equal(ufRes.ok, false);
  assert.ok(ufRes.errors.some((e) => e.includes('useFrame()')));

  // StylizedCharacter3D flat prop misuse (missing character=)
  const charBad = validCode.replace(
    `<StylizedCharacter3D isHost={false} character={{ outfit: 'scholar_robe', headwear: 'turban', headwearColor: '#F8FAFC' }} rotationY={0.2} />`,
    `<StylizedCharacter3D skinColor="#F3CFB6" outfit="scholar_robe" />`
  );
  const charRes = codegenStudio.auditGeneratedSceneCode(charBad, { sceneIndex: 0 });
  assert.equal(charRes.ok, false);
  assert.ok(charRes.errors.some((e) => e.includes('character={{')));

  // Duplicate giant plane over LakeShoreBackdrop3D
  const planeBad = validCode.replace('<mesh position', '<mesh><planeGeometry args={[20, 20]} /></mesh><mesh position');
  const planeRes = codegenStudio.auditGeneratedSceneCode(planeBad, { sceneIndex: 0 });
  assert.equal(planeRes.ok, false);
  assert.ok(planeRes.errors.some((e) => e.includes('LakeShoreBackdrop3D')));
});

test('StylizedCharacter3D and CameraDirector3D compile cleanly with alias & frustum fixes', () => {
  const charSrc = fs.readFileSync(path.join(__dirname, '..', 'remotion', 'world3d', 'StylizedCharacter3D.jsx'), 'utf8');
  esbuild.transformSync(charSrc, { loader: 'jsx', format: 'esm', jsx: 'automatic', sourcefile: 'StylizedCharacter3D.jsx' });
  assert.ok(charSrc.includes("kneeling: 'kneel_dig'"));
  assert.ok(charSrc.includes("handlebar_mustache: 'curled_mustache'"));
  assert.ok(charSrc.includes('flatCharOverrides'));

  const camSrc = fs.readFileSync(path.join(__dirname, '..', 'remotion', 'world3d', 'CameraDirector3D.jsx'), 'utf8');
  esbuild.transformSync(camSrc, { loader: 'jsx', format: 'esm', jsx: 'automatic', sourcefile: 'CameraDirector3D.jsx' });
  assert.equal(camSrc.includes('actorBounds && Number(actorBounds.count) > 0 && !hasCameraBeats'), false);
  assert.ok(camSrc.includes('else if (actorBounds && Number(actorBounds.count) > 0)'));

  const dirSrc = fs.readFileSync(path.join(__dirname, '..', 'world3d-director.js'), 'utf8');
  assert.ok(dirSrc.includes("lake_shore_3d: ['mountain_peaks_vista'],"));
  assert.ok(dirSrc.includes('STYLE CALIBRATION:'));
  assert.ok(dirSrc.includes('zoomMultiplier (> 1.0 pulls camera FURTHER BACK'));
});

test('Pillar 2: writeCodegenRemotionProject writes isolated project files without touching remotion/', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'va-codegen-proj-'));
  try {
    const entry = codegenStudio.writeCodegenRemotionProject({
      projectDir: tmpDir,
      timeline: { fps: 30, totalFrames: 120, shots: [{ index: 0, startFrame: 0, durationFrames: 120, durationSec: 4, words: [] }] },
      sceneCodes: ['export const SCENE_CAMERA = { startPos:[0,2,4], endPos:[0,2,3.5], startLook:[0,1,0], endLook:[0,1,0], fov:46 }; export const SceneComponent = () => <group />;']
    });
    assert.ok(fs.existsSync(entry));
    assert.ok(fs.existsSync(path.join(tmpDir, 'CodegenFilm.jsx')));
    assert.ok(fs.existsSync(path.join(tmpDir, 'Scene_0.jsx')));
    const code = fs.readFileSync(path.join(tmpDir, 'CodegenFilm.jsx'), 'utf8');
    assert.ok(code.includes('SocketRegistryProvider'));
    assert.ok(code.includes('Scene_0'));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
