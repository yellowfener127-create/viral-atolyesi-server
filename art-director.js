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
const docConfig = require('./documentary-config');

const FORMAT_ARCHETYPES = Object.freeze({
  myth_vs_fact: Object.freeze({
    id: 'myth_vs_fact',
    label: 'Efsane vs. Gerçek',
    layout: 'split_compare',
    hookStyle: 'kinetic_text',
    grammar: Object.freeze(['myth_claim', 'evidence_break', 'verified_fact', 'why_believed', 'takeaway'])
  }),
  ab_experiment: Object.freeze({
    id: 'ab_experiment',
    label: 'A/B Deney & Karşılaştırma',
    layout: 'bubble_duel',
    hookStyle: 'kinetic_text',
    grammar: Object.freeze(['curiosity_hook', 'ab_setup', 'bubble_comparison', 'mechanism', 'practical_tip'])
  }),
  number_shock: Object.freeze({
    id: 'number_shock',
    label: 'Sayı Şoku & Oran',
    layout: 'center_number',
    hookStyle: 'kinetic_text',
    grammar: Object.freeze(['stat_hook', 'number_reveal', 'ratio_compare', 'why_it_matters', 'reset_closer'])
  }),
  three_steps: Object.freeze({
    id: 'three_steps',
    label: '3 Adımlı Mekanizma',
    layout: 'hero_large',
    hookStyle: 'kinetic_text',
    grammar: Object.freeze(['problem_hook', 'step_1', 'step_2', 'step_3', 'payoff'])
  }),
  question_answer: Object.freeze({
    id: 'question_answer',
    label: 'Soru → Net Cevap',
    layout: 'hero_large',
    hookStyle: 'kinetic_text',
    grammar: Object.freeze(['question_hook', 'clue_1', 'mechanism_reveal', 'everyday_impact', 'direct_answer'])
  }),
  before_after: Object.freeze({
    id: 'before_after',
    label: 'Önce / Sonra Dönüşüm',
    layout: 'split_compare',
    hookStyle: 'kinetic_text',
    grammar: Object.freeze(['before_pain', 'trigger_shift', 'after_state', 'science_link', 'action_closer'])
  })
});

const FORMAT_ARCHETYPE_IDS = Object.freeze(Object.keys(FORMAT_ARCHETYPES));

const CHANNEL_PALETTE_FAMILIES = Object.freeze({
  therapy: Object.freeze(['deep_ocean_science', 'dark_neon', 'emerald_botanical', 'clean_studio_light', 'nordic_sage_light', 'arctic_glacier_light']),
  chaos: Object.freeze(['vibrant_pop', 'midnight_plum_velvet', 'solar_amber_pop', 'graphite_lime_kinetic', 'cobalt_blueprint_light', 'peach_studio_day']),
  epoch: Object.freeze(['cinematic_noir', 'warm_editorial', 'espresso_gold_noir', 'terracotta_warm', 'crimson_tension', 'warm_paper_ink'])
});

const CREATIVE_DIRECTOR_PRINCIPLES = Object.freeze({
  single_entry_persistence: true,
  character_narrator_axis: true,
  holistic_rule_flex_with_safe_bounds: true,
  anti_template_uniqueness: true
});

const CHARACTER_VARIANTS = Object.freeze([
  'classic_beanie',
  'long_hair_glasses'
]);

const LAYOUT_ARCHETYPES = Object.freeze([
  'constellation_diagonal',
  'spotlight_tower',
  'cascade_right',
  'hub_and_orbit',
  'editorial_magazine',
  'hero_large',
  'split_compare',
  'center_number',
  'bubble_duel'
]);

const HIGHLIGHT_STYLES = Object.freeze([
  'pill_accent',
  'underline',
  'color_pop',
  'bold_glow',
  'outline_frame'
]);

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
    highlight_style: 'pill_accent',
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
    highlight_style: 'underline',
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
    highlight_bg: '#34D399',
    highlight_text: '#042F2E',
    highlight_style: 'bold_glow',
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
    highlight_bg: '#FB7185',
    highlight_text: '#0F172A',
    highlight_style: 'color_pop',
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
    highlight_bg: '#22D3EE',
    highlight_text: '#082F49',
    highlight_style: 'outline_frame',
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
    highlight_bg: '#059669',
    highlight_text: '#FFFFFF',
    highlight_style: 'pill_accent',
    subtitle_scrim: 'rgba(15, 23, 42, 0.10)'
  }),
  emerald_botanical: Object.freeze({
    id: 'emerald_botanical',
    label: 'Zümrüt Doğa & Canlılık',
    is_dark: true,
    bg_primary: '#051F18',
    bg_secondary: '#0D3B2E',
    bg_texture: 'aurora_glow',
    surface_bg: 'rgba(10, 42, 33, 0.74)',
    surface_border: 'rgba(163, 230, 53, 0.48)',
    accent_primary: '#A3E635',
    accent_secondary: '#2DD4BF',
    text_primary: '#F0FDF4',
    text_muted: '#BBF7D0',
    highlight_bg: '#A3E635',
    highlight_text: '#052E16',
    highlight_style: 'underline',
    subtitle_scrim: 'rgba(4, 22, 16, 0.48)'
  }),
  crimson_tension: Object.freeze({
    id: 'crimson_tension',
    label: 'Kızıl Gerilim & Uyarı',
    is_dark: true,
    bg_primary: '#190710',
    bg_secondary: '#331020',
    bg_texture: 'cinematic_spotlight',
    surface_bg: 'rgba(42, 14, 28, 0.74)',
    surface_border: 'rgba(251, 113, 133, 0.50)',
    accent_primary: '#FB7185',
    accent_secondary: '#FBBF24',
    text_primary: '#FFF1F2',
    text_muted: '#FECDD3',
    highlight_bg: '#FBBF24',
    highlight_text: '#1C1917',
    highlight_style: 'bold_glow',
    subtitle_scrim: 'rgba(20, 6, 12, 0.50)'
  }),
  warm_paper_ink: Object.freeze({
    id: 'warm_paper_ink',
    label: 'Sıcak Kâğıt & Kobalt Mürekkep',
    is_dark: false,
    bg_primary: '#FDF6EC',
    bg_secondary: '#F4E7D3',
    bg_texture: 'floating_bokeh',
    surface_bg: 'rgba(255, 252, 245, 0.90)',
    surface_border: 'rgba(29, 78, 216, 0.40)',
    accent_primary: '#1D4ED8',
    accent_secondary: '#EA580C',
    text_primary: '#1C1917',
    text_muted: '#44403C',
    highlight_bg: '#1D4ED8',
    highlight_text: '#FFFFFF',
    highlight_style: 'underline',
    subtitle_scrim: 'rgba(28, 25, 23, 0.08)'
  }),
  solar_amber_pop: Object.freeze({
    id: 'solar_amber_pop',
    label: 'Güneşli İndigo & Enerji',
    is_dark: false,
    bg_primary: '#FFFBEB',
    bg_secondary: '#FEF3C7',
    bg_texture: 'radial_rays',
    surface_bg: 'rgba(255, 255, 255, 0.90)',
    surface_border: 'rgba(79, 70, 229, 0.42)',
    accent_primary: '#4F46E5',
    accent_secondary: '#EA580C',
    text_primary: '#1E1B4B',
    text_muted: '#4338CA',
    highlight_bg: '#4F46E5',
    highlight_text: '#FFFFFF',
    highlight_style: 'color_pop',
    subtitle_scrim: 'rgba(30, 27, 75, 0.08)'
  }),
  terracotta_warm: Object.freeze({
    id: 'terracotta_warm',
    label: 'Sıcak Terracotta & Gün Batımı',
    is_dark: true,
    bg_primary: '#23110B',
    bg_secondary: '#422015',
    bg_texture: 'warm_paper_grain',
    surface_bg: 'rgba(54, 26, 17, 0.74)',
    surface_border: 'rgba(251, 146, 60, 0.48)',
    accent_primary: '#FB923C',
    accent_secondary: '#FDE047',
    text_primary: '#FFF7ED',
    text_muted: '#FED7AA',
    highlight_bg: '#FDE047',
    highlight_text: '#1C1917',
    highlight_style: 'pill_accent',
    subtitle_scrim: 'rgba(24, 10, 6, 0.48)'
  }),
  nordic_sage_light: Object.freeze({
    id: 'nordic_sage_light',
    label: 'İskandinav Adaçayı & Minimal',
    is_dark: false,
    bg_primary: '#F1F7F4',
    bg_secondary: '#DCEBE2',
    bg_texture: 'minimal_dot_canvas',
    surface_bg: 'rgba(255, 255, 255, 0.90)',
    surface_border: 'rgba(15, 118, 110, 0.40)',
    accent_primary: '#0F766E',
    accent_secondary: '#EA580C',
    text_primary: '#0F172A',
    text_muted: '#334155',
    highlight_bg: '#0F766E',
    highlight_text: '#FFFFFF',
    highlight_style: 'underline',
    subtitle_scrim: 'rgba(15, 23, 42, 0.08)'
  }),
  midnight_plum_velvet: Object.freeze({
    id: 'midnight_plum_velvet',
    label: 'Gece Eriği & Şeftali Stüdyo',
    is_dark: true,
    bg_primary: '#150A24',
    bg_secondary: '#2C1547',
    bg_texture: 'mesh_gradient_studio',
    surface_bg: 'rgba(38, 19, 64, 0.74)',
    surface_border: 'rgba(251, 146, 60, 0.48)',
    accent_primary: '#FB923C',
    accent_secondary: '#34D399',
    text_primary: '#FAF5FF',
    text_muted: '#E9D5FF',
    highlight_bg: '#34D399',
    highlight_text: '#042F2E',
    highlight_style: 'bold_glow',
    subtitle_scrim: 'rgba(14, 6, 26, 0.50)'
  }),
  cobalt_blueprint_light: Object.freeze({
    id: 'cobalt_blueprint_light',
    label: 'Aydınlık Kobalt & Prizma',
    is_dark: false,
    bg_primary: '#EFF6FF',
    bg_secondary: '#DBEAFE',
    bg_texture: 'diagonal_prism_bands',
    surface_bg: 'rgba(255, 255, 255, 0.90)',
    surface_border: 'rgba(29, 78, 216, 0.40)',
    accent_primary: '#1D4ED8',
    accent_secondary: '#DB2777',
    text_primary: '#0F172A',
    text_muted: '#334155',
    highlight_bg: '#1D4ED8',
    highlight_text: '#FFFFFF',
    highlight_style: 'outline_frame',
    subtitle_scrim: 'rgba(15, 23, 42, 0.08)'
  }),
  graphite_lime_kinetic: Object.freeze({
    id: 'graphite_lime_kinetic',
    label: 'Mat Grafit & Kinetik Lime',
    is_dark: true,
    bg_primary: '#111317',
    bg_secondary: '#20252C',
    bg_texture: 'organic_topography',
    surface_bg: 'rgba(28, 33, 40, 0.76)',
    surface_border: 'rgba(163, 230, 53, 0.48)',
    accent_primary: '#A3E635',
    accent_secondary: '#38BDF8',
    text_primary: '#F8FAFC',
    text_muted: '#CBD5E1',
    highlight_bg: '#A3E635',
    highlight_text: '#052E16',
    highlight_style: 'color_pop',
    subtitle_scrim: 'rgba(8, 10, 14, 0.52)'
  }),
  peach_studio_day: Object.freeze({
    id: 'peach_studio_day',
    label: 'Gün Işığı Şeftali & İndigo',
    is_dark: false,
    bg_primary: '#FFF6EF',
    bg_secondary: '#FDE5D4',
    bg_texture: 'soft_bokeh_clouds',
    surface_bg: 'rgba(255, 255, 255, 0.90)',
    surface_border: 'rgba(55, 48, 163, 0.40)',
    accent_primary: '#3730A3',
    accent_secondary: '#0D9488',
    text_primary: '#1C1917',
    text_muted: '#44403C',
    highlight_bg: '#3730A3',
    highlight_text: '#FFFFFF',
    highlight_style: 'pill_accent',
    subtitle_scrim: 'rgba(28, 25, 23, 0.08)'
  }),
  arctic_glacier_light: Object.freeze({
    id: 'arctic_glacier_light',
    label: 'Buzul Beyazı & Mercan',
    is_dark: false,
    bg_primary: '#F0FAFF',
    bg_secondary: '#D6EFFD',
    bg_texture: 'organic_topography',
    surface_bg: 'rgba(255, 255, 255, 0.90)',
    surface_border: 'rgba(12, 74, 110, 0.40)',
    accent_primary: '#0C4A6E',
    accent_secondary: '#E11D48',
    text_primary: '#0F172A',
    text_muted: '#334155',
    highlight_bg: '#0C4A6E',
    highlight_text: '#FFFFFF',
    highlight_style: 'underline',
    subtitle_scrim: 'rgba(15, 23, 42, 0.08)'
  }),
  espresso_gold_noir: Object.freeze({
    id: 'espresso_gold_noir',
    label: 'Kavrulmuş Espresso & Altın',
    is_dark: true,
    bg_primary: '#18110C',
    bg_secondary: '#302116',
    bg_texture: 'warm_paper_grain',
    surface_bg: 'rgba(42, 29, 20, 0.76)',
    surface_border: 'rgba(252, 211, 77, 0.48)',
    accent_primary: '#FCD34D',
    accent_secondary: '#2DD4BF',
    text_primary: '#FFFBEB',
    text_muted: '#FDE68A',
    highlight_bg: '#FCD34D',
    highlight_text: '#1C1917',
    highlight_style: 'bold_glow',
    subtitle_scrim: 'rgba(16, 10, 6, 0.52)'
  })
});

