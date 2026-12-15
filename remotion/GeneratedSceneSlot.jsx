import React from 'react';
import { interpolate, spring } from 'remotion';
import { PuppetCharacter } from './PuppetCharacter.jsx';
import { FrontCartoonPuppet } from './FrontCartoonPuppet.jsx';
import { ClashSparks, STORY_GROUND_Y } from './ParametricSets.jsx';

const INK = "#261D1A";
const CAST = {
  "hero": {
    "label": "YOU",
    "skinColor": "#86EFAC",
    "age": "teen",
    "build": "slim",
    "hairStyle": "none",
    "hairColor": "#000000",
    "headwear": "antennae",
    "headwearColor": "#10B981",
    "glasses": "none",
    "facialHair": "none",
    "earrings": false,
    "outfit": "alien",
    "topColor": "#6366F1",
    "innerColor": "#4F46E5",
    "bottomColor": "#4338CA",
    "shoeColor": "#312E81",
    "accentColor": "#A5B4FC",
    "skirtDots": false
  },
  "teacher": {
    "label": "TEACHER",
    "skinColor": "#C084FC",
    "age": "adult",
    "build": "normal",
    "hairStyle": "none",
    "hairColor": "#000000",
    "headwear": "antennae",
    "headwearColor": "#9333EA",
    "glasses": "round",
    "facialHair": "none",
    "earrings": false,
    "outfit": "robe",
    "topColor": "#F59E0B",
    "innerColor": "#D97706",
    "bottomColor": "#B45309",
    "shoeColor": "#78350F",
    "accentColor": "#FCD34D",
    "skirtDots": false
  },
  "classmate_1": {
    "label": "ZORB",
    "skinColor": "#60A5FA",
    "age": "teen",
    "build": "stocky",
    "hairStyle": "none",
    "hairColor": "#000000",
    "headwear": "antennae",
    "headwearColor": "#2563EB",
    "glasses": "none",
    "facialHair": "none",
    "earrings": false,
    "outfit": "alien",
    "topColor": "#EF4444",
    "innerColor": "#DC2626",
    "bottomColor": "#B91C1C",
    "shoeColor": "#7F1D1D",
    "accentColor": "#FCA5A5",
    "skirtDots": false
  },
  "classmate_2": {
    "label": "GLIP",
    "skinColor": "#F472B6",
    "age": "teen",
    "build": "slim",
    "hairStyle": "none",
    "hairColor": "#000000",
    "headwear": "antennae",
    "headwearColor": "#DB2777",
    "glasses": "none",
    "facialHair": "none",
    "earrings": false,
    "outfit": "alien",
    "topColor": "#10B981",
    "innerColor": "#059669",
    "bottomColor": "#047857",
    "shoeColor": "#064E3B",
    "accentColor": "#6EE7B7",
    "skirtDots": false
  }
};

// ================= SCENE 0 =================
const Scene0 = ({ localFrame, fps, durationFrames, progress, t }) => {
  // Animation variables
  const floatY = Math.sin(t * 2.5) * 30;
  const floatY2 = Math.cos(t * 1.8) * 40;
  const floatY3 = Math.sin(t * 2.1 + 1) * 25;
  const pulse = Math.sin(t * 4) * 0.15 + 0.85;
  const slowDrift = (t * 15) % 1080;

  // Stardust particles
  const stardust = Array.from({ length: 25 }).map((_, i) => {
    const x = (i * 87 + 13) % 1080;
    const y = (i * 113 + 47) % 1350;
    const size = (i % 3) + 2;
    const twinkle = Math.sin(t * 3 + i) * 0.5 + 0.5;
    return { x, y, size, twinkle };
  });

  return (
    <g id="scene0">
      <defs>
        {/* Sky Gradients */}
        <linearGradient id="s0_sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1E1B4B" />
          <stop offset="50%" stopColor="#312E81" />
          <stop offset="100%" stopColor="#7E22CE" />
        </linearGradient>

        <radialGradient id="s0_sunGoldGlow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor="#FBBF24" stopOpacity="0.8" />
          <stop offset="50%" stopColor="#FBBF24" stopOpacity="0.3" />
          <stop offset="100%" stopColor="#1E1B4B" stopOpacity="0" />
        </radialGradient>

        <radialGradient id="s0_sunCyanGlow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.8" />
          <stop offset="50%" stopColor="#38BDF8" stopOpacity="0.3" />
          <stop offset="100%" stopColor="#1E1B4B" stopOpacity="0" />
        </radialGradient>

        {/* Crystal Gradients */}
        <linearGradient id="s0_crystal1" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#D946EF" />
          <stop offset="100%" stopColor="#7E22CE" />
        </linearGradient>
        
        <linearGradient id="s0_crystal2" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#312E81" />
        </linearGradient>

        {/* Ground Gradients */}
        <linearGradient id="s0_ground" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#4C1D95" />
          <stop offset="100%" stopColor="#2E1065" />
        </linearGradient>
      </defs>

      {/* BACKGROUND SKY */}
      <rect x="0" y="-180" width="1080" height="1530" fill="url(#s0_sky)" />

      {/* SWIRLING NEBULA CLOUDS */}
      <g opacity="0.4">
        <path
          d={`M${-200 + slowDrift} 300 Q ${100 + slowDrift} 100, ${400 + slowDrift} 350 T ${1000 + slowDrift} 200 L 1080 -180 L -200 -180 Z`}
          fill="#D946EF"
          filter="blur(40px)"
        />
        <path
          d={`M${-500 + slowDrift * 1.5} 800 Q ${-200 + slowDrift * 1.5} 600, ${100 + slowDrift * 1.5} 900 T ${800 + slowDrift * 1.5} 700 L 1080 -180 L -200 -180 Z`}
          fill="#38BDF8"
          filter="blur(50px)"
          opacity="0.6"
        />
      </g>

      {/* TWIN SUNS (Backlit Focal Aura) */}
      <g transform="translate(250, 550)">
        <circle cx="0" cy="0" r={250 * pulse} fill="url(#s0_sunGoldGlow)" />
        <circle cx="0" cy="0" r="70" fill="#FBBF24" stroke={INK} strokeWidth="4" />
      </g>
      <g transform="translate(800, 400)">
        <circle cx="0" cy="0" r={200 * pulse} fill="url(#s0_sunCyanGlow)" />
        <circle cx="0" cy="0" r="50" fill="#38BDF8" stroke={INK} strokeWidth="4" />
      </g>

      {/* STARDUST */}
      {stardust.map((star, i) => (
        <circle
          key={i}
          cx={star.x}
          cy={star.y}
          r={star.size}
          fill="#FFF"
          opacity={star.twinkle}
        />
      ))}

      {/* DISTANT FLOATING ISLANDS & CRYSTALS */}
      <g transform={`translate(0, ${floatY2 * 0.3})`}>
        <path d="M 150 850 Q 250 820 350 860 L 300 950 Q 200 980 150 850 Z" fill="#312E81" stroke={INK} strokeWidth="4" />
        <polygon points="200,840 230,750 260,835" fill="url(#s0_crystal1)" stroke={INK} strokeWidth="3" />
        <polygon points="250,845 280,780 300,850" fill="url(#s0_crystal2)" stroke={INK} strokeWidth="3" />
      </g>

      <g transform={`translate(0, ${floatY3 * 0.4})`}>
        <path d="M 750 700 Q 850 670 950 720 L 900 800 Q 800 820 750 700 Z" fill="#312E81" stroke={INK} strokeWidth="4" />
        <polygon points="800,705 830,600 860,710" fill="url(#s0_crystal2)" stroke={INK} strokeWidth="3" />
        <polygon points="850,715 890,630 910,725" fill="url(#s0_crystal1)" stroke={INK} strokeWidth="3" />
      </g>

      {/* DYNAMIC SPLIT-STAGE BACKGROUND ARCHITECTURE */}
      <g transform="translate(0, 0)">
        <polygon points="0,1350 0,900 150,1100 200,1350" fill="#1E1B4B" stroke={INK} strokeWidth="5" />
        <polygon points="1080,1350 1080,800 900,1050 850,1350" fill="#1E1B4B" stroke={INK} strokeWidth="5" />
      </g>

      {/* GROUND PLANE (y=1350 to 2100) */}
      <g id="s0_ground_plane">
        <rect x="0" y="1350" width="1080" height="750" fill="url(#s0_ground)" />
        <line x1="0" y1="1350" x2="1080" y2="1350" stroke={INK} strokeWidth="6" />
        
        {/* Ground Textures & Craters */}
        <ellipse cx="200" cy="1450" rx="60" ry="20" fill="#2E1065" stroke={INK} strokeWidth="3" />
        <ellipse cx="850" cy="1550" rx="90" ry="30" fill="#2E1065" stroke={INK} strokeWidth="3" />
        <ellipse cx="400" cy="1650" rx="120" ry="40" fill="#2E1065" stroke={INK} strokeWidth="3" />
        
        {/* Glowing Neon Cracks */}
        <g strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M 100 1350 Q 150 1450 300 1480 T 500 1600" stroke="#D946EF" strokeWidth="8" opacity={pulse * 0.6} filter="blur(4px)" />
          <path d="M 100 1350 Q 150 1450 300 1480 T 500 1600" stroke="#F0ABFC" strokeWidth="4" />
          
          <path d="M 950 1350 Q 900 1500 700 1550 T 600 1700" stroke="#38BDF8" strokeWidth="8" opacity={pulse * 0.6} filter="blur(4px)" />
          <path d="M 950 1350 Q 900 1500 700 1550 T 600 1700" stroke="#BAE6FD" strokeWidth="4" />
        </g>
      </g>

      {/* FOREGROUND FLOATING CRYSTALS */}
      <g transform={`translate(0, ${floatY2})`}>
        <polygon points="-50,1600 50,1200 120,1600" fill="url(#s0_crystal1)" stroke={INK} strokeWidth="5" />
        <polygon points="60,1600 100,1350 160,1600" fill="url(#s0_crystal2)" stroke={INK} strokeWidth="4" />
      </g>
      <g transform={`translate(0, ${floatY3})`}>
        <polygon points="1100,1700 950,1150 880,1700" fill="url(#s0_crystal2)" stroke={INK} strokeWidth="5" />
        <polygon points="920,1700 850,1400 800,1700" fill="url(#s0_crystal1)" stroke={INK} strokeWidth="4" />
      </g>

      {/* CHARACTER SHADOW */}
      <ellipse 
        cx="540" 
        cy="1350" 
        rx={85 - floatY * 0.6} 
        ry={22 - floatY * 0.15} 
        fill="rgba(20,14,11,0.4)" 
      />

      {/* MAIN CHARACTER (Floating) */}
      <FrontCartoonPuppet 
        character={CAST.hero} 
        x={540} 
        y={1350 + floatY} 
        scale={1.12} 
        facing={1} 
        frame={localFrame} 
        fps={fps} 
        posture="standing" 
        expression="happy" 
        leftArm="raise" 
        rightArm="raise" 
        leftHeld="none" 
        rightHeld="none" 
        talking={false} 
        emote="none" 
      />
    </g>
  );
};

