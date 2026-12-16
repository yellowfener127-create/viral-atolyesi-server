import React from 'react';
import { interpolate, spring } from 'remotion';
import { FrontCartoonPuppet } from './FrontCartoonPuppet.jsx';

const INK = '#221C1A';

/**
 * 10 Hesap için 10 Sabit Marka Maskotu (Her hesabın kendi benzersiz başrol karakteri).
 * Nişten sonra hangi hesap seçilirse, o videoda bu karakter otomatik HOST_MASCOT olarak atanır.
 */
export const ACCOUNT_MASCOTS = {
  EPOCH: {
    label: 'EPOCH',
    skinColor: '#F3CFB6',
    age: 'adult',
    build: 'normal',
    hairStyle: 'short',
    hairColor: '#2B1F1B',
    headwear: 'none',
    glasses: 'round',
    facialHair: 'none',
    outfit: 'hoodie',
    topColor: '#9F1239',
    innerColor: '#F8FAFC',
    bottomColor: '#1E293B',
    shoeColor: '#F1F5F9',
    accentColor: '#FACC15'
  },
  LOGIC: {
    label: 'LOGIC',
    skinColor: '#F6D8C4',
    age: 'adult',
    build: 'normal',
    hairStyle: 'buzz',
    hairColor: '#CBD5E1',
    headwear: 'beanie',
    headwearColor: '#E2E8F0',
    glasses: 'round',
    facialHair: 'none',
    outfit: 'hoodie',
    topColor: '#F1F5F9',
    innerColor: '#CBD5E1',
    bottomColor: '#1E3A5F',
    shoeColor: '#F8FAFC',
    accentColor: '#F59E0B'
  },
  CHAOS: {
    label: 'CHAOS',
    skinColor: '#E8B896',
    age: 'adult',
    build: 'normal',
    hairStyle: 'spiky',
    hairColor: '#1F1A17',
    headwear: 'none',
    glasses: 'none',
    facialHair: 'none',
    outfit: 'hoodie',
    topColor: '#EA580C',
    innerColor: '#FDE047',
    bottomColor: '#1E293B',
    shoeColor: '#FFFFFF',
    accentColor: '#FACC15'
  },
  SIGNAL: {
    label: 'SIGNAL',
    skinColor: '#F3CFB6',
    age: 'adult',
    build: 'slim',
    hairStyle: 'short',
    hairColor: '#3B2720',
    headwear: 'headband',
    headwearColor: '#0284C7',
    glasses: 'square',
    facialHair: 'none',
    outfit: 'jacket',
    topColor: '#0284C7',
    innerColor: '#F8FAFC',
    bottomColor: '#0F172A',
    shoeColor: '#E2E8F0',
    accentColor: '#38BDF8'
  },
  THERAPY: {
    label: 'THERAPY',
    skinColor: '#F6D8C4',
    age: 'adult',
    build: 'normal',
    hairStyle: 'bob',
    hairColor: '#4A3228',
    headwear: 'none',
    glasses: 'none',
    facialHair: 'none',
    outfit: 'hoodie',
    topColor: '#10B981',
    innerColor: '#ECFDF5',
    bottomColor: '#1E3A5F',
    shoeColor: '#F8FAFC',
    accentColor: '#34D399'
  },
  NEURO: {
    label: 'NEURO',
    skinColor: '#E8B896',
    age: 'adult',
    build: 'normal',
    hairStyle: 'curly',
    hairColor: '#1E1B4B',
    headwear: 'none',
    glasses: 'square',
    facialHair: 'none',
    outfit: 'hoodie',
    topColor: '#7C3AED',
    innerColor: '#EDE9FE',
    bottomColor: '#1E293B',
    shoeColor: '#F8FAFC',
    accentColor: '#A78BFA'
  },
  ORIGIN: {
    label: 'ORIGIN',
    skinColor: '#F3CFB6',
    age: 'adult',
    build: 'normal',
    hairStyle: 'short',
    hairColor: '#5C3D2E',
    headwear: 'cap',
    headwearColor: '#B45309',
    glasses: 'none',
    facialHair: 'stubble',
    outfit: 'hoodie',
    topColor: '#D97706',
    innerColor: '#FEF3C7',
    bottomColor: '#1E293B',
    shoeColor: '#F8FAFC',
    accentColor: '#FBBF24'
  },
  CHRONO: {
    label: 'CHRONO',
    skinColor: '#F6D8C4',
    age: 'adult',
    build: 'normal',
    hairStyle: 'short',
    hairColor: '#334155',
    headwear: 'none',
    glasses: 'round',
    facialHair: 'none',
    outfit: 'jacket',
    topColor: '#1D4ED8',
    innerColor: '#F8FAFC',
    bottomColor: '#0F172A',
    shoeColor: '#E2E8F0',
    accentColor: '#60A5FA'
  },
  COSMOS: {
    label: 'COSMOS',
    skinColor: '#F3CFB6',
    age: 'adult',
    build: 'normal',
    hairStyle: 'short',
    hairColor: '#3B2720',
    headwear: 'none',
    glasses: 'none',
    facialHair: 'none',
    outfit: 'hoodie',
    topColor: '#DC2626',
    innerColor: '#FEF2F2',
    bottomColor: '#1E3A5F',
    shoeColor: '#F8FAFC',
    accentColor: '#FACC15'
  },
  BIO: {
    label: 'BIO',
    skinColor: '#E8B896',
    age: 'adult',
    build: 'normal',
    hairStyle: 'ponytail',
    hairColor: '#3B2720',
    headwear: 'none',
    glasses: 'none',
    facialHair: 'none',
    outfit: 'hoodie',
    topColor: '#059669',
    innerColor: '#ECFDF5',
    bottomColor: '#1E293B',
    shoeColor: '#F8FAFC',
    accentColor: '#FDE047'
  }
};

