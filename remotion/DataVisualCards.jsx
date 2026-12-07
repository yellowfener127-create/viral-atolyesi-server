import React from 'react';
import { interpolate, spring } from 'remotion';

export const MIN_CANVAS_LABEL_FONT_PX = 44;
export const HERO_WORD_MIN_FONT_PX = 160;

const BANNED_META_RE = /^(?:trigger\s+word|key\s+word|keyword|sensory|autonomy|sensory\s*\/\s*autonomy|meta\s+tag|placeholder)$/i;

export const sanitizeCanvasLabel = (raw) => {
  const txt = String(raw || '').replace(/[_]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!txt || BANNED_META_RE.test(txt) || /\b(trigger\s+word|key\s+word)\b/i.test(txt)) return '';
  return txt;
};

export const clampMaxTwoWords = (raw) => {
  const clean = sanitizeCanvasLabel(raw);
  const words = clean.split(' ').filter(Boolean);
  return words.slice(0, 2).join(' ');
};

/**
 * Uzun kelimelerin satır ortasından bölünmesini ("BLUEPRI / NT" gibi) kesin olarak engeller:
 * kutu genişliğine göre en uzun kelimenin sığacağı maksimum font boyutunu dinamik hesaplar.
 */
export const fitWordFontPx = (text, maxWidthPx, maxPx, minPx = MIN_CANVAS_LABEL_FONT_PX) => {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return maxPx;
  const words = clean.split(' ').filter(Boolean);
  const longest = words.reduce((a, b) => (b.length > a.length ? b : a), '');
  const singleLineFit = Math.floor(maxWidthPx / Math.max(1, longest.length * 0.64));
  return Math.max(minPx, Math.min(maxPx, singleLineFit));
};

/**
 * Tek satırda (whiteSpace: 'nowrap') gösterilecek çok kelimeli başlık/rozetlerin
 * sağ kenardan kesilmesini veya taşmasını önler (tüm dize genişliğini ölçer).
 */
export const fitLineFontPx = (text, maxWidthPx, maxPx, minPx = MIN_CANVAS_LABEL_FONT_PX) => {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return maxPx;
  const fullLineFit = Math.floor(maxWidthPx / Math.max(1, clean.length * 0.68));
  return Math.max(minPx, Math.min(maxPx, fullLineFit));
};

const NO_BREAK_STYLE = Object.freeze({
  wordBreak: 'keep-all',
  overflowWrap: 'normal',
  hyphens: 'none'
});

const safeLabelSize = (size) => Math.max(MIN_CANVAS_LABEL_FONT_PX, Number(size) || MIN_CANVAS_LABEL_FONT_PX);

/**
 * 1) NUMBER CARD — Büyük animasyonlu sayı + en fazla 2 kelimelik net etiket (>= 44px)
 */
export const NumberCardVisual = ({ data = {}, frame, fps, accent, secondary, hlBg, hlText, isDark }) => {
  const pop = spring({ frame: Math.max(0, frame), fps, config: { damping: 14, stiffness: 185 } });
  const targetNum = Number(data.value);
  const hasNum = Number.isFinite(targetNum);
  // Yanıltıcı ara sayılar ("60 years" yerine "21 YEARS" gibi) ASLA ekrana basılmasın:
  // konuşulan kesin rakam doğrudan gösterilir, canlı hareketi spring ölçek + nabız efekti sağlar.
  const displayVal = hasNum
    ? (Number.isInteger(targetNum) ? String(targetNum) : targetNum.toFixed(1))
    : String(data.display || data.value || '20');
  const t = frame / Math.max(1, fps);
  const breathScale = 1 + Math.sin(t * 3.2) * 0.025;
  const unit = String(data.unit || '').trim();
  const label = clampMaxTwoWords(data.label || '');
  const subLabel = clampMaxTwoWords(data.sublabel || '');
  const fg = isDark ? '#F8FAFC' : '#0F172A';
  const cardBg = isDark ? 'rgba(15, 23, 42, 0.84)' : 'rgba(255, 255, 255, 0.94)';

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        borderRadius: 40,
        background: `linear-gradient(155deg, ${cardBg} 0%, ${accent}24 100%)`,
        border: `4px solid ${accent}`,
        boxShadow: `0 24px 60px rgba(2, 6, 23, ${isDark ? 0.55 : 0.18}), inset 0 0 40px ${accent}22`,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '36px 28px',
        boxSizing: 'border-box',
        gap: 18,
        transform: `scale(${((0.86 + 0.14 * pop) * breathScale).toFixed(3)})`
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'baseline',
          justifyContent: 'center',
          gap: 8,
          lineHeight: 0.96
        }}
      >
        <span
          style={{
            fontSize: 192,
            fontWeight: 900,
            letterSpacing: '-0.04em',
            color: hlBg || accent,
            textShadow: isDark ? `0 12px 36px ${(hlBg || accent)}55` : 'none'
          }}
        >
          {displayVal}
        </span>
        {Boolean(unit) && (
          <span
            style={{
              fontSize: 96,
              fontWeight: 900,
              color: fg
            }}
          >
            {unit}
          </span>
        )}
      </div>
      {Boolean(label) && (
        <div
          style={{
            fontSize: fitWordFontPx(label, 780, safeLabelSize(54), MIN_CANVAS_LABEL_FONT_PX),
            fontWeight: 900,
            letterSpacing: '0.03em',
            textTransform: 'uppercase',
            color: fg,
            textAlign: 'center',
            lineHeight: 1.12,
            maxWidth: '100%',
            ...NO_BREAK_STYLE
          }}
        >
          {label}
        </div>
      )}
      {Boolean(subLabel) && (
        <div
          style={{
            padding: '10px 28px',
            borderRadius: 999,
            backgroundColor: accent,
            color: '#0F172A',
            fontSize: fitWordFontPx(subLabel, 700, safeLabelSize(44), MIN_CANVAS_LABEL_FONT_PX),
            fontWeight: 900,
            letterSpacing: '0.03em',
            textTransform: 'uppercase',
            maxWidth: '100%',
            ...NO_BREAK_STYLE
          }}
        >
          {subLabel}
        </div>
      )}
    </div>
  );
};

