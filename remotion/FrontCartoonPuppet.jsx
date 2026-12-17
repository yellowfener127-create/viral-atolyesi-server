import React from 'react';

const INK = '#261D1A';
const SW = 4.8;

/* ------------------------------------------------------------------ */
/*  Legacy name -> modern parametric spec (keeps older scenes working) */
/* ------------------------------------------------------------------ */
const LEGACY_OUTFITS = {
  green_jacket: { outfit: 'jacket', topColor: '#2F7D4E', innerColor: '#FACC15', bottomColor: '#2D3A4F' },
  tuxedo_billionaire: { outfit: 'suit', topColor: '#1E2430', innerColor: '#F8FAFC', bottomColor: '#161B24', accentColor: '#DC2626' },
  spider_hero: { outfit: 'spider', topColor: '#DC2626', innerColor: '#DC2626', bottomColor: '#1D4ED8' },
  alien_green: { outfit: 'alien', topColor: '#7C3AED', innerColor: '#7C3AED', bottomColor: '#4C1D95', skinColor: '#86EFAC' },
  football_jersey: { outfit: 'jersey', topColor: '#2563EB', innerColor: '#2563EB', bottomColor: '#F8FAFC', accentColor: '#FACC15' },
  pajamas: { outfit: 'tee', topColor: '#93C5FD', innerColor: '#93C5FD', bottomColor: '#3B82F6' },
  hoodie: { outfit: 'hoodie', topColor: '#7C3AED', innerColor: '#7C3AED', bottomColor: '#334155' },
  mom_headscarf: { outfit: 'cardigan_skirt', topColor: '#6D4C94', innerColor: '#F8F5EE', bottomColor: '#3D3554', headwear: 'hijab', headwearColor: '#9B354B' },
  elder_cardigan: { outfit: 'cardigan', topColor: '#8D6242', innerColor: '#EADCC3', bottomColor: '#3F424A' }
};
const LEGACY_HAIR = {
  short_brown: { hairStyle: 'short', hairColor: '#3B2720' },
  curly_dark: { hairStyle: 'curly', hairColor: '#261D1A' },
  long_brown: { hairStyle: 'long', hairColor: '#4A3228' },
  spiky_sport: { hairStyle: 'spiky', hairColor: '#2B211E' },
  bald_elder: { hairStyle: 'elder_balding', hairColor: '#E5E7EB' },
  hijab_red: { hairStyle: 'none', headwear: 'hijab', headwearColor: '#9B354B' },
  hijab_teal: { hairStyle: 'none', headwear: 'hijab', headwearColor: '#2A8A8C' },
  spider_mask: { hairStyle: 'none', headwear: 'spider_mask' },
  alien_antennae: { hairStyle: 'none', headwear: 'antennae' }
};

const DEFAULTS = {
  skinColor: '#F3CFB6',
  hairStyle: 'short',
  hairColor: '#3B2720',
  headwear: 'none',
  headwearColor: '#B84A39',
  glasses: 'none',
  facialHair: 'none',
  facialHairColor: '#4A3228',
  earrings: false,
  blush: true,
  age: 'adult', // child | teen | adult | elder
  build: 'normal', // slim | normal | stocky
  outfit: 'tee',
  topColor: '#3B82F6',
  innerColor: '#F8FAFC',
  bottomColor: '#2D3A4F',
  shoeColor: '#3B2B23',
  accentColor: '#FACC15',
  skirtDots: false,
  expression: 'neutral',
  lookX: 0,
  lookY: 0,
  leftArm: 'down',
  rightArm: 'down',
  leftHeld: 'none',
  rightHeld: 'none',
  phoneText: '+$5M',
  phoneBg: '#1E293B',
  itemText: '',
  posture: 'standing',
  walk: false,
  talking: false,
  emote: 'none',
  facing: 1
};

const resolveSpec = (rawProps) => {
  const { character, ...rest } = rawProps || {};
  const merged = { ...DEFAULTS, ...(character || {}), ...rest };
  const legacyOutfit = LEGACY_OUTFITS[merged.outfit];
  if (legacyOutfit) {
    // explicit user values beat legacy presets
    const explicit = { ...(character || {}), ...rest };
    Object.keys(legacyOutfit).forEach((k) => {
      if (explicit[k] === undefined || k === 'outfit') merged[k] = legacyOutfit[k];
    });
  }
  const legacyHair = LEGACY_HAIR[merged.hairStyle];
  if (legacyHair) {
    const explicit = { ...(character || {}), ...rest };
    Object.keys(legacyHair).forEach((k) => {
      if (explicit[k] === undefined || k === 'hairStyle') merged[k] = legacyHair[k];
    });
  }
  // legacy flags
  if (rest.showGlasses && merged.glasses === 'none') merged.glasses = 'round';
  if (rest.mustache && merged.facialHair === 'none') merged.facialHair = 'mustache';
  return merged;
};

