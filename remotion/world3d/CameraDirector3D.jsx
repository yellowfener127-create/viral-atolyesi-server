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
  let posY = 1.65;
  let posZ = 5.9;
  let lookX = 0;
  let lookY = 1.35;
  let lookZ = 0;
  let fov = 48;
  let rollZ = 0;

  if (move === 'establishing_wide') {
    posX = lerp(-0.55, 0.35, ep);
    posY = lerp(2.15, 1.72, ep);
    posZ = lerp(6.9, 5.7, ep);
    lookY = lerp(1.45, 1.35, ep);
  } else if (move === 'dolly_push_in') {
    posX = lerp(ax * 0.2, ax * 0.75, ep);
    posY = lerp(1.75, ay + 0.22, ep);
    posZ = lerp(6.2, 4.15, ep);
    lookX = lerp(0, ax, ep);
    lookY = lerp(1.35, ay + 0.15, ep);
    lookZ = az;
  } else if (move === 'crane_pull_reveal') {
    posX = lerp(0.15, -0.35, ep);
    posY = lerp(1.55, 2.15, ep);
    posZ = lerp(4.4, 6.25, ep);
    lookY = lerp(1.45, 1.38, ep);
  } else if (move === 'orbit_left') {
    const ang = lerp(0.28, -0.42, ep);
    const radius = 5.85;
    posX = Math.sin(ang) * radius;
    posZ = Math.cos(ang) * radius;
    posY = lerp(1.85, 1.62, ep);
    lookY = 1.38;
  } else if (move === 'orbit_right') {
    const ang = lerp(-0.32, 0.40, ep);
    const radius = 5.85;
    posX = Math.sin(ang) * radius;
    posZ = Math.cos(ang) * radius;
    posY = lerp(1.65, 1.92, ep);
    lookY = 1.38;
  } else if (move === 'over_the_shoulder') {
    posX = lerp(-1.55, -1.25, ep);
    posY = 1.85;
    posZ = lerp(3.8, 3.25, ep);
    lookX = lerp(0.55, 0.70, ep);
    lookY = 1.55;
    lookZ = 0.2;
    fov = 45;
  } else if (move === 'low_angle_hero') {
    posX = lerp(-0.35, 0.35, ep);
    posY = lerp(0.68, 0.85, ep);
    posZ = lerp(5.4, 4.6, ep);
    lookY = lerp(1.65, 1.85, ep);
    fov = 50;
  } else if (move === 'top_down_table') {
    posX = lerp(-0.4, 0.4, ep);
    posY = lerp(4.1, 3.55, ep);
    posZ = lerp(4.6, 3.85, ep);
    lookY = 1.15;
    lookZ = -0.3;
  } else if (move === 'whip_pan_target') {
    posX = lerp(ax, px * 0.85, ep);
    posY = lerp(1.68, py + 0.08, ep);
    posZ = lerp(5.6, 4.85, ep);
    lookX = lerp(ax, px, ep);
    lookY = lerp(ay, py, ep);
    lookZ = lerp(az, pz, ep);
  } else if (move === 'pov_first_person') {
    posX = lerp(0.25, 0.0, ep);
    posY = 1.65;
    posZ = lerp(4.4, 3.1, ep);
    lookX = px * 0.75;
    lookY = py;
    lookZ = pz;
    fov = lerp(46, 52, ep);
  } else if (move === 'dramatic_dutch') {
    posX = lerp(-0.35, 0.25, ep);
    posY = lerp(1.45, 1.65, ep);
    posZ = lerp(5.6, 4.35, ep);
    rollZ = lerp(-0.06, 0.07, ep);
    fov = lerp(46, 52, ep);
  } else if (move === 'tracking_walk') {
    posX = lerp(-0.9, 0.9, ep);
    posY = 1.65 + Math.sin(t * 9) * 0.025;
    posZ = 5.45;
    lookX = posX * 0.65;
    lookY = 1.38;
  }

  // 9:16 Dikey Çerçeve Koruması: karakterlerin veya büyük 3D objelerin kenardan kesilmesini önle
  const centerClamped = clamp(Number(stageCenter) || 0, -0.45, 0.45);
  if (move === 'dolly_push_in' || move === 'whip_pan_target' || move === 'over_the_shoulder') {
    lookX = clamp(lookX, centerClamped - 0.35, centerClamped + 0.35);
    posX = clamp(posX, centerClamped - 0.45, centerClamped + 0.45);
  }
  if (stageSpan > 1.55 || hasLargeProp) {
    const extraPull = Math.min(2.35, Math.max(0.65, (Number(stageSpan) - 1.35) * 0.65 + (hasLargeProp ? 0.65 : 0)));
    posZ += extraPull;
    lookX = lerp(lookX, centerClamped, 0.72);
    posX = lerp(posX, centerClamped, 0.65);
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