/**
 * 2) COMPARE BARS — İki büyük karşılaştırmalı çubuk, gerçek sayılar ve <= 2 kelimelik >= 44px etiketler
 */
export const CompareBarsVisual = ({ data = {}, frame, fps, accent, secondary, hlBg, isDark }) => {
  const rawBars = Array.isArray(data.bars) && data.bars.length >= 2
    ? data.bars.slice(0, 2)
    : [
      { label: clampMaxTwoWords(data.left_label || 'BEFORE'), value: Number(data.left_value) || 2, unit: data.unit || '%' },
      { label: clampMaxTwoWords(data.right_label || 'AFTER'), value: Number(data.right_value) || 20, unit: data.unit || '%' }
    ];
  const maxVal = Math.max(1, ...rawBars.map((b) => Math.abs(Number(b.value) || 0)));
  const grow = spring({ frame: Math.max(0, frame), fps, config: { damping: 16, stiffness: 120 } });
  const fg = isDark ? '#F8FAFC' : '#0F172A';
  const cardBg = isDark ? 'rgba(15, 23, 42, 0.84)' : 'rgba(255, 255, 255, 0.94)';
  const heading = clampMaxTwoWords(data.title || '');

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        borderRadius: 40,
        background: `linear-gradient(160deg, ${cardBg} 0%, ${accent}18 100%)`,
        border: `4px solid ${accent}88`,
        boxShadow: `0 24px 60px rgba(2, 6, 23, ${isDark ? 0.52 : 0.16})`,
        padding: '32px 34px',
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        gap: 20
      }}
    >
      {Boolean(heading) && (
        <div
          style={{
            fontSize: fitLineFontPx(heading, 760, safeLabelSize(48), MIN_CANVAS_LABEL_FONT_PX),
            fontWeight: 900,
            textTransform: 'uppercase',
            letterSpacing: '0.04em',
            color: fg,
            textAlign: 'center',
            maxWidth: '100%',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            ...NO_BREAK_STYLE
          }}
        >
          {heading}
        </div>
      )}

      <div style={{ flex: 1, display: 'flex', alignItems: 'flex-end', justifyContent: 'space-evenly', gap: 36, paddingTop: 18 }}>
        {rawBars.map((bar, idx) => {
          const val = Number(bar.value) || 0;
          const unit = bar.unit != null ? String(bar.unit) : (data.unit || '%');
          const ratio = Math.max(0.14, Math.min(1, Math.abs(val) / maxVal));
          const pctH = Math.round(ratio * 100 * Math.min(1, grow));
          const isWinner = idx === 1;
          const barCol = isWinner ? (hlBg || secondary) : accent;
          const shownNum = Number.isInteger(val) ? Math.round(val * Math.min(1, grow)) : (val * Math.min(1, grow)).toFixed(1);

          return (
            <div
              key={idx}
              style={{
                flex: 1,
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'flex-end',
                gap: 16
              }}
            >
              <div
                style={{
                  fontSize: 82,
                  fontWeight: 900,
                  color: barCol,
                  lineHeight: 1,
                  textShadow: isDark ? `0 8px 24px ${barCol}55` : 'none'
                }}
              >
                {shownNum}{unit}
              </div>

              <div
                style={{
                  width: '84%',
                  flex: 1,
                  display: 'flex',
                  alignItems: 'flex-end',
                  backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)',
                  borderRadius: 26,
                  padding: 8,
                  boxSizing: 'border-box'
                }}
              >
                <div
                  style={{
                    width: '100%',
                    height: `${Math.max(12, pctH)}%`,
                    borderRadius: 20,
                    background: `linear-gradient(180deg, ${barCol} 0%, ${barCol}BB 100%)`,
                    boxShadow: `0 12px 30px ${barCol}44`
                  }}
                />
              </div>

              <div
                style={{
                  fontSize: fitWordFontPx(clampMaxTwoWords(bar.label || (idx === 0 ? 'A' : 'B')), 360, safeLabelSize(46), MIN_CANVAS_LABEL_FONT_PX),
                  fontWeight: 900,
                  color: fg,
                  textTransform: 'uppercase',
                  textAlign: 'center',
                  lineHeight: 1.1,
                  maxWidth: '100%',
                  ...NO_BREAK_STYLE
                }}
              >
                {clampMaxTwoWords(bar.label || (idx === 0 ? 'A' : 'B'))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/**
 * 3) WORD CARD — Hero word dev tipografi (dinamik genişlik uyumlu; kelime asla ortadan bölünmez, yapay meta etiket basılmaz)
 */
export const WordCardVisual = ({ data = {}, frame, fps, accent, hlBg, hlText, isDark }) => {
  const pop = spring({ frame: Math.max(0, frame), fps, config: { damping: 12, stiffness: 200 } });
  const rawWord = String(data.word || data.label || 'BECAUSE').trim();
  const wordUpper = rawWord.toUpperCase();
  const quoted = `“${wordUpper}”`;
  // 836px kart iç genişliğine (padding 24px -> 788px) dinamik sığdır: "BECAUSE" dev 160px+, "BLUEPRINT" kırılmadan tek satır!
  const wordSize = fitWordFontPx(quoted, 770, wordUpper.length <= 7 ? 176 : 148, 64);
  const sub = clampMaxTwoWords(data.sublabel || '');
  const fg = isDark ? '#F8FAFC' : '#0F172A';
  const cardBg = isDark ? 'rgba(15, 23, 42, 0.88)' : 'rgba(255, 255, 255, 0.96)';

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        borderRadius: 44,
        background: `radial-gradient(ellipse at 50% 45%, ${(hlBg || accent)}33 0%, ${cardBg} 74%)`,
        border: `5px solid ${hlBg || accent}`,
        boxShadow: `0 28px 70px ${(hlBg || accent)}44`,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '32px 24px',
        boxSizing: 'border-box',
        gap: 24,
        overflow: 'hidden',
        transform: `scale(${(0.84 + 0.16 * pop).toFixed(3)})`
      }}
    >
      <div
        style={{
          fontSize: wordSize,
          fontWeight: 900,
          letterSpacing: '-0.03em',
          lineHeight: 1.04,
          color: hlBg || accent,
          textAlign: 'center',
          textShadow: isDark ? `0 14px 44px ${(hlBg || accent)}66` : 'none',
          whiteSpace: wordUpper.includes(' ') ? 'normal' : 'nowrap',
          maxWidth: '100%',
          ...NO_BREAK_STYLE
        }}
      >
        {quoted}
      </div>
      {Boolean(sub) && (
        <div
          style={{
            padding: '12px 32px',
            borderRadius: 999,
            backgroundColor: hlBg || accent,
            color: hlText || '#0F172A',
            fontSize: fitLineFontPx(sub, 700, safeLabelSize(46), MIN_CANVAS_LABEL_FONT_PX),
            fontWeight: 900,
            letterSpacing: '0.04em',
            textTransform: 'uppercase',
            whiteSpace: 'nowrap',
            maxWidth: '100%',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            ...NO_BREAK_STYLE
          }}
        >
          {sub}
        </div>
      )}
    </div>
  );
};

/**
 * 4) AB BUBBLES — İki konuşma balonu (A hali vs B hali) ve büyük sonuç yüzdeleri
 */
export const AbBubblesVisual = ({ data = {}, frame, fps, accent, secondary, hlBg, isDark }) => {
  const popA = spring({ frame: Math.max(0, frame), fps, config: { damping: 14, stiffness: 170 } });
  const popB = spring({ frame: Math.max(0, frame - 8), fps, config: { damping: 14, stiffness: 170 } });
  const a = data.bubble_a || { tag: 'NO REASON', quote: 'May I go first?', stat: '60%' };
  const b = data.bubble_b || { tag: '+ BECAUSE', quote: 'Because I need copies.', stat: '93%' };
  const fg = isDark ? '#F8FAFC' : '#0F172A';
  const boxBg = isDark ? 'rgba(15, 23, 42, 0.86)' : 'rgba(255, 255, 255, 0.95)';

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        gap: 28,
        padding: '10px 6px',
        boxSizing: 'border-box'
      }}
    >
      {/* Bubble A */}
      <div
        style={{
          flex: 1,
          borderRadius: 36,
          backgroundColor: boxBg,
          border: `4px solid ${accent}88`,
          padding: '26px 32px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 20,
          transform: `translateX(${((1 - popA) * -44).toFixed(1)}px)`,
          opacity: Math.min(1, popA * 1.2)
        }}
      >
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ fontSize: safeLabelSize(44), fontWeight: 900, color: accent, textTransform: 'uppercase' }}>
            {clampMaxTwoWords(a.tag || 'OPTION A')}
          </div>
          <div style={{ fontSize: safeLabelSize(46), fontWeight: 800, color: fg, lineHeight: 1.15 }}>
            {String(a.quote || '').slice(0, 44)}
          </div>
        </div>
        <div
          style={{
            fontSize: 92,
            fontWeight: 900,
            color: accent,
            padding: '14px 26px',
            borderRadius: 24,
            backgroundColor: `${accent}22`,
            lineHeight: 1
          }}
        >
          {String(a.stat || '60%')}
        </div>
      </div>

      {/* Bubble B */}
      <div
        style={{
          flex: 1,
          borderRadius: 36,
          backgroundColor: boxBg,
          border: `5px solid ${hlBg || secondary}`,
          boxShadow: `0 20px 50px ${(hlBg || secondary)}33`,
          padding: '26px 32px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 20,
          transform: `translateX(${((1 - popB) * 44).toFixed(1)}px)`,
          opacity: Math.min(1, popB * 1.2)
        }}
      >
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ fontSize: safeLabelSize(44), fontWeight: 900, color: hlBg || secondary, textTransform: 'uppercase' }}>
            {clampMaxTwoWords(b.tag || 'OPTION B')}
          </div>
          <div style={{ fontSize: safeLabelSize(46), fontWeight: 900, color: fg, lineHeight: 1.15 }}>
            {String(b.quote || '').slice(0, 44)}
          </div>
        </div>
        <div
          style={{
            fontSize: 98,
            fontWeight: 900,
            color: '#0F172A',
            padding: '16px 28px',
            borderRadius: 24,
            backgroundColor: hlBg || secondary,
            lineHeight: 1
          }}
        >
          {String(b.stat || '93%')}
        </div>
      </div>
    </div>
  );
};

