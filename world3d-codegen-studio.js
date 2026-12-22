'use strict';

/**
 * Pillars 2, 7 & 8 — True R3F JSX Codegen 3D Studio.
 * - Stage 2: Focused Art Direction (era lock, forbidden items, castMap, lighting, scene briefs)
 * - Stage 3: Per-scene standalone R3F JSX code generation (Scene_0.jsx..Scene_N.jsx) using
 *            @world3d/TextureFactory, StoryKit3D, AnchorSocket3D, GlbAsset3D, StylizedCharacter3D
 * - Pillar 8: Fast esbuild JSX compilation + security allowlist + era lock + richness auditor
 * - Stage 4: Locked per-scene 1080x1920 Vision QA with direct full-scene JSX rewrite & hard >= 9/10 gate
 */
const fs = require('fs');
const path = require('path');
const cp = require('child_process');
const esbuild = require('esbuild');

const coder = require('./autonomous-story-coder');
const world3dDirector = require('./world3d-director');
const glbRegistry = require('./world3d-glb-registry');
const cinemaScoreEngine = require('./cinematic-score-engine');
const remotionRenderer = require('./remotion-renderer');

const WORLD3D_COMPONENTS_DIR = path.join(__dirname, 'remotion', 'world3d');
const NODE_MODULES_DIR = path.join(__dirname, 'node_modules');

const HISTORICAL_FORBIDDEN_TOKENS = Object.freeze([
  'smartphone',
  'phoneOverlay',
  'smartphone_alert',
  'city_skyline_lit',
  'dramatic_stage_spotlights',
  'grocery_shelf',
  'hologram_classroom',
  'lightbulb_glow',
  'megaphone_3d',
  'cash_stack_3d',
  'skyscraper',
  'office_boardroom_3d',
  'laptop',
  'computer_monitor',
  'neon_sign'
]);

