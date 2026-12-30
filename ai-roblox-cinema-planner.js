'use strict';

/**
 * Path 1 — Multi-Shot (16–24 Cut) AI Roblox-3D Cinema Screenplay & Character DNA Director
 *
 * Splits each narration scene (2..24 scenes) into 2–3 expressive cinematic cuts (yielding
 * 16–24 distinct shots for a standard 8-scene short), locks verbatim Character & Location DNA
 * across every single image prompt, enforces offscreen announcer / cutaway rules (so a Captain
 * on the intercom is NEVER placed in a passenger seat), attaches live Remotion 30fps VFX & SFX,
 * and compiles non-repetitive shot-by-shot visual screenplay Markdown/JSON books.
 */

const coder = require('./autonomous-story-coder');
const aiProviderRouter = require('./ai-provider-router');
const cinemaScoreEngine = require('./cinematic-score-engine');

const CINEMA_STYLE_HEADERS = Object.freeze({
  roblox_toy: '3D Roblox toy block cinema render, smooth glossy plastic blocky Roblox characters with classic rounded-square cylindrical heads, expressive cartoon eyes and mouths, rich Blender Cycles global illumination, warm cinematic rim light, lush detailed 3D diorama environment, shallow depth of field, vertical 9:16 portrait composition',
  pixar_3d: '3D Pixar Disney animated feature film still, expressive stylized rounded characters, rich subsurface scattering skin, soft volumetric lighting, cinematic color grading, deeply detailed 3D environment, shallow depth of field, vertical 9:16 portrait composition',
  clay_stopmotion: 'handcrafted claymation stop-motion 3D diorama cinema still, tactile sculpted clay characters with subtle fingerprint texture, warm studio miniature lighting, rich detailed handmade background, shallow depth of field, vertical 9:16 portrait composition',
  toon_comic: 'high-craft stylized 3D cel-shaded graphic cinema still, crisp bold ink outlines, vibrant palette, expressive cartoon anatomy, rich layered comic diorama background, dynamic cinematic lighting, vertical 9:16 portrait composition'
});

const CINEMA_OBJECT_STYLE_HEADERS = Object.freeze({
  roblox_toy: '3D glossy toy diorama cinema render, smooth stylized rounded plastic shapes, Blender Cycles global illumination, warm rim light, sharp focus, vertical 9:16 portrait composition, strictly NO people, NO characters, NO minifigures',
  pixar_3d: '3D Pixar animated movie scene render, rich subsurface shading, soft volumetric cinema lighting, detailed 3D textures, shallow depth of field, vertical 9:16 portrait composition, strictly NO people, NO characters',
  clay_stopmotion: 'handcrafted claymation 3D miniature diorama still, tactile sculpted clay shapes, warm studio lighting, vertical 9:16 portrait composition, strictly NO people, NO characters',
  toon_comic: 'high-craft stylized 3D cel-shaded cinema render, bold outlines, vibrant palette, crisp detail, vertical 9:16 portrait composition, strictly NO people, NO characters'
});

const NO_TEXT_SUFFIX = 'strictly NO text, NO letters, NO numbers, NO subtitles, NO speech bubbles, NO UI overlay, NO watermark, NO logo';

const CAMERA_MOTIONS = Object.freeze([
  'push_in',
  'pan_right',
  'diag_in_left',
  'pull_out',
  'pan_left',
  'diag_in_right'
]);

const VALID_SHOT_TYPES = new Set([
  'establishing_wide',
  'medium_two_shot',
  'insert_macro',
  'exterior_cutaway',
  'cockpit_cutaway',
  'reaction_closeup',
  'over_shoulder',
  'action_closeup',
  'wide_crowd_finale'
]);

const VALID_VFX = new Set([
  'ambient_dust',
  'turbulence_shake',
  'red_emergency_alarm',
  'soundwave_rings',
  'rising_steam',
  'sweat_panic',
  'golden_sparkles',
  'laughter_burst',
  'rain_drops'
]);

const VALID_SFX = new Set([
  'whoosh',
  'radio_ping',
  'sub_drop',
  'boom',
  'ding',
  'sparkle',
  'warm_swell',
  'swish_up',
  'thunder',
  'alarm_beep',
  'comedy_pop',
  'turbulence_rumble',
  'crystal_chime'
]);

const SHOT_FRAMING_EN = Object.freeze({
  establishing_wide: 'wide establishing cinematic shot showing the full detailed environment and clear character placement',
  medium_two_shot: 'medium two-shot framing two expressive characters side by side with rich foreground and background depth',
  insert_macro: 'dramatic tight macro insert close-up shot focused tightly on the key object in action',
  exterior_cutaway: 'dramatic exterior cutaway shot looking from outside at the vehicle/scene in motion',
  cockpit_cutaway: 'intimate inside-the-cockpit cutaway shot behind a glowing detailed instrument dashboard',
  reaction_closeup: 'tight expressive emotional reaction close-up on the face and upper shoulders',
  over_shoulder: 'cinematic over-the-shoulder two-shot framing speaker and listener reaction',
  action_closeup: 'dynamic medium action close-up highlighting hands, props, and expressive body gesture',
  wide_crowd_finale: 'joyful wide-medium finale shot showing front heroes and laughing expressive crowd behind them'
});

function pickStyleHeader(visualStyle = 'roblox_toy', hasCharacters = true) {
  const key = String(visualStyle || 'roblox_toy').trim().toLowerCase();
  if (!hasCharacters) {
    return CINEMA_OBJECT_STYLE_HEADERS[key] || CINEMA_OBJECT_STYLE_HEADERS.roblox_toy;
  }
  return CINEMA_STYLE_HEADERS[key] || CINEMA_STYLE_HEADERS.roblox_toy;
}

function isComedyOrJokeContext(nicheId = '', topic = '', narration = '') {
  const n = String(nicheId || '').toLowerCase();
  if (n === 'jokes' || n === 'fikra' || n === 'comedy') return true;
  const blob = `${topic || ''} ${narration || ''}`.toLowerCase();
  return /(nasreddin|hoca|temel|dursun|fıkra|fikra|komik|kahkaha|gül|şaka|joke|funny|laugh|punchline|kazan doğurdu)/i.test(blob);
}

function isOffscreenAnnouncementText(text = '') {
  return /(hoparlör|anons|interkom|telsiz|telefondan ses|ses gelir|duyurur|announcement|intercom|loudspeaker|speaker announces|voice over)/i.test(String(text || ''));
}

function isAirplaneEngineText(text = '') {
  return /(birinci motor|ikinci motor|üçüncü motor|dördüncü motor|1\.\s*motor|2\.\s*motor|3\.\s*motor|motor.*durdu|motor.*durunca|motor.*durmaz|engine\s*(one|two|three|four|1|2|3|4)|engine.*stop)/i.test(String(text || ''));
}

