import React from 'react';
import { interpolate } from 'remotion';
import { StudioBackdrop25D, CastShadow } from './Studio25DKit.jsx';

const INK = '#1E1816';
export const GROUND_Y = 1560;

export const ENVIRONMENT_IDS = [
  'studio_stage',
  'stormy_skyline',
  'cozy_living_room',
  'sunny_street_facade',
  'bedroom_night',
  'anatomy_tunnel',
  'science_lab',
  'historic_workshop',
  'cafe_interior',
  'ocean_abyss',
  'space_cosmos',
  'office_boardroom',
  'forest_nature',
  'rooftop_sunset',
  'classroom_hall',
  'split_comparison_stage'
];

export const WEATHER_FX_IDS = [
  'none',
  'floating_dust',
  'lightning_storm',
  'rain_heavy',
  'sunbeams_warm',
  'bubbles_underwater',
  'sneeze_droplets',
  'sparks_electric',
  'stars_nebula',
  'zzz_sleep',
  'confetti',
  'money_rain'
];

const DEFAULT_PALETTE = {
  wall: '#5B4B9E',
  panel: '#6E5DB5',
  upperBg: '#E6E2F2',
  floor: '#322C58',
  floorLine: '#4C4482',
  accent: '#FACC15',
  secondary: '#38BDF8'
};

function pCol(palette, key) {
  return (palette && palette[key]) || DEFAULT_PALETTE[key];
}

const PerspectiveFloorLines = ({ groundY = GROUND_Y, color = '#1E1816', opacity = 0.22 }) => (
  <g pointerEvents="none">
    {[0.25, 0.58].map((r, i) => {
      const yLine = groundY + (2000 - groundY) * r;
      return <line key={`fh${i}`} x1="-220" y1={yLine} x2="1300" y2={yLine} stroke={color} strokeWidth="3.2" opacity={opacity} />;
    })}
    {[-80, 180, 440, 700, 960, 1180].map((xTop, i) => {
      const xBot = 540 + (xTop - 540) * 1.65;
      return <line key={`fv${i}`} x1={xTop} y1={groundY} x2={xBot} y2="2120" stroke={color} strokeWidth="3.2" opacity={opacity * 0.9} />;
    })}
  </g>
);

