import React from 'react';
import { interpolate, spring } from 'remotion';
import { PuppetCharacter } from './PuppetCharacter.jsx';
import { FrontCartoonPuppet } from './FrontCartoonPuppet.jsx';
import { ClashSparks, STORY_GROUND_Y } from './ParametricSets.jsx';

const INK = "#261D1A";
const CAST = {};

// ================= SCENE 0 =================
const Scene0 = ({ localFrame, fps, durationFrames, progress, t }) => {
  const INK = "#1E293B";
  const S0_COLORS = {
    sky: "#F0F9FF",
    wall: "#E2E8F0",
    ground: "#CBD5E1",
    skin: "#FDBA74",
    shirt: "#38BDF8",
    hair: "#475569",
    radio: "#F87171",
    billboard: "#FDE047",
    bubble: "#FFFFFF",
    passerby: "#A78BFA"
  };

  // Animations
  const charPop = spring({ frame: localFrame - 5, fps, config: { damping: 12 } });
  const radioPop = spring({ frame: localFrame - 15, fps, config: { damping: 12 } });
  const billboardPop = spring({ frame: localFrame - 25, fps, config: { damping: 12 } });
  const passerbyPop = spring({ frame: localFrame - 35, fps, config: { damping: 12 } });
  const sweatPop = spring({ frame: localFrame - 45, fps, config: { damping: 10 } });

  // Bubble paths
  const leftBubblePath = "M 30 0 L 170 0 A 30 30 0 0 1 200 30 A 30 30 0 0 1 170 60 L 60 60 L 20 90 L 40 60 L 30 60 A 30 30 0 0 1 0 30 A 30 30 0 0 1 30 0 Z";
  const rightBubblePath = "M 30 0 L 170 0 A 30 30 0 0 1 200 30 A 30 30 0 0 1 170 60 L 160 60 L 180 90 L 140 60 L 30 60 A 30 30 0 0 1 0 30 A 30 30 0 0 1 30 0 Z";

  return (
    <g>
      {/* BACKGROUND */}
      <rect x="-180" y="-180" width="1440" height="2280" fill={S0_COLORS.sky} />
      
      {/* CITY WALL & GROUND */}
      <rect x="-180" y="700" width="1440" height="1580" fill={S0_COLORS.wall} stroke={INK} strokeWidth="8" />
      <rect x="-180" y="1400" width="1440" height="880" fill={S0_COLORS.ground} stroke={INK} strokeWidth="8" />
      <line x1="-180" y1="1400" x2="1260" y2="1400" stroke={INK} strokeWidth="8" />

      {/* BILLBOARD (Top Right) */}
      <g transform={`translate(650, ${450 + (billboardPop * 50) - 50})`} opacity={billboardPop}>
        <rect x="50" y="200" width="40" height="250" fill={S0_COLORS.wall} stroke={INK} strokeWidth="8" />
        <rect x="310" y="200" width="40" height="250" fill={S0_COLORS.wall} stroke={INK} strokeWidth="8" />
        <rect x="0" y="0" width="400" height="200" fill={S0_COLORS.billboard} stroke={INK} strokeWidth="8" rx="16" />
        <text x="200" y="115" fill={INK} fontSize="42" fontFamily="sans-serif" fontWeight="900" textAnchor="middle" letterSpacing="2">
          SERENDIPITY
        </text>
      </g>

      {/* RADIO (Bottom Left) */}
      <g transform={`translate(150, 1250) scale(${radioPop})`} transformOrigin="100 60">
        <rect x="0" y="0" width="200" height="120" fill={S0_COLORS.radio} stroke={INK} strokeWidth="8" rx="16" />
        <circle cx="60" cy="60" r="30" fill={INK} />
        <circle cx="140" cy="60" r="30" fill={INK} />
        <path d="M 40 -40 L 100 0" stroke={INK} strokeWidth="8" strokeLinecap="round" />
        <circle cx="40" cy="-40" r="8" fill={INK} />
        
        {/* Radio Speech Bubble */}
        <g transform="translate(-40, -160)">
          <path d={leftBubblePath} fill={S0_COLORS.bubble} stroke={INK} strokeWidth="6" strokeLinejoin="round" />
          <text x="100" y="38" fill={INK} fontSize="22" fontFamily="sans-serif" fontWeight="bold" textAnchor="middle">
            "Serendipity!"
          </text>
        </g>
      </g>

      {/* PASSERBY (Bottom Right) */}
      <g transform={`translate(850, 1050) scale(${passerbyPop})`} transformOrigin="100 200">
        {/* Legs */}
        <path d="M 60 200 L 60 350 M 140 200 L 140 350" stroke={INK} strokeWidth="24" strokeLinecap="round" />
        {/* Body */}
        <rect x="20" y="100" width="160" height="140" fill={S0_COLORS.passerby} stroke={INK} strokeWidth="8" rx="40" />
        {/* Head */}
        <circle cx="100" cy="40" r="60" fill={S0_COLORS.skin} stroke={INK} strokeWidth="8" />
        {/* Face */}
        <circle cx="80" cy="30" r="6" fill={INK} />
        <circle cx="120" cy="30" r="6" fill={INK} />
        <path d="M 90 60 Q 100 70 110 60" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" />
        
        {/* Passerby Speech Bubble */}
        <g transform="translate(-120, -150)">
          <path d={rightBubblePath} fill={S0_COLORS.bubble} stroke={INK} strokeWidth="6" strokeLinejoin="round" />
          <text x="100" y="38" fill={INK} fontSize="22" fontFamily="sans-serif" fontWeight="bold" textAnchor="middle">
            "Serendipity..."
          </text>
        </g>
      </g>

      {/* MAIN CHARACTER (Center) */}
      <g transform={`translate(420, 900) scale(${charPop})`} transformOrigin="150 250">
        {/* Legs */}
        <path d="M 110 450 L 110 550 M 190 450 L 190 550" stroke={INK} strokeWidth="24" strokeLinecap="round" />
        {/* Arms */}
        <path d="M 50 350 L 100 250 M 250 350 L 200 250" stroke={INK} strokeWidth="24" strokeLinecap="round" />
        {/* Body */}
        <path d="M 90 450 L 90 250 L 210 250 L 210 450 Z" fill={S0_COLORS.shirt} stroke={INK} strokeWidth="8" strokeLinejoin="round" />
        {/* Head */}
        <circle cx="150" cy="150" r="100" fill={S0_COLORS.skin} stroke={INK} strokeWidth="8" />
        {/* Hair */}
        <path d="M 50 150 C 50 30, 250 30, 250 150 C 200 100, 100 100, 50 150 Z" fill={S0_COLORS.hair} stroke={INK} strokeWidth="8" strokeLinejoin="round" />
        
        {/* Surprised Eyes */}
        <circle cx="110" cy="140" r="22" fill="#FFF" stroke={INK} strokeWidth="4" />
        <circle cx="110" cy="140" r="6" fill={INK} />
        <circle cx="190" cy="140" r="22" fill="#FFF" stroke={INK} strokeWidth="4" />
        <circle cx="190" cy="140" r="6" fill={INK} />
        
        {/* Surprised Mouth */}
        <ellipse cx="150" cy="200" rx="16" ry="24" fill={INK} />

        {/* Sweat Drop */}
        <g transform={`translate(240, 80) scale(${sweatPop})`} opacity={sweatPop}>
          <path d="M 0 20 C 0 35, -15 35, -15 20 C -15 0, 0 -20, 0 -20 C 0 -20, 15 0, 15 20 C 15 35, 0 35, 0 20 Z" fill="#60A5FA" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
        </g>
      </g>
    </g>
  );
};

