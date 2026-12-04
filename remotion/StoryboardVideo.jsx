import React from 'react';
import { AbsoluteFill, Sequence, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { IllustrationMotif } from './VectorIllustrations.jsx';

export const REMOTION_SAFE_ZONES = Object.freeze({
  hookBanner: { top: 0, height: 364 },
  stepBar: { top: 376, height: 80 },
  bodyText: { top: 472, height: 184 },
  cardStage: { top: 670, height: 398 },
  subtitleCorridor: { top: 1106, height: 166 },
  bottomLabel: { top: 1308, height: 52 },
  progressBar: { top: 1384, height: 24 },
  leftMargin: 76,
  rightMargin: 136,
  contentWidth: 868
});

export const DEFAULT_STORYBOARD_PROPS = {
  fps: 30,
  totalFrames: 150,
  theme: {
    bg_color: '#F4FBF8',
    card_color: '#FFFFFF',
    accent_color: '#10B981',
    secondary_color: '#06B6D4',
    text_color: '#0F172A'
  },
  blocks: [
    {
      index: 0,
      fromFrame: 0,
      durationInFrames: 150,
      zone: 'center',
      card_type: 'diagram_stage',
      accent_color: '#10B981',
      card_color: '#FFFFFF',
      top_text: 'REMOTION ÖNİZLEME',
      bottom_text: '9:16 Güvenli Alan Düzeni',
      highlight_color: '#FACC15',
      highlight_style: 'pill_accent',
      tokens: [
        { word: 'Remotion', isHighlighted: true, appearFrame: 6 },
        { word: 'yerel', isHighlighted: false, appearFrame: 0 },
        { word: 'vektör', isHighlighted: true, appearFrame: 18 },
        { word: 'sahne', isHighlighted: false, appearFrame: 0 },
        { word: 'motoru', isHighlighted: false, appearFrame: 0 }
      ],
      illustrations: [
        { motif: 'bee_honey', position: 'left', color: '#D97706' },
        { motif: 'shield_protect', position: 'right', color: '#10B981' }
      ]
    }
  ]
};

const AmbientBackdrop = ({ frame, fps, theme }) => {
  const t = frame / fps;
  const bg = (theme && theme.bg_color) || '#F4FBF8';
  const accent = (theme && theme.accent_color) || '#10B981';
  const secondary = (theme && theme.secondary_color) || '#06B6D4';

  const orb1X = 180 + Math.sin(t * 1.45) * 140;
  const orb1Y = 260 + Math.cos(t * 1.15) * 95;
  const orb2X = 760 + Math.cos(t * 1.35) * 130;
  const orb2Y = 1480 + Math.sin(t * 1.55) * 110;

  return (
    <AbsoluteFill
      style={{
        background: `linear-gradient(180deg, ${bg} 0%, #EEF4F8 100%)`,
        overflow: 'hidden'
      }}
    >
      {/* Subtle studio dot grid below fixed hook zone */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 368,
          bottom: 0,
          backgroundImage: `radial-gradient(${accent}22 2px, transparent 2px)`,
          backgroundSize: '44px 44px'
        }}
      />
      {/* Living ambient studio glow orbs (continuous motion prevents false freeze detection) */}
      <div
        style={{
          position: 'absolute',
          left: orb1X - 180,
          top: orb1Y - 180,
          width: 360,
          height: 360,
          borderRadius: '50%',
          background: `radial-gradient(circle, ${accent}2E 0%, transparent 70%)`
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: orb2X - 200,
          top: orb2Y - 200,
          width: 400,
          height: 400,
          borderRadius: '50%',
          background: `radial-gradient(circle, ${secondary}2E 0%, transparent 70%)`
        }}
      />
      {/* Floating micro particles */}
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const px = 76 + ((i * 155) % 860) + Math.sin(t * 1.8 + i * 1.2) * 28;
        const py = 1840 - ((t * (72 + i * 14) + i * 260) % 1460);
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: px,
              top: py,
              width: 10 + (i % 2) * 4,
              height: 10 + (i % 2) * 4,
              borderRadius: '50%',
              backgroundColor: i % 2 === 0 ? accent : secondary,
              opacity: 0.24
            }}
          />
        );
      })}
      {/* Dedicated translucent ASS subtitle corridor (y=1106..1272) */}
      <div
        style={{
          position: 'absolute',
          left: REMOTION_SAFE_ZONES.leftMargin,
          top: REMOTION_SAFE_ZONES.subtitleCorridor.top,
          width: REMOTION_SAFE_ZONES.contentWidth,
          height: REMOTION_SAFE_ZONES.subtitleCorridor.height,
          borderRadius: 28,
          backgroundColor: 'rgba(15, 23, 42, 0.08)'
        }}
      />
    </AbsoluteFill>
  );
};