// ================= SCENE 1 =================
const Scene1 = ({ localFrame, fps, durationFrames, progress, t }) => {
  // Animations
  const holoRotate = Math.sin(t * 1.5) * 10;
  const holoPulse = 0.7 + Math.sin(t * 4) * 0.3;
  const floatDesk1 = Math.sin(t * 2) * 12;
  const floatDesk2 = Math.cos(t * 2.2) * 12;
  const orb1Y = Math.sin(t * 1.8) * 20;
  const orb2Y = Math.cos(t * 1.4) * 25;
  const starTwinkle = 0.5 + Math.sin(t * 5) * 0.5;

  return (
    <g id="scene1-space-school">
      <defs>
        {/* Wall Gradient */}
        <linearGradient id="S1_wallGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1E1B4B" />
          <stop offset="100%" stopColor="#312E81" />
        </linearGradient>

        {/* Floor Gradient */}
        <linearGradient id="S1_floorGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0F172A" />
          <stop offset="100%" stopColor="#1E293B" />
        </linearGradient>

        {/* Hologram Glow */}
        <radialGradient id="S1_holoGlow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.6" />
          <stop offset="50%" stopColor="#38BDF8" stopOpacity="0.2" />
          <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
        </radialGradient>

        {/* Warm Gold Aura */}
        <radialGradient id="S1_goldAura" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor="#FBBF24" stopOpacity="0.5" />
          <stop offset="100%" stopColor="#FBBF24" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* BACKGROUND WALL */}
      <rect x="0" y="-180" width="1080" height="1540" fill="url(#S1_wallGrad)" />

      {/* CENTER FOCAL AURA */}
      <circle cx="540" cy="900" r="600" fill="url(#S1_holoGlow)" opacity={holoPulse * 0.8} />

      {/* FUTURISTIC CURVED WINDOW */}
      <g transform="translate(0, -50)">
        <path d="M 240 200 Q 540 100 840 200 L 880 800 Q 540 950 200 800 Z" fill="#020617" stroke={INK} strokeWidth="6" />
        {/* Stars in window */}
        <g opacity={starTwinkle}>
          <circle cx="300" cy="300" r="3" fill="#FBBF24" />
          <circle cx="450" cy="250" r="4" fill="#38BDF8" />
          <circle cx="700" cy="350" r="2" fill="#FFF" />
          <circle cx="800" cy="600" r="3" fill="#FBBF24" />
          <circle cx="350" cy="650" r="4" fill="#38BDF8" />
          <circle cx="550" cy="400" r="5" fill="#FFF" opacity="0.8" />
        </g>
        {/* Two Suns */}
        <circle cx="650" cy="450" r="40" fill="#FBBF24" opacity="0.9" />
        <circle cx="720" cy="500" r="25" fill="#38BDF8" opacity="0.8" />
        {/* Window Panes */}
        <path d="M 540 150 L 540 875" stroke={INK} strokeWidth="5" opacity="0.8" />
        <path d="M 220 500 Q 540 600 860 500" stroke={INK} strokeWidth="5" opacity="0.8" />
      </g>

      {/* ALIEN CHALKBOARD (Left) */}
      <g transform="translate(40, 450)">
        <rect x="0" y="0" width="220" height="350" rx="15" fill="#0F172A" stroke={INK} strokeWidth="5" />
        <rect x="10" y="10" width="200" height="330" rx="10" fill="none" stroke="#38BDF8" strokeWidth="2" opacity="0.5" />
        {/* Glowing Math */}
        <path d="M 40 60 Q 80 40 120 80 T 180 60" fill="none" stroke="#FBBF24" strokeWidth="3" />
        <path d="M 50 120 L 150 120 M 100 90 L 100 150" fill="none" stroke="#38BDF8" strokeWidth="3" />
        <circle cx="100" cy="220" r="30" fill="none" stroke="#FBBF24" strokeWidth="3" strokeDasharray="5,5" />
        <circle cx="100" cy="220" r="10" fill="#38BDF8" />
      </g>

      {/* STAR ROUTE CHARTS (Right) */}
      <g transform="translate(820, 450)">
        <rect x="0" y="0" width="220" height="300" rx="15" fill="#0F172A" stroke={INK} strokeWidth="5" />
        <path d="M 30 50 L 100 120 L 180 80 L 150 200 L 60 250 Z" fill="none" stroke="#38BDF8" strokeWidth="3" strokeDasharray="6,4" />
        <circle cx="30" cy="50" r="6" fill="#FBBF24" />
        <circle cx="100" cy="120" r="8" fill="#FBBF24" />
        <circle cx="180" cy="80" r="5" fill="#FBBF24" />
        <circle cx="150" cy="200" r="7" fill="#FBBF24" />
        <circle cx="60" cy="250" r="9" fill="#FBBF24" />
      </g>

      {/* GROUND PLANE */}
      <rect x="0" y="1360" width="1080" height="740" fill="url(#S1_floorGrad)" />
      
      {/* Perspective Grid Floor */}
      <g opacity="0.4">
        {/* Radiating lines */}
        {[...Array(11)].map((_, i) => (
          <line key={`v-${i}`} x1="540" y1="1360" x2={i * 216 - 540} y2="2100" stroke="#38BDF8" strokeWidth="3" />
        ))}
        {/* Horizontal perspective lines */}
        {[0, 40, 100, 180, 280, 400, 550, 740].map((yOffset, i) => (
          <line key={`h-${i}`} x1="0" y1={1360 + yOffset} x2="1080" y2={1360 + yOffset} stroke="#38BDF8" strokeWidth="3" />
        ))}
      </g>
      
      {/* Horizon Line */}
      <line x1="0" y1="1360" x2="1080" y2="1360" stroke={INK} strokeWidth="6" />

      {/* CENTER HOLOGRAPHIC PROJECTOR */}
      <g transform="translate(540, 1360)">
        {/* Projector Base */}
        <path d="M -120 0 L 120 0 L 80 -40 L -80 -40 Z" fill="#475569" stroke={INK} strokeWidth="5" />
        <path d="M -60 -40 L 60 -40 L 40 -60 L -40 -60 Z" fill="#94A3B8" stroke={INK} strokeWidth="4" />
        <ellipse cx="0" cy="-60" rx="40" ry="10" fill="#38BDF8" opacity="0.8" />
        
        {/* Light Beam */}
        <polygon points="-40,-60 40,-60 250,-500 -250,-500" fill="url(#S1_holoGlow)" opacity="0.5" />
      </g>

      {/* MASSIVE 3D MILKY WAY HOLOGRAM */}
      <g transform={`translate(540, 900) rotate(${holoRotate}) scale(${1 + holoPulse * 0.05})`}>
        <ellipse cx="0" cy="0" rx="350" ry="100" fill="none" stroke="#38BDF8" strokeWidth="4" opacity="0.6" />
        <ellipse cx="0" cy="0" rx="250" ry="70" fill="none" stroke="#FBBF24" strokeWidth="3" opacity="0.8" />
        <ellipse cx="0" cy="0" rx="150" ry="40" fill="none" stroke="#38BDF8" strokeWidth="5" opacity="0.9" />
        <circle cx="0" cy="0" r="30" fill="#FBBF24" filter="blur(4px)" />
        
        {/* Galaxy Nodes */}
        <circle cx="-250" cy="-20" r="12" fill="#38BDF8" />
        <circle cx="180" cy="40" r="15" fill="#FBBF24" />
        <circle cx="80" cy="-60" r="8" fill="#FFF" />
        <circle cx="-120" cy="50" r="10" fill="#FFF" />
      </g>

      {/* HOVERING GLOWING ORBS */}
      <g transform={`translate(200, ${700 + orb1Y})`}>
        <circle cx="0" cy="0" r="40" fill="url(#S1_goldAura)" />
        <circle cx="0" cy="0" r="15" fill="#FBBF24" stroke={INK} strokeWidth="3" />
      </g>
      <g transform={`translate(880, ${600 + orb2Y})`}>
        <circle cx="0" cy="0" r="35" fill="url(#S1_holoGlow)" />
        <circle cx="0" cy="0" r="12" fill="#38BDF8" stroke={INK} strokeWidth="3" />
      </g>

      {/* CHARACTER SHADOWS */}
      <ellipse cx="320" cy="1360" rx="80" ry="20" fill="rgba(20,14,11,0.4)" />
      <ellipse cx="760" cy="1360" rx="80" ry="20" fill="rgba(20,14,11,0.4)" />

      {/* CHARACTERS */}
      <FrontCartoonPuppet 
        character={CAST.teacher} 
        x={320} 
        y={1360} 
        scale={1.02} 
        facing={1} 
        frame={localFrame} 
        fps={fps} 
        posture="standing" 
        expression="happy" 
        leftArm="point_up" 
        rightArm="hips" 
        leftHeld="none" 
        rightHeld="none" 
        talking={true} 
        emote="none" 
      />
      
      <FrontCartoonPuppet 
        character={CAST.hero} 
        x={760} 
        y={1360} 
        scale={1.02} 
        facing={-1} 
        frame={localFrame} 
        fps={fps} 
        posture="standing" 
        expression="shocked" 
        leftArm="down" 
        rightArm="head_scratch" 
        leftHeld="none" 
        rightHeld="none" 
        talking={false} 
        emote="shock_lines" 
      />

      {/* FOREGROUND FLOATING DESKS */}
      <g transform={`translate(150, ${1550 + floatDesk1})`}>
        {/* Shadow */}
        <ellipse cx="0" cy={100 - floatDesk1} rx="120" ry="25" fill="rgba(20,14,11,0.5)" />
        {/* Desk Body */}
        <path d="M -100 0 L 100 0 L 140 60 L -140 60 Z" fill="#64748B" stroke={INK} strokeWidth="5" />
        <path d="M -140 60 L 140 60 L 120 100 L -120 100 Z" fill="#475569" stroke={INK} strokeWidth="5" />
        {/* Glowing Edge */}
        <line x1="-130" y1="60" x2="130" y2="60" stroke="#38BDF8" strokeWidth="4" opacity="0.8" />
        {/* Holographic Screen on Desk */}
        <rect x="-60" y="-80" width="120" height="70" rx="5" fill="#38BDF8" opacity="0.3" stroke="#38BDF8" strokeWidth="2" />
      </g>

      <g transform={`translate(930, ${1600 + floatDesk2})`}>
        {/* Shadow */}
        <ellipse cx="0" cy={100 - floatDesk2} rx="140" ry="30" fill="rgba(20,14,11,0.5)" />
        {/* Desk Body */}
        <path d="M -120 0 L 120 0 L 160 70 L -160 70 Z" fill="#64748B" stroke={INK} strokeWidth="5" />
        <path d="M -160 70 L 160 70 L 140 110 L -140 110 Z" fill="#475569" stroke={INK} strokeWidth="5" />
        {/* Glowing Edge */}
        <line x1="-150" y1="70" x2="150" y2="70" stroke="#FBBF24" strokeWidth="4" opacity="0.8" />
        {/* Holographic Screen on Desk */}
        <rect x="-70" y="-90" width="140" height="80" rx="5" fill="#FBBF24" opacity="0.3" stroke="#FBBF24" strokeWidth="2" />
      </g>

    </g>
  );
};