export function getMascotForAccount(accountKey) {
  const k = String(accountKey || '').trim().toUpperCase();
  if (ACCOUNT_MASCOTS[k]) return ACCOUNT_MASCOTS[k];
  if (k.includes('LOGIC')) return ACCOUNT_MASCOTS.LOGIC;
  if (k.includes('SIGNAL')) return ACCOUNT_MASCOTS.SIGNAL;
  if (k.includes('NEURO')) return ACCOUNT_MASCOTS.NEURO;
  if (k.includes('ORIGIN')) return ACCOUNT_MASCOTS.ORIGIN;
  if (k.includes('CHRONO') || k.includes('CHORONO')) return ACCOUNT_MASCOTS.CHRONO;
  if (k.includes('COSMOS')) return ACCOUNT_MASCOTS.COSMOS;
  if (k.includes('BIO')) return ACCOUNT_MASCOTS.BIO;
  if (k.includes('CHAOS')) return ACCOUNT_MASCOTS.CHAOS;
  if (k.includes('THERAPY')) return ACCOUNT_MASCOTS.THERAPY;
  return ACCOUNT_MASCOTS.EPOCH;
}

/**
 * Gerçek 2.5D Yönlü Düşen Zemin Gölgesi.
 */
export const CastShadow = ({ x = 540, y = 1480, rx = 115, ry = 26, skew = -32, opacity = 0.24 }) => (
  <g transform={`translate(${x}, ${y}) skewX(${skew})`}>
    <ellipse cx="0" cy="0" rx={rx} ry={ry} fill="#141024" opacity={opacity} />
  </g>
);

/**
 * 2.5D Derinlikli Stüdyo / Oda / Dış Mekân Arka Planı (Perspektifli Karo Zemin + Panelli Duvar + Işık Huzmesi).
 */
