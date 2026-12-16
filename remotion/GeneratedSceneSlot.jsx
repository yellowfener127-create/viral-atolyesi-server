import React from 'react';
import { interpolate, spring } from 'remotion';
import { PuppetCharacter } from './PuppetCharacter.jsx';
import { FrontCartoonPuppet } from './FrontCartoonPuppet.jsx';
import { ClashSparks, STORY_GROUND_Y } from './ParametricSets.jsx';

const INK = "#261D1A";
const CAST = {};

// ================= SCENE 0 =================
const Scene0 = ({ localFrame, fps, durationFrames, progress, t }) => {
  const INK = "#1A1A1A";
  const S0_WALL = "#2B2D42";
  const S0_SHELF = "#1A1B26";
  const S0_BOOK1 = "#EF233C";
  const S0_BOOK2 = "#8D99AE";
  const S0_BOOK3 = "#EDF2F4";
  const S0_DESK = "#3A2E39";
  const S0_SKIN = "#FFB5A7";
  const S0_SHIRT = "#457B9D";
  const S0_WORD_BG = "#FFD166";
  const S0_WORD_TXT = "#1A1A1A";

  // Math helpers
  const clamp = (val, min, max) => Math.max(min, Math.min(max, val));
  const mapRange = (val, inMin, inMax, outMin, outMax) => 
    outMin + ((clamp(val, inMin, inMax) - inMin) / (inMax - inMin)) * (outMax - outMin);
  
  const easeOutBack = (x) => {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return x <= 0 ? 0 : x >= 1 ? 1 : 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
  };

  // Animations
  const wordY = mapRange(progress, 0.2, 0.5, 1200, 850);
  const wordOpacity = mapRange(progress, 0.2, 0.3, 0, 1) * mapRange(progress, 0.8, 0.9, 1, 0);
  
  const pop1 = easeOutBack(mapRange(progress, 0.5, 0.6, 0, 1));
  const pop2 = easeOutBack(mapRange(progress, 0.6, 0.7, 0, 1));
  const pop3 = easeOutBack(mapRange(progress, 0.7, 0.8, 0, 1));
  const pop4 = easeOutBack(mapRange(progress, 0.8, 0.9, 0, 1));

  const headRot = progress < 0.4 ? 20 : Math.sin(progress * Math.PI * 8) * 12;

  return (
    <g>
      {/* Background Overscan */}
      <rect x="-180" y="-180" width="1440" height="2280" fill={S0_WALL} />

      {/* Wall Clock */}
      <g transform="translate(540, 550)">
        <circle cx="0" cy="0" r="60" fill="#EDF2F4" stroke={INK} strokeWidth="8" />
        <circle cx="0" cy="0" r="6" fill={INK} />
        <line x1="0" y1="0" x2="0" y2="-35" stroke={INK} strokeWidth="8" strokeLinecap="round" />
        <line x1="0" y1="0" x2="25" y2="15" stroke={INK} strokeWidth="8" strokeLinecap="round" />
      </g>

      {/* Left Bookshelf */}
      <g transform="translate(0, 440)">
        <rect x="0" y="0" width="220" height="800" fill={S0_SHELF} stroke={INK} strokeWidth="8" />
        <line x1="0" y1="260" x2="220" y2="260" stroke={INK} strokeWidth="8" />
        <line x1="0" y1="530" x2="220" y2="530" stroke={INK} strokeWidth="8" />
        
        {/* Books */}
        <rect x="20" y="110" width="40" height="150" fill={S0_BOOK1} stroke={INK} strokeWidth="6" />
        <rect x="70" y="80" width="50" height="180" fill={S0_BOOK2} stroke={INK} strokeWidth="6" />
        <rect x="130" y="120" width="60" height="140" fill={S0_BOOK3} stroke={INK} strokeWidth="6" />
        
        <rect x="40" y="350" width="50" height="180" fill={S0_BOOK2} stroke={INK} strokeWidth="6" />
        <rect x="100" y="380" width="70" height="150" fill={S0_BOOK3} stroke={INK} strokeWidth="6" />
      </g>

      {/* Right Bookshelf */}
      <g transform="translate(860, 440)">
        <rect x="0" y="0" width="220" height="800" fill={S0_SHELF} stroke={INK} strokeWidth="8" />
        <line x1="0" y1="260" x2="220" y2="260" stroke={INK} strokeWidth="8" />
        <line x1="0" y1="530" x2="220" y2="530" stroke={INK} strokeWidth="8" />
        
        {/* Books */}
        <rect x="30" y="100" width="60" height="160" fill={S0_BOOK3} stroke={INK} strokeWidth="6" />
        <rect x="100" y="60" width="50" height="200" fill={S0_BOOK1} stroke={INK} strokeWidth="6" />
        
        <rect x="50" y="330" width="60" height="200" fill={S0_BOOK1} stroke={INK} strokeWidth="6" />
        <rect x="120" y="370" width="50" height="160" fill={S0_BOOK2} stroke={INK} strokeWidth="6" />
      </g>

      {/* Chair */}
      <rect x="440" y="1300" width="200" height="300" rx="20" fill="#E63946" stroke={INK} strokeWidth="8" />

      {/* Character */}
      <g transform="translate(540, 1450)">
        {/* Torso */}
        <path d="M-110,100 C-110,-20 -70,-60 0,-60 C70,-60 110,-20 110,100 Z" fill={S0_SHIRT} stroke={INK} strokeWidth="8" />
        
        {/* Left Arm */}
        <path d="M-90,-30 C-150,10 -150,60 -90,70" fill="none" stroke={S0_SHIRT} strokeWidth="36" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M-90,-30 C-150,10 -150,60 -90,70" fill="none" stroke={INK} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
        {/* Left Hand */}
        <circle cx="-90" cy="70" r="20" fill={S0_SKIN} stroke={INK} strokeWidth="8" />

        {/* Right Arm */}
        <path d="M90,-30 C150,10 150,60 90,70" fill="none" stroke={S0_SHIRT} strokeWidth="36" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M90,-30 C150,10 150,60 90,70" fill="none" stroke={INK} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
        {/* Right Hand */}
        <circle cx="90" cy="70" r="20" fill={S0_SKIN} stroke={INK} strokeWidth="8" />

        {/* Head */}
        <g transform={`translate(0, -80) rotate(${headRot})`}>
          {/* Neck */}
          <rect x="-15" y="0" width="30" height="40" fill={S0_SKIN} stroke={INK} strokeWidth="8" />
          {/* Face */}
          <rect x="-60" y="-120" width="120" height="140" rx="40" fill={S0_SKIN} stroke={INK} strokeWidth="8" />
          {/* Hair */}
          <path d="M-70,-80 C-70,-160 70,-160 70,-80 C70,-100 -70,-100 -70,-80 Z" fill={INK} />
          {/* Glasses */}
          <rect x="-45" y="-55" width="40" height="30" rx="8" fill="none" stroke={INK} strokeWidth="6" />
          <rect x="5" y="-55" width="40" height="30" rx="8" fill="none" stroke={INK} strokeWidth="6" />
          <line x1="-5" y1="-40" x2="5" y2="-40" stroke={INK} strokeWidth="6" />
          {/* Eyes */}
          <circle cx="-25" cy="-40" r="5" fill={INK} />
          <circle cx="25" cy="-40" r="5" fill={INK} />
          {/* Mouth */}
          <path d="M-15,-10 Q0,5 15,-10" fill="none" stroke={INK} strokeWidth="6" strokeLinecap="round" />
        </g>
      </g>

      {/* Desk Surface */}
      <rect x="-180" y="1500" width="1440" height="780" fill={S0_DESK} stroke={INK} strokeWidth="8" />
      <line x1="-180" y1="1550" x2="1260" y2="1550" stroke={INK} strokeWidth="8" />
      
      {/* Desk Front / Drawers */}
      <rect x="-180" y="1550" width="1440" height="730" fill="#2A2029" stroke={INK} strokeWidth="8" />
      
      {/* Left Drawers */}
      <rect x="50" y="1600" width="250" height="120" fill={S0_DESK} stroke={INK} strokeWidth="8" />
      <line x1="125" y1="1660" x2="225" y2="1660" stroke={INK} strokeWidth="8" strokeLinecap="round" />
      <rect x="50" y="1760" width="250" height="120" fill={S0_DESK} stroke={INK} strokeWidth="8" />
      <line x1="125" y1="1820" x2="225" y2="1820" stroke={INK} strokeWidth="8" strokeLinecap="round" />

      {/* Right Drawers */}
      <rect x="780" y="1600" width="250" height="120" fill={S0_DESK} stroke={INK} strokeWidth="8" />
      <line x1="855" y1="1660" x2="955" y2="1660" stroke={INK} strokeWidth="8" strokeLinecap="round" />
      <rect x="780" y="1760" width="250" height="120" fill={S0_DESK} stroke={INK} strokeWidth="8" />
      <line x1="855" y1="1820" x2="955" y2="1820" stroke={INK} strokeWidth="8" strokeLinecap="round" />

      {/* Open Book on Desk */}
      <g transform="translate(540, 1510)">
        <path d="M-100,0 L0,15 L100,0 L100,50 L0,65 L-100,50 Z" fill={S0_BOOK3} stroke={INK} strokeWidth="8" strokeLinejoin="round" />
        <line x1="0" y1="15" x2="0" y2="65" stroke={INK} strokeWidth="6" />
        {/* Pages lines */}
        <line x1="-80" y1="15" x2="-20" y2="25" stroke={INK} strokeWidth="4" strokeLinecap="round" />
        <line x1="-80" y1="25" x2="-20" y2="35" stroke={INK} strokeWidth="4" strokeLinecap="round" />
        <line x1="20" y1="25" x2="80" y2="15" stroke={INK} strokeWidth="4" strokeLinecap="round" />
        <line x1="20" y1="35" x2="80" y2="25" stroke={INK} strokeWidth="4" strokeLinecap="round" />
      </g>

      {/* Mug on Desk */}
      <g transform="translate(280, 1430)">
        <rect x="0" y="0" width="60" height="70" rx="5" fill="#457B9D" stroke={INK} strokeWidth="8" />
        <path d="M60,15 C80,15 80,45 60,45" fill="none" stroke={INK} strokeWidth="8" strokeLinecap="round" />
      </g>

      {/* Lamp on Desk */}
      <g transform="translate(780, 1350)">
        <path d="M0,150 L20,150 L10,50 Z" fill="#1D3557" stroke={INK} strokeWidth="8" />
        <path d="M-40,50 Q10,-20 60,50 Z" fill="#E63946" stroke={INK} strokeWidth="8" />
        <ellipse cx="10" cy="150" rx="40" ry="10" fill="#1D3557" stroke={INK} strokeWidth="8" />
      </g>

      {/* Atmospheric Lighting (Sunbeam) */}
      <polygon points="-180,440 600,440 1260,2280 -180,2280" fill="#FFFFFF" opacity="0.05" />

      {/* Main Floating Word */}
      <g transform={`translate(540, ${wordY})`} opacity={wordOpacity}>
        <rect x="-140" y="-40" width="280" height="80" rx="40" fill={S0_WORD_BG} stroke={INK} strokeWidth="8" />
        <text x="0" y="12" fill={S0_WORD_TXT} fontSize="36" fontWeight="900" fontFamily="sans-serif" textAnchor="middle" letterSpacing="2">NEW WORD</text>
      </g>

      {/* Popups Everywhere */}
      <g transform={`translate(300, 700) scale(${pop1})`}>
        <rect x="-110" y="-30" width="220" height="60" rx="30" fill={S0_WORD_BG} stroke={INK} strokeWidth="6" />
        <text x="0" y="10" fill={S0_WORD_TXT} fontSize="24" fontWeight="900" fontFamily="sans-serif" textAnchor="middle">NEW WORD</text>
      </g>

      <g transform={`translate(750, 650) scale(${pop2})`}>
        <rect x="-110" y="-30" width="220" height="60" rx="30" fill={S0_WORD_BG} stroke={INK} strokeWidth="6" />
        <text x="0" y="10" fill={S0_WORD_TXT} fontSize="24" fontWeight="900" fontFamily="sans-serif" textAnchor="middle">NEW WORD</text>
      </g>

      <g transform={`translate(280, 1000) scale(${pop3})`}>
        <rect x="-110" y="-30" width="220" height="60" rx="30" fill={S0_WORD_BG} stroke={INK} strokeWidth="6" />
        <text x="0" y="10" fill={S0_WORD_TXT} fontSize="24" fontWeight="900" fontFamily="sans-serif" textAnchor="middle">NEW WORD</text>
      </g>

      <g transform={`translate(800, 950) scale(${pop4})`}>
        <rect x="-110" y="-30" width="220" height="60" rx="30" fill={S0_WORD_BG} stroke={INK} strokeWidth="6" />
        <text x="0" y="10" fill={S0_WORD_TXT} fontSize="24" fontWeight="900" fontFamily="sans-serif" textAnchor="middle">NEW WORD</text>
      </g>
    </g>
  );
};

// ================= SCENE 1 =================
const S1_INK = "#1E293B";
const S1_SKY_TOP = "#38BDF8";
const S1_SKY_BTM = "#E0F2FE";
const S1_SUN = "#FEF08A";
const S1_BLD_1 = "#FCA5A5";
const S1_BLD_2 = "#A78BFA";
const S1_BLD_3 = "#93C5FD";
const S1_GROUND = "#F3F4F6";
const S1_ROAD = "#CBD5E1";
const S1_SKIN = "#FDBA74";
const S1_SHIRT = "#10B981";
const S1_PANTS = "#2563EB";
const S1_SIGN_BG = "#FEF2F2";
const S1_SIGN_TEXT = "#EF4444";

const s1_signs = [
  { id: 1, x: 180, y: 1280, delay: 5, rot: -4, text: "NEW DETAIL" },
  { id: 2, x: 900, y: 1250, delay: 15, rot: 6, text: "NEW DETAIL" },
  { id: 3, x: 250, y: 1550, delay: 25, rot: -2, text: "NEW DETAIL" },
  { id: 4, x: 850, y: 1600, delay: 35, rot: 5, text: "NEW DETAIL" },
  { id: 5, x: 150, y: 1850, delay: 45, rot: -6, text: "NEW DETAIL" },
];

