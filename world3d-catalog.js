/**
 * 3D Oyun Motoru Varlık Kataloğu ve Özel Blok Blueprint Kayıt Sistemi.
 * 25 hazır 3D dünyayı, 60 hazır 3D objeyi, 10 hesap maskotunu, kamera hareketlerini
 * ve kullanıcının `public/assets/3d/models/` klasörüne koyduğu harici `.glb` modellerini yönetir.
 */

const fs = require('fs');
const path = require('path');

const CATALOG_PATH = path.join(__dirname, 'assets', '3d', 'catalog.json');
const BLUEPRINTS_DIR = path.join(__dirname, 'assets', '3d', 'blueprints');
const MODELS_DIR = path.join(__dirname, 'public', 'assets', '3d', 'models');

const VALID_PART_SHAPES = new Set(['roundedBox', 'box', 'sphere', 'cylinder', 'capsule', 'cone', 'torus']);
const VALID_PART_ANIMS = new Set(['none', 'spin', 'bob', 'pulse', 'swing', 'flicker', 'steam_rise', 'open_lid', 'wheel_spin', 'trot']);
const VALID_PLACEMENTS = new Set(['ground', 'tabletop', 'floating']);

function getCatalog() {
  const raw = JSON.parse(fs.readFileSync(CATALOG_PATH, 'utf8'));
  return {
    version: raw.version || '2.0.0',
    style: raw.style || 'sculpted_stylized_3d',
    worlds: Array.isArray(raw.worlds) ? raw.worlds : [],
    props: Array.isArray(raw.props) ? raw.props : [],
    cameraMoves: Array.isArray(raw.cameraMoves) ? raw.cameraMoves : [],
    portalTransitions: Array.isArray(raw.portalTransitions) ? raw.portalTransitions : []
  };
}

function getWorldMeta(worldId) {
  const cat = getCatalog();
  return cat.worlds.find((w) => w.id === worldId) || cat.worlds[0] || null;
}