/* --------------------------- held items ---------------------------- */
const HeldItem = ({ kind, t, phoneText, phoneBg, itemText, side }) => {
  if (!kind || kind === 'none') return null;
  const flip = side > 0 ? 1 : -1;
  if (kind === 'phone') {
    return (
      <g transform={`translate(${flip * 8}, -34) rotate(${flip * -6})`}>
        <rect x="-32" y="-52" width="64" height="104" rx="12" fill="#1E293B" stroke={INK} strokeWidth="4.2" />
        <rect x="-25" y="-42" width="50" height="82" rx="6" fill={phoneBg} />
        <circle cx="0" cy="-2" r="36" fill="#60A5FA" opacity="0.2" />
        <text x="0" y="6" textAnchor="middle" fill="#FDE047" fontSize={String(phoneText).length > 5 ? '13' : '16'} fontWeight="900" fontFamily="'Segoe UI', Arial, sans-serif">
          {String(phoneText || '').slice(0, 8)}
        </text>
      </g>
    );
  }
  if (kind === 'briefcase') {
    return (
      <g transform="translate(0, 44)">
        <path d="M -16 -34 Q 0 -54 16 -34" fill="none" stroke={INK} strokeWidth="6" />
        <rect x="-52" y="-34" width="104" height="76" rx="10" fill="#1F2937" stroke={INK} strokeWidth="4.5" />
        <rect x="-10" y="-14" width="20" height="18" rx="3" fill="#FACC15" stroke={INK} strokeWidth="3" />
        {itemText ? (
          <g transform="translate(24,-48) rotate(-8)">
            <rect x="-42" y="-14" width="84" height="26" rx="4" fill="#FFFFFF" stroke="#DC2626" strokeWidth="3" />
            <text x="0" y="5" textAnchor="middle" fill="#DC2626" fontSize="15" fontWeight="900" fontFamily="'Segoe UI', Arial, sans-serif">{String(itemText).slice(0, 12)}</text>
          </g>
        ) : null}
      </g>
    );
  }
  if (kind === 'money_stack') {
    return (
      <g transform="translate(0, -24)">
        <rect x="-38" y="-18" width="76" height="46" rx="4" fill="#4ADE80" stroke={INK} strokeWidth="4" />
        <rect x="-38" y="-8" width="76" height="14" fill="#16A34A" opacity="0.65" />
        <circle cx="0" cy="5" r="11" fill="#DCFCE7" stroke={INK} strokeWidth="3" />
        <text x="0" y="10" textAnchor="middle" fill="#166534" fontSize="14" fontWeight="900" fontFamily="'Segoe UI', Arial, sans-serif">$</text>
      </g>
    );
  }
  if (kind === 'popcorn') {
    return (
      <g transform="translate(0, -30)">
        <circle cx="-16" cy="-30" r="14" fill="#FEF3C7" stroke={INK} strokeWidth="3.4" />
        <circle cx="4" cy="-38" r="15" fill="#FEF9C3" stroke={INK} strokeWidth="3.4" />
        <circle cx="22" cy="-28" r="13" fill="#FEF3C7" stroke={INK} strokeWidth="3.4" />
        <path d="M -34 -20 L 34 -20 L 24 40 L -24 40 Z" fill="#FFFFFF" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
        <path d="M -22 -20 L -16 40 M -4 -20 L -3 40 M 14 -20 L 11 40" stroke="#DC2626" strokeWidth="9" />
      </g>
    );
  }
  if (kind === 'coffee') {
    const steam = Math.sin(t * 4) * 4;
    return (
      <g transform="translate(0, -20)">
        <path d={`M -8 -34 Q ${-14 + steam} -50 -6 -62 M 8 -34 Q ${14 - steam} -50 6 -62`} fill="none" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" opacity="0.8" />
        <path d="M -26 -26 L 26 -26 L 20 26 L -20 26 Z" fill="#F8FAFC" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
        <path d="M 26 -14 Q 44 -10 26 8" fill="none" stroke={INK} strokeWidth="4.5" />
        <rect x="-24" y="-26" width="48" height="10" fill="#92400E" />
      </g>
    );
  }
  if (kind === 'ticket') {
    return (
      <g transform="translate(0, -20) rotate(-10)">
        <rect x="-40" y="-20" width="80" height="40" rx="5" fill="#FDE68A" stroke={INK} strokeWidth="4" />
        <line x1="10" y1="-20" x2="10" y2="20" stroke={INK} strokeWidth="2.5" strokeDasharray="5 4" />
        <text x="-14" y="6" textAnchor="middle" fill="#92400E" fontSize="13" fontWeight="900" fontFamily="'Segoe UI', Arial, sans-serif">{String(itemText || 'TICKET').slice(0, 7)}</text>
      </g>
    );
  }
  if (kind === 'bag') {
    return (
      <g transform="translate(0, 40)">
        <path d="M -16 -30 Q 0 -52 16 -30" fill="none" stroke={INK} strokeWidth="5" />
        <path d="M -38 -30 L 38 -30 L 44 40 L -44 40 Z" fill="#F59E0B" stroke={INK} strokeWidth="4.5" strokeLinejoin="round" />
      </g>
    );
  }
  if (kind === 'book') {
    return (
      <g transform="translate(0, -16) rotate(-8)">
        <rect x="-36" y="-26" width="72" height="54" rx="4" fill="#B45309" stroke={INK} strokeWidth="4" />
        <rect x="-30" y="-20" width="60" height="42" fill="#FEF3C7" />
        <line x1="0" y1="-26" x2="0" y2="28" stroke={INK} strokeWidth="3" />
      </g>
    );
  }
  if (kind === 'envelope') {
    return (
      <g transform="translate(0, -18) rotate(-8)">
        <rect x="-40" y="-26" width="80" height="54" rx="4" fill="#FFFFFF" stroke={INK} strokeWidth="4" />
        <path d="M -40 -26 L 0 6 L 40 -26" fill="none" stroke={INK} strokeWidth="3.6" strokeLinejoin="round" />
        <circle cx="0" cy="6" r="8" fill="#DC2626" stroke={INK} strokeWidth="2.6" />
      </g>
    );
  }
  if (kind === 'flowers') {
    return (
      <g transform="translate(0, -34)">
        <line x1="0" y1="0" x2="0" y2="52" stroke="#15803D" strokeWidth="6" />
        {[[-22, -10, '#F472B6'], [0, -22, '#FB7185'], [22, -10, '#FBBF24']].map(([fx, fy, c], i) => (
          <g key={i}>
            <circle cx={fx} cy={fy} r="15" fill={c} stroke={INK} strokeWidth="3.4" />
            <circle cx={fx} cy={fy} r="5" fill="#FEF08A" />
          </g>
        ))}
      </g>
    );
  }
  if (kind === 'ball') {
    return (
      <g transform="translate(0, 10)">
        <circle cx="0" cy="0" r="30" fill="#F8FAFC" stroke={INK} strokeWidth="4.5" />
        <polygon points="0,-12 11,-4 7,10 -7,10 -11,-4" fill={INK} />
      </g>
    );
  }
  if (kind === 'trophy') {
    return (
      <g transform="translate(0, -26)">
        <path d="M -24 -30 L 24 -30 Q 24 4 0 10 Q -24 4 -24 -30 Z" fill="#FACC15" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
        <rect x="-5" y="10" width="10" height="16" fill="#EAB308" stroke={INK} strokeWidth="3" />
        <rect x="-18" y="26" width="36" height="10" rx="3" fill="#92400E" stroke={INK} strokeWidth="3" />
      </g>
    );
  }
  if (kind === 'microphone') {
    return (
      <g transform="translate(0, -30)">
        <circle cx="0" cy="-22" r="16" fill="#9CA3AF" stroke={INK} strokeWidth="4" />
        <rect x="-8" y="-8" width="16" height="48" rx="6" fill="#374151" stroke={INK} strokeWidth="4" />
      </g>
    );
  }
  if (kind === 'sign') {
    return (
      <g transform="translate(0, -50)">
        <rect x="-5" y="0" width="10" height="90" fill="#92400E" stroke={INK} strokeWidth="3.4" />
        <rect x="-64" y="-52" width="128" height="62" rx="8" fill="#FFFFFF" stroke={INK} strokeWidth="4.4" />
        <text x="0" y="-12" textAnchor="middle" fill="#B91C1C" fontSize="20" fontWeight="900" fontFamily="'Segoe UI', Arial, sans-serif">{String(itemText || 'HELLO').slice(0, 11)}</text>
      </g>
    );
  }
  if (kind === 'gamepad') {
    return (
      <g transform="translate(0, -8)">
        <rect x="-42" y="-20" width="84" height="40" rx="18" fill="#1E293B" stroke={INK} strokeWidth="4.2" />
        <path d="M -24 -6 V 6 M -30 0 H -18" stroke="#E2E8F0" strokeWidth="4.5" strokeLinecap="round" />
        <circle cx="16" cy="-5" r="4.2" fill="#38BDF8" />
        <circle cx="26" cy="3" r="4.2" fill="#F43F5E" />
        <circle cx="16" cy="8" r="4.2" fill="#4ADE80" />
      </g>
    );
  }
  return null;
};