function upgradeCharacterBibleDna(rawBible = {}, topicText = '', narrationText = '') {
  const blob = `${topicText || ''} ${narrationText || ''}`.toLowerCase();
  const out = {};

  for (const [rawId, val] of Object.entries(rawBible || {})) {
    const cid = String(rawId || '').trim().toUpperCase().replace(/[^A-Z0-9_]+/g, '_');
    if (!cid || !val || typeof val !== 'object') continue;
    out[cid] = {
      name: String(val.name || cid),
      role: String(val.role || 'character'),
      isOffscreenOnly: Boolean(val.isOffscreenOnly || /(captain|kaptan|announcer|anonsör|narrator|anlatıcı)/i.test(`${cid} ${val.role || ''}`)),
      visualDnaEn: String(val.visualDnaEn || val.visual_dna_en || '').trim(),
      outfitSummaryTr: String(val.outfitSummaryTr || val.outfit_summary_tr || '').trim()
    };
  }

  // Iconic folk character lock: Nasreddin Hoca
  if (/(nasreddin|hoca|hodja|akşehir|aksehir)/i.test(blob)) {
    const hodjaKey = Object.keys(out).find((k) => /(HODJA|HOCA|NASREDDIN)/.test(k)) || 'HERO';
    out[hodjaKey] = {
      name: 'Nasreddin Hoca',
      role: 'Nasreddin Hoca',
      isOffscreenOnly: false,
      visualDnaEn: 'wise blocky 3D Roblox Anatolian elder man wearing a large white wrapped turban with an emerald-green band, fluffy silver-white full beard, bright royal-blue long scholar robe over a cream tunic, warm knowing eyes',
      outfitSummaryTr: 'Büyük beyaz sarık (yeşil şeritli), gür beyaz sakal, kraliyet mavisi cüppe'
    };
    const neighborKey = Object.keys(out).find((k) => /(NEIGHBOR|KOMSU|MISER)/.test(k));
    if (neighborKey && neighborKey !== hodjaKey) {
      out[neighborKey] = {
        ...out[neighborKey],
        name: out[neighborKey].name || 'Cimri Komşu',
        isOffscreenOnly: false,
        visualDnaEn: 'stockier blocky 3D Roblox Anatolian villager man wearing a bright crimson-red embroidered vest over a cream linen shirt, dark thick handlebar mustache, dark brown belt, expressive eyebrows'
      };
    }
  }

  // Iconic duo lock: Temel & Dursun
  if (/(temel)/i.test(blob) && /(dursun)/i.test(blob)) {
    out.TEMEL = {
      name: 'Temel',
      role: 'calm friend (LEFT seat)',
      isOffscreenOnly: false,
      visualDnaEn: 'blocky 3D Roblox man seated on the LEFT wearing a bright royal-blue zip jacket over a crisp white shirt, neat short dark brown blocky hair, clean-shaven light peach skin, relaxed confident expression',
      outfitSummaryTr: 'SOL koltuk, parlak kraliyet mavisi fermuarlı ceket, beyaz tişört, sakalsız'
    };
    out.DURSUN = {
      name: 'Dursun',
      role: 'panicked friend (RIGHT seat)',
      isOffscreenOnly: false,
      visualDnaEn: 'slightly stockier blocky 3D Roblox man seated on the RIGHT wearing a bright crimson-red zip jacket over a crisp white shirt, short dark brown hair, light brown stubble beard on tan skin',
      outfitSummaryTr: 'SAĞ koltuk, parlak kırmızı fermuarlı ceket, beyaz tişört, hafif kirli sakal'
    };
    if (/(kaptan|pilot|uçak|ucak|airplane|captain)/i.test(blob)) {
      out.CAPTAIN = {
        name: 'Kaptan Pilot',
        role: 'captain in cockpit (never in passenger seat)',
        isOffscreenOnly: true,
        visualDnaEn: 'authoritative blocky 3D Roblox airline pilot wearing a dark navy pilot jacket with gold shoulder epaulettes, white shirt, black tie, airline pilot cap, and aviation headset with microphone',
        outfitSummaryTr: 'Lacivert pilot ceketi, altın apolet, pilot şapkası ve telsiz kulaklığı (sadece kokpitte!)'
      };
    }
  }

  if (!Object.keys(out).length) {
    out.HERO = {
      name: 'Ana Karakter',
      role: 'protagonist',
      isOffscreenOnly: false,
      visualDnaEn: 'expressive blocky 3D Roblox man wearing a royal-blue jacket over a white shirt, short dark hair, light peach skin',
      outfitSummaryTr: 'Kraliyet mavisi ceket, beyaz tişört'
    };
    out.FRIEND = {
      name: 'Yardımcı Karakter',
      role: 'companion',
      isOffscreenOnly: false,
      visualDnaEn: 'expressive blocky 3D Roblox companion wearing a crimson-red vest over a cream shirt, short chestnut hair, tan skin',
      outfitSummaryTr: 'Kırmızı yelek, krem gömlek'
    };
  }

  return out;
}

function assembleFinalShotPrompt({
  styleHeader,
  visualStyle = 'roblox_toy',
  shotType,
  presentCastIds = [],
  characterBible = {},
  actionEn = '',
  locationDnaEn = '',
  lightingEn = '',
  isOffscreenSafe = true
}) {
  const visibleCast = [];
  for (const rawCid of presentCastIds) {
    const cid = String(rawCid || '').toUpperCase();
    const spec = characterBible[cid];
    if (!spec || !spec.visualDnaEn) continue;
    // Never leak offscreen captain into passenger shots
    if (isOffscreenSafe && spec.isOffscreenOnly && shotType !== 'cockpit_cutaway' && shotType !== 'action_closeup') {
      continue;
    }
    visibleCast.push(spec.visualDnaEn);
  }
  const hasChars = visibleCast.length > 0 && shotType !== 'insert_macro' && shotType !== 'exterior_cutaway';
  const effectiveHeader = hasChars ? (styleHeader || pickStyleHeader(visualStyle, true)) : pickStyleHeader(visualStyle, false);

  const parts = [effectiveHeader];
  const framing = SHOT_FRAMING_EN[shotType] || SHOT_FRAMING_EN.medium_two_shot;
  parts.push(framing);

  if (hasChars) {
    if (visibleCast.length === 1) {
      parts.push(`Character: ${visibleCast[0]}`);
    } else {
      parts.push(`Characters: ${visibleCast.join('; and ')}`);
    }
  }

  if (actionEn) parts.push(actionEn.replace(/[.]+$/, ''));
  if (locationDnaEn) parts.push(`Environment: ${locationDnaEn.replace(/[.]+$/, '')}`);
  if (lightingEn) parts.push(lightingEn.replace(/[.]+$/, ''));
  parts.push(NO_TEXT_SUFFIX);

  return parts.filter(Boolean).join(', ');
}

function splitNarrationIntoClauses(text = '', targetCount = 2) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return [''];
  if (targetCount <= 1) return [clean];

  const words = clean.split(' ').filter(Boolean);
  if (words.length < 4) return [clean];

  // Prefer natural punctuation breaks (: , ; . ? !) when near target split points
  const chunks = clean.split(/(?<=[,;:?!.—–])\s+/).map((c) => c.trim()).filter(Boolean);
  if (chunks.length >= targetCount) {
    const grouped = [];
    for (let i = 0; i < targetCount; i++) {
      const a = Math.floor((i * chunks.length) / targetCount);
      const b = Math.floor(((i + 1) * chunks.length) / targetCount);
      grouped.push(chunks.slice(a, Math.max(a + 1, b)).join(' '));
    }
    return grouped.filter(Boolean);
  }

  // Fallback proportional word split
  const out = [];
  for (let i = 0; i < targetCount; i++) {
    const a = Math.floor((i * words.length) / targetCount);
    const b = Math.floor(((i + 1) * words.length) / targetCount);
    const slice = words.slice(a, Math.max(a + 1, b)).join(' ');
    if (slice) out.push(slice);
  }
  return out.length ? out : [clean];
}

