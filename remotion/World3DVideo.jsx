import React from 'react';
import * as THREE from 'three';
import { ThreeCanvas } from '@remotion/three';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { StylizedCharacter3D } from './world3d/StylizedCharacter3D.jsx';
import { HeroProp3D } from './world3d/Props3DLibrary.jsx';
import { World3DEnvironment, WORLD_BOUNDS_MAP } from './world3d/Worlds3DLibrary.jsx';
import { SetDressing3D } from './world3d/SetDressing3D.jsx';
import { CameraRig3D } from './world3d/CameraDirector3D.jsx';

function chunkWords3(words) {
  const arr = Array.isArray(words) ? words : [];
  const chunks = [];
  for (let i = 0; i < arr.length; i += 2) {
    const slice = arr.slice(i, i + 2);
    if (!slice.length) continue;
    chunks.push({
      start: Number(slice[0].start) || 0,
      words: slice
    });
  }
  return chunks;
}

const CAPTION_THEME_COLORS = {
  mint: { active: '#5EEAD4', glow: 'rgba(94, 234, 212, 0.55)' },
  gold: { active: '#FACC15', glow: 'rgba(250, 204, 21, 0.52)' },
  cyan: { active: '#38BDF8', glow: 'rgba(56, 189, 248, 0.55)' }
};

const Punchy3DCaptions = ({ words = [], localFrame = 0, fps = 30, theme = 'gold' }) => {
  const t = localFrame / Math.max(1, fps);
  const chunks = chunkWords3(words);
  if (!chunks.length) return null;

  let active = chunks[0];
  for (let c = 0; c < chunks.length; c++) {
    if (t >= chunks[c].start - 0.05) active = chunks[c];
  }
  if (!active) return null;
  const pal = CAPTION_THEME_COLORS[String(theme || 'gold').toLowerCase()] || CAPTION_THEME_COLORS.gold;

  return (
    <div
      style={{
        position: 'absolute',
        top: 1568,
        left: 52,
        right: 52,
        display: 'flex',
        justifyContent: 'center',
        flexWrap: 'wrap',
        gap: '14px 32px',
        zIndex: 24,
        pointerEvents: 'none'
      }}
    >
      {active.words.map((w, idx) => {
        const isNow = t >= ((Number(w.start) || 0) - 0.04) && t <= ((Number(w.end) || 0) + 0.14);
        const lit = isNow || Boolean(w.highlight && t >= (Number(w.start) || 0) - 0.04);
        return (
          <span
            key={`${w.word}-${idx}`}
            style={{
              fontFamily: "'Segoe UI', 'Montserrat', 'Trebuchet MS', sans-serif",
              fontSize: 64,
              fontWeight: 900,
              lineHeight: 1.08,
              letterSpacing: '0.02em',
              textTransform: 'uppercase',
              padding: '0 6px',
              color: lit ? pal.active : '#F8FAFC',
              WebkitTextStroke: '4.5px #090D16',
              paintOrder: 'stroke fill',
              textShadow: lit
                ? `0 0 22px ${pal.glow}, 0 8px 18px rgba(0, 0, 0, 0.72)`
                : '0 7px 16px rgba(0, 0, 0, 0.78)',
              transform: isNow ? 'scale(1.06) translateY(-4px)' : 'scale(1)',
              display: 'inline-block'
            }}
          >
            {String(w.word || '').trim()}
          </span>
        );
      })}
    </div>
  );
};

