import React from 'react';
import { interpolate, spring } from 'remotion';
import { PuppetCharacter } from './PuppetCharacter.jsx';
import { FrontCartoonPuppet } from './FrontCartoonPuppet.jsx';
import { ClashSparks, STORY_GROUND_Y } from './ParametricSets.jsx';
import { ACCOUNT_MASCOTS, getMascotForAccount, CastShadow, StudioBackdrop25D, PresentationBoard, ComicBurst, SpeechBubble, FloatingParticles, MascotPuppet } from './Studio25DKit.jsx';

const INK = "#261D1A";
const HOST_ACCOUNT = "EPOCH";
const HOST_MASCOT = getMascotForAccount(HOST_ACCOUNT);
const CAST = {};

// ================= SCENE 0 =================
const Scene0 = ({ localFrame, fps, durationFrames, progress, t }) => {
  const s0_spring = (start, duration) =>
    spring({
      frame: localFrame - start,
      fps,
      config: { damping: 14, stiffness: 100 },
    });

  // Animation Timings
  const s0_strike1 = s0_spring(15, 10);
  const s0_strike2 = s0_spring(45, 10);
  const s0_boardPop = s0_spring(5, 12);

  // Colors from Assigned Palette (Atmospheric Stormy Sky & High Contrast)
  const s0_indigoDark = "#0F172A";
  const s0_indigoMid = "#1E1B4B";
  const s0_gold = "#FBBF24";
  const s0_sky = "#38BDF8";
  const s0_ink = "#0F172A";
  const s0_stormCloud = "#334155";
  const s0_flash = Math.sin(localFrame * 0.4) > 0.8 ? "#E0F2FE" : "#38BDF8";

  // Lightning Path Helper
  const s0_lightningPath = "M 40,20 L 110,90 L 70,150 L 150,240";

  return (
    <g>
      {/* Full overscan atmospheric stormy backdrop */}
      <rect x="-180" y="-180" width="1440" height="2280" fill={s0_indigoDark} />

      {/* Atmospheric Storm Clouds in Backdrop */}
      <g opacity={0.6} transform="translate(0, -50)">
        <ellipse cx={200} cy={150} rx={250} ry={90} fill={s0_stormCloud} />
        <ellipse cx={600} cy={120} rx={320} ry={110} fill={s0_stormCloud} />
        <ellipse cx={1000} cy={180} rx={280} ry={100} fill={s0_stormCloud} />
      </g>

      {/* 2.5D Studio Environment */}
      <StudioBackdrop25D
        wallTop={s0_indigoDark}
        wallBottom={s0_indigoMid}
        floorColor={s0_indigoDark}
        tileColor={s0_sky}
        groundY={1290}
        accentColor={s0_gold}
      />

      {/* Rain / Atmospheric Storm Particles */}
      <FloatingParticles frame={localFrame} count={16} color={s0_sky} />

      {/* Host Mascot - EPOCH (safely within face y = 640..1120 area) */}
      <CastShadow x={280} y={1340} rx={120} ry={30} opacity={0.25} />
      <MascotPuppet
        character={HOST_MASCOT}
        x={280}
        y={1340}
        scale={0.96}
        frame={localFrame}
        fps={fps}
        expression={progress > 0.5 ? "surprised" : "talking"}
        leftArm={progress > 0.4 ? "pointUp" : "wave"}
        rightArm="neutral"
        talking={progress < 0.9}
      />

      {/* Presentation Board (y = 440..1080 per rules, zero text overlap) */}
      <g transform={`translate(${465}, ${480}) scale(${s0_boardPop})`}>
        <PresentationBoard
          x={0}
          y={0}
          width={520}
          height={480}
          frame={localFrame}
          fps={fps}
          borderColor={s0_gold}
          title=""
          subtitle=""
        >
          {/* Target ground rod at bottom-right inside board */}
          <g transform="translate(400, 390)">
            <rect x={-8} y={-70} width={16} height={70} fill={s0_sky} rx={4} />
            <circle cx={0} cy={-75} r={7} fill={s0_gold} />
            <CastShadow x={0} y={0} rx={30} ry={8} opacity={0.3} />
          </g>

          {/* Strike 1: Mythic Strike */}
          <g transform="translate(140, 90)" opacity={s0_strike1}>
            <path
              d={s0_lightningPath}
              fill="none"
              stroke={s0_gold}
              strokeWidth={7}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>

          {/* Strike 2: The Physics Reality */}
          <g transform="translate(240, 110)" opacity={s0_strike2}>
            <path
              d={s0_lightningPath}
              fill="none"
              stroke={s0_flash}
              strokeWidth={9}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>

          {/* Clean, Non-Overlapping Header Typography Container */}
          <g transform="translate(30, 40)">
            {/* Background pill for maximum legibility */}
            <rect x={0} y={0} width={460} height={70} rx={12} fill="#0F172A" opacity={0.85} />
            <text x={20} y={28} fill={s0_gold} fontSize={22} fontWeight="bold" style={{ fontFamily: "sans-serif", letterSpacing: "1px" }}>
              LIGHTNING MYTH vs REALITY
            </text>
            <text x={20} y={52} fill={s0_sky} fontSize={16} fontWeight="600" style={{ fontFamily: "sans-serif" }}>
              {progress < 0.5 ? "Never strikes twice?" : "Physics says the exact opposite!"}
            </text>
          </g>
        </PresentationBoard>
      </g>

      {/* Speech Bubble positioned safely away from mascot face and board */}
      {progress > 0.7 && (
        <SpeechBubble
          x={280}
          y={1060}
          width={280}
          height={80}
          text="Wait, physics?!"
          tail="left"
        />
      )}
    </g>
  );
};

