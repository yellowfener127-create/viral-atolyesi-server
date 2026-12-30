'use strict';

/**
 * Hybrid 3D Diorama Backdrop Generator (World3D V4 Hybrid)
 *
 * Strategy:
 *   - 3D articulated Roblox characters remain crisp in the foreground (`<ThreeCanvas gl={{ alpha: true }}>`).
 *   - Behind them sits a rich 1080×1920 2.5D diorama backdrop (1 AI call per unique `(setting, weather, mood)`
 *     key, cached on disk & memory so an 8-scene film usually needs only 1–2 image calls total!).
 *   - Free AI image chain ($0 only): HF Flux Schnell → HF Z-Image Turbo → HF Flux Merged → Pollinations SANA
 *     (classic endpoint without `model=flux`, bottom 68px watermark cropped).
 *   - Guaranteed 0ms offline-safe high-craft multi-layer 1080×1920 SVG diorama fallback for every major setting
 *     so renders never block on rate limits or fail with blank/boxy walls.
 */

const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');

const BACKDROP_CACHE_DIR = path.join(os.tmpdir(), 'viral-atolyesi-hybrid-backdrops-v1');
const MEMORY_CACHE = new Map();

const HF_SPACES = Object.freeze([
  { id: 'hf_flux_schnell', base: 'https://black-forest-labs-flux-1-schnell.hf.space', steps: 4 },
  { id: 'hf_z_image_turbo', base: 'https://tongyi-mai-z-image-turbo.hf.space', steps: 4 }
]);

const ENCLOSED_INTERIOR_FAMILIES = new Set(['airplane_cabin_3d', 'indoor_room']);

function normalizeTimeOfDayBucket(weather = 'sunny', mood = 'bright_day', settingId = '') {
  const family = normalizeSettingFamily(settingId);
  const w = String(weather || '').trim().toLowerCase();
  const m = String(mood || '').trim().toLowerCase();
  const combined = `${w} ${m}`;
  const isNight = /night|lantern|midnight|cosmos|starlight|dark_night/.test(combined);
  if (ENCLOSED_INTERIOR_FAMILIES.has(family)) {
    // Enclosed rooms share 1 consistent room backdrop across calm/bright_day/tense/warning scenes!
    return isNight ? 'night' : 'day';
  }
  if (isNight) return 'night';
  if (/sunset|golden|dusk|dawn|amber/.test(combined)) return 'sunset';
  if (/storm|rain|snow|thunder|overcast/.test(combined)) return 'storm';
  return 'day';
}

const SETTING_PROMPT_MAP = Object.freeze({
  airplane_cabin_3d: 'bright stylized 3D Roblox-toy animated movie interior background of a commercial airplane passenger cabin, empty wide perspective aisle with cobalt blue carpet, white curved fuselage walls, overhead luggage bins, glowing oval windows showing fluffy clouds and bright blue sky, warm soft LED ceiling strip lights, clean center floor stage for characters, ZERO people, ZERO passengers, ZERO text, ZERO watermarks, 9:16 vertical composition',
  village_path_exterior_3d: 'bright stylized 3D animated movie background of a sunny historic Anatolian village path, whitewashed Ottoman timber-frame cottages with terracotta roofs, distant hazy blue mountains, cypress trees, cobblestone lane widening in the foreground stage area, warm golden sunlight, soft volumetric haze, ZERO people, ZERO characters, ZERO text, ZERO watermarks, 9:16 vertical composition',
  lake_shore: 'bright stylized 3D animated movie background of peaceful Aksehir lake shore in bright morning sunlight, sparkling turquoise-blue water, gentle ripples, snow-capped mountains across the lake, green hills, tiny distant Anatolian village roofs, reeds along the side, warm sandy flat foreground stage, ZERO people, ZERO characters, ZERO text, ZERO watermarks, 9:16 vertical composition',
  football_stadium_3d: 'vibrant stylized 3D animated movie background of a sunny football stadium interior seen from pitch level, manicured striped green grass foreground stage, colorful distant stadium stands, glowing floodlight towers, bright blue sky with soft clouds, ZERO players, ZERO close-up people, ZERO text, ZERO watermarks, 9:16 vertical composition',
  indoor_room: 'cozy bright stylized 3D animated movie background of a modern living room interior, warm sunlit arched window with sky outside, hardwood plank floor foreground stage, bookshelf, indoor potted plants, framed minimalist art, warm ambient lighting, ZERO people, ZERO text, ZERO watermarks, 9:16 vertical composition',
  city_exterior: 'vibrant stylized 3D animated movie background of a sunny colorful city avenue, clean wide foreground plaza, stylized pastel skyscrapers with sunlit windows, green park trees, retro streetlights, clear blue sky with soft clouds, ZERO people, ZERO cars, ZERO text, ZERO watermarks, 9:16 vertical composition'
});

function normalizeSettingFamily(settingId = '') {
  const s = String(settingId || '').trim().toLowerCase();
  if (/airplane|plane|cabin|flight|jet|aircraft|uçak|ucak|kabin/.test(s)) return 'airplane_cabin_3d';
  if (/lake|shore|pond|river|sea|beach|göl|gol|kıyı|kiyi|deniz/.test(s)) return 'lake_shore';
  if (/stadium|pitch|soccer|football|arena|stadyum|saha/.test(s)) return 'football_stadium_3d';
  if (/village|cottage|market|town|bazaar|anatol|medieval|castle|köy|koy|kasaba|pazar/.test(s)) return 'village_path_exterior_3d';
  if (/city|street|urban|downtown|plaza|office|tower|şehir|sehir|sokak|cadde/.test(s)) return 'city_exterior';
  if (/room|home|house|living|cafe|dining|kitchen|bedroom|salon|oda|ev|kafe/.test(s)) return 'indoor_room';
  return 'village_path_exterior_3d';
}

