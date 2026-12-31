'use strict';

/**
 * Option 1 — $0 2.5D Transparent Illustrated Sprite Prop Forge.
 *
 * Replaces fragile LLM cube/sphere-salad 3D props (e.g. brown "mushroom" cauldrons) with
 * crisp 2.5D transparent illustrated sprites attached cleanly in screen-projected 3D space.
 * Verified .glb assets, measured parametricKit CAD archetypes, and sculpted built-in
 * HeldItem3D props remain true 3D objects.
 */

const fs = require('node:fs');
const path = require('node:path');
const cp = require('node:child_process');
const parametricKit = require('./world3d-parametric-kit');
const theaterPresets = require('./world3d-theater-presets');
const aiStickerGen = require('./ai-sticker-generator');

const MEMORY_SPRITE_CACHE = new Map();

const VERIFIED_3D_ENV_PROPS = new Set([
  'clay_yogurt_bowl', 'yogurt_bowl_3d',
  'wooden_ladle', 'ladle_3d',
  'anatolian_cottage', 'tree_cluster',
  'open_notebook', 'parchment_scroll',
  'campfire', 'candle_stick', 'book_row',
  'chair_wood', 'framed_wall_painting',
  'captain_epaulettes', 'pilot_epaulettes',
  'tree_pine', 'village_windmill', 'lake_canoe',
  'lantern_glb', 'dining_table_set_3d',
  'wooden_doorway_3d'
]);

const VERIFIED_HELD_ITEMS = new Set([
  'none', 'tea_glass', 'mug', 'cup',
  'ladle', 'spoon', 'yogurt_bowl', 'bowl',
  'phone', 'newspaper', 'book', 'pen', 'paper',
  'briefcase', 'lantern', 'sword', 'shield',
  'broom', 'gavel', 'tray', 'hammer', 'trowel',
  'stethoscope', 'bag', 'bottle', 'key', 'flower',
  'apple', 'ring_box', 'megaphone'
]);

function normId(raw) {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ı/g, 'i')
    .replace(/ö/g, 'o').replace(/ş/g, 's').replace(/ü/g, 'u')
    .replace(/[^a-z0-9_]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

function isVerified3DProp(propId, propObj = null) {
  if (propObj && typeof propObj === 'object' && propObj.glbFile) return true;
  if (propObj && propObj.attachedToActorSeat === true) return true;
  const id = normId(propId);
  if (!id) return false;
  if (VERIFIED_3D_ENV_PROPS.has(id)) return true;
  if (VERIFIED_HELD_ITEMS.has(id)) return true;
  if (parametricKit.getMeasuredArchetype(id)) return true;
  return false;
}

function escapeXml(str) {
  return String(str || '').replace(/[<>&"']/g, (ch) => ({
    '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;'
  }[ch]));
}

function encodeSvgDataUri(svgStr) {
  return `data:image/svg+xml;base64,${Buffer.from(svgStr, 'utf8').toString('base64')}`;
}

/**
 * Rich, multi-layered, high-craft cartoon SVG prop generator (0ms, 100% offline fallback).
 */
