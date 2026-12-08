import React from 'react';
import { interpolate, spring } from 'remotion';

const clamp01 = (v) => Math.max(0, Math.min(1, v));

export const TrafficSvg = ({ frame, fps, accent = '#2563EB' }) => {
  const t = frame / fps;
  const dashOffset = (t * 68) % 72;
  const headlightsOn = Math.sin(t * 9.5) > -0.15;
  const brakeOn = Math.sin(t * 6.5 + 1.2) > -0.1;
  const carColors = [accent, '#EF4444', '#3B82F6', '#10B981', '#F59E0B', '#8B5CF6'];

  const cars = [];
  for (let lane = 0; lane < 2; lane++) {
    const cy = lane === 0 ? 74 : 158;
    for (let k = 0; k < 3; k++) {
      const idx = lane * 3 + k;
      const enter = spring({ frame: Math.max(0, frame - idx * 4), fps, config: { damping: 14, stiffness: 120 } });
      const targetX = 56 + k * 212 + (lane === 1 ? 34 : 0);
      const drift = Math.sin(t * 3.0 + k * 1.3 + lane) * 7;
      const cx = -130 + (targetX + 130) * enter + drift;
      const col = carColors[idx % carColors.length];
      const beamOpacity = headlightsOn ? 0.42 + 0.16 * Math.abs(Math.sin(t * 10 + k)) : 0.14;
      cars.push(
        <g key={idx} transform={`translate(${cx.toFixed(1)}, ${cy})`}>
          <rect x="6" y="8" width="134" height="56" rx="16" fill="rgba(15,23,42,0.42)" />
          <rect x="0" y="0" width="134" height="56" rx="16" fill={col} />
          <rect x="30" y="10" width="64" height="36" rx="8" fill="#CBE8FF" opacity="0.9" />
          <polygon points={`134,14 198,-6 198,32`} fill="#FEF08A" opacity={beamOpacity} />
          <polygon points={`134,42 198,24 198,62`} fill="#FEF08A" opacity={beamOpacity} />
          <circle cx="131" cy="14" r="7" fill="#FFFBEB" opacity={headlightsOn ? 1 : 0.35} />
          <circle cx="131" cy="42" r="7" fill="#FFFBEB" opacity={headlightsOn ? 1 : 0.35} />
          <circle cx="3" cy="14" r="6" fill="#EF4444" opacity={brakeOn ? 0.96 : 0.35} />
          <circle cx="3" cy="42" r="6" fill="#EF4444" opacity={brakeOn ? 0.96 : 0.35} />
        </g>
      );
    }
  }

  return (
    <svg viewBox="0 0 800 280" width="100%" height="100%">
      <rect x="18" y="34" width="764" height="212" rx="26" fill="#2D3748" />
      <rect x="34" y="48" width="732" height="6" rx="3" fill="#E2E8F0" opacity="0.88" />
      <rect x="34" y="226" width="732" height="6" rx="3" fill="#E2E8F0" opacity="0.88" />
      <line
        x1="34"
        y1="140"
        x2="766"
        y2="140"
        stroke="#FACC15"
        strokeWidth="8"
        strokeDasharray="40 32"
        strokeDashoffset={dashOffset}
        strokeLinecap="round"
      />
      {cars}
    </svg>
  );
};

export const BeeHoneySvg = ({ frame, fps, accent = '#D97706' }) => {
  const t = frame / fps;
  const bx = 112 + Math.cos(t * 2.6) * 24;
  const by = 92 + Math.sin(t * 4.4) * 18;
  const wing = Math.sin(t * 26) * 10;
  const dropPhase = (t * 0.95) % 1;
  const dy = 70 + (1 - Math.pow(1 - dropPhase, 3)) * 68;
  const rip = dropPhase > 0.72 ? (dropPhase - 0.72) / 0.28 : 0;

  return (
    <svg viewBox="0 0 380 260" width="100%" height="100%">
      <g transform="translate(260, 140)">
        <ellipse cx="0" cy="64" rx="64" ry="16" fill="#F59E0B" opacity="0.18" />
        <rect x="-50" y="-36" width="100" height="108" rx="26" fill="#FEF3C7" stroke="#D97706" strokeWidth="4" />
        <rect x="-42" y="-10" width="84" height="74" rx="18" fill="#F59E0B" />
        <rect x="-42" y="28" width="84" height="36" rx="14" fill="#D97706" opacity="0.85" />
        <rect x="-42" y="-56" width="84" height="24" rx="10" fill="#92400E" />
        <rect x="-30" y="-22" width="12" height="58" rx="6" fill="#FFFFFF" opacity="0.55" />
      </g>
      <g>
        <path
          d={`M 186 ${dy - 24} C 170 ${dy + 2}, 168 ${dy + 18}, 186 ${dy + 18} C 204 ${dy + 18}, 202 ${dy + 2}, 186 ${dy - 24} Z`}
          fill="#F59E0B"
        />
        <circle cx="180" cy={dy + 4} r="4.5" fill="#FFFBEB" opacity="0.7" />
        {rip > 0 && (
          <ellipse cx="186" cy="166" rx={14 + rip * 26} ry={5 + rip * 7} fill="none" stroke="#F59E0B" strokeWidth="3" opacity={0.8 * (1 - rip)} />
        )}
      </g>
      <g>
        {[1, 2, 3].map((d) => (
          <circle key={d} cx={bx - 34 - d * 18} cy={by + Math.sin(t * 4.4 - d * 0.6) * 10} r="4.5" fill={accent} opacity={0.55 - d * 0.13} />
        ))}
        <g transform={`translate(${bx.toFixed(1)}, ${by.toFixed(1)})`}>
          <ellipse cx="-8" cy={-26 + wing * 0.4} rx="22" ry="15" fill="#E0F2FE" opacity="0.9" />
          <ellipse cx="14" cy={-24 - wing * 0.4} rx="20" ry="13" fill="#E0F2FE" opacity="0.84" />
          <ellipse cx="0" cy="0" rx="34" ry="22" fill="#FACC15" stroke="#1E293B" strokeWidth="3" />
          <rect x="-14" y="-20" width="9" height="40" fill="#1E293B" />
          <rect x="2" y="-20" width="9" height="40" fill="#1E293B" />
          <circle cx="21" cy="-4" r="4.2" fill="#1E293B" />
          <line x1="26" y1="-14" x2="36" y2="-28" stroke="#1E293B" strokeWidth="3" strokeLinecap="round" />
        </g>
      </g>
    </svg>
  );
};

export const HoneycombSvg = ({ frame, fps }) => {
  const t = frame / fps;
  const r = 36;
  const dx = r * 1.82;
  const dy = r * 1.58;
  const cells = [
    [0, 0], [-dx, 0], [dx, 0],
    [-dx * 0.5, -dy], [dx * 0.5, -dy],
    [-dx * 0.5, dy], [dx * 0.5, dy]
  ];
  const wave = (t * 2.2) % cells.length;
  const hexPoints = (cx, cy, rad) =>
    Array.from({ length: 6 }, (_, i) => {
      const a = (Math.PI / 3) * i - Math.PI / 6;
      return `${(cx + Math.cos(a) * rad).toFixed(1)},${(cy + Math.sin(a) * rad).toFixed(1)}`;
    }).join(' ');

  return (
    <svg viewBox="0 0 380 260" width="100%" height="100%">
      {cells.map(([ox, oy], idx) => {
        const hx = 190 + ox;
        const hy = 130 + oy;
        const dist = Math.abs((idx - wave + cells.length) % cells.length);
        const lit = dist < 1.8;
        return (
          <g key={idx}>
            <polygon points={hexPoints(hx, hy, r)} fill="#B45309" />
            <polygon points={hexPoints(hx, hy, r - 5)} fill={lit ? '#FBBF24' : '#F59E0B'} />
            <circle cx={hx - 9} cy={hy - 9} r="6" fill="#FFFBEB" opacity={lit ? 0.65 : 0.3} />
          </g>
        );
      })}
    </svg>
  );
};

export const ShieldProtectSvg = ({ frame, fps, accent = '#10B981' }) => {
  const t = frame / fps;
  const scale = 1 + 0.045 * Math.sin(t * 4.0);
  const checkProg = clamp01((t - 0.1) / 0.45);
  return (
    <svg viewBox="24 22 332 216" width="100%" height="100%">
      <circle cx="190" cy="130" r={96 + Math.sin(t * 3.5) * 8} fill={accent} opacity="0.14" />
      <g transform={`translate(190,130) scale(${scale.toFixed(3)})`}>
        <path
          d="M 0 -86 L 74 -52 L 66 20 C 56 58 28 80 0 92 C -28 80 -56 58 -66 20 L -74 -52 Z"
          fill={accent}
        />
        <path
          d="M 0 -70 L 58 -42 L 52 16 C 44 46 22 64 0 74 C -22 64 -44 46 -52 16 L -58 -42 Z"
          fill="#FFFFFF"
          opacity="0.96"
        />
        <path
          d="M -26 4 L -6 24 L 30 -20"
          fill="none"
          stroke={accent}
          strokeWidth="12"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray="110"
          strokeDashoffset={(1 - checkProg) * 110}
        />
      </g>
      {[0, 1, 2, 3].map((i) => {
        const ph = (t * 1.4 + i * 0.25) % 1;
        const bounce = ph < 0.5 ? ph * 2 : (1 - ph) * 2;
        const side = i % 2 === 0 ? -1 : 1;
        const px = 190 + side * (94 + (1 - bounce) * 58);
        const py = 92 + Math.floor(i / 2) * 76;
        return (
          <g key={i}>
            <circle cx={px} cy={py} r="12" fill="#EF4444" opacity="0.86" />
            <circle cx={px} cy={py} r="4.5" fill="#FECACA" />
          </g>
        );
      })}
    </svg>
  );
};

export const ComparisonBarsSvg = ({ frame, fps, accent = '#2563EB', secondary = '#10B981' }) => {
  const t = frame / fps;
  const grow = spring({ frame, fps, config: { damping: 14, stiffness: 100 } });
  const heights = [62, 108, 86, 158];
  const cols = ['#94A3B8', secondary, '#F59E0B', accent];
  const baseY = 212;
  const pts = heights.map((mh, i) => {
    const breath = 1 + 0.035 * Math.sin(t * 3.5 + i);
    const bh = Math.max(16, mh * grow * breath);
    const bx = 66 + i * 74;
    const by = baseY - bh;
    return { bx, by, bh, cx: bx + 26, topY: by - 18, col: cols[i] };
  });
  const poly = pts.map((p) => `${p.cx},${p.topY.toFixed(1)}`).join(' ');

  return (
    <svg viewBox="34 22 316 206" width="100%" height="100%">
      <rect x="44" y={baseY} width="296" height="7" rx="3.5" fill="#94A3B8" />
      {pts.map((p, i) => (
        <rect key={i} x={p.bx} y={p.by} width="52" height={p.bh} rx="12" fill={p.col} />
      ))}
      <polyline points={poly} fill="none" stroke={accent} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={pts[3].cx} cy={pts[3].topY} r="11" fill="#FACC15" stroke="#FFFFFF" strokeWidth="3" />
    </svg>
  );
};

export const ProcessTimelineSvg = ({ frame, fps, accent = '#2563EB', secondary = '#06B6D4' }) => {
  const t = frame / fps;
  const prog = (t * 0.55) % 1;
  const xs = [130, 400, 670];
  const activeW = Math.max(24, 540 * prog);

  return (
    <svg viewBox="0 0 800 240" width="100%" height="100%">
      <rect x="130" y="114" width="540" height="12" rx="6" fill="#CBD5E1" />
      <rect x="130" y="114" width={activeW} height="12" rx="6" fill={accent} />
      <circle cx={130 + activeW} cy="120" r="22" fill="#FACC15" opacity="0.45" />
      {xs.map((nx, i) => {
        const active = prog >= i * 0.34;
        const r = active ? 40 + Math.sin(t * 4 + i) * 3.5 : 34;
        return (
          <g key={i}>
            <circle cx={nx} cy="120" r={r + 14} fill={active ? accent : secondary} opacity={active ? 0.2 : 0.08} />
            <circle cx={nx} cy="120" r={r} fill={active ? accent : '#E2E8F0'} />
            <circle cx={nx} cy="120" r={r * 0.44} fill="#FFFFFF" />
            {i < 2 && (
              <polygon
                points={`${(xs[i] + xs[i + 1]) / 2 + 12},82 ${(xs[i] + xs[i + 1]) / 2 - 10},68 ${(xs[i] + xs[i + 1]) / 2 - 10},96`}
                fill={accent}
                opacity="0.82"
              />
            )}
          </g>
        );
      })}
    </svg>
  );
};

export const WaterMoleculeSvg = ({ frame, fps, accent = '#0EA5E9' }) => {
  const t = frame / fps;
  const bob = Math.sin(t * 3.2) * 10;
  return (
    <svg viewBox="64 26 252 210" width="100%" height="100%">
      <circle cx="190" cy={132 + bob} r="78" fill="#0EA5E9" opacity="0.14" />
      {[0, 1, 2].map((i) => {
        const ang = t * 1.8 + i * ((Math.PI * 2) / 3);
        const ox = 190 + Math.cos(ang) * 100;
        const oy = 132 + Math.sin(ang) * 58;
        return (
          <g key={i}>
            <line x1="190" y1={132 + bob} x2={ox} y2={oy} stroke={accent} strokeWidth="4" opacity="0.38" />
            <circle cx={ox} cy={oy} r="20" fill={i === 0 ? accent : '#38BDF8'} />
            <circle cx={ox - 5} cy={oy - 5} r="5.5" fill="#FFFFFF" opacity="0.72" />
          </g>
        );
      })}
      <path
        d={`M 190 ${70 + bob} C 148 ${126 + bob}, 144 ${176 + bob}, 190 ${176 + bob} C 236 ${176 + bob}, 232 ${126 + bob}, 190 ${70 + bob} Z`}
        fill="#0EA5E9"
      />
      <circle cx="176" cy={138 + bob} r="9" fill="#FFFFFF" opacity="0.6" />
    </svg>
  );
};

export const EyePerceptionSvg = ({ frame, fps, accent = '#2563EB' }) => {
  const t = frame / fps;
  const scanX = Math.sin(t * 2.6) * 26;
  const blink = (t % 3.1) > 2.95;
  const ringR = 82 + ((t * 50) % 48);
  return (
    <svg viewBox="32 34 316 192" width="100%" height="100%">
      <ellipse cx="190" cy="130" rx={ringR} ry={ringR * 0.62} fill="none" stroke={accent} strokeWidth="3.5" opacity="0.32" />
      <ellipse cx="190" cy="130" rx="112" ry={blink ? 12 : 62} fill={accent} />
      {!blink && (
        <>
          <ellipse cx="190" cy="130" rx="96" ry="48" fill="#FFFFFF" />
          <circle cx={190 + scanX} cy="130" r="32" fill={accent} />
          <circle cx={190 + scanX} cy="130" r="15" fill="#0F172A" />
          <circle cx={190 + scanX - 9} cy="121" r="6.5" fill="#FFFFFF" />
        </>
      )}
      {[0, 1, 2].map((i) => {
        const a = t * 1.4 + i * 2.1;
        return <circle key={i} cx={190 + Math.cos(a) * 140} cy={130 + Math.sin(a) * 78} r="11" fill="#FACC15" />;
      })}
    </svg>
  );
};

export const BrainSignalSvg = ({ frame, fps, accent = '#38BDF8', secondary = '#34D399' }) => {
  const t = frame / fps;
  const pulse = 1 + 0.035 * Math.sin(t * 3.2);
  return (
    <svg viewBox="58 34 264 226" width="100%" height="100%">
      <defs>
        <linearGradient id="brainGradL" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={accent} />
          <stop offset="100%" stopColor={secondary} />
        </linearGradient>
      </defs>
      <g transform={`translate(190,136) scale(${pulse.toFixed(3)})`}>
        {/* Soft cortical aura */}
        <ellipse cx="0" cy="0" rx="126" ry="96" fill={accent} opacity="0.14" />

        {/* Brainstem */}
        <path d="M -16 66 L -12 106 Q 0 116 12 106 L 16 66 Z" fill={secondary} opacity="0.88" />
        <line x1="0" y1="68" x2="0" y2="104" stroke="#FFFFFF" strokeWidth="2.5" opacity="0.35" />

        {/* Left cerebral hemisphere (sculpted anatomical silhouette) */}
        <path
          d="M -6 -76 C -42 -84 -78 -62 -86 -34 C -106 -22 -110 14 -92 38 C -94 64 -68 82 -38 78 C -22 76 -10 68 -6 56 Z"
          fill="url(#brainGradL)"
          stroke="#E0F2FE"
          strokeWidth="3"
          strokeOpacity="0.45"
        />
        {/* Right cerebral hemisphere */}
        <path
          d="M 6 -76 C 42 -84 78 -62 86 -34 C 106 -22 110 14 92 38 C 94 64 68 82 38 78 C 22 76 10 68 6 56 Z"
          fill="url(#brainGradL)"
          stroke="#E0F2FE"
          strokeWidth="3"
          strokeOpacity="0.45"
        />

        {/* Cortical folds (gyri / sulci) — unmistakable anatomical brain detail */}
        <g fill="none" stroke="#082F49" strokeWidth="4.5" strokeLinecap="round" opacity="0.62">
          <path d="M -22 -54 Q -52 -52 -58 -26" />
          <path d="M -78 -8 Q -52 -16 -36 6 Q -22 22 -44 38" />
          <path d="M -72 32 Q -54 52 -24 48" />
          <path d="M -34 -22 Q -20 -4 -26 20" />
          <path d="M 22 -54 Q 52 -52 58 -26" />
          <path d="M 78 -8 Q 52 -16 36 6 Q 22 22 44 38" />
          <path d="M 72 32 Q 54 52 24 48" />
          <path d="M 34 -22 Q 20 -4 26 20" />
        </g>

        {/* Luminous neural firing pathways & synaptic sparks */}
        <path
          d="M -56 -24 Q -28 -6 0 -18 Q 28 -30 56 -16"
          fill="none"
          stroke="#FDE047"
          strokeWidth="3.5"
          strokeDasharray="8 8"
          opacity={0.55 + 0.35 * Math.sin(t * 5)}
        />
        <path
          d="M -48 34 Q 0 18 48 32"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="3"
          strokeDasharray="6 8"
          opacity={0.45 + 0.35 * Math.cos(t * 4.5)}
        />
        {[
          [-56, -24, 0],
          [56, -16, 1],
          [-46, 34, 2],
          [48, 32, 3],
          [0, -18, 4]
        ].map(([sx, sy, i]) => {
          const glow = 0.55 + 0.45 * Math.sin(t * 5.2 + i * 1.3);
          return (
            <g key={i}>
              <circle cx={sx} cy={sy} r={12 + glow * 4} fill="#FDE047" opacity={glow * 0.34} />
              <circle cx={sx} cy={sy} r="5.5" fill="#FFFFFF" stroke="#FDE047" strokeWidth="2.5" />
            </g>
          );
        })}
      </g>
    </svg>
  );
};

export const ClockSvg = ({ frame, fps, accent = '#2563EB' }) => {
  const t = frame / fps;
  const secAng = -Math.PI / 2 + t * 2.2;
  const minAng = -Math.PI / 2 + t * 0.45;
  return (
    <svg viewBox="86 26 208 208" width="100%" height="100%">
      <circle cx="190" cy="130" r="98" fill={accent} opacity="0.16" />
      <circle cx="190" cy="130" r="88" fill="#FFFFFF" stroke={accent} strokeWidth="10" />
      {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
        <line
          key={deg}
          x1="190"
          y1={deg % 90 === 0 ? 52 : 56}
          x2="190"
          y2="64"
          stroke={deg % 90 === 0 ? accent : '#94A3B8'}
          strokeWidth={deg % 90 === 0 ? 4.5 : 3}
          strokeLinecap="round"
          transform={`rotate(${deg} 190 130)`}
        />
      ))}
      <line x1="190" y1="130" x2={190 + Math.cos(minAng) * 48} y2={130 + Math.sin(minAng) * 48} stroke="#1E293B" strokeWidth="7" strokeLinecap="round" />
      <line x1="190" y1="130" x2={190 + Math.cos(secAng) * 66} y2={130 + Math.sin(secAng) * 66} stroke={accent} strokeWidth="5" strokeLinecap="round" />
      <circle cx="190" cy="130" r="9" fill={accent} />
    </svg>
  );
};

export const LightbulbSvg = ({ frame, fps, accent = '#F59E0B' }) => {
  const t = frame / fps;
  const glow = 0.55 + 0.35 * Math.sin(t * 5.2);
  return (
    <svg viewBox="82 14 216 196" width="100%" height="100%">
      <circle cx="190" cy="116" r="98" fill="#FEF08A" opacity={glow * 0.52} />
      <circle cx="190" cy="112" r="54" fill="#FACC15" />
      <rect x="164" y="158" width="52" height="32" rx="9" fill="#64748B" />
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const ang = -Math.PI + (i / 5) * Math.PI;
        const r0 = 70;
        const r1 = 88 + 9 * Math.sin(t * 6 + i);
        return (
          <line
            key={i}
            x1={190 + Math.cos(ang) * r0}
            y1={112 + Math.sin(ang) * r0}
            x2={190 + Math.cos(ang) * r1}
            y2={112 + Math.sin(ang) * r1}
            stroke={accent}
            strokeWidth="6"
            strokeLinecap="round"
            opacity={glow}
          />
        );
      })}
    </svg>
  );
};

export const WordSpeechSvg = ({ frame, fps, accent = '#2563EB', secondary = '#10B981' }) => {
  const t = frame / fps;
  const y1 = 88 + Math.sin(t * 3.1) * 7;
  const y2 = 158 + Math.cos(t * 3.1) * 7;
  const w1 = 56 + 64 * (0.5 + 0.5 * Math.sin(t * 4.5));
  const w2 = 56 + 64 * (0.5 + 0.5 * Math.cos(t * 4.5));
  return (
    <svg viewBox="0 0 380 260" width="100%" height="100%">
      <g transform={`translate(0, ${y1.toFixed(1)})`}>
        <rect x="44" y="-38" width="176" height="74" rx="24" fill={accent} />
        <polygon points="80,34 110,34 66,58" fill={accent} />
        <rect x="70" y="-14" width={w1} height="11" rx="5.5" fill="#FFFFFF" opacity="0.92" />
        <rect x="70" y="8" width="94" height="11" rx="5.5" fill="#FFFFFF" opacity="0.65" />
      </g>
      <g transform={`translate(0, ${y2.toFixed(1)})`}>
        <rect x="164" y="-36" width="176" height="74" rx="24" fill={secondary} />
        <polygon points="274,36 304,36 318,60" fill={secondary} />
        <rect x="190" y="-12" width={w2} height="11" rx="5.5" fill="#FFFFFF" opacity="0.92" />
        <rect x="190" y="10" width="88" height="11" rx="5.5" fill="#FFFFFF" opacity="0.65" />
      </g>
    </svg>
  );
};

export const SoundWavesSvg = ({ frame, fps, accent = '#2563EB' }) => {
  const t = frame / fps;
  return (
    <svg viewBox="0 0 380 260" width="100%" height="100%">
      {[-3, -2, -1, 0, 1, 2, 3].map((i) => {
        const bh = 28 + 86 * Math.abs(Math.sin(t * 5.5 + i * 0.75));
        return <rect key={i} x={190 + i * 32 - 9} y={130 - bh / 2} width="18" height={bh} rx="9" fill={accent} />;
      })}
    </svg>
  );
};

export const CharacterSvg = ({
  frame,
  fps,
  accent = '#38BDF8',
  secondary = '#A855F7',
  emotion = 'curious',
  pose = 'point_side',
  variant = 'long_hair_glasses'
}) => {
  if (variant === 'long_hair_glasses') {
    return (
      <LongHairGlassesCharacterSvg
        frame={frame}
        fps={fps}
        accent={accent}
        secondary={secondary}
        emotion={emotion}
        pose={pose}
      />
    );
  }
  const t = frame / fps;
  const bob = Math.sin(t * 2.6) * 5.5;
  const torsoLean =
    pose === 'point_side'
      ? 3.2
      : pose === 'thinking_chin'
        ? -2.8
        : pose === 'amazed_raise'
          ? -1.5
          : pose === 'explain_open'
            ? Math.sin(t * 2.0) * 2.6
            : 0;
  const headTilt =
    pose === 'thinking_chin'
      ? -6 + Math.sin(t * 1.7) * 3.0
      : emotion === 'curious'
        ? Math.sin(t * 1.9) * 4.5 + 3.5
        : emotion === 'amazed'
          ? Math.sin(t * 3.1) * 3.5 - 2.5
          : emotion === 'calm'
            ? Math.sin(t * 1.3) * 2.2
            : Math.sin(t * 2.2) * 3.0;
  const blink = (t % 3.1) > 2.96;
  const talkAmp = Math.abs(Math.sin(t * 7.2)) * 0.65 + Math.abs(Math.sin(t * 11.4)) * 0.35;
  const pupilShiftX = pose === 'point_side' ? 2.6 + Math.sin(t * 1.5) * 1.2 : Math.sin(t * 1.5) * 2.1;
  const pupilShiftY = pose === 'thinking_chin' ? -1.8 : emotion === 'amazed' ? -1.4 : Math.cos(t * 1.2) * 1.0;

  const browLeftD =
    emotion === 'amazed'
      ? 'M 150 74 Q 165 61 180 71'
      : emotion === 'focused'
        ? 'M 151 78 Q 166 76 181 82'
        : emotion === 'calm'
          ? 'M 152 79 Q 166 73 180 78'
          : emotion === 'confident'
            ? 'M 151 77 Q 166 70 180 76'
            : 'M 151 79 Q 166 75 180 79';

  const browRightD =
    emotion === 'amazed'
      ? 'M 200 71 Q 215 61 230 74'
      : emotion === 'focused'
        ? 'M 199 82 Q 214 76 229 78'
        : emotion === 'calm'
          ? 'M 200 78 Q 214 73 228 79'
          : emotion === 'curious' || pose === 'thinking_chin'
            ? 'M 200 73 Q 215 63 229 73'
            : 'M 200 76 Q 214 70 229 76';

  const eyeRadius = emotion === 'amazed' ? 11.4 : 9.8;
  const mouthOpen = emotion === 'calm' ? 3 + talkAmp * 4.5 : 4 + talkAmp * 10;
  const handWave = Math.sin(t * 4.2) * 9;

  return (
    <svg viewBox="28 8 344 294" width="100%" height="100%">
      <defs>
        <linearGradient id="charSkinGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FDE2CC" />
          <stop offset="100%" stopColor="#ECB590" />
        </linearGradient>
        <linearGradient id="charJacketGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={accent} />
          <stop offset="100%" stopColor={secondary} />
        </linearGradient>
        <linearGradient id="charHairGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#2D3C5B" />
          <stop offset="100%" stopColor="#0F172A" />
        </linearGradient>
      </defs>

      {/* Rich layered character rim glow */}
      <circle cx="190" cy="148" r={126 + Math.sin(t * 2.2) * 6} fill={accent} opacity="0.14" />
      <circle cx="190" cy="136" r="94" fill={secondary} opacity="0.11" />
      <ellipse cx="190" cy="288" rx="102" ry="15" fill="#020617" opacity="0.28" />

      <g transform={`translate(0, ${bob.toFixed(1)}) rotate(${torsoLean.toFixed(2)} 190 245)`}>
        {/* Back / Left Arm variations per pose */}
        {pose === 'amazed_raise' && (
          <g>
            <path d={`M 122 194 Q 74 166 64 ${(112 + handWave * 0.7).toFixed(1)}`} fill="none" stroke="url(#charJacketGrad)" strokeWidth="25" strokeLinecap="round" />
            <circle cx="64" cy={104 + handWave * 0.7} r="15" fill="url(#charSkinGrad)" />
            <line x1="56" y1={94 + handWave * 0.7} x2="48" y2={82 + handWave * 0.7} stroke="#F6CEB2" strokeWidth="6" strokeLinecap="round" />
            <line x1="66" y1={90 + handWave * 0.7} x2="64" y2={76 + handWave * 0.7} stroke="#F6CEB2" strokeWidth="6" strokeLinecap="round" />
          </g>
        )}
        {pose === 'explain_open' && (
          <g>
            <path d={`M 120 198 Q 76 206 58 ${(178 - handWave * 0.8).toFixed(1)}`} fill="none" stroke="url(#charJacketGrad)" strokeWidth="25" strokeLinecap="round" />
            <ellipse cx="52" cy={174 - handWave * 0.8} rx="17" ry="12" fill="url(#charSkinGrad)" transform={`rotate(-18 52 ${(174 - handWave * 0.8).toFixed(1)})`} />
          </g>
        )}
        {(pose === 'point_side' || pose === 'calm_chest' || pose === 'approve_nod') && (
          <g>
            <path d="M 122 198 Q 84 222 96 254" fill="none" stroke="url(#charJacketGrad)" strokeWidth="24" strokeLinecap="round" />
            <circle cx="100" cy="256" r="14" fill="url(#charSkinGrad)" />
          </g>
        )}
        {pose === 'thinking_chin' && (
          <g>
            <path d="M 122 198 Q 92 238 156 232" fill="none" stroke="url(#charJacketGrad)" strokeWidth="24" strokeLinecap="round" />
            <circle cx="160" cy="230" r="13" fill="url(#charSkinGrad)" />
          </g>
        )}

        {/* Layered torso & detailed modern hoodie/jacket */}
        <path
          d="M 102 276 L 114 190 C 118 164 140 152 166 150 L 214 150 C 240 152 262 164 266 190 L 278 276 Z"
          fill="url(#charJacketGrad)"
        />
        {/* Shoulder rim highlight & jacket seams */}
        <path d="M 124 168 Q 146 154 166 154" fill="none" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" opacity="0.34" />
        <path d="M 256 168 Q 234 154 214 154" fill="none" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" opacity="0.34" />
        <path d="M 156 150 L 190 204 L 224 150 Z" fill="#F8FAFC" opacity="0.95" />
        <path d="M 150 150 L 184 208 L 166 215 L 136 160 Z" fill="#0F172A" opacity="0.24" />
        <path d="M 230 150 L 196 208 L 214 215 L 244 160 Z" fill="#0F172A" opacity="0.24" />
        <line x1="176" y1="184" x2="173" y2="230" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" opacity="0.86" />
        <line x1="204" y1="184" x2="207" y2="230" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" opacity="0.86" />
        <circle cx="173" cy="232" r="4" fill="#FDE047" />
        <circle cx="207" cy="232" r="4" fill="#FDE047" />
        <line x1="190" y1="204" x2="190" y2="274" stroke="#0F172A" strokeWidth="3.2" opacity="0.26" />
        <rect x="218" y="206" width="26" height="9" rx="4.5" fill="#FFFFFF" opacity="0.40" />
        <rect x="132" y="242" width="38" height="7" rx="3.5" fill="#0F172A" opacity="0.16" />
        <rect x="210" y="242" width="38" height="7" rx="3.5" fill="#0F172A" opacity="0.16" />

        {/* Neck & soft chin shadow */}
        <rect x="171" y="130" width="38" height="36" rx="16" fill="#E3AD8A" />
        <path d="M 171 142 Q 190 157 209 142 L 209 132 L 171 132 Z" fill="#C48662" opacity="0.48" />

        {/* Expressive animated head group */}
        <g transform={`rotate(${headTilt.toFixed(2)} 190 100)`}>
          {/* Back hair volume */}
          <path d="M 124 96 C 120 44 148 20 190 20 C 234 20 260 46 256 96 C 254 114 244 122 238 118 L 142 118 C 136 122 126 114 124 96 Z" fill="url(#charHairGrad)" />

          {/* Ears */}
          <circle cx="136" cy="100" r="12" fill="#ECB590" />
          <path d="M 134 95 Q 130 100 135 105" fill="none" stroke="#C48662" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="244" cy="100" r="12" fill="#ECB590" />
          <path d="M 246 95 Q 250 100 245 105" fill="none" stroke="#C48662" strokeWidth="2.5" strokeLinecap="round" />

          {/* Sculpted face with subtle jaw highlight */}
          <path
            d="M 138 84 C 138 48 162 34 190 34 C 218 34 242 48 242 84 C 242 122 220 148 190 148 C 160 148 138 122 138 84 Z"
            fill="url(#charSkinGrad)"
          />
          <ellipse cx="157" cy="112" rx="12" ry="6.5" fill="#FB7185" opacity="0.24" />
          <ellipse cx="223" cy="112" rx="12" ry="6.5" fill="#FB7185" opacity="0.24" />

          {/* Styled layered front hair sweep + sculpted tuft + specular shine */}
          <path
            d="M 134 86 C 132 40 158 18 194 20 C 228 22 248 44 246 84 C 234 62 212 52 184 56 C 164 58 148 68 134 86 Z"
            fill="url(#charHairGrad)"
          />
          <path d="M 176 22 Q 194 10 212 26" fill="none" stroke="url(#charHairGrad)" strokeWidth="10" strokeLinecap="round" />
          <path d="M 152 44 Q 186 28 222 42" fill="none" stroke="#94A3B8" strokeWidth="5" strokeLinecap="round" opacity="0.52" />

          {/* Expressive Eyebrows */}
          <path d={browLeftD} fill="none" stroke="#1E293B" strokeWidth="4.8" strokeLinecap="round" />
          <path d={browRightD} fill="none" stroke="#1E293B" strokeWidth="4.8" strokeLinecap="round" />

          {/* Detailed Eyes */}
          {blink ? (
            <>
              <path d="M 156 96 Q 168 103 180 96" fill="none" stroke="#1E293B" strokeWidth="4.2" strokeLinecap="round" />
              <path d="M 200 96 Q 212 103 224 96" fill="none" stroke="#1E293B" strokeWidth="4.2" strokeLinecap="round" />
            </>
          ) : (
            <>
              <circle cx="168" cy="95" r={eyeRadius} fill="#FFFFFF" />
              <circle cx="212" cy="95" r={eyeRadius} fill="#FFFFFF" />
              <circle cx={168 + pupilShiftX} cy={95 + pupilShiftY} r="5.9" fill="#1D4ED8" />
              <circle cx={212 + pupilShiftX} cy={95 + pupilShiftY} r="5.9" fill="#1D4ED8" />
              <circle cx={168 + pupilShiftX} cy={95 + pupilShiftY} r="3.4" fill="#0F172A" />
              <circle cx={212 + pupilShiftX} cy={95 + pupilShiftY} r="3.4" fill="#0F172A" />
              <circle cx={165 + pupilShiftX * 0.5} cy={91.5 + pupilShiftY * 0.5} r="2.3" fill="#FFFFFF" />
              <circle cx={209 + pupilShiftX * 0.5} cy={91.5 + pupilShiftY * 0.5} r="2.3" fill="#FFFFFF" />
              <path d="M 157 90 Q 168 82 179 90" fill="none" stroke="#0F172A" strokeWidth="2.8" strokeLinecap="round" />
              <path d="M 201 90 Q 212 82 223 90" fill="none" stroke="#0F172A" strokeWidth="2.8" strokeLinecap="round" />
            </>
          )}

          {/* Nose */}
          <path d="M 190 98 Q 194 108 188 111" fill="none" stroke="#C48662" strokeWidth="3" strokeLinecap="round" />

          {/* Expressive Speaking Mouth */}
          {emotion === 'amazed' ? (
            <ellipse cx="190" cy="126" rx={9.5 + talkAmp * 3} ry={7.5 + talkAmp * 5} fill="#7F1D1D" stroke="#1E293B" strokeWidth="2.4" />
          ) : (
            <g>
              <path
                d={`M 174 122 Q 190 ${128 + mouthOpen} 206 122 Q 190 ${122 + mouthOpen * 0.35} 174 122 Z`}
                fill="#7F1D1D"
              />
              <path
                d={`M 174 122 Q 190 ${126 + mouthOpen * 0.28} 206 122`}
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="3"
                strokeLinecap="round"
                opacity="0.9"
              />
              <path
                d={`M 173 122 Q 190 ${130 + mouthOpen} 207 122`}
                fill="none"
                stroke="#1E293B"
                strokeWidth="2.8"
                strokeLinecap="round"
              />
            </g>
          )}
        </g>

        {/* Right / Foreground Arm — Distinct Dynamic Pose Per Scene */}
        {pose === 'point_side' && (
          <g>
            <path d={`M 258 196 Q 298 186 326 ${(168 + handWave * 0.6).toFixed(1)}`} fill="none" stroke="url(#charJacketGrad)" strokeWidth="25" strokeLinecap="round" />
            <circle cx="330" cy={166 + handWave * 0.6} r="15" fill="url(#charSkinGrad)" />
            <line x1="336" y1={164 + handWave * 0.6} x2="356" y2={156 + handWave * 0.6} stroke="#F6CEB2" strokeWidth="8.5" strokeLinecap="round" />
            <circle cx="362" cy={154 + handWave * 0.6} r={5 + Math.sin(t * 6) * 2} fill="#FDE047" />
          </g>
        )}
        {pose === 'amazed_raise' && (
          <g>
            <path d={`M 258 194 Q 306 166 316 ${(112 - handWave * 0.7).toFixed(1)}`} fill="none" stroke="url(#charJacketGrad)" strokeWidth="25" strokeLinecap="round" />
            <circle cx="316" cy={104 - handWave * 0.7} r="15" fill="url(#charSkinGrad)" />
            <line x1="324" y1={94 - handWave * 0.7} x2="332" y2={82 - handWave * 0.7} stroke="#F6CEB2" strokeWidth="6" strokeLinecap="round" />
            <line x1="314" y1={90 - handWave * 0.7} x2="316" y2={76 - handWave * 0.7} stroke="#F6CEB2" strokeWidth="6" strokeLinecap="round" />
          </g>
        )}
        {pose === 'thinking_chin' && (
          <g>
            <path d={`M 254 198 Q 282 224 218 ${(152 + Math.sin(t * 2.4) * 3).toFixed(1)}`} fill="none" stroke="url(#charJacketGrad)" strokeWidth="23" strokeLinecap="round" />
            <circle cx="212" cy={148 + Math.sin(t * 2.4) * 3} r="14" fill="url(#charSkinGrad)" />
            <line x1="208" y1={144 + Math.sin(t * 2.4) * 3} x2="196" y2={140 + Math.sin(t * 2.4) * 3} stroke="#F6CEB2" strokeWidth="7" strokeLinecap="round" />
          </g>
        )}
        {pose === 'calm_chest' && (
          <g>
            <path d={`M 256 196 Q 272 238 206 ${(212 + Math.sin(t * 2.0) * 4).toFixed(1)}`} fill="none" stroke="url(#charJacketGrad)" strokeWidth="23" strokeLinecap="round" />
            <ellipse cx="198" cy={210 + Math.sin(t * 2.0) * 4} rx="17" ry="13" fill="url(#charSkinGrad)" />
            <circle cx="198" cy="210" r={26 + Math.sin(t * 2.2) * 8} fill="none" stroke="#FDE047" strokeWidth="3" opacity="0.45" />
          </g>
        )}
        {pose === 'explain_open' && (
          <g>
            <path d={`M 260 198 Q 304 206 322 ${(178 + handWave * 0.8).toFixed(1)}`} fill="none" stroke="url(#charJacketGrad)" strokeWidth="25" strokeLinecap="round" />
            <ellipse cx="328" cy={174 + handWave * 0.8} rx="17" ry="12" fill="url(#charSkinGrad)" transform={`rotate(18 328 ${(174 + handWave * 0.8).toFixed(1)})`} />
          </g>
        )}
        {pose === 'approve_nod' && (
          <g>
            <path d={`M 258 196 Q 294 188 312 ${(154 + handWave * 0.5).toFixed(1)}`} fill="none" stroke="url(#charJacketGrad)" strokeWidth="24" strokeLinecap="round" />
            <circle cx="316" cy={146 + handWave * 0.5} r="15" fill="url(#charSkinGrad)" />
            <path d={`M 316 ${(140 + handWave * 0.5).toFixed(1)} L 316 ${(120 + handWave * 0.5).toFixed(1)}`} stroke="#F6CEB2" strokeWidth="9" strokeLinecap="round" />
            <circle cx="334" cy={126 + handWave * 0.5} r="14" fill="#10B981" opacity="0.22" />
            <polyline points={`327,${(126 + handWave * 0.5).toFixed(1)} 332,${(132 + handWave * 0.5).toFixed(1)} 342,${(120 + handWave * 0.5).toFixed(1)}`} fill="none" stroke="#34D399" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        )}
      </g>

      {/* Subtle emotion micro-accent near head */}
      {(emotion === 'amazed' || pose === 'amazed_raise') && (
        <g opacity={0.75 + 0.25 * Math.sin(t * 7)}>
          <line x1="276" y1="52" x2="296" y2="38" stroke="#FDE047" strokeWidth="5.5" strokeLinecap="round" />
          <line x1="282" y1="74" x2="304" y2="72" stroke={accent} strokeWidth="5" strokeLinecap="round" />
          <line x1="262" y1="34" x2="274" y2="16" stroke={secondary} strokeWidth="5" strokeLinecap="round" />
        </g>
      )}
      {(pose === 'thinking_chin' || emotion === 'curious') && (
        <g transform={`translate(278, ${(52 + Math.sin(t * 3.4) * 5).toFixed(1)})`}>
          <circle cx="0" cy="0" r="20" fill="#FDE047" opacity="0.22" />
          <circle cx="0" cy="0" r="11" fill="#FDE047" />
          <circle cx="0" cy="0" r="4.5" fill="#0F172A" />
        </g>
      )}
      {(pose === 'calm_chest' || emotion === 'calm') && (
        <circle
          cx="190"
          cy="102"
          r={80 + Math.sin(t * 1.8) * 10}
          fill="none"
          stroke={accent}
          strokeWidth="3.5"
          strokeDasharray="10 10"
          opacity="0.38"
        />
      )}
    </svg>
  );
};

