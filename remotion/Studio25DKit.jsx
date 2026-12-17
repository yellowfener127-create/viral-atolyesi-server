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
 * 2.5D Derinlikli Stüdyo Arka Planı (Perspektifli Karo Zemin + Panelli Duvar + Işık Huzmesi).
 * Hem wallColor hem wallTop/wallBottom, hem floorColor hem tileColor prop'larını destekler.
 */
export const StudioBackdrop25D = ({
  wallColor = '',
  wallTop = '#5B4B9E',
  wallBottom = '',
  panelColor = '',
  upperBg = '#E8E4F3',
  floorColor = '#312E59',
  floorLineColor = '',
  tileColor = '',
  accentColor = '',
  groundY = 1320,
  wallTopY = 260,
  panels = true,
  sunbeam = false,
  lampCone = false,
  t = 0
}) => {
  const beamPulse = 0.16 + Math.sin(t * 2.2) * 0.04;
  const mainWall = wallColor || wallTop || '#5B4B9E';
  const mainPanel = panelColor || accentColor || wallBottom || '#6E5DB5';
  const lineCol = floorLineColor || tileColor || '#4C4682';
  return (
    <g>
      <rect x="-180" y="-180" width="1440" height="2280" fill={upperBg} />
      {/* Ana duvar */}
      <rect x="-180" y={wallTopY} width="1440" height={groundY - wallTopY} fill={mainWall} stroke={INK} strokeWidth="4" />
      {/* Dikey stüdyo duvar panelleri */}
      {panels ? [110, 390, 690, 970].map((px, i) => (
        <g key={i}>
          <rect x={px} y={wallTopY - 6} width="26" height={groundY - wallTopY + 6} fill={mainPanel} stroke={INK} strokeWidth="3.5" opacity="0.88" />
          <rect x={px - 10} y={wallTopY} width="10" height={groundY - wallTopY} fill="#141024" opacity="0.14" />
        </g>
      )) : null}
      {/* Perspektifli 2.5D zemin */}
      <rect x="-180" y={groundY} width="1440" height={2120 - groundY} fill={floorColor} stroke={INK} strokeWidth="4.5" />
      {[0.18, 0.42, 0.72].map((ratio, idx) => {
        const yLine = groundY + (1920 - groundY) * ratio;
        return <line key={`h${idx}`} x1="-180" y1={yLine} x2="1260" y2={yLine} stroke={lineCol} strokeWidth="3.5" opacity="0.55" />;
      })}
      {[-120, 140, 400, 680, 940, 1200].map((xTop, idx) => {
        const xBot = 540 + (xTop - 540) * 1.55;
        return <line key={`v${idx}`} x1={xTop} y1={groundY} x2={xBot} y2="2120" stroke={lineCol} strokeWidth="3.5" opacity="0.5" />;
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
 * DİKKAT: (x, y) sol-üst köşedir (varsayılan x=120, y=240, width=840, height=520).
 * children tahtanın iç koordinatında (0..width, 0..height) güvenli clipPath içinde render edilir.
 */
export const PresentationBoard = ({
  x = 120,
  y = 240,
  width = 840,
  height = 520,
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
  frame = null,
  fps = 30,
  progress = 0,
  children = null
}) => {
  const f = frame != null ? Number(frame) : Number(localFrame) || 0;
  const pop = spring({ frame: Math.max(0, f), fps, config: { damping: 14 } });
  const sc = interpolate(pop, [0, 1], [0.94, 1]);
  // Tahta ekran sınırlarının içine güvenli şekilde kilitlenir
  const safeW = Math.max(360, Math.min(920, Number(width) || 840));
  const safeH = Math.max(260, Math.min(620, Number(height) || 520));
  const safeX = Math.max(70, Math.min(1010 - safeW, Number(x) || 120));
  const safeY = Math.max(150, Math.min(960 - safeH, Number(y) || 240));
  const cx = safeX + safeW / 2;
  const cy = safeY + safeH / 2;
  const clipId = `pb_clip_${Math.round(safeX)}_${Math.round(safeY)}_${Math.round(safeW)}`;

  // KRİTİK FIX: counterTo null/undefined/'' iken Number(null)===0 yüzünden 0 çizme!
  const hasCounter = counterTo !== null && counterTo !== undefined && counterTo !== '' && Number.isFinite(Number(counterTo));
  const curVal = hasCounter
    ? Math.round(interpolate(Math.min(1, (Number(progress) || 0) * 1.5), [0, 1], [Number(counterFrom) || 0, Number(counterTo)]))
    : null;
  const formattedVal = curVal != null ? `${counterPrefix}${curVal.toLocaleString('en-US')}${counterSuffix}` : '';
  const hasHeader = Boolean(title || subtitle);

  return (
    <g transform={`translate(${cx}, ${cy}) scale(${sc.toFixed(4)}) translate(${-safeW / 2}, ${-safeH / 2})`}>
      <defs>
        <clipPath id={clipId}>
          <rect x="12" y="12" width={safeW - 24} height={safeH - 24} rx="14" />
        </clipPath>
      </defs>
      {/* Duvara düşen yumuşak 2.5D gölge */}
      <rect x="-22" y="24" width={safeW} height={safeH} rx="22" fill="#141024" opacity="0.26" />
      {/* Sarı dış çerçeve + beyaz tahta */}
      <rect x="0" y="0" width={safeW} height={safeH} rx="20" fill="#F8FAFC" stroke={borderColor} strokeWidth="16" />
      <rect x="-8" y="-8" width={safeW + 16} height={safeH + 16} rx="26" fill="none" stroke={INK} strokeWidth="4.5" />

      <g clipPath={`url(#${clipId})`}>
        {leftColTitle || rightColTitle ? (
          <g>
            <line x1={safeW / 2} y1="24" x2={safeW / 2} y2={safeH - 24} stroke="#CBD5E1" strokeWidth="4" />
            <text x={safeW * 0.25} y="74" textAnchor="middle" fill="#4338CA" fontSize="32" fontWeight="900" fontFamily="'Segoe UI', Arial, sans-serif">
              {String(leftColTitle).slice(0, 18)}
            </text>
            <text x={safeW * 0.75} y="74" textAnchor="middle" fill="#4338CA" fontSize="32" fontWeight="900" fontFamily="'Segoe UI', Arial, sans-serif">
              {String(rightColTitle).slice(0, 18)}
            </text>
            {hasCounter ? (
              <text x={safeW * 0.75} y="220" textAnchor="middle" fill={accentColor} stroke={INK} strokeWidth="4" paintOrder="stroke fill" fontSize="74" fontWeight="900" fontFamily="'Segoe UI', Arial, sans-serif">
                {formattedVal}
              </text>
            ) : null}
          </g>
        ) : (
          <g>
            {title ? (
              <text
                x={safeW / 2}
                y={children ? 64 : (hasCounter ? 90 : safeH * 0.44)}
                textAnchor="middle"
                fill="#1E293B"
                fontSize={String(title).length > 22 ? '32' : '42'}
                fontWeight="900"
                fontFamily="'Segoe UI', Arial, sans-serif"
              >
                {String(title).slice(0, 34)}
              </text>
            ) : null}
            {subtitle ? (
              <text
                x={safeW / 2}
                y={children ? 104 : (hasCounter ? 132 : safeH * 0.58)}
                textAnchor="middle"
                fill="#475569"
                fontSize="26"
                fontWeight="800"
                fontFamily="'Segoe UI', Arial, sans-serif"
              >
                {String(subtitle).slice(0, 44)}
              </text>
            ) : null}
            {hasCounter ? (
              <text
                x={safeW / 2}
                y={hasHeader ? safeH * 0.62 : safeH * 0.56}
                textAnchor="middle"
                fill={accentColor}
                stroke={INK}
                strokeWidth="4"
                paintOrder="stroke fill"
                fontSize="96"
                fontWeight="900"
                fontFamily="'Segoe UI', Arial, sans-serif"
              >
                {formattedVal}
              </text>
            ) : null}
          </g>
        )}
        {children}
      </g>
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
 * Temiz Konuşma Balonu (karakterin üstünde, ekran kenarından taşmaz ve yüzü kapatmaz).
 */
export const SpeechBubble = ({ x = 540, y = 520, text = '', color = '#4338CA', tailDir = 'left', localFrame = 0, frame = null, fps = 30 }) => {
  if (!text) return null;
  const f = frame != null ? Number(frame) : Number(localFrame) || 0;
  const pop = spring({ frame: Math.max(0, f), fps, config: { damping: 14 } });
  const sc = interpolate(pop, [0, 1], [0.7, 1]);
  const clean = String(text).replace(/\s+/g, ' ').trim().slice(0, 34);
  const w = Math.min(540, Math.max(240, clean.length * 18 + 74));
  const h = 88;
  const clampedX = Math.max(w / 2 + 54, Math.min(1026 - w / 2, Number(x) || 540));
  const clampedY = Math.max(150, Math.min(1080, Number(y) || 520));
  const tailX = tailDir === 'right' ? w * 0.22 : -w * 0.22;
  return (
    <g transform={`translate(${clampedX}, ${clampedY}) scale(${sc.toFixed(4)})`}>
      <rect x={-w / 2 - 8} y={-h / 2 + 10} width={w} height={h} rx="24" fill="#141024" opacity="0.20" />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx="22" fill="#FFFFFF" stroke={INK} strokeWidth="5" />
      <polygon points={`${tailX - 16},${h / 2 - 2} ${tailX + 14},${h / 2 - 2} ${tailX - 18},${h / 2 + 30}`} fill="#FFFFFF" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
      <rect x={tailX - 20} y={h / 2 - 10} width="40" height="12" fill="#FFFFFF" />
      <text x="0" y="10" textAnchor="middle" fill={color} fontSize={clean.length > 24 ? '25' : '29'} fontWeight="900" fontFamily="'Segoe UI', Arial, sans-serif">
        {clean}
      </text>
    </g>
  );
};

/**
 * Uçuşan Ortam Parçacıkları (varsayılan: 'dust' yumuşak ortam ışığı; isteğe bağlı: 'sparks', 'bubbles', 'zzz', 'stars', 'bills').
 * ASLA varsayılan olarak dolar banknotu çizmez!
 */
export const FloatingParticles = ({ kind = 'dust', color = '#FEF08A', frame = null, t = 0, count = 8 }) => {
  const timeSec = frame != null ? (Number(frame) || 0) / 30 : (Number(t) || 0);
  const safeCount = Math.max(1, Math.min(14, Number(count) || 8));
  const items = Array.from({ length: safeCount }, (_, i) => i);
  return (
    <g pointerEvents="none">
      {items.map((i) => {
        const px = 90 + ((i * 193) % 900);
        const speed = 42 + (i % 3) * 24;
        const py = ((i * 270 + timeSec * speed) % 1760) + 80;
        const rot = Math.sin(timeSec * 2.2 + i) * 16;
        if (kind === 'bubbles') {
          const r = 12 + (i % 3) * 7;
          return <circle key={i} cx={px} cy={1840 - py} r={r} fill="#E0F2FE" stroke={INK} strokeWidth="3" opacity="0.72" />;
        }
        if (kind === 'zzz') {
          return (
            <text key={i} x={px} y={1180 - (py % 600)} fill="#60A5FA" stroke={INK} strokeWidth="4" paintOrder="stroke fill" fontSize={34 + (i % 3) * 10} fontWeight="900" fontFamily="'Segoe UI', Arial, sans-serif">
              Z
            </text>
          );
        }
        if (kind === 'sparks') {
          const r = 5 + (i % 3) * 3;
          return (
            <g key={i} transform={`translate(${px}, ${1820 - py}) rotate(${rot.toFixed(1)})`} opacity="0.75">
              <polygon points={`0,${-r * 2} ${r * 0.7},${-r * 0.7} ${r * 2},0 ${r * 0.7},${r * 0.7} 0,${r * 2} ${-r * 0.7},${r * 0.7} ${-r * 2},0 ${-r * 0.7},${-r * 0.7}`} fill={color} />
            </g>
          );
        }
        if (kind === 'bills') {
          return (
            <g key={i} transform={`translate(${px}, ${py}) rotate(${rot.toFixed(1)})`}>
              <rect x="-56" y="-28" width="112" height="56" rx="10" fill="#4ADE80" stroke={INK} strokeWidth="4" />
              <rect x="-44" y="-18" width="88" height="36" rx="5" fill="#86EFAC" stroke={INK} strokeWidth="2.5" />
              <circle cx="0" cy="0" r="14" fill="#4ADE80" stroke={INK} strokeWidth="2.5" />
              <text x="0" y="6" textAnchor="middle" fill={INK} fontSize="20" fontWeight="900">$</text>
            </g>
          );
        }
        // Default ('dust' / 'stars'): subtle floating ambient light motes (never blocks faces!)
        const r = 5 + (i % 4) * 3;
        const alpha = 0.24 + (i % 3) * 0.12;
        return <circle key={i} cx={px} cy={1820 - py} r={r} fill={color} opacity={alpha} />;
      })}
    </g>
  );
};

/**
 * Otomatik 2.5D/3D Yönlü Silüet Zemin Gölgesi Atan Marka Maskotu.
 * Referans videolardaki gibi karakterin arkasından/yanından zemine gerçekçi silüet gölge düşürür.
 */
export const MascotPuppet = ({ x = 540, y = 1480, scale = 1.08, shadow = true, shadowSkew = -42, ...rest }) => (
  <g>
    {shadow ? (
      <g transform={`translate(${x}, ${y + 6}) skewX(${shadowSkew}) scale(${scale.toFixed(3)}, ${(scale * 0.28).toFixed(3)})`} opacity="0.22" pointerEvents="none">
        <ellipse cx="0" cy="-12" rx="108" ry="26" fill="#141024" />
        <rect x="-52" y="-110" width="38" height="104" rx="14" fill="#141024" />
        <rect x="14" y="-110" width="38" height="104" rx="14" fill="#141024" />
        <rect x="-72" y="-250" width="144" height="148" rx="34" fill="#141024" />
        <circle cx="0" cy="-330" r="76" fill="#141024" />
      </g>
    ) : null}
    <FrontCartoonPuppet x={x} y={y} scale={scale} {...rest} />
  </g>
);
