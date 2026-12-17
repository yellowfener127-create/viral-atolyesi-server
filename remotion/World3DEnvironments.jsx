import React from 'react';
import { interpolate } from 'remotion';
import { StudioBackdrop25D, CastShadow } from './Studio25DKit.jsx';

const INK = '#1E1816';
const GROUND_Y = 1320;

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

/* -------------------------------------------------------------------------- */
/*  Hava & Atmosfer Efekt Katmanı (Yıldırım, Yağmur, Güneş Huzmesi, Damlacık)  */
/* -------------------------------------------------------------------------- */
export const WeatherOverlayFx = ({ weatherFx = 'floating_dust', t = 0, localFrame = 0, flashAlpha = 0 }) => {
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
            <polyline
              points="540,-100 470,180 560,260 440,560 510,630 410,920"
              fill="none"
              stroke="#93C5FD"
              strokeWidth="22"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.45"
            />
            <polyline
              points="540,-100 470,180 560,260 440,560 510,630 410,920"
              fill="none"
              stroke="#FEF08A"
              strokeWidth="9"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <polyline
              points="560,260 660,410 610,520"
              fill="none"
              stroke="#FEF08A"
              strokeWidth="6"
              strokeLinecap="round"
            />
          </g>
        ) : null}
        {rainDrops.map((i) => {
          const rx = ((i * 137 + t * 180) % 1180) - 40;
          const ry = ((i * 211 + t * 920) % 2040) - 100;
          return (
            <line
              key={i}
              x1={rx}
              y1={ry}
              x2={rx - 18}
              y2={ry + 68}
              stroke="#BAE6FD"
              strokeWidth="3.5"
              strokeLinecap="round"
              opacity="0.38"
            />
          );
        })}
        {flashAlpha > 0.02 ? (
          <rect x="-200" y="-200" width="1480" height="2320" fill="#E0F2FE" opacity={flashAlpha * 0.45} />
        ) : null}
      </g>
    );
  }

  if (mode === 'sunbeams_warm') {
    const sway = Math.sin(t * 1.4) * 24;
    return (
      <g pointerEvents="none">
        <polygon points={`${960 + sway},-140 ${1220 + sway},-140 520,1880 120,1880`} fill="#FEF3C7" opacity="0.16" />
        <polygon points={`${660 + sway * 0.6},-140 ${840 + sway * 0.6},-140 240,1880 -20,1880`} fill="#FDE68A" opacity="0.12" />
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
          const cx = 540 + Math.cos(ang) * dist;
          const cy = 960 + Math.sin(ang) * dist * 0.65;
          const r = 6 + (i % 3) * 4;
          return <circle key={i} cx={cx} cy={cy} r={r} fill="#E0F2FE" stroke={INK} strokeWidth="2.8" />;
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
          const r = 10 + (i % 4) * 6;
          return <circle key={i} cx={bx} cy={by} r={r} fill="#E0F2FE" stroke={INK} strokeWidth="3" opacity="0.65" />;
        })}
      </g>
    );
  }

  if (mode === 'sparks_electric') {
    const items = Array.from({ length: 10 }, (_, i) => i);
    return (
      <g pointerEvents="none">
        {items.map((i) => {
          const sx = 120 + ((i * 197) % 840);
          const sy = 260 + ((i * 151) % 980) + Math.sin(t * 4 + i) * 18;
          const sc = 0.7 + Math.abs(Math.sin(t * 7 + i)) * 0.6;
          return (
            <polygon
              key={i}
              points="0,-16 4,-4 16,0 4,4 0,16 -4,4 -16,0 -4,-4"
              fill="#FACC15"
              stroke={INK}
              strokeWidth="2.2"
              transform={`translate(${sx}, ${sy}) scale(${sc.toFixed(2)})`}
              opacity="0.85"
            />
          );
        })}
      </g>
    );
  }

  if (mode === 'zzz_sleep') {
    const items = [0, 1, 2, 3];
    return (
      <g pointerEvents="none">
        {items.map((i) => {
          const p = (t * 0.45 + i * 0.25) % 1;
          const zx = 610 + Math.sin(p * 4) * 28 + i * 32;
          const zy = 960 - p * 380;
          const op = interpolate(p, [0, 0.2, 0.8, 1], [0, 1, 0.9, 0]);
          return (
            <text
              key={i}
              x={zx}
              y={zy}
              fill="#93C5FD"
              stroke={INK}
              strokeWidth="4.5"
              paintOrder="stroke fill"
              fontSize={34 + i * 8}
              fontWeight="900"
              opacity={op}
              fontFamily="'Segoe UI', Arial, sans-serif"
            >
              Z
            </text>
          );
        })}
      </g>
    );
  }

  if (mode === 'confetti') {
    const cols = ['#FACC15', '#38BDF8', '#F43F5E', '#4ADE80', '#A78BFA'];
    const items = Array.from({ length: 14 }, (_, i) => i);
    return (
      <g pointerEvents="none">
        {items.map((i) => {
          const cx = 60 + ((i * 173) % 960) + Math.sin(t * 2.5 + i) * 20;
          const cy = ((i * 190 + t * (130 + (i % 3) * 40)) % 1920) - 60;
          const rot = (t * 140 + i * 45) % 360;
          return (
            <rect
              key={i}
              x="-10"
              y="-6"
              width="20"
              height="12"
              rx="3"
              fill={cols[i % cols.length]}
              stroke={INK}
              strokeWidth="2.5"
              transform={`translate(${cx}, ${cy}) rotate(${rot.toFixed(0)})`}
            />
          );
        })}
      </g>
    );
  }

  if (mode === 'money_rain') {
    const items = Array.from({ length: 7 }, (_, i) => i);
    return (
      <g pointerEvents="none">
        {items.map((i) => {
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
  const dust = Array.from({ length: 9 }, (_, i) => i);
  const col = mode === 'stars_nebula' ? '#FFFFFF' : '#FEF08A';
  return (
    <g pointerEvents="none">
      {dust.map((i) => {
        const dx = 90 + ((i * 211) % 900);
        const dy = 1800 - ((i * 260 + t * (28 + (i % 3) * 12)) % 1680);
        const r = mode === 'stars_nebula' ? (3 + (i % 3) * 2) : (4 + (i % 3) * 3);
        const op = 0.22 + (i % 3) * 0.14;
        return <circle key={i} cx={dx} cy={dy} r={r} fill={col} opacity={op} />;
      })}
    </g>
  );
};

/* -------------------------------------------------------------------------- */
/*  16 Adet 3D / 2.5D Cel-Shaded Dünya Seti (3 Katmanlı Parallax)             */
/* -------------------------------------------------------------------------- */
export const World3DEnvironment = ({
  envId = 'studio_stage',
  palette = null,
  t = 0,
  bgOffsetX = 0,
  midOffsetX = 0,
  fgOffsetX = 0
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
            wallTopY={260}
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
      { x: 40, w: 170, h: 680, col: '#1E293B', shade: '#0F172A' },
      { x: 230, w: 190, h: 820, col: '#28354A', shade: '#172033' },
      { x: 455, w: 185, h: 960, col: '#334155', shade: '#1E293B', spire: true },
      { x: 675, w: 180, h: 760, col: '#263348', shade: '#151E2E' },
      { x: 880, w: 175, h: 640, col: '#1E293B', shade: '#0F172A' }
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
        {/* BG: Fırtınalı gökyüzü + dev bulutlar */}
        <g transform={`translate(${bgOffsetX.toFixed(1)}, 0)`}>
          <rect x="-220" y="-200" width="1520" height="2320" fill="url(#w_storm_sky)" />
          <g transform={`translate(${cloudDrift.toFixed(1)}, 0)`}>
            <path d="M -80 280 Q 60 170 220 230 Q 380 140 560 220 Q 740 130 920 220 Q 1080 180 1200 280 L 1200 390 L -80 390 Z" fill="#1E293B" stroke={INK} strokeWidth="4.5" opacity="0.92" />
            <path d="M 40 330 Q 220 250 400 310 Q 590 220 790 300 Q 980 240 1140 330 L 1140 430 L 40 430 Z" fill="#334155" stroke={INK} strokeWidth="4" opacity="0.88" />
          </g>
        </g>
        {/* MID: 3D Gökdelenler, paratoner kulesi ve ıslak asfalt/çatı zemini */}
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
                {/* Ana cephe */}
                <rect x={tw.x} y={topY} width={tw.w} height={tw.h} fill={tw.col} stroke={INK} strokeWidth="4.5" />
                {/* 3D Sağ yan gölge yüzeyi */}
                <polygon
                  points={`${tw.x + tw.w},${topY} ${tw.x + tw.w + 34},${topY + 26} ${tw.x + tw.w + 34},${GROUND_Y} ${tw.x + tw.w},${GROUND_Y}`}
                  fill={tw.shade}
                  stroke={INK}
                  strokeWidth="4"
                />
                {/* Sıcak ışıklı pencereler */}
                {[0, 1, 2, 3, 4, 5].map((r) => (
                  <g key={r}>
                    <rect x={tw.x + 26} y={topY + 42 + r * 86} width="46" height="46" rx="5" fill={(r + idx) % 2 === 0 ? '#FDE047' : '#0F172A'} opacity={(r + idx) % 2 === 0 ? winGlow : 0.7} stroke={INK} strokeWidth="3" />
                    <rect x={tw.x + tw.w - 72} y={topY + 42 + r * 86} width="46" height="46" rx="5" fill={(r + idx) % 3 === 0 ? '#FDE047' : '#0F172A'} opacity={(r + idx) % 3 === 0 ? winGlow : 0.7} stroke={INK} strokeWidth="3" />
                  </g>
                ))}
              </g>
            );
          })}
          {/* Perspektifli şehir/sokak zemini */}
          <rect x="-220" y={GROUND_Y} width="1520" height="820" fill="#172033" stroke={INK} strokeWidth="5" />
          <line x1="-220" y1={GROUND_Y + 140} x2="1300" y2={GROUND_Y + 140} stroke="#334155" strokeWidth="4" strokeDasharray="48 36" />
          <line x1="-220" y1={GROUND_Y + 380} x2="1300" y2={GROUND_Y + 380} stroke="#334155" strokeWidth="4" />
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
          <rect x="-220" y="240" width="1520" height={GROUND_Y - 240} fill="#F9D89C" stroke={INK} strokeWidth="4" />
          {/* Pencere + gökyüzü */}
          <rect x="90" y="540" width="230" height="280" rx="8" fill="#BAE6FD" stroke="#FFFFFF" strokeWidth="14" />
          <rect x="90" y="540" width="230" height="280" rx="8" fill="none" stroke={INK} strokeWidth="4.5" />
          <line x1="205" y1="540" x2="205" y2="820" stroke={INK} strokeWidth="4" />
          <line x1="90" y1="680" x2="320" y2="680" stroke={INK} strokeWidth="4" />
          {/* Tablo */}
          <rect x="440" y="390" width="220" height="160" rx="8" fill="#FFFFFF" stroke="#92400E" strokeWidth="12" />
          <rect x="440" y="390" width="220" height="160" rx="8" fill="none" stroke={INK} strokeWidth="4" />
          <circle cx="510" cy="460" r="28" fill="#FBBF24" />
          <path d="M 460 525 L 540 465 L 635 525 Z" fill="#10B981" />
        </g>
        <g transform={`translate(${midOffsetX.toFixed(1)}, 0)`}>
          {/* Zemindeki halı & parke */}
          <rect x="-220" y={GROUND_Y} width="1520" height="820" fill="#E8997B" stroke={INK} strokeWidth="5" />
          <polygon points="80,1360 1000,1360 1120,1740 -40,1740" fill="#FDE68A" stroke={INK} strokeWidth="4.5" opacity="0.88" />
          {/* 3D Zemin lambası + duvar gölgesi */}
          <g transform="translate(880, 0)">
            <polygon points="-24,780 95,900 95,1320 -24,1320" fill="#1E1816" opacity="0.16" />
            <rect x="-10" y="830" width="20" height="490" fill="#334155" stroke={INK} strokeWidth="4" />
            <ellipse cx="0" cy="1320" rx="54" ry="16" fill="#475569" stroke={INK} strokeWidth="4" />
            <polygon points="-58,835 58,835 42,730 -42,730" fill="#FEF08A" stroke={INK} strokeWidth="4.5" strokeLinejoin="round" />
            <polygon points="-42,835 42,835 160,1320 -160,1320" fill="url(#w_lamp_glow)" opacity={lampFlicker + 0.55} />
          </g>
          {/* 3D Mavi/Turkuaz Koltuk */}
          <g transform="translate(540, 1290)">
            <CastShadow x={-20} y={40} rx={360} ry={34} skew={-26} opacity={0.22} />
            {/* Koltuk sırtlığı */}
            <rect x="-320" y="-230" width="640" height="150" rx="28" fill="#0284C7" stroke={INK} strokeWidth="5" />
            {/* Oturma minderleri */}
            <rect x="-310" y="-100" width="310" height="82" rx="18" fill="#38BDF8" stroke={INK} strokeWidth="4.5" />
            <rect x="0" y="-100" width="310" height="82" rx="18" fill="#38BDF8" stroke={INK} strokeWidth="4.5" />
            {/* Alt baza + kolçaklar */}
            <rect x="-320" y="-28" width="640" height="46" rx="10" fill="#0369A1" stroke={INK} strokeWidth="4.5" />
            <rect x="-360" y="-150" width="76" height="172" rx="24" fill="#0284C7" stroke={INK} strokeWidth="5" />
            <rect x="284" y="-150" width="76" height="172" rx="24" fill="#0284C7" stroke={INK} strokeWidth="5" />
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
          {/* Bina cephesi + saçak */}
          <rect x="-220" y="120" width="1520" height={GROUND_Y - 120} fill="#FDE68A" stroke={INK} strokeWidth="4.5" />
          <rect x="-220" y="40" width="1520" height="84" fill="#78350F" stroke={INK} strokeWidth="4.5" />
          {/* Üst & yan pencereler */}
          {[[60, 220], [820, 220], [60, 760], [820, 760]].map(([wx, wy], i) => (
            <g key={i}>
              <rect x={wx} y={wy} width="200" height="290" fill="#BAE6FD" stroke="#FFFFFF" strokeWidth="14" />
              <rect x={wx} y={wy} width="200" height="290" fill="none" stroke={INK} strokeWidth="4.5" />
              <polygon points={`${wx},${wy} ${wx + 120},${wy} ${wx + 30},${wy + 290} ${wx},${wy + 290}`} fill="#FFFFFF" opacity="0.35" />
            </g>
          ))}
        </g>
        <g transform={`translate(${midOffsetX.toFixed(1)}, 0)`}>
          {/* Karanlık giriş kapısı + duvara düşen sert 3D tente gölgesi */}
          <rect x="380" y="640" width="320" height={GROUND_Y - 640} fill="#FFFFFF" stroke={INK} strokeWidth="5" />
          <rect x="405" y="665" width="270" height={GROUND_Y - 665} fill="#1E182B" stroke={INK} strokeWidth="4" />
          {/* Tente gölgesi */}
          <polygon points="340,665 740,665 560,775 260,775" fill="#141024" opacity="0.32" />
          {/* Kırmızı 3D Tente */}
          <polygon points="340,565 740,565 770,665 310,665" fill="#EF4444" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
          {[370, 460, 550, 640].map((sx, idx) => (
            <rect key={idx} x={sx} y="568" width="44" height="94" fill="#FCA5A5" opacity="0.45" />
          ))}
          {/* Perspektif kaldırım karoları */}
          <rect x="-220" y={GROUND_Y} width="1520" height="820" fill="#CBD5E1" stroke={INK} strokeWidth="5" />
          <polygon points="380,1320 700,1320 420,1920 -100,1920" fill="#64748B" opacity="0.32" />
          {[-100, 180, 460, 740, 1020].map((lx, idx) => (
            <line key={idx} x1={lx} y1={GROUND_Y} x2={540 + (lx - 540) * 1.6} y2="2120" stroke="#94A3B8" strokeWidth="3.5" />
          ))}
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
          {/* Ay ışıklı pencere */}
          <rect x="110" y="310" width="240" height="300" rx="12" fill="#0F172A" stroke="#475569" strokeWidth="12" />
          <circle cx="270" cy="400" r="38" fill="#FEF08A" />
          <circle cx="255" cy="390" r="34" fill="#0F172A" />
          {/* Duvar gölgesi */}
          <polygon points="620,420 1050,620 1050,1320 620,1320" fill="#0F172A" opacity="0.32" />
        </g>
        <g transform={`translate(${midOffsetX.toFixed(1)}, 0)`}>
          {/* Yatak sol taraf */}
          <rect x="-120" y="880" width="520" height="440" rx="18" fill="#451A03" stroke={INK} strokeWidth="5" />
          <rect x="-100" y="1020" width="540" height="240" rx="20" fill="#93C5FD" stroke={INK} strokeWidth="5" />
          <rect x="140" y="960" width="220" height="90" rx="24" fill="#E0F2FE" stroke={INK} strokeWidth="4.5" />
          {/* 3D Komodin sağ taraf + Abajur + Telefon */}
          <rect x="650" y="980" width="330" height="340" rx="12" fill="#78350F" stroke={INK} strokeWidth="5" />
          <polygon points="980,980 1030,1010 1030,1320 980,1320" fill="#451A03" stroke={INK} strokeWidth="4.5" />
          <rect x="690" y="1040" width="250" height="90" rx="8" fill="#92400E" stroke={INK} strokeWidth="3.5" />
          {/* Abajur */}
          <rect x="755" y="860" width="44" height="120" rx="8" fill="#94A3B8" stroke={INK} strokeWidth="4" />
          <polygon points="690,860 864,860 842,710 712,710" fill="#FEF9C3" stroke={INK} strokeWidth="4.5" />
          {/* Parlayan Telefon */}
          <rect x="850" y="936" width="82" height="46" rx="8" fill="#1E293B" stroke={INK} strokeWidth="4" transform="rotate(-12 890 958)" />
          <rect x="858" y="942" width="66" height="34" rx="4" fill="#38BDF8" transform="rotate(-12 890 958)" />
          {/* Ahşap zemin */}
          <rect x="-220" y={GROUND_Y} width="1520" height="820" fill="#3F2E21" stroke={INK} strokeWidth="5" />
        </g>
      </g>
    );
  }

  if (id === 'anatomy_tunnel') {
    const pulse = Math.sin(t * 3.5) * 14;
    const rings = [0, 1, 2, 3, 4, 5, 6];
    const cols = ['#881337', '#9F1239', '#BE123C', '#E11D48', '#F43F5E', '#FB7185', '#FDA4AF'];
    return (
      <g>
        <g transform={`translate(${bgOffsetX.toFixed(1)}, 0)`}>
          <rect x="-220" y="-200" width="1520" height="2320" fill="#4C0519" />
          {rings.map((rIdx) => {
            const sc = 1.35 - rIdx * 0.16 + Math.sin(t * 2 + rIdx * 0.4) * 0.02;
            return (
              <g key={rIdx} transform={`translate(540, 860) scale(${sc.toFixed(3)})`}>
                <circle cx="0" cy="0" r="640" fill={cols[rIdx % cols.length]} stroke={INK} strokeWidth="4" opacity="0.92" />
              </g>
            );
          })}
          {/* Derinlik merkezi */}
          <circle cx="540" cy="860" r={160 + pulse * 0.4} fill="#2A0310" stroke={INK} strokeWidth="5" />
        </g>
        <g transform={`translate(${midOffsetX.toFixed(1)}, 0)`}>
          {/* Üst damak / sinir köprüsü */}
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
          <rect x="-220" y="240" width="1520" height={GROUND_Y - 240} fill="#CFFAFE" stroke={INK} strokeWidth="4.5" />
          {/* Laboratuvar ekranı */}
          <rect x="610" y="420" width="380" height="250" rx="16" fill="#0F172A" stroke="#334155" strokeWidth="10" />
          <polyline
            points="645,560 700,510 755,585 820,475 885,550 950,505"
            fill="none"
            stroke="#22D3EE"
            strokeWidth="7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Raf & deney şişeleri */}
          <rect x="90" y="540" width="390" height="22" rx="6" fill="#64748B" stroke={INK} strokeWidth="4" />
          <rect x="130" y="420" width="60" height="120" rx="14" fill="#38BDF8" stroke={INK} strokeWidth="4" />
          <circle cx="160" cy={500 - bubbleRise * 0.6} r="7" fill="#FFFFFF" />
          <rect x="230" y="445" width="54" height="95" rx="12" fill="#A855F7" stroke={INK} strokeWidth="4" />
          <polygon points="350,415 390,415 430,540 310,540" fill="#4ADE80" stroke={INK} strokeWidth="4" />
        </g>
        <g transform={`translate(${midOffsetX.toFixed(1)}, 0)`}>
          <rect x="-220" y={GROUND_Y} width="1520" height="820" fill="#94A3B8" stroke={INK} strokeWidth="5" />
          <rect x="80" y="1140" width="920" height="180" rx="12" fill="#F8FAFC" stroke={INK} strokeWidth="5" />
          <rect x="80" y="1140" width="920" height="36" rx="8" fill="#0EA5E9" stroke={INK} strokeWidth="4.5" />
        </g>
      </g>
    );
  }

  if (id === 'historic_workshop') {
    return (
      <g>
        <g transform={`translate(${bgOffsetX.toFixed(1)}, 0)`}>
          <rect x="-220" y="-200" width="1520" height="2320" fill="#FEF3C7" />
          <rect x="-220" y="210" width="1520" height={GROUND_Y - 210} fill="#D97706" stroke={INK} strokeWidth="4.5" opacity="0.25" />
          <rect x="-220" y="210" width="1520" height={GROUND_Y - 210} fill="#FDE68A" stroke={INK} strokeWidth="4.5" />
          {/* Kemerli atölye penceresi */}
          <path d="M 110 720 L 110 410 A 140 140 0 0 1 390 410 L 390 720 Z" fill="#BAE6FD" stroke="#78350F" strokeWidth="14" />
          <path d="M 110 720 L 110 410 A 140 140 0 0 1 390 410 L 390 720 Z" fill="none" stroke={INK} strokeWidth="4.5" />
          {/* Duvara iğneli taslak kağıdı */}
          <rect x="640" y="390" width="320" height="230" rx="8" fill="#1D4ED8" stroke="#FFFFFF" strokeWidth="10" />
          <rect x="640" y="390" width="320" height="230" rx="8" fill="none" stroke={INK} strokeWidth="4" />
          <circle cx="800" cy="505" r="64" fill="none" stroke="#93C5FD" strokeWidth="4" strokeDasharray="8 6" />
          <line x1="690" y1="505" x2="910" y2="505" stroke="#93C5FD" strokeWidth="3.5" />
        </g>
        <g transform={`translate(${midOffsetX.toFixed(1)}, 0)`}>
          <rect x="-220" y={GROUND_Y} width="1520" height="820" fill="#92400E" stroke={INK} strokeWidth="5" />
          {/* Ahşap usta masası */}
          <rect x="110" y="1140" width="860" height="44" rx="8" fill="#B45309" stroke={INK} strokeWidth="5" />
          <rect x="160" y="1184" width="48" height="136" fill="#78350F" stroke={INK} strokeWidth="4.5" />
          <rect x="872" y="1184" width="48" height="136" fill="#78350F" stroke={INK} strokeWidth="4.5" />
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
          {/* Büyük vitrin penceresi */}
          <rect x="70" y="340" width="480" height="580" rx="14" fill="#BAE6FD" stroke="#78350F" strokeWidth="14" />
          <rect x="70" y="340" width="480" height="580" rx="14" fill="none" stroke={INK} strokeWidth="4.5" />
          {/* Menü tahtası */}
          <rect x="620" y="350" width="380" height="270" rx="10" fill="#1E293B" stroke="#92400E" strokeWidth="14" />
          <rect x="620" y="350" width="380" height="270" rx="10" fill="none" stroke={INK} strokeWidth="4" />
          <text x="810" y="420" textAnchor="middle" fill="#FACC15" fontSize="34" fontWeight="900" fontFamily="'Segoe UI', Arial, sans-serif">COFFEE MENU</text>
          <line x1="670" y1="455" x2="950" y2="455" stroke="#475569" strokeWidth="4" />
          <line x1="670" y1="510" x2="910" y2="510" stroke="#475569" strokeWidth="4" />
          <line x1="670" y1="565" x2="930" y2="565" stroke="#475569" strokeWidth="4" />
        </g>
        <g transform={`translate(${midOffsetX.toFixed(1)}, 0)`}>
          <rect x="-220" y={GROUND_Y} width="1520" height="820" fill="#B45309" stroke={INK} strokeWidth="5" />
          <rect x="610" y="1060" width="450" height="260" rx="10" fill="#78350F" stroke={INK} strokeWidth="5" />
          <rect x="590" y="1032" width="490" height="36" rx="8" fill="#FDE68A" stroke={INK} strokeWidth="4.5" />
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
          <polygon points={`${180 + rayDrift},-160 ${440 + rayDrift},-160 220,1600 -40,1600`} fill="#E0F2FE" opacity="0.14" />
          <polygon points={`${660 - rayDrift},-160 ${920 - rayDrift},-160 1020,1600 720,1600`} fill="#BAE6FD" opacity="0.11" />
        </g>
        <g transform={`translate(${midOffsetX.toFixed(1)}, 0)`}>
          <path d="M -220 1350 Q 140 1260 440 1340 Q 760 1250 1300 1350 L 1300 2120 L -220 2120 Z" fill="#1E3A5F" stroke={INK} strokeWidth="5" />
          <path d="M -220 1430 Q 240 1370 580 1440 Q 920 1360 1300 1440 L 1300 2120 L -220 2120 Z" fill="#0F172A" stroke={INK} strokeWidth="4.5" />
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
          {/* 3D Halkalı Gezegen */}
          <g transform="translate(800, 440) rotate(-18)">
            <ellipse cx="0" cy="0" rx="210" ry="52" fill="none" stroke="#FDE047" strokeWidth="18" opacity="0.82" />
            <circle cx="0" cy="0" r="108" fill="#F97316" stroke={INK} strokeWidth="5" />
            <path d="M -30 -104 A 108 108 0 0 1 70 84 A 96 108 0 0 0 -30 -104 Z" fill="#C2410C" opacity="0.55" />
            <path d="M -204 8 A 210 52 0 0 0 204 8" fill="none" stroke="#FACC15" strokeWidth="18" />
          </g>
        </g>
        {/* Ön gezegen yüzeyi */}
        <path d="M -220 1360 Q 540 1230 1300 1360 L 1300 2120 L -220 2120 Z" fill="#312E81" stroke={INK} strokeWidth="5" />
      </g>
    );
  }

  if (id === 'office_boardroom') {
    return (
      <g>
        <g transform={`translate(${bgOffsetX.toFixed(1)}, 0)`}>
          <rect x="-220" y="-200" width="1520" height="2320" fill="#E2E8F0" />
          {/* Cam ofis duvarı & şehir silüeti */}
          <rect x="60" y="240" width="960" height="720" rx="12" fill="#BAE6FD" stroke="#334155" strokeWidth="14" />
          <rect x="140" y="540" width="160" height="420" fill="#64748B" opacity="0.45" />
          <rect x="360" y="420" width="180" height="540" fill="#475569" opacity="0.45" />
          <rect x="610" y="490" width="170" height="470" fill="#64748B" opacity="0.45" />
          <line x1="540" y1="240" x2="540" y2="960" stroke="#334155" strokeWidth="10" />
        </g>
        <g transform={`translate(${midOffsetX.toFixed(1)}, 0)`}>
          <rect x="-220" y={GROUND_Y} width="1520" height="820" fill="#475569" stroke={INK} strokeWidth="5" />
          <rect x="120" y="1140" width="840" height="180" rx="14" fill="#92400E" stroke={INK} strokeWidth="5" />
          <rect x="100" y="1116" width="880" height="36" rx="10" fill="#B45309" stroke={INK} strokeWidth="4.5" />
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
          <path d="M -220 1120 Q 180 940 560 1080 Q 920 920 1300 1100 L 1300 1400 L -220 1400 Z" fill="#4ADE80" stroke={INK} strokeWidth="4.5" />
        </g>
        <g transform={`translate(${midOffsetX.toFixed(1)}, 0)`}>
          {/* 3D Ağaçlar + zemin gölgeleri */}
          {[140, 920].map((tx, idx) => (
            <g key={idx}>
              <CastShadow x={tx - 50} y={GROUND_Y + 24} rx={120} ry={22} skew={-38} opacity={0.22} />
              <rect x={tx - 24} y="880" width="48" height="440" fill="#78350F" stroke={INK} strokeWidth="4.5" />
              <g transform={`translate(${tx}, 820) rotate(${(sway * (idx === 0 ? 0.25 : -0.25)).toFixed(2)})`}>
                <circle cx="0" cy="-40" r="120" fill="#16A34A" stroke={INK} strokeWidth="5" />
                <circle cx="-65" cy="20" r="82" fill="#22C55E" stroke={INK} strokeWidth="4.5" />
                <circle cx="68" cy="18" r="86" fill="#15803D" stroke={INK} strokeWidth="4.5" />
              </g>
            </g>
          ))}
          <rect x="-220" y={GROUND_Y} width="1520" height="820" fill="#22C55E" stroke={INK} strokeWidth="5" />
          <polygon points="440,1320 640,1320 820,2020 260,2020" fill="#FDE68A" stroke={INK} strokeWidth="4" />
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
          <circle cx="540" cy="680" r="170" fill="#FEF08A" opacity="0.88" />
          <path d="M -220 1200 L -220 900 L 20 900 L 20 760 L 180 760 L 180 960 L 360 960 L 360 800 L 520 800 L 520 950 L 720 950 L 720 740 L 900 740 L 900 940 L 1300 940 L 1300 1200 Z" fill="#1E1B4B" opacity="0.65" />
        </g>
        <g transform={`translate(${midOffsetX.toFixed(1)}, 0)`}>
          <rect x="-220" y="1140" width="1520" height="180" fill="#475569" stroke={INK} strokeWidth="5" />
          <rect x="-220" y={GROUND_Y} width="1520" height="820" fill="#334155" stroke={INK} strokeWidth="5" />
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
          {/* Kara tahta */}
          <rect x="110" y="340" width="660" height="390" rx="12" fill="#064E3B" stroke="#92400E" strokeWidth="16" />
          <rect x="110" y="340" width="660" height="390" rx="12" fill="none" stroke={INK} strokeWidth="4.5" />
          {/* Duvar saati */}
          <g transform="translate(900, 440)">
            <circle cx="0" cy="0" r="68" fill="#FFFFFF" stroke={INK} strokeWidth="6" />
            <line x1="0" y1="0" x2="0" y2="-40" stroke={INK} strokeWidth="6" strokeLinecap="round" transform={`rotate(${(secAngle * 0.2).toFixed(1)})`} />
            <line x1="0" y1="0" x2="34" y2="0" stroke="#DC2626" strokeWidth="4" strokeLinecap="round" transform={`rotate(${secAngle.toFixed(1)})`} />
          </g>
        </g>
        <g transform={`translate(${midOffsetX.toFixed(1)}, 0)`}>
          <rect x="-220" y={GROUND_Y} width="1520" height="820" fill="#D97706" stroke={INK} strokeWidth="5" opacity="0.72" />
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
        <rect x="-220" y={GROUND_Y} width="760" height="820" fill="#FCA5A5" stroke={INK} strokeWidth="5" />
        <rect x="540" y={GROUND_Y} width="760" height="820" fill="#93C5FD" stroke={INK} strokeWidth="5" />
      </g>
    </g>
  );
};
