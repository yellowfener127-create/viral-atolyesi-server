/**
 * Belgesel hattının bayrakları.
 * Varsayılan yol reçetedeki v2 iş klasörüdür.
 * STORY_PIPELINE=v1 ve OUTPUT_LAYOUT=legacy eski üretimi çalıştırır.
 */
const STYLE_SUFFIX = Object.freeze({
  epoch: ', period documentary photograph, natural light for that place and hour, realistic muted colors, no neon, no candy colors, no cartoon saturation, hyper-realistic, film grain',
  chaos: ', cinematic documentary photograph, light that matches the place and the hour, realistic muted colors, no neon, no candy colors, no cartoon saturation, hyper-realistic, film grain',
  therapy: ', restrained documentary photograph, natural or clinical light that matches the room, realistic muted colors, no neon, no candy colors, no cartoon saturation, hyper-realistic, film grain'
});

const DOC_CONFIG = Object.freeze({
  STORY_PIPELINE: 'v2',
  OUTPUT_LAYOUT: 'jobs',
  CHAOS_SOURCE: 'reddit_premise',
  shots_per_scene: 1,
  image_count: 9,
  layout: 'fullbleed',
  subtitles: 'ass',
  loudnorm: true,
  grade_gamma: 1.06,
  grain: 3,
  TTS_MODEL: 'eleven_multilingual_v2',
  duration_range: Object.freeze({
    epoch: Object.freeze([24, 70]),
    chaos: Object.freeze([14, 70]),
    therapy: Object.freeze([24, 70])
  }),
  duration_aim: Object.freeze([40, 50]),
  word_target: Object.freeze({ aimMin: 80, aimMax: 90, acceptMin: 60, acceptMax: 140 }),
  STYLE_SUFFIX,
  safe_area: Object.freeze({
    top: 250,
    bottom: 450,
    right: 120,
    captionYMin: 1100,
    captionYMax: 1270
  }),
  music_volume: 0.05,
  hard_max_duration: 70,
  reel_true_event: true,
  hook_max_words: 16,
  hook_max_sec: 4.5,
  name_policy: 'first_name',
  sensitive_hook: 'soft',
  infographic_shots: 'off',
  sfx: 'off',
  fact_check: 'off',
  reel_tail_fade: true,
  reel_variable_cuts: true,
  reel_watermark_gate: true,
  image_provider: 'classic',
  // Remotion V2 görsel kalite, tempo, ses ve doğruluk config bayrakları (varsayılan: açık, eski davranışa dönülebilir)
  data_visuals: true,
  layout_enhanced: true,
  character: Object.freeze({
    scale: 1.6,
    mode: 'reactor'
  }),
  channel_badge: Object.freeze({
    fontSize: 38,
    topOffset: 108,
    leftOffset: 54
  }),
  hook_mode: 'kinetic_text',
  tempo_pacing: true,
  audio_pause_compress: true,
  music_bed_check: true,
  music_bed_level: 0.05,
  palettes_per_channel: 4,
  format_archetype_lock: false,
  claims_critic: true,
  visual_qc: true,
  energetic_fast_voice: true,
  voice_tempo_boost: 1.08
});

function pick(env, name, fallback, allowed) {
  const raw = String(env[name] || '').trim();
  if (!raw) return fallback;
  if (allowed && allowed.indexOf(raw) < 0) return fallback;
  return raw;
}

function floatOr(raw, fallback, min, max) {
  const value = Number(raw);
  if (!Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, Math.round(value * 1000) / 1000));
}

