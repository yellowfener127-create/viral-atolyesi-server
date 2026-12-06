import React from 'react';
import { interpolate, spring } from 'remotion';
import { IllustrationMotif } from './VectorIllustrations.jsx';

export const EVENT_DRAMA_TYPES = Object.freeze([
  'lightning_strike_drama',
  'origin_craft_evolution',
  'myth_shatter_fact',
  'physics_force_motion',
  'biology_internal_action',
  'history_timeline_shift',
  'experiment_compare_drama',
  'causal_chain_reaction'
]);

const clamp01 = (v) => Math.max(0, Math.min(1, v));

const PhaseBar = ({ labels, progress, accent, secondary, hlBg, hlText, isDark }) => {
  const activeIdx = progress < 0.34 ? 0 : progress < 0.68 ? 1 : 2;
  return (
    <div
      style={{
        position: 'absolute',
        left: 24,
        right: 24,
        top: 16,
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        zIndex: 8
      }}
    >
      {labels.slice(0, 3).map((txt, idx) => {
        const isActive = idx === activeIdx;
        const isDone = idx < activeIdx;
        return (
          <React.Fragment key={idx}>
            <div
              style={{
                flex: 1,
                padding: '10px 12px',
                borderRadius: 14,
                textAlign: 'center',
                fontSize: 18,
                fontWeight: 900,
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                backgroundColor: isActive
                  ? hlBg
                  : isDone
                    ? (isDark ? `${accent}36` : `${accent}24`)
                    : (isDark ? 'rgba(15, 23, 42, 0.56)' : 'rgba(255, 255, 255, 0.78)'),
                color: isActive
                  ? hlText
                  : (isDark ? '#F8FAFC' : '#0F172A'),
                border: `2px solid ${isActive ? hlBg : (isDone ? accent : (isDark ? 'rgba(148,163,184,0.28)' : 'rgba(15,23,42,0.14)'))}`,
                boxShadow: isActive ? `0 8px 24px ${hlBg}44` : 'none',
                transform: `scale(${isActive ? 1.04 : 0.98})`
              }}
            >
              {txt}
            </div>
            {idx < 2 && (
              <span style={{ fontSize: 22, fontWeight: 900, color: isDone ? accent : (isDark ? '#64748B' : '#94A3B8') }}>→</span>
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
};

/**
 * 1) YILDIRIM / FIRTINA OLAY CANLANDIRMASI:
 * Bulut oluşumu -> +/- elektrik yük birikimi -> yüksek iletken kuleye 1. çarpma -> yeniden yüklenme -> AYNI noktaya 2. çarpma!
 */
const LightningStrikeDramaSvg = ({ frame, fps, progress, accent, secondary, hlBg }) => {
  const t = frame / Math.max(1, fps);
  const cloudIn = spring({ frame, fps, config: { damping: 14, stiffness: 120 } });
  const strike1 = progress >= 0.34 && progress <= 0.56;
  const strike2 = progress >= 0.68 && progress <= 0.94;
  const impact1 = strike1 ? Math.sin(clamp01((progress - 0.34) / 0.22) * Math.PI) : 0;
  const impact2 = strike2 ? Math.sin(clamp01((progress - 0.68) / 0.26) * Math.PI) : 0;
  const flash = Math.max(impact1, impact2);
  const leaderProg = clamp01((progress - 0.18) / 0.22);

  return (
    <svg viewBox="0 0 904 1140" width="100%" height="100%">
      <defs>
        <radialGradient id="lightningFlashGlow" cx="50%" cy="42%" r="50%">
          <stop offset="0%" stopColor={hlBg} stopOpacity="0.34" />
          <stop offset="60%" stopColor={accent} stopOpacity="0.12" />
          <stop offset="100%" stopColor={hlBg} stopOpacity="0" />
        </radialGradient>
      </defs>
      {/* Seamless atmospheric storm radial flash (no hard rectangle edges) */}
      {flash > 0.05 && (
        <ellipse cx="452" cy="470" rx="440" ry="490" fill="url(#lightningFlashGlow)" opacity={flash} />
      )}

      {/* Ground horizon & conductive tall spire / skyscraper tower */}
      <ellipse cx="452" cy="1025" rx="390" ry="52" fill={accent} opacity="0.16" />
      <rect x="76" y="990" width="752" height="14" rx="7" fill={accent} opacity="0.45" />

      {/* Shorter surrounding buildings (not hit) */}
      <rect x="130" y="830" width="110" height="162" rx="14" fill="rgba(51,65,85,0.68)" stroke={accent} strokeWidth="2.5" opacity="0.7" />
      <rect x="664" y="852" width="112" height="140" rx="14" fill="rgba(51,65,85,0.68)" stroke={accent} strokeWidth="2.5" opacity="0.7" />

      {/* Tallest conductive lightning rod tower (center) */}
      <rect x="382" y="645" width="140" height="348" rx="18" fill="rgba(30,41,59,0.92)" stroke={accent} strokeWidth="4" />
      {[690, 750, 810, 870, 930].map((wy) => (
        <g key={wy}>
          <rect x="406" y={wy} width="32" height="22" rx="5" fill={hlBg} opacity={0.35 + flash * 0.5} />
          <rect x="466" y={wy} width="32" height="22" rx="5" fill={hlBg} opacity={0.35 + flash * 0.5} />
        </g>
      ))}
      {/* Conductive metal spire */}
      <polygon points="432,645 452,515 472,645" fill="#CBD5E1" stroke={accent} strokeWidth="3.5" />
      <circle cx="452" cy="512" r={18 + flash * 14} fill={flash > 0.1 ? hlBg : secondary} />

      {/* Positive (+) charges rising on the tallest tip */}
      {[0, 1, 2].map((i) => {
        const cy = 620 - ((t * 46 + i * 38) % 108);
        return (
          <g key={i} transform={`translate(${452 + (i - 1) * 44}, ${cy.toFixed(1)})`} opacity="0.9">
            <circle cx="0" cy="0" r="14" fill={secondary} opacity="0.28" />
            <line x1="-7" y1="0" x2="7" y2="0" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" />
            <line x1="0" y1="-7" x2="0" y2="7" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" />
          </g>
        );
      })}

      {/* Storm cloud formation overhead */}
      <g transform={`translate(0, ${((1 - cloudIn) * -90 + Math.sin(t * 1.8) * 8).toFixed(1)})`}>
        <ellipse cx="452" cy="210" rx="340" ry="96" fill="#1E293B" stroke={accent} strokeWidth="4" />
        <circle cx="270" cy="186" r="92" fill="#334155" />
        <circle cx="452" cy="148" r="118" fill="#1E293B" />
        <circle cx="628" cy="184" r="94" fill="#334155" />
        <ellipse cx="452" cy="242" rx="285" ry="44" fill="#0F172A" opacity="0.72" />
        {/* Negative (-) charges pulsing inside thundercloud */}
        {[240, 340, 452, 564, 664].map((cx, i) => (
          <g key={i} transform={`translate(${cx}, ${(212 + Math.sin(t * 5 + i) * 10).toFixed(1)})`}>
            <circle cx="0" cy="0" r="16" fill={hlBg} opacity="0.24" />
            <line x1="-9" y1="0" x2="9" y2="0" stroke={hlBg} strokeWidth="4.5" strokeLinecap="round" />
          </g>
        ))}
      </g>

      {/* Stepped leader channel probing downward before impact */}
      {progress > 0.16 && !strike1 && !strike2 && (
        <polyline
          points="452,258 416,326 468,382 434,448 452,505"
          fill="none"
          stroke={accent}
          strokeWidth="6"
          strokeDasharray="360"
          strokeDashoffset={(1 - leaderProg) * 360}
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.82"
        />
      )}

      {/* Strike #1 blazing bolt */}
      {strike1 && (
        <g opacity={0.4 + impact1 * 0.6}>
          <polyline points="452,252 396,338 474,386 418,452 452,512" fill="none" stroke={hlBg} strokeWidth="26" strokeLinecap="round" strokeLinejoin="round" opacity="0.34" />
          <polyline points="452,252 396,338 474,386 418,452 452,512" fill="none" stroke="#FFFFFF" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="452" cy="512" r={44 + impact1 * 76} fill="none" stroke={hlBg} strokeWidth="7" opacity={impact1} />
        </g>
      )}

      {/* Strike #2 hitting the EXACT SAME tallest point! */}
      {strike2 && (
        <g opacity={0.45 + impact2 * 0.55}>
          <polyline points="478,252 518,332 430,384 486,448 452,512" fill="none" stroke={hlBg} strokeWidth="30" strokeLinecap="round" strokeLinejoin="round" opacity="0.42" />
          <polyline points="478,252 518,332 430,384 486,448 452,512" fill="none" stroke="#FFFFFF" strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="452" cy="512" r={54 + impact2 * 105} fill="none" stroke={hlBg} strokeWidth="8" opacity={impact2} />
          <circle cx="452" cy="512" r={30 + impact2 * 56} fill="none" stroke={secondary} strokeWidth="5.5" opacity={impact2} />
          {/* 2x Strike indicator badge right beside impact point */}
          <g transform="translate(566, 476)">
            <rect x="0" y="0" width="164" height="54" rx="27" fill={hlBg} />
            <text x="82" y="36" textAnchor="middle" fill="#0F172A" fontSize="26" fontWeight="900">2× STRIKE!</text>
          </g>
        </g>
      )}
    </svg>
  );
};

/**
 * 2) EŞYA / ALIŞKANLIK KÖKENİ DÖNÜŞÜM CANLANDIRMASI:
 * Eski tarihî taslak -> mekanik/işlevsel dönüşüm -> modern tasarımın kilitlenmesi.
 */
const OriginCraftEvolutionSvg = ({ frame, fps, progress, accent, secondary, hlBg, focalMotif, isDark }) => {
  const t = frame / Math.max(1, fps);
  const draw1 = clamp01(progress / 0.36);
  const beam = clamp01((progress - 0.30) / 0.38);
  const reveal = spring({ frame: Math.max(0, Math.round((progress - 0.55) * 90)), fps, config: { damping: 14, stiffness: 150 } });
  const rot = t * 38;

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      <svg viewBox="0 0 904 1140" width="100%" height="100%" style={{ position: 'absolute', inset: 0 }}>
        {/* Blueprint grid card (top-left origin sketch) */}
        <rect x="52" y="138" width="356" height="356" rx="34" fill={isDark ? 'rgba(15,23,42,0.72)' : 'rgba(255,255,255,0.88)'} stroke={accent} strokeWidth="4" strokeDasharray="16 10" />
        {/* Animated drafting compass & mechanical origin gear */}
        <g transform={`translate(230, 316) rotate(${rot.toFixed(1)})`} opacity={0.35 + draw1 * 0.65}>
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <rect key={deg} x="-14" y="-108" width="28" height="28" rx="6" fill={accent} transform={`rotate(${deg})`} />
          ))}
          <circle cx="0" cy="0" r="84" fill="none" stroke={accent} strokeWidth="14" strokeDasharray="528" strokeDashoffset={(1 - draw1) * 528} />
          <circle cx="0" cy="0" r="34" fill={secondary} opacity="0.82" />
        </g>

        {/* Transformation kinetic arc sweeping from origin -> modern design */}
        <path
          d="M 412 316 C 530 316, 560 440, 560 568"
          fill="none"
          stroke={hlBg}
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray="460"
          strokeDashoffset={(1 - beam) * 460}
        />
        {beam > 0.15 && (
          <circle cx={412 + beam * 148} cy={316 + beam * beam * 252} r="18" fill={hlBg} />
        )}

        {/* Luminous modern design spotlight platform (lower-center/right) */}
        <ellipse cx="478" cy="836" rx={336 * Math.max(0.55, reveal)} ry={246 * Math.max(0.55, reveal)} fill={secondary} opacity="0.14" />
        <ellipse cx="478" cy="836" rx="310" ry="222" fill="none" stroke={accent} strokeWidth="4" strokeDasharray="14 12" opacity={0.45 + 0.35 * Math.sin(t * 3)} />
      </svg>

      {/* Topic-specific focal artifact glowing in the modern reveal zone */}
      <div
        style={{
          position: 'absolute',
          left: 148,
          top: 575,
          width: 650,
          height: 510,
          transform: `scale(${(0.76 + 0.24 * Math.max(0.2, reveal)).toFixed(3)}) translateY(${(Math.sin(t * 2.4) * 7).toFixed(1)}px)`,
          opacity: 0.45 + 0.55 * Math.max(0.1, beam)
        }}
      >
        <IllustrationMotif
          motif={focalMotif || 'spark_gear'}
          frame={frame}
          fps={fps}
          accent={accent}
          secondary={secondary}
        />
      </div>
    </div>
  );
};

/**
 * 3) EFSANE PARÇALAMA -> GERÇEĞİN ORTAYA ÇIKIŞI:
 * Yanlış inanç bloku çatlar ve ayrılır -> arkasından parlak bilimsel/tarihsel gerçek yükselir.
 */
const MythShatterFactSvg = ({ frame, fps, progress, accent, secondary, hlBg, focalMotif, isDark }) => {
  const t = frame / Math.max(1, fps);
  const crackProg = clamp01((progress - 0.24) / 0.24);
  const split = clamp01((progress - 0.44) / 0.28);
  const shiftX = split * 210;
  const shiftRot = split * 14;
  const truthScale = 0.64 + 0.36 * clamp01((progress - 0.48) / 0.32);

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      {/* Truth focal visual rising cleanly behind shattered myth */}
      <div
        style={{
          position: 'absolute',
          left: 112,
          top: 255,
          width: 680,
          height: 620,
          opacity: clamp01((progress - 0.36) / 0.28),
          transform: `scale(${truthScale.toFixed(3)}) translateY(${(Math.sin(t * 2.5) * 6).toFixed(1)}px)`
        }}
      >
        <IllustrationMotif
          motif={focalMotif || 'prism_light'}
          frame={frame}
          fps={fps}
          accent={accent}
          secondary={secondary}
        />
      </div>

      <svg viewBox="0 0 904 1140" width="100%" height="100%" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
        {/* Radiant verification halo behind revealed truth */}
        {split > 0.2 && (
          <circle cx="452" cy="560" r={260 + split * 95} fill="none" stroke={hlBg} strokeWidth="6" strokeDasharray="18 14" opacity={split * 0.65} />
        )}

        {/* Left myth slab breaking outward */}
        <g transform={`translate(${(-shiftX).toFixed(1)}, ${(split * 38).toFixed(1)}) rotate(${(-shiftRot).toFixed(1)} 280 540)`} opacity={Math.max(0.08, 1 - split * 0.88)}>
          <polygon points="108,330 454,330 432,472 468,590 426,750 108,750" fill={isDark ? '#3B0F1E' : '#FEE2E2'} stroke="#EF4444" strokeWidth="6" strokeLinejoin="round" />
          <line x1="214" y1="470" x2="328" y2="584" stroke="#EF4444" strokeWidth="14" strokeLinecap="round" />
          <line x1="328" y1="470" x2="214" y2="584" stroke="#EF4444" strokeWidth="14" strokeLinecap="round" />
        </g>

        {/* Right myth slab breaking outward */}
        <g transform={`translate(${shiftX.toFixed(1)}, ${(split * 44).toFixed(1)}) rotate(${shiftRot.toFixed(1)} 620 540)`} opacity={Math.max(0.08, 1 - split * 0.88)}>
          <polygon points="454,330 796,330 796,750 426,750 468,590 432,472" fill={isDark ? '#3B0F1E' : '#FEE2E2'} stroke="#EF4444" strokeWidth="6" strokeLinejoin="round" />
          <text x="612" y="562" textAnchor="middle" fill="#EF4444" fontSize="54" fontWeight="900">MYTH?</text>
        </g>

        {/* Glowing crack line zipping down the middle before shatter */}
        {crackProg > 0 && split < 0.85 && (
          <polyline
            points="454,330 432,472 468,590 426,750"
            fill="none"
            stroke={hlBg}
            strokeWidth="12"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="480"
            strokeDashoffset={(1 - crackProg) * 480}
          />
        )}

        {/* Verified Fact badge locking at bottom of stage */}
        {split > 0.5 && (
          <g transform={`translate(452, 958) scale(${(0.7 + 0.3 * split).toFixed(3)})`}>
            <circle cx="0" cy="0" r="54" fill="#10B981" opacity="0.22" />
            <circle cx="0" cy="0" r="38" fill="#10B981" />
            <polyline points="-16,2 -4,14 18,-12" fill="none" stroke="#FFFFFF" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        )}
      </svg>
    </div>
  );
};

/**
 * 4) FİZİK / KUVVET / DOĞA HAREKETİ CANLANDIRMASI:
 * Kaynaktan hedefe akan enerji/kuvvet dalgaları, yörünge ve anlık tepki!
 */
const PhysicsForceMotionSvg = ({ frame, fps, progress, accent, secondary, hlBg, focalMotif }) => {
  const t = frame / Math.max(1, fps);
  const beamX = 110 + clamp01(progress * 1.15) * 660;
  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      <svg viewBox="0 0 904 1140" width="100%" height="100%" style={{ position: 'absolute', inset: 0 }}>
        {/* Dynamic harmonic force waves sweeping full width */}
        {[0, 1, 2].map((lane) => {
          const baseY = 270 + lane * 140;
          return (
            <path
              key={lane}
              d={`M 60 ${baseY} Q 260 ${baseY - 78 * Math.sin(t * 3.5 + lane)} 452 ${baseY} T 844 ${baseY + 62 * Math.cos(t * 3.2 + lane)}`}
              fill="none"
              stroke={lane === 1 ? hlBg : (lane === 0 ? accent : secondary)}
              strokeWidth={lane === 1 ? 8 : 5.5}
              strokeDasharray={lane === 1 ? 'none' : '16 12'}
              opacity={lane === 1 ? 0.85 : 0.48}
            />
          );
        })}
        {/* Traveling kinetic force pulse sphere */}
        <circle cx={beamX} cy={410 + Math.sin(t * 6) * 28} r="44" fill={hlBg} opacity="0.24" />
        <circle cx={beamX} cy={410 + Math.sin(t * 6) * 28} r="18" fill={hlBg} stroke="#FFFFFF" strokeWidth="4" />
        {/* Impact concentric rings at destination */}
        <circle cx="770" cy="410" r={42 + ((t * 75) % 90)} fill="none" stroke={accent} strokeWidth="5" opacity={Math.max(0, 0.72 - ((t * 75) % 90) / 120)} />
      </svg>

      {/* Large topic focal physics object in lower-center stage */}
      <div
        style={{
          position: 'absolute',
          left: 112,
          top: 470,
          width: 680,
          height: 570,
          transform: `translateY(${(Math.sin(t * 2.6) * 8).toFixed(1)}px)`
        }}
      >
        <IllustrationMotif
          motif={focalMotif || 'prism_light'}
          frame={frame}
          fps={fps}
          accent={accent}
          secondary={secondary}
        />
      </div>
    </div>
  );
};

/**
 * 5) BİYOLOJİK / İÇ SÜREÇ CANLANDIRMASI (İnsan sunucu olmadan!):
 * Uyarıcı -> organik/sinir iletim kanalı -> organ/sistem tepkisi.
 */
const BiologyInternalActionSvg = ({ frame, fps, progress, accent, secondary, hlBg, focalMotif }) => {
  const t = frame / Math.max(1, fps);
  const pulseY = 180 + clamp01(progress) * 440;
  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      <svg viewBox="0 0 904 1140" width="100%" height="100%" style={{ position: 'absolute', inset: 0 }}>
        {/* Organic flowing signal pathway from top trigger to center organ */}
        <path
          d="M 452 150 C 330 280, 574 370, 452 540"
          fill="none"
          stroke={accent}
          strokeWidth="12"
          strokeLinecap="round"
          opacity="0.45"
        />
        <path
          d="M 452 150 C 330 280, 574 370, 452 540"
          fill="none"
          stroke={hlBg}
          strokeWidth="6"
          strokeDasharray="18 14"
          strokeDashoffset={-(t * 110)}
          strokeLinecap="round"
        />
        {/* Pulsing biological impulse orbs */}
        {[0, 1, 2].map((i) => {
          const py = 165 + ((t * 140 + i * 120) % 360);
          const px = 452 + Math.sin((py / 360) * Math.PI * 2) * 52;
          return <circle key={i} cx={px} cy={py} r="14" fill={hlBg} stroke="#FFFFFF" strokeWidth="3.5" />;
        })}
        {/* Expanding calm biological aura */}
        <circle cx="452" cy="770" r={235 + Math.sin(t * 2.8) * 18} fill={accent} opacity="0.12" />
        <circle cx="452" cy="770" r={275 + Math.cos(t * 2.4) * 14} fill="none" stroke={secondary} strokeWidth="3.5" strokeDasharray="14 14" opacity="0.42" />
        <circle cx="452" cy={Math.min(540, pulseY)} r="24" fill={secondary} opacity="0.32" />
      </svg>

      <div
        style={{
          position: 'absolute',
          left: 112,
          top: 485,
          width: 680,
          height: 560,
          transform: `scale(${(0.96 + 0.05 * Math.sin(t * 2.8)).toFixed(3)})`
        }}
      >
        <IllustrationMotif
          motif={focalMotif || 'brain_signal'}
          frame={frame}
          fps={fps}
          accent={accent}
          secondary={secondary}
        />
      </div>
    </div>
  );
};

