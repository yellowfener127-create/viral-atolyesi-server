import React, { useMemo } from 'react';
import { getBrickWallTexture, getSkyscraperWindowsTexture, getNebulaSkyTexture, getWoodPlankTexture, getScreenDisplayTexture } from './Textures3D.js';
import { CustomBlueprintProp3D } from './Props3DLibrary.jsx';

export const SET_DRESSING_MODULE_IDS = [
  'stadium_grandstands_crowd',
  'goal_post_net',
  'city_skyline_lit',
  'neighborhood_street_houses',
  'luxury_gallery_interior',
  'mountain_peaks_vista',
  'ancient_pillars_ruins',
  'dense_forest_canopy',
  'bookshelf_study_wall',
  'trophy_cabinet_wall',
  'sci_fi_holo_panels',
  'cafe_bistro_decor',
  'hospital_medical_bay',
  'crowd_silhouettes_cheering',
  'floating_celestial_planets',
  'ocean_coral_reef',
  'workshop_tools_wall',
  'market_stalls_awnings',
  'locker_room_lockers',
  'dramatic_stage_spotlights',
  'luxury_showroom_vitrine'
];

export const SKY_MOOD_PRESETS = {
  dawn: { sky: '#FDBA74', glow: '#FEF3C7', light: '#FED7AA', intensity: 0.75 },
  bright_day: { sky: '#7DD3FC', glow: '#E0F2FE', light: '#FFFFFF', intensity: 0.85 },
  golden_hour: { sky: '#F59E0B', glow: '#FDE68A', light: '#FDE047', intensity: 0.9 },
  sunset: { sky: '#EA580C', glow: '#FB923C', light: '#FDBA74', intensity: 0.85 },
  twilight: { sky: '#312E81', glow: '#818CF8', light: '#C4B5FD', intensity: 0.75 },
  starry_night: { sky: '#090D1E', glow: '#1E3A8A', light: '#BAE6FD', intensity: 0.7 },
  neon_night: { sky: '#0B0820', glow: '#2DD4BF', light: '#38BDF8', intensity: 0.95 },
  stormy: { sky: '#1E293B', glow: '#475569', light: '#93C5FD', intensity: 0.7 },
  warm_indoor: { sky: '#451A03', glow: '#F59E0B', light: '#FEF3C7', intensity: 0.65 },
  dramatic_spot: { sky: '#050816', glow: '#38BDF8', light: '#E0F2FE', intensity: 0.85 }
};

