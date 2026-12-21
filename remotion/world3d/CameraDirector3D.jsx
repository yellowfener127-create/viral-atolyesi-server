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
  actorPoints = [],
  beatTargets = {},
  hasLargeProp = false,
  worldBounds = DEFAULT_BOUNDS,
  overrideLocks = false,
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
  const isUnrestricted = Boolean(overrideLocks || cam.overrideLocks);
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
  } else if (move === 'crane_up_vista') {
    posX = lerp(-0.22, 0.35, ep);
    posY = lerp(1.56, 2.75, ep);
    posZ = lerp(4.15, 5.45, ep);
    lookX = lerp(ax * 0.4, 0, ep);
    lookY = lerp(ay, 1.55, ep);
    lookZ = lerp(az, -0.8, ep);
    fov = lerp(46, 54, ep);
  } else if (move === 'side_profile_3_4') {
    posX = lerp(-2.25, -1.55, ep);
    posY = lerp(1.74, 1.64, ep);
    posZ = lerp(4.45, 4.15, ep);
    lookX = lerp(ax * 0.25, px * 0.35, ep);
    lookY = lerp(1.38, 1.48, ep);
    lookZ = lerp(az, -0.25, ep);
    fov = 48;
  } else if (move === 'intimate_closeup_reaction') {
    posX = lerp(ax * 0.85 + 0.12, ax * 0.96, ep);
    posY = lerp(1.74, 1.82, ep);
    posZ = lerp(3.25, 2.75, ep);
    lookX = ax;
    lookY = 1.68;
    lookZ = az;
    fov = lerp(45, 42, ep);
  } else if (move === 'lens_warp_portal') {
    const wp = easeInCubic(p);
    posX = lerp(0, px * 0.65, wp);
    posY = lerp(1.62, py, wp);
    posZ = lerp(4.65, Math.max(0.85, pz + 1.35), wp);
    lookX = lerp(0, px, wp);
    lookY = lerp(1.35, py, wp);
    lookZ = pz;
    fov = lerp(46, 64, wp);
  } else if (move === 'hero_orbit_showcase') {
    const ang = lerp(-0.56, 0.56, ep);
    const radius = lerp(5.15, 4.65, Math.sin(p * Math.PI));
    posX = Math.sin(ang) * radius;
    posZ = Math.cos(ang) * radius;
    posY = lerp(1.42, 1.88, ep);
    lookX = lerp(ax * 0.2, px * 0.3, ep);
    lookY = 1.45;
    lookZ = lerp(0, pz * 0.35, ep);
    fov = 48;
  }

  // Tam Serbest Özel Kamera Koordinatları (customStartPos / customEndPos / customLookAt)
  const hasCustomCam = Array.isArray(cam.customStartPos) && cam.customStartPos.length >= 3;
  // Çoklu cümle/vuruş kamera sistemi (cam.beats): her cümlede ilgili karaktere/nesneye yumuşak geçiş & canlı push-in!
  const rawBeats = (!hasCustomCam && Array.isArray(cam.beats) && cam.beats.length > 0)
    ? [...cam.beats]
      .filter((b) => b && typeof b === 'object')
      .map((b) => ({ ...b, startPct: clamp(Number(b.startPct) || 0, 0, 0.98) }))
      .sort((a, b) => a.startPct - b.startPct)
    : [];
  const hasCameraBeats = rawBeats.length > 0;
  let beatIsCloseup = false;

  const resolveBeatPose = (b, localProg) => {
    const tKey = String(b.target || 'stage');
    const pt = (beatTargets && Array.isArray(beatTargets[tKey]))
      ? beatTargets[tKey]
      : (tKey === 'prop' ? [px, py, pz] : (tKey === 'actor' ? [ax, ay, az] : [stageCenter, 1.32, 0]));
    const tx = Number(pt[0]) || 0;
    const ty = Number(pt[1]) || 0;
    const tz = Number(pt[2]) || 0;
    const shot = String(b.shot || 'medium');
    const sideDir = Number(b.side) || (tx > 0.15 ? 1 : (tx < -0.15 ? -1 : 0));
    const driftZ = lerp(0.28, -0.14, localProg);
    const driftX = lerp(-0.14, 0.14, localProg) * (sideDir !== 0 ? sideDir : 1);
    if (shot === 'closeup') {
      return {
        x: tx * 0.88 + driftX * 0.65 + (b.offsetX || 0),
        y: Math.max(1.38, ty + 1.48) + (b.offsetY || 0),
        z: tz + 2.65 + driftZ * 0.8,
        lx: tx,
        ly: Math.max(1.22, ty + 1.38),
        lz: tz,
        fv: 43,
        rl: 0,
        isClose: true
      };
    }
    if (shot === 'prop_closeup') {
      return {
        x: tx + driftX * 0.55 + (b.offsetX || 0),
        y: Math.max(0.85, ty + 0.42) + (b.offsetY || 0),
        z: tz + 2.25 + driftZ * 0.7,
        lx: tx,
        ly: Math.max(0.60, ty + 0.18),
        lz: tz,
        fv: 42,
        rl: 0,
        isClose: true
      };
    }
    if (shot === 'low_hero') {
      return {
        x: tx * 0.55 + driftX + (b.offsetX || 0),
        y: 0.92 + (b.offsetY || 0),
        z: tz + 3.85 + driftZ,
        lx: tx * 0.75,
        ly: 1.44,
        lz: tz,
        fv: 48,
        rl: 0,
        isClose: false
      };
    }
    if (shot === 'wide') {
      return {
        x: tx * 0.25 + driftX * 1.4 + (b.offsetX || 0),
        y: 1.72 + (b.offsetY || 0),
        z: Math.max(4.45, tz + 4.35) + driftZ * 1.1,
        lx: tx * 0.35,
        ly: 1.28,
        lz: tz * 0.25,
        fv: 47,
        rl: 0,
        isClose: false
      };
    }
    // medium
    return {
      x: tx * 0.72 + driftX + (b.offsetX || 0),
      y: 1.60 + (b.offsetY || 0),
      z: tz + 3.75 + driftZ,
      lx: tx * 0.85,
      ly: Math.max(1.22, ty + 1.22),
      lz: tz * 0.5,
      fv: 45,
      rl: 0,
      isClose: false
    };
  };

  if (hasCameraBeats) {
    let bIdx = 0;
    for (let i = 0; i < rawBeats.length; i++) {
      if (p >= rawBeats[i].startPct) bIdx = i;
    }
    const curB = rawBeats[bIdx];
    const nextStart = bIdx < rawBeats.length - 1 ? rawBeats[bIdx + 1].startPct : 1.0;
    const bSpan = Math.max(0.05, nextStart - curB.startPct);
    const localProg = clamp((p - curB.startPct) / bSpan, 0, 1);
    const curPose = resolveBeatPose(curB, localProg);
    const blendWin = Math.min(0.14, 0.42 / Math.max(0.6, durF / Math.max(1, Number(fps) || 30)));
    if (bIdx > 0 && (p - curB.startPct) < blendWin) {
      const prevB = rawBeats[bIdx - 1];
      const prevPose = resolveBeatPose(prevB, 1);
      const u = easeInOutCubic((p - curB.startPct) / Math.max(0.01, blendWin));
      posX = lerp(prevPose.x, curPose.x, u);
      posY = lerp(prevPose.y, curPose.y, u);
      posZ = lerp(prevPose.z, curPose.z, u);
      lookX = lerp(prevPose.lx, curPose.lx, u);
      lookY = lerp(prevPose.ly, curPose.ly, u);
      lookZ = lerp(prevPose.lz, curPose.lz, u);
      fov = lerp(prevPose.fv, curPose.fv, u);
      rollZ = lerp(prevPose.rl, curPose.rl, u);
      beatIsCloseup = curPose.isClose;
    } else {
      posX = curPose.x; posY = curPose.y; posZ = curPose.z;
      lookX = curPose.lx; lookY = curPose.ly; lookZ = curPose.lz;
      fov = curPose.fv; rollZ = curPose.rl;
      beatIsCloseup = curPose.isClose;
    }
    if (curB.shake) {
      const beatDt = (p - curB.startPct) * (durF / Math.max(1, Number(fps) || 30));
      if (beatDt >= 0 && beatDt <= 0.35) {
        const dec = 1 - beatDt / 0.35;
        posX += Math.sin(beatDt * 90) * 0.11 * dec;
        posY += Math.cos(beatDt * 95) * 0.08 * dec;
        rollZ += Math.sin(beatDt * 75) * 0.03 * dec;
      }
    }
  } else if (hasCustomCam) {
    const sPos = cam.customStartPos;
    const ePos = (Array.isArray(cam.customEndPos) && cam.customEndPos.length >= 3) ? cam.customEndPos : sPos;
    posX = lerp(Number(sPos[0]) || 0, Number(ePos[0]) || 0, ep);
    posY = lerp(Number(sPos[1]) || 1.6, Number(ePos[1]) || 1.6, ep);
    posZ = lerp(Number(sPos[2]) || 4.4, Number(ePos[2]) || 4.4, ep);
    if (Array.isArray(cam.customLookAt) && cam.customLookAt.length >= 3 && typeof cam.customLookAt[0] === 'number') {
      const sLook = cam.customLookAt;
      const eLook = (Array.isArray(cam.customEndLookAt) && cam.customEndLookAt.length >= 3) ? cam.customEndLookAt : sLook;
      lookX = lerp(Number(sLook[0]) || 0, Number(eLook[0]) || 0, ep);
      lookY = lerp(Number(sLook[1]) || 1.3, Number(eLook[1]) || 1.3, ep);
      lookZ = lerp(Number(sLook[2]) || 0, Number(eLook[2]) || 0, ep);
    }
  }

  // Organik nefes alan mikro kamera salınımı (statik robot hissini kırar)
  posX += Math.sin(t * 1.15) * 0.026;
  posY += Math.cos(t * 0.85) * 0.016;

  // 9:16 Dikey Çerçeve Koruması: overrideLocks, özel kamera veya closeup beat aktifse Direktörün kadrajını ezme!
  const centerClamped = clamp(Number(stageCenter) || 0, -0.55, 0.55);
  if (!isUnrestricted && !hasCustomCam && !beatIsCloseup && move !== 'intimate_closeup_reaction' && move !== 'lens_warp_portal') {
    if (!hasCameraBeats && (move === 'dolly_push_in' || move === 'whip_pan_target' || move === 'over_the_shoulder')) {
      lookX = clamp(lookX, centerClamped - 0.65, centerClamped + 0.65);
      posX = clamp(posX, centerClamped - 0.85, centerClamped + 0.85);
    }
    if (!hasCameraBeats && (stageSpan > 1.35 || hasLargeProp)) {
      const spanPull = Math.max(0, (Number(stageSpan) - 1.15) * 0.62);
      const propPull = hasLargeProp ? 0.35 : 0;
      const extraPull = Math.min(1.55, spanPull + propPull);
      posZ += extraPull;
      lookX = lerp(lookX, centerClamped, 0.55);
      posX = lerp(posX, centerClamped, 0.38);
    }
  }

  // Direktör İnce Kamera Ayarları (zoomMultiplier, offsetX, offsetY, lookOffsetY, fov)
  if (cam.fov != null && Number.isFinite(Number(cam.fov))) {
    fov = isUnrestricted ? clamp(Number(cam.fov), 24, 90) : clamp(Number(cam.fov), 38, 66);
  }
  if (cam.offsetX != null && Number.isFinite(Number(cam.offsetX))) {
    const ox = isUnrestricted ? Number(cam.offsetX) : clamp(Number(cam.offsetX), -1.2, 1.2);
    posX += ox;
    lookX += ox;
  }
  if (cam.offsetY != null && Number.isFinite(Number(cam.offsetY))) {
    posY += isUnrestricted ? Number(cam.offsetY) : clamp(Number(cam.offsetY), -0.6, 0.8);
  }
  if (cam.lookOffsetY != null && Number.isFinite(Number(cam.lookOffsetY))) {
    lookY += isUnrestricted ? Number(cam.lookOffsetY) : clamp(Number(cam.lookOffsetY), -0.5, 0.6);
  }
  if (cam.zoomMultiplier != null && Number.isFinite(Number(cam.zoomMultiplier))) {
    const zm = isUnrestricted ? clamp(Number(cam.zoomMultiplier), 0.35, 2.5) : clamp(Number(cam.zoomMultiplier), 0.72, 1.45);
    posZ = lookZ + (posZ - lookZ) * zm;
  }

  // Kesin 9:16 Perspektif Frustum Koruması: overrideLocks / closeup beat / özel kamerada serbest bırak!
  if (!isUnrestricted && !hasCustomCam && !beatIsCloseup && move !== 'intimate_closeup_reaction' && move !== 'lens_warp_portal') {
    if (actorBounds && Number(actorBounds.count) === 0) {
      lookX = lerp(lookX, px, 0.78);
      lookY = lerp(lookY, clamp(py, 0.78, 1.85), 0.78);
      lookZ = lerp(lookZ, pz, 0.78);
      posX = lerp(posX, px * 0.85, 0.65);
      posZ = clamp(posZ, 3.4, 5.2);
    } else if (actorBounds && Number(actorBounds.count) > 0 && !hasCameraBeats) {
      const aCenterX = clamp(Number(actorBounds.centerX) || 0, -1.25, 1.25);
      lookX = lerp(lookX, aCenterX, 0.55);
      posX = lerp(posX, aCenterX, 0.38);
      const maxOffset = Math.max(
        Math.abs(Number(actorBounds.minX) - lookX),
        Math.abs(Number(actorBounds.maxX) - lookX)
      ) + 0.64;
      const tanHalfV = Math.tan(((Number(fov) || 46) * Math.PI) / 360);
      const aspect = 9 / 16;
      const neededDist = maxOffset / Math.max(0.15, tanHalfV * aspect);
      const maxAllowedZ = (worldBounds && Number(worldBounds.maxZ)) ? Number(worldBounds.maxZ) : 9.0;
      let minSafeZ = Math.min(Math.min(9.0, maxAllowedZ), (Number(actorBounds.maxZ) || 0.3) + neededDist);
      if (Array.isArray(actorPoints) && actorPoints.length) {
        const fgPts = actorPoints.filter((pt) => Array.isArray(pt) && (Number(pt[2]) || 0) > -0.65);
        if (fgPts.length > 0 && fgPts.length < actorPoints.length) {
          const fgAvgX = fgPts.reduce((s, pt) => s + (Number(pt[0]) || 0), 0) / fgPts.length;
          lookX = lerp(lookX, fgAvgX, 0.35);
          posX = lerp(posX, fgAvgX, 0.3);
        }
        for (const pt of actorPoints) {
          if (!Array.isArray(pt) || pt.length < 3) continue;
          const reqZ = (Number(pt[2]) || 0) + (Math.abs((Number(pt[0]) || 0) - lookX) + 0.74) / Math.max(0.15, tanHalfV * aspect);
          minSafeZ = Math.min(Math.min(9.5, maxAllowedZ), Math.max(minSafeZ, reqZ));
        }
      }
      if (posZ < minSafeZ) {
        const aliveDolly = move === 'dolly_push_in' ? lerp(0.85, 0.0, ep) : (move === 'crane_pull_reveal' ? lerp(0.0, 0.85, ep) : 0);
        posZ = Math.min(Math.min(9.5, maxAllowedZ), minSafeZ + Math.max(0, posZ - minSafeZ) + aliveDolly);
      }
    }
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
  } else if (!isUnrestricted) {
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