/**
 * Uzun saçlı, modern gözlüklü ve etkileyici mimik/duruşlara sahip ikinci ana anlatıcı karakter.
 * Bereli/kapüşonlu klasik karakterden tamamen farklı silüet (uzun katmanlı dalgalı saçlar,
 * modern çerçeveli gözlük + cam parıltısı, yakalı ceket/triko kombinasyonu ve 6 canlı poz).
 */
export const LongHairGlassesCharacterSvg = ({
  frame,
  fps,
  accent = '#F59E0B',
  secondary = '#06B6D4',
  emotion = 'curious',
  pose = 'explain_open'
}) => {
  const t = frame / fps;
  const bob = Math.sin(t * 2.5) * 5.2;
  const hairSway = Math.sin(t * 2.1) * 3.8;
  const torsoLean =
    pose === 'point_side'
      ? 3.0
      : pose === 'thinking_chin'
        ? -2.6
        : pose === 'amazed_raise'
          ? -1.6
          : pose === 'approve_nod'
            ? 2.2
            : pose === 'explain_open'
              ? Math.sin(t * 2.0) * 2.4
              : 0;
  const headTilt =
    pose === 'thinking_chin'
      ? -5.5 + Math.sin(t * 1.7) * 2.8
      : pose === 'approve_nod'
        ? Math.sin(t * 4.2) * 4.0 + 2.0
        : emotion === 'curious'
          ? Math.sin(t * 1.9) * 4.2 + 3.0
          : emotion === 'amazed'
            ? Math.sin(t * 3.0) * 3.2 - 2.2
            : emotion === 'calm'
              ? Math.sin(t * 1.3) * 2.0
              : Math.sin(t * 2.1) * 2.8;
  const blink = (t % 3.4) > 3.26;
  const talkAmp = Math.abs(Math.sin(t * 6.8)) * 0.65 + Math.abs(Math.sin(t * 10.9)) * 0.35;
  const pupilShiftX = pose === 'point_side' ? 2.5 + Math.sin(t * 1.5) * 1.1 : Math.sin(t * 1.5) * 2.0;
  const pupilShiftY = pose === 'thinking_chin' ? -1.6 : emotion === 'amazed' ? -1.3 : Math.cos(t * 1.2) * 0.9;
  const handWave = Math.sin(t * 4.0) * 8.5;

  const browLeftD =
    emotion === 'amazed'
      ? 'M 151 70 Q 166 58 180 68'
      : emotion === 'focused'
        ? 'M 152 74 Q 166 72 180 78'
        : emotion === 'calm'
          ? 'M 152 75 Q 166 70 180 74'
          : emotion === 'confident'
            ? 'M 151 73 Q 166 66 180 72'
            : 'M 152 75 Q 166 70 180 75';
  const browRightD =
    emotion === 'amazed'
      ? 'M 200 68 Q 214 58 229 70'
      : emotion === 'focused'
        ? 'M 200 78 Q 214 72 228 74'
        : emotion === 'calm'
          ? 'M 200 74 Q 214 70 228 75'
          : emotion === 'confident'
            ? 'M 200 70 Q 215 61 229 71'
            : 'M 200 73 Q 214 67 228 73';

  const eyeRadius = emotion === 'amazed' ? 10.6 : 9.2;
  const mouthOpen = emotion === 'calm' ? 3 + talkAmp * 4.2 : 4 + talkAmp * 9.5;

  return (
    <svg viewBox="24 6 346 296" width="100%" height="100%">
      <defs>
        <linearGradient id="lhSkinGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFE6D4" />
          <stop offset="100%" stopColor="#EAB491" />
        </linearGradient>
        <linearGradient id="lhHairGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#4A2536" />
          <stop offset="52%" stopColor="#2A1626" />
          <stop offset="100%" stopColor="#160B18" />
        </linearGradient>
        <linearGradient id="lhHairSheen" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#8C4B63" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#4A2536" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="lhBlazerGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={accent} />
          <stop offset="100%" stopColor={secondary} />
        </linearGradient>
      </defs>

      {/* Soft studio rim halo */}
      <circle cx="190" cy="148" r={126 + Math.sin(t * 2.1) * 6} fill={accent} opacity="0.14" />
      <circle cx="190" cy="136" r="96" fill={secondary} opacity="0.11" />
      <ellipse cx="190" cy="289" rx="106" ry="15" fill="#020617" opacity="0.26" />

      <g transform={`translate(0, ${bob.toFixed(1)}) rotate(${torsoLean.toFixed(2)} 190 245)`}>
        {/* Flowing long wavy back hair draping below shoulders */}
        <g transform={`rotate(${(headTilt * 0.45).toFixed(2)} 190 100)`}>
          <path
            d={`M 118 88 C 110 32 146 12 190 12 C 234 12 270 32 262 88 C 272 138 276 192 ${(264 + hairSway).toFixed(1)} 252 C 244 264 226 258 214 244 L 166 244 C 154 258 136 264 ${(116 - hairSway).toFixed(1)} 252 C 104 192 108 138 118 88 Z`}
            fill="url(#lhHairGrad)"
          />
          {/* Wavy lower hair curl silhouettes */}
          <path
            d={`M 124 148 Q 108 192 ${(122 - hairSway * 0.8).toFixed(1)} 238`}
            fill="none"
            stroke="#6B374C"
            strokeWidth="6"
            strokeLinecap="round"
            opacity="0.48"
          />
          <path
            d={`M 256 148 Q 272 192 ${(258 + hairSway * 0.8).toFixed(1)} 238`}
            fill="none"
            stroke="#6B374C"
            strokeWidth="6"
            strokeLinecap="round"
            opacity="0.48"
          />
        </g>

        {/* Left / Back Arm variations */}
        {pose === 'amazed_raise' && (
          <g>
            <path d={`M 122 196 Q 74 166 64 ${(114 + handWave * 0.65).toFixed(1)}`} fill="none" stroke="url(#lhBlazerGrad)" strokeWidth="23" strokeLinecap="round" />
            <ellipse cx="62" cy={106 + handWave * 0.65} rx="15.5" ry="11.5" fill="url(#lhSkinGrad)" transform={`rotate(-24 62 ${(106 + handWave * 0.65).toFixed(1)})`} />
          </g>
        )}
        {pose === 'explain_open' && (
          <g>
            <path d={`M 120 198 Q 76 206 58 ${(178 - handWave * 0.8).toFixed(1)}`} fill="none" stroke="url(#lhBlazerGrad)" strokeWidth="23" strokeLinecap="round" />
            <ellipse cx="52" cy={174 - handWave * 0.8} rx="16.5" ry="11.5" fill="url(#lhSkinGrad)" transform={`rotate(-18 52 ${(174 - handWave * 0.8).toFixed(1)})`} />
          </g>
        )}
        {(pose === 'point_side' || pose === 'calm_chest' || pose === 'approve_nod') && (
          <g>
            <path d="M 122 200 Q 86 224 98 255" fill="none" stroke="url(#lhBlazerGrad)" strokeWidth="22" strokeLinecap="round" />
            <circle cx="102" cy="257" r="13.5" fill="url(#lhSkinGrad)" />
          </g>
        )}
        {pose === 'thinking_chin' && (
          <g>
            <path d="M 122 200 Q 94 238 156 232" fill="none" stroke="url(#lhBlazerGrad)" strokeWidth="22" strokeLinecap="round" />
            <circle cx="160" cy="230" r="13" fill="url(#lhSkinGrad)" />
          </g>
        )}

        {/* Modern editorial blazer + cream knit V-neck top */}
        <path
          d="M 104 276 L 116 192 C 120 166 142 154 168 152 L 212 152 C 238 154 260 166 264 192 L 276 276 Z"
          fill="url(#lhBlazerGrad)"
        />
        {/* Inner cream knit top */}
        <path d="M 162 152 L 190 228 L 218 152 Z" fill="#FFFBEB" opacity="0.96" />
        {/* Sculpted blazer lapels */}
        <path d="M 152 152 L 184 226 L 160 218 L 138 164 Z" fill="#0F172A" opacity="0.22" />
        <path d="M 228 152 L 196 226 L 220 218 L 242 164 Z" fill="#0F172A" opacity="0.22" />
        {/* Subtle gold lapel pin & pocket accent */}
        <circle cx="222" cy="196" r="5" fill="#FDE047" />
        <rect x="218" y="238" width="32" height="6" rx="3" fill="#FFFFFF" opacity="0.34" />
        <rect x="130" y="238" width="32" height="6" rx="3" fill="#FFFFFF" opacity="0.26" />

        {/* Neck & warm collar shadow */}
        <rect x="173" y="130" width="34" height="34" rx="15" fill="#E3AD8A" />
        <path d="M 173 141 Q 190 155 207 141 L 207 132 L 173 132 Z" fill="#C48662" opacity="0.42" />

        {/* Expressive head group with flowing side hair & modern eyeglasses */}
        <g transform={`rotate(${headTilt.toFixed(2)} 190 100)`}>
          {/* Ears & tiny modern stud earrings */}
          <circle cx="137" cy="100" r="11" fill="#EAB491" />
          <circle cx="136" cy="111" r="3.6" fill="#FDE047" />
          <circle cx="243" cy="100" r="11" fill="#EAB491" />
          <circle cx="244" cy="111" r="3.6" fill="#FDE047" />

          {/* Sculpted face */}
          <path
            d="M 139 84 C 139 48 162 34 190 34 C 218 34 241 48 241 84 C 241 122 219 148 190 148 C 161 148 139 122 139 84 Z"
            fill="url(#lhSkinGrad)"
          />
          <ellipse cx="156" cy="112" rx="11.5" ry="6" fill="#FB7185" opacity="0.25" />
          <ellipse cx="224" cy="112" rx="11.5" ry="6" fill="#FB7185" opacity="0.25" />

          {/* Side-parted front hair sweep + face-framing long strands */}
          <path
            d="M 132 88 C 130 38 156 16 194 18 C 230 20 250 44 248 88 C 234 58 210 46 176 50 C 154 54 142 66 132 88 Z"
            fill="url(#lhHairGrad)"
          />
          {/* Left & right long front strands resting over shoulders */}
          <path
            d={`M 134 74 C 122 114 122 162 ${(134 - hairSway * 0.5).toFixed(1)} 214 C 144 196 146 154 142 108 Z`}
            fill="url(#lhHairGrad)"
          />
          <path
            d={`M 246 74 C 258 114 258 162 ${(246 + hairSway * 0.5).toFixed(1)} 214 C 236 196 234 154 238 108 Z`}
            fill="url(#lhHairGrad)"
          />
          {/* Soft crown hair sheen */}
          <path d="M 154 38 Q 188 22 224 38" fill="none" stroke="url(#lhHairSheen)" strokeWidth="6" strokeLinecap="round" />

          {/* Eyebrows */}
          <path d={browLeftD} fill="none" stroke="#2A1626" strokeWidth="4.2" strokeLinecap="round" />
          <path d={browRightD} fill="none" stroke="#2A1626" strokeWidth="4.2" strokeLinecap="round" />

          {/* Expressive eyes (clearly visible behind lenses) */}
          {blink ? (
            <>
              <path d="M 157 96 Q 168 103 179 96" fill="none" stroke="#1E293B" strokeWidth="3.8" strokeLinecap="round" />
              <path d="M 201 96 Q 212 103 223 96" fill="none" stroke="#1E293B" strokeWidth="3.8" strokeLinecap="round" />
            </>
          ) : (
            <>
              <circle cx="168" cy="95" r={eyeRadius} fill="#FFFFFF" />
              <circle cx="212" cy="95" r={eyeRadius} fill="#FFFFFF" />
              <circle cx={168 + pupilShiftX} cy={95 + pupilShiftY} r="5.5" fill="#0F766E" />
              <circle cx={212 + pupilShiftX} cy={95 + pupilShiftY} r="5.5" fill="#0F766E" />
              <circle cx={168 + pupilShiftX} cy={95 + pupilShiftY} r="3.1" fill="#0F172A" />
              <circle cx={212 + pupilShiftX} cy={95 + pupilShiftY} r="3.1" fill="#0F172A" />
              <circle cx={165 + pupilShiftX * 0.5} cy={91.5 + pupilShiftY * 0.5} r="2.2" fill="#FFFFFF" />
              <circle cx={209 + pupilShiftX * 0.5} cy={91.5 + pupilShiftY * 0.5} r="2.2" fill="#FFFFFF" />
              <path d="M 156 89 Q 168 81 179 89" fill="none" stroke="#0F172A" strokeWidth="2.8" strokeLinecap="round" />
              <path d="M 201 89 Q 212 81 224 89" fill="none" stroke="#0F172A" strokeWidth="2.8" strokeLinecap="round" />
            </>
          )}

          {/* Stylish modern eyeglasses (translucent lenses + crisp frame + subtle reflection glint) */}
          <g>
            {/* Left lens */}
            <rect
              x="146"
              y="81"
              width="40"
              height="29"
              rx="11"
              fill="#FFFFFF"
              fillOpacity="0.14"
              stroke="#1E293B"
              strokeWidth="4"
            />
            {/* Right lens */}
            <rect
              x="194"
              y="81"
              width="40"
              height="29"
              rx="11"
              fill="#FFFFFF"
              fillOpacity="0.14"
              stroke="#1E293B"
              strokeWidth="4"
            />
            {/* Bridge & temple arms */}
            <path d="M 186 93 Q 190 89 194 93" fill="none" stroke="#1E293B" strokeWidth="3.8" strokeLinecap="round" />
            <line x1="138" y1="92" x2="146" y2="92" stroke="#1E293B" strokeWidth="3.8" strokeLinecap="round" />
            <line x1="234" y1="92" x2="242" y2="92" stroke="#1E293B" strokeWidth="3.8" strokeLinecap="round" />
            {/* Gold rim accents & diagonal lens shine */}
            <line x1="153" y1="86" x2="161" y2="96" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" opacity="0.58" />
            <line x1="201" y1="86" x2="209" y2="96" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" opacity="0.58" />
            <circle cx="148" cy="88" r="2.2" fill="#FDE047" />
            <circle cx="232" cy="88" r="2.2" fill="#FDE047" />
          </g>

          {/* Nose */}
          <path d="M 190 99 Q 193 108 188 111" fill="none" stroke="#C48662" strokeWidth="2.8" strokeLinecap="round" />

          {/* Expressive mouth */}
          {emotion === 'amazed' ? (
            <ellipse cx="190" cy="127" rx={9 + talkAmp * 2.8} ry={7 + talkAmp * 4.5} fill="#881337" stroke="#1E293B" strokeWidth="2.2" />
          ) : (
            <g>
              <path
                d={`M 174 123 Q 190 ${129 + mouthOpen} 206 123 Q 190 ${123 + mouthOpen * 0.35} 174 123 Z`}
                fill="#881337"
              />
              <path
                d={`M 174 123 Q 190 ${127 + mouthOpen * 0.25} 206 123`}
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="2.8"
                strokeLinecap="round"
                opacity="0.92"
              />
              <path
                d={`M 173 123 Q 190 ${131 + mouthOpen} 207 123`}
                fill="none"
                stroke="#1E293B"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            </g>
          )}
        </g>

        {/* Right / Foreground Arm — Doğal, anatomik bağlı ve kopuk/havada uçan süs ikonları OLMAYAN anlatıcı hareketleri */}
        {pose === 'point_side' && (
          <g>
            {/* Üstteki görsel sahneye doğru yumuşakça yükselen işaret hareketi (boşluğa uzanan sarı nokta yok) */}
            <path d={`M 258 196 Q 294 176 312 ${(146 + handWave * 0.45).toFixed(1)}`} fill="none" stroke="url(#lhBlazerGrad)" strokeWidth="22" strokeLinecap="round" />
            <circle cx="315" cy={140 + handWave * 0.45} r="13.5" fill="url(#lhSkinGrad)" />
            <line x1="316" y1={132 + handWave * 0.45} x2="320" y2={114 + handWave * 0.45} stroke="#F6CEB2" strokeWidth="7" strokeLinecap="round" />
          </g>
        )}
        {pose === 'amazed_raise' && (
          <g>
            <path d={`M 258 194 Q 302 168 310 ${(122 - handWave * 0.55).toFixed(1)}`} fill="none" stroke="url(#lhBlazerGrad)" strokeWidth="22" strokeLinecap="round" />
            <ellipse cx="312" cy={114 - handWave * 0.55} rx="15.5" ry="11.5" fill="url(#lhSkinGrad)" transform={`rotate(24 312 ${(114 - handWave * 0.55).toFixed(1)})`} />
          </g>
        )}
        {pose === 'thinking_chin' && (
          <g>
            {/* El ağzı kapatmadan çenenin altında doğal şekilde durur */}
            <path d={`M 254 198 Q 278 220 222 ${(166 + Math.sin(t * 2.2) * 2.5).toFixed(1)}`} fill="none" stroke="url(#lhBlazerGrad)" strokeWidth="22" strokeLinecap="round" />
            <circle cx="216" cy={164 + Math.sin(t * 2.2) * 2.5} r="13" fill="url(#lhSkinGrad)" />
          </g>
        )}
        {pose === 'calm_chest' && (
          <g>
            {/* Göğüste havada yüzen sarı halka / kesikli daire YOK — doğal sakin duruş */}
            <path d={`M 256 196 Q 272 234 214 ${(214 + Math.sin(t * 2.0) * 3).toFixed(1)}`} fill="none" stroke="url(#lhBlazerGrad)" strokeWidth="22" strokeLinecap="round" />
            <ellipse cx="206" cy={213 + Math.sin(t * 2.0) * 3} rx="15" ry="11.5" fill="url(#lhSkinGrad)" />
          </g>
        )}
        {pose === 'explain_open' && (
          <g>
            <path d={`M 260 198 Q 302 204 318 ${(178 + handWave * 0.65).toFixed(1)}`} fill="none" stroke="url(#lhBlazerGrad)" strokeWidth="22" strokeLinecap="round" />
            <ellipse cx="324" cy={174 + handWave * 0.65} rx="15.5" ry="11" fill="url(#lhSkinGrad)" transform={`rotate(16 324 ${(174 + handWave * 0.65).toFixed(1)})`} />
          </g>
        )}
        {pose === 'approve_nod' && (
          <g>
            {/* Havada kopuk yeşil tik rozeti YOK — temiz doğal anlatım eli */}
            <path d={`M 258 196 Q 294 186 312 ${(158 + handWave * 0.45).toFixed(1)}`} fill="none" stroke="url(#lhBlazerGrad)" strokeWidth="22" strokeLinecap="round" />
            <ellipse cx="318" cy={154 + handWave * 0.45} rx="15" ry="11" fill="url(#lhSkinGrad)" transform={`rotate(-14 318 ${(154 + handWave * 0.45).toFixed(1)})`} />
          </g>
        )}
      </g>
    </svg>
  );
};

export const ArrowSvg = ({ frame, fps, accent = '#2563EB' }) => {
  const t = frame / fps;
  const dx = Math.sin(t * 4.2) * 24;
  return (
    <svg viewBox="0 0 380 260" width="100%" height="100%">
      <g transform={`translate(${dx.toFixed(1)}, 0)`}>
        <line x1="110" y1="130" x2="236" y2="130" stroke={accent} strokeWidth="16" strokeLinecap="round" />
        <polygon points="274,130 226,96 226,164" fill={accent} />
      </g>
    </svg>
  );
};

export const BadgeSvg = ({ frame, fps, accent = '#10B981' }) => {
  const s = spring({ frame: Math.max(0, frame - 4), fps, config: { damping: 12, stiffness: 140 } });
  return (
    <svg viewBox="0 0 120 120" width="100%" height="100%">
      <g transform={`translate(60,60) scale(${s.toFixed(3)})`}>
        <circle cx="0" cy="0" r="44" fill={accent} opacity="0.22" />
        <circle cx="0" cy="0" r="34" fill={accent} />
        <path d="M -14 2 L -4 12 L 16 -10" fill="none" stroke="#FFFFFF" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  );
};

export const SmartDiagramSvg = ({ frame, fps, accent = '#2563EB', secondary = '#06B6D4' }) => {
  const t = frame / fps;
  const pulseX = 76 + ((t * 115) % 236);
  return (
    <svg viewBox="0 0 380 260" width="100%" height="100%">
      <rect x="44" y="42" width="292" height="176" rx="24" fill={accent} opacity="0.10" stroke={accent} strokeWidth="2.5" />
      {[0, 1, 2, 3, 4].map((i) => {
        const bh = 30 + 62 * Math.abs(Math.sin(t * 3.1 + i * 0.85));
        return (
          <rect
            key={i}
            x={78 + i * 48}
            y={184 - bh}
            width="28"
            height={bh}
            rx="10"
            fill={i % 2 === 0 ? accent : secondary}
            opacity="0.84"
          />
        );
      })}
      <path
        d="M 62 126 Q 130 62 190 122 T 318 96"
        fill="none"
        stroke="#FDE047"
        strokeWidth="5.5"
        strokeLinecap="round"
      />
      <circle cx={pulseX} cy={112 + Math.sin(t * 4.5) * 18} r="10" fill="#FFFFFF" stroke={accent} strokeWidth="4" />
    </svg>
  );
};

export const ColdSplashSvg = ({ frame, fps, accent = '#38BDF8', secondary = '#67E8F9' }) => {
  const t = frame / fps;
  const ringR = 46 + ((t * 62) % 74);
  const ringOp = Math.max(0, 0.58 * (1 - ((t * 62) % 74) / 74));
  const waveShift = Math.sin(t * 3.6) * 8;

  return (
    <svg viewBox="34 42 350 202" width="100%" height="100%">
      <defs>
        <linearGradient id="icyDropGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#E0F2FE" />
          <stop offset="55%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#0284C7" />
        </linearGradient>
      </defs>

      {/* Expanding icy water impact ripples (crisp transparent rings, zero solid mound) */}
      <ellipse cx="218" cy="212" rx={ringR * 1.65} ry={ringR * 0.42} fill="none" stroke="#7DD3FC" strokeWidth="4" opacity={ringOp} />
      <ellipse cx="218" cy="212" rx="116" ry="26" fill="none" stroke={accent} strokeWidth="3.5" opacity="0.52" />
      <ellipse cx="218" cy="212" rx="74" ry="16" fill="#38BDF8" opacity="0.20" />

      {/* Graceful splashing liquid ribbons arcing outward */}
      <path
        d={`M 218 206 C 176 196 146 154 114 ${(126 + waveShift).toFixed(1)}`}
        fill="none"
        stroke="#7DD3FC"
        strokeWidth="9"
        strokeLinecap="round"
        opacity="0.82"
      />
      <path
        d={`M 218 206 C 260 196 290 154 322 ${(126 - waveShift).toFixed(1)}`}
        fill="none"
        stroke="#38BDF8"
        strokeWidth="9"
        strokeLinecap="round"
        opacity="0.82"
      />
      <path
        d={`M 218 204 C 194 166 184 118 164 ${(76 + waveShift * 0.8).toFixed(1)}`}
        fill="none"
        stroke="#BAE6FD"
        strokeWidth="6.5"
        strokeLinecap="round"
        opacity="0.76"
      />
      <path
        d={`M 218 204 C 242 166 252 118 272 ${(76 - waveShift * 0.8).toFixed(1)}`}
        fill="none"
        stroke="#BAE6FD"
        strokeWidth="6.5"
        strokeLinecap="round"
        opacity="0.76"
      />

      {/* Hero crystalline cold water droplet */}
      <g transform={`translate(218, ${(124 + Math.sin(t * 3.2) * 8).toFixed(1)})`}>
        <path
          d="M 0 -64 C 40 -10 46 28 32 52 C 20 70 -20 70 -32 52 C -46 28 -40 -10 0 -64 Z"
          fill="url(#icyDropGrad)"
          stroke="#E0F2FE"
          strokeWidth="3.5"
        />
        <path d="M -16 14 C -20 28 -12 42 -2 46" fill="none" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" opacity="0.78" />
        <circle cx="-16" cy="-4" r="5" fill="#FFFFFF" opacity="0.85" />
      </g>

      {/* Orbiting crisp splash droplets */}
      {[
        [106, 114, 11, 0],
        [154, 62, 10, 1],
        [282, 64, 10, 2],
        [330, 116, 11, 3]
      ].map(([dx, dy, r, i]) => {
        const yOff = Math.sin(t * 4.4 + i * 1.2) * 10;
        return (
          <g key={i} transform={`translate(${dx}, ${(dy + yOff).toFixed(1)})`}>
            <path d={`M 0 ${-r * 1.35} C ${r} ${-r * 0.1} ${r} ${r} 0 ${r} C ${-r} ${r} ${-r} ${-r * 0.1} 0 ${-r * 1.35} Z`} fill="#BAE6FD" />
            <circle cx={-r * 0.25} cy={r * 0.1} r={r * 0.25} fill="#FFFFFF" opacity="0.9" />
          </g>
        );
      })}

      {/* 6-branch frost crystal snowflake */}
      <g transform={`translate(352, 72) rotate(${(t * 22).toFixed(1)})`}>
        {[0, 60, 120].map((deg) => (
          <g key={deg} transform={`rotate(${deg})`}>
            <line x1="-22" y1="0" x2="22" y2="0" stroke="#E0F2FE" strokeWidth="3.5" strokeLinecap="round" />
            <polyline points="-14,-6 -19,0 -14,6" fill="none" stroke="#7DD3FC" strokeWidth="2.6" strokeLinecap="round" />
            <polyline points="14,-6 19,0 14,6" fill="none" stroke="#7DD3FC" strokeWidth="2.6" strokeLinecap="round" />
          </g>
        ))}
        <circle cx="0" cy="0" r="4" fill="#FFFFFF" />
      </g>

      {/* Clean cooling thermometer */}
      <g transform="translate(46, 68)">
        <rect x="0" y="0" width="24" height="106" rx="12" fill="rgba(15,23,42,0.52)" stroke="#7DD3FC" strokeWidth="3" />
        <rect x="6" y={56 + Math.sin(t * 2.4) * 7} width="12" height={42 - Math.sin(t * 2.4) * 7} rx="6" fill="#38BDF8" />
        <circle cx="12" cy="98" r="14" fill="#38BDF8" stroke="#E0F2FE" strokeWidth="3" />
      </g>
    </svg>
  );
};

