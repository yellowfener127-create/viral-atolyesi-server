import React, { useMemo } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { ACCOUNT_MASCOTS } from '../Studio25DKit.jsx';
import { getPhoneNotificationTexture } from './Textures3D.js';
import { CustomBlueprintProp3D } from './Props3DLibrary.jsx';

function getSharedRoundedBox(w, h, d, r = 0.06, segs = 4) {
  return new RoundedBoxGeometry(w, h, d, segs, r);
}

const NEUTRAL_GUEST_CHAR = {
  skinColor: '#F3CFB6',
  hairStyle: 'short',
  hairColor: '#2B1F1B',
  headwear: 'none',
  headwearColor: '#E2E8F0',
  glasses: 'none',
  outfit: 'jacket',
  topColor: '#EA580C',
  innerColor: '#F8FAFC',
  bottomColor: '#1E293B',
  shoeColor: '#F8FAFC',
  accentColor: '#FACC15'
};

export const CHARACTER_VISUAL_STYLES = Object.freeze({
  roblox_toy: {
    id: 'roblox_toy',
    label: 'Roblox / Toy Blocky',
    headType: 'box',
    headScale: [1, 1, 1],
    torsoType: 'box',
    torsoScale: [1, 1, 1],
    materialType: 'standard',
    skinRoughness: 0.52,
    fabricRoughness: 0.58,
    metalness: 0.05,
    outline: false,
    steppedFps: 0
  },
  pixar_oval: {
    id: 'pixar_oval',
    label: 'Pixar Smooth Oval',
    headType: 'oval',
    headScale: [0.95, 1.09, 0.92],
    torsoType: 'lathe',
    torsoScale: [1.0, 1.02, 0.92],
    materialType: 'standard',
    skinRoughness: 0.44,
    fabricRoughness: 0.50,
    metalness: 0.04,
    outline: false,
    steppedFps: 0
  },
  clay_stopmotion: {
    id: 'clay_stopmotion',
    label: 'Clay Stop-Motion',
    headType: 'oval',
    headScale: [1.02, 1.02, 0.98],
    torsoType: 'capsule',
    torsoScale: [1.06, 1.0, 1.04],
    materialType: 'standard',
    skinRoughness: 0.92,
    fabricRoughness: 0.94,
    metalness: 0.0,
    outline: false,
    steppedFps: 2
  },
  toon_comic: {
    id: 'toon_comic',
    label: '3D Toon Comic (Cel-Shaded)',
    headType: 'oval',
    headScale: [0.98, 1.04, 0.95],
    torsoType: 'box',
    torsoScale: [1.0, 1.0, 0.98],
    materialType: 'toon',
    skinRoughness: 0.65,
    fabricRoughness: 0.65,
    metalness: 0.0,
    outline: true,
    steppedFps: 0
  },
  ceramic_diorama: {
    id: 'ceramic_diorama',
    label: 'Ceramic / Vinyl Diorama',
    headType: 'oval',
    headScale: [0.90, 1.06, 0.88],
    torsoType: 'capsule',
    torsoScale: [0.92, 1.02, 0.90],
    materialType: 'standard',
    skinRoughness: 0.20,
    fabricRoughness: 0.24,
    metalness: 0.14,
    outline: false,
    steppedFps: 0
  },
  sculpted_noir: {
    id: 'sculpted_noir',
    label: 'Sculpted Editorial Noir',
    headType: 'oval',
    headScale: [0.86, 1.13, 0.86],
    torsoType: 'lathe',
    torsoScale: [0.92, 1.08, 0.88],
    materialType: 'standard',
    skinRoughness: 0.36,
    fabricRoughness: 0.38,
    metalness: 0.16,
    outline: false,
    steppedFps: 0
  }
});

export function resolveVisualStyleForNiche(nicheId = '', accountKey = '') {
  const n = String(nicheId || '').trim().toLowerCase();
  const a = String(accountKey || '').trim().toUpperCase();
  if (n === 'jokes' || n === 'fikra' || a === 'FIKRA') return 'pixar_oval';
  if (n === 'myths' || n === 'history' || n === 'epoch' || n === 'logic' || a === 'EPOCH' || a === 'LOGIC') return 'clay_stopmotion';
  if (n === 'chaos' || n === 'signal' || a === 'CHAOS' || a === 'SIGNAL') return 'toon_comic';
  if (n === 'therapy' || n === 'bio' || n === 'science' || a === 'THERAPY' || a === 'BIO') return 'ceramic_diorama';
  if (n === 'chrono' || n === 'chorono' || n === 'neuro' || a === 'CHORONO' || a === 'CHRONO' || a === 'NEURO') return 'sculpted_noir';
  return 'roblox_toy';
}

const StyleSurfaceMaterial = ({ styleSpec, color, roughness, metalness = 0.04 }) => {
  if (styleSpec && styleSpec.materialType === 'toon') {
    return <meshToonMaterial color={color} />;
  }
  return <meshStandardMaterial color={color} roughness={roughness} metalness={metalness} />;
};

const HeldItem3D = ({ item = 'none', handSide = 'right', effPose = 'neutral', armPose = '', styleSpec, customBlueprints = {}, frame = 0, fps = 30 }) => {
  const key = String(item || 'none').trim().toLowerCase();
  if (!key || key === 'none') return null;
  const mx = handSide === 'left' ? -1 : 1;
  const isPouring = armPose === 'scoop_and_pour' || effPose === 'scoop_and_pour';
  const normKey = key.replace(/[^a-z0-9_]+/g, '_').replace(/^_+|_+$/g, '');
  const bpMap = customBlueprints && typeof customBlueprints === 'object' ? customBlueprints : {};
  switch (key) {
    case 'tea_glass':
      return (
        <group position={[0, -0.32, 0.09]} rotation={effPose === 'sip_tea' || armPose === 'drink_sip' ? [Math.PI, 0, 0] : [0, 0, 0]}>
          <mesh position={[0, -0.055, 0]} castShadow><cylinderGeometry args={[0.085, 0.055, 0.022, 16]} /><meshStandardMaterial color="#F8FAFC" roughness={0.22} /></mesh>
          <mesh position={[0, -0.015, 0]} castShadow><cylinderGeometry args={[0.036, 0.044, 0.065, 14]} /><meshStandardMaterial color="#991B1B" emissive="#B91C1C" emissiveIntensity={0.28} roughness={0.18} /></mesh>
          <mesh position={[0, 0.036, 0]} castShadow><cylinderGeometry args={[0.048, 0.036, 0.052, 14]} /><meshStandardMaterial color="#E0F2FE" transparent opacity={0.48} roughness={0.08} metalness={0.2} /></mesh>
          <mesh position={[0, 0.016, 0]}><cylinderGeometry args={[0.042, 0.035, 0.025, 14]} /><meshStandardMaterial color="#DC2626" transparent opacity={0.78} roughness={0.12} /></mesh>
          <mesh position={[0.055 * mx, -0.035, 0.025]} rotation={[0.2, 0, -0.35 * mx]}><boxGeometry args={[0.01, 0.075, 0.008]} /><meshStandardMaterial color="#CBD5E1" metalness={0.9} roughness={0.18} /></mesh>
        </group>
      );
    case 'mug':
      return (
        <group position={[0, -0.31, 0.09]}>
          <mesh castShadow><cylinderGeometry args={[0.062, 0.056, 0.12, 14]} /><meshStandardMaterial color="#F8FAFC" roughness={0.28} /></mesh>
          <mesh position={[0.064 * mx, 0, 0]} rotation={[0, 0, Math.PI / 2]}><torusGeometry args={[0.034, 0.011, 8, 14, Math.PI]} /><meshStandardMaterial color="#F8FAFC" roughness={0.28} /></mesh>
          <mesh position={[0, 0.056, 0]}><cylinderGeometry args={[0.052, 0.052, 0.012, 14]} /><meshStandardMaterial color="#3B1D0A" roughness={0.22} /></mesh>
        </group>
      );
    case 'broom':
      return (
        <group position={[0, -0.30, 0.12]} rotation={[0.45, 0, 0]}>
          <mesh position={[0, -0.10, 0]} castShadow><cylinderGeometry args={[0.02, 0.02, 0.92, 8]} /><meshStandardMaterial color="#92400E" roughness={0.78} /></mesh>
          <mesh position={[0, -0.58, 0]} castShadow><cylinderGeometry args={[0.06, 0.14, 0.24, 12]} /><meshStandardMaterial color="#D97706" roughness={0.9} /></mesh>
          <mesh position={[0, -0.46, 0]}><cylinderGeometry args={[0.058, 0.062, 0.04, 12]} /><meshStandardMaterial color="#B91C1C" roughness={0.65} /></mesh>
        </group>
      );
    case 'gavel':
      return (
        <group position={[0, -0.32, 0.13]} rotation={[1.22, 0, 0]}>
          <mesh castShadow><cylinderGeometry args={[0.018, 0.02, 0.40, 8]} /><meshStandardMaterial color="#78350F" roughness={0.68} /></mesh>
          <mesh position={[0, -0.18, 0]} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.055, 0.055, 0.19, 12]} /><meshStandardMaterial color="#451A03" roughness={0.55} /></mesh>
          <mesh position={[0.095, -0.18, 0]} rotation={[0, 0, Math.PI / 2]}><torusGeometry args={[0.054, 0.008, 6, 14]} /><meshStandardMaterial color="#FACC15" metalness={0.85} roughness={0.22} /></mesh>
        </group>
      );
    case 'stethoscope':
      return (
        <group position={[0, -0.30, 0.10]}>
          <mesh rotation={[0.4, 0, 0]}><torusGeometry args={[0.095, 0.014, 8, 18, Math.PI * 1.4]} /><meshStandardMaterial color="#0F172A" roughness={0.45} /></mesh>
          <mesh position={[0, -0.10, 0.04]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.045, 0.045, 0.024, 14]} /><meshStandardMaterial color="#CBD5E1" metalness={0.9} roughness={0.18} /></mesh>
        </group>
      );
    case 'tray':
      return (
        <group position={[0, -0.26, 0.20]}>
          <mesh castShadow><cylinderGeometry args={[0.20, 0.18, 0.022, 20]} /><meshStandardMaterial color="#CBD5E1" metalness={0.88} roughness={0.18} /></mesh>
          <mesh position={[0.04, 0.065, -0.02]} castShadow><cylinderGeometry args={[0.045, 0.036, 0.11, 12]} /><meshStandardMaterial color="#E0F2FE" transparent opacity={0.62} roughness={0.1} /></mesh>
        </group>
      );
    case 'newspaper':
      return (
        <group position={[0, -0.32, 0.14]} rotation={[0.38, 0, -0.12 * mx]}>
          <mesh castShadow><boxGeometry args={[0.28, 0.34, 0.024]} /><meshStandardMaterial color="#F5F0E1" roughness={0.85} /></mesh>
          <mesh position={[0, 0.11, 0.014]}><boxGeometry args={[0.22, 0.042, 0.008]} /><meshStandardMaterial color="#1E293B" /></mesh>
          <mesh position={[-0.05, 0.0, 0.014]}><boxGeometry args={[0.10, 0.12, 0.008]} /><meshStandardMaterial color="#64748B" /></mesh>
          <mesh position={[0.06, 0.02, 0.014]}><boxGeometry args={[0.08, 0.018, 0.008]} /><meshStandardMaterial color="#334155" /></mesh>
          <mesh position={[0.06, -0.03, 0.014]}><boxGeometry args={[0.08, 0.018, 0.008]} /><meshStandardMaterial color="#334155" /></mesh>
        </group>
      );
    case 'briefcase':
      return (
        <group position={[0, -0.40, 0.04]} rotation={[0, Math.PI / 2, 0]}>
          <mesh castShadow><boxGeometry args={[0.38, 0.28, 0.11]} /><meshStandardMaterial color="#1E293B" roughness={0.35} /></mesh>
          <mesh position={[0, 0.16, 0]}><torusGeometry args={[0.07, 0.016, 6, 14, Math.PI]} /><meshStandardMaterial color="#CBD5E1" metalness={0.8} roughness={0.2} /></mesh>
        </group>
      );
    case 'paper':
      return (
        <mesh position={[0, -0.32, 0.12]} rotation={[0.35, 0, 0]} castShadow>
          <boxGeometry args={[0.24, 0.30, 0.02]} /><meshStandardMaterial color="#FFFBEB" roughness={0.7} />
        </mesh>
      );
    case 'book':
      return (
        <group position={[0, -0.32, 0.14]} rotation={[0.45, 0, 0]}>
          <mesh castShadow><boxGeometry args={[0.24, 0.30, 0.06]} /><meshStandardMaterial color="#1E3A8A" roughness={0.62} /></mesh>
          <mesh position={[0, 0, 0.025]}><boxGeometry args={[0.21, 0.27, 0.03]} /><meshStandardMaterial color="#FFFBEB" roughness={0.8} /></mesh>
        </group>
      );
    case 'pen':
      return (
        <mesh position={[0, -0.30, 0.10]} rotation={[1.2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.012, 0.008, 0.22, 8]} /><meshStandardMaterial color="#0F172A" metalness={0.55} roughness={0.25} />
        </mesh>
      );
    case 'ladle':
    case 'spoon':
      return (
        <group position={[0, -0.32, 0.16]} rotation={[isPouring ? 1.85 : 1.45, 0, 0]}>
          <mesh castShadow><cylinderGeometry args={[0.018, 0.018, key === 'spoon' ? 0.36 : 0.48, 8]} /><meshStandardMaterial color="#92400E" roughness={0.72} /></mesh>
          <mesh position={[0, key === 'spoon' ? -0.18 : -0.26, 0.02]} castShadow><sphereGeometry args={[key === 'spoon' ? 0.048 : 0.068, 12, 10]} /><meshStandardMaterial color="#78350F" roughness={0.68} /></mesh>
          <mesh position={[0, key === 'spoon' ? -0.16 : -0.24, 0.045]} scale={[0.92, 0.55, 0.92]}>
            <sphereGeometry args={[key === 'spoon' ? 0.044 : 0.062, 10, 8]} />
            <meshStandardMaterial color="#FFFDF7" emissive="#FEFCE8" emissiveIntensity={0.22} roughness={0.18} />
          </mesh>
        </group>
      );
    case 'yogurt_bowl':
    case 'bowl':
      return (
        <group position={[0.04 * -mx, -0.30, 0.14]} rotation={[1.82, 0, 0]}>
          <mesh castShadow receiveShadow>
            <cylinderGeometry args={[0.165, 0.115, 0.135, 18]} />
            <StyleSurfaceMaterial styleSpec={styleSpec} color="#B45309" roughness={0.68} metalness={0.04} />
          </mesh>
          <mesh position={[0, 0.068, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.162, 0.018, 8, 22]} />
            <StyleSurfaceMaterial styleSpec={styleSpec} color="#92400E" roughness={0.62} metalness={0.04} />
          </mesh>
          <mesh position={[0, 0.064, 0]} scale={[1, 0.34, 1]}>
            <sphereGeometry args={[0.148, 18, 12]} />
            <meshStandardMaterial color="#FFFDF7" roughness={0.18} />
          </mesh>
        </group>
      );
    case 'cup':
      return (
        <mesh position={[0, -0.30, 0.08]} castShadow>
          <cylinderGeometry args={[0.065, 0.055, 0.13, 12]} /><meshStandardMaterial color="#F8FAFC" roughness={0.35} />
        </mesh>
      );
    case 'bottle':
      return (
        <group position={[0, -0.30, 0.09]}>
          <mesh castShadow><cylinderGeometry args={[0.045, 0.05, 0.18, 12]} /><meshStandardMaterial color="#0EA5E9" transparent opacity={0.78} roughness={0.12} /></mesh>
          <mesh position={[0, 0.11, 0]}><cylinderGeometry args={[0.02, 0.036, 0.07, 10]} /><meshStandardMaterial color="#0284C7" roughness={0.16} /></mesh>
        </group>
      );
    case 'key':
      return (
        <group position={[0, -0.30, 0.10]} rotation={[0.4, 0, 0]}>
          <mesh><torusGeometry args={[0.04, 0.01, 6, 14]} /><meshStandardMaterial color="#FACC15" metalness={0.9} roughness={0.2} /></mesh>
          <mesh position={[0, -0.09, 0]}><boxGeometry args={[0.018, 0.12, 0.012]} /><meshStandardMaterial color="#FACC15" metalness={0.9} roughness={0.2} /></mesh>
        </group>
      );
    case 'flower':
      return (
        <group position={[0, -0.28, 0.10]}>
          <mesh position={[0, -0.08, 0]}><cylinderGeometry args={[0.01, 0.01, 0.24, 6]} /><meshStandardMaterial color="#16A34A" roughness={0.75} /></mesh>
          <mesh position={[0, 0.05, 0]}><sphereGeometry args={[0.055, 10, 10]} /><meshStandardMaterial color="#F43F5E" roughness={0.5} /></mesh>
        </group>
      );
    case 'apple':
      return (
        <mesh position={[0, -0.30, 0.09]} castShadow>
          <sphereGeometry args={[0.068, 12, 12]} /><meshStandardMaterial color="#DC2626" roughness={0.32} />
        </mesh>
      );
    case 'ring_box':
      return (
        <mesh position={[0, -0.30, 0.12]} castShadow>
          <boxGeometry args={[0.11, 0.08, 0.11]} /><meshStandardMaterial color="#9F1239" roughness={0.55} />
        </mesh>
      );
    case 'megaphone':
      return (
        <group position={[0, -0.30, 0.18]} rotation={[Math.PI / 2, 0, 0]}>
          <mesh castShadow><coneGeometry args={[0.12, 0.28, 14]} /><meshStandardMaterial color="#EF4444" roughness={0.38} /></mesh>
        </group>
      );
    case 'lantern':
      return (
        <group position={[0, -0.36, 0.06]}>
          <mesh castShadow><cylinderGeometry args={[0.07, 0.07, 0.16, 10]} /><meshStandardMaterial color="#FACC15" emissive="#F59E0B" emissiveIntensity={1.6} /></mesh>
          <pointLight color="#FDE047" intensity={1.2} distance={3.2} />
        </group>
      );
    case 'bag':
      return (
        <mesh position={[0, -0.38, 0.02]} castShadow>
          <boxGeometry args={[0.24, 0.30, 0.16]} /><meshStandardMaterial color="#D97706" roughness={0.8} />
        </mesh>
      );
    case 'hammer':
      return (
        <group position={[0, -0.32, 0.14]} rotation={[1.25, 0, 0]}>
          <mesh castShadow><cylinderGeometry args={[0.024, 0.026, 0.48, 8]} /><meshStandardMaterial color="#78350F" roughness={0.8} /></mesh>
          <mesh position={[0, -0.22, 0]} castShadow><boxGeometry args={[0.18, 0.11, 0.12]} /><meshStandardMaterial color="#334155" metalness={0.82} roughness={0.32} /></mesh>
        </group>
      );
    case 'trowel':
      return (
        <group position={[0, -0.30, 0.14]} rotation={[1.15, 0, 0]}>
          <mesh castShadow><cylinderGeometry args={[0.018, 0.02, 0.24, 8]} /><meshStandardMaterial color="#92400E" roughness={0.75} /></mesh>
          <mesh position={[0, -0.20, 0]} rotation={[0, 0, Math.PI]} castShadow><coneGeometry args={[0.065, 0.20, 4]} /><meshStandardMaterial color="#CBD5E1" metalness={0.8} roughness={0.25} /></mesh>
        </group>
      );
    case 'sword':
      return (
        <group position={[0, -0.30, 0.16]} rotation={[1.2, 0, 0]}>
          <mesh castShadow><cylinderGeometry args={[0.022, 0.022, 0.22, 8]} /><meshStandardMaterial color="#78350F" roughness={0.8} /></mesh>
          <mesh position={[0, -0.10, 0]} castShadow><boxGeometry args={[0.24, 0.04, 0.05]} /><meshStandardMaterial color="#FACC15" metalness={0.85} roughness={0.22} /></mesh>
          <mesh position={[0, -0.44, 0]} castShadow><boxGeometry args={[0.06, 0.64, 0.022]} /><meshStandardMaterial color="#E2E8F0" metalness={0.92} roughness={0.16} /></mesh>
        </group>
      );
    case 'shield':
      return (
        <group position={[0.08 * mx, -0.22, 0.12]} rotation={[0, Math.PI / 2, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.28, 0.28, 0.05, 18]} /><meshStandardMaterial color="#92400E" roughness={0.78} /></mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.275, 0.025, 8, 22]} /><meshStandardMaterial color="#94A3B8" metalness={0.82} roughness={0.25} /></mesh>
          <mesh position={[0, 0, 0.035]}><sphereGeometry args={[0.075, 12, 10]} /><meshStandardMaterial color="#CBD5E1" metalness={0.88} roughness={0.2} /></mesh>
        </group>
      );
    default: {
      const customSpec = bpMap[key] || bpMap[normKey] || null;
      if (customSpec && Array.isArray(customSpec.parts) && customSpec.parts.length) {
        return (
          <group position={[0, -0.30, 0.12]} rotation={[0.35, 0, 0]}>
            <CustomBlueprintProp3D spec={customSpec} position={[0, 0, 0]} placement="tabletop" scale={0.42} frame={frame} fps={fps} />
          </group>
        );
      }
      // Sculpted fallback so NO scripted custom hand item is ever invisible!
      return (
        <group position={[0, -0.30, 0.11]} rotation={[0.35, 0, 0]}>
          <mesh position={[0, -0.04, 0]} castShadow><cylinderGeometry args={[0.042, 0.036, 0.11, 12]} /><meshStandardMaterial color="#94A3B8" roughness={0.35} metalness={0.5} /></mesh>
          <mesh position={[0, 0.03, 0]} castShadow><sphereGeometry args={[0.052, 12, 10]} /><meshStandardMaterial color="#38BDF8" roughness={0.28} metalness={0.25} /></mesh>
        </group>
      );
    }
  }
};

