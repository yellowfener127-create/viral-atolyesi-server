/**
 * Gemini "Görsel Hikâye Senaristi" (Multi-Pass Visual Story Director).
 * Videoyu tek bir dar çağrıda yüzeysel geçmez; çok aşamalı (pass-based) çalışır:
 *   Pass 1 — Genel görsel tema, karakter/stil sistemi ve zaman dilimi haritası (ör. 0-3 sn, 3-6 sn...)
 *   Pass 2 — Her zaman dilimi / sahne bloğu için ayrı derinleştirme çağrısı:
 *            yerleşim/kart tipi/rengi, karakter/nesne/simge listesi ve hareketleri,
 *            üst/alt metin + konuşma satırı, vurgulanacak kelimeler/adedi/stili ve tipografi.
 *   Pass 3 — Doğrulama, normalizasyon, yapılandırılmış JSON + okunabilir Markdown kaydı.
 */

const fs = require('fs');
const path = require('path');

const LAYOUT_ZONES = Object.freeze([
  'top',
  'center',
  'bottom',
  'split_horizontal',
  'split_vertical',
  'full_stage'
]);

const CARD_TYPES = Object.freeze([
  'speech_bubble',
  'comparison_card',
  'ranking_card',
  'insight_card',
  'diagram_stage',
  'character_spotlight'
]);

const ELEMENT_KINDS = Object.freeze([
  'character',
  'object',
  'icon',
  'ui_card',
  'arrow',
  'badge'
]);

const EMPHASIS_STYLES = Object.freeze([
  'pill_accent',
  'underline',
  'color_pop',
  'scale_pulse',
  'bold_glow'
]);

const INSTANT_CONTAINER_STYLES = Object.freeze([
  'free_floating',
  'subtle_halo',
  'micro_tag',
  'clean_card'
]);

const INSTANT_ACTIONS = Object.freeze([
  'tap_ripple',
  'write_stroke',
  'unlock_pop',
  'drop_splash',
  'count_surge',
  'compare_tilt',
  'swoosh_enter',
  'morph_burst'
]);

const INSTANT_POSITIONS = Object.freeze([
  'upper_left',
  'upper_right',
  'mid_left',
  'mid_right',
  'center_hero',
  'lower_center',
  'full_span',
  'center',
  'lower_stage'
]);

const INSTANT_VISUAL_SUBJECTS = Object.freeze([
  'book_pages',
  'compass_map',
  'hourglass_sand',
  'mirror_reflection',
  'coffee_steam',
  'seed_sprout',
  'prism_light',
  'chess_strategy',
  'megaphone_voice',
  'battery_charge',
  'mountain_peak',
  'puzzle_connect',
  'finger_tap',
  'pen_write',
  'lock_unlock',
  'phone_screen',
  'gauge_counter',
  'versus_split',
  'cold_splash',
  'water_molecule',
  'nerve_signal',
  'brain_signal',
  'heart_pulse',
  'breath_lungs',
  'eye_perception',
  'sound_waves',
  'clock_anim',
  'lightbulb',
  'shield_protect',
  'money_growth',
  'sleep_moon',
  'scale_balance',
  'magnet_focus',
  'comparison_bars',
  'process_timeline',
  'word_speech',
  'traffic_scene',
  'bee_honey',
  'honeycomb',
  'cosmos_space',
  'arrow',
  'spark_gear',
  'character'
]);

const DEFAULT_PALETTES = Object.freeze({
  therapy: {
    bg_color: '#F4FBF8',
    card_color: '#FFFFFF',
    accent_color: '#10B981',
    secondary_color: '#06B6D4',
    text_color: '#0F172A',
    highlight_color: '#059669'
  },
  chaos: {
    bg_color: '#FFF8F2',
    card_color: '#FFFFFF',
    accent_color: '#F97316',
    secondary_color: '#F59E0B',
    text_color: '#18181B',
    highlight_color: '#EA580C'
  },
  epoch: {
    bg_color: '#FAF6EE',
    card_color: '#FFFDF8',
    accent_color: '#D97706',
    secondary_color: '#334155',
    text_color: '#1C1917',
    highlight_color: '#B45309'
  }
});

const BEAT_MAP_SCHEMA = Object.freeze({
  type: 'OBJECT',
  properties: {
    visual_theme: {
      type: 'OBJECT',
      properties: {
        style_name: { type: 'STRING' },
        bg_color: { type: 'STRING' },
        card_color: { type: 'STRING' },
        accent_color: { type: 'STRING' },
        secondary_color: { type: 'STRING' },
        text_color: { type: 'STRING' },
        recurring_character: { type: 'STRING' },
        typography_family: { type: 'STRING' },
        pacing_note: { type: 'STRING' }
      },
      required: ['style_name', 'bg_color', 'card_color', 'accent_color', 'text_color']
    },
    creative_direction: {
      type: 'OBJECT',
      properties: {
        holistic_arc: { type: 'STRING' },
        persistent_entities: { type: 'ARRAY', items: { type: 'STRING' } },
        character_guide_role: { type: 'STRING' },
        rule_flex_notes: { type: 'STRING' }
      }
    },
    blocks: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          index: { type: 'INTEGER' },
          start_sec: { type: 'NUMBER' },
          end_sec: { type: 'NUMBER' },
          spoken_segment: { type: 'STRING' },
          visual_goal: { type: 'STRING' },
          layout_hint: { type: 'STRING' },
          card_type_hint: { type: 'STRING' },
          transition_out: { type: 'STRING' }
        },
        required: ['start_sec', 'end_sec', 'spoken_segment', 'visual_goal']
      }
    }
  },
  required: ['visual_theme', 'blocks']
});

const BLOCK_DETAIL_SCHEMA = Object.freeze({
  type: 'OBJECT',
  properties: {
    layout: {
      type: 'OBJECT',
      properties: {
        zone: { type: 'STRING' },
        card_type: { type: 'STRING' },
        bg_color: { type: 'STRING' },
        card_color: { type: 'STRING' },
        accent_color: { type: 'STRING' }
      },
      required: ['zone', 'card_type', 'bg_color', 'card_color', 'accent_color']
    },
    elements: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          id: { type: 'STRING' },
          kind: { type: 'STRING' },
          name: { type: 'STRING' },
          position: { type: 'STRING' },
          color: { type: 'STRING' },
          state: { type: 'STRING' },
          motion: {
            type: 'OBJECT',
            properties: {
              action: { type: 'STRING' },
              direction: { type: 'STRING' },
              easing: { type: 'STRING' },
              timing_sec: { type: 'STRING' },
              loop: { type: 'BOOLEAN' }
            },
            required: ['action', 'direction']
          }
        },
        required: ['kind', 'name', 'position', 'motion']
      }
    },
    text_layers: {
      type: 'OBJECT',
      properties: {
        top_text: { type: 'STRING' },
        body_text: { type: 'STRING' },
        bottom_text: { type: 'STRING' },
        spoken_line: { type: 'STRING' }
      },
      required: ['body_text', 'spoken_line']
    },
    emphasis: {
      type: 'OBJECT',
      properties: {
        highlight_words: { type: 'ARRAY', items: { type: 'STRING' } },
        highlight_count: { type: 'INTEGER' },
        style: { type: 'STRING' },
        highlight_color: { type: 'STRING' }
      },
      required: ['highlight_words', 'highlight_count', 'style']
    },
    typography: {
      type: 'OBJECT',
      properties: {
        font_family: { type: 'STRING' },
        title_size: { type: 'INTEGER' },
        body_size: { type: 'INTEGER' },
        weight: { type: 'STRING' },
        alignment: { type: 'STRING' },
        text_color: { type: 'STRING' }
      },
      required: ['font_family', 'title_size', 'body_size', 'weight']
    },
    transition_out: {
      type: 'OBJECT',
      properties: {
        type: { type: 'STRING' },
        duration_sec: { type: 'NUMBER' }
      },
      required: ['type', 'duration_sec']
    },
    instant_visuals: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          trigger_phrase: { type: 'STRING' },
          visual_subject: { type: 'STRING' },
          container_style: { type: 'STRING' },
          action: { type: 'STRING' },
          position: { type: 'STRING' },
          callout_text: { type: 'STRING' },
          persist_on_stage: { type: 'BOOLEAN' },
          connects_from: { type: 'STRING' },
          relation_label: { type: 'STRING' },
          enter_ratio: { type: 'NUMBER' },
          exit_ratio: { type: 'NUMBER' }
        },
        required: ['trigger_phrase', 'visual_subject', 'action']
      }
    },
    narrative_links: {
      type: 'OBJECT',
      properties: {
        carry_from_prev: { type: 'STRING' },
        relation_label: { type: 'STRING' },
        character_interaction: { type: 'STRING' },
        rule_flex_choice: { type: 'STRING' }
      }
    },
    director_note: { type: 'STRING' }
  },
  required: ['layout', 'elements', 'text_layers', 'emphasis', 'typography', 'director_note']
});

