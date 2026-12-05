import React from 'react';
import { AbsoluteFill, Sequence, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { IllustrationMotif } from './VectorIllustrations.jsx';

export const FREEFORM_SAFE_BOUNDS = Object.freeze({
  xMin: 64,
  xMax: 960,
  yMin: 150,
  yMax: 1450,
  width: 896,
  height: 1300,
  rightMargin: 120,
  bottomMargin: 470
});

export const DEFAULT_STORYBOARD_PROPS = {
  fps: 30,
  totalFrames: 150,
  theme: {
    preset: 'dark_neon',
    is_dark: true,
    bg_color: '#070B1A',
    bg_secondary: '#121B3A',
    bg_texture: 'aurora_glow',
    surface_bg: 'rgba(15, 23, 42, 0.72)',
    surface_border: 'rgba(56, 189, 248, 0.45)',
    accent_color: '#38BDF8',
    secondary_color: '#A855F7',
    text_color: '#F8FAFC',
    text_muted: '#CBD5E1',
    highlight_bg: '#FACC15',
    highlight_text: '#0F172A'
  },
  blocks: [
    {
      index: 0,
      fromFrame: 0,
      durationInFrames: 150,
      composition_mode: 'hero_center_open',
      camera_motion: 'slow_push_in',
      accent_color: '#38BDF8',
      scene_bg_tint: '#121B3A',
      callout_badge: 'RİTİM SENKRONU',
      action_tags: [{ text: 'RİTİM SENKRONU', kind: 'direction' }],
      highlight_color: '#FACC15',
      highlight_text: '#0F172A',
      highlight_style: 'pill_accent',
      phraseChunks: [
        {
          index: 0,
          fromFrame: 0,
          toFrame: 75,
          durationInFrames: 75,
          tokens: [
            { word: 'Kalp', isHighlighted: true, chunkAppearFrame: 2 },
            { word: 'atışın', isHighlighted: false, chunkAppearFrame: 0 },
            { word: 'müziğin', isHighlighted: true, chunkAppearFrame: 12 },
            { word: 'ritmine', isHighlighted: false, chunkAppearFrame: 0 }
          ]
        },
        {
          index: 1,
          fromFrame: 75,
          toFrame: 150,
          durationInFrames: 75,
          tokens: [
            { word: 'fark', isHighlighted: false, chunkAppearFrame: 0 },
            { word: 'etmeden', isHighlighted: false, chunkAppearFrame: 0 },
            { word: 'uyum', isHighlighted: true, chunkAppearFrame: 6 },
            { word: 'sağlar.', isHighlighted: false, chunkAppearFrame: 0 }
          ]
        }
      ],
      illustrations: [
        { motif: 'heart_pulse', position: 'left', color: '#FB7185' },
        { motif: 'sound_waves', position: 'right', color: '#38BDF8' }
      ]
    }
  ]
};

/**
 * Tam ekran dinamik atmosfer zemini — sabit kutu/şerit/altyazı dikdörtgeni YOK!
 */
const DynamicAtmosphereBackdrop = ({ frame, fps, theme }) => {
  const t = frame / fps;
  const isDark = theme && typeof theme.is_dark === 'boolean' ? theme.is_dark : true;
  const bg1 = (theme && (theme.bg_color || theme.bg_primary)) || (isDark ? '#070B1A' : '#ECFDF5');
  const bg2 = (theme && theme.bg_secondary) || (isDark ? '#121B3A' : '#E0F2FE');
  const texture = (theme && theme.bg_texture) || 'aurora_glow';
  const accent = (theme && (theme.accent_color || theme.accent_primary)) || '#38BDF8';
  const secondary = (theme && (theme.secondary_color || theme.accent_secondary)) || '#A855F7';

  const orb1X = 180 + Math.sin(t * 1.25) * 175;
  const orb1Y = 440 + Math.cos(t * 0.95) * 120;
  const orb2X = 820 + Math.cos(t * 1.15) * 160;
  const orb2Y = 1320 + Math.sin(t * 1.35) * 135;
  const rayRot = (t * 8) % 360;

  return (
    <AbsoluteFill
      style={{
        background: `linear-gradient(168deg, ${bg1} 0%, ${bg2} 55%, ${bg1} 100%)`,
        overflow: 'hidden'
      }}
    >
      {texture === 'tech_grid' && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundImage: `linear-gradient(${accent}1C 1.5px, transparent 1.5px), linear-gradient(90deg, ${accent}1C 1.5px, transparent 1.5px)`,
            backgroundSize: '56px 56px',
            transform: `translateY(${((t * 18) % 56).toFixed(1)}px)`
          }}
        />
      )}

      {texture === 'cinematic_spotlight' && (
        <div
          style={{
            position: 'absolute',
            left: 540 - 480 + Math.sin(t * 0.8) * 65,
            top: 200,
            width: 960,
            height: 1220,
            background: `conic-gradient(from 155deg at 50% 0%, transparent 0deg, ${accent}26 22deg, ${accent}3A 35deg, ${accent}26 48deg, transparent 70deg)`
          }}
        />
      )}

      {texture === 'radial_rays' && (
        <div
          style={{
            position: 'absolute',
            left: -260,
            top: 120,
            width: 1600,
            height: 1600,
            opacity: isDark ? 0.22 : 0.16,
            transform: `rotate(${rayRot.toFixed(1)}deg)`,
            background: `repeating-conic-gradient(from 0deg, ${accent}44 0deg 12deg, transparent 12deg 30deg)`
          }}
        />
      )}

      {texture === 'editorial_waves' && (
        <svg viewBox="0 0 1080 1920" width="1080" height="1920" style={{ position: 'absolute', inset: 0, opacity: isDark ? 0.20 : 0.14 }}>
          <path
            d={`M -60 ${760 + Math.sin(t * 1.4) * 30} Q 270 ${660 - Math.cos(t * 1.4) * 34} 540 ${760 + Math.sin(t * 1.4) * 26} T 1140 ${740 + Math.cos(t * 1.4) * 30} L 1140 1920 L -60 1920 Z`}
            fill={accent}
          />
          <path
            d={`M -60 ${1060 - Math.sin(t * 1.1) * 26} Q 340 ${1160 + Math.cos(t * 1.1) * 30} 660 ${1040 - Math.sin(t * 1.1) * 22} T 1140 ${1080} L 1140 1920 L -60 1920 Z`}
            fill={secondary}
            opacity="0.58"
          />
        </svg>
      )}

      {(texture === 'aurora_glow' || texture === 'floating_bokeh') && (
        <div
          style={{
            position: 'absolute',
            left: -140 + Math.sin(t * 0.9) * 85,
            top: 480 + Math.cos(t * 0.7) * 60,
            width: 1360,
            height: 660,
            borderRadius: '50%',
            transform: `rotate(${(-12 + Math.sin(t * 0.6) * 6).toFixed(1)}deg)`,
            background: `linear-gradient(90deg, transparent 0%, ${accent}${isDark ? '34' : '22'} 35%, ${secondary}${isDark ? '38' : '22'} 68%, transparent 100%)`,
            filter: 'blur(42px)'
          }}
        />
      )}

      {/* Living ambient glow orbs (prevents false freeze detection & adds depth) */}
      <div
        style={{
          position: 'absolute',
          left: orb1X - 250,
          top: orb1Y - 250,
          width: 500,
          height: 500,
          borderRadius: '50%',
          background: `radial-gradient(circle, ${accent}${isDark ? '3A' : '2A'} 0%, transparent 68%)`
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: orb2X - 270,
          top: orb2Y - 270,
          width: 540,
          height: 540,
          borderRadius: '50%',
          background: `radial-gradient(circle, ${secondary}${isDark ? '3C' : '26'} 0%, transparent 68%)`
        }}
      />

      {/* Ambient floating light particles */}
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
        const px = 64 + ((i * 137) % 920) + Math.sin(t * 1.7 + i * 1.1) * 34;
        const py = 1860 - ((t * (66 + i * 11) + i * 220) % 1700);
        const sz = 7 + (i % 3) * 4;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: px,
              top: py,
              width: sz,
              height: sz,
              borderRadius: '50%',
              backgroundColor: i % 2 === 0 ? accent : secondary,
              opacity: isDark ? 0.34 : 0.24
            }}
          />
        );
      })}

      {/* Atmospheric lower horizon wave for visual depth below platform safe zone (zero text) */}
      <svg
        viewBox="0 0 1080 460"
        width="1080"
        height="460"
        style={{ position: 'absolute', left: 0, bottom: 0, opacity: isDark ? 0.28 : 0.16, pointerEvents: 'none' }}
      >
        <path
          d={`M -40 ${160 + Math.sin(t * 1.3) * 20} Q 290 ${70 - Math.cos(t * 1.1) * 22} 560 ${150 + Math.sin(t * 1.2) * 18} T 1120 ${120 + Math.cos(t * 1.3) * 18} L 1120 460 L -40 460 Z`}
          fill={accent}
          opacity="0.38"
        />
        <path
          d={`M -40 ${250 - Math.sin(t * 1.0) * 18} Q 360 ${320 + Math.cos(t * 1.2) * 20} 720 ${230 - Math.sin(t * 1.1) * 16} T 1120 260 L 1120 460 L -40 460 Z`}
          fill={secondary}
          opacity="0.34"
        />
      </svg>
    </AbsoluteFill>
  );
};