function sliceWordsForWindow(sceneWords = [], sceneText = '', sceneDurSec = 4, shotStartRatio = 0, shotEndRatio = 1) {
  const safeDur = Math.max(0.5, Number(sceneDurSec) || 4);
  const wStart = safeDur * shotStartRatio;
  const wEnd = safeDur * shotEndRatio;

  if (Array.isArray(sceneWords) && sceneWords.length > 0) {
    const matched = sceneWords.filter((w) => {
      const ws = Number(w && w.start) || 0;
      const we = Number(w && w.end) || (ws + 0.25);
      const mid = (ws + we) * 0.5;
      return mid >= wStart - 0.05 && mid <= wEnd + 0.05;
    });
    if (matched.length > 0) return matched;
  }

  // Proportional synthetic fallback when ElevenLabs word timestamps are absent
  const tokens = String(sceneText || '').replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  if (!tokens.length) return [];
  const i0 = Math.floor(tokens.length * shotStartRatio);
  const i1 = Math.max(i0 + 1, Math.min(tokens.length, Math.ceil(tokens.length * shotEndRatio)));
  const slice = tokens.slice(i0, i1);
  const step = Math.max(0.18, (wEnd - wStart) / Math.max(1, slice.length));
  return slice.map((word, idx) => ({
    word,
    start: Number((wStart + idx * step).toFixed(3)),
    end: Number((wStart + (idx + 1) * step).toFixed(3))
  }));
}

function enforceAirplaneCutawayRule(shot, characterBible = {}, sceneText = '') {
  const sliceText = `${shot.narrationSlice || ''} ${shot.actionTr || ''}`.toLowerCase();
  const isSliceEngine = isAirplaneEngineText(sliceText);
  const isSliceAnnounce = isOffscreenAnnouncementText(sliceText);

  // Speaker/intercom announcement → NEVER put Captain inside passenger seat!
  if (isSliceAnnounce && !isSliceEngine) {
    if (/(ikinci|2\.|second|duyurur|üçüncü|3\.)/.test(sliceText) && characterBible.CAPTAIN) {
      shot.shotType = 'cockpit_cutaway';
      shot.presentCastIds = ['CAPTAIN'];
      shot.vfx = [...new Set([...(shot.vfx || []), 'red_emergency_alarm', 'ambient_dust'])];
      shot.sfx = shot.sfx || 'radio_ping';
    } else {
      shot.shotType = 'insert_macro';
      shot.presentCastIds = [];
      shot.vfx = [...new Set([...(shot.vfx || []), 'soundwave_rings', 'red_emergency_alarm'])];
      shot.sfx = 'alarm_beep';
    }
    return shot;
  }

  // Engine stopped beat → show exterior wing cutaway!
  if (isSliceEngine && /(birinci|ikinci|üçüncü|1\.|2\.|3\.|first|second|third)/.test(sliceText) && !/(dördüncü|4\.|inşallah|havada asılı)/.test(sliceText)) {
    shot.shotType = 'exterior_cutaway';
    shot.presentCastIds = [];
    shot.vfx = [...new Set([...(shot.vfx || []), 'turbulence_shake'])];
    shot.sfx = 'turbulence_rumble';
    return shot;
  }

  // Also protect non-cutaway shots if sceneText mentions offscreen speaker
  if (shot.shotType !== 'cockpit_cutaway' && Array.isArray(shot.presentCastIds)) {
    shot.presentCastIds = shot.presentCastIds.filter((cid) => {
      const spec = characterBible[String(cid || '').toUpperCase()];
      return !spec || !spec.isOffscreenOnly;
    });
  }
  return shot;
}

function buildDeterministicLocationBible(topicText = '', narrationText = '') {
  const blob = `${topicText || ''} ${narrationText || ''}`.toLowerCase();
  if (/(uçak|ucak|kabin|pilot|motor|airplane|cabin|flight)/.test(blob)) {
    return {
      AIRPLANE_CABIN: {
        settingNameTr: 'Yolcu Uçağı Kabini (Zengin 3 Katmanlı)',
        backgroundDnaEn: 'detailed commercial airplane cabin interior with plush blue airline seats, white headrest covers, recessed oval side windows revealing bright sunlit sky and fluffy white clouds, overhead luggage bins with latches, warm recessed ceiling reading lights, aisle carpet, and blurred seated Roblox passenger rows in the far background',
        lightingEn: 'warm golden sunlight streaming from oval windows with crisp overhead cabin key lighting'
      },
      AIRPLANE_EXTERIOR: {
        settingNameTr: 'Bulutların Üstünde Uçak Kanadı (Dış Plan)',
        backgroundDnaEn: 'high-altitude sky above a vast sea of sunlit fluffy white cumulus clouds, sleek glossy white and blue airplane wing with detailed flaps and four turbine engines mounted beneath',
        lightingEn: 'dramatic sunlit high-altitude daylight with crisp atmospheric perspective and dark smoke contrast'
      },
      AIRPLANE_COCKPIT: {
        settingNameTr: 'Uçak Kokpiti (Kaptan Paneli)',
        backgroundDnaEn: 'detailed commercial airplane cockpit filled with glowing illuminated dials, analog gauges, radar displays, throttle levers, red warning indicator bulbs, and wide front windshield overlooking sunlit blue sky and clouds',
        lightingEn: 'cool sky light from front windshield mixed with warm cockpit panel glow and red warning accents'
      }
    };
  }
  if (/(göl|gol|lake|maya|yoğurt|yogurt)/.test(blob)) {
    return {
      LAKE_SHORE: {
        settingNameTr: '13. Yüzyıl Akşehir Gölü Kıyısı ve Köy',
        backgroundDnaEn: 'vibrant 13th-century Anatolian lakeside village shoreline, shimmering turquoise-blue rippling lake with wooden pier and rowboat, terracotta-roofed stone-and-timber Anatolian cottages, cypress and olive trees, rolling green hills, distant snow-dusted mountains, market stalls with colorful awnings, fluffy clouds in a bright sky',
        lightingEn: 'bright golden morning sunlight reflecting sparkling water ripples across the characters'
      }
    };
  }
  if (/(kazan|cauldron|komşu|komsu|akşehir|aksehir|nasreddin|hoca)/.test(blob)) {
    return {
      ANATOLIAN_COURTYARD: {
        settingNameTr: '13. Yüzyıl Anadolu Köy Meydanı / Avlu',
        backgroundDnaEn: 'lively 13th-century Anatolian village cobblestone courtyard in front of a carved wooden door and warm sandstone house with terracotta tile roof, hanging brass lantern, potted clay amphoras, timber fence, flowering olive tree, colorful village market awning, and distant hazy mountain peaks under a bright blue sky with fluffy clouds',
        lightingEn: 'warm golden afternoon sunlight with soft bounce shadows and crisp rim lighting'
      }
    };
  }
  return {
    MAIN_STAGE: {
      settingNameTr: 'Zengin 3 Katmanlı Sinema Sahnesi',
      backgroundDnaEn: 'richly detailed colorful 3D storybook diorama environment matching the story setting with architectural landmarks, layered midground props, lush foliage or interior furnishings, warm atmospheric depth haze, and distant horizon sky',
      lightingEn: 'cinematic three-point lighting with warm key light, soft fill, and crisp glowing rim light'
    }
  };
}

