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

const SHAPE_ALIASES = Object.freeze({
  roundedbox: 'roundedBox',
  rounded_box: 'roundedBox',
  box: 'box',
  cube: 'box',
  rect: 'box',
  rectangle: 'box',
  sphere: 'sphere',
  ball: 'sphere',
  orb: 'sphere',
  cylinder: 'cylinder',
  tube: 'cylinder',
  rod: 'cylinder',
  glass: 'cylinder',
  cup: 'cylinder',
  cone: 'cone',
  pyramid: 'cone',
  torus: 'torus',
  ring: 'torus',
  donut: 'torus',
  capsule: 'capsule',
  pill: 'capsule'
});

function coerceVec3Input(val) {
  if (Array.isArray(val)) return val;
  if (val && typeof val === 'object') {
    const x = val.x != null ? Number(val.x) : NaN;
    const y = val.y != null ? Number(val.y) : NaN;
    const z = val.z != null ? Number(val.z) : NaN;
    if (Number.isFinite(x) || Number.isFinite(y) || Number.isFinite(z)) {
      return [Number.isFinite(x) ? x : 0, Number.isFinite(y) ? y : 0, Number.isFinite(z) ? z : 0];
    }
  }
  return null;
}

function normalizeBlueprintShape(raw) {
  const s = String(raw || 'roundedBox').trim();
  if (VALID_PART_SHAPES.has(s)) return s;
  const lower = s.toLowerCase();
  if (SHAPE_ALIASES[lower]) return SHAPE_ALIASES[lower];
  return 'roundedBox';
}

function synthesizePartSize(p, shape) {
  const explicit = Array.isArray(p.size)
    ? p.size
    : (Array.isArray(p.dimensions) ? p.dimensions : coerceVec3Input(p.size || p.dimensions));
  if (explicit && explicit.length >= 3) return explicit;

  if (shape === 'sphere') {
    const rawR = p.radius != null ? Number(p.radius) : (p.r != null ? Number(p.r) : NaN);
    if (Number.isFinite(rawR)) return [rawR * 2, rawR * 2, rawR * 2];
  } else if (shape === 'cylinder' || shape === 'cone' || shape === 'capsule') {
    const rawR = p.radius != null
      ? Number(p.radius)
      : (p.radiusTop != null
        ? Number(p.radiusTop)
        : (p.radiusBottom != null
          ? Number(p.radiusBottom)
          : (p.diameter != null ? Number(p.diameter) * 0.5 : NaN)));
    const rawH = p.height != null ? Number(p.height) : (p.length != null ? Number(p.length) : NaN);
    if (Number.isFinite(rawR) || Number.isFinite(rawH)) {
      const r = Number.isFinite(rawR) ? rawR : 0.14;
      const h = Number.isFinite(rawH) ? rawH : 0.34;
      return [r * 2, h, r * 2];
    }
  } else if (shape === 'torus') {
    const rawR = p.radius != null ? Number(p.radius) : NaN;
    const rawTube = p.tube != null ? Number(p.tube) : NaN;
    if (Number.isFinite(rawR) || Number.isFinite(rawTube)) {
      const r = Number.isFinite(rawR) ? rawR : 0.22;
      const tube = Number.isFinite(rawTube) ? rawTube : 0.05;
      return [r * 2.4, Math.max(0.12, tube * 7), r * 2.4];
    }
  } else if (shape === 'box' || shape === 'roundedBox') {
    const w = p.width != null ? Number(p.width) : NaN;
    const h = p.height != null ? Number(p.height) : NaN;
    const d = p.depth != null ? Number(p.depth) : NaN;
    if (Number.isFinite(w) || Number.isFinite(h) || Number.isFinite(d)) {
      return [Number.isFinite(w) ? w : 0.34, Number.isFinite(h) ? h : 0.34, Number.isFinite(d) ? d : 0.34];
    }
  }

  if (p.scale != null) {
    if (typeof p.scale === 'number' && Number.isFinite(p.scale)) {
      const sv = clampNum(p.scale, 0.04, 2.6, 0.4);
      return [sv, sv, sv];
    }
    const fromScale = coerceVec3Input(p.scale);
    if (fromScale && fromScale.length >= 3) return fromScale;
  }

  return [0.4, 0.4, 0.4];
}

function normalizeBlueprintRotAxis(v) {
  const n = Number(v);
  if (!Number.isFinite(n)) return 0;
  // Derece gönderildiyse (|v| > 2π) radyana çevir; örn. 90° → 1.5708 rad
  const rad = Math.abs(n) > (Math.PI * 2 + 0.01) ? (n * Math.PI) / 180 : n;
  return clampNum(rad, -Math.PI * 2, Math.PI * 2, 0);
}

