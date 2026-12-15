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
    "hairColor": "#4B2E1E",
    "headwear": "none",
    "headwearColor": "#000000",
    "glasses": "none",
    "facialHair": "none",
    "earrings": false,
    "outfit": "hoodie",
    "topColor": "#3B82F6",
    "innerColor": "#FFFFFF",
    "bottomColor": "#1F2937",
    "shoeColor": "#F3F4F6",
    "accentColor": "#2563EB",
    "skirtDots": false
  },
  "mom": {
    "label": "MOM",
    "skinColor": "#F3CFB6",
    "age": "elder",
    "build": "normal",
    "hairStyle": "bob",
    "hairColor": "#9CA3AF",
    "headwear": "none",
    "headwearColor": "#000000",
    "glasses": "round",
    "facialHair": "none",
    "earrings": true,
    "outfit": "cardigan",
    "topColor": "#F472B6",
    "innerColor": "#FFFFFF",
    "bottomColor": "#4B5563",
    "shoeColor": "#111827",
    "accentColor": "#BE185D",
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
    "outfit": "tee",
    "topColor": "#10B981",
    "innerColor": "#10B981",
    "bottomColor": "#374151",
    "shoeColor": "#4B5563",
    "accentColor": "#059669",
    "skirtDots": false
  },
  "barista": {
    "label": "BARISTA",
    "skinColor": "#C98B63",
    "age": "adult",
    "build": "slim",
    "hairStyle": "bun",
    "hairColor": "#111827",
    "headwear": "cap",
    "headwearColor": "#14B8A6",
    "glasses": "none",
    "facialHair": "none",
    "earrings": true,
    "outfit": "apron",
    "topColor": "#14B8A6",
    "innerColor": "#FFFFFF",
    "bottomColor": "#111827",
    "shoeColor": "#000000",
    "accentColor": "#0D9488",
    "skirtDots": false
  },
  "manager": {
    "label": "BANK MANAGER",
    "skinColor": "#E8B896",
    "age": "adult",
    "build": "normal",
    "hairStyle": "short",
    "hairColor": "#1F2937",
    "headwear": "none",
    "headwearColor": "#000000",
    "glasses": "square",
    "facialHair": "none",
    "earrings": false,
    "outfit": "suit",
    "topColor": "#1E3A8A",
    "innerColor": "#F3F4F6",
    "bottomColor": "#1E3A8A",
    "shoeColor": "#111827",
    "accentColor": "#DC2626",
    "skirtDots": false
  }
};

// ================= SCENE 0 =================
const Scene0 = ({ localFrame, fps, durationFrames, progress, t }) => {
  // Animation springs and values
  const s0_entranceSpring = spring({ frame: localFrame, fps, config: { damping: 12 } });
  const s0_clockPulse = Math.sin(t * 4) > 0 ? 1 : 0.3;
  const s0_dustMoteY = (t * 50) % 300;
  const s0_lightIntensity = 0.4 + Math.sin(t * 2) * 0.05;

  return (
    <g>
      <defs>
        {/* Morning Wall Gradient */}
        <linearGradient id="s0_wall_grad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#1A2A44" />
          <stop offset="70%" stopColor="#2C4B7C" />
          <stop offset="100%" stopColor="#4A6FA5" />
        </linearGradient>

        {/* Floor Wood Gradient */}
        <linearGradient id="s0_floor_grad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#5D4037" />
          <stop offset="100%" stopColor="#3E2723" />
        </linearGradient>

        {/* Morning Sun Beam */}
        <linearGradient id="s0_sun_beam" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="rgba(255, 230, 150, 0.4)" />
          <stop offset="100%" stopColor="rgba(255, 230, 150, 0)" />
        </linearGradient>

        {/* Phone Glow */}
        <radialGradient id="s0_phone_glow_grad">
          <stop offset="0%" stopColor="rgba(100, 200, 255, 0.6)" />
          <stop offset="100%" stopColor="rgba(100, 200, 255, 0)" />
        </radialGradient>
      </defs>

      {/* --- BACKGROUND --- */}
      {/* Wall */}
      <rect x="0" y="-180" width="1080" height="1530" fill="url(#s0_wall_grad)" />
      
      {/* Window & Blinds */}
      <g transform="translate(650, 250)">
        <rect x="0" y="0" width="350" height="500" fill="#102030" stroke={INK} strokeWidth="8" />
        {/* Distant City Silhouette */}
        <path d="M20,500 L20,450 L60,420 L100,460 L150,400 L200,440 L280,380 L330,450 L330,500 Z" fill="#081018" />
        {/* Blinds */}
        {[...Array(12)].map((_, i) => (
          <rect 
            key={i} 
            x="-10" 
            y={40 * i + 20} 
            width="370" 
            height="15" 
            fill="#E0E0E0" 
            stroke={INK} 
            strokeWidth="3" 
            transform={`rotate(${-2 + Math.sin(t + i) * 1}, 175, ${40 * i + 27})`}
          />
        ))}
        {/* Light Beams */}
        <path d="M0,50 L-400,800 L-100,800 L350,150 Z" fill="url(#s0_sun_beam)" opacity={s0_lightIntensity} />
      </g>

      {/* Bedroom Door (Ajar) */}
      <g transform="translate(50, 200)">
        <rect x="0" y="0" width="200" height="1150" fill="#121826" stroke={INK} strokeWidth="5" />
        <rect x="-20" y="0" width="40" height="1150" fill="#3E2723" stroke={INK} strokeWidth="5" transform="skewY(2)" />
      </g>

      {/* Framed Poster */}
      <g transform="translate(350, 350)">
        <rect x="0" y="0" width="220" height="300" fill="#FFF" stroke={INK} strokeWidth="6" />
        <rect x="15" y="15" width="190" height="270" fill="#4DB6AC" />
        <circle cx="160" cy="60" r="25" fill="#FFF176" />
        <path d="M15,285 L80,180 L140,240 L190,160 L205,285 Z" fill="#00796B" stroke={INK} strokeWidth="3" />
      </g>

      {/* --- FLOOR PLANE --- */}
      <rect x="0" y="1350" width="1080" height="750" fill="url(#s0_floor_grad)" />
      {/* Wood Plank Lines */}
      {[...Array(10)].map((_, i) => (
        <line 
          key={i} 
          x1="0" y1={1350 + i * 80} 
          x2="1080" y2={1350 + i * 80} 
          stroke="rgba(0,0,0,0.2)" 
          strokeWidth="2" 
        />
      ))}
      <line x1="0" y1="1350" x2="1080" y2="1350" stroke={INK} strokeWidth="6" />

      {/* Woven Rug */}
      <ellipse cx="540" cy="1650" rx="600" ry="250" fill="#795548" stroke={INK} strokeWidth="4" />
      <ellipse cx="540" cy="1650" rx="550" ry="220" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="8" strokeDasharray="20 10" />

      {/* --- FURNITURE --- */}
      {/* Bed */}
      <g transform="translate(-100, 1050)">
        <rect x="0" y="200" width="550" height="150" fill="#3E2723" stroke={INK} strokeWidth="5" />
        <rect x="20" y="50" width="510" height="200" rx="20" fill="#BBDEFB" stroke={INK} strokeWidth="5" />
        {/* Messy Duvet */}
        <path 
          d="M20,150 Q150,80 300,160 T530,120 L530,250 L20,250 Z" 
          fill="#1976D2" 
          stroke={INK} 
          strokeWidth="5" 
        />
        {/* Pillows */}
        <rect x="40" y="60" width="180" height="100" rx="15" fill="#E3F2FD" stroke={INK} strokeWidth="4" transform="rotate(-5)" />
        <rect x="180" y="70" width="180" height="100" rx="15" fill="#E3F2FD" stroke={INK} strokeWidth="4" transform="rotate(10)" />
        {/* Shadow */}
        <ellipse cx="275" cy="350" rx="280" ry="30" fill="rgba(20,14,11,0.26)" />
      </g>

      {/* Nightstand */}
      <g transform="translate(480, 1180)">
        <rect x="0" y="0" width="180" height="200" fill="#5D4037" stroke={INK} strokeWidth="5" />
        <line x1="10" y1="100" x2="170" y2="100" stroke={INK} strokeWidth="3" />
        <circle cx="90" cy="50" r="8" fill={INK} />
        <circle cx="90" cy="150" r="8" fill={INK} />
        
        {/* Alarm Clock */}
        <g transform="translate(30, -50)">
          <rect x="0" y="0" width="120" height="50" rx="10" fill="#212121" stroke={INK} strokeWidth="4" />
          <text 
            x="60" y="35" 
            textAnchor="middle" 
            fill="#FF5252" 
            fontSize="32" 
            fontWeight="bold" 
            fontFamily="monospace"
            style={{ opacity: s0_clockPulse }}
          >
            07:00
          </text>
        </g>
        {/* Shadow */}
        <ellipse cx="90" cy="210" rx="100" ry="20" fill="rgba(20,14,11,0.26)" />
      </g>

      {/* Laundry Pile */}
      <g transform="translate(850, 1280)">
        <path d="M0,70 Q30,0 80,40 T150,70 L140,100 L10,100 Z" fill="#90A4AE" stroke={INK} strokeWidth="4" />
        <path d="M40,80 Q70,30 110,60 T160,90 L150,110 L30,110 Z" fill="#CFD8DC" stroke={INK} strokeWidth="4" />
      </g>

      {/* --- CHARACTER --- */}
      <g transform={`translate(0, ${Math.sin(t * 2) * 5})`}>
        {/* Ground Shadow */}
        <ellipse cx="540" cy="1360" rx="120" ry="30" fill="rgba(20,14,11,0.26)" />
        
        <FrontCartoonPuppet 
          character={CAST.hero} 
          x={540} 
          y={1350} 
          scale={1.12} 
          facing={1} 
          frame={localFrame} 
          fps={fps} 
          posture="standing" 
          expression="shocked" 
          leftArm="hold_phone" 
          rightArm="cover_mouth" 
          leftHeld="phone" 
          rightHeld="none" 
          phoneText="$5,000,000" 
          talking={false} 
          emote="shock_lines" 
        />

        {/* Screen Glow on Face */}
        <circle cx="540" cy="850" r="150" fill="url(#s0_phone_glow_grad)" opacity={0.4} />
      </g>

      {/* --- FOREGROUND EFFECTS --- */}
      {/* Dust Motes */}
      {[...Array(6)].map((_, i) => (
        <circle 
          key={i}
          cx={200 + (i * 150) + Math.sin(t + i) * 30} 
          cy={1200 - ((s0_dustMoteY + i * 100) % 1200)} 
          r="3" 
          fill="rgba(255,255,255,0.3)" 
        />
      ))}

      {/* Vignette for morning mood */}
      <rect x="0" y="0" width="1080" height="1920" fill="none" stroke="rgba(0,0,0,0.1)" strokeWidth="200" pointerEvents="none" />
    </g>
  );
};

