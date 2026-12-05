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

export const FIXED_SUBTITLE_ANCHOR = Object.freeze({
  xMin: 64,
  xMax: 960,
  yMin: 910,
  yMax: 1185,
  width: 896,
  height: 275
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
  const chunkTokens = Array.isArray(active.tokens) ? active.tokens : [];
  // Kümülatif kelime akışı: okunmadan hemen önce (revealFrame) giren her kelime
  // blok sonuna dek ekranda kalır; yeni kelime yanına eklenir.
  let activeWordIdx = 0;
  for (let i = 0; i < chunkTokens.length; i++) {
    const rev = Number.isFinite(chunkTokens[i].revealFrame) ? chunkTokens[i].revealFrame : i * 6;
    if (localFrame >= rev) activeWordIdx = i;
  }

  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignContent: 'center',
        alignItems: 'center',
        justifyContent: align === 'left' ? 'flex-start' : 'center',
        gap: '12px 16px',
        width: '100%'
      }}
    >
      {chunkTokens.map((tok, idx) => {
        const revealAt = Number.isFinite(tok.revealFrame) ? tok.revealFrame : idx * 6;
        if (localFrame < revealAt) return null;

        const wordAge = Math.max(0, localFrame - revealAt);
        const wordPop = spring({
          frame: wordAge,
          fps,
          config: { damping: 13, stiffness: 230 }
        });
        const isCurrentWord = idx === activeWordIdx;
        const hlPop = tok.isHighlighted
          ? spring({
            frame: Math.max(0, localFrame - (Number.isFinite(tok.chunkAppearFrame) ? tok.chunkAppearFrame : revealAt)),
            fps,
            config: { damping: 12, stiffness: 210 }
          })
          : 0;
        const lit = tok.isHighlighted && hlPop > 0.04;
        const tilt = lit && tok.isNumber ? '-2deg' : (lit ? (idx % 2 === 0 ? '-1.2deg' : '1.1deg') : '0deg');
        const scale = lit
          ? (0.86 + 0.16 * hlPop)
          : (isCurrentWord ? (0.94 + 0.09 * wordPop) : 1.0);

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
              padding: lit ? '7px 20px' : '4px 5px',
              borderRadius: lit ? 18 : 0,
              backgroundColor: lit ? hlBg : 'transparent',
              border: lit ? '2px solid rgba(255,255,255,0.45)' : 'none',
              boxShadow: lit ? `0 12px 32px ${hlBg}88, 0 0 18px ${hlBg}55` : 'none',
              textShadow: lit
                ? 'none'
                : (isDark
                  ? '0 6px 24px rgba(0,0,0,0.85), 0 2px 5px rgba(0,0,0,0.94)'
                  : '0 4px 16px rgba(255,255,255,0.92)'),
              opacity: Math.min(1, 0.35 + 0.65 * wordPop),
              transform: `translateY(${((1 - wordPop) * 14).toFixed(1)}px) scale(${scale.toFixed(3)}) rotate(${tilt})`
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
 * Her saniye (~1.0s) konuşmadaki kelime/kavramla birlikte sahneye giren canlı hareket efektleri
 * ve konuya uygun mini görsel vuruş şeridi (sahnelerin 3-4 saniye donuk kalmasını engeller).
 */
const VisualBeatOverlay = ({ beat, frame, fps, accent, secondary, hlBg, hlText, isDark }) => {
  if (!beat) return null;
  const localF = Math.max(0, frame - (beat.fromFrame || 0));
  const t = localF / Math.max(1, fps);
  const pop = spring({ frame: localF, fps, config: { damping: 13, stiffness: 190 } });
  const ringR = 54 + Math.min(190, t * 145);
  const ringOp = Math.max(0, 0.44 * (1 - Math.min(1, t * 0.9)));

  return (
    <>
      {/* Per-second ambient kinetic motion effect inside stage */}
      <svg
        viewBox="0 0 860 540"
        width="100%"
        height="100%"
        style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 1 }}
      >
        {beat.effect === 'pulse_ring' && (
          <>
            <circle cx="620" cy="250" r={ringR} fill="none" stroke={accent} strokeWidth="4" opacity={ringOp} />
            <circle cx="620" cy="250" r={ringR * 0.65} fill="none" stroke={hlBg} strokeWidth="3" opacity={ringOp * 0.9} />
          </>
        )}
        {beat.effect === 'spark_burst' && (
          <g transform="translate(640, 220)" opacity={Math.max(0, 0.68 - t * 0.55)}>
            {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
              <line
                key={deg}
                x1="0"
                y1={-48 - t * 38}
                x2="0"
                y2={-78 - t * 62}
                stroke={deg % 90 === 0 ? hlBg : accent}
                strokeWidth="5"
                strokeLinecap="round"
                transform={`rotate(${deg})`}
              />
            ))}
          </g>
        )}
        {beat.effect === 'arrow_sweep' && (
          <g transform={`translate(${(-120 + Math.min(720, t * 680)).toFixed(1)}, 0)`} opacity={Math.max(0, 0.52 - t * 0.4)}>
            <line x1="80" y1="86" x2="210" y2="86" stroke={hlBg} strokeWidth="5" strokeLinecap="round" />
            <polyline points="194,72 214,86 194,100" fill="none" stroke={hlBg} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        )}
        {beat.effect === 'wave_ripple' && (
          <path
            d={`M 30 ${420 + Math.sin(t * 7) * 14} Q 240 ${375 - Math.cos(t * 6) * 18} 450 ${420 + Math.sin(t * 6) * 14} T 830 ${410 - Math.sin(t * 5) * 14}`}
            fill="none"
            stroke={secondary}
            strokeWidth="4.5"
            strokeDasharray="12 10"
            opacity="0.48"
          />
        )}
      </svg>

      {/* Bottom-inner dynamic per-second concept chip + live micro SVG */}
      <div
        style={{
          position: 'absolute',
          bottom: 18,
          right: 22,
          zIndex: 5,
          display: 'inline-flex',
          alignItems: 'center',
          gap: 12,
          padding: '8px 16px 8px 10px',
          borderRadius: 999,
          backgroundColor: isDark ? 'rgba(2, 6, 23, 0.80)' : 'rgba(255, 255, 255, 0.92)',
          border: `2px solid ${accent}88`,
          boxShadow: `0 10px 26px rgba(2, 6, 23, 0.45), 0 0 14px ${accent}44`,
          transform: `translateY(${((1 - pop) * 18).toFixed(1)}px) scale(${(0.88 + 0.12 * pop).toFixed(3)})`,
          opacity: Math.min(1, 0.35 + 0.65 * pop)
        }}
      >
        <div
          style={{
            width: 40,
            height: 40,
            borderRadius: '50%',
            backgroundColor: `${accent}24`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 4,
            boxSizing: 'border-box'
          }}
        >
          <IllustrationMotif motif={beat.motif} frame={frame} fps={fps} accent={accent} secondary={secondary} />
        </div>
        <span
          style={{
            fontSize: 19,
            fontWeight: 900,
            letterSpacing: '0.06em',
            color: isDark ? '#F8FAFC' : '#0F172A',
            textTransform: 'uppercase'
          }}
        >
          {beat.keyword}
        </span>
        <span
          style={{
            width: 10,
            height: 10,
            borderRadius: '50%',
            backgroundColor: hlBg,
            boxShadow: `0 0 10px ${hlBg}`
          }}
        />
      </div>
    </>
  );
};

