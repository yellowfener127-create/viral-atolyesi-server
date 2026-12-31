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

function computeCameraState(camSpec, localTime, shotDur, extraShake = 0) {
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
  const turb = Math.max(0, Number(extraShake) || 0);
  const turbX = turb > 0.01 ? Math.sin(localTime * 31.4) * 0.065 * turb : 0;
  const turbY = turb > 0.01 ? Math.cos(localTime * 27.9) * 0.052 * turb : 0;
  return {
    pos: [
      p[0] + extraX + Math.sin(localTime * 0.75) * shakeAmt + turbX,
      p[1] + extraY + Math.cos(localTime * 0.62) * (shakeAmt * 0.6) + turbY,
      p[2] + extraZ
    ],
    look: [l[0] + turbX * 0.4, l[1] + turbY * 0.4, l[2]],
    fov
  };
}

function projectWorldToScreen(worldPos, camSpec, localTime, shotDur, width = 1080, height = 1920, extraShake = 0) {
  const { pos, look, fov } = computeCameraState(camSpec, localTime, shotDur, extraShake);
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

const CameraRig = ({ camSpec, localTime, shotDur, extraShake = 0 }) => {
  const { camera } = useThree();
  const { pos, look, fov } = computeCameraState(camSpec, localTime, shotDur, extraShake);
  camera.position.set(pos[0], pos[1], pos[2]);
  if (Math.abs(camera.fov - fov) > 0.05) {
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }
  camera.lookAt(look[0], look[1], look[2]);
  return null;
};

/**
 * Animated 30fps Hybrid 3D Insert Cutaway Overlay (PA Speaker, Stopped Engines, Cockpit, Cauldron Reveal, Lake Yogurt).
 */
const HybridInsertCutawayOverlay = ({ cutaway, localTime = 0, localPct = 0 }) => {
  if (!cutaway || !cutaway.type) return null;
  const popIn = Math.min(1, localPct / 0.14);
  const popOut = Math.min(1, (1 - localPct) / 0.14);
  const alpha = Math.max(0, Math.min(1, Math.min(popIn, popOut) * 1.15));
  const scale = 0.86 + easeInOutCubic(popIn) * 0.14;
  const pulse = 0.5 + Math.sin(localTime * 11.5) * 0.5;
  const shakeX = cutaway.type === 'engine_stop' ? Math.sin(localTime * 36) * 5 : 0;
  const shakeY = cutaway.type === 'engine_stop' ? Math.cos(localTime * 29) * 3 : 0;
  const label = String(cutaway.label || '').trim();

  const renderGraphic = () => {
    if (cutaway.type === 'speaker_alarm') {
      return (
        <svg viewBox="0 0 360 220" style={{ width: '100%', height: '100%', display: 'block' }}>
          <defs>
            <linearGradient id="paBg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1E293B" />
              <stop offset="100%" stopColor="#0F172A" />
            </linearGradient>
          </defs>
          <rect width="360" height="220" rx="22" fill="url(#paBg)" />
          <rect x="28" y="34" width="304" height="152" rx="18" fill="#334155" stroke="#64748B" strokeWidth="4" />
          <circle cx="118" cy="110" r="46" fill="#0F172A" stroke="#94A3B8" strokeWidth="5" />
          {[0, 1, 2, 3].map((r) => (
            <circle key={r} cx="118" cy="110" r={10 + r * 9} fill="none" stroke="#475569" strokeWidth="3" />
          ))}
          {[0, 1, 2].map((w) => {
            const prog = (localTime * 2.2 + w * 0.33) % 1;
            const r = 46 + prog * 92;
            return (
              <path
                key={w}
                d={`M ${118 + r * 0.72} ${110 - r * 0.65} A ${r} ${r} 0 0 1 ${118 + r * 0.72} ${110 + r * 0.65}`}
                fill="none"
                stroke="#FACC15"
                strokeWidth="6"
                strokeLinecap="round"
                opacity={Math.max(0, 1 - prog)}
              />
            );
          })}
          <circle cx="276" cy="76" r={18 + pulse * 6} fill="#EF4444" opacity={0.3 + pulse * 0.55} />
          <circle cx="276" cy="76" r="14" fill="#EF4444" stroke="#FEF2F2" strokeWidth="3" />
          <rect x="218" y="128" width="96" height="26" rx="8" fill="#F59E0B" />
          <text x="266" y="147" textAnchor="middle" fill="#0F172A" fontSize="15" fontWeight="900" fontFamily="Inter, Arial, sans-serif">ANONS</text>
        </svg>
      );
    }
    if (cutaway.type === 'engine_stop') {
      const stoppedCount = Math.max(1, Math.min(4, Number(cutaway.stoppedCount) || 1));
      return (
        <svg viewBox="0 0 360 220" style={{ width: '100%', height: '100%', display: 'block' }}>
          <defs>
            <linearGradient id="wingSky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0284C7" />
              <stop offset="100%" stopColor="#93C5FD" />
            </linearGradient>
          </defs>
          <rect width="360" height="220" rx="22" fill="url(#wingSky)" />
          <ellipse cx="75" cy="175" rx="95" ry="26" fill="#FFFFFF" opacity="0.72" />
          <ellipse cx="290" cy="190" rx="100" ry="24" fill="#FFFFFF" opacity="0.65" />
          <polygon points="10,72 345,108 335,126 10,118" fill="#E2E8F0" stroke="#64748B" strokeWidth="4" />
          {[0, 1, 2, 3].map((ei) => {
            const cx = 62 + ei * 74;
            const isStopped = ei < stoppedCount;
            const spinAng = isStopped ? 0 : localTime * 720;
            const smokeShift = (localTime * 38 + ei * 17) % 36;
            return (
              <g key={ei}>
                {isStopped ? (
                  <g opacity="0.82">
                    <circle cx={cx - 8} cy={88 - smokeShift} r={14 + smokeShift * 0.25} fill="#475569" opacity={1 - smokeShift / 44} />
                    <circle cx={cx + 10} cy={72 - smokeShift * 0.9} r={18 + smokeShift * 0.3} fill="#334155" opacity={1 - smokeShift / 44} />
                  </g>
                ) : null}
                <rect x={cx - 24} y="106" width="48" height="44" rx="16" fill={isStopped ? '#991B1B' : '#F8FAFC'} stroke={isStopped ? '#EF4444' : '#475569'} strokeWidth="4" />
                <circle cx={cx} cy="128" r="14" fill="#0F172A" />
                <g transform={`translate(${cx} 128) rotate(${spinAng})`}>
                  <line x1="-11" y1="0" x2="11" y2="0" stroke={isStopped ? '#EF4444' : '#38BDF8'} strokeWidth="4" strokeLinecap="round" />
                  <line x1="0" y1="-11" x2="0" y2="11" stroke={isStopped ? '#EF4444' : '#38BDF8'} strokeWidth="4" strokeLinecap="round" />
                </g>
                <text x={cx} y="176" textAnchor="middle" fill={isStopped ? '#FEF2F2' : '#0F172A'} fontSize="14" fontWeight="900" fontFamily="Inter, Arial, sans-serif">
                  {isStopped ? 'DURDU!' : `M${ei + 1}`}
                </text>
              </g>
            );
          })}
        </svg>
      );
    }
    if (cutaway.type === 'cockpit_captain') {
      return (
        <svg viewBox="0 0 360 220" style={{ width: '100%', height: '100%', display: 'block' }}>
          <rect width="360" height="220" rx="22" fill="#0F172A" />
          <polygon points="32,26 328,26 300,108 60,108" fill="#38BDF8" stroke="#475569" strokeWidth="5" />
          <line x1="180" y1="26" x2="180" y2="108" stroke="#1E293B" strokeWidth="6" />
          <rect x="28" y="108" width="304" height="90" rx="14" fill="#1E293B" stroke="#475569" strokeWidth="4" />
          {[0, 1, 2, 3, 4].map((bi) => (
            <circle key={bi} cx={68 + bi * 32} cy="138" r="8" fill={bi % 2 === 0 ? '#EF4444' : '#FACC15'} opacity={0.45 + pulse * 0.55} />
          ))}
          <g transform="translate(242 96)">
            <rect x="-24" y="14" width="48" height="48" rx="10" fill="#1E3A8A" />
            <circle cx="0" cy="-6" r="24" fill="#F3CFB6" />
            <rect x="-28" y="-26" width="56" height="12" rx="5" fill="#0F172A" />
            <path d="M -25 -6 A 25 25 0 0 1 25 -6" fill="none" stroke="#334155" strokeWidth="6" />
            <circle cx="-8" cy="-8" r="3" fill="#0F172A" />
            <circle cx="8" cy="-8" r="3" fill="#0F172A" />
            <path d="M -18 2 L -4 6" stroke="#334155" strokeWidth="4" strokeLinecap="round" />
            <circle cx="-4" cy="6" r="4" fill="#EF4444" opacity={0.4 + pulse * 0.6} />
          </g>
        </svg>
      );
    }
    if (cutaway.type === 'cauldron_baby_pot') {
      const bounce = Math.abs(Math.sin(localTime * 6)) * 10;
      return (
        <svg viewBox="0 0 360 220" style={{ width: '100%', height: '100%', display: 'block' }}>
          <rect width="360" height="220" rx="22" fill="#451A03" />
          <circle cx="180" cy="112" r="95" fill="#F59E0B" opacity={0.22 + pulse * 0.16} />
          <ellipse cx="180" cy="144" rx="88" ry="56" fill="#B45309" stroke="#FDE68A" strokeWidth="5" />
          <ellipse cx="180" cy="100" rx="84" ry="20" fill="#78350F" stroke="#F59E0B" strokeWidth="4" />
          <g transform={`translate(180 ${88 - bounce})`}>
            <ellipse cx="0" cy="8" rx="34" ry="22" fill="#F59E0B" stroke="#FEF3C7" strokeWidth="4" />
            <ellipse cx="0" cy="-6" rx="32" ry="9" fill="#92400E" />
            <circle cx="-26" cy="-24" r="5" fill="#FEF08A" />
            <circle cx="28" cy="-28" r="6" fill="#FEF08A" />
          </g>
        </svg>
      );
    }
    if (cutaway.type === 'clock_time_jump') {
      const ang = (localTime * 210) % 360;
      const minAng = (localTime * 720) % 360;
      return (
        <svg viewBox="0 0 360 220" style={{ width: '100%', height: '100%', display: 'block' }}>
          <defs>
            <linearGradient id="clkBg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#1E3A8A" />
              <stop offset="100%" stopColor="#312E81" />
            </linearGradient>
          </defs>
          <rect width="360" height="220" rx="22" fill="url(#clkBg)" />
          <circle cx="180" cy="110" r="82" fill="#0F172A" stroke="#FACC15" strokeWidth="10" />
          <circle cx="180" cy="110" r="68" fill="#F8FAFC" />
          {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((d) => (
            <line key={d} x1="180" y1="48" x2="180" y2={d % 90 === 0 ? '60' : '55'} stroke="#0F172A" strokeWidth={d % 90 === 0 ? '5' : '3'} transform={`rotate(${d} 180 110)`} strokeLinecap="round" />
          ))}
          <line x1="180" y1="110" x2="180" y2="70" stroke="#0F172A" strokeWidth="8" strokeLinecap="round" transform={`rotate(${ang} 180 110)`} />
          <line x1="180" y1="110" x2="180" y2="54" stroke="#DC2626" strokeWidth="5" strokeLinecap="round" transform={`rotate(${minAng} 180 110)`} />
          <circle cx="180" cy="110" r="8" fill="#0F172A" />
        </svg>
      );
    }
    if (cutaway.type === 'phone_incoming_alert') {
      const buzz = Math.sin(localTime * 42) * 5;
      return (
        <svg viewBox="0 0 360 220" style={{ width: '100%', height: '100%', display: 'block' }}>
          <rect width="360" height="220" rx="22" fill="#0F172A" />
          <circle cx="180" cy="110" r={72 + pulse * 26} fill="#38BDF8" opacity={0.14 + pulse * 0.14} />
          <g transform={`translate(${180 + buzz} 110) rotate(${Math.sin(localTime * 34) * 4})`}>
            <rect x="-56" y="-88" width="112" height="176" rx="18" fill="#1E293B" stroke="#94A3B8" strokeWidth="5" />
            <rect x="-46" y="-70" width="92" height="136" rx="10" fill="#0284C7" />
            <rect x="-38" y="-32" width="76" height="58" rx="10" fill="#FFFFFF" />
            <circle cx="-18" cy="-12" r="9" fill="#10B981" />
            <rect x="-4" y="-17" width="34" height="8" rx="4" fill="#0F172A" />
            <rect x="-30" y="6" width="60" height="8" rx="4" fill="#64748B" />
            <circle cx="48" cy="-76" r={12 + pulse * 3} fill="#EF4444" stroke="#FFFFFF" strokeWidth="2.5" />
          </g>
        </svg>
      );
    }
    if (cutaway.type === 'money_treasure_reveal') {
      const rise = Math.sin(localTime * 4) * 6;
      return (
        <svg viewBox="0 0 360 220" style={{ width: '100%', height: '100%', display: 'block' }}>
          <rect width="360" height="220" rx="22" fill="#064E3B" />
          <circle cx="180" cy="112" r={88 + pulse * 18} fill="#FACC15" opacity={0.22 + pulse * 0.18} />
          <g transform={`translate(180 ${118 + rise})`}>
            <rect x="-92" y="-14" width="184" height="72" rx="14" fill="#92400E" stroke="#FDE68A" strokeWidth="5" />
            <rect x="-86" y="-44" width="172" height="36" rx="12" fill="#78350F" stroke="#FDE68A" strokeWidth="5" />
            <rect x="-66" y="-22" width="52" height="24" rx="4" fill="#10B981" stroke="#064E3B" strokeWidth="3" />
            <rect x="-8" y="-30" width="54" height="28" rx="4" fill="#22C55E" stroke="#064E3B" strokeWidth="3" />
            <rect x="24" y="-16" width="50" height="24" rx="4" fill="#34D399" stroke="#064E3B" strokeWidth="3" />
            <circle cx="-102" cy="-52" r="7" fill="#FEF08A" />
            <circle cx="104" cy="-46" r="8" fill="#FEF08A" />
            <circle cx="0" cy="-64" r="6" fill="#FFFFFF" />
          </g>
        </svg>
      );
    }
    if (cutaway.type === 'shatter_spill_impact') {
      const burst = 1 + pulse * 0.14;
      return (
        <svg viewBox="0 0 360 220" style={{ width: '100%', height: '100%', display: 'block' }}>
          <rect width="360" height="220" rx="22" fill="#7F1D1D" />
          <ellipse cx="180" cy="166" rx="112" ry="26" fill="#93C5FD" opacity="0.72" />
          <g transform={`translate(180 120) scale(${burst})`}>
            <polygon points="0,-74 16,-22 72,-28 28,8 62,56 4,28 -44,64 -26,12 -74,-20 -18,-22" fill="#FACC15" opacity="0.9" />
            <polygon points="-14,-8 22,-24 38,24 -4,34" fill="#F8FAFC" stroke="#475569" strokeWidth="3" />
            <polygon points="-46,16 -22,-6 -10,22" fill="#E2E8F0" stroke="#475569" strokeWidth="3" />
            <circle cx="52" cy="-38" r="7" fill="#E0F2FE" />
            <circle cx="-54" cy="-34" r="6" fill="#E0F2FE" />
          </g>
        </svg>
      );
    }
    // lake_yogurt_pour
    return (
      <svg viewBox="0 0 360 220" style={{ width: '100%', height: '100%', display: 'block' }}>
        <rect width="360" height="220" rx="22" fill="#0369A1" />
        <ellipse cx="180" cy="166" rx={62 + pulse * 38} ry={16 + pulse * 8} fill="none" stroke="#E0F2FE" strokeWidth="4" opacity="0.8" />
        <ellipse cx="180" cy="166" rx={28 + pulse * 24} ry={8 + pulse * 5} fill="#FFFFFF" opacity="0.72" />
        <path d="M 180 86 Q 186 128 180 166" stroke="#FFFFFF" strokeWidth="14" strokeLinecap="round" fill="none" />
        <g transform={`rotate(${Math.sin(localTime * 4) * 8} 120 72)`}>
          <rect x="64" y="64" width="128" height="14" rx="7" fill="#92400E" />
          <ellipse cx="188" cy="76" rx="28" ry="15" fill="#B45309" stroke="#FEF3C7" strokeWidth="3" />
        </g>
      </svg>
    );
  };

  return (
    <div style={{
      position: 'absolute',
      top: 72,
      left: '50%',
      width: 460,
      opacity: alpha,
      transform: `translate(calc(-50% + ${shakeX.toFixed(1)}px), ${shakeY.toFixed(1)}px) scale(${scale.toFixed(3)})`,
      borderRadius: 28,
      overflow: 'hidden',
      border: '6px solid #FFFFFF',
      boxShadow: '0 22px 48px rgba(0, 0, 0, 0.55)',
      backgroundColor: '#0F172A',
      pointerEvents: 'none',
      zIndex: 16
    }}>
      <div style={{ width: '100%', height: 274 }}>
        {renderGraphic()}
      </div>
      {label ? (
        <div style={{
          background: cutaway.type === 'engine_stop' || cutaway.type === 'shatter_spill_impact'
            ? '#DC2626'
            : (cutaway.type === 'speaker_alarm' || cutaway.type === 'clock_time_jump'
              ? '#D97706'
              : (cutaway.type === 'money_treasure_reveal' ? '#059669' : '#0EA5E9')),
          color: '#FFFFFF',
          fontFamily: 'Inter, "Segoe UI", Arial, sans-serif',
          fontSize: 28,
          fontWeight: 900,
          letterSpacing: 1,
          textAlign: 'center',
          padding: '8px 14px',
          borderTop: '4px solid #0F172A'
        }}>{label}</div>
      ) : null}
    </div>
  );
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
      left: 56,
      right: 56,
      bottom: 196,
      display: 'flex',
      flexWrap: 'wrap',
      justifyContent: 'center',
      gap: '14px 36px',
      pointerEvents: 'none',
      zIndex: 20
    }}>
      {active.words.map((w, i) => {
        const cur = localTime >= ((Number(w.start) || 0) - 0.05) && localTime <= ((Number(w.end) || 0) + 0.10);
        return (
          <span key={i} style={{
            display: 'inline-block',
            padding: '0 6px',
            fontFamily: 'Inter, "Segoe UI", Arial, sans-serif',
            fontSize: 58,
            fontWeight: 900,
            lineHeight: 1.12,
            letterSpacing: 1.2,
            color: cur ? '#FACC15' : '#FFFFFF',
            transform: cur ? 'scale(1.07)' : 'scale(1)',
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

  const isEnclosedInterior = /^(airplane_cabin_3d|cafe_interior_3d|dining_room_3d|cozy_living_room_3d|cottage_fireplace_3d|office_boardroom_3d|indoor_room)$/i.test(String(scene.setting || ''));
  const isPlaneCabinSetting = /airplane|cabin|uçak|ucak/i.test(String(scene.setting || ''));
  const isRealAiBackdrop = Boolean(
    scene.hybridBackdropUri
    && typeof scene.hybridBackdropUri === 'string'
    && scene.hybridBackdropProvider
    && scene.hybridBackdropProvider !== 'scenic_svg_diorama'
  );
  const hasHybridBackdrop = isRealAiBackdrop || (isPlaneCabinSetting && Boolean(scene.hybridBackdropUri));
  const effCameraShake = Number(scene.cameraShake) || 0;
  const activeCutaway = (Array.isArray(scene.insertCutaways) ? scene.insertCutaways : []).find((cw) => {
    if (!cw || !cw.type) return false;
    const sp = Number(cw.startPct) || 0;
    const ep = Number(cw.endPct != null ? cw.endPct : 1);
    return scenePct >= sp && scenePct < ep;
  }) || null;
  const cutawayLocalPct = activeCutaway
    ? Math.max(0, Math.min(1, (scenePct - (Number(activeCutaway.startPct) || 0)) / Math.max(0.05, (Number(activeCutaway.endPct != null ? activeCutaway.endPct : 1)) - (Number(activeCutaway.startPct) || 0))))
    : 0;
  const effCamState = computeCameraState(activeCamSpec, activeSubShot ? subLocalTime : localTime, activeSubShot ? subDur : shotDur, effCameraShake);
  const bgParallaxX = Math.max(-28, Math.min(28, -effCamState.pos[0] * 18));
  const bgParallaxY = Math.max(-18, Math.min(18, (effCamState.pos[1] - 1.62) * 14));
  const emergencyPulse = scene.cabinEmergencyRed ? (0.08 + Math.max(0, Math.sin(localTime * 8.4)) * 0.18) : 0;

  const moodTintBg = (() => {
    const mLow = String(scene.mood || '').toLowerCase();
    if (/sunset|golden|dusk|dawn|amber/.test(mLow)) return 'linear-gradient(180deg, rgba(251,146,60,0.20) 0%, rgba(253,186,116,0.06) 100%)';
    if (/tense|panic|warning|danger|dramatic|storm/.test(mLow) || scene.cabinEmergencyRed) return 'linear-gradient(180deg, rgba(15,23,42,0.26) 0%, rgba(30,41,59,0.08) 100%)';
    return '';
  })();

  const hbView = (scene.hybridBackdropView && typeof scene.hybridBackdropView === 'object') ? scene.hybridBackdropView : {};
  const hbMirror = hbView.mirror ? -1 : 1;
  const hbZoom = (Number(hbView.zoom) || 1.0) * (1 + scenePct * 0.055);
  const hbPanX = (Number(hbView.panX) || 0) + bgParallaxX;
  const nearShiftX = -bgParallaxX * 2.6 + (hbMirror < 0 ? 10 : -10) * scenePct;
  const isOutdoorHybrid = hasHybridBackdrop && !isEnclosedInterior;
  return (
    <AbsoluteFill style={{ backgroundColor: bgHex, overflow: 'hidden' }}>
      {hasHybridBackdrop ? (
        <img
          src={scene.hybridBackdropUri}
          alt={scene.setting || 'backdrop'}
          style={{
            position: 'absolute',
            left: -60,
            top: -48,
            width: width + 120,
            height: height + 96,
            objectFit: 'cover',
            transform: `translate(${hbPanX.toFixed(1)}px, ${bgParallaxY.toFixed(1)}px) scale(${(hbZoom * hbMirror).toFixed(4)}, ${hbZoom.toFixed(4)})`,
            transformOrigin: '50% 58%',
            pointerEvents: 'none',
            zIndex: 0
          }}
        />
      ) : null}
      {isOutdoorHybrid ? (
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 1 }}>
          {[0, 1, 2].map((ci) => {
            const speed = 14 + ci * 9;
            const cx = ((ci * 410 + localTime * speed + (activeShot.index || 0) * 90) % (width + 520)) - 260;
            const cy = 120 + ci * 118 + Math.sin(localTime * 0.6 + ci) * 6;
            const cw = 220 + ci * 40;
            return (
              <div key={`amb-c-${ci}`} style={{
                position: 'absolute', left: cx, top: cy, width: cw, height: cw * 0.34,
                background: 'radial-gradient(ellipse at 50% 55%, rgba(255,255,255,0.88) 0%, rgba(255,255,255,0.55) 55%, rgba(255,255,255,0) 100%)',
                borderRadius: '50%', opacity: 0.78
              }} />
            );
          })}
          {[0, 1].map((bi) => {
            const bx = ((localTime * (90 + bi * 40) + bi * 520 + (activeShot.index || 0) * 160) % (width + 300)) - 150;
            const by = 300 + bi * 130 + Math.sin(localTime * 3 + bi * 2) * 18;
            const flap = Math.sin(localTime * 14 + bi) * 7;
            return (
              <svg key={`amb-b-${bi}`} viewBox="0 0 40 20" style={{ position: 'absolute', left: bx, top: by, width: 44, height: 22 }}>
                <path d={`M2 12 Q 10 ${6 - flap} 20 12 Q 30 ${6 - flap} 38 12`} fill="none" stroke="#1E293B" strokeWidth="2.6" strokeLinecap="round" />
              </svg>
            );
          })}
        </div>
      ) : null}
      {hasHybridBackdrop && moodTintBg ? (
        <div style={{
          position: 'absolute',
          inset: 0,
          background: moodTintBg,
          pointerEvents: 'none',
          zIndex: 1
        }} />
      ) : null}
      <ThreeCanvas
        width={width}
        height={height}
        shadows
        dpr={1}
        camera={{ fov: 50, near: 0.1, far: 80, position: [0, 1.9, 5.6] }}
        style={{ position: 'absolute', inset: 0, zIndex: 2 }}
        gl={{
          alpha: hasHybridBackdrop,
          antialias: true,
          preserveDrawingBuffer: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.08
        }}
      >
        <CameraRig camSpec={activeCamSpec} localTime={activeSubShot ? subLocalTime : localTime} shotDur={activeSubShot ? subDur : shotDur} extraShake={effCameraShake} />
        {dynamicRoomLightOn ? (
          <pointLight position={[macroTargetPos[0] * 0.25, 3.25, 0.45]} color="#FEF3C7" intensity={3.4} distance={14} decay={1.2} />
        ) : null}
        <SocketRegistryProvider>
          <group>
            {hasHybridBackdrop ? (
              <group>
                {/* Studio 3-point lighting tuned for crisp Roblox 3D actors over rich diorama backdrops */}
                <hemisphereLight args={['#F0F9FF', '#475569', 1.15]} />
                <directionalLight
                  position={[3.8, 7.2, 5.8]}
                  intensity={1.75}
                  color={scene.cabinEmergencyRed ? '#FFE4E6' : '#FFFBEB'}
                  castShadow
                  shadow-mapSize={[1024, 1024]}
                  shadow-bias={-0.0005}
                />
                <directionalLight position={[-4.2, 3.8, -2.5]} intensity={0.78} color="#93C5FD" />
                {scene.cabinEmergencyRed ? (
                  <pointLight position={[0, 3.4, 1.2]} color="#EF4444" intensity={2.2 * (0.4 + Math.max(0, Math.sin(localTime * 8.4)) * 0.6)} distance={12} />
                ) : null}
                {/* Invisible shadow-catcher ground plane so actors feel physically planted on the backdrop floor */}
                <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.001, 0]} receiveShadow>
                  <planeGeometry args={[14, 14]} />
                  <shadowMaterial transparent opacity={0.34} color="#0F172A" />
                </mesh>
                {effects.dustMotes ? <DustMotes3D count={14} localTime={localTime} /> : null}
              </group>
            ) : isLakeShore ? (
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
                  envVariant={Number(scene.envVariant) || 0}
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

            {sceneProps
              .filter((prop) => {
                if (!prop) return false;
                if (hasHybridBackdrop && prop.surface === 'wall') {
                  const isMacroWall = Boolean(isMacroHandCut && macroTargetProp && prop === macroTargetProp);
                  if (!isMacroWall) return false;
                }
                return true;
              })
              .slice(0, 14)
              .map((prop, idx) => {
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
          weather={isEnclosedInterior ? '' : effWeather}
          mood={isEnclosedInterior ? 'bright_day' : (scene.mood || 'bright_day')}
          visualStyle={effVisualStyle}
          localTime={localTime}
          frame={localFrame}
          fps={fps}
        />
      </ThreeCanvas>

      {hasHybridBackdrop && scene.hybridNearUri ? (
        <img
          src={scene.hybridNearUri}
          alt="foreground"
          style={{
            position: 'absolute',
            left: -90,
            top: -20,
            width: width + 180,
            height: height + 40,
            objectFit: 'cover',
            transform: `translate(${nearShiftX.toFixed(1)}px, ${(Math.sin(localTime * 1.3) * 3).toFixed(1)}px) scale(${(1.05 * hbMirror).toFixed(3)}, 1.05)`,
            pointerEvents: 'none',
            zIndex: 4
          }}
        />
      ) : null}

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
      {/* Emergency Cabin Red Strobe Overlay */}
      {emergencyPulse > 0.01 ? (
        <div style={{
          position: 'absolute',
          inset: 0,
          background: 'radial-gradient(circle at 50% 18%, rgba(239,68,68,0.58) 0%, rgba(220,38,38,0.12) 60%, rgba(0,0,0,0) 100%)',
          opacity: emergencyPulse,
          pointerEvents: 'none',
          zIndex: 11
        }} />
      ) : null}
      {/* Comic Sweat Drops over panicked actors */}
      {sceneActors.filter((a) => a && a.sweatDrops).map((sa, sdi) => {
        const dropY = 1.98 - ((localTime * 1.45 + sdi * 0.35) % 0.42);
        const effCamTime = activeSubShot ? subLocalTime : localTime;
        const effCamDur = activeSubShot ? subDur : shotDur;
        const proj = projectWorldToScreen([Number(sa.x) + 0.32, dropY, Number(sa.z) + 0.1], activeCamSpec, effCamTime, effCamDur, width, height, effCameraShake);
        if (!proj.visible) return null;
        return (
          <svg
            key={`sw-${sdi}`}
            viewBox="0 0 28 38"
            style={{
              position: 'absolute',
              left: proj.x,
              top: proj.y,
              width: 30 * proj.scale,
              height: 40 * proj.scale,
              transform: 'translate(-50%, -50%)',
              pointerEvents: 'none',
              zIndex: 15,
              filter: 'drop-shadow(0 4px 8px rgba(15,23,42,0.35))'
            }}
          >
            <path d="M14 2 C22 14, 26 22, 26 27 A12 12 0 1 1 2 27 C2 22, 6 14, 14 2 Z" fill="#38BDF8" stroke="#0F172A" strokeWidth="3" />
            <ellipse cx="10" cy="24" rx="3" ry="6" fill="#E0F2FE" opacity="0.88" />
          </svg>
        );
      })}
      {/* Animated 30fps Insert Cutaway PiP (speaker_alarm / engine_stop / cockpit_captain / cauldron_baby_pot / lake_yogurt_pour) */}
      {activeCutaway ? (
        <HybridInsertCutawayOverlay cutaway={activeCutaway} localTime={localTime} localPct={cutawayLocalPct} />
      ) : null}
      <KaraokeCaptions shot={activeShot} localTime={localTime} lang={blueprint.lang || 'en'} />
      {blackFade > 0.01 ? (
        <div style={{ position: 'absolute', inset: 0, backgroundColor: '#05070D', opacity: blackFade * 0.55, pointerEvents: 'none', zIndex: 30 }} />
      ) : null}
    </AbsoluteFill>
  );
};