// ================= SCENE 1 =================
const Scene1 = ({ localFrame, fps, durationFrames, progress, t }) => {
  const s1_springVal = Math.max(0, Number(localFrame) || 0);
  const s1_animProgress = spring({ frame: s1_springVal, fps, config: { damping: 15 } });
  
  // Floating lightning path energy offset
  const s1_pulse = Math.sin(t * 8) * 6;

  return (
    <g>
      {/* Full overscan background */}
      <rect x="-180" y="-180" width="1440" height="2280" fill="#1E1B4B" />

      {/* 2.5D Studio Backdrop - Midnight Indigo & Warm Gold Palette */}
      <StudioBackdrop25D 
        wallTop="#1E1B4B" 
        wallBottom="#312E81" 
        floorColor="#0F172A" 
        tileColor="#334155" 
        groundY={1290} 
        accentColor="#FBBF24" 
      />

      {/* Presentation Board illustrating conductive path / cloud vs ground - cleanly centered in board area */}
      <PresentationBoard 
        x={360} 
        y={460} 
        width={620} 
        height={560} 
        frame={localFrame} 
        fps={fps} 
        borderColor="#FBBF24" 
        title="PATH PHYSICS" 
        subtitle="Tallest & Most Conductive"
      >
        {/* Animated Cloud & Ground Diagram - nicely centered inside board bounds with increased spacing */}
        <g transform="translate(65, 65)">
          {/* Cloud */}
          <path d="M 50 35 Q 75 10 105 30 Q 140 10 170 35 Q 200 20 220 50 Q 240 70 220 90 L 50 90 Z" fill="#38BDF8" opacity="0.85" />
          <text x="135" y="68" fill="#0F172A" fontSize="22" fontWeight="bold" textAnchor="middle">CLOUD</text>

          {/* Lightning Bolt Path */}
          <path 
            d={`M 135 90 L ${155 + s1_pulse} 160 L ${115 - s1_pulse} 230 L 145 310`} 
            fill="none" 
            stroke="#FBBF24" 
            strokeWidth="8" 
            strokeLinecap="round" 
            strokeLinejoin="round" 
          />

          {/* Tall Tower / Ground Path */}
          <rect x="110" y="240" width="70" height="90" fill="#1E293B" rx="6" />
          <polygon points="145,190 105,240 185,240" fill="#E2E8F0" />
          <CastShadow x={145} y={335} rx={50} ry={14} skewX={-24} opacity={0.35} />

          {/* Ground Line */}
          <line x1="20" y1="330" x2="470" y2="330" stroke="#94A3B8" strokeWidth="6" strokeLinecap="round" />
          <text x="245" y="380" fill="#F8FAFC" fontSize="20" fontWeight="bold" textAnchor="middle">Path of Least Resistance</text>
        </g>
      </PresentationBoard>

      {/* Host Mascot explaining the physics - kept securely in y=640..1120 range, well clear of captions and free of floating money */}
      <CastShadow x={220} y={1085} rx={65} ry={18} skewX={-24} opacity={0.32} />
      <MascotPuppet 
        character={HOST_MASCOT} 
        x={220} 
        y={1100} 
        scale={0.88} 
        frame={localFrame} 
        fps={fps} 
        expression="explaining" 
        leftArm="gestureUp" 
        rightArm="hip" 
        talking={true} 
      />

      {/* Floating Particles for atmosphere */}
      <FloatingParticles frame={localFrame} count={12} color="#38BDF8" />
    </g>
  );
};