/* -------------------------------------------------------------------------- */
/*  Hava & Atmosfer Efekt Katmanı (Yıldırım, Yağmur, Güneş Huzmesi, Damlacık)  */
/* -------------------------------------------------------------------------- */
export const WeatherOverlayFx = ({ weatherFx = 'floating_dust', t = 0, flashAlpha = 0 }) => {
  const mode = String(weatherFx || 'floating_dust').toLowerCase();
  if (mode === 'none') return null;

  if (mode === 'lightning_storm' || mode === 'rain_heavy') {
    const boltCycle = (t * 0.9) % 1.4;
    const showBolt = mode === 'lightning_storm' && (boltCycle < 0.24 || (boltCycle > 0.72 && boltCycle < 0.88));
    const boltShift = Math.sin(Math.floor(t * 6) * 1.9) * 140;
    const rainDrops = Array.from({ length: 18 }, (_, i) => i);
    return (
      <g pointerEvents="none">
        {showBolt ? (
          <g transform={`translate(${boltShift.toFixed(0)}, 0)`}>
            <polyline points="540,-100 470,180 560,260 440,560 510,630 410,920" fill="none" stroke="#93C5FD" strokeWidth="22" strokeLinecap="round" strokeLinejoin="round" opacity="0.45" />
            <polyline points="540,-100 470,180 560,260 440,560 510,630 410,920" fill="none" stroke="#FEF08A" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
            <polyline points="560,260 660,410 610,520" fill="none" stroke="#FEF08A" strokeWidth="6" strokeLinecap="round" />
          </g>
        ) : null}
        {rainDrops.map((i) => {
          const rx = ((i * 137 + t * 180) % 1180) - 40;
          const ry = ((i * 211 + t * 920) % 2040) - 100;
          return <line key={i} x1={rx} y1={ry} x2={rx - 18} y2={ry + 68} stroke="#BAE6FD" strokeWidth="3.5" strokeLinecap="round" opacity="0.38" />;
        })}
        {flashAlpha > 0.02 ? <rect x="-200" y="-200" width="1480" height="2320" fill="#E0F2FE" opacity={flashAlpha * 0.45} /> : null}
      </g>
    );
  }

  if (mode === 'sunbeams_warm') {
    const sway = Math.sin(t * 1.4) * 24;
    return (
      <g pointerEvents="none">
        <polygon points={`${960 + sway},-140 ${1220 + sway},-140 520,1920 120,1920`} fill="#FEF3C7" opacity="0.16" />
        <polygon points={`${660 + sway * 0.6},-140 ${840 + sway * 0.6},-140 240,1920 -20,1920`} fill="#FDE68A" opacity="0.12" />
      </g>
    );
  }

  if (mode === 'sneeze_droplets') {
    const burstT = (t * 0.9) % 1.2;
    const spread = Math.min(1, burstT / 0.85);
    const pts = Array.from({ length: 16 }, (_, i) => i);
    return (
      <g pointerEvents="none" opacity={spread < 0.95 ? 0.9 : 0.2}>
        {pts.map((i) => {
          const ang = -0.6 + (i / 15) * 1.2;
          const dist = (60 + (i % 4) * 55) * spread;
          return <circle key={i} cx={540 + Math.cos(ang) * dist} cy={1120 + Math.sin(ang) * dist * 0.65} r={6 + (i % 3) * 4} fill="#E0F2FE" stroke={INK} strokeWidth="2.8" />;
        })}
      </g>
    );
  }

  if (mode === 'bubbles_underwater') {
    const items = Array.from({ length: 12 }, (_, i) => i);
    return (
      <g pointerEvents="none">
        {items.map((i) => {
          const bx = 90 + ((i * 179) % 900) + Math.sin(t * 2 + i) * 16;
          const by = 1860 - ((i * 230 + t * (90 + (i % 3) * 30)) % 1920);
          return <circle key={i} cx={bx} cy={by} r={10 + (i % 4) * 6} fill="#E0F2FE" stroke={INK} strokeWidth="3" opacity="0.65" />;
        })}
      </g>
    );
  }

  if (mode === 'sparks_electric') {
    const items = Array.from({ length: 8 }, (_, i) => i);
    return (
      <g pointerEvents="none">
        {items.map((i) => {
          const sx = i % 2 === 0 ? (95 + ((i * 97) % 160)) : (825 + ((i * 113) % 165));
          const sy = 260 + ((i * 171) % 920) + Math.sin(t * 4 + i) * 16;
          const sc = 0.65 + Math.abs(Math.sin(t * 7 + i)) * 0.5;
          return (
            <polygon
              key={i}
              points="0,-16 4,-4 16,0 4,4 0,16 -4,4 -16,0 -4,-4"
              fill="#FACC15"
              stroke={INK}
              strokeWidth="2.2"
              transform={`translate(${sx}, ${sy}) scale(${sc.toFixed(2)})`}
              opacity="0.82"
            />
          );
        })}
      </g>
    );
  }

  if (mode === 'zzz_sleep') {
    return (
      <g pointerEvents="none">
        {[0, 1, 2, 3].map((i) => {
          const p = (t * 0.45 + i * 0.25) % 1;
          const zx = 610 + Math.sin(p * 4) * 28 + i * 32;
          const zy = 1080 - p * 380;
          const op = interpolate(p, [0, 0.2, 0.8, 1], [0, 1, 0.9, 0]);
          return (
            <text key={i} x={zx} y={zy} fill="#93C5FD" stroke={INK} strokeWidth="4.5" paintOrder="stroke fill" fontSize={34 + i * 8} fontWeight="900" opacity={op} fontFamily="'Segoe UI', Arial, sans-serif">
              Z
            </text>
          );
        })}
      </g>
    );
  }

  if (mode === 'confetti') {
    const cols = ['#FACC15', '#38BDF8', '#F43F5E', '#4ADE80', '#A78BFA'];
    return (
      <g pointerEvents="none">
        {Array.from({ length: 14 }, (_, i) => {
          const cx = 60 + ((i * 173) % 960) + Math.sin(t * 2.5 + i) * 20;
          const cy = ((i * 190 + t * (130 + (i % 3) * 40)) % 1920) - 60;
          const rot = (t * 140 + i * 45) % 360;
          return <rect key={i} x="-10" y="-6" width="20" height="12" rx="3" fill={cols[i % cols.length]} stroke={INK} strokeWidth="2.5" transform={`translate(${cx}, ${cy}) rotate(${rot.toFixed(0)})`} />;
        })}
      </g>
    );
  }

  if (mode === 'money_rain') {
    return (
      <g pointerEvents="none">
        {Array.from({ length: 7 }, (_, i) => {
          const bx = i % 2 === 0 ? (90 + (i * 47) % 140) : (840 + (i * 53) % 140);
          const by = ((i * 290 + t * 90) % 1920) - 60;
          const rot = Math.sin(t * 2.4 + i) * 16;
          return (
            <g key={i} transform={`translate(${bx}, ${by}) rotate(${rot.toFixed(1)})`}>
              <rect x="-54" y="-26" width="108" height="52" rx="8" fill="#4ADE80" stroke={INK} strokeWidth="4" />
              <rect x="-42" y="-16" width="84" height="32" rx="4" fill="#86EFAC" stroke={INK} strokeWidth="2.2" />
              <text x="0" y="7" textAnchor="middle" fill={INK} fontSize="22" fontWeight="900">$</text>
            </g>
          );
        })}
      </g>
    );
  }

  // Default: floating_dust / stars_nebula
  const col = mode === 'stars_nebula' ? '#FFFFFF' : '#FEF08A';
  return (
    <g pointerEvents="none">
      {Array.from({ length: 9 }, (_, i) => {
        const dx = 90 + ((i * 211) % 900);
        const dy = 1800 - ((i * 260 + t * (28 + (i % 3) * 12)) % 1680);
        const r = mode === 'stars_nebula' ? (3 + (i % 3) * 2) : (4 + (i % 3) * 3);
        return <circle key={i} cx={dx} cy={dy} r={r} fill={col} opacity={0.20 + (i % 3) * 0.12} />;
      })}
    </g>
  );
};