const computeCameraTransform = (cameraMotion, frame, durFrames, fps) => {
  const prog = interpolate(frame, [0, Math.max(1, durFrames)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp'
  });
  const t = frame / fps;
  switch (cameraMotion) {
    case 'slow_push_in':
      return { scale: 0.95 + prog * 0.09, tx: 0, ty: Math.sin(t * 2.1) * 6 };
    case 'gentle_drift_left':
      return { scale: 1.02, tx: 20 - prog * 40, ty: Math.sin(t * 2.3) * 5 };
    case 'gentle_drift_right':
      return { scale: 1.02, tx: -20 + prog * 40, ty: Math.cos(t * 2.1) * 5 };
    case 'pulse_zoom':
      return { scale: 0.99 + Math.sin(t * 3.2) * 0.04, tx: 0, ty: Math.sin(t * 2.4) * 6 };
    default:
      return { scale: 0.97 + prog * 0.06, tx: Math.sin(t * 1.4) * 14, ty: Math.cos(t * 1.8) * 6 };
  }
};

const TAG_PALETTE = {
  warning: { bg: '#EF4444', fg: '#FFFFFF', prefix: '!' },
  result: { bg: '#10B981', fg: '#042F2E', prefix: '✓' },
  direction: { bg: '#38BDF8', fg: '#082F49', prefix: '→' },
  status: { bg: '#FACC15', fg: '#0F172A', prefix: '●' }
};

