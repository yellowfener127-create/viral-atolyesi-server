'use strict';

const aiProviderRouter = require('./ai-provider-router');
const glbRegistry = require('./world3d-glb-registry');
const world3dCatalog = require('./world3d-catalog');

const VALID_CAM_SHOTS = [
  'wide_group',
  'medium_two',
  'closeup_hero',
  'heroic_low',
  'three_quarter_action',
  'side_two_shot',
  'over_shoulder_left',
  'over_shoulder_right',
  'closeup_dialogue'
];

const VALID_CAM_MOTIONS = [
  'push_in',
  'pull_out',
  'pan_left',
  'pan_right',
  'orbit_left',
  'orbit_right',
  'crane_up'
];

const VALID_ARM_POSES = [
  'hold_bowl_front',
  'scoop_and_pour',
  'stir_circle',
  'arm_on_neighbor_outward',
  'arm_on_shoulder',
  'point_target',
  'hand_over',
  'raise_high',
  'rest_on_hip',
  'cover_mouth',
  'facepalm',
  'drink_sip',
  'slam_down',
  'wave',
  'write_note',
  'pat_back',
  'relaxed_down'
];

const VALID_INTERACTIONS = [
  'arm_on_shoulder',
  'pour_into',
  'hand_over_object',
  'whisper_to',
  'face_to_face_argue',
  'lean_together',
  'drop_impact'
];

const VALID_HAND_ITEMS = [
  'none', 'yogurt_bowl', 'bowl', 'ladle', 'spoon', 'cup', 'mug', 'tea_glass',
  'phone', 'briefcase', 'book', 'pen', 'paper', 'newspaper', 'lantern',
  'sword', 'shield', 'gavel', 'tray', 'hammer', 'trowel', 'broom',
  'stethoscope', 'bag', 'bottle', 'key', 'flower', 'apple', 'ring_box'
];

const VALID_TRAJECTORY_TYPES = new Set([
  'static',
  'drop_to_floor',
  'tilt_fall',
  'slide',
  'arc_throw',
  'swing_open'
]);

const SEATING_POSE_RE = /^(sit|laugh_sit|lean_forward_sit)$/i;

function clampNum(v, lo, hi, fallback = 0) {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(lo, Math.min(hi, n));
}

function normItemId(raw, fallback = 'none') {
  const s = String(raw || '').trim();
  if (!s || /^none$|^null$|^undefined$|^yok$/i.test(s)) return fallback;
  const ascii = s
    .replace(/ç/gi, 'c')
    .replace(/ğ/gi, 'g')
    .replace(/ı/g, 'i')
    .replace(/İ/g, 'i')
    .replace(/ö/gi, 'o')
    .replace(/ş/gi, 's')
    .replace(/ü/gi, 'u');
  return world3dCatalog.sanitizeBlueprintId(ascii) || fallback;
}

function normalizeCastMember(cid, raw = {}, idx = 0) {
  const spec = (raw && typeof raw === 'object') ? { ...raw } : {};
  const accRaw = spec.customAccessory;
  let customAccessory = null;
  if (accRaw && typeof accRaw === 'object') {
    const aid = normItemId(accRaw.id || accRaw.name, '');
    if (aid) {
      customAccessory = {
        id: aid,
        mountPoint: ['head', 'chest', 'shoulder'].includes(String(accRaw.mountPoint || '').toLowerCase())
          ? String(accRaw.mountPoint).toLowerCase()
          : 'chest',
        visualDesignHint: String(accRaw.visualDesignHint || accRaw.hint || aid).trim()
      };
    }
  } else if (typeof accRaw === 'string' && accRaw.trim()) {
    const aid = normItemId(accRaw, '');
    if (aid) {
      customAccessory = {
        id: aid,
        mountPoint: /(hat|cap|helmet|crown|sapka|tac|sarık)/i.test(aid) ? 'head' : (/(epaulette|apolet)/i.test(aid) ? 'shoulder' : 'chest'),
        visualDesignHint: accRaw.trim()
      };
    }
  }

  return {
    ...spec,
    skinColor: spec.skinColor || '#F3CFB6',
    outfit: spec.outfit || (idx === 0 ? 'jacket' : 'hoodie'),
    topColor: spec.topColor || (idx === 0 ? '#2563EB' : '#EA580C'),
    headwear: spec.headwear || 'none',
    headwearColor: spec.headwearColor || '#1E293B',
    facialHair: spec.facialHair || 'none',
    hairStyle: spec.hairStyle || 'short',
    hairColor: spec.hairColor || '#2B1F1B',
    build: spec.build || 'regular',
    heightScale: Number(clampNum(spec.heightScale, 0.88, 1.14, 1.0).toFixed(2)),
    headScale: Number(clampNum(spec.headScale, 0.90, 1.14, 1.0).toFixed(2)),
    shoulderWidth: Number(clampNum(spec.shoulderWidth, 0.90, 1.16, 1.0).toFixed(2)),
    contourNotesTr: String(spec.contourNotesTr || `${cid} karakteri belirgin omuz hattı, yuvarlatılmış yüz kontürü, canlı göz parlaması ve okunaklı kostüm silüeti ile çizilir.`).trim(),
    ...(customAccessory ? { customAccessory } : {})
  };
}

function normalizeTrajectory(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const t = String(raw.type || 'static').trim().toLowerCase();
  if (!VALID_TRAJECTORY_TYPES.has(t) || t === 'static') return null;
  const toVec = (arr) => (Array.isArray(arr) && arr.length >= 3
    ? [Number(arr[0]) || 0, Number(arr[1]) || 0, Number(arr[2]) || 0]
    : null);
  return {
    type: t,
    startPct: Number(clampNum(raw.startPct, 0, 0.92, 0.35).toFixed(2)),
    endPct: Number(clampNum(raw.endPct, 0.08, 1.0, 0.82).toFixed(2)),
    ...(toVec(raw.fromPos) ? { fromPos: toVec(raw.fromPos) } : {}),
    ...(toVec(raw.toPos) ? { toPos: toVec(raw.toPos) } : {}),
    bounce: raw.bounce !== false,
    liquidSplashColor: String(raw.liquidSplashColor || '').trim(),
    noteTr: String(raw.noteTr || '').trim()
  };
}

function normalizeEnvironmentSpec(raw, setting, weather, mood) {
  const e = (raw && typeof raw === 'object') ? raw : {};
  const mapLayer = (arr) => (Array.isArray(arr) ? arr : [])
    .slice(0, 6)
    .map((item) => {
      if (typeof item === 'string') return item.trim();
      if (item && typeof item === 'object') {
        return {
          id: normItemId(item.id || item.name, ''),
          labelTr: String(item.labelTr || item.name || item.id || '').trim(),
          visualDesignHint: String(item.visualDesignHint || item.hint || item.labelTr || '').trim()
        };
      }
      return '';
    })
    .filter((x) => (typeof x === 'string' ? Boolean(x) : Boolean(x.id)));

  return {
    timeOfDay: String(e.timeOfDay || (mood === 'night' ? 'night' : (mood === 'golden' || mood === 'sunset' ? 'golden_hour' : 'day'))).trim(),
    weather: String(e.weather || weather || 'sunny').trim(),
    windStrength: Number(clampNum(e.windStrength, 0, 1, weather === 'storm' ? 0.9 : (weather === 'rain' ? 0.5 : 0.15)).toFixed(2)),
    skyColor: String(e.skyColor || (weather === 'storm' ? '#1E293B' : (weather === 'night_lantern' ? '#0B1224' : '#7DD3FC'))).trim(),
    lightingNotesTr: String(e.lightingNotesTr || `${setting} için üç noktalı aydınlatma: ana güneş/anahtar ışık, gölge yumuşatıcı yarıküre dolgu ve karakter omuz kontür rim ışığı.`).trim(),
    architectureNotesTr: String(e.architectureNotesTr || `${setting} mekânında zemin dokusu, yan duvar derinliği, arka plan silüetleri ve ön plan odak objeleri üç katmanlı olarak yerleştirilir.`).trim(),
    farHorizon: mapLayer(e.farHorizon),
    midground: mapLayer(e.midground),
    foregroundDetails: mapLayer(e.foregroundDetails)
  };
}

