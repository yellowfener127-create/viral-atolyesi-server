import React from 'react';
import { interpolate, spring } from 'remotion';
import { PuppetCharacter } from './PuppetCharacter.jsx';
import { FrontCartoonPuppet } from './FrontCartoonPuppet.jsx';
import { ClashSparks, STORY_GROUND_Y } from './ParametricSets.jsx';

const INK = "#261D1A";

// ================= SCENE 0 =================
const Scene0 = ({ localFrame, fps, durationFrames, progress, t }) => {
  const safeFrame = Math.max(0, Number(localFrame) || 0);
  
  // Animations
  const cardPop = spring({ frame: safeFrame - 10, fps, config: { damping: 12, stiffness: 100 } });
  const cardFloat = Math.sin(t * 2) * 15;
  const cardScale = interpolate(cardPop, [0, 1], [0.8, 1]);
  const cardOpacity = interpolate(cardPop, [0, 1], [0, 1]);
  
  const glowPulse = 0.8 + Math.sin(t * 4) * 0.2;

  // Dust motes
  const S0_MOTES = Array.from({ length: 15 }).map((_, i) => ({
    x: 100 + (i * 87) % 900,
    y: 200 + (i * 143) % 1500,
    size: 3 + (i % 5),
    speed: 0.5 + (i % 3) * 0.5,
    offset: i * 10,
  }));

  return (
    <g id="scene0">
      <defs>
        {/* Background Gradient: Dim morning bedroom */}
        <linearGradient id="s0_bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1A2035" />
          <stop offset="60%" stopColor="#2A3454" />
          <stop offset="100%" stopColor="#4A3B4E" />
        </linearGradient>

        {/* Sunbeam Gradient */}
        <linearGradient id="s0_sunbeam" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFD670" stopOpacity="0.4" />
          <stop offset="100%" stopColor="#FF9E5E" stopOpacity="0.0" />
        </linearGradient>

        {/* Phone Screen Glow */}
        <radialGradient id="s0_phoneGlow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor="#4ADE80" stopOpacity={0.6 * glowPulse} />
          <stop offset="50%" stopColor="#4ADE80" stopOpacity={0.2 * glowPulse} />
          <stop offset="100%" stopColor="#4ADE80" stopOpacity="0" />
        </radialGradient>

        {/* Bank Card Gradient */}
        <linearGradient id="s0_cardBg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#F0FDF4" />
        </linearGradient>
      </defs>

      {/* Overscan Background */}
      <rect x="-180" y="-180" width="1440" height="2280" fill="url(#s0_bg)" />

      {/* Window & Sunbeam */}
      <g opacity="0.8">
        <rect x="-50" y="200" width="300" height="600" fill="#0F172A" stroke={INK} strokeWidth="8" rx="20" />
        <line x1="-50" y1="500" x2="250" y2="500" stroke={INK} strokeWidth="8" />
        <line x1="100" y1="200" x2="100" y2="800" stroke={INK} strokeWidth="8" />
        {/* Morning light beam */}
        <polygon points="-50,200 250,200 850,1920 -50,1920" fill="url(#s0_sunbeam)" style={{ mixBlendMode: 'screen' }} />
      </g>

      {/* Floating Dust Motes in Sunbeam */}
      {S0_MOTES.map((mote, i) => {
        const moteY = mote.y - (t * 30 * mote.speed) % 1920;
        const moteX = mote.x + Math.sin(t * 2 + mote.offset) * 30;
        return (
          <circle
            key={i}
            cx={moteX}
            cy={moteY > 0 ? moteY : moteY + 1920}
            r={mote.size}
            fill="#FFF"
            opacity={0.3 + Math.sin(t * 3 + i) * 0.2}
            style={{ mixBlendMode: 'overlay' }}
          />
        );
      })}

      {/* Main Character */}
      <FrontCartoonPuppet 
        x={540} 
        y={1240} 
        scale={1.20} 
        frame={localFrame} 
        fps={fps} 
        outfit="green_jacket" 
        hairStyle="short_brown"
        expression="shocked"
        lookX={-0.2}
        lookY={0.6}
        leftArm="hold_phone"
        rightArm="chest"
        phoneText="+$5M"
        emote="shock_lines"
      />

      {/* Phone Screen Glow Overlay (positioned near the left hand holding the phone) */}
      <circle cx={420} cy={1050} r={250} fill="url(#s0_phoneGlow)" style={{ mixBlendMode: 'screen' }} pointerEvents="none" />

      {/* Floating Bank Notification UI (Upper Zone) */}
      <g 
        transform={`translate(540, ${280 + cardFloat}) scale(${cardScale})`} 
        opacity={cardOpacity}
      >
        {/* Drop Shadow */}
        <rect x="-260" y="-110" width="520" height="220" rx="40" fill="#000" opacity="0.15" transform="translate(0, 20)" />
        
        {/* Card Body */}
        <rect x="-260" y="-110" width="520" height="220" rx="40" fill="url(#s0_cardBg)" stroke={INK} strokeWidth="6" />
        
        {/* Header: Time & App */}
        <rect x="-260" y="-110" width="520" height="60" rx="40" fill="#22C55E" />
        <rect x="-260" y="-80" width="520" height="30" fill="#22C55E" /> {/* Flatten bottom of header */}
        <line x1="-260" y1="-50" x2="260" y2="-50" stroke={INK} strokeWidth="6" />
        
        <text x="-220" y="-70" fontFamily="Arial, sans-serif" fontWeight="bold" fontSize="28" fill={INK} dominantBaseline="middle">
          7:00 AM
        </text>
        <text x="220" y="-70" fontFamily="Arial, sans-serif" fontWeight="bold" fontSize="28" fill={INK} textAnchor="end" dominantBaseline="middle">
          BANK ALERT
        </text>

        {/* Balance Info */}
        <text x="0" y="10" fontFamily="Arial, sans-serif" fontWeight="bold" fontSize="32" fill="#64748B" textAnchor="middle" dominantBaseline="middle">
          New Deposit Received
        </text>
        <text x="0" y="65" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="56" fill="#16A34A" textAnchor="middle" dominantBaseline="middle" stroke={INK} strokeWidth="2" strokeLinejoin="round">
          +$5,000,000.00
        </text>
      </g>
    </g>
  );
};

