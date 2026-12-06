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
  pose = 'point_side'
}) => {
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
        {(pose === 'point_side' || pose === 'calm_chest') && (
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

export const IllustrationMotif = ({ motif, frame, fps, accent, secondary, emotion = 'curious', pose = 'point_side' }) => {
  switch (motif) {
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
      return <CharacterSvg frame={frame} fps={fps} accent={accent} secondary={secondary} emotion={emotion} pose={pose} />;
    case 'arrow':
      return <ArrowSvg frame={frame} fps={fps} accent={accent} />;
    case 'badge':
      return <BadgeSvg frame={frame} fps={fps} accent={accent} />;
    default:
      return <SparkGearSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
  }
};