/**
 * 6) TARİH / ZAMAN ÇİZGİSİ DÖNÜŞÜMÜ:
 * Yüzyıllar boyunca akan ışık şeridi + dönüm noktaları + bugünkü etki!
 */
const HistoryTimelineShiftSvg = ({ frame, fps, progress, accent, secondary, hlBg, focalMotif }) => {
  const t = frame / Math.max(1, fps);
  const trackProg = clamp01(progress * 1.15);
  const nodes = [
    { x: 150, y: 295, label: 'ORIGIN' },
    { x: 452, y: 295, label: 'SHIFT' },
    { x: 754, y: 295, label: 'TODAY' }
  ];
  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      <svg viewBox="0 0 904 1140" width="100%" height="100%" style={{ position: 'absolute', inset: 0 }}>
        {/* Historical timeline beam */}
        <line x1="150" y1="295" x2="754" y2="295" stroke="rgba(148,163,184,0.34)" strokeWidth="14" strokeLinecap="round" />
        <line x1="150" y1="295" x2={150 + trackProg * 604} y2="295" stroke={hlBg} strokeWidth="14" strokeLinecap="round" />
        {nodes.map((n, idx) => {
          const lit = trackProg >= idx * 0.45;
          return (
            <g key={idx}>
              <circle cx={n.x} cy={n.y} r={lit ? 42 + Math.sin(t * 5 + idx) * 4 : 32} fill={lit ? accent : 'rgba(51,65,85,0.6)'} opacity={lit ? 0.28 : 0.4} />
              <circle cx={n.x} cy={n.y} r="24" fill={lit ? hlBg : '#475569'} stroke="#FFFFFF" strokeWidth="4" />
              <text x={n.x} y={n.y - 46} textAnchor="middle" fill={lit ? hlBg : '#94A3B8'} fontSize="22" fontWeight="900" letterSpacing="2">{n.label}</text>
            </g>
          );
        })}
        {/* Spotlight cone projecting down onto the featured historical artifact */}
        <polygon points="452,330 140,1040 764,1040" fill={accent} opacity="0.09" />
      </svg>

      <div
        style={{
          position: 'absolute',
          left: 112,
          top: 430,
          width: 680,
          height: 600,
          transform: `translateY(${(Math.sin(t * 2.2) * 7).toFixed(1)}px)`
        }}
      >
        <IllustrationMotif
          motif={focalMotif || 'hourglass_sand'}
          frame={frame}
          fps={fps}
          accent={accent}
          secondary={secondary}
        />
      </div>
    </div>
  );
};

