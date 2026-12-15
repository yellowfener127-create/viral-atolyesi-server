import React from 'react';
import { interpolate, spring } from 'remotion';
import { PuppetCharacter } from './PuppetCharacter.jsx';
import { FrontCartoonPuppet } from './FrontCartoonPuppet.jsx';
import { ClashSparks, STORY_GROUND_Y } from './ParametricSets.jsx';

const INK = "#261D1A";
const CAST = {
  "hero": {
    "label": "YOU",
    "skinColor": "#F3CFB6",
    "age": "adult",
    "build": "normal",
    "hairStyle": "short",
    "hairColor": "#4A3B32",
    "headwear": "none",
    "headwearColor": "#000000",
    "glasses": "none",
    "facialHair": "none",
    "earrings": false,
    "outfit": "hoodie",
    "topColor": "#3B82F6",
    "innerColor": "#FFFFFF",
    "bottomColor": "#1E293B",
    "shoeColor": "#FFFFFF",
    "accentColor": "#60A5FA",
    "skirtDots": false
  },
  "best_friend": {
    "label": "BEST FRIEND",
    "skinColor": "#E8B896",
    "age": "adult",
    "build": "slim",
    "hairStyle": "spiky",
    "hairColor": "#D97706",
    "headwear": "none",
    "headwearColor": "#000000",
    "glasses": "none",
    "facialHair": "stubble",
    "earrings": true,
    "outfit": "suit",
    "topColor": "#F8FAFC",
    "innerColor": "#0F172A",
    "bottomColor": "#F8FAFC",
    "shoeColor": "#0F172A",
    "accentColor": "#EAB308",
    "skirtDots": false
  },
  "mom": {
    "label": "MOM",
    "skinColor": "#F3CFB6",
    "age": "elder",
    "build": "slim",
    "hairStyle": "bob",
    "hairColor": "#9CA3AF",
    "headwear": "none",
    "headwearColor": "#000000",
    "glasses": "round",
    "facialHair": "none",
    "earrings": true,
    "outfit": "cardigan",
    "topColor": "#EC4899",
    "innerColor": "#FCE7F3",
    "bottomColor": "#4B5563",
    "shoeColor": "#1F2937",
    "accentColor": "#FBCFE8",
    "skirtDots": false
  },
  "dad": {
    "label": "DAD",
    "skinColor": "#F3CFB6",
    "age": "elder",
    "build": "stocky",
    "hairStyle": "elder_balding",
    "hairColor": "#6B7280",
    "headwear": "none",
    "headwearColor": "#000000",
    "glasses": "square",
    "facialHair": "mustache",
    "earrings": false,
    "outfit": "jacket",
    "topColor": "#059669",
    "innerColor": "#D1FAE5",
    "bottomColor": "#78350F",
    "shoeColor": "#451A03",
    "accentColor": "#34D399",
    "skirtDots": false
  },
  "bodyguard": {
    "label": "BODYGUARD",
    "skinColor": "#8B5CF6",
    "age": "adult",
    "build": "stocky",
    "hairStyle": "buzz",
    "hairColor": "#111827",
    "headwear": "none",
    "headwearColor": "#000000",
    "glasses": "sunglasses",
    "facialHair": "beard",
    "earrings": false,
    "outfit": "suit",
    "topColor": "#111827",
    "innerColor": "#FFFFFF",
    "bottomColor": "#111827",
    "shoeColor": "#000000",
    "accentColor": "#4B5563",
    "skirtDots": false
  }
};