// ================= SCENE 1 =================
const Scene1 = ({ localFrame, fps, durationFrames, progress, t }) => {
  const INK = "#0F172A";
  
  // Animation Phases
  // 0.0 - 0.3: Star falls and hits the filter
  // 0.3 - 0.5: Filter updates (glows, changes to match star)
  // 0.5 - 0.8: Star drops through filter into brain
  // 0.8 - 1.0: Brain reacts
  
  const fallPhase = Math.max(0, Math.min(1, progress / 0.3));
  const updatePhase = Math.max(0, Math.min(1, (progress - 0.3) / 0.2));
  const dropPhase = Math.max(0, Math.min(1, (progress - 0.5) / 0.3));
  const reactPhase = Math.max(0, Math.min(1, (progress - 0.8) / 0.2));

  // Star Kinematics
  let starY = 450;
  let starX = 720;
  let starRot = t * 60;

  if (progress < 0.3) {
    starY = 450 + fallPhase * 400; // Falls to 850
  } else if (progress < 0.5) {
    starY = 850 + Math.sin(t * 40) * 6; // Jiggles in the filter
  } else {
    starY = 850 + dropPhase * 500; // Drops to 1350 (inside brain)
    starRot = t * 60 + dropPhase * 360;
  }

  // Brain Reaction
  const brainScale = 1 + Math.sin(reactPhase * Math.PI) * 0.05;
  const brainY = 1400 - Math.sin(reactPhase * Math.PI) * 20;

  // Noise Items (The "World" data that gets filtered out)
  const noiseItems = [
    { speed: 350, offset: 0, startX: 520, bounceDir: -1, type: 0 },
    { speed: 420, offset: 150, startX: 600, bounceDir: -1, type: 1 },
    { speed: 380, offset: 300, startX: 840, bounceDir: 1, type: 2 },
    { speed: 450, offset: 450, startX: 920, bounceDir: 1, type: 0 },
    { speed: 320, offset: 600, startX: 560, bounceDir: -1, type: 2 },
    { speed: 400, offset: 750, startX: 880, bounceDir: 1, type: 1 },
    { speed: 370, offset: 900, startX: 640, bounceDir: -1, type: 0 },
    { speed: 430, offset: 1050, startX: 800, bounceDir: 1, type: 2 },
  ];

  return (
    <g>
      <defs>
        <filter id="S1_shadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="12" stdDeviation="0" floodColor={INK} floodOpacity="0.15" />
        </filter>
        <filter id="S1_glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="16" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
      </defs>

      {/* 1. Overscan Background */}
      <rect x="-180" y="-180" width="1440" height="2280" fill="#F8FAFC" />
      
      {/* Background Grid Pattern */}
      <g opacity="0.05">
        {Array.from({ length: 20 }).map((_, i) => (
          <line key={`v-${i}`} x1={i * 80 - 100} y1="-180" x2={i * 80 - 100} y2="2100" stroke={INK} strokeWidth="4" />
        ))}
        {Array.from({ length: 30 }).map((_, i) => (
          <line key={`h-${i}`} x1="-180" y1={i * 80 - 100} x2="1340" y2={i * 80 - 100} stroke={INK} strokeWidth="4" />
        ))}
      </g>

      {/* 2. The Noise (Filtered Data) */}
      <g>
        {noiseItems.map((item, i) => {
          const rawY = ((t * item.speed + item.offset) % 1200) + 200;
          let x = item.startX;
          let y = rawY;
          let opacity = 1;
          let rot = t * 50 * item.bounceDir;

          if (rawY > 850) {
            const bounceP = Math.min(1, (rawY - 850) / 450);
            y = 850 - bounceP * 250 + bounceP * bounceP * 600;
            x = item.startX + bounceP * item.bounceDir * 350;
            opacity = 1 - bounceP;
          }

          if (rawY < 400) opacity *= Math.max(0, (rawY - 300) / 100);

          return (
            <g key={i} transform={`translate(${x}, ${y}) rotate(${rot}) scale(1.2)`} opacity={opacity}>
              {item.type === 0 && <circle cx="0" cy="0" r="16" fill="#94A3B8" stroke={INK} strokeWidth="4" />}
              {item.type === 1 && <rect x="-14" y="-14" width="28" height="28" rx="4" fill="#CBD5E1" stroke={INK} strokeWidth="4" />}
              {item.type === 2 && <polygon points="0,-16 14,12 -14,12" fill="#E2E8F0" stroke={INK} strokeWidth="4" strokeLinejoin="round" />}
            </g>
          );
        })}
      </g>

      {/* 3. The Target (Star) */}
      <g transform={`translate(${starX}, ${starY}) rotate(${starRot}) scale(1.8)`} filter="url(#S1_shadow)">
        {/* Star Path */}
        <path 
          d="M 0 -24 L 6 -8 L 24 -8 L 10 4 L 16 20 L 0 10 L -16 20 L -10 4 L -24 -8 L -6 -8 Z" 
          fill="#FBBF24" 
          stroke={INK} 
          strokeWidth="4" 
          strokeLinejoin="round" 
        />
        {/* Inner highlight */}
        <path 
          d="M 0 -12 L 3 -4 L 12 -4 L 5 2 L 8 10 L 0 5 L -8 10 L -5 2 L -12 -4 L -3 -4 Z" 
          fill="#FDE68A" 
        />
      </g>

      {/* 4. The Filter (Sieve) */}
      <g transform="translate(0, -20)" filter="url(#S1_shadow)">
        {/* Handle */}
        <path d="M 900 900 L 1100 900" stroke={INK} strokeWidth="28" strokeLinecap="round" />
        <path d="M 900 900 L 1080 900" stroke="#EF4444" strokeWidth="16" strokeLinecap="round" />
        
        {/* Bowl Back */}
        <path d="M 520 900 C 520 1100, 920 1100, 920 900 Z" fill="#E2E8F0" stroke={INK} strokeWidth="12" strokeLinejoin="round" />
        
        {/* Mesh Lines */}
        <g stroke={INK} strokeWidth="6" strokeLinecap="round" opacity="0.3">
          <line x1="560" y1="950" x2="880" y2="950" />
          <line x1="600" y1="1000" x2="840" y2="1000" />
          <line x1="660" y1="1050" x2="780" y2="1050" />
          <line x1="620" y1="900" x2="620" y2="1020" />
          <line x1="720" y1="900" x2="720" y2="1060" />
          <line x1="820" y1="900" x2="820" y2="1020" />
        </g>

        {/* Rim */}
        <ellipse cx="720" cy="900" rx="200" ry="40" fill="#F1F5F9" stroke={INK} strokeWidth="12" />
        
        {/* Filter Hole (Updates to match Star) */}
        <g transform="translate(720, 900)">
          {/* Default Hole */}
          <ellipse cx="0" cy="0" rx="60" ry="12" fill="#94A3B8" stroke={INK} strokeWidth="6" opacity={1 - updatePhase} />
          
          {/* Updated Hole (Star Shaped / Glowing) */}
          <g opacity={updatePhase}>
            <ellipse cx="0" cy="0" rx="70" ry="16" fill="#FEF3C7" stroke="#FBBF24" strokeWidth="8" filter="url(#S1_glow)" />
            <ellipse cx="0" cy="0" rx="70" ry="16" fill="none" stroke={INK} strokeWidth="6" />
          </g>

          {/* Update Pulse Effect */}
          {updatePhase > 0 && updatePhase < 1 && (
            <ellipse 
              cx="0" cy="0" 
              rx={60 + updatePhase * 100} 
              ry={12 + updatePhase * 20} 
              fill="none" 
              stroke="#FBBF24" 
              strokeWidth={12 * (1 - updatePhase)} 
              opacity={1 - updatePhase} 
            />
          )}
        </g>
      </g>

      {/* 5. The Brain Character */}
      <g transform={`translate(720, ${brainY}) scale(${brainScale})`} filter="url(#S1_shadow)">
        {/* Brain Base Shape (Cloud-like) */}
        <path 
          d="M 0 -150 
             C 100 -150, 180 -100, 200 -20 
             C 260 -20, 280 60, 220 120 
             C 180 180, 80 200, 0 200 
             C -80 200, -180 180, -220 120 
             C -280 60, -260 -20, -200 -20 
             C -180 -100, -100 -150, 0 -150 Z" 
          fill="#FBCFE8" 
          stroke={INK} 
          strokeWidth="12" 
          strokeLinejoin="round" 
        />
        
        {/* Brain Folds (Stylized) */}
        <path d="M 0 -150 Q 0 0 0 150" stroke={INK} strokeWidth="12" strokeLinecap="round" fill="none" opacity="0.3" />
        <path d="M -120 -50 Q -60 0 -120 50" stroke={INK} strokeWidth="12" strokeLinecap="round" fill="none" opacity="0.3" />
        <path d="M 120 -50 Q 60 0 120 50" stroke={INK} strokeWidth="12" strokeLinecap="round" fill="none" opacity="0.3" />

        {/* Face */}
        <g transform="translate(0, 40)">
          {/* Eyes */}
          {reactPhase > 0.5 ? (
            // Star Eyes when reacting
            <g fill={INK}>
              <path d="M -60 -20 L -55 -5 L -40 -5 L -50 5 L -45 20 L -60 10 L -75 20 L -70 5 L -80 -5 L -65 -5 Z" />
              <path d="M 60 -20 L 65 -5 L 80 -5 L 70 5 L 75 20 L 60 10 L 45 20 L 50 5 L 40 -5 L 55 -5 Z" />
            </g>
          ) : (
            // Normal Eyes
            <g fill={INK}>
              <ellipse cx="-60" cy="0" rx="8" ry="16" />
              <ellipse cx="60" cy="0" rx="8" ry="16" />
            </g>
          )}
          
          {/* Mouth */}
          <path 
            d={reactPhase > 0.5 ? "M -20 20 Q 0 50 20 20 Z" : "M -15 20 Q 0 30 15 20"} 
            fill={reactPhase > 0.5 ? INK : "none"} 
            stroke={INK} 
            strokeWidth="8" 
            strokeLinecap="round" 
          />
        </g>

        {/* Star Glow Inside Brain */}
        {dropPhase > 0.9 && (
          <circle cx="0" cy="0" r={80 + Math.sin(t * 20) * 10} fill="#FBBF24" opacity="0.4" filter="url(#S1_glow)" />
        )}
      </g>

      {/* 6. Cleanly Separated Callouts */}
      
      {/* Top Left: The World */}
      <g transform="translate(240, 600)">
        {/* Offset Shadow */}
        <rect x="-120" y="-40" width="240" height="80" rx="20" fill={INK} transform="translate(8, 12)" />
        {/* Main Bubble */}
        <rect x="-120" y="-40" width="240" height="80" rx="20" fill="#FFFFFF" stroke={INK} strokeWidth="8" />
        <text x="0" y="8" textAnchor="middle" fontFamily="system-ui, sans-serif" fontSize="28" fontWeight="900" fill={INK} letterSpacing="1">
          THE WORLD
        </text>
        {/* Pointer Line */}
        <path d="M 120 0 Q 200 0 250 100" fill="none" stroke={INK} strokeWidth="6" strokeLinecap="round" strokeDasharray="12 12" />
      </g>

      {/* Middle Right: The Filter */}
      <g transform="translate(1180, 850)">
        <rect x="-140" y="-40" width="280" height="80" rx="20" fill={INK} transform="translate(8, 12)" />
        <rect x="-140" y="-40" width="280" height="80" rx="20" fill={updatePhase > 0.5 ? "#FEF3C7" : "#FFFFFF"} stroke={INK} strokeWidth="8" />
        <text x="0" y="8" textAnchor="middle" fontFamily="system-ui, sans-serif" fontSize="26" fontWeight="900" fill={INK} letterSpacing="1">
          {updatePhase > 0.5 ? "FILTER UPDATED!" : "YOUR FILTER"}
        </text>
        <path d="M -140 0 Q -200 0 -240 30" fill="none" stroke={INK} strokeWidth="6" strokeLinecap="round" strokeDasharray="12 12" />
      </g>

      {/* Bottom Left: The Brain */}
      <g transform="translate(260, 1400)">
        <rect x="-140" y="-40" width="280" height="80" rx="20" fill={INK} transform="translate(8, 12)" />
        <rect x="-140" y="-40" width="280" height="80" rx="20" fill="#FFFFFF" stroke={INK} strokeWidth="8" />
        <text x="0" y="8" textAnchor="middle" fontFamily="system-ui, sans-serif" fontSize="28" fontWeight="900" fill={INK} letterSpacing="1">
          YOUR BRAIN
        </text>
        <path d="M 140 0 Q 200 0 240 -50" fill="none" stroke={INK} strokeWidth="6" strokeLinecap="round" strokeDasharray="12 12" />
      </g>

    </g>
  );
};