function loadDocConfig(env) {
  const source = env || process.env;
  const charScale = floatOr(source.CHARACTER_SCALE, DOC_CONFIG.character.scale, 0.8, 2.2);
  const charMode = pick(source, 'CHARACTER_MODE', DOC_CONFIG.character.mode, ['reactor', 'classic']);
  const badgeFontSize = numberOr(source.CHANNEL_BADGE_FONT_SIZE, DOC_CONFIG.channel_badge.fontSize, 22, 56);
  const badgeTopOffset = numberOr(source.CHANNEL_BADGE_TOP, DOC_CONFIG.channel_badge.topOffset, 44, 180);
  const musicBedLevel = floatOr(source.MUSIC_BED_LEVEL, DOC_CONFIG.music_bed_level, 0.01, 0.4);
  return Object.freeze({
    ...DOC_CONFIG,
    STORY_PIPELINE: pick(source, 'STORY_PIPELINE', DOC_CONFIG.STORY_PIPELINE, ['v1', 'v2']),
    OUTPUT_LAYOUT: pick(source, 'OUTPUT_LAYOUT', DOC_CONFIG.OUTPUT_LAYOUT, ['legacy', 'jobs']),
    CHAOS_SOURCE: pick(source, 'CHAOS_SOURCE', DOC_CONFIG.CHAOS_SOURCE, ['reddit_premise', 'original']),
    layout: pick(source, 'DOC_LAYOUT', DOC_CONFIG.layout, ['card', 'fullbleed']),
    subtitles: pick(source, 'DOC_SUBTITLES', DOC_CONFIG.subtitles, ['ass', 'drawtext']),
    TTS_MODEL: pick(source, 'TTS_MODEL', DOC_CONFIG.TTS_MODEL),
    shots_per_scene: numberOr(source.DOC_SHOTS, DOC_CONFIG.shots_per_scene, 1, 2),
    image_count: DOC_CONFIG.image_count,
    loudnorm: source.DOC_LOUDNORM === '0' ? false : DOC_CONFIG.loudnorm,
    reel_true_event: source.REEL_TRUE_EVENT === '0' ? false : DOC_CONFIG.reel_true_event,
    hook_max_words: numberOr(source.HOOK_MAX_WORDS, DOC_CONFIG.hook_max_words, 8, 24),
    name_policy: pick(source, 'NAME_POLICY', DOC_CONFIG.name_policy, ['full', 'first_name', 'none']),
    infographic_shots: pick(source, 'INFOGRAPHIC_SHOTS', DOC_CONFIG.infographic_shots, ['on', 'off']),
    sfx: pick(source, 'SFX', DOC_CONFIG.sfx, ['on', 'off']),
    fact_check: pick(source, 'FACT_CHECK', DOC_CONFIG.fact_check, ['on', 'off']),
    reel_tail_fade: source.REEL_TAIL_FADE === '0' ? false : DOC_CONFIG.reel_tail_fade,
    reel_variable_cuts: source.REEL_VARIABLE_CUTS === '0' ? false : DOC_CONFIG.reel_variable_cuts,
    reel_watermark_gate: source.REEL_WATERMARK_GATE === '0' ? false : DOC_CONFIG.reel_watermark_gate,
    image_provider: pick(source, 'IMAGE_PROVIDER', DOC_CONFIG.image_provider, ['classic', 'enter']),
    data_visuals: source.V2_DATA_VISUALS === '0' ? false : DOC_CONFIG.data_visuals,
    layout_enhanced: source.V2_LAYOUT_ENHANCED === '0' ? false : DOC_CONFIG.layout_enhanced,
    character: Object.freeze({ scale: charScale, mode: charMode }),
    channel_badge: Object.freeze({ fontSize: badgeFontSize, topOffset: badgeTopOffset, leftOffset: DOC_CONFIG.channel_badge.leftOffset }),
    hook_mode: pick(source, 'HOOK_MODE', DOC_CONFIG.hook_mode, ['kinetic_text', 'legacy']),
    tempo_pacing: source.V2_TEMPO_PACING === '0' ? false : DOC_CONFIG.tempo_pacing,
    audio_pause_compress: source.AUDIO_PAUSE_COMPRESS === '0' ? false : DOC_CONFIG.audio_pause_compress,
    music_bed_check: source.MUSIC_BED_CHECK === '0' ? false : DOC_CONFIG.music_bed_check,
    music_bed_level: musicBedLevel,
    music_volume: musicBedLevel,
    palettes_per_channel: numberOr(source.PALETTES_PER_CHANNEL, DOC_CONFIG.palettes_per_channel, 2, 18),
    format_archetype_lock: source.FORMAT_ARCHETYPE_LOCK === '1' ? true : (source.FORMAT_ARCHETYPE_LOCK === '0' ? false : DOC_CONFIG.format_archetype_lock),
    claims_critic: source.CLAIMS_CRITIC === '0' ? false : DOC_CONFIG.claims_critic,
    visual_qc: source.V2_VISUAL_QC === '0' ? false : DOC_CONFIG.visual_qc,
    energetic_fast_voice: source.ENERGETIC_FAST_VOICE === '0' ? false : DOC_CONFIG.energetic_fast_voice,
    voice_tempo_boost: floatOr(source.VOICE_TEMPO_BOOST, DOC_CONFIG.voice_tempo_boost, 1.0, 1.25)
  });
}

function numberOr(raw, fallback, min, max) {
  const value = Number(raw);
  if (!Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, Math.round(value)));
}

module.exports = { DOC_CONFIG, loadDocConfig, STYLE_SUFFIX };
