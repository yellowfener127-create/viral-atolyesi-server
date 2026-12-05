'use strict';

/**
 * Yapay Zekâ Görsel Sanat Yönetmeni & Dinamik Atmosfer / Sahne Kurgusu Modülü (Art Director).
 *
 * Senaryo metninden ayrı bir aşamada çalışır:
 * - Her videoyu tek tip açık/kâğıt zemin ve sabit vurgu rengine hapsetmek yerine,
 *   konunun türüne, duygusuna ve anlatılan olaya göre dinamik renk paleti, arka plan
 *   atmosferi/dokusu (karanlık/neon, koyu sinematik, sıcak editöryal, canlı pop,
 *   derin bilim/okyanus veya ferah açık stüdyo) seçer.
 * - Her sahne için katmanlı kurgu tipini (immersive_hero, split_showcase,
 *   floating_editorial, spotlight_focus), kamera/katman hareketini, ana + yardımcı
 *   görsel motifleri ve kısa vurgu rozetini (callout_badge) belirler.
 * - WCAG kontrast korumasıyla metin okunabilirliğini garanti altına alır.
 * - Gemini anahtarı yoksa veya hata/kota oluşursa konuya duyarlı yerel kural motoruyla
 *   çökmeden zengin palet ve sahne kurgusu üretir.
 */

const fs = require('fs');
const path = require('path');

const THEME_PRESETS = Object.freeze({
  dark_neon: Object.freeze({
    id: 'dark_neon',
    label: 'Karanlık Neon & Bilişsel',
    is_dark: true,
    bg_primary: '#070B1A',
    bg_secondary: '#121B3A',
    bg_texture: 'aurora_glow',
    surface_bg: 'rgba(15, 23, 42, 0.72)',
    surface_border: 'rgba(56, 189, 248, 0.45)',
    accent_primary: '#38BDF8',
    accent_secondary: '#A855F7',
    text_primary: '#F8FAFC',
    text_muted: '#CBD5E1',
    highlight_bg: '#FACC15',
    highlight_text: '#0F172A',
    subtitle_scrim: 'rgba(2, 6, 23, 0.48)'
  }),
  cinematic_noir: Object.freeze({
    id: 'cinematic_noir',
    label: 'Koyu Sinematik & Gizem',
    is_dark: true,
    bg_primary: '#0C0E14',
    bg_secondary: '#1C1B24',
    bg_texture: 'cinematic_spotlight',
    surface_bg: 'rgba(24, 24, 34, 0.76)',
    surface_border: 'rgba(245, 158, 11, 0.48)',
    accent_primary: '#F59E0B',
    accent_secondary: '#EF4444',
    text_primary: '#FAF7F0',
    text_muted: '#D6D3D1',
    highlight_bg: '#F59E0B',
    highlight_text: '#0F172A',
    subtitle_scrim: 'rgba(0, 0, 0, 0.52)'
  }),
  warm_editorial: Object.freeze({
    id: 'warm_editorial',
    label: 'Sıcak Editöryal & Doğa',
    is_dark: true,
    bg_primary: '#1E140E',
    bg_secondary: '#362216',
    bg_texture: 'editorial_waves',
    surface_bg: 'rgba(46, 29, 19, 0.74)',
    surface_border: 'rgba(251, 191, 36, 0.46)',
    accent_primary: '#FBBF24',
    accent_secondary: '#34D399',
    text_primary: '#FFFBEB',
    text_muted: '#FDE68A',
    highlight_bg: '#FBBF24',
    highlight_text: '#1C1917',
    subtitle_scrim: 'rgba(18, 10, 6, 0.50)'
  }),
  vibrant_pop: Object.freeze({
    id: 'vibrant_pop',
    label: 'Canlı Kontrast & Karşılaştırma',
    is_dark: true,
    bg_primary: '#10142E',
    bg_secondary: '#24184E',
    bg_texture: 'radial_rays',
    surface_bg: 'rgba(24, 28, 64, 0.72)',
    surface_border: 'rgba(251, 113, 133, 0.48)',
    accent_primary: '#FB7185',
    accent_secondary: '#2DD4BF',
    text_primary: '#FFFFFF',
    text_muted: '#E2E8F0',
    highlight_bg: '#FDE047',
    highlight_text: '#0F172A',
    subtitle_scrim: 'rgba(8, 10, 28, 0.48)'
  }),
  deep_ocean_science: Object.freeze({
    id: 'deep_ocean_science',
    label: 'Derin Bilim & Biyoloji',
    is_dark: true,
    bg_primary: '#041424',
    bg_secondary: '#0B2D48',
    bg_texture: 'tech_grid',
    surface_bg: 'rgba(7, 32, 54, 0.74)',
    surface_border: 'rgba(34, 211, 238, 0.45)',
    accent_primary: '#22D3EE',
    accent_secondary: '#34D399',
    text_primary: '#F0F9FF',
    text_muted: '#BAE6FD',
    highlight_bg: '#FDE047',
    highlight_text: '#082F49',
    subtitle_scrim: 'rgba(2, 14, 28, 0.50)'
  }),
  clean_studio_light: Object.freeze({
    id: 'clean_studio_light',
    label: 'Ferah Aydınlık Stüdyo',
    is_dark: false,
    bg_primary: '#ECFDF5',
    bg_secondary: '#E0F2FE',
    bg_texture: 'floating_bokeh',
    surface_bg: 'rgba(255, 255, 255, 0.88)',
    surface_border: 'rgba(16, 185, 129, 0.42)',
    accent_primary: '#059669',
    accent_secondary: '#2563EB',
    text_primary: '#0F172A',
    text_muted: '#334155',
    highlight_bg: '#FACC15',
    highlight_text: '#0F172A',
    subtitle_scrim: 'rgba(15, 23, 42, 0.10)'
  })
});