export const NerveSignalSvg = ({ frame, fps, accent = '#22D3EE', secondary = '#34D399' }) => {
  const t = frame / fps;
  const p = (t * 0.95) % 1;
  const pulseX = 112 + p * 238;
  const pulseY = 140 + Math.sin(p * Math.PI * 2) * 10;

  return (
    <svg viewBox="20 42 384 196" width="100%" height="100%">
      <defs>
        <radialGradient id="neuronSomaGrad" cx="45%" cy="45%" r="55%">
          <stop offset="0%" stopColor="#E0F2FE" />
          <stop offset="48%" stopColor={accent} />
          <stop offset="100%" stopColor={secondary} />
        </radialGradient>
      </defs>

      {/* Soft bioluminescent background halo */}
      <ellipse cx="210" cy="140" rx="176" ry="86" fill={accent} opacity="0.10" />

      {/* Organic curved dendrites branching gracefully from soma (left) */}
      <g fill="none" stroke={accent} strokeWidth="5.5" strokeLinecap="round" opacity="0.86">
        <path d="M 96 124 Q 68 94 42 74 M 64 92 Q 52 104 34 106" />
        <path d="M 90 140 Q 58 140 28 144 M 58 140 Q 44 126 30 124" />
        <path d="M 96 156 Q 68 186 42 206 M 66 184 Q 52 174 34 172" />
        <path d="M 106 112 Q 96 78 78 52" />
        <path d="M 106 168 Q 96 202 78 228" />
      </g>

      {/* Main horizontal axon fiber */}
      <path
        d="M 118 140 Q 186 130 236 140 T 344 140"
        fill="none"
        stroke={accent}
        strokeWidth="8"
        strokeLinecap="round"
        opacity="0.78"
      />

      {/* Clean myelinated axon sheath capsules along the neural pathway */}
      {[150, 206, 262].map((mx, i) => (
        <rect
          key={i}
          x={mx}
          y={128 + (i === 1 ? -2 : 0)}
          width="42"
          height="24"
          rx="12"
          fill={i % 2 === 0 ? accent : secondary}
          opacity="0.88"
          stroke="#E0F2FE"
          strokeWidth="2.5"
          strokeOpacity="0.6"
        />
      ))}

      {/* Neuron Soma (cell body) & luminous nucleus */}
      <circle cx="108" cy="140" r="34" fill={accent} opacity="0.22" />
      <circle cx="108" cy="140" r="24" fill="url(#neuronSomaGrad)" stroke="#E0F2FE" strokeWidth="3" />
      <circle cx="108" cy="140" r="9" fill="#FFFFFF" opacity="0.9" />

      {/* Synaptic axon terminals (right) releasing glowing signal sparks */}
      <g fill="none" stroke={secondary} strokeWidth="5.5" strokeLinecap="round">
        <path d="M 332 140 Q 356 116 376 96" />
        <path d="M 334 140 Q 362 140 388 140" />
        <path d="M 332 140 Q 356 164 376 184" />
      </g>
      {[
        [378, 94, 0],
        [390, 140, 1],
        [378, 186, 2]
      ].map(([tx, ty, i]) => {
        const glow = 0.55 + 0.45 * Math.sin(t * 5.2 + i * 1.1);
        return (
          <g key={i}>
            <circle cx={tx} cy={ty} r={14 + glow * 4} fill="#FDE047" opacity={glow * 0.34} />
            <circle cx={tx} cy={ty} r="7.5" fill="#FDE047" stroke="#FFFFFF" strokeWidth="2.5" />
          </g>
        );
      })}

      {/* Bright electric action-potential impulse zipping left-to-right along axon */}
      <circle cx={pulseX} cy={pulseY} r="22" fill="#FDE047" opacity="0.32" />
      <circle cx={pulseX} cy={pulseY} r="10" fill="#FDE047" stroke="#FFFFFF" strokeWidth="3" />
    </svg>
  );
};

export const BreathLungsSvg = ({ frame, fps, accent = '#2DD4BF', secondary = '#38BDF8' }) => {
  const t = frame / fps;
  const inhale = 0.92 + 0.11 * Math.sin(t * 2.0);
  return (
    <svg viewBox="74 18 272 246" width="100%" height="100%">
      {/* Calm expanding breath halo */}
      <circle cx="210" cy="156" r={104 * inhale} fill={accent} opacity="0.14" />
      <circle cx="210" cy="156" r={124 * inhale} fill="none" stroke={secondary} strokeWidth="2.5" strokeDasharray="10 10" opacity="0.30" />

      {/* Trachea with subtle anatomical cartilage rings */}
      <rect x="200" y="28" width="20" height="78" rx="10" fill={secondary} />
      {[42, 56, 70, 84].map((ry) => (
        <line key={ry} x1="202" y1={ry} x2="218" y2={ry} stroke="#E0F2FE" strokeWidth="2.5" opacity="0.55" />
      ))}

      {/* Left & right anatomical lungs with internal bronchial tree */}
      <g transform={`translate(210,158) scale(${inhale.toFixed(3)}) translate(-210,-158)`}>
        <path
          d="M 192 102 C 150 92 106 130 98 188 C 92 228 122 246 160 236 C 186 228 194 206 194 174 Z"
          fill={accent}
          opacity="0.90"
          stroke="#CCFBF1"
          strokeWidth="3"
          strokeOpacity="0.45"
        />
        <path
          d="M 228 102 C 270 92 314 130 322 188 C 328 228 298 246 260 236 C 234 228 226 206 226 174 Z"
          fill={accent}
          opacity="0.90"
          stroke="#CCFBF1"
          strokeWidth="3"
          strokeOpacity="0.45"
        />
        {/* Bronchial branching airways inside both lobes */}
        <g fill="none" stroke="#E0F2FE" strokeWidth="5" strokeLinecap="round" opacity="0.78">
          <path d="M 210 96 L 166 136 L 136 164 M 166 136 L 154 196 M 166 136 L 132 132" />
          <path d="M 210 96 L 254 136 L 284 164 M 254 136 L 266 196 M 254 136 L 288 132" />
        </g>
        {/* Oxygen bubble sparkles inside lungs */}
        {[
          [134, 174, 0], [156, 206, 1], [284, 174, 2], [264, 206, 3]
        ].map(([ox, oy, i]) => (
          <circle key={i} cx={ox} cy={oy + Math.sin(t * 3 + i) * 5} r="5.5" fill="#FDE047" opacity={0.55 + 0.4 * Math.sin(t * 3.5 + i)} />
        ))}
      </g>

      {/* Flowing inhaled oxygen stream */}
      {[0, 1, 2].map((i) => {
        const ay = 28 + ((t * 52 + i * 26) % 74);
        return <circle key={i} cx={210 + Math.sin(t * 5 + i) * 4} cy={ay} r="5" fill="#FDE047" opacity="0.92" />;
      })}
    </svg>
  );
};

export const MagnetFocusSvg = ({ frame, fps, accent = '#FB7185', secondary = '#38BDF8' }) => {
  const t = frame / fps;
  const pull = (t * 0.9) % 1;
  return (
    <svg viewBox="58 46 318 190" width="100%" height="100%">
      {/* Magnetic field arcs */}
      {[0, 1, 2].map((i) => (
        <path
          key={i}
          d={`M ${220 + i * 28} ${84 - i * 16} Q ${318 + i * 16} 140 ${220 + i * 28} ${196 + i * 16}`}
          fill="none"
          stroke={secondary}
          strokeWidth="4"
          strokeDasharray="10 10"
          opacity={0.35 + 0.35 * Math.sin(t * 4.5 - i)}
        />
      ))}
      {/* U-shaped magnet */}
      <g transform={`translate(${Math.sin(t * 2.8) * 5}, 0)`}>
        <path
          d="M 218 82 L 146 82 C 98 82 72 108 72 140 C 72 172 98 198 146 198 L 218 198 L 218 164 L 148 164 C 122 164 108 154 108 140 C 108 126 122 116 148 116 L 218 116 Z"
          fill={accent}
        />
        <rect x="194" y="82" width="30" height="34" rx="5" fill="#E2E8F0" />
        <rect x="194" y="164" width="30" height="34" rx="5" fill="#E2E8F0" />
      </g>
      {/* Pulled target particles */}
      {[0, 1, 2].map((i) => {
        const px = 360 - ((pull + i * 0.33) % 1) * 116;
        const py = 104 + i * 36 + Math.sin(t * 5 + i) * 7;
        return <circle key={i} cx={px} cy={py} r={10 - i} fill={i === 1 ? '#FDE047' : secondary} />;
      })}
    </svg>
  );
};

export const ScaleBalanceSvg = ({ frame, fps, accent = '#F59E0B', secondary = '#22D3EE' }) => {
  const t = frame / fps;
  const tilt = Math.sin(t * 2.2) * 10;
  return (
    <svg viewBox="56 36 308 224" width="100%" height="100%">
      {/* Center pillar & base */}
      <rect x="134" y="232" width="152" height="18" rx="9" fill={accent} opacity="0.85" />
      <rect x="202" y="72" width="16" height="162" rx="8" fill="#E2E8F0" />
      <circle cx="210" cy="74" r="14" fill={accent} />

      {/* Tilting beam + hanging pans */}
      <g transform={`rotate(${tilt.toFixed(2)} 210 74)`}>
        <rect x="86" y="68" width="248" height="12" rx="6" fill={secondary} />
        <line x1="108" y1="78" x2="88" y2="164" stroke="#CBD5E1" strokeWidth="3.5" />
        <line x1="108" y1="78" x2="128" y2="164" stroke="#CBD5E1" strokeWidth="3.5" />
        <path d="M 74 164 Q 108 194 142 164 Z" fill={accent} />
        <circle cx="108" cy="150" r="14" fill="#FDE047" />

        <line x1="312" y1="78" x2="292" y2="164" stroke="#CBD5E1" strokeWidth="3.5" />
        <line x1="312" y1="78" x2="332" y2="164" stroke="#CBD5E1" strokeWidth="3.5" />
        <path d="M 278 164 Q 312 194 346 164 Z" fill={secondary} />
        <rect x="298" y="138" width="28" height="24" rx="6" fill="#FFFFFF" opacity="0.9" />
      </g>
    </svg>
  );
};

export const SparkGearSvg = ({ frame, fps, accent = '#38BDF8', secondary = '#F59E0B' }) => {
  const t = frame / fps;
  const rotA = t * 42;
  const rotB = -t * 62;
  const teeth = [0, 45, 90, 135, 180, 225, 270, 315];

  return (
    <svg viewBox="76 54 266 184" width="100%" height="100%">
      {/* Primary gear */}
      <g transform={`translate(162,148) rotate(${rotA.toFixed(1)})`}>
        {teeth.map((deg) => (
          <rect key={deg} x="-11" y="-76" width="22" height="22" rx="5" fill={accent} transform={`rotate(${deg})`} />
        ))}
        <circle cx="0" cy="0" r="58" fill={accent} />
        <circle cx="0" cy="0" r="24" fill="#0F172A" />
      </g>
      {/* Secondary interlocking gear */}
      <g transform={`translate(274,116) rotate(${rotB.toFixed(1)})`}>
        {teeth.map((deg) => (
          <rect key={deg} x="-8" y="-52" width="16" height="16" rx="4" fill={secondary} transform={`rotate(${deg})`} />
        ))}
        <circle cx="0" cy="0" r="39" fill={secondary} />
        <circle cx="0" cy="0" r="16" fill="#0F172A" />
      </g>
      {/* Kinetic spark burst */}
      {[0, 1, 2].map((i) => (
        <circle
          key={i}
          cx={276 + i * 24}
          cy={192 - i * 16 + Math.sin(t * 6 + i) * 8}
          r={7 - i}
          fill="#FDE047"
          opacity={0.6 + 0.4 * Math.sin(t * 7 + i)}
        />
      ))}
    </svg>
  );
};

export const HeartPulseSvg = ({ frame, fps, accent = '#FB7185', secondary = '#22D3EE' }) => {
  const t = frame / fps;
  const beat = 1 + 0.11 * Math.pow(Math.max(0, Math.sin(t * 5.6)), 3);
  const waveShift = (t * 120) % 160;
  const ringR = 72 + ((t * 55) % 58);
  const ringOp = Math.max(0, 0.45 * (1 - ((t * 55) % 58) / 58));

  return (
    <svg viewBox="54 34 358 212" width="100%" height="100%">
      {/* Expanding rhythm pulse rings */}
      <circle cx="150" cy="136" r={ringR} fill="none" stroke={accent} strokeWidth="4" opacity={ringOp} />
      <circle cx="150" cy="136" r="76" fill={accent} opacity="0.16" />
      {/* Beating vector heart */}
      <g transform={`translate(150,136) scale(${beat.toFixed(3)})`}>
        <path
          d="M 0 54 C -58 18 -72 -30 -38 -52 C -16 -66 0 -46 0 -32 C 0 -46 16 -66 38 -52 C 72 -30 58 18 0 54 Z"
          fill={accent}
        />
        <path
          d="M -28 -32 C -38 -26 -42 -12 -34 2"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="6"
          strokeLinecap="round"
          opacity="0.55"
        />
      </g>
      {/* Live scrolling ECG + music rhythm waveform */}
      <g clipPath="url(#ecgClip)">
        <defs>
          <clipPath id="ecgClip">
            <rect x="218" y="46" width="186" height="184" rx="18" />
          </clipPath>
        </defs>
        <rect x="218" y="46" width="186" height="184" rx="18" fill="rgba(15,23,42,0.28)" stroke={secondary} strokeWidth="2.5" opacity="0.9" />
        <g transform={`translate(${(-waveShift).toFixed(1)}, 0)`}>
          <polyline
            points="210,140 245,140 258,140 268,108 278,174 290,82 302,158 314,140 370,140 405,140 418,140 428,108 438,174 450,82 462,158 474,140 530,140 565,140"
            fill="none"
            stroke={secondary}
            strokeWidth="6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
        {/* Music beat equalizer bars at bottom */}
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const bh = 12 + 28 * Math.abs(Math.sin(t * 6.2 + i * 0.9));
          return (
            <rect
              key={i}
              x={236 + i * 26}
              y={216 - bh}
              width="14"
              height={bh}
              rx="6"
              fill={i % 2 === 0 ? accent : secondary}
              opacity="0.88"
            />
          );
        })}
      </g>
    </svg>
  );
};

export const CosmosSpaceSvg = ({ frame, fps, accent = '#38BDF8', secondary = '#A855F7' }) => {
  const t = frame / fps;
  const moonX = 210 + Math.cos(t * 1.9) * 124;
  const moonY = 138 + Math.sin(t * 1.9) * 44;
  return (
    <svg viewBox="46 34 328 212" width="100%" height="100%">
      {[
        [56, 52], [352, 46], [84, 224], [344, 218], [292, 68], [122, 62]
      ].map(([sx, sy], i) => (
        <circle key={i} cx={sx} cy={sy} r={3.5 + 2 * Math.sin(t * 4.5 + i)} fill="#FDE047" opacity={0.5 + 0.45 * Math.sin(t * 3.8 + i)} />
      ))}
      <circle cx="210" cy="138" r="96" fill={secondary} opacity="0.16" />
      <ellipse cx="210" cy="138" rx="134" ry="38" fill="none" stroke={accent} strokeWidth="9" opacity="0.65" transform="rotate(-14 210 138)" />
      <circle cx="210" cy="138" r="64" fill={accent} />
      <path d="M 156 122 Q 210 144 264 118" fill="none" stroke={secondary} strokeWidth="14" opacity="0.55" strokeLinecap="round" />
      <path d="M 164 160 Q 212 178 258 154" fill="none" stroke="#FFFFFF" strokeWidth="8" opacity="0.35" strokeLinecap="round" />
      <circle cx={moonX} cy={moonY} r="16" fill="#FACC15" />
    </svg>
  );
};

export const MoneyGrowthSvg = ({ frame, fps, accent = '#F59E0B', secondary = '#10B981' }) => {
  const t = frame / fps;
  const grow = spring({ frame, fps, config: { damping: 14, stiffness: 110 } });
  return (
    <svg viewBox="0 0 420 280" width="100%" height="100%">
      {[0, 1, 2].map((col) => {
        const stacks = col + 2;
        return Array.from({ length: stacks }).map((_, s) => {
          const cy = 212 - s * 20 * grow;
          return (
            <g key={`${col}-${s}`}>
              <ellipse cx={104 + col * 84} cy={cy} rx="32" ry="12" fill={col === 2 ? secondary : accent} stroke="#FFFBEB" strokeWidth="2.5" />
            </g>
          );
        });
      })}
      <polyline
        points={`74,194 188,148 272,110 344,${(68 + Math.sin(t * 3.5) * 6).toFixed(1)}`}
        fill="none"
        stroke={secondary}
        strokeWidth="8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="344" cy={68 + Math.sin(t * 3.5) * 6} r="14" fill="#FDE047" stroke="#FFFFFF" strokeWidth="3" />
    </svg>
  );
};

export const SleepMoonSvg = ({ frame, fps, accent = '#38BDF8', secondary = '#A855F7' }) => {
  const t = frame / fps;
  const floatY = Math.sin(t * 2.2) * 8;
  return (
    <svg viewBox="86 38 274 196" width="100%" height="100%">
      <circle cx="186" cy={132 + floatY} r="92" fill={secondary} opacity="0.18" />
      <path
        d={`M ${214} ${68 + floatY} A 68 68 0 1 0 ${214} ${196 + floatY} A 52 52 0 1 1 ${214} ${68 + floatY} Z`}
        fill="#FDE047"
      />
      <g transform={`translate(${Math.sin(t * 1.4) * 14}, 0)`}>
        <ellipse cx="268" cy="186" rx="58" ry="26" fill={accent} opacity="0.72" />
        <circle cx="246" cy="168" r="26" fill={accent} opacity="0.82" />
        <circle cx="284" cy="170" r="22" fill={accent} opacity="0.76" />
      </g>
      {[0, 1, 2].map((i) => (
        <circle key={i} cx={274 + i * 34} cy={92 - i * 16 + Math.sin(t * 3 + i) * 7} r={6 + i} fill="#FFFFFF" opacity={0.55 + 0.35 * Math.sin(t * 3 + i)} />
      ))}
    </svg>
  );
};

export const FingerTapSvg = ({ frame, fps, accent = '#38BDF8', secondary = '#FACC15' }) => {
  const t = frame / fps;
  const tapWave = Math.sin(t * 5.0);
  const tapDip = Math.max(0, tapWave) * 18;
  const rippleP = ((t * 1.4) % 1);
  const rippleR = 26 + rippleP * 92;
  const rippleOp = Math.max(0, 0.78 * (1 - rippleP));

  return (
    <svg viewBox="64 18 292 232" width="100%" height="100%">
      {/* Glowing floating touch plane (no heavy card!) */}
      <ellipse cx="210" cy="206" rx="138" ry="34" fill={accent} opacity="0.16" />
      <ellipse cx="210" cy="206" rx="104" ry="22" fill="none" stroke={accent} strokeWidth="3.5" opacity="0.55" />

      {/* Expanding concentric tap ripples */}
      <ellipse cx="210" cy="202" rx={rippleR} ry={rippleR * 0.28} fill="none" stroke={secondary} strokeWidth="4.5" opacity={rippleOp} />
      <ellipse cx="210" cy="202" rx={rippleR * 0.62} ry={rippleR * 0.18} fill="none" stroke="#FFFFFF" strokeWidth="3" opacity={rippleOp * 0.9} />
      <circle cx="210" cy="200" r={10 + (1 - rippleP) * 6} fill={secondary} opacity={0.85} />

      {/* Stylized dynamic tapping hand & pointing finger */}
      <g transform={`translate(0, ${tapDip.toFixed(1)}) rotate(${(-6 + tapDip * 0.35).toFixed(1)} 210 140)`}>
        {/* Forearm / wrist cuff */}
        <path d="M 244 26 L 288 34 L 270 112 L 222 104 Z" fill={accent} opacity="0.92" />
        {/* Palm */}
        <rect x="192" y="88" width="84" height="62" rx="28" fill="#FDE2C8" stroke="#E2B592" strokeWidth="3" />
        {/* Curled side fingers */}
        <rect x="234" y="114" width="22" height="36" rx="11" fill="#F7CFAF" stroke="#E2B592" strokeWidth="2.5" />
        <rect x="254" y="106" width="20" height="34" rx="10" fill="#F1C39E" stroke="#E2B592" strokeWidth="2.5" />
        {/* Extended index finger reaching touch point */}
        <rect x="196" y="112" width="28" height="82" rx="14" fill="#FDE2C8" stroke="#E2B592" strokeWidth="3" />
        <rect x="202" y="170" width="16" height="16" rx="7" fill="#FFF1E6" opacity="0.88" />
        {/* Thumb */}
        <path d="M 198 112 Q 168 122 174 146 Q 186 154 202 138 Z" fill="#F7CFAF" stroke="#E2B592" strokeWidth="2.5" />
      </g>

      {/* Electric touch spark rays */}
      {tapDip > 9 && (
        <g transform="translate(210, 198)">
          {[-55, -25, 25, 55].map((deg) => (
            <line
              key={deg}
              x1="0"
              y1="-24"
              x2="0"
              y2="-46"
              stroke={secondary}
              strokeWidth="4.5"
              strokeLinecap="round"
              transform={`rotate(${deg})`}
            />
          ))}
        </g>
      )}
    </svg>
  );
};

export const PenWriteSvg = ({ frame, fps, accent = '#38BDF8', secondary = '#FACC15' }) => {
  const t = frame / fps;
  const drawProg = Math.min(1, (t * 0.65) % 1.15);
  const pathLen = 310;
  const penX = 82 + drawProg * 246;
  const penY = 196 - Math.sin(drawProg * Math.PI * 2.2) * 34;

  return (
    <svg viewBox="42 28 336 218" width="100%" height="100%">
      {/* Soft open glow behind active ink curve */}
      <ellipse cx="210" cy="186" rx="164" ry="52" fill={accent} opacity="0.12" />

      {/* Live drawing luminous ink stroke */}
      <path
        d="M 76 198 Q 144 134 206 186 T 334 166"
        fill="none"
        stroke={accent}
        strokeWidth="10"
        strokeLinecap="round"
        strokeDasharray={pathLen}
        strokeDashoffset={Math.max(0, pathLen * (1 - drawProg))}
      />
      <path
        d="M 76 198 Q 144 134 206 186 T 334 166"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeDasharray={pathLen}
        strokeDashoffset={Math.max(0, pathLen * (1 - drawProg))}
        opacity="0.85"
      />

      {/* Gliding modern stylus/fountain pen */}
      <g transform={`translate(${penX.toFixed(1)}, ${penY.toFixed(1)}) rotate(-38)`}>
        {/* Clean pen nib */}
        <polygon points="-12,-24 12,-24 0,6" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="2" />
        <circle cx="0" cy="4" r="5" fill={secondary} />
        {/* Pen barrel */}
        <rect x="-13" y="-124" width="26" height="100" rx="11" fill={accent} stroke="#FFFFFF" strokeWidth="3" />
        <rect x="-13" y="-44" width="26" height="14" fill={secondary} />
        {/* Clip */}
        <rect x="8" y="-114" width="6" height="54" rx="3" fill="#F8FAFC" opacity="0.9" />
      </g>

      {/* Sparkling ink droplets around nib */}
      {[0, 1, 2].map((i) => (
        <circle
          key={i}
          cx={penX - 18 - i * 24}
          cy={penY - 12 + Math.sin(t * 6 + i * 1.4) * 14}
          r={5.5 - i}
          fill={i === 0 ? secondary : accent}
          opacity={0.8 - i * 0.2}
        />
      ))}
    </svg>
  );
};

export const LockUnlockSvg = ({ frame, fps, accent = '#34D399', secondary = '#FACC15' }) => {
  const t = frame / fps;
  const openLift = spring({ frame: Math.max(0, frame - 8), fps, config: { damping: 12, stiffness: 150 } });
  const shackleLift = openLift * 28;
  const shackleRot = openLift * -16;

  return (
    <svg viewBox="86 22 248 234" width="100%" height="100%">
      {/* Radiating unlock halo */}
      <circle cx="210" cy="154" r={92 + openLift * 24} fill={accent} opacity={0.14 + openLift * 0.08} />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
        <line
          key={deg}
          x1="210"
          y1={154 - (96 + openLift * 14)}
          x2="210"
          y2={154 - (116 + openLift * 22)}
          stroke={secondary}
          strokeWidth="4.5"
          strokeLinecap="round"
          opacity={openLift * 0.72}
          transform={`rotate(${deg} 210 154)`}
        />
      ))}

      {/* Padlock shackle springing open */}
      <g transform={`translate(0, ${(-shackleLift).toFixed(1)}) rotate(${shackleRot.toFixed(1)} 164 118)`}>
        <path
          d="M 164 128 L 164 88 A 46 46 0 0 1 256 88 L 256 128"
          fill="none"
          stroke="#E2E8F0"
          strokeWidth="18"
          strokeLinecap="round"
        />
        <path
          d="M 164 128 L 164 88 A 46 46 0 0 1 256 88 L 256 128"
          fill="none"
          stroke={accent}
          strokeWidth="5"
          strokeLinecap="round"
          opacity="0.55"
        />
      </g>

      {/* Padlock body */}
      <rect x="134" y="122" width="152" height="114" rx="26" fill={accent} stroke="#FFFFFF" strokeWidth="4" />
      <rect x="148" y="134" width="124" height="32" rx="14" fill="#FFFFFF" opacity="0.18" />

      {/* Glowing keyhole */}
      <circle cx="210" cy="168" r="16" fill="#0F172A" />
      <polygon points="202,174 218,174 222,208 198,208" fill="#0F172A" />
      <circle cx="210" cy="168" r={7 + Math.sin(t * 5) * 2} fill={secondary} />
    </svg>
  );
};

export const PhoneScreenSvg = ({ frame, fps, accent = '#38BDF8', secondary = '#FACC15' }) => {
  const t = frame / fps;
  const floatY = Math.sin(t * 2.5) * 7;
  const notifPop = spring({ frame: Math.max(0, frame - 6), fps, config: { damping: 12, stiffness: 190 } });

  return (
    <svg viewBox="82 12 256 256" width="100%" height="100%">
      {/* Open glow behind floating device */}
      <ellipse cx="210" cy="146" rx="124" ry="96" fill={accent} opacity="0.14" />

      <g transform={`translate(0, ${floatY.toFixed(1)})`}>
        {/* Smartphone chassis */}
        <rect x="144" y="24" width="132" height="232" rx="28" fill="#0F172A" stroke={accent} strokeWidth="5" />
        {/* Screen display */}
        <rect x="156" y="42" width="108" height="196" rx="18" fill="#1E293B" />
        {/* Top notch */}
        <rect x="190" y="31" width="40" height="7" rx="3.5" fill="#475569" />

        {/* Live animated waveform inside screen */}
        <path
          d={`M 166 ${152 + Math.sin(t * 5) * 8} Q 190 ${126 - Math.cos(t * 5) * 14} 210 ${152 + Math.sin(t * 4) * 10} T 254 ${146 - Math.sin(t * 5) * 8}`}
          fill="none"
          stroke={accent}
          strokeWidth="5"
          strokeLinecap="round"
        />
        <rect x="170" y="182" width="80" height="12" rx="6" fill={accent} opacity="0.45" />
        <rect x="170" y="202" width="56" height="10" rx="5" fill="#94A3B8" opacity="0.45" />

        {/* Popping notification banner flying out of screen */}
        <g transform={`translate(210, ${(86 - (1 - notifPop) * 16).toFixed(1)}) scale(${(0.7 + 0.3 * notifPop).toFixed(3)}) translate(-210, -86)`}>
          <rect x="128" y="64" width="164" height="44" rx="22" fill={secondary} stroke="#FFFFFF" strokeWidth="3" />
          <circle cx="152" cy="86" r="10" fill="#0F172A" />
          <rect x="170" y="79" width="98" height="14" rx="7" fill="#0F172A" opacity="0.85" />
        </g>

        {/* Glowing tap indicator */}
        <circle cx="228" cy="188" r={12 + Math.sin(t * 6) * 4} fill={secondary} opacity="0.35" />
        <circle cx="228" cy="188" r="6" fill="#FFFFFF" />
      </g>
    </svg>
  );
};

export const GaugeCounterSvg = ({ frame, fps, accent = '#22D3EE', secondary = '#FACC15' }) => {
  const t = frame / fps;
  const surge = spring({ frame, fps, config: { damping: 14, stiffness: 120 } });
  const needleDeg = -72 + surge * 124 + Math.sin(t * 4.2) * 12;

  return (
    <svg viewBox="66 48 288 208" width="100%" height="100%">
      <circle cx="210" cy="182" r="118" fill={accent} opacity="0.11" />
      {/* Base arc track */}
      <path d="M 92 194 A 118 118 0 0 1 328 194" fill="none" stroke="rgba(148,163,184,0.30)" strokeWidth="22" strokeLinecap="round" />
      {/* Vibrant active arc */}
      <path
        d="M 92 194 A 118 118 0 0 1 328 194"
        fill="none"
        stroke={accent}
        strokeWidth="22"
        strokeLinecap="round"
        strokeDasharray="370"
        strokeDashoffset={Math.max(40, 370 * (1 - Math.min(0.9, surge * 0.78 + Math.sin(t * 3) * 0.06)))}
      />
      {/* High zone highlight */}
      <path d="M 278 96 A 118 118 0 0 1 328 194" fill="none" stroke={secondary} strokeWidth="10" strokeLinecap="round" opacity="0.85" />

      {/* Dial ticks */}
      {[-75, -50, -25, 0, 25, 50, 75].map((deg) => (
        <line
          key={deg}
          x1="210"
          y1="88"
          x2="210"
          y2="104"
          stroke="#FFFFFF"
          strokeWidth="4"
          strokeLinecap="round"
          opacity="0.72"
          transform={`rotate(${deg} 210 194)`}
        />
      ))}

      {/* Sweeping needle */}
      <g transform={`rotate(${needleDeg.toFixed(1)} 210 194)`}>
        <polygon points="203,194 217,194 210,88" fill={secondary} />
        <line x1="210" y1="194" x2="210" y2="96" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
      </g>
      <circle cx="210" cy="194" r="20" fill="#0F172A" stroke={secondary} strokeWidth="5" />
      <circle cx="210" cy="194" r="7" fill="#FFFFFF" />
    </svg>
  );
};