function computeSingleArmOverride(armPose, side, t) {
  const p = String(armPose || '').trim().toLowerCase();
  if (!p) return null;
  switch (p) {
    case 'hold_bowl_front':
      return [-0.95, side * -0.30, -0.92];
    case 'scoop_and_pour': {
      const cyc = (t * 0.85) % 1;
      if (cyc < 0.35) return [-1.02, side * -0.40, -1.02];
      if (cyc < 0.70) return [-1.36, side * 0.08, -0.42];
      return [-1.18, side * 0.10, -0.24];
    }
    case 'stir_circle':
      return [-1.06 + Math.sin(t * 6.0) * 0.14, side * -0.18 + Math.cos(t * 6.0) * 0.14, -0.60];
    case 'arm_on_neighbor_outward':
    case 'arm_on_shoulder':
    case 'arm_on_neighbor_left':
    case 'arm_on_neighbor_right':
      return [-0.26, side * 1.24, -0.34];
    case 'point_target':
      return [-1.42 + Math.sin(t * 4) * 0.05, side * -0.16, -0.20];
    case 'hand_over':
      return [-1.25, side * -0.14, -0.28];
    case 'raise_high':
      return [-2.42 + Math.sin(t * 5) * 0.08, side * 0.25, -0.22];
    case 'rest_on_hip':
      return [-0.22, side * 0.58, -1.18];
    case 'cover_mouth':
      return [-1.52, side * -0.34, -1.52];
    case 'facepalm':
      return [-2.32, side * -0.44, -0.45];
    case 'drink_sip':
      return [-1.48 + Math.sin(t * 2.5) * 0.08, side * -0.22, -1.32];
    case 'slam_down':
      return [-1.35 + Math.abs(Math.sin(t * 6)) * 0.65, side * 0.14, -0.45];
    case 'wave':
      return [-2.25, side * (0.48 + Math.sin(t * 8) * 0.22), -0.42];
    case 'write_note':
      return [-1.08 + Math.sin(t * 9) * 0.08, side * -0.26, -1.02];
    case 'pat_back':
      return [-0.36 + Math.sin(t * 7) * 0.12, side * 1.12, -0.48];
    case 'relaxed_down':
      return [0.06, side * 0.14, -0.18];
    default:
      return null;
  }
}

/**
 * 3D Stilize Semi-Realistik Karakter Rig'i — 6 görsel tarz (roblox_toy, pixar_oval,
 * clay_stopmotion, toon_comic, ceramic_diorama, sculpted_noir) + ortak evrensel animasyon motoru.
 * Ayak tabanı y = 0 hizasındadır (~2.15 birim boy). Tüm hareketler `frame` ve `fps` üzerinden deterministiktir.
 */