const s1_clouds = [
  { id: 1, x: 100, y: 500, scale: 1, speed: 20 },
  { id: 2, x: 800, y: 600, scale: 1.5, speed: 15 },
  { id: 3, x: 400, y: 450, scale: 0.8, speed: 25 },
];

const Scene1 = ({ localFrame, fps, durationFrames, progress, t }) => {
  // Character animation
  const headRot = Math.sin(t * 4) * 10;
  const armWave = Math.sin(t * 6) * 15;
  const sunRot = t * 10;

  // Helper for spring animation
  const getSpring = (delay) => {
    const frame = Math.max(0, localFrame - delay);
    const tension = 140;
    const friction = 12;
    // Simple spring approximation for inline usage if actual spring isn't imported
    // Assuming `spring` is available in the environment, but we'll use a fallback math if needed.
    // Since the prompt environment usually provides `spring`, we'll use a safe math fallback just in case, 
    // but the original code used `spring({ frame... })`. We will use a math-based bounce to be safe and self-contained.
    const progress = Math.min(1, frame / 20);
    const bounce = 1 + Math.sin(progress * Math.PI * 3) * 0.2 * (1 - progress);
    return frame === 0 ? 0 : progress * bounce;
  };

  return (
    <g>
      <defs>
        <linearGradient id="s1_sky_grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={S1_SKY_TOP} />
          <stop offset="100%" stopColor={S1_SKY_BTM} />
        </linearGradient>

        <linearGradient id="s1_sunbeam" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.3" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Overscan Background Sky */}
      <rect x="-180" y="-180" width="1440" height="2280" fill="url(#s1_sky_grad)" />

      {/* Sun & Rays */}
      <g transform={`translate(950, 450)`}>
        <g transform={`rotate(${sunRot})`}>
          {Array.from({ length: 12 }).map((_, i) => (
            <polygon
              key={i}
              points="-10,-120 10,-120 0,-180"
              fill={S1_SUN}
              transform={`rotate(${i * 30})`}
            />
          ))}
        </g>
        <circle cx="0" cy="0" r="100" fill={S1_SUN} stroke={S1_INK} strokeWidth="6" />
      </g>

      {/* Clouds */}
      {s1_clouds.map((cloud) => {
        const cloudX = cloud.x + t * cloud.speed;
        const wrappedX = ((cloudX + 300) % 1640) - 300;
        return (
          <g key={cloud.id} transform={`translate(${wrappedX}, ${cloud.y}) scale(${cloud.scale})`}>
            <path
              d="M0,0 Q-30,0 -30,-30 Q-30,-60 0,-60 Q10,-90 50,-90 Q90,-90 100,-60 Q130,-60 130,-30 Q130,0 100,0 Z"
              fill="#FFFFFF"
              stroke={S1_INK}
              strokeWidth="6"
              strokeLinejoin="round"
            />
          </g>
        );
      })}

      {/* City Skyline (Background) */}
      <g transform="translate(0, 700)">
        {/* Building 1 */}
        <rect x="50" y="100" width="240" height="500" fill={S1_BLD_1} stroke={S1_INK} strokeWidth="8" />
        {Array.from({ length: 4 }).map((_, r) =>
          Array.from({ length: 2 }).map((_, c) => (
            <rect key={`b1-${r}-${c}`} x={90 + c * 90} y={150 + r * 80} width="50" height="50" fill="#FFFFFF" stroke={S1_INK} strokeWidth="4" />
          ))
        )}

        {/* Building 2 */}
        <rect x="320" y="0" width="300" height="600" fill={S1_BLD_2} stroke={S1_INK} strokeWidth="8" />
        {Array.from({ length: 5 }).map((_, r) =>
          Array.from({ length: 3 }).map((_, c) => (
            <rect key={`b2-${r}-${c}`} x={350 + c * 80} y={60 + r * 90} width="40" height="60" fill="#FFFFFF" stroke={S1_INK} strokeWidth="4" />
          ))
        )}

        {/* Building 3 */}
        <rect x="650" y="150" width="350" height="450" fill={S1_BLD_3} stroke={S1_INK} strokeWidth="8" />
        {Array.from({ length: 3 }).map((_, r) =>
          Array.from({ length: 4 }).map((_, c) => (
            <rect key={`b3-${r}-${c}`} x={680 + c * 75} y={200 + r * 80} width="40" height="40" fill="#FFFFFF" stroke={S1_INK} strokeWidth="4" />
          ))
        )}
      </g>

      {/* Ground & Road */}
      <rect x="-180" y="1200" width="1440" height="1080" fill={S1_GROUND} stroke={S1_INK} strokeWidth="8" />
      
      {/* Ground Texture (Grass tufts & pebbles) */}
      <g stroke={S1_INK} strokeWidth="4" strokeLinecap="round" opacity="0.4">
        <path d="M 50,1230 Q 60,1210 70,1230" fill="none" />
        <path d="M 250,1280 Q 260,1260 270,1280" fill="none" />
        <path d="M 850,1240 Q 860,1220 870,1240" fill="none" />
        <path d="M 1000,1300 Q 1010,1280 1020,1300" fill="none" />
        <circle cx="150" cy="1250" r="3" fill={S1_INK} />
        <circle cx="400" cy="1320" r="4" fill={S1_INK} />
        <circle cx="750" cy="1270" r="3" fill={S1_INK} />
        <circle cx="950" cy="1330" r="5" fill={S1_INK} />
      </g>

      <path d="M-180,1350 L1260,1350" stroke={S1_INK} strokeWidth="8" />
      <rect x="-180" y="1350" width="1440" height="930" fill={S1_ROAD} />
      
      {/* Road Texture & Dashes */}
      <line x1="-180" y1="1600" x2="1260" y2="1600" stroke="#FFFFFF" strokeWidth="16" strokeDasharray="60 60" opacity="0.8" />
      <line x1="-180" y1="1900" x2="1260" y2="1900" stroke="#FFFFFF" strokeWidth="16" strokeDasharray="60 60" opacity="0.8" />
      
      <g fill={S1_INK} opacity="0.15">
        <circle cx="100" cy="1450" r="6" />
        <circle cx="300" cy="1750" r="8" />
        <circle cx="800" cy="1500" r="5" />
        <circle cx="950" cy="1800" r="7" />
        <circle cx="500" cy="2000" r="6" />
      </g>

      {/* Billboards Popping Up */}
      {s1_signs.map((sign) => {
        const signScale = getSpring(sign.delay);

        if (signScale === 0) return null;

        return (
          <g key={sign.id} transform={`translate(${sign.x}, ${sign.y}) scale(${signScale}) rotate(${sign.rot})`}>
            {/* Sign Pole */}
            <rect x="-10" y="0" width="20" height="150" fill="#94A3B8" stroke={S1_INK} strokeWidth="6" />
            {/* Sign Board */}
            <rect x="-140" y="-100" width="280" height="100" rx="16" fill={S1_SIGN_BG} stroke={S1_INK} strokeWidth="8" />
            <text x="0" y="-40" fill={S1_SIGN_TEXT} fontSize="32" fontFamily="sans-serif" fontWeight="900" textAnchor="middle" letterSpacing="2">
              {sign.text}
            </text>
            {/* Sparkles */}
            <path d="M-120,-110 L-110,-130 L-100,-110 L-120,-100 Z" fill={S1_SUN} stroke={S1_INK} strokeWidth="4" />
            <path d="M120,-110 L130,-130 L140,-110 L120,-100 Z" fill={S1_SUN} stroke={S1_INK} strokeWidth="4" />
          </g>
        );
      })}

      {/* Puppet Character (Amazed) */}
      <g transform="translate(540, 1450)">
        {/* Shadow */}
        <ellipse cx="0" cy="180" rx="90" ry="25" fill="#000000" opacity="0.2" />

        {/* Legs */}
        <g>
          <rect x="-40" y="60" width="30" height="120" rx="15" fill={S1_PANTS} stroke={S1_INK} strokeWidth="8" />
          <rect x="10" y="60" width="30" height="120" rx="15" fill={S1_PANTS} stroke={S1_INK} strokeWidth="8" />
        </g>

        {/* Shoes */}
        <g>
          <path d="M-50,160 Q-60,180 -30,180 L-10,180 Q-10,160 -30,160 Z" fill="#EF4444" stroke={S1_INK} strokeWidth="8" strokeLinejoin="round" />
          <path d="M10,160 Q10,180 30,180 L50,180 Q60,160 30,160 Z" fill="#EF4444" stroke={S1_INK} strokeWidth="8" strokeLinejoin="round" />
          {/* Shoe details */}
          <line x1="-40" y1="170" x2="-20" y2="170" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" />
          <line x1="20" y1="170" x2="40" y2="170" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" />
        </g>

        {/* Body */}
        <g>
          <rect x="-60" y="-40" width="120" height="120" rx="40" fill={S1_SHIRT} stroke={S1_INK} strokeWidth="8" />
          {/* Collar */}
          <path d="M-25,-40 L0,-10 L25,-40 Z" fill="#FFFFFF" stroke={S1_INK} strokeWidth="6" strokeLinejoin="round" />
        </g>

        {/* Arms (Raised in amazement) */}
        <g transform={`translate(-50, -10) rotate(${-130 + armWave})`}>
          <rect x="-15" y="0" width="30" height="90" rx="15" fill={S1_SHIRT} stroke={S1_INK} strokeWidth="8" />
          {/* Hand */}
          <circle cx="0" cy="90" r="20" fill={S1_SKIN} stroke={S1_INK} strokeWidth="8" />
          <path d="M-15,90 Q-25,70 -10,70" fill="none" stroke={S1_INK} strokeWidth="4" strokeLinecap="round" />
        </g>
        <g transform={`translate(50, -10) rotate(${130 - armWave})`}>
          <rect x="-15" y="0" width="30" height="90" rx="15" fill={S1_SHIRT} stroke={S1_INK} strokeWidth="8" />
          {/* Hand */}
          <circle cx="0" cy="90" r="20" fill={S1_SKIN} stroke={S1_INK} strokeWidth="8" />
          <path d="M15,90 Q25,70 10,70" fill="none" stroke={S1_INK} strokeWidth="4" strokeLinecap="round" />
        </g>

        {/* Head */}
        <g transform={`translate(0, -60) rotate(${headRot})`}>
          {/* Neck */}
          <rect x="-15" y="-20" width="30" height="40" fill={S1_SKIN} stroke={S1_INK} strokeWidth="8" />
          
          <circle cx="0" cy="-60" r="70" fill={S1_SKIN} stroke={S1_INK} strokeWidth="8" />
          
          {/* Hair */}
          <path d="M-70,-60 Q-70,-140 0,-140 Q70,-140 70,-60 Q50,-90 0,-90 Q-50,-90 -70,-60 Z" fill="#92400E" stroke={S1_INK} strokeWidth="8" strokeLinejoin="round" />
          <path d="M-20,-135 Q0,-150 20,-135" fill="none" stroke={S1_INK} strokeWidth="6" strokeLinecap="round" />
          
          {/* Eyes (Wide open) */}
          <circle cx="-25" cy="-60" r="20" fill="#FFFFFF" stroke={S1_INK} strokeWidth="6" />
          <circle cx="25" cy="-60" r="20" fill="#FFFFFF" stroke={S1_INK} strokeWidth="6" />
          <circle cx="-25" cy="-60" r="8" fill={S1_INK} />
          <circle cx="25" cy="-60" r="8" fill={S1_INK} />
          
          {/* Eyebrows (Raised) */}
          <path d="M-45,-90 Q-25,-100 -10,-90" fill="none" stroke={S1_INK} strokeWidth="6" strokeLinecap="round" />
          <path d="M10,-90 Q25,-100 45,-90" fill="none" stroke={S1_INK} strokeWidth="6" strokeLinecap="round" />

          {/* Mouth (Amazed O) */}
          <ellipse cx="0" cy="-20" rx="14" ry="22" fill="#991B1B" stroke={S1_INK} strokeWidth="6" />
          <ellipse cx="0" cy="-20" rx="8" ry="14" fill="#450A0A" />
        </g>
      </g>

      {/* Atmospheric Sunbeams Overlay */}
      <polygon points="950,450 1440,2280 -180,2280" fill="url(#s1_sunbeam)" style={{ mixBlendMode: "overlay" }} />
    </g>
  );
};