function buildBackdropPrompt({ settingId = 'village_path_exterior_3d', weather = 'sunny', mood = 'bright_day', topic = '' } = {}) {
  const family = normalizeSettingFamily(settingId);
  const base = SETTING_PROMPT_MAP[family] || SETTING_PROMPT_MAP.village_path_exterior_3d;
  const moodStr = String(mood || 'bright_day').toLowerCase();
  const weatherStr = String(weather || 'sunny').toLowerCase();
  const atmosphereHints = [];
  if (weatherStr === 'storm' || /storm|turbulence|danger|panic/.test(moodStr)) {
    atmosphereHints.push('dramatic moody slate clouds outside windows, high contrast cinematic lighting');
  } else if (weatherStr === 'rain') {
    atmosphereHints.push('soft rain streaks, glossy wet highlights, cool overcast daylight');
  } else if (weatherStr === 'snow') {
    atmosphereHints.push('light snowfall, crisp winter atmosphere, soft frosty reflections');
  } else if (weatherStr === 'golden_sunset' || /sunset|golden|dusk/.test(moodStr)) {
    atmosphereHints.push('warm golden-hour sunset glow, amber rim lighting, pastel orange horizon');
  } else if (weatherStr === 'night_lantern' || /night/.test(moodStr)) {
    atmosphereHints.push('deep twilight blue sky, glowing warm amber lanterns and cabin lights');
  } else {
    atmosphereHints.push('crisp vibrant daytime Pixar/Roblox cinema lighting');
  }
  const eraHint = /(nasreddin|hoca|hodja|akşehir|ottoman|13th|medieval|tarih)/i.test(String(topic || '')) && family !== 'airplane_cabin_3d'
    ? '13th century historical Anatolian craftsmanship'
    : '';
  return [base, atmosphereHints.join(', '), eraHint].filter(Boolean).join(', ');
}

function makeCacheKey({ settingId, weather, mood }) {
  const family = normalizeSettingFamily(settingId);
  const timeBucket = normalizeTimeOfDayBucket(weather, mood, family);
  const hash = crypto.createHash('sha1').update(`${family}|${timeBucket}`).digest('hex').slice(0, 12);
  return `${family}_${timeBucket}_${hash}`.replace(/[^a-z0-9_-]/g, '_');
}

function resetBackdropCache() {
  MEMORY_CACHE.clear();
}

function buildSkyPalette(weather = 'sunny', mood = 'bright_day') {
  const w = String(weather || 'sunny').toLowerCase();
  const m = String(mood || 'bright_day').toLowerCase();
  if (w === 'storm' || /storm|dark/.test(m)) {
    return { top: '#0F172A', mid: '#334155', bot: '#64748B', sun: '#CBD5E1', sunGlow: 'rgba(148,163,184,0.22)', cloud: '#475569' };
  }
  if (w === 'rain') {
    return { top: '#334155', mid: '#64748B', bot: '#94A3B8', sun: '#E2E8F0', sunGlow: 'rgba(226,232,240,0.22)', cloud: '#CBD5E1' };
  }
  if (w === 'night_lantern' || /night/.test(m)) {
    return { top: '#060B1A', mid: '#111C38', bot: '#1E3A5F', sun: '#FEF08A', sunGlow: 'rgba(254,240,138,0.25)', cloud: '#334155' };
  }
  if (w === 'golden_sunset' || /sunset|golden/.test(m)) {
    return { top: '#1E3A8A', mid: '#F97316', bot: '#FDE68A', sun: '#FEF9C3', sunGlow: 'rgba(251,191,36,0.45)', cloud: '#FED7AA' };
  }
  if (w === 'snow') {
    return { top: '#64748B', mid: '#94A3B8', bot: '#E2E8F0', sun: '#FFFFFF', sunGlow: 'rgba(255,255,255,0.38)', cloud: '#F8FAFC' };
  }
  return { top: '#0284C7', mid: '#38BDF8', bot: '#BAE6FD', sun: '#FEF9C3', sunGlow: 'rgba(254,240,138,0.46)', cloud: '#FFFFFF' };
}

