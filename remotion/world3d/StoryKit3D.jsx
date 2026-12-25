import React, { useMemo } from 'react';
import {
  getWoodTexture,
  getWaterRippleTexture,
  getGrassShoreTexture,
  getClayCeramicTexture,
  getPlasterWallTexture,
  getNotebookPageTexture,
  getParchmentTexture
} from './TextureFactory.js';

/**
 * Pillar 4 — Reusable Cinema-Grade 3D Story Kit built on TextureFactory.
 * Every prop sits cleanly on y=0 in local space so GroundedGroup3D / SocketMount3D
 * snaps it flush onto any shore, grass bank, or wooden table.
 */
export const DustMotes3D = ({ count = 22, color = '#FEF08A', localTime = 0, radius = 3.2, yMin = 0.6, yMax = 3.6 }) => {
  const items = useMemo(() => {
    const arr = [];
    for (let i = 0; i < count; i++) {
      arr.push({
        x: Math.sin(i * 12.9898) * radius,
        y: yMin + ((i * 0.61803) % 1) * (yMax - yMin),
        z: Math.cos(i * 78.233) * 2.2 - 0.5,
        s: 0.013 + (i % 4) * 0.005,
        spd: 0.35 + (i % 5) * 0.14
      });
    }
    return arr;
  }, [count, radius, yMin, yMax]);

  return (
    <group>
      {items.map((d, i) => (
        <mesh
          key={i}
          position={[
            d.x + Math.sin(localTime * d.spd + i) * 0.18,
            d.y + Math.cos(localTime * d.spd * 0.8 + i) * 0.14,
            d.z
          ]}
        >
          <sphereGeometry args={[d.s, 6, 6]} />
          <meshBasicMaterial color={color} transparent opacity={0.38 + Math.sin(localTime * 2 + i) * 0.16} />
        </mesh>
      ))}
    </group>
  );
};

export const CandleStick3D = ({ position = [0, 0, 0], localTime = 0, scale = 1 }) => {
  const flick = 1 + Math.sin(localTime * 15) * 0.14 + Math.cos(localTime * 23) * 0.07;
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.02, 0]} castShadow>
        <cylinderGeometry args={[0.11, 0.13, 0.04, 14]} />
        <meshStandardMaterial color="#D97706" metalness={0.8} roughness={0.28} />
      </mesh>
      <mesh position={[0, 0.14, 0]} castShadow>
        <cylinderGeometry args={[0.026, 0.042, 0.22, 12]} />
        <meshStandardMaterial color="#D97706" metalness={0.8} roughness={0.28} />
      </mesh>
      <mesh position={[0, 0.34, 0]} castShadow>
        <cylinderGeometry args={[0.042, 0.046, 0.22, 12]} />
        <meshStandardMaterial color="#FEF3C7" roughness={0.62} />
      </mesh>
      <mesh position={[0, 0.49, 0]} scale={[1, flick, 1]}>
        <coneGeometry args={[0.032, 0.11, 10]} />
        <meshBasicMaterial color="#FDE047" />
      </mesh>
      <pointLight position={[0, 0.56, 0]} color="#FBBF24" intensity={2.2 * flick} distance={6.0} decay={1.6} />
    </group>
  );
};

export const BookRow3D = ({ position = [0, 0, 0], width = 2.4, seed = 1 }) => {
  const palette = ['#7F1D1D', '#1E3A5F', '#14532D', '#581C87', '#78350F', '#9A3412', '#1F2937'];
  const books = useMemo(() => {
    const arr = [];
    let x = -width / 2 + 0.12;
    let i = 0;
    while (x < width / 2 - 0.12) {
      const bw = 0.13 + ((i * 7 + seed * 3) % 4) * 0.028;
      const bh = 0.46 + ((i * 11 + seed * 5) % 5) * 0.048;
      arr.push({ x: x + bw / 2, bw, bh, col: palette[(i + seed) % palette.length], tilt: i === 5 ? 0.08 : 0 });
      x += bw + 0.014;
      i++;
    }
    return arr;
  }, [width, seed]);

  return (
    <group position={position}>
      {books.map((b, i) => (
        <mesh key={i} position={[b.x, b.bh / 2, 0]} rotation={[0, 0, b.tilt]} castShadow receiveShadow>
          <boxGeometry args={[b.bw, b.bh, 0.34]} />
          <meshStandardMaterial color={b.col} roughness={0.74} />
        </mesh>
      ))}
    </group>
  );
};