// ================= SCENE 1 =================
const Scene1 = ({ localFrame, fps, durationFrames, progress, t }) => {
  // Animations
  const sunbeamOpacity = 0.15 + Math.sin(t * 1.5) * 0.05;
  const clockPulse = 0.7 + Math.sin(t * 4) * 0.3;
  const dustMotes = Array.from({ length: 12 }).map((_, i) => {
    const startX = 200 + (i * 70) % 600;
    const startY = 500 + (i * 110) % 600;
    const driftX = Math.sin(t * 0.5 + i) * 40;
    const driftY = - (t * 20 + i * 15) % 800;
    return { x: startX + driftX, y: startY + driftY, r: 2 + (i % 3) };
  });

  return (
    <g id="scene1-bedroom">
      <defs>
        <linearGradient id="S1_wallGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f4e3c5" />
          <stop offset="100%" stopColor="#d8bfa8" />
        </linearGradient>
        <linearGradient id="S1_floorGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#8c5a35" />
          <stop offset="100%" stopColor="#5c3a21" />
        </linearGradient>
        <linearGradient id="S1_sunbeam" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.8" />
          <stop offset="100%" stopColor="#ffddaa" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="S1_clockGlow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor="#ff3333" stopOpacity={clockPulse} />
          <stop offset="100%" stopColor="#ff3333" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* BACKGROUND WALL */}
      <rect x="-100" y="-200" width="1280" height="1550" fill="url(#S1_wallGrad)" />

      {/* DOOR AJAR (Far Left) */}
      <g transform="translate(-40, 450)">
        <rect x="0" y="0" width="160" height="900" fill="#a68a72" stroke={INK} strokeWidth="4" />
        <polygon points="120,0 160,20 160,900 120,900" fill="#3a2e24" stroke={INK} strokeWidth="4" />
        <rect x="0" y="0" width="120" height="900" fill="#c2a389" stroke={INK} strokeWidth="4" />
        <circle cx="90" cy="450" r="12" fill="#d4af37" stroke={INK} strokeWidth="3" />
      </g>

      {/* WINDOW & BLINDS (Left) */}
      <g transform="translate(180, 400)">
        <rect x="0" y="0" width="260" height="480" fill="#87ceeb" stroke={INK} strokeWidth="5" />
        {/* Window panes */}
        <line x1="130" y1="0" x2="130" y2="480" stroke={INK} strokeWidth="4" />
        <line x1="0" y1="240" x2="260" y2="240" stroke={INK} strokeWidth="4" />
        {/* Half-open blinds */}
        <rect x="-10" y="-10" width="280" height="180" fill="#f0f0f0" stroke={INK} strokeWidth="4" />
        {Array.from({ length: 8 }).map((_, i) => (
          <line key={`blind-${i}`} x1="-10" y1={10 + i * 22} x2="270" y2={10 + i * 22} stroke={INK} strokeWidth="2" />
        ))}
        {/* Blind cords */}
        <line x1="20" y1="170" x2="20" y2="400" stroke={INK} strokeWidth="2" />
        <line x1="240" y1="170" x2="240" y2="400" stroke={INK} strokeWidth="2" />
      </g>

      {/* FRAMED POSTER (Center-Left) */}
      <g transform="translate(500, 380)">
        <rect x="0" y="0" width="180" height="240" fill="#ffffff" stroke={INK} strokeWidth="4" />
        <rect x="10" y="10" width="160" height="220" fill="#a8d5ba" stroke={INK} strokeWidth="2" />
        <circle cx="90" cy="80" r="30" fill="#f4d03f" stroke={INK} strokeWidth="2" />
        <path d="M 10 230 Q 50 150 90 230 T 170 230" fill="#52be80" stroke={INK} strokeWidth="2" />
      </g>

      {/* FLOOR PLANE (y=1350 to 2100) */}
      <rect x="-100" y="1350" width="1280" height="800" fill="url(#S1_floorGrad)" />
      <line x1="-100" y1="1350" x2="1180" y2="1350" stroke={INK} strokeWidth="6" />
      
      {/* Wood plank perspective lines */}
      <g stroke={INK} strokeWidth="3" opacity="0.4">
        <line x1="100" y1="1350" x2="-50" y2="2100" />
        <line x1="300" y1="1350" x2="200" y2="2100" />
        <line x1="500" y1="1350" x2="450" y2="2100" />
        <line x1="700" y1="1350" x2="700" y2="2100" />
        <line x1="900" y1="1350" x2="950" y2="2100" />
        <line x1="1100" y1="1350" x2="1200" y2="2100" />
      </g>

      {/* WOVEN RUG */}
      <g transform="translate(540, 1480)">
        <ellipse cx="0" cy="0" rx="380" ry="90" fill="#d9c5a0" stroke={INK} strokeWidth="4" />
        <ellipse cx="0" cy="0" rx="350" ry="75" fill="none" stroke="#b89f78" strokeWidth="4" strokeDasharray="10 5" />
        <ellipse cx="0" cy="0" rx="320" ry="60" fill="none" stroke="#b89f78" strokeWidth="4" strokeDasharray="10 5" />
      </g>

      {/* BED & NIGHTSTAND (Right) */}
      <g transform="translate(720, 950)">
        {/* Bed Headboard */}
        <rect x="50" y="0" width="350" height="400" rx="20" fill="#8b5a2b" stroke={INK} strokeWidth="4" />
        {/* Mattress/Base */}
        <rect x="0" y="250" width="400" height="150" fill="#e0e0e0" stroke={INK} strokeWidth="4" />
        {/* Messy Blue Duvet */}
        <path d="M -20 220 Q 100 180 200 240 T 420 220 L 420 400 L -20 400 Z" fill="#4a90e2" stroke={INK} strokeWidth="4" />
        <path d="M 50 250 Q 150 200 250 280" fill="none" stroke={INK} strokeWidth="3" />
        {/* Pillows */}
        <rect x="80" y="180" width="120" height="70" rx="15" fill="#ffffff" stroke={INK} strokeWidth="4" transform="rotate(-10 140 215)" />
        <rect x="220" y="190" width="120" height="70" rx="15" fill="#ffffff" stroke={INK} strokeWidth="4" transform="rotate(5 280 225)" />
      </g>

      {/* NIGHTSTAND & CLOCK */}
      <g transform="translate(600, 1150)">
        {/* Shadow */}
        <ellipse cx="60" cy="200" rx="70" ry="20" fill="rgba(20,14,11,0.26)" />
        <rect x="0" y="0" width="120" height="200" fill="#a06b3f" stroke={INK} strokeWidth="4" />
        <rect x="10" y="20" width="100" height="60" fill="#8b5a2b" stroke={INK} strokeWidth="3" />
        <rect x="10" y="90" width="100" height="60" fill="#8b5a2b" stroke={INK} strokeWidth="3" />
        {/* Alarm Clock */}
        <rect x="25" y="-30" width="70" height="30" rx="5" fill="#222" stroke={INK} strokeWidth="3" />
        <rect x="15" y="-15" width="90" height="60" rx="10" fill="url(#S1_clockGlow)" opacity="0.5" />
        <text x="60" y="-10" fill="#ff3333" fontSize="18" fontFamily="monospace" fontWeight="bold" textAnchor="middle">7:01</text>
      </g>

      {/* LAUNDRY PILE (Bottom Left) */}
      <g transform="translate(200, 1280)">
        <ellipse cx="50" cy="70" rx="90" ry="25" fill="rgba(20,14,11,0.26)" />
        <path d="M 0 60 Q 30 10 70 30 T 120 60 L 0 60 Z" fill="#e74c3c" stroke={INK} strokeWidth="4" />
        <path d="M -20 70 Q 10 40 50 60 T 100 70 L -20 70 Z" fill="#3498db" stroke={INK} strokeWidth="4" />
        <path d="M 60 50 Q 90 20 130 50 T 150 70 L 60 70 Z" fill="#9b59b6" stroke={INK} strokeWidth="4" />
      </g>

      {/* HERO SHADOW */}
      <ellipse cx="540" cy="1350" rx="90" ry="25" fill="rgba(20,14,11,0.26)" />

      {/* CHARACTER PUPPET */}
      <FrontCartoonPuppet 
        character={CAST.hero} 
        x={540} 
        y={1350} 
        scale={1.12} 
        facing={1} 
        frame={localFrame} 
        fps={fps} 
        posture="standing" 
        expression="scared" 
        leftArm="hold_phone" 
        rightArm="head_scratch" 
        leftHeld="phone" 
        rightHeld="none" 
        phoneText="$5,000,000" 
        talking={false} 
        emote="sweat" 
      />

      {/* SUNBEAM & DUST MOTES (Overlay) */}
      <g style={{ mixBlendMode: "screen" }}>
        <polygon points="180,400 440,400 1000,1600 200,1600" fill="url(#S1_sunbeam)" opacity={sunbeamOpacity} />
        {dustMotes.map((mote, i) => (
          <circle key={`mote-${i}`} cx={mote.x} cy={mote.y} r={mote.r} fill="#ffffff" opacity="0.6" />
        ))}
      </g>
    </g>
  );
};

