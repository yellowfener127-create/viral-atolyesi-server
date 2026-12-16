import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { SCENE_RENDERERS } from './GeneratedSceneSlot.jsx';

const CROSSFADE_FRAMES = 8;

const DynamicTopCaptions = ({
  words = [],
  localFrame = 0,
  fps = 30,
  visualStyle = 'storybook_pastel',
  speakerLabel = '',
  speakerColor = '#EC4899'
}) => {
  if (!Array.isArray(words) || !words.length) return null;
  const t = localFrame / fps;
  const isWhatIf = visualStyle === 'whatif_front_cartoon';

  // Group into crisp 3-word punchy chunks for What-If style or 5-word chunks for storybook
  const chunkSize = isWhatIf ? 3 : 5;
  const chunks = [];
  for (let i = 0; i < words.length; i += chunkSize) {
    const slice = words.slice(i, i + chunkSize);
    chunks.push({
      words: slice,
      start: Number(slice[0].start) || 0,
      end: Number(slice[slice.length - 1].end) || 1
    });
  }

  let activeChunk = chunks[0];
  for (let i = 0; i < chunks.length; i++) {
    if (t >= chunks[i].start - 0.08) activeChunk = chunks[i];
  }
  if (!activeChunk) return null;

  return (
    <div
      style={{
        position: 'absolute',
        top: isWhatIf ? 1470 : 156,
        left: 56,
        right: 56,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 16,
        zIndex: 20,
        pointerEvents: 'none'
      }}
    >
      {isWhatIf && speakerLabel && !/^narrator$/i.test(String(speakerLabel).trim()) ? (
        <div
          style={{
            padding: '8px 26px',
            borderRadius: 999,
            backgroundColor: speakerColor || '#EC4899',
            border: '4px solid #1E1613',
            boxShadow: '0 6px 0 rgba(20, 14, 11, 0.92)',
            fontFamily: "'Segoe UI', 'Nunito', 'Trebuchet MS', sans-serif",
            fontSize: 30,
            fontWeight: 900,
            letterSpacing: '0.06em',
            color: '#FFFFFF',
            textTransform: 'uppercase'
          }}
        >
          {String(speakerLabel).slice(0, 22)}
        </div>
      ) : null}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          alignItems: 'center',
          gap: isWhatIf ? '12px 30px' : '14px 26px'
        }}
      >
        {activeChunk.words.map((w, idx) => {
          const isSpokenNow = t >= ((Number(w.start) || 0) - 0.05) && t <= ((Number(w.end) || 0) + 0.16);
          const lit = isSpokenNow || Boolean(w.highlight && t >= (Number(w.start) || 0) - 0.05);
          return (
            <span
              key={`${w.word}-${idx}`}
              style={{
                fontFamily: "'Segoe UI', 'Nunito', 'Trebuchet MS', sans-serif",
                fontSize: isWhatIf ? 64 : 58,
                fontWeight: 900,
                lineHeight: 1.16,
                letterSpacing: '0.01em',
                color: lit ? '#FACC15' : '#FFFFFF',
                WebkitTextStroke: isWhatIf ? '4.5px #1E1613' : '3.5px #3D2E27',
                paintOrder: 'stroke fill',
                textShadow: isWhatIf
                  ? '0 7px 0 rgba(20, 14, 11, 0.96), 0 14px 28px rgba(0, 0, 0, 0.45)'
                  : '0 6px 0 rgba(61, 46, 39, 0.92), 0 12px 24px rgba(30, 20, 15, 0.34)',
                transform: isSpokenNow ? 'scale(1.06)' : 'scale(1)',
                display: 'inline-block'
              }}
            >
              {String(w.word || '').replace(/—/g, ' — ')}
            </span>
          );
        })}
      </div>
    </div>
  );
};

const RenderSceneLayer = ({ sceneIndex, scene, localFrame, fps, opacity }) => {
  const durF = Math.max(15, Number(scene && scene.durationFrames) || 120);
  const safeLocalF = Math.max(0, Number(localFrame) || 0);
  const progress = Math.max(0, Math.min(1, safeLocalF / durF));
  const t = safeLocalF / fps;

  // Smooth safe-overscan camera motion (uses optional Gemini focal zoom if provided, else gentle 1.01<->1.07)
  const cam = (scene && scene.camera) || {};
  const camStartScale = Number.isFinite(Number(cam.startScale)) ? Math.max(1.0, Math.min(1.25, Number(cam.startScale))) : (sceneIndex % 2 === 0 ? 1.01 : 1.07);
  const camEndScale = Number.isFinite(Number(cam.endScale)) ? Math.max(1.0, Math.min(1.25, Number(cam.endScale))) : (sceneIndex % 2 === 0 ? 1.07 : 1.01);
  const curScale = interpolate(progress, [0, 1], [camStartScale, camEndScale]);
  const panDir = sceneIndex % 2 === 0 ? 1 : -1;
  const curPanX = interpolate(progress, [0, 1], [-10 * panDir, 10 * panDir]);
  const originX = Number.isFinite(Number(cam.focusX)) ? `${Math.max(20, Math.min(80, Number(cam.focusX)))}%` : '50%';
  const originY = Number.isFinite(Number(cam.focusY)) ? `${Math.max(20, Math.min(80, Number(cam.focusY)))}%` : '60%';

  const SceneComp = Array.isArray(SCENE_RENDERERS) && SCENE_RENDERERS[sceneIndex]
    ? SCENE_RENDERERS[sceneIndex]
    : (Array.isArray(SCENE_RENDERERS) && SCENE_RENDERERS[0]) || null;

  return (
    <div style={{ position: 'absolute', inset: 0, opacity, overflow: 'hidden' }}>
      <svg
        viewBox="0 0 1080 1920"
        width="1080"
        height="1920"
        style={{
          position: 'absolute',
          inset: 0,
          transform: `translate3d(${curPanX.toFixed(1)}px, 0px, 0) scale(${curScale.toFixed(4)})`,
          transformOrigin: `${originX} ${originY}`
        }}
      >
        <rect x="-180" y="-180" width="1440" height="2280" fill="#ECE2D0" />
        {SceneComp ? (
          <SceneComp
            localFrame={safeLocalF}
            fps={fps}
            durationFrames={durF}
            progress={progress}
            t={t}
          />
        ) : null}
      </svg>
    </div>
  );
};