// ================= SCENE 2 =================
const Scene2 = ({ localFrame, fps, durationFrames, progress, t }) => {
  const animProgress = Math.max(0, Number(localFrame) || 0);
  const popSpring = spring({ frame: animProgress, fps, config: { damping: 14, stiffness: 90 } });
  const pulseScale = 1 + 0.04 * Math.sin(t * 6);
  
  // Lightning flash opacity triggered dynamically
  const flashAlpha = Math.max(0, Math.sin(t * 12) > 0.7 ? 0.35 : 0.05);

  return (
    <g id="scene2_empire_state_strikes">
      <defs>
        <linearGradient id="s2_skyGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0B1329" />
          <stop offset="50%" stopColor="#1E293B" />
          <stop offset="100%" stopColor="#334155" />
        </linearGradient>
        <linearGradient id="s2_towerGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#1E293B" />
          <stop offset="50%" stopColor="#475569" />
          <stop offset="100%" stopColor="#0F172A" />
        </linearGradient>
        <linearGradient id="s2_spireGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#38BDF8" />
        </linearGradient>
        <filter id="s2_glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="16" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
        <clipPath id="s2_boardClip">
          <rect x="25" y="25" width="450" height="490" rx="20" />
        </clipPath>
      </defs>

      {/* Full overscan studio background */}
      <StudioBackdrop25D 
        wallTop="#0B1329" 
        wallBottom="#1E293B" 
        floorColor="#090D16" 
        tileColor="#1E293B" 
        groundY={1290} 
        accentColor="#38BDF8" 
      />

      {/* Ambient electrical particles in studio */}
      <FloatingParticles frame={animProgress} count={16} color="#38BDF8" />

      {/* Presentation Board positioned clearly in upper-right quadrant, perfectly containing artwork */}
      <PresentationBoard 
        x={500} 
        y={440} 
        width={500} 
        height={540} 
        frame={animProgress} 
        fps={fps} 
        borderColor="#38BDF8" 
        title="EMPIRE STATE" 
        subtitle="ANNUAL LIGHTNING"
      >
        {/* Artwork clipped cleanly inside board interior to prevent overflow */}
        <g clipPath="url(#s2_boardClip)">
          {/* Cartoon NY Skyline Night Backdrop */}
          <rect x="25" y="25" width="450" height="490" fill="url(#s2_skyGrad)" />
          
          {/* Lightning Flash Overlay */}
          <rect x="25" y="25" width="450" height="490" fill="#38BDF8" opacity={flashAlpha} style={{ mixBlendMode: 'screen' }} />

          {/* Distant skyline buildings */}
          <rect x="50" y="280" width="60" height="235" fill="#1E293B" opacity="0.7" />
          <rect x="120" y="240" width="70" height="275" fill="#1E293B" opacity="0.7" />
          <rect x="310" y="220" width="80" height="295" fill="#1E293B" opacity="0.7" />
          <rect x="400" y="270" width="55" height="245" fill="#1E293B" opacity="0.7" />

          {/* Styled Empire State Building Graphic - Scaled & Positioned safely inside */}
          <g transform="translate(250, 220) scale(0.78)">
            <CastShadow x={0} y={230} rx={60} ry={16} skewX={-20} opacity={0.4} />
            
            {/* Base tiers */}
            <path d="M-60,180 L60,180 L50,260 L-50,260 Z" fill="url(#s2_towerGrad)" stroke="#334155" strokeWidth="2" />
            <path d="M-45,100 L45,100 L40,180 L-40,180 Z" fill="url(#s2_towerGrad)" stroke="#334155" strokeWidth="2" />
            <path d="M-30,20 L30,20 L25,100 L-25,100 Z" fill="url(#s2_towerGrad)" stroke="#334155" strokeWidth="2" />
            
            {/* Tower upper section & Mooring mast */}
            <rect x="-16" y="-50" width="32" height="70" fill="url(#s2_towerGrad)" stroke="#334155" strokeWidth="2" />
            
            {/* Iconic Spire & Antenna */}
            <rect x="-4" y="-120" width="8" height="70" fill="#64748B" stroke="#94A3B8" strokeWidth="1.5" />
            <line x1="0" y1="-120" x2="0" y2="-175" stroke="url(#s2_spireGrad)" strokeWidth="4" strokeLinecap="round" filter="url(#s2_glow)" />

            {/* Glowing electrical tip */}
            <circle cx="0" cy="-175" r="7" fill="#38BDF8" filter="url(#s2_glow)" />

            {/* Animated Lightning Bolt striking the top spire */}
            <path 
              d={`M0,-230 L${12 + Math.sin(t*25)*8},-185 L-12,-165 L${18 + Math.cos(t*22)*6},-115 L-6,-100 L10,-45`} 
              stroke="#38BDF8" 
              strokeWidth="6" 
              fill="none" 
              strokeLinecap="round"
              strokeLinejoin="round"
              filter="url(#s2_glow)"
              opacity={0.9 + 0.1 * Math.sin(t*30)}
            />
            <path 
              d={`M0,-230 L${12 + Math.sin(t*25)*8},-185 L-12,-165 L${18 + Math.cos(t*22)*6},-115 L-6,-100 L10,-45`} 
              stroke="#FFFFFF" 
              strokeWidth="2" 
              fill="none" 
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>

          {/* Clean, Non-overlapping Stat Badge positioned neatly at bottom of board */}
          <g transform="translate(150, 435)">
            <rect x="0" y="0" width="200" height="50" rx="14" fill="#0F172A" stroke="#FBBF24" strokeWidth="3" />
            <text x="100" y="32" fill="#FBBF24" fontSize="26" fontWeight="800" textAnchor="middle" fontFamily="system-ui, sans-serif" letterSpacing="1px">
              25x / YEAR
            </text>
          </g>
        </g>
      </PresentationBoard>

      {/* Cast shadow for Mascot */}
      <CastShadow x={280} y={1290} rx={50} ry={16} skewX={-24} opacity={0.3} />

      {/* Account Host Mascot in left zone, facing board */}
      <MascotPuppet 
        character={HOST_MASCOT} 
        x={280} 
        y={1340} 
        scale={0.94 * popSpring} 
        frame={animProgress} 
        fps={fps} 
        expression="curious" 
        leftArm="hips" 
        rightArm="point" 
        leftHeld="none" 
        rightHeld="none" 
        talking={true} 
      />

      {/* Dynamic Comic Burst safely positioned away from board/faces */}
      <g transform={`translate(160, 520) scale(${pulseScale})`}>
        <ComicBurst 
          x={0} 
          y={0} 
          text="ZAP!" 
          fill="#38BDF8" 
          textColor="#0F172A" 
          frame={animProgress} 
          fps={fps} 
        />
      </g>
    </g>
  );
};

