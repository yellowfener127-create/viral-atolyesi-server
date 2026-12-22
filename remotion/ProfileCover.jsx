import React, { useLayoutEffect, useEffect } from 'react';
import * as THREE from 'three';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import { AbsoluteFill } from 'remotion';
import { StylizedCharacter3D } from './world3d/StylizedCharacter3D.jsx';
import { HeroProp3D } from './world3d/Props3DLibrary.jsx';
import { World3DEnvironment } from './world3d/Worlds3DLibrary.jsx';

export const COVER_LAYOUT_IDS = [
  'giant_head_corner_peek',
  'macro_face_left_word_right',
  'magazine_behind_head',
  'giant_object_tiny_peek',
  'split_vs_shock',
  'side_edge_peek_right',
  'arcade_pop_big_head',
  'breaking_tabloid_flash',
  'spotlight_beam_peek',
  'duo_drama_closeup',
  'bottom_look_up_wow',
  'comic_sash_collage'
];

export const COVER_MIMIC_IDS = [
  'jaw_drop_shock',
  'mind_blown',
  'suspicious_rock',
  'crazy_excited',
  'panicked_sweat',
  'sly_secret'
];

export const COVER_PALETTES = {
  emerald_gold: {
    id: 'emerald_gold',
    bgA: '#047857',
    bgB: '#022C22',
    splitA: '#0F172A',
    splitB: '#10B981',
    accent: '#FACC15',
    accent2: '#34D399',
    rim: '#FDE047',
    ink: '#052E16',
    headlineA: '#FFFFFF',
    headlineB: '#FACC15',
    badgeBg: '#FACC15',
    badgeInk: '#052E16'
  },
  daylight_arcade: {
    id: 'daylight_arcade',
    bgA: '#0EA5E9',
    bgB: '#1D4ED8',
    splitA: '#1E3A8A',
    splitB: '#38BDF8',
    accent: '#FDE047',
    accent2: '#FB7185',
    rim: '#FEF08A',
    ink: '#0C4A6E',
    headlineA: '#FFFFFF',
    headlineB: '#FDE047',
    badgeBg: '#FB7185',
    badgeInk: '#FFFFFF'
  },
  crimson_amber: {
    id: 'crimson_amber',
    bgA: '#B91C1C',
    bgB: '#450A0A',
    splitA: '#1E1B4B',
    splitB: '#EF4444',
    accent: '#FBBF24',
    accent2: '#FCA5A5',
    rim: '#FDE68A',
    ink: '#450A0A',
    headlineA: '#FFFFFF',
    headlineB: '#FDE047',
    badgeBg: '#FFFFFF',
    badgeInk: '#991B1B'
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
    badgeInk: '#083344'
  },
  neon_lime_cobalt: {
    id: 'neon_lime_cobalt',
    bgA: '#2563EB',
    bgB: '#0F172A',
    splitA: '#0F172A',
    splitB: '#1D4ED8',
    accent: '#A3E635',
    accent2: '#38BDF8',
    rim: '#BEF264',
    ink: '#1A2E05',
    headlineA: '#FFFFFF',
    headlineB: '#A3E635',
    badgeBg: '#A3E635',
    badgeInk: '#1A2E05'
  },
  royal_violet_mint: {
    id: 'royal_violet_mint',
    bgA: '#6D28D9',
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
    badgeInk: '#1E1B4B'
  },
  fiery_orange_dark: {
    id: 'fiery_orange_dark',
    bgA: '#EA580C',
    bgB: '#111827',
    splitA: '#111827',
    splitB: '#F97316',
    accent: '#FACC15',
    accent2: '#38BDF8',
    rim: '#FDBA74',
    ink: '#111827',
    headlineA: '#FFFFFF',
    headlineB: '#FACC15',
    badgeBg: '#FACC15',
    badgeInk: '#111827'
  },
  ocean_teal_gold: {
    id: 'ocean_teal_gold',
    bgA: '#0891B2',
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
    badgeInk: '#082F49'
  },
  bubblegum_sky: {
    id: 'bubblegum_sky',
    bgA: '#EC4899',
    bgB: '#0EA5E9',
    splitA: '#DB2777',
    splitB: '#38BDF8',
    accent: '#FEF08A',
    accent2: '#FFFFFF',
    rim: '#FDE047',
    ink: '#500724',
    headlineA: '#FFFFFF',
    headlineB: '#FEF08A',
    badgeBg: '#FFFFFF',
    badgeInk: '#BE185D'
  },
  electric_magenta_cyan: {
    id: 'electric_magenta_cyan',
    bgA: '#C026D3',
    bgB: '#0F172A',
    splitA: '#172554',
    splitB: '#D946EF',
    accent: '#22D3EE',
    accent2: '#FDE047',
    rim: '#67E8F9',
    ink: '#083344',
    headlineA: '#FFFFFF',
    headlineB: '#22D3EE',
    badgeBg: '#FDE047',
    badgeInk: '#0F172A'
  },
  toxic_mint_slate: {
    id: 'toxic_mint_slate',
    bgA: '#10B981',
    bgB: '#0F172A',
    splitA: '#020617',
    splitB: '#059669',
    accent: '#F43F5E',
    accent2: '#FDE047',
    rim: '#6EE7B7',
    ink: '#022C22',
    headlineA: '#FFFFFF',
    headlineB: '#FDE047',
    badgeBg: '#F43F5E',
    badgeInk: '#FFFFFF'
  },
  retro_comic_red_cyan: {
    id: 'retro_comic_red_cyan',
    bgA: '#E11D48',
    bgB: '#0284C7',
    splitA: '#BE123C',
    splitB: '#06B6D4',
    accent: '#FDE047',
    accent2: '#FFFFFF',
    rim: '#FEF08A',
    ink: '#4C0519',
    headlineA: '#FFFFFF',
    headlineB: '#FDE047',
    badgeBg: '#FDE047',
    badgeInk: '#4C0519'
  },
  golden_cinema_noir: {
    id: 'golden_cinema_noir',
    bgA: '#B45309',
    bgB: '#090D16',
    splitA: '#090D16',
    splitB: '#D97706',
    accent: '#FDE047',
    accent2: '#38BDF8',
    rim: '#FDE68A',
    ink: '#090D16',
    headlineA: '#FFFFFF',
    headlineB: '#FDE047',
    badgeBg: '#FDE047',
    badgeInk: '#090D16'
  },
  sunny_peach_indigo: {
    id: 'sunny_peach_indigo',
    bgA: '#FB7185',
    bgB: '#3730A3',
    splitA: '#312E81',
    splitB: '#F59E0B',
    accent: '#FEF08A',
    accent2: '#5EEAD4',
    rim: '#FDE68A',
    ink: '#312E81',
    headlineA: '#FFFFFF',
    headlineB: '#FEF08A',
    badgeBg: '#FFFFFF',
    badgeInk: '#BE123C'
  }
};