export const StudioBackdrop25D = ({
  wallColor = '#735CDD',
  panelColor = '#846EE8',
  upperBg = '#DCD8E8',
  floorColor = '#6652C7',
  floorLineColor = '#4D3B9E',
  groundY = 1460,
  wallTopY = 310,
  panels = true,
  sunbeam = false,
  lampCone = false,
  t = 0
}) => {
  const beamPulse = 0.18 + Math.sin(t * 2.2) * 0.04;
  return (
    <g>
      <rect x="-180" y="-180" width="1440" height="2280" fill={upperBg} />
      {/* Ana duvar */}
      <rect x="-180" y={wallTopY} width="1440" height={groundY - wallTopY} fill={wallColor} stroke={INK} strokeWidth="4" />
      {/* Dikey stüdyo duvar panelleri */}
      {panels ? [110, 390, 690, 970].map((px, i) => (
        <g key={i}>
          <rect x={px} y={wallTopY - 6} width="26" height={groundY - wallTopY + 6} fill={panelColor} stroke={INK} strokeWidth="3.5" />
          <rect x={px - 10} y={wallTopY} width="10" height={groundY - wallTopY} fill="#141024" opacity="0.14" />
        </g>
      )) : null}
      {/* Perspektifli 2.5D zemin */}
      <rect x="-180" y={groundY} width="1440" height={2120 - groundY} fill={floorColor} stroke={INK} strokeWidth="4.5" />
      {[0.18, 0.42, 0.72].map((ratio, idx) => {
        const yLine = groundY + (1920 - groundY) * ratio;
        return <line key={`h${idx}`} x1="-180" y1={yLine} x2="1260" y2={yLine} stroke={floorLineColor} strokeWidth="3.5" opacity="0.6" />;
      })}
      {[-120, 140, 400, 680, 940, 1200].map((xTop, idx) => {
        const xBot = 540 + (xTop - 540) * 1.55;
        return <line key={`v${idx}`} x1={xTop} y1={groundY} x2={xBot} y2="2120" stroke={floorLineColor} strokeWidth="3.5" opacity="0.55" />;
      })}
      {/* Üst duvar yumuşak ışık düşüşü */}
      {sunbeam ? (
        <g opacity={beamPulse}>
          <polygon points="1080,-120 720,-120 120,1650 680,1650" fill="#FFFBEB" />
          <circle cx="910" cy="180" r="190" fill="#FEF08A" opacity="0.7" />
        </g>
      ) : null}
      {lampCone ? (
        <g opacity={beamPulse + 0.06}>
          <polygon points="540,120 120,1700 960,1700" fill="#FEF3C7" />
        </g>
      ) : null}
    </g>
  );
};

/**
 * Sarı Çerçeveli, Duvara Gerçek Gölge Atan Canlı Sunum Tahtası.
 */