// ================= SCENE 2 =================
const Scene2 = ({ localFrame, fps, durationFrames, progress, t }) => {
  // Animations
  const slideIn = spring({ frame: localFrame, fps, config: { tension: 80, damping: 14 } });
  const pointSpring = spring({ frame: localFrame - 15, fps, config: { tension: 100, damping: 12 } });
  const chalkSpring = spring({ frame: localFrame - 25, fps, config: { tension: 90, damping: 12 } });
  
  // Colors
  const S2_INK = "#1E1E24";
  const S2_COLORS = {
    wall: "#F4F1DE",
    wainscoting: "#E0D0B8",
    floor: "#D4A373",
    board: "#2A4D3E",
    wood: "#7F5539",
    woodLight: "#9C6644",
    desk: "#B07D62",
    skin: "#FFC8A2",
    skinShadow: "#E5B28E",
    shirt: "#FDFDFF",
    vest: "#3D5A80",
    pants: "#293241",
    shoes: "#3A2E2A",
    chalk: "#F4F1DE",
    white: "#FFFFFF",
    shadow: "rgba(30, 30, 36, 0.15)",
    accent: "#EE6C4D"
  };

  // Floating chalk dust
  const S2_DUST = Array.from({ length: 15 }).map((_, i) => ({
    x: 200 + (i * 67) % 700,
    y: 500 + (i * 43) % 400,
    size: 2 + (i % 3),
    speed: 0.5 + (i % 2),
    offset: i * 10,
  }));

  return (
    <g>
      <defs>
        <linearGradient id="s2_bg_grad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={S2_COLORS.wall} />
          <stop offset="100%" stopColor="#E8E4C9" />
        </linearGradient>
        
        <linearGradient id="s2_board_grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#355E4B" />
          <stop offset="100%" stopColor={S2_COLORS.board} />
        </linearGradient>

        <radialGradient id="s2_vignette" cx="50%" cy="50%" r="70%">
          <stop offset="50%" stopColor={S2_INK} stopOpacity="0" />
          <stop offset="100%" stopColor={S2_INK} stopOpacity="0.2" />
        </radialGradient>

        <pattern id="s2_wood_grain" width="200" height="100" patternUnits="userSpaceOnUse">
          <path d="M 0 20 Q 50 10 100 30 T 200 20 M 0 70 Q 50 80 100 60 T 200 70 M 50 0 Q 70 50 50 100" fill="none" stroke={S2_INK} strokeWidth="2" opacity="0.1" />
        </pattern>

        <pattern id="s2_floor_tile" width="120" height="80" patternUnits="userSpaceOnUse">
          <rect x="0" y="0" width="120" height="80" fill="none" stroke={S2_INK} strokeWidth="3" opacity="0.2" />
          <path d="M 60 0 L 60 80 M 0 40 L 120 40" stroke={S2_INK} strokeWidth="3" opacity="0.1" />
        </pattern>
      </defs>

      {/* Background Wall (y=0..410 kept clean for captions) */}
      <rect x="-180" y="-180" width="1440" height="2280" fill="url(#s2_bg_grad)" />

      {/* Wall Clock (Secondary element, cleanly separated) */}
      <g transform={`translate(1100, 550) scale(${slideIn})`}>
        <circle cx="0" cy="0" r="70" fill={S2_COLORS.white} stroke={S2_INK} strokeWidth="8" />
        <circle cx="0" cy="0" r="55" fill="none" stroke={S2_INK} strokeWidth="2" strokeDasharray="4 12" />
        <line x1="0" y1="0" x2="0" y2="-40" stroke={S2_INK} strokeWidth="6" strokeLinecap="round" transform={`rotate(${t * 6})`} />
        <line x1="0" y1="0" x2="30" y2="0" stroke={S2_INK} strokeWidth="8" strokeLinecap="round" transform={`rotate(${t * 0.5})`} />
        <circle cx="0" cy="0" r="6" fill={S2_COLORS.accent} />
      </g>

      {/* Wainscoting */}
      <g transform={`translate(0, ${(1 - slideIn) * 50})`}>
        <rect x="-180" y="1000" width="1440" height="400" fill={S2_COLORS.wainscoting} stroke={S2_INK} strokeWidth="6" />
        {Array.from({ length: 12 }).map((_, i) => (
          <g key={`w-${i}`} transform={`translate(${i * 120 - 120}, 1000)`}>
            <rect x="20" y="20" width="80" height="360" fill="none" stroke={S2_INK} strokeWidth="4" opacity="0.15" rx="4" />
            <line x1="120" y1="0" x2="120" y2="400" stroke={S2_INK} strokeWidth="4" opacity="0.3" />
          </g>
        ))}
        <line x1="-180" y1="1000" x2="1260" y2="1000" stroke={S2_INK} strokeWidth="8" />
        <line x1="-180" y1="1020" x2="1260" y2="1020" stroke={S2_INK} strokeWidth="4" opacity="0.5" />
      </g>

      {/* Floor with Texture */}
      <g transform={`translate(0, ${(1 - slideIn) * 100})`}>
        <rect x="-180" y="1400" width="1440" height="880" fill={S2_COLORS.floor} stroke={S2_INK} strokeWidth="8" />
        <rect x="-180" y="1400" width="1440" height="880" fill="url(#s2_floor_tile)" />
        <line x1="-180" y1="1400" x2="1260" y2="1400" stroke={S2_INK} strokeWidth="12" />
      </g>

      {/* Chalkboard (Centered, focal art starts y=440) */}
      <g transform={`translate(0, ${(1 - slideIn) * -50})`} opacity={slideIn}>
        {/* Drop Shadow */}
        <rect x="90" y="470" width="880" height="580" fill={S2_COLORS.shadow} rx="12" />
        {/* Frame */}
        <rect x="80" y="460" width="880" height="580" fill={S2_COLORS.wood} stroke={S2_INK} strokeWidth="8" rx="12" />
        <rect x="80" y="460" width="880" height="580" fill="url(#s2_wood_grain)" rx="12" pointerEvents="none" />
        {/* Board */}
        <rect x="110" y="490" width="820" height="520" fill="url(#s2_board_grad)" stroke={S2_INK} strokeWidth="6" rx="6" />
        
        {/* Chalk Ledge */}
        <rect x="70" y="1020" width="900" height="20" fill={S2_COLORS.woodLight} stroke={S2_INK} strokeWidth="6" rx="4" />
        <rect x="150" y="1010" width="60" height="10" fill={S2_COLORS.accent} stroke={S2_INK} strokeWidth="4" rx="2" /> {/* Eraser */}
        <rect x="230" y="1015" width="20" height="5" fill={S2_COLORS.white} stroke={S2_INK} strokeWidth="2" rx="2" /> {/* Chalk */}
        <rect x="260" y="1015" width="15" height="5" fill={S2_COLORS.white} stroke={S2_INK} strokeWidth="2" rx="2" /> {/* Chalk */}

        {/* Chalk Smudges */}
        <path d="M 150 550 Q 250 520 350 580 T 550 550" fill="none" stroke={S2_COLORS.white} strokeWidth="40" opacity="0.04" strokeLinecap="round" />
        <path d="M 650 900 Q 750 850 800 950" fill="none" stroke={S2_COLORS.white} strokeWidth="60" opacity="0.04" strokeLinecap="round" />

        {/* Chalk Text & Graphics */}
        <g transform={`scale(${chalkSpring})`} style={{ transformOrigin: '520px 750px' }}>
          <text x="520" y="630" fill={S2_COLORS.chalk} fontSize="56" fontFamily="Arial, sans-serif" fontWeight="900" textAnchor="middle" letterSpacing="2">
            FREQUENCY ILLUSION
          </text>
          
          <g transform="translate(520, 690)">
            <line x1="-140" y1="-10" x2="-50" y2="-10" stroke={S2_COLORS.white} strokeWidth="4" strokeLinecap="round" />
            <text x="0" y="0" fill={S2_COLORS.white} fontSize="28" fontFamily="Georgia, serif" fontStyle="italic" textAnchor="middle">
              also known as
            </text>
            <line x1="50" y1="-10" x2="140" y2="-10" stroke={S2_COLORS.white} strokeWidth="4" strokeLinecap="round" />
          </g>

          <text x="520" y="780" fill={S2_COLORS.chalk} fontSize="68" fontFamily="Arial, sans-serif" fontWeight="900" textAnchor="middle" letterSpacing="1">
            BAADER-MEINHOF
          </text>

          {/* Decorative Chalk Diagram */}
          <path d="M 320 880 Q 520 830 720 880" fill="none" stroke={S2_COLORS.white} strokeWidth="4" strokeDasharray="12 12" strokeLinecap="round" />
          <circle cx="520" cy="880" r="30" fill="none" stroke={S2_COLORS.chalk} strokeWidth="6" />
          <circle cx="520" cy="880" r="8" fill={S2_COLORS.white} />
          <path d="M 520 850 L 520 820 M 520 910 L 520 940 M 490 880 L 460 880 M 550 880 L 580 880" fill="none" stroke={S2_COLORS.chalk} strokeWidth="4" strokeLinecap="round" />
        </g>
      </g>

      {/* Floating Chalk Dust */}
      {S2_DUST.map((dust, i) => {
        const driftY = dust.y - (t * 20 * dust.speed);
        const actualY = driftY < 480 ? driftY + 540 : driftY;
        const driftX = dust.x + Math.sin(t * 2 + dust.offset) * 10;
        return (
          <circle 
            key={`dust-${i}`} 
            cx={driftX} 
            cy={actualY} 
            r={dust.size} 
            fill={S2_COLORS.white} 
            opacity={(0.2 + Math.sin(t * 3 + dust.offset) * 0.2) * slideIn} 
          />
        );
      })}

      {/* Teacher Character (Proper Puppet) */}
      <g transform={`translate(${920 + (1 - slideIn) * 200}, ${1420 + Math.sin(t * 4) * 5})`}>
        {/* Shadow */}
        <ellipse cx="0" cy="140" rx="90" ry="25" fill={S2_COLORS.shadow} />
        
        {/* Back Arm (Idle) */}
        <g transform="translate(45, -190) rotate(10)">
          <rect x="-15" y="0" width="30" height="110" fill={S2_COLORS.shirt} stroke={S2_INK} strokeWidth="6" rx="15" />
          <circle cx="0" cy="110" r="16" fill={S2_COLORS.skin} stroke={S2_INK} strokeWidth="6" />
        </g>

        {/* Legs */}
        <g transform="translate(-25, -20)">
          <rect x="-15" y="0" width="34" height="150" fill={S2_COLORS.pants} stroke={S2_INK} strokeWidth="6" rx="8" />
          {/* Shoe */}
          <path d="M -25 150 L 20 150 Q 30 150 30 140 L 20 130 L -15 130 Z" fill={S2_COLORS.shoes} stroke={S2_INK} strokeWidth="6" strokeLinejoin="round" />
        </g>
        <g transform="translate(25, -20)">
          <rect x="-15" y="0" width="34" height="150" fill={S2_COLORS.pants} stroke={S2_INK} strokeWidth="6" rx="8" />
          {/* Shoe */}
          <path d="M -25 150 L 20 150 Q 30 150 30 140 L 20 130 L -15 130 Z" fill={S2_COLORS.shoes} stroke={S2_INK} strokeWidth="6" strokeLinejoin="round" />
        </g>
        
        {/* Torso */}
        <g transform="translate(0, -120)">
          {/* Shirt Base */}
          <rect x="-50" y="-90" width="100" height="190" fill={S2_COLORS.shirt} stroke={S2_INK} strokeWidth="6" rx="30" />
          {/* Vest */}
          <path d="M -50 -50 L 0 20 L 50 -50 L 50 100 L -50 100 Z" fill={S2_COLORS.vest} stroke={S2_INK} strokeWidth="6" strokeLinejoin="round" />
          {/* Tie */}
          <path d="M -10 -90 L 10 -90 L 15 -30 L 0 10 L -15 -30 Z" fill={S2_COLORS.accent} stroke={S2_INK} strokeWidth="6" strokeLinejoin="round" />
          {/* Belt */}
          <rect x="-50" y="85" width="100" height="15" fill={S2_COLORS.shoes} stroke={S2_INK} strokeWidth="6" />
          <rect x="-15" y="80" width="30" height="25" fill="#FFD166" stroke={S2_INK} strokeWidth="6" rx="4" />
        </g>

        {/* Head */}
        <g transform={`translate(0, -230) rotate(${Math.sin(t * 3) * 3})`}>
          {/* Neck */}
          <rect x="-15" y="0" width="30" height="40" fill={S2_COLORS.skinShadow} stroke={S2_INK} strokeWidth="6" />
          {/* Face Base */}
          <rect x="-45" y="-80" width="90" height="100" fill={S2_COLORS.skin} stroke={S2_INK} strokeWidth="6" rx="40" />
          {/* Ears */}
          <circle cx="-45" cy="-30" r="12" fill={S2_COLORS.skin} stroke={S2_INK} strokeWidth="6" />
          <circle cx="45" cy="-30" r="12" fill={S2_COLORS.skin} stroke={S2_INK} strokeWidth="6" />
          {/* Hair */}
          <path d="M -50 -40 C -60 -100 60 -100 50 -40 C 50 -70 -50 -70 -50 -40 Z" fill={S2_COLORS.shoes} stroke={S2_INK} strokeWidth="6" strokeLinejoin="round" />
          <path d="M -40 -70 Q 0 -90 40 -70" fill="none" stroke={S2_INK} strokeWidth="4" strokeLinecap="round" />
          {/* Glasses */}
          <rect x="-35" y="-45" width="30" height="20" fill={S2_COLORS.white} stroke={S2_INK} strokeWidth="5" rx="4" />
          <rect x="5" y="-45" width="30" height="20" fill={S2_COLORS.white} stroke={S2_INK} strokeWidth="5" rx="4" />
          <line x1="-5" y1="-35" x2="5" y2="-35" stroke={S2_INK} strokeWidth="5" />
          <line x1="-45" y1="-35" x2="-35" y2="-35" stroke={S2_INK} strokeWidth="5" />
          <line x1="35" y1="-35" x2="45" y2="-35" stroke={S2_INK} strokeWidth="5" />
          {/* Eyes */}
          <circle cx="-20" cy="-35" r="3" fill={S2_INK} />
          <circle cx="20" cy="-35" r="3" fill={S2_INK} />
          {/* Nose */}
          <path d="M 0 -25 L 5 -15 L 0 -15" fill="none" stroke={S2_INK} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          {/* Smile */}
          <path d="M -15 5 Q 0 20 15 5" fill="none" stroke={S2_INK} strokeWidth="4" strokeLinecap="round" />
          <path d="M -10 2 Q -15 0 -15 5" fill="none" stroke={S2_INK} strokeWidth="3" strokeLinecap="round" />
          <path d="M 10 2 Q 15 0 15 5" fill="none" stroke={S2_INK} strokeWidth="3" strokeLinecap="round" />
        </g>

        {/* Front Arm (Pointing) */}
        <g transform={`translate(-40, -190) rotate(${pointSpring * -65})`}>
          {/* Sleeve */}
          <rect x="-110" y="-15" width="120" height="30" fill={S2_COLORS.shirt} stroke={S2_INK} strokeWidth="6" rx="15" />
          {/* Hand */}
          <circle cx="-120" cy="0" r="18" fill={S2_COLORS.skin} stroke={S2_INK} strokeWidth="6" />
          {/* Pointing Finger */}
          <rect x="-150" y="-8" width="35" height="12" fill={S2_COLORS.skin} stroke={S2_INK} strokeWidth="6" rx="6" />
          {/* Thumb */}
          <path d="M -125 5 Q -135 15 -125 15" fill="none" stroke={S2_INK} strokeWidth="4" strokeLinecap="round" />
        </g>
      </g>

      {/* Teacher's Desk (Foreground filling bottom left) */}
      <g transform={`translate(0, ${(1 - slideIn) * 300})`}>
        {/* Desk Base */}
        <rect x="-180" y="1520" width="820" height="760" fill={S2_COLORS.desk} stroke={S2_INK} strokeWidth="8" />
        <rect x="-180" y="1520" width="820" height="760" fill="url(#s2_wood_grain)" pointerEvents="none" />
        
        {/* Desk Drawers & Panels */}
        <rect x="80" y="1580" width="440" height="140" fill={S2_COLORS.woodLight} stroke={S2_INK} strokeWidth="6" rx="8" />
        <rect x="250" y="1630" width="100" height="20" fill={S2_COLORS.wood} stroke={S2_INK} strokeWidth="6" rx="10" />
        
        <rect x="80" y="1750" width="440" height="300" fill={S2_COLORS.woodLight} stroke={S2_INK} strokeWidth="6" rx="8" />
        <rect x="250" y="1800" width="100" height="20" fill={S2_COLORS.wood} stroke={S2_INK} strokeWidth="6" rx="10" />

        {/* Desk Top */}
        <rect x="-180" y="1480" width="860" height="40" fill={S2_COLORS.wood} stroke={S2_INK} strokeWidth="8" rx="8" />
        
        {/* Desk Accessories */}
        {/* Stack of Books */}
        <g transform="translate(100, 1480)">
          <rect x="0" y="-35" width="160" height="35" fill="#E76F51" stroke={S2_INK} strokeWidth="6" rx="4" />
          <rect x="15" y="-65" width="140" height="30" fill="#2A9D8F" stroke={S2_INK} strokeWidth="6" rx="4" />
          <rect x="5" y="-110" width="130" height="45" fill="#E9C46A" stroke={S2_INK} strokeWidth="6" rx="4" />
          {/* Book Pages Details */}
          <line x1="155" y1="-17" x2="155" y2="-17" stroke={S2_COLORS.white} strokeWidth="20" strokeLinecap="round" />
          <line x1="150" y1="-50" x2="150" y2="-50" stroke={S2_COLORS.white} strokeWidth="15" strokeLinecap="round" />
        </g>

        {/* Coffee Mug */}
        <g transform="translate(320, 1480)">
          <path d="M 45 -25 Q 65 -25 65 -45 Q 65 -65 45 -65" fill="none" stroke={S2_INK} strokeWidth="8" strokeLinecap="round" />
          <rect x="0" y="-70" width="50" height="70" fill={S2_COLORS.white} stroke={S2_INK} strokeWidth="6" rx="8" />
          <path d="M 10 -45 L 40 -45 M 15 -30 L 35 -30" stroke={S2_COLORS.accent} strokeWidth="4" strokeLinecap="round" />
          {/* Steam */}
          <path d="M 15 -80 Q 5 -95 15 -110" fill="none" stroke={S2_COLORS.white} strokeWidth="4" strokeLinecap="round" opacity="0.6" />
          <path d="M 35 -85 Q 45 -100 35 -115" fill="none" stroke={S2_COLORS.white} strokeWidth="4" strokeLinecap="round" opacity="0.6" />
        </g>

        {/* Globe */}
        <g transform="translate(520, 1480)">
          {/* Stand Base */}
          <path d="M -45 0 L 45 0 L 25 -25 L -25 -25 Z" fill={S2_COLORS.woodLight} stroke={S2_INK} strokeWidth="6" strokeLinejoin="round" />
          <line x1="0" y1="-25" x2="0" y2="-150" stroke={S2_INK} strokeWidth="8" />
          {/* Globe Arc */}
          <path d="M -75 -150 A 75 75 0 0 0 75 -150" fill="none" stroke="#A8DADC" strokeWidth="8" strokeLinecap="round" />
          {/* Sphere */}
          <circle cx="0" cy="-150" r="65" fill="#457B9D" stroke={S2_INK} strokeWidth="6" />
          {/* Continents */}
          <path d="M -45 -170 Q -20 -195 0 -160 T 35 -125 Q 10 -105 -25 -125 Z" fill="#81B29A" stroke={S2_INK} strokeWidth="4" strokeLinejoin="round" />
          <path d="M 25 -195 Q 45 -170 55 -195 Z" fill="#81B29A" stroke={S2_INK} strokeWidth="4" strokeLinejoin="round" />
          <path d="M -60 -140 Q -40 -120 -50 -100 Z" fill="#81B29A" stroke={S2_INK} strokeWidth="4" strokeLinejoin="round" />
        </g>
      </g>

      {/* Global Vignette for Atmosphere */}
      <rect x="-180" y="-180" width="1440" height="2280" fill="url(#s2_vignette)" pointerEvents="none" />
    </g>
  );
};