function buildDeterministicMultiShotPlan({
  topic = '',
  fact = '',
  timedScenes = [],
  nicheId = 'jokes',
  visualStyle = 'roblox_toy',
  fps = 30
}) {
  const fullNarration = timedScenes.map((s) => s.text || '').join(' ');
  const styleHeader = pickStyleHeader(visualStyle);
  const characterBible = upgradeCharacterBibleDna({}, `${topic} ${fact}`, fullNarration);
  const locationBible = buildDeterministicLocationBible(`${topic} ${fact}`, fullNarration);
  const locKeys = Object.keys(locationBible);
  const defaultLoc = locKeys[0] || 'MAIN_STAGE';
  const mainCastIds = Object.keys(characterBible).filter((k) => !characterBible[k].isOffscreenOnly).slice(0, 2);
  const isPlaneStory = Boolean(locationBible.AIRPLANE_CABIN);
  const isCauldronStory = /(kazan|cauldron)/i.test(`${topic} ${fullNarration}`);
  const isLakeStory = Boolean(locationBible.LAKE_SHORE);

  const shots = [];
  let prevMotion = '';

  for (let si = 0; si < timedScenes.length; si++) {
    const sc = timedScenes[si];
    const sceneText = String(sc.text || '').trim();
    const durSec = Math.max(1.5, Number(sc.durationSec) || 4.5);
    const cutsCount = durSec >= 5.8 ? 3 : (durSec >= 2.4 ? 2 : 1);
    const clauses = splitNarrationIntoClauses(sceneText, cutsCount);

    for (let ci = 0; ci < clauses.length; ci++) {
      const r0 = ci / clauses.length;
      const r1 = (ci + 1) / clauses.length;
      const startFrame = sc.startFrame + Math.round(sc.durationFrames * r0);
      const endFrame = (ci === clauses.length - 1)
        ? (sc.startFrame + sc.durationFrames)
        : (sc.startFrame + Math.round(sc.durationFrames * r1));
      const durationFrames = Math.max(12, endFrame - startFrame);
      const shotStartSec = Number((startFrame / fps).toFixed(3));
      const shotDurSec = Number((durationFrames / fps).toFixed(3));
      const clause = clauses[ci];
      const low = clause.toLowerCase();
      const fullLow = sceneText.toLowerCase();

      let locId = defaultLoc;
      let shotType = si === 0 && ci === 0 ? 'establishing_wide' : 'medium_two_shot';
      let presentCastIds = mainCastIds.slice();
      let actionEn = `engaging expressively during the story moment: "${clause}"`;
      let actionTr = clause;
      let vfx = ['ambient_dust'];
      let reactionBadge = null;
      let sfx = 'whoosh';

      if (isPlaneStory) {
        if (isOffscreenAnnouncementText(low) && !/(dördüncü|4\.)/.test(low)) {
          if (/(ikinci|üçüncü|duyurur|kaptan)/.test(low) && ci === 0 && si >= 2) {
            locId = 'AIRPLANE_COCKPIT';
            shotType = 'cockpit_cutaway';
            presentCastIds = ['CAPTAIN'];
            actionEn = 'speaking calmly into a handheld intercom microphone while two warning lights glow red on the dashboard';
            actionTr = 'Kokpitte Kaptan pilot mikrofonla sakin biçimde anons yapıyor; panelde kırmızı uyarı lambaları yanıp sönüyor.';
            vfx = ['red_emergency_alarm', 'ambient_dust'];
            sfx = 'radio_ping';
          } else {
            locId = 'AIRPLANE_CABIN';
            shotType = 'insert_macro';
            presentCastIds = [];
            actionEn = 'tight low-angle close-up of a flat circular brushed-metal commercial airplane cabin ceiling intercom loudspeaker grille mounted next to a bright glowing red circular warning lamp on white overhead cabin panel, NO cups, NO food, NO people';
            actionTr = 'Yakın plan kabin tavan hoparlörü ve yanıp sönen kırmızı acil uyarı ışığı (dış ses anonsu).';
            vfx = ['soundwave_rings', 'red_emergency_alarm'];
            sfx = 'alarm_beep';
          }
        } else if (isAirplaneEngineText(low) && !/(dördüncü|4\.|inşallah|havada asılı)/.test(low)) {
          const stoppedCount = /(üçüncü|3\.)/.test(`${low} ${fullLow}`) ? 'three' : (/(ikinci|2\.)/.test(`${low} ${fullLow}`) ? 'two' : 'one');
          locId = 'AIRPLANE_EXTERIOR';
          shotType = 'exterior_cutaway';
          presentCastIds = [];
          actionEn = `empty exterior commercial airplane wing soaring over sunlit fluffy white clouds where ${stoppedCount} under-wing turbine jet engine nacelles have stopped and trail thick dark gray smoke plumes, strictly empty wing surface, NO people, NO characters, NO minifigures on the airplane`;
          actionTr = `Dış plan kanat kesmesi: ${stoppedCount === 'three' ? 'üç' : (stoppedCount === 'two' ? 'iki' : 'birinci')} uçak motoru durmuş, yoğun gri duman çıkarıyor.`;
          vfx = ['turbulence_shake'];
          sfx = 'turbulence_rumble';
        } else if (/(çay|cay|tea)/.test(low)) {
          shotType = ci === 0 ? 'establishing_wide' : 'action_closeup';
          actionEn = 'smiling happily beside steaming Turkish tulip-shaped glass tea cups on red-rimmed porcelain saucers resting on fold-down airplane tray tables, Temel on left holding a folded newspaper';
          actionTr = 'Temel (sol) ve Dursun (sağ) katlanır uçak masalarındaki buharı tüten ince belli çay bardaklarına bakıp keyifle gülümsüyor.';
          vfx = ['rising_steam', 'ambient_dust'];
          sfx = 'warm_swell';
        } else if (/(panik|terle|yapış|yapıs|korku|panic)/.test(low)) {
          shotType = 'reaction_closeup';
          presentCastIds = mainCastIds.includes('DURSUN') ? ['DURSUN'] : mainCastIds.slice(-1);
          actionEn = 'gripping both airplane seat armrests tightly in sheer terror, eyes wide open in panic, trembling open mouth, glossy 3D cartoon sweat droplets flying off forehead';
          actionTr = 'Yakın plan Dursun: koltuğun kolçaklarına panikle yapışmış, gözleri fal taşı gibi, alnından ter damlaları fışkırıyor.';
          vfx = ['sweat_panic', 'turbulence_shake'];
          reactionBadge = { text: '!?!', color: '#DC2626', xPct: 72, yPct: 16 };
          sfx = 'comedy_pop';
        } else if (/(sakin|calm)/.test(low)) {
          shotType = 'action_closeup';
          presentCastIds = mainCastIds.includes('TEMEL') ? ['TEMEL'] : mainCastIds.slice(0, 1);
          actionEn = 'completely calm and unbothered, peacefully lifting a steaming Turkish tulip tea glass to take a relaxing sip with a serene content smile';
          actionTr = 'Yakın plan Temel: son derece sakin, buharı tüten çayından keyifle yudum alıyor.';
          vfx = ['rising_steam', 'golden_sparkles'];
          sfx = 'ding';
        } else if (/(kaşlarını|pencere|eğilir|eğilip|window|lean)/.test(low)) {
          shotType = 'over_shoulder';
          actionEn = 'Temel on left with furrowed eyebrows glancing out the oval cabin window toward the wing while leaning sideways across the armrest toward worried Dursun on right';
          actionTr = 'Temel kaşlarını çatıp sol pencereden dışarı bakar ve endişeli Dursun’a doğru eğilir.';
          vfx = ['ambient_dust'];
          sfx = 'swish_up';
        } else if (/(dördüncü|inşallah|havada asılı)/.test(low)) {
          shotType = 'medium_two_shot';
          actionEn = 'Temel on left raising one index finger with a deadpan serious matter-of-fact expression while explaining to a frozen stunned wide-eyed Dursun on right';
          actionTr = 'Temel ciddi bir yüzle tek parmağını kaldırıp espriyi patlatır; Dursun donup kalmış halde bakar.';
          vfx = ['golden_sparkles'];
          reactionBadge = { text: '?!', color: '#0284C7', xPct: 74, yPct: 16 };
          sfx = 'ding';
        } else if (/(alnına|gülmekten|kahkaha|kırılır|laugh|facepalm)/.test(low)) {
          shotType = 'wide_crowd_finale';
          actionEn = 'Dursun on front right eyes wide open slapping his right palm flat onto his forehead in hilarious disbelief while Temel on front left grins smugly and six blocky Roblox passengers behind them throw their heads back laughing hysterically';
          actionTr = 'Final: Dursun gözleri kocaman elini alnına vuruyor (facepalm), Temel gülümsüyor, arkadaki bütün yolcular kahkahadan kırılıyor.';
          vfx = ['laughter_burst', 'golden_sparkles'];
          reactionBadge = { text: 'HAHA!', color: '#F59E0B', xPct: 70, yPct: 15 };
          sfx = 'sparkle';
        }
      } else if (isCauldronStory) {
        if (/(ödünç|geri götür|doğurdu|doğur|küçük bir tencere|yavru)/.test(low)) {
          shotType = ci === 0 ? 'establishing_wide' : 'medium_two_shot';
          actionEn = 'Nasreddin Hoca on left smiling mischievously while presenting a gleaming hammered copper Anatolian cauldron with a tiny baby copper saucepan nested playfully inside it to shocked red-vested neighbor on right';
          actionTr = 'Nasreddin Hoca parlak bakır kazanın içindeki yavru tencereyi şaşkın komşusuna gururla uzatıyor.';
          vfx = ['golden_sparkles', 'ambient_dust'];
          reactionBadge = /(doğurdu|doğur)/.test(low) ? { text: '!!', color: '#F59E0B', xPct: 74, yPct: 16 } : null;
          sfx = /(doğurdu|doğur)/.test(low) ? 'comedy_pop' : 'warm_swell';
        } else if (/(teşekkür|koşa koşa|içeri taş)/.test(low)) {
          shotType = 'action_closeup';
          actionEn = 'greedy red-vested neighbor grinning eagerly clutching both the big copper cauldron and tiny baby pot running cheerfully toward his wooden courtyard door while Hoca watches calmly';
          actionTr = 'Açgözlü komşu iki tencereyi de kucaklayıp neşeyle kapıya doğru taşıyor.';
          vfx = ['golden_sparkles'];
          sfx = 'comedy_pop';
        } else if (/(kapıya dayan|nerede|bağır|haykır|ölür mü)/.test(low)) {
          shotType = 'over_shoulder';
          actionEn = 'angry red-vested neighbor leaning forward shouting loudly with fists clenched and furious eyebrows while Nasreddin Hoca stays calm raising both hands in a deadpan shrug';
          actionTr = 'Öfkeli komşu bağırarak kazanını soruyor; Hoca sakin ve ciddi bir ifadeyle omuz silkiyor.';
          vfx = ['turbulence_shake'];
          reactionBadge = { text: '!?!', color: '#DC2626', xPct: 28, yPct: 16 };
          sfx = 'boom';
        } else if (/(başın sağ|öldü|üzgün)/.test(low)) {
          shotType = 'reaction_closeup';
          actionEn = 'Nasreddin Hoca shaking his head solemnly with theatrical sad puppy eyes and palm placed sincerely on his chest delivering bad news to a stunned neighbor';
          actionTr = 'Hoca tiyatral bir üzüntüyle başını sallayıp "senin kazan öldü" der.';
          vfx = ['ambient_dust'];
          reactionBadge = { text: '?!', color: '#0284C7', xPct: 74, yPct: 16 };
          sfx = 'sub_drop';
        } else if (/(inandın|inanmıyorsun|gülümse)/.test(low)) {
          shotType = 'wide_crowd_finale';
          actionEn = 'Nasreddin Hoca grinning warmly with a cheeky wink raising one index finger delivering the legendary punchline while neighbor facepalms in shock and villagers in the courtyard laugh hard';
          actionTr = 'Hoca göz kırpıp efsane cevabı yapıştırıyor; komşu alnına vuruyor, köylüler gülüyor.';
          vfx = ['laughter_burst', 'golden_sparkles'];
          reactionBadge = { text: 'HAHA!', color: '#F59E0B', xPct: 72, yPct: 15 };
          sfx = 'sparkle';
        }
      } else if (isLakeStory) {
        if (/(yoğurt|maya|dök|karıştır)/.test(low)) {
          shotType = ci === 0 ? 'establishing_wide' : 'action_closeup';
          actionEn = 'Nasreddin Hoca kneeling by the sparkling lake shore holding a clay bowl of white yogurt in his left hand and spooning creamy yogurt into the blue water with a carved wooden ladle while curious villagers watch';
          actionTr = 'Nasreddin Hoca göl kıyısında çömelip elindeki tahta kaşıkla beyaz yoğurdu göl sularına döküyor.';
          vfx = ['golden_sparkles', 'ambient_dust'];
          sfx = 'warm_swell';
        } else if (/(kahkaha|yerlere|ya tutarsa|bütün köy)/.test(low)) {
          shotType = 'wide_crowd_finale';
          actionEn = 'Nasreddin Hoca smiling playfully raising his wooden ladle toward the bright sky while Anatolian villagers around the lake double over laughing joyfully';
          actionTr = 'Hoca kaşığı göğe kaldırıp gülümsüyor; bütün köylüler kahkahadan yerlere yatıyor.';
          vfx = ['laughter_burst', 'golden_sparkles'];
          reactionBadge = { text: 'HAHA!', color: '#F59E0B', xPct: 70, yPct: 15 };
          sfx = 'sparkle';
        }
      } else if (/(kahkaha|gül|laugh|mutlu son|finale)/.test(low) || (si === timedScenes.length - 1 && ci === clauses.length - 1)) {
        shotType = 'wide_crowd_finale';
        vfx = ['laughter_burst', 'golden_sparkles'];
        sfx = 'sparkle';
      }

      // Guarantee consecutive shots never share the exact same camera motion
      let motion = CAMERA_MOTIONS[(shots.length) % CAMERA_MOTIONS.length];
      if (motion === prevMotion) motion = CAMERA_MOTIONS[(shots.length + 1) % CAMERA_MOTIONS.length];
      prevMotion = motion;

      const shotObj = enforceAirplaneCutawayRule({
        shotIndex: shots.length,
        sceneIndex: si,
        locId,
        startSec: shotStartSec,
        endSec: Number((shotStartSec + shotDurSec).toFixed(3)),
        durationSec: shotDurSec,
        startFrame,
        durationFrames,
        narrationSlice: clause,
        words: sliceWordsForWindow(sc.words, sceneText, durSec, r0, r1),
        shotType,
        presentCastIds,
        actionEn,
        actionTr,
        cameraMotion: motion,
        vfx,
        reactionBadge,
        sfx
      }, characterBible, sceneText);

      const loc = locationBible[shotObj.locId] || locationBible[defaultLoc];
      shotObj.imagePromptEn = assembleFinalShotPrompt({
        styleHeader,
        visualStyle,
        shotType: shotObj.shotType,
        presentCastIds: shotObj.presentCastIds,
        characterBible,
        actionEn: shotObj.actionEn,
        locationDnaEn: loc ? loc.backgroundDnaEn : '',
        lightingEn: loc ? loc.lightingEn : ''
      });
      shotObj.locationNameTr = loc ? loc.settingNameTr : shotObj.locId;
      shots.push(shotObj);
    }
  }

  const isComedy = isComedyOrJokeContext(nicheId, topic, fullNarration);
  const musicMood = isComedy
    ? 'comedy_playful'
    : cinemaScoreEngine.pickMusicMoodForNicheAndTopic(nicheId, `${topic} ${fullNarration}`);

  return {
    engine: 'ai_roblox_cinema_v4',
    source: 'deterministic_multishot_director',
    topic,
    visualStyle,
    era: /(nasreddin|hoca|13\.|osmanlı|selçuklu|viking|roman|antik)/i.test(`${topic} ${fullNarration}`) ? 'historical' : 'contemporary',
    isHistorical: /(nasreddin|hoca|13\.|osmanlı|selçuklu|viking|roman|antik)/i.test(`${topic} ${fullNarration}`),
    musicMood,
    characterBible,
    locationBible,
    shots
  };
}

