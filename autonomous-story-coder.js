'use strict';

/**
 * Otonom 2D Hikâye Animasyon Kodlayıcı + Sahne-Bazlı Görsel QA Kendini Onarma Motoru (Yol 1)
 *
 * Mimari:
 *   - Zaman çizelgesi, 8-kare crossfade, kamera, kanal rozeti ve kelime-senkron üst altyazılar
 *     kilitli `remotion/DynamicStoryHost.jsx` içindedir (%0 siyah kare / %0 kayıp altyazı).
 *   - Gemini 3.1 Pro (Vertex AI) her sahne için paralel olarak sadece o sahneye özel
 *     temiz pastel düz-vektör SVG bileşenini (`Scene0`, `Scene1`, ...) yazar (~25-35 sn).
 *   - Webpack derleme + renderStill ön-kareler + Gemini 3.1 Pro Multimodal Vision QA çalışır.
 *   - 8/10 altında kalan sahneler tek tek hedefli olarak onarılır (max 2-3 tur).
 *   - Onay sonrası 1080x1920 30fps final MP4 render + FFmpeg sağlık kontrolü yapılır.
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawnSync } = require('child_process');
const remotionRenderer = require('./remotion-renderer');
const qa = require('./story-animation-qa');

const GENERATED_SLOT_PATH = path.join(__dirname, 'remotion', 'GeneratedSceneSlot.jsx');
const KEYS_DIR = path.join(__dirname, 'keys');

let vertexTokenCache = { token: '', expiresAtMs: 0, saPath: '' };

function b64Url(input) {
  const buf = Buffer.isBuffer(input) ? input : Buffer.from(String(input), 'utf8');
  return buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function findVertexServiceAccountPath() {
  if (process.env.GOOGLE_APPLICATION_CREDENTIALS && fs.existsSync(process.env.GOOGLE_APPLICATION_CREDENTIALS)) {
    return process.env.GOOGLE_APPLICATION_CREDENTIALS;
  }
  if (!fs.existsSync(KEYS_DIR)) return '';
  const files = fs.readdirSync(KEYS_DIR).filter((f) => /\.json$/i.test(f));
  for (const f of files) {
    const full = path.join(KEYS_DIR, f);
    try {
      const parsed = JSON.parse(fs.readFileSync(full, 'utf8'));
      if (parsed && parsed.type === 'service_account' && parsed.private_key && parsed.client_email && parsed.project_id) {
        return full;
      }
    } catch (_) {}
  }
  return '';
}

async function getVertexAuth(saPathOverride) {
  const saPath = saPathOverride || findVertexServiceAccountPath();
  if (!saPath) return null;
  const sa = JSON.parse(fs.readFileSync(saPath, 'utf8'));
  const now = Date.now();
  if (vertexTokenCache.token && vertexTokenCache.saPath === saPath && now < vertexTokenCache.expiresAtMs - 60000) {
    return { token: vertexTokenCache.token, projectId: sa.project_id };
  }
  const iat = Math.floor(now / 1000);
  const exp = iat + 3600;
  const header = { alg: 'RS256', typ: 'JWT', kid: sa.private_key_id || undefined };
  const claim = {
    iss: sa.client_email,
    scope: 'https://www.googleapis.com/auth/cloud-platform',
    aud: 'https://oauth2.googleapis.com/token',
    iat,
    exp
  };
  const unsigned = `${b64Url(JSON.stringify(header))}.${b64Url(JSON.stringify(claim))}`;
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(unsigned);
  signer.end();
  const jwt = `${unsigned}.${b64Url(signer.sign(sa.private_key))}`;

  const form = `grant_type=${encodeURIComponent('urn:ietf:params:oauth:grant-type:jwt-bearer')}&assertion=${encodeURIComponent(jwt)}`;
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: form,
    signal: AbortSignal.timeout(20000)
  });
  const json = await res.json();
  if (!res.ok || !json.access_token) {
    throw new Error(`Vertex OAuth failed HTTP ${res.status}: ${JSON.stringify(json).slice(0, 180)}`);
  }
  vertexTokenCache = {
    token: json.access_token,
    expiresAtMs: now + Math.max(300, Number(json.expires_in) || 3600) * 1000,
    saPath
  };
  return { token: json.access_token, projectId: sa.project_id };
}

async function callGeminiModel({ parts, jsonMode = false, maxOutputTokens = 8192, temperature = 0.45, apiKey = '', models = null, timeoutMs = 120000 }) {
  const candidates = Array.isArray(models) && models.length
    ? models
    : ['gemini-3.1-pro-preview', 'gemini-3-flash-preview'];
  const vertexAuth = await getVertexAuth().catch(() => null);
  const directKey = String(apiKey || process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').trim();

  if (!vertexAuth && !directKey) {
    throw new Error('Ne Vertex AI service account (keys/*.json) ne de GEMINI_API_KEY bulundu.');
  }

  let lastErr = '';
  for (const modelId of candidates) {
    const genCfg = { maxOutputTokens: Math.max(16384, Number(maxOutputTokens) || 16384), temperature };
    if (/3\.1-pro|2\.5-pro/i.test(modelId)) {
      genCfg.thinkingConfig = { thinkingBudget: 2048 };
    }
    if (jsonMode) genCfg.responseMimeType = 'application/json';
    const body = JSON.stringify({
      contents: [{ role: 'user', parts }],
      generationConfig: genCfg
    });

    try {
      let res;
      if (vertexAuth) {
        const url = `https://aiplatform.googleapis.com/v1/projects/${encodeURIComponent(vertexAuth.projectId)}/locations/global/publishers/google/models/${encodeURIComponent(modelId)}:generateContent`;
        res = await fetch(url, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${vertexAuth.token}`,
            'Content-Type': 'application/json'
          },
          body,
          signal: AbortSignal.timeout(timeoutMs)
        });
      } else {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelId)}:generateContent`;
        res = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': directKey
          },
          body,
          signal: AbortSignal.timeout(timeoutMs)
        });
      }

      const rawText = await res.text();
      if (!res.ok) {
        lastErr = `${modelId} HTTP ${res.status}: ${rawText.replace(/\s+/g, ' ').slice(0, 220)}`;
        console.warn(`[autonomous-2d] ${lastErr}`);
        continue;
      }
      const data = JSON.parse(rawText);
      const outParts = data && data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts;
      const text = Array.isArray(outParts)
        ? outParts.filter((p) => p && typeof p.text === 'string' && !p.thought).map((p) => p.text).join('')
        : '';
      if (!text.trim()) {
        lastErr = `${modelId} returned empty text`;
        continue;
      }
      return { text, model: modelId };
    } catch (err) {
      lastErr = `${modelId}: ${String(err && err.message || err).slice(0, 180)}`;
      console.warn(`[autonomous-2d] ${lastErr}`);
    }
  }
  throw new Error(`Gemini çağrısı başarısız: ${lastErr}`);
}

function stripCodeFences(raw) {
  let s = String(raw || '').trim();
  const fenced = s.match(/```(?:jsx|javascript|js|tsx)?\s*\r?\n([\s\S]*?)```/i);
  if (fenced && fenced[1]) s = fenced[1].trim();
  // Strip any accidental import/export lines from per-scene snippets
  s = s.replace(/^\s*import\s+[\s\S]*?;\s*$/gm, '').trim();
  s = s.replace(/^\s*export\s+default\s+/gm, '').trim();
  s = s.replace(/^\s*export\s+(?=const\s+Scene\d+)/gm, '').trim();
  return s;
}

function validateSceneSnippetSafety(code, sceneIndex, visualStyle = 'storybook_pastel') {
  const errors = [];
  const src = String(code || '');
  const fnName = `Scene${sceneIndex}`;
  if (src.length < 250) errors.push(`${fnName} is too short (< 250 chars).`);
  if (!new RegExp(`(?:const|function)\\s+${fnName}\\b`).test(src)) {
    errors.push(`Missing required \`const ${fnName} = ({ localFrame, fps, durationFrames, progress, t }) => ...\` definition.`);
  }
  if (visualStyle === 'whatif_front_cartoon' && !/<FrontCartoonPuppet\b/.test(src)) {
    errors.push(`${fnName} MUST render <FrontCartoonPuppet /> as the hero character — NEVER draw custom human bodies/arms manually!`);
  }
  const forbidden = [
    { re: /\brequire\s*\(/, msg: 'Forbidden require()' },
    { re: /\beval\s*\(/, msg: 'Forbidden eval()' },
    { re: /\bnew\s+Function\b/, msg: 'Forbidden new Function' },
    { re: /\bfetch\s*\(/, msg: 'Forbidden fetch()' },
    { re: /\b(?:window|document|globalThis|process)\s*(?:\.|\[)/, msg: 'Forbidden DOM/Node global access' },
    { re: /<img\b/i, msg: 'Forbidden <img> tag — pure SVG only' },
    { re: /<svg\b/i, msg: 'Do NOT render an outer <svg> — return an SVG <g> group directly!' }
  ];
  for (const rule of forbidden) {
    if (rule.re.test(src)) errors.push(`${fnName}: ${rule.msg}`);
  }
  return { ok: errors.length === 0, errors };
}

function assembleGeneratedSceneSlot(sceneSnippets, castMap = null) {
  const names = sceneSnippets.map((_, idx) => `Scene${idx}`);
  const safeCast = castMap && typeof castMap === 'object' ? castMap : {};
  return [
    "import React from 'react';",
    "import { interpolate, spring } from 'remotion';",
    "import { PuppetCharacter } from './PuppetCharacter.jsx';",
    "import { FrontCartoonPuppet } from './FrontCartoonPuppet.jsx';",
    "import { ClashSparks, STORY_GROUND_Y } from './ParametricSets.jsx';",
    '',
    'const INK = "#261D1A";',
    `const CAST = ${JSON.stringify(safeCast, null, 2)};`,
    '',
    ...sceneSnippets.map((snippet, idx) => `// ================= SCENE ${idx} =================\n${snippet.trim()}\n`),
    `export const SCENE_RENDERERS = [${names.join(', ')}];`,
    ''
  ].join('\n');
}

async function planStoryCastAndSets({ topic, fact = '', timedScenes = [], apiKey = '' }) {
  const sceneListText = timedScenes
    .map((s) => `Scene ${s.index} (index=${s.index}): "${s.text}"`)
    .join('\n');

  const prompt = [
    'You are the Lead Art Director & Cast Designer for a viral 2D Cartoon "What If?" Short Film (1080x1920 vertical, rich multi-character ensemble scenes with detailed environments and clear grounded floor planes).',
    '',
    `TOPIC: ${topic}`,
    fact ? `PREMISE: ${fact}` : '',
    `SCENES (${timedScenes.length} total):`,
    sceneListText,
    '',
    'DESIGN THE FULL CAST SHEET AND PER-SCENE WORLD BLUEPRINT BEFORE ANIMATORS DRAW EACH SCENE:',
    '1. `cast`: Create an object mapping short snake_case IDs (e.g. `hero`, `mom`, `dad`, `best_friend`, `billionaire`, `bodyguard`, `barista`, `doctor`, `coach`, `stranger`) to EVERY distinct character mentioned or implied across the scenes (typically 2 to 6 characters! If the story involves family, friends, strangers, crowds, or new characters arriving in scenes 3-7, include ALL of them!).',
    '   Each cast entry MUST use ONLY valid `FrontCartoonPuppet` character fields:',
    '   - `label`: short uppercase display name (e.g. "YOU", "MOM", "DAD", "BEST FRIEND", "BILLIONAIRE")',
    '   - `skinColor`: realistic human skin hex ONLY (e.g. "#F6D8C4", "#F3CFB6", "#E8B896", "#C98B63", "#8D5524" — NEVER purple/blue/grey unless the character is explicitly an alien "#86EFAC"!)',
    '   - `age`: "child" | "teen" | "adult" | "elder"',
    '   - `build`: "slim" | "normal" | "stocky"',
    '   - `hairStyle`: "short" | "spiky" | "buzz" | "curly" | "long" | "bob" | "ponytail" | "bun" | "elder_balding" | "none"',
    '   - `hairColor`: hex (distinct per character so everyone is immediately recognizable!)',
    '   - `headwear`: "none" | "hijab" | "cap" | "beanie" | "tophat" | "chef" | "crown" | "headband" | "hardhat" | "police_cap" | "antennae" | "spider_mask"',
    '   - `headwearColor`: hex',
    '   - `glasses`: "none" | "round" | "square" | "sunglasses"',
    '   - `facialHair`: "none" | "mustache" | "beard" | "goatee" | "stubble"',
    '   - `earrings`: true | false',
    '   - `outfit`: "tee" | "hoodie" | "jacket" | "suit" | "cardigan" | "cardigan_skirt" | "blouse_skirt" | "dress" | "robe" | "coat" | "jersey" | "apron" | "spider" | "alien"',
    '   - `topColor`, `innerColor`, `bottomColor`, `shoeColor`, `accentColor`: distinct rich harmonious hex colors per character!',
    '   - `skirtDots`: true | false',
    '2. `hookBanner`: Short punchy 2-5 word UPPERCASE opening banner for Scene 0 (e.g. "SECRET BILLIONAIRE?", "3 DAYS TO SPEND IT", "NO LIES ALLOWED").',
    '3. `scenes`: Array with EXACTLY ' + timedScenes.length + ' items (`sceneIndex: 0..' + (timedScenes.length - 1) + '`). Every scene MUST have a DIFFERENT rich location/angle matching its spoken line (e.g. cozy bedroom, apartment doorway hallway, warm living room with sofa & curtains, busy neighborhood street with pastel buildings & fruit stalls, espresso cafe with counter & menu board, packed football stadium, cinema lobby/theater, dramatic pendant-lit dining room table, luxury bank vault, hospital room, etc.)!',
    '   For each scene include:',
    '   - `sceneIndex`: integer 0..' + (timedScenes.length - 1),
    '   - `location`: vivid concrete setting description',
    '   - `groundStyle`: explicit textured floor/ground plane description (e.g. "warm wood floorboards with plank seams and woven rug", "speckled terrazzo tiles with doormat", "asphalt sidewalk with red VIP carpet", "two-tone mowed football turf stripes", "checkered cafe tiles")',
    '   - `groundY`: integer between 1330 and 1385 (the horizon/floor start line where characters stand!)',
    '   - `lightingMood`: concrete lighting & atmosphere (e.g. "hanging warm pendant lamp cone over table", "sunny golden street daylight", "neon cinema marquee glow", "stadium floodlight beams")',
    '   - `backgroundDetails`: array of 6 to 8 specific architectural/prop elements to draw behind/around characters (windows, curtains, doors, furniture, wall clock, framed paintings, shelving, street awnings, labelled table props like "$100M" briefcase or "VIP" ticket)',
    '   - `characters`: array of 1 to 5 cast appearances in THIS scene (`id` MUST exist in `cast`!):',
    '     `{ "id": "hero", "x": 540, "y": 1350, "scale": 1.0, "facing": 1, "posture": "standing"|"seated", "expression": "neutral|happy|laugh|shocked|scared|worried|sad|angry|smirk|smug|closed_happy|crying", "leftArm": "down|wave|raise|point_up|cheer|hold_phone|hold_item|hold_up|chest|hips|point_out|cover_mouth|head_scratch|clap|shrug", "rightArm": "...", "leftHeld": "none|phone|briefcase|money_stack|popcorn|coffee|ticket|bag|book|envelope|flowers|ball|trophy|microphone|sign", "rightHeld": "...", "itemText": "", "phoneText": "", "talking": true|false, "emote": "none|sweat|shock_lines|dollar_spark|question|heart|anger|music" }`',
    '     SPACING RULE: For 1 character use x=540, scale=1.12; for 2 characters use x=320 & x=760, scale=1.02; for 3 characters use x=220, 540, 860, scale=0.92; for 4-5 characters stagger x across 160..920 with scale=0.80..0.88 and y=1320..1385 so NO faces overlap!',
    '   - `speakerLabel`: short UPPERCASE character name ONLY when a specific character speaks (e.g. "MOM", "DAD", "BEST FRIEND", "YOU") — ALWAYS "" (empty string) for narrator lines, NEVER write "NARRATOR"!',
    '   - `speakerColor`: vibrant hex pill color (e.g. "#EC4899", "#0EA5E9", "#F59E0B", "#10B981")',
    '',
    'Return STRICT JSON ONLY: { "hookBanner": "...", "cast": { ... }, "scenes": [ ... ] }'
  ].filter(Boolean).join('\n');

  const res = await callGeminiModel({
    parts: [{ text: prompt }],
    jsonMode: true,
    maxOutputTokens: 16384,
    temperature: 0.4,
    apiKey,
    models: ['gemini-3.1-pro-preview', 'gemini-3-flash-preview']
  });

  const parsed = JSON.parse(stripCodeFences(res.text));
  const cast = parsed && parsed.cast && typeof parsed.cast === 'object' ? parsed.cast : {};
  if (!Object.keys(cast).length) {
    cast.hero = {
      label: 'YOU',
      skinColor: '#F3CFB6',
      age: 'adult',
      build: 'normal',
      hairStyle: 'short',
      hairColor: '#3B2720',
      headwear: 'none',
      glasses: 'none',
      facialHair: 'none',
      outfit: 'hoodie',
      topColor: '#EA580C',
      innerColor: '#F8FAFC',
      bottomColor: '#1E293B',
      shoeColor: '#261D1A',
      accentColor: '#FACC15'
    };
  }
  const sceneBlueprints = Array.isArray(parsed && parsed.scenes) ? parsed.scenes : [];
  return {
    hookBanner: String((parsed && parsed.hookBanner) || '').trim().slice(0, 36),
    cast,
    sceneBlueprints,
    model: res.model
  };
}

function buildSingleScenePrompt({ topic, fact, sceneIndex, totalScenes, sceneText, allScenesSummary, visualStyle = 'storybook_pastel', castMap = null, sceneBlueprint = null }) {
  const fnName = `Scene${sceneIndex}`;
  if (visualStyle === 'whatif_front_cartoon') {
    const bp = sceneBlueprint || {};
    const groundY = Math.max(1310, Math.min(1400, Number(bp.groundY) || 1355));
    const castKeys = castMap && typeof castMap === 'object' ? Object.keys(castMap) : [];
    const castBlock = castKeys.length
      ? `LOCKED STORY CAST IN SCOPE (\`CAST\` object is ALREADY defined in this file — pass \`character={CAST.<id>}\`!):\n${castKeys.map((k) => `  - CAST.${k} (${castMap[k].label || k}): outfit=${castMap[k].outfit}, hair=${castMap[k].hairStyle}, headwear=${castMap[k].headwear || 'none'}, age=${castMap[k].age || 'adult'}`).join('\n')}`
      : '';
    const bpChars = Array.isArray(bp.characters) && bp.characters.length
      ? bp.characters.map((c) => `  - <FrontCartoonPuppet character={CAST.${c.id}} x={${Math.round(Number(c.x) || 540)}} y={${Math.round(Number(c.y) || groundY)}} scale={${Number(c.scale) || 1.0}} facing={${c.facing === -1 ? -1 : 1}} frame={localFrame} fps={fps} posture="${c.posture || 'standing'}" expression="${c.expression || 'neutral'}" leftArm="${c.leftArm || 'down'}" rightArm="${c.rightArm || 'down'}" leftHeld="${c.leftHeld || 'none'}" rightHeld="${c.rightHeld || 'none'}"${c.itemText ? ` itemText="${String(c.itemText).replace(/"/g, '')}"` : ''}${c.phoneText ? ` phoneText="${String(c.phoneText).replace(/"/g, '')}"` : ''} talking={${Boolean(c.talking)}} emote="${c.emote || 'none'}" />`).join('\n')
      : `  - <FrontCartoonPuppet character={CAST.${castKeys[0] || 'hero'}} x={540} y={${groundY}} scale={1.08} frame={localFrame} fps={fps} expression="shocked" />`;

    return [
      `You are a Lead 2D Cartoon Background Painter & Animator crafting ONE ultra-detailed, vibrant SVG scene (\`${fnName}\`) for a vertical 1080x1920 30fps "What If?" cartoon short film.`,
      '',
      `WHAT-IF TOPIC: ${topic}`,
      fact ? `STORY PREMISE: ${fact}` : '',
      `FULL ${totalScenes}-SCENE STORY ARC:\n${allScenesSummary}`,
      '',
      `YOUR ASSIGNED SCENE: Scene ${sceneIndex + 1} of ${totalScenes}`,
      `SPOKEN NARRATION FOR THIS SCENE: "${sceneText}"`,
      '',
      castBlock,
      '',
      'SCENE BLUEPRINT (FOLLOW THIS WORLD & STAGING CAREFULLY):',
      `- LOCATION: ${bp.location || 'Detailed everyday interior or street matching the narration'}`,
      `- MANDATORY DISTINCT FLOOR / GROUND PLANE (groundY = ${groundY}): ${bp.groundStyle || 'Textured wood plank floor or patterned tile floor with baseboard and contact shadows'}`,
      `- LIGHTING & ATMOSPHERE: ${bp.lightingMood || 'Warm directional light cone + rich ambient depth'}`,
      `- REQUIRED BACKGROUND ARCHITECTURE & PROPS (DRAW ALL OF THESE WITH CARE!): ${Array.isArray(bp.backgroundDetails) && bp.backgroundDetails.length ? bp.backgroundDetails.join('; ') : 'Windows with curtains, doorway/walls with trim, furniture, wall clock/art, hanging lamp, table/foreground props'}`,
      `- CHARACTERS IN THIS SCENE (USE THESE EXACT \`CAST.<id>\` PUPPETS!):\n${bpChars}`,
      '',
      'STRICT VISUAL & TECHNICAL RULES:',
      `1. Write ONLY \`const ${fnName} = ({ localFrame, fps, durationFrames, progress, t }) => { ... return (<g>...</g>); };\` (prefix any helper constants/gradient IDs with \`S${sceneIndex}_\` / \`s${sceneIndex}_\`).`,
      '2. Do NOT write `import` or `export` statements — `React`, `interpolate`, `spring`, `FrontCartoonPuppet`, `PuppetCharacter`, `ClashSparks`, `STORY_GROUND_Y`, `CAST`, and `INK` ("#261D1A") are ALREADY in scope!',
      '3. Do NOT render captions, channel badge, hook banner, or an outer `<svg>`! Return a `<g>` group directly inside the host\'s `1080x1920` SVG.',
      '4. MANDATORY GROUNDED FLOOR PLANE (NEVER FLOAT CHARACTERS ON A FLAT GRADIENT!):\n' +
        `   - Always draw a rich architectural wall/sky backdrop from y=-180 to y=${groundY}, a crisp baseboard/curb/horizon line at y=${groundY} with \`stroke={INK}\` (\`strokeWidth="5"\`), and a DETAILED textured floor/ground plane from y=${groundY} down to y=2100 (wood plank lines & grain, speckled terrazzo tiles, perspective sidewalk curb & red carpet, mowed turf stripes, checkered tiles, or patterned rug)!\n` +
        '   - Draw soft elliptical ground contact shadows (`fill="rgba(20,14,11,0.26)"`) right under every character\'s feet and furniture!',
      '5. BACKGROUND DETAIL MUST RIVAL THE CHARACTERS (ZERO PLAIN/EMPTY WALLS!):\n' +
        '   - Paint rich, bold-outlined (`stroke={INK}`, `strokeWidth="4"` to `4.5`) 2D cartoon environments: multi-pane windows with curtains & outdoor skyline, open doorways showing depth into another room, framed wall paintings & wall clocks, hanging pendant lamps casting warm SVG `<radialGradient>` / `<linearGradient>` light cones, bookshelves/sofas/counters/fruit-stalls/stadium-stands/tables loaded with clearly drawn story props!\n' +
        '   - If there is a table/counter in front of seated characters, draw the characters FIRST, then draw the foreground table + props (cash stacks, briefcase, coffee cups, documents, food) in front of their lower torso so depth looks 100% authentic!',
      '6. MULTI-CHARACTER CAST CONSISTENCY:\n' +
        '   - ALWAYS render EVERY character in this scene using `<FrontCartoonPuppet character={CAST.<id>} ... />`! NEVER hand-draw custom human bodies, faces, or arms!\n' +
        '   - Check every `CAST.<id>` you reference exists in the `CAST` list above. Animate expressions/arms/walk/talking smoothly over `progress` or `t`!',
      '7. SAFE ZONES (CRITICAL!):\n' +
        '   - Lower-area impact captions render at `y = 1470..1760` over the floor foreground. Keep character FACES in `y = 650..1120` (standing on `y = 1320..1385`) so captions NEVER touch any character\'s face!\n' +
        '   - Scene 0 has a top hook banner at `y = 158..270`, and all scenes have a small top-left badge at `y = 56..115`; keep upper wall/sky/ceiling clean there so nothing important is covered.',
      '8. CONTINUOUS 30FPS ANIMATION: Animate smoothly with `t`, `progress`, and `spring({ frame: Math.max(0, Number(localFrame) || 0), fps, config: { damping: 14 } })` (gently swaying pendant lamp & light beam, drifting clouds/cars/city lights outside window, floating dust motes, pulsing neon/screen glow, expressive character gestures & mid-scene reactions).',
      '9. Keep code clean, rich, and syntactically valid React JSX (~110-200 lines). Never put unescaped `<` or `>` inside JSX text.',
      '',
      `Return ONLY the clean JSX code defining \`const ${fnName} = ...\` (no prose).`
    ].filter(Boolean).join('\n');
  }
  return [
    `You are a master 2D Flat-Vector Cartoon Animator crafting ONE complete SVG scene (\`${fnName}\`) for a vertical 1080x1920 30fps storybook short film (exact warm pastel aesthetic of clean hand-drawn 2D parable animations).`,
    '',
    `VIDEO TOPIC: ${topic}`,
    fact ? `FACT: ${fact}` : '',
    `STORY ARC CONTEXT:\n${allScenesSummary}`,
    '',
    `YOUR ASSIGNED SCENE: Scene ${sceneIndex + 1} of ${totalScenes}`,
    `SPOKEN NARRATION FOR THIS SCENE: "${sceneText}"`,
    '',
    'EXACT VISUAL & TECHNICAL SPECIFICATION (STRICT):',
    `1. Write ONLY \`const ${fnName} = ({ localFrame, fps, durationFrames, progress, t }) => { ... return (<g>...</g>); };\` (plus any small local helper constants if needed, prefixed with \`S${sceneIndex}_\` so zero name collisions occur across scenes).`,
    '2. Do NOT write `import` or `export` statements — `React`, `interpolate`, `spring`, `PuppetCharacter`, `ClashSparks`, `STORY_GROUND_Y` (1520), and `INK` ("#4A3B32") are ALREADY in scope!',
    '3. Do NOT render captions, channel badge, or an outer `<svg>`! Return a `<g>` group directly inside the host\'s `1080x1920` SVG.',
    '4. FULL-BLEED PASTEL FLAT-VECTOR WORLD: Start with a full overscan background rect `x="-180" y="-180" width="1440" height="2280"` in a warm harmonious pastel (or cozy deep twilight indigo `#2B2E4A` for space/night scenes). Use consistent warm dark-brown outlines `stroke={INK}` (`strokeWidth="4"` to `4.5`, `strokeLinecap="round"`, `strokeLinejoin="round"`).',
    '5. CLEAR HEADROOM FOR TOP CAPTIONS: Keep `y = 0..410` clean sky/space/wall background! Place ALL main characters, planets, windows, desks, mountains, and focal artwork in `y = 440..1760` so top captions NEVER overlap artwork!',
    '6. RICH, UNMISTAKABLE STORY VISUALS: Draw the EXACT concrete world & subjects of this sentence with charming layered 2D cartoon craft! You may use `<PuppetCharacter x={...} y={STORY_GROUND_Y} scale={1.22} facing={1|-1} frame={localFrame} fps={fps} role="modern_viewer|archaeologist|designer_1876|viking" expression="neutral|happy|proud|angry|shocked|worried|eureka" action="idle|walk|proud_pose|present_ta_da|cover_mouth_shock|read_book|sketch_easel" prop="none|open_book|magnifying_glass|drafting_pencil|lantern" emote="none|myth_x|eureka_bulb|shock_lines|anger" />` for human characters AND/OR draw bespoke 2D pastel cartoon characters/objects.',
    '7. CONTINUOUS 30FPS ANIMATION: Animate smoothly using `t` (seconds), `progress` (0..1), and safe `spring({ frame: Math.max(0, Number(localFrame) || 0), fps, config: { damping: 14 } })`.',
    '8. Keep code concise, crisp, and syntactically valid React JSX (~70-140 lines). Never put unescaped `<` or `>` in text nodes.',
    '',
    `Return ONLY the clean JSX code defining \`const ${fnName} = ...\` (no prose).`
  ].filter(Boolean).join('\n');
}

function buildSingleSceneRepairPrompt({ sceneIndex, sceneText, currentSnippet, defects, codeFix, compileError, visualStyle = 'storybook_pastel', castMap = null, sceneBlueprint = null }) {
  const fnName = `Scene${sceneIndex}`;
  const isWhatIf = visualStyle === 'whatif_front_cartoon';
  const castKeys = castMap && typeof castMap === 'object' ? Object.keys(castMap) : [];
  const bp = sceneBlueprint || {};
  const groundY = Math.max(1310, Math.min(1400, Number(bp.groundY) || 1355));
  return [
    `Fix ${fnName} (a Remotion 2D Flat-Vector SVG <g> scene component) cleanly.`,
    `SPOKEN LINE: "${sceneText}"`,
    compileError ? `COMPILE/RUNTIME ERROR:\n${compileError}\n` : '',
    defects && defects.length ? `VISION QA DEFECTS TO FIX:\n- ${defects.join('\n- ')}\n` : '',
    codeFix ? `SUGGESTED VISUAL FIX:\n${codeFix}\n` : '',
    'RULES:',
    `- Return ONLY \`const ${fnName} = ({ localFrame, fps, durationFrames, progress, t }) => { ... return (<g>...</g>); };\` (no imports, no exports, no outer <svg>).`,
    isWhatIf
      ? `- MANDATORY: Use \`<FrontCartoonPuppet character={CAST.<id>} ... />\` (available CAST keys: ${castKeys.join(', ') || 'hero'}) for EVERY human character! NEVER draw custom human bodies, faces, or floating arms manually! Draw a CLEAR textured floor/ground plane starting at y=${groundY} with baseboard/curb and ground shadows, PLUS rich architectural background details (windows/curtains, doors, furniture, wall clock/art, hanging lamp light cone, props). Keep character FACES in y=650..1120 so lower captions at y=1470..1760 NEVER touch any face!`
      : '- Keep `y = 0..410` clean sky/space/wall headroom for captions; keep focal art in `y = 440..1760`.',
    '- Full overscan background rect `x="-180" y="-180" width="1440" height="2280"`, clean `stroke={INK}` outlines, rich 30fps animation.',
    '- Prefix any helper constants/gradient IDs with `S' + sceneIndex + '_` / `s' + sceneIndex + '_`.',
    '',
    'CURRENT CODE:',
    '```jsx',
    currentSnippet,
    '```',
    '',
    `Return ONLY the complete fixed \`${fnName}\` JSX.`
  ].filter(Boolean).join('\n');
}

async function runVertexVisionQa(keyframes, opts = {}) {
  const pixelResults = keyframes.map((kf) => ({
    sceneIndex: kf.sceneIndex,
    frame: kf.frame,
    path: kf.path,
    pixelHealth: qa.inspectStillPngHealth(kf.path)
  }));
  const pixelBad = pixelResults.filter((r) => !r.pixelHealth.ok);
  const isWhatIf = opts.visualStyle === 'whatif_front_cartoon';

  const parts = [
    {
      text: [
        'You are a strict 2D Cartoon Animation Art Director auditing rendered 1080x1920 keyframes.',
        'Inspect EACH attached frame carefully for:',
        '1. Clear, unmistakable, charming 2D cartoon flat-vector illustration matching that scene\'s spoken line (clean dark outlines, rich full-bleed environment and atmospheric lighting).',
        isWhatIf
          ? '2. MANDATORY GROUNDED FLOOR & DETAILED ENVIRONMENT: Every scene MUST show a clearly defined textured floor/ground plane (wood planks, tiles, sidewalk, turf, carpet, rug) where characters stand with ground shadows, AND a rich detailed background (doors, windows, curtains, furniture, buildings, props, lamps — NEVER a plain empty wall or flat gradient!). Score <= 6 (FAIL) if a scene looks flat/empty or characters float without a floor!'
          : '2. ZERO broken/detached limbs, floating disconnected shapes, ugly scribbles, or blank/black frames.',
        '3. ZERO broken/detached limbs, floating disconnected shapes, overlapping faces, or blank/black frames.',
        '4. Captions readable, properly spaced, and NOT overlapping any character\'s face or eyes.',
        '5. Balanced mobile 9:16 framing.',
        '',
        'Frames in order:',
        ...keyframes.map((kf, idx) => `Frame ${idx + 1} (Scene ${kf.sceneIndex}): "${kf.text}"`),
        '',
        'Score 8-10 ONLY if genuinely clean, detailed, grounded, and publishable; score <=7 with concrete defects + code_fix if anything needs visual repair.',
        'Return STRICT JSON ONLY:',
        '{"overall_pass": true|false, "frames": [{"scene_index": 0, "score": 1-10, "pass": true|false, "defects": ["..."], "code_fix": "..."}]}'
      ].join('\n')
    }
  ];

  for (const kf of keyframes) {
    parts.push({
      inlineData: {
        mimeType: 'image/png',
        data: fs.readFileSync(kf.path).toString('base64')
      }
    });
  }

  const { text, model } = await callGeminiModel({
    parts,
    jsonMode: true,
    maxOutputTokens: 4096,
    temperature: 0.2,
    apiKey: opts.apiKey || '',
    models: ['gemini-3.1-pro-preview', 'gemini-3-flash-preview']
  });

  const parsed = JSON.parse(stripCodeFences(text));
  const frames = Array.isArray(parsed.frames) ? parsed.frames : [];
  const avg = frames.length
    ? Number((frames.reduce((a, f) => a + (Number(f.score) || 0), 0) / frames.length).toFixed(2))
    : 0;
  const allPass = pixelBad.length === 0 && Boolean(parsed.overall_pass) && frames.length > 0 && frames.every((f) => f.pass !== false && (Number(f.score) || 0) >= 8);

  return { model, passed: allPass, averageScore: avg, frames, pixelResults };
}

async function generateAndRenderAutonomous2DStory({
  topic,
  fact = '',
  scenes = [],
  channelLabel = 'EPOCH LAB',
  visualStyle = 'storybook_pastel',
  lang = 'tr',
  fps = 30,
  jobDir,
  outputVideoPath,
  narrationPath = '',
  maxQaRounds = 2,
  apiKey = ''
}) {
  fs.mkdirSync(jobDir, { recursive: true });
  const bundler = require('@remotion/bundler');
  const renderer = require('@remotion/renderer');
  const avail = remotionRenderer.checkRemotionAvailability();
  const browserExecutable = avail.browserExecutable || undefined;

  let cursor = 0;
  const timedScenes = scenes.map((sc, idx) => {
    const cleanText = String(sc.text || '').trim();
    const durSec = Number(sc.durationSec) || Math.max(3.6, Math.min(7.0, cleanText.split(/\s+/).length * 0.40 + 1.0));
    const durationFrames = Math.round(durSec * fps);
    const startFrame = cursor;
    cursor += durationFrames;
    let words = Array.isArray(sc.words) && sc.words.length ? sc.words : null;
    if (!words) {
      const toks = cleanText.split(/\s+/).filter(Boolean);
      const step = toks.length ? (durSec * 0.90) / toks.length : durSec;
      words = toks.map((w, wi) => ({
        word: w,
        start: Number((0.08 + wi * step).toFixed(3)),
        end: Number((0.08 + (wi + 0.92) * step).toFixed(3))
      }));
    }
    return { index: idx, text: cleanText, words, startFrame, durationFrames };
  });
  const totalFrames = cursor;
  const allScenesSummary = timedScenes.map((s) => `  - Scene ${s.index + 1}: "${s.text}"`).join('\n');

  // STEP 0 (What-If Multi-Character Blueprint Director): Design locked cast + per-scene world/floor/props
  let castMap = null;
  let sceneBlueprints = [];
  if (visualStyle === 'whatif_front_cartoon') {
    console.log(`\n[autonomous-2d] STEP 0: Planning multi-character cast & detailed set blueprints for ${timedScenes.length} scenes...`);
    try {
      const bpResult = await planStoryCastAndSets({ topic, fact, timedScenes, apiKey });
      castMap = bpResult.cast;
      sceneBlueprints = bpResult.sceneBlueprints;
      const castNames = Object.keys(castMap || {});
      console.log(`[autonomous-2d]   Cast locked (${castNames.length} characters: ${castNames.join(', ')}) via ${bpResult.model}${bpResult.hookBanner ? ` | Banner: "${bpResult.hookBanner}"` : ''}`);
      if (bpResult.hookBanner && timedScenes[0]) {
        timedScenes[0].hookBanner = bpResult.hookBanner;
      }
      for (const sc of timedScenes) {
        const bp = sceneBlueprints.find((b) => Number(b.sceneIndex) === sc.index) || sceneBlueprints[sc.index] || null;
        if (bp) {
          if (bp.speakerLabel) sc.speakerLabel = String(bp.speakerLabel).trim().slice(0, 22);
          if (bp.speakerColor) sc.speakerColor = String(bp.speakerColor).trim();
        }
      }
      fs.writeFileSync(path.join(jobDir, 'story_blueprint.json'), JSON.stringify(bpResult, null, 2), 'utf8');
    } catch (bpErr) {
      console.warn(`[autonomous-2d]   Blueprint director warning (falling back to default cast): ${String(bpErr && bpErr.message || bpErr).slice(0, 180)}`);
      castMap = {
        hero: {
          label: 'YOU',
          skinColor: '#F3CFB6',
          age: 'adult',
          build: 'normal',
          hairStyle: 'short',
          hairColor: '#3B2720',
          headwear: 'none',
          glasses: 'none',
          facialHair: 'none',
          outfit: 'hoodie',
          topColor: '#EA580C',
          innerColor: '#F8FAFC',
          bottomColor: '#1E293B',
          shoeColor: '#261D1A',
          accentColor: '#FACC15'
        }
      };
    }
  }

  const inputProps = { fps, totalFrames, channelLabel, visualStyle, topic, scenes: timedScenes };
  const getSceneBp = (idx) => sceneBlueprints.find((b) => Number(b.sceneIndex) === idx) || sceneBlueprints[idx] || null;

  // STEP 1: Generate all scenes in safe batches of 4 via Gemini 3.1 Pro
  console.log(`\n[autonomous-2d] STEP 1: Generating ${timedScenes.length} bespoke 2D scenes (${visualStyle}) in batches via Gemini 3.1 Pro for "${topic}"...`);
  const sceneSnippets = new Array(timedScenes.length).fill('');
  const BATCH_SIZE = 4;
  for (let start = 0; start < timedScenes.length; start += BATCH_SIZE) {
    const batch = timedScenes.slice(start, start + BATCH_SIZE);
    await Promise.all(
      batch.map(async (sc) => {
        const prompt = buildSingleScenePrompt({
          topic,
          fact,
          sceneIndex: sc.index,
          totalScenes: timedScenes.length,
          sceneText: sc.text,
          allScenesSummary,
          visualStyle,
          castMap,
          sceneBlueprint: getSceneBp(sc.index)
        });
        const res = await callGeminiModel({
          parts: [{ text: prompt }],
          maxOutputTokens: 16384,
          temperature: 0.45,
          apiKey
        });
        const snippet = stripCodeFences(res.text);
        sceneSnippets[sc.index] = snippet;
        console.log(`[autonomous-2d]   Scene ${sc.index} generated (${snippet.length} chars via ${res.model})`);
      })
    );
  }

  let bestBundle = null;
  let bestComposition = null;
  let bestScore = -1;
  let bestAssembled = '';
  let lastVisionQa = null;
  const qaHistory = [];

  const totalRounds = Math.max(1, maxQaRounds + 1);
  for (let round = 1; round <= totalRounds; round++) {
    let compiledServeUrl = null;
    let compiledComp = null;
    let keyframes = [];
    const roundDir = path.join(jobDir, `qa_round_${round}`);
    fs.mkdirSync(roundDir, { recursive: true });

    for (let cTry = 1; cTry <= 3; cTry++) {
      // Check each snippet safety independently
      for (let i = 0; i < sceneSnippets.length; i++) {
        const sCheck = validateSceneSnippetSafety(sceneSnippets[i], i, visualStyle);
        if (!sCheck.ok) {
          console.warn(`[autonomous-2d] Round ${round} Scene ${i} safety fix: ${sCheck.errors.join('; ')}`);
          const rep = await callGeminiModel({
            parts: [{
              text: buildSingleSceneRepairPrompt({
                sceneIndex: i,
                sceneText: timedScenes[i].text,
                currentSnippet: sceneSnippets[i],
                compileError: sCheck.errors.join('; '),
                visualStyle,
                castMap,
                sceneBlueprint: getSceneBp(i)
              })
            }],
            maxOutputTokens: 16384,
            temperature: 0.25,
            apiKey
          });
          sceneSnippets[i] = stripCodeFences(rep.text);
        }
      }

      const assembled = assembleGeneratedSceneSlot(sceneSnippets, castMap);
      fs.writeFileSync(GENERATED_SLOT_PATH, assembled, 'utf8');
      fs.writeFileSync(path.join(jobDir, `GeneratedSceneSlot_r${round}_t${cTry}.jsx`), assembled, 'utf8');

      try {
        console.log(`[autonomous-2d] Round ${round} (try ${cTry}): Bundling DynamicStoryVideo...`);
        compiledServeUrl = await bundler.bundle({
          entryPoint: remotionRenderer.ENTRY_POINT,
          webpackOverride: (cfg) => cfg
        });
        compiledComp = await renderer.selectComposition({
          serveUrl: compiledServeUrl,
          id: 'DynamicStoryVideo',
          inputProps,
          browserExecutable,
          timeoutInMilliseconds: 120000
        });

        console.log(`[autonomous-2d] Round ${round}: Extracting ${timedScenes.length} pre-render QA stills...`);
        keyframes = [];
        for (const sc of timedScenes) {
          const sampleFrame = Math.min(totalFrames - 1, sc.startFrame + Math.round(sc.durationFrames * 0.62));
          const outPng = path.join(roundDir, `scene_${sc.index}_f${sampleFrame}.png`);
          await renderer.renderStill({
            composition: compiledComp,
            serveUrl: compiledServeUrl,
            output: outPng,
            frame: sampleFrame,
            imageFormat: 'png',
            inputProps,
            browserExecutable,
            timeoutInMilliseconds: 120000
          });
          keyframes.push({ sceneIndex: sc.index, frame: sampleFrame, path: outPng, text: sc.text });
        }
        break;
      } catch (err) {
        const errText = String(err && err.message || err).slice(0, 1200);
        console.warn(`[autonomous-2d] Round ${round} compile/render error (try ${cTry}/3): ${errText.slice(0, 240)}`);
        if (cTry === 3) throw err;
        const m = errText.match(/Scene(\d+)/);
        const badIdxList = m && Number(m[1]) < sceneSnippets.length
          ? [Number(m[1])]
          : sceneSnippets.map((_, idx) => idx);
        await Promise.all(badIdxList.map(async (bi) => {
          const rep = await callGeminiModel({
            parts: [{
              text: buildSingleSceneRepairPrompt({
                sceneIndex: bi,
                sceneText: timedScenes[bi].text,
                currentSnippet: sceneSnippets[bi],
                compileError: errText,
                visualStyle,
                castMap,
                sceneBlueprint: getSceneBp(bi)
              })
            }],
            maxOutputTokens: 16384,
            temperature: 0.25,
            apiKey
          });
          sceneSnippets[bi] = stripCodeFences(rep.text);
        }));
      }
    }

    // STEP 2: Live Gemini 3.1 Pro Vision QA Audit!
    console.log(`[autonomous-2d] Round ${round}: Running Gemini 3.1 Pro Multimodal Vision QA on ${keyframes.length} stills...`);
    const vQa = await runVertexVisionQa(keyframes, { apiKey, visualStyle });
    lastVisionQa = vQa;
    qaHistory.push({ round, passed: vQa.passed, averageScore: vQa.averageScore, frames: vQa.frames, roundDir });
    console.log(`[autonomous-2d] Round ${round} VISION QA (${vQa.model}): passed=${vQa.passed}, avg=${vQa.averageScore}/10`);
    for (const f of vQa.frames) {
      const def = Array.isArray(f.defects) && f.defects.length ? f.defects.join(' | ') : 'none';
      console.log(`   - Scene ${f.scene_index}: ${f.score}/10 (${f.pass ? 'PASS' : 'FIX'}) -> ${def}`);
    }

    if (vQa.averageScore >= bestScore) {
      bestScore = vQa.averageScore;
      bestAssembled = assembleGeneratedSceneSlot(sceneSnippets, castMap);
      bestBundle = compiledServeUrl;
      bestComposition = compiledComp;
    }

    if (vQa.passed) {
      console.log(`[autonomous-2d] ALL SCENES PASSED VISION QA on Round ${round} (${vQa.averageScore}/10)!`);
      break;
    }

    if (round < totalRounds) {
      const failingFrames = vQa.frames.filter((f) => f.pass === false || (Number(f.score) || 0) < 8);
      if (!failingFrames.length) break;
      console.log(`[autonomous-2d] Round ${round}: Targeted self-repair on ${failingFrames.length} scene(s): [${failingFrames.map((f) => f.scene_index).join(', ')}]...`);
      for (let fsIdx = 0; fsIdx < failingFrames.length; fsIdx += BATCH_SIZE) {
        const repBatch = failingFrames.slice(fsIdx, fsIdx + BATCH_SIZE);
        await Promise.all(repBatch.map(async (f) => {
          const si = Number(f.scene_index);
          if (!Number.isInteger(si) || si < 0 || si >= sceneSnippets.length) return;
          const rep = await callGeminiModel({
            parts: [{
              text: buildSingleSceneRepairPrompt({
                sceneIndex: si,
                sceneText: timedScenes[si].text,
                currentSnippet: sceneSnippets[si],
                defects: Array.isArray(f.defects) ? f.defects : [],
                codeFix: String(f.code_fix || ''),
                visualStyle,
                castMap,
                sceneBlueprint: getSceneBp(si)
              })
            }],
            maxOutputTokens: 16384,
            temperature: 0.3,
            apiKey
          });
          sceneSnippets[si] = stripCodeFences(rep.text);
          console.log(`[autonomous-2d]   Scene ${si} repaired (${sceneSnippets[si].length} chars)`);
        }));
      }
    }
  }

  fs.writeFileSync(GENERATED_SLOT_PATH, bestAssembled, 'utf8');
  fs.writeFileSync(path.join(jobDir, 'GeneratedSceneSlot_final.jsx'), bestAssembled, 'utf8');
  fs.writeFileSync(path.join(jobDir, 'vision_qa_report.json'), JSON.stringify({ topic, bestScore, qaHistory }, null, 2), 'utf8');

  const silentPath = narrationPath ? path.join(jobDir, 'silent_dynamic_2d.mp4') : outputVideoPath;
  console.log(`\n[autonomous-2d] Rendering final 1080x1920 30fps MP4 (${totalFrames} frames, best Vision QA=${bestScore}/10)...`);
  await renderer.renderMedia({
    composition: bestComposition,
    serveUrl: bestBundle,
    codec: 'h264',
    outputLocation: silentPath,
    inputProps,
    browserExecutable,
    concurrency: 2,
    timeoutInMilliseconds: 300000
  });

  if (narrationPath && fs.existsSync(narrationPath)) {
    const mux = spawnSync('ffmpeg', [
      '-y', '-i', silentPath, '-i', narrationPath,
      '-map', '0:v:0', '-map', '1:a:0',
      '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k',
      '-shortest', '-movflags', '+faststart',
      outputVideoPath
    ], { encoding: 'utf8', windowsHide: true });
    if (mux.status !== 0) throw new Error(`FFmpeg mux failed: ${mux.stderr || mux.stdout}`);
    try { fs.unlinkSync(silentPath); } catch (_) {}
  }

  return {
    outputVideoPath,
    totalFrames,
    durationSec: Number((totalFrames / fps).toFixed(2)),
    bestScore,
    qaRoundsRun: qaHistory.length,
    qaPassed: Boolean(lastVisionQa && lastVisionQa.passed),
    qaHistory
  };
}

module.exports = {
  GENERATED_SLOT_PATH,
  findVertexServiceAccountPath,
  callGeminiModel,
  validateSceneSnippetSafety,
  assembleGeneratedSceneSlot,
  planStoryCastAndSets,
  runVertexVisionQa,
  generateAndRenderAutonomous2DStory
};