// ================= SCENE 3 =================
const Scene3 = ({ localFrame, fps, durationFrames, progress, t }) => {
  const INK = "#1E1E24";
  
  // Animations
  const filterUpdatePhase = Math.min(1, Math.max(0, (progress - 0.3) / 0.3));
  const brainBop = Math.sin(t * 4) * 15;
  
  // Color transition for the mental filter lens (Pink to Bright Green)
  const r = Math.round(255 + filterUpdatePhase * (74 - 255));
  const g = Math.round(144 + filterUpdatePhase * (222 - 144));
  const b = Math.round(179 + filterUpdatePhase * (128 - 179));
  const lensColor = `rgb(${r}, ${g}, ${b})`;

  // Floating background orbs
  const S3_ORBS = Array.from({ length: 12 }).map((_, i) => ({
    id: i,
    x: 50 + (i * 137) % 1000,
    y: 450 + (i * 211) % 1400,
    size: 8 + (i % 12),
    speed: 0.5 + (i % 3) * 0.5,
    offset: i * 100,
  }));

  // Neural plants for bottom texture
  const S3_PLANTS = [
    { x: 120, y: 1750, h: 90, r: 16 },
    { x: 280, y: 1820, h: 130, r: 22 },
    { x: 820, y: 1780, h: 100, r: 18 },
    { x: 980, y: 1880, h: 150, r: 26 },
    { x: 180, y: 2050, h: 110, r: 20 },
    { x: 880, y: 2100, h: 140, r: 24 },
    { x: 1120, y: 2000, h: 120, r: 20 },
  ];

  return (
    <g>
      <defs>
        <linearGradient id="s3_bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#2E1065" />
          <stop offset="100%" stopColor="#4C1D95" />
        </linearGradient>
        <radialGradient id="s3_lens_glow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor={lensColor} stopOpacity="0.6" />
          <stop offset="100%" stopColor={lensColor} stopOpacity="0" />
        </radialGradient>
        <pattern id="s3_grid" width="40" height="40" patternUnits="userSpaceOnUse">
          <circle cx="20" cy="20" r="2" fill={INK} opacity="0.2" />
        </pattern>
      </defs>

      {/* Full Overscan Background */}
      <rect x="-180" y="-180" width="1440" height="2280" fill="url(#s3_bg)" />

      {/* Floating Orbs */}
      {S3_ORBS.map((orb) => {
        const floatY = Math.sin(t * orb.speed + orb.offset) * 30;
        return (
          <circle
            key={`orb-${orb.id}`}
            cx={orb.x}
            cy={orb.y + floatY}
            r={orb.size}
            fill="#A78BFA"
            opacity="0.4"
          />
        );
      })}

      {/* Glowing Mindscape Hills with Texture */}
      <g>
        <path d="M -180,1700 Q 180,1550 540,1700 T 1260,1650 L 1260,2280 L -180,2280 Z" fill="#5B21B6" stroke={INK} strokeWidth="8" />
        <path d="M -180,1700 Q 180,1550 540,1700 T 1260,1650 L 1260,2280 L -180,2280 Z" fill="url(#s3_grid)" />
        
        <path d="M -180,1900 Q 360,1750 720,1900 T 1260,1850 L 1260,2280 L -180,2280 Z" fill="#7C3AED" stroke={INK} strokeWidth="8" />
        <path d="M -180,1900 Q 360,1750 720,1900 T 1260,1850 L 1260,2280 L -180,2280 Z" fill="url(#s3_grid)" />

        <path d="M -180,2100 Q 200,1950 540,2150 T 1260,2050 L 1260,2280 L -180,2280 Z" fill="#8B5CF6" stroke={INK} strokeWidth="8" />
        <path d="M -180,2100 Q 200,1950 540,2150 T 1260,2050 L 1260,2280 L -180,2280 Z" fill="url(#s3_grid)" />
      </g>

      {/* Neural Plants */}
      {S3_PLANTS.map((p, i) => {
        const sway = Math.sin(t * 2 + i) * 12;
        return (
          <g key={`plant-${i}`} transform={`translate(${p.x}, ${p.y})`}>
            <path d={`M 0,0 Q ${20 + sway},-${p.h/2} ${sway},-${p.h}`} fill="none" stroke={INK} strokeWidth="8" strokeLinecap="round" />
            <circle cx={sway} cy={-p.h} r={p.r} fill="#FDE047" stroke={INK} strokeWidth="6" />
            <circle cx={sway} cy={-p.h} r={p.r/2} fill="#FFFFFF" />
          </g>
        );
      })}

      {/* TOP STAGE: The Unchanging Outside World */}
      <g transform="translate(540, 650)">
        {/* Sun */}
        <circle cx="-220" cy="-120" r="70" fill="#FBBF24" stroke={INK} strokeWidth="8" />
        <path d="M -220,-220 L -220,-250 M -220,-20 L -220,10 M -320,-120 L -350,-120 M -120,-120 L -90,-120" stroke={INK} strokeWidth="8" strokeLinecap="round" />
        
        {/* Cloud */}
        <path d="M 120,-140 Q 150,-190 200,-140 Q 260,-140 240,-80 L 90,-80 Q 50,-120 120,-140 Z" fill="#FFFFFF" stroke={INK} strokeWidth="8" strokeLinejoin="round" />
        
        {/* Tree */}
        <rect x="-40" y="-20" width="40" height="120" fill="#B45309" stroke={INK} strokeWidth="8" />
        <circle cx="-20" cy="-60" r="80" fill="#10B981" stroke={INK} strokeWidth="8" />
        
        {/* House */}
        <rect x="180" y="20" width="120" height="100" fill="#F43F5E" stroke={INK} strokeWidth="8" />
        <rect x="220" y="60" width="40" height="60" fill="#FDE047" stroke={INK} strokeWidth="8" />
        <polygon points="160,20 240,-50 320,20" fill="#3B82F6" stroke={INK} strokeWidth="8" strokeLinejoin="round" />

        {/* Label */}
        <g transform="translate(0, -280)">
          <rect x="-160" y="-24" width="320" height="48" rx="24" fill="#FFFFFF" stroke={INK} strokeWidth="6" />
          <text x="0" y="6" fill={INK} fontSize="22" fontWeight="900" fontFamily="sans-serif" textAnchor="middle" letterSpacing="2">
            OUTSIDE WORLD
          </text>
        </g>
      </g>

      {/* MIDDLE STAGE: The Mental Filter Lens */}
      <g transform="translate(540, 1100)">
        {/* Light Rays passing through */}
        <path d="M -200,-300 L -120,0 L -60,300" fill="none" stroke={lensColor} strokeWidth="12" strokeDasharray="20, 20" opacity="0.8" />
        <path d="M 200,-300 L 120,0 L 60,300" fill="none" stroke={lensColor} strokeWidth="12" strokeDasharray="20, 20" opacity="0.8" />

        {/* Lens Glow */}
        <circle cx="0" cy="0" r="240" fill="url(#s3_lens_glow)" />

        {/* Lens Glass */}
        <circle cx="0" cy="0" r="180" fill={lensColor} fillOpacity="0.4" stroke={INK} strokeWidth="16" />
        
        {/* Lens Handle */}
        <path d="M 130,130 L 260,260" stroke={INK} strokeWidth="32" strokeLinecap="round" />
        <path d="M 160,160 L 230,230" stroke="#FFFFFF" strokeWidth="8" strokeLinecap="round" opacity="0.5" />

        {/* Filter Update Indicator - Repositioned to avoid overlap */}
        <g transform="translate(-340, -40)">
          <circle cx="0" cy="0" r="48" fill="#FFFFFF" stroke={INK} strokeWidth="8" />
          <g transform={`rotate(${progress * 720})`}>
            <path d="M -24,-24 L 24,24 M -24,24 L 24,-24 M 0,-34 L 0,34 M -34,0 L 34,0" stroke={INK} strokeWidth="8" strokeLinecap="round" />
          </g>
          <rect x="-60" y="60" width="120" height="36" rx="18" fill="#FDE047" stroke={INK} strokeWidth="6" />
          <text x="0" y="84" fill={INK} fontSize="16" fontWeight="bold" fontFamily="sans-serif" textAnchor="middle">
            UPDATING
          </text>
        </g>
      </g>

      {/* BOTTOM STAGE: The Cartoon Brain */}
      <g transform={`translate(540, ${1550 + brainBop})`}>
        {/* Brain Body */}
        <path 
          d="M -90,0 C -160,-60 -110,-160 0,-130 C 110,-160 160,-60 90,0 C 130,90 60,130 0,110 C -60,130 -130,90 -90,0 Z" 
          fill="#F9A8D4" 
          stroke={INK} 
          strokeWidth="12" 
          strokeLinejoin="round" 
        />
        
        {/* Brain Folds */}
        <path d="M -50,-90 Q -20,-40 -70,-20 M 50,-90 Q 20,-40 70,-20 M -40,50 Q 0,20 40,50" fill="none" stroke={INK} strokeWidth="8" strokeLinecap="round" opacity="0.5" />
        
        {/* Eyes */}
        <circle cx="-35" cy="-15" r="14" fill={INK} />
        <circle cx="35" cy="-15" r="14" fill={INK} />
        <circle cx="-40" cy="-20" r="4" fill="#FFFFFF" />
        <circle cx="30" cy="-20" r="4" fill="#FFFFFF" />
        
        {/* Smile */}
        <path d="M -25,25 Q 0,50 25,25" fill="none" stroke={INK} strokeWidth="8" strokeLinecap="round" />
        
        {/* Cheeks */}
        <circle cx="-60" cy="10" r="12" fill="#F472B6" opacity="0.6" />
        <circle cx="60" cy="10" r="12" fill="#F472B6" opacity="0.6" />
      </g>
    </g>
  );
};

