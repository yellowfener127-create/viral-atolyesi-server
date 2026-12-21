import React, { useLayoutEffect, useEffect } from 'react';
import * as THREE from 'three';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import { AbsoluteFill } from 'remotion';
import { StylizedCharacter3D } from './world3d/StylizedCharacter3D.jsx';
import { HeroProp3D } from './world3d/Props3DLibrary.jsx';
import { World3DEnvironment } from './world3d/Worlds3DLibrary.jsx';

export const COVER_PALETTES = {
  emerald_gold: {
    id: 'emerald_gold',
    bgA: '#064E3B',
    bgB: '#022C22',
    splitA: '#0F172A',
    splitB: '#059669',
    accent: '#FACC15',
    accent2: '#34D399',
    rim: '#FDE047',
    ink: '#052E16',
    headlineA: '#FFFFFF',
    headlineB: '#FACC15',
    badgeBg: '#FACC15',
    badgeInk: '#052E16',
    isLight: false
  },
  daylight_arcade: {
    id: 'daylight_arcade',
    bgA: '#0EA5E9',
    bgB: '#2563EB',
    splitA: '#1D4ED8',
    splitB: '#38BDF8',
    accent: '#FDE047',
    accent2: '#FB7185',
    rim: '#FEF08A',
    ink: '#0C4A6E',
    headlineA: '#FFFFFF',
    headlineB: '#FDE047',
    badgeBg: '#FB7185',
    badgeInk: '#FFFFFF',
    isLight: true
  },
  crimson_amber: {
    id: 'crimson_amber',
    bgA: '#991B1B',
    bgB: '#450A0A',
    splitA: '#1E1B4B',
    splitB: '#DC2626',
    accent: '#FBBF24',
    accent2: '#FCA5A5',
    rim: '#FDE68A',
    ink: '#450A0A',
    headlineA: '#FFFFFF',
    headlineB: '#FDE047',
    badgeBg: '#FFFFFF',
    badgeInk: '#991B1B',
    isLight: false
  },
  sunset_coral: {
    id: 'sunset_coral',
    bgA: '#EA580C',
    bgB: '#312E81',
    splitA: '#1E1B4B',
    splitB: '#F97316',
    accent: '#FEF08A',
    accent2: '#22D3EE',
    rim: '#FED7AA',
    ink: '#1E1B4B',
    headlineA: '#FFFFFF',
    headlineB: '#FEF08A',
    badgeBg: '#22D3EE',
    badgeInk: '#083344',
    isLight: false
  },
  neon_lime_cobalt: {
    id: 'neon_lime_cobalt',
    bgA: '#1E3A8A',
    bgB: '#0F172A',
    splitA: '#0F172A',
    splitB: '#2563EB',
    accent: '#A3E635',
    accent2: '#38BDF8',
    rim: '#BEF264',
    ink: '#0F172A',
    headlineA: '#FFFFFF',
    headlineB: '#A3E635',
    badgeBg: '#A3E635',
    badgeInk: '#1A2E05',
    isLight: false
  },
  royal_violet_mint: {
    id: 'royal_violet_mint',
    bgA: '#5B21B6',
    bgB: '#1E1B4B',
    splitA: '#312E81',
    splitB: '#0D9488',
    accent: '#5EEAD4',
    accent2: '#FDE047',
    rim: '#99F6E4',
    ink: '#1E1B4B',
    headlineA: '#FFFFFF',
    headlineB: '#5EEAD4',
    badgeBg: '#FDE047',
    badgeInk: '#1E1B4B',
    isLight: false
  },
  fiery_orange_dark: {
    id: 'fiery_orange_dark',
    bgA: '#C2410C',
    bgB: '#111827',
    splitA: '#111827',
    splitB: '#EA580C',
    accent: '#FACC15',
    accent2: '#38BDF8',
    rim: '#FDBA74',
    ink: '#111827',
    headlineA: '#FFFFFF',
    headlineB: '#FACC15',
    badgeBg: '#FACC15',
    badgeInk: '#111827',
    isLight: false
  },
  ocean_teal_gold: {
    id: 'ocean_teal_gold',
    bgA: '#0E7490',
    bgB: '#082F49',
    splitA: '#082F49',
    splitB: '#14B8A6',
    accent: '#FBBF24',
    accent2: '#E0F2FE',
    rim: '#FDE68A',
    ink: '#082F49',
    headlineA: '#FFFFFF',
    headlineB: '#FBBF24',
    badgeBg: '#FBBF24',
    badgeInk: '#082F49',
    isLight: false
  },
  bubblegum_sky: {
    id: 'bubblegum_sky',
    bgA: '#EC4899',
    bgB: '#38BDF8',
    splitA: '#DB2777',
    splitB: '#0EA5E9',
    accent: '#FEF08A',
    accent2: '#FFFFFF',
    rim: '#FDE047',
    ink: '#500724',
    headlineA: '#FFFFFF',
    headlineB: '#FEF08A',
    badgeBg: '#FFFFFF',
    badgeInk: '#BE185D',
    isLight: true
  },
  electric_magenta_cyan: {
    id: 'electric_magenta_cyan',
    bgA: '#A21CAF',
    bgB: '#0F172A',
    splitA: '#172554',
    splitB: '#C026D3',
    accent: '#22D3EE',
    accent2: '#FDE047',
    rim: '#67E8F9',
    ink: '#172554',
    headlineA: '#FFFFFF',
    headlineB: '#22D3EE',
    badgeBg: '#FDE047',
    badgeInk: '#0F172A',
    isLight: false
  }
};

