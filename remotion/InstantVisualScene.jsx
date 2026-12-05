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
  yMin: 1185,
  yMax: 1445,
  width: 896,
  height: 260
});

/**
 * 7 farklı tam-ekran uzamsal bölge (y: 135..1160, 896x1025 görsel tuvali içinde).
 * Öğelerin sürekli ekranın en üstüne aynı noktaya yığılmasını engeller;
 * anlatıma göre üst, orta, alt-orta, sol, sağ ve çapraz akış dağılımı kurar.
 */
export const SPATIAL_ZONE_RECTS = Object.freeze({
  upper_left: Object.freeze({ left: 16, top: 20, width: 650, height: 530 }),
  upper_right: Object.freeze({ left: 230, top: 32, width: 650, height: 530 }),
  mid_left: Object.freeze({ left: 14, top: 245, width: 660, height: 545 }),
  mid_right: Object.freeze({ left: 222, top: 255, width: 660, height: 545 }),
  center_hero: Object.freeze({ left: 58, top: 190, width: 780, height: 620 }),
  lower_center: Object.freeze({ left: 78, top: 450, width: 740, height: 550 }),
  full_span: Object.freeze({ left: 14, top: 170, width: 868, height: 670 })
});

const resolveZoneRect = (position) => {
  const key = String(position || '').trim().toLowerCase();
  if (SPATIAL_ZONE_RECTS[key]) return SPATIAL_ZONE_RECTS[key];
  if (key === 'lower_stage') return SPATIAL_ZONE_RECTS.lower_center;
  return SPATIAL_ZONE_RECTS.center_hero;
};

const computeCueTransform = (action, enterPop, exitProg, t) => {
  const floatY = Math.sin(t * 2.8) * 7;
  const exitScale = 1 - exitProg * 0.18;

  switch (action) {
    case 'tap_ripple':
      return {
        tx: 0,
        ty: (1 - enterPop) * -42 + floatY * 0.4,
        scale: (0.80 + 0.20 * enterPop) * exitScale,
        rot: (1 - enterPop) * -3
      };
    case 'write_stroke':
      return {
        tx: (1 - enterPop) * -72,
        ty: floatY * 0.6,
        scale: (0.84 + 0.16 * enterPop) * exitScale,
        rot: (1 - enterPop) * -4
      };
    case 'unlock_pop':
      return {
        tx: 0,
        ty: (1 - enterPop) * 30 + floatY * 0.5,
        scale: (0.72 + 0.28 * enterPop) * exitScale,
        rot: Math.sin(t * 3.8) * 1.8
      };
    case 'drop_splash':
      return {
        tx: 0,
        ty: (1 - enterPop) * -60 + floatY * 0.6,
        scale: (0.80 + 0.20 * enterPop) * exitScale,
        rot: 0
      };
    case 'count_surge':
      return {
        tx: 0,
        ty: (1 - enterPop) * 38 + floatY * 0.4,
        scale: (0.76 + 0.24 * enterPop) * exitScale,
        rot: 0
      };
    case 'compare_tilt':
      return {
        tx: (1 - enterPop) * 48,
        ty: floatY * 0.5,
        scale: (0.82 + 0.18 * enterPop) * exitScale,
        rot: Math.sin(t * 2.6) * 2
      };
    case 'swoosh_enter':
      return {
        tx: (1 - enterPop) * 96,
        ty: (1 - enterPop) * 14 + floatY * 0.6,
        scale: (0.82 + 0.18 * enterPop) * exitScale,
        rot: (1 - enterPop) * 6
      };
    default:
      return {
        tx: 0,
        ty: (1 - enterPop) * 30 + floatY * 0.7,
        scale: (0.78 + 0.22 * enterPop) * exitScale,
        rot: (1 - enterPop) * -2.5
      };
  }
};

/**
 * Yalnızca senaryo aksiyonuyla birebir ilişkili anlık efektler:
 * - tap_ripple / drop_splash: tam temas/damla merkezinde yayılan halka
 * - unlock_pop: tam açılım merkezinde kısa ışık huzmesi
 * Anlamsız rastgele dalga, boş çember veya süs çizgisi YOKTUR.
 */
const SemanticActionFx = ({ action, cx, cy, localF, fps, accent, hlBg }) => {
  const t = localF / Math.max(1, fps);
  if (t > 0.95) return null;
  const ringR = 64 + Math.min(220, t * 200);
  const fade = Math.max(0, 0.52 * (1 - t / 0.95));

  if (action === 'tap_ripple' || action === 'drop_splash') {
    return (
      <svg viewBox="0 0 896 1025" width="100%" height="100%" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 1 }}>
        <circle cx={cx} cy={cy} r={ringR} fill="none" stroke={accent} strokeWidth="4" opacity={fade} />
        <circle cx={cx} cy={cy} r={ringR * 0.64} fill="none" stroke={hlBg} strokeWidth="3" opacity={fade * 0.9} />
      </svg>
    );
  }
  if (action === 'unlock_pop') {
    return (
      <svg viewBox="0 0 896 1025" width="100%" height="100%" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 1 }}>
        <g transform={`translate(${cx}, ${cy})`} opacity={fade}>
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <line
              key={deg}
              x1="0"
              y1={-95 - t * 38}
              x2="0"
              y2={-135 - t * 68}
              stroke={deg % 90 === 0 ? hlBg : accent}
              strokeWidth="4.5"
              strokeLinecap="round"
              transform={`rotate(${deg})`}
            />
          ))}
        </g>
      </svg>
    );
  }
  return null;
};

