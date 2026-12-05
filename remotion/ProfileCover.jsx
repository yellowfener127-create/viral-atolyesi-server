import React from 'react';
import { AbsoluteFill } from 'remotion';
import { IllustrationMotif } from './VectorIllustrations.jsx';

export const DEFAULT_PROFILE_COVER_PROPS = {
  lang: 'en',
  headline: 'COLD WATER HACK?!',
  witty_subline: "Heart rate: okay fine, I'll chill",
  badge: 'WAIT WHAT?!',
  hero_motif: 'cold_splash',
  character_emotion: 'amazed',
  character_pose: 'amazed_raise',
  theme: {
    is_dark: true,
    bg_color: '#061428',
    bg_secondary: '#0E2D52',
    accent_color: '#00F0FF',
    secondary_color: '#34D399',
    text_color: '#FFFFFF',
    highlight_bg: '#FDE047',
    highlight_text: '#0F172A'
  }
};

/**
 * Instagram / Facebook / YouTube profil grid görünümü için dikkat çekici ve hafif mizahi kapak.
 * 1080x1920 dikey kanvas üzerinde tüm kritik öğeler orta 1:1 grid güvenli karesinde (y: 420..1500)
 * konumlanır; böylece hem 1:1 profil ızgarasında hem 9:16 Reels/Shorts kapağında hiç kesilmez.
 */
