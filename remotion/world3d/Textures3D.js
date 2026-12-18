import * as THREE from 'three';

const textureCache = new Map();

function makeCanvas(w, h) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function finalizeTexture(canvas, key, repeatX = 1, repeatY = 1) {
  if (!canvas) return null;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  textureCache.set(key, tex);
  return tex;
}

export function getWoodPlankTexture(baseColor = '#8B5E3C', lineColor = '#5C3A21', repeatX = 4, repeatY = 4) {
  const key = `wood:${baseColor}:${lineColor}:${repeatX}:${repeatY}`;
  if (textureCache.has(key)) return textureCache.get(key);
  const c = makeCanvas(512, 512);
  if (!c) return null;
  const ctx = c.getContext('2d');
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 512, 512);

  const plankH = 64;
  for (let row = 0; row < 8; row++) {
    const y = row * plankH;
    const toneShift = (row % 3 === 0) ? 'rgba(255,255,255,0.04)' : (row % 2 === 0 ? 'rgba(0,0,0,0.05)' : 'rgba(255,240,220,0.03)');
    ctx.fillStyle = toneShift;
    ctx.fillRect(0, y, 512, plankH);

    // Subtle wood grain waves
    ctx.strokeStyle = 'rgba(0,0,0,0.06)';
    ctx.lineWidth = 2;
    for (let g = 0; g < 3; g++) {
      ctx.beginPath();
      const gy = y + 14 + g * 18;
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(160, gy + (g % 2 ? 4 : -4), 340, gy - (g % 2 ? 4 : -4), 512, gy);
      ctx.stroke();
    }

    ctx.fillStyle = lineColor;
    ctx.fillRect(0, y + plankH - 3, 512, 3);
    const offset = (row % 2) * 256 + 128;
    ctx.fillRect(offset % 512, y, 3, plankH);
  }
  return finalizeTexture(c, key, repeatX, repeatY);
}

export function getTileFloorTexture(baseColor = '#1E293B', groutColor = '#0F172A', repeatX = 6, repeatY = 6) {
  const key = `tile:${baseColor}:${groutColor}:${repeatX}:${repeatY}`;
  if (textureCache.has(key)) return textureCache.get(key);
  const c = makeCanvas(512, 512);
  if (!c) return null;
  const ctx = c.getContext('2d');
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle checkerboard tonal variation
  ctx.fillStyle = 'rgba(255,255,255,0.035)';
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillRect(256, 256, 256, 256);

  // Grout lines
  ctx.fillStyle = groutColor;
  ctx.fillRect(0, 0, 512, 6);
  ctx.fillRect(0, 254, 512, 5);
  ctx.fillRect(0, 0, 6, 512);
  ctx.fillRect(254, 0, 5, 512);
  return finalizeTexture(c, key, repeatX, repeatY);
}

export function getBrickWallTexture(brickColor = '#B91C1C', mortarColor = '#E2E8F0', repeatX = 2, repeatY = 2) {
  const key = `brick:${brickColor}:${mortarColor}:${repeatX}:${repeatY}`;
  if (textureCache.has(key)) return textureCache.get(key);
  const c = makeCanvas(512, 512);
  if (!c) return null;
  const ctx = c.getContext('2d');
  ctx.fillStyle = mortarColor;
  ctx.fillRect(0, 0, 512, 512);

  const rows = 8;
  const cols = 4;
  const bh = 512 / rows;
  const bw = 512 / cols;
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (bw * 0.5);
    for (let col = -1; col <= cols; col++) {
      const x = col * bw + offset;
      const y = r * bh;
      ctx.fillStyle = brickColor;
      ctx.fillRect(x + 4, y + 4, bw - 8, bh - 8);
      if ((r + col) % 3 === 0) {
        ctx.fillStyle = 'rgba(0,0,0,0.12)';
        ctx.fillRect(x + 4, y + 4, bw - 8, bh - 8);
      } else if ((r + col) % 2 === 0) {
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        ctx.fillRect(x + 4, y + 4, bw - 8, 8);
      }
    }
  }
  return finalizeTexture(c, key, repeatX, repeatY);
}