// ================= SCENE 1 =================
const Scene1 = ({ localFrame, fps, durationFrames, progress, t }) => {
  // Animation calculations
  const floatY = Math.sin(t * 3) * 12;
  const glowPulse = 0.7 + Math.sin(t * 8) * 0.15;
  
  // "Refresh 3 times" logic: blinks and spins during the first 2.5 seconds
  const refreshCycle = t * 1.5;
  const isRefreshing = t < 2.5 && (refreshCycle % 1) < 0.4;
  const spinnerRot = t < 2.5 ? t * 800 : 0;
  const textOpacity = isRefreshing ? 0.2 : 1;

  // Card entrance spring
  const cardScale = spring({ frame: localFrame, fps, config: { damping: 12, stiffness: 90 } });

  return (
    <g>
      <defs>
        {/* Moody morning room background */}
        <linearGradient id="s1_bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1E2A38" />
          <stop offset="100%" stopColor="#0F1722" />
        </linearGradient>
        
        {/* Warm window light beam */}
        <linearGradient id="s1_windowLight" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="rgba(255, 210, 120, 0.15)" />
          <stop offset="100%" stopColor="rgba(255, 210, 120, 0)" />
        </linearGradient>

        {/* Cool phone screen glow */}
        <radialGradient id="s1_phoneGlow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor="rgba(40, 190, 110, 0.5)" />
          <stop offset="60%" stopColor="rgba(40, 190, 110, 0.1)" />
          <stop offset="100%" stopColor="rgba(40, 190, 110, 0)" />
        </radialGradient>
      </defs>

      {/* Background */}
      <rect x="-180" y="-180" width="1440" height="2280" fill="url(#s1_bg)" />
      
      {/* Cinematic Window Light Polygon */}
      <polygon points="-180,-180 700,-180 1360,2100 -180,2100" fill="url(#s1_windowLight)" />

      {/* Floating Dust Motes */}
      <g>
        {Array.from({ length: 20 }).map((_, i) => {
          const x = 50 + (i * 113) % 1200 + Math.sin(t * 0.5 + i) * 40;
          const y = 100 + (i * 227) % 1800 - t * 25;
          return (
            <circle 
              key={i} 
              cx={x} 
              cy={y} 
              r={2 + (i % 3)} 
              fill="#FFF" 
              opacity={0.15 + Math.sin(t * 2 + i) * 0.1} 
            />
          );
        })}
      </g>

      {/* Phone Screen Glow on Character */}
      <circle 
        cx={480} 
        cy={1050} 
        r={450} 
        fill="url(#s1_phoneGlow)" 
        style={{ mixBlendMode: 'screen' }} 
        opacity={glowPulse} 
      />

      {/* Mandatory Front-Facing Character */}
      <FrontCartoonPuppet
        x={540}
        y={1240}
        scale={1.20}
        frame={localFrame}
        fps={fps}
        outfit="green_jacket"
        hairStyle="short_brown"
        expression="shocked"
        lookX={-0.2}
        lookY={0.8}
        leftArm="hold_phone"
        rightArm="cover_mouth"
        phoneText="+$5M"
        emote="shock_lines"
      />

      {/* Floating Bank UI Card (Upper Zone: 180-540) */}
      <g transform={`translate(540, ${320 + floatY}) scale(${cardScale})`}>
        {/* Drop Shadow */}
        <rect x="-230" y="-110" width="480" height="240" rx="32" fill="rgba(0,0,0,0.3)" />
        
        {/* Card Base */}
        <rect x="-240" y="-120" width="480" height="240" rx="32" fill="#FFFFFF" stroke={INK} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
        
        {/* Card Header */}
        <path d="M -240 -88 Q -240 -120 -208 -120 L 208 -120 Q 240 -120 240 -88 L 240 -50 L -240 -50 Z" fill="#F0F4F8" />
        <line x1="-240" y1="-50" x2="240" y2="-50" stroke={INK} strokeWidth="6" strokeLinecap="round" />
        
        <text x="0" y="-80" fontFamily="sans-serif" fontSize="28" fontWeight="900" fill={INK} textAnchor="middle" letterSpacing="2">
          GLOBAL BANK
        </text>

        {/* Balance Text (Blinks during refresh) */}
        <text x="0" y="30" fontFamily="sans-serif" fontSize="58" fontWeight="900" fill="#28A745" textAnchor="middle" opacity={textOpacity}>
          $5,000,000.00
        </text>

        {/* Refresh Icon */}
        <g transform={`translate(0, 75) rotate(${spinnerRot})`}>
          <path 
            d="M -16 -16 A 24 24 0 1 1 -22 -4" 
            fill="none" 
            stroke={INK} 
            strokeWidth="6" 
            strokeLinecap="round" 
          />
          <polygon points="-22,-12 -12,-12 -17,-2" fill={INK} transform="rotate(30, -17, -7)" />
        </g>
      </g>
    </g>
  );
};