/**
 * 5) STEPS — 3 büyük net adım kartı (>= 44px etiket)
 */
export const StepsVisual = ({ data = {}, frame, fps, accent, secondary, hlBg, isDark }) => {
  const list = Array.isArray(data.steps) && data.steps.length >= 2
    ? data.steps.slice(0, 3)
    : ['STEP ONE', 'STEP TWO', 'RESULT'];
  const fg = isDark ? '#F8FAFC' : '#0F172A';
  const boxBg = isDark ? 'rgba(15, 23, 42, 0.84)' : 'rgba(255, 255, 255, 0.94)';

  return (
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 24 }}>
      {list.map((stepText, idx) => {
        const pop = spring({ frame: Math.max(0, frame - idx * 7), fps, config: { damping: 14, stiffness: 180 } });
        const col = idx === list.length - 1 ? (hlBg || secondary) : accent;
        return (
          <div
            key={idx}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 24,
              padding: '26px 32px',
              borderRadius: 32,
              backgroundColor: boxBg,
              border: `4px solid ${col}`,
              transform: `translateY(${((1 - pop) * 24).toFixed(1)}px)`,
              opacity: Math.min(1, pop * 1.2)
            }}
          >
            <div
              style={{
                width: 78,
                height: 78,
                borderRadius: '50%',
                backgroundColor: col,
                color: '#0F172A',
                fontSize: safeLabelSize(48),
                fontWeight: 900,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}
            >
              {idx + 1}
            </div>
            <div style={{ fontSize: safeLabelSize(50), fontWeight: 900, color: fg, textTransform: 'uppercase', lineHeight: 1.12 }}>
              {clampMaxTwoWords(stepText)}
            </div>
          </div>
        );
      })}
    </div>
  );
};