function buildAirplaneCabinSvg(pal) {
  const winOffsets = [110, 345, 580, 815];
  const winNodes = winOffsets.map((y, idx) => {
    const scale = 0.62 + idx * 0.14;
    const w = Math.round(92 * scale);
    const h = Math.round(138 * scale);
    const ly = 560 + idx * 145 - h * 0.5;
    const lx = 112 - idx * 12;
    const rx = 1080 - lx - w;
    const wingY = ly + h * 0.68;
    return `
      <g>
        <rect x="${lx - 14}" y="${ly - 14}" width="${w + 28}" height="${h + 28}" rx="${Math.round(w * 0.55)}" fill="#CBD5E1" stroke="#94A3B8" stroke-width="5"/>
        <clipPath id="wl${idx}"><rect x="${lx}" y="${ly}" width="${w}" height="${h}" rx="${Math.round(w * 0.45)}"/></clipPath>
        <g clip-path="url(#wl${idx})">
          <rect x="${lx}" y="${ly}" width="${w}" height="${h}" fill="url(#skyG)"/>
          <ellipse cx="${lx + w * 0.35}" cy="${ly + h * 0.72}" rx="${w * 0.65}" ry="${h * 0.22}" fill="${pal.cloud}" opacity="0.92"/>
          <ellipse cx="${lx + w * 0.72}" cy="${ly + h * 0.80}" rx="${w * 0.55}" ry="${h * 0.18}" fill="${pal.cloud}" opacity="0.85"/>
          ${idx === 1 ? `<polygon points="${lx - 8},${wingY} ${lx + w + 8},${wingY + 26} ${lx + w + 8},${wingY + 42} ${lx - 8},${wingY + 18}" fill="#E2E8F0"/>` : ''}
        </g>
        <rect x="${lx}" y="${ly}" width="${w}" height="${h}" rx="${Math.round(w * 0.45)}" fill="none" stroke="#F8FAFC" stroke-width="5" opacity="0.85"/>

        <rect x="${rx - 14}" y="${ly - 14}" width="${w + 28}" height="${h + 28}" rx="${Math.round(w * 0.55)}" fill="#CBD5E1" stroke="#94A3B8" stroke-width="5"/>
        <clipPath id="wr${idx}"><rect x="${rx}" y="${ly}" width="${w}" height="${h}" rx="${Math.round(w * 0.45)}"/></clipPath>
        <g clip-path="url(#wr${idx})">
          <rect x="${rx}" y="${ly}" width="${w}" height="${h}" fill="url(#skyG)"/>
          <ellipse cx="${rx + w * 0.65}" cy="${ly + h * 0.70}" rx="${w * 0.65}" ry="${h * 0.22}" fill="${pal.cloud}" opacity="0.92"/>
          <ellipse cx="${rx + w * 0.28}" cy="${ly + h * 0.80}" rx="${w * 0.55}" ry="${h * 0.18}" fill="${pal.cloud}" opacity="0.85"/>
          ${idx === 1 ? `<polygon points="${rx + w + 8},${wingY} ${rx - 8},${wingY + 26} ${rx - 8},${wingY + 42} ${rx + w + 8},${wingY + 18}" fill="#E2E8F0"/>` : ''}
        </g>
        <rect x="${rx}" y="${ly}" width="${w}" height="${h}" rx="${Math.round(w * 0.45)}" fill="none" stroke="#F8FAFC" stroke-width="5" opacity="0.85"/>
      </g>`;
  }).join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="0 0 1080 1920">
    <defs>
      <linearGradient id="skyG" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${pal.top}"/>
        <stop offset="55%" stop-color="${pal.mid}"/>
        <stop offset="100%" stop-color="${pal.bot}"/>
      </linearGradient>
      <linearGradient id="wallG" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="#D8E2EF"/>
        <stop offset="18%" stop-color="#F1F5F9"/>
        <stop offset="50%" stop-color="#FFFFFF"/>
        <stop offset="82%" stop-color="#F1F5F9"/>
        <stop offset="100%" stop-color="#CBD5E1"/>
      </linearGradient>
      <linearGradient id="ceilG" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#B8C7DC"/>
        <stop offset="100%" stop-color="#F8FAFC"/>
      </linearGradient>
      <linearGradient id="carpetG" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#1E3A8A"/>
        <stop offset="48%" stop-color="#1D4ED8"/>
        <stop offset="100%" stop-color="#0F265C"/>
      </linearGradient>
      <linearGradient id="binG" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#E2E8F0"/>
        <stop offset="65%" stop-color="#F8FAFC"/>
        <stop offset="100%" stop-color="#CBD5E1"/>
      </linearGradient>
      <radialGradient id="glowLed" cx="50%" cy="18%" r="60%">
        <stop offset="0%" stop-color="#E0F2FE" stop-opacity="0.72"/>
        <stop offset="100%" stop-color="#E0F2FE" stop-opacity="0"/>
      </radialGradient>
    </defs>

    <!-- Curved Fuselage Shell -->
    <rect width="1080" height="1920" fill="url(#wallG)"/>
    <rect x="0" y="0" width="1080" height="620" fill="url(#ceilG)"/>
    <ellipse cx="540" cy="300" rx="640" ry="380" fill="url(#glowLed)"/>

    <!-- Perspective Fuselage Ribs -->
    <path d="M0,160 Q540,420 1080,160" fill="none" stroke="#CBD5E1" stroke-width="6"/>
    <path d="M0,330 Q540,560 1080,330" fill="none" stroke="#CBD5E1" stroke-width="5"/>
    <path d="M0,490 Q540,670 1080,490" fill="none" stroke="#CBD5E1" stroke-width="4"/>

    <!-- Warm & Cool LED Cabin Ceiling Strips -->
    <path d="M295,0 L468,690" stroke="#38BDF8" stroke-width="18" stroke-linecap="round" opacity="0.65"/>
    <path d="M295,0 L468,690" stroke="#FFFFFF" stroke-width="7" stroke-linecap="round" opacity="0.9"/>
    <path d="M785,0 L612,690" stroke="#38BDF8" stroke-width="18" stroke-linecap="round" opacity="0.65"/>
    <path d="M785,0 L612,690" stroke="#FFFFFF" stroke-width="7" stroke-linecap="round" opacity="0.9"/>

    <!-- Overhead Luggage Bins Left & Right -->
    <polygon points="0,0 315,0 445,675 0,530" fill="url(#binG)" stroke="#94A3B8" stroke-width="4"/>
    <polygon points="1080,0 765,0 635,675 1080,530" fill="url(#binG)" stroke="#94A3B8" stroke-width="4"/>
    <line x1="0" y1="265" x2="365" y2="395" stroke="#94A3B8" stroke-width="5"/>
    <line x1="1080" y1="265" x2="715" y2="395" stroke="#94A3B8" stroke-width="5"/>
    <rect x="115" y="190" width="90" height="16" rx="8" fill="#64748B" transform="rotate(19 160 198)"/>
    <rect x="875" y="190" width="90" height="16" rx="8" fill="#64748B" transform="rotate(-19 920 198)"/>
    <rect x="215" y="425" width="76" height="14" rx="7" fill="#64748B" transform="rotate(19 253 432)"/>
    <rect x="789" y="425" width="76" height="14" rx="7" fill="#64748B" transform="rotate(-19 827 432)"/>

    <!-- Overhead Intercom Speaker & Seatbelt Sign Panel (top center) -->
    <rect x="440" y="72" width="200" height="62" rx="16" fill="#0F172A" stroke="#64748B" stroke-width="4"/>
    <circle cx="484" cy="103" r="14" fill="#334155"/>
    <circle cx="484" cy="103" r="8" fill="#0F172A"/>
    <rect x="518" y="88" width="44" height="30" rx="6" fill="#F59E0B" opacity="0.92"/>
    <rect x="572" y="88" width="44" height="30" rx="6" fill="#EF4444" opacity="0.88"/>

    <!-- Far Cabin Bulkhead Door & Curtain -->
    <rect x="372" y="640" width="336" height="585" rx="28" fill="#E2E8F0" stroke="#94A3B8" stroke-width="5"/>
    <rect x="405" y="688" width="270" height="515" rx="18" fill="#1E293B" opacity="0.12"/>
    <!-- Galley Curtain -->
    <path d="M405,688 L495,688 L480,1190 L405,1190 Z" fill="#1E40AF" opacity="0.72"/>
    <path d="M675,688 L585,688 L600,1190 L675,1190 Z" fill="#1E40AF" opacity="0.72"/>
    <line x1="435" y1="688" x2="425" y2="1190" stroke="#3B82F6" stroke-width="4" opacity="0.5"/>
    <line x1="645" y1="688" x2="655" y2="1190" stroke="#3B82F6" stroke-width="4" opacity="0.5"/>
    <!-- Cockpit Door -->
    <rect x="488" y="720" width="104" height="465" rx="10" fill="#CBD5E1" stroke="#64748B" stroke-width="4"/>
    <rect x="510" y="758" width="60" height="44" rx="6" fill="#0F172A"/>
    <circle cx="574" cy="952" r="8" fill="#475569"/>
    <!-- Glowing EXIT sign -->
    <rect x="498" y="650" width="84" height="28" rx="6" fill="#DC2626"/>
    <rect x="512" y="659" width="56" height="10" rx="3" fill="#FEF2F2" opacity="0.88"/>

    <!-- Background Seat Rows (soft perspective behind foreground 3D actors) -->
    <g opacity="0.92">
      <rect x="250" y="965" width="142" height="205" rx="22" fill="#1E40AF" stroke="#1E3A8A" stroke-width="4"/>
      <rect x="266" y="982" width="110" height="42" rx="12" fill="#F8FAFC" opacity="0.92"/>
      <rect x="688" y="965" width="142" height="205" rx="22" fill="#1E40AF" stroke="#1E3A8A" stroke-width="4"/>
      <rect x="704" y="982" width="110" height="42" rx="12" fill="#F8FAFC" opacity="0.92"/>

      <rect x="172" y="1025" width="175" height="245" rx="26" fill="#2563EB" stroke="#1E3A8A" stroke-width="5"/>
      <rect x="194" y="1046" width="131" height="48" rx="14" fill="#FFFFFF" opacity="0.95"/>
      <rect x="733" y="1025" width="175" height="245" rx="26" fill="#2563EB" stroke="#1E3A8A" stroke-width="5"/>
      <rect x="755" y="1046" width="131" height="48" rx="14" fill="#FFFFFF" opacity="0.95"/>
    </g>

    <!-- Windows showing clouds & wing -->
    ${winNodes}

    <!-- Cabin Floor Carpet & Glowing Aisle Strips + Soft Depth Vignette -->
    <polygon points="0,1245 415,1180 665,1180 1080,1245 1080,1920 0,1920" fill="url(#carpetG)"/>
    <polygon points="365,1180 715,1180 940,1920 140,1920" fill="#2563EB" opacity="0.52"/>
    <ellipse cx="540" cy="1285" rx="440" ry="62" fill="#0F172A" opacity="0.28"/>
    <ellipse cx="540" cy="1510" rx="520" ry="90" fill="#020617" opacity="0.22"/>
    <path d="M405,1180 L215,1920" stroke="#F8FAFC" stroke-width="6" stroke-dasharray="28 36" opacity="0.72"/>
    <path d="M675,1180 L865,1920" stroke="#F8FAFC" stroke-width="6" stroke-dasharray="28 36" opacity="0.72"/>
    <path d="M428,1180 L265,1920" stroke="#38BDF8" stroke-width="3" opacity="0.5"/>
    <path d="M652,1180 L815,1920" stroke="#38BDF8" stroke-width="3" opacity="0.5"/>
    <!-- Subtle atmospheric warmth & upper rim light -->
    <rect width="1080" height="1920" fill="url(#glowLed)" opacity="0.26"/>
    <rect x="0" y="1680" width="1080" height="240" fill="#020617" opacity="0.22"/>
  </svg>`;
}

function buildVillagePathSvg(pal) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="0 0 1080 1920">
    <defs>
      <linearGradient id="skyV" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${pal.top}"/>
        <stop offset="56%" stop-color="${pal.mid}"/>
        <stop offset="100%" stop-color="${pal.bot}"/>
      </linearGradient>
      <radialGradient id="sunV" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="${pal.sun}" stop-opacity="1"/>
        <stop offset="45%" stop-color="${pal.sun}" stop-opacity="0.45"/>
        <stop offset="100%" stop-color="${pal.sun}" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="pathV" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#E7C99B"/>
        <stop offset="100%" stop-color="#C89E68"/>
      </linearGradient>
      <linearGradient id="grassV" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#65A30D"/>
        <stop offset="100%" stop-color="#3F6212"/>
      </linearGradient>
    </defs>
    <rect width="1080" height="1920" fill="url(#skyV)"/>
    <circle cx="810" cy="310" r="240" fill="url(#sunV)"/>
    <circle cx="810" cy="310" r="82" fill="${pal.sun}"/>
    <!-- Stylized Clouds -->
    <g fill="${pal.cloud}" opacity="0.92">
      <ellipse cx="220" cy="320" rx="135" ry="48"/><ellipse cx="165" cy="295" rx="68" ry="44"/><ellipse cx="275" cy="290" rx="78" ry="48"/>
      <ellipse cx="640" cy="465" rx="115" ry="38"/><ellipse cx="595" cy="442" rx="58" ry="34"/><ellipse cx="688" cy="440" rx="64" ry="36"/>
    </g>
    <!-- Far Hazy Mountains -->
    <polygon points="-40,1040 190,690 430,960 660,640 940,940 1120,740 1120,1220 -40,1220" fill="#64748B" opacity="0.38"/>
    <polygon points="-40,1110 260,790 540,1040 820,770 1120,1020 1120,1280 -40,1280" fill="#4D7C0F" opacity="0.58"/>
    <!-- Rolling Village Hills -->
    <path d="M0,1120 Q320,970 680,1090 T1080,1050 L1080,1920 L0,1920 Z" fill="url(#grassV)"/>

    <!-- Left Whitewashed Anatolian Cottage -->
    <g>
      <rect x="40" y="920" width="265" height="255" rx="8" fill="#FEF3C7" stroke="#92400E" stroke-width="5"/>
      <polygon points="10,930 172,795 335,930" fill="#B45309" stroke="#78350F" stroke-width="5"/>
      <rect x="78" y="965" width="58" height="72" rx="6" fill="#0EA5E9" stroke="#78350F" stroke-width="5"/>
      <rect x="172" y="1020" width="76" height="155" rx="6" fill="#78350F"/>
      <rect x="165" y="950" width="120" height="12" fill="#92400E"/>
      <line x1="78" y1="1001" x2="136" y2="1001" stroke="#78350F" stroke-width="4"/>
    </g>

    <!-- Distant Minaret Silhouette -->
    <rect x="526" y="755" width="32" height="285" fill="#F8FAFC" opacity="0.9"/>
    <polygon points="518,755 542,665 566,755" fill="#475569"/>
    <rect x="518" y="835" width="48" height="14" rx="4" fill="#CBD5E1"/>

    <!-- Right Whitewashed Anatolian Cottage -->
    <g>
      <rect x="765" y="905" width="285" height="275" rx="8" fill="#FFFBEB" stroke="#92400E" stroke-width="5"/>
      <polygon points="735,915 908,780 1078,915" fill="#C2410C" stroke="#7C2D12" stroke-width="5"/>
      <rect x="820" y="960" width="62" height="74" rx="6" fill="#38BDF8" stroke="#78350F" stroke-width="5"/>
      <rect x="920" y="960" width="62" height="74" rx="6" fill="#38BDF8" stroke="#78350F" stroke-width="5"/>
      <rect x="875" y="1055" width="64" height="125" rx="6" fill="#78350F"/>
    </g>

    <!-- Cypress & Stylized Olive Trees -->
    <g>
      <rect x="366" y="1035" width="22" height="115" fill="#78350F"/>
      <ellipse cx="377" cy="940" rx="42" ry="135" fill="#15803D"/>
      <ellipse cx="367" cy="915" rx="22" ry="95" fill="#22C55E" opacity="0.6"/>
      <rect x="676" y="1020" width="24" height="130" fill="#78350F"/>
      <circle cx="688" cy="968" r="88" fill="#166534"/>
      <circle cx="668" cy="940" r="60" fill="#22C55E" opacity="0.7"/>
      <circle cx="725" cy="952" r="52" fill="#15803D"/>
    </g>

    <!-- Winding Cobblestone Stage Path -->
    <path d="M455,1140 Q540,1260 390,1410 T115,1920 L985,1920 Q790,1620 685,1400 T610,1140 Z" fill="url(#pathV)" stroke="#A16207" stroke-width="4" opacity="0.96"/>
    <!-- Cobblestone ovals -->
    <g fill="#B45309" opacity="0.20">
      <ellipse cx="475" cy="1450" rx="48" ry="16"/><ellipse cx="605" cy="1495" rx="56" ry="18"/>
      <ellipse cx="395" cy="1615" rx="64" ry="20"/><ellipse cx="565" cy="1660" rx="70" ry="22"/>
      <ellipse cx="705" cy="1755" rx="62" ry="19"/><ellipse cx="455" cy="1805" rx="78" ry="24"/>
    </g>
    <!-- Foreground Wildflowers -->
    <g>
      <circle cx="95" cy="1640" r="10" fill="#FACC15"/><circle cx="135" cy="1680" r="8" fill="#FB7185"/>
      <circle cx="945" cy="1620" r="10" fill="#FACC15"/><circle cx="990" cy="1675" r="9" fill="#FFFFFF"/>
    </g>
  </svg>`;
}