/**
 * Katmanlı, parlak kenarlı ve köşe vurgulu görsel sahne paneli —
 * çizimleri boşlukta küçük yüzer gibi bırakmak yerine büyük, derin ve sinematik sunar.
 */
const VisualStagePanel = ({ children, accent, secondary, isDark, organic = true, style = {} }) => (
  <div
    style={{
      position: 'relative',
      borderRadius: organic ? 40 : 30,
      background: isDark
        ? `linear-gradient(155deg, rgba(15, 23, 42, 0.66) 0%, rgba(15, 23, 42, 0.38) 55%, ${accent}16 100%)`
        : `linear-gradient(155deg, rgba(255, 255, 255, 0.90) 0%, rgba(248, 250, 252, 0.78) 100%)`,
      border: `2px solid ${accent}${organic ? '4A' : '66'}`,
      boxShadow: isDark
        ? `0 24px 64px rgba(2, 6, 23, 0.52), inset 0 0 44px ${accent}18`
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
        background: `radial-gradient(ellipse at 50% 45%, ${accent}24 0%, ${secondary}12 48%, transparent 76%)`,
        pointerEvents: 'none'
      }}
    />
    {/* Subtle organic top light sheen OR crisp data-spotlight corner brackets */}
    {organic ? (
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: '14%',
          width: '72%',
          height: 3,
          borderRadius: 999,
          background: `linear-gradient(90deg, transparent 0%, ${accent}99 50%, transparent 100%)`,
          pointerEvents: 'none'
        }}
      />
    ) : (
      <>
        <div style={{ position: 'absolute', top: 16, left: 16, width: 26, height: 26, borderTop: `3.5px solid ${accent}`, borderLeft: `3.5px solid ${accent}`, borderRadius: '8px 0 0 0', opacity: 0.8 }} />
        <div style={{ position: 'absolute', top: 16, right: 16, width: 26, height: 26, borderTop: `3.5px solid ${secondary}`, borderRight: `3.5px solid ${secondary}`, borderRadius: '0 8px 0 0', opacity: 0.8 }} />
        <div style={{ position: 'absolute', bottom: 16, left: 16, width: 26, height: 26, borderBottom: `3.5px solid ${secondary}`, borderLeft: `3.5px solid ${secondary}`, borderRadius: '0 0 0 8px', opacity: 0.8 }} />
        <div style={{ position: 'absolute', bottom: 16, right: 16, width: 26, height: 26, borderBottom: `3.5px solid ${accent}`, borderRight: `3.5px solid ${accent}`, borderRadius: '0 0 8px 0', opacity: 0.8 }} />
      </>
    )}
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
 * Alt-orta güvenli alanda anlatılan konunun doğasına uygun akış şeridi:
 * - Biyoloji, sağlık, sakinlik ve hikâye konularında yapay oyun/telemetri çubuğu koymaz;
 *   yalnızca doğal kavram akışı (ör. Cold Water → Face Contact → Reflex) ve organik dalga çizgisi gösterir.
 * - Yalnızca senaryoda gerçek sayısal veri/karşılaştırma olduğunda veri vurgusunu gösterir.
 */
