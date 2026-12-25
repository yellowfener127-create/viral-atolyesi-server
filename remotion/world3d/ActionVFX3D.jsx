import React from 'react';

function easeOutQuad(x) {
  const v = Math.max(0, Math.min(1, x));
  return 1 - (1 - v) * (1 - v);
}

/**
 * Computes approximate world position of an actor's hand given their world slot & Y-rotation.
 * In StylizedCharacter3D, local +Z is forward, x = -0.33 is left arm group, x = +0.33 is right arm group.
 */
function getActorHandWorldPos(actor, hand = 'right') {
  const ax = Number(actor && actor.x) || 0;
  const az = Number(actor && actor.z) || 0;
  const rotY = Number(actor && actor.rotationY) || 0;
  const pose = String((actor && actor.pose) || '').toLowerCase();
  const isLow = pose === 'kneel_dig' || pose === 'crouch' || pose === 'sit' || pose === 'laugh_sit';
  const sideLocalX = hand === 'left' ? -0.28 : 0.28;
  const fwdLocalZ = 0.52;
  const sinR = Math.sin(rotY);
  const cosR = Math.cos(rotY);
  return [
    ax + sideLocalX * cosR + fwdLocalZ * sinR,
    isLow ? 0.72 : 1.02,
    az - sideLocalX * sinR + fwdLocalZ * cosR
  ];
}

function resolveTargetWorldPos(inter, actor, actors = [], props = [], isLakeShore = false) {
  if (Array.isArray(inter && inter.targetPos) && inter.targetPos.length >= 3) {
    return [Number(inter.targetPos[0]) || 0, Number(inter.targetPos[1]) || 0.03, Number(inter.targetPos[2]) || 0];
  }
  const tKey = String((inter && inter.target) || '').trim().toLowerCase();
  const ax = Number(actor && actor.x) || 0;
  const az = Number(actor && actor.z) || 0;
  const rotY = Number(actor && actor.rotationY) || 0;
  if (tKey === 'lake' || tKey === 'water' || tKey === 'göl' || tKey === 'gol' || tKey === 'su' || (isLakeShore && !tKey)) {
    const dirX = Math.sin(rotY);
    const dirZ = Math.cos(rotY);
    const tz = dirZ < -0.15 ? Math.min(-1.05, az + dirZ * 0.95) : Math.min(-1.05, az - 0.85);
    return [ax + dirX * 0.55, 0.02, tz];
  }
  const matchedProp = (Array.isArray(props) ? props : []).find((p) => p && String(p.id || '').toLowerCase().includes(tKey));
  if (matchedProp && tKey) {
    return [Number(matchedProp.x) || 0, matchedProp.surface === 'table' ? 0.98 : 0.34, Number(matchedProp.z) || 0];
  }
  const matchedAct = (Array.isArray(actors) ? actors : []).find((a) => a && String(a.castId || '').toLowerCase() === tKey);
  if (matchedAct && tKey) {
    return [Number(matchedAct.x) || 0, 0.95, Number(matchedAct.z) || 0];
  }
  return [ax + Math.sin(rotY) * 0.72, 0.03, az + Math.cos(rotY) * 0.72];
}

