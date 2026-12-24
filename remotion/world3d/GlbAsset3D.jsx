import React, { useEffect, useMemo, useState } from 'react';
import { continueRender, delayRender } from 'remotion';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

/**
 * Pillar 5 — Real Three.js GLTFLoader wrapper with caching, Remotion delayRender sync,
 * height normalization, automatic Box3 min.y=0 grounding, and safe fallback JSX.
 */
const gltfPromiseCache = new Map();

function loadGltfCached(url) {
  if (gltfPromiseCache.has(url)) return gltfPromiseCache.get(url);
  const loader = new GLTFLoader();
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
    return `/3d/models/${filePart}`;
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
  const [sceneObj, setSceneObj] = useState(null);
  const [failed, setFailed] = useState(false);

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
    let released = false;
    let handle = null;
    try {
      handle = delayRender(`GlbAsset3D:${resolvedUrl}`);
    } catch {
      handle = null;
    }
    const release = () => {
      if (released || handle == null) return;
      released = true;
      try { continueRender(handle); } catch {}
    };
    const safetyTimer = setTimeout(release, 6000);

    setFailed(false);
    loadGltfCached(resolvedUrl)
      .then((gltf) => {
        if (!alive || !gltf || !gltf.scene) {
          release();
          return;
        }
        const cloned = gltf.scene.clone(true);
        cloned.traverse((node) => {
          if (node.isMesh) {
            node.castShadow = castShadow;
            node.receiveShadow = receiveShadow;
          }
        });
        // Height-normalize & ground min.y exactly at y = 0
        const box = new THREE.Box3().setFromObject(cloned);
        const h = box.max.y - box.min.y;
        const normScale = h > 0.001 ? (Number(targetHeight) || 1.0) / h : 1.0;
        cloned.scale.multiplyScalar(normScale);
        cloned.updateMatrixWorld(true);
        const box2 = new THREE.Box3().setFromObject(cloned);
        if (Number.isFinite(box2.min.y)) {
          cloned.position.y -= box2.min.y;
        }
        setSceneObj(cloned);
        clearTimeout(safetyTimer);
        release();
      })
      .catch(() => {
        if (alive) setFailed(true);
        clearTimeout(safetyTimer);
        release();
      });
    return () => {
      alive = false;
      clearTimeout(safetyTimer);
      release();
    };
  }, [resolvedUrl, targetHeight, castShadow, receiveShadow]);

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