// ================= SCENE 2 =================
const Scene2 = ({ localFrame, fps, durationFrames, progress, t }) => {
  // Animations
  const slowPulse = Math.sin(t * 1.5) * 0.5 + 0.5;
  const fastPulse = Math.sin(t * 4) * 0.5 + 0.5;
  const floatY = Math.sin(t * 2) * 8;
  const telescopeWobble = Math.sin(t * 0.8) * 1.5;
  const earthRotate = (t * 15) % 360;

  return (
    <g id="scene2">
      <defs>
        {/* Sky Gradient */}
        <linearGradient id="s2_sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0B0914" />
          <stop offset="50%" stopColor="#1E1B4B" />
          <stop offset="100%" stopColor="#312E81" />
        </linearGradient>

        {/* Floor Obsidian Gradient */}
        <linearGradient id="s2_floor" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#16143A" />
          <stop offset="100%" stopColor="#0A091A" />
        </linearGradient>

        {/* Hologram Glow */}
        <radialGradient id="s2_holo_glow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.8" />
          <stop offset="50%" stopColor="#38BDF8" stopOpacity="0.3" />
          <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
        </radialGradient>

        {/* Backlit Focal Aura */}
        <radialGradient id="s2_aura" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor="#FBBF24" stopOpacity="0.25" />
          <stop offset="100%" stopColor="#1E1B4B" stopOpacity="0" />
        </radialGradient>

        {/* Brass Gradient */}
        <linearGradient id="s2_brass" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FBBF24" />
          <stop offset="50%" stopColor="#B45309" />
          <stop offset="100%" stopColor="#78350F" />
        </linearGradient>
      </defs>

      {/* BACKGROUND SKY & STARS */}
      <rect x="0" y="-180" width="1080" height="1550" fill="url(#s2_sky)" />
      
      {/* Twinkling Stars */}
      <g>
        {[...Array(60)].map((_, i) => {
          const x = (Math.sin(i * 73.1) * 0.5 + 0.5) * 1080;
          const y = (Math.cos(i * 41.3) * 0.5 + 0.5) * 1200 - 100;
          const r = (Math.sin(i * 11.7) * 0.5 + 0.5) * 3 + 1;
          const twinkle = Math.sin(t * (2 + i % 3) + i) * 0.5 + 0.5;
          return (
            <circle key={i} cx={x} cy={y} r={r} fill="#38BDF8" opacity={0.3 + twinkle * 0.7} />
          );
        })}
      </g>

      {/* OBSERVATORY DOME ARCHITECTURE */}
      <path 
        d="M 0 -180 L 200 -180 C 250 400 150 900 0 1370 Z" 
        fill="#110F2A" stroke={INK} strokeWidth="5" 
      />
      <path 
        d="M 1080 -180 L 880 -180 C 830 400 930 900 1080 1370 Z" 
        fill="#110F2A" stroke={INK} strokeWidth="5" 
      />
      {/* Dome Ribs & Details */}
      <path d="M 200 -180 C 250 400 150 900 0 1370" fill="none" stroke="#FBBF24" strokeWidth="8" opacity="0.6" />
      <path d="M 880 -180 C 830 400 930 900 1080 1370" fill="none" stroke="#FBBF24" strokeWidth="8" opacity="0.6" />

      {/* Focal Aura */}
      <rect x="140" y="300" width="800" height="1070" fill="url(#s2_aura)" />

      {/* GIANT BRASS TELESCOPE */}
      <g transform={`translate(540, 1100) rotate(${-35 + telescopeWobble})`}>
        {/* Base Mount */}
        <path d="M -60 0 L 60 0 L 80 300 L -80 300 Z" fill="url(#s2_brass)" stroke={INK} strokeWidth="5" />
        {/* Main Barrel */}
        <rect x="-70" y="-600" width="140" height="600" fill="#1E1B4B" stroke={INK} strokeWidth="5" />
        <rect x="-80" y="-650" width="160" height="50" fill="url(#s2_brass)" stroke={INK} strokeWidth="5" />
        <rect x="-90" y="-750" width="180" height="100" fill="#110F2A" stroke={INK} strokeWidth="5" />
        {/* Lens Glow */}
        <ellipse cx="0" cy="-750" rx="90" ry="20" fill="#38BDF8" opacity={0.6 + slowPulse * 0.4} />
        {/* Neon Accents */}
        <line x1="-50" y1="-100" x2="-50" y2="-550" stroke="#38BDF8" strokeWidth="6" opacity="0.8" />
        <line x1="50" y1="-100" x2="50" y2="-550" stroke="#38BDF8" strokeWidth="6" opacity="0.8" />
      </g>

      {/* GROUND PLANE (y=1370 to 2100) */}
      <g id="s2_ground">
        {/* Base Floor */}
        <rect x="0" y="1370" width="1080" height="730" fill="url(#s2_floor)" />
        {/* Horizon Line / Baseboard */}
        <line x1="0" y1="1370" x2="1080" y2="1370" stroke={INK} strokeWidth="6" />
        
        {/* Perspective Grid (Obsidian Tiles) */}
        <g stroke="#312E81" strokeWidth="3" opacity="0.5">
          <line x1="0" y1="1420" x2="1080" y2="1420" />
          <line x1="0" y1="1500" x2="1080" y2="1500" />
          <line x1="0" y1="1620" x2="1080" y2="1620" />
          <line x1="0" y1="1800" x2="1080" y2="1800" />
          
          <line x1="540" y1="1370" x2="540" y2="2100" />
          <line x1="540" y1="1370" x2="100" y2="2100" />
          <line x1="540" y1="1370" x2="980" y2="2100" />
          <line x1="540" y1="1370" x2="-300" y2="2100" />
          <line x1="540" y1="1370" x2="1380" y2="2100" />
        </g>

        {/* Floor Star Reflections */}
        <g opacity="0.15">
          {[...Array(20)].map((_, i) => {
            const x = (Math.sin(i * 33.1) * 0.5 + 0.5) * 1080;
            const y = 1370 + (Math.cos(i * 21.3) * 0.5 + 0.5) * 400;
            return <circle key={`ref_${i}`} cx={x} cy={y} r="2" fill="#38BDF8" />;
          })}
        </g>
      </g>

      {/* MIDGROUND CONSOLE & HOLOGRAM */}
      <g transform="translate(540, 1380)">
        {/* Console Shadow */}
        <ellipse cx="0" cy="20" rx="120" ry="25" fill="rgba(20,14,11,0.4)" />
        {/* Console Base */}
        <path d="M -80 0 L 80 0 L 100 -120 L -100 -120 Z" fill="#1E1B4B" stroke={INK} strokeWidth="5" />
        <rect x="-110" y="-140" width="220" height="20" fill="url(#s2_brass)" stroke={INK} strokeWidth="5" />
        {/* Control Panels */}
        <rect x="-80" y="-110" width="40" height="20" fill="#312E81" stroke={INK} strokeWidth="3" />
        <circle cx="-60" cy="-100" r="5" fill="#38BDF8" opacity={fastPulse} />
        <rect x="40" y="-110" width="40" height="20" fill="#312E81" stroke={INK} strokeWidth="3" />
        <circle cx="60" cy="-100" r="5" fill="#FBBF24" opacity={slowPulse} />
        
        {/* Hologram Projector */}
        <ellipse cx="0" cy="-140" rx="40" ry="10" fill="#110F2A" stroke={INK} strokeWidth="4" />
        <ellipse cx="0" cy="-140" rx="30" ry="5" fill="#38BDF8" opacity="0.8" />
        
        {/* Holographic Earth */}
        <g transform={`translate(0, ${-240 + floatY})`}>
          <circle cx="0" cy="0" r="120" fill="url(#s2_holo_glow)" />
          <circle cx="0" cy="0" r="60" fill="#1E3A8A" stroke="#38BDF8" strokeWidth="3" opacity="0.9" />
          {/* Continents (Simplified, rotating) */}
          <g transform={`rotate(${earthRotate})`}>
            <path d="M -20 -30 C 10 -40 30 -10 10 20 C -10 40 -40 10 -20 -30 Z" fill="#10B981" opacity="0.8" />
            <path d="M 20 10 C 40 0 50 30 30 40 C 10 50 0 30 20 10 Z" fill="#10B981" opacity="0.8" />
          </g>
          {/* Scanlines */}
          <line x1="-50" y1="-20" x2="50" y2="-20" stroke="#38BDF8" strokeWidth="2" opacity={0.3 + fastPulse * 0.3} />
          <line x1="-55" y1="0" x2="55" y2="0" stroke="#38BDF8" strokeWidth="2" opacity={0.3 + fastPulse * 0.3} />
          <line x1="-50" y1="20" x2="50" y2="20" stroke="#38BDF8" strokeWidth="2" opacity={0.3 + fastPulse * 0.3} />
        </g>
      </g>

      {/* CHARACTERS & SHADOWS */}
      {/* Hero Shadow */}
      <ellipse cx={320} cy={1370} rx={60} ry={15} fill="rgba(20,14,11,0.4)" />
      <FrontCartoonPuppet 
        character={CAST.hero} 
        x={320} 
        y={1370} 
        scale={1.02} 
        facing={1} 
        frame={localFrame} 
        fps={fps} 
        posture="standing" 
        expression="shocked" 
        leftArm="point_out" 
        rightArm="chest" 
        leftHeld="none" 
        rightHeld="none" 
        talking={false} 
        emote="question" 
      />

      {/* Classmate Shadow */}
      <ellipse cx={760} cy={1370} rx={60} ry={15} fill="rgba(20,14,11,0.4)" />
      <FrontCartoonPuppet 
        character={CAST.classmate_1} 
        x={760} 
        y={1370} 
        scale={1.02} 
        facing={-1} 
        frame={localFrame} 
        fps={fps} 
        posture="standing" 
        expression="happy" 
        leftArm="raise" 
        rightArm="down" 
        leftHeld="none" 
        rightHeld="none" 
        talking={false} 
        emote="none" 
      />

      {/* FOREGROUND OVERLAY / VIGNETTE */}
      <rect x="0" y="-180" width="1080" height="2280" fill="none" stroke="#0B0914" strokeWidth="40" opacity="0.5" />
    </g>
  );
};