export const DEFAULT_WORLD3D_PROPS = {
  fps: 30,
  totalFrames: 360,
  channelLabel: 'SIGNAL LAB · 3D',
  hostAccount: 'SIGNAL',
  castMap: {
    FRIEND: {
      skinColor: '#F3CFB6',
      hairStyle: 'curly',
      hairColor: '#4A2C1D',
      outfit: 'jacket',
      topColor: '#EA580C',
      innerColor: '#FFF7ED',
      bottomColor: '#1E293B',
      shoeColor: '#F8FAFC',
      glasses: 'round'
    }
  },
  customBlueprints: {
    mind_compass_3d: {
      id: 'mind_compass_3d',
      name: 'Golden Curiosity Compass',
      scale: 0.9,
      floatBob: true,
      spinSpeed: 0.8,
      parts: [
        { shape: 'cylinder', pos: [0, 0, 0], size: [0.95, 0.14, 0.95], rot: [Math.PI / 2, 0, 0], color: '#FACC15', metalness: 0.8, roughness: 0.2 },
        { shape: 'cylinder', pos: [0, 0, 0.08], size: [0.76, 0.04, 0.76], rot: [Math.PI / 2, 0, 0], color: '#0F172A', metalness: 0.2, roughness: 0.4 },
        { shape: 'cone', pos: [0, 0.16, 0.11], size: [0.16, 0.34, 0.16], rot: [0, 0, 0], color: '#EF4444', emissive: '#EF4444', emissiveIntensity: 0.6, anim: 'spin' },
        { shape: 'cone', pos: [0, -0.16, 0.11], size: [0.16, 0.34, 0.16], rot: [Math.PI, 0, 0], color: '#38BDF8', emissive: '#38BDF8', emissiveIntensity: 0.6, anim: 'spin' }
      ]
    }
  },
  scenes: [
    {
      index: 0,
      startFrame: 0,
      durationFrames: 75,
      worldId: 'office_boardroom_3d',
      vfx: 'floating_dust',
      topBanner: '3D ENGINE · PHASE 1',
      camera: { move: 'orbit_right', exitPortal: 'dive_into_head' },
      portalTarget: [-0.62, 1.72, 0.35],
      actors: [
        { isHost: true, position: [-0.62, 0, 0.35], rotationY: 0.22, pose: 'explain', expression: 'shocked', talking: true },
        { castId: 'FRIEND', position: [0.62, 0, 0.35], rotationY: -0.24, pose: 'defensive', expression: 'worried' }
      ],
      heroProp: { id: 'defense_brick_wall', position: [0.62, 1.45, -0.45], scale: 0.85 },
      words: [
        { word: 'Asking', start: 0.1, end: 0.55 },
        { word: 'WHY', start: 0.6, end: 1.05, highlight: true },
        { word: 'builds', start: 1.1, end: 1.65 },
        { word: 'walls', start: 1.7, end: 2.35, highlight: true }
      ]
    },
    {
      index: 1,
      startFrame: 75,
      durationFrames: 75,
      worldId: 'brain_neural_tunnel_3d',
      vfx: 'neural_pulses',
      camera: { move: 'dolly_push_in', enterPortal: 'emerge_forward' },
      actors: [
        { isHost: true, position: [-0.52, 0, 0.25], rotationY: 0.18, pose: 'shock', expression: 'shocked', talking: true }
      ],
      heroProp: { id: 'glowing_brain', position: [0.48, 1.95, -0.35], scale: 1.05 },
      words: [
        { word: 'Inside', start: 0.1, end: 0.65 },
        { word: 'their', start: 0.7, end: 1.2 },
        { word: 'amygdala', start: 1.25, end: 2.25, highlight: true }
      ]
    },
    {
      index: 2,
      startFrame: 150,
      durationFrames: 70,
      worldId: 'cafe_interior_3d',
      vfx: 'sunbeams',
      camera: { move: 'over_the_shoulder' },
      board: { badge: 'SHIFT', title: 'ASK WHAT LED TO IT', subtitle: 'Curiosity opens doors', accentColor: '#FACC15' },
      actors: [
        { isHost: true, position: [-0.62, 0, 0.45], rotationY: 0.45, pose: 'explain', expression: 'happy', talking: true },
        { castId: 'FRIEND', position: [0.62, 0, 0.2], rotationY: -0.45, pose: 'thinking', expression: 'curious' }
      ],
      heroProp: { id: 'coffee_cup_steam', position: [-0.25, 1.52, -1.75], scale: 0.72 },
      words: [
        { word: 'Swap', start: 0.1, end: 0.55 },
        { word: 'why', start: 0.6, end: 1.1 },
        { word: 'with', start: 1.15, end: 1.55 },
        { word: 'WHAT', start: 1.6, end: 2.2, highlight: true }
      ]
    },
    {
      index: 3,
      startFrame: 220,
      durationFrames: 70,
      worldId: 'stormy_skyline_3d',
      vfx: 'lightning_storm',
      camera: { move: 'low_angle_hero', shakeAtSec: 0.5, shakeIntensity: 1.2 },
      actors: [
        { isHost: true, position: [-0.45, 0, 0.45], rotationY: 0.25, pose: 'point_up', expression: 'curious', talking: true }
      ],
      heroProp: { id: 'lightning_rod_tower', position: [0.62, 1.45, -0.4], scale: 0.95 },
      words: [
        { word: 'Real', start: 0.1, end: 0.6 },
        { word: '3D', start: 0.65, end: 1.15, highlight: true },
        { word: 'lighting', start: 1.2, end: 2.1, highlight: true }
      ]
    },
    {
      index: 4,
      startFrame: 290,
      durationFrames: 70,
      worldId: 'modern_studio_3d',
      vfx: 'floating_dust',
      topBanner: 'CUSTOM BLUEPRINT + 3D',
      camera: { move: 'crane_pull_reveal' },
      board: { badge: 'PROTOTYPE', title: 'WHY -> WHAT LED TO', subtitle: '0% Defensiveness', bgColor: '#0F172A', accentColor: '#38BDF8' },
      actors: [
        { isHost: true, position: [-0.55, 0, 0.4], rotationY: 0.2, pose: 'hold_phone', expression: 'happy', talking: true, phoneText: '+$5,000,000' }
      ],
      heroProp: { id: 'custom', customKey: 'mind_compass_3d', position: [0.62, 1.65, -0.1], scale: 0.9 },
      words: [
        { word: 'Limitless', start: 0.1, end: 0.75, highlight: true },
        { word: '3D', start: 0.8, end: 1.35, highlight: true },
        { word: 'stories', start: 1.4, end: 2.2 }
      ]
    }
  ]
};