function normalizeScreenplayObject(raw, scenes = [], topic = '') {
  const obj = (raw && typeof raw === 'object' && !Array.isArray(raw)) ? raw : {};
  const rawCast = (obj.cast && typeof obj.cast === 'object' && !Array.isArray(obj.cast)) ? obj.cast : {};
  const cast = {};
  Object.entries(rawCast).forEach(([cid, spec], idx) => {
    if (cid && cid.trim()) cast[cid.trim()] = normalizeCastMember(cid.trim(), spec, idx);
  });

  const outScenes = (Array.isArray(obj.scenes) ? obj.scenes : []).map((sc, idx) => {
    const safeSc = (sc && typeof sc === 'object') ? sc : {};
    const setting = String(safeSc.setting || 'modern_studio_3d').trim();
    const weather = String(safeSc.weather || 'sunny').trim();
    const mood = String(safeSc.mood || 'bright_day').trim();

    const actors = (Array.isArray(safeSc.actors) ? safeSc.actors : []).slice(0, 4).map((a, ai) => {
      const defaultBlink = ai % 2 === 0 ? [0.28, 0.74] : [0.42, 0.86];
      const blinkArr = Array.isArray(a.blinkAtPct) && a.blinkAtPct.length
        ? a.blinkAtPct.map((n) => Number(clampNum(n, 0.05, 0.95, 0.35).toFixed(2))).slice(0, 6)
        : defaultBlink;
      const winkRaw = String(a.wink || 'none').trim().toLowerCase();
      const wink = (winkRaw === 'left' || winkRaw === 'right') ? winkRaw : 'none';
      const winkAtPct = Array.isArray(a.winkAtPct) && a.winkAtPct.length >= 2
        ? [Number(clampNum(a.winkAtPct[0], 0, 0.95, 0.55).toFixed(2)), Number(clampNum(a.winkAtPct[1], 0.05, 1.0, 0.72).toFixed(2))]
        : (wink !== 'none' ? [0.52, 0.72] : null);
      const rawBeats = Array.isArray(a.actionBeats) ? a.actionBeats.slice(0, 5) : [];
      const actionBeats = rawBeats
        .filter((b) => b && typeof b === 'object')
        .map((b, bi) => ({
          ...b,
          startPct: Number(clampNum(b.startPct != null ? b.startPct : bi * 0.25, 0, 0.94, 0).toFixed(2)),
          pose: String(b.pose || a.pose || 'explain').trim(),
          expression: String(b.expression || a.expression || 'curious').trim(),
          leftHandItem: b.leftHandItem != null ? normItemId(b.leftHandItem, 'none') : undefined,
          rightHandItem: b.rightHandItem != null ? normItemId(b.rightHandItem, 'none') : (b.heldItem != null ? normItemId(b.heldItem, 'none') : undefined),
          leftArmPose: b.leftArmPose != null ? String(b.leftArmPose).trim() : undefined,
          rightArmPose: b.rightArmPose != null ? String(b.rightArmPose).trim() : undefined,
          torsoLean: b.torsoLean != null ? Number(clampNum(b.torsoLean, -0.28, 0.44, 0).toFixed(2)) : undefined,
          torsoLeanSide: b.torsoLeanSide != null ? Number(clampNum(b.torsoLeanSide, -0.22, 0.22, 0).toFixed(2)) : undefined,
          headTurnY: b.headTurnY != null ? Number(clampNum(b.headTurnY, -1.2, 1.2, 0).toFixed(2)) : undefined,
          headTiltX: b.headTiltX != null ? Number(clampNum(b.headTiltX, -0.45, 0.45, 0).toFixed(2)) : undefined,
          blink: Boolean(b.blink),
          noteTr: b.noteTr ? String(b.noteTr).trim() : ''
        }));
      // Remove undefined keys so beats stay clean
      for (const beat of actionBeats) {
        for (const k of Object.keys(beat)) {
          if (beat[k] === undefined) delete beat[k];
        }
      }

      return {
        castId: String(a.castId || '').trim(),
        slot: String(a.slot || 'center_mid').trim(),
        bodyTarget: String(a.bodyTarget || a.facing || 'camera').trim(),
        lookTarget: String(a.lookTarget || a.bodyTarget || a.facing || 'camera').trim(),
        pose: String(a.pose || 'explain').trim(),
        // ZERO RESTRICTION: keep ANY normalized custom item ID so Stage 2 Asset Forge sculpts it!
        leftHandItem: normItemId(a.leftHandItem, 'none'),
        rightHandItem: normItemId(a.rightHandItem != null ? a.rightHandItem : (a.heldItem || 'none'), 'none'),
        leftArmPose: String(a.leftArmPose || '').trim(),
        rightArmPose: String(a.rightArmPose || '').trim(),
        expression: String(a.expression || 'curious').trim(),
        dialogueQuote: String(a.dialogueQuote || '').trim(),
        torsoLean: Number(clampNum(a.torsoLean, -0.25, 0.42, 0).toFixed(2)),
        torsoLeanSide: Number(clampNum(a.torsoLeanSide, -0.22, 0.22, 0).toFixed(2)),
        blinkAtPct: blinkArr,
        wink,
        ...(winkAtPct ? { winkAtPct } : {}),
        eyebrowLift: Number(clampNum(a.eyebrowLift, -0.30, 0.35, 0).toFixed(2)),
        actionBeats
      };
    }).filter((a) => a.castId);

    const interactions = (Array.isArray(safeSc.interactions) ? safeSc.interactions : []).slice(0, 5).map((it) => ({
      type: String(it.type || '').trim(),
      actor: String(it.actor || '').trim(),
      target: String(it.target || '').trim(),
      hand: it.hand === 'left' || it.hand === 'right' ? it.hand : 'right',
      toolHand: it.toolHand === 'left' || it.toolHand === 'right' ? it.toolHand : 'right',
      sourceHand: it.sourceHand === 'left' || it.sourceHand === 'right' ? it.sourceHand : 'left',
      liquidColor: String(it.liquidColor || '#FFFDF7').trim(),
      startPct: it.startPct != null ? Number(it.startPct) : 0,
      endPct: it.endPct != null ? Number(it.endPct) : 1
    })).filter((it) => it.type && it.actor);

    const props = (Array.isArray(safeSc.props) ? safeSc.props : []).slice(0, 14).map((p) => {
      if (!p || typeof p !== 'object') return null;
      const pid = normItemId(p.id || p.propId || p.name, '');
      if (!pid) return null;
      const traj = normalizeTrajectory(p.trajectory);
      const surfRaw = String(p.surface || p.placement || 'ground').trim().toLowerCase();
      const surface = (surfRaw === 'wall' || surfRaw === 'tabletop' || surfRaw === 'table' || surfRaw === 'floating')
        ? (surfRaw === 'table' ? 'tabletop' : surfRaw)
        : 'ground';
      return {
        ...p,
        id: pid,
        labelTr: String(p.labelTr || p.name || pid).trim(),
        visualDesignHint: String(p.visualDesignHint || p.hint || p.labelTr || pid).trim(),
        surface,
        ...(traj ? { trajectory: traj } : {})
      };
    }).filter(Boolean);

    const cam = (safeSc.camera && typeof safeSc.camera === 'object') ? safeSc.camera : {};
    return {
      sceneIndex: Number.isInteger(Number(safeSc.sceneIndex)) ? Number(safeSc.sceneIndex) : idx,
      setting,
      weather,
      mood,
      setDressing: Array.isArray(safeSc.setDressing) ? safeSc.setDressing.map(String).slice(0, 6) : [],
      environmentSpec: normalizeEnvironmentSpec(safeSc.environmentSpec, setting, weather, mood),
      camera: {
        shot: VALID_CAM_SHOTS.includes(String(cam.shot || '')) ? String(cam.shot) : 'three_quarter_action',
        motion: VALID_CAM_MOTIONS.includes(String(cam.motion || '')) ? String(cam.motion) : 'push_in',
        focusActor: String(cam.focusActor || '').trim()
      },
      actors,
      interactions,
      props,
      summaryTr: String(safeSc.summaryTr || '').trim()
    };
  });

  // Pad any missing scene indices deterministically
  for (let i = 0; i < scenes.length; i++) {
    if (!outScenes.some((s) => s.sceneIndex === i)) {
      outScenes.push({
        sceneIndex: i,
        setting: 'modern_studio_3d',
        weather: 'sunny',
        mood: 'bright_day',
        setDressing: [],
        environmentSpec: normalizeEnvironmentSpec(null, 'modern_studio_3d', 'sunny', 'bright_day'),
        camera: { shot: 'three_quarter_action', motion: 'push_in', focusActor: '' },
        actors: [],
        interactions: [],
        props: [],
        summaryTr: String((scenes[i] && (scenes[i].narration || scenes[i].text)) || topic || '').slice(0, 140)
      });
    }
  }
  outScenes.sort((a, b) => a.sceneIndex - b.sceneIndex);

  return {
    era: String(obj.era || 'modern_everyday'),
    isHistorical: Boolean(obj.isHistorical),
    musicMood: String(obj.musicMood || 'mystery_history'),
    cast,
    scenes: outScenes
  };
}

