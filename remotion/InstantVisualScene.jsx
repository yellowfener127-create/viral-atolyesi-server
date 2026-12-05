import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { IllustrationMotif } from './VectorIllustrations.jsx';

const DEFAULT_SAFE_BOUNDS = Object.freeze({
  xMin: 64,
  xMax: 960,
  yMin: 150,
  yMax: 1450,
  width: 896,
  height: 1300
});

const DEFAULT_SUBTITLE_ANCHOR = Object.freeze({
  xMin: 64,
  xMax: 960,
  yMin: 910,
  yMax: 1185,
  width: 896,
  height: 275
});

/**
 * Versiyon 2 — Kutu Zorunluluğu Olmayan Anlık Görsel Akış Motoru (InstantVisualScene).
 *
 * - Mevcut Versiyon 1 (step/panel iskeleti) tamamen korunur; bu bileşen yalnızca `visualVersion === 'v2'`
 *   seçildiğinde çalışır.
 * - Görselleri zorla kart/kutu içine hapsetmez: her yeni konuşma kavramıyla doğrudan konuyu/nesneyi/mekanizmayı
 *   betimleyen çizimler açık kanvasa akıcı şekilde girip çıkar, dönüşür ve izleyiciyi ekranda tutar.
 * - Sabit kümülatif altyazı konumu (y=910..1185) ve Reels/Shorts/TikTok güvenli alanları %100 korunur.
 */

const computeCueTransform = (action, enterPop, exitProg, t) => {
  const floatY = Math.sin(t * 3.1) * 9;
  const exitShiftX = exitProg * -76;
  const exitScale = 1 - exitProg * 0.24;

  switch (action) {
    case 'tap_ripple':
      return {
        tx: exitShiftX,
        ty: (1 - enterPop) * -46 + floatY * 0.5,
        scale: (0.76 + 0.24 * enterPop) * exitScale,
        rot: (1 - enterPop) * -4
      };
    case 'write_stroke':
      return {
        tx: (1 - enterPop) * -80 + exitShiftX,
        ty: floatY * 0.7,
        scale: (0.82 + 0.18 * enterPop) * exitScale,
        rot: (1 - enterPop) * -5
      };
    case 'unlock_pop':
      return {
        tx: exitShiftX,
        ty: (1 - enterPop) * 34 + floatY * 0.6,
        scale: (0.68 + 0.32 * enterPop) * exitScale,
        rot: Math.sin(t * 4) * 2
      };
    case 'drop_splash':
      return {
        tx: exitShiftX,
        ty: (1 - enterPop) * -68 + floatY * 0.7,
        scale: (0.78 + 0.22 * enterPop) * exitScale,
        rot: 0
      };
    case 'count_surge':
      return {
        tx: exitShiftX,
        ty: (1 - enterPop) * 44 + floatY * 0.4,
        scale: (0.72 + 0.28 * enterPop) * exitScale,
        rot: 0
      };
    case 'compare_tilt':
      return {
        tx: (1 - enterPop) * 56 + exitShiftX,
        ty: floatY * 0.5,
        scale: (0.8 + 0.2 * enterPop) * exitScale,
        rot: Math.sin(t * 2.8) * 2.5
      };
    case 'swoosh_enter':
      return {
        tx: (1 - enterPop) * 120 + exitShiftX,
        ty: (1 - enterPop) * 18 + floatY * 0.7,
        scale: (0.78 + 0.22 * enterPop) * exitScale,
        rot: (1 - enterPop) * 8
      };
    default:
      return {
        tx: exitShiftX,
        ty: (1 - enterPop) * 36 + floatY,
        scale: (0.74 + 0.26 * enterPop) * exitScale,
        rot: (1 - enterPop) * -3
      };
  }
};

