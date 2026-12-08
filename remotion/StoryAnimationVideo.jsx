import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { PuppetCharacter } from './PuppetCharacter.jsx';
import { ParametricSet, ClashSparks, STORY_GROUND_Y } from './ParametricSets.jsx';

const CROSSFADE_FRAMES = 8;

/**
 * Top-positioned bold outlined captions matching the clean storybook aesthetic
 * (white rounded letters with dark warm-brown outline, amber highlight on active/key words).
 */
const StorybookTopCaptions = ({ words = [], frame = 0, fps = 30, highlightKeywords = [] }) => {
  if (!Array.isArray(words) || !words.length) return null;
  const t = frame / fps;

  // Group words into crisp 4-5 word readable chunks (~2 lines max)
  const chunkSize = 5;
  const chunks = [];
  for (let i = 0; i < words.length; i += chunkSize) {
    const slice = words.slice(i, i + chunkSize);
    chunks.push({
      words: slice,
      start: slice[0].start,
      end: slice[slice.length - 1].end
    });
  }

  let activeChunk = chunks[0];
  for (let i = 0; i < chunks.length; i++) {
    if (t >= chunks[i].start - 0.08) activeChunk = chunks[i];
  }
  if (!activeChunk) return null;

  const hlSet = new Set(
    (Array.isArray(highlightKeywords) ? highlightKeywords : [])
      .flatMap((k) => String(k || '').toLowerCase().split(/\s+/))
      .map((w) => w.replace(/[^a-z0-9çğıöşü]/gi, ''))
      .filter(Boolean)
  );

  return (
    <div
      style={{
        position: 'absolute',
        top: 162,
        left: 72,
        right: 72,
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'center',
        alignItems: 'center',
        gap: '14px 28px',
        zIndex: 20,
        pointerEvents: 'none'
      }}
    >
      {activeChunk.words.map((w, idx) => {
        const clean = String(w.word || '').toLowerCase().replace(/[^a-z0-9çğıöşü]/gi, '');
        const isSpokenNow = t >= (w.start - 0.05) && t <= (w.end + 0.16);
        const isKeyword = hlSet.has(clean);
        const lit = isSpokenNow || (isKeyword && t >= w.start - 0.05);
        return (
          <span
            key={`${w.word}-${idx}`}
            style={{
              fontFamily: "'Segoe UI', 'Nunito', 'Trebuchet MS', sans-serif",
              fontSize: 64,
              fontWeight: 900,
              lineHeight: 1.18,
              letterSpacing: '-0.01em',
              color: lit ? '#FBBF24' : '#FFFFFF',
              WebkitTextStroke: '3.5px #3D2E27',
              paintOrder: 'stroke fill',
              textShadow: '0 6px 0 rgba(61, 46, 39, 0.92), 0 12px 24px rgba(30, 20, 15, 0.34)',
              transform: isSpokenNow ? 'scale(1.06)' : 'scale(1)',
              display: 'inline-block'
            }}
          >
            {w.word}
          </span>
        );
      })}
    </div>
  );
};

/**
 * Single animated 2D story shot with safe overscan camera pan/zoom, full-bleed ParametricSet,
 * articulated PuppetCharacters, and mid-shot beat changes (expression/action/props).
 */