function buildHighCraftPropSvgDataUri(canonicalId, labelTr = '', contextText = '') {
  const id = normId(canonicalId);
  const blob = `${id} ${labelTr} ${contextText}`.toLowerCase();
  const wantsBabyInside = id === 'copper_cauldron' && /(doğur|dogur|yavru|küçük tencere|kucuk tencere|baby|small pot|two pots|iki tencere|inside)/.test(blob);

  if (id === 'copper_cauldron' || /(kazan|cauldron)/.test(id)) {
    const babySvg = wantsBabyInside ? `
      <g transform="translate(278,122) rotate(-14)">
        <path d="M24,42 L118,42 L106,96 Q71,112 36,96 Z" fill="url(#copperGrad)" stroke="#2A160B" stroke-width="8" stroke-linejoin="round"/>
        <ellipse cx="71" cy="42" rx="48" ry="15" fill="url(#copperRim)" stroke="#2A160B" stroke-width="7"/>
        <ellipse cx="71" cy="42" rx="34" ry="8" fill="#5C2810"/>
        <path d="M114,48 Q154,28 164,12" fill="none" stroke="#E5B94C" stroke-width="11" stroke-linecap="round"/>
        <path d="M114,48 Q154,28 164,12" fill="none" stroke="#2A160B" stroke-width="3" stroke-linecap="round"/>
        <ellipse cx="52" cy="68" rx="11" ry="18" fill="#FFD6A5" opacity="0.55" transform="rotate(-10 52 68)"/>
      </g>` : '';
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
      <defs>
        <radialGradient id="copperGrad" cx="35%" cy="32%" r="70%">
          <stop offset="0%" stop-color="#FFCF99"/>
          <stop offset="32%" stop-color="#E07B39"/>
          <stop offset="72%" stop-color="#9A3F16"/>
          <stop offset="100%" stop-color="#4A1A08"/>
        </radialGradient>
        <linearGradient id="copperRim" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#8A3410"/>
          <stop offset="42%" stop-color="#FFC68A"/>
          <stop offset="100%" stop-color="#6B250A"/>
        </linearGradient>
        <linearGradient id="brassHandle" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#FFE082"/>
          <stop offset="55%" stop-color="#C9972B"/>
          <stop offset="100%" stop-color="#6E4E0B"/>
        </linearGradient>
      </defs>
      <!-- Brass Handles -->
      <path d="M108,216 Q42,202 48,256 Q54,302 108,292" fill="none" stroke="#2A160B" stroke-width="30" stroke-linecap="round"/>
      <path d="M108,216 Q42,202 48,256 Q54,302 108,292" fill="none" stroke="url(#brassHandle)" stroke-width="18" stroke-linecap="round"/>
      <path d="M404,216 Q470,202 464,256 Q458,302 404,292" fill="none" stroke="#2A160B" stroke-width="30" stroke-linecap="round"/>
      <path d="M404,216 Q470,202 464,256 Q458,302 404,292" fill="none" stroke="url(#brassHandle)" stroke-width="18" stroke-linecap="round"/>
      <!-- Back rim -->
      <ellipse cx="256" cy="192" rx="154" ry="48" fill="#5A230D" stroke="#2A160B" stroke-width="11"/>
      ${babySvg}
      <!-- Main hammered copper belly -->
      <path d="M104,196 C78,295 102,428 256,432 C410,428 434,295 408,196 Z" fill="url(#copperGrad)" stroke="#2A160B" stroke-width="12" stroke-linejoin="round"/>
      <!-- Hammered facets -->
      <g fill="#FFB878" opacity="0.20">
        <ellipse cx="185" cy="285" rx="22" ry="18"/>
        <ellipse cx="235" cy="312" rx="20" ry="16"/>
        <ellipse cx="170" cy="336" rx="18" ry="14"/>
        <ellipse cx="215" cy="364" rx="22" ry="14"/>
        <ellipse cx="288" cy="338" rx="24" ry="16"/>
        <ellipse cx="332" cy="296" rx="20" ry="16"/>
      </g>
      <!-- Specular shine -->
      <path d="M148,242 Q128,318 168,382" fill="none" stroke="#FFE8CC" stroke-width="20" stroke-linecap="round" opacity="0.58"/>
      <circle cx="154" cy="228" r="10" fill="#FFF7ED" opacity="0.8"/>
      <!-- Front rolled lip rim -->
      <path d="M98,194 Q256,256 414,194" fill="none" stroke="#2A160B" stroke-width="26" stroke-linecap="round"/>
      <path d="M98,194 Q256,256 414,194" fill="none" stroke="url(#copperRim)" stroke-width="16" stroke-linecap="round"/>
      <!-- Brass rivets -->
      <circle cx="116" cy="236" r="8" fill="#F6D167" stroke="#2A160B" stroke-width="4"/>
      <circle cx="396" cy="236" r="8" fill="#F6D167" stroke="#2A160B" stroke-width="4"/>
    </svg>`;
    return encodeSvgDataUri(svg);
  }

  if (id === 'baby_copper_pot' || /(saucepan|yavru|small_pot)/.test(id)) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
      <defs>
        <radialGradient id="bGrad" cx="35%" cy="35%" r="70%">
          <stop offset="0%" stop-color="#FFE0B2"/>
          <stop offset="45%" stop-color="#E07B39"/>
          <stop offset="100%" stop-color="#6B250A"/>
        </radialGradient>
      </defs>
      <path d="M320,238 L452,162" stroke="#2A160B" stroke-width="34" stroke-linecap="round"/>
      <path d="M320,238 L452,162" stroke="#D4A63B" stroke-width="20" stroke-linecap="round"/>
      <path d="M118,224 C102,320 132,390 242,392 C352,390 368,320 352,224 Z" fill="url(#bGrad)" stroke="#2A160B" stroke-width="12"/>
      <ellipse cx="235" cy="224" rx="118" ry="34" fill="#F5A962" stroke="#2A160B" stroke-width="11"/>
      <ellipse cx="235" cy="224" rx="92" ry="20" fill="#5A230D"/>
      <path d="M158,266 Q146,322 178,358" fill="none" stroke="#FFE8CC" stroke-width="16" stroke-linecap="round" opacity="0.6"/>
    </svg>`;
    return encodeSvgDataUri(svg);
  }

  if (/(gold|coin|sack|kese|altin)/.test(id)) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
      <defs><radialGradient id="sg" cx="38%" cy="35%" r="65%"><stop offset="0%" stop-color="#FDE68A"/><stop offset="60%" stop-color="#D97706"/><stop offset="100%" stop-color="#78350F"/></radialGradient></defs>
      <path d="M196,158 L160,92 Q256,120 352,92 L316,158 Z" fill="#D97706" stroke="#1E293B" stroke-width="12" stroke-linejoin="round"/>
      <path d="M192,162 C98,214 82,396 256,418 C430,396 414,214 320,162 Z" fill="url(#sg)" stroke="#1E293B" stroke-width="12"/>
      <rect x="180" y="148" width="152" height="28" rx="14" fill="#B91C1C" stroke="#1E293B" stroke-width="8"/>
      <circle cx="256" cy="296" r="56" fill="#FACC15" stroke="#1E293B" stroke-width="8"/>
      <text x="256" y="318" font-family="Arial,sans-serif" font-weight="900" font-size="68" text-anchor="middle" fill="#78350F">$</text>
    </svg>`;
    return encodeSvgDataUri(svg);
  }

  if (/(ticket|scroll|letter|bilet|mektup|belge)/.test(id)) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
      <g transform="rotate(-10 256 256)">
        <rect x="64" y="148" width="384" height="216" rx="26" fill="#FEF3C7" stroke="#1E293B" stroke-width="14"/>
        <rect x="64" y="148" width="106" height="216" rx="26" fill="#EF4444" stroke="#1E293B" stroke-width="14"/>
        <line x1="208" y1="210" x2="404" y2="210" stroke="#1E293B" stroke-width="14" stroke-linecap="round"/>
        <line x1="208" y1="258" x2="368" y2="258" stroke="#64748B" stroke-width="12" stroke-linecap="round"/>
        <line x1="208" y1="306" x2="328" y2="306" stroke="#64748B" stroke-width="12" stroke-linecap="round"/>
      </g>
    </svg>`;
    return encodeSvgDataUri(svg);
  }

  if (/(donkey|esek|mule)/.test(id)) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
      <ellipse cx="268" cy="296" rx="118" ry="72" fill="#94A3B8" stroke="#1E293B" stroke-width="12"/>
      <rect x="176" y="340" width="28" height="106" rx="12" fill="#64748B" stroke="#1E293B" stroke-width="10"/>
      <rect x="224" y="346" width="28" height="100" rx="12" fill="#94A3B8" stroke="#1E293B" stroke-width="10"/>
      <rect x="308" y="340" width="28" height="106" rx="12" fill="#64748B" stroke="#1E293B" stroke-width="10"/>
      <rect x="346" y="346" width="28" height="100" rx="12" fill="#94A3B8" stroke="#1E293B" stroke-width="10"/>
      <path d="M168,266 L124,186 L186,162 L218,248 Z" fill="#94A3B8" stroke="#1E293B" stroke-width="11"/>
      <ellipse cx="122" cy="184" rx="54" ry="38" fill="#CBD5E1" stroke="#1E293B" stroke-width="11" transform="rotate(-14 122 184)"/>
      <ellipse cx="136" cy="112" rx="14" ry="44" fill="#94A3B8" stroke="#1E293B" stroke-width="10" transform="rotate(-16 136 112)"/>
      <ellipse cx="164" cy="118" rx="14" ry="42" fill="#94A3B8" stroke="#1E293B" stroke-width="10" transform="rotate(14 164 118)"/>
      <circle cx="116" cy="176" r="7" fill="#0F172A"/>
      <ellipse cx="268" cy="242" rx="68" ry="28" fill="#DC2626" stroke="#1E293B" stroke-width="10"/>
    </svg>`;
    return encodeSvgDataUri(svg);
  }

  // Generic crisp cartoon emblem badge so NO novel prop is ever invisible or box-salad
  const shortTag = escapeXml(String(labelTr || id.replace(/_/g, ' ')).slice(0, 14).toUpperCase());
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
    <defs>
      <radialGradient id="gObj" cx="35%" cy="32%" r="72%">
        <stop offset="0%" stop-color="#FEF08A"/>
        <stop offset="45%" stop-color="#F59E0B"/>
        <stop offset="100%" stop-color="#B45309"/>
      </radialGradient>
    </defs>
    <circle cx="256" cy="256" r="186" fill="url(#gObj)" stroke="#1E293B" stroke-width="16"/>
    <circle cx="256" cy="256" r="144" fill="#FFFBEB" stroke="#1E293B" stroke-width="8" opacity="0.92"/>
    <text x="256" y="272" font-family="Arial,sans-serif" font-weight="900" font-size="38" text-anchor="middle" fill="#1E293B">${shortTag}</text>
  </svg>`;
  return encodeSvgDataUri(svg);
}

