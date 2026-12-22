import React, { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

/**
 * Pillar 5 — Real Three.js GLTFLoader wrapper with caching, height normalization,
 * automatic Box3 min.y=0 grounding, and safe fallback JSX if asset is missing.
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

export const GlbAsset3D = ({
  url = '',
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  targetHeight = 1.0,
  scale = 1.0,
  castShadow = true,
  receiveShadow = true,
  fallback = null
}) => {
  const [sceneObj, setSceneObj] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!url) {
      setFailed(true);
      return undefined;
    }
    let alive = true;
    setFailed(false);
    loadGltfCached(url)
      .then((gltf) => {
        if (!alive || !gltf || !gltf.scene) return;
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
      })
      .catch(() => {
        if (alive) setFailed(true);
      });
    return () => { alive = false; };
  }, [url, targetHeight, castShadow, receiveShadow]);

  const wrapperScale = useMemo(() => (Number.isFinite(Number(scale)) ? Number(scale) : 1), [scale]);

  if (failed || !sceneObj) {
    return fallback ? (
      <group position={position} rotation={rotation} scale={wrapperScale}>
        {fallback}
      </group>
    ) : null;
  }

  return (
    <group position={position} rotation={rotation} scale={wrapperScale}>
      <primitive object={sceneObj} />
    </group>
  );
};