const BlockSlide = ({ block, totalBlocks, theme }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const durFrames = Math.max(12, Number(block.durationInFrames) || 60);

  const accent = block.accent_color || (theme && theme.accent_color) || '#2563EB';
  const secondary = (theme && theme.secondary_color) || '#06B6D4';
  const cardBg = block.card_color || (theme && theme.card_color) || '#FFFFFF';
  const textColor = (theme && theme.text_color) || '#0F172A';
  const hlColor = block.highlight_color || '#FACC15';

  // Smooth spring entrance + crisp fade-out
  const enter = spring({ frame, fps, config: { damping: 16, stiffness: 130 } });
  const exitOpacity = interpolate(frame, [Math.max(1, durFrames - 7), durFrames], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp'
  });
  const fadeOpacity = interpolate(frame, [0, 6], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp'
  }) * exitOpacity;

  const isTopCard = block.zone === 'top';
  const cardTop = isTopCard ? 474 : REMOTION_SAFE_ZONES.cardStage.top;
  const cardHeight = isTopCard ? 392 : REMOTION_SAFE_ZONES.cardStage.height;
  const textTop = isTopCard ? 892 : REMOTION_SAFE_ZONES.bodyText.top;
  const textHeight = isTopCard ? 174 : REMOTION_SAFE_ZONES.bodyText.height;
  const gentleFloat = Math.sin(t * 2.6 + (block.index || 0) * 1.1) * 7 * enter;
  const slideY = (1 - enter) * (isTopCard ? -44 : 56) + gentleFloat;
  const sheenLeft = 24 + ((t * 260) % (REMOTION_SAFE_ZONES.contentWidth - 180));

  const illustrations = Array.isArray(block.illustrations) ? block.illustrations : [];
  const fullWidthMotif = illustrations.find((il) => il.motif === 'traffic_scene' || il.motif === 'process_timeline');
  const stageItems = fullWidthMotif
    ? [fullWidthMotif]
    : illustrations.filter((il) => il.motif !== 'badge').slice(0, 2);
  const hasBadge = illustrations.some((il) => il.motif === 'badge');

  return (
    <AbsoluteFill style={{ opacity: fadeOpacity, fontFamily: "'Segoe UI', Arial, sans-serif" }}>
      {/* ZONE B: Step progress capsule + micro top tag (y=376..456, strictly below y=0..364 fixed hook) */}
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
          gap: 10
        }}
      >
        <div
          style={{
            display: 'flex',
            gap: 10,
            padding: '10px 22px',
            borderRadius: 999,
            backgroundColor: 'rgba(255,255,255,0.88)',
            boxShadow: '0 4px 14px rgba(15,23,42,0.08)'
          }}
        >
          {Array.from({ length: Math.max(1, Math.min(14, totalBlocks)) }).map((_, i) => (
            <div
              key={i}
              style={{
                width: Math.min(48, Math.floor(460 / Math.max(1, totalBlocks))),
                height: 12,
                borderRadius: 999,
                backgroundColor: i < block.index ? secondary : i === block.index ? accent : '#CBD5E1'
              }}
            />
          ))}
        </div>
        <div
          style={{
            fontSize: 24,
            fontWeight: 800,
            letterSpacing: '0.03em',
            color: textColor,
            maxWidth: REMOTION_SAFE_ZONES.contentWidth,
            overflow: 'hidden',
            whiteSpace: 'nowrap',
            textOverflow: 'ellipsis'
          }}
        >
          {`${(block.index || 0) + 1}/${totalBlocks}${block.top_text ? ` · ${block.top_text}` : ''}`}
        </div>
      </div>

      {/* ZONE C: Highlighted Body Text (strictly separated from hook, step bar, card, and subtitles) */}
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
          gap: '10px 12px',
          overflow: 'hidden'
        }}
      >
        {(block.tokens || []).map((tok, idx) => {
          const pop = tok.isHighlighted
            ? spring({ frame: Math.max(0, frame - (tok.appearFrame || 0)), fps, config: { damping: 14, stiffness: 180 } })
            : 0;
          const isUnderline = block.highlight_style === 'underline';
          return (
            <span
              key={idx}
              style={{
                display: 'inline-block',
                fontSize: 33,
                lineHeight: 1.24,
                fontWeight: tok.isHighlighted ? 800 : 700,
                color: textColor,
                padding: tok.isHighlighted ? '3px 12px' : '3px 2px',
                borderRadius: tok.isHighlighted ? 12 : 0,
                backgroundColor: tok.isHighlighted && !isUnderline && pop > 0.05 ? hlColor : 'transparent',
                borderBottom: tok.isHighlighted && isUnderline && pop > 0.05 ? `6px solid ${hlColor}` : 'none',
                transform: tok.isHighlighted ? `scale(${(0.92 + 0.08 * pop).toFixed(3)})` : 'none'
              }}
            >
              {tok.word}
            </span>
          );
        })}
      </div>

      {/* ZONE D: Main Illustrated Vector Card Stage */}
      <div
        style={{
          position: 'absolute',
          left: REMOTION_SAFE_ZONES.leftMargin,
          top: cardTop,
          width: REMOTION_SAFE_ZONES.contentWidth,
          height: cardHeight,
          transform: `translateY(${slideY.toFixed(1)}px)`,
          borderRadius: 34,
          backgroundColor: cardBg,
          border: `10px solid ${accent}`,
          boxShadow: '0 18px 42px rgba(15, 23, 42, 0.14)',
          overflow: 'hidden',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-evenly',
          padding: '22px 26px',
          boxSizing: 'border-box'
        }}
      >
        {/* Top animated shimmer accent */}
        <div
          style={{
            position: 'absolute',
            top: 12,
            left: sheenLeft,
            width: 120,
            height: 8,
            borderRadius: 999,
            backgroundColor: accent,
            opacity: 0.3
          }}
        />
        {stageItems.map((il, idx) => (
          <div
            key={idx}
            style={{
              width: stageItems.length === 1 ? '94%' : '47%',
              height: '90%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <IllustrationMotif
              motif={il.motif}
              frame={frame}
              fps={fps}
              accent={il.color || accent}
              secondary={secondary}
            />
          </div>
        ))}
        {hasBadge && (
          <div style={{ position: 'absolute', right: 18, top: 18, width: 76, height: 76 }}>
            <IllustrationMotif motif="badge" frame={frame} fps={fps} accent={accent} secondary={secondary} />
          </div>
        )}
      </div>

      {/* ZONE F: Optional Bottom Micro Label (36px BELOW subtitle corridor y=1106..1272) */}
      {Boolean(block.bottom_text) && (
        <div
          style={{
            position: 'absolute',
            left: REMOTION_SAFE_ZONES.leftMargin + 24,
            top: REMOTION_SAFE_ZONES.bottomLabel.top,
            width: REMOTION_SAFE_ZONES.contentWidth - 48,
            height: REMOTION_SAFE_ZONES.bottomLabel.height,
            borderRadius: 999,
            backgroundColor: 'rgba(255,255,255,0.9)',
            border: `2.5px solid ${accent}66`,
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
  const blocks = Array.isArray(props && props.blocks) && props.blocks.length
    ? props.blocks
    : DEFAULT_STORYBOARD_PROPS.blocks;
  const accent = (theme && theme.accent_color) || '#10B981';
  const progressPct = Math.max(2, Math.min(100, ((frame + 1) / Math.max(1, durationInFrames)) * 100));

  return (
    <AbsoluteFill>
      <AmbientBackdrop frame={frame} fps={fps} theme={theme} />

      {blocks.map((block, idx) => (
        <Sequence
          key={idx}
          from={Math.max(0, Math.round(Number(block.fromFrame) || 0))}
          durationInFrames={Math.max(12, Math.round(Number(block.durationInFrames) || 60))}
        >
          <BlockSlide block={block} totalBlocks={blocks.length} theme={theme} />
        </Sequence>
      ))}

      {/* ZONE G: Continuous bottom progress bar (y=1384..1408, well above platform bottom/right UI) */}
      <div
        style={{
          position: 'absolute',
          left: REMOTION_SAFE_ZONES.leftMargin,
          top: REMOTION_SAFE_ZONES.progressBar.top,
          width: REMOTION_SAFE_ZONES.contentWidth,
          height: REMOTION_SAFE_ZONES.progressBar.height,
          borderRadius: 999,
          backgroundColor: 'rgba(255,255,255,0.88)',
          border: `3px solid ${accent}55`,
          overflow: 'hidden',
          boxSizing: 'border-box'
        }}
      >
        <div
          style={{
            width: `${progressPct.toFixed(2)}%`,
            height: '100%',
            borderRadius: 999,
            backgroundColor: accent
          }}
        />
      </div>
    </AbsoluteFill>
  );
};