const BG_TEXTURES = Object.freeze([
  'aurora_glow',
  'tech_grid',
  'cinematic_spotlight',
  'editorial_waves',
  'radial_rays',
  'floating_bokeh'
]);

const STAGE_LAYOUTS = Object.freeze([
  'immersive_hero',
  'split_showcase',
  'floating_editorial',
  'spotlight_focus'
]);

const COMPOSITION_MODES = Object.freeze([
  'hero_center_open',
  'kinetic_type_lead',
  'split_versus',
  'editorial_offset',
  'focus_callout'
]);

const ACTION_TAG_KINDS = Object.freeze([
  'status',
  'warning',
  'result',
  'direction'
]);

const CAMERA_MOTIONS = Object.freeze([
  'slow_push_in',
  'gentle_drift_left',
  'gentle_drift_right',
  'parallax_depth',
  'pulse_zoom'
]);

const ART_DIRECTION_SCHEMA = Object.freeze({
  type: 'OBJECT',
  properties: {
    theme_preset: { type: 'STRING' },
    atmosphere_rationale: { type: 'STRING' },
    palette: {
      type: 'OBJECT',
      properties: {
        is_dark: { type: 'BOOLEAN' },
        bg_primary: { type: 'STRING' },
        bg_secondary: { type: 'STRING' },
        bg_texture: { type: 'STRING' },
        accent_primary: { type: 'STRING' },
        accent_secondary: { type: 'STRING' },
        highlight_bg: { type: 'STRING' }
      },
      required: ['is_dark', 'bg_primary', 'bg_secondary', 'accent_primary', 'accent_secondary']
    },
    scenes: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          index: { type: 'INTEGER' },
          stage_layout: { type: 'STRING' },
          composition_mode: { type: 'STRING' },
          camera_motion: { type: 'STRING' },
          scene_accent: { type: 'STRING' },
          scene_bg_tint: { type: 'STRING' },
          hero_motif: { type: 'STRING' },
          support_motif: { type: 'STRING' },
          callout_badge: { type: 'STRING' },
          action_tags: {
            type: 'ARRAY',
            items: {
              type: 'OBJECT',
              properties: {
                text: { type: 'STRING' },
                kind: { type: 'STRING' }
              },
              required: ['text', 'kind']
            }
          },
          visual_focus_note: { type: 'STRING' }
        },
        required: ['index', 'stage_layout', 'camera_motion', 'hero_motif']
      }
    }
  },
  required: ['theme_preset', 'palette', 'scenes']
});