function normalizeLlmShotPlan(parsed, { topic, fact, timedScenes, nicheId, visualStyle, fps, source }) {
  const fullNarration = timedScenes.map((s) => s.text || '').join(' ');
  const styleHeader = pickStyleHeader(visualStyle);
  const detBase = buildDeterministicMultiShotPlan({ topic, fact, timedScenes, nicheId, visualStyle, fps });

  const characterBible = upgradeCharacterBibleDna(
    (parsed && parsed.characterBible && Object.keys(parsed.characterBible).length)
      ? parsed.characterBible
      : detBase.characterBible,
    `${topic} ${fact}`,
    fullNarration
  );

  const locationBible = {};
  const rawLocs = (parsed && parsed.locationBible && typeof parsed.locationBible === 'object') ? parsed.locationBible : {};
  for (const [k, v] of Object.entries(rawLocs)) {
    const lk = String(k || '').trim().toUpperCase().replace(/[^A-Z0-9_]+/g, '_');
    if (!lk || !v || typeof v !== 'object' || !v.backgroundDnaEn) continue;
    locationBible[lk] = {
      settingNameTr: String(v.settingNameTr || v.setting_name_tr || lk),
      backgroundDnaEn: String(v.backgroundDnaEn).trim(),
      lightingEn: String(v.lightingEn || 'cinematic warm three-point lighting with rim light').trim()
    };
  }
  const finalLocationBible = Object.keys(locationBible).length ? locationBible : detBase.locationBible;
  const defaultLocId = Object.keys(finalLocationBible)[0];

  const llmShots = Array.isArray(parsed && parsed.shots) ? parsed.shots : [];
  if (!llmShots.length) return detBase;

  // Group LLM shots by sceneIndex (fallback to sequential distribution if omitted)
  const byScene = new Map();
  for (let i = 0; i < llmShots.length; i++) {
    const s = llmShots[i];
    if (!s || typeof s !== 'object') continue;
    let si = Number.isInteger(Number(s.sceneIndex)) ? Number(s.sceneIndex) : -1;
    if (si < 0 || si >= timedScenes.length) {
      si = Math.min(timedScenes.length - 1, Math.floor((i * timedScenes.length) / Math.max(1, llmShots.length)));
    }
    if (!byScene.has(si)) byScene.set(si, []);
    byScene.get(si).push(s);
  }

  const finalShots = [];
  let prevMotion = '';

  for (let si = 0; si < timedScenes.length; si++) {
    const sc = timedScenes[si];
    const sceneText = String(sc.text || '').trim();
    const durSec = Math.max(1.5, Number(sc.durationSec) || 4.5);
    let cuts = byScene.get(si) || [];
    if (!cuts.length) {
      cuts = detBase.shots.filter((ds) => ds.sceneIndex === si);
    }
    // Cap per-scene cuts at 3 so total stays crisp (16–24 cuts)
    if (cuts.length > 3) cuts = cuts.slice(0, 3);

    for (let ci = 0; ci < cuts.length; ci++) {
      const raw = cuts[ci];
      const r0 = ci / cuts.length;
      const r1 = (ci + 1) / cuts.length;
      const startFrame = sc.startFrame + Math.round(sc.durationFrames * r0);
      const endFrame = (ci === cuts.length - 1)
        ? (sc.startFrame + sc.durationFrames)
        : (sc.startFrame + Math.round(sc.durationFrames * r1));
      const durationFrames = Math.max(12, endFrame - startFrame);
      const startSec = Number((startFrame / fps).toFixed(3));
      const shotDurSec = Number((durationFrames / fps).toFixed(3));

      const rawType = String(raw.shotType || 'medium_two_shot').trim().toLowerCase();
      const shotType = VALID_SHOT_TYPES.has(rawType) ? rawType : 'medium_two_shot';

      const locKeyRaw = String(raw.locId || defaultLocId).trim().toUpperCase().replace(/[^A-Z0-9_]+/g, '_');
      const locId = finalLocationBible[locKeyRaw] ? locKeyRaw : defaultLocId;

      let presentCastIds = Array.isArray(raw.presentCastIds)
        ? raw.presentCastIds.map((c) => String(c || '').trim().toUpperCase().replace(/[^A-Z0-9_]+/g, '_')).filter((c) => Boolean(characterBible[c]))
        : [];
      if (!presentCastIds.length && shotType !== 'insert_macro' && shotType !== 'exterior_cutaway') {
        presentCastIds = Object.keys(characterBible).filter((k) => !characterBible[k].isOffscreenOnly).slice(0, 2);
      }

      let motion = String(raw.cameraMotion || '').trim().toLowerCase();
      if (!CAMERA_MOTIONS.includes(motion) || motion === prevMotion) {
        motion = CAMERA_MOTIONS[(finalShots.length) % CAMERA_MOTIONS.length];
        if (motion === prevMotion) motion = CAMERA_MOTIONS[(finalShots.length + 1) % CAMERA_MOTIONS.length];
      }
      prevMotion = motion;

      const vfx = Array.isArray(raw.vfx)
        ? raw.vfx.map((v) => String(v || '').trim().toLowerCase()).filter((v) => VALID_VFX.has(v))
        : ['ambient_dust'];
      if (!vfx.length) vfx.push('ambient_dust');

      const sfxRaw = String(raw.sfx || 'whoosh').trim().toLowerCase();
      const sfx = VALID_SFX.has(sfxRaw) ? sfxRaw : 'whoosh';

      let reactionBadge = null;
      if (raw.reactionBadge && typeof raw.reactionBadge === 'object' && raw.reactionBadge.text) {
        reactionBadge = {
          text: String(raw.reactionBadge.text).slice(0, 6),
          color: /^#[0-9a-fA-F]{6}$/.test(String(raw.reactionBadge.color || '')) ? raw.reactionBadge.color : '#DC2626',
          xPct: Math.max(18, Math.min(82, Number(raw.reactionBadge.xPct) || 72)),
          yPct: Math.max(12, Math.min(24, Number(raw.reactionBadge.yPct) || 16))
        };
      }

      const clause = String(raw.narrationSlice || '').trim() || splitNarrationIntoClauses(sceneText, cuts.length)[ci] || sceneText;
      const actionEn = String(raw.actionEn || '').trim() || `expressive cinematic character acting matching: ${clause}`;
      const actionTr = String(raw.actionTr || '').trim() || clause;

      const shotObj = enforceAirplaneCutawayRule({
        shotIndex: finalShots.length,
        sceneIndex: si,
        locId,
        startSec,
        endSec: Number((startSec + shotDurSec).toFixed(3)),
        durationSec: shotDurSec,
        startFrame,
        durationFrames,
        narrationSlice: clause,
        words: sliceWordsForWindow(sc.words, sceneText, durSec, r0, r1),
        shotType,
        presentCastIds,
        actionEn,
        actionTr,
        cameraMotion: motion,
        vfx,
        reactionBadge,
        sfx
      }, characterBible, sceneText);

      const loc = finalLocationBible[shotObj.locId] || finalLocationBible[defaultLocId];
      shotObj.imagePromptEn = assembleFinalShotPrompt({
        styleHeader,
        visualStyle,
        shotType: shotObj.shotType,
        presentCastIds: shotObj.presentCastIds,
        characterBible,
        actionEn: shotObj.actionEn,
        locationDnaEn: loc ? loc.backgroundDnaEn : '',
        lightingEn: loc ? loc.lightingEn : ''
      });
      shotObj.locationNameTr = loc ? loc.settingNameTr : shotObj.locId;
      finalShots.push(shotObj);
    }
  }

  const isComedy = isComedyOrJokeContext(nicheId, topic, fullNarration);
  const rawMood = String((parsed && parsed.musicMood) || '').trim();
  const musicMood = isComedy
    ? 'comedy_playful'
    : (cinemaScoreEngine.MUSIC_MOODS[rawMood] ? rawMood : detBase.musicMood);

  return {
    engine: 'ai_roblox_cinema_v4',
    source: source || 'llm_multishot_director',
    topic,
    visualStyle,
    era: String((parsed && parsed.era) || detBase.era),
    isHistorical: Boolean((parsed && parsed.isHistorical) != null ? parsed.isHistorical : detBase.isHistorical),
    musicMood,
    characterBible,
    locationBible: finalLocationBible,
    shots: finalShots
  };
}