/**
 * 7) KARŞILAŞTIRMA / DENEY CANLANDIRMASI:
 * İki paralel test sütunu + canlı yükselen ölçüm seviyesi + net fark oku.
 */
const ExperimentCompareDramaSvg = ({ frame, fps, progress, accent, secondary, hlBg, focalMotif, isDark }) => {
  const t = frame / Math.max(1, fps);
  const grow = clamp01(progress * 1.3);
  const leftH = 175 * grow + Math.sin(t * 3.5) * 10;
  const rightH = 380 * grow + Math.cos(t * 3.5) * 12;
  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      <svg viewBox="0 0 904 1140" width="100%" height="100%" style={{ position: 'absolute', inset: 0 }}>
        {/* Left test column */}
        <rect x="92" y="185" width="316" height="440" rx="30" fill={isDark ? 'rgba(15,23,42,0.68)' : 'rgba(255,255,255,0.88)'} stroke="#FB7185" strokeWidth="4" />
        <rect x="172" y={585 - leftH} width="156" height={Math.max(24, leftH)} rx="22" fill="#FB7185" opacity="0.90" />
        {/* Right winning test column */}
        <rect x="496" y="185" width="316" height="440" rx="30" fill={isDark ? 'rgba(15,23,42,0.68)' : 'rgba(255,255,255,0.88)'} stroke={accent} strokeWidth="4" />
        <rect x="576" y={585 - rightH} width="156" height={Math.max(24, rightH)} rx="22" fill={accent} opacity="0.94" />
        {/* Kinetic comparison lightning divider */}
        <path d="M 462 245 L 434 395 L 472 395 L 442 545" fill="none" stroke={hlBg} strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
      </svg>

      <div
        style={{
          position: 'absolute',
          left: 162,
          top: 635,
          width: 580,
          height: 430,
          transform: `translateY(${(Math.sin(t * 2.4) * 6).toFixed(1)}px)`
        }}
      >
        <IllustrationMotif
          motif={focalMotif || 'scale_balance'}
          frame={frame}
          fps={fps}
          accent={accent}
          secondary={secondary}
        />
      </div>
    </div>
  );
};