export const VersusSplitSvg = ({ frame, fps, accent = '#38BDF8', secondary = '#FB7185' }) => {
  const t = frame / fps;
  const pop = spring({ frame, fps, config: { damping: 13, stiffness: 165 } });
  const leftH = 82 + Math.sin(t * 3.0) * 14;
  const rightH = 148 + Math.cos(t * 3.0) * 14;

  return (
    <svg viewBox="46 28 328 218" width="100%" height="100%">
      {/* Left contrasting column / orb */}
      <g transform={`translate(${((1 - pop) * -40).toFixed(1)}, 0)`}>
        <circle cx="116" cy={218 - leftH - 28} r="28" fill={secondary} opacity="0.22" />
        <rect x="82" y={224 - leftH} width="68" height={leftH} rx="20" fill={secondary} opacity="0.90" />
        <line x1="98" y1={224 - leftH - 36} x2="134" y2={224 - leftH - 12} stroke={secondary} strokeWidth="7" strokeLinecap="round" />
        <line x1="134" y1={224 - leftH - 36} x2="98" y2={224 - leftH - 12} stroke={secondary} strokeWidth="7" strokeLinecap="round" />
      </g>

      {/* Central kinetic lightning / split divider */}
      <path
        d={`M 218 44 L 194 134 L 224 134 L 198 228`}
        fill="none"
        stroke="#FDE047"
        strokeWidth="9"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={0.78 + Math.sin(t * 6) * 0.22}
      />

      {/* Right winning contrasting column / check */}
      <g transform={`translate(${((1 - pop) * 40).toFixed(1)}, 0)`}>
        <circle cx="304" cy={224 - rightH - 26} r="32" fill={accent} opacity="0.24" />
        <rect x="270" y={224 - rightH} width="68" height={rightH} rx="20" fill={accent} stroke="#FFFFFF" strokeWidth="3" />
        <polyline
          points={`286,${224 - rightH - 26} 299,${224 - rightH - 13} 324,${224 - rightH - 40}`}
          fill="none"
          stroke="#4ADE80"
          strokeWidth="8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>

      {/* Open baseline */}
      <line x1="56" y1="232" x2="364" y2="232" stroke="#E2E8F0" strokeWidth="4" strokeLinecap="round" opacity="0.45" />
    </svg>
  );
};

export const BookPagesSvg = ({ frame, fps, accent = '#38BDF8', secondary = '#F59E0B' }) => {
  const t = frame / fps;
  const flip = Math.sin(t * 2.8) * 16;
  return (
    <svg viewBox="46 34 328 214" width="100%" height="100%">
      <ellipse cx="210" cy="212" rx="142" ry="22" fill={accent} opacity="0.16" />
      {/* Open hardcover spine */}
      <path d="M 66 94 Q 138 74 210 96 Q 282 74 354 94 L 354 206 Q 282 186 210 208 Q 138 186 66 206 Z" fill={accent} stroke="#FFFFFF" strokeWidth="4" />
      {/* Left & right cream pages */}
      <path d="M 78 88 Q 144 68 206 94 L 206 196 Q 144 176 78 194 Z" fill="#FFFBEB" stroke="#CBD5E1" strokeWidth="2.5" />
      <path d="M 342 88 Q 276 68 214 94 L 214 196 Q 276 176 342 194 Z" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="2.5" />
      {/* Turning luminous page */}
      <path d={`M 210 94 Q ${(250 + flip).toFixed(1)} ${(56 - Math.abs(flip) * 0.6).toFixed(1)} ${(296 + flip * 0.7).toFixed(1)} 88 L ${(296 + flip * 0.7).toFixed(1)} 188 Q ${(250 + flip).toFixed(1)} 164 210 196 Z`} fill="#FFFFFF" stroke={secondary} strokeWidth="3" opacity="0.94" />
      {/* Animated text lines */}
      {[114, 134, 154].map((ly, i) => (
        <g key={i}>
          <line x1="98" y1={ly} x2={182 - i * 12} y2={ly + 4} stroke={accent} strokeWidth="6" strokeLinecap="round" opacity="0.65" />
          <line x1="234" y1={ly + 4} x2={318 - i * 14} y2={ly} stroke={secondary} strokeWidth="6" strokeLinecap="round" opacity="0.72" />
        </g>
      ))}
      <circle cx="210" cy={64 + Math.sin(t * 4) * 6} r="10" fill="#FDE047" opacity="0.9" />
    </svg>
  );
};

export const CompassMapSvg = ({ frame, fps, accent = '#06B6D4', secondary = '#F97316' }) => {
  const t = frame / fps;
  const rot = Math.sin(t * 2.2) * 38 + 24;
  return (
    <svg viewBox="62 24 296 232" width="100%" height="100%">
      <circle cx="210" cy="140" r="106" fill={accent} opacity="0.14" />
      <circle cx="210" cy="140" r="92" fill="#0F172A" stroke={accent} strokeWidth="9" />
      <circle cx="210" cy="140" r="76" fill="none" stroke="#FFFFFF" strokeWidth="2.5" strokeDasharray="8 10" opacity="0.4" />
      {[0, 90, 180, 270].map((deg) => (
        <line key={deg} x1="210" y1="62" x2="210" y2="76" stroke={deg === 0 ? secondary : '#E2E8F0'} strokeWidth="5" strokeLinecap="round" transform={`rotate(${deg} 210 140)`} />
      ))}
      <g transform={`rotate(${rot.toFixed(1)} 210 140)`}>
        <polygon points="210,72 226,140 210,152 194,140" fill={secondary} />
        <polygon points="210,208 226,140 210,128 194,140" fill="#E2E8F0" />
      </g>
      <circle cx="210" cy="140" r="13" fill="#FDE047" stroke="#0F172A" strokeWidth="4" />
    </svg>
  );
};

export const HourglassSandSvg = ({ frame, fps, accent = '#F59E0B', secondary = '#38BDF8' }) => {
  const t = frame / fps;
  const p = (t * 0.45) % 1;
  const topSand = Math.max(8, 46 * (1 - p));
  const botSand = 10 + 46 * p;
  return (
    <svg viewBox="82 18 256 244" width="100%" height="100%">
      <circle cx="210" cy="140" r="106" fill={accent} opacity="0.12" />
      {/* Frame caps */}
      <rect x="128" y="32" width="164" height="18" rx="9" fill={secondary} />
      <rect x="128" y="230" width="164" height="18" rx="9" fill={secondary} />
      {/* Glass bulbs */}
      <path d="M 148 50 L 272 50 C 272 104 226 126 218 140 C 226 154 272 176 272 230 L 148 230 C 148 176 194 154 202 140 C 194 126 148 104 148 50 Z" fill="rgba(255,255,255,0.14)" stroke="#E2E8F0" strokeWidth="5" />
      {/* Upper shrinking sand */}
      <polygon points={`${210 - topSand * 1.05},${132 - topSand} ${210 + topSand * 1.05},${132 - topSand} 210,136`} fill={accent} />
      {/* Falling golden sand stream */}
      <line x1="210" y1="138" x2="210" y2="224" stroke="#FDE047" strokeWidth="5" strokeDasharray="8 6" strokeDashoffset={-(t * 90)} strokeLinecap="round" />
      {/* Lower growing sand pyramid */}
      <polygon points={`${210 - botSand * 1.1},226 ${210 + botSand * 1.1},226 210,${226 - botSand * 0.92}`} fill={accent} />
    </svg>
  );
};

export const MirrorReflectionSvg = ({ frame, fps, accent = '#A855F7', secondary = '#38BDF8' }) => {
  const t = frame / fps;
  const shimmer = Math.sin(t * 3.0) * 12;
  return (
    <svg viewBox="52 24 316 232" width="100%" height="100%">
      {/* Oval mirror frame */}
      <ellipse cx="210" cy="140" rx="124" ry="102" fill={secondary} opacity="0.14" stroke={accent} strokeWidth="9" />
      {/* Split vertical reflection line */}
      <line x1="210" y1="42" x2="210" y2="238" stroke="#FFFFFF" strokeWidth="4" strokeDasharray="8 8" opacity="0.7" />
      {/* Left silhouette (outer self) */}
      <circle cx="156" cy="112" r="26" fill={secondary} opacity="0.88" />
      <path d="M 118 202 C 122 158 142 146 156 146 C 170 146 186 158 190 202 Z" fill={secondary} opacity="0.82" />
      {/* Right glowing reflection (inner self) */}
      <circle cx="264" cy={112 + shimmer * 0.25} r="28" fill="#FDE047" opacity="0.92" />
      <path d={`M 230 202 C 234 156 250 146 264 146 C 278 146 298 156 302 202 Z`} fill={accent} opacity="0.92" />
      {/* Mirror sheen diagonal */}
      <line x1={144 + shimmer} y1="68" x2={182 + shimmer} y2="112" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" opacity="0.45" />
    </svg>
  );
};

export const CoffeeSteamSvg = ({ frame, fps, accent = '#F59E0B', secondary = '#EA580C' }) => {
  const t = frame / fps;
  const w = Math.sin(t * 3.8) * 10;
  return (
    <svg viewBox="62 22 296 236" width="100%" height="100%">
      <ellipse cx="204" cy="232" rx="108" ry="18" fill={accent} opacity="0.22" />
      {/* Rising aromatic steam ribbons */}
      {[166, 204, 242].map((sx, i) => (
        <path
          key={i}
          d={`M ${sx} 112 Q ${(sx + (i % 2 === 0 ? w : -w)).toFixed(1)} 78 ${sx} 44`}
          fill="none"
          stroke={i === 1 ? '#FDE047' : '#E2E8F0'}
          strokeWidth="7"
          strokeLinecap="round"
          opacity={0.55 + 0.35 * Math.sin(t * 4 + i)}
        />
      ))}
      {/* Handle */}
      <path d="M 272 138 C 322 138 322 198 272 198" fill="none" stroke={secondary} strokeWidth="16" strokeLinecap="round" />
      {/* Cup body */}
      <path d="M 122 122 L 282 122 L 268 214 C 264 228 140 228 136 214 Z" fill={accent} stroke="#FFFFFF" strokeWidth="4" />
      <ellipse cx="202" cy="122" rx="80" ry="16" fill="#451A03" stroke="#FFFFFF" strokeWidth="3.5" />
      <rect x="148" y="154" width="108" height="16" rx="8" fill="#FFFFFF" opacity="0.28" />
    </svg>
  );
};

export const SeedSproutSvg = ({ frame, fps, accent = '#10B981', secondary = '#A3E635' }) => {
  const t = frame / fps;
  const sway = Math.sin(t * 2.5) * 6;
  const grow = spring({ frame, fps, config: { damping: 14, stiffness: 120 } });
  return (
    <svg viewBox="62 24 296 232" width="100%" height="100%">
      <circle cx="210" cy="120" r="96" fill={secondary} opacity="0.14" />
      {/* Soil mound */}
      <path d="M 88 228 Q 210 184 332 228 Z" fill="#92400E" opacity="0.88" />
      <g transform={`translate(210, 210) scale(${(0.75 + 0.25 * grow).toFixed(3)}) rotate(${(sway * 0.4).toFixed(2)}) translate(-210, -210)`}>
        <path d="M 210 210 Q 204 152 210 96" fill="none" stroke={accent} strokeWidth="12" strokeLinecap="round" />
        {/* Left vibrant leaf */}
        <path d="M 208 136 C 148 132 122 86 138 64 C 174 62 204 94 208 136 Z" fill={accent} stroke="#ECFDF5" strokeWidth="3" />
        {/* Right vibrant leaf */}
        <path d="M 212 118 C 272 114 298 68 282 46 C 246 44 216 76 212 118 Z" fill={secondary} stroke="#ECFDF5" strokeWidth="3" />
      </g>
      {[138, 210, 282].map((px, i) => (
        <circle key={i} cx={px} cy={62 + Math.sin(t * 3.8 + i) * 10} r="6.5" fill="#FDE047" opacity={0.6 + 0.35 * Math.sin(t * 4 + i)} />
      ))}
    </svg>
  );
};

export const PrismLightSvg = ({ frame, fps, accent = '#38BDF8', secondary = '#F43F5E' }) => {
  const t = frame / fps;
  const rays = ['#F43F5E', '#FB923C', '#FACC15', '#34D399', '#38BDF8'];
  return (
    <svg viewBox="36 28 348 224" width="100%" height="100%">
      {/* Incoming white beam */}
      <line x1="42" y1="154" x2="174" y2="128" stroke="#FFFFFF" strokeWidth="10" strokeLinecap="round" opacity="0.92" />
      {/* Outgoing vivid refracted spectrum rays */}
      {rays.map((col, i) => (
        <line
          key={i}
          x1="236"
          y1={122 + i * 7}
          x2="374"
          y2={74 + i * 32 + Math.sin(t * 3.5 + i) * 4}
          stroke={col}
          strokeWidth="8.5"
          strokeLinecap="round"
          opacity="0.92"
        />
      ))}
      {/* Crystalline triangular prism */}
      <polygon points="208,42 124,218 292,218" fill={accent} fillOpacity="0.24" stroke="#E0F2FE" strokeWidth="7" strokeLinejoin="round" />
      <polygon points="208,68 156,202 260,202" fill="#FFFFFF" fillOpacity="0.14" />
    </svg>
  );
};

