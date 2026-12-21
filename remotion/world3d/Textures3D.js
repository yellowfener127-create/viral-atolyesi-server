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

export function getHexCrystalFloorTexture(baseHex = '#0B1324', glowHex = 'rgba(45, 212, 191, 0.55)', repeatX = 3.5, repeatY = 3.5) {
  const key = `hex_${baseHex}_${glowHex}_${repeatX}_${repeatY}`;
  if (textureCache.has(key)) return textureCache.get(key);
  const c = makeCanvas(512, 512);
  if (!c) return null;
  const ctx = c.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 600; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(56,189,248,0.035)' : 'rgba(167,139,250,0.025)';
    ctx.fillRect((i * 73) % 512, (i * 137) % 512, 3, 3);
  }
  const r = 46;
  const dx = r * 1.5;
  const dy = r * Math.sqrt(3);
  ctx.strokeStyle = glowHex;
  ctx.lineWidth = 2.6;
  for (let row = -1; row < 8; row++) {
    for (let col = -1; col < 9; col++) {
      const cx = col * dx;
      const cy = row * dy + (col % 2 === 0 ? 0 : dy * 0.5);
      ctx.beginPath();
      for (let s = 0; s < 6; s++) {
        const a = (Math.PI / 3) * s;
        const px = cx + Math.cos(a) * (r - 2);
        const py = cy + Math.sin(a) * (r - 2);
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
      grad.addColorStop(0, (row + col) % 3 === 0 ? '#16243D' : '#111C33');
      grad.addColorStop(1, '#0A1221');
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.stroke();
    }
  }
  return finalizeTexture(c, key, repeatX, repeatY);
}

export function getNebulaSkyTexture(topHex = '#07061A', midHex = '#2B1554', botHex = '#091B2C') {
  const key = `nebula_${topHex}_${midHex}_${botHex}`;
  if (textureCache.has(key)) return textureCache.get(key);
  const c = makeCanvas(1024, 512);
  if (!c) return null;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0.0, topHex);
  g.addColorStop(0.32, '#170E3A');
  g.addColorStop(0.58, midHex);
  g.addColorStop(0.78, '#164E63');
  g.addColorStop(1.0, botHex);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1024, 512);
  const clouds = [
    { x: 260, y: 185, r: 220, col: 'rgba(192, 132, 252, 0.24)' },
    { x: 640, y: 165, r: 240, col: 'rgba(45, 212, 191, 0.20)' },
    { x: 510, y: 260, r: 280, col: 'rgba(232, 121, 249, 0.16)' },
    { x: 840, y: 220, r: 210, col: 'rgba(96, 165, 250, 0.18)' },
    { x: 140, y: 250, r: 190, col: 'rgba(56, 189, 248, 0.16)' }
  ];
  clouds.forEach((cl) => {
    const cg = ctx.createRadialGradient(cl.x, cl.y, 10, cl.x, cl.y, cl.r);
    cg.addColorStop(0, cl.col);
    cg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = cg;
    ctx.fillRect(0, 0, 1024, 512);
  });
  let seed = 1337;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  for (let i = 0; i < 650; i++) {
    const sx = rnd() * 1024;
    const sy = rnd() * 390;
    const sr = rnd() < 0.08 ? 2.1 : (rnd() < 0.3 ? 1.3 : 0.8);
    const alpha = 0.4 + rnd() * 0.6;
    ctx.fillStyle = rnd() < 0.2 ? `rgba(165, 243, 252, ${alpha})` : (rnd() < 0.35 ? `rgba(253, 230, 138, ${alpha})` : `rgba(255,255,255,${alpha})`);
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = finalizeTexture(c, key, 1, 1);
  if (tex) {
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
  }
  return tex;
}

