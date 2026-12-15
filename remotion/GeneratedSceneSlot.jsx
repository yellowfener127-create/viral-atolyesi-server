import React from 'react';
import { interpolate, spring } from 'remotion';
import { PuppetCharacter } from './PuppetCharacter.jsx';
import { FrontCartoonPuppet } from './FrontCartoonPuppet.jsx';
import { ClashSparks, STORY_GROUND_Y } from './ParametricSets.jsx';

const INK = "#261D1A";
const CAST = {};

// ================= SCENE 0 =================
const Scene0 = ({ localFrame, fps, durationFrames, progress, t }) => {
  // Palette: Sage Olive & Ochre
  const S0_COLORS = {
    bg: "#F4F6EE",
    olive: "#4D7C0F",
    ochre: "#CA8A04",
    dark: "#292524"
  };

  // Custom spring easing to replace the missing spring() function
  const easeOutElastic = (x) => {
    if (x === 0) return 0;
    if (x >= 1) return 1;
    return Math.pow(2, -10 * x) * Math.sin((x * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1;
  };

  // Animations
  const nameCallSpring = easeOutElastic(Math.max(0, Math.min(1, (progress - 0.2) / 0.15)));
  const alertSpring = easeOutElastic(Math.max(0, Math.min(1, (progress - 0.4) / 0.2)));
  
  const floatY = Math.sin(t * Math.PI * 2) * 15;
  const pulse = Math.sin(t * Math.PI * 6) * 0.1 + 1;
  
  // Sound waves animation
  const wave1 = (t * 3) % 1;
  const wave2 = (t * 3 + 0.33) % 1;
  const wave3 = (t * 3 + 0.66) % 1;

  return (
    <g>
      <defs>
        {/* Halftone Pattern for Graphic Novel Feel */}
        <pattern id="s0_halftone" x="0" y="0" width="20" height="20" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.5" fill={S0_COLORS.dark} opacity="0.05" />
          <circle cx="12" cy="12" r="1.5" fill={S0_COLORS.dark} opacity="0.05" />
        </pattern>

        {/* Overhead Pendant Lamp Cone */}
        <linearGradient id="s0_lightCone" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={S0_COLORS.ochre} stopOpacity="0.4" />
          <stop offset="100%" stopColor={S0_COLORS.ochre} stopOpacity="0.0" />
        </linearGradient>

        {/* Soft Vignette */}
        <radialGradient id="s0_vignette" cx="50%" cy="50%" r="70%">
          <stop offset="40%" stopColor={S0_COLORS.dark} stopOpacity="0" />
          <stop offset="100%" stopColor={S0_COLORS.dark} stopOpacity="0.6" />
        </radialGradient>
      </defs>

      {/* Base Background */}
      <rect x="-180" y="-180" width="1440" height="2280" fill={S0_COLORS.bg} />
      <rect x="-180" y="-180" width="1440" height="2280" fill="url(#s0_halftone)" />

      {/* Low-Angle Perspective Elements */}
      <g opacity="0.8">
        {/* Tall Pillar (Heroic Perspective) */}
        <polygon points="150,2000 450,2000 380,440 220,440" fill={S0_COLORS.olive} />
        <polygon points="450,2000 550,1900 450,440 380,440" fill={S0_COLORS.dark} opacity="0.2" />
        
        {/* Angled Floor */}
        <polygon points="-180,2000 1440,2000 1440,1500 -180,1700" fill={S0_COLORS.dark} opacity="0.08" />
      </g>

      {/* Overhead Pendant Lamp */}
      <g transform="translate(720, 300)">
        <rect x="-5" y="-300" width="10" height="150" fill={S0_COLORS.dark} />
        <path d="M-60,150 L60,150 L80,200 L-80,200 Z" fill={S0_COLORS.dark} />
        <polygon points="-60,200 60,200 600,1800 -600,1800" fill="url(#s0_lightCone)" />
      </g>

      {/* Main Character (Distracted then Alert) */}
      <g transform={`translate(720, 1350) scale(1.6)`}>
        {/* Inline Character Replacement */}
        <g>
          {/* Shoulders/Torso */}
          <path d="M-70,150 C-70,40 70,40 70,150 Z" fill={S0_COLORS.olive} stroke={S0_COLORS.dark} strokeWidth="6" />
          {/* Neck */}
          <rect x="-15" y="20" width="30" height="40" fill="#E5B887" stroke={S0_COLORS.dark} strokeWidth="6" />
          {/* Head */}
          <circle cx="0" cy="-30" r="60" fill="#FFDCA8" stroke={S0_COLORS.dark} strokeWidth="6" />
          {/* Hair */}
          <path d="M-60,-30 C-60,-100 60,-100 60,-30 C40,-60 -40,-60 -60,-30 Z" fill={S0_COLORS.dark} />
          
          {/* Face */}
          {progress > 0.35 ? (
            <g>
              {/* Surprised */}
              <circle cx="-20" cy="-40" r="8" fill={S0_COLORS.dark} />
              <circle cx="20" cy="-40" r="8" fill={S0_COLORS.dark} />
              <ellipse cx="0" cy="-10" rx="12" ry="18" fill={S0_COLORS.dark} />
              {/* Eyebrows raised */}
              <path d="M-35,-60 Q-20,-70 -5,-60" fill="none" stroke={S0_COLORS.dark} strokeWidth="4" strokeLinecap="round" />
              <path d="M5,-60 Q20,-70 35,-60" fill="none" stroke={S0_COLORS.dark} strokeWidth="4" strokeLinecap="round" />
            </g>
          ) : (
            <g>
              {/* Neutral */}
              <circle cx="-20" cy="-35" r="5" fill={S0_COLORS.dark} />
              <circle cx="20" cy="-35" r="5" fill={S0_COLORS.dark} />
              <path d="M-15,-10 Q0,-5 15,-10" fill="none" stroke={S0_COLORS.dark} strokeWidth="4" strokeLinecap="round" />
              {/* Eyebrows normal */}
              <path d="M-35,-50 Q-20,-55 -5,-50" fill="none" stroke={S0_COLORS.dark} strokeWidth="4" strokeLinecap="round" />
              <path d="M5,-50 Q20,-55 35,-50" fill="none" stroke={S0_COLORS.dark} strokeWidth="4" strokeLinecap="round" />
            </g>
          )}
        </g>
        
        {/* Brain Wake-Up Alert (Psychological Callout) */}
        <g transform={`translate(0, -280) scale(${alertSpring})`}>
          {/* Radiating Alert Waves */}
          <circle cx="0" cy="0" r={80 * wave1} fill="none" stroke={S0_COLORS.ochre} strokeWidth="6" opacity={1 - wave1} />
          <circle cx="0" cy="0" r={80 * wave2} fill="none" stroke={S0_COLORS.ochre} strokeWidth="6" opacity={1 - wave2} />
          
          {/* Alert Icon */}
          <polygon points="0,-60 20,-10 70,0 20,10 0,60 -20,10 -70,0 -20,-10" fill={S0_COLORS.ochre} />
          <circle cx="0" cy="0" r="25" fill={S0_COLORS.bg} />
          <text x="0" y="8" fontFamily="Impact, sans-serif" fontSize="28" fill={S0_COLORS.dark} textAnchor="middle">!</text>
        </g>
      </g>

      {/* Comic Speech Bubble (The Name Call) */}
      <g transform={`translate(250, ${900 + floatY}) scale(${nameCallSpring})`}>
        <path d="M0,0 C-50,-100 150,-150 250,-100 C350,-50 300,50 200,100 C150,120 50,150 0,200 C20,120 -10,50 0,0 Z" fill={S0_COLORS.bg} stroke={S0_COLORS.dark} strokeWidth="8" />
        <text x="140" y="-10" fontFamily="Impact, sans-serif" fontSize="65" fill={S0_COLORS.dark} textAnchor="middle" transform={`scale(${pulse})`}>
          JOHN!
        </text>
        
        {/* Sound Waves entering the bubble */}
        <g transform="translate(280, 0)">
          <rect x="0" y="-20" width="8" height="40" fill={S0_COLORS.olive} rx="4" transform={`scale(1, ${0.5 + Math.sin(t * 10) * 0.5})`} />
          <rect x="15" y="-35" width="8" height="70" fill={S0_COLORS.olive} rx="4" transform={`scale(1, ${0.5 + Math.sin(t * 10 + 1) * 0.5})`} />
          <rect x="30" y="-15" width="8" height="30" fill={S0_COLORS.olive} rx="4" transform={`scale(1, ${0.5 + Math.sin(t * 10 + 2) * 0.5})`} />
        </g>
      </g>

      {/* Psychological Callout Box */}
      <g transform={`translate(900, 750) scale(${alertSpring})`}>
        <rect x="0" y="0" width="320" height="120" fill={S0_COLORS.dark} rx="15" />
        <rect x="-8" y="-8" width="320" height="120" fill={S0_COLORS.olive} rx="15" stroke={S0_COLORS.bg} strokeWidth="4" />
        <text x="160" y="45" fontFamily="Arial, sans-serif" fontWeight="bold" fontSize="24" fill={S0_COLORS.bg} textAnchor="middle" letterSpacing="2">
          RETICULAR
        </text>
        <text x="160" y="80" fontFamily="Arial, sans-serif" fontWeight="bold" fontSize="24" fill={S0_COLORS.bg} textAnchor="middle" letterSpacing="2">
          ACTIVATION
        </text>
        {/* Arrow pointing to head */}
        <path d="M160,112 L160,200 L-50,300" fill="none" stroke={S0_COLORS.olive} strokeWidth="6" strokeDasharray="12,12" />
        <polygon points="-50,300 -30,285 -40,275" fill={S0_COLORS.olive} />
      </g>

      {/* Vignette Overlay */}
      <rect x="-180" y="-180" width="1440" height="2280" fill="url(#s0_vignette)" pointerEvents="none" />
    </g>
  );
};

// ================= SCENE 1 =================
const Scene1 = ({ localFrame, fps, durationFrames, progress, t }) => {
  const S1_BG = "#F4F6EE";
  const S1_OLIVE = "#4D7C0F";
  const S1_OCHRE = "#CA8A04";
  const S1_DARK = "#292524";

  // Safe fallbacks to prevent NaN errors
  const safeFrame = Number.isFinite(localFrame) ? localFrame : 0;
  const safeFps = Number.isFinite(fps) && fps > 0 ? fps : 30;
  const safeT = Number.isFinite(t) ? t : 0;

  // Animation Springs & Timers
  const filterReveal = spring({ 
    frame: safeFrame - 15, 
    fps: safeFps, 
    config: { tension: 80, friction: 12 } 
  });
  
  const pulse = Math.sin(safeT * 6) * 0.5 + 0.5;

  // Generate chaotic noise waves
  const renderNoiseWave = (yOffset, amplitude, frequency, color, opacity, speedMult = 1) => {
    let path = `M -200 ${yOffset}`;
    for (let x = -200; x <= 1280; x += 40) {
      const y = yOffset + Math.sin((x + safeT * 200 * speedMult) * frequency) * amplitude;
      path += ` L ${x} ${y}`;
    }
    return <path key={yOffset} d={path} fill="none" stroke={color} strokeWidth="8" opacity={opacity} strokeLinecap="round" />;
  };

  return (
    <g id="scene1-cocktail-party">
      <defs>
        {/* Dramatic Warm Pendant Light Gradient */}
        <linearGradient id="s1_light_cone" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={S1_OCHRE} stopOpacity="0.8" />
          <stop offset="60%" stopColor={S1_OCHRE} stopOpacity="0.3" />
          <stop offset="100%" stopColor={S1_OCHRE} stopOpacity="0" />
        </linearGradient>

        {/* Halftone Noise Pattern */}
        <pattern id="s1_halftone" width="20" height="20" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <circle cx="2" cy="2" r="2" fill={S1_DARK} opacity="0.15" />
        </pattern>

        <clipPath id="s1_cone_clip">
          <polygon points="440,420 640,420 1080,1800 0,1800" />
        </clipPath>
      </defs>

      {/* Overscan Background */}
      <rect x="-180" y="-180" width="1440" height="2280" fill={S1_BG} />
      <rect x="-180" y="-180" width="1440" height="2280" fill="url(#s1_halftone)" />

      {/* Graphic Novel Angled Background Ribbons (The "Chaos") */}
      <g transform={`translate(0, ${interpolate(filterReveal, [0, 1], [50, 0])})`}>
        <path d="M-200,600 L1280,450 L1280,750 L-200,900 Z" fill={S1_DARK} opacity="0.05" />
        <path d="M-200,1000 L1280,850 L1280,1150 L-200,1300 Z" fill={S1_OLIVE} opacity="0.1" />
        
        {/* Chaotic Noise Waves in Background */}
        {renderNoiseWave(700, 60, 0.05, S1_DARK, 0.2, 1.5)}
        {renderNoiseWave(850, 90, 0.03, S1_OLIVE, 0.3, -1.2)}
        {renderNoiseWave(1100, 50, 0.07, S1_DARK, 0.15, 2)}
        
        {/* Background "NOISE" Typography */}
        <text x="150" y="800" fontFamily="Impact, sans-serif" fontSize="120" fill={S1_DARK} opacity="0.1" transform="rotate(-6, 150, 800)">CHATTER</text>
        <text x="750" y="1050" fontFamily="Impact, sans-serif" fontSize="140" fill={S1_DARK} opacity="0.1" transform="rotate(-6, 750, 1050)">NOISE</text>
      </g>

      {/* Dramatic Overhead Pendant Lamp (Starts below y=410) */}
      <g id="s1_pendant_lamp">
        <rect x="530" y="410" width="20" height="60" fill={S1_DARK} />
        <path d="M480,470 L600,470 L560,420 L520,420 Z" fill={S1_DARK} />
        {/* Light Cone */}
        <polygon 
          points="490,470 590,470 1180,1900 -100,1900" 
          fill="url(#s1_light_cone)" 
          opacity={interpolate(filterReveal, [0, 1], [0, 1]) * (0.8 + pulse * 0.2)} 
        />
      </g>

      {/* The "Signal" Wave piercing through the noise, clipped to the light cone */}
      <g clipPath="url(#s1_cone_clip)" opacity={filterReveal}>
        <path 
          d={`M 540 470 Q ${540 + Math.sin(safeT*10)*50} 1000 540 1500`} 
          fill="none" 
          stroke={S1_BG} 
          strokeWidth="12" 
          strokeDasharray="40 20"
          strokeDashoffset={-safeT * 200}
        />
      </g>

      {/* Ground / Cafe Table (Low Angle Heroic Perspective) */}
      <path d="M-200,1600 L1280,1500 L1280,1920 L-200,1920 Z" fill={S1_DARK} />
      <path d="M-200,1620 L1280,1520 L1280,1920 L-200,1920 Z" fill={S1_OLIVE} opacity="0.3" />

      {/* Main Character (The Listener) */}
      <g transform={`translate(540, 1650) scale(${1.6 + filterReveal * 0.1})`}>
        <FrontCartoonPuppet 
          t={safeT}
          emotion={filterReveal > 0.5 ? "surprised" : "neutral"}
          lookTarget={filterReveal > 0.5 ? { x: 0, y: -100 } : { x: 100, y: 0 }}
          bodyType="athletic"
          skinColor="#E5C298"
          hairColor={S1_DARK}
          hairStyle="fade"
          shirtColor={S1_BG}
          jacketColor={S1_OLIVE}
        />
      </g>

      {/* Psychological Callouts & Comic Panels */}
      <g transform={`translate(0, ${interpolate(filterReveal, [0, 1], [100, 0])})`} opacity={filterReveal}>
        
        {/* Callout 1: Cocktail Party Effect */}
        <g transform="translate(100, 1300)">
          <rect x="0" y="0" width="380" height="110" rx="12" fill={S1_DARK} stroke={S1_OCHRE} strokeWidth="6" />
          <text x="190" y="45" fontFamily="Impact, sans-serif" fontSize="32" fill={S1_OCHRE} textAnchor="middle">COCKTAIL PARTY</text>
          <text x="190" y="85" fontFamily="Arial, sans-serif" fontWeight="bold" fontSize="28" fill={S1_BG} textAnchor="middle">EFFECT ACTIVE</text>
          {/* Arrow pointing to character */}
          <path d="M 380 55 L 460 55 L 440 35 M 460 55 L 440 75" fill="none" stroke={S1_OCHRE} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
        </g>

        {/* Callout 2: Signal Filtering */}
        <g transform="translate(720, 1000)">
          <path d="M0,20 L320,0 L340,80 L20,100 Z" fill={S1_OCHRE} />
          <text x="170" y="65" fontFamily="Impact, sans-serif" fontSize="42" fill={S1_DARK} textAnchor="middle" transform="rotate(-3, 170, 65)">SIGNAL FILTERING</text>
          {/* Target Reticle */}
          <circle cx="300" cy="50" r="20" fill="none" stroke={S1_DARK} strokeWidth="4" strokeDasharray="6 4" transform={`rotate(${safeT*100} 300 50)`} />
          <circle cx="300" cy="50" r="4" fill={S1_DARK} />
        </g>

      </g>

      {/* Foreground Comic Border Overlay */}
      <rect x="40" y="440" width="1000" height="1300" fill="none" stroke={S1_DARK} strokeWidth="16" />
      <rect x="52" y="452" width="976" height="1276" fill="none" stroke={S1_BG} strokeWidth="4" />
    </g>
  );
};

// ================= SCENE 2 =================
const Scene2 = ({ localFrame, fps, durationFrames, progress, t }) => {
  // Timing & Springs
  const bubbleTrigger = 0.2;
  const snapTrigger = 0.5;
  
  const bubbleScale = spring({
    frame: localFrame - bubbleTrigger * durationFrames,
    fps,
    config: { tension: 180, damping: 12 }
  });

  const snapSpring = spring({
    frame: localFrame - snapTrigger * durationFrames,
    fps,
    config: { tension: 250, damping: 15 }
  });

  const floatY = Math.sin(t * 3) * 15;
  const lampSwing = Math.sin(t * 2) * 5;

  // Colors
  const cBg = "#F4F6EE";
  const cOlive = "#4D7C0F";
  const cOchre = "#CA8A04";
  const cDark = "#292524";

  return (
    <g>
      <defs>
        <linearGradient id="S2_lightCone" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={cOchre} stopOpacity="0.6" />
          <stop offset="100%" stopColor={cOchre} stopOpacity="0.0" />
        </linearGradient>
        <pattern id="S2_halftone" width="10" height="10" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.5" fill={cDark} opacity="0.1" />
        </pattern>
        <filter id="S2_dropShadow" x="-20%" y="-20%" width="150%" height="150%">
          <feDropShadow dx="8" dy="8" stdDeviation="0" floodColor={cDark} floodOpacity="1" />
        </filter>
      </defs>

      {/* Background & Overscan */}
      <rect x="-180" y="-180" width="1440" height="2280" fill={cBg} />
      <rect x="-180" y="-180" width="1440" height="2280" fill="url(#S2_halftone)" />

      {/* Graphic Novel Angled Ribbons */}
      <polygon points="-100,600 1200,400 1200,500 -100,700" fill={cOlive} opacity="0.2" />
      <polygon points="-100,1400 1200,1200 1200,1250 -100,1450" fill={cOchre} opacity="0.2" />

      {/* Dramatic Overhead Lighting (Pendant Lamp) */}
      <g transform={`translate(${540}, ${350}) rotate(${lampSwing})`}>
        {/* Wire */}
        <line x1="0" y1="-500" x2="0" y2="0" stroke={cDark} strokeWidth="8" />
        {/* Lamp Shade */}
        <path d="M-60,0 L60,0 L120,80 L-120,80 Z" fill={cDark} />
        <path d="M-120,80 L120,80 L100,100 L-100,100 Z" fill={cOlive} />
        {/* Light Cone */}
        <polygon points="0,100 -450,1400 450,1400" fill="url(#S2_lightCone)" style={{ mixBlendMode: 'multiply' }} />
      </g>

      {/* Low Angle Table (Heroic Perspective) */}
      <polygon points="-100,1500 1180,1500 1280,1920 -200,1920" fill={cDark} />
      <polygon points="-100,1500 1180,1500 1150,1540 -70,1540" fill={cOlive} />

      {/* Characters */}
      {/* Speaker (Left) */}
      <g transform={`translate(280, 1350)`}>
        <g transform={`translate(0, ${floatY * 0.5}) scale(1.8)`}>
          <path d="M-40,100 C-40,30 40,30 40,100 Z" fill={cOlive} stroke={cDark} strokeWidth="3" />
          <circle cx="0" cy="0" r="35" fill="#E2C5A9" stroke={cDark} strokeWidth="3" />
          <circle cx="-12" cy="-5" r="4" fill={cDark} />
          <circle cx="12" cy="-5" r="4" fill={cDark} />
          {progress > bubbleTrigger ? (
            <ellipse cx="0" cy="15" rx="8" ry="12" fill={cDark} />
          ) : (
            <path d="M-10,15 Q0,20 10,15" fill="none" stroke={cDark} strokeWidth="3" strokeLinecap="round" />
          )}
        </g>
      </g>

      {/* John (Right) - Snaps to attention */}
      <g transform={`translate(800, 1350)`}>
        {/* Radar / Attention Rings */}
        {snapSpring > 0.01 && (
          <g transform={`translate(0, -350)`}>
            <circle cx="0" cy="0" r={50 + snapSpring * 150} fill="none" stroke={cOchre} strokeWidth={8 * (1 - snapSpring)} opacity={1 - snapSpring} />
            <circle cx="0" cy="0" r={50 + snapSpring * 250} fill="none" stroke={cOchre} strokeWidth={4 * (1 - snapSpring)} opacity={1 - snapSpring} />
          </g>
        )}
        
        <g transform={`translate(0, ${-snapSpring * 40 + floatY * 0.8}) scale(${1.8 + snapSpring * 0.15})`}>
          <path d="M-40,100 C-40,30 40,30 40,100 Z" fill={cOchre} stroke={cDark} strokeWidth="3" />
          <circle cx="0" cy="0" r="35" fill="#D4A373" stroke={cDark} strokeWidth="3" />
          <circle cx="-12" cy="-5" r={progress > snapTrigger ? 6 : 4} fill={cDark} />
          <circle cx="12" cy="-5" r={progress > snapTrigger ? 6 : 4} fill={cDark} />
          {progress > snapTrigger ? (
            <circle cx="0" cy="15" r="10" fill={cDark} />
          ) : (
            <path d="M-10,15 Q0,20 10,15" fill="none" stroke={cDark} strokeWidth="3" strokeLinecap="round" />
          )}
        </g>
        
        {/* Psychological Callout Arrow */}
        <g transform={`translate(150, ${-400 - snapSpring * 20}) scale(${snapSpring})`} filter="url(#S2_dropShadow)">
          <path d="M0,0 L-60,40 L-20,50 L-30,100 L20,60 L-10,50 Z" fill={cOchre} stroke={cDark} strokeWidth="4" />
          <rect x="10" y="-40" width="220" height="70" rx="8" fill={cBg} stroke={cDark} strokeWidth="5" />
          <text x="120" y="5" fontFamily="Bangers, sans-serif" fontSize="32" fill={cDark} textAnchor="middle" fontWeight="bold">
            FOCUS SNAP!
          </text>
        </g>
      </g>

      {/* Kinetic Speech Bubble */}
      <g transform={`translate(450, 750) scale(${bubbleScale})`} filter="url(#S2_dropShadow)">
        <path d="M-250,-100 L250,-100 L250,80 L-150,80 L-200,160 L-180,80 L-250,80 Z" fill="#FFFFFF" stroke={cDark} strokeWidth="6" />
        <text x="0" y="-20" fontFamily="Bangers, sans-serif" fontSize="42" fill={cDark} textAnchor="middle">
          "DO YOU AGREE,
        </text>
        <text x="0" y="40" fontFamily="Bangers, sans-serif" fontSize="58" fill={cOlive} textAnchor="middle" fontWeight="bold">
          JOHN?"
        </text>
        {/* Highlight Box over 'JOHN' */}
        {snapSpring > 0.1 && (
          <rect x="-80" y="-10" width="160" height="60" fill="none" stroke={cOchre} strokeWidth="6" strokeDasharray="10 5" />
        )}
      </g>

      {/* Soundwave Bars connecting them */}
      <g transform="translate(480, 1100)">
        {[0, 1, 2, 3, 4].map(i => {
          const waveDelay = bubbleTrigger + i * 0.05;
          const waveActive = progress > waveDelay ? 1 : 0;
          const h = waveActive * (20 + Math.sin(t * 10 + i) * 30);
          return (
            <rect 
              key={i}
              x={i * 30} 
              y={-h/2} 
              width="15" 
              height={h} 
              fill={cDark} 
              rx="7.5"
              opacity={waveActive ? 0.8 : 0}
            />
          );
        })}
      </g>

    </g>
  );
};

// ================= SCENE 3 =================
const Scene3 = ({ localFrame, fps, durationFrames, progress, t }) => {
  // Colors assigned: Sage Olive & Ochre (#F4F6EE, #4D7C0F, #CA8A04, #292524)
  const S3_COLORS = {
    bg: "#F4F6EE",
    olive: "#4D7C0F",
    ochre: "#CA8A04",
    dark: "#292524",
  };

  // Ensure frame, fps, and t are finite numbers to prevent Remotion spring/SVG NaN errors
  const currentFps = Number.isFinite(fps) && fps > 0 ? fps : 30;
  const currentFrame = Number.isFinite(localFrame) 
    ? localFrame 
    : (Number.isFinite(t) ? Math.floor(t * currentFps) : 0);
  const safeT = Number.isFinite(t) ? t : currentFrame / currentFps;

  // Kinematic springs and interpolations
  const entranceSpring = spring({ frame: currentFrame, fps: currentFps, config: { damping: 14, stiffness: 100 } });
  const alertSpring = spring({ frame: currentFrame - 15, fps: currentFps, config: { damping: 10, stiffness: 120 } });
  const calloutSpring = spring({ frame: currentFrame - 30, fps: currentFps, config: { damping: 12, stiffness: 90 } });

  // Continuous motions
  const lampSwing = Math.sin(safeT * 1.5) * 3;
  const pulse = Math.sin(safeT * 6) * 0.5 + 0.5;
  const ring1Scale = (safeT * 1.5) % 1;
  const ring2Scale = (safeT * 1.5 + 0.33) % 1;
  const ring3Scale = (safeT * 1.5 + 0.66) % 1;

  // Low-angle perspective calculations
  const floorY = 1400 + entranceSpring * 50;
  
  return (
    <g>
      <defs>
        {/* Halftone Pattern */}
        <pattern id="s3_halftone" x="0" y="0" width="12" height="12" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.5" fill={S3_COLORS.dark} opacity="0.15" />
          <circle cx="8" cy="8" r="1.5" fill={S3_COLORS.dark} opacity="0.15" />
        </pattern>

        {/* Dramatic Warm Overhead Lamp Gradient */}
        <linearGradient id="s3_cone_grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={S3_COLORS.ochre} stopOpacity="0.8" />
          <stop offset="40%" stopColor={S3_COLORS.ochre} stopOpacity="0.3" />
          <stop offset="100%" stopColor={S3_COLORS.ochre} stopOpacity="0" />
        </linearGradient>

        <radialGradient id="s3_vignette" cx="50%" cy="50%" r="75%">
          <stop offset="40%" stopColor={S3_COLORS.dark} stopOpacity="0" />
          <stop offset="100%" stopColor={S3_COLORS.dark} stopOpacity="0.8" />
        </radialGradient>
      </defs>

      {/* Background Overscan */}
      <rect x="-180" y="-180" width="1440" height="2280" fill={S3_COLORS.bg} />
      <rect x="-180" y="-180" width="1440" height="2280" fill="url(#s3_halftone)" />

      {/* Low Angle Architectural Elements (Tall Pillars) */}
      <g transform={`translate(0, ${interpolate(entranceSpring, [0, 1], [100, 0])})`}>
        <polygon points="-100,400 300,400 200,1920 -100,1920" fill={S3_COLORS.olive} opacity="0.2" />
        <polygon points="1180,400 780,400 880,1920 1180,1920" fill={S3_COLORS.olive} opacity="0.2" />
        
        {/* Floor */}
        <polygon points={`-180,1920 1260,1920 900,${floorY} 180,${floorY}`} fill={S3_COLORS.dark} opacity="0.1" />
      </g>

      {/* Dramatic Overhead Pendant Lamp */}
      <g transform={`translate(540, 420) rotate(${lampSwing})`}>
        {/* Wire */}
        <line x1="0" y1="-420" x2="0" y2="0" stroke={S3_COLORS.dark} strokeWidth="6" />
        {/* Lamp Shade */}
        <path d="M -60 60 L -30 0 L 30 0 L 60 60 Z" fill={S3_COLORS.dark} />
        {/* Bulb Glow */}
        <circle cx="0" cy="65" r="15" fill={S3_COLORS.ochre} opacity={0.8 + pulse * 0.2} />
        {/* Light Cone */}
        <polygon points="0,65 -450,1400 450,1400" fill="url(#s3_cone_grad)" style={{ mixBlendMode: "screen" }} />
      </g>

      {/* Main Character (Heroic Low Angle Scale) */}
      <g transform={`translate(540, 1450) scale(${interpolate(entranceSpring, [0, 1], [1.5, 1.8])})`}>
        <FrontCartoonPuppet 
          emotion={alertSpring > 0.5 ? "surprised" : "neutral"}
          skinColor="#E8C396"
          shirtColor={S3_COLORS.olive}
          eyeLook="center"
        />
      </g>

      {/* Vital Alert System - Psychological Visuals */}
      <g transform={`translate(540, 920)`}>
        {/* Radar / Alert Rings radiating from head */}
        <circle cx="0" cy="0" r={ring1Scale * 350} fill="none" stroke={S3_COLORS.ochre} strokeWidth="8" opacity={(1 - ring1Scale) * alertSpring} strokeDasharray="20 10" />
        <circle cx="0" cy="0" r={ring2Scale * 350} fill="none" stroke={S3_COLORS.ochre} strokeWidth="6" opacity={(1 - ring2Scale) * alertSpring} />
        <circle cx="0" cy="0" r={ring3Scale * 350} fill="none" stroke={S3_COLORS.ochre} strokeWidth="4" opacity={(1 - ring3Scale) * alertSpring} />
        
        {/* Exclamation / Alert Badge */}
        <g transform={`scale(${alertSpring}) translate(160, -180)`}>
          <polygon points="0,-40 40,40 -40,40" fill={S3_COLORS.ochre} />
          <text x="0" y="25" fontFamily="Impact, sans-serif" fontSize="60" fill={S3_COLORS.dark} textAnchor="middle">!</text>
        </g>
      </g>

      {/* Graphic Novel Callout 1: VITAL ALERT */}
      <g transform={`translate(${interpolate(calloutSpring, [0, 1], [-400, 80])}, 750) rotate(-4)`}>
        <rect x="0" y="0" width="340" height="70" fill={S3_COLORS.dark} rx="8" />
        <rect x="-5" y="-5" width="340" height="70" fill={S3_COLORS.ochre} rx="8" stroke={S3_COLORS.dark} strokeWidth="4" />
        <text x="170" y="45" fontFamily="Bangers, Impact, sans-serif" fontSize="38" fill={S3_COLORS.dark} textAnchor="middle" letterSpacing="2">
          VITAL ALERT SYSTEM
        </text>
      </g>

      {/* Graphic Novel Callout 2: PERSONAL CUE */}
      <g transform={`translate(${interpolate(calloutSpring, [0, 1], [1200, 620])}, 1150) rotate(3)`}>
        <rect x="0" y="0" width="320" height="70" fill={S3_COLORS.dark} rx="8" />
        <rect x="5" y="-5" width="320" height="70" fill={S3_COLORS.olive} rx="8" stroke={S3_COLORS.dark} strokeWidth="4" />
        <text x="160" y="45" fontFamily="Bangers, Impact, sans-serif" fontSize="38" fill={S3_COLORS.bg} textAnchor="middle" letterSpacing="2">
          IDENTITY ANCHOR
        </text>
      </g>

      {/* Vignette Overlay for Dramatic Lighting */}
      <rect x="-180" y="-180" width="1440" height="2280" fill="url(#s3_vignette)" pointerEvents="none" />
      
      {/* Comic Panel Border */}
      <rect x="20" y="440" width="1040" height="1340" fill="none" stroke={S3_COLORS.dark} strokeWidth="12" />
      <rect x="32" y="452" width="1016" height="1316" fill="none" stroke={S3_COLORS.ochre} strokeWidth="4" />
    </g>
  );
};

// ================= SCENE 4 =================
const Scene4 = ({ localFrame, fps, durationFrames, progress, t }) => {
  // Colors
  const S4_bg = "#F4F6EE";
  const S4_olive = "#4D7C0F";
  const S4_ochre = "#CA8A04";
  const S4_dark = "#292524";

  // Easing & Animations
  const safeProgress = Number.isFinite(progress) ? progress : 0;
  const easeOut = (val) => Math.sin(val * (Math.PI / 2));
  const snapProgress = easeOut(Math.min(1, Math.max(0, (safeProgress - 0.2) / 0.15)));
  const callout1 = easeOut(Math.min(1, Math.max(0, (safeProgress - 0.35) / 0.2)));
  const callout2 = easeOut(Math.min(1, Math.max(0, (safeProgress - 0.5) / 0.2)));
  
  const lampSwing = Math.sin(safeProgress * Math.PI * 4) * 3;
  const soundWavePulse = (safeProgress * 15) % 1;

  // Listener head snap: starts looking down/away (25 deg), snaps to speaker (-15 deg)
  const listenerHeadRot = 25 - (snapProgress * 40);
  const listenerEyeState = snapProgress > 0.5 ? "wide" : "closed";

  return (
    <g id="Scene4_AttentionCapture">
      <defs>
        <pattern id="s4_halftone" x="0" y="0" width="20" height="20" patternUnits="userSpaceOnUse">
          <circle cx="10" cy="10" r="3" fill={S4_dark} opacity="0.1" />
        </pattern>
        <linearGradient id="s4_lightCone" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={S4_ochre} stopOpacity="0.6" />
          <stop offset="100%" stopColor={S4_ochre} stopOpacity="0.0" />
        </linearGradient>
        <linearGradient id="s4_bgGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={S4_bg} />
          <stop offset="100%" stopColor="#E2E5D8" />
        </linearGradient>
      </defs>

      {/* Background Overscan */}
      <rect x="-180" y="-180" width="1440" height="2280" fill="url(#s4_bgGrad)" />
      <rect x="-180" y="-180" width="1440" height="2280" fill="url(#s4_halftone)" />

      {/* Graphic Novel Angled Accent Ribbons */}
      <polygon points="-180,1200 1260,800 1260,1000 -180,1400" fill={S4_olive} opacity="0.15" />
      <polygon points="-180,1250 1260,850 1260,880 -180,1280" fill={S4_ochre} opacity="0.2" />

      {/* Dramatic Overhead Pendant Lamp (Hangs below y=410 caption safe zone) */}
      <g transform={`translate(540, 420) rotate(${lampSwing})`}>
        {/* Wire */}
        <line x1="0" y1="-100" x2="0" y2="80" stroke={S4_dark} strokeWidth="8" />
        {/* Lamp Shade */}
        <path d="M-60,80 L60,80 L80,140 L-80,140 Z" fill={S4_dark} stroke={S4_ochre} strokeWidth="4" />
        {/* Light Bulb Glow */}
        <circle cx="0" cy="145" r="15" fill="#FFF" />
        <circle cx="0" cy="145" r="25" fill={S4_ochre} opacity="0.5" />
        {/* Light Cone */}
        <polygon points="-70,140 70,140 400,1200 -400,1200" fill="url(#s4_lightCone)" />
      </g>

      {/* Low-Angle Heroic Desk/Table */}
      <g transform="translate(0, 1450)">
        <polygon points="0,0 1080,0 1200,470 -120,470" fill={S4_dark} />
        <polygon points="0,0 1080,0 1080,20 0,20" fill={S4_ochre} />
        {/* Desk reflection/highlight */}
        <polygon points="100,20 980,20 1050,470 -50,470" fill="#FFF" opacity="0.05" />
      </g>

      {/* Characters */}
      {/* Speaker (Left) */}
      <g transform="translate(280, 1480)">
        <g transform="scale(1.6)">
          <path d="M-40,0 L40,0 L50,150 L-50,150 Z" fill={S4_olive} />
          <circle cx="0" cy="-40" r="30" fill="#D2B48C" />
          <circle cx="10" cy="-45" r="3" fill={S4_dark} />
          <path d="M5,-35 Q15,-25 20,-35" fill="none" stroke={S4_dark} strokeWidth="2" />
        </g>
        {/* Soundwaves from Speaker */}
        <g transform="translate(120, -320)" opacity={Math.max(0, 1 - soundWavePulse)}>
          <path d="M0,-20 Q30,0 0,20" fill="none" stroke={S4_ochre} strokeWidth="6" strokeLinecap="round" transform={`scale(${0.5 + soundWavePulse * 1})`} />
          <path d="M15,-40 Q60,0 15,40" fill="none" stroke={S4_ochre} strokeWidth="6" strokeLinecap="round" transform={`scale(${0.5 + soundWavePulse * 1.5})`} />
          <path d="M30,-60 Q90,0 30,60" fill="none" stroke={S4_ochre} strokeWidth="6" strokeLinecap="round" transform={`scale(${0.5 + soundWavePulse * 2})`} />
        </g>
      </g>

      {/* Listener (Right) */}
      <g transform="translate(800, 1480)">
        <g transform="scale(1.6)">
          <path d="M-40,0 L40,0 L50,150 L-50,150 Z" fill="#FFF" stroke={S4_dark} strokeWidth="2" />
          <g transform={`rotate(${listenerHeadRot}, 0, -40)`}>
            <circle cx="0" cy="-40" r="30" fill="#FFC0CB" />
            {listenerEyeState === "wide" ? (
              <g>
                <circle cx="-10" cy="-45" r="6" fill="#FFF" stroke={S4_dark} />
                <circle cx="-10" cy="-45" r="2" fill={S4_dark} />
                <circle cx="10" cy="-45" r="6" fill="#FFF" stroke={S4_dark} />
                <circle cx="10" cy="-45" r="2" fill={S4_dark} />
                <circle cx="0" cy="-30" r="5" fill={S4_dark} />
              </g>
            ) : (
              <g>
                <line x1="-15" y1="-45" x2="-5" y2="-45" stroke={S4_dark} strokeWidth="2" />
                <line x1="5" y1="-45" x2="15" y2="-45" stroke={S4_dark} strokeWidth="2" />
                <line x1="-5" y1="-30" x2="5" y2="-30" stroke={S4_dark} strokeWidth="2" />
              </g>
            )}
          </g>
        </g>
        {/* Attention Snap Impact Lines */}
        {snapProgress > 0.1 && snapProgress < 0.9 && (
          <g transform="translate(0, -350)">
            {[0, 45, 90, 135, 180, 225, 270, 315].map((angle, i) => (
              <line 
                key={i}
                x1="60" y1="0" x2="120" y2="0" 
                stroke={S4_ochre} strokeWidth="8" strokeLinecap="round"
                transform={`rotate(${angle}) scale(${Math.max(0, 1 - Math.abs(snapProgress - 0.5) * 2)})`}
              />
            ))}
          </g>
        )}
      </g>

      {/* Psychological Callouts & Graphic Novel UI */}
      
      {/* Callout 1: ATTENTION SECURED */}
      <g transform={`translate(750, ${850 - callout1 * 50})`} opacity={callout1}>
        <rect x="-150" y="-40" width="300" height="80" rx="10" fill={S4_dark} stroke={S4_olive} strokeWidth="6" />
        <polygon points="-20,40 20,40 0,70" fill={S4_dark} />
        <text x="0" y="8" fill="#FFF" fontSize="28" fontFamily="Impact, sans-serif" textAnchor="middle" letterSpacing="2">
          ATTENTION: SECURED
        </text>
        {/* Target Reticle */}
        <circle cx="-110" cy="0" r="15" fill="none" stroke={S4_ochre} strokeWidth="4" />
        <line x1="-130" y1="0" x2="-90" y2="0" stroke={S4_ochre} strokeWidth="4" />
        <line x1="-110" y1="-20" x2="-110" y2="20" stroke={S4_ochre} strokeWidth="4" />
      </g>

      {/* Callout 2: EFFORTLESS FOCUS METER */}
      <g transform={`translate(250, ${1000 - callout2 * 30})`} opacity={callout2}>
        <rect x="-160" y="-50" width="320" height="100" fill="#FFF" stroke={S4_dark} strokeWidth="8" transform="skewX(-10)" />
        <text x="-130" y="-10" fill={S4_dark} fontSize="24" fontFamily="Arial, sans-serif" fontWeight="bold">
          EFFORTLESS FOCUS
        </text>
        {/* Progress Bar */}
        <rect x="-130" y="10" width="260" height="20" fill={S4_bg} stroke={S4_dark} strokeWidth="4" />
        <rect x="-130" y="10" width={Math.max(0, 260 * callout2)} height="20" fill={S4_olive} />
      </g>

      {/* Foreground Comic Panel Border */}
      <rect x="0" y="0" width="1080" height="1920" fill="none" stroke={S4_dark} strokeWidth="24" />
    </g>
  );
};

// ================= SCENE 5 =================
const Scene5 = ({ localFrame, fps, durationFrames, progress, t }) => {
  const S5_COLORS = {
    bg: '#F4F6EE',
    olive: '#4D7C0F',
    ochre: '#CA8A04',
    ink: '#292524'
  };

  // Safely handle time/progress to avoid NaN errors without relying on external spring/interpolate imports
  const safeProgress = Number.isFinite(progress) ? progress : 0;
  const safeT = Number.isFinite(t) ? t : 0;

  const easeOutBack = (x) => {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
  };

  // Animations
  const lampSwing = Math.sin(safeT * 2) * 2;
  
  const bubbleP = Math.min(1, Math.max(0, (safeProgress - 0.15) * 8));
  const bubbleScale = bubbleP > 0 ? easeOutBack(bubbleP) : 0;

  const calloutP = Math.min(1, Math.max(0, (safeProgress - 0.35) * 8));
  const calloutSlide = calloutP > 0 ? easeOutBack(calloutP) : 0;

  const puppetBob1 = Math.sin(safeT * 3) * 10;
  const puppetBob2 = Math.cos(safeT * 4) * 8;
  
  const arrowX = 1200 - calloutSlide * 480;
  const arrowOpacity = Math.min(1, calloutP * 2);

  return (
    <g>
      <defs>
        {/* Graphic Novel Halftone Pattern */}
        <pattern id="s5_halftone" x="0" y="0" width="24" height="24" patternUnits="userSpaceOnUse">
          <circle cx="12" cy="12" r="4" fill={S5_COLORS.olive} opacity="0.15" />
        </pattern>
        
        {/* Dramatic Pendant Light Cone */}
        <linearGradient id="s5_lightCone" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={S5_COLORS.ochre} stopOpacity="0.7" />
          <stop offset="100%" stopColor={S5_COLORS.ochre} stopOpacity="0" />
        </linearGradient>

        {/* Vignette */}
        <radialGradient id="s5_vignette" cx="50%" cy="50%" r="70%">
          <stop offset="50%" stopColor={S5_COLORS.ink} stopOpacity="0" />
          <stop offset="100%" stopColor={S5_COLORS.ink} stopOpacity="0.4" />
        </radialGradient>
      </defs>

      {/* Overscan Background */}
      <rect x="-180" y="-180" width="1440" height="2280" fill={S5_COLORS.bg} />
      <rect x="-180" y="-180" width="1440" height="2280" fill="url(#s5_halftone)" />

      {/* Angled Comic Panel Ribbons (Background) */}
      <path d="M -180 600 L 1260 400 L 1260 450 L -180 650 Z" fill={S5_COLORS.olive} opacity="0.2" />
      <path d="M -180 1600 L 1260 1400 L 1260 1480 L -180 1680 Z" fill={S5_COLORS.ochre} opacity="0.2" />

      {/* Dramatic Overhead Pendant Lamp (Low Angle Perspective) */}
      <g transform={`translate(540, -50) rotate(${lampSwing})`}>
        {/* Cord */}
        <rect x="-10" y="0" width="20" height="450" fill={S5_COLORS.ink} />
        {/* Shade */}
        <path d="M -80 450 L 80 450 L 140 550 L -140 550 Z" fill={S5_COLORS.ink} stroke={S5_COLORS.bg} strokeWidth="4" />
        <path d="M -140 550 L 140 550 L 120 570 L -120 570 Z" fill={S5_COLORS.ochre} />
        {/* Light Cone */}
        <path d="M -120 570 L 120 570 L 600 2000 L -600 2000 Z" fill="url(#s5_lightCone)" style={{ mixBlendMode: 'overlay' }} />
      </g>

      {/* Low-Angle Meeting Table */}
      <g transform="translate(0, 1450)">
        <path d="M -180 50 L 1260 -100 L 1260 500 L -180 500 Z" fill={S5_COLORS.ink} />
        <path d="M -180 50 L 1260 -100 L 1260 -60 L -180 90 Z" fill={S5_COLORS.olive} stroke={S5_COLORS.bg} strokeWidth="4" />
      </g>

      {/* Characters */}
      {/* Left Puppet: Speaking */}
      <g transform={`translate(280, ${1480 + puppetBob1})`}>
        <FrontCartoonPuppet 
          scale={1.7} 
          emotion="talking" 
          pose="presenting" 
          primaryColor={S5_COLORS.olive} 
          skinTone="#E2A878"
        />
      </g>

      {/* Right Puppet: Reacting / Attention Snapped */}
      <g transform={`translate(820, ${1400 + puppetBob2})`}>
        <FrontCartoonPuppet 
          scale={1.6} 
          emotion="surprised" 
          pose="thinking" 
          primaryColor={S5_COLORS.ochre} 
          skinTone="#F1C27D"
        />
      </g>

      {/* Comic Speech Bubble */}
      <g transform={`translate(350, 850) scale(${bubbleScale})`} style={{ transformOrigin: 'bottom left' }}>
        <path d="M 0 0 C -50 -150 250 -200 350 -100 C 400 -50 300 50 150 50 C 100 50 20 80 0 120 C 10 70 0 30 0 0 Z" 
              fill={S5_COLORS.bg} 
              stroke={S5_COLORS.ink} 
              strokeWidth="8" 
              strokeLinejoin="round" />
        <text x="170" y="-60" fontFamily="Impact, sans-serif" fontSize="42" fill={S5_COLORS.ink} textAnchor="middle">
          "DO YOU AGREE,
        </text>
        <text x="170" y="-10" fontFamily="Impact, sans-serif" fontSize="48" fill={S5_COLORS.ochre} textAnchor="middle" stroke={S5_COLORS.ink} strokeWidth="2">
          JOHN?"
        </text>
      </g>

      {/* Psychological Callout Arrow */}
      <g transform={`translate(${arrowX}, 950)`} opacity={arrowOpacity}>
        {/* Arrow Body */}
        <path d="M 250 -30 L 50 -30 L 50 -60 L -20 0 L 50 60 L 50 30 L 250 30 Z" fill={S5_COLORS.olive} stroke={S5_COLORS.ink} strokeWidth="6" strokeLinejoin="round" />
        {/* Callout Box */}
        <rect x="60" y="-80" width="280" height="160" rx="12" fill={S5_COLORS.ink} stroke={S5_COLORS.bg} strokeWidth="6" />
        <text x="200" y="-15" fontFamily="Impact, sans-serif" fontSize="36" fill={S5_COLORS.bg} textAnchor="middle">
          ATTENTION
        </text>
        <text x="200" y="35" fontFamily="Impact, sans-serif" fontSize="46" fill={S5_COLORS.ochre} textAnchor="middle">
          SNAP!
        </text>
        
        {/* Action Lines around the target's head */}
        <g transform="translate(-120, 150)" stroke={S5_COLORS.ochre} strokeWidth="8" strokeLinecap="round">
          <line x1="-60" y1="-60" x2="-30" y2="-30" />
          <line x1="0" y1="-80" x2="0" y2="-40" />
          <line x1="60" y1="-60" x2="30" y2="-30" />
        </g>
      </g>

      {/* Foreground Comic Panel Border */}
      <rect x="40" y="440" width="1000" height="1300" fill="none" stroke={S5_COLORS.ink} strokeWidth="12" />
      <rect x="52" y="452" width="976" height="1276" fill="none" stroke={S5_COLORS.bg} strokeWidth="4" />

      {/* Global Vignette */}
      <rect x="-180" y="-180" width="1440" height="2280" fill="url(#s5_vignette)" pointerEvents="none" />
    </g>
  );
};

// ================= SCENE 6 =================
const Scene6 = ({ localFrame, fps, durationFrames, progress, t }) => {
  // Animation springs and interpolations
  const popIn = spring({ frame: localFrame, fps, config: { tension: 180, damping: 14 } });
  const bubblePop = spring({ frame: localFrame - 15, fps, config: { tension: 220, damping: 15 } });
  const calloutPop = spring({ frame: localFrame - 30, fps, config: { tension: 200, damping: 12 } });
  
  const meterFill = interpolate(progress, [0.4, 0.85], [0, 340], { extrapolateRight: 'clamp', extrapolateLeft: 'clamp' });
  const floatY = Math.sin(t * 4) * 8;
  const lampSwing = Math.sin(t * 2) * 3;

  // Colors
  const S6_SAGE = "#4D7C0F";
  const S6_OCHRE = "#CA8A04";
  const S6_INK = "#292524";
  const S6_BASE = "#F4F6EE";

  return (
    <g>
      <defs>
        {/* Halftone Pattern for Graphic Novel Feel */}
        <pattern id="s6_halftone" width="24" height="24" patternUnits="userSpaceOnUse">
          <circle cx="12" cy="12" r="3.5" fill={S6_SAGE} opacity="0.15" />
        </pattern>
        
        {/* Dramatic Warm Overhead Lamp Cone */}
        <linearGradient id="s6_lightCone" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={S6_OCHRE} stopOpacity="0.7" />
          <stop offset="100%" stopColor={S6_OCHRE} stopOpacity="0" />
        </linearGradient>

        {/* Soft Vignette */}
        <radialGradient id="s6_vignette" cx="50%" cy="50%" r="75%">
          <stop offset="40%" stopColor={S6_INK} stopOpacity="0" />
          <stop offset="100%" stopColor={S6_INK} stopOpacity="0.85" />
        </radialGradient>

        {/* Rapport Meter Gradient */}
        <linearGradient id="s6_meterGrad" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor={S6_SAGE} />
          <stop offset="100%" stopColor={S6_OCHRE} />
        </linearGradient>
      </defs>

      {/* Background Base & Halftone */}
      <rect x="-180" y="-180" width="1440" height="2280" fill={S6_BASE} />
      <rect x="-180" y="-180" width="1440" height="2280" fill="url(#s6_halftone)" />

      {/* Graphic Novel Angled Accent Ribbons */}
      <g transform={`translate(0, ${interpolate(popIn, [0, 1], [200, 0])})`}>
        <polygon points="-180,1800 1260,1400 1260,2100 -180,2100" fill={S6_SAGE} opacity="0.1" />
        <polygon points="-180,1950 1260,1650 1260,2100 -180,2100" fill={S6_INK} opacity="0.05" />
      </g>

      {/* Heroic Low-Angle Environment (Tall Cafe Table) */}
      <g transform="translate(540, 1550)">
        {/* Pedestal Base */}
        <rect x="-40" y="0" width="80" height="400" fill={S6_INK} />
        {/* Table Underside (Perspective) */}
        <polygon points="-350,0 350,0 450,80 -450,80" fill={S6_SAGE} stroke={S6_INK} strokeWidth="8" strokeLinejoin="round" />
        {/* Table Edge */}
        <polygon points="-450,80 450,80 450,110 -450,110" fill={S6_INK} />
      </g>

      {/* Characters */}
      {/* Left Character: Speaking, gesturing */}
      <g transform={`translate(280, 1580) scale(${1.6 + floatY * 0.002})`}>
        <g transform="translate(0, -180)">
          {/* Body */}
          <path d="M-50,180 L-40,40 C-40,0 40,0 40,40 L50,180 Z" fill={S6_SAGE} stroke={S6_INK} strokeWidth="6" />
          {/* Head */}
          <circle cx="0" cy="-20" r="45" fill={S6_BASE} stroke={S6_INK} strokeWidth="6" />
          {/* Face */}
          <circle cx="-15" cy="-25" r="4" fill={S6_INK} />
          <circle cx="15" cy="-25" r="4" fill={S6_INK} />
          <path d="M-15,-5 Q0,10 15,-5" fill="none" stroke={S6_INK} strokeWidth="4" strokeLinecap="round" />
          {/* Arm gesturing */}
          <path d="M40,60 Q90,80 100,30" fill="none" stroke={S6_SAGE} strokeWidth="16" strokeLinecap="round" />
        </g>
      </g>

      {/* Right Character: Listening, reacting positively */}
      <g transform={`translate(800, 1580) scale(${1.6 - floatY * 0.002})`}>
        <g transform="translate(0, -180)">
          {/* Body */}
          <path d="M-50,180 L-40,40 C-40,0 40,0 40,40 L50,180 Z" fill={S6_OCHRE} stroke={S6_INK} strokeWidth="6" />
          {/* Head */}
          <circle cx="0" cy="-20" r="45" fill={S6_BASE} stroke={S6_INK} strokeWidth="6" />
          {/* Face */}
          <circle cx="-15" cy="-25" r="4" fill={S6_INK} />
          <circle cx="15" cy="-25" r="4" fill={S6_INK} />
          <path d="M-15,-10 Q0,-5 15,-10" fill="none" stroke={S6_INK} strokeWidth="4" strokeLinecap="round" />
        </g>
      </g>

      {/* Dramatic Overhead Pendant Lamp & Cone */}
      <g transform={`translate(540, 420) rotate(${lampSwing})`}>
        {/* Wire */}
        <line x1="0" y1="-500" x2="0" y2="0" stroke={S6_INK} strokeWidth="8" />
        {/* Lamp Shade */}
        <path d="M-80,80 L80,80 L40,0 L-40,0 Z" fill={S6_INK} />
        <path d="M-80,80 L80,80 L90,95 L-90,95 Z" fill={S6_OCHRE} />
        {/* Light Cone */}
        <polygon points="-80,95 80,95 600,1200 -600,1200" fill="url(#s6_lightCone)" style={{ mixBlendMode: 'overlay' }} />
      </g>

      {/* Vignette Overlay */}
      <rect x="-180" y="-180" width="1440" height="2280" fill="url(#s6_vignette)" pointerEvents="none" />

      {/* Kinetic Comic Elements: Speech Bubble */}
      <g transform={`translate(380, 850) scale(${bubblePop})`} style={{ transformOrigin: 'bottom left' }}>
        {/* Bubble Tail */}
        <polygon points="0,120 -80,220 40,120" fill={S6_BASE} stroke={S6_INK} strokeWidth="6" strokeLinejoin="round" />
        {/* Bubble Body */}
        <rect x="-120" y="-80" width="420" height="200" rx="30" fill={S6_BASE} stroke={S6_INK} strokeWidth="8" />
        {/* Text */}
        <text x="90" y="-10" fontFamily="Impact, sans-serif" fontSize="48" fill={S6_INK} textAnchor="middle">
          "THAT MAKES SENSE,
        </text>
        {/* Highlighted Name */}
        <rect x="-20" y="10" width="220" height="60" fill={S6_OCHRE} rx="10" transform="rotate(-2)" />
        <text x="90" y="55" fontFamily="Impact, sans-serif" fontSize="56" fill={S6_BASE} textAnchor="middle" transform="rotate(-2)">
          ALEX."
        </text>
      </g>

      {/* Psychological Callout: Trust Cue */}
      <g transform={`translate(680, 780) scale(${calloutPop})`} style={{ transformOrigin: 'center' }}>
        <path d="M0,0 L-100,80 L-60,90 Z" fill={S6_SAGE} />
        <rect x="0" y="-40" width="240" height="70" fill={S6_INK} rx="8" transform="rotate(4)" />
        <text x="120" y="5" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="32" fill={S6_BASE} textAnchor="middle" transform="rotate(4)">
          TRUST CUE ACTIVATED
        </text>
      </g>

      {/* Rapport Meter (Right Side) */}
      <g transform={`translate(920, 850) scale(${popIn})`}>
        {/* Meter Background */}
        <rect x="0" y="0" width="80" height="360" fill={S6_BASE} stroke={S6_INK} strokeWidth="8" rx="40" />
        {/* Meter Fill (Animated) */}
        <g transform="translate(0, 350) scale(1, -1)">
          <rect x="10" y="10" width="60" height={meterFill} fill="url(#s6_meterGrad)" rx="30" />
        </g>
        {/* Meter Overlay Lines */}
        <line x1="0" y1="90" x2="80" y2="90" stroke={S6_INK} strokeWidth="6" opacity="0.3" />
        <line x1="0" y1="180" x2="80" y2="180" stroke={S6_INK} strokeWidth="6" opacity="0.3" />
        <line x1="0" y1="270" x2="80" y2="270" stroke={S6_INK} strokeWidth="6" opacity="0.3" />
        
        {/* Label */}
        <rect x="-40" y="-60" width="160" height="50" fill={S6_SAGE} stroke={S6_INK} strokeWidth="6" rx="10" />
        <text x="40" y="-25" fontFamily="Impact, sans-serif" fontSize="32" fill={S6_BASE} textAnchor="middle">
          RAPPORT
        </text>
      </g>

    </g>
  );
};

// ================= SCENE 7 =================
const Scene7 = ({ localFrame, fps, durationFrames, progress, t }) => {
  // Ensure safe numeric values to prevent NaN errors
  const safeT = Number.isFinite(t) ? t : 0;
  const safeProgress = Number.isFinite(progress) ? progress : 0;

  // Helper for spring animations
  const s7_spring = (p, delay = 0, tension = 10) => {
    const adjustedP = Math.max(0, Math.min(1, (p - delay) / (1 - delay)));
    return 1 - Math.exp(-tension * adjustedP) * Math.cos(tension * adjustedP);
  };

  // Animation values
  const s7_bubblePop = s7_spring(safeProgress, 0.15, 12);
  const s7_calloutPop = s7_spring(safeProgress, 0.35, 10);
  const s7_stampPop = s7_spring(safeProgress, 0.6, 15);
  const s7_lightPulse = 0.85 + Math.sin(safeT * 5) * 0.15;
  const s7_waveAnim = (safeT * 10) % 20;

  // Colors
  const C_SAGE = "#F4F6EE";
  const C_OLIVE = "#4D7C0F";
  const C_OCHRE = "#CA8A04";
  const C_INK = "#292524";
  const C_SKIN = "#FDBA74";

  return (
    <g id="Scene7_SweetestSound">
      <defs>
        {/* Halftone Pattern */}
        <pattern id="s7_halftone" x="0" y="0" width="8" height="8" patternUnits="userSpaceOnUse">
          <circle cx="4" cy="4" r="2.5" fill={C_INK} opacity="0.1" />
        </pattern>

        {/* Light Cone Gradient */}
        <linearGradient id="s7_lightGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={C_OCHRE} stopOpacity="0.6" />
          <stop offset="100%" stopColor={C_OCHRE} stopOpacity="0.0" />
        </linearGradient>

        {/* Glow Filter */}
        <filter id="s7_glow" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="15" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
      </defs>

      {/* Overscan Background */}
      <rect x="-180" y="-180" width="1440" height="2280" fill={C_SAGE} />
      <rect x="-180" y="-180" width="1440" height="2280" fill="url(#s7_halftone)" />

      {/* Graphic Novel Angled Ribbon */}
      <polygon 
        points="-180,1200 1260,800 1260,2100 -180,2100" 
        fill={C_OLIVE} 
        opacity="0.15" 
      />
      <polygon 
        points="-180,1000 1260,600 1260,650 -180,1050" 
        fill={C_INK} 
      />

      {/* Environment: Low Angle Desk */}
      <path 
        d="M -100 1650 L 1180 1550 L 1180 1920 L -100 1920 Z" 
        fill={C_OLIVE} 
        stroke={C_INK}
        strokeWidth="8"
      />
      <path 
        d="M -100 1650 L 1180 1550 L 1180 1580 L -100 1680 Z" 
        fill={C_SAGE} 
        stroke={C_INK}
        strokeWidth="6"
      />

      {/* Pendant Lamp (Hanging from top, mostly in focal area) */}
      <g transform="translate(540, 350)">
        <line x1="0" y1="-350" x2="0" y2="50" stroke={C_INK} strokeWidth="6" />
        <path d="M -60 50 L 60 50 L 80 120 L -80 120 Z" fill={C_INK} />
        <path d="M -40 120 L 40 120 L 50 140 L -50 140 Z" fill={C_OCHRE} />
        
        {/* Dramatic Light Cone */}
        <polygon 
          points="-40,140 40,140 450,1300 -450,1300" 
          fill="url(#s7_lightGrad)" 
          opacity={s7_lightPulse}
          style={{ mixBlendMode: "hard-light" }}
        />
      </g>

      {/* Characters */}
      {/* Left Character: Speaker */}
      <g transform="translate(280, 1600) scale(1.6)">
        <circle cx="0" cy="-80" r="35" fill={C_SKIN} stroke={C_INK} strokeWidth="4" />
        <path d="M -40 -40 L 40 -40 L 50 60 L -50 60 Z" fill={C_INK} stroke={C_INK} strokeWidth="4" strokeLinejoin="round" />
        <circle cx="-12" cy="-85" r="4" fill={C_INK} />
        <circle cx="12" cy="-85" r="4" fill={C_INK} />
        <path d="M -10 -70 Q 0 -60 10 -70" fill="none" stroke={C_INK} strokeWidth="3" />
      </g>

      {/* Right Character: Listener (Glowing/Reacting) */}
      <g transform="translate(800, 1580) scale(1.6)">
        <circle cx="0" cy="-80" r="35" fill={C_SKIN} stroke={C_INK} strokeWidth="4" />
        <path d="M -35 -40 L 35 -40 L 40 60 L -40 60 Z" fill={C_OLIVE} stroke={C_INK} strokeWidth="4" strokeLinejoin="round" />
        <circle cx="-12" cy="-85" r="4" fill={C_INK} />
        <circle cx="12" cy="-85" r="4" fill={C_INK} />
        <path d="M -15 -70 Q 0 -50 15 -70" fill="none" stroke={C_INK} strokeWidth="3" />
        
        {/* Sound Waves hitting ear */}
        <g transform="translate(-60, -80)" opacity={Math.max(0, s7_calloutPop)}>
          {[0, 1, 2].map((i) => (
            <path 
              key={i}
              d={`M ${-i * 15} ${-20 + i * 5} Q ${20 - i * 10} 0 ${-i * 15} ${20 - i * 5}`}
              fill="none"
              stroke={C_OCHRE}
              strokeWidth="4"
              strokeLinecap="round"
              opacity={Math.max(0, Math.min(1, 1 - (s7_waveAnim + i * 5) / 20))}
              transform={`translate(${s7_waveAnim + i * 5}, 0)`}
            />
          ))}
        </g>
      </g>

      {/* UI: Speech Bubble (Graphic Novel Style) */}
      <g transform={`translate(280, 850) scale(${Math.max(0, s7_bubblePop)})`}>
        <path 
          d="M -150 -60 L 150 -60 L 150 60 L 40 60 L 0 120 L -20 60 L -150 60 Z" 
          fill={C_SAGE} 
          stroke={C_INK} 
          strokeWidth="6" 
          strokeLinejoin="round"
        />
        <text 
          x="0" 
          y="-10" 
          fontFamily="Impact, sans-serif" 
          fontSize="36" 
          fill={C_INK} 
          textAnchor="middle"
        >
          "EXACTLY RIGHT,
        </text>
        <text 
          x="0" 
          y="35" 
          fontFamily="Impact, sans-serif" 
          fontSize="42" 
          fill={C_OLIVE} 
          textAnchor="middle"
        >
          DAVID."
        </text>
      </g>

      {/* UI: Psychological Callout */}
      <g transform={`translate(880, 920) scale(${Math.max(0, s7_calloutPop)})`}>
        <rect 
          x="-140" 
          y="-40" 
          width="280" 
          height="80" 
          rx="10" 
          fill={C_INK} 
          transform="rotate(-5)"
        />
        <text 
          x="0" 
          y="10" 
          fontFamily="Arial, sans-serif" 
          fontWeight="900" 
          fontSize="28" 
          fill={C_OCHRE} 
          textAnchor="middle"
          transform="rotate(-5)"
          letterSpacing="2"
        >
          DOPAMINE HIT
        </text>
        {/* Callout Arrow */}
        <path 
          d="M -50 40 Q -80 120 -100 160 L -120 140 L -110 190 L -60 180 L -80 160 Q -60 120 -30 45" 
          fill={C_INK} 
        />
      </g>

      {/* UI: "USE WISELY" Graphic Stamp */}
      <g transform={`translate(540, 1350) scale(${Math.max(0, s7_stampPop)}) rotate(${Math.sin(safeT * 3) * 2 - 10})`}>
        <rect 
          x="-180" 
          y="-50" 
          width="360" 
          height="100" 
          fill={C_OCHRE} 
          stroke={C_INK} 
          strokeWidth="8" 
          rx="8"
          filter="url(#s7_glow)"
        />
        <rect 
          x="-170" 
          y="-40" 
          width="340" 
          height="80" 
          fill="none" 
          stroke={C_INK} 
          strokeWidth="3" 
          strokeDasharray="10 5"
          rx="4"
        />
        <text 
          x="0" 
          y="18" 
          fontFamily="Impact, sans-serif" 
          fontSize="52" 
          fill={C_INK} 
          textAnchor="middle"
          letterSpacing="4"
        >
          USE WISELY
        </text>
      </g>
    </g>
  );
};

export const SCENE_RENDERERS = [Scene0, Scene1, Scene2, Scene3, Scene4, Scene5, Scene6, Scene7];