/**
 * 8) NEDEN -> SONUÇ ZİNCİR REAKSİYONU (DOMİNO / ÇARK AKIŞI):
 * Herhangi bir cümlenin sebep-sonuç akışını 3 kademeli hareketli blok + odak görselle yaşatır.
 */
const CausalChainReactionSvg = ({ frame, fps, progress, accent, secondary, hlBg, focalMotif }) => {
  const t = frame / Math.max(1, fps);
  const dominoes = [0, 1, 2, 3];
  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      <svg viewBox="0 0 904 1140" width="100%" height="100%" style={{ position: 'absolute', inset: 0 }}>
        {/* Floor baseline */}
        <line x1="78" y1="448" x2="826" y2="448" stroke={accent} strokeWidth="7" strokeLinecap="round" opacity="0.52" />
        {/* Cascading kinetic domino slabs */}
        {dominoes.map((idx) => {
          const triggerAt = 0.08 + idx * 0.17;
          const fall = clamp01((progress - triggerAt) / 0.20);
          const angle = fall * (idx === 3 ? 32 : 52);
          const x = 164 + idx * 176;
          return (
            <g key={idx} transform={`rotate(${angle.toFixed(1)} ${x} 444)`}>
              <rect x={x - 24} y="242" width="48" height="202" rx="14" fill={idx === 3 ? hlBg : (idx % 2 === 0 ? accent : secondary)} stroke="#FFFFFF" strokeWidth="3.5" />
              <circle cx={x} cy="292" r="9" fill="#0F172A" opacity="0.7" />
              <circle cx={x} cy="392" r="9" fill="#0F172A" opacity="0.7" />
            </g>
          );
        })}
        {/* Outcome impact burst on final step */}
        {progress > 0.62 && (
          <circle cx="716" cy="330" r={45 + (progress - 0.62) * 180} fill="none" stroke={hlBg} strokeWidth="7" opacity={Math.max(0, 1 - (progress - 0.62) * 2.2)} />
        )}
      </svg>

      <div
        style={{
          position: 'absolute',
          left: 122,
          top: 495,
          width: 660,
          height: 555,
          transform: `translateY(${(Math.sin(t * 2.4) * 7).toFixed(1)}px)`
        }}
      >
        <IllustrationMotif
          motif={focalMotif || 'puzzle_connect'}
          frame={frame}
          fps={fps}
          accent={accent}
          secondary={secondary}
        />
      </div>
    </div>
  );
};

