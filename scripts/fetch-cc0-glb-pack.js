'use strict';

/**
 * Fetches a compact, 100% CC0 1.0 low-poly .glb prop & environment starter pack
 * from Kenney's CC0 3D asset kits (mirrored on GitHub at shorepine/kenney)
 * into assets/3d/models/ and writes assets/3d/models/manifest.json.
 *
 * Every downloaded file is verified for the binary 'glTF' magic header and size cap.
 */
const fs = require('fs');
const path = require('path');

const OUT_DIR = path.join(__dirname, '..', 'assets', '3d', 'models');
const RAW_BASE = 'https://raw.githubusercontent.com/shorepine/kenney/main/3d';
const MAX_BYTES = 2 * 1024 * 1024;

const PACK_ITEMS = [
  { id: 'tree_pine', src: 'nature/tree_cone.glb', file: 'tree_pine.glb', targetHeight: 3.1, category: 'nature', era: 'any', tags: ['tree', 'pine', 'forest', 'lake', 'ağaç', 'çam', 'orman', 'göl'] },
  { id: 'tree_oak', src: 'nature/tree_blocks.glb', file: 'tree_oak.glb', targetHeight: 2.8, category: 'nature', era: 'any', tags: ['tree', 'park', 'nature', 'ağaç', 'park', 'doğa'] },
  { id: 'campfire_glb', src: 'nature/campfire_logs.glb', file: 'campfire_glb.glb', targetHeight: 0.45, category: 'nature', era: 'any', tags: ['campfire', 'fire', 'camp', 'ateş', 'kamp'] },
  { id: 'lake_canoe', src: 'nature/canoe.glb', file: 'lake_canoe.glb', targetHeight: 0.65, category: 'vehicle', era: 'any', tags: ['canoe', 'boat', 'lake', 'kayık', 'sandal', 'göl'] },
  { id: 'fishing_boat', src: 'watercraft/boat-fishing-small.glb', file: 'fishing_boat.glb', targetHeight: 1.5, category: 'vehicle', era: 'any', tags: ['boat', 'ship', 'fishing', 'tekne', 'gemi', 'balık'] },
  { id: 'lantern_glb', src: 'fantasy-town/lantern.glb', file: 'lantern_glb.glb', targetHeight: 0.60, category: 'prop', era: 'any', tags: ['lantern', 'lamp', 'night', 'fener', 'lamba', 'gece'] },
  { id: 'village_windmill', src: 'fantasy-town/windmill.glb', file: 'village_windmill.glb', targetHeight: 4.0, category: 'building', era: 'historical', tags: ['windmill', 'village', 'farm', 'değirmen', 'köy'] },
  { id: 'suburban_house', src: 'city-suburban/building-type-a.glb', file: 'suburban_house.glb', targetHeight: 3.4, category: 'building', era: 'modern', tags: ['house', 'home', 'building', 'ev', 'bina', 'mahalle'] },
  { id: 'chair_wood', src: 'furniture/chair.glb', file: 'chair_wood.glb', targetHeight: 0.95, category: 'furniture', era: 'any', tags: ['chair', 'seat', 'furniture', 'sandalye', 'mobilya'] },
  { id: 'desk_office', src: 'furniture/desk.glb', file: 'desk_office.glb', targetHeight: 0.85, category: 'furniture', era: 'modern', tags: ['desk', 'table', 'office', 'study', 'masa', 'ofis'] },
  { id: 'sofa_lounge', src: 'furniture/loungeSofa.glb', file: 'sofa_lounge.glb', targetHeight: 0.90, category: 'furniture', era: 'modern', tags: ['sofa', 'couch', 'living', 'koltuk', 'salon', 'kanepe'] },
  { id: 'sports_car', src: 'car/sedan-sports.glb', file: 'sports_car.glb', targetHeight: 1.40, category: 'vehicle', era: 'modern', tags: ['car', 'sports', 'luxury', 'sedan', 'araba', 'otomobil'] },
  { id: 'suv_luxury', src: 'car/suv-luxury.glb', file: 'suv_luxury.glb', targetHeight: 1.72, category: 'vehicle', era: 'modern', tags: ['suv', 'luxury', 'car', 'vehicle', 'cip', 'lüks', 'araba'] },
  { id: 'food_bowl', src: 'food/bowl-soup.glb', file: 'food_bowl.glb', targetHeight: 0.34, category: 'prop', era: 'any', tags: ['bowl', 'soup', 'food', 'yogurt', 'kase', 'çorba', 'yoğurt'] },
  { id: 'castle_gate', src: 'castle/gate.glb', file: 'castle_gate.glb', targetHeight: 3.5, category: 'building', era: 'historical', tags: ['castle', 'gate', 'history', 'medieval', 'kale', 'kapı', 'tarih'] },
  { id: 'space_cargo', src: 'space/craft_cargoA.glb', file: 'space_cargo.glb', targetHeight: 1.85, category: 'vehicle', era: 'scifi', tags: ['space', 'craft', 'spaceship', 'cosmos', 'uzay', 'gemi', 'roket'] }
];

function isValidGlbBuffer(buf) {
  return Buffer.isBuffer(buf)
    && buf.length > 100
    && buf.length <= MAX_BYTES
    && buf.subarray(0, 4).toString('ascii') === 'glTF';
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const manifestModels = [];
  let downloaded = 0;

  for (const item of PACK_ITEMS) {
    const dest = path.join(OUT_DIR, item.file);
    const url = `${RAW_BASE}/${item.src}`;
    try {
      if (fs.existsSync(dest)) {
        const existing = fs.readFileSync(dest);
        if (isValidGlbBuffer(existing)) {
          manifestModels.push({
            id: item.id,
            file: item.file,
            targetHeight: item.targetHeight,
            category: item.category,
            era: item.era,
            tags: item.tags,
            license: 'CC0-1.0',
            source: url
          });
          console.log(`[glb-pack] cached ${item.file} (${existing.length} bytes)`);
          continue;
        }
      }
      const res = await fetch(url, {
        headers: { 'User-Agent': 'viral-atolyesi-glb-pack/1.0' },
        signal: AbortSignal.timeout(20000)
      });
      if (!res.ok) {
        console.warn(`[glb-pack] SKIP ${item.file}: HTTP ${res.status} (${url})`);
        continue;
      }
      const buf = Buffer.from(await res.arrayBuffer());
      if (!isValidGlbBuffer(buf)) {
        console.warn(`[glb-pack] SKIP ${item.file}: invalid glTF binary header or too large (${buf.length} bytes)`);
        continue;
      }
      fs.writeFileSync(dest, buf);
      downloaded += 1;
      manifestModels.push({
        id: item.id,
        file: item.file,
        targetHeight: item.targetHeight,
        category: item.category,
        era: item.era,
        tags: item.tags,
        license: 'CC0-1.0',
        source: url
      });
      console.log(`[glb-pack] OK ${item.file} (${Math.round(buf.length / 1024)} KB)`);
    } catch (err) {
      console.warn(`[glb-pack] ERR ${item.file}: ${String((err && err.message) || err)}`);
    }
  }

  const manifest = {
    version: 2,
    license: 'CC0',
    notes: 'Auto-populated starter pack of lightweight CC0-1.0 low-poly .glb assets (Kenney.nl via shorepine/kenney) for all 6 visual styles.',
    models: manifestModels
  };
  fs.writeFileSync(path.join(OUT_DIR, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');
  console.log(`[glb-pack] DONE: ${manifestModels.length}/${PACK_ITEMS.length} valid CC0 GLBs ready (${downloaded} newly downloaded).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