export const World3DVideo = (props) => {
  const frame = useCurrentFrame();
  const cfg = useVideoConfig();
  const fps = (props && Number(props.fps)) || cfg.fps || 30;
  const channelLabel = (props && props.channelLabel) || 'SIGNAL LAB · 3D';
  const hostAccount = (props && props.hostAccount) || 'EPOCH';
  const cinematicUi = (props && props.cinematicUi) || 'clean';
  const captionTheme = (props && props.captionTheme) || 'gold';
  const castMap = (props && props.castMap) || {};
  const customBlueprints = (props && props.customBlueprints) || {};
  const scenes = (props && Array.isArray(props.scenes) && props.scenes.length)
    ? props.scenes
    : DEFAULT_WORLD3D_PROPS.scenes;

  let activeScene = scenes[0];
  for (let i = 0; i < scenes.length; i++) {
    if (frame >= (Number(scenes[i].startFrame) || 0)) activeScene = scenes[i];
  }

  const localFrame = Math.max(0, frame - (Number(activeScene.startFrame) || 0));
  const durF = Math.max(15, Number(activeScene.durationFrames) || 90);
  const words = Array.isArray(activeScene.words) ? activeScene.words : [];
  const t = localFrame / Math.max(1, fps);
  const isSpeakingNow = words.length === 0 || words.some((w) => t >= ((Number(w.start) || 0) - 0.04) && t <= ((Number(w.end) || 0) + 0.06));

  const actors = (Array.isArray(activeScene.actors) ? activeScene.actors : []).slice(0, 4);
  const scenePropsList = (Array.isArray(activeScene.props) ? activeScene.props : []).slice(0, 6);
  const heroProp = activeScene.heroProp || null;
  const allPropsToRender = scenePropsList.length
    ? scenePropsList
    : (heroProp && (heroProp.id || heroProp.customSpec) ? [heroProp] : []);
  const primaryProp = allPropsToRender[0] || heroProp || null;
  const propPos = (primaryProp && Array.isArray(primaryProp.position)) ? primaryProp.position : [0.0, 1.35, -0.35];
  const leadActor = actors.length ? actors[0] : null;
  const leadPos = leadActor && Array.isArray(leadActor.position)
    ? leadActor.position
    : [propPos[0], Math.max(0.85, propPos[1]), propPos[2]];

  const actorXs = actors.map((a) => (Array.isArray(a.position) ? Number(a.position[0]) || 0 : 0));
  const allActorPts = [];
  actors.forEach((a) => {
    if (Array.isArray(a.position)) allActorPts.push(a.position);
    if (Array.isArray(a.moveTo)) allActorPts.push(a.moveTo);
  });
  const actorMinX = allActorPts.length ? Math.min(...allActorPts.map((p) => Number(p[0]) || 0)) : (Number(propPos[0]) || 0) - 0.45;
  const actorMaxX = allActorPts.length ? Math.max(...allActorPts.map((p) => Number(p[0]) || 0)) : (Number(propPos[0]) || 0) + 0.45;
  const actorMaxZ = allActorPts.length ? Math.max(...allActorPts.map((p) => Number(p[2]) || 0)) : (Number(propPos[2]) || -0.3);
  const actorBounds = {
    minX: actorMinX,
    maxX: actorMaxX,
    centerX: (actorMinX + actorMaxX) * 0.5,
    maxZ: actorMaxZ,
    count: actors.length
  };
  const fgPropXs = allPropsToRender
    .filter((pr) => Array.isArray(pr.position) && (Number(pr.position[2]) || 0) > -1.45)
    .map((pr) => Number(pr.position[0]) || 0);
  const allXs = actorXs.concat(fgPropXs);
  const minX = allXs.length ? Math.min(...allXs) : -0.6;
  const maxX = allXs.length ? Math.max(...allXs) : 0.6;
  const stageCenter = (minX + maxX) * 0.5;
  const stageSpan = Math.max(1.2, maxX - minX);
  const hasLargeProp = allPropsToRender.some((pr) => (
    pr.id === 'luxury_sedan_3d'
    || pr.id === 'old_rusty_car_3d'
    || pr.id === 'luxury_sports_car_3d'
    || pr.id === 'horse_3d'
    || pr.id === 'dining_table_set_3d'
  ));

  const camSpec = activeScene.camera || {};
  const sceneOverride = Boolean(activeScene.overrideLocks || camSpec.overrideLocks);
  const worldBounds = WORLD_BOUNDS_MAP[activeScene.worldId] || WORLD_BOUNDS_MAP.office_boardroom_3d;

  // Sinematik sahne geçişleri: yumuşak 5 kare fade-dip (non-portal kesmelerde göz yormayan sinema kesmesi)
  const isPortalEnter = camSpec.enterPortal === 'emerge_forward';
  const cutFadeOpacity = (!isPortalEnter && localFrame < 5) ? ((1 - localFrame / 5) * 0.42) : 0;

  // Portal geçiş flaş parlaması (dive_* sonrası ilk 4 kare beyaz/mavi yumuşak parlama)
  let portalFlashOpacity = 0;
  if (camSpec.enterPortal === 'emerge_forward' && localFrame < 6) {
    portalFlashOpacity = (1 - localFrame / 6) * 0.65;
  } else if (
    (camSpec.exitPortal === 'dive_into_head' || camSpec.exitPortal === 'dive_into_screen' || camSpec.exitPortal === 'dive_into_window')
    && (durF - localFrame) <= 3
  ) {
    portalFlashOpacity = Math.max(0, 1 - (durF - localFrame) / 3) * 0.72;
  }

  return (
    <AbsoluteFill style={{ backgroundColor: '#090D16', overflow: 'hidden' }}>
      <ThreeCanvas
        width={1080}
        height={1920}
        dpr={1}
        shadows
        camera={{ fov: 46, near: 0.1, far: 60, position: [0, 1.56, 4.45] }}
        gl={{
          antialias: true,
          preserveDrawingBuffer: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.08
        }}
      >
        <CameraRig3D
          cameraSpec={camSpec}
          portalTarget={activeScene.portalTarget || (leadActor ? [leadPos[0], 1.72, leadPos[2]] : propPos)}
          actorFocus={leadActor ? [leadPos[0], 1.38, leadPos[2]] : [propPos[0], Math.max(0.85, propPos[1]), propPos[2]]}
          propFocus={propPos}
          stageCenter={stageCenter}
          stageSpan={stageSpan}
          actorBounds={actorBounds}
          actorPoints={actors.map((a) => a.position || [0, 0, 0.3])}
          hasLargeProp={hasLargeProp}
          worldBounds={worldBounds}
          overrideLocks={sceneOverride}
          localFrame={localFrame}
          durationFrames={durF}
          fps={fps}
        />

        <World3DEnvironment
          worldId={activeScene.worldId || 'office_boardroom_3d'}
          boardSpec={activeScene.board || null}
          vfx={activeScene.vfx || 'floating_dust'}
          frame={localFrame}
          fps={fps}
        />

        <SetDressing3D
          modules={activeScene.setDressing || []}
          skyMood={activeScene.skyMood || null}
          seed={activeScene.bgSeed || ((Number(activeScene.index) || 0) + 1)}
          customBlueprints={customBlueprints}
          bgCustomKeys={activeScene.bgCustomKeys || []}
          frame={localFrame}
          fps={fps}
        />

        {actors.map((act, idx) => {
          const isHost = act.isHost !== false && (!act.castId || act.castId === 'host');
          const customChar = castMap[act.castId] || (isHost ? (castMap.host || castMap.HERO || null) : null) || act.character || null;
          return (
            <StylizedCharacter3D
              key={idx}
              accountKey={hostAccount}
              isHost={isHost}
              character={customChar}
              position={act.position || [0, 0, 0.3]}
              moveTo={act.moveTo || null}
              moveWindow={act.moveWindow || [0, 0.55]}
              rotationY={Number(act.rotationY) || 0}
              toRotationY={act.toRotationY != null ? Number(act.toRotationY) : null}
              headTurnY={Number(act.headTurnY) || 0}
              scale={Number(act.scale) || 1.0}
              frame={localFrame}
              fps={fps}
              durationFrames={durF}
              pose={act.pose || 'neutral'}
              expression={act.expression || 'neutral'}
              talking={Boolean(act.talking) && isSpeakingNow}
              walk={Boolean(act.walk)}
              heldItem={act.heldItem || 'none'}
              ageRole={act.ageRole || null}
              phoneText={act.phoneText || '+$5,000,000'}
              species={act.species || (customChar && customChar.species) || null}
              accessories={act.accessories || (customChar && customChar.accessories) || null}
              lookOffset={act.lookOffset || [0, 0]}
            />
          );
        })}

        {allPropsToRender.map((rp, idx) => {
          const rpCustom = rp.customKey
            ? customBlueprints[rp.customKey]
            : (rp.customSpec || null);
          if (!rp.id && !rpCustom) return null;
          return (
            <HeroProp3D
              key={`prop-${idx}-${rp.id || rp.customKey || 'x'}`}
              propId={rp.id || 'lightbulb_glow'}
              customSpec={rpCustom}
              label={rp.label || ''}
              subtitle={rp.subtitle || ''}
              accentColor={rp.accentColor || '#FACC15'}
              position={rp.position || [0.55, 1.8, -0.2]}
              moveTo={rp.moveTo || null}
              moveWindow={rp.moveWindow || [0, 0.6]}
              rotationY={Number(rp.rotationY) || 0}
              animAction={rp.animAction || 'none'}
              placement={rp.placement || 'floating'}
              renderStyle={rp.renderStyle || 'solid'}
              scale={Number(rp.scale) || 1.0}
              frame={localFrame}
              fps={fps}
              durationFrames={durF}
            />
          );
        })}
      </ThreeCanvas>

      {/* Yumuşak Sinema Vignette (derinlik & odak hissi) */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: 'radial-gradient(ellipse at 50% 44%, rgba(0,0,0,0) 54%, rgba(5,8,22,0.46) 100%)',
          pointerEvents: 'none',
          zIndex: 15
        }}
      />

      {/* Yumuşak Sinema Sahne Kesme Dip Fade */}
      {cutFadeOpacity > 0.01 ? (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundColor: '#050816',
            opacity: cutFadeOpacity,
            pointerEvents: 'none',
            zIndex: 19
          }}
        />
      ) : null}

      {/* Portal Dalış Geçiş Parlaması */}
      {portalFlashOpacity > 0.02 ? (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'radial-gradient(circle, rgba(224,242,254,0.95) 0%, rgba(56,189,248,0.65) 100%)',
            opacity: portalFlashOpacity,
            pointerEvents: 'none',
            zIndex: 20
          }}
        />
      ) : null}

      {/* Kanal Rozeti */}
      {channelLabel ? (
        <div
          style={{
            position: 'absolute',
            top: 44,
            left: 44,
            padding: cinematicUi === 'clean' ? '7px 18px' : '9px 22px',
            borderRadius: 999,
            backgroundColor: cinematicUi === 'clean' ? 'rgba(9, 13, 22, 0.56)' : 'rgba(15, 23, 42, 0.88)',
            border: cinematicUi === 'clean' ? '1.5px solid rgba(94, 234, 212, 0.48)' : '3px solid #38BDF8',
            boxShadow: '0 6px 18px rgba(0, 0, 0, 0.35)',
            backdropFilter: cinematicUi === 'clean' ? 'blur(6px)' : undefined,
            zIndex: 26
          }}
        >
          <span style={{ fontFamily: "'Segoe UI', Arial, sans-serif", fontSize: cinematicUi === 'clean' ? 19 : 22, fontWeight: 800, letterSpacing: '0.09em', color: '#E0F2FE' }}>
            {channelLabel}
          </span>
        </div>
      ) : null}

      {/* Opsiyonel Üst Şerit (Clean Cinema UI'da varsayılan gizli; forceBanner/overrideLocks veya classic modda görünür) */}
      {(activeScene.topBanner && (cinematicUi !== 'clean' || activeScene.forceBanner === true || activeScene.overrideLocks === true)) ? (
        <div style={{ position: 'absolute', top: 112, left: 56, right: 56, display: 'flex', justifyContent: 'center', zIndex: 24, pointerEvents: 'none' }}>
          <div
            style={{
              padding: '9px 26px',
              borderRadius: 16,
              backgroundColor: '#FACC15',
              border: '4px solid #0F172A',
              boxShadow: '0 6px 0 rgba(15, 23, 42, 0.92)',
              fontFamily: "'Segoe UI', Arial, sans-serif",
              fontSize: 30,
              fontWeight: 900,
              color: '#0F172A',
              letterSpacing: '0.04em',
              textTransform: 'uppercase'
            }}
          >
            {String(activeScene.topBanner).slice(0, 32)}
          </div>
        </div>
      ) : null}

      {/* Kelime Senkronlu Modern Sinema Altyazıları */}
      <Punchy3DCaptions words={words} localFrame={localFrame} fps={fps} theme={activeScene.captionTheme || captionTheme} />
    </AbsoluteFill>
  );
};
