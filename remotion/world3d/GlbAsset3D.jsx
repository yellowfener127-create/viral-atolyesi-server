import React, { useEffect, useMemo, useRef, useState } from 'react';
import { continueRender, delayRender, staticFile } from 'remotion';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

/**
 * Pillar 5 — Real Three.js GLTFLoader wrapper with caching, Remotion delayRender + R3F advance() sync,
 * height normalization, automatic X/Z centering & Box3 min.y=0 grounding, missing colormap.png fallback,
 * and safe fallback JSX.
 */
const WHITE_TEX_DATA_URI = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=';

const FALLBACK_MODEL_TINTS = {
  sports_car: '#DC2626',
  suv_luxury: '#1E293B',
  suburban_house: '#F5E6D3',
  castle_gate: '#94A3B8',
  village_windmill: '#E7D3B7',
  lantern_glb: '#F59E0B',
  food_bowl: '#B45309',
  fishing_boat: '#8B5A2B'
};

function getFallbackTint(url = '') {
  const low = String(url || '').toLowerCase();
  for (const [key, hex] of Object.entries(FALLBACK_MODEL_TINTS)) {
    if (low.includes(key)) return hex;
  }
  return '#CBD5E1';
}

const gltfPromiseCache = new Map();

function loadGltfCached(url) {
  if (gltfPromiseCache.has(url)) return gltfPromiseCache.get(url);
  const manager = new THREE.LoadingManager();
  manager.setURLModifier((u) => (/Textures\/colormap\.png$/i.test(u) ? WHITE_TEX_DATA_URI : u));
  const loader = new GLTFLoader(manager);
  const promise = new Promise((resolve, reject) => {
    loader.load(url, (gltf) => resolve(gltf), undefined, (err) => reject(err));
  });
  gltfPromiseCache.set(url, promise);
  return promise;
}

function resolveModelUrl(rawUrl) {
  const u = String(rawUrl || '').trim();
  if (!u) return '';
  if (/^https?:\/\//i.test(u) || u.startsWith('data:')) return u;
  if (u.startsWith('/assets/3d/models/')) {
    const filePart = u.slice('/assets/3d/models/'.length);
    if (typeof window !== 'undefined' && window.location && window.location.port === '8787') {
      return u;
    }
    try {
      const resolved = staticFile(`3d/models/${filePart}`);
      if (resolved) return resolved;
    } catch {}
    return `/public/3d/models/${filePart}`;
  }
  return u;
}

export const GlbAsset3D = ({
  url = '',
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  rotationY = 0,
  targetHeight = 1.0,
  scale = 1.0,
  castShadow = true,
  receiveShadow = true,
  fallback = null
}) => {
  const { advance } = useThree();
  const [sceneObj, setSceneObj] = useState(null);
  const [failed, setFailed] = useState(false);
  const delayHandleRef = useRef(null);
  const safetyTimerRef = useRef(null);

  const releaseHold = () => {
    if (safetyTimerRef.current) {
      clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }
    if (delayHandleRef.current != null) {
      const h = delayHandleRef.current;
      delayHandleRef.current = null;
      try { continueRender(h); } catch {}
    }
  };

  const resolvedUrl = useMemo(() => resolveModelUrl(url), [url]);
  const combinedRot = useMemo(() => {
    const r = Array.isArray(rotation) ? rotation : [0, 0, 0];
    return [Number(r[0]) || 0, (Number(r[1]) || 0) + (Number(rotationY) || 0), Number(r[2]) || 0];
  }, [rotation, rotationY]);

  useEffect(() => {
    if (!resolvedUrl) {
      setFailed(true);
      return undefined;
    }
    let alive = true;
    try {
      delayHandleRef.current = delayRender(`GlbAsset3D:${resolvedUrl}`);
    } catch {
      delayHandleRef.current = null;
    }
    safetyTimerRef.current = setTimeout(releaseHold, 6000);

    setFailed(false);
    setSceneObj(null);
    loadGltfCached(resolvedUrl)
      .then((gltf) => {
        if (!alive || !gltf || !gltf.scene) {
          releaseHold();
          return;
        }
        const cloned = gltf.scene.clone(true);
        const fallbackTint = getFallbackTint(resolvedUrl);
        cloned.traverse((node) => {
          if (node.isMesh) {
            node.castShadow = castShadow;
            node.receiveShadow = receiveShadow;
            if (node.material && node.material.name === 'colormap') {
              const mat = node.material.clone();
              mat.color = new THREE.Color(fallbackTint);
              mat.roughness = 0.55;
              mat.metalness = 0.08;
              node.material = mat;
            }
          }
        });
        // Height-normalize, X/Z center, and ground min.y exactly at y = 0
        const box = new THREE.Box3().setFromObject(cloned);
        const h = box.max.y - box.min.y;
        const normScale = h > 0.001 ? (Number(targetHeight) || 1.0) / h : 1.0;
        cloned.scale.multiplyScalar(normScale);
        cloned.updateMatrixWorld(true);
        const box2 = new THREE.Box3().setFromObject(cloned);
        if (Number.isFinite(box2.min.x) && Number.isFinite(box2.max.x)) {
          cloned.position.x -= (box2.min.x + box2.max.x) * 0.5;
        }
        if (Number.isFinite(box2.min.z) && Number.isFinite(box2.max.z)) {
          cloned.position.z -= (box2.min.z + box2.max.z) * 0.5;
        }
        if (Number.isFinite(box2.min.y)) {
          cloned.position.y -= box2.min.y;
        }
        setSceneObj(cloned);
      })
      .catch(() => {
        if (alive) setFailed(true);
      });

    return () => {
      alive = false;
      releaseHold();
    };
  }, [resolvedUrl, targetHeight, castShadow, receiveShadow]);

  // Trigger R3F manual frame advance AFTER React commits the loaded GLB <primitive />
  useEffect(() => {
    if (!sceneObj && !failed) return undefined;
    let rafId = null;
    let timerId = null;
    const stepAdvance = () => {
      if (typeof advance === 'function') {
        try { advance(performance.now()); } catch {}
      }
    };
    stepAdvance();
    if (typeof requestAnimationFrame === 'function') {
      rafId = requestAnimationFrame(() => {
        stepAdvance();
        releaseHold();
      });
    } else {
      timerId = setTimeout(() => {
        stepAdvance();
        releaseHold();
      }, 16);
    }
    return () => {
      if (rafId != null && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(rafId);
      if (timerId != null) clearTimeout(timerId);
    };
  }, [sceneObj, failed, advance]);

  const wrapperScale = useMemo(() => (Number.isFinite(Number(scale)) ? Number(scale) : 1), [scale]);

  if (failed || !sceneObj) {
    return fallback ? (
      <group position={position} rotation={combinedRot} scale={wrapperScale}>
        {fallback}
      </group>
    ) : null;
  }

  return (
    <group position={position} rotation={combinedRot} scale={wrapperScale}>
      <primitive object={sceneObj} />
    </group>
  );
};