const AnimatedStoryShot = ({ shot, localFrame, fps, opacity = 1 }) => {
  const durF = Math.max(15, Number(shot.durationFrames) || 90);
  const progress = Math.max(0, Math.min(1, localFrame / durF));

  // Camera framing with guaranteed safe overscan bounds so edges NEVER show blank bars
  const cam = shot.camera || {};
  const startScale = Math.max(1.0, Math.min(1.38, Number(cam.startScale) || 1.0));
  const endScale = Math.max(1.0, Math.min(1.38, Number(cam.endScale) || startScale));
  const curScale = interpolate(progress, [0, 1], [startScale, endScale]);
  const maxPanX = Math.round(130 + (curScale - 1) * 420);
  const maxPanY = Math.round(110 + (curScale - 1) * 520);
  const curPanX = Math.max(-maxPanX, Math.min(maxPanX, interpolate(progress, [0, 1], [Number(cam.startX) || 0, Number(cam.endX) || 0])));
  const curPanY = Math.max(-maxPanY, Math.min(maxPanY, interpolate(progress, [0, 1], [Number(cam.startY) || 0, Number(cam.endY) || 0])));

  // Animated stage curtain opening if configured
  const curtainOpen = shot.curtainOpenRange
    ? interpolate(progress, [0.08, 0.72], [shot.curtainOpenRange[0], shot.curtainOpenRange[1]], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp'
    })
    : Number(shot.curtainOpen || 0);

  // Mid-shot lighting shift (e.g. day -> shock_dim)
  const activeLighting = (shot.midBeat && progress >= (shot.midBeat.atRatio || 0.5) && shot.midBeat.lighting)
    ? shot.midBeat.lighting
    : (shot.lighting || 'day');

  // Optional sparks FX synced to midBeat or full shot
  const showSparks = Boolean(
    shot.clashSparksAt &&
    (!shot.clashSparksAt.afterRatio || progress >= shot.clashSparksAt.afterRatio)
  );

  const actors = Array.isArray(shot.actors) ? shot.actors : [];

  return (
    <div style={{ position: 'absolute', inset: 0, opacity, overflow: 'hidden' }}>
      <svg
        viewBox="0 0 1080 1920"
        width="1080"
        height="1920"
        style={{
          position: 'absolute',
          inset: 0,
          transform: `translate3d(${curPanX.toFixed(1)}px, ${curPanY.toFixed(1)}px, 0) scale(${curScale.toFixed(4)})`,
          transformOrigin: '50% 62%'
        }}
      >
        <ParametricSet
          setId={shot.setId || 'nordic_battlefield'}
          lighting={activeLighting}
          frame={localFrame}
          fps={fps}
          curtainOpen={curtainOpen}
          extraProps={showSparks ? { clashSparksAt: shot.clashSparksAt } : {}}
        />

        {actors.map((actor, idx) => {
          const moveStart = Number(actor.startX != null ? actor.startX : actor.x) || 540;
          const moveEnd = Number(actor.endX != null ? actor.endX : moveStart);
          const moveStartRatio = Number(actor.moveStartRatio || 0);
          const moveEndRatio = Number(actor.moveEndRatio || 1);
          const curX = interpolate(progress, [moveStartRatio, moveEndRatio], [moveStart, moveEnd], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp'
          });

          // Mid-shot beat swap (e.g. proud -> shocked + recoil_panic when opponent grabs horn!)
          const beatActive = Boolean(actor.midBeat && progress >= (actor.midBeat.atRatio || 0.5));
          const curExpression = (beatActive && actor.midBeat.expression) || actor.expression || 'neutral';
          const curAction = (beatActive && actor.midBeat.action) || actor.action || 'idle';
          const curEmote = (beatActive && actor.midBeat.emote != null) ? actor.midBeat.emote : (actor.emote || 'none');
          const curProp = (beatActive && actor.midBeat.prop != null) ? actor.midBeat.prop : (actor.prop || 'none');
          const curHelmetTilt = (beatActive && actor.midBeat.helmetTilt != null) ? actor.midBeat.helmetTilt : (actor.helmetTilt || 0);
          const curPaleFace = Boolean((beatActive && actor.midBeat.paleFace) || actor.paleFace);

          return (
            <PuppetCharacter
              key={actor.id || `actor-${idx}`}
              x={curX}
              y={Number(actor.y) || STORY_GROUND_Y}
              scale={Number(actor.scale) || 1.18}
              facing={actor.facing === -1 ? -1 : 1}
              frame={localFrame}
              fps={fps}
              role={actor.role || 'viking'}
              outfitColor={actor.outfitColor || '#8BA5B5'}
              accentColor={actor.accentColor || '#C68B59'}
              skinColor={actor.skinColor || '#F3D4BA'}
              headgear={actor.headgear || 'none'}
              beard={actor.beard || 'none'}
              expression={curExpression}
              action={curAction}
              prop={curProp}
              paleFace={curPaleFace}
              helmetTilt={curHelmetTilt}
              emote={curEmote}
            />
          );
        })}

        {/* Optional foreground clash sparks rendered ABOVE puppets for combat hits */}
        {showSparks && shot.clashSparksAt && shot.clashSparksAt.foreground && (
          <ClashSparks
            x={shot.clashSparksAt.x}
            y={shot.clashSparksAt.y}
            frame={localFrame}
            fps={fps}
            color={shot.clashSparksAt.color || '#FBBF24'}
          />
        )}
      </svg>
    </div>
  );
};