const PALETTE_KEYS = Object.keys(COVER_PALETTES);
const ACCOUNT_FALLBACK_LIST = ['EPOCH', 'CHAOS', 'THERAPY', 'SIGNAL', 'BIO', 'COSMOS', 'ORIGIN', 'CHRONO', 'LOGIC', 'NEURO'];

// ZERO hardcoded Billionaire-Dad / 20-Years / Briefcase defaults!
export const DEFAULT_PROFILE_COVER_PROPS = {
  lang: 'en',
  layout_id: '',
  palette_id: '',
  cover_mimic: '',
  headline: '',
  kicker: '',
  badge: '',
  hero_motif: '',
  topic: '',
  highlight_word_index: -1,
  world_id: '',
  sky_mood: '',
  host_account: '',
  hero_character: null,
  hero_species: 'human',
  hero_emotion: 'shocked',
  hero_pose: 'shock',
  secondary_character: null,
  secondary_emotion: 'confident',
  secondary_pose: 'explain',
  featured_prop: '',
  secondary_prop: '',
  phone_spec: null,
  palette: null
};

const LEGACY_MOTIF_TO_PROP = {
  brain_signal: 'glowing_brain',
  eye_perception: 'magnifying_glass_3d',
  heart_pulse: 'heart_pulsing_3d',
  sleep_moon: 'sleep_zzz_3d',
  money_growth: 'cash_stack_3d',
  cosmos_space: 'ufo_saucer_3d',
  shield_protect: 'shield_metallic',
  clock_anim: 'hourglass_3d',
  hourglass_sand: 'hourglass_3d',
  cold_splash: 'heart_pulsing_3d',
  nerve_signal: 'glowing_brain',
  breath_lungs: 'heart_pulsing_3d',
  bee_honey: 'hourglass_3d',
  scale_balance: 'scale_balance_3d',
  lightbulb: 'lightbulb_glow',
  spark_gear: 'lightbulb_glow',
  traffic_scene: 'luxury_sports_car_3d'
};

const LEGACY_MOTIF_TO_WORLD = {
  brain_signal: 'brain_neural_tunnel_3d',
  sleep_moon: 'bedroom_night_3d',
  cosmos_space: 'space_cosmos_3d',
  heart_pulse: 'science_lab_3d',
  cold_splash: 'ocean_abyss_3d',
  money_growth: 'bank_vault_3d',
  bee_honey: 'forest_meadow_3d',
  eye_perception: 'museum_gallery_3d'
};

