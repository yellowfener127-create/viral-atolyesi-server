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

const ArticulatedHandReach3D = ({
  targetPos = [0, 1.32, -2.75],
  progress = 0,
  contactPct = 0.56,
  skinColor = '#F3CFB6',
  sleeveColor = '#2563EB',
  cuffColor = '#F8FAFC',
  accentColor = '#38BDF8',
  isDoorbell = false
}) => {
  const p = Math.max(0, Math.min(1, Number(progress) || 0));
  const cPct = Math.max(0.25, Math.min(0.85, Number(contactPct) || 0.56));
  const tx = Number(targetPos[0]) || 0;
  const ty = Number(targetPos[1]) || 1.32;
  const tz = Number(targetPos[2]) || -2.75;

  const approachEnd = cPct - 0.08;
  const holdEnd = cPct + 0.14;
  let reachU = 0;
  let pressDepth = 0;
  if (p < approachEnd) {
    reachU = easeInOutCubic(p / Math.max(0.08, approachEnd));
  } else if (p <= holdEnd) {
    reachU = 1;
    const pu = (p - approachEnd) / Math.max(0.06, holdEnd - approachEnd);
    pressDepth = Math.sin(pu * Math.PI) * 0.028;
  } else {
    const retU = (p - holdEnd) / Math.max(0.08, 1 - holdEnd);
    reachU = 1 - easeInOutCubic(retU) * 0.68;
  }

  const startX = tx - 0.18;
  const startY = ty - 0.14;
  const startZ = tz + 0.34;
  const tipX = startX + (tx - startX) * reachU;
  const tipY = startY + (ty - startY) * reachU;
  const tipZ = startZ + (tz + 0.015 - startZ) * reachU - pressDepth;

  const pulseU = p >= approachEnd ? Math.min(1, (p - approachEnd) / 0.38) : 0;
  const showPulse = pulseU > 0.02 && pulseU < 0.98;
  const ringCol = isDoorbell ? '#38BDF8' : '#FACC15';

  return (
    <group>
      {/* Tactile contact ripple ring on switch / doorbell surface */}
      {showPulse ? (
        <mesh position={[tx, ty, tz + 0.022]} scale={[0.5 + pulseU * 1.9, 0.5 + pulseU * 1.9, 1]}>
          <ringGeometry args={[0.028, 0.044, 24]} />
          <meshBasicMaterial color={ringCol} transparent opacity={Math.max(0.05, (1 - pulseU) * 0.9)} depthWrite={false} />
        </mesh>
      ) : null}

      {/* Articulated 3D hand rig (tip anchored at index fingertip) */}
      <group position={[tipX, tipY, tipZ]} rotation={[0.18, -0.22, -0.14]}>
        {/* Extended index finger */}
        <mesh position={[0, 0, 0.042]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <capsuleGeometry args={[0.012, 0.062, 6, 10]} />
          <meshStandardMaterial color={skinColor} roughness={0.44} />
        </mesh>
        {/* Fingernail highlight */}
        <mesh position={[0, 0.011, 0.008]}>
          <boxGeometry args={[0.012, 0.004, 0.014]} />
          <meshStandardMaterial color="#FDE8DC" roughness={0.28} />
        </mesh>
        {/* Knuckle bridge */}
        <mesh position={[0.014, -0.004, 0.088]} castShadow>
          <boxGeometry args={[0.068, 0.026, 0.022]} />
          <meshStandardMaterial color={skinColor} roughness={0.46} />
        </mesh>
        {/* Palm */}
        <mesh position={[0.018, -0.010, 0.132]} castShadow>
          <boxGeometry args={[0.072, 0.028, 0.078]} />
          <meshStandardMaterial color={skinColor} roughness={0.48} />
        </mesh>
        {/* 3 curled fingers (middle, ring, pinky) */}
        {[0.014, 0.032, 0.048].map((fx, fi) => (
          <group key={`cf-${fi}`} position={[fx, -0.020, 0.078 - fi * 0.006]} rotation={[1.18 + fi * 0.08, 0, 0]}>
            <mesh castShadow>
              <capsuleGeometry args={[0.0105, 0.036 - fi * 0.004, 5, 8]} />
              <meshStandardMaterial color={skinColor} roughness={0.46} />
            </mesh>
          </group>
        ))}
        {/* Thumb */}
        <group position={[-0.026, -0.012, 0.118]} rotation={[0.68, 0.35, -0.45]}>
          <mesh castShadow>
            <capsuleGeometry args={[0.013, 0.042, 5, 8]} />
            <meshStandardMaterial color={skinColor} roughness={0.46} />
          </mesh>
        </group>
        {/* Wrist & cuff */}
        <mesh position={[0.020, -0.012, 0.186]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.031, 0.034, 0.056, 12]} />
          <meshStandardMaterial color={skinColor} roughness={0.48} />
        </mesh>
        <mesh position={[0.022, -0.012, 0.224]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.041, 0.043, 0.032, 14]} />
          <meshStandardMaterial color={cuffColor} roughness={0.55} />
        </mesh>
        {/* Forearm sleeve */}
        <mesh position={[0.028, -0.012, 0.335]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.046, 0.056, 0.20, 14]} />
          <meshStandardMaterial color={sleeveColor} roughness={0.62} />
        </mesh>
      </group>
    </group>
  );
};