export function getSkyscraperWindowsTexture(wallColor = '#1E293B', litColor = '#FDE68A', repeatX = 2, repeatY = 5) {
  const key = `facade:${wallColor}:${litColor}:${repeatX}:${repeatY}`;
  if (textureCache.has(key)) return textureCache.get(key);
  const c = makeCanvas(256, 512);
  if (!c) return null;
  const ctx = c.getContext('2d');
  ctx.fillStyle = wallColor;
  ctx.fillRect(0, 0, 256, 512);

  const cols = 4;
  const rows = 10;
  const padX = 14;
  const padY = 12;
  const ww = (256 - padX * (cols + 1)) / cols;
  const wh = (512 - padY * (rows + 1)) / rows;
  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const seed = (r * 17 + col * 31) % 7;
      ctx.fillStyle = seed < 3 ? litColor : (seed < 5 ? '#38BDF8' : '#0F172A');
      if (seed >= 5) ctx.globalAlpha = 0.85;
      else if (seed < 3) ctx.globalAlpha = 0.92;
      else ctx.globalAlpha = 0.45;
      ctx.fillRect(padX + col * (ww + padX), padY + r * (wh + padY), ww, wh);
      ctx.globalAlpha = 1;
    }
  }
  return finalizeTexture(c, key, repeatX, repeatY);
}

export function getScreenDisplayTexture({
  badge = 'STUDIO',
  title = 'KEY INSIGHT',
  subtitle = '',
  bgColor = '#0F172A',
  accentColor = '#FACC15'
} = {}) {
  const key = `screen:${badge}:${title}:${subtitle}:${bgColor}:${accentColor}`;
  if (textureCache.has(key)) return textureCache.get(key);
  const c = makeCanvas(768, 448);
  if (!c) return null;
  const ctx = c.getContext('2d');

  // Rich radial-gradient dark studio display
  const grad = ctx.createLinearGradient(0, 0, 768, 448);
  grad.addColorStop(0, bgColor);
  grad.addColorStop(1, '#1E293B');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 768, 448);

  // Subtle decorative grid
  ctx.strokeStyle = 'rgba(148,163,184,0.12)';
  ctx.lineWidth = 2;
  for (let x = 64; x < 768; x += 64) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 448); ctx.stroke();
  }
  for (let y = 64; y < 448; y += 64) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(768, y); ctx.stroke();
  }

  // Outer accent border
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 10;
  ctx.strokeRect(14, 14, 740, 420);

  // Badge pill
  if (badge) {
    ctx.fillStyle = accentColor;
    ctx.beginPath();
    ctx.roundRect(244, 46, 280, 48, 24);
    ctx.fill();
    ctx.fillStyle = '#0F172A';
    ctx.font = '900 24px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(badge).slice(0, 22).toUpperCase(), 384, 71);
  }

  // Main title (wrapped if long)
  ctx.fillStyle = '#F8FAFC';
  ctx.font = '900 54px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const words = String(title || '').split(/\s+/).filter(Boolean);
  const lines = [];
  let cur = '';
  for (const w of words) {
    const nxt = cur ? `${cur} ${w}` : w;
    if (nxt.length > 18 && cur) {
      lines.push(cur);
      cur = w;
    } else {
      cur = nxt;
    }
  }
  if (cur) lines.push(cur);
  const startY = lines.length > 1 ? 185 : 215;
  lines.slice(0, 2).forEach((ln, idx) => {
    ctx.fillText(ln, 384, startY + idx * 66);
  });

  if (subtitle) {
    ctx.fillStyle = '#CBD5E1';
    ctx.font = '700 30px "Segoe UI", Arial, sans-serif';
    ctx.fillText(String(subtitle).slice(0, 40), 384, 345);
  }

  const tex = finalizeTexture(c, key, 1, 1);
  if (tex) {
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
  }
  return tex;
}