/**
 * 6) BEFORE / AFTER — Net bölünmüş karşılaştırma kartı (>= 44px)
 */
export const BeforeAfterVisual = ({ data = {}, frame, fps, accent, secondary, hlBg, isDark }) => {
  const pop = spring({ frame: Math.max(0, frame), fps, config: { damping: 15, stiffness: 170 } });
  const before = typeof data.before === 'string'
    ? { label: 'MYTH', value: data.before }
    : (data.before || { label: 'BEFORE', value: 'CLAIM' });
  const after = typeof data.after === 'string'
    ? { label: 'FACT', value: data.after }
    : (data.after || { label: 'AFTER', value: 'TRUTH' });
  const fg = isDark ? '#F8FAFC' : '#0F172A';
  const boxBg = isDark ? 'rgba(15, 23, 42, 0.84)' : 'rgba(255, 255, 255, 0.94)';

  return (
    <div style={{ width: '100%', height: '100%', display: 'flex', gap: 24, alignItems: 'stretch', transform: `scale(${(0.9 + 0.1 * pop).toFixed(3)})` }}>
      <div
        style={{
          flex: 1,
          borderRadius: 36,
          backgroundColor: boxBg,
          border: `4px solid ${accent}88`,
          padding: 28,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 18
        }}
      >
        <div style={{ fontSize: safeLabelSize(44), fontWeight: 900, color: accent, textTransform: 'uppercase' }}>
          {clampMaxTwoWords(before.label || 'BEFORE')}
        </div>
        <div style={{ fontSize: fitWordFontPx(clampMaxTwoWords(before.value || ''), 350, safeLabelSize(64), MIN_CANVAS_LABEL_FONT_PX), fontWeight: 900, color: fg, textAlign: 'center', lineHeight: 1.08, maxWidth: '100%', ...NO_BREAK_STYLE }}>
          {clampMaxTwoWords(before.value || '')}
        </div>
      </div>

      <div
        style={{
          flex: 1,
          borderRadius: 36,
          backgroundColor: boxBg,
          border: `5px solid ${hlBg || secondary}`,
          boxShadow: `0 18px 46px ${(hlBg || secondary)}33`,
          padding: 28,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 18
        }}
      >
        <div style={{ fontSize: safeLabelSize(44), fontWeight: 900, color: hlBg || secondary, textTransform: 'uppercase', ...NO_BREAK_STYLE }}>
          {clampMaxTwoWords(after.label || 'AFTER')}
        </div>
        <div style={{ fontSize: fitWordFontPx(clampMaxTwoWords(after.value || ''), 350, safeLabelSize(64), MIN_CANVAS_LABEL_FONT_PX), fontWeight: 900, color: hlBg || secondary, textAlign: 'center', lineHeight: 1.08, maxWidth: '100%', ...NO_BREAK_STYLE }}>
          {clampMaxTwoWords(after.value || '')}
        </div>
      </div>
    </div>
  );
};