export const ChessStrategySvg = ({ frame, fps, accent = '#F59E0B', secondary = '#38BDF8' }) => {
  const t = frame / fps;
  const glide = Math.sin(t * 2.4) * 18;
  return (
    <svg viewBox="52 24 316 232" width="100%" height="100%">
      {/* Perspective checkerboard base */}
      <polygon points="74,216 140,164 344,164 278,216" fill="#1E293B" stroke={secondary} strokeWidth="4" />
      <polygon points="140,164 208,164 176,190 108,190" fill={secondary} opacity="0.34" />
      <polygon points="208,190 276,190 244,216 176,216" fill={secondary} opacity="0.34" />
      {/* Bold King / Strategy piece */}
      <g transform={`translate(${glide.toFixed(1)}, ${(-Math.abs(glide) * 0.35).toFixed(1)})`}>
        <ellipse cx="210" cy="186" rx="42" ry="12" fill="#020617" opacity="0.34" />
        <rect x="180" y="168" width="60" height="16" rx="8" fill={accent} />
        <path d="M 188 168 L 198 104 L 222 104 L 232 168 Z" fill={accent} stroke="#FFFFFF" strokeWidth="3" />
        <circle cx="210" cy="86" r="22" fill={accent} stroke="#FFFFFF" strokeWidth="3.5" />
        <line x1="210" y1="42" x2="210" y2="66" stroke="#FDE047" strokeWidth="8" strokeLinecap="round" />
        <line x1="198" y1="54" x2="222" y2="54" stroke="#FDE047" strokeWidth="8" strokeLinecap="round" />
      </g>
      {/* Tactical arrow arc */}
      <path d="M 96 154 Q 152 84 268 112" fill="none" stroke={secondary} strokeWidth="6" strokeDasharray="10 8" strokeLinecap="round" opacity="0.82" />
      <polyline points="256,100 274,114 252,124" fill="none" stroke={secondary} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
};

export const MegaphoneVoiceSvg = ({ frame, fps, accent = '#FB7185', secondary = '#FACC15' }) => {
  const t = frame / fps;
  const pulse = 1 + 0.06 * Math.sin(t * 6.5);
  return (
    <svg viewBox="42 28 336 224" width="100%" height="100%">
      {/* Expanding sound arcs */}
      {[0, 1, 2].map((i) => (
        <path
          key={i}
          d={`M ${266 + i * 26} ${92 - i * 16} Q ${308 + i * 30} 136 ${266 + i * 26} ${180 + i * 16}`}
          fill="none"
          stroke={i === 1 ? secondary : accent}
          strokeWidth="8"
          strokeLinecap="round"
          opacity={0.42 + 0.45 * Math.abs(Math.sin(t * 5 - i * 0.8))}
        />
      ))}
      <g transform={`translate(170, 140) scale(${pulse.toFixed(3)}) translate(-170, -140)`}>
        {/* Grip handle */}
        <path d="M 116 156 L 132 216 L 156 210 L 142 156 Z" fill="#E2E8F0" />
        {/* Megaphone cone */}
        <polygon points="82,118 242,64 242,206 82,158" fill={accent} stroke="#FFFFFF" strokeWidth="4.5" strokeLinejoin="round" />
        <ellipse cx="242" cy="135" rx="16" ry="70" fill={secondary} stroke="#FFFFFF" strokeWidth="4" />
        <rect x="66" y="114" width="28" height="48" rx="12" fill="#0F172A" stroke="#FFFFFF" strokeWidth="3.5" />
      </g>
    </svg>
  );
};

export const BatteryChargeSvg = ({ frame, fps, accent = '#10B981', secondary = '#FACC15' }) => {
  const t = frame / fps;
  const level = Math.floor((t * 2.2) % 4) + 1;
  return (
    <svg viewBox="44 48 332 184" width="100%" height="100%">
      {/* Outer rounded battery chassis */}
      <rect x="62" y="72" width="266" height="136" rx="28" fill="rgba(15,23,42,0.52)" stroke="#E2E8F0" strokeWidth="8" />
      {/* Positive terminal */}
      <rect x="330" y="112" width="26" height="56" rx="10" fill="#E2E8F0" />
      {/* 4 charging bars */}
      {[0, 1, 2, 3].map((i) => (
        <rect
          key={i}
          x={84 + i * 58}
          y="92"
          width="46"
          height="96"
          rx="12"
          fill={i < level ? (i === 3 ? secondary : accent) : 'rgba(148,163,184,0.22)'}
          opacity={i < level ? 0.94 : 0.45}
        />
      ))}
      {/* Glowing energy bolt overlay */}
      <polygon points="204,88 168,144 198,144 186,192 232,132 200,132" fill="#FFFFFF" stroke="#0F172A" strokeWidth="3" strokeLinejoin="round" opacity={0.85 + 0.15 * Math.sin(t * 7)} />
    </svg>
  );
};

export const MountainPeakSvg = ({ frame, fps, accent = '#38BDF8', secondary = '#F59E0B' }) => {
  const t = frame / fps;
  const wave = Math.sin(t * 5.2) * 8;
  return (
    <svg viewBox="42 28 336 224" width="100%" height="100%">
      {/* Rising sun halo */}
      <circle cx="294" cy="86" r="46" fill={secondary} opacity="0.24" />
      <circle cx="294" cy="86" r="30" fill="#FDE047" />
      {/* Back ridge */}
      <polygon points="154,234 268,94 366,234" fill={accent} opacity="0.52" />
      {/* Hero front peak */}
      <polygon points="56,234 184,68 312,234" fill={accent} stroke="#FFFFFF" strokeWidth="4" strokeLinejoin="round" />
      {/* Snow cap */}
      <polygon points="184,68 148,116 172,108 184,124 202,106 220,116" fill="#F8FAFC" />
      {/* Summit flag */}
      <line x1="184" y1="68" x2="184" y2="34" stroke="#F8FAFC" strokeWidth="5.5" strokeLinecap="round" />
      <path d={`M 184 36 Q 214 ${(32 + wave * 0.5).toFixed(1)} 234 44 Q 212 ${(54 - wave * 0.4).toFixed(1)} 184 58 Z`} fill={secondary} />
    </svg>
  );
};

export const PuzzleConnectSvg = ({ frame, fps, accent = '#A855F7', secondary = '#22D3EE' }) => {
  const t = frame / fps;
  const gap = (1 - Math.abs(Math.sin(t * 1.9))) * 22;
  return (
    <svg viewBox="44 40 332 200" width="100%" height="100%">
      {/* Left piece */}
      <g transform={`translate(${(-gap).toFixed(1)}, 0)`}>
        <path d="M 74 78 L 194 78 L 194 114 C 222 110 222 166 194 162 L 194 202 L 74 202 Z" fill={accent} stroke="#FFFFFF" strokeWidth="4" strokeLinejoin="round" />
      </g>
      {/* Right piece */}
      <g transform={`translate(${gap.toFixed(1)}, 0)`}>
        <path d="M 218 78 L 338 78 L 338 202 L 218 202 L 218 162 C 246 166 246 110 218 114 Z" fill={secondary} stroke="#FFFFFF" strokeWidth="4" strokeLinejoin="round" />
      </g>
      {/* Connection spark when pieces lock */}
      {gap < 6 && (
        <g>
          <circle cx="206" cy="140" r="24" fill="#FDE047" opacity="0.34" />
          <circle cx="206" cy="140" r="9" fill="#FFFFFF" />
        </g>
      )}
    </svg>
  );
};

/**
 * 25) Ahtapot (Octopus) — kubbe kafa, canlı gözler, 8 dalgalanan dokunaç ve vantuzlar
 */
export const OctopusCreatureSvg = ({ frame, fps, accent = '#FB7185', secondary = '#38BDF8' }) => {
  const t = frame / Math.max(1, fps);
  const bob = Math.sin(t * 2.4) * 7;
  const tentacleWave = (phase) => Math.sin(t * 3.1 + phase) * 14;
  return (
    <svg viewBox="20 12 380 256" width="100%" height="100%">
      <defs>
        <radialGradient id="octoMantleGrad" cx="42%" cy="32%" r="62%">
          <stop offset="0%" stopColor="#FDA4AF" />
          <stop offset="55%" stopColor={accent} />
          <stop offset="100%" stopColor="#9F1239" />
        </radialGradient>
      </defs>
      {/* Rising ocean bubbles */}
      {[0, 1, 2, 3].map((b) => {
        const bx = 76 + b * 88 + Math.sin(t * 2 + b) * 8;
        const by = 228 - ((t * 48 + b * 55) % 190);
        return <circle key={b} cx={bx} cy={by} r={4 + (b % 3) * 2.5} fill={secondary} opacity="0.55" />;
      })}
      <g transform={`translate(0, ${bob.toFixed(1)})`}>
        {/* 8 curling tentacles with suction cups */}
        {[-3, -2, -1, 0, 1, 2, 3, 4].map((idx) => {
          const baseX = 148 + (idx + 3) * 18;
          const tipX = 62 + (idx + 3) * 42 + tentacleWave(idx * 0.85);
          const midX = (baseX + tipX) * 0.5 + tentacleWave(idx * 0.85 + 1.2) * 0.7;
          const tipY = 232 - Math.abs(idx - 0.5) * 7;
          return (
            <g key={idx}>
              <path
                d={`M ${baseX} 142 Q ${midX.toFixed(1)} 188 ${tipX.toFixed(1)} ${tipY.toFixed(1)}`}
                fill="none"
                stroke={accent}
                strokeWidth="15"
                strokeLinecap="round"
              />
              <circle cx={((baseX + midX) * 0.5).toFixed(1)} cy="170" r="4" fill="#FFE4E6" opacity="0.88" />
              <circle cx={((midX + tipX) * 0.5).toFixed(1)} cy={(188 + (tipY - 188) * 0.5).toFixed(1)} r="3.5" fill="#FFE4E6" opacity="0.85" />
            </g>
          );
        })}
        {/* Bulbous mantle head */}
        <ellipse cx="210" cy="96" rx="74" ry="62" fill="url(#octoMantleGrad)" stroke="#FFFFFF" strokeWidth="4" />
        {/* Luminous mantle spots */}
        <circle cx="176" cy="70" r="9" fill="#FFE4E6" opacity="0.32" />
        <circle cx="242" cy="76" r="11" fill="#FFE4E6" opacity="0.28" />
        <circle cx="212" cy="54" r="7" fill="#FFE4E6" opacity="0.34" />
        {/* Expressive eyes with horizontal octopus pupils */}
        <circle cx="182" cy="116" r="17" fill="#FFFBEB" stroke="#0F172A" strokeWidth="3.5" />
        <rect x="172" y="112" width="20" height="8" rx="4" fill="#0F172A" />
        <circle cx="238" cy="116" r="17" fill="#FFFBEB" stroke="#0F172A" strokeWidth="3.5" />
        <rect x="228" y="112" width="20" height="8" rx="4" fill="#0F172A" />
      </g>
    </svg>
  );
};

/**
 * 26) Üç Kalp (Three Hearts) — 2 solungaç kalbi + 1 sistemik vücut kalbi + canlı dolaşım akışı
 * Cümlede "two hearts for gills / third for body / pauses while it swims" anlatılıyorsa ilgili bölümü vurgular.
 */
export const ThreeHeartsSvg = ({ frame, fps, accent = '#FB7185', secondary = '#38BDF8', spokenLine = '', triggerPhrase = '' }) => {
  const t = frame / Math.max(1, fps);
  const focus = `${triggerPhrase || ''} ${spokenLine || ''}`.toLowerCase();
  const focusBodyHeart = /\b(third|body\s*heart|body|pauses|swims)\b/.test(String(triggerPhrase || '').toLowerCase());
  const pauseSwimCycle = /pauses?\s+while\s+it\s+swims/.test(focus) && (t % 2.4 > 1.45);
  const pulseMain = pauseSwimCycle ? 1.0 : (1 + Math.pow(Math.max(0, Math.sin(t * 5.2)), 4) * 0.16);
  const pulseSide = 1 + Math.pow(Math.max(0, Math.sin(t * 5.2 + 1.1)), 4) * 0.16;
  const flowDash = -(t * 56) % 36;
  const heartPath = 'M 0 18 C -26 -4 -36 -26 -16 -34 C -4 -39 0 -24 0 -24 C 0 -24 4 -39 16 -34 C 36 -26 26 -4 0 18 Z';
  return (
    <svg viewBox="20 14 380 256" width="100%" height="100%">
      {/* Connecting circulatory vessels */}
      <path d="M 112 162 Q 158 106 210 106 Q 262 106 308 162" fill="none" stroke={secondary} strokeWidth="7" strokeDasharray="10 8" strokeDashoffset={flowDash} opacity="0.88" />
      <path d="M 112 168 Q 210 218 308 168" fill="none" stroke={accent} strokeWidth="6" strokeDasharray="10 8" strokeDashoffset={-flowDash} opacity="0.82" />
      {/* Center systemic body heart (top center) */}
      {focusBodyHeart && (
        <circle cx="210" cy="100" r={(54 + Math.sin(t * 4) * 6).toFixed(1)} fill={accent} opacity="0.22" />
      )}
      <g transform={`translate(210, 108) scale(${(pulseMain * (focusBodyHeart ? 1.62 : 1.48)).toFixed(3)})`} opacity={pauseSwimCycle ? 0.65 : 1}>
        <path d={heartPath} fill={accent} stroke="#FFFFFF" strokeWidth="3.2" />
      </g>
      {/* Left branchial gill heart */}
      <g transform={`translate(110, 178) scale(${(pulseSide * (focusBodyHeart ? 1.08 : 1.24)).toFixed(3)})`}>
        <path d={heartPath} fill={secondary} stroke="#FFFFFF" strokeWidth="3.2" />
      </g>
      {/* Right branchial gill heart */}
      <g transform={`translate(310, 178) scale(${(pulseSide * (focusBodyHeart ? 1.08 : 1.24)).toFixed(3)})`}>
        <path d={heartPath} fill={secondary} stroke="#FFFFFF" strokeWidth="3.2" />
      </g>
      {/* Clean semantic distinction labels (only when gills/body distinction is discussed) */}
      {/\b(gills|third|body)\b/.test(focus) && (
        <>
          <rect x="150" y="24" width="120" height="26" rx="13" fill="rgba(15,23,42,0.78)" stroke={accent} strokeWidth="2" />
          <text x="210" y="42" textAnchor="middle" fill="#F8FAFC" fontSize="13" fontWeight="900" letterSpacing="1.2">
            {pauseSwimCycle ? 'PAUSES' : '1 BODY'}
          </text>
          <rect x="144" y="232" width="132" height="26" rx="13" fill="rgba(15,23,42,0.78)" stroke={secondary} strokeWidth="2" />
          <text x="210" y="250" textAnchor="middle" fill="#F8FAFC" fontSize="13" fontWeight="900" letterSpacing="1.2">2 GILLS</text>
        </>
      )}
      {/* 3 clear numeric count dots */}
      {[110, 210, 310].map((cx, i) => (
        <circle key={i} cx={cx} cy={i === 1 ? 100 : 172} r="6" fill="#FFFFFF" opacity="0.92" />
      ))}
    </svg>
  );
};

/**
 * 27) Solungaç & Okyanus Oksijen Akışı (Gills Ocean — kar tanesi YOK!)
 */
export const GillsOceanSvg = ({ frame, fps, accent = '#38BDF8', secondary = '#FB7185' }) => {
  const t = frame / Math.max(1, fps);
  const flowX = (t * 68) % 90;
  return (
    <svg viewBox="20 18 380 244" width="100%" height="100%">
      {/* Animated ocean current ribbons */}
      {[72, 134, 196].map((y, idx) => (
        <path
          key={y}
          d={`M 36 ${y} Q 130 ${y - 18 + Math.sin(t * 2.5 + idx) * 8} 210 ${y} T 384 ${y}`}
          fill="none"
          stroke={accent}
          strokeWidth="6"
          strokeLinecap="round"
          opacity="0.55"
        />
      ))}
      {/* Layered feathery gill arches */}
      {[0, 1, 2, 3].map((g) => {
        const gx = 136 + g * 38;
        const flex = Math.sin(t * 3.8 + g * 0.7) * 5;
        return (
          <g key={g}>
            <path
              d={`M ${gx} 56 Q ${(gx + 22 + flex).toFixed(1)} 140 ${gx} 224`}
              fill="none"
              stroke={secondary}
              strokeWidth="14"
              strokeLinecap="round"
            />
            {[82, 114, 146, 178, 204].map((fy) => (
              <line
                key={fy}
                x1={gx + 8}
                y1={fy}
                x2={gx + 26 + flex}
                y2={fy - 4}
                stroke="#FDA4AF"
                strokeWidth="4.5"
                strokeLinecap="round"
              />
            ))}
          </g>
        );
      })}
      {/* Oxygen bubbles moving through gills */}
      {[0, 1, 2, 3, 4].map((b) => {
        const bx = 54 + ((b * 72 + flowX) % 312);
        const by = 82 + (b % 3) * 54 + Math.sin(t * 3 + b) * 7;
        return <circle key={b} cx={bx.toFixed(1)} cy={by.toFixed(1)} r="8" fill="#E0F2FE" stroke={accent} strokeWidth="3" opacity="0.92" />;
      })}
    </svg>
  );
};

/**
 * 28) Dokunaç Sinir Ağı (Tentacle Neurons) — kol boyunca parlayan dağıtık sinir düğümleri
 */
export const TentacleNeuronsSvg = ({ frame, fps, accent = '#38BDF8', secondary = '#FACC15' }) => {
  const t = frame / Math.max(1, fps);
  const pulseIdx = Math.floor(t * 3.4) % 5;
  const nodes = [
    { x: 78, y: 176 },
    { x: 144, y: 132 },
    { x: 214, y: 152 },
    { x: 282, y: 108 },
    { x: 344, y: 122 }
  ];
  return (
    <svg viewBox="20 20 380 240" width="100%" height="100%">
      {/* Sweeping tentacle silhouette */}
      <path
        d="M 48 196 C 102 108 170 198 228 144 C 282 94 328 136 374 114"
        fill="none"
        stroke="#FB7185"
        strokeWidth="52"
        strokeLinecap="round"
        opacity="0.38"
      />
      {/* Internal axial nerve cord */}
      <path
        d="M 62 186 Q 144 132 214 152 T 344 122"
        fill="none"
        stroke={accent}
        strokeWidth="8"
        strokeLinecap="round"
      />
      {/* Distributed mini-brain ganglia nodes along the arm */}
      {nodes.map((n, i) => {
        const active = i === pulseIdx;
        return (
          <g key={i}>
            <circle cx={n.x} cy={n.y} r={active ? 26 : 16} fill={secondary} opacity={active ? 0.36 : 0.16} />
            <circle cx={n.x} cy={n.y} r={active ? 15 : 11} fill={active ? secondary : accent} stroke="#FFFFFF" strokeWidth="3.5" />
            {/* Radial nerve branches */}
            {[-28, 28].map((dy) => (
              <line key={dy} x1={n.x} y1={n.y} x2={n.x + 12} y2={n.y + dy} stroke={active ? secondary : accent} strokeWidth="3.5" strokeLinecap="round" opacity="0.82" />
            ))}
          </g>
        );
      })}
    </svg>
  );
};

/**
 * 29) DNA & Evrim Sarmalı (DNA Evolution)
 */
export const DnaEvolutionSvg = ({ frame, fps, accent = '#38BDF8', secondary = '#34D399' }) => {
  const t = frame / Math.max(1, fps);
  const steps = Array.from({ length: 11 }, (_, i) => i);
  return (
    <svg viewBox="20 14 380 252" width="100%" height="100%">
      {steps.map((i) => {
        const x = 58 + i * 30;
        const ph = i * 0.62 + t * 2.6;
        const y1 = 140 + Math.sin(ph) * 68;
        const y2 = 140 - Math.sin(ph) * 68;
        const depth = Math.cos(ph);
        return (
          <g key={i}>
            <line x1={x} y1={y1.toFixed(1)} x2={x} y2={y2.toFixed(1)} stroke="#E2E8F0" strokeWidth="4.5" opacity={0.45 + Math.abs(depth) * 0.45} />
            <circle cx={x} cy={y1.toFixed(1)} r={(9 + depth * 3).toFixed(1)} fill={accent} stroke="#FFFFFF" strokeWidth="2.5" />
            <circle cx={x} cy={y2.toFixed(1)} r={(9 - depth * 3).toFixed(1)} fill={secondary} stroke="#FFFFFF" strokeWidth="2.5" />
          </g>
        );
      })}
    </svg>
  );
};

/**
 * 30) Derin Okyanus (Ocean Deep) — okyanus dalgaları, ışık huzmeleri ve derin deniz parçacıkları
 */
export const OceanDeepSvg = ({ frame, fps, accent = '#38BDF8', secondary = '#22D3EE' }) => {
  const t = frame / Math.max(1, fps);
  return (
    <svg viewBox="20 14 380 252" width="100%" height="100%">
      <defs>
        <linearGradient id="oceanDepthGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={secondary} stopOpacity="0.45" />
          <stop offset="100%" stopColor="#0C4A6E" stopOpacity="0.88" />
        </linearGradient>
      </defs>
      <rect x="34" y="34" width="352" height="212" rx="34" fill="url(#oceanDepthGrad)" stroke={accent} strokeWidth="4" />
      {/* Sunbeams piercing ocean water */}
      {[108, 196, 286].map((x, idx) => (
        <polygon
          key={x}
          points={`${x - 16},38 ${x + 22},38 ${x + 56 + Math.sin(t * 1.4 + idx) * 10},242 ${x - 42 + Math.sin(t * 1.4 + idx) * 10},242`}
          fill="#E0F2FE"
          opacity="0.14"
        />
      ))}
      {/* Rolling underwater currents */}
      {[96, 148, 198].map((y, idx) => (
        <path
          key={y}
          d={`M 44 ${y} Q 130 ${y - 20 + Math.sin(t * 2.2 + idx) * 10} 210 ${y} T 376 ${y}`}
          fill="none"
          stroke={idx % 2 === 0 ? secondary : '#E0F2FE'}
          strokeWidth="6"
          strokeLinecap="round"
          opacity="0.72"
        />
      ))}
      {/* Bioluminescent ocean bubbles */}
      {[0, 1, 2, 3, 4].map((b) => {
        const bx = 76 + b * 66;
        const by = 224 - ((t * 44 + b * 42) % 166);
        return <circle key={b} cx={bx} cy={by.toFixed(1)} r={5 + (b % 3) * 2.5} fill="#E0F2FE" opacity="0.82" />;
      })}
    </svg>
  );
};

// 51) El Eklemi / Parmak Çıtlatma (Hand & Knuckle Joint Anatomy)
const HandJointSvg = ({ frame, fps, accent = '#D97706', secondary = '#38BDF8' }) => {
  const t = frame / Math.max(1, fps);
  const pop = spring({ frame, fps, config: { damping: 12, stiffness: 150 } });
  const flex = Math.sin(t * 3.4) * 5;
  const ripple = (t * 1.4) % 1;

  return (
    <svg viewBox="20 10 380 260" width="100%" height="100%">
      <ellipse cx="210" cy="144" rx="158" ry="112" fill={accent} opacity="0.10" />
      <g transform={`translate(210 144) scale(${(0.86 + 0.14 * pop).toFixed(3)}) translate(-210 -144)`}>
        {/* Anatomical palm & fingers silhouette */}
        <path
          d="M 142 238 L 136 160 C 122 146 112 132 114 114 C 116 102 128 100 136 112 L 146 130 L 148 64 C 148 52 166 52 166 64 L 168 118 L 182 42 C 182 30 202 30 202 42 L 202 114 L 218 48 C 218 36 238 36 238 48 L 236 118 L 252 72 C 254 60 272 62 270 74 L 262 152 C 258 196 244 226 230 238 Z"
          fill="#1E293B"
          stroke={accent}
          strokeWidth="5"
          strokeLinejoin="round"
        />
        {/* Internal phalangeal bone lines */}
        {[
          { x1: 157, y1: 68, x2: 157, y2: 146 },
          { x1: 192, y1: 48, x2: 192, y2: 148 },
          { x1: 228, y1: 54, x2: 226, y2: 150 },
          { x1: 260, y1: 78, x2: 252, y2: 152 }
        ].map((bone, i) => (
          <g key={i}>
            <line x1={bone.x1} y1={bone.y1} x2={bone.x2} y2={bone.y2} stroke="#E2E8F0" strokeWidth="7" strokeLinecap="round" opacity="0.82" />
            {/* Knuckle joint highlight */}
            <circle
              cx={bone.x1}
              cy={bone.y1 + 42 + (i === 1 ? flex * 0.4 : 0)}
              r={i === 1 ? 11 : 8}
              fill={i === 1 ? accent : secondary}
              stroke="#FFFFFF"
              strokeWidth="2.5"
            />
          </g>
        ))}
        {/* Active knuckle pop acoustic wave */}
        <circle
          cx="192"
          cy="90"
          r={(16 + ripple * 46).toFixed(1)}
          fill="none"
          stroke={accent}
          strokeWidth="4"
          opacity={(1 - ripple) * 0.85}
        />
        <circle
          cx="192"
          cy="90"
          r={(10 + ((ripple + 0.5) % 1) * 40).toFixed(1)}
          fill="none"
          stroke={secondary}
          strokeWidth="3"
          opacity={(1 - ((ripple + 0.5) % 1)) * 0.72}
        />
        {/* Left-hand label pill */}
        <rect x="276" y="102" width="96" height="36" rx="18" fill={accent} />
        <text x="324" y="126" textAnchor="middle" fill="#FFFFFF" fontSize="16" fontWeight="900">LEFT</text>
      </g>
    </svg>
  );
};

// 52) Sinovyal Sıvı & Gaz Kabarcığı (Microscopic Joint Fluid & Nitrogen Gas Cavitation)
const SynovialBubblesSvg = ({ frame, fps, accent = '#06B6D4', secondary = '#F59E0B' }) => {
  const t = frame / Math.max(1, fps);
  const pop = spring({ frame, fps, config: { damping: 13, stiffness: 145 } });
  const pullGap = 10 + Math.sin(t * 3.0) * 9;
  const burstPhase = (t * 1.2) % 1;

  return (
    <svg viewBox="20 10 380 260" width="100%" height="100%">
      <g transform={`translate(210 140) scale(${(0.86 + 0.14 * pop).toFixed(3)}) translate(-210 -140)`}>
        {/* Translucent joint capsule filled with synovial fluid */}
        <ellipse cx="210" cy="140" rx="142" ry="102" fill={accent} opacity="0.16" stroke={accent} strokeWidth="4" strokeDasharray="10 8" />
        {/* Upper bone head (smooth cartilage cap — not grinding!) */}
        <g transform={`translate(0, ${(-pullGap).toFixed(1)})`}>
          <path d="M 164 26 L 256 26 L 252 84 C 248 106 172 106 168 84 Z" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="4" />
          <path d="M 168 84 C 174 108 246 108 252 84" fill="none" stroke={accent} strokeWidth="7" strokeLinecap="round" />
        </g>
        {/* Lower bone head */}
        <g transform={`translate(0, ${pullGap.toFixed(1)})`}>
          <path d="M 164 254 L 256 254 L 252 196 C 248 174 172 174 168 196 Z" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="4" />
          <path d="M 168 196 C 174 172 246 172 252 196" fill="none" stroke={accent} strokeWidth="7" strokeLinecap="round" />
        </g>
        {/* Synovial fluid pool + expanding & popping gas bubbles */}
        <ellipse cx="210" cy="140" rx="76" ry="30" fill={accent} opacity="0.34" />
        {[
          { cx: 176, cy: 136, r: 9 + Math.sin(t * 5) * 2.5 },
          { cx: 210, cy: 140, r: 12 + burstPhase * 11 },
          { cx: 244, cy: 142, r: 8 + Math.cos(t * 4.5) * 2.5 },
          { cx: 196, cy: 128, r: 5.5 },
          { cx: 228, cy: 150, r: 6 }
        ].map((b, i) => (
          <g key={i}>
            <circle
              cx={b.cx}
              cy={b.cy}
              r={b.r.toFixed(1)}
              fill={i === 1 ? secondary : '#E0F2FE'}
              fillOpacity={i === 1 ? (0.85 - burstPhase * 0.45) : 0.78}
              stroke="#FFFFFF"
              strokeWidth="2.5"
            />
            <circle cx={b.cx - b.r * 0.3} cy={b.cy - b.r * 0.3} r={Math.max(2, b.r * 0.22)} fill="#FFFFFF" opacity="0.9" />
          </g>
        ))}
        {/* Crisp cavitation pop shockwave */}
        <circle
          cx="210"
          cy="140"
          r={(16 + burstPhase * 56).toFixed(1)}
          fill="none"
          stroke={secondary}
          strokeWidth="4.5"
          opacity={(1 - burstPhase) * 0.9}
        />
      </g>
    </svg>
  );
};

// 53) Sol vs Sağ El Röntgen Karşılaştırması (Side-by-Side Clinical X-Ray Comparison)
const XrayCompareSvg = ({ frame, fps, accent = '#38BDF8', secondary = '#10B981' }) => {
  const t = frame / Math.max(1, fps);
  const pop = spring({ frame, fps, config: { damping: 13, stiffness: 140 } });
  const scanY = 50 + ((t * 95) % 168);

  return (
    <svg viewBox="16 10 388 260" width="100%" height="100%">
      <g transform={`translate(210 140) scale(${(0.88 + 0.12 * pop).toFixed(3)}) translate(-210 -140)`}>
        {/* Left X-ray film */}
        <rect x="28" y="28" width="156" height="218" rx="22" fill="#0B132B" stroke={accent} strokeWidth="4.5" />
        {/* Right X-ray film */}
        <rect x="236" y="28" width="156" height="218" rx="22" fill="#0B132B" stroke={secondary} strokeWidth="4.5" />
        {/* Radiograph hand skeletons inside both films */}
        {[106, 314].map((cx, idx) => (
          <g key={idx}>
            {[-28, -10, 10, 28].map((dx, fIdx) => (
              <g key={fIdx}>
                <line x1={cx + dx} y1={74 + Math.abs(dx) * 0.5} x2={cx + dx * 0.78} y2="168" stroke="#E0F2FE" strokeWidth="7" strokeLinecap="round" opacity="0.88" />
                <circle cx={cx + dx * 0.9} cy={112 + Math.abs(dx) * 0.35} r="5.5" fill={idx === 0 ? accent : secondary} />
              </g>
            ))}
            <rect x={cx - 32} y="166" width="64" height="36" rx="14" fill="rgba(224,242,254,0.22)" stroke="#E0F2FE" strokeWidth="3" />
            <text x={cx} y="232" textAnchor="middle" fill={idx === 0 ? accent : secondary} fontSize="18" fontWeight="900">
              {idx === 0 ? 'LEFT' : 'RIGHT'}
            </text>
          </g>
        ))}
        {/* Live radiograph scan beam across both panels */}
        <line x1="36" y1={scanY.toFixed(1)} x2="176" y2={scanY.toFixed(1)} stroke={accent} strokeWidth="3.5" opacity="0.85" />
        <line x1="244" y1={scanY.toFixed(1)} x2="384" y2={scanY.toFixed(1)} stroke={secondary} strokeWidth="3.5" opacity="0.85" />
        {/* Equal / identical clinical match badge in center */}
        <circle cx="210" cy="138" r="28" fill={secondary} stroke="#FFFFFF" strokeWidth="4" />
        <line x1="197" y1="132" x2="223" y2="132" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" />
        <line x1="197" y1="145" x2="223" y2="145" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" />
      </g>
    </svg>
  );
};

// 54) Klinik Araştırma / Tıbbi Kanıt (Clinical Medical Study & Verified Research)
const ClinicalStudySvg = ({ frame, fps, accent = '#10B981', secondary = '#F59E0B' }) => {
  const t = frame / Math.max(1, fps);
  const pop = spring({ frame, fps, config: { damping: 13, stiffness: 145 } });
  const checkGrow = spring({ frame: Math.max(0, frame - 8), fps, config: { damping: 12, stiffness: 170 } });

  return (
    <svg viewBox="20 10 380 260" width="100%" height="100%">
      <g transform={`translate(210 140) scale(${(0.86 + 0.14 * pop).toFixed(3)}) translate(-210 -140)`}>
        {/* Clipboard / clinical dossier */}
        <rect x="92" y="26" width="212" height="228" rx="24" fill="#FFFFFF" stroke={accent} strokeWidth="5" />
        <rect x="152" y="16" width="92" height="24" rx="12" fill={accent} />
        {/* Medical cross badge */}
        <rect x="116" y="56" width="44" height="44" rx="12" fill={accent} opacity="0.18" />
        <rect x="133" y="64" width="10" height="28" rx="4" fill={accent} />
        <rect x="124" y="73" width="28" height="10" rx="4" fill={accent} />
        {/* Clinical chart lines */}
        <rect x="174" y="62" width="104" height="12" rx="6" fill="#0F172A" opacity="0.82" />
        <rect x="174" y="84" width="76" height="10" rx="5" fill="#64748B" opacity="0.55" />
        {/* Animated study result bars */}
        {[
          { y: 126, w: 152, c: accent },
          { y: 156, w: 148, c: accent },
          { y: 186, w: 150, c: secondary }
        ].map((bar, i) => (
          <g key={i}>
            <rect x="116" y={bar.y} width="164" height="16" rx="8" fill="#E2E8F0" />
            <rect
              x="116"
              y={bar.y}
              width={(bar.w * Math.min(1, 0.35 + pop * 0.65 + Math.sin(t * 2.5 + i) * 0.03)).toFixed(1)}
              height="16"
              rx="8"
              fill={bar.c}
            />
          </g>
        ))}
        {/* Verified clinical seal */}
        <g transform={`translate(298 186) scale(${(0.5 + 0.5 * checkGrow).toFixed(3)}) translate(-298 -186)`}>
          <circle cx="298" cy="186" r="44" fill={accent} stroke="#FFFFFF" strokeWidth="5" />
          <path d="M 278 186 L 292 200 L 320 170" fill="none" stroke="#FFFFFF" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      </g>
    </svg>
  );
};

// 55) Uzun Süreli Deney Takvimi (Multi-Year Experiment Calendar / Decade Timeline)
const CalendarYearsSvg = ({ frame, fps, accent = '#D97706', secondary = '#0EA5E9', statNumber = null }) => {
  const t = frame / Math.max(1, fps);
  const pop = spring({ frame, fps, config: { damping: 13, stiffness: 145 } });
  const explicitNum = Number(statNumber);
  const hasExplicitNum = Number.isFinite(explicitNum) && explicitNum > 0;
  const flipLift = Math.sin(t * 4.0) * 4;
  const pulseDot = 0.72 + Math.sin(t * 5) * 0.28;

  return (
    <svg viewBox="20 10 380 260" width="100%" height="100%">
      <g transform={`translate(210 140) scale(${(0.86 + 0.14 * pop).toFixed(3)}) translate(-210 -140)`}>
        {/* Calendar stack shadow */}
        <rect x="108" y="42" width="212" height="196" rx="28" fill={secondary} opacity="0.22" />
        {/* Main calendar body */}
        <rect x="96" y="34" width="212" height="196" rx="28" fill="#FFFFFF" stroke={accent} strokeWidth="5" />
        {/* Top header bar */}
        <path d="M 96 62 C 96 46 108 34 124 34 L 280 34 C 296 34 308 46 308 62 L 308 86 L 96 86 Z" fill={accent} />
        {/* Ring binders */}
        {[142, 202, 262].map((rx) => (
          <rect key={rx} x={rx - 7} y="18" width="14" height="32" rx="7" fill="#0F172A" stroke="#FFFFFF" strokeWidth="3" />
        ))}
        {/* Kesin konuşulan yıl sayısı varsa doğrudan doğru sayıyı göster (21 gibi yanlış ara sayı ASLA gösterme);
            yoksa animasyonlu takvim kareleri + onay işareti göster */}
        <g transform={`translate(0, ${flipLift.toFixed(1)})`}>
          {hasExplicitNum ? (
            <>
              <text x="202" y="168" textAnchor="middle" fill="#0F172A" fontSize="82" fontWeight="900" fontFamily="Inter, Arial, sans-serif">
                {Math.round(explicitNum)}
              </text>
              <text x="202" y="206" textAnchor="middle" fill={accent} fontSize="22" fontWeight="900" letterSpacing="4">
                YEARS
              </text>
            </>
          ) : (
            <>
              {[0, 1, 2].map((row) => (
                [0, 1, 2, 3].map((col) => {
                  const idx = row * 4 + col;
                  const active = idx <= Math.floor(((t * 4) % 12));
                  return (
                    <rect
                      key={`${row}-${col}`}
                      x={122 + col * 42}
                      y={104 + row * 36}
                      width="30"
                      height="24"
                      rx="7"
                      fill={active ? accent : '#E2E8F0'}
                      opacity={active ? pulseDot : 0.85}
                    />
                  );
                })
              ))}
            </>
          )}
        </g>
        {/* Decade progress clock around right corner */}
        <circle cx="316" cy="112" r="24" fill={secondary} stroke="#FFFFFF" strokeWidth="4" />
        <line x1="316" y1="112" x2="316" y2="96" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" />
        <line x1="316" y1="112" x2={(316 + Math.cos(t * 3) * 13).toFixed(1)} y2={(112 + Math.sin(t * 3) * 13).toFixed(1)} stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" />
      </g>
    </svg>
  );
};

// 56) Yüzen Japon Balığı (Goldfish Swimming in Water with Rising Bubbles)
const GoldfishSwimSvg = ({ frame, fps, accent = '#F97316', secondary = '#0EA5E9' }) => {
  const t = frame / Math.max(1, fps);
  const pop = spring({ frame, fps, config: { damping: 13, stiffness: 150 } });
  const swimX = Math.sin(t * 2.2) * 14;
  const swimY = Math.cos(t * 2.8) * 9;
  const tailWag = Math.sin(t * 7.5) * 14;

  return (
    <svg viewBox="16 10 388 260" width="100%" height="100%">
      {/* Clean water halo */}
      <ellipse cx="210" cy="144" rx="168" ry="104" fill={secondary} opacity="0.16" />
      <path d={`M 36 ${212 + Math.sin(t * 2.5) * 5} Q 124 196 210 212 T 384 ${212 - Math.sin(t * 2.5) * 5}`} fill="none" stroke={secondary} strokeWidth="4" opacity="0.45" />
      {/* Animated goldfish */}
      <g transform={`translate(${(210 + swimX).toFixed(1)} ${(140 + swimY).toFixed(1)}) scale(${(0.86 + 0.14 * pop).toFixed(3)}) translate(-210 -140)`}>
        {/* Flowing fan tail */}
        <g transform={`rotate(${tailWag.toFixed(1)} 136 142)`}>
          <path d="M 136 142 C 98 106 72 86 64 114 C 76 130 82 140 82 142 C 82 144 76 156 64 172 C 74 198 100 178 136 142 Z" fill="#FB923C" stroke="#EA580C" strokeWidth="4" strokeLinejoin="round" />
        </g>
        {/* Dorsal fin */}
        <path d="M 176 96 C 194 64 236 66 250 96 Z" fill="#FDBA74" stroke="#EA580C" strokeWidth="3.5" strokeLinejoin="round" />
        {/* Lower fin */}
        <path d="M 192 178 C 204 202 228 202 238 178 Z" fill="#FDBA74" stroke="#EA580C" strokeWidth="3.5" strokeLinejoin="round" />
        {/* Plump goldfish body */}
        <ellipse cx="222" cy="140" rx="92" ry="52" fill="#F97316" stroke="#C2410C" strokeWidth="5" />
        {/* Belly shimmer */}
        <path d="M 164 156 Q 222 184 282 156" fill="none" stroke="#FEF3C7" strokeWidth="8" strokeLinecap="round" opacity="0.72" />
        {/* Gill curve */}
        <path d="M 262 114 Q 248 140 262 164" fill="none" stroke="#C2410C" strokeWidth="4.5" strokeLinecap="round" />
        {/* Expressive eye */}
        <circle cx="282" cy="128" r="13" fill="#FFFFFF" stroke="#0F172A" strokeWidth="3" />
        <circle cx="285" cy="128" r="6.5" fill="#0F172A" />
        <circle cx="288" cy="125" r="2.5" fill="#FFFFFF" />
      </g>
      {/* Rising air bubbles */}
      {[0, 1, 2, 3].map((b) => {
        const bx = 326 + (b % 2) * 20;
        const by = 148 - ((t * 52 + b * 34) % 120);
        return <circle key={b} cx={bx} cy={by.toFixed(1)} r={5 + (b % 3) * 2.5} fill="#E0F2FE" stroke={secondary} strokeWidth="2.5" opacity="0.88" />;
      })}
    </svg>
  );
};

// 57) Japon Balığı & Kaldıraç Deneyi (Goldfish Pushing Underwater Experimental Lever + Sound Cue)
const GoldfishLeverSvg = ({ frame, fps, accent = '#D97706', secondary = '#0EA5E9' }) => {
  const t = frame / Math.max(1, fps);
  const pop = spring({ frame, fps, config: { damping: 13, stiffness: 150 } });
  const pushCycle = Math.max(0, Math.sin(t * 3.0));
  const fishPushX = pushCycle * 22;
  const leverTilt = -18 + pushCycle * 34;
  const waveProg = (t * 1.4) % 1;

  return (
    <svg viewBox="16 10 388 260" width="100%" height="100%">
      <g transform={`translate(210 140) scale(${(0.88 + 0.12 * pop).toFixed(3)}) translate(-210 -140)`}>
        {/* Laboratory aquarium frame */}
        <rect x="28" y="30" width="364" height="218" rx="26" fill="#E0F2FE" fillOpacity="0.45" stroke={secondary} strokeWidth="5" />
        {/* Water surface wave */}
        <path d={`M 32 68 Q 120 ${58 + Math.sin(t * 3) * 5} 210 68 T 388 68`} fill="none" stroke={secondary} strokeWidth="4" opacity="0.7" />

        {/* Sound-wave cue speaker top-right */}
        <rect x="316" y="42" width="52" height="36" rx="10" fill="#0F172A" stroke={accent} strokeWidth="3.5" />
        {[0, 1, 2].map((w) => (
          <path
            key={w}
            d={`M ${308 - w * 14} ${50 - w * 4} Q ${296 - w * 14} 60 ${308 - w * 14} ${70 + w * 4}`}
            fill="none"
            stroke={accent}
            strokeWidth="4"
            strokeLinecap="round"
            opacity={Math.max(0.2, 1 - ((waveProg + w * 0.25) % 1))}
          />
        ))}

        {/* Underwater lever mechanism mounted on right wall */}
        <rect x="292" y="138" width="84" height="26" rx="12" fill="#334155" stroke="#0F172A" strokeWidth="3.5" />
        <g transform={`rotate(${leverTilt.toFixed(1)} 304 151)`}>
          <line x1="304" y1="151" x2="246" y2="118" stroke="#475569" strokeWidth="10" strokeLinecap="round" />
          <circle cx="244" cy="116" r="15" fill={pushCycle > 0.45 ? '#10B981' : accent} stroke="#FFFFFF" strokeWidth="3.5" />
        </g>
        {/* Food reward pellet dropping when lever pressed */}
        {pushCycle > 0.35 && (
          <circle cx="260" cy={(84 + pushCycle * 34).toFixed(1)} r="8" fill="#F59E0B" stroke="#FFFFFF" strokeWidth="2.5" />
        )}

        {/* Goldfish swimming right to press the lever */}
        <g transform={`translate(${fishPushX.toFixed(1)} 0)`}>
          <path d="M 104 148 C 74 120 56 108 52 130 C 62 142 66 148 66 148 C 66 148 62 156 52 168 C 58 190 76 176 104 148 Z" fill="#FB923C" stroke="#C2410C" strokeWidth="3.5" />
          <ellipse cx="164" cy="148" rx="64" ry="38" fill="#F97316" stroke="#C2410C" strokeWidth="4.5" />
          <path d="M 134 114 C 148 92 178 92 188 114 Z" fill="#FDBA74" stroke="#C2410C" strokeWidth="3" />
          <circle cx="204" cy="140" r="9.5" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.5" />
          <circle cx="206" cy="140" r="4.8" fill="#0F172A" />
        </g>

        {/* Crisp label at bottom */}
        <rect x="116" y="206" width="188" height="32" rx="16" fill="#0F172A" />
        <text x="210" y="228" textAnchor="middle" fill="#FFFFFF" fontSize="16" fontWeight="900" letterSpacing="1.5">LEVER + SOUND</text>
      </g>
    </svg>
  );
};

// 58) Küçük Fanus vs. Geniş Akvaryum (Cramped Small Fishbowl vs. Spacious Aquarium Tank)
const FishbowlVsTankSvg = ({ frame, fps, accent = '#D97706', secondary = '#0EA5E9' }) => {
  const t = frame / Math.max(1, fps);
  const pop = spring({ frame, fps, config: { damping: 13, stiffness: 145 } });
  const swim = Math.sin(t * 2.6) * 26;

  return (
    <svg viewBox="16 10 388 260" width="100%" height="100%">
      <g transform={`translate(210 140) scale(${(0.88 + 0.12 * pop).toFixed(3)}) translate(-210 -140)`}>
        {/* Left: Cramped small fishbowl */}
        <g>
          <circle cx="98" cy="148" r="62" fill="#E0F2FE" fillOpacity="0.6" stroke="#EF4444" strokeWidth="5" />
          <ellipse cx="98" cy="92" rx="34" ry="9" fill="#FFFFFF" stroke="#EF4444" strokeWidth="4" />
          <path d="M 46 150 Q 98 142 150 150 A 60 60 0 0 1 46 150 Z" fill={secondary} opacity="0.28" />
          {/* Cramped tiny fish */}
          <ellipse cx="102" cy="154" rx="22" ry="13" fill="#F97316" stroke="#C2410C" strokeWidth="3" />
          <polygon points="78,154 64,144 64,164" fill="#FB923C" />
          <circle cx="114" cy="151" r="3.5" fill="#0F172A" />
          {/* Red X badge */}
          <circle cx="144" cy="96" r="18" fill="#EF4444" stroke="#FFFFFF" strokeWidth="3.5" />
          <line x1="136" y1="88" x2="152" y2="104" stroke="#FFFFFF" strokeWidth="4.5" strokeLinecap="round" />
          <line x1="152" y1="88" x2="136" y2="104" stroke="#FFFFFF" strokeWidth="4.5" strokeLinecap="round" />
          <text x="98" y="236" textAnchor="middle" fill="#EF4444" fontSize="18" fontWeight="900">BOWL</text>
        </g>

        {/* Right: Wide spacious aquarium tank */}
        <g>
          <rect x="190" y="76" width="200" height="134" rx="20" fill="#E0F2FE" fillOpacity="0.65" stroke="#10B981" strokeWidth="5" />
          {/* Aquatic plants */}
          <path d="M 218 206 Q 210 172 224 148" fill="none" stroke="#10B981" strokeWidth="7" strokeLinecap="round" />
          <path d="M 232 206 Q 242 178 234 158" fill="none" stroke="#059669" strokeWidth="6" strokeLinecap="round" />
          <path d="M 358 206 Q 366 174 352 150" fill="none" stroke="#10B981" strokeWidth="7" strokeLinecap="round" />
          {/* Freely swimming happy goldfish */}
          <g transform={`translate(${swim.toFixed(1)} ${(Math.cos(t * 3) * 6).toFixed(1)})`}>
            <polygon points="262,138 242,124 242,152" fill="#FB923C" />
            <ellipse cx="290" cy="138" rx="30" ry="18" fill="#F97316" stroke="#C2410C" strokeWidth="3.5" />
            <circle cx="308" cy="134" r="4.5" fill="#FFFFFF" />
            <circle cx="309" cy="134" r="2.3" fill="#0F172A" />
          </g>
          {/* Green checkmark badge */}
          <circle cx="378" cy="84" r="18" fill="#10B981" stroke="#FFFFFF" strokeWidth="3.5" />
          <path d="M 369 84 L 376 91 L 388 77" fill="none" stroke="#FFFFFF" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
          <text x="290" y="236" textAnchor="middle" fill="#10B981" fontSize="18" fontWeight="900">WIDE TANK</text>
        </g>
      </g>
    </svg>
  );
};

// 59) Aylık Takvim Zaman Çizelgesi (Multi-Month Calendar Timeline — e.g. 5 Months of Memory)
const CalendarTimelineSvg = ({ frame, fps, accent = '#D97706', secondary = '#0EA5E9', statNumber = null }) => {
  const t = frame / Math.max(1, fps);
  const pop = spring({ frame, fps, config: { damping: 13, stiffness: 145 } });
  const months = [1, 2, 3, 4, 5];
  const progress = Math.min(1, pop * 0.92 + Math.sin(t * 2) * 0.04);
  const explicitNum = Number(statNumber);
  const badgeText = (Number.isFinite(explicitNum) && explicitNum >= 2 && explicitNum <= 24)
    ? `${Math.round(explicitNum)} MONTHS`
    : 'MONTHS';

  return (
    <svg viewBox="16 10 388 260" width="100%" height="100%">
      <g transform={`translate(210 140) scale(${(0.88 + 0.12 * pop).toFixed(3)}) translate(-210 -140)`}>
        {/* Timeline track */}
        <rect x="40" y="132" width="340" height="14" rx="7" fill="#E2E8F0" />
        <rect x="40" y="132" width={(340 * progress).toFixed(1)} height="14" rx="7" fill={accent} />
        {/* 5 Calendar page nodes along the timeline */}
        {months.map((m, idx) => {
          const cx = 62 + idx * 74;
          const active = progress >= idx / 4.5;
          return (
            <g key={m} transform={`translate(0, ${(active ? -6 : 0).toFixed(1)})`}>
              <rect x={cx - 26} y="66" width="52" height="56" rx="12" fill="#FFFFFF" stroke={active ? accent : '#94A3B8'} strokeWidth="4" />
              <rect x={cx - 26} y="66" width="52" height="18" rx="8" fill={active ? accent : '#94A3B8'} />
              <text x={cx} y="109" textAnchor="middle" fill="#0F172A" fontSize="24" fontWeight="900">{`M${m}`}</text>
              <circle cx={cx} cy="139" r="10" fill={active ? secondary : '#CBD5E1'} stroke="#FFFFFF" strokeWidth="3" />
            </g>
          );
        })}
        {/* Clean bottom summary pill */}
        <rect x="112" y="176" width="196" height="46" rx="23" fill={accent} />
        <text x="210" y="206" textAnchor="middle" fill="#FFFFFF" fontSize="22" fontWeight="900" letterSpacing="2">{badgeText}</text>
      </g>
    </svg>
  );
};

// 60) Üzeri Çizili 3 Saniye Sayacı (Crossed-Out 3-Second Myth Timer)
const CrossedTimerSvg = ({ frame, fps, accent = '#D97706', secondary = '#EF4444', statNumber = null }) => {
  const t = frame / Math.max(1, fps);
  const pop = spring({ frame, fps, config: { damping: 13, stiffness: 155 } });
  const slashProg = spring({ frame: Math.max(0, frame - 8), fps, config: { damping: 14, stiffness: 175 } });
  const secVal = (Number.isFinite(Number(statNumber)) && Number(statNumber) > 0 && Number(statNumber) <= 30)
    ? Math.round(Number(statNumber))
    : 3;

  return (
    <svg viewBox="16 10 388 260" width="100%" height="100%">
      <g transform={`translate(210 140) scale(${(0.86 + 0.14 * pop).toFixed(3)}) translate(-210 -140)`}>
        {/* Stopwatch crown */}
        <rect x="188" y="18" width="44" height="18" rx="8" fill="#0F172A" />
        <rect x="203" y="34" width="14" height="14" fill="#475569" />
        {/* Stopwatch dial */}
        <circle cx="210" cy="144" r="96" fill="#FFFFFF" stroke="#0F172A" strokeWidth="7" />
        <circle cx="210" cy="144" r="80" fill="none" stroke={accent} strokeWidth="5" strokeDasharray="12 10" transform={`rotate(${(t * 28).toFixed(1)} 210 144)`} />
        {/* Exact seconds text (e.g. 3 SEC) */}
        <text x="210" y="156" textAnchor="middle" fill="#0F172A" fontSize="66" fontWeight="900">{secVal}</text>
        <text x="210" y="190" textAnchor="middle" fill="#64748B" fontSize="22" fontWeight="900" letterSpacing="3">SEC</text>
        {/* Bold animated red cross-out slash debunking the timer */}
        <line
          x1="120"
          y1="62"
          x2={(120 + 180 * slashProg).toFixed(1)}
          y2={(62 + 166 * slashProg).toFixed(1)}
          stroke="#EF4444"
          strokeWidth="14"
          strokeLinecap="round"
        />
        <line
          x1="300"
          y1="62"
          x2={(300 - 180 * slashProg).toFixed(1)}
          y2={(62 + 166 * slashProg).toFixed(1)}
          stroke="#EF4444"
          strokeWidth="14"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
};

// Yardımcı: SVG kart içindeki etiketleri asla taşmadan, kırpılmadan ve ham virgül/bağlaç parçası basmadan 1-3 satıra dengeli böler
const wrapSvgLabelLines = (raw, maxCharsPerLine = 15, maxLines = 3) => {
  let clean = String(raw || '')
    .replace(/[_]+/g, ' ')
    .replace(/[,;:]+/g, ' ')
    .replace(/^(?:and\s+finally\s+to|then\s+to|and\s+then|yet\s+centuries\s+ago|was\s+used\s+as\s+an?)\s+/i, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!clean) return ['SCENE'];
  // Uzun 48 karakterlik slug sonundaki yarım kalmış 1-2 harflik kuyruğu ("... smile sy") temizle
  const rawWords = clean.split(' ').filter(Boolean);
  if (rawWords.length >= 4 && rawWords[rawWords.length - 1].length <= 2 && !/^(to|vs|in|of|at|on|by|or|is|no|go|up)$/i.test(rawWords[rawWords.length - 1])) {
    rawWords.pop();
  }
  const filtered = rawWords.length > 3
    ? rawWords.filter((w, i) => !(i === 0 && /^(a|an|the|and|then|to|yet|but)$/i.test(w)))
    : rawWords;
  const words = (filtered.length ? filtered : rawWords).slice(0, 5);
  const lines = [];
  let cur = '';
  for (const w of words) {
    const up = w.toUpperCase();
    if (!cur) {
      cur = up;
    } else if ((cur.length + 1 + up.length) <= maxCharsPerLine) {
      cur = `${cur} ${up}`;
    } else {
      lines.push(cur);
      cur = up;
      if (lines.length >= maxLines - 1) break;
    }
  }
  if (cur && lines.length < maxLines) lines.push(cur);
  return lines.length ? lines : ['SCENE'];
};

const fitSvgTextPx = (lines, maxWidthPx = 280, maxPx = 30, minPx = 15) => {
  const longest = (Array.isArray(lines) ? lines : [String(lines || '')]).reduce((m, s) => Math.max(m, String(s || '').length), 1);
  const byWidth = Math.floor(maxWidthPx / Math.max(4, longest * 0.68));
  const byCount = Array.isArray(lines) && lines.length >= 3 ? Math.min(maxPx, 22) : maxPx;
  return Math.max(minPx, Math.min(byCount, byWidth));
};

// 61) Keskin Hançer ↔ Sıcak Gülümseme Karşıtlığı (konuşma sırasıyla ve contrastFrame ile tam senkronize)
const DaggerToSmileSvg = ({ frame, fps, accent = '#F97316', secondary = '#F59E0B', spokenLine = '', durationInFrames = 120, contrastFrame = null }) => {
  const t = frame / Math.max(1, fps);
  const pop = spring({ frame, fps, config: { damping: 13, stiffness: 150 } });
  const low = String(spokenLine || '').toLowerCase();
  const politeIdx = low.search(/\b(polite|smile|warm|pleasant|compliment)\b/);
  const insultIdx = low.search(/\b(insult|dagger|sharp|harsh)\b/);
  const politeFirst = politeIdx >= 0 && (insultIdx < 0 || politeIdx < insultIdx);
  const halfPoint = (Number.isFinite(Number(contrastFrame)) && Number(contrastFrame) >= 12)
    ? Math.round(Number(contrastFrame))
    : Math.max(24, Math.round((Number(durationInFrames) || 120) * 0.46));
  const secondPhasePop = spring({ frame: Math.max(0, frame - halfPoint), fps, config: { damping: 14, stiffness: 155 } });
  const arrowPop = politeFirst
    ? spring({ frame: Math.max(0, frame - Math.round(halfPoint * 0.72)), fps, config: { damping: 14, stiffness: 165 } })
    : spring({ frame: Math.max(0, frame - 6), fps, config: { damping: 14, stiffness: 165 } });
  const glow = 0.90 + Math.sin(t * 3.2) * 0.08;

  const renderDaggerCard = (x, active) => (
    <g opacity={active ? 1 : 0.72}>
      <rect x={x} y="34" width="146" height="192" rx="26" fill="#FEF2F2" stroke="#EF4444" strokeWidth={active ? '5.5' : '3.5'} />
      <g transform={`translate(${x + 73} 116) rotate(${(-24 + Math.sin(t * 2.5) * 3).toFixed(1)}) translate(${-(x + 73)} -116)`}>
        <polygon points={`${x + 73},52 ${x + 90},124 ${x + 73},136 ${x + 56},124`} fill="#334155" stroke="#0F172A" strokeWidth="3.5" strokeLinejoin="round" />
        <line x1={x + 73} y1="58" x2={x + 73} y2="128" stroke="#CBD5E1" strokeWidth="2.5" />
        <rect x={x + 50} y="128" width="46" height="11" rx="5" fill="#EF4444" stroke="#0F172A" strokeWidth="2.5" />
        <rect x={x + 67} y="139" width="12" height="24" rx="5" fill="#475569" stroke="#0F172A" strokeWidth="2.5" />
        <circle cx={x + 73} cy="166" r="7" fill="#EF4444" stroke="#0F172A" strokeWidth="2.5" />
      </g>
      <text x={x + 73} y="206" textAnchor="middle" fill="#DC2626" fontSize="18" fontWeight="900" letterSpacing="1.2">INSULT</text>
    </g>
  );

  const renderSmileCard = (x, active) => (
    <g opacity={active ? 1 : 0.78}>
      <rect x={x} y="34" width="146" height="192" rx="26" fill="#FFF7ED" stroke={accent} strokeWidth={active ? '5.5' : '3.5'} />
      <g transform={`translate(${x + 73} 116) scale(${(active ? glow : 0.94).toFixed(3)}) translate(${-(x + 73)} -116)`}>
        <circle cx={x + 73} cy="116" r="46" fill={secondary} stroke={accent} strokeWidth="4.5" />
        <circle cx={x + 57} cy="105" r="5.5" fill="#18181B" />
        <circle cx={x + 89} cy="105" r="5.5" fill="#18181B" />
        <path d={`M ${x + 51} 124 Q ${x + 73} 148 ${x + 95} 124`} fill="none" stroke="#18181B" strokeWidth="6" strokeLinecap="round" />
        <circle cx={x + 44} cy="120" r="6" fill="#FB7185" opacity="0.45" />
        <circle cx={x + 102} cy="120" r="6" fill="#FB7185" opacity="0.45" />
      </g>
      <text x={x + 73} y="206" textAnchor="middle" fill="#EA580C" fontSize="18" fontWeight="900" letterSpacing="1.2">POLITE</text>
    </g>
  );

  const inSecondPhase = frame >= halfPoint - 6;

  return (
    <svg viewBox="14 10 392 260" width="100%" height="100%">
      <g transform={`translate(210 140) scale(${(0.88 + 0.12 * pop).toFixed(3)}) translate(-210 -140)`}>
        {politeFirst ? (
          <>
            {renderSmileCard(24, !inSecondPhase)}
            <g opacity={Math.min(1, arrowPop * 1.2)}>
              <circle cx="210" cy="130" r="24" fill={accent} opacity="0.16" />
              <line x1="184" y1="130" x2={(184 + 48 * arrowPop).toFixed(1)} y2="130" stroke={accent} strokeWidth="7" strokeLinecap="round" />
              <polyline points="218,116 234,130 218,144" fill="none" stroke={accent} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
            </g>
            <g transform={`translate(323 130) scale(${(0.88 + 0.12 * secondPhasePop).toFixed(3)}) translate(-323 -130)`}>
              {renderDaggerCard(250, inSecondPhase)}
            </g>
          </>
        ) : (
          <>
            {renderDaggerCard(24, !inSecondPhase)}
            <g opacity={Math.min(1, arrowPop * 1.2)}>
              <circle cx="210" cy="130" r="24" fill={accent} opacity="0.16" />
              <line x1="184" y1="130" x2={(184 + 48 * arrowPop).toFixed(1)} y2="130" stroke={accent} strokeWidth="7" strokeLinecap="round" />
              <polyline points="218,116 234,130 218,144" fill="none" stroke={accent} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
            </g>
            {renderSmileCard(250, inSecondPhase)}
          </>
        )}
      </g>
    </svg>
  );
};

// 62) Sıcak Gülümseme İkonu (Modern Polite Smile)
const SmileEmblemSvg = ({ frame, fps, accent = '#F97316', secondary = '#F59E0B' }) => {
  const t = frame / Math.max(1, fps);
  const pop = spring({ frame, fps, config: { damping: 13, stiffness: 155 } });
  const bob = Math.sin(t * 2.8) * 4;
  return (
    <svg viewBox="20 10 380 260" width="100%" height="100%">
      <g transform={`translate(210 ${(140 + bob).toFixed(1)}) scale(${(0.86 + 0.14 * pop).toFixed(3)}) translate(-210 -140)`}>
        <circle cx="210" cy="140" r="102" fill={accent} opacity="0.14" />
        <circle cx="210" cy="140" r="78" fill="#FEF3C7" stroke={accent} strokeWidth="6" />
        <circle cx="182" cy="124" r="9" fill="#18181B" />
        <circle cx="238" cy="124" r="9" fill="#18181B" />
        <path d="M 172 152 Q 210 192 248 152" fill="none" stroke="#18181B" strokeWidth="8.5" strokeLinecap="round" />
        <circle cx="160" cy="146" r="10" fill="#FB7185" opacity="0.42" />
        <circle cx="260" cy="146" r="10" fill="#FB7185" opacity="0.42" />
      </g>
    </svg>
  );
};

// 63) Keskin Hakaret / Hançer Simgesi (Sharp Historical Insult Dagger)
const DaggerInsultSvg = ({ frame, fps, accent = '#EF4444', secondary = '#334155' }) => {
  const t = frame / Math.max(1, fps);
  const pop = spring({ frame, fps, config: { damping: 13, stiffness: 160 } });
  const tilt = -20 + Math.sin(t * 3.0) * 4;
  return (
    <svg viewBox="20 10 380 260" width="100%" height="100%">
      <g transform={`translate(210 140) scale(${(0.86 + 0.14 * pop).toFixed(3)}) rotate(${tilt.toFixed(1)}) translate(-210 -140)`}>
        <circle cx="210" cy="140" r="98" fill="#EF4444" opacity="0.13" />
        <polygon points="210,32 238,154 210,172 182,154" fill={secondary} stroke="#0F172A" strokeWidth="5" strokeLinejoin="round" />
        <line x1="210" y1="42" x2="210" y2="162" stroke="#E2E8F0" strokeWidth="4" />
        <rect x="166" y="160" width="88" height="18" rx="9" fill={accent} stroke="#0F172A" strokeWidth="4" />
        <rect x="198" y="178" width="24" height="44" rx="8" fill="#475569" stroke="#0F172A" strokeWidth="4" />
        <circle cx="210" cy="226" r="12" fill={accent} stroke="#0F172A" strokeWidth="4" />
      </g>
    </svg>
  );
};

// 64) Latince Parşömen & Etimoloji Kökü (Latin Scroll Etymology: e.g. nescius -> ignorant)
const LatinScrollEtymologySvg = ({ frame, fps, accent = '#F97316', secondary = '#D97706', bodyText = '', spokenLine = '' }) => {
  const t = frame / Math.max(1, fps);
  const pop = spring({ frame, fps, config: { damping: 14, stiffness: 145 } });
  const unroll = spring({ frame: Math.max(0, frame - 4), fps, config: { damping: 15, stiffness: 130 } });

  const combined = `${bodyText || ''} ${spokenLine || ''}`;
  let rootWord = 'LATIN ROOT';
  let meaningWord = 'ORIGIN';
  const arrowMatch = combined.match(/([A-Za-zÀ-ÿ-]{3,16})\s*(?:->|→)\s*([A-Za-zÀ-ÿ-]{3,16})/);
  const latinMeaningMatch = combined.match(/latin\s+([a-z]{3,16})[,\s]+meaning\s+([a-z]{3,16})/i);
  if (arrowMatch) {
    rootWord = arrowMatch[1].toUpperCase();
    meaningWord = arrowMatch[2].toUpperCase();
  } else if (latinMeaningMatch) {
    rootWord = latinMeaningMatch[1].toUpperCase();
    meaningWord = latinMeaningMatch[2].toUpperCase();
  }
  const rootSize = fitSvgTextPx([rootWord], 220, 32, 18);
  const meanSize = fitSvgTextPx([meaningWord], 220, 28, 17);

  return (
    <svg viewBox="16 10 388 260" width="100%" height="100%">
      <g transform={`translate(210 140) scale(${(0.88 + 0.12 * pop).toFixed(3)}) translate(-210 -140)`}>
        {/* Parchment body */}
        <rect
          x="68"
          y="46"
          width="284"
          height={(168 * Math.max(0.35, unroll)).toFixed(1)}
          rx="16"
          fill="#FEF3C7"
          stroke={secondary}
          strokeWidth="5"
        />
        {/* Top wooden scroll roller */}
        <rect x="46" y="34" width="328" height="24" rx="12" fill={secondary} stroke="#78350F" strokeWidth="3.5" />
        <circle cx="48" cy="46" r="10" fill="#B45309" stroke="#78350F" strokeWidth="3" />
        <circle cx="372" cy="46" r="10" fill="#B45309" stroke="#78350F" strokeWidth="3" />
        {/* Bottom wooden scroll roller */}
        <g transform={`translate(0, ${((1 - unroll) * -90).toFixed(1)})`}>
          <rect x="46" y="202" width="328" height="24" rx="12" fill={secondary} stroke="#78350F" strokeWidth="3.5" />
          <circle cx="48" cy="214" r="10" fill="#B45309" stroke="#78350F" strokeWidth="3" />
          <circle cx="372" cy="214" r="10" fill="#B45309" stroke="#78350F" strokeWidth="3" />
        </g>

        {/* Etymology text strictly fitted inside parchment */}
        <g opacity={Math.min(1, unroll * 1.15)}>
          <text x="210" y="90" textAnchor="middle" fill="#92400E" fontSize="15" fontWeight="900" letterSpacing="3">LATIN</text>
          <text x="210" y="126" textAnchor="middle" fill="#18181B" fontSize={rootSize} fontWeight="900" letterSpacing="1.5">
            {rootWord}
          </text>
          {/* Downward meaning arrow */}
          <line x1="210" y1="136" x2="210" y2="156" stroke={accent} strokeWidth="5" strokeLinecap="round" />
          <polyline points="200,148 210,159 220,148" fill="none" stroke={accent} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="106" y="164" width="208" height="32" rx="16" fill={accent} />
          <text x="210" y="186" textAnchor="middle" fill="#FFFFFF" fontSize={meanSize - 6} fontWeight="900" letterSpacing="1.4">
            {meaningWord}
          </text>
        </g>
        {/* Subtle quill shimmer on right */}
        <path
          d={`M 332 ${86 + Math.sin(t * 2.4) * 3} Q 354 58 370 46 Q 360 82 336 102 Z`}
          fill={accent}
          opacity="0.85"
        />
      </g>
    </svg>
  );
};

// 65) Anlam Evrimi Zaman Çizelgesi (tekil diyagram; aktif vuruşa göre adımları sırayla aydınlatır)
const SemanticEvolutionPathSvg = ({ frame, fps, accent = '#F97316', secondary = '#F59E0B', highlightWords = [], spokenLine = '', activeStageIndex = null, triggerPhrase = '' }) => {
  const t = frame / Math.max(1, fps);
  const pop = spring({ frame, fps, config: { damping: 14, stiffness: 150 } });
  const rawSteps = (Array.isArray(highlightWords) && highlightWords.length >= 2)
    ? highlightWords.slice(0, 4).map((w) => String(w || '').replace(/[^A-Za-zÀ-ÿ0-9 -]/g, '').trim().toUpperCase()).filter(Boolean)
    : [];
  let steps = rawSteps.length >= 2 ? rawSteps : [];
  if (steps.length < 2) {
    const low = String(spokenLine || '').toLowerCase();
    if (/foolish/.test(low) && /refined/.test(low)) {
      steps = ['FOOLISH', 'FUSSY', 'PRECISE', 'REFINED'];
    } else {
      steps = ['ORIGIN', 'SHIFT', 'TODAY'];
    }
  }
  const n = steps.length;
  const normTrig = String(triggerPhrase || '').toLowerCase();
  const matchedStepIdx = normTrig
    ? steps.findIndex((st) => normTrig.includes(st.toLowerCase()))
    : -1;
  const activeStep = matchedStepIdx >= 0
    ? matchedStepIdx
    : (Number.isFinite(Number(activeStageIndex)) && activeStageIndex !== null)
      ? Math.max(0, Math.min(n - 1, Number(activeStageIndex)))
      : Math.min(n - 1, Math.floor((t * 0.9) % n));

  return (
    <svg viewBox="14 10 392 260" width="100%" height="100%">
      <g transform={`translate(210 140) scale(${(0.88 + 0.12 * pop).toFixed(3)}) translate(-210 -140)`}>
        {/* Rising semantic evolution curve */}
        <path
          d="M 48 206 C 126 196, 174 148, 224 126 C 274 104, 316 82, 372 62"
          fill="none"
          stroke={accent}
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray="12 10"
          opacity="0.55"
        />
        {steps.map((lbl, idx) => {
          const frac = n === 1 ? 0.5 : idx / (n - 1);
          const cx = 76 + frac * 268;
          const cy = 196 - frac * 124;
          const isLit = idx <= activeStep;
          const isCurrent = idx === activeStep;
          const boxW = Math.min(116, Math.max(84, lbl.length * 11 + 24));
          const fSize = fitSvgTextPx([lbl], boxW - 14, 17, 12);
          return (
            <g key={idx}>
              {isCurrent && (
                <circle cx={cx.toFixed(1)} cy={cy.toFixed(1)} r={(20 + Math.sin(t * 4) * 3).toFixed(1)} fill={accent} opacity="0.22" />
              )}
              <circle cx={cx.toFixed(1)} cy={cy.toFixed(1)} r={isCurrent ? 15 : (isLit ? 13 : 10)} fill={isLit ? accent : '#CBD5E1'} stroke="#FFFFFF" strokeWidth="3.5" />
              <rect
                x={(cx - boxW / 2).toFixed(1)}
                y={(cy - 48).toFixed(1)}
                width={boxW}
                height="30"
                rx="15"
                fill={isCurrent ? accent : (isLit ? '#18181B' : '#FFFFFF')}
                stroke={isLit ? accent : '#94A3B8'}
                strokeWidth="3"
              />
              <text
                x={cx.toFixed(1)}
                y={(cy - 28).toFixed(1)}
                textAnchor="middle"
                fill={isLit ? '#FFFFFF' : '#334155'}
                fontSize={fSize}
                fontWeight="900"
                letterSpacing="0.8"
              >
                {lbl}
              </text>
            </g>
          );
        })}
      </g>
    </svg>
  );
};

// 65b) Tarihsel Dönem Saati (1700s / Yüzyıllar — başka diyagramları kopyalamadan temiz dönem göstergesi)
const EraClockSvg = ({ frame, fps, accent = '#F97316', secondary = '#F59E0B', spokenLine = '', motif = '' }) => {
  const t = frame / Math.max(1, fps);
  const pop = spring({ frame, fps, config: { damping: 14, stiffness: 150 } });
  const blob = `${motif || ''} ${spokenLine || ''}`.toLowerCase();
  const eraText = /1700|seventeen[- ]?hundreds/.test(blob)
    ? '1700s'
    : /1800|eighteen[- ]?hundreds/.test(blob)
      ? '1800s'
      : /1600|sixteen[- ]?hundreds/.test(blob)
        ? '1600s'
        : 'CENTURIES';
  const handAngle = (t * 42) % 360;

  return (
    <svg viewBox="16 10 388 260" width="100%" height="100%">
      <g transform={`translate(210 132) scale(${(0.88 + 0.12 * pop).toFixed(3)}) translate(-210 -132)`}>
        <circle cx="210" cy="116" r="82" fill="#FFFFFF" stroke={accent} strokeWidth="6" />
        <circle cx="210" cy="116" r="68" fill="none" stroke={secondary} strokeWidth="3.5" strokeDasharray="8 8" opacity="0.65" />
        {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
          <line
            key={deg}
            x1="210"
            y1="44"
            x2="210"
            y2={deg % 90 === 0 ? '56' : '51'}
            stroke="#18181B"
            strokeWidth={deg % 90 === 0 ? '4.5' : '2.5'}
            strokeLinecap="round"
            transform={`rotate(${deg} 210 116)`}
          />
        ))}
        <line x1="210" y1="116" x2="210" y2="74" stroke="#18181B" strokeWidth="6" strokeLinecap="round" transform={`rotate(${(handAngle * 0.2).toFixed(1)} 210 116)`} />
        <line x1="210" y1="116" x2="250" y2="116" stroke={accent} strokeWidth="5" strokeLinecap="round" transform={`rotate(${handAngle.toFixed(1)} 210 116)`} />
        <circle cx="210" cy="116" r="8" fill={accent} />
        <rect x="136" y="210" width="148" height="36" rx="18" fill="#18181B" />
        <text x="210" y="234" textAnchor="middle" fill="#FFFFFF" fontSize="20" fontWeight="900" letterSpacing="2">
          {eraText}
        </text>
      </g>
    </svg>
  );
};

