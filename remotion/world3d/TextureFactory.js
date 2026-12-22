import * as THREE from 'three';

/**
 * Pillar 4 — Unified Procedural HTML5 Canvas PBR Texture Factory.
 * Zero external network dependencies, memoized by parameter signature, SRGBColorSpace.
 */
const textureCache = new Map();

function makeCanvas(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return { canvas, ctx: canvas.getContext('2d') };
}

function finalizeTexture(canvas, { repeatX = 1, repeatY = 1 } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  if (repeatX > 1 || repeatY > 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  } else {
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
  }
  tex.needsUpdate = true;
  return tex;
}

export function clearTextureFactoryCache() {
  textureCache.forEach((tex) => {
    try { tex.dispose(); } catch {}
  });
  textureCache.clear();
}

export function getWoodTexture(baseHex = '#8B5E34', grainHex = '#5C3A1D', repeatX = 1, repeatY = 1) {
  const key = `wood_${baseHex}_${grainHex}_${repeatX}_${repeatY}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const { canvas, ctx } = makeCanvas(512, 512);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  const planks = 6;
  const plankH = 512 / planks;
  for (let p = 0; p < planks; p++) {
    const y0 = p * plankH;
    ctx.fillStyle = p % 2 === 0 ? 'rgba(255,235,205,0.06)' : 'rgba(20,10,0,0.08)';
    ctx.fillRect(0, y0, 512, plankH);

    ctx.strokeStyle = grainHex;
    for (let i = 0; i < 16; i++) {
      ctx.globalAlpha = 0.08 + ((i * 37 + p * 17) % 14) / 100;
      ctx.lineWidth = 1.2 + (i % 3);
      ctx.beginPath();
      const gy = y0 + (i / 16) * plankH;
      for (let x = 0; x <= 512; x += 24) {
        const wy = gy + Math.sin(x * 0.025 + p * 1.9 + i) * 3.5;
        if (x === 0) ctx.moveTo(x, wy);
        else ctx.lineTo(x, wy);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 0.30;
    ctx.strokeStyle = '#2B1708';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, y0);
    ctx.lineTo(512, y0);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  const tex = finalizeTexture(canvas, { repeatX, repeatY });
  textureCache.set(key, tex);
  return tex;
}

export function getWaterRippleTexture(baseHex = '#0EA5E9', shimmerHex = '#E0F2FE', repeatX = 2, repeatY = 2) {
  const key = `water_${baseHex}_${shimmerHex}_${repeatX}_${repeatY}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const { canvas, ctx } = makeCanvas(512, 512);
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, baseHex);
  grad.addColorStop(0.5, '#0284C7');
  grad.addColorStop(1, baseHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Soft caustics bands
  for (let i = 0; i < 34; i++) {
    const y = (i / 34) * 512;
    const xStart = (i * 97) % 512;
    const len = 64 + (i % 5) * 34;
    ctx.strokeStyle = shimmerHex;
    ctx.globalAlpha = 0.14 + (i % 4) * 0.06;
    ctx.lineWidth = 2 + (i % 3) * 1.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let dx = 0; dx <= len; dx += 12) {
      const px = xStart + dx;
      const py = y + Math.sin(dx * 0.11 + i) * 5;
      if (dx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  const tex = finalizeTexture(canvas, { repeatX, repeatY });
  textureCache.set(key, tex);
  return tex;
}

export function getGrassShoreTexture(grassHex = '#65A30D', sandHex = '#E7C98A') {
  const key = `grass_shore_${grassHex}_${sandHex}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const { canvas, ctx } = makeCanvas(512, 512);
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, sandHex);
  grad.addColorStop(0.22, '#C8BC74');
  grad.addColorStop(0.36, '#84A82C');
  grad.addColorStop(1, grassHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle grass tufts and pebbles
  for (let i = 0; i < 480; i++) {
    const x = (i * 193) % 512;
    const y = (i * 317) % 512;
    if (y < 110) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(180,150,95,0.38)' : 'rgba(255,248,220,0.32)';
      ctx.beginPath();
      ctx.arc(x, y, 2 + (i % 4), 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = i % 3 === 0 ? 'rgba(54,83,20,0.28)' : 'rgba(163,230,53,0.20)';
      ctx.fillRect(x, y, 3, 7 + (i % 5));
    }
  }

  const tex = finalizeTexture(canvas);
  textureCache.set(key, tex);
  return tex;
}

export function getClayCeramicTexture(baseHex = '#B45309') {
  const key = `clay_${baseHex}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const { canvas, ctx } = makeCanvas(512, 512);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  // Horizontal lathe wheel bands
  for (let y = 0; y < 512; y += 8) {
    ctx.fillStyle = y % 16 === 0 ? 'rgba(255,235,205,0.06)' : 'rgba(60,24,6,0.08)';
    ctx.fillRect(0, y, 512, 4);
  }
  // Traditional geometric Anatolian band
  ctx.strokeStyle = '#FEF3C7';
  ctx.globalAlpha = 0.42;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 148);
  ctx.lineTo(512, 148);
  ctx.moveTo(0, 188);
  ctx.lineTo(512, 188);
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let x = 0; x <= 512; x += 32) {
    ctx.moveTo(x, 168);
    ctx.lineTo(x + 16, 152);
    ctx.lineTo(x + 32, 168);
    ctx.lineTo(x + 16, 184);
    ctx.closePath();
  }
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Fine terracotta speckles
  for (let i = 0; i < 360; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(67,20,7,0.16)' : 'rgba(253,186,116,0.14)';
    ctx.fillRect((i * 149) % 512, (i * 271) % 512, 2, 2);
  }

  const tex = finalizeTexture(canvas);
  textureCache.set(key, tex);
  return tex;
}