function hashString(str) {
  const s = String(str || 'cover');
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mapLegacyPose(pose) {
  const p = String(pose || '').trim().toLowerCase();
  if (p === 'amazed_raise' || p === 'hands_up') return 'shock';
  if (p === 'point_prop' || p === 'point_side') return 'point_target';
  if (p === 'thinking_chin') return 'thinking';
  if (p === 'present_prop') return 'explain';
  if (['shock', 'gasp_cover_mouth', 'thinking', 'point_up', 'point_target', 'cheer', 'explain', 'show_phone', 'defensive', 'wave'].includes(p)) {
    return p;
  }
  return 'shock';
}

const LARGE_PROP_SCALE_MAP = {
  luxury_sports_car_3d: 0.24,
  luxury_sedan_3d: 0.24,
  private_jet_3d: 0.20,
  ufo_saucer_3d: 0.40,
  bank_vault_door_3d: 0.30,
  dining_table_set_3d: 0.28,
  great_wall_section_3d: 0.28,
  whale_3d: 0.30,
  horse_3d: 0.32,
  ship_sailing_3d: 0.28,
  volcano_3d: 0.30,
  pyramid_3d: 0.32,
  lightning_rod_tower: 0.30,
  wooden_doorway_3d: 0.28,
  grocery_shelf_coupons_3d: 0.26,
  fireplace_hearth_3d: 0.30,
  earth_globe_3d: 0.50,
  rocket_3d: 0.42,
  airplane_window_pinhole_3d: 0.42,
  hospital_monitor_3d: 0.40,
  scale_balance_3d: 0.44,
  cooking_pot_stove_3d: 0.44
};

const COMPACT_HERO_SCALE_MAP = {
  black_briefcase_3d: 0.58,
  cash_stack_3d: 0.52,
  smartphone_alert: 0.48,
  viking_helmet_3d: 0.46,
  crown_gold_3d: 0.56,
  diamond_gem_3d: 0.58,
  football_ball_3d: 0.54,
  trophy_gold_3d: 0.50,
  goldfish_bowl_3d: 0.54,
  glowing_brain: 0.56,
  key_gold_3d: 0.56,
  gift_box_3d: 0.52,
  heart_pulsing_3d: 0.56,
  hourglass_3d: 0.54,
  superhero_mask_3d: 0.46,
  magnifying_glass_3d: 0.46,
  sword_medieval_3d: 0.50,
  shield_metallic: 0.42,
  lightbulb_glow: 0.58,
  red_alarm_siren_3d: 0.54,
  coffee_cup_steam: 0.56,
  clock_floating: 0.52,
  beanie_pompom_3d: 0.56,
  battery_charging_3d: 0.54,
  speech_bubble_3d: 0.50,
  thought_cloud_3d: 0.46,
  compass_3d: 0.56,
  dna_helix_3d: 0.48,
  gold_coin_stack_3d: 0.54,
  vintage_pocket_watch_3d: 0.54,
  bank_deeds_papers_3d: 0.56,
  patent_scroll_3d: 0.52
};

function coverPropScale(propId, mult = 1.0) {
  const id = String(propId || '').trim();
  const base = LARGE_PROP_SCALE_MAP[id] || COMPACT_HERO_SCALE_MAP[id] || 0.52;
  return Number((base * mult).toFixed(3));
}

function propRotationForCover(propId, fallback = -0.32) {
  const id = String(propId || '');
  if (id === 'smartphone_alert') return 0.14;
  if (id === 'luxury_sports_car_3d' || id === 'luxury_sedan_3d') return -0.58;
  if (id === 'ufo_saucer_3d') return 0.22;
  if (id === 'black_briefcase_3d') return -0.30;
  if (id === 'viking_helmet_3d') return -0.25;
  if (id === 'great_wall_section_3d' || id === 'ship_sailing_3d') return -0.42;
  return fallback;
}

const CoverCamera = ({ position = [0, 1.65, 2.7], target = [0, 1.65, 0], fov = 40 }) => {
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

/**
 * 12 Radically Different High-CTR Viral Thumbnail Archetypes.
 * StylizedCharacter3D head sits around y ≈ posY + 1.72 * scale.
 */
function getLayoutConfig(layoutId, hasSecondaryChar, fallbackMimic) {
  switch (layoutId) {
    // 1. User's signature example: HUGE tilted shocked head bottom-right + punch headline top-left + glowing prop mid-left + curved neon arrow!
    case 'giant_head_corner_peek':
      return {
        isStudioPop: true,
        camPos: [0, 1.56, 2.85],
        camTarget: [0, 1.56, 0],
        camFov: 40,
        heroPos: [0.24, -0.52, 0.22],
        heroRotY: -0.22,
        headRollZ: -0.13,
        heroScale: 1.08,
        mimic: fallbackMimic || 'jaw_drop_shock',
        pose: 'gasp_cover_mouth',
        prop1Pos: [-0.28, 1.38, 0.42],
        prop1ScaleMult: 0.92,
        showProp2: false,
        textZone: { top: 245, left: 46, maxWidth: 820, align: 'left', tilt: -3.0 },
        kickerPos: { top: 1560, left: 46, transform: 'rotate(-2deg)' },
        decoration: 'neon_arrow_left',
        scrim: 'none'
      };

    // 2. Macro zoomed face filling LEFT side staring sideways + MASSIVE right-aligned stacked headline + glowing prop lower-right!
    case 'macro_face_left_word_right':
      return {
        isStudioPop: true,
        camPos: [0, 1.62, 2.65],
        camTarget: [0, 1.62, 0],
        camFov: 40,
        heroPos: [-0.28, -0.44, 0.26],
        heroRotY: 0.28,
        headRollZ: 0.09,
        heroScale: 1.12,
        mimic: fallbackMimic || 'suspicious_rock',
        pose: 'thinking',
        prop1Pos: [0.28, 1.32, 0.46],
        prop1ScaleMult: 0.88,
        showProp2: false,
        textZone: { top: 255, right: 44, maxWidth: 740, align: 'right', tilt: 2.2 },
        kickerPos: { top: 1555, right: 48, transform: 'rotate(2deg)' },
        decoration: 'side_glow_right',
        scrim: 'none'
      };

    // 3. True 3-Layer Depth Sandwich: GIANT edge-to-edge poster word BEHIND giant zoomed head + front punch line at bottom!
    case 'magazine_behind_head':
      return {
        isStudioPop: true,
        camPos: [0, 1.54, 2.90],
        camTarget: [0, 1.54, 0],
        camFov: 40,
        heroPos: [-0.08, -0.44, 0.22],
        heroRotY: 0.06,
        headRollZ: -0.05,
        heroScale: 1.0,
        mimic: fallbackMimic || 'mind_blown',
        pose: 'shock',
        prop1Pos: [0.42, 1.48, 0.36],
        prop1ScaleMult: 0.58,
        showProp2: false,
        behindGiantWord: true,
        textZone: { top: 1320, left: 40, right: 40, maxWidth: 1000, align: 'center', tilt: -1.2 },
        kickerPos: { top: 205, left: '50%', transform: 'translateX(-50%) rotate(-1.5deg)' },
        decoration: 'magazine_ring',
        scrim: 'none'
      };

    // 4. Real 3D World: MASSIVE HERO OBJECT upper-center + cute tilted shocked head peeking from bottom-left!
    case 'giant_object_tiny_peek':
      return {
        isStudioPop: false,
        camPos: [0, 1.52, 3.25],
        camTarget: [0, 1.52, 0],
        camFov: 40,
        heroPos: [-0.34, -0.78, 0.34],
        heroRotY: 0.24,
        headRollZ: -0.15,
        heroScale: 1.0,
        mimic: fallbackMimic || 'jaw_drop_shock',
        pose: 'point_up',
        prop1Pos: [0.08, 1.84, 0.38],
        prop1ScaleMult: 1.32,
        showProp2: false,
        textZone: { top: 1295, left: 44, right: 44, maxWidth: 992, align: 'center', tilt: 0 },
        kickerPos: { top: 212, right: 48, transform: 'rotate(2.5deg)' },
        decoration: 'object_aura',
        scrim: 'linear-gradient(180deg, rgba(2,6,23,0.18) 0%, rgba(2,6,23,0.0) 30%, rgba(2,6,23,0.12) 58%, rgba(2,6,23,0.88) 92%)'
      };

    // 5. High-contrast 50/50 DIAGONAL SPLIT studio poster with glowing lightning seam!
    case 'split_vs_shock':
      return {
        isStudioPop: true,
        camPos: [0, 1.56, 2.85],
        camTarget: [0, 1.56, 0],
        camFov: 40,
        heroPos: [-0.30, -0.44, 0.22],
        heroRotY: 0.20,
        headRollZ: 0.08,
        heroScale: 1.02,
        mimic: fallbackMimic || 'panicked_sweat',
        pose: 'gasp_cover_mouth',
        prop1Pos: [0.28, 1.36, 0.44],
        prop1ScaleMult: 0.88,
        showProp2: false,
        textZone: { top: 255, right: 44, maxWidth: 760, align: 'right', tilt: 2.0 },
        kickerPos: { top: 266, left: 46, transform: 'rotate(-3deg)' },
        decoration: 'diagonal_split',
        scrim: 'none'
      };

    // 6. SIDE-EDGE PEEK: Giant head tilted sideways peeking in from LEFT edge + glowing ring & prop RIGHT!
    case 'side_edge_peek_right':
      return {
        isStudioPop: true,
        camPos: [0, 1.60, 2.75],
        camTarget: [0, 1.60, 0],
        camFov: 40,
        heroPos: [-0.46, -0.26, 0.24],
        heroRotY: 0.28,
        headRollZ: -0.26,
        heroScale: 1.04,
        mimic: fallbackMimic || 'sly_secret',
        pose: 'explain',
        prop1Pos: [0.24, 1.66, 0.42],
        prop1ScaleMult: 0.94,
        showProp2: false,
        textZone: { top: 1215, right: 46, maxWidth: 760, align: 'right', tilt: -2.4 },
        kickerPos: { top: 250, left: 46, transform: 'rotate(-2deg)' },
        decoration: 'editorial_ring_right',
        scrim: 'none'
      };

    // 7. Kid-Magnet Bright ARCADE POP: Giant joyful/excited head centered + flanking 3D props + chunky top headline!
    case 'arcade_pop_big_head':
      return {
        isStudioPop: true,
        camPos: [0, 1.62, 2.85],
        camTarget: [0, 1.62, 0],
        camFov: 40,
        heroPos: [0.0, -0.44, 0.22],
        heroRotY: 0.0,
        headRollZ: 0.05,
        heroScale: 1.02,
        mimic: fallbackMimic || 'crazy_excited',
        pose: 'cheer',
        prop1Pos: [-0.36, 1.44, 0.44],
        prop1ScaleMult: 0.72,
        prop2Pos: [0.36, 1.46, 0.40],
        prop2ScaleMult: 0.68,
        showProp2: true,
        textZone: { top: 238, left: 42, right: 42, maxWidth: 996, align: 'center', tilt: -1.6 },
        kickerPos: { top: 1550, left: '50%', transform: 'translateX(-50%) rotate(1.5deg)' },
        decoration: 'arcade_pop',
        scrim: 'none'
      };

    // 8. Real 3D World BREAKING TABLOID: Dramatic zoomed shoulder-up close-up + glowing prop left + slanted lower block headline!
    case 'breaking_tabloid_flash':
      return {
        isStudioPop: false,
        camPos: [0, 1.54, 3.05],
        camTarget: [0, 1.54, 0],
        camFov: 40,
        heroPos: [0.22, -0.32, 0.22],
        heroRotY: -0.22,
        headRollZ: 0.06,
        heroScale: 1.0,
        mimic: fallbackMimic || 'panicked_sweat',
        pose: 'shock',
        prop1Pos: [-0.32, 1.50, 0.44],
        prop1ScaleMult: 0.88,
        showProp2: false,
        textZone: { top: 1265, left: 46, maxWidth: 960, align: 'left', tilt: -2.2 },
        kickerPos: { top: 222, left: 46, transform: 'rotate(-2deg)' },
        decoration: 'focus_brackets',
        scrim: 'linear-gradient(180deg, rgba(2,6,23,0.38) 0%, rgba(2,6,23,0.0) 28%, rgba(2,6,23,0.14) 58%, rgba(2,6,23,0.90) 94%)'
      };

    // 9. Atmospheric 3D World SPOTLIGHT BEAM: Bright beam onto prop upper-right + tilted shocked peek bottom-left!
    case 'spotlight_beam_peek':
      return {
        isStudioPop: false,
        camPos: [0, 1.56, 3.0],
        camTarget: [0, 1.56, 0],
        camFov: 40,
        heroPos: [-0.28, -0.52, 0.26],
        heroRotY: 0.22,
        headRollZ: 0.11,
        heroScale: 1.02,
        mimic: fallbackMimic || 'mind_blown',
        pose: 'point_up',
        prop1Pos: [0.28, 1.72, 0.40],
        prop1ScaleMult: 0.96,
        showProp2: false,
        textZone: { top: 252, left: 48, maxWidth: 680, align: 'left', tilt: -1.8 },
        kickerPos: { top: 1545, right: 48, transform: 'rotate(2deg)' },
        decoration: 'spotlight_cone',
        scrim: 'linear-gradient(180deg, rgba(2,6,23,0.72) 0%, rgba(2,6,23,0.18) 34%, rgba(2,6,23,0.06) 66%, rgba(2,6,23,0.62) 100%)'
      };

    // 10. Real 3D World DUO DRAMA CLOSEUP: Zoomed shoulder-up pair (NO tiny legs!) + glowing key prop lower-center!
    case 'duo_drama_closeup':
      return {
        isStudioPop: false,
        camPos: [0, 1.50, 3.25],
        camTarget: [0, 1.50, 0],
        camFov: 40,
        heroPos: hasSecondaryChar ? [0.34, -0.24, 0.22] : [0.28, -0.32, 0.24],
        heroRotY: -0.22,
        headRollZ: -0.07,
        heroScale: hasSecondaryChar ? 0.94 : 1.02,
        secPos: [-0.34, -0.24, 0.14],
        secRotY: 0.24,
        secScale: 0.94,
        mimic: fallbackMimic || 'jaw_drop_shock',
        pose: 'shock',
        prop1Pos: hasSecondaryChar ? [0.0, 1.12, 0.56] : [-0.30, 1.48, 0.44],
        prop1ScaleMult: hasSecondaryChar ? 0.86 : 0.96,
        showProp2: false,
        textZone: { top: 240, left: 42, right: 42, maxWidth: 996, align: 'center', tilt: -1.2 },
        kickerPos: { top: 1540, left: '50%', transform: 'translateX(-50%) rotate(1.5deg)' },
        decoration: 'cinema_glow',
        scrim: 'linear-gradient(180deg, rgba(2,6,23,0.74) 0%, rgba(2,6,23,0.18) 32%, rgba(2,6,23,0.06) 68%, rgba(2,6,23,0.68) 100%)'
      };

    // 11. Studio-Pop BOTTOM LOOK-UP WOW: Giant stunned head at bottom looking UP at glowing floating object!
    case 'bottom_look_up_wow':
      return {
        isStudioPop: true,
        camPos: [0, 1.62, 2.90],
        camTarget: [0, 1.62, 0],
        camFov: 40,
        heroPos: [0.0, -0.78, 0.26],
        heroRotY: 0.0,
        headRollZ: 0.06,
        heroScale: 1.08,
        mimic: fallbackMimic || 'jaw_drop_shock',
        pose: 'gasp_cover_mouth',
        prop1Pos: [0.0, 1.82, 0.42],
        prop1ScaleMult: 1.18,
        showProp2: false,
        textZone: { top: 228, left: 42, right: 42, maxWidth: 996, align: 'center', tilt: 0 },
        kickerPos: { top: 1575, left: '50%', transform: 'translateX(-50%) rotate(-1.5deg)' },
        decoration: 'vertical_aura',
        scrim: 'none'
      };

    // 12. Studio-Pop COMIC SASH COLLAGE: Bold diagonal ribbon headline across mid-lower + giant face upper-right + ringed prop upper-left!
    case 'comic_sash_collage':
    default:
      return {
        isStudioPop: true,
        camPos: [0, 1.60, 2.85],
        camTarget: [0, 1.60, 0],
        camFov: 40,
        heroPos: [0.28, -0.18, 0.22],
        heroRotY: -0.24,
        headRollZ: 0.11,
        heroScale: 1.02,
        mimic: fallbackMimic || 'suspicious_rock',
        pose: 'explain',
        prop1Pos: [-0.30, 1.72, 0.42],
        prop1ScaleMult: 0.90,
        showProp2: false,
        comicSash: true,
        textZone: { top: 1205, left: 42, right: 42, maxWidth: 996, align: 'center', tilt: -3.2 },
        kickerPos: { top: 235, left: 48, transform: 'rotate(-2.5deg)' },
        decoration: 'comic_collage',
        scrim: 'none'
      };
  }
}

function renderBackdropDecoration(layoutId, pal, headline, behindGiantWord) {
  let bg = null;
  if (layoutId === 'split_vs_shock') {
    bg = (
      <>
        <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(155deg, ${pal.splitA} 0%, ${pal.bgB} 100%)` }} />
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: `linear-gradient(145deg, ${pal.splitB} 0%, ${pal.bgA} 100%)`,
            clipPath: 'polygon(0 62%, 100% 30%, 100% 100%, 0% 100%)'
          }}
        />
        <div
          style={{
            position: 'absolute',
            left: -160,
            top: 865,
            width: 1450,
            height: 22,
            backgroundColor: pal.accent,
            transform: 'rotate(-16deg)',
            boxShadow: `0 0 42px ${pal.accent}`
          }}
        />
      </>
    );
  } else if (layoutId === 'arcade_pop_big_head') {
    bg = (
      <>
        <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(circle at 50% 42%, ${pal.bgA} 0%, ${pal.bgB} 88%)` }} />
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundImage: 'radial-gradient(rgba(255,255,255,0.20) 5px, transparent 5px)',
            backgroundSize: '44px 44px',
            opacity: 0.62
          }}
        />
        <div style={{ position: 'absolute', left: 100, top: 620, width: 880, height: 880, borderRadius: '50%', background: `radial-gradient(circle, ${pal.accent}52 0%, transparent 65%)` }} />
        <svg viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0, width: 1080, height: 1920, pointerEvents: 'none' }}>
          <path d="M126 520 L144 568 L192 586 L144 604 L126 652 L108 604 L60 586 L108 568 Z" fill={pal.accent} />
          <path d="M944 548 L958 584 L994 598 L958 612 L944 648 L930 612 L894 598 L930 584 Z" fill="#FFFFFF" />
          <circle cx="910" cy="450" r="14" fill={pal.accent2} />
          <circle cx="164" cy="1465" r="18" fill={pal.accent} />
        </svg>
      </>
    );
  } else if (layoutId === 'side_edge_peek_right') {
    bg = (
      <>
        <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(155deg, ${pal.bgB} 0%, ${pal.bgA} 58%, ${pal.splitB} 100%)` }} />
        <div
          style={{
            position: 'absolute',
            right: 28,
            top: 470,
            width: 590,
            height: 590,
            borderRadius: '50%',
            background: `radial-gradient(circle, ${pal.accent}52 0%, ${pal.accent}18 58%, transparent 72%)`,
            border: `12px solid ${pal.accent}`,
            boxShadow: `0 0 70px ${pal.accent}88`
          }}
        />
      </>
    );
  } else if (layoutId === 'comic_sash_collage') {
    bg = (
      <>
        <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(135deg, ${pal.splitA} 0%, ${pal.bgA} 56%, ${pal.bgB} 100%)` }} />
        <div
          style={{
            position: 'absolute',
            left: 24,
            top: 410,
            width: 500,
            height: 500,
            borderRadius: '50%',
            background: `radial-gradient(circle, ${pal.accent}55 0%, transparent 68%)`,
            border: `10px dashed ${pal.accent}`
          }}
        />
        <svg viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0, width: 1080, height: 1920, opacity: 0.22 }}>
          <polygon points="1080,0 780,0 1080,380" fill={pal.accent} />
          <polygon points="0,1540 220,1920 0,1920" fill={pal.accent2} />
        </svg>
      </>
    );
  } else if (layoutId === 'bottom_look_up_wow') {
    bg = (
      <>
        <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(180deg, ${pal.bgB} 0%, ${pal.bgA} 48%, ${pal.bgB} 100%)` }} />
        <div style={{ position: 'absolute', left: 90, top: 430, width: 900, height: 760, borderRadius: '50%', background: `radial-gradient(circle, ${pal.accent}66 0%, ${pal.accent}20 50%, transparent 72%)` }} />
      </>
    );
  } else if (layoutId === 'giant_head_corner_peek') {
    bg = (
      <>
        <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(circle at 26% 52%, ${pal.bgA} 0%, ${pal.bgB} 78%)` }} />
        <div style={{ position: 'absolute', left: -80, top: 760, width: 640, height: 640, borderRadius: '50%', background: `radial-gradient(circle, ${pal.accent}44 0%, transparent 68%)` }} />
        <svg viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0, width: 1080, height: 1920, opacity: 0.2 }}>
          <polygon points="1080,0 820,0 1080,360" fill={pal.accent} />
          <polygon points="0,1620 260,1920 0,1920" fill={pal.accent2} />
        </svg>
      </>
    );
  } else if (layoutId === 'macro_face_left_word_right') {
    bg = (
      <>
        <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(125deg, ${pal.splitB} 0%, ${pal.bgA} 48%, ${pal.bgB} 100%)` }} />
        <div style={{ position: 'absolute', right: -100, top: 760, width: 680, height: 680, borderRadius: '50%', background: `radial-gradient(circle, ${pal.accent}52 0%, transparent 66%)` }} />
      </>
    );
  } else if (layoutId === 'magazine_behind_head') {
    const words = String(headline || 'WAIT?!').replace(/[?!.,]+/g, '').trim().split(/\s+/).filter(Boolean);
    const substantive = words.find((w) => w.replace(/[^A-Za-zÇĞİÖŞÜçğıöşü]/g, '').length >= 3) || words[0] || 'WOW';
    const bigWord = substantive.slice(0, 9).toUpperCase();
    bg = (
      <>
        <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(170deg, ${pal.bgA} 0%, ${pal.bgB} 84%)` }} />
        <div style={{ position: 'absolute', left: 40, top: 440, width: 1000, height: 800, borderRadius: '50%', background: `radial-gradient(circle, ${pal.accent}42 0%, transparent 68%)` }} />
        {behindGiantWord ? (
          <div
            style={{
              position: 'absolute',
              top: 320,
              left: 0,
              right: 0,
              textAlign: 'center',
              fontSize: bigWord.length <= 5 ? 245 : (bigWord.length <= 6 ? 215 : (bigWord.length <= 8 ? 172 : 148)),
              fontWeight: 900,
              lineHeight: 0.9,
              letterSpacing: '-0.04em',
              color: pal.accent,
              opacity: 0.95,
              textShadow: '0 18px 40px rgba(0,0,0,0.45)',
              transform: 'rotate(-2deg)',
              zIndex: 2
            }}
          >
            {bigWord}
          </div>
        ) : null}
      </>
    );
  }

  return bg;
}