// ================= SCENE 3 =================
const Scene3 = ({ localFrame, fps, durationFrames, progress, t }) => {
  // Animation calculations
  const screenFlicker = 0.8 + Math.sin(t * 12) * 0.1;
  const dataStreamOffset = (t * 60) % 200;
  const zzzFloat1 = (t * 30) % 60;
  const zzzFloat2 = ((t * 30) + 30) % 60;
  const chairBob1 = Math.sin(t * 2.5) * 12;
  const chairBob2 = Math.cos(t * 2.2) * 15;
  const chairBob3 = Math.sin(t * 2.8 + 1) * 10;

  return (
    <g id="Scene3_Observatory">
      <defs>
        {/* Screen Glow Gradient */}
        <radialGradient id="s3_screenGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.8" />
          <stop offset="70%" stopColor="#312E81" stopOpacity="0.4" />
          <stop offset="100%" stopColor="#1E1B4B" stopOpacity="0" />
        </radialGradient>

        {/* Data Stream Gradient */}
        <linearGradient id="s3_dataStream" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#38BDF8" stopOpacity="0" />
          <stop offset="50%" stopColor="#38BDF8" stopOpacity="0.8" />
          <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
        </linearGradient>

        {/* Metallic Floor Grating Pattern */}
        <pattern id="s3_grating" width="80" height="80" patternUnits="userSpaceOnUse">
          <rect width="80" height="80" fill="#1E1B4B" />
          <path d="M0,40 L80,40 M40,0 L40,80" stroke="#312E81" strokeWidth="4" />
          <circle cx="40" cy="40" r="6" fill="#38BDF8" opacity="0.6" />
          <path d="M0,0 L80,80 M80,0 L0,80" stroke="#1E1B4B" strokeWidth="2" opacity="0.5" />
        </pattern>

        {/* Under-floor Glow Gradient */}
        <linearGradient id="s3_floorGlow" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.5" />
          <stop offset="100%" stopColor="#1E1B4B" stopOpacity="0.1" />
        </linearGradient>
      </defs>

      {/* BACKGROUND WALL */}
      <rect x="-100" y="-180" width="1280" height="1530" fill="#1E1B4B" />

      {/* GLOWING DATA STREAMS (WALL) */}
      <g opacity="0.6">
        <line x1="150" y1="-180" x2="150" y2="1350" stroke="url(#s3_dataStream)" strokeWidth="8" strokeDasharray="100 100" strokeDashoffset={-dataStreamOffset} />
        <line x1="930" y1="-180" x2="930" y2="1350" stroke="url(#s3_dataStream)" strokeWidth="12" strokeDasharray="150 150" strokeDashoffset={-dataStreamOffset * 1.5} />
        <line x1="1050" y1="-180" x2="1050" y2="1350" stroke="url(#s3_dataStream)" strokeWidth="6" strokeDasharray="80 120" strokeDashoffset={-dataStreamOffset * 0.8} />
      </g>

      {/* LEFT SIDE MONITOR (TRAFFIC) */}
      <g transform="translate(-40, 380)">
        {/* Mount */}
        <rect x="120" y="-50" width="30" height="50" fill="#312E81" stroke={INK} strokeWidth="5" />
        {/* Screen Frame */}
        <rect x="0" y="0" width="260" height="320" rx="15" fill="#1E1B4B" stroke={INK} strokeWidth="8" />
        {/* Screen Content */}
        <rect x="15" y="15" width="230" height="290" rx="8" fill="#312E81" />
        {/* Traffic Cars */}
        <g transform={`translate(${Math.sin(t) * 5}, 0)`}>
          <rect x="40" y="180" width="100" height="40" rx="10" fill="#FBBF24" stroke={INK} strokeWidth="4" />
          <circle cx="120" cy="200" r="8" fill="#ef4444" opacity={screenFlicker} />
          <rect x="120" y="100" width="120" height="45" rx="10" fill="#38BDF8" stroke={INK} strokeWidth="4" />
          <circle cx="140" cy="122" r="8" fill="#FBBF24" opacity={screenFlicker} />
          <rect x="30" y="240" width="140" height="50" rx="12" fill="#1E1B4B" stroke={INK} strokeWidth="4" />
          <circle cx="150" cy="265" r="8" fill="#ef4444" opacity={screenFlicker} />
        </g>
        {/* Screen Glare */}
        <path d="M 15 15 L 150 15 L 50 305 L 15 305 Z" fill="#ffffff" opacity="0.05" />
      </g>

      {/* RIGHT SIDE MONITOR (TRAFFIC) */}
      <g transform="translate(860, 380)">
        {/* Mount */}
        <rect x="110" y="-50" width="30" height="50" fill="#312E81" stroke={INK} strokeWidth="5" />
        {/* Screen Frame */}
        <rect x="0" y="0" width="260" height="320" rx="15" fill="#1E1B4B" stroke={INK} strokeWidth="8" />
        {/* Screen Content */}
        <rect x="15" y="15" width="230" height="290" rx="8" fill="#312E81" />
        {/* Traffic Cars */}
        <g transform={`translate(${Math.cos(t) * 5}, 0)`}>
          <rect x="50" y="120" width="110" height="45" rx="10" fill="#FBBF24" stroke={INK} strokeWidth="4" />
          <circle cx="70" cy="142" r="8" fill="#FBBF24" opacity={screenFlicker} />
          <rect x="20" y="200" width="130" height="50" rx="12" fill="#38BDF8" stroke={INK} strokeWidth="4" />
          <circle cx="40" cy="225" r="8" fill="#ef4444" opacity={screenFlicker} />
        </g>
        {/* Screen Glare */}
        <path d="M 15 15 L 150 15 L 50 305 L 15 305 Z" fill="#ffffff" opacity="0.05" />
      </g>

      {/* CENTRAL MONITOR (SLEEPING HUMAN) */}
      <g transform="translate(240, 220)">
        {/* Mounts */}
        <rect x="150" y="-80" width="40" height="80" fill="#312E81" stroke={INK} strokeWidth="6" />
        <rect x="410" y="-80" width="40" height="80" fill="#312E81" stroke={INK} strokeWidth="6" />
        
        {/* Main Screen Frame */}
        <rect x="0" y="0" width="600" height="420" rx="25" fill="#1E1B4B" stroke={INK} strokeWidth="10" />
        
        {/* Screen Background */}
        <rect x="20" y="20" width="560" height="380" rx="15" fill="#312E81" />
        <rect x="20" y="20" width="560" height="380" rx="15" fill="url(#s3_screenGlow)" opacity={screenFlicker} />
        
        {/* Sleeping Human Scene */}
        <g transform="translate(60, 100)">
          {/* Bed Frame */}
          <rect x="40" y="180" width="380" height="60" rx="10" fill="#1E1B4B" stroke={INK} strokeWidth="5" />
          <rect x="20" y="130" width="40" height="110" rx="8" fill="#1E1B4B" stroke={INK} strokeWidth="5" />
          {/* Pillow */}
          <rect x="70" y="140" width="90" height="50" rx="20" fill="#ffffff" stroke={INK} strokeWidth="5" />
          {/* Human Head */}
          <circle cx="115" cy="155" r="35" fill="#fca5a5" stroke={INK} strokeWidth="5" />
          {/* Closed Eye */}
          <path d="M 100 155 Q 115 165 130 155" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" />
          {/* Blanket */}
          <path d="M 80 180 Q 150 120 250 160 Q 350 150 420 180 L 420 240 L 80 240 Z" fill="#FBBF24" stroke={INK} strokeWidth="5" />
          {/* Zzz Animations */}
          <text x="130" y={120 - zzzFloat1} fontSize="35" fontWeight="bold" fill="#38BDF8" opacity={1 - zzzFloat1 / 60}>Z</text>
          <text x="160" y={90 - zzzFloat2} fontSize="25" fontWeight="bold" fill="#38BDF8" opacity={1 - zzzFloat2 / 60}>z</text>
        </g>
        
        {/* Screen Glare */}
        <path d="M 20 20 L 300 20 L 100 400 L 20 400 Z" fill="#ffffff" opacity="0.05" />
      </g>

      {/* METALLIC CONTROL DESK (Behind Characters) */}
      <g transform="translate(140, 950)">
        {/* Desk Base */}
        <path d="M 100 400 L 150 0 L 650 0 L 700 400 Z" fill="#312E81" stroke={INK} strokeWidth="8" />
        {/* Desk Top Panel */}
        <path d="M 130 40 L 160 10 L 640 10 L 670 40 Z" fill="#1E1B4B" stroke={INK} strokeWidth="5" />
        
        {/* Flashing Buttons */}
        <circle cx="200" cy="25" r="12" fill={Math.sin(t * 8) > 0 ? "#ef4444" : "#7f1d1d"} stroke={INK} strokeWidth="3" />
        <circle cx="240" cy="25" r="12" fill={Math.cos(t * 6) > 0 ? "#22c55e" : "#14532d"} stroke={INK} strokeWidth="3" />
        <circle cx="280" cy="25" r="12" fill="#FBBF24" stroke={INK} strokeWidth="3" />
        
        <rect x="450" y="15" width="120" height="20" rx="5" fill="#38BDF8" stroke={INK} strokeWidth="3" opacity={screenFlicker} />
        
        {/* Desk Glowing Lines */}
        <line x1="180" y1="100" x2="620" y2="100" stroke="#38BDF8" strokeWidth="4" opacity="0.5" />
        <line x1="160" y1="200" x2="640" y2="200" stroke="#38BDF8" strokeWidth="4" opacity="0.5" />
      </g>

      {/* FLOATING ALIEN CHAIRS (Behind Characters) */}
      <g transform={`translate(220, ${1150 + chairBob1})`}>
        <path d="M -50 0 C -50 -60 50 -60 50 0 C 50 30 -50 30 -50 0" fill="#FBBF24" stroke={INK} strokeWidth="6" />
        <rect x="-15" y="0" width="30" height="60" rx="10" fill="#312E81" stroke={INK} strokeWidth="5" />
        <circle cx="0" cy="70" r="15" fill="#38BDF8" opacity="0.8" />
      </g>
      <g transform={`translate(540, ${1120 + chairBob2})`}>
        <path d="M -50 0 C -50 -60 50 -60 50 0 C 50 30 -50 30 -50 0" fill="#FBBF24" stroke={INK} strokeWidth="6" />
        <rect x="-15" y="0" width="30" height="60" rx="10" fill="#312E81" stroke={INK} strokeWidth="5" />
        <circle cx="0" cy="70" r="15" fill="#38BDF8" opacity="0.8" />
      </g>
      <g transform={`translate(860, ${1160 + chairBob3})`}>
        <path d="M -50 0 C -50 -60 50 -60 50 0 C 50 30 -50 30 -50 0" fill="#FBBF24" stroke={INK} strokeWidth="6" />
        <rect x="-15" y="0" width="30" height="60" rx="10" fill="#312E81" stroke={INK} strokeWidth="5" />
        <circle cx="0" cy="70" r="15" fill="#38BDF8" opacity="0.8" />
      </g>

      {/* GROUND PLANE & HORIZON (y = 1350) */}
      <line x1="-100" y1="1350" x2="1180" y2="1350" stroke={INK} strokeWidth="8" />
      <rect x="-100" y="1350" width="1280" height="750" fill="url(#s3_grating)" />
      <rect x="-100" y="1350" width="1280" height="750" fill="url(#s3_floorGlow)" />

      {/* GROUND CONTACT SHADOWS */}
      <ellipse cx="220" cy="1350" rx="80" ry="15" fill="rgba(20,14,11,0.4)" />
      <ellipse cx="540" cy="1350" rx="80" ry="15" fill="rgba(20,14,11,0.4)" />
      <ellipse cx="860" cy="1350" rx="80" ry="15" fill="rgba(20,14,11,0.4)" />

      {/* CHARACTERS */}
      <FrontCartoonPuppet 
        character={CAST.classmate_1} 
        x={220} 
        y={1350} 
        scale={0.92} 
        facing={1} 
        frame={localFrame} 
        fps={fps} 
        posture="standing" 
        expression="laugh" 
        leftArm="point_out" 
        rightArm="chest" 
        leftHeld="none" 
        rightHeld="none" 
        talking={true} 
        emote="none" 
      />
      
      <FrontCartoonPuppet 
        character={CAST.hero} 
        x={540} 
        y={1350} 
        scale={0.92} 
        facing={1} 
        frame={localFrame} 
        fps={fps} 
        posture="standing" 
        expression="laugh" 
        leftArm="cover_mouth" 
        rightArm="hips" 
        leftHeld="none" 
        rightHeld="none" 
        talking={false} 
        emote="none" 
      />
      
      <FrontCartoonPuppet 
        character={CAST.classmate_2} 
        x={860} 
        y={1350} 
        scale={0.92} 
        facing={-1} 
        frame={localFrame} 
        fps={fps} 
        posture="standing" 
        expression="laugh" 
        leftArm="down" 
        rightArm="point_out" 
        leftHeld="none" 
        rightHeld="none" 
        talking={false} 
        emote="none" 
      />

      {/* FOREGROUND ATMOSPHERE (Vignette / Glare) */}
      <rect x="-100" y="-180" width="1280" height="2280" fill="url(#s3_screenGlow)" opacity="0.15" pointerEvents="none" />
    </g>
  );
};