// ================= SCENE 0 =================
const Scene0 = ({ localFrame, fps, durationFrames, progress, t }) => {
  const INK = "#140E0B";
  const glowOpacity = 0.5 + 0.15 * Math.sin(t * 3);
  const plantSway = Math.sin(t * 2) * 2;

  return (
    <g id="Scene0">
      <defs>
        <radialGradient id="s0_sconce_glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFF9D2" stopOpacity={glowOpacity} />
          <stop offset="50%" stopColor="#FFF9D2" stopOpacity={glowOpacity * 0.5} />
          <stop offset="100%" stopColor="#FFF9D2" stopOpacity="0" />
        </radialGradient>
        <pattern id="s0_terrazzo" width="80" height="80" patternUnits="userSpaceOnUse">
          <rect width="80" height="80" fill="#E8DCC4" />
          <polygon points="10,10 18,5 25,15 15,20" fill="#8C7A6B" />
          <circle cx="50" cy="25" r="4" fill="#D9A05B" />
          <polygon points="60,60 75,55 65,75" fill="#5C6B73" />
          <circle cx="20" cy="65" r="5" fill="#A64B42" />
          <polygon points="35,40 45,35 50,45 40,50" fill="#8C7A6B" />
          <circle cx="70" cy="10" r="3" fill="#4A7C59" />
        </pattern>
      </defs>

      {/* BACKGROUND WALLS */}
      {/* Full overscan background rect (Apartment Interior Wall) */}
      <rect x="-180" y="-180" width="1440" height="2280" fill="#7A8B8E" stroke={INK} strokeWidth="4" />
      
      {/* Hallway Wall (Right) */}
      <rect x="450" y="-180" width="810" height="1530" fill="#F4EFE6" stroke={INK} strokeWidth="4" />
      
      {/* Hallway Baseboard */}
      <rect x="450" y="1270" width="810" height="80" fill="#D4C5B0" stroke={INK} strokeWidth="4" />
      <line x1="450" y1="1290" x2="1260" y2="1290" stroke={INK} strokeWidth="2" opacity="0.3" />

      {/* ARCHITECTURE: DOOR & FRAME */}
      {/* Outer Door Frame Molding */}
      <rect x="40" y="120" width="410" height="1230" fill="#5C4033" stroke={INK} strokeWidth="4" />
      {/* Inner Door Opening (Apartment Wallpaper) */}
      <rect x="70" y="150" width="350" height="1200" fill="#6B7E82" stroke={INK} strokeWidth="4" />
      
      {/* The Open Wooden Door (Swung left into apartment) */}
      <path d="M 70 150 L -120 80 L -120 1450 L 70 1350 Z" fill="#8B5A2B" stroke={INK} strokeWidth="4" />
      {/* Door Panels */}
      <path d="M 50 210 L -90 150 L -90 600 L 50 680 Z" fill="#704822" stroke={INK} strokeWidth="3" />
      <path d="M 50 740 L -90 650 L -90 1330 L 50 1260 Z" fill="#704822" stroke={INK} strokeWidth="3" />
      {/* Door Handle */}
      <circle cx="30" cy="710" r="12" fill="#D4AF37" stroke={INK} strokeWidth="3" />

      {/* PROPS: APARTMENT INTERIOR */}
      {/* Coat Rack */}
      <g transform="translate(130, 1350)">
        <ellipse cx="0" cy="0" rx="45" ry="15" fill="rgba(20,14,11,0.26)" />
        <rect x="-8" y="-750" width="16" height="750" fill="#4A332A" stroke={INK} strokeWidth="4" />
        {/* Hooks */}
        <path d="M -8 -700 Q -40 -720 -50 -680" fill="none" stroke={INK} strokeWidth="4" />
        <path d="M 8 -680 Q 40 -700 50 -660" fill="none" stroke={INK} strokeWidth="4" />
        {/* Hanging Coat */}
        <path d="M -30 -680 L 20 -680 L 35 -400 L -45 -400 Z" fill="#3A5A40" stroke={INK} strokeWidth="4" />
        {/* Umbrella */}
        <path d="M 25 -350 L 45 0" stroke={INK} strokeWidth="5" />
        <path d="M 15 -350 L 55 -350 L 35 -500 Z" fill="#A64B42" stroke={INK} strokeWidth="4" />
        <path d="M 35 -500 Q 45 -520 55 -500" fill="none" stroke={INK} strokeWidth="4" />
      </g>

      {/* PROPS: HALLWAY */}
      {/* Apartment Number Plate '4B' */}
      <rect x="490" y="520" width="90" height="70" rx="8" fill="#D4AF37" stroke={INK} strokeWidth="4" />
      <rect x="495" y="525" width="80" height="60" rx="5" fill="none" stroke={INK} strokeWidth="2" opacity="0.5" />
      <text x="535" y="570" fontFamily="serif" fontSize="42" fontWeight="bold" fill={INK} textAnchor="middle">4B</text>

      {/* Hallway Wall Sconce */}
      <circle cx="780" cy="420" r="280" fill="url(#s0_sconce_glow)" />
      <path d="M 740 420 L 820 420 L 795 480 L 765 480 Z" fill="#F0F0F0" stroke={INK} strokeWidth="4" />
      <rect x="770" y="480" width="20" height="40" rx="4" fill="#A0A0A0" stroke={INK} strokeWidth="4" />
      <path d="M 740 420 Q 780 400 820 420" fill="#E0E0E0" stroke={INK} strokeWidth="4" />

      {/* FLOOR PLANE */}
      {/* Apartment Wood Floor */}
      <rect x="-180" y="1350" width="630" height="750" fill="#A07855" stroke={INK} strokeWidth="5" />
      <line x1="120" y1="1350" x2="40" y2="2100" stroke={INK} strokeWidth="3" opacity="0.4" />
      <line x1="240" y1="1350" x2="160" y2="2100" stroke={INK} strokeWidth="3" opacity="0.4" />
      <line x1="360" y1="1350" x2="280" y2="2100" stroke={INK} strokeWidth="3" opacity="0.4" />
      
      {/* Hallway Terrazzo Floor */}
      <rect x="450" y="1350" width="810" height="750" fill="url(#s0_terrazzo)" stroke={INK} strokeWidth="5" />
      
      {/* Horizon / Ground Line */}
      <line x1="-180" y1="1350" x2="1260" y2="1350" stroke={INK} strokeWidth="5" />

      {/* Welcome Doormat */}
      <g transform="translate(260, 1370)">
        <path d="M 60 0 L 320 0 L 380 90 L 0 90 Z" fill="#4A4A4A" stroke={INK} strokeWidth="4" />
        <path d="M 70 10 L 310 10 L 360 80 L 20 80 Z" fill="#5A5A5A" stroke={INK} strokeWidth="2" />
        <text x="190" y="65" fontFamily="sans-serif" fontSize="38" fontWeight="900" fill="#E8DCC4" textAnchor="middle" transform="scale(1, 0.65)">WELCOME</text>
      </g>

      {/* Potted Snake Plant */}
      <g transform="translate(980, 1350)">
        <ellipse cx="0" cy="0" rx="55" ry="18" fill="rgba(20,14,11,0.26)" />
        <g transform={`rotate(${plantSway})`}>
          <path d="M 0 -120 Q -40 -280 -15 -400 Q 15 -250 0 -120 Z" fill="#4A7C59" stroke={INK} strokeWidth="4" />
          <path d="M -15 -120 Q -70 -220 -60 -340 Q -25 -200 -15 -120 Z" fill="#3E6B4D" stroke={INK} strokeWidth="4" />
          <path d="M 15 -120 Q 70 -240 50 -360 Q 25 -210 15 -120 Z" fill="#5C8F6B" stroke={INK} strokeWidth="4" />
          <path d="M -5 -120 Q -30 -200 -35 -280 Q -10 -180 -5 -120 Z" fill="#75A882" stroke={INK} strokeWidth="3" />
          <path d="M 5 -120 Q 30 -190 35 -260 Q 10 -170 5 -120 Z" fill="#75A882" stroke={INK} strokeWidth="3" />
        </g>
        {/* Pot */}
        <path d="M -45 -120 L 45 -120 L 30 0 L -30 0 Z" fill="#E3E3E3" stroke={INK} strokeWidth="4" />
        <rect x="-50" y="-140" width="100" height="20" rx="4" fill="#F4F4F4" stroke={INK} strokeWidth="4" />
        <path d="M -30 0 L 30 0" stroke={INK} strokeWidth="4" />
      </g>

      {/* CHARACTER SHADOWS */}
      <ellipse cx="220" cy="1350" rx="65" ry="20" fill="rgba(20,14,11,0.26)" />
      <ellipse cx="540" cy="1350" rx="65" ry="20" fill="rgba(20,14,11,0.26)" />
      <ellipse cx="860" cy="1350" rx="70" ry="22" fill="rgba(20,14,11,0.26)" />

      {/* CHARACTERS */}
      <FrontCartoonPuppet 
        character={CAST.hero} 
        x={220} 
        y={1350} 
        scale={0.92} 
        facing={1} 
        frame={localFrame} 
        fps={fps} 
        posture="standing" 
        expression="shocked" 
        leftArm="raise" 
        rightArm="down" 
        leftHeld="none" 
        rightHeld="none" 
        talking={false} 
        emote="question" 
      />
      <FrontCartoonPuppet 
        character={CAST.best_friend} 
        x={540} 
        y={1350} 
        scale={0.92} 
        facing={-1} 
        frame={localFrame} 
        fps={fps} 
        posture="standing" 
        expression="smug" 
        leftArm="hold_item" 
        rightArm="hips" 
        leftHeld="briefcase" 
        rightHeld="none" 
        itemText="$100M" 
        talking={true} 
        emote="dollar_spark" 
      />
      <FrontCartoonPuppet 
        character={CAST.bodyguard} 
        x={860} 
        y={1350} 
        scale={0.92} 
        facing={-1} 
        frame={localFrame} 
        fps={fps} 
        posture="standing" 
        expression="neutral" 
        leftArm="chest" 
        rightArm="down" 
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
  const sunPulse = Math.sin(t * 1.5) * 0.1 + 0.9;
  const doorSway = Math.sin(t * 0.5) * 2;

  const S1_DUST = Array.from({ length: 25 }).map((_, i) => ({
    x: (i * 137) % 1440 - 180,
    y: (i * 251) % 2280 - 180,
    s: (i % 3) + 1.5,
    sp: ((i % 5) + 5) / 10,
    off: i * 0.5
  }));

  return (
    <g id="Scene1">
      <defs>
        <linearGradient id="S1_sunbeam" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFF4D4" stopOpacity="0.6" />
          <stop offset="60%" stopColor="#FFF4D4" stopOpacity="0.1" />
          <stop offset="100%" stopColor="#FFF4D4" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="S1_mirrorGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#E0F2F7" />
          <stop offset="50%" stopColor="#BFE6F0" />
          <stop offset="100%" stopColor="#99D6E6" />
        </linearGradient>
        <radialGradient id="S1_hallwayLight" cx="50%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#FFF0C2" />
          <stop offset="100%" stopColor="#C2A882" />
        </radialGradient>
      </defs>

      {/* BACKGROUND WALL */}
      <rect x="-180" y="-180" width="1440" height="2280" fill="#EAE0D5" />

      {/* HALLWAY (OPEN DOORWAY) */}
      <g id="S1_hallway" transform="translate(620, 380)">
        {/* Hallway Depth */}
        <rect x="0" y="0" width="340" height="980" fill="url(#S1_hallwayLight)" stroke={INK} strokeWidth="4.5" />
        {/* Hallway Baseboard */}
        <rect x="0" y="940" width="340" height="40" fill="#A89078" stroke={INK} strokeWidth="4.5" />
        {/* Hallway Painting */}
        <rect x="80" y="200" width="120" height="160" fill="#8B5A42" stroke={INK} strokeWidth="4.5" />
        <rect x="90" y="210" width="100" height="140" fill="#D4C3B3" />
        <circle cx="140" cy="280" r="30" fill="#6B8E23" opacity="0.6" />
        {/* Elevator / Distant Door */}
        <rect x="220" y="340" width="120" height="600" fill="#8C7A6B" stroke={INK} strokeWidth="4.5" />
        <line x1="280" y1="340" x2="280" y2="940" stroke={INK} strokeWidth="3" />
      </g>

      {/* THE DOOR (Swung Open) */}
      <g id="S1_door" transform={`translate(960, 380) rotate(${doorSway})`}>
        <path d="M0,0 L120,-40 L120,940 L0,980 Z" fill="#D9C5B2" stroke={INK} strokeWidth="4.5" />
        {/* Door Panels */}
        <path d="M20,40 L100,10 L100,400 L20,440 Z" fill="#CBB5A1" stroke={INK} strokeWidth="3" />
        <path d="M20,480 L100,450 L100,880 L20,920 Z" fill="#CBB5A1" stroke={INK} strokeWidth="3" />
        {/* Doorknob */}
        <circle cx="90" cy="480" r="12" fill="#E5B94E" stroke={INK} strokeWidth="3" />
      </g>

      {/* BASEBOARD */}
      <rect x="-180" y="1320" width="1440" height="40" fill="#C4A484" stroke={INK} strokeWidth="5" />

      {/* FLOOR PLANE */}
      <g id="S1_floor">
        <rect x="-180" y="1360" width="1440" height="740" fill="#B8865C" />
        {/* Perspective Wood Planks */}
        {Array.from({ length: 20 }).map((_, i) => {
          const startX = i * 72 - 180;
          const endX = i * 140 - 600;
          return (
            <line key={`plank-${i}`} x1={startX} y1={1360} x2={endX} y2={2100} stroke="#96653F" strokeWidth="4" />
          );
        })}
        {/* Horizontal Seams */}
        <line x1="-180" y1="1480" x2="1260" y2="1480" stroke="#96653F" strokeWidth="3" opacity="0.6" />
        <line x1="-180" y1="1650" x2="1260" y2="1650" stroke="#96653F" strokeWidth="3" opacity="0.6" />
        <line x1="-180" y1="1880" x2="1260" y2="1880" stroke="#96653F" strokeWidth="3" opacity="0.6" />
      </g>

      {/* RUG */}
      <g id="S1_rug" transform="translate(140, 1380)">
        <polygon points="0,0 800,0 900,200 -100,200" fill="#90323D" stroke={INK} strokeWidth="4.5" />
        <polygon points="20,20 780,20 860,180 -60,180" fill="#D9CAB3" stroke={INK} strokeWidth="3" />
        <polygon points="40,40 760,40 820,160 -20,160" fill="#90323D" />
      </g>

      {/* WINDOW (Left Side) */}
      <g id="S1_window" transform="translate(-40, 250)">
        <rect x="0" y="0" width="220" height="550" fill="#FFF" stroke={INK} strokeWidth="4.5" />
        <rect x="20" y="20" width="180" height="510" fill="#87CEEB" stroke={INK} strokeWidth="4.5" />
        {/* Tree Outside */}
        <circle cx="100" cy="400" r="60" fill="#2E8B57" />
        <circle cx="60" cy="450" r="50" fill="#228B22" />
        <circle cx="150" cy="480" r="70" fill="#006400" />
        {/* Window Panes */}
        <line x1="20" y1="275" x2="200" y2="275" stroke={INK} strokeWidth="4.5" />
        <line x1="110" y1="20" x2="110" y2="530" stroke={INK} strokeWidth="4.5" />
        {/* Curtains */}
        <path d="M0,-20 Q80,100 40,550 L0,550 Z" fill="#E07A5F" stroke={INK} strokeWidth="4.5" />
      </g>

      {/* WALL PROPS */}
      {/* Wall Mirror */}
      <g id="S1_mirror" transform="translate(200, 450)">
        <ellipse cx="80" cy="160" rx="70" ry="140" fill="url(#S1_mirrorGrad)" stroke={INK} strokeWidth="4.5" />
        <ellipse cx="80" cy="160" rx="60" ry="130" fill="none" stroke="#FFF" strokeWidth="2" opacity="0.5" />
        {/* Reflection Lines */}
        <line x1="40" y1="80" x2="100" y2="40" stroke="#FFF" strokeWidth="4" opacity="0.6" />
        <line x1="30" y1="120" x2="120" y2="60" stroke="#FFF" strokeWidth="4" opacity="0.6" />
      </g>

      {/* Framed Family Photo */}
      <g id="S1_photo" transform="translate(400, 550)">
        <rect x="0" y="0" width="160" height="120" fill="#5C4033" stroke={INK} strokeWidth="4.5" />
        <rect x="15" y="15" width="130" height="90" fill="#F4F1DE" stroke={INK} strokeWidth="3" />
        {/* Abstract Family Figures */}
        <circle cx="50" cy="50" r="12" fill="#3D5A80" />
        <rect x="40" y="65" width="20" height="30" fill="#3D5A80" rx="5" />
        <circle cx="80" cy="65" r="8" fill="#E07A5F" />
        <rect x="75" y="75" width="10" height="20" fill="#E07A5F" rx="3" />
        <circle cx="110" cy="55" r="10" fill="#81B29A" />
        <rect x="102" y="68" width="16" height="27" fill="#81B29A" rx="4" />
      </g>

      {/* Light Switch */}
      <g id="S1_switch" transform="translate(560, 820)">
        <rect x="0" y="0" width="36" height="56" fill="#FDFDFF" stroke={INK} strokeWidth="3" rx="4" />
        <rect x="12" y="12" width="12" height="14" fill="#D3D3D3" stroke={INK} strokeWidth="2" />
        <rect x="12" y="30" width="12" height="14" fill="#FFF" stroke={INK} strokeWidth="2" />
      </g>

      {/* FURNITURE */}
      {/* Small Table with Keys Bowl */}
      <g id="S1_table" transform="translate(180, 1050)">
        {/* Table Shadow */}
        <ellipse cx="100" cy="310" rx="90" ry="20" fill="rgba(20,14,11,0.26)" />
        {/* Table Legs */}
        <rect x="20" y="40" width="16" height="270" fill="#4A3728" stroke={INK} strokeWidth="4.5" />
        <rect x="164" y="40" width="16" height="270" fill="#4A3728" stroke={INK} strokeWidth="4.5" />
        {/* Table Top */}
        <rect x="0" y="0" width="200" height="40" fill="#6B4E31" stroke={INK} strokeWidth="4.5" rx="5" />
        {/* Keys Bowl */}
        <path d="M60,0 C60,-30 140,-30 140,0 Z" fill="#D4A373" stroke={INK} strokeWidth="4.5" />
        {/* Keys */}
        <circle cx="85" cy="-15" r="6" fill="#C0C0C0" stroke={INK} strokeWidth="2" />
        <path d="M90,-15 L110,-5 L110,-1 L105,-1 L105,3 L100,3 L100,-5 Z" fill="#C0C0C0" stroke={INK} strokeWidth="2" />
      </g>

      {/* Shoe Rack */}
      <g id="S1_shoerack" transform="translate(420, 1180)">
        {/* Shadow */}
        <ellipse cx="90" cy="180" rx="100" ry="20" fill="rgba(20,14,11,0.26)" />
        {/* Shelves */}
        <rect x="0" y="140" width="180" height="15" fill="#8B7355" stroke={INK} strokeWidth="4.5" />
        <rect x="0" y="80" width="180" height="15" fill="#8B7355" stroke={INK} strokeWidth="4.5" />
        {/* Sides */}
        <rect x="10" y="60" width="15" height="120" fill="#5C4A3D" stroke={INK} strokeWidth="4.5" />
        <rect x="155" y="60" width="15" height="120" fill="#5C4A3D" stroke={INK} strokeWidth="4.5" />
        {/* Shoes */}
        <path d="M30,140 C30,120 70,120 70,140 Z" fill="#3D5A80" stroke={INK} strokeWidth="3" />
        <path d="M80,140 C80,120 120,120 120,140 Z" fill="#E07A5F" stroke={INK} strokeWidth="3" />
        <path d="M40,80 C40,65 75,65 75,80 Z" fill="#81B29A" stroke={INK} strokeWidth="3" />
      </g>

      {/* POTTED PLANT */}
      <g id="S1_plant" transform="translate(100, 1150)">
        {/* Shadow */}
        <ellipse cx="60" cy="210" rx="40" ry="15" fill="rgba(20,14,11,0.26)" />
        {/* Leaves */}
        <path d="M60,100 Q20,20 0,60 Q40,100 60,100 Z" fill="#4CAF50" stroke={INK} strokeWidth="3" />
        <path d="M60,100 Q100,0 120,40 Q80,100 60,100 Z" fill="#388E3C" stroke={INK} strokeWidth="3" />
        <path d="M60,100 Q0,80 20,120 Q60,120 60,100 Z" fill="#2E7D32" stroke={INK} strokeWidth="3" />
        <path d="M60,100 Q120,80 100,120 Q60,120 60,100 Z" fill="#4CAF50" stroke={INK} strokeWidth="3" />
        <path d="M60,100 Q40,0 60,20 Q80,0 60,100 Z" fill="#81C784" stroke={INK} strokeWidth="3" />
        {/* Pot */}
        <path d="M30,100 L90,100 L80,210 L40,210 Z" fill="#D4A373" stroke={INK} strokeWidth="4.5" />
        <rect x="25" y="100" width="70" height="20" fill="#FAEDCD" stroke={INK} strokeWidth="4.5" rx="3" />
      </g>

      {/* CHARACTER SHADOWS */}
      <ellipse cx={320} cy={1450} rx={75} ry={20} fill="rgba(20,14,11,0.26)" />
      <ellipse cx={760} cy={1450} rx={75} ry={20} fill="rgba(20,14,11,0.26)" />

      {/* CHARACTERS */}
      <FrontCartoonPuppet 
        character={CAST.best_friend} 
        x={760} 
        y={1450} 
        scale={1.02} 
        facing={-1} 
        frame={localFrame} 
        fps={fps} 
        posture="standing" 
        expression="smirk" 
        leftArm="shrug" 
        rightArm="shrug" 
        leftHeld="none" 
        rightHeld="none" 
        talking={false} 
        emote="none" 
      />

      <FrontCartoonPuppet 
        character={CAST.hero} 
        x={320} 
        y={1450} 
        scale={1.02} 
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
        emote="music" 
      />

      {/* SUNLIGHT BEAM OVERLAY */}
      <polygon 
        points="180,250 1080,1100 1080,2100 -50,2100" 
        fill="url(#S1_sunbeam)" 
        opacity={0.4 * sunPulse} 
        style={{ mixBlendMode: 'overlay' }} 
        pointerEvents="none"
      />

      {/* FLOATING DUST MOTES */}
      <g id="S1_dustMotes" pointerEvents="none">
        {S1_DUST.map((mote, i) => {
          const currentY = mote.y - ((t * mote.sp * 30) % 1000);
          const currentX = mote.x + Math.sin(t * mote.sp + mote.off) * 30;
          const opacity = 0.3 + Math.sin(t * mote.sp * 2 + mote.off) * 0.2;
          return (
            <circle
              key={`mote-${i}`}
              cx={currentX}
              cy={currentY > -100 ? currentY : currentY + 1000}
              r={mote.s}
              fill="#FFF"
              opacity={opacity}
            />
          );
        })}
      </g>
    </g>
  );
};

// ================= SCENE 2 =================
const Scene2 = ({ localFrame, fps, durationFrames, progress, t }) => {
  const S2_INK = "#261D1A";
  
  // Animations
  const cloudOffset1 = (t * 12) % 1200;
  const cloudOffset2 = (t * 8) % 1200;
  const bannerSwing = Math.sin(t * 2.5) * 6;
  const sunRayRotate = t * 10;
  const awningFlap = Math.sin(t * 4) * 0.02;

  return (
    <g id="scene2">
      <defs>
        <linearGradient id="s2_sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#4facfe" />
          <stop offset="100%" stopColor="#80d0c7" />
        </linearGradient>
        <linearGradient id="s2_carpet" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#D90429" />
          <stop offset="100%" stopColor="#8D0801" />
        </linearGradient>
        <linearGradient id="s2_window" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#E0FBFC" />
          <stop offset="50%" stopColor="#98C1D9" />
          <stop offset="100%" stopColor="#E0FBFC" />
        </linearGradient>
        <pattern id="s2_brick" width="80" height="40" patternUnits="userSpaceOnUse">
          <rect width="80" height="40" fill="#FFD1DC" />
          <path d="M0,20 H80 M40,0 V20 M0,20 V40 M80,20 V40" stroke="#F4A261" strokeWidth="2" fill="none" opacity="0.5"/>
        </pattern>
        <pattern id="s2_asphalt" width="100" height="100" patternUnits="userSpaceOnUse">
          <rect width="100" height="100" fill="#4A4E69" />
          <circle cx="20" cy="20" r="2" fill="#22223B" opacity="0.3" />
          <circle cx="70" cy="60" r="3" fill="#22223B" opacity="0.3" />
          <circle cx="40" cy="90" r="1.5" fill="#22223B" opacity="0.3" />
          <circle cx="90" cy="10" r="2.5" fill="#22223B" opacity="0.3" />
        </pattern>
      </defs>

      {/* BACKGROUND SKY */}
      <rect x="-180" y="-180" width="1440" height="2280" fill="url(#s2_sky)" />

      {/* SUN & RAYS */}
      <g transform={`translate(850, 150)`}>
        <g transform={`rotate(${sunRayRotate})`}>
          {[...Array(12)].map((_, i) => (
            <polygon key={i} points="-10,-150 10,-150 0,-250" fill="#FFD700" opacity="0.4" transform={`rotate(${i * 30})`} />
          ))}
        </g>
        <circle cx="0" cy="0" r="80" fill="#FFD700" opacity="0.9" />
      </g>

      {/* CLOUDS */}
      <g fill="#FFFFFF" opacity="0.8">
        <path d="M -200,250 Q -150,200 -100,250 Q -50,220 0,260 Q -50,300 -100,280 Q -150,300 -200,250 Z" transform={`translate(${cloudOffset1}, 0)`} />
        <path d="M -400,150 Q -360,110 -320,150 Q -280,130 -240,160 Q -280,190 -320,170 Q -360,190 -400,150 Z" transform={`translate(${cloudOffset2}, 0)`} />
      </g>

      {/* DISTANT CITYSCAPE */}
      <path d="M-180,1370 L-180,1000 L150,1000 L150,900 L300,900 L300,1100 L450,1100 L450,950 L600,950 L600,1050 L800,1050 L800,850 L950,850 L950,1150 L1260,1150 L1260,1370 Z" fill="#BDE0FE" opacity="0.6" stroke={S2_INK} strokeWidth="3" />

      {/* MAIN STOREFRONT BUILDING */}
      <rect x="80" y="400" width="920" height="970" fill="url(#s2_brick)" stroke={S2_INK} strokeWidth="5" />
      
      {/* STORE ROOF CORNICE */}
      <rect x="60" y="360" width="960" height="40" fill="#F4A261" stroke={S2_INK} strokeWidth="5" />
      <rect x="70" y="340" width="940" height="20" fill="#E76F51" stroke={S2_INK} strokeWidth="5" />

      {/* STORE DOOR */}
      <rect x="750" y="920" width="200" height="450" fill="#264653" stroke={S2_INK} strokeWidth="5" />
      <rect x="770" y="940" width="160" height="200" fill="url(#s2_window)" stroke={S2_INK} strokeWidth="4" />
      <circle cx="780" cy="1180" r="10" fill="#E9C46A" stroke={S2_INK} strokeWidth="3" />

      {/* FLAPPING STORE BANNER */}
      <g transform={`translate(100, 450) rotate(${bannerSwing})`}>
        <rect x="0" y="0" width="100" height="280" fill="#2A9D8F" stroke={S2_INK} strokeWidth="4" />
        <polygon points="0,280 50,230 100,280" fill="url(#s2_brick)" />
        <polygon points="0,280 50,230 100,280" fill="#FFD1DC" />
        <path d="M0,280 L50,230 L100,280" fill="none" stroke={S2_INK} strokeWidth="4" />
        <text x="50" y="140" fill="#FFF" fontSize="36" fontWeight="900" textAnchor="middle" transform="rotate(90, 50, 140)" letterSpacing="4">FRESH</text>
      </g>

      {/* FRUIT STALL WINDOW */}
      <rect x="150" y="800" width="500" height="350" fill="url(#s2_window)" stroke={S2_INK} strokeWidth="5" />
      <line x1="150" y1="975" x2="650" y2="975" stroke={S2_INK} strokeWidth="4" opacity="0.5" />
      <line x1="400" y1="800" x2="400" y2="1150" stroke={S2_INK} strokeWidth="4" opacity="0.5" />

      {/* AWNING */}
      <g transform={`scale(1, ${1 + awningFlap})`} transform-origin="400 750">
        <path d="M110,800 L690,800 L650,650 L150,650 Z" fill="#FFF" stroke={S2_INK} strokeWidth="5" />
        <path d="M150,800 L250,800 L230,650 L150,650 Z" fill="#E63946" stroke={S2_INK} strokeWidth="3" />
        <path d="M350,800 L450,800 L430,650 L370,650 Z" fill="#E63946" stroke={S2_INK} strokeWidth="3" />
        <path d="M550,800 L650,800 L610,650 L570,650 Z" fill="#E63946" stroke={S2_INK} strokeWidth="3" />
        <path d="M110,800 Q160,830 210,800 Q260,830 310,800 Q360,830 410,800 Q460,830 510,800 Q560,830 610,800 Q660,830 690,800" fill="none" stroke={S2_INK} strokeWidth="5" />
      </g>

      {/* GROUND PLANE */}
      <rect x="-180" y="1370" width="1440" height="150" fill="#D3D3D3" stroke={S2_INK} strokeWidth="5" />
      <line x1="-180" y1="1390" x2="1260" y2="1390" stroke="#FFFFFF" strokeWidth="3" opacity="0.6" />
      <line x1="-180" y1="1520" x2="1260" y2="1520" stroke={S2_INK} strokeWidth="5" />
      <rect x="-180" y="1520" width="1440" height="580" fill="url(#s2_asphalt)" />
      
      {/* RED VIP CARPET */}
      <path d="M 660,1370 L 860,1370 L 1180,2100 L 350,2100 Z" fill="url(#s2_carpet)" stroke={S2_INK} strokeWidth="5" />
      <path d="M 680,1370 L 840,1370 L 1130,2100 L 420,2100 Z" fill="none" stroke="#FFB703" strokeWidth="4" strokeDasharray="15,10" opacity="0.8" />

      {/* BACKGROUND PROPS */}
      <g transform="translate(180, 1150)">
        <rect x="0" y="120" width="140" height="100" fill="#E9C46A" stroke={S2_INK} strokeWidth="4" />
        <line x1="0" y1="150" x2="140" y2="150" stroke={S2_INK} strokeWidth="3" />
        <line x1="0" y1="180" x2="140" y2="180" stroke={S2_INK} strokeWidth="3" />
        <rect x="10" y="20" width="120" height="100" fill="#E9C46A" stroke={S2_INK} strokeWidth="4" />
        <line x1="10" y1="50" x2="130" y2="50" stroke={S2_INK} strokeWidth="3" />
        <line x1="10" y1="80" x2="130" y2="80" stroke={S2_INK} strokeWidth="3" />
        <circle cx="30" cy="20" r="15" fill="#F4A261" stroke={S2_INK} strokeWidth="3" />
        <circle cx="65" cy="15" r="15" fill="#F4A261" stroke={S2_INK} strokeWidth="3" />
        <circle cx="100" cy="20" r="15" fill="#F4A261" stroke={S2_INK} strokeWidth="3" />
      </g>

      <g transform="translate(340, 1220)">
        <rect x="0" y="50" width="140" height="100" fill="#E9C46A" stroke={S2_INK} strokeWidth="4" />
        <line x1="0" y1="80" x2="140" y2="80" stroke={S2_INK} strokeWidth="3" />
        <line x1="0" y1="110" x2="140" y2="110" stroke={S2_INK} strokeWidth="3" />
        <circle cx="30" cy="50" r="15" fill="#E63946" stroke={S2_INK} strokeWidth="3" />
        <circle cx="70" cy="45" r="15" fill="#E63946" stroke={S2_INK} strokeWidth="3" />
        <circle cx="110" cy="50" r="15" fill="#E63946" stroke={S2_INK} strokeWidth="3" />
        <g transform="translate(15, 60) rotate(-15)">
          <rect x="0" y="0" width="110" height="40" fill="#FFF" stroke={S2_INK} strokeWidth="4" />
          <text x="55" y="28" fill="#D90429" fontSize="24" fontWeight="900" textAnchor="middle">SOLD!</text>
        </g>
      </g>

      {/* Street Lamp */}
      <g transform="translate(80, 1370)">
        <ellipse cx="0" cy="0" rx="45" ry="15" fill="rgba(20,14,11,0.26)" />
        <rect x="-15" y="-700" width="30" height="700" fill="#264653" stroke={S2_INK} strokeWidth="5" />
        <rect x="-25" y="-50" width="50" height="50" fill="#2A9D8F" stroke={S2_INK} strokeWidth="5" />
        <path d="M-40,-700 L40,-700 L20,-750 L-20,-750 Z" fill="#2A9D8F" stroke={S2_INK} strokeWidth="5" />
        <circle cx="0" cy="-780" r="40" fill="#FFD700" stroke={S2_INK} strokeWidth="5" />
        <circle cx="0" cy="-780" r="25" fill="#FFF" opacity="0.8" />
      </g>

      {/* Fire Hydrant */}
      <g transform="translate(980, 1370)">
        <ellipse cx="0" cy="0" rx="40" ry="12" fill="rgba(20,14,11,0.26)" />
        <rect x="-25" y="-90" width="50" height="90" fill="#E63946" stroke={S2_INK} strokeWidth="5" />
        <rect x="-35" y="-110" width="70" height="20" fill="#D90429" stroke={S2_INK} strokeWidth="5" />
        <circle cx="0" cy="-110" r="20" fill="#E63946" stroke={S2_INK} strokeWidth="5" />
        <rect x="-45" y="-60" width="20" height="20" fill="#D90429" stroke={S2_INK} strokeWidth="4" />
        <rect x="25" y="-60" width="20" height="20" fill="#D90429" stroke={S2_INK} strokeWidth="4" />
      </g>

      {/* CHARACTER SHADOWS */}
      <ellipse cx="320" cy="1370" rx="70" ry="18" fill="rgba(20,14,11,0.26)" />
      <ellipse cx="760" cy="1370" rx="70" ry="18" fill="rgba(20,14,11,0.26)" />

      {/* CHARACTERS */}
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
        leftArm="head_scratch" 
        rightArm="down" 
        leftHeld="none" 
        rightHeld="none" 
        talking={false} 
        emote="sweat" 
      />
      
      <FrontCartoonPuppet 
        character={CAST.best_friend} 
        x={760} 
        y={1370} 
        scale={1.02} 
        facing={-1} 
        frame={localFrame} 
        fps={fps} 
        posture="standing" 
        expression="happy" 
        leftArm="hold_item" 
        rightArm="point_up" 
        leftHeld="money_stack" 
        rightHeld="none" 
        talking={true} 
        emote="dollar_spark" 
      />

      {/* FOREGROUND PROPS */}
      <g transform="translate(550, 1420)">
        <ellipse cx="0" cy="30" rx="40" ry="15" fill="rgba(20,14,11,0.26)" />
        <rect x="-40" y="-20" width="80" height="50" fill="#E9C46A" stroke={S2_INK} strokeWidth="4" />
        <line x1="-40" y1="0" x2="40" y2="0" stroke={S2_INK} strokeWidth="3" />
        <circle cx="-15" cy="-20" r="12" fill="#80B918" stroke={S2_INK} strokeWidth="3" />
        <circle cx="15" cy="-15" r="12" fill="#80B918" stroke={S2_INK} strokeWidth="3" />
      </g>

    </g>
  );
};

// ================= SCENE 3 =================
const Scene3 = ({ localFrame, fps, durationFrames, progress, t }) => {
  const swayAngle = Math.sin(t * 1.5) * 3;
  const neonPulse = 0.8 + 0.2 * Math.sin(t * 6);
  const steamY = (t * 20) % 40;
  const steamOpacity = 1 - steamY / 40;

  return (
    <g id="scene3">
      <defs>
        {/* Warm ambient lighting gradient */}
        <radialGradient id="s3_ambientLight" cx="50%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#FFDAB9" stopOpacity="0.15" />
          <stop offset="100%" stopColor="#8B4513" stopOpacity="0.6" />
        </radialGradient>

        {/* Neon Glow */}
        <radialGradient id="s3_neonGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FF69B4" stopOpacity="0.8" />
          <stop offset="100%" stopColor="#FF69B4" stopOpacity="0" />
        </radialGradient>

        {/* Checkered Floor Pattern */}
        <pattern id="s3_checker" width="160" height="160" patternUnits="userSpaceOnUse" patternTransform="scale(1, 0.4) skewX(-30)">
          <rect width="160" height="160" fill="#F4EFEA" />
          <rect width="80" height="80" fill="#3E2A23" />
          <rect x="80" y="80" width="80" height="80" fill="#3E2A23" />
        </pattern>
      </defs>

      {/* BACKGROUND WALL */}
      <rect x="-180" y="-180" width="1440" height="2280" fill="#2C3E50" />
      <rect x="-180" y="-180" width="1440" height="2280" fill="url(#s3_ambientLight)" />

      {/* WALL DETAILS */}
      {/* Chalkboard Menu */}
      <g transform="translate(100, 400)">
        <rect x="0" y="0" width="400" height="280" fill="#1A251D" stroke={INK} strokeWidth="6" rx="8" />
        <rect x="-10" y="-10" width="420" height="300" fill="none" stroke="#8B5A2B" strokeWidth="12" rx="12" />
        <rect x="-10" y="-10" width="420" height="300" fill="none" stroke={INK} strokeWidth="4" rx="12" />
        {/* Menu Text Lines */}
        <path d="M40 50 L150 50 M250 50 L360 50 M40 100 L200 100 M280 100 L360 100 M40 150 L180 150 M300 150 L360 150 M40 200 L220 200 M280 200 L360 200" stroke="#E8F1F2" strokeWidth="4" strokeLinecap="round" strokeDasharray="10 15" opacity="0.7" />
        <path d="M160 50 L240 50" stroke="#FFD700" strokeWidth="6" strokeLinecap="round" opacity="0.9" />
      </g>

      {/* Neon Sign */}
      <g transform="translate(750, 450)">
        <circle cx="80" cy="80" r="120" fill="url(#s3_neonGlow)" opacity={neonPulse} />
        <path d="M40 60 C40 120 120 120 120 60 Z" fill="none" stroke="#FF69B4" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M120 70 C140 70 140 100 120 100" fill="none" stroke="#FF69B4" strokeWidth="8" strokeLinecap="round" />
        <path d="M60 40 Q70 20 80 40 T100 40" fill="none" stroke="#FF69B4" strokeWidth="6" strokeLinecap="round" opacity={neonPulse} />
      </g>

      {/* COUNTER & EQUIPMENT (Midground) */}
      <g transform="translate(0, 950)">
        {/* Counter Base */}
        <rect x="-180" y="100" width="1440" height="300" fill="#5C4033" stroke={INK} strokeWidth="5" />
        <rect x="-180" y="100" width="1440" height="20" fill="#D2B48C" stroke={INK} strokeWidth="5" />
        <path d="M-180 150 L1260 150 M-180 200 L1260 200 M-180 250 L1260 250" stroke="#3E2A23" strokeWidth="3" opacity="0.5" />

        {/* Espresso Machine */}
        <g transform="translate(600, -80)">
          <rect x="0" y="0" width="220" height="180" fill="#B0C4DE" stroke={INK} strokeWidth="5" rx="10" />
          <rect x="20" y="20" width="180" height="80" fill="#778899" stroke={INK} strokeWidth="4" rx="5" />
          {/* Group Heads */}
          <rect x="50" y="100" width="30" height="40" fill="#2F4F4F" stroke={INK} strokeWidth="3" />
          <rect x="140" y="100" width="30" height="40" fill="#2F4F4F" stroke={INK} strokeWidth="3" />
          {/* Steam */}
          <path d={`M65 140 Q55 ${120 - steamY} 65 ${100 - steamY}`} fill="none" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" opacity={steamOpacity} />
          <path d={`M155 140 Q165 ${120 - steamY} 155 ${100 - steamY}`} fill="none" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" opacity={steamOpacity} />
        </g>

        {/* Pastry Display Case */}
        <g transform="translate(100, -50)">
          <path d="M0 150 L30 0 L270 0 L300 150 Z" fill="#A9DFBF" opacity="0.3" />
          <path d="M0 150 L30 0 L270 0 L300 150 Z" fill="none" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
          <line x1="15" y1="75" x2="285" y2="75" stroke={INK} strokeWidth="4" />
          {/* Pastries */}
          <path d="M50 65 Q70 45 90 65 Z" fill="#DEB887" stroke={INK} strokeWidth="3" />
          <path d="M120 65 Q140 45 160 65 Z" fill="#DEB887" stroke={INK} strokeWidth="3" />
          <path d="M200 65 Q220 45 240 65 Z" fill="#DEB887" stroke={INK} strokeWidth="3" />
          <path d="M60 140 Q80 110 100 140 Z" fill="#D2691E" stroke={INK} strokeWidth="3" />
          <path d="M180 140 Q200 110 220 140 Z" fill="#D2691E" stroke={INK} strokeWidth="3" />
        </g>
      </g>

      {/* Potted Fern */}
      <g transform="translate(950, 1150)">
        <path d="M-40 200 L-20 100 L20 100 L40 200 Z" fill="#8B4513" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
        <path d="M0 100 Q-60 20 -80 60 Q-40 80 0 100" fill="#2E8B57" stroke={INK} strokeWidth="4" />
        <path d="M0 100 Q-20 -20 0 -60 Q20 -20 0 100" fill="#3CB371" stroke={INK} strokeWidth="4" />
        <path d="M0 100 Q60 20 80 60 Q40 80 0 100" fill="#2E8B57" stroke={INK} strokeWidth="4" />
      </g>

      {/* GROUND PLANE */}
      <g transform="translate(-180, 1350)">
        <rect x="0" y="0" width="1440" height="750" fill="url(#s3_checker)" stroke={INK} strokeWidth="5" />
        <line x1="0" y1="0" x2="1440" y2="0" stroke={INK} strokeWidth="8" />
        {/* Baseboard */}
        <rect x="0" y="-30" width="1440" height="30" fill="#3E2A23" stroke={INK} strokeWidth="4" />
      </g>

      {/* GROUND SHADOWS */}
      <ellipse cx="220" cy="1360" rx="60" ry="15" fill="rgba(20,14,11,0.26)" />
      <ellipse cx="540" cy="1360" rx="60" ry="15" fill="rgba(20,14,11,0.26)" />
      <ellipse cx="860" cy="1360" rx="60" ry="15" fill="rgba(20,14,11,0.26)" />
      <ellipse cx="180" cy="1550" rx="120" ry="30" fill="rgba(20,14,11,0.26)" />

      {/* CHARACTERS */}
      <FrontCartoonPuppet character={CAST.mom} x={220} y={1350} scale={0.92} facing={1} frame={localFrame} fps={fps} posture="standing" expression="shocked" leftArm="cover_mouth" rightArm="down" leftHeld="none" rightHeld="none" talking={false} emote="shock_lines" />
      
      {/* Dropped Coffee Cup & Splash (Mom's coffee) */}
      <g transform="translate(280, 1380)">
        <ellipse cx="0" cy="10" rx="40" ry="15" fill="#4A2E1B" opacity="0.8" />
        <path d="M-15 0 L-10 -25 L10 -25 L15 0 Z" fill="#FFFFFF" stroke={INK} strokeWidth="3" strokeLinejoin="round" transform="rotate(-70)" />
        <path d="M20 -5 Q30 -15 40 0" fill="none" stroke="#4A2E1B" strokeWidth="4" strokeLinecap="round" />
        <circle cx="45" cy="5" r="4" fill="#4A2E1B" />
        <circle cx="35" cy="15" r="3" fill="#4A2E1B" />
        <circle cx="5" cy="20" r="5" fill="#4A2E1B" />
      </g>

      <FrontCartoonPuppet character={CAST.dad} x={540} y={1350} scale={0.92} facing={1} frame={localFrame} fps={fps} posture="standing" expression="scared" leftArm="hold_item" rightArm="hold_item" leftHeld="envelope" rightHeld="none" itemText="$100M" talking={false} emote="sweat" />
      
      <FrontCartoonPuppet character={CAST.best_friend} x={860} y={1350} scale={0.92} facing={-1} frame={localFrame} fps={fps} posture="standing" expression="smug" leftArm="hold_item" rightArm="hips" leftHeld="coffee" rightHeld="none" talking={true} emote="none" />

      {/* FOREGROUND CAFE TABLE & CHAIRS */}
      <g transform="translate(180, 1520)">
        {/* Left Chair */}
        <path d="M-100 0 L-120 -120 L-80 -120 L-60 0 Z" fill="#8B4513" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
        <rect x="-130" y="-130" width="60" height="20" fill="#A0522D" stroke={INK} strokeWidth="4" rx="5" />
        <path d="M-110 -110 L-110 50 M-70 -110 L-70 50" stroke={INK} strokeWidth="6" strokeLinecap="round" />
        
        {/* Right Chair */}
        <path d="M100 0 L120 -120 L80 -120 L60 0 Z" fill="#8B4513" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
        <rect x="70" y="-130" width="60" height="20" fill="#A0522D" stroke={INK} strokeWidth="4" rx="5" />
        <path d="M110 -110 L110 50 M70 -110 L70 50" stroke={INK} strokeWidth="6" strokeLinecap="round" />

        {/* Table Base & Top */}
        <rect x="-15" y="-50" width="30" height="100" fill="#2F4F4F" stroke={INK} strokeWidth="4" />
        <path d="M-40 50 L40 50 L20 30 L-20 30 Z" fill="#1A251D" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
        <ellipse cx="0" cy="-50" rx="110" ry="35" fill="#DEB887" stroke={INK} strokeWidth="5" />
        <ellipse cx="0" cy="-45" rx="110" ry="35" fill="none" stroke="#8B5A2B" strokeWidth="3" />
        
        {/* Table Props */}
        <g transform="translate(-30, -55)">
          <rect x="0" y="0" width="40" height="25" fill="#FFFFFF" stroke={INK} strokeWidth="3" rx="2" transform="rotate(-15)" />
          <rect x="5" y="-5" width="40" height="25" fill="#F0F8FF" stroke={INK} strokeWidth="3" rx="2" transform="rotate(10)" />
          <line x1="10" y1="5" x2="35" y2="5" stroke={INK} strokeWidth="2" transform="rotate(10)" />
          <line x1="10" y1="12" x2="30" y2="12" stroke={INK} strokeWidth="2" transform="rotate(10)" />
        </g>
        <g transform="translate(40, -65)">
          <ellipse cx="10" cy="25" rx="8" ry="4" fill="rgba(0,0,0,0.2)" />
          <path d="M0 0 L20 0 L16 25 L4 25 Z" fill="#FFFFFF" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
          <path d="M20 5 C30 5 30 15 18 15" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
          <ellipse cx="10" cy="0" rx="10" ry="4" fill="#4A2E1B" stroke={INK} strokeWidth="2" />
        </g>
      </g>

      {/* HANGING EDISON BULBS (Foreground/Ceiling) */}
      <g transform={`translate(300, -20) rotate(${swayAngle})`}>
        <line x1="0" y1="0" x2="0" y2="250" stroke={INK} strokeWidth="4" />
        <path d="M-15 250 L15 250 L10 270 L-10 270 Z" fill="#B87333" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
        <circle cx="0" cy="290" r="25" fill="#FFFACD" stroke={INK} strokeWidth="3" opacity="0.9" />
        <circle cx="0" cy="290" r="40" fill="#FFD700" opacity="0.3" filter="blur(4px)" />
        <path d="M-5 280 L0 300 L5 280" fill="none" stroke="#FF8C00" strokeWidth="2" strokeLinecap="round" />
      </g>

      <g transform={`translate(780, -20) rotate(${swayAngle * -1.2})`}>
        <line x1="0" y1="0" x2="0" y2="180" stroke={INK} strokeWidth="4" />
        <path d="M-15 180 L15 180 L10 200 L-10 200 Z" fill="#B87333" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
        <circle cx="0" cy="220" r="25" fill="#FFFACD" stroke={INK} strokeWidth="3" opacity="0.9" />
        <circle cx="0" cy="220" r="40" fill="#FFD700" opacity="0.3" filter="blur(4px)" />
        <path d="M-5 210 L0 230 L5 210" fill="none" stroke="#FF8C00" strokeWidth="2" strokeLinecap="round" />
      </g>
    </g>
  );
};

// ================= SCENE 4 =================
const Scene4 = ({ localFrame, fps, durationFrames, progress, t }) => {
  const S4_GROUND_Y = 1380;
  const INK = "#140E0B";
  
  // Animations
  const cloudOffset1 = (t * 15) % 2500;
  const cloudOffset2 = (t * 10) % 2500;
  const beamOpacity = 0.4 + Math.sin(t * 3) * 0.1;
  const jumbotronGlow = 0.8 + Math.sin(t * 8) * 0.2;
  const flagWave = Math.sin(t * 4) * 10;

  return (
    <g id="scene4">
      <defs>
        {/* Sky Gradient */}
        <linearGradient id="s4_skyGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#2B7AAB" />
          <stop offset="60%" stopColor="#4A90E2" />
          <stop offset="100%" stopColor="#F5A623" />
        </linearGradient>

        {/* Jumbotron Screen Gradient */}
        <linearGradient id="s4_screenGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#111" />
          <stop offset="100%" stopColor="#222" />
        </linearGradient>

        {/* Floodlight Beam Gradient */}
        <linearGradient id="s4_beamGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="rgba(255, 255, 255, 0.8)" />
          <stop offset="100%" stopColor="rgba(255, 255, 255, 0)" />
        </linearGradient>

        {/* Turf Gradient for depth */}
        <linearGradient id="s4_turfGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#3E8E41" />
          <stop offset="100%" stopColor="#2E6B31" />
        </linearGradient>
      </defs>

      {/* 1. BACKGROUND SKY & CLOUDS */}
      <rect x="-180" y="-180" width="1440" height="2280" fill="url(#s4_skyGrad)" />
      
      <g fill="#FFFFFF" opacity="0.6">
        <path d="M 100 200 Q 150 150 250 200 Q 300 180 350 220 Q 300 250 200 250 Z" transform={`translate(${cloudOffset1 - 500}, 0)`} />
        <path d="M 600 300 Q 650 250 750 300 Q 800 280 850 320 Q 800 350 700 350 Z" transform={`translate(${cloudOffset2 - 800}, -100)`} />
        <path d="M 800 150 Q 850 100 950 150 Q 1000 130 1050 170 Q 1000 200 900 200 Z" transform={`translate(${cloudOffset1 - 1500}, 50)`} />
      </g>

      {/* 2. STADIUM ARCHITECTURE (y = 200 to 1380) */}
      {/* Stadium Seating Tiers */}
      <path d="M -180 700 L 1260 700 L 1260 1380 L -180 1380 Z" fill="#E0E0E0" stroke={INK} strokeWidth="5" />
      <path d="M -180 800 L 1260 800" stroke={INK} strokeWidth="3" opacity="0.3" />
      <path d="M -180 900 L 1260 900" stroke={INK} strokeWidth="3" opacity="0.3" />
      <path d="M -180 1000 L 1260 1000" stroke={INK} strokeWidth="3" opacity="0.3" />
      <path d="M -180 1100 L 1260 1100" stroke={INK} strokeWidth="3" opacity="0.3" />
      <path d="M -180 1200 L 1260 1200" stroke={INK} strokeWidth="3" opacity="0.3" />
      <path d="M -180 1300 L 1260 1300" stroke={INK} strokeWidth="3" opacity="0.3" />
      
      {/* Empty Seats Details (Abstracted as lines and dots) */}
      <g fill="#BDBDBD" opacity="0.5">
        {Array.from({ length: 26 }).map((_, i) => (
          <rect key={`seat-${i}`} x={i * 54 - 100} y="820" width="30" height="20" rx="5" />
        ))}
        {Array.from({ length: 26 }).map((_, i) => (
          <rect key={`seat2-${i}`} x={i * 54 - 90} y="920" width="30" height="20" rx="5" />
        ))}
        {Array.from({ length: 26 }).map((_, i) => (
          <rect key={`seat3-${i}`} x={i * 54 - 100} y="1020" width="30" height="20" rx="5" />
        ))}
        {Array.from({ length: 26 }).map((_, i) => (
          <rect key={`seat4-${i}`} x={i * 54 - 90} y="1120" width="30" height="20" rx="5" />
        ))}
      </g>

      {/* Sponsor Banners */}
      <rect x="-180" y="1250" width="1440" height="80" fill="#D32F2F" stroke={INK} strokeWidth="5" />
      <text x="540" y="1305" fill="#FFF" fontSize="48" fontWeight="bold" fontFamily="sans-serif" textAnchor="middle" letterSpacing="4">
        WHAT-IF SPORTS • BILLIONAIRE BOYS CLUB
      </text>

      {/* Jumbotron */}
      <g transform="translate(240, 300)">
        {/* Structure */}
        <rect x="-20" y="-20" width="640" height="340" fill="#555" stroke={INK} strokeWidth="8" rx="15" />
        <rect x="0" y="0" width="600" height="300" fill="url(#s4_screenGrad)" stroke={INK} strokeWidth="4" rx="10" />
        {/* Screen Content */}
        <g opacity={jumbotronGlow}>
          <text x="300" y="80" fill="#00FF00" fontSize="50" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
            GUEST : 99
          </text>
          <text x="300" y="160" fill="#FF0000" fontSize="50" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
            HOME : 00
          </text>
          <text x="300" y="250" fill="#FFF" fontSize="36" fontWeight="bold" fontFamily="sans-serif" textAnchor="middle">
            PENALTY KICK EVENT
          </text>
        </g>
        {/* Support Pillars */}
        <rect x="100" y="320" width="40" height="400" fill="#777" stroke={INK} strokeWidth="5" />
        <rect x="460" y="320" width="40" height="400" fill="#777" stroke={INK} strokeWidth="5" />
      </g>

      {/* Goalpost Net */}
      <g transform="translate(540, 1150)">
        {/* Net Pattern */}
        <g stroke="#FFF" strokeWidth="2" opacity="0.6">
          {Array.from({ length: 11 }).map((_, i) => (
            <line key={`net-v-${i}`} x1={-140 + i * 28} y1="-150" x2={-140 + i * 28} y2="100" />
          ))}
          {Array.from({ length: 10 }).map((_, i) => (
            <line key={`net-h-${i}`} x1="-150" y1={-140 + i * 26} x2="150" y2={-140 + i * 26} />
          ))}
        </g>
        {/* Posts */}
        <rect x="-160" y="-160" width="320" height="20" fill="#FFF" stroke={INK} strokeWidth="5" />
        <rect x="-160" y="-140" width="20" height="240" fill="#FFF" stroke={INK} strokeWidth="5" />
        <rect x="140" y="-140" width="20" height="240" fill="#FFF" stroke={INK} strokeWidth="5" />
        {/* Back supports */}
        <path d="M -160 100 L -200 150 M 160 100 L 200 150" stroke="#FFF" strokeWidth="8" strokeLinecap="round" />
      </g>

      {/* Floodlights */}
      <g transform="translate(100, 200)">
        <rect x="-10" y="0" width="20" height="500" fill="#777" stroke={INK} strokeWidth="5" />
        <rect x="-60" y="-80" width="120" height="80" fill="#333" stroke={INK} strokeWidth="5" rx="10" />
        <circle cx="-30" cy="-40" r="15" fill="#FFF" />
        <circle cx="30" cy="-40" r="15" fill="#FFF" />
        {/* Beam */}
        <polygon points="-30,-40 30,-40 400,1000 -200,1000" fill="url(#s4_beamGrad)" opacity={beamOpacity} style={{ mixBlendMode: 'screen' }} />
      </g>
      <g transform="translate(980, 200)">
        <rect x="-10" y="0" width="20" height="500" fill="#777" stroke={INK} strokeWidth="5" />
        <rect x="-60" y="-80" width="120" height="80" fill="#333" stroke={INK} strokeWidth="5" rx="10" />
        <circle cx="-30" cy="-40" r="15" fill="#FFF" />
        <circle cx="30" cy="-40" r="15" fill="#FFF" />
        {/* Beam */}
        <polygon points="-30,-40 30,-40 -400,1000 200,1000" fill="url(#s4_beamGrad)" opacity={beamOpacity} style={{ mixBlendMode: 'screen' }} />
      </g>

      {/* Baseboard/Horizon Line */}
      <line x1="-180" y1={S4_GROUND_Y} x2="1260" y2={S4_GROUND_Y} stroke={INK} strokeWidth="6" />

      {/* 3. FOREGROUND GROUND PLANE (y = 1380 to 2280) */}
      <rect x="-180" y={S4_GROUND_Y} width="1440" height={2280 - S4_GROUND_Y} fill="url(#s4_turfGrad)" />
      
      {/* Mowed Turf Stripes (Perspective Horizontal) */}
      <g fill="#4CAF50" opacity="0.4">
        <polygon points="-180,1380 1260,1380 1260,1410 -180,1410" />
        <polygon points="-180,1450 1260,1450 1260,1500 -180,1500" />
        <polygon points="-180,1560 1260,1560 1260,1640 -180,1640" />
        <polygon points="-180,1720 1260,1720 1260,1840 -180,1840" />
        <polygon points="-180,1960 1260,1960 1260,2100 -180,2100" />
        <polygon points="-180,2180 1260,2180 1260,2280 -180,2280" />
      </g>

      {/* Chalk Penalty Line & Arc */}
      <path d="M 340 1450 Q 540 1550 740 1450" fill="none" stroke="#FFF" strokeWidth="8" opacity="0.9" strokeLinecap="round" />
      <circle cx="540" cy="1520" r="12" fill="#FFF" opacity="0.9" />
      <line x1="140" y1="1380" x2="-180" y2="1600" stroke="#FFF" strokeWidth="8" opacity="0.9" />
      <line x1="940" y1="1380" x2="1260" y2="1600" stroke="#FFF" strokeWidth="8" opacity="0.9" />

      {/* Corner Flag */}
      <g transform="translate(80, 1420)">
        <ellipse cx="0" cy="0" rx="15" ry="5" fill="rgba(20,14,11,0.4)" />
        <rect x="-3" y="-120" width="6" height="120" fill="#FFF" stroke={INK} strokeWidth="2" />
        <path d={`M 3 -115 Q ${20 + flagWave} -125 ${40 + flagWave} -100 Q ${20 + flagWave} -85 3 -95 Z`} fill="#F44336" stroke={INK} strokeWidth="3" />
      </g>

      {/* 4. CHARACTER SHADOWS */}
      <ellipse cx={220} cy={S4_GROUND_Y + 10} rx="45" ry="12" fill="rgba(20,14,11,0.26)" />
      <ellipse cx={540} cy={S4_GROUND_Y + 10} rx="45" ry="12" fill="rgba(20,14,11,0.26)" />
      <ellipse cx={860} cy={S4_GROUND_Y + 10} rx="45" ry="12" fill="rgba(20,14,11,0.26)" />

      {/* 5. CHARACTERS */}
      <FrontCartoonPuppet 
        character={CAST.dad} 
        x={220} 
        y={S4_GROUND_Y} 
        scale={0.92} 
        facing={1} 
        frame={localFrame} 
        fps={fps} 
        posture="standing" 
        expression="happy" 
        leftArm="cheer" 
        rightArm="hips" 
        leftHeld="none" 
        rightHeld="none" 
        talking={true} 
        emote="heart" 
      />
      
      <FrontCartoonPuppet 
        character={CAST.hero} 
        x={540} 
        y={S4_GROUND_Y} 
        scale={0.92} 
        facing={1} 
        frame={localFrame} 
        fps={fps} 
        posture="standing" 
        expression="laugh" 
        leftArm="hold_item" 
        rightArm="point_out" 
        leftHeld="ball" 
        rightHeld="none" 
        talking={false} 
        emote="music" 
      />
      
      <FrontCartoonPuppet 
        character={CAST.best_friend} 
        x={860} 
        y={S4_GROUND_Y} 
        scale={0.92} 
        facing={-1} 
        frame={localFrame} 
        fps={fps} 
        posture="standing" 
        expression="closed_happy" 
        leftArm="clap" 
        rightArm="clap" 
        leftHeld="none" 
        rightHeld="none" 
        talking={false} 
        emote="none" 
      />

    </g>
  );
};

// ================= SCENE 5 =================
const Scene5 = ({ localFrame, fps, durationFrames, progress, t }) => {
  // Animations
  const lampSway = Math.sin(t * 1.5) * 2;
  const lightFlicker = 0.85 + Math.sin(t * 12) * 0.05 + Math.cos(t * 7) * 0.03;
  const clockSeconds = (t * 6) % 360; // Ticking seconds

  // Dust motes for the light beam
  const dustMotes = Array.from({ length: 25 }).map((_, i) => {
    const startX = 300 + (i * 47) % 480;
    const startY = 400 + (i * 93) % 800;
    const speed = 15 + (i % 10);
    const sway = Math.sin(t * 0.5 + i) * 30;
    const yPos = startY - ((t * speed) % 800);
    const opacity = Math.max(0, Math.sin((yPos / 800) * Math.PI)) * 0.6;
    return (
      <circle
        key={`dust-${i}`}
        cx={startX + sway}
        cy={yPos}
        r={1.5 + (i % 2)}
        fill="#FFE0B2"
        opacity={opacity}
      />
    );
  });

  return (
    <g id="Scene5">
      <defs>
        {/* Wall Gradient */}
        <linearGradient id="S5_wallGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1A141A" />
          <stop offset="100%" stopColor="#2D212A" />
        </linearGradient>

        {/* Floor Gradient */}
        <linearGradient id="S5_floorGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#3E2723" />
          <stop offset="100%" stopColor="#1D110D" />
        </linearGradient>

        {/* Lamp Light Cone */}
        <linearGradient id="S5_lightCone" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="rgba(255, 213, 130, 0.6)" />
          <stop offset="80%" stopColor="rgba(255, 170, 50, 0.1)" />
          <stop offset="100%" stopColor="rgba(255, 170, 50, 0)" />
        </linearGradient>

        {/* Lamp Glow */}
        <radialGradient id="S5_lampGlow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor="rgba(255, 230, 150, 0.9)" />
          <stop offset="50%" stopColor="rgba(255, 180, 80, 0.4)" />
          <stop offset="100%" stopColor="rgba(255, 150, 50, 0)" />
        </radialGradient>
        
        {/* Window Night Sky */}
        <linearGradient id="S5_nightSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0B0F19" />
          <stop offset="100%" stopColor="#1A233A" />
        </linearGradient>
      </defs>

      {/* BACKGROUND WALL */}
      <rect x="-180" y="-180" width="1440" height="2280" fill="url(#S5_wallGrad)" />

      {/* WINDOW & CURTAINS (Right) */}
      <g transform="translate(780, 450)">
        {/* Window Frame */}
        <rect x="0" y="0" width="220" height="400" fill="url(#S5_nightSky)" stroke={INK} strokeWidth="5" />
        <line x1="110" y1="0" x2="110" y2="400" stroke={INK} strokeWidth="5" />
        <line x1="0" y1="200" x2="220" y2="200" stroke={INK} strokeWidth="5" />
        {/* Stars */}
        <circle cx="40" cy="60" r="2" fill="#FFF" opacity="0.8" />
        <circle cx="160" cy="120" r="1.5" fill="#FFF" opacity="0.6" />
        <circle cx="80" cy="180" r="2.5" fill="#FFF" opacity="0.9" />
        <circle cx="180" cy="280" r="1" fill="#FFF" opacity="0.5" />
        {/* Velvet Curtains */}
        <path d="M -20 -20 Q 50 100 20 420 L -20 420 Z" fill="#601010" stroke={INK} strokeWidth="4" />
        <path d="M 240 -20 Q 170 100 200 420 L 240 420 Z" fill="#601010" stroke={INK} strokeWidth="4" />
        <rect x="-20" y="-20" width="280" height="40" fill="#4A0C0C" stroke={INK} strokeWidth="5" />
      </g>

      {/* BOOKSHELF (Left) */}
      <g transform="translate(60, 500)">
        <rect x="0" y="0" width="180" height="860" fill="#3E2723" stroke={INK} strokeWidth="5" />
        {/* Shelves */}
        {[200, 400, 600, 800].map((sy, i) => (
          <line key={`shelf-${i}`} x1="0" y1={sy} x2="180" y2={sy} stroke={INK} strokeWidth="5" />
        ))}
        {/* Books & Props */}
        <rect x="20" y="120" width="30" height="80" fill="#1565C0" stroke={INK} strokeWidth="3" />
        <rect x="55" y="100" width="25" height="100" fill="#2E7D32" stroke={INK} strokeWidth="3" />
        <rect x="85" y="130" width="40" height="70" fill="#C62828" stroke={INK} strokeWidth="3" />
        
        <path d="M 30 395 L 50 320 L 70 395 Z" fill="#F9A825" stroke={INK} strokeWidth="3" />
        <rect x="90" y="340" width="20" height="60" fill="#6A1B9A" stroke={INK} strokeWidth="3" />
        
        <rect x="40" y="550" width="80" height="50" fill="#455A64" stroke={INK} strokeWidth="3" />
        <rect x="130" y="520" width="25" height="80" fill="#D84315" stroke={INK} strokeWidth="3" />
      </g>

      {/* FRAMED PAINTING (Center-Left) */}
      <g transform="translate(300, 480)">
        <rect x="0" y="0" width="160" height="120" fill="#E0E0E0" stroke={INK} strokeWidth="5" />
        <rect x="10" y="10" width="140" height="100" fill="#81D4FA" stroke={INK} strokeWidth="2" />
        <path d="M 10 110 L 60 50 L 100 90 L 120 70 L 150 110 Z" fill="#4CAF50" stroke={INK} strokeWidth="2" />
        <circle cx="40" cy="35" r="12" fill="#FFEB3B" stroke={INK} strokeWidth="2" />
      </g>

      {/* WALL CLOCK (Center) */}
      <g transform="translate(540, 420)">
        <circle cx="0" cy="0" r="50" fill="#FAFAFA" stroke={INK} strokeWidth="5" />
        <circle cx="0" cy="0" r="40" fill="none" stroke="#E0E0E0" strokeWidth="2" />
        {/* Clock Ticks */}
        {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg, i) => (
          <line key={`tick-${i}`} x1="0" y1="-35" x2="0" y2="-42" stroke={INK} strokeWidth={i % 3 === 0 ? 3 : 1} transform={`rotate(${deg})`} />
        ))}
        {/* Hands (Midnight) */}
        <line x1="0" y1="0" x2="0" y2="-25" stroke={INK} strokeWidth="4" strokeLinecap="round" />
        <line x1="0" y1="0" x2="0" y2="-35" stroke={INK} strokeWidth="2" strokeLinecap="round" />
        {/* Second Hand */}
        <line x1="0" y1="0" x2="0" y2="-38" stroke="#D32F2F" strokeWidth="1.5" transform={`rotate(${clockSeconds})`} />
        <circle cx="0" cy="0" r="4" fill={INK} />
      </g>

      {/* FLOOR & BASEBOARD */}
      <rect x="-180" y="1360" width="1440" height="920" fill="url(#S5_floorGrad)" />
      <rect x="-180" y="1340" width="1440" height="20" fill="#2D1A11" stroke={INK} strokeWidth="5" />
      
      {/* Wood Floor Perspective Lines */}
      <g stroke={INK} strokeWidth="3" opacity="0.4">
        <line x1="540" y1="1360" x2="540" y2="2280" />
        <line x1="400" y1="1360" x2="100" y2="2280" />
        <line x1="680" y1="1360" x2="980" y2="2280" />
        <line x1="260" y1="1360" x2="-300" y2="2280" />
        <line x1="820" y1="1360" x2="1380" y2="2280" />
      </g>

      {/* WOVEN RUG */}
      <g transform="translate(540, 1520)">
        <ellipse cx="0" cy="0" rx="420" ry="120" fill="#8D6E63" stroke={INK} strokeWidth="5" />
        <ellipse cx="0" cy="0" rx="390" ry="100" fill="none" stroke="#5D4037" strokeWidth="4" strokeDasharray="10 5" />
        <ellipse cx="0" cy="0" rx="360" ry="80" fill="#795548" stroke={INK} strokeWidth="3" />
        {/* Rug Pattern */}
        <path d="M -200 0 L 0 -40 L 200 0 L 0 40 Z" fill="#5D4037" opacity="0.5" />
        <path d="M -100 0 L 0 -20 L 100 0 L 0 20 Z" fill="#8D6E63" />
      </g>

      {/* CHARACTER CONTACT SHADOWS */}
      <ellipse cx="320" cy="1360" rx="60" ry="15" fill="rgba(20,14,11,0.4)" />
      <ellipse cx="760" cy="1360" rx="60" ry="15" fill="rgba(20,14,11,0.4)" />

      {/* CHARACTERS (Midground) */}
      <FrontCartoonPuppet 
        character={CAST.hero} 
        x={320} 
        y={1360} 
        scale={1.02} 
        facing={1} 
        frame={localFrame} 
        fps={fps} 
        posture="seated" 
        expression="worried" 
        leftArm="down" 
        rightArm="chest" 
        leftHeld="none" 
        rightHeld="none" 
        talking={false} 
        emote="sweat" 
      />
      <FrontCartoonPuppet 
        character={CAST.best_friend} 
        x={760} 
        y={1360} 
        scale={1.02} 
        facing={-1} 
        frame={localFrame} 
        fps={fps} 
        posture="seated" 
        expression="neutral" 
        leftArm="point_out" 
        rightArm="down" 
        leftHeld="none" 
        rightHeld="none" 
        talking={true} 
        emote="none" 
      />

      {/* FOREGROUND DINING TABLE */}
      <g id="S5_ForegroundTable">
        {/* Table Shadow */}
        <ellipse cx="540" cy="1420" rx="460" ry="60" fill="rgba(20,14,11,0.5)" />
        
        {/* Table Legs */}
        <rect x="180" y="1250" width="30" height="150" fill="#3E2723" stroke={INK} strokeWidth="5" />
        <rect x="870" y="1250" width="30" height="150" fill="#3E2723" stroke={INK} strokeWidth="5" />
        <rect x="250" y="1220" width="20" height="100" fill="#2D1A11" stroke={INK} strokeWidth="4" />
        <rect x="810" y="1220" width="20" height="100" fill="#2D1A11" stroke={INK} strokeWidth="4" />

        {/* Table Top Surface */}
        <path d="M 220 1180 L 860 1180 L 980 1280 L 100 1280 Z" fill="#5D4037" stroke={INK} strokeWidth="5" />
        {/* Table Front Edge */}
        <path d="M 100 1280 L 980 1280 L 980 1310 L 100 1310 Z" fill="#4E342E" stroke={INK} strokeWidth="5" />

        {/* BRIEFCASE OF CASH ON TABLE */}
        <g transform="translate(540, 1220)">
          {/* Briefcase Base */}
          <rect x="-120" y="-30" width="240" height="70" rx="10" fill="#212121" stroke={INK} strokeWidth="5" />
          {/* Briefcase Lid (Open) */}
          <path d="M -120 -30 L -90 -110 L 90 -110 L 120 -30 Z" fill="#424242" stroke={INK} strokeWidth="5" />
          {/* Cash Stacks */}
          {[...Array(6)].map((_, i) => (
            <g key={`cash-${i}`} transform={`translate(${-80 + i * 32}, -45) rotate(${i % 2 === 0 ? -5 : 5})`}>
              <rect x="-15" y="-10" width="30" height="20" fill="#81C784" stroke={INK} strokeWidth="2" />
              <rect x="-15" y="-5" width="30" height="15" fill="#4CAF50" stroke={INK} strokeWidth="2" />
              <line x1="-5" y1="-10" x2="-5" y2="10" stroke="#1B5E20" strokeWidth="2" />
              <line x1="5" y1="-10" x2="5" y2="10" stroke="#1B5E20" strokeWidth="2" />
            </g>
          ))}
          {/* Briefcase Locks */}
          <rect x="-80" y="-35" width="20" height="10" fill="#FFD54F" stroke={INK} strokeWidth="2" />
          <rect x="60" y="-35" width="20" height="10" fill="#FFD54F" stroke={INK} strokeWidth="2" />
        </g>
      </g>

      {/* HANGING PENDANT LAMP & LIGHTING OVERLAY */}
      <g transform={`translate(540, -50) rotate(${lampSway})`}>
        {/* Wire */}
        <line x1="0" y1="0" x2="0" y2="350" stroke={INK} strokeWidth="6" />
        {/* Light Cone (Overlay) */}
        <polygon 
          points="0,380 -400,1400 400,1400" 
          fill="url(#S5_lightCone)" 
          opacity={lightFlicker} 
          style={{ mixBlendMode: 'screen' }} 
        />
        {/* Lamp Shade */}
        <path d="M -20 320 L 20 320 L 60 380 L -60 380 Z" fill="#FFCA28" stroke={INK} strokeWidth="5" />
        <path d="M -60 380 L 60 380 L 50 395 L -50 395 Z" fill="#FFA000" stroke={INK} strokeWidth="5" />
        {/* Bulb Glow */}
        <circle cx="0" cy="390" r="15" fill="#FFF9C4" />
        <circle cx="0" cy="390" r="80" fill="url(#S5_lampGlow)" opacity={lightFlicker} style={{ mixBlendMode: 'screen' }} />
      </g>

      {/* DUST MOTES IN LIGHT BEAM */}
      <g style={{ mixBlendMode: 'screen' }}>
        {dustMotes}
      </g>

      {/* VIGNETTE (Darken Edges) */}
      <rect x="-180" y="-180" width="1440" height="2280" fill="none" stroke="rgba(10, 5, 10, 0.4)" strokeWidth="150" pointerEvents="none" />
    </g>
  );
};