export const DEFAULT_DYNAMIC_STORY_PROPS = {
  fps: 30,
  totalFrames: 150,
  channelLabel: 'EPOCH LAB',
  topic: 'Default Story',
  scenes: [
    { index: 0, startFrame: 0, durationFrames: 150, text: 'Story preview', words: [{ word: 'Story', start: 0, end: 1 }, { word: 'preview', start: 1, end: 2 }] }
  ]
};

export const DynamicStoryVideo = (props) => {
  const frame = useCurrentFrame();
  const cfg = useVideoConfig();
  const fps = (props && Number(props.fps)) || cfg.fps || 30;
  const channelLabel = (props && props.channelLabel) || 'EPOCH LAB';
  const visualStyle = (props && props.visualStyle) || 'storybook_pastel';
  const isWhatIf = visualStyle === 'whatif_front_cartoon';
  const scenes = (props && Array.isArray(props.scenes) && props.scenes.length)
    ? props.scenes
    : DEFAULT_DYNAMIC_STORY_PROPS.scenes;

  let activeIdx = 0;
  for (let i = 0; i < scenes.length; i++) {
    if (frame >= (Number(scenes[i].startFrame) || 0)) activeIdx = i;
  }
  const activeScene = scenes[activeIdx];
  const activeLocalFrame = Math.max(0, frame - (Number(activeScene.startFrame) || 0));
  const prevScene = activeIdx > 0 ? scenes[activeIdx - 1] : null;
  const inCrossfade = Boolean(prevScene && activeLocalFrame < CROSSFADE_FRAMES);
  const fadeIn = inCrossfade ? interpolate(activeLocalFrame, [0, CROSSFADE_FRAMES], [0, 1]) : 1;

  return (
    <AbsoluteFill style={{ backgroundColor: '#ECE2D0', overflow: 'hidden' }}>
      {inCrossfade && prevScene && (
        <RenderSceneLayer
          sceneIndex={activeIdx - 1}
          scene={prevScene}
          localFrame={Math.max(0, frame - (Number(prevScene.startFrame) || 0))}
          fps={fps}
          opacity={1}
        />
      )}

      <RenderSceneLayer
        sceneIndex={activeIdx}
        scene={activeScene}
        localFrame={activeLocalFrame}
        fps={fps}
        opacity={fadeIn}
      />

      {Boolean(channelLabel) && (
        <div
          style={{
            position: 'absolute',
            top: 56,
            left: 52,
            padding: '10px 22px',
            borderRadius: 999,
            backgroundColor: 'rgba(250, 245, 235, 0.92)',
            border: '3px solid #4A3B32',
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            boxShadow: '0 6px 16px rgba(74, 59, 50, 0.16)',
            zIndex: 25
          }}
        >
          <span style={{ width: 14, height: 14, borderRadius: '50%', backgroundColor: '#D9534F', display: 'inline-block' }} />
          <span style={{ fontFamily: "'Segoe UI', Arial, sans-serif", fontSize: 24, fontWeight: 900, letterSpacing: '0.10em', color: '#3D2E27' }}>
            {channelLabel}
          </span>
        </div>
      )}

      {isWhatIf && activeIdx === 0 && activeScene && activeScene.hookBanner ? (
        <div
          style={{
            position: 'absolute',
            top: 158,
            left: 56,
            right: 56,
            display: 'flex',
            justifyContent: 'center',
            zIndex: 22,
            pointerEvents: 'none'
          }}
        >
          <div
            style={{
              padding: '14px 34px',
              borderRadius: 22,
              backgroundColor: '#FACC15',
              border: '5px solid #1E1613',
              boxShadow: '0 10px 0 rgba(20, 14, 11, 0.94)',
              transform: 'rotate(-2.2deg)',
              fontFamily: "'Segoe UI', 'Nunito', 'Trebuchet MS', sans-serif",
              fontSize: 44,
              fontWeight: 900,
              letterSpacing: '0.03em',
              color: '#1E1613',
              textTransform: 'uppercase',
              textAlign: 'center',
              maxWidth: '92%'
            }}
          >
            {String(activeScene.hookBanner).slice(0, 36)}
          </div>
        </div>
      ) : null}

      <DynamicTopCaptions
        words={activeScene.words || []}
        localFrame={activeLocalFrame}
        fps={fps}
        visualStyle={visualStyle}
        speakerLabel={activeScene.speakerLabel || ''}
        speakerColor={activeScene.speakerColor || '#EC4899'}
      />
    </AbsoluteFill>
  );
};
