import React, { useMemo } from 'react';
import * as THREE from 'three';
import {
  getWoodPlankTexture,
  getTileFloorTexture,
  getBrickWallTexture,
  getSkyscraperWindowsTexture,
  getScreenDisplayTexture,
  getHexCrystalFloorTexture,
  getNebulaSkyTexture,
  getAlienScrollTexture,
  getCarvedObsidianTexture
} from './Textures3D.js';

export const WORLD_BOUNDS_MAP = {
  ancient_arena_3d: { minX: -4.6, maxX: 4.6, minY: 0.45, maxY: 6.0, minZ: -1.8, maxZ: 9.2 },
  great_wall_mountains_3d: { minX: -4.8, maxX: 4.8, minY: 0.5, maxY: 6.5, minZ: -2.0, maxZ: 9.5 },
  stormy_skyline_3d: { minX: -4.8, maxX: 4.8, minY: 0.5, maxY: 6.5, minZ: -2.0, maxZ: 9.5 },
  science_lab_3d: { minX: -4.2, maxX: 4.2, minY: 0.45, maxY: 5.2, minZ: -1.5, maxZ: 8.5 },
  museum_gallery_3d: { minX: -4.4, maxX: 4.4, minY: 0.45, maxY: 5.5, minZ: -1.5, maxZ: 8.8 },
  office_boardroom_3d: { minX: -4.2, maxX: 4.2, minY: 0.45, maxY: 5.2, minZ: -1.5, maxZ: 8.5 },
  cafe_interior_3d: { minX: -4.0, maxX: 4.0, minY: 0.45, maxY: 4.8, minZ: -1.2, maxZ: 8.2 },
  cozy_living_room_3d: { minX: -4.2, maxX: 4.2, minY: 0.45, maxY: 5.0, minZ: -1.4, maxZ: 8.4 },
  city_street_park_3d: { minX: -4.8, maxX: 4.8, minY: 0.45, maxY: 6.0, minZ: -1.8, maxZ: 9.2 },
  split_comparison_stage_3d: { minX: -4.2, maxX: 4.2, minY: 0.45, maxY: 5.2, minZ: -1.5, maxZ: 8.6 },
  brain_neural_tunnel_3d: { minX: -4.5, maxX: 4.5, minY: 0.35, maxY: 5.5, minZ: -2.5, maxZ: 9.0 },
  ocean_abyss_3d: { minX: -4.8, maxX: 4.8, minY: 0.45, maxY: 6.0, minZ: -2.0, maxZ: 9.2 },
  space_cosmos_3d: { minX: -4.8, maxX: 4.8, minY: 0.45, maxY: 6.0, minZ: -2.0, maxZ: 9.2 },
  bedroom_night_3d: { minX: -4.0, maxX: 4.0, minY: 0.45, maxY: 5.0, minZ: -1.4, maxZ: 8.2 },
  forest_meadow_3d: { minX: -4.8, maxX: 4.8, minY: 0.45, maxY: 6.0, minZ: -1.8, maxZ: 9.2 },
  historic_workshop_3d: { minX: -4.2, maxX: 4.2, minY: 0.45, maxY: 5.2, minZ: -1.4, maxZ: 8.4 },
  airplane_cabin_3d: { minX: -3.2, maxX: 3.2, minY: 0.5, maxY: 4.2, minZ: -1.2, maxZ: 7.8 },
  factory_floor_3d: { minX: -4.5, maxX: 4.5, minY: 0.45, maxY: 5.6, minZ: -1.6, maxZ: 8.8 },
  time_tunnel_3d: { minX: -4.2, maxX: 4.2, minY: 0.4, maxY: 5.4, minZ: -2.5, maxZ: 8.8 },
  luxury_mansion_3d: { minX: -4.5, maxX: 4.5, minY: 0.45, maxY: 5.6, minZ: -1.6, maxZ: 8.8 },
  rooftop_hero_3d: { minX: -4.8, maxX: 4.8, minY: 0.5, maxY: 6.4, minZ: -2.0, maxZ: 9.4 },
  football_stadium_3d: { minX: -4.8, maxX: 4.8, minY: 0.45, maxY: 6.2, minZ: -1.8, maxZ: 9.2 },
  hospital_room_3d: { minX: -4.0, maxX: 4.0, minY: 0.45, maxY: 5.0, minZ: -1.4, maxZ: 8.4 },
  bank_vault_3d: { minX: -4.2, maxX: 4.2, minY: 0.45, maxY: 5.2, minZ: -1.5, maxZ: 8.5 },
  modern_studio_3d: { minX: -4.5, maxX: 4.5, minY: 0.45, maxY: 5.4, minZ: -1.5, maxZ: 8.8 },
  dining_room_3d: { minX: -4.2, maxX: 4.2, minY: 0.5, maxY: 5.2, minZ: -1.2, maxZ: 8.6 },
  cottage_fireplace_3d: { minX: -4.2, maxX: 4.2, minY: 0.5, maxY: 5.0, minZ: -1.2, maxZ: 8.5 },
  village_path_exterior_3d: { minX: -5.0, maxX: 5.0, minY: 0.5, maxY: 6.4, minZ: -1.6, maxZ: 9.8 },
  apartment_curb_3d: { minX: -4.8, maxX: 4.8, minY: 0.5, maxY: 6.0, minZ: -1.4, maxZ: 9.5 },
  alien_balcony_3d: { minX: -5.0, maxX: 5.0, minY: 0.5, maxY: 6.6, minZ: -1.6, maxZ: 9.8 },
  alien_plaza_3d: { minX: -5.2, maxX: 5.2, minY: 0.5, maxY: 6.6, minZ: -1.8, maxZ: 10.0 },
  hologram_classroom_3d: { minX: -4.6, maxX: 4.6, minY: 0.5, maxY: 5.8, minZ: -1.4, maxZ: 9.0 },
  crystal_observatory_3d: { minX: -4.6, maxX: 4.6, minY: 0.5, maxY: 6.0, minZ: -1.5, maxZ: 9.2 },
  deep_space_signal_3d: { minX: -5.2, maxX: 5.2, minY: 0.5, maxY: 6.8, minZ: -1.8, maxZ: 10.2 },
  balcony_facade_3d: { minX: -4.6, maxX: 4.6, minY: 0.45, maxY: 6.0, minZ: -0.8, maxZ: 9.4 },
  custom_stage_3d: { minX: -5.0, maxX: 5.0, minY: 0.45, maxY: 6.4, minZ: -1.5, maxZ: 9.8 }
};

export const WorldVfx3D = ({ mode = 'none', frame = 0, fps = 30 }) => {
  const t = Math.max(0, Number(frame) || 0) / Math.max(1, Number(fps) || 30);
  if (!mode || mode === 'none') return null;

  if (mode === 'floating_dust' || mode === 'sunbeams') {
    const motes = Array.from({ length: 18 }, (_, i) => i);
    return (
      <group>
        {motes.map((i) => {
          const x = ((i * 1.37) % 6) - 3 + Math.sin(t * 0.8 + i) * 0.25;
          const y = 0.5 + ((i * 0.73 + t * 0.18) % 3.6);
          const z = ((i * 1.91) % 5) - 2.5;
          return (
            <mesh key={i} position={[x, y, z]}>
              <sphereGeometry args={[0.024, 6, 6]} />
              <meshBasicMaterial color="#FEF3C7" transparent opacity={0.55} />
            </mesh>
          );
        })}
      </group>
    );
  }

  if (mode === 'neural_pulses' || mode === 'sparks') {
    const pulses = Array.from({ length: 16 }, (_, i) => i);
    return (
      <group>
        {pulses.map((i) => {
          const lane = (i % 4) - 1.5;
          const z = -7.5 + ((t * 2.2 + i * 0.85) % 7.2);
          const x = lane * 1.35 + Math.sin(z * 0.6 + i) * 0.4;
          const y = 1.45 + Math.cos(z * 0.5 + i * 1.2) * 0.85;
          return (
            <mesh key={i} position={[x, y, z]}>
              <sphereGeometry args={[mode === 'sparks' ? 0.045 : 0.068, 8, 8]} />
              <meshStandardMaterial
                color={i % 2 === 0 ? '#38BDF8' : '#FACC15'}
                emissive={i % 2 === 0 ? '#38BDF8' : '#FACC15'}
                emissiveIntensity={2.8}
              />
            </mesh>
          );
        })}
      </group>
    );
  }

  if (mode === 'bubbles') {
    const bubbles = Array.from({ length: 16 }, (_, i) => i);
    return (
      <group>
        {bubbles.map((i) => {
          const x = ((i * 1.43) % 6) - 3 + Math.sin(t * 1.5 + i) * 0.18;
          const y = 0.2 + ((t * 0.95 + i * 0.42) % 4.8);
          const z = ((i * 1.61) % 4.5) - 2.0;
          return (
            <mesh key={i} position={[x, y, z]}>
              <sphereGeometry args={[0.05 + (i % 3) * 0.02, 10, 10]} />
              <meshStandardMaterial color="#E0F2FE" transparent opacity={0.55} roughness={0.1} metalness={0.1} />
            </mesh>
          );
        })}
      </group>
    );
  }

  if (mode === 'lightning_storm') {
    const cycle = t % 2.4;
    const flash = cycle > 0.35 && cycle < 0.62;
    const drops = Array.from({ length: 24 }, (_, i) => i);
    return (
      <group>
        {drops.map((i) => {
          const x = ((i * 1.29) % 7.5) - 3.75;
          const y = 6.2 - ((t * 7.5 + i * 0.42) % 6.2);
          const z = ((i * 1.71) % 5.5) - 2.5;
          return (
            <mesh key={i} position={[x, y, z]} rotation={[0, 0, -0.15]}>
              <boxGeometry args={[0.016, 0.42, 0.016]} />
              <meshBasicMaterial color="#BAE6FD" transparent opacity={0.42} />
            </mesh>
          );
        })}
        {flash ? (
          <group position={[1.85, 4.4, -5.2]}>
            <mesh position={[0, 1.2, 0]} rotation={[0, 0, -0.25]}>
              <boxGeometry args={[0.14, 1.6, 0.14]} />
              <meshBasicMaterial color="#F8FAFC" />
            </mesh>
            <mesh position={[0.25, -0.1, 0]} rotation={[0, 0, 0.32]}>
              <boxGeometry args={[0.12, 1.4, 0.12]} />
              <meshBasicMaterial color="#BAE6FD" />
            </mesh>
            <mesh position={[0.05, -1.25, 0]} rotation={[0, 0, -0.22]}>
              <boxGeometry args={[0.10, 1.4, 0.10]} />
              <meshBasicMaterial color="#7DD3FC" />
            </mesh>
            <pointLight position={[-0.4, 0.4, 2.5]} color="#E0F2FE" intensity={7.0} distance={20} />
          </group>
        ) : null}
      </group>
    );
  }

  if (mode === 'money_rain') {
    const bills = Array.from({ length: 16 }, (_, i) => i);
    return (
      <group>
        {bills.map((i) => {
          const x = ((i * 1.33) % 5.2) - 2.6 + Math.sin(t * 2 + i) * 0.2;
          const y = 5.4 - ((t * 2.2 + i * 0.45) % 5.4);
          const z = ((i * 1.47) % 3.6) - 1.5;
          return (
            <mesh key={i} position={[x, y, z]} rotation={[t * 2 + i, t * 3 + i, 0.4]}>
              <boxGeometry args={[0.26, 0.015, 0.12]} />
              <meshStandardMaterial color="#22C55E" roughness={0.45} />
            </mesh>
          );
        })}
      </group>
    );
  }

  if (mode === 'confetti') {
    const pieces = Array.from({ length: 20 }, (_, i) => i);
    const colors = ['#FACC15', '#38BDF8', '#EC4899', '#10B981', '#F97316'];
    return (
      <group>
        {pieces.map((i) => {
          const x = ((i * 1.27) % 5.4) - 2.7 + Math.sin(t * 2.4 + i) * 0.25;
          const y = 5.5 - ((t * 1.9 + i * 0.35) % 5.5);
          const z = ((i * 1.51) % 3.8) - 1.5;
          return (
            <mesh key={i} position={[x, y, z]} rotation={[t * 3 + i, t * 4, i]}>
              <boxGeometry args={[0.10, 0.015, 0.07]} />
              <meshBasicMaterial color={colors[i % colors.length]} />
            </mesh>
          );
        })}
      </group>
    );
  }

  return null;
};

/**
 * 25 El Yapımı Gerçek 3D Dünya + Atmosferik Işıklandırma (5 Niş Tam Kapsam).
 */