function buildMultiShotDirectorPrompt({ topic, fact, timedScenes, nicheId, visualStyle, lang }) {
  const sceneLines = timedScenes.map((s) => {
    const cuts = s.durationSec >= 5.8 ? 3 : 2;
    return `- Scene ${s.index} (${Number(s.durationSec).toFixed(2)}s, split into ${cuts} cuts): "${s.text}"`;
  }).join('\n');

  return [
    'You are an ELITE 3D ANIMATED FILM DIRECTOR creating a fast-paced MULTI-SHOT (16–24 cuts) shooting script for a 9:16 vertical short video.',
    `TOPIC: "${topic}"`,
    fact ? `FACT/CONTEXT: "${fact}"` : '',
    `NICHE: ${nicheId} | VISUAL STYLE: ${visualStyle} | LANG: ${lang}`,
    '',
    'SCENES TO DIRECT:',
    sceneLines,
    '',
    'STRICT DIRECTORIAL RULES:',
    '1. Every scene MUST be split into 2 or 3 distinct cinematic cuts (action setup -> cutaway/insert/reaction -> payoff). Total cuts must be 12–24.',
    '2. NEVER place an offscreen speaker (e.g., Captain announcing on intercom, phone caller, narrator) inside a passenger seat! Use shotType="insert_macro" (speaker/alarm), "cockpit_cutaway" (Captain in cockpit), or "exterior_cutaway" (wing/engine outside) instead.',
    '3. Keep Character DNA hyper-consistent and visual in English (hair, exact jacket/robe color, beard/stubble, left/right seat side).',
    '4. Every location MUST have a rich, packed 3-layer diorama background (foreground cue, detailed midground architecture/props, atmospheric far horizon/sky/windows). NEVER empty walls!',
    '5. actionEn must specify exact physical hands, facial expression, gaze target, and props in clear visual English. actionTr must describe the shot clearly in natural Turkish.',
    '6. Vary shotType and cameraMotion across consecutive cuts so the video never looks static.',
    '7. Allowed shotType: establishing_wide | medium_two_shot | insert_macro | exterior_cutaway | cockpit_cutaway | reaction_closeup | over_shoulder | action_closeup | wide_crowd_finale',
    '8. Allowed cameraMotion: push_in | pull_out | pan_left | pan_right | diag_in_left | diag_in_right',
    '9. Allowed vfx[]: ambient_dust | turbulence_shake | red_emergency_alarm | soundwave_rings | rising_steam | sweat_panic | golden_sparkles | laughter_burst | rain_drops',
    '10. Allowed sfx: whoosh | radio_ping | sub_drop | boom | ding | sparkle | warm_swell | swish_up | thunder | alarm_beep | comedy_pop | turbulence_rumble | crystal_chime',
    '11. Return ONLY valid JSON matching this exact schema:',
    '{"era":"contemporary|historical","isHistorical":false,"musicMood":"comedy_playful|mystery_history|cosmic_wonder|tension_psychology|warm_therapy|epic_reveal","characterBible":{"CAST_ID":{"name":"...","role":"...","isOffscreenOnly":false,"visualDnaEn":"...","outfitSummaryTr":"..."}},"locationBible":{"LOC_ID":{"settingNameTr":"...","backgroundDnaEn":"...","lightingEn":"..."}},"shots":[{"sceneIndex":0,"locId":"LOC_ID","narrationSlice":"...","shotType":"establishing_wide","presentCastIds":["CAST_ID"],"actionEn":"...","actionTr":"...","cameraMotion":"push_in","vfx":["ambient_dust"],"reactionBadge":null,"sfx":"warm_swell"}]}'
  ].filter(Boolean).join('\n');
}

