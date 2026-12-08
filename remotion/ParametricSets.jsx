import React from 'react';
import { interpolate } from 'remotion';

const INK = '#4A3B32';
const SW = 4;

/**
 * Full-bleed 1080x1920 Pastel Flat-Vector Architectural Sets (with overscan bleed -160..1240 x -160..2080
 * so smooth camera pans/zooms NEVER expose blank edges!).
 * Ground walking plane is mathematically locked to groundY = 1520 across every set.
 */
export const STORY_GROUND_Y = 1520;

export const ParametricSet = ({
  setId = 'nordic_battlefield',
  lighting = 'day', // day | dusk | night | warm_spotlight | shock_dim
  frame = 0,
  fps = 30,
  curtainOpen = 0, // 0..1 for opera stage curtains
  extraProps = {}
}) => {
  const t = frame / fps;

  const renderSetGeometry = () => {
    // 1. NORDIC BATTLEFIELD / FJORD COASTLINE (Viking Myth & Combat scenes)
    if (setId === 'nordic_battlefield') {
      const cloudDrift = (t * 14) % 240;
      return (
        <g>
          {/* Pastel sky */}
          <rect x="-180" y="-180" width="1440" height="1720" fill="#ECE2D0" />
          <ellipse cx="540" cy="540" rx="680" ry="380" fill="#F6EFE2" opacity="0.65" />

          {/* Soft drifting clouds */}
          <g transform={`translate(${(-60 + cloudDrift).toFixed(1)}, 0)`} opacity="0.72">
            <path d="M 80 420 Q 120 370 185 385 Q 230 345 290 385 Q 345 385 350 425 Z" fill="#FAF6EE" stroke={INK} strokeWidth="2.6" opacity="0.55" />
            <path d="M 680 340 Q 725 295 790 315 Q 845 280 905 320 Q 950 325 948 355 Z" fill="#FAF6EE" stroke={INK} strokeWidth="2.6" opacity="0.55" />
          </g>

          {/* Distant Nordic fjord mountains */}
          <path
            d="M -180 1120 L 60 760 L 290 980 L 560 690 L 820 960 L 1060 740 L 1260 1080 L 1260 1560 L -180 1560 Z"
            fill="#C7CFCB"
            stroke={INK}
            strokeWidth={SW}
            strokeLinejoin="round"
          />
          {/* Snow mountain caps */}
          <polygon points="560,690 488,772 536,762 566,784 610,758 632,772" fill="#F8F5EE" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
          <polygon points="60,760 8,832 54,820 90,838 116,826" fill="#F8F5EE" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />

          {/* Mid-distance rolling Nordic hills & pine silhouettes */}
          <path
            d="M -180 1230 Q 220 1110 580 1200 T 1260 1170 L 1260 1560 L -180 1560 Z"
            fill="#B7C4A8"
            stroke={INK}
            strokeWidth={SW}
          />
          {/* Viking wooden longship mast hint on far fjord */}
          <g transform="translate(880, 1140)" opacity="0.82">
            <path d="M -55 24 Q 0 54 68 20 Q 52 52 0 52 Q -46 52 -55 24 Z" fill="#8C6245" stroke={INK} strokeWidth="3.2" />
            <line x1="6" y1="26" x2="6" y2="-48" stroke={INK} strokeWidth="3.5" />
            <path d="M 6 -44 Q 44 -20 14 4 L -26 4 Q -10 -20 6 -44 Z" fill="#D4745E" stroke={INK} strokeWidth="3" />
          </g>

          {/* Wooden shield posts on sides */}
          <g transform="translate(86, 1340)">
            <rect x="-10" y="0" width="20" height="190" rx="5" fill="#9A7254" stroke={INK} strokeWidth={SW} />
            <circle cx="0" cy="40" r="46" fill="#C97C5D" stroke={INK} strokeWidth={SW} />
            <circle cx="0" cy="40" r="14" fill="#B8C4CF" stroke={INK} strokeWidth="3.4" />
          </g>
          <g transform="translate(996, 1348)">
            <rect x="-10" y="0" width="20" height="184" rx="5" fill="#9A7254" stroke={INK} strokeWidth={SW} />
            <circle cx="0" cy="36" r="42" fill="#7D96A8" stroke={INK} strokeWidth={SW} />
            <circle cx="0" cy="36" r="13" fill="#D99B52" stroke={INK} strokeWidth="3.4" />
          </g>

          {/* Ground plane locked at y = 1520 */}
          <rect x="-180" y={STORY_GROUND_Y - 12} width="1440" height="580" fill="#D7C3A3" stroke={INK} strokeWidth={SW} />
          {/* Subtle cobblestones / earth texture ovals */}
          {[90, 270, 460, 680, 860, 1020].map((gx, i) => (
            <ellipse key={gx} cx={gx} cy={STORY_GROUND_Y + 66 + (i % 2) * 34} rx={48 + (i % 3) * 14} ry="14" fill="#C4AD8B" opacity="0.55" />
          ))}
        </g>
      );
    }

    // 2. ARCHAEOLOGY EXCAVATION SITE (Scandinavian dig site — ZERO horned helmets found!)
    if (setId === 'archaeology_dig') {
      const shimmer = 0.5 + Math.sin(t * 5) * 0.35;
      return (
        <g>
          {/* Bright pastel morning sky */}
          <rect x="-180" y="-180" width="1440" height="1720" fill="#EFE7D6" />
          {/* Gentle green countryside hills (echoing frame_10) */}
          <path d="M -180 1160 Q 280 990 660 1130 T 1260 1070 L 1260 1560 L -180 1560 Z" fill="#C5D1B8" stroke={INK} strokeWidth={SW} />
          <path d="M -180 1280 Q 420 1190 880 1260 L 1260 1240 L 1260 1560 L -180 1560 Z" fill="#B5C4A5" stroke={INK} strokeWidth={SW} />

          {/* Wooden excavation awning / canvas canopy on left */}
          <g transform="translate(80, 740)">
            <line x1="40" y1="60" x2="40" y2="780" stroke="#8C6245" strokeWidth="14" strokeLinecap="round" />
            <line x1="360" y1="90" x2="360" y2="780" stroke="#8C6245" strokeWidth="14" strokeLinecap="round" />
            <path d="M -20 80 L 420 110 L 380 40 L 10 14 Z" fill="#D98B62" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
          </g>

          {/* Museum / Field Research Display Board on right showing "0 HORNED HELMETS" visually */}
          <g transform="translate(690, 960)">
            <line x1="56" y1="220" x2="40" y2="560" stroke="#8C6245" strokeWidth="12" strokeLinecap="round" />
            <line x1="256" y1="220" x2="272" y2="560" stroke="#8C6245" strokeWidth="12" strokeLinecap="round" />
            <rect x="20" y="16" width="272" height="224" rx="18" fill="#FAF5EB" stroke={INK} strokeWidth="5" />
            <rect x="34" y="30" width="244" height="196" rx="12" fill="#EFE4D2" stroke={INK} strokeWidth="2.8" />
            {/* Crossed-out horned helmet silhouette on field clipboard */}
            <g transform="translate(156, 134) scale(0.9)">
              <path d="M -32 -14 C -62 -24, -68 -54, -50 -74 C -44 -54, -34 -36, -20 -26 Z" fill="#E6D5B8" stroke={INK} strokeWidth="3.6" />
              <path d="M 32 -14 C 62 -24, 68 -54, 50 -74 C 44 -54, 34 -36, 20 -26 Z" fill="#E6D5B8" stroke={INK} strokeWidth="3.6" />
              <path d="M -36 10 A 36 36 0 0 1 36 10 Z" fill="#8C9AAA" stroke={INK} strokeWidth="3.6" />
              {/* Bold red slash */}
              <circle cx="0" cy="-14" r="60" fill="none" stroke="#D9534F" strokeWidth="8" />
              <line x1="-42" y1="-56" x2="42" y2="28" stroke="#D9534F" strokeWidth="9" strokeLinecap="round" />
            </g>
            <text x="156" y="214" textAnchor="middle" fill="#B84A39" fontSize="26" fontWeight="900" fontFamily="'Segoe UI', Arial, sans-serif">0 FOUND</text>
          </g>

          {/* Ground plane locked at y = 1520 with excavated soil pit in center */}
          <rect x="-180" y={STORY_GROUND_Y - 12} width="1440" height="580" fill="#D5C2A3" stroke={INK} strokeWidth={SW} />
          {/* Soil excavation pit & grid stakes */}
          <path d="M 270 1510 Q 540 1472 810 1510 L 850 1630 Q 540 1665 230 1630 Z" fill="#9E7E5D" stroke={INK} strokeWidth={SW} />
          <path d="M 320 1538 Q 540 1516 760 1538 L 785 1612 Q 540 1632 295 1612 Z" fill="#7D5E42" stroke={INK} strokeWidth="3.2" />
          {/* Smooth iron cap relic glinting half-buried in the earth */}
          <g transform="translate(550, 1554)">
            <path d="M -52 16 A 52 44 0 0 1 52 16 Z" fill="#7C8C9E" stroke={INK} strokeWidth={SW} />
            <rect x="-54" y="8" width="108" height="12" rx="4" fill="#C68B59" stroke={INK} strokeWidth="3.4" />
            <path d="M -22 -14 L -18 -24 L -14 -14 L -4 -10 L -14 -6 L -18 4 L -22 -6 L -32 -10 Z" fill="#FDE68A" opacity={shimmer} />
          </g>
          {/* Wooden grid stakes & string */}
          <rect x="242" y="1450" width="14" height="90" rx="3" fill="#8C6245" stroke={INK} strokeWidth="3.4" />
          <rect x="822" y="1450" width="14" height="90" rx="3" fill="#8C6245" stroke={INK} strokeWidth="3.4" />
          <line x1="252" y1="1468" x2="826" y2="1468" stroke="#FAF6EE" strokeWidth="3.5" strokeDasharray="10 8" />
        </g>
      );
    }

    // 3. 1876 OPERA COSTUME WORKSHOP (Cozy warm pastel interior echoing frame_01!)
    if (setId === 'opera_backstage_1876') {
      const lampPulse = 0.55 + Math.sin(t * 4.5) * 0.12;
      return (
        <g>
          {/* Warm cream-parchment interior wall */}
          <rect x="-180" y="-180" width="1440" height="1720" fill="#EDE1CA" />
          {/* Subtle wood wainscot paneling */}
          <rect x="-180" y="1140" width="1440" height="380" fill="#DECBA8" stroke={INK} strokeWidth={SW} />
          <line x1="-180" y1="1140" x2="1260" y2="1140" stroke="#9B7553" strokeWidth="14" />

          {/* Tall arched 1876 atelier window on left */}
          <g transform="translate(84, 520)">
            <rect x="0" y="0" width="270" height="420" rx="18" fill="#C8DCE4" stroke="#8C6245" strokeWidth="16" />
            <rect x="0" y="0" width="270" height="420" rx="18" fill="none" stroke={INK} strokeWidth={SW} />
            <line x1="135" y1="0" x2="135" y2="420" stroke="#8C6245" strokeWidth="10" />
            <line x1="0" y1="210" x2="270" y2="210" stroke="#8C6245" strokeWidth="10" />
            {/* Draped crimson curtain */}
            <path d="M -18 -14 L 84 -14 Q 44 170 8 426 L -18 426 Z" fill="#B8564B" stroke={INK} strokeWidth={SW} />
            <rect x="-28" y="-26" width="326" height="16" rx="8" fill="#7D5A44" stroke={INK} strokeWidth={SW} />
          </g>

          {/* Hanging shelf with paint pots, spools & 1876 calendar plaque (echoing frame_01 shelf!) */}
          <g transform="translate(470, 560)">
            <rect x="0" y="110" width="460" height="18" rx="6" fill="#8C6245" stroke={INK} strokeWidth={SW} />
            {/* 1876 framed year plaque */}
            <rect x="30" y="-10" width="166" height="106" rx="12" fill="#B84A39" stroke="#D99B52" strokeWidth="7" />
            <rect x="30" y="-10" width="166" height="106" rx="12" fill="none" stroke={INK} strokeWidth="3.5" />
            <text x="113" y="58" textAnchor="middle" fill="#FEF3C7" fontSize="50" fontWeight="900" fontFamily="Georgia, serif">1876</text>
            {/* Fabric rolls & ink jar */}
            <rect x="236" y="42" width="48" height="68" rx="10" fill="#7E96AB" stroke={INK} strokeWidth={SW} />
            <rect x="304" y="26" width="44" height="84" rx="10" fill="#C97C5D" stroke={INK} strokeWidth={SW} />
            <circle cx="394" cy="76" r="34" fill="#D9B36C" stroke={INK} strokeWidth={SW} />
          </g>

          {/* Warm glowing gas wall sconce */}
          <g transform="translate(970, 760)">
            <circle cx="0" cy="-14" r="105" fill="#FDE68A" opacity={lampPulse * 0.45} />
            <rect x="-8" y="0" width="16" height="44" rx="4" fill="#7D5A44" stroke={INK} strokeWidth="3.4" />
            <path d="M -24 -42 L 24 -42 L 16 4 L -16 4 Z" fill="#FEF08A" stroke={INK} strokeWidth={SW} />
          </g>

          {/* ARTIST WOODEN EASEL WITH LIVE HORNED HELMET SKETCH (Center-Right focal prop!) */}
          <g transform="translate(690, 960)">
            {/* Tripod legs */}
            <line x1="20" y1="80" x2="-36" y2="558" stroke="#8C6245" strokeWidth="18" strokeLinecap="round" />
            <line x1="160" y1="80" x2="216" y2="558" stroke="#8C6245" strokeWidth="18" strokeLinecap="round" />
            <line x1="90" y1="40" x2="90" y2="540" stroke="#754F36" strokeWidth="16" strokeLinecap="round" />
            {/* Parchment canvas */}
            <rect x="-24" y="44" width="228" height="278" rx="10" fill="#FAF3E3" stroke={INK} strokeWidth="5" />
            <rect x="-36" y="316" width="252" height="18" rx="6" fill="#8C6245" stroke={INK} strokeWidth={SW} />
            {/* Drawn horned opera helmet sketch on the easel! */}
            <g transform="translate(90, 200) scale(1.12)">
              <path d="M -32 -14 C -62 -22, -70 -56, -50 -78 C -42 -56, -32 -38, -20 -26 Z" fill="#F2E2C4" stroke={INK} strokeWidth="3.8" strokeLinejoin="round" />
              <path d="M 32 -14 C 62 -22, 70 -56, 50 -78 C 42 -56, 32 -38, 20 -26 Z" fill="#F2E2C4" stroke={INK} strokeWidth="3.8" strokeLinejoin="round" />
              <path d="M -36 14 A 36 36 0 0 1 36 14 Z" fill="#8594A6" stroke={INK} strokeWidth="3.8" />
              <rect x="-38" y="8" width="76" height="10" rx="4" fill="#D99B52" stroke={INK} strokeWidth="3.2" />
              {/* Pencil sketch guidelines */}
              <line x1="-68" y1="38" x2="68" y2="38" stroke={INK} strokeWidth="2.4" strokeDasharray="8 8" opacity="0.45" />
            </g>
          </g>

          {/* Floorboards & vintage patterned rug (exact nod to frame_01!) */}
          <rect x="-180" y={STORY_GROUND_Y - 12} width="1440" height="580" fill="#C7A882" stroke={INK} strokeWidth={SW} />
          <g transform={`translate(240, ${STORY_GROUND_Y + 42})`}>
            <rect x="0" y="0" width="660" height="128" rx="16" fill="#C47464" stroke={INK} strokeWidth={SW} />
            <rect x="18" y="16" width="624" height="96" rx="10" fill="none" stroke="#E8C9B0" strokeWidth="3.2" />
            {[110, 230, 350, 470, 590].map((dx) => (
              <polygon key={dx} points={`${dx},34 ${dx + 28},64 ${dx},94 ${dx - 28},64`} fill="#E8C9B0" opacity="0.88" />
            ))}
          </g>
        </g>
      );
    }

    // 4. 1876 WAGNER OPERA STAGE (Animated parting crimson curtains + golden spotlight + musical notes!)
    if (setId === 'opera_stage_1876') {
      const openPx = interpolate(curtainOpen, [0, 1], [0, 240], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
      const noteFloat = Math.sin(t * 3.2) * 14;
      return (
        <g>
          {/* Deep starry theater backdrop */}
          <rect x="-180" y="-180" width="1440" height="1720" fill="#2B2938" />
          {/* Golden overhead spotlight cone */}
          <polygon points="340,180 740,180 960,1520 120,1520" fill="#FDE68A" opacity="0.22" />
          <polygon points="430,180 650,180 790,1520 290,1520" fill="#FEF3C7" opacity="0.24" />
          {/* Painted stage backdrop arch + golden Wagner crest */}
          <ellipse cx="540" cy="960" rx="340" ry="380" fill="#3D3852" stroke="#D99B52" strokeWidth="6" opacity="0.72" />

          {/* Floating golden musical notes */}
          <g transform={`translate(260, ${(740 + noteFloat).toFixed(1)})`} opacity="0.88">
            <circle cx="0" cy="0" r="14" fill="#FBBF24" stroke={INK} strokeWidth="3" />
            <line x1="12" y1="0" x2="12" y2="-56" stroke="#FBBF24" strokeWidth="6" strokeLinecap="round" />
            <path d="M 12 -56 Q 42 -46 38 -24" fill="none" stroke="#FBBF24" strokeWidth="6" strokeLinecap="round" />
          </g>
          <g transform={`translate(810, ${(700 - noteFloat).toFixed(1)})`} opacity="0.88">
            <circle cx="0" cy="0" r="14" fill="#FBBF24" stroke={INK} strokeWidth="3" />
            <circle cx="46" cy="-10" r="14" fill="#FBBF24" stroke={INK} strokeWidth="3" />
            <line x1="12" y1="0" x2="12" y2="-54" stroke="#FBBF24" strokeWidth="6" />
            <line x1="58" y1="-10" x2="58" y2="-64" stroke="#FBBF24" strokeWidth="6" />
            <line x1="10" y1="-54" x2="60" y2="-64" stroke="#FBBF24" strokeWidth="9" />
          </g>

          {/* Animated parting velvet curtains */}
          <g transform={`translate(${(-openPx).toFixed(1)}, 0)`}>
            <path d="M -180 340 L 420 340 Q 370 960 400 1520 L -180 1520 Z" fill="#A63A38" stroke={INK} strokeWidth="5" />
            <path d="M 120 340 Q 90 960 110 1520" fill="none" stroke="#7D2624" strokeWidth="8" opacity="0.55" />
            <path d="M 270 340 Q 240 960 260 1520" fill="none" stroke="#7D2624" strokeWidth="8" opacity="0.55" />
          </g>
          <g transform={`translate(${openPx.toFixed(1)}, 0)`}>
            <path d="M 660 340 L 1260 340 L 1260 1520 L 680 1520 Q 710 960 660 340 Z" fill="#A63A38" stroke={INK} strokeWidth="5" />
            <path d="M 810 340 Q 840 960 820 1520" fill="none" stroke="#7D2624" strokeWidth="8" opacity="0.55" />
            <path d="M 960 340 Q 990 960 970 1520" fill="none" stroke="#7D2624" strokeWidth="8" opacity="0.55" />
          </g>

          {/* Upper crimson valance & gilded proscenium trim */}
          <path d="M -180 340 Q 120 430 360 340 Q 540 430 720 340 Q 960 430 1260 340 L 1260 -180 L -180 -180 Z" fill="#8E2E2C" stroke={INK} strokeWidth="5" />
          <path d="M -180 340 Q 120 430 360 340 Q 540 430 720 340 Q 960 430 1260 340" fill="none" stroke="#E5B25D" strokeWidth="10" />

          {/* Wooden theater stage floor at y = 1520 + glowing footlights */}
          <rect x="-180" y={STORY_GROUND_Y - 12} width="1440" height="580" fill="#8C6245" stroke={INK} strokeWidth={SW} />
          <ellipse cx="540" cy={STORY_GROUND_Y + 12} rx="310" ry="38" fill="#FEF08A" opacity="0.34" />
          {[180, 360, 540, 720, 900].map((lx) => (
            <g key={lx} transform={`translate(${lx}, ${STORY_GROUND_Y + 115})`}>
              <circle cx="0" cy="-8" r="28" fill="#FDE68A" opacity="0.4" />
              <path d="M -20 10 A 20 18 0 0 1 20 10 Z" fill="#E5B25D" stroke={INK} strokeWidth="3.5" />
            </g>
          ))}
        </g>
      );
    }

    // 5. MODERN LIVING ROOM / POP CULTURE FINALE (Twilight warm room + horned Viking TV/poster!)
    if (setId === 'modern_living_room') {
      const tvFlicker = 0.85 + Math.sin(t * 11) * 0.1;
      return (
        <g>
          {/* Cozy twilight-pastel wall */}
          <rect x="-180" y="-180" width="1440" height="1720" fill="#E6DEC8" />
          <rect x="-180" y="1220" width="1440" height="300" fill="#D8CEB4" stroke={INK} strokeWidth={SW} />

          {/* Night window with crescent moon & stars */}
          <g transform="translate(86, 520)">
            <rect x="0" y="0" width="246" height="310" rx="16" fill="#414866" stroke="#8C6245" strokeWidth="14" />
            <rect x="0" y="0" width="246" height="310" rx="16" fill="none" stroke={INK} strokeWidth={SW} />
            <circle cx="176" cy="82" r="26" fill="#FEF08A" />
            <circle cx="188" cy="74" r="22" fill="#414866" />
            <circle cx="70" cy="72" r="4" fill="#FEF9C3" />
            <circle cx="116" cy="128" r="3.5" fill="#FEF9C3" />
            <line x1="123" y1="0" x2="123" y2="310" stroke="#8C6245" strokeWidth="9" />
            <line x1="0" y1="155" x2="246" y2="155" stroke="#8C6245" strokeWidth="9" />
          </g>

          {/* Framed Pop-Culture Movie Poster on wall showing the horned Viking myth */}
          <g transform="translate(445, 510)">
            <rect x="0" y="0" width="218" height="284" rx="12" fill="#FAF4E6" stroke="#7D5A44" strokeWidth="12" />
            <rect x="0" y="0" width="218" height="284" rx="12" fill="none" stroke={INK} strokeWidth={SW} />
            <rect x="16" y="16" width="186" height="214" rx="6" fill="#C97C5D" />
            {/* Horned silhouette on movie poster */}
            <g transform="translate(109, 146) scale(0.86)">
              <path d="M -30 -14 C -58 -22, -64 -52, -48 -72 C -40 -52, -32 -36, -20 -26 Z" fill="#FEF3C7" stroke={INK} strokeWidth="3.5" />
              <path d="M 30 -14 C 58 -22, 64 -52, 48 -72 C 40 -52, 32 -36, 20 -26 Z" fill="#FEF3C7" stroke={INK} strokeWidth="3.5" />
              <path d="M -34 10 A 34 34 0 0 1 34 10 Z" fill="#5A697A" stroke={INK} strokeWidth="3.5" />
            </g>
            <text x="109" y="262" textAnchor="middle" fill={INK} fontSize="22" fontWeight="900" fontFamily="Georgia, serif">VIKINGS</text>
          </g>

          {/* Glowing Modern TV on Wooden Console (Right side) */}
          <g transform="translate(690, 1070)">
            {/* Console cabinet */}
            <rect x="14" y="220" width="310" height="226" rx="12" fill="#9A7254" stroke={INK} strokeWidth={SW} />
            <line x1="169" y1="220" x2="169" y2="446" stroke={INK} strokeWidth="3.4" />
            <circle cx="146" cy="330" r="6" fill="#E5B25D" stroke={INK} strokeWidth="2.5" />
            <circle cx="192" cy="330" r="6" fill="#E5B25D" stroke={INK} strokeWidth="2.5" />
            {/* TV Glow cone */}
            <polygon points="36,20 -140,260 -140,420 36,196" fill="#93C5FD" opacity={tvFlicker * 0.22} />
            {/* TV Frame */}
            <rect x="26" y="0" width="286" height="202" rx="16" fill="#3E4554" stroke={INK} strokeWidth="5" />
            <rect x="42" y="16" width="254" height="170" rx="8" fill="#6387A6" opacity={tvFlicker} stroke={INK} strokeWidth="3" />
            {/* Horned helmet broadcast icon on TV screen */}
            <g transform="translate(169, 118) scale(0.92)">
              <path d="M -28 -12 C -54 -20, -60 -48, -44 -66 C -38 -48, -30 -32, -18 -22 Z" fill="#FEF3C7" stroke={INK} strokeWidth="3.4" />
              <path d="M 28 -12 C 54 -20, 60 -48, 44 -66 C 38 -48, 30 -32, 18 -22 Z" fill="#FEF3C7" stroke={INK} strokeWidth="3.4" />
              <path d="M -32 10 A 32 32 0 0 1 32 10 Z" fill="#CBD5E1" stroke={INK} strokeWidth="3.4" />
            </g>
            {/* TV stand neck */}
            <rect x="148" y="200" width="42" height="22" fill="#3E4554" stroke={INK} strokeWidth="3.5" />
          </g>

          {/* Wooden floor + cozy rug at y = 1520 */}
          <rect x="-180" y={STORY_GROUND_Y - 12} width="1440" height="580" fill="#B99976" stroke={INK} strokeWidth={SW} />
          <ellipse cx="430" cy={STORY_GROUND_Y + 68} rx="320" ry="64" fill="#829A8F" stroke={INK} strokeWidth={SW} />
        </g>
      );
    }

    // 6. WOODEN SHIP DECK (Ready for Origins niche — e.g. Sailor Pom-Pom Beanie!)
    if (setId === 'wooden_ship_deck') {
      const waveOffset = Math.sin(t * 2.2) * 18;
      return (
        <g>
          <rect x="-180" y="-180" width="1440" height="1720" fill="#D5B895" />
          {/* Wooden wall planks */}
          {[420, 640, 860, 1080, 1300].map((py) => (
            <line key={py} x1="-180" y1={py} x2="1260" y2={py} stroke={INK} strokeWidth="2.8" opacity="0.35" />
          ))}
          {/* Low heavy oak ceiling beam */}
          <rect x="-180" y="640" width="1440" height="96" fill="#7D5236" stroke={INK} strokeWidth="5" />
          {/* Brass porthole with rolling ocean */}
          <g transform="translate(540, 960)">
            <circle cx="0" cy="0" r="118" fill="#86B2C8" stroke="#C68B59" strokeWidth="22" />
            <circle cx="0" cy="0" r="128" fill="none" stroke={INK} strokeWidth="4.5" />
            <path d={`M -110 ${(20 + waveOffset).toFixed(1)} Q 0 ${(-10 + waveOffset).toFixed(1)} 110 ${(20 + waveOffset).toFixed(1)} L 110 116 L -110 116 Z`} fill="#4A7C9B" opacity="0.88" />
          </g>
          <rect x="-180" y={STORY_GROUND_Y - 12} width="1440" height="580" fill="#9E7452" stroke={INK} strokeWidth={SW} />
        </g>
      );
    }

    if (setId === '__none__') return null;
    return <rect x="-180" y="-180" width="1440" height="2280" fill="#EFE7D6" />;
  };

  return (
    <g>
      {renderSetGeometry()}
      {/* Atmospheric Lighting Overlays (matching daytime / purple night / dramatic dim of reference video!) */}
      {lighting === 'dusk' && (
        <rect x="-180" y="-180" width="1440" height="2280" fill="#6D597A" opacity="0.22" style={{ pointerEvents: 'none' }} />
      )}
      {lighting === 'night' && (
        <rect x="-180" y="-180" width="1440" height="2280" fill="#352F4B" opacity="0.36" style={{ pointerEvents: 'none' }} />
      )}
      {lighting === 'shock_dim' && (
        <rect x="-180" y="-180" width="1440" height="2280" fill="#463E4D" opacity="0.30" style={{ pointerEvents: 'none' }} />
      )}
      {lighting === 'warm_spotlight' && (
        <rect x="-180" y="-180" width="1440" height="2280" fill="#F59E0B" opacity="0.07" style={{ pointerEvents: 'none' }} />
      )}
      {extraProps && extraProps.clashSparksAt && (
        <ClashSparks
          x={extraProps.clashSparksAt.x}
          y={extraProps.clashSparksAt.y}
          frame={frame}
          fps={fps}
          color={extraProps.clashSparksAt.color || '#FBBF24'}
        />
      )}
    </g>
  );
};

/**
 * Animated metallic deflection sparks or combat impact burst.
 */
export const ClashSparks = ({ x, y, frame, fps, color = '#FBBF24' }) => {
  const t = frame / fps;
  const pulse = (t * 2.2) % 1;
  const op = Math.sin(pulse * Math.PI);
  const spread = 16 + pulse * 54;
  return (
    <g transform={`translate(${x}, ${y})`} opacity={Math.max(0, op * 0.95)}>
      {[0, 48, 105, 165, 225, 295].map((deg) => {
        const rad = (deg * Math.PI) / 180;
        const x1 = Math.cos(rad) * (spread * 0.45);
        const y1 = Math.sin(rad) * (spread * 0.45);
        const x2 = Math.cos(rad) * spread;
        const y2 = Math.sin(rad) * spread;
        return (
          <line
            key={deg}
            x1={x1.toFixed(1)}
            y1={y1.toFixed(1)}
            x2={x2.toFixed(1)}
            y2={y2.toFixed(1)}
            stroke={color}
            strokeWidth="7"
            strokeLinecap="round"
          />
        );
      })}
      <circle cx="0" cy="0" r={(10 + (1 - pulse) * 14).toFixed(1)} fill="#FEF9C3" opacity="0.88" />
    </g>
  );
};
