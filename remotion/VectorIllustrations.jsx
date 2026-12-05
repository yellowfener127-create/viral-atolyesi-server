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
    <svg viewBox="0 0 380 260" width="100%" height="100%">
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
    <svg viewBox="0 0 380 260" width="100%" height="100%">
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
    <svg viewBox="0 0 380 260" width="100%" height="100%">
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
    <svg viewBox="0 0 380 260" width="100%" height="100%">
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

export const BrainSignalSvg = ({ frame, fps, accent = '#10B981' }) => {
  const t = frame / fps;
  const pulse = 1 + 0.04 * Math.sin(t * 3.8);
  return (
    <svg viewBox="0 0 380 260" width="100%" height="100%">
      <g transform={`translate(190,130) scale(${pulse.toFixed(3)})`}>
        <circle cx="0" cy="0" r="96" fill={accent} opacity="0.15" />
        <circle cx="-38" cy="-12" r="56" fill={accent} opacity="0.9" />
        <circle cx="38" cy="-12" r="56" fill={accent} opacity="0.9" />
        <circle cx="-26" cy="30" r="42" fill={accent} opacity="0.9" />
        <circle cx="26" cy="30" r="42" fill={accent} opacity="0.9" />
        {[0, 1, 2, 3].map((i) => {
          const ang = t * 2.8 + i * 1.57;
          const sx = Math.cos(ang) * 48;
          const sy = Math.sin(ang) * 32;
          return (
            <g key={i}>
              <circle cx={sx} cy={sy} r="14" fill="#FEF08A" opacity="0.72" />
              <circle cx={sx} cy={sy} r="6" fill="#FFFFFF" />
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
    <svg viewBox="0 0 380 260" width="100%" height="100%">
      <circle cx="190" cy="130" r="88" fill="#FFFFFF" stroke={accent} strokeWidth="10" />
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
    <svg viewBox="0 0 380 260" width="100%" height="100%">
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

export const CharacterSvg = ({ frame, fps, accent = '#10B981' }) => {
  const t = frame / fps;
  const bob = Math.sin(t * 2.8) * 7;
  const blink = (t % 2.6) > 2.46;
  const talkH = 5 + 7 * Math.abs(Math.sin(t * 7.5));
  const handY = 172 + bob + Math.sin(t * 4.2) * 10;
  return (
    <svg viewBox="0 0 380 260" width="100%" height="100%">
      <ellipse cx="190" cy="236" rx="76" ry="14" fill="#0F172A" opacity="0.14" />
      <g transform={`translate(0, ${bob.toFixed(1)})`}>
        <rect x="112" y="148" width="156" height="92" rx="44" fill={accent} />
        <polygon points="164,148 216,148 190,184" fill="#FFFFFF" opacity="0.9" />
        <rect x="172" y="124" width="36" height="34" rx="14" fill="#E2B292" />
        <circle cx="190" cy="86" r="56" fill="#F6CEB2" />
        <rect x="132" y="26" width="116" height="44" rx="22" fill="#1E293B" />
        {blink ? (
          <>
            <line x1="162" y1="86" x2="178" y2="86" stroke="#1E293B" strokeWidth="4" strokeLinecap="round" />
            <line x1="202" y1="86" x2="218" y2="86" stroke="#1E293B" strokeWidth="4" strokeLinecap="round" />
          </>
        ) : (
          <>
            <circle cx="170" cy="86" r="8" fill="#FFFFFF" />
            <circle cx="210" cy="86" r="8" fill="#FFFFFF" />
            <circle cx="172" cy="86" r="4.5" fill="#1E293B" />
            <circle cx="212" cy="86" r="4.5" fill="#1E293B" />
          </>
        )}
        <rect x="174" y="108" width="32" height={talkH} rx="5" fill="#1E293B" />
      </g>
      <line x1="254" y1={194 + bob} x2="294" y2={handY} stroke={accent} strokeWidth="16" strokeLinecap="round" />
      <circle cx="302" cy={handY - 6} r="16" fill="#F6CEB2" />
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
  const r = 68 + Math.sin(t * 3.0) * 6;
  return (
    <svg viewBox="0 0 380 260" width="100%" height="100%">
      <circle cx="190" cy="130" r={r + 24} fill={accent} opacity="0.14" />
      <circle cx="190" cy="130" r={r} fill="none" stroke={accent} strokeWidth="5" opacity="0.52" />
      {[0, 1, 2].map((i) => {
        const a = t * 1.7 + i * ((Math.PI * 2) / 3);
        const sx = 190 + Math.cos(a) * (r + 18);
        const sy = 130 + Math.sin(a) * (r + 18);
        return (
          <g key={i}>
            <line x1="190" y1="130" x2={sx} y2={sy} stroke={accent} strokeWidth="4" opacity="0.45" />
            <circle cx={sx} cy={sy} r="17" fill={i === 0 ? '#FACC15' : secondary} />
          </g>
        );
      })}
      <polygon points="190,94 226,130 190,166 154,130" fill={accent} />
      <circle cx="190" cy="130" r="11" fill="#FFFFFF" />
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
    <svg viewBox="0 0 420 280" width="100%" height="100%">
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
    <svg viewBox="0 0 420 280" width="100%" height="100%">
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
    <svg viewBox="0 0 420 280" width="100%" height="100%">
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

export const IllustrationMotif = ({ motif, frame, fps, accent, secondary }) => {
  switch (motif) {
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
      return <BrainSignalSvg frame={frame} fps={fps} accent={accent} />;
    case 'clock_anim':
      return <ClockSvg frame={frame} fps={fps} accent={accent} />;
    case 'lightbulb':
      return <LightbulbSvg frame={frame} fps={fps} accent={accent} />;
    case 'word_speech':
      return <WordSpeechSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
    case 'sound_waves':
      return <SoundWavesSvg frame={frame} fps={fps} accent={accent} />;
    case 'character':
      return <CharacterSvg frame={frame} fps={fps} accent={accent} />;
    case 'arrow':
      return <ArrowSvg frame={frame} fps={fps} accent={accent} />;
    case 'badge':
      return <BadgeSvg frame={frame} fps={fps} accent={accent} />;
    default:
      return <SmartDiagramSvg frame={frame} fps={fps} accent={accent} secondary={secondary} />;
  }
};