// ================= SCENE 2 =================
const Scene2 = ({ localFrame, fps, durationFrames, progress, t }) => {
  const INK = "#1E293B";
  
  // Animation calculations
  const bubblePop = Math.max(0, Math.min(1, (progress - 0.5) * 4));
  const headRot = Math.sin(progress * Math.PI * 8) * 15;
  const eyeRadius = 5 + Math.min(1, progress * 2) * 5;
  
  // Helper to render the recurring red car
  const renderCar = (x, y, scale, delay, flip = false) => {
    const pop = Math.max(0, Math.min(1, (progress - delay) * 6));
    const popScale = pop * scale * (1 + Math.sin(pop * Math.PI) * 0.15);
    if (pop === 0) return null;
    
    return (
      <g transform={`translate(${x}, ${y}) scale(${flip ? -popScale : popScale}, ${popScale})`}>
        {/* Shadow */}
        <ellipse cx="5" cy="25" rx="90" ry="15" fill={INK} opacity="0.15" />
        
        {/* Car Body */}
        <path d="M -80 20 L -80 -10 L -50 -10 L -30 -40 L 40 -40 L 60 -10 L 90 -10 L 90 20 Z" 
              fill="#EF4444" stroke={INK} strokeWidth={6/scale} strokeLinejoin="round" />
              
        {/* Windows */}
        <path d="M -25 -10 L -20 -35 L 5 -35 L 5 -10 Z" 
              fill="#93C5FD" stroke={INK} strokeWidth={4/scale} strokeLinejoin="round" />
        <path d="M 15 -10 L 15 -35 L 35 -35 L 50 -10 Z" 
              fill="#93C5FD" stroke={INK} strokeWidth={4/scale} strokeLinejoin="round" />
              
        {/* Wheels */}
        <circle cx="-40" cy="20" r="16" fill={INK} />
        <circle cx="-40" cy="20" r="6" fill="#CBD5E1" />
        <circle cx="50" cy="20" r="16" fill={INK} />
        <circle cx="50" cy="20" r="6" fill="#CBD5E1" />
        
        {/* Notice Marks (Surprise lines) */}
        <g opacity={pop > 0.8 && pop < 1 ? 1 : 0} stroke="#F59E0B" strokeWidth={8/scale} strokeLinecap="round">
          <path d="M -70 -60 L -90 -80" />
          <path d="M -40 -70 L -50 -100" />
          <path d="M -10 -60 L 10 -80" />
        </g>
      </g>
    );
  };

  return (
    <g id="scene2_frequency_illusion">
      {/* Full Overscan Background */}
      <rect x="-180" y="-180" width="1440" height="2280" fill="#F0F9FF" />
      
      {/* Sky / Clouds */}
      <path d="M 150 550 Q 180 500 230 530 Q 280 490 330 530 Q 380 560 330 600 L 150 600 Q 110 580 150 550 Z" 
            fill="#FFFFFF" stroke={INK} strokeWidth="6" strokeLinejoin="round" />
      <path d="M 850 650 Q 880 600 930 630 Q 980 590 1030 630 Q 1080 660 1030 700 L 850 700 Q 810 680 850 650 Z" 
            fill="#FFFFFF" stroke={INK} strokeWidth="6" strokeLinejoin="round" />

      {/* City Skyline Silhouette - Adjusted lower to prevent overlap with bubble */}
      <path d="M -180 1200 L -180 900 L -100 900 L -100 850 L 50 850 L 50 1000 L 200 1000 L 200 900 L 400 900 L 400 1100 L 600 1100 L 600 950 L 800 950 L 800 1050 L 1000 1050 L 1000 850 L 1260 850 L 1260 1200 Z" 
            fill="#BAE6FD" stroke={INK} strokeWidth="6" strokeLinejoin="round" />

      {/* Ground */}
      <path d="M -180 1200 L 1260 1200 L 1260 2280 L -180 2280 Z" 
            fill="#E0F2FE" stroke={INK} strokeWidth="6" />

      {/* The Recurring Cars */}
      {renderCar(250, 1050, 0.8, 0.1, false)}
      {renderCar(850, 1100, 0.9, 0.2, true)}
      {renderCar(180, 1350, 1.2, 0.3, false)}
      {renderCar(900, 1450, 1.4, 0.4, true)}

      {/* Central Character */}
      <g transform="translate(540, 1250)">
        {/* Shadow */}
        <ellipse cx="0" cy="65" rx="45" ry="12" fill={INK} opacity="0.15" />
        
        {/* Legs */}
        <path d="M -15 20 L -20 65 M 15 20 L 20 65" stroke={INK} strokeWidth="16" strokeLinecap="round" />
        
        {/* Body */}
        <rect x="-35" y="-50" width="70" height="80" rx="25" fill="#38BDF8" stroke={INK} strokeWidth="8" />
        
        {/* Arms */}
        <path d="M -35 -30 L -55 0 L -45 25" fill="none" stroke={INK} strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M 35 -30 L 55 0 L 45 25" fill="none" stroke={INK} strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" />
        
        {/* Head */}
        <g transform={`rotate(${headRot})`}>
          <circle cx="0" cy="-90" r="40" fill="#FDBA74" stroke={INK} strokeWidth="8" />
          
          {/* Eyes */}
          <circle cx="-14" cy="-95" r={eyeRadius} fill="#FFFFFF" stroke={INK} strokeWidth="3" />
          <circle cx="14" cy="-95" r={eyeRadius} fill="#FFFFFF" stroke={INK} strokeWidth="3" />
          <circle cx="-14" cy="-95" r="3" fill={INK} />
          <circle cx="14" cy="-95" r="3" fill={INK} />
          
          {/* Mouth (Surprised) */}
          <ellipse cx="0" cy="-70" rx="6" ry={4 + progress * 6} fill={INK} />
          
          {/* Hair */}
          <path d="M -40 -90 C -40 -140 40 -140 40 -90 C 25 -115 -25 -115 -40 -90 Z" 
                fill="#475569" stroke={INK} strokeWidth="6" strokeLinejoin="round" />
        </g>
      </g>

      {/* Text Bubble: Frequency Illusion - Moved slightly higher */}
      <g transform={`translate(540, 700) scale(${bubblePop})`}>
        <path d="M -220 -50 L 220 -50 A 30 30 0 0 1 250 -20 L 250 20 A 30 30 0 0 1 220 50 L 30 50 L 0 90 L -30 50 L -220 50 A 30 30 0 0 1 -250 20 L -250 -20 A 30 30 0 0 1 -220 -50 Z" 
              fill="#FFFFFF" stroke={INK} strokeWidth="8" strokeLinejoin="round" />
        <text x="0" y="12" textAnchor="middle" fontSize="36" fontWeight="900" fill={INK} fontFamily="sans-serif">
          FREQUENCY ILLUSION
        </text>
      </g>
    </g>
  );
};