export const DataVisualCard = ({ visualType, data, frame, fps, accent, secondary, hlBg, hlText, isDark }) => {
  switch (visualType) {
    case 'number_card':
      return <NumberCardVisual data={data} frame={frame} fps={fps} accent={accent} secondary={secondary} hlBg={hlBg} hlText={hlText} isDark={isDark} />;
    case 'compare_bars':
      return <CompareBarsVisual data={data} frame={frame} fps={fps} accent={accent} secondary={secondary} hlBg={hlBg} isDark={isDark} />;
    case 'word_card':
      return <WordCardVisual data={data} frame={frame} fps={fps} accent={accent} hlBg={hlBg} hlText={hlText} isDark={isDark} />;
    case 'ab_bubbles':
      return <AbBubblesVisual data={data} frame={frame} fps={fps} accent={accent} secondary={secondary} hlBg={hlBg} isDark={isDark} />;
    case 'steps':
      return <StepsVisual data={data} frame={frame} fps={fps} accent={accent} secondary={secondary} hlBg={hlBg} isDark={isDark} />;
    case 'before_after':
      return <BeforeAfterVisual data={data} frame={frame} fps={fps} accent={accent} secondary={secondary} hlBg={hlBg} isDark={isDark} />;
    default:
      return null;
  }
};