// ================= SCENE 2 =================
const Scene2 = ({ localFrame, fps, durationFrames, progress, t }) => {
  // Animations
  const curtainSway = Math.sin(t * 1.5) * 4;
  const sunPulse = 0.6 + Math.sin(t * 2) * 0.1;
  const puddleSize = Math.min(45, t * 25);
  const dripY = (t * 150) % 100;
  const INK = "#000000";

  return (
    <g id="scene2">
      <defs>
        <linearGradient id="s2_wallGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FDE8D7" />
          <stop offset="100%" stopColor="#F4D1B6" />
        </linearGradient>
        
        <linearGradient id="s2_sunlight" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFF4E0" stopOpacity={sunPulse} />
          <stop offset="100%" stopColor="#FFF4E0" stopOpacity="0" />
        </linearGradient>

        <pattern id="s2_carpetPat" width="100" height="100" patternUnits="userSpaceOnUse" patternTransform="scale(1, 0.4)">
          <path d="M50,0 L100,50 L50,100 L0,50 Z" fill="none" stroke="#D8C3B0" strokeWidth="3" />
          <path d="M25,25 L75,75 M75,25 L25,75" fill="none" stroke="#D8C3B0" strokeWidth="1.5" />
        </pattern>
      </defs>

      {/* WALL */}
      <rect x="-180" y="-180" width="1440" height="2280" fill="url(#s2_wallGrad)" />

      {/* BAY WINDOW (Left) */}
      <g transform="translate(80, 250)">
        <rect x="0" y="0" width="360" height="600" fill="#E0F2FE" stroke={INK} strokeWidth="5" rx="10" />
        <line x1="180" y1="0" x2="180" y2="600" stroke={INK} strokeWidth="5" />
        <line x1="0" y1="300" x2="360" y2="300" stroke={INK} strokeWidth="5" />
        {/* Sunbeams */}
        <polygon points="0,0 360,0 500,800 -100,800" fill="url(#s2_sunlight)" />
        {/* Sheer Curtains */}
        <path d={`M-20,-20 Q${40 + curtainSway},300 -10,620 L80,620 Q${100 + curtainSway},300 160,-20 Z`} fill="#FFFFFF" opacity="0.85" stroke={INK} strokeWidth="3" />
        <path d={`M380,-20 Q${320 + curtainSway},300 370,620 L280,620 Q${260 + curtainSway},300 200,-20 Z`} fill="#FFFFFF" opacity="0.85" stroke={INK} strokeWidth="3" />
        <rect x="-30" y="-30" width="420" height="20" fill="#8B5A2B" stroke={INK} strokeWidth="4" rx="5" />
      </g>

      {/* GALLERY WALL (Right) */}
      <g transform="translate(720, 300)">
        {/* Frame 1 */}
        <rect x="0" y="0" width="120" height="160" fill="#FFF" stroke={INK} strokeWidth="5" />
        <rect x="15" y="15" width="90" height="130" fill="#FFD166" stroke={INK} strokeWidth="3" />
        <circle cx="60" cy="60" r="25" fill="#EF476F" />
        {/* Frame 2 */}
        <rect x="150" y="40" width="140" height="100" fill="#FFF" stroke={INK} strokeWidth="5" />
        <rect x="165" y="55" width="110" height="70" fill="#118AB2" stroke={INK} strokeWidth="3" />
        <polygon points="180,125 220,70 260,125" fill="#06D6A0" />
        {/* Frame 3 */}
        <rect x="40" y="190" width="180" height="120" fill="#FFF" stroke={INK} strokeWidth="5" />
        <rect x="55" y="205" width="150" height="90" fill="#073B4C" stroke={INK} strokeWidth="3" />
        <circle cx="130" cy="250" r="30" fill="#FFD166" />
      </g>

      {/* TV & STAND (Right Background) */}
      <g transform="translate(700, 950)">
        <rect x="0" y="150" width="320" height="260" fill="#8B5A2B" stroke={INK} strokeWidth="5" rx="8" />
        <rect x="20" y="170" width="130" height="100" fill="#6B4226" stroke={INK} strokeWidth="3" />
        <rect x="170" y="170" width="130" height="100" fill="#6B4226" stroke={INK} strokeWidth="3" />
        {/* TV */}
        <rect x="20" y="-100" width="280" height="180" fill="#222" stroke={INK} strokeWidth="5" rx="10" />
        <rect x="30" y="-90" width="260" height="160" fill="#111" />
        <rect x="130" y="80" width="60" height="70" fill="#444" stroke={INK} strokeWidth="4" />
      </g>

      {/* POTTED PLANT (Far Right) */}
      <g transform="translate(980, 1050)">
        <path d="M20,310 L40,180 L80,180 L100,310 Z" fill="#E07A5F" stroke={INK} strokeWidth="5" />
        <path d="M60,180 Q10,100 20,20 Q60,80 60,180" fill="#2A9D8F" stroke={INK} strokeWidth="4" />
        <path d="M60,180 Q110,100 100,20 Q60,80 60,180" fill="#264653" stroke={INK} strokeWidth="4" />
        <path d="M60,180 Q-20,120 -30,60 Q30,100 60,180" fill="#2A9D8F" stroke={INK} strokeWidth="4" />
      </g>

      {/* PLUSH GREEN SOFA (Center Background) */}
      <g transform="translate(250, 980)">
        <rect x="0" y="100" width="500" height="280" fill="#4A7C59" stroke={INK} strokeWidth="5" rx="30" />
        <rect x="20" y="120" width="220" height="240" fill="#5C9A6F" stroke={INK} strokeWidth="4" rx="20" />
        <rect x="260" y="120" width="220" height="240" fill="#5C9A6F" stroke={INK} strokeWidth="4" rx="20" />
        {/* Throw Pillows */}
        <rect x="40" y="160" width="100" height="100" fill="#F4A261" stroke={INK} strokeWidth="4" rx="15" transform="rotate(-10 90 210)" />
        <rect x="360" y="160" width="100" height="100" fill="#E9C46A" stroke={INK} strokeWidth="4" rx="15" transform="rotate(15 410 210)" />
      </g>

      {/* FLOOR PLANE */}
      <rect x="-180" y="1360" width="1440" height="920" fill="#E8D8C8" />
      <rect x="-180" y="1360" width="1440" height="920" fill="url(#s2_carpetPat)" opacity="0.6" />
      <line x1="-180" y1="1360" x2="1260" y2="1360" stroke={INK} strokeWidth="6" />
      <rect x="-180" y="1330" width="1440" height="30" fill="#FFF" stroke={INK} strokeWidth="4" />

      {/* GROUND SHADOWS */}
      <ellipse cx="220" cy="1370" rx="80" ry="20" fill="rgba(20,14,11,0.26)" />
      <ellipse cx="540" cy="1370" rx="80" ry="20" fill="rgba(20,14,11,0.26)" />
      <ellipse cx="860" cy="1370" rx="80" ry="20" fill="rgba(20,14,11,0.26)" />
      <ellipse cx="350" cy="1480" rx="140" ry="30" fill="rgba(20,14,11,0.26)" />

      {/* CHARACTERS */}
      <FrontCartoonPuppet 
        character={CAST.mom} 
        x={220} y={1360} 
        scale={0.92} 
        facing={1} 
        frame={localFrame} 
        fps={fps} 
        posture="standing" 
        expression="shocked" 
        leftArm="raise" 
        rightArm="cover_mouth" 
        leftHeld="none" 
        rightHeld="none" 
        talking={false} 
        emote="shock_lines" 
      />
      
      <FrontCartoonPuppet 
        character={CAST.hero} 
        x={540} y={1360} 
        scale={0.92} 
        facing={1} 
        frame={localFrame} 
        fps={fps} 
        posture="standing" 
        expression="happy" 
        leftArm="hold_phone" 
        rightArm="point_out" 
        leftHeld="phone" 
        rightHeld="none" 
        phoneText="$5M" 
        talking={true} 
        emote="none" 
      />
      
      <FrontCartoonPuppet 
        character={CAST.dad} 
        x={860} y={1360} 
        scale={0.92} 
        facing={-1} 
        frame={localFrame} 
        fps={fps} 
        posture="standing" 
        expression="scared" 
        leftArm="down" 
        rightArm="head_scratch" 
        leftHeld="none" 
        rightHeld="none" 
        talking={false} 
        emote="sweat" 
      />

      {/* FOREGROUND COFFEE TABLE & SPILLED MUG */}
      <g transform="translate(200, 1420)">
        {/* Table Legs */}
        <rect x="40" y="40" width="20" height="80" fill="#5C3A21" stroke={INK} strokeWidth="4" />
        <rect x="240" y="40" width="20" height="80" fill="#5C3A21" stroke={INK} strokeWidth="4" />
        {/* Table Top */}
        <ellipse cx="150" cy="40" rx="160" ry="40" fill="#8B5A2B" stroke={INK} strokeWidth="5" />
        <ellipse cx="150" cy="35" rx="150" ry="30" fill="#A06B35" />
        
        {/* Dropped Mug (On its side) */}
        <g transform="translate(80, 35) rotate(-70)">
          <path d="M-20,-10 Q-40,-10 -40,10 Q-40,30 -20,30" fill="none" stroke="#E07A5F" strokeWidth="6" strokeLinecap="round" />
          <rect x="-20" y="-20" width="40" height="40" fill="#F4F1DE" stroke={INK} strokeWidth="4" rx="5" />
          <ellipse cx="20" cy="0" rx="10" ry="20" fill="#4A2E1B" stroke={INK} strokeWidth="3" />
        </g>

        {/* Spilled Coffee Puddle */}
        <ellipse cx="120" cy="45" rx={puddleSize * 1.5} ry={puddleSize * 0.5} fill="#4A2E1B" opacity="0.9" />
        
        {/* Dripping Coffee */}
        {t > 0.5 && (
          <line x1="120" y1="75" x2="120" y2={75 + dripY} stroke="#4A2E1B" strokeWidth="6" strokeLinecap="round" />
        )}
      </g>

      {/* Floating Dust Motes */}
      {[...Array(8)].map((_, i) => (
        <circle 
          key={i}
          cx={100 + i * 120 + Math.sin(t + i) * 20} 
          cy={400 + (i * 70) + Math.cos(t * 0.8 + i) * 30} 
          r={2 + (i % 3)} 
          fill="#FFF" 
          opacity={0.2 + Math.sin(t * 2 + i) * 0.2} 
        />
      ))}
    </g>
  );
};

