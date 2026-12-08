import React from 'react';
import { interpolate } from 'remotion';

const INK = '#4A3B32';
const SW = 4.2;

/**
 * Handheld props drawn in the character's hand coordinate frame (0,0 = palm center).
 */
const HandheldProp = ({ prop, t = 0 }) => {
  if (!prop || prop === 'none') return null;

  if (prop === 'steel_sword') {
    return (
      <g transform="translate(0, 0) rotate(138)">
        {/* Pommel & grip */}
        <circle cx="0" cy="24" r="8" fill="#D99B52" stroke={INK} strokeWidth={SW} />
        <rect x="-5" y="0" width="10" height="22" rx="4" fill="#8C563B" stroke={INK} strokeWidth={SW} />
        {/* Crossguard */}
        <rect x="-24" y="-6" width="48" height="10" rx="5" fill="#D99B52" stroke={INK} strokeWidth={SW} />
        {/* Steel blade */}
        <path
          d="M -9 -6 L -7 -126 L 0 -148 L 7 -126 L 9 -6 Z"
          fill="#CBD5E1"
          stroke={INK}
          strokeWidth={SW}
          strokeLinejoin="round"
        />
        <line x1="0" y1="-12" x2="0" y2="-122" stroke="#94A3B8" strokeWidth="3" strokeLinecap="round" />
      </g>
    );
  }

  if (prop === 'trowel_brush') {
    const brushWiggle = Math.sin(t * 9) * 8;
    return (
      <g transform={`translate(4, 2) rotate(${22 + brushWiggle})`}>
        {/* Wooden brush handle */}
        <rect x="-6" y="-44" width="12" height="54" rx="6" fill="#C68B59" stroke={INK} strokeWidth={SW} />
        {/* Metal ferrule */}
        <rect x="-9" y="8" width="18" height="10" rx="2" fill="#94A3B8" stroke={INK} strokeWidth={SW} />
        {/* Soft bristles */}
        <path d="M -11 18 L -16 42 L 16 42 L 11 18 Z" fill="#EFE2BA" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
        <line x1="-5" y1="24" x2="-7" y2="39" stroke={INK} strokeWidth="2.4" opacity="0.55" />
        <line x1="3" y1="24" x2="4" y2="39" stroke={INK} strokeWidth="2.4" opacity="0.55" />
      </g>
    );
  }

  if (prop === 'magnifying_glass') {
    return (
      <g transform="translate(8, -14) rotate(-25)">
        <rect x="-5" y="16" width="10" height="40" rx="5" fill="#9C6644" stroke={INK} strokeWidth={SW} />
        <circle cx="0" cy="-12" r="28" fill="#E0F2FE" fillOpacity="0.68" stroke="#D99B52" strokeWidth="8" />
        <circle cx="0" cy="-12" r="28" fill="none" stroke={INK} strokeWidth={SW} />
        <path d="M -14 -24 A 18 18 0 0 1 8 -26" fill="none" stroke="#FFFFFF" strokeWidth="4.5" strokeLinecap="round" opacity="0.85" />
      </g>
    );
  }

  if (prop === 'drafting_pencil') {
    return (
      <g transform="translate(4, -2) rotate(-32)">
        <rect x="-4.5" y="-56" width="9" height="58" rx="2" fill="#F2C14E" stroke={INK} strokeWidth={SW} />
        <polygon points="-4.5,-56 4.5,-56 0,-70" fill="#F3D8B6" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
        <polygon points="-1.8,-64 1.8,-64 0,-70" fill={INK} />
        <rect x="-4.5" y="2" width="9" height="9" rx="2" fill="#E07A5F" stroke={INK} strokeWidth={SW} />
      </g>
    );
  }

  if (prop === 'horned_prop_helmet') {
    return (
      <g transform="translate(8, -14) scale(0.86)">
        {/* Left & Right ivory bull horns */}
        <path d="M -30 -8 C -58 -16, -68 -48, -50 -70 C -44 -50, -34 -34, -22 -24 Z" fill="#F4E7CE" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
        <path d="M 30 -8 C 58 -16, 68 -48, 50 -70 C 44 -50, 34 -34, 22 -24 Z" fill="#F4E7CE" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
        {/* Steel dome */}
        <path d="M -34 10 A 34 34 0 0 1 34 10 Z" fill="#7D8C9E" stroke={INK} strokeWidth={SW} />
        <rect x="-36" y="4" width="72" height="10" rx="4" fill="#D99B52" stroke={INK} strokeWidth={SW} />
      </g>
    );
  }

  if (prop === 'open_book') {
    return (
      <g transform="translate(10, -4) rotate(-8)">
        <path d="M -42 -12 Q -20 -20 0 -10 L 0 26 Q -20 18 -42 24 Z" fill="#FDF6E3" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
        <path d="M 42 -12 Q 20 -20 0 -10 L 0 26 Q 20 18 42 24 Z" fill="#F8EBD0" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
        <line x1="-32" y1="-2" x2="-10" y2="1" stroke={INK} strokeWidth="2.4" opacity="0.5" />
        <line x1="-32" y1="8" x2="-10" y2="11" stroke={INK} strokeWidth="2.4" opacity="0.5" />
        <line x1="10" y1="1" x2="32" y2="-2" stroke={INK} strokeWidth="2.4" opacity="0.5" />
        <line x1="10" y1="11" x2="32" y2="8" stroke={INK} strokeWidth="2.4" opacity="0.5" />
      </g>
    );
  }

  if (prop === 'lantern') {
    const glow = 0.65 + Math.sin(t * 7) * 0.15;
    return (
      <g transform="translate(0, 26)">
        <circle cx="0" cy="14" r="36" fill="#FDE68A" opacity={glow * 0.45} />
        <path d="M -12 -6 L 12 -6 L 16 28 L -16 28 Z" fill="#FEF08A" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
        <rect x="-15" y="-12" width="30" height="8" rx="3" fill="#5C4D42" stroke={INK} strokeWidth={SW} />
        <rect x="-18" y="26" width="36" height="8" rx="3" fill="#5C4D42" stroke={INK} strokeWidth={SW} />
        <path d="M -8 -12 A 8 10 0 0 1 8 -12" fill="none" stroke={INK} strokeWidth={SW} />
      </g>
    );
  }

  return null;
};