/**
 * Bir kavramdan başka bölgedeki yeni kavrama geçerken yalnızca geçiş anında (~14 kare)
 * göz akışını yönlendiren anlamlı sebep-sonuç bağlantı oku.
 */
const SpatialHandoffConnector = ({ fromRect, toRect, progress, accent, hlBg }) => {
  if (!fromRect || !toRect || progress <= 0 || progress >= 1) return null;
  const x1 = fromRect.left + fromRect.width * 0.5;
  const y1 = fromRect.top + fromRect.height * 0.5;
  const x2 = toRect.left + toRect.width * 0.5;
  const y2 = toRect.top + toRect.height * 0.5;
  const dist = Math.hypot(x2 - x1, y2 - y1);
  if (dist < 110) return null;
  const mx = (x1 + x2) * 0.5 + (y1 < y2 ? 42 : -42);
  const my = (y1 + y2) * 0.5;
  const op = Math.sin(progress * Math.PI) * 0.62;
  return (
    <svg viewBox="0 0 896 1025" width="100%" height="100%" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 2 }}>
      <path
        d={`M ${x1.toFixed(1)} ${y1.toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`}
        fill="none"
        stroke={accent}
        strokeWidth="4.5"
        strokeDasharray="14 10"
        strokeLinecap="round"
        opacity={op}
      />
      <circle cx={x2} cy={y2} r="9" fill={hlBg} opacity={op} />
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
  const hlStyle = block.highlight_style || (theme && theme.highlight_style) || 'pill_accent';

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
      position: 'center_hero',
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
  const enterPop = spring({ frame: localF, fps, config: { damping: 14, stiffness: 200 } });

  const cueSpan = Math.max(12, (activeCue.exitFrame || 60) - (activeCue.enterFrame || 0));
  const exitProg = activeIdx < cues.length - 1
    ? interpolate(localF, [Math.max(4, cueSpan - 8), cueSpan], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
    : 0;

  const tr = computeCueTransform(activeCue.action, enterPop, exitProg, t);
  const activeRect = resolveZoneRect(activeCue.position);
  const prevRect = prevCue ? resolveZoneRect(prevCue.position) : null;

  // Önceki kavram farklı bir bölgedeyse 14 kare boyunca sebep-sonuç bağlamı olarak yumuşakça uğurlanır
  const handoffAge = prevCue ? Math.max(0, frame - (activeCue.enterFrame || 0)) : 999;
  const showPrevContext = Boolean(prevCue && prevRect && handoffAge < 14);
  const prevContextOpacity = showPrevContext ? interpolate(handoffAge, [0, 14], [0.46, 0], { extrapolateRight: 'clamp' }) : 0;

  const safeLeft = safeBounds.xMin;
  const safeW = safeBounds.width;
  const isCleanCard = activeCue.container_style === 'clean_card';
  const showHalo = activeCue.container_style === 'subtle_halo' || activeCue.container_style === 'free_floating';
  const cueAccent = activeCue.color || accent;
  const cueSecondary = activeCue.secondaryColor || secondary;
  const calloutPop = spring({ frame: Math.max(0, localF - 2), fps, config: { damping: 14, stiffness: 210 } });

  const activeCx = activeRect.left + activeRect.width * 0.5;
  const activeCy = activeRect.top + activeRect.height * 0.5;

  return (
    <AbsoluteFill style={{ opacity: fadeOpacity, fontFamily: "'Segoe UI', Arial, sans-serif" }}>
      {/* Per-scene atmospheric tint */}
      {Boolean(block.scene_bg_tint) && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: `radial-gradient(ellipse at ${Math.round((activeCx / safeW) * 100)}% ${Math.round(((135 + activeCy) / 1920) * 100)}%, ${block.scene_bg_tint}${isDark ? '6E' : '2A'} 0%, transparent 72%)`,
            pointerEvents: 'none'
          }}
        />
      )}

      {/* Radiant finale luminance so closing scene stays lively & bright */}
      {Boolean(block.isLast) && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: `radial-gradient(ellipse at 50% 42%, ${hlBg}22 0%, ${accent}1A 44%, transparent 74%)`,
            pointerEvents: 'none'
          }}
        />
      )}

      {/* TAM EKRAN AÇIK GÖRSEL ANLATIM TUVALİ (y: 135..1160 · 1025px yükseklik) — Üst, orta, alt-orta, sol ve sağ dengeli */}
      <div
        style={{
          position: 'absolute',
          left: safeLeft,
          top: 135,
          width: safeW,
          height: 1025,
          pointerEvents: 'none'
        }}
      >
        {/* Anlamlı aksiyon efektleri (yalnızca tap/drop/unlock anında, tam öğe merkezinde) */}
        <SemanticActionFx
          action={activeCue.action}
          cx={activeCx}
          cy={activeCy}
          localF={localF}
          fps={fps}
          accent={cueAccent}
          hlBg={hlBg}
        />

        {/* Farklı ekran bölgeleri arası sebep-sonuç geçiş oku (yalnızca geçiş anında) */}
        {showPrevContext && (
          <SpatialHandoffConnector
            fromRect={prevRect}
            toRect={activeRect}
            progress={handoffAge / 14}
            accent={cueAccent}
            hlBg={hlBg}
          />
        )}

        {/* Yumuşak bölgesel atmosfer ışığı (kutu/çerçeve zorunluluğu yok) */}
        {showHalo && (
          <div
            style={{
              position: 'absolute',
              left: activeCx - activeRect.width * 0.52,
              top: activeCy - activeRect.height * 0.52,
              width: activeRect.width * 1.04,
              height: activeRect.height * 1.04,
              borderRadius: '50%',
              background: `radial-gradient(circle, ${cueAccent}${isDark ? '28' : '1E'} 0%, ${cueSecondary}10 48%, transparent 72%)`,
              transform: `scale(${(0.92 + 0.08 * enterPop).toFixed(3)})`
            }}
          />
        )}

        {/* Önceki kavram kendi bölgesinde kısa süre bağlam olarak kalıp yumuşakça çıkar */}
        {showPrevContext && (
          <div
            style={{
              position: 'absolute',
              left: prevRect.left,
              top: prevRect.top,
              width: prevRect.width,
              height: prevRect.height,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              opacity: prevContextOpacity,
              transform: `scale(${(0.86 - handoffAge * 0.012).toFixed(3)})`,
              zIndex: 2
            }}
          >
            <div style={{ width: '88%', height: '86%' }}>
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
          </div>
        )}

        {/* Aktif Anlık Görsel — Anlatıma göre kendi uzamsal bölgesinde (üst/orta/alt-orta/sol/sağ) */}
        <div
          style={{
            position: 'absolute',
            left: activeRect.left,
            top: activeRect.top,
            width: activeRect.width,
            height: activeRect.height,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: isCleanCard ? 32 : 0,
            background: isCleanCard
              ? (isDark ? 'rgba(15, 23, 42, 0.56)' : 'rgba(255, 255, 255, 0.84)')
              : 'transparent',
            border: isCleanCard ? `2px solid ${cueAccent}55` : 'none',
            boxShadow: isCleanCard ? '0 22px 52px rgba(2,6,23,0.40)' : 'none',
            filter: isCleanCard ? 'none' : `drop-shadow(0 20px 30px rgba(2, 6, 23, ${isDark ? '0.58' : '0.16'}))`,
            transform: `translate3d(${tr.tx.toFixed(1)}px, ${tr.ty.toFixed(1)}px, 0) scale(${tr.scale.toFixed(3)}) rotate(${tr.rot.toFixed(2)}deg)`,
            opacity: Math.max(0.18, Math.min(1, enterPop * 1.15) * (1 - exitProg * 0.65)),
            zIndex: 4
          }}
        >
          <div style={{ width: '94%', height: '92%' }}>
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

          {/* İsteğe bağlı kısa etiket yalnızca senaryoda somut callout varsa, öğenin hemen yanında */}
          {Boolean(activeCue.callout_text) && (
            <div
              style={{
                position: 'absolute',
                top: -8,
                right: 10,
                padding: '9px 20px',
                borderRadius: 999,
                backgroundColor: hlBg,
                color: hlText,
                fontSize: 21,
                fontWeight: 900,
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
                boxShadow: `0 10px 24px ${hlBg}55`,
                transform: `translateY(${((1 - calloutPop) * -12).toFixed(1)}px) scale(${(0.88 + 0.12 * calloutPop).toFixed(3)})`,
                opacity: Math.min(1, calloutPop * 1.2),
                zIndex: 6
              }}
            >
              {activeCue.callout_text}
            </div>
          )}
        </div>
      </div>

      {/* ALT GÜVENLİ SABİT KÜMÜLATİF ALTYAZI KONUMU (y=1185..1445) — Çakışmasız, dinamik vurgu stiliyle */}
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
            highlightStyle={hlStyle}
            isDark={isDark}
            fontSize={58}
          />
        )}
      </div>
    </AbsoluteFill>
  );
};
