import React, { useMemo } from 'react';
import * as THREE from 'three';
import {
  getWoodPlankTexture,
  getTileFloorTexture,
  getSkyscraperWindowsTexture,
  getScreenDisplayTexture
} from './Textures3D.js';

/**
 * 3D Ortam Partikül & Hava Efektleri (yıldırım, uçan sinir impulsları, para yağmuru, toz zerreleri).
 */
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

  if (mode === 'neural_pulses') {
    const pulses = Array.from({ length: 16 }, (_, i) => i);
    return (
      <group>
        {pulses.map((i) => {
          const lane = (i % 4) - 1.5;
          const z = -9 + ((t * 4.5 + i * 0.85) % 13);
          const x = lane * 1.45 + Math.sin(z * 0.6 + i) * 0.45;
          const y = 1.6 + Math.cos(z * 0.5 + i * 1.2) * 0.95;
          return (
            <mesh key={i} position={[x, y, z]}>
              <sphereGeometry args={[0.085, 10, 10]} />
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

  return null;
};

/**
 * Faz 1 — 5 El Yapımı Gerçek 3D Dünya + Atmosferik Işıklandırma.
 */
export const World3DEnvironment = ({
  worldId = 'office_boardroom_3d',
  boardSpec = null,
  vfx = 'floating_dust',
  frame = 0,
  fps = 30
}) => {
  const t = Math.max(0, Number(frame) || 0) / Math.max(1, Number(fps) || 30);

  const woodTex = useMemo(() => getWoodPlankTexture('#8B5A32', '#523218', 5, 5), []);
  const tileTex = useMemo(() => getTileFloorTexture('#64748B', '#334155', 7, 7), []);
  const studioTileTex = useMemo(() => getTileFloorTexture('#283548', '#1E293B', 7, 7), []);
  const neuralTileTex = useMemo(() => getTileFloorTexture('#1E1B4B', '#4338CA', 8, 8), []);
  const roofTileTex = useMemo(() => getTileFloorTexture('#475569', '#1E293B', 8, 8), []);
  const cityTex = useMemo(() => getSkyscraperWindowsTexture('#172033', '#FDE68A', 2, 5), []);
  const dayCityTex = useMemo(() => getSkyscraperWindowsTexture('#475569', '#BAE6FD', 2, 5), []);
  const studioScreenTex = useMemo(() => {
    const b = boardSpec || {};
    return getScreenDisplayTexture({
      badge: b.badge || 'INSIGHT',
      title: b.title || 'SHIFT THE PHRASE',
      subtitle: b.subtitle || 'Why did you -> What led to',
      bgColor: b.bgColor || '#0F172A',
      accentColor: b.accentColor || '#FACC15'
    });
  }, [boardSpec]);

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

  if (worldId === 'cafe_interior_3d') {
    return (
      <group>
        <color attach="background" args={['#FFE8D1']} />
        <fog attach="fog" args={['#FFE8D1', 9, 22]} />
        <hemisphereLight args={['#FFFBEB', '#9A5B25', 1.1]} />
        <directionalLight position={[4.5, 7.5, 5.5]} intensity={1.7} color="#FFF3D6" castShadow shadow-mapSize={[1024, 1024]} />
        <pointLight position={[-1.4, 3.2, -0.5]} color="#FBBF24" intensity={1.8} distance={7} />
        <pointLight position={[1.4, 3.2, -0.5]} color="#FBBF24" intensity={1.8} distance={7} />

        {/* Meşe Parke Zemin */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[18, 18]} />
          <meshStandardMaterial map={woodTex} roughness={0.62} />
        </mesh>

        {/* Arka & Yan Krem Duvarlar */}
        <mesh position={[0, 3.4, -3.6]} receiveShadow>
          <boxGeometry args={[14, 7.2, 0.3]} />
          <meshStandardMaterial color="#FCE7C8" roughness={0.85} />
        </mesh>
        <mesh position={[-5.4, 3.4, 1]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
          <boxGeometry args={[12, 7.2, 0.3]} />
          <meshStandardMaterial color="#F7DCB8" roughness={0.85} />
        </mesh>
        <mesh position={[5.4, 3.4, 1]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
          <boxGeometry args={[12, 7.2, 0.3]} />
          <meshStandardMaterial color="#F7DCB8" roughness={0.85} />
        </mesh>

        {/* Gün Işığı Penceresi (Sol Arka) */}
        <mesh position={[-2.6, 2.75, -3.4]}>
          <boxGeometry args={[2.2, 2.8, 0.08]} />
          <meshStandardMaterial color="#7DD3FC" emissive="#BAE6FD" emissiveIntensity={0.65} roughness={0.1} />
        </mesh>
        {/* Menü Tahtası (Sağ Arka) */}
        <mesh position={[2.2, 3.2, -3.4]} castShadow>
          <boxGeometry args={[2.3, 1.4, 0.1]} />
          <meshStandardMaterial map={studioScreenTex} roughness={0.4} />
        </mesh>

        {/* Kahve Tezgahı & Espresso Makinesi */}
        <group position={[0, 0, -2.1]}>
          <mesh position={[0, 0.55, 0]} castShadow receiveShadow>
            <boxGeometry args={[5.4, 1.1, 0.95]} />
            <meshStandardMaterial color="#78350F" roughness={0.6} />
          </mesh>
          <mesh position={[0, 1.14, 0]} castShadow receiveShadow>
            <boxGeometry args={[5.6, 0.1, 1.08]} />
            <meshStandardMaterial color="#FEF3C7" roughness={0.35} />
          </mesh>
          <mesh position={[1.35, 1.5, 0]} castShadow>
            <boxGeometry args={[0.75, 0.62, 0.52]} />
            <meshStandardMaterial color="#CBD5E1" metalness={0.8} roughness={0.22} />
          </mesh>
        </group>

        {/* Sarkıt Edison Lambalar */}
        {[-1.5, 0, 1.5].map((lx, idx) => (
          <group key={idx} position={[lx, 4.1, -1.3]}>
            <mesh position={[0, 0.6, 0]}>
              <cylinderGeometry args={[0.02, 0.02, 1.2, 8]} />
              <meshStandardMaterial color="#1E293B" />
            </mesh>
            <mesh>
              <coneGeometry args={[0.24, 0.22, 14]} />
              <meshStandardMaterial color="#1E293B" metalness={0.6} roughness={0.35} />
            </mesh>
            <mesh position={[0, -0.1, 0]}>
              <sphereGeometry args={[0.09, 10, 10]} />
              <meshBasicMaterial color="#FDE68A" />
            </mesh>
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

        {/* Parlak Nöral Izgara Zemin */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[22, 26]} />
          <meshStandardMaterial map={neuralTileTex} roughness={0.32} metalness={0.45} />
        </mesh>

        {/* Kıvrımlı 3D Akson Boruları */}
        {neuronTubes.map((geo, idx) => (
          <mesh key={idx} geometry={geo}>
            <meshStandardMaterial
              color={idx % 2 === 0 ? '#6366F1' : '#A855F7'}
              emissive={idx % 2 === 0 ? '#312E81' : '#581C87'}
              emissiveIntensity={0.85}
              roughness={0.25}
            />
          </mesh>
        ))}

        {/* Yüzen Parlayan Nöron Küreleri */}
        {[
          [-2.6, 2.1, -3.2], [2.5, 2.5, -4.0], [-1.9, 3.2, -6.5],
          [1.8, 1.2, -2.5], [0.1, 3.6, -7.8], [-2.8, 1.0, -5.8]
        ].map((np, i) => (
          <mesh key={i} position={[np[0], np[1] + Math.sin(t * 2 + i) * 0.14, np[2]]}>
            <sphereGeometry args={[0.26, 16, 16]} />
            <meshStandardMaterial
              color={i % 2 === 0 ? '#F472B6' : '#38BDF8'}
              emissive={i % 2 === 0 ? '#EC4899' : '#0284C7'}
              emissiveIntensity={1.6}
              roughness={0.2}
            />
          </mesh>
        ))}

        <WorldVfx3D mode={vfx === 'floating_dust' ? 'neural_pulses' : vfx} frame={frame} fps={fps} />
      </group>
    );
  }

  if (worldId === 'stormy_skyline_3d') {
    const skylineTowers = [
      [-4.2, 3.2, -8.5, 1.5, 7.0, 1.4],
      [-2.1, 4.4, -9.8, 1.7, 9.2, 1.7],
      [0.3, 3.8, -10.4, 1.8, 8.0, 1.6],
      [2.6, 4.8, -9.2, 1.6, 10.0, 1.5],
      [4.5, 3.4, -8.2, 1.5, 7.4, 1.4]
    ];
    return (
      <group>
        <color attach="background" args={['#0F172A']} />
        <fog attach="fog" args={['#0F172A', 8, 24]} />
        <hemisphereLight args={['#93C5FD', '#1E293B', 1.15]} />
        <directionalLight position={[4, 8, 5]} intensity={1.55} color="#DBEAFE" castShadow shadow-mapSize={[1024, 1024]} />

        {/* Çatı Zemini & Korkuluk */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[18, 16]} />
          <meshStandardMaterial map={roofTileTex} roughness={0.68} />
        </mesh>
        <mesh position={[0, 0.35, -3.2]} castShadow receiveShadow>
          <boxGeometry args={[12, 0.72, 0.28]} />
          <meshStandardMaterial color="#475569" roughness={0.7} />
        </mesh>

        {/* Arka Gökdelen Şehri */}
        {skylineTowers.map((tw, idx) => (
          <mesh key={idx} position={[tw[0], tw[1] - 0.6, tw[2]]} castShadow>
            <boxGeometry args={[tw[3], tw[4], tw[5]]} />
            <meshStandardMaterial map={cityTex} emissiveMap={cityTex} emissive="#FDE68A" emissiveIntensity={0.42} roughness={0.35} />
          </mesh>
        ))}

        {/* Koyu Fırtına Bulutları */}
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

  if (worldId === 'modern_studio_3d') {
    return (
      <group>
        <color attach="background" args={['#0B1220']} />
        <fog attach="fog" args={['#0B1220', 8, 20]} />
        <hemisphereLight args={['#E0F2FE', '#0F172A', 0.95]} />
        <directionalLight position={[3.5, 7.5, 5.5]} intensity={1.65} color="#FFFFFF" castShadow shadow-mapSize={[1024, 1024]} />
        <pointLight position={[-2.2, 3.0, 0.8]} color="#38BDF8" intensity={1.6} distance={8} />
        <pointLight position={[2.2, 3.0, 0.8]} color="#FACC15" intensity={1.3} distance={8} />

        {/* Stüdyo Karosu + Sahne Platformu */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[18, 18]} />
          <meshStandardMaterial map={studioTileTex} roughness={0.38} metalness={0.22} />
        </mesh>
        <mesh position={[0, 0.06, 0.2]} receiveShadow>
          <cylinderGeometry args={[2.5, 2.7, 0.12, 36]} />
          <meshStandardMaterial color="#1E293B" roughness={0.35} metalness={0.4} />
        </mesh>
        <mesh position={[0, 0.125, 0.2]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[2.46, 0.025, 8, 48]} />
          <meshBasicMaterial color="#38BDF8" />
        </mesh>

        {/* Oluklu Akustik Arka Stüdyo Duvarı */}
        <mesh position={[0, 3.2, -3.5]} receiveShadow>
          <boxGeometry args={[14, 7.2, 0.25]} />
          <meshStandardMaterial color="#0F2937" roughness={0.75} />
        </mesh>
        {[-3.6, -2.7, -1.8, -0.9, 0, 0.9, 1.8, 2.7, 3.6].map((wx, idx) => (
          <mesh key={idx} position={[wx, 3.2, -3.32]} castShadow>
            <boxGeometry args={[0.38, 6.8, 0.14]} />
            <meshStandardMaterial color="#115E59" roughness={0.55} />
          </mesh>
        ))}

        {/* Yüzen 3D Büyük Sunum Ekranı */}
        <group position={[0, 2.85, -2.4]}>
          <mesh castShadow>
            <boxGeometry args={[3.4, 2.02, 0.14]} />
            <meshStandardMaterial color="#0F172A" metalness={0.65} roughness={0.25} />
          </mesh>
          <mesh position={[0, 0, 0.078]}>
            <planeGeometry args={[3.16, 1.84]} />
            <meshBasicMaterial map={studioScreenTex} />
          </mesh>
        </group>

        <WorldVfx3D mode={vfx} frame={frame} fps={fps} />
      </group>
    );
  }

  // office_boardroom_3d (varsayılan — ferah gün ışığı ofisi)
  return (
    <group>
      <color attach="background" args={['#93C5FD']} />
      <fog attach="fog" args={['#BFDBFE', 10, 26]} />
      <hemisphereLight args={['#FFFFFF', '#64748B', 1.25]} />
      <directionalLight position={[4.5, 8.0, 5.5]} intensity={1.75} color="#FFFBEB" castShadow shadow-mapSize={[1024, 1024]} />

      {/* Açık Modern Mermer Zemin */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[18, 18]} />
        <meshStandardMaterial map={tileTex} color="#CBD5E1" roughness={0.38} metalness={0.14} />
      </mesh>

      {/* Sol & Sağ Ofis Duvarları */}
      <mesh position={[-5.2, 3.5, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <boxGeometry args={[14, 7.2, 0.3]} />
        <meshStandardMaterial color="#F1F5F9" roughness={0.78} />
      </mesh>
      <mesh position={[5.2, 3.5, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <boxGeometry args={[14, 7.2, 0.3]} />
        <meshStandardMaterial color="#F1F5F9" roughness={0.78} />
      </mesh>

      {/* Panoramik Pencere Çerçevesi + Dış Şehir */}
      <mesh position={[0, 0.6, -3.5]} receiveShadow>
        <boxGeometry args={[11, 1.2, 0.32]} />
        <meshStandardMaterial color="#475569" roughness={0.5} />
      </mesh>
      <mesh position={[0, 3.1, -3.5]}>
        <boxGeometry args={[0.14, 4.2, 0.22]} />
        <meshStandardMaterial color="#334155" metalness={0.6} roughness={0.35} />
      </mesh>
      {/* Dışarıdaki 3D Gündüz Gökdelenleri */}
      {[[-3.4, 2.5, -9.2, 1.8, 7.5], [-0.5, 3.2, -10.5, 2.2, 9.2], [2.8, 2.8, -9.0, 2.0, 8.0]].map((b, i) => (
        <mesh key={i} position={[b[0], b[1], b[2]]}>
          <boxGeometry args={[b[3], b[4], 1.5]} />
          <meshStandardMaterial map={dayCityTex} emissiveMap={dayCityTex} emissive="#E0F2FE" emissiveIntensity={0.22} roughness={0.35} />
        </mesh>
      ))}

      {/* Ceviz Toplantı Masası */}
      <group position={[0, 0, -1.7]}>
        <mesh position={[0, 0.82, 0]} castShadow receiveShadow>
          <boxGeometry args={[4.4, 0.11, 1.25]} />
          <meshStandardMaterial map={woodTex} roughness={0.48} />
        </mesh>
        <mesh position={[-1.7, 0.38, 0]} castShadow>
          <boxGeometry args={[0.24, 0.78, 0.82]} />
          <meshStandardMaterial color="#1E293B" metalness={0.45} roughness={0.4} />
        </mesh>
        <mesh position={[1.7, 0.38, 0]} castShadow>
          <boxGeometry args={[0.24, 0.78, 0.82]} />
          <meshStandardMaterial color="#1E293B" metalness={0.45} roughness={0.4} />
        </mesh>
        {/* Masa üstü dizüstü / monitör */}
        <mesh position={[-1.1, 1.04, 0]} rotation={[0, 0.25, 0]} castShadow>
          <boxGeometry args={[0.56, 0.36, 0.04]} />
          <meshStandardMaterial color="#0F172A" metalness={0.7} roughness={0.25} />
        </mesh>
      </group>

      <WorldVfx3D mode={vfx} frame={frame} fps={fps} />
    </group>
  );
};
