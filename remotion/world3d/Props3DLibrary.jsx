import React, { useMemo } from 'react';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { getBrickWallTexture, getScreenDisplayTexture, getPhoneNotificationTexture, getEarthDetailedTexture, getEarthCloudsTexture } from './Textures3D.js';

function easeOutBack(x) {
  const t = Math.max(0, Math.min(1, x));
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

/**
 * Gemini veya kullanıcı tarafından üretilen JSON blok/geometri tariflerini gerçek 3D objeye dönüştürür.
 */
export const CustomBlueprintProp3D = ({
  spec,
  position = [0, 1.8, 0],
  placement = null,
  rotationY = 0,
  animAction = 'none',
  interactionProgress = 0,
  triggered = false,
  scale = 1,
  frame = 0,
  fps = 30
}) => {
  if (!spec || !Array.isArray(spec.parts) || !spec.parts.length) return null;
  const t = Math.max(0, Number(frame) || 0) / Math.max(1, Number(fps) || 30);
  const effPlacement = placement || spec.placement || 'floating';
  const isAnchored = effPlacement === 'ground' || effPlacement === 'tabletop' || effPlacement === 'wall';
  const ip = Math.max(0, Math.min(1, Number(interactionProgress) || 0));
  const pop = isAnchored ? 1 : easeOutBack(Math.min(1, t / 0.45));
  const bob = (!isAnchored && spec.floatBob !== false) ? Math.sin(t * 2.4) * 0.08 : 0;
  const rotY = isAnchored ? Number(rotationY || 0) : (Number(rotationY || 0) + Number(spec.spinSpeed || 0) * t);
  const finalScale = scale * (Number(spec.scale) || 1) * (0.4 + 0.6 * pop);

  const liftY = useMemo(() => {
    if (!isAnchored || effPlacement === 'wall' || !spec || !Array.isArray(spec.parts) || !spec.parts.length) return 0;
    let lowest = Infinity;
    for (const pt of spec.parts) {
      const py = (Array.isArray(pt.pos) ? Number(pt.pos[1]) : 0) || 0;
      const sy = (Array.isArray(pt.size) ? Number(pt.size[1]) : 0.4) || 0.4;
      lowest = Math.min(lowest, py - sy * 0.5);
    }
    return Number.isFinite(lowest) && lowest < 0 ? -lowest : 0;
  }, [isAnchored, spec]);

  return (
    <group position={[position[0], position[1] + bob, position[2]]} rotation={[0, rotY, 0]} scale={finalScale}>
      {spec.lightColor && Number(spec.lightIntensity) > 0 ? (
        <pointLight position={[0, 0.65, 0.45]} color={spec.lightColor} intensity={Number(spec.lightIntensity)} distance={5.2} />
      ) : null}
      <group position={[0, liftY, 0]}>
      {spec.parts.map((part, idx) => {
        const s = part.size || [0.4, 0.4, 0.4];
        const anim = part.anim || 'none';
        const pRot = [...(part.rot || [0, 0, 0])];
        const pPos = [...(part.pos || [0, 0, 0])];
        let pScale = [1, 1, 1];
        let effOpacity = part.opacity != null ? part.opacity : 1;

        if (anim === 'spin') pRot[1] += t * 2.2;
        else if (anim === 'bob') pPos[1] += Math.sin(t * 3.2 + idx) * 0.07;
        else if (anim === 'pulse') {
          const ps = 1 + Math.sin(t * 5 + idx) * 0.08;
          pScale = [ps, ps, ps];
        } else if (anim === 'swing') pRot[2] += Math.sin(t * 3.5 + idx) * 0.2;
        else if (anim === 'flicker') {
          const fy = 1 + Math.sin(t * 16 + idx * 1.7) * 0.18;
          const fx = 1 + Math.cos(t * 13 + idx) * 0.08;
          pScale = [fx, fy, fx];
        } else if (anim === 'steam_rise') {
          const lift = (t * 0.65 + idx * 0.28) % 1;
          pPos[1] += lift * 0.58;
          pPos[0] += Math.sin(t * 2.5 + idx) * 0.05;
          const scSteam = 0.8 + lift * 0.55;
          pScale = [scSteam, scSteam, scSteam];
          effOpacity = effOpacity * (1 - lift);
        } else if (anim === 'open_lid') {
          const lidActive = animAction === 'none' || animAction === 'open_lid' || animAction === 'door_open';
          if (lidActive) pRot[0] -= Math.min(1.4, t * 2.1);
        } else if (anim === 'wheel_spin') {
          pRot[2] -= t * 4.5;
        } else if (anim === 'trot') {
          pRot[2] += Math.sin(t * 9.0 + idx * Math.PI) * 0.35;
        }

        const partRole = String(part.partRole || '').toLowerCase();
        let dynEmissive = part.emissive || '#000000';
        let dynEmissiveIntensity = part.emissiveIntensity || 0;
        if (anim === 'press_button' || partRole === 'button') {
          const pressCurve = ip > 0 ? Math.sin(Math.min(1, ip) * Math.PI) : 0;
          const heldDepth = triggered ? 0.004 : 0;
          pPos[2] -= Math.max(heldDepth, 0.014 * pressCurve);
          if (pressCurve > 0.25 || triggered) {
            dynEmissive = part.emissive || '#38BDF8';
            dynEmissiveIntensity = Math.max(dynEmissiveIntensity, 0.45 + 1.35 * Math.max(pressCurve, triggered ? 0.65 : 0));
          }
        } else if (anim === 'toggle_rocker' || partRole === 'rocker_switch') {
          const flipT = triggered ? 1 : Math.max(0, Math.min(1, ip * 1.35));
          pRot[0] = -0.24 + 0.48 * flipT;
          if (flipT > 0.5) {
            dynEmissive = part.emissive || '#FEF08A';
            dynEmissiveIntensity = Math.max(dynEmissiveIntensity, 0.28 + 0.35 * (flipT - 0.5));
          }
        } else if (anim === 'turn_handle' || partRole === 'handle') {
          const turnT = triggered ? Math.max(ip, 0.55) : ip;
          pRot[2] -= 0.48 * turnT;
        }

        const sphereMax = Math.max(0.01, s[0], s[1], s[2]);
        const meshScale = part.shape === 'sphere'
          ? [pScale[0] * (s[0] / sphereMax), pScale[1] * (s[1] / sphereMax), pScale[2] * (s[2] / sphereMax)]
          : pScale;
        const cylTop = part.radiusTop != null ? Number(part.radiusTop) : s[0] * 0.5;
        const cylBottom = part.radiusBottom != null ? Number(part.radiusBottom) : s[0] * 0.5;

        return (
          <mesh key={idx} position={pPos} rotation={pRot} scale={meshScale} castShadow receiveShadow>
            {part.shape === 'sphere' ? (
              <sphereGeometry args={[sphereMax * 0.5, 20, 16]} />
            ) : part.shape === 'cylinder' ? (
              <cylinderGeometry args={[cylTop, cylBottom, s[1], 18]} />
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
              emissive={dynEmissive}
              emissiveIntensity={dynEmissiveIntensity}
              transparent={effOpacity < 1}
              opacity={effOpacity}
              depthWrite={effOpacity >= 0.85}
            />
          </mesh>
        );
      })}
      </group>
    </group>
  );
};

/**
 * 60 El Yapımı, PBR Materyalli ve Animasyonlu 3D Sahne Propu (5 Niş Tam Kapsam).
 */
const GROUND_BUILT_PROP_IDS = new Set([
  'dining_table_set_3d',
  'black_briefcase_3d',
  'bank_deeds_papers_3d',
  'luxury_sedan_3d',
  'old_rusty_car_3d',
  'luxury_sports_car_3d',
  'horse_3d',
  'fireplace_hearth_3d',
  'cooking_pot_stove_3d',
  'wooden_doorway_3d',
  'grocery_shelf_coupons_3d',
  'great_wall_section_3d',
  'lightning_rod_tower',
  'gift_box_3d',
  'camera_cinema_3d',
  'glowing_brain',
  'custom'
]);

const PROP_ANCHOR_HALF_HEIGHT = {
  football_ball_3d: 0.38,
  trophy_gold_3d: 0.44,
  smartphone_alert: 0.44,
  coffee_cup_steam: 0.25,
  lightbulb_glow: 0.44,
  earth_globe_3d: 0.48,
  planet_saturn_3d: 0.45,
  heart_pulsing_3d: 0.34,
  crown_gold_3d: 0.28,
  diamond_gem_3d: 0.40,
  book_open_3d: 0.16,
  goldfish_bowl_3d: 0.38,
  beanie_pompom_3d: 0.32,
  viking_helmet_3d: 0.32,
  clock_floating: 0.44,
  cash_stack_3d: 0.18,
  gold_coin_stack_3d: 0.22,
  megaphone_3d: 0.34,
  microscope_3d: 0.40,
  telescope_3d: 0.38,
  scale_balance_3d: 0.42,
  hourglass_3d: 0.48,
  battery_charging_3d: 0.38,
  lock_padlock_3d: 0.36,
  key_gold_3d: 0.34,
  shield_metallic: 0.54,
  sword_medieval_3d: 0.52,
  superhero_mask_3d: 0.28,
  rocket_3d: 0.52,
  ufo_saucer_3d: 0.26,
  whale_3d: 0.30,
  volcano_3d: 0.36,
  pyramid_3d: 0.36,
  ship_sailing_3d: 0.30,
  dna_helix_3d: 0.48,
  fire_flame_3d: 0.39
};

const HologramWrapper3D = ({ position = [0, 1.5, 0], t = 0, accentColor = '#38BDF8', children }) => {
  const pulse = 1 + Math.sin(t * 3.8) * 0.04;
  return (
    <group position={[position[0], position[1], position[2]]}>
      {/* Yukarı doğru süzülen yarı saydam hologram ışık konisi */}
      <mesh position={[0, -0.45, 0]}>
        <coneGeometry args={[0.78, 1.05, 24, 1, true]} />
        <meshBasicMaterial color={accentColor} transparent opacity={0.14} side={2} depthWrite={false} />
      </mesh>
      {/* Projeksiyon taban halkası */}
      <mesh position={[0, -0.94, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.42, 0.025, 10, 32]} />
        <meshStandardMaterial color={accentColor} emissive={accentColor} emissiveIntensity={1.9} />
      </mesh>
      {/* İki ters yönde dönen yörünge halkası */}
      <mesh rotation={[Math.PI / 2.6, t * 0.65, 0]} scale={[pulse, pulse, pulse]}>
        <torusGeometry args={[0.78, 0.014, 8, 40]} />
        <meshStandardMaterial color={accentColor} emissive={accentColor} emissiveIntensity={1.55} transparent opacity={0.78} />
      </mesh>
      <mesh rotation={[Math.PI / 1.9, -t * 0.5, 0.48]}>
        <torusGeometry args={[0.92, 0.010, 8, 40]} />
        <meshStandardMaterial color="#FDE047" emissive="#FDE047" emissiveIntensity={1.1} transparent opacity={0.58} />
      </mesh>
      <pointLight position={[0, 0.1, 0.3]} color={accentColor} intensity={1.45} distance={4.5} />
      {children}
    </group>
  );
};

const HeroProp3DInner = ({
  propId = 'lightbulb_glow',
  customSpec = null,
  badge = '',
  label = 'INSIGHT',
  subtitle = '',
  accentColor = '#FACC15',
  position = [0, 1.85, 0],
  moveTo = null,
  moveWindow = [0, 0.6],
  rotationY = 0,
  animAction = 'none',
  placement = 'floating',
  renderStyle = 'solid',
  phoneTheme = 'generic',
  phoneTime = '09:41',
  triggerAtPct = 0.30,
  appearAtPct = 0,
  interactionProgress = 0,
  triggered = false,
  scale = 1,
  frame = 0,
  fps = 30,
  durationFrames = 90
}) => {
  const f = Math.max(0, Number(frame) || 0);
  const durF = Math.max(15, Number(durationFrames) || 90);
  const t = f / Math.max(1, Number(fps) || 30);
  const isHolo = String(renderStyle || 'solid').toLowerCase() === 'hologram';
  const earthTex = useMemo(() => (propId === 'earth_globe_3d' ? getEarthDetailedTexture() : null), [propId]);
  const cloudTex = useMemo(() => (propId === 'earth_globe_3d' ? getEarthCloudsTexture() : null), [propId]);

  const prog = f / durF;
  const effAppear = Math.max(0, Math.min(0.95, Number(appearAtPct) || 0));
  const effTrig = Math.max(0, Math.min(0.98, Number(triggerAtPct) || 0.30));
  const actionElapsedSec = Math.max(0, (prog - effTrig) * (durF / Math.max(1, Number(fps) || 30)));
  const mw0 = Array.isArray(moveWindow) ? Math.max(0, Math.min(0.95, Number(moveWindow[0]) || 0)) : 0;
  const mw1 = Array.isArray(moveWindow) ? Math.max(mw0 + 0.05, Math.min(1, Number(moveWindow[1]) || 0.6)) : 0.6;
  const hasMove = Array.isArray(moveTo) && moveTo.length >= 3;
  const rawMoveT = hasMove ? Math.max(0, Math.min(1, (prog - mw0) / (mw1 - mw0))) : 0;
  const smoothMoveT = rawMoveT < 0.5
    ? 4 * rawMoveT * rawMoveT * rawMoveT
    : 1 - Math.pow(-2 * rawMoveT + 2, 3) / 2;
  const arcLift = (hasMove && placement === 'tabletop') ? Math.sin(smoothMoveT * Math.PI) * 0.14 : 0;
  const effPos = hasMove
    ? [
        (Number(position[0]) || 0) + ((Number(moveTo[0]) || 0) - (Number(position[0]) || 0)) * smoothMoveT,
        (Number(position[1]) || 0) + ((Number(moveTo[1]) || 0) - (Number(position[1]) || 0)) * smoothMoveT + arcLift,
        (Number(position[2]) || 0) + ((Number(moveTo[2]) || 0) - (Number(position[2]) || 0)) * smoothMoveT
      ]
    : position;

  if (customSpec && Array.isArray(customSpec.parts) && customSpec.parts.length) {
    const innerCustom = (
      <CustomBlueprintProp3D
        spec={customSpec}
        position={isHolo ? [0, 0, 0] : effPos}
        placement={placement}
        rotationY={rotationY}
        animAction={animAction}
        interactionProgress={interactionProgress}
        triggered={triggered}
        scale={scale}
        frame={frame}
        fps={fps}
      />
    );
    return isHolo ? (
      <HologramWrapper3D position={effPos} t={t} accentColor={accentColor === '#FACC15' ? '#38BDF8' : accentColor}>
        {innerCustom}
      </HologramWrapper3D>
    ) : innerCustom;
  }

  const wrapHolo = (node, rawPos) => {
    if (!isHolo) return node;
    return (
      <HologramWrapper3D position={rawPos} t={t} accentColor={accentColor === '#FACC15' ? '#38BDF8' : accentColor}>
        {node}
      </HologramWrapper3D>
    );
  };

  const pop = easeOutBack(Math.min(1, t / 0.4));
  const bob = placement === 'floating' ? Math.sin(t * 2.5) * 0.06 : 0;
  const sc = placement === 'ground' ? scale : scale * (0.45 + 0.55 * pop);

  const brickTex = useMemo(() => (propId === 'defense_brick_wall' || propId === 'great_wall_section_3d' ? getBrickWallTexture('#DC2626', '#E2E8F0', 2, 1) : null), [propId]);
  const stoneBrickTex = useMemo(() => (propId === 'great_wall_section_3d' ? getBrickWallTexture('#94A3B8', '#64748B', 2, 1) : null), [propId]);
  const cityTowerTex = useMemo(() => (propId === 'lightning_rod_tower' ? getBrickWallTexture('#334155', '#60A5FA', 2, 4) : null), [propId]);
  const phoneTex = useMemo(() => {
    if (propId !== 'smartphone_alert' && propId !== 'hospital_monitor_3d' && propId !== 'bank_deeds_papers_3d') return null;
    if (propId === 'bank_deeds_papers_3d') {
      return getScreenDisplayTexture({
        badge: 'PROPERTY DEED & BANK',
        title: label || 'OFFICIAL DEED',
        subtitle: subtitle || 'VERIFIED DOCUMENT',
        bgColor: '#FEF3C7',
        accentColor: '#B45309'
      });
    }
    if (propId === 'smartphone_alert') {
      return getPhoneNotificationTexture({
        theme: phoneTheme || 'generic',
        badge: badge || (phoneTheme === 'security_alert' ? 'SECURITY ALERT' : (phoneTheme === 'bank_deposit' ? 'BANK ALERT' : (phoneTheme === 'incoming_call' ? 'CALL' : 'NOTIFICATION'))),
        title: label || 'ALERT',
        subtitle: subtitle || '',
        timeLabel: phoneTime || '09:41',
        accentColor: phoneTheme === 'security_alert' ? '#EF4444' : (phoneTheme === 'bank_deposit' ? '#10B981' : accentColor)
      });
    }
    return getScreenDisplayTexture({
      badge: 'VITALS',
      title: label || '98 BPM',
      subtitle: subtitle || 'SYNCED NORMAL',
      bgColor: '#052E16',
      accentColor: '#22C55E'
    });
  }, [propId, badge, label, subtitle, accentColor, phoneTheme, phoneTime]);

  const roundedShieldGeo = useMemo(() => (propId === 'shield_metallic' ? new RoundedBoxGeometry(0.92, 1.08, 0.16, 4, 0.12) : null), [propId]);
  if (effAppear > 0 && prog < effAppear) return null;
  const appearPopScale = effAppear > 0 ? Math.min(1, easeOutBack(Math.min(1, (prog - effAppear) / 0.14))) : 1;
  const needsAnchorLift = (placement === 'ground' || placement === 'tabletop') && !GROUND_BUILT_PROP_IDS.has(propId) && !isHolo;
  const anchorLiftY = needsAnchorLift ? ((PROP_ANCHOR_HALF_HEIGHT[propId] != null ? PROP_ANCHOR_HALF_HEIGHT[propId] : 0.30) * sc) : 0;
  const p = [effPos[0], effPos[1] + bob + anchorLiftY, effPos[2]];

  /* ---- FAZ 1: 15 ÇEKİRDEK PROP ---- */
  if (propId === 'defense_brick_wall') {
    const bricksBuilt = Math.min(9, Math.floor(t * 5.2) + 2);
    const brickSlots = [
      [-0.52, -0.32, 0], [0, -0.32, 0], [0.52, -0.32, 0],
      [-0.28, -0.02, 0], [0.28, -0.02, 0], [-0.55, 0.28, 0],
      [0, 0.28, 0], [0.55, 0.28, 0], [0, 0.58, 0]
    ];
    return (
      <group position={position} scale={sc}>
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
    const isAnchored = placement === 'tabletop' || placement === 'ground';
    const pulse = 1 + Math.sin(t * 5.2) * 0.032;
    const hemiGyri = [
      [0.14, 0.14, 0.16, 0.16, 1.0, 0.92, 1.25],
      [0.16, 0.24, -0.02, 0.155, 1.02, 0.88, 1.18],
      [0.13, 0.12, -0.20, 0.145, 0.98, 0.90, 1.15],
      [0.24, 0.04, 0.02, 0.125, 0.90, 0.78, 1.38],
      [0.21, 0.02, -0.14, 0.115, 0.88, 0.80, 1.15],
      [0.12, 0.28, 0.09, 0.12, 0.92, 0.75, 1.25]
    ];
    const sulciBands = [
      [0.21, 0.20, 0.06, 0.04, 0.24, 0.35],
      [0.23, 0.18, -0.09, 0.04, 0.22, -0.28],
      [0.26, 0.08, 0.04, 0.04, 0.20, 1.18]
    ];
    const brainCore = (
      <group scale={pulse}>
        {/* Sol & Sağ Korteks Yarımküreleri (katlanmış giruslar & sulkus olukları) */}
        {[-1, 1].map((side) => (
          <group key={side}>
            {hemiGyri.map(([gx, gy, gz, gr, sx, sy, sz], i) => (
              <mesh key={i} position={[side * gx, gy, gz]} scale={[sx, sy, sz]} castShadow>
                <sphereGeometry args={[gr, 16, 14]} />
                <meshStandardMaterial color={i % 2 === 0 ? '#F472B6' : '#EC4899'} roughness={0.34} metalness={0.05} emissive="#9D174D" emissiveIntensity={0.32} />
              </mesh>
            ))}
            {sulciBands.map(([bx, by, bz, r, h, rz], i) => (
              <mesh key={`s-${i}`} position={[side * bx, by, bz]} rotation={[0.3, 0, side * rz]}>
                <capsuleGeometry args={[r * 0.42, h * 0.52, 4, 8]} />
                <meshStandardMaterial color="#BE185D" roughness={0.55} />
              </mesh>
            ))}
            {/* Beyincik (Cerebellum) alt arka kıvrımları */}
            <mesh position={[side * 0.11, -0.08, -0.22]} scale={[1.15, 0.72, 0.85]} castShadow>
              <sphereGeometry args={[0.105, 14, 12]} />
              <meshStandardMaterial color="#DB2777" roughness={0.42} emissive="#831843" emissiveIntensity={0.25} />
            </mesh>
          </group>
        ))}
        {/* Orta Yarık & Beyin Sapı */}
        <mesh position={[0, 0.14, 0]} scale={[0.14, 0.9, 1.35]}>
          <boxGeometry args={[0.16, 0.34, 0.34]} />
          <meshStandardMaterial color="#9D174D" roughness={0.6} />
        </mesh>
        <mesh position={[0, -0.18, -0.10]} rotation={[0.32, 0, 0]} castShadow>
          <cylinderGeometry args={[0.068, 0.048, 0.24, 12]} />
          <meshStandardMaterial color="#F9A8D4" roughness={0.48} />
        </mesh>
        {/* Parlayan Sinaps Kıvılcımları & İnce Nöral Halka */}
        {[[0.22, 0.26, 0.18, '#38BDF8'], [-0.24, 0.22, 0.14, '#FACC15'], [0.28, 0.06, -0.05, '#38BDF8'], [-0.18, 0.31, -0.12, '#38BDF8'], [0.06, 0.32, 0.24, '#FACC15']].map(([sx, sy, sz, scCol], i) => (
          <mesh key={i} position={[sx, sy, sz]} scale={0.8 + Math.sin(t * 7 + i * 1.4) * 0.28}>
            <sphereGeometry args={[0.036, 10, 10]} />
            <meshStandardMaterial color={scCol} emissive={scCol} emissiveIntensity={2.1} />
          </mesh>
        ))}
        <mesh rotation={[Math.PI / 2.35, 0, t * 0.7]} position={[0, 0.12, 0]}>
          <torusGeometry args={[0.42, 0.012, 8, 36]} />
          <meshStandardMaterial color="#38BDF8" emissive="#0EA5E9" emissiveIntensity={1.6} transparent opacity={0.72} />
        </mesh>
        <pointLight position={[0, 0.22, 0.65]} color="#F472B6" intensity={0.62} distance={3.2} />
      </group>
    );

    if (isAnchored) {
      return (
        <group position={effPos} rotation={[0, rotationY || 0, 0]} scale={scale}>
          {/* Metalik Hologram Kaide Tabanı (y=0'a sıfır oturur, asla havada durmaz!) */}
          <mesh position={[0, 0.035, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.31, 0.36, 0.07, 24]} />
            <meshStandardMaterial color="#1E293B" metalness={0.75} roughness={0.28} />
          </mesh>
          <mesh position={[0, 0.072, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.27, 0.015, 8, 28]} />
            <meshStandardMaterial color="#38BDF8" emissive="#0EA5E9" emissiveIntensity={1.7} />
          </mesh>
          <group position={[0, 0.38, 0]} rotation={[0.08, t * 0.45, 0]}>
            {brainCore}
          </group>
        </group>
      );
    }

    return (
      <group position={p} rotation={[0.12, t * 0.5, 0]} scale={sc}>
        {brainCore}
      </group>
    );
  }
  if (propId === 'shield_metallic') {
    return (
      <group position={p} rotation={[0, Math.sin(t * 1.4) * 0.24, 0]} scale={sc}>
        <mesh geometry={roundedShieldGeo} castShadow><meshStandardMaterial color="#1D4ED8" roughness={0.22} metalness={0.78} /></mesh>
        <mesh position={[0, 0.05, 0.095]} castShadow><torusGeometry args={[0.25, 0.045, 12, 24]} /><meshStandardMaterial color="#FACC15" roughness={0.2} metalness={0.85} emissive="#CA8A04" emissiveIntensity={0.35} /></mesh>
        <mesh position={[0, 0.05, 0.105]}><sphereGeometry args={[0.10, 14, 14]} /><meshStandardMaterial color="#FACC15" metalness={0.85} roughness={0.18} /></mesh>
      </group>
    );
  }
  if (propId === 'lightbulb_glow') {
    const glow = 1.6 + Math.sin(t * 6) * 0.45;
    return (
      <group position={p} rotation={[0, t * 0.45, 0]} scale={sc}>
        <mesh position={[0, 0.16, 0]} castShadow><sphereGeometry args={[0.36, 22, 20]} /><meshStandardMaterial color="#FEF08A" emissive="#FACC15" emissiveIntensity={glow} roughness={0.18} /></mesh>
        <mesh position={[0, -0.22, 0]} castShadow><cylinderGeometry args={[0.16, 0.14, 0.24, 16]} /><meshStandardMaterial color="#94A3B8" metalness={0.82} roughness={0.25} /></mesh>
        <mesh position={[0, -0.36, 0]}><cylinderGeometry args={[0.10, 0.06, 0.08, 14]} /><meshStandardMaterial color="#334155" metalness={0.7} roughness={0.3} /></mesh>
        <pointLight position={[0, 0.18, 0.25]} color="#FDE047" intensity={2.4} distance={4.5} />
      </group>
    );
  }
  if (propId === 'smartphone_alert' || propId === 'hospital_monitor_3d') {
    const isHosp = propId === 'hospital_monitor_3d';
    const isAnchored = placement === 'tabletop' || placement === 'ground';
    const yBase = isAnchored ? (isHosp ? 0.40 : 0.63) : 0;
    const isRinging = !isHosp && animAction === 'phone_ring' && prog >= effTrig;
    const isRefreshing = !isHosp && animAction === 'refresh_pulse';
    const ringJitX = isRinging ? Math.sin(t * 62) * 0.032 : 0;
    const ringJitZ = isRinging ? Math.cos(t * 58) * 0.14 : 0;
    const refreshTiltX = isRefreshing ? Math.sin(t * 7.8) * 0.08 : 0;
    const refreshPulseSc = isRefreshing ? (1 + Math.abs(Math.sin(t * 7.8)) * 0.04) : 1;
    const effScale = (isAnchored ? scale : sc) * appearPopScale * refreshPulseSc;
    const lightCol = isHosp ? '#22C55E' : (phoneTheme === 'security_alert' ? '#EF4444' : (phoneTheme === 'bank_deposit' ? '#10B981' : accentColor));
    const basePos = isAnchored ? effPos : p;
    return (
      <group position={[basePos[0] + ringJitX, basePos[1], basePos[2]]} rotation={isAnchored ? [refreshTiltX, rotationY || 0, ringJitZ] : [-0.08 + refreshTiltX, Math.sin(t * 1.4) * 0.2, ringJitZ]} scale={effScale}>
        <group position={[0, yBase, 0]}>
          <mesh castShadow><boxGeometry args={[isHosp ? 1.05 : 0.68, isHosp ? 0.78 : 1.24, 0.1]} /><meshStandardMaterial color="#0F172A" metalness={0.78} roughness={0.22} /></mesh>
          <mesh position={[0, 0, 0.055]}><planeGeometry args={[isHosp ? 0.94 : 0.60, isHosp ? 0.66 : 1.08]} /><meshBasicMaterial map={phoneTex} /></mesh>
          {isRinging ? [0, 1].map((ri) => {
            const rp = (t * 2.2 + ri * 0.5) % 1;
            const ringR = 0.68 + rp * 0.75;
            return (
              <mesh key={`rng-${ri}`} position={[0, 0, 0.03]}>
                <torusGeometry args={[ringR, 0.035, 8, 32]} />
                <meshBasicMaterial color={lightCol} transparent opacity={(1 - rp) * 0.78} />
              </mesh>
            );
          }) : null}
          <pointLight position={[0, 0.1, 0.45]} color={lightCol} intensity={isRinging ? 2.1 : 1.1} distance={3.2} />
        </group>
      </group>
    );
  }
  if (propId === 'clock_floating' || propId === 'vintage_pocket_watch_3d') {
    const handRot = -t * 2.2;
    const isAnchored = placement === 'tabletop' || placement === 'ground';
    return (
      <group position={isAnchored ? effPos : p} rotation={isAnchored ? [0, rotationY || 0, 0] : [0, Math.sin(t * 1.2) * 0.18, 0]} scale={isAnchored ? scale : sc}>
        <group position={[0, isAnchored ? 0.48 : 0, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.48, 0.48, 0.14, 28]} /><meshStandardMaterial color={propId === 'vintage_pocket_watch_3d' ? '#D97706' : '#FACC15'} metalness={0.78} roughness={0.22} /></mesh>
          <mesh position={[0, 0, 0.075]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.40, 0.40, 0.02, 24]} /><meshStandardMaterial color="#F8FAFC" roughness={0.35} /></mesh>
          <group position={[0, 0, 0.095]} rotation={[0, 0, handRot]}><mesh position={[0, 0.13, 0]}><boxGeometry args={[0.032, 0.26, 0.02]} /><meshStandardMaterial color="#EF4444" roughness={0.4} /></mesh></group>
          <mesh position={[0, 0, 0.10]} rotation={[0, 0, handRot * 0.25]}><boxGeometry args={[0.045, 0.18, 0.025]} /><meshStandardMaterial color="#0F172A" /></mesh>
        </group>
      </group>
    );
  }
  if (propId === 'coffee_cup_steam') {
    const isDrop = animAction === 'drop_fall';
    const isFallingNow = isDrop && prog >= effTrig;
    const isAnchored = !isDrop && (placement === 'tabletop' || placement === 'ground');
    const yBase = isAnchored ? 0.37 : 0;
    const effScale = (isAnchored || isDrop) ? Math.min(0.42, scale) : sc;
    let cupPos = isAnchored ? effPos : [effPos[0], effPos[1] + bob * 0.5, effPos[2]];
    let cupRot = [isAnchored ? 0 : 0.15, isAnchored ? (rotationY || 0.25) : t * 0.3, 0];
    let puddleR = 0;
    let showSteam = true;
    if (isFallingNow) {
      const startY = Number(effPos[1]) || 1.25;
      const gFall = startY - 0.5 * 3.6 * actionElapsedSec * actionElapsedSec;
      const hitFloor = gFall <= 0.14;
      const impactT = Math.max(0, actionElapsedSec - Math.sqrt(Math.max(0, (2 * Math.max(0, startY - 0.14)) / 3.6)));
      const bounce = hitFloor ? Math.abs(Math.sin(impactT * 18)) * 0.09 * Math.exp(-impactT * 6.5) : 0;
      const fallY = hitFloor ? (0.14 + bounce) : gFall;
      cupPos = [effPos[0] + Math.min(0.28, actionElapsedSec * 0.38), fallY, effPos[2] + Math.min(0.18, actionElapsedSec * 0.24)];
      cupRot = [0.22, rotationY || 0.2, Math.min(1.42, actionElapsedSec * 3.8)];
      showSteam = !hitFloor;
      puddleR = hitFloor ? Math.min(0.46, 0.10 + impactT * 0.72) : 0;
    }
    return (
      <group>
        <group position={cupPos} rotation={cupRot} scale={effScale}>
          <group position={[0, yBase, 0]}>
            {!isDrop ? (
              <mesh position={[0, -0.34, 0]} castShadow><cylinderGeometry args={[0.48, 0.32, 0.06, 24]} /><meshStandardMaterial color="#F8FAFC" roughness={0.28} /></mesh>
            ) : null}
            <mesh castShadow><cylinderGeometry args={[0.34, 0.25, 0.58, 22]} /><meshStandardMaterial color="#FFFFFF" roughness={0.24} /></mesh>
            <mesh position={[0, 0.26, 0]}><cylinderGeometry args={[0.30, 0.30, 0.04, 22]} /><meshStandardMaterial color="#451A03" roughness={0.18} /></mesh>
            <mesh position={[0.34, 0.02, 0]} rotation={[0, 0, -Math.PI / 2]}><torusGeometry args={[0.15, 0.038, 10, 18, Math.PI]} /><meshStandardMaterial color="#FFFFFF" roughness={0.25} /></mesh>
            {showSteam ? [0, 1, 2].map((i) => {
              const sy = 0.42 + ((t * 0.45 + i * 0.33) % 1) * 0.55;
              const op = Math.max(0.05, 0.55 * (1 - ((t * 0.45 + i * 0.33) % 1)));
              return <mesh key={i} position={[Math.sin(t * 2 + i) * 0.08, sy, 0]}><sphereGeometry args={[0.09 + i * 0.02, 10, 10]} /><meshStandardMaterial color="#F8FAFC" transparent opacity={op} roughness={1} /></mesh>;
            }) : null}
          </group>
        </group>
        {/* Yere dökülen kahve lekesi */}
        {puddleR > 0.02 ? (
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[cupPos[0] + 0.08, 0.015, cupPos[2] + 0.06]}>
            <circleGeometry args={[puddleR, 24]} />
            <meshStandardMaterial color="#3E1E0E" roughness={0.12} metalness={0.15} />
          </mesh>
        ) : null}
      </group>
    );
  }
  if (propId === 'cash_stack_3d') {
    const isAnchored = placement === 'tabletop' || placement === 'ground';
    return (
      <group position={isAnchored ? effPos : p} rotation={isAnchored ? [0, rotationY || 0.2, 0] : [0.25, t * 0.65, 0]} scale={isAnchored ? Math.min(0.58, scale) : sc}>
        <group position={[0, isAnchored ? 0.20 : 0, 0]}>
          {[0, 1, 2].map((i) => (
            <group key={i} position={[i * 0.04 - 0.04, i * 0.14 - 0.14, 0]} rotation={[0, i * 0.18, 0]}>
              <mesh castShadow><boxGeometry args={[0.78, 0.11, 0.38]} /><meshStandardMaterial color="#16A34A" roughness={0.55} /></mesh>
              <mesh><boxGeometry args={[0.22, 0.115, 0.40]} /><meshStandardMaterial color="#FACC15" roughness={0.35} metalness={0.25} /></mesh>
            </group>
          ))}
        </group>
      </group>
    );
  }
  if (propId === 'lightning_rod_tower') {
    const spark = Math.abs(Math.sin(t * 14));
    return (
      <group position={position} scale={sc}>
        <mesh position={[0, -0.35, 0]} castShadow><boxGeometry args={[0.68, 1.3, 0.68]} /><meshStandardMaterial map={cityTowerTex} color="#475569" emissive="#1E3A8A" emissiveIntensity={0.25} roughness={0.35} metalness={0.45} /></mesh>
        <mesh position={[0, 0.48, 0]} castShadow><cylinderGeometry args={[0.04, 0.12, 0.55, 12]} /><meshStandardMaterial color="#94A3B8" metalness={0.85} roughness={0.2} /></mesh>
        <mesh position={[0, 0.80, 0]}><sphereGeometry args={[0.09, 12, 12]} /><meshStandardMaterial color="#BAE6FD" emissive="#38BDF8" emissiveIntensity={1.5 + spark * 2.5} /></mesh>
        <pointLight position={[0, 0.82, 0.1]} color="#7DD3FC" intensity={1.2 + spark * 2.2} distance={3.5} />
      </group>
    );
  }
  if (propId === 'scale_balance_3d') {
    const tilt = Math.sin(t * 2.2) * 0.22;
    const isAnchored = placement === 'tabletop' || placement === 'ground';
    return (
      <group position={isAnchored ? effPos : position} rotation={[0, rotationY || 0, 0]} scale={isAnchored ? scale : sc}>
        <group position={[0, isAnchored ? 0.51 : 0, 0]}>
          <mesh position={[0, -0.45, 0]} castShadow><cylinderGeometry args={[0.28, 0.34, 0.12, 20]} /><meshStandardMaterial color="#334155" metalness={0.65} roughness={0.3} /></mesh>
          <mesh castShadow><cylinderGeometry args={[0.055, 0.065, 0.9, 14]} /><meshStandardMaterial color="#FACC15" metalness={0.82} roughness={0.22} /></mesh>
          <group position={[0, 0.42, 0]} rotation={[0, 0, tilt]}>
            <mesh castShadow><boxGeometry args={[1.1, 0.055, 0.055]} /><meshStandardMaterial color="#FACC15" metalness={0.82} roughness={0.22} /></mesh>
            <mesh position={[-0.48, -0.28, 0]} castShadow><cylinderGeometry args={[0.22, 0.14, 0.10, 16]} /><meshStandardMaterial color="#38BDF8" roughness={0.3} metalness={0.4} /></mesh>
            <mesh position={[0.48, -0.28, 0]} castShadow><cylinderGeometry args={[0.22, 0.14, 0.10, 16]} /><meshStandardMaterial color="#F43F5E" roughness={0.3} metalness={0.4} /></mesh>
          </group>
        </group>
      </group>
    );
  }
  if (propId === 'megaphone_3d') {
    return (
      <group position={p} rotation={[0, 0.25 + Math.sin(t * 2) * 0.15, 0.12]} scale={sc}>
        <mesh rotation={[0, 0, -Math.PI / 2]} castShadow><coneGeometry args={[0.38, 0.85, 20]} /><meshStandardMaterial color="#EF4444" roughness={0.32} /></mesh>
        <mesh position={[-0.18, -0.26, 0]} rotation={[0, 0, -0.2]} castShadow><boxGeometry args={[0.12, 0.34, 0.10]} /><meshStandardMaterial color="#1E293B" roughness={0.5} /></mesh>
        {[0, 1].map((i) => {
          const rProg = ((t * 1.1 + i * 0.5) % 1);
          return <mesh key={i} position={[0.52 + rProg * 0.45, 0, 0]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[0.24 + rProg * 0.26, 0.025, 8, 22]} /><meshStandardMaterial color="#FACC15" emissive="#FACC15" emissiveIntensity={1.2} transparent opacity={1 - rProg} /></mesh>;
        })}
      </group>
    );
  }
  if (propId === 'heart_pulsing_3d') {
    const beat = 1 + Math.pow(Math.max(0, Math.sin(t * 6.5)), 4) * 0.16;
    return (
      <group position={p} rotation={[0, Math.sin(t * 0.8) * 0.25, 0]} scale={sc * beat}>
        <mesh position={[-0.17, 0.12, 0]} castShadow><sphereGeometry args={[0.24, 18, 16]} /><meshStandardMaterial color="#E11D48" roughness={0.28} emissive="#9F1239" emissiveIntensity={0.45} /></mesh>
        <mesh position={[0.17, 0.12, 0]} castShadow><sphereGeometry args={[0.24, 18, 16]} /><meshStandardMaterial color="#E11D48" roughness={0.28} emissive="#9F1239" emissiveIntensity={0.45} /></mesh>
        <mesh position={[0, 0.04, 0]} scale={[1.15, 0.85, 0.9]} castShadow><sphereGeometry args={[0.24, 16, 14]} /><meshStandardMaterial color="#E11D48" roughness={0.28} emissive="#9F1239" emissiveIntensity={0.45} /></mesh>
        <mesh position={[0, -0.14, 0]} rotation={[Math.PI, 0, 0]} scale={[1, 1, 0.62]} castShadow><coneGeometry args={[0.37, 0.44, 20]} /><meshStandardMaterial color="#E11D48" roughness={0.28} emissive="#9F1239" emissiveIntensity={0.45} /></mesh>
      </group>
    );
  }
  if (propId === 'whale_3d') {
    const wag = Math.sin(t * 3.5) * 0.14;
    return (
      <group position={p} rotation={[0, -0.22 + Math.sin(t * 0.9) * 0.18, 0]} scale={sc * 0.88}>
        <mesh scale={[1.38, 0.84, 0.86]} castShadow><sphereGeometry args={[0.38, 18, 16]} /><meshStandardMaterial color="#0284C7" roughness={0.32} /></mesh>
        <mesh position={[-0.04, -0.15, 0]} scale={[1.22, 0.44, 0.76]}><sphereGeometry args={[0.35, 14, 12]} /><meshStandardMaterial color="#F0F9FF" roughness={0.45} /></mesh>
        <mesh position={[-0.36, 0.04, 0.25]}><sphereGeometry args={[0.055, 10, 10]} /><meshStandardMaterial color="#FFFFFF" /></mesh>
        <mesh position={[-0.39, 0.04, 0.28]}><sphereGeometry args={[0.032, 10, 10]} /><meshStandardMaterial color="#0F172A" /></mesh>
        <mesh position={[-0.36, 0.04, -0.25]}><sphereGeometry args={[0.055, 10, 10]} /><meshStandardMaterial color="#FFFFFF" /></mesh>
        <mesh position={[-0.39, 0.04, -0.28]}><sphereGeometry args={[0.032, 10, 10]} /><meshStandardMaterial color="#0F172A" /></mesh>
        <mesh position={[-0.05, -0.16, 0.34]} rotation={[0.45, 0.2, 0.3]} castShadow><boxGeometry args={[0.26, 0.045, 0.16]} /><meshStandardMaterial color="#0369A1" roughness={0.35} /></mesh>
        <mesh position={[-0.05, -0.16, -0.34]} rotation={[-0.45, -0.2, 0.3]} castShadow><boxGeometry args={[0.26, 0.045, 0.16]} /><meshStandardMaterial color="#0369A1" roughness={0.35} /></mesh>
        <group position={[0.56, 0.02 + Math.sin(t * 3.5) * 0.04, 0]} rotation={[0, wag, 0.18]}>
          <mesh rotation={[0, 0, -0.2]} castShadow><cylinderGeometry args={[0.08, 0.14, 0.26, 10]} /><meshStandardMaterial color="#0284C7" roughness={0.32} /></mesh>
          <mesh position={[0.14, 0.08, 0.14]} rotation={[0.25, -0.35, 0.15]} castShadow><boxGeometry args={[0.22, 0.045, 0.26]} /><meshStandardMaterial color="#0369A1" roughness={0.35} /></mesh>
          <mesh position={[0.14, 0.08, -0.14]} rotation={[-0.25, 0.35, 0.15]} castShadow><boxGeometry args={[0.22, 0.045, 0.26]} /><meshStandardMaterial color="#0369A1" roughness={0.35} /></mesh>
        </group>
        <mesh position={[-0.58, 0.02, 0]} rotation={[0, Math.PI / 2, 0]} scale={[1 + (t % 1) * 0.35, 1 + (t % 1) * 0.35, 1]}><torusGeometry args={[0.24, 0.018, 8, 24]} /><meshStandardMaterial color="#38BDF8" emissive="#7DD3FC" emissiveIntensity={1.4} transparent opacity={0.8} /></mesh>
      </group>
    );
  }
  if (propId === 'trophy_gold_3d') {
    return (
      <group position={p} rotation={[0, t * 0.8, 0]} scale={sc}>
        <mesh position={[0, -0.38, 0]} castShadow><boxGeometry args={[0.42, 0.16, 0.42]} /><meshStandardMaterial color="#1E293B" roughness={0.45} /></mesh>
        <mesh position={[0, -0.16, 0]} castShadow><cylinderGeometry args={[0.08, 0.14, 0.28, 14]} /><meshStandardMaterial color="#FACC15" metalness={0.88} roughness={0.18} /></mesh>
        <mesh position={[0, 0.20, 0]} castShadow><cylinderGeometry args={[0.32, 0.16, 0.46, 18]} /><meshStandardMaterial color="#FACC15" metalness={0.9} roughness={0.16} emissive="#CA8A04" emissiveIntensity={0.25} /></mesh>
      </group>
    );
  }
  if (propId === 'rocket_3d') {
    return (
      <group position={[position[0], position[1] + bob * 1.4, position[2]]} rotation={[0, t * 0.7, -0.12]} scale={sc}>
        <mesh castShadow><capsuleGeometry args={[0.20, 0.52, 8, 16]} /><meshStandardMaterial color="#F8FAFC" roughness={0.25} metalness={0.25} /></mesh>
        <mesh position={[0, 0.42, 0]} castShadow><coneGeometry args={[0.21, 0.34, 16]} /><meshStandardMaterial color="#EF4444" roughness={0.32} /></mesh>
        <mesh position={[0, 0.08, 0.19]}><sphereGeometry args={[0.09, 12, 12]} /><meshStandardMaterial color="#38BDF8" emissive="#0284C7" emissiveIntensity={0.8} roughness={0.15} /></mesh>
        <mesh position={[0, -0.52, 0]} scale={[1, 1 + Math.sin(t * 24) * 0.18, 1]}><coneGeometry args={[0.14, 0.38, 12]} /><meshStandardMaterial color="#F97316" emissive="#FACC15" emissiveIntensity={2.2} /></mesh>
      </group>
    );
  }

  /* ---- FAZ 2: 45 YENİ NİŞ 3D PROP ---- */
  if (propId === 'viking_helmet_3d') {
    const isAnchored = placement === 'tabletop' || placement === 'ground';
    return (
      <group position={isAnchored ? effPos : p} rotation={isAnchored ? [0, rotationY || 0.35, 0] : [0.1, t * 0.55, 0]} scale={isAnchored ? scale : sc}>
        <group position={[0, isAnchored ? 0.06 : 0, 0]}>
          <mesh castShadow><sphereGeometry args={[0.38, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.58]} /><meshStandardMaterial color="#64748B" metalness={0.85} roughness={0.25} /></mesh>
          <mesh position={[0, -0.02, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.37, 0.045, 8, 24]} /><meshStandardMaterial color="#FACC15" metalness={0.85} roughness={0.22} /></mesh>
          <mesh position={[-0.42, 0.20, 0]} rotation={[0, 0, 0.55]} castShadow><coneGeometry args={[0.09, 0.48, 12]} /><meshStandardMaterial color="#FEF3C7" roughness={0.4} /></mesh>
          <mesh position={[0.42, 0.20, 0]} rotation={[0, 0, -0.55]} castShadow><coneGeometry args={[0.09, 0.48, 12]} /><meshStandardMaterial color="#FEF3C7" roughness={0.4} /></mesh>
        </group>
      </group>
    );
  }
  if (propId === 'great_wall_section_3d') {
    const isAnchored = placement === 'tabletop' || placement === 'ground';
    return (
      <group position={isAnchored ? effPos : p} rotation={isAnchored ? [0, rotationY || 0, 0] : [0.18, Math.sin(t * 0.8) * 0.25, 0]} scale={isAnchored ? scale : sc}>
        <group position={[0, isAnchored ? 0.38 : 0, 0]}>
          <mesh position={[0, -0.1, 0]} castShadow><boxGeometry args={[1.15, 0.55, 0.45]} /><meshStandardMaterial map={stoneBrickTex} roughness={0.8} /></mesh>
          <mesh position={[0, 0.28, 0]} castShadow><boxGeometry args={[0.52, 0.55, 0.52]} /><meshStandardMaterial map={stoneBrickTex} roughness={0.8} /></mesh>
        </group>
      </group>
    );
  }
  if (propId === 'goldfish_bowl_3d') {
    const isAnchored = placement === 'tabletop' || placement === 'ground';
    return (
      <group position={isAnchored ? effPos : p} scale={isAnchored ? scale : sc}>
        <group position={[0, isAnchored ? 0.44 : 0, 0]}>
          <mesh castShadow><sphereGeometry args={[0.44, 22, 18]} /><meshStandardMaterial color="#BAE6FD" transparent opacity={0.34} roughness={0.08} metalness={0.15} /></mesh>
          <mesh position={[Math.cos(t * 3) * 0.16, 0, Math.sin(t * 3) * 0.16]} rotation={[0, -t * 3, 0]}>
            <sphereGeometry args={[0.11, 12, 10]} /><meshStandardMaterial color="#F97316" emissive="#EA580C" emissiveIntensity={0.35} roughness={0.3} />
          </mesh>
        </group>
      </group>
    );
  }
  if (propId === 'tongue_taste_map_3d') {
    return (
      <group position={p} rotation={[0.45, Math.sin(t * 1.2) * 0.2, 0]} scale={sc}>
        <mesh scale={[0.75, 0.35, 1.35]} castShadow><sphereGeometry args={[0.42, 18, 14]} /><meshStandardMaterial color="#FB7185" roughness={0.45} /></mesh>
        <mesh position={[0, 0.12, 0.38]}><sphereGeometry args={[0.13, 10, 10]} /><meshStandardMaterial color="#FACC15" emissive="#EAB308" emissiveIntensity={0.4} /></mesh>
        <mesh position={[-0.22, 0.12, 0.05]}><sphereGeometry args={[0.12, 10, 10]} /><meshStandardMaterial color="#22C55E" /></mesh>
        <mesh position={[0.22, 0.12, 0.05]}><sphereGeometry args={[0.12, 10, 10]} /><meshStandardMaterial color="#22C55E" /></mesh>
      </group>
    );
  }
  if (propId === 'red_cross_stamp_3d') {
    return (
      <group position={p} rotation={[0, Math.sin(t * 1.5) * 0.25, 0]} scale={sc}>
        <mesh rotation={[0, 0, Math.PI / 4]} castShadow><boxGeometry args={[0.85, 0.20, 0.18]} /><meshStandardMaterial color="#EF4444" emissive="#991B1B" emissiveIntensity={0.5} roughness={0.3} /></mesh>
        <mesh rotation={[0, 0, -Math.PI / 4]} castShadow><boxGeometry args={[0.85, 0.20, 0.18]} /><meshStandardMaterial color="#EF4444" emissive="#991B1B" emissiveIntensity={0.5} roughness={0.3} /></mesh>
      </group>
    );
  }
  if (propId === 'green_check_stamp_3d') {
    return (
      <group position={p} rotation={[0, Math.sin(t * 1.5) * 0.25, 0]} scale={sc}>
        <mesh position={[-0.18, -0.06, 0]} rotation={[0, 0, -0.75]} castShadow><boxGeometry args={[0.42, 0.18, 0.18]} /><meshStandardMaterial color="#10B981" emissive="#047857" emissiveIntensity={0.5} roughness={0.28} /></mesh>
        <mesh position={[0.16, 0.08, 0]} rotation={[0, 0, 0.78]} castShadow><boxGeometry args={[0.76, 0.18, 0.18]} /><meshStandardMaterial color="#10B981" emissive="#047857" emissiveIntensity={0.5} roughness={0.28} /></mesh>
      </group>
    );
  }
  if (propId === 'magnifying_glass_3d') {
    return (
      <group position={p} rotation={[0, Math.sin(t * 1.4) * 0.3, -0.45]} scale={sc}>
        <mesh><torusGeometry args={[0.32, 0.055, 10, 24]} /><meshStandardMaterial color="#FACC15" metalness={0.85} roughness={0.2} /></mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.29, 0.29, 0.04, 22]} /><meshStandardMaterial color="#BAE6FD" transparent opacity={0.38} roughness={0.05} /></mesh>
        <mesh position={[0, -0.56, 0]} castShadow><cylinderGeometry args={[0.055, 0.07, 0.5, 12]} /><meshStandardMaterial color="#78350F" roughness={0.6} /></mesh>
      </group>
    );
  }
  if (propId === 'broken_chain_3d') {
    const gap = 0.14 + Math.abs(Math.sin(t * 2.2)) * 0.08;
    return (
      <group position={p} rotation={[0, t * 0.35, 0.25]} scale={sc}>
        <mesh position={[-0.28 - gap, 0, 0]} castShadow><torusGeometry args={[0.22, 0.06, 10, 20]} /><meshStandardMaterial color="#94A3B8" metalness={0.85} roughness={0.25} /></mesh>
        <mesh position={[0.28 + gap, 0, 0]} castShadow><torusGeometry args={[0.22, 0.06, 10, 20]} /><meshStandardMaterial color="#94A3B8" metalness={0.85} roughness={0.25} /></mesh>
      </group>
    );
  }
  if (propId === 'speech_bubble_3d') {
    return (
      <group position={p} rotation={[0, Math.sin(t * 1.4) * 0.2, 0]} scale={sc}>
        <mesh castShadow><boxGeometry args={[0.92, 0.56, 0.22]} /><meshStandardMaterial color="#FFFFFF" roughness={0.25} /></mesh>
        <mesh position={[-0.24, -0.36, 0]} rotation={[0, 0, -2.5]}><coneGeometry args={[0.14, 0.26, 8]} /><meshStandardMaterial color="#FFFFFF" roughness={0.25} /></mesh>
        {[-0.2, 0, 0.2].map((dx, i) => <mesh key={i} position={[dx, 0, 0.12]}><sphereGeometry args={[0.055, 8, 8]} /><meshStandardMaterial color="#0284C7" /></mesh>)}
      </group>
    );
  }
  if (propId === 'dna_helix_3d') {
    return (
      <group position={p} rotation={[0, t * 1.6, 0.18]} scale={sc}>
        {[-0.45, -0.22, 0, 0.22, 0.45].map((dy, i) => {
          const ang = dy * 2.5;
          return (
            <group key={i} position={[0, dy, 0]} rotation={[0, ang, 0]}>
              <mesh position={[-0.26, 0, 0]}><sphereGeometry args={[0.08, 10, 10]} /><meshStandardMaterial color="#38BDF8" emissive="#0284C7" emissiveIntensity={0.9} /></mesh>
              <mesh position={[0.26, 0, 0]}><sphereGeometry args={[0.08, 10, 10]} /><meshStandardMaterial color="#EC4899" emissive="#BE185D" emissiveIntensity={0.9} /></mesh>
              <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.025, 0.025, 0.5, 8]} /><meshStandardMaterial color="#FACC15" /></mesh>
            </group>
          );
        })}
      </group>
    );
  }
  if (propId === 'earth_globe_3d' || propId === 'planet_saturn_3d') {
    const innerPos = isHolo ? [0, 0, 0] : p;
    const globeNode = (
      <group position={innerPos} rotation={[0.22, t * 0.48, 0]} scale={sc}>
        {propId === 'earth_globe_3d' ? (
          <>
            <mesh castShadow>
              <sphereGeometry args={[0.46, 32, 24]} />
              <meshStandardMaterial
                map={earthTex || undefined}
                color={earthTex ? '#FFFFFF' : '#0284C7'}
                emissive="#0C4A6E"
                emissiveIntensity={isHolo ? 0.55 : 0.25}
                roughness={0.42}
                metalness={0.08}
                transparent={isHolo}
                opacity={isHolo ? 0.9 : 1}
              />
            </mesh>
            {/* Dönen yarı saydam bulut katmanı */}
            <mesh rotation={[0, t * 0.22, 0.08]}>
              <sphereGeometry args={[0.485, 28, 22]} />
              <meshStandardMaterial
                map={cloudTex || undefined}
                color="#FFFFFF"
                transparent
                opacity={0.58}
                depthWrite={false}
              />
            </mesh>
            {/* Yumuşak mavi atmosfer rim halesi */}
            <mesh>
              <sphereGeometry args={[0.53, 26, 20]} />
              <meshBasicMaterial color="#38BDF8" transparent opacity={isHolo ? 0.22 : 0.14} depthWrite={false} />
            </mesh>
          </>
        ) : (
          <>
            <mesh castShadow><sphereGeometry args={[0.42, 22, 18]} /><meshStandardMaterial color="#F59E0B" roughness={0.35} /></mesh>
            <mesh rotation={[Math.PI / 2.3, 0, 0]}><torusGeometry args={[0.66, 0.06, 8, 28]} /><meshStandardMaterial color="#FDE68A" roughness={0.4} /></mesh>
          </>
        )}
      </group>
    );
    return wrapHolo(globeNode, p);
  }
  if (propId === 'sleep_zzz_3d') {
    const letters = [
      { pos: [-0.22, -0.16, 0], sc: 0.56, phase: 0 },
      { pos: [0.0, 0.06, 0.03], sc: 0.72, phase: 1.2 },
      { pos: [0.22, 0.30, 0.06], sc: 0.88, phase: 2.4 }
    ];
    return (
      <group position={p} scale={sc}>
        {letters.map((lt, i) => (
          <group
            key={i}
            position={[lt.pos[0], lt.pos[1] + Math.sin(t * 2.6 + lt.phase) * 0.075, lt.pos[2]]}
            rotation={[0, Math.sin(t * 0.8 + i) * 0.16, -0.08 + i * 0.05]}
            scale={lt.sc}
          >
            {/* Üst yatay çubuk */}
            <mesh position={[0, 0.16, 0]} castShadow>
              <boxGeometry args={[0.36, 0.075, 0.09]} />
              <meshStandardMaterial color="#A5B4FC" emissive="#6366F1" emissiveIntensity={1.1} roughness={0.28} metalness={0.18} />
            </mesh>
            {/* Çapraz gövde çubuğu */}
            <mesh position={[0, 0, 0]} rotation={[0, 0, Math.PI / 4]} castShadow>
              <boxGeometry args={[0.42, 0.072, 0.09]} />
              <meshStandardMaterial color="#C7D2FE" emissive="#6366F1" emissiveIntensity={1.15} roughness={0.28} metalness={0.18} />
            </mesh>
            {/* Alt yatay çubuk */}
            <mesh position={[0, -0.16, 0]} castShadow>
              <boxGeometry args={[0.36, 0.075, 0.09]} />
              <meshStandardMaterial color="#A5B4FC" emissive="#6366F1" emissiveIntensity={1.1} roughness={0.28} metalness={0.18} />
            </mesh>
          </group>
        ))}
      </group>
    );
  }
  if (propId === 'compass_3d') {
    return (
      <group position={p} rotation={[0.2, Math.sin(t) * 0.2, 0]} scale={sc}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.44, 0.44, 0.12, 24]} /><meshStandardMaterial color="#FACC15" metalness={0.85} roughness={0.2} /></mesh>
        <mesh position={[0, 0, 0.07]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.36, 0.36, 0.02, 20]} /><meshStandardMaterial color="#0F172A" /></mesh>
        <group position={[0, 0, 0.09]} rotation={[0, 0, t * 2.2]}>
          <mesh position={[0, 0.13, 0]}><coneGeometry args={[0.07, 0.26, 8]} /><meshStandardMaterial color="#EF4444" emissive="#EF4444" emissiveIntensity={0.6} /></mesh>
          <mesh position={[0, -0.13, 0]} rotation={[Math.PI, 0, 0]}><coneGeometry args={[0.07, 0.26, 8]} /><meshStandardMaterial color="#38BDF8" /></mesh>
        </group>
      </group>
    );
  }
  if (propId === 'airplane_window_pinhole_3d') {
    return (
      <group position={p} rotation={[0, Math.sin(t * 0.8) * 0.15, 0]} scale={sc}>
        <mesh castShadow><boxGeometry args={[0.74, 0.96, 0.12]} /><meshStandardMaterial color="#F8FAFC" roughness={0.35} /></mesh>
        <mesh position={[0, 0, 0.06]} scale={[1.08, 1.08, 0.16]}><capsuleGeometry args={[0.24, 0.34, 8, 14]} /><meshStandardMaterial color="#CBD5E1" roughness={0.4} /></mesh>
        <mesh position={[0, 0, 0.075]} scale={[1, 1, 0.14]}><capsuleGeometry args={[0.21, 0.30, 8, 14]} /><meshStandardMaterial color="#38BDF8" emissive="#7DD3FC" emissiveIntensity={0.65} roughness={0.18} /></mesh>
        <mesh position={[0, -0.18, 0.115]}><sphereGeometry args={[0.032, 12, 12]} /><meshStandardMaterial color="#0F172A" roughness={0.2} /></mesh>
        <mesh position={[0, -0.18, 0.12]}><torusGeometry args={[0.075 + (t % 1) * 0.07, 0.016, 8, 22]} /><meshStandardMaterial color="#FACC15" emissive="#FACC15" emissiveIntensity={1.6} /></mesh>
      </group>
    );
  }
  if (propId === 'beanie_pompom_3d') {
    return (
      <group position={p} rotation={[0.1, t * 0.6, 0]} scale={sc}>
        <mesh scale={[1.05, 0.85, 1.0]} castShadow><sphereGeometry args={[0.38, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.62]} /><meshStandardMaterial color="#E11D48" roughness={0.9} /></mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.37, 0.08, 10, 24]} /><meshStandardMaterial color="#9F1239" roughness={0.9} /></mesh>
        <mesh position={[0, 0.39, 0]} castShadow><sphereGeometry args={[0.15, 14, 12]} /><meshStandardMaterial color="#F8FAFC" roughness={0.95} /></mesh>
      </group>
    );
  }
  if (propId === 'gold_coin_stack_3d') {
    const isAnchored = placement === 'tabletop' || placement === 'ground';
    return (
      <group position={isAnchored ? effPos : p} rotation={isAnchored ? [0, rotationY || 0, 0] : [0.2, t * 0.8, 0]} scale={isAnchored ? Math.min(0.58, scale) : sc}>
        <group position={[0, isAnchored ? 0.23 : 0, 0]}>
          {[0, 0.12, 0.24, 0.36].map((cy, i) => (
            <mesh key={i} position={[((i % 2) - 0.5) * 0.06, cy - 0.18, 0]} castShadow>
              <cylinderGeometry args={[0.32, 0.32, 0.09, 22]} />
              <meshStandardMaterial color="#FACC15" metalness={0.45} roughness={0.28} emissive="#B45309" emissiveIntensity={0.28} />
            </mesh>
          ))}
        </group>
      </group>
    );
  }
  if (propId === 'patent_scroll_3d' || propId === 'book_open_3d') {
    const isAnchored = placement === 'tabletop' || placement === 'ground';
    return (
      <group position={isAnchored ? effPos : p} rotation={isAnchored ? [-Math.PI / 2, 0, rotationY || 0] : [0.25, Math.sin(t * 1.1) * 0.3, 0]} scale={isAnchored ? scale : sc}>
        <group position={[0, 0, isAnchored ? 0.06 : 0]}>
          <mesh castShadow><boxGeometry args={[0.84, 0.64, 0.12]} /><meshStandardMaterial color={propId === 'patent_scroll_3d' ? '#FEF3C7' : '#1E3A8A'} roughness={0.55} /></mesh>
          <mesh position={[0, 0, 0.07]}><boxGeometry args={[0.72, 0.52, 0.04]} /><meshStandardMaterial color="#F8FAFC" roughness={0.7} /></mesh>
        </group>
      </group>
    );
  }
  if (propId === 'espresso_beans_3d') {
    return (
      <group position={p} rotation={[0, t * 0.6, 0]} scale={sc}>
        {[[-0.2, -0.05, 0], [0.22, 0.08, 0.08], [0, 0.22, -0.08]].map(([bx, by, bz], i) => (
          <mesh key={i} position={[bx, by, bz]} rotation={[0.3 * i, 0.6 * i, 0]} scale={[1, 0.7, 1.35]} castShadow><sphereGeometry args={[0.2, 14, 12]} /><meshStandardMaterial color="#451A03" roughness={0.45} /></mesh>
        ))}
      </group>
    );
  }
  if (propId === 'luxury_sports_car_3d') {
    const isGroundedCar = placement === 'ground';
    const isDrive = animAction === 'drive_pass';
    const driveOffset = isDrive ? ((t * 1.4) % 6.0) - 3.0 : 0;
    const carPos = isGroundedCar ? [effPos[0] + driveOffset, effPos[1], effPos[2]] : p;
    const carRot = isGroundedCar ? [0, rotationY, 0] : [0.08, Math.sin(t * 0.9) * 0.3 + 0.4, 0];
    const carScale = isGroundedCar ? scale * 1.45 : sc;
    const wheelSpin = isDrive ? -t * 6.5 : 0;
    return (
      <group position={carPos} rotation={carRot} scale={carScale}>
        <group position={[0, isGroundedCar ? 0.27 : 0, 0]}>
          {/* Alçak aerodinamik ana şasi gövdesi */}
          <mesh castShadow receiveShadow>
            <boxGeometry args={[1.28, 0.22, 0.58]} />
            <meshStandardMaterial color="#DC2626" metalness={0.72} roughness={0.18} />
          </mesh>
          {/* Ön kaput eğimli burun & hava kanalları */}
          <mesh position={[0.42, 0.06, 0]} rotation={[0, 0, -0.14]} castShadow>
            <boxGeometry args={[0.46, 0.14, 0.54]} />
            <meshStandardMaterial color="#B91C1C" metalness={0.72} roughness={0.18} />
          </mesh>
          <mesh position={[0.36, 0.135, 0]}><boxGeometry args={[0.20, 0.02, 0.28]} /><meshStandardMaterial color="#0F172A" roughness={0.6} /></mesh>
          {/* Ön splitter & yan etekler */}
          <mesh position={[0.62, -0.09, 0]}><boxGeometry args={[0.14, 0.04, 0.60]} /><meshStandardMaterial color="#0F172A" metalness={0.4} roughness={0.35} /></mesh>
          <mesh position={[0, -0.10, 0.29]}><boxGeometry args={[0.88, 0.04, 0.04]} /><meshStandardMaterial color="#0F172A" /></mesh>
          <mesh position={[0, -0.10, -0.29]}><boxGeometry args={[0.88, 0.04, 0.04]} /><meshStandardMaterial color="#0F172A" /></mesh>
          {/* Eğimli cam kokpit kubbesi */}
          <mesh position={[-0.08, 0.19, 0]} castShadow>
            <boxGeometry args={[0.62, 0.19, 0.46]} />
            <meshStandardMaterial color="#0F172A" metalness={0.85} roughness={0.10} />
          </mesh>
          <mesh position={[-0.08, 0.19, 0]}>
            <boxGeometry args={[0.64, 0.12, 0.48]} />
            <meshStandardMaterial color="#7DD3FC" metalness={0.5} roughness={0.08} opacity={0.86} transparent />
          </mesh>
          {/* Arka kanat (Spoiler + çift dikme) */}
          <mesh position={[-0.56, 0.24, 0]} castShadow><boxGeometry args={[0.18, 0.03, 0.62]} /><meshStandardMaterial color="#0F172A" metalness={0.7} roughness={0.2} /></mesh>
          {[-0.20, 0.20].map((sz, si) => (
            <mesh key={`sp-${si}`} position={[-0.56, 0.16, sz]}><boxGeometry args={[0.06, 0.15, 0.04]} /><meshStandardMaterial color="#0F172A" /></mesh>
          ))}
          {/* LED ön farlar & tam genişlik kırmızı arka stop şeridi */}
          {[-0.19, 0.19].map((fz, i) => (
            <mesh key={i} position={[0.64, 0.02, fz]}>
              <boxGeometry args={[0.03, 0.065, 0.14]} />
              <meshStandardMaterial color="#FEF08A" emissive="#FEF08A" emissiveIntensity={2.0} />
            </mesh>
          ))}
          <mesh position={[-0.64, 0.05, 0]}>
            <boxGeometry args={[0.03, 0.045, 0.50]} />
            <meshStandardMaterial color="#EF4444" emissive="#DC2626" emissiveIntensity={2.2} />
          </mesh>
          {/* 4 Alaşımlı Tekerlek + Kırmızı Fren Kaliperleri */}
          {[[-0.38, -0.14, 0.29], [0.38, -0.14, 0.29], [-0.38, -0.14, -0.29], [0.38, -0.14, -0.29]].map((wp, i) => (
            <group key={i} position={wp} rotation={[0, 0, wheelSpin]}>
              <mesh rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.14, 0.14, 0.10, 18]} /><meshStandardMaterial color="#090D16" roughness={0.85} /></mesh>
              <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.095, 0.095, 0.11, 12]} /><meshStandardMaterial color="#E2E8F0" metalness={0.92} roughness={0.18} /></mesh>
              <mesh position={[0.02, 0, 0]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.042, 0.042, 0.115, 8]} /><meshStandardMaterial color="#EF4444" roughness={0.35} /></mesh>
            </group>
          ))}
        </group>
      </group>
    );
  }
  if (propId === 'private_jet_3d') {
    return (
      <group position={p} rotation={[0.08, t * 0.4 + 0.4, -0.08]} scale={sc}>
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow><capsuleGeometry args={[0.16, 0.85, 8, 14]} /><meshStandardMaterial color="#F8FAFC" roughness={0.22} metalness={0.35} /></mesh>
        <mesh castShadow><boxGeometry args={[0.32, 0.05, 1.15]} /><meshStandardMaterial color="#E2E8F0" roughness={0.25} /></mesh>
        <mesh position={[-0.45, 0.22, 0]} castShadow><boxGeometry args={[0.24, 0.34, 0.05]} /><meshStandardMaterial color="#0284C7" roughness={0.3} /></mesh>
      </group>
    );
  }
  if (propId === 'football_ball_3d') {
    return (
      <group position={p} rotation={[t * 1.4, t * 1.8, 0]} scale={sc}>
        <mesh castShadow><sphereGeometry args={[0.40, 20, 18]} /><meshStandardMaterial color="#FFFFFF" roughness={0.38} /></mesh>
        <mesh position={[0, 0, 0.37]}><sphereGeometry args={[0.12, 8, 8]} /><meshStandardMaterial color="#0F172A" /></mesh>
        <mesh position={[0.34, 0.14, 0]}><sphereGeometry args={[0.12, 8, 8]} /><meshStandardMaterial color="#0F172A" /></mesh>
      </group>
    );
  }
  if (propId === 'bank_vault_door_3d') {
    return (
      <group position={p} scale={sc}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.52, 0.52, 0.16, 26]} /><meshStandardMaterial color="#64748B" metalness={0.85} roughness={0.22} /></mesh>
        <mesh position={[0, 0, 0.10]} rotation={[0, 0, t * 1.6]}><torusGeometry args={[0.26, 0.04, 8, 20]} /><meshStandardMaterial color="#FACC15" metalness={0.88} roughness={0.18} /></mesh>
      </group>
    );
  }
  if (propId === 'thought_cloud_3d') {
    return (
      <group position={p} scale={sc}>
        {[[-0.25, 0, 0, 0.24], [0, 0.12, 0, 0.30], [0.25, 0, 0, 0.24], [0, -0.06, 0.06, 0.22]].map(([cx, cy, cz, cr], i) => (
          <mesh key={i} position={[cx, cy, cz]} castShadow><sphereGeometry args={[cr, 14, 12]} /><meshStandardMaterial color="#F8FAFC" transparent opacity={0.9} roughness={0.5} /></mesh>
        ))}
      </group>
    );
  }
  if (propId === 'superhero_mask_3d') {
    return (
      <group position={p} rotation={[0, Math.sin(t * 1.4) * 0.25, 0]} scale={sc}>
        <mesh castShadow><sphereGeometry args={[0.42, 18, 16]} /><meshStandardMaterial color="#DC2626" roughness={0.4} /></mesh>
        <mesh position={[-0.14, 0.04, 0.38]} rotation={[0, 0, 0.2]}><boxGeometry args={[0.16, 0.10, 0.04]} /><meshStandardMaterial color="#FFFFFF" emissive="#E0F2FE" emissiveIntensity={0.4} /></mesh>
        <mesh position={[0.14, 0.04, 0.38]} rotation={[0, 0, -0.2]}><boxGeometry args={[0.16, 0.10, 0.04]} /><meshStandardMaterial color="#FFFFFF" emissive="#E0F2FE" emissiveIntensity={0.4} /></mesh>
      </group>
    );
  }
  if (propId === 'ufo_saucer_3d') {
    return (
      <group position={p} rotation={[0.18, t * 1.6, 0]} scale={sc}>
        <mesh scale={[1.6, 0.38, 1.6]} castShadow><sphereGeometry args={[0.38, 22, 14]} /><meshStandardMaterial color="#94A3B8" metalness={0.8} roughness={0.22} /></mesh>
        <mesh position={[0, 0.16, 0]}><sphereGeometry args={[0.24, 16, 12]} /><meshStandardMaterial color="#38BDF8" emissive="#22D3EE" emissiveIntensity={1.2} transparent opacity={0.75} /></mesh>
      </group>
    );
  }
  if (propId === 'red_alarm_siren_3d') {
    const glow = 1.2 + Math.abs(Math.sin(t * 12)) * 2.2;
    const isAnchored = placement === 'tabletop' || placement === 'ground';
    return (
      <group position={isAnchored ? effPos : p} scale={isAnchored ? Math.min(0.58, scale) : sc}>
        <group position={[0, isAnchored ? 0.30 : 0, 0]}>
          <mesh position={[0, -0.22, 0]} castShadow><cylinderGeometry args={[0.32, 0.38, 0.16, 18]} /><meshStandardMaterial color="#1E293B" /></mesh>
          <mesh position={[0, 0.05, 0]}><capsuleGeometry args={[0.22, 0.24, 8, 14]} /><meshStandardMaterial color="#EF4444" emissive="#DC2626" emissiveIntensity={glow} /></mesh>
          <pointLight position={[0, 0.15, 0]} color="#EF4444" intensity={glow * 1.2} distance={4.5} />
        </group>
      </group>
    );
  }
  if (propId === 'diamond_gem_3d') {
    return (
      <group position={p} rotation={[0.15, t * 1.2, 0]} scale={sc}>
        <mesh position={[0, 0.12, 0]} castShadow><coneGeometry args={[0.38, 0.32, 8]} /><meshStandardMaterial color="#38BDF8" emissive="#0284C7" emissiveIntensity={0.65} metalness={0.25} roughness={0.08} /></mesh>
        <mesh position={[0, -0.18, 0]} rotation={[Math.PI, 0, 0]} castShadow><coneGeometry args={[0.38, 0.42, 8]} /><meshStandardMaterial color="#0EA5E9" emissive="#0369A1" emissiveIntensity={0.5} metalness={0.25} roughness={0.08} /></mesh>
      </group>
    );
  }
  if (propId === 'crown_gold_3d') {
    return (
      <group position={p} rotation={[0.15, t * 0.9, 0]} scale={sc}>
        <mesh castShadow><cylinderGeometry args={[0.42, 0.34, 0.28, 16]} /><meshStandardMaterial color="#FACC15" metalness={0.9} roughness={0.16} /></mesh>
        {[0, 1, 2, 3, 4].map((i) => {
          const ang = (i / 5) * Math.PI * 2;
          return <mesh key={i} position={[Math.cos(ang) * 0.34, 0.24, Math.sin(ang) * 0.34]}><coneGeometry args={[0.09, 0.24, 6]} /><meshStandardMaterial color="#FACC15" metalness={0.9} roughness={0.16} /></mesh>;
        })}
      </group>
    );
  }
  if (propId === 'microscope_3d' || propId === 'telescope_3d') {
    const isAnchored = placement === 'tabletop' || placement === 'ground';
    return (
      <group position={isAnchored ? effPos : p} rotation={isAnchored ? [0, rotationY || 0, 0] : [0.1, Math.sin(t * 0.8) * 0.25, 0]} scale={isAnchored ? scale : sc}>
        <group position={[0, isAnchored ? 0.42 : 0, 0]}>
          <mesh position={[0, -0.35, 0]} castShadow><boxGeometry args={[0.48, 0.14, 0.48]} /><meshStandardMaterial color="#334155" /></mesh>
          <mesh position={[0, 0.08, 0]} rotation={[0.38, 0, 0]} castShadow><cylinderGeometry args={[0.12, 0.16, 0.78, 14]} /><meshStandardMaterial color="#FACC15" metalness={0.78} roughness={0.25} /></mesh>
        </group>
      </group>
    );
  }
  if (propId === 'volcano_3d' || propId === 'pyramid_3d') {
    return (
      <group position={p} rotation={[0.15, t * 0.4, 0]} scale={sc}>
        <mesh castShadow><coneGeometry args={[0.56, 0.78, propId === 'pyramid_3d' ? 4 : 16]} /><meshStandardMaterial color={propId === 'pyramid_3d' ? '#EAB308' : '#57534E'} roughness={0.75} /></mesh>
        {propId === 'volcano_3d' ? <mesh position={[0, 0.36, 0]}><sphereGeometry args={[0.14, 10, 10]} /><meshStandardMaterial color="#F97316" emissive="#EF4444" emissiveIntensity={2.0} /></mesh> : null}
      </group>
    );
  }
  if (propId === 'ship_sailing_3d') {
    const isAnchored = placement === 'tabletop' || placement === 'ground';
    return (
      <group position={isAnchored ? effPos : p} rotation={isAnchored ? [0, rotationY || 0.35, 0] : [Math.sin(t * 2.2) * 0.08, 0.35, 0]} scale={isAnchored ? scale : sc}>
        <group position={[0, isAnchored ? 0.22 : 0, 0]}>
          <mesh scale={[1.6, 0.55, 0.8]} castShadow><sphereGeometry args={[0.38, 14, 10, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5]} /><meshStandardMaterial color="#78350F" roughness={0.75} /></mesh>
          <mesh position={[0, 0.36, 0]} castShadow><cylinderGeometry args={[0.03, 0.03, 0.85, 8]} /><meshStandardMaterial color="#451A03" /></mesh>
          <mesh position={[0.05, 0.44, 0]} castShadow><boxGeometry args={[0.04, 0.55, 0.52]} /><meshStandardMaterial color="#F8FAFC" roughness={0.7} /></mesh>
        </group>
      </group>
    );
  }
  if (propId === 'key_gold_3d' || propId === 'lock_padlock_3d') {
    return (
      <group position={p} rotation={[0, t * 1.1, 0]} scale={sc}>
        {propId === 'key_gold_3d' ? (
          <>
            <mesh position={[-0.25, 0, 0]}><torusGeometry args={[0.18, 0.05, 8, 18]} /><meshStandardMaterial color="#FACC15" metalness={0.88} roughness={0.2} /></mesh>
            <mesh position={[0.16, 0, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.045, 0.045, 0.56, 10]} /><meshStandardMaterial color="#FACC15" metalness={0.88} roughness={0.2} /></mesh>
            <mesh position={[0.34, -0.09, 0]}><boxGeometry args={[0.16, 0.14, 0.04]} /><meshStandardMaterial color="#FACC15" metalness={0.88} roughness={0.2} /></mesh>
          </>
        ) : (
          <>
            <mesh position={[0, -0.14, 0]} castShadow><boxGeometry args={[0.56, 0.46, 0.24]} /><meshStandardMaterial color="#FACC15" metalness={0.8} roughness={0.25} /></mesh>
            <mesh position={[0, 0.22, 0]}><torusGeometry args={[0.18, 0.045, 8, 20, Math.PI]} /><meshStandardMaterial color="#CBD5E1" metalness={0.85} roughness={0.2} /></mesh>
          </>
        )}
      </group>
    );
  }
  if (propId === 'battery_charging_3d') {
    return (
      <group position={p} rotation={[0, t * 0.6, 0]} scale={sc}>
        <mesh castShadow><cylinderGeometry args={[0.28, 0.28, 0.72, 18]} /><meshStandardMaterial color="#22C55E" emissive="#16A34A" emissiveIntensity={0.8} roughness={0.28} /></mesh>
        <mesh position={[0, 0.42, 0]}><cylinderGeometry args={[0.12, 0.12, 0.10, 12]} /><meshStandardMaterial color="#CBD5E1" metalness={0.8} /></mesh>
      </group>
    );
  }
  if (propId === 'hourglass_3d') {
    return (
      <group position={p} rotation={[0, t * 0.5, 0]} scale={sc}>
        <mesh position={[0, 0.22, 0]} rotation={[Math.PI, 0, 0]} castShadow><coneGeometry args={[0.30, 0.44, 16]} /><meshStandardMaterial color="#BAE6FD" transparent opacity={0.55} roughness={0.1} /></mesh>
        <mesh position={[0, -0.22, 0]} castShadow><coneGeometry args={[0.30, 0.44, 16]} /><meshStandardMaterial color="#FACC15" roughness={0.45} /></mesh>
        <mesh position={[0, 0.45, 0]}><cylinderGeometry args={[0.34, 0.34, 0.06, 18]} /><meshStandardMaterial color="#D97706" metalness={0.75} /></mesh>
        <mesh position={[0, -0.45, 0]}><cylinderGeometry args={[0.34, 0.34, 0.06, 18]} /><meshStandardMaterial color="#D97706" metalness={0.75} /></mesh>
      </group>
    );
  }
  if (propId === 'sword_medieval_3d') {
    return (
      <group position={p} rotation={[0, t * 0.9, -0.35]} scale={sc}>
        <mesh position={[0, 0.22, 0]} castShadow><boxGeometry args={[0.14, 0.85, 0.05]} /><meshStandardMaterial color="#E2E8F0" metalness={0.9} roughness={0.15} /></mesh>
        <mesh position={[0, -0.22, 0]} castShadow><boxGeometry args={[0.42, 0.08, 0.10]} /><meshStandardMaterial color="#FACC15" metalness={0.85} /></mesh>
        <mesh position={[0, -0.38, 0]}><cylinderGeometry args={[0.045, 0.05, 0.26, 10]} /><meshStandardMaterial color="#78350F" /></mesh>
      </group>
    );
  }
  if (propId === 'camera_cinema_3d') {
    const isAnchored = placement === 'ground' || placement === 'tabletop';
    return (
      <group position={isAnchored ? effPos : p} rotation={isAnchored ? [0, rotationY || 0.35, 0] : [0.1, Math.sin(t) * 0.35, 0]} scale={isAnchored ? scale : sc}>
        <group position={[0, isAnchored ? 0.96 : 0, 0]}>
          <mesh castShadow><boxGeometry args={[0.62, 0.42, 0.38]} /><meshStandardMaterial color="#1E293B" roughness={0.35} /></mesh>
          <mesh position={[0.42, 0, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.16, 0.12, 0.26, 14]} /><meshStandardMaterial color="#38BDF8" metalness={0.7} roughness={0.15} /></mesh>
          <mesh position={[0.12, 0.30, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.12, 0.12, 0.10, 14]} /><meshStandardMaterial color="#334155" /></mesh>
          <mesh position={[-0.14, 0.30, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.12, 0.12, 0.10, 14]} /><meshStandardMaterial color="#334155" /></mesh>
          {isAnchored ? (
            <group>
              <mesh position={[0, -0.24, 0]} castShadow><cylinderGeometry args={[0.06, 0.08, 0.14, 10]} /><meshStandardMaterial color="#0F172A" /></mesh>
              <mesh position={[-0.18, -0.58, 0.14]} rotation={[0.24, 0, -0.32]} castShadow><cylinderGeometry args={[0.025, 0.025, 0.85, 8]} /><meshStandardMaterial color="#334155" metalness={0.6} /></mesh>
              <mesh position={[0.18, -0.58, 0.14]} rotation={[0.24, 0, 0.32]} castShadow><cylinderGeometry args={[0.025, 0.025, 0.85, 8]} /><meshStandardMaterial color="#334155" metalness={0.6} /></mesh>
              <mesh position={[0, -0.58, -0.22]} rotation={[-0.36, 0, 0]} castShadow><cylinderGeometry args={[0.025, 0.025, 0.85, 8]} /><meshStandardMaterial color="#334155" metalness={0.6} /></mesh>
            </group>
          ) : null}
        </group>
      </group>
    );
  }
  /* ---- FAZ 3: 10 YENİ YERLEŞİK HİKÂYE & AKSİYON PROPU (SAHNE EYLEMLERİ İÇİN) ---- */
  if (propId === 'dining_table_set_3d') {
    return (
      <group position={effPos} rotation={[0, rotationY, 0]} scale={scale}>
        {/* Yemek Masası Tablası (y = 0.86, kompakt derinlik = 0.94) */}
        <mesh position={[0, 0.82, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.88, 0.08, 0.94]} />
          <meshStandardMaterial color="#92400E" roughness={0.55} />
        </mesh>
        {[[-0.78, -0.36], [0.78, -0.36], [-0.78, 0.36], [0.78, 0.36]].map(([lx, lz], i) => (
          <mesh key={i} position={[lx, 0.40, lz]} castShadow>
            <boxGeometry args={[0.10, 0.80, 0.10]} />
            <meshStandardMaterial color="#78350F" roughness={0.65} />
          </mesh>
        ))}
        {/* Tabaklar */}
        {[-0.48, 0.48].map((px, i) => (
          <mesh key={i} position={[px, 0.87, 0.16]} castShadow>
            <cylinderGeometry args={[0.16, 0.14, 0.03, 16]} />
            <meshStandardMaterial color="#F8FAFC" roughness={0.3} />
          </mesh>
        ))}
        {/* İki Yan Sandalye + İki Arka Sandalye (oturan aktörler gerçek sandalyeye oturur) */}
        {[-1.12, 1.12].map((cx, i) => (
          <group key={`side-${i}`} position={[cx, 0, 0]}>
            <mesh position={[0, 0.45, 0]} castShadow><boxGeometry args={[0.42, 0.06, 0.42]} /><meshStandardMaterial color="#78350F" roughness={0.65} /></mesh>
            <mesh position={[cx < 0 ? -0.18 : 0.18, 0.72, 0]} castShadow><boxGeometry args={[0.06, 0.54, 0.42]} /><meshStandardMaterial color="#78350F" roughness={0.65} /></mesh>
            <mesh position={[0, 0.22, 0]} castShadow><boxGeometry args={[0.36, 0.44, 0.36]} /><meshStandardMaterial color="#451A03" roughness={0.75} /></mesh>
          </group>
        ))}
        {[-0.58, 0.58].map((cx, i) => (
          <group key={`rear-${i}`} position={[cx, 0, -0.82]}>
            <mesh position={[0, 0.45, 0]} castShadow><boxGeometry args={[0.44, 0.06, 0.42]} /><meshStandardMaterial color="#78350F" roughness={0.65} /></mesh>
            <mesh position={[0, 0.72, -0.20]} castShadow><boxGeometry args={[0.44, 0.54, 0.06]} /><meshStandardMaterial color="#78350F" roughness={0.65} /></mesh>
            <mesh position={[0, 0.22, 0]} castShadow><boxGeometry args={[0.38, 0.44, 0.36]} /><meshStandardMaterial color="#451A03" roughness={0.75} /></mesh>
          </group>
        ))}
      </group>
    );
  }
  if (propId === 'black_briefcase_3d') {
    const lidAngle = animAction === 'open_lid' ? -Math.min(1.65, t * 2.4) : 0;
    return (
      <group position={p} rotation={[0, rotationY, 0]} scale={sc}>
        {/* Alt Kasa */}
        <mesh position={[0, 0.08, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.68, 0.12, 0.46]} />
          <meshStandardMaterial color="#0F172A" roughness={0.35} metalness={0.25} />
        </mesh>
        {/* İçi Parlayan Belgeler */}
        {animAction === 'open_lid' ? (
          <mesh position={[0, 0.145, 0]}>
            <boxGeometry args={[0.56, 0.03, 0.36]} />
            <meshStandardMaterial color="#FEF3C7" emissive="#FDE047" emissiveIntensity={0.45} />
          </mesh>
        ) : null}
        {/* Menteşeli Üst Kapak */}
        <group position={[0, 0.14, -0.22]} rotation={[lidAngle, 0, 0]}>
          <mesh position={[0, 0.04, 0.22]} castShadow>
            <boxGeometry args={[0.68, 0.07, 0.46]} />
            <meshStandardMaterial color="#1E293B" roughness={0.32} metalness={0.3} />
          </mesh>
          {/* Altın Kilitler */}
          {[-0.2, 0.2].map((kx, i) => (
            <mesh key={i} position={[kx, 0.04, 0.455]}>
              <boxGeometry args={[0.07, 0.05, 0.025]} />
              <meshStandardMaterial color="#FACC15" metalness={0.9} roughness={0.18} />
            </mesh>
          ))}
        </group>
        {/* Çanta Sapı */}
        <mesh position={[0, 0.10, 0.27]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.09, 0.02, 8, 16, Math.PI]} />
          <meshStandardMaterial color="#94A3B8" metalness={0.85} roughness={0.2} />
        </mesh>
      </group>
    );
  }
  if (propId === 'bank_deeds_papers_3d') {
    const slideX = animAction === 'slide_out' ? Math.sin(Math.min(1, t * 1.6) * Math.PI * 0.5) * 0.22 : 0;
    return (
      <group position={[p[0] + slideX, p[1], p[2]]} rotation={[0, rotationY, 0]} scale={sc}>
        <mesh position={[0, 0.03, 0]} castShadow><boxGeometry args={[0.64, 0.04, 0.48]} /><meshStandardMaterial color="#FDE68A" roughness={0.75} /></mesh>
        <mesh position={[0.04, 0.06, 0.02]} rotation={[-Math.PI / 2, 0, -0.08]}>
          <planeGeometry args={[0.56, 0.42]} />
          <meshBasicMaterial map={phoneTex} />
        </mesh>
        <mesh position={[0.20, 0.07, 0.12]}>
          <cylinderGeometry args={[0.055, 0.055, 0.02, 16]} />
          <meshStandardMaterial color="#DC2626" roughness={0.35} />
        </mesh>
      </group>
    );
  }
  if (propId === 'luxury_sedan_3d' || propId === 'old_rusty_car_3d') {
    const isLux = propId === 'luxury_sedan_3d';
    const bodyCol = isLux ? '#2563EB' : '#4B6B68';
    const roofCol = isLux ? '#3B82F6' : '#57534E';
    const doorSwing = (isLux && animAction === 'door_open') ? Math.min(0.95, t * 1.9) : 0;
    const tiltZ = isLux ? 0 : -0.035;
    return (
      <group position={effPos} rotation={[0, rotationY, tiltZ]} scale={scale}>
        {/* Alt Şasi Gövdesi */}
        <mesh position={[0, 0.46, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.55, 0.48, 1.18]} />
          <meshStandardMaterial color={bodyCol} metalness={isLux ? 0.52 : 0.2} roughness={isLux ? 0.24 : 0.85} />
        </mesh>
        {/* Kabin + Tavan */}
        <mesh position={[-0.12, 0.86, 0]} castShadow>
          <boxGeometry args={[1.38, 0.42, 1.04]} />
          <meshStandardMaterial color={roofCol} metalness={isLux ? 0.52 : 0.2} roughness={isLux ? 0.24 : 0.8} />
        </mesh>
        {/* Ön ve Yan Camlar */}
        <mesh position={[-0.12, 0.86, 0]}>
          <boxGeometry args={[1.41, 0.29, 1.06]} />
          <meshStandardMaterial color={isLux ? '#BAE6FD' : '#94A3B8'} metalness={0.45} roughness={0.10} opacity={0.9} transparent />
        </mesh>
        {/* Açılan Arka Yolcu Kapısı (Belirgin Çerçeve & Krom Kol) */}
        {isLux ? (
          <group position={[-0.45, 0.48, 0.60]} rotation={[0, -doorSwing, 0]}>
            <mesh position={[0.35, 0, 0]} castShadow>
              <boxGeometry args={[0.72, 0.44, 0.06]} />
              <meshStandardMaterial color="#1D4ED8" metalness={0.55} roughness={0.22} />
            </mesh>
            <mesh position={[0.35, 0.22, 0]}><boxGeometry args={[0.74, 0.035, 0.075]} /><meshStandardMaterial color="#F1F5F9" metalness={0.9} roughness={0.16} /></mesh>
            <mesh position={[0.35, -0.22, 0]}><boxGeometry args={[0.74, 0.035, 0.075]} /><meshStandardMaterial color="#F1F5F9" metalness={0.9} roughness={0.16} /></mesh>
            <mesh position={[0.58, 0.06, 0.045]}><boxGeometry args={[0.16, 0.042, 0.024]} /><meshStandardMaterial color="#F1F5F9" metalness={0.92} roughness={0.15} /></mesh>
          </group>
        ) : null}
        {/* Ön Tampon Krom Izgara */}
        {isLux ? (
          <mesh position={[1.29, 0.42, 0]}>
            <boxGeometry args={[0.06, 0.22, 0.64]} />
            <meshStandardMaterial color="#F1F5F9" metalness={0.92} roughness={0.16} />
          </mesh>
        ) : null}
        {/* Krom Bel Şeridi & Farlar */}
        <mesh position={[0, 0.68, 0.60]}><boxGeometry args={[2.56, 0.06, 0.024]} /><meshStandardMaterial color="#F1F5F9" metalness={0.92} roughness={0.16} /></mesh>
        <mesh position={[0, 0.68, -0.60]}><boxGeometry args={[2.56, 0.06, 0.024]} /><meshStandardMaterial color="#F1F5F9" metalness={0.92} roughness={0.16} /></mesh>
        {[-0.38, 0.38].map((fz, i) => (
          <mesh key={i} position={[1.28, 0.50, fz]}>
            <boxGeometry args={[0.05, 0.15, 0.26]} />
            <meshStandardMaterial color={isLux ? '#FEF08A' : '#FDE047'} emissive={isLux ? '#FEF08A' : '#FACC15'} emissiveIntensity={isLux ? 2.2 : 0.7} />
          </mesh>
        ))}
        {/* 4 Tekerlek + Jantlar */}
        {[[-0.78, -0.58], [0.78, -0.58], [-0.78, 0.58], [0.78, 0.58]].map(([wx, wz], i) => (
          <group key={i} position={[wx, 0.24, wz]}>
            <mesh rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.24, 0.24, 0.18, 18]} /><meshStandardMaterial color="#090D16" roughness={0.85} /></mesh>
            <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.135, 0.135, 0.195, 12]} /><meshStandardMaterial color={isLux ? '#F1F5F9' : '#78716C'} metalness={0.85} roughness={0.22} /></mesh>
          </group>
        ))}
      </group>
    );
  }
  if (propId === 'horse_3d') {
    const isTrotting = animAction === 'trot_in' || animAction === 'trot';
    const legSwing = isTrotting ? Math.sin(t * 9.5) * 0.42 : Math.sin(t * 2.2) * 0.06;
    const bobH = isTrotting ? Math.abs(Math.cos(t * 9.5)) * 0.06 : Math.sin(t * 2.2) * 0.02;
    return (
      <group position={[effPos[0], effPos[1] + bobH, effPos[2]]} rotation={[0, rotationY, 0]} scale={scale}>
        {/* Gövde */}
        <mesh position={[0, 1.05, 0]} scale={[1.65, 0.85, 0.85]} castShadow receiveShadow>
          <capsuleGeometry args={[0.32, 0.65, 8, 14]} />
          <meshStandardMaterial color="#78350F" roughness={0.72} />
        </mesh>
        {/* Eyer */}
        <mesh position={[0, 1.32, 0]} castShadow><boxGeometry args={[0.48, 0.14, 0.56]} /><meshStandardMaterial color="#451A03" roughness={0.65} /></mesh>
        {/* Boyun & Baş */}
        <group position={[0.62, 1.36, 0]} rotation={[0, 0, -0.45 + Math.sin(t * 2.5) * 0.06]}>
          <mesh position={[0, 0.25, 0]} castShadow><capsuleGeometry args={[0.18, 0.44, 6, 12]} /><meshStandardMaterial color="#78350F" roughness={0.72} /></mesh>
          {/* Yele */}
          <mesh position={[-0.14, 0.28, 0]}><boxGeometry args={[0.10, 0.50, 0.08]} /><meshStandardMaterial color="#1C1917" roughness={0.85} /></mesh>
          {/* Kafa + Burun */}
          <mesh position={[0.16, 0.52, 0]} rotation={[0, 0, -0.75]} castShadow><boxGeometry args={[0.24, 0.44, 0.22]} /><meshStandardMaterial color="#92400E" roughness={0.72} /></mesh>
          {[-0.08, 0.08].map((ez, i) => (
            <mesh key={i} position={[0.04, 0.66, ez]}><coneGeometry args={[0.045, 0.14, 8]} /><meshStandardMaterial color="#78350F" roughness={0.72} /></mesh>
          ))}
        </group>
        {/* Kuyruk */}
        <mesh position={[-0.78, 1.05, 0]} rotation={[0, 0, 0.55 + Math.sin(t * 4) * 0.15]} castShadow>
          <capsuleGeometry args={[0.08, 0.48, 6, 10]} /><meshStandardMaterial color="#1C1917" roughness={0.85} />
        </mesh>
        {/* 4 Bacak */}
        {[[-0.45, -0.18, legSwing], [-0.45, 0.18, -legSwing], [0.45, -0.18, -legSwing], [0.45, 0.18, legSwing]].map(([lx, lz, rot], i) => (
          <group key={i} position={[lx, 0.88, lz]} rotation={[0, 0, rot]}>
            <mesh position={[0, -0.42, 0]} castShadow><cylinderGeometry args={[0.075, 0.06, 0.82, 10]} /><meshStandardMaterial color="#78350F" roughness={0.75} /></mesh>
            <mesh position={[0, -0.84, 0]}><cylinderGeometry args={[0.07, 0.075, 0.09, 10]} /><meshStandardMaterial color="#1C1917" roughness={0.6} /></mesh>
          </group>
        ))}
      </group>
    );
  }
  if (propId === 'fireplace_hearth_3d') {
    const flick = 1 + Math.sin(t * 16) * 0.14;
    return (
      <group position={effPos} rotation={[0, rotationY, 0]} scale={scale}>
        {/* Taş Şömine Gövdesi */}
        <mesh position={[0, 1.45, -0.1]} castShadow receiveShadow><boxGeometry args={[1.65, 2.9, 0.65]} /><meshStandardMaterial color="#64748B" roughness={0.88} /></mesh>
        {/* Ahşap Şömine Rafı */}
        <mesh position={[0, 1.28, 0.25]} castShadow><boxGeometry args={[1.82, 0.12, 0.34]} /><meshStandardMaterial color="#78350F" roughness={0.65} /></mesh>
        {/* Ateş Ocağı Boşluğu + Odunlar */}
        <mesh position={[0, 0.58, 0.12]}><boxGeometry args={[1.05, 0.96, 0.32]} /><meshStandardMaterial color="#0F172A" roughness={0.95} /></mesh>
        {[-0.18, 0.16].map((ox, i) => (
          <mesh key={i} position={[ox, 0.22, 0.18]} rotation={[0, i ? 0.35 : -0.35, Math.PI / 2]}><cylinderGeometry args={[0.07, 0.07, 0.56, 8]} /><meshStandardMaterial color="#451A03" roughness={0.9} /></mesh>
        ))}
        {/* Dans Eden Alevler + Sıcak Işık */}
        <mesh position={[0, 0.45, 0.18]} scale={[1, flick, 1]}><coneGeometry args={[0.24, 0.54, 12]} /><meshStandardMaterial color="#F97316" emissive="#EA580C" emissiveIntensity={1.8} /></mesh>
        <mesh position={[-0.12, 0.40, 0.20]} scale={[1, 1.15 - (flick - 1), 1]}><coneGeometry args={[0.14, 0.38, 10]} /><meshStandardMaterial color="#FACC15" emissive="#FDE047" emissiveIntensity={2.2} /></mesh>
        <pointLight position={[0, 0.72, 0.85]} color="#FB923C" intensity={2.4 * flick} distance={5.5} />
      </group>
    );
  }
  if (propId === 'cooking_pot_stove_3d') {
    return (
      <group position={effPos} rotation={[0, rotationY, 0]} scale={scale}>
        {/* Mutfak Tezgahı / Ocak */}
        <mesh position={[0, 0.45, 0]} castShadow receiveShadow><boxGeometry args={[1.18, 0.90, 0.76]} /><meshStandardMaterial color="#92400E" roughness={0.75} /></mesh>
        <mesh position={[0, 0.92, 0]} castShadow><boxGeometry args={[1.24, 0.08, 0.82]} /><meshStandardMaterial color="#CBD5E1" roughness={0.45} /></mesh>
        {/* Sıcak Ocak Halkası */}
        <mesh position={[0, 0.97, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.26, 0.025, 8, 22]} /><meshStandardMaterial color="#EF4444" emissive="#DC2626" emissiveIntensity={1.5} /></mesh>
        {/* Büyük Tencere & İçinde Çorba/Yemek */}
        <mesh position={[0, 1.16, 0]} castShadow><cylinderGeometry args={[0.28, 0.25, 0.36, 18]} /><meshStandardMaterial color="#334155" metalness={0.65} roughness={0.32} /></mesh>
        <mesh position={[0, 1.32, 0]}><cylinderGeometry args={[0.25, 0.25, 0.03, 16]} /><meshStandardMaterial color="#F59E0B" roughness={0.25} /></mesh>
        {/* Yükselen Buhar Halkaları */}
        {[0, 1, 2].map((i) => {
          const lift = ((t * 0.65 + i * 0.33) % 1);
          return (
            <mesh key={i} position={[Math.sin(t * 2 + i) * 0.05, 1.42 + lift * 0.55, 0]}>
              <sphereGeometry args={[0.08 + lift * 0.05, 8, 8]} />
              <meshStandardMaterial color="#FFFFFF" transparent opacity={0.45 * (1 - lift)} />
            </mesh>
          );
        })}
      </group>
    );
  }
  if (propId === 'wooden_doorway_3d') {
    const openAng = animAction === 'door_open' ? Math.min(1.15, t * 1.6) : 0.35;
    return (
      <group position={effPos} rotation={[0, rotationY, 0]} scale={scale}>
        {/* Kapı Eşiği Paspası (sınırı netleştirir) */}
        <mesh position={[0, 0.015, 0.42]} receiveShadow>
          <boxGeometry args={[1.08, 0.03, 0.62]} />
          <meshStandardMaterial color="#B45309" roughness={0.92} />
        </mesh>
        {/* Kapı Kasası */}
        <mesh position={[-0.58, 1.25, 0]} castShadow><boxGeometry args={[0.14, 2.5, 0.24]} /><meshStandardMaterial color="#78350F" roughness={0.75} /></mesh>
        <mesh position={[0.58, 1.25, 0]} castShadow><boxGeometry args={[0.14, 2.5, 0.24]} /><meshStandardMaterial color="#78350F" roughness={0.75} /></mesh>
        <mesh position={[0, 2.52, 0]} castShadow><boxGeometry args={[1.30, 0.16, 0.26]} /><meshStandardMaterial color="#78350F" roughness={0.75} /></mesh>
        {/* Menteşeli Ahşap Kapı Kanadı */}
        <group position={[-0.50, 1.22, 0]} rotation={[0, -openAng, 0]}>
          <mesh position={[0.50, 0, 0]} castShadow><boxGeometry args={[1.0, 2.38, 0.09]} /><meshStandardMaterial color="#92400E" roughness={0.68} /></mesh>
          <mesh position={[0.88, -0.05, 0.07]}><sphereGeometry args={[0.05, 10, 10]} /><meshStandardMaterial color="#FACC15" metalness={0.85} /></mesh>
        </group>
      </group>
    );
  }
  if (propId === 'grocery_shelf_coupons_3d') {
    return (
      <group position={effPos} rotation={[0, rotationY, 0]} scale={scale}>
        <mesh position={[0, 1.15, 0]} castShadow><boxGeometry args={[1.85, 2.3, 0.56]} /><meshStandardMaterial color="#CBD5E1" roughness={0.55} /></mesh>
        {[0.55, 1.15, 1.75].map((sy, r) => (
          <group key={r} position={[0, sy, 0.12]}>
            {[-0.58, -0.20, 0.20, 0.58].map((bx, c) => (
              <mesh key={c} position={[bx, 0.18, 0.04]} castShadow>
                <boxGeometry args={[0.26, 0.30, 0.22]} />
                <meshStandardMaterial color={['#EF4444', '#22C55E', '#38BDF8', '#F59E0B'][(r + c) % 4]} roughness={0.5} />
              </mesh>
            ))}
            <mesh position={[0, -0.02, 0.20]}><boxGeometry args={[1.76, 0.08, 0.03]} /><meshStandardMaterial color="#FACC15" /></mesh>
          </group>
        ))}
      </group>
    );
  }

  if (propId === 'gift_box_3d') {
    const isAnchored = placement === 'tabletop' || placement === 'ground';
    return (
      <group position={isAnchored ? effPos : p} rotation={isAnchored ? [0, rotationY || 0.25, 0] : [0.15, t * 0.85, 0]} scale={isAnchored ? scale : sc}>
        <group position={[0, isAnchored ? 0.30 : 0, 0]}>
          <mesh castShadow><boxGeometry args={[0.64, 0.60, 0.64]} /><meshStandardMaterial color="#EC4899" roughness={0.45} /></mesh>
          <mesh><boxGeometry args={[0.68, 0.16, 0.68]} /><meshStandardMaterial color="#FACC15" metalness={0.5} /></mesh>
          <mesh><boxGeometry args={[0.16, 0.64, 0.68]} /><meshStandardMaterial color="#FACC15" metalness={0.5} /></mesh>
        </group>
      </group>
    );
  }

  // fire_flame_3d ve genel fallback
  return (
    <group position={p} scale={[sc, sc * (1 + Math.sin(t * 14) * 0.12), sc]}>
      <mesh castShadow><coneGeometry args={[0.34, 0.78, 16]} /><meshStandardMaterial color="#F97316" emissive="#EA580C" emissiveIntensity={1.6} /></mesh>
      <mesh position={[0, -0.06, 0.05]}><coneGeometry args={[0.20, 0.52, 12]} /><meshStandardMaterial color="#FACC15" emissive="#FDE047" emissiveIntensity={2.2} /></mesh>
      <pointLight position={[0, 0.1, 0.35]} color="#FB923C" intensity={2.0} distance={4} />
    </group>
  );
};

export const HeroProp3D = (props) => {
  const isHolo = String(props.renderStyle || 'solid').toLowerCase() === 'hologram';
  const pid = props.propId || 'lightbulb_glow';
  if (!isHolo || pid === 'custom' || pid === 'earth_globe_3d') {
    return <HeroProp3DInner {...props} />;
  }
  const f = Math.max(0, Number(props.frame) || 0);
  const t = f / Math.max(1, Number(props.fps) || 30);
  const rawPos = Array.isArray(props.position) ? props.position : [0, 1.85, 0];
  const holoCol = props.accentColor && props.accentColor !== '#FACC15' ? props.accentColor : '#38BDF8';
  return (
    <HologramWrapper3D position={rawPos} t={t} accentColor={holoCol}>
      <HeroProp3DInner {...props} position={[0, 0, 0]} moveTo={null} placement="floating" renderStyle="solid" />
    </HologramWrapper3D>
  );
};
