import React from 'react';
import { useThree } from '@react-three/fiber';

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function easeInOutCubic(t) {
  const x = Math.max(0, Math.min(1, t));
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function easeInCubic(t) {
  const x = Math.max(0, Math.min(1, t));
  return x * x * x;
}

function easeOutCubic(t) {
  const x = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - x, 3);
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

const DEFAULT_BOUNDS = { minX: -4.5, maxX: 4.5, minY: 0.4, maxY: 6.0, minZ: -2.0, maxZ: 9.5 };

/**
 * Gerçek 3D Perspektif Kamera Yönetmeni:
 * - Her karede (localFrame / durationFrames) pozisyonu, hedef noktayı (lookAt), FOV'u ve roll açısını
 *   senkron ve deterministik hesaplar (kare atlaması / useFrame gecikmesi olmaz).
 * - Normal çekimlerde `cameraBounds` ile duvar/zemin içine girmeyi engeller;
 *   `dive_into_head`, `dive_into_screen`, `dive_into_window` geçişlerinde ise kasıtlı portal dalışı yapar.
 */
export const CameraRig3D = ({
  cameraSpec = {},
  portalTarget = [0, 1.72, 0.3],
  actorFocus = [0, 1.35, 0.2],
  propFocus = [0.65, 1.85, -0.2],
  stageCenter = 0,
  stageSpan = 1.6,
  actorBounds = null,
  hasLargeProp = false,
  worldBounds = DEFAULT_BOUNDS,
  localFrame = 0,
  durationFrames = 90,
  fps = 30
}) => {
  const { camera } = useThree();
  const durF = Math.max(15, Number(durationFrames) || 90);
  const f = Math.max(0, Number(localFrame) || 0);
  const p = clamp(f / durF, 0, 1);
  const ep = easeInOutCubic(p);
  const t = f / Math.max(1, Number(fps) || 30);

  const cam = cameraSpec && typeof cameraSpec === 'object' ? cameraSpec : {};
  const move = String(cam.move || 'orbit_right');
  const enterPortal = String(cam.enterPortal || 'none');
  const exitPortal = String(cam.exitPortal || 'none');

  const ax = Number(actorFocus[0]) || 0;
  const ay = Number(actorFocus[1]) || 1.35;
  const az = Number(actorFocus[2]) || 0.2;

  const px = Number(propFocus[0]) || 0;
  const py = Number(propFocus[1]) || 1.85;
  const pz = Number(propFocus[2]) || -0.2;

  let posX = 0;
  let posY = 1.56;
  let posZ = 4.45;
  let lookX = 0;
  let lookY = 1.26;
  let lookZ = 0;
  let fov = 46;
  let rollZ = 0;

  if (move === 'establishing_wide') {
    posX = lerp(-0.42, 0.28, ep);
    posY = lerp(1.82, 1.56, ep);
    posZ = lerp(4.85, 4.25, ep);
    lookY = lerp(1.28, 1.24, ep);
  } else if (move === 'dolly_push_in') {
    posX = lerp(ax * 0.2, ax * 0.65, ep);
    posY = lerp(1.60, ay + 0.14, ep);
    posZ = lerp(4.55, 3.35, ep);
    lookX = lerp(0, ax, ep);
    lookY = lerp(1.26, ay + 0.08, ep);
    lookZ = az;
  } else if (move === 'crane_pull_reveal') {
    posX = lerp(0.12, -0.28, ep);
    posY = lerp(1.48, 1.88, ep);
    posZ = lerp(3.75, 4.85, ep);
    lookY = lerp(1.28, 1.24, ep);
  } else if (move === 'orbit_left') {
    const ang = lerp(0.24, -0.34, ep);
    const radius = 4.45;
    posX = Math.sin(ang) * radius;
    posZ = Math.cos(ang) * radius;
    posY = lerp(1.66, 1.50, ep);
    lookY = 1.26;
  } else if (move === 'orbit_right') {
    const ang = lerp(-0.26, 0.34, ep);
    const radius = 4.45;
    posX = Math.sin(ang) * radius;
    posZ = Math.cos(ang) * radius;
    posY = lerp(1.52, 1.72, ep);
    lookY = 1.26;
  } else if (move === 'over_the_shoulder') {
    posX = lerp(-1.05, -0.82, ep);
    posY = 1.66;
    posZ = lerp(4.25, 3.75, ep);
    lookX = lerp(0.18, 0.32, ep);
    lookY = 1.38;
    lookZ = 0.1;
    fov = 47;
  } else if (move === 'low_angle_hero') {
    posX = lerp(-0.28, 0.28, ep);
    posY = lerp(0.72, 0.88, ep);
    posZ = lerp(4.35, 3.65, ep);
    lookY = lerp(1.48, 1.58, ep);
    fov = 48;
  } else if (move === 'top_down_table') {
    posX = lerp(-0.32, 0.32, ep);
    posY = lerp(3.15, 2.75, ep);
    posZ = lerp(3.65, 3.10, ep);
    lookY = 1.02;
    lookZ = -0.25;
  } else if (move === 'whip_pan_target') {
    posX = lerp(ax, px * 0.78, ep);
    posY = lerp(1.56, py + 0.06, ep);
    posZ = lerp(4.35, 3.65, ep);
    lookX = lerp(ax, px, ep);
    lookY = lerp(ay, py, ep);
    lookZ = lerp(az, pz, ep);
  } else if (move === 'pov_first_person') {
    posX = lerp(0.20, 0.0, ep);
    posY = 1.56;
    posZ = lerp(3.65, 2.75, ep);
    lookX = px * 0.75;
    lookY = py;
    lookZ = pz;
    fov = lerp(46, 50, ep);
  } else if (move === 'dramatic_dutch') {
    posX = lerp(-0.28, 0.22, ep);
    posY = lerp(1.42, 1.58, ep);
    posZ = lerp(4.35, 3.50, ep);
    rollZ = lerp(-0.05, 0.06, ep);
    fov = lerp(46, 50, ep);
  } else if (move === 'tracking_walk') {
    posX = lerp(-0.65, 0.65, ep);
    posY = 1.56 + Math.sin(t * 9) * 0.025;
    posZ = 4.25;
    lookX = posX * 0.6;
    lookY = 1.26;
  }

  // 9:16 Dikey Çerçeve Koruması: karakterlerin veya büyük 3D objelerin kenardan kesilmesini önle
  const centerClamped = clamp(Number(stageCenter) || 0, -0.55, 0.55);
  if (move === 'dolly_push_in' || move === 'whip_pan_target' || move === 'over_the_shoulder') {
    lookX = clamp(lookX, centerClamped - 0.30, centerClamped + 0.30);
    posX = clamp(posX, centerClamped - 0.40, centerClamped + 0.40);
  }
  if (stageSpan > 1.35 || hasLargeProp) {
    const spanPull = Math.max(0, (Number(stageSpan) - 1.15) * 0.62);
    const propPull = hasLargeProp ? 0.35 : 0;
    const extraPull = Math.min(1.55, spanPull + propPull);
    posZ += extraPull;
    lookX = lerp(lookX, centerClamped, 0.82);
    posX = lerp(posX, centerClamped, 0.72);
  }

  // Direktör İnce Kamera Ayarları (zoomMultiplier, offsetX, offsetY, lookOffsetY, fov)
  if (cam.fov != null && Number.isFinite(Number(cam.fov))) {
    fov = clamp(Number(cam.fov), 38, 58);
  }
  if (cam.offsetX != null && Number.isFinite(Number(cam.offsetX))) {
    const ox = clamp(Number(cam.offsetX), -1.2, 1.2);
    posX += ox;
    lookX += ox;
  }
  if (cam.offsetY != null && Number.isFinite(Number(cam.offsetY))) {
    posY += clamp(Number(cam.offsetY), -0.6, 0.8);
  }
  if (cam.lookOffsetY != null && Number.isFinite(Number(cam.lookOffsetY))) {
    lookY += clamp(Number(cam.lookOffsetY), -0.5, 0.6);
  }
  if (cam.zoomMultiplier != null && Number.isFinite(Number(cam.zoomMultiplier))) {
    const zm = clamp(Number(cam.zoomMultiplier), 0.72, 1.45);
    posZ = lookZ + (posZ - lookZ) * zm;
  }

  // Kesin 9:16 Perspektif Frustum Koruması: tekli veya çoklu (3-4 aktör dahil) hiçbir karakter kenardan kesilmez!
  // 0 aktörlü sinematik sahnelerde kamera doğrudan kahraman objeye odaklanır.
  if (actorBounds && Number(actorBounds.count) === 0) {
    lookX = lerp(lookX, px, 0.78);
    lookY = lerp(lookY, clamp(py, 0.78, 1.85), 0.78);
    lookZ = lerp(lookZ, pz, 0.78);
    posX = lerp(posX, px * 0.85, 0.65);
    posZ = clamp(posZ, 3.4, 5.2);
  } else if (actorBounds && Number(actorBounds.count) > 0) {
    const aCenterX = clamp(Number(actorBounds.centerX) || 0, -1.25, 1.25);
    lookX = lerp(lookX, aCenterX, 0.85);
    posX = lerp(posX, aCenterX, 0.72);
    const maxOffset = Math.max(
      Math.abs(Number(actorBounds.minX) - lookX),
      Math.abs(Number(actorBounds.maxX) - lookX)
    ) + 0.64;
    const tanHalfV = Math.tan(((Number(fov) || 46) * Math.PI) / 360);
    const aspect = 9 / 16;
    const neededDist = maxOffset / Math.max(0.15, tanHalfV * aspect);
    const maxAllowedZ = (worldBounds && Number(worldBounds.maxZ)) ? Number(worldBounds.maxZ) : 9.0;
    const minSafeZ = Math.min(Math.min(9.0, maxAllowedZ), (Number(actorBounds.maxZ) || 0.3) + neededDist);
    if (posZ < minSafeZ) posZ = minSafeZ;
  }

  // Kamera Sarsıntısı (yıldırım / çarpma anı)
  if (cam.shakeAtSec != null && Number.isFinite(Number(cam.shakeAtSec))) {
    const dt = t - Number(cam.shakeAtSec);
    if (dt >= 0 && dt <= 0.45) {
      const decay = 1 - dt / 0.45;
      const intensity = clamp(Number(cam.shakeIntensity) || 1.0, 0.3, 2.0);
      posX += Math.sin(dt * 85) * 0.14 * decay * intensity;
      posY += Math.cos(dt * 95) * 0.10 * decay * intensity;
      rollZ += Math.sin(dt * 70) * 0.04 * decay * intensity;
    }
  }

  // Giriş Portalı (önceki sahneden içeri fırlayarak açılış — ilk 12 kare)
  const portalFrames = Math.min(14, Math.floor(durF * 0.28));
  if (enterPortal === 'emerge_forward' && f < portalFrames) {
    const inp = easeOutCubic(f / Math.max(1, portalFrames));
    posZ = lerp(posZ + 2.8, posZ, inp);
    fov = lerp(64, fov, inp);
  }

  // Çıkış Portalı ("İçine Girme" Dive-Through geçişi — son 14 kare!)
  const isDiving = exitPortal === 'dive_into_head' || exitPortal === 'dive_into_screen' || exitPortal === 'dive_into_window';
  const exitRemaining = durF - f;
  if (isDiving && exitRemaining <= portalFrames) {
    const outP = easeInOutCubic(clamp(1 - exitRemaining / Math.max(1, portalFrames), 0, 1));
    const tx = Number(portalTarget[0]) || 0;
    const ty = Number(portalTarget[1]) || 1.72;
    const tz = Number(portalTarget[2]) || 0.3;
    posX = lerp(posX, tx, outP);
    posY = lerp(posY, ty, outP);
    posZ = lerp(posZ, tz + 0.38, outP);
    lookX = lerp(lookX, tx, outP);
    lookY = lerp(lookY, ty, outP);
    lookZ = lerp(lookZ, tz - 0.8, outP);
    fov = lerp(fov, 72, outP);
  } else {
    // Normal hareketlerde oda duvar/zemin içine girmeyi önleyen sınır kilidi
    const b = worldBounds || DEFAULT_BOUNDS;
    posX = clamp(posX, b.minX, b.maxX);
    posY = clamp(posY, b.minY, b.maxY);
    posZ = clamp(posZ, b.minZ, b.maxZ);
  }

  camera.position.set(posX, posY, posZ);
  if (Math.abs(camera.fov - fov) > 0.01) {
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }
  camera.lookAt(lookX, lookY, lookZ);
  if (Math.abs(rollZ) > 0.0001) {
    camera.rotation.z += rollZ;
  }

  return null;
};
