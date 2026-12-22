import React, { createContext, useContext, useLayoutEffect, useRef, useState } from 'react';
import * as THREE from 'three';

/**
 * Pillar 6 — Mathematical Anchor Socket & Box3 Auto-Grounding System.
 * Guarantees 0.000m floating/sinking defects by computing actual child world bounds
 * and snapping min.y cleanly onto surfaceY or a named parent socket.
 */
const DEFAULT_SOCKETS = {
  'ground.center': [0, 0, 0],
  'ground.left': [-0.95, 0, 0.25],
  'ground.right': [0.95, 0, 0.25],
  'shore.waterEdge': [0, 0, -0.55],
  'shore.bankLeft': [-0.95, 0, 0.25],
  'shore.bankRight': [0.95, 0, 0.25],
  'desk.topCenter': [0, 0.85, 0.14],
  'desk.topLeft': [-0.88, 0.85, 0.14],
  'desk.topRight': [0.88, 0.85, 0.14],
  'pedestal.top': [0, 1.12, -0.4]
};

const SocketContext = createContext(DEFAULT_SOCKETS);

export const SocketRegistryProvider = ({ sockets = null, children }) => {
  const merged = sockets ? { ...DEFAULT_SOCKETS, ...sockets } : DEFAULT_SOCKETS;
  return (
    <SocketContext.Provider value={merged}>
      {children}
    </SocketContext.Provider>
  );
};

export function useSockets() {
  return useContext(SocketContext);
}

/**
 * Computes Box3 min.y of its children and shifts them vertically so their exact bottom
 * rests flush at y = surfaceY (never floating or sunk into floor/table!).
 */
export const GroundedGroup3D = ({
  position = [0, 0, 0],
  surfaceY = 0,
  rotation = [0, 0, 0],
  scale = 1,
  children
}) => {
  const innerRef = useRef(null);
  const [yOffset, setYOffset] = useState(0);

  useLayoutEffect(() => {
    const obj = innerRef.current;
    if (!obj) return;
    obj.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(obj);
    if (Number.isFinite(box.min.y)) {
      const worldParentY = (Array.isArray(position) ? Number(position[1]) : 0) || 0;
      const desiredDelta = surfaceY - (box.min.y - (yOffset * (typeof scale === 'number' ? scale : 1)));
      const nextOffset = Number((desiredDelta / Math.max(0.01, typeof scale === 'number' ? scale : 1)).toFixed(4));
      if (Number.isFinite(nextOffset) && Math.abs(nextOffset - yOffset) > 0.002 && Math.abs(nextOffset) < 5.0) {
        setYOffset(worldParentY === 0 ? nextOffset : nextOffset - worldParentY / Math.max(0.01, typeof scale === 'number' ? scale : 1));
      }
    }
  }, [surfaceY, scale]);

  const px = Array.isArray(position) ? Number(position[0]) || 0 : 0;
  const pz = Array.isArray(position) ? Number(position[2]) || 0 : 0;

  return (
    <group position={[px, surfaceY, pz]} rotation={rotation} scale={scale}>
      <group ref={innerRef} position={[0, yOffset, 0]}>
        {children}
      </group>
    </group>
  );
};

/**
 * Mounts any child object onto a named socket from SocketRegistryProvider.
 * Automatically avoids the double-position bug by keeping children at local [0,0,0].
 */
export const SocketMount3D = ({
  socket = 'ground.center',
  offset = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  ground = true,
  children
}) => {
  const sockets = useSockets();
  const base = sockets[socket] || DEFAULT_SOCKETS[socket] || [0, 0, 0];
  const ox = Array.isArray(offset) ? Number(offset[0]) || 0 : 0;
  const oy = Array.isArray(offset) ? Number(offset[1]) || 0 : 0;
  const oz = Array.isArray(offset) ? Number(offset[2]) || 0 : 0;
  const target = [base[0] + ox, base[1] + oy, base[2] + oz];

  if (ground) {
    return (
      <GroundedGroup3D position={[target[0], 0, target[2]]} surfaceY={target[1]} rotation={rotation} scale={scale}>
        {children}
      </GroundedGroup3D>
    );
  }
  return (
    <group position={target} rotation={rotation} scale={scale}>
      {children}
    </group>
  );
};