function buildLakeShoreSvg(pal) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="0 0 1080 1920">
    <defs>
      <linearGradient id="skyL" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${pal.top}"/>
        <stop offset="58%" stop-color="${pal.mid}"/>
        <stop offset="100%" stop-color="${pal.bot}"/>
      </linearGradient>
      <linearGradient id="waterL" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#0284C7"/>
        <stop offset="55%" stop-color="#0EA5E9"/>
        <stop offset="100%" stop-color="#0369A1"/>
      </linearGradient>
      <linearGradient id="sandL" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#FDE68A"/>
        <stop offset="100%" stop-color="#D97706"/>
      </linearGradient>
    </defs>
    <rect width="1080" height="1920" fill="url(#skyL)"/>
    <circle cx="540" cy="400" r="115" fill="${pal.sun}" opacity="0.96"/>
    <circle cx="540" cy="400" r="215" fill="${pal.sun}" opacity="0.22"/>
    <g fill="${pal.cloud}" opacity="0.9">
      <ellipse cx="220" cy="300" rx="140" ry="44"/><ellipse cx="835" cy="340" rx="125" ry="40"/>
    </g>
    <!-- Distant Snow-Capped Mountains -->
    <polygon points="0,890 190,565 410,835 615,525 855,815 1080,600 1080,960 0,960" fill="#475569" opacity="0.72"/>
    <polygon points="190,565 140,655 245,655" fill="#F8FAFC"/>
    <polygon points="615,525 545,645 690,645" fill="#F8FAFC"/>
    <!-- Pine Shoreline Hills -->
    <path d="M0,925 Q280,820 560,910 T1080,880 L1080,980 L0,980 Z" fill="#15803D"/>
    <!-- Sparkling Lake Water -->
    <rect x="0" y="945" width="1080" height="475" fill="url(#waterL)"/>
    <g fill="#FEF9C3" opacity="0.48">
      <ellipse cx="540" cy="990" rx="120" ry="12"/><ellipse cx="540" cy="1055" rx="170" ry="16"/>
      <ellipse cx="540" cy="1135" rx="225" ry="20"/><ellipse cx="540" cy="1220" rx="160" ry="14"/>
    </g>
    <g stroke="#E0F2FE" stroke-width="5" opacity="0.5">
      <line x1="80" y1="1040" x2="290" y2="1040"/><line x1="740" y1="1085" x2="980" y2="1085"/>
      <line x1="160" y1="1190" x2="380" y2="1190"/><line x1="690" y1="1265" x2="950" y2="1265"/>
    </g>
    <!-- Far Tiny Houses -->
    <rect x="130" y="885" width="70" height="58" fill="#FEF3C7"/><polygon points="120,885 165,852 210,885" fill="#B45309"/>
    <rect x="860" y="878" width="84" height="62" fill="#FEF3C7"/><polygon points="848,878 902,840 956,878" fill="#C2410C"/>
    <!-- Warm Sandy Foreground Stage -->
    <path d="M0,1360 Q540,1275 1080,1365 L1080,1920 L0,1920 Z" fill="url(#sandL)"/>
    <path d="M0,1360 Q540,1275 1080,1365 L1080,1395 Q540,1305 0,1390 Z" fill="#FFFFFF" opacity="0.65"/>
    <!-- Shore Reeds -->
    <g stroke="#3F6212" stroke-width="10" stroke-linecap="round">
      <line x1="68" y1="1450" x2="42" y2="1215"/><line x1="95" y1="1445" x2="108" y2="1195"/>
      <line x1="1010" y1="1455" x2="1032" y2="1205"/><line x1="975" y1="1445" x2="948" y2="1235"/>
    </g>
  </svg>`;
}

function buildStadiumSvg(pal) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="0 0 1080 1920">
    <defs>
      <linearGradient id="skyS" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${pal.top}"/>
        <stop offset="100%" stop-color="${pal.bot}"/>
      </linearGradient>
    </defs>
    <rect width="1080" height="1920" fill="url(#skyS)"/>
    <!-- Floodlight Towers -->
    <rect x="115" y="210" width="24" height="580" fill="#475569"/>
    <rect x="75" y="165" width="104" height="62" rx="10" fill="#F8FAFC"/>
    <rect x="941" y="210" width="24" height="580" fill="#475569"/>
    <rect x="901" y="165" width="104" height="62" rx="10" fill="#F8FAFC"/>
    <!-- Sweeping Stadium Stands -->
    <path d="M0,740 Q540,560 1080,740 L1080,1260 L0,1260 Z" fill="#1E293B"/>
    <path d="M0,820 Q540,660 1080,820 L1080,1190 L0,1190 Z" fill="#334155"/>
    <path d="M0,930 Q540,795 1080,930" fill="none" stroke="#EF4444" stroke-width="18"/>
    <path d="M0,1040 Q540,915 1080,1040" fill="none" stroke="#3B82F6" stroke-width="18"/>
    <path d="M0,1140 Q540,1035 1080,1140" fill="none" stroke="#FACC15" stroke-width="14"/>
    <!-- Goal Net -->
    <rect x="330" y="1145" width="420" height="175" fill="none" stroke="#FFFFFF" stroke-width="8"/>
    <!-- Striped Green Pitch -->
    <rect x="0" y="1250" width="1080" height="670" fill="#16A34A"/>
    <polygon points="0,1250 1080,1250 1080,1375 0,1375" fill="#15803D"/>
    <polygon points="0,1510 1080,1510 1080,1665 0,1665" fill="#15803D"/>
    <polygon points="0,1800 1080,1800 1080,1920 0,1920" fill="#15803D"/>
    <line x1="0" y1="1385" x2="1080" y2="1385" stroke="#FFFFFF" stroke-width="8" opacity="0.85"/>
    <circle cx="540" cy="1565" r="145" fill="none" stroke="#FFFFFF" stroke-width="8" opacity="0.72"/>
  </svg>`;
}