function renderForegroundDecoration(decoration, pal) {
  if (decoration === 'neon_arrow_left') {
    return (
      <svg viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0, width: 1080, height: 1920, pointerEvents: 'none', zIndex: 12 }}>
        <path d="M 270 595 C 125 715, 118 855, 200 965" fill="none" stroke="#090D16" strokeWidth="32" strokeLinecap="round" />
        <path d="M 270 595 C 125 715, 118 855, 200 965" fill="none" stroke={pal.accent} strokeWidth="20" strokeLinecap="round" />
        <polygon points="246,1008 148,966 226,912" fill="#090D16" />
        <polygon points="236,998 162,964 224,922" fill={pal.accent} />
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
        <path d="M 60 390 L 60 314 L 136 314" fill="none" stroke={c} strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M 1020 390 L 1020 314 L 944 314" fill="none" stroke={c} strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M 60 1125 L 60 1201 L 136 1201" fill="none" stroke={c} strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M 1020 1125 L 1020 1201 L 944 1201" fill="none" stroke={c} strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  return null;
}

function pickHeadlineFontSize(text, layoutId) {
  const len = String(text || '').trim().length;
  const isWide = ['magazine_behind_head', 'giant_object_tiny_peek', 'arcade_pop_big_head', 'breaking_tabloid_flash', 'duo_drama_closeup', 'bottom_look_up_wow', 'comic_sash_collage'].includes(layoutId);
  if (len <= 11) return isWide ? 114 : 104;
  if (len <= 16) return isWide ? 102 : 92;
  if (len <= 22) return isWide ? 90 : 80;
  return isWide ? 78 : 70;
}

