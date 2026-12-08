import React from 'react';
import { interpolate, spring } from 'remotion';
import { PuppetCharacter } from './PuppetCharacter.jsx';
import { ClashSparks, STORY_GROUND_Y } from './ParametricSets.jsx';

const INK = "#4A3B32";

// ================= SCENE 0 =================
const S0_COLORS = {
  bg: "#FDF6E3",
  floor: "#E9DCC9",
  board: "#2A4B3C",
  boardFrame: "#8B5A2B",
  earthOcean: "#A8DADC",
  earthLand: "#457B9D",
  wallHighlight: "#E63946",
  chalk: "#F1FAEE",
  woodDark: "#5C3A21"
};

const Scene0 = ({ localFrame, fps, durationFrames, progress, t }) => {
  // Animations
  const boardScale = spring({ frame: localFrame - 10, fps, config: { damping: 14 } });
  const earthRot = t * 8;
  const wallPulse = 1 + Math.sin(t * 6) * 0.08;
  const xPop = spring({ frame: localFrame - 75, fps, config: { damping: 12 } });
  const arrowFloat = Math.sin(t * 4) * 10;

  return (
    <g>
      {/* BACKGROUND */}
      <rect x="-180" y="-180" width="1440" height="2280" fill={S0_COLORS.bg} />
      
      {/* FLOOR */}
      <rect 
        x="-180" 
        y={STORY_GROUND_Y - 150} 
        width="1440" 
        height="1000" 
        fill={S0_COLORS.floor} 
        stroke={INK} 
        strokeWidth="4" 
      />
      <line x1="-180" y1={STORY_GROUND_Y - 150} x2="1260" y2={STORY_GROUND_Y - 150} stroke={INK} strokeWidth="6" />

      {/* CLASSROOM DESK (Right side) */}
      <g transform={`translate(950, ${STORY_GROUND_Y})`}>
        {/* Desk Legs */}
        <rect x="-80" y="-200" width="15" height="200" fill={S0_COLORS.woodDark} stroke={INK} strokeWidth="4" />
        <rect x="65" y="-200" width="15" height="200" fill={S0_COLORS.woodDark} stroke={INK} strokeWidth="4" />
        {/* Desk Top */}
        <rect x="-100" y="-220" width="200" height="25" rx="5" fill={S0_COLORS.boardFrame} stroke={INK} strokeWidth="4" />
        {/* Books */}
        <rect x="-60" y="-250" width="70" height="30" rx="4" fill="#E07A5F" stroke={INK} strokeWidth="4" />
        <rect x="-50" y="-275" width="60" height="25" rx="4" fill="#F4A261" stroke={INK} strokeWidth="4" />
        {/* Apple */}
        <circle cx="40" cy="-240" r="20" fill="#E63946" stroke={INK} strokeWidth="4" />
        <path d="M 40 -260 Q 45 -270 55 -265" fill="none" stroke="#2A9D8F" strokeWidth="4" strokeLinecap="round" />
      </g>

      {/* CHALKBOARD (Center-Right) */}
      <g transform={`translate(680, 880) scale(${boardScale})`}>
        {/* Frame */}
        <rect x="-420" y="-320" width="840" height="640" rx="15" fill={S0_COLORS.boardFrame} stroke={INK} strokeWidth="6" />
        <rect x="-400" y="-300" width="800" height="600" rx="8" fill={S0_COLORS.board} stroke={INK} strokeWidth="4" />
        
        {/* Chalk Tray */}
        <rect x="-410" y="300" width="820" height="20" fill={S0_COLORS.woodDark} stroke={INK} strokeWidth="4" />
        <rect x="-200" y="290" width="40" height="10" fill={S0_COLORS.chalk} stroke={INK} strokeWidth="2" />
        <rect x="-150" y="290" width="30" height="10" fill="#F4A261" stroke={INK} strokeWidth="2" />

        {/* Chalkboard Content: Earth & Mythical Great Wall */}
        <g transform="translate(-50, 0)">
          {/* Earth Base */}
          <circle cx="0" cy="0" r="200" fill={S0_COLORS.earthOcean} stroke={INK} strokeWidth="6" />
          
          {/* Rotating Landmass & Wall */}
          <g transform={`rotate(${earthRot})`}>
            {/* Abstract Asia Landmass */}
            <path 
              d="M -120 -120 Q 0 -220 120 -100 Q 180 0 100 120 Q 0 180 -100 100 Q -180 0 -120 -120 Z" 
              fill={S0_COLORS.earthLand} 
              stroke={INK} 
              strokeWidth="5" 
              strokeLinejoin="round" 
            />
            {/* Exaggerated Great Wall (The Myth) */}
            <g transform={`scale(${wallPulse})`}>
              <path 
                d="M -140 -40 L -70 -90 L 0 -30 L 70 -80 L 140 -20" 
                fill="none" 
                stroke={S0_COLORS.wallHighlight} 
                strokeWidth="20" 
                strokeLinejoin="round" 
                strokeLinecap="round" 
              />
              <path 
                d="M -140 -40 L -70 -90 L 0 -30 L 70 -80 L 140 -20" 
                fill="none" 
                stroke={S0_COLORS.chalk} 
                strokeWidth="6" 
                strokeLinejoin="round" 
                strokeLinecap="round" 
                strokeDasharray="10 10"
              />
            </g>
          </g>

          {/* Chalk Arrow pointing to Wall */}
          <g transform={`translate(240, ${-100 + arrowFloat})`}>
            <path d="M 50 -50 Q 0 -20 -30 20" fill="none" stroke={S0_COLORS.chalk} strokeWidth="8" strokeLinecap="round" />
            <path d="M -30 20 L -10 0 M -30 20 L -30 -10" fill="none" stroke={S0_COLORS.chalk} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
            {/* Chalk Eye Symbol */}
            <path d="M 40 -90 Q 70 -120 100 -90 Q 70 -60 40 -90 Z" fill="none" stroke={S0_COLORS.chalk} strokeWidth="6" />
            <circle cx="70" cy="-90" r="10" fill={S0_COLORS.chalk} />
          </g>
        </g>

        {/* Myth Busted 'X' (Appears later) */}
        <g transform={`translate(220, 150) scale(${xPop})`}>
          <circle cx="0" cy="0" r="80" fill="#E63946" stroke={INK} strokeWidth="6" />
          <path d="M -40 -40 L 40 40 M -40 40 L 40 -40" fill="none" stroke={S0_COLORS.bg} strokeWidth="24" strokeLinecap="round" />
        </g>
      </g>

      {/* MAIN CHARACTER (Left side, presenting the myth) */}
      <PuppetCharacter
        x={280}
        y={STORY_GROUND_Y}
        scale={1.35}
        facing={1}
        frame={localFrame}
        fps={fps}
        role="modern_viewer"
        expression={localFrame > 75 ? "shocked" : "happy"}
        action="present_ta_da"
        prop="none"
        emote={localFrame > 75 ? "shock_lines" : "none"}
      />
    </g>
  );
};

