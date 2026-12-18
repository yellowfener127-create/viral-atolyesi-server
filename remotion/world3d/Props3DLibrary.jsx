import React, { useMemo } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { getBrickWallTexture, getScreenDisplayTexture } from './Textures3D.js';

function easeOutBack(x) {
  const t = Math.max(0, Math.min(1, x));
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

/**
 * Gemini veya kullanıcı tarafından üretilen JSON blok/geometri tariflerini gerçek 3D objeye dönüştürür.
 */
export const CustomBlueprintProp3D = ({ spec, position = [0, 1.8, 0], scale = 1, frame = 0, fps = 30 }) => {
  if (!spec || !Array.isArray(spec.parts) || !spec.parts.length) return null;
  const t = Math.max(0, Number(frame) || 0) / Math.max(1, Number(fps) || 30);
  const pop = easeOutBack(Math.min(1, t / 0.45));
  const bob = spec.floatBob !== false ? Math.sin(t * 2.4) * 0.08 : 0;
  const rotY = Number(spec.spinSpeed || 0) * t;
  const finalScale = scale * (Number(spec.scale) || 1) * (0.4 + 0.6 * pop);

  return (
    <group position={[position[0], position[1] + bob, position[2]]} rotation={[0, rotY, 0]} scale={finalScale}>
      {spec.parts.map((part, idx) => {
        const s = part.size || [0.4, 0.4, 0.4];
        const anim = part.anim || 'none';
        let pRot = [...(part.rot || [0, 0, 0])];
        let pPos = [...(part.pos || [0, 0, 0])];
        let pScale = 1;
        if (anim === 'spin') pRot[1] += t * 2.2;
        else if (anim === 'bob') pPos[1] += Math.sin(t * 3.2 + idx) * 0.07;
        else if (anim === 'pulse') pScale = 1 + Math.sin(t * 5 + idx) * 0.08;
        else if (anim === 'swing') pRot[2] += Math.sin(t * 3.5 + idx) * 0.2;

        return (
          <mesh key={idx} position={pPos} rotation={pRot} scale={pScale} castShadow receiveShadow>
            {part.shape === 'sphere' ? (
              <sphereGeometry args={[s[0] * 0.5, 18, 16]} />
            ) : part.shape === 'cylinder' ? (
              <cylinderGeometry args={[s[0] * 0.5, s[0] * 0.5, s[1], 16]} />
            ) : part.shape === 'capsule' ? (
              <capsuleGeometry args={[s[0] * 0.45, Math.max(0.05, s[1] - s[0] * 0.9), 8, 14]} />
            ) : part.shape === 'cone' ? (
              <coneGeometry args={[s[0] * 0.5, s[1], 14]} />
            ) : part.shape === 'torus' ? (
              <torusGeometry args={[s[0] * 0.42, Math.max(0.03, s[1] * 0.14), 10, 24]} />
            ) : (
              <boxGeometry args={[s[0], s[1], s[2]]} />
            )}
            <meshStandardMaterial
              color={part.color || '#38BDF8'}
              roughness={part.roughness != null ? part.roughness : 0.4}
              metalness={part.metalness != null ? part.metalness : 0.15}
              emissive={part.emissive || '#000000'}
              emissiveIntensity={part.emissiveIntensity || 0}
              transparent={(part.opacity || 1) < 1}
              opacity={part.opacity != null ? part.opacity : 1}
            />
          </mesh>
        );
      })}
    </group>
  );
};

/**
 * 15 El Yapımı, PBR Materyalli ve Animasyonlu 3D Sahne Propu.
 */
export const HeroProp3D = ({
  propId = 'lightbulb_glow',
  customSpec = null,
  label = 'INSIGHT',
  subtitle = '',
  accentColor = '#FACC15',
  position = [0, 1.85, 0],
  scale = 1,
  frame = 0,
  fps = 30
}) => {
  if (propId === 'custom' && customSpec) {
    return <CustomBlueprintProp3D spec={customSpec} position={position} scale={scale} frame={frame} fps={fps} />;
  }

  const t = Math.max(0, Number(frame) || 0) / Math.max(1, Number(fps) || 30);
  const pop = easeOutBack(Math.min(1, t / 0.4));
  const bob = Math.sin(t * 2.5) * 0.06;
  const sc = scale * (0.45 + 0.55 * pop);

  const brickTex = useMemo(() => (propId === 'defense_brick_wall' ? getBrickWallTexture('#DC2626', '#E2E8F0', 2, 1) : null), [propId]);
  const phoneTex = useMemo(() => {
    if (propId !== 'smartphone_alert') return null;
    return getScreenDisplayTexture({
      badge: 'ALERT',
      title: label || '+$5,000,000',
      subtitle: subtitle || '7:00 AM · BANK DEPOSIT',
      bgColor: '#0B1120',
      accentColor
    });
  }, [propId, label, subtitle, accentColor]);

  const cityTowerTex = useMemo(() => (propId === 'lightning_rod_tower' ? getBrickWallTexture('#334155', '#60A5FA', 2, 4) : null), [propId]);
  const roundedShieldGeo = useMemo(() => (propId === 'shield_metallic' ? new RoundedBoxGeometry(0.92, 1.08, 0.16, 4, 0.12) : null), [propId]);

  if (propId === 'defense_brick_wall') {
    const bricksBuilt = Math.min(9, Math.floor(t * 5.2) + 2);
    const brickSlots = [
      [-0.52, -0.32, 0], [0, -0.32, 0], [0.52, -0.32, 0],
      [-0.28, -0.02, 0], [0.28, -0.02, 0], [-0.55, 0.28, 0],
      [0, 0.28, 0], [0.55, 0.28, 0], [0, 0.58, 0]
    ];
    return (
      <group position={[position[0], position[1], position[2]]} scale={sc}>
        {brickSlots.slice(0, bricksBuilt).map((bp, i) => {
          const age = Math.max(0, t * 5.2 + 2 - i);
          const dropY = age < 1 ? (1 - easeOutBack(age)) * 0.45 : 0;
          return (
            <mesh key={i} position={[bp[0], bp[1] + dropY, bp[2]]} castShadow receiveShadow>
              <boxGeometry args={[0.48, 0.26, 0.34]} />
              <meshStandardMaterial map={brickTex} color="#EF4444" roughness={0.62} />
            </mesh>
          );
        })}
        <pointLight position={[0, 0.2, 0.6]} color="#EF4444" intensity={0.9} distance={2.5} />
      </group>
    );
  }

  if (propId === 'glowing_brain') {
    const pulse = 1 + Math.sin(t * 5.5) * 0.045;
    const lobes = [
      [-0.22, 0.08, 0.06, 0.30], [0.22, 0.08, 0.06, 0.30],
      [-0.18, -0.04, -0.14, 0.26], [0.18, -0.04, -0.14, 0.26],
      [-0.15, 0.20, -0.04, 0.24], [0.15, 0.20, -0.04, 0.24],
      [0, 0.14, 0.14, 0.25]
    ];
    return (
      <group position={[position[0], position[1] + bob, position[2]]} rotation={[0.15, t * 0.55, 0]} scale={sc * pulse}>
        {lobes.map((l, i) => (
          <mesh key={i} position={[l[0], l[1], l[2]]} castShadow>
            <sphereGeometry args={[l[3], 18, 16]} />
            <meshStandardMaterial color="#EC4899" roughness={0.35} emissive="#BE185D" emissiveIntensity={0.45} />
          </mesh>
        ))}
        {/* Parlayan sinaps noktaları */}
        {[[0, 0.34, 0.22], [-0.34, 0.14, 0.15], [0.34, 0.14, 0.15], [0.12, -0.06, 0.30]].map((np, i) => (
          <mesh key={i} position={np}>
            <sphereGeometry args={[0.055, 10, 10]} />
            <meshStandardMaterial color="#FACC15" emissive="#FACC15" emissiveIntensity={2.2} />
          </mesh>
        ))}
        <pointLight position={[0, 0.1, 0.4]} color="#F472B6" intensity={1.8} distance={3.2} />
      </group>
    );
  }

  if (propId === 'shield_metallic') {
    return (
      <group position={[position[0], position[1] + bob, position[2]]} rotation={[0, Math.sin(t * 1.4) * 0.24, 0]} scale={sc}>
        <mesh geometry={roundedShieldGeo} castShadow>
          <meshStandardMaterial color="#1D4ED8" roughness={0.22} metalness={0.78} />
        </mesh>
        <mesh position={[0, 0.05, 0.095]} castShadow>
          <torusGeometry args={[0.25, 0.045, 12, 24]} />
          <meshStandardMaterial color="#FACC15" roughness={0.2} metalness={0.85} emissive="#CA8A04" emissiveIntensity={0.35} />
        </mesh>
        <mesh position={[0, 0.05, 0.105]}>
          <sphereGeometry args={[0.10, 14, 14]} />
          <meshStandardMaterial color="#FACC15" metalness={0.85} roughness={0.18} />
        </mesh>
      </group>
    );
  }

  if (propId === 'lightbulb_glow') {
    const glow = 1.6 + Math.sin(t * 6) * 0.45;
    return (
      <group position={[position[0], position[1] + bob, position[2]]} rotation={[0, t * 0.45, 0]} scale={sc}>
        <mesh position={[0, 0.16, 0]} castShadow>
          <sphereGeometry args={[0.36, 22, 20]} />
          <meshStandardMaterial color="#FEF08A" emissive="#FACC15" emissiveIntensity={glow} roughness={0.18} />
        </mesh>
        <mesh position={[0, -0.22, 0]} castShadow>
          <cylinderGeometry args={[0.16, 0.14, 0.24, 16]} />
          <meshStandardMaterial color="#94A3B8" metalness={0.82} roughness={0.25} />
        </mesh>
        <mesh position={[0, -0.36, 0]}>
          <cylinderGeometry args={[0.10, 0.06, 0.08, 14]} />
          <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.3} />
        </mesh>
        <pointLight position={[0, 0.18, 0.25]} color="#FDE047" intensity={2.4} distance={4.5} />
      </group>
    );
  }

  if (propId === 'smartphone_alert') {
    return (
      <group position={[position[0], position[1] + bob, position[2]]} rotation={[-0.08, Math.sin(t * 1.6) * 0.22, 0]} scale={sc}>
        <mesh castShadow>
          <boxGeometry args={[0.68, 1.24, 0.08]} />
          <meshStandardMaterial color="#0F172A" metalness={0.78} roughness={0.22} />
        </mesh>
        <mesh position={[0, 0, 0.045]}>
          <planeGeometry args={[0.60, 1.08]} />
          <meshBasicMaterial map={phoneTex} />
        </mesh>
        <pointLight position={[0, 0.1, 0.45]} color={accentColor} intensity={1.4} distance={3} />
      </group>
    );
  }

  if (propId === 'clock_floating') {
    const handRot = -t * 2.2;
    return (
      <group position={[position[0], position[1] + bob, position[2]]} rotation={[0, Math.sin(t * 1.2) * 0.18, 0]} scale={sc}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.48, 0.48, 0.14, 28]} />
          <meshStandardMaterial color="#FACC15" metalness={0.72} roughness={0.25} />
        </mesh>
        <mesh position={[0, 0, 0.075]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.40, 0.40, 0.02, 24]} />
          <meshStandardMaterial color="#F8FAFC" roughness={0.35} />
        </mesh>
        <group position={[0, 0, 0.095]} rotation={[0, 0, handRot]}>
          <mesh position={[0, 0.13, 0]}>
            <boxGeometry args={[0.032, 0.26, 0.02]} />
            <meshStandardMaterial color="#EF4444" roughness={0.4} />
          </mesh>
        </group>
        <mesh position={[0, 0, 0.10]} rotation={[0, 0, handRot * 0.25]}>
          <boxGeometry args={[0.045, 0.18, 0.025]} />
          <meshStandardMaterial color="#0F172A" />
        </mesh>
      </group>
    );
  }

  if (propId === 'coffee_cup_steam') {
    return (
      <group position={[position[0], position[1] + bob * 0.5, position[2]]} rotation={[0.15, t * 0.3, 0]} scale={sc}>
        <mesh position={[0, -0.34, 0]} castShadow>
          <cylinderGeometry args={[0.48, 0.32, 0.06, 24]} />
          <meshStandardMaterial color="#F8FAFC" roughness={0.28} />
        </mesh>
        <mesh position={[0, 0, 0]} castShadow>
          <cylinderGeometry args={[0.34, 0.25, 0.58, 22]} />
          <meshStandardMaterial color="#FFFFFF" roughness={0.24} />
        </mesh>
        <mesh position={[0, 0.26, 0]}>
          <cylinderGeometry args={[0.30, 0.30, 0.04, 22]} />
          <meshStandardMaterial color="#451A03" roughness={0.18} />
        </mesh>
        <mesh position={[0.34, 0.02, 0]} rotation={[0, 0, -Math.PI / 2]}>
          <torusGeometry args={[0.15, 0.038, 10, 18, Math.PI]} />
          <meshStandardMaterial color="#FFFFFF" roughness={0.25} />
        </mesh>
        {/* Buhar halkaları */}
        {[0, 1, 2].map((i) => {
          const sy = 0.42 + ((t * 0.45 + i * 0.33) % 1) * 0.55;
          const op = Math.max(0.05, 0.55 * (1 - ((t * 0.45 + i * 0.33) % 1)));
          return (
            <mesh key={i} position={[Math.sin(t * 2 + i) * 0.08, sy, 0]}>
              <sphereGeometry args={[0.09 + i * 0.02, 10, 10]} />
              <meshStandardMaterial color="#F8FAFC" transparent opacity={op} roughness={1} />
            </mesh>
          );
        })}
      </group>
    );
  }

  if (propId === 'cash_stack_3d') {
    return (
      <group position={[position[0], position[1] + bob, position[2]]} rotation={[0.25, t * 0.65, 0]} scale={sc}>
        {[0, 1, 2].map((i) => (
          <group key={i} position={[i * 0.04 - 0.04, i * 0.14 - 0.14, 0]} rotation={[0, i * 0.18, 0]}>
            <mesh castShadow>
              <boxGeometry args={[0.78, 0.11, 0.38]} />
              <meshStandardMaterial color="#16A34A" roughness={0.55} />
            </mesh>
            <mesh>
              <boxGeometry args={[0.22, 0.115, 0.40]} />
              <meshStandardMaterial color="#FACC15" roughness={0.35} metalness={0.25} />
            </mesh>
          </group>
        ))}
      </group>
    );
  }

  if (propId === 'lightning_rod_tower') {
    const spark = Math.abs(Math.sin(t * 14));
    return (
      <group position={[position[0], position[1], position[2]]} scale={sc}>
        <mesh position={[0, -0.35, 0]} castShadow>
          <boxGeometry args={[0.68, 1.3, 0.68]} />
          <meshStandardMaterial map={cityTowerTex} color="#475569" emissive="#1E3A8A" emissiveIntensity={0.25} roughness={0.35} metalness={0.45} />
        </mesh>
        <mesh position={[0, 0.48, 0]} castShadow>
          <cylinderGeometry args={[0.04, 0.12, 0.55, 12]} />
          <meshStandardMaterial color="#94A3B8" metalness={0.85} roughness={0.2} />
        </mesh>
        <mesh position={[0, 0.80, 0]}>
          <sphereGeometry args={[0.09, 12, 12]} />
          <meshStandardMaterial color="#BAE6FD" emissive="#38BDF8" emissiveIntensity={1.5 + spark * 2.5} />
        </mesh>
        <pointLight position={[0, 0.82, 0.1]} color="#7DD3FC" intensity={1.2 + spark * 2.2} distance={3.5} />
      </group>
    );
  }

  if (propId === 'scale_balance_3d') {
    const tilt = Math.sin(t * 2.2) * 0.22;
    return (
      <group position={[position[0], position[1], position[2]]} scale={sc}>
        <mesh position={[0, -0.45, 0]} castShadow>
          <cylinderGeometry args={[0.28, 0.34, 0.12, 20]} />
          <meshStandardMaterial color="#334155" metalness={0.65} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0, 0]} castShadow>
          <cylinderGeometry args={[0.055, 0.065, 0.9, 14]} />
          <meshStandardMaterial color="#FACC15" metalness={0.82} roughness={0.22} />
        </mesh>
        <group position={[0, 0.42, 0]} rotation={[0, 0, tilt]}>
          <mesh castShadow>
            <boxGeometry args={[1.1, 0.055, 0.055]} />
            <meshStandardMaterial color="#FACC15" metalness={0.82} roughness={0.22} />
          </mesh>
          <mesh position={[-0.48, -0.28, 0]} castShadow>
            <cylinderGeometry args={[0.22, 0.14, 0.10, 16]} />
            <meshStandardMaterial color="#38BDF8" roughness={0.3} metalness={0.4} />
          </mesh>
          <mesh position={[0.48, -0.28, 0]} castShadow>
            <cylinderGeometry args={[0.22, 0.14, 0.10, 16]} />
            <meshStandardMaterial color="#F43F5E" roughness={0.3} metalness={0.4} />
          </mesh>
        </group>
      </group>
    );
  }

  if (propId === 'megaphone_3d') {
    return (
      <group position={[position[0], position[1] + bob, position[2]]} rotation={[0, 0.25 + Math.sin(t * 2) * 0.15, 0.12]} scale={sc}>
        <mesh rotation={[0, 0, -Math.PI / 2]} castShadow>
          <coneGeometry args={[0.38, 0.85, 20]} />
          <meshStandardMaterial color="#EF4444" roughness={0.32} />
        </mesh>
        <mesh position={[-0.18, -0.26, 0]} rotation={[0, 0, -0.2]} castShadow>
          <boxGeometry args={[0.12, 0.34, 0.10]} />
          <meshStandardMaterial color="#1E293B" roughness={0.5} />
        </mesh>
        {[0, 1].map((i) => {
          const rProg = ((t * 1.1 + i * 0.5) % 1);
          return (
            <mesh key={i} position={[0.52 + rProg * 0.45, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
              <torusGeometry args={[0.24 + rProg * 0.26, 0.025, 8, 22]} />
              <meshStandardMaterial color="#FACC15" emissive="#FACC15" emissiveIntensity={1.2} transparent opacity={1 - rProg} />
            </mesh>
          );
        })}
      </group>
    );
  }

  if (propId === 'heart_pulsing_3d') {
    const beat = 1 + Math.pow(Math.max(0, Math.sin(t * 6.5)), 4) * 0.16;
    return (
      <group position={[position[0], position[1] + bob, position[2]]} rotation={[0, t * 0.5, 0]} scale={sc * beat}>
        <mesh position={[-0.16, 0.12, 0]} castShadow>
          <sphereGeometry args={[0.25, 16, 16]} />
          <meshStandardMaterial color="#E11D48" roughness={0.28} emissive="#9F1239" emissiveIntensity={0.45} />
        </mesh>
        <mesh position={[0.16, 0.12, 0]} castShadow>
          <sphereGeometry args={[0.25, 16, 16]} />
          <meshStandardMaterial color="#E11D48" roughness={0.28} emissive="#9F1239" emissiveIntensity={0.45} />
        </mesh>
        <mesh position={[0, -0.14, 0]} rotation={[Math.PI, 0, 0]} castShadow>
          <coneGeometry args={[0.36, 0.52, 16]} />
          <meshStandardMaterial color="#E11D48" roughness={0.28} emissive="#9F1239" emissiveIntensity={0.45} />
        </mesh>
      </group>
    );
  }

  if (propId === 'whale_3d') {
    return (
      <group position={[position[0], position[1] + bob, position[2]]} rotation={[0, Math.sin(t * 0.9) * 0.25, 0]} scale={sc}>
        <mesh scale={[1.55, 0.85, 0.9]} castShadow>
          <sphereGeometry args={[0.42, 18, 16]} />
          <meshStandardMaterial color="#0284C7" roughness={0.35} />
        </mesh>
        <mesh position={[0, -0.16, 0]} scale={[1.35, 0.45, 0.78]}>
          <sphereGeometry args={[0.38, 14, 12]} />
          <meshStandardMaterial color="#E0F2FE" roughness={0.45} />
        </mesh>
        <mesh position={[-0.78, 0.08 + Math.sin(t * 4) * 0.08, 0]} rotation={[0, 0, 0.4]} castShadow>
          <boxGeometry args={[0.35, 0.06, 0.52]} />
          <meshStandardMaterial color="#0369A1" roughness={0.35} />
        </mesh>
      </group>
    );
  }

  if (propId === 'trophy_gold_3d') {
    return (
      <group position={[position[0], position[1] + bob, position[2]]} rotation={[0, t * 0.8, 0]} scale={sc}>
        <mesh position={[0, -0.38, 0]} castShadow>
          <boxGeometry args={[0.42, 0.16, 0.42]} />
          <meshStandardMaterial color="#1E293B" roughness={0.45} />
        </mesh>
        <mesh position={[0, -0.16, 0]} castShadow>
          <cylinderGeometry args={[0.08, 0.14, 0.28, 14]} />
          <meshStandardMaterial color="#FACC15" metalness={0.88} roughness={0.18} />
        </mesh>
        <mesh position={[0, 0.20, 0]} castShadow>
          <cylinderGeometry args={[0.32, 0.16, 0.46, 18]} />
          <meshStandardMaterial color="#FACC15" metalness={0.9} roughness={0.16} emissive="#CA8A04" emissiveIntensity={0.25} />
        </mesh>
      </group>
    );
  }

  // rocket_3d (varsayılan son built-in)
  return (
    <group position={[position[0], position[1] + bob * 1.4, position[2]]} rotation={[0, t * 0.7, -0.12]} scale={sc}>
      <mesh castShadow>
        <capsuleGeometry args={[0.20, 0.52, 8, 16]} />
        <meshStandardMaterial color="#F8FAFC" roughness={0.25} metalness={0.25} />
      </mesh>
      <mesh position={[0, 0.42, 0]} castShadow>
        <coneGeometry args={[0.21, 0.34, 16]} />
        <meshStandardMaterial color="#EF4444" roughness={0.32} />
      </mesh>
      <mesh position={[0, 0.08, 0.19]}>
        <sphereGeometry args={[0.09, 12, 12]} />
        <meshStandardMaterial color="#38BDF8" emissive="#0284C7" emissiveIntensity={0.8} roughness={0.15} />
      </mesh>
      <mesh position={[0, -0.52, 0]} scale={[1, 1 + Math.sin(t * 24) * 0.18, 1]}>
        <coneGeometry args={[0.14, 0.38, 12]} />
        <meshStandardMaterial color="#F97316" emissive="#FACC15" emissiveIntensity={2.2} />
      </mesh>
    </group>
  );
};