function normalizeTimedScenes(scenes = [], fps = 30) {
  let cursor = 0;
  return (Array.isArray(scenes) ? scenes : []).map((sc, idx) => {
    const text = String((sc && (sc.text || sc.narration)) || '').trim();
    const wordCount = text.split(/\s+/).filter(Boolean).length;
    const rawDur = Number((sc && (sc.durationSec || sc.duration)) || 0);
    const durSec = Number.isFinite(rawDur) && rawDur > 0.5 ? rawDur : Math.max(2.8, Math.min(8.5, wordCount * 0.42 + 1.1));
    const startFrame = Number.isInteger(sc && sc.startFrame) ? sc.startFrame : cursor;
    const durationFrames = Number.isInteger(sc && sc.durationFrames) && sc.durationFrames >= 12
      ? sc.durationFrames
      : Math.max(30, Math.round(durSec * fps));
    cursor = startFrame + durationFrames;
    return {
      index: idx,
      text,
      durationSec: Number((durationFrames / fps).toFixed(3)),
      startFrame,
      durationFrames,
      startSec: Number((startFrame / fps).toFixed(3)),
      words: Array.isArray(sc && sc.words) ? sc.words : []
    };
  });
}

function unwrapJsonFromText(text = '') {
  const cleaned = String(text || '').replace(/```json\s*/gi, '').replace(/```/g, '').trim();
  const s = cleaned.indexOf('{');
  const e = cleaned.lastIndexOf('}');
  if (s >= 0 && e > s) {
    return JSON.parse(cleaned.slice(s, e + 1));
  }
  return JSON.parse(cleaned);
}

async function planAiRobloxCinemaScript({
  topic = '',
  fact = '',
  scenes = [],
  nicheId = 'jokes',
  lang = 'tr',
  visualStyle = 'roblox_toy',
  fps = 30,
  apiKey = '',
  apiKeys = [],
  localLlm = null,
  skipLlm = false,
  callModelImpl = null
} = {}) {
  const timedScenes = normalizeTimedScenes(scenes, fps);
  if (!timedScenes.length) {
    throw new Error('planAiRobloxCinemaScript requires at least 1 scene.');
  }

  const canCallLlm = !skipLlm && (typeof callModelImpl === 'function' || aiProviderRouter.hasAnyFreeProvider(localLlm) || apiKey || (Array.isArray(apiKeys) && apiKeys.length > 0));

  if (canCallLlm) {
    try {
      const prompt = buildMultiShotDirectorPrompt({ topic, fact, timedScenes, nicheId, visualStyle, lang });
      const res = typeof callModelImpl === 'function'
        ? await callModelImpl({ prompt, timedScenes, topic, fact, nicheId, visualStyle, lang })
        : await coder.callStrongCoderModel({
            parts: [{ text: prompt }],
            jsonMode: true,
            maxOutputTokens: 5200,
            temperature: 0.25,
            reasoningEffort: 'high',
            apiKey,
            apiKeys,
            localLlm
          });
      const parsed = (res && typeof res === 'object' && res.shots)
        ? res
        : unwrapJsonFromText((res && res.text) || String(res || ''));
      const modelName = (res && res.model) || 'llm_multishot_director';
      return normalizeLlmShotPlan(parsed, {
        topic,
        fact,
        timedScenes,
        nicheId,
        visualStyle,
        fps,
        source: modelName
      });
    } catch (err) {
      console.warn(`[ai-cinema-planner] LLM multi-shot plan fallback (${String((err && err.message) || err).slice(0, 140)})`);
    }
  }

  return buildDeterministicMultiShotPlan({
    topic,
    fact,
    timedScenes,
    nicheId,
    visualStyle,
    fps
  });
}

