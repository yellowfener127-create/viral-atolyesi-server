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

  // Smart 1-2 word punchy chunks ("Neden Ki?" 2.5D studio cadence) or 2-3 word chunks for What-If
  const chunks = [];
  let i = 0;
  while (i < words.length) {
    const w0 = words[i];
    const text0 = String(w0 && w0.word ? w0.word : '').trim();
    const w1 = words[i + 1];
    const text1 = String(w1 && w1.word ? w1.word : '').trim();
    const w2 = words[i + 2];
    const text2 = String(w2 && w2.word ? w2.word : '').trim();

    let take = 1;
    if (isWhatIf) {
      if (w1 && text0.length + text1.length <= 16) take = 2;
      if (take === 2 && w2 && text0.length + text1.length + text2.length <= 19) take = 3;
    } else {
      // Punchy 1-2 word studio captions: 1 long word (>= 9 chars) alone, otherwise 2 words if combined <= 15 chars
      if (w1 && text0.length < 9 && (text0.length + text1.length) <= 15) take = 2;
    }

    const slice = words.slice(i, i + take);
    chunks.push({
      words: slice,
      start: Number(slice[0].start) || 0,
      end: Number(slice[slice.length - 1].end) || 1
    });
    i += take;
  }

  let activeChunk = chunks[0];
  for (let c = 0; c < chunks.length; c++) {
    if (t >= chunks[c].start - 0.07) activeChunk = chunks[c];
  }
  if (!activeChunk) return null;

  return (
    <div
      style={{
        position: 'absolute',
        top: isWhatIf ? 1455 : 1345,
        left: 52,
        right: 52,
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
          gap: isWhatIf ? '12px 26px' : '12px 28px'
        }}
      >
        {activeChunk.words.map((w, idx) => {
          const isSpokenNow = t >= ((Number(w.start) || 0) - 0.05) && t <= ((Number(w.end) || 0) + 0.15);
          const lit = isSpokenNow || Boolean(w.highlight && t >= (Number(w.start) || 0) - 0.05);
          return (
            <span
              key={`${w.word}-${idx}`}
              style={{
                fontFamily: "'Segoe UI', 'Nunito', 'Trebuchet MS', sans-serif",
                fontSize: isWhatIf ? 66 : 74,
                fontWeight: 900,
                lineHeight: 1.12,
                letterSpacing: '0.015em',
                color: lit ? '#FACC15' : '#FFFFFF',
                WebkitTextStroke: isWhatIf ? '5px #1E1613' : '5.5px #141024',
                paintOrder: 'stroke fill',
                textShadow: isWhatIf
                  ? '0 7px 0 rgba(20, 14, 11, 0.96), 0 14px 28px rgba(0, 0, 0, 0.45)'
                  : '0 8px 0 rgba(20, 16, 36, 0.96), 0 16px 32px rgba(0, 0, 0, 0.42)',
                transform: isSpokenNow ? 'scale(1.08)' : 'scale(1)',
                display: 'inline-block'
              }}
            >
              {String(w.word || '').replace(/[—–]/g, ' ').trim()}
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