const InstantActionFx = ({ action, localF, fps, accent, secondary, hlBg }) => {
  const t = localF / Math.max(1, fps);
  const ringR = 74 + Math.min(250, t * 210);
  const fade = Math.max(0, 0.58 * (1 - Math.min(1, t * 0.95)));

  return (
    <svg
      viewBox="0 0 896 720"
      width="100%"
      height="100%"
      style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 1 }}
    >
      {(action === 'tap_ripple' || action === 'drop_splash') && (
        <>
          <circle cx="448" cy="360" r={ringR} fill="none" stroke={accent} strokeWidth="4.5" opacity={fade} />
          <circle cx="448" cy="360" r={ringR * 0.68} fill="none" stroke={hlBg} strokeWidth="3.5" opacity={fade * 0.95} />
        </>
      )}

      {(action === 'unlock_pop' || action === 'morph_burst') && (
        <g transform="translate(448, 355)" opacity={Math.max(0, 0.72 - t * 0.65)}>
          {[0, 36, 72, 108, 144, 180, 216, 252, 288, 324].map((deg) => (
            <line
              key={deg}
              x1="0"
              y1={-110 - t * 44}
              x2="0"
              y2={-152 - t * 78}
              stroke={deg % 72 === 0 ? hlBg : accent}
              strokeWidth="5.5"
              strokeLinecap="round"
              transform={`rotate(${deg})`}
            />
          ))}
        </g>
      )}

      {(action === 'swoosh_enter' || action === 'write_stroke') && (
        <g opacity={Math.max(0, 0.62 - t * 0.45)}>
          <path
            d={`M 70 ${560 + Math.sin(t * 6) * 14} Q 340 ${510 - Math.cos(t * 5) * 18} 820 ${548 + Math.sin(t * 5) * 12}`}
            fill="none"
            stroke={secondary}
            strokeWidth="5"
            strokeDasharray="16 12"
            strokeLinecap="round"
          />
          <polyline
            points="792,528 824,548 794,568"
            fill="none"
            stroke={hlBg}
            strokeWidth="5.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      )}

      {(action === 'count_surge' || action === 'compare_tilt') && (
        <g opacity={0.45}>
          <circle
            cx="448"
            cy="360"
            r={255 + Math.sin(t * 4) * 10}
            fill="none"
            stroke={accent}
            strokeWidth="3"
            strokeDasharray="12 14"
            transform={`rotate(${(t * 28).toFixed(1)} 448 360)`}
          />
        </g>
      )}
    </svg>
  );
};