function makeRng(seed) {
  let s = (Math.abs(Math.floor(Number(seed) || 1)) * 9301 + 49297) % 233280;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

const JERSEY_PALETTE = ['#EF4444', '#3B82F6', '#FACC15', '#22C55E', '#F97316', '#A855F7', '#EC4899', '#F8FAFC', '#06B6D4'];
const HOUSE_PALETTE = ['#FEF3C7', '#FED7AA', '#BAE6FD', '#FBCFE8', '#D9F99D', '#E2E8F0'];
const ROOF_PALETTE = ['#991B1B', '#7C2D12', '#1E3A8A', '#334155', '#9A3412'];

/**
 * Evrensel Prosedürel Arka Plan Zenginleştirici (SetDressing3D).
 * Her sahnede z <= -2.6 bölgesinde çalışarak ön plandaki karakterlere ASLA çarpmadan
 * 9:16 dikey kadrajın alt, orta ve üst arka planını senaryoya uygun katmanlı detayla doldurur.
 */
export const SetDressing3D = ({
  modules = [],
  skyMood = null,
  seed = 1,
  customBlueprints = {},
  bgCustomKeys = [],
  frame = 0,
  fps = 30
}) => {
  const t = Math.max(0, Number(frame) || 0) / Math.max(1, Number(fps) || 30);
  const safeMods = Array.isArray(modules) ? modules.filter(Boolean).slice(0, 6) : [];
  const safeBgCustom = Array.isArray(bgCustomKeys) ? bgCustomKeys.filter(Boolean).slice(0, 3) : [];
  const hasSky = Boolean(skyMood && SKY_MOOD_PRESETS[skyMood]);

  const woodTex = useMemo(() => (safeMods.includes('trophy_cabinet_wall') || safeMods.includes('bookshelf_study_wall') || safeMods.includes('workshop_tools_wall')) ? getWoodPlankTexture('#78350F', '#451A03', 3, 2) : null, [safeMods.join(',')]);
  const brickTex = useMemo(() => (safeMods.includes('neighborhood_street_houses') || safeMods.includes('cafe_bistro_decor')) ? getBrickWallTexture('#B45309', '#78350F', 3, 2) : null, [safeMods.join(',')]);
  const nightCityTex = useMemo(() => safeMods.includes('city_skyline_lit') ? getSkyscraperWindowsTexture('#0F172A', '#FDE047', 2, 6) : null, [safeMods.join(',')]);
  const nebulaTex = useMemo(() => (safeMods.includes('floating_celestial_planets') || skyMood === 'starry_night' || skyMood === 'neon_night') ? getNebulaSkyTexture() : null, [safeMods.join(','), skyMood]);
  const scoreboardTex = useMemo(() => safeMods.includes('stadium_grandstands_crowd') ? getScreenDisplayTexture({ badge: 'LIVE MATCH', title: 'HOME 2 - 1 AWAY', subtitle: "90' + 2' · FINAL PUSH", bgColor: '#0B1120', accentColor: '#22C55E' }) : null, [safeMods.join(',')]);

  const crowdSpecs = useMemo(() => {
    const rnd = makeRng(seed + 17);
    const arr = [];
    for (let tier = 0; tier < 3; tier++) {
      for (let i = -12; i <= 12; i++) {
        if (rnd() < 0.08) continue;
        arr.push({
          x: i * 0.56 + (rnd() - 0.5) * 0.14,
          y: 1.05 + tier * 0.92,
          z: -6.3 - tier * 1.15,
          shirt: JERSEY_PALETTE[Math.floor(rnd() * JERSEY_PALETTE.length)],
          skin: rnd() < 0.5 ? '#F3CFB6' : (rnd() < 0.7 ? '#D1A684' : '#9A6B4F'),
          phase: rnd() * Math.PI * 2,
          wave: rnd() < 0.35
        });
      }
    }
    return arr;
  }, [seed]);

  const skylineSpecs = useMemo(() => {
    const rnd = makeRng(seed + 43);
    return Array.from({ length: 11 }, (_, i) => ({
      x: -5.6 + i * 1.12,
      w: 0.78 + rnd() * 0.45,
      h: 3.4 + rnd() * 5.2,
      z: -9.5 - (i % 3) * 1.4,
      tint: rnd() < 0.5 ? '#1E293B' : '#172554',
      blink: rnd() < 0.4
    }));
  }, [seed]);

  const houseSpecs = useMemo(() => {
    const rnd = makeRng(seed + 91);
    return [-4.2, -1.4, 1.4, 4.2].map((hx, i) => ({
      x: hx,
      h: 3.3 + (i % 2) * 0.7 + rnd() * 0.4,
      wall: HOUSE_PALETTE[Math.floor(rnd() * HOUSE_PALETTE.length)],
      roof: ROOF_PALETTE[Math.floor(rnd() * ROOF_PALETTE.length)],
      litTop: rnd() < 0.75,
      litBot: rnd() < 0.85
    }));
  }, [seed]);

  const cheerSpecs = useMemo(() => {
    const rnd = makeRng(seed + 131);
    return Array.from({ length: 16 }, (_, i) => ({
      x: -4.2 + i * 0.56,
      z: -4.85 - (i % 2) * 0.55,
      shirt: JERSEY_PALETTE[Math.floor(rnd() * JERSEY_PALETTE.length)],
      scarf: JERSEY_PALETTE[Math.floor(rnd() * JERSEY_PALETTE.length)],
      phase: rnd() * Math.PI * 2,
      hasScarf: rnd() < 0.48
    }));
  }, [seed]);

  const treeSpecs = useMemo(() => {
    const rnd = makeRng(seed + 211);
    return Array.from({ length: 10 }, (_, i) => ({
      x: -4.9 + i * 1.08 + (rnd() - 0.5) * 0.28,
      z: -4.6 - (i % 3) * 1.55,
      h: 1.8 + rnd() * 1.4,
      isPine: i % 2 === 0,
      col: rnd() < 0.5 ? '#15803D' : '#16A34A'
    }));
  }, [seed]);

  if (!safeMods.length && !safeBgCustom.length && !hasSky) return null;

  return (
    <group>
      {/* Opsiyonel Atmosferik Gökyüzü Işığı / Gerçek Arka Gökyüzü Düzlemi */}
      {hasSky && SKY_MOOD_PRESETS[skyMood] ? (
        <group>
          <pointLight position={[0, 5.2, -3.5]} color={SKY_MOOD_PRESETS[skyMood].light} intensity={SKY_MOOD_PRESETS[skyMood].intensity} distance={18} />
          {skyMood !== 'warm_indoor' && skyMood !== 'dramatic_spot' ? (
            (skyMood === 'starry_night' || skyMood === 'neon_night') && nebulaTex ? (
              <mesh position={[0, 5.5, -16.5]}>
                <planeGeometry args={[52, 26]} />
                <meshBasicMaterial map={nebulaTex} depthWrite={false} />
              </mesh>
            ) : (
              <group>
                <mesh position={[0, 5.5, -16.5]}>
                  <planeGeometry args={[52, 26]} />
                  <meshBasicMaterial color={SKY_MOOD_PRESETS[skyMood].sky} depthWrite={false} />
                </mesh>
                <mesh position={[0, 1.8, -16.2]}>
                  <planeGeometry args={[52, 7.5]} />
                  <meshBasicMaterial color={SKY_MOOD_PRESETS[skyMood].glow} transparent opacity={0.45} depthWrite={false} />
                </mesh>
              </group>
            )
          ) : null}
          {(skyMood === 'golden_hour' || skyMood === 'sunset' || skyMood === 'dawn') ? (
            <mesh position={[0, 4.6, -14.2]}>
              <sphereGeometry args={[2.9, 24, 18]} />
              <meshBasicMaterial color={SKY_MOOD_PRESETS[skyMood].glow} transparent opacity={0.55} />
            </mesh>
          ) : null}
        </group>
      ) : null}

      {/* 1. STADYUM TRİBÜNLERİ + SEYİRCİLER + LED PANOLAR + SKORBORD + PROJEKTÖRLER */}
      {safeMods.includes('stadium_grandstands_crowd') ? (
        <group>
          {/* LED reklam şeridi */}
          <mesh position={[0, 0.42, -5.45]}>
            <boxGeometry args={[16, 0.65, 0.22]} />
            <meshStandardMaterial color="#0F172A" emissive="#0EA5E9" emissiveIntensity={0.62} />
          </mesh>
          {[-4.2, -1.4, 1.4, 4.2].map((ax, i) => (
            <mesh key={`ad-${i}`} position={[ax, 0.42, -5.32]}>
              <boxGeometry args={[1.6, 0.42, 0.04]} />
              <meshStandardMaterial color={i % 2 === 0 ? '#FACC15' : '#22C55E'} emissive={i % 2 === 0 ? '#EAB308' : '#16A34A'} emissiveIntensity={0.85} />
            </mesh>
          ))}
          {/* 3 katlı tribün basamakları */}
          {[0, 1, 2].map((tier) => (
            <group key={`tier-${tier}`}>
              <mesh position={[0, 0.55 + tier * 0.92, -6.3 - tier * 1.15]} receiveShadow>
                <boxGeometry args={[18, 0.88, 1.1]} />
                <meshStandardMaterial color={tier % 2 === 0 ? '#1E293B' : '#334155'} roughness={0.82} />
              </mesh>
              <mesh position={[0, 1.0 + tier * 0.92, -5.78 - tier * 1.15]}>
                <boxGeometry args={[18, 0.08, 0.08]} />
                <meshStandardMaterial color="#64748B" metalness={0.55} />
              </mesh>
            </group>
          ))}
          {/* Tribün çatı saçağı */}
          <mesh position={[0, 4.25, -8.35]} rotation={[0.14, 0, 0]}>
            <boxGeometry args={[19, 0.24, 3.6]} />
            <meshStandardMaterial color="#0F172A" metalness={0.6} roughness={0.4} />
          </mesh>
          {/* Animasyonlu renkli seyirciler */}
          {crowdSpecs.map((c, idx) => {
            const hop = Math.max(0, Math.sin(t * 5.2 + c.phase)) * (c.wave ? 0.14 : 0.06);
            return (
              <group key={`sp-${idx}`} position={[c.x, c.y + hop, c.z]}>
                <mesh position={[0, 0.2, 0]}><boxGeometry args={[0.26, 0.34, 0.18]} /><meshStandardMaterial color={c.shirt} roughness={0.8} /></mesh>
                <mesh position={[0, 0.48, 0]}><sphereGeometry args={[0.11, 8, 8]} /><meshStandardMaterial color={c.skin} roughness={0.7} /></mesh>
                {c.wave ? (
                  <mesh position={[0.16, 0.46, 0]} rotation={[0, 0, -0.4 + Math.sin(t * 8 + c.phase) * 0.25]}>
                    <boxGeometry args={[0.06, 0.32, 0.06]} />
                    <meshStandardMaterial color={c.shirt} />
                  </mesh>
                ) : null}
              </group>
            );
          })}
          {/* Skorbord Jumbotron */}
          <group position={[0, 5.15, -7.8]}>
            <mesh><boxGeometry args={[3.9, 1.48, 0.26]} /><meshStandardMaterial color="#0F172A" metalness={0.7} roughness={0.3} /></mesh>
            {scoreboardTex ? (
              <mesh position={[0, 0, 0.14]}><planeGeometry args={[3.62, 1.28]} /><meshBasicMaterial map={scoreboardTex} /></mesh>
            ) : null}
          </group>
          {/* İki köşe projektör kulesi + hacimsel ışık hüzmesi */}
          {[-4.6, 4.6].map((fx, i) => (
            <group key={`fl-${i}`} position={[fx, 0, -7.2]}>
              <mesh position={[0, 2.8, 0]}><cylinderGeometry args={[0.10, 0.18, 5.6, 8]} /><meshStandardMaterial color="#475569" metalness={0.75} /></mesh>
              <mesh position={[0, 5.65, 0.18]} rotation={[0.35, i === 0 ? 0.32 : -0.32, 0]}>
                <boxGeometry args={[1.15, 0.56, 0.16]} />
                <meshStandardMaterial color="#FFFFFF" emissive="#FEF9C3" emissiveIntensity={2.6} />
              </mesh>
              <mesh position={[i === 0 ? 0.75 : -0.75, 3.2, 1.35]} rotation={[0.42, 0, i === 0 ? -0.25 : 0.25]}>
                <coneGeometry args={[1.75, 5.6, 16, 1, true]} />
                <meshBasicMaterial color="#FEF9C3" transparent opacity={0.075} side={2} depthWrite={false} />
              </mesh>
            </group>
          ))}
        </group>
      ) : null}

      {/* 2. GERÇEK 3D FİLELİ FUTBOL KALESİ */}
      {safeMods.includes('goal_post_net') ? (
        <group position={[0, 0, -4.35]}>
          <mesh position={[-2.1, 1.15, 0]} castShadow><cylinderGeometry args={[0.065, 0.065, 2.3, 12]} /><meshStandardMaterial color="#FFFFFF" roughness={0.3} /></mesh>
          <mesh position={[2.1, 1.15, 0]} castShadow><cylinderGeometry args={[0.065, 0.065, 2.3, 12]} /><meshStandardMaterial color="#FFFFFF" roughness={0.3} /></mesh>
          <mesh position={[0, 2.3, 0]} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.065, 0.065, 4.3, 12]} /><meshStandardMaterial color="#FFFFFF" roughness={0.3} /></mesh>
          {/* Derinlik destek direkleri */}
          {[-2.1, 2.1].map((gx, i) => (
            <mesh key={`gs-${i}`} position={[gx, 1.15, -0.58]} rotation={[0.46, 0, 0]}>
              <cylinderGeometry args={[0.04, 0.04, 2.55, 8]} />
              <meshStandardMaterial color="#CBD5E1" />
            </mesh>
          ))}
          {/* Yarı saydam file arka & yan yüzeyleri */}
          <mesh position={[0, 1.15, -1.02]}>
            <planeGeometry args={[4.15, 2.26]} />
            <meshBasicMaterial color="#E2E8F0" transparent opacity={0.22} wireframe />
          </mesh>
          <mesh position={[0, 1.15, -1.04]}>
            <planeGeometry args={[4.15, 2.26]} />
            <meshBasicMaterial color="#F8FAFC" transparent opacity={0.08} side={2} />
          </mesh>
        </group>
      ) : null}

      {/* 3. IŞIKLI ŞEHİR SİLUETİ */}
      {safeMods.includes('city_skyline_lit') ? (
        <group>
          {skylineSpecs.map((b, i) => (
            <group key={`sky-${i}`} position={[b.x, b.h * 0.5, b.z]}>
              <mesh>
                <boxGeometry args={[b.w, b.h, 1.2]} />
                <meshStandardMaterial map={nightCityTex || undefined} emissiveMap={nightCityTex || undefined} color={b.tint} emissive="#FDE68A" emissiveIntensity={0.42} roughness={0.45} />
              </mesh>
              {b.blink ? (
                <mesh position={[0, b.h * 0.5 + 0.35, 0]}>
                  <sphereGeometry args={[0.07, 8, 8]} />
                  <meshBasicMaterial color={Math.sin(t * 4 + i) > 0 ? '#EF4444' : '#7F1D1D'} />
                </mesh>
              ) : null}
            </group>
          ))}
        </group>
      ) : null}

      {/* 4. MAHALLE EVLERİ + BALKONLAR + BAYRAK İPİ */}
      {safeMods.includes('neighborhood_street_houses') ? (
        <group>
          {houseSpecs.map((h, i) => (
            <group key={`hs-${i}`} position={[h.x, 0, -6.4]}>
              <mesh position={[0, h.h * 0.5, 0]} receiveShadow>
                <boxGeometry args={[2.35, h.h, 1.6]} />
                <meshStandardMaterial map={brickTex || undefined} color={h.wall} roughness={0.78} />
              </mesh>
              <mesh position={[0, h.h + 0.45, 0]} rotation={[0, Math.PI / 4, 0]}>
                <coneGeometry args={[1.95, 1.15, 4]} />
                <meshStandardMaterial color={h.roof} roughness={0.72} />
              </mesh>
              {[-0.55, 0.55].map((wx, wi) => (
                <group key={`hw-${wi}`}>
                  <mesh position={[wx, 2.35, 0.82]}><boxGeometry args={[0.56, 0.72, 0.06]} /><meshStandardMaterial color={h.litTop ? '#FEF08A' : '#334155'} emissive={h.litTop ? '#F59E0B' : '#000000'} emissiveIntensity={h.litTop ? 0.65 : 0} /></mesh>
                  <mesh position={[wx, 1.15, 0.82]}><boxGeometry args={[0.56, 0.72, 0.06]} /><meshStandardMaterial color={h.litBot ? '#FEF08A' : '#1E293B'} emissive={h.litBot ? '#FBBF24' : '#000000'} emissiveIntensity={h.litBot ? 0.55 : 0} /></mesh>
                </group>
              ))}
              {/* Mini balkon */}
              <mesh position={[0, 1.88, 1.02]}><boxGeometry args={[1.65, 0.08, 0.42]} /><meshStandardMaterial color="#475569" /></mesh>
              <mesh position={[0, 2.15, 1.2]}><boxGeometry args={[1.65, 0.06, 0.06]} /><meshStandardMaterial color="#1E293B" /></mesh>
            </group>
          ))}
          {/* Şenlik flama ipi */}
          {Array.from({ length: 13 }, (_, i) => {
            const x = -4.2 + i * 0.7;
            const sag = Math.sin((i / 12) * Math.PI) * 0.55;
            return (
              <mesh key={`flm-${i}`} position={[x, 3.85 - sag, -4.4]} rotation={[0, 0, Math.PI]}>
                <coneGeometry args={[0.16, 0.28, 3]} />
                <meshStandardMaterial color={JERSEY_PALETTE[i % JERSEY_PALETTE.length]} />
              </mesh>
            );
          })}
        </group>
      ) : null}

      {/* 5. LÜKS GALERİ / MALİKANE SÜTUN & AVİZE & PENCERE */}
      {safeMods.includes('luxury_gallery_interior') ? (
        <group>
          {[-3.2, -1.6, 1.6, 3.2].map((cx, i) => (
            <group key={`col-${i}`} position={[cx, 0, -3.15]}>
              <mesh position={[0, 2.3, 0]} castShadow><cylinderGeometry args={[0.19, 0.23, 4.6, 16]} /><meshStandardMaterial color="#F8FAFC" roughness={0.28} metalness={0.12} /></mesh>
              <mesh position={[0, 4.55, 0]}><boxGeometry args={[0.56, 0.16, 0.56]} /><meshStandardMaterial color="#FACC15" metalness={0.8} roughness={0.22} /></mesh>
              <mesh position={[0, 0.12, 0]}><boxGeometry args={[0.56, 0.24, 0.56]} /><meshStandardMaterial color="#FACC15" metalness={0.8} roughness={0.22} /></mesh>
            </group>
          ))}
          {/* Altın avize */}
          <group position={[0, 3.85, -1.85]}>
            <mesh><torusGeometry args={[0.88, 0.055, 10, 28]} /><meshStandardMaterial color="#FACC15" metalness={0.88} roughness={0.18} emissive="#CA8A04" emissiveIntensity={0.45} /></mesh>
            {Array.from({ length: 8 }, (_, i) => {
              const a = (i / 8) * Math.PI * 2;
              return (
                <mesh key={`ch-${i}`} position={[Math.cos(a) * 0.88, 0.12, Math.sin(a) * 0.88]}>
                  <sphereGeometry args={[0.08, 10, 10]} />
                  <meshStandardMaterial color="#FEF9C3" emissive="#FDE047" emissiveIntensity={1.9} />
                </mesh>
              );
            })}
          </group>
        </group>
      ) : null}

      {/* 6. ALTIN KUPA VİTRİNİ (pencere ve sütunları kapatmayan zarif orta vitrin) */}
      {safeMods.includes('trophy_cabinet_wall') ? (
        <group position={[0, 0, -3.14]}>
          <mesh position={[0, 1.48, 0]} receiveShadow><boxGeometry args={[2.30, 2.85, 0.36]} /><meshStandardMaterial map={woodTex || undefined} color="#451A03" roughness={0.55} /></mesh>
          <mesh position={[0, 1.50, 0.06]}><boxGeometry args={[2.06, 2.52, 0.28]} /><meshStandardMaterial color="#1E293B" emissive="#78350F" emissiveIntensity={0.40} roughness={0.38} /></mesh>
          {[0.68, 1.48, 2.28].map((sy, r) => (
            <group key={`tr-${r}`} position={[0, sy, 0.14]}>
              <mesh><boxGeometry args={[1.98, 0.06, 0.28]} /><meshStandardMaterial color="#92400E" /></mesh>
              {[-0.64, 0, 0.64].map((tx, c) => (
                <group key={`cup-${r}-${c}`} position={[tx, 0.22, 0]}>
                  <mesh position={[0, 0.08, 0]}><cylinderGeometry args={[0.13, 0.07, 0.20, 14]} /><meshStandardMaterial color="#FACC15" metalness={0.92} roughness={0.16} emissive="#CA8A04" emissiveIntensity={0.32} /></mesh>
                  <mesh position={[0, -0.06, 0]}><cylinderGeometry args={[0.032, 0.045, 0.10, 10]} /><meshStandardMaterial color="#EAB308" metalness={0.9} roughness={0.2} /></mesh>
                  <mesh position={[0, -0.14, 0]}><boxGeometry args={[0.15, 0.07, 0.15]} /><meshStandardMaterial color="#0F172A" /></mesh>
                </group>
              ))}
            </group>
          ))}
        </group>
      ) : null}

      {/* 7. SOYUNMA ODASI DOLAPLARI */}
      {safeMods.includes('locker_room_lockers') ? (
        <group position={[0, 0, -3.15]}>
          {[-2.4, -1.6, -0.8, 0, 0.8, 1.6, 2.4].map((lx, i) => (
            <group key={`lk-${i}`} position={[lx, 1.25, 0]}>
              <mesh castShadow><boxGeometry args={[0.72, 2.5, 0.48]} /><meshStandardMaterial color={i % 2 === 0 ? '#1E3A8A' : '#1D4ED8'} metalness={0.45} roughness={0.38} /></mesh>
              <mesh position={[0, 0.72, 0.25]}><boxGeometry args={[0.42, 0.18, 0.02]} /><meshStandardMaterial color="#0F172A" /></mesh>
              <mesh position={[0.24, 0, 0.26]}><boxGeometry args={[0.04, 0.22, 0.04]} /><meshStandardMaterial color="#CBD5E1" metalness={0.8} /></mesh>
            </group>
          ))}
        </group>
      ) : null}

      {/* 8. TEZAHÜRAT YAPAN KALABALIK / TARAFTARLAR (zemine basan + bariyer arkası + elde tutulan atkı) */}
      {safeMods.includes('crowd_silhouettes_cheering') ? (
        <group>
          {/* Alçak güvenlik bariyeri */}
          <mesh position={[0, 0.48, -4.55]}><boxGeometry args={[10.5, 0.06, 0.06]} /><meshStandardMaterial color="#CBD5E1" metalness={0.75} roughness={0.32} /></mesh>
          {[-4.2, -2.1, 0, 2.1, 4.2].map((bx, i) => (
            <mesh key={`bar-${i}`} position={[bx, 0.24, -4.55]}><boxGeometry args={[0.07, 0.48, 0.07]} /><meshStandardMaterial color="#64748B" metalness={0.7} roughness={0.35} /></mesh>
          ))}
          {cheerSpecs.map((ch, idx) => {
            const bounce = Math.abs(Math.sin(t * 5.8 + ch.phase)) * 0.09;
            const armRaise = ch.hasScarf ? 0.12 + Math.sin(t * 6.5 + ch.phase) * 0.04 : Math.sin(t * 6 + ch.phase) * 0.06;
            return (
              <group key={`ch-${idx}`} position={[ch.x, bounce, ch.z]}>
                {/* Bacaklar zemine basıyor (y = 0) */}
                <mesh position={[-0.07, 0.22, 0]}><boxGeometry args={[0.09, 0.44, 0.10]} /><meshStandardMaterial color="#1E293B" roughness={0.82} /></mesh>
                <mesh position={[0.07, 0.22, 0]}><boxGeometry args={[0.09, 0.44, 0.10]} /><meshStandardMaterial color="#1E293B" roughness={0.82} /></mesh>
                {/* Gövde */}
                <mesh position={[0, 0.62, 0]}><boxGeometry args={[0.28, 0.42, 0.16]} /><meshStandardMaterial color={ch.shirt} roughness={0.76} /></mesh>
                {/* Kafa */}
                <mesh position={[0, 0.98, 0]}><sphereGeometry args={[0.13, 10, 10]} /><meshStandardMaterial color="#E5C1A1" roughness={0.7} /></mesh>
                {/* Kaldırılmış kollar + eller arasında atkı */}
                <mesh position={[-0.19, 0.88 + armRaise * 0.5, 0]} rotation={[0, 0, ch.hasScarf ? 0.28 : 0.45]}>
                  <boxGeometry args={[0.07, 0.34, 0.07]} />
                  <meshStandardMaterial color={ch.shirt} roughness={0.76} />
                </mesh>
                <mesh position={[0.19, 0.88 + armRaise * 0.5, 0]} rotation={[0, 0, ch.hasScarf ? -0.28 : -0.45]}>
                  <boxGeometry args={[0.07, 0.34, 0.07]} />
                  <meshStandardMaterial color={ch.shirt} roughness={0.76} />
                </mesh>
                {ch.hasScarf ? (
                  <mesh position={[0, 1.12 + armRaise * 0.5, 0.02]}>
                    <boxGeometry args={[0.50, 0.10, 0.035]} />
                    <meshStandardMaterial color={ch.scarf} roughness={0.75} />
                  </mesh>
                ) : null}
              </group>
            );
          })}
        </group>
      ) : null}

      {/* 9. KİTAPLIKLI ÇALIŞMA DUVARI (vitrinle çakışmayan sol yan yerleşim) */}
      {safeMods.includes('bookshelf_study_wall') ? (
        <group position={[-3.05, 0, -3.02]}>
          <mesh position={[0, 1.65, 0]}><boxGeometry args={[1.45, 3.3, 0.38]} /><meshStandardMaterial map={woodTex || undefined} color="#451A03" roughness={0.68} /></mesh>
          {[0.58, 1.25, 1.92, 2.59].map((by, r) => (
            <group key={`bs-${r}`} position={[0, by, 0.14]}>
              {[-0.48, -0.24, 0, 0.24, 0.48].map((bx, c) => (
                <mesh key={`bk-${r}-${c}`} position={[bx, 0.16, 0]}>
                  <boxGeometry args={[0.16, 0.40 + (c % 2) * 0.07, 0.20]} />
                  <meshStandardMaterial color={JERSEY_PALETTE[(r * 3 + c) % JERSEY_PALETTE.length]} roughness={0.72} />
                </mesh>
              ))}
            </group>
          ))}
        </group>
      ) : null}

      {/* 10. DAĞ ZİRVESİ MANZARASI */}
      {safeMods.includes('mountain_peaks_vista') ? (
        <group>
          {[[-4.5, 2.4, -10.5, 3.2, 5.8], [-1.2, 3.1, -11.8, 3.8, 7.2], [2.4, 2.8, -10.8, 3.5, 6.4], [5.2, 2.2, -10.0, 3.0, 5.4]].map((m, i) => (
            <group key={`mt-${i}`} position={[m[0], m[1], m[2]]}>
              <mesh><coneGeometry args={[m[3], m[4], 6]} /><meshStandardMaterial color={i % 2 === 0 ? '#334155' : '#475569'} roughness={0.9} /></mesh>
              <mesh position={[0, m[4] * 0.32, 0]}><coneGeometry args={[m[3] * 0.36, m[4] * 0.36, 6]} /><meshStandardMaterial color="#F8FAFC" roughness={0.7} /></mesh>
            </group>
          ))}
        </group>
      ) : null}

      {/* 11. ANTİK SÜTUNLAR / HARABELER */}
      {safeMods.includes('ancient_pillars_ruins') ? (
        <group>
          {[-3.6, -2.0, 2.0, 3.6].map((px, i) => (
            <group key={`ap-${i}`} position={[px, 0, -4.6]}>
              <mesh position={[0, 1.8 - (i % 2) * 0.45, 0]}><cylinderGeometry args={[0.26, 0.30, 3.6 - (i % 2) * 0.9, 12]} /><meshStandardMaterial color="#E7E5E4" roughness={0.85} /></mesh>
              <mesh position={[0, 0.14, 0]}><boxGeometry args={[0.72, 0.28, 0.72]} /><meshStandardMaterial color="#D6D3D1" roughness={0.9} /></mesh>
            </group>
          ))}
        </group>
      ) : null}

      {/* 12. YOĞUN ORMAN ÖRTÜSÜ */}
      {safeMods.includes('dense_forest_canopy') ? (
        <group>
          {treeSpecs.map((tr, i) => (
            <group key={`dt-${i}`} position={[tr.x, 0, tr.z]}>
              <mesh position={[0, tr.h * 0.35, 0]}><cylinderGeometry args={[0.14, 0.2, tr.h * 0.7, 8]} /><meshStandardMaterial color="#78350F" roughness={0.9} /></mesh>
              {tr.isPine ? (
                <mesh position={[0, tr.h * 0.85, 0]}><coneGeometry args={[0.92, tr.h * 0.9, 10]} /><meshStandardMaterial color={tr.col} roughness={0.85} /></mesh>
              ) : (
                <mesh position={[0, tr.h * 0.82, 0]}><sphereGeometry args={[0.78, 12, 10]} /><meshStandardMaterial color={tr.col} roughness={0.88} /></mesh>
              )}
            </group>
          ))}
        </group>
      ) : null}

      {/* 13. BİLİM KURGU HOLOGRAM PANELLERİ */}
      {safeMods.includes('sci_fi_holo_panels') ? (
        <group>
          {[-2.8, 2.8].map((px, i) => (
            <group key={`hp-${i}`} position={[px, 2.25, -3.2]} rotation={[0, i === 0 ? 0.28 : -0.28, 0]}>
              <mesh><boxGeometry args={[1.65, 1.15, 0.04]} /><meshStandardMaterial color="#0EA5E9" emissive="#38BDF8" emissiveIntensity={0.65} transparent opacity={0.32} /></mesh>
              <mesh position={[0, 0, 0.03]}><torusGeometry args={[0.38, 0.02, 8, 24]} /><meshBasicMaterial color="#5EEAD4" /></mesh>
            </group>
          ))}
        </group>
      ) : null}

      {/* 14. KAFE BİSTRO DEKOR */}
      {safeMods.includes('cafe_bistro_decor') ? (
        <group>
          {[-3.0, 0, 3.0].map((lx, i) => (
            <group key={`cb-${i}`} position={[lx, 3.45, -2.9]}>
              <mesh><cylinderGeometry args={[0.02, 0.02, 0.9, 6]} /><meshStandardMaterial color="#0F172A" /></mesh>
              <mesh position={[0, -0.5, 0]}><coneGeometry args={[0.32, 0.28, 12]} /><meshStandardMaterial color="#F59E0B" emissive="#FBBF24" emissiveIntensity={0.8} /></mesh>
            </group>
          ))}
        </group>
      ) : null}

      {/* 15. HASTANE MEDİKAL ÜNİTE */}
      {safeMods.includes('hospital_medical_bay') ? (
        <group>
          <mesh position={[-2.2, 1.4, -3.2]}><boxGeometry args={[1.3, 2.1, 0.35]} /><meshStandardMaterial color="#E2E8F0" roughness={0.38} /></mesh>
          <mesh position={[-2.2, 1.9, -3.0]}><boxGeometry args={[0.9, 0.55, 0.04]} /><meshStandardMaterial color="#065F46" emissive="#22C55E" emissiveIntensity={0.55} /></mesh>
        </group>
      ) : null}

      {/* 16. YÜZEN GEZEGENLER */}
      {safeMods.includes('floating_celestial_planets') ? (
        <group>
          <mesh position={[-3.1, 4.3, -9.8]}><sphereGeometry args={[1.05, 22, 18]} /><meshStandardMaterial color="#A855F7" emissive="#6D28D9" emissiveIntensity={0.35} /></mesh>
          <group position={[3.2, 4.6, -10.5]} rotation={[0.3, 0, 0.2]}>
            <mesh><sphereGeometry args={[0.85, 20, 16]} /><meshStandardMaterial color="#F59E0B" /></mesh>
            <mesh rotation={[Math.PI / 2.2, 0, 0]}><torusGeometry args={[1.35, 0.10, 8, 28]} /><meshStandardMaterial color="#FDE68A" /></mesh>
          </group>
        </group>
      ) : null}

      {/* 17. OKYANUS MERCAN RESİFİ */}
      {safeMods.includes('ocean_coral_reef') ? (
        <group>
          {[-3.4, -1.8, 1.8, 3.4].map((rx, i) => (
            <mesh key={`oc-${i}`} position={[rx, 0.75 + (i % 2) * 0.35, -3.8]}>
              <capsuleGeometry args={[0.24, 1.1, 8, 10]} />
              <meshStandardMaterial color={['#F43F5E', '#F97316', '#A855F7', '#14B8A6'][i]} roughness={0.68} />
            </mesh>
          ))}
        </group>
      ) : null}

      {/* 18. ATÖLYE ALET DUVARI */}
      {safeMods.includes('workshop_tools_wall') ? (
        <group position={[0, 2.15, -3.18]}>
          <mesh><boxGeometry args={[3.6, 1.5, 0.10]} /><meshStandardMaterial map={woodTex || undefined} color="#78350F" roughness={0.8} /></mesh>
          {[-1.2, -0.6, 0, 0.6, 1.2].map((tx, i) => (
            <mesh key={`wt-${i}`} position={[tx, 0, 0.08]} rotation={[0, 0, 0.15 * (i % 2 ? 1 : -1)]}>
              <boxGeometry args={[0.12, 0.82, 0.04]} />
              <meshStandardMaterial color="#CBD5E1" metalness={0.82} roughness={0.28} />
            </mesh>
          ))}
        </group>
      ) : null}

      {/* 19. PAZAR TEZGAHLARI & TENTELER */}
      {safeMods.includes('market_stalls_awnings') ? (
        <group>
          {[-3.1, 3.1].map((mx, i) => (
            <group key={`mk-${i}`} position={[mx, 0, -4.15]}>
              <mesh position={[0, 0.55, 0]}><boxGeometry args={[1.85, 1.1, 0.85]} /><meshStandardMaterial color="#92400E" roughness={0.78} /></mesh>
              <mesh position={[0, 2.15, 0.15]} rotation={[0.25, 0, 0]}><boxGeometry args={[2.05, 0.12, 1.25]} /><meshStandardMaterial color={i === 0 ? '#EF4444' : '#0284C7'} roughness={0.62} /></mesh>
              <mesh position={[-0.85, 1.35, -0.35]}><cylinderGeometry args={[0.05, 0.05, 1.6, 8]} /><meshStandardMaterial color="#78350F" /></mesh>
              <mesh position={[0.85, 1.35, -0.35]}><cylinderGeometry args={[0.05, 0.05, 1.6, 8]} /><meshStandardMaterial color="#78350F" /></mesh>
            </group>
          ))}
        </group>
      ) : null}

      {/* 20. DRAMATİK SAHNE SPOT IŞIKLARI */}
      {safeMods.includes('dramatic_stage_spotlights') ? (
        <group>
          {[-2.8, 0, 2.8].map((sx, i) => (
            <group key={`ss-${i}`} position={[sx, 4.95, -2.9]}>
              <mesh><boxGeometry args={[0.42, 0.24, 0.24]} /><meshStandardMaterial color="#0F172A" metalness={0.75} /></mesh>
              <mesh position={[0, -2.35, 0.4]} rotation={[0.16, 0, i === 0 ? 0.24 : (i === 2 ? -0.24 : 0)]}>
                <coneGeometry args={[1.45, 4.8, 16, 1, true]} />
                <meshBasicMaterial color={i === 1 ? '#FDE047' : '#38BDF8'} transparent opacity={0.11} side={2} depthWrite={false} />
              </mesh>
            </group>
          ))}
        </group>
      ) : null}

      {/* 21. LÜKS BULVAR VİTRİNİ & SHOWROOM (Araba / moda / seyahat / alışveriş sahneleri) */}
      {safeMods.includes('luxury_showroom_vitrine') ? (
        <group position={[0, 0, -3.65]}>
          {/* Mimari Koyu Arduvaz & Altın Cephe */}
          <mesh position={[0, 2.0, -0.35]} receiveShadow>
            <boxGeometry args={[9.4, 4.0, 0.65]} />
            <meshStandardMaterial color="#1E293B" roughness={0.42} metalness={0.35} />
          </mesh>
          {/* Altın Korniş & Işıklı Tabela Bandı */}
          <mesh position={[0, 3.62, 0.02]}>
            <boxGeometry args={[9.5, 0.18, 0.28]} />
            <meshStandardMaterial color="#FACC15" metalness={0.85} roughness={0.22} emissive="#CA8A04" emissiveIntensity={0.45} />
          </mesh>
          <mesh position={[0, 3.22, 0.04]}>
            <boxGeometry args={[6.8, 0.34, 0.12]} />
            <meshStandardMaterial color="#0F172A" emissive="#38BDF8" emissiveIntensity={0.55} roughness={0.3} />
          </mesh>
          {/* Sol ve Sağ Geniş Cam Vitrinler */}
          {[-2.4, 2.4].map((vx, vi) => (
            <group key={`vit-${vi}`} position={[vx, 1.45, 0]}>
              {/* Sıcak iç aydınlatmalı vitrin arka duvarı */}
              <mesh position={[0, 0, -0.02]}>
                <boxGeometry args={[3.4, 2.55, 0.08]} />
                <meshStandardMaterial color={vi === 0 ? '#FEF3C7' : '#E0F2FE'} emissive={vi === 0 ? '#FDE68A' : '#7DD3FC'} emissiveIntensity={0.45} roughness={0.5} />
              </mesh>
              {/* Altın vitrin çerçevesi */}
              <mesh position={[-1.72, 0, 0.12]}><boxGeometry args={[0.10, 2.68, 0.18]} /><meshStandardMaterial color="#FACC15" metalness={0.82} roughness={0.24} /></mesh>
              <mesh position={[1.72, 0, 0.12]}><boxGeometry args={[0.10, 2.68, 0.18]} /><meshStandardMaterial color="#FACC15" metalness={0.82} roughness={0.24} /></mesh>
              <mesh position={[0, 1.30, 0.12]}><boxGeometry args={[3.54, 0.10, 0.18]} /><meshStandardMaterial color="#FACC15" metalness={0.82} roughness={0.24} /></mesh>
              <mesh position={[0, -1.26, 0.12]}><boxGeometry args={[3.54, 0.16, 0.24]} /><meshStandardMaterial color="#0F172A" roughness={0.4} /></mesh>
              {/* Şeffaf cam panel */}
              <mesh position={[0, 0, 0.16]}>
                <planeGeometry args={[3.34, 2.46]} />
                <meshStandardMaterial color="#BAE6FD" transparent opacity={0.18} roughness={0.08} metalness={0.25} depthWrite={false} />
              </mesh>
              {vi === 0 ? (
                /* Sol Vitrin: Lüks moda / saat kaideleri & manken büstü */
                <group position={[0, -0.78, 0.06]}>
                  <mesh position={[-0.78, 0.22, 0]}><cylinderGeometry args={[0.28, 0.32, 0.44, 16]} /><meshStandardMaterial color="#0F172A" metalness={0.5} roughness={0.3} /></mesh>
                  <mesh position={[-0.78, 0.62, 0]}><boxGeometry args={[0.32, 0.34, 0.24]} /><meshStandardMaterial color="#DC2626" roughness={0.35} /></mesh>
                  <mesh position={[0.0, 0.32, 0]}><cylinderGeometry args={[0.32, 0.36, 0.64, 16]} /><meshStandardMaterial color="#FACC15" metalness={0.8} roughness={0.25} /></mesh>
                  <mesh position={[0.0, 0.92, 0]}><capsuleGeometry args={[0.16, 0.34, 8, 12]} /><meshStandardMaterial color="#F8FAFC" roughness={0.4} /></mesh>
                  <mesh position={[0.0, 1.32, 0]}><sphereGeometry args={[0.13, 12, 12]} /><meshStandardMaterial color="#FACC15" metalness={0.85} roughness={0.2} /></mesh>
                  <mesh position={[0.80, 0.26, 0]}><cylinderGeometry args={[0.26, 0.30, 0.52, 16]} /><meshStandardMaterial color="#1E293B" /></mesh>
                  <mesh position={[0.80, 0.68, 0]}><boxGeometry args={[0.28, 0.28, 0.28]} /><meshStandardMaterial color="#38BDF8" emissive="#0EA5E9" emissiveIntensity={0.4} /></mesh>
                </group>
              ) : (
                /* Sağ Vitrin: Seyahat / uçak bileti küresi & altın jet silueti */
                <group position={[0, -0.58, 0.06]}>
                  <mesh position={[0, 0.08, 0]}><cylinderGeometry args={[0.42, 0.48, 0.36, 18]} /><meshStandardMaterial color="#0F172A" metalness={0.6} roughness={0.25} /></mesh>
                  <mesh position={[0, 0.68, 0]}><sphereGeometry args={[0.38, 18, 14]} /><meshStandardMaterial color="#0284C7" emissive="#0EA5E9" emissiveIntensity={0.55} roughness={0.3} /></mesh>
                  <mesh position={[0, 0.68, 0]} rotation={[0.5, t * 0.45, 0]}><torusGeometry args={[0.52, 0.025, 8, 28]} /><meshStandardMaterial color="#FACC15" metalness={0.9} roughness={0.18} /></mesh>
                  {/* Altın uçak silueti */}
                  <group position={[0.62, 1.05, 0.04]} rotation={[0, 0, 0.35]}>
                    <mesh><capsuleGeometry args={[0.055, 0.44, 6, 10]} /><meshStandardMaterial color="#FACC15" metalness={0.9} roughness={0.18} /></mesh>
                    <mesh position={[0, 0.02, 0]}><boxGeometry args={[0.56, 0.04, 0.14]} /><meshStandardMaterial color="#FACC15" metalness={0.9} roughness={0.18} /></mesh>
                    <mesh position={[0, -0.22, 0]}><boxGeometry args={[0.24, 0.03, 0.09]} /><meshStandardMaterial color="#FACC15" metalness={0.9} roughness={0.18} /></mesh>
                  </group>
                </group>
              )}
              <pointLight position={[0, 0.85, 0.65]} color={vi === 0 ? '#FEF3C7' : '#BAE6FD'} intensity={1.35} distance={4.5} />
            </group>
          ))}
          {/* Kaldırım ışık babaları */}
          {[-4.2, -0.35, 0.35, 4.2].map((bx, i) => (
            <group key={`bol-${i}`} position={[bx, 0, 0.42]}>
              <mesh position={[0, 0.36, 0]}><cylinderGeometry args={[0.06, 0.07, 0.72, 10]} /><meshStandardMaterial color="#334155" metalness={0.75} roughness={0.28} /></mesh>
              <mesh position={[0, 0.74, 0]}><sphereGeometry args={[0.07, 10, 10]} /><meshStandardMaterial color="#FEF08A" emissive="#FDE047" emissiveIntensity={1.6} /></mesh>
            </group>
          ))}
        </group>
      ) : null}

      {/* Yazar/Direktör Özel Arka Plan 3D Blueprint Objeleri (bgCustomKeys) */}
      {safeBgCustom.map((key, idx) => {
        const bp = customBlueprints && customBlueprints[key];
        if (!bp) return null;
        const slots = [[-2.2, 0, -3.5], [2.2, 0, -3.5], [0, 0, -4.1]];
        return (
          <CustomBlueprintProp3D
            key={`bgc-${key}-${idx}`}
            spec={bp}
            position={slots[idx % slots.length]}
            placement={bp.placement || 'ground'}
            scale={0.95}
            frame={frame}
            fps={fps}
          />
        );
      })}
    </group>
  );
};
