import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { getMascotForAccount, MascotPuppet, ComicBurst, SpeechBubble } from './Studio25DKit.jsx';
import { World3DEnvironment, WeatherOverlayFx } from './World3DEnvironments.jsx';
import { StudioBoardWidget } from './StudioBoardWidgets.jsx';
import { HeroPropRenderer } from './HeroPropLibrary.jsx';

const INK = '#1E1816';
const TRANSITION_FRAMES = 6;

/* -------------------------------------------------------------------------- */
/*  Alt-Orta 1-2 Kelimelik Dev Kalın Konturlu Altyazılar ("Neden Ki?" Tarzı)   */
/* -------------------------------------------------------------------------- */
const PunchyDirectorCaptions = ({ words = [], localFrame = 0, fps = 30, speakerLabel = '', speakerColor = '#EC4899' }) => {
  if (!Array.isArray(words) || !words.length) return null;
  const t = localFrame / fps;

  const chunks = [];
  let i = 0;
  while (i < words.length) {
    const w0 = words[i];
    const t0 = String(w0 && w0.word ? w0.word : '').trim();
    const w1 = words[i + 1];
    const t1 = String(w1 && w1.word ? w1.word : '').trim();
    let take = 1;
    if (w1 && t0.length < 9 && (t0.length + t1.length) <= 15) take = 2;
    const slice = words.slice(i, i + take);
    chunks.push({
      words: slice,
      start: Number(slice[0].start) || 0,
      end: Number(slice[slice.length - 1].end) || 1
    });
    i += take;
  }

  let active = chunks[0];
  for (let c = 0; c < chunks.length; c++) {
    if (t >= chunks[c].start - 0.06) active = chunks[c];
  }
  if (!active) return null;

  return (
    <div
      style={{
        position: 'absolute',
        top: 1710,
        left: 52,
        right: 52,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 10,
        zIndex: 25,
        pointerEvents: 'none'
      }}
    >
      {speakerLabel && !/^narrator$/i.test(String(speakerLabel).trim()) ? (
        <div
          style={{
            padding: '7px 24px',
            borderRadius: 999,
            backgroundColor: speakerColor || '#EC4899',
            border: '4px solid #1E1816',
            boxShadow: '0 6px 0 rgba(20, 16, 24, 0.92)',
            fontFamily: "'Segoe UI', 'Nunito', 'Trebuchet MS', sans-serif",
            fontSize: 28,
            fontWeight: 900,
            letterSpacing: '0.06em',
            color: '#FFFFFF',
            textTransform: 'uppercase'
          }}
        >
          {String(speakerLabel).slice(0, 22)}
        </div>
      ) : null}
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', gap: '12px 26px' }}>
        {active.words.map((w, idx) => {
          const isNow = t >= ((Number(w.start) || 0) - 0.05) && t <= ((Number(w.end) || 0) + 0.14);
          const lit = isNow || Boolean(w.highlight && t >= (Number(w.start) || 0) - 0.05);
          return (
            <span
              key={`${w.word}-${idx}`}
              style={{
                fontFamily: "'Segoe UI', 'Nunito', 'Trebuchet MS', sans-serif",
                fontSize: 70,
                fontWeight: 900,
                lineHeight: 1.08,
                letterSpacing: '0.015em',
                color: lit ? '#FACC15' : '#FFFFFF',
                WebkitTextStroke: '5.5px #141024',
                paintOrder: 'stroke fill',
                textShadow: '0 8px 0 rgba(20, 16, 36, 0.96), 0 16px 32px rgba(0, 0, 0, 0.42)',
                transform: isNow ? 'scale(1.08)' : 'scale(1)',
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

/* -------------------------------------------------------------------------- */
/*  Tekil Yönetmen Sahnesi (3D Parallax + Camera Shake/Punch + Oyuncular)     */
/* -------------------------------------------------------------------------- */
const DirectorSceneLayer = ({
  scene,
  sceneIndex,
  localFrame,
  fps,
  hostAccount,
  castMap,
  customSvgProps,
  opacity = 1,
  transTransform = ''
}) => {
  const durF = Math.max(15, Number(scene && scene.durationFrames) || 120);
  const f = Math.max(0, Number(localFrame) || 0);
  const progress = Math.max(0, Math.min(1, f / durF));
  const t = f / fps;

  // 1) Sinematik Kamera Hareketi + Punch-In Zoom + Camera Shake
  const cam = (scene && scene.camera) || {};
  const move = String(cam.move || (sceneIndex % 2 === 0 ? 'push_in' : 'pull_out'));
  let baseScale = 1.03;
  let panX = 0;
  let panY = 0;

  if (move === 'push_in') {
    baseScale = interpolate(progress, [0, 1], [1.01, 1.08]);
    panX = interpolate(progress, [0, 1], [-8, 8]);
  } else if (move === 'pull_out') {
    baseScale = interpolate(progress, [0, 1], [1.08, 1.01]);
    panX = interpolate(progress, [0, 1], [8, -8]);
  } else if (move === 'pan_left') {
    baseScale = 1.06;
    panX = interpolate(progress, [0, 1], [24, -24]);
  } else if (move === 'pan_right') {
    baseScale = 1.06;
    panX = interpolate(progress, [0, 1], [-24, 24]);
  } else if (move === 'whip_zoom_in' || move === 'dramatic_close') {
    const whip = spring({ frame: f, fps, config: { damping: 14, stiffness: 120 } });
    baseScale = interpolate(whip, [0, 1], [1.01, 1.11]);
  } else if (move === 'tilt_up') {
    baseScale = 1.06;
    panY = interpolate(progress, [0, 1], [18, -14]);
  } else if (move === 'orbit_parallax') {
    baseScale = 1.05;
    panX = Math.sin(progress * Math.PI * 1.5) * 22;
  }

  let punchScale = 0;
  if (cam.punchZoomAtSec != null && Number.isFinite(Number(cam.punchZoomAtSec))) {
    const pt = Number(cam.punchZoomAtSec);
    const dt = t - pt;
    if (dt >= 0 && dt <= 1.2) {
      punchScale = Math.sin((dt / 1.2) * Math.PI) * 0.09;
    }
  }

  let shakeX = 0;
  let shakeY = 0;
  let shakeRot = 0;
  if (cam.shakeAtSec != null && Number.isFinite(Number(cam.shakeAtSec))) {
    const st = Number(cam.shakeAtSec);
    const dt = t - st;
    if (dt >= 0 && dt <= 0.48) {
      const decay = 1 - dt / 0.48;
      const intensity = Math.max(0.4, Math.min(2.0, Number(cam.shakeIntensity) || 1.0));
      shakeX = Math.sin(dt * 95) * 14 * decay * intensity;
      shakeY = Math.cos(dt * 115) * 10 * decay * intensity;
      shakeRot = Math.sin(dt * 72) * 1.1 * decay * intensity;
    }
  }

  let flashAlpha = 0;
  const overlays = (scene && scene.overlays) || {};
  if (overlays.flashAtSec != null && Number.isFinite(Number(overlays.flashAtSec))) {
    const dt = t - Number(overlays.flashAtSec);
    if (dt >= 0 && dt <= 0.30) {
      flashAlpha = 1 - dt / 0.30;
    }
  }

  const finalScale = Math.max(1.0, Math.min(1.20, baseScale + punchScale));
  const focusX = Number.isFinite(Number(cam.focusX)) ? `${Math.max(25, Math.min(75, Number(cam.focusX)))}%` : '50%';
  const focusY = Number.isFinite(Number(cam.focusY)) ? `${Math.max(25, Math.min(75, Number(cam.focusY)))}%` : '55%';

  const bgOffsetX = -panX * 0.45;
  const midOffsetX = -panX * 0.95;
  const fgOffsetX = -panX * 1.35;

  const words = Array.isArray(scene && scene.words) ? scene.words : [];
  const isSpeakingNow = words.some((w) => t >= ((Number(w.start) || 0) - 0.04) && t <= ((Number(w.end) || 0) + 0.04));

  const hostMascot = getMascotForAccount(hostAccount || 'EPOCH');
  const actors = (Array.isArray(scene && scene.actors) ? scene.actors : []).filter(Boolean);
  const hasBoard = Boolean(scene && scene.board && scene.board.mode);
  const effectiveBoard = hasBoard && overlays.topBanner
    ? { ...scene.board, badge: '' }
    : (hasBoard ? scene.board : null);

  const heroProp = (scene && scene.heroProp && typeof scene.heroProp === 'object') ? scene.heroProp : null;
  const customSpec = heroProp && heroProp.customKey && customSvgProps ? customSvgProps[heroProp.customKey] : (heroProp && heroProp.customSvg ? heroProp.customSvg : null);
  const hasHeroProp = Boolean(heroProp && (heroProp.id || customSpec));
  const hasBubble = Boolean(overlays.speechBubble);

  // Sıfır-çakışma prop yerleşimi (heroProp=null iken Number(null)===0 tuzağına karşı kesin koruma!)
  const propX = heroProp != null && heroProp.x != null && Number.isFinite(Number(heroProp.x))
    ? Number(heroProp.x)
    : (hasBoard ? 790 : (hasBubble ? 675 : 540));
  const propY = heroProp != null && heroProp.y != null && Number.isFinite(Number(heroProp.y))
    ? Number(heroProp.y)
    : (hasBoard ? 1085 : 485);
  const propScale = heroProp != null && heroProp.scale != null && Number.isFinite(Number(heroProp.scale))
    ? Number(heroProp.scale)
    : (hasBoard ? 0.86 : 1.04);

  // Sıfır-çakışma ComicBurst yerleşimi (tahtayı veya propu asla kapatmaz)
  const burstX = hasBoard
    ? (hasHeroProp ? 490 : 750)
    : (hasHeroProp ? 270 : 540);
  const burstY = hasBoard ? 895 : (hasHeroProp ? 375 : 455);
  const burstScale = hasBoard || hasHeroProp ? 0.76 : 0.86;

  // Sağ kenardan asla kesilmeyen dinamik boyutlu statCallout
  const statText = String(overlays.statCallout || '').slice(0, 14);
  const statFontSize = statText.length <= 5 ? 74 : (statText.length <= 8 ? 58 : 46);
  const statHalfW = statText.length * statFontSize * 0.34;
  const rawStatX = Number(overlays.statX) || (hasBoard ? 780 : 835);
  const statX = Math.max(115 + statHalfW, Math.min(1010 - statHalfW, rawStatX));
  const statY = Number(overlays.statY) || (hasBoard ? 895 : 295);

  return (
    <div style={{ position: 'absolute', inset: 0, opacity, transform: transTransform || undefined, overflow: 'hidden' }}>
      <svg
        viewBox="0 0 1080 1920"
        width="1080"
        height="1920"
        style={{
          position: 'absolute',
          inset: 0,
          transform: `translate3d(${shakeX.toFixed(1)}px, ${(panY + shakeY).toFixed(1)}px, 0) rotate(${shakeRot.toFixed(2)}deg) scale(${finalScale.toFixed(4)})`,
          transformOrigin: `${focusX} ${focusY}`
        }}
      >
        <World3DEnvironment
          envId={scene && scene.environment}
          palette={scene && scene.palette}
          t={t}
          bgOffsetX={bgOffsetX}
          midOffsetX={midOffsetX}
          fgOffsetX={fgOffsetX}
        />

        {effectiveBoard ? (
          <g transform={`translate(${(midOffsetX * 0.6).toFixed(1)}, 0)`}>
            <StudioBoardWidget board={effectiveBoard} localFrame={f} fps={fps} progress={progress} />
          </g>
        ) : null}

        {hasHeroProp ? (
          <g transform={`translate(${(midOffsetX * 0.85).toFixed(1)}, 0)`}>
            <HeroPropRenderer
              propId={heroProp.id}
              customSvg={customSpec}
              x={propX}
              y={propY}
              scale={propScale}
              label={heroProp.label || ''}
              accentColor={heroProp.accentColor || '#FACC15'}
              shadowY={1555}
              localFrame={f}
              fps={fps}
              progress={progress}
              t={t}
            />
          </g>
        ) : null}

        {/* Oyuncular (Büyük "Neden Ki?" referans kadrajı: y=1645, scale=1.22) */}
        <g transform={`translate(${fgOffsetX.toFixed(1)}, 0)`}>
          {actors.map((act, idx) => {
            const isHost = act.isHost !== false && (!act.castId || act.castId === 'host');
            const charSpec = isHost
              ? hostMascot
              : ((castMap && act.castId && castMap[act.castId]) || act.character || hostMascot);
            const targetX = Math.max(155, Math.min(925, Number(act.x) || 540));
            const targetY = Math.max(1420, Math.min(1685, Number(act.y) || 1645));
            const actScale = Math.max(0.84, Math.min(1.34, Number(act.scale) || 1.22));
            const enterAnim = String(act.enterAnim || 'pop_in');

            let dx = 0;
            let dy = 0;
            let scMul = 1;
            const ent = spring({ frame: Math.max(0, f - idx * 3), fps, config: { damping: 13, stiffness: 150 } });
            if (enterAnim === 'slide_up') dy = interpolate(ent, [0, 1], [190, 0]);
            else if (enterAnim === 'walk_in') dx = interpolate(ent, [0, 1], [targetX < 540 ? -240 : 240, 0]);
            else if (enterAnim === 'pop_in') scMul = interpolate(ent, [0, 1], [0.78, 1]);

            const curExpression = (act.midExpression && progress >= 0.48)
              ? act.midExpression
              : (act.expression || 'neutral');

            return (
              <MascotPuppet
                key={idx}
                character={charSpec}
                x={targetX + dx}
                y={targetY + dy}
                scale={actScale * scMul}
                facing={act.facing === -1 ? -1 : 1}
                frame={f}
                fps={fps}
                posture={act.posture || 'standing'}
                expression={curExpression}
                leftArm={act.leftArm || 'down'}
                rightArm={act.rightArm || 'down'}
                leftHeld={act.leftHeld || 'none'}
                rightHeld={act.rightHeld || 'none'}
                itemText={act.itemText || ''}
                phoneText={act.phoneText || ''}
                talking={act.speaks !== false && isSpeakingNow}
                walk={enterAnim === 'walk_in' && f < 16}
                emote={act.emote || 'none'}
              />
            );
          })}
        </g>

        <WeatherOverlayFx
          weatherFx={scene && scene.weatherFx}
          t={t}
          localFrame={f}
          flashAlpha={flashAlpha}
        />

        {statText ? (
          <g transform={`translate(${statX.toFixed(1)}, ${statY.toFixed(1)})`}>
            <text
              x="0"
              y="0"
              textAnchor="middle"
              fill="#FACC15"
              stroke={INK}
              strokeWidth="12"
              paintOrder="stroke fill"
              fontSize={statFontSize}
              fontWeight="900"
              fontFamily="'Segoe UI', Arial, sans-serif"
            >
              {statText}
            </text>
          </g>
        ) : null}

        {overlays.comicBurst ? (
          <ComicBurst
            x={Number(overlays.burstX) || burstX}
            y={Number(overlays.burstY) || burstY}
            text={overlays.comicBurst}
            fill={overlays.burstFill || '#FACC15'}
            textColor={overlays.burstTextColor || '#FFFFFF'}
            scale={burstScale}
            localFrame={Math.max(0, f - Math.round((Number(overlays.burstAtSec) || 0) * fps))}
            fps={fps}
          />
        ) : null}

        {overlays.speechBubble ? (() => {
          const lead = actors[0] || { x: 290, y: 1645, scale: 1.22 };
          const leadY = Math.max(1420, Math.min(1685, Number(lead.y) || 1645));
          const leadScale = Math.max(0.84, Math.min(1.34, Number(lead.scale) || 1.22));
          const bx = Number(overlays.bubbleX) || Math.max(190, Math.min(890, Number(lead.x) || 290));
          const by = Math.max(820, Math.min(1035, leadY - 490 * leadScale));
          return (
            <SpeechBubble
              x={bx}
              y={by}
              text={overlays.speechBubble}
              color={overlays.bubbleColor || '#312E81'}
              tailDir={bx > 620 ? 'right' : 'left'}
              frame={f}
              fps={fps}
            />
          );
        })() : null}

        {flashAlpha > 0.02 ? (
          <rect x="-220" y="-220" width="1520" height="2360" fill={overlays.flashColor || '#FFFFFF'} opacity={flashAlpha * 0.65} pointerEvents="none" />
        ) : null}
      </svg>
    </div>
  );
};

export const DEFAULT_DIRECTOR_STAGE_PROPS = {
  fps: 30,
  totalFrames: 180,
  channelLabel: 'EPOCH LAB',
  hostAccount: 'EPOCH',
  topic: 'Default 3D Studio Story',
  castMap: {},
  customSvgProps: {},
  scenes: [
    {
      index: 0,
      startFrame: 0,
      durationFrames: 180,
      environment: 'stormy_skyline',
      weatherFx: 'lightning_storm',
      transitionIn: 'crossfade',
      camera: { move: 'push_in', shakeAtSec: 0.6, punchZoomAtSec: 1.8 },
      actors: [{ isHost: true, x: 280, y: 1645, scale: 1.22, expression: 'shocked', rightArm: 'point_up', enterAnim: 'slide_up' }],
      overlays: { topBanner: 'LIGHTNING MYTH!', comicBurst: 'ZAP!', flashAtSec: 0.55 },
      words: [{ word: 'Lightning', start: 0.1, end: 0.8 }, { word: 'strikes', start: 0.85, end: 1.5 }]
    }
  ]
};

/* -------------------------------------------------------------------------- */
/*  Ana Remotion Kompozisyonu: DirectorStageVideo (2-Yönlü Jilet Geçişler)   */
/* -------------------------------------------------------------------------- */
export const DirectorStageVideo = (props) => {
  const frame = useCurrentFrame();
  const cfg = useVideoConfig();
  const fps = (props && Number(props.fps)) || cfg.fps || 30;
  const channelLabel = (props && props.channelLabel) || 'EPOCH LAB';
  const hostAccount = (props && props.hostAccount) || 'EPOCH';
  const castMap = (props && props.castMap) || {};
  const customSvgProps = (props && props.customSvgProps) || {};
  const scenes = (props && Array.isArray(props.scenes) && props.scenes.length)
    ? props.scenes
    : DEFAULT_DIRECTOR_STAGE_PROPS.scenes;

  let activeIdx = 0;
  for (let i = 0; i < scenes.length; i++) {
    if (frame >= (Number(scenes[i].startFrame) || 0)) activeIdx = i;
  }
  const activeScene = scenes[activeIdx];
  const localFrame = Math.max(0, frame - (Number(activeScene.startFrame) || 0));
  const prevScene = activeIdx > 0 ? scenes[activeIdx - 1] : null;
  const inTrans = Boolean(prevScene && localFrame < TRANSITION_FRAMES);
  const trProgress = inTrans ? localFrame / TRANSITION_FRAMES : 1;
  const trType = String((activeScene && activeScene.transitionIn) || 'crossfade');

  let curOpacity = 1;
  let curTrans = '';
  let prevOpacity = 1;
  let prevTrans = '';

  if (inTrans) {
    if (trType === 'whip_left') {
      curTrans = `translate3d(${((1 - trProgress) * 1080).toFixed(1)}px, 0, 0)`;
      prevTrans = `translate3d(${(-trProgress * 1080).toFixed(1)}px, 0, 0)`;
    } else if (trType === 'whip_right') {
      curTrans = `translate3d(${(-(1 - trProgress) * 1080).toFixed(1)}px, 0, 0)`;
      prevTrans = `translate3d(${(trProgress * 1080).toFixed(1)}px, 0, 0)`;
    } else if (trType === 'slide_up') {
      curTrans = `translate3d(0, ${((1 - trProgress) * 1920).toFixed(1)}px, 0)`;
      prevTrans = `translate3d(0, ${(-trProgress * 360).toFixed(1)}px, 0)`;
      prevOpacity = 1 - trProgress;
    } else if (trType === 'zoom_punch') {
      const z = interpolate(trProgress, [0, 1], [1.18, 1]);
      curOpacity = trProgress;
      curTrans = `scale(${z.toFixed(4)})`;
      prevOpacity = 1 - trProgress;
    } else if (trType === 'flash_cut') {
      curOpacity = trProgress > 0.35 ? 1 : 0;
      prevOpacity = trProgress > 0.35 ? 0 : 1;
    } else {
      curOpacity = trProgress;
      prevOpacity = 1 - trProgress;
    }
  }

  const topBanner = activeScene && activeScene.overlays && activeScene.overlays.topBanner;

  return (
    <AbsoluteFill style={{ backgroundColor: '#0F172A', overflow: 'hidden' }}>
      {inTrans && prevScene ? (
        <DirectorSceneLayer
          scene={prevScene}
          sceneIndex={activeIdx - 1}
          localFrame={Math.max(0, frame - (Number(prevScene.startFrame) || 0))}
          fps={fps}
          hostAccount={hostAccount}
          castMap={castMap}
          customSvgProps={customSvgProps}
          opacity={prevOpacity}
          transTransform={prevTrans}
        />
      ) : null}

      <DirectorSceneLayer
        scene={activeScene}
        sceneIndex={activeIdx}
        localFrame={localFrame}
        fps={fps}
        hostAccount={hostAccount}
        castMap={castMap}
        customSvgProps={customSvgProps}
        opacity={curOpacity}
        transTransform={curTrans}
      />

      {inTrans && trType === 'flash_cut' && trProgress < 0.65 ? (
        <div style={{ position: 'absolute', inset: 0, backgroundColor: '#FFFFFF', opacity: (1 - trProgress / 0.65) * 0.78, pointerEvents: 'none', zIndex: 18 }} />
      ) : null}

      {/* Üst Sol Kanal Rozeti */}
      {channelLabel ? (
        <div
          style={{
            position: 'absolute',
            top: 44,
            left: 44,
            padding: '9px 22px',
            borderRadius: 999,
            backgroundColor: '#FFFFFF',
            border: '3.5px solid #EF4444',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            boxShadow: '0 5px 14px rgba(15, 23, 42, 0.25)',
            zIndex: 28
          }}
        >
          <span style={{ fontFamily: "'Segoe UI', Arial, sans-serif", fontSize: 24, fontWeight: 900, letterSpacing: '0.06em', color: '#DC2626' }}>
            {channelLabel}
          </span>
        </div>
      ) : null}

      {/* Opsiyonel Üst Sarı Eylem Şeridi (tahta y=215'ten tamamen ayrı üst konumda) */}
      {topBanner ? (
        <div
          style={{
            position: 'absolute',
            top: 112,
            left: 56,
            right: 56,
            display: 'flex',
            justifyContent: 'center',
            zIndex: 24,
            pointerEvents: 'none'
          }}
        >
          <div
            style={{
              padding: '10px 28px',
              borderRadius: 18,
              backgroundColor: '#FACC15',
              border: '4.5px solid #1E1816',
              boxShadow: '0 7px 0 rgba(20, 16, 24, 0.94)',
              fontFamily: "'Segoe UI', 'Nunito', 'Trebuchet MS', sans-serif",
              fontSize: 34,
              fontWeight: 900,
              letterSpacing: '0.03em',
              color: '#1E1816',
              textTransform: 'uppercase',
              textAlign: 'center'
            }}
          >
            {String(topBanner).slice(0, 32)}
          </div>
        </div>
      ) : null}

      <PunchyDirectorCaptions
        words={(activeScene && activeScene.words) || []}
        localFrame={localFrame}
        fps={fps}
        speakerLabel={(activeScene && activeScene.speakerLabel) || ''}
        speakerColor={(activeScene && activeScene.speakerColor) || '#EC4899'}
      />
    </AbsoluteFill>
  );
};