function sanitizeCustomBlueprint(spec) {
  if (!spec || typeof spec !== 'object') return null;
  const rawParts = Array.isArray(spec.parts) ? spec.parts : [];
  const parts = [];

  for (let i = 0; i < Math.min(28, rawParts.length); i++) {
    const p = rawParts[i];
    if (!p || typeof p !== 'object') continue;
    const shape = normalizeBlueprintShape(p.shape || p.type || p.geometry || p.kind || 'roundedBox');
    const rawAnim = String(p.anim || 'none').trim().toLowerCase();
    const anim = VALID_PART_ANIMS.has(rawAnim) ? rawAnim : 'none';
    const emissiveHex = p.emissive ? sanitizeHexColor(p.emissive, '#000000') : '';
    const rawPos = coerceVec3Input(p.pos != null ? p.pos : (p.position != null ? p.position : p.offset));
    const rawRot = coerceVec3Input(p.rot != null ? p.rot : p.rotation);
    const rawSize = synthesizePartSize(p, shape);
    const rawOpacity = p.opacity != null
      ? Number(p.opacity)
      : (p.transparent === true ? 0.48 : 1.0);
    const normRot = Array.isArray(rawRot) && rawRot.length >= 3
      ? [normalizeBlueprintRotAxis(rawRot[0]), normalizeBlueprintRotAxis(rawRot[1]), normalizeBlueprintRotAxis(rawRot[2])]
      : [0, 0, 0];
    const hasRadiusTop = shape === 'cylinder' && p.radiusTop != null && Number.isFinite(Number(p.radiusTop));
    const hasRadiusBottom = shape === 'cylinder' && p.radiusBottom != null && Number.isFinite(Number(p.radiusBottom));

    parts.push({
      shape,
      pos: sanitizeTuple3(rawPos, -2.5, 2.5, [0, 0, 0]),
      size: sanitizeTuple3(rawSize, 0.04, 2.6, [0.4, 0.4, 0.4]),
      rot: normRot,
      ...(hasRadiusTop ? { radiusTop: clampNum(p.radiusTop, 0.02, 1.4, 0.2) } : {}),
      ...(hasRadiusBottom ? { radiusBottom: clampNum(p.radiusBottom, 0.02, 1.4, 0.2) } : {}),
      color: sanitizeHexColor(p.color, '#38BDF8'),
      roughness: clampNum(p.roughness, 0.05, 1.0, p.transparent === true ? 0.14 : 0.42),
      metalness: clampNum(p.metalness, 0.0, 1.0, 0.12),
      emissive: emissiveHex,
      emissiveIntensity: emissiveHex ? clampNum(p.emissiveIntensity, 0, 4.0, 0.85) : 0,
      opacity: clampNum(rawOpacity, 0.12, 1.0, 1.0),
      anim
    });
  }

  if (!parts.length) return null;

  const id = sanitizeBlueprintId(spec.id || spec.name || 'custom_prop');
  const name = String(spec.name || 'Custom 3D Object').replace(/[\r\n]+/g, ' ').trim().slice(0, 64);
  const rawPlacement = String(spec.placement || '').trim().toLowerCase();
  const placement = VALID_PLACEMENTS.has(rawPlacement)
    ? rawPlacement
    : (spec.floatBob === false && Number(spec.spinSpeed || 0) === 0 ? 'ground' : 'floating');
  const isGroundedOrTable = placement === 'ground' || placement === 'tabletop';
  const floatBob = isGroundedOrTable ? false : (spec.floatBob !== false);
  const spinSpeed = isGroundedOrTable ? 0 : clampNum(spec.spinSpeed, -3.0, 3.0, 0.35);
  const lightColor = spec.lightColor ? sanitizeHexColor(spec.lightColor, '') : '';
  const lightIntensity = lightColor ? clampNum(spec.lightIntensity, 0, 3.0, 1.5) : 0;

  let bpScale = clampNum(spec.scale, 0.3, 2.4, 1.0);
  if (placement === 'tabletop') {
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (const pt of parts) {
      const [px, py, pz] = pt.pos;
      const [sx, sy, sz] = pt.size;
      minX = Math.min(minX, px - sx * 0.5);
      maxX = Math.max(maxX, px + sx * 0.5);
      minY = Math.min(minY, py - sy * 0.5);
      maxY = Math.max(maxY, py + sy * 0.5);
      minZ = Math.min(minZ, pz - sz * 0.5);
      maxZ = Math.max(maxZ, pz + sz * 0.5);
    }
    const maxDim = Math.max(maxX - minX, maxY - minY, maxZ - minZ) * bpScale;
    const isSmallItem = /(glass|cup|mug|bottle|phone|watch|pen|pill|coin|key|bowl|plate|apple|card|ring|candle|jar|flask|vial)/i.test(`${id} ${name}`);
    const capDim = isSmallItem ? 0.42 : 0.78;
    const minScale = isSmallItem ? 0.18 : 0.22;
    if (Number.isFinite(maxDim) && maxDim > capDim && maxDim > 0.001) {
      bpScale = Number(clampNum(bpScale * (capDim / maxDim), minScale, 2.4, bpScale).toFixed(3));
    }
  }

  return {
    id,
    name,
    placement,
    scale: bpScale,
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
