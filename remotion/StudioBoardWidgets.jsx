import React from 'react';
import { interpolate, spring } from 'remotion';

const INK = '#1E1816';

export const BOARD_MODES = [
  'headline_question',
  'animated_line_chart',
  'animated_bar_chart',
  'split_counter',
  'timeline_arc',
  'versus_split'
];

function isFiniteNum(v) {
  return v !== null && v !== undefined && v !== '' && Number.isFinite(Number(v));
}

/**
 * 6 Kusursuz Taşmasız (<clipPath> korumalı) Stüdyo Sunum Tahtası Widget'ı.
 * Her zaman y=215..710 bandında temiz yerleşir; karakter yüzlerine (y>=820) asla değmez.
 */
export const StudioBoardWidget = ({
  board = null,
  localFrame = 0,
  fps = 30,
  progress = 0
}) => {
  if (!board || typeof board !== 'object') return null;

  const mode = BOARD_MODES.includes(board.mode) ? board.mode : 'headline_question';
  const pop = spring({ frame: Math.max(0, Number(localFrame) || 0), fps, config: { damping: 14 } });
  const sc = interpolate(pop, [0, 1], [0.92, 1]);

  const x = 110;
  const y = 215;
  const w = 860;
  const h = 495;
  const cx = x + w / 2;
  const cy = y + h / 2;
  const borderCol = board.borderColor || '#FACC15';
  const accentCol = board.accentColor || '#F97316';
  const titleCol = board.titleColor || '#312E81';
  const clipId = `sb_clip_${mode}`;

  return (
    <g transform={`translate(${cx}, ${cy}) scale(${sc.toFixed(4)}) translate(${-w / 2}, ${-h / 2})`}>
      <defs>
        <clipPath id={clipId}>
          <rect x="14" y="14" width={w - 28} height={h - 28} rx="14" />
        </clipPath>
      </defs>

      {/* Duvara düşen gerçek 2.5D gölge */}
      <rect x="-24" y="26" width={w} height={h} rx="24" fill="#141024" opacity="0.26" />
      {/* Kalın renkli çerçeve + beyaz tahta */}
      <rect x="0" y="0" width={w} height={h} rx="22" fill="#F8FAFC" stroke={borderCol} strokeWidth="18" />
      <rect x="-9" y="-9" width={w + 18} height={h + 18} rx="28" fill="none" stroke={INK} strokeWidth="4.5" />

      <g clipPath={`url(#${clipId})`}>
        {mode === 'headline_question' ? (
          <g>
            {board.badge ? (
              <g transform={`translate(${w / 2}, 105)`}>
                <rect x="-150" y="-26" width="300" height="52" rx="26" fill={borderCol} stroke={INK} strokeWidth="4" />
                <text x="0" y="9" textAnchor="middle" fill={INK} fontSize="26" fontWeight="900" fontFamily="'Segoe UI', Arial, sans-serif">
                  {String(board.badge).slice(0, 22)}
                </text>
              </g>
            ) : null}
            <text
              x={w / 2}
              y={board.subtitle ? (board.badge ? 245 : 210) : 265}
              textAnchor="middle"
              fill={titleCol}
              fontSize={String(board.title || '').length > 20 ? '44' : '56'}
              fontWeight="900"
              fontFamily="'Segoe UI', Arial, sans-serif"
            >
              {String(board.title || 'THE REAL TRUTH').slice(0, 28)}
            </text>
            {board.subtitle ? (
              <text
                x={w / 2}
                y={board.badge ? 320 : 295}
                textAnchor="middle"
                fill="#475569"
                fontSize="32"
                fontWeight="800"
                fontFamily="'Segoe UI', Arial, sans-serif"
              >
                {String(board.subtitle).slice(0, 42)}
              </text>
            ) : null}
          </g>
        ) : null}

        {mode === 'animated_line_chart' ? (() => {
          const pts = Array.isArray(board.points) && board.points.length >= 2
            ? board.points.slice(0, 6).map((v) => Math.max(5, Math.min(95, Number(v) || 20)))
            : [15, 38, 66, 86, 86];
          const gx0 = 135;
          const gy0 = 405;
          const gx1 = 775;
          const gy1 = 115;
          const gw = gx1 - gx0;
          const gh = gy0 - gy1;
          const coords = pts.map((val, idx) => ({
            px: gx0 + (idx / Math.max(1, pts.length - 1)) * gw,
            py: gy0 - (val / 100) * gh
          }));
          const pathD = coords.map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.px.toFixed(1)} ${c.py.toFixed(1)}`).join(' ');
          const drawP = Math.min(1, progress * 1.45);
          const totalLen = 920;
          const lastCoord = coords[coords.length - 1];
          return (
            <g>
              {board.title ? (
                <text x={w / 2} y="62" textAnchor="middle" fill={titleCol} fontSize="32" fontWeight="900" fontFamily="'Segoe UI', Arial, sans-serif">
                  {String(board.title).slice(0, 32)}
                </text>
              ) : null}
              {[0.25, 0.5, 0.75].map((r, i) => (
                <line key={i} x1={gx0} y1={gy0 - gh * r} x2={gx1} y2={gy0 - gh * r} stroke="#CBD5E1" strokeWidth="2.5" />
              ))}
              {/* Eksenler */}
              <line x1={gx0} y1={gy0} x2={gx0} y2={gy1} stroke={INK} strokeWidth="5.5" strokeLinecap="round" />
              <polygon points={`${gx0},${gy1 - 14} ${gx0 - 10},${gy1 + 6} ${gx0 + 10},${gy1 + 6}`} fill={INK} />
              <line x1={gx0} y1={gy0} x2={gx1} y2={gy0} stroke={INK} strokeWidth="5.5" strokeLinecap="round" />
              <polygon points={`${gx1 + 14},${gy0} ${gx1 - 6},${gy0 - 10} ${gx1 - 6},${gy0 + 10}`} fill={INK} />
              {board.yLabel ? (
                <text x={gx0 - 44} y={(gy0 + gy1) / 2} textAnchor="middle" fill="#4338CA" fontSize="22" fontWeight="900" transform={`rotate(-90 ${gx0 - 44} ${(gy0 + gy1) / 2})`} fontFamily="'Segoe UI', Arial, sans-serif">
                  {String(board.yLabel).slice(0, 16)}
                </text>
              ) : null}
              {board.xLabel ? (
                <text x={gx1 - 16} y={gy0 + 44} textAnchor="end" fill="#15803D" fontSize="24" fontWeight="900" fontFamily="'Segoe UI', Arial, sans-serif">
                  {String(board.xLabel).slice(0, 18)}
                </text>
              ) : null}
              {/* Kalın konturlu çizgi grafik */}
              <path d={pathD} fill="none" stroke={INK} strokeWidth="18" strokeLinecap="round" strokeLinejoin="round" strokeDasharray={totalLen} strokeDashoffset={totalLen * (1 - drawP)} />
              <path d={pathD} fill="none" stroke={accentCol} strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" strokeDasharray={totalLen} strokeDashoffset={totalLen * (1 - drawP)} />
              {drawP > 0.72 && board.peakLabel ? (
                <g transform={`translate(${Math.min(gx1 - 95, lastCoord.px - 60)}, ${Math.max(gy1 + 26, lastCoord.py - 34)})`}>
                  <text x="0" y="0" textAnchor="middle" fill="#DC2626" fontSize="28" fontWeight="900" fontFamily="'Segoe UI', Arial, sans-serif">
                    {String(board.peakLabel).slice(0, 20)}
                  </text>
                </g>
              ) : null}
            </g>
          );
        })() : null}

        {mode === 'animated_bar_chart' ? (() => {
          const bars = Array.isArray(board.bars) && board.bars.length
            ? board.bars.slice(0, 4)
            : [
                { label: 'MYTH', value: 25, displayValue: '25%', color: '#94A3B8' },
                { label: 'FACT', value: 90, displayValue: '90%', color: accentCol }
              ];
          const maxVal = Math.max(10, ...bars.map((b) => Math.max(1, Number(b.value) || 50)));
          const rise = Math.min(1, progress * 1.5);
          const colW = 132;
          const gap = (w - 140 - bars.length * colW) / Math.max(1, bars.length + 1);
          const baseY = 415;
          return (
            <g>
              {board.title ? (
                <text x={w / 2} y="66" textAnchor="middle" fill={titleCol} fontSize="34" fontWeight="900" fontFamily="'Segoe UI', Arial, sans-serif">
                  {String(board.title).slice(0, 32)}
                </text>
              ) : null}
              <line x1="70" y1={baseY} x2={w - 70} y2={baseY} stroke={INK} strokeWidth="5" strokeLinecap="round" />
              {bars.map((b, idx) => {
                const bx = 70 + gap + idx * (colW + gap);
                const bh = Math.max(24, ((Number(b.value) || 50) / maxVal) * 245 * rise);
                return (
                  <g key={idx}>
                    <rect x={bx} y={baseY - bh} width={colW} height={bh} rx="12" fill={b.color || accentCol} stroke={INK} strokeWidth="4.5" />
                    <text x={bx + colW / 2} y={baseY - bh - 14} textAnchor="middle" fill={INK} fontSize="28" fontWeight="900" fontFamily="'Segoe UI', Arial, sans-serif">
                      {String(b.displayValue || b.value || '').slice(0, 10)}
                    </text>
                    <text x={bx + colW / 2} y={baseY + 40} textAnchor="middle" fill="#334155" fontSize="24" fontWeight="900" fontFamily="'Segoe UI', Arial, sans-serif">
                      {String(b.label || '').slice(0, 12)}
                    </text>
                  </g>
                );
              })}
            </g>
          );
        })() : null}

        {mode === 'split_counter' ? (() => {
          const hasCounter = isFiniteNum(board.counterTo);
          const curVal = hasCounter
            ? Math.round(interpolate(Math.min(1, progress * 1.5), [0, 1], [Number(board.counterFrom) || 0, Number(board.counterTo)]))
            : null;
          const formatted = curVal != null
            ? `${board.counterPrefix || ''}${curVal.toLocaleString('en-US')}${board.counterSuffix || ''}`
            : String(board.rightValue || '25x');
          return (
            <g>
              <line x1={w / 2} y1="36" x2={w / 2} y2={h - 36} stroke="#CBD5E1" strokeWidth="4.5" />
              <text x={w * 0.25} y="102" textAnchor="middle" fill={titleCol} fontSize="34" fontWeight="900" fontFamily="'Segoe UI', Arial, sans-serif">
                {String(board.leftTitle || 'STUDY').slice(0, 18)}
              </text>
              <text x={w * 0.25} y="255" textAnchor="middle" fill="#1E293B" fontSize="48" fontWeight="900" fontFamily="'Segoe UI', Arial, sans-serif">
                {String(board.leftValue || 'DATA').slice(0, 16)}
              </text>
              {board.leftSub ? (
                <text x={w * 0.25} y="330" textAnchor="middle" fill="#64748B" fontSize="26" fontWeight="800" fontFamily="'Segoe UI', Arial, sans-serif">
                  {String(board.leftSub).slice(0, 22)}
                </text>
              ) : null}

              <text x={w * 0.75} y="102" textAnchor="middle" fill={titleCol} fontSize="34" fontWeight="900" fontFamily="'Segoe UI', Arial, sans-serif">
                {String(board.rightTitle || 'RESULT').slice(0, 18)}
              </text>
              <text x={w * 0.75} y="268" textAnchor="middle" fill={accentCol} stroke={INK} strokeWidth="4.5" paintOrder="stroke fill" fontSize={formatted.length > 7 ? '62' : '82'} fontWeight="900" fontFamily="'Segoe UI', Arial, sans-serif">
                {formatted}
              </text>
              {board.rightSub ? (
                <text x={w * 0.75} y="338" textAnchor="middle" fill="#64748B" fontSize="26" fontWeight="800" fontFamily="'Segoe UI', Arial, sans-serif">
                  {String(board.rightSub).slice(0, 22)}
                </text>
              ) : null}
            </g>
          );
        })() : null}

        {mode === 'timeline_arc' ? (() => {
          const steps = Array.isArray(board.steps) && board.steps.length
            ? board.steps.slice(0, 4)
            : [
                { year: '1850', label: 'OLD IDEA' },
                { year: '1950', label: 'TESTED' },
                { year: 'TODAY', label: 'PROVEN' }
              ];
          const pTrack = Math.min(1, progress * 1.5);
          const x0 = 120;
          const x1 = w - 120;
          const yMid = 275;
          return (
            <g>
              {board.title ? (
                <text x={w / 2} y="78" textAnchor="middle" fill={titleCol} fontSize="34" fontWeight="900" fontFamily="'Segoe UI', Arial, sans-serif">
                  {String(board.title).slice(0, 32)}
                </text>
              ) : null}
              <line x1={x0} y1={yMid} x2={x1} y2={yMid} stroke="#CBD5E1" strokeWidth="10" strokeLinecap="round" />
              <line x1={x0} y1={yMid} x2={x0 + (x1 - x0) * pTrack} y2={yMid} stroke={accentCol} strokeWidth="10" strokeLinecap="round" />
              {steps.map((st, idx) => {
                const sx = x0 + (idx / Math.max(1, steps.length - 1)) * (x1 - x0);
                const lit = pTrack >= idx / Math.max(1, steps.length - 1) - 0.05;
                return (
                  <g key={idx} transform={`translate(${sx}, ${yMid})`}>
                    <circle cx="0" cy="0" r={lit ? 26 : 18} fill={lit ? borderCol : '#E2E8F0'} stroke={INK} strokeWidth="5" />
                    <text x="0" y="-48" textAnchor="middle" fill={lit ? accentCol : '#64748B'} fontSize="32" fontWeight="900" fontFamily="'Segoe UI', Arial, sans-serif">
                      {String(st.year || '').slice(0, 10)}
                    </text>
                    <text x="0" y="64" textAnchor="middle" fill="#1E293B" fontSize="24" fontWeight="800" fontFamily="'Segoe UI', Arial, sans-serif">
                      {String(st.label || '').slice(0, 16)}
                    </text>
                  </g>
                );
              })}
            </g>
          );
        })() : null}

        {mode === 'versus_split' ? (() => {
          const leftItems = Array.isArray(board.leftItems) && board.leftItems.length ? board.leftItems.slice(0, 3) : ['Popular guess', 'No real proof'];
          const rightItems = Array.isArray(board.rightItems) && board.rightItems.length ? board.rightItems.slice(0, 3) : ['Physics law', 'Measurable fact'];
          return (
            <g>
              <rect x="24" y="24" width={w / 2 - 36} height="84" rx="16" fill="#FEE2E2" stroke={INK} strokeWidth="4" />
              <rect x={w / 2 + 12} y="24" width={w / 2 - 36} height="84" rx="16" fill="#DCFCE7" stroke={INK} strokeWidth="4" />
              <text x={w * 0.25} y="78" textAnchor="middle" fill="#991B1B" fontSize="34" fontWeight="900" fontFamily="'Segoe UI', Arial, sans-serif">
                {String(board.leftTitle || 'MYTH').slice(0, 18)}
              </text>
              <text x={w * 0.75} y="78" textAnchor="middle" fill="#166534" fontSize="34" fontWeight="900" fontFamily="'Segoe UI', Arial, sans-serif">
                {String(board.rightTitle || 'REALITY').slice(0, 18)}
              </text>
              <line x1={w / 2} y1="24" x2={w / 2} y2={h - 24} stroke="#CBD5E1" strokeWidth="4" />
              {leftItems.map((it, i) => (
                <text key={`l${i}`} x={w * 0.25} y={195 + i * 90} textAnchor="middle" fill="#334155" fontSize="28" fontWeight="800" fontFamily="'Segoe UI', Arial, sans-serif">
                  {String(it).slice(0, 22)}
                </text>
              ))}
              {rightItems.map((it, i) => (
                <text key={`r${i}`} x={w * 0.75} y={195 + i * 90} textAnchor="middle" fill="#0F172A" fontSize="28" fontWeight="900" fontFamily="'Segoe UI', Arial, sans-serif">
                  {String(it).slice(0, 22)}
                </text>
              ))}
            </g>
          );
        })() : null}
      </g>
    </g>
  );
};