// ================= SCENE 4 =================
const Scene4 = ({ localFrame, fps, durationFrames, progress, t }) => {
  const S4_INK = '#1E1E24';
  const S4_SKY = '#FFBE0B';
  const S4_BLDG1 = '#FF006E';
  const S4_BLDG2 = '#8338EC';
  const S4_BLDG3 = '#3A86FF';
  const S4_GROUND = '#2B2D42';
  const S4_BRAIN = '#FF99C8';
  const S4_BRAIN_SHADOW = '#E07A9E';
  const S4_UMBRELLA1 = '#06D6A0';
  const S4_UMBRELLA2 = '#118AB2';
  const S4_WHITE = '#FFFFFF';

  // Generate chaotic stimuli particles
  const S4_PARTICLES = Array.from({ length: 70 }).map((_, i) => {
    const isChosen = i % 15 === 0; // Only a few get through
    const startX = 100 + (i * 83) % 880;
    const startY = (i * 147) % 1800;
    const speed = 0.8 + (i % 5) * 0.2;
    const rotSpeed = (i % 3 === 0 ? 1 : -1) * (1 + (i % 4));
    const type = i % 4; // 0: mail, 1: note, 2: chat, 3: bolt
    const color = [S4_BLDG1, S4_BLDG2, S4_BLDG3, S4_WHITE][i % 4];
    return { id: i, isChosen, startX, startY, speed, rotSpeed, type, color };
  });

  // Generate background buildings
  const S4_BUILDINGS = [
    { x: -50, w: 250, h: 800, c: S4_BLDG2 },
    { x: 150, w: 300, h: 600, c: S4_BLDG3 },
    { x: 400, w: 200, h: 900, c: S4_BLDG1 },
    { x: 550, w: 350, h: 700, c: S4_BLDG2 },
    { x: 850, w: 250, h: 550, c: S4_BLDG3 },
    { x: 1050, w: 300, h: 850, c: S4_BLDG1 },
  ];

  const brainBounce = Math.sin(t * 5) * 10;
  const umbrellaTilt = Math.sin(t * 2) * 3;

  return (
    <g>
      {/* BACKGROUND SKY */}
      <rect x="-180" y="-180" width="1440" height="2280" fill={S4_SKY} />

      {/* CHAOTIC CITYSCAPE (ENVIRONMENT) */}
      <g transform="translate(0, 800)">
        {S4_BUILDINGS.map((b, i) => (
          <g key={`bldg-${i}`} transform={`translate(${b.x}, ${800 - b.h})`}>
            <rect x="0" y="0" width={b.w} height={b.h} fill={b.c} stroke={S4_INK} strokeWidth="8" />
            {/* Windows */}
            {Array.from({ length: Math.floor(b.h / 80) }).map((_, r) =>
              Array.from({ length: Math.floor(b.w / 60) }).map((_, c) => (
                <rect
                  key={`win-${r}-${c}`}
                  x={20 + c * 60}
                  y={20 + r * 80}
                  width="30"
                  height="40"
                  fill={((r + c + i) % 5 === 0) ? S4_SKY : S4_INK}
                  stroke={S4_INK}
                  strokeWidth="4"
                />
              ))
            )}
          </g>
        ))}
      </g>

      {/* GROUND */}
      <path
        d="M -180 1500 Q 540 1450 1260 1500 L 1260 2280 L -180 2280 Z"
        fill={S4_GROUND}
        stroke={S4_INK}
        strokeWidth="12"
      />
      <path
        d="M -180 1540 Q 540 1490 1260 1540"
        fill="none"
        stroke={S4_INK}
        strokeWidth="6"
        opacity="0.3"
      />

      {/* GROUND DETAILS & TEXTURE */}
      <g>
        {Array.from({ length: 15 }).map((_, i) => {
          const gx = (i * 185) % 1400 - 100;
          const gy = 1600 + (i * 113) % 550;
          return (
            <g key={`g-det-${i}`} transform={`translate(${gx}, ${gy})`}>
              <line x1="0" y1="0" x2={30 + (i % 3) * 20} y2="0" stroke={S4_INK} strokeWidth="6" strokeLinecap="round" opacity="0.3" />
              <circle cx="-15" cy="0" r="4" fill={S4_INK} opacity="0.3" />
            </g>
          );
        })}
        {Array.from({ length: 10 }).map((_, i) => {
          const gx = (i * 230 + 50) % 1400 - 100;
          const gy = 1650 + (i * 87) % 550;
          return (
            <path
              key={`g-rock-${i}`}
              d="M 0 0 Q 10 -15 20 0 Z"
              fill={S4_INK}
              opacity="0.2"
              transform={`translate(${gx}, ${gy}) scale(${1 + (i % 3) * 0.5})`}
            />
          );
        })}
      </g>

      {/* STIMULI PARTICLES (FALLING NOISE) */}
      <g>
        {S4_PARTICLES.map((p) => {
          const rawY = -200 + ((p.startY + t * 700 * p.speed) % 2000);
          let cx = p.startX;
          let cy = rawY;
          let opacity = 1;
          let scale = 1;

          // Umbrella Collision Logic (Umbrella center ~ 540, 1050, radius ~ 280)
          if (!p.isChosen) {
            const dx = cx - 540;
            const dy = cy - 1050;
            const dist = Math.sqrt(dx * dx + dy * dy);

            if (dist < 290 && cy < 1050) {
              // Slide along the umbrella dome
              const angle = Math.atan2(dy, dx);
              cx = 540 + Math.cos(angle) * 290;
              cy = 1050 + Math.sin(angle) * 290;
            }
            // Fade out as they fall to the ground
            if (cy > 1200) {
              opacity = Math.max(0, 1 - (cy - 1200) / 200);
              scale = Math.max(0, 1 - (cy - 1200) / 300);
            }
          } else {
            // Chosen particles pass through to the brain
            if (cy > 1350) {
              cy = 1350;
              opacity = Math.max(0, 1 - (rawY - 1350) / 100);
              scale = Math.max(0, 1 + (rawY - 1350) / 50);
            }
          }

          return (
            <g
              key={`p-${p.id}`}
              transform={`translate(${cx}, ${cy}) rotate(${rawY * p.rotSpeed}) scale(${scale})`}
              opacity={opacity}
            >
              {p.type === 0 && (
                <path d="M -20 -15 L 20 -15 L 20 15 L -20 15 Z M -20 -15 L 0 5 L 20 -15" fill={p.color} stroke={S4_INK} strokeWidth="4" strokeLinejoin="round" />
              )}
              {p.type === 1 && (
                <path d="M -15 20 A 10 10 0 1 1 -35 20 L -35 -20 L 15 -30 L 15 10 A 10 10 0 1 1 -5 10 L -5 -20 L -25 -15" fill={p.color} stroke={S4_INK} strokeWidth="4" strokeLinejoin="round" />
              )}
              {p.type === 2 && (
                <path d="M -20 -15 L 20 -15 L 20 10 L 10 10 L 0 20 L -5 10 L -20 10 Z" fill={p.color} stroke={S4_INK} strokeWidth="4" strokeLinejoin="round" />
              )}
              {p.type === 3 && (
                <path d="M 5 -20 L -15 5 L 0 5 L -5 20 L 15 -5 L 0 -5 Z" fill={S4_SKY} stroke={S4_INK} strokeWidth="4" strokeLinejoin="round" />
              )}
            </g>
          );
        })}
      </g>

      {/* CARTOON BRAIN & UMBRELLA */}
      <g transform={`translate(540, ${1350 + brainBounce})`}>
        
        {/* Umbrella Handle */}
        <path d="M 0 0 L 0 -300" fill="none" stroke={S4_INK} strokeWidth="12" strokeLinecap="round" />
        <path d="M 0 0 C 0 30, -30 30, -30 0" fill="none" stroke={S4_INK} strokeWidth="12" strokeLinecap="round" />

        {/* Brain Body */}
        <g>
          {/* Shadow/Back lobes */}
          <path
            d="M -100 -20 C -150 -40, -140 -100, -80 -120 C -60 -170, 60 -170, 80 -120 C 140 -100, 150 -40, 100 -20 C 130 30, 80 80, 0 80 C -80 80, -130 30, -100 -20 Z"
            fill={S4_BRAIN_SHADOW}
            stroke={S4_INK}
            strokeWidth="10"
            strokeLinejoin="round"
            transform="translate(10, 10)"
          />
          {/* Main lobes */}
          <path
            d="M -100 -20 C -150 -40, -140 -100, -80 -120 C -60 -170, 60 -170, 80 -120 C 140 -100, 150 -40, 100 -20 C 130 30, 80 80, 0 80 C -80 80, -130 30, -100 -20 Z"
            fill={S4_BRAIN}
            stroke={S4_INK}
            strokeWidth="10"
            strokeLinejoin="round"
          />
          {/* Brain Folds (Sulci) */}
          <path d="M -60 -120 Q -20 -80 -40 -40" fill="none" stroke={S4_INK} strokeWidth="8" strokeLinecap="round" />
          <path d="M 60 -120 Q 20 -80 40 -40" fill="none" stroke={S4_INK} strokeWidth="8" strokeLinecap="round" />
          <path d="M -80 20 Q -40 40 -20 10" fill="none" stroke={S4_INK} strokeWidth="8" strokeLinecap="round" />
          <path d="M 80 20 Q 40 40 20 10" fill="none" stroke={S4_INK} strokeWidth="8" strokeLinecap="round" />
          <path d="M 0 -150 L 0 -80" fill="none" stroke={S4_INK} strokeWidth="8" strokeLinecap="round" />
        </g>

        {/* Cute Face */}
        <g transform="translate(0, -30)">
          {/* Eyes */}
          <circle cx="-35" cy="0" r="15" fill={S4_WHITE} stroke={S4_INK} strokeWidth="6" />
          <circle cx="35" cy="0" r="15" fill={S4_WHITE} stroke={S4_INK} strokeWidth="6" />
          <circle cx="-35" cy="0" r="6" fill={S4_INK} />
          <circle cx="35" cy="0" r="6" fill={S4_INK} />
          {/* Cheeks */}
          <ellipse cx="-65" cy="15" rx="12" ry="8" fill={S4_BLDG1} opacity="0.4" />
          <ellipse cx="65" cy="15" rx="12" ry="8" fill={S4_BLDG1} opacity="0.4" />
          {/* Smile */}
          <path d="M -15 15 Q 0 30 15 15" fill="none" stroke={S4_INK} strokeWidth="6" strokeLinecap="round" />
        </g>

        {/* Hands holding umbrella */}
        <circle cx="-20" cy="-20" r="18" fill={S4_BRAIN} stroke={S4_INK} strokeWidth="8" />
        <circle cx="20" cy="-40" r="18" fill={S4_BRAIN} stroke={S4_INK} strokeWidth="8" />

        {/* Umbrella Dome */}
        <g transform={`translate(0, -300) rotate(${umbrellaTilt})`}>
          <path
            d="M -280 0 C -280 -200, -160 -280, 0 -280 C 160 -280, 280 -200, 280 0 Q 186 40 93 0 Q 0 40 -93 0 Q -186 40 -280 0 Z"
            fill={S4_UMBRELLA1}
            stroke={S4_INK}
            strokeWidth="12"
            strokeLinejoin="round"
          />
          {/* Umbrella Stripes */}
          <path
            d="M -93 0 Q 0 -150 0 -280 C -80 -280, -180 -200, -280 0 Q -186 40 -93 0 Z"
            fill={S4_UMBRELLA2}
            stroke={S4_INK}
            strokeWidth="8"
            strokeLinejoin="round"
          />
          <path
            d="M 93 0 Q 0 -150 0 -280 C 80 -280, 180 -200, 280 0 Q 186 40 93 0 Z"
            fill={S4_UMBRELLA2}
            stroke={S4_INK}
            strokeWidth="8"
            strokeLinejoin="round"
          />
          {/* Umbrella Top Spike */}
          <path d="M 0 -280 L 0 -320" fill="none" stroke={S4_INK} strokeWidth="12" strokeLinecap="round" />
          <circle cx="0" cy="-320" r="10" fill={S4_BLDG1} stroke={S4_INK} strokeWidth="6" />
        </g>
      </g>

      {/* EDITORIAL LABELS */}
      <g transform="translate(540, 480)">
        <rect x="-200" y="-35" width="400" height="70" rx="35" fill={S4_WHITE} stroke={S4_INK} strokeWidth="8" />
        <text x="0" y="10" fill={S4_INK} fontSize="28" fontWeight="900" fontFamily="sans-serif" textAnchor="middle" letterSpacing="2">
          MILLIONS OF STIMULI
        </text>
      </g>

      {/* Repositioned to avoid overlapping buildings and umbrella */}
      <g transform={`translate(300, ${900 + umbrellaTilt * 2})`}>
        <rect x="-90" y="-30" width="180" height="60" rx="15" fill={S4_BLDG1} stroke={S4_INK} strokeWidth="8" />
        <text x="0" y="8" fill={S4_WHITE} fontSize="22" fontWeight="900" fontFamily="sans-serif" textAnchor="middle" letterSpacing="1.5">
          THE FILTER
        </text>
        <path d="M 90 0 L 200 100" fill="none" stroke={S4_INK} strokeWidth="8" strokeDasharray="12 12" strokeLinecap="round" />
      </g>

    </g>
  );
};