const ALLOWED_IMPORT_RE = /^(react|three|@react-three\/fiber|@remotion\/three|remotion|three\/examples\/jsm\/.+|@world3d\/.+)$/;
const ALLOWED_R3F_INTRINSIC_TAGS = new Set([
  'group', 'mesh', 'object3D', 'color', 'fog',
  'ambientLight', 'hemisphereLight', 'directionalLight', 'pointLight', 'spotLight', 'rectAreaLight',
  'meshStandardMaterial', 'meshBasicMaterial', 'meshPhysicalMaterial', 'meshPhongMaterial', 'meshLambertMaterial',
  'meshToonMaterial', 'meshNormalMaterial', 'lineBasicMaterial', 'pointsMaterial', 'spriteMaterial',
  'boxGeometry', 'sphereGeometry', 'cylinderGeometry', 'coneGeometry', 'planeGeometry', 'circleGeometry',
  'ringGeometry', 'torusGeometry', 'torusKnotGeometry', 'capsuleGeometry', 'dodecahedronGeometry',
  'icosahedronGeometry', 'octahedronGeometry', 'tetrahedronGeometry', 'latheGeometry', 'extrudeGeometry',
  'tubeGeometry', 'bufferGeometry', 'bufferAttribute', 'edgesGeometry', 'wireframeGeometry',
  'line', 'lineSegments', 'points', 'instancedMesh', 'primitive', 'sprite'
]);
const FORBIDDEN_CODE_PATTERNS = [
  { rx: /\beval\s*\(/, reason: 'Güvenlik: eval() yasak' },
  { rx: /\bnew\s+Function\b/, reason: 'Güvenlik: new Function yasak' },
  { rx: /\bfetch\s*\(/, reason: 'Güvenlik: fetch() yasak' },
  { rx: /\brequire\s*\(/, reason: 'Güvenlik: require() yasak (ESM import kullan)' },
  { rx: /\bprocess\./, reason: 'Güvenlik: process.* erişimi yasak' },
  { rx: /\bwindow\.location\b/, reason: 'Güvenlik: window.location erişimi yasak' },
  { rx: /\bdocument\.cookie\b/, reason: 'Güvenlik: document.cookie erişimi yasak' }
];

function stripCodeFencesKeepJsx(rawText) {
  const s = String(rawText || '').trim();
  const match = s.match(/```(?:jsx|tsx|javascript|js)?\s*([\s\S]*?)```/i);
  return (match ? match[1] : s).trim();
}

function getFfmpegExe(ffmpegBin = 'ffmpeg') {
  if (ffmpegBin && ffmpegBin !== 'ffmpeg' && fs.existsSync(ffmpegBin)) return ffmpegBin;
  try {
    const stat = require('ffmpeg-static');
    if (stat && fs.existsSync(stat)) return stat;
  } catch {}
  return ffmpegBin || 'ffmpeg';
}

/**
 * Pillar 8 — Fast Deterministic Scene Code Auditor (esbuild JSX + Security + Era Lock + Richness + Camera).
 */
function auditGeneratedSceneCode(code = '', opts = {}) {
  const src = String(code || '').trim();
  const errors = [];
  const warnings = [];
  const sceneIndex = Number(opts.sceneIndex) || 0;
  const isHistorical = Boolean(opts.isHistorical) || world3dDirector.isHistoricalOrFolkTopic(`${opts.era || ''} ${opts.topic || ''}`);
  const extraForbidden = Array.isArray(opts.forbiddenItems) ? opts.forbiddenItems : [];

  if (!src || src.length < 120) {
    return { ok: false, errors: [`Sahne ${sceneIndex} kodu çok kısa veya boş.`], warnings, meshCount: 0 };
  }

  // 1) esbuild syntax & JSX verification (<40ms)
  try {
    esbuild.transformSync(src, {
      loader: 'jsx',
      format: 'esm',
      jsx: 'automatic',
      sourcefile: `Scene_${sceneIndex}.jsx`
    });
  } catch (err) {
    const firstMsg = (err && Array.isArray(err.errors) && err.errors[0] && err.errors[0].text)
      || String((err && err.message) || err);
    errors.push(`JSX derleme hatası: ${String(firstMsg).slice(0, 200)}`);
  }

  // 2) Import allowlist check
  const importMatches = [...src.matchAll(/import\s+(?:[\s\S]*?\s+from\s+)?['"]([^'"]+)['"]/g)];
  for (const m of importMatches) {
    const spec = m[1];
    if (!ALLOWED_IMPORT_RE.test(spec)) {
      errors.push(`İzin verilmeyen import: "${spec}"`);
    }
  }

  // 3) Forbidden security patterns
  for (const pat of FORBIDDEN_CODE_PATTERNS) {
    if (pat.rx.test(src)) errors.push(pat.reason);
  }

  // 4) Required exports (SceneComponent/default + SCENE_CAMERA)
  const hasCompExport = /export\s+(?:const|function)\s+SceneComponent\b|export\s+default\b/.test(src);
  if (!hasCompExport) {
    errors.push('Eksik export: "export const SceneComponent" veya "export default" zorunlu.');
  }
  const hasCamExport = /export\s+const\s+SCENE_CAMERA\b/.test(src);
  if (!hasCamExport) {
    errors.push('Eksik export: "export const SCENE_CAMERA = { startPos, endPos, startLook, endLook, fov }" zorunlu.');
  } else {
    const fovMatch = src.match(/\bfov\s*:\s*(\d+(?:\.\d+)?)/);
    if (fovMatch) {
      const fovVal = Number(fovMatch[1]);
      if (fovVal < 34 || fovVal > 66) {
        errors.push(`Geçersiz portre FOV (${fovVal}) — 36 ile 62 arasında olmalı.`);
      }
    }
  }

  // 5) Era / Period Lock
  if (isHistorical) {
    const low = src.toLowerCase();
    const blocked = [...new Set(HISTORICAL_FORBIDDEN_TOKENS.concat(extraForbidden))];
    for (const tok of blocked) {
      const cleanTok = String(tok || '').trim().toLowerCase();
      if (cleanTok.length < 4) continue;
      if (low.includes(cleanTok)) {
        errors.push(`Dönem kilidi ihlali: tarihsel/halk hikâyesinde yasak modern öge "${tok}" kullanılmış.`);
      }
    }
  }

  // 6) Lowercase R3F intrinsic JSX tag allowlist (blocks <sky>, <water>, <clouds> Chromium crashes!)
  const lowerTags = [...src.matchAll(/<([a-z][a-zA-Z0-9]*)\b/g)].map((m) => m[1]);
  const badTags = [...new Set(lowerTags.filter((t) => !ALLOWED_R3F_INTRINSIC_TAGS.has(t)))];
  for (const tag of badTags) {
    errors.push(`Geçersiz Three.js/R3F etiketi "<${tag}>" (sadece standart THREE intrinsic elemanları kullanılabilir; <sky>, <water>, <clouds> yasak!).`);
  }

  // 7) Block spreading THREE.CanvasTexture objects & calling R3F useFrame() inside Remotion
  if (/\{\s*\.\.\.\s*[a-zA-Z_$][a-zA-Z0-9_$]*(?:Tex|Texture)\b/i.test(src)) {
    errors.push('Doku nesnesi spread edilemez ({...tex} yasak) — <meshStandardMaterial map={tex} /> kullan.');
  }
  if (/\buseFrame\s*\(/.test(src)) {
    errors.push('Remotion deterministik render için useFrame() yasak — animasyonları localTime ve frame prop\'ları ile sür.');
  }

  // 8) Enforce StylizedCharacter3D exact contract (require character= unless isHost={true})
  const charTagMatches = [...src.matchAll(/<StylizedCharacter3D\b([\s\S]*?)\/?>/g)];
  for (const cm of charTagMatches) {
    const attrs = cm[1] || '';
    const isExplicitHost = /\bisHost\s*=\s*\{\s*true\s*\}/.test(attrs);
    if (!isExplicitHost && !/\bcharacter\s*=/.test(attrs)) {
      errors.push('StylizedCharacter3D mutlaka character={{ ... }} ve isHost={false} prop\'ları ile çağrılmalı (düz skinColor/outfit prop\'ları kullanma!).');
      break;
    }
  }

  // 9) Block duplicate giant floor/water planes over LakeShoreBackdrop3D
  if (src.includes('<LakeShoreBackdrop3D') && /<planeGeometry\s+args=\{\[\s*(?:1[2-9]|[2-9]\d)/i.test(src)) {
    errors.push('LakeShoreBackdrop3D zaten göl, zemin, gökyüzü, evler ve ışıkları içerir — üzerine ikinci dev <planeGeometry> zemin/su ekleme!');
  }

  // 10) Visual richness minimum primitive count
  const primitiveHits = src.match(/<(mesh|StylizedCharacter3D|LakeShoreBackdrop3D|AnatolianCottage3D|TreeCluster3D|ClayYogurtBowl3D|WoodenLadle3D|OpenNotebook3D|ParchmentScroll3D|Campfire3D|CandleStick3D|BookRow3D|GlbAsset3D|GroundedGroup3D|SocketMount3D)\b/g) || [];
  const meshCount = primitiveHits.length;
  if (meshCount < 5) {
    errors.push(`Yetersiz sahne zenginliği (${meshCount} öge — en az 5 3D öge/karakter/kit gerekli).`);
  }

  // 11) Common double-offset pitfall warning
  if (/<SocketMount3D[\s\S]{0,180}<(?:OpenNotebook3D|ClayYogurtBowl3D|ParchmentScroll3D)[^>]*position=\{\[(?!\s*0\s*,\s*0\s*,\s*0\s*\])/.test(src)) {
    warnings.push('SocketMount3D içindeki çocuk bileşende sıfır dışı position tespit edildi (çift kayma riski).');
  }

  return { ok: errors.length === 0, errors, warnings, meshCount };
}

/**
 * Stage 2 — Single focused Art Direction planning call (uses strong coder model, NEVER flash-lite).
 */
async function planArtDirection({
  topic = '',
  fact = '',
  timedScenes = [],
  nicheId = 'chaos',
  hostAccount = 'EPOCH',
  lang = 'en',
  apiKey = '',
  apiKeys = null,
  localLlm = null
}) {
  const isHistorical = world3dDirector.isHistoricalOrFolkTopic(`${topic} ${fact} ${timedScenes.map((s) => s.text || '').join(' ')}`);
  const noFixedHost = /^(jokes|fikra|fıkra|comedy)$/i.test(String(nicheId || '').trim());
  const isTr = String(lang || 'en').toLowerCase() === 'tr';

  const prompt = [
    `You are the Lead Art Director & Production Designer for a 1080x1920 stylized 3D animated short film.`,
    `TOPIC: "${topic}"`,
    fact ? `FACT: "${fact}"` : '',
    `LANGUAGE: ${isTr ? 'TURKISH' : 'ENGLISH'} | NICHE: ${nicheId} | HISTORICAL/FOLK: ${isHistorical ? 'YES (STRICT PERIOD LOCK!)' : 'NO'}`,
    noFixedHost
      ? `CAST RULE: ZERO fixed mascot! Invent unique, memorable characters for this exact story.`
      : `CAST RULE: Keep host "${hostAccount}" visually consistent across every scene.`,
    isHistorical
      ? `ERA LOCK: Use ONLY period-accurate clothing (e.g. scholar_robe, robe_cape, apron, vest, white turban #F8FAFC, fez, full_beard) and natural/historical props. FORBID smartphones, skyscrapers, spotlights, laptops, grocery shelves, holograms, lightbulbs, megaphones, cash stacks.`
      : '',
    `SCENES (${timedScenes.length}):`,
    ...timedScenes.map((s, i) => `  ${i}: "${s.text}"${s.visualHint ? ` [visual: ${s.visualHint}]` : ''}`),
    ``,
    `Return STRICT JSON ONLY:`,
    `{`,
    `  "era": "e.g. 13th_century_anatolia | medieval_europe | modern_everyday",`,
    `  "musicMood": "comedy_playful | mystery_history | science_wonder | warm_emotional | tense_drama | epic_reveal",`,
    `  "palette": { "sky": "#HEX", "primary": "#HEX", "secondary": "#HEX", "accent": "#HEX" },`,
    `  "lightingMood": "bright_day | golden | candlelit | warm_indoor | studio | night",`,
    `  "forbiddenItems": ["..."],`,
    `  "castMap": { "HODJA": { "skinColor": "#F3CFB6", "outfit": "scholar_robe", "topColor": "#1E3A5F", "accentColor": "#10B981", "headwear": "turban", "headwearColor": "#F8FAFC", "facialHair": "full_beard", "hairColor": "#E5E7EB", "ageRole": "elder", "build": "stout" } },`,
    `  "sceneBriefs": [ { "sceneIndex": 0, "setting": "...", "action": "...", "cameraIntent": "wide | medium | closeup | heroic_low | macro", "mood": "bright_day | golden | candlelit | warm_indoor" } ]`,
    `}`
  ].filter(Boolean).join('\n');

  const res = await coder.callStrongCoderModel({
    parts: [{ text: prompt }],
    jsonMode: true,
    maxOutputTokens: 8192,
    temperature: 0.32,
    apiKey,
    apiKeys,
    localLlm
  });
  const parsed = JSON.parse(coder.stripCodeFences(res.text));
  const castMap = {};
  const rawCast = (parsed && parsed.castMap && typeof parsed.castMap === 'object') ? parsed.castMap : {};
  for (const [k, v] of Object.entries(rawCast)) {
    castMap[k] = {
      ...v,
      ...(v && v.headwear === 'turban' && !v.headwearColor ? { headwearColor: '#F8FAFC' } : {})
    };
  }
  return {
    model: res.model,
    isHistorical,
    era: String(parsed.era || (isHistorical ? 'historical_folk' : 'modern_everyday')),
    musicMood: String(parsed.musicMood || (noFixedHost ? 'comedy_playful' : 'mystery_history')),
    palette: parsed.palette && typeof parsed.palette === 'object' ? parsed.palette : { sky: '#7DD3FC', primary: '#1E3A5F', secondary: '#10B981', accent: '#F59E0B' },
    lightingMood: String(parsed.lightingMood || 'bright_day'),
    forbiddenItems: Array.isArray(parsed.forbiddenItems) ? parsed.forbiddenItems.map(String) : [],
    castMap,
    sceneBriefs: Array.isArray(parsed.sceneBriefs) ? parsed.sceneBriefs : []
  };
}

/**
 * Stage 3 — Generates ONE standalone movie-grade R3F JSX scene file (`Scene_i.jsx`).
 * Automatically retries up to 3 times if esbuild or the deterministic auditor flags any error.
 */
async function generateSingleSceneJsx({
  sceneIndex = 0,
  timedScene = {},
  artDirection = {},
  prevSceneSummary = '',
  glbCatalogPrompt = '',
  repairFeedback = '',
  lang = 'en',
  apiKey = '',
  apiKeys = null,
  localLlm = null,
  maxCodeAttempts = 3
}) {
  const brief = (artDirection.sceneBriefs || []).find((b) => Number(b.sceneIndex) === sceneIndex) || {};
  const isHistorical = Boolean(artDirection.isHistorical);
  let lastErrors = [];
  let lastCode = '';
  let lastModel = '';

  for (let attempt = 1; attempt <= maxCodeAttempts; attempt++) {
    const prompt = [
      `You are a Senior React Three Fiber 3D Animator writing ONE standalone JSX module: Scene_${sceneIndex}.jsx for a 1080x1920 vertical animated short.`,
      `SCENE ${sceneIndex} NARRATION (${lang}): "${timedScene.text || ''}"`,
      timedScene.visualHint ? `EXACT VISUAL DIRECTION (FOLLOW FAITHFULLY!): "${timedScene.visualHint}"` : '',
      brief.setting ? `SETTING: ${brief.setting} | ACTION: ${brief.action || ''} | CAMERA: ${brief.cameraIntent || 'medium'} | MOOD: ${brief.mood || artDirection.lightingMood || 'bright_day'}` : '',
      prevSceneSummary ? `PREVIOUS SCENE CONTINUITY: ${prevSceneSummary}` : '',
      `ERA: ${artDirection.era || 'general'} | PALETTE: ${JSON.stringify(artDirection.palette || {})}`,
      `CONSISTENT CAST MAP: ${JSON.stringify(artDirection.castMap || {})}`,
      isHistorical
        ? `STRICT ERA LOCK: NEVER include smartphone, phoneOverlay, city_skyline_lit, dramatic_stage_spotlights, laptop, monitor, grocery_shelf, hologram, lightbulb_glow, megaphone_3d, cash_stack_3d, or skyscraper!`
        : '',
      `AVAILABLE REUSABLE IMPORTS (USE ONLY THESE + react, three, @react-three/fiber):`,
      `- import { getWoodTexture, getWaterRippleTexture, getGrassShoreTexture, getClayCeramicTexture, getPlasterWallTexture, getStoneWallTexture, getNotebookPageTexture, getParchmentTexture, getBookSpineTexture, getChalkboardTexture, createCustomSignTexture } from '@world3d/TextureFactory.js';`,
      `- import { DustMotes3D, CandleStick3D, BookRow3D, TreeCluster3D, AnatolianCottage3D, ClayYogurtBowl3D, WoodenLadle3D, OpenNotebook3D, ParchmentScroll3D, Campfire3D, LakeShoreBackdrop3D } from '@world3d/StoryKit3D.jsx';`,
      `- import { SocketRegistryProvider, GroundedGroup3D, SocketMount3D } from '@world3d/AnchorSocket3D.jsx';`,
      `- import { GlbAsset3D } from '@world3d/GlbAsset3D.jsx';`,
      `- import { StylizedCharacter3D } from '@world3d/StylizedCharacter3D.jsx';`,
      `CC0 GLB ASSETS AVAILABLE:\n${glbCatalogPrompt || 'None'}`,
      ``,
      `EXACT COMPONENT API CHEATSHEET (FOLLOW VERBATIM — WRONG PROPS OR INVALID TAGS CRASH CHROMIUM!):`,
      `- StylizedCharacter3D (NEVER pass flat skinColor/outfit/rotation props! ALWAYS wrap in character={{...}} + isHost={false} + rotationY!):`,
      `  <StylizedCharacter3D isHost={false} character={{ skinColor: '#F3CFB6', hairStyle: 'bald', hairColor: '#E5E7EB', facialHair: 'full_beard', outfit: 'scholar_robe', topColor: '#1E3A5F', innerColor: '#F8FAFC', bottomColor: '#111827', shoeColor: '#5C3A21', accentColor: '#10B981', headwear: 'turban', headwearColor: '#F8FAFC', glasses: 'none', ageRole: 'elder', build: 'stout' }} pose="kneel_dig|stir_pot|explain|point_laugh|gasp_cover_mouth|facepalm|shrug_confused|point_up|cheer|thinking|inspect_artifact|neutral" expression="happy|focused|curious|confident|shocked|confused|neutral" talking={false} heldItem="none|ladle|cup|lantern|bag|hammer|sword|shield" frame={frame} fps={fps} durationFrames={Math.round(shotDur * fps)} rotationY={0.25} scale={1.0} />`,
      `- LakeShoreBackdrop3D (ALREADY includes sky, sun, clouds, grassy shore, blue lake, cottages, trees, dust, AND lights! NEVER add <sky>, extra giant <planeGeometry> floor/water, or extra scene lights!):`,
      `  <LakeShoreBackdrop3D localTime={localTime} mood="bright_day|golden|night" yogurtRipple={true} ripplePos={[0, 0.015, -2.1]} />`,
      `- StoryKit3D props (y=0 local origin): <ClayYogurtBowl3D position={[0,0,0]} scale={1.1} fillLevel={1.0} showSpoon={true} />, <WoodenLadle3D position={[0,0,0]} scale={1.0} yogurtTip={true} />, <AnatolianCottage3D position={[x,0,z]} rotationY={0} scale={1} />, <TreeCluster3D position={[x,0,z]} scale={1} variant="broadleaf|cypress" />, <GroundedGroup3D position={[x,0,z]} surfaceY={0}>...</GroundedGroup3D>`,
      `- TextureFactory: every get*Texture() returns a THREE.CanvasTexture — ALWAYS write <meshStandardMaterial map={tex} />, NEVER {...tex}!`,
      `- MANDATORY 9:16 PORTRAIT FRAMING: For 2-4 characters set camera z = 5.4..6.2, fov = 50, and place actors strictly within x = -1.15..+1.15 so zero heads/arms are edge-cropped!`,
      `- FORBIDDEN: NEVER invent lowercase JSX tags like <sky>, <clouds>, <water>, <sun>. NEVER call useFrame() (Remotion is frame-driven — animate ONLY with localTime / frame props!).`,
      ``,
      `MANDATORY MODULE CONTRACT:`,
      `1. Export "export const SCENE_CAMERA = { startPos: [x,y,z], endPos: [x,y,z], startLook: [x,y,z], endLook: [x,y,z], fov: 50 };" (fov strictly 36-62).`,
      `2. Export "export const SceneComponent = ({ localTime = 0, shotDur = 5.0, frame = 0, fps = 30 }) => { ... };"`,
      `3. Ground EVERY table/character/bowl/prop cleanly at y=0 (wrap with <GroundedGroup3D position={[x,0,z]} surfaceY={0}>). Keep trees on grass bank (z >= -0.45), NEVER in lake water.`,
      `4. NO eval, fetch, require, process, or external URLs. Return ONLY the clean JSX module code.`,
      repairFeedback ? `\nDIRECTOR VISION QA FEEDBACK (FIX ALL OF THESE DIRECTLY!):\n${repairFeedback}` : '',
      lastErrors.length ? `\nPREVIOUS ATTEMPT FAILED AUDIT — FIX EVERY ERROR:\n- ${lastErrors.join('\n- ')}` : ''
    ].filter(Boolean).join('\n');

    const res = await coder.callStrongCoderModel({
      parts: [{ text: prompt }],
      jsonMode: false,
      maxOutputTokens: 16384,
      temperature: attempt === 1 ? 0.35 : 0.2,
      apiKey,
      apiKeys,
      localLlm
    });

    lastModel = res.model;
    lastCode = stripCodeFencesKeepJsx(res.text);
    const audit = auditGeneratedSceneCode(lastCode, {
      sceneIndex,
      era: artDirection.era,
      isHistorical,
      forbiddenItems: artDirection.forbiddenItems
    });
    if (audit.ok) {
      return { ok: true, model: lastModel, code: lastCode, audit, attempts: attempt };
    }
    lastErrors = audit.errors;
    console.warn(`[codegen-3d] Sahne ${sceneIndex} deneme ${attempt}/${maxCodeAttempts} audit reddi: ${lastErrors.join(' | ').slice(0, 180)}`);
  }

  throw new Error(`Sahne ${sceneIndex} ${maxCodeAttempts} denemede geçerli JSX üretemedi: ${lastErrors.join(' | ')}`);
}

/**
 * Writes an isolated Remotion entry folder inside `<jobDir>/codegen_project/`
 * without ever touching tracked workspace files in `remotion/`.
 */
function writeCodegenRemotionProject({ projectDir, timeline, sceneCodes }) {
  fs.mkdirSync(projectDir, { recursive: true });
  fs.writeFileSync(path.join(projectDir, 'timeline.json'), JSON.stringify(timeline, null, 2), 'utf8');

  const imports = [];
  const switches = [];
  const camEntries = [];
  sceneCodes.forEach((code, i) => {
    fs.writeFileSync(path.join(projectDir, `Scene_${i}.jsx`), code, 'utf8');
    imports.push(`import { SceneComponent as Scene_${i}, SCENE_CAMERA as Cam_${i} } from './Scene_${i}.jsx';`);
    switches.push(`      case ${i}: return <Scene_${i} localTime={localTime} shotDur={shotDur} frame={localFrame} fps={fps} />;`);
    camEntries.push(`  Cam_${i}`);
  });

  const filmJsx = `import React, { useMemo } from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { SocketRegistryProvider } from '@world3d/AnchorSocket3D.jsx';
${imports.join('\n')}

const SCENE_CAMERAS = [
${camEntries.join(',\n')}
];

function easeInOutCubic(t) {
  const x = Math.max(0, Math.min(1, t));
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}
function lerp3(a, b, u) {
  return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
}

const CameraRig = ({ camSpec, localTime, shotDur }) => {
  const { camera } = useThree();
  const spec = camSpec || { startPos: [0, 2.0, 4.4], endPos: [0, 1.9, 3.8], startLook: [0, 1.2, 0], endLook: [0, 1.2, 0], fov: 46 };
  const u = easeInOutCubic(localTime / Math.max(0.5, shotDur));
  const sp = Array.isArray(spec.startPos) ? spec.startPos : [0, 2.0, 4.4];
  const ep = Array.isArray(spec.endPos) ? spec.endPos : sp;
  const sl = Array.isArray(spec.startLook) ? spec.startLook : [0, 1.2, 0];
  const el = Array.isArray(spec.endLook) ? spec.endLook : sl;
  const p = lerp3(sp, ep, u);
  const l = lerp3(sl, el, u);
  const fov = Math.max(36, Math.min(62, Number(spec.fov) || 46));
  camera.position.set(p[0] + Math.sin(localTime * 0.8) * 0.025, p[1] + Math.cos(localTime * 0.65) * 0.015, p[2]);
  if (Math.abs(camera.fov - fov) > 0.05) {
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }
  camera.lookAt(l[0], l[1], l[2]);
  return null;
};

const Captions = ({ shot, localTime }) => {
  const words = useMemo(() => (shot && Array.isArray(shot.words) ? shot.words : []), [shot]);
  const chunks = useMemo(() => {
    const out = [];
    for (let i = 0; i < words.length; i += 3) {
      const group = words.slice(i, i + 3);
      out.push({ words: group, start: group[0].start, end: group[group.length - 1].end });
    }
    return out;
  }, [words]);
  if (!chunks.length) return null;
  const active = chunks.find((c, idx) => {
    const nextStart = chunks[idx + 1] ? chunks[idx + 1].start : c.end + 0.65;
    return localTime >= c.start - 0.1 && localTime < nextStart - 0.02;
  }) || null;
  if (!active) return null;
  return (
    <div style={{ position: 'absolute', left: 68, right: 68, bottom: 210, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '12px 26px', pointerEvents: 'none', zIndex: 20 }}>
      {active.words.map((w, i) => {
        const cur = localTime >= w.start - 0.05 && localTime <= w.end + 0.1;
        return (
          <span key={i} style={{
            display: 'inline-block',
            fontFamily: 'Inter, "Segoe UI", Arial, sans-serif',
            fontSize: 64,
            fontWeight: 900,
            color: cur ? '#FACC15' : '#FFFFFF',
            transform: cur ? 'scale(1.08)' : 'scale(1)',
            textShadow: '0 6px 24px rgba(0,0,0,0.88), 0 0 4px rgba(0,0,0,0.95)',
            WebkitTextStroke: '3px rgba(10,12,18,0.88)'
          }}>{String(w.word || '').toLocaleUpperCase('tr-TR')}</span>
        );
      })}
    </div>
  );
};

export const CodegenFilm = ({ timeline }) => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const shots = (timeline && Array.isArray(timeline.shots)) ? timeline.shots : [];
  const activeShot = shots.find((s) => frame >= s.startFrame && frame < s.startFrame + s.durationFrames)
    || shots[shots.length - 1]
    || { index: 0, startFrame: 0, durationFrames: 120, durationSec: 4, words: [] };
  const localFrame = Math.max(0, frame - activeShot.startFrame);
  const localTime = localFrame / Math.max(1, fps);
  const shotDur = Math.max(0.5, activeShot.durationSec || activeShot.durationFrames / Math.max(1, fps));
  const camSpec = SCENE_CAMERAS[activeShot.index] || SCENE_CAMERAS[0];

  const renderBody = () => {
    switch (activeShot.index) {
${switches.join('\n')}
      default: return <Scene_0 localTime={localTime} shotDur={shotDur} frame={localFrame} fps={fps} />;
    }
  };

  return (
    <AbsoluteFill style={{ backgroundColor: '#0B1120', overflow: 'hidden' }}>
      <ThreeCanvas width={width} height={height} shadows dpr={1} camera={{ fov: 46, near: 0.1, far: 80, position: [0, 2.0, 4.4] }} gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.06 }}>
        <CameraRig camSpec={camSpec} localTime={localTime} shotDur={shotDur} />
        <SocketRegistryProvider>{renderBody()}</SocketRegistryProvider>
      </ThreeCanvas>
      <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', background: 'linear-gradient(180deg, rgba(0,0,0,0.18) 0%, rgba(0,0,0,0) 18%, rgba(0,0,0,0) 70%, rgba(0,0,0,0.44) 100%)', zIndex: 10 }} />
      <Captions shot={activeShot} localTime={localTime} />
    </AbsoluteFill>
  );
};
`;

  const indexJs = `import React from 'react';
import { Composition, registerRoot } from 'remotion';
import { CodegenFilm } from './CodegenFilm.jsx';

export const Root = () => (
  <Composition
    id="CodegenFilm"
    component={CodegenFilm}
    durationInFrames={${Math.max(30, timeline.totalFrames || 150)}}
    fps={${timeline.fps || 30}}
    width={1080}
    height={1920}
    defaultProps={{ timeline: { fps: 30, totalFrames: 150, shots: [] } }}
  />
);
registerRoot(Root);
`;

  fs.writeFileSync(path.join(projectDir, 'CodegenFilm.jsx'), filmJsx, 'utf8');
  fs.writeFileSync(path.join(projectDir, 'index.js'), indexJs, 'utf8');
  return path.join(projectDir, 'index.js');
}

function makeCodegenWebpackOverride(currentConfig) {
  const prevModules = (currentConfig.resolve && currentConfig.resolve.modules) || [];
  const prevAlias = (currentConfig.resolve && currentConfig.resolve.alias) || {};
  return {
    ...currentConfig,
    resolve: {
      ...currentConfig.resolve,
      modules: [NODE_MODULES_DIR, ...prevModules],
      alias: {
        ...prevAlias,
        '@world3d': WORLD3D_COMPONENTS_DIR,
        react: path.join(NODE_MODULES_DIR, 'react'),
        'react-dom': path.join(NODE_MODULES_DIR, 'react-dom'),
        three: path.join(NODE_MODULES_DIR, 'three'),
        remotion: path.join(NODE_MODULES_DIR, 'remotion'),
        '@react-three/fiber': path.join(NODE_MODULES_DIR, '@react-three', 'fiber'),
        '@remotion/three': path.join(NODE_MODULES_DIR, '@remotion', 'three')
      }
    }
  };
}

/**
 * Full 4-stage autonomous R3F JSX Codegen Studio render pipeline with strict >= 9/10 locked QA gate.
 */
async function renderCodegen3DFilm({
  topic = '',
  fact = '',
  scenes = [],
  targetAccount = 'EPOCH',
  nicheId = 'chaos',
  lang = 'en',
  fps = 30,
  jobDir,
  outputVideoPath,
  apiKey = '',
  apiKeys = null,
  directorApiKey = '',
  directorApiKeys = null,
  localLlm = null,
  ffmpegBin = 'ffmpeg',
  minQaScore = 9,
  maxQaRounds = 6,
  strictQaGate = true
}) {
  fs.mkdirSync(jobDir, { recursive: true });
  const bundler = require('@remotion/bundler');
  const renderer = require('@remotion/renderer');
  const avail = remotionRenderer.checkRemotionAvailability();
  const browserExecutable = avail.browserExecutable || undefined;

  const mergedKeys = world3dDirector.mergeDirectorAndWriterKeys({ directorApiKey, directorApiKeys, apiKey, apiKeys });
  const primaryKey = mergedKeys[0] || '';
  const hostAccount = String(targetAccount || nicheId || 'EPOCH').trim().toUpperCase();
  const effLang = String(lang || 'en').trim().toLowerCase() === 'tr' ? 'tr' : 'en';

  // Stage 1: Build exact timeline
  let cursor = 0;
  const shots = scenes.map((sc, i) => {
    const text = String((sc && sc.text) || '').trim();
    const visualHint = String((sc && (sc.visualHint || sc.visual_prompt || sc.image_prompt)) || '').trim();
    const durSec = Number(sc && sc.durationSec) || Math.max(3.6, Math.min(7.0, text.split(/\s+/).length * 0.4 + 1.0));
    const durationFrames = Math.max(18, Math.round(durSec * fps));
    const startFrame = cursor;
    cursor += durationFrames;
    const words = Array.isArray(sc && sc.words) && sc.words.length ? sc.words : [];
    return { index: i, id: `scene_${i}`, text, visualHint, startSec: Number((startFrame / fps).toFixed(3)), durationSec: Number(durSec.toFixed(3)), startFrame, durationFrames, words };
  });
  const timeline = { topic, fps, totalFrames: Math.max(30, cursor), shots };

  // Stage 2: Art Direction
  console.log(`[codegen-3d] Stage 2: Planning Art Direction (era lock, castMap, palette, ${shots.length} scenes)...`);
  const artDirection = await planArtDirection({
    topic, fact, timedScenes: shots, nicheId, hostAccount, lang: effLang,
    apiKey: primaryKey, apiKeys: mergedKeys, localLlm
  });
  fs.writeFileSync(path.join(jobDir, 'art_direction_3d.json'), JSON.stringify(artDirection, null, 2), 'utf8');

  // Stage 3: Per-scene R3F JSX generation
  const glbCatalogPrompt = glbRegistry.buildGlbCatalogPrompt();
  const sceneCodes = [];
  for (let i = 0; i < shots.length; i++) {
    console.log(`[codegen-3d] Stage 3: Generating bespoke Scene_${i}.jsx...`);
    const gen = await generateSingleSceneJsx({
      sceneIndex: i,
      timedScene: shots[i],
      artDirection,
      prevSceneSummary: i > 0 ? `Scene ${i - 1}: "${shots[i - 1].text}"` : '',
      glbCatalogPrompt,
      lang: effLang,
      apiKey: primaryKey,
      apiKeys: mergedKeys,
      localLlm
    });
    sceneCodes.push(gen.code);
  }

  // Stage 4: Locked per-scene Vision QA + direct full-scene JSX rewrite
  const projectDir = path.join(jobDir, 'codegen_project');
  const stillsDir = path.join(jobDir, 'codegen_stills');
  fs.mkdirSync(stillsDir, { recursive: true });
  const lockedScenes = new Set();
  const qaHistory = [];
  let chosenGl = 'angle';
  let lastOverall = 0;
  let allPassed = false;
  let serveUrl = '';
  let comp = null;

  for (let r = 1; r <= Math.max(1, maxQaRounds); r++) {
    const entryPoint = writeCodegenRemotionProject({ projectDir, timeline, sceneCodes });
    serveUrl = await bundler.bundle({
      entryPoint,
      webpackOverride: makeCodegenWebpackOverride,
      onProgress: () => {}
    });
    try {
      comp = await renderer.selectComposition({ serveUrl, id: 'CodegenFilm', inputProps: { timeline }, browserExecutable, chromiumOptions: { gl: 'angle' }, timeoutInMilliseconds: 120000 });
      chosenGl = 'angle';
    } catch {
      comp = await renderer.selectComposition({ serveUrl, id: 'CodegenFilm', inputProps: { timeline }, browserExecutable, chromiumOptions: { gl: 'swiftshader' }, timeoutInMilliseconds: 120000 });
      chosenGl = 'swiftshader';
    }
    comp = { ...comp, props: { timeline }, durationInFrames: timeline.totalFrames, fps, width: 1080, height: 1920 };

    const toRender = shots.map((s) => s.index).filter((i) => !lockedScenes.has(i));
    console.log(`[codegen-3d] Stage 4 (Tur ${r}/${maxQaRounds}): ${toRender.length} sahne karesi render ediliyor (kilitli=${lockedScenes.size})...`);
    let pendingRender = [...toRender];
    for (let rtTry = 0; rtTry <= 2 && pendingRender.length; rtTry++) {
      const crashedScenes = [];
      for (const sIdx of pendingRender) {
        const sh = shots[sIdx];
        const midFrame = Math.min(timeline.totalFrames - 1, sh.startFrame + Math.round(sh.durationFrames * 0.5));
        try {
          await renderer.renderStill({
            composition: comp, serveUrl, output: path.join(stillsDir, `scene_${sIdx}.png`),
            frame: midFrame, inputProps: { timeline }, browserExecutable, chromiumOptions: { gl: chosenGl }, timeoutInMilliseconds: 120000
          });
        } catch (rtErr) {
          const errMsg = String((rtErr && rtErr.message) || rtErr).slice(0, 320);
          console.warn(`[codegen-3d] Sahne ${sIdx} Chromium çalışma zamanı hatası (onarım ${rtTry}/2): ${errMsg}`);
          crashedScenes.push({ sceneIndex: sIdx, error: errMsg });
        }
      }
      if (!crashedScenes.length) break;
      if (rtTry >= 2) {
        throw new Error(`Sahne(ler) Chromium render sırasında çöktü: ${crashedScenes.map((c) => `Scene_${c.sceneIndex}: ${c.error}`).join(' | ')}`);
      }
      for (const cs of crashedScenes) {
        const fixed = await generateSingleSceneJsx({
          sceneIndex: cs.sceneIndex,
          timedScene: shots[cs.sceneIndex],
          artDirection,
          prevSceneSummary: cs.sceneIndex > 0 ? `Scene ${cs.sceneIndex - 1}: "${shots[cs.sceneIndex - 1].text}"` : '',
          glbCatalogPrompt,
          repairFeedback: `CRITICAL CHROMIUM RUNTIME CRASH: ${cs.error}\nFix this exact crash immediately! Do NOT use invalid R3F tags (<sky>, <clouds>, <water>), undefined vars, {...tex} spreads, or useFrame().`,
          lang: effLang,
          apiKey: primaryKey,
          apiKeys: mergedKeys,
          localLlm
        });
        sceneCodes[cs.sceneIndex] = fixed.code;
      }
      const repairedEntry = writeCodegenRemotionProject({ projectDir, timeline, sceneCodes });
      serveUrl = await bundler.bundle({
        entryPoint: repairedEntry,
        webpackOverride: makeCodegenWebpackOverride,
        onProgress: () => {}
      });
      comp = await renderer.selectComposition({ serveUrl, id: 'CodegenFilm', inputProps: { timeline }, browserExecutable, chromiumOptions: { gl: chosenGl }, timeoutInMilliseconds: 120000 });
      comp = { ...comp, props: { timeline }, durationInFrames: timeline.totalFrames, fps, width: 1080, height: 1920 };
      pendingRender = crashedScenes.map((c) => c.sceneIndex);
    }

    const parts = [{
      text: [
        `You are the SOLE SUPREME EXECUTIVE DIRECTOR grading ${shots.length} 1080x1920 3D stills (Round ${r}).`,
        `TOPIC: "${topic}" | ERA: ${artDirection.era}`,
        `STYLE CALIBRATION: The target visual style is intentionally stylized low-poly / Roblox-Toy 3D animation (NOT photorealistic Unreal Engine!). Grade relative to clean stylized 3D cartoons: if a scene has zero edge-cropping, zero mesh clipping, zero floating objects, period-accurate costumes/props, clear storytelling matching narration, and pleasant framing/background, you MUST score it 9/10 or 10/10! Reserve <= 6/10 for genuine visual defects (cropped faces, floating/buried objects, wrong modern props/costumes, blank void, or character collisions).`,
        `SCORE each scene 1-10 strictly. Pass ONLY if score >= ${minQaScore}, zero clipping, zero floating objects, period-accurate, crisp composition, faithful to narration:`,
        ...shots.map((s) => `Scene ${s.index}: "${s.text}"`),
        `Return STRICT JSON: { "overall_score": 1-10, "approved": true|false, "summary": "...", "scenes": [ { "sceneIndex": 0, "score": 1-10, "defects": ["..."] } ] }`
      ].join('\n')
    }];
    for (const sh of shots) {
      const p = path.join(stillsDir, `scene_${sh.index}.png`);
      if (fs.existsSync(p)) parts.push({ inlineData: { mimeType: 'image/png', data: fs.readFileSync(p).toString('base64') } });
    }

    const qaRes = await coder.callStrongCoderModel({
      parts, jsonMode: true, maxOutputTokens: 4096, temperature: 0.15,
      apiKey: primaryKey, apiKeys: mergedKeys, localLlm
    });
    const verdict = JSON.parse(coder.stripCodeFences(qaRes.text));
    const scenesReport = Array.isArray(verdict.scenes) ? verdict.scenes : [];
    const scores = scenesReport.map((x) => Number(x && x.score) || 0).filter((n) => n > 0);
    lastOverall = Number(verdict.overall_score) || (scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : 0);
    qaHistory.push({ round: r, model: qaRes.model, overallScore: lastOverall, summary: verdict.summary || '', scenes: scenesReport });

    const failing = [];
    for (const sr of scenesReport) {
      const si = Number(sr.sceneIndex);
      if (!Number.isInteger(si) || si < 0 || si >= shots.length) continue;
      if ((Number(sr.score) || 0) >= minQaScore) lockedScenes.add(si);
      else failing.push({ sceneIndex: si, defects: Array.isArray(sr.defects) ? sr.defects : [] });
    }

    if (lockedScenes.size === shots.length && lastOverall >= minQaScore) {
      allPassed = true;
      break;
    }
    if (r >= maxQaRounds) break;

    for (const f of failing) {
      console.log(`[codegen-3d] Scene_${f.sceneIndex}.jsx doğrudan yeniden yazılıyor (${f.defects.join('; ').slice(0, 120)})...`);
      const rewritten = await generateSingleSceneJsx({
        sceneIndex: f.sceneIndex,
        timedScene: shots[f.sceneIndex],
        artDirection,
        prevSceneSummary: f.sceneIndex > 0 ? `Scene ${f.sceneIndex - 1}: "${shots[f.sceneIndex - 1].text}"` : '',
        glbCatalogPrompt,
        repairFeedback: f.defects.join('\n- '),
        lang: effLang,
        apiKey: primaryKey,
        apiKeys: mergedKeys,
        localLlm
      });
      sceneCodes[f.sceneIndex] = rewritten.code;
    }
  }

  const qaReportPath = path.join(jobDir, 'codegen_qa_report.json');
  fs.writeFileSync(qaReportPath, JSON.stringify({
    topic, lang: effLang, era: artDirection.era, minQaScore, qaScore: lastOverall, qaApproved: allPassed,
    lockedCount: lockedScenes.size, totalScenes: shots.length, history: qaHistory
  }, null, 2), 'utf8');

  if (strictQaGate && !allPassed) {
    try { if (outputVideoPath && fs.existsSync(outputVideoPath)) fs.unlinkSync(outputVideoPath); } catch {}
    const err = new Error(`Codegen 3D Süper Direktör kalite kapısı geçilmedi (${lastOverall}/10 < ${minQaScore}/10). Video çıktıya verilmedi.`);
    err.code = 'DIRECTOR_QA_REJECTED';
    err.qaScore = lastOverall;
    err.minQaScore = minQaScore;
    err.qaReportPath = qaReportPath;
    throw err;
  }

  // Encode full 1080x1920 @ 30fps H.264 MP4
  const framesDir = path.join(jobDir, 'codegen_frames');
  fs.rmSync(framesDir, { recursive: true, force: true });
  fs.mkdirSync(framesDir, { recursive: true });
  await renderer.renderFrames({
    composition: comp, serveUrl, outputDir: framesDir, imageFormat: 'jpeg', jpegQuality: 92,
    inputProps: { timeline }, browserExecutable, chromiumOptions: { gl: chosenGl }, concurrency: 2, timeoutInMilliseconds: 600000
  });
  const firstFile = fs.readdirSync(framesDir).filter((f) => f.endsWith('.jpeg')).sort()[0] || 'element-000.jpeg';
  const digits = (firstFile.match(/\d+/) || ['000'])[0].length;
  const pat = /^element-/.test(firstFile) ? `element-%0${digits}d.jpeg` : `%0${digits}d.jpeg`;
  const ffBin = getFfmpegExe(ffmpegBin);
  cp.execFileSync(ffBin, ['-y', '-framerate', String(fps), '-i', path.join(framesDir, pat), '-c:v', 'libx264', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-crf', '18', '-movflags', '+faststart', outputVideoPath], { stdio: 'pipe' });
  fs.rmSync(framesDir, { recursive: true, force: true });

  let cinemaScorePath = '';
  try {
    const scoreOut = path.join(jobDir, 'cinema_score.wav');
    const scoreRes = cinemaScoreEngine.renderCinemaScoreWav({
      timedScenes: shots.map((s) => ({ startSec: s.startSec, words: s.words })),
      totalDurationSec: timeline.totalFrames / fps,
      musicMood: artDirection.musicMood || 'mystery_history',
      sfxEvents: [],
      outWavPath: scoreOut,
      hasVoice: true
    });
    if (scoreRes && scoreRes.ok && fs.existsSync(scoreOut)) cinemaScorePath = scoreOut;
  } catch {}

  return {
    outputVideoPath,
    cinemaScorePath,
    musicMood: artDirection.musicMood || '',
    directorModel: `codegen:${artDirection.model}`,
    totalFrames: timeline.totalFrames,
    durationSec: Number((timeline.totalFrames / fps).toFixed(2)),
    qaScore: lastOverall,
    qaApproved: allPassed,
    qaReportPath
  };
}

module.exports = {
  HISTORICAL_FORBIDDEN_TOKENS,
  auditGeneratedSceneCode,
  planArtDirection,
  generateSingleSceneJsx,
  writeCodegenRemotionProject,
  makeCodegenWebpackOverride,
  renderCodegen3DFilm
};