export const PresentationBoard = ({
  x = 540,
  y = 820,
  width = 840,
  height = 540,
  title = '',
  subtitle = '',
  counterFrom = null,
  counterTo = null,
  counterPrefix = '',
  counterSuffix = '',
  leftColTitle = '',
  rightColTitle = '',
  borderColor = '#FACC15',
  accentColor = '#F97316',
  localFrame = 0,
  fps = 30,
  progress = 0,
  children = null
}) => {
  const pop = spring({ frame: Math.max(0, Number(localFrame) || 0), fps, config: { damping: 14 } });
  const sc = interpolate(pop, [0, 1], [0.92, 1]);
  const bx = -width / 2;
  const by = -height / 2;
  const hasCounter = Number.isFinite(Number(counterTo));
  const curVal = hasCounter
    ? Math.round(interpolate(Math.min(1, progress * 1.5), [0, 1], [Number(counterFrom) || 0, Number(counterTo)]))
    : null;
  const formattedVal = curVal != null ? `${counterPrefix}${curVal.toLocaleString('en-US')}${counterSuffix}` : '';

  return (
    <g transform={`translate(${x}, ${y}) scale(${sc.toFixed(4)})`}>
      {/* Duvara düşen yumuşak 2.5D gölge */}
      <rect x={bx - 26} y={by + 28} width={width} height={height} rx="22" fill="#141024" opacity="0.28" />
      {/* Sarı dış çerçeve + beyaz tahta */}
      <rect x={bx} y={by} width={width} height={height} rx="20" fill="#F8FAFC" stroke={borderColor} strokeWidth="18" />
      <rect x={bx - 9} y={by - 9} width={width + 18} height={height + 18} rx="26" fill="none" stroke={INK} strokeWidth="4.5" />
      {leftColTitle || rightColTitle ? (
        <g>
          <line x1="0" y1={by + 24} x2="0" y2={by + height - 24} stroke="#CBD5E1" strokeWidth="4" />
          <text x={-width / 4} y={by + 74} textAnchor="middle" fill="#4338CA" fontSize="34" fontWeight="900" fontFamily="'Segoe UI', Arial, sans-serif">
            {String(leftColTitle).slice(0, 18)}
          </text>
          <text x={width / 4} y={by + 74} textAnchor="middle" fill="#4338CA" fontSize="34" fontWeight="900" fontFamily="'Segoe UI', Arial, sans-serif">
            {String(rightColTitle).slice(0, 18)}
          </text>
          {hasCounter ? (
            <text x={width / 4} y={by + 220} textAnchor="middle" fill={accentColor} stroke={INK} strokeWidth="4" paintOrder="stroke fill" fontSize="78" fontWeight="900" fontFamily="'Segoe UI', Arial, sans-serif">
              {formattedVal}
            </text>
          ) : null}
        </g>
      ) : (
        <g>
          {hasCounter ? (
            <text x="0" y={subtitle ? -10 : 28} textAnchor="middle" fill={accentColor} stroke={INK} strokeWidth="4" paintOrder="stroke fill" fontSize="104" fontWeight="900" fontFamily="'Segoe UI', Arial, sans-serif">
              {formattedVal}
            </text>
          ) : title ? (
            <text x="0" y={subtitle ? -18 : 16} textAnchor="middle" fill="#4338CA" fontSize={String(title).length > 18 ? '44' : '58'} fontWeight="900" fontFamily="'Segoe UI', Arial, sans-serif">
              {String(title).slice(0, 32)}
            </text>
          ) : null}
          {subtitle ? (
            <text x="0" y={hasCounter ? 86 : 64} textAnchor="middle" fill="#475569" fontSize="34" fontWeight="800" fontFamily="'Segoe UI', Arial, sans-serif">
              {String(subtitle).slice(0, 40)}
            </text>
          ) : null}
        </g>
      )}
      {children}
    </g>
  );
};

/**
 * Çizgi Roman Patlama Balonu (ör. "ACHOO!", "BOOM!", "WAIT!", "%18-35").
 */
export const ComicBurst = ({ x = 540, y = 480, text = 'WAIT!', fill = '#FACC15', textColor = '#FFFFFF', scale = 1, localFrame = 0, fps = 30 }) => {
  const pop = spring({ frame: Math.max(0, Number(localFrame) || 0), fps, config: { damping: 10, stiffness: 180 } });
  const sc = scale * interpolate(pop, [0, 1], [0.4, 1]);
  const pts = [];
  const spikes = 14;
  for (let i = 0; i < spikes * 2; i++) {
    const a = (i * Math.PI) / spikes;
    const rx = i % 2 === 0 ? 250 : 165;
    const ry = i % 2 === 0 ? 118 : 74;
    pts.push(`${(Math.cos(a) * rx).toFixed(1)},${(Math.sin(a) * ry).toFixed(1)}`);
  }
  return (
    <g transform={`translate(${x}, ${y}) scale(${sc.toFixed(4)})`}>
      <polygon points={pts.join(' ')} fill="#141024" opacity="0.24" transform="translate(-10, 12)" />
      <polygon points={pts.join(' ')} fill={fill} stroke={INK} strokeWidth="6" strokeLinejoin="round" />
      <text x="0" y="22" textAnchor="middle" fill={textColor} stroke={INK} strokeWidth="7" paintOrder="stroke fill" fontSize="64" fontWeight="900" fontFamily="'Segoe UI', Arial, sans-serif">
        {String(text || '').slice(0, 14)}
      </text>
    </g>
  );
};