// ================= SCENE 2 =================
const Scene2 = ({ localFrame, fps, durationFrames, progress, t }) => {
  const S2_INK = "#261D1A";
  
  // Springs and Animations
  const bubbleScale = spring({ frame: localFrame - 10, fps, config: { damping: 12, stiffness: 100 } });
  const bubbleFloat = Math.sin(t * 2) * 15;
  const planeX = interpolate(localFrame, [20, 90], [-150, 250], { extrapolate: 'clamp' });
  const planeY = Math.sin(t * 5) * 10 - 20;
  
  // Dust motes
  const dustMotes = Array.from({ length: 15 }).map((_, i) => ({
    id: i,
    x: 100 + (i * 87) % 1200,
    y: 200 + (i * 113) % 1600,
    size: 2 + (i % 4),
    speed: 0.5 + (i % 3) * 0.5,
    offset: i * Math.PI,
  }));

  return (
    <g>
      <defs>
        {/* Warm Morning Room Gradient */}
        <linearGradient id="s2_bgGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFE0B2" />
          <stop offset="50%" stopColor="#FFCC80" />
          <stop offset="100%" stopColor="#FF9800" />
        </linearGradient>
        
        {/* Sun Ray Gradient */}
        <linearGradient id="s2_rayGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.6" />
          <stop offset="100%" stopColor="#FFD54F" stopOpacity="0.0" />
        </linearGradient>

        {/* Thought Bubble Glow */}
        <radialGradient id="s2_bubbleGlow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="60%" stopColor="#FFFFFF" stopOpacity="1" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Background */}
      <rect x="-180" y="-180" width="1440" height="2280" fill="url(#s2_bgGrad)" />

      {/* Window and Morning Sun Rays */}
      <g opacity="0.8">
        <rect x="-100" y="100" width="300" height="800" fill="#FFF3E0" stroke={S2_INK} strokeWidth="8" />
        <line x1="50" y1="100" x2="50" y2="900" stroke={S2_INK} strokeWidth="8" />
        <line x1="-100" y1="500" x2="200" y2="500" stroke={S2_INK} strokeWidth="8" />
        <polygon points="-100,100 1200,1400 1200,2280 -100,900" fill="url(#s2_rayGrad)" style={{ mixBlendMode: 'overlay' }} />
      </g>

      {/* Floating Dust Motes */}
      {dustMotes.map((mote) => (
        <circle
          key={mote.id}
          cx={mote.x + Math.sin(t * mote.speed + mote.offset) * 30}
          cy={mote.y - (t * 20 * mote.speed) % 1600}
          r={mote.size}
          fill="#FFFFFF"
          opacity={0.4 + Math.sin(t * 3 + mote.offset) * 0.3}
        />
      ))}

      {/* Main Character */}
      <FrontCartoonPuppet 
        x={540} 
        y={1240} 
        scale={1.20} 
        frame={localFrame} 
        fps={fps} 
        outfit="green_jacket" 
        hairStyle="short_brown" 
        expression="closed_happy" 
        lookX={0.5} 
        lookY={-0.8} 
        leftArm="chest" 
        rightArm="down" 
        emote="dollar_spark" 
      />

      {/* Thought Bubble Group (y=350, safely above face) */}
      <g transform={`translate(540, ${350 + bubbleFloat}) scale(${bubbleScale})`}>
        {/* Glow */}
        <circle cx="0" cy="0" r="300" fill="url(#s2_bubbleGlow)" opacity="0.5" />
        
        {/* Bubble Trail */}
        <circle cx="-120" cy="220" r="15" fill="#FFFFFF" stroke={S2_INK} strokeWidth="4" />
        <circle cx="-60" cy="180" r="25" fill="#FFFFFF" stroke={S2_INK} strokeWidth="5" />
        <circle cx="-20" cy="130" r="40" fill="#FFFFFF" stroke={S2_INK} strokeWidth="5" />

        {/* Main Cloud Shape */}
        <g stroke={S2_INK} strokeWidth="6" fill="#FFFFFF" strokeLinejoin="round">
          <path d="M -200,0 C -280,-40 -220,-160 -120,-140 C -80,-240 80,-240 120,-140 C 220,-160 280,-40 200,0 C 280,60 200,160 100,140 C 50,200 -50,200 -100,140 C -200,160 -280,60 -200,0 Z" />
        </g>

        {/* Daydream Elements */}
        <g transform="translate(0, -10)">
          {/* 1. I QUIT Sticky Note */}
          <g transform="translate(-120, -40) rotate(-15)">
            <rect x="-50" y="-50" width="100" height="100" fill="#FFEB3B" stroke={S2_INK} strokeWidth="4" />
            <line x1="-30" y1="-20" x2="30" y2="-20" stroke={S2_INK} strokeWidth="4" strokeLinecap="round" />
            <text x="0" y="15" fontFamily="Impact, sans-serif" fontSize="28" fill={S2_INK} textAnchor="middle">I QUIT!</text>
            <path d="M 30,30 L 50,50 L 30,50 Z" fill="#FBC02D" stroke={S2_INK} strokeWidth="4" strokeLinejoin="round" />
          </g>

          {/* 2. Debt Cleared Bill */}
          <g transform="translate(110, 40) rotate(10)">
            <rect x="-45" y="-60" width="90" height="120" fill="#E0F7FA" stroke={S2_INK} strokeWidth="4" rx="4" />
            <line x1="-25" y1="-30" x2="25" y2="-30" stroke={S2_INK} strokeWidth="3" strokeLinecap="round" />
            <line x1="-25" y1="-10" x2="25" y2="-10" stroke={S2_INK} strokeWidth="3" strokeLinecap="round" />
            <line x1="-25" y1="10" x2="10" y2="10" stroke={S2_INK} strokeWidth="3" strokeLinecap="round" />
            {/* PAID Stamp */}
            <g transform="rotate(-25)">
              <rect x="-40" y="-15" width="80" height="30" fill="none" stroke="#D32F2F" strokeWidth="4" rx="4" />
              <text x="0" y="8" fontFamily="Impact, sans-serif" fontSize="24" fill="#D32F2F" textAnchor="middle" letterSpacing="2">PAID</text>
            </g>
          </g>

          {/* 3. Tropical Flight */}
          <g transform="translate(0, 50)">
            {/* Island */}
            <path d="M -40,40 Q 0,10 40,40" fill="#FFCA28" stroke={S2_INK} strokeWidth="4" />
            {/* Palm Tree */}
            <path d="M 0,30 Q 10,0 5,-30" fill="none" stroke={S2_INK} strokeWidth="6" strokeLinecap="round" />
            <path d="M 5,-30 Q -15,-40 -25,-25 M 5,-30 Q 5,-50 20,-45 M 5,-30 Q 25,-30 30,-10" fill="none" stroke="#4CAF50" strokeWidth="8" strokeLinecap="round" />
            
            {/* Airplane Flying */}
            <g transform={`translate(${planeX}, ${planeY}) rotate(-15)`}>
              <path d="M -30,0 L 20,0 C 30,0 40,5 40,10 C 40,15 30,20 20,20 L -30,20 L -40,10 Z" fill="#FFFFFF" stroke={S2_INK} strokeWidth="4" strokeLinejoin="round" />
              <path d="M -10,0 L 10,-20 L 20,-20 L 10,0 Z" fill="#B0BEC5" stroke={S2_INK} strokeWidth="4" strokeLinejoin="round" />
              <path d="M -30,0 L -35,-15 L -25,-15 L -20,0 Z" fill="#B0BEC5" stroke={S2_INK} strokeWidth="4" strokeLinejoin="round" />
              <circle cx="20" cy="10" r="3" fill="#64B5F6" stroke={S2_INK} strokeWidth="2" />
            </g>
          </g>
        </g>
      </g>
    </g>
  );
};