/* ------------------------------ hair ------------------------------- */
const HairBack = ({ style, color }) => {
  if (style === 'long') return <path d="M -82 -14 C -88 -82, 88 -82, 82 -14 L 90 100 L -90 100 Z" fill={color} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />;
  if (style === 'bob') return <path d="M -84 -14 C -90 -84, 90 -84, 84 -14 L 86 40 L -86 40 Z" fill={color} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />;
  if (style === 'ponytail') return <path d="M 60 -34 C 110 -30, 124 30, 92 80 C 96 40, 82 6, 60 -4 Z" fill={color} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />;
  if (style === 'bun') return <circle cx="0" cy="-92" r="30" fill={color} stroke={INK} strokeWidth={SW} />;
  if (style === 'curly') {
    return (
      <g fill={color} stroke={INK} strokeWidth="3.6">
        {[[-62, -42, 28], [-30, -68, 30], [8, -74, 32], [46, -64, 28], [68, -38, 26], [-70, -6, 22], [72, -6, 22]].map(([cx, cy, r], i) => <circle key={i} cx={cx} cy={cy} r={r} />)}
      </g>
    );
  }
  return null;
};

const HairFront = ({ style, color }) => {
  const common = { fill: color, stroke: INK, strokeWidth: SW, strokeLinejoin: 'round' };
  if (style === 'short') return <path d="M -74 -14 C -76 -86, 76 -86, 74 -14 C 54 -38, 22 -44, 0 -48 C -22 -44, -52 -38, -74 -14 Z" {...common} />;
  if (style === 'spiky') return <path d="M -72 -18 L -60 -72 L -30 -54 L 0 -90 L 30 -56 L 60 -76 L 72 -18 C 46 -42, -46 -42, -72 -18 Z" {...common} />;
  if (style === 'buzz') return <path d="M -72 -22 C -74 -80, 74 -80, 72 -22 C 50 -46, -50 -46, -72 -22 Z" {...common} />;
  if (style === 'long' || style === 'bob' || style === 'ponytail' || style === 'bun') {
    return <path d="M -76 -10 C -80 -88, 80 -88, 76 -10 C 62 -48, 30 -56, 6 -56 C -28 -52, -56 -40, -76 -10 Z" {...common} />;
  }
  if (style === 'curly') return <path d="M -66 -30 C -40 -60, 40 -60, 66 -30 C 40 -44, -40 -44, -66 -30 Z" {...common} />;
  if (style === 'elder_balding') {
    return (
      <g>
        <path d="M -78 -16 C -86 8, -68 22, -64 6 Z" {...common} />
        <path d="M 78 -16 C 86 8, 68 22, 64 6 Z" {...common} />
      </g>
    );
  }
  return null;
};

/* ----------------------------- headwear ---------------------------- */
const Headwear = ({ kind, color, hairBack }) => {
  if (!kind || kind === 'none') return null;
  if (kind === 'hijab') {
    return (
      <g>
        <path d="M -86 -8 C -94 -96, 94 -96, 86 -8 L 98 110 Q 0 130 -98 110 Z" fill={color} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
      </g>
    );
  }
  if (kind === 'cap') {
    return (
      <g>
        <path d="M -76 -16 C -78 -92, 78 -92, 76 -16 Z" fill={color} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
        <path d="M -78 -16 L 98 -16 Q 108 -8 92 0 L -70 0 Z" fill={color} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
      </g>
    );
  }
  if (kind === 'beanie') {
    return (
      <g>
        <path d="M -76 -14 C -80 -96, 80 -96, 76 -14 Z" fill={color} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
        <rect x="-78" y="-26" width="156" height="22" rx="10" fill={color} stroke={INK} strokeWidth={SW} />
        <circle cx="0" cy="-98" r="12" fill="#F8FAFC" stroke={INK} strokeWidth="4" />
      </g>
    );
  }
  if (kind === 'tophat') {
    return (
      <g transform="translate(0, -14)">
        <rect x="-60" y="-12" width="120" height="12" rx="5" fill="#2A2631" stroke={INK} strokeWidth={SW} />
        <path d="M -40 -12 L -44 -72 L 44 -72 L 40 -12 Z" fill="#3B3542" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
        <rect x="-41" y="-28" width="82" height="14" fill={color} stroke={INK} strokeWidth="3.2" />
      </g>
    );
  }
  if (kind === 'chef') {
    return (
      <g transform="translate(0, -20)">
        <circle cx="-30" cy="-54" r="26" fill="#FFFFFF" stroke={INK} strokeWidth={SW} />
        <circle cx="30" cy="-54" r="26" fill="#FFFFFF" stroke={INK} strokeWidth={SW} />
        <circle cx="0" cy="-68" r="30" fill="#FFFFFF" stroke={INK} strokeWidth={SW} />
        <rect x="-52" y="-34" width="104" height="30" rx="6" fill="#FFFFFF" stroke={INK} strokeWidth={SW} />
      </g>
    );
  }
  if (kind === 'crown') {
    return (
      <g transform="translate(0, -64)">
        <path d="M -44 18 L -50 -22 L -24 0 L 0 -32 L 24 0 L 50 -22 L 44 18 Z" fill="#FACC15" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
        <circle cx="0" cy="4" r="6" fill="#DC2626" stroke={INK} strokeWidth="2.6" />
      </g>
    );
  }
  if (kind === 'headband') {
    return <path d="M -76 -26 Q 0 -50 76 -26 L 76 -12 Q 0 -36 -76 -12 Z" fill={color} stroke={INK} strokeWidth="4.2" strokeLinejoin="round" />;
  }
  if (kind === 'hardhat') {
    return (
      <g>
        <path d="M -76 -10 C -80 -100, 80 -100, 76 -10 Z" fill="#FACC15" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
        <rect x="-84" y="-18" width="168" height="16" rx="7" fill="#EAB308" stroke={INK} strokeWidth={SW} />
      </g>
    );
  }
  if (kind === 'police_cap') {
    return (
      <g>
        <path d="M -70 -20 C -74 -82, 74 -82, 70 -20 Z" fill="#1F2A44" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
        <rect x="-82" y="-26" width="164" height="18" rx="7" fill="#111827" stroke={INK} strokeWidth={SW} />
        <circle cx="0" cy="-46" r="9" fill="#FACC15" stroke={INK} strokeWidth="3" />
      </g>
    );
  }
  if (kind === 'antennae') {
    return (
      <g>
        <line x1="-26" y1="-64" x2="-42" y2="-108" stroke={INK} strokeWidth="5.5" strokeLinecap="round" />
        <circle cx="-42" cy="-110" r="11" fill="#A3E635" stroke={INK} strokeWidth="4" />
        <line x1="26" y1="-64" x2="42" y2="-108" stroke={INK} strokeWidth="5.5" strokeLinecap="round" />
        <circle cx="42" cy="-110" r="11" fill="#A3E635" stroke={INK} strokeWidth="4" />
      </g>
    );
  }
  return null;
};