function isValidHex(hex) {
  return /^#[0-9a-fA-F]{6}$/.test(String(hex || '').trim());
}

function hexToRgb(hex, fallback) {
  const clean = String(hex || '').trim();
  if (!isValidHex(clean)) return fallback || [15, 23, 42];
  return [
    parseInt(clean.slice(1, 3), 16),
    parseInt(clean.slice(3, 5), 16),
    parseInt(clean.slice(5, 7), 16)
  ];
}

function relativeLuminance(rgb) {
  const lin = rgb.map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
}

function contrastRatio(hexA, hexB) {
  const l1 = relativeLuminance(hexToRgb(hexA, [255, 255, 255]));
  const l2 = relativeLuminance(hexToRgb(hexB, [15, 23, 42]));
  const bright = Math.max(l1, l2);
  const dark = Math.min(l1, l2);
  return (bright + 0.05) / (dark + 0.05);
}

/**
 * Seçilen renk paletinin koyu/açık tüm temalarda yüksek okunabilirlik (WCAG kontrast)
 * sağlamasını garanti eder; karanlık üstüne karanlık veya açık üstüne açık yazı oluşmaz.
 */
function ensureReadablePalette(rawPalette, presetId) {
  const preset = THEME_PRESETS[presetId] || THEME_PRESETS.dark_neon;
  const raw = rawPalette && typeof rawPalette === 'object' ? rawPalette : {};

  const bgPrimary = isValidHex(raw.bg_primary) ? raw.bg_primary : preset.bg_primary;
  const bgSecondary = isValidHex(raw.bg_secondary) ? raw.bg_secondary : preset.bg_secondary;
  const bgLum = (relativeLuminance(hexToRgb(bgPrimary)) + relativeLuminance(hexToRgb(bgSecondary))) * 0.5;
  const isDark = typeof raw.is_dark === 'boolean' ? (bgLum < 0.36 ? true : bgLum > 0.58 ? false : raw.is_dark) : bgLum < 0.42;

  const textPrimary = isDark ? '#F8FAFC' : '#0F172A';
  const textMuted = isDark ? '#CBD5E1' : '#334155';
  const accentPrimary = isValidHex(raw.accent_primary) ? raw.accent_primary : preset.accent_primary;
  const accentSecondary = isValidHex(raw.accent_secondary) ? raw.accent_secondary : preset.accent_secondary;
  const highlightBg = isValidHex(raw.highlight_bg) ? raw.highlight_bg : preset.highlight_bg;
  const highlightText = contrastRatio(highlightBg, '#0F172A') >= contrastRatio(highlightBg, '#FFFFFF') ? '#0F172A' : '#FFFFFF';
  const bgTexture = BG_TEXTURES.includes(String(raw.bg_texture || '').trim()) ? String(raw.bg_texture).trim() : preset.bg_texture;

  const acRgb = hexToRgb(accentPrimary, [56, 189, 248]);
  const bgRgb = hexToRgb(bgPrimary, [15, 23, 42]);
  const surfaceBg = isDark
    ? `rgba(${Math.min(255, bgRgb[0] + 14)}, ${Math.min(255, bgRgb[1] + 18)}, ${Math.min(255, bgRgb[2] + 28)}, 0.72)`
    : 'rgba(255, 255, 255, 0.88)';
  const surfaceBorder = `rgba(${acRgb[0]}, ${acRgb[1]}, ${acRgb[2]}, ${isDark ? '0.46' : '0.42'})`;
  const subtitleScrim = isDark ? 'rgba(2, 6, 23, 0.50)' : 'rgba(15, 23, 42, 0.10)';

  return {
    is_dark: isDark,
    bg_primary: bgPrimary,
    bg_secondary: bgSecondary,
    bg_texture: bgTexture,
    surface_bg: surfaceBg,
    surface_border: surfaceBorder,
    accent_primary: accentPrimary,
    accent_secondary: accentSecondary,
    text_primary: textPrimary,
    text_muted: textMuted,
    highlight_bg: highlightBg,
    highlight_text: highlightText,
    subtitle_scrim: subtitleScrim
  };
}