/**
 * Ekrana kişi/sunucu çıkmayan, her cümlenin somut olayını sahnede 3 fazlı animasyonla canlandıran ana bileşen.
 * Tam 904x1320 mobil tuvalini (y: 100..1420) kullanır; alt altyazı (y: 1445..1665) ve güvenli alanlara asla taşmaz.
 */
export const EventDramaScene = ({
  eventType = 'causal_chain_reaction',
  focalMotif = 'prism_light',
  phaseLabels = ['CAUSE', 'MECHANISM', 'IMPACT'],
  frame,
  fps,
  durationInFrames = 90,
  accent = '#38BDF8',
  secondary = '#34D399',
  hlBg = '#FACC15',
  hlText = '#0F172A',
  isDark = true
}) => {
  const dur = Math.max(15, Number(durationInFrames) || 90);
  const progress = clamp01(frame / Math.max(1, dur - 1));
  const enter = spring({ frame: Math.max(0, frame), fps, config: { damping: 16, stiffness: 170 } });
  const labels = Array.isArray(phaseLabels) && phaseLabels.length >= 3
    ? phaseLabels.slice(0, 3)
    : ['CAUSE', 'MECHANISM', 'IMPACT'];

  const renderDrama = () => {
    switch (eventType) {
      case 'lightning_strike_drama':
        return <LightningStrikeDramaSvg frame={frame} fps={fps} progress={progress} accent={accent} secondary={secondary} hlBg={hlBg} />;
      case 'origin_craft_evolution':
        return <OriginCraftEvolutionSvg frame={frame} fps={fps} progress={progress} accent={accent} secondary={secondary} hlBg={hlBg} focalMotif={focalMotif} isDark={isDark} />;
      case 'myth_shatter_fact':
        return <MythShatterFactSvg frame={frame} fps={fps} progress={progress} accent={accent} secondary={secondary} hlBg={hlBg} focalMotif={focalMotif} isDark={isDark} />;
      case 'physics_force_motion':
        return <PhysicsForceMotionSvg frame={frame} fps={fps} progress={progress} accent={accent} secondary={secondary} hlBg={hlBg} focalMotif={focalMotif} />;
      case 'biology_internal_action':
        return <BiologyInternalActionSvg frame={frame} fps={fps} progress={progress} accent={accent} secondary={secondary} hlBg={hlBg} focalMotif={focalMotif} />;
      case 'history_timeline_shift':
        return <HistoryTimelineShiftSvg frame={frame} fps={fps} progress={progress} accent={accent} secondary={secondary} hlBg={hlBg} focalMotif={focalMotif} />;
      case 'experiment_compare_drama':
        return <ExperimentCompareDramaSvg frame={frame} fps={fps} progress={progress} accent={accent} secondary={secondary} hlBg={hlBg} focalMotif={focalMotif} isDark={isDark} />;
      default:
        return <CausalChainReactionSvg frame={frame} fps={fps} progress={progress} accent={accent} secondary={secondary} hlBg={hlBg} focalMotif={focalMotif} />;
    }
  };

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        opacity: Math.min(1, 0.35 + enter * 0.75),
        transform: `translateY(${((1 - enter) * 24).toFixed(1)}px)`
      }}
    >
      <PhaseBar
        labels={labels}
        progress={progress}
        accent={accent}
        secondary={secondary}
        hlBg={hlBg}
        hlText={hlText}
        isDark={isDark}
      />
      <div style={{ position: 'absolute', left: 0, right: 0, top: 76, bottom: 0 }}>
        {renderDrama()}
      </div>
    </div>
  );
};