function paletteFor(channel) {
  const key = String(channel || '').trim().toLowerCase();
  return DEFAULT_PALETTES[key] || DEFAULT_PALETTES.therapy;
}

function cleanHex(raw, fallback) {
  const txt = String(raw || '').trim();
  if (/^#[0-9A-Fa-f]{6}$/.test(txt)) return txt.toUpperCase();
  if (/^#[0-9A-Fa-f]{3}$/.test(txt)) {
    return `#${txt[1]}${txt[1]}${txt[2]}${txt[2]}${txt[3]}${txt[3]}`.toUpperCase();
  }
  return fallback;
}

function pickAllowed(raw, allowed, fallback) {
  const clean = String(raw || '').trim().toLowerCase();
  return allowed.includes(clean) ? clean : fallback;
}

function round2(n) {
  return Math.round((Number(n) || 0) * 100) / 100;
}

function normalizeSpokenInput(opts) {
  const scenes = Array.isArray(opts.scenes) ? opts.scenes : [];
  const sceneLines = scenes
    .map((sc) => (typeof sc === 'string' ? sc : String((sc && sc.narration) || '')))
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter(Boolean);
  const narration = String(opts.narration || '').replace(/\s+/g, ' ').trim() || sceneLines.join(' ');
  const topic = String(opts.topic || '').replace(/\s+/g, ' ').trim() || (sceneLines[0] || narration).slice(0, 90);
  const words = narration.split(/\s+/).filter(Boolean).length;
  const rawDur = Number(opts.totalDuration);
  const totalDuration = Number.isFinite(rawDur) && rawDur >= 6
    ? round2(rawDur)
    : round2(Math.max(12, Math.min(60, words > 0 ? words / 2.6 : 18)));
  return { topic, narration, sceneLines, totalDuration };
}

/**
 * Pass 1 prompt: Genel Görsel Sistem + Zaman Dilimi Akış Haritası.
 */
function buildBeatMapPrompt(ctx) {
  const blockTarget = Math.max(4, Math.min(12, Math.round(ctx.totalDuration / 3)));
  const pal = paletteFor(ctx.channel);
  const isV2 = ctx.visualStyle === 'v2_instant';
  return [
    'You are the Lead Visual Director and Visual Story Scriptwriter ("Görsel Hikâye Senaristi") for a 9:16 vertical short-form video.',
    'PASS 1 OF 2 — GLOBAL VISUAL SYSTEM & TIME-SLICE MAP.',
    isV2
      ? 'MODE: VERSION 2 — BOX-FREE INSTANT VISUAL FLOW & CONNECTED STORYTELLING. Do NOT trap every visual in rigid cards, and NEVER spawn the same icon/concept 3-5 times popping in and out! Introduce each meaningful visual ONCE (`persist_on_stage: true`) so it stays anchored on stage while new concepts enter complementary zones and link to it via arrows/relationships.'
      : 'Do NOT write a shallow summary. Divide the entire video into crisp, connected visual time blocks covering from 0.0s to the full duration with zero gaps or overlaps.',
    ctx.noHostMode
      ? 'STRICT CHARACTER-FREE EVENT ANIMATION MODE: DO NOT include ANY human host, presenter, narrator character, or talking person on screen! Instead, animate the exact concrete physical, scientific, or historical event, mechanism, or cause-and-effect described by EACH spoken sentence directly on stage (e.g., storm clouds charging and striking a tall lightning rod twice, everyday object blueprint transforming into modern item, myth shattering into verified truth).'
      : 'CHARACTER AS MAIN NARRATOR GUIDE: Keep the recurring character actively pointing at, reacting to, and explaining the on-stage visuals — the character is the narrative spine linking ideas together, not a passive decoration.',
    'HOLISTIC CREATIVE FREEDOM (RULE-FLEXING AUTHORITY): You are explicitly empowered to bend or break rigid template patterns (fixed block cadence, symmetric grids, card wrappers, or repetitive formulas) and re-orchestrate the entire video end-to-end whenever the story flows more naturally as one cohesive visual journey. The ONLY hard invariants are crisp non-overlapping subtitles (y=1185..1445) and Reels/Shorts/TikTok safe margins (right >= 120px, bottom >= 470px).',
    'Fill creative_direction with holistic_arc, persistent_entities (key visuals that stay across scenes instead of repeating), character_guide_role, and rule_flex_notes.',
    `Channel: ${ctx.channel}. Language: ${ctx.lang === 'tr' ? 'Turkish' : 'English'}.`,
    `Topic: ${ctx.topic}`,
    `Total target duration: ${ctx.totalDuration.toFixed(1)} seconds (~${blockTarget} visual blocks).`,
    `Recommended clean palette baseline: bg=${pal.bg_color}, card=${pal.card_color}, accent=${pal.accent_color}, text=${pal.text_color}.`,
    isV2
      ? 'Keep the 9:16 safe area strictly respected: FULL open visual storytelling stage y=135..1160 (right clearance >= 120px) — spread visuals dynamically across upper, middle, lower-mid, left, right, and diagonal flow instead of stacking everything at the top; lower fixed cumulative subtitle lane y=1185..1445 (ZERO overlap, bottom platform UI clearance >= 475px).'
      : 'Keep the vertical 9:16 safe area in mind: top header y=120..220, main visual/card stage y=220..1150 (right clearance >= 120px), lower subtitle lane y=1185..1445.',
    'Specify a consistent visual_theme (including a recurring_character description so characters never morph randomly across scenes) and an ordered blocks array.',
    `Allowed layout_hint values: ${LAYOUT_ZONES.join(', ')}.`,
    `Allowed card_type_hint values: ${CARD_TYPES.join(', ')}.`,
    ctx.sceneLines.length
      ? `Spoken scenes:\n${ctx.sceneLines.map((l, i) => `${i + 1}. ${l}`).join('\n')}`
      : `Full narration:\n${ctx.narration}`,
    'Return valid JSON only matching the schema.'
  ].join('\n');
}

/**
 * Pass 2 prompt: Tek bir zaman dilimi bloğu için derinleştirilmiş Görsel Hikâye Senaryosu.
 */
function buildBlockDetailPrompt(ctx, visualTheme, block, prevDetail) {
  const isV2 = ctx.visualStyle === 'v2_instant';
  return [
    'You are the Lead Visual Director and Visual Story Scriptwriter ("Görsel Hikâye Senaristi").',
    `PASS 2 OF 2 — DEEP VISUAL & ANIMATION DIRECTIVE FOR TIME BLOCK #${block.index + 1} (${block.start_sec.toFixed(1)}s – ${block.end_sec.toFixed(1)}s).`,
    'Design this exact time-slice in concrete, machine-executable detail so a renderer/animator can draw and animate every element without guessing.',
    `Channel: ${ctx.channel}. Topic: ${ctx.topic}.`,
    `Global visual_theme: ${JSON.stringify(visualTheme)}`,
    `Current time-slice: ${block.start_sec.toFixed(1)}s to ${block.end_sec.toFixed(1)}s (${round2(block.end_sec - block.start_sec)}s).`,
    `Spoken segment during this block: "${block.spoken_segment}"`,
    `Visual goal from Pass 1: ${block.visual_goal}`,
    `Suggested layout_hint: ${block.layout_hint || 'center'} | card_type_hint: ${block.card_type_hint || 'insight_card'}`,
    prevDetail
      ? `Previous block used layout=${prevDetail.layout.zone}/${prevDetail.layout.card_type} and primary motion="${(prevDetail.elements[0] && prevDetail.elements[0].motion && prevDetail.elements[0].motion.action) || 'none'}". Vary the visual composition and motion so consecutive blocks stay dynamic.`
      : 'This is the opening hook block (0s start): create an immediate visual hook in the first 1.2 seconds.',
    'REQUIRED DETAILS:',
    `1. layout: zone (${LAYOUT_ZONES.join('|')}), card_type (${CARD_TYPES.join('|')}), bg_color, card_color, accent_color (hex).`,
    ctx.noHostMode
      ? `2. elements (2 to 5 concrete on-screen event objects — ZERO human characters/presenters!): animate the literal event/process in spoken_segment using objects, icons, arrows, or badges (${ELEMENT_KINDS.filter((k) => k !== 'character').join('|')}) with exact step-by-step physical motion.`
      : `2. elements (2 to 5 concrete on-screen items): characters, scene objects, icons, arrows, badges, or UI cards. For EACH item define kind (${ELEMENT_KINDS.join('|')}), name, position, color, state, and exact motion (action such as "cars lining up in traffic", "headlights blinking", "speech bubble popping in", "arrow sweeping right", direction, easing, timing_sec, loop).`,
    '3. text_layers: concise top_text (short header/tag), body_text (on-card visual text), bottom_text (optional micro-cue), and spoken_line.',
    `4. emphasis: pick 1 to 3 exact key words from body_text/spoken_line in highlight_words, set highlight_count to match highlight_words.length, choose style (${EMPHASIS_STYLES.join('|')}), and highlight_color.`,
    '5. typography: font_family, title_size (28-46), body_size (22-38), weight (bold|semibold|regular), alignment (left|center), text_color.',
    '6. transition_out: type (cut|fade|dissolve|smoothleft|smoothright|smoothup) and duration_sec (0 to 0.4).',
    isV2
      ? `7. instant_visuals (CRITICAL FOR VERSION 2 — 3 to 4 connected box-free visual beats): tie EACH beat to an exact trigger_phrase from spoken_segment. NEVER recycle the same 7-8 generic icons or copy previous videos' visual sequence — invent fresh metaphors directly matching THIS story from (${INSTANT_VISUAL_SUBJECTS.join('|')}), container_style primarily "free_floating" or "subtle_halo", action from (${INSTANT_ACTIONS.join('|')}), position from (${INSTANT_POSITIONS.slice(0, 7).join('|')}). SINGLE-ENTRY PERSISTENCE: do NOT repeat the same icon popping in/out across the video; set persist_on_stage=true for core concepts so they remain visible while new ideas enter adjacent zones and connect via connects_from + optional short relation_label! You may flex rigid templates whenever holistic story continuity demands it while keeping lower subtitles clear.`
      : `7. instant_visuals (optional 2 to 4 concept-synced persistent visual moments): trigger_phrase, visual_subject (${INSTANT_VISUAL_SUBJECTS.slice(0, 20).join('|')}), container_style (${INSTANT_CONTAINER_STYLES.join('|')}), action (${INSTANT_ACTIONS.join('|')}), position (${INSTANT_POSITIONS.slice(0, 7).join('|')}), persist_on_stage, connects_from.`,
    '8. narrative_links: specify carry_from_prev (which prior visual stays on stage), relation_label (brief connector word), character_interaction (how the narrator character points to/explains this visual), and rule_flex_choice (any creative template break used for story cohesion).',
    '9. director_note: one crisp sentence describing the full visual choreography of this time block.',
    'Return valid JSON only.'
  ].join('\n');
}

function splitIntoTimeSlices(ctx) {
  const rawUnits = ctx.sceneLines.length >= 2
    ? ctx.sceneLines
    : ctx.narration.split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter(Boolean);
  const units = rawUnits.length ? rawUnits : [ctx.topic || 'Visual story beat'];
  const desiredCount = Math.max(4, Math.min(10, Math.round(ctx.totalDuration / 3)));

  let segments = [];
  if (units.length >= desiredCount) {
    segments = units.slice(0, desiredCount);
    if (units.length > desiredCount) {
      segments[desiredCount - 1] = `${segments[desiredCount - 1]} ${units.slice(desiredCount).join(' ')}`.trim();
    }
  } else {
    // Uzun cümleleri 2.5-3.5 sn'lik bloklara böl
    for (const line of units) {
      const words = line.split(/\s+/).filter(Boolean);
      if (words.length > 14 && segments.length + 1 < desiredCount) {
        const mid = Math.ceil(words.length / 2);
        segments.push(words.slice(0, mid).join(' '));
        segments.push(words.slice(mid).join(' '));
      } else {
        segments.push(line);
      }
    }
  }
  while (segments.length < 3) {
    segments.push(segments[segments.length - 1] || ctx.topic);
  }

  const weights = segments.map((s) => Math.max(4, s.split(/\s+/).filter(Boolean).length));
  const totalW = weights.reduce((a, b) => a + b, 0) || 1;
  let cursor = 0;
  return segments.map((seg, i) => {
    const start = round2(cursor);
    const span = i === segments.length - 1
      ? Math.max(1.2, round2(ctx.totalDuration - start))
      : Math.max(1.5, round2((weights[i] / totalW) * ctx.totalDuration));
    const end = i === segments.length - 1 ? round2(ctx.totalDuration) : round2(Math.min(ctx.totalDuration - 0.5, start + span));
    cursor = end;
    return {
      index: i,
      start_sec: start,
      end_sec: Math.max(round2(start + 0.6), end),
      spoken_segment: seg
    };
  });
}

function extractHighlightWords(text, maxCount) {
  const stop = new Set([
    'the', 'and', 'for', 'that', 'this', 'with', 'from', 'into', 'your', 'they', 'them', 'have', 'when', 'what', 'why', 'how',
    'bir', 've', 'ile', 'ama', 'için', 'gibi', 'daha', 'çok', 'olan', 'olarak', 'bu', 'şu', 'de', 'da', 'mi', 'mı', 'ne'
  ]);
  const tokens = String(text || '')
    .replace(/[^0-9A-Za-zÇĞİÖŞÜçğıöşü%]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !stop.has(w.toLowerCase()));
  const unique = [];
  for (const tok of tokens) {
    if (!unique.some((u) => u.toLowerCase() === tok.toLowerCase())) unique.push(tok);
    if (unique.length >= (maxCount || 2)) break;
  }
  if (!unique.length) {
    const first = String(text || '').trim().split(/\s+/).filter(Boolean)[0];
    if (first) unique.push(first);
  }
  return unique;
}

function fallbackBeatMap(ctx) {
  const pal = paletteFor(ctx.channel);
  const slices = splitIntoTimeSlices(ctx);
  const zones = ['center', 'split_horizontal', 'top', 'center', 'bottom', 'split_vertical'];
  const cards = ['speech_bubble', 'comparison_card', 'diagram_stage', 'ranking_card', 'insight_card', 'character_spotlight'];
  return {
    visual_theme: {
      style_name: `${ctx.channel} clean editorial vector storyboard`,
      bg_color: pal.bg_color,
      card_color: pal.card_color,
      accent_color: pal.accent_color,
      secondary_color: pal.secondary_color,
      text_color: pal.text_color,
      recurring_character: 'Friendly consistent minimalist vector narrator with clear expressive face and gestures',
      typography_family: 'Segoe UI',
      pacing_note: '2.5-3.5s crisp visual beats with alternating card layouts and clear word highlights'
    },
    blocks: slices.map((sl, i) => ({
      index: i,
      start_sec: sl.start_sec,
      end_sec: sl.end_sec,
      spoken_segment: sl.spoken_segment,
      visual_goal: i === 0
        ? 'Immediate opening visual hook establishing the core curiosity'
        : i === slices.length - 1
          ? 'Clear visual payoff and takeaway badge'
          : `Illustrate spoken concept #${i + 1} with dynamic objects and clear visual hierarchy`,
      layout_hint: zones[i % zones.length],
      card_type_hint: cards[i % cards.length],
      transition_out: i === slices.length - 1 ? 'fade' : (i % 2 === 0 ? 'smoothleft' : 'dissolve')
    }))
  };
}

function fallbackBlockDetail(ctx, visualTheme, block, prevDetail) {
  const pal = paletteFor(ctx.channel);
  const lower = String(block.spoken_segment || '').toLowerCase();
  const prevCard = prevDetail && prevDetail.layout ? prevDetail.layout.card_type : '';
  const prevZone = prevDetail && prevDetail.layout ? prevDetail.layout.zone : '';

  let cardType = pickAllowed(block.card_type_hint, CARD_TYPES, 'insight_card');
  if (/\b(myth|fact|instead|but|opposite|efsane|gerçek|yerine|oysa)\b/i.test(lower)) cardType = 'comparison_card';
  else if (/\b(car|traffic|road|light|brain|water|signal|araba|trafik|far|beyin|ışık)\b/i.test(lower)) cardType = 'diagram_stage';
  else if (/(\d+%|\b(percent|first|second|three|yüzde|adım|saniye)\b)/i.test(lower)) cardType = 'ranking_card';
  else if (block.index === 0 || /\?/.test(block.spoken_segment)) cardType = 'speech_bubble';
  if (cardType === prevCard) {
    cardType = CARD_TYPES.find((c) => c !== prevCard) || 'insight_card';
  }

  let zone = pickAllowed(block.layout_hint, LAYOUT_ZONES, 'center');
  if (zone === prevZone) {
    zone = LAYOUT_ZONES.find((z) => z !== prevZone) || 'center';
  }

  const hlWords = extractHighlightWords(block.spoken_segment, 2);
  const dur = Math.max(0.6, round2(block.end_sec - block.start_sec));
  const elements = [
    ctx.noHostMode
      ? {
        id: `el_event_${block.index}`,
        kind: 'object',
        name: 'Sentence-driven live event animation centerpiece',
        position: 'center',
        color: visualTheme.accent_color || pal.accent_color,
        state: 'animating_event',
        motion: {
          action: 'animate the concrete cause-and-effect event of this sentence across 3 live stages',
          direction: 'right',
          easing: 'ease_out',
          timing_sec: `0.0-${dur.toFixed(1)}`,
          loop: true
        }
      }
      : {
        id: `el_char_${block.index}`,
        kind: 'character',
        name: visualTheme.recurring_character || 'Consistent vector narrator',
        position: zone === 'split_horizontal' ? 'left' : 'bottom',
        color: visualTheme.accent_color || pal.accent_color,
        state: block.index === 0 ? 'curious_pointing' : 'explaining_open_palm',
        motion: {
          action: 'spring entrance with gentle breathing bob',
          direction: 'up',
          easing: 'ease_out',
          timing_sec: `0.0-${Math.min(0.6, dur).toFixed(1)}`,
          loop: true
        }
      },
    {
      id: `el_card_${block.index}`,
      kind: 'ui_card',
      name: `${cardType} visual panel`,
      position: zone === 'bottom' ? 'center' : 'top',
      color: visualTheme.card_color || pal.card_color,
      state: 'active',
      motion: {
        action: cardType === 'comparison_card' ? 'two-column split slide-in reveal' : 'crisp card pop and glide',
        direction: block.index % 2 === 0 ? 'right' : 'up',
        easing: 'ease_out',
        timing_sec: `0.1-${Math.min(0.8, dur).toFixed(1)}`,
        loop: false
      }
    },
    {
      id: `el_cue_${block.index}`,
      kind: cardType === 'diagram_stage' ? 'object' : 'arrow',
      name: cardType === 'diagram_stage' ? 'Scene concept visual object' : 'Directional focus arrow & badge',
      position: 'right',
      color: visualTheme.accent_color || pal.accent_color,
      state: 'highlighted',
      motion: {
        action: cardType === 'diagram_stage' ? 'sequential motion and soft pulse highlight' : 'sweep in toward key highlighted word',
        direction: 'left',
        easing: 'ease_in_out',
        timing_sec: `0.3-${dur.toFixed(1)}`,
        loop: true
      }
    }
  ];

  const words = String(block.spoken_segment || '').split(/\s+/).filter(Boolean);
  const shortBody = words.slice(0, 12).join(' ');
  const style = EMPHASIS_STYLES[block.index % EMPHASIS_STYLES.length];

  return {
    layout: {
      zone,
      card_type: cardType,
      bg_color: cleanHex(visualTheme.bg_color, pal.bg_color),
      card_color: cleanHex(visualTheme.card_color, pal.card_color),
      accent_color: cleanHex(visualTheme.accent_color, pal.accent_color)
    },
    elements,
    text_layers: {
      top_text: `SAHNE ${block.index + 1}`,
      body_text: shortBody,
      bottom_text: hlWords.join(' · '),
      spoken_line: block.spoken_segment
    },
    emphasis: {
      highlight_words: hlWords,
      highlight_count: hlWords.length,
      style,
      highlight_color: cleanHex(visualTheme.accent_color, pal.highlight_color)
    },
    typography: {
      font_family: visualTheme.typography_family || 'Segoe UI',
      title_size: 38,
      body_size: 30,
      weight: 'bold',
      alignment: zone === 'split_horizontal' ? 'left' : 'center',
      text_color: cleanHex(visualTheme.text_color, pal.text_color)
    },
    transition_out: {
      type: block.transition_out || 'fade',
      duration_sec: 0.25
    },
    director_note: `${block.start_sec.toFixed(1)}-${block.end_sec.toFixed(1)}s: ${cardType} in ${zone} zone highlighting ${hlWords.length} word(s) (${hlWords.join(', ')}).`
  };
}

function normalizeTheme(raw, channel) {
  const pal = paletteFor(channel);
  const src = raw && typeof raw === 'object' ? raw : {};
  return {
    style_name: String(src.style_name || `${channel} clean visual storyboard`).trim().slice(0, 120),
    bg_color: cleanHex(src.bg_color, pal.bg_color),
    card_color: cleanHex(src.card_color, pal.card_color),
    accent_color: cleanHex(src.accent_color, pal.accent_color),
    secondary_color: cleanHex(src.secondary_color, pal.secondary_color),
    text_color: cleanHex(src.text_color, pal.text_color),
    recurring_character: String(src.recurring_character || 'Consistent expressive vector narrator').trim().slice(0, 220),
    typography_family: String(src.typography_family || 'Segoe UI').trim().slice(0, 60),
    pacing_note: String(src.pacing_note || 'Short 2.5-3.5s visual time blocks with dynamic element motion').trim().slice(0, 180)
  };
}

function normalizeBeatMap(raw, ctx) {
  const fb = fallbackBeatMap(ctx);
  const theme = normalizeTheme(raw && raw.visual_theme, ctx.channel);
  const rawBlocks = Array.isArray(raw && raw.blocks) && raw.blocks.length >= 2 ? raw.blocks : fb.blocks;

  let prevEnd = 0;
  const blocks = rawBlocks.slice(0, 16).map((b, i) => {
    const start = i === 0 ? 0 : round2(Math.max(prevEnd, Number(b && b.start_sec) || prevEnd));
    let end = round2(Number(b && b.end_sec) || (start + 3));
    if (end <= start + 0.4) end = round2(start + 2.5);
    prevEnd = end;
    return {
      index: i,
      start_sec: start,
      end_sec: end,
      spoken_segment: String((b && b.spoken_segment) || (fb.blocks[i] && fb.blocks[i].spoken_segment) || ctx.topic).replace(/\s+/g, ' ').trim(),
      visual_goal: String((b && b.visual_goal) || 'Clarify spoken beat visually').replace(/\s+/g, ' ').trim(),
      layout_hint: pickAllowed(b && b.layout_hint, LAYOUT_ZONES, LAYOUT_ZONES[i % LAYOUT_ZONES.length]),
      card_type_hint: pickAllowed(b && b.card_type_hint, CARD_TYPES, CARD_TYPES[i % CARD_TYPES.length]),
      transition_out: String((b && b.transition_out) || 'fade').trim().toLowerCase()
    };
  });

  // Toplam süreye hizala (son bloğun bitişi tutarlı olsun)
  if (blocks.length && Math.abs(blocks[blocks.length - 1].end_sec - ctx.totalDuration) > 0.5) {
    const rawTotal = blocks[blocks.length - 1].end_sec || ctx.totalDuration;
    const scale = ctx.totalDuration / rawTotal;
    let cur = 0;
    for (let i = 0; i < blocks.length; i++) {
      blocks[i].start_sec = round2(cur);
      blocks[i].end_sec = i === blocks.length - 1
        ? round2(ctx.totalDuration)
        : round2(Math.max(cur + 0.8, blocks[i].end_sec * scale));
      cur = blocks[i].end_sec;
    }
  }

  return { visual_theme: theme, blocks };
}

function inferInstantSubject(phrase, fallbackPool, idx, prevSubject) {
  const s = String(phrase || '').toLowerCase();
  let picked = '';
  if (/\b(book|read|reading|page|chapter|library|study|story|journal)\b|kitap|sayfa|okuma|kütüphane/i.test(s)) picked = 'book_pages';
  else if (/\b(compass|direction|navigate|journey|map|north|guide|choice)\b|pusula|yön|harita|yolculuk|rota/i.test(s)) picked = 'compass_map';
  else if (/\b(hourglass|sand|patience|aging|deadline|fleeting|decade)\b|kum saati|sabır|ömür/i.test(s)) picked = 'hourglass_sand';
  else if (/\b(mirror|reflect|reflection|self|ego|identity|confidence)\b|ayna|yansıma|benlik|kimlik|özgüven/i.test(s)) picked = 'mirror_reflection';
  else if (/\b(coffee|caffeine|espresso|tea|morning|cup|mug|wake)\b|kahve|kafein|çay|fincan|sabah/i.test(s)) picked = 'coffee_steam';
  else if (/\b(seed|sprout|grow|growth|plant|bloom|root|compound|heal)\b|tohum|filiz|büyüme|bitki|kök|iyileş/i.test(s)) picked = 'seed_sprout';
  else if (/\b(prism|spectrum|rainbow|perspective|angle|reframe|clarity|truth)\b|prizma|bakış açısı|netlik|gerçeklik/i.test(s)) picked = 'prism_light';
  else if (/\b(chess|strategy|tactic|negotiate|game|board|outsmart)\b|satranç|strateji|taktik|hamle|pazarlık/i.test(s)) picked = 'chess_strategy';
  else if (/\b(megaphone|announce|public|broadcast|persuade|rhetoric|influence|audience)\b|megafon|hitabet|ikna|kitle/i.test(s)) picked = 'megaphone_voice';
  else if (/\b(battery|charge|recharge|burnout|drain|exhausted|stamina|willpower|energy)\b|pil|şarj|tükenmişlik|enerji|irade/i.test(s)) picked = 'battery_charge';
  else if (/\b(mountain|summit|peak|climb|goal|ambition|resilience|breakthrough)\b|dağ|zirve|hedef|tırman|azim|başarı/i.test(s)) picked = 'mountain_peak';
  else if (/\b(puzzle|piece|connect|connection|solve|solution|fit|relationship|bond)\b|yapboz|parça|bağlantı|çözüm|ilişki/i.test(s)) picked = 'puzzle_connect';
  else if (/\b(finger|tap|tapping|touch|press|click|button|swipe)\b|parmak|dokun|tıkla|bas/i.test(s)) picked = 'finger_tap';
  else if (/\b(pen|pencil|write|writing|draw|sketch|note|ink)\b|kalem|yaz|çiz|mürekkep/i.test(s)) picked = 'pen_write';
  else if (/\b(lock|unlock|key|secret|private|vault|block|hidden)\b|kilit|anahtar|gizli|şifre/i.test(s)) picked = 'lock_unlock';
  else if (/\b(phone|screen|app|notification|scroll|display|feed|device)\b|telefon|ekran|bildirim|uygulama/i.test(s)) picked = 'phone_screen';
  else if (/\b(cold|ice|water|splash|drop|freeze|chill|dive|face)\b|soğuk|buz|su|damla|yüz/i.test(s)) picked = 'cold_splash';
  else if (/\b(nerve|vagus|reflex|signal|impulse|trigger|electric|zap)\b|sinir|refleks|sinyal|tetik/i.test(s)) picked = 'nerve_signal';
  else if (/\b(heart|beat|pulse|bpm|chest|calm|rhythm|music|song)\b|kalp|nabız|ritim|müzik|sakin/i.test(s)) picked = 'heart_pulse';
  else if (/\b(breath|lung|oxygen|inhale|exhale|air)\b|nefes|akciğer|oksijen/i.test(s)) picked = 'breath_lungs';
  else if (/\b(brain|mind|memory|thought|focus|attention|think)\b|beyin|zihin|hafıza|odak/i.test(s)) picked = 'brain_signal';
  else if (/\b(gauge|meter|speed|rate|fast|slow|level|percent|count|surge|drop|second)\b|hız|sayaç|seviye|yüzde|saniye/i.test(s)) picked = 'gauge_counter';
  else if (/\b(versus|vs|compare|opposite|instead|actually|myth|fact|more|less|better|worse)\b|karşı|yerine|aslında|efsane|gerçek|fark/i.test(s)) picked = 'versus_split';
  else if (/\b(protect|shield|guard|safe|defend|immune|save|conserve)\b|koru|kalkan|güven|tasarruf/i.test(s)) picked = 'shield_protect';
  else if (/\b(eye|see|look|watch|notice|illusion|pattern)\b|göz|gör|bak|fark|algı/i.test(s)) picked = 'eye_perception';
  else if (/\b(sound|voice|wave|hear|ear|tone|whisper)\b|ses|dalga|duy|kulak/i.test(s)) picked = 'sound_waves';
  else if (/\b(clock|time|hour|minute|instant|immediately|now)\b|saat|zaman|anında|hemen/i.test(s)) picked = 'clock_anim';
  else if (/\b(arrow|shift|move|flow|path|lead|turn|switch|change)\b|ok|akış|yön|değiş|geçiş/i.test(s)) picked = 'arrow';
  else if (/\b(idea|spark|trick|hack|discover|why|wonder)\b|fikir|ipucu|neden|merak/i.test(s)) picked = 'lightbulb';
  else if (/\b(word|say|speak|talk|language|phrase|ask)\b|kelime|konuş|dil|söz/i.test(s)) picked = 'word_speech';
  else if (/\b(balance|scale|weigh|steady|equilibrium)\b|denge|terazi/i.test(s)) picked = 'scale_balance';
  else if (/\b(money|price|cost|buy|sell|rich|profit)\b|para|fiyat|kazanç/i.test(s)) picked = 'money_growth';
  else if (/\b(sleep|night|dream|rest|bed)\b|uyku|gece|dinlen/i.test(s)) picked = 'sleep_moon';
  else if (/\b(magnet|pull|draw|habit|crave|hook)\b|mıknatıs|çek|alışkanlık/i.test(s)) picked = 'magnet_focus';

  if (picked && picked !== prevSubject) return picked;
  const pool = fallbackPool && fallbackPool.length
    ? fallbackPool
    : ['prism_light', 'compass_map', 'book_pages', 'hourglass_sand', 'mirror_reflection', 'seed_sprout', 'chess_strategy', 'megaphone_voice', 'battery_charge', 'mountain_peak', 'puzzle_connect', 'coffee_steam', 'finger_tap', 'lock_unlock', 'versus_split'];
  for (let offset = 0; offset < pool.length; offset++) {
    const cand = pool[(idx + offset) % pool.length];
    if (cand && cand !== prevSubject) return cand;
  }
  return picked || pool[0];
}

function actionForSubject(subject, idx) {
  const map = {
    finger_tap: 'tap_ripple',
    pen_write: 'write_stroke',
    lock_unlock: 'unlock_pop',
    cold_splash: 'drop_splash',
    water_molecule: 'drop_splash',
    gauge_counter: 'count_surge',
    versus_split: 'compare_tilt',
    comparison_bars: 'compare_tilt',
    scale_balance: 'compare_tilt',
    phone_screen: 'tap_ripple',
    arrow: 'swoosh_enter'
  };
  return map[subject] || INSTANT_ACTIONS[idx % INSTANT_ACTIONS.length];
}

function buildLocalInstantVisuals(block, lang) {
  const spoken = String(block.spoken_segment || (block.text_layers && block.text_layers.spoken_line) || '').replace(/\s+/g, ' ').trim();
  const words = spoken.split(/\s+/).filter(Boolean);
  const cueCount = Math.max(3, Math.min(4, Math.ceil(words.length / 4)));
  const perCue = Math.max(1, Math.ceil(words.length / cueCount));
  const stop = new Set(['the', 'and', 'for', 'with', 'that', 'this', 'from', 'your', 'into', 'when', 'what', 'then', 'bir', 'için', 'ile', 'ama', 'gibi', 'bu', 've']);
  const posCycle = ['upper_left', 'mid_right', 'lower_center', 'upper_right', 'mid_left', 'center_hero'];
  const posOffset = (Number(block.index) || 0) * 2;
  const cues = [];
  let prevSubject = '';

  for (let i = 0; i < cueCount; i++) {
    const slice = words.slice(i * perCue, (i + 1) * perCue);
    const phrase = slice.join(' ') || spoken || `beat ${i + 1}`;
    const subject = inferInstantSubject(phrase, null, (Number(block.index) || 0) * 3 + i, prevSubject);
    prevSubject = subject;
    const keyWord = slice
      .map((w) => w.replace(/[^0-9A-Za-zÇĞİÖŞÜçğıöşü%+-]/g, ''))
      .filter((w) => w.length >= 4 && !stop.has(w.toLowerCase()))
      .sort((a, b) => b.length - a.length)[0] || '';
    const enterRatio = round2(i / cueCount);
    const exitRatio = round2(i === cueCount - 1 ? 1.0 : Math.min(1.0, (i + 1) / cueCount + 0.04));
    cues.push({
      trigger_phrase: phrase.slice(0, 48),
      visual_subject: subject,
      container_style: i % 3 === 2 ? 'micro_tag' : (i % 2 === 0 ? 'free_floating' : 'subtle_halo'),
      action: actionForSubject(subject, i),
      position: posCycle[(posOffset + i) % posCycle.length],
      callout_text: (i % 2 === 1 && keyWord) ? keyWord.toUpperCase().slice(0, 14) : '',
      persist_on_stage: true,
      connects_from: i > 0 ? prevSubject : '',
      relation_label: '',
      enter_ratio: enterRatio,
      exit_ratio: exitRatio
    });
  }
  return cues;
}

function normalizeInstantVisuals(rawList, block, lang) {
  const fb = buildLocalInstantVisuals(block, lang);
  if (!Array.isArray(rawList) || !rawList.length) return fb;
  const clean = [];
  let prevSubject = '';
  const list = rawList.slice(0, 5);
  for (let i = 0; i < list.length; i++) {
    const item = list[i] || {};
    const phrase = String(item.trigger_phrase || '').replace(/\s+/g, ' ').trim().slice(0, 60) || (fb[i] && fb[i].trigger_phrase) || '';
    const rawSubj = String(item.visual_subject || '').trim().toLowerCase().replace(/[\s-]+/g, '_');
    const subject = INSTANT_VISUAL_SUBJECTS.includes(rawSubj)
      ? rawSubj
      : inferInstantSubject(`${rawSubj} ${phrase}`, null, i, prevSubject);
    const enterRaw = Number(item.enter_ratio);
    const exitRaw = Number(item.exit_ratio);
    const defEnter = round2(i / list.length);
    const defExit = round2(i === list.length - 1 ? 1.0 : Math.min(1.0, (i + 1) / list.length + 0.04));
    const enter_ratio = Number.isFinite(enterRaw) ? round2(Math.max(0, Math.min(0.92, enterRaw))) : defEnter;
    const exit_ratio = Number.isFinite(exitRaw) ? round2(Math.max(enter_ratio + 0.14, Math.min(1.0, exitRaw))) : defExit;
    clean.push({
      trigger_phrase: phrase,
      visual_subject: subject,
      container_style: pickAllowed(item.container_style, INSTANT_CONTAINER_STYLES, i % 2 === 0 ? 'free_floating' : 'subtle_halo'),
      action: pickAllowed(item.action, INSTANT_ACTIONS, actionForSubject(subject, i)),
      position: pickAllowed(item.position, INSTANT_POSITIONS, 'center_hero'),
      callout_text: String(item.callout_text || '').replace(/\s+/g, ' ').trim().slice(0, 22),
      persist_on_stage: item.persist_on_stage !== false,
      connects_from: String(item.connects_from || (i > 0 ? prevSubject : '')).trim().toLowerCase().slice(0, 32),
      relation_label: String(item.relation_label || '').replace(/\s+/g, ' ').trim().slice(0, 16),
      enter_ratio,
      exit_ratio
    });
    prevSubject = subject;
  }
  return clean.length >= 2 ? clean : fb;
}

function normalizeBlockDetail(raw, ctx, theme, block, prevDetail) {
  const fb = fallbackBlockDetail(ctx, theme, block, prevDetail);
  const src = raw && typeof raw === 'object' ? raw : {};
  const layoutSrc = src.layout && typeof src.layout === 'object' ? src.layout : {};
  const layout = {
    zone: pickAllowed(layoutSrc.zone, LAYOUT_ZONES, fb.layout.zone),
    card_type: pickAllowed(layoutSrc.card_type, CARD_TYPES, fb.layout.card_type),
    bg_color: cleanHex(layoutSrc.bg_color, fb.layout.bg_color),
    card_color: cleanHex(layoutSrc.card_color, fb.layout.card_color),
    accent_color: cleanHex(layoutSrc.accent_color, fb.layout.accent_color)
  };

  const rawElements = Array.isArray(src.elements) && src.elements.length ? src.elements : fb.elements;
  const allowedKinds = ctx.noHostMode ? ELEMENT_KINDS.filter((k) => k !== 'character') : ELEMENT_KINDS;
  const elements = rawElements.slice(0, 6).map((el, idx) => {
    const m = el && el.motion && typeof el.motion === 'object' ? el.motion : {};
    const pickedKind = pickAllowed(el && el.kind, allowedKinds, 'object');
    return {
      id: String((el && el.id) || `el_${block.index}_${idx}`).trim().slice(0, 48),
      kind: pickedKind,
      name: String((el && el.name) || 'Visual element').replace(/\s+/g, ' ').trim().slice(0, 120),
      position: String((el && el.position) || 'center').trim().toLowerCase().slice(0, 32),
      color: cleanHex(el && el.color, layout.accent_color),
      state: String((el && el.state) || 'active').trim().slice(0, 80),
      motion: {
        action: String(m.action || 'smooth entrance motion').replace(/\s+/g, ' ').trim().slice(0, 160),
        direction: String(m.direction || 'up').trim().toLowerCase().slice(0, 32),
        easing: String(m.easing || 'ease_out').trim().toLowerCase().slice(0, 32),
        timing_sec: String(m.timing_sec || `0.0-${round2(block.end_sec - block.start_sec)}`).trim().slice(0, 32),
        loop: Boolean(m.loop)
      }
    };
  });

  const textSrc = src.text_layers && typeof src.text_layers === 'object' ? src.text_layers : {};
  const text_layers = {
    top_text: String(textSrc.top_text || fb.text_layers.top_text).replace(/\s+/g, ' ').trim().slice(0, 90),
    body_text: String(textSrc.body_text || fb.text_layers.body_text).replace(/\s+/g, ' ').trim().slice(0, 180),
    bottom_text: String(textSrc.bottom_text || fb.text_layers.bottom_text).replace(/\s+/g, ' ').trim().slice(0, 110),
    spoken_line: String(textSrc.spoken_line || block.spoken_segment).replace(/\s+/g, ' ').trim().slice(0, 260)
  };

  const empSrc = src.emphasis && typeof src.emphasis === 'object' ? src.emphasis : {};
  const rawWords = Array.isArray(empSrc.highlight_words)
    ? empSrc.highlight_words.map((w) => String(w || '').trim()).filter(Boolean).slice(0, 5)
    : [];
  const highlight_words = rawWords.length ? rawWords : fb.emphasis.highlight_words;
  const emphasis = {
    highlight_words,
    highlight_count: highlight_words.length,
    style: pickAllowed(empSrc.style, EMPHASIS_STYLES, fb.emphasis.style),
    highlight_color: cleanHex(empSrc.highlight_color, layout.accent_color)
  };

  const typoSrc = src.typography && typeof src.typography === 'object' ? src.typography : {};
  const clamp = (n, min, max, def) => {
    const v = Number(n);
    return Number.isFinite(v) ? Math.max(min, Math.min(max, Math.round(v))) : def;
  };
  const typography = {
    font_family: String(typoSrc.font_family || fb.typography.font_family).trim().slice(0, 60),
    title_size: clamp(typoSrc.title_size, 22, 64, fb.typography.title_size),
    body_size: clamp(typoSrc.body_size, 18, 48, fb.typography.body_size),
    weight: String(typoSrc.weight || fb.typography.weight).trim().toLowerCase().slice(0, 24),
    alignment: String(typoSrc.alignment || fb.typography.alignment).trim().toLowerCase().slice(0, 16),
    text_color: cleanHex(typoSrc.text_color, theme.text_color)
  };

  const trSrc = src.transition_out && typeof src.transition_out === 'object' ? src.transition_out : {};
  const trDur = Number(trSrc.duration_sec);
  const transition_out = {
    type: String(trSrc.type || block.transition_out || 'fade').trim().toLowerCase().slice(0, 24),
    duration_sec: Number.isFinite(trDur) ? round2(Math.max(0, Math.min(0.6, trDur))) : 0.25
  };

  const instant_visuals = normalizeInstantVisuals(src.instant_visuals, block, ctx.lang);
  const linksSrc = src.narrative_links && typeof src.narrative_links === 'object' ? src.narrative_links : {};
  const prevHeroSubj = prevDetail && Array.isArray(prevDetail.instant_visuals) && prevDetail.instant_visuals.length
    ? prevDetail.instant_visuals[prevDetail.instant_visuals.length - 1].visual_subject
    : '';
  const narrative_links = {
    carry_from_prev: String(linksSrc.carry_from_prev || prevHeroSubj || '').trim().toLowerCase().slice(0, 32),
    relation_label: String(linksSrc.relation_label || '').replace(/\s+/g, ' ').trim().slice(0, 18),
    character_interaction: String(linksSrc.character_interaction || (ctx.lang === 'tr' ? 'Karakter aktif görseli işaret edip açıklıyor' : 'Character guides and points to the active visual')).replace(/\s+/g, ' ').trim().slice(0, 120),
    rule_flex_choice: String(linksSrc.rule_flex_choice || '').replace(/\s+/g, ' ').trim().slice(0, 120)
  };

  return {
    index: block.index,
    start_sec: block.start_sec,
    end_sec: block.end_sec,
    duration_sec: round2(Math.max(0.4, block.end_sec - block.start_sec)),
    visual_goal: block.visual_goal,
    layout,
    elements,
    instant_visuals,
    narrative_links,
    text_layers,
    emphasis,
    typography,
    transition_out,
    director_note: String(src.director_note || fb.director_note).replace(/\s+/g, ' ').trim().slice(0, 280)
  };
}

function validateStoryboard(storyboard) {
  const issues = [];
  if (!storyboard || typeof storyboard !== 'object') return ['storyboard missing'];
  if (!storyboard.visual_theme || typeof storyboard.visual_theme !== 'object') issues.push('visual_theme missing');
  const blocks = Array.isArray(storyboard.blocks) ? storyboard.blocks : [];
  if (!blocks.length) issues.push('blocks empty');
  let prevEnd = -0.01;
  blocks.forEach((b, i) => {
    if (!(b.end_sec > b.start_sec)) issues.push(`block ${i} invalid duration`);
    if (b.start_sec < prevEnd - 0.05) issues.push(`block ${i} overlaps previous`);
    prevEnd = b.end_sec;
    if (!b.layout || !LAYOUT_ZONES.includes(b.layout.zone)) issues.push(`block ${i} invalid layout.zone`);
    if (!b.layout || !CARD_TYPES.includes(b.layout.card_type)) issues.push(`block ${i} invalid layout.card_type`);
    if (!Array.isArray(b.elements) || !b.elements.length) issues.push(`block ${i} missing elements`);
    else if (b.elements.some((el) => !el.motion || !el.motion.action)) issues.push(`block ${i} element missing motion`);
    if (!b.emphasis || !Array.isArray(b.emphasis.highlight_words) || !b.emphasis.highlight_words.length) {
      issues.push(`block ${i} missing highlight_words`);
    }
    if (!b.emphasis || b.emphasis.highlight_count !== b.emphasis.highlight_words.length) {
      issues.push(`block ${i} highlight_count mismatch`);
    }
    if (!b.typography || !b.typography.font_family) issues.push(`block ${i} missing typography`);
  });
  return issues;
}

/**
 * Okunabilir sahne-sahne Görsel Hikâye Senaryosu (Markdown) üretir.
 */
function formatReadableStoryboard(sb) {
  const theme = sb.visual_theme || {};
  const lines = [
    `# Görsel Hikâye Senaryosu — ${sb.topic || 'Video'}`,
    '',
    `- **Kanal:** ${sb.channel} | **Dil:** ${sb.lang} | **Toplam Süre:** ${Number(sb.total_duration_sec || 0).toFixed(1)} sn | **Blok Sayısı:** ${(sb.blocks || []).length}`,
    `- **Üretim Aşamaları:** Pass 1 (Zaman Haritası) + Pass 2 (${sb.pass_stats ? sb.pass_stats.detail_passes : 0} Sahne Derinleştirme) · Kaynak: ${sb.source || 'gemini_multipass'}`,
    `- **Genel Stil:** ${theme.style_name || '-'} | Arka Plan: \`${theme.bg_color}\` · Kart: \`${theme.card_color}\` · Vurgu: \`${theme.accent_color}\``,
    `- **Tutarlı Karakter:** ${theme.recurring_character || '-'}`,
    `- **Tipografi:** ${theme.typography_family || 'Segoe UI'}`,
    '',
    '---',
    ''
  ];
  (sb.blocks || []).forEach((b) => {
    lines.push(`## Blok ${b.index + 1} · ${b.start_sec.toFixed(1)}s – ${b.end_sec.toFixed(1)}s (${b.duration_sec.toFixed(1)} sn)`);
    lines.push(`- **Yerleşim & Kart:** \`${b.layout.zone}\` / \`${b.layout.card_type}\` (Zemin: \`${b.layout.bg_color}\`, Kart: \`${b.layout.card_color}\`, Vurgu: \`${b.layout.accent_color}\`)`);
    lines.push(`- **Sözlü Satır:** "${b.text_layers.spoken_line}"`);
    lines.push(`- **Ekran Metinleri:** Üst: \`${b.text_layers.top_text || '-'}\` | Gövde: \`${b.text_layers.body_text}\` | Alt: \`${b.text_layers.bottom_text || '-'}\``);
    lines.push(`- **Kelime Vurgusu (${b.emphasis.highlight_count} kelime):** [${b.emphasis.highlight_words.join(', ')}] · Stil: \`${b.emphasis.style}\` (\`${b.emphasis.highlight_color}\`)`);
    lines.push(`- **Tipografi:** ${b.typography.font_family} · Başlık ${b.typography.title_size}px / Gövde ${b.typography.body_size}px · ${b.typography.weight} · ${b.typography.alignment}`);
    lines.push('- **Sahne Öğeleri ve Hareketleri:**');
    (b.elements || []).forEach((el) => {
      lines.push(`  - **[${el.kind}] ${el.name}** (${el.position}, \`${el.color}\`, durum: ${el.state}) → *${el.motion.action}* (yön: ${el.motion.direction}, easing: ${el.motion.easing}, zaman: ${el.motion.timing_sec}s${el.motion.loop ? ', döngü' : ''})`);
    });
    if (Array.isArray(b.instant_visuals) && b.instant_visuals.length) {
      lines.push('- **Anlık Görsel Akış (V2 Kutusuz Vuruşlar):**');
      b.instant_visuals.forEach((iv) => {
        lines.push(`  - \`${iv.visual_subject}\` (${iv.container_style} · ${iv.action}) @ "${iv.trigger_phrase}"${iv.callout_text ? ` [${iv.callout_text}]` : ''}`);
      });
    }
    lines.push(`- **Çıkış Geçişi:** \`${b.transition_out.type}\` (${b.transition_out.duration_sec}s)`);
    lines.push(`- **Yönetmen Notu:** ${b.director_note}`);
    lines.push('');
  });
  return lines.join('\n');
}

function saveVisualStoryboard(dir, storyboard) {
  fs.mkdirSync(dir, { recursive: true });
  const jsonPath = path.join(dir, 'visual_storyboard.json');
  const mdPath = path.join(dir, 'visual_storyboard.md');
  const readable = formatReadableStoryboard(storyboard);
  fs.writeFileSync(jsonPath, JSON.stringify(storyboard, null, 2), 'utf8');
  fs.writeFileSync(mdPath, readable, 'utf8');
  return { jsonPath, mdPath, readable };
}

/**
 * Çok aşamalı (Pass-Based) Görsel Hikâye Senaryosu üreticisi.
 * Pass 1: Genel tema ve zaman dilimi haritası (1 Gemini çağrısı)
 * Pass 2: Her zaman dilimi bloğu için ayrı derinleştirme (N Gemini çağrısı)
 * Herhangi bir çağrı başarısız olursa yerel yapılandırılmış yedekle süreci kilitlemeden tamamlar.
 */
async function generateVisualStoryboard(opts) {
  const options = opts || {};
  const channel = String(options.channel || 'therapy').trim().toLowerCase();
  const nicheId = String(options.nicheId || options.niche || channel).trim().toLowerCase();
  const noHostMode = Boolean(
    options.noHostCharacter === true ||
    options.eventAnimationMode === true ||
    /^(epoch|umut|myth|origin|efsane|koken|köken)/i.test(nicheId) ||
    /^(epoch|umut|myth|origin)/i.test(channel)
  );
  const lang = String(options.lang || 'en').trim().toLowerCase() === 'tr' ? 'tr' : 'en';
  const rawStyle = String(options.visualStyle || options.visual_style || '').trim().toLowerCase();
  const visualStyle = (rawStyle === 'v2_instant' || rawStyle === 'v2' || rawStyle === 'remotion_v2') ? 'v2_instant' : 'v1_classic';
  const ctx = {
    ...normalizeSpokenInput(options),
    channel,
    nicheId,
    noHostMode,
    lang,
    visualStyle
  };
  const apiKey = String(options.apiKey || '').trim();
  const askJson = typeof options.askJson === 'function' ? options.askJson : null;

  let pass1Gemini = false;
  let rawBeatMap = null;
  if (apiKey && askJson) {
    try {
      rawBeatMap = await askJson(apiKey, buildBeatMapPrompt(ctx), BEAT_MAP_SCHEMA);
      if (rawBeatMap && Array.isArray(rawBeatMap.blocks) && rawBeatMap.blocks.length >= 2) {
        pass1Gemini = true;
      }
    } catch (err) {
      rawBeatMap = null;
    }
  }
  const beatMap = normalizeBeatMap(rawBeatMap, ctx);

  const detailedBlocks = [];
  let detailGeminiCount = 0;
  let detailFallbackCount = 0;
  let prevDetail = null;

  for (let i = 0; i < beatMap.blocks.length; i++) {
    const block = beatMap.blocks[i];
    let rawDetail = null;
    if (apiKey && askJson) {
      try {
        const prompt = buildBlockDetailPrompt(ctx, beatMap.visual_theme, block, prevDetail);
        rawDetail = await askJson(apiKey, prompt, BLOCK_DETAIL_SCHEMA);
        if (rawDetail && rawDetail.layout && Array.isArray(rawDetail.elements) && rawDetail.elements.length) {
          detailGeminiCount++;
        } else {
          rawDetail = null;
          detailFallbackCount++;
        }
      } catch (err) {
        rawDetail = null;
        detailFallbackCount++;
      }
    } else {
      detailFallbackCount++;
    }
    const normalized = normalizeBlockDetail(rawDetail, ctx, beatMap.visual_theme, block, prevDetail);
    detailedBlocks.push(normalized);
    prevDetail = normalized;
  }

  const rawCreative = rawBeatMap && rawBeatMap.creative_direction && typeof rawBeatMap.creative_direction === 'object'
    ? rawBeatMap.creative_direction
    : {};
  const persistentEntities = Array.isArray(rawCreative.persistent_entities) && rawCreative.persistent_entities.length
    ? rawCreative.persistent_entities.map((e) => String(e || '').trim().toLowerCase()).filter(Boolean).slice(0, 5)
    : [...new Set(detailedBlocks.map((b) => b.instant_visuals && b.instant_visuals[0] && b.instant_visuals[0].visual_subject).filter(Boolean))].slice(0, 4);

  const storyboard = {
    version: '1.0',
    visual_style: visualStyle,
    generated_at: new Date().toISOString(),
    topic: ctx.topic,
    channel,
    niche_id: nicheId,
    no_host_character: noHostMode,
    event_animation_mode: noHostMode,
    lang,
    total_duration_sec: ctx.totalDuration,
    source: (pass1Gemini || detailGeminiCount > 0) ? 'gemini_multipass' : 'local_fallback',
    creative_direction: {
      holistic_arc: String(rawCreative.holistic_arc || (noHostMode
        ? (lang === 'tr' ? 'Karaktersiz, her cümlenin olayını sahnede doğrudan animasyonla canlandıran akış' : 'Character-free sentence-by-sentence animated event storytelling')
        : (lang === 'tr' ? 'Tek sefer girişli, kalıcı ve karakter rehberliğinde bağlantılı anlatı' : 'Single-entry persistent visuals guided by the narrator character'))).trim().slice(0, 220),
      persistent_entities: persistentEntities,
      character_guide_role: noHostMode
        ? 'none_event_animation'
        : String(rawCreative.character_guide_role || (lang === 'tr' ? 'Ana anlatıcı rehber karakter' : 'Primary narrator guide connecting visuals')).trim().slice(0, 140),
      rule_flex_notes: String(rawCreative.rule_flex_notes || 'Flexible holistic scene pacing within 9:16 safe bounds').trim().slice(0, 220)
    },
    pass_stats: {
      pass1_gemini: pass1Gemini,
      detail_passes: detailedBlocks.length,
      detail_gemini: detailGeminiCount,
      detail_fallback: detailFallbackCount
    },
    visual_theme: beatMap.visual_theme,
    blocks: detailedBlocks
  };
  storyboard.validation_issues = validateStoryboard(storyboard);
  return storyboard;
}

module.exports = {
  LAYOUT_ZONES,
  CARD_TYPES,
  ELEMENT_KINDS,
  EMPHASIS_STYLES,
  INSTANT_CONTAINER_STYLES,
  INSTANT_ACTIONS,
  INSTANT_POSITIONS,
  INSTANT_VISUAL_SUBJECTS,
  DEFAULT_PALETTES,
  BEAT_MAP_SCHEMA,
  BLOCK_DETAIL_SCHEMA,
  buildBeatMapPrompt,
  buildBlockDetailPrompt,
  buildLocalInstantVisuals,
  normalizeInstantVisuals,
  fallbackBeatMap,
  fallbackBlockDetail,
  validateStoryboard,
  formatReadableStoryboard,
  saveVisualStoryboard,
  generateVisualStoryboard
};