/**
 * Konu + kanal + anlatım içeriğine göre uygun renk/atmosfer önayarını seçer.
 */
function pickPresetForTopic(topicText, channel) {
  const blob = String(topicText || '').toLowerCase();
  const ch = String(channel || 'therapy').toLowerCase();

  if (/\b(heart|pulse|rhythm|music|beat|song|headphone|water|ocean|sleep|dream|blood|cell|biology|body|oxygen|kalp|nabız|ritim|müzik|şarkı|kulaklık|su|okyanus|uyku|rüya|vücut|biyoloji|nefes)\b/i.test(blob)) {
    return 'deep_ocean_science';
  }
  if (/\b(brain|illusion|frequency|memory|focus|attention|psychology|neural|digital|screen|algorithm|ai|tech|space|planet|star|beyin|illüzyon|frekans|hafıza|odak|psikoloji|algı|ekran|yapay zeka|uzay|gezegen)\b/i.test(blob)) {
    return 'dark_neon';
  }
  if (/\b(mystery|secret|disappear|vanish|crime|murder|war|shadow|dark|night|gizem|sır|sırrı|kayıp|karanlık|savaş|gece)\b/i.test(blob)) {
    return 'cinematic_noir';
  }
  if (/\b(honey|bee|hive|coffee|tea|food|bread|spice|wood|egypt|pyramid|craft|habit|origin|bal|arı|petek|kahve|çay|yemek|mısır|köken|eşya|alışkanlık)\b/i.test(blob)) {
    return 'warm_editorial';
  }
  if (/\b(myth|fact|lie|persua|trick|word|language|sales|money|price|traffic|experiment|efsane|gerçek|ikna|kelime|dil|iletişim|para|fiyat|trafik|yanılgı|tuzak)\b/i.test(blob)) {
    return 'vibrant_pop';
  }
  if (/\b(history|ancient|antik|tarih)\b/i.test(blob) || ch === 'epoch') {
    return 'cinematic_noir';
  }
  if (ch === 'chaos') return 'vibrant_pop';
  // Calm mindfulness / wellness topics can use clean studio light; default therapy science gets dark_neon or deep_ocean
  if (/\b(calm|peace|morning light|smile|gratitude|kindness|huzur|gülümse|şükran|sakinlik)\b/i.test(blob)) {
    return 'clean_studio_light';
  }
  return 'dark_neon';
}

function inferCalloutBadge(text, index, total) {
  const s = String(text || '');
  const numMatch = s.match(/\b(\d{1,4}(?:[.,]\d+)?\s*(?:%|x|bpm|yıl|sn|dk|saat|years?|sec|times?|km|miles?))\b/i);
  if (numMatch) return numMatch[1].toUpperCase().slice(0, 14);
  if (/\b(myth|efsane|yanlış|false)\b/i.test(s)) return 'EFSANE vs GERÇEK';
  if (/\b(heart|kalp|nabız|ritim|bpm)\b/i.test(s)) return 'RİTİM SENKRONU';
  if (/\b(brain|beyin|algı|odak|illüzyon)\b/i.test(s)) return 'ALGI FİLTRESİ';
  if (/\b(honey|bal|arı|petek)\b/i.test(s)) return 'DOĞAL KORUMA';
  if (/\b(secret|sır|gizli|hidden)\b/i.test(s)) return 'GİZLİ MEKANİZMA';
  if (index === 0) return 'MERAK KANCASI';
  if (index === total - 1) return 'ANA ÇIKARIM';
  return `ADIM 0${index + 1}`;
}