// ================= SCENE 3 =================
const Scene3 = ({ localFrame, fps, durationFrames, progress, t }) => {
  const safeFrame = Math.max(0, Number(localFrame) || 0);
  
  // Animations
  const popupSpring = spring({ frame: safeFrame - 15, fps, config: { damping: 12 } });
  const ringShake = popupSpring > 0.8 ? Math.sin(t * 40) * 4 : 0;
  const pulseRed = Math.max(0, Math.sin(t * 5)) * 0.5;
  const pulseBlue = Math.max(0, Math.cos(t * 5)) * 0.5;
  
  // Floating dust
  const dustY = Math.sin(t * 2) * 20;

  return (
    <g>
      <defs>
        {/* Background Gradients */}
        <linearGradient id="s3_bgGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1A2436" />
          <stop offset="100%" stopColor="#0D131F" />
        </linearGradient>
        
        {/* Siren Lights */}
        <radialGradient id="s3_sirenRed" cx="0.2" cy="0.5" r="0.8">
          <stop offset="0%" stopColor="#FF3366" stopOpacity={pulseRed} />
          <stop offset="100%" stopColor="#FF3366" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="s3_sirenBlue" cx="0.8" cy="0.5" r="0.8">
          <stop offset="0%" stopColor="#3366FF" stopOpacity={pulseBlue} />
          <stop offset="100%" stopColor="#3366FF" stopOpacity="0" />
        </radialGradient>

        {/* UI Glow */}
        <radialGradient id="s3_uiGlow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor="#FF3B30" stopOpacity="0.6" />
          <stop offset="100%" stopColor="#FF3B30" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Background */}
      <rect x="-180" y="-180" width="1440" height="2280" fill="url(#s3_bgGrad)" />
      
      {/* Window with Blinds */}
      <g transform="translate(120, 250)">
        <rect x="0" y="0" width="320" height="500" fill="#0A0F1A" stroke={INK} strokeWidth="5" rx="20" />
        {/* Siren Glows inside window */}
        <rect x="0" y="0" width="320" height="500" fill="url(#s3_sirenRed)" rx="20" />
        <rect x="0" y="0" width="320" height="500" fill="url(#s3_sirenBlue)" rx="20" />
        {/* Blinds */}
        {[...Array(10)].map((_, i) => (
          <line key={i} x1="0" y1={i * 50 + 25} x2="320" y2={i * 50 + 25} stroke={INK} strokeWidth="8" />
        ))}
      </g>

      {/* Desk */}
      <path d="M-180 1200 L1260 1200 L1260 2100 L-180 2100 Z" fill="#2C3E50" stroke={INK} strokeWidth="5" />
      <path d="M-180 1220 L1260 1220" stroke={INK} strokeWidth="5" opacity="0.3" />

      {/* Floating Dust Particles */}
      <g transform={`translate(0, ${dustY})`}>
        <circle cx="250" cy="800" r="4" fill="#FFF" opacity="0.2" />
        <circle cx="850" cy="600" r="6" fill="#FFF" opacity="0.3" />
        <circle cx="1000" cy="900" r="3" fill="#FFF" opacity="0.2" />
        <circle cx="400" cy="1100" r="5" fill="#FFF" opacity="0.4" />
      </g>

      {/* Character */}
      <FrontCartoonPuppet 
        x={540} 
        y={1240} 
        scale={1.20} 
        frame={localFrame} 
        fps={fps} 
        outfit="green_jacket" 
        hairStyle="short_brown" 
        expression="shocked" 
        lookX={0} 
        lookY={-0.5} 
        leftArm="hold_phone" 
        rightArm="chest" 
        phoneText="BANK" 
        posture="seated" 
        emote="sweat" 
      />

      {/* Dramatic Vignette Overlay */}
      <rect x="-180" y="-180" width="1440" height="2280" fill="none" stroke="#000" strokeWidth="100" opacity="0.3" />

      {/* Incoming Call UI Popup (Upper Zone) */}
      <g transform={`translate(540, 320) scale(${popupSpring}) rotate(${ringShake})`}>
        {/* Glow behind popup */}
        <circle cx="0" cy="0" r="250" fill="url(#s3_uiGlow)" />
        
        {/* Main Card */}
        <rect x="-220" y="-120" width="440" height="240" fill="#1C1C1E" stroke={INK} strokeWidth="6" rx="40" />
        <rect x="-220" y="-120" width="440" height="80" fill="#FF3B30" stroke={INK} strokeWidth="6" rx="40" />
        <rect x="-220" y="-80" width="440" height="40" fill="#FF3B30" /> {/* Flatten bottom of header */}
        
        {/* Header Text */}
        <text x="0" y="-60" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="32" fill="#FFF" textAnchor="middle" letterSpacing="2">
          FRAUD ALERT
        </text>

        {/* Caller ID */}
        <text x="0" y="10" fontFamily="Arial, sans-serif" fontWeight="bold" fontSize="42" fill="#FFF" textAnchor="middle">
          THE BANK
        </text>
        <text x="0" y="45" fontFamily="Arial, sans-serif" fontWeight="normal" fontSize="24" fill="#8E8E93" textAnchor="middle">
          Incoming Call...
        </text>

        {/* Call Buttons */}
        <g transform="translate(-90, 85)">
          <circle cx="0" cy="0" r="30" fill="#FF3B30" stroke={INK} strokeWidth="4" />
          <path d="M-12 -5 C-12 -10, 12 -10, 12 -5 L15 5 C15 8, 10 10, 5 10 L-5 10 C-10 10, -15 8, -15 5 Z" fill="#FFF" transform="rotate(135)" />
        </g>
        <g transform="translate(90, 85)">
          <circle cx="0" cy="0" r="30" fill="#34C759" stroke={INK} strokeWidth="4" />
          <path d="M-12 -5 C-12 -10, 12 -10, 12 -5 L15 5 C15 8, 10 10, 5 10 L-5 10 C-10 10, -15 8, -15 5 Z" fill="#FFF" />
        </g>
      </g>
    </g>
  );
};