// ================= SCENE 5 =================
const Scene5 = ({ localFrame, fps, durationFrames, progress, t }) => {
  const S5_INK = "#1A1525";
  const S5_BG_DARK = "#2D1B36";
  const S5_BG_LIGHT = "#4A2B50";
  const S5_BRAIN_BASE = "#D96C94";
  const S5_BRAIN_SHADE = "#A64D73";
  const S5_BRAIN_DEEP = "#733352";
  const S5_RAS_CORE = "#FF9F1C";
  const S5_RAS_GLOW = "#FFD166";
  const S5_NEW_IDEA = "#00F0FF";

  // Animations
  const activationSpring = spring({ frame: localFrame - 15, fps, config: { damping: 12, stiffness: 100 } });
  const pulse = Math.sin(t * 5);
  const slowPulse = Math.sin(t * 2);
  const flowOffset = (t * 80) % 200;

  // Floating focus particles
  const particles = Array.from({ length: 12 }).map((_, i) => ({
    id: i,
    x: 100 + (i * 137) % 900,
    y: 500 + (i * 93) % 800,
    size: 4 + (i % 6),
    speed: 1 + (i % 3) * 0.5,
    offset: i * Math.PI,
  }));

  return (
    <g id="scene5-ras-activation">
      <defs>
        <linearGradient id="s5_bg_grad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={S5_BG_LIGHT} />
          <stop offset="100%" stopColor={S5_BG_DARK} />
        </linearGradient>
        <radialGradient id="s5_core_glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={S5_RAS_GLOW} stopOpacity="0.8" />
          <stop offset="50%" stopColor={S5_RAS_CORE} stopOpacity="0.4" />
          <stop offset="100%" stopColor={S5_RAS_CORE} stopOpacity="0" />
        </radialGradient>
        <filter id="s5_blur_glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="16" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
      </defs>

      {/* Background Overscan */}
      <rect x="-180" y="-180" width="1440" height="2280" fill="url(#s5_bg_grad)" />

      {/* Dramatic Background Lighting */}
      <circle
        cx="540"
        cy="950"
        r={400 + activationSpring * 100 + pulse * 10}
        fill="url(#s5_core_glow)"
        opacity={0.3 + activationSpring * 0.5}
      />

      {/* Environment: Brain Interior Ceiling (Leaves y=0..410 clean) */}
      <g>
        <path
          d="M -180 400 Q 0 550 200 450 T 540 500 T 880 450 T 1260 550 L 1260 -180 L -180 -180 Z"
          fill={S5_BRAIN_DEEP}
          stroke={S5_INK}
          strokeWidth="8"
          strokeLinejoin="round"
        />
        <path
          d="M -180 350 Q 50 480 250 380 T 600 420 T 950 380 T 1260 480 L 1260 -180 L -180 -180 Z"
          fill={S5_BRAIN_SHADE}
          stroke={S5_INK}
          strokeWidth="8"
          strokeLinejoin="round"
        />
        {/* Ceiling Fold Details */}
        <path d="M 100 450 Q 150 400 200 450" fill="none" stroke={S5_INK} strokeWidth="6" strokeLinecap="round" />
        <path d="M 450 480 Q 540 430 630 480" fill="none" stroke={S5_INK} strokeWidth="6" strokeLinecap="round" />
        <path d="M 800 450 Q 880 400 950 450" fill="none" stroke={S5_INK} strokeWidth="6" strokeLinecap="round" />
      </g>

      {/* Environment: Brain Interior Floor (Fills bottom 35%) */}
      <g>
        <path
          d="M -180 1450 Q 100 1380 300 1500 T 800 1450 T 1260 1550 L 1260 2280 L -180 2280 Z"
          fill={S5_BRAIN_DEEP}
          stroke={S5_INK}
          strokeWidth="8"
          strokeLinejoin="round"
        />
        <path
          d="M -180 1550 Q 200 1480 540 1650 T 1260 1600 L 1260 2280 L -180 2280 Z"
          fill={S5_BRAIN_SHADE}
          stroke={S5_INK}
          strokeWidth="8"
          strokeLinejoin="round"
        />
        <path
          d="M -180 1700 Q 300 1600 600 1800 T 1260 1750 L 1260 2280 L -180 2280 Z"
          fill={S5_BRAIN_BASE}
          stroke={S5_INK}
          strokeWidth="8"
          strokeLinejoin="round"
        />
        {/* Floor Fold Details */}
        <path d="M 150 1550 Q 250 1600 350 1550" fill="none" stroke={S5_INK} strokeWidth="6" strokeLinecap="round" />
        <path d="M 700 1600 Q 800 1650 900 1600" fill="none" stroke={S5_INK} strokeWidth="6" strokeLinecap="round" />
        <path d="M 400 1750 Q 540 1820 680 1750" fill="none" stroke={S5_INK} strokeWidth="6" strokeLinecap="round" />
        
        {/* Additional Neural Roots & Texture to fill empty space */}
        <path d="M 80 1650 Q 150 1750 100 1880" fill="none" stroke={S5_INK} strokeWidth="8" strokeLinecap="round" />
        <path d="M 1000 1650 Q 1100 1750 1050 1880" fill="none" stroke={S5_INK} strokeWidth="8" strokeLinecap="round" />
        <path d="M 250 1850 Q 350 1950 450 1900" fill="none" stroke={S5_INK} strokeWidth="6" strokeLinecap="round" />
        <path d="M 850 1850 Q 750 1950 650 1900" fill="none" stroke={S5_INK} strokeWidth="6" strokeLinecap="round" />
        
        {/* Texture Dots */}
        <g fill={S5_INK} opacity="0.4">
          <circle cx="200" cy="1650" r="8" />
          <circle cx="230" cy="1680" r="5" />
          <circle cx="180" cy="1700" r="6" />
          <circle cx="880" cy="1720" r="8" />
          <circle cx="920" cy="1690" r="5" />
          <circle cx="940" cy="1740" r="6" />
          <circle cx="540" cy="1850" r="10" />
          <circle cx="480" cy="1880" r="6" />
          <circle cx="600" cy="1870" r="7" />
          <circle cx="350" cy="1720" r="7" />
          <circle cx="730" cy="1780" r="6" />
        </g>
      </g>

      {/* Neural Pathways (Background Cables) */}
      <g stroke={S5_INK} strokeWidth="16" fill="none" strokeLinecap="round">
        <path d="M 100 700 Q 300 850 450 920" />
        <path d="M 980 700 Q 780 850 630 920" />
        <path d="M 200 1200 Q 350 1050 480 1000" />
        <path d="M 880 1200 Q 730 1050 600 1000" />
      </g>
      
      {/* Active Signal Flow on Pathways */}
      <g stroke={S5_RAS_GLOW} strokeWidth="6" fill="none" strokeLinecap="round" strokeDasharray="15 25" opacity={0.4 + activationSpring * 0.6}>
        <path d="M 100 700 Q 300 850 450 920" strokeDashoffset={-flowOffset} />
        <path d="M 980 700 Q 780 850 630 920" strokeDashoffset={-flowOffset} />
        <path d="M 200 1200 Q 350 1050 480 1000" strokeDashoffset={flowOffset} />
        <path d="M 880 1200 Q 730 1050 600 1000" strokeDashoffset={flowOffset} />
      </g>

      {/* Floating Focus Particles */}
      {particles.map((p) => (
        <circle
          key={p.id}
          cx={p.x + Math.sin(t * p.speed + p.offset) * 30}
          cy={p.y + Math.cos(t * p.speed + p.offset) * 30}
          r={p.size}
          fill={S5_RAS_GLOW}
          opacity={(0.2 + Math.sin(t * 3 + p.offset) * 0.3) * activationSpring}
          filter="url(#s5_blur_glow)"
        />
      ))}

      {/* Focal Prop: Reticular Activating System (RAS) */}
      <g transform={`translate(540, 950) scale(${0.95 + activationSpring * 0.05})`}>
        {/* Brain Stem Pillar */}
        <path
          d="M -70 450 L -60 100 C -60 -50, -140 -100, -140 -220 C -140 -340, 140 -340, 140 -220 C 140 -100, 60 -50, 60 100 L 70 450 Z"
          fill={S5_BRAIN_BASE}
          stroke={S5_INK}
          strokeWidth="10"
          strokeLinejoin="round"
        />
        {/* Stem Details */}
        <path d="M -40 150 L -40 350 M 0 150 L 0 350 M 40 150 L 40 350" fill="none" stroke={S5_INK} strokeWidth="6" strokeLinecap="round" opacity="0.3" />
        
        {/* RAS Core Node */}
        <ellipse
          cx="0"
          cy="-60"
          rx={90 + pulse * 4}
          ry={130 + pulse * 4}
          fill={S5_RAS_CORE}
          stroke={S5_INK}
          strokeWidth="10"
        />
        
        {/* RAS Active Glow */}
        <ellipse
          cx="0"
          cy="-60"
          rx={90 + pulse * 4}
          ry={130 + pulse * 4}
          fill={S5_RAS_GLOW}
          filter="url(#s5_blur_glow)"
          opacity={activationSpring * (0.7 + slowPulse * 0.3)}
        />

        {/* Inner Organic Details of RAS */}
        <g opacity="0.8">
          <path d="M -50 -120 Q 0 -170 50 -120" fill="none" stroke="#FFFFFF" strokeWidth="8" strokeLinecap="round" />
          <path d="M -60 -60 Q 0 -100 60 -60" fill="none" stroke="#FFFFFF" strokeWidth="8" strokeLinecap="round" />
          <path d="M -50 0 Q 0 -40 50 0" fill="none" stroke="#FFFFFF" strokeWidth="8" strokeLinecap="round" />
          <circle cx="0" cy="-60" r={30 + pulse * 5} fill="#FFFFFF" opacity={activationSpring} filter="url(#s5_blur_glow)" />
        </g>
      </g>

      {/* "Something New" Prop (Entering the RAS) */}
      <g transform={`translate(${150 + activationSpring * 220}, ${850 + Math.sin(t * 6) * 15})`}>
        {/* Trail */}
        <path
          d="M -100 0 Q -50 20 0 0"
          fill="none"
          stroke={S5_NEW_IDEA}
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray="10 10"
          strokeDashoffset={flowOffset}
          opacity={1 - activationSpring}
        />
        {/* Star/Gem Shape */}
        <path
          d="M 0 -35 L 12 -12 L 35 0 L 12 12 L 0 35 L -12 12 L -35 0 L -12 -12 Z"
          fill={S5_NEW_IDEA}
          stroke={S5_INK}
          strokeWidth="6"
          strokeLinejoin="round"
        />
        <circle cx="0" cy="0" r="10" fill="#FFFFFF" />
        <path
          d="M 0 -35 L 12 -12 L 35 0 L 12 12 L 0 35 L -12 12 L -35 0 L -12 -12 Z"
          fill={S5_NEW_IDEA}
          filter="url(#s5_blur_glow)"
          opacity="0.6"
        />
      </g>

      {/* Clean Label: Reticular Activating System (Moved down to avoid overlap) */}
      <g transform={`translate(540, 1520) scale(${activationSpring})`}>
        <rect
          x="-240"
          y="-40"
          width="480"
          height="80"
          rx="40"
          fill="#FFFFFF"
          stroke={S5_INK}
          strokeWidth="8"
        />
        <text
          x="0"
          y="10"
          fill={S5_INK}
          fontSize="26"
          fontWeight="900"
          fontFamily="sans-serif"
          textAnchor="middle"
          letterSpacing="1"
        >
          RETICULAR ACTIVATING SYSTEM
        </text>
      </g>

    </g>
  );
};

// ================= SCENE 6 =================
const S6_INK = "#1A1A24";
const S6_WALL = "#2B2D42";
const S6_FLOOR = "#3A2E2B";
const S6_RUG = "#7B2CBF";
const S6_DESK = "#8B5A2B";
const S6_COAT = "#D4A373";
const S6_HAT = "#5C4033";
const S6_SKIN = "#FFD1B3";
const S6_GLOW = "#FFD700";
const S6_PAPER = "#F8F9FA";
const S6_PLANT = "#2D6A4F";
const S6_CABINET = "#6C757D";