const BG_TEXTURES = Object.freeze([
  'aurora_glow',
  'tech_grid',
  'cinematic_spotlight',
  'editorial_waves',
  'radial_rays',
  'floating_bokeh',
  'mesh_gradient_studio',
  'warm_paper_grain',
  'diagonal_prism_bands',
  'minimal_dot_canvas',
  'organic_topography',
  'soft_bokeh_clouds'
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

const CHARACTER_EMOTIONS = Object.freeze([
  'curious',
  'amazed',
  'focused',
  'calm',
  'confident'
]);

const CHARACTER_POSES = Object.freeze([
  'point_side',
  'amazed_raise',
  'thinking_chin',
  'calm_chest',
  'explain_open',
  'approve_nod'
]);

const DIVERSE_FALLBACK_MOTIFS = Object.freeze([
  'prism_light',
  'compass_map',
  'book_pages',
  'hourglass_sand',
  'mirror_reflection',
  'seed_sprout',
  'chess_strategy',
  'megaphone_voice',
  'battery_charge',
  'mountain_peak',
  'puzzle_connect',
  'coffee_steam',
  'spark_gear',
  'nerve_signal',
  'breath_lungs',
  'lightbulb',
  'clock_anim',
  'eye_perception',
  'scale_balance',
  'magnet_focus',
  'comparison_bars',
  'process_timeline'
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
    character_variant: { type: 'STRING' },
    layout_archetype: { type: 'STRING' },
    atmosphere_rationale: { type: 'STRING' },
    creative_override: {
      type: 'OBJECT',
      properties: {
        allow_rule_flex: { type: 'BOOLEAN' },
        layout_freedom_note: { type: 'STRING' },
        persistent_anchor_motif: { type: 'STRING' },
        character_guide_strategy: { type: 'STRING' }
      }
    },
    palette: {
      type: 'OBJECT',
      properties: {
        is_dark: { type: 'BOOLEAN' },
        bg_primary: { type: 'STRING' },
        bg_secondary: { type: 'STRING' },
        bg_texture: { type: 'STRING' },
        accent_primary: { type: 'STRING' },
        accent_secondary: { type: 'STRING' },
        highlight_bg: { type: 'STRING' },
        highlight_style: { type: 'STRING' }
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
          character_emotion: { type: 'STRING' },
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

function pickHighContrastColor(candidate, bgPrimary, bgSecondary, minPrimary, minSecondary, fallbacks) {
  const list = [candidate, ...(Array.isArray(fallbacks) ? fallbacks : [])];
  for (const hex of list) {
    const clean = String(hex || '').trim();
    if (!isValidHex(clean)) continue;
    const c1 = contrastRatio(clean, bgPrimary);
    const c2 = contrastRatio(clean, bgSecondary || bgPrimary);
    if (c1 >= minPrimary && c2 >= minSecondary) {
      return clean;
    }
  }
  return fallbacks && fallbacks[0] ? fallbacks[0] : '#FACC15';
}

function resolveVividHighlight(rawHighlightBg, bgPrimary, bgSecondary, isDark, preset) {
  const fallbacks = isDark
    ? [preset && preset.highlight_bg, '#22D3EE', '#34D399', '#FB7185', '#A3E635', '#FACC15']
    : [preset && preset.highlight_bg, '#1D4ED8', '#059669', '#4F46E5', '#EA580C', '#F59E0B'];
  const highlightBg = pickHighContrastColor(
    rawHighlightBg,
    bgPrimary,
    bgSecondary,
    isDark ? 4.8 : 3.2,
    isDark ? 4.0 : 2.6,
    fallbacks
  );
  const highlightText = contrastRatio(highlightBg, '#0F172A') >= contrastRatio(highlightBg, '#FFFFFF') ? '#0F172A' : '#FFFFFF';
  return { highlight_bg: highlightBg, highlight_text: highlightText };
}

function hashTopicStr(str) {
  const s = String(str || '');
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function pickHighlightStyleForTheme(presetId, topicText, explicitStyle) {
  const exp = String(explicitStyle || '').trim().toLowerCase();
  if (HIGHLIGHT_STYLES.includes(exp)) return exp;
  const preset = THEME_PRESETS[presetId];
  const h = hashTopicStr(`${presetId}:${topicText || ''}`);
  if (preset && preset.highlight_style && HIGHLIGHT_STYLES.includes(preset.highlight_style)) {
    // Konu bazlı çeşitlilik: ya temanın imza stilini ya da temayla uyumlu alternatif bir vurgu stilini seç
    const pair = [preset.highlight_style, HIGHLIGHT_STYLES[(HIGHLIGHT_STYLES.indexOf(preset.highlight_style) + 2) % HIGHLIGHT_STYLES.length]];
    return pair[h % pair.length];
  }
  return HIGHLIGHT_STYLES[h % HIGHLIGHT_STYLES.length];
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
  const accentPrimary = pickHighContrastColor(
    raw.accent_primary,
    bgPrimary,
    bgSecondary,
    3.6,
    3.0,
    isDark ? [preset.accent_primary, '#38BDF8', '#22D3EE', '#FBBF24'] : [preset.accent_primary, '#0284C7', '#059669']
  );
  const accentSecondary = pickHighContrastColor(
    raw.accent_secondary,
    bgPrimary,
    bgSecondary,
    3.2,
    2.6,
    isDark ? [preset.accent_secondary, '#34D399', '#A855F7', '#FB7185'] : [preset.accent_secondary, '#2563EB', '#7C3AED']
  );
  const highlightBg = isValidHex(raw.highlight_bg) ? raw.highlight_bg : preset.highlight_bg;
  const highlightText = contrastRatio(highlightBg, '#0F172A') >= contrastRatio(highlightBg, '#FFFFFF') ? '#0F172A' : '#FFFFFF';
  const highlightStyle = HIGHLIGHT_STYLES.includes(String(raw.highlight_style || '').trim())
    ? String(raw.highlight_style).trim()
    : (preset.highlight_style || 'pill_accent');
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
    highlight_style: highlightStyle,
    subtitle_scrim: subtitleScrim
  };
}

/**
 * Konu + kanal + anlatım içeriğine göre uygun renk/atmosfer önayarını seçer.
 */
function pickPresetForTopic(topicText, channel) {
  const blob = String(topicText || '').toLowerCase();
  const ch = String(channel || 'therapy').toLowerCase();

  // Yüksek gerilim / stres / alarm konularında derin kızıl-amber atmosfer
  if (/\b(stress|panic|anxiety|burnout|alarm|danger|warning|threat|toxic)\b|stres|panik|kaygı|tehlike|uyarı/i.test(blob)) {
    return 'crimson_tension';
  }
  // Yazı / kalem / kâğıt / defter konularında aydınlık sıcak kâğıt & kobalt mürekkep
  if (/\b(pen|pencil|paper|notebook|journal|handwriting|writing\s+notes)\b|kalem|kâğıt|defter/i.test(blob)) {
    return 'warm_paper_ink';
  }
  // Orman / bitki / botanik konularında zümrüt yeşil
  if (/\b(forest|plant|tree|leaf|botanical|garden|seed)\b|orman|bitki|ağaç|yaprak/i.test(blob)) {
    return 'emerald_botanical';
  }
  // Enerji / yaratıcılık / motivasyon konularında parlak güneşli indigo
  if (/\b(creative\s+energy|motivation|sunlight|solar|creative\s+spark)\b|yaratıcı|motivasyon|güneşli/i.test(blob)) {
    return 'solar_amber_pop';
  }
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
  if (/\b(forest|plant|tree|leaf|botanical|garden|nature|green|grow|seed|orman|bitki|ağaç|doğa|yaprak|yeşil)\b/i.test(blob)) {
    return 'emerald_botanical';
  }
  if (/\b(danger|warning|stress|panic|anxiety|fear|alarm|threat|toxic|burnout|tehlike|uyarı|stres|panik|kaygı|korku)\b/i.test(blob)) {
    return 'crimson_tension';
  }
  if (/\b(write|pen|book|study|journal|paper|read|letter|notebook|yazı|kalem|kitap|defter|okuma|not)\b/i.test(blob)) {
    return 'warm_paper_ink';
  }
  if (/\b(energy|creative|spark|boost|sun|bright|idea|motivation|enerji|yaratıcı|fikir|motivasyon|güneş)\b/i.test(blob)) {
    return 'solar_amber_pop';
  }
  // Çeşitli konularda tek bir karanlık tona kilitlenmemek için konu özetiyle zengin preset seç
  const dynamicPool = ['dark_neon', 'emerald_botanical', 'warm_paper_ink', 'solar_amber_pop', 'crimson_tension', 'deep_ocean_science'];
  return dynamicPool[hashTopicStr(blob || ch) % dynamicPool.length];
}

/**
 * Videonun anlatım dilini (en / tr) tespit eder.
 * Açıkça geçilen dil ('tr' | 'en') önceliklidir; yoksa metindeki Türkçe karakter
 * ve kelimelere göre otomatik algılar (varsayılan İngilizce).
 */
function detectLanguage(text, explicitLang) {
  const exp = String(explicitLang || '').trim().toLowerCase();
  if (exp === 'tr' || exp === 'turkish') return 'tr';
  if (exp === 'en' || exp === 'english') return 'en';
  const s = String(text || '');
  if (/[çğıöşüÇĞİÖŞÜ]/.test(s)) return 'tr';
  if (/\b(ve|bir|bu|için|ile|neden|nasıl|gerçek|beyin|kalp|senin|sana|aslında|çünkü|daha|ama|gibi|olarak|değil|kadar)\b/i.test(s)) {
    return 'tr';
  }
  return 'en';
}

function hasTurkishChars(str) {
  return /[çğıöşüÇĞİÖŞÜ]/.test(String(str || ''));
}

function inferCharacterEmotion(text, index, total) {
  const s = String(text || '').toLowerCase();
  if (/\b(shock|surpris|instant|actually|secret|never|wow|trick|illusion|şaşır|anında|aslında|sır|hiç|tuzak|illüzyon)\b/i.test(s)) {
    return 'amazed';
  }
  if (/\b(calm|slow|relax|breath|sleep|peace|cold water|gentle|sakin|yavaş|rahat|nefes|uyku|huzur|soğuk su)\b/i.test(s)) {
    return 'calm';
  }
  if (/\b(nerve|brain|signal|science|study|step|mechanism|how|sinir|beyin|sinyal|bilim|adım|mekanizma|nasıl)\b/i.test(s)) {
    return 'focused';
  }
  if (index === total - 1 || /\b(result|therefore|so next time|remember|sonuç|unutma|bu yüzden|artık)\b/i.test(s)) {
    return 'confident';
  }
  return index === 0 ? 'curious' : CHARACTER_EMOTIONS[index % CHARACTER_EMOTIONS.length];
}

function inferCalloutBadge(text, index, total, lang) {
  const isTr = detectLanguage(text, lang) === 'tr';
  const s = String(text || '');
  const numMatch = s.match(/\b(\d{1,4}(?:[.,]\d+)?\s*(?:%|x|bpm|yıl|sn|dk|saat|years?|sec|times?|km|miles?))\b/i);
  if (numMatch) return numMatch[1].toUpperCase().slice(0, 14);
  if (/\b(myth|efsane|yanlış|false)\b/i.test(s)) return isTr ? 'EFSANE vs GERÇEK' : 'MYTH vs FACT';
  if (/\b(cold|ice|icy|splash|freeze|soğuk|buz)\b/i.test(s)) return isTr ? 'SOĞUK REFLEKS' : 'COLD REFLEX';
  if (/\b(nerve|vagus|reflex|signal|sinir|refleks|sinyal)\b/i.test(s)) return isTr ? 'SİNİR SİNYALİ' : 'NERVE SIGNAL';
  if (/\b(breath|lung|exhale|nefes|akciğer)\b/i.test(s)) return isTr ? 'NEFES ETKİSİ' : 'CALM BREATH';
  if (/\b(heart|kalp|nabız|ritim|bpm|pulse)\b/i.test(s)) return isTr ? 'RİTİM SENKRONU' : 'HEART SYNC';
  if (/\b(brain|beyin|algı|odak|illüzyon|focus)\b/i.test(s)) return isTr ? 'ALGI FİLTRESİ' : 'BRAIN FILTER';
  if (/\b(honey|bal|arı|petek)\b/i.test(s)) return isTr ? 'DOĞAL KORUMA' : 'NATURAL SHIELD';
  if (/\b(secret|sır|gizli|hidden)\b/i.test(s)) return isTr ? 'GİZLİ MEKANİZMA' : 'HIDDEN TRIGGER';
  if (index === 0) return isTr ? 'MERAK KANCASI' : 'WATCH THIS';
  if (index === total - 1) return isTr ? 'ANA ÇIKARIM' : 'KEY TAKEAWAY';
  return isTr ? `ADIM 0${index + 1}` : `STEP 0${index + 1}`;
}

function inferRichMotifFromText(text) {
  const blob = String(text || '').toLowerCase();
  if (/\b(goldfish_lever|goldfish.*lever|underwater.*lever|push\s+a\s+lever)\b|balık.*kaldıraç/i.test(blob)) return 'goldfish_lever';
  if (/\b(fishbowl_vs_tank|cramped\s+fishbowl|small\s+bowl.*wide\s+tank|fishbowl|aquarium)\b|fanus|akvaryum/i.test(blob)) return 'fishbowl_vs_tank';
  if (/\b(calendar_timeline|calendar\s+timeline|months?\s+of\s+memory|five\s+months)\b|beş\s+ay|aylarca/i.test(blob)) return 'calendar_timeline';
  if (/\b(crossed_timer|three[- ]?second|3[- ]?second)\b|üç\s+saniye/i.test(blob)) return 'crossed_timer';
  if (/\b(goldfish)\b|japon\s+balı/i.test(blob)) return 'goldfish_swim';
  if (/\b(x[- ]?ray|radiograph|scan|scans|left\s+and\s+right\s+hand|both\s+hands|identical\s+joints)\b|röntgen|tarama|sol.*sağ\s+el/i.test(blob)) return 'xray_compare';
  if (/\b(synovial|joint\s+fluid|gas\s+bubbles?|nitrogen|cavitation|cartilage)\b|sinovyal|eklem\s+sıvı|gaz\s+kabarcı/i.test(blob)) return 'synovial_bubbles';
  if (/\b(knuckle|knuckles|left\s+hand|right\s+hand|cracked\s+only|arthritis|grinding\s+bones|joint|joints)\b|parmak\s+çıtlat|el\s+eklem|kireçlenme/i.test(blob)) return 'hand_joint';
  if (/\b(sixty\s+years|60\s+years|decades?\s+experiment|every\s+day\s+for.*years|calendar)\b|60\s+yıl|altmış\s+yıl/i.test(blob)) return 'calendar_years';
  if (/\b(clinical\s+study|medical\s+fact|medical\s+research|larger\s+studies|ig\s+nobel|doctor)\b|klinik\s+araştırma|tıbbi\s+gerçek/i.test(blob)) return 'clinical_study';
  if (/\b(three\s+hearts?|3\s+hearts?|branchial|systemic\s+heart)\b|üç\s+kalp|3\s+kalp/i.test(blob)) return 'three_hearts';
  if (/\b(gill|gills)\b|solungaç/i.test(blob)) return 'gills_ocean';
  if (/\b(tentacle|arms?)\b.*\b(brain|neuron|nerve|think|mini|signal)\b|\b(mini[- ]brains?|distributed\s+(?:brain|nerv|neuron))\b|kollarındaki\s+sinir/i.test(blob)) return 'tentacle_neurons';
  if (/\b(octopus|octopuses|cephalopod|squid|tentacle|tentacles|sucker|camouflage)\b|ahtapot|dokunaç/i.test(blob)) return 'octopus_creature';
  if (/\b(dna|evolution|evolve|evolved|genetic|gene|species|blueprint|ancestor)\b|evrim|genetik/i.test(blob)) return 'dna_evolution';
  if (/\b(ocean|deep\s+sea|marine|underwater|sea|reef|whale|shark|aquatic|coral)\b|okyanus|derin\s+deniz|deniz\s+altı/i.test(blob)) return 'ocean_deep';
  if (/\b(book|read|reading|page|chapter|library|study|story|novel|journal)\b|kitap|sayfa|okuma|kütüphane|çalışma|hikâye/i.test(blob)) return 'book_pages';
  if (/\b(compass|direction|navigate|journey|path|map|north|lost|guide|choice)\b|pusula|yön|harita|yolculuk|rota|rehber/i.test(blob)) return 'compass_map';
  if (/\b(hourglass|sand|patience|aging|deadline|fleeting|decade|lifespan)\b|kum saati|sabır|ömür|süreç/i.test(blob)) return 'hourglass_sand';
  if (/\b(mirror|reflect|reflection|self|ego|identity|image|confidence|personality)\b|ayna|yansıma|benlik|kimlik|özgüven/i.test(blob)) return 'mirror_reflection';
  if (/\b(coffee|caffeine|espresso|tea|morning|cup|mug|roast|wake)\b|kahve|kafein|çay|fincan|sabah|uyan/i.test(blob)) return 'coffee_steam';
  if (/\b(seed|sprout|grow|growth|plant|bloom|root|compound|garden|heal|healing)\b|tohum|filiz|büyüme|bitki|kök|iyileş/i.test(blob)) return 'seed_sprout';
  if (/\b(prism|spectrum|rainbow|perspective|angle|reframe|light|clarity|truth)\b|prizma|bakış açısı|ışık|netlik|gerçeklik/i.test(blob)) return 'prism_light';
  if (/\b(chess|strategy|tactic|negotiate|game|move|board|smart|outsmart|king)\b|satranç|strateji|taktik|hamle|pazarlık|oyun/i.test(blob)) return 'chess_strategy';
  if (/\b(megaphone|announce|public|broadcast|persuade|rhetoric|influence|shout|audience)\b|megafon|hitabet|ikna|etki|kitle|anons/i.test(blob)) return 'megaphone_voice';
  if (/\b(battery|charge|recharge|burnout|drain|exhausted|stamina|willpower|energy)\b|pil|şarj|tükenmişlik|enerji|irade|bitkin/i.test(blob)) return 'battery_charge';
  if (/\b(mountain|summit|peak|climb|goal|ambition|resilience|overcome|breakthrough)\b|dağ|zirve|hedef|tırman|azim|başarı/i.test(blob)) return 'mountain_peak';
  if (/\b(puzzle|piece|connect|connection|solve|solution|fit|relationship|bond)\b|yapboz|parça|bağlantı|çözüm|ilişki|uyum/i.test(blob)) return 'puzzle_connect';
  if (/\b(cold|ice|icy|freeze|chill|splash|cool|dive|face)\b|soğuk|buzlu|buz\b|serin|yüzüne/i.test(blob)) return 'cold_splash';
  if (/\b(nerve|vagus|reflex|signal|impulse|pathway|trigger|autonomic|receptor)\b|sinir|refleks|sinyal|tetik|reseptör/i.test(blob)) return 'nerve_signal';
  if (/\b(breath|breathe|exhale|inhale|lung|lungs|oxygen|sigh)\b|nefes|akciğer|oksijen|soluk/i.test(blob)) return 'breath_lungs';
  if (/\b(heart|pulse|rhythm|music|beat|bpm|song|headphone|tempo|calm|slow)\b|kalp|kalbi|nabız|ritim|müzik|şarkı|kulaklık/i.test(blob)) return 'heart_pulse';
  if (/\b(finger|tap|tapping|touch|touching|press|click|button|swipe)\b|parmak|dokun|tıkla|basmak/i.test(blob)) return 'finger_tap';
  if (/\b(pen|pencil|write|writing|draw|drawing|sketch|signature|ink)\b|kalem|yazmak|çizim|çizer|mürekkep/i.test(blob)) return 'pen_write';
  if (/\b(lock|unlock|locked|key|password|secret|private|vault|gate)\b|kilit|anahtar|şifre|gizli|kapalı|açılır/i.test(blob)) return 'lock_unlock';
  if (/\b(phone|smartphone|screen|app|notification|feed|display|monitor|device)\b|telefon|ekran|bildirim|uygulama|cihaz/i.test(blob)) return 'phone_screen';
  if (/\b(gauge|meter|speedometer|level|counter|surge|spike|faster|slower|rate)\b|sayaç|ölçer|ibresi|seviye|hızlan|yavaşla/i.test(blob)) return 'gauge_counter';
  if (/\b(magnet|pull|attract|habit|crave|dopamine|scroll)\b|mıknatıs|çekim|alışkanlık|dopamin/i.test(blob)) return 'magnet_focus';
  if (/\b(balance|weigh|risk|reward|tradeoff|choice)\b|denge|terazi|ödül|seçim/i.test(blob)) return 'scale_balance';
  if (/\b(space|planet|star|universe|moon|sun|orbit|gravity|cosmos)\b|uzay|gezegen|yıldız|evren|yörünge|yerçekimi/i.test(blob)) return 'cosmos_space';
  if (/\b(money|price|economy|profit|cost|invest|value|market|coin)\b|para|fiyat|ekonomi|kazanç|maliyet|yatırım|pazarlama/i.test(blob)) return 'money_growth';
  if (/\b(sleep|dream|night|melatonin|rest|tired)\b|uyku|rüya|gece|dinlen|yorgun/i.test(blob)) return 'sleep_moon';
  if (/\b(car|cars|traffic|vehicle|road|lane|highway|brake)\b|araba|araç|trafik|şerit|fren/i.test(blob)) return 'traffic_scene';
  if (/\b(honeycomb|comb|hive|hexagon)\b|petek|kovan|altıgen/i.test(blob)) return 'honeycomb';
  if (/\b(bee|bees|honey|nectar|jar)\b|arı|bal\b|balı|nektar|kavanoz/i.test(blob)) return 'bee_honey';
  if (/\b(shield|protect|bacteria|microbe|germ|spoil|acid|defense|barrier|immune)\b|kalkan|koruma|bakteri|mikrop|asit|bozulma|savunma/i.test(blob)) return 'shield_protect';
  if (/\b(versus|opposite|instead|however|contrast|difference)\b|karşısında|yerine|aksine|tersine|farkı/i.test(blob)) return 'versus_split';
  if (/\b(compare|comparison|myth|fact|vs|chart|graph|bar|percent|ratio|rank)\b|karşılaştır|efsane|gerçek|grafik|sütun|yüzde|oran/i.test(blob)) return 'comparison_bars';
  if (/\b(process|step|stage|timeline|ancient|egypt|pyramid|tomb|century|history)\b|süreç|adım|aşama|antik|mısır|piramit|tarih|köken/i.test(blob)) return 'process_timeline';
  if (/\b(water|moisture|evaporat|sugar|crystal|drop|liquid|enzyme|chemistry)\b|suyu|nem|buhar|şeker|damla|enzim|kimya/i.test(blob)) return 'water_molecule';
  if (/\b(eye|see|illusion|frequency|focus|attention|notice|filter|pattern)\b|göz|görm|illüzyon|frekans|odak|dikkat|fark|filtre|algı/i.test(blob)) return 'eye_perception';
  if (/\b(brain|mind|neuron|memory|cognitive)\b|beyin|beyni|zihin|nöron|hafıza/i.test(blob)) return 'brain_signal';
  if (/\b(clock|time|timer|second|minute)\b|saat|zaman|saniye/i.test(blob)) return 'clock_anim';
  if (/\b(idea|bulb|lightbulb|spark|insight)\b|ampul|fikir/i.test(blob)) return 'lightbulb';
  if (/\b(word|language|speech|persua|dialogue|quote|bubble)\b|kelime|ikna|iletişim|diyalog|balon/i.test(blob)) return 'word_speech';
  if (/\b(wave|voice|sound|talk|hear)\b|sesi|konuşma|dalga|duy/i.test(blob)) return 'sound_waves';
  if (/\b(mechanism|system|engine|gear|loop|switch|instant|automatic)\b|mekanizma|sistem|çark|döngü|otomatik|anında/i.test(blob)) return 'spark_gear';
  return 'smart_emblem';
}

function inferActionTags(text, index, total, calloutBadge, lang) {
  const isTr = detectLanguage(text, lang) === 'tr';
  const s = String(text || '');
  const tags = [];
  const badge = String(calloutBadge || '').trim();
  if (/\b(myth|efsane|yanlış|false|trap|tuzak|trick|kandır|illusion|yanılgı|danger|uyarı|warning|stop)\b/i.test(s)) {
    tags.push({ text: badge || (isTr ? 'YANILGI' : 'MYTH'), kind: 'warning' });
    if (/\b(fact|gerçek|truth|actually|aslında)\b/i.test(s)) {
      tags.push({ text: isTr ? 'GERÇEK' : 'FACT', kind: 'result' });
    }
  } else if (/\b(result|sonuç|therefore|demek ki|so |cause|etki|saves|protects|calms|slows|korur|sağlar)\b/i.test(s) || index === total - 1) {
    tags.push({ text: badge || (isTr ? 'SONUÇ' : 'RESULT'), kind: 'result' });
  } else if (/\b(how|nasıl|step|adım|then|sonra|next|shifts|triggers|değiş|çeker|yönlendir)\b/i.test(s)) {
    tags.push({ text: badge || (isTr ? 'YÖNLENDİRME' : 'HOW IT WORKS'), kind: 'direction' });
  } else {
    tags.push({ text: badge || (isTr ? `SAHNE 0${index + 1}` : `SCENE 0${index + 1}`), kind: 'status' });
  }
  return tags.slice(0, 2);
}

const VISUAL_COOLDOWN_VIDEOS = 15;
const MAX_VISUAL_HISTORY = 30;

function normalizeVisualElementKey(raw) {
  const s = String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9çğıöşü]+/gi, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48);
  if (!s || s === 'character' || s === 'smart_emblem' || s === 'none' || s === 'null' || s === 'undefined') return '';
  return s;
}

function visualHistoryFile(explicitPath) {
  return explicitPath || process.env.VISUAL_UNIQUENESS_FILE || path.join(__dirname, 'data', 'visual-uniqueness-history.json');
}

function readVisualHistory(explicitPath) {
  try {
    const raw = JSON.parse(fs.readFileSync(visualHistoryFile(explicitPath), 'utf8'));
    return Array.isArray(raw) ? raw.slice(-MAX_VISUAL_HISTORY) : [];
  } catch {
    return [];
  }
}

function getBannedVisualElements(cooldownVideos, explicitPath) {
  const limit = Math.max(1, Number(cooldownVideos) || VISUAL_COOLDOWN_VIDEOS);
  const history = readVisualHistory(explicitPath).slice(-limit);
  const seen = new Set();
  for (const row of history) {
    if (!row || typeof row !== 'object') continue;
    const rawList = [
      ...(Array.isArray(row.visualElements) ? row.visualElements : []),
      ...(Array.isArray(row.motifs) ? row.motifs : [])
    ];
    for (const item of rawList) {
      const k = normalizeVisualElementKey(item);
      if (k) seen.add(k);
    }
  }
  return [...seen];
}

function recordVisualHistory(entry, explicitPath) {
  try {
    const file = visualHistoryFile(explicitPath);
    const list = readVisualHistory(explicitPath);
    const cleanMotifs = [...new Set((Array.isArray(entry.motifs) ? entry.motifs : []).map(normalizeVisualElementKey).filter(Boolean))].slice(0, 16);
    const cleanVisuals = [...new Set([
      ...(Array.isArray(entry.visualElements) ? entry.visualElements : []),
      ...cleanMotifs
    ].map(normalizeVisualElementKey).filter(Boolean))].slice(0, 32);
    list.push({
      at: new Date().toISOString(),
      channel: String(entry.channel || ''),
      topic: String(entry.topic || '').slice(0, 140),
      preset: String(entry.preset || ''),
      texture: String(entry.texture || ''),
      characterVariant: String(entry.characterVariant || ''),
      layoutArchetype: String(entry.layoutArchetype || ''),
      formatArchetype: String(entry.formatArchetype || ''),
      highlightStyle: String(entry.highlightStyle || ''),
      motifs: cleanMotifs,
      visualElements: cleanVisuals
    });
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(list.slice(-MAX_VISUAL_HISTORY), null, 2), 'utf8');
  } catch {
    // Non-fatal history persistence
  }
}

function recordUsedVisualElements(elements, opts) {
  const options = opts && typeof opts === 'object' ? opts : {};
  const clean = [...new Set((Array.isArray(elements) ? elements : []).map(normalizeVisualElementKey).filter(Boolean))].slice(0, 32);
  if (!clean.length) return clean;
  try {
    const file = visualHistoryFile(options.historyFile);
    const list = readVisualHistory(options.historyFile);
    const nowMs = Date.now();
    const ch = String(options.channel || '').trim().toLowerCase();
    const last = list.length ? list[list.length - 1] : null;
    const lastMs = last && last.at ? Date.parse(last.at) : 0;
    const mergeIntoLatest = Boolean(
      options.mergeLatest !== false &&
      last &&
      Number.isFinite(lastMs) &&
      (nowMs - lastMs) < 10 * 60 * 1000 &&
      (!ch || !last.channel || String(last.channel).trim().toLowerCase() === ch) &&
      (!last.visualElements || last.visualElements.length === 0 || options.topic && last.topic === String(options.topic).slice(0, 140))
    );
    if (mergeIntoLatest) {
      const merged = [...new Set([
        ...(Array.isArray(last.visualElements) ? last.visualElements : []),
        ...(Array.isArray(last.motifs) ? last.motifs : []),
        ...clean
      ].map(normalizeVisualElementKey).filter(Boolean))].slice(0, 32);
      last.visualElements = merged;
      last.motifs = merged.slice(0, 16);
      if (options.topic && !last.topic) last.topic = String(options.topic).slice(0, 140);
    } else {
      list.push({
        at: new Date().toISOString(),
        channel: String(options.channel || ''),
        topic: String(options.topic || '').slice(0, 140),
        preset: String(options.preset || ''),
        texture: String(options.texture || ''),
        characterVariant: String(options.characterVariant || ''),
        layoutArchetype: String(options.layoutArchetype || ''),
        formatArchetype: String(options.formatArchetype || ''),
        highlightStyle: String(options.highlightStyle || ''),
        motifs: clean.slice(0, 16),
        visualElements: clean
      });
    }
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(list.slice(-MAX_VISUAL_HISTORY), null, 2), 'utf8');
  } catch {
    // Non-fatal history persistence
  }
  return clean;
}

function inferFormatArchetypeFromTopic(text, channel) {
  const s = String(text || '').toLowerCase();
  const ch = String(channel || '').toLowerCase();
  if (/\b(myth|false|wrong|efsane|yanlış|gerçek)\b/i.test(s) || ch === 'epoch') return 'myth_vs_fact';
  if (/\b(copy[- ]line|study|experiment|favor|request|because|a\/b|deney|ikna)\b/i.test(s)) return 'ab_experiment';
  if (/\b(\d+\s*%|percent|two percent|twenty percent|sixty|ninety|ratio|yüzde|oran)\b/i.test(s)) return 'number_shock';
  if (/\b(three|3\s+steps|step\s+1|first.*second|üç\s+adım|adım)\b/i.test(s)) return 'three_steps';
  if (/\b(before|after|reset|pause|transform|önce|sonra|dönüşüm)\b/i.test(s)) return 'before_after';
  return 'question_answer';
}

function lastFormatArchetypeForChannel(channel, explicitPath) {
  const ch = String(channel || '').trim().toLowerCase();
  const list = readVisualHistory(explicitPath);
  for (let i = list.length - 1; i >= 0; i--) {
    const row = list[i];
    if (row && String(row.channel || '').trim().toLowerCase() === ch && row.formatArchetype) {
      return String(row.formatArchetype);
    }
  }
  return '';
}

function isFormatArchetypeRepeated(channel, formatArchetype, explicitPath) {
  const cur = String(formatArchetype || '').trim().toLowerCase();
  if (!cur) return false;
  const last = lastFormatArchetypeForChannel(channel, explicitPath);
  return Boolean(last && last === cur);
}

function channelPalettePool(channel, palettesPerChannel) {
  const allPresets = Object.keys(THEME_PRESETS);
  const limit = Number(palettesPerChannel);
  if (!Number.isFinite(limit) || limit >= allPresets.length) return allPresets;
  const ch = String(channel || 'therapy').trim().toLowerCase();
  const fam = CHANNEL_PALETTE_FAMILIES[ch] || CHANNEL_PALETTE_FAMILIES.therapy;
  return fam.slice(0, Math.max(2, Math.min(fam.length, Math.round(limit))));
}

function pickUniqueVisualIdentity({
  basePresetId,
  combinedText,
  channel,
  variationSeed,
  enforceUnique,
  historyFile,
  explicitCharacter,
  explicitLayout,
  explicitFormatArchetype,
  palettesPerChannel,
  formatArchetypeLock
}) {
  const cfg = docConfig.loadDocConfig();
  const palLimit = palettesPerChannel !== undefined ? palettesPerChannel : cfg.palettes_per_channel;
  const lockFormat = formatArchetypeLock !== undefined ? Boolean(formatArchetypeLock) : cfg.format_archetype_lock;
  const allowedPresets = channelPalettePool(channel, palLimit);
  const seedKey = `${variationSeed || ''}|${channel || ''}|${combinedText || ''}`;
  const h = hashTopicStr(seedKey);

  const history = enforceUnique ? readVisualHistory(historyFile) : [];
  const last = history.length ? history[history.length - 1] : null;
  const recentPresets = new Set(history.slice(-3).map((e) => e.preset).filter(Boolean));
  const recentTextures = new Set(history.slice(-2).map((e) => e.texture).filter(Boolean));
  const recentArchetypes = new Set(history.slice(-2).map((e) => e.layoutArchetype).filter(Boolean));
  const recentMotifs = new Set(
    history.slice(-VISUAL_COOLDOWN_VIDEOS).flatMap((e) => [
      ...(Array.isArray(e.visualElements) ? e.visualElements : []),
      ...(Array.isArray(e.motifs) ? e.motifs : [])
    ]).map(normalizeVisualElementKey).filter(Boolean)
  );

  // 1) Theme preset: üretimde (enforceUnique veya açık palettesPerChannel) kanal başına PALETTES_PER_CHANNEL (4) marka tutarlılığı
  const applyChannelPaletteLimit = Boolean(enforceUnique || palettesPerChannel !== undefined);
  let presetId = applyChannelPaletteLimit
    ? (allowedPresets.includes(basePresetId) ? basePresetId : (allowedPresets[h % allowedPresets.length] || basePresetId))
    : basePresetId;
  if (enforceUnique && (recentPresets.has(presetId) || (last && last.preset === presetId))) {
    const freshInChannel = allowedPresets.filter((p) => !recentPresets.has(p));
    const fallbackInChannel = allowedPresets.filter((p) => !last || p !== last.preset);
    const pool = freshInChannel.length ? freshInChannel : (fallbackInChannel.length ? fallbackInChannel : Object.keys(THEME_PRESETS).filter((p) => !last || p !== last.preset));
    presetId = pool[h % pool.length] || basePresetId;
  }

  const preset = THEME_PRESETS[presetId] || THEME_PRESETS.dark_neon;

  // 2) Texture: never repeat last 2 textures and break dark tech_grid monotony
  let texture = preset.bg_texture;
  if (enforceUnique && (recentTextures.has(texture) || (last && last.texture === texture))) {
    const preferred = preset.is_dark
      ? ['mesh_gradient_studio', 'warm_paper_grain', 'organic_topography', 'aurora_glow', 'cinematic_spotlight', 'radial_rays', 'diagonal_prism_bands']
      : ['minimal_dot_canvas', 'soft_bokeh_clouds', 'diagonal_prism_bands', 'organic_topography', 'floating_bokeh', 'warm_paper_grain'];
    const freshTex = preferred.filter((tx) => !recentTextures.has(tx));
    texture = (freshTex.length ? freshTex : preferred)[(h >>> 3) % (freshTex.length ? freshTex.length : preferred.length)];
  }

  // 3) Character variant: strictly alternate across consecutive videos and diversify across channels/topics
  let characterVariant = CHARACTER_VARIANTS.includes(String(explicitCharacter || '').trim())
    ? String(explicitCharacter).trim()
    : '';
  if (!characterVariant) {
    if (enforceUnique && last && CHARACTER_VARIANTS.includes(last.characterVariant)) {
      characterVariant = last.characterVariant === 'classic_beanie' ? 'long_hair_glasses' : 'classic_beanie';
    } else {
      characterVariant = CHARACTER_VARIANTS[(h >>> 5) % CHARACTER_VARIANTS.length];
    }
  }

  // 4) Format arketipi varsayılan olarak kapalıdır: video tipi her halükarda Gemini'nin yazdığı storyboard'a göre ilerler.
  // Yalnızca açıkça formatArchetypeLock=true verilirse ardışık tekrar engelleyici format arketipi devreye girer.
  const lastChannelFmt = lastFormatArchetypeForChannel(channel, historyFile);
  let formatArchetype = lockFormat
    ? (FORMAT_ARCHETYPE_IDS.includes(String(explicitFormatArchetype || '').trim())
      ? String(explicitFormatArchetype).trim()
      : inferFormatArchetypeFromTopic(combinedText, channel))
    : 'gemini_storyboard';
  if (lockFormat && !explicitFormatArchetype && lastChannelFmt && formatArchetype === lastChannelFmt) {
    const freshFmts = FORMAT_ARCHETYPE_IDS.filter((f) => f !== lastChannelFmt);
    formatArchetype = freshFmts[(h >>> 4) % freshFmts.length] || formatArchetype;
  }
  const formatSpec = lockFormat ? (FORMAT_ARCHETYPES[formatArchetype] || FORMAT_ARCHETYPES.question_answer) : null;

  // 5) Layout archetype: format arketipi zorlaması olmadan özgün yerleşim ritmi
  let layoutArchetype = LAYOUT_ARCHETYPES.includes(String(explicitLayout || '').trim())
    ? String(explicitLayout).trim()
    : '';
  if (!layoutArchetype) {
    const preferredLayout = formatSpec ? formatSpec.layout : '';
    if (preferredLayout && LAYOUT_ARCHETYPES.includes(preferredLayout) && (!enforceUnique || !recentArchetypes.has(preferredLayout))) {
      layoutArchetype = preferredLayout;
    } else {
      const freshArch = enforceUnique ? LAYOUT_ARCHETYPES.filter((a) => !recentArchetypes.has(a)) : LAYOUT_ARCHETYPES;
      const pool = freshArch.length ? freshArch : LAYOUT_ARCHETYPES;
      layoutArchetype = pool[(h >>> 7) % pool.length];
    }
  }

  return {
    presetId,
    preset,
    texture,
    characterVariant,
    layoutArchetype,
    formatArchetype,
    formatSpec,
    formatArchetypeRepeated: Boolean(lockFormat && lastChannelFmt && lastChannelFmt === formatArchetype),
    recentPresets: [...recentPresets],
    recentTextures: [...recentTextures],
    recentMotifs: [...recentMotifs],
    lastCharacterVariant: last ? last.characterVariant : '',
    lastChannelFormatArchetype: lastChannelFmt
  };
}

function pickDistinctMotif(candidate, prevMotif, usedSet, index, avoidRecentSet) {
  const clean = String(candidate || '').trim();
  if (clean && clean !== 'smart_emblem' && clean !== prevMotif) {
    return clean;
  }
  const shift = (index * 3 + (avoidRecentSet ? avoidRecentSet.size : 0)) % DIVERSE_FALLBACK_MOTIFS.length;
  for (let pass = 0; pass < 2; pass++) {
    for (let offset = 0; offset < DIVERSE_FALLBACK_MOTIFS.length; offset++) {
      const pick = DIVERSE_FALLBACK_MOTIFS[(shift + offset) % DIVERSE_FALLBACK_MOTIFS.length];
      if (pick !== prevMotif && !usedSet.has(pick) && (pass === 1 || !avoidRecentSet || !avoidRecentSet.has(pick))) {
        return pick;
      }
    }
  }
  const alt = DIVERSE_FALLBACK_MOTIFS[index % DIVERSE_FALLBACK_MOTIFS.length];
  return alt === prevMotif ? DIVERSE_FALLBACK_MOTIFS[(index + 1) % DIVERSE_FALLBACK_MOTIFS.length] : alt;
}

function pickSupportForHero(hero, stageLayout, index) {
  if (hero === 'cold_splash') return 'nerve_signal';
  if (hero === 'nerve_signal') return 'heart_pulse';
  if (hero === 'heart_pulse') return 'breath_lungs';
  if (hero === 'breath_lungs') return 'clock_anim';
  if (hero === 'bee_honey') return 'shield_protect';
  if (hero === 'eye_perception') return 'brain_signal';
  if (hero === 'brain_signal') return 'spark_gear';
  if (hero === 'magnet_focus') return 'scale_balance';
  if (stageLayout === 'split_showcase') return 'comparison_bars';
  const fallback = DIVERSE_FALLBACK_MOTIFS[(index + 3) % DIVERSE_FALLBACK_MOTIFS.length];
  return fallback === hero ? DIVERSE_FALLBACK_MOTIFS[(index + 4) % DIVERSE_FALLBACK_MOTIFS.length] : fallback;
}

function inferCharacterPose(text, index, total, emotion) {
  const s = String(text || '').toLowerCase();
  if (emotion === 'amazed' || /\b(shock|instant|sudden|surpris|wow|dive reflex|anında|şaşır|şok)\b/i.test(s)) {
    return 'amazed_raise';
  }
  if (emotion === 'calm' || /\b(calm|slow|heart|breath|relax|settle|peace|kalp|nefes|sakin|yavaş|rahat)\b/i.test(s)) {
    return 'calm_chest';
  }
  if (/\b(why|how|wonder|think|brain|nerve|signal|filter|neden|nasıl|düşün|beyin|sinir|algı)\b/i.test(s)) {
    return 'thinking_chin';
  }
  if (index === total - 1 || emotion === 'confident') {
    return 'explain_open';
  }
  return CHARACTER_POSES[index % CHARACTER_POSES.length];
}

/**
 * Konunun doğasına göre görsel dili belirler:
 * - Biyoloji, sağlık, sakinlik, psikoloji, doğa ve hikâye konularında yapay oyun/sistem/telemetri
 *   çubukları yerine doğal ve organik editöryal dil ('organic_editorial') kullanılır.
 * - Yalnızca gerçek sayısal veri, ekonomi, algoritma veya karşılaştırmalı ölçüm içeren
 *   sahnelerde veri odaklı vurgu ('data_spotlight') açılır.
 */
function detectVisualLanguage(topicText) {
  const s = String(topicText || '').toLowerCase();
  if (/\b(heart|pulse|cold|water|nerve|vagus|breath|lung|oxygen|sleep|dream|calm|stress|body|biology|health|honey|bee|brain|mind|memory|emotion|history|ancient)\b|kalp|soğuk|sinir|nefes|akciğer|uyku|sakin|stres|vücut|biyoloji|sağlık|bal|arı|beyin|zihin|tarih/i.test(s)) {
    return 'organic_editorial';
  }
  if (/\b(money|price|economy|profit|market|algorithm|percent|ratio|chart|traffic|speed)\b|ekonomi|fiyat|pazarlama|algoritma|yüzde|oran|grafik/i.test(s)) {
    return 'data_spotlight';
  }
  return 'organic_editorial';
}

function buildSceneMetric(motif, text, index, total, lang) {
  const isTr = detectLanguage(text, lang) === 'tr';
  const m = String(motif || '').trim();
  const numMatch = String(text || '').match(/\b(\d{1,4}(?:[.,]\d+)?\s*(?:%|x|bpm|s|sec|sn|dk|years?|yıl))\b/i);
  const detectedVal = numMatch ? numMatch[1].toUpperCase() : null;
  const visualLanguage = detectVisualLanguage(text);

  const byMotif = {
    cold_splash: isTr
      ? { label: 'SOĞUK SU ETKİSİ', value: detectedVal || 'DOĞAL REFLEKS', flow: ['SOĞUK SU', 'YÜZ TEMASI', 'REFLEKS'] }
      : { label: 'COLD WATER EFFECT', value: detectedVal || 'NATURAL REFLEX', flow: ['COLD WATER', 'FACE CONTACT', 'REFLEX'] },
    nerve_signal: isTr
      ? { label: 'YÜZ SİNİRİ YOLU', value: detectedVal || 'SİNİR İLETİMİ', flow: ['YÜZ ALGISI', 'SİNİR SİNYALİ', 'BEYİN'] }
      : { label: 'FACIAL NERVE PATH', value: detectedVal || 'NERVE SIGNAL', flow: ['FACE NERVES', 'NERVE SIGNAL', 'BRAIN'] },
    heart_pulse: isTr
      ? { label: 'KALP VE OKSİJEN', value: detectedVal || 'SAKİN RİTİM', flow: ['KALP ATIMI', 'YAVAŞLAMA', 'DENGE'] }
      : { label: 'HEART & OXYGEN', value: detectedVal || 'CALM RHYTHM', flow: ['HEARTBEAT', 'SLOWS DOWN', 'CALM'] },
    breath_lungs: isTr
      ? { label: 'NEFES VE OKSİJEN', value: detectedVal || 'DERİN NEFES', flow: ['DERİN NEFES', 'OKSİJEN', 'DINGİNLİK'] }
      : { label: 'BREATH & OXYGEN', value: detectedVal || 'DEEP BREATH', flow: ['DEEP BREATH', 'OXYGEN', 'STILLNESS'] },
    brain_signal: isTr
      ? { label: 'ZİHİN VE ALGI', value: detectedVal || 'ODAK AKIŞI', flow: ['UYARI', 'BEYİN YORUMU', 'TEPKİ'] }
      : { label: 'MIND & PERCEPTION', value: detectedVal || 'NEURAL FOCUS', flow: ['SENSE', 'BRAIN SIGNAL', 'RESPONSE'] },
    eye_perception: isTr
      ? { label: 'SEÇİCİ ALGI', value: detectedVal || 'GÖRSEL ODAK', flow: ['GÖRME', 'SEÇİCİ FİLTRE', 'FARKINDALIK'] }
      : { label: 'VISUAL PERCEPTION', value: detectedVal || 'SELECTIVE FOCUS', flow: ['SIGHT', 'MIND FILTER', 'AWARENESS'] },
    scale_balance: isTr
      ? { label: 'BEDEN DENGESİ', value: detectedVal || 'DOĞAL DENGE', flow: ['GERİLİM', 'TOPARLANMA', 'DENGE'] }
      : { label: 'BODY BALANCE', value: detectedVal || 'INNER BALANCE', flow: ['TENSION', 'RECOVERY', 'BALANCE'] },
    bee_honey: isTr
      ? { label: 'DOĞAL KORUMA', value: detectedVal || 'SAF DOĞA', flow: ['NEKTAR', 'DOĞAL ENZİM', 'KORUMA'] }
      : { label: 'NATURAL PRESERVATION', value: detectedVal || 'PURE NATURE', flow: ['NECTAR', 'ENZYME', 'PRESERVED'] },
    shield_protect: isTr
      ? { label: 'DOĞAL SAVUNMA', value: detectedVal || 'KORUYUCU ETKİ', flow: ['ETKEN', 'KORUMA', 'GÜVENLİ DENGE'] }
      : { label: 'NATURAL DEFENSE', value: detectedVal || 'PROTECTIVE SHIFT', flow: ['STRESSOR', 'PROTECTION', 'CALM'] },
    clock_anim: isTr
      ? { label: 'ZAMAN AKIŞI', value: detectedVal || 'ANLIK ETKİ', flow: ['BAŞLANGIÇ', 'DEĞİŞİM', 'SONUÇ'] }
      : { label: 'NATURAL TIMING', value: detectedVal || 'QUICK SHIFT', flow: ['MOMENT', 'SHIFT', 'CALM'] }
  };

  const step = Math.min(2, Math.floor((index / Math.max(1, total - 1)) * 2.4));
  if (byMotif[m]) {
    return Object.assign({}, byMotif[m], {
      real_stat: detectedVal || '',
      visual_language: visualLanguage,
      show_telemetry_bar: visualLanguage === 'data_spotlight' && Boolean(detectedVal),
      activeStep: step
    });
  }
  return isTr
    ? {
      label: 'ANLATIM AKIŞI',
      value: detectedVal || 'DOĞAL SÜREÇ',
      real_stat: detectedVal || '',
      visual_language: visualLanguage,
      show_telemetry_bar: visualLanguage === 'data_spotlight' && Boolean(detectedVal),
      flow: ['BAŞLANGIÇ', 'ETKİ', 'SONUÇ'],
      activeStep: step
    }
    : {
      label: 'STORY FLOW',
      value: detectedVal || 'KEY INSIGHT',
      real_stat: detectedVal || '',
      visual_language: visualLanguage,
      show_telemetry_bar: visualLanguage === 'data_spotlight' && Boolean(detectedVal),
      flow: ['START', 'EFFECT', 'INSIGHT'],
      activeStep: step
    };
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
  const lang = detectLanguage(combinedText, options.lang || (options.storyboard && options.storyboard.lang));

  const basePresetId = pickPresetForTopic(combinedText, channel);
  const enforceUnique = Boolean(options.enforceUnique || options.variationSeed || options.historyFile);
  const identity = pickUniqueVisualIdentity({
    basePresetId,
    combinedText,
    channel,
    variationSeed: options.variationSeed || '',
    enforceUnique,
    historyFile: options.historyFile,
    explicitCharacter: options.characterVariant || options.character_variant,
    explicitLayout: options.layoutArchetype || options.layout_archetype,
    explicitFormatArchetype: options.formatArchetype || options.format_archetype,
    palettesPerChannel: options.palettesPerChannel,
    formatArchetypeLock: options.formatArchetypeLock
  });
  const presetId = identity.presetId;
  const preset = identity.preset;
  const palette = Object.assign(
    {},
    ensureReadablePalette(Object.assign({}, preset, { bg_texture: identity.texture }), presetId),
    { highlight_style: pickHighlightStyleForTheme(presetId, `${combinedText}|${options.variationSeed || ''}`) }
  );

  const stageShift = hashTopicStr(`${presetId}|${identity.layoutArchetype}|${options.variationSeed || ''}`);
  const stageCycle = ['immersive_hero', 'floating_editorial', 'split_showcase', 'spotlight_focus'];
  const compCycle = ['kinetic_type_lead', 'hero_center_open', 'editorial_offset', 'focus_callout', 'split_versus'];
  const camCycle = ['slow_push_in', 'parallax_depth', 'gentle_drift_right', 'pulse_zoom', 'gentle_drift_left'];
  const sceneAccentCycle = [palette.accent_primary, palette.accent_secondary, palette.highlight_bg, palette.accent_primary];

  const count = Math.max(1, blocks.length || 5);
  const scenes = [];
  const usedHeroes = new Set();
  const avoidRecentMotifs = new Set(identity.recentMotifs);
  let prevHero = '';
  let prevPose = '';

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
    const rawHero = inferRichMotifFromText(txt);
    const hero = pickDistinctMotif(rawHero, prevHero, usedHeroes, i + (stageShift % 7), avoidRecentMotifs);
    usedHeroes.add(hero);
    prevHero = hero;

    const isComparison = /\b(vs|myth|fact|compare|efsane|gerçek|karşılaştır)\b/i.test(txt);
    const stageLayout = isComparison ? 'split_showcase' : stageCycle[(i + stageShift) % stageCycle.length];
    const compositionMode = isComparison ? 'split_versus' : compCycle[(i + (stageShift >>> 2)) % compCycle.length];
    const support = pickSupportForHero(hero, stageLayout, i + (stageShift % 5));
    const calloutBadge = inferCalloutBadge(txt, i, count, lang);
    const emotion = inferCharacterEmotion(txt, i, count);
    let pose = inferCharacterPose(txt, i, count, emotion);
    if (pose === prevPose) {
      pose = CHARACTER_POSES[(i + 1 + (stageShift % 3)) % CHARACTER_POSES.length];
    }
    prevPose = pose;
    const sceneMetric = buildSceneMetric(hero, txt, i, count, lang);

    scenes.push({
      index: i,
      stage_layout: stageLayout,
      composition_mode: compositionMode,
      camera_motion: camCycle[(i + (stageShift >>> 3)) % camCycle.length],
      scene_accent: sceneAccentCycle[i % sceneAccentCycle.length],
      scene_bg_tint: i % 2 === 0 ? palette.bg_primary : palette.bg_secondary,
      hero_motif: hero,
      support_motif: support,
      character_variant: identity.characterVariant,
      character_emotion: emotion,
      character_pose: pose,
      scene_metric: sceneMetric,
      callout_badge: calloutBadge,
      action_tags: inferActionTags(txt, i, count, calloutBadge, lang),
      visual_focus_note: `${preset.label} (${identity.layoutArchetype}) atmosferinde şablonsuz ${compositionMode} sahne kurgusu.`
    });
  }

  const result = {
    version: '1.1',
    generated_at: new Date().toISOString(),
    source: 'local_art_director',
    lang,
    theme_preset: presetId,
    theme_label: preset.label,
    character_variant: identity.characterVariant,
    layout_archetype: identity.layoutArchetype,
    format_archetype: identity.formatArchetype,
    format_spec: identity.formatSpec,
    format_archetype_repeated: identity.formatArchetypeRepeated,
    atmosphere_rationale: `Konu ve anti-tekrar benzersizlik motoruna göre ${preset.label} renk paleti, ${palette.bg_texture} arka planı, ${identity.characterVariant} karakteri, ${identity.formatArchetype} format arketipi ve ${identity.layoutArchetype} yerleşim ritmi seçildi.`,
    palette,
    scenes
  };
  if (options.recordUnique) {
    recordVisualHistory({
      channel,
      preset: presetId,
      texture: palette.bg_texture,
      characterVariant: identity.characterVariant,
      layoutArchetype: identity.layoutArchetype,
      formatArchetype: identity.formatArchetype,
      highlightStyle: palette.highlight_style,
      motifs: scenes.map((s) => s.hero_motif)
    }, options.historyFile);
  }
  return result;
}

function buildArtDirectorPrompt(topic, blocks, channel, lang, uniquenessHints) {
  const isTr = detectLanguage(topic, lang) === 'tr';
  const hints = uniquenessHints || {};
  const sceneLines = blocks.map((b, i) => {
    const txt = String(b.narration || b.narration_excerpt || (b.text_layers && b.text_layers.body_text) || '').trim();
    return `${i}. "${txt}"`;
  }).join('\n');

  const avoidLines = [];
  if (hints.recentPresets && hints.recentPresets.length) {
    avoidLines.push(`- YASAKLI TEKRAR TEMALARI (son videolarda kullanıldı, bunları SEÇME): ${hints.recentPresets.join(', ')}`);
  }
  if (hints.recentTextures && hints.recentTextures.length) {
    avoidLines.push(`- YASAKLI TEKRAR DOKULARI (son videolarda kullanıldı, bunları SEÇME): ${hints.recentTextures.join(', ')}`);
  }
  if (hints.lastCharacterVariant) {
    avoidLines.push('- KARAKTER KURALI: Karakter kullanılacaksa DAİMA modern uzun saçlı ve gözlüklü karakteri ("long_hair_glasses") kullan; eski bereli karakteri ("classic_beanie") KULLANMA!');
  }
  if (hints.recentMotifs && hints.recentMotifs.length) {
    avoidLines.push(`- 15 VİDEO YASAKLI GÖRSEL ÖGELERİ (son ${VISUAL_COOLDOWN_VIDEOS} videoda kullanıldı — HİÇBİRİNİ TEKRAR SEÇME!): ${hints.recentMotifs.slice(0, 60).join(', ')}`);
  }

  return [
    'Sen üst düzey bir kısa dikey video (Reels/Shorts/TikTok) Görsel Sanat Yönetmeni ve Motion Graphics yönetmenisin.',
    `Kanal: ${channel} | Dil: ${isTr ? 'Türkçe (tr)' : 'English (en)'} | Konu: ${topic || '(sahnelerden çıkar)'}`,
    '',
    'KESİN ANTI-KOPYA VE ÖZGÜNLÜK KURALLARI:',
    '- İki video arasında görsel/yapısal kopya hissi KESİNLİKLE YASAKTIR! Her videoyu sıfırdan, kendi atmosferi, kendi renk hikâyesi, kendi görsel metaforları ve kendi sahne ritmiyle kurgula.',
    '- Her videoda aynı koyu ızgara (tech_grid) arka planını ve aynı 7-8 ikonu (sürekli beyin/nöron/kalp/terazi/ampul/saat/gösterge dizilimi) döndürme!',
    ...avoidLines,
    '- 18 zengin tema önayarından konunun ruhuna en uygun ve taze olanı seç (koyu, açık, sıcak, soğuk, minimal, editorial çeşitlendir):',
    `  * ${Object.keys(THEME_PRESETS).join(', ')}`,
    `- character_variant: karakter kullanılacaksa DAİMA modern uzun saçlı ve gözlüklü anlatıcıyı ("long_hair_glasses") seç; eski bereli karakteri ("classic_beanie") KULLANMA.`,
    `- SIFIR ALAKASIZ GÖRSEL KURALI (TÜM KANALLARDA ZORUNLU): Senaryoda gerçekten geçmeyen kahve fincanı (coffee_steam), gezegen (cosmos_space), kar tanesi (cold_splash), megafon (megaphone_voice), satranç (chess_strategy) gibi alakasız semboller ASLA seçme! Ahtapot/okyanus/biyoloji/evrim konularında octopus_creature, three_hearts, gills_ocean, tentacle_neurons, ocean_deep, dna_evolution; el eklemi/sinovyal sıvı/röntgen/klinik çalışma/60 yıl konularında hand_joint, synovial_bubbles, xray_compare, clinical_study, calendar_years kullan.`,
    `- YAPAY META ETİKET YASAĞI: callout_badge ve action_tags içine ASLA "TRIGGER WORD", "KEY WORD", "SENSORY", "AUTONOMY" gibi kopuk/yapay meta etiketler yazma.`,
    `- layout_archetype: sahne yerleşim ritmini her videoda değiştir (${LAYOUT_ARCHETYPES.join(', ')}).`,
    `- palette.highlight_style: vurgulanan kelimelerin görünüm stilini senaryoya göre çeşitlendir (${HIGHLIGHT_STYLES.join(', ')}). Her videoda aynı vurgu kutusunu tekrarlama!`,
    `- bg_texture seçenekleri: ${BG_TEXTURES.join(', ')} (editorial_waves yalnızca su/dalga/nefes/doğa akışı gerektiğinde seçilsin; tech_grid varsayılan değildir!).`,
    '- TEK SEFER GİRİŞ & KENARA KAYDIRARAK BAĞLAM KURMA: Aynı cümle veya sahne içinde bir grafik (ör. kalp atış grafiği) iki kez geçiyorsa onu ekrandan silip tekrar getirme! Mevcut grafiği ekranın bir tarafına (sola) kaydır, yeni gelecek ögeyi diğer tarafa (sağa) yerleştir ve ikisini yönlü bağlam okuyla (connects_from / relation_label) bağla.',
    `- KESİN 15 VİDEO & VİDEO İÇİ SIFIR TEKRAR KURALI: Bir kez kullanılan hiçbir grafik/öge aynı videonun içinde ikinci kez yeniden oluşturulamaz ve en az ${VISUAL_COOLDOWN_VIDEOS} video boyunca başka bir videoda da tekrar kullanılamaz!`,
    '- KARAKTER ANA ANLATICI EKSENİDİR: Karakteri süs gibi kenara koyma; her sahnede görselleri işaret eden, açıklayan ve kavramlar arası bağı kuran canlı anlatıcı olarak konumlandır.',
    '- ESNEK KURGU VE KURALLARI MANTIKLI ÇİĞNEME YETKİSİ: Hikâye bütünlüğü gerektiriyorsa katı şablon veya tek tip yerleşim kalıplarını mantıklı şekilde esnetip/çiğneyip videoyu baştan sona tek bir görsel akış olarak yeniden kurgulayabilirsin (creative_override içine not düş). Yalnızca altyazı okunabilirliğini ve Reels/Shorts/TikTok sağ-alt güvenli alanlarını kesinlikle koru.',
    '- SABİT KUTU ŞABLONUNDAN KAÇIN! Her sahne için özgür composition_mode çeşitlendir (ardışık aynı yerleşime düşme): hero_center_open, kinetic_type_lead, split_versus, editorial_offset, focus_callout.',
    '- Her sahne için stage_layout: immersive_hero, split_showcase, floating_editorial, spotlight_focus.',
    `- DİL KURALI (KRİTİK): Video dili ${isTr ? 'TÜRKÇE' : 'İNGİLİZCE'}. Tüm callout_badge ve action_tags metinleri %100 ${isTr ? 'Türkçe' : 'İngilizce'} olmalı; kesinlikle başka dilden etiket karıştırma!`,
    '- action_tags: sahne aksiyonuna eşlik eden 1-2 kısa etiket ({ text: "max 16 karakter", kind: "status|warning|result|direction" }).',
    '- camera_motion seçenekleri: slow_push_in, gentle_drift_left, gentle_drift_right, parallax_depth, pulse_zoom.',
    '- character_emotion seçenekleri: curious, amazed, focused, calm, confident (sahnenin duygusuna göre değiştir).',
    '- hero_motif ve support_motif için konuya tam uyan ve ARDIŞIK SAHNELERDE TEKRARLAMAYAN taze motif seç (asla smart_emblem kullanma): octopus_creature, three_hearts, gills_ocean, tentacle_neurons, dna_evolution, ocean_deep, book_pages, compass_map, hourglass_sand, mirror_reflection, coffee_steam, seed_sprout, prism_light, chess_strategy, megaphone_voice, battery_charge, mountain_peak, puzzle_connect, finger_tap, pen_write, lock_unlock, phone_screen, gauge_counter, versus_split, cold_splash, nerve_signal, breath_lungs, magnet_focus, scale_balance, spark_gear, heart_pulse, cosmos_space, money_growth, sleep_moon, traffic_scene, bee_honey, honeycomb, shield_protect, comparison_bars, process_timeline, water_molecule, eye_perception, brain_signal, clock_anim, lightbulb, word_speech, sound_waves, character, arrow, badge.',
    `- callout_badge en fazla 2-3 kelimelik (max 16 karakter) vurucu görsel rozet olsun (${isTr ? 'ör. "RİTİM SENKRONU", "%99 ETKİ", "SOĞUK REFLEKS"' : 'e.g. "COLD REFLEX", "NERVE SIGNAL", "HEART SYNC"'}).`,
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
  const apiKey = String(options.apiKey || options.geminiApiKey || '').trim();
  const askJson = typeof options.askJson === 'function' ? options.askJson : null;
  const blocks = Array.isArray(options.storyboard && options.storyboard.blocks)
    ? options.storyboard.blocks
    : (Array.isArray(options.scenes) ? options.scenes : []);
  if (!apiKey || !askJson || !blocks.length) {
    return buildLocalArtDirection(options);
  }

  // Fallback without prematurely writing history before Gemini runs
  const fallback = buildLocalArtDirection(Object.assign({}, options, { recordUnique: false }));
  const enforceUnique = Boolean(options.enforceUnique || options.variationSeed || options.historyFile);
  const channel = String(options.channel || 'therapy').toLowerCase();
  const lang = fallback.lang || detectLanguage(options.topic || '', options.lang);
  const topic = String(options.topic || (options.storyboard && options.storyboard.topic) || '').trim();
  const history = enforceUnique ? readVisualHistory(options.historyFile) : [];
  const last = history.length ? history[history.length - 1] : null;
  const uniquenessHints = {
    recentPresets: [...new Set(history.slice(-3).map((e) => e.preset).filter(Boolean))],
    recentTextures: [...new Set(history.slice(-2).map((e) => e.texture).filter(Boolean))],
    recentMotifs: enforceUnique ? getBannedVisualElements(VISUAL_COOLDOWN_VIDEOS, options.historyFile) : [],
    lastCharacterVariant: last ? last.characterVariant : ''
  };

  try {
    const raw = await askJson(apiKey, buildArtDirectorPrompt(topic, blocks, channel, lang, uniquenessHints), ART_DIRECTION_SCHEMA);
    if (!raw || typeof raw !== 'object') {
      if (options.recordUnique) {
        recordVisualHistory({
          channel,
          preset: fallback.theme_preset,
          texture: fallback.palette && fallback.palette.bg_texture,
          characterVariant: fallback.character_variant,
          layoutArchetype: fallback.layout_archetype,
          highlightStyle: fallback.palette && fallback.palette.highlight_style,
          motifs: fallback.scenes.map((s) => s.hero_motif)
        }, options.historyFile);
      }
      return fallback;
    }

    let presetId = THEME_PRESETS[String(raw.theme_preset || '').trim()]
      ? String(raw.theme_preset).trim()
      : fallback.theme_preset;
    // Anti-copy guard: if enforceUnique is active and Gemini still repeated the exact previous video's preset, shift to fresh fallback preset
    if (enforceUnique && uniquenessHints.recentPresets.includes(presetId)) {
      presetId = fallback.theme_preset;
    }
    const preset = THEME_PRESETS[presetId] || THEME_PRESETS.dark_neon;
    const basePalette = ensureReadablePalette(raw.palette, presetId);
    if (enforceUnique && uniquenessHints.recentTextures.includes(basePalette.bg_texture)) {
      basePalette.bg_texture = fallback.palette.bg_texture;
    }
    const vividHl = resolveVividHighlight(
      basePalette.highlight_bg,
      basePalette.bg_primary,
      basePalette.bg_secondary,
      basePalette.is_dark,
      preset
    );
    const palette = Object.assign({}, basePalette, vividHl, {
      highlight_style: pickHighlightStyleForTheme(presetId, topic, raw.palette && raw.palette.highlight_style)
    });

    let characterVariant = CHARACTER_VARIANTS.includes(String(raw.character_variant || '').trim())
      ? String(raw.character_variant).trim()
      : fallback.character_variant;
    if (enforceUnique && uniquenessHints.lastCharacterVariant && characterVariant === uniquenessHints.lastCharacterVariant) {
      characterVariant = fallback.character_variant;
    }
    const layoutArchetype = LAYOUT_ARCHETYPES.includes(String(raw.layout_archetype || '').trim())
      ? String(raw.layout_archetype).trim()
      : fallback.layout_archetype;

    const rawScenes = Array.isArray(raw.scenes) ? raw.scenes : [];
    const usedHeroes = new Set();
    const avoidRecentMotifs = new Set(uniquenessHints.recentMotifs);
    let prevHero = '';

    const scenes = fallback.scenes.map((fbScene, i) => {
      const g = rawScenes.find((item) => Number(item && item.index) === i) || rawScenes[i] || null;
      if (!g || typeof g !== 'object') {
        prevHero = fbScene.hero_motif;
        usedHeroes.add(prevHero);
        return Object.assign({}, fbScene, { character_variant: characterVariant });
      }
      const stageLayout = STAGE_LAYOUTS.includes(String(g.stage_layout || '').trim())
        ? String(g.stage_layout).trim()
        : fbScene.stage_layout;
      const compositionMode = COMPOSITION_MODES.includes(String(g.composition_mode || '').trim())
        ? String(g.composition_mode).trim()
        : fbScene.composition_mode;
      const cameraMotion = CAMERA_MOTIONS.includes(String(g.camera_motion || '').trim())
        ? String(g.camera_motion).trim()
        : fbScene.camera_motion;
      const sceneAccent = pickHighContrastColor(
        g.scene_accent,
        palette.bg_primary,
        palette.bg_secondary,
        3.4,
        2.8,
        [fbScene.scene_accent, palette.accent_primary, palette.accent_secondary, '#FACC15']
      );
      const sceneTint = isValidHex(g.scene_bg_tint) ? g.scene_bg_tint : fbScene.scene_bg_tint;

      const rawHero = String(g.hero_motif || '').trim();
      const heroMotif = pickDistinctMotif(rawHero || fbScene.hero_motif, prevHero, usedHeroes, i, avoidRecentMotifs);
      usedHeroes.add(heroMotif);
      prevHero = heroMotif;

      const rawSupport = String(g.support_motif || '').trim();
      const rawSupportNorm = normalizeVisualElementKey(rawSupport);
      const supportBlocked = !rawSupport || rawSupport === 'smart_emblem' || rawSupport === heroMotif || usedHeroes.has(rawSupport) || (avoidRecentMotifs && avoidRecentMotifs.has(rawSupportNorm));
      const supportMotif = !supportBlocked
        ? rawSupport
        : pickDistinctMotif(fbScene.support_motif !== heroMotif ? fbScene.support_motif : pickSupportForHero(heroMotif, stageLayout, i), heroMotif, usedHeroes, i + 7, avoidRecentMotifs);
      if (supportMotif) usedHeroes.add(supportMotif);

      const rawEmotion = String(g.character_emotion || '').trim();
      const characterEmotion = CHARACTER_EMOTIONS.includes(rawEmotion) ? rawEmotion : fbScene.character_emotion;
      const characterPose = fbScene.character_pose || CHARACTER_POSES[i % CHARACTER_POSES.length];
      const sceneMetric = buildSceneMetric(heroMotif, (blocks[i] && (blocks[i].narration || blocks[i].narration_excerpt)) || '', i, fallback.scenes.length, lang);

      const rawBadge = String(g.callout_badge || '').replace(/\s+/g, ' ').trim().slice(0, 18);
      const badge = (rawBadge && !(lang === 'en' && hasTurkishChars(rawBadge))) ? rawBadge : fbScene.callout_badge;

      const rawTags = Array.isArray(g.action_tags) ? g.action_tags : [];
      const cleanTags = rawTags
        .filter((tg) => tg && String(tg.text || '').trim())
        .filter((tg) => !(lang === 'en' && hasTurkishChars(tg.text)))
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
        character_variant: characterVariant,
        character_emotion: characterEmotion,
        character_pose: characterPose,
        scene_metric: sceneMetric,
        callout_badge: badge,
        action_tags: cleanTags.length ? cleanTags : fbScene.action_tags,
        visual_focus_note: String(g.visual_focus_note || fbScene.visual_focus_note).trim()
      };
    });

    const result = {
      version: '1.1',
      generated_at: new Date().toISOString(),
      source: 'gemini_art_director',
      lang,
      theme_preset: presetId,
      theme_label: preset.label,
      character_variant: characterVariant,
      layout_archetype: layoutArchetype,
      format_archetype: fallback.format_archetype,
      format_spec: fallback.format_spec,
      format_archetype_repeated: fallback.format_archetype_repeated,
      atmosphere_rationale: String(raw.atmosphere_rationale || fallback.atmosphere_rationale).trim(),
      creative_override: {
        allow_rule_flex: raw.creative_override ? raw.creative_override.allow_rule_flex !== false : true,
        layout_freedom_note: String((raw.creative_override && raw.creative_override.layout_freedom_note) || 'Holistic story-first visual direction within platform safe zones').trim().slice(0, 200),
        persistent_anchor_motif: String((raw.creative_override && raw.creative_override.persistent_anchor_motif) || (scenes[0] && scenes[0].hero_motif) || '').trim(),
        character_guide_strategy: String((raw.creative_override && raw.creative_override.character_guide_strategy) || 'Narrator character actively points to and connects visuals across scenes').trim().slice(0, 180)
      },
      palette,
      scenes
    };
    if (options.recordUnique) {
      recordVisualHistory({
        channel,
        preset: presetId,
        texture: palette.bg_texture,
        characterVariant,
        layoutArchetype,
        formatArchetype: fallback.format_archetype,
        highlightStyle: palette.highlight_style,
        motifs: scenes.map((s) => s.hero_motif)
      }, options.historyFile);
    }
    return result;
  } catch {
    if (options.recordUnique) {
      recordVisualHistory({
        channel,
        preset: fallback.theme_preset,
        texture: fallback.palette && fallback.palette.bg_texture,
        characterVariant: fallback.character_variant,
        layoutArchetype: fallback.layout_archetype,
        highlightStyle: fallback.palette && fallback.palette.highlight_style,
        motifs: fallback.scenes.map((s) => s.hero_motif)
      }, options.historyFile);
    }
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
  CREATIVE_DIRECTOR_PRINCIPLES,
  FORMAT_ARCHETYPES,
  FORMAT_ARCHETYPE_IDS,
  CHANNEL_PALETTE_FAMILIES,
  CHARACTER_VARIANTS,
  LAYOUT_ARCHETYPES,
  HIGHLIGHT_STYLES,
  THEME_PRESETS,
  BG_TEXTURES,
  STAGE_LAYOUTS,
  COMPOSITION_MODES,
  ACTION_TAG_KINDS,
  CHARACTER_EMOTIONS,
  CHARACTER_POSES,
  DIVERSE_FALLBACK_MOTIFS,
  CAMERA_MOTIONS,
  ART_DIRECTION_SCHEMA,
  VISUAL_COOLDOWN_VIDEOS,
  normalizeVisualElementKey,
  getBannedVisualElements,
  recordUsedVisualElements,
  readVisualHistory,
  recordVisualHistory,
  inferFormatArchetypeFromTopic,
  lastFormatArchetypeForChannel,
  isFormatArchetypeRepeated,
  channelPalettePool,
  pickUniqueVisualIdentity,
  detectLanguage,
  detectVisualLanguage,
  inferCharacterEmotion,
  inferCharacterPose,
  buildSceneMetric,
  contrastRatio,
  resolveVividHighlight,
  pickHighlightStyleForTheme,
  ensureReadablePalette,
  pickPresetForTopic,
  inferCalloutBadge,
  inferRichMotifFromText,
  inferActionTags,
  buildLocalArtDirection,
  buildArtDirectorPrompt,
  directVisualArt,
  saveArtDirection
};