// ================= SCENE 1 =================
const S1_STARS = Array.from({ length: 40 }).map((_, i) => ({
  x: 100 + Math.random() * 880,
  y: 450 + Math.random() * 900,
  r: 1.5 + Math.random() * 2.5,
  speed: 1 + Math.random() * 2,
  offset: Math.random() * Math.PI * 2,
}));

const Scene1 = ({ localFrame, fps, durationFrames, progress, t }) => {
  // Springs for animations
  const hudScale = spring({ frame: localFrame - 25, fps, config: { damping: 14 } });
  const xProgress = spring({ frame: localFrame - 55, fps, config: { damping: 12 } });
  
  // Continuous floating motions
  const astroFloatY = Math.sin(t * 1.5) * 20;
  const astroFloatX = Math.cos(t * 1.1) * 15;
  const earthRotation = t * 2;

  return (
    <g>
      {/* BACKGROUND: ISS Interior Wall */}
      <rect x="-180" y="-180" width="1440" height="2280" fill="#3A3D56" />
      
      {/* ISS Interior Details (Rivets and Panel Lines) */}
      <g stroke={INK} strokeWidth="4" opacity="0.4" strokeLinecap="round">
        <line x1="50" y1="200" x2="1030" y2="200" />
        <line x1="50" y1="300" x2="1030" y2="300" />
        <line x1="540" y1="-180" x2="540" y2="450" />
        {[100, 300, 500, 700, 900].map((cx, i) => (
          <circle key={`rivet1-${i}`} cx={cx} cy="250" r="5" fill={INK} />
        ))}
      </g>

      {/* WINDOW CLIP PATH */}
      <defs>
        <clipPath id="S1_windowClip">
          <rect x="100" y="450" width="880" height="900" rx="300" />
        </clipPath>
      </defs>

      {/* WINDOW VIEW (Space & Earth) */}
      <g clipPath="url(#S1_windowClip)">
        {/* Deep Space */}
        <rect x="100" y="450" width="880" height="900" fill="#1A1C33" />
        
        {/* Twinkling Stars */}
        {S1_STARS.map((star, i) => (
          <circle
            key={`star-${i}`}
            cx={star.x}
            cy={star.y}
            r={star.r}
            fill="#FFF5D1"
            opacity={0.3 + 0.7 * Math.sin(t * star.speed + star.offset)}
          />
        ))}

        {/* Earth */}
        <g transform={`rotate(${earthRotation}, 540, 1250)`}>
          {/* Ocean */}
          <circle cx="540" cy="1250" r="650" fill="#5D98CE" stroke={INK} strokeWidth="6" />
          
          {/* Landmasses */}
          <path
            d="M -50 1100 Q 150 950 350 1000 T 650 850 T 950 950 L 1200 1200 L -50 1200 Z"
            fill="#8CB369"
            stroke={INK}
            strokeWidth="6"
            strokeLinejoin="round"
          />
          <path
            d="M 600 700 Q 750 600 900 650 T 1150 800 L 1150 1250 L 600 1250 Z"
            fill="#7A9E58"
            stroke={INK}
            strokeWidth="6"
            strokeLinejoin="round"
          />
        </g>

        {/* HUD / Myth Indicator (Targeting the Wall) */}
        <g transform={`translate(700, 950) scale(${hudScale}) translate(-700, -950)`}>
          {/* HUD Reticle */}
          <circle cx="700" cy="950" r="90" fill="rgba(255, 255, 255, 0.1)" stroke="#FFFFFF" strokeWidth="6" strokeDasharray="15 15" />
          
          {/* Mini Stylized Great Wall */}
          <path
            d="M 630 970 L 660 930 L 700 960 L 740 910 L 770 950"
            fill="none"
            stroke={INK}
            strokeWidth="14"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M 630 970 L 660 930 L 700 960 L 740 910 L 770 950"
            fill="none"
            stroke="#E8D8C8"
            strokeWidth="6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Big Red X (Myth Busted) */}
          <g transform={`translate(700, 950) scale(${xProgress}) translate(-700, -950)`}>
            <path d="M 640 890 L 760 1010 M 760 890 L 640 1010" fill="none" stroke={INK} strokeWidth="24" strokeLinecap="round" />
            <path d="M 640 890 L 760 1010 M 760 890 L 640 1010" fill="none" stroke="#FF4B4B" strokeWidth="14" strokeLinecap="round" />
          </g>
        </g>
      </g>

      {/* WINDOW FRAME (Border) */}
      <rect x="100" y="450" width="880" height="900" rx="300" fill="none" stroke="#5A5E7A" strokeWidth="36" />
      <rect x="100" y="450" width="880" height="900" rx="300" fill="none" stroke={INK} strokeWidth="6" />
      <rect x="118" y="468" width="844" height="864" rx="282" fill="none" stroke={INK} strokeWidth="6" />

      {/* FOREGROUND: Floating Astronaut */}
      <g transform={`translate(${astroFloatX}, ${astroFloatY})`}>
        {/* Backpack */}
        <rect x="120" y="1300" width="180" height="280" rx="30" fill="#D1D5DE" stroke={INK} strokeWidth="6" />
        
        {/* Body */}
        <path
          d="M 250 1350 C 400 1350, 480 1500, 480 1850 L 80 1850 C 80 1500, 150 1350, 250 1350 Z"
          fill="#F4F5F7"
          stroke={INK}
          strokeWidth="6"
          strokeLinejoin="round"
        />
        
        {/* Suit Details (Stripes & Panels) */}
        <path d="M 250 1500 L 450 1500" fill="none" stroke={INK} strokeWidth="6" strokeLinecap="round" />
        <rect x="280" y="1550" width="100" height="60" rx="10" fill="#FF6B6B" stroke={INK} strokeWidth="6" />
        <circle cx="330" cy="1580" r="12" fill="#FFFFFF" />

        {/* Pointing Arm (Back Layer - Outline) */}
        <path d="M 350 1450 C 500 1400, 600 1150, 650 1050" fill="none" stroke={INK} strokeWidth="66" strokeLinecap="round" />
        {/* Pointing Arm (Front Layer - Fill) */}
        <path d="M 350 1450 C 500 1400, 600 1150, 650 1050" fill="none" stroke="#F4F5F7" strokeWidth="54" strokeLinecap="round" />
        
        {/* Glove Outline */}
        <circle cx="650" cy="1050" r="38" fill={INK} />
        {/* Finger Outline */}
        <path d="M 650 1050 L 690 990" fill="none" stroke={INK} strokeWidth="26" strokeLinecap="round" />
        
        {/* Glove Fill */}
        <circle cx="650" cy="1050" r="32" fill="#D1D5DE" />
        {/* Finger Fill */}
        <path d="M 650 1050 L 690 990" fill="none" stroke="#D1D5DE" strokeWidth="14" strokeLinecap="round" />

        {/* Helmet */}
        <ellipse cx="320" cy="1220" rx="140" ry="130" fill="#FFFFFF" stroke={INK} strokeWidth="6" />
        
        {/* Visor */}
        <path
          d="M 360 1120 C 460 1120, 480 1220, 450 1290 C 400 1320, 360 1270, 360 1270 Z"
          fill="#7CA1C0"
          stroke={INK}
          strokeWidth="6"
          strokeLinejoin="round"
        />
        
        {/* Visor Reflection */}
        <path
          d="M 380 1150 C 430 1150, 440 1200, 430 1240"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="8"
          strokeLinecap="round"
          opacity="0.6"
        />
      </g>
    </g>
  );
};