export function getEarthDetailedTexture() {
  const key = 'earth_detailed_v1';
  if (textureCache.has(key)) return textureCache.get(key);
  const c = makeCanvas(512, 256);
  if (!c) return null;
  const ctx = c.getContext('2d');
  const og = ctx.createLinearGradient(0, 0, 0, 256);
  og.addColorStop(0, '#0284C7');
  og.addColorStop(0.5, '#0369A1');
  og.addColorStop(1, '#075985');
  ctx.fillStyle = og;
  ctx.fillRect(0, 0, 512, 256);
  ctx.fillStyle = '#10B981';
  const blobs = [
    [118, 86, 42, 34, -0.25], [148, 128, 18, 22, 0.3], [160, 166, 26, 42, 0.2],
    [272, 78, 34, 20, 0.08], [278, 134, 34, 44, 0.05], [296, 178, 20, 22, -0.15],
    [358, 82, 68, 36, 0.06], [386, 122, 32, 22, -0.2], [412, 168, 26, 16, 0.15]
  ];
  blobs.forEach(([x, y, rx, ry, rot]) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(253, 224, 71, 0.28)';
    ctx.beginPath();
    ctx.ellipse(-rx * 0.12, -ry * 0.1, rx * 0.48, ry * 0.38, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#10B981';
    ctx.restore();
  });
  ctx.fillStyle = '#FDE047';
  [[132, 82], [116, 94], [268, 76], [282, 78], [292, 122], [352, 88], [392, 96], [406, 86], [166, 152]].forEach(([cx, cy]) => {
    ctx.beginPath();
    ctx.arc(cx, cy, 2.2, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.fillStyle = '#E0F2FE';
  ctx.fillRect(0, 0, 512, 18);
  ctx.fillRect(0, 238, 512, 18);
  const tex = finalizeTexture(c, key, 1, 1);
  if (tex) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
  }
  return tex;
}

export function getEarthCloudsTexture() {
  const key = 'earth_clouds_v1';
  if (textureCache.has(key)) return textureCache.get(key);
  const c = makeCanvas(512, 256);
  if (!c) return null;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 512, 256);
  const bands = [
    [60, 72, 62, 14], [190, 96, 74, 16], [340, 68, 68, 13], [440, 118, 58, 14],
    [110, 156, 78, 16], [260, 142, 66, 15], [390, 178, 72, 14], [160, 204, 62, 12]
  ];
  bands.forEach(([x, y, rx, ry]) => {
    const cg = ctx.createRadialGradient(x, y, 4, x, y, rx);
    cg.addColorStop(0, 'rgba(255,255,255,0.72)');
    cg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0.08, 0, Math.PI * 2);
    ctx.fill();
  });
  const tex = finalizeTexture(c, key, 1, 1);
  if (tex) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
  }
  return tex;
}

export function getAlienScrollTexture(title = 'STAR CHART') {
  const key = `scroll_${title}`;
  if (textureCache.has(key)) return textureCache.get(key);
  const c = makeCanvas(512, 256);
  if (!c) return null;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0B172A';
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = 'rgba(94,234,212,0.7)';
  ctx.lineWidth = 4;
  ctx.strokeRect(12, 12, 488, 232);
  ctx.strokeStyle = 'rgba(56,189,248,0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(256, 138, 68, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(256, 138, 42, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#5EEAD4';
  ctx.font = '800 22px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(title).slice(0, 24).toUpperCase(), 256, 46);
  ctx.fillStyle = '#FDE047';
  [[256, 138], [218, 118], [296, 152], [242, 174], [308, 108]].forEach(([px, py]) => {
    ctx.beginPath();
    ctx.arc(px, py, 4.5, 0, Math.PI * 2);
    ctx.fill();
  });
  const tex = finalizeTexture(c, key, 1, 1);
  if (tex) {
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
  }
  return tex;
}

export function getCarvedObsidianTexture() {
  const key = 'carved_obsidian_v1';
  if (textureCache.has(key)) return textureCache.get(key);
  const c = makeCanvas(512, 512);
  if (!c) return null;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 64) {
    ctx.strokeStyle = 'rgba(56,189,248,0.18)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
    for (let x = (y % 128 === 0 ? 0 : 64); x < 512; x += 128) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 64);
      ctx.stroke();
    }
  }
  ctx.strokeStyle = 'rgba(250,204,21,0.14)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(24, 24, 464, 464);
  return finalizeTexture(c, key, 2, 2);
}

