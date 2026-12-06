'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const { FIXED_SUBTITLE_ANCHOR, FREEFORM_SAFE_BOUNDS } = require(path.join(ROOT, 'remotion-renderer'));

function extractExportedObject(source, exportName) {
  const re = new RegExp(`export\\s+const\\s+${exportName}\\s*=\\s*Object\\.freeze\\((\\{[\\s\\S]*?\\n\\})\\);`);
  const match = source.match(re);
  assert.ok(match, `${exportName} export must exist in InstantVisualScene.jsx`);
  // Strip inner Object.freeze(...) wrappers and evaluate as pure object literal
  const cleaned = match[1].replace(/Object\.freeze\(/g, '(');
  return Function(`"use strict"; return (${cleaned});`)();
}

test('V2 mobile-scale stage, narrator character, and all 7 spatial zones are enlarged and strictly within safe bounds', () => {
  const ivJsx = fs.readFileSync(path.join(ROOT, 'remotion', 'InstantVisualScene.jsx'), 'utf8');
  const stage = extractExportedObject(ivJsx, 'STAGE_CANVAS_BOUNDS');
  const charBounds = extractExportedObject(ivJsx, 'CHARACTER_GUIDE_BOUNDS');
  const zones = extractExportedObject(ivJsx, 'SPATIAL_ZONE_RECTS');

  // Stage canvas strictly respects right (>=120px => xMax<=960) and full vertical subtitle (yMax < 1445) safe areas
  assert.ok(stage.left >= 48, `stage.left (${stage.left}) must keep safe left margin`);
  assert.ok(stage.left + stage.width <= FREEFORM_SAFE_BOUNDS.xMax, `stage right (${stage.left + stage.width}) must stay <= ${FREEFORM_SAFE_BOUNDS.xMax}`);
  assert.ok(stage.top + stage.height < FIXED_SUBTITLE_ANCHOR.yMin, `stage bottom (${stage.top + stage.height}) must stay strictly above subtitle (${FIXED_SUBTITLE_ANCHOR.yMin})`);
  assert.ok(stage.height >= 1300, 'stage height must utilize full upper + middle + lower vertical phone canvas (>=1300px)');
  assert.ok(1920 - FIXED_SUBTITLE_ANCHOR.yMax >= 240 && 1920 - FIXED_SUBTITLE_ANCHOR.yMax <= 300, 'bottom margin stays compact (240..300px) so bottom 35% is never empty');

  // Character guide must be noticeably enlarged for mobile (>=440x500) in lower half without clipping or hitting subtitles
  for (const [side, rect] of Object.entries(charBounds)) {
    assert.ok(rect.width >= 440, `character ${side} width (${rect.width}) must be mobile-sized >= 440`);
    assert.ok(rect.height >= 500, `character ${side} height (${rect.height}) must be mobile-sized >= 500`);
    const absLeft = stage.left + rect.left;
    const absRight = absLeft + rect.width;
    const absTop = stage.top + rect.top;
    const absBottom = absTop + rect.height;
    assert.ok(absLeft >= 48, `character ${side} left (${absLeft}) must not clip`);
    assert.ok(absRight <= FREEFORM_SAFE_BOUNDS.xMax, `character ${side} right (${absRight}) must stay <= ${FREEFORM_SAFE_BOUNDS.xMax}`);
    assert.ok(absBottom <= FIXED_SUBTITLE_ANCHOR.yMin - 20, `character ${side} bottom (${absBottom}) must stay >=20px above subtitle (${FIXED_SUBTITLE_ANCHOR.yMin})`);
  }

  // All 7 spatial zones must be enlarged for phone readability AND stay inside safe frame even under 1.05x active scale
  const zoneKeys = ['upper_left', 'upper_right', 'mid_left', 'mid_right', 'center_hero', 'lower_center', 'full_span'];
  for (const key of zoneKeys) {
    const r = zones[key];
    assert.ok(r, `zone ${key} must exist`);
    assert.ok(r.width >= 435, `zone ${key} width (${r.width}) must be enlarged >= 435 for mobile`);
    assert.ok(r.height >= 445, `zone ${key} height (${r.height}) must be enlarged >= 445 for mobile`);

    const scalePadX = r.width * 0.025; // half of 5% active scale boost
    const scalePadY = r.height * 0.025;
    const absLeft = stage.left + r.left - scalePadX;
    const absRight = stage.left + r.left + r.width + scalePadX;
    const absTop = stage.top + r.top - scalePadY;
    const absBottom = stage.top + r.top + r.height + scalePadY;

    assert.ok(absLeft >= 36, `zone ${key} scaled left (${absLeft.toFixed(1)}) must not clip frame`);
    assert.ok(absRight <= FREEFORM_SAFE_BOUNDS.xMax, `zone ${key} scaled right (${absRight.toFixed(1)}) must stay <= ${FREEFORM_SAFE_BOUNDS.xMax} (Reels/Shorts right safe zone)`);
    assert.ok(absTop >= 88, `zone ${key} scaled top (${absTop.toFixed(1)}) must stay below top header margin`);
    assert.ok(absBottom <= FIXED_SUBTITLE_ANCHOR.yMin - 20, `zone ${key} scaled bottom (${absBottom.toFixed(1)}) must never overlap subtitle (${FIXED_SUBTITLE_ANCHOR.yMin})`);
  }

  // Zero collision between side-by-side zones AND between narrator character and visual zones
  assert.ok(zones.upper_left.left + zones.upper_left.width < zones.upper_right.left, 'upper_left never overlaps upper_right horizontally');
  assert.ok(zones.mid_left.left + zones.mid_left.width < zones.mid_right.left, 'mid_left never overlaps mid_right horizontally');
  assert.ok(zones.mid_left.top + zones.mid_left.height < charBounds.leftSide.top, 'mid_left never overlaps character');
  assert.ok(zones.mid_right.top + zones.mid_right.height < charBounds.rightSide.top, 'mid_right never overlaps character');
  assert.ok(zones.center_hero.top + zones.center_hero.height < charBounds.leftSide.top, 'center_hero never overlaps character');
  assert.ok(zones.full_span.top + zones.full_span.height < charBounds.leftSide.top, 'full_span never overlaps character');
  assert.ok(charBounds.leftSide.left + charBounds.leftSide.width < zones.lower_center.left, 'leftSide character never overlaps lower_center visual');

  // Hero & full_span zones are genuinely large for solo / centerpiece mobile visuals
  assert.ok(zones.center_hero.width >= 840 && zones.center_hero.height >= 700, 'center_hero must fill phone center generously');
  assert.ok(zones.full_span.width >= 850 && zones.full_span.height >= 700, 'full_span must fill phone stage generously');
});

test('SVG motifs use tight mobile viewBox crops so brain, scale, lungs, shield, clock, and moon render large without empty padding', () => {
  const vecJsx = fs.readFileSync(path.join(ROOT, 'remotion', 'VectorIllustrations.jsx'), 'utf8');
  assert.ok(vecJsx.includes('viewBox="58 34 264 226"'), 'BrainSignalSvg uses tight mobile viewBox');
  assert.ok(vecJsx.includes('viewBox="56 36 308 224"'), 'ScaleBalanceSvg uses tight mobile viewBox');
  assert.ok(vecJsx.includes('viewBox="74 18 272 246"'), 'BreathLungsSvg uses tight mobile viewBox');
  assert.ok(vecJsx.includes('viewBox="24 22 332 216"'), 'ShieldProtectSvg uses tight mobile viewBox');
  assert.ok(vecJsx.includes('viewBox="86 26 208 208"'), 'ClockSvg uses tight square mobile viewBox');
  assert.ok(vecJsx.includes('viewBox="86 38 274 196"'), 'SleepMoonSvg uses tight mobile viewBox');
  assert.ok(vecJsx.includes('viewBox="28 8 344 294"'), 'CharacterSvg uses tight mobile viewBox');
});

test('V2 uses bold mobile-readable causal arrows, relation badges, callout pills, and synchronized solo hero placement', () => {
  const ivJsx = fs.readFileSync(path.join(ROOT, 'remotion', 'InstantVisualScene.jsx'), 'utf8');

  assert.ok(ivJsx.includes('strokeWidth="7.5"'), 'PersistentCausalArrow uses bold 7.5px stroke for phone screens');
  assert.ok(ivJsx.includes('const headLen = 24;'), 'PersistentCausalArrow uses large 24px arrowhead');
  assert.ok(ivJsx.includes('r="9.5"'), 'PersistentCausalArrow pulse dot is enlarged for phone visibility');
  assert.ok(ivJsx.includes('fontSize="19"'), 'Relation badge label is readable 19px bold text');
  assert.ok(ivJsx.includes('fontSize: 22'), 'Visual callout pill uses readable 22px font size');
  assert.ok(ivJsx.includes('const isSoloStage = persistentNodes.length === 1;'), 'Solo visual syncs sightline and action FX to center_hero');
  assert.ok(ivJsx.includes('SPATIAL_ZONE_RECTS.center_hero'), 'Solo visual expands to center_hero');
});

test('V1 StoryboardVideo enlarges stage panel, dual motifs, flow connector, and cameo dock while preserving subtitle clearance', () => {
  const sbJsx = fs.readFileSync(path.join(ROOT, 'remotion', 'StoryboardVideo.jsx'), 'utf8');

  // Enlarged V1 stage panel (top: 192, height: 965 -> yMax = 1157)
  assert.ok(sbJsx.includes('top: 192,'), 'V1 stage panel starts at y=192');
  assert.ok(sbJsx.includes('height: 965,'), 'V1 stage panel is enlarged to 965px tall');

  // Enlarged dual stage & connectors
  assert.ok(sbJsx.includes("renderDualStage('47%', '47%')"), 'V1 dual stage gives each motif 47% width');
  assert.ok(sbJsx.includes('width="88" height="88"'), 'V1 FlowConnectorArrow is enlarged to 88x88');
  assert.ok(sbJsx.includes('width: 176,') && sbJsx.includes('height: 176,'), 'V1 LiveMetricDock character cameo is enlarged to 176x176');

  // LiveMetricDock sits cleanly between stage panel (1157) and FIXED_SUBTITLE_ANCHOR (1445): 1175 + 230 = 1405 < 1445
  assert.ok(sbJsx.includes('top: 1175,') && sbJsx.includes('height: 230,'), 'V1 LiveMetricDock sits at y=1175..1405 with >=40px gap above subtitles');
  assert.ok(1175 + 230 <= FIXED_SUBTITLE_ANCHOR.yMin - 20, 'V1 dock never overlaps lower fixed subtitle band');
});