export const TreeCluster3D = ({ position = [0, 0, 0], scale = 1, variant = 'broadleaf' }) => (
  <group position={position} scale={scale}>
    <mesh position={[0, 0.95, 0]} castShadow>
      <cylinderGeometry args={[0.13, 0.21, 1.9, 10]} />
      <meshStandardMaterial color="#6B3F1D" roughness={0.92} />
    </mesh>
    {variant === 'cypress' ? (
      <>
        <mesh position={[0, 2.35, 0]} castShadow><coneGeometry args={[0.56, 2.6, 10]} /><meshStandardMaterial color="#166534" roughness={0.88} /></mesh>
        <mesh position={[0, 3.1, 0]} castShadow><coneGeometry args={[0.38, 1.4, 10]} /><meshStandardMaterial color="#15803D" roughness={0.88} /></mesh>
      </>
    ) : (
      <>
        <mesh position={[0, 2.15, 0]} castShadow><sphereGeometry args={[0.88, 14, 12]} /><meshStandardMaterial color="#16A34A" roughness={0.86} /></mesh>
        <mesh position={[0.42, 2.55, 0.14]} castShadow><sphereGeometry args={[0.56, 12, 10]} /><meshStandardMaterial color="#22C55E" roughness={0.86} /></mesh>
        <mesh position={[-0.36, 2.42, -0.10]} castShadow><sphereGeometry args={[0.48, 12, 10]} /><meshStandardMaterial color="#15803D" roughness={0.86} /></mesh>
      </>
    )}
  </group>
);

export const AnatolianCottage3D = ({ position = [0, 0, 0], rotationY = 0, scale = 1 }) => {
  const plaster = useMemo(() => getPlasterWallTexture('#F5EFE1'), []);
  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
      <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.9, 1.44, 1.5]} />
        <meshStandardMaterial map={plaster} roughness={0.88} />
      </mesh>
      {/* Timber cross beams */}
      <mesh position={[0, 0.08, 0.76]}><boxGeometry args={[1.94, 0.16, 0.06]} /><meshStandardMaterial color="#78350F" roughness={0.84} /></mesh>
      <mesh position={[0, 1.38, 0.76]}><boxGeometry args={[1.94, 0.12, 0.06]} /><meshStandardMaterial color="#78350F" roughness={0.84} /></mesh>
      {/* Pitched terracotta tile roof */}
      <mesh position={[0, 1.92, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[1.65, 1.05, 4]} />
        <meshStandardMaterial color="#B45309" roughness={0.78} />
      </mesh>
      {/* Arched oak door & warm windows */}
      <mesh position={[0, 0.42, 0.76]}><boxGeometry args={[0.42, 0.84, 0.06]} /><meshStandardMaterial color="#5C3A21" roughness={0.8} /></mesh>
      {[-0.56, 0.56].map((wx, i) => (
        <mesh key={i} position={[wx, 0.86, 0.76]}>
          <boxGeometry args={[0.30, 0.34, 0.06]} />
          <meshStandardMaterial color="#FEF08A" emissive="#F59E0B" emissiveIntensity={0.28} />
        </mesh>
      ))}
    </group>
  );
};

export const ClayYogurtBowl3D = ({ position = [0, 0, 0], scale = 1, fillLevel = 1.0, showSpoon = true }) => {
  const clayTex = useMemo(() => getClayCeramicTexture('#B45309'), []);
  return (
    <group position={position} scale={scale}>
      {/* Soft dark ground contact shadow so clay bowl never reads as floating */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, 0]}>
        <circleGeometry args={[0.30, 20]} />
        <meshBasicMaterial color="#090D16" transparent opacity={0.32} />
      </mesh>
      {/* Tapered sculpted clay bowl sitting flush at y=0 */}
      <mesh position={[0, 0.16, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.28, 0.16, 0.32, 24]} />
        <meshStandardMaterial map={clayTex} roughness={0.72} />
      </mesh>
      {/* Thick rounded rim */}
      <mesh position={[0, 0.32, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[0.275, 0.028, 12, 28]} />
        <meshStandardMaterial color="#92400E" roughness={0.65} />
      </mesh>
      {/* Creamy white yogurt fill inside */}
      {fillLevel > 0.05 ? (
        <mesh position={[0, 0.29 + fillLevel * 0.04, 0]} scale={[1, 0.32, 1]}>
          <sphereGeometry args={[0.245, 22, 14]} />
          <meshStandardMaterial color="#FFFDF7" roughness={0.22} />
        </mesh>
      ) : null}
      {/* Optional wooden spoon resting cleanly inside */}
      {showSpoon ? (
        <group position={[0.10, 0.38, 0.02]} rotation={[0, 0, -0.46]}>
          <mesh castShadow><cylinderGeometry args={[0.018, 0.024, 0.42, 10]} /><meshStandardMaterial color="#D97706" roughness={0.58} /></mesh>
          <mesh position={[0, -0.20, 0]} scale={[1.1, 0.55, 1.4]}><sphereGeometry args={[0.052, 10, 8]} /><meshStandardMaterial color="#FFFDF7" roughness={0.25} /></mesh>
        </group>
      ) : null}
    </group>
  );
};

