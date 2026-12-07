import React from 'react';
import { AbsoluteFill, Sequence, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { IllustrationMotif } from './VectorIllustrations.jsx';
import { InstantVisualScene } from './InstantVisualScene.jsx';
import { EventDramaScene } from './EventDramaScenes.jsx';

export const FREEFORM_SAFE_BOUNDS = Object.freeze({
  xMin: 64,
  xMax: 960,
  yMin: 120,
  yMax: 1665,
  width: 896,
  height: 1545,
  rightMargin: 120,
  bottomMargin: 255
});

export const FIXED_SUBTITLE_ANCHOR = Object.freeze({
  xMin: 64,
  xMax: 960,
  yMin: 1445,
  yMax: 1665,
  width: 896,
  height: 220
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
            top: 0,
            width: 960,
            height: 1720,
            WebkitMaskImage: 'linear-gradient(to bottom, black 52%, transparent 98%)',
            maskImage: 'linear-gradient(to bottom, black 52%, transparent 98%)',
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

      {texture === 'mesh_gradient_studio' && (
        <>
          <div
            style={{
              position: 'absolute',
              left: -180 + Math.sin(t * 0.7) * 70,
              top: -80 + Math.cos(t * 0.6) * 50,
              width: 960,
              height: 960,
              borderRadius: '50%',
              background: `radial-gradient(circle, ${accent}${isDark ? '44' : '26'} 0%, transparent 66%)`,
              filter: 'blur(36px)'
            }}
          />
          <div
            style={{
              position: 'absolute',
              right: -200 + Math.cos(t * 0.8) * 60,
              bottom: 180 + Math.sin(t * 0.6) * 65,
              width: 980,
              height: 980,
              borderRadius: '50%',
              background: `radial-gradient(circle, ${secondary}${isDark ? '42' : '24'} 0%, transparent 68%)`,
              filter: 'blur(42px)'
            }}
          />
        </>
      )}

      {texture === 'warm_paper_grain' && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundImage: `radial-gradient(${accent}${isDark ? '18' : '16'} 1.2px, transparent 1.2px), linear-gradient(180deg, ${accent}${isDark ? '14' : '0E'} 0%, transparent 28%, transparent 72%, ${secondary}${isDark ? '1C' : '12'} 100%)`,
            backgroundSize: '28px 28px, 100% 100%'
          }}
        />
      )}

      {texture === 'diagonal_prism_bands' && (
        <div
          style={{
            position: 'absolute',
            inset: -240,
            transform: `rotate(-24deg) translateX(${(Math.sin(t * 0.7) * 48).toFixed(1)}px)`,
            backgroundImage: `repeating-linear-gradient(90deg, transparent 0px, transparent 120px, ${accent}${isDark ? '16' : '14'} 120px, ${accent}${isDark ? '16' : '14'} 178px, transparent 178px, transparent 260px, ${secondary}${isDark ? '14' : '12'} 260px, ${secondary}${isDark ? '14' : '12'} 308px)`
          }}
        />
      )}

      {texture === 'minimal_dot_canvas' && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundImage: `radial-gradient(${accent}${isDark ? '34' : '2A'} 2.2px, transparent 2.2px)`,
            backgroundSize: '44px 44px',
            transform: `translateY(${((t * 10) % 44).toFixed(1)}px)`
          }}
        />
      )}

      {texture === 'organic_topography' && (
        <svg viewBox="0 0 1080 1920" width="1080" height="1920" style={{ position: 'absolute', inset: 0, opacity: isDark ? 0.22 : 0.16 }}>
          {[0, 1, 2, 3, 4].map((ring) => (
            <ellipse
              key={ring}
              cx={540 + Math.sin(t * 0.6 + ring) * 24}
              cy={760 + ring * 70}
              rx={280 + ring * 135 + Math.cos(t * 0.8 + ring) * 18}
              ry={190 + ring * 110}
              fill="none"
              stroke={ring % 2 === 0 ? accent : secondary}
              strokeWidth="2.5"
              transform={`rotate(${(-10 + ring * 7).toFixed(1)} 540 760)`}
            />
          ))}
        </svg>
      )}

      {texture === 'soft_bokeh_clouds' && (
        <>
          {[
            [180, 320, 420, accent],
            [860, 620, 480, secondary],
            [240, 1240, 520, secondary],
            [840, 1520, 440, accent]
          ].map(([bx, by, br, col], idx) => (
            <div
              key={idx}
              style={{
                position: 'absolute',
                left: bx - br * 0.5 + Math.sin(t * 0.8 + idx) * 28,
                top: by - br * 0.5 + Math.cos(t * 0.7 + idx) * 22,
                width: br,
                height: br,
                borderRadius: '50%',
                background: `radial-gradient(circle, ${col}${isDark ? '2C' : '24'} 0%, transparent 70%)`,
                filter: 'blur(24px)'
              }}
            />
          ))}
        </>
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
              padding: '10px 22px',
              borderRadius: 999,
              backgroundColor: spec.bg,
              color: spec.fg,
              fontSize: 24,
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
  highlightStyle = 'pill_accent',
  heroWord = '',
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
  // Sessizlikte (>= 0.4 sn = 12 kare) altyazıyı temizle
  const silenceThresholdF = Math.round((fps || 30) * 0.4);
  if (chunkTokens.length) {
    const lastTok = chunkTokens[chunkTokens.length - 1];
    const lastSpokenEnd = Number.isFinite(lastTok.chunkSpokenFrame) ? (lastTok.chunkSpokenFrame + Math.round((fps || 30) * 0.35)) : null;
    if (lastSpokenEnd != null && localFrame - lastSpokenEnd >= silenceThresholdF && active.index < list.length - 1) {
      return null;
    }
  }
  const normHero = String(heroWord || '').toLowerCase().replace(/[^0-9a-zçğıöşü]+/gi, '');
  // Kümülatif kelime akışı: okunmadan hemen önce (revealFrame) giren her kelime
  // blok sonuna dek ekranda kalır; yeni kelime yanına eklenir.
  let activeWordIdx = 0;
  for (let i = 0; i < chunkTokens.length; i++) {
    const rev = Number.isFinite(chunkTokens[i].revealFrame) ? chunkTokens[i].revealFrame : i * 6;
    if (localFrame >= rev) activeWordIdx = i;
  }

  // Uzun kelimeler (ör. bilimsel terimler) tek satırda taşmadan sığsın, ortadan bölünmesin
  const maxTokenLen = chunkTokens.reduce((m, t) => Math.max(m, String(t && t.word || '').length), 0);
  const longestCapPx = maxTokenLen >= 11 ? Math.floor(860 / (maxTokenLen * 0.66)) : fontSize;
  const effectiveFontSize = Math.max(40, Math.min(fontSize, longestCapPx));

  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignContent: 'center',
        alignItems: 'center',
        justifyContent: align === 'left' ? 'flex-start' : 'center',
        gap: '12px 24px',
        width: '100%',
        maxHeight: Math.round(effectiveFontSize * 1.32 * 2 + 34),
        overflow: 'hidden',
        wordBreak: 'keep-all',
        overflowWrap: 'normal'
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
        const tokNorm = String(tok.word || '').toLowerCase().replace(/[^0-9a-zçğıöşü]+/gi, '');
        const isHeroToken = Boolean(normHero && tokNorm && tokNorm === normHero);
        const hlPop = (tok.isHighlighted || isHeroToken)
          ? spring({
            frame: Math.max(0, localFrame - (Number.isFinite(tok.chunkAppearFrame) ? tok.chunkAppearFrame : revealAt)),
            fps,
            config: { damping: 12, stiffness: 210 }
          })
          : 0;
        const lit = (tok.isHighlighted || isHeroToken) && hlPop > 0.04;
        const hStyle = isHeroToken ? 'pill_accent' : (highlightStyle || 'pill_accent');
        const isPill = hStyle === 'pill_accent';
        const isUnderline = hStyle === 'underline';
        const isColorPop = hStyle === 'color_pop';
        const isBoldGlow = hStyle === 'bold_glow';
        const isScalePulse = hStyle === 'scale_pulse';
        const isOutline = hStyle === 'outline_frame';
        const tilt = lit && isPill && tok.isNumber ? '-2deg' : (lit && isPill ? (idx % 2 === 0 ? '-1.2deg' : '1.1deg') : '0deg');
        // Layout-safe CSS transform scale (<= 1.05): fontSize büyümesi flex kutusunu doğal genişletir,
        // aşırı CSS scale yüzünden komşu kelimelerin birbirine yapışmasını ("neverlimited") kesin engeller.
        const scale = lit
          ? (isScalePulse ? (1.0 + 0.05 * hlPop) : (isColorPop ? (0.98 + 0.05 * hlPop) : (0.94 + 0.08 * hlPop)))
          : (isCurrentWord ? (0.97 + 0.04 * wordPop) : 1.0);

        const baseShadow = isDark
          ? '0 6px 24px rgba(0,0,0,0.92), 0 2px 6px rgba(0,0,0,0.96)'
          : '0 4px 16px rgba(255,255,255,0.96)';
        const accessibleBaseColor = isDark ? '#FFFFFF' : '#0F172A';

        let litStyle = {};
        if (lit) {
          if (isHeroToken) {
            litStyle = {
              color: hlText,
              padding: '8px 24px',
              borderRadius: 20,
              backgroundColor: hlBg,
              border: '3px solid #FFFFFF',
              boxShadow: `0 14px 36px ${hlBg}AA`,
              textShadow: 'none'
            };
          } else if (isUnderline) {
            litStyle = {
              color: hlBg,
              padding: '4px 6px 6px 6px',
              borderBottom: `6px solid ${hlBg}`,
              borderRadius: 0,
              backgroundColor: 'transparent',
              boxShadow: 'none',
              textShadow: isDark ? `0 4px 20px ${hlBg}55, 0 2px 6px rgba(0,0,0,0.9)` : 'none'
            };
          } else if (isColorPop) {
            litStyle = {
              color: hlBg,
              fontSize: Math.round(effectiveFontSize * 1.10),
              padding: '4px 12px',
              margin: '0 4px',
              borderRadius: 0,
              backgroundColor: 'transparent',
              boxShadow: 'none',
              textShadow: isDark
                ? `0 6px 26px ${hlBg}66, 0 3px 6px rgba(0,0,0,0.94)`
                : `0 4px 16px ${hlBg}33`
            };
          } else if (isScalePulse) {
            litStyle = {
              color: hlBg,
              fontSize: Math.round(effectiveFontSize * 1.12),
              padding: '5px 16px',
              margin: '0 5px',
              borderRadius: 14,
              backgroundColor: `${hlBg}1E`,
              borderBottom: `4px solid ${hlBg}`,
              boxShadow: isDark ? `0 8px 26px ${hlBg}44` : `0 4px 14px ${hlBg}2A`,
              textShadow: isDark ? '0 4px 16px rgba(0,0,0,0.85)' : 'none'
            };
          } else if (isBoldGlow) {
            litStyle = {
              color: isDark ? '#FFFFFF' : hlBg,
              padding: '4px 10px',
              borderRadius: 12,
              backgroundColor: 'transparent',
              boxShadow: 'none',
              textShadow: isDark
                ? `0 0 28px ${hlBg}, 0 0 12px ${hlBg}, 0 4px 14px rgba(0,0,0,0.9)`
                : `0 0 18px ${hlBg}55, 0 2px 4px rgba(255,255,255,0.9)`
            };
          } else if (isOutline) {
            litStyle = {
              color: isDark ? '#FFFFFF' : accessibleBaseColor,
              padding: '6px 18px',
              borderRadius: 16,
              backgroundColor: `${hlBg}24`,
              border: `3.5px solid ${hlBg}`,
              boxShadow: `0 10px 26px ${hlBg}44`,
              textShadow: baseShadow
            };
          } else {
            litStyle = {
              color: hlText,
              padding: '7px 20px',
              borderRadius: 18,
              backgroundColor: hlBg,
              border: '2px solid rgba(255,255,255,0.45)',
              boxShadow: `0 12px 32px ${hlBg}88, 0 0 18px ${hlBg}55`,
              textShadow: 'none'
            };
          }
        }

        return (
          <span
            key={`${active.index}-${idx}`}
            style={{
              display: 'inline-block',
              whiteSpace: 'nowrap',
              wordBreak: 'keep-all',
              overflowWrap: 'normal',
              fontSize: isHeroToken ? Math.round(effectiveFontSize * 1.20) : (tok.isNumber ? Math.round(effectiveFontSize * 1.10) : effectiveFontSize),
              lineHeight: 1.15,
              fontWeight: 900,
              letterSpacing: '-0.015em',
              color: accessibleBaseColor,
              padding: '4px 5px',
              borderRadius: 0,
              backgroundColor: 'transparent',
              border: 'none',
              boxShadow: 'none',
              textShadow: baseShadow,
              ...litStyle,
              opacity: 1,
              transform: `translateY(${((1 - wordPop) * 10).toFixed(1)}px) scale(${scale.toFixed(3)}) rotate(${tilt})`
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
    <svg viewBox="0 0 92 92" width="88" height="88" style={{ flexShrink: 0, zIndex: 3 }}>
      <circle cx="46" cy="46" r="36" fill={accent} opacity="0.18" />
      <circle cx="46" cy="46" r="27" fill="rgba(15,23,42,0.48)" stroke={accent} strokeWidth="3" />
      <line x1="20" y1="46" x2="64" y2="46" stroke={accent} strokeWidth="6.5" strokeLinecap="round" />
      <polyline points="50,32 66,46 50,60" fill="none" stroke="#FDE047" strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={14 + pulsePos} cy="46" r="6" fill="#FDE047" opacity="0.95" />
      <circle cx={46} cy={46} r={36 + Math.sin(t * 4) * 3} fill="none" stroke={secondary} strokeWidth="2.5" strokeDasharray="7 7" opacity="0.60" />
    </svg>
  );
};

/**
 * Alt-orta güvenli alanda anlatılan konunun doğasına uygun akış şeridi:
 * - Biyoloji, sağlık, sakinlik ve hikâye konularında yapay oyun/telemetri çubuğu koymaz;
 *   yalnızca doğal kavram akışı (ör. Cold Water → Face Contact → Reflex) ve organik dalga çizgisi gösterir.
 * - Yalnızca senaryoda gerçek sayısal veri/karşılaştırma olduğunda veri vurgusunu gösterir.
 */
const LiveMetricDock = ({ metric, liveStep, cameo, frame, fps, accent, secondary, hlBg, hlText, isDark, characterVariant = 'elderly_scientist' }) => {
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
        padding: '12px 10px',
        boxSizing: 'border-box',
        background: 'transparent',
        display: 'flex',
        alignItems: 'center',
        gap: 20,
        transform: `translateY(${((1 - enter) * 8).toFixed(1)}px)`,
        opacity: 0.94 + 0.06 * Math.min(1, enter)
      }}
    >
      {/* Optional Host Reaction Cameo on dual-object scenes — enlarged for mobile clarity */}
      {cameo && (
        <div
          style={{
            width: 176,
            height: 176,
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
            characterVariant={characterVariant}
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

        {/* Row 3: Data progress bar strictly on real numeric/data scenes (no meaningless decorative waves) */}
        {isDataMode && (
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
  const charVariant = (primaryIl.variant || block.character_variant || 'elderly_scientist') === 'classic_beanie'
    ? 'elderly_scientist'
    : (primaryIl.variant || block.character_variant || 'elderly_scientist');
  const fullWidthMotif = primaryIl.motif === 'traffic_scene' || primaryIl.motif === 'process_timeline';

  const safeLeft = FREEFORM_SAFE_BOUNDS.xMin;
  const safeW = FREEFORM_SAFE_BOUNDS.width;

  const renderDualStage = (primaryWidth = '47%', secondaryWidth = '47%') => {
    if (fullWidthMotif || !secondaryIl) {
      return (
        <div style={{ width: '99%', height: '98%', position: 'relative', zIndex: 2 }}>
          <IllustrationMotif
            motif={primaryIl.motif}
            frame={frame}
            fps={fps}
            accent={primaryIl.color || accent}
            secondary={secondary}
            emotion={emotion}
            pose={pose}
            characterVariant={charVariant}
          />
        </div>
      );
    }
    return (
      <>
        <div style={{ width: primaryWidth, height: '97%', position: 'relative', zIndex: 2 }}>
          <IllustrationMotif
            motif={primaryIl.motif}
            frame={frame}
            fps={fps}
            accent={primaryIl.color || accent}
            secondary={secondary}
            emotion={emotion}
            pose={pose}
            characterVariant={charVariant}
          />
        </div>
        <FlowConnectorArrow frame={frame} fps={fps} accent={accent} secondary={secondary} />
        <div style={{ width: secondaryWidth, height: '96%', position: 'relative', zIndex: 2 }}>
          <IllustrationMotif
            motif={secondaryIl.motif}
            frame={frame}
            fps={fps}
            accent={secondaryIl.color || secondary}
            secondary={accent}
            emotion={emotion}
            pose={pose}
            characterVariant={charVariant}
          />
        </div>
      </>
    );
  };

  // SABİT, TUTARLI ALT GÜVENLİ ALTYAZI KONUMU — tüm sahne kompozisyonlarında y=1445..1665 bandında!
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
        highlightStyle={block.highlight_style || (theme && theme.highlight_style) || 'pill_accent'}
        isDark={isDark}
        fontSize={64}
      />
    </div>
  );

  const dockEl = (
    <div
      style={{
        position: 'absolute',
        left: safeLeft,
        top: 1175,
        width: safeW,
        height: 230,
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
        characterVariant={charVariant}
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

  const isEventDramaMode = Boolean(block.event_animation_mode || block.no_host_character);
  const eventDrama = block.event_drama && typeof block.event_drama === 'object' ? block.event_drama : null;

  if (isEventDramaMode) {
    return (
      <AbsoluteFill style={{ opacity: fadeOpacity, fontFamily: "'Segoe UI', Arial, sans-serif" }}>
        {Boolean(block.scene_bg_tint) && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: `radial-gradient(ellipse at 50% 40%, ${block.scene_bg_tint}${isDark ? '74' : '30'} 0%, transparent 72%)`,
              pointerEvents: 'none'
            }}
          />
        )}
        <div
          style={{
            position: 'absolute',
            left: 56,
            top: 100,
            width: 904,
            height: 1320,
            pointerEvents: 'none'
          }}
        >
          <EventDramaScene
            eventType={(eventDrama && eventDrama.type) || 'causal_chain_reaction'}
            focalMotif={(eventDrama && eventDrama.focalMotif) || primaryIl.motif || 'prism_light'}
            phaseLabels={(eventDrama && eventDrama.phaseLabels) || undefined}
            frame={frame}
            fps={fps}
            durationInFrames={durFrames}
            accent={accent}
            secondary={secondary}
            hlBg={hlBg}
            hlText={hlText}
            isDark={isDark}
          />
        </div>
        {fixedSubtitleEl}
      </AbsoluteFill>
    );
  }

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

      {/* Kapanış sahnesinde canlı, parlak ve enerjik final ışığı & yükselen ışıltılar (sönük/mat kalmaz) */}
      {Boolean(block.isLast) && (
        <>
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: `radial-gradient(ellipse at 50% 38%, ${hlBg}24 0%, ${accent}1E 42%, transparent 74%)`,
              pointerEvents: 'none'
            }}
          />
          <svg viewBox="0 0 1080 1920" width="1080" height="1920" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
            {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
              const sx = 110 + i * 124 + Math.sin(t * 2.4 + i) * 24;
              const sy = 1520 - ((t * (110 + i * 16) + i * 170) % 1340);
              const r = 5 + (i % 3) * 3;
              return (
                <circle
                  key={i}
                  cx={sx}
                  cy={sy}
                  r={r}
                  fill={i % 2 === 0 ? hlBg : accent}
                  opacity={0.45 + 0.4 * Math.sin(t * 5 + i)}
                />
              );
            })}
          </svg>
        </>
      )}

      {/* 1) HERO CENTER OPEN — Büyük katmanlı sahne paneli (155..885) + sabit altyazı (910..1185) + canlı gösterge */}
      {compMode === 'hero_center_open' && (
        <>
          <div
            style={{
              position: 'absolute',
              left: safeLeft,
              top: 120,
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
              top: 192,
              width: safeW,
              height: 965,
              transform: `translate3d(${cam.tx.toFixed(1)}px, ${((1 - enter) * 34 + cam.ty).toFixed(1)}px, 0) scale(${cam.scale.toFixed(3)})`
            }}
          >
            <VisualStagePanel organic={isOrganic} accent={accent} secondary={secondary} isDark={isDark} style={{ width: '100%', height: '100%', padding: '14px 12px', boxSizing: 'border-box' }}>
              {renderDualStage('47%', '47%')}
              {beatOverlayEl}
            </VisualStagePanel>
          </div>
        </>
      )}

      {/* 2) KINETIC TYPE LEAD — Ferah üst başlık + dev katmanlı sahne (235..885) + sabit altyazı */}
      {compMode === 'kinetic_type_lead' && (
        <>
          <div
            style={{
              position: 'absolute',
              left: safeLeft,
              top: 120,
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
              top: 192,
              width: safeW,
              height: 965,
              transform: `translate3d(${cam.tx.toFixed(1)}px, ${((1 - enter) * 38 + cam.ty).toFixed(1)}px, 0) scale(${cam.scale.toFixed(3)})`
            }}
          >
            <VisualStagePanel organic={isOrganic} accent={secondary} secondary={accent} isDark={isDark} style={{ width: '100%', height: '100%', padding: '14px 12px', boxSizing: 'border-box' }}>
              {renderDualStage('47%', '47%')}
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
              top: 120,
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
              top: 192,
              width: safeW,
              height: 965,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 14,
              transform: `translate3d(${cam.tx.toFixed(1)}px, ${cam.ty.toFixed(1)}px, 0) scale(${cam.scale.toFixed(3)})`
            }}
          >
            <VisualStagePanel organic={isOrganic} accent={accent} secondary={secondary} isDark={isDark} style={{ flex: 1, height: '100%', padding: '12px 10px', boxSizing: 'border-box' }}>
              <div style={{ width: '99%', height: '96%', position: 'relative', zIndex: 2 }}>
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

            <VisualStagePanel organic={isOrganic} accent={secondary} secondary={accent} isDark={isDark} style={{ flex: 1, height: '100%', padding: '12px 10px', boxSizing: 'border-box' }}>
              <div style={{ width: '99%', height: '96%', position: 'relative', zIndex: 2 }}>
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

      {/* 4) EDITORIAL OFFSET — Tek ferah panoramik sahne paneli (235..885), kutu yığını yok + sabit altyazı */}
      {compMode === 'editorial_offset' && (
        <>
          <div
            style={{
              position: 'absolute',
              left: safeLeft,
              top: 120,
              width: safeW,
              height: 62,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'flex-start'
            }}
          >
            <ActionTagStrip tags={tags} frame={frame} fps={fps} align="left" hlBg={hlBg} hlText={hlText} />
          </div>

          <div
            style={{
              position: 'absolute',
              left: safeLeft,
              top: 192,
              width: safeW,
              height: 965,
              transform: `translate3d(${cam.tx.toFixed(1)}px, ${((1 - enter) * 28 + cam.ty).toFixed(1)}px, 0) scale(${cam.scale.toFixed(3)})`
            }}
          >
            <VisualStagePanel organic={isOrganic} accent={accent} secondary={secondary} isDark={isDark} style={{ width: '100%', height: '100%', padding: '14px 16px', boxSizing: 'border-box', justifyContent: 'space-between', gap: 14 }}>
              <div style={{ width: secondaryIl ? '52%' : '98%', height: '96%', position: 'relative', zIndex: 2 }}>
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
              {secondaryIl && (
                <div style={{ width: '46%', height: '94%', position: 'relative', zIndex: 2 }}>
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
              )}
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
              top: 120,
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
              top: 192,
              width: safeW,
              height: 965,
              transform: `translate3d(${cam.tx.toFixed(1)}px, ${cam.ty.toFixed(1)}px, 0) scale(${cam.scale.toFixed(3)})`
            }}
          >
            <VisualStagePanel organic={isOrganic} accent={accent} secondary={secondary} isDark={isDark} style={{ width: '100%', height: '100%', padding: '14px 12px', boxSizing: 'border-box' }}>
              <div
                style={{
                  position: 'absolute',
                  width: 580,
                  height: 580,
                  borderRadius: '50%',
                  border: `3.5px dashed ${accent}66`,
                  transform: `rotate(${(t * 16).toFixed(1)}deg)`,
                  pointerEvents: 'none'
                }}
              />
              {renderDualStage('47%', '47%')}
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

/**
 * Sol üst kamera vizörü (REC tarzı) sayfa / kanal kimliği rozeti.
 * Yanıp sönen kırmızı kayıt noktası + net kanal/sayfa adı (örn. THERAPY LAB, CHAOS LAB, EPOCH LAB).
 * Üst kenarda (left: 44, top: 44, y: 44..88) durarak sahne görselleri ve altyazılarla asla çakışmaz.
 */
export const CameraRecChannelBadge = ({ label, frame, fps, isDark = true, badgeConfig = null, enhanced = false }) => {
  const cleanLabel = String(label || 'THERAPY LAB').trim().toUpperCase();
  const t = frame / Math.max(1, fps);
  const dotOpacity = 0.28 + 0.72 * (0.5 + 0.5 * Math.sin(t * 4.6));
  const dotGlow = dotOpacity > 0.65 ? '0 0 14px rgba(239, 68, 68, 0.95), 0 0 28px rgba(239, 68, 68, 0.55)' : '0 0 6px rgba(239, 68, 68, 0.45)';
  const fg = isDark ? '#F8FAFC' : '#0F172A';
  const bracketCol = isDark ? 'rgba(248, 250, 252, 0.46)' : 'rgba(15, 23, 42, 0.40)';
  const legacyPos = { left: 44, top: 44 };
  const fontSize = enhanced ? Math.max(36, Number(badgeConfig && badgeConfig.fontSize) || 38) : 22;
  const topPx = enhanced ? Math.max(96, Number(badgeConfig && badgeConfig.topOffset) || 108) : legacyPos.top;
  const leftPx = enhanced ? Math.max(44, Number(badgeConfig && badgeConfig.leftOffset) || 54) : legacyPos.left;
  const dotPx = enhanced ? 18 : 13;

  return (
    <div
      style={{
        position: 'absolute',
        left: leftPx,
        top: topPx,
        display: 'inline-flex',
        alignItems: 'center',
        gap: enhanced ? 14 : 11,
        padding: enhanced ? '11px 24px 11px 18px' : '8px 18px 8px 14px',
        borderRadius: enhanced ? 14 : 10,
        backgroundColor: isDark ? 'rgba(9, 13, 26, 0.68)' : 'rgba(255, 255, 255, 0.84)',
        border: `2px solid ${isDark ? 'rgba(248, 250, 252, 0.28)' : 'rgba(15, 23, 42, 0.20)'}`,
        boxShadow: isDark ? '0 8px 24px rgba(2, 6, 23, 0.42)' : '0 6px 18px rgba(15, 23, 42, 0.10)',
        backdropFilter: 'blur(8px)',
        pointerEvents: 'none',
        zIndex: 20
      }}
    >
      {/* Subtle camera viewfinder L-corner tick */}
      <span
        style={{
          position: 'absolute',
          left: -5,
          top: -5,
          width: 14,
          height: 14,
          borderTop: `3px solid ${bracketCol}`,
          borderLeft: `3px solid ${bracketCol}`,
          borderTopLeftRadius: 3
        }}
      />
      <span
        style={{
          width: dotPx,
          height: dotPx,
          borderRadius: '50%',
          backgroundColor: '#EF4444',
          opacity: dotOpacity,
          boxShadow: dotGlow,
          flexShrink: 0
        }}
      />
      <span
        style={{
          fontFamily: "'Consolas', 'Courier New', 'Segoe UI', monospace",
          fontSize,
          fontWeight: 900,
          letterSpacing: '0.10em',
          color: fg,
          lineHeight: 1,
          whiteSpace: 'nowrap'
        }}
      >
        {cleanLabel}
      </span>
    </div>
  );
};

export const StoryboardVideo = (props) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const theme = (props && props.theme) || DEFAULT_STORYBOARD_PROPS.theme;
  const visualVersion = (props && props.visualVersion === 'v2') ? 'v2' : 'v1';
  const channelRecLabel = (props && props.channelRecLabel) || 'THERAPY LAB';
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
          {visualVersion === 'v2' ? (
            <InstantVisualScene
              block={block}
              theme={theme}
              channelBadge={props && props.channelBadge}
              SubtitleRenderer={KineticPhraseBlock}
              safeBounds={FREEFORM_SAFE_BOUNDS}
              subtitleAnchor={FIXED_SUBTITLE_ANCHOR}
            />
          ) : (
            <FreeformScene block={block} theme={theme} />
          )}
        </Sequence>
      ))}

      {/* Sol üst kamera REC tarzı kanal/sayfa etiketi (V2'de >= 36px & üst platform güvenli alanında) */}
      <CameraRecChannelBadge
        label={channelRecLabel}
        frame={frame}
        fps={fps}
        isDark={theme && theme.is_dark !== false}
        badgeConfig={props && props.channelBadge}
        enhanced={visualVersion === 'v2' && (!props || props.layoutEnhanced !== false)}
      />
    </AbsoluteFill>
  );
};