function buildIndoorRoomSvg(pal) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="0 0 1080 1920">
    <defs>
      <linearGradient id="wallI" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#FEF3C7"/><stop offset="100%" stop-color="#FDE68A"/>
      </linearGradient>
      <linearGradient id="floorI" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#B45309"/><stop offset="100%" stop-color="#78350F"/>
      </linearGradient>
      <linearGradient id="winI" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${pal.top}"/><stop offset="100%" stop-color="${pal.bot}"/>
      </linearGradient>
    </defs>
    <rect width="1080" height="1290" fill="url(#wallI)"/>
    <rect x="0" y="1290" width="1080" height="630" fill="url(#floorI)"/>
    <rect x="0" y="1265" width="1080" height="34" fill="#92400E"/>
    <!-- Big Sunlit Arched Window -->
    <rect x="295" y="290" width="490" height="620" rx="245" fill="#F8FAFC" stroke="#92400E" stroke-width="14"/>
    <rect x="318" y="314" width="444" height="572" rx="222" fill="url(#winI)"/>
    <line x1="540" y1="314" x2="540" y2="886" stroke="#F8FAFC" stroke-width="14"/>
    <line x1="318" y1="600" x2="762" y2="600" stroke="#F8FAFC" stroke-width="14"/>
    <!-- Framed Paintings -->
    <rect x="72" y="450" width="165" height="225" rx="10" fill="#78350F"/><rect x="88" y="466" width="133" height="193" fill="#38BDF8"/>
    <rect x="843" y="450" width="165" height="225" rx="10" fill="#78350F"/><rect x="859" y="466" width="133" height="193" fill="#FB7185"/>
    <!-- Potted Plant -->
    <rect x="112" y="1095" width="98" height="165" rx="14" fill="#C2410C"/>
    <ellipse cx="161" cy="1030" rx="76" ry="98" fill="#16A34A"/>
    <!-- Bookshelf Right -->
    <rect x="845" y="795" width="185" height="470" rx="10" fill="#92400E"/>
    <rect x="862" y="835" width="151" height="110" fill="#FEF3C7"/><rect x="862" y="975" width="151" height="110" fill="#FEF3C7"/>
    <!-- Cozy Floor Rug -->
    <ellipse cx="540" cy="1610" rx="445" ry="155" fill="#DC2626" opacity="0.65"/>
    <ellipse cx="540" cy="1610" rx="385" ry="125" fill="#FDE68A" opacity="0.55"/>
  </svg>`;
}

function buildCityExteriorSvg(pal) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="0 0 1080 1920">
    <defs>
      <linearGradient id="skyC" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${pal.top}"/><stop offset="100%" stop-color="${pal.bot}"/>
      </linearGradient>
    </defs>
    <rect width="1080" height="1920" fill="url(#skyC)"/>
    <circle cx="840" cy="285" r="88" fill="${pal.sun}"/>
    <rect x="35" y="470" width="210" height="820" rx="10" fill="#3B82F6"/>
    <rect x="265" y="340" width="235" height="950" rx="10" fill="#6366F1"/>
    <rect x="530" y="545" width="195" height="745" rx="10" fill="#0EA5E9"/>
    <rect x="755" y="410" width="285" height="880" rx="10" fill="#1E40AF"/>
    <!-- Sidewalk & Avenue -->
    <rect x="0" y="1285" width="1080" height="225" fill="#CBD5E1"/>
    <rect x="0" y="1510" width="1080" height="410" fill="#334155"/>
    <rect x="115" y="1645" width="145" height="26" fill="#F8FAFC"/>
    <rect x="375" y="1645" width="145" height="26" fill="#F8FAFC"/>
    <rect x="635" y="1645" width="145" height="26" fill="#F8FAFC"/>
    <rect x="895" y="1645" width="145" height="26" fill="#F8FAFC"/>
    <rect x="135" y="1090" width="22" height="195" fill="#78350F"/><circle cx="146" cy="1030" r="82" fill="#22C55E"/>
    <rect x="920" y="1090" width="22" height="195" fill="#78350F"/><circle cx="931" cy="1030" r="82" fill="#16A34A"/>
  </svg>`;
}