function computeCameraState(camSpec, localTime, shotDur) {
  const fallback = { startPos: [0, 1.9, 5.4], endPos: [0, 1.8, 4.9], startLook: [0, 1.15, 0], endLook: [0, 1.15, 0], fov: 50 };
  const spec = camSpec || fallback;
  const u = easeInOutCubic(localTime / Math.max(0.25, shotDur));
  const sp = Array.isArray(spec.startPos) && spec.startPos.length >= 3 ? spec.startPos : fallback.startPos;
  const ep = Array.isArray(spec.endPos) && spec.endPos.length >= 3 ? spec.endPos : sp;
  const sl = Array.isArray(spec.startLook) && spec.startLook.length >= 3 ? spec.startLook : fallback.startLook;
  const el = Array.isArray(spec.endLook) && spec.endLook.length >= 3 ? spec.endLook : sl;
  const p = lerp3(sp, ep, u);
  const l = lerp3(sl, el, u);
  const fov = Math.max(34, Math.min(62, Number(spec.fov) || 50));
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
  const isMacro = String(spec.shot || '').toLowerCase() === 'macro_hand_action';
  const shakeAmt = isMacro ? 0.005 : 0.025;
  return {
    pos: [
      p[0] + extraX + Math.sin(localTime * 0.75) * shakeAmt,
      p[1] + extraY + Math.cos(localTime * 0.62) * (shakeAmt * 0.6),
      p[2] + extraZ
    ],
    look: l,
    fov
  };
}

function projectWorldToScreen(worldPos, camSpec, localTime, shotDur, width = 1080, height = 1920) {
  const { pos, look, fov } = computeCameraState(camSpec, localTime, shotDur);
  const cam = new THREE.PerspectiveCamera(fov, width / Math.max(1, height), 0.1, 80);
  cam.position.set(pos[0], pos[1], pos[2]);
  cam.lookAt(look[0], look[1], look[2]);
  cam.updateMatrixWorld(true);
  cam.updateProjectionMatrix();
  const v = new THREE.Vector3(Number(worldPos[0]) || 0, Number(worldPos[1]) || 0, Number(worldPos[2]) || 0);
  const dist = Math.max(0.5, v.distanceTo(cam.position));
  v.project(cam);
  return {
    x: (v.x * 0.5 + 0.5) * width,
    y: (-v.y * 0.5 + 0.5) * height,
    scale: Math.max(0.45, Math.min(1.65, 5.2 / dist)),
    visible: v.z >= -1 && v.z <= 1
  };
}

