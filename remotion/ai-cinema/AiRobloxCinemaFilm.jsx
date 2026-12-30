import React, { useMemo } from 'react';
import {
  AbsoluteFill,
  Img,
  staticFile,
  useCurrentFrame,
  useVideoConfig
} from 'remotion';

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function easeInOutCubic(t) {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function resolveShotSrc(shot) {
  if (!shot) return '';
  if (shot.imageSrc) return shot.imageSrc;
  if (shot.relAssetPath) return staticFile(shot.relAssetPath);
  return '';
}

function computeCameraTransform(motion, progress, frame, hasShake) {
  const u = easeInOutCubic(progress);
  let scale = 1.06;
  let tx = 0;
  let ty = 0;
  let rot = 0;

  switch (String(motion || 'push_in')) {
    case 'pull_out':
      scale = 1.15 - u * 0.09;
      ty = (0.5 - u) * 14;
      break;
    case 'pan_left':
      scale = 1.11;
      tx = 32 - u * 64;
      break;
    case 'pan_right':
      scale = 1.11;
      tx = -32 + u * 64;
      break;
    case 'diag_in_left':
      scale = 1.04 + u * 0.11;
      tx = 22 - u * 44;
      ty = 18 - u * 30;
      break;
    case 'diag_in_right':
      scale = 1.04 + u * 0.11;
      tx = -22 + u * 44;
      ty = 18 - u * 30;
      break;
    case 'push_in':
    default:
      scale = 1.03 + u * 0.11;
      ty = (u - 0.5) * -12;
      break;
  }

  if (hasShake) {
    tx += Math.sin(frame * 1.85) * 12 + Math.cos(frame * 3.15) * 5;
    ty += Math.cos(frame * 2.25) * 9 + Math.sin(frame * 4.1) * 4;
    rot += Math.sin(frame * 2.65) * 0.75;
  }

  return `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${scale.toFixed(4)}) rotate(${rot.toFixed(3)}deg)`;
}

const AmbientDustParticles = ({ frame, color = '#FEF08A', count = 14 }) => {
  const particles = useMemo(() => {
    const out = [];
    for (let i = 0; i < count; i++) {
      out.push({
        x: ((i * 197 + 63) % 1000) + 40,
        yBase: ((i * 313 + 120) % 1680) + 120,
        r: 3 + (i % 4) * 2.4,
        speed: 0.55 + (i % 5) * 0.22,
        phase: i * 1.37
      });
    }
    return out;
  }, [count]);

  return (
    <svg
      width={1080}
      height={1920}
      viewBox="0 0 1080 1920"
      style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
    >
      {particles.map((p, i) => {
        const dy = ((frame * p.speed * 1.4 + p.phase * 40) % 1920);
        const y = ((p.yBase - dy) + 1920) % 1920;
        const x = p.x + Math.sin(frame * 0.035 + p.phase) * 24;
        const op = 0.22 + 0.35 * (0.5 + 0.5 * Math.sin(frame * 0.06 + p.phase));
        return (
          <circle
            key={`pt-${i}`}
            cx={x}
            cy={y}
            r={p.r}
            fill={color}
            opacity={op.toFixed(3)}
          />
        );
      })}
    </svg>
  );
};

const LiveVfxOverlay = ({ vfxList = [], localFrame = 0, fps = 30 }) => {
  const has = (name) => vfxList.includes(name);
  const t = localFrame / Math.max(1, fps);

  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 12 }}>
      {/* Red emergency cabin glow pulse */}
      {has('red_emergency_alarm') ? (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'radial-gradient(circle at 50% 24%, rgba(239,68,68,0.52) 0%, rgba(185,28,28,0.22) 38%, rgba(0,0,0,0) 76%)',
            opacity: (0.28 + 0.52 * (0.5 + 0.5 * Math.sin(t * 7.8))).toFixed(3),
            mixBlendMode: 'screen'
          }}
        />
      ) : null}

      {/* Expanding speaker/intercom soundwave rings */}
      {has('soundwave_rings') ? (
        <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0 }}>
          {[0, 0.33, 0.66].map((offset, idx) => {
            const p = (t * 0.95 + offset) % 1;
            const r = 70 + p * 440;
            const op = (1 - p) * 0.72;
            return (
              <circle
                key={`sw-${idx}`}
                cx={540}
                cy={760}
                r={r}
                fill="none"
                stroke="#F87171"
                strokeWidth={Math.max(2, 12 * (1 - p))}
                opacity={op.toFixed(3)}
              />
            );
          })}
        </svg>
      ) : null}

      {/* Animated rising steam curls (tea/coffee/hot pot) */}
      {has('rising_steam') ? (
        <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0 }}>
          {[0, 1, 2, 3].map((idx) => {
            const p = (t * 0.42 + idx * 0.25) % 1;
            const baseX = 390 + idx * 105;
            const y0 = 1230 - p * 290;
            const sway = Math.sin(t * 3.1 + idx * 1.4) * 26;
            const op = Math.sin(p * Math.PI) * 0.44;
            return (
              <path
                key={`st-${idx}`}
                d={`M ${baseX} ${y0} Q ${baseX + sway} ${y0 - 65} ${baseX - sway * 0.5} ${y0 - 135}`}
                fill="none"
                stroke="#F8FAFC"
                strokeWidth={18}
                strokeLinecap="round"
                opacity={op.toFixed(3)}
                style={{ filter: 'blur(7px)' }}
              />
            );
          })}
        </svg>
      ) : null}

      {/* Cartoon sweat panic drops */}
      {has('sweat_panic') ? (
        <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0 }}>
          {[
            { x: 250, y: 470, s: 1.0, phase: 0 },
            { x: 825, y: 455, s: 1.15, phase: 0.36 },
            { x: 195, y: 615, s: 0.85, phase: 0.65 },
            { x: 875, y: 635, s: 0.9, phase: 0.18 }
          ].map((d, idx) => {
            const p = (t * 1.15 + d.phase) % 1;
            const dy = p * 210;
            const op = Math.sin(p * Math.PI) * 0.92;
            return (
              <g
                key={`drop-${idx}`}
                transform={`translate(${d.x}, ${d.y + dy}) scale(${d.s})`}
                opacity={op.toFixed(3)}
              >
                <path
                  d="M0,-28 C14,-6 20,10 20,20 C20,32 11,40 0,40 C-11,40 -20,32 -20,20 C-20,10 -14,-6 0,-28 Z"
                  fill="#7DD3FC"
                  stroke="#0284C7"
                  strokeWidth="4"
                />
                <ellipse cx="-6" cy="14" rx="4" ry="8" fill="#FFFFFF" opacity="0.82" />
              </g>
            );
          })}
        </svg>
      ) : null}

      {/* Diagonal rain streaks */}
      {has('rain_drops') ? (
        <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0 }}>
          {Array.from({ length: 28 }).map((_, i) => {
            const xBase = (i * 47) % 1160;
            const y = ((t * 1450 + i * 173) % 2100) - 120;
            return (
              <line
                key={`rn-${i}`}
                x1={xBase}
                y1={y}
                x2={xBase - 22}
                y2={y + 84}
                stroke="#BAE6FD"
                strokeWidth="3"
                opacity="0.38"
              />
            );
          })}
        </svg>
      ) : null}

      {/* Laughter celebration golden rays */}
      {has('laughter_burst') ? (
        <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0 }}>
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
            const ang = (i * Math.PI) / 4 + t * 0.28;
            const r1 = 360 + Math.sin(t * 5 + i) * 28;
            const r2 = r1 + 95;
            return (
              <line
                key={`lb-${i}`}
                x1={540 + Math.cos(ang) * r1}
                y1={560 + Math.sin(ang) * r1}
                x2={540 + Math.cos(ang) * r2}
                y2={560 + Math.sin(ang) * r2}
                stroke="#FACC15"
                strokeWidth="10"
                strokeLinecap="round"
                opacity="0.48"
              />
            );
          })}
        </svg>
      ) : null}

      {has('golden_sparkles') ? (
        <AmbientDustParticles frame={localFrame} color="#FDE047" count={18} />
      ) : (
        has('ambient_dust') ? <AmbientDustParticles frame={localFrame} color="#FEF9C3" count={12} /> : null
      )}
    </div>
  );
};