const PourStreamVFX = ({ origin, target, color = '#FFFDF7', localTime = 0, seed = 0 }) => {
  const dropCount = 10;
  const drops = [];
  for (let i = 0; i < dropCount; i++) {
    const u = ((localTime * 1.35) + i / dropCount + seed * 0.13) % 1;
    const x = origin[0] + (target[0] - origin[0]) * u;
    const z = origin[2] + (target[2] - origin[2]) * u;
    const arcY = origin[1] + (target[1] - origin[1]) * (u * u) + Math.sin(u * Math.PI) * 0.04;
    const sc = 0.028 + Math.sin(u * Math.PI) * 0.011;
    drops.push(
      <mesh key={`drop-${i}`} position={[x, Math.max(target[1], arcY), z]} scale={[0.85, 2.05, 0.85]}>
        <sphereGeometry args={[sc, 10, 10]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.35} roughness={0.14} />
      </mesh>
    );
  }
  const rip0 = ((localTime * 1.1) + seed * 0.2) % 1;
  const rip1 = ((localTime * 1.1) + 0.5 + seed * 0.2) % 1;
  return (
    <group>
      {drops}
      {[rip0, rip1].map((ru, ri) => (
        <mesh key={`rip-${ri}`} position={[target[0], target[1] + 0.015, target[2]]} rotation={[-Math.PI / 2, 0, 0]} scale={[0.35 + ru * 1.55, 0.35 + ru * 1.55, 1]}>
          <ringGeometry args={[0.15, 0.22, 24]} />
          <meshBasicMaterial color={color} transparent opacity={(1 - ru) * 0.88} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
};

const DropImpactVFX = ({ origin, targetY = 0.03, color = '#FFFDF7', localTime = 0, startTime = 0 }) => {
  const dt = Math.max(0, localTime - startTime);
  const fallDur = 0.45;
  if (dt <= fallDur) {
    const u = dt / fallDur;
    const y = origin[1] + (targetY - origin[1]) * (u * u);
    return (
      <mesh position={[origin[0], Math.max(targetY, y), origin[2]]} castShadow>
        <sphereGeometry args={[0.065, 10, 10]} />
        <meshStandardMaterial color={color} roughness={0.35} />
      </mesh>
    );
  }
  const ru = Math.min(1, (dt - fallDur) / 0.85);
  return (
    <group position={[origin[0], targetY + 0.01, origin[2]]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} scale={[0.3 + ru * 1.6, 0.3 + ru * 1.6, 1]}>
        <ringGeometry args={[0.12, 0.19, 20]} />
        <meshBasicMaterial color={color} transparent opacity={(1 - ru) * 0.7} depthWrite={false} />
      </mesh>
    </group>
  );
};

/**
 * Evrensel Fiziksel Etkileşim Efekt Katmanı (ActionVFX3D):
 * pour_into (beyaz yoğurt/çay/kahve/su akışı + dalga halkası), drop_impact, whisper_waves vb.
 */
export const ActionVFX3D = ({
  interactions = [],
  actors = [],
  props = [],
  isLakeShore = false,
  localTime = 0,
  shotDur = 4
}) => {
  const list = Array.isArray(interactions) ? interactions : [];
  if (!list.length) return null;
  const prog = localTime / Math.max(0.5, Number(shotDur) || 4);

  return (
    <group>
      {list.map((inter, idx) => {
        if (!inter || typeof inter !== 'object') return null;
        const type = String(inter.type || '').trim().toLowerCase();
        const startPct = inter.startPct != null ? Number(inter.startPct) : 0;
        const endPct = inter.endPct != null ? Number(inter.endPct) : 1;
        if (prog < startPct || prog > endPct) return null;

        const actorKey = String(inter.actor || '').trim().toLowerCase();
        const actor = (Array.isArray(actors) ? actors : []).find((a) =>
          a && String(a.castId || '').toLowerCase() === actorKey
        ) || (Array.isArray(actors) ? actors[0] : null);
        if (!actor) return null;

        if (type === 'pour_into' || type === 'pour_stream') {
          const origin = getActorHandWorldPos(actor, inter.toolHand || inter.hand || 'right');
          const target = resolveTargetWorldPos(inter, actor, actors, props, isLakeShore);
          return (
            <PourStreamVFX
              key={`vfx-pour-${idx}`}
              origin={origin}
              target={target}
              color={inter.liquidColor || '#FFFDF7'}
              localTime={localTime}
              seed={idx + 1}
            />
          );
        }

        if (type === 'drop_impact') {
          const origin = getActorHandWorldPos(actor, inter.hand || 'right');
          return (
            <DropImpactVFX
              key={`vfx-drop-${idx}`}
              origin={origin}
              targetY={0.03}
              color={inter.liquidColor || '#F8FAFC'}
              localTime={localTime}
              startTime={startPct * Math.max(0.5, Number(shotDur) || 4)}
            />
          );
        }

        if (type === 'whisper_to' || type === 'whisper_waves') {
          const targetKey = String(inter.target || '').trim().toLowerCase();
          const tgt = (Array.isArray(actors) ? actors : []).find((a) => a && String(a.castId || '').toLowerCase() === targetKey);
          if (!tgt) return null;
          const mx = ((Number(actor.x) || 0) + (Number(tgt.x) || 0)) * 0.5;
          const mz = ((Number(actor.z) || 0) + (Number(tgt.z) || 0)) * 0.5;
          const pulse = ((localTime * 2.2) + idx * 0.3) % 1;
          return (
            <mesh key={`vfx-wh-${idx}`} position={[mx, 1.56, mz + 0.16]} scale={[0.5 + pulse * 0.7, 0.5 + pulse * 0.7, 1]}>
              <ringGeometry args={[0.05, 0.08, 16, 1, 0, Math.PI]} />
              <meshBasicMaterial color="#38BDF8" transparent opacity={(1 - pulse) * 0.65} depthWrite={false} />
            </mesh>
          );
        }

        return null;
      })}
    </group>
  );
};