// ================= SCENE 3 =================
const Scene3 = ({ localFrame, fps, durationFrames, progress, t }) => {
  const S3_INK = "#0F172A";
  const S3_BG = "#F8FAFC";
  const S3_BUBBLE = "#FFFFFF";
  const S3_SKIN = "#FCD34D";
  const S3_SHIRT = "#38BDF8";
  const S3_BRAIN = "#FB7185";
  const S3_SHIELD = "#34D399";

  const particles = Array.from({ length: 80 }).map((_, i) => {
    const isTarget = i % 10 === 0;
    return {
      id: i,
      x: -180 + (i * 27) % 360,
      baseSpeed: 12 + (i % 5) * 2,
      offset: i * 37,
      color: isTarget ? S3_BRAIN : "#94A3B8",
      isTarget,
      size: isTarget ? 8 : 6,
    };
  });

  const icons = [
    { id: 1, type: 'lightning', x: 220, y: 950, color: "#FBBF24", offset: 0 },
    { id: 2, type: 'music', x: 320, y: 1150, color: "#A78BFA", offset: 1 },
    { id: 3, type: 'bell', x: 220, y: 1350, color: "#F87171", offset: 2 },
    { id: 4, type: 'chat', x: 860, y: 950, color: "#34D399", offset: 3 },
    { id: 5, type: 'exclamation', x: 760, y: 1150, color: "#FBBF24", offset: 4 },
    { id: 6, type: 'megaphone', x: 860, y: 1350, color: "#60A5FA", offset: 5 },
  ];

  const renderIcon = (type) => {
    switch (type) {
      case 'lightning':
        return <path d="M 0 -30 L -20 10 L -5 10 L -10 40 L 20 0 L 5 0 Z" />;
      case 'music':
        return <path d="M -10 20 A 10 10 0 1 1 -30 20 A 10 10 0 0 1 -10 20 L -10 -30 L 20 -40 L 20 10 A 10 10 0 1 1 0 10 L 0 -20 L -10 -15 Z" />;
      case 'bell':
        return <path d="M 0 -30 C -20 -30 -20 -10 -20 10 L -30 20 L 30 20 L 20 10 C 20 -10 20 -30 0 -30 Z M -10 25 A 10 10 0 0 0 10 25 Z" />;
      case 'chat':
        return <path d="M -30 -20 L 30 -20 C 40 -20 40 -10 40 0 C 40 10 40 20 30 20 L 10 20 L -10 40 L -10 20 L -30 20 C -40 20 -40 10 -40 0 C -40 -10 -40 -20 -30 -20 Z" />;
      case 'exclamation':
        return <path d="M -10 -30 L 10 -30 L 5 10 L -5 10 Z M 0 30 A 8 8 0 1 0 0 14 A 8 8 0 0 0 0 30 Z" />;
      case 'megaphone':
        return <path d="M -20 -10 L 10 -30 L 10 30 L -20 10 L -20 -10 Z M -20 -10 L -40 -10 L -40 10 L -20 10 Z M -30 10 L -30 30 L -20 30 L -20 10 Z" />;
      default:
        return null;
    }
  };

  return (
    <g>
      <defs>
        <clipPath id="s3_bubble_clip">
          <circle cx="0" cy="0" r="256" />
        </clipPath>
      </defs>

      <rect x="-180" y="-180" width="1440" height="2280" fill={S3_BG} />
      
      {/* Chaotic Icons */}
      {icons.map(icon => {
        const shakeX = Math.sin(t * 0.5 + icon.offset) * 10;
        const shakeY = Math.cos(t * 0.4 + icon.offset) * 10;
        const rot = Math.sin(t * 0.3 + icon.offset) * 15;
        return (
          <g key={icon.id} transform={`translate(${icon.x + shakeX}, ${icon.y + shakeY}) rotate(${rot}) scale(1.5)`}>
            <g fill={icon.color} stroke={S3_INK} strokeWidth="4" strokeLinejoin="round">
              {renderIcon(icon.type)}
            </g>
          </g>
        );
      })}

      {/* Character */}
      <g transform="translate(540, 1350)">
        {/* Body */}
        <path d="M -180 300 C -180 100 -100 0 0 0 C 100 0 180 100 180 300 Z" fill={S3_SHIRT} stroke={S3_INK} strokeWidth="8" />
        
        {/* Arms (Back) */}
        <path d="M -140 100 Q -220 0 -100 -100" fill="none" stroke={S3_INK} strokeWidth="38" strokeLinecap="round" />
        <path d="M -140 100 Q -220 0 -100 -100" fill="none" stroke={S3_SKIN} strokeWidth="22" strokeLinecap="round" />
        <path d="M 140 100 Q 220 0 100 -100" fill="none" stroke={S3_INK} strokeWidth="38" strokeLinecap="round" />
        <path d="M 140 100 Q 220 0 100 -100" fill="none" stroke={S3_SKIN} strokeWidth="22" strokeLinecap="round" />

        {/* Head */}
        <circle cx="0" cy="-100" r="90" fill={S3_SKIN} stroke={S3_INK} strokeWidth="8" />
        
        {/* Eyes */}
        <circle cx="-35" cy="-120" r="20" fill="#FFF" stroke={S3_INK} strokeWidth="6" />
        <circle cx="35" cy="-120" r="20" fill="#FFF" stroke={S3_INK} strokeWidth="6" />
        <circle cx="-35" cy="-120" r="5" fill={S3_INK} />
        <circle cx="35" cy="-120" r="5" fill={S3_INK} />
        
        {/* Mouth */}
        <path d="M -20 -70 Q 0 -40 20 -70" fill="none" stroke={S3_INK} strokeWidth="6" strokeLinecap="round" />
        
        {/* Sweat drops */}
        <path d="M -80 -160 Q -90 -130 -80 -120 Q -70 -130 -80 -160" fill="#60A5FA" stroke={S3_INK} strokeWidth="4" />
        <path d="M 80 -150 Q 90 -120 80 -110 Q 70 -120 80 -150" fill="#60A5FA" stroke={S3_INK} strokeWidth="4" />

        {/* Hands */}
        <circle cx="-100" cy="-100" r="30" fill={S3_SKIN} stroke={S3_INK} strokeWidth="8" />
        <circle cx="100" cy="-100" r="30" fill={S3_SKIN} stroke={S3_INK} strokeWidth="8" />
      </g>

      {/* Thought Bubbles */}
      <circle cx="480" cy="1130" r="15" fill={S3_BUBBLE} stroke={S3_INK} strokeWidth="6" />
      <circle cx="510" cy="1070" r="25" fill={S3_BUBBLE} stroke={S3_INK} strokeWidth="6" />

      {/* Main Brain Bubble */}
      <g transform="translate(540, 750)">
        <circle cx="0" cy="0" r="260" fill={S3_BUBBLE} stroke={S3_INK} strokeWidth="8" />
        
        {/* Particles */}
        <g clipPath="url(#s3_bubble_clip)">
          {particles.map(p => {
            const rawY = ((t * p.baseSpeed + p.offset) % 450) - 250;
            let currentY = rawY;
            let currentX = p.x;
            let opacity = 1;
            
            const threshold = -100 + Math.abs(p.x) * 0.33;
            
            if (!p.isTarget && rawY > threshold) {
              const deflect = rawY - threshold;
              currentX += p.x > 0 ? deflect : -deflect;
              currentY = threshold + deflect * 0.5;
              opacity = Math.max(0, 1 - deflect / 50);
            } else if (p.isTarget && rawY > threshold) {
              if (rawY > 100) opacity = 0;
            }
            
            return (
              <circle key={p.id} cx={currentX} cy={currentY} r={p.size} fill={p.color} opacity={opacity} />
            );
          })}
        </g>

        {/* Filter Shield */}
        <path d="M -150 -50 Q 0 -100 150 -50" fill="none" stroke={S3_SHIELD} strokeWidth="12" strokeLinecap="round" />
        <path d="M -150 -50 Q 0 -100 150 -50" fill="none" stroke="#FFF" strokeWidth="4" strokeLinecap="round" />
        
        {/* Brain */}
        <path d="M -60 120 C -100 120 -120 80 -80 50 C -120 20 -80 -20 -40 0 C -20 -40 20 -40 40 0 C 80 -20 120 20 80 50 C 120 80 100 120 60 120 Z" fill={S3_BRAIN} stroke={S3_INK} strokeWidth="8" strokeLinejoin="round" />
        <path d="M -40 0 Q -20 40 0 20 Q 20 40 40 0" fill="none" stroke={S3_INK} strokeWidth="6" strokeLinecap="round" />
        <path d="M -80 50 Q -40 60 -20 40" fill="none" stroke={S3_INK} strokeWidth="6" strokeLinecap="round" />
        <path d="M 80 50 Q 40 60 20 40" fill="none" stroke={S3_INK} strokeWidth="6" strokeLinecap="round" />
      </g>
    </g>
  );
};