/**
 * Verifies that a chroma-keyed RGBA PNG actually has a transparent outer border
 * (rejecting opaque grey/brown/white backgrounds) and still contains visible prop pixels.
 */
function verifyKeyedPngTransparency(pngBuffer, ffmpegBin) {
  if (!Buffer.isBuffer(pngBuffer) || pngBuffer.length < 128) return false;
  let ff = ffmpegBin || 'ffmpeg';
  if (ff === 'ffmpeg') {
    try { ff = require('ffmpeg-static') || 'ffmpeg'; } catch {}
  }
  const probe = cp.spawnSync(ff, [
    '-v', 'error',
    '-i', 'pipe:0',
    '-vf', 'scale=16:16:flags=neighbor',
    '-frames:v', '1',
    '-f', 'rawvideo',
    '-pix_fmt', 'rgba',
    'pipe:1'
  ], { input: pngBuffer, maxBuffer: 64 * 1024, windowsHide: true });
  if (probe.status !== 0 || !probe.stdout || probe.stdout.length < 16 * 16 * 4) {
    return false;
  }
  const buf = probe.stdout;
  const borderCoords = [
    [0, 0], [15, 0], [0, 15], [15, 15],
    [7, 0], [7, 15], [0, 7], [15, 7]
  ];
  let transparentBorders = 0;
  for (const [x, y] of borderCoords) {
    const a = buf[(y * 16 + x) * 4 + 3];
    if (a < 40) transparentBorders += 1;
  }
  if (transparentBorders < 6) return false;

  let opaquePixels = 0;
  for (let i = 0; i < 256; i++) {
    if (buf[i * 4 + 3] > 180) opaquePixels += 1;
  }
  return opaquePixels >= 4;
}

