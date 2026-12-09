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

function assembleGeneratedSceneSlot(sceneSnippets) {
  const names = sceneSnippets.map((_, idx) => `Scene${idx}`);
  return [
    "import React from 'react';",
    "import { interpolate, spring } from 'remotion';",
    "import { PuppetCharacter } from './PuppetCharacter.jsx';",
    "import { FrontCartoonPuppet } from './FrontCartoonPuppet.jsx';",
    "import { ClashSparks, STORY_GROUND_Y } from './ParametricSets.jsx';",
    '',
    'const INK = "#261D1A";',
    '',
    ...sceneSnippets.map((snippet, idx) => `// ================= SCENE ${idx} =================\n${snippet.trim()}\n`),
    `export const SCENE_RENDERERS = [${names.join(', ')}];`,
    ''
  ].join('\n');
}

function buildSingleScenePrompt({ topic, fact, sceneIndex, totalScenes, sceneText, allScenesSummary, visualStyle = 'storybook_pastel' }) {
  const fnName = `Scene${sceneIndex}`;
  if (visualStyle === 'whatif_front_cartoon') {
    return [
      `You are a viral 2D Cartoon Short-Film Director crafting ONE cinematic SVG scene (\`${fnName}\`) for a vertical 1080x1920 30fps "What If?" story video (exact visual charm of warm cinematic front-facing 2D cartoons with expressive big-eyed characters, moody lamp cones, fairy lights, glowing phone screens, and rich atmospheric rooms).`,
      '',
      `WHAT-IF TOPIC: ${topic}`,
      fact ? `STORY PREMISE: ${fact}` : '',
      `FULL 5-SCENE STORY ARC:\n${allScenesSummary}`,
      '',
      `YOUR ASSIGNED SCENE: Scene ${sceneIndex + 1} of ${totalScenes}`,
      `SPOKEN NARRATION FOR THIS SCENE: "${sceneText}"`,
      '',
      'EXACT VISUAL & TECHNICAL SPECIFICATION (FOLLOW STRICTLY):',
      `1. Write ONLY \`const ${fnName} = ({ localFrame, fps, durationFrames, progress, t }) => { ... return (<g>...</g>); };\` (prefix any helper constants with \`S${sceneIndex}_\`).`,
      '2. Do NOT write `import` or `export` statements — `React`, `interpolate`, `spring`, `FrontCartoonPuppet`, `PuppetCharacter`, `ClashSparks`, `STORY_GROUND_Y` (1520), and `INK` ("#261D1A") are ALREADY in scope!',
      '3. Do NOT render captions, channel badge, or an outer `<svg>`! Return a `<g>` group directly inside the host\'s `1080x1920` SVG.',
      '4. SIGNATURE CINEMATIC 2D CARTOON STYLE:',
      '   - Start with a full overscan background rect `x="-180" y="-180" width="1440" height="2280"`.',
      '   - Use crisp bold dark cartoon outlines `stroke={INK}` (`#261D1A`, `strokeWidth="4.5"` to `5`, `strokeLinecap="round"`, `strokeLinejoin="round"`).',
      '   - ADD REAL CINEMATIC LIGHTING IN EVERY SCENE! Use SVG `<defs>` with `<linearGradient>` / `<radialGradient>` (prefix every gradient ID with `s' + sceneIndex + '_` so IDs never clash!) for warm conical overhead lamp beams, glowing floating dust motes, night city window glows, soft bokeh fairy string lights, warm golden sunset windows, glowing phone/bank-app screens, or stadium floodlights!',
      '5. STAR OUR CONSISTENT FRONT-FACING HERO CHARACTER (`<FrontCartoonPuppet />`) — MANDATORY IN EVERY SCENE:',
      '   - EVERY scene MUST render `<FrontCartoonPuppet x={540} y={1240} scale={1.20} frame={localFrame} fps={fps} outfit="green_jacket" hairStyle="short_brown" ... />` (use `outfit="green_jacket"` consistently across ALL scenes — or a single topic costume like `spider_hero` / `alien_green` / `football_jersey` / `tuxedo_billionaire` across all scenes!). NEVER hand-draw custom human torsos, arms, or legs!',
      '   - Supported props on `<FrontCartoonPuppet>`: `outfit`, `hairStyle`, `expression` (`neutral|happy|shocked|worried|angry|smirk|closed_happy|crying`), `lookX` (`-1..1`), `lookY` (`-1..1`), `leftArm` & `rightArm` (`down|wave|hold_phone|raise|chest|point_out|cover_mouth`), `phoneText` (max 7 chars like `"+$5M"` or `"BANK"`), `posture` (`standing|seated`), `emote` (`none|sweat|shock_lines|dollar_spark|question`).',
      '   - ZERO OVERLAP WITH FACE: Keep any floating UI card, incoming call banner, bank balance box, or thought bubble strictly in the UPPER zone `y = 180..540` (well ABOVE the character head, which sits around `y = 740..940` when `y = 1240, scale = 1.2`!). NEVER draw a popup over `y = 650..1150`!',
      '   - Keep any text inside cards/badges comfortably inside the card width (`fontSize` <= 38 inside 420px card) so numbers NEVER overflow box edges!',
      '6. CAPTION SAFE ZONE (CRITICAL!):',
      '   - Captions render at `y = 1315..1520` (lower-middle)! Place character FACES in `y = 420..1120` (upper-middle / center) and keep `y = 1290..1540` as clean floor/table/rug/foreground so the bold white-and-yellow captions NEVER cover any character\'s face!',
      '7. CONTINUOUS 30FPS MOTION: Animate gently using `t`, `progress`, and safe `spring({ frame: Math.max(0, Number(localFrame) || 0), fps, config: { damping: 14 } })` (drifting dust motes, glowing bokeh pulse, swinging lamp beam, blinking phone notification, animated thought clouds, floating dollar bills or city headlights!).',
      '8. Keep code concise, super rich, and syntactically valid React JSX (~85-150 lines). Never put unescaped `<` or `>` in JSX text.',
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
    '6. RICH, UNMISTAKABLE STORY VISUALS: Draw the EXACT concrete world & subjects of this sentence with charming layered 2D cartoon craft! You may use `<PuppetCharacter x={...} y={STORY_GROUND_Y} scale={1.22} facing={1|-1} frame={localFrame} fps={fps} role="modern_viewer|archaeologist|designer_1876|viking" expression="neutral|happy|proud|angry|shocked|worried|eureka" action="idle|walk|proud_pose|present_ta_da|cover_mouth_shock|read_book|sketch_easel" prop="none|open_book|magnifying_glass|drafting_pencil|lantern" emote="none|myth_x|eureka_bulb|shock_lines|anger" />` for human characters AND/OR draw bespoke 2D pastel cartoon characters/objects (e.g. floating Astronaut in white spacesuit & blue reflective visor looking out an ISS cupola window at curved Earth, winding stone Great Wall across layered mountain ridges, 18th-century wooden desk with glowing candle + quill pen writing a parchment letter, night Earth glowing with golden city light clusters!).',
    '7. CONTINUOUS 30FPS ANIMATION: Animate smoothly using `t` (seconds), `progress` (0..1), and safe `spring({ frame: Math.max(0, Number(localFrame) || 0), fps, config: { damping: 14 } })` — e.g. floating astronaut bob, rotating Earth horizon, twinkling stars, magnifying glass/zoom sweep, red myth `X` pop, flickering candle flame, drifting clouds, glowing golden city lights, mid-scene expression shift!',
    '8. Keep code concise, crisp, and syntactically valid React JSX (~70-140 lines). Never put unescaped `<` or `>` in text nodes.',
    '',
    `Return ONLY the clean JSX code defining \`const ${fnName} = ...\` (no prose).`
  ].filter(Boolean).join('\n');
}

function buildSingleSceneRepairPrompt({ sceneIndex, sceneText, currentSnippet, defects, codeFix, compileError, visualStyle = 'storybook_pastel' }) {
  const fnName = `Scene${sceneIndex}`;
  const isWhatIf = visualStyle === 'whatif_front_cartoon';
  return [
    `Fix ${fnName} (a Remotion 2D Flat-Vector SVG <g> scene component) cleanly.`,
    `SPOKEN LINE: "${sceneText}"`,
    compileError ? `COMPILE/RUNTIME ERROR:\n${compileError}\n` : '',
    defects && defects.length ? `VISION QA DEFECTS TO FIX:\n- ${defects.join('\n- ')}\n` : '',
    codeFix ? `SUGGESTED VISUAL FIX:\n${codeFix}\n` : '',
    'RULES:',
    `- Return ONLY \`const ${fnName} = ({ localFrame, fps, durationFrames, progress, t }) => { ... return (<g>...</g>); };\` (no imports, no exports, no outer <svg>).`,
    isWhatIf
      ? '- MANDATORY: Use `<FrontCartoonPuppet x={540} y={1240} scale={1.2} outfit="green_jacket" hairStyle="short_brown" frame={localFrame} fps={fps} ... />` for the hero character! NEVER draw custom human bodies, legs, or floating arms manually! Place any popups/cards/thought bubbles strictly ABOVE the head in `y = 180..540`, and keep `y = 1290..1540` clean floor/table for lower-middle captions!'
      : '- Keep `y = 0..410` clean sky/space/wall headroom for captions; keep focal art in `y = 440..1760`.',
    '- Full overscan background rect `x="-180" y="-180" width="1440" height="2280"`, clean `stroke={INK}` outlines, rich 30fps animation.',
    '- Prefix any helper constants with `S' + sceneIndex + '_`.',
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

  const parts = [
    {
      text: [
        'You are a strict 2D Cartoon Animation Art Director auditing rendered 1080x1920 keyframes.',
        'Inspect EACH attached frame carefully for:',
        '1. Clear, unmistakable, charming 2D cartoon flat-vector illustration matching that scene\'s spoken line (clean dark outlines, rich full-bleed background and atmospheric lighting).',
        '2. ZERO broken/detached limbs, floating disconnected shapes, ugly scribbles, or blank/black frames.',
        '3. Captions (top or lower-middle) readable, properly spaced, and NOT overlapping any character\'s face or eyes.',
        '4. Balanced mobile 9:16 framing.',
        '',
        'Frames in order:',
        ...keyframes.map((kf, idx) => `Frame ${idx + 1} (Scene ${kf.sceneIndex}): "${kf.text}"`),
        '',
        'Score 8-10 ONLY if genuinely clean and publishable; score <=7 with concrete defects + code_fix if anything needs visual repair.',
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

  const inputProps = { fps, totalFrames, channelLabel, visualStyle, topic, scenes: timedScenes };

  // STEP 1: Generate all scenes in parallel via Gemini 3.1 Pro (~25-35s total!)
  console.log(`\n[autonomous-2d] STEP 1: Generating ${timedScenes.length} bespoke 2D scenes (${visualStyle}) in parallel via Gemini 3.1 Pro for "${topic}"...`);
  const sceneSnippets = await Promise.all(
    timedScenes.map(async (sc) => {
      const prompt = buildSingleScenePrompt({
        topic,
        fact,
        sceneIndex: sc.index,
        totalScenes: timedScenes.length,
        sceneText: sc.text,
        allScenesSummary,
        visualStyle
      });
      const res = await callGeminiModel({
        parts: [{ text: prompt }],
        maxOutputTokens: 8192,
        temperature: 0.45,
        apiKey
      });
      const snippet = stripCodeFences(res.text);
      console.log(`[autonomous-2d]   Scene ${sc.index} generated (${snippet.length} chars via ${res.model})`);
      return snippet;
    })
  );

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
                visualStyle
              })
            }],
            maxOutputTokens: 8192,
            temperature: 0.25,
            apiKey
          });
          sceneSnippets[i] = stripCodeFences(rep.text);
        }
      }

      const assembled = assembleGeneratedSceneSlot(sceneSnippets);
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
        // Identify culprit scene from error message (e.g. Scene2) or repair all offending scenes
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
                compileError: errText
              })
            }],
            maxOutputTokens: 8192,
            temperature: 0.25,
            apiKey
          });
          sceneSnippets[bi] = stripCodeFences(rep.text);
        }));
      }
    }

    // STEP 2: Live Gemini 3.1 Pro Vision QA Audit!
    console.log(`[autonomous-2d] Round ${round}: Running Gemini 3.1 Pro Multimodal Vision QA on ${keyframes.length} stills...`);
    const vQa = await runVertexVisionQa(keyframes, { apiKey });
    lastVisionQa = vQa;
    qaHistory.push({ round, passed: vQa.passed, averageScore: vQa.averageScore, frames: vQa.frames, roundDir });
    console.log(`[autonomous-2d] Round ${round} VISION QA (${vQa.model}): passed=${vQa.passed}, avg=${vQa.averageScore}/10`);
    for (const f of vQa.frames) {
      const def = Array.isArray(f.defects) && f.defects.length ? f.defects.join(' | ') : 'none';
      console.log(`   - Scene ${f.scene_index}: ${f.score}/10 (${f.pass ? 'PASS' : 'FIX'}) -> ${def}`);
    }

    if (vQa.averageScore >= bestScore) {
      bestScore = vQa.averageScore;
      bestAssembled = assembleGeneratedSceneSlot(sceneSnippets);
      bestBundle = compiledServeUrl;
      bestComposition = compiledComp;
    }

    if (vQa.passed) {
      console.log(`[autonomous-2d] ALL SCENES PASSED VISION QA on Round ${round} (${vQa.averageScore}/10)!`);
      break;
    }

    if (round < totalRounds) {
      // Targeted per-scene self-repair ONLY for scenes that scored < 8 or failed!
      const failingFrames = vQa.frames.filter((f) => f.pass === false || (Number(f.score) || 0) < 8);
      if (!failingFrames.length) break;
      console.log(`[autonomous-2d] Round ${round}: Targeted self-repair on ${failingFrames.length} scene(s): [${failingFrames.map((f) => f.scene_index).join(', ')}]...`);
      await Promise.all(failingFrames.map(async (f) => {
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
              visualStyle
            })
          }],
          maxOutputTokens: 8192,
          temperature: 0.3,
          apiKey
        });
        sceneSnippets[si] = stripCodeFences(rep.text);
        console.log(`[autonomous-2d]   Scene ${si} repaired (${sceneSnippets[si].length} chars)`);
      }));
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
  runVertexVisionQa,
  generateAndRenderAutonomous2DStory
};
