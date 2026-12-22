'use strict';

/**
 * Pillar 6 — Pure-Node Deterministic 3D Layout Solver.
 * Computes AABBs, detects overlaps before PNG rendering, resolves named sockets,
 * and projects 3D coordinates into the exact 9:16 portrait camera frustum.
 */
const STANDARD_STAGE_SOCKETS = Object.freeze({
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
});

function resolveNamedSocket(sockets = STANDARD_STAGE_SOCKETS, socketName = 'ground.center', offset = [0, 0, 0]) {
  const pool = sockets && typeof sockets === 'object' ? { ...STANDARD_STAGE_SOCKETS, ...sockets } : STANDARD_STAGE_SOCKETS;
  const base = Array.isArray(pool[socketName]) ? pool[socketName] : STANDARD_STAGE_SOCKETS['ground.center'];
  const ox = Array.isArray(offset) ? Number(offset[0]) || 0 : 0;
  const oy = Array.isArray(offset) ? Number(offset[1]) || 0 : 0;
  const oz = Array.isArray(offset) ? Number(offset[2]) || 0 : 0;
  return [
    Number((base[0] + ox).toFixed(3)),
    Number((base[1] + oy).toFixed(3)),
    Number((base[2] + oz).toFixed(3))
  ];
}

function computeAabbFromSpec(item = {}) {
  const pos = Array.isArray(item.position) ? item.position : [0, 0, 0];
  const size = Array.isArray(item.size) ? item.size : [0.6, 0.6, 0.6];
  const scale = Number.isFinite(Number(item.scale)) ? Number(item.scale) : 1;
  const sx = Math.abs((Number(size[0]) || 0.5) * scale);
  const sy = Math.abs((Number(size[1]) || 0.5) * scale);
  const sz = Math.abs((Number(size[2]) || 0.5) * scale);
  const cx = Number(pos[0]) || 0;
  const py = Number(pos[1]) || 0;
  const cz = Number(pos[2]) || 0;
  const anchorBottom = item.anchor === 'bottom' || item.placement === 'ground' || item.placement === 'tabletop';
  return {
    id: String(item.id || 'obj'),
    min: [cx - sx * 0.5, anchorBottom ? py : py - sy * 0.5, cz - sz * 0.5],
    max: [cx + sx * 0.5, anchorBottom ? py + sy : py + sy * 0.5, cz + sz * 0.5]
  };
}

function detectAabbOverlaps(items = [], minGap = 0) {
  const boxes = (Array.isArray(items) ? items : []).map(computeAabbFromSpec);
  const overlaps = [];
  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i];
      const b = boxes[j];
      const ox = Math.min(a.max[0] + minGap, b.max[0]) - Math.max(a.min[0] - minGap, b.min[0]);
      const oy = Math.min(a.max[1] + minGap, b.max[1]) - Math.max(a.min[1] - minGap, b.min[1]);
      const oz = Math.min(a.max[2] + minGap, b.max[2]) - Math.max(a.min[2] - minGap, b.min[2]);
      if (ox > 0 && oy > 0 && oz > 0) {
        overlaps.push({
          a: a.id,
          b: b.id,
          overlapX: Number(ox.toFixed(3)),
          overlapY: Number(oy.toFixed(3)),
          overlapZ: Number(oz.toFixed(3))
        });
      }
    }
  }
  return overlaps;
}

function checkPortraitFrustum9x16({ cameraPos = [0, 2.0, 4.2], lookAt = [0, 1.3, 0], fov = 46, point = [0, 1.0, 0] } = {}) {
  const aspect = 9 / 16;
  const sub = (u, v) => [u[0] - v[0], u[1] - v[1], u[2] - v[2]];
  const dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
  const cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const norm = (u) => {
    const l = Math.hypot(u[0], u[1], u[2]) || 1;
    return [u[0] / l, u[1] / l, u[2] / l];
  };

  const fwd = norm(sub(lookAt, cameraPos));
  const worldUp = [0, 1, 0];
  const right = norm(cross(fwd, worldUp));
  const up = norm(cross(right, fwd));

  const rel = sub(point, cameraPos);
  const depth = dot(rel, fwd);
  if (depth <= 0.1) {
    return { inFrame: false, ndcX: 0, ndcY: 0, depth: Number(depth.toFixed(3)), reason: 'behind_camera' };
  }
  const halfH = Math.tan(((Number(fov) || 46) * Math.PI) / 360) * depth;
  const halfW = halfH * aspect;
  const ndcX = dot(rel, right) / Math.max(0.001, halfW);
  const ndcY = dot(rel, up) / Math.max(0.001, halfH);
  const inFrame = Math.abs(ndcX) <= 0.92 && Math.abs(ndcY) <= 0.92;
  return {
    inFrame,
    ndcX: Number(ndcX.toFixed(3)),
    ndcY: Number(ndcY.toFixed(3)),
    depth: Number(depth.toFixed(3))
  };
}

module.exports = {
  STANDARD_STAGE_SOCKETS,
  resolveNamedSocket,
  computeAabbFromSpec,
  detectAabbOverlaps,
  checkPortraitFrustum9x16
};
