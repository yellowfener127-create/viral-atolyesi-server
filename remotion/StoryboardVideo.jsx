import React from 'react';
import { AbsoluteFill, Sequence, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { IllustrationMotif } from './VectorIllustrations.jsx';

export const REMOTION_SAFE_ZONES = Object.freeze({
  hookBanner: { top: 0, height: 364 },
  stepBar: { top: 374, height: 74 },
  bodyText: { top: 458, height: 168 },
  cardStage: { top: 638, height: 446 },
  subtitleCorridor: { top: 1106, height: 166 },
  bottomLabel: { top: 1308, height: 52 },
  progressBar: { top: 1384, height: 24 },
  leftMargin: 64,
  rightMargin: 120,
  contentWidth: 896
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
    card_color: 'rgba(15, 23, 42, 0.72)',
    accent_color: '#38BDF8',
    secondary_color: '#A855F7',
    text_color: '#F8FAFC',
    text_muted: '#CBD5E1',
    highlight_bg: '#FACC15',
    highlight_text: '#0F172A',
    subtitle_scrim: 'rgba(2, 6, 23, 0.48)'
  },
  blocks: [
    {
      index: 0,
      fromFrame: 0,
      durationInFrames: 150,
      zone: 'center',
      stage_layout: 'immersive_hero',
      camera_motion: 'slow_push_in',
      card_type: 'diagram_stage',
      accent_color: '#38BDF8',
      scene_bg_tint: '#121B3A',
      callout_badge: 'RİTİM SENKRONU',
      top_text: 'REMOTION SAHNE KURGUSU',
      bottom_text: 'Dinamik atmosfer & katmanlı sahne',
      highlight_color: '#FACC15',
      highlight_text: '#0F172A',
      highlight_style: 'pill_accent',
      tokens: [
        { word: 'Kalp', isHighlighted: true, appearFrame: 6 },
        { word: 'atışın', isHighlighted: false, appearFrame: 0 },
        { word: 'müziğin', isHighlighted: true, appearFrame: 18 },
        { word: 'ritmine', isHighlighted: false, appearFrame: 0 },
        { word: 'uyar', isHighlighted: false, appearFrame: 0 }
      ],
      illustrations: [
        { motif: 'heart_pulse', position: 'left', color: '#FB7185' },
        { motif: 'sound_waves', position: 'right', color: '#38BDF8' }
      ]
    }
  ]
};

const DynamicAtmosphereBackdrop = ({ frame, fps, theme }) => {
  const t = frame / fps;
  const isDark = theme && typeof theme.is_dark === 'boolean' ? theme.is_dark : true;
  const bg1 = (theme && (theme.bg_color || theme.bg_primary)) || (isDark ? '#070B1A' : '#ECFDF5');
  const bg2 = (theme && theme.bg_secondary) || (isDark ? '#121B3A' : '#E0F2FE');
  const texture = (theme && theme.bg_texture) || 'aurora_glow';
  const accent = (theme && (theme.accent_color || theme.accent_primary)) || '#38BDF8';
  const secondary = (theme && (theme.secondary_color || theme.accent_secondary)) || '#A855F7';
  const scrim = (theme && theme.subtitle_scrim) || (isDark ? 'rgba(2, 6, 23, 0.48)' : 'rgba(15, 23, 42, 0.10)');

  const orb1X = 180 + Math.sin(t * 1.25) * 165;
  const orb1Y = 390 + Math.cos(t * 0.95) * 110;
  const orb2X = 820 + Math.cos(t * 1.15) * 150;
  const orb2Y = 1360 + Math.sin(t * 1.35) * 125;
  const rayRot = (t * 8) % 360;

  return (
    <AbsoluteFill
      style={{
        background: `linear-gradient(168deg, ${bg1} 0%, ${bg2} 55%, ${bg1} 100%)`,
        overflow: 'hidden'
      }}
    >
      {/* Dynamic Atmosphere Texture Layer */}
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
            left: 540 - 480 + Math.sin(t * 0.8) * 60,
            top: 220,
            width: 960,
            height: 1120,
            background: `conic-gradient(from 155deg at 50% 0%, transparent 0deg, ${accent}24 22deg, ${accent}38 35deg, ${accent}24 48deg, transparent 70deg)`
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
        <svg viewBox="0 0 1080 1920" width="1080" height="1920" style={{ position: 'absolute', inset: 0, opacity: isDark ? 0.22 : 0.16 }}>
          <path
            d={`M -60 ${760 + Math.sin(t * 1.4) * 28} Q 270 ${660 - Math.cos(t * 1.4) * 32} 540 ${760 + Math.sin(t * 1.4) * 24} T 1140 ${740 + Math.cos(t * 1.4) * 28} L 1140 1240 L -60 1240 Z`}
            fill={accent}
          />
          <path
            d={`M -60 ${960 - Math.sin(t * 1.1) * 24} Q 340 ${1060 + Math.cos(t * 1.1) * 28} 660 ${940 - Math.sin(t * 1.1) * 20} T 1140 ${980} L 1140 1440 L -60 1440 Z`}
            fill={secondary}
            opacity="0.65"
          />
        </svg>
      )}

      {(texture === 'aurora_glow' || texture === 'floating_bokeh') && (
        <div
          style={{
            position: 'absolute',
            left: -140 + Math.sin(t * 0.9) * 80,
            top: 460 + Math.cos(t * 0.7) * 55,
            width: 1360,
            height: 620,
            borderRadius: '50%',
            transform: `rotate(${(-12 + Math.sin(t * 0.6) * 6).toFixed(1)}deg)`,
            background: `linear-gradient(90deg, transparent 0%, ${accent}${isDark ? '34' : '22'} 35%, ${secondary}${isDark ? '38' : '22'} 68%, transparent 100%)`,
            filter: 'blur(42px)'
          }}
        />
      )}

      {/* Living ambient glow orbs (continuous motion prevents false freeze detection) */}
      <div
        style={{
          position: 'absolute',
          left: orb1X - 240,
          top: orb1Y - 240,
          width: 480,
          height: 480,
          borderRadius: '50%',
          background: `radial-gradient(circle, ${accent}${isDark ? '3B' : '2A'} 0%, transparent 68%)`
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: orb2X - 260,
          top: orb2Y - 260,
          width: 520,
          height: 520,
          borderRadius: '50%',
          background: `radial-gradient(circle, ${secondary}${isDark ? '3D' : '26'} 0%, transparent 68%)`
        }}
      />

      {/* Subtle studio floating particles / dust motes */}
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
        const px = 64 + ((i * 137) % 920) + Math.sin(t * 1.7 + i * 1.1) * 34;
        const py = 1860 - ((t * (64 + i * 11) + i * 220) % 1500);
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

      {/* Dedicated ASS subtitle corridor (y=1106..1272) — strictly zero Remotion text here */}
      <div
        style={{
          position: 'absolute',
          left: REMOTION_SAFE_ZONES.leftMargin,
          top: REMOTION_SAFE_ZONES.subtitleCorridor.top,
          width: REMOTION_SAFE_ZONES.contentWidth,
          height: REMOTION_SAFE_ZONES.subtitleCorridor.height,
          borderRadius: 28,
          backgroundColor: scrim,
          border: isDark ? `1.5px solid ${accent}22` : 'none'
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
      return { scale: 0.96 + prog * 0.08, tx: 0, ty: Math.sin(t * 2.1) * 5 };
    case 'gentle_drift_left':
      return { scale: 1.02, tx: 18 - prog * 36, ty: Math.sin(t * 2.3) * 4 };
    case 'gentle_drift_right':
      return { scale: 1.02, tx: -18 + prog * 36, ty: Math.cos(t * 2.1) * 4 };
    case 'pulse_zoom':
      return { scale: 0.99 + Math.sin(t * 3.2) * 0.035, tx: 0, ty: Math.sin(t * 2.4) * 5 };
    default: // parallax_depth
      return { scale: 0.98 + prog * 0.05, tx: Math.sin(t * 1.4) * 12, ty: Math.cos(t * 1.8) * 6 };
  }
};

const BlockSlide = ({ block, totalBlocks, theme }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const durFrames = Math.max(12, Number(block.durationInFrames) || 60);

  const isDark = theme && typeof theme.is_dark === 'boolean' ? theme.is_dark : true;
  const accent = block.accent_color || (theme && theme.accent_color) || '#38BDF8';
  const secondary = (theme && theme.secondary_color) || '#A855F7';
  const surfaceBg = (theme && theme.surface_bg) || (isDark ? 'rgba(15, 23, 42, 0.72)' : 'rgba(255, 255, 255, 0.88)');
  const surfaceBorder = (theme && theme.surface_border) || `${accent}66`;
  const textColor = (theme && theme.text_color) || (isDark ? '#F8FAFC' : '#0F172A');
  const hlBg = block.highlight_color || (theme && theme.highlight_bg) || '#FACC15';
  const hlText = block.highlight_text || (theme && theme.highlight_text) || '#0F172A';

  const enter = spring({ frame, fps, config: { damping: 15, stiffness: 125 } });
  const exitOpacity = interpolate(frame, [Math.max(1, durFrames - 7), durFrames], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp'
  });
  const fadeOpacity = interpolate(frame, [0, 6], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp'
  }) * exitOpacity;

  const isTopCard = block.zone === 'top';
  const stageTop = isTopCard ? 460 : REMOTION_SAFE_ZONES.cardStage.top;
  const stageHeight = isTopCard ? 430 : REMOTION_SAFE_ZONES.cardStage.height;
  const textTop = isTopCard ? 904 : REMOTION_SAFE_ZONES.bodyText.top;
  const textHeight = isTopCard ? 168 : REMOTION_SAFE_ZONES.bodyText.height;

  const cam = computeCameraTransform(block.camera_motion || 'parallax_depth', frame, durFrames, fps);
  const slideY = (1 - enter) * (isTopCard ? -40 : 52) + cam.ty;
  const stageLayout = block.stage_layout || 'immersive_hero';
  const calloutBadge = String(block.callout_badge || '').trim();

  const illustrations = Array.isArray(block.illustrations) ? block.illustrations : [];
  const primaryIl = illustrations[0] || { motif: 'smart_emblem', color: accent };
  const secondaryIl = illustrations.find((il, i) => i > 0 && il.motif !== 'badge') || null;
  const hasBadge = illustrations.some((il) => il.motif === 'badge');
  const fullWidthMotif = primaryIl.motif === 'traffic_scene' || primaryIl.motif === 'process_timeline';

  return (
    <AbsoluteFill style={{ opacity: fadeOpacity, fontFamily: "'Segoe UI', Arial, sans-serif" }}>
      {/* Per-scene atmospheric tint wash */}
      {Boolean(block.scene_bg_tint) && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: `radial-gradient(ellipse at 50% 48%, ${block.scene_bg_tint}${isDark ? '66' : '30'} 0%, transparent 72%)`,
            pointerEvents: 'none'
          }}
        />
      )}

      {/* ZONE B: Step progress capsule + micro top tag (y=374..448, strictly below y=0..364 fixed hook) */}
      <div
        style={{
          position: 'absolute',
          left: REMOTION_SAFE_ZONES.leftMargin,
          top: REMOTION_SAFE_ZONES.stepBar.top,
          width: REMOTION_SAFE_ZONES.contentWidth,
          height: REMOTION_SAFE_ZONES.stepBar.height,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'flex-start',
          gap: 8
        }}
      >
        <div
          style={{
            display: 'flex',
            gap: 10,
            padding: '8px 20px',
            borderRadius: 999,
            backgroundColor: isDark ? 'rgba(15, 23, 42, 0.72)' : 'rgba(255, 255, 255, 0.88)',
            border: `1.5px solid ${accent}44`,
            boxShadow: isDark ? `0 6px 20px ${accent}22` : '0 4px 14px rgba(15,23,42,0.08)'
          }}
        >
          {Array.from({ length: Math.max(1, Math.min(14, totalBlocks)) }).map((_, i) => (
            <div
              key={i}
              style={{
                width: Math.min(48, Math.floor(460 / Math.max(1, totalBlocks))),
                height: 10,
                borderRadius: 999,
                backgroundColor: i < block.index ? secondary : i === block.index ? accent : (isDark ? 'rgba(148,163,184,0.35)' : '#CBD5E1')
              }}
            />
          ))}
        </div>
        <div
          style={{
            fontSize: 23,
            fontWeight: 800,
            letterSpacing: '0.04em',
            color: accent,
            textShadow: isDark ? '0 2px 10px rgba(0,0,0,0.45)' : 'none',
            maxWidth: REMOTION_SAFE_ZONES.contentWidth,
            overflow: 'hidden',
            whiteSpace: 'nowrap',
            textOverflow: 'ellipsis'
          }}
        >
          {`${(block.index || 0) + 1}/${totalBlocks}${block.top_text ? ` · ${block.top_text}` : ''}`}
        </div>
      </div>

      {/* ZONE C: High-contrast Highlighted Body Text */}
      <div
        style={{
          position: 'absolute',
          left: REMOTION_SAFE_ZONES.leftMargin,
          top: textTop,
          width: REMOTION_SAFE_ZONES.contentWidth,
          height: textHeight,
          display: 'flex',
          flexWrap: 'wrap',
          alignContent: 'center',
          justifyContent: 'center',
          gap: '8px 12px',
          overflow: 'hidden'
        }}
      >
        {(block.tokens || []).map((tok, idx) => {
          const pop = tok.isHighlighted
            ? spring({ frame: Math.max(0, frame - (tok.appearFrame || 0)), fps, config: { damping: 14, stiffness: 180 } })
            : 0;
          const isUnderline = block.highlight_style === 'underline';
          const lit = tok.isHighlighted && pop > 0.05;
          return (
            <span
              key={idx}
              style={{
                display: 'inline-block',
                fontSize: 34,
                lineHeight: 1.22,
                fontWeight: tok.isHighlighted ? 900 : 700,
                color: lit && !isUnderline ? hlText : textColor,
                textShadow: (!lit && isDark) ? '0 3px 14px rgba(0,0,0,0.55)' : 'none',
                padding: tok.isHighlighted ? '3px 13px' : '3px 2px',
                borderRadius: tok.isHighlighted ? 12 : 0,
                backgroundColor: lit && !isUnderline ? hlBg : 'transparent',
                borderBottom: lit && isUnderline ? `6px solid ${hlBg}` : 'none',
                boxShadow: lit && !isUnderline ? `0 6px 18px ${hlBg}44` : 'none',
                transform: tok.isHighlighted ? `scale(${(0.92 + 0.08 * pop).toFixed(3)})` : 'none'
              }}
            >
              {tok.word}
            </span>
          );
        })}
      </div>

      {/* ZONE D: Expanded Rich Layered Visual Stage (y=638..1084, width=896px) */}
      <div
        style={{
          position: 'absolute',
          left: REMOTION_SAFE_ZONES.leftMargin,
          top: stageTop,
          width: REMOTION_SAFE_ZONES.contentWidth,
          height: stageHeight,
          transform: `translate3d(${cam.tx.toFixed(1)}px, ${slideY.toFixed(1)}px, 0) scale(${cam.scale.toFixed(3)})`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}
      >
        {/* 1) IMMERSIVE HERO — Open, airy, borderless layered hero composition */}
        {stageLayout === 'immersive_hero' && (
          <div
            style={{
              position: 'relative',
              width: '100%',
              height: '100%',
              borderRadius: 38,
              background: isDark
                ? `radial-gradient(circle at 50% 50%, ${accent}26 0%, ${surfaceBg} 64%, rgba(2,6,23,0.35) 100%)`
                : `radial-gradient(circle at 50% 50%, ${accent}1A 0%, ${surfaceBg} 70%)`,
              border: `2px solid ${surfaceBorder}`,
              boxShadow: isDark ? `0 24px 60px rgba(0,0,0,0.48), inset 0 1px 0 rgba(255,255,255,0.12)` : '0 20px 44px rgba(15,23,42,0.12)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-evenly',
              padding: '20px 26px',
              boxSizing: 'border-box',
              overflow: 'hidden'
            }}
          >
            {/* Rotating halo ring behind hero */}
            <div
              style={{
                position: 'absolute',
                width: 390,
                height: 390,
                borderRadius: '50%',
                border: `2px dashed ${accent}38`,
                transform: `rotate(${(t * 14).toFixed(1)}deg)`
              }}
            />
            {fullWidthMotif || !secondaryIl ? (
              <div style={{ width: '94%', height: '92%', position: 'relative', zIndex: 2 }}>
                <IllustrationMotif motif={primaryIl.motif} frame={frame} fps={fps} accent={primaryIl.color || accent} secondary={secondary} />
              </div>
            ) : (
              <>
                <div style={{ width: '54%', height: '90%', position: 'relative', zIndex: 2 }}>
                  <IllustrationMotif motif={primaryIl.motif} frame={frame} fps={fps} accent={primaryIl.color || accent} secondary={secondary} />
                </div>
                <div style={{ width: '40%', height: '82%', position: 'relative', zIndex: 2 }}>
                  <IllustrationMotif motif={secondaryIl.motif} frame={frame} fps={fps} accent={secondaryIl.color || secondary} secondary={accent} />
                </div>
              </>
            )}
            {calloutBadge && (
              <div
                style={{
                  position: 'absolute',
                  top: 20,
                  left: 24,
                  padding: '8px 18px',
                  borderRadius: 999,
                  backgroundColor: hlBg,
                  color: hlText,
                  fontSize: 20,
                  fontWeight: 900,
                  letterSpacing: '0.04em',
                  boxShadow: `0 8px 22px ${hlBg}44`,
                  zIndex: 4
                }}
              >
                {calloutBadge}
              </div>
            )}
          </div>
        )}

        {/* 2) SPLIT SHOWCASE — Dual glass panels with energetic center divider */}
        {stageLayout === 'split_showcase' && (
          <div style={{ width: '100%', height: '100%', display: 'flex', gap: 22, alignItems: 'stretch', position: 'relative' }}>
            <div
              style={{
                flex: 1,
                borderRadius: 34,
                background: surfaceBg,
                border: `3px solid ${accent}88`,
                boxShadow: isDark ? `0 18px 42px rgba(0,0,0,0.42)` : '0 14px 32px rgba(15,23,42,0.10)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: 18,
                position: 'relative',
                overflow: 'hidden'
              }}
            >
              <IllustrationMotif motif={primaryIl.motif} frame={frame} fps={fps} accent={primaryIl.color || accent} secondary={secondary} />
            </div>
            <div
              style={{
                flex: 1,
                borderRadius: 34,
                background: surfaceBg,
                border: `3px solid ${secondary}88`,
                boxShadow: isDark ? `0 18px 42px rgba(0,0,0,0.42)` : '0 14px 32px rgba(15,23,42,0.10)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: 18,
                position: 'relative',
                overflow: 'hidden'
              }}
            >
              <IllustrationMotif
                motif={(secondaryIl && secondaryIl.motif) || 'comparison_bars'}
                frame={frame}
                fps={fps}
                accent={(secondaryIl && secondaryIl.color) || secondary}
                secondary={accent}
              />
            </div>
            {calloutBadge && (
              <div
                style={{
                  position: 'absolute',
                  left: '50%',
                  top: '50%',
                  transform: 'translate(-50%, -50%)',
                  padding: '10px 20px',
                  borderRadius: 999,
                  backgroundColor: hlBg,
                  color: hlText,
                  fontSize: 20,
                  fontWeight: 900,
                  boxShadow: '0 10px 26px rgba(0,0,0,0.35)',
                  whiteSpace: 'nowrap',
                  zIndex: 5
                }}
              >
                {calloutBadge}
              </div>
            )}
          </div>
        )}

        {/* 3) FLOATING EDITORIAL — Asymmetric layered hero + side insight card */}
        {stageLayout === 'floating_editorial' && (
          <div style={{ width: '100%', height: '100%', display: 'flex', gap: 22, alignItems: 'center' }}>
            <div
              style={{
                flex: '1.45',
                height: '100%',
                borderRadius: 36,
                background: `linear-gradient(145deg, ${surfaceBg} 0%, ${accent}24 100%)`,
                border: `2.5px solid ${surfaceBorder}`,
                boxShadow: isDark ? '0 20px 48px rgba(0,0,0,0.45)' : '0 16px 36px rgba(15,23,42,0.12)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: 18
              }}
            >
              <IllustrationMotif motif={primaryIl.motif} frame={frame} fps={fps} accent={primaryIl.color || accent} secondary={secondary} />
            </div>
            <div style={{ flex: '0.85', height: '100%', display: 'flex', flexDirection: 'column', gap: 18 }}>
              <div
                style={{
                  padding: '18px 20px',
                  borderRadius: 26,
                  backgroundColor: hlBg,
                  color: hlText,
                  fontSize: 22,
                  fontWeight: 900,
                  textAlign: 'center',
                  letterSpacing: '0.03em',
                  boxShadow: `0 12px 26px ${hlBg}33`
                }}
              >
                {calloutBadge || `SAHNE 0${(block.index || 0) + 1}`}
              </div>
              <div
                style={{
                  flex: 1,
                  borderRadius: 28,
                  background: surfaceBg,
                  border: `2px solid ${secondary}66`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: 14
                }}
              >
                <IllustrationMotif
                  motif={(secondaryIl && secondaryIl.motif) || 'sound_waves'}
                  frame={frame}
                  fps={fps}
                  accent={(secondaryIl && secondaryIl.color) || secondary}
                  secondary={accent}
                />
              </div>
            </div>
          </div>
        )}

        {/* 4) SPOTLIGHT FOCUS — Dramatic glowing radial halo + HUD corner brackets */}
        {stageLayout === 'spotlight_focus' && (
          <div
            style={{
              position: 'relative',
              width: '100%',
              height: '100%',
              borderRadius: 40,
              background: `radial-gradient(circle at 50% 50%, ${accent}38 0%, ${surfaceBg} 68%)`,
              border: `2px solid ${accent}55`,
              boxShadow: isDark ? `0 0 65px ${accent}2E` : '0 18px 40px rgba(15,23,42,0.12)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 24,
              boxSizing: 'border-box'
            }}
          >
            {/* Sleek HUD corner brackets */}
            <div style={{ position: 'absolute', left: 22, top: 22, width: 34, height: 34, borderTop: `5px solid ${accent}`, borderLeft: `5px solid ${accent}`, borderRadius: '10px 0 0 0' }} />
            <div style={{ position: 'absolute', right: 22, top: 22, width: 34, height: 34, borderTop: `5px solid ${accent}`, borderRight: `5px solid ${accent}`, borderRadius: '0 10px 0 0' }} />
            <div style={{ position: 'absolute', left: 22, bottom: 22, width: 34, height: 34, borderBottom: `5px solid ${secondary}`, borderLeft: `5px solid ${secondary}`, borderRadius: '0 0 0 10px' }} />
            <div style={{ position: 'absolute', right: 22, bottom: 22, width: 34, height: 34, borderBottom: `5px solid ${secondary}`, borderRight: `5px solid ${secondary}`, borderRadius: '0 0 10px 0' }} />
            <div style={{ width: '88%', height: '88%' }}>
              <IllustrationMotif motif={primaryIl.motif} frame={frame} fps={fps} accent={primaryIl.color || accent} secondary={secondary} />
            </div>
            {calloutBadge && (
              <div
                style={{
                  position: 'absolute',
                  bottom: 20,
                  padding: '8px 22px',
                  borderRadius: 999,
                  backgroundColor: isDark ? 'rgba(15,23,42,0.88)' : 'rgba(255,255,255,0.92)',
                  border: `2px solid ${accent}`,
                  color: textColor,
                  fontSize: 20,
                  fontWeight: 800
                }}
              >
                {calloutBadge}
              </div>
            )}
          </div>
        )}

        {hasBadge && stageLayout !== 'spotlight_focus' && (
          <div style={{ position: 'absolute', right: 16, top: 16, width: 72, height: 72, zIndex: 6 }}>
            <IllustrationMotif motif="badge" frame={frame} fps={fps} accent={accent} secondary={secondary} />
          </div>
        )}
      </div>

      {/* ZONE F: Optional Bottom Takeaway Pill (36px BELOW subtitle corridor y=1106..1272) */}
      {Boolean(block.bottom_text) && (
        <div
          style={{
            position: 'absolute',
            left: REMOTION_SAFE_ZONES.leftMargin + 20,
            top: REMOTION_SAFE_ZONES.bottomLabel.top,
            width: REMOTION_SAFE_ZONES.contentWidth - 40,
            height: REMOTION_SAFE_ZONES.bottomLabel.height,
            borderRadius: 999,
            backgroundColor: isDark ? 'rgba(15, 23, 42, 0.76)' : 'rgba(255, 255, 255, 0.92)',
            border: `2px solid ${accent}66`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 22,
            fontWeight: 700,
            color: textColor,
            padding: '0 24px',
            boxSizing: 'border-box',
            overflow: 'hidden',
            whiteSpace: 'nowrap',
            textOverflow: 'ellipsis'
          }}
        >
          {block.bottom_text}
        </div>
      )}
    </AbsoluteFill>
  );
};