export const WoodenLadle3D = ({ position = [0, 0, 0], rotation = [0, 0, 0], scale = 1, yogurtTip = true }) => (
  <group position={position} rotation={rotation} scale={scale}>
    <mesh position={[0, 0.28, 0]} castShadow>
      <cylinderGeometry args={[0.018, 0.024, 0.68, 10]} />
      <meshStandardMaterial color="#B45309" roughness={0.62} />
    </mesh>
    <mesh position={[0, -0.06, 0.02]} scale={[1.15, 0.65, 1.4]} castShadow>
      <sphereGeometry args={[0.072, 14, 10]} />
      <meshStandardMaterial color="#92400E" roughness={0.60} />
    </mesh>
    {yogurtTip ? (
      <mesh position={[0, -0.032, 0.02]} scale={[0.92, 0.45, 1.15]}>
        <sphereGeometry args={[0.062, 12, 8]} />
        <meshStandardMaterial color="#FFFDF7" roughness={0.22} />
      </mesh>
    ) : null}
  </group>
);

export const OpenNotebook3D = ({ position = [0, 0, 0], rotation = [0, 0, 0], scale = 1, redLineGlow = false, highlightStep = 10 }) => {
  const pageTex = useMemo(() => getNotebookPageTexture({ withWriting: true, redLineGlow, highlightStep }), [redLineGlow, highlightStep]);
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh position={[0, 0.012, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.28, 0.024, 0.88]} />
        <meshStandardMaterial color="#1E293B" roughness={0.62} />
      </mesh>
      <mesh position={[-0.31, 0.028, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[0.58, 0.80]} />
        <meshStandardMaterial map={pageTex} roughness={0.78} />
      </mesh>
      <mesh position={[0.31, 0.028, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[0.58, 0.80]} />
        <meshStandardMaterial map={pageTex} roughness={0.78} />
      </mesh>
    </group>
  );
};

export const ParchmentScroll3D = ({ position = [0, 0, 0], rotation = [0, 0, 0], scale = 1, chewedEdge = false, withInkLine = false, drawStep = 10 }) => {
  const tex = useMemo(() => getParchmentTexture({ chewedEdge, withInkLine, drawStep, withCalligraphy: true }), [chewedEdge, withInkLine, drawStep]);
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh position={[0, 0.008, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[1.04, 1.24]} />
        <meshStandardMaterial map={tex} roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.048, -0.60]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.048, 0.048, 1.12, 12]} />
        <meshStandardMaterial color="#E6CFA0" roughness={0.82} />
      </mesh>
      <mesh position={[0, 0.048, 0.60]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.048, 0.048, 1.12, 12]} />
        <meshStandardMaterial color="#E6CFA0" roughness={0.82} />
      </mesh>
    </group>
  );
};

export const Campfire3D = ({ position = [0, 0, 0], localTime = 0, scale = 1 }) => {
  const flick = 1 + Math.sin(localTime * 16) * 0.16;
  return (
    <group position={position} scale={scale}>
      {[0, 1.05, 2.1].map((ang, i) => (
        <mesh key={i} position={[0, 0.07, 0]} rotation={[0, ang, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.06, 0.07, 0.56, 8]} />
          <meshStandardMaterial color="#5C3A21" roughness={0.92} />
        </mesh>
      ))}
      <mesh position={[0, 0.28, 0]} scale={[1, flick, 1]}>
        <coneGeometry args={[0.18, 0.42, 10]} />
        <meshBasicMaterial color="#F97316" />
      </mesh>
      <mesh position={[0, 0.24, 0]} scale={[0.7, flick * 0.85, 0.7]}>
        <coneGeometry args={[0.14, 0.30, 10]} />
        <meshBasicMaterial color="#FDE047" />
      </mesh>
      <pointLight position={[0, 0.65, 0]} color="#FB923C" intensity={2.4 * flick} distance={6.5} />
    </group>
  );
};