export const DEFAULT_PROFILE_COVER_PROPS = {
  lang: 'en',
  layout_id: 'top_left_reaction_right',
  palette_id: 'emerald_gold',
  headline: 'SECRET BILLIONAIRE DAD?!',
  kicker: '20 YEARS LATER',
  highlight_word_index: -1,
  world_id: 'dining_room_3d',
  sky_mood: 'golden_sunset',
  host_account: 'COSMOS',
  hero_character: null,
  hero_species: 'human',
  hero_emotion: 'shocked',
  hero_pose: 'gasp_cover_mouth',
  secondary_character: null,
  secondary_emotion: 'confident',
  secondary_pose: 'present_prop',
  featured_prop: 'black_briefcase_3d',
  secondary_prop: 'cash_stack_3d',
  phone_spec: null,
  palette: null
};

const LARGE_PROP_SCALE_MAP = {
  luxury_sports_car_3d: 0.28,
  luxury_sedan_3d: 0.28,
  private_jet_3d: 0.22,
  ufo_saucer_3d: 0.46,
  bank_vault_door_3d: 0.36,
  dining_table_set_3d: 0.32,
  great_wall_section_3d: 0.32,
  whale_3d: 0.34,
  horse_3d: 0.36,
  ship_sailing_3d: 0.32,
  volcano_3d: 0.34,
  pyramid_3d: 0.36,
  lightning_rod_tower: 0.36,
  wooden_doorway_3d: 0.34,
  grocery_shelf_coupons_3d: 0.34,
  fireplace_hearth_3d: 0.34,
  earth_globe_3d: 0.58,
  rocket_3d: 0.48,
  airplane_window_pinhole_3d: 0.48,
  hospital_monitor_3d: 0.46,
  scale_balance_3d: 0.50,
  cooking_pot_stove_3d: 0.52
};

const COMPACT_HERO_SCALE_MAP = {
  black_briefcase_3d: 0.72,
  cash_stack_3d: 0.62,
  smartphone_alert: 0.58,
  viking_helmet_3d: 0.52,
  crown_gold_3d: 0.68,
  diamond_gem_3d: 0.72,
  football_ball_3d: 0.68,
  trophy_gold_3d: 0.64,
  goldfish_bowl_3d: 0.68,
  glowing_brain: 0.66,
  key_gold_3d: 0.68,
  gift_box_3d: 0.64,
  heart_pulsing_3d: 0.68,
  hourglass_3d: 0.66,
  superhero_mask_3d: 0.56,
  magnifying_glass_3d: 0.54,
  sword_medieval_3d: 0.62,
  shield_metallic: 0.48,
  lightbulb_glow: 0.68,
  red_alarm_siren_3d: 0.64,
  coffee_cup_steam: 0.68,
  clock_floating: 0.64,
  beanie_pompom_3d: 0.68,
  battery_charging_3d: 0.66,
  speech_bubble_3d: 0.62,
  thought_cloud_3d: 0.58,
  compass_3d: 0.68,
  dna_helix_3d: 0.58,
  gold_coin_stack_3d: 0.66,
  vintage_pocket_watch_3d: 0.66,
  bank_deeds_papers_3d: 0.68,
  patent_scroll_3d: 0.64
};

function coverPropScale(propId, mult = 1.0) {
  const id = String(propId || '').trim();
  const base = LARGE_PROP_SCALE_MAP[id] || COMPACT_HERO_SCALE_MAP[id] || 0.62;
  return Number((base * mult).toFixed(3));
}

function propRotationForCover(propId, fallback = -0.35) {
  const id = String(propId || '');
  if (id === 'smartphone_alert') return 0.14;
  if (id === 'luxury_sports_car_3d' || id === 'luxury_sedan_3d') return -0.58;
  if (id === 'ufo_saucer_3d') return 0.25;
  if (id === 'black_briefcase_3d') return -0.32;
  if (id === 'viking_helmet_3d') return -0.28;
  if (id === 'great_wall_section_3d' || id === 'ship_sailing_3d') return -0.45;
  return fallback;
}