function formatSceneContractForQa(sc) {
  if (!sc || typeof sc !== 'object') return '';
  const parts = [];
  if (sc.summaryTr) parts.push(sc.summaryTr);
  if (sc.camera && sc.camera.shot) {
    parts.push(`Kamera: ${sc.camera.shot} (${sc.camera.motion || 'push_in'}${sc.camera.focusActor ? `, odak=${sc.camera.focusActor}` : ''})`);
  }
  for (const a of (Array.isArray(sc.actors) ? sc.actors : [])) {
    const bits = [];
    if (a.bodyTarget) bits.push(`vücut->${a.bodyTarget}`);
    if (a.lookTarget && a.lookTarget !== a.bodyTarget) bits.push(`bakış->${a.lookTarget}`);
    if (a.pose) bits.push(`poz=${a.pose}`);
    if (a.torsoLean && Math.abs(Number(a.torsoLean)) >= 0.08) bits.push(`eğilme=${Number(a.torsoLean).toFixed(2)}`);
    if (a.wink && a.wink !== 'none') bits.push(`gözKırp=${a.wink}`);
    if (a.leftHandItem && a.leftHandItem !== 'none') bits.push(`solEl=${a.leftHandItem}${a.leftArmPose ? `(${a.leftArmPose})` : ''}`);
    else if (a.leftArmPose) bits.push(`solKol=${a.leftArmPose}`);
    if (a.rightHandItem && a.rightHandItem !== 'none') bits.push(`sağEl=${a.rightHandItem}${a.rightArmPose ? `(${a.rightArmPose})` : ''}`);
    else if (a.rightArmPose) bits.push(`sağKol=${a.rightArmPose}`);
    if (a.dialogueQuote) bits.push(`replik="${a.dialogueQuote}"`);
    parts.push(`${a.castId}: ${bits.join(', ')}`);
  }
  for (const p of (Array.isArray(sc.props) ? sc.props : [])) {
    if (p && p.trajectory && p.trajectory.type && p.trajectory.type !== 'static') {
      parts.push(`Fizik: ${p.id} [${p.trajectory.type} %${Math.round((Number(p.trajectory.startPct) || 0) * 100)}-%${Math.round((Number(p.trajectory.endPct) || 1) * 100)}]`);
    }
  }
  for (const it of (Array.isArray(sc.interactions) ? sc.interactions : [])) {
    parts.push(`Etkileşim: ${it.actor} [${it.type}${it.hand ? `/${it.hand}` : ''}] -> ${it.target}`);
  }
  return parts.join(' | ');
}

function formatVisualScreenplayReadable(screenplay) {
  if (!screenplay || !Array.isArray(screenplay.scenes)) return [];
  return screenplay.scenes.map((sc) => {
    const head = `${sc.setting} (${sc.weather || 'sunny'}) · ${sc.camera ? `${sc.camera.shot} ${sc.camera.motion}` : ''}`;
    const body = formatSceneContractForQa(sc);
    return body ? `${head} — ${body}` : head;
  });
}

function lerpNum(a, b, u) {
  return a + (b - a) * u;
}

function lerpVec3(a, b, u) {
  return [lerpNum(a[0], b[0], u), lerpNum(a[1], b[1], u), lerpNum(a[2], b[2], u)];
}

/**
 * 1. Görsel Senaryo — 1.000–2.200+ Satırlık Kare-Kare (0.25 sn adımlı) Üretim Kitabı!
 */