// ================= SCENE 4 =================
const Scene4 = ({ localFrame, fps, durationFrames, progress, t }) => {
  // Animations
  const pulse = 0.7 + 0.3 * Math.sin(t * 4);
  const fastPulse = 0.5 + 0.5 * Math.sin(t * 12);
  const float1 = Math.sin(t * 2) * 15;
  const float2 = Math.cos(t * 2.5) * 12;
  const trafficMove = (t * 120) % 400;
  const laserAngle1 = Math.sin(t * 3) * 30;
  const laserAngle2 = Math.cos(t * 3.5) * 30;

  return (
    <g id="scene4">
      <defs>
        <radialGradient id="s4_bg_glow" cx="50%" cy="50%" r="70%">
          <stop offset="0%" stopColor="#312E81" />
          <stop offset="100%" stopColor="#1E1B4B" />
        </radialGradient>
        <linearGradient id="s4_screen_grad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.2" />
          <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.05" />
        </linearGradient>
        <linearGradient id="s4_floor_grad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#F8FAFC" />
          <stop offset="100%" stopColor="#CBD5E1" />
        </linearGradient>
        <linearGradient id="s4_laser" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.8" />
          <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
        </linearGradient>
        
        <clipPath id="s4_screen_clip">
          <rect x="60" y="150" width="960" height="1100" rx="40" />
        </clipPath>
        <clipPath id="s4_panel1_clip">
          <rect x="80" y="170" width="290" height="1060" rx="20" />
        </clipPath>
        <clipPath id="s4_panel2_clip">
          <rect x="390" y="170" width="300" height="1060" rx="20" />
        </clipPath>
        <clipPath id="s4_panel3_clip">
          <rect x="710" y="170" width="290" height="1060" rx="20" />
        </clipPath>
      </defs>

      {/* Deep Space / Observatory Wall */}
      <rect x="0" y="-180" width="1080" height="1540" fill="url(#s4_bg_glow)" />
      
      {/* Tech Wall Details */}
      <path d="M 0 100 L 1080 100 M 0 1300 L 1080 1300" stroke="#312E81" strokeWidth="10" fill="none" />
      <circle cx="540" cy="700" r="650" stroke="#312E81" strokeWidth="4" fill="none" opacity="0.5" />

      {/* Massive Curved Observation Screen */}
      <rect x="50" y="140" width="980" height="1120" rx="50" fill="#1E1B4B" stroke={INK} strokeWidth="8" />
      <rect x="60" y="150" width="960" height="1100" rx="40" fill="url(#s4_screen_grad)" />

      {/* --- SCREEN PANEL 1: Cozy Corner Cafe --- */}
      <g clipPath="url(#s4_panel1_clip)">
        <rect x="80" y="170" width="290" height="1060" fill="#451A03" />
        {/* Brick wall texture */}
        <path d="M 80 400 L 370 400 M 80 450 L 370 450 M 80 500 L 370 500" stroke="#78350F" strokeWidth="4" />
        {/* Window */}
        <rect x="120" y="550" width="210" height="300" fill="#FEF3C7" stroke={INK} strokeWidth="5" />
        <path d="M 225 550 L 225 850 M 120 700 L 330 700" stroke={INK} strokeWidth="5" />
        {/* Awning */}
        <path d="M 100 550 L 120 450 L 330 450 L 350 550 Z" fill="#FBBF24" stroke={INK} strokeWidth="5" />
        <path d="M 100 550 Q 125 580 150 550 Q 175 580 200 550 Q 225 580 250 550 Q 275 580 300 550 Q 325 580 350 550" fill="#FBBF24" stroke={INK} strokeWidth="4" />
        {/* Cafe Table & Coffee */}
        <rect x="160" y="950" width="130" height="20" fill="#D97706" stroke={INK} strokeWidth="4" />
        <rect x="215" y="970" width="20" height="150" fill="#92400E" stroke={INK} strokeWidth="4" />
        <path d="M 200 920 C 200 950, 240 950, 240 920 Z" fill="#F8FAFC" stroke={INK} strokeWidth="3" />
        <path d="M 210 900 Q 220 880 230 900" stroke="#F8FAFC" strokeWidth="3" fill="none" opacity={pulse} />
      </g>
      <rect x="80" y="170" width="290" height="1060" rx="20" fill="none" stroke={INK} strokeWidth="6" />

      {/* --- SCREEN PANEL 2: Rush-Hour Traffic & Stadium --- */}
      <g clipPath="url(#s4_panel2_clip)">
        <rect x="390" y="170" width="300" height="1060" fill="#1E293B" />
        {/* Stadium in background */}
        <path d="M 390 600 Q 540 500 690 600 L 690 750 L 390 750 Z" fill="#94A3B8" stroke={INK} strokeWidth="5" />
        <path d="M 420 580 L 450 450 M 660 580 L 630 450" stroke={INK} strokeWidth="5" />
        <circle cx="450" cy="450" r="20" fill="#FBBF24" opacity={pulse} />
        <circle cx="630" cy="450" r="20" fill="#FBBF24" opacity={pulse} />
        {/* Crowd specks */}
        <g fill="#38BDF8" opacity="0.6">
          <circle cx="450" cy="680" r="4" /><circle cx="480" cy="670" r="4" /><circle cx="510" cy="690" r="4" />
          <circle cx="540" cy="660" r="4" /><circle cx="570" cy="680" r="4" /><circle cx="600" cy="670" r="4" />
        </g>
        {/* Highway */}
        <path d="M 390 900 L 690 800 L 690 1100 L 390 1200 Z" fill="#334155" stroke={INK} strokeWidth="5" />
        <path d="M 390 1050 L 690 950" stroke="#FBBF24" strokeWidth="6" strokeDasharray="20,20" />
        {/* Moving Cars */}
        <g transform={`translate(${trafficMove - 100}, ${-(trafficMove - 100) * 0.33})`}>
          <rect x="450" y="980" width="60" height="30" rx="10" fill="#EF4444" stroke={INK} strokeWidth="4" />
          <circle cx="465" cy="1010" r="8" fill="#0F172A" />
          <circle cx="495" cy="1010" r="8" fill="#0F172A" />
        </g>
        <g transform={`translate(${200 - trafficMove}, ${(200 - trafficMove) * 0.33})`}>
          <rect x="550" y="880" width="60" height="30" rx="10" fill="#38BDF8" stroke={INK} strokeWidth="4" />
          <circle cx="565" cy="910" r="8" fill="#0F172A" />
          <circle cx="595" cy="910" r="8" fill="#0F172A" />
        </g>
      </g>
      <rect x="390" y="170" width="300" height="1060" rx="20" fill="none" stroke={INK} strokeWidth="6" />

      {/* --- SCREEN PANEL 3: Wild Neon Music --- */}
      <g clipPath="url(#s4_panel3_clip)">
        <rect x="710" y="170" width="290" height="1060" fill="#0F172A" />
        {/* Stage */}
        <path d="M 730 950 L 980 950 L 1000 1100 L 710 1100 Z" fill="#1E1B4B" stroke={INK} strokeWidth="5" />
        {/* Speakers */}
        <rect x="740" y="800" width="50" height="150" fill="#334155" stroke={INK} strokeWidth="4" />
        <circle cx="765" cy="840" r="15" fill="#0F172A" />
        <circle cx="765" cy="900" r="15" fill="#0F172A" />
        <rect x="920" y="800" width="50" height="150" fill="#334155" stroke={INK} strokeWidth="4" />
        <circle cx="945" cy="840" r="15" fill="#0F172A" />
        <circle cx="945" cy="900" r="15" fill="#0F172A" />
        {/* Lasers */}
        <g transform="translate(855, 950)">
          <polygon points="-10,0 10,0 150,-600 -150,-600" fill="url(#s4_laser)" transform={`rotate(${laserAngle1})`} />
          <polygon points="-10,0 10,0 150,-600 -150,-600" fill="url(#s4_laser)" transform={`rotate(${laserAngle2 + 45})`} />
        </g>
        {/* DJ / Band silhouette */}
        <path d="M 835 900 Q 855 870 875 900 L 885 950 L 825 950 Z" fill="#38BDF8" stroke={INK} strokeWidth="4" />
        <circle cx="855" cy="860" r="20" fill="#FBBF24" stroke={INK} strokeWidth="4" />
      </g>
      <rect x="710" y="170" width="290" height="1060" rx="20" fill="none" stroke={INK} strokeWidth="6" />

      {/* Screen UI Overlays */}
      <rect x="500" y="1200" width="80" height="15" rx="7" fill="#38BDF8" opacity={fastPulse} />
      <rect x="590" y="1200" width="15" height="15" rx="7" fill="#FBBF24" opacity={pulse} />
      <rect x="615" y="1200" width="15" height="15" rx="7" fill="#EF4444" opacity={pulse} />

      {/* Ground Plane (y=1360) */}
      <rect x="0" y="1360" width="1080" height="560" fill="url(#s4_floor_grad)" />
      <line x1="0" y1="1360" x2="1080" y2="1360" stroke={INK} strokeWidth="5" />
      
      {/* Futuristic Deck Perspective Lines */}
      <path d="M 540 1360 L 540 1920 M 340 1360 L -100 1920 M 740 1360 L 1180 1920 M 140 1360 L -400 1920 M 940 1360 L 1480 1920" stroke="#94A3B8" strokeWidth="3" opacity="0.5" />
      <path d="M 0 1460 L 1080 1460 M 0 1600 L 1080 1600 M 0 1780 L 1080 1780" stroke="#94A3B8" strokeWidth="3" opacity="0.3" />

      {/* Ground Contact Shadows */}
      <ellipse cx="220" cy="1360" rx="70" ry="15" fill="rgba(20,14,11,0.26)" />
      <ellipse cx="540" cy="1360" rx="70" ry="15" fill="rgba(20,14,11,0.26)" />
      <ellipse cx="860" cy="1360" rx="70" ry="15" fill="rgba(20,14,11,0.26)" />

      {/* Characters */}
      <FrontCartoonPuppet 
        character={CAST.classmate_1} 
        x={220} y={1360} scale={0.92} facing={1} 
        frame={localFrame} fps={fps} 
        posture="standing" expression="shocked" 
        leftArm="head_scratch" rightArm="down" 
        leftHeld="none" rightHeld="none" 
        talking={false} emote="sweat" 
      />
      <FrontCartoonPuppet 
        character={CAST.hero} 
        x={540} y={1360} scale={0.92} facing={1} 
        frame={localFrame} fps={fps} 
        posture="standing" expression="happy" 
        leftArm="chest" rightArm="point_out" 
        leftHeld="none" rightHeld="none" 
        talking={false} emote="music" 
      />
      <FrontCartoonPuppet 
        character={CAST.classmate_2} 
        x={860} y={1360} scale={0.92} facing={-1} 
        frame={localFrame} fps={fps} 
        posture="standing" expression="shocked" 
        leftArm="cover_mouth" rightArm="down" 
        leftHeld="none" rightHeld="none" 
        talking={false} emote="shock_lines" 
      />

      {/* Floating Data Tablets */}
      <g transform={`translate(120, ${1150 + float1})`}>
        <rect x="0" y="0" width="80" height="110" rx="10" fill="#1E293B" stroke={INK} strokeWidth="4" transform="rotate(-15)" />
        <rect x="10" y="10" width="60" height="90" rx="5" fill="#38BDF8" opacity="0.8" transform="rotate(-15)" />
        <line x1="20" y1="30" x2="60" y2="30" stroke="#0F172A" strokeWidth="3" transform="rotate(-15)" />
        <line x1="20" y1="50" x2="50" y2="50" stroke="#0F172A" strokeWidth="3" transform="rotate(-15)" />
      </g>
      
      <g transform={`translate(920, ${1180 + float2})`}>
        <rect x="0" y="0" width="90" height="70" rx="10" fill="#1E293B" stroke={INK} strokeWidth="4" transform="rotate(20)" />
        <rect x="10" y="10" width="70" height="50" rx="5" fill="#FBBF24" opacity="0.8" transform="rotate(20)" />
        <circle cx="45" cy="35" r="15" fill="#0F172A" transform="rotate(20)" />
      </g>

      {/* Foreground Observation Railing (y=1750 to 1920) */}
      <path d="M -50 1800 Q 540 1700 1130 1800 L 1130 1920 L -50 1920 Z" fill="#1E1B4B" stroke={INK} strokeWidth="6" />
      <path d="M -50 1820 Q 540 1720 1130 1820" fill="none" stroke="#38BDF8" strokeWidth="8" opacity={pulse} />
      <rect x="200" y="1770" width="40" height="150" fill="#312E81" stroke={INK} strokeWidth="5" />
      <rect x="520" y="1745" width="40" height="180" fill="#312E81" stroke={INK} strokeWidth="5" />
      <rect x="840" y="1770" width="40" height="150" fill="#312E81" stroke={INK} strokeWidth="5" />
    </g>
  );
};