/**
 * Sahnedeki aksiyona eşlik eden kısa, temiz, çakışmasız aksiyon rozetleri.
 */
const ActionTagStrip = ({ tags, frame, fps, align = 'center', hlBg, hlText }) => {
  const list = Array.isArray(tags) && tags.length ? tags.slice(0, 2) : [];
  if (!list.length) return null;
  const pop = spring({ frame: Math.max(0, frame - 3), fps, config: { damping: 14, stiffness: 160 } });

  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: 12,
        justifyContent: align === 'left' ? 'flex-start' : 'center',
        alignItems: 'center',
        transform: `translateY(${((1 - pop) * 16).toFixed(1)}px) scale(${(0.92 + 0.08 * pop).toFixed(3)})`,
        opacity: Math.min(1, pop * 1.2)
      }}
    >
      {list.map((tg, idx) => {
        const spec = TAG_PALETTE[tg.kind] || { bg: hlBg || '#FACC15', fg: hlText || '#0F172A', prefix: '●' };
        return (
          <div
            key={idx}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              padding: '9px 20px',
              borderRadius: 999,
              backgroundColor: spec.bg,
              color: spec.fg,
              fontSize: 21,
              fontWeight: 900,
              letterSpacing: '0.05em',
              textTransform: 'uppercase',
              boxShadow: `0 10px 26px ${spec.bg}4D`
            }}
          >
            <span>{spec.prefix}</span>
            <span>{tg.text}</span>
          </div>
        );
      })}
    </div>
  );
};

/**
 * Sahneye doğrudan gömülü, kutusuz, kalın, yüksek kontrastlı ve konuşmayla akıcı güncellenen
 * kinetik kelime/cümle grubu tipografisi (2. videodaki dinamik stil).
 */
const KineticPhraseBlock = ({
  chunks,
  fallbackTokens,
  frame,
  fps,
  textColor,
  hlBg,
  hlText,
  isDark,
  align = 'center',
  fontSize = 52
}) => {
  const list = Array.isArray(chunks) && chunks.length
    ? chunks
    : [{ index: 0, fromFrame: 0, toFrame: 9999, tokens: fallbackTokens || [] }];

  let active = list[list.length - 1];
  for (const ch of list) {
    if (frame >= ch.fromFrame && frame < ch.toFrame) {
      active = ch;
      break;
    }
  }
  const localFrame = Math.max(0, frame - (active.fromFrame || 0));
  const chunkEnter = spring({ frame: localFrame, fps, config: { damping: 14, stiffness: 170 } });
  const riseY = (1 - chunkEnter) * 20;

  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignContent: 'center',
        justifyContent: align === 'left' ? 'flex-start' : 'center',
        gap: '12px 15px',
        transform: `translateY(${riseY.toFixed(1)}px)`,
        opacity: 0.28 + 0.72 * Math.min(1, chunkEnter * 1.6),
        width: '100%'
      }}
    >
      {(active.tokens || []).map((tok, idx) => {
        const pop = tok.isHighlighted
          ? spring({
            frame: Math.max(0, localFrame - (tok.chunkAppearFrame || 0)),
            fps,
            config: { damping: 12, stiffness: 210 }
          })
          : 0;
        const spokenLift = Number.isFinite(tok.chunkSpokenFrame) && localFrame >= tok.chunkSpokenFrame
          ? spring({
            frame: Math.max(0, localFrame - tok.chunkSpokenFrame),
            fps,
            config: { damping: 14, stiffness: 180 }
          })
          : 0;
        const lit = tok.isHighlighted && pop > 0.04;
        const tilt = lit && tok.isNumber ? '-2deg' : (lit ? (idx % 2 === 0 ? '-1.2deg' : '1.1deg') : '0deg');
        return (
          <span
            key={`${active.index}-${idx}`}
            style={{
              display: 'inline-block',
              fontSize: tok.isNumber ? Math.round(fontSize * 1.12) : fontSize,
              lineHeight: 1.15,
              fontWeight: 900,
              letterSpacing: '-0.015em',
              color: lit ? hlText : textColor,
              padding: lit ? '7px 20px' : '4px 4px',
              borderRadius: lit ? 18 : 0,
              backgroundColor: lit ? hlBg : 'transparent',
              border: lit ? '2px solid rgba(255,255,255,0.45)' : 'none',
              boxShadow: lit ? `0 12px 32px ${hlBg}88, 0 0 18px ${hlBg}55` : 'none',
              textShadow: lit
                ? 'none'
                : (isDark
                  ? '0 6px 24px rgba(0,0,0,0.82), 0 2px 5px rgba(0,0,0,0.92)'
                  : '0 4px 16px rgba(255,255,255,0.9)'),
              transform: lit
                ? `scale(${(0.90 + 0.13 * pop).toFixed(3)}) rotate(${tilt})`
                : `translateY(${(-3 * spokenLift).toFixed(1)}px)`
            }}
          >
            {tok.word}
          </span>
        );
      })}
    </div>
  );
};