// ================= SCENE 3 =================
const Scene3 = ({ localFrame, fps, durationFrames, progress, t }) => {
  const safeFrame = Math.max(0, Number(localFrame) || 0);
  const entrySpring = spring({ frame: safeFrame, fps, config: { damping: 15 } });

  // Smooth floating motion
  const boardY = interpolate(entrySpring, [0, 1], [40, 0]);
  const highlightPulse = Math.sin(safeFrame * 0.08) * 0.15 + 0.85;

  // Reveal animations for idiom comparison cards
  const idiomCardAlpha = interpolate(progress, [0.08, 0.25], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const ruleCardAlpha = interpolate(progress, [0.3, 0.48], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <g transform={`translate(0, ${boardY})`}>
      {/* Full Overscan Studio Background */}
      <rect x="-180" y="-180" width="1440" height="2280" fill="#0B1120" />

      {/* 2.5D Midnight Indigo & Warm Gold Backdrop */}
      <StudioBackdrop25D
        wallTop="#0F172A"
        wallBottom="#1E1B4B"
        floorColor="#090D1A"
        tileColor="#1E293B"
        groundY={1280}
        accentColor="#F59E0B"
      />

      {/* Subtle Floating Ambient Particles */}
      <FloatingParticles frame={safeFrame} count={12} color="#FBBF24" />

      {/* Main Educational Presentation Board */}
      <PresentationBoard
        x={450}
        y={450}
        width={560}
        height={560}
        frame={safeFrame}
        fps={fps}
        borderColor="#F59E0B"
        title="HISTORICAL ETYMOLOGY"
        subtitle="ORIGIN OF THE LIGHTNING IDIOM"
      >
        <g transform="translate(30, 95)">
          {/* Historical Context Quote Box */}
          <rect
            x="0"
            y="0"
            width="500"
            height="86"
            rx="14"
            fill="#1E1B4B"
            fillOpacity="0.8"
            stroke="#6366F1"
            strokeWidth="1.5"
          />
          <text
            x="32"
            y="36"
            fill="#FBBF24"
            fontSize="36"
            fontFamily="Georgia, serif"
            fontWeight="bold"
          >
            “
          </text>
          <text
            x="60"
            y="38"
            fill="#F8FAFC"
            fontSize="18"
            fontWeight="700"
            fontFamily="system-ui, sans-serif"
          >
            Lightning never strikes twice
          </text>
          <text
            x="60"
            y="64"
            fill="#94A3B8"
            fontSize="14"
            fontWeight="500"
            fontFamily="system-ui, sans-serif"
          >
            Coined as 19th-century folk poetry for extreme rarity
          </text>

          {/* Section 1: Figure of Speech (Intended Meaning) */}
          <g
            transform="translate(0, 106)"
            opacity={idiomCardAlpha}
          >
            <rect
              x="0"
              y="0"
              width="500"
              height="136"
              rx="14"
              fill="#064E3B"
              fillOpacity="0.45"
              stroke="#10B981"
              strokeWidth="2"
            />
            {/* Visual Icon: Four Leaf Clover / Luck Emblem */}
            <circle cx="56" cy="68" r="32" fill="#047857" fillOpacity="0.6" stroke="#34D399" strokeWidth="2" />
            <path
              d="M56 48 C50 42 42 50 48 56 C42 62 50 70 56 64 C62 70 70 62 64 56 C70 50 62 42 56 48 Z"
              fill="#34D399"
              transform="scale(1.25) translate(-11, -9)"
            />
            {/* Details */}
            <text
              x="108"
              y="45"
              fill="#34D399"
              fontSize="13"
              fontWeight="800"
              letterSpacing="1.5"
              fontFamily="system-ui, sans-serif"
            >
              ORIGINAL FUNCTION
            </text>
            <text
              x="108"
              y="74"
              fill="#ECFDF5"
              fontSize="20"
              fontWeight="800"
              fontFamily="system-ui, sans-serif"
            >
              Poetic Figure of Speech
            </text>
            <text
              x="108"
              y="102"
              fill="#A7F3D0"
              fontSize="14"
              fontWeight="500"
              fontFamily="system-ui, sans-serif"
            >
              Used strictly to describe freak, once-in-a-lifetime luck.
            </text>
          </g>

          {/* Section 2: Not A Weather Rule */}
          <g
            transform="translate(0, 260)"
            opacity={ruleCardAlpha}
          >
            <rect
              x="0"
              y="0"
              width="500"
              height="136"
              rx="14"
              fill="#450A0A"
              fillOpacity="0.4"
              stroke="#EF4444"
              strokeWidth="2"
            />
            {/* Visual Icon: Crossed-out Storm Cloud */}
            <circle cx="56" cy="68" r="32" fill="#7F1D1D" fillOpacity="0.6" stroke="#F87171" strokeWidth="2" />
            <g transform="translate(42, 54)">
              <path
                d="M7 19 A6 6 0 0 1 12 10 A8 8 0 0 1 24 12 A6 6 0 0 1 23 22 Z"
                fill="#FCA5A5"
              />
              <line
                x1="2"
                y1="2"
                x2="26"
                y2="26"
                stroke="#EF4444"
                strokeWidth="3.5"
                strokeLinecap="round"
              />
            </g>
            {/* Details */}
            <text
              x="108"
              y="45"
              fill="#F87171"
              fontSize="13"
              fontWeight="800"
              letterSpacing="1.5"
              fontFamily="system-ui, sans-serif"
            >
              POPULAR MISCONCEPTION
            </text>
            <text
              x="108"
              y="74"
              fill="#FFF1F2"
              fontSize="20"
              fontWeight="800"
              fontFamily="system-ui, sans-serif"
            >
              Not a Law of Meteorology
            </text>
            <text
              x="108"
              y="102"
              fill="#FECDD3"
              fontSize="14"
              fontWeight="500"
              fontFamily="system-ui, sans-serif"
            >
              Atmospheric physics has no memory of prior discharges.
            </text>
          </g>

          {/* Bottom Clarification Footer */}
          <g transform="translate(0, 412)">
            <rect
              x="0"
              y="0"
              width="500"
              height="38"
              rx="8"
              fill="#1E293B"
              fillOpacity="0.6"
              stroke="#475569"
              strokeWidth="1"
            />
            <text
              x="250"
              y="24"
              fill="#CBD5E1"
              fontSize="13"
              fontWeight="600"
              textAnchor="middle"
              fontFamily="system-ui, sans-serif"
            >
              Historical folklore often turns linguistic metaphors into false myths
            </text>
          </g>
        </g>
      </PresentationBoard>

      {/* Host Mascot Grounded and Presenting Cleanly on the Left */}
      <g>
        <CastShadow x={220} y={1280} rx={90} ry={22} skewX={-15} opacity={0.35} />
        <MascotPuppet
          character={HOST_MASCOT}
          x={220}
          y={1295}
          scale={0.92}
          frame={safeFrame}
          fps={fps}
          expression="explaining"
          leftArm="hip"
          rightArm="point"
          leftHeld="none"
          rightHeld="none"
          talking={true}
        />
      </g>
    </g>
  );
};

// ================= SCENE 4 =================
const Scene4 = ({ localFrame, fps, durationFrames, progress, t }) => {
  const s4_spring = (delay, config = {}) => spring({ 
    frame: Math.max(0, localFrame - delay), 
    fps, 
    config: { damping: 12, stiffness: 100, ...config } 
  });

  const s4_cycle = localFrame % 24;
  const s4_isStriking = s4_cycle < 7;
  const s4_flicker = s4_isStriking ? (Math.sin(localFrame * 35) > 0 ? 1 : 0.4) : 0;
  const s4_strikeCount = Math.min(3, Math.floor(localFrame / 20) + 1);

  const S4_COLORS = {
    bgDark: "#0B0F19",
    wallTop: "#0F172A",
    wallBottom: "#1E1B4B",
    floor: "#090B14",
    gridTile: "#13172E",
    accent: "#F59E0B",
    gold: "#FBBF24",
    bolt: "#FEF08A",
    sky: "#38BDF8",
    ink: "#0F172A",
    cardBg: "#0F172A",
    cardBorder: "#334155"
  };

  const s4_boardEntrance = interpolate(s4_spring(4), [0, 1], [40, 0]);
  const s4_charEntrance = interpolate(s4_spring(8), [0, 1], [60, 0]);

  return (
    <g>
      <rect x="-180" y="-180" width="1440" height="2280" fill={S4_COLORS.bgDark} />

      <StudioBackdrop25D 
        wallTop={S4_COLORS.wallTop} 
        wallBottom={S4_COLORS.wallBottom} 
        floorColor={S4_COLORS.floor} 
        tileColor={S4_COLORS.gridTile} 
        groundY={1270} 
        accentColor={S4_COLORS.accent} 
      />

      <FloatingParticles frame={localFrame} count={16} color={S4_COLORS.gold} />

      {s4_isStriking && (
        <rect 
          x="-180" 
          y="-180" 
          width="1440" 
          height="2280" 
          fill={S4_COLORS.sky} 
          opacity={0.07 * s4_flicker} 
        />
      )}

      {/* Presentation Board - Left Side, widened to prevent text cut-off */}
      <g transform={`translate(0, ${s4_boardEntrance})`}>
        <PresentationBoard 
          x={60} 
          y={440} 
          width={620} 
          height={560} 
          frame={localFrame} 
          fps={fps} 
          borderColor={S4_COLORS.gold} 
          title="REPEAT STRIKES" 
          subtitle="TALL STRUCTURES & RODS"
        >
          <rect 
            x="20" 
            y="85" 
            width="580" 
            height="445" 
            rx="16" 
            fill={S4_COLORS.cardBg} 
            stroke={S4_COLORS.cardBorder} 
            strokeWidth="2" 
          />
          
          <path 
            d="M 20 180 L 600 180 M 20 280 L 600 280 M 20 380 L 600 380" 
            stroke="#1E293B" 
            strokeWidth="1.5" 
            strokeDasharray="4 4" 
          />

          <g transform="translate(60, 100)">
            <path 
              d="M 20 45 Q 40 15 70 25 Q 95 5 130 18 Q 165 5 190 28 Q 220 20 235 45 Z" 
              fill="#1E293B" 
              stroke="#475569" 
              strokeWidth="3" 
            />
            <path 
              d="M 180 50 Q 200 25 230 35 Q 255 15 290 28 Q 320 20 340 50 Z" 
              fill="#334155" 
              stroke="#475569" 
              strokeWidth="2" 
              opacity="0.8" 
            />
          </g>

          <polygon 
            points="355,520 455,520 430,250 380,250" 
            fill="#1E1B4B" 
            stroke={S4_COLORS.sky} 
            strokeWidth="3" 
          />
          
          <line x1="367" y1="320" x2="443" y2="320" stroke="#312E81" strokeWidth="3" />
          <line x1="373" y1="390" x2="437" y2="390" stroke="#312E81" strokeWidth="3" />
          <line x1="377" y1="460" x2="433" y2="460" stroke="#312E81" strokeWidth="3" />

          {[270, 310, 350, 390, 430, 470].map((wy, idx) => (
            <g key={idx}>
              <rect x="393" y={wy} width="10" height="18" rx="2" fill={S4_COLORS.gold} opacity={0.7} />
              <rect x="409" y={wy} width="10" height="18" rx="2" fill={S4_COLORS.gold} opacity={0.7} />
            </g>
          ))}

          <rect x="402" y="190" width="6" height="60" fill="#94A3B8" />
          <line x1="405" y1="135" x2="405" y2="190" stroke={S4_COLORS.gold} strokeWidth="4" strokeLinecap="round" />
          <circle cx="405" cy="135" r="5" fill={S4_COLORS.bolt} filter="drop-shadow(0 0 6px #FBBF24)" />

          {s4_isStriking && (
            <g opacity={s4_flicker}>
              <path 
                d="M 150,135 L 230,210 L 205,245 L 405,135" 
                fill="none" 
                stroke={S4_COLORS.bolt} 
                strokeWidth="6" 
                strokeLinecap="round" 
                filter="drop-shadow(0 0 10px #FBBF24)" 
              />
              <path 
                d="M 300,130 L 335,175 L 320,195 L 405,135" 
                fill="none" 
                stroke={S4_COLORS.sky} 
                strokeWidth="4" 
                strokeLinecap="round" 
              />
              <circle cx="405" cy="135" r="18" fill={S4_COLORS.bolt} opacity={0.8} />
              <circle cx="405" cy="135" r="32" fill={S4_COLORS.gold} opacity={0.35} />
            </g>
          )}

          <g transform="translate(45, 450)">
            <rect x="0" y="0" width="160" height="42" rx="10" fill="#1E1B4B" stroke={S4_COLORS.gold} strokeWidth="2" />
            <circle cx="22" cy="21" r="7" fill={s4_isStriking ? "#EF4444" : "#10B981"} />
            <text x="38" y="26" fill="#FFFFFF" fontSize="15" fontWeight="bold" fontFamily="sans-serif">
              STRIKES: {s4_strikeCount}x
            </text>
          </g>
        </PresentationBoard>
      </g>

      <g transform={`scale(${s4_spring(12)})`} style={{ transformOrigin: '760px 480px' }}>
        <SpeechBubble 
          x={700} 
          y={470} 
          width={260} 
          height={90} 
          text="REPEAT TARGET!" 
          tail="left" 
        />
      </g>

      {s4_isStriking && (
        <ComicBurst 
          x={490} 
          y={570} 
          text="ZAP!" 
          fill={S4_COLORS.gold} 
          textColor={S4_COLORS.ink} 
          frame={localFrame} 
          fps={fps} 
        />
      )}

      {/* Mascot Character - Right Side, positioned safely away from board/bubbles */}
      <g transform={`translate(0, ${s4_charEntrance})`}>
        <CastShadow x={860} y={1270} rx={110} ry={26} skewX={-15} opacity={0.3} />
        <MascotPuppet 
          character={HOST_MASCOT} 
          x={860} 
          y={1300} 
          scale={0.92} 
          frame={localFrame} 
          fps={fps} 
          expression="surprised" 
          leftArm="point_left" 
          rightArm="waist" 
          talking={true} 
        />
      </g>
    </g>
  );
};

export const SCENE_RENDERERS = [Scene0, Scene1, Scene2, Scene3, Scene4];