// ================= SCENE 3 =================
const Scene3 = ({ localFrame, fps, durationFrames, progress, t }) => {
  // Animation calculations
  const sway1 = Math.sin(t * 1.5) * 3;
  const sway2 = Math.cos(t * 1.2) * 2.5;
  const steamY = (t * 15) % 40;
  const steamOpacity = 1 - steamY / 40;
  const sunPulse = 0.8 + Math.sin(t * 2) * 0.1;

  return (
    <g id="Scene3">
      <defs>
        {/* Warm Amber Glow for Pendant Lights */}
        <radialGradient id="s3_amberGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFC857" stopOpacity="0.7" />
          <stop offset="50%" stopColor="#FF9F1C" stopOpacity="0.3" />
          <stop offset="100%" stopColor="#FF9F1C" stopOpacity="0" />
        </radialGradient>

        {/* Window Sunlight Gradient */}
        <linearGradient id="s3_sunlight" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.6" />
          <stop offset="100%" stopColor="#FFF3E0" stopOpacity="0" />
        </linearGradient>

        {/* Checkered Floor Pattern with Faux Perspective */}
        <pattern id="s3_checker" width="60" height="60" patternUnits="userSpaceOnUse" patternTransform="scale(2.5) skewX(-25)">
          <rect width="60" height="60" fill="#EAE5D9" />
          <rect width="30" height="30" fill="#2A2522" />
          <rect x="30" y="30" width="30" height="30" fill="#2A2522" />
        </pattern>
      </defs>

      {/* 1. BACKGROUND WALL */}
      <rect x="0" y="-180" width="1080" height="1530" fill="#2B6777" />
      
      {/* Subtle Wall Stripes/Texture */}
      <path d="M 0 200 L 1080 200 M 0 600 L 1080 600 M 0 1000 L 1080 1000" stroke="#225563" strokeWidth="2" opacity="0.5" />

      {/* 2. LARGE FRONT WINDOW (Left) */}
      <g transform="translate(30, 150)">
        {/* Window Frame */}
        <rect x="0" y="0" width="400" height="950" rx="20" fill="#52AB98" stroke={INK} strokeWidth="5" />
        <rect x="15" y="15" width="370" height="920" rx="10" fill="#C8E6C9" stroke={INK} strokeWidth="4" />
        {/* Window Panes */}
        <line x1="15" y1="460" x2="385" y2="460" stroke={INK} strokeWidth="5" />
        <line x1="200" y1="15" x2="200" y2="935" stroke={INK} strokeWidth="5" />
        {/* Cafe Logo Decal (Reversed for inside view) */}
        <text x="200" y="380" textAnchor="middle" fontSize="70" fontWeight="bold" fill="#ffffff" opacity="0.8" transform="scale(-1, 1) translate(-400, 0)" stroke={INK} strokeWidth="2">
          CAFE
        </text>
        <circle cx="200" cy="355" r="90" fill="none" stroke="#ffffff" strokeWidth="6" opacity="0.8" />
        {/* Sunbeams */}
        <polygon points="15,15 385,15 150,935 15,935" fill="url(#s3_sunlight)" opacity={sunPulse} />
      </g>

      {/* 3. WALL PROPS (Right) */}
      {/* Chalkboard Menu */}
      <g transform="translate(520, 250)">
        <rect x="0" y="0" width="450" height="320" rx="10" fill="#2C3539" stroke="#8B5A33" strokeWidth="12" />
        <rect x="0" y="0" width="450" height="320" rx="10" fill="none" stroke={INK} strokeWidth="5" />
        <text x="225" y="60" textAnchor="middle" fontSize="35" fontWeight="bold" fill="#F4A261">MENU</text>
        <line x1="150" y1="75" x2="300" y2="75" stroke="#F4A261" strokeWidth="3" strokeDasharray="8,4" />
        {/* Faux Chalk Text */}
        <path d="M 50 120 Q 100 110 150 125 M 350 120 Q 380 115 400 125 M 50 180 Q 120 175 180 185 M 350 180 Q 370 170 400 185 M 50 240 Q 150 230 200 245 M 350 240 Q 380 235 400 245" stroke="#FFFFFF" strokeWidth="4" fill="none" strokeLinecap="round" opacity="0.7" />
      </g>

      {/* Coffee Bean Shelves */}
      <g transform="translate(800, 650)">
        <rect x="0" y="0" width="220" height="20" fill="#8B5A33" stroke={INK} strokeWidth="4" />
        <rect x="0" y="120" width="220" height="20" fill="#8B5A33" stroke={INK} strokeWidth="4" />
        {/* Bean Bags */}
        <rect x="20" y="-60" width="40" height="60" rx="5" fill="#E76F51" stroke={INK} strokeWidth="3" />
        <rect x="70" y="-50" width="35" height="50" rx="5" fill="#2A9D8F" stroke={INK} strokeWidth="3" />
        <rect x="115" y="-65" width="45" height="65" rx="5" fill="#E9C46A" stroke={INK} strokeWidth="3" />
        <rect x="30" y="60" width="45" height="60" rx="5" fill="#264653" stroke={INK} strokeWidth="3" />
        <rect x="90" y="70" width="40" height="50" rx="5" fill="#E76F51" stroke={INK} strokeWidth="3" />
      </g>

      {/* 4. BACK COUNTER & ESPRESSO MACHINE */}
      <g transform="translate(680, 950)">
        {/* Back Shelf */}
        <rect x="0" y="100" width="400" height="30" fill="#5C3A21" stroke={INK} strokeWidth="4" />
        {/* Espresso Machine */}
        <rect x="120" y="-20" width="180" height="120" rx="10" fill="#D3D9DF" stroke={INK} strokeWidth="4" />
        <rect x="130" y="10" width="160" height="50" fill="#9CA3AF" stroke={INK} strokeWidth="3" />
        <circle cx="160" cy="35" r="12" fill="#4B5563" stroke={INK} strokeWidth="2" />
        <circle cx="210" cy="35" r="12" fill="#4B5563" stroke={INK} strokeWidth="2" />
        <circle cx="260" cy="35" r="12" fill="#4B5563" stroke={INK} strokeWidth="2" />
        {/* Steam Wand & Steam */}
        <path d="M 140 60 L 140 90" stroke={INK} strokeWidth="4" strokeLinecap="round" />
        <circle cx="140" cy={90 - steamY} r="8" fill="#FFFFFF" opacity={steamOpacity} />
        <circle cx="145" cy={80 - steamY * 1.2} r="12" fill="#FFFFFF" opacity={steamOpacity * 0.8} />
      </g>

      {/* 5. PENDANT LIGHTS (Animated) */}
      <g transform={`rotate(${sway1}, 250, -180)`}>
        <line x1="250" y1="-180" x2="250" y2="150" stroke={INK} strokeWidth="5" />
        <path d="M 210 150 L 290 150 L 265 80 L 235 80 Z" fill="#264653" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
        <circle cx="250" cy="160" r="180" fill="url(#s3_amberGlow)" />
      </g>
      <g transform={`rotate(${sway2}, 850, -180)`}>
        <line x1="850" y1="-180" x2="850" y2="200" stroke={INK} strokeWidth="5" />
        <path d="M 810 200 L 890 200 L 865 130 L 835 130 Z" fill="#264653" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
        <circle cx="850" cy="210" r="180" fill="url(#s3_amberGlow)" />
      </g>

      {/* 6. GROUND PLANE & FLOOR */}
      {/* Baseboard / Horizon Line */}
      <rect x="0" y="1310" width="1080" height="40" fill="#5C3A21" stroke={INK} strokeWidth="5" />
      <line x1="0" y1="1350" x2="1080" y2="1350" stroke={INK} strokeWidth="5" />
      
      {/* Textured Floor */}
      <rect x="0" y="1350" width="1080" height="750" fill="url(#s3_checker)" stroke={INK} strokeWidth="5" />
      
      {/* 7. CONTACT SHADOWS */}
      <ellipse cx="320" cy="1350" rx="90" ry="25" fill="rgba(20,14,11,0.35)" />
      <ellipse cx="760" cy="1350" rx="70" ry="20" fill="rgba(20,14,11,0.35)" />
      {/* Counter Shadow */}
      <polygon points="450,1440 1080,1440 1080,1470 420,1470" fill="rgba(20,14,11,0.25)" />

      {/* 8. BARISTA PUPPET (Behind Counter) */}
      <FrontCartoonPuppet 
        character={CAST.barista} 
        x={760} 
        y={1350} 
        scale={1.02} 
        facing={-1} 
        frame={localFrame} 
        fps={fps} 
        posture="standing" 
        expression="happy" 
        leftArm="hold_item" 
        rightArm="hips" 
        leftHeld="coffee" 
        rightHeld="none" 
        talking={true} 
        emote="heart" 
      />

      {/* 9. FOREGROUND COUNTER (Covers Barista's lower half) */}
      <g id="s3_frontCounter">
        {/* Counter Top (Depth) */}
        <polygon points="450,1000 500,950 1080,950 1080,1000" fill="#E9C46A" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
        {/* Counter Front */}
        <polygon points="450,1000 1080,1000 1080,1450 450,1450" fill="#8B5A33" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
        {/* Wood Paneling Lines */}
        <line x1="550" y1="1000" x2="550" y2="1450" stroke={INK} strokeWidth="3" opacity="0.5" />
        <line x1="650" y1="1000" x2="650" y2="1450" stroke={INK} strokeWidth="3" opacity="0.5" />
        <line x1="750" y1="1000" x2="750" y2="1450" stroke={INK} strokeWidth="3" opacity="0.5" />
        <line x1="850" y1="1000" x2="850" y2="1450" stroke={INK} strokeWidth="3" opacity="0.5" />
        <line x1="950" y1="1000" x2="950" y2="1450" stroke={INK} strokeWidth="3" opacity="0.5" />
        
        {/* Glass Pastry Display */}
        <g transform="translate(480, 1050)">
          <rect x="0" y="0" width="280" height="250" rx="10" fill="#E0F7FA" opacity="0.8" stroke={INK} strokeWidth="5" />
          {/* Inner Shelves */}
          <line x1="0" y1="80" x2="280" y2="80" stroke={INK} strokeWidth="4" opacity="0.6" />
          <line x1="0" y1="160" x2="280" y2="160" stroke={INK} strokeWidth="4" opacity="0.6" />
          {/* Croissants / Pastries */}
          <path d="M 30 65 Q 50 40 70 65 Q 50 75 30 65 Z" fill="#F4A261" stroke={INK} strokeWidth="2" />
          <path d="M 90 65 Q 110 40 130 65 Q 110 75 90 65 Z" fill="#F4A261" stroke={INK} strokeWidth="2" />
          <path d="M 40 145 Q 60 120 80 145 Q 60 155 40 145 Z" fill="#E76F51" stroke={INK} strokeWidth="2" />
          <path d="M 120 145 Q 140 120 160 145 Q 140 155 120 145 Z" fill="#E76F51" stroke={INK} strokeWidth="2" />
          {/* Glass Shine */}
          <polygon points="20,20 80,20 20,120" fill="#FFFFFF" opacity="0.4" />
          <polygon points="200,20 260,20 150,230 90,230" fill="#FFFFFF" opacity="0.3" />
        </g>
      </g>

      {/* 10. HERO PUPPET (In front of counter) */}
      <FrontCartoonPuppet 
        character={CAST.hero} 
        x={320} 
        y={1350} 
        scale={1.02} 
        facing={1} 
        frame={localFrame} 
        fps={fps} 
        posture="standing" 
        expression="smug" 
        leftArm="hold_item" 
        rightArm="hold_phone" 
        leftHeld="money_stack" 
        rightHeld="phone" 
        phoneText="RESIGN" 
        talking={false} 
        emote="dollar_spark" 
      />

      {/* 11. FOREGROUND HANGING PLANTS (Top Corners) */}
      <g transform="translate(0, -50)">
        {/* Left Plant */}
        <path d="M -20 -20 Q 50 100 120 -20 Z" fill="#2A9D8F" stroke={INK} strokeWidth="4" />
        <circle cx="40" cy="80" r="30" fill="#264653" stroke={INK} strokeWidth="4" />
        <circle cx="80" cy="50" r="25" fill="#2A9D8F" stroke={INK} strokeWidth="4" />
        <circle cx="10" cy="40" r="35" fill="#264653" stroke={INK} strokeWidth="4" />
        
        {/* Right Plant */}
        <g transform="translate(900, 0)">
          <path d="M -20 -20 Q 50 120 150 -20 Z" fill="#2A9D8F" stroke={INK} strokeWidth="4" />
          <circle cx="40" cy="90" r="35" fill="#264653" stroke={INK} strokeWidth="4" />
          <circle cx="90" cy="60" r="30" fill="#2A9D8F" stroke={INK} strokeWidth="4" />
          <circle cx="120" cy="30" r="25" fill="#264653" stroke={INK} strokeWidth="4" />
        </g>
      </g>
    </g>
  );
};