/**
 * Katmanlı, parlak kenarlı ve köşe vurgulu görsel sahne paneli —
 * çizimleri boşlukta küçük yüzer gibi bırakmak yerine büyük, derin ve sinematik sunar.
 */
const VisualStagePanel = ({ children, accent, secondary, isDark, style = {} }) => (
  <div
    style={{
      position: 'relative',
      borderRadius: 34,
      background: isDark
        ? `linear-gradient(155deg, rgba(15, 23, 42, 0.72) 0%, rgba(15, 23, 42, 0.44) 55%, ${accent}1A 100%)`
        : `linear-gradient(155deg, rgba(255, 255, 255, 0.90) 0%, rgba(248, 250, 252, 0.76) 100%)`,
      border: `2.5px solid ${accent}66`,
      boxShadow: isDark
        ? `0 24px 64px rgba(2, 6, 23, 0.56), inset 0 0 42px ${accent}1F`
        : `0 20px 50px rgba(15, 23, 42, 0.12), inset 0 0 30px ${accent}16`,
      overflow: 'hidden',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-evenly',
      ...style
    }}
  >
    {/* Inner radial atmospheric spotlight */}
    <div
      style={{
        position: 'absolute',
        inset: 0,
        background: `radial-gradient(ellipse at 50% 45%, ${accent}26 0%, ${secondary}12 48%, transparent 76%)`,
        pointerEvents: 'none'
      }}
    />
    {/* Luminous corner HUD accents */}
    <div style={{ position: 'absolute', top: 16, left: 16, width: 28, height: 28, borderTop: `4px solid ${accent}`, borderLeft: `4px solid ${accent}`, borderRadius: '8px 0 0 0', opacity: 0.85 }} />
    <div style={{ position: 'absolute', top: 16, right: 16, width: 28, height: 28, borderTop: `4px solid ${secondary}`, borderRight: `4px solid ${secondary}`, borderRadius: '0 8px 0 0', opacity: 0.85 }} />
    <div style={{ position: 'absolute', bottom: 16, left: 16, width: 28, height: 28, borderBottom: `4px solid ${secondary}`, borderLeft: `4px solid ${secondary}`, borderRadius: '0 0 0 8px', opacity: 0.85 }} />
    <div style={{ position: 'absolute', bottom: 16, right: 16, width: 28, height: 28, borderBottom: `4px solid ${accent}`, borderRight: `4px solid ${accent}`, borderRadius: '0 0 8px 0', opacity: 0.85 }} />
    {children}
  </div>
);

/**
 * Karakter ile sahne nesnesi veya iki panel arasında akan parlak yön/sinyal oku.
 */
const FlowConnectorArrow = ({ frame, fps, accent, secondary }) => {
  const t = frame / fps;
  const pulsePos = (t * 68) % 64;
  return (
    <svg viewBox="0 0 92 92" width="74" height="74" style={{ flexShrink: 0, zIndex: 3 }}>
      <circle cx="46" cy="46" r="34" fill={accent} opacity="0.16" />
      <circle cx="46" cy="46" r="24" fill="rgba(15,23,42,0.45)" stroke={accent} strokeWidth="2.5" />
      <line x1="22" y1="46" x2="62" y2="46" stroke={accent} strokeWidth="5.5" strokeLinecap="round" />
      <polyline points="50,34 64,46 50,58" fill="none" stroke="#FDE047" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={14 + pulsePos} cy="46" r="5" fill="#FDE047" opacity="0.92" />
      <circle cx={46} cy={46} r={34 + Math.sin(t * 4) * 3} fill="none" stroke={secondary} strokeWidth="2" strokeDasharray="7 7" opacity="0.55" />
    </svg>
  );
};

/**
 * Alt-orta güvenli alanda boşluğu dolduran canlı görsel gösterge paneli:
 * hareketli seviye barı, canlı değer, mini dalga grafiği ve 3 adımlı neden→sonuç akış zinciri.
 */