// ================= SCENE 4 =================
const Scene4 = ({ localFrame, fps, durationFrames, progress, t }) => {
  // Animations
  const popLeft = spring({ frame: Math.max(0, localFrame - 15), fps, config: { damping: 12 } });
  const popRight = spring({ frame: Math.max(0, localFrame - 35), fps, config: { damping: 12 } });
  const pulse = Math.sin(t * 4) * 0.1 + 1;
  const lookX = Math.sin(t * 2) * 0.6; // Looking back and forth between choices
  const floatY = Math.sin(t * 3) * 15;

  return (
    <g id="scene5-dilemma">
      <defs>
        <radialGradient id="s4_bgGrad" cx="50%" cy="40%" r="75%">
          <stop offset="0%" stopColor="#1E2A38" />
          <stop offset="60%" stopColor="#0F151C" />
          <stop offset="100%" stopColor="#05080A" />
        </radialGradient>
        <radialGradient id="s4_phoneGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="rgba(70, 220, 130, 0.35)" />
          <stop offset="100%" stopColor="rgba(70, 220, 130, 0)" />
        </radialGradient>
        <linearGradient id="s4_bubbleGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#E2E8F0" />
        </linearGradient>
      </defs>

      {/* Background */}
      <rect x="-180" y="-180" width="1440" height="2280" fill="url(#s4_bgGrad)" />

      {/* Ambient Room Elements (Window/Moonlight) */}
      <rect x="800" y="200" width="400" height="700" fill="#15202B" stroke={INK} strokeWidth="6" rx="20" opacity="0.5" />
      <line x1="800" y1="550" x2="1200" y2="550" stroke={INK} strokeWidth="6" opacity="0.5" />
      <line x1="1000" y1="200" x2="1000" y2="900" stroke={INK} strokeWidth="6" opacity="0.5" />

      {/* Floating Dust Motes */}
      {[...Array(12)].map((_, i) => {
        const startX = 100 + (i * 137) % 1000;
        const startY = 1200 - (i * 211) % 800;
        const drift = Math.sin(t + i) * 30;
        return (
          <circle
            key={`dust-${i}`}
            cx={startX + drift}
            cy={startY - (localFrame * 0.5 * (i % 3 + 1))}
            r={2 + (i % 3)}
            fill="#64FF96"
            opacity={0.15 + Math.sin(t * 2 + i) * 0.1}
          />
        );
      })}

      {/* Phone Glow Behind Character */}
      <circle cx="540" cy="950" r="400" fill="url(#s4_phoneGlow)" opacity={pulse * 0.8} />

      {/* Main Character */}
      <FrontCartoonPuppet
        x={540}
        y={1240}
        scale={1.25}
        frame={localFrame}
        fps={fps}
        outfit="green_jacket"
        hairStyle="short_brown"
        expression="worried"
        lookX={lookX}
        lookY={0.3}
        leftArm="hold_phone"
        rightArm="chest"
        phoneText="$5.00M"
        posture="standing"
        emote="sweat"
      />

      {/* The Dilemma - Upper Safe Zone (y = 180..540) */}
      <g transform={`translate(0, ${floatY})`}>
        
        {/* Left Choice: Call Bank */}
        <g transform={`translate(260, 320) scale(${popLeft})`}>
          <path 
            d="M-160,-80 L160,-80 C180,-80 190,-70 190,-50 L190,50 C190,70 180,80 160,80 L40,80 L0,130 L-20,80 L-160,80 C-180,80 -190,70 -190,50 L-190,-50 C-190,-70 -180,-80 -160,-80 Z" 
            fill="url(#s4_bubbleGrad)" 
            stroke={INK} 
            strokeWidth="5" 
            strokeLinejoin="round"
          />
          <rect x="-140" y="-50" width="280" height="70" rx="35" fill="#FF4B4B" stroke={INK} strokeWidth="4" />
          <text x="0" y="-3" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="32" fill="#FFFFFF" textAnchor="middle" stroke={INK} strokeWidth="6" strokeLinejoin="round">CALL BANK</text>
          <text x="0" y="-3" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="32" fill="#FFFFFF" textAnchor="middle">CALL BANK</text>
          <text x="0" y="55" fontFamily="Arial, sans-serif" fontWeight="bold" fontSize="24" fill={INK} textAnchor="middle">Do the right thing</text>
        </g>

        {/* Right Choice: Stare */}
        <g transform={`translate(820, 320) scale(${popRight})`}>
          <path 
            d="M-160,-80 L160,-80 C180,-80 190,-70 190,-50 L190,50 C190,70 180,80 160,80 L20,80 L0,130 L-40,80 L-160,80 C-180,80 -190,70 -190,50 L-190,-50 C-190,-70 -180,-80 -160,-80 Z" 
            fill="url(#s4_bubbleGrad)" 
            stroke={INK} 
            strokeWidth="5" 
            strokeLinejoin="round"
          />
          <rect x="-140" y="-50" width="280" height="70" rx="35" fill="#4BFF78" stroke={INK} strokeWidth="4" />
          <text x="0" y="-3" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="32" fill="#FFFFFF" textAnchor="middle" stroke={INK} strokeWidth="6" strokeLinejoin="round">JUST STARE</text>
          <text x="0" y="-3" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="32" fill="#FFFFFF" textAnchor="middle">JUST STARE</text>
          <text x="0" y="55" fontFamily="Arial, sans-serif" fontWeight="bold" fontSize="24" fill={INK} textAnchor="middle">Dream a little longer</text>
        </g>

        {/* VS Badge */}
        <g transform={`translate(540, 320) scale(${Math.min(popLeft, popRight)})`}>
          <circle cx="0" cy="0" r="45" fill="#FFD700" stroke={INK} strokeWidth="5" />
          <text x="0" y="12" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="36" fill={INK} textAnchor="middle">VS</text>
        </g>
      </g>

      {/* Foreground Vignette */}
      <rect x="-180" y="-180" width="1440" height="2280" fill="none" stroke="#000000" strokeWidth="120" opacity="0.3" />
    </g>
  );
};

export const SCENE_RENDERERS = [Scene0, Scene1, Scene2, Scene3, Scene4];