const STUDIO_POP_LAYOUTS = new Set([
  'diagonal_secret_split',
  'upper_center_arcade_pop',
  'mid_ribbon_closeup_left',
  'comic_callout_right'
]);

const CoverCamera = ({ position = [0, 1.35, 4.15], target = [0, 1.35, 0], fov = 40 }) => {
  const { camera } = useThree();
  const applyCam = () => {
    camera.position.set(position[0], position[1], position[2]);
    if (camera.fov !== fov) {
      camera.fov = fov;
    }
    camera.lookAt(target[0], target[1], target[2]);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
  };
  applyCam();
  useLayoutEffect(applyCam, [camera, position[0], position[1], position[2], target[0], target[1], target[2], fov]);
  useEffect(applyCam, [camera, position[0], position[1], position[2], target[0], target[1], target[2], fov]);
  return null;
};

function getLayoutConfig(layoutId, hasSecondaryChar) {
  switch (layoutId) {
    case 'bottom_banner_hero_center':
      return {
        isStudioPop: false,
        camPos: [0, 1.24, 4.75],
        camTarget: [0, 1.24, 0],
        camFov: 40,
        heroPos: hasSecondaryChar ? [0.36, 0.08, 0.28] : [0.0, 0.14, 0.25],
        heroRotY: hasSecondaryChar ? -0.20 : 0.05,
        heroScale: hasSecondaryChar ? 0.88 : 0.92,
        secPos: [-0.38, 0.08, 0.18],
        secRotY: 0.24,
        secScale: 0.88,
        prop1Pos: hasSecondaryChar ? [0.0, 0.86, 0.72] : [0.46, 0.96, 0.58],
        prop1ScaleMult: hasSecondaryChar ? 0.90 : 1.05,
        prop2Pos: [-0.46, 1.22, 0.48],
        prop2ScaleMult: 0.82,
        showProp2: !hasSecondaryChar,
        textZone: {
          top: 1320,
          left: 48,
          right: 48,
          align: 'center',
          tilt: 0,
          maxWidth: 984,
          kickerPos: { top: 205, left: '50%', transform: 'translateX(-50%) rotate(-1.5deg)' }
        },
        scrim: 'linear-gradient(180deg, rgba(2,6,23,0.34) 0%, rgba(2,6,23,0.0) 26%, rgba(2,6,23,0.08) 62%, rgba(2,6,23,0.88) 92%, rgba(2,6,23,0.95) 100%)',
        decoration: 'cinema_glow'
      };

    case 'diagonal_secret_split':
      return {
        isStudioPop: true,
        camPos: [0, 1.22, 4.70],
        camTarget: [0, 1.22, 0],
        camFov: 40,
        heroPos: [-0.40, -0.22, 0.30],
        heroRotY: 0.20,
        heroScale: 0.98,
        secPos: [0.38, -0.10, 0.08],
        secRotY: -0.24,
        secScale: 0.88,
        prop1Pos: [0.36, 1.08, 0.52],
        prop1ScaleMult: 1.02,
        prop2Pos: [-0.42, 1.72, 0.28],
        prop2ScaleMult: 0.72,
        showProp2: false,
        textZone: {
          top: 268,
          right: 48,
          align: 'right',
          tilt: 1.8,
          maxWidth: 740,
          kickerPos: { top: 274, left: 48, transform: 'rotate(-3deg)' }
        },
        scrim: 'none',
        decoration: 'diagonal_split'
      };

    case 'upper_center_arcade_pop':
      return {
        isStudioPop: true,
        camPos: [0, 1.32, 4.75],
        camTarget: [0, 1.32, 0],
        camFov: 40,
        heroPos: hasSecondaryChar ? [0.36, -0.34, 0.30] : [0.0, -0.38, 0.26],
        heroRotY: hasSecondaryChar ? -0.18 : 0.0,
        heroScale: hasSecondaryChar ? 0.92 : 0.96,
        secPos: [-0.36, -0.34, 0.16],
        secRotY: 0.22,
        secScale: 0.90,
        prop1Pos: [-0.52, 1.24, 0.62],
        prop1ScaleMult: 1.02,
        prop2Pos: [0.52, 1.18, 0.54],
        prop2ScaleMult: 0.94,
        showProp2: !hasSecondaryChar,
        textZone: {
          top: 256,
          left: 44,
          right: 44,
          align: 'center',
          tilt: -1.4,
          maxWidth: 992,
          kickerPos: { top: 1520, left: '50%', transform: 'translateX(-50%) rotate(1.5deg)' }
        },
        scrim: 'none',
        decoration: 'arcade_pop'
      };

    case 'mid_ribbon_closeup_left':
      return {
        isStudioPop: true,
        camPos: [0, 1.26, 4.65],
        camTarget: [0, 1.26, 0],
        camFov: 40,
        heroPos: [-0.38, -0.22, 0.32],
        heroRotY: 0.24,
        heroScale: 0.98,
        secPos: [0.40, -0.18, 0.06],
        secRotY: -0.22,
        secScale: 0.86,
        prop1Pos: [0.38, 1.48, 0.50],
        prop1ScaleMult: 1.02,
        prop2Pos: [-0.44, 0.68, 0.72],
        prop2ScaleMult: 0.72,
        showProp2: false,
        textZone: {
          top: 1215,
          right: 48,
          align: 'right',
          tilt: -2.2,
          maxWidth: 780,
          kickerPos: { top: 274, left: 48, transform: 'rotate(-2deg)' }
        },
        scrim: 'none',
        decoration: 'editorial_ring'
      };

    case 'spotlight_peek_bottom_left':
      return {
        isStudioPop: false,
        camPos: [0, 1.26, 4.65],
        camTarget: [0, 1.26, 0],
        camFov: 40,
        heroPos: [-0.38, -0.24, 0.32],
        heroRotY: 0.22,
        heroScale: 0.96,
        secPos: [0.38, -0.14, 0.14],
        secRotY: -0.20,
        secScale: 0.90,
        prop1Pos: hasSecondaryChar ? [0.40, 1.32, 0.56] : [0.40, 1.42, 0.54],
        prop1ScaleMult: 0.98,
        prop2Pos: [-0.44, 1.54, 0.22],
        prop2ScaleMult: 0.70,
        showProp2: false,
        textZone: {
          top: 268,
          left: 52,
          align: 'left',
          tilt: -1.8,
          maxWidth: 680,
          kickerPos: { top: 1510, right: 52, transform: 'rotate(2deg)' }
        },
        scrim: 'linear-gradient(180deg, rgba(2,6,23,0.72) 0%, rgba(2,6,23,0.22) 34%, rgba(2,6,23,0.06) 66%, rgba(2,6,23,0.60) 100%)',
        decoration: 'spotlight_cone'
      };

    case 'polaroid_evidence_burst':
      return {
        isStudioPop: false,
        camPos: [0, 1.22, 4.70],
        camTarget: [0, 1.22, 0],
        camFov: 40,
        heroPos: hasSecondaryChar ? [-0.38, 0.04, 0.28] : [0.34, 0.02, 0.26],
        heroRotY: hasSecondaryChar ? 0.22 : -0.18,
        heroScale: hasSecondaryChar ? 0.90 : 0.96,
        secPos: [0.38, 0.04, 0.20],
        secRotY: -0.26,
        secScale: 0.90,
        prop1Pos: hasSecondaryChar ? [0.0, 0.76, 0.68] : [-0.42, 1.18, 0.54],
        prop1ScaleMult: hasSecondaryChar ? 0.88 : 1.04,
        prop2Pos: [-0.44, 0.66, 0.62],
        prop2ScaleMult: 0.78,
        showProp2: !hasSecondaryChar,
        textZone: {
          top: 1265,
          left: 52,
          align: 'left',
          tilt: -2.0,
          maxWidth: 960,
          kickerPos: { top: 264, left: 52, transform: 'rotate(-1.8deg)' }
        },
        scrim: 'linear-gradient(180deg, rgba(2,6,23,0.34) 0%, rgba(2,6,23,0.02) 30%, rgba(2,6,23,0.12) 60%, rgba(2,6,23,0.88) 94%)',
        decoration: 'focus_brackets'
      };

    case 'comic_callout_right':
      return {
        isStudioPop: true,
        camPos: [0, 1.24, 4.65],
        camTarget: [0, 1.24, 0],
        camFov: 40,
        heroPos: [-0.36, -0.24, 0.34],
        heroRotY: 0.22,
        heroScale: 0.96,
        secPos: [0.40, -0.18, 0.08],
        secRotY: -0.22,
        secScale: 0.88,
        prop1Pos: [0.40, 1.04, 0.56],
        prop1ScaleMult: 1.0,
        prop2Pos: [-0.48, 1.60, 0.25],
        prop2ScaleMult: 0.66,
        showProp2: false,
        textZone: {
          top: 268,
          right: 48,
          align: 'right',
          tilt: 1.8,
          maxWidth: 740,
          kickerPos: { top: 1510, left: 52, transform: 'rotate(-2deg)' }
        },
        scrim: 'none',
        decoration: 'comic_burst'
      };

    case 'top_left_reaction_right':
    default:
      return {
        isStudioPop: false,
        camPos: [0, 1.24, 4.80],
        camTarget: [0, 1.24, 0],
        camFov: 40,
        heroPos: hasSecondaryChar ? [0.40, -0.08, 0.28] : [0.36, -0.16, 0.32],
        heroRotY: -0.18,
        heroScale: hasSecondaryChar ? 0.90 : 0.98,
        secPos: [-0.40, -0.08, 0.14],
        secRotY: 0.24,
        secScale: 0.90,
        prop1Pos: hasSecondaryChar ? [-0.04, 0.68, 0.72] : [-0.40, 1.06, 0.58],
        prop1ScaleMult: hasSecondaryChar ? 0.92 : 1.02,
        prop2Pos: [0.46, 1.66, 0.24],
        prop2ScaleMult: 0.72,
        showProp2: false,
        textZone: {
          top: 258,
          left: 52,
          align: 'left',
          tilt: -2.0,
          maxWidth: 700,
          kickerPos: { top: 1520, right: 52, transform: 'rotate(2deg)' }
        },
        scrim: 'linear-gradient(180deg, rgba(2,6,23,0.72) 0%, rgba(2,6,23,0.20) 32%, rgba(2,6,23,0.06) 66%, rgba(2,6,23,0.58) 100%)',
        decoration: hasSecondaryChar ? 'none' : 'neon_arrow'
      };
  }
}

