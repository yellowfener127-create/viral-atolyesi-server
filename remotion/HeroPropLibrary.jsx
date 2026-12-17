import React from 'react';
import { interpolate, spring } from 'remotion';
import { CastShadow } from './Studio25DKit.jsx';

const INK = '#1E1816';

export const HERO_PROP_IDS = [
  'skyscraper_lightning_rod',
  'brain_neural_glow',
  'cash_palette_stack',
  'clock_countdown',
  'airplane_window',
  'whale_ocean',
  'goldfish_tank',
  'dna_helix',
  'earth_globe',
  'rocket_launch',
  'vintage_book',
  'smartphone_alert',
  'megaphone_wave',
  'coffee_cup_steam',
  'heart_pulse',
  'trophy_gold',
  'magnifying_glass',
  'lightbulb_idea',
  'scale_balance',
  'weather_cloud_bolt',
  'battery_charge',
  'microscope_lab',
  'compass_map',
  'shield_armor'
];

const ALLOWED_SHAPE_TYPES = new Set(['rect', 'circle', 'ellipse', 'path', 'polygon', 'line']);

function num(v, fallback = 0) {
  return v !== null && v !== undefined && v !== '' && Number.isFinite(Number(v)) ? Number(v) : fallback;
}

function safeColor(v, fallback = '#FACC15') {
  const s = String(v || '').trim();
  if (/^#[0-9A-Fa-f]{3,8}$/.test(s) || /^rgba?\([^)]+\)$/i.test(s) || s === 'none') return s;
  return fallback;
}

export function sanitizeCustomSvgSpec(spec) {
  if (!spec || typeof spec !== 'object' || !Array.isArray(spec.shapes)) return null;
  const shapes = spec.shapes
    .slice(0, 22)
    .filter((sh) => sh && typeof sh === 'object' && ALLOWED_SHAPE_TYPES.has(String(sh.type || '').toLowerCase()))
    .map((sh) => {
      const type = String(sh.type).toLowerCase();
      const base = {
        type,
        fill: safeColor(sh.fill, type === 'line' || type === 'path' ? 'none' : '#38BDF8'),
        stroke: safeColor(sh.stroke, INK),
        strokeWidth: Math.max(0, Math.min(14, num(sh.strokeWidth, 4.5))),
        opacity: Math.max(0.1, Math.min(1, num(sh.opacity, 1)))
      };
      if (type === 'rect') {
        return { ...base, x: num(sh.x, -60), y: num(sh.y, -60), width: Math.max(4, Math.min(380, num(sh.width, 120))), height: Math.max(4, Math.min(380, num(sh.height, 120))), rx: Math.max(0, num(sh.rx, 8)) };
      }
      if (type === 'circle') {
        return { ...base, cx: num(sh.cx, 0), cy: num(sh.cy, 0), r: Math.max(2, Math.min(180, num(sh.r, 50))) };
      }
      if (type === 'ellipse') {
        return { ...base, cx: num(sh.cx, 0), cy: num(sh.cy, 0), rx: Math.max(2, Math.min(180, num(sh.rx, 60))), ry: Math.max(2, Math.min(180, num(sh.ry, 40))) };
      }
      if (type === 'line') {
        return { ...base, x1: num(sh.x1, -60), y1: num(sh.y1, 0), x2: num(sh.x2, 60), y2: num(sh.y2, 0) };
      }
      if (type === 'polygon') {
        const pts = String(sh.points || '0,-60 60,40 -60,40').replace(/[^0-9.,\-\s]/g, '').trim();
        return { ...base, points: pts || '0,-60 60,40 -60,40' };
      }
      // path
      const d = String(sh.d || 'M -50 0 Q 0 -60 50 0 Z').replace(/[^0-9A-Za-z.,\-\s]/g, '').trim();
      return { ...base, d: d || 'M -50 0 Q 0 -60 50 0 Z' };
    });
  if (!shapes.length) return null;
  return { title: String(spec.title || '').slice(0, 22), shapes };
}

const PropBacking = ({ x, y, scale, shadowY }) => {
  const isFloating = y < 1340;
  if (isFloating) {
    return (
      <g pointerEvents="none">
        <circle cx={x} cy={y} r={168 * scale} fill="#FFFFFF" opacity="0.14" />
        <CastShadow x={x - 10 * scale} y={y + 148 * scale} rx={88 * scale} ry={14 * scale} skew={-18} opacity={0.14} />
      </g>
    );
  }
  const shY = shadowY != null ? shadowY : (y + 165 * scale);
  return <CastShadow x={x - 16 * scale} y={shY} rx={112 * scale} ry={22 * scale} skew={-30} opacity={0.22} />;
};

export const CustomSvgPropRenderer = ({ spec, x = 540, y = 660, scale = 1, shadowY = null, localFrame = 0, fps = 30, t = 0 }) => {
  const safe = sanitizeCustomSvgSpec(spec);
  if (!safe) return null;
  const pop = spring({ frame: Math.max(0, Number(localFrame) || 0), fps, config: { damping: 12, stiffness: 150 } });
  const sc = scale * interpolate(pop, [0, 1], [0.55, 1]);
  const bob = Math.sin(t * 2.6) * 8;
  return (
    <g>
      <PropBacking x={x} y={y} scale={scale} shadowY={shadowY} />
      <g transform={`translate(${x}, ${(y + bob).toFixed(1)}) scale(${sc.toFixed(4)})`}>
        {safe.shapes.map((s, idx) => {
          const common = {
            fill: s.fill,
            stroke: s.stroke,
            strokeWidth: s.strokeWidth,
            opacity: s.opacity,
            strokeLinecap: 'round',
            strokeLinejoin: 'round'
          };
          if (s.type === 'rect') return <rect key={idx} x={s.x} y={s.y} width={s.width} height={s.height} rx={s.rx} {...common} />;
          if (s.type === 'circle') return <circle key={idx} cx={s.cx} cy={s.cy} r={s.r} {...common} />;
          if (s.type === 'ellipse') return <ellipse key={idx} cx={s.cx} cy={s.cy} rx={s.rx} ry={s.ry} {...common} />;
          if (s.type === 'line') return <line key={idx} x1={s.x1} y1={s.y1} x2={s.x2} y2={s.y2} {...common} />;
          if (s.type === 'polygon') return <polygon key={idx} points={s.points} {...common} />;
          return <path key={idx} d={s.d} {...common} />;
        })}
      </g>
    </g>
  );
};

export const HeroPropRenderer = ({
  propId = 'lightbulb_idea',
  customSvg = null,
  x = 540,
  y = 660,
  scale = 1.0,
  label = '',
  accentColor = '#FACC15',
  shadowY = null,
  localFrame = 0,
  fps = 30,
  progress = 0,
  t = 0
}) => {
  if (propId === 'custom' && customSvg) {
    return <CustomSvgPropRenderer spec={customSvg} x={x} y={y} scale={scale} shadowY={shadowY} localFrame={localFrame} fps={fps} t={t} />;
  }
  const id = HERO_PROP_IDS.includes(propId) ? propId : (customSvg ? 'custom' : 'lightbulb_idea');
  if (id === 'custom') {
    return <CustomSvgPropRenderer spec={customSvg} x={x} y={y} scale={scale} shadowY={shadowY} localFrame={localFrame} fps={fps} t={t} />;
  }

  const pop = spring({ frame: Math.max(0, Number(localFrame) || 0), fps, config: { damping: 12, stiffness: 155 } });
  const sc = scale * interpolate(pop, [0, 1], [0.55, 1]);
  const bob = Math.sin(t * 2.5) * 7;
  const pulse = 1 + Math.sin(t * 5) * 0.04;

  return (
    <g>
      <PropBacking x={x} y={y} scale={scale} shadowY={shadowY} />
      <g transform={`translate(${x}, ${(y + bob).toFixed(1)}) scale(${sc.toFixed(4)})`}>
        {id === 'skyscraper_lightning_rod' ? (() => {
          const strikeOn = ((t * 1.3) % 1.2) < 0.35;
          return (
            <g>
              {/* Gökdelen kulesi */}
              <rect x="-56" y="-40" width="112" height="210" rx="8" fill="#334155" stroke={INK} strokeWidth="5" />
              <polygon points="56,-40 82,-20 82,170 56,170" fill="#1E293B" stroke={INK} strokeWidth="4.5" />
              <rect x="-38" y="-92" width="76" height="52" rx="6" fill="#475569" stroke={INK} strokeWidth="4.5" />
              <line x1="0" y1="-92" x2="0" y2="-185" stroke="#CBD5E1" strokeWidth="10" strokeLinecap="round" />
              <circle cx="0" cy="-190" r="14" fill="#FACC15" stroke={INK} strokeWidth="4" />
              {[[-28, -12], [10, -12], [-28, 44], [10, 44], [-28, 100], [10, 100]].map(([wx, wy], i) => (
                <rect key={i} x={wx} y={wy} width="22" height="32" rx="4" fill="#FDE047" stroke={INK} strokeWidth="3" />
              ))}
              {strikeOn ? (
                <polyline points="-90,-310 -30,-230 -60,-215 0,-190" fill="none" stroke="#FEF08A" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
              ) : null}
            </g>
          );
        })() : null}

        {id === 'brain_neural_glow' ? (
          <g transform={`scale(${pulse.toFixed(3)})`}>
            <circle cx="0" cy="0" r="145" fill="#F472B6" opacity="0.2" />
            <path d="M -95 10 C -130 -40, -90 -115, -20 -110 C 0 -135, 55 -125, 85 -90 C 130 -75, 130 10, 95 45 C 105 90, 45 120, 0 95 C -55 120, -110 85, -95 10 Z" fill="#F472B6" stroke={INK} strokeWidth="5.5" strokeLinejoin="round" />
            <path d="M -55 -40 Q -15 -70 25 -35 M -45 20 Q 10 -10 60 25 M 0 -95 Q -8 -10 0 85" fill="none" stroke="#BE185D" strokeWidth="5" strokeLinecap="round" />
            {[[-48, -32], [32, -40], [52, 24], [-34, 38], [0, -10]].map(([nx, ny], i) => (
              <circle key={i} cx={nx} cy={ny} r={8 + Math.sin(t * 7 + i) * 3} fill="#FEF08A" stroke={INK} strokeWidth="3" />
            ))}
          </g>
        ) : null}

        {id === 'cash_palette_stack' ? (
          <g>
            {[0, 1, 2].map((row) => (
              <g key={row} transform={`translate(${(row - 1) * 14}, ${85 - row * 48})`}>
                <rect x="-110" y="-28" width="220" height="54" rx="8" fill="#4ADE80" stroke={INK} strokeWidth="4.8" />
                <rect x="-92" y="-16" width="184" height="30" rx="4" fill="#86EFAC" stroke={INK} strokeWidth="2.5" />
                <rect x="-18" y="-28" width="36" height="54" fill="#F8FAFC" stroke={INK} strokeWidth="3.5" />
                <text x="0" y="9" textAnchor="middle" fill="#15803D" fontSize="28" fontWeight="900">$</text>
              </g>
            ))}
          </g>
        ) : null}

        {id === 'clock_countdown' ? (() => {
          const ang = t * 65;
          return (
            <g>
              <circle cx="0" cy="0" r="126" fill="#FACC15" stroke={INK} strokeWidth="6" />
              <circle cx="0" cy="0" r="102" fill="#FFFFFF" stroke={INK} strokeWidth="4.5" />
              <line x1="0" y1="0" x2="0" y2="-62" stroke={INK} strokeWidth="8" strokeLinecap="round" transform={`rotate(${(ang * 0.15).toFixed(1)})`} />
              <line x1="0" y1="0" x2="54" y2="0" stroke="#DC2626" strokeWidth="5.5" strokeLinecap="round" transform={`rotate(${ang.toFixed(1)})`} />
              <circle cx="0" cy="0" r="11" fill={INK} />
            </g>
          );
        })() : null}

        {id === 'airplane_window' ? (
          <g>
            <rect x="-108" y="-140" width="216" height="280" rx="95" fill="#E2E8F0" stroke={INK} strokeWidth="6" />
            <rect x="-82" y="-114" width="164" height="228" rx="74" fill="#38BDF8" stroke={INK} strokeWidth="5" />
            <ellipse cx="-20" cy="-30" rx="48" ry="22" fill="#FFFFFF" opacity="0.9" />
            <ellipse cx="26" cy="24" rx="42" ry="18" fill="#FFFFFF" opacity="0.85" />
            {/* Kritik iğne deliği vurgusu */}
            <circle cx="0" cy="76" r={10 + Math.sin(t * 6) * 2.5} fill="#0F172A" stroke="#FACC15" strokeWidth="4" />
          </g>
        ) : null}

        {id === 'whale_ocean' ? (
          <g transform={`translate(${Math.sin(t * 1.8) * 14}, 0)`}>
            <path d="M -135 20 C -130 -75, 45 -95, 110 -15 L 155 -55 L 145 10 L 165 55 L 105 35 C 35 75, -125 65, -135 20 Z" fill="#0284C7" stroke={INK} strokeWidth="5.5" strokeLinejoin="round" />
            <path d="M -125 22 Q -20 58 85 28 Q 20 75 -110 38 Z" fill="#BAE6FD" />
            <circle cx="-74" cy="-8" r="9" fill="#FFFFFF" stroke={INK} strokeWidth="3.5" />
            <circle cx="-74" cy="-8" r="4" fill={INK} />
          </g>
        ) : null}

        {id === 'goldfish_tank' ? (
          <g>
            <rect x="-125" y="-95" width="250" height="190" rx="22" fill="#E0F2FE" stroke={INK} strokeWidth="5.5" />
            <path d="M -118 -20 Q 0 -34 118 -20 L 118 88 L -118 88 Z" fill="#38BDF8" opacity="0.65" />
            <g transform={`translate(${Math.sin(t * 2.2) * 32}, 18)`}>
              <ellipse cx="0" cy="0" rx="44" ry="26" fill="#F97316" stroke={INK} strokeWidth="4.5" />
              <polygon points="-40,0 -74,-22 -74,22" fill="#FB923C" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
              <circle cx="22" cy="-6" r="5" fill="#1E1816" />
            </g>
          </g>
        ) : null}

        {id === 'dna_helix' ? (
          <g>
            {[-90, -45, 0, 45, 90].map((dy, i) => {
              const xOff = Math.sin(t * 3 + i * 0.9) * 66;
              return (
                <g key={i}>
                  <line x1={-xOff} y1={dy} x2={xOff} y2={dy} stroke="#94A3B8" strokeWidth="6" />
                  <circle cx={-xOff} cy={dy} r="16" fill="#38BDF8" stroke={INK} strokeWidth="4" />
                  <circle cx={xOff} cy={dy} r="16" fill="#F43F5E" stroke={INK} strokeWidth="4" />
                </g>
              );
            })}
          </g>
        ) : null}

        {id === 'earth_globe' ? (
          <g>
            <circle cx="0" cy="0" r="118" fill="#0284C7" stroke={INK} strokeWidth="5.5" />
            <path d="M -68 -48 Q -20 -75 18 -30 Q -12 8 -55 10 Z" fill="#4ADE80" stroke={INK} strokeWidth="4" />
            <path d="M 22 -8 Q 78 -20 84 42 Q 36 68 12 24 Z" fill="#22C55E" stroke={INK} strokeWidth="4" />
            <path d="M -40 42 Q -5 30 8 76 Q -32 94 -48 62 Z" fill="#4ADE80" stroke={INK} strokeWidth="4" />
          </g>
        ) : null}

        {id === 'rocket_launch' ? (
          <g transform={`translate(0, ${(Math.sin(t * 8) * 6).toFixed(1)}) rotate(-12)`}>
            <polygon points="-24,84 24,84 0,160" fill="#FACC15" stroke={INK} strokeWidth="4" />
            <path d="M -42 60 L -74 96 L -34 86 Z M 42 60 L 74 96 L 34 86 Z" fill="#DC2626" stroke={INK} strokeWidth="4.5" strokeLinejoin="round" />
            <path d="M 0 -130 C 48 -70, 52 20, 42 84 L -42 84 C -52 20, -48 -70, 0 -130 Z" fill="#F8FAFC" stroke={INK} strokeWidth="5.5" />
            <circle cx="0" cy="-22" r="24" fill="#38BDF8" stroke={INK} strokeWidth="4.5" />
          </g>
        ) : null}

        {id === 'vintage_book' ? (
          <g transform="rotate(-6)">
            <rect x="-105" y="-120" width="210" height="240" rx="14" fill="#92400E" stroke={INK} strokeWidth="5.5" />
            <rect x="-80" y="-102" width="170" height="204" rx="8" fill="#FEF3C7" stroke={INK} strokeWidth="4" />
            <rect x="-46" y="-58" width="110" height="72" rx="6" fill="#FDE68A" stroke={INK} strokeWidth="3.5" />
            <line x1="-26" y1="45" x2="48" y2="45" stroke={INK} strokeWidth="5" strokeLinecap="round" />
            <line x1="-26" y1="70" x2="36" y2="70" stroke={INK} strokeWidth="5" strokeLinecap="round" />
          </g>
        ) : null}

        {id === 'smartphone_alert' ? (
          <g transform={`rotate(${(Math.sin(t * 14) * 2.5).toFixed(1)})`}>
            <rect x="-78" y="-134" width="156" height="268" rx="26" fill="#1E293B" stroke={INK} strokeWidth="5.5" />
            <rect x="-62" y="-108" width="124" height="212" rx="12" fill="#0F172A" />
            <rect x="-52" y="-52" width="104" height="68" rx="12" fill="#EF4444" stroke="#FFFFFF" strokeWidth="3.5" />
            <text x="0" y="-10" textAnchor="middle" fill="#FFFFFF" fontSize="26" fontWeight="900" fontFamily="'Segoe UI', Arial, sans-serif">ALERT!</text>
          </g>
        ) : null}

        {id === 'megaphone_wave' ? (
          <g transform="rotate(-12)">
            <polygon points="-70,-28 65,-86 65,86 -70,28" fill="#EF4444" stroke={INK} strokeWidth="5.5" strokeLinejoin="round" />
            <rect x="-92" y="-28" width="32" height="56" rx="8" fill="#334155" stroke={INK} strokeWidth="4.5" />
            <rect x="-65" y="24" width="24" height="54" rx="6" fill="#1E293B" stroke={INK} strokeWidth="4" />
            <path d="M 88 -40 Q 124 0 88 40 M 114 -68 Q 160 0 114 68" fill="none" stroke="#FACC15" strokeWidth="7" strokeLinecap="round" opacity={0.5 + Math.sin(t * 8) * 0.4} />
          </g>
        ) : null}

        {id === 'coffee_cup_steam' ? (
          <g>
            <path d={`M -34 -68 Q ${-46 + Math.sin(t * 4) * 10} -108 -26 -140 M 14 -68 Q ${26 - Math.sin(t * 4) * 10} -108 18 -140`} fill="none" stroke="#FFFFFF" strokeWidth="8" strokeLinecap="round" opacity="0.85" />
            <path d="M -78 -44 L 78 -44 L 58 84 L -58 84 Z" fill="#F8FAFC" stroke={INK} strokeWidth="5.5" strokeLinejoin="round" />
            <path d="M 74 -20 Q 118 -12 72 34" fill="none" stroke={INK} strokeWidth="8" strokeLinecap="round" />
            <ellipse cx="0" cy="-44" rx="78" ry="18" fill="#78350F" stroke={INK} strokeWidth="4.5" />
          </g>
        ) : null}

        {id === 'heart_pulse' ? (
          <g transform={`scale(${(1 + Math.abs(Math.sin(t * 5.2)) * 0.08).toFixed(3)})`}>
            <path d="M 0 98 C -130 14, -135 -95, -52 -102 C -12 -105, 0 -64, 0 -48 C 0 -64, 12 -105, 52 -102 C 135 -95, 130 14, 0 98 Z" fill="#EF4444" stroke={INK} strokeWidth="5.5" strokeLinejoin="round" />
            <polyline points="-72,0 -34,0 -18,-36 4,38 22,-18 36,0 74,0" fill="none" stroke="#FFFFFF" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        ) : null}

        {id === 'trophy_gold' ? (
          <g>
            <path d="M -76 -84 L 76 -84 Q 72 28 0 42 Q -72 28 -76 -84 Z" fill="#FACC15" stroke={INK} strokeWidth="5.5" strokeLinejoin="round" />
            <path d="M -74 -64 Q -114 -56 -80 4 M 74 -64 Q 114 -56 80 4" fill="none" stroke={INK} strokeWidth="8" strokeLinecap="round" />
            <rect x="-18" y="42" width="36" height="48" fill="#EAB308" stroke={INK} strokeWidth="4.5" />
            <rect x="-64" y="88" width="128" height="32" rx="8" fill="#78350F" stroke={INK} strokeWidth="5" />
          </g>
        ) : null}

        {id === 'magnifying_glass' ? (
          <g transform={`rotate(${(Math.sin(t * 2) * 8).toFixed(1)})`}>
            <rect x="44" y="44" width="28" height="106" rx="12" fill="#78350F" stroke={INK} strokeWidth="5" transform="rotate(-45 58 96)" />
            <circle cx="-18" cy="-18" r="88" fill="#BAE6FD" stroke="#334155" strokeWidth="14" opacity="0.88" />
            <circle cx="-18" cy="-18" r="88" fill="none" stroke={INK} strokeWidth="5" />
            <path d="M -68 -42 Q -46 -74 -10 -70" fill="none" stroke="#FFFFFF" strokeWidth="8" strokeLinecap="round" opacity="0.8" />
          </g>
        ) : null}

        {id === 'lightbulb_idea' ? (
          <g transform={`scale(${pulse.toFixed(3)})`}>
            <circle cx="0" cy="-22" r="128" fill="#FEF08A" opacity="0.32" />
            <path d="M -64 -26 A 74 74 0 1 1 64 -26 C 56 18, 36 42, 34 68 L -34 68 C -36 42, -56 18, -64 -26 Z" fill="#FACC15" stroke={INK} strokeWidth="5.5" strokeLinejoin="round" />
            <rect x="-32" y="68" width="64" height="36" rx="10" fill="#94A3B8" stroke={INK} strokeWidth="4.8" />
            <path d="M -22 -16 L -8 -40 L 8 -16 L 22 -40" fill="none" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" />
          </g>
        ) : null}

        {id === 'scale_balance' ? (() => {
          const tilt = Math.sin(t * 2.2) * 9;
          return (
            <g>
              <rect x="-12" y="-92" width="24" height="196" fill="#475569" stroke={INK} strokeWidth="4.5" />
              <rect x="-72" y="96" width="144" height="24" rx="8" fill="#334155" stroke={INK} strokeWidth="4.5" />
              <g transform={`translate(0, -86) rotate(${tilt.toFixed(1)})`}>
                <rect x="-106" y="-8" width="212" height="16" rx="6" fill="#FACC15" stroke={INK} strokeWidth="4.5" />
                <path d="M -126 58 L -66 58 L -96 0 Z M 66 58 L 126 58 L 96 0 Z" fill="none" stroke={INK} strokeWidth="4" />
                <path d="M -134 58 Q -96 90 -58 58 Z" fill="#38BDF8" stroke={INK} strokeWidth="4" />
                <path d="M 58 58 Q 96 90 134 58 Z" fill="#F43F5E" stroke={INK} strokeWidth="4" />
              </g>
            </g>
          );
        })() : null}

        {id === 'weather_cloud_bolt' ? (
          <g>
            <path d="M -98 18 C -124 18, -134 -34, -84 -42 C -74 -102, 16 -108, 36 -54 C 92 -56, 122 18, 76 18 Z" fill="#E2E8F0" stroke={INK} strokeWidth="5.5" strokeLinejoin="round" />
            <polygon points="-8,18 24,18 -4,68 26,68 -28,136 -6,82 -34,82" fill="#FACC15" stroke={INK} strokeWidth="4.5" strokeLinejoin="round" />
          </g>
        ) : null}

        {id === 'battery_charge' ? (() => {
          const fillRatio = 0.25 + Math.min(0.75, progress * 0.9);
          return (
            <g>
              <rect x="-32" y="-128" width="64" height="22" rx="6" fill="#94A3B8" stroke={INK} strokeWidth="4.5" />
              <rect x="-76" y="-108" width="152" height="224" rx="18" fill="#1E293B" stroke={INK} strokeWidth="5.5" />
              <rect x="-58" y={98 - 186 * fillRatio} width="116" height={186 * fillRatio} rx="10" fill={accentColor || '#4ADE80'} />
              <polygon points="-6,-42 22,-42 0,2 26,2 -18,64 -2,16 -24,16" fill="#FFFFFF" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
            </g>
          );
        })() : null}

        {id === 'microscope_lab' ? (
          <g>
            <rect x="-72" y="96" width="144" height="26" rx="8" fill="#334155" stroke={INK} strokeWidth="4.8" />
            <path d="M 30 96 C 72 48, 72 -52, 16 -84" fill="none" stroke="#64748B" strokeWidth="24" strokeLinecap="round" />
            <path d="M 30 96 C 72 48, 72 -52, 16 -84" fill="none" stroke={INK} strokeWidth="5" />
            <rect x="-36" y="-116" width="38" height="120" rx="10" fill="#E2E8F0" stroke={INK} strokeWidth="4.8" transform="rotate(24 -17 -56)" />
            <rect x="-66" y="34" width="96" height="16" rx="5" fill="#38BDF8" stroke={INK} strokeWidth="4" />
          </g>
        ) : null}

        {id === 'compass_map' ? (
          <g>
            <circle cx="0" cy="0" r="118" fill="#F59E0B" stroke={INK} strokeWidth="5.5" />
            <circle cx="0" cy="0" r="96" fill="#FEF3C7" stroke={INK} strokeWidth="4" />
            <g transform={`rotate(${(Math.sin(t * 2.4) * 28).toFixed(1)})`}>
              <polygon points="0,-72 18,0 -18,0" fill="#DC2626" stroke={INK} strokeWidth="4" />
              <polygon points="0,72 18,0 -18,0" fill="#334155" stroke={INK} strokeWidth="4" />
              <circle cx="0" cy="0" r="10" fill="#FACC15" stroke={INK} strokeWidth="3.5" />
            </g>
          </g>
        ) : null}

        {id === 'shield_armor' ? (
          <g>
            <path d="M 0 -122 L 96 -86 L 84 18 C 72 82, 0 124, 0 124 C 0 124, -72 82, -84 18 L -96 -86 Z" fill="#2563EB" stroke={INK} strokeWidth="5.5" strokeLinejoin="round" />
            <path d="M 0 -92 L 66 -66 L 56 10 C 48 56, 0 88, 0 88 Z" fill="#60A5FA" opacity="0.45" />
          </g>
        ) : null}

        {label ? (
          <g transform="translate(0, 168)">
            <rect x="-126" y="-22" width="252" height="44" rx="22" fill="#0F172A" stroke="#FACC15" strokeWidth="3.5" />
            <text x="0" y="8" textAnchor="middle" fill="#FFFFFF" fontSize="22" fontWeight="900" fontFamily="'Segoe UI', Arial, sans-serif">
              {String(label).slice(0, 18)}
            </text>
          </g>
        ) : null}
      </g>
    </g>
  );
};