const Scene6 = ({ localFrame, fps, durationFrames, progress, t }) => {
  // Smooth animations
  const hoverY = Math.sin(t * 2.5) * 15;
  const hoverX = Math.cos(t * 1.5) * 10;
  const breatheY = Math.sin(t * 3) * 4;
  const pulseGlow = 0.7 + Math.sin(t * 5) * 0.3;

  return (
    <g id="scene6-detective-highlight">
      <defs>
        <linearGradient id="s6_spotlight_grad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={S6_GLOW} stopOpacity="0.8" />
          <stop offset="100%" stopColor={S6_GLOW} stopOpacity="0.0" />
        </linearGradient>

        <linearGradient id="s6_wall_grad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#1D1E2C" />
          <stop offset="100%" stopColor={S6_WALL} />
        </linearGradient>

        <filter id="s6_glow_filter" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="15" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
      </defs>

      {/* OVERSCAN BACKGROUND (WALL & FLOOR) */}
      <rect x="-180" y="-180" width="1440" height="2280" fill="url(#s6_wall_grad)" />
      
      {/* FLOOR */}
      <rect x="-180" y="1100" width="1440" height="1000" fill={S6_FLOOR} stroke={S6_INK} strokeWidth="6" />
      
      {/* FLOORBOARDS */}
      <g stroke={S6_INK} strokeWidth="4" opacity="0.4">
        {Array.from({ length: 12 }).map((_, i) => (
          <line key={`board-${i}`} x1={-180 + i * 130} y1="1100" x2={-280 + i * 150} y2="2100" />
        ))}
      </g>

      {/* RUG */}
      <ellipse cx="540" cy="1550" rx="600" ry="250" fill={S6_RUG} stroke={S6_INK} strokeWidth="6" />
      <ellipse cx="540" cy="1550" rx="570" ry="220" fill="none" stroke={S6_GLOW} strokeWidth="4" strokeDasharray="15 15" opacity="0.5" />

      {/* BACKGROUND ELEMENTS (WINDOW & BLINDS) */}
      <g transform="translate(100, 450)">
        <rect x="0" y="0" width="300" height="400" fill="#457B9D" stroke={S6_INK} strokeWidth="6" />
        {Array.from({ length: 10 }).map((_, i) => (
          <line key={`blind-${i}`} x1="0" y1={40 + i * 35} x2="300" y2={40 + i * 35} stroke={S6_INK} strokeWidth="8" />
        ))}
        {/* Moonlight/Streetlight casting shadow */}
        <polygon points="0,400 300,400 450,650 -150,650" fill="#A8DADC" opacity="0.1" />
      </g>

      {/* FILING CABINET (LEFT FOREGROUND) */}
      <g transform="translate(-80, 1150)">
        <rect x="0" y="0" width="220" height="600" fill={S6_CABINET} stroke={S6_INK} strokeWidth="6" />
        <rect x="20" y="20" width="180" height="160" fill="#495057" stroke={S6_INK} strokeWidth="6" />
        <rect x="80" y="40" width="60" height="20" fill="#CED4DA" stroke={S6_INK} strokeWidth="4" />
        <rect x="20" y="200" width="180" height="160" fill="#495057" stroke={S6_INK} strokeWidth="6" />
        <rect x="80" y="220" width="60" height="20" fill="#CED4DA" stroke={S6_INK} strokeWidth="4" />
        <rect x="20" y="380" width="180" height="160" fill="#495057" stroke={S6_INK} strokeWidth="6" />
        <rect x="80" y="400" width="60" height="20" fill="#CED4DA" stroke={S6_INK} strokeWidth="4" />
      </g>

      {/* POTTED PLANT (RIGHT FOREGROUND) */}
      <g transform="translate(1150, 1350)">
        {/* Leaves */}
        <path d="M100,150 Q20,50 50,-20 Q120,20 100,150" fill={S6_PLANT} stroke={S6_INK} strokeWidth="6" />
        <path d="M100,150 Q180,50 150,-20 Q80,20 100,150" fill="#40916C" stroke={S6_INK} strokeWidth="6" />
        <path d="M100,150 Q50,80 0,60 Q60,120 100,150" fill="#1B4332" stroke={S6_INK} strokeWidth="6" />
        <path d="M100,150 Q150,80 200,60 Q140,120 100,150" fill={S6_PLANT} stroke={S6_INK} strokeWidth="6" />
        {/* Pot */}
        <path d="M40,150 L160,150 L140,300 L60,300 Z" fill="#E76F51" stroke={S6_INK} strokeWidth="6" />
        <rect x="30" y="130" width="140" height="30" rx="5" fill="#F4A261" stroke={S6_INK} strokeWidth="6" />
      </g>

      {/* SCATTERED PAPERS (BOTTOM FILLER) */}
      <g stroke={S6_INK} strokeWidth="4">
        <g transform="translate(200, 1750) rotate(-15)">
          <rect x="0" y="0" width="120" height="160" fill={S6_PAPER} />
          <line x1="20" y1="30" x2="100" y2="30" />
          <line x1="20" y1="50" x2="80" y2="50" />
          <circle cx="90" cy="120" r="20" fill="#E63946" opacity="0.8" />
        </g>
        <g transform="translate(750, 1800) rotate(25)">
          <rect x="0" y="0" width="140" height="180" fill={S6_PAPER} />
          <line x1="20" y1="40" x2="120" y2="40" />
          <line x1="20" y1="60" x2="100" y2="60" />
          <line x1="20" y1="80" x2="110" y2="80" />
        </g>
        <g transform="translate(450, 1850) rotate(-5)">
          <rect x="0" y="0" width="130" height="170" fill="#FFF3B0" />
          <rect x="20" y="20" width="90" height="60" fill="#9A8C98" opacity="0.3" />
          <line x1="20" y1="100" x2="110" y2="100" />
          <line x1="20" y1="120" x2="90" y2="120" />
        </g>
      </g>

      {/* DESK (MOVED TO RIGHT BACKGROUND) */}
      <g transform="translate(850, 1050)">
        {/* Desk Legs */}
        <rect x="50" y="50" width="40" height="350" fill="#5C4033" stroke={S6_INK} strokeWidth="6" />
        <rect x="350" y="50" width="40" height="350" fill="#5C4033" stroke={S6_INK} strokeWidth="6" />
        {/* Desk Top */}
        <path d="M0,0 L440,0 L480,80 L-40,80 Z" fill={S6_DESK} stroke={S6_INK} strokeWidth="6" strokeLinejoin="round" />
        {/* Desk Drawer */}
        <rect x="120" y="80" width="200" height="60" fill="#704214" stroke={S6_INK} strokeWidth="6" />
        <circle cx="220" cy="110" r="10" fill={S6_GLOW} stroke={S6_INK} strokeWidth="4" />
      </g>

      {/* FULL CHARACTER (DETECTIVE) */}
      <g transform={`translate(750, ${950 + breatheY})`}>
        {/* Right Leg (Back) */}
        <rect x="10" y="250" width="35" height="200" fill="#3E2723" stroke={S6_INK} strokeWidth="6" />
        <path d="M10,450 L60,450 L60,470 L5,470 Z" fill="#1A1A1A" stroke={S6_INK} strokeWidth="6" strokeLinejoin="round" />
        
        {/* Left Leg (Front) */}
        <rect x="-45" y="250" width="35" height="210" fill="#3E2723" stroke={S6_INK} strokeWidth="6" />
        <path d="M-45,460 L10,460 L10,480 L-50,480 Z" fill="#1A1A1A" stroke={S6_INK} strokeWidth="6" strokeLinejoin="round" />

        {/* Coat / Torso */}
        <path d="M-70,30 C-80,150 -90,280 -100,320 L80,300 C70,150 60,30 60,30 Z" fill={S6_COAT} stroke={S6_INK} strokeWidth="6" strokeLinejoin="round" />
        
        {/* Belt / Details */}
        <path d="M-85,180 L70,170" stroke={S6_INK} strokeWidth="6" />
        <rect x="-20" y="160" width="30" height="30" fill="#B07D4B" stroke={S6_INK} strokeWidth="6" />

        {/* Collar & Tie */}
        <path d="M-40,30 L0,90 L40,30 Z" fill="#B07D4B" stroke={S6_INK} strokeWidth="6" strokeLinejoin="round" />
        <path d="M-10,70 L10,70 L15,140 L0,160 L-15,140 Z" fill="#9E2A2B" stroke={S6_INK} strokeWidth="4" strokeLinejoin="round" />

        {/* Left Arm (Resting) */}
        <path d="M50,40 C70,100 80,180 70,220" fill="none" stroke={S6_COAT} strokeWidth="35" strokeLinecap="round" />
        <path d="M50,40 C70,100 80,180 70,220" fill="none" stroke={S6_INK} strokeWidth="47" strokeLinecap="round" style={{ mixBlendMode: 'overlay' }} opacity="0.2" />
        <circle cx="70" cy="230" r="18" fill={S6_SKIN} stroke={S6_INK} strokeWidth="6" />

        {/* Head */}
        <circle cx="0" cy="-30" r="60" fill={S6_SKIN} stroke={S6_INK} strokeWidth="6" />
        {/* Face Details */}
        <path d="M-25,-40 Q-10,-50 5,-40" fill="none" stroke={S6_INK} strokeWidth="4" strokeLinecap="round" />
        <path d="M25,-40 Q10,-50 -5,-40" fill="none" stroke={S6_INK} strokeWidth="4" strokeLinecap="round" />
        <circle cx="-15" cy="-30" r="4" fill={S6_INK} />
        <circle cx="15" cy="-30" r="4" fill={S6_INK} />
        <path d="M0,-25 L-10,-5 L0,0" fill="none" stroke={S6_INK} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M-15,15 Q0,25 15,15" fill="none" stroke={S6_INK} strokeWidth="4" strokeLinecap="round" />

        {/* Hat */}
        <path d="M-80,-60 C-80,-80 80,-80 80,-60 C80,-40 -80,-40 -80,-60 Z" fill={S6_HAT} stroke={S6_INK} strokeWidth="6" />
        <path d="M-50,-70 C-50,-140 50,-140 50,-70 Z" fill={S6_HAT} stroke={S6_INK} strokeWidth="6" />
        <path d="M-50,-70 C-50,-90 50,-90 50,-70 Z" fill="#3E2723" stroke={S6_INK} strokeWidth="6" />

        {/* Right Arm (Holding Glass) - Grouped to prevent overlap issues */}
        <g transform={`translate(${hoverX}, ${hoverY})`}>
          {/* Arm Path */}
          <path d="M-60,40 C-120,80 -200,120 -260,150" fill="none" stroke={S6_COAT} strokeWidth="35" strokeLinecap="round" />
          <path d="M-60,40 C-120,80 -200,120 -260,150" fill="none" stroke={S6_INK} strokeWidth="47" strokeLinecap="round" style={{ mixBlendMode: 'overlay' }} opacity="0.2" />
          
          {/* Magnifying Glass & Spotlight */}
          <g transform="translate(-300, 150)">
            {/* Spotlight Cone */}
            <polygon 
              points="-50,50 50,50 150,400 -150,400" 
              fill="url(#s6_spotlight_grad)" 
              opacity={pulseGlow} 
              style={{ mixBlendMode: "screen" }} 
            />
            
            {/* Handle */}
            <rect x="20" y="20" width="24" height="80" rx="12" fill="#8B4513" stroke={S6_INK} strokeWidth="6" transform="rotate(-45)" />
            
            {/* Glass Rim */}
            <circle cx="0" cy="0" r="60" fill="#E0E1DD" stroke={S6_INK} strokeWidth="10" />
            <circle cx="0" cy="0" r="54" fill="none" stroke="#D4AF37" strokeWidth="6" />
            
            {/* Lens Reflection */}
            <circle cx="0" cy="0" r="50" fill="#00B4D8" opacity="0.2" />
            <path d="M-30,-30 Q0,-50 30,-30 Q0,-10 -30,-30 Z" fill="#FFFFFF" opacity="0.4" />
          </g>

          {/* Hand (Overlapping handle cleanly) */}
          <circle cx="-260" cy="150" r="20" fill={S6_SKIN} stroke={S6_INK} strokeWidth="6" />
        </g>
      </g>

      {/* HIGHLIGHTED CLUE (ON THE FLOOR) */}
      <g transform="translate(450, 1500)">
        {/* Glowing Aura */}
        <circle cx="0" cy="0" r="60" fill={S6_GLOW} opacity={pulseGlow * 0.5} filter="url(#s6_glow_filter)" />
        <circle cx="0" cy="0" r="30" fill={S6_GLOW} opacity={pulseGlow} filter="url(#s6_glow_filter)" />
        
        {/* Clue Document */}
        <rect x="-40" y="-50" width="80" height="100" fill={S6_PAPER} stroke={S6_INK} strokeWidth="6" transform="rotate(15)" />
        <g transform="rotate(15)">
          <line x1="-20" y1="-30" x2="20" y2="-30" stroke={S6_INK} strokeWidth="4" strokeLinecap="round" />
          <line x1="-20" y1="-10" x2="10" y2="-10" stroke={S6_INK} strokeWidth="4" strokeLinecap="round" />
          
          {/* The "Detail You Care About" - A bright golden key or gem on the paper */}
          <g transform="translate(0, 20) scale(1.2)" filter="url(#s6_glow_filter)">
            <circle cx="0" cy="-10" r="12" fill={S6_GLOW} stroke="#B8860B" strokeWidth="3" />
            <rect x="-4" y="0" width="8" height="20" fill={S6_GLOW} stroke="#B8860B" strokeWidth="3" />
            <rect x="4" y="10" width="8" height="4" fill={S6_GLOW} stroke="#B8860B" strokeWidth="3" />
            <rect x="4" y="16" width="8" height="4" fill={S6_GLOW} stroke="#B8860B" strokeWidth="3" />
          </g>
        </g>
      </g>

      {/* FLOATING DUST MOTES IN THE SPOTLIGHT */}
      <g>
        {Array.from({ length: 15 }).map((_, i) => {
          const x = 450 + hoverX + Math.sin(t * 1.2 + i * 4) * 120;
          const y = 1150 + hoverY + ((t * 50 + i * 30) % 350);
          const r = Math.abs(Math.sin(i * 3)) * 3 + 1;
          return (
            <circle 
              key={`dust-${i}`} 
              cx={x} 
              cy={y} 
              r={r} 
              fill={S6_GLOW} 
              opacity={0.3 + Math.sin(t * 3 + i) * 0.3} 
            />
          );
        })}
      </g>

    </g>
  );
};