export const StylizedCharacter3D = ({
  accountKey = 'SIGNAL',
  isHost,
  character = null,
  visualStyle = null,
  skinColor: flatSkinColor,
  outfit: flatOutfit,
  topColor: flatTopColor,
  innerColor: flatInnerColor,
  bottomColor: flatBottomColor,
  shoeColor: flatShoeColor,
  accentColor: flatAccentColor,
  headwear: flatHeadwear,
  headwearColor: flatHeadwearColor,
  hairStyle: flatHairStyle,
  hairColor: flatHairColor,
  facialHair: flatFacialHair,
  glasses: flatGlasses,
  build: flatBuild,
  position = [0, 0, 0],
  moveTo = null,
  moveWindow = [0, 0.55],
  rotationY = 0,
  rotation = null,
  toRotationY = null,
  headTurnY = 0,
  headTiltX: extHeadTiltX = 0,
  scale = 1,
  frame = 0,
  fps = 30,
  durationFrames = 90,
  pose = 'neutral',
  expression = 'neutral',
  talking = false,
  walk = false,
  heldItem = 'none',
  leftHandItem = 'none',
  rightHandItem = null,
  leftArmPose = '',
  rightArmPose = '',
  ageRole = null,
  phoneText = '',
  phoneBadge = '',
  phoneTheme = 'generic',
  phoneSubtitle = '',
  phoneTime = '09:41',
  actionBeats = [],
  species = null,
  accessories = null,
  customBlueprints = {},
  torsoLean = 0,
  torsoLeanSide = 0,
  blinkAtPct = null,
  wink = 'none',
  winkAtPct = null,
  eyebrowLift = 0,
  lookOffset = [0, 0],
  coverMimic = '',
  headRollZ = 0,
  reachTargetLocal = null,
  reachWeight = 0,
  reachHand = 'right'
}) => {
  const flatCharOverrides = {};
  if (flatSkinColor != null) flatCharOverrides.skinColor = flatSkinColor;
  if (flatOutfit != null) flatCharOverrides.outfit = flatOutfit;
  if (flatTopColor != null) flatCharOverrides.topColor = flatTopColor;
  if (flatInnerColor != null) flatCharOverrides.innerColor = flatInnerColor;
  if (flatBottomColor != null) flatCharOverrides.bottomColor = flatBottomColor;
  if (flatShoeColor != null) flatCharOverrides.shoeColor = flatShoeColor;
  if (flatAccentColor != null) flatCharOverrides.accentColor = flatAccentColor;
  if (flatHeadwear != null) flatCharOverrides.headwear = flatHeadwear;
  if (flatHeadwearColor != null) flatCharOverrides.headwearColor = flatHeadwearColor;
  if (flatHairStyle != null) flatCharOverrides.hairStyle = flatHairStyle;
  if (flatHairColor != null) flatCharOverrides.hairColor = flatHairColor;
  if (flatFacialHair != null) flatCharOverrides.facialHair = flatFacialHair;
  if (flatGlasses != null) flatCharOverrides.glasses = flatGlasses;
  if (flatBuild != null) flatCharOverrides.build = flatBuild;

  const hasCustomOverride = (character && typeof character === 'object') || Object.keys(flatCharOverrides).length > 0;
  const resolvedIsHost = isHost === true ? true : (isHost === false || hasCustomOverride ? false : true);
  const baseSpec = resolvedIsHost
    ? (ACCOUNT_MASCOTS[String(accountKey || 'EPOCH').toUpperCase()] || ACCOUNT_MASCOTS.EPOCH)
    : NEUTRAL_GUEST_CHAR;
  const mergedSpec = { ...baseSpec, ...flatCharOverrides, ...(character && typeof character === 'object' ? character : {}) };
  const OUTFIT_ALIASES = {
    robe: 'scholar_robe', caftan: 'scholar_robe', kaftan: 'scholar_robe', villager_robe: 'scholar_robe',
    villager_tunic: 'vest', peasant_tunic: 'vest', tunic: 'vest', waistcoat: 'vest',
    villager_dress: 'dress', peasant_dress: 'dress', gown: 'dress', skirt: 'dress',
    coat: 'jacket', overcoat: 'jacket', blazer: 'jacket', doctor_coat: 'lab_coat'
  };
  const FACIAL_ALIASES = { handlebar_mustache: 'curled_mustache', thick_mustache: 'curled_mustache', beard: 'full_beard', white_beard: 'full_beard' };
  const HEADWEAR_ALIASES = {
    simple_cap: 'cap', peasant_cap: 'beanie', felt_cap: 'beanie', wool_cap: 'beanie',
    knit_cap: 'beanie', skullcap: 'beanie', turban_white: 'turban', scarf: 'headscarf', veil: 'headscarf'
  };
  const POSE_ALIASES = {
    kneeling: 'kneel_dig', kneel: 'kneel_dig', kneeling_by_water: 'kneel_dig',
    idle: 'neutral', standing: 'neutral', stand: 'neutral',
    curious: 'thinking', stroking_beard: 'thinking',
    active: 'stir_pot', stirring: 'stir_pot', stir: 'stir_pot', pouring: 'stir_pot',
    laughing: 'point_laugh', laugh: 'point_laugh', rolling_on_floor: 'laugh_doubled_over',
    belly_laugh: 'laugh_doubled_over', rofl: 'laugh_doubled_over', hysterical_laugh: 'laugh_doubled_over',
    kahkaha: 'laugh_doubled_over', yerlere_yat: 'laugh_doubled_over',
    squat: 'crouch', duck: 'crouch', crouching: 'crouch', 'çömel': 'crouch', 'çömelme': 'crouch',
    double_wave: 'wave_both', el_salla_iki: 'wave_both', el_salla: 'wave', selam: 'wave',
    cold: 'shiver_cold', freezing: 'shiver_cold', 'üşüme': 'shiver_cold',
    block_rain: 'shield_rain', shield_eyes: 'shield_rain', 'yağmur_korun': 'shield_rain',
    otur: 'sit', oturma: 'sit',
    shrugging: 'shrug_confused', shrug: 'shrug_confused',
    cheering: 'cheer', triumph: 'cheer',
    pointing: 'point_target', pointing_up: 'point_up',
    explaining: 'explain',
    shocked: 'shock',
    hands_on_head: 'facepalm',
    shouting: 'argue_gesture',
    holding_item: 'hold_object'
  };
  const EXPRESSION_ALIASES = {
    smiling: 'happy', smile: 'happy', joy: 'happy', joyful: 'happy', cheerful: 'happy',
    laughing: 'happy', amused: 'happy', grinning: 'happy', excited: 'happy', delighted: 'happy',
    wise: 'curious', thoughtful: 'curious', focused: 'curious',
    surprised: 'shocked', shocked: 'shocked', amazed: 'shocked', stunned: 'shocked', disbelief: 'shocked', astonished: 'shocked',
    furious: 'angry', mad: 'angry', frustrated: 'angry', annoyed: 'angry',
    confused: 'worried', sad: 'worried', scared: 'worried', anxious: 'worried', nervous: 'worried'
  };
  const normOutfit = OUTFIT_ALIASES[String(mergedSpec.outfit || '').toLowerCase()] || mergedSpec.outfit;
  const normFacial = FACIAL_ALIASES[String(mergedSpec.facialHair || '').toLowerCase()] || mergedSpec.facialHair;
  const normHeadwear = HEADWEAR_ALIASES[String(mergedSpec.headwear || '').toLowerCase()] || mergedSpec.headwear;
  const spec = {
    ...mergedSpec,
    outfit: normOutfit,
    facialHair: normFacial,
    headwear: normHeadwear,
    ...(normHeadwear === 'turban' && !mergedSpec.headwearColor ? { headwearColor: '#F8FAFC' } : {})
  };
  const baseRotationY = (rotationY === 0 && Array.isArray(rotation) && Number.isFinite(Number(rotation[1])))
    ? Number(rotation[1])
    : rotationY;
  const normalizedPose = POSE_ALIASES[String(pose || '').toLowerCase()] || pose;
  const effectiveAgeRole = ageRole || spec.ageRole || 'adult';
  const effectiveSpecies = String(species || spec.species || 'human').toLowerCase();
  const rawAcc = accessories || spec.accessories || {};
  const accMap = Array.isArray(rawAcc)
    ? rawAcc.reduce((m, k) => { m[String(k || '').trim()] = true; return m; }, {})
    : (rawAcc && typeof rawAcc === 'object' ? rawAcc : {});
  const isAlien = effectiveSpecies === 'alien';
  const isRobot = effectiveSpecies === 'robot';
  const glowColor = spec.glowColor || (isAlien ? '#5EEAD4' : '#38BDF8');
  const eyeIrisColor = spec.eyeColor || (isAlien ? '#0F172A' : (isRobot ? '#38BDF8' : '#111827'));
  const lookX = Array.isArray(lookOffset) ? Math.max(-0.028, Math.min(0.028, Number(lookOffset[0]) || 0)) : 0;
  const lookY = Array.isArray(lookOffset) ? Math.max(-0.022, Math.min(0.022, Number(lookOffset[1]) || 0)) : 0;

  const resolvedStyleId = String(
    visualStyle || spec.visualStyle || 'roblox_toy'
  ).trim().toLowerCase();
  const styleSpec = CHARACTER_VISUAL_STYLES[resolvedStyleId] || CHARACTER_VISUAL_STYLES.roblox_toy;
  const rawFrame = Math.max(0, Number(frame) || 0);
  const f = styleSpec.steppedFps > 1 ? Math.floor(rawFrame / styleSpec.steppedFps) * styleSpec.steppedFps : rawFrame;
  const durF = Math.max(15, Number(durationFrames) || 90);
  const t = f / Math.max(1, Number(fps) || 30);

  // Yol üzerinde yürüme enterpolasyonu (moveTo varsa moveWindow içinde kayar)
  const prog = f / durF;
  const mw0 = Array.isArray(moveWindow) ? Math.max(0, Math.min(0.95, Number(moveWindow[0]) || 0)) : 0;
  const mw1 = Array.isArray(moveWindow) ? Math.max(mw0 + 0.05, Math.min(1, Number(moveWindow[1]) || 0.55)) : 0.55;
  const hasMove = Array.isArray(moveTo) && moveTo.length >= 3;
  const rawMoveT = hasMove ? Math.max(0, Math.min(1, (prog - mw0) / (mw1 - mw0))) : 0;
  const smoothMoveT = rawMoveT < 0.5
    ? 4 * rawMoveT * rawMoveT * rawMoveT
    : 1 - Math.pow(-2 * rawMoveT + 2, 3) / 2;
  const isMovingNow = hasMove && smoothMoveT > 0.01 && smoothMoveT < 0.99;
  const effPos = hasMove
    ? [
        (Number(position[0]) || 0) + ((Number(moveTo[0]) || 0) - (Number(position[0]) || 0)) * smoothMoveT,
        (Number(position[1]) || 0) + ((Number(moveTo[1]) || 0) - (Number(position[1]) || 0)) * smoothMoveT,
        (Number(position[2]) || 0) + ((Number(moveTo[2]) || 0) - (Number(position[2]) || 0)) * smoothMoveT
      ]
    : position;
  const effRotY = (hasMove && toRotationY != null && Number.isFinite(Number(toRotationY)))
    ? (Number(baseRotationY) + (Number(toRotationY) - Number(baseRotationY)) * smoothMoveT)
    : baseRotationY;

  const effScale = Number(scale || 1) * (effectiveAgeRole === 'child' ? 0.78 : 1);
  const breath = Math.sin(t * 2.8) * 0.015;
  const headIdle = Math.sin(t * 1.9) * 0.03;

  // Intra-scene actionBeats resolver (her cümlede farklı el/kol/yüz/eşya koordinasyonu!)
  const sortedBeats = Array.isArray(actionBeats) && actionBeats.length
    ? [...actionBeats]
      .filter((b) => b && typeof b === 'object')
      .map((b) => ({ ...b, startPct: Math.max(0, Math.min(0.98, Number(b.startPct) || 0)) }))
      .sort((a, b) => a.startPct - b.startPct)
    : [];
  let activeBeat = null;
  let prevBeat = null;
  let beatBlend = 1;
  if (sortedBeats.length) {
    let activeIdx = -1;
    for (let i = 0; i < sortedBeats.length; i++) {
      if (prog >= sortedBeats[i].startPct) activeIdx = i;
    }
    if (activeIdx >= 0) {
      activeBeat = sortedBeats[activeIdx];
      prevBeat = activeIdx > 0 ? sortedBeats[activeIdx - 1] : null;
      const transDurPct = Math.min(0.14, 0.24 / Math.max(0.5, durF / Math.max(1, Number(fps) || 30)));
      const localBeatU = (prog - activeBeat.startPct) / Math.max(0.01, transDurPct);
      beatBlend = Math.max(0, Math.min(1, localBeatU));
      beatBlend = beatBlend < 0.5 ? 2 * beatBlend * beatBlend : 1 - Math.pow(-2 * beatBlend + 2, 2) / 2;
    }
  }

  const rawEffPose = (activeBeat && activeBeat.pose) ? String(activeBeat.pose) : normalizedPose;
  const rawPrevPose = (prevBeat && prevBeat.pose) ? String(prevBeat.pose) : normalizedPose;
  const effPose = POSE_ALIASES[String(rawEffPose || '').toLowerCase()] || rawEffPose;
  const prevPose = POSE_ALIASES[String(rawPrevPose || '').toLowerCase()] || rawPrevPose;
  const rawEffExpr = (activeBeat && activeBeat.expression) ? String(activeBeat.expression) : expression;
  const effExpression = EXPRESSION_ALIASES[String(rawEffExpr || '').toLowerCase()] || rawEffExpr;
  const effHeldProp = (activeBeat && activeBeat.heldItem != null) ? String(activeBeat.heldItem) : heldItem;
  const effLeftHeld = (activeBeat && activeBeat.leftHandItem != null) ? String(activeBeat.leftHandItem) : (leftHandItem || 'none');
  const effRightHeld = (activeBeat && activeBeat.rightHandItem != null)
    ? String(activeBeat.rightHandItem)
    : (rightHandItem != null ? String(rightHandItem) : effHeldProp);
  const effLeftArmPose = (activeBeat && activeBeat.leftArmPose != null) ? String(activeBeat.leftArmPose) : (leftArmPose || '');
  const effRightArmPose = (activeBeat && activeBeat.rightArmPose != null) ? String(activeBeat.rightArmPose) : (rightArmPose || '');
  const effTalking = (activeBeat && typeof activeBeat.talking === 'boolean') ? activeBeat.talking : talking;
  const effPhoneText = (activeBeat && activeBeat.phoneText != null && activeBeat.phoneText !== '') ? String(activeBeat.phoneText) : phoneText;
  const effPhoneTheme = (activeBeat && activeBeat.phoneTheme) ? String(activeBeat.phoneTheme) : phoneTheme;
  const effRotYRaw = (activeBeat && activeBeat.rotationY != null && Number.isFinite(Number(activeBeat.rotationY))) ? Number(activeBeat.rotationY) : effRotY;
  const prevRotYRaw = (prevBeat && prevBeat.rotationY != null && Number.isFinite(Number(prevBeat.rotationY))) ? Number(prevBeat.rotationY) : effRotY;
  const finalRotY = activeBeat && prevBeat ? (prevRotYRaw + (effRotYRaw - prevRotYRaw) * beatBlend) : effRotYRaw;
  const effHeadTurnRaw = (activeBeat && activeBeat.headTurnY != null && Number.isFinite(Number(activeBeat.headTurnY))) ? Number(activeBeat.headTurnY) : headTurnY;
  const prevHeadTurnRaw = (prevBeat && prevBeat.headTurnY != null && Number.isFinite(Number(prevBeat.headTurnY))) ? Number(prevBeat.headTurnY) : headTurnY;
  const finalHeadTurnY = activeBeat && prevBeat ? (prevHeadTurnRaw + (effHeadTurnRaw - prevHeadTurnRaw) * beatBlend) : effHeadTurnRaw;
  const finalExtHeadTiltX = (activeBeat && activeBeat.headTiltX != null && Number.isFinite(Number(activeBeat.headTiltX))) ? Number(activeBeat.headTiltX) : (Number(extHeadTiltX) || 0);
  const effLook = (activeBeat && Array.isArray(activeBeat.lookOffset) && activeBeat.lookOffset.length >= 2) ? activeBeat.lookOffset : [lookX, lookY];

  // Per-character deterministic blink phase offset so characters NEVER blink in robotic unison!
  const blinkKey = `${spec.skinColor || ''}|${spec.topColor || ''}|${spec.outfit || ''}|${spec.hairStyle || ''}|${Math.round((Number(position[0]) || 0) * 10)}`;
  let blinkSeed = 0;
  for (let bi = 0; bi < blinkKey.length; bi++) {
    blinkSeed = ((blinkSeed * 31) + blinkKey.charCodeAt(bi)) % 108;
  }
  const isFullLaughPose = effPose === 'laugh_doubled_over' || effPose === 'point_laugh' || effPose === 'laugh_sit';
  const blinkMod = ((f + blinkSeed) % 112);
  const scriptedBlink = (Array.isArray(blinkAtPct) && blinkAtPct.some((bp) => Math.abs(prog - Number(bp)) <= 0.038))
    || Boolean(activeBeat && activeBeat.blink && Math.abs(prog - Number(activeBeat.startPct || 0)) <= 0.06);
  const isBlinking = blinkMod >= 109 || scriptedBlink;
  const effWink = String((activeBeat && activeBeat.wink) || wink || 'none').toLowerCase();
  const winkWindowActive = (effWink === 'left' || effWink === 'right')
    && (!Array.isArray(winkAtPct) || winkAtPct.length < 2 || (prog >= Number(winkAtPct[0]) && prog <= Number(winkAtPct[1])));
  const baseEyeScaleY = isBlinking ? 0.08 : (effExpression === 'shocked' ? 1.24 : (effExpression === 'worried' ? 1.16 : (isFullLaughPose ? 0.88 : 1.0)));
  const leftEyeScaleY = (winkWindowActive && effWink === 'left') ? 0.08 : baseEyeScaleY;
  const rightEyeScaleY = (winkWindowActive && effWink === 'right') ? 0.08 : baseEyeScaleY;
  const eyeScaleY = baseEyeScaleY;
  const effTorsoLeanRaw = (activeBeat && activeBeat.torsoLean != null && Number.isFinite(Number(activeBeat.torsoLean))) ? Number(activeBeat.torsoLean) : (Number(torsoLean) || 0);
  const prevTorsoLeanRaw = (prevBeat && prevBeat.torsoLean != null && Number.isFinite(Number(prevBeat.torsoLean))) ? Number(prevBeat.torsoLean) : (Number(torsoLean) || 0);
  const finalTorsoLean = Math.max(-0.28, Math.min(0.46, activeBeat && prevBeat ? (prevTorsoLeanRaw + (effTorsoLeanRaw - prevTorsoLeanRaw) * beatBlend) : effTorsoLeanRaw));
  const effTorsoLeanSideRaw = (activeBeat && activeBeat.torsoLeanSide != null && Number.isFinite(Number(activeBeat.torsoLeanSide))) ? Number(activeBeat.torsoLeanSide) : (Number(torsoLeanSide) || 0);
  const prevTorsoLeanSideRaw = (prevBeat && prevBeat.torsoLeanSide != null && Number.isFinite(Number(prevBeat.torsoLeanSide))) ? Number(prevBeat.torsoLeanSide) : (Number(torsoLeanSide) || 0);
  const finalTorsoLeanSide = Math.max(-0.25, Math.min(0.25, activeBeat && prevBeat ? (prevTorsoLeanSideRaw + (effTorsoLeanSideRaw - prevTorsoLeanSideRaw) * beatBlend) : effTorsoLeanSideRaw));
  const effEyebrowLift = Math.max(-0.32, Math.min(0.36, Number(eyebrowLift) || 0));

  // Konuşma çene/ağız animasyonu (sessiz anlatımda ağız kapalı / ifadeli)
  const talkOpen = effTalking ? (0.28 + Math.abs(Math.sin(t * 15)) * 0.62) : 0;

  // Yürüme döngüsü
  const isWalking = Boolean(walk) || isMovingNow;
  const walkSwing = isWalking ? Math.sin(t * 9.5) * 0.48 : 0;
  const walkLift = isWalking ? Math.abs(Math.cos(t * 9.5)) * 0.04 : 0;

  const easeInOut = (x) => {
    const v = Math.max(0, Math.min(1, x));
    return v < 0.5 ? 2 * v * v : 1 - Math.pow(-2 * v + 2, 2) / 2;
  };
  const lerpVal = (a, b, u) => a + (b - a) * u;

  // Poz açılarını hesapla (31 -> 38 evrensel sinema pozu!)
  const computePoseAngles = (pName) => {
    // Arm sign convention: Left arm sits at -X => outward spread needs NEGATIVE lArmRot[1].
    // Right arm sits at +X => outward spread needs POSITIVE rArmRot[1].
    let la = isWalking
      ? [walkSwing * 0.7, -0.14, -0.18]
      : [-0.28 + Math.sin(t * 2.4) * (effTalking ? 0.10 : 0.04), -0.15, -0.32];
    let ra = isWalking
      ? [-walkSwing * 0.7, 0.14, -0.18]
      : [-0.28 + Math.cos(t * 2.6) * (effTalking ? 0.12 : 0.04), 0.15, -0.32];
    let bt = 0;
    let ht = 0;
    let ll = walkSwing;
    let rl = -walkSwing;
    let lk = isWalking ? Math.max(0, -walkSwing * 0.85) : 0.04;
    let rk = isWalking ? Math.max(0, walkSwing * 0.85) : 0.04;
    let sdy = 0;
    let ejy = 0;
    if (pName === 'explain') {
      la = [-0.68 + Math.sin(t * 4) * 0.14, -0.26, -0.62];
      ra = [-0.76 + Math.cos(t * 4.5) * 0.16, 0.26, -0.72];
    } else if (pName === 'point_up') {
      la = [0.1, 0.14, -0.2];
      ra = [-2.35 + Math.sin(t * 5) * 0.06, -0.22, -0.25];
    } else if (pName === 'point_target') {
      la = [0.06, 0.14, -0.2];
      ra = [-1.42 + Math.sin(t * 4) * 0.06, -0.32, -0.22];
    } else if (pName === 'shock') {
      la = [-1.45, 0.48, -1.35];
      ra = [-1.45, -0.48, -1.35];
      bt = -0.06;
    } else if (pName === 'defensive') {
      la = [-0.95, -0.55, -1.15];
      ra = [-0.95, 0.55, -1.15];
    } else if (pName === 'thinking') {
      la = [0.08, 0.14, -0.2];
      ra = [-1.55, 0.18, -1.35];
    } else if (pName === 'wave') {
      la = [0.08, 0.14, -0.2];
      ra = [-2.25, 0.48 + Math.sin(t * 8) * 0.22, -0.42];
    } else if (pName === 'hold_phone') {
      la = [0.08, 0.16, -0.22];
      ra = [-1.18, -0.22, -0.78];
    } else if (pName === 'show_phone') {
      la = [0.08, 0.14, -0.2];
      ra = [-1.42, -0.10, -0.32];
      bt = 0.06;
    } else if (pName === 'tap_phone') {
      la = [-1.08, -0.28, -0.92];
      ra = [-1.12 + Math.sin(t * 10) * 0.14, 0.24, -1.05 + Math.cos(t * 10) * 0.16];
      ht = 0.14;
    } else if (pName === 'answer_phone') {
      la = [0.06, 0.14, -0.2];
      ra = [-1.78, -0.18, -1.58];
      ht = 0.06;
    } else if (pName === 'adjust_glasses') {
      la = [0.08, 0.14, -0.2];
      ra = [-1.72 + Math.sin(t * 7) * 0.06, 0.24, -1.48];
      ht = -0.08;
    } else if (pName === 'drop_item') {
      la = [-1.05, 0.58, -0.65];
      ra = [-1.05, -0.58, -0.65];
      bt = -0.09;
      ht = 0.08;
    } else if (pName === 'admire_window') {
      la = [0.06, 0.16, -0.2];
      ra = [-1.46, 0.16, -1.32];
      bt = 0.08;
      ht = -0.14 + Math.sin(t * 2) * 0.03;
    } else if (pName === 'gasp_cover_mouth') {
      la = [-1.52, -0.32, -1.52];
      ra = [-1.52, 0.32, -1.52];
      bt = -0.05;
    } else if (pName === 'place_on_table') {
      if (prog < 0.48) {
        const u = easeInOut((prog - 0.04) / 0.44);
        la = [lerpVal(-1.25, -0.78, u), lerpVal(0.18, 0.22, u), lerpVal(-0.95, -0.22, u)];
        ra = [lerpVal(-1.25, -0.82, u), lerpVal(-0.18, -0.22, u), lerpVal(-0.95, -0.22, u)];
        bt = lerpVal(0.03, 0.22, u);
      } else {
        const u2 = easeInOut((prog - 0.48) / 0.28);
        la = [lerpVal(-0.78, -0.65, u2), lerpVal(0.22, 0.30, u2), lerpVal(-0.22, -0.58, u2)];
        ra = [lerpVal(-0.82, -0.65, u2), lerpVal(-0.22, -0.30, u2), lerpVal(-0.22, -0.58, u2)];
        bt = lerpVal(0.22, 0.04, u2);
      }
    } else if (pName === 'hand_over') {
      const u = easeInOut((prog - 0.06) / 0.46);
      la = [0.08, 0.14, -0.2];
      ra = [lerpVal(-0.85, -1.32, u), -0.14, lerpVal(-0.78, -0.18, u)];
      bt = lerpVal(0.02, 0.14, u);
    } else if (pName === 'pick_up') {
      if (prog < 0.42) {
        const u = easeInOut(prog / 0.42);
        la = [lerpVal(-0.35, -0.82, u), 0.18, lerpVal(-0.25, -0.18, u)];
        ra = [lerpVal(-0.35, -0.82, u), -0.18, lerpVal(-0.25, -0.18, u)];
        bt = lerpVal(0.0, 0.28, u);
      } else {
        const u2 = easeInOut((prog - 0.42) / 0.43);
        la = [lerpVal(-0.82, -1.20, u2), 0.20, lerpVal(-0.18, -0.92, u2)];
        ra = [lerpVal(-0.82, -1.20, u2), -0.20, lerpVal(-0.18, -0.92, u2)];
        bt = lerpVal(0.28, 0.02, u2);
      }
    } else if (pName === 'stir_pot') {
      la = [-0.62, 0.18, -0.68];
      ra = [-1.08 + Math.sin(t * 6.5) * 0.14, -0.16 + Math.cos(t * 6.5) * 0.14, -0.58];
      bt = 0.09;
    } else if (pName === 'guard_stance') {
      la = [-0.42, -0.26, -0.75];
      ra = [-0.42, 0.26, -0.75];
    } else if (pName === 'open_door') {
      if (prog < 0.35) {
        const u = easeInOut(prog / 0.35);
        la = [0.08, 0.14, -0.2];
        ra = [lerpVal(-0.35, -1.35, u), lerpVal(-0.16, -0.22, u), lerpVal(-0.25, -0.22, u)];
        bt = lerpVal(0.0, 0.10, u);
      } else {
        const u2 = easeInOut((prog - 0.35) / 0.40);
        la = [0.08, 0.14, -0.2];
        ra = [lerpVal(-1.35, -1.12, u2), lerpVal(-0.22, -0.62, u2), lerpVal(-0.22, -0.45, u2)];
        bt = lerpVal(0.10, 0.04, u2);
      }
    } else if (pName === 'sit') {
      la = [-0.58, -0.18, -0.62];
      ra = [-0.58, 0.18, -0.62];
      ll = -1.48; rl = -1.48; lk = 1.48; rk = 1.48; sdy = -0.20;
    } else if (pName === 'laugh_sit') {
      const bounce = Math.abs(Math.sin(t * 7.5)) * 0.04;
      la = [-0.72 + Math.sin(t * 7.5) * 0.08, -0.24, -0.92];
      ra = [-0.72 + Math.cos(t * 7.5) * 0.08, 0.24, -0.92];
      ll = -1.48; rl = -1.48; lk = 1.48; rk = 1.48;
      bt = -0.10 - bounce * 1.4; ht = -0.14; sdy = -0.20 + bounce * 0.45;
    } else if (pName === 'lean_forward_sit') {
      la = [-0.86, -0.22, -0.84]; ra = [-0.86, 0.22, -0.84];
      ll = -1.48; rl = -1.48; lk = 1.48; rk = 1.48; bt = 0.22; sdy = -0.20;
    } else if (pName === 'balcony_gaze') {
      la = [-0.82, 0.22, -0.45]; ra = [-0.82, -0.22, -0.45];
      bt = 0.14; ht = -0.20 + Math.sin(t * 1.4) * 0.04; lk = 0.06; rk = 0.06;
    } else if (pName === 'low_grav_hop') {
      const hop = Math.max(0, Math.sin(t * 2.15));
      ejy = hop * 0.42;
      la = [-0.95 - hop * 0.65, 0.45 + hop * 0.25, -0.48];
      ra = [-0.95 - hop * 0.65, -0.45 - hop * 0.25, -0.48];
      ll = -0.35 * hop; rl = -0.58 * hop; lk = 0.55 * hop + 0.08; rk = 0.85 * hop + 0.08;
      bt = -0.06 + hop * 0.12;
    } else if (pName === 'reach_object') {
      const u = easeInOut(Math.min(1, prog * 1.4));
      la = [0.12, 0.18, -0.22];
      ra = [lerpVal(-0.65, -1.42, u), lerpVal(-0.22, -0.14, u), lerpVal(-0.68, -0.15, u)];
      bt = lerpVal(0.02, 0.16, u);
    } else if (pName === 'summon_holo') {
      const hover = Math.sin(t * 3.2) * 0.07;
      la = [-1.18 + hover, 0.28, -0.68]; ra = [-1.18 - hover, -0.28, -0.68];
      bt = 0.04; ht = -0.12;
    } else if (pName === 'operate_instrument') {
      la = [-1.05 + Math.sin(t * 4.8) * 0.09, 0.22, -0.78];
      ra = [-1.08 + Math.cos(t * 5.2) * 0.09, -0.22, -0.75];
      bt = 0.12; ht = 0.08;
    } else if (pName === 'send_beacon') {
      const pulse = Math.sin(t * 5.0) * 0.06;
      la = [-0.45, 0.22, -0.58]; ra = [-2.42 + pulse, -0.20, -0.18];
      bt = -0.05; ht = -0.24;
    } else if (pName === 'ride_horse') {
      la = [-0.95, 0.16, -0.75]; ra = [-0.95, -0.16, -0.75];
      ll = -0.92; rl = -0.92; lk = 0.96; rk = 0.96;
    } else if (pName === 'hammer_forge') {
      const swing = Math.pow(Math.abs(Math.sin(t * 7.5)), 2);
      la = [-0.88, 0.22, -0.65]; ra = [-1.45 + swing * 0.95, -0.18, -0.58 + swing * 0.28];
      bt = 0.14 + swing * 0.05;
    } else if (pName === 'inspect_artifact') {
      la = [-0.75, 0.22, -0.65]; ra = [-1.25 + Math.sin(t * 3.0) * 0.05, -0.18, -0.95];
      bt = 0.20;
    } else if (pName === 'kneel_dig') {
      const dig = Math.sin(t * 5.5) * 0.16;
      sdy = -0.32; ll = -0.95; rl = 0.68; lk = 1.25; rk = 1.35; bt = 0.30;
      la = [-0.92 + dig, 0.20, -0.52]; ra = [-1.05 - dig, -0.20, -0.58];
    } else if (pName === 'hold_object') {
      la = [-0.95, 0.16, -0.78]; ra = [-0.95, -0.16, -0.78];
    } else if (pName === 'argue_gesture') {
      la = [-0.85 + Math.sin(t * 5.8) * 0.28, 0.32, -0.72];
      ra = [-0.95 + Math.cos(t * 5.2) * 0.30, -0.32, -0.68];
      bt = 0.06;
    } else if (pName === 'cheer') {
      la = [-2.45 + Math.sin(t * 8) * 0.18, 0.35, -0.3];
      ra = [-2.45 + Math.cos(t * 8) * 0.18, -0.35, -0.3];
    } else if (pName === 'fall_air') {
      la = [-2.35 + Math.sin(t * 18) * 0.42, 0.58 + Math.cos(t * 14) * 0.18, -0.38];
      ra = [-2.25 - Math.sin(t * 18) * 0.42, -0.58 - Math.cos(t * 14) * 0.18, -0.38];
      ll = Math.sin(t * 20) * 0.65;
      rl = -Math.sin(t * 20) * 0.65;
      lk = 0.42 + Math.abs(Math.cos(t * 18)) * 0.45;
      rk = 0.42 + Math.abs(Math.sin(t * 18)) * 0.45;
      bt = 0.28 + Math.sin(t * 10) * 0.08;
      ejy = Math.sin(t * 12) * 0.05;
    } else if (pName === 'catch_arms') {
      la = [-1.42, 0.34, -0.42];
      ra = [-1.42, -0.34, -0.42];
      bt = 0.14;
      ht = -0.10;
    } else if (pName === 'sip_tea') {
      la = [0.06, 0.14, -0.2];
      ra = [-1.48 + Math.sin(t * 2.5) * 0.08, 0.22, -1.32];
      ht = -0.06;
    } else if (pName === 'shrug_confused') {
      la = [-0.88, 0.58, -1.18];
      ra = [-0.88, -0.58, -1.18];
      ht = 0.08;
    } else if (pName === 'facepalm') {
      la = [0.06, -0.14, -0.2];
      ra = [-2.32, -0.44, -0.45];
      ht = 0.14;
    } else if (pName === 'point_laugh') {
      la = [-0.72, -0.42, -1.15];
      ra = [-1.38, -0.18, -0.22];
      bt = -0.08 + Math.abs(Math.sin(t * 10)) * 0.06;
      ht = -0.10 + Math.sin(t * 12) * 0.05;
    } else if (pName === 'crouch') {
      sdy = -0.36;
      ll = -1.15; rl = -1.15;
      lk = 1.65; rk = 1.65;
      bt = 0.22;
      ht = -0.14;
      la = [-0.85, -0.22, -0.65];
      ra = [-0.85, 0.22, -0.65];
    } else if (pName === 'laugh_doubled_over') {
      const shake = Math.sin(t * 14) * 0.08;
      sdy = -0.18;
      ll = -0.32; rl = -0.32;
      lk = 0.45; rk = 0.45;
      bt = 0.44 + shake;
      ht = -0.18 + Math.cos(t * 14) * 0.07;
      la = [-0.95, -0.22, -1.08];
      ra = [-0.95, 0.22, -1.08];
    } else if (pName === 'wave_both') {
      la = [-2.52, -0.56 - Math.sin(t * 8.5) * 0.22, -0.32];
      ra = [-2.52, 0.56 + Math.sin(t * 8.5) * 0.22, -0.32];
      bt = -0.04;
    } else if (pName === 'shiver_cold') {
      const shiver = Math.sin(t * 24) * 0.03;
      la = [-0.95, 0.44 + shiver, -1.35];
      ra = [-0.95, -0.44 - shiver, -1.35];
      bt = 0.14 + Math.abs(shiver) * 0.8;
      ht = 0.08;
    } else if (pName === 'shield_rain') {
      la = [-0.35, -0.18, -0.55];
      ra = [-2.35, 0.14, -1.28];
      bt = 0.08;
      ht = 0.12;
    }
    return { la, ra, bt, ht, ll, rl, lk, rk, sdy, ejy };
  };

  const curPA = computePoseAngles(effPose);
  const prvPA = (activeBeat && prevPose !== effPose && beatBlend < 0.999) ? computePoseAngles(prevPose) : curPA;
  const blendV = (a, b) => lerpVal(a, b, beatBlend);
  const lArmOv = computeSingleArmOverride(effLeftArmPose, -1, t);
  const rArmOv = computeSingleArmOverride(effRightArmPose, 1, t);
  const rawLArmRot = lArmOv || [blendV(prvPA.la[0], curPA.la[0]), blendV(prvPA.la[1], curPA.la[1]), blendV(prvPA.la[2], curPA.la[2])];
  const rawRArmRot = rArmOv || [blendV(prvPA.ra[0], curPA.ra[0]), blendV(prvPA.ra[1], curPA.ra[1]), blendV(prvPA.ra[2], curPA.ra[2])];
  const rw = (Array.isArray(reachTargetLocal) && reachTargetLocal.length >= 3)
    ? Math.max(0, Math.min(1, Number(reachWeight) || 0))
    : 0;
  let lArmRot = rawLArmRot;
  let rArmRot = rawRArmRot;
  let reachLeanX = 0;
  let reachHeadTurnY = 0;
  let reachHeadTiltX = 0;
  if (rw > 0.001) {
    const isLeftReach = String(reachHand || 'right').toLowerCase() === 'left';
    const reachBuild = String((spec && spec.build) || 'average').toLowerCase();
    const reachShoulderW = Math.max(0.90, Math.min(1.16, Number(spec && spec.shoulderWidth) || 1.0));
    const reachBuildX = (reachBuild === 'slim' ? 0.88 : (reachBuild === 'stout' ? 1.16 : 1.0)) * reachShoulderW;
    const shX = isLeftReach ? -0.33 * reachBuildX : 0.33 * reachBuildX;
    const shY = 1.30;
    const dx = (Number(reachTargetLocal[0]) || 0) - shX;
    const dy = (Number(reachTargetLocal[1]) || 1.30) - shY;
    const dz = Math.max(0.08, Number(reachTargetLocal[2]) || 0.45);
    const pitchX = -Math.atan2(dz, -dy);
    const yawZ = Math.atan2(dx, Math.max(0.18, Math.hypot(dy, dz))) * (isLeftReach ? 1 : -1);
    const targetArm = [
      Math.max(-2.45, Math.min(-0.35, pitchX)),
      Math.max(-0.95, Math.min(0.95, yawZ)),
      -0.14
    ];
    if (isLeftReach) {
      lArmRot = [lerpVal(rawLArmRot[0], targetArm[0], rw), lerpVal(rawLArmRot[1], targetArm[1], rw), lerpVal(rawLArmRot[2], targetArm[2], rw)];
    } else {
      rArmRot = [lerpVal(rawRArmRot[0], targetArm[0], rw), lerpVal(rawRArmRot[1], targetArm[1], rw), lerpVal(rawRArmRot[2], targetArm[2], rw)];
    }
    reachLeanX = 0.12 * rw;
    reachHeadTurnY = Math.max(-0.55, Math.min(0.55, Math.atan2(Number(reachTargetLocal[0]) || 0, Math.max(0.25, dz)))) * rw;
    reachHeadTiltX = Math.max(-0.35, Math.min(0.35, -Math.atan2((Number(reachTargetLocal[1]) || 1.35) - 1.72, Math.max(0.25, dz)))) * rw;
  }
  // Universal Torso Anti-Clip Clamp: arms lowered below chest height can never swing inward into torso!
  if (lArmRot[0] > -1.28) {
    lArmRot = [lArmRot[0], Math.min(-0.08, lArmRot[1]), lArmRot[2]];
  }
  if (rArmRot[0] > -1.28) {
    rArmRot = [rArmRot[0], Math.max(0.08, rArmRot[1]), rArmRot[2]];
  }
  const bodyTiltX = blendV(prvPA.bt, curPA.bt) + reachLeanX;
  const headTiltX = blendV(prvPA.ht, curPA.ht) + finalExtHeadTiltX + reachHeadTiltX;
  const lLegRotX = blendV(prvPA.ll, curPA.ll);
  const rLegRotX = blendV(prvPA.rl, curPA.rl);
  const lKneeRotX = blendV(prvPA.lk, curPA.lk);
  const rKneeRotX = blendV(prvPA.rk, curPA.rk);
  const sitDropY = blendV(prvPA.sdy, curPA.sdy);
  const extraJumpY = blendV(prvPA.ejy, curPA.ejy);
  const isSeatedPose = effPose === 'sit' || effPose === 'laugh_sit' || effPose === 'lean_forward_sit';

  // Paylaşılan geometriler (performans için memoize — 6 görsel tarz için ayrı organik/kutu siluetler!)
  const geo = useMemo(() => {
    const lathePts = [
      new THREE.Vector2(0.0, -0.32),
      new THREE.Vector2(0.18, -0.30),
      new THREE.Vector2(0.22, -0.14),
      new THREE.Vector2(0.19, 0.05),
      new THREE.Vector2(0.27, 0.24),
      new THREE.Vector2(0.23, 0.32),
      new THREE.Vector2(0.0, 0.34)
    ];
    return {
      headBox: getSharedRoundedBox(0.56, 0.52, 0.48, 0.14, 5),
      headOval: new THREE.SphereGeometry(0.295, 22, 18),
      torsoBox: getSharedRoundedBox(0.52, 0.64, 0.30, 0.09, 4),
      torsoCapsule: new THREE.CapsuleGeometry(0.22, 0.28, 10, 18),
      torsoLathe: new THREE.LatheGeometry(lathePts, 20),
      lapel: getSharedRoundedBox(0.16, 0.60, 0.315, 0.04, 3),
      pelvis: getSharedRoundedBox(0.48, 0.18, 0.28, 0.06, 3),
      shoe: getSharedRoundedBox(0.19, 0.13, 0.29, 0.05, 3),
      sole: getSharedRoundedBox(0.20, 0.045, 0.31, 0.02, 2),
      hairTop: getSharedRoundedBox(0.60, 0.20, 0.52, 0.08, 4),
      hairDome: new THREE.SphereGeometry(0.312, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.36),
      hairBack: getSharedRoundedBox(0.58, 0.34, 0.20, 0.07, 4),
      glassesLens: getSharedRoundedBox(0.16, 0.14, 0.04, 0.03, 2)
    };
  }, []);
  const activeHeadGeo = styleSpec.headType === 'oval' ? geo.headOval : geo.headBox;
  const activeTorsoGeo = styleSpec.torsoType === 'lathe'
    ? geo.torsoLathe
    : (styleSpec.torsoType === 'capsule' ? geo.torsoCapsule : geo.torsoBox);
  const effSkinRough = isRobot ? 0.26 : styleSpec.skinRoughness;
  const effFabricRough = styleSpec.fabricRoughness;
  const effMetalness = isRobot ? 0.55 : styleSpec.metalness;

  const isPhonePose = effPose === 'hold_phone' || effPose === 'show_phone' || effPose === 'tap_phone' || effPose === 'answer_phone' || effHeldProp === 'phone';
  const phoneTex = useMemo(() => {
    if (!isPhonePose) return null;
    return getPhoneNotificationTexture({
      theme: effPhoneTheme || 'generic',
      badge: phoneBadge || (effPhoneTheme === 'security_alert' ? 'SECURITY ALERT' : (effPhoneTheme === 'bank_deposit' ? 'BANK ALERT' : (effPhoneTheme === 'incoming_call' ? 'CALL' : 'NOTIFICATION'))),
      title: effPhoneText || 'ALERT',
      subtitle: phoneSubtitle || '',
      timeLabel: phoneTime || '09:41',
      accentColor: effPhoneTheme === 'security_alert' ? '#EF4444' : (effPhoneTheme === 'bank_deposit' ? '#10B981' : '#38BDF8')
    });
  }, [isPhonePose, phoneBadge, effPhoneTheme, effPhoneText, phoneSubtitle, phoneTime]);

  const skinColor = spec.skinColor || (isAlien ? '#7DD3D8' : (isRobot ? '#CBD5E1' : '#F3CFB6'));
  const hairColor = spec.hairColor || (isAlien ? '#0F766E' : (effectiveAgeRole === 'elder' ? '#D1D5DB' : '#2B1F1B'));
  const topColor = spec.topColor || '#0284C7';
  const innerColor = spec.innerColor || '#F8FAFC';
  const bottomColor = spec.bottomColor || '#1E293B';
  const shoeColor = spec.shoeColor || '#F1F5F9';
  const accentColor = spec.accentColor || '#FACC15';
  const outfit = spec.outfit || 'hoodie';
  const hairStyle = spec.hairStyle || 'short';
  const headwear = spec.headwear || 'none';
  const headwearColor = spec.headwearColor || '#E2E8F0';
  const glasses = spec.glasses || 'none';
  const effectiveHeld = effHeldProp || 'none';
  const build = String(spec.build || 'average').toLowerCase();
  const shoulderW = Math.max(0.90, Math.min(1.16, Number(spec.shoulderWidth) || 1.0));
  const charHeightSc = Math.max(0.88, Math.min(1.14, Number(spec.heightScale) || 1.0));
  const charHeadSc = Math.max(0.90, Math.min(1.14, Number(spec.headScale) || 1.0));
  const buildX = (build === 'slim' ? 0.88 : (build === 'stout' ? 1.16 : 1.0)) * shoulderW;
  const facialHair = String(spec.facialHair || 'none').toLowerCase();
  const isAirborne = (Number(effPos && effPos[1]) || 0) > 0.25;

  const isOrganicTorso = styleSpec.torsoType === 'capsule' || styleSpec.torsoType === 'lathe';
  const chestFrontZ = styleSpec.torsoType === 'lathe'
    ? 0.228 * styleSpec.torsoScale[2]
    : (styleSpec.torsoType === 'capsule' ? 0.212 * styleSpec.torsoScale[2] : 0.155);

  const eyeBrowRotL = effExpression === 'angry' ? -0.34 : (effExpression === 'shocked' ? 0.26 : (effExpression === 'worried' ? 0.30 : (effExpression === 'curious' ? 0.18 : (effExpression === 'happy' || isFullLaughPose ? 0.14 : 0.04))));
  const eyeBrowRotR = -eyeBrowRotL;
  const eyeBrowYOffset = (effExpression === 'shocked' ? 0.024 : (effExpression === 'happy' || isFullLaughPose ? 0.014 : (effExpression === 'angry' ? -0.016 : 0))) + effEyebrowLift * 0.035;
  const rawCustomAcc = spec.customAccessory;
  const accObj = (rawCustomAcc && typeof rawCustomAcc === 'object')
    ? { id: String(rawCustomAcc.id || '').trim().toLowerCase(), mountPoint: String(rawCustomAcc.mountPoint || 'chest').toLowerCase() }
    : (typeof rawCustomAcc === 'string' && rawCustomAcc.trim() ? { id: rawCustomAcc.trim().toLowerCase(), mountPoint: 'chest' } : null);
  const accBlueprint = accObj && accObj.id && customBlueprints && typeof customBlueprints === 'object'
    ? (customBlueprints[accObj.id] || null)
    : null;

  return (
    <group position={effPos} rotation={[0, finalRotY, 0]} scale={[effScale * charHeightSc, effScale * charHeightSc, effScale * charHeightSc]}>
      {/* Zemin Temas Gölge Halkası (gerçek directional shadow'a ek yumuşak AO — havadayken gizlenir!) */}
      {!isAirborne ? (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, 0]} receiveShadow>
          <circleGeometry args={[0.38 * buildX, 24]} />
          <meshBasicMaterial color="#090D16" transparent opacity={0.28} />
        </mesh>
      ) : null}

      {/* Ana İskelet Grubu (nefes/yürüyüş/oturuş/düşük yerçekimi zıplama) */}
      <group position={[0, walkLift + sitDropY + extraJumpY, 0]}>
        {/* GERÇEK 2-SEGMENT EKLEMLİ BACAKLAR (Kalça -> Uyluk -> Diz -> Alt Bacak -> Ayakkabı) */}
        {[
          { lx: -0.135 * buildX, hipX: lLegRotX, kneeX: lKneeRotX },
          { lx: 0.135 * buildX, hipX: rLegRotX, kneeX: rKneeRotX }
        ].map((leg, idx) => (
          <group key={idx} position={[leg.lx, 0.72, 0]} rotation={[leg.hipX, 0, 0]}>
            {/* Üst uyluk */}
            <mesh position={[0, -0.16, 0]} castShadow receiveShadow>
              <capsuleGeometry args={[0.088, 0.19, 6, 12]} />
              <StyleSurfaceMaterial styleSpec={styleSpec} color={bottomColor} roughness={Math.max(0.28, effFabricRough)} metalness={isRobot ? 0.45 : effMetalness} />
            </mesh>
            {/* Diz eklemi pivotu */}
            <group position={[0, -0.32, 0]} rotation={[leg.kneeX, 0, 0]}>
              <mesh position={[0, 0, 0]} castShadow>
                <sphereGeometry args={[0.078, 10, 10]} />
                <StyleSurfaceMaterial styleSpec={styleSpec} color={isRobot ? '#475569' : bottomColor} roughness={Math.max(0.28, effFabricRough)} metalness={isRobot ? 0.6 : effMetalness} />
              </mesh>
              {/* Alt bacak */}
              <mesh position={[0, -0.16, 0]} castShadow receiveShadow>
                <capsuleGeometry args={[0.08, 0.18, 6, 12]} />
                <StyleSurfaceMaterial styleSpec={styleSpec} color={bottomColor} roughness={Math.max(0.28, effFabricRough)} metalness={isRobot ? 0.45 : effMetalness} />
              </mesh>
              {/* Ayakkabı / Bot */}
              <group position={[0, -0.31, 0.04]} rotation={[isSeatedPose ? 0.02 : 0, 0, 0]}>
                <mesh geometry={geo.shoe} position={[0, 0.02, 0]} castShadow receiveShadow>
                  <StyleSurfaceMaterial styleSpec={styleSpec} color={shoeColor} roughness={Math.max(0.24, effFabricRough * 0.85)} metalness={isRobot ? 0.5 : effMetalness} />
                </mesh>
                <mesh geometry={geo.sole} position={[0, -0.05, 0]} castShadow receiveShadow>
                  <meshStandardMaterial color={isAlien ? glowColor : '#FFFFFF'} emissive={isAlien ? glowColor : '#000000'} emissiveIntensity={isAlien ? 0.35 : 0} roughness={0.55} />
                </mesh>
              </group>
            </group>
          </group>
        ))}

        {/* BEL / KEMER HALKASI */}
        <mesh geometry={geo.pelvis} position={[0, 0.75, 0]} scale={[buildX, 1, 1]} castShadow receiveShadow>
          <StyleSurfaceMaterial styleSpec={styleSpec} color="#1E293B" roughness={effFabricRough} metalness={effMetalness} />
        </mesh>

        {/* ÜST GÖVDE & KOLLAR & KAFA */}
        <group position={[0, 0.78 + breath, 0]} rotation={[bodyTiltX + finalTorsoLean, 0, finalTorsoLeanSide]}>
          {accBlueprint && accObj && accObj.mountPoint === 'chest' ? (
            <group position={[0, 0.34, chestFrontZ + 0.05]}>
              <CustomBlueprintProp3D spec={accBlueprint} position={[0, 0, 0]} placement="tabletop" scale={0.36} frame={f} fps={fps} />
            </group>
          ) : null}
          {accBlueprint && accObj && accObj.mountPoint === 'shoulder' ? (
            <group position={[0.26 * buildX, 0.56, 0]}>
              <CustomBlueprintProp3D spec={accBlueprint} position={[0, 0, 0]} placement="tabletop" scale={0.34} frame={f} fps={fps} />
            </group>
          ) : null}
          {/* Ana Gövde (style'a göre kutu / organik lathe / yuvarlak kapsül + toon outline) */}
          <mesh
            geometry={activeTorsoGeo}
            position={[0, 0.30, 0]}
            scale={[buildX * styleSpec.torsoScale[0], styleSpec.torsoScale[1], styleSpec.torsoScale[2]]}
            castShadow
            receiveShadow
          >
            <StyleSurfaceMaterial
              styleSpec={styleSpec}
              color={outfit === 'chef' ? '#F8FAFC' : topColor}
              roughness={effFabricRough}
              metalness={effMetalness}
            />
          </mesh>
          {styleSpec.outline ? (
            <mesh
              geometry={activeTorsoGeo}
              position={[0, 0.30, 0]}
              scale={[buildX * styleSpec.torsoScale[0] * 1.075, styleSpec.torsoScale[1] * 1.075, styleSpec.torsoScale[2] * 1.075]}
            >
              <meshBasicMaterial color="#090D16" side={THREE.BackSide} />
            </mesh>
          ) : null}

          {/* İç Tişört / Ceket / Hoodie / Kravat / Mutfak Önlüğü / Dönem Kostümü / Komedi Kostümleri */}
          {outfit === 'dress' ? (
            <group>
              {/* A-Kesim Elbise Eteği + Bel Kuşağı + Yaka */}
              <mesh position={[0, -0.10, 0]} scale={[buildX, 1, 0.88]} castShadow receiveShadow>
                <cylinderGeometry args={[0.25, 0.40, 0.58, 18]} />
                <meshStandardMaterial color={topColor} roughness={0.62} />
              </mesh>
              <mesh position={[0, 0.08, 0]} scale={[buildX, 1, 0.88]} castShadow>
                <cylinderGeometry args={[0.285, 0.285, 0.065, 18]} />
                <meshStandardMaterial color={accentColor} roughness={0.45} />
              </mesh>
              <mesh position={[0, 0.55, 0.06]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.13, 0.028, 8, 20, Math.PI]} />
                <meshStandardMaterial color={innerColor} roughness={0.55} />
              </mesh>
            </group>
          ) : outfit === 'chef' ? (
            <group>
              {/* Çift Sıra Düğmeli Aşçı Ceketi + Boyun Fuları */}
              {[-0.085, 0.085].map((bx, bi) => (
                <React.Fragment key={`cb-${bi}`}>
                  {[0.14, 0.26, 0.38].map((by, ri) => (
                    <mesh key={`cb-${bi}-${ri}`} position={[bx, by, 0.155]}>
                      <sphereGeometry args={[0.020, 8, 8]} />
                      <meshStandardMaterial color="#1E293B" roughness={0.4} />
                    </mesh>
                  ))}
                </React.Fragment>
              ))}
              <mesh position={[0, 0.56, 0.04]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.16, 0.042, 8, 22]} />
                <meshStandardMaterial color={accentColor || '#EF4444'} roughness={0.65} />
              </mesh>
              <mesh position={[0.04, 0.48, 0.165]} rotation={[0, 0, -0.35]}>
                <boxGeometry args={[0.075, 0.18, 0.025]} />
                <meshStandardMaterial color={accentColor || '#EF4444'} roughness={0.65} />
              </mesh>
            </group>
          ) : outfit === 'uniform' ? (
            <group>
              {/* Polis / Pilot / Kaptan Üniforması + Apoletler + Rozet + Kemer */}
              {[-0.22 * buildX, 0.22 * buildX].map((ex, ei) => (
                <mesh key={`ep-${ei}`} position={[ex, 0.615, 0]} castShadow>
                  <boxGeometry args={[0.13, 0.036, 0.12]} />
                  <meshStandardMaterial color="#FACC15" metalness={0.75} roughness={0.25} />
                </mesh>
              ))}
              <mesh position={[0.12, 0.41, 0.158]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.045, 0.035, 0.022, 6]} />
                <meshStandardMaterial color="#FACC15" metalness={0.85} roughness={0.2} />
              </mesh>
              <mesh position={[0, 0.04, 0.01]} scale={[buildX, 1, 1]}>
                <boxGeometry args={[0.535, 0.08, 0.32]} />
                <meshStandardMaterial color="#0F172A" roughness={0.5} />
              </mesh>
              <mesh position={[0, 0.04, 0.172]}>
                <boxGeometry args={[0.10, 0.09, 0.02]} />
                <meshStandardMaterial color="#CBD5E1" metalness={0.85} roughness={0.2} />
              </mesh>
            </group>
          ) : outfit === 'vest' ? (
            isOrganicTorso ? (
              <group>
                {/* Organik gövde için temiz V-yaka gömlek + düğme sırası (Z-fighting / karın çıkıntısı yok!) */}
                <mesh position={[0, 0.34, chestFrontZ]} castShadow>
                  <boxGeometry args={[0.145, 0.36, 0.022]} />
                  <StyleSurfaceMaterial styleSpec={styleSpec} color={innerColor || '#F8FAFC'} roughness={effFabricRough} metalness={effMetalness * 0.2} />
                </mesh>
                <mesh position={[0, 0.51, chestFrontZ + 0.008]} rotation={[Math.PI / 2, 0, 0]}>
                  <torusGeometry args={[0.105, 0.018, 8, 18, Math.PI]} />
                  <StyleSurfaceMaterial styleSpec={styleSpec} color={innerColor || '#F8FAFC'} roughness={effFabricRough} />
                </mesh>
                {[0.24, 0.16].map((by, bi) => (
                  <mesh key={`vb-${bi}`} position={[0, by, chestFrontZ + 0.018]}>
                    <sphereGeometry args={[0.014, 8, 8]} />
                    <meshStandardMaterial color="#0F172A" roughness={0.4} />
                  </mesh>
                ))}
              </group>
            ) : (
              <group position={[0, 0.30, 0.13]}>
                {/* Klasik Yelek + İç Gömlek + Cep Saati Zinciri */}
                <mesh position={[0, 0.06, 0.012]} castShadow>
                  <boxGeometry args={[0.19, 0.46, 0.048]} />
                  <meshStandardMaterial color={innerColor || '#F8FAFC'} roughness={0.62} />
                </mesh>
                <mesh position={[-0.14 * buildX, -0.02, 0.018]} castShadow>
                  <boxGeometry args={[0.16 * buildX, 0.50, 0.045]} />
                  <meshStandardMaterial color={topColor} roughness={0.6} />
                </mesh>
                <mesh position={[0.14 * buildX, -0.02, 0.018]} castShadow>
                  <boxGeometry args={[0.16 * buildX, 0.50, 0.045]} />
                  <meshStandardMaterial color={topColor} roughness={0.6} />
                </mesh>
                <mesh position={[0.07, -0.14, 0.046]} rotation={[0, 0, 0.35]}>
                  <torusGeometry args={[0.065, 0.008, 6, 16, Math.PI]} />
                  <meshStandardMaterial color={accentColor || '#FACC15'} metalness={0.88} roughness={0.2} />
                </mesh>
                <mesh position={[0, -0.04, 0.044]}><sphereGeometry args={[0.018, 8, 8]} /><meshStandardMaterial color="#0F172A" /></mesh>
                <mesh position={[0, -0.15, 0.044]}><sphereGeometry args={[0.018, 8, 8]} /><meshStandardMaterial color="#0F172A" /></mesh>
              </group>
            )
          ) : outfit === 'tshirt' ? (
            <group>
              {/* Sade Günlük Tişört + Göğüs Şeridi */}
              <mesh position={[0, 0.56, 0.04]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.135, 0.024, 8, 20, Math.PI]} />
                <meshStandardMaterial color={innerColor} roughness={0.6} />
              </mesh>
              <mesh position={[0, 0.34, 0.151]} scale={[buildX, 1, 1]}>
                <boxGeometry args={[0.49, 0.085, 0.016]} />
                <meshStandardMaterial color={accentColor} roughness={0.5} />
              </mesh>
            </group>
          ) : outfit === 'tunic_armor' ? (
            <group>
              {/* Deri Göğüs Kemeri + Demir Toka */}
              <mesh position={[0, 0.31, 0.145]} rotation={[0, 0, -0.65]} castShadow>
                <boxGeometry args={[0.10, 0.66, 0.04]} />
                <meshStandardMaterial color="#78350F" roughness={0.78} />
              </mesh>
              <mesh position={[0, 0.04, 0.155]} castShadow>
                <boxGeometry args={[0.50, 0.09, 0.04]} />
                <meshStandardMaterial color="#451A03" roughness={0.82} />
              </mesh>
              <mesh position={[0, 0.04, 0.18]}>
                <boxGeometry args={[0.12, 0.11, 0.02]} />
                <meshStandardMaterial color="#CBD5E1" metalness={0.85} roughness={0.22} />
              </mesh>
              {/* Metalik Omuzluklar (Pauldrons) */}
              <mesh position={[-0.31, 0.54, 0]} scale={[1.2, 0.8, 1.15]} castShadow>
                <sphereGeometry args={[0.125, 12, 10]} />
                <meshStandardMaterial color="#64748B" metalness={0.82} roughness={0.28} />
              </mesh>
              <mesh position={[0.31, 0.54, 0]} scale={[1.2, 0.8, 1.15]} castShadow>
                <sphereGeometry args={[0.125, 12, 10]} />
                <meshStandardMaterial color="#64748B" metalness={0.82} roughness={0.28} />
              </mesh>
            </group>
          ) : outfit === 'jersey' ? (
            <group>
              {/* Spor Forması (düzgün V-yaka + göğüs şeridi + yuvarlak arma + göğüs numarası) */}
              <mesh position={[0, 0.54, 0.08]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.13, 0.026, 8, 18, Math.PI]} />
                <meshStandardMaterial color={accentColor} roughness={0.42} />
              </mesh>
              <mesh position={[0, 0.32, 0.148]}>
                <boxGeometry args={[0.46, 0.085, 0.014]} />
                <meshStandardMaterial color={accentColor} roughness={0.44} />
              </mesh>
              <mesh position={[0.12, 0.43, 0.15]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.048, 0.048, 0.016, 14]} />
                <meshStandardMaterial color={accentColor} roughness={0.35} />
              </mesh>
              <mesh position={[0, 0.18, 0.148]}>
                <boxGeometry args={[0.13, 0.09, 0.014]} />
                <meshStandardMaterial color="#FFFFFF" roughness={0.38} />
              </mesh>
            </group>
          ) : outfit === 'scholar_robe' ? (
            <group>
              {/* Bilge / Bilim / Tarih Cübbesi (flowing hem + parlak kuşak + yaka) */}
              <mesh position={[0, -0.06, 0]} castShadow receiveShadow>
                <cylinderGeometry args={[0.27, 0.37, 0.62, 16]} />
                <meshStandardMaterial color={topColor} roughness={0.62} metalness={0.08} />
              </mesh>
              <mesh position={[0, 0.28, 0.145]} rotation={[0, 0, 0.48]} castShadow>
                <boxGeometry args={[0.095, 0.62, 0.032]} />
                <meshStandardMaterial color={accentColor} emissive={accentColor} emissiveIntensity={0.28} metalness={0.4} roughness={0.35} />
              </mesh>
              <mesh position={[0, 0.56, 0.02]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.21, 0.042, 8, 20]} />
                <meshStandardMaterial color={accentColor} emissive={accentColor} emissiveIntensity={0.35} metalness={0.55} roughness={0.28} />
              </mesh>
            </group>
          ) : outfit === 'robe_cape' ? (
            <group>
              {/* Altın Göğüs Kuşağı & Pelerin */}
              <mesh position={[0, 0.30, 0.15]} rotation={[0, 0, 0.55]} castShadow>
                <boxGeometry args={[0.11, 0.66, 0.035]} />
                <meshStandardMaterial color="#FACC15" metalness={0.55} roughness={0.32} />
              </mesh>
              <mesh position={[0, 0.18, -0.18]} rotation={[0.12, 0, 0]} castShadow>
                <boxGeometry args={[0.58, 0.92, 0.05]} />
                <meshStandardMaterial color="#991B1B" roughness={0.82} />
              </mesh>
              <mesh position={[0, 0.56, 0.02]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.20, 0.045, 8, 18]} />
                <meshStandardMaterial color="#FACC15" metalness={0.65} roughness={0.25} />
              </mesh>
            </group>
          ) : outfit === 'explorer_vest' ? (
            <group position={[0, 0.30, 0.13]}>
              <mesh position={[0, 0.01, 0.01]}>
                <boxGeometry args={[0.18, 0.56, 0.045]} />
                <meshStandardMaterial color={innerColor || '#FEF3C7'} roughness={0.75} />
              </mesh>
              <mesh geometry={geo.lapel} position={[-0.17, 0, -0.12]} castShadow>
                <meshStandardMaterial color={topColor || '#A16207'} roughness={0.82} />
              </mesh>
              <mesh geometry={geo.lapel} position={[0.17, 0, -0.12]} castShadow>
                <meshStandardMaterial color={topColor || '#A16207'} roughness={0.82} />
              </mesh>
              <mesh position={[-0.16, -0.10, 0.035]}><boxGeometry args={[0.12, 0.12, 0.03]} /><meshStandardMaterial color="#78350F" roughness={0.85} /></mesh>
              <mesh position={[0.16, -0.10, 0.035]}><boxGeometry args={[0.12, 0.12, 0.03]} /><meshStandardMaterial color="#78350F" roughness={0.85} /></mesh>
            </group>
          ) : outfit === 'lab_coat' ? (
            <group position={[0, 0.24, 0.13]}>
              <mesh position={[0, 0.07, 0.01]}>
                <boxGeometry args={[0.20, 0.56, 0.045]} />
                <meshStandardMaterial color={innerColor || '#0284C7'} roughness={0.62} />
              </mesh>
              <mesh geometry={geo.lapel} position={[-0.17, 0.06, -0.12]} castShadow>
                <meshStandardMaterial color="#F8FAFC" roughness={0.48} />
              </mesh>
              <mesh geometry={geo.lapel} position={[0.17, 0.06, -0.12]} castShadow>
                <meshStandardMaterial color="#F8FAFC" roughness={0.48} />
              </mesh>
              <mesh position={[0.15, 0.16, 0.035]}><boxGeometry args={[0.10, 0.09, 0.025]} /><meshStandardMaterial color="#E2E8F0" roughness={0.5} /></mesh>
              <mesh position={[0.14, 0.21, 0.045]}><boxGeometry args={[0.02, 0.08, 0.02]} /><meshStandardMaterial color="#2563EB" /></mesh>
            </group>
          ) : outfit === 'jacket' || outfit === 'suit' || outfit === 'cardigan' ? (
            isOrganicTorso ? (
              <group>
                <mesh position={[0, 0.33, chestFrontZ]} castShadow>
                  <boxGeometry args={[0.15, 0.36, 0.024]} />
                  <StyleSurfaceMaterial styleSpec={styleSpec} color={innerColor} roughness={effFabricRough} metalness={effMetalness * 0.4} />
                </mesh>
                <mesh position={[0, 0.55, 0.03]} rotation={[Math.PI / 2, 0, 0]}>
                  <torusGeometry args={[0.135, 0.026, 8, 20]} />
                  <StyleSurfaceMaterial styleSpec={styleSpec} color={topColor} roughness={effFabricRough} metalness={effMetalness} />
                </mesh>
                {outfit === 'suit' ? (
                  <mesh position={[0, 0.31, chestFrontZ + 0.018]} castShadow>
                    <boxGeometry args={[0.055, 0.30, 0.02]} />
                    <StyleSurfaceMaterial styleSpec={styleSpec} color={accentColor} roughness={Math.max(0.22, effFabricRough * 0.7)} metalness={Math.max(0.18, effMetalness)} />
                  </mesh>
                ) : (
                  <>
                    <mesh position={[0, 0.36, chestFrontZ + 0.016]}>
                      <sphereGeometry args={[0.016, 8, 8]} />
                      <StyleSurfaceMaterial styleSpec={styleSpec} color={accentColor} roughness={0.35} metalness={0.3} />
                    </mesh>
                    <mesh position={[0, 0.25, chestFrontZ + 0.016]}>
                      <sphereGeometry args={[0.016, 8, 8]} />
                      <StyleSurfaceMaterial styleSpec={styleSpec} color={accentColor} roughness={0.35} metalness={0.3} />
                    </mesh>
                  </>
                )}
              </group>
            ) : (
              <group position={[0, 0.30, 0.13]}>
                <mesh position={[0, 0.01, 0.01]} castShadow>
                  <boxGeometry args={[0.20, 0.56, 0.05]} />
                  <StyleSurfaceMaterial styleSpec={styleSpec} color={innerColor} roughness={effFabricRough} metalness={effMetalness * 0.4} />
                </mesh>
                <mesh geometry={geo.lapel} position={[-0.17, 0.0, -0.12]} castShadow>
                  <StyleSurfaceMaterial styleSpec={styleSpec} color={topColor} roughness={effFabricRough} metalness={effMetalness} />
                </mesh>
                <mesh geometry={geo.lapel} position={[0.17, 0.0, -0.12]} castShadow>
                  <StyleSurfaceMaterial styleSpec={styleSpec} color={topColor} roughness={effFabricRough} metalness={effMetalness} />
                </mesh>
                {outfit === 'suit' ? (
                  <mesh position={[0, -0.02, 0.04]} castShadow>
                    <boxGeometry args={[0.065, 0.36, 0.025]} />
                    <StyleSurfaceMaterial styleSpec={styleSpec} color={accentColor} roughness={0.35} metalness={0.18} />
                  </mesh>
                ) : null}
              </group>
            )
          ) : outfit === 'apron' ? (
            <group position={[0, 0.12, 0.155]}>
              <mesh position={[0, 0.06, 0]} castShadow>
                <boxGeometry args={[0.38, 0.56, 0.04]} />
                <meshStandardMaterial color="#FEF3C7" roughness={0.8} />
              </mesh>
              <mesh position={[0, 0.16, 0.022]} castShadow>
                <boxGeometry args={[0.22, 0.12, 0.02]} />
                <meshStandardMaterial color="#F59E0B" roughness={0.75} />
              </mesh>
              <mesh position={[-0.12, 0.42, -0.01]}>
                <boxGeometry args={[0.045, 0.22, 0.03]} />
                <meshStandardMaterial color="#FEF3C7" roughness={0.8} />
              </mesh>
              <mesh position={[0.12, 0.42, -0.01]}>
                <boxGeometry args={[0.045, 0.22, 0.03]} />
                <meshStandardMaterial color="#FEF3C7" roughness={0.8} />
              </mesh>
            </group>
          ) : (
            /* Hoodie ön cep + kapüşon yakası */
            <group>
              <mesh position={[0, isOrganicTorso ? 0.15 : 0.14, isOrganicTorso ? chestFrontZ + 0.008 : 0.145]} castShadow>
                <boxGeometry args={[isOrganicTorso ? 0.24 : 0.30, 0.16, 0.036]} />
                <StyleSurfaceMaterial styleSpec={styleSpec} color={topColor} roughness={effFabricRough} metalness={effMetalness} />
              </mesh>
              <mesh position={[0, 0.60, -0.05]} rotation={[0.22, 0, 0]} castShadow>
                <torusGeometry args={[0.15, 0.055, 10, 20]} />
                <StyleSurfaceMaterial styleSpec={styleSpec} color={topColor} roughness={effFabricRough} metalness={effMetalness} />
              </mesh>
              <mesh position={[-0.06, 0.44, isOrganicTorso ? chestFrontZ + 0.014 : 0.155]}>
                <cylinderGeometry args={[0.012, 0.012, 0.18, 8]} />
                <StyleSurfaceMaterial styleSpec={styleSpec} color={innerColor} roughness={effFabricRough} metalness={effMetalness * 0.4} />
              </mesh>
              <mesh position={[0.06, 0.44, isOrganicTorso ? chestFrontZ + 0.014 : 0.155]}>
                <cylinderGeometry args={[0.012, 0.012, 0.18, 8]} />
                <StyleSurfaceMaterial styleSpec={styleSpec} color={innerColor} roughness={effFabricRough} metalness={effMetalness * 0.4} />
              </mesh>
            </group>
          )}

          {/* SOL EKLEMLİ KOL */}
          <group position={[-0.33 * buildX, 0.52, 0]} rotation={[lArmRot[0], 0, lArmRot[1]]}>
            <mesh castShadow>
              <sphereGeometry args={[0.085, 12, 12]} />
              <StyleSurfaceMaterial styleSpec={styleSpec} color={outfit === 'chef' ? '#F8FAFC' : topColor} roughness={effFabricRough} metalness={effMetalness} />
            </mesh>
            <mesh position={[0, -0.14, 0]} castShadow>
              <capsuleGeometry args={[0.068, 0.18, 6, 10]} />
              <StyleSurfaceMaterial styleSpec={styleSpec} color={outfit === 'chef' ? '#F8FAFC' : topColor} roughness={effFabricRough} metalness={effMetalness} />
            </mesh>
            <group position={[0, -0.26, 0]} rotation={[lArmRot[2], 0, 0]}>
              <mesh position={[0, -0.12, 0]} castShadow>
                <capsuleGeometry args={[0.058, 0.16, 6, 10]} />
                <StyleSurfaceMaterial styleSpec={styleSpec} color={outfit === 'chef' ? '#F8FAFC' : topColor} roughness={effFabricRough} metalness={effMetalness} />
              </mesh>
              <mesh position={[0, -0.25, 0]} castShadow>
                <sphereGeometry args={[0.068, 12, 12]} />
                <StyleSurfaceMaterial styleSpec={styleSpec} color={skinColor} roughness={effSkinRough} metalness={isRobot ? 0.55 : effMetalness * 0.4} />
              </mesh>
              <HeldItem3D item={effLeftHeld} handSide="left" effPose={effPose} armPose={effLeftArmPose} styleSpec={styleSpec} customBlueprints={customBlueprints} frame={f} fps={fps} />
            </group>
          </group>

          {/* SAĞ EKLEMLİ KOL */}
          <group position={[0.33 * buildX, 0.52, 0]} rotation={[rArmRot[0], 0, rArmRot[1]]}>
            <mesh castShadow>
              <sphereGeometry args={[0.085, 12, 12]} />
              <StyleSurfaceMaterial styleSpec={styleSpec} color={outfit === 'chef' ? '#F8FAFC' : topColor} roughness={effFabricRough} metalness={effMetalness} />
            </mesh>
            <mesh position={[0, -0.14, 0]} castShadow>
              <capsuleGeometry args={[0.068, 0.18, 6, 10]} />
              <StyleSurfaceMaterial styleSpec={styleSpec} color={outfit === 'chef' ? '#F8FAFC' : topColor} roughness={effFabricRough} metalness={effMetalness} />
            </mesh>
            <group position={[0, -0.26, 0]} rotation={[rArmRot[2], 0, 0]}>
              <mesh position={[0, -0.12, 0]} castShadow>
                <capsuleGeometry args={[0.058, 0.16, 6, 10]} />
                <StyleSurfaceMaterial styleSpec={styleSpec} color={outfit === 'chef' ? '#F8FAFC' : topColor} roughness={effFabricRough} metalness={effMetalness} />
              </mesh>
              <mesh position={[0, -0.25, 0]} castShadow>
                <sphereGeometry args={[0.068, 12, 12]} />
                <StyleSurfaceMaterial styleSpec={styleSpec} color={skinColor} roughness={effSkinRough} metalness={isRobot ? 0.55 : effMetalness * 0.4} />
              </mesh>
              {/* ELDE TAŞINAN ÖYKÜ EŞYALARI (Sağ El) */}
              <HeldItem3D item={rightHandItem != null || (activeBeat && activeBeat.rightHandItem != null) ? effRightHeld : effectiveHeld} handSide="right" effPose={effPose} armPose={effRightArmPose} styleSpec={styleSpec} customBlueprints={customBlueprints} frame={f} fps={fps} />
            </group>
          </group>

          {/* ELDE TUTULAN 3D TELEFON (hold_phone / show_phone / tap_phone / answer_phone) */}
          {isPhonePose ? (() => {
            const pCfg = effPose === 'show_phone'
              ? { pos: [0.24, 0.48, 0.40], rot: [-0.05, 0.12, 0.0], sc: 0.96 }
              : effPose === 'tap_phone'
                ? { pos: [-0.12, 0.44, 0.42], rot: [-0.52, 0.22, -0.05], sc: 1.0 }
                : effPose === 'answer_phone'
                  ? { pos: [0.34, 0.88, 0.12], rot: [0.0, 1.38, 0.16], sc: 0.9 }
                  : { pos: [0.42, 0.48, 0.36], rot: [-0.18, -0.35, 0.08], sc: 1.0 };
            const glowCol = effPhoneTheme === 'security_alert' ? '#EF4444' : (effPhoneTheme === 'bank_deposit' ? '#10B981' : '#38BDF8');
            return (
              <group position={pCfg.pos} rotation={pCfg.rot} scale={pCfg.sc}>
                <mesh castShadow>
                  <boxGeometry args={[0.25, 0.44, 0.032]} />
                  <meshStandardMaterial color="#0F172A" roughness={0.25} metalness={0.75} />
                </mesh>
                <mesh position={[0, 0, 0.018]}>
                  <planeGeometry args={[0.22, 0.38]} />
                  <meshBasicMaterial map={phoneTex} />
                </mesh>
                <pointLight position={[0, 0.04, 0.22]} color={glowCol} intensity={1.2} distance={2.2} />
              </group>
            );
          })() : null}

          {/* MODÜLER AKSESUARLAR (Satchel Çanta / Halo Yaka / Sinyal Küresi) */}
          {accMap.satchel ? (
            <group>
              <mesh position={[0, 0.31, 0.15]} rotation={[0, 0, 0.68]} castShadow>
                <boxGeometry args={[0.055, 0.68, 0.03]} />
                <meshStandardMaterial color="#78350F" roughness={0.78} />
              </mesh>
              <mesh position={[0.28, 0.02, 0.02]} castShadow>
                <boxGeometry args={[0.16, 0.22, 0.20]} />
                <meshStandardMaterial color="#92400E" roughness={0.72} />
              </mesh>
              <mesh position={[0.355, 0.04, 0.02]}>
                <boxGeometry args={[0.02, 0.06, 0.06]} />
                <meshStandardMaterial color="#FACC15" metalness={0.8} roughness={0.25} />
              </mesh>
            </group>
          ) : null}
          {accMap.haloCollar ? (
            <mesh position={[0, 0.60, 0.02]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.24, 0.022, 10, 28]} />
              <meshStandardMaterial color={glowColor} emissive={glowColor} emissiveIntensity={1.6} />
            </mesh>
          ) : null}
          {(accMap.beaconGlow || pose === 'send_beacon') ? (
            <group position={pose === 'send_beacon' ? [0.36, 1.02, 0.26] : [0, 0.34, 0.18]}>
              <mesh>
                <sphereGeometry args={[pose === 'send_beacon' ? 0.085 : 0.055, 14, 14]} />
                <meshStandardMaterial color={glowColor} emissive={glowColor} emissiveIntensity={2.0 + Math.sin(t * 7) * 0.55} />
              </mesh>
              <pointLight color={glowColor} intensity={pose === 'send_beacon' ? 2.2 : 0.9} distance={4.0} />
            </group>
          ) : null}

          {/* BOYUN & HEYKELSİ 3D KAFA */}
          <mesh position={[0, 0.66, 0]} castShadow>
            <cylinderGeometry args={[0.095, 0.11, 0.14, 14]} />
            <meshStandardMaterial color={skinColor} roughness={0.55} metalness={isRobot ? 0.5 : 0.02} />
          </mesh>

          <group
            position={[0, 0.94 + breath * 0.5, 0]}
            scale={[charHeadSc, charHeadSc, charHeadSc]}
            rotation={[
              headTiltX + (coverMimic === 'jaw_drop_shock' || coverMimic === 'mind_blown' ? -0.06 : 0),
              finalHeadTurnY + headIdle + reachHeadTurnY,
              Number(headRollZ) || 0
            ]}
          >
            {accBlueprint && accObj && accObj.mountPoint === 'head' ? (() => {
              const isGlassesAcc = /(glasses|gozluk|gözlük|spectacles|sunglasses)/i.test(accObj.id);
              const isBandAcc = /(headband|bandana|sweatband|sac_bandi|saç_bandı)/i.test(accObj.id);
              const accPos = isGlassesAcc ? [0, 0.045, 0.24] : (isBandAcc ? [0, 0.16, 0.0] : [0, 0.30, 0]);
              const accScale = isGlassesAcc ? 0.34 : (isBandAcc ? 0.44 : 0.38);
              return (
                <group position={accPos}>
                  <CustomBlueprintProp3D spec={accBlueprint} position={[0, 0, 0]} placement="tabletop" scale={accScale} frame={f} fps={fps} />
                </group>
              );
            })() : null}
            {/* Stilize Kafa (style'a göre kutu / oval + toon outline) */}
            <mesh geometry={activeHeadGeo} scale={styleSpec.headScale} castShadow receiveShadow>
              <StyleSurfaceMaterial
                styleSpec={styleSpec}
                color={skinColor}
                roughness={effSkinRough}
                metalness={isRobot ? 0.65 : (styleSpec.metalness * 0.5)}
              />
            </mesh>
            {styleSpec.outline ? (
              <mesh
                geometry={activeHeadGeo}
                scale={[styleSpec.headScale[0] * 1.075, styleSpec.headScale[1] * 1.075, styleSpec.headScale[2] * 1.075]}
              >
                <meshBasicMaterial color="#090D16" side={THREE.BackSide} />
              </mesh>
            ) : null}

            {/* Mind-Blown 3D Şok Kıvılcımları (sadece kapak mimiğinde) */}
            {coverMimic === 'mind_blown' ? (
              <>
                {[[-0.36, 0.34, 0.14, 0.72, '#FDE047'], [-0.18, 0.46, 0.12, 0.28, '#22D3EE'], [0.18, 0.46, 0.12, -0.28, '#FDE047'], [0.36, 0.34, 0.14, -0.72, '#22D3EE']].map(([sx, sy, sz, sr, sc], si) => (
                  <mesh key={`mb-${si}`} position={[sx, sy, sz]} rotation={[0, 0, sr]}>
                    <coneGeometry args={[0.042, 0.16, 6]} />
                    <meshBasicMaterial color={sc} />
                  </mesh>
                ))}
              </>
            ) : null}

            {/* Parlak 3D Ter Damlaları (jaw_drop_shock & panicked_sweat) */}
            {(coverMimic === 'jaw_drop_shock' || coverMimic === 'panicked_sweat') ? (
              <group position={[0.265, 0.12, 0.22]} rotation={[0, 0, -0.24]}>
                <mesh position={[0, -0.02, 0]}>
                  <sphereGeometry args={[0.042, 12, 12]} />
                  <meshStandardMaterial color="#38BDF8" emissive="#0EA5E9" emissiveIntensity={0.65} roughness={0.08} metalness={0.18} />
                </mesh>
                <mesh position={[0, 0.04, 0]}>
                  <coneGeometry args={[0.036, 0.08, 12]} />
                  <meshStandardMaterial color="#38BDF8" emissive="#0EA5E9" emissiveIntensity={0.65} roughness={0.08} metalness={0.18} />
                </mesh>
                <mesh position={[-0.012, -0.01, 0.036]}>
                  <sphereGeometry args={[0.012, 8, 8]} />
                  <meshBasicMaterial color="#FFFFFF" />
                </mesh>
              </group>
            ) : null}
            {coverMimic === 'panicked_sweat' ? (
              <group position={[-0.275, 0.06, 0.21]} rotation={[0, 0, 0.22]} scale={0.78}>
                <mesh position={[0, -0.02, 0]}>
                  <sphereGeometry args={[0.042, 12, 12]} />
                  <meshStandardMaterial color="#38BDF8" emissive="#0EA5E9" emissiveIntensity={0.65} roughness={0.08} />
                </mesh>
                <mesh position={[0, 0.04, 0]}>
                  <coneGeometry args={[0.036, 0.08, 12]} />
                  <meshStandardMaterial color="#38BDF8" emissive="#0EA5E9" emissiveIntensity={0.65} roughness={0.08} />
                </mesh>
              </group>
            ) : null}

            {/* Kulaklar / Uzaylı Yüzgeç Kulaklar */}
            {accMap.earFins || isAlien ? (
              <>
                <mesh position={[-0.34, 0.02, -0.02]} rotation={[0.1, -0.25, 0.42]} scale={[0.45, 1.15, 0.6]} castShadow>
                  <coneGeometry args={[0.09, 0.22, 10]} />
                  <meshStandardMaterial color={glowColor} emissive={glowColor} emissiveIntensity={0.28} transparent opacity={0.92} roughness={0.35} />
                </mesh>
                <mesh position={[0.34, 0.02, -0.02]} rotation={[0.1, 0.25, -0.42]} scale={[0.45, 1.15, 0.6]} castShadow>
                  <coneGeometry args={[0.09, 0.22, 10]} />
                  <meshStandardMaterial color={glowColor} emissive={glowColor} emissiveIntensity={0.28} transparent opacity={0.92} roughness={0.35} />
                </mesh>
              </>
            ) : (
              <>
                <mesh position={[-0.29, -0.02, 0]} scale={[0.6, 1.0, 0.7]} castShadow>
                  <sphereGeometry args={[0.065, 10, 10]} />
                  <meshStandardMaterial color={skinColor} roughness={0.55} metalness={isRobot ? 0.5 : 0} />
                </mesh>
                <mesh position={[0.29, -0.02, 0]} scale={[0.6, 1.0, 0.7]} castShadow>
                  <sphereGeometry args={[0.065, 10, 10]} />
                  <meshStandardMaterial color={skinColor} roughness={0.55} metalness={isRobot ? 0.5 : 0} />
                </mesh>
              </>
            )}

            {/* Parlayan Antenler (Uzaylı / Robot veya aksesuarlı karakter) */}
            {(accMap.antennae || isAlien || isRobot) ? (
              <>
                {[-0.12, 0.12].map((ax, ai) => {
                  const sway = Math.sin(t * 3.1 + ai * 1.4) * 0.08;
                  return (
                    <group key={`ant-${ai}`} position={[ax, 0.26, -0.02]} rotation={[sway, 0, ai === 0 ? 0.22 + sway * 0.5 : -0.22 - sway * 0.5]}>
                      <mesh position={[0, 0.13, 0]}>
                        <cylinderGeometry args={[0.012, 0.018, 0.26, 8]} />
                        <meshStandardMaterial color={isRobot ? '#64748B' : skinColor} roughness={0.4} metalness={isRobot ? 0.8 : 0.08} />
                      </mesh>
                      <mesh position={[0, 0.28, 0]}>
                        <sphereGeometry args={[0.042, 12, 12]} />
                        <meshStandardMaterial color={glowColor} emissive={glowColor} emissiveIntensity={1.65 + Math.sin(t * 4.2 + ai) * 0.35} />
                      </mesh>
                    </group>
                  );
                })}
              </>
            ) : null}

            {/* Tatlı 3D Burun + Yanak Allığı / Parlayan Çiller */}
            <mesh position={[0, -0.035, 0.245]}>
              <sphereGeometry args={[0.032, 10, 10]} />
              <meshStandardMaterial color={skinColor} roughness={0.48} />
            </mesh>
            <mesh position={[-0.145, -0.075, 0.228]} scale={[1.25, 0.68, 0.3]}>
              <sphereGeometry args={[0.042, 10, 10]} />
              <meshStandardMaterial color={isAlien ? glowColor : '#F43F5E'} transparent opacity={coverMimic === 'crazy_excited' ? 0.56 : (isAlien ? 0.42 : 0.32)} roughness={0.8} />
            </mesh>
            <mesh position={[0.145, -0.075, 0.228]} scale={[1.25, 0.68, 0.3]}>
              <sphereGeometry args={[0.042, 10, 10]} />
              <meshStandardMaterial color={isAlien ? glowColor : '#F43F5E'} transparent opacity={coverMimic === 'crazy_excited' ? 0.56 : (isAlien ? 0.42 : 0.32)} roughness={0.8} />
            </mesh>
            {accMap.freckles ? (
              <>
                {[[-0.16, -0.04], [-0.11, -0.06], [0.16, -0.04], [0.11, -0.06]].map(([fx, fy], fi) => (
                  <mesh key={`fr-${fi}`} position={[fx, fy, 0.242]}>
                    <sphereGeometry args={[0.011, 8, 8]} />
                    <meshStandardMaterial color={isAlien ? '#FEF08A' : '#B45309'} emissive={isAlien ? '#FEF08A' : '#000000'} emissiveIntensity={isAlien ? 0.9 : 0} />
                  </mesh>
                ))}
              </>
            ) : null}

            {/* BÜYÜK PARLAK YARI-GERÇEKÇİ GÖZLER + KAPAK MİMİKLERİ */}
            {(() => {
              let lScale = [1, leftEyeScaleY, 1];
              let rScale = [1, rightEyeScaleY, 1];
              let irisSc = 1.0;
              let lk = effLook;
              let bLY = 0.135 + eyeBrowYOffset;
              let bRY = 0.135 + eyeBrowYOffset;
              let bLR = eyeBrowRotL;
              let bRR = eyeBrowRotR;
              let bThick = 0.022;
              let bWidth = 0.10;
              if (coverMimic === 'jaw_drop_shock') {
                lScale = [1.34, 1.44, 1.05]; rScale = [1.34, 1.44, 1.05];
                irisSc = 0.72; bLY = 0.172; bRY = 0.172; bLR = 0.34; bRR = -0.34; bThick = 0.032; bWidth = 0.12;
              } else if (coverMimic === 'mind_blown') {
                lScale = [1.38, 1.42, 1.05]; rScale = [1.38, 1.42, 1.05];
                irisSc = 0.78; bLY = 0.178; bRY = 0.178; bLR = 0.30; bRR = -0.30; bThick = 0.032; bWidth = 0.12;
              } else if (coverMimic === 'suspicious_rock') {
                lScale = [1.06, 0.52, 1.0]; rScale = [1.32, 1.38, 1.05];
                irisSc = 0.88; lk = [0.022, 0.006]; bLY = 0.114; bRY = 0.180; bLR = -0.22; bRR = -0.28; bThick = 0.032; bWidth = 0.125;
              } else if (coverMimic === 'crazy_excited') {
                lScale = [1.30, 1.36, 1.05]; rScale = [1.30, 1.36, 1.05];
                irisSc = 1.02; bLY = 0.162; bRY = 0.162; bLR = 0.18; bRR = -0.18; bThick = 0.030; bWidth = 0.115;
              } else if (coverMimic === 'panicked_sweat') {
                lScale = [1.34, 1.42, 1.05]; rScale = [1.34, 1.42, 1.05];
                irisSc = 0.74; lk = [-0.022, -0.006]; bLY = 0.158; bRY = 0.158; bLR = 0.38; bRR = -0.38; bThick = 0.030; bWidth = 0.12;
              } else if (coverMimic === 'sly_secret') {
                lScale = [1.14, 0.72, 1.0]; rScale = [1.14, 0.76, 1.0];
                irisSc = 0.92; lk = [0.022, 0.0]; bLY = 0.122; bRY = 0.162; bLR = -0.14; bRR = -0.20; bThick = 0.030; bWidth = 0.115;
              } else if (effExpression === 'shocked') {
                lScale = [1.20, leftEyeScaleY, 1.04]; rScale = [1.20, rightEyeScaleY, 1.04];
                irisSc = 0.80; bLY += 0.022; bRY += 0.022; bThick = 0.026;
              } else if (effExpression === 'worried') {
                lScale = [1.14, leftEyeScaleY, 1.02]; rScale = [1.14, rightEyeScaleY, 1.02];
                irisSc = 0.86; bThick = 0.025;
              } else if (effExpression === 'angry') {
                bThick = 0.030;
              }
              const hasWideEye = Boolean(coverMimic || effExpression === 'shocked' || effExpression === 'worried');
              const irisZ = hasWideEye ? 0.044 : 0.032;
              const hiZ = hasWideEye ? 0.072 : 0.060;
              return (
                <>
                  <group position={[-0.105, 0.045, 0.225]} scale={lScale}>
                    <mesh>
                      <sphereGeometry args={[0.056, 14, 14]} />
                      <meshStandardMaterial color={isRobot ? '#0F172A' : '#FFFFFF'} roughness={0.18} />
                    </mesh>
                    <mesh position={[lk[0], lk[1], irisZ]} scale={irisSc}>
                      <sphereGeometry args={[0.036, 12, 12]} />
                      <meshStandardMaterial color={eyeIrisColor} emissive={isRobot ? glowColor : '#000000'} emissiveIntensity={isRobot ? 1.4 : 0} roughness={0.08} metalness={0.25} />
                    </mesh>
                    <mesh position={[lk[0] + 0.012, lk[1] + 0.014, hiZ]}>
                      <sphereGeometry args={[coverMimic === 'mind_blown' ? 0.013 : 0.011, 8, 8]} />
                      <meshBasicMaterial color={coverMimic === 'mind_blown' ? '#FEF08A' : '#FFFFFF'} />
                    </mesh>
                    <mesh position={[lk[0] - 0.010, lk[1] - 0.012, hiZ]}>
                      <sphereGeometry args={[0.006, 8, 8]} />
                      <meshBasicMaterial color="#BAE6FD" />
                    </mesh>
                  </group>
                  <group position={[0.105, 0.045, 0.225]} scale={rScale}>
                    <mesh>
                      <sphereGeometry args={[0.056, 14, 14]} />
                      <meshStandardMaterial color={isRobot ? '#0F172A' : '#FFFFFF'} roughness={0.18} />
                    </mesh>
                    <mesh position={[lk[0], lk[1], irisZ]} scale={irisSc}>
                      <sphereGeometry args={[0.036, 12, 12]} />
                      <meshStandardMaterial color={eyeIrisColor} emissive={isRobot ? glowColor : '#000000'} emissiveIntensity={isRobot ? 1.4 : 0} roughness={0.08} metalness={0.25} />
                    </mesh>
                    <mesh position={[lk[0] + 0.012, lk[1] + 0.014, hiZ]}>
                      <sphereGeometry args={[coverMimic === 'mind_blown' ? 0.013 : 0.011, 8, 8]} />
                      <meshBasicMaterial color={coverMimic === 'mind_blown' ? '#FEF08A' : '#FFFFFF'} />
                    </mesh>
                    <mesh position={[lk[0] - 0.010, lk[1] - 0.012, hiZ]}>
                      <sphereGeometry args={[0.006, 8, 8]} />
                      <meshBasicMaterial color="#BAE6FD" />
                    </mesh>
                  </group>
                  {accMap.monocle ? (
                    <group position={[0.108, 0.045, 0.262]}>
                      <mesh>
                        <torusGeometry args={[0.072, 0.012, 8, 22]} />
                        <meshStandardMaterial color="#FACC15" metalness={0.9} roughness={0.18} />
                      </mesh>
                      <mesh>
                        <circleGeometry args={[0.068, 18]} />
                        <meshStandardMaterial color="#BAE6FD" transparent opacity={0.22} roughness={0.08} metalness={0.5} />
                      </mesh>
                      <mesh position={[0.072, -0.10, 0]}><boxGeometry args={[0.008, 0.20, 0.008]} /><meshStandardMaterial color="#FACC15" metalness={0.9} /></mesh>
                    </group>
                  ) : null}

                  {/* Kaşlar */}
                  <mesh position={[-0.105, bLY, 0.242]} rotation={[0, 0, bLR]}>
                    <boxGeometry args={[bWidth, bThick, 0.028]} />
                    <meshStandardMaterial color={hairColor} roughness={0.6} />
                  </mesh>
                  <mesh position={[0.105, bRY, 0.242]} rotation={[0, 0, bRR]}>
                    <boxGeometry args={[bWidth, bThick, 0.028]} />
                    <meshStandardMaterial color={hairColor} roughness={0.6} />
                  </mesh>
                </>
              );
            })()}

            {/* Ağız (kapak mimikleri -> devasa komik/şaşkın ifadeler!) */}
            {(coverMimic === 'jaw_drop_shock' || coverMimic === 'mind_blown') ? (
              <group position={[0, -0.145, 0.236]}>
                <mesh rotation={[Math.PI / 2, 0, 0]} scale={[0.96, 1.0, coverMimic === 'jaw_drop_shock' ? 1.25 : 1.08]}>
                  <cylinderGeometry args={[0.068, 0.068, 0.044, 20]} />
                  <meshStandardMaterial color="#450A0A" roughness={0.35} />
                </mesh>
                <mesh position={[0, 0.044, 0.018]}>
                  <boxGeometry args={[0.092, 0.024, 0.016]} />
                  <meshStandardMaterial color="#FFFFFF" roughness={0.25} />
                </mesh>
                <mesh position={[0, -0.040, 0.016]}>
                  <sphereGeometry args={[0.036, 12, 10]} />
                  <meshStandardMaterial color="#FB7185" roughness={0.45} />
                </mesh>
              </group>
            ) : coverMimic === 'crazy_excited' ? (
              <group position={[0, -0.132, 0.242]}>
                <mesh scale={[1.38, 0.85, 0.38]}>
                  <sphereGeometry args={[0.072, 18, 14]} />
                  <meshStandardMaterial color="#581C1C" roughness={0.35} />
                </mesh>
                <mesh position={[0, 0.026, 0.024]}>
                  <boxGeometry args={[0.148, 0.026, 0.016]} />
                  <meshStandardMaterial color="#FFFFFF" roughness={0.22} />
                </mesh>
                <mesh position={[0, -0.030, 0.022]} scale={[1.25, 0.72, 0.65]}>
                  <sphereGeometry args={[0.038, 12, 10]} />
                  <meshStandardMaterial color="#FB7185" roughness={0.45} />
                </mesh>
              </group>
            ) : coverMimic === 'panicked_sweat' ? (
              <group position={[0, -0.145, 0.240]}>
                <mesh>
                  <boxGeometry args={[0.185, 0.072, 0.024]} />
                  <meshStandardMaterial color="#090D16" roughness={0.4} />
                </mesh>
                <mesh position={[0, 0, 0.008]}>
                  <boxGeometry args={[0.165, 0.052, 0.02]} />
                  <meshStandardMaterial color="#FFFFFF" roughness={0.2} />
                </mesh>
                <mesh position={[0, 0, 0.020]}>
                  <boxGeometry args={[0.165, 0.008, 0.008]} />
                  <meshStandardMaterial color="#334155" />
                </mesh>
                {[-0.042, 0, 0.042].map((tx, ti) => (
                  <mesh key={`th-${ti}`} position={[tx, 0, 0.020]}>
                    <boxGeometry args={[0.007, 0.052, 0.008]} />
                    <meshStandardMaterial color="#334155" />
                  </mesh>
                ))}
              </group>
            ) : (coverMimic === 'suspicious_rock' || coverMimic === 'sly_secret') ? (
              <group position={[0.015, -0.142, 0.240]} rotation={[0, 0, 0.24]}>
                <mesh rotation={[0, 0, Math.PI]}>
                  <torusGeometry args={[0.056, 0.013, 8, 16, Math.PI * 0.88]} />
                  <meshStandardMaterial color="#7C2D12" roughness={0.45} />
                </mesh>
              </group>
            ) : effTalking ? (
              <group position={[0, -0.145, 0.236]} scale={[1, talkOpen, 1]}>
                <mesh>
                  <boxGeometry args={[0.105, 0.062, 0.025]} />
                  <meshStandardMaterial color="#581C1C" roughness={0.4} />
                </mesh>
                <mesh position={[0, -0.015, 0.008]}>
                  <boxGeometry args={[0.068, 0.024, 0.02]} />
                  <meshStandardMaterial color="#FB7185" roughness={0.5} />
                </mesh>
              </group>
            ) : effExpression === 'shocked' ? (
              <group position={[0, -0.148, 0.238]}>
                <mesh rotation={[Math.PI / 2, 0, 0]} scale={[0.92, 1.0, 1.15]}>
                  <cylinderGeometry args={[0.062, 0.062, 0.038, 18]} />
                  <meshStandardMaterial color="#450A0A" roughness={0.35} />
                </mesh>
                <mesh position={[0, 0.036, 0.016]}>
                  <boxGeometry args={[0.082, 0.022, 0.014]} />
                  <meshStandardMaterial color="#FFFFFF" roughness={0.22} />
                </mesh>
                <mesh position={[0, -0.032, 0.015]}>
                  <sphereGeometry args={[0.032, 10, 8]} />
                  <meshStandardMaterial color="#FB7185" roughness={0.45} />
                </mesh>
              </group>
            ) : (effExpression === 'happy' || isFullLaughPose) ? (
              <group position={[0, -0.140, 0.240]}>
                <mesh scale={[isFullLaughPose ? 1.36 : 1.16, isFullLaughPose ? 0.92 : 0.66, 0.36]}>
                  <sphereGeometry args={[0.068, 16, 12]} />
                  <meshStandardMaterial color="#581C1C" roughness={0.38} />
                </mesh>
                <mesh position={[0, 0.022, 0.022]}>
                  <boxGeometry args={[isFullLaughPose ? 0.132 : 0.112, 0.022, 0.014]} />
                  <meshStandardMaterial color="#FFFFFF" roughness={0.22} />
                </mesh>
                <mesh position={[0, -0.024, 0.020]} scale={[1.18, 0.70, 0.58]}>
                  <sphereGeometry args={[0.034, 10, 8]} />
                  <meshStandardMaterial color="#FB7185" roughness={0.45} />
                </mesh>
              </group>
            ) : effExpression === 'worried' && effPose === 'lean_forward_sit' ? (
              <group position={[0, -0.148, 0.240]}>
                <mesh>
                  <boxGeometry args={[0.148, 0.056, 0.022]} />
                  <meshStandardMaterial color="#090D16" roughness={0.4} />
                </mesh>
                <mesh position={[0, 0, 0.008]}>
                  <boxGeometry args={[0.130, 0.038, 0.018]} />
                  <meshStandardMaterial color="#FFFFFF" roughness={0.2} />
                </mesh>
                <mesh position={[0, 0, 0.018]}>
                  <boxGeometry args={[0.130, 0.007, 0.008]} />
                  <meshStandardMaterial color="#334155" />
                </mesh>
              </group>
            ) : effExpression === 'angry' ? (
              <group position={[0, -0.150, 0.240]}>
                <mesh scale={[1.15, 0.72, 0.34]}>
                  <sphereGeometry args={[0.064, 14, 10]} />
                  <meshStandardMaterial color="#450A0A" roughness={0.38} />
                </mesh>
                <mesh position={[0, 0.020, 0.018]}>
                  <boxGeometry args={[0.104, 0.020, 0.014]} />
                  <meshStandardMaterial color="#FFFFFF" roughness={0.22} />
                </mesh>
              </group>
            ) : effExpression === 'worried' ? (
              <mesh position={[0, -0.152, 0.238]} rotation={[0, 0, 0.14]}>
                <boxGeometry args={[0.098, 0.020, 0.02]} />
                <meshStandardMaterial color="#7C2D12" roughness={0.5} />
              </mesh>
            ) : (
              <mesh position={[0, -0.145, 0.238]}>
                <boxGeometry args={[0.088, 0.015, 0.02]} />
                <meshStandardMaterial color="#7C2D12" roughness={0.5} />
              </mesh>
            )}

            {/* 3D Sakal / Bıyık (Komedi Karakter Çeşitliliği) */}
            {facialHair === 'mustache' ? (
              <mesh position={[0, coverMimic ? -0.068 : -0.088, 0.252]} castShadow>
                <boxGeometry args={[0.17, 0.038, 0.036]} />
                <meshStandardMaterial color={hairColor} roughness={0.78} />
              </mesh>
            ) : facialHair === 'curled_mustache' ? (
              <group position={[0, coverMimic ? -0.066 : -0.086, 0.254]}>
                <mesh castShadow>
                  <boxGeometry args={[0.145, 0.034, 0.036]} />
                  <meshStandardMaterial color={hairColor} roughness={0.78} />
                </mesh>
                <mesh position={[-0.095, 0.018, 0]} rotation={[0, 0, -0.78]} castShadow>
                  <capsuleGeometry args={[0.020, 0.068, 6, 10]} />
                  <meshStandardMaterial color={hairColor} roughness={0.78} />
                </mesh>
                <mesh position={[0.095, 0.018, 0]} rotation={[0, 0, 0.78]} castShadow>
                  <capsuleGeometry args={[0.020, 0.068, 6, 10]} />
                  <meshStandardMaterial color={hairColor} roughness={0.78} />
                </mesh>
              </group>
            ) : facialHair === 'full_beard' ? (
              <group position={[0, -0.145, 0.172]}>
                {/* Yumuşak yuvarlatılmış çene sakalı (kutu/U-çerçeve yok) */}
                <mesh position={[0, -0.052, 0.018]} scale={[1.28, 0.72, 0.68]} castShadow>
                  <sphereGeometry args={[0.21, 18, 14]} />
                  <meshStandardMaterial color={hairColor} roughness={0.86} />
                </mesh>
                <mesh position={[0, -0.118, 0.008]} scale={[0.96, 0.64, 0.62]} castShadow>
                  <sphereGeometry args={[0.16, 16, 12]} />
                  <meshStandardMaterial color={hairColor} roughness={0.88} />
                </mesh>
                {/* İncelen yumuşak yanak favorileri */}
                <mesh position={[-0.232, 0.068, -0.012]} rotation={[0, 0, -0.12]} castShadow>
                  <capsuleGeometry args={[0.044, 0.13, 8, 12]} />
                  <meshStandardMaterial color={hairColor} roughness={0.86} />
                </mesh>
                <mesh position={[0.232, 0.068, -0.012]} rotation={[0, 0, 0.12]} castShadow>
                  <capsuleGeometry args={[0.044, 0.13, 8, 12]} />
                  <meshStandardMaterial color={hairColor} roughness={0.86} />
                </mesh>
                {/* Yumuşak bıyık kıvrımı */}
                <mesh position={[0, 0.062, 0.088]} rotation={[0, 0, Math.PI / 2]} castShadow>
                  <capsuleGeometry args={[0.022, 0.14, 6, 10]} />
                  <meshStandardMaterial color={hairColor} roughness={0.82} />
                </mesh>
              </group>
            ) : facialHair === 'goatee' ? (
              <group position={[0, -0.095, 0.248]}>
                <mesh castShadow>
                  <boxGeometry args={[0.14, 0.032, 0.03]} />
                  <meshStandardMaterial color={hairColor} roughness={0.8} />
                </mesh>
                <mesh position={[0, -0.115, -0.008]} castShadow>
                  <boxGeometry args={[0.095, 0.095, 0.04]} />
                  <meshStandardMaterial color={hairColor} roughness={0.82} />
                </mesh>
              </group>
            ) : facialHair === 'stubble' ? (
              <mesh position={[0, -0.155, 0.215]}>
                <boxGeometry args={[0.46, 0.16, 0.09]} />
                <meshStandardMaterial color={hairColor} transparent opacity={0.24} roughness={0.95} />
              </mesh>
            ) : null}

            {/* 3D Gözlük */}
            {glasses !== 'none' ? (
              <group position={[0, 0.045, 0.26]}>
                <mesh position={[-0.11, 0, 0]}>
                  {glasses === 'round'
                    ? <torusGeometry args={[0.074, 0.013, 8, 22]} />
                    : <boxGeometry args={[0.15, 0.018, 0.02]} />}
                  <meshStandardMaterial color="#0F172A" roughness={0.25} metalness={0.75} />
                </mesh>
                {glasses === 'square' || glasses === 'sunglasses' ? (
                  <group position={[-0.11, 0, 0]}>
                    <mesh geometry={geo.glassesLens}>
                      <meshStandardMaterial
                        color={glasses === 'sunglasses' ? '#090D16' : '#E0F2FE'}
                        transparent
                        opacity={glasses === 'sunglasses' ? 0.94 : 0.18}
                        roughness={0.05}
                        metalness={glasses === 'sunglasses' ? 0.85 : 0.4}
                      />
                    </mesh>
                    <mesh position={[0, -0.065, 0]}><boxGeometry args={[0.15, 0.016, 0.02]} /><meshStandardMaterial color="#0F172A" metalness={0.75} roughness={0.25} /></mesh>
                    <mesh position={[-0.07, 0, 0]}><boxGeometry args={[0.016, 0.13, 0.02]} /><meshStandardMaterial color="#0F172A" metalness={0.75} roughness={0.25} /></mesh>
                    <mesh position={[0.07, 0, 0]}><boxGeometry args={[0.016, 0.13, 0.02]} /><meshStandardMaterial color="#0F172A" metalness={0.75} roughness={0.25} /></mesh>
                  </group>
                ) : null}
                <mesh position={[0.11, 0, 0]}>
                  {glasses === 'round'
                    ? <torusGeometry args={[0.074, 0.013, 8, 22]} />
                    : <boxGeometry args={[0.15, 0.018, 0.02]} />}
                  <meshStandardMaterial color="#0F172A" roughness={0.25} metalness={0.75} />
                </mesh>
                {glasses === 'square' || glasses === 'sunglasses' ? (
                  <group position={[0.11, 0, 0]}>
                    <mesh geometry={geo.glassesLens}>
                      <meshStandardMaterial
                        color={glasses === 'sunglasses' ? '#090D16' : '#E0F2FE'}
                        transparent
                        opacity={glasses === 'sunglasses' ? 0.94 : 0.18}
                        roughness={0.05}
                        metalness={glasses === 'sunglasses' ? 0.85 : 0.4}
                      />
                    </mesh>
                    <mesh position={[0, -0.065, 0]}><boxGeometry args={[0.15, 0.016, 0.02]} /><meshStandardMaterial color="#0F172A" metalness={0.75} roughness={0.25} /></mesh>
                    <mesh position={[-0.07, 0, 0]}><boxGeometry args={[0.016, 0.13, 0.02]} /><meshStandardMaterial color="#0F172A" metalness={0.75} roughness={0.25} /></mesh>
                    <mesh position={[0.07, 0, 0]}><boxGeometry args={[0.016, 0.13, 0.02]} /><meshStandardMaterial color="#0F172A" metalness={0.75} roughness={0.25} /></mesh>
                  </group>
                ) : null}
                <mesh position={[0, 0.01, 0]}>
                  <boxGeometry args={[0.07, 0.016, 0.018]} />
                  <meshStandardMaterial color="#0F172A" metalness={0.75} roughness={0.25} />
                </mesh>
              </group>
            ) : null}

            {/* 3D SAÇ STİLLERİ (Kask/Şapka altında tepe saç taşmasını engelle) */}
            {hairStyle === 'bald' && effectiveAgeRole === 'elder' && headwear === 'none' ? (
              <group>
                <mesh position={[-0.27, 0.04, -0.05]} castShadow><sphereGeometry args={[0.095, 10, 10]} /><meshStandardMaterial color={hairColor} roughness={0.82} /></mesh>
                <mesh position={[0.27, 0.04, -0.05]} castShadow><sphereGeometry args={[0.095, 10, 10]} /><meshStandardMaterial color={hairColor} roughness={0.82} /></mesh>
                <mesh position={[0, 0.02, -0.22]} castShadow><boxGeometry args={[0.42, 0.14, 0.12]} /><meshStandardMaterial color={hairColor} roughness={0.82} /></mesh>
              </group>
            ) : hairStyle !== 'none' && hairStyle !== 'bald' && headwear !== 'headscarf' ? (
              <group>
                {headwear === 'none' || headwear === 'headband' || headwear === 'crown' || headwear === 'bow' ? (
                  styleSpec.headType === 'oval' ? (
                    <group>
                      <mesh
                        geometry={geo.hairDome}
                        position={[0, 0.035, -0.02]}
                        rotation={[-0.24, 0, 0]}
                        scale={[styleSpec.headScale[0] * 1.04, styleSpec.headScale[1] * 1.05, styleSpec.headScale[2] * 1.04]}
                        castShadow
                      >
                        <StyleSurfaceMaterial styleSpec={styleSpec} color={hairColor} roughness={Math.max(0.25, effFabricRough)} metalness={effMetalness * 0.4} />
                      </mesh>
                      <mesh position={[0, 0.245, 0.14]} scale={[1.25, 0.34, 0.42]} castShadow>
                        <sphereGeometry args={[0.16, 14, 10]} />
                        <StyleSurfaceMaterial styleSpec={styleSpec} color={hairColor} roughness={Math.max(0.25, effFabricRough)} metalness={effMetalness * 0.4} />
                      </mesh>
                    </group>
                  ) : (
                    <mesh geometry={geo.hairTop} position={[0, 0.21, -0.02]} castShadow>
                      <StyleSurfaceMaterial styleSpec={styleSpec} color={hairColor} roughness={Math.max(0.25, effFabricRough)} metalness={effMetalness * 0.4} />
                    </mesh>
                  )
                ) : null}
                {hairStyle === 'bun' && (headwear === 'none' || headwear === 'headband' || headwear === 'bow') ? (
                  <mesh position={[0, 0.29, -0.22]} castShadow>
                    <sphereGeometry args={[0.115, 14, 12]} />
                    <StyleSurfaceMaterial styleSpec={styleSpec} color={hairColor} roughness={Math.max(0.25, effFabricRough)} metalness={effMetalness * 0.4} />
                  </mesh>
                ) : null}
                {hairStyle === 'side_part' && (headwear === 'none' || headwear === 'bow') ? (
                  <mesh position={[0.08, 0.23, 0.18]} rotation={[0.14, 0, -0.18]} castShadow>
                    <boxGeometry args={[0.42, 0.095, 0.14]} />
                    <meshStandardMaterial color={hairColor} roughness={0.72} />
                  </mesh>
                ) : null}
                {hairStyle === 'twin_buns' && (headwear === 'none' || headwear === 'bow' || headwear === 'headband') ? (
                  <>
                    <mesh position={[-0.28, 0.24, -0.04]} castShadow><sphereGeometry args={[0.135, 12, 12]} /><meshStandardMaterial color={hairColor} roughness={0.75} /></mesh>
                    <mesh position={[0.28, 0.24, -0.04]} castShadow><sphereGeometry args={[0.135, 12, 12]} /><meshStandardMaterial color={hairColor} roughness={0.75} /></mesh>
                  </>
                ) : null}
                {hairStyle === 'spiky' && headwear === 'none' ? (
                  <group position={[0, 0.30, 0.02]}>
                    {[-0.14, 0, 0.14].map((sx, idx) => (
                      <mesh key={idx} position={[sx, 0.05, 0.04]} rotation={[0.32, 0, -sx * 0.8]} castShadow>
                        <coneGeometry args={[0.095, 0.22, 8]} />
                        <meshStandardMaterial color={hairColor} roughness={0.72} />
                      </mesh>
                    ))}
                  </group>
                ) : null}
                {hairStyle === 'curly' && (headwear === 'none' || headwear === 'headband' || headwear === 'crown') ? (
                  <group position={[0, 0.25, 0]}>
                    {[
                      [-0.18, 0.04, 0.10], [0, 0.08, 0.12], [0.18, 0.04, 0.10],
                      [-0.24, 0.0, -0.04], [0, 0.09, -0.05], [0.24, 0.0, -0.04],
                      [-0.16, 0.02, -0.18], [0.16, 0.02, -0.18]
                    ].map((pos, idx) => (
                      <mesh key={idx} position={pos} castShadow>
                        <sphereGeometry args={[0.12, 10, 10]} />
                        <meshStandardMaterial color={hairColor} roughness={0.78} />
                      </mesh>
                    ))}
                  </group>
                ) : null}
                {hairStyle === 'bob' || hairStyle === 'long' ? (
                  <group>
                    <mesh geometry={geo.hairBack} position={[0, 0.02, -0.19]} castShadow>
                      <meshStandardMaterial color={hairColor} roughness={0.72} />
                    </mesh>
                    {!(headwear === 'iron_helmet' || headwear === 'horned_helmet' || headwear === 'explorer_hat') ? (
                      <>
                        <mesh position={[-0.27, -0.02, 0.05]} castShadow>
                          <boxGeometry args={[0.09, 0.34, 0.24]} />
                          <meshStandardMaterial color={hairColor} roughness={0.72} />
                        </mesh>
                        <mesh position={[0.27, -0.02, 0.05]} castShadow>
                          <boxGeometry args={[0.09, 0.34, 0.24]} />
                          <meshStandardMaterial color={hairColor} roughness={0.72} />
                        </mesh>
                      </>
                    ) : (
                      <>
                        <mesh position={[-0.26, -0.09, 0.04]} castShadow>
                          <boxGeometry args={[0.07, 0.20, 0.20]} />
                          <meshStandardMaterial color={hairColor} roughness={0.72} />
                        </mesh>
                        <mesh position={[0.26, -0.09, 0.04]} castShadow>
                          <boxGeometry args={[0.07, 0.20, 0.20]} />
                          <meshStandardMaterial color={hairColor} roughness={0.72} />
                        </mesh>
                      </>
                    )}
                  </group>
                ) : null}
                {hairStyle === 'ponytail' ? (
                  <mesh position={[0, 0.10, -0.32]} rotation={[-0.55, 0, 0]} castShadow>
                    <capsuleGeometry args={[0.075, 0.24, 6, 10]} />
                    <meshStandardMaterial color={hairColor} roughness={0.72} />
                  </mesh>
                ) : null}
              </group>
            ) : null}

            {/* ŞAPKA / BERE / SAÇ BANDI */}
            {headwear === 'headband' ? (
              <mesh position={[0, 0.145, 0.01]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.275, 0.032, 8, 28]} />
                <meshStandardMaterial color={headwearColor} roughness={0.62} />
              </mesh>
            ) : null}
            {headwear === 'beanie' ? (
              <group position={[0, 0.23, -0.01]}>
                <mesh scale={[1.05, 0.72, 0.96]} castShadow>
                  <sphereGeometry args={[0.29, 16, 12]} />
                  <meshStandardMaterial color={headwearColor} roughness={0.85} />
                </mesh>
                <mesh position={[0, -0.04, 0]} rotation={[Math.PI / 2, 0, 0]}>
                  <torusGeometry args={[0.285, 0.045, 8, 24]} />
                  <meshStandardMaterial color={headwearColor} roughness={0.85} />
                </mesh>
              </group>
            ) : null}
            {headwear === 'cap' ? (
              <group position={[0, 0.21, 0]}>
                <mesh scale={[1.05, 0.65, 1.0]} castShadow>
                  <sphereGeometry args={[0.285, 16, 12]} />
                  <meshStandardMaterial color={headwearColor} roughness={0.68} />
                </mesh>
                <mesh position={[0, -0.05, 0.28]} rotation={[0.12, 0, 0]} castShadow>
                  <boxGeometry args={[0.42, 0.035, 0.26]} />
                  <meshStandardMaterial color={headwearColor} roughness={0.68} />
                </mesh>
              </group>
            ) : null}
            {headwear === 'headscarf' ? (
              <group position={[0, 0.06, -0.02]}>
                <mesh position={[0, 0.16, 0]} scale={[1.14, 0.78, 1.14]} castShadow>
                  <sphereGeometry args={[0.31, 16, 12]} />
                  <meshStandardMaterial color={headwearColor || '#FB7185'} roughness={0.78} />
                </mesh>
                <mesh position={[-0.27, -0.06, 0]} castShadow>
                  <boxGeometry args={[0.11, 0.40, 0.36]} />
                  <meshStandardMaterial color={headwearColor || '#FB7185'} roughness={0.78} />
                </mesh>
                <mesh position={[0.27, -0.06, 0]} castShadow>
                  <boxGeometry args={[0.11, 0.40, 0.36]} />
                  <meshStandardMaterial color={headwearColor || '#FB7185'} roughness={0.78} />
                </mesh>
                <mesh position={[0, -0.06, -0.22]} castShadow>
                  <boxGeometry args={[0.58, 0.44, 0.15]} />
                  <meshStandardMaterial color={headwearColor || '#FB7185'} roughness={0.78} />
                </mesh>
              </group>
            ) : null}
            {headwear === 'iron_helmet' ? (
              <group position={[0, 0.19, 0]}>
                {/* Gerçekçi Demir Viking Miğferi + Burun Koruyucu */}
                <mesh scale={[1.08, 0.82, 1.02]} castShadow>
                  <sphereGeometry args={[0.30, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.56]} />
                  <meshStandardMaterial color="#64748B" metalness={0.85} roughness={0.28} />
                </mesh>
                <mesh position={[0, -0.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
                  <torusGeometry args={[0.31, 0.032, 8, 24]} />
                  <meshStandardMaterial color="#94A3B8" metalness={0.88} roughness={0.22} />
                </mesh>
                <mesh position={[0, 0.14, 0]}>
                  <boxGeometry args={[0.05, 0.14, 0.54]} />
                  <meshStandardMaterial color="#94A3B8" metalness={0.88} roughness={0.22} />
                </mesh>
                <mesh position={[0, -0.10, 0.285]} castShadow>
                  <boxGeometry args={[0.055, 0.17, 0.04]} />
                  <meshStandardMaterial color="#94A3B8" metalness={0.88} roughness={0.22} />
                </mesh>
              </group>
            ) : null}
            {headwear === 'horned_helmet' ? (
              <group position={[0, 0.19, 0]}>
                {/* 19. Yüzyıl Opera Boynuzlu Miğferi */}
                <mesh scale={[1.08, 0.84, 1.02]} castShadow>
                  <sphereGeometry args={[0.30, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.56]} />
                  <meshStandardMaterial color="#475569" metalness={0.84} roughness={0.26} />
                </mesh>
                <mesh position={[0, -0.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
                  <torusGeometry args={[0.31, 0.035, 8, 24]} />
                  <meshStandardMaterial color="#FACC15" metalness={0.88} roughness={0.20} />
                </mesh>
                <mesh position={[-0.36, 0.15, 0]} rotation={[0, 0, 0.62]} castShadow>
                  <coneGeometry args={[0.075, 0.40, 12]} />
                  <meshStandardMaterial color="#FEF3C7" roughness={0.38} />
                </mesh>
                <mesh position={[0.36, 0.15, 0]} rotation={[0, 0, -0.62]} castShadow>
                  <coneGeometry args={[0.075, 0.40, 12]} />
                  <meshStandardMaterial color="#FEF3C7" roughness={0.38} />
                </mesh>
              </group>
            ) : null}
            {headwear === 'crown' ? (
              <group position={[0, 0.25, 0]}>
                <mesh castShadow><cylinderGeometry args={[0.29, 0.25, 0.16, 16]} /><meshStandardMaterial color="#FACC15" metalness={0.9} roughness={0.18} /></mesh>
                {[0, 1, 2, 3, 4].map((i) => {
                  const ang = (i / 5) * Math.PI * 2;
                  return <mesh key={i} position={[Math.cos(ang) * 0.24, 0.14, Math.sin(ang) * 0.24]}><coneGeometry args={[0.055, 0.15, 6]} /><meshStandardMaterial color="#FACC15" metalness={0.9} roughness={0.18} /></mesh>;
                })}
              </group>
            ) : null}
            {headwear === 'explorer_hat' ? (
              <group position={[0, 0.23, 0]}>
                <mesh position={[0, -0.02, 0]} castShadow><cylinderGeometry args={[0.48, 0.48, 0.035, 22]} /><meshStandardMaterial color={headwearColor || '#92400E'} roughness={0.85} /></mesh>
                <mesh position={[0, 0.08, 0]} castShadow><cylinderGeometry args={[0.24, 0.28, 0.19, 16]} /><meshStandardMaterial color={headwearColor || '#92400E'} roughness={0.85} /></mesh>
                <mesh position={[0, 0.02, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.27, 0.025, 8, 22]} /><meshStandardMaterial color="#451A03" roughness={0.8} /></mesh>
              </group>
            ) : null}
            {headwear === 'beret' ? (
              <group position={[-0.03, 0.26, -0.01]} rotation={[0.08, 0, 0.18]}>
                <mesh scale={[1.12, 0.36, 1.05]} castShadow>
                  <sphereGeometry args={[0.31, 18, 12]} />
                  <meshStandardMaterial color={headwearColor || '#1E293B'} roughness={0.86} />
                </mesh>
                <mesh position={[0, 0.12, 0]} castShadow>
                  <cylinderGeometry args={[0.022, 0.018, 0.08, 8]} />
                  <meshStandardMaterial color={headwearColor || '#1E293B'} roughness={0.85} />
                </mesh>
              </group>
            ) : null}
            {headwear === 'chef_hat' ? (
              <group position={[0, 0.24, -0.01]}>
                <mesh position={[0, 0.04, 0]} castShadow>
                  <cylinderGeometry args={[0.28, 0.27, 0.18, 18]} />
                  <meshStandardMaterial color="#FFFFFF" roughness={0.78} />
                </mesh>
                {[[0, 0.22, 0, 0.18], [-0.14, 0.20, 0.06, 0.13], [0.14, 0.20, 0.06, 0.13], [-0.10, 0.21, -0.10, 0.13], [0.10, 0.21, -0.10, 0.13]].map(([cx, cy, cz, cr], ci) => (
                  <mesh key={`ch-${ci}`} position={[cx, cy, cz]} castShadow>
                    <sphereGeometry args={[cr, 12, 10]} />
                    <meshStandardMaterial color="#F8FAFC" roughness={0.82} />
                  </mesh>
                ))}
              </group>
            ) : null}
            {headwear === 'turban' ? (
              <group position={[0, 0.22, -0.01]}>
                <mesh scale={[1.14, 0.86, 1.12]} castShadow>
                  <sphereGeometry args={[0.31, 18, 14]} />
                  <meshStandardMaterial color={headwearColor || '#F8FAFC'} roughness={0.82} />
                </mesh>
                <mesh position={[0, 0.04, 0]} rotation={[Math.PI / 2, 0, 0.18]} castShadow>
                  <torusGeometry args={[0.30, 0.058, 10, 26]} />
                  <meshStandardMaterial color={headwearColor || '#F1F5F9'} roughness={0.84} />
                </mesh>
                <mesh position={[0, -0.02, 0]} rotation={[Math.PI / 2, 0, -0.14]} castShadow>
                  <torusGeometry args={[0.305, 0.052, 10, 26]} />
                  <meshStandardMaterial color={accentColor || '#10B981'} roughness={0.78} />
                </mesh>
              </group>
            ) : null}
            {headwear === 'police_cap' ? (
              <group position={[0, 0.23, 0]}>
                <mesh position={[0, 0.05, 0]} castShadow>
                  <cylinderGeometry args={[0.31, 0.275, 0.16, 18]} />
                  <meshStandardMaterial color={headwearColor || '#1E3A5F'} roughness={0.55} />
                </mesh>
                <mesh position={[0, -0.03, 0.27]} rotation={[0.14, 0, 0]} castShadow>
                  <boxGeometry args={[0.44, 0.032, 0.24]} />
                  <meshStandardMaterial color="#0F172A" roughness={0.22} metalness={0.35} />
                </mesh>
                <mesh position={[0, 0.06, 0.285]} rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.048, 0.042, 0.02, 6]} />
                  <meshStandardMaterial color="#FACC15" metalness={0.88} roughness={0.18} />
                </mesh>
              </group>
            ) : null}
            {headwear === 'fez' ? (
              <group position={[0, 0.25, -0.01]}>
                <mesh position={[0, 0.09, 0]} castShadow>
                  <cylinderGeometry args={[0.21, 0.265, 0.24, 18]} />
                  <meshStandardMaterial color={headwearColor || '#B91C1C'} roughness={0.76} />
                </mesh>
                <mesh position={[0, 0.215, 0]}>
                  <cylinderGeometry args={[0.026, 0.026, 0.03, 8]} />
                  <meshStandardMaterial color="#0F172A" roughness={0.6} />
                </mesh>
                <mesh position={[0.18, 0.12, 0.05]} rotation={[0, 0, -0.45]}>
                  <cylinderGeometry args={[0.014, 0.022, 0.22, 8]} />
                  <meshStandardMaterial color="#0F172A" roughness={0.85} />
                </mesh>
              </group>
            ) : null}
            {headwear === 'bow' ? (
              <group position={[0, 0.30, 0.14]} rotation={[0.2, 0, 0]}>
                <mesh position={[-0.10, 0, 0]} rotation={[0, 0, 0.24]} scale={[1.25, 0.72, 0.5]} castShadow>
                  <sphereGeometry args={[0.075, 10, 10]} />
                  <meshStandardMaterial color={headwearColor || accentColor} roughness={0.55} />
                </mesh>
                <mesh position={[0.10, 0, 0]} rotation={[0, 0, -0.24]} scale={[1.25, 0.72, 0.5]} castShadow>
                  <sphereGeometry args={[0.075, 10, 10]} />
                  <meshStandardMaterial color={headwearColor || accentColor} roughness={0.55} />
                </mesh>
                <mesh castShadow>
                  <sphereGeometry args={[0.042, 10, 10]} />
                  <meshStandardMaterial color={headwearColor || accentColor} roughness={0.5} />
                </mesh>
              </group>
            ) : null}
          </group>
        </group>
      </group>
    </group>
  );
};