// ================= SCENE 4 =================
const Scene4 = ({ localFrame, fps, durationFrames, progress, t }) => {
  const INK = "#1E293B";
  const BG = "#F8FAFC";
  const CAR_COLOR = "#EF4444";
  const FILTER_COLOR = "#FDE047";
  const MIND_BG = "#E0F2FE";

  // Gate spring animation: opens when the car arrives
  const gateSpring = spring({
    frame: localFrame - (durationFrames * 0.55),
    fps,
    config: { stiffness: 120, damping: 14 }
  });
  
  const gateOpen = interpolate(gateSpring, [0, 1], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp"
  });

  // Car (Important Detail) trajectory
  // Starts at 450, pauses at the gate (880), then falls through to consciousness (1320)
  const carY = interpolate(progress, [0, 0.4, 0.55, 0.8], [450, 880, 880, 1320], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp"
  });

  // Blocked objects trajectories
  const obj1Y = interpolate(progress, [0, 0.3], [450, 860], { extrapolateRight: "clamp" });
  const obj2Y = interpolate(progress, [0.1, 0.4], [450, 840], { extrapolateRight: "clamp" });
  const obj3Y = interpolate(progress, [0.2, 0.5], [450, 810], { extrapolateRight: "clamp" });

  // Success burst when car reaches the bottom
  const burstScale = interpolate(progress, [0.8, 0.9], [0.5, 1.5], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const burstOpacity = interpolate(progress, [0.8, 0.9, 1], [0, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  // Target crosshair rotation
  const crosshairRotate = interpolate(progress, [0, 1], [0, 180]);

  return (
    <g>
      <defs>
        <linearGradient id="S4_mindGradient" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#F0F9FF" />
          <stop offset="100%" stopColor="#BAE6FD" />
        </linearGradient>
        <radialGradient id="S4_glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#4ADE80" stopOpacity="0.6" />
          <stop offset="100%" stopColor="#4ADE80" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Full Overscan Background */}
      <rect x="-180" y="-180" width="1440" height="2280" fill={BG} />

      {/* Stylized Mind/Brain Container */}
      <g transform="translate(0, 0)">
        <path 
          d="M 540 480 C 800 480 900 650 900 850 C 900 1000 800 1050 800 1200 C 800 1450 700 1600 540 1600 C 380 1600 280 1450 280 1200 C 280 1050 180 1000 180 850 C 180 650 280 480 540 480 Z" 
          fill="url(#S4_mindGradient)" 
          stroke={INK} 
          strokeWidth="12" 
          strokeLinejoin="round"
        />
        
        {/* Brain Folds (Decorative) */}
        <path d="M 280 650 Q 350 700 320 780" fill="none" stroke={INK} strokeWidth="8" strokeLinecap="round" opacity="0.3" />
        <path d="M 800 650 Q 730 700 760 780" fill="none" stroke={INK} strokeWidth="8" strokeLinecap="round" opacity="0.3" />
        <path d="M 230 850 Q 300 900 280 980" fill="none" stroke={INK} strokeWidth="8" strokeLinecap="round" opacity="0.3" />
        <path d="M 850 850 Q 780 900 800 980" fill="none" stroke={INK} strokeWidth="8" strokeLinecap="round" opacity="0.3" />
      </g>

      {/* The Filter Funnel */}
      <g>
        <path 
          d="M 320 700 L 760 700 L 620 950 L 460 950 Z" 
          fill={FILTER_COLOR} 
          stroke={INK} 
          strokeWidth="10" 
          strokeLinejoin="round" 
        />
        {/* Funnel Label */}
        <rect x="380" y="720" width="320" height="48" rx="24" fill="#FFFFFF" stroke={INK} strokeWidth="6" />
        <text x="540" y="752" textAnchor="middle" fontSize="22" fontWeight="900" fill={INK} letterSpacing="2">
          ATTENTION FILTER
        </text>
      </g>

      {/* Blocked Objects (Irrelevant Details) */}
      {/* Object 1: Blue Ball */}
      <g transform={`translate(480, ${obj1Y})`}>
        <circle cx="0" cy="0" r="24" fill="#38BDF8" stroke={INK} strokeWidth="8" />
        <path d="M -10 -10 Q 0 -15 10 -10" fill="none" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" />
      </g>

      {/* Object 2: Gray Box */}
      <g transform={`translate(600, ${obj2Y}) rotate(15)`}>
        <rect x="-24" y="-24" width="48" height="48" rx="8" fill="#94A3B8" stroke={INK} strokeWidth="8" />
        <line x1="-12" y1="-12" x2="12" y2="-12" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" />
      </g>

      {/* Object 3: Green Triangle */}
      <g transform={`translate(520, ${obj3Y}) rotate(-20)`}>
        <polygon points="0,-28 28,20 -28,20" fill="#A3E635" stroke={INK} strokeWidth="8" strokeLinejoin="round" />
        <circle cx="0" cy="5" r="6" fill="#FFFFFF" />
      </g>

      {/* The Important Detail (Red Car) */}
      <g transform={`translate(540, ${carY})`}>
        {/* Target Crosshair / Highlight */}
        <g transform={`rotate(${crosshairRotate})`}>
          <circle cx="0" cy="0" r="65" fill="none" stroke={CAR_COLOR} strokeWidth="6" strokeDasharray="16 16" opacity="0.8" />
          <circle cx="0" cy="0" r="75" fill="none" stroke={CAR_COLOR} strokeWidth="2" opacity="0.4" />
        </g>
        
        {/* Car Body */}
        <g transform="scale(1.2)">
          <rect x="-35" y="-10" width="70" height="25" rx="8" fill={CAR_COLOR} stroke={INK} strokeWidth="6" />
          <path d="M -20 -10 L -12 -28 L 12 -28 L 20 -10 Z" fill="#FFFFFF" stroke={INK} strokeWidth="6" strokeLinejoin="round" />
          {/* Wheels */}
          <circle cx="-20" cy="15" r="10" fill={INK} />
          <circle cx="20" cy="15" r="10" fill={INK} />
          <circle cx="-20" cy="15" r="3" fill="#FFFFFF" />
          <circle cx="20" cy="15" r="3" fill="#FFFFFF" />
          {/* Headlight */}
          <circle cx="30" cy="0" r="4" fill="#FEF08A" />
        </g>

        {/* Callout Label for the Car */}
        <g transform="translate(80, -40)">
          <path d="M 0 40 L 30 10 L 60 10" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="60" y="-10" width="180" height="40" rx="12" fill="#FFFFFF" stroke={INK} strokeWidth="4" />
          <text x="150" y="16" textAnchor="middle" fontSize="18" fontWeight="bold" fill={INK}>
            IMPORTANT DETAIL
          </text>
        </g>
      </g>

      {/* Filter Gate Doors (Mechanical Trapdoor) */}
      <g>
        {/* Left Door */}
        <line 
          x1="460" y1="950" 
          x2="540" y2="950" 
          stroke={INK} 
          strokeWidth="10" 
          strokeLinecap="round" 
          transform={`rotate(${gateOpen * 85}, 460, 950)`} 
        />
        {/* Right Door */}
        <line 
          x1="620" y1="950" 
          x2="540" y2="950" 
          stroke={INK} 
          strokeWidth="10" 
          strokeLinecap="round" 
          transform={`rotate(${gateOpen * -85}, 620, 950)`} 
        />
        {/* Hinge Joints */}
        <circle cx="460" cy="950" r="10" fill="#94A3B8" stroke={INK} strokeWidth="6" />
        <circle cx="620" cy="950" r="10" fill="#94A3B8" stroke={INK} strokeWidth="6" />
      </g>

      {/* Conscious Mind Area (Destination) */}
      <g transform="translate(540, 1380)">
        {/* Success Burst Effect */}
        <g transform={`scale(${burstScale})`} opacity={burstOpacity}>
          <circle cx="0" cy="-40" r="120" fill="url(#S4_glow)" />
          {Array.from({ length: 8 }).map((_, i) => (
            <line 
              key={i}
              x1="0" y1="-100" 
              x2="0" y2="-160" 
              stroke="#4ADE80" 
              strokeWidth="8" 
              strokeLinecap="round"
              transform={`rotate(${i * 45})`}
            />
          ))}
        </g>

        {/* Pedestal / Receptacle */}
        <path d="M -160 0 L 160 0 L 180 60 L -180 60 Z" fill="#FFFFFF" stroke={INK} strokeWidth="10" strokeLinejoin="round" />
        <rect x="-140" y="15" width="280" height="30" rx="15" fill="#BBF7D0" stroke={INK} strokeWidth="6" />
        <text x="0" y="38" textAnchor="middle" fontSize="20" fontWeight="900" fill={INK} letterSpacing="2">
          CONSCIOUS AWARENESS
        </text>
      </g>

    </g>
  );
};

// ================= SCENE 5 =================
const Scene5 = ({ localFrame, fps, durationFrames, progress, t }) => {
  const time = t !== undefined ? t : localFrame / fps;

  // Constants
  const S5_INK = "#1E293B";
  const S5_SKY = "#F0F9FF";
  const S5_ROAD = "#334155";
  const S5_SIDEWALK = "#94A3B8";
  const S5_CAR_RED = "#EF4444";
  const S5_BUILDING_A = "#CBD5E1";
  const S5_BUILDING_B = "#94A3B8";
  const S5_WINDOW = "#BAE6FD";
  const S5_YELLOW = "#FDE047";

  // Animation values
  const scrollSpeed = 2800;
  const scroll = progress * scrollSpeed;
  const walkCycle = Math.sin(progress * 50);

  // Helper for drawing an identical car
  const renderCar = (x, y) => (
    <g transform={`translate(${x}, ${y})`} key={`car-${x}`}>
      {/* Shadow */}
      <ellipse cx="60" cy="15" rx="75" ry="12" fill="rgba(0,0,0,0.15)" />
      {/* Body */}
      <path 
        d="M0,0 L130,0 L125,-40 L100,-40 L90,-75 L30,-75 L20,-40 L5,-40 Z" 
        fill={S5_CAR_RED} 
        stroke={S5_INK} 
        strokeWidth="6" 
        strokeLinejoin="round"
      />
      {/* Windows */}
      <path 
        d="M35,-68 L78,-68 L85,-40 L28,-40 Z" 
        fill={S5_WINDOW} 
        stroke={S5_INK} 
        strokeWidth="4" 
      />
      {/* Wheels */}
      <circle cx="30" cy="0" r="18" fill="#334155" stroke={S5_INK} strokeWidth="6" />
      <circle cx="100" cy="0" r="18" fill="#334155" stroke={S5_INK} strokeWidth="6" />
      <circle cx="30" cy="0" r="6" fill={S5_SIDEWALK} />
      <circle cx="100" cy="0" r="6" fill={S5_SIDEWALK} />
    </g>
  );

  // Helper for buildings
  const renderBuilding = (x, height, color) => (
    <g transform={`translate(${x}, ${1350 - height})`} key={`bldg-${x}`}>
      <rect width="250" height={height} fill={color} stroke={S5_INK} strokeWidth="6" />
      {/* Windows */}
      {[...Array(Math.floor(height / 80))].map((_, row) => (
        [...Array(2)].map((_, col) => (
          <rect 
            key={`w-${row}-${col}`}
            x={40 + col * 100} 
            y={40 + row * 80} 
            width="50" 
            height="50" 
            fill={S5_WINDOW} 
            stroke={S5_INK} 
            strokeWidth="3" 
            rx="4"
          />
        ))
      ))}
    </g>
  );

  // Corner markers (Crosswalks and Signs)
  const corners = [600, 1400, 2200, 3000, 3800];

  return (
    <g>
      {/* BACKGROUND OVERSCAN */}
      <rect x="-180" y="-180" width="1440" height="2280" fill={S5_SKY} />

      {/* SCROLLING WORLD */}
      <g transform={`translate(${-scroll}, 0)`}>
        {/* Distant Buildings */}
        {[...Array(15)].map((_, i) => (
          renderBuilding(i * 300, 400 + (i % 3) * 150, i % 2 === 0 ? S5_BUILDING_A : S5_BUILDING_B)
        ))}

        {/* Sidewalk */}
        <rect x="0" y="1350" width="5000" height="100" fill={S5_SIDEWALK} stroke={S5_INK} strokeWidth="6" />
        {[...Array(50)].map((_, i) => (
          <line key={`sw-${i}`} x1={i * 100} y1="1350" x2={i * 100} y2="1450" stroke={S5_INK} strokeWidth="2" />
        ))}

        {/* Road */}
        <rect x="0" y="1450" width="5000" height="350" fill={S5_ROAD} stroke={S5_INK} strokeWidth="6" />
        <line x1="0" y1="1625" x2="5000" y2="1625" stroke={S5_YELLOW} strokeWidth="8" strokeDasharray="60 40" />

        {/* Corners & Cars */}
        {corners.map((cornerX) => (
          <g key={`corner-group-${cornerX}`}>
            {/* Crosswalk */}
            {[...Array(6)].map((_, i) => (
              <rect 
                key={`cw-${cornerX}-${i}`}
                x={cornerX - 100} 
                y={1470 + i * 50} 
                width="200" 
                height="30" 
                fill="white" 
                opacity="0.6"
                rx="4"
              />
            ))}
            {/* Street Sign - Moved to clear area on sidewalk to avoid overlapping buildings and character */}
            <g transform={`translate(${cornerX - 200}, 1350)`}>
              <rect x="-6" y="0" width="12" height="100" fill={S5_SIDEWALK} stroke={S5_INK} strokeWidth="4" />
              <rect x="-60" y="10" width="120" height="40" fill="white" stroke={S5_INK} strokeWidth="4" rx="4" />
              <text x="0" y="37" textAnchor="middle" fill={S5_INK} fontSize="18" fontWeight="bold">CORNER</text>
            </g>
            {/* The Identical Car at the Corner */}
            {renderCar(cornerX + 50, 1550)}
          </g>
        ))}
      </g>

      {/* CHARACTER (Static X, bobbing Y) */}
      <g transform={`translate(400, ${1380 + (walkCycle * 4)})`}>
        {/* Legs */}
        <line 
          x1="0" y1="0" 
          x2={Math.sin(progress * 50) * 20} y2="60" 
          stroke={S5_INK} strokeWidth="10" strokeLinecap="round" 
        />
        <line 
          x1="0" y1="0" 
          x2={Math.sin(progress * 50 + Math.PI) * 20} y2="60" 
          stroke={S5_INK} strokeWidth="10" strokeLinecap="round" 
        />
        {/* Body */}
        <rect x="-20" y="-80" width="40" height="85" rx="20" fill={S5_INK} />
        {/* Head */}
        <circle cx="0" cy="-110" r="25" fill={S5_INK} />
        
        {/* Notice Bubble (Pops up when near a car) */}
        {corners.some(cx => Math.abs((cx + 100) - scroll - 400) < 150) && (
          <g transform="translate(30, -160)">
            <path 
              d="M-30,-40 Q0,-80 30,-40 Q30,0 10,0 L0,20 L-10,0 Q-30,0 -30,-40" 
              fill={S5_YELLOW} 
              stroke={S5_INK} 
              strokeWidth="4" 
            />
            <text x="0" y="-25" textAnchor="middle" fill={S5_INK} fontSize="40" fontWeight="black">!</text>
          </g>
        )}
      </g>

      {/* FOREGROUND ELEMENTS (Optional depth) */}
      <g transform={`translate(${-scroll * 1.2}, 0)`}>
        {[...Array(5)].map((_, i) => (
          <g key={`tree-${i}`} transform={`translate(${i * 1200 + 200}, 1350)`}>
            <rect x="-10" y="-100" width="20" height="100" fill="#78350F" stroke={S5_INK} strokeWidth="4" />
            <circle cx="0" cy="-120" r="60" fill="#166534" stroke={S5_INK} strokeWidth="4" />
          </g>
        ))}
      </g>

      {/* HEADROOM CAPTION AREA (Clean) */}
      <rect x="-180" y="-180" width="1440" height="590" fill={S5_SKY} />
      <line x1="-180" y1="410" x2="1260" y2="410" stroke={S5_INK} strokeWidth="2" opacity="0.1" />
    </g>
  );
};

// ================= SCENE 6 =================
const Scene6 = ({ localFrame, fps, durationFrames, progress, t }) => {
  const INK = "#334155";
  const C_WHITE = "#EEF2F6";
  const C_CORAL = "#FB7185";
  const C_SKY = "#38BDF8";
  const C_GRAY = "#CBD5E1";

  const pulse = Math.sin(t * Math.PI * 2);
  const floatY = Math.sin(t * Math.PI) * 10;

  return (
    <g>
      <defs>
        <linearGradient id="S6_spotlight" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={C_CORAL} stopOpacity="0.25" />
          <stop offset="100%" stopColor={C_CORAL} stopOpacity="0" />
        </linearGradient>
        <filter id="S6_blur">
          <feGaussianBlur stdDeviation="5" />
        </filter>
      </defs>

      {/* Background Overscan */}
      <rect x="-180" y="-180" width="1440" height="2280" fill={C_WHITE} />

      {/* --- DISTRACTING BACKGROUND (Grayed out & Blurred) --- */}
      <g opacity="0.6" filter="url(#S6_blur)">
        {/* Wall line */}
        <line x1="-180" y1="1100" x2="1260" y2="1100" stroke={C_GRAY} strokeWidth="8" />
        
        {/* Clock */}
        <g transform="translate(240, 640)">
          <circle cx="0" cy="0" r="80" fill="none" stroke={C_GRAY} strokeWidth="12" />
          <line x1="0" y1="0" x2="0" y2="-40" stroke={C_GRAY} strokeWidth="10" strokeLinecap="round" transform={`rotate(${t * 150})`} />
          <line x1="0" y1="0" x2="30" y2="0" stroke={C_GRAY} strokeWidth="10" strokeLinecap="round" />
          {/* Sound waves from clock */}
          <path d="M 100 -20 Q 120 0 100 20" fill="none" stroke={C_GRAY} strokeWidth="8" strokeLinecap="round" />
          <path d="M 120 -40 Q 150 0 120 40" fill="none" stroke={C_GRAY} strokeWidth="8" strokeLinecap="round" />
        </g>

        {/* Person talking on phone */}
        <g transform="translate(940, 840)">
          <circle cx="0" cy="-100" r="60" fill="none" stroke={C_GRAY} strokeWidth="12" />
          <path d="M -60 0 Q 0 -50 60 0 L 60 260 L -60 260 Z" fill="none" stroke={C_GRAY} strokeWidth="12" />
          {/* Speech bubble */}
          <path d="M -80 -120 Q -160 -120 -160 -180 Q -160 -240 -80 -240 Q 0 -240 0 -180 Q 0 -140 -40 -120 Z" fill="none" stroke={C_GRAY} strokeWidth="10" />
          <line x1="-120" y1="-190" x2="-40" y2="-190" stroke={C_GRAY} strokeWidth="8" strokeLinecap="round" />
          <line x1="-100" y1="-160" x2="-60" y2="-160" stroke={C_GRAY} strokeWidth="8" strokeLinecap="round" />
        </g>

        {/* Flying Paper */}
        <g transform={`translate(${140 + progress * 200}, ${940 - progress * 100}) rotate(${progress * 45})`}>
          <polygon points="0,0 60,-20 80,40" fill="none" stroke={C_GRAY} strokeWidth="10" strokeLinejoin="round" />
          <polygon points="0,0 80,40 20,50" fill="none" stroke={C_GRAY} strokeWidth="10" strokeLinejoin="round" />
        </g>

        {/* Radio/Speaker */}
        <g transform="translate(180, 1040)">
          <rect x="-60" y="-40" width="120" height="80" rx="10" fill="none" stroke={C_GRAY} strokeWidth="12" />
          <circle cx="-20" cy="0" r="20" fill="none" stroke={C_GRAY} strokeWidth="10" />
          <circle cx="30" cy="0" r="10" fill="none" stroke={C_GRAY} strokeWidth="10" />
          {/* Music notes */}
          <g transform={`translate(0, ${-progress * 60})`}>
            <path d="M -20 -60 L -20 -100 L 20 -110 L 20 -70" fill="none" stroke={C_GRAY} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="-30" cy="-60" r="12" fill={C_GRAY} />
            <circle cx="10" cy="-70" r="12" fill={C_GRAY} />
          </g>
        </g>
      </g>

      {/* --- FOREGROUND: FOCUSED CHARACTER & OBJECT --- */}
      
      {/* Spotlight on the object */}
      <polygon points="540,440 780,1460 300,1460" fill="url(#S6_spotlight)" />

      {/* Desk */}
      <path d="M 160 1460 L 920 1460 L 1020 1860 L 60 1860 Z" fill={C_WHITE} stroke={INK} strokeWidth="12" strokeLinejoin="round" />
      <line x1="160" y1="1460" x2="160" y2="1860" stroke={INK} strokeWidth="12" />
      <line x1="920" y1="1460" x2="920" y2="1860" stroke={INK} strokeWidth="12" />

      {/* The Object (Glowing Tablet) */}
      <g transform={`translate(540, ${1420 + floatY})`}>
        {/* Glow */}
        <ellipse cx="0" cy="0" rx="140" ry="50" fill={C_CORAL} opacity="0.15" />
        <ellipse cx="0" cy="0" rx="90" ry="30" fill={C_CORAL} opacity="0.3" />
        {/* Tablet */}
        <rect x="-90" y="-40" width="180" height="80" rx="12" fill={C_WHITE} stroke={INK} strokeWidth="12" transform="rotate(-12)" />
        <rect x="-70" y="-25" width="140" height="50" rx="6" fill={C_SKY} stroke={INK} strokeWidth="8" transform="rotate(-12)" />
        {/* Data lines on tablet */}
        <line x1="-50" y1="-5" x2="30" y2="-5" stroke={C_WHITE} strokeWidth="6" strokeLinecap="round" transform="rotate(-12)" />
        <line x1="-50" y1="10" x2="50" y2="10" stroke={C_WHITE} strokeWidth="6" strokeLinecap="round" transform="rotate(-12)" />
      </g>

      {/* The Character */}
      <g transform="translate(720, 1460)">
        {/* Body */}
        <path d="M -90 0 C -120 -160 120 -160 140 0 Z" fill={C_SKY} stroke={INK} strokeWidth="12" strokeLinejoin="round" />
        
        {/* Head */}
        <g transform={`translate(20, ${-200 + floatY * 0.5})`}>
          {/* Neck */}
          <rect x="-20" y="50" width="40" height="40" fill={C_WHITE} stroke={INK} strokeWidth="12" />
          {/* Face */}
          <circle cx="0" cy="0" r="75" fill={C_WHITE} stroke={INK} strokeWidth="12" />
          {/* Eyes (Intensely focused, large pupils) */}
          <circle cx="-28" cy="-10" r="22" fill={C_WHITE} stroke={INK} strokeWidth="8" />
          <circle cx="28" cy="-10" r="22" fill={C_WHITE} stroke={INK} strokeWidth="8" />
          <circle cx="-34" cy="-10" r="10" fill={INK} />
          <circle cx="22" cy="-10" r="10" fill={INK} />
          {/* Glasses */}
          <rect x="-55" y="-35" width="50" height="40" rx="6" fill="none" stroke={C_CORAL} strokeWidth="10" />
          <rect x="5" y="-35" width="50" height="40" rx="6" fill="none" stroke={C_CORAL} strokeWidth="10" />
          <line x1="-5" y1="-15" x2="5" y2="-15" stroke={C_CORAL} strokeWidth="10" />
          {/* Mouth (Concentrating) */}
          <line x1="-18" y1="35" x2="18" y2="35" stroke={INK} strokeWidth="8" strokeLinecap="round" />
          {/* Sweat drop / Focus mark */}
          <path d="M 55 -55 Q 65 -45 55 -35 Q 45 -45 55 -55" fill={C_SKY} stroke={INK} strokeWidth="6" />
        </g>
        
        {/* Arms leaning on desk */}
        <path d="M -70 -50 Q -80 0 -80 50" fill="none" stroke={C_SKY} strokeWidth="36" strokeLinecap="round" />
        <path d="M -70 -50 Q -80 0 -80 50" fill="none" stroke={INK} strokeWidth="12" strokeLinecap="round" />
        {/* Hands */}
        <circle cx="-80" cy="50" r="24" fill={C_WHITE} stroke={INK} strokeWidth="12" />
      </g>

      {/* Focus Lines (Tunnel Vision Effect) */}
      <g opacity={0.6 + pulse * 0.3}>
        <line x1="540" y1="1420" x2="640" y2="1250" stroke={C_CORAL} strokeWidth="8" strokeDasharray="12 12" strokeLinecap="round" />
        <line x1="540" y1="1420" x2="720" y2="1290" stroke={C_CORAL} strokeWidth="8" strokeDasharray="12 12" strokeLinecap="round" />
      </g>

    </g>
  );
};

// ================= SCENE 7 =================
const Scene7 = ({ localFrame, fps, durationFrames, progress, t }) => {
  const p = 1 - Math.pow(1 - progress, 3);
  const INK = "#0F172A";

  const buildings = [
    { x: 50, y: 700, w: 180, h: 400 },
    { x: 280, y: 550, w: 220, h: 550 },
    { x: 550, y: 750, w: 160, h: 350 },
    { x: 760, y: 600, w: 200, h: 500 },
    { x: 1000, y: 800, w: 150, h: 300 },
  ];

  const gridLines = [];
  for (let i = 0; i < 20; i++) {
    gridLines.push(
      <line 
        key={`v-${i}`} 
        x1={-200 + i * 100} 
        y1="1100" 
        x2={-800 + i * 200} 
        y2="2280" 
        stroke="#38BDF8" 
        strokeWidth="4" 
        opacity="0.4" 
      />
    );
  }
  for (let i = 0; i < 10; i++) {
    gridLines.push(
      <line 
        key={`h-${i}`} 
        x1="-200" 
        y1={1100 + i * i * 15} 
        x2="1280" 
        y2={1100 + i * i * 15} 
        stroke="#38BDF8" 
        strokeWidth="4" 
        opacity="0.4" 
      />
    );
  }

  const symbols = [
    { char: "∑", x: 200, y: 500, delay: 0 },
    { char: "Δ", x: 850, y: 450, delay: 1 },
    { char: "π", x: 540, y: 350, delay: 2 },
    { char: "∞", x: 350, y: 700, delay: 0.5 },
    { char: "∫", x: 700, y: 750, delay: 1.5 },
  ];

  const glassesScale = 0.85 + p * 0.15;
  const glassesY = Math.sin(t * 4) * 15;

  return (
    <g>
      <defs>
        <clipPath id="S7_glassesClip">
          <ellipse cx="280" cy="950" rx="220" ry="180" />
          <ellipse cx="800" cy="950" rx="220" ry="180" />
        </clipPath>
      </defs>

      {/* OUTSIDE WORLD (Dull, plain reality) */}
      <rect x="-180" y="-180" width="1440" height="2280" fill="#F8FAFC" />
      
      {/* Dull Sun */}
      <circle cx="540" cy="650" r="100" fill="#E2E8F0" stroke={INK} strokeWidth="8" />

      {/* Dull Buildings */}
      {buildings.map((b, i) => (
        <rect 
          key={`b-out-${i}`} 
          x={b.x} 
          y={b.y} 
          width={b.w} 
          height={b.h} 
          fill="#CBD5E1" 
          stroke={INK} 
          strokeWidth="8" 
        />
      ))}

      {/* Dull Ground */}
      <rect x="-180" y="1100" width="1440" height="1180" fill="#94A3B8" stroke={INK} strokeWidth="8" />

      {/* GLASSES AND TRANSFORMED WORLD */}
      <g transform={`translate(540, 950) scale(${glassesScale}) translate(-540, -950) translate(0, ${glassesY})`}>
        
        {/* INSIDE WORLD (Vibrant, connected reality) */}
        <g clipPath="url(#S7_glassesClip)">
          <rect x="-180" y="-180" width="1440" height="2280" fill="#0F172A" />
          
          {/* Glowing Sun / Data Hub */}
          <circle cx="540" cy="650" r="100" fill="#FBBF24" stroke="#FB7185" strokeWidth="12" />
          <circle cx="540" cy="650" r="140" fill="none" stroke="#FBBF24" strokeWidth="4" strokeDasharray="10 15" opacity={p} />

          {/* Neon Grid Ground */}
          <rect x="-180" y="1100" width="1440" height="1180" fill="#1E293B" />
          {gridLines}

          {/* Transformed Buildings with Data Nodes */}
          {buildings.map((b, i) => (
            <g key={`b-in-${i}`}>
              <rect x={b.x} y={b.y} width={b.w} height={b.h} fill="#334155" stroke="#38BDF8" strokeWidth="8" />
              <line 
                x1={b.x + b.w / 2} 
                y1={b.y} 
                x2={b.x + b.w / 2} 
                y2={b.y + b.h} 
                stroke="#FB7185" 
                strokeWidth="6" 
                strokeDasharray="12 12" 
              />
              <circle cx={b.x + b.w / 2} cy={b.y + 60} r="16" fill="#FBBF24" stroke={INK} strokeWidth="6" />
              <circle cx={b.x + b.w / 2} cy={b.y + 160} r="16" fill="#FBBF24" stroke={INK} strokeWidth="6" />
            </g>
          ))}

          {/* Floating Knowledge Symbols */}
          {symbols.map((sym, i) => {
            const floatY = Math.sin(t * 3 + sym.delay) * 20;
            return (
              <text 
                key={`sym-${i}`} 
                x={sym.x} 
                y={sym.y + floatY} 
                fill="#A78BFA" 
                fontSize="64" 
                fontWeight="bold" 
                textAnchor="middle"
                opacity={p}
              >
                {sym.char}
              </text>
            );
          })}
        </g>

        {/* GLASSES FRAME */}
        {/* Temples */}
        <path d="M 60 950 L -100 880" fill="none" stroke={INK} strokeWidth="32" strokeLinecap="round" />
        <path d="M 1020 950 L 1180 880" fill="none" stroke={INK} strokeWidth="32" strokeLinecap="round" />
        
        {/* Lenses */}
        <ellipse cx="280" cy="950" rx="220" ry="180" fill="none" stroke={INK} strokeWidth="32" />
        <ellipse cx="800" cy="950" rx="220" ry="180" fill="none" stroke={INK} strokeWidth="32" />
        
        {/* Bridge */}
        <path d="M 500 900 Q 540 850 580 900" fill="none" stroke={INK} strokeWidth="32" strokeLinecap="round" />

        {/* HANDS HOLDING GLASSES */}
        <g transform="translate(120, 1080)">
          <rect x="-40" y="0" width="80" height="140" rx="40" fill="#FDBA74" stroke={INK} strokeWidth="12" />
          <rect x="-20" y="-30" width="40" height="70" rx="20" fill="#FDBA74" stroke={INK} strokeWidth="12" />
        </g>
        <g transform="translate(960, 1080)">
          <rect x="-40" y="0" width="80" height="140" rx="40" fill="#FDBA74" stroke={INK} strokeWidth="12" />
          <rect x="-20" y="-30" width="40" height="70" rx="20" fill="#FDBA74" stroke={INK} strokeWidth="12" />
        </g>

      </g>
    </g>
  );
};

export const SCENE_RENDERERS = [Scene0, Scene1, Scene2, Scene3, Scene4, Scene5, Scene6, Scene7];