function clampNum(v, min, max, fallback) {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function sanitizeHexColor(raw, fallback = '#FACC15') {
  const s = String(raw || '').trim();
  if (/^#[0-9a-f]{6}$/i.test(s)) return s.toUpperCase();
  if (/^#[0-9a-f]{3}$/i.test(s)) {
    return (`#${s[1]}${s[1]}${s[2]}${s[2]}${s[3]}${s[3]}`).toUpperCase();
  }
  return fallback;
}

function sanitizeTuple3(arr, min, max, fallback) {
  const src = Array.isArray(arr) ? arr : fallback;
  return [
    clampNum(src[0], min, max, fallback[0]),
    clampNum(src[1], min, max, fallback[1]),
    clampNum(src[2], min, max, fallback[2])
  ];
}

function sanitizeBlueprintId(rawId) {
  const cleaned = String(rawId || 'custom_prop')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48);
  return cleaned || 'custom_prop';
}

function sanitizeCustomBlueprint(spec) {
  if (!spec || typeof spec !== 'object') return null;
  const rawParts = Array.isArray(spec.parts) ? spec.parts : [];
  const parts = [];

  for (let i = 0; i < Math.min(28, rawParts.length); i++) {
    const p = rawParts[i];
    if (!p || typeof p !== 'object') continue;
    const rawShape = String(p.shape || 'roundedBox').trim();
    const shape = VALID_PART_SHAPES.has(rawShape)
      ? rawShape
      : (rawShape.toLowerCase() === 'roundedbox' ? 'roundedBox' : 'roundedBox');
    const rawAnim = String(p.anim || 'none').trim().toLowerCase();
    const anim = VALID_PART_ANIMS.has(rawAnim) ? rawAnim : 'none';
    const emissiveHex = p.emissive ? sanitizeHexColor(p.emissive, '#000000') : '';

    parts.push({
      shape,
      pos: sanitizeTuple3(p.pos, -2.5, 2.5, [0, 0, 0]),
      size: sanitizeTuple3(p.size, 0.04, 2.6, [0.4, 0.4, 0.4]),
      rot: sanitizeTuple3(p.rot, -Math.PI * 2, Math.PI * 2, [0, 0, 0]),
      color: sanitizeHexColor(p.color, '#38BDF8'),
      roughness: clampNum(p.roughness, 0.05, 1.0, 0.42),
      metalness: clampNum(p.metalness, 0.0, 1.0, 0.12),
      emissive: emissiveHex,
      emissiveIntensity: emissiveHex ? clampNum(p.emissiveIntensity, 0, 4.0, 0.85) : 0,
      opacity: clampNum(p.opacity, 0.15, 1.0, 1.0),
      anim
    });
  }

  if (!parts.length) return null;

  const rawPlacement = String(spec.placement || '').trim().toLowerCase();
  const placement = VALID_PLACEMENTS.has(rawPlacement)
    ? rawPlacement
    : (spec.floatBob === false && Number(spec.spinSpeed || 0) === 0 ? 'ground' : 'floating');
  const isGroundedOrTable = placement === 'ground' || placement === 'tabletop';
  const floatBob = isGroundedOrTable ? false : (spec.floatBob !== false);
  const spinSpeed = isGroundedOrTable ? 0 : clampNum(spec.spinSpeed, -3.0, 3.0, 0.35);
  const lightColor = spec.lightColor ? sanitizeHexColor(spec.lightColor, '') : '';
  const lightIntensity = lightColor ? clampNum(spec.lightIntensity, 0, 3.0, 1.5) : 0;

  return {
    id: sanitizeBlueprintId(spec.id || spec.name || 'custom_prop'),
    name: String(spec.name || 'Custom 3D Object').replace(/[\r\n]+/g, ' ').trim().slice(0, 64),
    placement,
    scale: clampNum(spec.scale, 0.3, 2.4, 1.0),
    floatBob,
    spinSpeed,
    ...(lightColor ? { lightColor, lightIntensity } : {}),
    parts
  };
}

function listSavedBlueprints(blueprintsDir = BLUEPRINTS_DIR) {
  try {
    if (!fs.existsSync(blueprintsDir)) return [];
    const files = fs.readdirSync(blueprintsDir).filter((f) => f.endsWith('.json')).sort();
    const out = [];
    for (const f of files) {
      try {
        const parsed = JSON.parse(fs.readFileSync(path.join(blueprintsDir, f), 'utf8'));
        const safe = sanitizeCustomBlueprint(parsed);
        if (safe) out.push(safe);
      } catch {}
    }
    return out;
  } catch {
    return [];
  }
}

function saveCustomBlueprint(rawId, spec, blueprintsDir = BLUEPRINTS_DIR) {
  const safe = sanitizeCustomBlueprint({ ...spec, id: rawId || (spec && spec.id) });
  if (!safe) return null;
  fs.mkdirSync(blueprintsDir, { recursive: true });
  const target = path.join(blueprintsDir, `${safe.id}.json`);
  fs.writeFileSync(target, JSON.stringify(safe, null, 2), 'utf8');
  return safe;
}

function loadCustomBlueprint(rawId, blueprintsDir = BLUEPRINTS_DIR) {
  const id = sanitizeBlueprintId(rawId);
  const target = path.join(blueprintsDir, `${id}.json`);
  if (!fs.existsSync(target)) return null;
  try {
    return sanitizeCustomBlueprint(JSON.parse(fs.readFileSync(target, 'utf8')));
  } catch {
    return null;
  }
}

function deleteCustomBlueprint(rawId, blueprintsDir = BLUEPRINTS_DIR) {
  const id = sanitizeBlueprintId(rawId);
  const target = path.join(blueprintsDir, `${id}.json`);
  if (!fs.existsSync(target)) return false;
  fs.unlinkSync(target);
  return true;
}

function listGlbModels(modelsDir = MODELS_DIR) {
  try {
    if (!fs.existsSync(modelsDir)) return [];
    return fs.readdirSync(modelsDir)
      .filter((f) => /\.(glb|gltf)$/i.test(f))
      .sort()
      .map((f) => ({
        id: sanitizeBlueprintId(path.basename(f, path.extname(f))),
        file: f,
        publicPath: `/assets/3d/models/${encodeURIComponent(f)}`,
        bytes: fs.statSync(path.join(modelsDir, f)).size
      }));
  } catch {
    return [];
  }
}

function buildCatalogSummaryForPrompt(options = {}) {
  const blueprintsDir = typeof options === 'string' ? options : (options.blueprintsDir || BLUEPRINTS_DIR);
  const modelsDir = (options && options.modelsDir) || MODELS_DIR;
  const cat = getCatalog();
  const saved = listSavedBlueprints(blueprintsDir);
  const glbModels = listGlbModels(modelsDir);
  return {
    worlds: cat.worlds.map((w) => ({ id: w.id, name: w.name, niches: w.niches })),
    props: cat.props.map((p) => `${p.id} (${p.name})`),
    savedCustomBlueprints: saved.map((b) => `${b.id} (${b.name})`),
    glbModels: glbModels.map((g) => `${g.id} (${g.file})`),
    cameraMoves: cat.cameraMoves.map((c) => `${c.id}: ${c.description}`),
    portalTransitions: cat.portalTransitions.map((p) => `${p.id}: ${p.description}`)
  };
}

module.exports = {
  CATALOG_PATH,
  BLUEPRINTS_DIR,
  MODELS_DIR,
  VALID_PART_SHAPES,
  VALID_PART_ANIMS,
  getCatalog,
  getWorldMeta,
  sanitizeBlueprintId,
  sanitizeCustomBlueprint,
  listSavedBlueprints,
  saveCustomBlueprint,
  loadCustomBlueprint,
  deleteCustomBlueprint,
  listGlbModels,
  buildCatalogSummaryForPrompt
};