export const InstantVisualScene = ({
  block,
  theme,
  SubtitleRenderer,
  safeBounds = DEFAULT_SAFE_BOUNDS,
  subtitleAnchor = DEFAULT_SUBTITLE_ANCHOR
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const isDark = theme && typeof theme.is_dark === 'boolean' ? theme.is_dark : true;
  const accent = block.accent_color || (theme && theme.accent_color) || '#38BDF8';
  const secondary = (theme && theme.secondary_color) || '#34D399';
  const textColor = (theme && theme.text_color) || (isDark ? '#F8FAFC' : '#0F172A');
  const hlBg = block.highlight_color || (theme && theme.highlight_bg) || '#FACC15';
  const hlText = block.highlight_text || (theme && theme.highlight_text) || '#0F172A';

  const isFirst = Boolean(block.isFirst || block.index === 0);
  const fadeOpacity = isFirst
    ? 1
    : interpolate(frame, [0, 3], [0.95, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  const cues = Array.isArray(block.instantVisuals) && block.instantVisuals.length
    ? block.instantVisuals
    : [{
      index: 0,
      enterFrame: 0,
      exitFrame: Math.max(30, Number(block.durationInFrames) || 60),
      visual_subject: (block.illustrations && block.illustrations[0] && block.illustrations[0].motif) || 'spark_gear',
      container_style: 'free_floating',
      action: 'morph_burst',
      position: 'center',
      callout_text: '',
      color: accent,
      secondaryColor: secondary
    }];

  let activeIdx = cues.length - 1;
  for (let i = 0; i < cues.length; i++) {
    if (frame >= cues[i].enterFrame && frame < cues[i].exitFrame) {
      activeIdx = i;
      break;
    }
  }
  const activeCue = cues[activeIdx] || cues[0];
  const prevCue = activeIdx > 0 ? cues[activeIdx - 1] : null;
  const localF = Math.max(0, frame - (activeCue.enterFrame || 0));
  const enterPop = spring({ frame: localF, fps, config: { damping: 13, stiffness: 205 } });

  const cueSpan = Math.max(12, (activeCue.exitFrame || 60) - (activeCue.enterFrame || 0));
  const exitProg = activeIdx < cues.length - 1
    ? interpolate(localF, [Math.max(4, cueSpan - 8), cueSpan], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
    : 0;

  const tr = computeCueTransform(activeCue.action, enterPop, exitProg, t);

  // Previous visual softly echoes off-axis for 12 frames so handoff feels like live visual morphing
  const prevGhostAge = prevCue ? Math.max(0, frame - (activeCue.enterFrame || 0)) : 999;
  const showPrevGhost = Boolean(prevCue && prevGhostAge < 12);
  const prevGhostOpacity = showPrevGhost ? interpolate(prevGhostAge, [0, 12], [0.42, 0], { extrapolateRight: 'clamp' }) : 0;

  // Position slight organic offsets within open canvas (never trapped in identical center box!)
  const posOffset = activeCue.position === 'upper_left'
    ? { x: -34, y: -18 }
    : activeCue.position === 'upper_right'
      ? { x: 34, y: -14 }
      : activeCue.position === 'lower_stage'
        ? { x: 0, y: 26 }
        : { x: 0, y: 0 };

  const safeLeft = safeBounds.xMin;
  const safeW = safeBounds.width;

  const isCleanCard = activeCue.container_style === 'clean_card';
  const showHalo = activeCue.container_style === 'subtle_halo' || activeCue.container_style === 'free_floating';
  const cueAccent = activeCue.color || accent;
  const cueSecondary = activeCue.secondaryColor || secondary;
  const calloutPop = spring({ frame: Math.max(0, localF - 2), fps, config: { damping: 14, stiffness: 210 } });

  return (
    <AbsoluteFill style={{ opacity: fadeOpacity, fontFamily: "'Segoe UI', Arial, sans-serif" }}>
      {/* Per-scene subtle atmospheric depth tint */}
      {Boolean(block.scene_bg_tint) && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: `radial-gradient(ellipse at 50% 38%, ${block.scene_bg_tint}${isDark ? '78' : '2E'} 0%, transparent 72%)`,
            pointerEvents: 'none'
          }}
        />
      )}

      {/* Radiant finale luminance so closing scene stays lively & bright */}
      {Boolean(block.isLast) && (
        <>
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: `radial-gradient(ellipse at 50% 38%, ${hlBg}28 0%, ${accent}20 44%, transparent 74%)`,
              pointerEvents: 'none'
            }}
          />
          <svg viewBox="0 0 1080 1920" width="1080" height="1920" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
            {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
              const sx = 110 + i * 124 + Math.sin(t * 2.4 + i) * 24;
              const sy = 1520 - ((t * (115 + i * 16) + i * 170) % 1340);
              return (
                <circle
                  key={i}
                  cx={sx}
                  cy={sy}
                  r={5 + (i % 3) * 3}
                  fill={i % 2 === 0 ? hlBg : accent}
                  opacity={0.48 + 0.38 * Math.sin(t * 5 + i)}
                />
              );
            })}
          </svg>
        </>
      )}

      {/* OPEN BOX-FREE VISUAL STAGE (y: 145..890) — Direct live depiction of spoken ideas */}
      <div
        style={{
          position: 'absolute',
          left: safeLeft,
          top: 145,
          width: safeW,
          height: 745,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          pointerEvents: 'none'
        }}
      >
        {/* Dynamic action FX behind active instant visual */}
        <InstantActionFx
          action={activeCue.action}
          localF={localF}
          fps={fps}
          accent={cueAccent}
          secondary={cueSecondary}
          hlBg={hlBg}
        />

        {/* Soft open radial aura (NOT a box!) */}
        {showHalo && (
          <div
            style={{
              position: 'absolute',
              width: 620,
              height: 520,
              borderRadius: '50%',
              background: `radial-gradient(circle, ${cueAccent}${isDark ? '30' : '22'} 0%, ${cueSecondary}12 46%, transparent 72%)`,
              transform: `translate(${posOffset.x}px, ${posOffset.y}px) scale(${(0.92 + 0.10 * enterPop).toFixed(3)})`
            }}
          />
        )}

        {/* Receding ghost of previous instant visual for buttery concept handoff */}
        {showPrevGhost && (
          <div
            style={{
              position: 'absolute',
              width: 440,
              height: 360,
              opacity: prevGhostOpacity,
              transform: `translate(${(-150 - prevGhostAge * 10).toFixed(1)}px, -24px) scale(${(0.74 - prevGhostAge * 0.015).toFixed(3)})`,
              zIndex: 2
            }}
          >
            <IllustrationMotif
              motif={prevCue.visual_subject}
              frame={frame}
              fps={fps}
              accent={prevCue.color || secondary}
              secondary={accent}
              emotion={block.character_emotion || 'curious'}
              pose={block.character_pose || 'point_side'}
            />
          </div>
        )}

        {/* Active Instant Visual — Open canvas by default, optional clean_card ONLY when explicitly requested */}
        <div
          style={{
            position: 'relative',
            width: isCleanCard ? 740 : 790,
            height: isCleanCard ? 540 : 600,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: isCleanCard ? 34 : 0,
            background: isCleanCard
              ? (isDark ? 'rgba(15, 23, 42, 0.56)' : 'rgba(255, 255, 255, 0.82)')
              : 'transparent',
            border: isCleanCard ? `2px solid ${cueAccent}55` : 'none',
            boxShadow: isCleanCard ? `0 22px 52px rgba(2,6,23,0.42)` : 'none',
            filter: isCleanCard ? 'none' : `drop-shadow(0 22px 34px rgba(2, 6, 23, ${isDark ? '0.62' : '0.18'}))`,
            transform: `translate3d(${(posOffset.x + tr.tx).toFixed(1)}px, ${(posOffset.y + tr.ty).toFixed(1)}px, 0) scale(${tr.scale.toFixed(3)}) rotate(${tr.rot.toFixed(2)}deg)`,
            opacity: Math.max(0.15, Math.min(1, enterPop * 1.15) * (1 - exitProg * 0.65)),
            zIndex: 4
          }}
        >
          <div style={{ width: '92%', height: '90%' }}>
            <IllustrationMotif
              motif={activeCue.visual_subject}
              frame={frame}
              fps={fps}
              accent={cueAccent}
              secondary={cueSecondary}
              emotion={block.character_emotion || 'curious'}
              pose={block.character_pose || 'explain_open'}
            />
          </div>
        </div>

        {/* Optional lightweight floating micro-tag ONLY when Gemini sets a crisp 1-2 word callout */}
        {Boolean(activeCue.callout_text) && (
          <div
            style={{
              position: 'absolute',
              top: 22,
              right: 16,
              padding: '10px 22px',
              borderRadius: 999,
              backgroundColor: hlBg,
              color: hlText,
              fontSize: 22,
              fontWeight: 900,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
              boxShadow: `0 12px 28px ${hlBg}66`,
              transform: `translateY(${((1 - calloutPop) * -14).toFixed(1)}px) scale(${(0.88 + 0.12 * calloutPop).toFixed(3)})`,
              opacity: Math.min(1, calloutPop * 1.2),
              zIndex: 6
            }}
          >
            {activeCue.callout_text}
          </div>
        )}
      </div>

      {/* SABİT KÜMÜLATİF ALTYAZI KONUMU (y=910..1185) — %100 KORUNUR */}
      <div
        style={{
          position: 'absolute',
          left: subtitleAnchor.xMin,
          top: subtitleAnchor.yMin,
          width: subtitleAnchor.width,
          height: subtitleAnchor.height,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '0 10px',
          boxSizing: 'border-box',
          zIndex: 8
        }}
      >
        {SubtitleRenderer && (
          <SubtitleRenderer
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
        )}
      </div>

      {/* KUTUSUZ AÇIK ALT RİTİM & ANLIK AKIŞ İZİ (y=1225..1420) — Güvenli alan içi, ağır kutu/telemetri yok */}
      <div
        style={{
          position: 'absolute',
          left: safeLeft,
          top: 1230,
          width: safeW,
          height: 180,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 20,
          zIndex: 6,
          pointerEvents: 'none'
        }}
      >
        {/* Minimal glowing live instant-cue progression beads */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          {cues.map((c, cIdx) => {
            const isCur = cIdx === activeIdx;
            const isDone = cIdx < activeIdx;
            return (
              <div
                key={cIdx}
                style={{
                  width: isCur ? 52 : 16,
                  height: 12,
                  borderRadius: 999,
                  backgroundColor: isCur ? hlBg : (isDone ? accent : `${accent}44`),
                  boxShadow: isCur ? `0 0 18px ${hlBg}99` : 'none'
                }}
              />
            );
          })}
        </div>

        {/* Open living kinetic pulse wave */}
        <svg viewBox="0 0 820 44" width="820" height="44" style={{ opacity: 0.72 }}>
          <path
            d={`M 10 ${22 + Math.sin(t * 3.4) * 10} Q 210 ${6 - Math.cos(t * 3.0) * 12} 410 ${22 + Math.sin(t * 3.4) * 10} T 810 ${22 - Math.sin(t * 3.0) * 10}`}
            fill="none"
            stroke={cueAccent}
            strokeWidth="4"
            strokeLinecap="round"
          />
          <circle cx={40 + ((t * 210) % 740)} cy={22 + Math.sin(t * 5.2) * 8} r="6.5" fill={hlBg} />
        </svg>
      </div>
    </AbsoluteFill>
  );
};