function inferRichMotifFromText(text) {
  const blob = String(text || '').toLowerCase();
  if (/\b(heart|pulse|rhythm|music|beat|bpm|song|headphone|tempo|kalp|nabız|ritim|müzik|şarkı|kulaklık)\b/i.test(blob)) return 'heart_pulse';
  if (/\b(space|planet|star|universe|moon|sun|orbit|gravity|cosmos|uzay|gezegen|yıldız|evren|yörünge|yerçekimi)\b/i.test(blob)) return 'cosmos_space';
  if (/\b(money|price|economy|profit|cost|invest|value|market|coin|para|fiyat|ekonomi|kazanç|maliyet|yatırım|pazarlama)\b/i.test(blob)) return 'money_growth';
  if (/\b(sleep|dream|night|melatonin|rest|tired|uyku|rüya|gece|dinlen|yorgun)\b/i.test(blob)) return 'sleep_moon';
  if (/\b(car|cars|traffic|vehicle|road|lane|highway|brake|araba|araç|trafik|şerit|fren)\b/i.test(blob)) return 'traffic_scene';
  if (/\b(honeycomb|comb|hive|hexagon|petek|kovan|altıgen)\b/i.test(blob)) return 'honeycomb';
  if (/\b(bee|bees|honey|nectar|jar|arı|bal|nektar|kavanoz)\b/i.test(blob)) return 'bee_honey';
  if (/\b(shield|protect|bacteria|microbe|germ|spoil|acid|defense|barrier|immune|kalkan|koruma|bakteri|mikrop|asit|bozulma|savunma)\b/i.test(blob)) return 'shield_protect';
  if (/\b(compare|comparison|myth|fact|vs|chart|graph|bar|percent|ratio|rank|karşılaştır|efsane|gerçek|grafik|sütun|yüzde|oran)\b/i.test(blob)) return 'comparison_bars';
  if (/\b(process|step|stage|timeline|ancient|egypt|pyramid|tomb|century|history|süreç|adım|aşama|antik|mısır|piramit|tarih|köken)\b/i.test(blob)) return 'process_timeline';
  if (/\b(water|moisture|evaporat|sugar|crystal|drop|liquid|enzyme|chemistry|su|nem|buhar|şeker|damla|enzim|kimya)\b/i.test(blob)) return 'water_molecule';
  if (/\b(eye|see|illusion|frequency|focus|attention|notice|filter|pattern|göz|gör|illüzyon|frekans|odak|dikkat|fark|filtre|algı)\b/i.test(blob)) return 'eye_perception';
  if (/\b(brain|mind|neuron|memory|cognitive|beyin|zihin|nöron|hafıza)\b/i.test(blob)) return 'brain_signal';
  if (/\b(clock|time|timer|second|minute|saat|zaman|saniye)\b/i.test(blob)) return 'clock_anim';
  if (/\b(idea|bulb|lightbulb|spark|insight|ampul|fikir)\b/i.test(blob)) return 'lightbulb';
  if (/\b(word|language|speech|persua|dialogue|quote|bubble|kelime|dil|ikna|iletişim|diyalog|balon)\b/i.test(blob)) return 'word_speech';
  if (/\b(wave|voice|sound|talk|hear|ses|konuşma|dalga|duy)\b/i.test(blob)) return 'sound_waves';
  return 'smart_emblem';
}

function inferActionTags(text, index, total, calloutBadge) {
  const s = String(text || '');
  const tags = [];
  const badge = String(calloutBadge || '').trim();
  if (/\b(myth|efsane|yanlış|false|trap|tuzak|trick|kandır|illusion|yanılgı|danger|uyarı|warning|stop)\b/i.test(s)) {
    tags.push({ text: badge || 'YANILGI', kind: 'warning' });
    if (/\b(fact|gerçek|truth|actually|aslında)\b/i.test(s)) {
      tags.push({ text: 'GERÇEK', kind: 'result' });
    }
  } else if (/\b(result|sonuç|therefore|demek ki|so |cause|etki|saves|protects|korur|sağlar)\b/i.test(s) || index === total - 1) {
    tags.push({ text: badge || 'SONUÇ', kind: 'result' });
  } else if (/\b(how|nasıl|step|adım|then|sonra|next|shifts|değiş|çeker|yönlendir)\b/i.test(s)) {
    tags.push({ text: badge || 'YÖNLENDİRME', kind: 'direction' });
  } else {
    tags.push({ text: badge || `SAHNE 0${index + 1}`, kind: 'status' });
  }
  return tags.slice(0, 2);
}