/* ------------------------------ torso ------------------------------ */
const Torso = ({ p, tbY, girth }) => {
  const w = 68 * girth;
  const o = p.outfit;
  const top = p.topColor;
  const inner = p.innerColor;
  const acc = p.accentColor;
  const longGarment = o === 'dress' || o === 'robe' || o === 'coat';
  const bodyH = tbY + 246;
  const baseFill = o === 'jacket' || o === 'suit' || o === 'cardigan' || o === 'cardigan_skirt' || o === 'coat' ? inner : top;

  const open = o === 'jacket' || o === 'suit' || o === 'cardigan' || o === 'cardigan_skirt' || o === 'coat';

  return (
    <g>
      {/* long garment skirt/dress/robe/coat hem */}
      {longGarment && (
        <path
          d={`M ${-w} ${tbY - 20} L ${-w - (o === 'dress' ? 30 : 12)} ${-34} L ${w + (o === 'dress' ? 30 : 12)} ${-34} L ${w} ${tbY - 20} Z`}
          fill={o === 'coat' ? top : top}
          stroke={INK}
          strokeWidth={SW}
          strokeLinejoin="round"
        />
      )}
      {(o === 'cardigan_skirt' || o === 'blouse_skirt') && (
        <g>
          <path d={`M ${-w} ${tbY - 20} L ${-w - 22} ${-30} L ${w + 22} ${-30} L ${w} ${tbY - 20} Z`} fill={p.bottomColor} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
          {p.skirtDots && [[-40, -70], [-6, -62], [30, -72], [-24, -48], [14, -44], [46, -52], [-52, -44]].map(([dx, dy], i) => (
            <circle key={i} cx={dx} cy={dy} r="4.5" fill="#F8FAFC" />
          ))}
        </g>
      )}
      {/* hoodie hood behind neck */}
      {o === 'hoodie' && <path d={`M -50 -250 Q 0 -300 50 -250 L 40 -236 Q 0 -262 -40 -236 Z`} fill={top} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />}

      {/* base body */}
      <rect x={-w} y="-246" width={w * 2} height={bodyH} rx="28" fill={baseFill} stroke={INK} strokeWidth={SW} />

      {/* open jackets / cardigans */}
      {open && (
        <>
          <path d={`M ${-w} -224 Q ${-w} -246 ${-w + 28} -246 L -18 -246 L -22 ${tbY} L ${-w + 16} ${tbY} Q ${-w} ${tbY} ${-w} ${tbY - 22} Z`} fill={top} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
          <path d={`M ${w} -224 Q ${w} -246 ${w - 28} -246 L 18 -246 L 22 ${tbY} L ${w - 16} ${tbY} Q ${w} ${tbY} ${w} ${tbY - 22} Z`} fill={top} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
          {(o === 'jacket' || o === 'coat' || o === 'cardigan' || o === 'cardigan_skirt') && (
            <>
              <circle cx={-34 * girth} cy="-196" r="4" fill={INK} />
              <circle cx={-34 * girth} cy="-168" r="4" fill={INK} />
            </>
          )}
        </>
      )}

      {/* suit tie / bow */}
      {o === 'suit' && (
        <g>
          <polygon points="-12,-244 12,-244 6,-206 0,-200 -6,-206" fill={acc} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
          <polygon points="-6,-206 6,-206 12,-150 0,-142 -12,-150" fill={acc} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
        </g>
      )}

      {/* hoodie details */}
      {o === 'hoodie' && (
        <g>
          <path d="M -12 -240 L -14 -196 M 12 -240 L 14 -196" stroke="#F8FAFC" strokeWidth="4" strokeLinecap="round" />
          <path d={`M ${-w + 18} -168 L ${w - 18} -168 L ${w - 6} -128 L ${-w + 6} -128 Z`} fill={top} stroke={INK} strokeWidth="3.6" strokeLinejoin="round" opacity="0.95" />
        </g>
      )}

      {/* jersey stripe + number */}
      {o === 'jersey' && (
        <g>
          <rect x="-16" y="-244" width="32" height={bodyH - 4} fill={acc} opacity="0.9" />
          <text x="0" y="-160" textAnchor="middle" fill={INK} fontSize="46" fontWeight="900" fontFamily="'Segoe UI', Arial, sans-serif">{String(p.itemText || '10').slice(0, 2)}</text>
        </g>
      )}

      {/* spider chest emblem */}
      {o === 'spider' && (
        <g transform="translate(0, -182)">
          <ellipse cx="0" cy="0" rx="14" ry="18" fill={INK} />
          <path d="M -28 -14 L -12 -4 L -30 4 M -24 18 L -10 8 M 28 -14 L 12 -4 L 30 4 M 24 18 L 10 8" stroke={INK} strokeWidth="4.5" strokeLinecap="round" fill="none" />
        </g>
      )}

      {/* apron overlay (mom / chef) */}
      {o === 'apron' && (
        <g>
          <rect x="-46" y="-230" width="92" height="116" rx="12" fill="#F8F5EE" stroke={INK} strokeWidth="4" />
          <rect x="-24" y="-172" width="48" height="30" rx="6" fill="#EDE6D8" stroke={INK} strokeWidth="3.2" />
        </g>
      )}

      {/* belt for belted garments */}
      {(o === 'jacket' || o === 'suit' || o === 'coat' || o === 'robe') && o !== 'suit' && (
        <rect x={-w + 4} y={tbY - 26} width={w * 2 - 8} height="14" rx="3" fill="#5C4D42" stroke={INK} strokeWidth="3.4" />
      )}

      {/* collar hint */}
      {(o === 'tee' || o === 'jersey' || o === 'spider' || o === 'alien' || o === 'apron') && (
        <path d="M -22 -246 Q 0 -226 22 -246" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" />
      )}
    </g>
  );
};