function compileMasterVisualScreenplayDocument({
  topic = '',
  fact = '',
  screenplay = {},
  timedShots = [],
  fps = 30
} = {}) {
  const effFps = Math.max(12, Number(fps) || 30);
  const sp = (screenplay && typeof screenplay === 'object') ? screenplay : {};
  const scenes = Array.isArray(sp.scenes) ? sp.scenes : [];
  const cast = (sp.cast && typeof sp.cast === 'object') ? sp.cast : {};
  const lines = [];

  const totalDurSec = timedShots.length
    ? timedShots.reduce((acc, s) => acc + (Number(s && s.durationSec) || 4.5), 0)
    : scenes.length * 5.0;
  const totalFrames = Math.max(30, Math.round(totalDurSec * effFps));

  lines.push(`# 1. GÖRSEL SENARYO — KISITSIZ, KARE-KARE 3D YÖNETMENLİK VE ANATOMİ KİTABI`);
  lines.push(``);
  lines.push(`- **Konu:** ${topic || '(belirtilmedi)'}`);
  if (fact) lines.push(`- **Kaynak Gerçek / Fıkra Özeti:** ${fact}`);
  lines.push(`- **Dönem:** \`${sp.era || 'modern_everyday'}\` (${sp.isHistorical ? 'Tarihi / Dönem' : 'Modern'})`);
  lines.push(`- **Görsel Stil:** \`${sp.visualStyle || 'roblox_toy'}\` | **Müzik Modu:** \`${sp.musicMood || 'mystery_history'}\``);
  lines.push(`- **Toplam Sahne:** ${scenes.length} | **Toplam Süre:** ${totalDurSec.toFixed(2)} sn | **FPS:** ${effFps} | **Toplam Kare:** ${totalFrames}`);
  lines.push(`- **Çözünürlük / Format:** 1080×1920 (9:16 Dikey Sinema)`);
  lines.push(`- **Kısıtlama Politikası:** SINIRSIZ — Eksik her nesne, el eşyası, aksesuar ve duvar/arka plan yapısı 2. Görsel Senaryo (Asset Forge) tarafından çizilir.`);
  lines.push(``);

  // BÖLÜM 1 — Karakter Hatları & Çizim Cetveli
  lines.push(`---`);
  lines.push(`## BÖLÜM 1 — KARAKTER HATLARI, SİLÜET ORANLARI, YÜZ DETAYLARI VE KOSTÜM ÇİZİM CETVELİ`);
  lines.push(``);
  const castEntries = Object.entries(cast);
  if (!castEntries.length) {
    lines.push(`- (Tanımlı oyuncu kadrosu yok; otomatik anlatıcı veya nesne odaklı çekim.)`);
    lines.push(``);
  } else {
    for (const [cid, spec] of castEntries) {
      lines.push(`### Karakter: \`${cid}\``);
      lines.push(`- **Boy Ölçeği:** \`${spec.heightScale || 1.0}\` | **Kafa Ölçeği:** \`${spec.headScale || 1.0}\` | **Omuz Genişliği:** \`${spec.shoulderWidth || 1.0}\` | **Yapı:** \`${spec.build || 'regular'}\``);
      lines.push(`- **Ten Rengi:** \`${spec.skinColor || '#F3CFB6'}\` | **Saç Stili / Rengi:** \`${spec.hairStyle || 'short'}\` / \`${spec.hairColor || '#2B1F1B'}\` | **Sakal/Bıyık:** \`${spec.facialHair || 'none'}\``);
      lines.push(`- **Kostüm:** \`${spec.outfit || 'jacket'}\` (ana renk=\`${spec.topColor || '#2563EB'}\`, başlık=\`${spec.headwear || 'none'}\` \`${spec.headwearColor || ''}\`)`);
      lines.push(`- **Hat ve Silüet Tarifi:** ${spec.contourNotesTr || `${cid} net omuz-gövde ayrımı, yumuşatılmış çene kontürü ve belirgin kaş-göz yapısıyla çizilir.`}`);
      if (spec.customAccessory && spec.customAccessory.id) {
        lines.push(`- **Özel 3D Aksesuar:** \`${spec.customAccessory.id}\` · montaj=\`${spec.customAccessory.mountPoint || 'chest'}\` · tasarım="${spec.customAccessory.visualDesignHint || spec.customAccessory.id}"`);
      } else {
        lines.push(`- **Özel 3D Aksesuar:** yok`);
      }
      lines.push(`- **Göz Kırpma & Yüz Mekaniği:** Otomatik nefes döngüsü + sahneye özel \`blinkAtPct[]\` göz kırpma + \`wink\` tek göz kırpma + bağımsız kaş yüksekliği (\`eyebrowLift\`) aktif.`);
      lines.push(``);
    }
  }

  // BÖLÜM 2 — Sahne Sahne Atmosfer & 3 Katmanlı Arka Plan
  lines.push(`---`);
  lines.push(`## BÖLÜM 2 — SAHNE SAHNE ATMOSFER, HAVA TİPİ, IŞIK VE 3 KATMANLI ARKA PLAN MİMARİSİ`);
  lines.push(``);
  for (let i = 0; i < scenes.length; i++) {
    const sc = scenes[i] || {};
    const shot = timedShots[i] || { startSec: i * 5, durationSec: 5, startFrame: i * 5 * effFps, durationFrames: 5 * effFps, text: '' };
    const env = sc.environmentSpec || normalizeEnvironmentSpec(null, sc.setting, sc.weather, sc.mood);
    const fmtLayer = (arr) => (Array.isArray(arr) && arr.length)
      ? arr.map((x) => (typeof x === 'string' ? `\`${x}\`` : `\`${x.id}\` (${x.labelTr || x.visualDesignHint || ''})`)).join(', ')
      : '(sahne varsayılan katmanı)';
    lines.push(`### Sahne ${i + 1} (${Number(shot.startSec || 0).toFixed(2)}s – ${(Number(shot.startSec || 0) + Number(shot.durationSec || 5)).toFixed(2)}s | Kare ${shot.startFrame || 0}–${(shot.startFrame || 0) + (shot.durationFrames || 150) - 1})`);
    lines.push(`- **Anlatı Metni:** "${String(shot.text || sc.summaryTr || '').trim()}"`);
    lines.push(`- **Özet (Yönetmen Notu):** ${sc.summaryTr || '(yok)'}`);
    lines.push(`- **Mekân / Hava / Ruh Hali:** \`${sc.setting}\` | hava=\`${sc.weather || 'sunny'}\` | ruh=\`${sc.mood || 'bright_day'}\` | gün saati=\`${env.timeOfDay}\` | rüzgâr=${env.windStrength}`);
    lines.push(`- **Gökyüzü & Işık Planı:** gök=\`${env.skyColor}\` — ${env.lightingNotesTr}`);
    lines.push(`- **Mimari & Derinlik:** ${env.architectureNotesTr}`);
    lines.push(`- **Uzak Ufuk (Far Horizon):** ${fmtLayer(env.farHorizon)}`);
    lines.push(`- **Orta Plan (Midground):** ${fmtLayer(env.midground)}`);
    lines.push(`- **Ön Plan Detayları (Foreground):** ${fmtLayer(env.foregroundDetails)}`);
    lines.push(`- **Set Dressing Modülleri:** ${(Array.isArray(sc.setDressing) && sc.setDressing.length) ? sc.setDressing.map((m) => `\`${m}\``).join(', ') : '(yok)'}`);
    const cam = sc.camera || {};
    lines.push(`- **Kamera Planı:** çekim=\`${cam.shot || 'three_quarter_action'}\` | hareket=\`${cam.motion || 'push_in'}\` | odak=\`${cam.focusActor || '-'}\` | FOV=${cam.fov || 50}`);
    lines.push(`- **Kamera Başlangıç → Bitiş:** pos=${JSON.stringify(cam.startPos || [0, 1.9, 5.4])} → ${JSON.stringify(cam.endPos || [0, 1.8, 4.9])} | hedef=${JSON.stringify(cam.startLook || [0, 1.15, 0])} → ${JSON.stringify(cam.endLook || [0, 1.15, 0])}`);
    const props = Array.isArray(sc.props) ? sc.props : [];
    lines.push(`- **Sahnedeki Objeler (${props.length}):** ${props.length ? props.map((p) => `\`${p.id}\`${p.glbFile ? '[GLB]' : (p.customKey ? '[ÖZEL]' : '')}(x=${Number(p.x || 0).toFixed(2)},y=${Number(p.y || 0).toFixed(2)},z=${Number(p.z || 0).toFixed(2)},${p.surface || 'ground'})`).join(', ') : 'yok'}`);
    for (const p of props) {
      if (p && p.trajectory && p.trajectory.type !== 'static') {
        lines.push(`  - Fizik Yörüngesi \`${p.id}\`: tür=\`${p.trajectory.type}\` aralık=[%${Math.round(p.trajectory.startPct * 100)}→%${Math.round(p.trajectory.endPct * 100)}] sıçrama=${p.trajectory.bounce ? 'evet' : 'hayır'} not="${p.trajectory.noteTr || ''}"`);
      }
    }
    const ints = Array.isArray(sc.interactions) ? sc.interactions : [];
    lines.push(`- **Etkileşimler (${ints.length}):** ${ints.length ? ints.map((it) => `\`${it.actor}\` [${it.type}] → \`${it.target}\``).join(', ') : 'yok'}`);
    lines.push(``);
  }

  // BÖLÜM 3 — Kare-Kare (0.25 sn adımlı) Koreografi Cetveli
  lines.push(`---`);
  lines.push(`## BÖLÜM 3 — KARE-KARE (0.25 SANİYE / ${Math.round(effFps * 0.25)} KARE ADIMLI) MİKRO KOREOGRAFİ CETVELİ`);
  lines.push(``);
  const stepSec = 0.25;
  const stepFrames = Math.max(4, Math.round(effFps * stepSec));

  for (let i = 0; i < scenes.length; i++) {
    const sc = scenes[i] || {};
    const shot = timedShots[i] || {
      startSec: i * 5.0,
      durationSec: 5.0,
      startFrame: i * 5 * effFps,
      durationFrames: 5 * effFps,
      words: []
    };
    const sStart = Number(shot.startSec) || 0;
    const sDur = Math.max(0.5, Number(shot.durationSec) || 5.0);
    const sFrame0 = Number(shot.startFrame) || 0;
    const sDurFrames = Math.max(15, Number(shot.durationFrames) || Math.round(sDur * effFps));
    const cam = sc.camera || {};
    const camSp = Array.isArray(cam.startPos) && cam.startPos.length >= 3 ? cam.startPos : [0, 1.9, 5.4];
    const camEp = Array.isArray(cam.endPos) && cam.endPos.length >= 3 ? cam.endPos : camSp;
    const camSl = Array.isArray(cam.startLook) && cam.startLook.length >= 3 ? cam.startLook : [0, 1.15, 0];
    const camEl = Array.isArray(cam.endLook) && cam.endLook.length >= 3 ? cam.endLook : camSl;
    const actors = Array.isArray(sc.actors) ? sc.actors : [];
    const props = Array.isArray(sc.props) ? sc.props : [];
    const words = Array.isArray(shot.words) ? shot.words : [];

    lines.push(`### [SAHNE ${i + 1}] \`${sc.setting}\` — Kare-Kare Zaman Akışı (${sDur.toFixed(2)}s / ${sDurFrames} kare)`);
    for (let lf = 0; lf < sDurFrames; lf += stepFrames) {
      const lfEnd = Math.min(sDurFrames - 1, lf + stepFrames - 1);
      const localSec = lf / effFps;
      const pct = Math.max(0, Math.min(1, lf / Math.max(1, sDurFrames - 1)));
      const absSec = sStart + localSec;
      const cp = lerpVec3(camSp, camEp, pct);
      const cl = lerpVec3(camSl, camEl, pct);
      const activeWordObj = words.find((w) => localSec >= (Number(w.start) || 0) - 0.08 && localSec <= (Number(w.end) || 0) + 0.08);
      const activeWord = activeWordObj ? String(activeWordObj.word || '') : '-';

      lines.push(`#### Kare ${String(sFrame0 + lf).padStart(4, '0')}–${String(sFrame0 + lfEnd).padStart(4, '0')} (${absSec.toFixed(2)}s · sahne %${Math.round(pct * 100)} · kelime="${activeWord}")`);
      lines.push(`- Kamera: pos=[${cp.map((n) => n.toFixed(2)).join(', ')}] bakış=[${cl.map((n) => n.toFixed(2)).join(', ')}] fov=${cam.fov || 50}`);

      for (const a of actors) {
        const beats = Array.isArray(a.actionBeats) ? a.actionBeats.slice().sort((x, y) => (Number(x.startPct) || 0) - (Number(y.startPct) || 0)) : [];
        let activeBeat = null;
        for (const b of beats) {
          if (pct >= (Number(b.startPct) || 0)) activeBeat = b;
        }
        const curPose = (activeBeat && activeBeat.pose) || a.pose || 'neutral';
        const curExpr = (activeBeat && activeBeat.expression) || a.expression || 'neutral';
        const curLean = activeBeat && activeBeat.torsoLean != null ? Number(activeBeat.torsoLean) : (Number(a.torsoLean) || 0);
        const curHeadTurn = activeBeat && activeBeat.headTurnY != null ? Number(activeBeat.headTurnY) : (Number(a.headTurnY) || 0);
        const curLh = (activeBeat && activeBeat.leftHandItem != null) ? activeBeat.leftHandItem : (a.leftHandItem || 'none');
        const curRh = (activeBeat && activeBeat.rightHandItem != null) ? activeBeat.rightHandItem : (a.rightHandItem || 'none');
        const curLa = (activeBeat && activeBeat.leftArmPose) || a.leftArmPose || 'relaxed_down';
        const curRa = (activeBeat && activeBeat.rightArmPose) || a.rightArmPose || 'relaxed_down';
        const isBlink = (Array.isArray(a.blinkAtPct) && a.blinkAtPct.some((bp) => Math.abs(pct - Number(bp)) <= 0.04)) || Boolean(activeBeat && activeBeat.blink && Math.abs(pct - Number(activeBeat.startPct || 0)) <= 0.05);
        const isWink = (a.wink === 'left' || a.wink === 'right') && Array.isArray(a.winkAtPct) && pct >= Number(a.winkAtPct[0]) && pct <= Number(a.winkAtPct[1]);
        const eyeState = isWink ? `TEK_GÖZ_KIRPMA(${a.wink})` : (isBlink ? 'GÖZ_KIRPIYOR' : 'AÇIK');
        const dw = Array.isArray(a.dialogueWindow) && a.dialogueWindow.length >= 2 ? a.dialogueWindow : null;
        const mouthState = dw
          ? (localSec >= Number(dw[0]) - 0.04 && localSec <= Number(dw[1]) + 0.08 ? 'KONUŞUYOR' : 'KAPALI')
          : (a.talking ? 'KONUŞUYOR' : 'KAPALI');
        const bodyDeg = Math.round(((Number(a.rotationY) || 0) * 180) / Math.PI);
        const headDeg = Math.round((curHeadTurn * 180) / Math.PI);
        const leanDeg = Math.round((curLean * 180) / Math.PI);
        lines.push(`- \`${a.castId}\`: konum=(${Number(a.x || 0).toFixed(2)}, 0.00, ${Number(a.z || 0).toFixed(2)}) · poz=\`${curPose}\` · ifade=\`${curExpr}\` · vücut=${bodyDeg}°(${a.bodyTarget || 'cam'}) · kafa=${headDeg}°(${a.lookTarget || '-'}) · eğilme=${leanDeg}° · göz=\`${eyeState}\` · ağız=\`${mouthState}\` · sol=${curLh}/${curLa} · sağ=${curRh}/${curRa}`);
      }

      for (const p of props) {
        if (!p || (!p.trajectory || p.trajectory.type === 'static')) continue;
        const tr = p.trajectory;
        const sp0 = Number(tr.startPct) || 0.35;
        const ep0 = Math.max(sp0 + 0.05, Number(tr.endPct) || 0.82);
        let state = 'SABİT';
        let curY = Number(p.y != null ? p.y : (p.surface === 'tabletop' ? 0.85 : 0));
        if (pct >= sp0 && pct < ep0) {
          const u = (pct - sp0) / (ep0 - sp0);
          if (tr.type === 'drop_to_floor' || tr.type === 'tilt_fall') {
            const fromY = (Array.isArray(tr.fromPos) ? Number(tr.fromPos[1]) : (curY > 0.1 ? curY : 0.92));
            curY = Math.max(0, fromY * (1 - u * u));
            state = u > 0.82 ? 'ÇARPMA_ZIPLAMA' : 'DÜŞÜYOR';
          } else {
            state = `HAREKETLİ(${tr.type} %${Math.round(u * 100)})`;
          }
        } else if (pct >= ep0) {
          curY = (tr.type === 'drop_to_floor' || tr.type === 'tilt_fall') ? 0 : (Array.isArray(tr.toPos) ? Number(tr.toPos[1]) : curY);
          state = (tr.type === 'drop_to_floor' || tr.type === 'tilt_fall') ? 'YERDE_DURDU' : 'TAMAMLANDI';
        }
        lines.push(`- Obje \`${p.id}\`: durum=\`${state}\` · y=${curY.toFixed(2)}m · (${tr.type})`);
      }
      lines.push(``);
    }
  }

  const markdown = lines.join('\n');
  return {
    markdown,
    lineCount: lines.length,
    json: {
      topic,
      fact,
      era: sp.era || 'modern_everyday',
      isHistorical: Boolean(sp.isHistorical),
      totalFrames,
      fps: effFps,
      totalDurationSec: Number(totalDurSec.toFixed(2)),
      cast,
      scenes
    }
  };
}