// ================= SCENE 4 =================
const Scene4 = ({ localFrame, fps, durationFrames, progress, t }) => {
  // Golden hour animations
  const s4_sunRotation = t * 4;
  const s4_pigeonX = interpolate(progress, [0, 1], [-200, 1400]);
  const s4_pigeonY = Math.sin(t * 3) * 30;
  const s4_carGleam = (t * 150) % 800;

  return (
    <g id="scene4">
      <defs>
        {/* Sky Gradient */}
        <linearGradient id="s4_skyGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#4a90e2" />
          <stop offset="40%" stopColor="#f5a623" />
          <stop offset="100%" stopColor="#ff7b00" />
        </linearGradient>

        {/* Window Glass Gradient */}
        <linearGradient id="s4_glassGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="rgba(255, 255, 255, 0.6)" />
          <stop offset="50%" stopColor="rgba(255, 255, 255, 0.1)" />
          <stop offset="100%" stopColor="rgba(255, 255, 255, 0.4)" />
        </linearGradient>

        {/* Gold Accent Gradient */}
        <linearGradient id="s4_goldGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffe066" />
          <stop offset="50%" stopColor="#f5a623" />
          <stop offset="100%" stopColor="#d48806" />
        </linearGradient>

        {/* Sun Glow */}
        <radialGradient id="s4_sunGlow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor="rgba(255, 235, 150, 1)" />
          <stop offset="40%" stopColor="rgba(255, 200, 50, 0.8)" />
          <stop offset="100%" stopColor="rgba(255, 150, 0, 0)" />
        </radialGradient>
      </defs>

      {/* 1. SKY & DISTANT CITY */}
      <rect x="0" y="-180" width="1080" height="1530" fill="url(#s4_skyGrad)" />
      
      {/* Sun & Rays */}
      <g transform="translate(250, 450)">
        <circle cx="0" cy="0" r="250" fill="url(#s4_sunGlow)" />
        <g transform={`rotate(${s4_sunRotation})`}>
          {[...Array(12)].map((_, i) => (
            <polygon key={i} points="-10,-300 10,-300 0,-450" fill="rgba(255, 255, 255, 0.15)" transform={`rotate(${i * 30})`} />
          ))}
        </g>
        <circle cx="0" cy="0" r="80" fill="#fff3b0" />
      </g>

      {/* Distant Skyscrapers */}
      <g fill="#c96d38" stroke={INK} strokeWidth="3">
        <rect x="50" y="600" width="120" height="750" />
        <rect x="180" y="500" width="160" height="850" />
        <rect x="360" y="650" width="100" height="700" />
        <rect x="750" y="550" width="140" height="800" />
        <rect x="910" y="680" width="120" height="670" />
      </g>

      {/* Animated Pigeons */}
      <g transform={`translate(${s4_pigeonX}, ${350 + s4_pigeonY})`} fill={INK}>
        <path d="M0,0 Q15,-15 30,0 Q15,-5 0,0" transform="scale(1.5)" />
        <path d="M-40,30 Q-25,15 -10,30 Q-25,25 -40,30" transform="scale(1.2)" />
        <path d="M40,-20 Q55,-35 70,-20 Q55,-25 40,-20" transform="scale(1.3)" />
      </g>

      {/* 2. MIDGROUND ARCHITECTURE */}
      {/* Luxury Watch Boutique (Left) */}
      <g transform="translate(0, 700)">
        <rect x="0" y="0" width="480" height="650" fill="#2c3e50" stroke={INK} strokeWidth="5" />
        <rect x="20" y="20" width="440" height="120" fill="url(#s4_goldGrad)" stroke={INK} strokeWidth="4" />
        <text x="240" y="95" fontFamily="serif" fontSize="48" fill={INK} textAnchor="middle" fontWeight="bold" letterSpacing="4">CHRONOS</text>
        
        {/* Display Window */}
        <rect x="40" y="180" width="400" height="420" fill="#1a252f" stroke={INK} strokeWidth="5" />
        {/* Watch Displays */}
        <path d="M 100 500 L 140 500 L 130 400 L 110 400 Z" fill="#34495e" stroke={INK} strokeWidth="3" />
        <circle cx="120" cy="380" r="25" fill="url(#s4_goldGrad)" stroke={INK} strokeWidth="3" />
        
        <path d="M 220 500 L 260 500 L 250 350 L 230 350 Z" fill="#34495e" stroke={INK} strokeWidth="3" />
        <circle cx="240" cy="330" r="30" fill="#ecf0f1" stroke={INK} strokeWidth="3" />
        
        <path d="M 340 500 L 380 500 L 370 420 L 350 420 Z" fill="#34495e" stroke={INK} strokeWidth="3" />
        <circle cx="360" cy="400" r="25" fill="url(#s4_goldGrad)" stroke={INK} strokeWidth="3" />
        
        {/* Glass Reflection */}
        <rect x="40" y="180" width="400" height="420" fill="url(#s4_glassGrad)" pointerEvents="none" />
      </g>

      {/* Travel Agency (Right) */}
      <g transform="translate(520, 700)">
        <rect x="0" y="0" width="560" height="650" fill="#ecf0f1" stroke={INK} strokeWidth="5" />
        <rect x="20" y="20" width="520" height="120" fill="#3498db" stroke={INK} strokeWidth="4" />
        <text x="280" y="95" fontFamily="sans-serif" fontSize="48" fill="#fff" stroke={INK} strokeWidth="2" textAnchor="middle" fontWeight="bold" letterSpacing="2">GETAWAY TRAVEL</text>
        
        {/* Display Window */}
        <rect x="40" y="180" width="480" height="420" fill="#bdc3c7" stroke={INK} strokeWidth="5" />
        
        {/* Posters */}
        <g transform="translate(80, 220)">
          <rect x="0" y="0" width="140" height="200" fill="#f1c40f" stroke={INK} strokeWidth="3" />
          <circle cx="70" cy="80" r="40" fill="#e74c3c" />
          <path d="M 20 200 L 70 120 L 120 200 Z" fill="#2ecc71" stroke={INK} strokeWidth="2" />
        </g>
        <g transform="translate(260, 220)">
          <rect x="0" y="0" width="140" height="200" fill="#9b59b6" stroke={INK} strokeWidth="3" />
          <circle cx="70" cy="80" r="40" fill="#f1c40f" />
          <path d="M 20 200 L 70 100 L 120 200 Z" fill="#34495e" stroke={INK} strokeWidth="2" />
        </g>
        
        {/* Glass Reflection */}
        <rect x="40" y="180" width="480" height="420" fill="url(#s4_glassGrad)" pointerEvents="none" />
      </g>

      {/* 3. FOREGROUND PROPS (Car & Lamp) */}
      {/* Red Sports Car */}
      <g transform="translate(40, 1120)">
        {/* Car Shadow */}
        <ellipse cx="250" cy="220" rx="220" ry="25" fill="rgba(20,14,11,0.4)" />
        {/* Car Body */}
        <path d="M 20 200 L 50 120 L 180 90 L 320 90 L 450 140 L 480 200 Z" fill="#e63946" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
        {/* Windows */}
        <path d="M 190 95 L 310 95 L 380 140 L 140 140 Z" fill="#1a252f" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
        <path d="M 190 95 L 310 95 L 380 140 L 140 140 Z" fill="url(#s4_glassGrad)" pointerEvents="none" />
        {/* Wheels */}
        <circle cx="120" cy="200" r="35" fill="#2b2b2b" stroke={INK} strokeWidth="5" />
        <circle cx="120" cy="200" r="15" fill="#bdc3c7" stroke={INK} strokeWidth="3" />
        <circle cx="380" cy="200" r="35" fill="#2b2b2b" stroke={INK} strokeWidth="5" />
        <circle cx="380" cy="200" r="15" fill="#bdc3c7" stroke={INK} strokeWidth="3" />
        {/* Headlight */}
        <path d="M 440 150 L 470 160 L 470 180 L 440 170 Z" fill="#fff3b0" stroke={INK} strokeWidth="3" />
        {/* Animated Gleam */}
        <path d="M 50 120 L 180 90 L 320 90" fill="none" stroke="rgba(255,255,255,0.6)" strokeWidth="6" strokeDasharray="50 800" strokeDashoffset={-s4_carGleam} />
      </g>

      {/* Street Lamp */}
      <g transform="translate(950, 450)">
        {/* Base & Pole */}
        <rect x="-15" y="0" width="30" height="900" fill="#2c3e50" stroke={INK} strokeWidth="5" />
        <rect x="-30" y="850" width="60" height="50" fill="#1a252f" stroke={INK} strokeWidth="5" />
        {/* Lamp Head */}
        <path d="M -40 0 L 40 0 L 20 -60 L -20 -60 Z" fill="#f1c40f" stroke={INK} strokeWidth="5" />
        <circle cx="0" cy="-30" r="15" fill="#fff" />
        {/* Hanging Baskets */}
        <path d="M -15 150 Q -80 100 -120 150" fill="none" stroke={INK} strokeWidth="5" />
        <path d="M 15 150 Q 80 100 120 150" fill="none" stroke={INK} strokeWidth="5" />
        <path d="M -140 150 L -100 150 L -110 190 L -130 190 Z" fill="#8e44ad" stroke={INK} strokeWidth="4" />
        <path d="M 100 150 L 140 150 L 130 190 L 110 190 Z" fill="#8e44ad" stroke={INK} strokeWidth="4" />
        {/* Flowers */}
        <circle cx="-120" cy="140" r="15" fill="#e74c3c" />
        <circle cx="-135" cy="145" r="12" fill="#ff7979" />
        <circle cx="-105" cy="145" r="12" fill="#ff7979" />
        <circle cx="120" cy="140" r="15" fill="#e74c3c" />
        <circle cx="105" cy="145" r="12" fill="#ff7979" />
        <circle cx="135" cy="145" r="12" fill="#ff7979" />
      </g>

      {/* 4. GROUND PLANE (y=1350 to 2100) */}
      <g transform="translate(0, 1350)">
        {/* Baseboard / Curb Line */}
        <line x1="0" y1="0" x2="1080" y2="0" stroke={INK} strokeWidth="5" />
        
        {/* Concrete Sidewalk */}
        <rect x="0" y="2" width="1080" height="600" fill="#d5d0cc" />
        
        {/* Perspective Lines */}
        <path d="M 200 2 L -100 600 M 540 2 L 540 600 M 880 2 L 1180 600" stroke={INK} strokeWidth="4" opacity="0.4" />
        
        {/* Sparkling Flecks */}
        {[...Array(40)].map((_, i) => (
          <circle 
            key={i} 
            cx={(i * 87) % 1080} 
            cy={20 + ((i * 43) % 550)} 
            r={i % 3 === 0 ? 2 : 1} 
            fill={i % 2 === 0 ? "#ffffff" : "#a39e9a"} 
            opacity="0.7" 
          />
        ))}
        
        {/* Ground Shadows */}
        <ellipse cx="540" cy="20" rx="140" ry="25" fill="rgba(20,14,11,0.26)" />
        <ellipse cx="950" cy="10" rx="60" ry="15" fill="rgba(20,14,11,0.26)" />
      </g>

      {/* 5. CHARACTERS */}
      <FrontCartoonPuppet 
        character={CAST.hero} 
        x={540} 
        y={1350} 
        scale={1.12} 
        facing={1} 
        frame={localFrame} 
        fps={fps} 
        posture="standing" 
        expression="closed_happy" 
        leftArm="hold_item" 
        rightArm="wave" 
        leftHeld="coffee" 
        rightHeld="none" 
        talking={false} 
        emote="music" 
      />
    </g>
  );
};