export const ProfileCover = (props) => {
  const p = Object.assign({}, DEFAULT_PROFILE_COVER_PROPS, props || {});
  const theme = Object.assign({}, DEFAULT_PROFILE_COVER_PROPS.theme, p.theme || {});
  const bg1 = theme.bg_color || '#061428';
  const bg2 = theme.bg_secondary || '#0E2D52';
  const accent = theme.accent_color || '#00F0FF';
  const secondary = theme.secondary_color || '#34D399';
  const hlBg = theme.highlight_bg || '#FDE047';
  const hlText = theme.highlight_text || '#0F172A';

  const words = String(p.headline || 'WAIT WHAT?!').trim().split(/\s+/).filter(Boolean);
  const punchIdx = words.length > 1 ? words.length - 1 : 0;

  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(circle at 50% 48%, ${bg2} 0%, ${bg1} 76%)`,
        fontFamily: "'Segoe UI', Arial, sans-serif",
        overflow: 'hidden'
      }}
    >
      {/* Dynamic comic sunburst rays behind center 1:1 grid focal area */}
      <div
        style={{
          position: 'absolute',
          left: -260,
          top: 160,
          width: 1600,
          height: 1600,
          opacity: 0.22,
          background: `repeating-conic-gradient(from 8deg, ${accent}55 0deg 10deg, transparent 10deg 26deg)`
        }}
      />

      {/* Top & bottom ambient depth glow bands (outside 1:1 square so 9:16 cover also feels rich) */}
      <div
        style={{
          position: 'absolute',
          left: 120,
          top: 120,
          width: 840,
          height: 240,
          borderRadius: '50%',
          background: `radial-gradient(ellipse, ${accent}33 0%, transparent 72%)`
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: 120,
          bottom: 120,
          width: 840,
          height: 240,
          borderRadius: '50%',
          background: `radial-gradient(ellipse, ${secondary}33 0%, transparent 72%)`
        }}
      />

      {/* CENTER 1:1 GRID-SAFE HERO CONTAINER (y = 435..1485, height = 1050) */}
      <div
        style={{
          position: 'absolute',
          left: 44,
          top: 435,
          width: 992,
          height: 1050,
          borderRadius: 46,
          background: `linear-gradient(155deg, rgba(15, 23, 42, 0.78) 0%, rgba(15, 23, 42, 0.48) 55%, ${accent}22 100%)`,
          border: `4px solid ${accent}88`,
          boxShadow: `0 32px 84px rgba(2, 6, 23, 0.72), inset 0 0 60px ${accent}24`,
          padding: '38px 36px 34px',
          boxSizing: 'border-box',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}
      >
        {/* Top tilted curiosity badge */}
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 12,
            padding: '12px 30px',
            borderRadius: 999,
            backgroundColor: hlBg,
            color: hlText,
            fontSize: 32,
            fontWeight: 900,
            letterSpacing: '0.07em',
            textTransform: 'uppercase',
            transform: 'rotate(-2.2deg)',
            boxShadow: `0 14px 36px ${hlBg}77`,
            border: '3px solid #FFFFFF'
          }}
        >
          <span>⚡</span>
          <span>{p.badge || 'WAIT WHAT?!'}</span>
        </div>

        {/* Giant ultra-legible grid headline */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            alignItems: 'center',
            gap: '12px 18px',
            width: '100%',
            marginTop: 6
          }}
        >
          {words.map((word, idx) => {
            const isPunch = idx === punchIdx;
            return (
              <span
                key={idx}
                style={{
                  display: 'inline-block',
                  fontSize: words.length <= 3 ? 86 : 74,
                  lineHeight: 1.06,
                  fontWeight: 900,
                  letterSpacing: '-0.02em',
                  textTransform: 'uppercase',
                  color: isPunch ? hlText : '#FFFFFF',
                  backgroundColor: isPunch ? hlBg : 'transparent',
                  padding: isPunch ? '8px 24px' : '2px 4px',
                  borderRadius: isPunch ? 22 : 0,
                  border: isPunch ? '3px solid #FFFFFF' : 'none',
                  boxShadow: isPunch ? `0 16px 38px ${hlBg}88` : 'none',
                  textShadow: isPunch
                    ? 'none'
                    : '0 8px 26px rgba(0,0,0,0.85), 0 3px 0 rgba(0,0,0,0.92)',
                  transform: isPunch ? 'rotate(-1.8deg)' : 'none'
                }}
              >
                {word}
              </span>
            );
          })}
        </div>

        {/* Center expressive duo: Character + Comic Speech Bubble + Topic Visual */}
        <div
          style={{
            width: '100%',
            height: 490,
            position: 'relative',
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            gap: 16
          }}
        >
          {/* Comic playful speech bubble above character */}
          {Boolean(p.witty_subline) && (
            <div
              style={{
                position: 'absolute',
                left: 16,
                top: 2,
                maxWidth: 530,
                padding: '16px 26px',
                borderRadius: 28,
                backgroundColor: '#FFFFFF',
                color: '#0F172A',
                fontSize: 28,
                fontWeight: 900,
                lineHeight: 1.2,
                boxShadow: '0 16px 36px rgba(2, 6, 23, 0.55)',
                border: `4px solid ${accent}`,
                zIndex: 6,
                transform: 'rotate(-1.4deg)'
              }}
            >
              “{p.witty_subline}”
              <div
                style={{
                  position: 'absolute',
                  left: 72,
                  bottom: -16,
                  width: 24,
                  height: 24,
                  backgroundColor: '#FFFFFF',
                  borderRight: `4px solid ${accent}`,
                  borderBottom: `4px solid ${accent}`,
                  transform: 'rotate(45deg)'
                }}
              />
            </div>
          )}

          {/* Left: Oversized expressive Character */}
          <div style={{ width: '48%', height: 390, position: 'relative', zIndex: 3 }}>
            <IllustrationMotif
              motif="character"
              frame={12}
              fps={30}
              accent={accent}
              secondary={secondary}
              emotion={p.character_emotion || 'amazed'}
              pose={p.character_pose || 'amazed_raise'}
            />
          </div>

          {/* Right: Giant Topic Hero Illustration with bright comic glow */}
          <div
            style={{
              width: '49%',
              height: 420,
              position: 'relative',
              zIndex: 3,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <div
              style={{
                position: 'absolute',
                width: 390,
                height: 390,
                borderRadius: '50%',
                background: `radial-gradient(circle, ${secondary}44 0%, ${accent}1A 52%, transparent 74%)`
              }}
            />
            <div style={{ width: '96%', height: '94%', position: 'relative', zIndex: 2 }}>
              <IllustrationMotif
                motif={p.hero_motif || 'cold_splash'}
                frame={12}
                fps={30}
                accent={accent}
                secondary={secondary}
              />
            </div>
          </div>
        </div>

        {/* Bottom subtle visual accent strip inside 1:1 grid safe box */}
        <div
          style={{
            width: '100%',
            height: 16,
            borderRadius: 999,
            background: `linear-gradient(90deg, ${accent} 0%, ${secondary} 50%, ${hlBg} 100%)`,
            boxShadow: `0 0 22px ${accent}77`
          }}
        />
      </div>
    </AbsoluteFill>
  );
};