function buildFallbackVisualScreenplay({ topic = '', scenes = [] }) {
  const fullText = `${topic} ${scenes.map((s) => (s && (s.narration || s.text)) || '').join(' ')}`;
  const isLake = /(?:^|[\s.,!?'"()\-])(göl|lake|aksehir|akşehir|yoğurt|yogurt|maya|hoca|hodja)(?:$|[\s.,!?'"()\-])/i.test(fullText)
    && !/(uçak|ucak|kabin|airplane|cabin)/i.test(fullText);
  const isPlane = /(uçak|ucak|kabin|pilot|airplane|cabin|temel|dursun)/i.test(fullText);

  const cast = isLake
    ? {
        HODJA: normalizeCastMember('HODJA', { skinColor: '#F3CFB6', outfit: 'scholar_robe', topColor: '#1E3A5F', accentColor: '#10B981', headwear: 'turban', headwearColor: '#F8FAFC', facialHair: 'full_beard', hairColor: '#E5E7EB', ageRole: 'elder', build: 'stout', heightScale: 1.0, shoulderWidth: 1.06 }, 0),
        VILLAGER_1: normalizeCastMember('VILLAGER_1', { skinColor: '#E2B896', outfit: 'vest', topColor: '#B45309', headwear: 'cap', facialHair: 'mustache', build: 'regular', heightScale: 1.02 }, 1),
        VILLAGER_2: normalizeCastMember('VILLAGER_2', { skinColor: '#D1A17A', outfit: 'dress', topColor: '#BE123C', headwear: 'headscarf', headwearColor: '#9F1239', facialHair: 'none', build: 'regular', heightScale: 0.96 }, 2)
      }
    : isPlane
      ? {
          TEMEL: normalizeCastMember('TEMEL', { skinColor: '#F3CFB6', outfit: 'jacket', topColor: '#E74C3C', headwear: 'none', facialHair: 'stubble', build: 'stout', heightScale: 0.98, shoulderWidth: 1.06 }, 0),
          DURSUN: normalizeCastMember('DURSUN', { skinColor: '#E8C39E', outfit: 'suit', topColor: '#1E3A8A', headwear: 'none', facialHair: 'clean_shaven', build: 'slim', heightScale: 1.04 }, 1)
        }
      : {
          HERO: normalizeCastMember('HERO', { skinColor: '#F3CFB6', outfit: 'jacket', topColor: '#2563EB', headwear: 'none', facialHair: 'none', build: 'regular' }, 0),
          FRIEND: normalizeCastMember('FRIEND', { skinColor: '#E2B896', outfit: 'hoodie', topColor: '#EA580C', headwear: 'none', facialHair: 'none', build: 'regular' }, 1)
        };

  const outScenes = scenes.map((sc, idx) => {
    const txt = String((sc && (sc.narration || sc.text)) || '');
    const low = txt.toLowerCase();
    if (isLake) {
      const hasPour = /(dök|boşalt|karıştır|maya|pour|stir)/i.test(low);
      const quoteMatch = txt.match(/["'“”]([^"'“”]{5,80})["'“”]/);
      const hasQuestion = /(tutar mı|ne yapıyorsun|hocam)/i.test(low);
      return {
        sceneIndex: idx,
        setting: 'lake_shore',
        weather: 'sunny',
        mood: 'bright_day',
        setDressing: [],
        environmentSpec: {
          timeOfDay: 'morning',
          weather: 'sunny',
          windStrength: 0.18,
          skyColor: '#7DD3FC',
          lightingNotesTr: 'Parlak sabah güneşi soldan 45° vurur, göl yüzeyinde beyaz yansımalar oluşturur.',
          architectureNotesTr: 'Önde kumlu göl kıyısı, arkada mavi göl ve uzakta yeşil tepeler ile ağaçlık köy sınırı.',
          farHorizon: [{ id: 'tree_pine', labelTr: 'Çam Ağacı Korusu' }, { id: 'village_windmill', labelTr: 'Köy Yel Değirmeni' }],
          midground: [{ id: 'lake_canoe', labelTr: 'Kıyı Kayığı' }],
          foregroundDetails: [{ id: 'clay_yogurt_bowl', labelTr: 'Toprak Yoğurt Kâsesi' }]
        },
        camera: { shot: hasPour ? 'three_quarter_action' : 'side_two_shot', motion: idx % 2 === 0 ? 'orbit_left' : 'push_in', focusActor: 'HODJA' },
        actors: [
          {
            castId: 'HODJA', slot: 'center_mid', bodyTarget: hasPour ? 'lake' : 'VILLAGER_1', lookTarget: hasPour ? 'lake' : 'VILLAGER_1',
            pose: hasPour ? 'crouch' : 'explain', leftHandItem: 'yogurt_bowl', rightHandItem: 'ladle',
            leftArmPose: 'hold_bowl_front', rightArmPose: hasPour ? 'scoop_and_pour' : 'stir_circle',
            expression: 'happy', torsoLean: hasPour ? 0.16 : 0.04, blinkAtPct: [0.32, 0.78], wink: 'none', dialogueQuote: ''
          },
          {
            castId: 'VILLAGER_1', slot: 'left_mid', bodyTarget: 'HODJA', lookTarget: 'HODJA',
            pose: 'explain', leftHandItem: 'none', rightHandItem: 'none',
            leftArmPose: hasQuestion ? 'arm_on_neighbor_outward' : 'point_target', rightArmPose: 'relaxed_down',
            expression: 'happy', torsoLean: 0.08, blinkAtPct: [0.24, 0.68], wink: hasQuestion ? 'right' : 'none', dialogueQuote: ''
          },
          {
            castId: 'VILLAGER_2', slot: 'right_mid', bodyTarget: 'HODJA', lookTarget: 'HODJA',
            pose: hasQuestion ? 'shrug_confused' : 'explain', leftHandItem: 'none', rightHandItem: 'none',
            leftArmPose: 'relaxed_down', rightArmPose: hasQuestion ? 'point_target' : 'wave',
            expression: hasQuestion ? 'curious' : 'happy', torsoLean: 0.06, blinkAtPct: [0.40, 0.84], wink: 'none',
            dialogueQuote: quoteMatch ? quoteMatch[1] : (hasQuestion ? txt.slice(0, 60) : '')
          }
        ],
        interactions: [
          ...(hasPour ? [{ type: 'pour_into', actor: 'HODJA', target: 'lake', sourceHand: 'left', toolHand: 'right', liquidColor: '#FFFDF7', startPct: 0, endPct: 1 }] : []),
          ...(hasQuestion ? [{ type: 'arm_on_shoulder', actor: 'VILLAGER_1', target: 'HODJA', hand: 'left', startPct: 0, endPct: 1 }] : [])
        ],
        props: [{ id: 'clay_yogurt_bowl', slot: 'prop_front_center', surface: 'ground', scale: 1.15, fillLevel: 1.0, showSpoon: true }],
        summaryTr: hasPour
          ? 'Hoca göle dönük hafifçe öne eğilip sol elinde yoğurt kâsesi tutar, sağ elindeki kaşıkla göle beyaz yoğurt döker; köylüler merakla ve gülerek izler.'
          : 'Köylüler Hoca\'ya dönük şaşkın, göz kırpan ve gülen tepkiler verir.'
      };
    }

    if (isPlane) {
      const isLaughEnd = /(gül|kahkaha|laugh|alnına|facepalm)/i.test(low);
      const hasTea = /(çay|cay|tea|bardak|glass|drop|düş)/i.test(low);
      return {
        sceneIndex: idx,
        setting: 'airplane_cabin_3d',
        weather: 'sunny',
        mood: isLaughEnd ? 'bright_day' : 'calm',
        setDressing: [],
        environmentSpec: {
          timeOfDay: 'day',
          weather: 'sunny',
          windStrength: 0,
          skyColor: '#BAE6FD',
          lightingNotesTr: 'Uçak tavan okuma ışıkları ve oval pencerelerden giren parlak bulut ışığı.',
          architectureNotesTr: 'Koridor halısı, yan koltuk sıraları, baş üstü dolaplar ve her oturan yolcunun tam altında mavi uçak koltuğu.',
          farHorizon: [],
          midground: [],
          foregroundDetails: hasTea ? [{ id: 'tulip_tea_glass', labelTr: 'İnce Belli Çay Bardağı' }] : []
        },
        camera: { shot: idx % 2 === 0 ? 'medium_two' : 'three_quarter_action', motion: idx % 2 === 0 ? 'push_in' : 'orbit_left', focusActor: 'TEMEL' },
        actors: [
          {
            castId: 'TEMEL', slot: 'left_mid', bodyTarget: 'DURSUN', lookTarget: 'DURSUN',
            pose: isLaughEnd ? 'laugh_sit' : 'sit',
            leftHandItem: 'none', rightHandItem: hasTea ? 'tulip_tea_glass' : 'none',
            leftArmPose: isLaughEnd ? 'facepalm' : 'relaxed_down', rightArmPose: hasTea ? 'drink_sip' : 'point_target',
            expression: isLaughEnd ? 'happy' : 'curious', torsoLean: 0.12, blinkAtPct: [0.30, 0.72], wink: idx % 3 === 1 ? 'right' : 'none', dialogueQuote: ''
          },
          {
            castId: 'DURSUN', slot: 'right_mid', bodyTarget: 'TEMEL', lookTarget: 'TEMEL',
            pose: isLaughEnd ? 'laugh_sit' : 'lean_forward_sit',
            leftHandItem: 'none', rightHandItem: 'none',
            leftArmPose: 'relaxed_down', rightArmPose: isLaughEnd ? 'raise_high' : 'rest_on_hip',
            expression: isLaughEnd ? 'happy' : 'shocked', torsoLean: isLaughEnd ? 0.08 : 0.18, blinkAtPct: [0.42, 0.84], wink: 'none', dialogueQuote: ''
          }
        ],
        interactions: [],
        props: hasTea
          ? [{
              id: 'tulip_tea_glass', labelTr: 'İnce Belli Çay Bardağı', visualDesignHint: 'Cam ince belli Türk çay bardağı, kırmızı çay ve beyaz porselen altlık',
              surface: 'tabletop', x: 0, y: 0.88, z: 0.35, scale: 0.9,
              trajectory: { type: 'drop_to_floor', startPct: 0.45, endPct: 0.85, bounce: true, liquidSplashColor: '#991B1B', noteTr: 'Bardak sarsıntıyla masadan kayıp yere düşer.' }
            }]
          : [],
        summaryTr: 'Temel ve Dursun uçak koltuklarına tam oturmuş halde birbirlerine dönük konuşur, eğilir ve göz kırpar.'
      };
    }

    return {
      sceneIndex: idx,
      setting: 'cozy_living_room_3d',
      weather: 'sunny',
      mood: 'bright_day',
      setDressing: ['bookshelf_study_wall'],
      environmentSpec: normalizeEnvironmentSpec(null, 'cozy_living_room_3d', 'sunny', 'bright_day'),
      camera: { shot: 'three_quarter_action', motion: 'push_in', focusActor: 'HERO' },
      actors: [
        { castId: 'HERO', slot: 'left_mid', bodyTarget: 'FRIEND', lookTarget: 'FRIEND', pose: 'explain', leftHandItem: 'none', rightHandItem: 'none', leftArmPose: 'relaxed_down', rightArmPose: 'point_target', expression: 'curious', torsoLean: 0.10, blinkAtPct: [0.28, 0.72], wink: 'none', dialogueQuote: '' },
        { castId: 'FRIEND', slot: 'right_mid', bodyTarget: 'HERO', lookTarget: 'HERO', pose: 'explain', leftHandItem: 'none', rightHandItem: 'none', leftArmPose: 'relaxed_down', rightArmPose: 'wave', expression: 'happy', torsoLean: 0.06, blinkAtPct: [0.44, 0.84], wink: 'none', dialogueQuote: '' }
      ],
      interactions: [],
      props: [],
      summaryTr: 'İki karakter birbirine dönük canlı el kol hareketleri, öne eğilme ve göz kırpma ile sahneyi canlandırır.'
    };
  });

  return normalizeScreenplayObject({
    era: isLake ? '13th_century_anatolia' : 'modern_everyday',
    isHistorical: isLake,
    musicMood: isLake || isPlane ? 'comedy_playful' : 'mystery_history',
    cast,
    scenes: outScenes
  }, scenes, topic);
}

async function generateCinematicVisualScreenplay({
  topic = '',
  fact = '',
  scenes = [],
  nicheId = 'epoch',
  lang = 'en',
  localLlm = null,
  fetchImpl = fetch
} = {}) {
  const safeScenes = Array.isArray(scenes) ? scenes : [];
  if (!safeScenes.length) {
    return { screenplay: buildFallbackVisualScreenplay({ topic, scenes: [] }), readableLines: [], source: 'empty' };
  }
  const isTr = String(lang || 'en').toLowerCase() === 'tr';
  const isHistorical = /(nasreddin|hoca|hodja|ottoman|osmanlı|medieval|viking|roman|ancient|13th|century|fıkra)/i.test(
    `${topic} ${fact} ${safeScenes.map((s) => (s && (s.narration || s.text)) || '').join(' ')}`
  );
  let glbIdsText = '';
  try {
    const glbs = glbRegistry.listGlbAssets();
    glbIdsText = glbs.length ? glbs.map((g) => g.id).join(', ') : 'none';
  } catch {
    glbIdsText = 'none';
  }

  // Split into <= 4 scenes per chunk so every call stays well below Groq's 8,000 TPM limit!
  const chunkSize = 4;
  let mergedCast = {};
  let mergedEra = isHistorical ? 'historical_folk' : 'modern_everyday';
  let mergedHist = isHistorical;
  let mergedMood = 'comedy_playful';
  const mergedScenes = [];
  let lastSource = '';

  for (let start = 0; start < safeScenes.length; start += chunkSize) {
    const slice = safeScenes.slice(start, start + chunkSize);
    const isFirst = start === 0;
    const lockedCastIds = Object.keys(mergedCast);

    const prompt = [
      `You are the HEAD 3D CINEMATOGRAPHER & CHOREOGRAPHER writing Stage 1 of an UNRESTRICTED 3D VISUAL SCREENPLAY.`,
      `TOPIC: "${topic}"${fact ? ` | FACT: "${fact}"` : ''} | NICHE: ${nicheId} | LANG: ${isTr ? 'TURKISH' : 'ENGLISH'} | HISTORICAL: ${isHistorical ? 'YES' : 'NO'}`,
      `CHUNK: scenes ${start}..${start + slice.length - 1} of ${safeScenes.length}`,
      isFirst ? '' : `LOCKED CAST IDs (USE EXACT IDs!): ${lockedCastIds.join(', ')}`,
      ``,
      `ZERO OBJECT RESTRICTION (CRITICAL!):`,
      `- You MAY invent ANY new prop ID, handheld item ID, wall painting/object, background structure, or character customAccessory (e.g. "tulip_tea_glass", "framed_wall_painting", "captain_epaulettes", "airplane_passenger_seat"). Stage 2 Asset Forge will sculpt EVERY missing 3D object automatically!`,
      `- INSTALLED CC0 .GLB IDs (prefer reusing when appropriate): ${glbIdsText}`,
      ``,
      `CINEMA, MICRO-ACTING & PHYSICS RULES:`,
      `1. Characters do NOT need to face the camera! Aim bodyTarget at real targets ("lake", "table", "window", castId, or "camera") and aim lookTarget independently.`,
      `2. Specify torsoLean (-0.25..0.42), blinkAtPct ([0.28, 0.74]), wink ("none|left|right"), winkAtPct ([0.5, 0.7]), eyebrowLift (-0.3..0.35), and 2-3 actionBeats[] per character!`,
      `3. For sitting characters use "sit", "laugh_sit", or "lean_forward_sit" AND include a seat prop (e.g. "chair_wood" or "airplane_passenger_seat"). Keep ALL beats seated when seated!`,
      `4. For falling/dropping/sliding objects add trajectory: { "type": "drop_to_floor|tilt_fall|slide|arc_throw|swing_open", "startPct": 0.45, "endPct": 0.85, "bounce": true, "liquidSplashColor": "#991B1B", "noteTr": "..." }.`,
      `5. Fill environmentSpec: { timeOfDay, weather, windStrength, skyColor, lightingNotesTr, architectureNotesTr, farHorizon: [...], midground: [...], foregroundDetails: [...] }.`,
      `6. Add cast contour details: heightScale, headScale, shoulderWidth, contourNotesTr, customAccessory ({ id, mountPoint: "head|chest|shoulder", visualDesignHint }).`,
      `7. VALID SETTINGS: lake_shore, village_path_exterior_3d, cottage_fireplace_3d, historic_workshop_3d, ancient_arena_3d, great_wall_mountains_3d, forest_meadow_3d, dining_room_3d, cozy_living_room_3d, cafe_interior_3d, bedroom_night_3d, hospital_room_3d, science_lab_3d, brain_neural_tunnel_3d, space_cosmos_3d, ocean_abyss_3d, airplane_cabin_3d, factory_floor_3d, luxury_mansion_3d, football_stadium_3d, bank_vault_3d, museum_gallery_3d, stormy_skyline_3d, city_street_park_3d, apartment_curb_3d, balcony_facade_3d, rooftop_hero_3d, modern_studio_3d`,
      `8. VALID ARM POSES: ${VALID_ARM_POSES.join(', ')}`,
      `9. Write summaryTr in vivid natural TURKISH describing exact hands, gaze, leans, blinks, falling objects, and speech.`,
      ``,
      `SCENES (${slice.length}):`,
      ...slice.map((s, i) => `  ${start + i}: "${String((s && (s.narration || s.text)) || '').trim()}"`),
      ``,
      `Return STRICT JSON ONLY:`,
      isFirst
        ? `{ "era": "...", "isHistorical": ${isHistorical}, "musicMood": "comedy_playful", "cast": { "HERO": { "skinColor": "#F3CFB6", "outfit": "jacket", "topColor": "#2563EB", "headwear": "none", "facialHair": "none", "build": "regular", "heightScale": 1.0, "contourNotesTr": "..." } }, "scenes": [ { "sceneIndex": ${start}, "setting": "...", "weather": "sunny", "mood": "bright_day", "environmentSpec": { "timeOfDay": "day", "farHorizon": [], "midground": [], "foregroundDetails": [] }, "camera": { "shot": "three_quarter_action", "motion": "push_in", "focusActor": "HERO" }, "actors": [ { "castId": "HERO", "slot": "center_mid", "bodyTarget": "camera", "lookTarget": "camera", "pose": "explain", "torsoLean": 0.1, "blinkAtPct": [0.3, 0.75], "wink": "none", "leftHandItem": "none", "rightHandItem": "none", "leftArmPose": "relaxed_down", "rightArmPose": "point_target", "expression": "curious", "dialogueQuote": "", "actionBeats": [] } ], "interactions": [], "props": [], "summaryTr": "..." } ] }`
        : `{ "scenes": [ { "sceneIndex": ${start}, "setting": "...", "weather": "sunny", "mood": "bright_day", "environmentSpec": { "timeOfDay": "day", "farHorizon": [], "midground": [], "foregroundDetails": [] }, "camera": { "shot": "medium_two", "motion": "orbit_left", "focusActor": "${lockedCastIds[0] || 'HERO'}" }, "actors": [], "interactions": [], "props": [], "summaryTr": "..." } ] }`
    ].filter(Boolean).join('\n');

    try {
      const res = await aiProviderRouter.callAiJson({
        prompt,
        maxOutputTokens: 2800,
        temperature: 0.35,
        timeoutMs: 90000,
        localLlm,
        fetchImpl
      });
      lastSource = `${res.provider}/${res.model}`;
      const d = (res.data && typeof res.data === 'object') ? res.data : {};
      if (isFirst) {
        if (d.era) mergedEra = String(d.era);
        if (d.isHistorical != null) mergedHist = Boolean(d.isHistorical);
        if (d.musicMood) mergedMood = String(d.musicMood);
        if (d.cast && typeof d.cast === 'object' && Object.keys(d.cast).length) {
          mergedCast = { ...d.cast };
        }
      }
      const chunkScenes = Array.isArray(d.scenes) ? d.scenes : [];
      for (const cs of chunkScenes) {
        if (cs && typeof cs === 'object') mergedScenes.push(cs);
      }
    } catch (err) {
      console.warn(`[screenplay-planner] Chunk ${start}..${start + slice.length - 1} AI fallback: ${String((err && err.message) || err).slice(0, 120)}`);
      const fb = buildFallbackVisualScreenplay({ topic, scenes: slice });
      if (isFirst && !Object.keys(mergedCast).length) {
        mergedCast = fb.cast;
        mergedEra = fb.era;
        mergedHist = fb.isHistorical;
        mergedMood = fb.musicMood;
      }
      for (let j = 0; j < fb.scenes.length; j++) {
        mergedScenes.push({ ...fb.scenes[j], sceneIndex: start + j });
      }
    }
  }

  const screenplay = normalizeScreenplayObject({
    era: mergedEra,
    isHistorical: mergedHist,
    musicMood: mergedMood,
    cast: mergedCast,
    scenes: mergedScenes
  }, safeScenes, topic);

  return {
    screenplay,
    readableLines: formatVisualScreenplayReadable(screenplay),
    source: lastSource || 'fallback_deterministic'
  };
}

async function repairFaultyScenesInScreenplay({
  topic = '',
  era = 'modern_everyday',
  isHistorical = false,
  cast = {},
  primarySetting = '',
  installedGlbIds = [],
  scenes = [],
  failedFeedback = [],
  lang = 'en',
  localLlm = null,
  fetchImpl = fetch
} = {}) {
  const feedback = (Array.isArray(failedFeedback) ? failedFeedback : []).filter((f) => f && Number.isFinite(Number(f.sceneIndex)));
  if (!feedback.length) return { ok: false, repairedScenes: [], source: '' };
  const isTr = String(lang || 'en').toLowerCase() === 'tr';
  const castDesc = Object.entries(cast || {}).map(([id, spec]) => `${id}(${spec && spec.outfit || 'vest'}, ${spec && spec.headwear || 'none'})`).join(', ');
  let glbList = Array.isArray(installedGlbIds) && installedGlbIds.length ? installedGlbIds : [];
  if (!glbList.length) {
    try { glbList = glbRegistry.listGlbAssets().map((g) => g.id); } catch { glbList = []; }
  }

  // Process at most 2 failing scenes per AI call (< 3,400 tokens << 8,000 Groq TPM)
  // so EACH failing scene gets a dedicated surgical visual screenplay rewrite without touching other scenes!
  const chunkSize = 2;
  const repairedScenes = [];
  let lastSource = '';

  for (let start = 0; start < feedback.length; start += chunkSize) {
    const slice = feedback.slice(start, start + chunkSize);
    const wanted = new Set(slice.map((f) => Number(f.sceneIndex)));
    const sceneLines = slice.map((f) => {
      const idx = Number(f.sceneIndex);
      const cur = f.currentScene ? JSON.stringify(f.currentScene).slice(0, 700) : '{}';
      const defs = Array.isArray(f.defects) && f.defects.length ? f.defects.join('; ') : (f.motionNotes || 'Improve visual clarity, motion, and framing');
      return `SCENE ${idx} (score=${Number(f.score) || 0}/10)\n  NARRATION: "${String(f.narration || '').trim()}"\n  DEFECTS TO FIX: ${defs}\n  CURRENT JSON: ${cur}`;
    }).join('\n\n');

    const prompt = [
      `You are the HEAD 3D FILM DIRECTOR rewriting ONLY the faulty scene(s) listed below.`,
      `Other scenes are LOCKED and must NOT be modified or returned.`,
      `TOPIC: "${topic}" | ERA: ${era} | HISTORICAL: ${isHistorical ? 'YES' : 'NO'} | LANG: ${isTr ? 'TURKISH' : 'ENGLISH'}`,
      primarySetting ? `CANONICAL STORY SETTING: "${primarySetting}"` : '',
      `LOCKED CAST IDs (use EXACT IDs): ${castDesc || 'HERO'}`,
      glbList.length ? `INSTALLED CC0 .GLB IDs: ${glbList.join(', ')}` : '',
      ``,
      `SURGICAL REWRITE RULES:`,
      `1. Rewrite the visual screenplay specifically to eliminate EVERY defect listed below (setting, actors, poses, torsoLean, blinkAtPct, wink, dual hands, interactions[], camera, props, setDressing, summaryTr).`,
      primarySetting ? `2. SETTING COHERENCE: If defects report wrong decor/studio/stage (e.g. stüdyo instead of uçak/göl/ev), switch "setting" to "${primarySetting}" immediately!` : `2. Match "setting" faithfully to the narration and topic.`,
      `3. Remove any occluding/cluttering floor props or stage spotlights mentioned in defects. Inside "airplane_cabin_3d", ALWAYS set "setDressing": [] and NEVER add loose "airplane_passenger_seat" props in props[] (the engine locks 1 real seat beneath every seated actor automatically!).`,
      `4. NEVER use "profile_left" or "profile_right" — always aim bodyTarget at a REAL target ("lake", "table", "window", "camera", or another castId).`,
      `5. If an actor is seated ("sit|laugh_sit|lean_forward_sit"), keep ALL actionBeats seated.`,
      `6. Give characters vivid 2-beat progression (actionBeats[0..1]), matching expressions, and real 3/4 cinematic cameras (${VALID_CAM_SHOTS.join('|')}) with motion (${VALID_CAM_MOTIONS.join('|')}).`,
      `7. VALID ARM POSES: ${VALID_ARM_POSES.join(', ')}`,
      `8. VALID INTERACTIONS: ${VALID_INTERACTIONS.join(', ')}`,
      `9. Return ONLY scenes with sceneIndex in [${[...wanted].join(', ')}].`,
      ``,
      sceneLines,
      ``,
      `Return STRICT JSON ONLY:`,
      `{ "scenes": [ { "sceneIndex": ${Number(slice[0].sceneIndex)}, "setting": "${primarySetting || 'modern_studio_3d'}", "weather": "sunny", "mood": "bright_day", "setDressing": [], "camera": { "shot": "three_quarter_action", "motion": "orbit_left", "focusActor": "" }, "actors": [], "interactions": [], "props": [], "summaryTr": "..." } ] }`
    ].filter(Boolean).join('\n');

    try {
      const res = await aiProviderRouter.callAiJson({
        prompt,
        maxOutputTokens: 2000,
        temperature: 0.25,
        timeoutMs: 75000,
        localLlm,
        fetchImpl
      });
      lastSource = `${res.provider}/${res.model}`;
      const rawOut = Array.isArray(res.data && res.data.scenes) ? res.data.scenes : [];
      const filteredRaw = rawOut.filter((sc) => sc && wanted.has(Number(sc.sceneIndex)));
      if (filteredRaw.length) {
        const norm = normalizeScreenplayObject({ era, isHistorical, cast, scenes: filteredRaw }, [], topic);
        for (const nsc of norm.scenes) {
          if (wanted.has(Number(nsc.sceneIndex)) && Array.isArray(nsc.actors) && nsc.actors.length > 0) {
            repairedScenes.push(nsc);
          }
        }
      }
    } catch (err) {
      console.warn(`[screenplay-planner] repairFaultyScenesInScreenplay chunk [${[...wanted].join(',')}] atlandı: ${String((err && err.message) || err).slice(0, 140)}`);
    }
  }

  return {
    ok: repairedScenes.length > 0,
    repairedScenes,
    source: lastSource
  };
}

module.exports = {
  VALID_CAM_SHOTS,
  VALID_CAM_MOTIONS,
  VALID_ARM_POSES,
  VALID_INTERACTIONS,
  VALID_HAND_ITEMS,
  normalizeScreenplayObject,
  formatSceneContractForQa,
  formatVisualScreenplayReadable,
  compileMasterVisualScreenplayDocument,
  buildFallbackVisualScreenplay,
  generateCinematicVisualScreenplay,
  repairFaultyScenesInScreenplay
};