/**
 * Headgear layered cleanly onto the puppet's circular head (r=44, center at 0,0).
 */
const PuppetHeadgear = ({ headgear, accent = '#D99B52', helmetTilt = 0 }) => {
  if (!headgear || headgear === 'none') return null;

  if (headgear === 'horned_helmet') {
    return (
      <g transform={`rotate(${helmetTilt.toFixed(1)})`}>
        {/* Back/left horn */}
        <path
          d="M -30 -18 C -72 -28, -86 -72, -62 -102 C -54 -74, -40 -52, -20 -38 Z"
          fill="#F4E7CE"
          stroke={INK}
          strokeWidth={SW}
          strokeLinejoin="round"
        />
        {/* Front/right horn */}
        <path
          d="M 28 -18 C 70 -28, 86 -72, 62 -102 C 54 -74, 40 -52, 20 -38 Z"
          fill="#F4E7CE"
          stroke={INK}
          strokeWidth={SW}
          strokeLinejoin="round"
        />
        {/* Dome */}
        <path
          d="M -46 -4 A 46 46 0 0 1 46 -4 Z"
          fill="#7D8C9E"
          stroke={INK}
          strokeWidth={SW}
          strokeLinejoin="round"
        />
        {/* Center ridge & brow band */}
        <path d="M -6 -49 L 6 -49 L 8 -4 L -8 -4 Z" fill="#D99B52" stroke={INK} strokeWidth="3.2" />
        <rect x="-48" y="-11" width="96" height="13" rx="5" fill="#D99B52" stroke={INK} strokeWidth={SW} />
        <circle cx="-26" cy="-4.5" r="3" fill={INK} />
        <circle cx="0" cy="-4.5" r="3" fill={INK} />
        <circle cx="26" cy="-4.5" r="3" fill={INK} />
      </g>
    );
  }

  if (headgear === 'iron_cap') {
    return (
      <g transform={`rotate(${helmetTilt.toFixed(1)})`}>
        {/* Smooth rounded Gjermundbu iron dome — ZERO horns! */}
        <path
          d="M -46 -4 A 46 45 0 0 1 46 -4 Z"
          fill="#768597"
          stroke={INK}
          strokeWidth={SW}
          strokeLinejoin="round"
        />
        {/* Gleaming curved highlight showing smooth deflection surface */}
        <path
          d="M -26 -30 A 30 28 0 0 1 18 -32"
          fill="none"
          stroke="#E2E8F0"
          strokeWidth="5"
          strokeLinecap="round"
          opacity="0.72"
        />
        {/* Riveted bronze brow band + nasal guard */}
        <rect x="-48" y="-11" width="96" height="12" rx="5" fill="#C68B59" stroke={INK} strokeWidth={SW} />
        <path d="M 16 1 L 26 1 L 24 22 L 18 22 Z" fill="#94A3B8" stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />
        {/* Subtle chainmail back flap */}
        <path d="M -44 1 L -48 34 L -24 30 L -24 1 Z" fill="#64748B" stroke={INK} strokeWidth="3.4" strokeLinejoin="round" />
      </g>
    );
  }

  if (headgear === 'top_hat_1876') {
    return (
      <g transform="translate(0, -14)">
        <rect x="-54" y="-10" width="108" height="11" rx="5" fill="#3B3542" stroke={INK} strokeWidth={SW} />
        <path d="M -36 -10 L -40 -66 L 40 -66 L 36 -10 Z" fill="#4C4456" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
        <rect x="-37" y="-24" width="74" height="13" fill="#B84A39" stroke={INK} strokeWidth="3.2" />
      </g>
    );
  }

  if (headgear === 'beret_artist') {
    return (
      <g transform="translate(-4, -18) rotate(-8)">
        <path
          d="M -46 6 C -54 -22, -20 -40, 14 -34 C 46 -28, 52 -6, 40 8 Z"
          fill={accent || '#B84A39'}
          stroke={INK}
          strokeWidth={SW}
          strokeLinejoin="round"
        />
        <line x1="2" y1="-34" x2="6" y2="-45" stroke={INK} strokeWidth={SW} strokeLinecap="round" />
      </g>
    );
  }

  if (headgear === 'archaeologist_hat') {
    return (
      <g transform="translate(0, -14)">
        <ellipse cx="0" cy="-4" rx="64" ry="12" fill="#C9A87C" stroke={INK} strokeWidth={SW} />
        <path d="M -38 -6 C -36 -40, 36 -40, 38 -6 Z" fill="#D9BC91" stroke={INK} strokeWidth={SW} />
        <rect x="-37" y="-15" width="74" height="9" rx="3" fill="#7D5A44" stroke={INK} strokeWidth="3" />
      </g>
    );
  }

  if (headgear === 'sailor_beanie_pompom') {
    return (
      <g transform="translate(0, -10)">
        <circle cx="0" cy="-44" r="15" fill="#F8F1E5" stroke={INK} strokeWidth={SW} />
        <path d="M -45 -2 A 45 40 0 0 1 45 -2 Z" fill="#46698C" stroke={INK} strokeWidth={SW} />
        <rect x="-48" y="-10" width="96" height="16" rx="7" fill="#35516E" stroke={INK} strokeWidth={SW} />
      </g>
    );
  }

  return null;
};