/**
 * Keys out a flat #FF00FF magenta background cleanly via ffmpeg colorkey -> true RGBA PNG.
 */
function keyOutMagentaWithFfmpeg(inputBuffer, opts = {}) {
  if (!Buffer.isBuffer(inputBuffer) || inputBuffer.length < 128) return null;
  let ff = opts.ffmpegBin || 'ffmpeg';
  if (ff === 'ffmpeg') {
    try { ff = require('ffmpeg-static') || 'ffmpeg'; } catch {}
  }
  const cropBottomPx = Math.max(0, Math.min(120, Math.round(Number(opts.cropBottomPx) || 0)));
  const vfParts = [];
  if (cropBottomPx > 0) vfParts.push(`crop=iw:max(64\\,ih-${cropBottomPx}):0:0`);
  vfParts.push('colorkey=0xFF00FF:0.32:0.12');
  const res = cp.spawnSync(ff, [
    '-v', 'error',
    '-i', 'pipe:0',
    '-vf', vfParts.join(','),
    '-f', 'image2',
    '-c:v', 'png',
    'pipe:1'
  ], { input: inputBuffer, maxBuffer: 12 * 1024 * 1024, windowsHide: true });
  if (res.status === 0 && res.stdout && res.stdout.length > 512) {
    if (!verifyKeyedPngTransparency(res.stdout, ff)) return null;
    return res.stdout;
  }
  return null;
}