// ================= SCENE 5 =================
const Scene5 = ({ localFrame, fps, durationFrames, progress, t }) => {
  // Animation variables
  const sunSetY = progress * 60;
  const floatY1 = Math.sin(t * 1.5) * 15;
  const floatY2 = Math.cos(t * 1.2) * 20;
  const birdX1 = (t * 120) % 1500 - 200;
  const birdX2 = ((t + 2) * 90) % 1500 - 200;
  const vineSway = Math.sin(t * 2) * 3;
  const pulse = 0.8 + Math.sin(t * 5) * 0.2;

  return (
    <g id="scene5-alien-sunset">
      <defs>
        {/* Sky Gradient */}
        <linearGradient id="S5_skyGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1E1B4B" />
          <stop offset="40%" stopColor="#312E81" />
          <stop offset="70%" stopColor="#9D174D" />
          <stop offset="100%" stopColor="#FBBF24" />
        </linearGradient>

        {/* Sun Gradients */}
        <radialGradient id="S5_sun1Grad" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="70%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#EA580C" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="S5_sun2Grad" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="60%" stopColor="#0284C7" />
          <stop offset="100%" stopColor="#0369A1" stopOpacity="0" />
        </radialGradient>

        {/* Mountain Gradient */}
        <linearGradient id="S5_mountainGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#4C1D95" />
          <stop offset="100%" stopColor="#1E1B4B" />
        </linearGradient>

        {/* Floor Gradient */}
        <linearGradient id="S5_floorGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#D97706" />
          <stop offset="100%" stopColor="#78350F" />
        </linearGradient>

        {/* Lantern Glow */}
        <radialGradient id="S5_lanternGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FBBF24" stopOpacity={pulse} />
          <stop offset="100%" stopColor="#FBBF24" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Background Sky */}
      <rect x="0" y="-180" width="1080" height="1530" fill="url(#S5_skyGrad)" />

      {/* Twin Suns */}
      <g transform={`translate(0, ${sunSetY})`}>
        {/* Big Golden Sun */}
        <circle cx="540" cy="1000" r="250" fill="url(#S5_sun1Grad)" />
        <circle cx="540" cy="1000" r="120" fill="#FEF08A" />
        {/* Smaller Blue Sun */}
        <circle cx="320" cy="1100" r="150" fill="url(#S5_sun2Grad)" />
        <circle cx="320" cy="1100" r="60" fill="#BAE6FD" />
      </g>

      {/* Distant Purple Mountains */}
      <path
        d="M0 1350 L0 1150 L150 1050 L300 1180 L450 1000 L650 1200 L800 1080 L950 1220 L1080 1100 L1080 1350 Z"
        fill="url(#S5_mountainGrad)"
        stroke={INK}
        strokeWidth="4"
      />

      {/* Floating School Buildings */}
      <g transform={`translate(0, ${floatY1})`}>
        <path d="M 150 850 L 250 800 L 350 850 L 300 950 L 200 950 Z" fill="#312E81" stroke={INK} strokeWidth="4" />
        <polygon points="200,950 300,950 250,1000" fill="#1E1B4B" stroke={INK} strokeWidth="4" />
        <circle cx="250" cy="870" r="15" fill="#FBBF24" stroke={INK} strokeWidth="3" />
        <circle cx="220" cy="900" r="10" fill="#FBBF24" stroke={INK} strokeWidth="3" />
        <circle cx="280" cy="900" r="10" fill="#FBBF24" stroke={INK} strokeWidth="3" />
      </g>
      <g transform={`translate(0, ${floatY2})`}>
        <path d="M 750 750 L 880 700 L 1010 750 L 950 880 L 810 880 Z" fill="#312E81" stroke={INK} strokeWidth="4" />
        <polygon points="810,880 950,880 880,950" fill="#1E1B4B" stroke={INK} strokeWidth="4" />
        <rect x="850" y="780" width="60" height="40" rx="10" fill="#38BDF8" stroke={INK} strokeWidth="4" />
        <rect x="830" y="830" width="40" height="30" rx="8" fill="#38BDF8" stroke={INK} strokeWidth="4" />
        <rect x="890" y="830" width="40" height="30" rx="8" fill="#38BDF8" stroke={INK} strokeWidth="4" />
      </g>

      {/* Alien Birds */}
      <g transform={`translate(${birdX1}, 650)`}>
        <path d="M 0 0 Q 20 -20 40 0 Q 20 -10 0 0" fill="#FBBF24" stroke={INK} strokeWidth="3" />
        <path d="M 40 0 Q 60 -20 80 0 Q 60 -10 40 0" fill="#FBBF24" stroke={INK} strokeWidth="3" />
      </g>
      <g transform={`translate(${birdX2}, 720) scale(0.7)`}>
        <path d="M 0 0 Q 20 -20 40 0 Q 20 -10 0 0" fill="#38BDF8" stroke={INK} strokeWidth="3" />
        <path d="M 40 0 Q 60 -20 80 0 Q 60 -10 40 0" fill="#38BDF8" stroke={INK} strokeWidth="3" />
      </g>

      {/* Balcony Railing (Midground) */}
      <g transform="translate(0, 1220)">
        <rect x="0" y="110" width="1080" height="20" fill="#4B5563" stroke={INK} strokeWidth="5" />
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
          <g key={`rail-${i}`} transform={`translate(${i * 135 + 30}, 0)`}>
            <path d="M 20 110 C 20 40 80 40 80 110" fill="none" stroke="#6B7280" strokeWidth="8" />
            <path d="M 20 110 C 20 40 80 40 80 110" fill="none" stroke={INK} strokeWidth="4" />
            <rect x="40" y="20" width="20" height="90" fill="#9CA3AF" stroke={INK} strokeWidth="4" />
            <circle cx="50" cy="20" r="15" fill="#FBBF24" stroke={INK} strokeWidth="4" />
          </g>
        ))}
        <rect x="0" y="0" width="1080" height="30" fill="#1F2937" stroke={INK} strokeWidth="5" />
      </g>

      {/* Floor Plane */}
      <g transform="translate(0, 1350)">
        <rect x="0" y="0" width="1080" height="750" fill="url(#S5_floorGrad)" />
        {/* Horizon Line */}
        <line x1="0" y1="0" x2="1080" y2="0" stroke={INK} strokeWidth="6" />
        {/* Perspective Tiles */}
        <path d="M 540 0 L -200 750 M 540 0 L 200 750 M 540 0 L 540 750 M 540 0 L 880 750 M 540 0 L 1280 750" stroke="#B45309" strokeWidth="4" opacity="0.6" />
        <line x1="0" y1="80" x2="1080" y2="80" stroke="#B45309" strokeWidth="3" opacity="0.6" />
        <line x1="0" y1="200" x2="1080" y2="200" stroke="#B45309" strokeWidth="4" opacity="0.6" />
        <line x1="0" y1="380" x2="1080" y2="380" stroke="#B45309" strokeWidth="5" opacity="0.6" />
        <line x1="0" y1="620" x2="1080" y2="620" stroke="#B45309" strokeWidth="6" opacity="0.6" />
      </g>

      {/* Glowing Vines (Ceiling) */}
      <g transform={`translate(${vineSway}, 0)`}>
        <path d="M 100 -50 Q 150 150 80 300 T 120 500" fill="none" stroke="#064E3B" strokeWidth="12" />
        <path d="M 100 -50 Q 150 150 80 300 T 120 500" fill="none" stroke={INK} strokeWidth="4" />
        <circle cx="130" cy="150" r="12" fill="#38BDF8" stroke={INK} strokeWidth="3" />
        <circle cx="90" cy="300" r="15" fill="#FBBF24" stroke={INK} strokeWidth="3" />
        
        <path d="M 950 -50 Q 850 200 920 400 T 880 650" fill="none" stroke="#064E3B" strokeWidth="14" />
        <path d="M 950 -50 Q 850 200 920 400 T 880 650" fill="none" stroke={INK} strokeWidth="4" />
        <circle cx="880" cy="200" r="14" fill="#FBBF24" stroke={INK} strokeWidth="3" />
        <circle cx="910" cy="400" r="18" fill="#38BDF8" stroke={INK} strokeWidth="3" />
      </g>

      {/* Soft Glowing Lanterns on Balcony */}
      <g transform="translate(150, 1150)">
        <circle cx="0" cy="0" r="100" fill="url(#S5_lanternGlow)" />
        <path d="M -20 20 L 20 20 L 30 -30 L -30 -30 Z" fill="#F59E0B" stroke={INK} strokeWidth="4" />
        <path d="M -10 -30 L 0 -60 L 10 -30 Z" fill="#D97706" stroke={INK} strokeWidth="4" />
      </g>
      <g transform="translate(930, 1150)">
        <circle cx="0" cy="0" r="100" fill="url(#S5_lanternGlow)" />
        <path d="M -20 20 L 20 20 L 30 -30 L -30 -30 Z" fill="#F59E0B" stroke={INK} strokeWidth="4" />
        <path d="M -10 -30 L 0 -60 L 10 -30 Z" fill="#D97706" stroke={INK} strokeWidth="4" />
      </g>

      {/* Character Shadows */}
      <ellipse cx="220" cy="1350" rx="60" ry="15" fill="rgba(20,14,11,0.26)" />
      <ellipse cx="540" cy="1350" rx="60" ry="15" fill="rgba(20,14,11,0.26)" />
      <ellipse cx="860" cy="1350" rx="60" ry="15" fill="rgba(20,14,11,0.26)" />

      {/* Characters */}
      <FrontCartoonPuppet
        character={CAST.classmate_1}
        x={220}
        y={1350}
        scale={0.92}
        facing={1}
        frame={localFrame}
        fps={fps}
        posture="standing"
        expression="closed_happy"
        leftArm="shrug"
        rightArm="shrug"
        leftHeld="none"
        rightHeld="none"
        talking={false}
        emote="none"
      />
      <FrontCartoonPuppet
        character={CAST.hero}
        x={540}
        y={1350}
        scale={0.92}
        facing={1}
        frame={localFrame}
        fps={fps}
        posture="standing"
        expression="happy"
        leftArm="hips"
        rightArm="chest"
        leftHeld="none"
        rightHeld="none"
        talking={false}
        emote="heart"
      />
      <FrontCartoonPuppet
        character={CAST.classmate_2}
        x={860}
        y={1350}
        scale={0.92}
        facing={-1}
        frame={localFrame}
        fps={fps}
        posture="standing"
        expression="smirk"
        leftArm="down"
        rightArm="hips"
        leftHeld="none"
        rightHeld="none"
        talking={false}
        emote="none"
      />

      {/* Foreground Vignette / Framing */}
      <rect x="0" y="-180" width="1080" height="2280" fill="none" stroke="#1E1B4B" strokeWidth="40" opacity="0.3" />
    </g>
  );
};