function renderBackdropDecoration(layoutId, pal) {
  if (layoutId === 'diagonal_secret_split') {
    return (
      <>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: `linear-gradient(160deg, ${pal.splitA} 0%, ${pal.bgB} 100%)`
          }}
        />
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: `linear-gradient(145deg, ${pal.splitB} 0%, ${pal.bgA} 100%)`,
            clipPath: 'polygon(0 58%, 100% 34%, 100% 100%, 0% 100%)'
          }}
        />
        <div
          style={{
            position: 'absolute',
            left: -140,
            top: 880,
            width: 1400,
            height: 20,
            backgroundColor: pal.accent,
            transform: 'rotate(-14deg)',
            boxShadow: `0 0 36px ${pal.accent}`
          }}
        />
        <div
          style={{
            position: 'absolute',
            right: -120,
            bottom: 240,
            width: 680,
            height: 680,
            borderRadius: '50%',
            background: `radial-gradient(circle, ${pal.accent}44 0%, transparent 68%)`
          }}
        />
      </>
    );
  }
  if (layoutId === 'upper_center_arcade_pop') {
    return (
      <>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: `radial-gradient(circle at 50% 42%, ${pal.bgA} 0%, ${pal.bgB} 88%)`
          }}
        />
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundImage: `radial-gradient(rgba(255,255,255,0.16) 4px, transparent 4px)`,
            backgroundSize: '46px 46px',
            opacity: 0.55
          }}
        />
        <div
          style={{
            position: 'absolute',
            left: 90,
            top: 640,
            width: 900,
            height: 900,
            borderRadius: '50%',
            background: `radial-gradient(circle, ${pal.accent}55 0%, transparent 66%)`
          }}
        />
        {/* Playful sparkle stars (clean, sparse) */}
        <svg viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0, width: 1080, height: 1920, pointerEvents: 'none' }}>
          <path d="M148 560 L164 606 L210 622 L164 638 L148 684 L132 638 L86 622 L132 606 Z" fill={pal.accent} opacity="0.95" />
          <path d="M936 592 L948 626 L982 638 L948 650 L936 684 L924 650 L890 638 L924 626 Z" fill="#FFFFFF" opacity="0.9" />
          <circle cx="910" cy="495" r="14" fill={pal.accent2} opacity="0.9" />
          <circle cx="176" cy="1445" r="18" fill={pal.accent} opacity="0.88" />
        </svg>
      </>
    );
  }
  if (layoutId === 'mid_ribbon_closeup_left') {
    return (
      <>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: `linear-gradient(150deg, ${pal.bgB} 0%, ${pal.bgA} 56%, ${pal.splitB} 100%)`
          }}
        />
        {/* Glowing spotlight ring behind upper-right hero prop */}
        <div
          style={{
            position: 'absolute',
            right: 26,
            top: 470,
            width: 520,
            height: 520,
            borderRadius: '50%',
            background: `radial-gradient(circle, ${pal.accent}52 0%, ${pal.accent}18 58%, transparent 72%)`,
            border: `10px solid ${pal.accent}`,
            boxShadow: `0 0 64px ${pal.accent}88`
          }}
        />
        <div
          style={{
            position: 'absolute',
            left: -180,
            bottom: 80,
            width: 760,
            height: 760,
            borderRadius: '50%',
            background: `radial-gradient(circle, ${pal.accent2}33 0%, transparent 70%)`
          }}
        />
      </>
    );
  }
  if (layoutId === 'comic_callout_right') {
    return (
      <>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: `linear-gradient(135deg, ${pal.splitA} 0%, ${pal.bgA} 58%, ${pal.bgB} 100%)`
          }}
        />
        {/* Crisp outer speed lines (no dark center box, no sunburst clutter) */}
        <svg viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0, width: 1080, height: 1920, opacity: 0.24 }}>
          <polygon points="0,0 240,0 90,460 0,340" fill={pal.accent} />
          <polygon points="1080,1040 1080,1260 760,1150" fill={pal.accent2} />
          <polygon points="1080,1480 1080,1740 690,1920 520,1920" fill={pal.accent} />
          <polygon points="0,1520 180,1920 0,1920" fill="#FFFFFF" />
        </svg>
        <div
          style={{
            position: 'absolute',
            right: -60,
            top: 760,
            width: 660,
            height: 660,
            borderRadius: '50%',
            background: `radial-gradient(circle, ${pal.accent}48 0%, transparent 66%)`
          }}
        />
      </>
    );
  }
  return null;
}