/**
 * Generates (and caches per job/session) a transparent 2.5D sprite Data URI for a story prop.
 * Uses $0 Pollinations Flux with #FF00FF magenta chroma-key first, falling back instantly
 * to buildHighCraftPropSvgDataUri when skipNetwork=true or offline.
 */
async function generate25DSpriteDataUri(propSpec = {}, opts = {}) {
  const canonicalId = theaterPresets.canonicalizeStoryPropId(propSpec.id || propSpec.canonicalId, propSpec.labelTr, opts.topic);
  const labelTr = String(propSpec.labelTr || canonicalId.replace(/_/g, ' '));
  const contextText = String(opts.contextText || opts.topic || '');
  const wantsBabyInside = canonicalId === 'copper_cauldron' && /(doğur|dogur|yavru|küçük tencere|kucuk tencere|baby|small pot|two pots|iki tencere|inside)/i.test(contextText);
  const cacheKey = `${canonicalId}${wantsBabyInside ? '__with_baby' : ''}`;

  if (MEMORY_SPRITE_CACHE.has(cacheKey) && !opts.noCache) {
    return MEMORY_SPRITE_CACHE.get(cacheKey);
  }
  if (opts.jobDir) {
    const diskPath = path.join(opts.jobDir, 'sprites', `${cacheKey}.txt`);
    if (fs.existsSync(diskPath) && !opts.noCache) {
      const cached = fs.readFileSync(diskPath, 'utf8').trim();
      if (cached.startsWith('data:image/')) {
        MEMORY_SPRITE_CACHE.set(cacheKey, cached);
        return cached;
      }
    }
  }

  let dataUri = '';
  if (!opts.skipNetwork) {
    const subjectDesc = wantsBabyInside
      ? 'a single gleaming hammered copper Anatolian cauldron with ornate curved brass handles and a cute tiny shiny baby copper saucepan peeking playfully out inside its rim'
      : `a single isolated ${canonicalId.replace(/_/g, ' ')} (${labelTr}) object`;
    const prompt = `${subjectDesc}, smooth Pixar/Roblox 3D-stylized cartoon shading, warm specular highlights, clean bold silhouette, centered with generous padding, PURE SOLID FLAT #FF00FF MAGENTA BACKGROUND, NO floor shadow, NO ground, NO text, NO watermark`;
    try {
      const fetched = await aiStickerGen.fetchPollinationsStickerImage(prompt, {
        timeoutMs: Number(opts.timeoutMs) || 22000,
        maxRetries: Number(opts.maxRetries) || 2,
        fetchImpl: opts.fetchImpl,
        sleepFn: opts.sleepFn,
        logLabel: `sprite:${cacheKey}`
      });
      if (fetched && fetched.bytes) {
        const keyedPng = keyOutMagentaWithFfmpeg(fetched.bytes, {
          ffmpegBin: opts.ffmpegBin,
          cropBottomPx: fetched.cropBottomPx || 0
        });
        if (keyedPng) {
          dataUri = `data:image/png;base64,${keyedPng.toString('base64')}`;
        }
      }
    } catch {}
  }

  if (!dataUri) {
    dataUri = buildHighCraftPropSvgDataUri(canonicalId, labelTr, contextText);
  }

  if (dataUri) {
    MEMORY_SPRITE_CACHE.set(cacheKey, dataUri);
    if (opts.jobDir) {
      try {
        const spDir = path.join(opts.jobDir, 'sprites');
        fs.mkdirSync(spDir, { recursive: true });
        fs.writeFileSync(path.join(spDir, `${cacheKey}.txt`), dataUri, 'utf8');
      } catch {}
    }
  }
  return dataUri;
}

/**
 * Replaces unverified novel 3D box-salad props and unknown HeldItem3D hand tokens with
 * crisp transparent 2.5D illustrated spriteProps[] anchored cleanly to the theatrical preset.
 */