/**
 * 2D Eklemli Kukla Karakteri (instagram_DgpwqPNuc3i.mp4 düz-vektör estetiğinde).
 * (x, y) noktası karakterin AYAK TABANI MERKEZİDİR — böylece tüm karakterler zemin çizgisine tam oturur!
 */
export const PuppetCharacter = ({
  x = 540,
  y = 1480,
  scale = 1.0,
  facing = 1, // 1 = right, -1 = left
  frame = 0,
  fps = 30,
  role = 'viking', // viking | rival | archaeologist | designer_1876 | modern_viewer
  outfitColor = '#8BA5B5',
  accentColor = '#C68B59',
  skinColor = '#F3D4BA',
  headgear = 'none',
  beard = 'none', // none | viking_beard | white_beard | mustache | short_hair
  expression = 'neutral', // neutral | happy | proud | angry | shocked | worried | eureka
  action = 'idle', // idle | walk | proud_pose | grab_forward | recoil_panic | sword_swing | deflect_brace | dig_brush | sketch_easel | present_ta_da | cover_mouth_shock | read_book
  prop = 'none',
  paleFace = false,
  helmetTilt = 0,
  emote = 'none', // none | anger | shock_lines | eureka_bulb | myth_x | sparkle
  showShadow = true
}) => {
  const t = frame / fps;
  const breath = Math.sin(t * 2.5) * 2.2;
  const isWalking = action === 'walk';
  const walkPhase = t * 7.5;
  const walkBob = isWalking ? Math.abs(Math.sin(walkPhase)) * -10 : 0;
  const footSwing = isWalking ? Math.sin(walkPhase) * 18 : 0;

  // Body lean & head tilt per action
  let bodyLean = 0;
  let headTilt = Math.sin(t * 1.8) * 1.5;
  if (action === 'recoil_panic') {
    bodyLean = -11 + Math.sin(t * 18) * 2.5;
    headTilt = -12;
  } else if (action === 'grab_forward' || action === 'dig_brush') {
    bodyLean = 12;
    headTilt = 8;
  } else if (action === 'proud_pose') {
    bodyLean = -4;
    headTilt = -5;
  } else if (action === 'sword_swing') {
    bodyLean = 6 + Math.sin(t * 6.5) * 5;
  }

  // Articulated arm kinematics (shoulder at (6, -242))
  let shoulderDeg = 18;
  let elbowDeg = -18;
  if (action === 'walk') {
    shoulderDeg = Math.sin(walkPhase) * 24;
    elbowDeg = -16;
  } else if (action === 'proud_pose') {
    shoulderDeg = 28;
    elbowDeg = -85;
  } else if (action === 'grab_forward') {
    shoulderDeg = -130 + Math.sin(t * 7) * 5;
    elbowDeg = 18;
  } else if (action === 'recoil_panic') {
    shoulderDeg = -122 + Math.sin(t * 16) * 8;
    elbowDeg = -34;
  } else if (action === 'sword_swing') {
    // Rhythmic overhead slash & glancing bounce off smooth helmet dome!
    const cycle = (t * 1.15) % 1;
    const slash = cycle < 0.45
      ? interpolate(cycle, [0, 0.45], [-162, -112])
      : interpolate(cycle, [0.45, 0.72, 1], [-112, -152, -162]);
    shoulderDeg = slash;
    elbowDeg = 12;
  } else if (action === 'deflect_brace') {
    shoulderDeg = -32;
    elbowDeg = -72;
  } else if (action === 'dig_brush') {
    shoulderDeg = -38 + Math.sin(t * 7.5) * 14;
    elbowDeg = -28 + Math.cos(t * 7.5) * 10;
  } else if (action === 'sketch_easel') {
    shoulderDeg = -64 + Math.sin(t * 8.5) * 10;
    elbowDeg = -34 + Math.cos(t * 8.5) * 12;
  } else if (action === 'present_ta_da') {
    shoulderDeg = -88 + Math.sin(t * 3.5) * 6;
    elbowDeg = -22;
  } else if (action === 'cover_mouth_shock') {
    shoulderDeg = -58;
    elbowDeg = -108;
  } else if (action === 'read_book') {
    shoulderDeg = -36;
    elbowDeg = -56;
  } else {
    shoulderDeg = 12 + Math.sin(t * 2.1) * 4;
    elbowDeg = -24;
  }

  const faceFill = paleFace ? '#F4F3F6' : skinColor;
  const effectiveHelmetTilt = action === 'recoil_panic' ? (helmetTilt || -18) : helmetTilt;

  return (
    <g transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)}) scale(${(facing * scale).toFixed(3)}, ${scale.toFixed(3)})`}>
      {/* Soft grounded floor shadow */}
      {showShadow && (
        <ellipse cx="0" cy="4" rx="68" ry="13" fill="#4A3B32" opacity="0.14" />
      )}

      {/* Animated puppet body container */}
      <g transform={`translate(0, ${(walkBob + breath * 0.4).toFixed(1)}) rotate(${bodyLean.toFixed(1)}, 0, -24)`}>
        {/* Back/left & front/right rounded feet */}
        <ellipse cx={(-20 - footSwing * 0.6).toFixed(1)} cy="-8" rx="22" ry="10" fill="#7D5A44" stroke={INK} strokeWidth={SW} />
        <ellipse cx={(20 + footSwing * 0.6).toFixed(1)} cy="-8" rx="22" ry="10" fill="#6B4A35" stroke={INK} strokeWidth={SW} />

        {/* Optional cloak/cape behind Viking or 1876 designer */}
        {(role === 'viking' || role === 'rival') && (
          <path
            d="M -38 -256 L -74 -34 L -18 -26 L -12 -240 Z"
            fill={role === 'rival' ? '#8E4A49' : '#A05246'}
            stroke={INK}
            strokeWidth={SW}
            strokeLinejoin="round"
          />
        )}

        {/* Main clean A-frame geometric tunic / robe / coat torso (exact reference video silhouette!) */}
        <path
          d="M -38 -264 L 38 -264 L 64 -14 L -64 -14 Z"
          fill={outfitColor}
          stroke={INK}
          strokeWidth={SW}
          strokeLinejoin="round"
        />

        {/* Role-specific outfit details */}
        {(role === 'viking' || role === 'rival') && (
          <>
            {/* Fur shoulder collar */}
            <path
              d="M -44 -264 Q -22 -246 0 -252 Q 22 -246 44 -264 L 46 -244 Q 0 -228 -46 -244 Z"
              fill="#D6C4AD"
              stroke={INK}
              strokeWidth="3.6"
              strokeLinejoin="round"
            />
            {/* Crossed leather chest strap */}
            <path d="M -34 -244 L 44 -144 L 30 -138 L -42 -232 Z" fill="#8C563B" stroke={INK} strokeWidth="3.2" />
            {/* Wide studded belt */}
            <rect x="-50" y="-154" width="100" height="22" rx="4" fill="#7D4E38" stroke={INK} strokeWidth={SW} />
            <rect x="-12" y="-156" width="24" height="26" rx="4" fill="#D99B52" stroke={INK} strokeWidth="3.4" />
          </>
        )}

        {role === 'archaeologist' && (
          <>
            {/* Khaki utility vest + pocket + satchel strap */}
            <path d="M -38 -264 L 38 -264 L 48 -134 L -48 -134 Z" fill="#C9AE82" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
            <rect x="8" y="-212" width="26" height="24" rx="4" fill="#B59668" stroke={INK} strokeWidth="3.2" />
            <rect x="-50" y="-144" width="100" height="16" rx="3" fill="#7D5A44" stroke={INK} strokeWidth={SW} />
          </>
        )}

        {role === 'designer_1876' && (
          <>
            {/* 1876 Victorian vest + bow tie + buttons */}
            <polygon points="-24,-262 24,-262 12,-142 -12,-142" fill="#EFE4D2" stroke={INK} strokeWidth="3.2" />
            <polygon points="-14,-256 0,-249 -14,-242" fill="#B84A39" stroke={INK} strokeWidth="2.8" />
            <polygon points="14,-256 0,-249 14,-242" fill="#B84A39" stroke={INK} strokeWidth="2.8" />
            <circle cx="0" cy="-215" r="3.5" fill={INK} />
            <circle cx="0" cy="-190" r="3.5" fill={INK} />
            <circle cx="0" cy="-165" r="3.5" fill={INK} />
            <rect x="-48" y="-146" width="96" height="14" rx="3" fill="#5C4D42" stroke={INK} strokeWidth="3.4" />
          </>
        )}

        {role === 'modern_viewer' && (
          <>
            {/* Clean modern cozy sweater collar + waistband */}
            <path d="M -22 -264 Q 0 -248 22 -264" fill="none" stroke="#F8F1E5" strokeWidth="8" strokeLinecap="round" />
            <rect x="-52" y="-146" width="104" height="16" rx="4" fill={accentColor} stroke={INK} strokeWidth="3.4" />
          </>
        )}

        {/* HEAD GROUP locked cleanly onto top of torso at (0, -308) */}
        <g transform={`translate(0, ${(-308 + breath * 0.6).toFixed(1)}) rotate(${headTilt.toFixed(1)})`}>
          {/* Base circular head */}
          <circle cx="0" cy="0" r="44" fill={faceFill} stroke={INK} strokeWidth={SW} />

          {/* Short hair (back/top) if no full helmet */}
          {beard === 'short_hair' && (
            <path
              d="M -44 -6 A 44 44 0 0 1 36 -26 C 14 -16, -12 -18, -32 -2 C -38 8, -42 12, -44 -6 Z"
              fill="#6B4E3D"
              stroke={INK}
              strokeWidth="3.6"
              strokeLinejoin="round"
            />
          )}

          {/* Facial hair */}
          {beard === 'viking_beard' && (
            <path
              d="M -22 14 C -24 44, -6 66, 12 64 C 28 62, 42 42, 40 16 C 28 24, 6 24, -22 14 Z"
              fill={role === 'rival' ? '#6D4C41' : '#C68544'}
              stroke={INK}
              strokeWidth={SW}
              strokeLinejoin="round"
            />
          )}
          {beard === 'white_beard' && (
            <path
              d="M -18 14 C -18 42, 4 58, 20 56 C 34 54, 42 36, 38 14 C 24 22, 4 22, -18 14 Z"
              fill="#F3EFE8"
              stroke={INK}
              strokeWidth={SW}
              strokeLinejoin="round"
            />
          )}
          {beard === 'mustache' && (
            <path
              d="M 4 12 C 14 4, 28 6, 38 14 C 28 18, 16 18, 4 12 Z"
              fill="#5A4236"
              stroke={INK}
              strokeWidth="3.2"
              strokeLinejoin="round"
            />
          )}

          {/* Nose bump on right profile (subtle & charming like reference video!) */}
          <path d="M 42 -4 Q 51 2 42 8" fill={faceFill} stroke={INK} strokeWidth="3.6" strokeLinecap="round" />

          {/* SWAPPABLE FACIAL EXPRESSIONS */}
          {expression === 'happy' && (
            <>
              <path d="M 10 -10 Q 19 -19 28 -10" fill="none" stroke={INK} strokeWidth="3.8" strokeLinecap="round" />
              <path d="M 10 12 Q 20 20 30 11" fill="none" stroke={INK} strokeWidth="3.6" strokeLinecap="round" />
            </>
          )}
          {expression === 'neutral' && (
            <>
              <circle cx="20" cy="-10" r="4.5" fill={INK} />
              <path d="M 12 13 Q 20 16 28 13" fill="none" stroke={INK} strokeWidth="3.4" strokeLinecap="round" />
            </>
          )}
          {expression === 'proud' && (
            <>
              <path d="M 10 -20 Q 20 -25 30 -19" fill="none" stroke={INK} strokeWidth="3.4" strokeLinecap="round" />
              <circle cx="20" cy="-10" r="4.5" fill={INK} />
              <path d="M 10 12 Q 22 20 32 10" fill="none" stroke={INK} strokeWidth="3.6" strokeLinecap="round" />
            </>
          )}
          {expression === 'angry' && (
            <>
              <line x1="8" y1="-22" x2="32" y2="-14" stroke={INK} strokeWidth="4.2" strokeLinecap="round" />
              <circle cx="20" cy="-8" r="4.8" fill={INK} />
              <path d="M 10 16 Q 20 10 30 16" fill="none" stroke={INK} strokeWidth="3.6" strokeLinecap="round" />
            </>
          )}
          {expression === 'shocked' && (
            <>
              <circle cx="20" cy="-10" r="10" fill="#FFFFFF" stroke={INK} strokeWidth="3.4" />
              <circle cx="22" cy="-10" r="3.8" fill={INK} />
              <path d="M 10 -25 Q 20 -31 30 -24" fill="none" stroke={INK} strokeWidth="3.2" strokeLinecap="round" />
              <ellipse cx="22" cy="14" rx="7" ry="9" fill="#5A3D31" stroke={INK} strokeWidth="3.2" />
            </>
          )}
          {expression === 'worried' && (
            <>
              <line x1="10" y1="-17" x2="28" y2="-23" stroke={INK} strokeWidth="3.6" strokeLinecap="round" />
              <circle cx="20" cy="-9" r="4.4" fill={INK} />
              <path d="M 12 16 Q 20 11 28 16" fill="none" stroke={INK} strokeWidth="3.4" strokeLinecap="round" />
            </>
          )}
          {expression === 'eureka' && (
            <>
              <circle cx="20" cy="-10" r="6" fill={INK} />
              <circle cx="22" cy="-12" r="2" fill="#FFFFFF" />
              <path d="M 8 10 Q 20 24 32 10 Z" fill="#FFFFFF" stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />
            </>
          )}

          {/* Headgear layered cleanly on top */}
          <PuppetHeadgear headgear={headgear} accent={accentColor} helmetTilt={effectiveHelmetTilt} />
        </g>

        {/* ARTICULATED 2-SEGMENT ARM (Shoulder -> Upper Arm -> Elbow -> Forearm -> Round Hand + Prop) */}
        <g transform={`translate(4, -236) rotate(${shoulderDeg.toFixed(1)})`}>
          {/* Upper arm capsule */}
          <rect x="-12" y="-10" width="24" height="84" rx="12" fill={outfitColor} stroke={INK} strokeWidth={SW} />
          {/* Elbow joint */}
          <g transform={`translate(0, 68) rotate(${elbowDeg.toFixed(1)})`}>
            {/* Forearm capsule */}
            <rect x="-11" y="-8" width="22" height="76" rx="11" fill={skinColor} stroke={INK} strokeWidth={SW} />
            {/* Hand + handheld prop */}
            <g transform="translate(0, 66)">
              <HandheldProp prop={prop} t={t} />
              <circle cx="0" cy="0" r="13" fill={skinColor} stroke={INK} strokeWidth={SW} />
            </g>
          </g>
        </g>
      </g>

      {/* EXPRESSIVE COMIC EMOTES FLOATING CLEANLY ABOVE HEAD */}
      {emote === 'anger' && (
        <g transform={`translate(${facing > 0 ? -42 : 42}, -395) scale(${(0.92 + Math.sin(t * 14) * 0.1).toFixed(3)})`}>
          <path d="M -18 -4 Q -6 -4 -6 -18 M 18 -4 Q 6 -4 6 -18 M -18 4 Q -6 4 -6 18 M 18 4 Q 6 4 6 18" fill="none" stroke="#D9534F" strokeWidth="5.5" strokeLinecap="round" />
        </g>
      )}
      {emote === 'shock_lines' && (
        <g transform={`translate(0, -405) scale(${(0.94 + Math.sin(t * 16) * 0.1).toFixed(3)})`}>
          <line x1="-44" y1="8" x2="-60" y2="-12" stroke="#D9534F" strokeWidth="6" strokeLinecap="round" />
          <line x1="0" y1="-6" x2="0" y2="-32" stroke="#D9534F" strokeWidth="6" strokeLinecap="round" />
          <line x1="44" y1="8" x2="60" y2="-12" stroke="#D9534F" strokeWidth="6" strokeLinecap="round" />
        </g>
      )}
      {emote === 'eureka_bulb' && (
        <g transform={`translate(0, -425) scale(${(0.95 + Math.sin(t * 8) * 0.08).toFixed(3)})`}>
          <circle cx="0" cy="-10" r="34" fill="#FDE68A" opacity="0.45" />
          <path d="M -16 -10 A 18 18 0 1 1 16 -10 C 14 2, 10 8, 10 14 L -10 14 C -10 8, -14 2, -16 -10 Z" fill="#FBBF24" stroke={INK} strokeWidth="3.8" strokeLinejoin="round" />
          <rect x="-9" y="14" width="18" height="9" rx="3" fill="#94A3B8" stroke={INK} strokeWidth="3.2" />
          <line x1="0" y1="-44" x2="0" y2="-34" stroke="#F59E0B" strokeWidth="4.5" strokeLinecap="round" />
          <line x1="-30" y1="-26" x2="-22" y2="-19" stroke="#F59E0B" strokeWidth="4.5" strokeLinecap="round" />
          <line x1="30" y1="-26" x2="22" y2="-19" stroke="#F59E0B" strokeWidth="4.5" strokeLinecap="round" />
        </g>
      )}
      {emote === 'myth_x' && (
        <g transform={`translate(0, -412) scale(${(0.92 + Math.sin(t * 10) * 0.08).toFixed(3)})`}>
          <circle cx="0" cy="0" r="28" fill="#FEE2E2" stroke="#DC2626" strokeWidth="4.5" />
          <line x1="-13" y1="-13" x2="13" y2="13" stroke="#DC2626" strokeWidth="6.5" strokeLinecap="round" />
          <line x1="13" y1="-13" x2="-13" y2="13" stroke="#DC2626" strokeWidth="6.5" strokeLinecap="round" />
        </g>
      )}
    </g>
  );
};