// ================= SCENE 6 =================
const Scene6 = ({ localFrame, fps, durationFrames, progress, t }) => {
  // Animations
  const earthPulse = 1 + Math.sin(t * 3) * 0.15;
  const scooterFloat = Math.sin(t * 2.5) * 12;
  const dustDrift1 = (t * 15) % 1080;
  const dustDrift2 = -(t * 10) % 1080;
  const starTwinkle1 = 0.5 + Math.sin(t * 4) * 0.5;
  const starTwinkle2 = 0.5 + Math.cos(t * 3) * 0.5;

  return (
    <g id="Scene6">
      <defs>
        {/* Sky Gradient: Midnight Indigo */}
        <linearGradient id="S6_skyGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1E1B4B" />
          <stop offset="60%" stopColor="#312E81" />
          <stop offset="100%" stopColor="#4338CA" />
        </linearGradient>

        {/* Earth Glow: Bright Blue */}
        <radialGradient id="S6_earthGlow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor="#38BDF8" stopOpacity="1" />
          <stop offset="30%" stopColor="#38BDF8" stopOpacity="0.8" />
          <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
        </radialGradient>

        {/* Focal Aura: Warm Gold / Blue mix behind character */}
        <radialGradient id="S6_focalAura" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor="#FBBF24" stopOpacity="0.4" />
          <stop offset="50%" stopColor="#38BDF8" stopOpacity="0.1" />
          <stop offset="100%" stopColor="#1E1B4B" stopOpacity="0" />
        </radialGradient>

        {/* Ground Gradient: Purple Grass */}
        <linearGradient id="S6_groundGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#312E81" />
          <stop offset="40%" stopColor="#1E1B4B" />
          <stop offset="100%" stopColor="#0F0E26" />
        </linearGradient>

        {/* Crystal Gradient */}
        <linearGradient id="S6_crystalGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#312E81" />
        </linearGradient>
      </defs>

      {/* BACKGROUND SKY */}
      <rect x="0" y="-180" width="1080" height="1520" fill="url(#S6_skyGrad)" />

      {/* VAST STARRY COSMOS */}
      <g id="S6_Stars">
        {/* Static Stars */}
        {[...Array(40)].map((_, i) => (
          <circle key={`star_s_${i}`} cx={Math.random() * 1080} cy={Math.random() * 1200 - 100} r={Math.random() * 2 + 1} fill="#FBBF24" opacity={0.6} />
        ))}
        {/* Twinkling Stars 1 */}
        <g opacity={starTwinkle1}>
          {[...Array(20)].map((_, i) => (
            <circle key={`star_t1_${i}`} cx={Math.random() * 1080} cy={Math.random() * 1200 - 100} r={Math.random() * 3 + 1} fill="#38BDF8" />
          ))}
        </g>
        {/* Twinkling Stars 2 */}
        <g opacity={starTwinkle2}>
          {[...Array(20)].map((_, i) => (
            <circle key={`star_t2_${i}`} cx={Math.random() * 1080} cy={Math.random() * 1200 - 100} r={Math.random() * 2.5 + 1} fill="#FFFFFF" />
          ))}
        </g>
      </g>

      {/* SWIRLING COSMIC DUST */}
      <g opacity="0.3">
        <path d="M-200,400 Q300,200 800,500 T1280,300" fill="none" stroke="#38BDF8" strokeWidth="80" filter="blur(40px)" transform={`translate(${dustDrift1}, 0)`} />
        <path d="M-1280,400 Q-780,200 -280,500 T200,300" fill="none" stroke="#38BDF8" strokeWidth="80" filter="blur(40px)" transform={`translate(${dustDrift1}, 0)`} />
        
        <path d="M-200,800 Q400,1000 900,700 T1280,900" fill="none" stroke="#FBBF24" strokeWidth="60" filter="blur(30px)" transform={`translate(${dustDrift2}, 0)`} />
        <path d="M-1280,800 Q-680,1000 -180,700 T200,900" fill="none" stroke="#FBBF24" strokeWidth="60" filter="blur(30px)" transform={`translate(${dustDrift2}, 0)`} />
      </g>

      {/* DISTANT EARTH (Bright Blue Dot) */}
      <g transform={`translate(850, 450) scale(${earthPulse})`}>
        <circle cx="0" cy="0" r="120" fill="url(#S6_earthGlow)" />
        <circle cx="0" cy="0" r="15" fill="#FFFFFF" />
        <circle cx="0" cy="0" r="18" fill="none" stroke="#38BDF8" strokeWidth="4" opacity="0.8" />
      </g>

      {/* FLOATING ISLAND ROCKS IN BACKGROUND */}
      <g fill="#1E1B4B" stroke={INK} strokeWidth="4">
        <path d="M100,200 Q150,180 200,220 Q180,280 120,260 Z" />
        <path d="M800,150 Q880,120 920,180 Q850,220 780,190 Z" />
        <path d="M950,850 Q1020,820 1080,880 L1080,950 Q980,920 920,880 Z" />
      </g>

      {/* FOCAL AURA BEHIND CHARACTER */}
      <circle cx="540" cy="1000" r="600" fill="url(#S6_focalAura)" />

      {/* GROUND PLANE (y=1340 to 2100) */}
      <g id="S6_Ground">
        {/* Base Ground */}
        <rect x="0" y="1340" width="1080" height="760" fill="url(#S6_groundGrad)" stroke={INK} strokeWidth="5" />
        
        {/* Horizon Cliff Edge Details */}
        <path d="M0,1340 Q100,1330 250,1345 T500,1335 T800,1345 T1080,1335" fill="none" stroke={INK} strokeWidth="5" />
        
        {/* Purple Grass Texture Lines */}
        <g stroke="#4338CA" strokeWidth="3" strokeLinecap="round" opacity="0.5">
          {[...Array(30)].map((_, i) => {
            const gx = (i * 47) % 1080;
            const gy = 1360 + (i * 23) % 600;
            return <path key={`grass_${i}`} d={`M${gx},${gy} Q${gx+10},${gy-15} ${gx+20},${gy}`} />;
          })}
        </g>

        {/* Glowing Alien Flowers */}
        {[
          { x: 150, y: 1450, s: 1 },
          { x: 850, y: 1550, s: 1.2 },
          { x: 300, y: 1650, s: 0.8 },
          { x: 950, y: 1400, s: 0.9 }
        ].map((fl, i) => (
          <g key={`flower_${i}`} transform={`translate(${fl.x}, ${fl.y}) scale(${fl.s})`}>
            <path d="M0,0 Q-20,-30 0,-50 Q20,-30 0,0" fill="#312E81" stroke={INK} strokeWidth="3" />
            <path d="M0,0 Q-40,-10 -50,10 Q-20,20 0,0" fill="#312E81" stroke={INK} strokeWidth="3" />
            <path d="M0,0 Q40,-10 50,10 Q20,20 0,0" fill="#312E81" stroke={INK} strokeWidth="3" />
            <circle cx="0" cy="-10" r="12" fill="#FBBF24" stroke={INK} strokeWidth="3" />
            <circle cx="0" cy="-10" r="6" fill="#FFFFFF" opacity={starTwinkle1} />
          </g>
        ))}

        {/* Crystal Shards */}
        <g stroke={INK} strokeWidth="4" strokeLinejoin="round">
          {/* Left Crystal Cluster */}
          <g transform="translate(80, 1380)">
            <polygon points="0,0 -20,-80 10,-100 30,-60" fill="url(#S6_crystalGrad)" />
            <polygon points="10,-100 30,-60 50,-90 40,-120" fill="#38BDF8" />
            <polygon points="0,0 30,-60 50,10" fill="#1E1B4B" />
          </g>
          {/* Right Crystal Cluster */}
          <g transform="translate(920, 1480) scale(1.3)">
            <polygon points="0,0 -15,-60 5,-80 20,-40" fill="url(#S6_crystalGrad)" />
            <polygon points="5,-80 20,-40 35,-70 25,-90" fill="#38BDF8" />
            <polygon points="0,0 20,-40 30,10" fill="#1E1B4B" />
          </g>
        </g>
      </g>

      {/* HOVER-SCOOTER (Parked on the left) */}
      <g id="S6_Scooter">
        {/* Scooter Shadow */}
        <ellipse cx="250" cy="1380" rx="120" ry="25" fill="rgba(20,14,11,0.4)" />
        
        {/* Scooter Body */}
        <g transform={`translate(250, ${1320 + scooterFloat})`}>
          {/* Engine Glow */}
          <ellipse cx="-80" cy="20" rx="30" ry="10" fill="#38BDF8" opacity={0.8 + Math.sin(t*5)*0.2} />
          
          {/* Main Chassis */}
          <path d="M-100,0 C-120,-20 -50,-50 0,-50 C80,-50 120,-10 100,20 C80,40 -80,40 -100,0 Z" fill="#312E81" stroke={INK} strokeWidth="5" />
          
          {/* Seat */}
          <path d="M-40,-50 Q0,-70 40,-50 L30,-30 L-30,-30 Z" fill="#1E1B4B" stroke={INK} strokeWidth="4" />
          
          {/* Handlebars */}
          <path d="M60,-40 L80,-90 L100,-100" fill="none" stroke={INK} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="100" cy="-100" r="8" fill="#FBBF24" stroke={INK} strokeWidth="3" />
          
          {/* Front Headlight */}
          <path d="M100,0 Q120,10 100,20 Z" fill="#FBBF24" stroke={INK} strokeWidth="3" />
          <polygon points="110,10 250,-30 250,50" fill="#FBBF24" opacity="0.15" />
        </g>
      </g>

      {/* CHARACTER CONTACT SHADOW */}
      <ellipse cx="540" cy="1340" rx="110" ry="22" fill="rgba(20,14,11,0.4)" />

      {/* MAIN CHARACTER */}
      <FrontCartoonPuppet 
        character={CAST.hero} 
        x={540} 
        y={1340} 
        scale={1.12} 
        facing={1} 
        frame={localFrame} 
        fps={fps} 
        posture="standing" 
        expression="smirk" 
        leftArm="point_out" 
        rightArm="hips" 
        leftHeld="none" 
        rightHeld="none" 
        talking={true} 
        emote="question" 
      />

      {/* FOREGROUND SILHOUETTE ELEMENTS (Crisp framing) */}
      <g fill="#0F0E26" stroke={INK} strokeWidth="5">
        {/* Left foreground rock/plant */}
        <path d="M-20,2100 L-20,1700 Q50,1650 100,1750 Q180,1800 150,1950 L200,2100 Z" />
        <path d="M50,1700 Q80,1600 120,1650 Q100,1720 80,1750 Z" />
        
        {/* Right foreground rock/plant */}
        <path d="M1100,2100 L1100,1600 Q1000,1550 950,1680 Q850,1750 900,1900 L800,2100 Z" />
        <path d="M1020,1620 Q980,1500 920,1550 Q950,1650 980,1680 Z" />
      </g>
    </g>
  );
};

export const SCENE_RENDERERS = [Scene0, Scene1, Scene2, Scene3, Scene4, Scene5, Scene6];