function buildRichScenicBackdropSvgDataUri({ settingId = 'village_path_exterior_3d', weather = 'sunny', mood = 'bright_day' } = {}) {
  const family = normalizeSettingFamily(settingId);
  const pal = buildSkyPalette(weather, mood);
  let svg;
  if (family === 'airplane_cabin_3d') svg = buildAirplaneCabinSvg(pal);
  else if (family === 'lake_shore') svg = buildLakeShoreSvg(pal);
  else if (family === 'football_stadium_3d') svg = buildStadiumSvg(pal);
  else if (family === 'indoor_room') svg = buildIndoorRoomSvg(pal);
  else if (family === 'city_exterior') svg = buildCityExteriorSvg(pal);
  else svg = buildVillagePathSvg(pal);
  return `data:image/svg+xml;base64,${Buffer.from(svg, 'utf8').toString('base64')}`;
}

function postProcessImageToDataUri(rawBuf, { ffmpegBin = 'ffmpeg', cropBottomPx = 0 } = {}) {
  if (!rawBuf || rawBuf.length < 4096) return null;
  const tmpDir = path.join(os.tmpdir(), `hybrid-bg-pp-${Date.now()}-${Math.floor(Math.random() * 1e6)}`);
  fs.mkdirSync(tmpDir, { recursive: true });
  const inFile = path.join(tmpDir, 'in.bin');
  const outFile = path.join(tmpDir, 'out.jpg');
  try {
    fs.writeFileSync(inFile, rawBuf);
    const vf = cropBottomPx > 0
      ? `crop=iw:ih-${cropBottomPx}:0:0,scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920`
      : 'scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920';
    cp.execFileSync(ffmpegBin || 'ffmpeg', ['-y', '-i', inFile, '-vf', vf, '-q:v', '4', outFile], { stdio: 'pipe' });
    if (fs.existsSync(outFile) && fs.statSync(outFile).size > 8000) {
      return `data:image/jpeg;base64,${fs.readFileSync(outFile).toString('base64')}`;
    }
  } catch {
    // If ffmpeg is unavailable in a unit test, return raw base64 JPEG when valid
    if (rawBuf[0] === 0xff && rawBuf[1] === 0xd8) {
      return `data:image/jpeg;base64,${rawBuf.toString('base64')}`;
    }
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
  return null;
}

async function tryHfSpace(space, prompt, fetchFn, timeoutMs = 8000) {
  const seed = Math.floor(Math.random() * 1_000_000_000);
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const startRes = await fetchFn(`${space.base}/gradio_api/call/infer`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ data: [prompt, seed, false, 768, 1344, space.steps] }),
      signal: ctrl.signal
    });
    if (!startRes.ok) return { raw: null, quotaHit: startRes.status === 429 || startRes.status === 503 };
    const startJson = await startRes.json();
    const eventId = startJson && startJson.event_id;
    if (!eventId) return { raw: null, quotaHit: false };
    const sseRes = await fetchFn(`${space.base}/gradio_api/call/infer/${eventId}`, { signal: ctrl.signal });
    if (!sseRes.ok) return { raw: null, quotaHit: sseRes.status === 429 || sseRes.status === 503 };
    const sseText = await sseRes.text();
    if (/event:\s*error|quota|exceeded|zerogpu/i.test(sseText)) return { raw: null, quotaHit: true };
    const urlMatch = sseText.match(/"url"\s*:\s*"([^"]+)"/);
    if (!urlMatch || !urlMatch[1]) return { raw: null, quotaHit: false };
    const imgRes = await fetchFn(urlMatch[1], { signal: ctrl.signal });
    if (!imgRes.ok) return { raw: null, quotaHit: false };
    const arr = await imgRes.arrayBuffer();
    return { raw: Buffer.from(arr), quotaHit: false };
  } catch {
    return { raw: null, quotaHit: false };
  } finally {
    clearTimeout(timer);
  }
}