function buildLocalArtDirection(opts) {
  const options = opts || {};
  const channel = String(options.channel || 'therapy').toLowerCase();
  const blocks = Array.isArray(options.storyboard && options.storyboard.blocks)
    ? options.storyboard.blocks
    : (Array.isArray(options.scenes) ? options.scenes : []);
  const combinedText = [
    options.topic || '',
    (options.storyboard && options.storyboard.topic) || '',
    blocks.map((b) => (b && (b.narration || b.narration_excerpt || (b.text_layers && b.text_layers.body_text) || '')) || '').join(' ')
  ].join(' ');

  const presetId = pickPresetForTopic(combinedText, channel);
  const preset = THEME_PRESETS[presetId] || THEME_PRESETS.dark_neon;
  const palette = ensureReadablePalette(preset, presetId);

  const stageCycle = ['immersive_hero', 'floating_editorial', 'split_showcase', 'spotlight_focus'];
  const compCycle = ['kinetic_type_lead', 'hero_center_open', 'editorial_offset', 'focus_callout', 'split_versus'];
  const camCycle = ['slow_push_in', 'parallax_depth', 'gentle_drift_right', 'pulse_zoom', 'gentle_drift_left'];
  const sceneAccentCycle = [palette.accent_primary, palette.accent_secondary, '#FACC15', palette.accent_primary];

  const count = Math.max(1, blocks.length || 5);
  const scenes = [];
  for (let i = 0; i < count; i++) {
    const b = blocks[i] || {};
    const txt = String(
      b.narration ||
      b.narration_excerpt ||
      (b.text_layers && `${b.text_layers.top_text || ''} ${b.text_layers.body_text || ''}`) ||
      b.visual_goal ||
      options.topic ||
      ''
    );
    const hero = inferRichMotifFromText(txt);
    const isComparison = /\b(vs|myth|fact|compare|efsane|gerçek|karşılaştır)\b/i.test(txt);
    const stageLayout = isComparison ? 'split_showcase' : stageCycle[i % stageCycle.length];
    const compositionMode = isComparison ? 'split_versus' : compCycle[i % compCycle.length];
    const support = hero === 'heart_pulse'
      ? 'sound_waves'
      : hero === 'bee_honey'
        ? 'shield_protect'
        : hero === 'eye_perception'
          ? 'brain_signal'
          : (stageLayout === 'split_showcase' ? 'comparison_bars' : 'process_timeline');
    const calloutBadge = inferCalloutBadge(txt, i, count);

    scenes.push({
      index: i,
      stage_layout: stageLayout,
      composition_mode: compositionMode,
      camera_motion: camCycle[i % camCycle.length],
      scene_accent: sceneAccentCycle[i % sceneAccentCycle.length],
      scene_bg_tint: i % 2 === 0 ? palette.bg_primary : palette.bg_secondary,
      hero_motif: hero,
      support_motif: support,
      callout_badge: calloutBadge,
      action_tags: inferActionTags(txt, i, count, calloutBadge),
      visual_focus_note: `${preset.label} atmosferinde şablonsuz ${compositionMode} sahne kurgusu.`
    });
  }

  return {
    version: '1.0',
    generated_at: new Date().toISOString(),
    source: 'local_art_director',
    theme_preset: presetId,
    theme_label: preset.label,
    atmosphere_rationale: `Konu ve duygu analizine göre ${preset.label} renk paleti ve ${palette.bg_texture} arka plan atmosferi seçildi.`,
    palette,
    scenes
  };
}