// ================= SCENE 2 =================
const S2_COLORS = {
  sky: "#F4E1D2",
  sun: "#FFC371",
  cloud: "#FFFFFF",
  mountainBack: "#E6CBA8",
  mountainMid: "#D4B48F",
  mountainFront: "#C29B76",
  wallBase: "#D4B48F", // Deliberately matches mountainMid
  wallTop: "#CBAA85",
  accent: "#E07A5F",
  bubbleBg: "#FFF9F2"
};

const Scene2 = ({ localFrame, fps, durationFrames, progress, t }) => {
  // Animations
  const cloudOffset = t * 15;
  const sunBob = Math.sin(t * 2) * 10;
  
  // Spring for the zoom bubble popping in
  const bubblePop = spring({
    frame: Math.max(0, localFrame - 30),
    fps,
    config: { damping: 12, stiffness: 120 }
  });

  // Spring for the measurement arrows inside the bubble
  const arrowExtend = spring({
    frame: Math.max(0, localFrame - 50),
    fps,
    config: { damping: 14 }
  });

  return (
    <g id="Scene2_MythVsFact_WallSize">
      {/* 1. FULL-BLEED BACKGROUND */}
      <rect x="-180" y="-180" width="1440" height="2280" fill={S2_COLORS.sky} />

      {/* 2. SKY ELEMENTS (Clear of top captions y: 0-410) */}
      <g transform={`translate(0, ${sunBob})`}>
        <circle cx="850" cy="480" r="90" fill={S2_COLORS.sun} stroke={INK} strokeWidth="4.5" />
        {/* Sun rays */}
        <line x1="850" y1="350" x2="850" y2="310" stroke={INK} strokeWidth="4.5" strokeLinecap="round" />
        <line x1="850" y1="610" x2="850" y2="650" stroke={INK} strokeWidth="4.5" strokeLinecap="round" />
        <line x1="720" y1="480" x2="680" y2="480" stroke={INK} strokeWidth="4.5" strokeLinecap="round" />
        <line x1="980" y1="480" x2="1020" y2="480" stroke={INK} strokeWidth="4.5" strokeLinecap="round" />
      </g>

      {/* Clouds */}
      <g stroke={INK} strokeWidth="4.5" strokeLinejoin="round" strokeLinecap="round">
        <path
          d="M 200 550 Q 220 510 260 510 Q 300 480 350 510 Q 390 510 400 550 Z"
          fill={S2_COLORS.cloud}
          transform={`translate(${cloudOffset}, 0)`}
        />
        <path
          d="M 900 650 Q 920 620 950 620 Q 990 600 1030 620 Q 1060 620 1070 650 Z"
          fill={S2_COLORS.cloud}
          transform={`translate(${cloudOffset * 0.6}, 0)`}
        />
      </g>

      {/* 3. MOUNTAIN LANDSCAPE */}
      <g stroke={INK} strokeWidth="4.5" strokeLinejoin="round">
        {/* Back Mountain */}
        <path
          d="M -180 1100 Q 200 950 500 1150 T 1260 1050 L 1260 2280 L -180 2280 Z"
          fill={S2_COLORS.mountainBack}
        />
        
        {/* Mid Mountain (Where the wall is) */}
        <path
          d="M -180 1350 Q 250 1150 600 1350 T 1260 1200 L 1260 2280 L -180 2280 Z"
          fill={S2_COLORS.mountainMid}
        />

        {/* The Great Wall (Camouflaged, winding along the mid mountain ridge) */}
        <g fill={S2_COLORS.wallBase}>
          {/* Wall Base Path */}
          <path
            d="M -180 1350 Q 250 1150 600 1350 T 1260 1200 L 1260 1220 T 600 1370 Q 250 1170 -180 1370 Z"
          />
          {/* Wall Towers */}
          <rect x="100" y="1230" width="30" height="40" rx="4" />
          <rect x="350" y="1225" width="25" height="35" rx="4" />
          <rect x="600" y="1325" width="35" height="45" rx="4" />
          <rect x="850" y="1265" width="28" height="38" rx="4" />
          <rect x="1100" y="1190" width="30" height="40" rx="4" />
        </g>

        {/* Front Mountain */}
        <path
          d="M -180 1650 Q 300 1450 700 1700 T 1260 1550 L 1260 2280 L -180 2280 Z"
          fill={S2_COLORS.mountainFront}
        />
      </g>

      {/* 4. CHARACTER (Archaeologist explaining) */}
      <PuppetCharacter
        x={220}
        y={STORY_GROUND_Y + 50}
        scale={1.3}
        facing={1}
        frame={localFrame}
        fps={fps}
        role="archaeologist"
        expression="eureka"
        action="present_ta_da"
        prop="magnifying_glass"
        emote="none"
      />

      {/* 5. ZOOM BUBBLE (Highlighting the narrow width) */}
      <g transform={`translate(750, 900) scale(${bubblePop})`}>
        {/* Dashed line connecting bubble to the wall */}
        <line
          x1="-150"
          y1="350"
          x2="0"
          y2="0"
          stroke={INK}
          strokeWidth="4"
          strokeDasharray="10, 10"
          opacity={bubblePop}
        />

        {/* Bubble Background */}
        <circle cx="0" cy="0" r="240" fill={S2_COLORS.bubbleBg} stroke={INK} strokeWidth="6" />
        
        {/* Inside Bubble: Top-down view of the wall */}
        <g clipPath="url(#S2_bubbleClip)">
          <clipPath id="S2_bubbleClip">
            <circle cx="0" cy="0" r="237" />
          </clipPath>
          
          {/* Rocky ground inside bubble */}
          <rect x="-240" y="-240" width="480" height="480" fill={S2_COLORS.mountainMid} />
          <circle cx="-100" cy="-80" r="20" fill={S2_COLORS.mountainFront} opacity="0.5" />
          <circle cx="120" cy="150" r="35" fill={S2_COLORS.mountainFront} opacity="0.5" />
          <circle cx="80" cy="-120" r="15" fill={S2_COLORS.mountainFront} opacity="0.5" />

          {/* The Narrow Wall (Top-Down) */}
          <rect x="-40" y="-250" width="80" height="500" fill={S2_COLORS.wallTop} stroke={INK} strokeWidth="4.5" />
          {/* Wall Details (Stones/Crenellations) */}
          <line x1="-40" y1="-150" x2="40" y2="-150" stroke={INK} strokeWidth="3" />
          <line x1="-40" y1="-50" x2="40" y2="-50" stroke={INK} strokeWidth="3" />
          <line x1="-40" y1="50" x2="40" y2="50" stroke={INK} strokeWidth="3" />
          <line x1="-40" y1="150" x2="40" y2="150" stroke={INK} strokeWidth="3" />
          
          {/* Measurement Arrows (Animated) */}
          <g transform={`scale(${arrowExtend})`}>
            {/* Left Arrow */}
            <path d="M -120 0 L -55 0 M -75 -15 L -55 0 L -75 15" fill="none" stroke={S2_COLORS.accent} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
            {/* Right Arrow */}
            <path d="M 120 0 L 55 0 M 75 -15 L 55 0 L 75 15" fill="none" stroke={S2_COLORS.accent} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
            
            {/* Measurement Text Background */}
            <rect x="-45" y="-100" width="90" height="40" rx="8" fill="#FFFFFF" stroke={INK} strokeWidth="3" />
            <text x="0" y="-72" fontFamily="sans-serif" fontSize="24" fontWeight="bold" fill={INK} textAnchor="middle">
              ~ 6 m
            </text>
          </g>
        </g>
        
        {/* Bubble Glass Glare */}
        <path d="M -160 -100 A 180 180 0 0 1 -40 -180" fill="none" stroke="#FFFFFF" strokeWidth="12" strokeLinecap="round" opacity="0.6" />
      </g>
    </g>
  );
};