export const StoryboardVideo = (props) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const theme = (props && props.theme) || DEFAULT_STORYBOARD_PROPS.theme;
  const isDark = theme && typeof theme.is_dark === 'boolean' ? theme.is_dark : true;
  const blocks = Array.isArray(props && props.blocks) && props.blocks.length
    ? props.blocks
    : DEFAULT_STORYBOARD_PROPS.blocks;
  const accent = (theme && theme.accent_color) || '#38BDF8';
  const secondary = (theme && theme.secondary_color) || '#A855F7';
  const progressPct = Math.max(2, Math.min(100, ((frame + 1) / Math.max(1, durationInFrames)) * 100));

  return (
    <AbsoluteFill>
      <DynamicAtmosphereBackdrop frame={frame} fps={fps} theme={theme} />

      {blocks.map((block, idx) => (
        <Sequence
          key={idx}
          from={Math.max(0, Math.round(Number(block.fromFrame) || 0))}
          durationInFrames={Math.max(12, Math.round(Number(block.durationInFrames) || 60))}
        >
          <BlockSlide block={block} totalBlocks={blocks.length} theme={theme} />
        </Sequence>
      ))}

      {/* ZONE G: Glowing continuous bottom progress bar (y=1384..1408) */}
      <div
        style={{
          position: 'absolute',
          left: REMOTION_SAFE_ZONES.leftMargin,
          top: REMOTION_SAFE_ZONES.progressBar.top,
          width: REMOTION_SAFE_ZONES.contentWidth,
          height: REMOTION_SAFE_ZONES.progressBar.height,
          borderRadius: 999,
          backgroundColor: isDark ? 'rgba(15, 23, 42, 0.72)' : 'rgba(255, 255, 255, 0.88)',
          border: `2.5px solid ${accent}66`,
          overflow: 'hidden',
          boxSizing: 'border-box'
        }}
      >
        <div
          style={{
            width: `${progressPct.toFixed(2)}%`,
            height: '100%',
            borderRadius: 999,
            background: `linear-gradient(90deg, ${accent} 0%, ${secondary} 100%)`,
            boxShadow: isDark ? `0 0 18px ${accent}88` : 'none'
          }}
        />
      </div>
    </AbsoluteFill>
  );
};