function buildArtDirectorPrompt(topic, blocks, channel, lang) {
  const sceneLines = blocks.map((b, i) => {
    const txt = String(b.narration || b.narration_excerpt || (b.text_layers && b.text_layers.body_text) || '').trim();
    return `${i}. "${txt}"`;
  }).join('\n');

  return [
    'Sen üst düzey bir kısa dikey video (Reels/Shorts/TikTok) Görsel Sanat Yönetmeni ve Motion Graphics yönetmenisin.',
    `Kanal: ${channel} | Dil: ${lang === 'tr' ? 'Türkçe' : 'İngilizce'} | Konu: ${topic || '(sahnelerden çıkar)'}`,
    '',
    'GÖREV:',
    '- Sabit açık/kâğıt zemin tekdüzeliğinden çık! Konunun ruhuna ve duygusuna en uygun renk paletini ve atmosferi seç:',
    '  * dark_neon (psikoloji, beyin, illüzyon, teknoloji, frekans, modern bilim)',
    '  * deep_ocean_science (kalp, müzik/ritim, biyoloji, su, uyku, fizik, beden)',
    '  * cinematic_noir (tarih, gizem, gerilim, antik sırlar)',
    '  * warm_editorial (doğa, arı/bal, yemek, günlük eşya kökenleri, sıcak hikâyeler)',
    '  * vibrant_pop (efsane vs gerçek, ikna/iletişim hileleri, trafik, şaşırtıcı karşılaştırmalar)',
    '  * clean_studio_light (yalnızca çok sakin/ferah huzur konularında)',
    '- bg_texture seçenekleri: aurora_glow, tech_grid, cinematic_spotlight, editorial_waves, radial_rays, floating_bokeh.',
    '- SABİT KUTU ŞABLONUNDAN KAÇIN! Her sahne için özgür composition_mode çeşitlendir (ardışık aynı yerleşime düşme): hero_center_open, kinetic_type_lead, split_versus, editorial_offset, focus_callout.',
    '- Her sahne için stage_layout: immersive_hero, split_showcase, floating_editorial, spotlight_focus.',
    '- action_tags: sahne aksiyonuna eşlik eden 1-2 kısa etiket ({ text: "max 16 karakter", kind: "status|warning|result|direction" }).',
    '- camera_motion seçenekleri: slow_push_in, gentle_drift_left, gentle_drift_right, parallax_depth, pulse_zoom.',
    '- hero_motif ve support_motif için konuya tam uyan motif seç: heart_pulse, cosmos_space, money_growth, sleep_moon, traffic_scene, bee_honey, honeycomb, shield_protect, comparison_bars, process_timeline, water_molecule, eye_perception, brain_signal, clock_anim, lightbulb, word_speech, sound_waves, character, arrow, badge.',
    '- callout_badge en fazla 2-3 kelimelik (max 16 karakter) vurucu görsel rozet olsun (ör. "BPM SENKRON", "%99 ETKİ", "3000 YIL", "GERÇEK").',
    '',
    'SAHNELER:',
    sceneLines,
    '',
    'Yalnızca geçerli JSON döndür.'
  ].join('\n');
}

/**
 * Ayrı AI Görsel Sanat Yönetmeni aşaması:
 * Gemini ile dinamik renk paleti, atmosfer dokusu ve katmanlı sahne kurgusu üretir;
 * anahtar yoksa veya hata/kota olursa yerel sanat yönetmenine güvenli şekilde düşer.
 */