// ================= SCENE 5 =================
const Scene5 = ({ localFrame, fps, durationFrames, progress, t }) => {
  const groundY = 1350;
  
  // Animations
  const sunPulse = 0.8 + 0.2 * Math.sin(t * 3);
  const alertPulse = 0.4 + 0.6 * Math.sin(t * 25); // Fast harsh buzzing pulse
  const pigeonX = (t * 150) % 1500;
  
  // Tense camera shake for the "buzz"
  const shakeX = progress > 0.1 ? Math.sin(t * 40) * 3 : 0;
  const shakeY = progress > 0.1 ? Math.cos(t * 45) * 2 : 0;

  return (
    <g id="scene5" transform={`translate(${shakeX}, ${shakeY})`}>
      <defs>
        {/* Sky Gradient - Harsh Glaring Sunlight */}
        <linearGradient id="S5_skyGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFF8E7" />
          <stop offset="40%" stopColor="#87CEEB" />
          <stop offset="100%" stopColor="#E0F6FF" />
        </linearGradient>

        {/* Sun Flare */}
        <radialGradient id="S5_sunFlare" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
          <stop offset="20%" stopColor="#FFF0B3" stopOpacity="0.8" />
          <stop offset="100%" stopColor="#FFF0B3" stopOpacity="0" />
        </radialGradient>

        {/* Glass Reflection */}
        <linearGradient id="S5_glassReflect" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.6" />
          <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.1" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.3" />
        </linearGradient>

        {/* Red Car Gradient */}
        <linearGradient id="S5_carGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FF3333" />
          <stop offset="100%" stopColor="#990000" />
        </linearGradient>

        {/* Sidewalk Gradient */}
        <linearGradient id="S5_sidewalkGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#E8E9EB" />
          <stop offset="100%" stopColor="#B0B3B8" />
        </linearGradient>

        {/* Urgent Alert Glow */}
        <radialGradient id="S5_alertGlow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor="#FF0000" stopOpacity="0.8" />
          <stop offset="50%" stopColor="#FF0000" stopOpacity="0.3" />
          <stop offset="100%" stopColor="#FF0000" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* 1. BACKGROUND SKY & SUN */}
      <rect x="-180" y="-180" width="1440" height="2280" fill="url(#S5_skyGrad)" />
      
      {/* Distant Skyscraper Silhouettes */}
      <g fill="#A9C2D4" stroke={INK} strokeWidth="2" opacity="0.6">
        <rect x="100" y="500" width="120" height="850" />
        <rect x="250" y="400" width="150" height="950" />
        <rect x="420" y="600" width="100" height="750" />
        <rect x="750" y="450" width="180" height="900" />
        <rect x="950" y="550" width="140" height="800" />
      </g>
      
      {/* Harsh Sun */}
      <circle cx="850" cy="250" r={300 * sunPulse} fill="url(#S5_sunFlare)" />

      {/* Pigeons */}
      <g fill={INK} opacity="0.7">
        {[0, 1, 2, 3, 4].map((i) => (
          <path
            key={`pigeon-${i}`}
            d="M0,0 Q10,-10 20,0 Q10,-5 0,0 Z"
            transform={`translate(${1200 - pigeonX - i * 40}, ${300 + i * 20 + Math.sin(t * 10 + i) * 10}) scale(1.5)`}
          />
        ))}
      </g>

      {/* 2. MIDGROUND ARCHITECTURE */}
      {/* Luxury Watch Boutique (Left) */}
      <g transform="translate(-50, 600)">
        <rect x="0" y="0" width="450" height="750" fill="#2A2A2A" stroke={INK} strokeWidth="5" />
        <rect x="20" y="20" width="410" height="710" fill="#1A1A1A" stroke={INK} strokeWidth="4" />
        {/* Display Window */}
        <rect x="40" y="200" width="370" height="400" fill="#333" stroke={INK} strokeWidth="4" />
        {/* Watches on display */}
        <g stroke={INK} strokeWidth="2">
          <circle cx="120" cy="400" r="25" fill="#FFD700" />
          <rect x="110" y="360" width="20" height="80" fill="#8B4513" />
          <circle cx="220" cy="380" r="25" fill="#C0C0C0" />
          <rect x="210" y="340" width="20" height="80" fill="#000" />
          <circle cx="320" cy="400" r="25" fill="#FFD700" />
          <rect x="310" y="360" width="20" height="80" fill="#8B4513" />
        </g>
        {/* Glass Overlay */}
        <rect x="40" y="200" width="370" height="400" fill="url(#S5_glassReflect)" />
        {/* Boutique Awning */}
        <path d="M0,150 L450,150 L470,200 L-20,200 Z" fill="#111" stroke={INK} strokeWidth="4" />
        <text x="225" y="100" fill="#FFD700" fontSize="40" fontFamily="serif" textAnchor="middle" letterSpacing="5">CHRONOS</text>
      </g>

      {/* Travel Agency (Right) */}
      <g transform="translate(650, 600)">
        <rect x="0" y="0" width="480" height="750" fill="#F0F4F8" stroke={INK} strokeWidth="5" />
        {/* Window */}
        <rect x="30" y="150" width="420" height="550" fill="#E0E0E0" stroke={INK} strokeWidth="4" />
        {/* Tropical Beach Poster */}
        <g transform="translate(80, 200)">
          <rect x="0" y="0" width="280" height="400" fill="#FFF" stroke={INK} strokeWidth="4" />
          <rect x="10" y="10" width="260" height="380" fill="#87CEEB" />
          <circle cx="140" cy="150" r="60" fill="#FFD700" />
          <path d="M10,250 Q140,200 270,250 L270,390 L10,390 Z" fill="#20B2AA" />
          <path d="M50,390 Q80,300 120,250" fill="none" stroke="#8B4513" strokeWidth="10" />
          <path d="M120,250 Q90,220 70,250 M120,250 Q150,220 170,250" fill="none" stroke="#228B22" strokeWidth="15" strokeLinecap="round" />
          <text x="140" y="80" fill="#FFF" fontSize="35" fontWeight="bold" textAnchor="middle" stroke={INK} strokeWidth="1">ESCAPE</text>
        </g>
        {/* Glass Overlay */}
        <rect x="30" y="150" width="420" height="550" fill="url(#S5_glassReflect)" />
        {/* Agency Sign */}
        <rect x="30" y="30" width="420" height="80" fill="#FF7F50" stroke={INK} strokeWidth="4" />
        <text x="240" y="85" fill="#FFF" fontSize="45" fontWeight="bold" textAnchor="middle" stroke={INK} strokeWidth="2">OASIS TRAVEL</text>
      </g>

      {/* Tall Street Lamp with Flower Baskets */}
      <g transform="translate(520, 350)">
        {/* Pole */}
        <rect x="20" y="0" width="20" height="1000" fill="#2C3E50" stroke={INK} strokeWidth="4" />
        {/* Base */}
        <path d="M0,950 L60,950 L50,1000 L10,1000 Z" fill="#1A252F" stroke={INK} strokeWidth="4" />
        {/* Lamp Head */}
        <circle cx="30" cy="-20" r="40" fill="#FFF8E7" stroke={INK} strokeWidth="4" />
        <path d="M-10,-20 L70,-20 L50,-60 L10,-60 Z" fill="#2C3E50" stroke={INK} strokeWidth="4" />
        {/* Flower Baskets */}
        <g transform="translate(-40, 200)">
          <path d="M60,0 Q20,-20 0,20" fill="none" stroke="#2C3E50" strokeWidth="6" />
          <path d="M-20,20 L20,20 L10,60 L-10,60 Z" fill="#8B4513" stroke={INK} strokeWidth="3" />
          <circle cx="-10" cy="10" r="15" fill="#FF69B4" stroke={INK} strokeWidth="2" />
          <circle cx="10" cy="5" r="15" fill="#FF1493" stroke={INK} strokeWidth="2" />
          <circle cx="0" cy="20" r="15" fill="#C71585" stroke={INK} strokeWidth="2" />
        </g>
        <g transform="translate(60, 200) scale(-1, 1)">
          <path d="M60,0 Q20,-20 0,20" fill="none" stroke="#2C3E50" strokeWidth="6" />
          <path d="M-20,20 L20,20 L10,60 L-10,60 Z" fill="#8B4513" stroke={INK} strokeWidth="3" />
          <circle cx="-10" cy="10" r="15" fill="#FF69B4" stroke={INK} strokeWidth="2" />
          <circle cx="10" cy="5" r="15" fill="#FF1493" stroke={INK} strokeWidth="2" />
          <circle cx="0" cy="20" r="15" fill="#C71585" stroke={INK} strokeWidth="2" />
        </g>
      </g>

      {/* Street Surface */}
      <rect x="-180" y="1200" width="1440" height="150" fill="#2A2D34" stroke={INK} strokeWidth="4" />

      {/* Car Drop Shadow */}
      <ellipse cx="500" cy="1330" rx="400" ry="25" fill="rgba(0,0,0,0.5)" />

      {/* Red Sports Car Parked at Curb */}
      <g transform="translate(-150, 855) scale(2.5)">
        {/* Tires */}
        <circle cx="100" cy="150" r="40" fill="#111" stroke={INK} strokeWidth="1.5" />
        <circle cx="100" cy="150" r="20" fill="#CCC" stroke={INK} strokeWidth="1" />
        <circle cx="450" cy="150" r="40" fill="#111" stroke={INK} strokeWidth="1.5" />
        <circle cx="450" cy="150" r="20" fill="#CCC" stroke={INK} strokeWidth="1" />
        {/* Car Body */}
        <path d="M20,150 L50,80 L180,60 L320,10 L480,50 L550,120 L550,150 Z" fill="url(#S5_carGrad)" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
        {/* Windows */}
        <path d="M190,65 L310,20 L400,55 L310,65 Z" fill="#333" stroke={INK} strokeWidth="1.5" />
        <path d="M190,65 L310,20 L400,55 L310,65 Z" fill="url(#S5_glassReflect)" />
        {/* Details */}
        <rect x="520" y="100" width="30" height="15" fill="#FFD700" stroke={INK} strokeWidth="1" />
        <path d="M50,100 L150,100" stroke={INK} strokeWidth="1.5" />
      </g>

      {/* 3. GROUND PLANE */}
      <g transform={`translate(0, ${groundY})`}>
        {/* Base Sidewalk */}
        <rect x="-180" y="0" width="1440" height="930" fill="url(#S5_sidewalkGrad)" />
        
        {/* Curb Line */}
        <line x1="-180" y1="0" x2="1260" y2="0" stroke={INK} strokeWidth="6" />
        <line x1="-180" y1="15" x2="1260" y2="15" stroke={INK} strokeWidth="3" opacity="0.5" />

        {/* Sidewalk Perspective Lines & Tiles */}
        <g stroke={INK} strokeWidth="3" opacity="0.3">
          <line x1="200" y1="0" x2="50" y2="930" />
          <line x1="540" y1="0" x2="540" y2="930" />
          <line x1="880" y1="0" x2="1030" y2="930" />
          
          <line x1="-180" y1="150" x2="1260" y2="150" />
          <line x1="-180" y1="350" x2="1260" y2="350" />
          <line x1="-180" y1="600" x2="1260" y2="600" />
        </g>

        {/* Sparkling Flecks in Concrete */}
        {[...Array(30)].map((_, i) => {
          const fx = (i * 87) % 1080;
          const fy = 50 + ((i * 53) % 650);
          const sparkleScale = 0.5 + 0.5 * Math.sin(t * 5 + i);
          return (
            <path
              key={`fleck-${i}`}
              d="M0,-5 L1,-1 L5,0 L1,1 L0,5 L-1,1 L-5,0 L-1,-1 Z"
              fill="#FFFFFF"
              transform={`translate(${fx}, ${fy}) scale(${sparkleScale})`}
              opacity="0.8"
            />
          );
        })}
      </g>

      {/* 4. CHARACTERS & FOREGROUND */}
      {/* Hero Drop Shadow */}
      <ellipse cx="540" cy={1550} rx="140" ry="35" fill="rgba(20,14,11,0.26)" />

      {/* Hero Puppet */}
      <FrontCartoonPuppet 
        character={CAST.hero} 
        x={540} 
        y={1550} 
        scale={1.12} 
        facing={1} 
        frame={localFrame} 
        fps={fps} 
        posture="standing" 
        expression="shocked" 
        leftArm="hold_phone" 
        rightArm="down" 
        leftHeld="phone" 
        rightHeld="none" 
        phoneText="SECURITY ALERT" 
        talking={false} 
        emote="shock_lines" 
      />

      {/* Urgent Red Glow from Phone casting onto Hero */}
      <circle 
        cx="450" 
        cy="1150" 
        r="350" 
        fill="url(#S5_alertGlow)" 
        opacity={alertPulse} 
        style={{ mixBlendMode: 'overlay' }} 
      />

      {/* Tense Vignette Overlay */}
      <rect x="-180" y="-180" width="1440" height="2280" fill="none" stroke="#FF0000" strokeWidth={20 * alertPulse} opacity="0.3" pointerEvents="none" />
      
    </g>
  );
};