// ================= SCENE 6 =================
const Scene6 = ({ localFrame, fps, durationFrames, progress, t }) => {
  const INK = "#000000";
  const lampSway = Math.sin(t * 1.5) * 3;
  const lightPulse = 0.8 + Math.sin(t * 3) * 0.1;
  const clockHand = t * 30;

  return (
    <g id="scene6">
      <defs>
        <linearGradient id="s6_lampGlow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="rgba(255, 220, 150, 0.5)" />
          <stop offset="100%" stopColor="rgba(255, 220, 150, 0)" />
        </linearGradient>
        <pattern id="s6_wallpaper" width="100" height="100" patternUnits="userSpaceOnUse">
          <rect width="100" height="100" fill="#4A304D" />
          <path d="M 50,0 L 100,50 L 50,100 L 0,50 Z" fill="#3D2640" opacity="0.6" />
          <circle cx="50" cy="50" r="15" fill="#5C3A61" opacity="0.6" />
          <path d="M 0,0 L 20,0 L 0,20 Z M 100,0 L 80,0 L 100,20 Z M 0,100 L 20,100 L 0,80 Z M 100,100 L 80,100 L 100,80 Z" fill="#5C3A61" opacity="0.4" />
        </pattern>
        <pattern id="s6_woodFloor" width="100" height="200" patternUnits="userSpaceOnUse">
          <rect width="100" height="200" fill="#5C3A21" />
          <line x1="0" y1="0" x2="0" y2="200" stroke={INK} strokeWidth="3" />
          <line x1="50" y1="100" x2="50" y2="300" stroke={INK} strokeWidth="3" />
          <path d="M 10,20 Q 30,50 10,80 M 60,120 Q 80,150 60,180" stroke={INK} strokeWidth="2" fill="none" opacity="0.4" />
        </pattern>
        <pattern id="s6_rugPattern" width="60" height="60" patternUnits="userSpaceOnUse">
          <rect width="60" height="60" fill="#8B2635" />
          <path d="M 0,30 L 30,0 L 60,30 L 30,60 Z" fill="#B33951" stroke={INK} strokeWidth="2" />
        </pattern>
      </defs>

      {/* WALL (Overscan) */}
      <rect x="-180" y="-180" width="1440" height="2280" fill="url(#s6_wallpaper)" />
      
      {/* BACKGROUND ARCHITECTURAL DETAILS */}
      
      {/* Window (Left) */}
      <g id="s6_window" transform="translate(-20, 250)">
        <rect x="0" y="0" width="320" height="550" fill="#1A2530" stroke={INK} strokeWidth="8" />
        {/* Night Sky / Moon */}
        <circle cx="240" cy="120" r="40" fill="#F4D03F" />
        <circle cx="60" cy="80" r="3" fill="#FFF" opacity="0.8" />
        <circle cx="120" cy="180" r="2" fill="#FFF" opacity="0.6" />
        <circle cx="280" cy="250" r="4" fill="#FFF" opacity="0.9" />
        <circle cx="80" cy="350" r="2" fill="#FFF" opacity="0.5" />
        {/* Window Panes */}
        <line x1="160" y1="0" x2="160" y2="550" stroke={INK} strokeWidth="8" />
        <line x1="0" y1="275" x2="320" y2="275" stroke={INK} strokeWidth="8" />
        {/* Window Sill */}
        <rect x="-20" y="550" width="360" height="30" fill="#3D2616" stroke={INK} strokeWidth="5" />
      </g>

      {/* Bookshelf (Right) */}
      <g id="s6_bookshelf" transform="translate(780, 300)">
        <rect x="0" y="0" width="280" height="1030" fill="#3D2616" stroke={INK} strokeWidth="6" />
        {/* Shelves */}
        {[250, 500, 750].map((sy, i) => (
          <line key={i} x1="0" y1={sy} x2="280" y2={sy} stroke={INK} strokeWidth="6" />
        ))}
        {/* Books & Props */}
        <rect x="30" y="150" width="40" height="100" fill="#8B2635" stroke={INK} strokeWidth="4" />
        <rect x="70" y="120" width="35" height="130" fill="#2A4B3C" stroke={INK} strokeWidth="4" />
        <rect x="115" y="170" width="50" height="80" fill="#D3A052" stroke={INK} strokeWidth="4" />
        <polygon points="200,250 230,160 260,250" fill="#7F8C8D" stroke={INK} strokeWidth="4" />
        
        <rect x="180" y="380" width="30" height="120" fill="#2980B9" stroke={INK} strokeWidth="4" />
        <rect x="210" y="350" width="40" height="150" fill="#8E44AD" stroke={INK} strokeWidth="4" />
        
        {/* Potted Plant */}
        <path d="M 80,750 Q 30,650 80,580 Q 130,650 80,750" fill="#4CAF50" stroke={INK} strokeWidth="4" />
        <path d="M 80,750 Q 130,680 160,620 Q 100,680 80,750" fill="#2ECC71" stroke={INK} strokeWidth="4" />
        <rect x="50" y="690" width="60" height="60" fill="#D35400" stroke={INK} strokeWidth="4" />
      </g>

      {/* Framed Art (Center) */}
      <g id="s6_art" transform="translate(540, 600)">
        <rect x="-120" y="-80" width="240" height="160" fill="#E8DCC4" stroke={INK} strokeWidth="6" />
        <rect x="-100" y="-60" width="200" height="120" fill="#34495E" stroke={INK} strokeWidth="4" />
        <circle cx="-40" cy="0" r="30" fill="#E74C3C" />
        <polygon points="30,60 70,-20 110,60" fill="#2ECC71" />
        <circle cx="60" cy="-30" r="15" fill="#F1C40F" />
      </g>

      {/* WALL CLOCK */}
      <g transform="translate(540, 300)">
        <circle cx="0" cy="0" r="80" fill="#E8DCC4" stroke={INK} strokeWidth="6" />
        <circle cx="0" cy="0" r="65" fill="none" stroke={INK} strokeWidth="2" strokeDasharray="5,15" />
        <line x1="0" y1="0" x2="0" y2="-45" stroke={INK} strokeWidth="4" strokeLinecap="round" />
        <line x1="0" y1="0" x2="35" y2="0" stroke={INK} strokeWidth="6" strokeLinecap="round" transform={`rotate(${clockHand})`} />
        <circle cx="0" cy="0" r="8" fill={INK} />
      </g>

      {/* VELVET CURTAINS (Framing the scene) */}
      <path d="M -180,-180 L 100,-180 Q 50,600 100,1360 L -180,1360 Z" fill="#421421" stroke={INK} strokeWidth="5" />
      <path d="M 1260,-180 L 980,-180 Q 1030,600 980,1360 L 1260,1360 Z" fill="#421421" stroke={INK} strokeWidth="5" />

      {/* FLOOR */}
      <rect x="-180" y="1360" width="1440" height="920" fill="url(#s6_woodFloor)" />
      
      {/* RUG */}
      <ellipse cx="540" cy="1500" rx="550" ry="120" fill="url(#s6_rugPattern)" stroke={INK} strokeWidth="5" />
      <ellipse cx="540" cy="1500" rx="530" ry="100" fill="none" stroke="#D3A052" strokeWidth="4" strokeDasharray="10,10" />

      {/* BASEBOARD */}
      <rect x="-180" y="1330" width="1440" height="30" fill="#3D2616" stroke={INK} strokeWidth="4" />
      <line x1="-180" y1="1360" x2="1260" y2="1360" stroke={INK} strokeWidth="5" />

      {/* SHADOWS */}
      <ellipse cx="160" cy="1360" rx="60" ry="20" fill="rgba(20,14,11,0.4)" />
      <ellipse cx="400" cy="1360" rx="60" ry="20" fill="rgba(20,14,11,0.4)" />
      <ellipse cx="680" cy="1360" rx="60" ry="20" fill="rgba(20,14,11,0.4)" />
      <ellipse cx="920" cy="1360" rx="60" ry="20" fill="rgba(20,14,11,0.4)" />
      <ellipse cx="540" cy="1420" rx="450" ry="40" fill="rgba(20,14,11,0.4)" />

      {/* CHARACTERS (Drawn behind the table) */}
      <FrontCartoonPuppet character={CAST.mom} x={160} y={1360} scale={0.85} facing={1} frame={localFrame} fps={fps} posture="seated" expression="neutral" leftArm="down" rightArm="down" leftHeld="none" rightHeld="none" talking={false} emote="none" />
      <FrontCartoonPuppet character={CAST.dad} x={400} y={1360} scale={0.85} facing={1} frame={localFrame} fps={fps} posture="seated" expression="neutral" leftArm="down" rightArm="down" leftHeld="none" rightHeld="none" talking={false} emote="none" />
      <FrontCartoonPuppet character={CAST.hero} x={680} y={1360} scale={0.85} facing={-1} frame={localFrame} fps={fps} posture="seated" expression="shocked" leftArm="head_scratch" rightArm="down" leftHeld="none" rightHeld="none" talking={false} emote="question" />
      <FrontCartoonPuppet character={CAST.best_friend} x={920} y={1360} scale={0.85} facing={-1} frame={localFrame} fps={fps} posture="seated" expression="smirk" leftArm="hips" rightArm="down" leftHeld="none" rightHeld="none" talking={false} emote="none" />

      {/* FOREGROUND TABLE */}
      <g id="s6_table">
        {/* Table Legs */}
        <rect x="150" y="1200" width="40" height="220" fill="#4A2F1D" stroke={INK} strokeWidth="4" />
        <rect x="890" y="1200" width="40" height="220" fill="#4A2F1D" stroke={INK} strokeWidth="4" />
        {/* Table Top */}
        <rect x="50" y="1170" width="980" height="50" rx="10" fill="#70462A" stroke={INK} strokeWidth="5" />
        <rect x="70" y="1180" width="940" height="30" rx="5" fill="#8B5A33" />
        
        {/* Empty Plates */}
        <ellipse cx="220" cy="1160" rx="40" ry="15" fill="#F4F4F4" stroke={INK} strokeWidth="3" />
        <ellipse cx="400" cy="1160" rx="40" ry="15" fill="#F4F4F4" stroke={INK} strokeWidth="3" />
        <ellipse cx="680" cy="1160" rx="40" ry="15" fill="#F4F4F4" stroke={INK} strokeWidth="3" />
        <ellipse cx="860" cy="1160" rx="40" ry="15" fill="#F4F4F4" stroke={INK} strokeWidth="3" />
        
        {/* Wine Glasses */}
        {[260, 440, 640, 820].map((gx, i) => (
          <g key={i} transform={`translate(${gx}, 1145)`}>
            <path d="M -10,0 C -10,-20 10,-20 10,0 Z" fill="rgba(255,255,255,0.6)" stroke={INK} strokeWidth="2" />
            <line x1="0" y1="0" x2="0" y2="15" stroke={INK} strokeWidth="2" />
            <ellipse cx="0" cy="15" rx="8" ry="3" fill="rgba(255,255,255,0.6)" stroke={INK} strokeWidth="2" />
          </g>
        ))}

        {/* Briefcase of Cash */}
        <g transform="translate(540, 1155)">
          <rect x="-80" y="-30" width="160" height="45" rx="5" fill="#2C2C2C" stroke={INK} strokeWidth="4" />
          <rect x="-70" y="-45" width="40" height="20" fill="#85BB65" stroke={INK} strokeWidth="2" />
          <rect x="-25" y="-50" width="40" height="25" fill="#85BB65" stroke={INK} strokeWidth="2" />
          <rect x="20" y="-40" width="40" height="15" fill="#85BB65" stroke={INK} strokeWidth="2" />
          <path d="M -80,-30 L -60,-90 L 100,-90 L 80,-30 Z" fill="#3A3A3A" stroke={INK} strokeWidth="4" />
        </g>
      </g>

      {/* PENDANT LAMP & LIGHT CONE */}
      <g transform={`translate(540, 0) rotate(${lampSway})`}>
        {/* Wire */}
        <line x1="0" y1="-180" x2="0" y2="300" stroke={INK} strokeWidth="4" />
        {/* Lamp Shade */}
        <path d="M -60,300 L 60,300 L 120,400 L -120,400 Z" fill="#D3A052" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
        <ellipse cx="0" cy="400" rx="120" ry="20" fill="#F4D03F" stroke={INK} strokeWidth="5" />
        {/* Light Bulb */}
        <circle cx="0" cy="410" r="15" fill="#FFFBEA" />
        
        {/* Light Cone */}
        <polygon points="-100,410 100,410 450,1400 -450,1400" fill="url(#s6_lampGlow)" style={{ mixBlendMode: 'screen' }} opacity={lightPulse} />
      </g>
      
      {/* DUST MOTES */}
      {[...Array(15)].map((_, i) => {
        const dx = Math.sin(t * 0.5 + i) * 30;
        const dy = Math.cos(t * 0.4 + i) * 30;
        return (
          <circle 
            key={i} 
            cx={540 + (i * 40 - 280) + dx} 
            cy={600 + (i * 30) + dy} 
            r={1.5 + (i % 2)} 
            fill="#FFF" 
            opacity={0.3 + Math.sin(t * 2 + i) * 0.2} 
          />
        );
      })}
    </g>
  );
};

export const SCENE_RENDERERS = [Scene0, Scene1, Scene2, Scene3, Scene4, Scene5, Scene6];