const ComicReactionBadge = ({ badge, localFrame = 0, fps = 30 }) => {
  if (!badge || !badge.text) return null;
  const t = localFrame / Math.max(1, fps);
  const pop = clamp(t / 0.22, 0, 1);
  const scale = 0.65 + Math.sin(pop * Math.PI * 0.5) * 0.42 + Math.sin(t * 5.6) * 0.04;
  const left = `${clamp(Number(badge.xPct) || 72, 16, 84)}%`;
  const top = `${clamp(Number(badge.yPct) || 16, 11, 25)}%`;

  return (
    <div
      style={{
        position: 'absolute',
        left,
        top,
        transform: `translate(-50%, -50%) rotate(-8deg) scale(${scale.toFixed(3)})`,
        background: badge.color || '#DC2626',
        color: '#FFFFFF',
        fontFamily: 'Inter, "Segoe UI", Arial, sans-serif',
        fontSize: 56,
        fontWeight: 900,
        padding: '10px 26px',
        borderRadius: 24,
        border: '6px solid #0F172A',
        boxShadow: '0 14px 32px rgba(0,0,0,0.48)',
        pointerEvents: 'none',
        zIndex: 18
      }}
    >
      {badge.text}
    </div>
  );
};

function splitIntoCaptionChunks(words = [], maxWordsPerChunk = 4) {
  const clean = (Array.isArray(words) ? words : []).filter((w) => w && String(w.word || '').trim());
  if (!clean.length) return [];
  const chunks = [];
  for (let i = 0; i < clean.length; i += maxWordsPerChunk) {
    chunks.push(clean.slice(i, i + maxWordsPerChunk));
  }
  return chunks;
}