// ================= SCENE 3 =================
const S3_LINES = [0, 1, 2, 3, 4, 5];

const Scene3 = ({ localFrame, fps, durationFrames, progress, t }) => {
  // Candle flicker effect
  const flicker = 1 + Math.sin(t * 18) * 0.05 + Math.cos(t * 25) * 0.05;
  
  // Quill writing logic
  const totalLines = S3_LINES.length;
  const currentLine = Math.min(totalLines - 1, Math.floor(progress * totalLines));
  const lineProg = Math.max(0, Math.min(1, (progress * totalLines) - currentLine));
  
  // Quill coordinates relative to the rotated parchment
  const qX = -250 + lineProg * 500 + Math.sin(t * 35) * 12;
  const qY = -250 + currentLine * 90 + Math.cos(t * 35) * 8;

  // Floating animation for the vintage blueprint
  const floatY = Math.sin(t * 2) * 15;

  return (
    <g>
      {/* BACKGROUND: Warm 18th Century Study Room */}
      <rect x="-180" y="-180" width="1440" height="2280" fill="#3E2723" />
      
      {/* WALLPAPER STRIPES (Kept subtle and below headroom where possible, though background is fine) */}
      <g opacity="0.1">
        {[...Array(10)].map((_, i) => (
          <rect key={i} x={i * 150 - 100} y="-180" width="75" height="2280" fill="#000000" />
        ))}
      </g>

      {/* VINTAGE BLUEPRINT ON WALL (Y: 450 to 750 - safely below 410 headroom) */}
      <g transform={`translate(250, ${550 + floatY}) rotate(-3)`}>
        {/* Frame */}
        <rect x="-160" y="-140" width="320" height="280" fill="#5D4037" stroke={INK} strokeWidth="6" rx="8" />
        {/* Canvas */}
        <rect x="-140" y="-120" width="280" height="240" fill="#EFEBE9" stroke={INK} strokeWidth="4" />
        {/* Blueprint Drawing: Earth and Rocket */}
        <circle cx="0" cy="60" r="70" fill="none" stroke={INK} strokeWidth="4" />
        <path d="M-70 60 A 70 30 0 0 0 70 60" fill="none" stroke={INK} strokeWidth="3" strokeDasharray="6 6" />
        <path d="M0 60 L0 -40" stroke={INK} strokeWidth="4" strokeDasharray="8 8" />
        <path d="M-25 -40 L25 -40 L0 -90 Z" fill="#B0BEC5" stroke={INK} strokeWidth="4" />
        <circle cx="0" cy="-60" r="10" fill="#FFCA28" stroke={INK} strokeWidth="3" />
      </g>

      {/* DESK SURFACE */}
      <path d="M-180 850 L1260 700 L1260 2280 L-180 2280 Z" fill="#4E342E" stroke={INK} strokeWidth="8" />
      <path d="M-180 900 L1260 750" stroke={INK} strokeWidth="4" opacity="0.3" />

      {/* INKWELL */}
      <g transform="translate(180, 820)">
        <rect x="-45" y="-40" width="90" height="80" rx="15" fill="#263238" stroke={INK} strokeWidth="6" />
        <rect x="-25" y="-60" width="50" height="20" fill="#546E7A" stroke={INK} strokeWidth="6" />
        <path d="M-45 0 C -20 20, 20 20, 45 0" fill="none" stroke={INK} strokeWidth="4" opacity="0.5" />
      </g>

      {/* VINTAGE SPECTACLES */}
      <g transform="translate(850, 1650) rotate(15)">
        <circle cx="-45" cy="0" r="40" fill="#FFF" fillOpacity="0.1" stroke={INK} strokeWidth="6" />
        <circle cx="45" cy="0" r="40" fill="#FFF" fillOpacity="0.1" stroke={INK} strokeWidth="6" />
        <path d="M-5 0 Q 0 -20 5 0" fill="none" stroke={INK} strokeWidth="6" />
        <path d="M-85 0 L-140 -50" fill="none" stroke={INK} strokeWidth="6" strokeLinecap="round" />
      </g>

      {/* PARCHMENT LETTER & QUILL */}
      <g transform="translate(540, 1250) rotate(-6)">
        {/* Paper Shadow */}
        <rect x="-340" y="-440" width="700" height="900" rx="15" fill="#000" opacity="0.2" />
        {/* Paper */}
        <rect x="-350" y="-450" width="700" height="900" rx="15" fill="#FFF3E0" stroke={INK} strokeWidth="6" />
        
        {/* Wax Seal */}
        <g transform="translate(180, 320)">
          <circle r="45" fill="#D32F2F" stroke={INK} strokeWidth="5" />
          <circle r="30" fill="none" stroke={INK} strokeWidth="2" opacity="0.5" />
          <text x="0" y="8" textAnchor="middle" fill="#FFF" fontSize="24" fontWeight="bold" fontFamily="system-ui, sans-serif">1754</text>
        </g>

        {/* Written Lines */}
        {S3_LINES.map(i => {
          const p = Math.max(0, Math.min(1, (progress * totalLines) - i));
          return (
            <line 
              key={i} 
              x1="-250" 
              y1={-250 + i * 90} 
              x2="250" 
              y2={-250 + i * 90} 
              stroke={INK} 
              strokeWidth="8" 
              strokeLinecap="round" 
              strokeDasharray="500" 
              strokeDashoffset={500 * (1 - p)} 
            />
          );
        })}

        {/* Animated Quill */}
        <g transform={`translate(${qX}, ${qY}) rotate(25)`}>
          {/* Feather */}
          <path d="M0 0 Q 60 -120 180 -300 Q 120 -120 0 0" fill="#ECEFF1" stroke={INK} strokeWidth="5" />
          <path d="M0 0 Q -60 -120 180 -300" fill="none" stroke={INK} strokeWidth="5" />
          {/* Feather details */}
          <path d="M30 -60 L70 -80 M60 -120 L100 -140 M90 -180 L130 -200" stroke={INK} strokeWidth="4" strokeLinecap="round" />
          {/* Nib */}
          <path d="M0 0 L -10 20 L 5 15 Z" fill="#263238" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
        </g>
      </g>

      {/* CANDLE (Foreground Right) */}
      <g transform="translate(900, 850)">
        {/* Glow */}
        <circle r={180 * flicker} fill="#FFB300" opacity="0.15" />
        <circle r={100 * flicker} fill="#FFCA28" opacity="0.25" />
        
        {/* Holder */}
        <path d="M-60 100 Q 0 80 60 100 L 40 120 L -40 120 Z" fill="#795548" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
        <rect x="-20" y="80" width="40" height="20" fill="#5D4037" stroke={INK} strokeWidth="5" />
        
        {/* Wax */}
        <rect x="-30" y="-80" width="60" height="160" rx="8" fill="#FFF8E1" stroke={INK} strokeWidth="5" />
        <path d="M-30 -60 Q -15 -40 0 -60 Q 15 -80 30 -50" fill="none" stroke={INK} strokeWidth="4" />
        
        {/* Wick & Flame */}
        <line x1="0" y1="-80" x2="0" y2="-95" stroke={INK} strokeWidth="4" strokeLinecap="round" />
        <path 
          d="M0 -140 Q 20 -100 0 -95 Q -20 -100 0 -140" 
          fill="#FF8F00" 
          stroke={INK} 
          strokeWidth="3"
          transform={`scale(${flicker})`} 
        />
        <path 
          d="M0 -125 Q 10 -105 0 -95 Q -10 -105 0 -125" 
          fill="#FFCA28" 
          transform={`scale(${flicker})`} 
        />
      </g>

    </g>
  );
};

