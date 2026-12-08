import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { IllustrationMotif } from './VectorIllustrations.jsx';
import { EventDramaScene } from './EventDramaScenes.jsx';
import { DataVisualCard, clampMaxTwoWords, fitWordFontPx, fitLineFontPx, sanitizeCanvasLabel, MIN_CANVAS_LABEL_FONT_PX } from './DataVisualCards.jsx';

const DEFAULT_SAFE_BOUNDS = Object.freeze({
  xMin: 64,
  xMax: 960,
  yMin: 120,
  yMax: 1665,
  width: 896,
  height: 1545
});

const DEFAULT_SUBTITLE_ANCHOR = Object.freeze({
  xMin: 64,
  xMax: 960,
  yMin: 1445,
  yMax: 1665,
  width: 896,
  height: 220
});

/**
 * Tam-ekran mobil (telefon ekranı) izleme odaklı 7 dev, çakışmasız uzamsal bölge
 * (stage: x=56..960, y=100..1420 · 904x1320 tam dikey görsel tuvali içinde).
 * Görseller üst-orta + alt yarıyı dengeli doldurur; anlatıcı karakter alt yarıda iri durur;
 * altyazı bandı (y=1445..1665) hemen altında sabit kalır, alt %35 boş zemin kalmaz.
 * Reels/Shorts/TikTok sağ (>=120px) ve alt (>=255px) güvenli bölgelerine asla taşmaz.
 */
export const STAGE_CANVAS_BOUNDS = Object.freeze({
  left: 56,
  top: 100,
  width: 904,
  height: 1320
});

export const CHARACTER_GUIDE_BOUNDS = Object.freeze({
  leftSide: Object.freeze({ left: 0, top: 785, width: 444, height: 520 }),
  rightSide: Object.freeze({ left: 454, top: 785, width: 444, height: 520 })
});

export const SPATIAL_ZONE_RECTS = Object.freeze({
  upper_left: Object.freeze({ left: 8, top: 94, width: 438, height: 455 }),
  upper_right: Object.freeze({ left: 454, top: 112, width: 438, height: 455 }),
  mid_left: Object.freeze({ left: 8, top: 315, width: 438, height: 450 }),
  mid_right: Object.freeze({ left: 454, top: 315, width: 438, height: 450 }),
  center_hero: Object.freeze({ left: 26, top: 80, width: 852, height: 700 }),
  lower_center: Object.freeze({ left: 448, top: 760, width: 436, height: 530 }),
  full_span: Object.freeze({ left: 22, top: 80, width: 856, height: 700 })
});

export const ENHANCED_ARCHETYPE_RECTS = Object.freeze({
  hero_large: Object.freeze({ left: 10, top: 100, width: 884, height: 980 }),
  split_compare: Object.freeze({ left: 10, top: 104, width: 884, height: 1080 }),
  center_number: Object.freeze({ left: 16, top: 108, width: 872, height: 1060 }),
  bubble_duel: Object.freeze({ left: 10, top: 104, width: 884, height: 1110 })
});

const clampNodeRectBelowHeader = (rect, minTop, maxBottom) => {
  if (!rect) return rect;
  const safeMinTop = Math.max(0, Number(minTop) || 0);
  const safeMaxBottom = Math.max(safeMinTop + 260, Number(maxBottom) || STAGE_CANVAS_BOUNDS.height - 16);
  const top = Math.max(rect.top, safeMinTop);
  const availH = Math.max(260, safeMaxBottom - top);
  const height = Math.min(rect.height, availH);
  return { left: rect.left, top, width: rect.width, height };
};

const resolveZoneRect = (position, layoutArchetype, layoutEnhanced) => {
  const key = String(position || '').trim().toLowerCase();
  if (layoutEnhanced && layoutArchetype === 'hero_large' && (key === 'center_hero' || key === 'full_span')) {
    return ENHANCED_ARCHETYPE_RECTS.hero_large;
  }
  if (layoutEnhanced && (layoutArchetype === 'split_compare' || layoutArchetype === 'center_number' || layoutArchetype === 'bubble_duel') && key === 'center_hero') {
    return ENHANCED_ARCHETYPE_RECTS[layoutArchetype];
  }
  if (SPATIAL_ZONE_RECTS[key]) return SPATIAL_ZONE_RECTS[key];
  if (key === 'lower_stage') return SPATIAL_ZONE_RECTS.lower_center;
  return layoutEnhanced ? ENHANCED_ARCHETYPE_RECTS.hero_large : SPATIAL_ZONE_RECTS.center_hero;
};

const computeNodeEntrance = (action, enterPop, t, alreadyOnStage) => {
  const floatY = Math.sin(t * 2.5) * 5;
  if (alreadyOnStage) {
    return { tx: 0, ty: floatY * 0.6, scale: 1.0, rot: 0 };
  }
  switch (action) {
    case 'tap_ripple':
      return { tx: 0, ty: (1 - enterPop) * -36 + floatY * 0.4, scale: 0.82 + 0.18 * enterPop, rot: (1 - enterPop) * -3 };
    case 'write_stroke':
      return { tx: (1 - enterPop) * -58, ty: floatY * 0.5, scale: 0.86 + 0.14 * enterPop, rot: (1 - enterPop) * -4 };
    case 'unlock_pop':
      return { tx: 0, ty: (1 - enterPop) * 26 + floatY * 0.5, scale: 0.74 + 0.26 * enterPop, rot: Math.sin(t * 3.2) * 1.4 };
    case 'drop_splash':
      return { tx: 0, ty: (1 - enterPop) * -52 + floatY * 0.5, scale: 0.82 + 0.18 * enterPop, rot: 0 };
    case 'count_surge':
      return { tx: 0, ty: (1 - enterPop) * 32 + floatY * 0.4, scale: 0.78 + 0.22 * enterPop, rot: 0 };
    case 'compare_tilt':
      return { tx: (1 - enterPop) * 42, ty: floatY * 0.5, scale: 0.84 + 0.16 * enterPop, rot: Math.sin(t * 2.4) * 1.6 };
    case 'swoosh_enter':
      return { tx: (1 - enterPop) * 76, ty: (1 - enterPop) * 12 + floatY * 0.5, scale: 0.84 + 0.16 * enterPop, rot: (1 - enterPop) * 5 };
    default:
      return { tx: 0, ty: (1 - enterPop) * 26 + floatY * 0.6, scale: 0.80 + 0.20 * enterPop, rot: (1 - enterPop) * -2 };
  }
};

/**
 * Yalnızca senaryo aksiyonuyla birebir ilişkili kısa anlık efektler (tap/drop/unlock).
 * Anlamsız rastgele dalga veya süs çizgisi yoktur.
 */
const SemanticActionFx = ({ action, cx, cy, localF, fps, accent, hlBg }) => {
  const t = localF / Math.max(1, fps);
  if (t > 0.85) return null;
  const ringR = 52 + Math.min(180, t * 185);
  const fade = Math.max(0, 0.48 * (1 - t / 0.85));

  if (action === 'tap_ripple' || action === 'drop_splash') {
    return (
      <svg viewBox="0 0 904 1320" width="100%" height="100%" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 1 }}>
        <circle cx={cx} cy={cy} r={ringR * 1.15} fill="none" stroke={accent} strokeWidth="5" opacity={fade} />
        <circle cx={cx} cy={cy} r={ringR * 0.74} fill="none" stroke={hlBg} strokeWidth="3.5" opacity={fade * 0.9} />
      </svg>
    );
  }
  if (action === 'unlock_pop') {
    return (
      <svg viewBox="0 0 904 1320" width="100%" height="100%" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 1 }}>
        <g transform={`translate(${cx}, ${cy})`} opacity={fade}>
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <line
              key={deg}
              x1="0"
              y1={-96 - t * 38}
              x2="0"
              y2={-136 - t * 66}
              stroke={deg % 90 === 0 ? hlBg : accent}
              strokeWidth="5.5"
              strokeLinecap="round"
              transform={`rotate(${deg})`}
            />
          ))}
        </g>
      </svg>
    );
  }
  return null;
};

/**
 * Sahnedeki kalıcı görsel öğeleri birbirine bağlayan canlı, yönlü ve akıcı sebep-sonuç oku.
 * Öğe ekranda kaldığı sürece bağlantı kopmaz; üzerinde yumuşak enerji noktası akar.
 */
