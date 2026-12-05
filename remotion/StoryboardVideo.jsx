import React from 'react';
import { AbsoluteFill, Sequence, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { IllustrationMotif } from './VectorIllustrations.jsx';

export const FREEFORM_SAFE_BOUNDS = Object.freeze({
  xMin: 64,
  xMax: 960,
  yMin: 376,
  yMax: 1440,
  width: 896,
  height: 1064,
  rightMargin: 120,
  bottomMargin: 480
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
        <svg viewBox="0 0 1080 1920" width="1080" height="1920" style={{ position: 'absolute', inset: 0, opacity: isDark ? 0.22 : 0.15 }}>
          <path
            d={`M -60 ${780 + Math.sin(t * 1.4) * 30} Q 270 ${680 - Math.cos(t * 1.4) * 34} 540 ${780 + Math.sin(t * 1.4) * 26} T 1140 ${760 + Math.cos(t * 1.4) * 30} L 1140 1300 L -60 1300 Z`}
            fill={accent}
          />
          <path
            d={`M -60 ${1020 - Math.sin(t * 1.1) * 26} Q 340 ${1120 + Math.cos(t * 1.1) * 30} 660 ${1000 - Math.sin(t * 1.1) * 22} T 1140 ${1040} L 1140 1520 L -60 1520 Z`}
            fill={secondary}
            opacity="0.62"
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
        const py = 1860 - ((t * (66 + i * 11) + i * 220) % 1500);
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
  const riseY = (1 - chunkEnter) * 26;

  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignContent: 'center',
        justifyContent: align === 'left' ? 'flex-start' : 'center',
        gap: '12px 15px',
        transform: `translateY(${riseY.toFixed(1)}px)`,
        opacity: Math.min(1, chunkEnter * 1.4),
        width: '100%'
      }}
    >
      {(active.tokens || []).map((tok, idx) => {
        const pop = tok.isHighlighted
          ? spring({
            frame: Math.max(0, localFrame - (tok.chunkAppearFrame || 0)),
            fps,
            config: { damping: 12, stiffness: 200 }
          })
          : 0;
        const lit = tok.isHighlighted && pop > 0.05;
        const tilt = lit && tok.isNumber ? '-2deg' : (lit ? (idx % 2 === 0 ? '-1.2deg' : '1.1deg') : '0deg');
        return (
          <span
            key={`${active.index}-${idx}`}
            style={{
              display: 'inline-block',
              fontSize: tok.isNumber ? Math.round(fontSize * 1.1) : fontSize,
              lineHeight: 1.16,
              fontWeight: 900,
              letterSpacing: '-0.015em',
              color: lit ? hlText : textColor,
              padding: lit ? '6px 18px' : '4px 3px',
              borderRadius: lit ? 16 : 0,
              backgroundColor: lit ? hlBg : 'transparent',
              boxShadow: lit ? `0 12px 30px ${hlBg}55` : 'none',
              textShadow: lit
                ? 'none'
                : (isDark
                  ? '0 6px 24px rgba(0,0,0,0.72), 0 2px 4px rgba(0,0,0,0.85)'
                  : '0 4px 16px rgba(255,255,255,0.85)'),
              transform: lit ? `scale(${(0.88 + 0.14 * pop).toFixed(3)}) rotate(${tilt})` : 'none'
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
 * Şablonsuz, sahneye göre özgürce değişen 5 tam ekran açık kompozisyon düzeni.
 * TÜM metin ve kritik öğeler Reels/Shorts/TikTok güvenli alanı içinde kalır
 * (x: 64..960, y: 376..1440 => sağ >= 120px, alt >= 480px, üst >= 376px).
 */
const FreeformScene = ({ block, theme }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const durFrames = Math.max(12, Number(block.durationInFrames) || 60);

  const isDark = theme && typeof theme.is_dark === 'boolean' ? theme.is_dark : true;
  const accent = block.accent_color || (theme && theme.accent_color) || '#38BDF8';
  const secondary = (theme && theme.secondary_color) || '#A855F7';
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
  const primaryIl = illustrations[0] || { motif: 'smart_emblem', color: accent };
  const secondaryIl = illustrations.find((il, i) => i > 0 && il.motif !== 'badge') || null;
  const fullWidthMotif = primaryIl.motif === 'traffic_scene' || primaryIl.motif === 'process_timeline';

  const safeLeft = FREEFORM_SAFE_BOUNDS.xMin;
  const safeW = FREEFORM_SAFE_BOUNDS.width;

  return (
    <AbsoluteFill style={{ opacity: fadeOpacity, fontFamily: "'Segoe UI', Arial, sans-serif" }}>
      {/* Per-scene atmospheric glow wash */}
      {Boolean(block.scene_bg_tint) && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: `radial-gradient(ellipse at 50% 45%, ${block.scene_bg_tint}${isDark ? '72' : '30'} 0%, transparent 72%)`,
            pointerEvents: 'none'
          }}
        />
      )}

      {/* 1) HERO CENTER OPEN — Açık, kutusuz büyük merkez illüstrasyon + altta kalın kinetik yazı */}
      {compMode === 'hero_center_open' && (
        <>
          <div
            style={{
              position: 'absolute',
              left: safeLeft,
              top: 392,
              width: safeW,
              height: 60,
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
              top: 472,
              width: safeW,
              height: 460,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-evenly',
              transform: `translate3d(${cam.tx.toFixed(1)}px, ${((1 - enter) * 44 + cam.ty).toFixed(1)}px, 0) scale(${cam.scale.toFixed(3)})`
            }}
          >
            {/* Open soft halo behind hero (NO rectangular box!) */}
            <div
              style={{
                position: 'absolute',
                width: 440,
                height: 440,
                borderRadius: '50%',
                background: `radial-gradient(circle, ${accent}2E 0%, transparent 70%)`
              }}
            />
            {fullWidthMotif || !secondaryIl ? (
              <div style={{ width: '96%', height: '94%', position: 'relative', zIndex: 2 }}>
                <IllustrationMotif motif={primaryIl.motif} frame={frame} fps={fps} accent={primaryIl.color || accent} secondary={secondary} />
              </div>
            ) : (
              <>
                <div style={{ width: '56%', height: '92%', position: 'relative', zIndex: 2 }}>
                  <IllustrationMotif motif={primaryIl.motif} frame={frame} fps={fps} accent={primaryIl.color || accent} secondary={secondary} />
                </div>
                <div style={{ width: '38%', height: '78%', position: 'relative', zIndex: 2 }}>
                  <IllustrationMotif motif={secondaryIl.motif} frame={frame} fps={fps} accent={secondaryIl.color || secondary} secondary={accent} />
                </div>
              </>
            )}
          </div>

          <div
            style={{
              position: 'absolute',
              left: safeLeft,
              top: 970,
              width: safeW,
              height: 390,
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
              fontSize={54}
            />
          </div>
        </>
      )}

      {/* 2) KINETIC TYPE LEAD — Üstte dev vurgulu kinetik tipografi + altta açık tam genişlik sahne */}
      {compMode === 'kinetic_type_lead' && (
        <>
          <div
            style={{
              position: 'absolute',
              left: safeLeft,
              top: 396,
              width: safeW,
              height: 340,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 22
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
              fontSize={56}
            />
          </div>

          <div
            style={{
              position: 'absolute',
              left: safeLeft,
              top: 785,
              width: safeW,
              height: 540,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-evenly',
              transform: `translate3d(${cam.tx.toFixed(1)}px, ${((1 - enter) * 56 + cam.ty).toFixed(1)}px, 0) scale(${cam.scale.toFixed(3)})`
            }}
          >
            <div
              style={{
                position: 'absolute',
                width: 520,
                height: 360,
                borderRadius: '50%',
                background: `radial-gradient(ellipse, ${secondary}2E 0%, transparent 72%)`
              }}
            />
            {fullWidthMotif || !secondaryIl ? (
              <div style={{ width: '96%', height: '92%', position: 'relative', zIndex: 2 }}>
                <IllustrationMotif motif={primaryIl.motif} frame={frame} fps={fps} accent={primaryIl.color || accent} secondary={secondary} />
              </div>
            ) : (
              <>
                <div style={{ width: '56%', height: '90%', position: 'relative', zIndex: 2 }}>
                  <IllustrationMotif motif={primaryIl.motif} frame={frame} fps={fps} accent={primaryIl.color || accent} secondary={secondary} />
                </div>
                <div style={{ width: '38%', height: '76%', position: 'relative', zIndex: 2 }}>
                  <IllustrationMotif motif={secondaryIl.motif} frame={frame} fps={fps} accent={secondaryIl.color || secondary} secondary={accent} />
                </div>
              </>
            )}
          </div>
        </>
      )}

      {/* 3) SPLIT VERSUS — Tam ekran çift renkli açık karşılaştırma (kutu yok!) + altta kinetik yazı */}
      {compMode === 'split_versus' && (
        <>
          {/* Full-bleed subtle dual-tone split wash */}
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 370,
              width: '50%',
              height: 580,
              background: `linear-gradient(135deg, ${accent}${isDark ? '24' : '16'} 0%, transparent 80%)`
            }}
          />
          <div
            style={{
              position: 'absolute',
              right: 0,
              top: 370,
              width: '50%',
              height: 580,
              background: `linear-gradient(225deg, ${secondary}${isDark ? '24' : '16'} 0%, transparent 80%)`
            }}
          />
          {/* Subtle animated vertical divider beam */}
          <div
            style={{
              position: 'absolute',
              left: safeLeft + safeW / 2 - 2,
              top: 430,
              width: 4,
              height: 460,
              borderRadius: 4,
              background: `linear-gradient(180deg, transparent 0%, ${accent}AA 35%, ${secondary}AA 65%, transparent 100%)`
            }}
          />

          <div
            style={{
              position: 'absolute',
              left: safeLeft,
              top: 430,
              width: safeW,
              height: 460,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 36,
              transform: `translate3d(${cam.tx.toFixed(1)}px, ${cam.ty.toFixed(1)}px, 0) scale(${cam.scale.toFixed(3)})`
            }}
          >
            <div style={{ flex: 1, height: '88%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <IllustrationMotif motif={primaryIl.motif} frame={frame} fps={fps} accent={primaryIl.color || accent} secondary={secondary} />
            </div>
            <div style={{ flex: 1, height: '88%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <IllustrationMotif
                motif={(secondaryIl && secondaryIl.motif) || 'comparison_bars'}
                frame={frame}
                fps={fps}
                accent={(secondaryIl && secondaryIl.color) || secondary}
                secondary={accent}
              />
            </div>
          </div>

          <div
            style={{
              position: 'absolute',
              left: safeLeft,
              top: 902,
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
              top: 985,
              width: safeW,
              height: 390,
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
              fontSize={52}
            />
          </div>
        </>
      )}

      {/* 4) EDITORIAL OFFSET — Asimetrik dergi düzeni: solda açık illüstrasyon, sağda kalın sol-hizalı yazı + etiket */}
      {compMode === 'editorial_offset' && (
        <>
          <div
            style={{
              position: 'absolute',
              left: safeLeft,
              top: 430,
              width: 430,
              height: 540,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transform: `translate3d(${cam.tx.toFixed(1)}px, ${((1 - enter) * 38 + cam.ty).toFixed(1)}px, 0) scale(${cam.scale.toFixed(3)})`
            }}
          >
            <div
              style={{
                position: 'absolute',
                width: 390,
                height: 390,
                borderRadius: '50%',
                background: `radial-gradient(circle, ${accent}32 0%, transparent 72%)`
              }}
            />
            <div style={{ width: '96%', height: '86%', position: 'relative', zIndex: 2 }}>
              <IllustrationMotif motif={primaryIl.motif} frame={frame} fps={fps} accent={primaryIl.color || accent} secondary={secondary} />
            </div>
          </div>

          <div
            style={{
              position: 'absolute',
              left: safeLeft + 458,
              top: 450,
              width: safeW - 458,
              height: 520,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-start',
              justifyContent: 'center',
              gap: 24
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
              fontSize={46}
            />
          </div>

          {/* Open subtle kinetic accent wave/support below (strictly inside y<=1380) */}
          {secondaryIl && (
            <div
              style={{
                position: 'absolute',
                left: safeLeft + 110,
                top: 1020,
                width: safeW - 220,
                height: 330,
                opacity: 0.92,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <IllustrationMotif motif={secondaryIl.motif} frame={frame} fps={fps} accent={secondaryIl.color || secondary} secondary={accent} />
            </div>
          )}
        </>
      )}

      {/* 5) FOCUS CALLOUT — Açık kanvas üzerinde dramatik odak halkası + sahneye gömülü yazı */}
      {compMode === 'focus_callout' && (
        <>
          <div
            style={{
              position: 'absolute',
              left: safeLeft,
              top: 410,
              width: safeW,
              height: 510,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transform: `translate3d(${cam.tx.toFixed(1)}px, ${cam.ty.toFixed(1)}px, 0) scale(${cam.scale.toFixed(3)})`
            }}
          >
            <div
              style={{
                position: 'absolute',
                width: 470,
                height: 470,
                borderRadius: '50%',
                background: `radial-gradient(circle, ${accent}38 0%, ${secondary}18 45%, transparent 72%)`
              }}
            />
            <div
              style={{
                position: 'absolute',
                width: 430,
                height: 430,
                borderRadius: '50%',
                border: `3px dashed ${accent}52`,
                transform: `rotate(${(t * 16).toFixed(1)}deg)`
              }}
            />
            <div style={{ width: '80%', height: '84%', position: 'relative', zIndex: 2 }}>
              <IllustrationMotif motif={primaryIl.motif} frame={frame} fps={fps} accent={primaryIl.color || accent} secondary={secondary} />
            </div>
          </div>

          <div
            style={{
              position: 'absolute',
              left: safeLeft,
              top: 932,
              width: safeW,
              height: 58,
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
              top: 1012,
              width: safeW,
              height: 360,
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
              fontSize={54}
            />
          </div>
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
