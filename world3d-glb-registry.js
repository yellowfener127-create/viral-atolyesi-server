'use strict';

const fs = require('fs');
const path = require('path');

/**
 * Pillar 5 — CC0 .glb / .gltf Asset Registry & Scene Matcher.
 */
const DEFAULT_MODELS_DIR = path.join(__dirname, 'assets', '3d', 'models');

function cleanId(raw) {
  return String(raw || '')
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, '_')
    .replace(/^_+|_+$/g, '') || 'glb_asset';
}

function readManifest(modelsDir = DEFAULT_MODELS_DIR) {
  const mfPath = path.join(modelsDir, 'manifest.json');
  if (!fs.existsSync(mfPath)) return { version: 1, license: 'CC0', models: [] };
  try {
    const parsed = JSON.parse(fs.readFileSync(mfPath, 'utf8'));
    return {
      version: Number(parsed.version) || 1,
      license: String(parsed.license || 'CC0'),
      models: Array.isArray(parsed.models) ? parsed.models : []
    };
  } catch {
    return { version: 1, license: 'CC0', models: [] };
  }
}

function listGlbAssets(modelsDir = DEFAULT_MODELS_DIR) {
  if (!fs.existsSync(modelsDir)) return [];
  const manifest = readManifest(modelsDir);
  const byFile = new Map();
  for (const m of manifest.models) {
    if (m && m.file) byFile.set(String(m.file).toLowerCase(), m);
  }
  const files = fs.readdirSync(modelsDir)
    .filter((f) => /\.(glb|gltf)$/i.test(f))
    .sort();

  return files.map((file) => {
    const meta = byFile.get(file.toLowerCase()) || {};
    const absPath = path.join(modelsDir, file);
    let bytes = 0;
    try { bytes = fs.statSync(absPath).size; } catch {}
    return {
      id: cleanId(meta.id || path.basename(file, path.extname(file))),
      file,
      publicPath: `/assets/3d/models/${encodeURIComponent(file)}`,
      targetHeight: Number(meta.targetHeight) > 0 ? Number(meta.targetHeight) : 1.0,
      category: String(meta.category || 'prop'),
      era: String(meta.era || 'any'),
      tags: Array.isArray(meta.tags) ? meta.tags.map((t) => String(t).toLowerCase()) : [],
      license: String(meta.license || manifest.license || 'CC0'),
      bytes
    };
  });
}

function matchGlbAssetsForScene({ text = '', topic = '', era = 'any', modelsDir = DEFAULT_MODELS_DIR } = {}) {
  const assets = listGlbAssets(modelsDir);
  if (!assets.length) return [];
  const blob = `${text || ''} ${topic || ''}`.toLowerCase();
  const reqEra = String(era || 'any').toLowerCase();
  return assets
    .filter((a) => {
      if (reqEra !== 'any' && a.era !== 'any' && a.era !== reqEra) return false;
      if (blob.includes(a.id.replace(/_/g, ' ')) || blob.includes(a.id)) return true;
      return a.tags.some((t) => t.length >= 2 && blob.includes(t));
    })
    .slice(0, 6);
}

function buildGlbCatalogPrompt(modelsDir = DEFAULT_MODELS_DIR) {
  const assets = listGlbAssets(modelsDir);
  if (!assets.length) {
    return 'No CC0 .glb models installed yet in assets/3d/models/ — build custom sculpted geometry with StoryKit3D + TextureFactory.';
  }
  return assets
    .map((a) => `- "${a.publicPath}" (id=${a.id}, height=${a.targetHeight}m, era=${a.era}, tags=[${a.tags.join(', ')}])`)
    .join('\n');
}

module.exports = {
  DEFAULT_MODELS_DIR,
  readManifest,
  listGlbAssets,
  matchGlbAssetsForScene,
  buildGlbCatalogPrompt
};
