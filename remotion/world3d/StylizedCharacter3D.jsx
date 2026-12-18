import React, { useMemo } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { ACCOUNT_MASCOTS } from '../Studio25DKit.jsx';
import { getScreenDisplayTexture } from './Textures3D.js';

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

/**
 * 3D Stilize Semi-Realistik Karakter Rig'i (Hafif yuvarlatılmış heykelsi Roblox/Pixar-lite hibrit).
 * Ayak tabanı y = 0 hizasındadır (~2.15 birim boy). Tüm hareketler `frame` ve `fps` üzerinden deterministiktir.
 */
export const StylizedCharacter3D = ({
  accountKey = 'SIGNAL',
  isHost = true,
  character = null,
  position = [0, 0, 0],
  rotationY = 0,
  headTurnY = 0,
  scale = 1,
  frame = 0,
  fps = 30,
  pose = 'neutral',
  expression = 'neutral',
  talking = false,
  walk = false,
  phoneText = 'ALERT +$5M'
}) => {
  const baseSpec = isHost
    ? (ACCOUNT_MASCOTS[String(accountKey || 'EPOCH').toUpperCase()] || ACCOUNT_MASCOTS.EPOCH)
    : NEUTRAL_GUEST_CHAR;
  const spec = character ? { ...baseSpec, ...character } : baseSpec;

  const t = Math.max(0, Number(frame) || 0) / Math.max(1, Number(fps) || 30);
  const breath = Math.sin(t * 2.8) * 0.015;
  const headIdle = Math.sin(t * 1.9) * 0.03;

  // Deterministik göz kırpma (her ~3.6 saniyede kısa kırpma; mutlu ifadede göz kısma yapma)
  const blinkMod = ((Number(frame) || 0) % 108);
  const isBlinking = blinkMod >= 104;
  const eyeScaleY = isBlinking ? 0.08 : (expression === 'shocked' ? 1.15 : 1.0);

  // Konuşma çene/ağız animasyonu
  const talkOpen = talking ? (0.35 + Math.abs(Math.sin(t * 18)) * 0.75) : (expression === 'shocked' ? 0.85 : 0.12);

  // Yürüme döngüsü
  const walkSwing = walk ? Math.sin(t * 9.5) * 0.48 : 0;
  const walkLift = walk ? Math.abs(Math.cos(t * 9.5)) * 0.04 : 0;

  // Poz açılarını belirle [shoulderX, shoulderZ, elbowX]
  let lArmRot = [walkSwing * 0.7, 0.12, -0.18];
  let rArmRot = [-walkSwing * 0.7, -0.12, -0.18];
  let bodyTiltX = 0;

  if (pose === 'explain') {
    lArmRot = [-0.65 + Math.sin(t * 4) * 0.14, 0.35, -0.65];
    rArmRot = [-0.75 + Math.cos(t * 4.5) * 0.16, -0.35, -0.75];
  } else if (pose === 'point_up') {
    lArmRot = [0.1, 0.14, -0.2];
    rArmRot = [-2.35 + Math.sin(t * 5) * 0.06, -0.22, -0.25];
  } else if (pose === 'shock') {
    lArmRot = [-1.45, 0.48, -1.35];
    rArmRot = [-1.45, -0.48, -1.35];
    bodyTiltX = -0.06;
  } else if (pose === 'defensive') {
    lArmRot = [-0.95, -0.55, -1.15];
    rArmRot = [-0.95, 0.55, -1.15];
  } else if (pose === 'thinking') {
    lArmRot = [0.08, 0.14, -0.2];
    rArmRot = [-1.55, 0.18, -1.35];
  } else if (pose === 'wave') {
    lArmRot = [0.08, 0.14, -0.2];
    rArmRot = [-2.15, -0.35 + Math.sin(t * 8) * 0.25, -0.65];
  } else if (pose === 'hold_phone') {
    lArmRot = [0.08, 0.16, -0.22];
    rArmRot = [-1.18, -0.22, -0.78];
  }

  // Paylaşılan geometriler (performans için memoize)
  const geo = useMemo(() => ({
    head: getSharedRoundedBox(0.56, 0.52, 0.48, 0.14, 5),
    torso: getSharedRoundedBox(0.52, 0.64, 0.30, 0.09, 4),
    lapel: getSharedRoundedBox(0.16, 0.60, 0.315, 0.04, 3),
    pelvis: getSharedRoundedBox(0.48, 0.18, 0.28, 0.06, 3),
    shoe: getSharedRoundedBox(0.19, 0.13, 0.29, 0.05, 3),
    sole: getSharedRoundedBox(0.20, 0.045, 0.31, 0.02, 2),
    hairTop: getSharedRoundedBox(0.60, 0.20, 0.52, 0.08, 4),
    hairBack: getSharedRoundedBox(0.58, 0.34, 0.20, 0.07, 4),
    glassesLens: getSharedRoundedBox(0.16, 0.14, 0.04, 0.03, 2)
  }), []);

  const phoneTex = useMemo(() => {
    if (pose !== 'hold_phone') return null;
    return getScreenDisplayTexture({
      badge: 'BREAKING',
      title: phoneText || 'ALERT!',
      subtitle: 'Tap to inspect',
      bgColor: '#0B1120',
      accentColor: '#38BDF8'
    });
  }, [pose, phoneText]);

  const skinColor = spec.skinColor || '#F3CFB6';
  const hairColor = spec.hairColor || '#2B1F1B';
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

  const eyeBrowRotL = expression === 'angry' ? -0.22 : (expression === 'worried' || expression === 'curious' ? 0.18 : 0.04);
  const eyeBrowRotR = -eyeBrowRotL;

  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
      {/* Zemin Temas Gölge Halkası (gerçek directional shadow'a ek yumuşak AO) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, 0]} receiveShadow>
        <circleGeometry args={[0.38, 24]} />
        <meshBasicMaterial color="#090D16" transparent opacity={0.28} />
      </mesh>

      {/* Ana İskelet Grubu (nefes/yürüyüş hafif kalkışı) */}
      <group position={[0, walkLift, 0]}>
        {/* SOL BACAK & AYAKKABI (kalça y = 0.72) */}
        <group position={[-0.135, 0.72, 0]} rotation={[walkSwing, 0, 0]}>
          <mesh position={[0, -0.31, 0]} castShadow receiveShadow>
            <capsuleGeometry args={[0.085, 0.42, 6, 12]} />
            <meshStandardMaterial color={bottomColor} roughness={0.72} metalness={0.05} />
          </mesh>
          <group position={[0, -0.63, 0.04]}>
            <mesh geometry={geo.shoe} position={[0, 0.02, 0]} castShadow receiveShadow>
              <meshStandardMaterial color={shoeColor} roughness={0.45} metalness={0.08} />
            </mesh>
            <mesh geometry={geo.sole} position={[0, -0.05, 0]} castShadow receiveShadow>
              <meshStandardMaterial color="#FFFFFF" roughness={0.6} />
            </mesh>
          </group>
        </group>

        {/* SAĞ BACAK & AYAKKABI */}
        <group position={[0.135, 0.72, 0]} rotation={[-walkSwing, 0, 0]}>
          <mesh position={[0, -0.31, 0]} castShadow receiveShadow>
            <capsuleGeometry args={[0.085, 0.42, 6, 12]} />
            <meshStandardMaterial color={bottomColor} roughness={0.72} metalness={0.05} />
          </mesh>
          <group position={[0, -0.63, 0.04]}>
            <mesh geometry={geo.shoe} position={[0, 0.02, 0]} castShadow receiveShadow>
              <meshStandardMaterial color={shoeColor} roughness={0.45} metalness={0.08} />
            </mesh>
            <mesh geometry={geo.sole} position={[0, -0.05, 0]} castShadow receiveShadow>
              <meshStandardMaterial color="#FFFFFF" roughness={0.6} />
            </mesh>
          </group>
        </group>

        {/* BEL / KEMER HALKASI */}
        <mesh geometry={geo.pelvis} position={[0, 0.75, 0]} castShadow receiveShadow>
          <meshStandardMaterial color="#1E293B" roughness={0.65} />
        </mesh>

        {/* ÜST GÖVDE & KOLLAR & KAFA */}
        <group position={[0, 0.78 + breath, 0]} rotation={[bodyTiltX, 0, 0]}>
          {/* Ana Gövde */}
          <mesh geometry={geo.torso} position={[0, 0.30, 0]} castShadow receiveShadow>
            <meshStandardMaterial color={topColor} roughness={0.58} metalness={0.06} />
          </mesh>

          {/* İç Tişört / Ceket / Hoodie / Kravat Detayı */}
          {outfit === 'jacket' || outfit === 'suit' || outfit === 'cardigan' ? (
            <group position={[0, 0.30, 0.13]}>
              <mesh position={[0, 0.01, 0.01]} castShadow>
                <boxGeometry args={[0.20, 0.56, 0.05]} />
                <meshStandardMaterial color={innerColor} roughness={0.65} />
              </mesh>
              <mesh geometry={geo.lapel} position={[-0.17, 0.0, -0.12]} castShadow>
                <meshStandardMaterial color={topColor} roughness={0.52} />
              </mesh>
              <mesh geometry={geo.lapel} position={[0.17, 0.0, -0.12]} castShadow>
                <meshStandardMaterial color={topColor} roughness={0.52} />
              </mesh>
              {outfit === 'suit' ? (
                <mesh position={[0, -0.02, 0.04]} castShadow>
                  <boxGeometry args={[0.065, 0.36, 0.025]} />
                  <meshStandardMaterial color={accentColor} roughness={0.35} metalness={0.18} />
                </mesh>
              ) : null}
            </group>
          ) : (
            /* Hoodie ön cep + kapüşon yakası */
            <group>
              <mesh position={[0, 0.14, 0.145]} castShadow>
                <boxGeometry args={[0.30, 0.17, 0.04]} />
                <meshStandardMaterial color={topColor} roughness={0.68} />
              </mesh>
              <mesh position={[0, 0.60, -0.05]} rotation={[0.22, 0, 0]} castShadow>
                <torusGeometry args={[0.15, 0.055, 10, 20]} />
                <meshStandardMaterial color={topColor} roughness={0.68} />
              </mesh>
              <mesh position={[-0.06, 0.44, 0.155]}>
                <cylinderGeometry args={[0.012, 0.012, 0.18, 8]} />
                <meshStandardMaterial color={innerColor} roughness={0.5} />
              </mesh>
              <mesh position={[0.06, 0.44, 0.155]}>
                <cylinderGeometry args={[0.012, 0.012, 0.18, 8]} />
                <meshStandardMaterial color={innerColor} roughness={0.5} />
              </mesh>
            </group>
          )}

          {/* SOL EKLEMLİ KOL */}
          <group position={[-0.33, 0.52, 0]} rotation={lArmRot}>
            <mesh castShadow>
              <sphereGeometry args={[0.085, 12, 12]} />
              <meshStandardMaterial color={topColor} roughness={0.58} />
            </mesh>
            <mesh position={[0, -0.14, 0]} castShadow>
              <capsuleGeometry args={[0.068, 0.18, 6, 10]} />
              <meshStandardMaterial color={topColor} roughness={0.58} />
            </mesh>
            <group position={[0, -0.26, 0]} rotation={[lArmRot[2], 0, 0]}>
              <mesh position={[0, -0.12, 0]} castShadow>
                <capsuleGeometry args={[0.058, 0.16, 6, 10]} />
                <meshStandardMaterial color={topColor} roughness={0.58} />
              </mesh>
              <mesh position={[0, -0.25, 0]} castShadow>
                <sphereGeometry args={[0.068, 12, 12]} />
                <meshStandardMaterial color={skinColor} roughness={0.55} />
              </mesh>
            </group>
          </group>

          {/* SAĞ EKLEMLİ KOL */}
          <group position={[0.33, 0.52, 0]} rotation={[rArmRot[0], 0, rArmRot[1]]}>
            <mesh castShadow>
              <sphereGeometry args={[0.085, 12, 12]} />
              <meshStandardMaterial color={topColor} roughness={0.58} />
            </mesh>
            <mesh position={[0, -0.14, 0]} castShadow>
              <capsuleGeometry args={[0.068, 0.18, 6, 10]} />
              <meshStandardMaterial color={topColor} roughness={0.58} />
            </mesh>
            <group position={[0, -0.26, 0]} rotation={[rArmRot[2], 0, 0]}>
              <mesh position={[0, -0.12, 0]} castShadow>
                <capsuleGeometry args={[0.058, 0.16, 6, 10]} />
                <meshStandardMaterial color={topColor} roughness={0.58} />
              </mesh>
              <mesh position={[0, -0.25, 0]} castShadow>
                <sphereGeometry args={[0.068, 12, 12]} />
                <meshStandardMaterial color={skinColor} roughness={0.55} />
              </mesh>
            </group>
          </group>

          {/* ELDE TUTULAN 3D TELEFON (hold_phone pozu — ekran kameraya hafif açılı dönük) */}
          {pose === 'hold_phone' ? (
            <group position={[0.42, 0.48, 0.36]} rotation={[-0.18, -0.35, 0.08]}>
              <mesh castShadow>
                <boxGeometry args={[0.25, 0.44, 0.032]} />
                <meshStandardMaterial color="#0F172A" roughness={0.25} metalness={0.75} />
              </mesh>
              <mesh position={[0, 0, 0.018]}>
                <planeGeometry args={[0.22, 0.38]} />
                <meshBasicMaterial map={phoneTex} />
              </mesh>
              <pointLight position={[0, 0.04, 0.22]} color="#38BDF8" intensity={1.1} distance={2.0} />
            </group>
          ) : null}

          {/* BOYUN & HEYKELSİ 3D KAFA */}
          <mesh position={[0, 0.66, 0]} castShadow>
            <cylinderGeometry args={[0.095, 0.11, 0.14, 14]} />
            <meshStandardMaterial color={skinColor} roughness={0.55} />
          </mesh>

          <group position={[0, 0.94 + breath * 0.5, 0]} rotation={[0, headTurnY + headIdle, 0]}>
            {/* Yumuşak Köşeli Kafa */}
            <mesh geometry={geo.head} castShadow receiveShadow>
              <meshStandardMaterial color={skinColor} roughness={0.52} metalness={0.02} />
            </mesh>

            {/* Kulaklar */}
            <mesh position={[-0.29, -0.02, 0]} scale={[0.6, 1.0, 0.7]} castShadow>
              <sphereGeometry args={[0.065, 10, 10]} />
              <meshStandardMaterial color={skinColor} roughness={0.55} />
            </mesh>
            <mesh position={[0.29, -0.02, 0]} scale={[0.6, 1.0, 0.7]} castShadow>
              <sphereGeometry args={[0.065, 10, 10]} />
              <meshStandardMaterial color={skinColor} roughness={0.55} />
            </mesh>

            {/* Tatlı 3D Burun + Yanak Allığı */}
            <mesh position={[0, -0.035, 0.245]}>
              <sphereGeometry args={[0.032, 10, 10]} />
              <meshStandardMaterial color={skinColor} roughness={0.48} />
            </mesh>
            <mesh position={[-0.14, -0.075, 0.228]} scale={[1.2, 0.65, 0.3]}>
              <sphereGeometry args={[0.042, 10, 10]} />
              <meshStandardMaterial color="#F43F5E" transparent opacity={0.32} roughness={0.8} />
            </mesh>
            <mesh position={[0.14, -0.075, 0.228]} scale={[1.2, 0.65, 0.3]}>
              <sphereGeometry args={[0.042, 10, 10]} />
              <meshStandardMaterial color="#F43F5E" transparent opacity={0.32} roughness={0.8} />
            </mesh>

            {/* BÜYÜK PARLAK YARI-GERÇEKÇİ GÖZLER + YANSIMA IŞIKLARI */}
            <group position={[-0.105, 0.045, 0.225]} scale={[1, eyeScaleY, 1]}>
              <mesh>
                <sphereGeometry args={[0.056, 14, 14]} />
                <meshStandardMaterial color="#FFFFFF" roughness={0.18} />
              </mesh>
              <mesh position={[0, 0, 0.026]}>
                <sphereGeometry args={[0.038, 12, 12]} />
                <meshStandardMaterial color="#111827" roughness={0.08} metalness={0.25} />
              </mesh>
              <mesh position={[0.015, 0.016, 0.056]}>
                <sphereGeometry args={[0.012, 8, 8]} />
                <meshBasicMaterial color="#FFFFFF" />
              </mesh>
            </group>
            <group position={[0.105, 0.045, 0.225]} scale={[1, eyeScaleY, 1]}>
              <mesh>
                <sphereGeometry args={[0.056, 14, 14]} />
                <meshStandardMaterial color="#FFFFFF" roughness={0.18} />
              </mesh>
              <mesh position={[0, 0, 0.026]}>
                <sphereGeometry args={[0.038, 12, 12]} />
                <meshStandardMaterial color="#111827" roughness={0.08} metalness={0.25} />
              </mesh>
              <mesh position={[0.015, 0.016, 0.056]}>
                <sphereGeometry args={[0.012, 8, 8]} />
                <meshBasicMaterial color="#FFFFFF" />
              </mesh>
            </group>

            {/* Kaşlar */}
            <mesh position={[-0.105, 0.135, 0.24]} rotation={[0, 0, eyeBrowRotL]}>
              <boxGeometry args={[0.10, 0.022, 0.025]} />
              <meshStandardMaterial color={hairColor} roughness={0.6} />
            </mesh>
            <mesh position={[0.105, 0.135, 0.24]} rotation={[0, 0, eyeBrowRotR]}>
              <boxGeometry args={[0.10, 0.022, 0.025]} />
              <meshStandardMaterial color={hairColor} roughness={0.6} />
            </mesh>

            {/* Ağız */}
            <group position={[0, -0.145, 0.236]} scale={[1, talkOpen, 1]}>
              <mesh>
                <boxGeometry args={[0.11, 0.065, 0.025]} />
                <meshStandardMaterial color="#581C1C" roughness={0.4} />
              </mesh>
              <mesh position={[0, -0.015, 0.008]}>
                <boxGeometry args={[0.07, 0.025, 0.02]} />
                <meshStandardMaterial color="#FB7185" roughness={0.5} />
              </mesh>
            </group>

            {/* 3D Gözlük */}
            {glasses !== 'none' ? (
              <group position={[0, 0.045, 0.26]}>
                <mesh position={[-0.11, 0, 0]}>
                  {glasses === 'round'
                    ? <torusGeometry args={[0.074, 0.013, 8, 22]} />
                    : <boxGeometry args={[0.15, 0.018, 0.02]} />}
                  <meshStandardMaterial color="#0F172A" roughness={0.25} metalness={0.75} />
                </mesh>
                {glasses === 'square' ? (
                  <group position={[-0.11, 0, 0]}>
                    <mesh geometry={geo.glassesLens}>
                      <meshStandardMaterial color="#E0F2FE" transparent opacity={0.18} roughness={0.05} metalness={0.4} />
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
                {glasses === 'square' ? (
                  <group position={[0.11, 0, 0]}>
                    <mesh geometry={geo.glassesLens}>
                      <meshStandardMaterial color="#E0F2FE" transparent opacity={0.18} roughness={0.05} metalness={0.4} />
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

            {/* 3D SAÇ STİLLERİ */}
            {hairStyle !== 'none' ? (
              <group>
                <mesh geometry={geo.hairTop} position={[0, 0.21, -0.02]} castShadow>
                  <meshStandardMaterial color={hairColor} roughness={0.72} />
                </mesh>
                {hairStyle === 'spiky' ? (
                  <group position={[0, 0.30, 0.02]}>
                    {[-0.14, 0, 0.14].map((sx, idx) => (
                      <mesh key={idx} position={[sx, 0.05, 0.04]} rotation={[0.32, 0, -sx * 0.8]} castShadow>
                        <coneGeometry args={[0.095, 0.22, 8]} />
                        <meshStandardMaterial color={hairColor} roughness={0.72} />
                      </mesh>
                    ))}
                  </group>
                ) : null}
                {hairStyle === 'curly' ? (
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
                    <mesh position={[-0.27, -0.02, 0.05]} castShadow>
                      <boxGeometry args={[0.09, 0.34, 0.24]} />
                      <meshStandardMaterial color={hairColor} roughness={0.72} />
                    </mesh>
                    <mesh position={[0.27, -0.02, 0.05]} castShadow>
                      <boxGeometry args={[0.09, 0.34, 0.24]} />
                      <meshStandardMaterial color={hairColor} roughness={0.72} />
                    </mesh>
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
          </group>
        </group>
      </group>
    </group>
  );
};