function compileAiCinemaMasterDocs(plan = {}, providerSummary = {}) {
  const shots = Array.isArray(plan.shots) ? plan.shots : [];
  const charEntries = Object.entries(plan.characterBible || {});
  const locEntries = Object.entries(plan.locationBible || {});
  const totalSec = shots.reduce((a, s) => a + (Number(s.durationSec) || 0), 0);
  const totalFrames = shots.reduce((a, s) => a + (Number(s.durationFrames) || 0), 0);

  const md = [
    '# 1. GÖRSEL SENARYO — ÇOK ÇEKİMLİ (16–24 CUT) AI ROBLOX-3D SİNEMA KİTABI',
    '',
    `- **Motor:** \`${plan.engine || 'ai_roblox_cinema_v4'}\` | **Planlayıcı:** \`${plan.source || '-'}\``,
    `- **Konu:** ${plan.topic || '-'}`,
    `- **Stil:** \`${plan.visualStyle || 'roblox_toy'}\` | **Müzik Modu:** \`${plan.musicMood || 'comedy_playful'}\``,
    `- **Toplam Çekim (Shot):** **${shots.length}** | **Toplam Süre:** ${totalSec.toFixed(2)} sn | **Toplam Kare:** ${totalFrames}`,
    '',
    '---',
    '## BÖLÜM 1 — KİLİTLİ KARAKTER DNA ANAYASASI (Her Karede Birebir Uygulanır)',
    ''
  ];

  for (const [cid, spec] of charEntries) {
    md.push(`### Karakter: \`${cid}\` (${spec.name || cid})`);
    md.push(`- **Rol:** ${spec.role || '-'}${spec.isOffscreenOnly ? ' · **[Yalnızca Dış Ses / Kokpit Kesmesi]**' : ''}`);
    if (spec.outfitSummaryTr) md.push(`- **Görünüm (TR):** ${spec.outfitSummaryTr}`);
    md.push(`- **Kilitli DNA (EN):** ${spec.visualDnaEn}`);
    md.push('');
  }

  md.push('---');
  md.push('## BÖLÜM 2 — ZENGİN 3 KATMANLI MEKÂN & IŞIK DİZAYNI');
  md.push('');
  for (const [lid, loc] of locEntries) {
    md.push(`### Mekân: \`${lid}\` — ${loc.settingNameTr || lid}`);
    md.push(`- **Işık:** ${loc.lightingEn}`);
    md.push(`- **3 Katmanlı Arka Plan:** ${loc.backgroundDnaEn}`);
    md.push('');
  }

  md.push('---');
  md.push('## BÖLÜM 3 — ÇEKİM ÇEKİM (CUT-BY-CUT) YÖNETMENLİK, HAREKET, VFX VE SES PLANI');
  md.push('');
  const readableLines = [];
  for (const sh of shots) {
    const endFrame = sh.startFrame + sh.durationFrames - 1;
    const castLabel = (sh.presentCastIds && sh.presentCastIds.length) ? sh.presentCastIds.join(', ') : '(nesne / dış plan kesmesi)';
    const vfxLabel = (sh.vfx && sh.vfx.length) ? sh.vfx.join(', ') : 'ambient_dust';
    const badgeLabel = sh.reactionBadge ? `\`${sh.reactionBadge.text}\`` : 'yok';
    md.push(`### Çekim ${sh.shotIndex + 1}/${shots.length} · Sahne ${sh.sceneIndex + 1} (${sh.startSec.toFixed(2)}s – ${sh.endSec.toFixed(2)}s | Kare ${sh.startFrame}–${endFrame})`);
    md.push(`- **Söz / Cümle:** "${sh.narrationSlice}"`);
    md.push(`- **Çekim Tipi:** \`${sh.shotType}\` | **Mekân:** \`${sh.locId}\` | **Kamera Hareketi:** \`${sh.cameraMotion}\``);
    md.push(`- **Görünür Karakterler:** ${castLabel}`);
    md.push(`- **Yönetmen Aksiyonu (TR):** ${sh.actionTr}`);
    md.push(`- **Canlı Remotion VFX:** ${vfxLabel} | **Tepki Balonu:** ${badgeLabel} | **SFX:** \`${sh.sfx}\``);
    md.push(`- **Görsel Prompt (EN):** ${sh.imagePromptEn}`);
    md.push('');

    readableLines.push(`Çekim ${sh.shotIndex + 1} (${sh.startSec.toFixed(1)}s–${sh.endSec.toFixed(1)}s · ${sh.shotType} · ${sh.cameraMotion}): ${sh.actionTr}`);
  }

  const masterMarkdown = md.join('\n');

  const forgeMd = [
    '# 2. GÖRSEL ÜRETİM RAPORU — $0 ÇOKLU AI GÖRSEL MOTORU (FLUX / Z-IMAGE / SANA)',
    '',
    `- **Konu:** ${plan.topic || '-'}`,
    `- **Toplam Üretilecek Kare:** ${shots.length} adet (1080×1920 dikey sinema)`,
    `- **Aktif $0 Sağlayıcı Havuzu:** HF FLUX.1-schnell · HF Z-Image-Turbo · HF FLUX.1-merged · Pollinations SANA (filigran kırpmalı)`,
    providerSummary && providerSummary.counts
      ? `- **Sağlayıcı Dağılımı:** ${Object.entries(providerSummary.counts).map(([k, v]) => `${k}=${v}`).join(', ')}`
      : '- **Sağlayıcı Dağılımı:** (üretim sırasında otomatik dengelenir)',
    '',
    '| Çekim | Tip | Mekân | Sağlayıcı | VFX |',
    '|---|---|---|---|---|',
    ...shots.map((sh) => {
      const prov = (providerSummary && providerSummary.byShot && providerSummary.byShot[sh.shotIndex]) || '-';
      return `| #${sh.shotIndex + 1} | \`${sh.shotType}\` | \`${sh.locId}\` | \`${prov}\` | ${(sh.vfx || []).join(', ')} |`;
    })
  ].join('\n');

  return {
    masterMarkdown,
    masterJson: plan,
    forgeMarkdown: forgeMd,
    forgeJson: {
      topic: plan.topic,
      shotCount: shots.length,
      providerSummary: providerSummary || {},
      shots: shots.map((sh) => ({
        shotIndex: sh.shotIndex,
        shotType: sh.shotType,
        locId: sh.locId,
        provider: (providerSummary && providerSummary.byShot && providerSummary.byShot[sh.shotIndex]) || '',
        imagePromptEn: sh.imagePromptEn
      }))
    },
    readableLines,
    screenplayLineCount: masterMarkdown.split(/\r?\n/).length,
    forgeLineCount: forgeMd.split(/\r?\n/).length
  };
}

module.exports = {
  CINEMA_STYLE_HEADERS,
  CAMERA_MOTIONS,
  pickStyleHeader,
  upgradeCharacterBibleDna,
  assembleFinalShotPrompt,
  buildDeterministicMultiShotPlan,
  planAiRobloxCinemaScript,
  compileAiCinemaMasterDocs
};