async function attach25DSpritesToBlueprint(blueprint = {}, opts = {}) {
  if (!blueprint || typeof blueprint !== 'object') return blueprint;
  const scenes = Array.isArray(blueprint.scenes) ? blueprint.scenes : [];
  const timedShots = Array.isArray(opts.timedShots) ? opts.timedShots : [];
  const topicText = String(opts.topic || blueprint.topic || '');
  let attachedTotal = 0;

  for (let i = 0; i < scenes.length; i++) {
    const sc = scenes[i];
    if (!sc || typeof sc !== 'object') continue;
    const narration = String((timedShots[i] && timedShots[i].text) || sc.narration || '');
    const contextText = `${topicText} ${narration}`;
    const presetId = String(sc.theaterPreset || '').toUpperCase();
    const preset = theaterPresets.THEATER_PRESETS[presetId] || null;
    const rawProps = Array.isArray(sc.props) ? sc.props : [];
    const actors = Array.isArray(sc.actors) ? sc.actors : [];

    const novelProps = [];
    const kept3DProps = [];

    for (const p of rawProps) {
      if (!p || typeof p !== 'object') continue;
      const canonId = theaterPresets.canonicalizeStoryPropId(p.id || p.propId, p.labelTr, topicText);
      if (isVerified3DProp(canonId, p) || isVerified3DProp(p.id, p)) {
        kept3DProps.push(p);
      } else {
        novelProps.push({ ...p, id: canonId, labelTr: p.labelTr || canonId.replace(/_/g, ' ') });
      }
    }

    // Also inspect actor hand items for novel unverified IDs (e.g. big_copper_cauldron in hand)
    for (const act of actors) {
      if (!act || typeof act !== 'object') continue;
      for (const field of ['leftHandItem', 'rightHandItem', 'heldItem']) {
        const val = String(act[field] || '').trim();
        if (!val || val.toLowerCase() === 'none') continue;
        const canonId = theaterPresets.canonicalizeStoryPropId(val, '', topicText);
        if (!VERIFIED_HELD_ITEMS.has(val.toLowerCase()) && !VERIFIED_HELD_ITEMS.has(canonId)) {
          if (!novelProps.some((np) => np.id === canonId)) {
            novelProps.push({ id: canonId, labelTr: canonId.replace(/_/g, ' ') });
          }
          act[field] = 'none';
          if (field === 'leftHandItem' || field === 'rightHandItem') {
            act.leftArmPose = 'hand_over';
            act.rightArmPose = 'hand_over';
          }
        }
      }
    }

    // Deduplicate cauldron + baby pot into a single iconic hero sprite when both appear together
    const hasCauldron = novelProps.some((np) => np.id === 'copper_cauldron');
    const heroNovel = hasCauldron
      ? novelProps.find((np) => np.id === 'copper_cauldron')
      : novelProps[0];

    const spriteProps = Array.isArray(sc.spriteProps) ? sc.spriteProps.slice() : [];
    const shouldMountSprite = heroNovel && (!preset || preset.propAnchor || /GIVE_OBJECT|RECEIVE_AND_CARRY|INSPECT_OBJECT|SHOCK_REVEAL|DROP_OR_SPILL/i.test(presetId));

    if (shouldMountSprite) {
      const dataUri = await generate25DSpriteDataUri(heroNovel, {
        ...opts,
        topic: topicText,
        contextText: novelProps.length >= 2 ? `${contextText} baby small pot inside` : contextText
      });
      const anchor = (preset && Array.isArray(preset.propAnchor)) ? preset.propAnchor.slice() : [-0.04, 0.96, 0.64];
      const spItem = {
        id: heroNovel.id,
        labelTr: heroNovel.labelTr,
        dataUri,
        worldPos: anchor,
        sizePx: (preset && preset.propSizePx) ? preset.propSizePx : 285,
        bobAmp: 6
      };
      if (preset && Array.isArray(preset.propMoveTo)) {
        spItem.moveToWorldPos = preset.propMoveTo.slice();
        spItem.moveWindow = Array.isArray(preset.propMoveWindow) ? preset.propMoveWindow.slice() : [0.15, 0.85];
      }
      spriteProps.push(spItem);
      attachedTotal += 1;
    }

    // Replace raw box-salad entries with crisp 2.5D sprites (keep verified 3D props only)
    sc.props = kept3DProps;
    sc.spriteProps = spriteProps;
  }

  blueprint.spriteCount = attachedTotal;
  return blueprint;
}

function resetSpriteCache() {
  MEMORY_SPRITE_CACHE.clear();
}

module.exports = {
  isVerified3DProp,
  buildHighCraftPropSvgDataUri,
  verifyKeyedPngTransparency,
  keyOutMagentaWithFfmpeg,
  generate25DSpriteDataUri,
  attach25DSpritesToBlueprint,
  resetSpriteCache
};