/* ------------------------------ glasses ---------------------------- */
const Glasses = ({ kind }) => {
  if (!kind || kind === 'none') return null;
  if (kind === 'sunglasses') {
    return (
      <g>
        <rect x="-52" y="-30" width="46" height="30" rx="10" fill="#111827" stroke={INK} strokeWidth="4.2" />
        <rect x="6" y="-30" width="46" height="30" rx="10" fill="#111827" stroke={INK} strokeWidth="4.2" />
        <line x1="-6" y1="-20" x2="6" y2="-20" stroke={INK} strokeWidth="4.4" />
        <path d="M -44 -24 L -30 -24 M 14 -24 L 28 -24" stroke="#9CA3AF" strokeWidth="3" strokeLinecap="round" opacity="0.6" />
      </g>
    );
  }
  const r = kind === 'square';
  return (
    <g fill="none" stroke={INK} strokeWidth="4.2">
      {r ? (
        <>
          <rect x="-52" y="-32" width="48" height="40" rx="8" />
          <rect x="4" y="-32" width="48" height="40" rx="8" />
        </>
      ) : (
        <>
          <circle cx="-28" cy="-10" r="25" />
          <circle cx="28" cy="-10" r="25" />
        </>
      )}
      <line x1="-4" y1="-12" x2="4" y2="-12" />
    </g>
  );
};

/* ------------------------------ arms ------------------------------- */
const armGeometry = (side, mode, t, phase) => {
  const sx = side * 66;
  const sy = -222;
  const wob = Math.sin(t * 7.5 + phase) * 12;
  let ex = sx + side * 26;
  let ey = sy + 64;
  let hx = sx + side * 14;
  let hy = sy + 122;
  switch (mode) {
    case 'wave': ex = sx + side * 54; ey = sy - 16; hx = sx + side * (72 + wob * 0.5); hy = sy - 86 + wob * 0.4; break;
    case 'raise': ex = sx + side * 48; ey = sy - 30; hx = sx + side * 56; hy = sy - 102 + Math.sin(t * 6) * 5; break;
    case 'point_up': ex = sx + side * 30; ey = sy - 20; hx = sx + side * 24; hy = sy - 120; break;
    case 'cheer': ex = sx + side * 56; ey = sy - 34; hx = sx + side * 84; hy = sy - 112 + Math.sin(t * 8 + phase) * 8; break;
    case 'hold_phone': ex = sx + side * 52; ey = sy + 24; hx = sx + side * 84; hy = sy - 22 + Math.sin(t * 3.2) * 3; break;
    case 'hold_item': ex = sx + side * 46; ey = sy + 40; hx = sx + side * 66; hy = sy + 60; break;
    case 'hold_up': ex = sx + side * 50; ey = sy + 6; hx = sx + side * 70; hy = sy - 40; break;
    case 'chest': ex = sx + side * 34; ey = sy + 52; hx = sx - side * 16; hy = sy + 42; break;
    case 'hips': ex = sx + side * 62; ey = sy + 52; hx = side * 56; hy = sy + 108; break;
    case 'point_out': ex = sx + side * 60; ey = sy + 8; hx = sx + side * 114; hy = sy - 8 + Math.sin(t * 4.5) * 4; break;
    case 'cover_mouth': ex = sx + side * 44; ey = sy + 14; hx = side * 14; hy = -278; break;
    case 'head_scratch': ex = sx + side * 50; ey = sy - 10; hx = side * 46; hy = -362 + Math.sin(t * 9) * 4; break;
    case 'clap': ex = sx + side * 40; ey = sy + 40; hx = side * 8 + Math.sin(t * 10) * 4 * side; hy = sy + 58; break;
    case 'shrug': ex = sx + side * 54; ey = sy + 40; hx = sx + side * 78; hy = sy + 20; break;
    case 'cover_ears': ex = sx + side * 66; ey = sy - 58; hx = side * 82; hy = -332 + Math.sin(t * 8 + phase) * 3; break;
    case 'gamepad': ex = sx + side * 42; ey = sy + 54; hx = side * 40; hy = sy + 72 + Math.sin(t * 11 + phase) * 3; break;
    case 'arms_up_shock': ex = sx + side * 68; ey = sy - 56; hx = sx + side * 82; hy = -356 + Math.sin(t * 10 + phase) * 6; break;
    case 'down': default: ex = sx + side * 26; ey = sy + 64 + Math.sin(t * 2 + phase) * 2; hx = sx + side * 14; hy = sy + 122 + Math.sin(t * 2 + phase) * 2; break;
  }
  return { sx, sy, ex, ey, hx, hy };
};

const Arm = ({ side, mode, held, p, t, sleeveColor, skin }) => {
  const g = armGeometry(side, mode, t, side > 0 ? 0 : 1.5);
  const heldKind = (held && held !== 'none') ? held : (mode === 'hold_phone' ? 'phone' : (mode === 'gamepad' && side > 0 ? 'gamepad' : 'none'));
  return (
    <g>
      <path d={`M ${g.sx} ${g.sy} Q ${g.ex} ${g.ey} ${g.hx} ${g.hy}`} fill="none" stroke={INK} strokeWidth="34" strokeLinecap="round" />
      <path d={`M ${g.sx} ${g.sy} Q ${g.ex} ${g.ey} ${g.hx} ${g.hy}`} fill="none" stroke={sleeveColor} strokeWidth="24" strokeLinecap="round" />
      <g transform={`translate(${g.hx}, ${g.hy})`}>
        <HeldItem kind={heldKind} t={t} phoneText={p.phoneText} phoneBg={p.phoneBg} itemText={p.itemText} side={side} />
        <circle cx="0" cy="0" r="16" fill={skin} stroke={INK} strokeWidth={SW} />
      </g>
    </g>
  );
};

