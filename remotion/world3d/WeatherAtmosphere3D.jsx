import React, { useMemo } from 'react';
import * as THREE from 'three';

/**
 * 7 Universal Weather & Atmosphere Presets + Style-Aware Lighting Rig
 * Works identically across all 6 visual styles (roblox_toy, pixar_oval,
 * clay_stopmotion, toon_comic, ceramic_diorama, sculpted_noir).
 */
export const WEATHER_PRESETS = Object.freeze({
  sunny: {
    ambient: 0.72,
    ambientColor: '#FFFBEB',
    keyColor: '#FFF4D6',
    keyIntensity: 1.55,
    keyPos: [4.5, 7.5, 4.5],
    fillColor: '#BAE6FD',
    fillIntensity: 0.55,
    fogColor: null,
    fogNear: 12,
    fogFar: 28
  },
  golden_sunset: {
    ambient: 0.58,
    ambientColor: '#FED7AA',
    keyColor: '#FB923C',
    keyIntensity: 1.85,
    keyPos: [-5.2, 3.2, 3.8],
    fillColor: '#A78BFA',
    fillIntensity: 0.52,
    fogColor: '#FDBA74',
    fogNear: 10,
    fogFar: 24
  },
  rain: {
    ambient: 0.50,
    ambientColor: '#94A3B8',
    keyColor: '#CBD5E1',
    keyIntensity: 0.95,
    keyPos: [2.5, 6.8, 3.5],
    fillColor: '#64748B',
    fillIntensity: 0.45,
    fogColor: '#475569',
    fogNear: 7.5,
    fogFar: 20
  },
  storm: {
    ambient: 0.34,
    ambientColor: '#64748B',
    keyColor: '#93C5FD',
    keyIntensity: 0.75,
    keyPos: [2.0, 7.5, 3.0],
    fillColor: '#334155',
    fillIntensity: 0.38,
    fogColor: '#1E293B',
    fogNear: 6.5,
    fogFar: 18
  },
  snow: {
    ambient: 0.80,
    ambientColor: '#F0F9FF',
    keyColor: '#E0F2FE',
    keyIntensity: 1.25,
    keyPos: [3.8, 6.8, 4.2],
    fillColor: '#93C5FD',
    fillIntensity: 0.58,
    fogColor: '#E2E8F0',
    fogNear: 8.5,
    fogFar: 22
  },
  fog: {
    ambient: 0.62,
    ambientColor: '#CBD5E1',
    keyColor: '#E2E8F0',
    keyIntensity: 0.85,
    keyPos: [3.0, 5.5, 3.5],
    fillColor: '#94A3B8',
    fillIntensity: 0.48,
    fogColor: '#CBD5E1',
    fogNear: 4.6,
    fogFar: 14.5
  },
  night_lantern: {
    ambient: 0.28,
    ambientColor: '#1E3A8A',
    keyColor: '#60A5FA',
    keyIntensity: 0.62,
    keyPos: [-3.5, 6.2, 3.2],
    fillColor: '#F59E0B',
    fillIntensity: 0.42,
    fogColor: '#0B1224',
    fogNear: 8.0,
    fogFar: 21
  }
});

const STYLE_LIGHT_TWEAKS = Object.freeze({
  roblox_toy: { rimColor: '#FFFFFF', rimIntensity: 0.28, rimPos: [-3.5, 3.2, -3.5] },
  pixar_oval: { rimColor: '#FEF08A', rimIntensity: 0.42, rimPos: [-3.8, 3.8, -3.2] },
  clay_stopmotion: { rimColor: '#FDE68A', rimIntensity: 0.35, rimPos: [3.5, 2.8, -2.8] },
  toon_comic: { rimColor: '#22D3EE', rimIntensity: 0.72, rimPos: [-3.6, 3.4, -3.0] },
  ceramic_diorama: { rimColor: '#E0F2FE', rimIntensity: 0.56, rimPos: [0, 6.5, -2.5] },
  sculpted_noir: { rimColor: '#FBBF24', rimIntensity: 0.85, rimPos: [-4.2, 4.0, -3.6] }
});