// ================= SCENE 6 =================
const Scene6 = ({ localFrame, fps, durationFrames, progress, t }) => {
  // Animations
  const lightFlicker = 0.85 + Math.sin(t * 20) * 0.05 + Math.cos(t * 13) * 0.05 + Math.sin(t * 37) * 0.05;
  const secondsAngle = (t * 90) % 360; // Fast ticking for anxiety effect
  const minutesAngle = (t * 5) % 360;
  const cloudOffset = -(t * 8) % 400;

  return (
    <g id="Scene6_BankOffice">
      <defs>
        {/* Wall & Floor Gradients */}
        <linearGradient id="S6_wallGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#CFD8DC" />
          <stop offset="100%" stopColor="#90A4AE" />
        </linearGradient>
        <linearGradient id="S6_floorGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#78909C" />
          <stop offset="100%" stopColor="#455A64" />
        </linearGradient>
        
        {/* Window Sky Gradient */}
        <linearGradient id="S6_skyGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#546E7A" />
          <stop offset="100%" stopColor="#B0BEC5" />
        </linearGradient>

        {/* Frosted Glass Gradient */}
        <linearGradient id="S6_frostedGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="rgba(255,255,255,0.6)" />
          <stop offset="50%" stopColor="rgba(207,216,220,0.8)" />
          <stop offset="100%" stopColor="rgba(255,255,255,0.5)" />
        </linearGradient>

        {/* Fluorescent Light Glow */}
        <radialGradient id="S6_lightGlow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor="rgba(227, 242, 253, 0.6)" />
          <stop offset="100%" stopColor="rgba(227, 242, 253, 0)" />
        </radialGradient>
      </defs>

      {/* BACKGROUND WALL */}
      <rect x="0" y="-180" width="1080" height="1530" fill="url(#S6_wallGrad)" />

      {/* CEILING & FLUORESCENT LIGHTS */}
      <polygon points="0,-180 1080,-180 980,50 100,50" fill="#ECEFF1" stroke={INK} strokeWidth="4" />
      <g opacity={lightFlicker}>
        <polygon points="200,-100 880,-100 840,-20 240,-20" fill="#FFFFFF" stroke={INK} strokeWidth="3" />
        <rect x="0" y="-180" width="1080" height="800" fill="url(#S6_lightGlow)" style={{ mixBlendMode: "screen" }} pointerEvents="none" />
      </g>

      {/* LARGE WINDOW (Right Side) */}
      <g transform="translate(680, 250)">
        {/* Window Frame Outer */}
        <rect x="0" y="0" width="320" height="750" fill="#37474F" stroke={INK} strokeWidth="5" />
        {/* Sky Background */}
        <rect x="10" y="10" width="300" height="730" fill="url(#S6_skyGrad)" />
        
        {/* Animated Clouds */}
        <g transform={`translate(${cloudOffset}, 0)`}>
          <path d="M 50,150 Q 80,120 120,150 Q 160,130 190,160 Q 150,180 50,150 Z" fill="#90A4AE" opacity="0.6" />
          <path d="M 250,250 Q 280,220 320,250 Q 360,230 390,260 Q 350,280 250,250 Z" fill="#90A4AE" opacity="0.6" />
          <path d="M 450,100 Q 480,70 520,100 Q 560,80 590,110 Q 550,130 450,100 Z" fill="#90A4AE" opacity="0.6" />
        </g>

        {/* Cityscape Silhouettes */}
        <rect x="20" y="400" width="60" height="340" fill="#455A64" stroke={INK} strokeWidth="3" />
        <rect x="90" y="300" width="80" height="440" fill="#37474F" stroke={INK} strokeWidth="3" />
        <rect x="180" y="500" width="50" height="240" fill="#546E7A" stroke={INK} strokeWidth="3" />
        <rect x="240" y="250" width="70" height="490" fill="#263238" stroke={INK} strokeWidth="3" />
        
        {/* Window Mullions */}
        <line x1="10" y1="375" x2="310" y2="375" stroke={INK} strokeWidth="4" />
        <line x1="160" y1="10" x2="160" y2="740" stroke={INK} strokeWidth="4" />
        
        {/* Glass Reflection */}
        <polygon points="10,10 100,10 10,200" fill="#FFFFFF" opacity="0.1" />
        <polygon points="10,400 150,400 10,700" fill="#FFFFFF" opacity="0.1" />
      </g>

      {/* FROSTED GLASS OFFICE DOOR (Left Side) */}
      <g transform="translate(60, 200)">
        {/* Door Frame */}
        <rect x="0" y="0" width="280" height="1150" fill="#5D4037" stroke={INK} strokeWidth="5" />
        {/* Frosted Glass */}
        <rect x="20" y="20" width="240" height="1110" fill="url(#S6_frostedGrad)" stroke={INK} strokeWidth="3" />
        {/* Bank Logo (Reversed on glass) */}
        <g transform="translate(140, 400) scale(-1, 1)">
          <circle cx="0" cy="0" r="60" fill="none" stroke="#78909C" strokeWidth="6" opacity="0.7" />
          <rect x="-30" y="-20" width="15" height="50" fill="#78909C" opacity="0.7" />
          <rect x="0" y="-20" width="15" height="50" fill="#78909C" opacity="0.7" />
          <rect x="30" y="-20" width="15" height="50" fill="#78909C" opacity="0.7" />
          <polygon points="-50,-20 65,-20 7,-50" fill="#78909C" opacity="0.7" />
          <rect x="-50" y="30" width="115" height="15" fill="#78909C" opacity="0.7" />
        </g>
        {/* Door Handle */}
        <rect x="220" y="550" width="15" height="80" rx="5" fill="#B0BEC5" stroke={INK} strokeWidth="3" />
      </g>

      {/* TALL FILING CABINETS */}
      <g transform="translate(380, 450)">
        <rect x="0" y="0" width="160" height="900" fill="#B0BEC5" stroke={INK} strokeWidth="4.5" />
        <rect x="10" y="10" width="140" height="200" fill="#CFD8DC" stroke={INK} strokeWidth="3" />
        <rect x="70" y="30" width="40" height="15" fill="#90A4AE" stroke={INK} strokeWidth="2" />
        <rect x="10" y="230" width="140" height="200" fill="#CFD8DC" stroke={INK} strokeWidth="3" />
        <rect x="70" y="250" width="40" height="15" fill="#90A4AE" stroke={INK} strokeWidth="2" />
        <rect x="10" y="450" width="140" height="200" fill="#CFD8DC" stroke={INK} strokeWidth="3" />
        <rect x="70" y="470" width="40" height="15" fill="#90A4AE" stroke={INK} strokeWidth="2" />
        <rect x="10" y="670" width="140" height="200" fill="#CFD8DC" stroke={INK} strokeWidth="3" />
        <rect x="70" y="690" width="40" height="15" fill="#90A4AE" stroke={INK} strokeWidth="2" />
      </g>

      {/* TICKING WALL CLOCK */}
      <g transform="translate(520, 180)">
        <circle cx="0" cy="0" r="70" fill="#263238" stroke={INK} strokeWidth="5" />
        <circle cx="0" cy="0" r="55" fill="#FFFFFF" stroke={INK} strokeWidth="3" />
        {/* Clock Marks */}
        <line x1="0" y1="-45" x2="0" y2="-55" stroke={INK} strokeWidth="4" />
        <line x1="0" y1="45" x2="0" y2="55" stroke={INK} strokeWidth="4" />
        <line x1="-45" y1="0" x2="-55" y2="0" stroke={INK} strokeWidth="4" />
        <line x1="45" y1="0" x2="55" y2="0" stroke={INK} strokeWidth="4" />
        {/* Hands */}
        <line x1="0" y1="0" x2="0" y2="-35" stroke={INK} strokeWidth="5" strokeLinecap="round" transform={`rotate(${minutesAngle})`} />
        <line x1="0" y1="0" x2="0" y2="-45" stroke="#D32F2F" strokeWidth="3" strokeLinecap="round" transform={`rotate(${secondsAngle})`} />
        <circle cx="0" cy="0" r="5" fill={INK} />
      </g>

      {/* BASEBOARD & GROUND PLANE */}
      <rect x="0" y="1350" width="1080" height="750" fill="url(#S6_floorGrad)" />
      <line x1="0" y1="1350" x2="1080" y2="1350" stroke={INK} strokeWidth="5" />
      
      {/* Marble Floor Reflections / Tiles */}
      <g opacity="0.15">
        <polygon points="0,1350 200,1350 -100,2100 -300,2100" fill="#FFFFFF" />
        <polygon points="300,1350 500,1350 300,2100 100,2100" fill="#FFFFFF" />
        <polygon points="600,1350 800,1350 700,2100 500,2100" fill="#FFFFFF" />
        <polygon points="900,1350 1100,1350 1100,2100 900,2100" fill="#FFFFFF" />
      </g>
      <line x1="250" y1="1350" x2="50" y2="2100" stroke="#263238" strokeWidth="3" opacity="0.3" />
      <line x1="540" y1="1350" x2="540" y2="2100" stroke="#263238" strokeWidth="3" opacity="0.3" />
      <line x1="830" y1="1350" x2="1030" y2="2100" stroke="#263238" strokeWidth="3" opacity="0.3" />

      {/* BLACK LEATHER EXECUTIVE CHAIR (Behind Manager) */}
      <g transform="translate(540, 1250)">
        <ellipse cx="0" cy="100" rx="80" ry="20" fill="rgba(20,14,11,0.26)" />
        {/* Base & Wheels */}
        <rect x="-10" y="60" width="20" height="40" fill="#455A64" stroke={INK} strokeWidth="4" />
        <line x1="-50" y1="90" x2="50" y2="90" stroke="#263238" strokeWidth="8" strokeLinecap="round" />
        <circle cx="-50" cy="95" r="10" fill="#212121" stroke={INK} strokeWidth="3" />
        <circle cx="50" cy="95" r="10" fill="#212121" stroke={INK} strokeWidth="3" />
        {/* Seat & Backrest */}
        <path d="M -60,60 Q 0,80 60,60 L 50,30 L -50,30 Z" fill="#212121" stroke={INK} strokeWidth="4" />
        <path d="M -50,30 L -40,-150 Q 0,-180 40,-150 L 50,30 Z" fill="#263238" stroke={INK} strokeWidth="4.5" />
        {/* Tufting lines */}
        <line x1="-30" y1="-100" x2="30" y2="-100" stroke={INK} strokeWidth="3" opacity="0.5" />
        <line x1="-35" y1="-50" x2="35" y2="-50" stroke={INK} strokeWidth="3" opacity="0.5" />
        <line x1="-40" y1="0" x2="40" y2="0" stroke={INK} strokeWidth="3" opacity="0.5" />
      </g>

      {/* CHARACTER: BANK MANAGER */}
      <FrontCartoonPuppet 
        character={CAST.manager} 
        x={540} 
        y={1350} 
        scale={1.12} 
        facing={1} 
        frame={localFrame} 
        fps={fps} 
        posture="standing" 
        expression="angry" 
        leftArm="hold_phone" 
        rightArm="point_out" 
        leftHeld="phone" 
        rightHeld="none" 
        talking={true} 
        emote="anger" 
      />

      {/* FOREGROUND: LARGE MAHOGANY DESK */}
      <g transform="translate(140, 1200)">
        {/* Desk Shadow */}
        <ellipse cx="400" cy="280" rx="420" ry="40" fill="rgba(20,14,11,0.26)" />
        
        {/* Desk Front Panel */}
        <rect x="0" y="50" width="800" height="230" fill="#4E342E" stroke={INK} strokeWidth="5" />
        {/* Desk Drawers / Details */}
        <rect x="20" y="70" width="200" height="190" fill="#3E2723" stroke={INK} strokeWidth="4" />
        <rect x="580" y="70" width="200" height="190" fill="#3E2723" stroke={INK} strokeWidth="4" />
        <line x1="120" y1="70" x2="120" y2="260" stroke={INK} strokeWidth="3" opacity="0.5" />
        <line x1="680" y1="70" x2="680" y2="260" stroke={INK} strokeWidth="3" opacity="0.5" />
        
        {/* Desk Top (Perspective) */}
        <polygon points="-40,50 840,50 800,0 0,0" fill="#5D4037" stroke={INK} strokeWidth="5" />
        
        {/* PROPS ON DESK */}
        {/* Neat Stacks of Paperwork */}
        <g transform="translate(100, 10)">
          <rect x="0" y="0" width="90" height="30" fill="#FFFFFF" stroke={INK} strokeWidth="3" transform="rotate(-5)" />
          <rect x="5" y="-5" width="90" height="30" fill="#F5F5F5" stroke={INK} strokeWidth="3" />
          <rect x="10" y="-10" width="90" height="30" fill="#FFFFFF" stroke={INK} strokeWidth="3" />
          {/* Text lines on top paper */}
          <line x1="20" y1="0" x2="80" y2="0" stroke={INK} strokeWidth="2" />
          <line x1="20" y1="8" x2="70" y2="8" stroke={INK} strokeWidth="2" />
        </g>

        <g transform="translate(600, 15)">
          <rect x="0" y="0" width="80" height="25" fill="#FFFFFF" stroke={INK} strokeWidth="3" transform="rotate(8)" />
          <rect x="-5" y="-8" width="80" height="25" fill="#E0E0E0" stroke={INK} strokeWidth="3" />
        </g>

        {/* Executive Pen Holder */}
        <g transform="translate(250, 5)">
          <rect x="0" y="15" width="40" height="25" fill="#263238" stroke={INK} strokeWidth="3" />
          <ellipse cx="20" cy="15" rx="20" ry="8" fill="#37474F" stroke={INK} strokeWidth="3" />
          <line x1="10" y1="15" x2="5" y2="-15" stroke="#FFD54F" strokeWidth="4" strokeLinecap="round" />
          <line x1="25" y1="15" x2="35" y2="-10" stroke="#FFD54F" strokeWidth="4" strokeLinecap="round" />
        </g>

        {/* Nameplate */}
        <g transform="translate(350, 20)">
          <polygon points="0,20 100,20 90,0 10,0" fill="#FFC107" stroke={INK} strokeWidth="3" />
          <rect x="15" y="5" width="70" height="10" fill="#3E2723" />
        </g>
      </g>

    </g>
  );
};