const CinemaKaraokeCaptions = ({ activeShot, sceneWords = [], sceneLocalSec = 0 }) => {
  const wordList = (Array.isArray(activeShot && activeShot.words) && activeShot.words.length > 0)
    ? activeShot.words
    : sceneWords;

  const chunks = useMemo(() => splitIntoCaptionChunks(wordList, 4), [wordList]);
  if (!chunks.length) {
    const fallbackText = String((activeShot && activeShot.narrationSlice) || '').trim();
    if (!fallbackText) return null;
    return (
      <div
        style={{
          position: 'absolute',
          left: 60,
          right: 60,
          bottom: 185,
          textAlign: 'center',
          fontFamily: 'Inter, "Segoe UI", Arial, sans-serif',
          fontSize: 56,
          fontWeight: 900,
          lineHeight: 1.12,
          color: '#FFFFFF',
          textShadow: '0 6px 24px rgba(0,0,0,0.92), 0 0 6px rgba(0,0,0,0.95)',
          WebkitTextStroke: '3px rgba(10,12,18,0.92)',
          zIndex: 25
        }}
      >
        {fallbackText}
      </div>
    );
  }

  let activeChunk = chunks[0];
  let activeWordIdx = 0;
  for (const ch of chunks) {
    const cs = Number(ch[0].start) || 0;
    const ce = Number(ch[ch.length - 1].end) || (cs + 0.8);
    if (sceneLocalSec >= cs - 0.12 && sceneLocalSec <= ce + 0.25) {
      activeChunk = ch;
      break;
    }
    if (sceneLocalSec > ce) activeChunk = ch;
  }

  for (let i = 0; i < activeChunk.length; i++) {
    const ws = Number(activeChunk[i].start) || 0;
    const we = Number(activeChunk[i].end) || (ws + 0.25);
    if (sceneLocalSec >= ws - 0.06 && sceneLocalSec <= we + 0.08) {
      activeWordIdx = i;
      break;
    }
    if (sceneLocalSec > we) activeWordIdx = i;
  }

  return (
    <div
      style={{
        position: 'absolute',
        left: 54,
        right: 54,
        bottom: 185,
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'center',
        alignItems: 'center',
        gap: '10px 20px',
        pointerEvents: 'none',
        zIndex: 25
      }}
    >
      {activeChunk.map((w, idx) => {
        const isActive = idx === activeWordIdx;
        return (
          <span
            key={`kw-${idx}`}
            style={{
              display: 'inline-block',
              fontFamily: 'Inter, "Segoe UI", Arial, sans-serif',
              fontSize: 62,
              fontWeight: 900,
              lineHeight: 1.08,
              color: isActive ? '#FACC15' : '#FFFFFF',
              transform: isActive ? 'scale(1.07)' : 'scale(1)',
              textShadow: '0 6px 24px rgba(0,0,0,0.92), 0 0 8px rgba(0,0,0,0.96)',
              WebkitTextStroke: '3px rgba(10,12,18,0.92)'
            }}
          >
            {String(w.word || '').toLocaleUpperCase('tr-TR')}
          </span>
        );
      })}
    </div>
  );
};