const PersistentCausalArrow = ({ fromRect, toRect, drawPop, t, accent, hlBg, relationLabel, isDark, legacyFonts = false }) => {
  if (!fromRect || !toRect || drawPop <= 0.02) return null;
  const x1 = fromRect.left + fromRect.width * 0.5;
  const y1 = fromRect.top + fromRect.height * 0.5;
  const x2 = toRect.left + toRect.width * 0.5;
  const y2 = toRect.top + toRect.height * 0.5;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.hypot(dx, dy);
  if (dist < 110) return null;

  const isHorizontalAdjacent = Math.abs(dy) < 90 && Math.abs(dx) > 200;
  const isVerticalStacked = Math.abs(dx) < 140 && dy > 220;
  const isDiagonalDownRight = dx > 180 && dy > 240;
  const isDiagonalDownLeft = dx < -120 && dy > 240;

  let sx;
  let sy;
  let ex;
  let ey;
  let mx;
  let my;
  let pillX;
  let pillY;

  if (isHorizontalAdjacent) {
    // Üst sol -> üst sağ geçişini iki görselin hemen altındaki açık koridordan zarif köprü ile geçir (görsel çakışması = 0)
    const dir = dx >= 0 ? 1 : -1;
    const bridgeY = Math.max(fromRect.top + fromRect.height, toRect.top + toRect.height) + 12;
    sx = dir > 0 ? (fromRect.left + fromRect.width * 0.64) : (fromRect.left + fromRect.width * 0.36);
    ex = dir > 0 ? (toRect.left + toRect.width * 0.36) : (toRect.left + toRect.width * 0.64);
    sy = bridgeY;
    ey = bridgeY;
    mx = (sx + ex) * 0.5;
    my = bridgeY + 22;
    pillX = mx;
    pillY = bridgeY + 34;
  } else if (isDiagonalDownRight) {
    // Üst sol -> alt sağ (2 ögeli diyagonal yerleşim): sağ üst açık boşluktan zarif kavisle aşağı in (sıfır çakışma)
    sx = fromRect.left + fromRect.width + 12;
    sy = fromRect.top + fromRect.height * 0.50;
    ex = toRect.left + toRect.width * 0.50;
    ey = toRect.top - 14;
    mx = ex + 18;
    my = sy + 24;
    pillX = Math.min(760, (sx + ex) * 0.5 + 88);
    pillY = (sy + ey) * 0.5 - 44;
  } else if (isDiagonalDownLeft) {
    // Üst sağ -> alt orta (3 ögeli üçgen yerleşim): üst sağın altından alt orta kahramanın sağ üst kenarına temiz kavis
    sx = fromRect.left + fromRect.width * 0.58;
    sy = fromRect.top + fromRect.height + 10;
    ex = toRect.left + toRect.width * 0.84;
    ey = toRect.top - 10;
    mx = Math.min(868, sx + 44);
    my = (sy + ey) * 0.5 + 14;
    pillX = Math.min(796, mx + 24);
    pillY = (sy + ey) * 0.5 + 6;
  } else if (isVerticalStacked) {
    // Üst sağ -> alt sağ geçişini üst kartın altından başlatıp alt kartın üstünde bitir (etiket/görsel kesilmesi = 0)
    const laneX = toRect.left + toRect.width * 0.54;
    sx = laneX;
    sy = fromRect.top + fromRect.height + 10;
    ex = laneX;
    ey = Math.max(sy + 48, toRect.top - 10);
    mx = laneX + 14;
    my = (sy + ey) * 0.5;
    pillX = laneX - 96;
    pillY = my;
  } else {
    // Düğümlerin kenarından başlayıp kenarına varan temiz uç noktaları
    const padStart = Math.min(125, dist * 0.28);
    const padEnd = Math.min(132, dist * 0.30);
    const ux = dx / dist;
    const uy = dy / dist;
    sx = x1 + ux * padStart;
    sy = y1 + uy * padStart;
    ex = x2 - ux * padEnd;
    ey = y2 - uy * padEnd;
    const nx = -uy;
    const ny = ux;
    const curve = Math.min(54, dist * 0.14);
    mx = (sx + ex) * 0.5 + nx * curve;
    my = (sy + ey) * 0.5 + ny * curve;
    pillX = mx;
    pillY = my - (legacyFonts ? 18 : 28);
  }

  // Ok ucu açısı (kavis son teğeti: ex - mx, ey - my) — telefonda net okunabilir kalınlık
  const ang = Math.atan2(ey - my, ex - mx);
  const headLen = 24;
  const hx1 = ex - headLen * Math.cos(ang - 0.52);
  const hy1 = ey - headLen * Math.sin(ang - 0.52);
  const hx2 = ex - headLen * Math.cos(ang + 0.52);
  const hy2 = ey - headLen * Math.sin(ang + 0.52);

  // Kavis üzerinde akan canlı sinyal noktası
  const u = (t * 0.72) % 1;
  const px = (1 - u) * (1 - u) * sx + 2 * (1 - u) * u * mx + u * u * ex;
  const py = (1 - u) * (1 - u) * sy + 2 * (1 - u) * u * my + u * u * ey;

  const segDist = Math.hypot(ex - sx, ey - sy);
  const pathLen = Math.max(80, Math.round(segDist * 1.25));
  const dashOff = Math.max(0, pathLen * (1 - Math.min(1, drawPop)));

  return (
    <g opacity={Math.min(1, drawPop * 1.2)}>
      <path
        d={`M ${sx.toFixed(1)} ${sy.toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`}
        fill="none"
        stroke={accent}
        strokeWidth="7.5"
        strokeLinecap="round"
        strokeDasharray={`${pathLen}`}
        strokeDashoffset={dashOff}
        opacity="0.88"
      />
      {drawPop > 0.72 && (
        <>
          <polyline
            points={`${hx1.toFixed(1)},${hy1.toFixed(1)} ${ex.toFixed(1)},${ey.toFixed(1)} ${hx2.toFixed(1)},${hy2.toFixed(1)}`}
            fill="none"
            stroke={hlBg}
            strokeWidth="7.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx={px} cy={py} r="9.5" fill={hlBg} opacity="0.96" />
        </>
      )}
      {Boolean(relationLabel) && drawPop > 0.65 && (() => {
        const cleanLabel = clampMaxTwoWords(relationLabel).toUpperCase().slice(0, 14);
        const useCompactPill = Boolean(legacyFonts || isHorizontalAdjacent || isVerticalStacked || isDiagonalDownRight || isDiagonalDownLeft);
        const compactW = Math.max(150, Math.min(264, Math.round(cleanLabel.length * 14.5 + 40)));
        const largeW = Math.max(336, Math.min(460, Math.round(cleanLabel.length * 26 + 56)));
        const activeW = useCompactPill ? compactW : largeW;
        const clampedPillX = Math.max(activeW / 2 + 12, Math.min(904 - activeW / 2 - 12, pillX));
        const clampedPillY = Math.max(26, Math.min(1290, pillY));
        return useCompactPill ? (
          <g transform={`translate(${clampedPillX.toFixed(1)}, ${clampedPillY.toFixed(1)})`}>
            <rect
              x={(-compactW / 2).toFixed(1)}
              y="-20"
              width={compactW}
              height="40"
              rx="20"
              fill={isDark ? 'rgba(15, 23, 42, 0.94)' : 'rgba(255, 255, 255, 0.96)'}
              stroke={accent}
              strokeWidth="3"
            />
            <text
              x="0"
              y="7"
              textAnchor="middle"
              fill={isDark ? '#F8FAFC' : '#0F172A'}
              fontSize="19"
              fontWeight="900"
              fontFamily="'Segoe UI', Arial, sans-serif"
            >
              {cleanLabel}
            </text>
          </g>
        ) : (
          <g transform={`translate(${clampedPillX.toFixed(1)}, ${clampedPillY.toFixed(1)})`}>
            <rect
              x={(-largeW / 2).toFixed(1)}
              y="-36"
              width={largeW}
              height="72"
              rx="36"
              fill={isDark ? 'rgba(15, 23, 42, 0.94)' : 'rgba(255, 255, 255, 0.96)'}
              stroke={accent}
              strokeWidth="4"
            />
            <text
              x="0"
              y="15"
              textAnchor="middle"
              fill={isDark ? '#F8FAFC' : '#0F172A'}
              fontSize={MIN_CANVAS_LABEL_FONT_PX}
              fontWeight="900"
              fontFamily="'Segoe UI', Arial, sans-serif"
            >
              {cleanLabel}
            </text>
          </g>
        );
      })()}
    </g>
  );
};

/**
 * Karakterin görselleri anlatan ana rehber ekseni olduğunu görsel olarak vurgulayan
 * kısa ve zarif işaret ışığı (yalnızca yeni kavram girerken ~18 kare görünür).
 */
const CharacterGuideSightline = ({ charRect, targetRect, age, accent, hlBg }) => {
  if (!charRect || !targetRect || age < 0 || age > 20) return null;
  const cx = charRect.left + charRect.width * 0.56;
  const cy = charRect.top + charRect.height * 0.34;
  const tx = targetRect.left + targetRect.width * 0.5;
  const ty = targetRect.top + targetRect.height * 0.55;
  const dist = Math.hypot(tx - cx, ty - cy);
  if (dist < 100) return null;
  const op = Math.sin((age / 20) * Math.PI) * 0.45;
  const mx = (cx + tx) * 0.5;
  const my = Math.min(cy, ty) - 30;
  return (
    <path
      d={`M ${cx.toFixed(1)} ${cy.toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${tx.toFixed(1)} ${ty.toFixed(1)}`}
      fill="none"
      stroke={hlBg || accent}
      strokeWidth="3.5"
      strokeDasharray="10 10"
      strokeLinecap="round"
      opacity={op}
    />
  );
};

const resolveVisualFamilyKey = (subject) => {
  const s = String(subject || '').trim().toLowerCase().replace(/[_-]+/g, ' ');
  if (/(three.*heart|two.*heart|gills?.*heart|body.*heart|\bhearts?\b)/.test(s)) return 'three_hearts';
  if (/(tentacle|\barms?\b|neural arm|neural cluster|sprawling neural)/.test(s)) return 'tentacle_neurons';
  if (/(blueprint|one blueprint)/.test(s)) return 'blueprint_compare';
  if (/(ocean|deep sea|sea surface|underwater)/.test(s)) return 'ocean_deep';
  if (/(foolish|fussy|precise|refined|evolution path|evolution timeline|semantic evolution|semantic shift|chronological)/.test(s)) return 'semantic_evolution';
  if (/(latin scroll|latin root|manuscript scroll|nescius|ignorant|etymolog)/.test(s)) return 'latin_etymology';
  if (/(sharp edge softening|edge to warmth|harsh edge|smooth transition)/.test(s)) return 'edge_softening';
  if (/(speech bubble|warm compliment|compliment|thumbs up)/.test(s)) return 'closing_compliment';
  if (/(dagger.*smile|smile.*dagger)/.test(s)) return 'dagger_to_smile';
  if (/(clock|1700s?|1800s?|1600s?)/.test(s)) return 'era_clock';
  return s || 'focus';
};

/**
 * Gemini storyboard'daki layout.zone ("top", "center", "bottom", "split_horizontal", "split_vertical", "full_stage")
 * ve card_type bilgilerini gerçek görsel yerleşim geometrisine çevirir (her sahne aynı ortalanmış kutuya sıkışmaz!).
 */