/* ------------------------------- face ------------------------------ */
const Face = ({ p, t, isBlinking, browColor }) => {
  const e = p.expression;
  const pdx = Math.max(-5, Math.min(5, Number(p.lookX) * 5));
  const pdy = Math.max(-4, Math.min(4, Number(p.lookY) * 4));
  const closedEyes = e === 'closed_happy' || e === 'laugh' || e === 'crying' || isBlinking;
  const eyeRy = e === 'shocked' || e === 'scared' ? 23 : (e === 'smug' ? 14 : 20);
  const pupilR = e === 'shocked' || e === 'scared' ? 7.5 : 10.5;
  const talkAmt = p.talking ? Math.abs(Math.sin(t * 11)) : 0;
  const isSunglassed = p.glasses === 'sunglasses';

  return (
    <g>
      {/* cheeks */}
      {p.blush && p.skinColor !== '#86EFAC' && (
        <>
          <ellipse cx="-44" cy="18" rx="14" ry="8" fill="#F29E8E" opacity="0.45" />
          <ellipse cx="44" cy="18" rx="14" ry="8" fill="#F29E8E" opacity="0.45" />
        </>
      )}

      {/* eyes */}
      {!isSunglassed && (closedEyes ? (
        <>
          <path d="M -46 -6 Q -28 -22 -10 -6" fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" />
          <path d="M 10 -6 Q 28 -22 46 -6" fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" />
          {e === 'crying' && (
            <>
              <path d="M -44 6 Q -52 24 -44 30 Q -36 24 -44 6 Z" fill="#93C5FD" stroke={INK} strokeWidth="3" />
              <path d="M 44 6 Q 52 24 44 30 Q 36 24 44 6 Z" fill="#93C5FD" stroke={INK} strokeWidth="3" />
            </>
          )}
        </>
      ) : (
        <>
          <ellipse cx="-28" cy="-10" rx="20" ry={eyeRy} fill="#FFFFFF" stroke={INK} strokeWidth="4.4" />
          <ellipse cx="28" cy="-10" rx="20" ry={eyeRy} fill="#FFFFFF" stroke={INK} strokeWidth="4.4" />
          <circle cx={-28 + pdx} cy={-10 + pdy} r={pupilR} fill={INK} />
          <circle cx={28 + pdx} cy={-10 + pdy} r={pupilR} fill={INK} />
          <circle cx={-31 + pdx} cy={-14 + pdy} r="3.4" fill="#FFFFFF" />
          <circle cx={25 + pdx} cy={-14 + pdy} r="3.4" fill="#FFFFFF" />
          {e === 'smug' && (
            <>
              <path d="M -50 -12 L -8 -12 L -8 -26 Q -28 -32 -50 -26 Z" fill={p.skinColor} stroke={INK} strokeWidth="3" />
              <path d="M 8 -12 L 50 -12 L 50 -26 Q 28 -32 8 -26 Z" fill={p.skinColor} stroke={INK} strokeWidth="3" />
            </>
          )}
        </>
      ))}

      <Glasses kind={p.glasses} />

      {/* eyebrows */}
      {e === 'angry' ? (
        <>
          <line x1="-48" y1="-40" x2="-12" y2="-28" stroke={browColor} strokeWidth="5.4" strokeLinecap="round" />
          <line x1="48" y1="-40" x2="12" y2="-28" stroke={browColor} strokeWidth="5.4" strokeLinecap="round" />
        </>
      ) : (e === 'worried' || e === 'sad') ? (
        <>
          <path d="M -48 -30 Q -28 -36 -12 -44" fill="none" stroke={browColor} strokeWidth="5" strokeLinecap="round" />
          <path d="M 48 -30 Q 28 -36 12 -44" fill="none" stroke={browColor} strokeWidth="5" strokeLinecap="round" />
        </>
      ) : (e === 'shocked' || e === 'scared') ? (
        <>
          <path d="M -48 -40 Q -28 -54 -10 -40" fill="none" stroke={browColor} strokeWidth="5" strokeLinecap="round" />
          <path d="M 10 -40 Q 28 -54 48 -40" fill="none" stroke={browColor} strokeWidth="5" strokeLinecap="round" />
        </>
      ) : (
        <>
          <path d="M -48 -36 Q -28 -44 -12 -36" fill="none" stroke={browColor} strokeWidth="4.8" strokeLinecap="round" />
          <path d="M 12 -36 Q 28 -44 48 -36" fill="none" stroke={browColor} strokeWidth="4.8" strokeLinecap="round" />
        </>
      )}

      {/* elder wrinkles */}
      {p.age === 'elder' && (
        <g stroke={INK} strokeWidth="2.4" fill="none" opacity="0.45" strokeLinecap="round">
          <path d="M -34 -50 Q 0 -58 34 -50" />
          <path d="M -26 -58 Q 0 -64 26 -58" />
          <path d="M -50 14 Q -44 24 -50 32" />
          <path d="M 50 14 Q 44 24 50 32" />
        </g>
      )}

      {/* nose */}
      <path d="M -3 -4 Q -14 14 0 18 Q 14 14 5 -4" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" />

      {/* facial hair under mouth drawn before mouth for beard */}
      {(p.facialHair === 'beard' || p.facialHair === 'goatee') && (
        <path
          d={p.facialHair === 'goatee' ? 'M -22 34 C -20 62, 20 62, 22 34 C 10 42, -10 42, -22 34 Z' : 'M -62 6 C -66 54, -30 84, 0 84 C 30 84, 66 54, 62 6 C 50 36, 26 40, 0 40 C -26 40, -50 36, -62 6 Z'}
          fill={p.facialHairColor}
          stroke={INK}
          strokeWidth={SW}
          strokeLinejoin="round"
        />
      )}

      {/* mouth */}
      {p.talking ? (
        <ellipse cx="0" cy="40" rx={12 + talkAmt * 4} ry={5 + talkAmt * 13} fill="#7F1D1D" stroke={INK} strokeWidth="4" />
      ) : e === 'happy' || e === 'closed_happy' ? (
        <path d="M -22 32 Q 0 54 22 32 Z" fill="#991B1B" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      ) : e === 'laugh' ? (
        <path d="M -26 28 Q 0 66 26 28 Z" fill="#991B1B" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      ) : e === 'shocked' || e === 'scared' || e === 'crying' ? (
        <ellipse cx="0" cy="42" rx="14" ry="17" fill="#7F1D1D" stroke={INK} strokeWidth="4.2" />
      ) : e === 'worried' || e === 'angry' || e === 'sad' ? (
        <path d="M -18 44 Q 0 32 18 44" fill="none" stroke={INK} strokeWidth="4.4" strokeLinecap="round" />
      ) : e === 'smirk' || e === 'smug' ? (
        <path d="M -16 36 Q 6 44 22 30" fill="none" stroke={INK} strokeWidth="4.4" strokeLinecap="round" />
      ) : e === 'eureka' ? (
        <path d="M -22 30 Q 0 56 22 30 Z" fill="#FFFFFF" stroke={INK} strokeWidth="3.6" strokeLinejoin="round" />
      ) : (
        <path d="M -16 36 Q 0 40 16 36" fill="none" stroke={INK} strokeWidth="4.2" strokeLinecap="round" />
      )}

      {/* mustache / stubble over mouth */}
      {p.facialHair === 'mustache' && (
        <path d="M -30 30 Q -14 16 0 26 Q 14 16 30 30 Q 14 28 0 32 Q -14 28 -30 30 Z" fill={p.facialHairColor} stroke={INK} strokeWidth="3.6" strokeLinejoin="round" />
      )}
      {p.facialHair === 'stubble' && (
        <g fill={p.facialHairColor} opacity="0.55">
          {[[-30, 40], [-18, 50], [-4, 54], [10, 52], [24, 46], [32, 36], [-38, 32], [-10, 44], [16, 42]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="2.6" />)}
        </g>
      )}
    </g>
  );
};