async function directVisualArt(opts) {
  const options = opts || {};
  const fallback = buildLocalArtDirection(options);
  const apiKey = String(options.apiKey || options.geminiApiKey || '').trim();
  const askJson = typeof options.askJson === 'function' ? options.askJson : null;
  if (!apiKey || !askJson) return fallback;

  const blocks = Array.isArray(options.storyboard && options.storyboard.blocks)
    ? options.storyboard.blocks
    : (Array.isArray(options.scenes) ? options.scenes : []);
  if (!blocks.length) return fallback;

  try {
    const channel = String(options.channel || 'therapy').toLowerCase();
    const lang = String(options.lang || 'en').toLowerCase() === 'tr' ? 'tr' : 'en';
    const topic = String(options.topic || (options.storyboard && options.storyboard.topic) || '').trim();
    const raw = await askJson(apiKey, buildArtDirectorPrompt(topic, blocks, channel, lang), ART_DIRECTION_SCHEMA);
    if (!raw || typeof raw !== 'object') return fallback;

    const presetId = THEME_PRESETS[String(raw.theme_preset || '').trim()]
      ? String(raw.theme_preset).trim()
      : fallback.theme_preset;
    const preset = THEME_PRESETS[presetId] || THEME_PRESETS.dark_neon;
    const palette = ensureReadablePalette(raw.palette, presetId);

    const rawScenes = Array.isArray(raw.scenes) ? raw.scenes : [];
    const scenes = fallback.scenes.map((fbScene, i) => {
      const g = rawScenes.find((item) => Number(item && item.index) === i) || rawScenes[i] || null;
      if (!g || typeof g !== 'object') return fbScene;
      const stageLayout = STAGE_LAYOUTS.includes(String(g.stage_layout || '').trim())
        ? String(g.stage_layout).trim()
        : fbScene.stage_layout;
      const compositionMode = COMPOSITION_MODES.includes(String(g.composition_mode || '').trim())
        ? String(g.composition_mode).trim()
        : fbScene.composition_mode;
      const cameraMotion = CAMERA_MOTIONS.includes(String(g.camera_motion || '').trim())
        ? String(g.camera_motion).trim()
        : fbScene.camera_motion;
      const sceneAccent = isValidHex(g.scene_accent) ? g.scene_accent : fbScene.scene_accent;
      const sceneTint = isValidHex(g.scene_bg_tint) ? g.scene_bg_tint : fbScene.scene_bg_tint;
      const heroMotif = String(g.hero_motif || '').trim() || fbScene.hero_motif;
      const supportMotif = String(g.support_motif || '').trim() || fbScene.support_motif;
      const badge = String(g.callout_badge || '').replace(/\s+/g, ' ').trim().slice(0, 18) || fbScene.callout_badge;
      const rawTags = Array.isArray(g.action_tags) ? g.action_tags : [];
      const cleanTags = rawTags
        .filter((tg) => tg && String(tg.text || '').trim())
        .slice(0, 2)
        .map((tg) => ({
          text: String(tg.text).replace(/\s+/g, ' ').trim().slice(0, 18),
          kind: ACTION_TAG_KINDS.includes(String(tg.kind || '').trim()) ? String(tg.kind).trim() : 'status'
        }));
      return {
        index: i,
        stage_layout: stageLayout,
        composition_mode: compositionMode,
        camera_motion: cameraMotion,
        scene_accent: sceneAccent,
        scene_bg_tint: sceneTint,
        hero_motif: heroMotif,
        support_motif: supportMotif,
        callout_badge: badge,
        action_tags: cleanTags.length ? cleanTags : fbScene.action_tags,
        visual_focus_note: String(g.visual_focus_note || fbScene.visual_focus_note).trim()
      };
    });

    return {
      version: '1.0',
      generated_at: new Date().toISOString(),
      source: 'gemini_art_director',
      theme_preset: presetId,
      theme_label: preset.label,
      atmosphere_rationale: String(raw.atmosphere_rationale || fallback.atmosphere_rationale).trim(),
      palette,
      scenes
    };
  } catch {
    return fallback;
  }
}

function saveArtDirection(dir, art) {
  fs.mkdirSync(dir, { recursive: true });
  const filePath = path.join(dir, 'art_direction.json');
  fs.writeFileSync(filePath, JSON.stringify(art, null, 2), 'utf8');
  return filePath;
}

module.exports = {
  THEME_PRESETS,
  BG_TEXTURES,
  STAGE_LAYOUTS,
  COMPOSITION_MODES,
  ACTION_TAG_KINDS,
  CAMERA_MOTIONS,
  ART_DIRECTION_SCHEMA,
  contrastRatio,
  ensureReadablePalette,
  pickPresetForTopic,
  inferRichMotifFromText,
  inferActionTags,
  buildLocalArtDirection,
  directVisualArt,
  saveArtDirection
};