const resolveStoryboardBlockRect = (zone, cardType, contentClearTop, safeBottom, isEventDramaMode, isLast) => {
  const z = String(zone || 'center').trim().toLowerCase();
  const ct = String(cardType || 'diagram_stage').trim().toLowerCase();
  const availH = Math.max(400, safeBottom - contentClearTop);
  if (isLast) {
    return {
      left: 14,
      top: contentClearTop + Math.round(availH * 0.06),
      width: 876,
      height: Math.min(860, Math.round(availH * 0.84))
    };
  }
  if (z === 'full_stage') {
    return {
      left: 6,
      top: contentClearTop + 6,
      width: 892,
      height: Math.min(940, Math.round(availH * 0.90))
    };
  }
  if (z === 'top') {
    return {
      left: 22,
      top: contentClearTop + 6,
      width: 860,
      height: Math.min(620, Math.round(availH * 0.60))
    };
  }
  if (z === 'bottom') {
    const topShift = isEventDramaMode ? Math.round(availH * 0.24) : Math.round(availH * 0.08);
    return {
      left: 22,
      top: contentClearTop + topShift,
      width: 860,
      height: Math.min(660, Math.round(availH * 0.68))
    };
  }
  if (z === 'split_horizontal' || ct === 'comparison_card') {
    return {
      left: 8,
      top: contentClearTop + Math.round(availH * 0.09),
      width: 888,
      height: Math.min(720, Math.round(availH * 0.74))
    };
  }
  if (z === 'split_vertical') {
    return {
      left: 28,
      top: contentClearTop + 10,
      width: 848,
      height: Math.min(820, Math.round(availH * 0.84))
    };
  }
  return {
    left: 16,
    top: contentClearTop + Math.round(availH * 0.09),
    width: 872,
    height: Math.min(740, Math.round(availH * 0.74))
  };
};

/**
 * Gemini card_type ("diagram_stage", "comparison_card", "insight_card", "ranking_card", "speech_bubble", "character_spotlight")
 * türüne göre gerçek görsel çerçeve/atmosfer stili üretir; kapanışta sakin ve kutusuz bitiş kurar.
 */
const resolveCardFrameStyle = (cardType, isCleanCard, isDark, nodeAccent, nodeSecondary, isLast) => {
  if (isLast) {
    return {
      borderRadius: 0,
      background: 'transparent',
      border: 'none',
      boxShadow: 'none',
      padding: 0
    };
  }
  const ct = String(cardType || 'diagram_stage').trim().toLowerCase();
  if (ct === 'diagram_stage' && !isCleanCard) {
    return {
      borderRadius: 0,
      background: 'transparent',
      border: 'none',
      boxShadow: 'none',
      padding: 0
    };
  }
  if (ct === 'comparison_card') {
    return {
      borderRadius: 34,
      background: isDark
        ? `linear-gradient(90deg, ${nodeAccent}1C 0%, rgba(15, 23, 42, 0.36) 50%, ${nodeSecondary}1C 100%)`
        : `linear-gradient(90deg, ${nodeAccent}14 0%, rgba(255, 255, 255, 0.72) 50%, ${nodeSecondary}14 100%)`,
      border: `2px solid ${nodeAccent}44`,
      boxShadow: isDark ? '0 18px 46px rgba(2, 6, 23, 0.34)' : '0 14px 36px rgba(15, 23, 42, 0.08)',
      padding: '12px 14px'
    };
  }
  if (ct === 'ranking_card') {
    return {
      borderRadius: 28,
      background: isDark ? 'rgba(15, 23, 42, 0.44)' : 'rgba(255, 255, 255, 0.78)',
      border: `1.5px solid ${nodeAccent}3A`,
      borderLeft: `8px solid ${nodeAccent}`,
      boxShadow: isDark ? '0 18px 44px rgba(2, 6, 23, 0.36)' : '0 14px 32px rgba(15, 23, 42, 0.08)',
      padding: '14px 18px'
    };
  }
  if (ct === 'speech_bubble') {
    return {
      borderRadius: '44px 44px 44px 12px',
      background: isDark ? 'rgba(15, 23, 42, 0.48)' : 'rgba(255, 255, 255, 0.82)',
      border: `2.5px solid ${nodeAccent}55`,
      boxShadow: isDark ? '0 20px 48px rgba(2, 6, 23, 0.38)' : '0 16px 36px rgba(15, 23, 42, 0.09)',
      padding: '16px 18px'
    };
  }
  if (ct === 'insight_card') {
    return {
      borderRadius: 34,
      background: isDark
        ? `linear-gradient(160deg, rgba(15, 23, 42, 0.50) 0%, ${nodeAccent}14 100%)`
        : `linear-gradient(160deg, rgba(255, 255, 255, 0.84) 0%, ${nodeAccent}10 100%)`,
      border: `2px solid ${nodeAccent}40`,
      borderTop: `5px solid ${nodeAccent}`,
      boxShadow: isDark ? '0 18px 44px rgba(2, 6, 23, 0.36)' : '0 14px 32px rgba(15, 23, 42, 0.08)',
      padding: '14px 16px'
    };
  }
  if (isCleanCard) {
    return {
      borderRadius: 30,
      background: isDark ? 'rgba(15, 23, 42, 0.48)' : 'rgba(255, 255, 255, 0.82)',
      border: `2px solid ${nodeAccent}4A`,
      boxShadow: '0 18px 44px rgba(2,6,23,0.34)',
      padding: '12px 14px'
    };
  }
  return {
    borderRadius: 0,
    background: 'transparent',
    border: 'none',
    boxShadow: 'none',
    padding: 0
  };
};