function deterministicHash(i, seed = 1) {
  const x = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

export function resolveWeatherPresetName(weather = '', mood = '') {
  const w = String(weather || '').trim().toLowerCase();
  if (WEATHER_PRESETS[w]) return w;
  const m = String(mood || '').trim().toLowerCase();
  if (m === 'golden' || m === 'sunset' || m === 'golden_hour') return 'golden_sunset';
  if (m === 'night' || m === 'starry_night') return 'night_lantern';
  if (m === 'stormy' || m === 'storm') return 'storm';
  if (m === 'rain' || m === 'rainy') return 'rain';
  if (m === 'snow' || m === 'winter') return 'snow';
  if (m === 'fog' || m === 'mist') return 'fog';
  return 'sunny';
}

export const WeatherAtmosphere3D = ({
  weather = '',
  mood = 'bright_day',
  visualStyle = 'roblox_toy',
  localTime = 0,
  frame = 0,
  fps = 30
}) => {
  const effWeather = resolveWeatherPresetName(weather, mood);
  const preset = WEATHER_PRESETS[effWeather] || WEATHER_PRESETS.sunny;
  const styleKey = String(visualStyle || 'roblox_toy').trim().toLowerCase();
  const rim = STYLE_LIGHT_TWEAKS[styleKey] || STYLE_LIGHT_TWEAKS.roblox_toy;
  const t = Number(localTime) || (Number(frame) || 0) / Math.max(1, Number(fps) || 30);

  const rainDrops = useMemo(() => (
    Array.from({ length: 42 }, (_, i) => ({
      x: (deterministicHash(i, 1) - 0.5) * 6.8,
      z: (deterministicHash(i, 2) - 0.5) * 6.0 - 0.2,
      yOffset: deterministicHash(i, 3) * 6.2,
      speed: 8.5 + deterministicHash(i, 4) * 3.8,
      len: 0.28 + deterministicHash(i, 5) * 0.22
    }))
  ), []);

  const splashRings = useMemo(() => (
    Array.from({ length: 12 }, (_, i) => ({
      x: (deterministicHash(i, 11) - 0.5) * 4.8,
      z: (deterministicHash(i, 12) - 0.5) * 3.8,
      phase: deterministicHash(i, 13)
    }))
  ), []);

  const snowFlakes = useMemo(() => (
    Array.from({ length: 48 }, (_, i) => ({
      x: (deterministicHash(i, 21) - 0.5) * 7.2,
      z: (deterministicHash(i, 22) - 0.5) * 6.2 - 0.2,
      yOffset: deterministicHash(i, 23) * 6.0,
      speed: 0.85 + deterministicHash(i, 24) * 0.65,
      sway: 0.16 + deterministicHash(i, 25) * 0.28,
      r: 0.022 + deterministicHash(i, 26) * 0.022
    }))
  ), []);

  const stars = useMemo(() => (
    Array.from({ length: 28 }, (_, i) => ({
      x: (deterministicHash(i, 31) - 0.5) * 14.0,
      y: 2.6 + deterministicHash(i, 32) * 5.2,
      z: -6.5 - deterministicHash(i, 33) * 4.0,
      r: 0.028 + deterministicHash(i, 34) * 0.032,
      phase: deterministicHash(i, 35) * Math.PI * 2
    }))
  ), []);

  // Deterministic lightning pulse for storm
  const stormCycle = t % 4.6;
  const lightningFlash = effWeather === 'storm'
    ? (stormCycle > 1.8 && stormCycle < 1.94 ? 3.2 : (stormCycle > 2.0 && stormCycle < 2.10 ? 1.8 : 0))
    : 0;

  const lanternPulse = effWeather === 'night_lantern'
    ? 1.55 + Math.sin(t * 6.5) * 0.18 + Math.cos(t * 11.2) * 0.10
    : 0;

  return (
    <group>
      {preset.fogColor ? (
        <fog attach="fog" args={[preset.fogColor, preset.fogNear, preset.fogFar]} />
      ) : null}

      {/* Style-aware Ambient + Hemisphere Bounce + Key Shadow + Fill + Crisp Rim Lighting */}
      <ambientLight color={preset.ambientColor} intensity={preset.ambient * 0.36} />
      <hemisphereLight args={[preset.ambientColor, '#334155', preset.ambient * 0.35]} />
      <directionalLight
        position={preset.keyPos}
        color={preset.keyColor}
        intensity={preset.keyIntensity * 0.62 + lightningFlash}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0005}
        shadow-normalBias={0.04}
      />
      <directionalLight
        position={[-preset.keyPos[0] * 0.7, 2.8, 3.2]}
        color={preset.fillColor}
        intensity={preset.fillIntensity * 0.48}
      />
      <directionalLight
        position={rim.rimPos}
        color={rim.rimColor}
        intensity={rim.rimIntensity * 1.35}
      />

      {/* GOLDEN SUNSET HORIZON GLOW */}
      {effWeather === 'golden_sunset' ? (
        <mesh position={[0, 1.8, -7.8]}>
          <sphereGeometry args={[2.3, 24, 24]} />
          <meshBasicMaterial color="#FDBA74" transparent opacity={0.22} depthWrite={false} />
        </mesh>
      ) : null}

      {/* RAIN / STORM STREAKS + GROUND SPLASH RINGS */}
      {(effWeather === 'rain' || effWeather === 'storm') ? (
        <group>
          {rainDrops.map((d, i) => {
            const rawY = 5.6 - (((t * d.speed) + d.yOffset) % 5.9);
            const driftX = effWeather === 'storm' ? -0.65 * (5.6 - rawY) * 0.15 : -0.18 * (5.6 - rawY) * 0.10;
            return (
              <mesh
                key={`rn-${i}`}
                position={[d.x + driftX, rawY, d.z]}
                rotation={[0, 0, effWeather === 'storm' ? 0.22 : 0.10]}
              >
                <boxGeometry args={[0.014, effWeather === 'storm' ? d.len * 1.35 : d.len, 0.014]} />
                <meshBasicMaterial color={effWeather === 'storm' ? '#BFDBFE' : '#CBD5E1'} transparent opacity={0.62} />
              </mesh>
            );
          })}
          {splashRings.map((s, i) => {
            const u = (t * 2.2 + s.phase) % 1;
            const sc = 0.2 + u * 1.1;
            return (
              <mesh key={`sp-${i}`} position={[s.x, 0.02, s.z]} rotation={[-Math.PI / 2, 0, 0]} scale={[sc, sc, 1]}>
                <ringGeometry args={[0.08, 0.105, 16]} />
                <meshBasicMaterial color="#E0F2FE" transparent opacity={(1 - u) * 0.42} side={THREE.DoubleSide} depthWrite={false} />
              </mesh>
            );
          })}
          {lightningFlash > 0.5 ? (
            <mesh position={[0.4, 3.2, -5.8]}>
              <planeGeometry args={[12, 10]} />
              <meshBasicMaterial color="#DBEAFE" transparent opacity={0.28} depthWrite={false} />
            </mesh>
          ) : null}
        </group>
      ) : null}

      {/* SNOW FLAKES */}
      {effWeather === 'snow' ? (
        <group>
          {snowFlakes.map((s, i) => {
            const y = 5.4 - (((t * s.speed) + s.yOffset) % 5.6);
            const sx = s.x + Math.sin(t * 1.4 + i) * s.sway;
            return (
              <mesh key={`sn-${i}`} position={[sx, y, s.z]}>
                <sphereGeometry args={[s.r, 6, 6]} />
                <meshBasicMaterial color="#F8FAFC" transparent opacity={0.86} />
              </mesh>
            );
          })}
        </group>
      ) : null}

      {/* FOG MIST LAYERS */}
      {effWeather === 'fog' ? (
        <group>
          {[0, 1, 2].map((mi) => (
            <mesh
              key={`fg-${mi}`}
              position={[Math.sin(t * 0.3 + mi * 2) * 0.9, 0.55 + mi * 0.45, -2.4 - mi * 1.1]}
            >
              <planeGeometry args={[12, 2.2]} />
              <meshBasicMaterial color="#E2E8F0" transparent opacity={0.14 - mi * 0.02} depthWrite={false} />
            </mesh>
          ))}
        </group>
      ) : null}

      {/* NIGHT LANTERN WARM GLOW + STARS */}
      {effWeather === 'night_lantern' ? (
        <group>
          <pointLight position={[1.35, 1.45, 0.65]} color="#F59E0B" intensity={lanternPulse} distance={6.5} />
          <pointLight position={[-1.45, 1.15, -0.45]} color="#FBBF24" intensity={lanternPulse * 0.48} distance={5.0} />
          {stars.map((st, i) => (
            <mesh key={`st-${i}`} position={[st.x, st.y, st.z]}>
              <sphereGeometry args={[st.r, 6, 6]} />
              <meshBasicMaterial color="#FEF9C3" transparent opacity={0.48 + Math.sin(t * 2.2 + st.phase) * 0.32} />
            </mesh>
          ))}
        </group>
      ) : null}
    </group>
  );
};