/* -------------------------------------------------------------------------- */
/*  16 Adet Tam-Kadraj Cel-Shaded 3D/2.5D Dünya Seti (GROUND_Y = 1560)        */
/* -------------------------------------------------------------------------- */
export const World3DEnvironment = ({
  envId = 'studio_stage',
  palette = null,
  t = 0,
  bgOffsetX = 0,
  midOffsetX = 0
}) => {
  const id = ENVIRONMENT_IDS.includes(envId) ? envId : 'studio_stage';

  if (id === 'studio_stage') {
    return (
      <g>
        <g transform={`translate(${bgOffsetX.toFixed(1)}, 0)`}>
          <StudioBackdrop25D
            wallColor={pCol(palette, 'wall')}
            panelColor={pCol(palette, 'panel')}
            upperBg={pCol(palette, 'upperBg')}
            floorColor={pCol(palette, 'floor')}
            floorLineColor={pCol(palette, 'floorLine')}
            groundY={GROUND_Y}
            wallTopY={250}
            sunbeam
            t={t}
          />
        </g>
      </g>
    );
  }

  if (id === 'stormy_skyline') {
    const cloudDrift = Math.sin(t * 0.6) * 26;
    const winGlow = 0.72 + Math.sin(t * 4) * 0.18;
    const towers = [
      { x: 40, w: 170, h: 860, col: '#1E293B', shade: '#0F172A' },
      { x: 230, w: 190, h: 1020, col: '#28354A', shade: '#172033' },
      { x: 455, w: 185, h: 1180, col: '#334155', shade: '#1E293B', spire: true },
      { x: 675, w: 180, h: 950, col: '#263348', shade: '#151E2E' },
      { x: 880, w: 175, h: 810, col: '#1E293B', shade: '#0F172A' }
    ];
    return (
      <g>
        <defs>
          <linearGradient id="w_storm_sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0B132B" />
            <stop offset="55%" stopColor="#1C2541" />
            <stop offset="100%" stopColor="#3A506B" />
          </linearGradient>
        </defs>
        <g transform={`translate(${bgOffsetX.toFixed(1)}, 0)`}>
          <rect x="-220" y="-200" width="1520" height="2320" fill="url(#w_storm_sky)" />
          <g transform={`translate(${cloudDrift.toFixed(1)}, 0)`}>
            <path d="M -80 280 Q 60 170 220 230 Q 380 140 560 220 Q 740 130 920 220 Q 1080 180 1200 280 L 1200 390 L -80 390 Z" fill="#1E293B" stroke={INK} strokeWidth="4.5" opacity="0.92" />
            <path d="M 40 330 Q 220 250 400 310 Q 590 220 790 300 Q 980 240 1140 330 L 1140 430 L 40 430 Z" fill="#334155" stroke={INK} strokeWidth="4" opacity="0.88" />
          </g>
        </g>
        <g transform={`translate(${midOffsetX.toFixed(1)}, 0)`}>
          {towers.map((tw, idx) => {
            const topY = GROUND_Y - tw.h;
            return (
              <g key={idx}>
                {tw.spire ? (
                  <g>
                    <line x1={tw.x + tw.w / 2} y1={topY} x2={tw.x + tw.w / 2} y2={topY - 190} stroke="#CBD5E1" strokeWidth="10" strokeLinecap="round" />
                    <circle cx={tw.x + tw.w / 2} cy={topY - 195} r="14" fill="#FACC15" stroke={INK} strokeWidth="4" />
                  </g>
                ) : null}
                <rect x={tw.x} y={topY} width={tw.w} height={tw.h} fill={tw.col} stroke={INK} strokeWidth="4.5" />
                <polygon points={`${tw.x + tw.w},${topY} ${tw.x + tw.w + 34},${topY + 26} ${tw.x + tw.w + 34},${GROUND_Y} ${tw.x + tw.w},${GROUND_Y}`} fill={tw.shade} stroke={INK} strokeWidth="4" />
                {[0, 1, 2, 3, 4, 5, 6].map((r) => (
                  <g key={r}>
                    <rect x={tw.x + 26} y={topY + 42 + r * 92} width="46" height="46" rx="5" fill={(r + idx) % 2 === 0 ? '#FDE047' : '#0F172A'} opacity={(r + idx) % 2 === 0 ? winGlow : 0.7} stroke={INK} strokeWidth="3" />
                    <rect x={tw.x + tw.w - 72} y={topY + 42 + r * 92} width="46" height="46" rx="5" fill={(r + idx) % 3 === 0 ? '#FDE047' : '#0F172A'} opacity={(r + idx) % 3 === 0 ? winGlow : 0.7} stroke={INK} strokeWidth="3" />
                  </g>
                ))}
              </g>
            );
          })}
          <rect x="-220" y={GROUND_Y} width="1520" height="580" fill="#172033" stroke={INK} strokeWidth="5" />
          <PerspectiveFloorLines groundY={GROUND_Y} color="#475569" opacity={0.45} />
        </g>
      </g>
    );
  }

  if (id === 'cozy_living_room') {
    const lampFlicker = 0.22 + Math.sin(t * 2.5) * 0.04;
    return (
      <g>
        <defs>
          <radialGradient id="w_lamp_glow" cx="84%" cy="54%" r="48%">
            <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
          </radialGradient>
        </defs>
        <g transform={`translate(${bgOffsetX.toFixed(1)}, 0)`}>
          <rect x="-220" y="-200" width="1520" height="2320" fill="#FCE7C8" />
          <rect x="-220" y="220" width="1520" height={GROUND_Y - 220} fill="#F9D89C" stroke={INK} strokeWidth="4" />
          {/* Üst-sol köşeye güvenli alınan tablo (merkez propsla asla çakışmaz) */}
          <rect x="65" y="280" width="220" height="160" rx="8" fill="#FFFFFF" stroke="#92400E" strokeWidth="12" />
          <rect x="65" y="280" width="220" height="160" rx="8" fill="none" stroke={INK} strokeWidth="4" />
          <circle cx="135" cy="350" r="28" fill="#FBBF24" />
          <path d="M 85 415 L 165 355 L 260 415 Z" fill="#10B981" />
          {/* Sağ üst pencere */}
          <rect x="775" y="280" width="230" height="260" rx="8" fill="#BAE6FD" stroke="#FFFFFF" strokeWidth="14" />
          <rect x="775" y="280" width="230" height="260" rx="8" fill="none" stroke={INK} strokeWidth="4.5" />
          <line x1="890" y1="280" x2="890" y2="540" stroke={INK} strokeWidth="4" />
          <line x1="775" y1="410" x2="1005" y2="410" stroke={INK} strokeWidth="4" />
        </g>
        <g transform={`translate(${midOffsetX.toFixed(1)}, 0)`}>
          <rect x="-220" y={GROUND_Y} width="1520" height="580" fill="#E8997B" stroke={INK} strokeWidth="5" />
          <PerspectiveFloorLines groundY={GROUND_Y} color="#9A3412" opacity={0.22} />
          <polygon points="80,1595 1000,1595 1140,1890 -60,1890" fill="#FDE68A" stroke={INK} strokeWidth="4.5" opacity="0.88" />
          {/* 3D Zemin lambası sağ kenar */}
          <g transform="translate(940, 220)">
            <polygon points="-24,780 95,900 95,1340 -24,1340" fill="#1E1816" opacity="0.16" />
            <rect x="-10" y="830" width="20" height="510" fill="#334155" stroke={INK} strokeWidth="4" />
            <ellipse cx="0" cy="1340" rx="54" ry="16" fill="#475569" stroke={INK} strokeWidth="4" />
            <polygon points="-58,835 58,835 42,730 -42,730" fill="#FEF08A" stroke={INK} strokeWidth="4.5" strokeLinejoin="round" />
            <polygon points="-42,835 42,835 160,1340 -160,1340" fill="url(#w_lamp_glow)" opacity={lampFlicker + 0.55} />
          </g>
          {/* Geniş 3D Mavi/Turkuaz Koltuk (karakterler tam minder üstüne oturur, kolçağa basmaz) */}
          <g transform="translate(540, 1525)">
            <CastShadow x={-20} y={42} rx={400} ry={34} skew={-26} opacity={0.22} />
            <rect x="-360" y="-230" width="720" height="150" rx="28" fill="#0284C7" stroke={INK} strokeWidth="5" />
            <rect x="-350" y="-100" width="350" height="82" rx="18" fill="#38BDF8" stroke={INK} strokeWidth="4.5" />
            <rect x="0" y="-100" width="350" height="82" rx="18" fill="#38BDF8" stroke={INK} strokeWidth="4.5" />
            <rect x="-360" y="-28" width="720" height="46" rx="10" fill="#0369A1" stroke={INK} strokeWidth="4.5" />
            <rect x="-415" y="-155" width="76" height="176" rx="24" fill="#0284C7" stroke={INK} strokeWidth="5" />
            <rect x="339" y="-155" width="76" height="176" rx="24" fill="#0284C7" stroke={INK} strokeWidth="5" />
          </g>
        </g>
      </g>
    );
  }

  if (id === 'sunny_street_facade') {
    return (
      <g>
        <g transform={`translate(${bgOffsetX.toFixed(1)}, 0)`}>
          <rect x="-220" y="-200" width="1520" height="2320" fill="#FEF3C7" />
          <rect x="-220" y="120" width="1520" height={GROUND_Y - 120} fill="#FDE68A" stroke={INK} strokeWidth="4.5" />
          <rect x="-220" y="40" width="1520" height="84" fill="#78350F" stroke={INK} strokeWidth="4.5" />
          {[[60, 220], [820, 220], [60, 920], [820, 920]].map(([wx, wy], i) => (
            <g key={i}>
              <rect x={wx} y={wy} width="200" height="290" fill="#BAE6FD" stroke="#FFFFFF" strokeWidth="14" />
              <rect x={wx} y={wy} width="200" height="290" fill="none" stroke={INK} strokeWidth="4.5" />
              <polygon points={`${wx},${wy} ${wx + 120},${wy} ${wx + 30},${wy + 290} ${wx},${wy + 290}`} fill="#FFFFFF" opacity="0.35" />
            </g>
          ))}
        </g>
        <g transform={`translate(${midOffsetX.toFixed(1)}, 0)`}>
          <rect x="380" y="820" width="320" height={GROUND_Y - 820} fill="#FFFFFF" stroke={INK} strokeWidth="5" />
          <rect x="405" y="845" width="270" height={GROUND_Y - 845} fill="#1E182B" stroke={INK} strokeWidth="4" />
          <polygon points="340,845 740,845 560,955 260,955" fill="#141024" opacity="0.32" />
          <polygon points="340,745 740,745 770,845 310,845" fill="#EF4444" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
          {[370, 460, 550, 640].map((sx, idx) => (
            <rect key={idx} x={sx} y="748" width="44" height="94" fill="#FCA5A5" opacity="0.45" />
          ))}
          <rect x="-220" y={GROUND_Y} width="1520" height="580" fill="#CBD5E1" stroke={INK} strokeWidth="5" />
          <polygon points="380,1560 700,1560 420,2060 -100,2060" fill="#64748B" opacity="0.30" />
          <PerspectiveFloorLines groundY={GROUND_Y} color="#64748B" opacity={0.45} />
        </g>
      </g>
    );
  }

  if (id === 'bedroom_night') {
    return (
      <g>
        <g transform={`translate(${bgOffsetX.toFixed(1)}, 0)`}>
          <rect x="-220" y="-200" width="1520" height="2320" fill="#1E1B4B" />
          <rect x="-220" y="210" width="1520" height={GROUND_Y - 210} fill="#312E81" stroke={INK} strokeWidth="4.5" />
          <rect x="80" y="270" width="230" height="280" rx="12" fill="#0F172A" stroke="#475569" strokeWidth="12" />
          <circle cx="235" cy="355" r="36" fill="#FEF08A" />
          <circle cx="220" cy="345" r="32" fill="#0F172A" />
        </g>
        <g transform={`translate(${midOffsetX.toFixed(1)}, 0)`}>
          <rect x="-120" y="1120" width="520" height="440" rx="18" fill="#451A03" stroke={INK} strokeWidth="5" />
          <rect x="-100" y="1260" width="540" height="240" rx="20" fill="#93C5FD" stroke={INK} strokeWidth="5" />
          <rect x="140" y="1200" width="220" height="90" rx="24" fill="#E0F2FE" stroke={INK} strokeWidth="4.5" />
          <rect x="650" y="1220" width="330" height="340" rx="12" fill="#78350F" stroke={INK} strokeWidth="5" />
          <polygon points="980,1220 1030,1250 1030,1560 980,1560" fill="#451A03" stroke={INK} strokeWidth="4.5" />
          <rect x="690" y="1280" width="250" height="90" rx="8" fill="#92400E" stroke={INK} strokeWidth="3.5" />
          <rect x="755" y="1100" width="44" height="120" rx="8" fill="#94A3B8" stroke={INK} strokeWidth="4" />
          <polygon points="690,1100 864,1100 842,950 712,950" fill="#FEF9C3" stroke={INK} strokeWidth="4.5" />
          <rect x="850" y="1176" width="82" height="46" rx="8" fill="#1E293B" stroke={INK} strokeWidth="4" transform="rotate(-12 890 1198)" />
          <rect x="858" y="1182" width="66" height="34" rx="4" fill="#38BDF8" transform="rotate(-12 890 1198)" />
          <rect x="-220" y={GROUND_Y} width="1520" height="580" fill="#3F2E21" stroke={INK} strokeWidth="5" />
          <PerspectiveFloorLines groundY={GROUND_Y} color="#1C120B" opacity={0.45} />
        </g>
      </g>
    );
  }

  if (id === 'anatomy_tunnel') {
    const pulse = Math.sin(t * 3.5) * 14;
    const cols = ['#881337', '#9F1239', '#BE123C', '#E11D48', '#F43F5E', '#FB7185', '#FDA4AF'];
    return (
      <g>
        <g transform={`translate(${bgOffsetX.toFixed(1)}, 0)`}>
          <rect x="-220" y="-200" width="1520" height="2320" fill="#4C0519" />
          {[0, 1, 2, 3, 4, 5, 6].map((rIdx) => {
            const sc = 1.45 - rIdx * 0.16 + Math.sin(t * 2 + rIdx * 0.4) * 0.02;
            return (
              <g key={rIdx} transform={`translate(540, 960) scale(${sc.toFixed(3)})`}>
                <circle cx="0" cy="0" r="660" fill={cols[rIdx % cols.length]} stroke={INK} strokeWidth="4" opacity="0.92" />
              </g>
            );
          })}
          <circle cx="540" cy="960" r={160 + pulse * 0.4} fill="#2A0310" stroke={INK} strokeWidth="5" />
        </g>
        <g transform={`translate(${midOffsetX.toFixed(1)}, 0)`}>
          <path d={`M 260 220 Q 540 ${410 + pulse} 820 220 L 820 450 Q 540 ${520 + pulse} 260 450 Z`} fill="#FB7185" stroke={INK} strokeWidth="5" />
          <path d={`M 505 ${440 + pulse * 0.5} L 575 ${440 + pulse * 0.5} L 560 ${620 + pulse} Q 540 ${660 + pulse} 520 ${620 + pulse} Z`} fill="#E11D48" stroke={INK} strokeWidth="5" />
        </g>
      </g>
    );
  }

  if (id === 'science_lab') {
    const bubbleRise = (t * 45) % 80;
    return (
      <g>
        <g transform={`translate(${bgOffsetX.toFixed(1)}, 0)`}>
          <rect x="-220" y="-200" width="1520" height="2320" fill="#ECFEFF" />
          <rect x="-220" y="210" width="1520" height={GROUND_Y - 210} fill="#CFFAFE" stroke={INK} strokeWidth="4.5" />
          {/* Sağ üst monitör & sol üst raf: merkez üst alan (x=360..700) prop için tertemiz! */}
          <rect x="720" y="260" width="300" height="190" rx="16" fill="#0F172A" stroke="#334155" strokeWidth="10" />
          <polyline points="745,380 790,340 835,395 885,310 940,365 990,330" fill="none" stroke="#22D3EE" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="65" y="385" width="290" height="20" rx="6" fill="#64748B" stroke={INK} strokeWidth="4" />
          <rect x="95" y="280" width="52" height="105" rx="12" fill="#38BDF8" stroke={INK} strokeWidth="4" />
          <circle cx="121" cy={350 - bubbleRise * 0.5} r="6" fill="#FFFFFF" />
          <rect x="175" y="300" width="48" height="85" rx="10" fill="#A855F7" stroke={INK} strokeWidth="4" />
          <polygon points="275,278 308,278 338,385 245,385" fill="#4ADE80" stroke={INK} strokeWidth="4" />
        </g>
        <g transform={`translate(${midOffsetX.toFixed(1)}, 0)`}>
          <rect x="-220" y={GROUND_Y} width="1520" height="580" fill="#94A3B8" stroke={INK} strokeWidth="5" />
          <PerspectiveFloorLines groundY={GROUND_Y} color="#475569" opacity={0.4} />
          <rect x="70" y="1385" width="940" height="175" rx="12" fill="#F8FAFC" stroke={INK} strokeWidth="5" />
          <rect x="70" y="1385" width="940" height="36" rx="8" fill="#0EA5E9" stroke={INK} strokeWidth="4.5" />
        </g>
      </g>
    );
  }

  if (id === 'historic_workshop') {
    return (
      <g>
        <g transform={`translate(${bgOffsetX.toFixed(1)}, 0)`}>
          <rect x="-220" y="-200" width="1520" height="2320" fill="#FEF3C7" />
          <rect x="-220" y="210" width="1520" height={GROUND_Y - 210} fill="#FDE68A" stroke={INK} strokeWidth="4.5" />
          <path d="M 75 680 L 75 410 A 130 130 0 0 1 335 410 L 335 680 Z" fill="#BAE6FD" stroke="#78350F" strokeWidth="14" />
          <path d="M 75 680 L 75 410 A 130 130 0 0 1 335 410 L 335 680 Z" fill="none" stroke={INK} strokeWidth="4.5" />
          <rect x="710" y="310" width="300" height="210" rx="8" fill="#1D4ED8" stroke="#FFFFFF" strokeWidth="10" />
          <rect x="710" y="310" width="300" height="210" rx="8" fill="none" stroke={INK} strokeWidth="4" />
          <circle cx="860" cy="415" r="58" fill="none" stroke="#93C5FD" strokeWidth="4" strokeDasharray="8 6" />
          <line x1="760" y1="415" x2="960" y2="415" stroke="#93C5FD" strokeWidth="3.5" />
        </g>
        <g transform={`translate(${midOffsetX.toFixed(1)}, 0)`}>
          <rect x="-220" y={GROUND_Y} width="1520" height="580" fill="#92400E" stroke={INK} strokeWidth="5" />
          <PerspectiveFloorLines groundY={GROUND_Y} color="#451A03" opacity={0.42} />
          <rect x="100" y="1385" width="880" height="44" rx="8" fill="#B45309" stroke={INK} strokeWidth="5" />
          <rect x="150" y="1429" width="48" height="131" fill="#78350F" stroke={INK} strokeWidth="4.5" />
          <rect x="882" y="1429" width="48" height="131" fill="#78350F" stroke={INK} strokeWidth="4.5" />
        </g>
      </g>
    );
  }

  if (id === 'cafe_interior') {
    return (
      <g>
        <g transform={`translate(${bgOffsetX.toFixed(1)}, 0)`}>
          <rect x="-220" y="-200" width="1520" height="2320" fill="#FFF7ED" />
          <rect x="-220" y="210" width="1520" height={GROUND_Y - 210} fill="#FFEDD5" stroke={INK} strokeWidth="4.5" />
          {/* Sol vitrin + Sağ üst menü: ortadaki kahve fincanıyla çakışmaz! */}
          <rect x="60" y="270" width="330" height="460" rx="14" fill="#BAE6FD" stroke="#78350F" strokeWidth="14" />
          <rect x="60" y="270" width="330" height="460" rx="14" fill="none" stroke={INK} strokeWidth="4.5" />
          <rect x="680" y="265" width="330" height="225" rx="10" fill="#1E293B" stroke="#92400E" strokeWidth="14" />
          <rect x="680" y="265" width="330" height="225" rx="10" fill="none" stroke={INK} strokeWidth="4" />
          <text x="845" y="328" textAnchor="middle" fill="#FACC15" fontSize="30" fontWeight="900" fontFamily="'Segoe UI', Arial, sans-serif">COFFEE MENU</text>
          <line x1="720" y1="365" x2="970" y2="365" stroke="#475569" strokeWidth="4" />
          <line x1="720" y1="415" x2="940" y2="415" stroke="#475569" strokeWidth="4" />
          <line x1="720" y1="460" x2="955" y2="460" stroke="#475569" strokeWidth="4" />
        </g>
        <g transform={`translate(${midOffsetX.toFixed(1)}, 0)`}>
          <rect x="-220" y={GROUND_Y} width="1520" height="580" fill="#B45309" stroke={INK} strokeWidth="5" />
          <PerspectiveFloorLines groundY={GROUND_Y} color="#78350F" opacity={0.35} />
          {/* Alçak bar tezgahı: karakterlerin arkasında temiz kalır */}
          <rect x="60" y="1380" width="960" height="180" rx="10" fill="#78350F" stroke={INK} strokeWidth="5" />
          <rect x="45" y="1354" width="990" height="34" rx="8" fill="#FDE68A" stroke={INK} strokeWidth="4.5" />
        </g>
      </g>
    );
  }

  if (id === 'ocean_abyss') {
    const rayDrift = Math.sin(t * 1.2) * 32;
    return (
      <g>
        <defs>
          <linearGradient id="w_ocean_bg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0284C7" />
            <stop offset="55%" stopColor="#0369A1" />
            <stop offset="100%" stopColor="#0F172A" />
          </linearGradient>
        </defs>
        <g transform={`translate(${bgOffsetX.toFixed(1)}, 0)`}>
          <rect x="-220" y="-200" width="1520" height="2320" fill="url(#w_ocean_bg)" />
          <polygon points={`${180 + rayDrift},-160 ${440 + rayDrift},-160 220,1700 -40,1700`} fill="#E0F2FE" opacity="0.14" />
          <polygon points={`${660 - rayDrift},-160 ${920 - rayDrift},-160 1020,1700 720,1700`} fill="#BAE6FD" opacity="0.11" />
        </g>
        <g transform={`translate(${midOffsetX.toFixed(1)}, 0)`}>
          <path d="M -220 1540 Q 140 1470 440 1535 Q 760 1465 1300 1540 L 1300 2120 L -220 2120 Z" fill="#1E3A5F" stroke={INK} strokeWidth="5" />
          <path d="M -220 1630 Q 240 1580 580 1635 Q 920 1575 1300 1635 L 1300 2120 L -220 2120 Z" fill="#0F172A" stroke={INK} strokeWidth="4.5" />
        </g>
      </g>
    );
  }

  if (id === 'space_cosmos') {
    const floatY = Math.sin(t * 1.4) * 14;
    return (
      <g>
        <defs>
          <linearGradient id="w_space_bg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#090D24" />
            <stop offset="65%" stopColor="#1E1B4B" />
            <stop offset="100%" stopColor="#312E81" />
          </linearGradient>
        </defs>
        <g transform={`translate(${bgOffsetX.toFixed(1)}, 0)`}>
          <rect x="-220" y="-200" width="1520" height="2320" fill="url(#w_space_bg)" />
          <ellipse cx="320" cy="480" rx="340" ry="180" fill="#7C3AED" opacity="0.18" />
          <ellipse cx="800" cy="820" rx="280" ry="160" fill="#0284C7" opacity="0.18" />
          {[[130, 260], [420, 190], [740, 240], [920, 390], [180, 660], [880, 620], [540, 310]].map(([sx, sy], i) => (
            <circle key={i} cx={sx} cy={sy} r={3 + (i % 3) * 2} fill="#FFFFFF" opacity={0.55 + Math.sin(t * 3 + i) * 0.3} />
          ))}
        </g>
        <g transform={`translate(${midOffsetX.toFixed(1)}, ${floatY.toFixed(1)})`}>
          <g transform="translate(820, 380) rotate(-18)">
            <ellipse cx="0" cy="0" rx="195" ry="48" fill="none" stroke="#FDE047" strokeWidth="16" opacity="0.82" />
            <circle cx="0" cy="0" r="98" fill="#F97316" stroke={INK} strokeWidth="5" />
            <path d="M -28 -94 A 98 98 0 0 1 64 76 A 88 98 0 0 0 -28 -94 Z" fill="#C2410C" opacity="0.55" />
            <path d="M -189 8 A 195 48 0 0 0 189 8" fill="none" stroke="#FACC15" strokeWidth="16" />
          </g>
        </g>
        <path d="M -220 1560 Q 540 1445 1300 1560 L 1300 2120 L -220 2120 Z" fill="#312E81" stroke={INK} strokeWidth="5" />
      </g>
    );
  }

  if (id === 'office_boardroom') {
    return (
      <g>
        <g transform={`translate(${bgOffsetX.toFixed(1)}, 0)`}>
          <rect x="-220" y="-200" width="1520" height="2320" fill="#E2E8F0" />
          <rect x="60" y="220" width="960" height="900" rx="12" fill="#BAE6FD" stroke="#334155" strokeWidth="14" />
          <rect x="140" y="640" width="160" height="480" fill="#64748B" opacity="0.45" />
          <rect x="360" y="520" width="180" height="600" fill="#475569" opacity="0.45" />
          <rect x="610" y="590" width="170" height="530" fill="#64748B" opacity="0.45" />
          <line x1="540" y1="220" x2="540" y2="1120" stroke="#334155" strokeWidth="10" />
        </g>
        <g transform={`translate(${midOffsetX.toFixed(1)}, 0)`}>
          <rect x="-220" y={GROUND_Y} width="1520" height="580" fill="#475569" stroke={INK} strokeWidth="5" />
          <PerspectiveFloorLines groundY={GROUND_Y} color="#1E293B" opacity={0.45} />
          <rect x="110" y="1400" width="860" height="160" rx="14" fill="#92400E" stroke={INK} strokeWidth="5" />
          <rect x="92" y="1378" width="896" height="34" rx="10" fill="#B45309" stroke={INK} strokeWidth="4.5" />
        </g>
      </g>
    );
  }

  if (id === 'forest_nature') {
    const sway = Math.sin(t * 1.8) * 8;
    return (
      <g>
        <g transform={`translate(${bgOffsetX.toFixed(1)}, 0)`}>
          <rect x="-220" y="-200" width="1520" height="2320" fill="#BAE6FD" />
          <circle cx="880" cy="280" r="88" fill="#FEF08A" stroke={INK} strokeWidth="4.5" />
          <path d="M -220 1320 Q 180 1140 560 1280 Q 920 1120 1300 1300 L 1300 1620 L -220 1620 Z" fill="#4ADE80" stroke={INK} strokeWidth="4.5" />
        </g>
        <g transform={`translate(${midOffsetX.toFixed(1)}, 0)`}>
          {[120, 950].map((tx, idx) => (
            <g key={idx}>
              <CastShadow x={tx - 50} y={GROUND_Y + 24} rx={120} ry={22} skew={-38} opacity={0.22} />
              <rect x={tx - 24} y="1020" width="48" height="540" fill="#78350F" stroke={INK} strokeWidth="4.5" />
              <g transform={`translate(${tx}, 960) rotate(${(sway * (idx === 0 ? 0.25 : -0.25)).toFixed(2)})`}>
                <circle cx="0" cy="-40" r="120" fill="#16A34A" stroke={INK} strokeWidth="5" />
                <circle cx="-65" cy="20" r="82" fill="#22C55E" stroke={INK} strokeWidth="4.5" />
                <circle cx="68" cy="18" r="86" fill="#15803D" stroke={INK} strokeWidth="4.5" />
              </g>
            </g>
          ))}
          <rect x="-220" y={GROUND_Y} width="1520" height="580" fill="#22C55E" stroke={INK} strokeWidth="5" />
          <polygon points="440,1560 640,1560 820,2120 260,2120" fill="#FDE68A" stroke={INK} strokeWidth="4" />
        </g>
      </g>
    );
  }

  if (id === 'rooftop_sunset') {
    return (
      <g>
        <defs>
          <linearGradient id="w_sunset_sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#4C1D95" />
            <stop offset="52%" stopColor="#EA580C" />
            <stop offset="100%" stopColor="#FACC15" />
          </linearGradient>
        </defs>
        <g transform={`translate(${bgOffsetX.toFixed(1)}, 0)`}>
          <rect x="-220" y="-200" width="1520" height="2320" fill="url(#w_sunset_sky)" />
          <circle cx="540" cy="780" r="175" fill="#FEF08A" opacity="0.88" />
          <path d="M -220 1400 L -220 1100 L 20 1100 L 20 960 L 180 960 L 180 1160 L 360 1160 L 360 1000 L 520 1000 L 520 1150 L 720 1150 L 720 940 L 900 940 L 900 1140 L 1300 1140 L 1300 1400 Z" fill="#1E1B4B" opacity="0.65" />
        </g>
        <g transform={`translate(${midOffsetX.toFixed(1)}, 0)`}>
          <rect x="-220" y="1380" width="1520" height="180" fill="#475569" stroke={INK} strokeWidth="5" />
          <rect x="-220" y={GROUND_Y} width="1520" height="580" fill="#334155" stroke={INK} strokeWidth="5" />
          <PerspectiveFloorLines groundY={GROUND_Y} color="#1E293B" opacity={0.45} />
        </g>
      </g>
    );
  }

  if (id === 'classroom_hall') {
    const secAngle = t * 18;
    return (
      <g>
        <g transform={`translate(${bgOffsetX.toFixed(1)}, 0)`}>
          <rect x="-220" y="-200" width="1520" height="2320" fill="#F5F5F4" />
          <rect x="-220" y="210" width="1520" height={GROUND_Y - 210} fill="#FEF9C3" stroke={INK} strokeWidth="4.5" />
          <rect x="85" y="280" width="660" height="390" rx="12" fill="#064E3B" stroke="#92400E" strokeWidth="16" />
          <rect x="85" y="280" width="660" height="390" rx="12" fill="none" stroke={INK} strokeWidth="4.5" />
          <g transform="translate(900, 390)">
            <circle cx="0" cy="0" r="68" fill="#FFFFFF" stroke={INK} strokeWidth="6" />
            <line x1="0" y1="0" x2="0" y2="-40" stroke={INK} strokeWidth="6" strokeLinecap="round" transform={`rotate(${(secAngle * 0.2).toFixed(1)})`} />
            <line x1="0" y1="0" x2="34" y2="0" stroke="#DC2626" strokeWidth="4" strokeLinecap="round" transform={`rotate(${secAngle.toFixed(1)})`} />
          </g>
        </g>
        <g transform={`translate(${midOffsetX.toFixed(1)}, 0)`}>
          <rect x="-220" y={GROUND_Y} width="1520" height="580" fill="#D97706" stroke={INK} strokeWidth="5" opacity="0.72" />
          <PerspectiveFloorLines groundY={GROUND_Y} color="#78350F" opacity={0.35} />
        </g>
      </g>
    );
  }

  // split_comparison_stage
  return (
    <g>
      <g transform={`translate(${bgOffsetX.toFixed(1)}, 0)`}>
        <rect x="-220" y="-200" width="760" height="2320" fill="#FEE2E2" />
        <rect x="540" y="-200" width="760" height="2320" fill="#DBEAFE" />
        <line x1="540" y1="-200" x2="540" y2={GROUND_Y} stroke={INK} strokeWidth="8" />
      </g>
      <g transform={`translate(${midOffsetX.toFixed(1)}, 0)`}>
        <rect x="-220" y={GROUND_Y} width="760" height="580" fill="#FCA5A5" stroke={INK} strokeWidth="5" />
        <rect x="540" y={GROUND_Y} width="760" height="580" fill="#93C5FD" stroke={INK} strokeWidth="5" />
        <PerspectiveFloorLines groundY={GROUND_Y} color="#1E293B" opacity={0.28} />
      </g>
    </g>
  );
};