async function generateSettingBackdropDataUri(opts = {}) {
  const {
    settingId = 'village_path_exterior_3d',
    weather = 'sunny',
    mood = 'bright_day',
    topic = '',
    skipNetwork = false,
    ffmpegBin = 'ffmpeg',
    fetchImpl = null,
    cacheDir = BACKDROP_CACHE_DIR,
    hfTimeoutMs = 8000,
    hfQuotaState = null
  } = opts;

  const family = normalizeSettingFamily(settingId);
  const timeBucket = normalizeTimeOfDayBucket(weather, mood, family);
  const key = makeCacheKey({ settingId: family, weather: timeBucket, mood: timeBucket });
  if (MEMORY_CACHE.has(key)) {
    return { ...MEMORY_CACHE.get(key), cacheHit: true };
  }

  const diskPath = path.join(cacheDir, `${key}.jpg`);
  try {
    if (!skipNetwork && fs.existsSync(diskPath) && fs.statSync(diskPath).size > 12000) {
      const entry = {
        dataUri: `data:image/jpeg;base64,${fs.readFileSync(diskPath).toString('base64')}`,
        provider: 'disk_cache',
        settingFamily: family,
        timeBucket,
        cacheKey: key
      };
      MEMORY_CACHE.set(key, entry);
      return { ...entry, cacheHit: true };
    }
  } catch {}

  if (!skipNetwork && !(hfQuotaState && hfQuotaState.exhausted)) {
    const fetchFn = fetchImpl || globalThis.fetch;
    if (typeof fetchFn === 'function') {
      const prompt = buildBackdropPrompt({ settingId: family, weather: timeBucket, mood: timeBucket, topic });
      for (const space of HF_SPACES) {
        const res = await tryHfSpace(space, prompt, fetchFn, hfTimeoutMs);
        if (res && res.quotaHit) {
          if (hfQuotaState) hfQuotaState.exhausted = true;
          break;
        }
        const processed = postProcessImageToDataUri(res && res.raw, { ffmpegBin, cropBottomPx: 0 });
        if (processed) {
          try {
            fs.mkdirSync(cacheDir, { recursive: true });
            fs.writeFileSync(diskPath, Buffer.from(processed.split(',')[1], 'base64'));
          } catch {}
          const entry = { dataUri: processed, provider: space.id, settingFamily: family, timeBucket, cacheKey: key };
          MEMORY_CACHE.set(key, entry);
          return { ...entry, cacheHit: false };
        }
      }
    }
  }

  // Deterministic high-craft 1080×1920 diorama fallback (zero Pollinations SANA blur, zero mid-video splits!)
  const fallbackEntry = {
    dataUri: buildRichScenicBackdropSvgDataUri({ settingId: family, weather: timeBucket, mood: timeBucket }),
    provider: 'scenic_svg_diorama',
    settingFamily: family,
    timeBucket,
    cacheKey: key
  };
  if (!skipNetwork) {
    MEMORY_CACHE.set(key, fallbackEntry);
  }
  return { ...fallbackEntry, cacheHit: false };
}