export const AiRobloxCinemaFilm = ({ shots = [], sceneTimings = [], showStyleTag = false, tagLabel = '' }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const safeShots = Array.isArray(shots) ? shots : [];
  if (!safeShots.length) {
    return <AbsoluteFill style={{ backgroundColor: '#05070D' }} />;
  }

  let activeIdx = 0;
  for (let i = 0; i < safeShots.length; i++) {
    const sh = safeShots[i];
    if (frame >= sh.startFrame && frame < sh.startFrame + sh.durationFrames) {
      activeIdx = i;
      break;
    }
    if (frame >= sh.startFrame) activeIdx = i;
  }

  const activeShot = safeShots[activeIdx];
  const prevShot = activeIdx > 0 ? safeShots[activeIdx - 1] : null;
  const localFrame = Math.max(0, frame - activeShot.startFrame);
  const progress = clamp(localFrame / Math.max(1, activeShot.durationFrames - 1), 0, 1);

  const crossfadeFrames = 7;
  const showCrossfade = prevShot && localFrame < crossfadeFrames && activeShot.shotType !== 'insert_macro' && activeShot.shotType !== 'exterior_cutaway';
  const prevAlpha = showCrossfade ? clamp(1 - localFrame / crossfadeFrames, 0, 1) : 0;

  const vfxList = Array.isArray(activeShot.vfx) ? activeShot.vfx : ['ambient_dust'];
  const hasShake = vfxList.includes('turbulence_shake');
  const activeTransform = computeCameraTransform(activeShot.cameraMotion, progress, localFrame, hasShake);
  const activeSrc = resolveShotSrc(activeShot);

  const matchingScene = Array.isArray(sceneTimings)
    ? sceneTimings.find((st) => Number(st && st.index) === Number(activeShot.sceneIndex))
    : null;
  const sceneStartSec = matchingScene ? (Number(matchingScene.startSec) || 0) : 0;
  const sceneLocalSec = Math.max(0, frame / Math.max(1, fps) - sceneStartSec);

  return (
    <AbsoluteFill style={{ backgroundColor: '#05070D', overflow: 'hidden' }}>
      {/* Outgoing crossfade shot */}
      {showCrossfade && prevShot ? (
        <AbsoluteFill style={{ opacity: prevAlpha, zIndex: 1 }}>
          <Img
            src={resolveShotSrc(prevShot)}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              transform: computeCameraTransform(prevShot.cameraMotion, 1, prevShot.durationFrames, false)
            }}
          />
        </AbsoluteFill>
      ) : null}

      {/* Active shot with live 2.5D camera motion & shake */}
      <AbsoluteFill style={{ zIndex: 2 }}>
        {activeSrc ? (
          <Img
            src={activeSrc}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              transform: activeTransform,
              willChange: 'transform'
            }}
          />
        ) : null}
      </AbsoluteFill>

      {/* Soft cinematic edge vignette & caption legibility gradient */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          background: 'linear-gradient(180deg, rgba(0,0,0,0.22) 0%, rgba(0,0,0,0) 18%, rgba(0,0,0,0) 68%, rgba(0,0,0,0.62) 100%)',
          zIndex: 10
        }}
      />

      {/* Live 30fps VFX layer */}
      <LiveVfxOverlay vfxList={vfxList} localFrame={localFrame} fps={fps} />

      {/* Optional top tag (for demo/proof renders only) */}
      {showStyleTag && tagLabel ? (
        <div
          style={{
            position: 'absolute',
            top: 44,
            left: 44,
            background: 'rgba(15, 23, 42, 0.84)',
            border: '2px solid rgba(255,255,255,0.24)',
            color: '#F8FAFC',
            fontFamily: 'Inter, "Segoe UI", Arial, sans-serif',
            fontSize: 28,
            fontWeight: 800,
            padding: '10px 20px',
            borderRadius: 999,
            boxShadow: '0 8px 24px rgba(0,0,0,0.38)',
            zIndex: 20
          }}
        >
          {tagLabel}
        </div>
      ) : null}

      {/* Pop-in comic reaction badge */}
      <ComicReactionBadge badge={activeShot.reactionBadge} localFrame={localFrame} fps={fps} />

      {/* Word-synced karaoke captions */}
      <CinemaKaraokeCaptions
        activeShot={activeShot}
        sceneWords={(matchingScene && matchingScene.words) || []}
        sceneLocalSec={sceneLocalSec}
      />
    </AbsoluteFill>
  );
};