function renderForegroundDecoration(decoration, pal) {
  if (decoration === 'neon_arrow') {
    return (
      <svg viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0, width: 1080, height: 1920, pointerEvents: 'none', zIndex: 12 }}>
        <path
          d="M 275 640 C 165 760, 170 890, 250 1015"
          fill="none"
          stroke={pal.accent}
          strokeWidth="22"
          strokeLinecap="round"
        />
        <polygon points="282,1055 202,1012 276,972" fill={pal.accent} />
        <path
          d="M 275 640 C 165 760, 170 890, 250 1015"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="7"
          strokeLinecap="round"
          opacity="0.7"
        />
      </svg>
    );
  }
  if (decoration === 'spotlight_cone') {
    return (
      <div
        style={{
          position: 'absolute',
          right: -40,
          top: -60,
          width: 820,
          height: 1180,
          background: `linear-gradient(205deg, ${pal.accent}52 0%, ${pal.accent}18 52%, transparent 82%)`,
          clipPath: 'polygon(42% 0%, 100% 0%, 92% 100%, 8% 72%)',
          pointerEvents: 'none',
          zIndex: 8
        }}
      />
    );
  }
  if (decoration === 'focus_brackets') {
    const c = pal.accent;
    return (
      <svg viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0, width: 1080, height: 1920, pointerEvents: 'none', zIndex: 12 }}>
        <path d="M 64 410 L 64 334 L 140 334" fill="none" stroke={c} strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M 1016 410 L 1016 334 L 940 334" fill="none" stroke={c} strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M 64 1110 L 64 1186 L 140 1186" fill="none" stroke={c} strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M 1016 1110 L 1016 1186 L 940 1186" fill="none" stroke={c} strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  return null;
}