// 66) Keskin Kenarın Yumuşayıp Isınması (Sharp Edge Softening -> Warm & Pleasant, e.g. 1700s)
const SharpEdgeSofteningSvg = ({ frame, fps, accent = '#F97316', secondary = '#F59E0B', spokenLine = '' }) => {
  const t = frame / Math.max(1, fps);
  const pop = spring({ frame, fps, config: { damping: 14, stiffness: 150 } });
  const has1700s = /seventeen[- ]?hundreds|1700/i.test(String(spokenLine || ''));

  return (
    <svg viewBox="14 10 392 260" width="100%" height="100%">
      <g transform={`translate(210 140) scale(${(0.88 + 0.12 * pop).toFixed(3)}) translate(-210 -140)`}>
        {/* Left jagged sharp edge */}
        <polyline
          points="36,162 66,86 96,158 126,88 156,156"
          fill="none"
          stroke="#EF4444"
          strokeWidth="9"
          strokeLinecap="round"
          strokeLinejoin="miter"
          opacity={0.78 - Math.sin(t * 2.2) * 0.14}
        />
        {/* Center morph arrow */}
        <line x1="176" y1="126" x2="224" y2="126" stroke={accent} strokeWidth="6" strokeLinecap="round" />
        <polyline points="212,114 226,126 212,138" fill="none" stroke={accent} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
        {/* Right smooth warm glowing wave + sun halo */}
        <circle cx="316" cy="126" r={(54 + Math.sin(t * 3) * 5).toFixed(1)} fill={secondary} opacity="0.22" />
        <path
          d={`M 248 134 Q 282 ${94 + Math.sin(t * 2.8) * 6} 316 126 T 384 118`}
          fill="none"
          stroke={accent}
          strokeWidth="10"
          strokeLinecap="round"
        />
        <path
          d={`M 254 156 Q 288 ${124 + Math.cos(t * 2.6) * 5} 322 148 T 380 142`}
          fill="none"
          stroke={secondary}
          strokeWidth="6"
          strokeLinecap="round"
          opacity="0.78"
        />
        {/* Era / transition pill */}
        <rect x="132" y="196" width="156" height="36" rx="18" fill="#18181B" />
        <text x="210" y="220" textAnchor="middle" fill="#FFFFFF" fontSize="18" fontWeight="900" letterSpacing="2">
          {has1700s ? '1700s SHIFT' : 'WARM SHIFT'}
        </text>
      </g>
    </svg>
  );
};

// 67) Sıcak İltifat & Kapanış Anlam Tersine Dönüşü (oklar yazının ÜSTÜNE BİNMEZ; kapanışta net INSULT ⇄ COMPLIMENT özeti sunar)
const WarmComplimentSvg = ({ frame, fps, accent = '#F97316', secondary = '#10B981', spokenLine = '', isLastBlock = false }) => {
  const t = frame / Math.max(1, fps);
  const pop = spring({ frame, fps, config: { damping: 13, stiffness: 155 } });
  const low = String(spokenLine || '').toLowerCase();
  const isFlipConclusion = isLastBlock || /flip\s+in\s+meaning|centuries[- ]old\s+flip|casual\s+compliment/.test(low);

  if (isFlipConclusion) {
    const flipPop = spring({ frame: Math.max(0, frame - 8), fps, config: { damping: 14, stiffness: 155 } });
    return (
      <svg viewBox="14 10 392 260" width="100%" height="100%">
        <g transform={`translate(210 140) scale(${(0.88 + 0.12 * pop).toFixed(3)}) translate(-210 -140)`}>
          {/* Üst şerit: Geçmiş (INSULT) */}
          <rect x="44" y="34" width="332" height="74" rx="22" fill="#FEF2F2" stroke="#EF4444" strokeWidth="4.5" />
          <text x="116" y="79" textAnchor="middle" fill="#991B1B" fontSize="15" fontWeight="900" letterSpacing="1.8">PAST</text>
          <line x1="164" y1="50" x2="164" y2="92" stroke="#FCA5A5" strokeWidth="3" />
          <text x="270" y="80" textAnchor="middle" fill="#DC2626" fontSize="26" fontWeight="900" letterSpacing="1.5">INSULT</text>

          {/* Orta anlam dönüşümü çift yönlü ok rozeti */}
          <g transform={`translate(210 140) scale(${(0.85 + 0.15 * flipPop).toFixed(3)}) translate(-210 -140)`}>
            <circle cx="210" cy="140" r="24" fill={accent} stroke="#FFFFFF" strokeWidth="4" />
            <path d="M 200 134 L 210 124 L 220 134" fill="none" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M 200 146 L 210 156 L 220 146" fill="none" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          </g>

          {/* Alt şerit: Günümüz (COMPLIMENT) */}
          <g opacity={Math.min(1, flipPop * 1.15)}>
            <rect x="44" y="172" width="332" height="74" rx="22" fill="#FFF7ED" stroke={accent} strokeWidth="5" />
            <text x="116" y="217" textAnchor="middle" fill="#9A3412" fontSize="15" fontWeight="900" letterSpacing="1.8">TODAY</text>
            <line x1="164" y1="188" x2="164" y2="230" stroke="#FDBA74" strokeWidth="3" />
            <text x="270" y="218" textAnchor="middle" fill="#EA580C" fontSize="22" fontWeight="900" letterSpacing="1.2">COMPLIMENT</text>
          </g>
        </g>
      </svg>
    );
  }

  return (
    <svg viewBox="16 10 388 260" width="100%" height="100%">
      <g transform={`translate(210 140) scale(${(0.86 + 0.14 * pop).toFixed(3)}) translate(-210 -140)`}>
        {/* Geniş, okunaklı, yazıyla çakışmayan konuşma balonu */}
        <path
          d="M 80 42 H 340 A 34 34 0 0 1 374 76 V 164 A 34 34 0 0 1 340 198 H 212 L 166 234 V 198 H 80 A 34 34 0 0 1 46 164 V 76 A 34 34 0 0 1 80 42 Z"
          fill="#FFFFFF"
          stroke={accent}
          strokeWidth="5.5"
          strokeLinejoin="round"
        />
        {/* Üst ve alt oklar metin pill'inden tamamen ayrı (sıfır çakışma) */}
        <path d="M 148 76 Q 210 56 272 76" fill="none" stroke={accent} strokeWidth="5" strokeLinecap="round" />
        <polyline points="262,66 274,76 260,82" fill="none" stroke={accent} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="122" y="96" width="176" height="48" rx="24" fill="#FFF7ED" stroke={accent} strokeWidth="3" />
        <text x="210" y="129" textAnchor="middle" fill="#18181B" fontSize="26" fontWeight="900" letterSpacing="2">“NICE”</text>
        <path d="M 272 164 Q 210 184 148 164" fill="none" stroke={secondary} strokeWidth="5" strokeLinecap="round" />
        <polyline points="158,174 146,164 160,158" fill="none" stroke={secondary} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  );
};

// 68) Tek Merkezli vs Dağıtık Zeka Planı (Nature / Blueprint Comparison — tek kalıp değil, iki farklı zeka mimarisi!)
const BlueprintCompareSvg = ({ frame, fps, accent = '#34D399', secondary = '#38BDF8' }) => {
  const t = frame / Math.max(1, fps);
  const pop = spring({ frame, fps, config: { damping: 14, stiffness: 150 } });
  const pulse = 0.85 + Math.sin(t * 3.6) * 0.15;
  const branchAngles = [-55, -20, 20, 55, 130, 165, 200, 235];

  return (
    <svg viewBox="14 10 392 260" width="100%" height="100%">
      <g transform={`translate(210 140) scale(${(0.88 + 0.12 * pop).toFixed(3)}) translate(-210 -140)`}>
        {/* Left schematic: Single centralized blueprint */}
        <rect x="24" y="30" width="160" height="206" rx="24" fill="rgba(15, 23, 42, 0.72)" stroke={secondary} strokeWidth="3.5" strokeDasharray="8 6" />
        <circle cx="104" cy="118" r="36" fill={secondary} opacity="0.22" />
        <circle cx="104" cy="118" r="22" fill={secondary} stroke="#FFFFFF" strokeWidth="3" />
        <line x1="104" y1="142" x2="104" y2="188" stroke="#94A3B8" strokeWidth="5" strokeLinecap="round" />
        <text x="104" y="218" textAnchor="middle" fill="#E2E8F0" fontSize="14" fontWeight="900" letterSpacing="1.4">ONE HUB</text>

        {/* Center contrast divider */}
        <line x1="210" y1="46" x2="210" y2="220" stroke={accent} strokeWidth="3" strokeDasharray="6 8" opacity="0.55" />
        <circle cx="210" cy="133" r="16" fill="#0F172A" stroke={accent} strokeWidth="3" />
        <text x="210" y="138" textAnchor="middle" fill={accent} fontSize="13" fontWeight="900">≠</text>

        {/* Right schematic: Distributed branching intelligence blueprint */}
        <rect x="236" y="30" width="160" height="206" rx="24" fill="rgba(15, 23, 42, 0.84)" stroke={accent} strokeWidth="4" />
        <circle cx="316" cy="118" r="16" fill={accent} stroke="#FFFFFF" strokeWidth="3" />
        {branchAngles.map((deg, idx) => {
          const rad = (deg * Math.PI) / 180;
          const dist = 48 + (idx % 2) * 14;
          const nx = 316 + Math.cos(rad) * dist;
          const ny = 118 + Math.sin(rad) * dist;
          const active = Math.floor(t * 3 + idx) % 3 === 0;
          return (
            <g key={deg}>
              <line x1="316" y1="118" x2={nx.toFixed(1)} y2={ny.toFixed(1)} stroke={active ? accent : secondary} strokeWidth="3.5" strokeLinecap="round" opacity="0.82" />
              <circle cx={nx.toFixed(1)} cy={ny.toFixed(1)} r={active ? 10 : 7.5} fill={active ? accent : '#E2E8F0'} stroke="#0F172A" strokeWidth="2.5" opacity={pulse} />
            </g>
          );
        })}
        <text x="316" y="218" textAnchor="middle" fill={accent} fontSize="14" fontWeight="900" letterSpacing="1.2">DISTRIBUTED</text>
      </g>
    </svg>
  );
};

// 69) Sakin Okyanus & Özgün Zihin Kapanışı (Serene Ocean Depth + Luminous Neural Constellation — kutusuz sakin final)
const OceanMindFinaleSvg = ({ frame, fps, accent = '#34D399', secondary = '#38BDF8' }) => {
  const t = frame / Math.max(1, fps);
  const pop = spring({ frame, fps, config: { damping: 16, stiffness: 120 } });
  const nodes = [
    { x: 210, y: 124, r: 16 },
    { x: 128, y: 98, r: 10 },
    { x: 292, y: 98, r: 10 },
    { x: 96, y: 162, r: 9 },
    { x: 162, y: 184, r: 11 },
    { x: 258, y: 184, r: 11 },
    { x: 324, y: 162, r: 9 }
  ];

  return (
    <svg viewBox="14 10 392 260" width="100%" height="100%">
      <g transform={`translate(210 140) scale(${(0.90 + 0.10 * pop).toFixed(3)}) translate(-210 -140)`}>
        {/* Serene deep ocean surface shimmer at top */}
        <path
          d={`M 24 56 Q 116 ${42 + Math.sin(t * 1.6) * 7} 210 56 T 396 56`}
          fill="none"
          stroke={secondary}
          strokeWidth="5"
          strokeLinecap="round"
          opacity="0.72"
        />
        <path
          d={`M 36 78 Q 130 ${68 - Math.cos(t * 1.4) * 6} 210 78 T 384 78`}
          fill="none"
          stroke={accent}
          strokeWidth="3.5"
          strokeLinecap="round"
          opacity="0.46"
        />
        {/* Soft bioluminescent aura */}
        <ellipse cx="210" cy="148" rx={(128 + Math.sin(t * 1.8) * 10).toFixed(1)} ry="82" fill={accent} opacity="0.14" />
        {/* Luminous distributed mind constellation beneath the quiet surface */}
        {nodes.slice(1).map((n, i) => (
          <line
            key={`edge-${i}`}
            x1={nodes[0].x}
            y1={nodes[0].y}
            x2={n.x}
            y2={n.y}
            stroke={i % 2 === 0 ? accent : secondary}
            strokeWidth="3.5"
            strokeDasharray="8 6"
            opacity="0.72"
          />
        ))}
        {nodes.map((n, i) => {
          const glow = 0.72 + Math.sin(t * 2.4 + i * 0.9) * 0.28;
          return (
            <g key={`n-${i}`}>
              <circle cx={n.x} cy={n.y} r={(n.r * 1.9).toFixed(1)} fill={i === 0 ? accent : secondary} opacity={(0.22 * glow).toFixed(2)} />
              <circle cx={n.x} cy={n.y} r={n.r} fill={i === 0 ? accent : secondary} stroke="#FFFFFF" strokeWidth="3" />
            </g>
          );
        })}
        {/* Gentle rising ocean light bubbles */}
        {[0, 1, 2, 3].map((b) => {
          const bx = 74 + b * 90 + Math.sin(t * 1.5 + b) * 8;
          const by = 236 - ((t * 28 + b * 46) % 156);
          return <circle key={b} cx={bx.toFixed(1)} cy={by.toFixed(1)} r={4 + (b % 2) * 2.5} fill="#E0F2FE" opacity="0.58" />;
        })}
      </g>
    </svg>
  );
};