/* ============================ main export ========================== */
export const FrontCartoonPuppet = (rawProps) => {
  const p = resolveSpec(rawProps);
  const { x = 540, y = 1480, scale = 1.0, frame = 0, fps = 30 } = rawProps;
  const t = frame / fps;
  const facing = p.facing === -1 ? -1 : 1;

  const breath = Math.sin(t * 2.6) * 2.5;
  const blinkCycle = (t + 0.7 + (String(p.hairColor).length % 3) * 0.4) % 3.4;
  const isBlinking = blinkCycle > 3.24;

  const isChild = p.age === 'child';
  const bodyK = isChild ? 0.78 : 1; // child has smaller body, same-size head
  const girth = p.build === 'stocky' ? 1.16 : (p.build === 'slim' ? 0.88 : 1);
  const seated = p.posture === 'seated';
  const tbY = seated ? -84 : -106;
  const legH = seated ? 68 : 96;
  const swing = p.walk ? Math.sin(t * 9) * 16 : 0;
  const bob = p.walk ? -Math.abs(Math.sin(t * 9)) * 8 : 0;

  const spiderLike = p.outfit === 'spider' || p.headwear === 'spider_mask';
  const skin = p.skinColor;
  const faceSkin = spiderLike ? '#DC2626' : skin;
  const shorts = p.outfit === 'jersey';
  const longGarment = p.outfit === 'dress' || p.outfit === 'robe' || p.outfit === 'coat' || p.outfit === 'cardigan_skirt' || p.outfit === 'blouse_skirt';
  const sleeve = (p.outfit === 'jacket' || p.outfit === 'suit' || p.outfit === 'cardigan' || p.outfit === 'cardigan_skirt' || p.outfit === 'coat') ? p.topColor : (p.outfit === 'apron' ? p.innerColor : p.topColor);
  const browColor = (p.age === 'elder' || p.hairStyle === 'elder_balding') ? '#9CA3AF' : p.hairColor;
  const headwearHidesHair = p.headwear === 'hijab' || p.headwear === 'spider_mask';

  const legColor = shorts ? skin : p.bottomColor;
  const legTop = tbY - 6;

  return (
    <g transform={`translate(${Number(x).toFixed(1)}, ${Number(y).toFixed(1)}) scale(${(facing * scale).toFixed(3)}, ${Number(scale).toFixed(3)})`}>
      <ellipse cx="0" cy="4" rx={82 * girth} ry="16" fill="#1A120E" opacity="0.20" />

      <g transform={`translate(0, ${(breath * 0.6 + bob).toFixed(1)})`}>
        <g transform={`scale(1, ${bodyK})`} style={{ transformOrigin: '0px 0px' }}>
          {/* legs */}
          <rect x={-52 + swing * 0.3} y={legTop} width="38" height={legH} rx="12" fill={legColor} stroke={INK} strokeWidth={SW} transform={`translate(${-swing * 0.3}, 0)`} />
          <rect x={14 - swing * 0.3} y={legTop} width="38" height={legH} rx="12" fill={legColor} stroke={INK} strokeWidth={SW} transform={`translate(${swing * 0.3}, 0)`} />
          <ellipse cx={-33 - swing} cy={tbY + legH - 6} rx="24" ry="12" fill={p.shoeColor} stroke={INK} strokeWidth={SW} />
          <ellipse cx={33 + swing} cy={tbY + legH - 6} rx="24" ry="12" fill={p.shoeColor} stroke={INK} strokeWidth={SW} />

          {/* arms behind torso (non-foreground modes) */}
          {!['cover_mouth', 'chest', 'clap', 'gamepad'].includes(p.leftArm) && <Arm side={-1} mode={p.leftArm} held={p.leftHeld} p={p} t={t} sleeveColor={sleeve} skin={spiderLike ? '#DC2626' : skin} />}
          {!['cover_mouth', 'chest', 'clap', 'gamepad'].includes(p.rightArm) && <Arm side={1} mode={p.rightArm} held={p.rightHeld} p={p} t={t} sleeveColor={sleeve} skin={spiderLike ? '#DC2626' : skin} />}

          <Torso p={p} tbY={tbY} girth={girth} />

          {/* neck */}
          <rect x="-18" y="-270" width="36" height="32" rx="10" fill={faceSkin} stroke={INK} strokeWidth={SW} />
        </g>

        {/* HEAD (kept un-squashed even for children) */}
        <g transform={`translate(0, ${(-332 * (isChild ? 0.86 : 1) + breath * 0.5).toFixed(1)}) scale(${isChild ? 1.06 : 1})`}>
          {!headwearHidesHair && <HairBack style={p.hairStyle} color={p.hairColor} />}
          {p.headwear === 'hijab' && <Headwear kind="hijab" color={p.headwearColor} />}

          <circle cx="-74" cy="4" r="15" fill={faceSkin} stroke={INK} strokeWidth={SW} />
          <circle cx="74" cy="4" r="15" fill={faceSkin} stroke={INK} strokeWidth={SW} />
          {p.earrings && (
            <>
              <circle cx="-76" cy="26" r="7" fill="#FACC15" stroke={INK} strokeWidth="3" />
              <circle cx="76" cy="26" r="7" fill="#FACC15" stroke={INK} strokeWidth="3" />
            </>
          )}
          <ellipse cx="0" cy="0" rx="74" ry="72" fill={faceSkin} stroke={INK} strokeWidth={SW} />

          {spiderLike ? (
            <g>
              <line x1="0" y1="-72" x2="0" y2="72" stroke={INK} strokeWidth="2.4" opacity="0.5" />
              <line x1="-74" y1="0" x2="74" y2="0" stroke={INK} strokeWidth="2.4" opacity="0.5" />
              <line x1="-54" y1="-50" x2="54" y2="50" stroke={INK} strokeWidth="2.4" opacity="0.5" />
              <line x1="54" y1="-50" x2="-54" y2="50" stroke={INK} strokeWidth="2.4" opacity="0.5" />
              <path d="M -52 -14 Q -26 -36 -8 -8 Q -28 16 -52 -14 Z" fill="#FFFFFF" stroke={INK} strokeWidth="5.5" strokeLinejoin="round" />
              <path d="M 52 -14 Q 26 -36 8 -8 Q 28 16 52 -14 Z" fill="#FFFFFF" stroke={INK} strokeWidth="5.5" strokeLinejoin="round" />
            </g>
          ) : (
            <Face p={{ ...p, skinColor: faceSkin }} t={t} isBlinking={isBlinking} browColor={browColor} />
          )}

          {!headwearHidesHair && <HairFront style={p.hairStyle} color={p.hairColor} />}
          {p.headwear !== 'none' && p.headwear !== 'hijab' && p.headwear !== 'spider_mask' && <Headwear kind={p.headwear} color={p.headwearColor} />}
          {p.headwear === 'spider_mask' ? null : null}
        </g>

        {/* foreground arms */}
        <g transform={`scale(1, ${bodyK})`}>
          {['cover_mouth', 'chest', 'clap', 'gamepad'].includes(p.leftArm) && <Arm side={-1} mode={p.leftArm} held={p.leftHeld} p={p} t={t} sleeveColor={sleeve} skin={spiderLike ? '#DC2626' : skin} />}
          {['cover_mouth', 'chest', 'clap', 'gamepad'].includes(p.rightArm) && <Arm side={1} mode={p.rightArm} held={p.rightHeld} p={p} t={t} sleeveColor={sleeve} skin={spiderLike ? '#DC2626' : skin} />}
        </g>
      </g>

      {/* emotes */}
      {p.emote === 'shock_lines' && (
        <g transform={`translate(0, -440) scale(${(0.94 + Math.sin(t * 14) * 0.08).toFixed(3)})`}>
          <line x1="-48" y1="8" x2="-66" y2="-16" stroke="#EF4444" strokeWidth="7" strokeLinecap="round" />
          <line x1="0" y1="-6" x2="0" y2="-36" stroke="#EF4444" strokeWidth="7" strokeLinecap="round" />
          <line x1="48" y1="8" x2="66" y2="-16" stroke="#EF4444" strokeWidth="7" strokeLinecap="round" />
        </g>
      )}
      {p.emote === 'dollar_spark' && (
        <g transform={`translate(0, -450) scale(${(0.95 + Math.sin(t * 8) * 0.08).toFixed(3)})`}>
          <circle cx="0" cy="0" r="32" fill="#FEF08A" stroke={INK} strokeWidth="4.2" />
          <text x="0" y="12" textAnchor="middle" fill="#15803D" fontSize="38" fontWeight="900" fontFamily="'Segoe UI', Arial, sans-serif">$</text>
        </g>
      )}
      {p.emote === 'question' && (
        <g transform={`translate(70, -430) scale(${(0.94 + Math.sin(t * 7) * 0.08).toFixed(3)})`}>
          <circle cx="0" cy="0" r="28" fill="#FEF3C7" stroke={INK} strokeWidth="4" />
          <text x="0" y="12" textAnchor="middle" fill="#B45309" fontSize="36" fontWeight="900" fontFamily="'Segoe UI', Arial, sans-serif">?</text>
        </g>
      )}
      {p.emote === 'exclaim' && (
        <g transform={`translate(70, -430) scale(${(0.94 + Math.sin(t * 9) * 0.08).toFixed(3)})`}>
          <circle cx="0" cy="0" r="28" fill="#FEE2E2" stroke={INK} strokeWidth="4" />
          <text x="0" y="12" textAnchor="middle" fill="#DC2626" fontSize="36" fontWeight="900" fontFamily="'Segoe UI', Arial, sans-serif">!</text>
        </g>
      )}
      {p.emote === 'anger' && (
        <g transform={`translate(-70, -430) scale(${(0.92 + Math.sin(t * 14) * 0.1).toFixed(3)})`}>
          <path d="M -18 -4 Q -6 -4 -6 -18 M 18 -4 Q 6 -4 6 -18 M -18 4 Q -6 4 -6 18 M 18 4 Q 6 4 6 18" fill="none" stroke="#D9534F" strokeWidth="5.5" strokeLinecap="round" />
        </g>
      )}
      {p.emote === 'hearts' && (
        <g transform={`translate(0, ${(-440 + Math.sin(t * 5) * 8).toFixed(1)})`}>
          <path d="M 0 10 C -30 -14, -14 -34, 0 -18 C 14 -34, 30 -14, 0 10 Z" fill="#F43F5E" stroke={INK} strokeWidth="3.6" strokeLinejoin="round" />
        </g>
      )}
      {p.emote === 'sweat' && (
        <path d="M 78 -380 Q 92 -356 78 -346 Q 64 -356 78 -380 Z" fill="#93C5FD" stroke={INK} strokeWidth="3.6" transform={`translate(0, ${(Math.sin(t * 8) * 5).toFixed(1)})`} />
      )}
      {p.emote === 'eureka_bulb' && (
        <g transform={`translate(0, -470) scale(${(0.95 + Math.sin(t * 8) * 0.08).toFixed(3)})`}>
          <circle cx="0" cy="-10" r="34" fill="#FDE68A" opacity="0.45" />
          <path d="M -16 -10 A 18 18 0 1 1 16 -10 C 14 2, 10 8, 10 14 L -10 14 C -10 8, -14 2, -16 -10 Z" fill="#FBBF24" stroke={INK} strokeWidth="3.8" strokeLinejoin="round" />
          <rect x="-9" y="14" width="18" height="9" rx="3" fill="#94A3B8" stroke={INK} strokeWidth="3.2" />
        </g>
      )}
    </g>
  );
};