export function getPlasterWallTexture(baseHex = '#F5EFE1') {
  const key = `plaster_${baseHex}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const { canvas, ctx } = makeCanvas(512, 512);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 60; i++) {
    const x = (i * 157) % 512;
    const y = (i * 251) % 512;
    const r = 24 + (i % 6) * 14;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(180,150,110,0.06)' : 'rgba(255,255,255,0.09)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = finalizeTexture(canvas);
  textureCache.set(key, tex);
  return tex;
}

export function getStoneWallTexture() {
  const key = 'stone_wall_medieval';
  if (textureCache.has(key)) return textureCache.get(key);

  const { canvas, ctx } = makeCanvas(512, 512);
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 0, 512, 512);

  const rows = 8;
  const rh = 512 / rows;
  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 0 ? 0 : 48;
    for (let x = -48; x < 560; x += 96) {
      const shade = 54 + ((r * 19 + x * 13) % 28);
      ctx.fillStyle = `rgb(${shade}, ${shade + 6}, ${shade + 14})`;
      ctx.fillRect(x + offset + 4, r * rh + 4, 88, rh - 8);
      ctx.strokeStyle = 'rgba(255,255,255,0.07)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + offset + 6, r * rh + 6, 84, rh - 12);
    }
  }
  const tex = finalizeTexture(canvas, { repeatX: 2, repeatY: 2 });
  textureCache.set(key, tex);
  return tex;
}

export function getNotebookPageTexture({ withWriting = true, redLineGlow = false, highlightStep = 10 } = {}) {
  const step = Math.round(Math.max(0, Math.min(10, highlightStep)));
  const key = `nb_${withWriting ? 1 : 0}_${redLineGlow ? 1 : 0}_${step}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const { canvas, ctx } = makeCanvas(640, 820);
  const grad = ctx.createLinearGradient(0, 0, 640, 820);
  grad.addColorStop(0, '#FFFDF7');
  grad.addColorStop(1, '#F5F2E8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 640, 820);

  ctx.strokeStyle = '#93C5FD';
  ctx.lineWidth = 2.2;
  for (let y = 128; y < 780; y += 44) {
    ctx.beginPath();
    ctx.moveTo(28, y);
    ctx.lineTo(612, y);
    ctx.stroke();
  }
  for (const hy of [145, 410, 675]) {
    ctx.fillStyle = '#94A3B8';
    ctx.beginPath();
    ctx.arc(54, hy, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.arc(54, hy, 12, 0, Math.PI * 2);
    ctx.fill();
  }
  if (redLineGlow) {
    ctx.strokeStyle = 'rgba(239,68,68,0.35)';
    ctx.lineWidth = 24;
    ctx.beginPath();
    ctx.moveTo(148, 0);
    ctx.lineTo(148, 820);
    ctx.stroke();
  }
  ctx.strokeStyle = '#DC2626';
  ctx.lineWidth = redLineGlow ? 8 : 6.5;
  ctx.beginPath();
  ctx.moveTo(148, 0);
  ctx.lineTo(148, 820);
  ctx.stroke();

  if (withWriting && step > 0) {
    ctx.strokeStyle = '#1E3A8A';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    for (let li = 0; li < Math.min(11, step); li++) {
      const ly = 117 + li * 44;
      const w = 260 + ((li * 53) % 150);
      ctx.beginPath();
      for (let x = 0; x <= w; x += 12) {
        if ((x > 96 && x < 112) || (x > 218 && x < 234)) {
          ctx.moveTo(172 + x + 12, ly);
          continue;
        }
        const wave = Math.sin(x * 0.28 + li * 2.1) * 5;
        if (x === 0) ctx.moveTo(172 + x, ly + wave);
        else ctx.lineTo(172 + x, ly + wave);
      }
      ctx.stroke();
    }
  }

  const tex = finalizeTexture(canvas);
  textureCache.set(key, tex);
  return tex;
}

export function getParchmentTexture({ chewedEdge = false, withInkLine = false, drawStep = 10, withCalligraphy = true, shieldGlow = false } = {}) {
  const step = Math.round(Math.max(0, Math.min(10, drawStep)));
  const key = `parch_${chewedEdge ? 1 : 0}_${withInkLine ? 1 : 0}_${step}_${withCalligraphy ? 1 : 0}_${shieldGlow ? 1 : 0}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const { canvas, ctx } = makeCanvas(640, 820);
  const grad = ctx.createRadialGradient(320, 410, 60, 320, 410, 560);
  grad.addColorStop(0, '#F6E8C8');
  grad.addColorStop(0.68, '#E6CFA0');
  grad.addColorStop(1, '#C59E63');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 640, 820);

  if (chewedEdge) {
    ctx.fillStyle = '#2B1B10';
    for (const [bx, by, br] of [[0, 120, 46], [0, 210, 62], [0, 290, 42], [0, 440, 72], [0, 530, 54], [640, 180, 40], [640, 370, 58]]) {
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (withCalligraphy) {
    ctx.fillStyle = '#991B1B';
    ctx.fillRect(190, 108, 66, 66);
    ctx.fillStyle = '#FDE68A';
    ctx.font = 'bold 48px Georgia, serif';
    ctx.fillText('A', 206, 158);
    ctx.strokeStyle = '#3B2314';
    ctx.lineWidth = 5;
    for (let li = 0; li < 12; li++) {
      const ly = 128 + li * 48;
      const sx = li < 2 ? 272 : 192;
      ctx.beginPath();
      for (let x = 0; x <= 290; x += 12) {
        const py = ly + Math.sin(x * 0.4 + li) * 4;
        if (x === 0) ctx.moveTo(sx + x, py);
        else ctx.lineTo(sx + x, py);
      }
      ctx.stroke();
    }
  }
  if (withInkLine && step > 0) {
    const endY = 40 + (step / 10) * 740;
    if (shieldGlow) {
      ctx.strokeStyle = 'rgba(250,204,21,0.45)';
      ctx.lineWidth = 26;
      ctx.beginPath();
      ctx.moveTo(152, 40);
      ctx.lineTo(152, endY);
      ctx.stroke();
    }
    ctx.strokeStyle = '#991B1B';
    ctx.lineWidth = 8.5;
    ctx.beginPath();
    ctx.moveTo(152, 40);
    ctx.lineTo(152, endY);
    ctx.stroke();
  }

  const tex = finalizeTexture(canvas);
  textureCache.set(key, tex);
  return tex;
}

export function getBookSpineTexture(bgHex = '#7F1D1D', goldHex = '#F59E0B') {
  const key = `spine_${bgHex}_${goldHex}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const { canvas, ctx } = makeCanvas(160, 512);
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 160, 512);
  ctx.fillStyle = goldHex;
  for (const ry of [54, 72, 168, 344, 440, 458]) {
    ctx.fillRect(8, ry, 144, 8);
  }
  ctx.strokeStyle = goldHex;
  ctx.lineWidth = 4;
  ctx.strokeRect(20, 194, 120, 124);

  const tex = finalizeTexture(canvas);
  textureCache.set(key, tex);
  return tex;
}

export function getChalkboardTexture({ lines = ['1. Margins', '2. Alignment'], formula = 'a + b = c' } = {}) {
  const key = `chalk_${lines.join('|')}_${formula}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const { canvas, ctx } = makeCanvas(640, 320);
  ctx.fillStyle = '#1B4332';
  ctx.fillRect(0, 0, 640, 320);
  ctx.fillStyle = 'rgba(248,250,252,0.88)';
  ctx.font = 'bold 34px Georgia, serif';
  lines.forEach((line, i) => ctx.fillText(String(line || '').slice(0, 22), 48, 92 + i * 64));
  ctx.fillStyle = 'rgba(253,224,71,0.9)';
  ctx.font = '26px Georgia, serif';
  ctx.fillText(String(formula || '').slice(0, 16), 390, 118);

  const tex = finalizeTexture(canvas);
  textureCache.set(key, tex);
  return tex;
}

export function createCustomSignTexture({
  title = '',
  subtitle = '',
  bg = '#0F172A',
  fg = '#F8FAFC',
  accent = '#FACC15'
} = {}) {
  const key = `sign_${title}_${subtitle}_${bg}_${fg}_${accent}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const { canvas, ctx } = makeCanvas(640, 320);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 640, 320);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 10;
  ctx.strokeRect(14, 14, 612, 292);
  ctx.textAlign = 'center';
  ctx.fillStyle = fg;
  ctx.font = 'bold 46px Inter, "Segoe UI", Arial, sans-serif';
  ctx.fillText(String(title || '').slice(0, 26), 320, subtitle ? 148 : 176);
  if (subtitle) {
    ctx.fillStyle = accent;
    ctx.font = '600 28px Inter, "Segoe UI", Arial, sans-serif';
    ctx.fillText(String(subtitle).slice(0, 38), 320, 212);
  }

  const tex = finalizeTexture(canvas);
  textureCache.set(key, tex);
  return tex;
}