const LiveMetricDock = ({ metric, liveStep, cameo, frame, fps, accent, secondary, hlBg, hlText, isDark }) => {
  const t = frame / fps;
  const enter = spring({ frame: Math.max(0, frame), fps, config: { damping: 16, stiffness: 180 } });
  const m = metric && typeof metric === 'object'
    ? metric
    : { label: 'STORY FLOW', value: '', real_stat: '', show_telemetry_bar: false, flow: ['START', 'EFFECT', 'INSIGHT'], activeStep: 1 };
  const isDataMode = Boolean(m.show_telemetry_bar && m.real_stat);
  const flowSteps = Array.isArray(m.flow) && m.flow.length >= 3 ? m.flow.slice(0, 3) : ['START', 'EFFECT', 'INSIGHT'];
  const rawStep = Number.isFinite(liveStep) ? liveStep : (Number(m.activeStep) || 0);
  const activeIdx = Math.max(0, Math.min(2, rawStep));

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        borderRadius: 32,
        padding: '20px 26px',
        boxSizing: 'border-box',
        background: isDark
          ? `linear-gradient(135deg, rgba(15, 23, 42, 0.72) 0%, rgba(15, 23, 42, 0.46) 100%)`
          : 'rgba(255, 255, 255, 0.90)',
        border: `2px solid ${accent}48`,
        boxShadow: isDark
          ? `0 18px 44px rgba(2, 6, 23, 0.48), inset 0 0 28px ${accent}14`
          : '0 14px 34px rgba(15, 23, 42, 0.10)',
        display: 'flex',
        alignItems: 'center',
        gap: 20,
        transform: `translateY(${((1 - enter) * 10).toFixed(1)}px)`,
        opacity: 0.92 + 0.08 * Math.min(1, enter)
      }}
    >
      {/* Optional Host Reaction Cameo on dual-object scenes */}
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

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 16, minWidth: 0 }}>
        {/* Row 1: Natural editorial heading + real spoken stat ONLY if present in script */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span
              style={{
                width: 11,
                height: 11,
                borderRadius: '50%',
                backgroundColor: accent,
                boxShadow: `0 0 12px ${accent}`,
                display: 'inline-block'
              }}
            />
            <span
              style={{
                fontSize: 21,
                fontWeight: 800,
                letterSpacing: '0.07em',
                color: isDark ? '#E2E8F0' : '#1E293B',
                textTransform: 'uppercase'
              }}
            >
              {m.label}
            </span>
          </div>

          {Boolean(m.real_stat) && (
            <span
              style={{
                fontSize: 22,
                fontWeight: 900,
                padding: '4px 16px',
                borderRadius: 999,
                backgroundColor: hlBg,
                color: hlText,
                letterSpacing: '0.04em'
              }}
            >
              {m.real_stat}
            </span>
          )}
        </div>

        {/* Row 2: 3-Step Natural Cause -> Effect Story Progression Pills */}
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
                    padding: '10px 12px',
                    borderRadius: 16,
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
                        ? `${accent}2E`
                        : (isDark ? 'rgba(255,255,255,0.07)' : 'rgba(15,23,42,0.06)'),
                    color: isCurrent
                      ? '#0F172A'
                      : (isDark ? '#F8FAFC' : '#0F172A'),
                    border: isCurrent ? `2px solid #FFFFFF` : `1.5px solid ${accent}40`
                  }}
                >
                  {label}
                </div>
                {sIdx < 2 && (
                  <span style={{ fontSize: 22, fontWeight: 900, color: accent, flexShrink: 0, opacity: 0.9 }}>
                    →
                  </span>
                )}
              </React.Fragment>
            );
          })}
        </div>

        {/* Row 3: Soft organic flowing wave accent (OR data bar strictly on numeric data scenes) */}
        {isDataMode ? (
          <div
            style={{
              width: '100%',
              height: 10,
              borderRadius: 999,
              backgroundColor: isDark ? 'rgba(148, 163, 184, 0.20)' : 'rgba(15, 23, 42, 0.12)',
              overflow: 'hidden'
            }}
          >
            <div
              style={{
                width: `${Math.min(95, 58 + activeIdx * 18)}%`,
                height: '100%',
                borderRadius: 999,
                background: `linear-gradient(90deg, ${accent} 0%, ${secondary} 65%, ${hlBg} 100%)`
              }}
            />
          </div>
        ) : (
          <svg viewBox="0 0 760 22" width="100%" height="18" style={{ opacity: 0.65 }}>
            <path
              d={`M 4 ${11 + Math.sin(t * 2.2) * 5} Q 190 ${2 - Math.cos(t * 2.0) * 6} 380 ${11 + Math.sin(t * 2.2) * 5} T 756 ${11 - Math.sin(t * 2.0) * 5}`}
              fill="none"
              stroke={accent}
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            <circle cx={40 + ((t * 140) % 680)} cy={11 + Math.sin(t * 3.5) * 4} r="5" fill={secondary} />
          </svg>
        )}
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

  const enter = spring({ frame, fps, config: { damping: 16, stiffness: 160 } });
  // Soluk/sönük ara kare YOK ve kapanışta yarım/sönük kesim YOK:
  // İlk sahne 0. kareden %100 parlaklıkta başlar; sonraki sahneler %94→%100 pürüzsüz oturur;
  // hiçbir sahne çıkışta kararmaz ve son sahne bitişe dek %100 net kalır.
  const isFirst = Boolean(block.isFirst || block.index === 0);
  const fadeOpacity = isFirst
    ? 1
    : interpolate(frame, [0, 3], [0.94, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp'
    });
  const isOrganic = block.visual_language !== 'data_spotlight';

  const cam = computeCameraTransform(block.camera_motion || 'parallax_depth', frame, durFrames, fps);
  const compMode = block.composition_mode || 'hero_center_open';
  const tags = Array.isArray(block.action_tags) && block.action_tags.length
    ? block.action_tags
    : (block.callout_badge ? [{ text: block.callout_badge, kind: 'status' }] : []);

  const beats = Array.isArray(block.visualBeats) ? block.visualBeats : [];
  let activeBeat = beats.length ? beats[beats.length - 1] : null;
  for (const bt of beats) {
    if (frame >= bt.fromFrame && frame < bt.toFrame) {
      activeBeat = bt;
      break;
    }
  }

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
        <div style={{ width: '94%', height: '90%', position: 'relative', zIndex: 2 }}>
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
        <div style={{ width: primaryWidth, height: '88%', position: 'relative', zIndex: 2 }}>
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
        <div style={{ width: secondaryWidth, height: '86%', position: 'relative', zIndex: 2 }}>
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

  // SABİT, TUTARLI ANA ALTYAZI KONUMU — tüm 5 sahne kompozisyonunda aynı y=910..1185 bandında!
  const fixedSubtitleEl = (
    <div
      style={{
        position: 'absolute',
        left: FIXED_SUBTITLE_ANCHOR.xMin,
        top: FIXED_SUBTITLE_ANCHOR.yMin,
        width: FIXED_SUBTITLE_ANCHOR.width,
        height: FIXED_SUBTITLE_ANCHOR.height,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '0 10px',
        boxSizing: 'border-box',
        zIndex: 8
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
  );

  const dockEl = (
    <div
      style={{
        position: 'absolute',
        left: safeLeft,
        top: 1205,
        width: safeW,
        height: 225,
        zIndex: 6
      }}
    >
      <LiveMetricDock
        metric={block.scene_metric}
        liveStep={activeBeat ? activeBeat.flowStepIndex : undefined}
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

  const beatOverlayEl = (
    <VisualBeatOverlay
      beat={activeBeat}
      frame={frame}
      fps={fps}
      accent={accent}
      secondary={secondary}
      hlBg={hlBg}
      hlText={hlText}
      isDark={isDark}
    />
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

      {/* 1) HERO CENTER OPEN — Büyük katmanlı sahne paneli (155..885) + sabit altyazı (910..1185) + canlı gösterge */}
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
              height: 650,
              transform: `translate3d(${cam.tx.toFixed(1)}px, ${((1 - enter) * 34 + cam.ty).toFixed(1)}px, 0) scale(${cam.scale.toFixed(3)})`
            }}
          >
            <VisualStagePanel organic={isOrganic} accent={accent} secondary={secondary} isDark={isDark} style={{ width: '100%', height: '100%', padding: '24px 20px 64px', boxSizing: 'border-box' }}>
              {renderDualStage('44%', '46%')}
              {beatOverlayEl}
            </VisualStagePanel>
          </div>
        </>
      )}

      {/* 2) KINETIC TYPE LEAD — Üstte dinamik kavram başlık şeridi + dev katmanlı sahne (235..885) + sabit altyazı */}
      {compMode === 'kinetic_type_lead' && (
        <>
          <div
            style={{
              position: 'absolute',
              left: safeLeft,
              top: 155,
              width: safeW,
              height: 66,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 14
            }}
          >
            <ActionTagStrip tags={tags} frame={frame} fps={fps} align="left" hlBg={hlBg} hlText={hlText} />
            {activeBeat && (
              <div
                style={{
                  padding: '9px 20px',
                  borderRadius: 999,
                  backgroundColor: `${accent}24`,
                  border: `2px solid ${accent}88`,
                  color: isDark ? '#F8FAFC' : '#0F172A',
                  fontSize: 20,
                  fontWeight: 900,
                  letterSpacing: '0.06em',
                  textTransform: 'uppercase'
                }}
              >
                ⚡ {activeBeat.keyword}
              </div>
            )}
          </div>

          <div
            style={{
              position: 'absolute',
              left: safeLeft,
              top: 240,
              width: safeW,
              height: 645,
              transform: `translate3d(${cam.tx.toFixed(1)}px, ${((1 - enter) * 38 + cam.ty).toFixed(1)}px, 0) scale(${cam.scale.toFixed(3)})`
            }}
          >
            <VisualStagePanel organic={isOrganic} accent={secondary} secondary={accent} isDark={isDark} style={{ width: '100%', height: '100%', padding: '24px 22px 66px', boxSizing: 'border-box' }}>
              {renderDualStage('44%', '46%')}
              {beatOverlayEl}
            </VisualStagePanel>
          </div>
        </>
      )}

      {/* 3) SPLIT VERSUS — Yan yana iki parlak etkileşimli sahne paneli (235..885) + akan merkez oku + sabit altyazı */}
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
              height: 650,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 14,
              transform: `translate3d(${cam.tx.toFixed(1)}px, ${cam.ty.toFixed(1)}px, 0) scale(${cam.scale.toFixed(3)})`
            }}
          >
            <VisualStagePanel organic={isOrganic} accent={accent} secondary={secondary} isDark={isDark} style={{ flex: 1, height: '100%', padding: '18px 14px 60px', boxSizing: 'border-box' }}>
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

            <VisualStagePanel organic={isOrganic} accent={secondary} secondary={accent} isDark={isDark} style={{ flex: 1, height: '100%', padding: '18px 14px 60px', boxSizing: 'border-box' }}>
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
              {beatOverlayEl}
            </VisualStagePanel>
          </div>
        </>
      )}

      {/* 4) EDITORIAL OFFSET — Üstte asimetrik 2-katmanlı dergi kolajı (155..885) + sabit altyazı (910..1185) */}
      {compMode === 'editorial_offset' && (
        <>
          <div
            style={{
              position: 'absolute',
              left: safeLeft,
              top: 155,
              width: 440,
              height: 365,
              transform: `translate3d(${cam.tx.toFixed(1)}px, ${((1 - enter) * 26 + cam.ty).toFixed(1)}px, 0) scale(${cam.scale.toFixed(3)})`
            }}
          >
            <VisualStagePanel organic={isOrganic} accent={accent} secondary={secondary} isDark={isDark} style={{ width: '100%', height: '100%', padding: 14, boxSizing: 'border-box' }}>
              <div style={{ width: '96%', height: '94%', position: 'relative', zIndex: 2 }}>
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
              left: safeLeft + 462,
              top: 155,
              width: safeW - 462,
              height: 365
            }}
          >
            <VisualStagePanel organic={isOrganic} accent={secondary} secondary={accent} isDark={isDark} style={{ width: '100%', height: '100%', padding: '22px 20px', boxSizing: 'border-box', flexDirection: 'column', justifyContent: 'center', gap: 18 }}>
              <ActionTagStrip tags={tags} frame={frame} fps={fps} hlBg={hlBg} hlText={hlText} />
              {activeBeat && (
                <div style={{ width: 136, height: 112, position: 'relative', zIndex: 2 }}>
                  <IllustrationMotif motif={activeBeat.motif} frame={frame} fps={fps} accent={accent} secondary={secondary} />
                </div>
              )}
              {activeBeat && (
                <div style={{ fontSize: 22, fontWeight: 900, letterSpacing: '0.06em', color: hlBg, textTransform: 'uppercase', zIndex: 2 }}>
                  {activeBeat.keyword}
                </div>
              )}
            </VisualStagePanel>
          </div>

          <div
            style={{
              position: 'absolute',
              left: safeLeft,
              top: 540,
              width: safeW,
              height: 345
            }}
          >
            <VisualStagePanel organic={isOrganic} accent={secondary} secondary={accent} isDark={isDark} style={{ width: '100%', height: '100%', padding: '14px 24px 52px', boxSizing: 'border-box' }}>
              <div style={{ width: '88%', height: '94%', position: 'relative', zIndex: 2 }}>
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
              {beatOverlayEl}
            </VisualStagePanel>
          </div>
        </>
      )}

      {/* 5) FOCUS CALLOUT — Dönen odak halkalı katmanlı sahne (235..885) + sabit altyazı (910..1185) + canlı gösterge */}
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
              height: 650,
              transform: `translate3d(${cam.tx.toFixed(1)}px, ${cam.ty.toFixed(1)}px, 0) scale(${cam.scale.toFixed(3)})`
            }}
          >
            <VisualStagePanel organic={isOrganic} accent={accent} secondary={secondary} isDark={isDark} style={{ width: '100%', height: '100%', padding: '24px 20px 64px', boxSizing: 'border-box' }}>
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
              {beatOverlayEl}
            </VisualStagePanel>
          </div>
        </>
      )}

      {/* Tüm kompozisyonlarda aynı tutarlı sabit konumda (y=910..1185) kümülatif altyazı */}
      {fixedSubtitleEl}

      {/* Alt-orta güvenli alanda (y=1205..1430) canlı gösterge paneli */}
      {dockEl}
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