/**
 * Full-bleed Anatolian Lake Shore backdrop — zero trees in the water, zero shadow acne,
 * animated yogurt swirl ripples optional for lakeside storytelling!
 */
export const LakeShoreBackdrop3D = ({
  localTime = 0,
  mood = 'bright_day',
  yogurtRipple = false,
  ripplePos = [0.0, 0.015, -1.35]
}) => {
  const waterTex = useMemo(() => getWaterRippleTexture('#0EA5E9', '#E0F2FE', 3, 2), []);
  const bankTex = useMemo(() => getGrassShoreTexture('#65A30D', '#E7C98A'), []);
  const isGolden = mood === 'golden' || mood === 'sunset';
  const skyCol = isGolden ? '#FCD34D' : (mood === 'night' ? '#0F172A' : '#7DD3FC');
  const fogCol = isGolden ? '#FDE68A' : (mood === 'night' ? '#1E293B' : '#BAE6FD');
  const dirCol = isGolden ? '#FED7AA' : '#FFFBEB';

  return (
    <group>
      <color attach="background" args={[skyCol]} />
      <fog attach="fog" args={[fogCol, 11, 32]} />
      <hemisphereLight args={[isGolden ? '#FEF3C7' : '#FFFFFF', '#65A30D', isGolden ? 1.15 : 1.32]} />
      <directionalLight
        position={[isGolden ? -5.0 : 4.5, isGolden ? 4.2 : 8.5, 5.5]}
        intensity={isGolden ? 1.95 : 1.75}
        color={dirCol}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0005}
        shadow-normalBias={0.04}
      />

      {/* Sun glow disk + warm soft outer halo */}
      <group position={[isGolden ? -2.8 : 2.3, isGolden ? 3.9 : 5.6, -18]}>
        <mesh>
          <sphereGeometry args={[isGolden ? 2.45 : 1.75, 18, 14]} />
          <meshBasicMaterial color={isGolden ? '#FDE68A' : '#FEF9C3'} transparent opacity={0.34} depthWrite={false} />
        </mesh>
        <mesh>
          <sphereGeometry args={[isGolden ? 1.55 : 1.05, 18, 14]} />
          <meshBasicMaterial color={isGolden ? '#FEF08A' : '#FFFBEB'} />
        </mesh>
      </group>

      {/* Soft stylized daytime clouds */}
      {!mood.includes('night') ? [
        [-3.8, 5.4, -17.5, 0.95],
        [0.4, 6.2, -18.2, 0.72],
        [4.1, 4.9, -17.8, 0.85]
      ].map(([cx, cy, cz, cs], ci) => (
        <group key={`cl-${ci}`} position={[cx + Math.sin(localTime * 0.16 + ci * 2) * 0.35, cy, cz]} scale={cs}>
          <mesh position={[-0.65, -0.08, 0]} scale={[1.15, 0.68, 0.6]}><sphereGeometry args={[0.62, 10, 8]} /><meshBasicMaterial color={isGolden ? '#FEF3C7' : '#FFFFFF'} transparent opacity={0.86} /></mesh>
          <mesh position={[0, 0.14, 0]} scale={[1.25, 0.82, 0.65]}><sphereGeometry args={[0.72, 10, 8]} /><meshBasicMaterial color={isGolden ? '#FFFBEB' : '#FFFFFF'} transparent opacity={0.92} /></mesh>
          <mesh position={[0.72, -0.06, 0]} scale={[1.1, 0.62, 0.6]}><sphereGeometry args={[0.58, 10, 8]} /><meshBasicMaterial color={isGolden ? '#FEF3C7' : '#FFFFFF'} transparent opacity={0.86} /></mesh>
        </group>
      )) : null}

      {/* Grassy-to-sandy shore foreground (z from -0.95 to +7.5) — trees stay strictly here! */}
      <mesh position={[0, 0, 2.85]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[28, 7.6]} />
        <meshStandardMaterial map={bankTex} roughness={0.90} />
      </mesh>

      {/* Sparkling blue lake water surface (z <= -0.95) */}
      <mesh position={[0, -0.025, -10.5]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[36, 19.2]} />
        <meshStandardMaterial
          map={waterTex}
          color={isGolden ? '#0284C7' : '#0EA5E9'}
          roughness={0.18}
          metalness={0.28}
        />
      </mesh>

      {/* Subtle animated white shimmer ripples */}
      {[[-3.4, -3.1, 2.3], [1.9, -4.6, 2.8], [-0.9, -6.6, 3.6], [3.6, -8.3, 2.6]].map(([rx, rz, rw], i) => (
        <mesh key={`sh-${i}`} position={[rx + Math.sin(localTime * 0.9 + i) * 0.22, 0.004, rz]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[rw, 0.14]} />
          <meshBasicMaterial color={isGolden ? '#FEF3C7' : '#E0F2FE'} transparent opacity={0.44} />
        </mesh>
      ))}

      {/* Optional expanding milky white yogurt swirl rings strictly INSIDE lake water */}
      {yogurtRipple ? [0, 1, 2].map((ri) => {
        const phase = (localTime * 0.68 + ri * 0.33) % 1;
        const r = 0.16 + phase * 0.64;
        const safeZ = Math.min(-1.85, ripplePos[2]);
        return (
          <mesh key={`yr-${ri}`} position={[ripplePos[0], ripplePos[1], safeZ]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[r, r + 0.075, 28]} />
            <meshBasicMaterial color="#FFFDF7" transparent opacity={(1 - phase) * 0.80} />
          </mesh>
        );
      }) : null}

      {/* Distant blue-tinted mountain ridge silhouettes for atmospheric depth */}
      {[[-10.5, 2.2, -24.5, 5.8, 4.6], [-3.2, 2.9, -25.8, 7.2, 5.8], [4.5, 2.4, -24.8, 6.2, 5.0], [11.2, 2.6, -25.5, 5.9, 5.2]].map(([mx, my, mz, mw, mh], mi) => (
        <mesh key={`mt-${mi}`} position={[mx, my, mz]} scale={[1.35, 1.0, 0.45]}>
          <coneGeometry args={[mw * 0.75, mh, 6]} />
          <meshStandardMaterial color={isGolden ? '#92400E' : (mood === 'night' ? '#1E293B' : '#64748B')} roughness={0.96} transparent opacity={isGolden ? 0.52 : 0.42} />
        </mesh>
      ))}

      {/* Subtle golden sun reflection shimmer path across the lake */}
      {[0, 1, 2, 3, 4].map((gi) => (
        <mesh key={`sr-${gi}`} position={[(isGolden ? -1.1 : 0.85) + Math.sin(localTime * 1.1 + gi) * 0.14, -0.012, -2.5 - gi * 1.9]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1.65 - gi * 0.16, 0.22]} />
          <meshBasicMaterial color={isGolden ? '#FDE68A' : '#FEF9C3'} transparent opacity={isGolden ? 0.34 - gi * 0.04 : 0.20 - gi * 0.025} depthWrite={false} />
        </mesh>
      ))}

      {/* Distant far bank shoreline strip so Anatolian cottages visibly sit on land */}
      <mesh position={[0, 0.04, -13.6]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[38, 6.2]} />
        <meshStandardMaterial color={isGolden ? '#4D7C0F' : '#16A34A'} roughness={0.95} />
      </mesh>

      {/* Distant rolling gentle hills across the lake (receiveShadow=false prevents shadow acne!) */}
      {[[-6.8, -16.8, 4.6, '#15803D'], [-1.1, -18.0, 5.2, '#22C55E'], [4.8, -17.2, 4.8, '#15803D'], [10.0, -17.8, 4.6, '#166534']].map(([hx, hz, hr, hc], i) => (
        <mesh key={`hl-${i}`} position={[hx, 0.85, hz]} scale={[1.55, 0.56, 0.80]}>
          <sphereGeometry args={[hr * 0.68, 18, 12]} />
          <meshStandardMaterial color={hc} roughness={0.94} />
        </mesh>
      ))}

      {/* Visible charming Anatolian cottages & cypress trees on the far lakefront */}
      <AnatolianCottage3D position={[-2.35, 0.04, -11.4]} rotationY={0.34} scale={0.92} />
      <AnatolianCottage3D position={[2.25, 0.04, -11.8]} rotationY={-0.36} scale={0.86} />
      <TreeCluster3D position={[-3.85, 0.04, -11.8]} scale={0.82} variant="cypress" />
      <TreeCluster3D position={[-0.75, 0.04, -12.6]} scale={0.74} variant="broadleaf" />
      <TreeCluster3D position={[3.75, 0.04, -11.6]} scale={0.86} variant="cypress" />

      {/* Rustic wooden dock pilings & shoreline fence posts on outer edges */}
      {[[-2.95, -0.78, 0.56], [-2.95, -1.55, 0.48], [2.98, -0.82, 0.54], [3.55, -0.42, 0.62]].map(([px, pz, ph], pi) => (
        <mesh key={`dk-${pi}`} position={[px, ph / 2 - 0.04, pz]} castShadow receiveShadow>
          <cylinderGeometry args={[0.065, 0.075, ph, 8]} />
          <meshStandardMaterial color="#78350F" roughness={0.88} />
        </mesh>
      ))}
      <mesh position={[-2.95, 0.06, -1.16]} castShadow receiveShadow>
        <boxGeometry args={[0.52, 0.06, 1.05]} />
        <meshStandardMaterial color="#92400E" roughness={0.85} />
      </mesh>

      {/* Shore smooth pebbles & swaying reeds right along water boundary z ≈ -0.82 */}
      {[[-2.55, -0.68, 0.24], [-1.95, -0.86, 0.16], [2.25, -0.76, 0.26], [2.75, -0.58, 0.18]].map(([sx, sz, sr], i) => (
        <mesh key={`st-${i}`} position={[sx, sr * 0.34, sz]} scale={[1.3, 0.6, 1.0]} castShadow receiveShadow>
          <sphereGeometry args={[sr, 12, 10]} />
          <meshStandardMaterial color={i % 2 === 0 ? '#78716C' : '#94A3B8'} roughness={0.9} />
        </mesh>
      ))}
      {[[-2.85, -0.82], [-2.68, -0.92], [2.52, -0.86], [2.74, -0.78]].map(([rx, rz], i) => (
        <group key={`rd-${i}`} position={[rx, 0, rz]} rotation={[0, 0, Math.sin(localTime * 1.4 + i) * 0.05]}>
          <mesh position={[0, 0.52, 0]}><cylinderGeometry args={[0.02, 0.028, 1.04, 6]} /><meshStandardMaterial color="#4D7C0F" roughness={0.86} /></mesh>
          <mesh position={[0, 0.98, 0]}><capsuleGeometry args={[0.04, 0.15, 4, 8]} /><meshStandardMaterial color="#713F12" roughness={0.92} /></mesh>
        </group>
      ))}

      {/* Foreground grass tufts & wildflowers (outer edges only — never occlude actors!) */}
      {[
        [-2.25, 1.55, '#FACC15'], [-1.72, 2.25, '#FB7185'], [-2.55, 2.65, '#FFFFFF'],
        [2.15, 1.62, '#F472B6'], [1.85, 2.38, '#FACC15'], [2.55, 2.15, '#FFFFFF']
      ].map(([fx, fz, fc], fi) => (
        <group key={`fg-${fi}`} position={[fx, 0, fz]}>
          <mesh position={[-0.06, 0.10, 0]} rotation={[0, 0, 0.25]}><coneGeometry args={[0.035, 0.22, 5]} /><meshStandardMaterial color="#4D7C0F" roughness={0.85} /></mesh>
          <mesh position={[0.05, 0.12, 0.03]} rotation={[0, 0, -0.22]}><coneGeometry args={[0.035, 0.26, 5]} /><meshStandardMaterial color="#65A30D" roughness={0.85} /></mesh>
          <mesh position={[0, 0.22, 0]}><sphereGeometry args={[0.042, 8, 8]} /><meshStandardMaterial color={fc} roughness={0.5} /></mesh>
        </group>
      ))}

      {/* Framing trees STRICTLY on grassy bank (z >= -0.45 — NEVER inside the lake water!) */}
      <TreeCluster3D position={[-3.35, 0, -0.25]} scale={1.08} variant="broadleaf" />
      <TreeCluster3D position={[-4.25, 0, -0.05]} scale={0.92} variant="cypress" />
      <TreeCluster3D position={[3.45, 0, -0.35]} scale={1.02} variant="broadleaf" />
      <TreeCluster3D position={[4.25, 0, -0.10]} scale={0.88} variant="cypress" />

      <DustMotes3D count={18} color={isGolden ? '#FEF08A' : '#FFFFFF'} localTime={localTime} radius={3.2} yMin={0.8} yMax={3.4} />
    </group>
  );
};