// 70) Koku Molekülleri ve Yükselen Aroma Dalgaları (Scent Wave Aroma)
const ScentWaveAromaSvg = ({ frame, fps, accent = '#F59E0B', secondary = '#A78BFA' }) => {
  const t = frame / Math.max(1, fps);
  const pop = spring({ frame, fps, config: { damping: 14, stiffness: 150 } });
  const sway = (phase) => Math.sin(t * 2.8 + phase) * 16;
  return (
    <svg viewBox="16 12 388 256" width="100%" height="100%">
      <g transform={`translate(210 140) scale(${(0.88 + 0.12 * pop).toFixed(3)}) translate(-210 -140)`}>
        <ellipse cx="210" cy="144" rx={(132 + Math.sin(t * 2.2) * 10).toFixed(1)} ry="94" fill={accent} opacity="0.16" />
        {/* Warm aroma source vessel / botanical bowl */}
        <path d="M 142 198 Q 210 242 278 198 L 262 184 L 158 184 Z" fill="#1E293B" stroke={accent} strokeWidth="4" strokeLinejoin="round" />
        <ellipse cx="210" cy="184" rx="54" ry="12" fill={accent} opacity="0.88" />
        {/* 3 flowing aromatic scent ribbons rising upward */}
        {[-44, 0, 44].map((ox, i) => (
          <path
            key={i}
            d={`M ${210 + ox} 178 C ${186 + ox + sway(i * 1.3)} 144, ${234 + ox - sway(i * 1.3)} 104, ${210 + ox + sway(i * 1.3 + 0.8) * 0.7} 42`}
            fill="none"
            stroke={i === 1 ? '#FDE047' : (i === 0 ? accent : secondary)}
            strokeWidth={i === 1 ? 9 : 7}
            strokeLinecap="round"
            opacity="0.92"
          />
        ))}
        {/* Floating glowing scent molecules */}
        {[0, 1, 2, 3, 4, 5].map((m) => {
          const mx = 104 + m * 42 + Math.sin(t * 2.4 + m * 1.1) * 14;
          const my = 172 - ((t * 48 + m * 28) % 136);
          const col = m % 2 === 0 ? '#FDE047' : secondary;
          return (
            <g key={m}>
              <circle cx={mx.toFixed(1)} cy={my.toFixed(1)} r="11" fill={col} opacity="0.24" />
              <circle cx={mx.toFixed(1)} cy={my.toFixed(1)} r="5.5" fill={col} stroke="#FFFFFF" strokeWidth="1.8" />
            </g>
          );
        })}
        <rect x="134" y="226" width="152" height="30" rx="15" fill="rgba(15,23,42,0.88)" stroke={accent} strokeWidth="2.5" />
        <text x="210" y="246" textAnchor="middle" fill="#FEF3C7" fontSize="14" fontWeight="900" letterSpacing="1.6">SCENT WAVE</text>
      </g>
    </svg>
  );
};

// 71) 10 Yıllık Anıyı 0.5 Saniyede Geri Çağırma (Ten-Year Memory Flash)
const TenYearMemoryFlashSvg = ({ frame, fps, accent = '#F59E0B', secondary = '#38BDF8' }) => {
  const t = frame / Math.max(1, fps);
  const pop = spring({ frame, fps, config: { damping: 14, stiffness: 165 } });
  const spin = -(t * 140) % 360;
  const flash = 0.72 + 0.28 * Math.sin(t * 6.5);
  return (
    <svg viewBox="16 12 388 256" width="100%" height="100%">
      <g transform={`translate(210 134) scale(${(0.86 + 0.14 * pop).toFixed(3)}) translate(-210 -134)`}>
        {/* Rewinding 10-year time portal rings */}
        <circle cx="210" cy="126" r="88" fill={secondary} opacity="0.14" />
        <circle cx="210" cy="126" r="76" fill="none" stroke={secondary} strokeWidth="5" strokeDasharray="18 12" transform={`rotate(${spin.toFixed(1)} 210 126)`} opacity="0.88" />
        <circle cx="210" cy="126" r="56" fill="rgba(15,23,42,0.88)" stroke={accent} strokeWidth="4.5" />
        {/* Rewind arrow arc */}
        <path d="M 142 84 A 82 82 0 0 1 280 86" fill="none" stroke="#FDE047" strokeWidth="6" strokeLinecap="round" />
        <polygon points="134,94 134,68 156,82" fill="#FDE047" />
        {/* Center 10 YRS + 0.5s badge */}
        <text x="210" y="122" textAnchor="middle" fill="#FEF08A" fontSize="30" fontWeight="900" letterSpacing="1">10 YRS</text>
        <text x="210" y="146" textAnchor="middle" fill={secondary} fontSize="15" fontWeight="900" letterSpacing="1.4">IN 0.5 SEC</text>
        {/* Synaptic spark rays */}
        {[0, 60, 120, 180, 240, 300].map((deg) => (
          <line
            key={deg}
            x1="210"
            y1="26"
            x2="210"
            y2="38"
            stroke="#FDE047"
            strokeWidth="4.5"
            strokeLinecap="round"
            opacity={flash.toFixed(2)}
            transform={`rotate(${deg} 210 126)`}
          />
        ))}
        <rect x="128" y="220" width="164" height="30" rx="15" fill="rgba(15,23,42,0.9)" stroke="#FDE047" strokeWidth="2.5" />
        <text x="210" y="240" textAnchor="middle" fill="#FEF08A" fontSize="14" fontWeight="900" letterSpacing="1.4">INSTANT RECALL</text>
      </g>
    </svg>
  );
};

// 72) Koku -> Duygu & Hafıza Merkezine Doğrudan Sinir Hattı (Direct Olfactory Wire)
const DirectOlfactoryWireSvg = ({ frame, fps, accent = '#F59E0B', secondary = '#34D399' }) => {
  const t = frame / Math.max(1, fps);
  const pop = spring({ frame, fps, config: { damping: 14, stiffness: 155 } });
  const u1 = (t * 0.95) % 1;
  const u2 = (t * 0.95 + 0.5) % 1;
  const pulse = 1 + 0.06 * Math.sin(t * 4.5);
  return (
    <svg viewBox="16 12 388 256" width="100%" height="100%">
      <g transform={`translate(210 140) scale(${(0.88 + 0.12 * pop).toFixed(3)}) translate(-210 -140)`}>
        {/* Left olfactory receptor node */}
        <circle cx="76" cy="134" r="42" fill={accent} opacity="0.20" />
        <circle cx="76" cy="134" r="28" fill="rgba(15,23,42,0.9)" stroke={accent} strokeWidth="4.5" />
        <path d="M 66 142 Q 76 120 86 142" fill="none" stroke="#FDE047" strokeWidth="4" strokeLinecap="round" />
        <circle cx="76" cy="124" r="5" fill="#FDE047" />
        <text x="76" y="196" textAnchor="middle" fill="#FEF3C7" fontSize="13" fontWeight="900" letterSpacing="1.2">SMELL</text>

        {/* Direct glowing express neural cables to Emotion & Memory hubs */}
        <path d="M 104 130 Q 190 78 276 88" fill="none" stroke={accent} strokeWidth="6" strokeLinecap="round" />
        <path d="M 104 138 Q 190 190 276 180" fill="none" stroke={secondary} strokeWidth="6" strokeLinecap="round" />
        {/* Live traveling light pulses */}
        <circle cx={(104 + 172 * u1).toFixed(1)} cy={(130 - Math.sin(u1 * Math.PI) * 34 - 42 * u1).toFixed(1)} r="8" fill="#FFFFFF" stroke={accent} strokeWidth="3" />
        <circle cx={(104 + 172 * u2).toFixed(1)} cy={(138 + Math.sin(u2 * Math.PI) * 34 + 42 * u2).toFixed(1)} r="8" fill="#FFFFFF" stroke={secondary} strokeWidth="3" />

        {/* Right limbic hubs: EMOTION (top) + MEMORY (bottom) */}
        <g transform={`translate(314 88) scale(${pulse.toFixed(3)}) translate(-314 -88)`}>
          <circle cx="314" cy="88" r="44" fill="#FB7185" opacity="0.22" />
          <circle cx="314" cy="88" r="32" fill="rgba(15,23,42,0.92)" stroke="#FB7185" strokeWidth="4" />
          <text x="314" y="93" textAnchor="middle" fill="#FFE4E6" fontSize="12" fontWeight="900">EMOTION</text>
        </g>
        <g transform={`translate(314 180) scale(${(2 - pulse).toFixed(3)}) translate(-314 -180)`}>
          <circle cx="314" cy="180" r="44" fill={secondary} opacity="0.22" />
          <circle cx="314" cy="180" r="32" fill="rgba(15,23,42,0.92)" stroke={secondary} strokeWidth="4" />
          <text x="314" y="185" textAnchor="middle" fill="#D1FAE5" fontSize="12" fontWeight="900">MEMORY</text>
        </g>
        <rect x="132" y="226" width="156" height="28" rx="14" fill="rgba(15,23,42,0.9)" stroke={accent} strokeWidth="2.5" />
        <text x="210" y="245" textAnchor="middle" fill="#FEF08A" fontSize="13" fontWeight="900" letterSpacing="1.3">DIRECT WIRED</text>
      </g>
    </svg>
  );
};

// 73) Dolambaçsız Direkt Ekspres Yol (No Detour Express)
const NoDetourExpressSvg = ({ frame, fps, accent = '#34D399', secondary = '#F59E0B' }) => {
  const t = frame / Math.max(1, fps);
  const pop = spring({ frame, fps, config: { damping: 14, stiffness: 160 } });
  const orbX = 76 + ((t * 210) % 268);
  return (
    <svg viewBox="16 12 388 256" width="100%" height="100%">
      <g transform={`translate(210 140) scale(${(0.88 + 0.12 * pop).toFixed(3)}) translate(-210 -140)`}>
        {/* Top crossed-out winding detour */}
        <path d="M 64 96 C 122 34, 178 134, 236 52 C 276 26, 316 106, 356 84" fill="none" stroke="#EF4444" strokeWidth="6" strokeDasharray="10 8" opacity="0.65" />
        <circle cx="210" cy="76" r="22" fill="rgba(127,29,29,0.88)" stroke="#F87171" strokeWidth="3.5" />
        <line x1="200" y1="66" x2="220" y2="86" stroke="#FFFFFF" strokeWidth="4.5" strokeLinecap="round" />
        <line x1="220" y1="66" x2="200" y2="86" stroke="#FFFFFF" strokeWidth="4.5" strokeLinecap="round" />
        <text x="210" y="42" textAnchor="middle" fill="#FCA5A5" fontSize="13" fontWeight="900" letterSpacing="1.4">NO DETOUR</text>

        {/* Bottom glowing straight express route */}
        <line x1="62" y1="176" x2="344" y2="176" stroke={accent} strokeWidth="10" strokeLinecap="round" opacity="0.28" />
        <line x1="62" y1="176" x2="344" y2="176" stroke={accent} strokeWidth="5.5" strokeLinecap="round" />
        <polygon points="366,176 336,158 336,194" fill={accent} />
        <circle cx={orbX.toFixed(1)} cy="176" r="10" fill="#FEF08A" stroke="#FFFFFF" strokeWidth="3" />
        <rect x="128" y="214" width="164" height="30" rx="15" fill="rgba(15,23,42,0.9)" stroke={accent} strokeWidth="2.5" />
        <text x="210" y="234" textAnchor="middle" fill="#A7F3D0" fontSize="14" fontWeight="900" letterSpacing="1.4">EXPRESS ROUTE</text>
      </g>
    </svg>
  );
};

// 74) Görme & İşitme -> Aktarma İstasyonu (Relay Station Gate)
const RelayStationGateSvg = ({ frame, fps, accent = '#38BDF8', secondary = '#A78BFA' }) => {
  const t = frame / Math.max(1, fps);
  const pop = spring({ frame, fps, config: { damping: 14, stiffness: 155 } });
  const spin = (t * 48) % 360;
  return (
    <svg viewBox="16 12 388 256" width="100%" height="100%">
      <g transform={`translate(210 140) scale(${(0.88 + 0.12 * pop).toFixed(3)}) translate(-210 -140)`}>
        {/* Left inputs: Eye (Sight) + Sound waves */}
        <g transform="translate(74 88)">
          <ellipse cx="0" cy="0" rx="34" ry="20" fill="rgba(15,23,42,0.9)" stroke={accent} strokeWidth="3.5" />
          <circle cx="0" cy="0" r="10" fill={accent} />
          <circle cx="0" cy="0" r="4.5" fill="#0F172A" />
          <text x="0" y="36" textAnchor="middle" fill="#BAE6FD" fontSize="12" fontWeight="900">SIGHT</text>
        </g>
        <g transform="translate(74 182)">
          {[-14, 0, 14].map((dx, i) => (
            <rect key={i} x={dx - 4} y={-14 - Math.abs(Math.sin(t * 5 + i)) * 12} width="8" height={28 + Math.abs(Math.sin(t * 5 + i)) * 24} rx="4" fill={secondary} />
          ))}
          <text x="0" y="42" textAnchor="middle" fill="#DDD6FE" fontSize="12" fontWeight="900">SOUND</text>
        </g>
        {/* Arrows into relay hub */}
        <path d="M 114 96 L 178 124" fill="none" stroke={accent} strokeWidth="4.5" strokeDasharray="7 6" />
        <path d="M 114 176 L 178 148" fill="none" stroke={secondary} strokeWidth="4.5" strokeDasharray="7 6" />

        {/* Spinning Relay Station (Thalamus Checkpoint) */}
        <g transform={`translate(254 134)`}>
          <circle cx="0" cy="0" r="62" fill={accent} opacity="0.14" />
          <circle cx="0" cy="0" r="52" fill="rgba(15,23,42,0.92)" stroke="#FACC15" strokeWidth="4.5" strokeDasharray="16 10" transform={`rotate(${spin.toFixed(1)})`} />
          <circle cx="0" cy="0" r="34" fill="#1E293B" stroke={accent} strokeWidth="3" />
          <text x="0" y="-4" textAnchor="middle" fill="#FEF08A" fontSize="13" fontWeight="900">RELAY</text>
          <text x="0" y="13" textAnchor="middle" fill="#E2E8F0" fontSize="11" fontWeight="900">STATION</text>
        </g>
        <rect x="136" y="224" width="148" height="28" rx="14" fill="rgba(15,23,42,0.9)" stroke="#FACC15" strokeWidth="2.5" />
        <text x="210" y="243" textAnchor="middle" fill="#FEF08A" fontSize="13" fontWeight="900" letterSpacing="1.2">EXTRA STOP</text>
      </g>
    </svg>
  );
};

// 75) Doğrudan Hipokampus Hafıza Merkezi (Hippocampus Direct)
const HippocampusDirectSvg = ({ frame, fps, accent = '#F59E0B', secondary = '#34D399' }) => {
  const t = frame / Math.max(1, fps);
  const pop = spring({ frame, fps, config: { damping: 14, stiffness: 155 } });
  const glow = 0.72 + 0.28 * Math.sin(t * 3.8);
  const u = (t * 0.9) % 1;
  return (
    <svg viewBox="16 12 388 256" width="100%" height="100%">
      <g transform={`translate(210 140) scale(${(0.88 + 0.12 * pop).toFixed(3)}) translate(-210 -140)`}>
        <ellipse cx="242" cy="128" rx="108" ry="82" fill={secondary} opacity={(0.14 * glow).toFixed(2)} />
        {/* Incoming golden scent beam */}
        <path d="M 38 134 Q 108 112 164 128" fill="none" stroke={accent} strokeWidth="7" strokeLinecap="round" />
        <circle cx={(38 + 126 * u).toFixed(1)} cy={(134 - Math.sin(u * Math.PI) * 14).toFixed(1)} r="8.5" fill="#FEF08A" stroke="#FFFFFF" strokeWidth="2.8" />
        {/* Stylized glowing seahorse-curve Hippocampus */}
        <path
          d="M 176 132 C 176 74, 246 54, 286 90 C 316 118, 304 176, 258 186 C 222 194, 200 166, 214 140 C 224 122, 252 122, 256 140"
          fill="none"
          stroke={secondary}
          strokeWidth="22"
          strokeLinecap="round"
          opacity="0.34"
        />
        <path
          d="M 176 132 C 176 74, 246 54, 286 90 C 316 118, 304 176, 258 186 C 222 194, 200 166, 214 140 C 224 122, 252 122, 256 140"
          fill="none"
          stroke={secondary}
          strokeWidth="12"
          strokeLinecap="round"
        />
        {/* Illuminated memory spark nodes along hippocampus */}
        {[[194, 92], [254, 76], [296, 128], [262, 180], [220, 146]].map(([nx, ny], i) => (
          <circle key={i} cx={nx} cy={ny} r={(6 + Math.sin(t * 4 + i) * 2).toFixed(1)} fill="#FEF08A" stroke="#FFFFFF" strokeWidth="2" />
        ))}
        <rect x="122" y="220" width="176" height="30" rx="15" fill="rgba(15,23,42,0.9)" stroke={secondary} strokeWidth="2.5" />
        <text x="210" y="240" textAnchor="middle" fill="#A7F3D0" fontSize="14" fontWeight="900" letterSpacing="1.4">HIPPOCAMPUS</text>
      </g>
    </svg>
  );
};

// 76) Soluk Fotoğraf vs Sıcak Canlı Koku Anısı (Scent Memory vs Photograph)
const ScentVsPhotographSvg = ({ frame, fps, accent = '#F59E0B', secondary = '#FB7185' }) => {
  const t = frame / Math.max(1, fps);
  const pop = spring({ frame, fps, config: { damping: 14, stiffness: 155 } });
  const warmPulse = 1 + 0.04 * Math.sin(t * 3.4);
  return (
    <svg viewBox="16 12 388 256" width="100%" height="100%">
      <g transform={`translate(210 140) scale(${(0.88 + 0.12 * pop).toFixed(3)}) translate(-210 -140)`}>
        {/* Left: Flat muted monochrome Polaroid photograph */}
        <g transform="rotate(-4 106 134)">
          <rect x="34" y="42" width="144" height="174" rx="14" fill="#CBD5E1" stroke="#64748B" strokeWidth="3" opacity="0.82" />
          <rect x="46" y="54" width="120" height="114" rx="8" fill="#475569" />
          <polygon points="54,162 94,104 134,162" fill="#64748B" />
          <polygon points="104,162 134,120 160,162" fill="#94A3B8" opacity="0.7" />
          <circle cx="136" cy="82" r="12" fill="#94A3B8" />
          <text x="106" y="198" textAnchor="middle" fill="#334155" fontSize="13" fontWeight="900" letterSpacing="1.2">PHOTO</text>
        </g>

        {/* Center > comparison badge */}
        <circle cx="210" cy="132" r="18" fill="#0F172A" stroke={accent} strokeWidth="3.5" />
        <text x="210" y="138" textAnchor="middle" fill="#FEF08A" fontSize="17" fontWeight="900">&lt;</text>

        {/* Right: Radiant warm multi-layered vivid scent memory */}
        <g transform={`translate(310 130) scale(${warmPulse.toFixed(3)}) rotate(3) translate(-310 -130)`}>
          <rect x="234" y="36" width="152" height="184" rx="18" fill="rgba(15,23,42,0.92)" stroke={accent} strokeWidth="4.5" />
          <rect x="246" y="48" width="128" height="122" rx="12" fill="#7C2D12" />
          <ellipse cx="310" cy="88" rx="46" ry="34" fill="#FDE047" opacity="0.45" />
          <circle cx="336" cy="78" r="17" fill="#FDE047" />
          <polygon points="252,166 296,100 342,166" fill={accent} />
          <polygon points="304,166 340,116 370,166" fill={secondary} />
          {/* Rising golden scent shimmer lines */}
          <path d={`M 274 148 Q 290 ${122 + Math.sin(t * 3) * 8} 278 88`} fill="none" stroke="#FEF08A" strokeWidth="3.5" strokeLinecap="round" opacity="0.88" />
          <path d={`M 326 148 Q 342 ${120 - Math.sin(t * 3) * 8} 330 82`} fill="none" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" opacity="0.85" />
          <text x="310" y="202" textAnchor="middle" fill="#FEF08A" fontSize="13" fontWeight="900" letterSpacing="1.2">VIVID SCENT</text>
        </g>
      </g>
    </svg>
  );
};

// 77) Sakinleştirici Aroma & 100 Düşünceyi Dinginleştirme (Calm Aroma Grounding — 3 fazlı final)
const CalmAromaGroundingSvg = ({ frame, fps, durationInFrames = 150, accent = '#34D399', secondary = '#F59E0B' }) => {
  const t = frame / Math.max(1, fps);
  const totalF = Math.max(45, Number(durationInFrames) || 150);
  const prog = clamp01(frame / totalF);
  const pop = spring({ frame, fps, config: { damping: 16, stiffness: 120 } });
  // Faz 1->3: 100 dağınık düşünce halkası çözülüp sakinleşir, sıcak aroma ışığı ve dingin zihin merkezi açılır
  const chaosFade = Math.max(0.18, 1 - prog * 0.78);
  const calmBloom = clamp01((prog - 0.15) / 0.65);
  const gentleZoom = 0.92 + 0.08 * pop + prog * 0.06;
  return (
    <svg viewBox="16 12 388 256" width="100%" height="100%">
      <g transform={`translate(210 140) scale(${gentleZoom.toFixed(3)}) translate(-210 -140)`}>
        {/* Expanding serene calming aura */}
        <ellipse cx="210" cy="134" rx={(88 + calmBloom * 68 + Math.sin(t * 1.8) * 8).toFixed(1)} ry={(66 + calmBloom * 36).toFixed(1)} fill={accent} opacity={(0.12 + calmBloom * 0.12).toFixed(2)} />
        {/* Dissolving noisy thought rings ("100 THOUGHTS" fading out) */}
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const ang = (i * 60 + t * (44 * chaosFade)) * (Math.PI / 180);
          const rad = 76 + prog * 36 + (i % 2) * 14;
          const tx = 210 + Math.cos(ang) * rad;
          const ty = 128 + Math.sin(ang) * (rad * 0.62);
          return (
            <circle
              key={i}
              cx={tx.toFixed(1)}
              cy={ty.toFixed(1)}
              r={(11 - prog * 4).toFixed(1)}
              fill="none"
              stroke="#94A3B8"
              strokeWidth="3"
              opacity={chaosFade.toFixed(2)}
            />
          );
        })}
        {/* Warm glowing aroma candle & rising lavender/cedar wisps */}
        <rect x="188" y="148" width="44" height="58" rx="10" fill="#FEF3C7" stroke={secondary} strokeWidth="3.5" />
        <path
          d={`M 210 112 C 196 130, 198 146, 210 146 C 222 146, 224 130, 210 112 Z`}
          fill="#FDE047"
          stroke={secondary}
          strokeWidth="2.5"
          transform={`scale(1 ${(0.94 + 0.08 * Math.sin(t * 6)).toFixed(3)})`}
          style={{ transformOrigin: '210px 146px' }}
        />
        {/* Rising calm aroma ribbons */}
        {[-30, 0, 30].map((ox, i) => (
          <path
            key={i}
            d={`M ${210 + ox} 118 Q ${196 + ox + Math.sin(t * 2 + i) * 12} 84 ${210 + ox + Math.cos(t * 1.8 + i) * 10} 44`}
            fill="none"
            stroke={i === 1 ? '#FDE047' : accent}
            strokeWidth="5"
            strokeLinecap="round"
            opacity={(0.45 + calmBloom * 0.45).toFixed(2)}
          />
        ))}
        {/* Serene harmony rings */}
        <circle cx="210" cy="136" r={(54 + calmBloom * 24).toFixed(1)} fill="none" stroke={accent} strokeWidth="3" strokeDasharray="10 10" opacity={(0.25 + calmBloom * 0.55).toFixed(2)} />
        <rect x="122" y="220" width="176" height="30" rx="15" fill="rgba(15,23,42,0.9)" stroke={accent} strokeWidth="2.5" />
        <text x="210" y="240" textAnchor="middle" fill="#A7F3D0" fontSize="14" fontWeight="900" letterSpacing="1.4">GROUNDED MIND</text>
      </g>
    </svg>
  );
};