/**
 * Temiz Konuşma Balonu (karakterin üstünde, yüzü kapatmaz).
 */
export const SpeechBubble = ({ x = 540, y = 520, text = '', color = '#4338CA', tailDir = 'left', localFrame = 0, fps = 30 }) => {
  if (!text) return null;
  const pop = spring({ frame: Math.max(0, Number(localFrame) || 0), fps, config: { damping: 14 } });
  const sc = interpolate(pop, [0, 1], [0.7, 1]);
  const clean = String(text).slice(0, 28);
  const w = Math.max(240, clean.length * 19 + 76);
  const h = 92;
  const tailX = tailDir === 'right' ? w * 0.22 : -w * 0.22;
  return (
    <g transform={`translate(${x}, ${y}) scale(${sc.toFixed(4)})`}>
      <rect x={-w / 2 - 8} y={-h / 2 + 10} width={w} height={h} rx="24" fill="#141024" opacity="0.20" />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx="22" fill="#FFFFFF" stroke={INK} strokeWidth="5" />
      <polygon points={`${tailX - 16},${h / 2 - 2} ${tailX + 14},${h / 2 - 2} ${tailX - 18},${h / 2 + 32}`} fill="#FFFFFF" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
      <rect x={tailX - 20} y={h / 2 - 10} width="40" height="12" fill="#FFFFFF" />
      <text x="0" y="10" textAnchor="middle" fill={color} fontSize="30" fontWeight="900" fontFamily="'Segoe UI', Arial, sans-serif">
        {clean}
      </text>
    </g>
  );
};

/**
 * Uçuşan Parçacıklar (dolar banknotları, baloncuklar, Zzz, yıldızlar).
 */
export const FloatingParticles = ({ kind = 'bills', t = 0, count = 7 }) => {
  const items = Array.from({ length: count }, (_, i) => i);
  return (
    <g>
      {items.map((i) => {
        const px = 90 + ((i * 193) % 900);
        const speed = 75 + (i % 3) * 35;
        const py = ((i * 290 + t * speed) % 1980) - 100;
        const rot = Math.sin(t * 2.4 + i) * 18;
        if (kind === 'bubbles') {
          const r = 14 + (i % 3) * 8;
          return <circle key={i} cx={px} cy={1900 - py} r={r} fill="#E0F2FE" stroke={INK} strokeWidth="3.5" opacity="0.85" />;
        }
        if (kind === 'zzz') {
          return (
            <text key={i} x={px} y={1200 - (py % 650)} fill="#60A5FA" stroke={INK} strokeWidth="4" paintOrder="stroke fill" fontSize={36 + (i % 3) * 12} fontWeight="900" fontFamily="'Segoe UI', Arial, sans-serif">
              Z
            </text>
          );
        }
        // Default: green cartoon dollar bills
        return (
          <g key={i} transform={`translate(${px}, ${py}) rotate(${rot.toFixed(1)})`}>
            <rect x="-62" y="-32" width="124" height="64" rx="10" fill="#4ADE80" stroke={INK} strokeWidth="4.5" />
            <rect x="-50" y="-22" width="100" height="44" rx="5" fill="#86EFAC" stroke={INK} strokeWidth="2.5" />
            <circle cx="0" cy="0" r="16" fill="#4ADE80" stroke={INK} strokeWidth="3" />
            <text x="0" y="7" textAnchor="middle" fill={INK} fontSize="22" fontWeight="900">$</text>
          </g>
        );
      })}
    </g>
  );
};

/**
 * Otomatik 2.5D Yönlü Gölge Atan Marka Maskotu.
 */
export const MascotPuppet = ({ x = 540, y = 1480, scale = 1.08, shadow = true, ...rest }) => (
  <g>
    {shadow ? <CastShadow x={x - 28 * scale} y={y + 8} rx={110 * scale} ry={24 * scale} skew={-34} opacity={0.26} /> : null}
    <FrontCartoonPuppet x={x} y={y} scale={scale} {...rest} />
  </g>
);