export const World3DEnvironment = ({
  worldId = 'office_boardroom_3d',
  envVariant = 0,
  boardSpec = null,
  vfx = 'floating_dust',
  skyMood = null,
  customEnv = null,
  frame = 0,
  fps = 30
}) => {
  const t = Math.max(0, Number(frame) || 0) / Math.max(1, Number(fps) || 30);
  const normSky = String(skyMood || '').toLowerCase();
  const isDayMood = normSky === 'dawn' || normSky === 'bright_day' || normSky === 'golden_hour';
  const isMorningDawn = normSky === 'dawn' || normSky === 'golden_hour';
  const isSunsetMood = normSky === 'sunset';
  const isStormMood = normSky === 'stormy';
  const isNightMood = normSky === 'starry_night' || normSky === 'neon_night' || normSky === 'twilight' || normSky === 'night' || normSky === 'night_lantern';
  const weatherSky = (() => {
    if (normSky === 'golden_sunset' || normSky === 'golden' || normSky === 'sunset' || normSky === 'golden_hour') {
      return { sky: '#F97316', fog: '#FDBA74', fogNear: 9, fogFar: 24, hemiTop: '#FED7AA', hemiInt: 0.82, dirColor: '#FB923C', dirInt: 1.55 };
    }
    if (normSky === 'rain' || normSky === 'rainy') {
      return { sky: '#475569', fog: '#64748B', fogNear: 7.5, fogFar: 20, hemiTop: '#94A3B8', hemiInt: 0.72, dirColor: '#CBD5E1', dirInt: 0.85 };
    }
    if (normSky === 'storm' || normSky === 'stormy') {
      return { sky: '#1E293B', fog: '#334155', fogNear: 6.5, fogFar: 18, hemiTop: '#64748B', hemiInt: 0.55, dirColor: '#93C5FD', dirInt: 0.65 };
    }
    if (normSky === 'snow' || normSky === 'winter') {
      return { sky: '#CBD5E1', fog: '#E2E8F0', fogNear: 8.5, fogFar: 22, hemiTop: '#F0F9FF', hemiInt: 1.05, dirColor: '#E0F2FE', dirInt: 1.2, groundSnow: '#E2E8F0' };
    }
    if (normSky === 'fog' || normSky === 'mist') {
      return { sky: '#94A3B8', fog: '#CBD5E1', fogNear: 4.8, fogFar: 14.5, hemiTop: '#E2E8F0', hemiInt: 0.82, dirColor: '#E2E8F0', dirInt: 0.82 };
    }
    if (normSky === 'night' || normSky === 'night_lantern' || normSky === 'starry_night') {
      return { sky: '#0B1224', fog: '#0F172A', fogNear: 8, fogFar: 21, hemiTop: '#1E3A8A', hemiInt: 0.42, dirColor: '#60A5FA', dirInt: 0.55 };
    }
    return null;
  })();
  const windowGlassColor = isMorningDawn ? '#FDE68A' : (normSky === 'bright_day' ? '#7DD3FC' : (isSunsetMood ? '#FB923C' : (isStormMood ? '#475569' : (isNightMood ? '#1E293B' : '#7DD3FC'))));
  const windowGlassEmissive = isMorningDawn ? '#F59E0B' : (normSky === 'bright_day' ? '#BAE6FD' : (isSunsetMood ? '#EA580C' : (isStormMood ? '#334155' : (isNightMood ? '#0F172A' : '#BAE6FD'))));
  const windowGlassIntensity = isNightMood ? 0.35 : (isStormMood ? 0.38 : (isMorningDawn ? 0.72 : 0.62));

  const woodTex = useMemo(() => getWoodPlankTexture('#8B5A32', '#523218', 5, 5), []);
  const marbleTex = useMemo(() => getTileFloorTexture('#F8FAFC', '#CBD5E1', 6, 6), []);
  const tileTex = useMemo(() => getTileFloorTexture('#64748B', '#334155', 7, 7), []);
  const studioTileTex = useMemo(() => getTileFloorTexture('#283548', '#1E293B', 7, 7), []);
  const neuralTileTex = useMemo(() => getTileFloorTexture('#1E1B4B', '#4338CA', 8, 8), []);
  const roofTileTex = useMemo(() => getTileFloorTexture('#475569', '#1E293B', 8, 8), []);
  const stoneTex = useMemo(() => getBrickWallTexture('#94A3B8', '#64748B', 4, 3), []);
  const cityTex = useMemo(() => getSkyscraperWindowsTexture('#172033', '#FDE68A', 2, 5), []);
  const dayCityTex = useMemo(() => getSkyscraperWindowsTexture('#475569', '#BAE6FD', 2, 5), []);
  const hexTex = useMemo(() => getHexCrystalFloorTexture(), []);
  const nebulaTex = useMemo(() => getNebulaSkyTexture(), []);
  const scrollTex = useMemo(() => getAlienScrollTexture('STAR MAP'), []);
  const obsidianTex = useMemo(() => getCarvedObsidianTexture(), []);
  const studioScreenTex = useMemo(() => {
    const b = boardSpec || {};
    if (!b.title) return null;
    return getScreenDisplayTexture({
      badge: b.badge || 'KEY FACT',
      title: String(b.title || ''),
      subtitle: String(b.subtitle || ''),
      bgColor: b.bgColor || '#0F172A',
      accentColor: b.accentColor || '#FACC15'
    });
  }, [boardSpec]);

  const cafeMenuTex = useMemo(() => {
    if (worldId !== 'cafe_interior_3d') return null;
    return getScreenDisplayTexture({
      badge: 'CAFE MENU',
      title: 'ESPRESSO · LATTE',
      subtitle: 'CROISSANT · TEA · CAKE',
      bgColor: '#1E293B',
      accentColor: '#FBBF24'
    });
  }, [worldId]);

  const PottedPlant3D = ({ position = [0, 0, 0], scale = 1, potColor = '#B45309' }) => (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.24, 0]} castShadow receiveShadow><cylinderGeometry args={[0.20, 0.14, 0.48, 12]} /><meshStandardMaterial color={potColor} roughness={0.78} /></mesh>
      <mesh position={[0, 0.48, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.19, 0.025, 8, 16]} /><meshStandardMaterial color={potColor} roughness={0.75} /></mesh>
      <mesh position={[0, 0.66, 0]} castShadow><sphereGeometry args={[0.28, 12, 10]} /><meshStandardMaterial color="#15803D" roughness={0.85} /></mesh>
      <mesh position={[-0.14, 0.80, 0.08]} castShadow><sphereGeometry args={[0.20, 10, 8]} /><meshStandardMaterial color="#22C55E" roughness={0.85} /></mesh>
      <mesh position={[0.14, 0.78, -0.06]} castShadow><sphereGeometry args={[0.21, 10, 8]} /><meshStandardMaterial color="#16A34A" roughness={0.85} /></mesh>
    </group>
  );

  const WarmFloorLamp3D = ({ position = [0, 0, 0] }) => (
    <group position={position}>
      <mesh position={[0, 0.04, 0]} castShadow><cylinderGeometry args={[0.22, 0.24, 0.08, 14]} /><meshStandardMaterial color="#334155" metalness={0.6} roughness={0.35} /></mesh>
      <mesh position={[0, 1.05, 0]} castShadow><cylinderGeometry args={[0.032, 0.036, 2.0, 10]} /><meshStandardMaterial color="#475569" metalness={0.7} roughness={0.3} /></mesh>
      <mesh position={[0, 2.08, 0]} castShadow><cylinderGeometry args={[0.20, 0.34, 0.42, 16]} /><meshStandardMaterial color="#FEF3C7" emissive="#FDE68A" emissiveIntensity={0.85} roughness={0.6} /></mesh>
      <pointLight position={[0, 2.0, 0.2]} color="#FDE68A" intensity={1.8} distance={7} />
    </group>
  );

  const FireBrazier3D = ({ position = [0, 0, 0], idx = 0 }) => {
    const fl = 1 + Math.sin(t * 14 + idx * 1.9) * 0.16;
    return (
      <group position={position}>
        <mesh position={[0, 0.38, 0]} castShadow><cylinderGeometry args={[0.14, 0.22, 0.76, 12]} /><meshStandardMaterial color="#57534E" roughness={0.85} /></mesh>
        <mesh position={[0, 0.80, 0]} castShadow><cylinderGeometry args={[0.32, 0.18, 0.22, 14]} /><meshStandardMaterial color="#334155" metalness={0.65} roughness={0.4} /></mesh>
        <mesh position={[0, 1.04, 0]} scale={[1, fl, 1]}><coneGeometry args={[0.20, 0.44, 10]} /><meshStandardMaterial color="#F97316" emissive="#EA580C" emissiveIntensity={1.9} /></mesh>
        <mesh position={[0, 0.99, 0.04]} scale={[1, 1.15 - (fl - 1), 1]}><coneGeometry args={[0.12, 0.30, 8]} /><meshStandardMaterial color="#FACC15" emissive="#FDE047" emissiveIntensity={2.3} /></mesh>
        <pointLight position={[0, 1.15, 0.2]} color="#FB923C" intensity={1.8 * fl} distance={6} />
      </group>
    );
  };

  const BarrelCrateCluster3D = ({ position = [0, 0, 0] }) => (
    <group position={position}>
      <mesh position={[0, 0.36, 0]} castShadow receiveShadow><cylinderGeometry args={[0.26, 0.24, 0.72, 14]} /><meshStandardMaterial color="#92400E" roughness={0.82} /></mesh>
      <mesh position={[0, 0.56, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.255, 0.018, 8, 18]} /><meshStandardMaterial color="#334155" metalness={0.7} /></mesh>
      <mesh position={[0, 0.16, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.25, 0.018, 8, 18]} /><meshStandardMaterial color="#334155" metalness={0.7} /></mesh>
      <mesh position={[0.48, 0.25, 0.14]} rotation={[0, 0.28, 0]} castShadow receiveShadow><boxGeometry args={[0.50, 0.50, 0.50]} /><meshStandardMaterial color="#B45309" roughness={0.85} /></mesh>
    </group>
  );

  const CloudPuff3D = ({ position = [0, 4.5, -10], scale = 1, drift = 0 }) => (
    <group position={[position[0] + Math.sin(t * 0.25 + drift) * 0.35, position[1], position[2]]} scale={scale}>
      <mesh><sphereGeometry args={[0.78, 12, 10]} /><meshBasicMaterial color="#FFFFFF" /></mesh>
      <mesh position={[-0.62, -0.14, 0]}><sphereGeometry args={[0.56, 10, 8]} /><meshBasicMaterial color="#F8FAFC" /></mesh>
      <mesh position={[0.64, -0.12, 0]}><sphereGeometry args={[0.58, 10, 8]} /><meshBasicMaterial color="#F8FAFC" /></mesh>
    </group>
  );

  const FramedArt3D = ({ position = [0, 2.7, -3.32], w = 1.25, h = 0.92, sky = '#7DD3FC', hill = '#16A34A', sun = '#FDE047' }) => (
    <group position={position}>
      <mesh castShadow><boxGeometry args={[w, h, 0.08]} /><meshStandardMaterial color="#78350F" roughness={0.62} /></mesh>
      <mesh position={[0, 0, 0.045]}><boxGeometry args={[w - 0.16, h - 0.16, 0.02]} /><meshStandardMaterial color={sky} roughness={0.72} /></mesh>
      <mesh position={[w * 0.18, h * 0.16, 0.058]}><sphereGeometry args={[Math.min(w, h) * 0.13, 12, 10]} /><meshBasicMaterial color={sun} /></mesh>
      <mesh position={[-w * 0.14, -h * 0.18, 0.058]}><boxGeometry args={[w * 0.56, h * 0.26, 0.02]} /><meshStandardMaterial color={hill} roughness={0.8} /></mesh>
    </group>
  );

  const VelvetStanchion3D = ({ position = [0, 0, 0], span = 1.3 }) => (
    <group position={position}>
      {[-span * 0.5, span * 0.5].map((sx, i) => (
        <group key={i} position={[sx, 0, 0]}>
          <mesh position={[0, 0.03, 0]}><cylinderGeometry args={[0.13, 0.15, 0.06, 14]} /><meshStandardMaterial color="#FACC15" metalness={0.85} roughness={0.22} /></mesh>
          <mesh position={[0, 0.44, 0]}><cylinderGeometry args={[0.028, 0.032, 0.84, 10]} /><meshStandardMaterial color="#FACC15" metalness={0.85} roughness={0.22} /></mesh>
          <mesh position={[0, 0.88, 0]}><sphereGeometry args={[0.055, 10, 10]} /><meshStandardMaterial color="#FACC15" metalness={0.88} roughness={0.18} /></mesh>
        </group>
      ))}
      <mesh position={[0, 0.68, 0]} rotation={[0, 0, Math.PI]}>
        <torusGeometry args={[span * 0.5, 0.032, 8, 22, Math.PI * 0.36]} />
        <meshStandardMaterial color="#BE123C" roughness={0.75} />
      </mesh>
    </group>
  );

  const neuronTubes = useMemo(() => {
    if (worldId !== 'brain_neural_tunnel_3d') return [];
    const specs = [
      [[-3.2, 0.2, -10], [-2.1, 1.8, -5], [-2.6, 2.9, 0], [-1.8, 3.6, 5]],
      [[3.2, 0.4, -10], [2.2, 2.0, -5], [2.7, 3.1, 0], [1.9, 3.8, 5]],
      [[-1.8, 3.9, -10], [-0.4, 3.4, -5], [0.8, 3.9, 0], [2.0, 3.5, 5]],
      [[-2.5, 0.3, -9], [-1.0, 0.5, -5.5], [0.9, 0.4, -4.5], [2.4, 0.6, -7]]
    ];
    return specs.map((pts) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 32, 0.11, 8, false));
  }, [worldId]);

  if (worldId === 'ancient_arena_3d') {
    return (
      <group>
        <color attach="background" args={[weatherSky ? weatherSky.sky : '#7DD3FC']} />
        <mesh><sphereGeometry args={[32, 18, 12]} /><meshBasicMaterial color={weatherSky ? weatherSky.sky : '#BAE6FD'} side={THREE.BackSide} /></mesh>
        <fog attach="fog" args={[weatherSky ? weatherSky.fog : '#FDE68A', weatherSky ? weatherSky.fogNear : 12, weatherSky ? weatherSky.fogFar : 32]} />
        <hemisphereLight args={[weatherSky ? weatherSky.hemiTop : '#FFFBEB', '#B45309', weatherSky ? weatherSky.hemiInt : 1.35]} />
        <directionalLight position={[5, 9, 5]} intensity={weatherSky ? weatherSky.dirInt : 1.9} color={weatherSky ? weatherSky.dirColor : '#FEF3C7'} castShadow shadow-mapSize={[1024, 1024]} />
        <mesh position={[4.2, 6.2, -16]}><sphereGeometry args={[1.4, 18, 14]} /><meshBasicMaterial color="#FEF08A" /></mesh>
        <CloudPuff3D position={[-2.8, 5.8, -12]} scale={1.15} drift={0} />
        <CloudPuff3D position={[2.6, 6.4, -14]} scale={0.95} drift={1.8} />
        {/* Kumlu Arena Zemini + Taş Kenarlar */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[24, 24]} />
          <meshStandardMaterial color="#D97706" roughness={0.88} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, -0.5]} receiveShadow>
          <ringGeometry args={[2.4, 2.75, 36]} />
          <meshStandardMaterial color="#B45309" roughness={0.92} />
        </mesh>
        {/* Amfitiyatro Taş Duvarı & Kemerler */}
        <mesh position={[0, 2.2, -5.8]} receiveShadow>
          <boxGeometry args={[13.5, 4.6, 0.65]} />
          <meshStandardMaterial map={stoneTex} color="#FDE68A" roughness={0.82} />
        </mesh>
        {[-3.2, -1.6, 1.6, 3.2].map((cx, i) => (
          <group key={i} position={[cx, 0, -3.5]}>
            <mesh position={[0, 2.1, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.28, 0.34, 4.2, 16]} />
              <meshStandardMaterial map={stoneTex} color="#E2E8F0" roughness={0.75} />
            </mesh>
            <mesh position={[0, 4.3, 0]} castShadow>
              <boxGeometry args={[0.92, 0.28, 0.92]} />
              <meshStandardMaterial color="#CBD5E1" roughness={0.7} />
            </mesh>
          </group>
        ))}
        {/* Kızıl-Altın Arena Sancakları */}
        {[-2.4, 0, 2.4].map((bx, i) => (
          <group key={i} position={[bx, 3.35, -3.38]}>
            <mesh castShadow><boxGeometry args={[0.58, 1.35, 0.05]} /><meshStandardMaterial color="#9F1239" roughness={0.78} /></mesh>
            <mesh position={[0, 0.15, 0.035]}><boxGeometry args={[0.16, 0.65, 0.02]} /><meshStandardMaterial color="#FACC15" metalness={0.7} roughness={0.28} /></mesh>
          </group>
        ))}
        <mesh position={[0, 4.7, -3.5]} castShadow>
          <boxGeometry args={[8.5, 0.55, 0.95]} />
          <meshStandardMaterial color="#CBD5E1" roughness={0.7} />
        </mesh>
        {/* Yanan Bronz Mangallar & Kazı Sandıkları */}
        <FireBrazier3D position={[-2.15, 0, -2.15]} idx={0} />
        <FireBrazier3D position={[2.15, 0, -2.15]} idx={1} />
        <BarrelCrateCluster3D position={[-2.35, 0, -0.8]} />
        <mesh position={[2.3, 0.24, -1.0]} rotation={[0, 0.35, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.68, 0.48, 0.54]} />
          <meshStandardMaterial map={stoneTex} color="#CBD5E1" roughness={0.88} />
        </mesh>
        <WorldVfx3D mode={vfx} frame={frame} fps={fps} />
      </group>
    );
  }

  if (worldId === 'great_wall_mountains_3d') {
    return (
      <group>
        <color attach="background" args={['#BAE6FD']} />
        <fog attach="fog" args={['#E0F2FE', 9, 26]} />
        <hemisphereLight args={['#FFFFFF', '#15803D', 1.25]} />
        <directionalLight position={[4.5, 8.5, 5]} intensity={1.75} color="#FFFBEB" castShadow shadow-mapSize={[1024, 1024]} />
        {/* Dağ Yamacı & Taş Sur Yolu */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[22, 22]} />
          <meshStandardMaterial map={stoneTex} color="#94A3B8" roughness={0.8} />
        </mesh>
        <mesh position={[-3.4, 1.4, -7.5]}>
          <coneGeometry args={[3.5, 5.2, 7]} />
          <meshStandardMaterial color="#166534" roughness={0.9} />
        </mesh>
        <mesh position={[3.2, 1.8, -8.5]}>
          <coneGeometry args={[4.0, 6.2, 7]} />
          <meshStandardMaterial color="#15803D" roughness={0.9} />
        </mesh>
        {/* Gözetleme Kulesi + Korkuluk */}
        <mesh position={[0, 1.6, -4.2]} castShadow>
          <boxGeometry args={[3.2, 3.2, 2.2]} />
          <meshStandardMaterial map={stoneTex} color="#CBD5E1" roughness={0.78} />
        </mesh>
        <mesh position={[0, 0.5, -2.5]} castShadow>
          <boxGeometry args={[9, 1.0, 0.45]} />
          <meshStandardMaterial map={stoneTex} color="#94A3B8" roughness={0.8} />
        </mesh>
        <CloudPuff3D position={[-2.6, 5.2, -11]} scale={1.1} drift={0.5} />
        <CloudPuff3D position={[2.8, 5.8, -12]} scale={1.0} drift={2.0} />
        {[-1.55, 1.55].map((fx, i) => (
          <group key={i} position={[fx, 0, -2.5]}>
            <mesh position={[0, 2.2, 0]}><cylinderGeometry args={[0.04, 0.04, 2.6, 8]} /><meshStandardMaterial color="#78350F" /></mesh>
            <mesh position={[0.32, 3.0, 0]}><boxGeometry args={[0.62, 0.42, 0.04]} /><meshStandardMaterial color="#DC2626" /></mesh>
          </group>
        ))}
        <WorldVfx3D mode={vfx} frame={frame} fps={fps} />
      </group>
    );
  }

  if (worldId === 'science_lab_3d') {
    return (
      <group>
        <color attach="background" args={['#E0F2FE']} />
        <fog attach="fog" args={['#E0F2FE', 10, 24]} />
        <hemisphereLight args={['#FFFFFF', '#64748B', 1.25]} />
        <directionalLight position={[4, 8, 5]} intensity={1.7} color="#FFFFFF" castShadow shadow-mapSize={[1024, 1024]} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[18, 18]} />
          <meshStandardMaterial map={marbleTex} roughness={0.28} metalness={0.12} />
        </mesh>
        <mesh position={[0, 3.4, -3.5]} receiveShadow>
          <boxGeometry args={[14, 7.0, 0.3]} />
          <meshStandardMaterial color="#F1F5F9" roughness={0.65} />
        </mesh>
        {/* Laboratuvar Tezgahı + Parlayan Kimyasal Tüpler */}
        <mesh position={[0, 0.55, -2.1]} castShadow receiveShadow>
          <boxGeometry args={[5.8, 1.1, 1.0]} />
          <meshStandardMaterial color="#334155" roughness={0.4} />
        </mesh>
        {[[-1.8, '#38BDF8'], [-1.45, '#10B981'], [1.5, '#A855F7']].map(([bx, bc], idx) => (
          <mesh key={idx} position={[bx, 1.45, -2.0]} castShadow>
            <cylinderGeometry args={[0.10, 0.12, 0.65, 14]} />
            <meshStandardMaterial color={bc} emissive={bc} emissiveIntensity={0.7} transparent opacity={0.85} roughness={0.15} />
          </mesh>
        ))}
        {studioScreenTex ? (
          <mesh position={[0, 2.62, -3.32]}>
            <boxGeometry args={[2.8, 1.38, 0.1]} />
            <meshStandardMaterial map={studioScreenTex} />
          </mesh>
        ) : (
          <group position={[0, 2.62, -3.32]}>
            <mesh><boxGeometry args={[2.8, 1.38, 0.08]} /><meshStandardMaterial color="#0F172A" metalness={0.55} roughness={0.28} /></mesh>
            <mesh position={[0, 0, 0.045]}><boxGeometry args={[2.58, 1.18, 0.02]} /><meshStandardMaterial color="#0B192C" emissive="#0C4A6E" emissiveIntensity={0.35} roughness={0.22} /></mesh>
            {[-0.85, -0.45, -0.05, 0.35, 0.75].map((lx, i) => (
              <mesh key={i} position={[lx, -0.26 + (i % 3) * 0.12, 0.065]}>
                <boxGeometry args={[0.20, 0.40 + ((i + 1) % 3) * 0.18, 0.02]} />
                <meshStandardMaterial color={i % 2 ? '#38BDF8' : '#10B981'} emissive={i % 2 ? '#0284C7' : '#059669'} emissiveIntensity={0.9} />
              </mesh>
            ))}
            {[-0.95, -0.75, -0.55].map((dx, i) => (
              <mesh key={`d-${i}`} position={[dx, 0.40, 0.068]}>
                <sphereGeometry args={[0.04, 10, 10]} />
                <meshStandardMaterial color={['#EF4444', '#FACC15', '#22C55E'][i]} emissive={['#EF4444', '#FACC15', '#22C55E'][i]} emissiveIntensity={1.2} />
              </mesh>
            ))}
          </group>
        )}
        <PottedPlant3D position={[-2.6, 0, -2.5]} scale={0.9} potColor="#CBD5E1" />
        <PottedPlant3D position={[2.6, 0, -2.5]} scale={0.9} potColor="#CBD5E1" />
        <WorldVfx3D mode={vfx} frame={frame} fps={fps} />
      </group>
    );
  }

  if (worldId === 'museum_gallery_3d') {
    return (
      <group>
        <color attach="background" args={['#1E1B2E']} />
        <fog attach="fog" args={['#1E1B2E', 11, 28]} />
        <hemisphereLight args={['#FEF3C7', '#1E1B2E', 1.25]} />
        <directionalLight position={[2.5, 8, 5.5]} intensity={1.85} color="#FDE68A" castShadow shadow-mapSize={[1024, 1024]} />
        <pointLight position={[0, 3.2, -0.1]} color="#FEF08A" intensity={2.6} distance={7.5} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[18, 18]} />
          <meshStandardMaterial map={marbleTex} color="#475569" roughness={0.22} metalness={0.22} />
        </mesh>
        <mesh position={[0, 3.4, -3.5]} receiveShadow>
          <boxGeometry args={[14, 7.0, 0.3]} />
          <meshStandardMaterial color="#312E4A" roughness={0.75} />
        </mesh>
        {/* Lambri Duvar Alt Şeridi & Mermer Sütunlar */}
        <mesh position={[0, 0.55, -3.30]}><boxGeometry args={[14, 1.1, 0.12]} /><meshStandardMaterial color="#1E1B2E" roughness={0.65} /></mesh>
        {[-3.1, -1.5, 1.5, 3.1].map((cx, i) => (
          <group key={i} position={[cx, 0, -3.15]}>
            <mesh position={[0, 2.25, 0]} castShadow><cylinderGeometry args={[0.20, 0.24, 4.5, 14]} /><meshStandardMaterial color="#CBD5E1" roughness={0.42} /></mesh>
            <mesh position={[0, 0.14, 0]}><boxGeometry args={[0.58, 0.28, 0.58]} /><meshStandardMaterial color="#94A3B8" roughness={0.5} /></mesh>
          </group>
        ))}
        {/* Tavan Spot Rayı & Işık Konisi */}
        <mesh position={[0, 4.0, -0.5]}><boxGeometry args={[5.4, 0.10, 0.12]} /><meshStandardMaterial color="#0F172A" metalness={0.8} /></mesh>
        {[-1.5, 0, 1.5].map((sx, i) => (
          <mesh key={i} position={[sx, 3.85, -0.5]}><coneGeometry args={[0.14, 0.26, 12]} /><meshStandardMaterial color="#FDE68A" emissive="#FACC15" emissiveIntensity={1.6} /></mesh>
        ))}
        {/* Sergi Kaidesi + Altın Şerit + Kadife Kordon Bariyerleri */}
        <group position={[0, 0, -0.4]}>
          <mesh position={[0, 0.55, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.15, 1.1, 1.15]} />
            <meshStandardMaterial color="#E2E8F0" roughness={0.32} />
          </mesh>
          <mesh position={[0, 1.11, 0]}><boxGeometry args={[1.22, 0.04, 1.22]} /><meshStandardMaterial color="#FACC15" metalness={0.82} roughness={0.22} /></mesh>
          <mesh position={[0, 0.08, 0]}><boxGeometry args={[1.28, 0.16, 1.28]} /><meshStandardMaterial color="#334155" roughness={0.5} /></mesh>
          {/* Şeffaf Cam Vitrin Çerçevesi */}
          <mesh position={[0, 1.58, 0]}><boxGeometry args={[0.98, 0.92, 0.98]} /><meshStandardMaterial color="#E0F2FE" transparent opacity={0.14} roughness={0.05} metalness={0.3} /></mesh>
        </group>
        <VelvetStanchion3D position={[0, 0, 0.55]} span={2.05} />
        {/* Zengin Çerçeveli Tablolar */}
        <FramedArt3D position={[-2.25, 2.75, -3.28]} w={1.75} h={1.28} sky="#FDE68A" hill="#92400E" sun="#F97316" />
        <FramedArt3D position={[2.25, 2.75, -3.28]} w={1.75} h={1.28} sky="#BAE6FD" hill="#166534" sun="#FACC15" />
        <FramedArt3D position={[0, 2.85, -3.28]} w={1.35} h={1.05} sky="#C4B5FD" hill="#312E81" sun="#F472B6" />
        <PottedPlant3D position={[-2.75, 0, -2.2]} scale={0.95} potColor="#334155" />
        <PottedPlant3D position={[2.75, 0, -2.2]} scale={0.95} potColor="#334155" />
        <WorldVfx3D mode={vfx} frame={frame} fps={fps} />
      </group>
    );
  }

  if (worldId === 'cozy_living_room_3d') {
    return (
      <group>
        <color attach="background" args={['#FEF3C7']} />
        <fog attach="fog" args={['#FEF3C7', 11, 26]} />
        <hemisphereLight args={['#FFFBEB', '#92400E', 1.38]} />
        <directionalLight position={[4, 7.5, 5]} intensity={1.75} color="#FFF3D6" castShadow shadow-mapSize={[1024, 1024]} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[18, 18]} />
          <meshStandardMaterial map={woodTex} roughness={0.62} />
        </mesh>
        {/* Kenarlıklı Dokuma Halı */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0.25]} receiveShadow>
          <planeGeometry args={[4.8, 3.1]} />
          <meshStandardMaterial color="#B45309" roughness={0.95} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.018, 0.25]} receiveShadow>
          <planeGeometry args={[4.4, 2.7]} />
          <meshStandardMaterial color="#FDE68A" roughness={0.95} />
        </mesh>
        <mesh position={[0, 3.4, -3.5]} receiveShadow>
          <boxGeometry args={[14, 7.2, 0.3]} />
          <meshStandardMaterial color="#FEF3C7" roughness={0.85} />
        </mesh>
        {/* Süpürgelik, Duvar Saati, Pencere & Perde */}
        <mesh position={[0, 0.14, -3.32]}><boxGeometry args={[14, 0.28, 0.08]} /><meshStandardMaterial color="#92400E" roughness={0.7} /></mesh>
        <group position={[-2.35, 2.65, -3.30]}>
          <mesh><boxGeometry args={[1.65, 1.9, 0.06]} /><meshStandardMaterial color={windowGlassColor} emissive={windowGlassEmissive} emissiveIntensity={windowGlassIntensity} /></mesh>
          <mesh position={[-0.85, 0, 0.08]}><boxGeometry args={[0.32, 2.1, 0.1]} /><meshStandardMaterial color="#F59E0B" roughness={0.85} /></mesh>
          <mesh position={[0.85, 0, 0.08]}><boxGeometry args={[0.32, 2.1, 0.1]} /><meshStandardMaterial color="#F59E0B" roughness={0.85} /></mesh>
        </group>
        {/* Duvar Saati */}
        <group position={[0, 3.18, -3.30]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.30, 0.30, 0.06, 22]} /><meshStandardMaterial color="#78350F" /></mesh>
          <mesh position={[0, 0, 0.04]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.25, 0.25, 0.02, 20]} /><meshStandardMaterial color="#FFFFFF" /></mesh>
          <mesh position={[0, 0.07, 0.06]}><boxGeometry args={[0.025, 0.14, 0.01]} /><meshStandardMaterial color="#0F172A" /></mesh>
        </group>
        <FramedArt3D position={[-0.78, 2.72, -3.30]} w={0.96} h={0.78} sky="#BAE6FD" hill="#16A34A" sun="#FACC15" />
        <FramedArt3D position={[0.98, 2.72, -3.30]} w={0.96} h={0.78} sky="#FECDD3" hill="#9F1239" sun="#FDE047" />
        {/* Kitaplık */}
        <group position={[2.45, 0, -2.95]}>
          <mesh position={[0, 1.35, 0]} castShadow><boxGeometry args={[1.25, 2.7, 0.42]} /><meshStandardMaterial color="#78350F" roughness={0.75} /></mesh>
          {[0.65, 1.35, 2.05].map((sy, r) => (
            <group key={r} position={[0, sy, 0.14]}>
              {[-0.38, -0.14, 0.10, 0.34].map((bx, c) => (
                <mesh key={c} position={[bx, 0.12, 0]}><boxGeometry args={[0.16, 0.34, 0.22]} /><meshStandardMaterial color={['#EF4444', '#0284C7', '#10B981', '#F59E0B'][(r + c) % 4]} roughness={0.65} /></mesh>
              ))}
            </group>
          ))}
        </group>
        {/* Lambader & Saksı Bitkisi */}
        <WarmFloorLamp3D position={[-2.55, 0, -2.3]} />
        <PottedPlant3D position={[-1.95, 0, -2.5]} scale={0.9} />
        {/* Mavi Rahat Kanepe (oturma yüzeyi y=0.54) + Renkli Yastıklar */}
        <group position={[0, 0, -2.0]}>
          <mesh position={[0, 0.29, 0]} castShadow receiveShadow><boxGeometry args={[4.2, 0.50, 1.15]} /><meshStandardMaterial color="#0284C7" roughness={0.8} /></mesh>
          <mesh position={[0, 0.82, -0.45]} castShadow><boxGeometry args={[4.2, 0.88, 0.30]} /><meshStandardMaterial color="#0369A1" roughness={0.8} /></mesh>
          <mesh position={[-2.02, 0.52, -0.05]} castShadow><boxGeometry args={[0.22, 0.56, 1.05]} /><meshStandardMaterial color="#0369A1" roughness={0.8} /></mesh>
          <mesh position={[2.02, 0.52, -0.05]} castShadow><boxGeometry args={[0.22, 0.56, 1.05]} /><meshStandardMaterial color="#0369A1" roughness={0.8} /></mesh>
          <mesh position={[-1.35, 0.72, -0.18]} rotation={[0.15, 0.2, 0.08]} castShadow><boxGeometry args={[0.52, 0.44, 0.18]} /><meshStandardMaterial color="#FACC15" roughness={0.85} /></mesh>
          <mesh position={[1.35, 0.72, -0.18]} rotation={[0.15, -0.2, -0.08]} castShadow><boxGeometry args={[0.52, 0.44, 0.18]} /><meshStandardMaterial color="#F43F5E" roughness={0.85} /></mesh>
        </group>
        {/* Meşe Orta Sehpa (üst yüzey y=0.48 — kupa/kitap/bardak için gerçek destek!) */}
        <group position={[0, 0, -0.62]}>
          <mesh position={[0, 0.45, 0]} castShadow receiveShadow><boxGeometry args={[1.65, 0.06, 0.68]} /><meshStandardMaterial map={woodTex} color="#FDE68A" roughness={0.48} /></mesh>
          {[[-0.68, -0.24], [0.68, -0.24], [-0.68, 0.24], [0.68, 0.24]].map(([lx, lz], i) => (
            <mesh key={i} position={[lx, 0.21, lz]} castShadow><boxGeometry args={[0.07, 0.42, 0.07]} /><meshStandardMaterial color="#92400E" roughness={0.62} /></mesh>
          ))}
        </group>
        <WorldVfx3D mode={vfx} frame={frame} fps={fps} />
      </group>
    );
  }

  if (worldId === 'city_street_park_3d') {
    return (
      <group>
        <color attach="background" args={[weatherSky ? weatherSky.sky : '#7DD3FC']} />
        <fog attach="fog" args={[weatherSky ? weatherSky.fog : '#BAE6FD', weatherSky ? weatherSky.fogNear : 11, weatherSky ? weatherSky.fogFar : 28]} />
        <mesh position={[0, 6.2, -17.5]}>
          <planeGeometry args={[52, 26]} />
          <meshBasicMaterial color={weatherSky ? weatherSky.sky : '#7DD3FC'} depthWrite={false} />
        </mesh>
        <hemisphereLight args={[weatherSky ? weatherSky.hemiTop : '#FFFFFF', '#15803D', weatherSky ? weatherSky.hemiInt : 1.25]} />
        <directionalLight position={[5, 9, 5]} intensity={weatherSky ? weatherSky.dirInt : 1.8} color={weatherSky ? weatherSky.dirColor : '#FFFBEB'} castShadow shadow-mapSize={[1024, 1024]} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[22, 22]} />
          <meshStandardMaterial map={tileTex} color="#94A3B8" roughness={0.75} />
        </mesh>
        {/* Park Çimenliği + Ağaçlar + Arka Binalar */}
        <mesh position={[0, 0.02, -4.5]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[22, 7]} />
          <meshStandardMaterial color="#22C55E" roughness={0.88} />
        </mesh>
        {[-2.6, 2.6].map((tx, idx) => (
          <group key={idx} position={[tx, 0, -2.8]}>
            <mesh position={[0, 0.9, 0]} castShadow><cylinderGeometry args={[0.16, 0.22, 1.8, 10]} /><meshStandardMaterial color="#78350F" roughness={0.9} /></mesh>
            <mesh position={[0, 2.3, 0]} castShadow><sphereGeometry args={[0.95, 14, 12]} /><meshStandardMaterial color="#16A34A" roughness={0.85} /></mesh>
          </group>
        ))}
        {[[-3.6, 3.0, -9.2, 2.0, 7.2], [0, 3.6, -10.5, 2.4, 8.5], [3.6, 2.9, -9.0, 2.0, 7.0]].map((b, i) => (
          <mesh key={i} position={[b[0], b[1], b[2]]}>
            <boxGeometry args={[b[3], b[4], 1.6]} />
            <meshStandardMaterial map={dayCityTex} roughness={0.45} />
          </mesh>
        ))}
        <CloudPuff3D position={[-2.5, 5.8, -12]} scale={1.05} drift={0.2} />
        <CloudPuff3D position={[2.8, 6.2, -13]} scale={0.95} drift={1.9} />
        {[-2.2, 2.2].map((lx, i) => (
          <group key={i} position={[lx, 0, -1.6]}>
            <mesh position={[0, 1.6, 0]}><cylinderGeometry args={[0.055, 0.07, 3.2, 8]} /><meshStandardMaterial color="#1E293B" metalness={0.7} /></mesh>
            <mesh position={[0, 3.25, 0]}><sphereGeometry args={[0.18, 12, 10]} /><meshStandardMaterial color="#FEF3C7" emissive="#FDE047" emissiveIntensity={1.2} /></mesh>
          </group>
        ))}
        <group>
          <mesh position={[0, 0.35, -2.5]} castShadow><boxGeometry args={[1.65, 0.10, 0.56]} /><meshStandardMaterial color="#78350F" roughness={0.75} /></mesh>
          <mesh position={[-0.68, 0.175, -2.5]} castShadow><boxGeometry args={[0.10, 0.35, 0.44]} /><meshStandardMaterial color="#334155" metalness={0.5} roughness={0.45} /></mesh>
          <mesh position={[0.68, 0.175, -2.5]} castShadow><boxGeometry args={[0.10, 0.35, 0.44]} /><meshStandardMaterial color="#334155" metalness={0.5} roughness={0.45} /></mesh>
          <mesh position={[0, 0.66, -2.74]} castShadow><boxGeometry args={[1.65, 0.42, 0.08]} /><meshStandardMaterial color="#78350F" roughness={0.75} /></mesh>
        </group>
        <WorldVfx3D mode={vfx} frame={frame} fps={fps} />
      </group>
    );
  }

  if (worldId === 'split_comparison_stage_3d') {
    return (
      <group>
        <color attach="background" args={['#0F172A']} />
        <hemisphereLight args={['#FFFFFF', '#1E293B', 1.25]} />
        <directionalLight position={[3, 8, 5]} intensity={1.7} castShadow shadow-mapSize={[1024, 1024]} />
        <pointLight position={[-2.6, 3.0, -0.8]} color="#FB7185" intensity={1.8} distance={8} />
        <pointLight position={[2.6, 3.0, -0.8]} color="#34D399" intensity={1.8} distance={8} />
        {/* Sol Pembe/Kırmızı Taraf vs Sağ Turkuaz/Yeşil Taraf */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-4.5, 0, 0]} receiveShadow>
          <planeGeometry args={[9, 18]} />
          <meshStandardMaterial color="#FECDD3" roughness={0.5} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[4.5, 0, 0]} receiveShadow>
          <planeGeometry args={[9, 18]} />
          <meshStandardMaterial color="#A7F3D0" roughness={0.5} />
        </mesh>
        <mesh position={[-4.5, 3.4, -3.5]}><boxGeometry args={[9, 7.2, 0.2]} /><meshStandardMaterial color="#FDA4AF" roughness={0.68} /></mesh>
        <mesh position={[4.5, 3.4, -3.5]}><boxGeometry args={[9, 7.2, 0.2]} /><meshStandardMaterial color="#6EE7B7" roughness={0.68} /></mesh>
        {/* Mimari yivli paneller & neon ışık çubukları */}
        {[-3.4, -2.2, -1.0].map((lx, i) => (
          <mesh key={`sl-${i}`} position={[lx, 3.2, -3.32]}><boxGeometry args={[0.38, 6.4, 0.14]} /><meshStandardMaterial color="#E11D48" roughness={0.5} /></mesh>
        ))}
        {[1.0, 2.2, 3.4].map((rx, i) => (
          <mesh key={`sr-${i}`} position={[rx, 3.2, -3.32]}><boxGeometry args={[0.38, 6.4, 0.14]} /><meshStandardMaterial color="#059669" roughness={0.5} /></mesh>
        ))}
        <mesh position={[-2.4, 3.1, -3.22]}><boxGeometry args={[0.06, 5.2, 0.04]} /><meshBasicMaterial color="#FFF1F2" /></mesh>
        <mesh position={[2.4, 3.1, -3.22]}><boxGeometry args={[0.06, 5.2, 0.04]} /><meshBasicMaterial color="#ECFDF5" /></mesh>
        {/* Podyum basamakları */}
        <mesh position={[-2.0, 0.08, -1.2]} receiveShadow><boxGeometry args={[2.8, 0.16, 1.4]} /><meshStandardMaterial color="#BE123C" roughness={0.45} /></mesh>
        <mesh position={[2.0, 0.08, -1.2]} receiveShadow><boxGeometry args={[2.8, 0.16, 1.4]} /><meshStandardMaterial color="#047857" roughness={0.45} /></mesh>
        {/* Merkez bölme & neon üst kemer */}
        <mesh position={[0, 3.4, -3.34]}><boxGeometry args={[0.18, 7.2, 0.28]} /><meshStandardMaterial color="#0F172A" /></mesh>
        <mesh position={[0, 3.2, -3.15]}><boxGeometry args={[0.06, 6.4, 0.06]} /><meshBasicMaterial color="#FACC15" /></mesh>
        <mesh position={[0, 2.9, -2.9]}><torusGeometry args={[2.9, 0.08, 10, 40, Math.PI]} /><meshStandardMaterial color="#1E293B" emissive="#38BDF8" emissiveIntensity={1.1} /></mesh>
        <WorldVfx3D mode={vfx} frame={frame} fps={fps} />
      </group>
    );
  }

  if (worldId === 'ocean_abyss_3d') {
    return (
      <group>
        <color attach="background" args={['#0369A1']} />
        <fog attach="fog" args={['#0284C7', 7, 22]} />
        <hemisphereLight args={['#BAE6FD', '#0F172A', 1.3]} />
        <directionalLight position={[2, 9, 4]} intensity={1.75} color="#E0F2FE" castShadow shadow-mapSize={[1024, 1024]} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[22, 22]} />
          <meshStandardMaterial color="#0EA5E9" roughness={0.85} />
        </mesh>
        {/* Çapraz sualtı güneş hüzmeleri (God-Rays) */}
        {[-2.4, 0, 2.4].map((gx, i) => (
          <mesh key={`ray-${i}`} position={[gx, 3.8, -3.6]} rotation={[0.12, 0, -0.22 + i * 0.08]}>
            <coneGeometry args={[1.25, 8.2, 16, 1, true]} />
            <meshBasicMaterial color="#BAE6FD" transparent opacity={0.11} side={2} depthWrite={false} />
          </mesh>
        ))}
        {/* Deniz tabanı kayalıkları */}
        {[[-3.4, 0.35, -3.0, 1.3], [3.2, 0.4, -3.2, 1.5], [-1.2, 0.28, -5.2, 1.9], [1.6, 0.32, -5.6, 1.6]].map(([rx, ry, rz, rs], i) => (
          <mesh key={`ob-${i}`} position={[rx, ry, rz]} scale={[rs, 0.7, rs * 0.9]} receiveShadow><sphereGeometry args={[0.55, 12, 10]} /><meshStandardMaterial color="#1E3A5F" roughness={0.92} /></mesh>
        ))}
        {/* Mercan Kayalıkları Bahçesi */}
        {[[-2.6, 1.1, -3.4, '#F43F5E'], [-1.8, 0.75, -3.8, '#FB7185'], [2.4, 1.25, -3.8, '#F97316'], [-3.5, 1.4, -5.0, '#10B981'], [3.3, 1.5, -5.4, '#8B5CF6'], [0.6, 0.9, -4.8, '#FACC15']].map(([cx, ch, cz, cc], i) => (
          <mesh key={`co-${i}`} position={[cx, ch * 0.5, cz]} rotation={[0, 0, (i % 2 ? 0.14 : -0.14)]} castShadow>
            <capsuleGeometry args={[0.26, ch, 8, 12]} />
            <meshStandardMaterial color={cc} roughness={0.65} />
          </mesh>
        ))}
        {/* Salınan su yosunları */}
        {[-4.0, -3.0, 2.9, 3.9].map((kx, i) => (
          <mesh key={`kp-${i}`} position={[kx, 1.4, -4.2]} rotation={[0, 0, Math.sin(t * 1.8 + i) * 0.14]}>
            <boxGeometry args={[0.14, 2.8, 0.06]} />
            <meshStandardMaterial color="#15803D" roughness={0.8} />
          </mesh>
        ))}
        {/* Uzakta yüzen balık silüetleri */}
        {[0, 1, 2, 3].map((fi) => {
          const fx = ((t * (0.45 + fi * 0.12) + fi * 2.1) % 10) - 5;
          return (
            <mesh key={`fsh-${fi}`} position={[fx, 2.3 + fi * 0.55, -6.2 - fi * 0.5]} scale={[1.6, 0.65, 0.4]}>
              <sphereGeometry args={[0.16, 10, 8]} />
              <meshStandardMaterial color={fi % 2 ? '#FDE047' : '#38BDF8'} />
            </mesh>
          );
        })}
        <WorldVfx3D mode={vfx === 'floating_dust' ? 'bubbles' : vfx} frame={frame} fps={fps} />
      </group>
    );
  }

  if (worldId === 'space_cosmos_3d') {
    return (
      <group>
        <color attach="background" args={['#050816']} />
        <fog attach="fog" args={['#050816', 11, 32]} />
        <hemisphereLight args={['#BAE6FD', '#1E1B4B', 1.1]} />
        <directionalLight position={[5, 6, 5]} intensity={1.8} color="#FEF3C7" castShadow shadow-mapSize={[1024, 1024]} />
        <pointLight position={[-2.8, 2.4, -1.6]} color="#38BDF8" intensity={1.9} distance={10} />
        <mesh position={[0, 4.8, -14.2]}><planeGeometry args={[34, 18]} /><meshBasicMaterial map={nebulaTex} /></mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[22, 22]} />
          <meshStandardMaterial map={hexTex} color="#1E293B" roughness={0.35} metalness={0.38} />
        </mesh>
        <mesh position={[0, 0.02, -0.2]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[2.8, 0.04, 8, 48]} /><meshStandardMaterial color="#38BDF8" emissive="#0284C7" emissiveIntensity={1.4} /></mesh>
        {/* Dev Halkalı Gezegen + Hilal Ay */}
        <group position={[1.9, 3.85, -8.8]} rotation={[0.35, 0.2 + t * 0.08, 0.25]}>
          <mesh><sphereGeometry args={[1.65, 24, 20]} /><meshStandardMaterial color="#F59E0B" roughness={0.5} /></mesh>
          <mesh rotation={[Math.PI / 2.2, 0, 0]}><torusGeometry args={[2.45, 0.18, 10, 36]} /><meshStandardMaterial color="#FDE68A" roughness={0.4} /></mesh>
        </group>
        <mesh position={[-3.0, 4.4, -9.6]}><sphereGeometry args={[0.78, 20, 16]} /><meshStandardMaterial color="#CBD5E1" emissive="#60A5FA" emissiveIntensity={0.28} roughness={0.8} /></mesh>
        {/* Süzülen asteroitler */}
        {[[-3.4, 2.0, -5.8], [3.5, 2.3, -6.2], [-2.1, 3.2, -7.2]].map(([ax, ay, az], i) => (
          <mesh key={`ast-${i}`} position={[ax, ay + Math.sin(t * 1.4 + i) * 0.15, az]} rotation={[t * 0.4, t * 0.3, 0]}>
            <dodecahedronGeometry args={[0.32 + i * 0.08, 0]} />
            <meshStandardMaterial color="#475569" roughness={0.9} />
          </mesh>
        ))}
        <WorldVfx3D mode={vfx === 'floating_dust' ? 'sparks' : vfx} frame={frame} fps={fps} />
      </group>
    );
  }

  if (worldId === 'bedroom_night_3d') {
    const isMorningRoom = isDayMood;
    const isSunsetRoom = isSunsetMood;
    const wallHex = isMorningRoom ? '#F5ECD7' : (isSunsetRoom ? '#FDE6CC' : '#334155');
    const bgHex = isMorningRoom ? '#FEF3C7' : (isSunsetRoom ? '#FDBA74' : '#1E293B');
    const floorTint = isMorningRoom ? '#B48356' : (isSunsetRoom ? '#9C6B43' : '#64748B');
    const curtainHex = isMorningRoom ? '#B45309' : (isSunsetRoom ? '#9A3412' : '#1E1B4B');
    const quiltHex = isMorningRoom ? '#0284C7' : (isSunsetRoom ? '#7C2D12' : '#312E81');
    const blanketHex = isMorningRoom ? '#38BDF8' : (isSunsetRoom ? '#EA580C' : '#4338CA');
    return (
      <group>
        <color attach="background" args={[bgHex]} />
        <fog attach="fog" args={[bgHex, 11, 26]} />
        <hemisphereLight args={[isMorningRoom ? '#FFFBEB' : '#BAE6FD', isMorningRoom ? '#D97706' : '#312E81', isMorningRoom ? 1.55 : 1.35]} />
        <directionalLight position={[isMorningRoom ? -3.5 : 3, 7, 5]} intensity={isMorningRoom ? 2.1 : 1.55} color={isMorningRoom ? '#FEF3C7' : '#DBEAFE'} castShadow shadow-mapSize={[1024, 1024]} />
        {isMorningRoom ? (
          <pointLight position={[-1.0, 2.9, -1.2]} color="#FEF08A" intensity={2.2} distance={10} />
        ) : (
          <pointLight position={[1.6, 1.6, -0.8]} color="#FDE047" intensity={2.6} distance={8} />
        )}
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[18, 18]} /><meshStandardMaterial map={woodTex} color={floorTint} roughness={0.65} /></mesh>
        <mesh position={[0, 3.4, -3.5]} receiveShadow><boxGeometry args={[14, 7.2, 0.3]} /><meshStandardMaterial color={wallHex} roughness={0.78} /></mesh>
        {/* Pencere (Saat / Gökyüzü Duygusuna Göre Dinamik: Sabah Güneşi vs Gece Ayı!) */}
        {isMorningRoom || isSunsetRoom ? (
          <group>
            <mesh position={[-1.0, 2.85, -3.32]}>
              <boxGeometry args={[2.1, 2.25, 0.10]} />
              <meshStandardMaterial color={isSunsetRoom ? '#FB923C' : '#7DD3FC'} emissive={isSunsetRoom ? '#EA580C' : '#FDE68A'} emissiveIntensity={0.78} />
            </mesh>
            {/* Altın ufuk şeridi + yükselen sabah güneşi */}
            <mesh position={[-1.0, 2.15, -3.26]}>
              <planeGeometry args={[2.02, 0.85]} />
              <meshBasicMaterial color={isSunsetRoom ? '#FDBA74' : '#FEF3C7'} />
            </mesh>
            <mesh position={[-0.85, 2.58, -3.25]}>
              <sphereGeometry args={[0.30, 16, 14]} />
              <meshBasicMaterial color="#FEF08A" />
            </mesh>
            {/* Pencere doğraması */}
            <mesh position={[-1.0, 2.85, -3.23]}><boxGeometry args={[2.14, 0.08, 0.06]} /><meshStandardMaterial color="#FFFFFF" roughness={0.5} /></mesh>
            <mesh position={[-1.0, 2.85, -3.23]}><boxGeometry args={[0.08, 2.28, 0.06]} /><meshStandardMaterial color="#FFFFFF" roughness={0.5} /></mesh>
            {/* Pencereden odaya süzülen diyagonal sabah güneş hüzmesi */}
            <mesh position={[-0.25, 1.9, -1.65]} rotation={[0.42, 0.25, -0.35]}>
              <coneGeometry args={[1.45, 3.8, 16, 1, true]} />
              <meshBasicMaterial color="#FEF9C3" transparent opacity={0.14} side={2} depthWrite={false} />
            </mesh>
          </group>
        ) : (
          <group>
            <mesh position={[-1.0, 2.85, -3.32]}><boxGeometry args={[2.1, 2.25, 0.10]} /><meshBasicMaterial map={nebulaTex} /></mesh>
            <mesh position={[-0.75, 3.25, -3.26]}><sphereGeometry args={[0.28, 14, 14]} /><meshBasicMaterial color="#FEF08A" /></mesh>
          </group>
        )}
        {[-2.18, 0.18].map((cx, i) => (
          <mesh key={`bc-${i}`} position={[cx, 2.85, -3.22]}><boxGeometry args={[0.42, 2.65, 0.14]} /><meshStandardMaterial color={curtainHex} roughness={0.9} /></mesh>
        ))}
        {/* Sıcak peri ışık dizisi (yalnızca gece/günbatımı) */}
        {!isMorningRoom ? Array.from({ length: 11 }, (_, i) => (
          <mesh key={`fl-${i}`} position={[-3.0 + i * 0.6, 4.15 - Math.sin((i / 10) * Math.PI) * 0.45, -3.24]}>
            <sphereGeometry args={[0.065, 8, 8]} />
            <meshStandardMaterial color="#FEF08A" emissive="#FACC15" emissiveIntensity={1.9} />
          </mesh>
        )) : null}
        {/* Kitaplık */}
        <group position={[-2.9, 0, -3.05]}>
          <mesh position={[0, 1.45, 0]} castShadow><boxGeometry args={[1.3, 2.9, 0.42]} /><meshStandardMaterial color="#451A03" roughness={0.72} /></mesh>
          {[0.65, 1.35, 2.05].map((by, r) => (
            <group key={`bb-${r}`} position={[0, by, 0.14]}>
              {[-0.4, -0.15, 0.1, 0.35].map((bx, c) => (
                <mesh key={`bk-${r}-${c}`} position={[bx, 0.14, 0]}><boxGeometry args={[0.16, 0.36, 0.22]} /><meshStandardMaterial color={['#EF4444', '#38BDF8', '#FACC15', '#22C55E'][(r + c) % 4]} /></mesh>
              ))}
            </group>
          ))}
        </group>
        {/* Yatak (ergonomik yükseklik y=0.56) & Başlık & Komodin & Lamba */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0.2]}><planeGeometry args={[4.4, 2.6]} /><meshStandardMaterial color={isMorningRoom ? '#D6C7B2' : '#475569'} roughness={0.95} /></mesh>
        <group position={[0, 0, -2.0]}>
          <mesh position={[0, 0.16, 0]} castShadow receiveShadow><boxGeometry args={[3.45, 0.28, 1.84]} /><meshStandardMaterial color="#451A03" roughness={0.72} /></mesh>
          <mesh position={[0, 0.42, 0]} castShadow receiveShadow><boxGeometry args={[3.34, 0.28, 1.76]} /><meshStandardMaterial color={quiltHex} roughness={0.85} /></mesh>
          <mesh position={[0, 0.565, 0.25]} receiveShadow><boxGeometry args={[3.36, 0.06, 1.24]} /><meshStandardMaterial color={blanketHex} roughness={0.88} /></mesh>
          <mesh position={[0, 0.72, -0.88]} castShadow><boxGeometry args={[3.5, 1.25, 0.16]} /><meshStandardMaterial color="#78350F" roughness={0.7} /></mesh>
          <mesh position={[-0.78, 0.64, -0.58]} castShadow><boxGeometry args={[1.05, 0.20, 0.44]} /><meshStandardMaterial color="#F8FAFC" roughness={0.9} /></mesh>
          <mesh position={[0.78, 0.64, -0.58]} castShadow><boxGeometry args={[1.05, 0.20, 0.44]} /><meshStandardMaterial color="#F8FAFC" roughness={0.9} /></mesh>
        </group>
        <mesh position={[2.0, 0.35, -2.2]} castShadow><boxGeometry args={[0.72, 0.70, 0.65]} /><meshStandardMaterial color="#78350F" roughness={0.75} /></mesh>
        <mesh position={[2.14, 0.87, -2.30]}>
          <cylinderGeometry args={[0.12, 0.18, 0.32, 12]} />
          <meshStandardMaterial color={isMorningRoom ? '#F5F5F4' : '#FEF08A'} emissive={isMorningRoom ? '#000000' : '#FDE047'} emissiveIntensity={isMorningRoom ? 0 : 1.4} />
        </mesh>
        <FramedArt3D position={[1.7, 2.85, -3.30]} w={1.15} h={0.85} sky={isMorningRoom ? '#7DD3FC' : '#1E3A8A'} hill={isMorningRoom ? '#15803D' : '#0F172A'} sun="#FDE68A" />
        <WorldVfx3D mode={vfx} frame={frame} fps={fps} />
      </group>
    );
  }

  if (worldId === 'forest_meadow_3d') {
    return (
      <group>
        <color attach="background" args={[weatherSky ? weatherSky.sky : '#BAE6FD']} />
        <fog attach="fog" args={[weatherSky ? weatherSky.fog : '#D1FAE5', weatherSky ? weatherSky.fogNear : 11, weatherSky ? weatherSky.fogFar : 28]} />
        <hemisphereLight args={[weatherSky ? weatherSky.hemiTop : '#FFFFFF', weatherSky && weatherSky.groundSnow ? '#CBD5E1' : '#16A34A', weatherSky ? weatherSky.hemiInt : 1.35]} />
        <directionalLight position={[5, 8.5, 4]} intensity={weatherSky ? weatherSky.dirInt : 1.75} color={weatherSky ? weatherSky.dirColor : '#FEF3C7'} castShadow shadow-mapSize={[1024, 1024]} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[26, 26]} /><meshStandardMaterial color={weatherSky && weatherSky.groundSnow ? weatherSky.groundSnow : '#4ADE80'} roughness={0.9} /></mesh>
        {/* Katmanlı yeşil tepeler */}
        {[[-4.5, 0.2, -10.5, 5.2], [0.5, 0.4, -12.0, 6.4], [5.2, 0.3, -10.8, 5.4]].map(([hx, hy, hz, hs], i) => (
          <mesh key={`hl-${i}`} position={[hx, hy, hz]} scale={[1.6, 0.55, 0.9]}><sphereGeometry args={[hs, 18, 12]} /><meshStandardMaterial color={i % 2 ? '#16A34A' : '#22C55E'} roughness={0.95} /></mesh>
        ))}
        {/* Rustik ahşap çit */}
        {[-3.4, -1.8, -0.2, 1.4, 3.0].map((px, i) => (
          <mesh key={`fp-${i}`} position={[px, 0.42, -2.6]} castShadow><boxGeometry args={[0.12, 0.84, 0.12]} /><meshStandardMaterial color="#78350F" roughness={0.88} /></mesh>
        ))}
        <mesh position={[-0.2, 0.62, -2.6]}><boxGeometry args={[6.8, 0.08, 0.08]} /><meshStandardMaterial color="#92400E" roughness={0.88} /></mesh>
        <mesh position={[-0.2, 0.32, -2.6]}><boxGeometry args={[6.8, 0.08, 0.08]} /><meshStandardMaterial color="#92400E" roughness={0.88} /></mesh>
        {/* Derinlikli 10 ağaç */}
        {[-4.2, -3.0, -1.6, 0.2, 1.8, 3.2, 4.4, -2.4, 2.5, -0.8].map((fx, i) => (
          <group key={i} position={[fx, 0, -3.6 - (i % 3) * 1.9]}>
            <mesh position={[0, 1.0, 0]} castShadow><cylinderGeometry args={[0.16, 0.22, 2.0, 10]} /><meshStandardMaterial color="#78350F" roughness={0.9} /></mesh>
            {i % 3 === 0 ? (
              <mesh position={[0, 2.4, 0]} castShadow><sphereGeometry args={[1.05, 12, 10]} /><meshStandardMaterial color="#22C55E" roughness={0.86} /></mesh>
            ) : (
              <>
                <mesh position={[0, 2.6, 0]} castShadow><coneGeometry args={[1.1, 2.4, 12]} /><meshStandardMaterial color="#15803D" roughness={0.85} /></mesh>
                <mesh position={[0, 3.5, 0]} castShadow><coneGeometry args={[0.8, 1.7, 12]} /><meshStandardMaterial color="#16A34A" roughness={0.85} /></mesh>
              </>
            )}
          </group>
        ))}
        {/* Çiçek öbekleri */}
        {[[-2.6, -1.5, '#FACC15'], [-1.4, -1.8, '#F472B6'], [1.5, -1.7, '#FDE047'], [2.8, -1.4, '#FB7185']].map(([fx, fz, fc], i) => (
          <mesh key={`flw-${i}`} position={[fx, 0.14, fz]}><sphereGeometry args={[0.11, 8, 8]} /><meshStandardMaterial color={fc} roughness={0.6} /></mesh>
        ))}
        <CloudPuff3D position={[-2.2, 5.4, -10]} scale={1.05} drift={0.3} />
        <CloudPuff3D position={[2.4, 5.9, -12]} scale={0.95} drift={1.6} />
        {[[-2.1, 0.24, -1.2], [2.2, 0.22, -1.4]].map(([rx, ry, rz], i) => (
          <mesh key={i} position={[rx, ry, rz]} scale={[1.3, 0.75, 1.1]} castShadow><sphereGeometry args={[0.38, 10, 8]} /><meshStandardMaterial color="#64748B" roughness={0.92} /></mesh>
        ))}
        <WorldVfx3D mode={vfx} frame={frame} fps={fps} />
      </group>
    );
  }

  if (worldId === 'historic_workshop_3d') {
    const fgFlick = 1 + Math.sin(t * 15) * 0.14;
    return (
      <group>
        <color attach="background" args={['#5C280B']} />
        <fog attach="fog" args={['#78350F', 10, 24]} />
        <hemisphereLight args={['#FDE68A', '#451A03', 1.25]} />
        <directionalLight position={[4, 7.5, 5]} intensity={1.7} color="#FDE68A" castShadow shadow-mapSize={[1024, 1024]} />
        <pointLight position={[-2.1, 1.4, -1.6]} color="#FB923C" intensity={2.6 * fgFlick} distance={8} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[18, 18]} /><meshStandardMaterial map={woodTex} roughness={0.72} /></mesh>
        <mesh position={[0, 3.4, -3.5]} receiveShadow><boxGeometry args={[14, 7.2, 0.3]} /><meshStandardMaterial map={stoneTex} color="#92400E" roughness={0.88} /></mesh>
        {/* Ahşap Tavan Kirişleri */}
        {[-2.2, 0, 2.2].map((kx, i) => (
          <mesh key={i} position={[kx, 4.45, -1.5]} castShadow><boxGeometry args={[0.26, 0.28, 6.2]} /><meshStandardMaterial color="#451A03" roughness={0.85} /></mesh>
        ))}
        {/* Parlayan Taş Demirci Ocağı + Baca */}
        <group position={[-2.2, 0, -2.15]}>
          <mesh position={[0, 0.55, 0]} castShadow><boxGeometry args={[1.55, 1.1, 1.1]} /><meshStandardMaterial map={stoneTex} color="#64748B" roughness={0.9} /></mesh>
          <mesh position={[0, 1.22, 0]} scale={[1, fgFlick, 1]}><coneGeometry args={[0.32, 0.55, 10]} /><meshStandardMaterial color="#F97316" emissive="#EA580C" emissiveIntensity={2.1} /></mesh>
          <mesh position={[0, 2.7, -0.15]} castShadow><boxGeometry args={[1.15, 2.4, 0.78]} /><meshStandardMaterial color="#334155" roughness={0.82} /></mesh>
        </group>
        {/* Meşe Kütük + Demir Örs */}
        <group position={[0.15, 0, -1.25]}>
          <mesh position={[0, 0.34, 0]} castShadow><cylinderGeometry args={[0.30, 0.34, 0.68, 14]} /><meshStandardMaterial color="#78350F" roughness={0.88} /></mesh>
          <mesh position={[0, 0.78, 0]} castShadow><boxGeometry args={[0.66, 0.24, 0.28]} /><meshStandardMaterial color="#334155" metalness={0.85} roughness={0.32} /></mesh>
          <mesh position={[0.42, 0.80, 0]} rotation={[0, 0, -Math.PI / 2]}><coneGeometry args={[0.11, 0.28, 8]} /><meshStandardMaterial color="#475569" metalness={0.85} roughness={0.3} /></mesh>
        </group>
        {/* Arka Tezgah, Duvar Rafları, Çömlekler, Kalkan ve Pirinç Çarklar */}
        <mesh position={[1.45, 0.55, -2.2]} castShadow receiveShadow><boxGeometry args={[3.4, 1.1, 1.0]} /><meshStandardMaterial map={woodTex} color="#B45309" roughness={0.65} /></mesh>
        <mesh position={[1.65, 2.2, -3.22]} castShadow><boxGeometry args={[2.6, 0.12, 0.45]} /><meshStandardMaterial color="#451A03" /></mesh>
        {[0.8, 1.4, 2.0, 2.5].map((jx, i) => (
          <mesh key={i} position={[jx, 2.45, -3.15]}><cylinderGeometry args={[0.10, 0.13, 0.38, 10]} /><meshStandardMaterial color={['#D97706', '#9A3412', '#64748B', '#FACC15'][i]} roughness={0.5} metalness={i >= 2 ? 0.6 : 0.1} /></mesh>
        ))}
        {/* Duvar Asılı Yuvarlak Kalkan */}
        <group position={[0.15, 2.85, -3.26]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.50, 0.50, 0.08, 20]} /><meshStandardMaterial color="#92400E" roughness={0.75} /></mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.50, 0.04, 8, 22]} /><meshStandardMaterial color="#94A3B8" metalness={0.85} /></mesh>
          <mesh position={[0, 0, 0.05]}><sphereGeometry args={[0.11, 12, 10]} /><meshStandardMaterial color="#CBD5E1" metalness={0.88} /></mesh>
        </group>
        <mesh position={[-1.0, 3.05, -3.28]} rotation={[0, 0, t * 0.6]}><torusGeometry args={[0.45, 0.075, 8, 16]} /><meshStandardMaterial color="#FACC15" metalness={0.82} roughness={0.25} /></mesh>
        <BarrelCrateCluster3D position={[2.35, 0, -1.0]} />
        <WorldVfx3D mode={vfx} frame={frame} fps={fps} />
      </group>
    );
  }

  if (worldId === 'airplane_cabin_3d') {
    const cloudDrift = (t * 0.14) % 1.0;
    return (
      <group>
        <color attach="background" args={['#BAE6FD']} />
        <fog attach="fog" args={['#BAE6FD', 9, 24]} />
        <hemisphereLight args={['#FFFFFF', '#334155', 1.32]} />
        <directionalLight position={[3, 7, 5]} intensity={1.75} color="#FFFFFF" castShadow shadow-mapSize={[1024, 1024]} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[14, 16]} /><meshStandardMaterial color="#334155" roughness={0.82} /></mesh>
        {/* Koridor halı şeridi + kenar şeritleri */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}><planeGeometry args={[1.3, 14]} /><meshStandardMaterial color="#1E3A8A" roughness={0.9} /></mesh>
        {[-0.66, 0.66].map((lx, i) => (
          <mesh key={`aisle-${i}`} rotation={[-Math.PI / 2, 0, 0]} position={[lx, 0.014, 0]}>
            <planeGeometry args={[0.045, 14]} />
            <meshBasicMaterial color="#93C5FD" transparent opacity={0.65} />
          </mesh>
        ))}
        {/* Kabin Duvarları + İç Panel Kaburgaları */}
        <mesh position={[0, 3.0, -3.25]} receiveShadow><boxGeometry args={[10.4, 6.2, 0.3]} /><meshStandardMaterial color="#F8FAFC" roughness={0.44} /></mesh>
        <mesh position={[0, 0.72, -3.08]}><boxGeometry args={[10.2, 1.4, 0.08]} /><meshStandardMaterial color="#E2E8F0" roughness={0.5} /></mesh>
        {[-3.0, -1.5, 0, 1.5, 3.0].map((rx, i) => (
          <mesh key={`rib-${i}`} position={[rx, 3.0, -3.03]}><boxGeometry args={[0.14, 6.0, 0.14]} /><meshStandardMaterial color="#CBD5E1" roughness={0.4} /></mesh>
        ))}
        {/* Baş üstü bagaj dolapları + mandal çizgileri + sıcak okuma ışığı konileri */}
        <mesh position={[0, 4.18, -2.55]} castShadow><boxGeometry args={[9.6, 0.88, 1.18]} /><meshStandardMaterial color="#E2E8F0" roughness={0.36} /></mesh>
        <mesh position={[0, 3.74, -1.96]}><boxGeometry args={[9.6, 0.05, 0.05]} /><meshStandardMaterial color="#94A3B8" roughness={0.35} /></mesh>
        {[-2.4, -0.8, 0.8, 2.4].map((bx, i) => (
          <group key={`bin-${i}`} position={[bx, 4.02, -1.95]}>
            <mesh><boxGeometry args={[0.34, 0.07, 0.04]} /><meshStandardMaterial color="#64748B" roughness={0.3} metalness={0.5} /></mesh>
            {/* Sıcak okuma ışığı noktası + yumuşak ışık konisi */}
            <mesh position={[0, -0.34, -0.18]}>
              <sphereGeometry args={[0.055, 8, 8]} />
              <meshStandardMaterial color="#FEF9C3" emissive="#FDE68A" emissiveIntensity={1.6} />
            </mesh>
            <mesh position={[0, -1.15, -0.05]} rotation={[0.14, 0, 0]}>
              <coneGeometry args={[0.42, 1.65, 14, 1, true]} />
              <meshBasicMaterial color="#FEF3C7" transparent opacity={0.11} side={2} depthWrite={false} />
            </mesh>
          </group>
        ))}
        {/* Çift Çerçeveli Gömme Oval Kabin Pencereleri + Gökyüzü Camı + Sürüklenen Beyaz Bulutlar */}
        {[-2.25, -0.75, 0.75, 2.25].map((wx, i) => {
          const cx = ((cloudDrift + i * 0.27) % 1.0 - 0.5) * 0.24;
          return (
            <group key={`win-${i}`} position={[wx, 2.38, -3.06]}>
              {/* Dış alüminyum çerçeve (yassı oval kabin çerçevesi) */}
              <mesh scale={[1, 1, 0.14]}><capsuleGeometry args={[0.35, 0.44, 10, 16]} /><meshStandardMaterial color="#CBD5E1" roughness={0.28} metalness={0.42} /></mesh>
              {/* İç koyu conta / gömme derinlik çerçevesi */}
              <mesh position={[0, 0, 0.032]} scale={[1, 1, 0.10]}><capsuleGeometry args={[0.295, 0.39, 10, 16]} /><meshStandardMaterial color="#475569" roughness={0.52} /></mesh>
              {/* Parlak gökyüzü mavisi cam */}
              <mesh position={[0, 0, 0.055]} scale={[1, 1, 0.06]}><capsuleGeometry args={[0.255, 0.35, 10, 16]} /><meshStandardMaterial color="#38BDF8" emissive="#7DD3FC" emissiveIntensity={1.15} roughness={0.08} /></mesh>
              {/* Alt ufuk / güneş yansıması bandı */}
              <mesh position={[0, -0.15, 0.078]}>
                <planeGeometry args={[0.38, 0.18]} />
                <meshBasicMaterial color="#E0F2FE" transparent opacity={0.78} />
              </mesh>
              {/* Sürüklenen beyaz bulut kümeleri */}
              <mesh position={[cx - 0.05, -0.02, 0.092]} scale={[1.25, 0.68, 0.18]}>
                <sphereGeometry args={[0.095, 10, 8]} />
                <meshBasicMaterial color="#FFFFFF" />
              </mesh>
              <mesh position={[cx + 0.08, 0.06, 0.094]} scale={[1.1, 0.62, 0.18]}>
                <sphereGeometry args={[0.072, 10, 8]} />
                <meshBasicMaterial color="#FFFFFF" transparent opacity={0.95} />
              </mesh>
              {/* Üst gölge siperliği */}
              <mesh position={[0, 0.28, 0.088]}>
                <boxGeometry args={[0.38, 0.075, 0.022]} />
                <meshStandardMaterial color="#E2E8F0" roughness={0.48} />
              </mesh>
            </group>
          );
        })}
        {/* Arka Sıra Koltuklar + Hafif Oturan Yolcu Silüetleri (z < -1.4) */}
        <group position={[0, 0, -2.05]}>
          <mesh position={[0, 0.44, 0]} castShadow><boxGeometry args={[4.6, 0.56, 0.68]} /><meshStandardMaterial color="#1E40AF" roughness={0.78} /></mesh>
          {[-1.65, -0.58, 0.58, 1.65].map((sx, i) => (
            <group key={`hr-${i}`} position={[sx, 0, -0.26]}>
              <mesh position={[0, 0.92, 0]} castShadow><boxGeometry args={[0.76, 0.78, 0.16]} /><meshStandardMaterial color="#1D4ED8" roughness={0.72} /></mesh>
              <mesh position={[0, 1.24, 0.09]}><boxGeometry args={[0.56, 0.20, 0.02]} /><meshStandardMaterial color="#F8FAFC" roughness={0.86} /></mesh>
              {/* Arka sıra oturan yolcu silüeti (dış koltuklarda derinlik için) */}
              {i !== 1 ? (
                <group position={[0, 0.72, 0.18]}>
                  <mesh position={[0, 0.22, 0]}><capsuleGeometry args={[0.16, 0.24, 6, 10]} /><meshStandardMaterial color={['#475569', '#334155', '#64748B', '#374151'][i]} roughness={0.82} /></mesh>
                  <mesh position={[0, 0.54, 0]}><sphereGeometry args={[0.145, 10, 10]} /><meshStandardMaterial color={['#C69C72', '#E2C2A4', '#8D5524', '#D6B497'][i]} roughness={0.75} /></mesh>
                  <mesh position={[0, 0.60, -0.02]}><sphereGeometry args={[0.148, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55]} /><meshStandardMaterial color={['#1E293B', '#78350F', '#0F172A', '#451A03'][i]} roughness={0.85} /></mesh>
                </group>
              ) : null}
            </group>
          ))}
        </group>
        <WorldVfx3D mode={vfx} frame={frame} fps={fps} />
      </group>
    );
  }

  if (worldId === 'factory_floor_3d') {
    return (
      <group>
        <color attach="background" args={['#1E293B']} />
        <fog attach="fog" args={['#1E293B', 10, 26]} />
        <hemisphereLight args={['#E2E8F0', '#0F172A', 1.2]} />
        <directionalLight position={[4, 8, 5]} intensity={1.7} color="#FEF3C7" castShadow shadow-mapSize={[1024, 1024]} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[18, 18]} /><meshStandardMaterial map={tileTex} roughness={0.5} /></mesh>
        {/* Sarı güvenlik şeridi */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, -0.75]}><planeGeometry args={[14, 0.18]} /><meshStandardMaterial color="#FACC15" roughness={0.6} /></mesh>
        <mesh position={[0, 3.4, -3.5]}><boxGeometry args={[14, 7.2, 0.3]} /><meshStandardMaterial color="#334155" roughness={0.7} /></mesh>
        {/* Çelik kirişler & asılı endüstriyel lambalar */}
        {[-3.0, 0, 3.0].map((lx, i) => (
          <group key={`flp-${i}`} position={[lx, 4.3, -1.8]}>
            <mesh><cylinderGeometry args={[0.04, 0.04, 1.2, 6]} /><meshStandardMaterial color="#0F172A" /></mesh>
            <mesh position={[0, -0.6, 0]}><coneGeometry args={[0.42, 0.3, 12]} /><meshStandardMaterial color="#334155" metalness={0.7} /></mesh>
            <mesh position={[0, -0.72, 0]}><sphereGeometry args={[0.14, 10, 10]} /><meshStandardMaterial color="#FEF08A" emissive="#FDE047" emissiveIntensity={1.6} /></mesh>
          </group>
        ))}
        {/* Duvar boruları & kontrol paneli */}
        {[2.4, 2.85].map((py, i) => (
          <mesh key={`pp-${i}`} position={[0, py, -3.26]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.09, 0.09, 12, 10]} /><meshStandardMaterial color={i ? '#D97706' : '#64748B'} metalness={0.75} /></mesh>
        ))}
        <mesh position={[-2.6, 1.65, -3.28]}><boxGeometry args={[1.4, 1.2, 0.16]} /><meshStandardMaterial color="#0F172A" emissive="#22C55E" emissiveIntensity={0.35} /></mesh>
        {/* Konveyör Bant & Çoklu Kutu & Robotik Kol */}
        <mesh position={[0, 0.65, -2.0]} castShadow><boxGeometry args={[7.2, 0.5, 1.1]} /><meshStandardMaterial color="#0F172A" metalness={0.5} roughness={0.4} /></mesh>
        {[0, 1.8, 3.6].map((off, i) => (
          <mesh key={`bx-${i}`} position={[((t * 1.35 + off) % 5.4) - 2.7, 1.15, -2.0]} castShadow>
            <boxGeometry args={[0.55, 0.55, 0.55]} />
            <meshStandardMaterial color={['#D97706', '#0284C7', '#B45309'][i]} roughness={0.7} />
          </mesh>
        ))}
        <group position={[2.2, 0, -2.9]}>
          <mesh position={[0, 0.9, 0]}><cylinderGeometry args={[0.16, 0.24, 1.8, 12]} /><meshStandardMaterial color="#FACC15" metalness={0.45} roughness={0.35} /></mesh>
          <mesh position={[-0.45, 1.85, 0.2]} rotation={[0, 0, 0.65 + Math.sin(t * 2) * 0.2]}><boxGeometry args={[0.18, 1.3, 0.18]} /><meshStandardMaterial color="#F59E0B" metalness={0.45} /></mesh>
        </group>
        <WorldVfx3D mode={vfx} frame={frame} fps={fps} />
      </group>
    );
  }

  if (worldId === 'time_tunnel_3d') {
    return (
      <group>
        <color attach="background" args={['#090D1F']} />
        <fog attach="fog" args={['#090D1F', 8, 24]} />
        <hemisphereLight args={['#38BDF8', '#312E81', 1.15]} />
        <directionalLight position={[2, 7, 5]} intensity={1.5} color="#E0F2FE" castShadow />
        <mesh position={[0, 3.6, -13.5]}><planeGeometry args={[30, 18]} /><meshBasicMaterial map={nebulaTex} /></mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[20, 24]} /><meshStandardMaterial map={hexTex} roughness={0.28} metalness={0.48} /></mesh>
        {[0, -1.8, -3.6, -5.4, -7.2, -9.0, -10.8].map((rz, i) => (
          <mesh key={i} position={[0, 2.25, rz]} rotation={[0, 0, t * (0.45 + i * 0.08) * (i % 2 ? 1 : -1)]}>
            <torusGeometry args={[2.9 - i * 0.08, 0.08, 10, 42]} />
            <meshStandardMaterial color={i % 2 === 0 ? '#38BDF8' : '#FACC15'} emissive={i % 2 === 0 ? '#0284C7' : '#CA8A04'} emissiveIntensity={1.6} />
          </mesh>
        ))}
        {/* Yan enerji kılavuz rayları */}
        {[-2.4, 2.4].map((rx, i) => (
          <mesh key={`er-${i}`} position={[rx, 0.14, -4.5]}><boxGeometry args={[0.10, 0.08, 14]} /><meshBasicMaterial color={i === 0 ? '#38BDF8' : '#FACC15'} /></mesh>
        ))}
        <WorldVfx3D mode={vfx === 'floating_dust' ? 'sparks' : vfx} frame={frame} fps={fps} />
      </group>
    );
  }

  if (worldId === 'luxury_mansion_3d') {
    return (
      <group>
        <color attach="background" args={['#FEF3C7']} />
        <fog attach="fog" args={['#FEF3C7', 11, 28]} />
        <hemisphereLight args={['#FFFFFF', '#B45309', 1.32]} />
        <directionalLight position={[4, 8.5, 5]} intensity={1.8} color="#FFFBEB" castShadow shadow-mapSize={[1024, 1024]} />
        <pointLight position={[0, 3.8, -0.5]} color="#FDE047" intensity={2.2} distance={10} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[18, 18]} /><meshStandardMaterial map={marbleTex} roughness={0.18} metalness={0.18} /></mesh>
        {/* Desenli lüks halı */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.014, -0.3]}><planeGeometry args={[4.8, 2.8]} /><meshStandardMaterial color="#7F1D1D" roughness={0.92} /></mesh>
        <mesh position={[0, 3.5, -3.6]} receiveShadow><boxGeometry args={[14, 7.2, 0.3]} /><meshStandardMaterial color="#FEF9C3" roughness={0.65} /></mesh>
        {/* Lambri duvar paneli */}
        <mesh position={[0, 0.65, -3.44]}><boxGeometry args={[14, 1.3, 0.08]} /><meshStandardMaterial color="#E7E5E4" roughness={0.5} /></mesh>
        {/* 2 yüksek gün batımı penceresi + kadife perdeler */}
        {[-2.1, 2.1].map((wx, i) => (
          <group key={`mw-${i}`} position={[wx, 2.75, -3.42]}>
            <mesh><boxGeometry args={[1.65, 2.9, 0.08]} /><meshStandardMaterial color={windowGlassColor} emissive={windowGlassEmissive} emissiveIntensity={windowGlassIntensity} /></mesh>
            <mesh position={[-0.92, 0, 0.06]}><boxGeometry args={[0.38, 3.25, 0.14]} /><meshStandardMaterial color="#991B1B" roughness={0.85} /></mesh>
            <mesh position={[0.92, 0, 0.06]}><boxGeometry args={[0.38, 3.25, 0.14]} /><meshStandardMaterial color="#991B1B" roughness={0.85} /></mesh>
          </group>
        ))}
        {/* 4 Altın Başlıklı Mermer Sütun */}
        {[-3.4, -1.0, 1.0, 3.4].map((lx, i) => (
          <group key={`mc-${i}`} position={[lx, 0, -3.22]}>
            <mesh position={[0, 2.2, 0]} castShadow><cylinderGeometry args={[0.20, 0.24, 4.4, 16]} /><meshStandardMaterial color="#F8FAFC" roughness={0.26} metalness={0.14} /></mesh>
            <mesh position={[0, 4.35, 0]}><boxGeometry args={[0.52, 0.18, 0.52]} /><meshStandardMaterial color="#FACC15" metalness={0.85} roughness={0.2} /></mesh>
          </group>
        ))}
        {/* Çok katlı kristal avize */}
        <group position={[0, 3.9, -1.1]}>
          <mesh><torusGeometry args={[0.92, 0.05, 8, 28]} /><meshStandardMaterial color="#FACC15" metalness={0.85} roughness={0.2} emissive="#CA8A04" emissiveIntensity={0.45} /></mesh>
          <mesh position={[0, 0.35, 0]}><torusGeometry args={[0.52, 0.04, 8, 24]} /><meshStandardMaterial color="#FACC15" metalness={0.85} roughness={0.2} /></mesh>
          {Array.from({ length: 8 }, (_, i) => {
            const a = (i / 8) * Math.PI * 2;
            return <mesh key={`chb-${i}`} position={[Math.cos(a) * 0.92, 0.12, Math.sin(a) * 0.92]}><sphereGeometry args={[0.08, 10, 10]} /><meshStandardMaterial color="#FEF9C3" emissive="#FDE047" emissiveIntensity={2.0} /></mesh>;
          })}
        </group>
        <PottedPlant3D position={[-3.35, 0, -1.8]} scale={1.1} potColor="#FACC15" />
        <PottedPlant3D position={[3.35, 0, -1.8]} scale={1.1} potColor="#FACC15" />
        <WorldVfx3D mode={vfx} frame={frame} fps={fps} />
      </group>
    );
  }

  if (worldId === 'rooftop_hero_3d') {
    return (
      <group>
        <color attach="background" args={['#EA580C']} />
        <fog attach="fog" args={['#F97316', 11, 28]} />
        <hemisphereLight args={['#FDE047', '#312E81', 1.25]} />
        <directionalLight position={[4, 7, 5]} intensity={1.8} color="#FDE68A" castShadow shadow-mapSize={[1024, 1024]} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[18, 16]} /><meshStandardMaterial map={roofTileTex} roughness={0.65} /></mesh>
        {/* Parapet duvarı & korkuluk */}
        <mesh position={[0, 0.45, -2.95]} castShadow><boxGeometry args={[14, 0.9, 0.36]} /><meshStandardMaterial color="#475569" roughness={0.78} /></mesh>
        <mesh position={[0, 0.94, -2.95]}><boxGeometry args={[14.2, 0.10, 0.46]} /><meshStandardMaterial color="#64748B" roughness={0.6} /></mesh>
        {/* Su deposu & klima ünitesi */}
        <group position={[-2.9, 0, -2.2]}>
          <mesh position={[0, 0.9, 0]}><cylinderGeometry args={[0.72, 0.72, 1.3, 14]} /><meshStandardMaterial color="#78350F" roughness={0.85} /></mesh>
          <mesh position={[0, 1.8, 0]}><coneGeometry args={[0.85, 0.55, 14]} /><meshStandardMaterial color="#451A03" /></mesh>
        </group>
        <mesh position={[2.8, 0.55, -2.1]} castShadow><boxGeometry args={[1.3, 1.1, 0.95]} /><meshStandardMaterial color="#64748B" metalness={0.5} roughness={0.42} /></mesh>
        <mesh position={[0, 3.5, -14]}><sphereGeometry args={[2.5, 24, 20]} /><meshBasicMaterial color="#FDE047" /></mesh>
        {[[-4.4, 2.8, -8.5, 1.6, 6.8], [-2.2, 3.6, -9.8, 1.9, 8.2], [0.2, 3.0, -10.5, 2.0, 7.2], [2.4, 3.3, -9.2, 1.7, 7.6], [4.4, 2.5, -8.4, 1.6, 6.4]].map((b, i) => (
          <group key={i} position={[b[0], b[1] - 0.5, b[2]]}>
            <mesh><boxGeometry args={[b[3], b[4], 1.5]} /><meshStandardMaterial map={cityTex} emissiveMap={cityTex} emissive="#FDE68A" emissiveIntensity={0.44} roughness={0.4} /></mesh>
            {i % 2 === 1 ? (
              <mesh position={[0, b[4] * 0.5 + 0.55, 0]}><cylinderGeometry args={[0.04, 0.05, 1.1, 6]} /><meshStandardMaterial color="#EF4444" emissive="#EF4444" emissiveIntensity={Math.sin(t * 5 + i) > 0 ? 1.8 : 0.2} /></mesh>
            ) : null}
          </group>
        ))}
        <CloudPuff3D position={[-2.4, 5.2, -11]} scale={1.1} drift={0.3} />
        <WorldVfx3D mode={vfx} frame={frame} fps={fps} />
      </group>
    );
  }

  if (worldId === 'football_stadium_3d') {
    const jerseyCols = ['#EF4444', '#3B82F6', '#FACC15', '#22C55E', '#F97316', '#A855F7', '#F8FAFC', '#06B6D4'];
    return (
      <group>
        <color attach="background" args={['#06091A']} />
        <fog attach="fog" args={['#0B1228', 13, 32]} />
        <hemisphereLight args={['#E0F2FE', '#15803D', 1.38]} />
        <directionalLight position={[0, 10, 5]} intensity={1.95} color="#FFFFFF" castShadow shadow-mapSize={[1024, 1024]} />
        <pointLight position={[-4.5, 5.2, -3.5]} color="#FEF9C3" intensity={2.2} distance={15} />
        <pointLight position={[4.5, 5.2, -3.5]} color="#FEF9C3" intensity={2.2} distance={15} />
        {/* Yıldızlı gece stadyum gökyüzü */}
        <mesh position={[0, 5.8, -13.5]}><planeGeometry args={[34, 14]} /><meshBasicMaterial map={nebulaTex} /></mesh>
        {/* Biçilmiş çim şeritleri */}
        {Array.from({ length: 9 }, (_, i) => (
          <mesh key={`st-${i}`} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 4 - i * 2.1]} receiveShadow>
            <planeGeometry args={[26, 2.1]} />
            <meshStandardMaterial color={i % 2 === 0 ? '#16A34A' : '#15803D'} roughness={0.86} />
          </mesh>
        ))}
        {/* Saha çizgileri (orta daire + ceza sahası çizgisi) */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}><ringGeometry args={[1.4, 1.52, 36]} /><meshBasicMaterial color="#FFFFFF" /></mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.016, -2.5]}><planeGeometry args={[10.5, 0.12]} /><meshBasicMaterial color="#FFFFFF" /></mesh>
        {/* Gerçek 3D Fileli Kale */}
        <group position={[0, 0, -4.4]}>
          <mesh position={[-2.2, 1.15, 0]} castShadow><cylinderGeometry args={[0.07, 0.07, 2.3, 12]} /><meshStandardMaterial color="#FFFFFF" roughness={0.3} /></mesh>
          <mesh position={[2.2, 1.15, 0]} castShadow><cylinderGeometry args={[0.07, 0.07, 2.3, 12]} /><meshStandardMaterial color="#FFFFFF" roughness={0.3} /></mesh>
          <mesh position={[0, 2.3, 0]} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.07, 0.07, 4.5, 12]} /><meshStandardMaterial color="#FFFFFF" roughness={0.3} /></mesh>
          <mesh position={[0, 1.15, -0.95]}><planeGeometry args={[4.35, 2.25]} /><meshBasicMaterial color="#E2E8F0" transparent opacity={0.26} wireframe /></mesh>
        </group>
        {/* Işıklı LED saha kenarı reklam panoları */}
        <mesh position={[0, 0.42, -5.55]}><boxGeometry args={[18, 0.65, 0.22]} /><meshStandardMaterial color="#0F172A" emissive="#0EA5E9" emissiveIntensity={0.68} /></mesh>
        {[-4.2, -1.4, 1.4, 4.2].map((ax, i) => (
          <mesh key={`sb-${i}`} position={[ax, 0.42, -5.42]}><boxGeometry args={[1.8, 0.4, 0.05]} /><meshStandardMaterial color={i % 2 ? '#22C55E' : '#FACC15'} emissive={i % 2 ? '#16A34A' : '#EAB308'} emissiveIntensity={0.9} /></mesh>
        ))}
        {/* 3 Katlı Tribünler & Animasyonlu Renkli Seyirciler */}
        {[0, 1, 2].map((tier) => (
          <group key={`trb-${tier}`}>
            <mesh position={[0, 0.62 + tier * 0.92, -6.5 - tier * 1.1]}><boxGeometry args={[20, 0.88, 1.1]} /><meshStandardMaterial color={tier % 2 ? '#334155' : '#1E293B'} roughness={0.82} /></mesh>
            {Array.from({ length: 17 }, (_, ci) => {
              const cx = -4.8 + ci * 0.6;
              const hop = Math.max(0, Math.sin(t * 5.0 + ci * 0.9 + tier * 1.3)) * 0.1;
              return (
                <group key={`f-${tier}-${ci}`} position={[cx, 1.18 + tier * 0.92 + hop, -6.4 - tier * 1.1]}>
                  <mesh position={[0, 0.16, 0]}><boxGeometry args={[0.28, 0.34, 0.18]} /><meshStandardMaterial color={jerseyCols[(ci + tier * 3) % jerseyCols.length]} /></mesh>
                  <mesh position={[0, 0.42, 0]}><sphereGeometry args={[0.11, 8, 8]} /><meshStandardMaterial color={ci % 2 ? '#F3CFB6' : '#C68642'} /></mesh>
                </group>
              );
            })}
          </group>
        ))}
        {/* Üst Çatı & Projektör Direkleri */}
        <mesh position={[0, 4.35, -8.5]} rotation={[0.12, 0, 0]}><boxGeometry args={[22, 0.28, 3.6]} /><meshStandardMaterial color="#0F172A" metalness={0.55} /></mesh>
        {[-4.6, 4.6].map((fx, i) => (
          <group key={`twr-${i}`} position={[fx, 0, -7.2]}>
            <mesh position={[0, 2.8, 0]}><cylinderGeometry args={[0.11, 0.18, 5.6, 8]} /><meshStandardMaterial color="#475569" metalness={0.75} /></mesh>
            <mesh position={[0, 5.7, 0.2]} rotation={[0.35, i === 0 ? 0.3 : -0.3, 0]}><boxGeometry args={[1.25, 0.56, 0.18]} /><meshStandardMaterial color="#FFFFFF" emissive="#FEF9C3" emissiveIntensity={2.5} /></mesh>
            <mesh position={[i === 0 ? 0.75 : -0.75, 3.2, 1.4]} rotation={[0.4, 0, i === 0 ? -0.25 : 0.25]}><coneGeometry args={[1.8, 5.6, 14, 1, true]} /><meshBasicMaterial color="#FEF9C3" transparent opacity={0.08} side={2} depthWrite={false} /></mesh>
          </group>
        ))}
        <WorldVfx3D mode={vfx} frame={frame} fps={fps} />
      </group>
    );
  }

  if (worldId === 'hospital_room_3d') {
    return (
      <group>
        <color attach="background" args={['#ECFDF5']} />
        <fog attach="fog" args={['#ECFDF5', 10, 24]} />
        <hemisphereLight args={['#FFFFFF', '#64748B', 1.3]} />
        <directionalLight position={[4, 8, 5]} intensity={1.65} color="#FFFFFF" castShadow shadow-mapSize={[1024, 1024]} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[18, 18]} /><meshStandardMaterial map={marbleTex} roughness={0.28} /></mesh>
        <mesh position={[0, 3.4, -3.5]} receiveShadow><boxGeometry args={[14, 7.2, 0.3]} /><meshStandardMaterial color="#D1FAE5" roughness={0.65} /></mesh>
        {/* Panjurlu pencere & tavan panel ışıkları */}
        <mesh position={[-2.6, 2.75, -3.32]}><boxGeometry args={[1.8, 2.1, 0.08]} /><meshStandardMaterial color={windowGlassColor} emissive={windowGlassEmissive} emissiveIntensity={windowGlassIntensity} /></mesh>
        {[-0.6, 0, 0.6].map((by, i) => (
          <mesh key={`bl-${i}`} position={[-2.6, 2.75 + by, -3.26]}><boxGeometry args={[1.76, 0.08, 0.04]} /><meshStandardMaterial color="#FFFFFF" /></mesh>
        ))}
        {/* Serum askısı (IV stand) */}
        <group position={[-1.9, 0, -1.65]}>
          <mesh position={[0, 1.05, 0]}><cylinderGeometry args={[0.025, 0.03, 2.1, 8]} /><meshStandardMaterial color="#CBD5E1" metalness={0.85} /></mesh>
          <mesh position={[0.14, 1.75, 0]}><boxGeometry args={[0.16, 0.28, 0.08]} /><meshStandardMaterial color="#BAE6FD" transparent opacity={0.8} /></mesh>
        </group>
        {/* İlaç dolabı */}
        <mesh position={[2.6, 1.65, -3.22]}><boxGeometry args={[1.3, 2.2, 0.38]} /><meshStandardMaterial color="#F8FAFC" roughness={0.38} /></mesh>
        {/* Hastane Yatağı (y=0.58) & Yan Sehpa (üst y=0.82) */}
        <group position={[0, 0, -2.0]}>
          <mesh position={[0, 0.24, 0]} castShadow><boxGeometry args={[3.35, 0.34, 1.56]} /><meshStandardMaterial color="#CBD5E1" metalness={0.55} roughness={0.35} /></mesh>
          <mesh position={[0, 0.48, 0]} castShadow receiveShadow><boxGeometry args={[3.28, 0.20, 1.50]} /><meshStandardMaterial color="#F8FAFC" roughness={0.55} /></mesh>
          <mesh position={[0, 0.59, 0.22]}><boxGeometry args={[3.30, 0.05, 1.04]} /><meshStandardMaterial color="#BAE6FD" roughness={0.78} /></mesh>
          <mesh position={[-1.02, 0.65, -0.45]}><boxGeometry args={[0.92, 0.16, 0.44]} /><meshStandardMaterial color="#FFFFFF" roughness={0.9} /></mesh>
          <mesh position={[0, 0.78, -0.78]}><boxGeometry args={[3.35, 0.72, 0.12]} /><meshStandardMaterial color="#94A3B8" metalness={0.6} roughness={0.35} /></mesh>
        </group>
        <group position={[1.95, 0, -1.65]}>
          <mesh position={[0, 0.79, 0]} castShadow receiveShadow><boxGeometry args={[0.72, 0.06, 0.52]} /><meshStandardMaterial color="#F8FAFC" roughness={0.35} /></mesh>
          <mesh position={[0, 0.38, 0]} castShadow><boxGeometry args={[0.10, 0.76, 0.10]} /><meshStandardMaterial color="#94A3B8" metalness={0.65} /></mesh>
          <mesh position={[0, 0.04, 0]}><boxGeometry args={[0.56, 0.06, 0.40]} /><meshStandardMaterial color="#64748B" metalness={0.6} /></mesh>
        </group>
        {studioScreenTex ? (
          <mesh position={[0, 2.8, -3.32]}><boxGeometry args={[2.2, 1.3, 0.1]} /><meshStandardMaterial map={studioScreenTex} /></mesh>
        ) : (
          <mesh position={[0, 2.8, -3.32]}><boxGeometry args={[2.2, 1.3, 0.08]} /><meshStandardMaterial color="#065F46" emissive="#10B981" emissiveIntensity={0.42} roughness={0.4} /></mesh>
        )}
        <PottedPlant3D position={[-2.9, 0, -2.5]} scale={0.85} potColor="#CBD5E1" />
        <WorldVfx3D mode={vfx} frame={frame} fps={fps} />
      </group>
    );
  }

  if (worldId === 'bank_vault_3d') {
    return (
      <group>
        <color attach="background" args={['#1E293B']} />
        <fog attach="fog" args={['#1E293B', 11, 26]} />
        <hemisphereLight args={['#FEF3C7', '#334155', 1.45]} />
        <directionalLight position={[3, 8, 5]} intensity={1.9} color="#FDE68A" castShadow shadow-mapSize={[1024, 1024]} />
        <pointLight position={[0, 3.2, 1.2]} color="#FEF08A" intensity={2.2} distance={10} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[18, 18]} /><meshStandardMaterial map={tileTex} color="#94A3B8" roughness={0.32} metalness={0.3} /></mesh>
        <mesh position={[0, 3.4, -3.5]} receiveShadow><boxGeometry args={[14, 7.2, 0.3]} /><meshStandardMaterial color="#475569" metalness={0.55} roughness={0.35} /></mesh>
        {/* Çelik kemer kaburgaları & emanet kasaları */}
        {[-3.2, 3.2].map((vx, i) => (
          <group key={`sbd-${i}`} position={[vx, 1.9, -3.28]}>
            <mesh><boxGeometry args={[2.1, 3.6, 0.24]} /><meshStandardMaterial color="#334155" metalness={0.75} roughness={0.28} /></mesh>
            {[0.9, 0, -0.9].map((vy, r) => (
              <mesh key={`sr-${r}`} position={[0, vy, 0.14]}><boxGeometry args={[1.7, 0.12, 0.04]} /><meshStandardMaterial color="#FACC15" metalness={0.85} /></mesh>
            ))}
          </group>
        ))}
        {/* Altın külçe paletleri */}
        {[-2.5, 2.5].map((gx, i) => (
          <group key={`gb-${i}`} position={[gx, 0, -2.0]}>
            <mesh position={[0, 0.22, 0]} castShadow><boxGeometry args={[0.92, 0.44, 0.56]} /><meshStandardMaterial color="#FACC15" metalness={0.92} roughness={0.18} emissive="#CA8A04" emissiveIntensity={0.2} /></mesh>
            <mesh position={[0, 0.58, 0]} castShadow><boxGeometry args={[0.62, 0.28, 0.42]} /><meshStandardMaterial color="#FDE047" metalness={0.92} roughness={0.18} /></mesh>
          </group>
        ))}
        {/* Dev Çelik Kasa Kapısı */}
        <group position={[0, 2.2, -3.28]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[1.65, 1.65, 0.25, 32]} /><meshStandardMaterial color="#64748B" metalness={0.85} roughness={0.22} /></mesh>
          <mesh position={[0, 0, 0.16]} rotation={[0, 0, t * 0.5]}><torusGeometry args={[0.55, 0.08, 10, 24]} /><meshStandardMaterial color="#FACC15" metalness={0.88} roughness={0.2} /></mesh>
        </group>
        <WorldVfx3D mode={vfx} frame={frame} fps={fps} />
      </group>
    );
  }

  if (worldId === 'cafe_interior_3d') {
    return (
      <group>
        <color attach="background" args={['#FFE8D1']} />
        <fog attach="fog" args={['#FFE8D1', 9, 22]} />
        <hemisphereLight args={['#FFFBEB', '#9A5B25', 1.1]} />
        <directionalLight position={[4.5, 7.5, 5.5]} intensity={1.7} color="#FFF3D6" castShadow shadow-mapSize={[1024, 1024]} />
        <pointLight position={[-1.4, 3.2, -0.5]} color="#FBBF24" intensity={1.8} distance={7} />
        <pointLight position={[1.4, 3.2, -0.5]} color="#FBBF24" intensity={1.8} distance={7} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[18, 18]} /><meshStandardMaterial map={woodTex} roughness={0.62} /></mesh>
        <mesh position={[0, 3.4, -3.6]} receiveShadow><boxGeometry args={[14, 7.2, 0.3]} /><meshStandardMaterial color="#FCE7C8" roughness={0.85} /></mesh>
        <mesh position={[-5.4, 3.4, 1]} rotation={[0, Math.PI / 2, 0]} receiveShadow><boxGeometry args={[12, 7.2, 0.3]} /><meshStandardMaterial color="#F7DCB8" roughness={0.85} /></mesh>
        <mesh position={[5.4, 3.4, 1]} rotation={[0, Math.PI / 2, 0]} receiveShadow><boxGeometry args={[12, 7.2, 0.3]} /><meshStandardMaterial color="#F7DCB8" roughness={0.85} /></mesh>
        <mesh position={[-2.6, 2.75, -3.4]}><boxGeometry args={[2.2, 2.8, 0.08]} /><meshStandardMaterial color={windowGlassColor} emissive={windowGlassEmissive} emissiveIntensity={windowGlassIntensity} roughness={0.1} /></mesh>
        {cafeMenuTex ? (
          <mesh position={[0.42, 2.86, -3.4]} castShadow><boxGeometry args={[1.52, 0.94, 0.08]} /><meshStandardMaterial map={cafeMenuTex} roughness={0.45} /></mesh>
        ) : null}
        {/* Duvar Rafları, Kahve Kavanozları & Saksılar */}
        <mesh position={[-1.08, 2.65, -3.35]}><boxGeometry args={[1.28, 0.10, 0.40]} /><meshStandardMaterial color="#78350F" /></mesh>
        {[-1.42, -1.08, -0.74].map((cx, i) => (
          <mesh key={i} position={[cx, 2.85, -3.28]}><cylinderGeometry args={[0.09, 0.09, 0.28, 10]} /><meshStandardMaterial color={['#92400E', '#10B981', '#F8FAFC'][i]} /></mesh>
        ))}
        <PottedPlant3D position={[-2.85, 0, -2.2]} scale={0.95} />
        <PottedPlant3D position={[2.85, 0, -2.2]} scale={0.88} />
        <group position={[0, 0, -2.1]}>
          <mesh position={[0, 0.55, 0]} castShadow receiveShadow><boxGeometry args={[5.4, 1.1, 0.95]} /><meshStandardMaterial color="#78350F" roughness={0.6} /></mesh>
          <mesh position={[0, 1.14, 0]} castShadow receiveShadow><boxGeometry args={[5.6, 0.1, 1.08]} /><meshStandardMaterial color="#FEF3C7" roughness={0.35} /></mesh>
          {/* Detaylı Çelik Espresso Makinesi */}
          <group position={[1.35, 1.19, 0]}>
            <mesh position={[0, 0.04, 0.12]} castShadow><boxGeometry args={[0.78, 0.08, 0.62]} /><meshStandardMaterial color="#1E293B" metalness={0.7} roughness={0.28} /></mesh>
            <mesh position={[0, 0.30, -0.06]} castShadow><boxGeometry args={[0.74, 0.48, 0.42]} /><meshStandardMaterial color="#CBD5E1" metalness={0.85} roughness={0.20} /></mesh>
            <mesh position={[0, 0.46, 0.17]} castShadow><boxGeometry args={[0.74, 0.14, 0.14]} /><meshStandardMaterial color="#94A3B8" metalness={0.88} roughness={0.18} /></mesh>
            {[-0.18, 0.18].map((gx, gi) => (
              <mesh key={gi} position={[gx, 0.30, 0.20]}><cylinderGeometry args={[0.06, 0.055, 0.10, 12]} /><meshStandardMaterial color="#334155" metalness={0.9} roughness={0.18} /></mesh>
            ))}
            <mesh position={[0.31, 0.22, 0.18]} rotation={[0.28, 0, -0.15]}><cylinderGeometry args={[0.015, 0.015, 0.22, 8]} /><meshStandardMaterial color="#E2E8F0" metalness={0.92} roughness={0.15} /></mesh>
            {[-0.16, 0.14].map((cx, ci) => (
              <mesh key={`c-${ci}`} position={[cx, 0.60, -0.06]}><cylinderGeometry args={[0.065, 0.052, 0.12, 12]} /><meshStandardMaterial color="#FFFFFF" roughness={0.25} /></mesh>
            ))}
          </group>
          {/* Cam Pasta Vitrini */}
          <mesh position={[-1.35, 1.44, 0]}><boxGeometry args={[1.15, 0.52, 0.65]} /><meshStandardMaterial color="#E0F2FE" transparent opacity={0.32} roughness={0.08} /></mesh>
        </group>
        {/* 2 Gerçek Kafe Bar Taburesi (oturan aktörler için gerçek destek y=0.52!) */}
        {[-0.82, 0.82].map((sx, idx) => (
          <group key={`stool-${idx}`} position={[sx, 0, -1.22]}>
            <mesh position={[0, 0.49, 0]} castShadow><cylinderGeometry args={[0.24, 0.22, 0.07, 18]} /><meshStandardMaterial color="#78350F" roughness={0.55} /></mesh>
            {[[-0.13, -0.13], [0.13, -0.13], [-0.13, 0.13], [0.13, 0.13]].map(([lx, lz], li) => (
              <mesh key={li} position={[lx, 0.24, lz]} castShadow><cylinderGeometry args={[0.025, 0.02, 0.48, 8]} /><meshStandardMaterial color="#334155" metalness={0.7} /></mesh>
            ))}
            <mesh position={[0, 0.18, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.17, 0.015, 8, 20]} /><meshStandardMaterial color="#FACC15" metalness={0.85} roughness={0.25} /></mesh>
          </group>
        ))}
        {[-1.5, 0, 1.5].map((lx, idx) => (
          <group key={idx} position={[lx, 4.1, -1.3]}>
            <mesh position={[0, 0.6, 0]}><cylinderGeometry args={[0.02, 0.02, 1.2, 8]} /><meshStandardMaterial color="#1E293B" /></mesh>
            <mesh><coneGeometry args={[0.24, 0.22, 14]} /><meshStandardMaterial color="#1E293B" metalness={0.6} roughness={0.35} /></mesh>
            <mesh position={[0, -0.1, 0]}><sphereGeometry args={[0.09, 10, 10]} /><meshBasicMaterial color="#FDE68A" /></mesh>
          </group>
        ))}
        <WorldVfx3D mode={vfx} frame={frame} fps={fps} />
      </group>
    );
  }

  if (worldId === 'brain_neural_tunnel_3d') {
    return (
      <group>
        <color attach="background" args={['#090418']} />
        <fog attach="fog" args={['#090418', 6, 20]} />
        <hemisphereLight args={['#C4B5FD', '#312E81', 1.15]} />
        <directionalLight position={[2.5, 6.0, 5.5]} intensity={1.15} color="#E0E7FF" castShadow />
        <pointLight position={[0, 2.8, 2.2]} color="#38BDF8" intensity={2.6} distance={12} />
        <pointLight position={[-2.2, 1.8, -3.5]} color="#EC4899" intensity={2.4} distance={10} />
        <pointLight position={[2.2, 2.2, -5.5]} color="#FACC15" intensity={2.0} distance={10} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[22, 26]} /><meshStandardMaterial map={neuralTileTex} roughness={0.32} metalness={0.45} /></mesh>
        {neuronTubes.map((geo, idx) => (
          <mesh key={idx} geometry={geo}>
            <meshStandardMaterial color={idx % 2 === 0 ? '#6366F1' : '#A855F7'} emissive={idx % 2 === 0 ? '#312E81' : '#581C87'} emissiveIntensity={0.85} roughness={0.25} />
          </mesh>
        ))}
        {[[-2.6, 2.1, -3.2], [2.5, 2.5, -4.0], [-1.9, 3.2, -6.5], [1.8, 1.2, -2.5], [0.1, 3.6, -7.8], [-2.8, 1.0, -5.8]].map((np, i) => (
          <mesh key={i} position={[np[0], np[1] + Math.sin(t * 2 + i) * 0.14, np[2]]}>
            <sphereGeometry args={[0.26, 16, 16]} />
            <meshStandardMaterial color={i % 2 === 0 ? '#F472B6' : '#38BDF8'} emissive={i % 2 === 0 ? '#EC4899' : '#0284C7'} emissiveIntensity={1.6} roughness={0.2} />
          </mesh>
        ))}
        <WorldVfx3D mode={vfx === 'floating_dust' ? 'neural_pulses' : vfx} frame={frame} fps={fps} />
      </group>
    );
  }

  if (worldId === 'stormy_skyline_3d') {
    const skylineTowers = [
      [-4.2, 3.2, -8.5, 1.5, 7.0, 1.4], [-2.1, 4.4, -9.8, 1.7, 9.2, 1.7],
      [0.3, 3.8, -10.4, 1.8, 8.0, 1.6], [2.6, 4.8, -9.2, 1.6, 10.0, 1.5], [4.5, 3.4, -8.2, 1.5, 7.4, 1.4]
    ];
    return (
      <group>
        <color attach="background" args={['#0F172A']} />
        <fog attach="fog" args={['#0F172A', 8, 24]} />
        <hemisphereLight args={['#93C5FD', '#1E293B', 1.15]} />
        <directionalLight position={[4, 8, 5]} intensity={1.55} color="#DBEAFE" castShadow shadow-mapSize={[1024, 1024]} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[18, 16]} /><meshStandardMaterial map={roofTileTex} roughness={0.68} /></mesh>
        <mesh position={[0, 0.35, -3.2]} castShadow receiveShadow><boxGeometry args={[12, 0.72, 0.28]} /><meshStandardMaterial color="#475569" roughness={0.7} /></mesh>
        {skylineTowers.map((tw, idx) => (
          <mesh key={idx} position={[tw[0], tw[1] - 0.6, tw[2]]} castShadow>
            <boxGeometry args={[tw[3], tw[4], tw[5]]} />
            <meshStandardMaterial map={cityTex} emissiveMap={cityTex} emissive="#FDE68A" emissiveIntensity={0.42} roughness={0.35} />
          </mesh>
        ))}
        {[[-2.4, 6.2, -5.5], [0.2, 6.5, -6.2], [2.5, 6.0, -5.0]].map((cl, idx) => (
          <group key={idx} position={[cl[0] + Math.sin(t * 0.5 + idx) * 0.25, cl[1], cl[2]]}>
            <mesh><sphereGeometry args={[1.25, 14, 12]} /><meshStandardMaterial color="#1E293B" roughness={0.95} /></mesh>
            <mesh position={[0.9, -0.15, 0.2]}><sphereGeometry args={[0.95, 12, 10]} /><meshStandardMaterial color="#334155" roughness={0.95} /></mesh>
            <mesh position={[-0.9, -0.2, 0.2]}><sphereGeometry args={[0.9, 12, 10]} /><meshStandardMaterial color="#1E293B" roughness={0.95} /></mesh>
          </group>
        ))}
        <WorldVfx3D mode={vfx === 'floating_dust' ? 'lightning_storm' : vfx} frame={frame} fps={fps} />
      </group>
    );
  }

  /* ---- FAZ 3: 4 YENİ HİKÂYE ANLATIM MEKÂNI ---- */
  if (worldId === 'dining_room_3d') {
    return (
      <group>
        <color attach="background" args={['#FEF3C7']} />
        <fog attach="fog" args={['#FEF3C7', 11, 26]} />
        <hemisphereLight args={['#FFFBEB', '#92400E', 1.45]} />
        <directionalLight position={[4, 8, 5.5]} intensity={1.85} color="#FFFBEB" castShadow shadow-mapSize={[1024, 1024]} />
        <pointLight position={[0, 3.3, 0]} color="#FDE68A" intensity={2.2} distance={9} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[18, 18]} /><meshStandardMaterial map={woodTex} roughness={0.58} /></mesh>
        {/* Yemek odası duvarları + lambri */}
        <mesh position={[0, 3.4, -3.5]} receiveShadow><boxGeometry args={[14, 7.2, 0.3]} /><meshStandardMaterial color="#FEF9C3" roughness={0.85} /></mesh>
        <mesh position={[0, 0.65, -3.32]}><boxGeometry args={[14, 1.3, 0.08]} /><meshStandardMaterial color="#B45309" roughness={0.7} /></mesh>
        {/* Yan Kapı Kemeri (Anne/aile karakteri için) */}
        <group position={[2.2, 1.4, -3.30]}>
          <mesh><boxGeometry args={[1.45, 2.75, 0.14]} /><meshStandardMaterial color="#78350F" roughness={0.7} /></mesh>
          <mesh position={[0, -0.05, 0.05]}><boxGeometry args={[1.15, 2.55, 0.1]} /><meshStandardMaterial color="#451A03" roughness={0.85} /></mesh>
        </group>
        {/* Gün Işığı Pencere & Perdeler */}
        <group position={[-2.1, 2.7, -3.30]}>
          <mesh><boxGeometry args={[1.85, 1.9, 0.08]} /><meshStandardMaterial color={windowGlassColor} emissive={windowGlassEmissive} emissiveIntensity={windowGlassIntensity} /></mesh>
          <mesh position={[-0.95, 0, 0.08]}><boxGeometry args={[0.35, 2.15, 0.1]} /><meshStandardMaterial color="#F59E0B" roughness={0.85} /></mesh>
          <mesh position={[0.95, 0, 0.08]}><boxGeometry args={[0.35, 2.15, 0.1]} /><meshStandardMaterial color="#F59E0B" roughness={0.85} /></mesh>
        </group>
        {/* Sarkıt Yemek Odası Lambası + Büfe & Saksı & Tablo */}
        <group position={[0, 3.55, -0.1]}>
          <mesh position={[0, 0.65, 0]}><cylinderGeometry args={[0.025, 0.025, 1.3, 8]} /><meshStandardMaterial color="#1E293B" /></mesh>
          <mesh><coneGeometry args={[0.42, 0.30, 18]} /><meshStandardMaterial color="#D97706" metalness={0.5} roughness={0.35} /></mesh>
          <mesh position={[0, -0.12, 0]}><sphereGeometry args={[0.12, 12, 12]} /><meshBasicMaterial color="#FEF08A" /></mesh>
        </group>
        <mesh position={[0, 0.52, -2.85]} castShadow><boxGeometry args={[2.2, 1.04, 0.58]} /><meshStandardMaterial color="#92400E" roughness={0.72} /></mesh>
        <FramedArt3D position={[0, 2.75, -3.28]} w={1.38} h={0.96} sky="#FDE68A" hill="#15803D" sun="#F97316" />
        <PottedPlant3D position={[-2.65, 0, -2.4]} scale={0.92} />
        <WorldVfx3D mode={vfx} frame={frame} fps={fps} />
      </group>
    );
  }

  if (worldId === 'cottage_fireplace_3d') {
    const flameFlicker = 0.88 + Math.sin(t * 9.5) * 0.14;
    const flameSway = Math.cos(t * 7.2) * 0.08;
    return (
      <group>
        <color attach="background" args={['#5C3418']} />
        <fog attach="fog" args={['#6E3E1C', 9.5, 22]} />
        <hemisphereLight args={['#FDE68A', '#451A03', 1.25]} />
        <directionalLight position={[3.2, 6.8, 5.2]} intensity={1.55} color="#FEF3C7" castShadow shadow-mapSize={[1024, 1024]} />
        <pointLight position={[0, 1.35, -2.15]} color="#FB923C" intensity={2.6 * flameFlicker} distance={8.5} decay={1.4} />
        <pointLight position={[-2.1, 2.55, -2.2]} color="#FEF08A" intensity={1.15} distance={6.5} />
        {/* Ahşap Döşeme + Arka/Yan Sıvalı Duvarlar & Lambri */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[18, 18]} /><meshStandardMaterial map={woodTex} color="#B45309" roughness={0.68} /></mesh>
        <mesh position={[0, 3.4, -3.55]} receiveShadow><boxGeometry args={[12, 7.2, 0.35]} /><meshStandardMaterial color="#E7CBA0" roughness={0.86} /></mesh>
        <mesh position={[0, 0.52, -3.35]}><boxGeometry args={[12, 1.04, 0.10]} /><meshStandardMaterial map={woodTex} color="#78350F" roughness={0.78} /></mesh>
        <mesh position={[-4.5, 3.4, -0.5]} receiveShadow><boxGeometry args={[0.35, 7.2, 8.5]} /><meshStandardMaterial color="#DFC092" roughness={0.88} /></mesh>
        <mesh position={[4.5, 3.4, -0.5]} receiveShadow><boxGeometry args={[0.35, 7.2, 8.5]} /><meshStandardMaterial color="#DFC092" roughness={0.88} /></mesh>
        {/* Ahşap Tavan Kirişleri & Yan Dikmeler */}
        {[-2.8, -0.9, 0.9, 2.8].map((kx, i) => (
          <mesh key={`bm-${i}`} position={[kx, 4.35, -1.4]} castShadow><boxGeometry args={[0.26, 0.28, 6.8]} /><meshStandardMaterial color="#451A03" roughness={0.84} /></mesh>
        ))}
        {[-3.4, 3.4].map((px, i) => (
          <mesh key={`pl-${i}`} position={[px, 2.2, -3.28]} castShadow><boxGeometry args={[0.22, 4.4, 0.22]} /><meshStandardMaterial color="#5C3A21" roughness={0.82} /></mesh>
        ))}
        {/* Anadolu Taş Şömine / Ocak (Merkez Odak) */}
        <group position={[0, 0, -3.12]}>
          <mesh position={[0, 1.35, 0]} castShadow receiveShadow><boxGeometry args={[2.15, 2.7, 0.68]} /><meshStandardMaterial map={stoneTex} color="#A8A29E" roughness={0.88} /></mesh>
          <mesh position={[0, 3.55, -0.06]} castShadow><boxGeometry args={[1.38, 1.9, 0.56]} /><meshStandardMaterial map={stoneTex} color="#9CA3AF" roughness={0.9} /></mesh>
          {/* Ocak Haznesi + Köz & Titreşen Alevler */}
          <mesh position={[0, 0.68, 0.24]}><boxGeometry args={[1.22, 1.08, 0.34]} /><meshStandardMaterial color="#1C1917" roughness={0.96} /></mesh>
          <mesh position={[0, 0.14, 0.36]} receiveShadow><boxGeometry args={[2.4, 0.28, 0.86]} /><meshStandardMaterial map={stoneTex} color="#78716C" roughness={0.85} /></mesh>
          <mesh position={[0, 0.34, 0.28]}><boxGeometry args={[0.82, 0.16, 0.24]} /><meshStandardMaterial color="#9A3412" emissive="#EA580C" emissiveIntensity={1.15 * flameFlicker} /></mesh>
          <mesh position={[-0.14, 0.56 * flameFlicker, 0.28]} rotation={[0, 0, flameSway]}><coneGeometry args={[0.16, 0.52, 8]} /><meshBasicMaterial color="#F97316" /></mesh>
          <mesh position={[0.12, 0.50 * flameFlicker, 0.30]} rotation={[0, 0, -flameSway]}><coneGeometry args={[0.13, 0.44, 8]} /><meshBasicMaterial color="#FACC15" /></mesh>
          <mesh position={[0, 0.42 * flameFlicker, 0.32]}><coneGeometry args={[0.09, 0.30, 8]} /><meshBasicMaterial color="#FEF9C3" /></mesh>
          {/* Ahşap Şömine Rafı & Bakır İbrik/Tas */}
          <mesh position={[0, 1.56, 0.38]} castShadow><boxGeometry args={[2.45, 0.16, 0.38]} /><meshStandardMaterial map={woodTex} color="#5C3A21" roughness={0.72} /></mesh>
          <mesh position={[-0.78, 1.84, 0.36]} castShadow><cylinderGeometry args={[0.09, 0.14, 0.40, 12]} /><meshStandardMaterial color="#D97706" metalness={0.72} roughness={0.28} /></mesh>
          <mesh position={[0.74, 1.78, 0.36]} castShadow><sphereGeometry args={[0.14, 12, 10]} /><meshStandardMaterial color="#B45309" metalness={0.68} roughness={0.32} /></mesh>
        </group>
        {/* Sıcak Gün Işığı Pencere + Ahşap Kepenk & Perdeler */}
        <group position={[-2.35, 2.55, -3.32]}>
          <mesh><boxGeometry args={[1.55, 1.62, 0.12]} /><meshStandardMaterial color="#451A03" roughness={0.78} /></mesh>
          <mesh position={[0, 0, 0.04]}><boxGeometry args={[1.34, 1.40, 0.06]} /><meshStandardMaterial color={windowGlassColor} emissive={windowGlassEmissive} emissiveIntensity={windowGlassIntensity * 1.15} roughness={0.25} /></mesh>
          <mesh position={[0, 0, 0.08]}><boxGeometry args={[0.06, 1.42, 0.04]} /><meshStandardMaterial color="#451A03" /></mesh>
          <mesh position={[0, 0, 0.08]}><boxGeometry args={[1.36, 0.06, 0.04]} /><meshStandardMaterial color="#451A03" /></mesh>
          <mesh position={[-0.78, 0, 0.10]}><boxGeometry args={[0.28, 1.76, 0.08]} /><meshStandardMaterial color="#9F1239" roughness={0.88} /></mesh>
          <mesh position={[0.78, 0, 0.10]}><boxGeometry args={[0.28, 1.76, 0.08]} /><meshStandardMaterial color="#9F1239" roughness={0.88} /></mesh>
          <mesh position={[0, -0.84, 0.14]}><boxGeometry args={[1.76, 0.10, 0.24]} /><meshStandardMaterial color="#5C3A21" /></mesh>
        </group>
        {/* Dokuma Anadolu Kilimi */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0.18]} receiveShadow><planeGeometry args={[3.9, 2.5]} /><meshStandardMaterial color="#9F1239" roughness={0.94} /></mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.017, 0.18]}><ringGeometry args={[0.92, 1.12, 4]} /><meshStandardMaterial color="#F59E0B" roughness={0.9} /></mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.019, 0.18]}><ringGeometry args={[0.45, 0.62, 16]} /><meshStandardMaterial color="#FDE68A" roughness={0.9} /></mesh>
        {/* Sağ Duvar Ahşap Rafları & Bakır Kaplar */}
        <mesh position={[2.25, 2.52, -3.22]} castShadow><boxGeometry args={[1.95, 0.10, 0.42]} /><meshStandardMaterial color="#451A03" /></mesh>
        <mesh position={[2.25, 1.80, -3.22]} castShadow><boxGeometry args={[1.95, 0.10, 0.42]} /><meshStandardMaterial color="#451A03" /></mesh>
        {[1.62, 2.04, 2.48, 2.88].map((px, i) => (
          <mesh key={`cp-${i}`} position={[px, 2.74, -3.14]} castShadow><cylinderGeometry args={[0.10, 0.14, 0.34, 12]} /><meshStandardMaterial color={['#D97706', '#CBD5E1', '#B45309', '#F59E0B'][i]} metalness={0.72} roughness={0.28} /></mesh>
        ))}
        {[1.68, 2.02, 2.36, 2.70].map((bx, i) => (
          <mesh key={`cbk-${i}`} position={[bx, 2.00, -3.14]}><boxGeometry args={[0.17, 0.32, 0.22]} /><meshStandardMaterial color={['#991B1B', '#1E3A8A', '#15803D', '#B45309'][i]} roughness={0.75} /></mesh>
        ))}
        <BarrelCrateCluster3D position={[-2.35, 0, -1.75]} />
        <WorldVfx3D mode={vfx} frame={frame} fps={fps} />
      </group>
    );
  }

  if (worldId === 'village_path_exterior_3d') {
    const vZone = ((Number(envVariant) || 0) % 3 + 3) % 3;
    const skyCol = weatherSky ? weatherSky.sky : '#60A5FA';
    const skyDomeCol = weatherSky ? weatherSky.fog : '#BAE6FD';
    const fogCol = weatherSky ? weatherSky.fog : '#DBEAFE';
    const fogNear = weatherSky ? weatherSky.fogNear : 12;
    const fogFar = weatherSky ? weatherSky.fogFar : 34;
    const hemiTop = weatherSky ? weatherSky.hemiTop : '#FFFBEB';
    const hemiInt = weatherSky ? weatherSky.hemiInt : 1.38;
    const dirCol = weatherSky ? weatherSky.dirColor : '#FEF3C7';
    const dirInt = weatherSky ? weatherSky.dirInt : 1.95;
    const grassCol = (weatherSky && weatherSky.groundSnow) ? weatherSky.groundSnow : '#4D9B4A';
    return (
      <group>
        <color attach="background" args={[skyCol]} />
        <mesh><sphereGeometry args={[36, 20, 14]} /><meshBasicMaterial color={skyDomeCol} side={THREE.BackSide} /></mesh>
        <fog attach="fog" args={[fogCol, fogNear, fogFar]} />
        <hemisphereLight args={[hemiTop, '#365314', hemiInt]} />
        <directionalLight position={[6.5, 9.5, 6.2]} intensity={dirInt} color={dirCol} castShadow shadow-mapSize={[1024, 1024]} shadow-bias={-0.0005} />
        <directionalLight position={[-5.2, 4.5, -4.0]} intensity={0.62} color="#93C5FD" />
        {/* Güneş Halesi & Süzülen Bulutlar */}
        <mesh position={[4.2, 7.6, -21]}><sphereGeometry args={[1.65, 16, 12]} /><meshBasicMaterial color="#FEF9C3" /></mesh>
        <mesh position={[4.2, 7.6, -21.4]}><sphereGeometry args={[2.55, 16, 12]} /><meshBasicMaterial color="#FEF08A" transparent opacity={0.28} /></mesh>
        <CloudPuff3D position={[-3.2, 6.4, -14.5]} scale={1.25} drift={0.35} />
        <CloudPuff3D position={[3.4, 7.1, -16.5]} scale={1.05} drift={1.9} />
        <CloudPuff3D position={[0.2, 5.8, -19.0]} scale={0.95} drift={3.2} />
        {/* Katmanlı Uzak Dağ Sırtları + Minare Silüeti (Gerçek Atmosferik Derinlik) */}
        <mesh position={[-7.5, 2.2, -20.5]} scale={[2.4, 1.5, 1.1]}><coneGeometry args={[3.8, 5.2, 7]} /><meshStandardMaterial color="#64748B" roughness={0.95} /></mesh>
        <mesh position={[6.8, 2.6, -22.0]} scale={[2.6, 1.7, 1.2]}><coneGeometry args={[4.2, 5.8, 7]} /><meshStandardMaterial color="#475569" roughness={0.95} /></mesh>
        <mesh position={[0.2, 1.8, -18.5]} scale={[2.9, 1.2, 1.1]}><sphereGeometry args={[3.8, 16, 12]} /><meshStandardMaterial color="#6B8E9B" roughness={0.94} /></mesh>
        <mesh position={[-5.2, 1.2, -13.2]} scale={[2.0, 0.9, 1.2]}><sphereGeometry args={[3.4, 16, 12]} /><meshStandardMaterial color="#15803D" roughness={0.92} /></mesh>
        <mesh position={[5.0, 1.35, -14.2]} scale={[2.2, 0.95, 1.2]}><sphereGeometry args={[3.6, 16, 12]} /><meshStandardMaterial color="#166534" roughness={0.92} /></mesh>
        <group position={[-3.3, 0, -12.6]}>
          <mesh position={[0, 1.8, 0]}><cylinderGeometry args={[0.22, 0.28, 3.6, 10]} /><meshStandardMaterial color="#F1F5F9" roughness={0.8} /></mesh>
          <mesh position={[0, 3.2, 0]}><cylinderGeometry args={[0.38, 0.34, 0.22, 10]} /><meshStandardMaterial color="#CBD5E1" /></mesh>
          <mesh position={[0, 4.35, 0]}><coneGeometry args={[0.28, 1.5, 10]} /><meshStandardMaterial color="#334155" roughness={0.55} /></mesh>
        </group>
        {/* Çayır Zemin + Dokulu Taş/Arnavut Kaldırımı Yol & Bordürler */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[34, 34]} /><meshStandardMaterial color={grassCol} roughness={0.92} /></mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.016, -0.8]} receiveShadow><planeGeometry args={[vZone === 1 ? 4.8 : 3.2, 22]} /><meshStandardMaterial map={stoneTex} color="#D6C7B2" roughness={0.88} /></mesh>
        {[-1, 1].map((side) => (
          <mesh key={`curb-${side}`} position={[side * (vZone === 1 ? 2.48 : 1.66), 0.055, -0.6]} receiveShadow castShadow>
            <boxGeometry args={[0.18, 0.11, 16]} />
            <meshStandardMaterial map={stoneTex} color="#A8A29E" roughness={0.9} />
          </mesh>
        ))}

        {vZone === 0 ? (
          /* ZONE 0: Anadolu Cumbalı Sokak & Çizgili Pazar Tenteleri */
          <group>
            {/* Sol: İki Katlı Cumbalı Osmanlı/Anadolu Evi */}
            <group position={[-2.45, 0, -4.35]} rotation={[0, 0.22, 0]}>
              <mesh position={[0, 1.25, 0]} castShadow receiveShadow><boxGeometry args={[2.9, 2.5, 2.6]} /><meshStandardMaterial map={stoneTex} color="#E7D8C1" roughness={0.86} /></mesh>
              <mesh position={[0, 3.35, 0.28]} castShadow receiveShadow><boxGeometry args={[3.25, 1.85, 2.95]} /><meshStandardMaterial color="#FEF3C7" roughness={0.82} /></mesh>
              {[-1.58, 0, 1.58].map((bx, i) => (
                <mesh key={`tl-${i}`} position={[bx, 3.35, 1.76]}><boxGeometry args={[0.11, 1.85, 0.08]} /><meshStandardMaterial color="#5C3A21" roughness={0.85} /></mesh>
              ))}
              <mesh position={[0, 2.46, 1.76]}><boxGeometry args={[3.28, 0.12, 0.10]} /><meshStandardMaterial color="#5C3A21" /></mesh>
              <mesh position={[0, 4.92, 0.28]} rotation={[0, Math.PI / 4, 0]} castShadow><coneGeometry args={[2.72, 1.55, 4]} /><meshStandardMaterial map={roofTileTex} color="#9A3412" roughness={0.78} /></mesh>
              <mesh position={[-0.78, 3.35, 1.78]}><boxGeometry args={[0.68, 0.88, 0.06]} /><meshStandardMaterial color="#FDE68A" emissive="#F59E0B" emissiveIntensity={0.28} roughness={0.28} /></mesh>
              <mesh position={[0.78, 3.35, 1.78]}><boxGeometry args={[0.68, 0.88, 0.06]} /><meshStandardMaterial color="#FDE68A" emissive="#F59E0B" emissiveIntensity={0.28} roughness={0.28} /></mesh>
              {[-0.78, 0.78].map((wx, wi) => (
                <group key={`cw0-${wi}`} position={[wx, 3.35, 1.82]}>
                  <mesh position={[0, 0.45, 0]}><boxGeometry args={[0.76, 0.07, 0.06]} /><meshStandardMaterial color="#5C3A21" /></mesh>
                  <mesh position={[0, -0.45, 0]}><boxGeometry args={[0.80, 0.08, 0.12]} /><meshStandardMaterial color="#5C3A21" /></mesh>
                  <mesh position={[-0.36, 0, 0]}><boxGeometry args={[0.07, 0.92, 0.06]} /><meshStandardMaterial color="#5C3A21" /></mesh>
                  <mesh position={[0.36, 0, 0]}><boxGeometry args={[0.07, 0.92, 0.06]} /><meshStandardMaterial color="#5C3A21" /></mesh>
                  <mesh><boxGeometry args={[0.045, 0.88, 0.04]} /><meshStandardMaterial color="#5C3A21" /></mesh>
                  <mesh position={[0, 0.06, 0]}><boxGeometry args={[0.68, 0.045, 0.04]} /><meshStandardMaterial color="#5C3A21" /></mesh>
                  <mesh position={[0, -0.18, 0]}><boxGeometry args={[0.68, 0.04, 0.04]} /><meshStandardMaterial color="#5C3A21" /></mesh>
                </group>
              ))}
              <mesh position={[0.15, 0.96, 1.32]}><boxGeometry args={[0.92, 1.92, 0.10]} /><meshStandardMaterial color="#6D3F1D" roughness={0.76} /></mesh>
              <mesh position={[-0.45, 1.78, 1.48]}><sphereGeometry args={[0.11, 10, 10]} /><meshStandardMaterial color="#FEF08A" emissive="#FACC15" emissiveIntensity={1.6} /></mesh>
            </group>
            {/* Sağ: Beyaz Taş Köy Evi + Dumanlı Baca */}
            <group position={[2.45, 0, -5.05]} rotation={[0, -0.20, 0]}>
              <mesh position={[0, 1.38, 0]} castShadow receiveShadow><boxGeometry args={[3.1, 2.76, 2.5]} /><meshStandardMaterial color="#F5EFE6" roughness={0.85} /></mesh>
              <mesh position={[0, 0.58, 0]}><boxGeometry args={[3.16, 1.16, 2.56]} /><meshStandardMaterial map={stoneTex} color="#A8A29E" roughness={0.9} /></mesh>
              <mesh position={[0, 3.46, 0]} rotation={[0, Math.PI / 4, 0]} castShadow><coneGeometry args={[2.55, 1.65, 4]} /><meshStandardMaterial map={roofTileTex} color="#B45309" roughness={0.8} /></mesh>
              <mesh position={[0.88, 3.92, -0.35]} castShadow><boxGeometry args={[0.45, 1.05, 0.45]} /><meshStandardMaterial color="#64748B" roughness={0.88} /></mesh>
              <mesh position={[0.88, 4.78 + Math.sin(t * 2) * 0.12, -0.35]}><sphereGeometry args={[0.26, 10, 10]} /><meshStandardMaterial color="#F8FAFC" transparent opacity={0.62} /></mesh>
              <mesh position={[-0.68, 1.56, 1.28]}><boxGeometry args={[0.72, 0.80, 0.08]} /><meshStandardMaterial color="#7DD3FC" emissive="#38BDF8" emissiveIntensity={0.28} /></mesh>
            </group>
            {/* Çizgili Pazar Tenteleri & Tezgâh */}
            <group position={[1.95, 0, -2.75]} rotation={[0, -0.28, 0]}>
              <mesh position={[0, 0.48, 0]} castShadow><boxGeometry args={[1.65, 0.96, 0.72]} /><meshStandardMaterial map={woodTex} color="#92400E" roughness={0.78} /></mesh>
              {[-0.72, 0.72].map((sx, i) => (
                <mesh key={`st-${i}`} position={[sx, 1.12, -0.28]}><cylinderGeometry args={[0.05, 0.05, 2.24, 8]} /><meshStandardMaterial color="#5C3A21" /></mesh>
              ))}
              {[-0.66, -0.33, 0, 0.33, 0.66].map((ax, i) => (
                <mesh key={`aw-${i}`} position={[ax, 2.02, 0.06]} rotation={[0.28, 0, 0]} castShadow>
                  <boxGeometry args={[0.33, 0.08, 1.08]} />
                  <meshStandardMaterial color={i % 2 === 0 ? '#DC2626' : '#FEF3C7'} roughness={0.62} />
                </mesh>
              ))}
              <mesh position={[-0.36, 1.08, 0.04]}><sphereGeometry args={[0.16, 10, 8]} /><meshStandardMaterial color="#EF4444" /></mesh>
              <mesh position={[0.08, 1.08, 0.04]}><sphereGeometry args={[0.15, 10, 8]} /><meshStandardMaterial color="#FACC15" /></mesh>
              <mesh position={[0.46, 1.08, 0.04]}><sphereGeometry args={[0.15, 10, 8]} /><meshStandardMaterial color="#22C55E" /></mesh>
            </group>
            <BarrelCrateCluster3D position={[-2.25, 0, -2.25]} />
            {[[-3.45, -6.4], [-1.35, -7.8], [3.65, -7.2], [0.85, -8.4]].map(([tx, tz], i) => (
              <group key={`cy0-${i}`} position={[tx, 0, tz]}>
                <mesh position={[0, 0.9, 0]} castShadow><cylinderGeometry args={[0.14, 0.20, 1.8, 10]} /><meshStandardMaterial color="#5C3A21" roughness={0.9} /></mesh>
                <mesh position={[0, 2.75, 0]} castShadow><coneGeometry args={[i % 2 === 0 ? 0.62 : 1.05, i % 2 === 0 ? 3.2 : 2.35, 12]} /><meshStandardMaterial color={i % 2 === 0 ? '#14532D' : '#15803D'} roughness={0.86} /></mesh>
              </group>
            ))}
          </group>
        ) : vZone === 1 ? (
          /* ZONE 1: Komşunun / Hoca'nın Taş Avlu Kapısı, Kemerli Ahşap Kapı & Kuyu */
          <group>
            {/* Kiremit Şapkalı Taş Avlu Duvarı */}
            <mesh position={[-3.35, 1.18, -3.55]} castShadow receiveShadow><boxGeometry args={[4.4, 2.36, 0.44]} /><meshStandardMaterial map={stoneTex} color="#CBD5E1" roughness={0.9} /></mesh>
            <mesh position={[3.35, 1.18, -3.55]} castShadow receiveShadow><boxGeometry args={[4.4, 2.36, 0.44]} /><meshStandardMaterial map={stoneTex} color="#CBD5E1" roughness={0.9} /></mesh>
            <mesh position={[-3.35, 2.46, -3.55]} rotation={[0.18, 0, 0]}><boxGeometry args={[4.55, 0.22, 0.68]} /><meshStandardMaterial map={roofTileTex} color="#9A3412" roughness={0.78} /></mesh>
            <mesh position={[3.35, 2.46, -3.55]} rotation={[0.18, 0, 0]}><boxGeometry args={[4.55, 0.22, 0.68]} /><meshStandardMaterial map={roofTileTex} color="#9A3412" roughness={0.78} /></mesh>
            {/* Kemerli Çift Kanatlı Ahşap Avlu Kapısı */}
            <group position={[0, 0, -3.45]}>
              <mesh position={[-1.12, 1.48, 0]} castShadow><boxGeometry args={[0.48, 2.96, 0.62]} /><meshStandardMaterial map={stoneTex} color="#94A3B8" roughness={0.86} /></mesh>
              <mesh position={[1.12, 1.48, 0]} castShadow><boxGeometry args={[0.48, 2.96, 0.62]} /><meshStandardMaterial map={stoneTex} color="#94A3B8" roughness={0.86} /></mesh>
              <mesh position={[0, 2.86, 0]} castShadow><boxGeometry args={[2.78, 0.48, 0.72]} /><meshStandardMaterial map={stoneTex} color="#94A3B8" roughness={0.86} /></mesh>
              <mesh position={[0, 3.24, 0.04]}><boxGeometry args={[2.98, 0.26, 0.92]} /><meshStandardMaterial map={roofTileTex} color="#9A3412" roughness={0.78} /></mesh>
              <mesh position={[-0.44, 1.32, 0.05]} castShadow><boxGeometry args={[0.84, 2.52, 0.14]} /><meshStandardMaterial map={woodTex} color="#6D3F1D" roughness={0.74} /></mesh>
              <mesh position={[0.44, 1.32, 0.05]} castShadow><boxGeometry args={[0.84, 2.52, 0.14]} /><meshStandardMaterial map={woodTex} color="#6D3F1D" roughness={0.74} /></mesh>
              <mesh position={[-0.14, 1.24, 0.15]}><torusGeometry args={[0.075, 0.02, 8, 16]} /><meshStandardMaterial color="#FACC15" metalness={0.82} roughness={0.25} /></mesh>
              <mesh position={[0.14, 1.24, 0.15]}><torusGeometry args={[0.075, 0.02, 8, 16]} /><meshStandardMaterial color="#FACC15" metalness={0.82} roughness={0.25} /></mesh>
              {[-1.12, 1.12].map((lx, i) => (
                <group key={`gl-${i}`} position={[lx, 2.18, 0.42]}>
                  <mesh><sphereGeometry args={[0.12, 10, 10]} /><meshStandardMaterial color="#FEF08A" emissive="#F59E0B" emissiveIntensity={1.65} /></mesh>
                  <pointLight color="#FDE68A" intensity={0.9} distance={4.5} />
                </group>
              ))}
            </group>
            {/* Duvar Arkasında Yükselen Konak Cumbası */}
            <group position={[2.25, 0, -5.55]}>
              <mesh position={[0, 3.05, 0]} castShadow><boxGeometry args={[3.4, 3.2, 2.4]} /><meshStandardMaterial color="#FEF3C7" roughness={0.84} /></mesh>
              <mesh position={[0, 5.25, 0]} rotation={[0, Math.PI / 4, 0]} castShadow><coneGeometry args={[2.85, 1.65, 4]} /><meshStandardMaterial map={roofTileTex} color="#9A3412" roughness={0.78} /></mesh>
              <mesh position={[-0.75, 3.35, 1.24]}><boxGeometry args={[0.72, 0.92, 0.06]} /><meshStandardMaterial color="#FDE047" emissive="#F59E0B" emissiveIntensity={0.55} /></mesh>
              <mesh position={[0.75, 3.35, 1.24]}><boxGeometry args={[0.72, 0.92, 0.06]} /><meshStandardMaterial color="#FDE047" emissive="#F59E0B" emissiveIntensity={0.55} /></mesh>
            </group>
            {/* Sağ: 3D Taş Su Kuyusu */}
            <group position={[2.05, 0, -2.15]}>
              <mesh position={[0, 0.48, 0]} castShadow><cylinderGeometry args={[0.56, 0.62, 0.96, 16]} /><meshStandardMaterial map={stoneTex} color="#A8A29E" roughness={0.9} /></mesh>
              <mesh position={[-0.44, 1.25, 0]}><boxGeometry args={[0.10, 1.12, 0.10]} /><meshStandardMaterial color="#5C3A21" /></mesh>
              <mesh position={[0.44, 1.25, 0]}><boxGeometry args={[0.10, 1.12, 0.10]} /><meshStandardMaterial color="#5C3A21" /></mesh>
              <mesh position={[0, 1.98, 0]} rotation={[0, Math.PI / 4, 0]} castShadow><coneGeometry args={[0.88, 0.66, 4]} /><meshStandardMaterial map={roofTileTex} color="#9A3412" roughness={0.8} /></mesh>
              <mesh position={[0, 1.12, 0]}><cylinderGeometry args={[0.11, 0.09, 0.22, 10]} /><meshStandardMaterial color="#78350F" /></mesh>
            </group>
            {/* Sol: Toprak Testiler & Zeytin Ağacı */}
            <group position={[-2.05, 0, -2.25]}>
              <mesh position={[-0.36, 0.34, 0.2]} castShadow><sphereGeometry args={[0.26, 12, 10]} /><meshStandardMaterial color="#B45309" roughness={0.75} /></mesh>
              <mesh position={[0.22, 0.24, 0.35]} castShadow><sphereGeometry args={[0.19, 12, 10]} /><meshStandardMaterial color="#C2410C" roughness={0.75} /></mesh>
              <mesh position={[0, 0.98, -0.35]} castShadow><cylinderGeometry args={[0.17, 0.24, 1.96, 10]} /><meshStandardMaterial color="#5C3A21" roughness={0.92} /></mesh>
              <mesh position={[-0.35, 2.15, -0.25]} castShadow><sphereGeometry args={[0.78, 12, 10]} /><meshStandardMaterial color="#3F6212" roughness={0.86} /></mesh>
              <mesh position={[0.38, 2.28, -0.38]} castShadow><sphereGeometry args={[0.72, 12, 10]} /><meshStandardMaterial color="#4D7C0F" roughness={0.86} /></mesh>
              <mesh position={[0.02, 2.65, -0.32]} castShadow><sphereGeometry args={[0.68, 12, 10]} /><meshStandardMaterial color="#65A30D" roughness={0.86} /></mesh>
            </group>
          </group>
        ) : (
          /* ZONE 2: Yamaç Köy Meydanı, Dönen 3D Yel Değirmeni & Zeytin Terası */
          <group>
            {/* Dönen 3D Taş Yel Değirmeni (Sol Tepe) */}
            <group position={[-2.15, 0, -5.25]} rotation={[0, 0.28, 0]}>
              <mesh position={[0, 2.15, 0]} castShadow receiveShadow><cylinderGeometry args={[0.88, 1.38, 4.3, 14]} /><meshStandardMaterial map={stoneTex} color="#E7E5E4" roughness={0.88} /></mesh>
              <mesh position={[0, 4.78, 0]} castShadow><coneGeometry args={[1.18, 1.35, 14]} /><meshStandardMaterial map={roofTileTex} color="#7C2D12" roughness={0.78} /></mesh>
              <mesh position={[0, 0.92, 1.24]}><boxGeometry args={[0.72, 1.65, 0.12]} /><meshStandardMaterial color="#5C3A21" /></mesh>
              <group position={[0, 3.68, 1.06]} rotation={[0, 0, t * 0.85]}>
                <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.16, 0.16, 0.34, 10]} /><meshStandardMaterial color="#451A03" /></mesh>
                {[0, Math.PI / 2, Math.PI, Math.PI * 1.5].map((ang, si) => (
                  <group key={`sail-${si}`} rotation={[0, 0, ang]}>
                    <mesh position={[0, 1.35, 0.08]} castShadow><boxGeometry args={[0.12, 2.65, 0.06]} /><meshStandardMaterial color="#5C3A21" /></mesh>
                    <mesh position={[0.24, 1.52, 0.10]} castShadow><boxGeometry args={[0.38, 1.98, 0.04]} /><meshStandardMaterial color="#FEF3C7" roughness={0.85} /></mesh>
                  </group>
                ))}
              </group>
            </group>
            {/* Sağ: Taş Fırın Evi & Kubbe Baca */}
            <group position={[2.25, 0, -4.35]} rotation={[0, -0.24, 0]}>
              <mesh position={[0, 1.26, 0]} castShadow receiveShadow><boxGeometry args={[2.95, 2.52, 2.35]} /><meshStandardMaterial map={stoneTex} color="#FDE68A" roughness={0.86} /></mesh>
              <mesh position={[0, 2.95, 0]} castShadow><sphereGeometry args={[1.48, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.52]} /><meshStandardMaterial map={roofTileTex} color="#B45309" roughness={0.8} /></mesh>
              <mesh position={[-0.65, 1.48, 1.2]}><boxGeometry args={[0.72, 0.78, 0.08]} /><meshStandardMaterial color="#FEF08A" emissive="#F59E0B" emissiveIntensity={0.6} /></mesh>
              <mesh position={[0.62, 0.94, 1.2]}><boxGeometry args={[0.84, 1.88, 0.10]} /><meshStandardMaterial color="#6D3F1D" /></mesh>
            </group>
            {/* Alçak Taş Teras Duvarı & Çit */}
            <mesh position={[-2.2, 0.44, -2.55]} castShadow><boxGeometry args={[2.6, 0.88, 0.36]} /><meshStandardMaterial map={stoneTex} color="#A8A29E" roughness={0.9} /></mesh>
            <mesh position={[2.2, 0.44, -2.55]} castShadow><boxGeometry args={[2.6, 0.88, 0.36]} /><meshStandardMaterial map={stoneTex} color="#A8A29E" roughness={0.9} /></mesh>
            <BarrelCrateCluster3D position={[2.35, 0, -1.75]} />
            {[[-0.6, -7.8], [0.8, -8.5], [3.6, -6.5], [-3.8, -6.2]].map(([tx, tz], i) => (
              <group key={`cy2-${i}`} position={[tx, 0, tz]}>
                <mesh position={[0, 0.9, 0]} castShadow><cylinderGeometry args={[0.15, 0.21, 1.8, 10]} /><meshStandardMaterial color="#5C3A21" /></mesh>
                <mesh position={[0, 2.7, 0]} castShadow><coneGeometry args={[0.64, 3.1, 12]} /><meshStandardMaterial color="#14532D" roughness={0.86} /></mesh>
              </group>
            ))}
          </group>
        )}
        <WorldVfx3D mode={vfx} frame={frame} fps={fps} />
      </group>
    );
  }

  if (worldId === 'apartment_curb_3d') {
    return (
      <group>
        <color attach="background" args={['#7DD3FC']} />
        <mesh><sphereGeometry args={[30, 16, 12]} /><meshBasicMaterial color="#BAE6FD" side={THREE.BackSide} /></mesh>
        <fog attach="fog" args={['#BAE6FD', 16, 36]} />
        <hemisphereLight args={['#FFFFFF', '#64748B', 1.45]} />
        <directionalLight position={[5, 9, 5]} intensity={1.85} color="#FFFBEB" castShadow shadow-mapSize={[1024, 1024]} />
        {/* Ön Asfalt Cadde, Yaya Geçidi Çizgileri & Kaldırım Bordürü */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[24, 24]} /><meshStandardMaterial color="#475569" roughness={0.82} /></mesh>
        {[-1.8, -0.9, 0, 0.9, 1.8].map((sx, i) => (
          <mesh key={`cw-${i}`} rotation={[-Math.PI / 2, 0, 0]} position={[sx, 0.012, 0.95]} receiveShadow>
            <planeGeometry args={[0.46, 1.35]} />
            <meshStandardMaterial color="#F1F5F9" roughness={0.78} />
          </mesh>
        ))}
        <mesh position={[0, 0.07, -2.5]} receiveShadow><boxGeometry args={[22, 0.14, 3.2]} /><meshStandardMaterial map={tileTex} color="#E2E8F0" roughness={0.72} /></mesh>
        <mesh position={[0, 0.11, -0.88]}><boxGeometry args={[22, 0.08, 0.16]} /><meshStandardMaterial color="#CBD5E1" roughness={0.8} /></mesh>
        {/* Sıcak Krem/Tuğla Apartman Cephesi, 6 Pencereli 2 Kat, Balkon & Çizgili Tente */}
        <group position={[0, 0, -5.2]}>
          <mesh position={[0, 3.2, 0]} castShadow receiveShadow><boxGeometry args={[9.4, 6.4, 2.2]} /><meshStandardMaterial color="#FEF3C7" roughness={0.76} /></mesh>
          <mesh position={[0, 0.65, 1.11]}><boxGeometry args={[9.4, 1.3, 0.08]} /><meshStandardMaterial map={stoneTex} color="#B45309" roughness={0.86} /></mesh>
          <mesh position={[0, 3.05, 1.12]}><boxGeometry args={[9.6, 0.18, 0.14]} /><meshStandardMaterial color="#E2E8F0" roughness={0.7} /></mesh>
          <mesh position={[0, 6.32, 1.15]}><boxGeometry args={[9.8, 0.28, 0.36]} /><meshStandardMaterial color="#92400E" roughness={0.78} /></mesh>
          {/* 6 Çerçeveli Pencere (2 kat x 3) */}
          {[-2.85, 0, 2.85].map((wx, wi) => (
            <group key={`win-u-${wi}`} position={[wx, 4.45, 1.12]}>
              <mesh><boxGeometry args={[1.28, 1.48, 0.08]} /><meshStandardMaterial color="#78350F" roughness={0.72} /></mesh>
              <mesh position={[0, 0, 0.05]}><boxGeometry args={[1.06, 1.24, 0.04]} /><meshStandardMaterial color="#FEF08A" emissive="#FDE68A" emissiveIntensity={0.42} roughness={0.25} /></mesh>
              <mesh position={[0, 0, 0.08]}><boxGeometry args={[0.05, 1.26, 0.04]} /><meshStandardMaterial color="#78350F" /></mesh>
              <mesh position={[0, 0, 0.08]}><boxGeometry args={[1.08, 0.05, 0.04]} /><meshStandardMaterial color="#78350F" /></mesh>
              <mesh position={[0, -0.76, 0.10]}><boxGeometry args={[1.42, 0.10, 0.22]} /><meshStandardMaterial color="#CBD5E1" roughness={0.75} /></mesh>
            </group>
          ))}
          {[-2.85, 2.85].map((wx, wi) => (
            <group key={`win-l-${wi}`} position={[wx, 2.05, 1.12]}>
              <mesh><boxGeometry args={[1.24, 1.32, 0.08]} /><meshStandardMaterial color="#78350F" roughness={0.72} /></mesh>
              <mesh position={[0, 0, 0.05]}><boxGeometry args={[1.02, 1.10, 0.04]} /><meshStandardMaterial color="#BAE6FD" emissive="#E0F2FE" emissiveIntensity={0.28} roughness={0.2} /></mesh>
              <mesh position={[0, -0.68, 0.10]}><boxGeometry args={[1.38, 0.10, 0.20]} /><meshStandardMaterial color="#CBD5E1" roughness={0.75} /></mesh>
            </group>
          ))}
          {/* Demir Balkon Korkuluğu */}
          <group position={[0, 3.35, 1.48]}>
            <mesh position={[0, -0.22, -0.15]}><boxGeometry args={[2.6, 0.10, 0.65]} /><meshStandardMaterial color="#94A3B8" roughness={0.7} /></mesh>
            <mesh position={[0, 0.36, 0.14]}><boxGeometry args={[2.6, 0.06, 0.06]} /><meshStandardMaterial color="#1E293B" metalness={0.75} /></mesh>
            {[-1.2, -0.8, -0.4, 0, 0.4, 0.8, 1.2].map((bx, bi) => (
              <mesh key={`br-${bi}`} position={[bx, 0.08, 0.14]}><boxGeometry args={[0.045, 0.56, 0.045]} /><meshStandardMaterial color="#1E293B" metalness={0.75} /></mesh>
            ))}
          </group>
          {/* Giriş Kapısı + Çizgili Mavi-Beyaz Tente + Sıcak Aplik Lambalar */}
          <mesh position={[0, 1.25, 1.14]}><boxGeometry args={[1.76, 2.52, 0.12]} /><meshStandardMaterial color="#451A03" roughness={0.7} /></mesh>
          <mesh position={[0, 1.22, 1.18]}><boxGeometry args={[1.50, 2.34, 0.08]} /><meshStandardMaterial color="#1E293B" metalness={0.35} roughness={0.45} /></mesh>
          <mesh position={[0.48, 1.12, 1.24]}><sphereGeometry args={[0.055, 10, 10]} /><meshStandardMaterial color="#FACC15" metalness={0.85} roughness={0.2} /></mesh>
          <group position={[0, 2.66, 1.56]} rotation={[0.16, 0, 0]}>
            {[-0.96, -0.48, 0, 0.48, 0.96].map((ax, ai) => (
              <mesh key={`aw-${ai}`} position={[ax, 0, 0]} castShadow>
                <boxGeometry args={[0.48, 0.14, 0.98]} />
                <meshStandardMaterial color={ai % 2 === 0 ? '#0284C7' : '#F8FAFC'} roughness={0.5} />
              </mesh>
            ))}
          </group>
          {[-1.18, 1.18].map((lx, li) => (
            <group key={`sc-${li}`} position={[lx, 2.02, 1.22]}>
              <mesh><boxGeometry args={[0.14, 0.24, 0.16]} /><meshStandardMaterial color="#1E293B" metalness={0.7} /></mesh>
              <mesh position={[0, 0, 0.08]}><sphereGeometry args={[0.09, 10, 10]} /><meshStandardMaterial color="#FEF08A" emissive="#F59E0B" emissiveIntensity={1.6} /></mesh>
              <pointLight position={[0, 0, 0.35]} color="#FDE68A" intensity={0.85} distance={4.5} />
            </group>
          ))}
        </group>
        {/* Kapı Önü Saksılı Bitkiler, Kaldırım Ağacı, Sokak Lambası & Bulutlar */}
        <PottedPlant3D position={[-1.45, 0.14, -3.55]} scale={0.95} />
        <PottedPlant3D position={[1.45, 0.14, -3.55]} scale={0.95} />
        <CloudPuff3D position={[-2.4, 5.6, -12]} scale={1.05} drift={0.3} />
        <CloudPuff3D position={[2.8, 6.2, -13]} scale={0.9} drift={1.8} />
        <group position={[-3.2, 0.14, -2.6]}>
          <mesh position={[0, 0.85, 0]} castShadow><cylinderGeometry args={[0.14, 0.18, 1.7, 10]} /><meshStandardMaterial color="#78350F" /></mesh>
          <mesh position={[0, 2.2, 0]} castShadow><sphereGeometry args={[0.92, 14, 12]} /><meshStandardMaterial color="#22C55E" roughness={0.85} /></mesh>
        </group>
        <group position={[2.6, 0.14, -2.4]}>
          <mesh position={[0, 1.65, 0]}><cylinderGeometry args={[0.055, 0.075, 3.3, 8]} /><meshStandardMaterial color="#1E293B" metalness={0.75} /></mesh>
          <mesh position={[0, 3.35, 0]}><sphereGeometry args={[0.20, 12, 10]} /><meshStandardMaterial color="#FEF08A" emissive="#FACC15" emissiveIntensity={1.1} /></mesh>
        </group>
        <WorldVfx3D mode={vfx} frame={frame} fps={fps} />
      </group>
    );
  }

  if (worldId === 'alien_balcony_3d') {
    return (
      <group>
        <color attach="background" args={['#0B0820']} />
        <fog attach="fog" args={['#141038', 11, 32]} />
        <hemisphereLight args={['#A78BFA', '#0F172A', 1.05]} />
        <directionalLight position={[4.5, 7.5, 5.5]} intensity={1.6} color="#E0F2FE" castShadow shadow-mapSize={[1024, 1024]} />
        <pointLight position={[-3.2, 2.8, 0.2]} color="#2DD4BF" intensity={2.1} distance={10} />
        <pointLight position={[3.2, 2.4, -0.8]} color="#C084FC" intensity={1.9} distance={10} />
        {/* Nebula gökyüzü kubbesi */}
        <mesh position={[0, 4.5, -13]}>
          <planeGeometry args={[28, 16]} />
          <meshBasicMaterial map={nebulaTex} />
        </mesh>
        {/* İkiz aylar */}
        <mesh position={[-3.1, 4.6, -10.5]}>
          <sphereGeometry args={[1.35, 28, 22]} />
          <meshStandardMaterial color="#C084FC" emissive="#7E22CE" emissiveIntensity={0.45} roughness={0.65} />
        </mesh>
        <mesh position={[2.8, 5.2, -11.4]}>
          <sphereGeometry args={[0.72, 24, 18]} />
          <meshStandardMaterial color="#5EEAD4" emissive="#0D9488" emissiveIntensity={0.55} roughness={0.5} />
        </mesh>
        {/* Kristal altıgen teras zemini */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[14, 10]} />
          <meshStandardMaterial map={hexTex} roughness={0.28} metalness={0.35} />
        </mesh>
        {/* Balkon cam/kristal korkuluğu */}
        <mesh position={[0, 0.56, -1.78]} castShadow>
          <boxGeometry args={[9.2, 0.08, 0.14]} />
          <meshStandardMaterial color="#5EEAD4" emissive="#14B8A6" emissiveIntensity={0.75} roughness={0.2} />
        </mesh>
        <mesh position={[0, 0.28, -1.78]}>
          <boxGeometry args={[9.2, 0.48, 0.06]} />
          <meshStandardMaterial color="#38BDF8" transparent opacity={0.22} roughness={0.1} />
        </mesh>
        {[-3.4, -1.7, 0, 1.7, 3.4].map((rx, i) => (
          <mesh key={i} position={[rx, 0.30, -1.78]} castShadow>
            <boxGeometry args={[0.12, 0.60, 0.16]} />
            <meshStandardMaterial color="#1E293B" metalness={0.65} roughness={0.3} />
          </mesh>
        ))}
        {/* Uzak biyolüminesan kristal kuleler */}
        {[[-4.8, 2.2, -7.2, 1.1, 5.2], [-2.2, 2.8, -8.5, 1.4, 6.4], [2.4, 2.5, -8.0, 1.3, 5.8], [4.9, 2.0, -7.0, 1.0, 4.8]].map((sp, i) => (
          <group key={i} position={[sp[0], sp[1], sp[2]]}>
            <mesh castShadow>
              <coneGeometry args={[sp[3] * 0.6, sp[4], 6]} />
              <meshStandardMaterial color={i % 2 === 0 ? '#1E1B4B' : '#115E59'} emissive={i % 2 === 0 ? '#6366F1' : '#14B8A6'} emissiveIntensity={0.35} roughness={0.28} metalness={0.4} />
            </mesh>
          </group>
        ))}
        <WorldVfx3D mode={vfx} frame={frame} fps={fps} />
      </group>
    );
  }

  if (worldId === 'alien_plaza_3d') {
    return (
      <group>
        <color attach="background" args={['#091428']} />
        <fog attach="fog" args={['#0D1F3C', 10, 30]} />
        <hemisphereLight args={['#5EEAD4', '#0B1324', 1.15]} />
        <directionalLight position={[4.0, 8.2, 5.0]} intensity={1.55} color="#E0F2FE" castShadow shadow-mapSize={[1024, 1024]} />
        <pointLight position={[0, 3.2, -1.8]} color="#38BDF8" intensity={2.2} distance={12} />
        <mesh position={[0, 5.0, -14]}>
          <planeGeometry args={[30, 16]} />
          <meshBasicMaterial map={nebulaTex} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[20, 20]} />
          <meshStandardMaterial map={hexTex} roughness={0.3} metalness={0.32} />
        </mesh>
        {/* Merkez ışıklı mozaik çember */}
        <mesh position={[0, 0.02, -0.3]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[2.25, 0.06, 10, 48]} />
          <meshStandardMaterial color="#5EEAD4" emissive="#2DD4BF" emissiveIntensity={1.3} />
        </mesh>
        {/* Yüzen kristal kemerler */}
        {[-3.2, -5.6].map((az, i) => (
          <mesh key={i} position={[0, 1.4, az]} rotation={[0, 0, 0]}>
            <torusGeometry args={[3.4 + i * 0.8, 0.14, 10, 44, Math.PI]} />
            <meshStandardMaterial color={i === 0 ? '#1E293B' : '#312E81'} emissive={i === 0 ? '#2DD4BF' : '#A78BFA'} emissiveIntensity={0.45} roughness={0.25} metalness={0.5} />
          </mesh>
        ))}
        {/* Süzülen fener küreleri */}
        {[[-2.6, 2.2, -1.5], [2.6, 2.4, -1.5], [-1.8, 3.1, -4.0], [1.8, 3.0, -4.0]].map(([lx, ly, lz], i) => (
          <mesh key={i} position={[lx, ly + Math.sin(t * 2 + i) * 0.12, lz]}>
            <octahedronGeometry args={[0.24, 0]} />
            <meshStandardMaterial color={i % 2 === 0 ? '#FDE047' : '#5EEAD4'} emissive={i % 2 === 0 ? '#F59E0B' : '#14B8A6'} emissiveIntensity={1.5} />
          </mesh>
        ))}
        <WorldVfx3D mode={vfx} frame={frame} fps={fps} />
      </group>
    );
  }

  if (worldId === 'hologram_classroom_3d') {
    return (
      <group>
        <color attach="background" args={['#0F172A']} />
        <fog attach="fog" args={['#0F172A', 10, 26]} />
        <hemisphereLight args={['#BAE6FD', '#1E293B', 1.15]} />
        <directionalLight position={[4.0, 7.5, 5.5]} intensity={1.5} color="#FFFBEB" castShadow shadow-mapSize={[1024, 1024]} />
        <pointLight position={[0, 1.85, -0.35]} color="#38BDF8" intensity={2.1} distance={9} />
        <pointLight position={[-2.8, 2.6, 1.2]} color="#F59E0B" intensity={1.3} distance={8} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[18, 18]} />
          <meshStandardMaterial map={hexTex} roughness={0.34} metalness={0.28} />
        </mesh>
        {/* Arka kavisli yıldızlı pencere duvarı */}
        <mesh position={[0, 3.4, -4.4]}>
          <boxGeometry args={[14, 7.0, 0.28]} />
          <meshStandardMaterial map={obsidianTex} roughness={0.5} metalness={0.35} />
        </mesh>
        {[-3.0, 0, 3.0].map((wx, i) => (
          <mesh key={i} position={[wx, 3.4, -4.22]}>
            <planeGeometry args={[2.1, 4.4]} />
            <meshBasicMaterial map={nebulaTex} />
          </mesh>
        ))}
        {/* Merkez hologram kürsüsü / masası (y = 0.85 üst yüzey) */}
        <group position={[0, 0, -0.35]}>
          <mesh position={[0, 0.40, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.92, 1.08, 0.80, 28]} />
            <meshStandardMaterial color="#1E293B" roughness={0.35} metalness={0.55} />
          </mesh>
          <mesh position={[0, 0.83, 0]} receiveShadow>
            <cylinderGeometry args={[0.96, 0.96, 0.05, 28]} />
            <meshStandardMaterial color="#0F172A" emissive="#0EA5E9" emissiveIntensity={0.48} roughness={0.2} />
          </mesh>
          <mesh position={[0, 0.86, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.92, 0.024, 8, 36]} />
            <meshStandardMaterial color="#5EEAD4" emissive="#2DD4BF" emissiveIntensity={1.6} />
          </mesh>
        </group>
        {/* Amfitiyatro oturma sıraları */}
        {[-1.55, 1.55].map((bx, i) => (
          <group key={i} position={[bx, 0, 0.25]}>
            <mesh position={[0, 0.24, 0]} castShadow receiveShadow>
              <boxGeometry args={[1.05, 0.48, 0.56]} />
              <meshStandardMaterial color="#334155" roughness={0.62} />
            </mesh>
            <mesh position={[0, 0.50, 0]}>
              <boxGeometry args={[1.08, 0.06, 0.58]} />
              <meshStandardMaterial color={i === 0 ? '#0284C7' : '#0D9488'} roughness={0.45} />
            </mesh>
          </group>
        ))}
        <WorldVfx3D mode={vfx} frame={frame} fps={fps} />
      </group>
    );
  }

  if (worldId === 'crystal_observatory_3d') {
    return (
      <group>
        <color attach="background" args={['#0B0F26']} />
        <fog attach="fog" args={['#0E1538', 10, 28]} />
        <hemisphereLight args={['#A5B4FC', '#0F172A', 1.05]} />
        <directionalLight position={[3.8, 7.6, 5.2]} intensity={1.55} color="#FEF3C7" castShadow shadow-mapSize={[1024, 1024]} />
        <pointLight position={[0.4, 2.8, -1.8]} color="#FACC15" intensity={1.7} distance={10} />
        <pointLight position={[-2.6, 2.2, 0.2]} color="#38BDF8" intensity={1.6} distance={9} />
        <mesh position={[0, 4.8, -11.5]}>
          <planeGeometry args={[24, 14]} />
          <meshBasicMaterial map={nebulaTex} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[18, 18]} />
          <meshStandardMaterial map={obsidianTex} roughness={0.32} metalness={0.35} />
        </mesh>
        {/* Gözlemevi kubbe kaburgaları */}
        {[-0.6, 0, 0.6].map((ry, i) => (
          <mesh key={i} position={[0, 1.4, -2.6]} rotation={[0, ry, 0]}>
            <torusGeometry args={[4.4, 0.16, 10, 36, Math.PI]} />
            <meshStandardMaterial color="#1E293B" metalness={0.65} roughness={0.3} />
          </mesh>
        ))}
        {/* Dev pirinç & kristal teleskop */}
        <group position={[1.35, 0, -1.85]} rotation={[0, -0.45, 0]}>
          <mesh position={[0, 0.85, 0]} castShadow><cylinderGeometry args={[0.16, 0.28, 1.7, 12]} /><meshStandardMaterial color="#334155" metalness={0.75} roughness={0.3} /></mesh>
          <group position={[0, 1.75, 0]} rotation={[0.42, 0, 0]}>
            <mesh castShadow><cylinderGeometry args={[0.24, 0.34, 2.5, 16]} /><meshStandardMaterial color="#B45309" metalness={0.78} roughness={0.25} /></mesh>
            <mesh position={[0, 1.28, 0]}><cylinderGeometry args={[0.26, 0.24, 0.12, 16]} /><meshStandardMaterial color="#38BDF8" emissive="#0EA5E9" emissiveIntensity={1.2} /></mesh>
          </group>
        </group>
        {/* Yıldız haritası masası (y = 0.90) */}
        <group position={[-0.65, 0, -0.95]}>
          <mesh position={[0, 0.44, 0]} castShadow><boxGeometry args={[1.55, 0.88, 0.78]} /><meshStandardMaterial color="#1E293B" roughness={0.45} metalness={0.35} /></mesh>
          <mesh position={[0, 0.90, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[1.32, 0.62]} />
            <meshBasicMaterial map={scrollTex} />
          </mesh>
        </group>
        <WorldVfx3D mode={vfx} frame={frame} fps={fps} />
      </group>
    );
  }

  if (worldId === 'deep_space_signal_3d') {
    const ring1 = ((t * 0.55) % 1);
    const ring2 = (((t * 0.55) + 0.5) % 1);
    return (
      <group>
        <color attach="background" args={['#050816']} />
        <fog attach="fog" args={['#080E26', 12, 34]} />
        <hemisphereLight args={['#38BDF8', '#090D16', 0.95]} />
        <directionalLight position={[4.0, 8.0, 6.0]} intensity={1.55} color="#E0F2FE" castShadow shadow-mapSize={[1024, 1024]} />
        <pointLight position={[0, 2.8, -2.2]} color="#5EEAD4" intensity={2.6} distance={14} />
        <mesh position={[0, 4.5, -14]}>
          <planeGeometry args={[34, 19]} />
          <meshBasicMaterial map={nebulaTex} />
        </mesh>
        {/* Yüzen kristal sinyal platformu */}
        <mesh position={[0, -0.18, 0]} receiveShadow>
          <cylinderGeometry args={[3.4, 2.6, 0.36, 8]} />
          <meshStandardMaterial map={hexTex} roughness={0.28} metalness={0.4} />
        </mesh>
        <mesh position={[0, 0.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[3.3, 0.045, 10, 48]} />
          <meshStandardMaterial color="#5EEAD4" emissive="#2DD4BF" emissiveIntensity={1.6} />
        </mesh>
        {/* Yüksek sinyal kulesi */}
        <group position={[0, 0, -2.4]}>
          <mesh position={[0, 2.2, 0]} castShadow>
            <cylinderGeometry args={[0.14, 0.52, 4.4, 8]} />
            <meshStandardMaterial color="#1E293B" emissive="#0284C7" emissiveIntensity={0.42} metalness={0.65} roughness={0.28} />
          </mesh>
          <mesh position={[0, 4.55, 0]}>
            <octahedronGeometry args={[0.38, 1]} />
            <meshStandardMaterial color="#5EEAD4" emissive="#2DD4BF" emissiveIntensity={2.2} />
          </mesh>
          {/* Uzaya yayılan radyo dalga halkaları */}
          {[ring1, ring2].map((r, i) => (
            <mesh key={i} position={[0, 4.55, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1 + r * 6.5, 1 + r * 6.5, 1]}>
              <torusGeometry args={[0.45, 0.02, 8, 40]} />
              <meshBasicMaterial color="#5EEAD4" transparent opacity={(1 - r) * 0.72} />
            </mesh>
          ))}
        </group>
        <WorldVfx3D mode={vfx} frame={frame} fps={fps} />
      </group>
    );
  }

  if (worldId === 'balcony_facade_3d') {
    const balSky = isNightMood ? '#0F172A' : (isSunsetMood ? '#FB923C' : (isMorningDawn ? '#FDE68A' : (isStormMood ? '#475569' : '#7DD3FC')));
    const balFog = isNightMood ? '#1E293B' : (isSunsetMood ? '#FDBA74' : (isMorningDawn ? '#FEF3C7' : (isStormMood ? '#64748B' : '#BAE6FD')));
    const balSun = isNightMood ? '#93C5FD' : (isSunsetMood ? '#FED7AA' : '#FFFBEB');
    const balFacade = (customEnv && customEnv.wallColor) || '#F5E6D3';
    const balTrim = (customEnv && customEnv.trimColor) || '#7C2D12';
    const balRail = '#1E293B';
    const balFloor = (customEnv && customEnv.floorColor) || '#D6CFC2';
    const balAccent = (customEnv && customEnv.accentColor) || '#DC2626';
    return (
      <group>
        <color attach="background" args={[balSky]} />
        <fog attach="fog" args={[balFog, 12, 34]} />
        <hemisphereLight args={[isNightMood ? '#60A5FA' : '#FFFFFF', '#78716C', isNightMood ? 0.92 : 1.32]} />
        <directionalLight position={[4.5, 9.0, 6.5]} intensity={isNightMood ? 1.2 : 1.85} color={balSun} castShadow shadow-mapSize={[1024, 1024]} />
        <pointLight position={[0, 2.7, -1.2]} color="#FEF3C7" intensity={isNightMood ? 2.4 : 0.8} distance={8} />

        {/* Uzak Şehir Çatıları & Bulutlar (Balkon Düşüş Yüksekliği Hissi) */}
        <mesh position={[0, 5.2, -16]}>
          <planeGeometry args={[52, 26]} />
          <meshBasicMaterial color={balSky} depthWrite={false} />
        </mesh>
        {[[-5.8, -1.8, -7.2, 2.8, 5.2, '#94A3B8'], [5.8, -2.0, -7.5, 3.0, 5.0, '#64748B'], [-2.8, -4.2, -9.8, 3.4, 4.2, '#CBD5E1'], [3.0, -4.0, -10.2, 3.8, 4.4, '#94A3B8']].map((b, i) => (
          <group key={`bc-${i}`} position={[b[0], b[1], b[2]]}>
            <mesh><boxGeometry args={[b[3], b[4], 2.0]} /><meshStandardMaterial map={isNightMood ? cityTex : dayCityTex} color={b[5]} roughness={0.62} /></mesh>
            <mesh position={[0, b[4] * 0.5 + 0.12, 0]}><boxGeometry args={[b[3] + 0.25, 0.24, 2.2]} /><meshStandardMaterial color="#B45309" roughness={0.8} /></mesh>
          </group>
        ))}
        {[[-4.2, 4.6, -11.5, 1.0], [3.6, 5.0, -12.0, 1.25], [0.2, 5.8, -13.5, 1.1]].map(([cx, cy, cz, cs], ci) => (
          <group key={`cl-${ci}`} position={[cx, cy, cz]} scale={cs}>
            <mesh><sphereGeometry args={[0.7, 10, 8]} /><meshBasicMaterial color={isNightMood ? '#334155' : (isSunsetMood ? '#FFEDD5' : '#FFFFFF')} transparent opacity={0.82} /></mesh>
            <mesh position={[-0.65, -0.1, 0]}><sphereGeometry args={[0.52, 10, 8]} /><meshBasicMaterial color={isNightMood ? '#334155' : (isSunsetMood ? '#FFEDD5' : '#FFFFFF')} transparent opacity={0.82} /></mesh>
            <mesh position={[0.65, -0.12, 0]}><sphereGeometry args={[0.50, 10, 8]} /><meshBasicMaterial color={isNightMood ? '#334155' : (isSunsetMood ? '#FFEDD5' : '#FFFFFF')} transparent opacity={0.82} /></mesh>
          </group>
        ))}

        {/* Çok Katlı Apartman Cephesi (Arka Duvar) */}
        <mesh position={[0, 1.4, -2.05]} receiveShadow>
          <boxGeometry args={[9.2, 9.6, 0.36]} />
          <meshStandardMaterial color={balFacade} roughness={0.82} />
        </mesh>
        {/* Kat Silmeleri / Kornişler */}
        {[-0.22, 3.38].map((sy, si) => (
          <mesh key={`sl-${si}`} position={[0, sy, -1.82]} receiveShadow>
            <boxGeometry args={[9.3, 0.22, 0.28]} />
            <meshStandardMaterial color={balTrim} roughness={0.68} />
          </mesh>
        ))}
        {/* Üst Balkon Tavan Çıkıntısı */}
        <mesh position={[0, 3.55, -0.65]} castShadow receiveShadow>
          <boxGeometry args={[4.4, 0.24, 2.85]} />
          <meshStandardMaterial color={balFacade} roughness={0.82} />
        </mesh>
        {/* Açık Fransız Balkon Kapısı & Perdeler */}
        <group position={[0, 0, -1.86]}>
          <mesh position={[0, 1.28, 0]}><boxGeometry args={[1.65, 2.56, 0.08]} /><meshStandardMaterial color="#1E293B" roughness={0.45} /></mesh>
          <mesh position={[0, 1.28, -0.02]}><planeGeometry args={[1.42, 2.38]} /><meshStandardMaterial color={isNightMood ? '#FDE68A' : '#334155'} emissive={isNightMood ? '#F59E0B' : '#000000'} emissiveIntensity={isNightMood ? 0.55 : 0} /></mesh>
          <mesh position={[-0.92, 1.28, 0.08]} castShadow><boxGeometry args={[0.18, 2.66, 0.14]} /><meshStandardMaterial color="#FFFFFF" roughness={0.45} /></mesh>
          <mesh position={[0.92, 1.28, 0.08]} castShadow><boxGeometry args={[0.18, 2.66, 0.14]} /><meshStandardMaterial color="#FFFFFF" roughness={0.45} /></mesh>
          <mesh position={[0, 2.62, 0.08]} castShadow><boxGeometry args={[2.04, 0.18, 0.16]} /><meshStandardMaterial color="#FFFFFF" roughness={0.45} /></mesh>
          {/* Açık Kanat Kapı + Yan Perdeler (çakışmasız) */}
          <mesh position={[-0.70, 1.28, 0.24]} rotation={[0, 0.95, 0]}><boxGeometry args={[0.58, 2.40, 0.05]} /><meshStandardMaterial color="#F8FAFC" roughness={0.4} /></mesh>
          <mesh position={[1.14, 1.28, 0.06]}><boxGeometry args={[0.24, 2.38, 0.05]} /><meshStandardMaterial color={balAccent} roughness={0.85} /></mesh>
          <mesh position={[-1.14, 1.28, 0.06]}><boxGeometry args={[0.24, 2.38, 0.05]} /><meshStandardMaterial color={balAccent} roughness={0.85} /></mesh>
        </group>
        {/* Yan Pencereler + Panjurlar */}
        {[-2.85, 2.85].map((wx, wi) => (
          <group key={`bw-${wi}`} position={[wx, 1.65, -1.84]}>
            <mesh><boxGeometry args={[1.25, 1.55, 0.10]} /><meshStandardMaterial color="#FFFFFF" roughness={0.45} /></mesh>
            <mesh position={[0, 0, 0.06]}><planeGeometry args={[1.02, 1.32]} /><meshStandardMaterial color={windowGlassColor} emissive={windowGlassEmissive} emissiveIntensity={windowGlassIntensity * 0.6} roughness={0.18} /></mesh>
            <mesh position={[-0.74, 0, 0.05]}><boxGeometry args={[0.22, 1.55, 0.06]} /><meshStandardMaterial color={balAccent} roughness={0.78} /></mesh>
            <mesh position={[0.74, 0, 0.05]}><boxGeometry args={[0.22, 1.55, 0.06]} /><meshStandardMaterial color={balAccent} roughness={0.78} /></mesh>
          </group>
        ))}

        {/* Balkon Döşemesi (Karo Zemin) */}
        <mesh position={[0, -0.14, -0.45]} receiveShadow castShadow>
          <boxGeometry args={[4.4, 0.28, 3.05]} />
          <meshStandardMaterial map={marbleTex} color={balFloor} roughness={0.48} />
        </mesh>

        {/* Ferforje Balkon Korkuluğu (Ön + Yanlar — alçak profil karakterleri kapatmaz!) */}
        <group position={[0, 0, 0.96]}>
          <mesh position={[0, 0.88, 0]} castShadow><boxGeometry args={[4.42, 0.065, 0.075]} /><meshStandardMaterial color={balRail} metalness={0.68} roughness={0.35} /></mesh>
          <mesh position={[0, 0.10, 0]}><boxGeometry args={[4.42, 0.04, 0.05]} /><meshStandardMaterial color={balRail} metalness={0.68} roughness={0.35} /></mesh>
          {[-2.14, -1.65, -1.16, -0.66, -0.16, 0.34, 0.84, 1.34, 1.84, 2.14].map((rx, ri) => (
            <mesh key={`br-${ri}`} position={[rx, 0.48, 0]} castShadow><cylinderGeometry args={[0.02, 0.02, 0.80, 8]} /><meshStandardMaterial color={balRail} metalness={0.68} roughness={0.35} /></mesh>
          ))}
          {/* Korkuluk Çiçek Saksıları */}
          {[-1.55, 1.55].map((fx, fi) => (
            <group key={`fl-${fi}`} position={[fx, 0.88, -0.14]}>
              <mesh position={[0, 0.09, 0]} castShadow><boxGeometry args={[0.88, 0.20, 0.24]} /><meshStandardMaterial color="#B45309" roughness={0.82} /></mesh>
              {[-0.26, 0, 0.26].map((bx, bi) => (
                <group key={`bl-${fi}-${bi}`} position={[bx, 0.24, 0]}>
                  <mesh><sphereGeometry args={[0.12, 8, 8]} /><meshStandardMaterial color="#15803D" roughness={0.85} /></mesh>
                  <mesh position={[0.02, 0.08, 0.05]}><sphereGeometry args={[0.052, 8, 8]} /><meshStandardMaterial color={bi % 2 === 0 ? '#EF4444' : '#FACC15'} roughness={0.6} /></mesh>
                </group>
              ))}
            </group>
          ))}
        </group>
        {/* Yan Korkuluklar */}
        {[-2.14, 2.14].map((sx, si) => (
          <group key={`bs-${si}`} position={[sx, 0, -0.45]}>
            <mesh position={[0, 0.88, 0]} castShadow><boxGeometry args={[0.065, 0.065, 2.86]} /><meshStandardMaterial color={balRail} metalness={0.68} roughness={0.35} /></mesh>
            {[-1.0, -0.4, 0.2, 0.8].map((sz, zi) => (
              <mesh key={`bsb-${si}-${zi}`} position={[0, 0.48, sz]}><cylinderGeometry args={[0.02, 0.02, 0.80, 8]} /><meshStandardMaterial color={balRail} metalness={0.68} roughness={0.35} /></mesh>
            ))}
          </group>
        ))}

        {/* Bistro Sehpası (Sol Tarafta, Üst Yüzey y=0.76) */}
        <group position={[-1.42, 0, -0.58]}>
          <mesh position={[0, 0.03, 0]}><cylinderGeometry args={[0.24, 0.28, 0.05, 14]} /><meshStandardMaterial color={balRail} metalness={0.7} roughness={0.35} /></mesh>
          <mesh position={[0, 0.39, 0]}><cylinderGeometry args={[0.035, 0.04, 0.72, 10]} /><meshStandardMaterial color={balRail} metalness={0.7} roughness={0.35} /></mesh>
          <mesh position={[0, 0.74, 0]} castShadow receiveShadow><cylinderGeometry args={[0.38, 0.38, 0.045, 20]} /><meshStandardMaterial color="#F8FAFC" roughness={0.35} /></mesh>
          <mesh position={[0, 0.76, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.37, 0.015, 6, 22]} /><meshStandardMaterial color={balRail} metalness={0.7} /></mesh>
        </group>

        <PottedPlant3D position={[1.55, 0, -1.28]} scale={0.92} potColor="#B45309" />
        <WorldVfx3D mode={vfx} frame={frame} fps={fps} />
      </group>
    );
  }

  if (worldId === 'custom_stage_3d') {
    const ce = customEnv && typeof customEnv === 'object' ? customEnv : {};
    const arch = String(ce.architecture || 'stage_room').toLowerCase();
    const floorMat = String(ce.floorMaterial || 'wood').toLowerCase();
    const floorColor = ce.floorColor || (floorMat === 'grass' ? '#22C55E' : floorMat === 'sand' ? '#FDE68A' : floorMat === 'snow' ? '#F1F5F9' : floorMat === 'water' ? '#0284C7' : floorMat === 'asphalt' ? '#334155' : floorMat === 'carpet' ? '#7F1D1D' : floorMat === 'stone' ? '#94A3B8' : '#C28A5B');
    const wallColor = ce.wallColor || (arch === 'clinic_room' ? '#E0F2FE' : arch === 'court_bench' ? '#78350F' : arch === 'desert_island' ? '#38BDF8' : arch === 'snow_peak' ? '#BAE6FD' : arch === 'train_car' ? '#334155' : arch === 'ship_deck' ? '#0EA5E9' : '#F3E8D8');
    const trimColor = ce.trimColor || '#451A03';
    const accentColor = ce.accentColor || '#F59E0B';
    const isOutdoorArch = arch === 'street_plaza' || arch === 'courtyard_wall' || arch === 'ship_deck' || arch === 'desert_island' || arch === 'snow_peak' || arch === 'balcony_facade' || arch === 'lake_shore_3d';
    const skyCol = isNightMood ? '#0F172A' : (isSunsetMood ? '#F97316' : (isMorningDawn ? '#FDE68A' : (isStormMood ? '#475569' : (isOutdoorArch ? '#7DD3FC' : '#CBD5E1'))));
    const fogCol = isNightMood ? '#1E293B' : (isSunsetMood ? '#FDBA74' : (isMorningDawn ? '#FEF3C7' : (isOutdoorArch ? '#BAE6FD' : wallColor)));
    const floorTex = (floorMat === 'tile' || floorMat === 'snow') ? marbleTex : (floorMat === 'stone' || floorMat === 'asphalt') ? stoneTex : (floorMat === 'wood' ? woodTex : null);

    return (
      <group>
        <color attach="background" args={[skyCol]} />
        <fog attach="fog" args={[fogCol, 11, 30]} />
        <hemisphereLight args={[isNightMood ? '#60A5FA' : '#FFFFFF', floorColor, isNightMood ? 0.95 : 1.28]} />
        <directionalLight position={[4.5, 8.5, 6.0]} intensity={isNightMood ? 1.25 : 1.82} color={isSunsetMood ? '#FED7AA' : '#FFFBEB'} castShadow shadow-mapSize={[1024, 1024]} />
        <pointLight position={[0, 3.1, -1.2]} color={accentColor} intensity={1.1} distance={10} />

        {/* Zemin */}
        {arch === 'lake_shore_3d' ? (
          <group>
            {/* Çim/toprak kıyı zemin (ön bölge) */}
            <mesh position={[0, 0, 2.8]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
              <planeGeometry args={[28, 8.4]} />
              <meshStandardMaterial color={floorMat === 'sand' ? '#FDE68A' : (floorMat === 'stone' ? '#94A3B8' : '#65A30D')} roughness={0.88} />
            </mesh>
            {/* Kıyı kum şeridi */}
            <mesh position={[0, 0.015, -1.15]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
              <planeGeometry args={[28, 1.35]} />
              <meshStandardMaterial color="#E7C98A" roughness={0.92} />
            </mesh>
            {/* Parlak mavi göl yüzeyi (z <= -1.2) */}
            <mesh position={[0, -0.02, -9.8]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
              <planeGeometry args={[34, 16.6]} />
              <meshStandardMaterial color={isNightMood ? '#1E3A5F' : (isSunsetMood ? '#0369A1' : '#0EA5E9')} roughness={0.14} metalness={0.32} />
            </mesh>
            {/* Göl parıltı şeritleri */}
            {[[-3.4, -3.2, 2.4], [1.8, -4.6, 3.0], [-0.8, -6.5, 4.2], [3.6, -8.2, 2.8], [-4.2, -9.4, 3.2]].map(([rx, rz, rw], ri) => (
              <mesh key={`lwr-${ri}`} position={[rx + Math.sin(frame / fps * 0.9 + ri) * 0.25, 0.005, rz]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[rw, 0.14]} />
                <meshBasicMaterial color={isSunsetMood ? '#FDE68A' : '#E0F2FE'} transparent opacity={0.48} />
              </mesh>
            ))}
          </group>
        ) : (
          <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[26, 26]} />
            <meshStandardMaterial
              map={floorTex || undefined}
              color={floorColor}
              roughness={floorMat === 'water' ? 0.15 : (floorMat === 'tile' ? 0.35 : 0.78)}
              metalness={floorMat === 'water' ? 0.35 : 0.05}
            />
          </mesh>
        )}

        {/* Parametrik 13 Mimari İskelet */}
        {arch === 'lake_shore_3d' ? (
          <group>
            {/* Uzak yeşil tepeler */}
            {[[-7.5, -13.5, 5.2, 3.4, '#15803D'], [-1.8, -14.8, 6.4, 4.2, '#16A34A'], [4.6, -13.8, 5.8, 3.6, '#15803D'], [10.0, -14.2, 5.0, 3.0, '#166534']].map(([hx, hz, hr, hh, hc], hi) => (
              <mesh key={`lh-${hi}`} position={[hx, hh * 0.38, hz]} scale={[1.4, 0.68, 0.9]}>
                <sphereGeometry args={[hr * 0.72, 16, 12]} />
                <meshStandardMaterial color={hc} roughness={0.92} />
              </mesh>
            ))}
            {/* Uzak köy evleri silüeti */}
            {[[-4.8, -12.6, 0.9, '#F5F0E1'], [-3.4, -12.8, 0.75, '#E7DEC8'], [3.2, -12.5, 0.85, '#F5F0E1'], [4.5, -12.9, 0.7, '#E7DEC8']].map(([vx, vz, vs, vc], vi) => (
              <group key={`lv-${vi}`} position={[vx, 0.35, vz]} scale={vs}>
                <mesh position={[0, 0.5, 0]}><boxGeometry args={[1.1, 1.0, 0.9]} /><meshStandardMaterial color={vc} roughness={0.85} /></mesh>
                <mesh position={[0, 1.25, 0]} rotation={[0, Math.PI / 4, 0]}><coneGeometry args={[0.92, 0.65, 4]} /><meshStandardMaterial color="#B45309" roughness={0.8} /></mesh>
              </group>
            ))}
            {/* Kıyı taşları */}
            {[[-2.6, -0.95, 0.28], [-2.15, -1.25, 0.18], [2.45, -1.05, 0.32], [2.95, -0.82, 0.20], [-0.95, -1.32, 0.15]].map(([sx, sz, sr], si) => (
              <mesh key={`lr-${si}`} position={[sx, sr * 0.36, sz]} scale={[1.35, 0.62, 1.0]} castShadow receiveShadow>
                <sphereGeometry args={[sr, 12, 10]} />
                <meshStandardMaterial color={si % 2 === 0 ? '#78716C' : '#94A3B8'} roughness={0.9} />
              </mesh>
            ))}
            {/* Sazlıklar / kamışlar */}
            {[[-3.0, -1.25], [-2.82, -1.38], [-2.68, -1.45], [2.75, -1.32], [2.96, -1.44], [3.12, -1.28]].map(([rx, rz], ri) => (
              <group key={`lrd-${ri}`} position={[rx, 0, rz]} rotation={[0, 0, Math.sin(frame / fps * 1.4 + ri) * 0.06]}>
                <mesh position={[0, 0.55, 0]}><cylinderGeometry args={[0.022, 0.03, 1.1, 6]} /><meshStandardMaterial color="#4D7C0F" roughness={0.85} /></mesh>
                <mesh position={[0, 1.02, 0]}><capsuleGeometry args={[0.045, 0.16, 4, 8]} /><meshStandardMaterial color="#713F12" roughness={0.92} /></mesh>
              </group>
            ))}
            {/* Sağ-sol ağaç çerçevesi */}
            {[[-4.2, -0.5, 1.05], [4.3, -0.8, 0.95]].map(([tx, tz, ts], ti) => (
              <group key={`ltr-${ti}`} position={[tx, 0, tz]} scale={ts}>
                <mesh position={[0, 1.1, 0]} castShadow><cylinderGeometry args={[0.16, 0.24, 2.2, 8]} /><meshStandardMaterial color="#78350F" roughness={0.9} /></mesh>
                <mesh position={[0, 2.5, 0]} castShadow><sphereGeometry args={[0.92, 12, 10]} /><meshStandardMaterial color="#16A34A" roughness={0.86} /></mesh>
                <mesh position={[0.42, 2.95, 0.15]} castShadow><sphereGeometry args={[0.62, 12, 10]} /><meshStandardMaterial color="#22C55E" roughness={0.86} /></mesh>
              </group>
            ))}
          </group>
        ) : arch === 'court_bench' ? (
          <group>
            <mesh position={[0, 2.8, -3.5]} receiveShadow><boxGeometry args={[12, 6.2, 0.3]} /><meshStandardMaterial color={wallColor} roughness={0.72} /></mesh>
            {[-4.2, -1.4, 1.4, 4.2].map((px, i) => (
              <mesh key={`cp-${i}`} position={[px, 2.8, -3.3]}><boxGeometry args={[0.32, 6.2, 0.2]} /><meshStandardMaterial color={trimColor} roughness={0.62} /></mesh>
            ))}
            <mesh position={[0, 0.75, -1.75]} castShadow receiveShadow><boxGeometry args={[4.4, 1.5, 1.2]} /><meshStandardMaterial map={woodTex} color={trimColor} roughness={0.52} /></mesh>
            <mesh position={[0, 1.52, -1.68]}><boxGeometry args={[4.6, 0.10, 1.32]} /><meshStandardMaterial color={accentColor} roughness={0.45} /></mesh>
            <mesh position={[0, 3.1, -3.26]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.68, 0.68, 0.12, 24]} /><meshStandardMaterial color={accentColor} metalness={0.7} roughness={0.28} /></mesh>
          </group>
        ) : arch === 'shop_counter' ? (
          <group>
            <mesh position={[0, 2.8, -3.4]} receiveShadow><boxGeometry args={[12, 6.2, 0.3]} /><meshStandardMaterial color={wallColor} roughness={0.75} /></mesh>
            {[1.6, 2.45].map((sy, si) => (
              <mesh key={`sh-${si}`} position={[0, sy, -3.1]} castShadow><boxGeometry args={[6.4, 0.12, 0.55]} /><meshStandardMaterial color={trimColor} roughness={0.6} /></mesh>
            ))}
            {[-2.2, -1.2, -0.2, 0.8, 1.8].map((bx, bi) => (
              <mesh key={`bt-${bi}`} position={[bx, 1.86, -3.05]}><cylinderGeometry args={[0.14, 0.16, 0.38, 10]} /><meshStandardMaterial color={bi % 2 === 0 ? accentColor : '#38BDF8'} roughness={0.38} /></mesh>
            ))}
            <mesh position={[0, 0.52, -1.45]} castShadow receiveShadow><boxGeometry args={[4.8, 1.04, 0.92]} /><meshStandardMaterial color={trimColor} roughness={0.58} /></mesh>
            <mesh position={[0, 1.06, -1.45]}><boxGeometry args={[5.0, 0.08, 1.04]} /><meshStandardMaterial color="#F8FAFC" roughness={0.3} /></mesh>
            <mesh position={[0, 3.65, -2.1]} rotation={[0.28, 0, 0]}><boxGeometry args={[6.2, 0.18, 1.2]} /><meshStandardMaterial color={accentColor} roughness={0.72} /></mesh>
          </group>
        ) : arch === 'archway_cafe' ? (
          <group>
            <mesh position={[0, 2.8, -3.5]} receiveShadow><boxGeometry args={[12, 6.2, 0.3]} /><meshStandardMaterial color={wallColor} roughness={0.8} /></mesh>
            {[-2.6, 0, 2.6].map((ax, ai) => (
              <group key={`ac-${ai}`} position={[ax, 0, -3.22]}>
                <mesh position={[0, 1.5, 0]}><boxGeometry args={[1.65, 2.8, 0.22]} /><meshStandardMaterial color={ai === 1 ? '#1E293B' : windowGlassColor} emissive={ai === 1 ? '#000000' : windowGlassEmissive} emissiveIntensity={0.45} /></mesh>
                <mesh position={[0, 2.9, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.85, 0.85, 0.26, 16, 1, false, 0, Math.PI]} /><meshStandardMaterial color={accentColor} roughness={0.62} /></mesh>
              </group>
            ))}
            <PottedPlant3D position={[-2.9, 0, -1.8]} scale={0.95} potColor="#B45309" />
            <PottedPlant3D position={[2.9, 0, -1.8]} scale={0.95} potColor="#B45309" />
          </group>
        ) : arch === 'clinic_room' ? (
          <group>
            <mesh position={[0, 2.8, -3.4]} receiveShadow><boxGeometry args={[12, 6.2, 0.3]} /><meshStandardMaterial color={wallColor} roughness={0.65} /></mesh>
            <mesh position={[0, 0.55, -3.22]}><boxGeometry args={[12, 1.1, 0.08]} /><meshStandardMaterial color="#38BDF8" roughness={0.5} /></mesh>
            <mesh position={[0, 2.35, -3.20]}><boxGeometry args={[1.5, 1.0, 0.06]} /><meshStandardMaterial color="#FFFFFF" emissive="#BAE6FD" emissiveIntensity={0.35} /></mesh>
            <mesh position={[0, 2.35, -3.16]}><boxGeometry args={[0.14, 0.56, 0.02]} /><meshStandardMaterial color="#EF4444" /></mesh>
            <mesh position={[0, 2.35, -3.16]}><boxGeometry args={[0.56, 0.14, 0.02]} /><meshStandardMaterial color="#EF4444" /></mesh>
            <mesh position={[-2.1, 0.42, -1.8]} castShadow><boxGeometry args={[2.1, 0.84, 0.92]} /><meshStandardMaterial color="#F8FAFC" roughness={0.45} /></mesh>
            <mesh position={[2.2, 0.5, -2.5]} castShadow><boxGeometry args={[1.1, 1.0, 0.65]} /><meshStandardMaterial color="#CBD5E1" roughness={0.4} /></mesh>
          </group>
        ) : arch === 'train_car' ? (
          <group>
            <mesh position={[0, 2.4, -2.9]}><boxGeometry args={[11, 5.2, 0.25]} /><meshStandardMaterial color={wallColor} roughness={0.6} /></mesh>
            <mesh position={[0, 4.3, 0]}><boxGeometry args={[11, 0.3, 6.4]} /><meshStandardMaterial color="#475569" roughness={0.65} /></mesh>
            {[-3.0, -0.6, 1.8].map((wx, wi) => (
              <mesh key={`tw-${wi}`} position={[wx, 2.15, -2.74]}>
                <boxGeometry args={[1.7, 1.25, 0.08]} />
                <meshStandardMaterial color={windowGlassColor} emissive={windowGlassEmissive} emissiveIntensity={0.65} roughness={0.18} />
              </mesh>
            ))}
            {[-2.2, 2.2].map((sx, si) => (
              <group key={`ts-${si}`} position={[sx, 0, -1.65]}>
                <mesh position={[0, 0.38, 0]} castShadow><boxGeometry args={[1.4, 0.76, 0.95]} /><meshStandardMaterial color={accentColor} roughness={0.78} /></mesh>
                <mesh position={[0, 0.95, -0.35]} castShadow><boxGeometry args={[1.4, 0.95, 0.24]} /><meshStandardMaterial color={accentColor} roughness={0.78} /></mesh>
              </group>
            ))}
          </group>
        ) : arch === 'ship_deck' ? (
          <group>
            <mesh position={[0, -0.05, -6.5]}><boxGeometry args={[28, 0.2, 10]} /><meshStandardMaterial color="#0284C7" roughness={0.22} metalness={0.35} /></mesh>
            <mesh position={[0, 0.52, -2.2]} castShadow><boxGeometry args={[10, 1.04, 0.28]} /><meshStandardMaterial color="#F8FAFC" roughness={0.5} /></mesh>
            <mesh position={[0, 1.08, -2.2]}><boxGeometry args={[10.2, 0.09, 0.34]} /><meshStandardMaterial color={trimColor} roughness={0.6} /></mesh>
            {[-2.8, 2.8].map((px, pi) => (
              <mesh key={`sr-${pi}`} position={[px, 1.38, -2.18]} rotation={[0, 0, 0]}><torusGeometry args={[0.38, 0.09, 10, 20]} /><meshStandardMaterial color="#EF4444" roughness={0.55} /></mesh>
            ))}
            <mesh position={[0, 3.2, -3.5]}><cylinderGeometry args={[0.14, 0.18, 6.2, 12]} /><meshStandardMaterial color="#F8FAFC" roughness={0.5} /></mesh>
          </group>
        ) : arch === 'desert_island' ? (
          <group>
            <mesh position={[0, -0.08, -8.5]}><boxGeometry args={[32, 0.18, 12]} /><meshStandardMaterial color="#0284C7" roughness={0.18} metalness={0.3} /></mesh>
            <mesh position={[0, -0.1, -0.5]} receiveShadow><cylinderGeometry args={[4.4, 5.2, 0.45, 24]} /><meshStandardMaterial color="#FDE68A" roughness={0.9} /></mesh>
            {[-2.35, 2.55].map((tx, ti) => (
              <group key={`pm-${ti}`} position={[tx, 0, -2.1]} rotation={[0, ti ? -0.4 : 0.4, ti ? -0.12 : 0.12]}>
                <mesh position={[0, 1.65, 0]} castShadow><cylinderGeometry args={[0.11, 0.18, 3.3, 10]} /><meshStandardMaterial color="#92400E" roughness={0.88} /></mesh>
                {[0, 1.25, 2.5, 3.8, 5.1].map((ang, ai) => (
                  <mesh key={`lf-${ti}-${ai}`} position={[Math.cos(ang) * 0.55, 3.32, Math.sin(ang) * 0.55]} rotation={[Math.sin(ang) * 0.55, 0, -Math.cos(ang) * 0.55]}>
                    <boxGeometry args={[1.35, 0.08, 0.34]} />
                    <meshStandardMaterial color="#16A34A" roughness={0.82} />
                  </mesh>
                ))}
              </group>
            ))}
          </group>
        ) : arch === 'snow_peak' ? (
          <group>
            {[[-4.2, 2.5, -8.2, 3.6, 6.2], [0.4, 3.2, -9.8, 4.4, 7.6], [4.5, 2.2, -8.0, 3.4, 5.8]].map((m, i) => (
              <group key={`sn-${i}`} position={[m[0], m[1], m[2]]}>
                <mesh><coneGeometry args={[m[3], m[4], 7]} /><meshStandardMaterial color="#64748B" roughness={0.85} /></mesh>
                <mesh position={[0, m[4] * 0.28, 0]}><coneGeometry args={[m[3] * 0.46, m[4] * 0.44, 7]} /><meshStandardMaterial color="#F8FAFC" roughness={0.78} /></mesh>
              </group>
            ))}
            <PottedPlant3D position={[-2.8, 0, -2.6]} scale={1.1} potColor="#78350F" />
          </group>
        ) : arch === 'street_plaza' ? (
          <group>
            {[[-3.8, 2.8, -5.5, 2.8, 5.8, '#F5D0A9'], [0, 3.4, -6.2, 3.4, 7.0, '#E2E8F0'], [3.8, 2.6, -5.5, 2.8, 5.4, '#BFDBFE']].map((b, i) => (
              <mesh key={`st-${i}`} position={[b[0], b[1], b[2]]} castShadow receiveShadow>
                <boxGeometry args={[b[3], b[4], 2.2]} />
                <meshStandardMaterial map={isNightMood ? cityTex : dayCityTex} color={b[5]} roughness={0.72} />
              </mesh>
            ))}
            <mesh position={[0, 0.04, -2.2]}><boxGeometry args={[14, 0.08, 0.35]} /><meshStandardMaterial color="#94A3B8" roughness={0.7} /></mesh>
            <PottedPlant3D position={[-2.8, 0, -2.4]} scale={1.0} potColor="#78716C" />
            <PottedPlant3D position={[2.8, 0, -2.4]} scale={1.0} potColor="#78716C" />
          </group>
        ) : arch === 'courtyard_wall' ? (
          <group>
            <mesh position={[0, 1.5, -3.5]} castShadow receiveShadow><boxGeometry args={[14, 3.2, 0.45]} /><meshStandardMaterial map={stoneTex} color={wallColor} roughness={0.86} /></mesh>
            <mesh position={[0, 3.18, -3.48]}><boxGeometry args={[14.2, 0.18, 0.6]} /><meshStandardMaterial color={trimColor} roughness={0.78} /></mesh>
            <mesh position={[0, 1.15, -3.22]}><boxGeometry args={[1.6, 2.3, 0.18]} /><meshStandardMaterial color={trimColor} roughness={0.72} /></mesh>
            <PottedPlant3D position={[-2.4, 0, -2.4]} scale={1.05} potColor="#B45309" />
            <PottedPlant3D position={[2.4, 0, -2.4]} scale={1.05} potColor="#B45309" />
          </group>
        ) : arch === 'balcony_facade' ? (
          <group>
            <mesh position={[0, 2.4, -2.3]} receiveShadow><boxGeometry args={[11, 7.6, 0.35]} /><meshStandardMaterial color={wallColor} roughness={0.82} /></mesh>
            <mesh position={[0, 1.25, -2.08]}><boxGeometry args={[1.65, 2.5, 0.1]} /><meshStandardMaterial color={windowGlassColor} emissive={windowGlassEmissive} emissiveIntensity={0.45} /></mesh>
            <mesh position={[0, 0.88, 0.92]}><boxGeometry args={[6.4, 0.07, 0.07]} /><meshStandardMaterial color="#1E293B" metalness={0.7} roughness={0.35} /></mesh>
            {[-2.8, -1.8, -0.8, 0.2, 1.2, 2.2, 2.8].map((rx, ri) => (
              <mesh key={`brs-${ri}`} position={[rx, 0.44, 0.92]}><cylinderGeometry args={[0.022, 0.022, 0.88, 8]} /><meshStandardMaterial color="#1E293B" metalness={0.7} roughness={0.35} /></mesh>
            ))}
          </group>
        ) : (
          /* stage_room (varsayılan çok yönlü tiyatro / oda) */
          <group>
            <mesh position={[0, 2.9, -3.5]} receiveShadow><boxGeometry args={[12, 6.4, 0.3]} /><meshStandardMaterial color={wallColor} roughness={0.78} /></mesh>
            <mesh position={[-5.4, 2.9, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow><boxGeometry args={[10, 6.4, 0.28]} /><meshStandardMaterial color={wallColor} roughness={0.8} /></mesh>
            <mesh position={[5.4, 2.9, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow><boxGeometry args={[10, 6.4, 0.28]} /><meshStandardMaterial color={wallColor} roughness={0.8} /></mesh>
            <mesh position={[0, 0.45, -3.32]}><boxGeometry args={[12, 0.9, 0.1]} /><meshStandardMaterial color={trimColor} roughness={0.7} /></mesh>
            <mesh position={[0, 2.55, -3.30]}><boxGeometry args={[2.2, 1.4, 0.08]} /><meshStandardMaterial color={windowGlassColor} emissive={windowGlassEmissive} emissiveIntensity={windowGlassIntensity * 0.55} /></mesh>
            <PottedPlant3D position={[-2.9, 0, -2.5]} scale={0.95} potColor="#B45309" />
            <PottedPlant3D position={[2.9, 0, -2.5]} scale={0.95} potColor="#B45309" />
          </group>
        )}

        <WorldVfx3D mode={vfx} frame={frame} fps={fps} />
      </group>
    );
  }

  if (worldId === 'modern_studio_3d') {
    return (
      <group>
        <color attach="background" args={['#0B1220']} />
        <fog attach="fog" args={['#0B1220', 9, 24]} />
        <hemisphereLight args={['#E0F2FE', '#0F172A', 1.1]} />
        <directionalLight position={[3.5, 7.5, 5.5]} intensity={1.7} color="#FFFFFF" castShadow shadow-mapSize={[1024, 1024]} />
        <pointLight position={[-2.2, 3.0, 0.8]} color="#38BDF8" intensity={1.8} distance={9} />
        <pointLight position={[2.2, 3.0, 0.8]} color="#FACC15" intensity={1.5} distance={9} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[18, 18]} /><meshStandardMaterial map={studioTileTex} roughness={0.38} metalness={0.22} /></mesh>
        <mesh position={[0, 0.06, 0.2]} receiveShadow><cylinderGeometry args={[2.5, 2.7, 0.12, 36]} /><meshStandardMaterial color="#1E293B" roughness={0.35} metalness={0.4} /></mesh>
        <mesh position={[0, 0.125, 0.2]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[2.46, 0.025, 8, 48]} /><meshBasicMaterial color="#38BDF8" /></mesh>
        <mesh position={[0, 3.2, -3.5]} receiveShadow><boxGeometry args={[14, 7.2, 0.25]} /><meshStandardMaterial color="#0F2937" roughness={0.75} /></mesh>
        {[-3.6, -2.7, -1.8, -0.9, 0, 0.9, 1.8, 2.7, 3.6].map((wx, idx) => (
          <group key={idx} position={[wx, 3.2, -3.32]}>
            <mesh castShadow><boxGeometry args={[0.38, 6.8, 0.14]} /><meshStandardMaterial color="#115E59" roughness={0.55} /></mesh>
            {idx === 1 || idx === 7 ? (
              <mesh position={[0, 0, 0.09]}><boxGeometry args={[0.05, 6.0, 0.02]} /><meshBasicMaterial color={idx === 1 ? '#38BDF8' : '#FACC15'} /></mesh>
            ) : null}
          </group>
        ))}
        {/* Stüdyo Softbox Işıkları & Saksı Bitkileri */}
        {[-2.45, 2.45].map((lx, i) => (
          <group key={i} position={[lx, 0, -1.65]}>
            <mesh position={[0, 1.25, 0]}><cylinderGeometry args={[0.03, 0.04, 2.5, 8]} /><meshStandardMaterial color="#0F172A" metalness={0.7} /></mesh>
            <mesh position={[0, 2.55, 0.1]} rotation={[0.1, i ? -0.45 : 0.45, 0]}><boxGeometry args={[0.72, 0.56, 0.14]} /><meshStandardMaterial color="#FFFFFF" emissive={i ? '#FEF08A' : '#BAE6FD'} emissiveIntensity={1.2} /></mesh>
          </group>
        ))}
        <PottedPlant3D position={[-2.65, 0, -2.7]} scale={0.95} potColor="#334155" />
        <PottedPlant3D position={[2.65, 0, -2.7]} scale={0.95} potColor="#334155" />
        {/* Monitör Sadece Gerçek Sahne Başlığı Varsa Yazı Gösterir */}
        {studioScreenTex ? (
          <group position={[0, 2.85, -2.4]}>
            <mesh castShadow><boxGeometry args={[3.4, 2.02, 0.14]} /><meshStandardMaterial color="#0F172A" metalness={0.65} roughness={0.25} /></mesh>
            <mesh position={[0, 0, 0.078]}><planeGeometry args={[3.16, 1.84]} /><meshBasicMaterial map={studioScreenTex} /></mesh>
          </group>
        ) : (
          <group position={[0, 2.85, -2.6]}>
            <mesh><boxGeometry args={[3.4, 1.9, 0.12]} /><meshStandardMaterial color="#0F172A" metalness={0.6} roughness={0.3} /></mesh>
            <mesh position={[0, 0, 0.07]}><torusGeometry args={[0.58, 0.035, 8, 32]} /><meshStandardMaterial color="#38BDF8" emissive="#0284C7" emissiveIntensity={1.2} /></mesh>
          </group>
        )}
        <WorldVfx3D mode={vfx} frame={frame} fps={fps} />
      </group>
    );
  }

  // office_boardroom_3d (varsayılan — gün/gece duyarlı modern ofis)
  const officeSkyCol = isDayMood ? (isMorningDawn ? '#FDE68A' : '#93C5FD') : (isSunsetMood ? '#F59E0B' : (isStormMood ? '#334155' : (isNightMood ? '#0B1120' : '#93C5FD')));
  const officeFogCol = isDayMood ? (isMorningDawn ? '#FEF3C7' : '#BFDBFE') : (isSunsetMood ? '#FDBA74' : (isStormMood ? '#475569' : (isNightMood ? '#0F172A' : '#BFDBFE')));
  const officeCityTex = isNightMood || isStormMood ? cityTex : dayCityTex;
  return (
    <group>
      <color attach="background" args={[officeSkyCol]} />
      <fog attach="fog" args={[officeFogCol, 10, 26]} />
      <mesh position={[0, 5.2, -16.5]}>
        <planeGeometry args={[52, 26]} />
        <meshBasicMaterial color={officeSkyCol} depthWrite={false} />
      </mesh>
      <hemisphereLight args={[isNightMood ? '#60A5FA' : '#FFFFFF', '#64748B', isNightMood ? 0.95 : 1.28]} />
      <directionalLight position={[4.5, 8.0, 5.5]} intensity={isNightMood ? 1.2 : 1.78} color="#FFFBEB" castShadow shadow-mapSize={[1024, 1024]} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[18, 18]} /><meshStandardMaterial map={tileTex} color="#CBD5E1" roughness={0.38} metalness={0.14} /></mesh>
      <mesh position={[-5.2, 3.5, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow><boxGeometry args={[14, 7.2, 0.3]} /><meshStandardMaterial color="#F1F5F9" roughness={0.78} /></mesh>
      <mesh position={[5.2, 3.5, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow><boxGeometry args={[14, 7.2, 0.3]} /><meshStandardMaterial color="#F1F5F9" roughness={0.78} /></mesh>
      <mesh position={[0, 0.6, -3.5]} receiveShadow><boxGeometry args={[11, 1.2, 0.32]} /><meshStandardMaterial color="#475569" roughness={0.5} /></mesh>
      <mesh position={[0, 3.1, -3.5]}><boxGeometry args={[0.14, 4.2, 0.22]} /><meshStandardMaterial color="#334155" metalness={0.6} roughness={0.35} /></mesh>
      {[[-3.4, 2.5, -9.2, 1.8, 7.5], [-0.5, 3.2, -10.5, 2.2, 9.2], [2.8, 2.8, -9.0, 2.0, 8.0]].map((b, i) => (
        <mesh key={i} position={[b[0], b[1], b[2]]}><boxGeometry args={[b[3], b[4], 1.5]} /><meshStandardMaterial map={officeCityTex} emissiveMap={officeCityTex} emissive={isNightMood ? '#FDE68A' : '#E0F2FE'} emissiveIntensity={isNightMood ? 0.55 : 0.22} roughness={0.35} /></mesh>
      ))}
      {/* Yönetici Döner Koltuğu (masa arkasında gerçek oturma noktası z=-2.48) */}
      <group position={[0, 0, -2.48]}>
        <mesh position={[0, 0.05, 0]}><cylinderGeometry args={[0.32, 0.34, 0.05, 10]} /><meshStandardMaterial color="#94A3B8" metalness={0.85} roughness={0.22} /></mesh>
        <mesh position={[0, 0.26, 0]}><cylinderGeometry args={[0.045, 0.045, 0.42, 10]} /><meshStandardMaterial color="#334155" metalness={0.8} /></mesh>
        <mesh position={[0, 0.48, 0]} castShadow><boxGeometry args={[0.56, 0.08, 0.54]} /><meshStandardMaterial color="#1E293B" roughness={0.55} /></mesh>
        <mesh position={[0, 0.88, -0.24]} castShadow><boxGeometry args={[0.54, 0.78, 0.09]} /><meshStandardMaterial color="#0F172A" roughness={0.5} /></mesh>
      </group>
      <group position={[0, 0, -1.7]}>
        <mesh position={[0, 0.82, 0]} castShadow receiveShadow><boxGeometry args={[4.4, 0.11, 1.25]} /><meshStandardMaterial map={woodTex} roughness={0.48} /></mesh>
        <mesh position={[-1.7, 0.38, 0]} castShadow><boxGeometry args={[0.24, 0.78, 0.82]} /><meshStandardMaterial color="#1E293B" metalness={0.45} roughness={0.4} /></mesh>
        <mesh position={[1.7, 0.38, 0]} castShadow><boxGeometry args={[0.24, 0.78, 0.82]} /><meshStandardMaterial color="#1E293B" metalness={0.45} roughness={0.4} /></mesh>
        {/* Detaylı Monitör + Stand + Klavye */}
        <group position={[-1.1, 0.88, 0]} rotation={[0, 0.25, 0]}>
          <mesh position={[0, 0.015, 0]}><boxGeometry args={[0.26, 0.03, 0.18]} /><meshStandardMaterial color="#94A3B8" metalness={0.85} roughness={0.22} /></mesh>
          <mesh position={[0, 0.13, -0.04]}><boxGeometry args={[0.06, 0.22, 0.04]} /><meshStandardMaterial color="#94A3B8" metalness={0.85} roughness={0.22} /></mesh>
          <mesh position={[0, 0.34, 0]} castShadow><boxGeometry args={[0.72, 0.44, 0.04]} /><meshStandardMaterial color="#0F172A" metalness={0.65} roughness={0.28} /></mesh>
          <mesh position={[0, 0.34, 0.025]}><boxGeometry args={[0.66, 0.38, 0.01]} /><meshStandardMaterial color="#38BDF8" emissive="#0284C7" emissiveIntensity={0.6} /></mesh>
          <mesh position={[0, 0.015, 0.26]}><boxGeometry args={[0.42, 0.02, 0.14]} /><meshStandardMaterial color="#334155" roughness={0.5} /></mesh>
        </group>
      </group>
      <PottedPlant3D position={[-2.9, 0, -2.3]} scale={0.95} potColor="#334155" />
      <PottedPlant3D position={[2.9, 0, -2.3]} scale={0.95} potColor="#334155" />
      <WorldVfx3D mode={vfx} frame={frame} fps={fps} />
    </group>
  );
};