// ================= SCENE 7 =================
const Scene7 = ({ localFrame, fps, durationFrames, progress, t }) => {
  // Colors
  const S7_C = {
    ink: '#1A1A1A',
    wall: '#4E342E',
    floor: '#3E2723',
    cabinetBase: '#8D6E63',
    cabinetFront: '#A1887F',
    cabinetShadow: '#795548',
    brain: '#F48FB1',
    brainShadow: '#D81B60',
    brainHighlight: '#FCE4EC',
    fileNormal: '#FFF8E1',
    fileTarget: '#FFD54F',
    glow: '#FFE082',
    white: '#FFFFFF',
    paper: '#F5F5F5'
  };

  // Animation calculations
  const hoverY = Math.sin(t * 3) * 15;
  const searchProgress = Math.min(progress * 1.5, 1);
  const drawerOpen = Math.sin(searchProgress * Math.PI / 2) * 80;
  const fileLift = progress > 0.4 ? Math.min((progress - 0.4) * 3, 1) * -120 : 0;
  const fileGlow = Math.sin(t * 6) * 0.2 + 0.8;

  return (
    <g id="scene7-filing-room">
      <defs>
        {/* Gradients */}
        <linearGradient id="s7_wall_grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#3E2723" />
          <stop offset="100%" stopColor={S7_C.wall} />
        </linearGradient>
        <linearGradient id="s7_floor_grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={S7_C.floor} />
          <stop offset="100%" stopColor="#261411" />
        </linearGradient>
        <linearGradient id="s7_light_beam" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={S7_C.glow} stopOpacity="0.4" />
          <stop offset="100%" stopColor={S7_C.glow} stopOpacity="0" />
        </linearGradient>

        {/* Glow Filter */}
        <filter id="s7_glow_filter" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="15" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
      </defs>

      {/* BACKGROUND OVERSCAN */}
      <rect x="-180" y="-180" width="1440" height="2280" fill={S7_C.wall} />

      {/* ENVIRONMENT */}
      {/* Wall */}
      <rect x="-180" y="-180" width="1440" height="1400" fill="url(#s7_wall_grad)" />
      
      {/* Floor */}
      <polygon points="-180,1220 1260,1220 1260,2280 -180,2280" fill="url(#s7_floor_grad)" />
      {/* Floor Perspective Lines */}
      {Array.from({ length: 8 }).map((_, i) => (
        <line key={`floor-${i}`} x1={-180 + i * 200} y1="1220" x2={-380 + i * 300} y2="2280" stroke={S7_C.ink} strokeWidth="4" opacity="0.3" />
      ))}
      <line x1="-180" y1="1220" x2="1260" y2="1220" stroke={S7_C.ink} strokeWidth="8" />

      {/* BACKGROUND CABINETS (Left and Right) */}
      <g opacity="0.8">
        {/* Left Cabinet */}
        <g transform="translate(0, 500)">
          <rect x="0" y="0" width="240" height="720" fill={S7_C.cabinetBase} stroke={S7_C.ink} strokeWidth="6" />
          {Array.from({ length: 4 }).map((_, i) => (
            <g key={`l-draw-${i}`} transform={`translate(20, ${20 + i * 170})`}>
              <rect x="0" y="0" width="200" height="150" fill={S7_C.cabinetFront} stroke={S7_C.ink} strokeWidth="4" />
              <rect x="60" y="20" width="80" height="30" fill={S7_C.cabinetShadow} stroke={S7_C.ink} strokeWidth="3" />
              <path d="M 80,70 L 120,70 L 120,90 L 80,90 Z" fill={S7_C.white} stroke={S7_C.ink} strokeWidth="3" />
            </g>
          ))}
        </g>
        {/* Right Cabinet */}
        <g transform="translate(860, 500)">
          <rect x="0" y="0" width="240" height="720" fill={S7_C.cabinetBase} stroke={S7_C.ink} strokeWidth="6" />
          {Array.from({ length: 4 }).map((_, i) => (
            <g key={`r-draw-${i}`} transform={`translate(20, ${20 + i * 170})`}>
              <rect x="0" y="0" width="200" height="150" fill={S7_C.cabinetFront} stroke={S7_C.ink} strokeWidth="4" />
              <rect x="60" y="20" width="80" height="30" fill={S7_C.cabinetShadow} stroke={S7_C.ink} strokeWidth="3" />
              <path d="M 80,70 L 120,70 L 120,90 L 80,90 Z" fill={S7_C.white} stroke={S7_C.ink} strokeWidth="3" />
            </g>
          ))}
        </g>
      </g>

      {/* MAIN CENTER CABINET */}
      <g transform="translate(320, 400)">
        <rect x="0" y="0" width="440" height="820" fill={S7_C.cabinetBase} stroke={S7_C.ink} strokeWidth="8" />
        
        {/* Drawers 1, 2 (Closed) */}
        {[0, 1].map(i => (
          <g key={`m-draw-${i}`} transform={`translate(20, ${20 + i * 160})`}>
            <rect x="0" y="0" width="400" height="140" fill={S7_C.cabinetFront} stroke={S7_C.ink} strokeWidth="6" />
            <rect x="150" y="20" width="100" height="30" fill={S7_C.cabinetShadow} stroke={S7_C.ink} strokeWidth="4" />
            <rect x="170" y="70" width="60" height="40" fill={S7_C.white} stroke={S7_C.ink} strokeWidth="4" />
          </g>
        ))}

        {/* Drawer 4, 5 (Closed) */}
        {[3, 4].map(i => (
          <g key={`m-draw-${i}`} transform={`translate(20, ${20 + i * 160})`}>
            <rect x="0" y="0" width="400" height="140" fill={S7_C.cabinetFront} stroke={S7_C.ink} strokeWidth="6" />
            <rect x="150" y="20" width="100" height="30" fill={S7_C.cabinetShadow} stroke={S7_C.ink} strokeWidth="4" />
            <rect x="170" y="70" width="60" height="40" fill={S7_C.white} stroke={S7_C.ink} strokeWidth="4" />
          </g>
        ))}

        {/* Drawer 3 (OPENING) */}
        <g transform={`translate(20, ${340 + drawerOpen})`}>
          {/* Drawer Inside/Depth */}
          <polygon points="0,0 40,-60 360,-60 400,0" fill={S7_C.cabinetShadow} stroke={S7_C.ink} strokeWidth="6" />
          
          {/* Normal Files inside */}
          {Array.from({ length: 8 }).map((_, i) => (
            <path key={`file-${i}`} d={`M ${50 + i * 35},-50 L ${80 + i * 35},-50 L ${90 + i * 35},-35 L ${110 + i * 35},-35 L ${110 + i * 35},0 L ${50 + i * 35},0 Z`} fill={S7_C.fileNormal} stroke={S7_C.ink} strokeWidth="3" />
          ))}

          {/* TARGET FILE (Glowing & Lifting) */}
          <g transform={`translate(180, ${-50 + fileLift})`}>
            {/* Glow Effect */}
            <path d="M 0,0 L 40,0 L 50,15 L 120,15 L 120,80 L 0,80 Z" fill={S7_C.fileTarget} filter="url(#s7_glow_filter)" opacity={fileGlow} />
            {/* File Shape */}
            <path d="M 0,0 L 40,0 L 50,15 L 120,15 L 120,80 L 0,80 Z" fill={S7_C.fileTarget} stroke={S7_C.ink} strokeWidth="5" strokeLinejoin="round" />
            {/* Label */}
            <g transform="translate(15, -60)">
              <rect x="0" y="0" width="90" height="40" fill={S7_C.white} stroke={S7_C.ink} strokeWidth="4" rx="6" />
              <text x="45" y="18" fill={S7_C.ink} fontSize="14" fontFamily="sans-serif" fontWeight="bold" textAnchor="middle">TARGET</text>
              <text x="45" y="32" fill={S7_C.ink} fontSize="12" fontFamily="sans-serif" fontWeight="bold" textAnchor="middle">DATA</text>
              <line x1="45" y1="40" x2="45" y2="60" stroke={S7_C.ink} strokeWidth="4" />
            </g>
          </g>

          {/* Drawer Front */}
          <rect x="0" y="0" width="400" height="140" fill={S7_C.cabinetFront} stroke={S7_C.ink} strokeWidth="6" />
          <rect x="150" y="20" width="100" height="30" fill={S7_C.cabinetShadow} stroke={S7_C.ink} strokeWidth="4" />
          <rect x="170" y="70" width="60" height="40" fill={S7_C.white} stroke={S7_C.ink} strokeWidth="4" />
        </g>
      </g>

      {/* ATMOSPHERIC LIGHTING */}
      <polygon points="-180,-180 600,-180 1000,2280 -180,2280" fill="url(#s7_light_beam)" style={{ mixBlendMode: 'screen' }} />

      {/* SCATTERED PAPERS (Unfocused Data) */}
      <g transform="translate(0, 1300)">
        <g transform="translate(200, 100) rotate(-15)">
          <rect x="0" y="0" width="80" height="100" fill={S7_C.paper} stroke={S7_C.ink} strokeWidth="4" />
          <line x1="15" y1="20" x2="65" y2="20" stroke={S7_C.ink} strokeWidth="3" />
          <line x1="15" y1="40" x2="50" y2="40" stroke={S7_C.ink} strokeWidth="3" />
        </g>
        <g transform="translate(850, 150) rotate(25)">
          <rect x="0" y="0" width="80" height="100" fill={S7_C.paper} stroke={S7_C.ink} strokeWidth="4" />
          <line x1="15" y1="20" x2="65" y2="20" stroke={S7_C.ink} strokeWidth="3" />
          <line x1="15" y1="40" x2="65" y2="40" stroke={S7_C.ink} strokeWidth="3" />
        </g>
        <g transform="translate(400, 250) rotate(5)">
          <rect x="0" y="0" width="80" height="100" fill={S7_C.paper} stroke={S7_C.ink} strokeWidth="4" />
          <line x1="15" y1="20" x2="45" y2="20" stroke={S7_C.ink} strokeWidth="3" />
        </g>
      </g>

      {/* CARTOON BRAIN WORKER */}
      <g transform={`translate(820, ${950 + hoverY})`}>
        {/* Shadow on Floor */}
        <ellipse cx="0" cy="350" rx="60" ry="20" fill={S7_C.ink} opacity="0.2" />

        {/* Legs */}
        <path d="M -35,110 L -40,190 L -20,190 L -15,110 Z" fill={S7_C.brainShadow} stroke={S7_C.ink} strokeWidth="4" strokeLinejoin="round" />
        <path d="M 15,110 L 20,190 L 40,190 L 35,110 Z" fill={S7_C.brainShadow} stroke={S7_C.ink} strokeWidth="4" strokeLinejoin="round" />
        {/* Shoes */}
        <path d="M -55,190 L -10,190 C -10,170 -55,170 -55,190 Z" fill={S7_C.ink} />
        <path d="M 10,190 L 55,190 C 55,170 10,170 10,190 Z" fill={S7_C.ink} />

        {/* Left Arm (Holding Magnifying Glass) */}
        <g transform="translate(-60, 40) rotate(15)">
          <path d="M 0,0 C -40,20 -60,60 -40,100 C -20,100 -40,60 15,10 Z" fill={S7_C.brainShadow} stroke={S7_C.ink} strokeWidth="4" strokeLinejoin="round" />
          {/* Magnifying Glass */}
          <g transform="translate(-35, 95) rotate(-30)">
            <line x1="0" y1="-20" x2="0" y2="40" stroke={S7_C.ink} strokeWidth="10" strokeLinecap="round" />
            <circle cx="0" cy="-40" r="30" fill="#E0F7FA" stroke={S7_C.ink} strokeWidth="8" />
            <path d="M -15,-55 Q 0,-65 15,-55" fill="none" stroke={S7_C.white} strokeWidth="4" strokeLinecap="round" />
          </g>
          {/* Hand */}
          <circle cx="-35" cy="95" r="16" fill={S7_C.brain} stroke={S7_C.ink} strokeWidth="4" />
        </g>

        {/* Brain Body */}
        <path d="M 0,-80 
                 C -60,-100 -120,-40 -90,20 
                 C -120,70 -70,130 -20,110 
                 C -20,140 20,140 20,110 
                 C 70,130 120,70 90,20 
                 C 120,-40 60,-100 0,-80 Z" 
              fill={S7_C.brain} stroke={S7_C.ink} strokeWidth="10" strokeLinejoin="round" />
        
        {/* Brain Folds (Details) */}
        <path d="M -60,-30 Q -20,-50 0,-20 T 60,-30" fill="none" stroke={S7_C.brainShadow} strokeWidth="8" strokeLinecap="round" />
        <path d="M -70,30 Q -40,10 -20,40" fill="none" stroke={S7_C.brainShadow} strokeWidth="8" strokeLinecap="round" />
        <path d="M 70,30 Q 40,10 20,40" fill="none" stroke={S7_C.brainShadow} strokeWidth="8" strokeLinecap="round" />
        <path d="M 0,-80 L 0,110" fill="none" stroke={S7_C.brainShadow} strokeWidth="8" strokeLinecap="round" opacity="0.5" />

        {/* Face */}
        <g transform="translate(-20, 20)">
          {/* Glasses */}
          <circle cx="-25" cy="0" r="20" fill={S7_C.white} stroke={S7_C.ink} strokeWidth="6" />
          <circle cx="25" cy="0" r="20" fill={S7_C.white} stroke={S7_C.ink} strokeWidth="6" />
          <line x1="-5" y1="0" x2="5" y2="0" stroke={S7_C.ink} strokeWidth="6" />
          {/* Eyes (Looking left at the file) */}
          <circle cx="-30" cy="0" r="6" fill={S7_C.ink} />
          <circle cx="20" cy="0" r="6" fill={S7_C.ink} />
          {/* Smile */}
          <path d="M -15,30 Q 0,45 15,30" fill="none" stroke={S7_C.ink} strokeWidth="6" strokeLinecap="round" />
        </g>

        {/* Right Arm (Reaching) */}
        <g transform="translate(60, 40) rotate(-20)">
          <path d="M 0,0 C 40,-20 80,-10 100,20 C 80,30 40,0 -10,15 Z" fill={S7_C.brainShadow} stroke={S7_C.ink} strokeWidth="4" strokeLinejoin="round" />
          {/* Hand */}
          <circle cx="100" cy="20" r="16" fill={S7_C.brain} stroke={S7_C.ink} strokeWidth="4" />
        </g>
      </g>

      {/* DUST MOTES IN LIGHT */}
      {Array.from({ length: 20 }).map((_, i) => {
        const x = ((i * 137) % 1000) + 100;
        const y = 1800 - (((t * 30 + i * 83) % 1800));
        const size = (i % 3) + 2;
        return (
          <circle key={`dust-${i}`} cx={x} cy={y} r={size} fill={S7_C.glow} opacity={0.3 + (i % 5) * 0.1} />
        );
      })}

    </g>
  );
};

export const SCENE_RENDERERS = [Scene0, Scene1, Scene2, Scene3, Scene4, Scene5, Scene6, Scene7];