/**
 * Modern yüksek çözünürlüklü dikey akıllı telefon bildirim/arayüz dokusu (512x820).
 * Tüm senaryo temalarını destekler (ASLA sabit "+$5,000,000" yazısı sızdırmaz!).
 */
export function getPhoneNotificationTexture({
  theme = 'generic',
  badge = '',
  title = '',
  subtitle = '',
  timeLabel = '09:41',
  accentColor = '#38BDF8',
  pulsePhase = 0
} = {}) {
  const safeTheme = String(theme || 'generic').toLowerCase();
  const safeBadge = String(badge || '').slice(0, 22).toUpperCase();
  const safeTitle = String(title || '').slice(0, 34);
  const safeSub = String(subtitle || '').slice(0, 56);
  const safeTime = String(timeLabel || '09:41').slice(0, 8);
  const key = `phone_ui_${safeTheme}_${safeBadge}_${safeTitle}_${safeSub}_${safeTime}_${accentColor}`;
  if (textureCache.has(key)) return textureCache.get(key);
  const c = makeCanvas(512, 820);
  if (!c) return null;
  const ctx = c.getContext('2d');

  // Tema renk paletleri
  const THEME = {
    bank_deposit: { bgTop: '#052E16', bgBot: '#0B1120', card: '#064E3B', accent: '#10B981', pill: '#34D399', icon: 'bank' },
    security_alert: { bgTop: '#450A0A', bgBot: '#090D16', card: '#7F1D1D', accent: '#EF4444', pill: '#F87171', icon: 'shield' },
    incoming_call: { bgTop: '#0F172A', bgBot: '#020617', card: '#1E293B', accent: '#22C55E', pill: '#38BDF8', icon: 'call' },
    message: { bgTop: '#0C4A6E', bgBot: '#090D16', card: '#1E3A8A', accent: '#3B82F6', pill: '#60A5FA', icon: 'msg' },
    app_refresh: { bgTop: '#082F49', bgBot: '#090D16', card: '#0F172A', accent: '#0EA5E9', pill: '#38BDF8', icon: 'refresh' },
    generic: { bgTop: '#1E1B4B', bgBot: '#090D16', card: '#1E293B', accent: accentColor || '#6366F1', pill: '#A5B4FC', icon: 'bell' }
  };
  const pal = THEME[safeTheme] || THEME.generic;

  // Arka plan gradyan
  const grad = ctx.createLinearGradient(0, 0, 0, 820);
  grad.addColorStop(0, pal.bgTop);
  grad.addColorStop(1, pal.bgBot);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 820);

  // Dış ince parlak çerçeve
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = safeTheme === 'security_alert' ? 14 : 8;
  ctx.beginPath();
  ctx.roundRect(8, 8, 496, 804, 42);
  ctx.stroke();

  // Üst durum çubuğu (Saat + Sinyal + Wi-Fi + Pil)
  ctx.fillStyle = '#F8FAFC';
  ctx.font = '800 28px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(safeTime, 38, 48);

  // Dynamic Island / Çentik
  ctx.fillStyle = '#020617';
  ctx.beginPath();
  ctx.roundRect(184, 26, 144, 38, 19);
  ctx.fill();

  // Sinyal çubukları & Pil
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = '#F8FAFC';
    const bh = 8 + i * 5;
    ctx.fillRect(382 + i * 10, 56 - bh, 6, bh);
  }
  ctx.strokeStyle = '#F8FAFC';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(432, 36, 44, 22, 5);
  ctx.stroke();
  ctx.fillStyle = safeTheme === 'security_alert' ? '#EF4444' : '#22C55E';
  ctx.fillRect(437, 41, 30, 12);

  // Büyük saat göstergesi (kilit ekranı estetiği)
  ctx.fillStyle = 'rgba(248, 250, 252, 0.92)';
  ctx.font = '900 72px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(safeTime, 256, 152);

  const wrapLines = (txt, maxChars) => {
    const ws = String(txt || '').split(/\s+/).filter(Boolean);
    const out = [];
    let cur = '';
    for (const w of ws) {
      const nxt = cur ? `${cur} ${w}` : w;
      if (nxt.length > maxChars && cur) { out.push(cur); cur = w; }
      else cur = nxt;
    }
    if (cur) out.push(cur);
    return out;
  };

  if (safeTheme === 'incoming_call') {
    // Arayan profil dairesi + halka
    const pulseR = 92 + Math.sin(pulsePhase) * 6;
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(256, 336, pulseR + 22, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(256, 336, 76, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#CBD5E1';
    ctx.beginPath();
    ctx.arc(256, 314, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(256, 376, 40, Math.PI, 0);
    ctx.fill();

    ctx.fillStyle = '#F8FAFC';
    ctx.font = '900 42px "Segoe UI", Arial, sans-serif';
    wrapLines(safeTitle || 'ARAMA', 15).slice(0, 2).forEach((ln, i) => {
      ctx.fillText(ln, 256, 476 + i * 48);
    });
    ctx.fillStyle = '#38BDF8';
    ctx.font = '700 28px "Segoe UI", Arial, sans-serif';
    ctx.fillText(safeSub || 'GELEN ARAMA...', 256, 566);

    // Red & Green Call Buttons
    ctx.fillStyle = '#DC2626';
    ctx.beginPath();
    ctx.arc(152, 690, 48, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#22C55E';
    ctx.beginPath();
    ctx.arc(360, 690, 48, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 32px Arial, sans-serif';
    ctx.fillText('✕', 152, 692);
    ctx.fillText('✓', 360, 692);
  } else {
    // Ana bildirim kartı
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.beginPath();
    ctx.roundRect(30, 248, 452, 396, 34);
    ctx.fill();
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = 4;
    ctx.stroke();

    // Kart içi ikon dairesi
    ctx.fillStyle = pal.card;
    ctx.beginPath();
    ctx.arc(256, 326, 48, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = pal.pill;
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 44px "Segoe UI", Arial, sans-serif';
    const glyph = safeTheme === 'security_alert' ? '!'
      : safeTheme === 'bank_deposit' ? '✓'
        : safeTheme === 'app_refresh' ? '↻'
          : safeTheme === 'message' ? '✉' : '•';
    ctx.fillText(glyph, 256, 329);

    // Badge pill
    if (safeBadge) {
      ctx.fillStyle = pal.accent;
      ctx.beginPath();
      ctx.roundRect(98, 396, 316, 42, 21);
      ctx.fill();
      ctx.fillStyle = safeTheme === 'security_alert' ? '#FFFFFF' : '#052E16';
      ctx.font = '900 22px "Segoe UI", Arial, sans-serif';
      ctx.fillText(safeBadge, 256, 418);
    }

    // Ana başlık (tutar veya uyarı metni)
    ctx.fillStyle = '#F8FAFC';
    const tLines = wrapLines(safeTitle || safeBadge || 'BİLDİRİM', 14).slice(0, 2);
    ctx.font = tLines[0] && tLines[0].length <= 10 ? '900 54px "Segoe UI", Arial, sans-serif' : '900 40px "Segoe UI", Arial, sans-serif';
    tLines.forEach((ln, i) => {
      ctx.fillText(ln, 256, (tLines.length > 1 ? 478 : 498) + i * 52);
    });

    // Alt açıklama
    if (safeSub) {
      ctx.fillStyle = '#CBD5E1';
      ctx.font = '700 25px "Segoe UI", Arial, sans-serif';
      wrapLines(safeSub, 24).slice(0, 2).forEach((ln, i) => {
        ctx.fillText(ln, 256, 582 + i * 32);
      });
    }

    // Alt ana ekran çizgisi
    ctx.fillStyle = 'rgba(248, 250, 252, 0.48)';
    ctx.beginPath();
    ctx.roundRect(174, 780, 164, 9, 5);
    ctx.fill();
  }

  const tex = finalizeTexture(c, key, 1, 1);
  if (tex) {
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
  }
  return tex;
}