const CameraRig = ({ camSpec, localTime, shotDur }) => {
  const { camera } = useThree();
  const { pos, look, fov } = computeCameraState(camSpec, localTime, shotDur);
  camera.position.set(pos[0], pos[1], pos[2]);
  if (Math.abs(camera.fov - fov) > 0.05) {
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }
  camera.lookAt(look[0], look[1], look[2]);
  return null;
};

const DirectedPropItem = ({ prop, customBlueprints = {}, localTime = 0, localFrame = 0, fps = 30, durFrames = 90, shotDur = 4, interactionProgress = 0, triggered = false, idx = 0 }) => {
  if (!prop || typeof prop !== 'object') return null;
  const id = String(prop.id || '').trim();
  const basePx = Number(prop.x != null ? prop.x : (Array.isArray(prop.position) ? prop.position[0] : 0)) || 0;
  const isWall = prop.surface === 'wall';
  const isInteractiveWall = isWall && /(switch|doorbell|button|anahtar|zil|intercom)/i.test(id);
  const basePz = prop.z != null
    ? Number(prop.z)
    : (Array.isArray(prop.position) && prop.position[2] != null ? Number(prop.position[2]) : (isWall ? -2.75 : 0.2));
  const rawY = prop.y != null ? Number(prop.y) : (prop.surfaceY != null ? Number(prop.surfaceY) : NaN);
  const baseSurfaceY = isWall
    ? (Number.isFinite(rawY) && rawY > 0.1 ? rawY : (isInteractiveWall ? 1.32 : 1.82))
    : (prop.surface === 'table' || prop.surface === 'tabletop'
      ? (Number.isFinite(rawY) && rawY > 0.1 ? rawY : 0.78)
      : (prop.surface === 'floating' ? (Number.isFinite(rawY) ? rawY : 1.65) : 0));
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
          propId={customSpec ? 'custom' : (id || 'clay_pot')}
          customSpec={customSpec}
          position={[0, 0, 0]}
          placement={isWall ? 'wall' : (prop.surface === 'floating' ? 'floating' : (prop.surface === 'table' || prop.surface === 'tabletop' ? 'tabletop' : 'ground'))}
          rotationY={rotY}
          interactionProgress={interactionProgress}
          triggered={triggered}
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
  const sceneProps = Array.isArray(scene.props) ? scene.props : [];
  const sceneActors = Array.isArray(scene.actors) ? scene.actors : [];
  const scenePct = Math.max(0, Math.min(1, localTime / Math.max(0.5, shotDur)));
  const subShots = Array.isArray(scene.subShots) ? scene.subShots.filter((ss) => ss && typeof ss === 'object') : [];
  const activeSubShot = subShots.find((ss) => {
    const sp = Number(ss.startPct) || 0;
    const ep = Number(ss.endPct != null ? ss.endPct : 1);
    return scenePct >= sp && scenePct < ep;
  }) || (subShots.length ? subShots[subShots.length - 1] : null);
  const subStartPct = activeSubShot ? Math.max(0, Math.min(0.95, Number(activeSubShot.startPct) || 0)) : 0;
  const subEndPct = activeSubShot ? Math.max(subStartPct + 0.05, Math.min(1, Number(activeSubShot.endPct != null ? activeSubShot.endPct : 1))) : 1;
  const subDur = Math.max(0.25, (subEndPct - subStartPct) * shotDur);
  const subLocalTime = Math.max(0, localTime - subStartPct * shotDur);
  const subLocalPct = Math.max(0, Math.min(1, subLocalTime / subDur));

  const findTargetProp = (targetId = '') => {
    const key = String(targetId || '').trim().toLowerCase();
    if (!key) return sceneProps.find((p) => p && /(switch|doorbell|button|handle|anahtar|zil)/i.test(String(p.id || ''))) || null;
    return sceneProps.find((p) => p && String(p.id || '').toLowerCase() === key)
      || sceneProps.find((p) => p && String(p.id || '').toLowerCase().includes(key))
      || null;
  };
  const getPropWorldPos = (p) => {
    if (!p) return [0, 1.32, -2.75];
    const isWallP = p.surface === 'wall';
    const px = Number(p.x != null ? p.x : (Array.isArray(p.position) ? p.position[0] : 0)) || 0;
    const pz = p.z != null ? Number(p.z) : (Array.isArray(p.position) && p.position[2] != null ? Number(p.position[2]) : (isWallP ? -2.75 : 0.2));
    const pyRaw = p.y != null ? Number(p.y) : (p.surfaceY != null ? Number(p.surfaceY) : NaN);
    const py = Number.isFinite(pyRaw) && pyRaw > 0.1 ? pyRaw : (isWallP ? 1.32 : (p.surface === 'table' || p.surface === 'tabletop' ? 0.78 : 0.6));
    return [px, py, pz];
  };

  const getSubShotName = (ss) => String((ss && (ss.shot || ss.camShot)) || '').toLowerCase();
  const isMacroHandCut = Boolean(activeSubShot && getSubShotName(activeSubShot) === 'macro_hand_action');
  const macroSubShot = subShots.find((ss) => getSubShotName(ss) === 'macro_hand_action') || null;
  const macroTargetProp = macroSubShot ? findTargetProp(macroSubShot.targetPropId || macroSubShot.targetProp) : null;
  const macroTargetPos = Array.isArray(macroSubShot && macroSubShot.targetPos) && macroSubShot.targetPos.length >= 3
    ? macroSubShot.targetPos.map(Number)
    : getPropWorldPos(macroTargetProp);
  const macroContactPct = Number(macroSubShot && macroSubShot.contactPct != null ? macroSubShot.contactPct : 0.56);
  const macroTriggered = Boolean(
    macroSubShot && (
      scenePct >= (Number(macroSubShot.startPct) || 0) + ((Number(macroSubShot.endPct != null ? macroSubShot.endPct : 1) - (Number(macroSubShot.startPct) || 0)) * macroContactPct)
    )
  );
  const macroProg = isMacroHandCut ? subLocalPct : 0;
  const dynamicRoomLightOn = Boolean(
    (activeSubShot && activeSubShot.lightingState === 'switched_on')
    || (macroTriggered && macroTargetProp && /(switch|light|lamp|anahtar|lamba)/i.test(String(macroTargetProp.id || '')))
  );
  const macroActorKey = macroSubShot ? (macroSubShot.focusActor || macroSubShot.actorId || '') : '';
  const macroActor = macroActorKey
    ? sceneActors.find((a) => a && String(a.castId || '').toLowerCase() === String(macroActorKey).toLowerCase())
    : (sceneActors[0] || null);
  const macroChar = macroActor ? ((castMap[macroActor.castId] || null) || macroActor.character || {}) : {};

  let activeCamSpec = scene.camera;
  if (isMacroHandCut) {
    const [tx, ty, tz] = macroTargetPos;
    activeCamSpec = {
      shot: 'macro_hand_action',
      motion: 'push_in',
      fov: 40,
      startPos: [tx - 0.32, ty + 0.10, tz + 0.68],
      endPos: [tx - 0.26, ty + 0.07, tz + 0.56],
      startLook: [tx - 0.02, ty - 0.01, tz],
      endLook: [tx - 0.02, ty - 0.01, tz]
    };
  } else if (activeSubShot && getSubShotName(activeSubShot) === 'reaction_closeup' && sceneActors.length) {
    const rxAct = macroActor || sceneActors[0];
    const rxX = Number(rxAct.x) || 0;
    const rxZ = Number(rxAct.z) || 0;
    activeCamSpec = {
      shot: 'reaction_closeup',
      motion: 'push_in',
      fov: 42,
      startPos: [rxX + 0.18, 1.56, Math.max(2.35, rxZ + 2.45)],
      endPos: [rxX + 0.08, 1.52, Math.max(2.35, rxZ + 2.15)],
      startLook: [rxX, 1.44, rxZ],
      endLook: [rxX, 1.44, rxZ]
    };
  }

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
        <CameraRig camSpec={activeCamSpec} localTime={activeSubShot ? subLocalTime : localTime} shotDur={activeSubShot ? subDur : shotDur} />
        {dynamicRoomLightOn ? (
          <pointLight position={[macroTargetPos[0] * 0.25, 3.25, 0.45]} color="#FEF3C7" intensity={3.4} distance={14} decay={1.2} />
        ) : null}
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
              const actRotY = Number(act.rotationY) || 0;
              let reachTargetLocal = null;
              let reachWeight = 0;
              let reachHand = 'right';
              const ra = (act.reachAction && typeof act.reachAction === 'object') ? act.reachAction : null;
              if (ra) {
                const rStart = Number(ra.startPct != null ? ra.startPct : 0.25);
                const rEnd = Number(ra.endPct != null ? ra.endPct : 0.78);
                if (scenePct >= rStart && scenePct <= rEnd) {
                  const ru = (scenePct - rStart) / Math.max(0.05, rEnd - rStart);
                  reachWeight = Math.sin(Math.max(0, Math.min(1, ru)) * Math.PI);
                  reachHand = String(ra.hand || 'right').toLowerCase() === 'left' ? 'left' : 'right';
                  const tp = findTargetProp(ra.targetPropId || ra.targetProp);
                  const [wx, wy, wz] = Array.isArray(ra.targetPos) && ra.targetPos.length >= 3
                    ? ra.targetPos.map(Number)
                    : getPropWorldPos(tp);
                  const ddx = wx - ax;
                  const ddz = wz - az;
                  const cosR = Math.cos(-actRotY);
                  const sinR = Math.sin(-actRotY);
                  reachTargetLocal = [ddx * cosR - ddz * sinR, wy, ddx * sinR + ddz * cosR];
                }
              }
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
                    reachTargetLocal={reachTargetLocal}
                    reachWeight={reachWeight}
                    reachHand={reachHand}
                    frame={localFrame}
                    fps={fps}
                    durationFrames={durFrames}
                    rotationY={actRotY}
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

            {sceneProps.slice(0, 14).map((prop, idx) => {
              const isMacroProp = Boolean(macroTargetProp && prop === macroTargetProp);
              let propIntProg = 0;
              if (isMacroProp) {
                if (isMacroHandCut) {
                  propIntProg = Math.max(0, Math.min(1, (subLocalPct - (macroContactPct - 0.14)) / 0.28));
                } else if (macroTriggered) {
                  propIntProg = 1;
                }
              }
              return (
                <DirectedPropItem
                  key={`pr-${idx}-${prop.id || 'x'}`}
                  prop={prop}
                  customBlueprints={customBlueprints}
                  localTime={localTime}
                  localFrame={localFrame}
                  fps={fps}
                  durFrames={durFrames}
                  shotDur={shotDur}
                  interactionProgress={propIntProg}
                  triggered={isMacroProp && macroTriggered}
                  idx={idx}
                />
              );
            })}

            {isMacroHandCut ? (
              <ArticulatedHandReach3D
                targetPos={macroTargetPos}
                progress={macroProg}
                contactPct={macroContactPct}
                skinColor={macroChar.skinColor || '#F3CFB6'}
                sleeveColor={macroChar.topColor || '#2563EB'}
                cuffColor={macroChar.innerColor || '#F8FAFC'}
                isDoorbell={Boolean(macroTargetProp && /(doorbell|bell|zil)/i.test(String(macroTargetProp.id || '')))}
              />
            ) : null}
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
      {/* 2.5D Transparent Illustrated Sprite Props (Option 1 — tracked in 3D screen space) */}
      {(Array.isArray(scene.spriteProps) ? scene.spriteProps : []).map((sp, spi) => {
        if (!sp || !sp.dataUri) return null;
        const baseW = Array.isArray(sp.worldPos) && sp.worldPos.length >= 3 ? sp.worldPos : [-0.04, 0.96, 0.64];
        let wp = baseW;
        if (Array.isArray(sp.moveToWorldPos) && sp.moveToWorldPos.length >= 3) {
          const mw = Array.isArray(sp.moveWindow) && sp.moveWindow.length >= 2 ? sp.moveWindow : [0.15, 0.85];
          const mu = Math.max(0, Math.min(1, (scenePct - Number(mw[0])) / Math.max(0.05, Number(mw[1]) - Number(mw[0]))));
          wp = lerp3(baseW, sp.moveToWorldPos, easeInOutCubic(mu));
        }
        const bobY = Math.sin(localTime * 3.1 + spi) * (Number(sp.bobAmp) || 5);
        const effCamTime = activeSubShot ? subLocalTime : localTime;
        const effCamDur = activeSubShot ? subDur : shotDur;
        const proj = projectWorldToScreen(wp, activeCamSpec, effCamTime, effCamDur, width, height);
        if (!proj.visible) return null;
        const pxSize = Math.round((Number(sp.sizePx) || 290) * proj.scale);
        return (
          <img
            key={`sp25d-${spi}-${sp.id || 'x'}`}
            src={sp.dataUri}
            alt={sp.labelTr || sp.id || 'prop'}
            style={{
              position: 'absolute',
              left: proj.x,
              top: proj.y + bobY,
              width: pxSize,
              height: pxSize,
              transform: 'translate(-50%, -50%)',
              objectFit: 'contain',
              filter: 'drop-shadow(0 16px 24px rgba(15, 23, 42, 0.36))',
              pointerEvents: 'none',
              zIndex: 14
            }}
          />
        );
      })}
      {/* Comic Reaction Badges (projected strictly above actor head/turban, NEVER over face!) */}
      {(Array.isArray(scene.reactionBadges) ? scene.reactionBadges : []).map((rb, rbi) => {
        if (!rb || !rb.text) return null;
        const baseW = Array.isArray(rb.worldPos) && rb.worldPos.length >= 3 ? rb.worldPos : [-0.58, 2.22, 0.22];
        let wp = baseW;
        if (Array.isArray(rb.moveToWorldPos) && rb.moveToWorldPos.length >= 3) {
          const mw = Array.isArray(rb.moveWindow) && rb.moveWindow.length >= 2 ? rb.moveWindow : [0.15, 0.85];
          const mu = Math.max(0, Math.min(1, (scenePct - Number(mw[0])) / Math.max(0.05, Number(mw[1]) - Number(mw[0]))));
          wp = lerp3(baseW, rb.moveToWorldPos, easeInOutCubic(mu));
        }
        const effCamTime = activeSubShot ? subLocalTime : localTime;
        const effCamDur = activeSubShot ? subDur : shotDur;
        const proj = projectWorldToScreen(wp, activeCamSpec, effCamTime, effCamDur, width, height);
        if (!proj.visible) return null;
        const pop = Math.min(1, localTime / 0.22);
        const popScale = (0.72 + Math.sin(pop * Math.PI * 0.5) * 0.28 + Math.sin(localTime * 5.2 + rbi) * 0.04) * Math.max(0.75, proj.scale);
        return (
          <div
            key={`rb-${rbi}`}
            style={{
              position: 'absolute',
              left: proj.x,
              top: proj.y,
              transform: `translate(-50%, -100%) rotate(-8deg) scale(${popScale.toFixed(3)})`,
              background: rb.color || '#DC2626',
              color: '#FFFFFF',
              fontFamily: 'Inter, "Segoe UI", Arial, sans-serif',
              fontSize: 50,
              fontWeight: 900,
              padding: '6px 22px',
              borderRadius: 20,
              border: '5px solid #0F172A',
              boxShadow: '0 10px 26px rgba(0,0,0,0.42)',
              pointerEvents: 'none',
              zIndex: 15
            }}
          >{rb.text}</div>
        );
      })}
      <KaraokeCaptions shot={activeShot} localTime={localTime} lang={blueprint.lang || 'en'} />
      {blackFade > 0.01 ? (
        <div style={{ position: 'absolute', inset: 0, backgroundColor: '#05070D', opacity: blackFade * 0.55, pointerEvents: 'none', zIndex: 30 }} />
      ) : null}
    </AbsoluteFill>
  );
};