export const DEFAULT_STORY_ANIMATION_PROPS = {
  fps: 30,
  totalFrames: 180,
  channelLabel: 'EPOCH LAB',
  shots: [
    {
      id: 'shot_0',
      startFrame: 0,
      durationFrames: 180,
      setId: 'nordic_battlefield',
      lighting: 'day',
      camera: { startScale: 1.02, endScale: 1.08, startX: 0, endX: -12, startY: 0, endY: 0 },
      actors: [
        {
          id: 'viking_myth',
          role: 'viking',
          startX: 460,
          endX: 540,
          scale: 1.24,
          facing: 1,
          headgear: 'horned_helmet',
          beard: 'viking_beard',
          expression: 'proud',
          action: 'walk'
        }
      ],
      words: [],
      highlightKeywords: []
    }
  ]
};

export const StoryAnimationVideo = ({
  fps = 30,
  channelLabel = 'EPOCH LAB',
  shots = []
}) => {
  const frame = useCurrentFrame();
  const cfg = useVideoConfig();
  const safeFps = fps || cfg.fps || 30;
  const list = Array.isArray(shots) && shots.length ? shots : DEFAULT_STORY_ANIMATION_PROPS.shots;

  // Determine current and outgoing shot for silky crossfade transitions
  let activeIdx = 0;
  for (let i = 0; i < list.length; i++) {
    if (frame >= (Number(list[i].startFrame) || 0)) activeIdx = i;
  }
  const activeShot = list[activeIdx];
  const activeStart = Number(activeShot.startFrame) || 0;
  const activeLocalFrame = Math.max(0, frame - activeStart);
  const prevShot = activeIdx > 0 ? list[activeIdx - 1] : null;
  const inCrossfade = Boolean(prevShot && activeLocalFrame < CROSSFADE_FRAMES);
  const fadeIn = inCrossfade ? interpolate(activeLocalFrame, [0, CROSSFADE_FRAMES], [0, 1]) : 1;

  return (
    <AbsoluteFill style={{ backgroundColor: '#ECE2D0', overflow: 'hidden' }}>
      {inCrossfade && prevShot && (
        <AnimatedStoryShot
          shot={prevShot}
          localFrame={Math.max(0, frame - (Number(prevShot.startFrame) || 0))}
          fps={safeFps}
          opacity={1}
        />
      )}

      <AnimatedStoryShot
        shot={activeShot}
        localFrame={activeLocalFrame}
        fps={safeFps}
        opacity={fadeIn}
      />

      {/* Subtle channel badge in top-left safe margin above captions */}
      {Boolean(channelLabel) && (
        <div
          style={{
            position: 'absolute',
            top: 56,
            left: 52,
            padding: '10px 22px',
            borderRadius: 999,
            backgroundColor: 'rgba(250, 245, 235, 0.90)',
            border: '3px solid #4A3B32',
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            boxShadow: '0 6px 16px rgba(74, 59, 50, 0.16)',
            zIndex: 25
          }}
        >
          <span
            style={{
              width: 14,
              height: 14,
              borderRadius: '50%',
              backgroundColor: '#D9534F',
              display: 'inline-block'
            }}
          />
          <span
            style={{
              fontFamily: "'Segoe UI', Arial, sans-serif",
              fontSize: 24,
              fontWeight: 900,
              letterSpacing: '0.10em',
              color: '#3D2E27'
            }}
          >
            {channelLabel}
          </span>
        </div>
      )}

      {/* Top-positioned storybook captions synchronized word-by-word */}
      <StorybookTopCaptions
        words={activeShot.words || []}
        frame={activeLocalFrame}
        fps={safeFps}
        highlightKeywords={activeShot.highlightKeywords || []}
      />
    </AbsoluteFill>
  );
};