// Dinamik konu görseli: Gemini'nin serbest konu/nesne adlarını 60+ somut animasyonlu SVG bileşenine yönlendirir;
// tek tip beyaz kutu + halka-nokta şablonunu TAMAMEN kaldırır ve card_type / layout / kapanışa göre çeşitlendirir.
const DynamicTopicVisualSvg = ({ motif, visualGoal = '', subjectLabel = '', spokenLine = '', bodyText = '', highlightWords = [], activeStageIndex = null, triggerPhrase = '', durationInFrames = 120, contrastFrame = null, isLastBlock = false, cardType = 'diagram_stage', blockIndex = 0, isDark = true, frame, fps, accent = '#D97706', secondary = '#0EA5E9', statNumber = null }) => {
  const motifClean = String(motif || '').toLowerCase().replace(/[_-]+/g, ' ').trim();
  const focusHint = `${motifClean} ${subjectLabel || ''} ${triggerPhrase || ''}`.toLowerCase().replace(/[_-]+/g, ' ');
  const combined = `${motifClean} ${visualGoal || ''} ${subjectLabel || ''} ${bodyText || ''}`.toLowerCase().replace(/[_-]+/g, ' ');
  const spokenLow = String(spokenLine || '').toLowerCase();

  // 0) Koku, olfaktör yol, hipokampus, hafıza ve sakinleştirici aroma sahneleri
  if (/\b(scent_wave|aroma_wave|familiar_scent|scent\s+wave|aroma|fragrance|perfume|smell\s+molecule|scent)\b/i.test(motifClean) && !/\b(photo|photograph|vivid|warmer|calm|ground)\b/i.test(motifClean)) {
    return <ScentWaveAromaSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
  }
  if (/\b(ten_year_memory|memory_flash|half_second|instant_recall|ten\s+year|half\s+a\s+second|decade)\b/i.test(focusHint)) {
    return <TenYearMemoryFlashSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
  }
  if (/\b(direct_olfactory|olfactory_wire|emotion_memory|wired_directly|limbic|smell_wired)\b/i.test(focusHint)) {
    return <DirectOlfactoryWireSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
  }
  if (/\b(no_detour|detour_bypass|express_route|shortcut_bypass|without\s+a\s+detour|detour)\b/i.test(focusHint)) {
    return <NoDetourExpressSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
  }
  if (/\b(relay_station|thalamus|sights_and_sounds|sensory_relay|relay)\b/i.test(focusHint)) {
    return <RelayStationGateSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
  }
  if (/\b(hippocampus|straight_to_hippocampus|hippocampal)\b/i.test(focusHint)) {
    return <HippocampusDirectSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
  }
  if (/\b(scent_vs_photo|photograph|vivid_memory|warmer_sharper|photos?)\b/i.test(focusHint)) {
    return <ScentVsPhotographSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
  }
  if (/\b(calm_aroma|ground_mind|hundred_thoughts|grounded_mind|aroma_grounding)\b/i.test(focusHint)) {
    return <CalmAromaGroundingSvg frame={frame} fps={fps} durationInFrames={durationInFrames} accent={accent} secondary={secondary} />;
  }

  // 1) Deniz biyolojisi / ahtapot / üç kalp / kollar / okyanus / zeka mimarisi
  if (/(three.*heart|two.*heart|gills?.*heart|heart.*gills?|body.*heart|hearts?\s+and\s+a\s+brain)/i.test(focusHint) || (/\bhearts?\b/.test(motifClean) && /\b(three|two|gills?|third|octopus|pauses)\b/.test(spokenLow))) {
    return <ThreeHeartsSvg frame={frame} fps={fps} accent={accent} secondary={secondary} spokenLine={spokenLine} triggerPhrase={triggerPhrase || motifClean} />;
  }
  if (/\b(gills?|branchial)\b/i.test(motifClean)) {
    return <GillsOceanSvg frame={frame} fps={fps} accent={secondary} secondary={accent} />;
  }
  if (/\b(arms?|tentacle|sprawling\s+neural|neural\s+arm|neural\s+cluster)\b/i.test(motifClean) || (/\b(independently|taste|explore|neurons?)\b/.test(motifClean) && /\b(arms?|tentacles?|octopus)\b/.test(spokenLow))) {
    return <TentacleNeuronsSvg frame={frame} fps={fps} accent={secondary} secondary={accent} />;
  }
  if (/\b(octopus|cephalopod|squid)\b/i.test(focusHint)) {
    return <OctopusCreatureSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
  }
  if (/\b(blueprint|one\s+blueprint)\b/i.test(focusHint) || (/\bnature\b/.test(motifClean) && /\b(blueprint|intelligence)\b/.test(spokenLow))) {
    return <BlueprintCompareSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
  }
  if (isLastBlock && /\b(ocean|mind|surface|evolution|unlike\s+our\s+own|beneath)\b/i.test(`${motifClean} ${spokenLow}`) && /\b(ocean|sea|underwater|mind|evolution)\b/i.test(spokenLow)) {
    return <OceanMindFinaleSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
  }
  if (/\b(ocean|deep\s*sea|sea\s*surface|ocean\s*depth|ocean\s*surface|underwater|marine)\b/i.test(focusHint)) {
    return <OceanDeepSvg frame={frame} fps={fps} accent={secondary} secondary={accent} />;
  }
  if (/\b(dna|evolution|evolve|genetic|species|lineage)\b/i.test(focusHint)) {
    return <DnaEvolutionSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
  }

  // 2) Etimoloji / dil / anlam dönüşümü / zaman
  if (/\b(clock|1700s?|1800s?|1600s?|century|centuries)\b/i.test(motifClean)) {
    return <EraClockSvg frame={frame} fps={fps} accent={accent} secondary={secondary} spokenLine={spokenLine} motif={motif} />;
  }
  if (/(dagger.*smile|smile.*dagger|insult.*polite|polite.*insult|sharp\s+insult.*smile|split\s+screen\s+comparing)/i.test(motifClean)) {
    return <DaggerToSmileSvg frame={frame} fps={fps} accent={accent} secondary={secondary} spokenLine={spokenLine} durationInFrames={durationInFrames} contrastFrame={contrastFrame} />;
  }
  if (/\b(latin\s*scroll|latin\s*root|manuscript\s*scroll|nescius|ignorant|etymolog|entered\s+english)\b/i.test(motifClean)) {
    if (!spokenLow || /\b(latin|nescius|etymolog|root|scroll|manuscript|ignorant|entered\s+english)\b|latince|etimoloji/i.test(spokenLow)) {
      return <LatinScrollEtymologySvg frame={frame} fps={fps} accent={accent} secondary={secondary} bodyText={bodyText} spokenLine={spokenLine} />;
    }
    return <SmileEmblemSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
  }
  if (/\b(semantic\s*evolution|evolution\s*path|evolution\s*timeline|chronological|foolish|refined|fussy|precise|semantic\s*shift)\b/i.test(motifClean)) {
    return <SemanticEvolutionPathSvg frame={frame} fps={fps} accent={accent} secondary={secondary} highlightWords={highlightWords} spokenLine={spokenLine} activeStageIndex={activeStageIndex} triggerPhrase={triggerPhrase || motifClean} />;
  }
  if (/\b(sharp\s*edge\s*softening|edge\s*to\s*warmth|smooth\s*transition|harsh\s*edge|soften|warm\s*and\s*pleasant)\b/i.test(motifClean)) {
    return <SharpEdgeSofteningSvg frame={frame} fps={fps} accent={accent} secondary={secondary} spokenLine={spokenLine} />;
  }
  if (/\b(thumbs\s*up|warm\s*compliment|compliment|meaning\s*flip|flip\s*in\s*meaning|speech\s*bubble|flip)\b/i.test(motifClean)) {
    return <WarmComplimentSvg frame={frame} fps={fps} accent={accent} secondary={secondary} spokenLine={spokenLine} isLastBlock={isLastBlock} />;
  }
  if (/\b(smile|warm\s*smile|polite|pleasant|warm)\b/i.test(motifClean)) {
    return <SmileEmblemSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
  }
  if (/\b(dagger|sharp\s*insult|insult)\b/i.test(motifClean)) {
    return <DaggerInsultSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
  }

  // 3) Akvaryum / tıbbi / anatomi somut çizimleri
  if (/(goldfish|fish).*lever|lever.*(goldfish|fish)|underwater.*lever|\blever\b/i.test(focusHint) || (/(goldfish|fish).*lever|underwater.*lever/i.test(combined) && /goldfish|fish|lever/.test(motifClean))) {
    return <GoldfishLeverSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
  }
  if (/(fishbowl|small\s+bowl).*(tank|aquarium)|cramped.*bowl|bowl.*wide\s+tank|\bfishbowl\b/i.test(focusHint)) {
    return <FishbowlVsTankSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
  }
  if (/calendar.*(timeline|month)|months?\s+of\s+memory|five\s+months/i.test(focusHint)) {
    return <CalendarTimelineSvg frame={frame} fps={fps} accent={accent} secondary={secondary} statNumber={statNumber} />;
  }
  if (/crossed.*timer|3\s*second|three\s*second/i.test(focusHint)) {
    return <CrossedTimerSvg frame={frame} fps={fps} accent={accent} secondary={secondary} statNumber={statNumber} />;
  }
  if (/goldfish|aquarium/i.test(focusHint)) {
    return <GoldfishSwimSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
  }
  if (/x\s*ray|radiograph/i.test(focusHint)) {
    return <XrayCompareSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
  }
  if (/synovial|joint\s+fluid|gas\s+bubble/i.test(focusHint)) {
    return <SynovialBubblesSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
  }
  if (/hand|knuckle|arthritis/i.test(focusHint)) {
    return <HandJointSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
  }

  // 4) Genel somut kavramları mevcut 40+ zengin animasyonlu SVG kütüphanesine yönlendir!
  if (/\b(heart|hearts|heartbeat|pulse|cardiac)\b/i.test(focusHint)) {
    return <HeartPulseSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
  }
  if (/\b(brain|mind|cognitive|intelligence|thought|mental|memory)\b/i.test(focusHint)) {
    return <BrainSignalSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
  }
  if (/\b(neural|neuron|nerve|synapse|signal|impulse|electric)\b/i.test(focusHint)) {
    return <NerveSignalSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
  }
  if (/\b(puzzle|solve|connect|connection|link)\b/i.test(focusHint)) {
    return <PuzzleConnectSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
  }
  if (/\b(lung|lungs|breath|breathe|oxygen|inhale)\b/i.test(focusHint)) {
    return <BreathLungsSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
  }
  if (/\b(water|droplet|molecule|liquid|splash)\b/i.test(focusHint)) {
    return <WaterMoleculeSvg frame={frame} fps={fps} accent={accent} />;
  }
  if (/\b(cold|ice|frost|snow|freeze)\b/i.test(focusHint)) {
    return <ColdSplashSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
  }
  if (/\b(nature|plant|seed|sprout|forest|leaf|grow|tree)\b/i.test(focusHint)) {
    return <SeedSproutSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
  }
  if (/\b(eye|eyes|vision|sight|observe|perception|look)\b/i.test(focusHint)) {
    return <EyePerceptionSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
  }
  if (/\b(mirror|reflect|reflection)\b/i.test(focusHint)) {
    return <MirrorReflectionSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
  }
  if (/\b(battery|energy|charge|drain|burnout|fatigue|exhaust)\b/i.test(focusHint)) {
    return <BatteryChargeSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
  }
  if (/\b(sleep|moon|night|dream|rest)\b/i.test(focusHint)) {
    return <SleepMoonSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
  }
  if (/\b(shield|protect|guard|defense|immune|safe)\b/i.test(focusHint)) {
    return <ShieldProtectSvg frame={frame} fps={fps} accent={accent} />;
  }
  if (/\b(scale|balance|weigh|equal|ratio)\b/i.test(focusHint)) {
    return <ScaleBalanceSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
  }
  if (/\b(sound|speaker|wave|audio|voice|tone|music|acoustic)\b/i.test(focusHint)) {
    return <SoundWavesSvg frame={frame} fps={fps} accent={accent} />;
  }
  if (/\b(book|page|read|library|journal|study|dossier)\b/i.test(focusHint)) {
    return <BookPagesSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
  }
  if (/\b(space|planet|star|galaxy|cosmos|orbit|universe)\b/i.test(focusHint)) {
    return <CosmosSpaceSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
  }
  if (/\b(money|coin|dollar|price|wealth|profit|bank)\b/i.test(focusHint)) {
    return <MoneyGrowthSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
  }
  if (/\b(phone|screen|mobile|app|scroll|notification)\b/i.test(focusHint)) {
    return <PhoneScreenSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
  }
  if (/\b(pen|pencil|write|writing|ink|note)\b/i.test(focusHint)) {
    return <PenWriteSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
  }
  if (/\b(lock|unlock|key|vault|secret)\b/i.test(focusHint)) {
    return <LockUnlockSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
  }
  if (/\b(magnet|focus|attract|pull)\b/i.test(focusHint)) {
    return <MagnetFocusSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
  }
  if (/\b(idea|lightbulb|spark|eureka|insight)\b/i.test(focusHint)) {
    return <LightbulbSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
  }
  if (/\b(traffic|car|road|highway|drive)\b/i.test(focusHint)) {
    return <TrafficSvg frame={frame} fps={fps} accent={accent} />;
  }
  if (/\b(chess|strategy|tactic|game)\b/i.test(focusHint)) {
    return <ChessStrategySvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
  }
  if (/\b(mountain|peak|summit|climb)\b/i.test(focusHint)) {
    return <MountainPeakSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
  }
  if (/\b(hourglass|sand|deadline)\b/i.test(focusHint)) {
    return <HourglassSandSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
  }
  if (/\b(compass|map|navigate|route|direction)\b/i.test(focusHint)) {
    return <CompassMapSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
  }
  if (/\b(compare|versus|vs|contrast|split|chart|bar|graph)\b/i.test(focusHint)) {
    return <ComparisonBarsSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
  }
  if (/\b(timeline|step|stage|process|sequence|path)\b/i.test(focusHint)) {
    return <ProcessTimelineSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
  }
  if (/\b(word|quote|speak|talk|say|dialogue|conversation)\b/i.test(focusHint)) {
    return <WordSpeechSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
  }

  // 5) Gerçekten tamamen yeni/soyut bir kavram kalırsa ASLA beyaz kutu + halka-nokta basma!
  // cardType, isDark, isLastBlock ve blockIndex'e göre değişen canlı, kutusuz/cam diyagram kur.
  const t = frame / Math.max(1, fps);
  const pop = spring({ frame, fps, config: { damping: 14, stiffness: 155 } });
  const preferredText = (subjectLabel && subjectLabel.trim().length >= 2) ? subjectLabel : (motif || 'SCENE');
  const lines = wrapSvgLabelLines(preferredText, 14, 3);
  const fontSize = fitSvgTextPx(lines, 268, 28, 15);
  const lineHeight = Math.round(fontSize * 1.24);
  const fgInk = isDark ? '#F8FAFC' : '#0F172A';
  const glassFill = isDark ? 'rgba(15, 23, 42, 0.72)' : 'rgba(255, 255, 255, 0.92)';
  const styleIdx = (Number(blockIndex) || 0) % 3;

  if (isLastBlock || cardType === 'diagram_stage' || styleIdx === 0) {
    // Açık tuvalde parlayan çok düğümlü takımyıldız diyagramı (beyaz kutu YOK, tekil halka-nokta YOK)
    const pts = [[92, 92], [328, 92], [122, 198], [298, 198]];
    return (
      <svg viewBox="20 10 380 260" width="100%" height="100%">
        <g transform={`translate(210 140) scale(${(0.88 + 0.12 * pop).toFixed(3)}) translate(-210 -140)`}>
          <ellipse cx="210" cy="140" rx={(136 + Math.sin(t * 2.2) * 8).toFixed(1)} ry="92" fill={accent} opacity="0.14" />
          {pts.map(([px, py], i) => (
            <g key={i}>
              <line x1="210" y1="140" x2={px} y2={py} stroke={i % 2 === 0 ? accent : secondary} strokeWidth="3.5" strokeDasharray="8 6" opacity="0.62" />
              <circle cx={px} cy={py} r={(8 + Math.sin(t * 3 + i) * 2).toFixed(1)} fill={i % 2 === 0 ? accent : secondary} opacity="0.88" />
            </g>
          ))}
          <rect x="66" y="100" width="288" height="80" rx="40" fill={glassFill} stroke={accent} strokeWidth="3.5" />
          {lines.map((line, lIdx) => (
            <text key={lIdx} x="210" y={(lines.length === 1 ? 148 : 132) + lIdx * lineHeight} textAnchor="middle" fill={fgInk} fontSize={fontSize} fontWeight="900" letterSpacing="1.1">
              {line}
            </text>
          ))}
        </g>
      </svg>
    );
  }

  if (cardType === 'comparison_card' || styleIdx === 1) {
    // İki kutuplu yatay akış şeridi + dalga çizgisi
    return (
      <svg viewBox="20 10 380 260" width="100%" height="100%">
        <g transform={`translate(210 140) scale(${(0.88 + 0.12 * pop).toFixed(3)}) translate(-210 -140)`}>
          <path d={`M 32 140 Q 120 ${106 + Math.sin(t * 2.5) * 10} 210 140 T 388 140`} fill="none" stroke={secondary} strokeWidth="5" opacity="0.55" />
          <rect x="44" y="64" width="332" height="152" rx="28" fill={glassFill} stroke={accent} strokeWidth="3.5" />
          <rect x="44" y="64" width="14" height="152" rx="7" fill={accent} />
          {lines.map((line, lIdx) => (
            <text key={lIdx} x="216" y={(lines.length === 1 ? 148 : (lines.length === 2 ? 132 : 118)) + lIdx * lineHeight} textAnchor="middle" fill={fgInk} fontSize={fontSize} fontWeight="900" letterSpacing="1">
              {line}
            </text>
          ))}
        </g>
      </svg>
    );
  }

  // Kademeli yükselen çubuk + modern cam vurgu paneli
  return (
    <svg viewBox="20 10 380 260" width="100%" height="100%">
      <g transform={`translate(210 140) scale(${(0.88 + 0.12 * pop).toFixed(3)}) translate(-210 -140)`}>
        {[0, 1, 2, 3].map((b) => (
          <rect key={b} x={68 + b * 74} y={96 - b * 12} width="54" height={34 + b * 12} rx="12" fill={b % 2 === 0 ? accent : secondary} opacity={0.28 + b * 0.14} />
        ))}
        <rect x="48" y="128" width="324" height="92" rx="26" fill={glassFill} stroke={secondary} strokeWidth="3.5" />
        {lines.map((line, lIdx) => (
          <text key={lIdx} x="210" y={(lines.length === 1 ? 182 : 166) + lIdx * lineHeight} textAnchor="middle" fill={fgInk} fontSize={fontSize} fontWeight="900" letterSpacing="0.9">
            {line}
          </text>
        ))}
      </g>
    </svg>
  );
};

/**
 * AI Custom Animated SVG Renderer (Sınırsız Özgün 30fps Vektör Sahne Motoru).
 * Gemini'nin sahneye özel ürettiği yapılandırılmış `svg_spec` katmanlarını
 * Remotion spring() ve akıcı 30fps döngü animasyonlarıyla canlı çizer.
 */
export const CustomAnimatedSvg = ({ spec, frame, fps, accent = '#10B981', secondary = '#38BDF8', isDark = true }) => {
  if (!spec || !Array.isArray(spec.layers) || !spec.layers.length) return null;
  const safeFps = Math.max(24, Number(fps) || 30);
  const t = Math.max(0, Number(frame) || 0) / safeFps;
  const viewBox = typeof spec.viewBox === 'string' && spec.viewBox.trim() ? spec.viewBox.trim() : '0 0 380 280';

  const renderShape = (sh, idx, isDrawAnim, drawProgress) => {
    if (!sh || typeof sh !== 'object') return null;
    const tag = String(sh.tag || '').toLowerCase();
    const common = {
      key: idx,
      fill: sh.fill !== undefined ? sh.fill : (tag === 'line' || tag === 'polyline' ? 'none' : '#FFFFFF'),
      stroke: sh.stroke !== undefined ? sh.stroke : (tag === 'text' ? 'none' : '#1E293B'),
      strokeWidth: Number.isFinite(Number(sh.strokeWidth)) ? Number(sh.strokeWidth) : (tag === 'text' ? 0 : 3.5),
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
      opacity: Number.isFinite(Number(sh.opacity)) ? Number(sh.opacity) : 1
    };
    if (sh.strokeDasharray) common.strokeDasharray = String(sh.strokeDasharray);
    if (isDrawAnim && (tag === 'path' || tag === 'line' || tag === 'polyline' || tag === 'circle' || tag === 'rect')) {
      const dashLen = 680;
      common.strokeDasharray = `${dashLen}`;
      common.strokeDashoffset = Math.max(0, dashLen * (1 - Math.min(1, drawProgress)));
    }
    if (Number.isFinite(Number(sh.rotate)) && Number(sh.rotate) !== 0) {
      const rx = Number.isFinite(Number(sh.cx)) ? Number(sh.cx) : (Number.isFinite(Number(sh.x)) ? Number(sh.x) + (Number(sh.width) || 0) * 0.5 : 190);
      const ry = Number.isFinite(Number(sh.cy)) ? Number(sh.cy) : (Number.isFinite(Number(sh.y)) ? Number(sh.y) + (Number(sh.height) || 0) * 0.5 : 140);
      common.transform = `rotate(${Number(sh.rotate).toFixed(2)} ${rx.toFixed(1)} ${ry.toFixed(1)})`;
    }

    if (tag === 'rect') {
      return (
        <rect
          {...common}
          x={Number(sh.x) || 0}
          y={Number(sh.y) || 0}
          width={Math.max(1, Number(sh.width) || 20)}
          height={Math.max(1, Number(sh.height) || 20)}
          rx={Number(sh.rx) || 0}
        />
      );
    }
    if (tag === 'circle') {
      return (
        <circle
          {...common}
          cx={Number(sh.cx) || 190}
          cy={Number(sh.cy) || 140}
          r={Math.max(1, Number(sh.r) || 16)}
        />
      );
    }
    if (tag === 'ellipse') {
      return (
        <ellipse
          {...common}
          cx={Number(sh.cx) || 190}
          cy={Number(sh.cy) || 140}
          rx={Math.max(1, Number(sh.rx) || 24)}
          ry={Math.max(1, Number(sh.ry) || 16)}
        />
      );
    }
    if (tag === 'line') {
      return (
        <line
          {...common}
          fill="none"
          x1={Number(sh.x1) || 0}
          y1={Number(sh.y1) || 0}
          x2={Number(sh.x2) || 100}
          y2={Number(sh.y2) || 100}
        />
      );
    }
    if (tag === 'path' && sh.d) {
      return <path {...common} d={String(sh.d)} />;
    }
    if (tag === 'polygon' && sh.points) {
      return <polygon {...common} points={String(sh.points)} />;
    }
    if (tag === 'polyline' && sh.points) {
      return <polyline {...common} fill="none" points={String(sh.points)} />;
    }
    if (tag === 'text' && sh.text) {
      return (
        <text
          key={idx}
          x={Number(sh.x) || 190}
          y={Number(sh.y) || 145}
          textAnchor={sh.anchor || 'middle'}
          fill={sh.fill || (isDark ? '#F8FAFC' : '#1E293B')}
          fontSize={Number(sh.fontSize) || 18}
          fontWeight={Number(sh.fontWeight) || 900}
          fontFamily="'Inter', 'Segoe UI', Arial, sans-serif"
          opacity={common.opacity}
          transform={common.transform}
        >
          {String(sh.text)}
        </text>
      );
    }
    return null;
  };

  return (
    <svg viewBox={viewBox} width="100%" height="100%" style={{ overflow: 'visible' }}>
      {spec.layers.map((layer, lIdx) => {
        if (!layer || !Array.isArray(layer.shapes) || !layer.shapes.length) return null;
        const anim = String(layer.anim || 'pop').toLowerCase();
        const delaySec = Math.max(0, Number(layer.delay) || 0);
        const delayFrames = Math.round(delaySec * safeFps);
        const localF = Math.max(0, (Number(frame) || 0) - delayFrames);
        const localT = localF / safeFps;
        const speed = Math.max(0.25, Number(layer.speed) || 1.0);
        const amp = Number.isFinite(Number(layer.amp)) ? Number(layer.amp) : 10;
        const cx = Number.isFinite(Number(layer.cx)) ? Number(layer.cx) : 190;
        const cy = Number.isFinite(Number(layer.cy)) ? Number(layer.cy) : 140;

        const enter = anim === 'none'
          ? 1
          : spring({ frame: localF, fps: safeFps, config: { damping: 14, stiffness: 180 } });

        let tx = 0;
        let ty = 0;
        let sx = 1;
        let sy = 1;
        let rot = 0;
        let layerOp = anim === 'none' ? 1 : Math.min(1, enter * 1.35);
        const isDraw = anim === 'draw';

        if (anim === 'pop') {
          const s = 0.25 + 0.75 * enter;
          sx = s;
          sy = s;
        } else if (anim === 'float') {
          const s = 0.72 + 0.28 * enter;
          sx = s;
          sy = s;
          ty = Math.sin(localT * 2.4 * speed + lIdx * 0.9) * Math.min(18, Math.max(4, amp));
        } else if (anim === 'sway') {
          const s = 0.78 + 0.22 * enter;
          sx = s;
          sy = s;
          tx = Math.sin(localT * 2.1 * speed + lIdx * 0.8) * Math.min(20, Math.max(4, amp));
        } else if (anim === 'slide_left') {
          tx = (1 - enter) * Math.max(16, amp);
          ty = Math.sin(t * 1.9 + lIdx) * 2.2;
        } else if (anim === 'slide_right') {
          tx = -(1 - enter) * Math.max(16, amp);
          ty = Math.sin(t * 1.9 + lIdx) * 2.2;
        } else if (anim === 'slide_up') {
          ty = (1 - enter) * Math.max(16, amp);
        } else if (anim === 'slide_down') {
          ty = -(1 - enter) * Math.max(16, amp);
        } else if (anim === 'pulse') {
          const p = 1 + Math.sin(localT * 3.8 * speed + lIdx) * (Math.min(18, Math.max(4, amp)) / 100);
          const s = (0.65 + 0.35 * enter) * p;
          sx = s;
          sy = s;
        } else if (anim === 'spin') {
          const s = 0.65 + 0.35 * enter;
          sx = s;
          sy = s;
          rot = localT * 64 * speed;
        } else if (anim === 'swing') {
          const s = 0.75 + 0.25 * enter;
          sx = s;
          sy = s;
          rot = Math.sin(localT * 3.1 * speed + lIdx * 0.7) * Math.min(35, Math.max(6, amp));
        } else if (anim === 'blink') {
          const s = 0.78 + 0.22 * enter;
          sx = s;
          sy = s;
          layerOp = Math.min(1, enter * 1.3) * (0.36 + 0.64 * (0.5 + 0.5 * Math.sin(localT * 4.8 * speed + lIdx * 1.1)));
        } else if (anim === 'fill_x') {
          sx = Math.max(0.04, enter);
          sy = 1;
        } else if (anim === 'fill_y') {
          sx = 1;
          sy = Math.max(0.04, enter);
        } else if (anim === 'bounce') {
          const s = 0.7 + 0.3 * enter;
          sx = s;
          sy = s;
          ty = -Math.abs(Math.sin(localT * 3.6 * speed + lIdx * 0.6)) * Math.min(20, Math.max(5, amp));
        }

        const transform = `translate(${tx.toFixed(2)} ${ty.toFixed(2)}) translate(${cx.toFixed(1)} ${cy.toFixed(1)}) rotate(${rot.toFixed(2)}) scale(${sx.toFixed(3)} ${sy.toFixed(3)}) translate(${(-cx).toFixed(1)} ${(-cy).toFixed(1)})`;
        const drawProg = isDraw ? Math.min(1, localT / Math.max(0.32, 0.55 / speed)) : 1;

        return (
          <g key={layer.id || lIdx} transform={transform} opacity={layerOp.toFixed(3)}>
            {layer.shapes.map((sh, sIdx) => renderShape(sh, sIdx, isDraw, drawProg))}
          </g>
        );
      })}
    </svg>
  );
};

/**
 * AI Studio Sticker Renderer (Şeffaf PNG Çıkartma + 30fps Remotion Canlı Hareket & Efekt Katmanı).
 * Gemini Image tarafından üretilip kenar flood-fill ile %100 şeffaf yapılan editoryal
 * vektör çıkartmaları yaylı giriş, yumuşak yüzme/salınım, hafif nefes alma ve canlı
 * mikro parıltı/dalga katmanlarıyla 30fps sahnede canlandırır.
 */
export const AnimatedStickerArt = ({
  src,
  frame,
  fps,
  accent = '#10B981',
  secondary = '#38BDF8',
  action = 'tap_ripple',
  isDark = true
}) => {
  if (!src) return null;
  const safeFps = Math.max(24, Number(fps) || 30);
  const f = Math.max(0, Number(frame) || 0);
  const t = f / safeFps;
  const pop = spring({ frame: f, fps: safeFps, config: { damping: 13, stiffness: 175 } });

  // Canlı, aksiyona göre değişen 30fps hareket: her sahne ögesi kendine özgü ritimle nefes alır!
  const bobAmp = action === 'drop_splash' ? 9.5 : (action === 'unlock_pop' ? 8.5 : 7.0);
  const bobY = Math.sin(t * 2.35) * bobAmp;
  const swayX = action === 'swoosh_enter' ? Math.sin(t * 1.8) * 6.5 : Math.cos(t * 1.55) * 4.2;
  const tiltDeg = action === 'compare_tilt'
    ? Math.sin(t * 2.5) * 4.8
    : (action === 'swoosh_enter' ? Math.sin(t * 2.0) * 3.0 : Math.sin(t * 1.8) * 2.2);
  const breathe = 1 + Math.sin(t * 3.0) * 0.032;
  const entryScale = 0.70 + 0.30 * pop;
  const entryY = action === 'drop_splash' ? -(1 - pop) * 32 : (1 - pop) * 26;
  const entryX = action === 'swoosh_enter' ? (1 - pop) * 42 : 0;
  const ringR = 104 + ((t * 58) % 72);
  const ringOp = Math.max(0, 0.36 * (1 - (((t * 58) % 72) / 72)));
  const orbitRot = (t * 24) % 360;

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'visible'
      }}
    >
      {/* Arkada zarif canlı halka, dönen kesikli yörünge ve mikro parıltı hareketi */}
      <svg
        viewBox="0 0 380 280"
        width="100%"
        height="100%"
        style={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'visible' }}
      >
        <circle
          cx="190"
          cy="140"
          r="116"
          fill="none"
          stroke={secondary}
          strokeWidth="2.5"
          strokeDasharray="10 16"
          opacity="0.28"
          transform={`rotate(${orbitRot.toFixed(1)} 190 140)`}
        />
        <circle
          cx="190"
          cy="140"
          r={ringR.toFixed(1)}
          fill="none"
          stroke={accent}
          strokeWidth="3.2"
          opacity={ringOp.toFixed(3)}
        />
        <circle
          cx={(74 + Math.sin(t * 2.1) * 9).toFixed(1)}
          cy={(62 + Math.cos(t * 2.3) * 9).toFixed(1)}
          r="5.5"
          fill={accent}
          opacity={(0.38 + 0.48 * (0.5 + 0.5 * Math.sin(t * 4.2))).toFixed(3)}
        />
        <circle
          cx={(312 + Math.cos(t * 1.9) * 9).toFixed(1)}
          cy={(78 + Math.sin(t * 2.4) * 9).toFixed(1)}
          r="4.5"
          fill={secondary}
          opacity={(0.38 + 0.48 * (0.5 + 0.5 * Math.cos(t * 3.8))).toFixed(3)}
        />
        <circle
          cx={(300 + Math.sin(t * 2.5) * 7).toFixed(1)}
          cy={(226 + Math.cos(t * 2.0) * 7).toFixed(1)}
          r="5"
          fill="#F59E0B"
          opacity={(0.34 + 0.46 * (0.5 + 0.5 * Math.sin(t * 4.4 + 1.2))).toFixed(3)}
        />
      </svg>

      {/* Şeffaf PNG çıkartmanın kendisi — silüet gölgeli ve akıcı 30fps hareketli */}
      <img
        src={src}
        alt=""
        style={{
          maxWidth: '94%',
          maxHeight: '94%',
          objectFit: 'contain',
          position: 'relative',
          zIndex: 2,
          filter: isDark
            ? 'drop-shadow(0 18px 26px rgba(2, 6, 23, 0.58))'
            : 'drop-shadow(0 14px 20px rgba(15, 23, 42, 0.22))',
          transform: `translate3d(${(swayX + entryX).toFixed(2)}px, ${(bobY + entryY).toFixed(2)}px, 0) scale(${(entryScale * breathe).toFixed(4)}) rotate(${tiltDeg.toFixed(2)}deg)`,
          opacity: Math.min(1, pop * 1.3)
        }}
      />
    </div>
  );
};

export const IllustrationMotif = ({ motif, stickerDataUri = null, svgSpec = null, action = 'tap_ripple', frame, fps, accent, secondary, emotion = 'curious', pose = 'point_side', characterVariant = 'long_hair_glasses', statNumber = null, visualGoal = '', subjectLabel = '', spokenLine = '', bodyText = '', highlightWords = [], activeStageIndex = null, totalStages = 1, triggerPhrase = '', durationInFrames = 120, contrastFrame = null, isLastBlock = false, cardType = 'diagram_stage', blockIndex = 0, isDark = true }) => {
  if (stickerDataUri && motif !== 'character') {
    return <AnimatedStickerArt src={stickerDataUri} action={action} frame={frame} fps={fps} accent={accent} secondary={secondary} isDark={isDark} />;
  }
  if (svgSpec && Array.isArray(svgSpec.layers) && svgSpec.layers.length > 0 && motif !== 'character') {
    return <CustomAnimatedSvg spec={svgSpec} frame={frame} fps={fps} accent={accent} secondary={secondary} isDark={isDark} />;
  }
  switch (motif) {
    case 'scent_wave_aroma':
      return <ScentWaveAromaSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
    case 'ten_year_memory_flash':
      return <TenYearMemoryFlashSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
    case 'direct_olfactory_wire':
      return <DirectOlfactoryWireSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
    case 'no_detour_express':
      return <NoDetourExpressSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
    case 'relay_station_gate':
      return <RelayStationGateSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
    case 'hippocampus_direct':
      return <HippocampusDirectSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
    case 'scent_vs_photograph':
      return <ScentVsPhotographSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
    case 'calm_aroma_grounding':
      return <CalmAromaGroundingSvg frame={frame} fps={fps} durationInFrames={durationInFrames} accent={accent} secondary={secondary} />;
    case 'blueprint_compare':
      return <BlueprintCompareSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
    case 'ocean_mind_finale':
      return <OceanMindFinaleSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
    case 'dagger_to_smile':
      return <DaggerToSmileSvg frame={frame} fps={fps} accent={accent} secondary={secondary} spokenLine={spokenLine} durationInFrames={durationInFrames} contrastFrame={contrastFrame} />;
    case 'smile':
    case 'smile_icon':
      return <SmileEmblemSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
    case 'dagger':
    case 'dagger_icon':
      return <DaggerInsultSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
    case 'latin_scroll':
    case 'latin_root':
    case 'manuscript_scroll':
      if (spokenLine && !/\b(latin|nescius|etymolog|root|scroll|manuscript|ignorant|entered\s+english)\b|latince|etimoloji/i.test(String(spokenLine))) {
        return <SmileEmblemSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
      }
      return <LatinScrollEtymologySvg frame={frame} fps={fps} accent={accent} secondary={secondary} bodyText={bodyText} spokenLine={spokenLine} />;
    case 'semantic_evolution':
    case 'evolution_path':
    case 'evolution_timeline':
      return <SemanticEvolutionPathSvg frame={frame} fps={fps} accent={accent} secondary={secondary} highlightWords={highlightWords} spokenLine={spokenLine} activeStageIndex={activeStageIndex} triggerPhrase={triggerPhrase} />;
    case 'clock_1700s':
      return <EraClockSvg frame={frame} fps={fps} accent={accent} secondary={secondary} spokenLine={spokenLine} motif={motif} />;
    case 'sharp_edge_softening':
    case 'edge_to_warmth':
    case 'smooth_transition_graphic':
      return <SharpEdgeSofteningSvg frame={frame} fps={fps} accent={accent} secondary={secondary} spokenLine={spokenLine} />;
    case 'warm_compliment':
    case 'thumbs_up':
      return <WarmComplimentSvg frame={frame} fps={fps} accent={accent} secondary={secondary} spokenLine={spokenLine} isLastBlock={isLastBlock} />;
    case 'goldfish_swim':
      return <GoldfishSwimSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
    case 'goldfish_lever':
      return <GoldfishLeverSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
    case 'fishbowl_vs_tank':
      return <FishbowlVsTankSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
    case 'calendar_timeline':
      return <CalendarTimelineSvg frame={frame} fps={fps} accent={accent} secondary={secondary} statNumber={statNumber} />;
    case 'crossed_timer':
      return <CrossedTimerSvg frame={frame} fps={fps} accent={accent} secondary={secondary} statNumber={statNumber} />;
    case 'hand_joint':
      return <HandJointSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
    case 'synovial_bubbles':
      return <SynovialBubblesSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
    case 'xray_compare':
      return <XrayCompareSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
    case 'clinical_study':
      return <ClinicalStudySvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
    case 'calendar_years':
      return <CalendarYearsSvg frame={frame} fps={fps} accent={accent} secondary={secondary} statNumber={statNumber} />;
    case 'octopus_creature':
      return <OctopusCreatureSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
    case 'three_hearts':
      return <ThreeHeartsSvg frame={frame} fps={fps} accent={accent} secondary={secondary} spokenLine={spokenLine} triggerPhrase={triggerPhrase} />;
    case 'gills_ocean':
      return <GillsOceanSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
    case 'tentacle_neurons':
      return <TentacleNeuronsSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
    case 'dna_evolution':
      return <DnaEvolutionSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
    case 'ocean_deep':
      return <OceanDeepSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
    case 'book_pages':
      return <BookPagesSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
    case 'compass_map':
      return <CompassMapSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
    case 'hourglass_sand':
      return <HourglassSandSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
    case 'mirror_reflection':
      return <MirrorReflectionSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
    case 'coffee_steam':
      return <CoffeeSteamSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
    case 'seed_sprout':
      return <SeedSproutSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
    case 'prism_light':
      return <PrismLightSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
    case 'chess_strategy':
      return <ChessStrategySvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
    case 'megaphone_voice':
      return <MegaphoneVoiceSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
    case 'battery_charge':
      return <BatteryChargeSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
    case 'mountain_peak':
      return <MountainPeakSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
    case 'puzzle_connect':
      return <PuzzleConnectSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
    case 'finger_tap':
      return <FingerTapSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
    case 'pen_write':
      return <PenWriteSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
    case 'lock_unlock':
      return <LockUnlockSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
    case 'phone_screen':
      return <PhoneScreenSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
    case 'gauge_counter':
      return <GaugeCounterSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
    case 'versus_split':
      return <VersusSplitSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
    case 'cold_splash':
      return <ColdSplashSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
    case 'nerve_signal':
      return <NerveSignalSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
    case 'breath_lungs':
      return <BreathLungsSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
    case 'magnet_focus':
      return <MagnetFocusSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
    case 'scale_balance':
      return <ScaleBalanceSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
    case 'spark_gear':
      return <SparkGearSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
    case 'heart_pulse':
      return <HeartPulseSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
    case 'cosmos_space':
      return <CosmosSpaceSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
    case 'money_growth':
      return <MoneyGrowthSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
    case 'sleep_moon':
      return <SleepMoonSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
    case 'traffic_scene':
      return <TrafficSvg frame={frame} fps={fps} accent={accent} />;
    case 'bee_honey':
      return <BeeHoneySvg frame={frame} fps={fps} accent={accent} />;
    case 'honeycomb':
      return <HoneycombSvg frame={frame} fps={fps} />;
    case 'shield_protect':
      return <ShieldProtectSvg frame={frame} fps={fps} accent={accent} />;
    case 'comparison_bars':
      return <ComparisonBarsSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
    case 'process_timeline':
      return <ProcessTimelineSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
    case 'water_molecule':
      return <WaterMoleculeSvg frame={frame} fps={fps} accent={accent} />;
    case 'eye_perception':
      return <EyePerceptionSvg frame={frame} fps={fps} accent={accent} />;
    case 'brain_signal':
      return <BrainSignalSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
    case 'clock_anim':
      return <ClockSvg frame={frame} fps={fps} accent={accent} />;
    case 'lightbulb':
      return <LightbulbSvg frame={frame} fps={fps} accent={accent} />;
    case 'word_speech':
      return <WordSpeechSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
    case 'sound_waves':
      return <SoundWavesSvg frame={frame} fps={fps} accent={accent} />;
    case 'character':
      return <CharacterSvg frame={frame} fps={fps} accent={accent} secondary={secondary} emotion={emotion} pose={pose} variant={characterVariant} />;
    case 'arrow':
      return <ArrowSvg frame={frame} fps={fps} accent={accent} />;
    case 'badge':
      return <BadgeSvg frame={frame} fps={fps} accent={accent} />;
    default:
      return (
        <DynamicTopicVisualSvg
          motif={motif}
          visualGoal={visualGoal}
          subjectLabel={subjectLabel}
          spokenLine={spokenLine}
          bodyText={bodyText}
          highlightWords={highlightWords}
          activeStageIndex={activeStageIndex}
          triggerPhrase={triggerPhrase}
          durationInFrames={durationInFrames}
          contrastFrame={contrastFrame}
          isLastBlock={isLastBlock}
          cardType={cardType}
          blockIndex={blockIndex}
          isDark={isDark}
          frame={frame}
          fps={fps}
          accent={accent}
          secondary={secondary}
          statNumber={statNumber}
        />
      );
  }
};