// ================= SCENE 7 =================
const Scene7 = ({ localFrame, fps, progress, t }) => {
  const pulse = Math.sin(t * 3) * 0.15 + 0.85;
  const twinkle1 = Math.sin(t * 4) * 0.5 + 0.5;
  const twinkle2 = Math.cos(t * 5) * 0.5 + 0.5;

  return (
    <g id="Scene7">
      <defs>
        <linearGradient id="s7_sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1A1525" />
          <stop offset="40%" stopColor="#3B2645" />
          <stop offset="75%" stopColor="#8C4253" />
          <stop offset="100%" stopColor="#D97A53" />
        </linearGradient>
        
        <radialGradient id="s7_lampGlow" cx="0.5" cy="0.2" r="0.8">
          <stop offset="0%" stopColor="rgba(255, 220, 150, 0.9)" />
          <stop offset="30%" stopColor="rgba(255, 180, 100, 0.4)" />
          <stop offset="100%" stopColor="rgba(255, 150, 50, 0)" />
        </radialGradient>

        <linearGradient id="s7_puddleReflect" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="rgba(255, 200, 120, 0.6)" />
          <stop offset="100%" stopColor="rgba(92, 58, 77, 0.8)" />
        </linearGradient>
      </defs>

      {/* BACKGROUND SKY */}
      <rect x="0" y="-180" width="1080" height="1530" fill="url(#s7_sky)" />

      {/* DISTANT CITY SKYLINE */}
      <g opacity="0.8">
        <path 
          d="M0,1350 L0,1150 L60,1150 L60,1080 L140,1080 L140,1180 L220,1180 L220,1020 L320,1020 L320,1120 L420,1120 L420,1050 L500,1050 L500,1200 L620,1200 L620,1100 L720,1100 L720,1170 L850,1170 L850,980 L960,980 L960,1080 L1080,1080 L1080,1350 Z" 
          fill="#140D18" 
          stroke={INK} 
          strokeWidth="4" 
        />
        {/* Twinkling City Lights */}
        <g fill="#FFD280" opacity={twinkle1}>
          <rect x="80" y="1100" width="15" height="20" />
          <rect x="250" y="1050" width="15" height="20" />
          <rect x="650" y="1130" width="15" height="20" />
          <rect x="880" y="1020" width="15" height="20" />
        </g>
        <g fill="#FFD280" opacity={twinkle2}>
          <rect x="100" y="1130" width="15" height="20" />
          <rect x="280" y="1100" width="15" height="20" />
          <rect x="450" y="1080" width="15" height="20" />
          <rect x="910" y="1060" width="15" height="20" />
        </g>
      </g>

      {/* LARGE OAK TREE (Left) */}
      <path 
        d="M-80,1350 L120,1350 L160,900 L380,600 L360,570 L140,820 L120,-180 L-80,-180 Z" 
        fill="#0F0A12" 
        stroke={INK} 
        strokeWidth="5" 
      />
      <path d="M140,400 L300,250 L280,220 L130,350 Z" fill="#0F0A12" stroke={INK} strokeWidth="4" />
      <path d="M150,700 L450,550 L430,520 L145,640 Z" fill="#0F0A12" stroke={INK} strokeWidth="4" />

      {/* GROUND PLANE */}
      <rect x="0" y="1350" width="1080" height="750" fill="#2D2228" />
      <line x1="0" y1="1350" x2="1080" y2="1350" stroke={INK} strokeWidth="6" />
      
      {/* Cobblestone Texture */}
      <g stroke={INK} strokeWidth="3" opacity="0.2" fill="none">
        {Array.from({ length: 12 }).map((_, i) => (
          <path key={`h-${i}`} d={`M0,${1370 + i * 50 + (i * i * 1.5)} Q540,${1380 + i * 55 + (i * i * 1.5)} 1080,${1370 + i * 50 + (i * i * 1.5)}`} />
        ))}
        {Array.from({ length: 15 }).map((_, i) => (
          <line key={`v-${i}`} x1={-200 + i * 100} y1="1350" x2={-400 + i * 150} y2="2100" />
        ))}
      </g>

      {/* PUDDLE */}
      <ellipse cx="780" cy="1480" rx="160" ry="35" fill="url(#s7_puddleReflect)" stroke={INK} strokeWidth="3" />
      <ellipse cx="780" cy="1480" rx="140" ry="25" fill="none" stroke="#FFD280" strokeWidth="2" opacity={0.3 * pulse} />

      {/* STREETLAMP (Right) */}
      <g id="s7_streetlamp">
        {/* Base & Pole */}
        <path d="M880,1350 L960,1350 L940,1250 L900,1250 Z" fill="#1A1A1A" stroke={INK} strokeWidth="4" />
        <rect x="905" y="450" width="30" height="800" fill="#222" stroke={INK} strokeWidth="4" />
        {/* Lamp Head */}
        <path d="M870,450 L970,450 L1000,300 L840,300 Z" fill="#1A1A1A" stroke={INK} strokeWidth="4" />
        <path d="M840,300 Q920,200 1000,300 Z" fill="#111" stroke={INK} strokeWidth="4" />
        {/* Glowing Bulb */}
        <circle cx="920" cy="380" r="35" fill="#FFF2CC" stroke="#FFB84D" strokeWidth="4" opacity={pulse} />
        {/* Light Cone */}
        <polygon 
          points="920,380 1300,1600 300,1600" 
          fill="url(#s7_lampGlow)" 
          opacity={0.6 * pulse} 
          style={{ mixBlendMode: 'screen' }} 
        />
      </g>

      {/* TRASH CAN */}
      <ellipse cx="200" cy="1330" rx="50" ry="15" fill="rgba(20,14,11,0.5)" />
      <path d="M160,1330 L150,1180 L250,1180 L240,1330 Z" fill="#4A5559" stroke={INK} strokeWidth="4" />
      <ellipse cx="200" cy="1180" rx="50" ry="15" fill="#2C3539" stroke={INK} strokeWidth="4" />
      <line x1="170" y1="1200" x2="175" y2="1310" stroke={INK} strokeWidth="3" opacity="0.5" />
      <line x1="200" y1="1200" x2="200" y2="1310" stroke={INK} strokeWidth="3" opacity="0.5" />
      <line x1="230" y1="1200" x2="225" y2="1310" stroke={INK} strokeWidth="3" opacity="0.5" />

      {/* BENCH (BACKREST & BACK LEGS) */}
      <g id="s7_bench_back">
        {/* Shadows */}
        <ellipse cx="380" cy="1350" rx="25" ry="10" fill="rgba(20,14,11,0.4)" />
        <ellipse cx="700" cy="1350" rx="25" ry="10" fill="rgba(20,14,11,0.4)" />
        {/* Back Legs */}
        <rect x="370" y="1220" width="20" height="130" fill="#1A1A1A" stroke={INK} strokeWidth="4" />
        <rect x="690" y="1220" width="20" height="130" fill="#1A1A1A" stroke={INK} strokeWidth="4" />
        {/* Back Slats */}
        <rect x="320" y="1100" width="440" height="25" rx="5" fill="#5C3A21" stroke={INK} strokeWidth="4" />
        <rect x="320" y="1140" width="440" height="25" rx="5" fill="#5C3A21" stroke={INK} strokeWidth="4" />
        <rect x="320" y="1180" width="440" height="25" rx="5" fill="#5C3A21" stroke={INK} strokeWidth="4" />
        {/* Back Supports */}
        <rect x="370" y="1100" width="20" height="120" fill="#1A1A1A" stroke={INK} strokeWidth="4" />
        <rect x="690" y="1100" width="20" height="120" fill="#1A1A1A" stroke={INK} strokeWidth="4" />
      </g>

      {/* CHARACTER */}
      <ellipse cx="540" cy="1350" rx="90" ry="25" fill="rgba(20,14,11,0.5)" />
      <FrontCartoonPuppet 
        character={CAST.hero} 
        x={540} 
        y={1350} 
        scale={1.12} 
        facing={1} 
        frame={localFrame} 
        fps={fps} 
        posture="seated" 
        expression="sad" 
        leftArm="hold_phone" 
        rightArm="chest" 
        leftHeld="phone" 
        rightHeld="none" 
        phoneText="REPORT?" 
        talking={false} 
        emote="question" 
      />

      {/* BENCH (SEAT, FRONT LEGS & ARMRESTS) */}
      <g id="s7_bench_front">
        {/* Front Legs */}
        <rect x="340" y="1250" width="20" height="100" fill="#1A1A1A" stroke={INK} strokeWidth="4" />
        <rect x="720" y="1250" width="20" height="100" fill="#1A1A1A" stroke={INK} strokeWidth="4" />
        {/* Seat Slats */}
        <rect x="310" y="1230" width="460" height="20" rx="5" fill="#70472A" stroke={INK} strokeWidth="4" />
        <rect x="300" y="1250" width="480" height="20" rx="5" fill="#5C3A21" stroke={INK} strokeWidth="4" />
        {/* Cast Iron Armrests */}
        <path d="M370,1160 Q340,1160 340,1250" fill="none" stroke="#1A1A1A" strokeWidth="16" strokeLinecap="round" />
        <path d="M370,1160 Q340,1160 340,1250" fill="none" stroke={INK} strokeWidth="20" strokeLinecap="round" style={{ mixBlendMode: 'multiply' }} opacity="0.5" />
        <path d="M690,1160 Q720,1160 720,1250" fill="none" stroke="#1A1A1A" strokeWidth="16" strokeLinecap="round" />
        <path d="M690,1160 Q720,1160 720,1250" fill="none" stroke={INK} strokeWidth="20" strokeLinecap="round" style={{ mixBlendMode: 'multiply' }} opacity="0.5" />
      </g>

      {/* FALLING AUTUMN LEAVES */}
      <g>
        {/* Static leaves on ground */}
        <path d="M400,1380 Q410,1370 420,1380 Q410,1390 400,1380 Z" fill="#D96A53" stroke={INK} strokeWidth="2" />
        <path d="M650,1410 Q660,1400 670,1410 Q660,1420 650,1410 Z" fill="#A64B38" stroke={INK} strokeWidth="2" transform="rotate(45 660 1410)" />
        <path d="M280,1360 Q290,1350 300,1360 Q290,1370 280,1360 Z" fill="#D96A53" stroke={INK} strokeWidth="2" transform="rotate(-30 290 1360)" />
        
        {/* Animated falling leaves */}
        {Array.from({ length: 7 }).map((_, i) => {
          const startX = 150 + i * 130;
          const speed = 3 + i * 0.5;
          const yPos = ((localFrame * speed) + i * 300) % 2200 - 200;
          const rot = Math.sin(t * 2 + i) * 40 + t * 30;
          const sway = Math.sin(t * 1.5 + i) * 60;
          return (
            <path 
              key={`leaf-${i}`}
              d="M0,0 Q10,-10 20,0 Q10,10 0,0 Z" 
              fill={i % 2 === 0 ? "#D96A53" : "#A64B38"} 
              stroke={INK} 
              strokeWidth="2" 
              transform={`translate(${startX + sway}, ${yPos}) rotate(${rot}) scale(1.2)`} 
            />
          );
        })}
      </g>
    </g>
  );
};

export const SCENE_RENDERERS = [Scene0, Scene1, Scene2, Scene3, Scene4, Scene5, Scene6, Scene7];
