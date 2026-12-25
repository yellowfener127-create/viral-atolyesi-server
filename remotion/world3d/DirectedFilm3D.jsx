import React, { useMemo } from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { SocketRegistryProvider, GroundedGroup3D } from './AnchorSocket3D.jsx';
import { StylizedCharacter3D } from './StylizedCharacter3D.jsx';
import { HeroProp3D } from './Props3DLibrary.jsx';
import { World3DEnvironment } from './Worlds3DLibrary.jsx';
import { SetDressing3D } from './SetDressing3D.jsx';
import { GlbAsset3D } from './GlbAsset3D.jsx';
import { WeatherAtmosphere3D } from './WeatherAtmosphere3D.jsx';
import { ActionVFX3D } from './ActionVFX3D.jsx';
import {
  LakeShoreBackdrop3D,
  ClayYogurtBowl3D,
  WoodenLadle3D,
  AnatolianCottage3D,
  TreeCluster3D,
  OpenNotebook3D,
  ParchmentScroll3D,
  Campfire3D,
  CandleStick3D,
  BookRow3D,
  DustMotes3D
} from './StoryKit3D.jsx';

function easeInOutCubic(t) {
  const x = Math.max(0, Math.min(1, t));
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function lerp3(a, b, u) {
  return [
    a[0] + (b[0] - a[0]) * u,
    a[1] + (b[1] - a[1]) * u,
    a[2] + (b[2] - a[2]) * u
  ];
}

const CameraRig = ({ camSpec, localTime, shotDur }) => {
  const { camera } = useThree();
  const fallback = { startPos: [0, 1.9, 5.4], endPos: [0, 1.8, 4.9], startLook: [0, 1.15, 0], endLook: [0, 1.15, 0], fov: 50 };
  const spec = camSpec || fallback;
  const u = easeInOutCubic(localTime / Math.max(0.5, shotDur));
  const sp = Array.isArray(spec.startPos) && spec.startPos.length >= 3 ? spec.startPos : fallback.startPos;
  const ep = Array.isArray(spec.endPos) && spec.endPos.length >= 3 ? spec.endPos : sp;
  const sl = Array.isArray(spec.startLook) && spec.startLook.length >= 3 ? spec.startLook : fallback.startLook;
  const el = Array.isArray(spec.endLook) && spec.endLook.length >= 3 ? spec.endLook : sl;
  const p = lerp3(sp, ep, u);
  const l = lerp3(sl, el, u);
  const fov = Math.max(36, Math.min(62, Number(spec.fov) || 50));
  const motion = String(spec.motion || '').toLowerCase();
  let extraX = 0;
  let extraY = 0;
  let extraZ = 0;
  if (motion === 'orbit_left') {
    extraX = -0.55 + u * 1.0;
    extraZ = -Math.sin(u * Math.PI) * 0.25;
  } else if (motion === 'orbit_right') {
    extraX = 0.55 - u * 1.0;
    extraZ = -Math.sin(u * Math.PI) * 0.25;
  } else if (motion === 'crane_up') {
    extraY = u * 0.22;
  }
  const distDelta = Math.hypot(ep[0] - sp[0], ep[1] - sp[1], ep[2] - sp[2]);
  if (distDelta < 0.04 && !extraX && !extraY) {
    extraZ = -0.18 * u;
  }

  camera.position.set(
    p[0] + extraX + Math.sin(localTime * 0.75) * 0.025,
    p[1] + extraY + Math.cos(localTime * 0.62) * 0.015,
    p[2] + extraZ
  );
  if (Math.abs(camera.fov - fov) > 0.05) {
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }
  camera.lookAt(l[0], l[1], l[2]);
  return null;
};

const DirectedPropItem = ({ prop, customBlueprints = {}, localTime = 0, localFrame = 0, fps = 30, durFrames = 90, shotDur = 4, idx = 0 }) => {
  if (!prop || typeof prop !== 'object') return null;
  const id = String(prop.id || '').trim();
  const basePx = Number(prop.x != null ? prop.x : (Array.isArray(prop.position) ? prop.position[0] : 0)) || 0;
  const isWall = prop.surface === 'wall';
  const basePz = prop.z != null
    ? Number(prop.z)
    : (Array.isArray(prop.position) && prop.position[2] != null ? Number(prop.position[2]) : (isWall ? -2.75 : 0.2));
  const baseSurfaceY = isWall
    ? (Number(prop.y) || 1.82)
    : (prop.surface === 'table' || prop.surface === 'tabletop'
      ? (Number(prop.y != null ? prop.y : prop.surfaceY) || 0.85)
      : (prop.surface === 'floating' ? (Number(prop.y) || 1.65) : 0));
  const sc = Math.max(0.25, Math.min(2.6, Number(prop.scale) || 1.0));
  const baseRotY = Number(prop.rotationY) || 0;
  const customSpec = prop.customKey
    ? (customBlueprints[prop.customKey] || null)
    : (prop.customSpec || customBlueprints[id] || null);

  // Physics trajectory animation (drop_to_floor, tilt_fall, slide, arc_throw, swing_open)
  const traj = (prop.trajectory && typeof prop.trajectory === 'object') ? prop.trajectory : null;
  const trajType = traj ? String(traj.type || 'static').toLowerCase() : 'static';
  let px = basePx;
  let pz = basePz;
  let surfaceY = baseSurfaceY;
  let rotX = 0;
  let rotY = baseRotY;
  let rotZ = 0;
  let showSplash = false;
  let splashU = 0;
  let splashPos = [basePx, 0.015, basePz];

  if (traj && trajType !== 'static') {
    const prog = Math.max(0, Math.min(1, localTime / Math.max(0.5, Number(shotDur) || 4)));
    const sp0 = Math.max(0, Math.min(0.92, Number(traj.startPct != null ? traj.startPct : 0.35)));
    const ep0 = Math.max(sp0 + 0.06, Math.min(1.0, Number(traj.endPct != null ? traj.endPct : 0.82)));
    const fromP = Array.isArray(traj.fromPos) && traj.fromPos.length >= 3 ? traj.fromPos.map(Number) : [basePx, baseSurfaceY > 0.1 ? baseSurfaceY : 0.92, basePz];
    const toP = Array.isArray(traj.toPos) && traj.toPos.length >= 3
      ? traj.toPos.map(Number)
      : [basePx + 0.18, (trajType === 'drop_to_floor' || trajType === 'tilt_fall') ? 0 : baseSurfaceY, basePz + 0.14];

    if (trajType === 'drop_to_floor' || trajType === 'tilt_fall') {
      splashPos = [toP[0], 0.015, toP[2]];
      if (prog < sp0) {
        const preWobble = Math.max(0, (prog - (sp0 - 0.10)) / 0.10);
        px = fromP[0];
        surfaceY = fromP[1];
        pz = fromP[2];
        rotZ = preWobble > 0 ? Math.sin(preWobble * Math.PI * 3) * 0.14 * preWobble : 0;
      } else if (prog < ep0) {
        const u = (prog - sp0) / (ep0 - sp0);
        px = fromP[0] + (toP[0] - fromP[0]) * u;
        pz = fromP[2] + (toP[2] - fromP[2]) * u;
        if (u <= 0.82) {
          const fu = u / 0.82;
          surfaceY = fromP[1] * (1 - fu * fu);
          rotX = fu * 1.45;
          rotZ = fu * 0.85;
        } else {
          const bu = (u - 0.82) / 0.18;
          surfaceY = traj.bounce !== false ? Math.sin(bu * Math.PI) * 0.14 : 0;
          rotX = 1.45 + bu * 0.12;
          rotZ = 0.85;
          showSplash = Boolean(traj.liquidSplashColor);
          splashU = bu * 0.65;
        }
      } else {
        px = toP[0];
        surfaceY = 0;
        pz = toP[2];
        rotX = 1.57;
        rotZ = 0.85;
        showSplash = Boolean(traj.liquidSplashColor) && (prog - ep0) < 0.35;
        splashU = Math.min(1, 0.65 + (prog - ep0) * 1.1);
      }
    } else if (trajType === 'slide') {
      const u = prog <= sp0 ? 0 : (prog >= ep0 ? 1 : (prog - sp0) / (ep0 - sp0));
      const eu = easeInOutCubic(u);
      px = fromP[0] + (toP[0] - fromP[0]) * eu;
      surfaceY = fromP[1] + (toP[1] - fromP[1]) * eu;
      pz = fromP[2] + (toP[2] - fromP[2]) * eu;
    } else if (trajType === 'arc_throw') {
      const u = prog <= sp0 ? 0 : (prog >= ep0 ? 1 : (prog - sp0) / (ep0 - sp0));
      px = fromP[0] + (toP[0] - fromP[0]) * u;
      pz = fromP[2] + (toP[2] - fromP[2]) * u;
      surfaceY = Math.max(0, fromP[1] + (toP[1] - fromP[1]) * u + Math.sin(u * Math.PI) * 0.85);
      rotX = u * Math.PI * 2;
    } else if (trajType === 'swing_open') {
      const u = prog <= sp0 ? 0 : (prog >= ep0 ? 1 : (prog - sp0) / (ep0 - sp0));
      rotY = baseRotY + easeInOutCubic(u) * 1.25;
    }
  }

  const splashNode = showSplash ? (
    <mesh position={splashPos} rotation={[-Math.PI / 2, 0, 0]} scale={[0.45 + splashU * 1.15, 0.45 + splashU * 1.15, 1]}>
      <circleGeometry args={[0.24, 20]} />
      <meshBasicMaterial color={traj.liquidSplashColor || '#FFFDF7'} transparent opacity={Math.max(0.08, (1 - splashU * 0.55) * 0.72)} depthWrite={false} />
    </mesh>
  ) : null;

  if (prop.glbFile) {
    return (
      <group>
        <GroundedGroup3D position={[px, 0, pz]} surfaceY={surfaceY}>
          <group rotation={[rotX, 0, rotZ]}>
            <GlbAsset3D url={prop.glbFile} targetHeight={Number(prop.targetHeight) || 0.8} rotationY={rotY} />
          </group>
        </GroundedGroup3D>
        {splashNode}
      </group>
    );
  }

  let body = null;
  switch (id) {
    case 'clay_yogurt_bowl':
    case 'yogurt_bowl_3d':
      body = <ClayYogurtBowl3D scale={sc} fillLevel={prop.fillLevel != null ? Number(prop.fillLevel) : 0.9} showSpoon={prop.showSpoon !== false} />;
      break;
    case 'wooden_ladle':
    case 'ladle_3d':
      body = <WoodenLadle3D scale={sc} rotation={Array.isArray(prop.rotation) ? prop.rotation : [0, 0, 0]} yogurtTip={prop.yogurtTip !== false} />;
      break;
    case 'anatolian_cottage':
      body = <AnatolianCottage3D scale={sc} rotationY={rotY} />;
      break;
    case 'tree_cluster':
      body = <TreeCluster3D scale={sc} variant={prop.variant || 'broadleaf'} />;
      break;
    case 'open_notebook':
      body = <OpenNotebook3D scale={sc} redLineGlow={Boolean(prop.redLineGlow)} />;
      break;
    case 'parchment_scroll':
      body = <ParchmentScroll3D scale={sc} chewedEdge={Boolean(prop.chewedEdge)} withInkLine={Boolean(prop.withInkLine)} />;
      break;
    case 'campfire':
      body = <Campfire3D scale={sc} localTime={localTime} />;
      break;
    case 'candle_stick':
      body = <CandleStick3D scale={sc} localTime={localTime} />;
      break;
    case 'book_row':
      body = <BookRow3D width={Number(prop.width) || 2.2} seed={idx + 1} />;
      break;
    default:
      body = (
        <HeroProp3D
          propId={id || 'clay_pot'}
          customSpec={customSpec}
          position={[0, 0, 0]}
          placement={(prop.surface === 'floating' || isWall) ? 'floating' : 'ground'}
          rotationY={rotY}
          scale={sc}
          label={prop.label || ''}
          subtitle={prop.subtitle || ''}
          frame={localFrame}
          fps={fps}
          durationFrames={durFrames}
        />
      );
      break;
  }

  return (
    <group>
      <GroundedGroup3D position={[px, 0, pz]} surfaceY={surfaceY}>
        <group rotation={[rotX, 0, rotZ]}>
          {body}
        </group>
      </GroundedGroup3D>
      {splashNode}
    </group>
  );
};

const KaraokeCaptions = ({ shot, localTime, lang = 'en' }) => {
  const words = useMemo(() => (shot && Array.isArray(shot.words) ? shot.words : []), [shot]);
  const chunks = useMemo(() => {
    const out = [];
    for (let i = 0; i < words.length; i += 3) {
      const group = words.slice(i, i + 3);
      out.push({ words: group, start: Number(group[0].start) || 0, end: Number(group[group.length - 1].end) || 0 });
    }
    return out;
  }, [words]);

  if (!chunks.length) return null;
  const active = chunks.find((c, idx) => {
    const nextStart = chunks[idx + 1] ? chunks[idx + 1].start : c.end + 0.65;
    return localTime >= c.start - 0.1 && localTime < nextStart - 0.02;
  }) || null;
  if (!active) return null;

  const locale = String(lang || 'en').toLowerCase() === 'tr' ? 'tr-TR' : 'en-US';
  return (
    <div style={{
      position: 'absolute',
      left: 64,
      right: 64,
      bottom: 200,
      display: 'flex',
      flexWrap: 'wrap',
      justifyContent: 'center',
      gap: '12px 24px',
      pointerEvents: 'none',
      zIndex: 20
    }}>
      {active.words.map((w, i) => {
        const cur = localTime >= ((Number(w.start) || 0) - 0.05) && localTime <= ((Number(w.end) || 0) + 0.10);
        return (
          <span key={i} style={{
            display: 'inline-block',
            fontFamily: 'Inter, "Segoe UI", Arial, sans-serif',
            fontSize: 64,
            fontWeight: 900,
            lineHeight: 1.08,
            color: cur ? '#FACC15' : '#FFFFFF',
            transform: cur ? 'scale(1.08)' : 'scale(1)',
            textShadow: '0 6px 24px rgba(0,0,0,0.88), 0 0 4px rgba(0,0,0,0.95)',
            WebkitTextStroke: '3px rgba(10,12,18,0.88)'
          }}>
            {String(w.word || '').toLocaleUpperCase(locale)}
          </span>
        );
      })}
    </div>
  );
};

export const DirectedFilm3D = ({ timeline = {}, blueprint = {} }) => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const shots = Array.isArray(timeline.shots) ? timeline.shots : [];
  const activeShot = shots.find((s) => frame >= s.startFrame && frame < s.startFrame + s.durationFrames)
    || shots[shots.length - 1]
    || { index: 0, startFrame: 0, durationFrames: 120, durationSec: 4, words: [] };

  const localFrame = Math.max(0, frame - (Number(activeShot.startFrame) || 0));
  const localTime = localFrame / Math.max(1, fps);
  const durFrames = Math.max(15, Number(activeShot.durationFrames) || 90);
  const shotDur = Math.max(0.5, Number(activeShot.durationSec) || durFrames / Math.max(1, fps));

  const bpScenes = Array.isArray(blueprint.scenes) ? blueprint.scenes : [];
  const scene = bpScenes.find((s) => Number(s.sceneIndex) === Number(activeShot.index))
    || bpScenes[activeShot.index]
    || { sceneIndex: activeShot.index, setting: 'lake_shore', mood: 'bright_day', actors: [], props: [], effects: {}, camera: null };

  const castMap = (blueprint.cast && typeof blueprint.cast === 'object') ? blueprint.cast : {};
  const customBlueprints = (blueprint.customBlueprints && typeof blueprint.customBlueprints === 'object') ? blueprint.customBlueprints : {};
  const effects = (scene.effects && typeof scene.effects === 'object') ? scene.effects : {};

  const words = Array.isArray(activeShot.words) ? activeShot.words : [];
  const isSpeakingNow = words.length === 0 || words.some((w) => localTime >= ((Number(w.start) || 0) - 0.04) && localTime <= ((Number(w.end) || 0) + 0.06));

  const isLakeShore = scene.setting === 'lake_shore' || (scene.customEnv && scene.customEnv.architecture === 'lake_shore_3d');
  const effWeather = String(scene.weather || effects.weather || '').trim().toLowerCase();
  const effVisualStyle = String(blueprint.visualStyle || 'roblox_toy').trim().toLowerCase();
  const fadeIn = Math.min(1, localFrame / 5);
  const remFrames = Math.max(0, durFrames - localFrame);
  const fadeOut = activeShot.index < shots.length - 1 ? Math.min(1, remFrames / 5) : 1;
  const blackFade = 1 - Math.min(fadeIn, fadeOut);
  const bgHex = effWeather === 'storm'
    ? '#1E293B'
    : (effWeather === 'rain'
      ? '#334155'
      : (effWeather === 'snow'
        ? '#CBD5E1'
        : (effWeather === 'fog'
          ? '#94A3B8'
          : (effWeather === 'night_lantern'
            ? '#0B1224'
            : (effWeather === 'golden_sunset'
              ? '#F59E0B'
              : (isLakeShore
                ? (scene.mood === 'golden' || scene.mood === 'sunset' ? '#FCD34D' : (scene.mood === 'night' ? '#0F172A' : '#7DD3FC'))
                : '#0B1120'))))));

  return (
    <AbsoluteFill style={{ backgroundColor: bgHex, overflow: 'hidden' }}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows
        dpr={1}
        camera={{ fov: 50, near: 0.1, far: 80, position: [0, 1.9, 5.6] }}
        gl={{ antialias: true, preserveDrawingBuffer: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.06 }}
      >
        <CameraRig camSpec={scene.camera} localTime={localTime} shotDur={shotDur} />
        <SocketRegistryProvider>
          <group>
            {isLakeShore ? (
              <group>
                <LakeShoreBackdrop3D
                  localTime={localTime}
                  mood={scene.mood || 'bright_day'}
                  yogurtRipple={Boolean(effects.yogurtRipple)}
                  ripplePos={Array.isArray(effects.ripplePos) ? effects.ripplePos : [0, 0.015, -2.15]}
                />
                {effects.sunbeams ? (
                  <group>
                    {[-0.42, 0, 0.42].map((ang, bi) => (
                      <mesh key={`sb-${bi}`} position={[0, 3.1, -1.6]} rotation={[0, 0, ang]}>
                        <planeGeometry args={[0.75, 8.2]} />
                        <meshBasicMaterial color="#FEF08A" transparent opacity={0.11} depthWrite={false} />
                      </mesh>
                    ))}
                  </group>
                ) : null}
              </group>
            ) : (
              <group>
                <World3DEnvironment
                  worldId={scene.setting || 'custom_stage_3d'}
                  customEnv={scene.customEnv || null}
                  skyMood={effWeather && effWeather !== 'sunny' ? effWeather : (scene.mood || null)}
                  vfx={effects.vfx || 'floating_dust'}
                  boardSpec={scene.board || null}
                  frame={localFrame}
                  fps={fps}
                />
                <SetDressing3D
                  modules={Array.isArray(scene.setDressing) ? scene.setDressing : []}
                  skyMood={scene.mood || null}
                  seed={(Number(activeShot.index) || 0) + 1}
                  customBlueprints={customBlueprints}
                  bgCustomKeys={Array.isArray(scene.bgCustomKeys) ? scene.bgCustomKeys : []}
                  frame={localFrame}
                  fps={fps}
                />
                {effects.dustMotes ? <DustMotes3D count={18} localTime={localTime} /> : null}
              </group>
            )}

            {(Array.isArray(scene.actors) ? scene.actors : []).slice(0, 4).map((act, idx) => {
              const baseChar = castMap[act.castId] || null;
              const resolvedChar = baseChar && act.character
                ? { ...baseChar, ...act.character }
                : (baseChar || act.character || {});
              const ax = Number(act.x != null ? act.x : (Array.isArray(act.position) ? act.position[0] : 0)) || 0;
              const az = Number(act.z != null ? act.z : (Array.isArray(act.position) ? act.position[2] : 0)) || 0;
              const dw = Array.isArray(act.dialogueWindow) && act.dialogueWindow.length >= 2 ? act.dialogueWindow : null;
              const actorTalking = dw
                ? (localTime >= Number(dw[0]) - 0.04 && localTime <= Number(dw[1]) + 0.08)
                : (Boolean(act.talking) && isSpeakingNow);
              return (
                <GroundedGroup3D key={`act-${idx}-${act.castId || 'x'}`} position={[ax, 0, az]} surfaceY={0}>
                  <StylizedCharacter3D
                    isHost={false}
                    character={resolvedChar}
                    visualStyle={act.visualStyle || effVisualStyle}
                    pose={act.pose || 'neutral'}
                    expression={act.expression || 'neutral'}
                    heldItem={act.heldItem || 'none'}
                    leftHandItem={act.leftHandItem || 'none'}
                    rightHandItem={act.rightHandItem != null ? act.rightHandItem : (act.heldItem || 'none')}
                    leftArmPose={act.leftArmPose || ''}
                    rightArmPose={act.rightArmPose || ''}
                    talking={actorTalking}
                    walk={Boolean(act.walk)}
                    actionBeats={Array.isArray(act.actionBeats) ? act.actionBeats : []}
                    moveTo={Array.isArray(act.moveTo) && act.moveTo.length >= 3 ? [Number(act.moveTo[0]) - ax, 0, Number(act.moveTo[2]) - az] : null}
                    moveWindow={Array.isArray(act.moveWindow) && act.moveWindow.length >= 2 ? act.moveWindow : [0.08, 0.65]}
                    toRotationY={act.toRotationY != null && Number.isFinite(Number(act.toRotationY)) ? Number(act.toRotationY) : null}
                    headTurnY={Number(act.headTurnY) || 0}
                    headTiltX={Number(act.headTiltX) || 0}
                    torsoLean={Number(act.torsoLean) || 0}
                    torsoLeanSide={Number(act.torsoLeanSide) || 0}
                    blinkAtPct={Array.isArray(act.blinkAtPct) ? act.blinkAtPct : null}
                    wink={act.wink || 'none'}
                    winkAtPct={Array.isArray(act.winkAtPct) ? act.winkAtPct : null}
                    eyebrowLift={Number(act.eyebrowLift) || 0}
                    customBlueprints={customBlueprints}
                    lookOffset={Array.isArray(act.lookOffset) && act.lookOffset.length >= 2 ? act.lookOffset : [0, 0]}
                    phoneText={act.phoneText || ''}
                    phoneBadge={act.phoneBadge || ''}
                    phoneTheme={act.phoneTheme || 'generic'}
                    phoneSubtitle={act.phoneSubtitle || ''}
                    frame={localFrame}
                    fps={fps}
                    durationFrames={durFrames}
                    rotationY={Number(act.rotationY) || 0}
                    scale={Number(act.scale) || 1.0}
                  />
                </GroundedGroup3D>
              );
            })}

            <ActionVFX3D
              interactions={Array.isArray(scene.interactions) ? scene.interactions : []}
              actors={Array.isArray(scene.actors) ? scene.actors : []}
              props={Array.isArray(scene.props) ? scene.props : []}
              isLakeShore={isLakeShore}
              localTime={localTime}
              shotDur={shotDur}
            />

            {(Array.isArray(scene.props) ? scene.props : []).slice(0, 14).map((prop, idx) => (
              <DirectedPropItem
                key={`pr-${idx}-${prop.id || 'x'}`}
                prop={prop}
                customBlueprints={customBlueprints}
                localTime={localTime}
                localFrame={localFrame}
                fps={fps}
                durFrames={durFrames}
                shotDur={shotDur}
                idx={idx}
              />
            ))}
          </group>
        </SocketRegistryProvider>
        <WeatherAtmosphere3D
          weather={effWeather}
          mood={scene.mood || 'bright_day'}
          visualStyle={effVisualStyle}
          localTime={localTime}
          frame={localFrame}
          fps={fps}
        />
      </ThreeCanvas>

      <div style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        background: 'linear-gradient(180deg, rgba(0,0,0,0.12) 0%, rgba(0,0,0,0) 18%, rgba(0,0,0,0) 70%, rgba(0,0,0,0.40) 100%)',
        zIndex: 10
      }} />
      <KaraokeCaptions shot={activeShot} localTime={localTime} lang={blueprint.lang || 'en'} />
      {blackFade > 0.01 ? (
        <div style={{ position: 'absolute', inset: 0, backgroundColor: '#05070D', opacity: blackFade * 0.55, pointerEvents: 'none', zIndex: 30 }} />
      ) : null}
    </AbsoluteFill>
  );
};