function pickHeadlineFontSize(text, layoutId) {
  const len = String(text || '').trim().length;
  const isWide = layoutId === 'bottom_banner_hero_center' || layoutId === 'upper_center_arcade_pop' || layoutId === 'polaroid_evidence_burst';
  if (len <= 13) return isWide ? 104 : 96;
  if (len <= 18) return isWide ? 94 : 86;
  if (len <= 24) return isWide ? 84 : 76;
  return isWide ? 74 : 68;
}

export const ProfileCover = (props) => {
  const p = Object.assign({}, DEFAULT_PROFILE_COVER_PROPS, props || {});
  const pal = (p.palette && p.palette.accent)
    ? Object.assign({}, COVER_PALETTES.emerald_gold, p.palette)
    : (COVER_PALETTES[p.palette_id] || COVER_PALETTES.emerald_gold);

  const layoutId = String(p.layout_id || 'top_left_reaction_right');
  const hasSecondaryChar = Boolean(p.secondary_character && typeof p.secondary_character === 'object');
  const cfg = getLayoutConfig(layoutId, hasSecondaryChar);
  const isStudioPop = cfg.isStudioPop || STUDIO_POP_LAYOUTS.has(layoutId);

  const headline = String(p.headline || 'WAIT WHAT?!').trim();
  const words = headline.split(/\s+/).filter(Boolean);
  const rawHlIdx = Number(p.highlight_word_index);
  const hlIdx = (Number.isInteger(rawHlIdx) && rawHlIdx >= 0 && rawHlIdx < words.length)
    ? rawHlIdx
    : (words.length > 1 ? words.length - 1 : 0);
  const fontSize = pickHeadlineFontSize(headline, layoutId);

  const heroChar = p.hero_character && typeof p.hero_character === 'object'
    ? Object.assign({}, p.hero_character, p.hero_species ? { species: p.hero_species } : {})
    : (p.hero_species && p.hero_species !== 'human' ? { species: p.hero_species } : null);

  const phoneSpec = p.phone_spec && typeof p.phone_spec === 'object' ? p.phone_spec : null;

  return (
    <AbsoluteFill
      style={{
        overflow: 'hidden',
        backgroundColor: pal.bgB,
        fontFamily: "'Segoe UI', 'Montserrat', 'Trebuchet MS', Arial, sans-serif"
      }}
    >
      {/* Layer 1: Vibrant Studio-Pop CSS backdrop (for the 4 graphic layouts) */}
      {isStudioPop ? renderBackdropDecoration(layoutId, pal) : null}

      {/* Layer 2: Live 3D Scene (actual video protagonist, optional 2nd cast character, real sculpted 3D props, optional 3D world) */}
      <div style={{ position: 'absolute', inset: 0, zIndex: 4 }}>
        <ThreeCanvas
          width={1080}
          height={1920}
          dpr={1}
          shadows={!isStudioPop}
          camera={{ fov: cfg.camFov, near: 0.1, far: 60, position: cfg.camPos }}
          gl={{
            antialias: true,
            alpha: isStudioPop,
            preserveDrawingBuffer: true,
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: isStudioPop ? 1.18 : 1.12
          }}
        >
          <CoverCamera position={cfg.camPos} target={cfg.camTarget} fov={cfg.camFov} />

          {/* Studio Poster Lighting: crisp face key, colored rim pop, gentle fill */}
          <ambientLight intensity={isStudioPop ? 0.92 : 0.72} color="#FFFFFF" />
          <directionalLight position={[2.6, 3.8, 4.8]} intensity={2.25} color="#FFFBEB" castShadow={!isStudioPop} />
          <directionalLight position={[-3.2, 2.2, 2.2]} intensity={1.15} color="#E0F2FE" />
          <directionalLight position={[0.4, 2.6, -2.6]} intensity={2.6} color={pal.rim} />
          <pointLight position={[cfg.prop1Pos[0], cfg.prop1Pos[1] + 0.35, cfg.prop1Pos[2] + 1.0]} intensity={2.0} distance={6} color={pal.accent} />

          {!isStudioPop ? (
            <World3DEnvironment
              worldId={p.world_id || 'dining_room_3d'}
              boardSpec={null}
              vfx="none"
              skyMood={p.sky_mood || 'golden_sunset'}
              frame={12}
              fps={30}
            />
          ) : null}

          {/* Optional Secondary Cast Character (e.g., Billionaire Dad, Friend, Boss) */}
          {hasSecondaryChar ? (
            <StylizedCharacter3D
              accountKey={p.host_account || 'COSMOS'}
              isHost={false}
              character={p.secondary_character}
              position={cfg.secPos}
              rotationY={cfg.secRotY}
              scale={cfg.secScale}
              frame={12}
              fps={30}
              durationFrames={90}
              pose={p.secondary_pose || 'present_prop'}
              expression={p.secondary_emotion || 'confident'}
              talking={false}
              walk={false}
            />
          ) : null}

          {/* Video's Actual Protagonist (Hero Face & Expression) */}
          <StylizedCharacter3D
            accountKey={p.host_account || 'COSMOS'}
            isHost={true}
            character={heroChar}
            position={cfg.heroPos}
            rotationY={cfg.heroRotY}
            scale={cfg.heroScale}
            frame={12}
            fps={30}
            durationFrames={90}
            pose={p.hero_pose || 'gasp_cover_mouth'}
            expression={p.hero_emotion || 'shocked'}
            talking={false}
            walk={false}
            species={p.hero_species || (heroChar && heroChar.species) || 'human'}
          />

          {/* Primary Scenario 3D Prop */}
          {p.featured_prop ? (
            <HeroProp3D
              propId={p.featured_prop}
              position={cfg.prop1Pos}
              rotationY={propRotationForCover(p.featured_prop, -0.35)}
              placement="floating"
              renderStyle="solid"
              appearAtPct={0}
              triggerAtPct={0}
              accentColor={pal.accent}
              badge={(phoneSpec && phoneSpec.badge) || ''}
              label={(phoneSpec && phoneSpec.title) || ''}
              subtitle={(phoneSpec && phoneSpec.subtitle) || ''}
              phoneTheme={(phoneSpec && phoneSpec.theme) || 'bank_deposit'}
              phoneTime={(phoneSpec && phoneSpec.timeLabel) || '07:00'}
              scale={coverPropScale(p.featured_prop, cfg.prop1ScaleMult)}
              frame={12}
              fps={30}
              durationFrames={90}
            />
          ) : null}

          {/* Optional Secondary Scenario 3D Prop */}
          {cfg.showProp2 && p.secondary_prop && p.secondary_prop !== p.featured_prop ? (
            <HeroProp3D
              propId={p.secondary_prop}
              position={cfg.prop2Pos}
              rotationY={propRotationForCover(p.secondary_prop, 0.35)}
              placement="floating"
              renderStyle="solid"
              appearAtPct={0}
              triggerAtPct={0}
              accentColor={pal.accent2}
              scale={coverPropScale(p.secondary_prop, cfg.prop2ScaleMult)}
              frame={12}
              fps={30}
              durationFrames={90}
            />
          ) : null}
        </ThreeCanvas>
      </div>

      {/* Layer 3: Targeted soft scrim strictly behind text zone on 3D-world layouts */}
      {cfg.scrim && cfg.scrim !== 'none' ? (
        <div style={{ position: 'absolute', inset: 0, background: cfg.scrim, pointerEvents: 'none', zIndex: 7 }} />
      ) : null}

      {/* Layer 4: Minimal high-impact visual cue (curved arrow, spotlight cone, focus corners) */}
      {renderForegroundDecoration(cfg.decoration, pal)}

      {/* Layer 5: Optional tiny curiosity kicker pill (max 18 chars) */}
      {p.kicker ? (
        <div
          style={{
            position: 'absolute',
            zIndex: 20,
            padding: '10px 26px',
            borderRadius: 999,
            backgroundColor: pal.badgeBg,
            color: pal.badgeInk,
            fontSize: 30,
            fontWeight: 900,
            letterSpacing: '0.07em',
            textTransform: 'uppercase',
            border: '4px solid #090D16',
            boxShadow: '0 8px 0 rgba(9, 13, 22, 0.86)',
            whiteSpace: 'nowrap',
            ...cfg.textZone.kickerPos
          }}
        >
          {String(p.kicker).slice(0, 20)}
        </div>
      ) : null}

      {/* Layer 6: Ultra-Legible Variable-Position Click-Magnet Headline (ZERO box!) */}
      <div
        style={{
          position: 'absolute',
          top: cfg.textZone.top,
          left: cfg.textZone.left,
          right: cfg.textZone.right,
          maxWidth: cfg.textZone.maxWidth,
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: cfg.textZone.align === 'right'
            ? 'flex-end'
            : (cfg.textZone.align === 'center' ? 'center' : 'flex-start'),
          alignItems: 'center',
          gap: '8px 20px',
          transform: cfg.textZone.tilt ? `rotate(${cfg.textZone.tilt}deg)` : undefined,
          transformOrigin: cfg.textZone.align === 'right' ? 'top right' : (cfg.textZone.align === 'center' ? 'top center' : 'top left'),
          zIndex: 22
        }}
      >
        {words.map((word, idx) => {
          const isHl = idx === hlIdx;
          const isBlock = isHl && (layoutId === 'polaroid_evidence_burst' || layoutId === 'mid_ribbon_closeup_left');
          return (
            <span
              key={`${word}-${idx}`}
              style={{
                display: 'inline-block',
                fontSize,
                lineHeight: 1.0,
                fontWeight: 900,
                letterSpacing: '-0.02em',
                color: isBlock ? pal.ink : (isHl ? pal.headlineB : pal.headlineA),
                backgroundColor: isBlock ? pal.accent : 'transparent',
                padding: isBlock ? '6px 22px 10px' : '0 4px',
                borderRadius: isBlock ? 18 : 0,
                border: isBlock ? '5px solid #090D16' : 'none',
                WebkitTextStroke: isBlock ? '0px transparent' : '8px #090D16',
                paintOrder: 'stroke fill',
                textShadow: isBlock
                  ? '0 10px 0 rgba(9, 13, 22, 0.90)'
                  : '0 12px 0 rgba(9, 13, 22, 0.92), 0 18px 34px rgba(0, 0, 0, 0.55)',
                transform: isHl && !isBlock ? 'scale(1.06) rotate(-1.5deg)' : undefined
              }}
            >
              {word}
            </span>
          );
        })}
      </div>

      {/* Subtle comic accent underline under top-right callout layout */}
      {layoutId === 'comic_callout_right' ? (
        <svg viewBox="0 0 420 40" style={{ position: 'absolute', right: 58, top: cfg.textZone.top + fontSize * 2.18, width: 340, height: 34, zIndex: 21, pointerEvents: 'none' }}>
          <path d="M 10 26 Q 210 2 410 22" fill="none" stroke={pal.accent} strokeWidth="14" strokeLinecap="round" />
        </svg>
      ) : null}
    </AbsoluteFill>
  );
};

export const ViralCover3D = ProfileCover;