const LiveMetricDock = ({ metric, cameo, frame, fps, accent, secondary, hlBg, hlText, isDark }) => {
  const t = frame / fps;
  const enter = spring({ frame: Math.max(0, frame - 4), fps, config: { damping: 14, stiffness: 140 } });
  const m = metric && typeof metric === 'object'
    ? metric
    : { label: 'SIGNAL', value: '90%', meter: 0.85, flow: ['INPUT', 'SHIFT', 'RESULT'], activeStep: 1 };
  const targetPct = Math.max(0.25, Math.min(0.98, Number(m.meter) || 0.8));
  const fillPct = Math.min(98, Math.round((targetPct * enter + Math.sin(t * 2.5) * 0.025) * 100));
  const flowSteps = Array.isArray(m.flow) && m.flow.length >= 3 ? m.flow.slice(0, 3) : ['START', 'SHIFT', 'RESULT'];
  const activeIdx = Math.max(0, Math.min(2, Number(m.activeStep) || 0));

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        borderRadius: 28,
        padding: '18px 24px',
        boxSizing: 'border-box',
        background: isDark
          ? `linear-gradient(135deg, rgba(15, 23, 42, 0.82) 0%, rgba(15, 23, 42, 0.58) 100%)`
          : 'rgba(255, 255, 255, 0.90)',
        border: `2px solid ${accent}5C`,
        boxShadow: isDark
          ? `0 18px 44px rgba(2, 6, 23, 0.55), inset 0 0 28px ${accent}18`
          : '0 14px 34px rgba(15, 23, 42, 0.10)',
        display: 'flex',
        alignItems: 'center',
        gap: 20,
        transform: `translateY(${((1 - enter) * 24).toFixed(1)}px)`,
        opacity: 0.35 + 0.65 * Math.min(1, enter * 1.4)
      }}
    >
      {/* Optional Host Reaction Cameo on technical dual-object scenes */}
      {cameo && (
        <div
          style={{
            width: 132,
            height: 132,
            borderRadius: '50%',
            flexShrink: 0,
            border: `3.5px solid ${accent}`,
            background: `radial-gradient(circle, ${accent}30 0%, rgba(15,23,42,0.85) 75%)`,
            overflow: 'hidden',
            boxShadow: `0 0 26px ${accent}44`
          }}
        >
          <IllustrationMotif
            motif="character"
            frame={frame}
            fps={fps}
            accent={cameo.color || accent}
            secondary={secondary}
            emotion={cameo.emotion || 'focused'}
            pose={cameo.pose || 'thinking_chin'}
          />
        </div>
      )}

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 14, minWidth: 0 }}>
        {/* Row 1: Metric Label + Bold Glowing Value + Live Pulse Bars */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span
              style={{
                width: 12,
                height: 12,
                borderRadius: '50%',
                backgroundColor: hlBg,
                boxShadow: `0 0 12px ${hlBg}`,
                display: 'inline-block'
              }}
            />
            <span
              style={{
                fontSize: 22,
                fontWeight: 800,
                letterSpacing: '0.07em',
                color: isDark ? '#E2E8F0' : '#1E293B',
                textTransform: 'uppercase'
              }}
            >
              {m.label}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            {/* Mini animated live waveform bars */}
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height: 26 }}>
              {[0, 1, 2, 3, 4].map((i) => {
                const bh = 8 + Math.round(18 * Math.abs(Math.sin(t * 5.6 + i * 0.9)));
                return (
                  <div
                    key={i}
                    style={{
                      width: 6,
                      height: bh,
                      borderRadius: 4,
                      backgroundColor: i % 2 === 0 ? accent : secondary
                    }}
                  />
                );
              })}
            </div>
            <span
              style={{
                fontSize: 24,
                fontWeight: 900,
                padding: '4px 14px',
                borderRadius: 12,
                backgroundColor: hlBg,
                color: hlText,
                letterSpacing: '0.04em'
              }}
            >
              {m.value}
            </span>
          </div>
        </div>

        {/* Row 2: Glowing Animated Level Meter */}
        <div
          style={{
            width: '100%',
            height: 14,
            borderRadius: 999,
            backgroundColor: isDark ? 'rgba(148, 163, 184, 0.22)' : 'rgba(15, 23, 42, 0.12)',
            overflow: 'hidden',
            position: 'relative'
          }}
        >
          <div
            style={{
              width: `${fillPct}%`,
              height: '100%',
              borderRadius: 999,
              background: `linear-gradient(90deg, ${accent} 0%, ${secondary} 65%, ${hlBg} 100%)`,
              boxShadow: `0 0 18px ${accent}88`
            }}
          />
        </div>

        {/* Row 3: 3-Node Animated Cause -> Effect Flow Chain */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          {flowSteps.map((label, sIdx) => {
            const isCurrent = sIdx === activeIdx;
            const isPast = sIdx < activeIdx;
            return (
              <React.Fragment key={sIdx}>
                <div
                  style={{
                    flex: 1,
                    textAlign: 'center',
                    padding: '8px 10px',
                    borderRadius: 12,
                    fontSize: 18,
                    fontWeight: 900,
                    letterSpacing: '0.04em',
                    textTransform: 'uppercase',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    backgroundColor: isCurrent
                      ? accent
                      : isPast
                        ? `${accent}30`
                        : (isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.07)'),
                    color: isCurrent
                      ? '#0F172A'
                      : (isDark ? '#F8FAFC' : '#0F172A'),
                    border: isCurrent ? `2px solid #FFFFFF` : `1.5px solid ${accent}44`
                  }}
                >
                  {label}
                </div>
                {sIdx < 2 && (
                  <span style={{ fontSize: 22, fontWeight: 900, color: hlBg, flexShrink: 0 }}>
                    →
                  </span>
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>
    </div>
  );
};

/**
 * Şablonsuz, sahneye göre özgürce değişen 5 tam ekran katmanlı kompozisyon düzeni.
 * Sabit üst hook başlığı kaldırıldığı için sahne büyük çizimler, akış okları, yüksek kontrastlı
 * kinetik tipografi ve canlı alt-orta gösterge paneliyle dikey kanvası (y: 150..1450) dolu dolu kullanır;
 * TÜM metin ve kritik öğeler Reels/Shorts/TikTok güvenli alanı içinde kalır
 * (x: 64..960, y: 150..1450 => sağ >= 120px, alt >= 470px, üst >= 150px).
 */
const FreeformScene = ({ block, theme }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const durFrames = Math.max(12, Number(block.durationInFrames) || 60);

  const isDark = theme && typeof theme.is_dark === 'boolean' ? theme.is_dark : true;
  const accent = block.accent_color || (theme && theme.accent_color) || '#38BDF8';
  const secondary = (theme && theme.secondary_color) || '#34D399';
  const textColor = (theme && theme.text_color) || (isDark ? '#F8FAFC' : '#0F172A');
  const hlBg = block.highlight_color || (theme && theme.highlight_bg) || '#FACC15';
  const hlText = block.highlight_text || (theme && theme.highlight_text) || '#0F172A';

  const enter = spring({ frame, fps, config: { damping: 15, stiffness: 120 } });
  const exitOpacity = interpolate(frame, [Math.max(1, durFrames - 7), durFrames], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp'
  });
  const fadeOpacity = interpolate(frame, [0, 6], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp'
  }) * exitOpacity;

  const cam = computeCameraTransform(block.camera_motion || 'parallax_depth', frame, durFrames, fps);
  const compMode = block.composition_mode || 'hero_center_open';
  const tags = Array.isArray(block.action_tags) && block.action_tags.length
    ? block.action_tags
    : (block.callout_badge ? [{ text: block.callout_badge, kind: 'status' }] : []);

  const illustrations = Array.isArray(block.illustrations) ? block.illustrations : [];
  const primaryIl = illustrations[0] || { motif: 'spark_gear', color: accent };
  const secondaryIl = illustrations.find((il, i) => i > 0 && il.motif !== 'badge') || null;
  const emotion = primaryIl.emotion || block.character_emotion || 'curious';
  const pose = primaryIl.pose || block.character_pose || 'point_side';
  const fullWidthMotif = primaryIl.motif === 'traffic_scene' || primaryIl.motif === 'process_timeline';

  const safeLeft = FREEFORM_SAFE_BOUNDS.xMin;
  const safeW = FREEFORM_SAFE_BOUNDS.width;

  const renderDualStage = (primaryWidth = '45%', secondaryWidth = '45%') => {
    if (fullWidthMotif || !secondaryIl) {
      return (
        <div style={{ width: '94%', height: '92%', position: 'relative', zIndex: 2 }}>
          <IllustrationMotif
            motif={primaryIl.motif}
            frame={frame}
            fps={fps}
            accent={primaryIl.color || accent}
            secondary={secondary}
            emotion={emotion}
            pose={pose}
          />
        </div>
      );
    }
    return (
      <>
        <div style={{ width: primaryWidth, height: '90%', position: 'relative', zIndex: 2 }}>
          <IllustrationMotif
            motif={primaryIl.motif}
            frame={frame}
            fps={fps}
            accent={primaryIl.color || accent}
            secondary={secondary}
            emotion={emotion}
            pose={pose}
          />
        </div>
        <FlowConnectorArrow frame={frame} fps={fps} accent={accent} secondary={secondary} />
        <div style={{ width: secondaryWidth, height: '88%', position: 'relative', zIndex: 2 }}>
          <IllustrationMotif
            motif={secondaryIl.motif}
            frame={frame}
            fps={fps}
            accent={secondaryIl.color || secondary}
            secondary={accent}
            emotion={emotion}
            pose={pose}
          />
        </div>
      </>
    );
  };

  const dockEl = (
    <div
      style={{
        position: 'absolute',
        left: safeLeft,
        top: 1205,
        width: safeW,
        height: 225
      }}
    >
      <LiveMetricDock
        metric={block.scene_metric}
        cameo={block.character_cameo}
        frame={frame}
        fps={fps}
        accent={accent}
        secondary={secondary}
        hlBg={hlBg}
        hlText={hlText}
        isDark={isDark}
      />
    </div>
  );

  return (
    <AbsoluteFill style={{ opacity: fadeOpacity, fontFamily: "'Segoe UI', Arial, sans-serif" }}>
      {/* Per-scene atmospheric glow wash */}
      {Boolean(block.scene_bg_tint) && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: `radial-gradient(ellipse at 50% 42%, ${block.scene_bg_tint}${isDark ? '74' : '30'} 0%, transparent 72%)`,
            pointerEvents: 'none'
          }}
        />
      )}

      {/* 1) HERO CENTER OPEN — Büyük katmanlı sahne paneli + kalın kinetik yazı + canlı gösterge */}
      {compMode === 'hero_center_open' && (
        <>
          <div
            style={{
              position: 'absolute',
              left: safeLeft,
              top: 155,
              width: safeW,
              height: 62,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <ActionTagStrip tags={tags} frame={frame} fps={fps} hlBg={hlBg} hlText={hlText} />
          </div>

          <div
            style={{
              position: 'absolute',
              left: safeLeft,
              top: 235,
              width: safeW,
              height: 640,
              transform: `translate3d(${cam.tx.toFixed(1)}px, ${((1 - enter) * 36 + cam.ty).toFixed(1)}px, 0) scale(${cam.scale.toFixed(3)})`
            }}
          >
            <VisualStagePanel accent={accent} secondary={secondary} isDark={isDark} style={{ width: '100%', height: '100%', padding: '24px 20px', boxSizing: 'border-box' }}>
              {renderDualStage('44%', '46%')}
            </VisualStagePanel>
          </div>

          <div
            style={{
              position: 'absolute',
              left: safeLeft,
              top: 900,
              width: safeW,
              height: 285,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <KineticPhraseBlock
              chunks={block.phraseChunks}
              fallbackTokens={block.tokens}
              frame={frame}
              fps={fps}
              textColor={textColor}
              hlBg={hlBg}
              hlText={hlText}
              isDark={isDark}
              fontSize={60}
            />
          </div>

          {dockEl}
        </>
      )}

      {/* 2) KINETIC TYPE LEAD — Üstte dev vurgulu kinetik tipografi + ortada dev katmanlı sahne + altta canlı gösterge */}
      {compMode === 'kinetic_type_lead' && (
        <>
          <div
            style={{
              position: 'absolute',
              left: safeLeft,
              top: 155,
              width: safeW,
              height: 320,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 20
            }}
          >
            <ActionTagStrip tags={tags} frame={frame} fps={fps} hlBg={hlBg} hlText={hlText} />
            <KineticPhraseBlock
              chunks={block.phraseChunks}
              fallbackTokens={block.tokens}
              frame={frame}
              fps={fps}
              textColor={textColor}
              hlBg={hlBg}
              hlText={hlText}
              isDark={isDark}
              fontSize={62}
            />
          </div>

          <div
            style={{
              position: 'absolute',
              left: safeLeft,
              top: 495,
              width: safeW,
              height: 690,
              transform: `translate3d(${cam.tx.toFixed(1)}px, ${((1 - enter) * 42 + cam.ty).toFixed(1)}px, 0) scale(${cam.scale.toFixed(3)})`
            }}
          >
            <VisualStagePanel accent={accent} secondary={secondary} isDark={isDark} style={{ width: '100%', height: '100%', padding: '26px 20px', boxSizing: 'border-box' }}>
              {renderDualStage('44%', '46%')}
            </VisualStagePanel>
          </div>

          {dockEl}
        </>
      )}

      {/* 3) SPLIT VERSUS — Yan yana iki parlak etkileşimli sahne paneli + akan merkez oku + kinetik yazı + canlı gösterge */}
      {compMode === 'split_versus' && (
        <>
          <div
            style={{
              position: 'absolute',
              left: safeLeft,
              top: 155,
              width: safeW,
              height: 62,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <ActionTagStrip tags={tags} frame={frame} fps={fps} hlBg={hlBg} hlText={hlText} />
          </div>

          <div
            style={{
              position: 'absolute',
              left: safeLeft,
              top: 235,
              width: safeW,
              height: 640,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 14,
              transform: `translate3d(${cam.tx.toFixed(1)}px, ${cam.ty.toFixed(1)}px, 0) scale(${cam.scale.toFixed(3)})`
            }}
          >
            <VisualStagePanel accent={accent} secondary={secondary} isDark={isDark} style={{ flex: 1, height: '100%', padding: 18, boxSizing: 'border-box' }}>
              <div style={{ width: '96%', height: '90%', position: 'relative', zIndex: 2 }}>
                <IllustrationMotif
                  motif={primaryIl.motif}
                  frame={frame}
                  fps={fps}
                  accent={primaryIl.color || accent}
                  secondary={secondary}
                  emotion={emotion}
                  pose={pose}
                />
              </div>
            </VisualStagePanel>

            <FlowConnectorArrow frame={frame} fps={fps} accent={accent} secondary={secondary} />

            <VisualStagePanel accent={secondary} secondary={accent} isDark={isDark} style={{ flex: 1, height: '100%', padding: 18, boxSizing: 'border-box' }}>
              <div style={{ width: '96%', height: '90%', position: 'relative', zIndex: 2 }}>
                <IllustrationMotif
                  motif={(secondaryIl && secondaryIl.motif) || 'comparison_bars'}
                  frame={frame}
                  fps={fps}
                  accent={(secondaryIl && secondaryIl.color) || secondary}
                  secondary={accent}
                  emotion={emotion}
                  pose={pose}
                />
              </div>
            </VisualStagePanel>
          </div>

          <div
            style={{
              position: 'absolute',
              left: safeLeft,
              top: 900,
              width: safeW,
              height: 285,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <KineticPhraseBlock
              chunks={block.phraseChunks}
              fallbackTokens={block.tokens}
              frame={frame}
              fps={fps}
              textColor={textColor}
              hlBg={hlBg}
              hlText={hlText}
              isDark={isDark}
              fontSize={58}
            />
          </div>

          {dockEl}
        </>
      )}

      {/* 4) EDITORIAL OFFSET — Sol karakter/hero kartı + sağ kinetik yazı + orta-alt geniş konu sahnesi + canlı gösterge */}
      {compMode === 'editorial_offset' && (
        <>
          <div
            style={{
              position: 'absolute',
              left: safeLeft,
              top: 165,
              width: 420,
              height: 505,
              transform: `translate3d(${cam.tx.toFixed(1)}px, ${((1 - enter) * 30 + cam.ty).toFixed(1)}px, 0) scale(${cam.scale.toFixed(3)})`
            }}
          >
            <VisualStagePanel accent={accent} secondary={secondary} isDark={isDark} style={{ width: '100%', height: '100%', padding: 16, boxSizing: 'border-box' }}>
              <div style={{ width: '96%', height: '92%', position: 'relative', zIndex: 2 }}>
                <IllustrationMotif
                  motif={primaryIl.motif}
                  frame={frame}
                  fps={fps}
                  accent={primaryIl.color || accent}
                  secondary={secondary}
                  emotion={emotion}
                  pose={pose}
                />
              </div>
            </VisualStagePanel>
          </div>

          <div
            style={{
              position: 'absolute',
              left: safeLeft + 448,
              top: 175,
              width: safeW - 448,
              height: 485,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-start',
              justifyContent: 'center',
              gap: 22
            }}
          >
            <ActionTagStrip tags={tags} frame={frame} fps={fps} align="left" hlBg={hlBg} hlText={hlText} />
            <KineticPhraseBlock
              chunks={block.phraseChunks}
              fallbackTokens={block.tokens}
              frame={frame}
              fps={fps}
              textColor={textColor}
              hlBg={hlBg}
              hlText={hlText}
              isDark={isDark}
              align="left"
              fontSize={50}
            />
          </div>

          <div
            style={{
              position: 'absolute',
              left: safeLeft,
              top: 695,
              width: safeW,
              height: 488
            }}
          >
            <VisualStagePanel accent={secondary} secondary={accent} isDark={isDark} style={{ width: '100%', height: '100%', padding: '20px 28px', boxSizing: 'border-box' }}>
              <div style={{ width: '92%', height: '92%', position: 'relative', zIndex: 2 }}>
                <IllustrationMotif
                  motif={(secondaryIl && secondaryIl.motif) || 'spark_gear'}
                  frame={frame}
                  fps={fps}
                  accent={(secondaryIl && secondaryIl.color) || secondary}
                  secondary={accent}
                  emotion={emotion}
                  pose={pose}
                />
              </div>
            </VisualStagePanel>
          </div>

          {dockEl}
        </>
      )}

      {/* 5) FOCUS CALLOUT — Dönen dramatik odak halkalı katmanlı sahne + kinetik yazı + canlı gösterge */}
      {compMode === 'focus_callout' && (
        <>
          <div
            style={{
              position: 'absolute',
              left: safeLeft,
              top: 155,
              width: safeW,
              height: 62,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <ActionTagStrip tags={tags} frame={frame} fps={fps} hlBg={hlBg} hlText={hlText} />
          </div>

          <div
            style={{
              position: 'absolute',
              left: safeLeft,
              top: 235,
              width: safeW,
              height: 640,
              transform: `translate3d(${cam.tx.toFixed(1)}px, ${cam.ty.toFixed(1)}px, 0) scale(${cam.scale.toFixed(3)})`
            }}
          >
            <VisualStagePanel accent={accent} secondary={secondary} isDark={isDark} style={{ width: '100%', height: '100%', padding: '24px 20px', boxSizing: 'border-box' }}>
              <div
                style={{
                  position: 'absolute',
                  width: 540,
                  height: 540,
                  borderRadius: '50%',
                  border: `3.5px dashed ${accent}66`,
                  transform: `rotate(${(t * 16).toFixed(1)}deg)`,
                  pointerEvents: 'none'
                }}
              />
              {renderDualStage('44%', '46%')}
            </VisualStagePanel>
          </div>

          <div
            style={{
              position: 'absolute',
              left: safeLeft,
              top: 900,
              width: safeW,
              height: 285,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <KineticPhraseBlock
              chunks={block.phraseChunks}
              fallbackTokens={block.tokens}
              frame={frame}
              fps={fps}
              textColor={textColor}
              hlBg={hlBg}
              hlText={hlText}
              isDark={isDark}
              fontSize={60}
            />
          </div>

          {dockEl}
        </>
      )}
    </AbsoluteFill>
  );
};

export const StoryboardVideo = (props) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const theme = (props && props.theme) || DEFAULT_STORYBOARD_PROPS.theme;
  const blocks = Array.isArray(props && props.blocks) && props.blocks.length
    ? props.blocks
    : DEFAULT_STORYBOARD_PROPS.blocks;

  return (
    <AbsoluteFill>
      <DynamicAtmosphereBackdrop frame={frame} fps={fps} theme={theme} />

      {blocks.map((block, idx) => (
        <Sequence
          key={idx}
          from={Math.max(0, Math.round(Number(block.fromFrame) || 0))}
          durationInFrames={Math.max(12, Math.round(Number(block.durationInFrames) || 60))}
        >
          <FreeformScene block={block} theme={theme} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