// ================= SCENE 4 =================
const Scene4 = ({ localFrame, fps, durationFrames, progress, t }) => {
  const S4_EARTH_CX = 540;
  const S4_EARTH_CY = 1550;
  const S4_EARTH_R = 850;

  // Smooth entrance for the Earth and Astronaut
  const earthScale = 0.95 + 0.05 * Math.min(1, progress * 2);
  const lightsOpacity = Math.min(1, progress * 1.5);

  // Generate some static stars
  const S4_stars = Array.from({ length: 40 }).map((_, i) => ({
    x: -100 + (Math.sin(i * 342) * 0.5 + 0.5) * 1280,
    y: -100 + (Math.cos(i * 123) * 0.5 + 0.5) * 1200,
    r: 1.5 + Math.abs(Math.sin(i * 77)) * 2,
    offset: i * 0.5,
  }));

  // City light nodes
  const S4_cities = [
    { cx: 250, cy: 1150, r: 12 },
    { cx: 320, cy: 1180, r: 8 },
    { cx: 280, cy: 1250, r: 15 },
    { cx: 400, cy: 1220, r: 10 },
    { cx: 480, cy: 1160, r: 18 },
    { cx: 550, cy: 1240, r: 14 },
    { cx: 620, cy: 1190, r: 9 },
    { cx: 700, cy: 1280, r: 20 },
    { cx: 780, cy: 1220, r: 12 },
    { cx: 850, cy: 1300, r: 16 },
  ];

  return (
    <g>
      <defs>
        <filter id="S4_glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="8" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <filter id="S4_glow_small" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="4" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <clipPath id="S4_earth_clip">
          <circle cx={S4_EARTH_CX} cy={S4_EARTH_CY} r={S4_EARTH_R} />
        </clipPath>
      </defs>

      {/* Deep Space Background */}
      <rect x="-180" y="-180" width="1440" height="2280" fill="#0F172A" />

      {/* Twinkling Stars (Kept clear of main action, but fills the void) */}
      {S4_stars.map((star, i) => (
        <circle
          key={`star-${i}`}
          cx={star.x}
          cy={star.y}
          r={star.r}
          fill="#E2E8F0"
          opacity={0.3 + 0.7 * Math.abs(Math.sin(t * 2 + star.offset))}
        />
      ))}

      {/* Earth Group */}
      <g transform={`scale(${earthScale})`} transformOrigin={`${S4_EARTH_CX} ${S4_EARTH_CY}`}>
        {/* Atmospheric Glow */}
        <circle
          cx={S4_EARTH_CX}
          cy={S4_EARTH_CY}
          r={S4_EARTH_R + 15}
          fill="none"
          stroke="#38BDF8"
          strokeWidth="30"
          opacity="0.3"
          filter="url(#S4_glow)"
        />
        
        {/* Earth Base */}
        <circle cx={S4_EARTH_CX} cy={S4_EARTH_CY} r={S4_EARTH_R} fill="#1E3A8A" stroke={INK} strokeWidth="5" />

        {/* Landmasses and Lights (Clipped to Earth) */}
        <g clipPath="url(#S4_earth_clip)">
          <g transform={`translate(${-t * 15}, 0)`}>
            {/* Continent 1 */}
            <path
              d="M 100,1400 Q 200,1100 400,1150 T 700,1100 T 1000,1250 L 1100,1800 L 0,1800 Z"
              fill="#0F766E"
              stroke={INK}
              strokeWidth="4"
            />
            {/* Continent 2 */}
            <path
              d="M 1100,1300 Q 1250,1150 1400,1200 L 1500,1800 L 1050,1800 Z"
              fill="#0F766E"
              stroke={INK}
              strokeWidth="4"
            />

            {/* City Light Connections (Roads/Grid) */}
            <path
              d="M 250,1150 L 280,1250 L 400,1220 L 480,1160 L 550,1240 L 700,1280 L 850,1300 M 400,1220 L 320,1180 M 550,1240 L 620,1190 L 780,1220 L 850,1300"
              fill="none"
              stroke="#FBBF24"
              strokeWidth="3"
              opacity={lightsOpacity * 0.6}
              filter="url(#S4_glow_small)"
            />

            {/* Glowing Cities */}
            {S4_cities.map((city, i) => (
              <circle
                key={`city-${i}`}
                cx={city.cx}
                cy={city.cy}
                r={city.r}
                fill="#FDE68A"
                filter="url(#S4_glow)"
                opacity={lightsOpacity * (0.6 + 0.4 * Math.sin(t * 3 + i))}
              />
            ))}

            {/* Giant Dam Structure */}
            <g transform="translate(820, 1140)">
              {/* Dam Reservoir (Water) */}
              <path d="M -60,-40 Q 0,-60 60,-30 L 50,20 Q 0,0 -40,10 Z" fill="#0284C7" stroke={INK} strokeWidth="3" />
              {/* Dam Wall */}
              <path d="M -40,10 Q 10,-10 50,20 L 40,50 Q 10,20 -30,40 Z" fill="#94A3B8" stroke={INK} strokeWidth="4" />
              {/* Dam Spillway Lights */}
              <circle cx="-10" cy="20" r="5" fill="#38BDF8" filter="url(#S4_glow)" opacity={lightsOpacity} />
              <circle cx="10" cy="18" r="5" fill="#38BDF8" filter="url(#S4_glow)" opacity={lightsOpacity} />
              <circle cx="30" cy="25" r="5" fill="#38BDF8" filter="url(#S4_glow)" opacity={lightsOpacity} />
              {/* Glowing Energy Lines from Dam */}
              <path d="M 10,18 L 10,60 M -10,20 L -20,65 M 30,25 L 40,70" stroke="#7DD3FC" strokeWidth="3" opacity={lightsOpacity * (0.5 + 0.5 * Math.sin(t * 5))} filter="url(#S4_glow_small)" />
            </g>
          </g>
        </g>
        
        {/* Earth Shadow/Vignette for 3D effect */}
        <circle cx={S4_EARTH_CX} cy={S4_EARTH_CY} r={S4_EARTH_R} fill="url(#S4_earth_shadow)" opacity="0.4" pointerEvents="none" />
        <defs>
          <radialGradient id="S4_earth_shadow" cx="30%" cy="30%" r="70%">
            <stop offset="50%" stopColor="transparent" />
            <stop offset="100%" stopColor="#000000" />
          </radialGradient>
        </defs>
      </g>

      {/* Floating Astronaut (Top Right, clear of captions) */}
      <g transform={`translate(${850 + Math.sin(t) * 15}, ${600 + Math.cos(t * 1.2) * 15}) rotate(${Math.sin(t * 0.8) * 8}) scale(1.2)`}>
        {/* Tether */}
        <path d="M -40,20 Q -150,-50 -300,-20" fill="none" stroke="#64748B" strokeWidth="4" strokeDasharray="8 4" />
        
        {/* Backpack */}
        <rect x="-45" y="-10" width="25" height="60" rx="8" fill="#CBD5E0" stroke={INK} strokeWidth="4" />
        
        {/* Left Arm */}
        <path d="M -20,20 Q -40,40 -30,60" fill="none" stroke="#FFFFFF" strokeWidth="16" strokeLinecap="round" />
        <path d="M -20,20 Q -40,40 -30,60" fill="none" stroke={INK} strokeWidth="20" strokeLinecap="round" style={{ mixBlendMode: 'destination-over' }} />
        
        {/* Legs */}
        <path d="M -10,50 L -15,80" fill="none" stroke="#FFFFFF" strokeWidth="18" strokeLinecap="round" />
        <path d="M -10,50 L -15,80" fill="none" stroke={INK} strokeWidth="22" strokeLinecap="round" style={{ mixBlendMode: 'destination-over' }} />
        <path d="M 15,50 L 25,75" fill="none" stroke="#FFFFFF" strokeWidth="18" strokeLinecap="round" />
        <path d="M 15,50 L 25,75" fill="none" stroke={INK} strokeWidth="22" strokeLinecap="round" style={{ mixBlendMode: 'destination-over' }} />

        {/* Body */}
        <rect x="-25" y="10" width="50" height="50" rx="15" fill="#FFFFFF" stroke={INK} strokeWidth="4" />
        
        {/* Right Arm */}
        <path d="M 20,20 Q 45,10 50,-5" fill="none" stroke="#FFFFFF" strokeWidth="16" strokeLinecap="round" />
        <path d="M 20,20 Q 45,10 50,-5" fill="none" stroke={INK} strokeWidth="20" strokeLinecap="round" style={{ mixBlendMode: 'destination-over' }} />
        
        {/* Helmet */}
        <circle cx="0" cy="-20" r="32" fill="#FFFFFF" stroke={INK} strokeWidth="4" />
        {/* Visor */}
        <path d="M -22,-25 A 24,20 0 0,1 22,-25 A 24,20 0 0,1 -22,-25" fill="#F59E0B" stroke={INK} strokeWidth="4" />
        {/* Visor Reflection */}
        <path d="M -12,-32 A 12,8 0 0,1 12,-32" fill="none" stroke="#FEF3C7" strokeWidth="3" strokeLinecap="round" />
      </g>
    </g>
  );
};

export const SCENE_RENDERERS = [Scene0, Scene1, Scene2, Scene3, Scene4];