export const InstantVisualScene = ({
  block,
  theme,
  channelBadge = null,
  SubtitleRenderer,
  safeBounds = DEFAULT_SAFE_BOUNDS,
  subtitleAnchor = DEFAULT_SUBTITLE_ANCHOR
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const isDark = theme && typeof theme.is_dark === 'boolean' ? theme.is_dark : true;
  const accent = block.accent_color || (theme && theme.accent_color) || '#38BDF8';
  const secondary = (theme && theme.secondary_color) || '#34D399';
  const textColor = (theme && theme.text_color) || (isDark ? '#F8FAFC' : '#0F172A');
  const hlBg = block.highlight_color || (theme && theme.highlight_bg) || '#FACC15';
  const hlText = block.highlight_text || (theme && theme.highlight_text) || '#0F172A';
  const hlStyle = block.highlight_style || (theme && theme.highlight_style) || 'pill_accent';

  const isFirst = Boolean(block.isFirst || block.index === 0);
  const fadeOpacity = isFirst
    ? 1
    : interpolate(frame, [0, 3], [0.95, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  const cues = Array.isArray(block.instantVisuals) && block.instantVisuals.length
    ? block.instantVisuals
    : [{
      index: 0,
      enterFrame: 0,
      exitFrame: Math.max(30, Number(block.durationInFrames) || 60),
      visual_subject: (block.illustrations && block.illustrations[0] && block.illustrations[0].motif) || 'spark_gear',
      container_style: 'free_floating',
      action: 'morph_burst',
      position: 'upper_left',
      callout_text: '',
      persist_on_stage: true,
      alreadyOnStage: false,
      connects_from_index: null,
      color: accent,
      secondaryColor: secondary
    }];

  // Aktif kavram indeksi: her an sahnede NET, TEKİL ve sade bir görsel odak tut
  // (diyagramların/balonların küçülüp çoğalarak üst üste/yan yana binmesini ve ok yığınını engeller)
  let activeIdx = 0;
  for (let i = 0; i < cues.length; i++) {
    if (frame >= (cues[i].enterFrame || 0)) activeIdx = i;
  }
  const enteredCues = cues.filter((c) => frame >= (c.enterFrame || 0));
  const activeCue = cues[activeIdx] || cues[0];
  // Tek sefer giriş + kenara kaydırarak çok ögeli bağlam kurma (2 veya 3 benzersiz öge · 4 bölgeli dengeli yerleşim):
  // Mevcut grafiği silip yeniden getirmek yerine sola (upper_left) kaydır, yeni gelen 2. ve 3. ögeleri
  // upper_right ve lower_center bölgelerine canlı bağlam oklarıyla yerleştir (ekran boşluğu ve üst üste binme = 0).
  const explicitAnchorIdx = (activeCue && Number.isInteger(activeCue.dock_anchor_index) && activeCue.dock_anchor_index >= 0 && activeCue.dock_anchor_index < cues.length)
    ? activeCue.dock_anchor_index
    : null;
  const dedupedEntered = [];
  const seenFamilies = new Set();
  for (const c of enteredCues) {
    const fk = resolveVisualFamilyKey(c.visual_subject);
    if (!seenFamilies.has(fk)) {
      seenFamilies.add(fk);
      dedupedEntered.push(c);
    }
  }
  const dockAnchorCue = explicitAnchorIdx != null
    ? cues[explicitAnchorIdx]
    : (block.multi_node_stage === true && dedupedEntered.length >= 2 ? dedupedEntered[0] : null);
  const hasDistinctMultiStage = Boolean(
    block.multi_node_stage === true &&
    dedupedEntered.length >= 2
  );
  const hasDistinctDockPair = Boolean(
    !hasDistinctMultiStage &&
    dockAnchorCue &&
    activeCue &&
    dockAnchorCue.index !== activeCue.index &&
    frame >= (activeCue.enterFrame || 0) &&
    resolveVisualFamilyKey(dockAnchorCue.visual_subject) !== resolveVisualFamilyKey(activeCue.visual_subject)
  );
  const persistentNodes = hasDistinctMultiStage
    ? dedupedEntered.slice(0, 3)
    : (hasDistinctDockPair
      ? [dockAnchorCue, activeCue]
      : (activeCue ? [activeCue] : []));
  const isSoloStage = persistentNodes.length === 1;
  const multiActive = hasDistinctMultiStage || hasDistinctDockPair;
  const dockPairEnterFrame = multiActive && persistentNodes[1] ? (persistentNodes[1].enterFrame || 0) : 0;
  const dockSlideProgress = multiActive
    ? spring({ frame: Math.max(0, frame - dockPairEnterFrame), fps, config: { damping: 16, stiffness: 165 } })
    : 0;
  const layoutArchetype = String(block.layout_archetype || 'constellation_diagonal');
  const layoutEnhanced = block.layout_enhanced !== false;
  const charScaleCfg = Math.max(0.8, Math.min(2.2, Number(block.character_scale) || 1.6));
  const charMode = String(block.character_mode || 'reactor');
  const activeRect = isSoloStage
    ? (layoutEnhanced ? ENHANCED_ARCHETYPE_RECTS.hero_large : SPATIAL_ZONE_RECTS.center_hero)
    : resolveZoneRect(activeCue.position, layoutArchetype, layoutEnhanced);
  const activeLocalF = Math.max(0, frame - (activeCue.enterFrame || 0));
  const activeCx = activeRect.left + activeRect.width * 0.5;
  const activeCy = activeRect.top + activeRect.height * 0.5;

  // Anlatıcı Rehber / Reactor Karakter konumu: eski bereli karakter yerine daima modern uzun saç + gözlük karakteri
  const rawCharVariant = String(block.character_variant || 'long_hair_glasses');
  const charVariant = (rawCharVariant === 'classic_beanie' && block.allow_legacy_beanie !== true)
    ? 'long_hair_glasses'
    : rawCharVariant;
  const leftLowerBusy = persistentNodes.some((n) => n.position === 'mid_left');
  const lowerRightBusy = persistentNodes.length >= 3 || persistentNodes.some((n) => n.position === 'lower_center' || n.position === 'lower_stage');
  const preferRightHost = !hasDistinctMultiStage && (layoutArchetype === 'cascade_right' || layoutArchetype === 'editorial_magazine' || layoutArchetype === 'hero_large');
  const baseCharRect = !lowerRightBusy && (leftLowerBusy || (preferRightHost && persistentNodes.length <= 2))
    ? CHARACTER_GUIDE_BOUNDS.rightSide
    : CHARACTER_GUIDE_BOUNDS.leftSide;
  const enhancedCharW = layoutEnhanced ? Math.min(460, Math.round(baseCharRect.width * Math.min(1.04, charScaleCfg * 0.72))) : baseCharRect.width;
  const enhancedCharH = layoutEnhanced ? Math.min(540, Math.round(baseCharRect.height * Math.min(1.04, charScaleCfg * 0.72))) : baseCharRect.height;
  const charRect = layoutEnhanced
    ? {
      left: baseCharRect === CHARACTER_GUIDE_BOUNDS.rightSide ? (STAGE_CANVAS_BOUNDS.width - enhancedCharW) : 0,
      top: Math.max(760, STAGE_CANVAS_BOUNDS.height - enhancedCharH - 8),
      width: enhancedCharW,
      height: enhancedCharH
    }
    : baseCharRect;
  const charCenterX = charRect.left + charRect.width * 0.5;
  const faceFlipX = activeCx < charCenterX ? -1 : 1;

  // Karakter pozu ve duygusu aktif kavrama, karakter varyantına ve yerleşim ritmine göre canlı değişir
  const guidePoses = charVariant === 'long_hair_glasses'
    ? ['explain_open', 'approve_nod', 'point_side', 'thinking_chin', 'amazed_raise', 'calm_chest']
    : ['point_side', 'explain_open', 'amazed_raise', 'thinking_chin', 'approve_nod', 'calm_chest'];
  const guide = block.character_guide || {};
  const charEmotion = guide.emotion || block.character_emotion || 'curious';
  const charPose = activeIdx === 0
    ? (guide.pose || block.character_pose || guidePoses[0])
    : guidePoses[(activeIdx + (block.index || 0)) % guidePoses.length];
  const charBounce = Math.sin(t * 2.4) * 5;

  const safeLeft = STAGE_CANVAS_BOUNDS.left;
  const safeW = STAGE_CANVAS_BOUNDS.width;
  const isEventDramaMode = Boolean(block.event_animation_mode || block.no_host_character);
  const eventDrama = block.event_drama && typeof block.event_drama === 'object' ? block.event_drama : null;
  const useDedicatedEventDrama = Boolean(
    isEventDramaMode &&
    eventDrama &&
    eventDrama.useDedicatedDrama === true
  );
  const sceneTitleText = String(block.scene_title || '').trim();
  const blockFontFamily = String(block.font_family || (theme && theme.font_family) || "'Inter', 'Segoe UI', Arial, sans-serif").trim();
  const hookWindowFrames = Math.max(15, Number(block.hook_window_frames) || Math.round(fps * 2.5));
  const inKineticHookWindow = Boolean(
    isFirst &&
    !useDedicatedEventDrama &&
    String(block.hook_mode || 'kinetic_text') === 'kinetic_text' &&
    String(block.hook_text || '').trim().length >= 4 &&
    frame < hookWindowFrames
  );
  // Üst sol kanal rozeti ("CHAOS LAB" / "EPOCH LAB" / "THERAPY LAB") ile sahne başlığı
  // ve görsel öğeler arasında matematiksel olarak kesin dikey güvenli boşluk bırak (çakışma = 0).
  const badgeFontPx = layoutEnhanced ? Math.max(36, Number(channelBadge && channelBadge.fontSize) || 38) : 22;
  const badgeTopAbs = layoutEnhanced ? Math.max(96, Number(channelBadge && channelBadge.topOffset) || 108) : 44;
  const badgeHeightPx = layoutEnhanced ? (badgeFontPx + 26) : (badgeFontPx + 20);
  const badgeBottomAbs = badgeTopAbs + badgeHeightPx;
  const sceneTitleTopLocal = Math.max(86, badgeBottomAbs - STAGE_CANVAS_BOUNDS.top + 14);
  const hasVisibleSceneTitle = Boolean(sceneTitleText && !inKineticHookWindow && !useDedicatedEventDrama);
  const contentClearTopLocal = hasVisibleSceneTitle ? (sceneTitleTopLocal + 72) : Math.max(92, sceneTitleTopLocal + 6);
  const safeNodeBottomLocal = !isEventDramaMode && persistentNodes.length === 1
    ? Math.min(STAGE_CANVAS_BOUNDS.height - 20, Math.max(660, charRect.top - 12))
    : (STAGE_CANVAS_BOUNDS.height - 16);
  const isActiveDataVisual = Boolean(
    !inKineticHookWindow &&
    block.data_visuals_enabled !== false &&
    activeCue &&
    activeCue.visual_type &&
    activeCue.visual_type !== 'svg_metaphor' &&
    activeCue.data &&
    !activeCue.sticker_data_uri &&
    !activeCue.svg_spec
  );

  // Tempo & micro_events: kilit kelimede 0.25 sn kısa punch-in (1.00 -> 1.12) + persist_on_stage yavaş itme (1.00 -> 1.06)
  const tempoPacingOn = block.tempo_pacing_enabled !== false;
  const microEvents = Array.isArray(block.microEvents) ? block.microEvents : [];
  let punchScale = 1.0;
  let poseBoostOffset = 0;
  if (tempoPacingOn && microEvents.length) {
    for (let mIdx = 0; mIdx < microEvents.length; mIdx++) {
      const ev = microEvents[mIdx];
      const durF = Math.max(6, Number(ev.durationFrames) || Math.round(fps * 0.25));
      if (frame >= ev.frame) poseBoostOffset = mIdx + 1;
      if (frame >= ev.frame && frame <= ev.frame + durF) {
        const p = (frame - ev.frame) / durF;
        punchScale = Math.max(punchScale, 1.0 + 0.12 * Math.sin(p * Math.PI));
      }
    }
  }
  const slowStagePush = tempoPacingOn
    ? interpolate(frame, [0, Math.max(15, Number(block.durationInFrames) || 90)], [1.0, 1.06], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp'
    })
    : 1.0;
  // Karakter pozu aktif kavrama göre sakin ve doğal seçilir (her 0.25s microEvent'te kopuk el zıplaması yapmaz)
  const effectiveCharPose = charPose;

  return (
    <AbsoluteFill style={{ opacity: fadeOpacity, fontFamily: blockFontFamily }}>
      {/* Per-scene atmospheric glow focused around active concept */}
      {Boolean(block.scene_bg_tint) && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: `radial-gradient(ellipse at ${useDedicatedEventDrama ? 50 : Math.round((activeCx / safeW) * 100)}% ${useDedicatedEventDrama ? 40 : Math.round(((STAGE_CANVAS_BOUNDS.top + activeCy) / 1920) * 100)}%, ${block.scene_bg_tint}${isDark ? '6E' : '2A'} 0%, transparent 72%)`,
            pointerEvents: 'none'
          }}
        />
      )}

      {/* Radiant finale luminance so closing scene stays bright & full */}
      {Boolean(block.isLast) && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: `radial-gradient(ellipse at 50% 42%, ${hlBg}22 0%, ${accent}1A 44%, transparent 74%)`,
            pointerEvents: 'none'
          }}
        />
      )}

      {/* TAM EKRAN MOBİL ÖLÇEKLİ GÖRSEL TUVALİ (y: 100..1420 · 904x1320) */}
      <div
        style={{
          position: 'absolute',
          left: safeLeft,
          top: STAGE_CANVAS_BOUNDS.top,
          width: safeW,
          height: STAGE_CANVAS_BOUNDS.height,
          pointerEvents: 'none'
        }}
      >
        {/* Gemini storyboard sahne başlığı — kanal rozetinin (CHAOS LAB vb.) KESİN ALTINDA, tek satırda taşmadan oturur */}
        {hasVisibleSceneTitle && (
          <div
            style={{
              position: 'absolute',
              left: 16,
              right: 16,
              top: sceneTitleTopLocal,
              display: 'flex',
              justifyContent: 'center',
              pointerEvents: 'none',
              zIndex: 10
            }}
          >
            <div
              style={{
                maxWidth: '94%',
                padding: '9px 24px',
                borderRadius: 999,
                // Koyu temada beyaz üzerine beyaz (boş kutu) hatasını kesin engelle: kontrast daima >= 12:1
                background: isDark ? 'rgba(15, 23, 42, 0.90)' : 'rgba(255, 255, 255, 0.96)',
                border: `2.5px solid ${accent}88`,
                color: isDark ? '#F8FAFC' : '#0F172A',
                fontSize: fitLineFontPx(sceneTitleText, 740, 36, 22),
                fontWeight: 900,
                letterSpacing: '0.04em',
                textTransform: 'uppercase',
                whiteSpace: 'nowrap',
                wordBreak: 'keep-all',
                overflowWrap: 'normal',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                boxShadow: `0 10px 26px rgba(2, 6, 23, ${isDark ? 0.36 : 0.10})`
              }}
            >
              {sceneTitleText}
            </div>
          </div>
        )}
        {useDedicatedEventDrama ? (
          /* ÖZEL FİZİKSEL OLAY ANİMASYONU (yalnızca yıldırım vb. özel sahne veya cue boşsa) */
          <EventDramaScene
            eventType={(eventDrama && eventDrama.type) || 'causal_chain_reaction'}
            focalMotif={(eventDrama && eventDrama.focalMotif) || (activeCue && activeCue.visual_subject) || 'prism_light'}
            phaseLabels={(eventDrama && eventDrama.phaseLabels) || undefined}
            frame={frame}
            fps={fps}
            durationInFrames={block.durationInFrames || 90}
            accent={accent}
            secondary={secondary}
            hlBg={hlBg}
            hlText={hlText}
            isDark={isDark}
          />
        ) : inKineticHookWindow ? (
          /* HOOK MODU (hook_mode=kinetic_text, 0-2.5 sn): >= 96px büyük kinetik başlık + ilgili hook görseli, çift metin YOK */
          <div
            style={{
              position: 'absolute',
              left: 8,
              top: Math.max(90, sceneTitleTopLocal + 4),
              width: safeW - 16,
              height: STAGE_CANVAS_BOUNDS.height - Math.max(90, sceneTitleTopLocal + 4) - 12,
              borderRadius: 42,
              background: isDark
                ? `linear-gradient(160deg, rgba(15, 23, 42, 0.86) 0%, ${accent}24 100%)`
                : `linear-gradient(160deg, rgba(255, 255, 255, 0.94) 0%, ${accent}1A 100%)`,
              border: `4px solid ${accent}88`,
              boxShadow: `0 28px 66px rgba(2, 6, 23, ${isDark ? 0.54 : 0.16})`,
              padding: '38px 36px 28px',
              boxSizing: 'border-box',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 34,
              transform: `scale(${(slowStagePush * punchScale).toFixed(3)})`,
              zIndex: 9
            }}
          >
            <div
              style={{
                width: '100%',
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '10px 16px',
                textAlign: 'center'
              }}
            >
              {(() => {
                // Açılış cümlesini ASLA 12. kelimede ortadan kesme; cümlenin tamamını güvenli alana sığdır
                // ve seslendirme zaman damgalarıyla (block.tokens) uyumlu canlı kelime vurgusu uygula!
                const hookWords = String(block.hook_text || '').split(/\s+/).filter(Boolean).slice(0, 24);
                const hookJoined = hookWords.join(' ');
                const maxHookPx = hookWords.length <= 6 ? 88
                  : hookWords.length <= 10 ? 72
                  : hookWords.length <= 15 ? 58
                  : 48;
                const hookFontPx = fitWordFontPx(hookJoined, 770, maxHookPx, 44);
                const blockTokens = Array.isArray(block.tokens) ? block.tokens : [];
                return hookWords.map((word, wIdx) => {
                  const matchedTok = blockTokens[wIdx] || null;
                  const spokenStartF = matchedTok && Number.isFinite(matchedTok.spokenFrame) ? matchedTok.spokenFrame : (wIdx * 3);
                  const isSpokenNow = frame >= Math.max(0, spokenStartF - 3);
                  const wPop = spring({ frame: Math.max(0, frame - Math.min(wIdx * 2, 16)), fps, config: { damping: 14, stiffness: 210 } });
                  const cleanW = word.toLowerCase().replace(/[^a-z0-9çğıöşü]/gi, '');
                  const hlList = Array.isArray(block.highlight_words)
                    ? block.highlight_words.flatMap((h) => String(h || '').toLowerCase().split(/\s+/)).map((h) => h.replace(/[^a-z0-9çğıöşü]/gi, '')).filter(Boolean)
                    : [];
                  const isHeroOrHighlight = Boolean(
                    /\d/.test(word) ||
                    (block.hero_word && cleanW === String(block.hero_word).toLowerCase()) ||
                    (cleanW && hlList.includes(cleanW)) ||
                    (matchedTok && matchedTok.isHighlighted) ||
                    /\?$/.test(word)
                  );
                  const litNow = isHeroOrHighlight && (blockTokens.length ? isSpokenNow : true);
                  return (
                    <span
                      key={wIdx}
                      style={{
                        display: 'inline-block',
                        fontSize: hookFontPx,
                        lineHeight: 1.12,
                        fontWeight: 900,
                        letterSpacing: '-0.02em',
                        whiteSpace: 'nowrap',
                        wordBreak: 'keep-all',
                        overflowWrap: 'normal',
                        color: litNow ? hlBg : textColor,
                        textShadow: isDark ? '0 8px 28px rgba(0,0,0,0.72)' : 'none',
                        transform: `translateY(${((1 - wPop) * 14).toFixed(1)}px) scale(${(litNow ? 1.04 : (0.94 + 0.06 * wPop)).toFixed(3)})`,
                        opacity: blockTokens.length ? (isSpokenNow ? 1 : 0.72) : 1
                      }}
                    >
                      {word}
                    </span>
                  );
                });
              })()}
            </div>
            <div style={{ width: '96%', height: 555, position: 'relative', flexShrink: 0 }}>
              {(() => {
                // Açılış kancasında 2 ayrı öge varsa (ör. 0.0s'de 1. görsel merkezde, 2.2s'de 1. görsel sola kayıp 2. görsel sağdan girer)
                // izleyiciyi ilk 5 saniyede dinamik ilerleyen çok ögeli görsel kurguyla kilitle!
                const rawHookMotif = String(block.hook_visual || '').trim();
                const hookSpokenLow = `${block.spoken_line || ''} ${block.hook_text || ''} ${block.visual_goal || ''}`.toLowerCase();
                const hasPoliteInsultContrast = /\b(polite|smile|compliment|warm)\b/.test(hookSpokenLow) && /\b(insult|dagger|sharp|harsh|foolish)\b/.test(hookSpokenLow);
                const firstCue = cues[0] || activeCue;
                const secondCue = cues.length >= 2 ? cues[1] : null;
                const hookHasDualProps = Boolean(
                  !hasPoliteInsultContrast &&
                  firstCue &&
                  secondCue &&
                  (firstCue.sticker_data_uri || firstCue.svg_spec || secondCue.sticker_data_uri || secondCue.svg_spec) &&
                  resolveVisualFamilyKey(firstCue.visual_subject) !== resolveVisualFamilyKey(secondCue.visual_subject)
                );

                if (hookHasDualProps) {
                  const splitStart = Math.max(12, secondCue.enterFrame || 45);
                  const splitProg = frame >= splitStart
                    ? spring({ frame: frame - splitStart, fps, config: { damping: 14, stiffness: 175 } })
                    : 0;
                  const firstLeftPct = 13 * (1 - splitProg);
                  const firstWidthPct = 74 - 29 * splitProg;
                  const secondPop = frame >= splitStart
                    ? spring({ frame: frame - splitStart, fps, config: { damping: 13, stiffness: 195 } })
                    : 0;
                  const firstCallout = clampMaxTwoWords(firstCue.callout_text || '');
                  const secondCallout = clampMaxTwoWords(secondCue.callout_text || '');
                  const relText = clampMaxTwoWords(secondCue.relation_label || '').toUpperCase();
                  return (
                    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
                      <div
                        style={{
                          position: 'absolute',
                          left: `${firstLeftPct.toFixed(2)}%`,
                          top: 4,
                          width: `${firstWidthPct.toFixed(2)}%`,
                          height: '92%',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          paddingBottom: firstCallout ? 54 : 0,
                          boxSizing: 'border-box'
                        }}
                      >
                        <IllustrationMotif
                          motif={firstCue.visual_subject || rawHookMotif || 'spark_gear'}
                          stickerDataUri={firstCue.sticker_data_uri || block.hook_sticker_data_uri || null}
                          svgSpec={firstCue.svg_spec || block.hook_svg_spec || null}
                          action={firstCue.action || 'drop_splash'}
                          frame={frame}
                          fps={fps}
                          accent={firstCue.color || accent}
                          secondary={secondary}
                          emotion={charEmotion}
                          pose={effectiveCharPose}
                          characterVariant={charVariant}
                          statNumber={firstCue.stat_number || block.spoken_number || null}
                          visualGoal={block.visual_goal || ''}
                          subjectLabel={firstCue.trigger_phrase || firstCallout}
                          spokenLine={block.spoken_line || block.hook_text || ''}
                          bodyText={block.body_text || ''}
                          highlightWords={block.highlight_words || []}
                          activeStageIndex={0}
                          totalStages={cues.length}
                          triggerPhrase={firstCue.trigger_phrase || ''}
                          durationInFrames={block.durationInFrames || 120}
                          contrastFrame={block.hook_contrast_frame || null}
                          isLastBlock={false}
                          cardType={block.card_type || 'diagram_stage'}
                          blockIndex={block.index || 0}
                          isDark={isDark}
                        />
                        {Boolean(firstCallout) && (
                          <div
                            style={{
                              position: 'absolute',
                              bottom: 4,
                              left: '50%',
                              transform: 'translateX(-50%)',
                              padding: '7px 18px',
                              borderRadius: 999,
                              backgroundColor: splitProg < 0.5 ? hlBg : (isDark ? 'rgba(15,23,42,0.92)' : 'rgba(255,255,255,0.96)'),
                              color: splitProg < 0.5 ? hlText : textColor,
                              border: splitProg < 0.5 ? 'none' : `2.5px solid ${accent}88`,
                              fontSize: 22,
                              fontWeight: 900,
                              letterSpacing: '0.04em',
                              textTransform: 'uppercase',
                              whiteSpace: 'nowrap'
                            }}
                          >
                            {firstCallout}
                          </div>
                        )}
                      </div>

                      {splitProg > 0.15 && (
                        <svg
                          viewBox="0 0 120 120"
                          width={96}
                          height={96}
                          style={{
                            position: 'absolute',
                            left: '50%',
                            top: '44%',
                            transform: `translate(-50%, -50%) scale(${(0.75 + 0.25 * splitProg).toFixed(3)})`,
                            opacity: Math.min(1, splitProg * 1.25),
                            pointerEvents: 'none',
                            zIndex: 6
                          }}
                        >
                          <path d="M 16 60 Q 60 40 96 60" fill="none" stroke={accent} strokeWidth="8" strokeLinecap="round" />
                          <polyline points="78,44 100,60 78,76" fill="none" stroke={hlBg} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
                          {Boolean(relText) && (
                            <g transform="translate(60, 96)">
                              <rect x="-56" y="-17" width="112" height="34" rx="17" fill={isDark ? 'rgba(15,23,42,0.94)' : 'rgba(255,255,255,0.96)'} stroke={accent} strokeWidth="2.5" />
                              <text x="0" y="6" textAnchor="middle" fill={isDark ? '#F8FAFC' : '#0F172A'} fontSize="15" fontWeight="900" fontFamily="'Segoe UI', Arial, sans-serif">
                                {relText.slice(0, 10)}
                              </text>
                            </g>
                          )}
                        </svg>
                      )}

                      {frame >= splitStart && (
                        <div
                          style={{
                            position: 'absolute',
                            right: '0%',
                            top: 4,
                            width: '45%',
                            height: '92%',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            paddingBottom: secondCallout ? 54 : 0,
                            boxSizing: 'border-box',
                            transform: `translate3d(${((1 - secondPop) * 62).toFixed(1)}px, 0, 0) scale(${(0.74 + 0.26 * secondPop).toFixed(3)})`,
                            opacity: Math.min(1, secondPop * 1.25)
                          }}
                        >
                          <IllustrationMotif
                            motif={secondCue.visual_subject || 'spark_gear'}
                            stickerDataUri={secondCue.sticker_data_uri || null}
                            svgSpec={secondCue.svg_spec || null}
                            action={secondCue.action || 'unlock_pop'}
                            frame={frame}
                            fps={fps}
                            accent={secondCue.color || accent}
                            secondary={secondary}
                            emotion={charEmotion}
                            pose={effectiveCharPose}
                            characterVariant={charVariant}
                            statNumber={secondCue.stat_number || null}
                            visualGoal={block.visual_goal || ''}
                            subjectLabel={secondCue.trigger_phrase || secondCallout}
                            spokenLine={block.spoken_line || block.hook_text || ''}
                            bodyText={block.body_text || ''}
                            highlightWords={block.highlight_words || []}
                            activeStageIndex={1}
                            totalStages={cues.length}
                            triggerPhrase={secondCue.trigger_phrase || ''}
                            durationInFrames={block.durationInFrames || 120}
                            contrastFrame={block.hook_contrast_frame || null}
                            isLastBlock={false}
                            cardType={block.card_type || 'diagram_stage'}
                            blockIndex={block.index || 0}
                            isDark={isDark}
                          />
                          {Boolean(secondCallout) && (
                            <div
                              style={{
                                position: 'absolute',
                                bottom: 4,
                                left: '50%',
                                transform: 'translateX(-50%)',
                                padding: '7px 18px',
                                borderRadius: 999,
                                backgroundColor: hlBg,
                                color: hlText,
                                fontSize: 22,
                                fontWeight: 900,
                                letterSpacing: '0.04em',
                                textTransform: 'uppercase',
                                whiteSpace: 'nowrap',
                                boxShadow: `0 10px 24px ${hlBg}55`
                              }}
                            >
                              {secondCallout}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                }

                const activeCueMotif = activeCue && activeCue.visual_subject ? String(activeCue.visual_subject).trim() : '';
                const effectiveHookMotif = hasPoliteInsultContrast
                  ? 'dagger_to_smile'
                  : (activeIdx > 0 && activeCueMotif
                    ? activeCueMotif
                    : (rawHookMotif || activeCueMotif || 'battery_charge'));
                return (
                  <IllustrationMotif
                    motif={effectiveHookMotif}
                    stickerDataUri={(activeCue && activeCue.sticker_data_uri) || block.hook_sticker_data_uri || null}
                    svgSpec={(activeCue && activeCue.svg_spec) || block.hook_svg_spec || null}
                    action={(activeCue && activeCue.action) || 'drop_splash'}
                    frame={frame}
                    fps={fps}
                    accent={accent}
                    secondary={secondary}
                    emotion={charEmotion}
                    pose={effectiveCharPose}
                    characterVariant={charVariant}
                    statNumber={block.spoken_number || null}
                    visualGoal={block.visual_goal || ''}
                    subjectLabel={(activeCue && (activeCue.trigger_phrase || activeCue.callout_text)) || ''}
                    spokenLine={block.spoken_line || block.hook_text || ''}
                    bodyText={block.body_text || ''}
                    highlightWords={block.highlight_words || []}
                    activeStageIndex={activeIdx}
                    totalStages={cues.length}
                    triggerPhrase={(activeCue && activeCue.trigger_phrase) || ''}
                    durationInFrames={block.durationInFrames || 120}
                    contrastFrame={block.hook_contrast_frame || null}
                    isLastBlock={Boolean(block.isLast)}
                    cardType={block.card_type || 'diagram_stage'}
                    blockIndex={block.index || 0}
                    isDark={isDark}
                  />
                );
              })()}
            </div>
          </div>
        ) : isActiveDataVisual ? (
          /* VERİ & ANAHTAR KELİME GÖRSEL KARTI — Tam ekran, kanal rozeti & sahne başlığının altında, sıfır çakışma */
          <>
            <div
              style={{
                position: 'absolute',
                left: 8,
                top: contentClearTopLocal,
                width: safeW - 16,
                height: layoutEnhanced ? Math.min(1120, STAGE_CANVAS_BOUNDS.height - contentClearTopLocal - 20) : 920,
                transform: `scale(${(slowStagePush * punchScale).toFixed(3)})`,
                zIndex: 6
              }}
            >
              <DataVisualCard
                visualType={activeCue.visual_type}
                data={activeCue.data}
                frame={activeLocalF}
                fps={fps}
                accent={activeCue.color || accent}
                secondary={activeCue.secondaryColor || secondary}
                hlBg={hlBg}
                hlText={hlText}
                isDark={isDark}
              />
            </div>
            {/* Reactor karakter: karaktersiz modda ve büyük veri kartlarıyla çakışıyorsa gizlenir */}
            {!isEventDramaMode && layoutEnhanced && charMode === 'reactor' && activeCue.visual_type !== 'ab_bubbles' && activeCue.visual_type !== 'word_card' && (
              <div
                style={{
                  position: 'absolute',
                  right: 12,
                  bottom: 12,
                  width: 196,
                  height: 196,
                  borderRadius: '50%',
                  border: `4px solid ${accent}`,
                  background: isDark ? 'rgba(15, 23, 42, 0.90)' : 'rgba(255, 255, 255, 0.95)',
                  overflow: 'hidden',
                  boxShadow: `0 14px 34px rgba(2, 6, 23, 0.45)`,
                  zIndex: 8
                }}
              >
                <IllustrationMotif
                  motif="character"
                  frame={frame}
                  fps={fps}
                  accent={accent}
                  secondary={secondary}
                  emotion={charEmotion}
                  pose={charPose}
                  characterVariant={charVariant}
                />
              </div>
            )}
          </>
        ) : (
          <>
            {/* Çeşitlendirilmiş sahne atmosferi: kapanışta sakin ufuk ışığı, ara sahnelerde zone/card_type ile değişen zemin */}
            {layoutEnhanced && (() => {
              if (block.isLast) {
                // Kapanış sahnesinde kutusuz, dingin ve ferah final ışığı
                return (
                  <div style={{ position: 'absolute', left: 0, top: 64, width: safeW, height: STAGE_CANVAS_BOUNDS.height - 72, overflow: 'hidden', pointerEvents: 'none', zIndex: 0 }}>
                    <svg viewBox="0 0 904 1240" width="100%" height="100%" style={{ position: 'absolute', inset: 0 }}>
                      <ellipse cx="452" cy="520" rx="440" ry="380" fill={secondary} opacity={isDark ? 0.16 : 0.11} />
                      <ellipse cx="452" cy="600" rx="320" ry="260" fill={accent} opacity={isDark ? 0.14 : 0.09} />
                      <path d={`M 0 880 Q 260 ${840 + Math.sin(t * 1.4) * 14} 520 880 T 904 860`} fill="none" stroke={secondary} strokeWidth="3" opacity="0.34" />
                    </svg>
                  </div>
                );
              }
              const stageTex = String((theme && theme.bg_texture) || '');
              const stageVariantIdx = ((block.index || 0) + String(block.card_type || '').length + stageTex.length) % 4;
              if (block.card_type === 'comparison_card' || block.zone === 'split_horizontal') {
                // Karşılaştırma sahneleri için çift kutuplu bölünmüş atmosfer
                return (
                  <div style={{ position: 'absolute', left: 0, top: 68, width: safeW, height: STAGE_CANVAS_BOUNDS.height - 76, overflow: 'hidden', pointerEvents: 'none', zIndex: 0 }}>
                    <svg viewBox="0 0 904 1240" width="100%" height="100%" style={{ position: 'absolute', inset: 0 }}>
                      <ellipse cx="240" cy="520" rx="280" ry="340" fill={accent} opacity={isDark ? 0.16 : 0.10} />
                      <ellipse cx="664" cy="520" rx="280" ry="340" fill={secondary} opacity={isDark ? 0.16 : 0.10} />
                      <line x1="452" y1="160" x2="452" y2="920" stroke={accent} strokeWidth="2" strokeDasharray="10 14" opacity="0.24" />
                    </svg>
                  </div>
                );
              }
              if (stageVariantIdx === 0) {
                // Çerçevesiz saf atmosferik odak halkaları
                return (
                  <div style={{ position: 'absolute', left: 0, top: 68, width: safeW, height: STAGE_CANVAS_BOUNDS.height - 76, overflow: 'hidden', pointerEvents: 'none', zIndex: 0 }}>
                    <svg viewBox="0 0 904 1240" width="100%" height="100%" style={{ position: 'absolute', inset: 0 }}>
                      <ellipse cx="452" cy="480" rx="410" ry="380" fill={accent} opacity={isDark ? 0.14 : 0.10} />
                      <ellipse cx="520" cy="880" rx="340" ry="280" fill={secondary} opacity={isDark ? 0.12 : 0.09} />
                      <circle cx="452" cy="540" r="340" fill="none" stroke={accent} strokeWidth="2.5" strokeDasharray="14 18" opacity="0.22" />
                    </svg>
                  </div>
                );
              }
              if (stageVariantIdx === 1) {
                // Organik akışkan eğri zemin (kutu/ızgara yok)
                return (
                  <div style={{ position: 'absolute', left: 0, top: 68, width: safeW, height: STAGE_CANVAS_BOUNDS.height - 76, overflow: 'hidden', pointerEvents: 'none', zIndex: 0 }}>
                    <svg viewBox="0 0 904 1240" width="100%" height="100%" style={{ position: 'absolute', inset: 0 }}>
                      <path d="M 0 260 Q 320 140 620 300 T 904 220 L 904 940 Q 600 1080 300 920 T 0 980 Z" fill={accent} opacity={isDark ? 0.13 : 0.09} />
                      <path d="M 0 540 Q 360 440 680 580 T 904 520" fill="none" stroke={secondary} strokeWidth="3.5" opacity="0.26" />
                    </svg>
                  </div>
                );
              }
              if (stageVariantIdx === 2) {
                // Çerçevesiz diyagonal ışık atmosferi (kart içinde çift kutu / iç içe kenarlık YOK)
                return (
                  <div
                    style={{
                      position: 'absolute',
                      left: 0,
                      top: 68,
                      width: safeW,
                      height: STAGE_CANVAS_BOUNDS.height - 76,
                      background: isDark
                        ? `linear-gradient(135deg, ${accent}16 0%, transparent 48%, ${secondary}18 100%)`
                        : `linear-gradient(135deg, ${accent}12 0%, transparent 52%, ${secondary}14 100%)`,
                      overflow: 'hidden',
                      pointerEvents: 'none',
                      zIndex: 0
                    }}
                  />
                );
              }
              // Yumuşak spot ışıklı açık sahne
              return (
                <div
                  style={{
                    position: 'absolute',
                    left: 8,
                    top: 72,
                    width: safeW - 16,
                    height: STAGE_CANVAS_BOUNDS.height - 84,
                    borderRadius: 40,
                    background: isDark
                      ? `radial-gradient(ellipse at 50% 38%, ${accent}24 0%, rgba(15, 23, 42, 0.36) 62%, transparent 100%)`
                      : `radial-gradient(ellipse at 50% 38%, rgba(255,255,255,0.78) 0%, ${accent}16 64%, transparent 100%)`,
                    pointerEvents: 'none',
                    zIndex: 0
                  }}
                />
              );
            })()}
            {/* Yalnızca senaryo aksiyonuna özel kısa efekt */}
            <SemanticActionFx
              action={activeCue.action}
              cx={activeCx}
              cy={activeCy}
              localF={activeLocalF}
              fps={fps}
              accent={activeCue.color || accent}
              hlBg={hlBg}
            />

            {/* Sahnedeki kalıcı düğümler arasındaki canlı sebep-sonuç okları & karakter işaret ışığı */}
            {(() => {
              const lowerTop = Math.max(contentClearTopLocal + 515, 748);
              const lowerH = Math.min(540, STAGE_CANVAS_BOUNDS.height - lowerTop - 16);
              const isCharFreeTwo = isEventDramaMode && persistentNodes.length === 2;
              const isCharFreeThree = isEventDramaMode && persistentNodes.length >= 3;
              const multiSlotRects = isCharFreeTwo
                ? [
                  clampNodeRectBelowHeader({ left: 14, top: contentClearTopLocal, width: 458, height: 505 }, contentClearTopLocal, safeNodeBottomLocal),
                  { left: 430, top: Math.max(contentClearTopLocal + 492, 732), width: 458, height: Math.min(545, STAGE_CANVAS_BOUNDS.height - Math.max(contentClearTopLocal + 492, 732) - 16) },
                  { left: 430, top: Math.max(contentClearTopLocal + 492, 732), width: 458, height: Math.min(545, STAGE_CANVAS_BOUNDS.height - Math.max(contentClearTopLocal + 492, 732) - 16) }
                ]
                : (isCharFreeThree
                  ? [
                    clampNodeRectBelowHeader({ left: 8, top: contentClearTopLocal, width: 438, height: 455 }, contentClearTopLocal, safeNodeBottomLocal),
                    clampNodeRectBelowHeader({ left: 458, top: contentClearTopLocal, width: 438, height: 455 }, contentClearTopLocal, safeNodeBottomLocal),
                    { left: 158, top: lowerTop, width: 588, height: lowerH }
                  ]
                  : [
                    clampNodeRectBelowHeader({ left: 8, top: contentClearTopLocal, width: 438, height: 455 }, contentClearTopLocal, safeNodeBottomLocal),
                    clampNodeRectBelowHeader({ left: 458, top: contentClearTopLocal, width: 438, height: 455 }, contentClearTopLocal, safeNodeBottomLocal),
                    { left: 454, top: lowerTop, width: 440, height: lowerH }
                  ]);

              return (
                <>
            <svg viewBox="0 0 904 1320" width="100%" height="100%" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 7 }}>
              {persistentNodes.map((node, nIdx) => {
                if (nIdx === 0) return null;
                const prevNode = persistentNodes[nIdx - 1];
                const nodeAge = Math.max(0, frame - (node.enterFrame || 0));
                const drawPop = spring({ frame: nodeAge, fps, config: { damping: 16, stiffness: 150 } });
                const arrowFromRect = multiActive
                  ? multiSlotRects[Math.min(nIdx - 1, 2)]
                  : clampNodeRectBelowHeader(resolveZoneRect(prevNode.position), contentClearTopLocal, safeNodeBottomLocal);
                const arrowToRect = multiActive
                  ? multiSlotRects[Math.min(nIdx, 2)]
                  : clampNodeRectBelowHeader(resolveZoneRect(node.position), contentClearTopLocal, STAGE_CANVAS_BOUNDS.height - 16);
                return (
                  <PersistentCausalArrow
                    key={`link-${prevNode.index}-${node.index}`}
                    fromRect={arrowFromRect}
                    toRect={arrowToRect}
                    drawPop={drawPop}
                    t={t}
                    accent={node.color || accent}
                    hlBg={hlBg}
                    relationLabel={sanitizeCanvasLabel(node.relation_label || '')}
                    isDark={isDark}
                    legacyFonts={block.data_visuals_enabled === false}
                  />
                );
              })}
              {!isEventDramaMode && !isSoloStage && (
                <CharacterGuideSightline
                  charRect={charRect}
                  targetRect={clampNodeRectBelowHeader(activeRect, contentClearTopLocal, safeNodeBottomLocal)}
                  age={activeLocalF}
                  accent={accent}
                  hlBg={hlBg}
                />
              )}
            </svg>

            {/* Sahne yerleşimi: layout.zone ("top", "center", "bottom", "split_horizontal", "split_vertical", "full_stage") ve card_type ile dinamik konum & stil */}
            {persistentNodes.map((node, pIdx) => {
              const isCurrent = node.index === activeCue.index;
              const isSolo = persistentNodes.length === 1;
              const isDockedAnchor = multiActive && pIdx === 0;
              const isDockedSecond = multiActive && pIdx === 1;
              const isDockedThird = multiActive && pIdx === 2;
              const soloStartRect = clampNodeRectBelowHeader(
                layoutEnhanced
                  ? resolveStoryboardBlockRect(block.zone, block.card_type, contentClearTopLocal, safeNodeBottomLocal, isEventDramaMode, Boolean(block.isLast))
                  : SPATIAL_ZONE_RECTS.center_hero,
                contentClearTopLocal,
                safeNodeBottomLocal
              );
              let nodeRect;
              if (isSolo) {
                nodeRect = soloStartRect;
              } else if (isDockedAnchor) {
                // Mevcut grafiği ekrandan silmek yerine merkezden sol üst tarafa (upper_left) yumuşakça kaydır
                const leftDockRect = multiSlotRects[0];
                nodeRect = {
                  left: Math.round(soloStartRect.left + (leftDockRect.left - soloStartRect.left) * dockSlideProgress),
                  top: Math.round(soloStartRect.top + (leftDockRect.top - soloStartRect.top) * dockSlideProgress),
                  width: Math.round(soloStartRect.width + (leftDockRect.width - soloStartRect.width) * dockSlideProgress),
                  height: Math.round(soloStartRect.height + (leftDockRect.height - soloStartRect.height) * dockSlideProgress)
                };
              } else if (isDockedSecond) {
                nodeRect = multiSlotRects[1];
              } else if (isDockedThird) {
                nodeRect = multiSlotRects[2];
              } else {
                nodeRect = clampNodeRectBelowHeader(resolveZoneRect(node.position, layoutArchetype, layoutEnhanced), contentClearTopLocal, safeNodeBottomLocal);
              }
              const localF = Math.max(0, frame - (node.enterFrame || 0));
              const nodeFamilyKey = resolveVisualFamilyKey(node.visual_subject);
              const prevCueInBlock = node.index > 0 ? cues[node.index - 1] : null;
              const sameFamilyContinuation = Boolean(prevCueInBlock && resolveVisualFamilyKey(prevCueInBlock.visual_subject) === nodeFamilyKey);
              const enterPop = (node.alreadyOnStage || sameFamilyContinuation || isDockedAnchor)
                ? 1
                : spring({ frame: node.index === 0 ? (localF + 3) : localF, fps, config: { damping: 14, stiffness: 195 } });
              const variedActions = ['tap_ripple', 'swoosh_enter', 'unlock_pop', 'write_stroke', 'compare_tilt', 'drop_splash'];
              const effectiveAction = node.action || variedActions[((block.index || 0) + node.index) % variedActions.length];
              const tr = computeNodeEntrance(effectiveAction, enterPop, t, node.alreadyOnStage || sameFamilyContinuation || isDockedAnchor);
              const soloBoost = isSolo ? 1.03 : (isCurrent ? 1.02 : 0.94);
              const nodeOpacity = isDockedAnchor ? 0.96 : (isCurrent ? Math.min(1, 0.55 + enterPop * 0.55) : 0.92);
              const isCleanCard = node.container_style === 'clean_card';
              const showHalo = !block.isLast && (node.container_style === 'subtle_halo' || node.container_style === 'free_floating');
              const nodeAccent = node.color || accent;
              const nodeSecondary = node.secondaryColor || secondary;
              const cardFrameStyle = resolveCardFrameStyle(block.card_type, isCleanCard, isDark, nodeAccent, nodeSecondary, Boolean(block.isLast));
              const calloutPop = spring({ frame: Math.max(0, localF - 2), fps, config: { damping: 14, stiffness: 210 } });

              return (
                <div
                  key={(isSolo || isDockedAnchor) ? `focus-${block.index}-${nodeFamilyKey}` : `node-${node.index}-${node.visual_subject}`}
                  style={{
                    position: 'absolute',
                    left: nodeRect.left,
                    top: nodeRect.top,
                    width: nodeRect.width,
                    height: nodeRect.height,
                    boxSizing: 'border-box',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    ...cardFrameStyle,
                    filter: cardFrameStyle.border === 'none' ? `drop-shadow(0 18px 28px rgba(2, 6, 23, ${isDark ? '0.52' : '0.14'}))` : 'none',
                    transform: `translate3d(${tr.tx.toFixed(1)}px, ${tr.ty.toFixed(1)}px, 0) scale(${(tr.scale * soloBoost * slowStagePush * (isCurrent ? punchScale : 1)).toFixed(3)}) rotate(${tr.rot.toFixed(2)}deg)`,
                    opacity: nodeOpacity,
                    zIndex: isCurrent ? 5 : 4
                  }}
                >
                  {showHalo && (
                    <div
                      style={{
                        position: 'absolute',
                        inset: -16,
                        borderRadius: '50%',
                        background: `radial-gradient(circle, ${nodeAccent}${isDark ? (isCurrent ? '32' : '1D') : (isCurrent ? '24' : '15')} 0%, transparent 72%)`,
                        pointerEvents: 'none'
                      }}
                    />
                  )}
                  <div style={{ width: '98%', height: '98%', paddingBottom: node.callout_text ? 62 : 0, boxSizing: 'border-box', position: 'relative', zIndex: 2 }}>
                    <IllustrationMotif
                      motif={node.visual_subject}
                      stickerDataUri={node.sticker_data_uri || null}
                      svgSpec={node.svg_spec || null}
                      action={effectiveAction}
                      frame={frame}
                      fps={fps}
                      accent={nodeAccent}
                      secondary={nodeSecondary}
                      emotion={charEmotion}
                      pose={charPose}
                      characterVariant={charVariant}
                      statNumber={node.stat_number || block.spoken_number || null}
                      visualGoal={block.visual_goal || ''}
                      subjectLabel={node.trigger_phrase || node.callout_text || ''}
                      spokenLine={block.spoken_line || ''}
                      bodyText={block.body_text || ''}
                      highlightWords={block.highlight_words || []}
                      activeStageIndex={node.index}
                      totalStages={cues.length}
                      triggerPhrase={node.trigger_phrase || ''}
                      durationInFrames={block.durationInFrames || 120}
                      contrastFrame={block.hook_contrast_frame || null}
                      isLastBlock={Boolean(block.isLast)}
                      cardType={block.card_type || 'diagram_stage'}
                      blockIndex={block.index || 0}
                      isDark={isDark}
                    />
                  </div>

                  {Boolean(node.callout_text) && (
                    <div
                      style={block.data_visuals_enabled === false ? {
                        position: 'absolute',
                        bottom: 10,
                        left: '50%',
                        maxWidth: '92%',
                        padding: '8px 18px',
                        borderRadius: 999,
                        backgroundColor: isCurrent ? hlBg : (isDark ? 'rgba(15,23,42,0.88)' : 'rgba(255,255,255,0.94)'),
                        color: isCurrent ? hlText : textColor,
                        border: isCurrent ? 'none' : `2px solid ${nodeAccent}77`,
                        fontSize: 22,
                        fontWeight: 900,
                        letterSpacing: '0.04em',
                        textTransform: 'uppercase',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        boxShadow: isCurrent ? `0 10px 24px ${hlBg}55` : 'none',
                        transform: `translateX(-50%) scale(${(0.90 + 0.10 * calloutPop).toFixed(3)})`,
                        opacity: Math.min(1, calloutPop * 1.2),
                        zIndex: 6
                      } : {
                        position: 'absolute',
                        bottom: 10,
                        left: '50%',
                        maxWidth: '92%',
                        padding: '8px 22px',
                        borderRadius: 999,
                        backgroundColor: isCurrent ? hlBg : (isDark ? 'rgba(15,23,42,0.92)' : 'rgba(255,255,255,0.96)'),
                        color: isCurrent ? hlText : textColor,
                        border: isCurrent ? 'none' : `3px solid ${nodeAccent}88`,
                        fontSize: fitLineFontPx(clampMaxTwoWords(node.callout_text), Math.max(190, nodeRect.width - 84), 32, 22),
                        fontWeight: 900,
                        letterSpacing: '0.04em',
                        textTransform: 'uppercase',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        boxShadow: isCurrent ? `0 12px 28px ${hlBg}55` : 'none',
                        transform: `translateX(-50%) scale(${(0.92 + 0.08 * calloutPop).toFixed(3)})`,
                        opacity: Math.min(1, calloutPop * 1.2),
                        zIndex: 6
                      }}
                    >
                      {clampMaxTwoWords(node.callout_text)}
                    </div>
                  )}
                </div>
              );
            })}
                </>
              );
            })()}

            {/* ANA ANLATICI REHBER KARAKTER — Karaktersiz bilimsel/efsane/köken modunda EKRANA ÇIKMAZ */}
            {!isEventDramaMode && (
              <div
                style={{
                  position: 'absolute',
                  left: charRect.left,
                  top: charRect.top,
                  width: charRect.width,
                  height: charRect.height,
                  display: 'flex',
                  alignItems: 'flex-end',
                  justifyContent: 'center',
                  filter: `drop-shadow(0 20px 30px rgba(2, 6, 23, ${isDark ? '0.62' : '0.20'}))`,
                  transform: `translateY(${charBounce.toFixed(1)}px) scaleX(${faceFlipX})`,
                  zIndex: 6
                }}
              >
                <div style={{ width: '100%', height: '100%' }}>
                  <IllustrationMotif
                    motif="character"
                    frame={frame}
                    fps={fps}
                    accent={accent}
                    secondary={secondary}
                    emotion={charEmotion}
                    pose={effectiveCharPose}
                    characterVariant={charVariant}
                  />
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* ALT GÜVENLİ SABİT KÜMÜLATİF ALTYAZI KONUMU (y=1445..1665) — kinetic_text hook sırasında (0-2.5 sn) gizlenir (çift metin yok) */}
      {!inKineticHookWindow && (
        <div
          style={{
            position: 'absolute',
            left: subtitleAnchor.xMin,
            top: subtitleAnchor.yMin,
            width: subtitleAnchor.width,
            height: subtitleAnchor.height,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '0 10px',
            boxSizing: 'border-box',
            zIndex: 8
          }}
        >
          {SubtitleRenderer && (
            <SubtitleRenderer
              chunks={block.phraseChunks}
              fallbackTokens={block.tokens}
              frame={frame}
              fps={fps}
              textColor={textColor}
              hlBg={hlBg}
              hlText={hlText}
              highlightStyle={hlStyle}
              heroWord={block.hero_word || ''}
              isDark={isDark}
              fontSize={64}
            />
          )}
        </div>
      )}
    </AbsoluteFill>
  );
};