export const ProfileCover = (props) => {
  const p = Object.assign({}, DEFAULT_PROFILE_COVER_PROPS, props || {});
  const seedStr = `${p.topic || ''}|${p.headline || ''}|${p.badge || ''}|${p.kicker || ''}|${p.hero_motif || ''}`;
  const seedHash = hashString(seedStr);

  // Built-in deterministic self-diversity: even if legacy/minimal props arrive, NEVER clone the same cover!
  const layoutId = (p.layout_id && COVER_LAYOUT_IDS.includes(p.layout_id))
    ? p.layout_id
    : COVER_LAYOUT_IDS[seedHash % COVER_LAYOUT_IDS.length];

  const paletteId = (p.palette_id && COVER_PALETTES[p.palette_id])
    ? p.palette_id
    : PALETTE_KEYS[(seedHash >>> 4) % PALETTE_KEYS.length];

  const pal = (p.palette && p.palette.accent)
    ? Object.assign({}, COVER_PALETTES[paletteId], p.palette)
    : COVER_PALETTES[paletteId];

  const hostAccount = String(p.host_account || ACCOUNT_FALLBACK_LIST[(seedHash >>> 8) % ACCOUNT_FALLBACK_LIST.length]).trim().toUpperCase();
  const autoMimic = (p.cover_mimic && COVER_MIMIC_IDS.includes(p.cover_mimic))
    ? p.cover_mimic
    : COVER_MIMIC_IDS[(seedHash >>> 12) % COVER_MIMIC_IDS.length];

  const featuredProp = String(p.featured_prop || '').trim()
    || LEGACY_MOTIF_TO_PROP[String(p.hero_motif || '').trim()]
    || 'lightbulb_glow';
  const secondaryProp = String(p.secondary_prop || '').trim();
  const worldId = String(p.world_id || '').trim()
    || LEGACY_MOTIF_TO_WORLD[String(p.hero_motif || '').trim()]
    || 'modern_studio_3d';

  const kickerText = String(p.kicker || p.badge || '').trim();
  const headline = String(p.headline || (p.lang === 'tr' ? 'BUNU GÖRMELİSİN?!' : 'WAIT… REALLY?!')).trim();
  const words = headline.split(/\s+/).filter(Boolean);
  const rawHlIdx = Number(p.highlight_word_index);
  const hlIdx = (Number.isInteger(rawHlIdx) && rawHlIdx >= 0 && rawHlIdx < words.length)
    ? rawHlIdx
    : (words.length > 1 ? words.length - 1 : 0);

  const hasSecondaryChar = Boolean(p.secondary_character && typeof p.secondary_character === 'object');
  const cfg = getLayoutConfig(layoutId, hasSecondaryChar, autoMimic);
  const fontSize = pickHeadlineFontSize(headline, layoutId);

  const heroChar = p.hero_character && typeof p.hero_character === 'object'
    ? Object.assign({}, p.hero_character, p.hero_species ? { species: p.hero_species } : {})
    : (p.hero_species && p.hero_species !== 'human' ? { species: p.hero_species } : null);

  const phoneSpec = p.phone_spec && typeof p.phone_spec === 'object' ? p.phone_spec : null;
  const effectivePose = mapLegacyPose(p.hero_pose || cfg.pose);
  const effectiveSecPose = mapLegacyPose(p.secondary_pose || 'explain');

  return (
    <AbsoluteFill
      style={{
        overflow: 'hidden',
        backgroundColor: pal.bgB,
        fontFamily: "'Segoe UI', 'Montserrat', 'Trebuchet MS', Arial, sans-serif"
      }}
    >
      {/* Layer 1: Vibrant Studio-Pop backdrop + optional BEHIND-HEAD giant word */}
      {cfg.isStudioPop ? renderBackdropDecoration(layoutId, pal, headline, Boolean(cfg.behindGiantWord)) : null}

      {/* Layer 2: Live 3D Close-Up Giant-Head Scene */}
      <div style={{ position: 'absolute', inset: 0, zIndex: 4 }}>
        <ThreeCanvas
          width={1080}
          height={1920}
          dpr={1}
          shadows={!cfg.isStudioPop}
          camera={{ fov: cfg.camFov, near: 0.1, far: 60, position: cfg.camPos }}
          gl={{
            antialias: true,
            alpha: cfg.isStudioPop,
            preserveDrawingBuffer: true,
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: cfg.isStudioPop ? 1.18 : 1.12
          }}
        >
          <CoverCamera position={cfg.camPos} target={cfg.camTarget} fov={cfg.camFov} />

          {/* Studio Poster Lighting: crisp face key, bright rim pop, soft cool fill */}
          <ambientLight intensity={cfg.isStudioPop ? 0.94 : 0.74} color="#FFFFFF" />
          <directionalLight position={[2.4, 3.6, 4.8]} intensity={2.35} color="#FFFBEB" castShadow={!cfg.isStudioPop} />
          <directionalLight position={[-3.0, 2.2, 2.2]} intensity={1.25} color="#E0F2FE" />
          <directionalLight position={[0.4, 2.8, -2.5]} intensity={2.6} color={pal.rim} />
          <pointLight position={[cfg.prop1Pos[0], cfg.prop1Pos[1] + 0.35, cfg.prop1Pos[2] + 1.1]} intensity={2.2} distance={6} color={pal.accent} />

          {!cfg.isStudioPop ? (
            <World3DEnvironment
              worldId={worldId}
              boardSpec={null}
              vfx="none"
              skyMood={p.sky_mood || 'golden_sunset'}
              customEnv={p.custom_env || null}
              frame={12}
              fps={30}
            />
          ) : null}

          {/* Optional Secondary Cast Character (for Duo Drama Close-up!) */}
          {(hasSecondaryChar && cfg.secPos) ? (
            <StylizedCharacter3D
              accountKey={hostAccount}
              isHost={false}
              character={p.secondary_character}
              position={cfg.secPos}
              rotationY={cfg.secRotY || 0.22}
              headRollZ={0.07}
              scale={cfg.secScale || 0.94}
              frame={12}
              fps={30}
              durationFrames={90}
              pose={effectiveSecPose}
              expression={p.secondary_emotion || 'confident'}
              coverMimic="sly_secret"
              talking={false}
              walk={false}
            />
          ) : null}

          {/* Giant Expressive Protagonist Head & Shoulders */}
          <StylizedCharacter3D
            accountKey={hostAccount}
            isHost={p.hero_is_host !== false}
            character={heroChar}
            position={cfg.heroPos}
            rotationY={cfg.heroRotY}
            headRollZ={cfg.headRollZ || 0}
            scale={cfg.heroScale}
            frame={12}
            fps={30}
            durationFrames={90}
            pose={effectivePose}
            expression={p.hero_emotion || 'shocked'}
            coverMimic={cfg.mimic}
            talking={false}
            walk={false}
            species={p.hero_species || (heroChar && heroChar.species) || 'human'}
          />

          {/* Primary Scenario 3D Prop */}
          {featuredProp ? (
            <HeroProp3D
              propId={featuredProp}
              position={cfg.prop1Pos}
              rotationY={propRotationForCover(featuredProp, -0.32)}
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
              scale={coverPropScale(featuredProp, cfg.prop1ScaleMult)}
              frame={12}
              fps={30}
              durationFrames={90}
            />
          ) : null}

          {/* Optional Secondary Scenario 3D Prop (flanking arcade pop) */}
          {(cfg.showProp2 && secondaryProp && secondaryProp !== featuredProp && cfg.prop2Pos) ? (
            <HeroProp3D
              propId={secondaryProp}
              position={cfg.prop2Pos}
              rotationY={propRotationForCover(secondaryProp, 0.34)}
              placement="floating"
              renderStyle="solid"
              appearAtPct={0}
              triggerAtPct={0}
              accentColor={pal.accent2}
              scale={coverPropScale(secondaryProp, cfg.prop2ScaleMult)}
              frame={12}
              fps={30}
              durationFrames={90}
            />
          ) : null}
        </ThreeCanvas>
      </div>

      {/* Layer 3: Targeted soft scrim on 3D-world layouts */}
      {cfg.scrim && cfg.scrim !== 'none' ? (
        <div style={{ position: 'absolute', inset: 0, background: cfg.scrim, pointerEvents: 'none', zIndex: 7 }} />
      ) : null}

      {/* Layer 4: Minimal high-impact visual cue (curved arrow, spotlight cone, focus corners) */}
      {renderForegroundDecoration(cfg.decoration, pal)}

      {/* Optional Comic Sash Ribbon behind headline on collage layout */}
      {cfg.comicSash ? (
        <div
          style={{
            position: 'absolute',
            left: -80,
            right: -80,
            top: cfg.textZone.top - 26,
            height: fontSize * 2.55,
            backgroundColor: pal.accent,
            borderTop: '10px solid #090D16',
            borderBottom: '10px solid #090D16',
            transform: 'rotate(-3.2deg)',
            boxShadow: '0 22px 44px rgba(0,0,0,0.52)',
            zIndex: 18
          }}
        />
      ) : null}

      {/* Layer 5: Optional crisp tiny kicker pill */}
      {kickerText ? (
        <div
          style={{
            position: 'absolute',
            zIndex: 24,
            padding: '10px 26px',
            borderRadius: 999,
            backgroundColor: pal.badgeBg,
            color: pal.badgeInk,
            fontSize: 30,
            fontWeight: 900,
            letterSpacing: '0.07em',
            textTransform: 'uppercase',
            border: '4px solid #090D16',
            boxShadow: '0 8px 0 rgba(9, 13, 22, 0.88)',
            whiteSpace: 'nowrap',
            ...cfg.kickerPos
          }}
        >
          {kickerText.slice(0, 20)}
        </div>
      ) : null}

      {/* Layer 6: Ultra-Legible Variable-Position Click-Magnet Headline */}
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
          const onSash = Boolean(cfg.comicSash);
          const isBlock = !onSash && isHl && (layoutId === 'breaking_tabloid_flash' || layoutId === 'side_edge_peek_right');
          return (
            <span
              key={`${word}-${idx}`}
              style={{
                display: 'inline-block',
                fontSize,
                lineHeight: 0.98,
                fontWeight: 900,
                letterSpacing: '-0.02em',
                color: onSash
                  ? (isHl ? '#FFFFFF' : '#090D16')
                  : (isBlock ? pal.ink : (isHl ? pal.headlineB : pal.headlineA)),
                backgroundColor: onSash
                  ? (isHl ? '#090D16' : 'transparent')
                  : (isBlock ? pal.accent : 'transparent'),
                padding: (isBlock || (onSash && isHl)) ? '6px 22px 10px' : '0 4px',
                borderRadius: (isBlock || (onSash && isHl)) ? 18 : 0,
                border: isBlock ? '5px solid #090D16' : 'none',
                WebkitTextStroke: (onSash || isBlock) ? '0px transparent' : '9px #090D16',
                paintOrder: 'stroke fill',
                textShadow: (onSash && !isHl)
                  ? '0 4px 0 rgba(255,255,255,0.45)'
                  : (isBlock
                    ? '0 10px 0 rgba(9, 13, 22, 0.90)'
                    : '0 12px 0 rgba(9, 13, 22, 0.94), 0 18px 34px rgba(0, 0, 0, 0.55)'),
                transform: isHl && !isBlock && !onSash ? 'scale(1.07) rotate(-1.5deg)' : undefined
              }}
            >
              {word}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

export const ViralCover3D = ProfileCover;