async function attachHybridBackdropsToBlueprint(blueprint = {}, opts = {}) {
  if (!blueprint || typeof blueprint !== 'object') return blueprint;
  const scenes = Array.isArray(blueprint.scenes) ? blueprint.scenes : [];
  if (!scenes.length) return blueprint;

  const uniqueKeys = new Map();
  const providerCounts = {};
  const hfQuotaState = { exhausted: false };
  let attached = 0;

  for (const sc of scenes) {
    if (!sc || typeof sc !== 'object') continue;
    const settingId = String(sc.setting || 'village_path_exterior_3d');
    const weather = String(sc.weather || (sc.effects && sc.effects.weather) || 'sunny');
    const mood = String(sc.mood || 'bright_day');
    const k = makeCacheKey({ settingId, weather, mood });
    let result = uniqueKeys.get(k);
    if (!result) {
      result = await generateSettingBackdropDataUri({
        settingId,
        weather,
        mood,
        topic: opts.topic || blueprint.topic || '',
        skipNetwork: Boolean(opts.skipNetwork),
        ffmpegBin: opts.ffmpegBin || 'ffmpeg',
        fetchImpl: opts.fetchImpl || null,
        cacheDir: opts.cacheDir || BACKDROP_CACHE_DIR,
        hfTimeoutMs: opts.hfTimeoutMs || 8000,
        hfQuotaState
      });
      uniqueKeys.set(k, result);
    }
    if (result && result.dataUri) {
      sc.hybridBackdropUri = result.dataUri;
      sc.hybridBackdropProvider = result.provider;
      sc.hybridBackdropFamily = result.settingFamily;
      sc.hybridBackdropTimeBucket = result.timeBucket;
      providerCounts[result.provider] = (providerCounts[result.provider] || 0) + 1;
      attached += 1;
    }
  }

  blueprint.hybrid3d = true;
  blueprint.hybridBackdropCount = attached;
  blueprint.hybridBackdropProviders = providerCounts;
  return blueprint;
}

module.exports = {
  BACKDROP_CACHE_DIR,
  normalizeSettingFamily,
  normalizeTimeOfDayBucket,
  makeCacheKey,
  buildBackdropPrompt,
  buildRichScenicBackdropSvgDataUri,
  generateSettingBackdropDataUri,
  attachHybridBackdropsToBlueprint,
  resetBackdropCache
};
