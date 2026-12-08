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
const artDirector = require('./art-director');
const aiSvgGenerator = require('./ai-svg-generator');

const VISUAL_COOLDOWN_VIDEOS = artDirector.VISUAL_COOLDOWN_VIDEOS || 15;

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

const VISUAL_TYPES = Object.freeze([
  'svg_metaphor',
  'number_card',
  'compare_bars',
  'word_card',
  'ab_bubbles',
  'steps',
  'before_after'
]);

const MIN_CANVAS_LABEL_PX = 44;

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
  'goldfish_swim',
  'goldfish_lever',
  'fishbowl_vs_tank',
  'calendar_timeline',
  'crossed_timer',
  'hand_joint',
  'synovial_bubbles',
  'xray_compare',
  'clinical_study',
  'calendar_years',
  'octopus_creature',
  'three_hearts',
  'gills_ocean',
  'tentacle_neurons',
  'dna_evolution',
  'ocean_deep',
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

const BANNED_META_LABELS_RE = /^(?:trigger\s+word|key\s+word|keyword|sensory|autonomy|sensory\s*\/\s*autonomy|meta\s+tag|label|subtitle|caption|placeholder)$/i;

function sanitizeMetaLabel(raw) {
  // "MEDICAL_PROOF", "TIME_ELAPSED" gibi alt çizgili ham sistem etiketlerini temiz başlığa çevir
  const humanized = String(raw || '').replace(/[_]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!humanized) return '';
  if (BANNED_META_LABELS_RE.test(humanized)) return '';
  if (/\b(trigger\s+word|key\s+word)\b/i.test(humanized)) return '';
  return humanized;
}

const DOMAIN_SAFE_FALLBACKS = Object.freeze({
  language_etymology: ['semantic_evolution', 'sharp_edge_softening', 'warm_compliment', 'smile_icon', 'word_speech', 'dagger_to_smile'],
  aquatic_animal: ['goldfish_swim', 'goldfish_lever', 'fishbowl_vs_tank', 'calendar_timeline', 'crossed_timer', 'sound_waves', 'clinical_study'],
  medical_anatomy: ['hand_joint', 'synovial_bubbles', 'xray_compare', 'clinical_study', 'calendar_years', 'heart_pulse', 'shield_protect', 'comparison_bars'],
  marine_biology: ['octopus_creature', 'three_hearts', 'gills_ocean', 'tentacle_neurons', 'ocean_deep', 'dna_evolution', 'heart_pulse', 'nerve_signal'],
  human_biology: ['brain_signal', 'heart_pulse', 'nerve_signal', 'breath_lungs', 'dna_evolution', 'battery_charge', 'shield_protect', 'scale_balance'],
  nature_science: ['dna_evolution', 'seed_sprout', 'water_molecule', 'ocean_deep', 'clinical_study', 'process_timeline', 'eye_perception', 'comparison_bars'],
  psychology_mind: ['brain_signal', 'nerve_signal', 'eye_perception', 'battery_charge', 'mirror_reflection', 'scale_balance', 'magnet_focus', 'puzzle_connect'],
  communication_social: ['word_speech', 'sound_waves', 'eye_perception', 'puzzle_connect', 'scale_balance', 'versus_split', 'lightbulb', 'arrow'],
  space_physics: ['cosmos_space', 'prism_light', 'nerve_signal', 'clock_anim', 'compass_map', 'scale_balance', 'gauge_counter', 'arrow'],
  history_origin: ['book_pages', 'hourglass_sand', 'compass_map', 'process_timeline', 'lock_unlock', 'shield_protect', 'lightbulb', 'spark_gear'],
  finance_habit: ['money_growth', 'scale_balance', 'clock_anim', 'mountain_peak', 'seed_sprout', 'gauge_counter', 'comparison_bars', 'arrow'],
  general_editorial: ['lightbulb', 'puzzle_connect', 'scale_balance', 'process_timeline', 'eye_perception', 'spark_gear', 'arrow', 'versus_split']
});

// Yalnızca metinde gerçekten ilgili kelime geçiyorsa izin verilen özel/somut nesneler
const STRICT_LITERAL_SUBJECT_TRIGGERS = Object.freeze({
  coffee_steam: /\b(coffee|caffeine|espresso|latte|tea|mug|cup|barista|roast)\b|kahve|kafein|çay|fincan/i,
  cosmos_space: /\b(space|planet|saturn|mars|moon|galaxy|universe|star|orbit|astronaut|solar|cosmic|asteroid)\b|uzay|gezegen|galaksi|evren|yıldız|yörünge/i,
  cold_splash: /\b(cold|ice|icy|frost|snow|snowflake|freeze|frozen|chill|splash|dive\s+reflex|winter)\b|soğuk|buz|kar|don|soğuk\s+su/i,
  megaphone_voice: /\b(megaphone|broadcast|announce|shout|yell|rally|crowd|loudspeaker|rhetoric)\b|megafon|anons|bağır|kitle/i,
  chess_strategy: /\b(chess|checkmate|pawn|grandmaster|knight|rook|board\s+game)\b|satranç|şah\s+mat/i,
  phone_screen: /\b(phone|smartphone|screen|app|notification|scroll|social\s+media|feed|texting|mobile)\b|telefon|ekran|bildirim|uygulama/i,
  money_growth: /\b(money|dollar|price|cost|salary|wealth|rich|invest|profit|budget|tax|bank|coin)\b|para|fiyat|maaş|yatırım|kazanç|banka/i,
  traffic_scene: /\b(traffic|car|cars|highway|road|brake|driver|lane|jam|commute|vehicle)\b|trafik|araba|otoyol|fren|sürücü/i,
  bee_honey: /\b(bee|bees|honey|hive|nectar|pollen|jar)\b|arı|bal\b|kovan|nektar/i,
  honeycomb: /\b(honeycomb|hive|wax|beeswax|hex|hexagon)\b|petek|balmumu/i,
  sleep_moon: /\b(sleep|asleep|nap|dream|insomnia|bedtime|night|circadian|melatonin|rest)\b|uyku|rüya|gece|uyumak/i,
  octopus_creature: /\b(octopus|octopuses|octopi|cephalopod|squid|tentacle|tentacles|sucker|ink)\b|ahtapot|dokunaç|kafadanbacaklı/i,
  three_hearts: /\b(three\s+hearts?|3\s+hearts?|branchial|systemic\s+heart|octopus|cephalopod)\b|üç\s+kalp|3\s+kalp|ahtapot/i,
  gills_ocean: /\b(gill|gills|underwater|aquatic|marine|fish|octopus|shark|ocean\s+breath)\b|solungaç|deniz\s+altı|ahtapot/i,
  tentacle_neurons: /\b(tentacle|arms?\s+(?:think|brain|neuron|nerve)|mini[- ]brains?|distributed\s+(?:brain|nerv|neuron)|octopus)\b|dokunaç|kollarındaki\s+sinir|ahtapot/i,
  goldfish_swim: /\b(goldfish|fish|fishbowl|aquarium|tank|pet\s+fish|swim|swimming)\b|japon\s+balı|balık|fanus|akvaryum/i,
  goldfish_lever: /\b(goldfish|fish|lever|push|press|train|trained|sound\s+cue|experiment|reward)\b|japon\s+balı|balık|kaldıraç|deney/i,
  fishbowl_vs_tank: /\b(fishbowl|bowl|tank|aquarium|cramped|tiny\s+bowl|wide\s+tank|goldfish)\b|fanus|akvaryum|dar\s+fanus/i,
  calendar_timeline: /\b(calendar|timeline|months?|five\s+months|weeks?|memory|remember|recall|recalling|recalled|decades?|years?)\b|takvim|aylar|beş\s+ay|zaman\s+çizelge/i,
  crossed_timer: /\b(three[- ]?second|3[- ]?second|seconds?|timer|stopwatch|myth|false)\b|üç\s+saniye|3\s+saniye|sayaç/i,
  hand_joint: /\b(hand|hands|knuckle|knuckles|finger|fingers|joint|joints|arthritis|crack|cracking|cracked|bone|bones)\b|el\b|parmak|eklem|kireçlenme|çıtlat/i,
  synovial_bubbles: /\b(synovial|joint\s+fluid|gas\s+bubbles?|nitrogen|cavitation|cartilage|fluid|bubbles?|knuckle|joint|pop)\b|sinovyal|eklem\s+sıvı|gaz\s+kabarcı|kabarcık|kıkırdak/i,
  xray_compare: /\b(x[- ]?ray|radiograph|scan|scans|left\s+hand|right\s+hand|both\s+hands|arthritis|bone|bones|joint|joints|identical|no\s+difference)\b|röntgen|tarama|sol\s+el|sağ\s+el|eklem/i,
  clinical_study: /\b(doctor|medical|clinical|study|studies|research|experiment|experiments|scientists?|science|trial|evidence|ig\s+nobel|hospital|patient)\b|doktor|tıbbi|klinik|araştırma|deney|bilim|kanıt/i,
  calendar_years: /\b(years?|decades?|sixty|60\s+years|lifetime|daily\s+for|calendar|long[- ]term|centur(?:y|ies))\b|yıl|on\s+yıl|altmış|60\s+yıl|takvim/i
});

// Yalnızca O SAHNENİN KENDİ CÜMLESİNDE ilgili kelime geçiyorsa gösterilebilen (başka bloktan sızamayan) öğeler
const BLOCK_SCOPED_LITERAL_TRIGGERS = Object.freeze({
  latin_scroll: /\b(latin|nescius|etymolog|root|scroll|manuscript|entered\s+english|ignorant)\b|latince|etimoloji|parşömen/i,
  latin_root: /\b(latin|nescius|etymolog|root|scroll|manuscript|entered\s+english|ignorant)\b|latince|etimoloji|parşömen/i,
  manuscript_scroll: /\b(latin|nescius|etymolog|root|scroll|manuscript|ancient\s+text)\b|latince|parşömen/i
});

function detectTopicDomain(text) {
  const s = String(text || '').toLowerCase();
  if (/\b(etymolog|latin\s+\w+|nescius|word\s+entered\s+english|semantic\s+(?:shift|reversal|evolution)|meaning\s+(?:flip|shift|evolved|changed)|flip\s+in\s+meaning|dictionary\s+origin|insult\b.*\bcompliment|compliment\b.*\binsult|polite\b.*\binsult|sharp\s+insult)\b|etimoloji|latince|anlam\s+değiş|kelimenin\s+köken/i.test(s)) {
    return 'language_etymology';
  }
  if (/\b(goldfish|fishbowl|aquarium|fish\s+tank|cramped\s+fishbowl|goldfish\s+memory|three[- ]?second\s+memory)\b|japon\s+balı|fanus|akvaryum/i.test(s)) {
    return 'aquatic_animal';
  }
  if (/\b(octopus|octopuses|cephalopod|squid|tentacle|gill|gills|marine|ocean|deep\s+sea|underwater|whale|shark|coral|jellyfish|sea\s+creature|three\s+hearts)\b|ahtapot|solungaç|dokunaç|okyanus|derin\s+deniz|deniz\s+canlı/i.test(s)) {
    return 'marine_biology';
  }
  if (/\b(arthritis|knuckle|knuckles|synovial|joint\s+fluid|x[- ]?ray|radiograph|clinical\s+study|medical\s+fact|cracked\s+only\s+his\s+left\s+hand|grinding\s+bones|cartilage|doctor\s+cracked)\b|kireçlenme|parmak\s+çıtlat|sinovyal|eklem\s+sıvı|röntgen|klinik\s+araştırma/i.test(s)) {
    return 'medical_anatomy';
  }
  if (/\b(dna|evolution|evolve|species|fossil|bee|honey|plant|tree|photosynthesis|lightning|volcano|earth|nature|animal|insect)\b|evrim|genetik|arı|bal\b|doğa|hayvan|yıldırım|volkan/i.test(s)) {
    return 'nature_science';
  }
  if (/\b(brain|heart|lung|breath|nerve|vagus|hormone|cortisol|dopamine|sleep|muscle|body|blood|cell|immune|exhausted|energy)\b|beyin|kalp|akciğer|nefes|sinir|uyku|vücut|kan|hücre|bağışıklık/i.test(s)) {
    return 'human_biology';
  }
  if (/\b(space|planet|star|galaxy|universe|gravity|quantum|atom|light\s+speed|black\s+hole|physics)\b|uzay|gezegen|galaksi|evren|yerçekimi|kuantum|fizik/i.test(s)) {
    return 'space_physics';
  }
  if (/\b(ancient|history|century|origin|invented|roman|egypt|tomb|medieval|tradition|habit\s+origin|why\s+do\s+we)\b|tarih|antik|köken|icat|yüzyıl|gelenek/i.test(s)) {
    return 'history_origin';
  }
  if (/\b(persuasion|request|favor|because|negotiate|conversation|say\s+yes|listen|speak|word|social|charisma)\b|ikna|iletişim|konuşma|kelime|pazarlık/i.test(s)) {
    return 'communication_social';
  }
  if (/\b(money|invest|wealth|price|cost|habit|productivity|goal|discipline)\b|para|yatırım|alışkanlık|hedef|disiplin/i.test(s)) {
    return 'finance_habit';
  }
  if (/\b(mind|mental|memory|focus|attention|anxiety|stress|illusion|bias|psychology|think|emotion)\b|zihin|hafıza|odak|kaygı|stres|illüzyon|psikoloji/i.test(s)) {
    return 'psychology_mind';
  }
  return 'general_editorial';
}

function isSubjectOffTopicForDomain(subject, phrase, fullContext) {
  const sub = String(subject || '').trim().toLowerCase();
  if (!sub || sub === 'character') return false;
  // Blok-özel öğeler (örn. latin_scroll) yalnızca O bloğun konuşmasında ilgili kavram varsa geçerlidir;
  // başka sahnedeki "Latin" kelimesi yüzünden "warm and pleasant" sahnesine sızamaz!
  const blockReqRe = BLOCK_SCOPED_LITERAL_TRIGGERS[sub];
  if (blockReqRe && String(phrase || '').trim() && !blockReqRe.test(String(phrase || ''))) {
    return true;
  }
  const combined = `${phrase || ''} ${fullContext || ''}`;
  const reqRe = STRICT_LITERAL_SUBJECT_TRIGGERS[sub];
  if (reqRe && !reqRe.test(combined)) {
    return true;
  }
  const domain = detectTopicDomain(fullContext || phrase);
  if (domain === 'language_etymology') {
    const offEtymology = [
      'coffee_steam', 'cosmos_space', 'cold_splash', 'megaphone_voice', 'chess_strategy', 'money_growth',
      'phone_screen', 'traffic_scene', 'sleep_moon', 'bee_honey', 'honeycomb', 'compass_map', 'mirror_reflection',
      'seed_sprout', 'spark_gear', 'dna_evolution', 'shield_protect', 'prism_light', 'hourglass_sand',
      'scale_balance', 'eye_perception', 'brain_signal', 'ocean_deep', 'water_molecule', 'mountain_peak', 'puzzle_connect'
    ];
    if (offEtymology.includes(sub)) {
      return !reqRe || !reqRe.test(combined);
    }
  }
  if (domain === 'aquatic_animal') {
    const offAquatic = [
      'coffee_steam', 'cosmos_space', 'cold_splash', 'megaphone_voice', 'chess_strategy', 'money_growth',
      'phone_screen', 'traffic_scene', 'sleep_moon', 'bee_honey', 'honeycomb', 'compass_map', 'mirror_reflection',
      'seed_sprout', 'spark_gear', 'dna_evolution', 'shield_protect', 'prism_light', 'book_pages', 'lightbulb',
      'brain_signal', 'eye_perception', 'ocean_deep', 'water_molecule', 'versus_split'
    ];
    if (offAquatic.includes(sub)) {
      return !reqRe || !reqRe.test(combined);
    }
  }
  if (domain === 'marine_biology' || domain === 'medical_anatomy') {
    const offList = ['coffee_steam', 'cosmos_space', 'cold_splash', 'megaphone_voice', 'chess_strategy', 'money_growth', 'phone_screen', 'traffic_scene', 'sleep_moon', 'bee_honey', 'honeycomb', 'compass_map', 'mirror_reflection', 'seed_sprout', 'spark_gear'];
    if (offList.includes(sub)) {
      return !reqRe || !reqRe.test(combined);
    }
  }
  return false;
}

function isScientificFactualNoHostTopic(text) {
  const s = String(text || '').toLowerCase();
  if (!s.trim()) return false;
  return /\b(octopus|octopuses|cephalopod|squid|tentacle|gill|gills|three\s+hearts|deep\s+sea|marine\s+life|evolution|evolved|species|blueprint|anatomy|fossil|dinosaur|volcano|lightning|thunder|ancient\s+tomb|egyptian|roman|medieval|invented|origin\s+of|why\s+do\s+humans|honey\s+never\s+spoils|3,000-year|photosynthesis|black\s+hole|nebula|tectonic|arthritis|knuckle|synovial|x[- ]?ray|clinical\s+study|medical\s+fact)\b|ahtapot|solungaç|üç\s+kalp|derin\s+deniz|evrim|fosil|yıldırım|antik|köken|icat|efsane|kireçlenme|sinovyal|röntgen|parmak\s+çıtlat/i.test(s);
}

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
    hero_word: { type: 'STRING' },
    hook_visual: { type: 'STRING' },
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
          visual_type: { type: 'STRING' },
          visual_subject: { type: 'STRING' },
          data: {
            type: 'OBJECT',
            properties: {
              value: { type: 'NUMBER' },
              unit: { type: 'STRING' },
              label: { type: 'STRING' },
              sublabel: { type: 'STRING' },
              word: { type: 'STRING' },
              title: { type: 'STRING' },
              bars: {
                type: 'ARRAY',
                items: {
                  type: 'OBJECT',
                  properties: {
                    label: { type: 'STRING' },
                    value: { type: 'NUMBER' },
                    unit: { type: 'STRING' }
                  }
                }
              },
              bubble_a: {
                type: 'OBJECT',
                properties: {
                  tag: { type: 'STRING' },
                  quote: { type: 'STRING' },
                  stat: { type: 'STRING' }
                }
              },
              bubble_b: {
                type: 'OBJECT',
                properties: {
                  tag: { type: 'STRING' },
                  quote: { type: 'STRING' },
                  stat: { type: 'STRING' }
                }
              },
              steps: { type: 'ARRAY', items: { type: 'STRING' } },
              before: {
                type: 'OBJECT',
                properties: { label: { type: 'STRING' }, value: { type: 'STRING' } }
              },
              after: {
                type: 'OBJECT',
                properties: { label: { type: 'STRING' }, value: { type: 'STRING' } }
              }
            }
          },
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
        required: ['trigger_phrase', 'visual_type', 'visual_subject', 'action']
      }
    },
    micro_events: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          at_ratio: { type: 'NUMBER' },
          kind: { type: 'STRING' },
          target_word: { type: 'STRING' }
        }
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
  const runId = String(ctx.runId || ctx.variationSeed || new Date().toISOString()).trim();
  const sceneBlock = (ctx.sceneLines && ctx.sceneLines.length)
    ? `Spoken scenes:\n${ctx.sceneLines.map((l, i) => `${i + 1}. ${l}`).join('\n')}`
    : `Spoken scenes:\n1. ${ctx.narration || ctx.topic || ''}`;
  return [
    'You are the Lead Visual Director and Visual Story Scriptwriter ("Görsel Hikâye Senaristi") for a 9:16 vertical short-form video.',
    'PASS 1 OF 2 — GLOBAL VISUAL SYSTEM & TIME-SLICE MAP.',
    '',
    'INDEPENDENCE & UNIQUENESS MANDATE:',
    '- Build this visual storyboard strictly from THIS specific script\'s spoken lines and topic—completely independent from any previous video\'s scene order, structure, or visual rhythm.',
    '- Do NOT reuse a fixed template sequence across videos. Every video must invent a fresh, topic-specific visual progression tailored to its own spoken sentences.',
    '- Keep ONLY recurring_character consistency (where used) and the hard subtitle/safe-margin rules shared across videos; everything else (scene structure, visual beats, layout flow, motion choreography) must be freshly crafted for THIS script.',
    '',
    'CORE RULES:',
    '1. LITERAL SCRIPT-DRIVEN SCENES: Every visual, diagram, and animation must directly depict what THAT exact spoken sentence is about. Never invent unrelated metaphors or filler objects.',
    '2. NO OFF-TOPIC VISUALS: Do not place unrelated filler or decorative icons that are not tied to the spoken words of this script.',
    '3. NO META-LABELS & NO BROKEN WORDS: Never print artificial labels like "TRIGGER WORD", "KEY WORD", "SENSORY", or "AUTONOMY". Keep on-screen text and titles concise so words never split mid-word across lines.',
    '4. VARIED PROGRESSION & SAFE MARGINS: Vary visual beats and compositions across blocks instead of repeating the same pattern back-to-back. Spread visuals cleanly within the visual stage (y=135..1160, right margin >= 120px) and keep the subtitle lane clear (y=1185..1445, bottom clearance >= 475px).',
    '5. SINGLE-ENTRY DOCK & CONTEXTUAL LINKING (NO DELETE-AND-REENTER): If a graphic/diagram (e.g., a heartbeat chart, brain, or scroll) is referenced twice within the same sentence or consecutive beats, NEVER delete it and bring it back again! Keep it on screen (persist_on_stage: true), smoothly slide/dock it to one side (upper_left / mid_left), and bring the new related element onto the opposite side (upper_right / mid_right) linked via connects_from and relation_label.',
    `6. STRICT ZERO WITHIN-VIDEO REPEAT & ${VISUAL_COOLDOWN_VIDEOS}-VIDEO COOLDOWN BAN: Once a visual graphic/element is used once in this video, NEVER spawn or reuse it again in this video. Furthermore, NO visual element may repeat for at least ${VISUAL_COOLDOWN_VIDEOS} consecutive videos.`,
    ...(Array.isArray(ctx.bannedVisualElements) && ctx.bannedVisualElements.length
      ? [`FORBIDDEN VISUAL ELEMENTS (used in the last ${VISUAL_COOLDOWN_VIDEOS} videos — DO NOT USE ANY OF THESE): ${ctx.bannedVisualElements.slice(0, 60).join(', ')}`]
      : []),
    '',
    `Channel: ${ctx.channel}`,
    `Language: ${ctx.lang === 'tr' ? 'Turkish' : 'English'}`,
    `Topic: ${ctx.topic}`,
    `Run / Variation ID: ${runId}`,
    `Total target duration: ${ctx.totalDuration.toFixed(1)} seconds (~${blockTarget} visual blocks)`,
    `Palette: bg=${pal.bg_color}, card=${pal.card_color}, accent=${pal.accent_color}, text=${pal.text_color}`,
    `Allowed layout_hint: ${LAYOUT_ZONES.join(', ')}`,
    `Allowed card_type_hint: ${CARD_TYPES.join(', ')}`,
    '',
    sceneBlock,
    '',
    'Return valid JSON only matching the schema.'
  ].join('\n');
}

/**
 * Pass 2 prompt: Tek bir zaman dilimi bloğu için derinleştirilmiş Görsel Hikâye Senaryosu.
 */
function buildBlockDetailPrompt(ctx, visualTheme, block, _prevDetail) {
  const dur = round2(block.end_sec - block.start_sec);
  const runId = String(ctx.runId || ctx.variationSeed || new Date().toISOString()).trim();
  return [
    'You are the Lead Visual Director and Visual Story Scriptwriter ("Görsel Hikâye Senaristi").',
    `PASS 2 OF 2 — DEEP VISUAL & ANIMATION DIRECTIVE FOR TIME BLOCK #${block.index + 1} (${block.start_sec.toFixed(1)}s – ${block.end_sec.toFixed(1)}s).`,
    '',
    'INDEPENDENCE & STRICT RULES:',
    `- Craft this block exclusively around "${block.spoken_segment}" and the current topic—completely independent of any prior video's patterns or generic block formulas.`,
    `- Depict ONLY what is literally spoken in "${block.spoken_segment}" and align with the recurring character/visual theme without introducing unrelated filler icons or off-topic motifs.`,
    '- Never use meta-labels ("TRIGGER WORD", "KEY WORD", "SENSORY", "AUTONOMY") or split words mid-word across lines.',
    `- Keep visual beats distinct, focused, and synchronized with the spoken words across ${dur}s, avoiding repetitive back-to-back animations.`,
    '- SINGLE-ENTRY DOCK & CONTEXTUAL LINKING: If the same concept/graphic (e.g. a heartbeat graph) is mentioned twice inside this sentence, DO NOT erase and re-enter it—keep it persistent (persist_on_stage: true), dock/shift it to one side (upper_left / mid_left), and place the newly introduced graphic on the opposite side (upper_right / mid_right) connected with connects_from + relation_label.',
    `- STRICT ZERO REPEAT & ${VISUAL_COOLDOWN_VIDEOS}-VIDEO BAN: NEVER reuse any visual graphic already used earlier in this video OR any graphic from the last ${VISUAL_COOLDOWN_VIDEOS} videos.`,
    ...(Array.isArray(ctx.usedInVideo) && ctx.usedInVideo.length
      ? [`- ALREADY USED IN THIS VIDEO (DO NOT RE-SPAWN): ${ctx.usedInVideo.slice(0, 30).join(', ')}`]
      : []),
    ...(Array.isArray(ctx.bannedVisualElements) && ctx.bannedVisualElements.length
      ? [`- BANNED FOR ${VISUAL_COOLDOWN_VIDEOS} VIDEOS (DO NOT USE): ${ctx.bannedVisualElements.slice(0, 60).join(', ')}`]
      : []),
    '',
    `Channel: ${ctx.channel}`,
    `Topic: ${ctx.topic}`,
    `Run / Variation ID: ${runId}`,
    `Global visual_theme: ${JSON.stringify(visualTheme)}`,
    `Current time-slice: ${block.start_sec.toFixed(1)}s to ${block.end_sec.toFixed(1)}s (${dur}s)`,
    `Spoken segment: "${block.spoken_segment}"`,
    `Visual goal from Pass 1: ${block.visual_goal}`,
    `Suggested layout_hint: ${block.layout_hint || 'center'} | card_type_hint: ${block.card_type_hint || 'insight_card'}`,
    '',
    'Return valid JSON matching the schema with: layout, elements, text_layers, emphasis, typography, transition_out, instant_visuals, narrative_links (including carry_from_prev, relation_label, character_interaction, rule_flex_choice), director_note. Return valid JSON only.'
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
    // Uzun cümleleri 2.5-3.5 sn'lik bloklara böl — ancak tek cümlede 2+ sayısal karşılaştırma varsa
    // (örn. "two percent ... twenty percent") cümleyi ortadan bölme ki compare_bars birlikte görünür kalsın!
    for (const line of units) {
      const words = line.split(/\s+/).filter(Boolean);
      const hasNumericComparison = extractSpokenNumbers(line).length >= 2;
      if (words.length > 14 && !hasNumericComparison && segments.length + 1 < desiredCount) {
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
      top_text: ctx.lang === 'tr' ? `SAHNE ${block.index + 1}` : `SCENE ${block.index + 1}`,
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

function clampMaxTwoWords(raw) {
  const words = String(raw || '')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean)
    .slice(0, 2);
  const dangling = new Set(['&', 'and', 'of', 'to', 'in', 'for', 'the', 'a', 'an', 'with', 'at', 'by', 'on', 'from', 've', 'ile']);
  while (words.length > 1 && dangling.has(words[words.length - 1].toLowerCase())) {
    words.pop();
  }
  return words.join(' ');
}

const WRITTEN_NUMBERS = Object.freeze({
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
  ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16,
  seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50,
  sixty: 60, seventy: 70, eighty: 80, ninety: 90, hundred: 100,
  bir: 1, iki: 2, üç: 3, dört: 4, beş: 5, altı: 6, yedi: 7, sekiz: 8, dokuz: 9,
  on: 10, yirmi: 20, otuz: 30, kırk: 40, elli: 50, altmış: 60, yetmiş: 70, seksen: 80, doksan: 90, yüz: 100
});

function parseWordNumber(phrase) {
  const clean = String(phrase || '').toLowerCase().replace(/-/g, ' ').trim();
  if (/^\d+(?:[.,]\d+)?$/.test(clean)) return Number(clean.replace(',', '.'));
  const parts = clean.split(/\s+/).filter(Boolean);
  let total = 0;
  let matched = false;
  for (const p of parts) {
    if (Object.prototype.hasOwnProperty.call(WRITTEN_NUMBERS, p)) {
      total += WRITTEN_NUMBERS[p];
      matched = true;
    }
  }
  return matched ? total : null;
}

function inferLabelNearNumber(text, matchIndex, matchLen) {
  const after = String(text || '').slice(matchIndex + matchLen, matchIndex + matchLen + 42).toLowerCase();
  const before = String(text || '').slice(Math.max(0, matchIndex - 32), matchIndex).toLowerCase();
  const ctx = `${before} ${after}`;
  if (/body\s+weight|weight|ağırlık|ağırlığın/.test(after) || /weight/.test(ctx)) return 'BODY WEIGHT';
  if (/energy|enerji|calories/.test(after) || /burns|energy/.test(ctx)) return 'ENERGY USED';
  if (/quiet\s+pause|pause|break|rest|mola|dinlen/.test(after)) return 'QUIET PAUSE';
  if (/yes|agree|compliance|evet/.test(ctx)) return 'YES RATE';
  if (/memory|hafıza/.test(ctx)) return 'MEMORY';
  if (/heart|bpm|pulse|nabız/.test(ctx)) return 'HEART RATE';
  const wordsAfter = after
    .replace(/^[^a-zçğıöşü]+/i, '')
    .split(/\s+/)
    .map((w) => w.replace(/[^a-zçğıöşü]/gi, ''))
    .filter((w) => w.length >= 3 && !/^(of|the|your|our|to|in|and|for|from|percent|yüzde|minute|minutes|second|seconds|with|that|this)$/.test(w));
  if (wordsAfter.length) return clampMaxTwoWords(wordsAfter.slice(0, 2).join(' ')).toUpperCase();
  return 'KEY STAT';
}

/**
 * Anlatımdaki hem rakamsal (2%, 20%, 60%, 93%, 5-minute) hem yazılı (two percent, twenty percent,
 * sixty to ninety-three, five-minute, yüzde yirmi) sayı, yüzde ve karşılaştırmaları çıkarır.
 */
function extractSpokenNumbers(text) {
  const src = String(text || '');
  const found = [];
  const usedRanges = [];
  const overlaps = (s, e) => usedRanges.some(([a, b]) => s < b && e > a);

  // 1) "from X to Y" / "X to Y" percent/comparison pattern (e.g. "from sixty to ninety-three" or "60% to 93%")
  const rangeRx = /\b(?:from\s+)?(\d+(?:[.,]\d+)?%?|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety(?:[-\s](?:one|two|three|four|five|six|seven|eight|nine))?)\s*(?:percent|%)?\s+(?:to|versus|vs\.?)\s+(\d+(?:[.,]\d+)?%?|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety(?:[-\s](?:one|two|three|four|five|six|seven|eight|nine))?)\s*(percent|%)?/gi;
  let m;
  while ((m = rangeRx.exec(src)) !== null) {
    const v1 = parseWordNumber(m[1].replace(/%/g, ''));
    const v2 = parseWordNumber(m[2].replace(/%/g, ''));
    if (v1 != null && v2 != null) {
      const hasPct = /percent|%/i.test(src.slice(Math.max(0, m.index - 24), m.index + m[0].length + 14));
      const unit = hasPct ? '%' : '';
      usedRanges.push([m.index, m.index + m[0].length]);
      found.push({ value: v1, unit, phrase: m[1].trim(), label: 'WITHOUT', index: m.index, isRangeStart: true });
      found.push({ value: v2, unit, phrase: m[2].trim(), label: 'WITH IT', index: m.index + m[0].indexOf(m[2]), isRangeEnd: true });
    }
  }

  // 2) Numeric digits with optional units (2%, 20%, 5-minute, 93%, 3x)
  const digitRx = /\b(\d+(?:[.,]\d+)?)\s*(%|percent|x|min(?:ute)?s?|sec(?:ond)?s?|hours?|years?|sn|dk|yıl)?\b/gi;
  while ((m = digitRx.exec(src)) !== null) {
    if (overlaps(m.index, m.index + m[0].length)) continue;
    const val = Number(m[1].replace(',', '.'));
    if (!Number.isFinite(val)) continue;
    const rawUnit = String(m[2] || '').toLowerCase();
    let unit = '';
    if (rawUnit === '%' || rawUnit === 'percent') unit = '%';
    else if (rawUnit.startsWith('min') || rawUnit === 'dk') unit = ' MIN';
    else if (rawUnit.startsWith('sec') || rawUnit === 'sn') unit = ' SEC';
    else if (rawUnit.startsWith('hour')) unit = ' HR';
    else if (rawUnit.startsWith('year') || rawUnit === 'yıl') unit = ' YR';
    else if (rawUnit === 'x') unit = '×';
    if (!unit && val === 1 && !/\b1\b/.test(m[0])) continue;
    usedRanges.push([m.index, m.index + m[0].length]);
    found.push({
      value: val,
      unit,
      phrase: m[0].trim(),
      label: inferLabelNearNumber(src, m.index, m[0].length),
      index: m.index
    });
  }

  // 3) Written English/Turkish numbers with units (two percent, twenty percent, five-minute, ninety-three, yüzde yirmi)
  const wordNumRx = /\b(?:yüzde\s+)?((?:twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)[-\s](?:one|two|three|four|five|six|seven|eight|nine)|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|iki|üç|dört|beş|on|yirmi|otuz|kırk|elli|altmış|yetmiş|seksen|doksan|yüz)(?:[-\s]+(percent|%|minute|minutes|second|seconds|hour|hours|times|yıl|dakika|saniye))?\b/gi;
  while ((m = wordNumRx.exec(src)) !== null) {
    if (overlaps(m.index, m.index + m[0].length)) continue;
    const full = m[0];
    const hasUnit = Boolean(m[2]) || /^yüzde\s+/i.test(full);
    const val = parseWordNumber(m[1]);
    if (val == null) continue;
    // Skip bare small words without unit unless >= 20 or explicitly paired with percent/unit
    if (!hasUnit && val < 20) continue;
    const rawUnit = String(m[2] || '').toLowerCase();
    let unit = '';
    if (/^yüzde\s+/i.test(full) || rawUnit === 'percent' || rawUnit === '%') unit = '%';
    else if (rawUnit.startsWith('min') || rawUnit === 'dakika') unit = ' MIN';
    else if (rawUnit.startsWith('sec') || rawUnit === 'saniye') unit = ' SEC';
    else if (rawUnit.startsWith('hour')) unit = ' HR';
    else if (rawUnit === 'times') unit = '×';
    usedRanges.push([m.index, m.index + m[0].length]);
    found.push({
      value: val,
      unit,
      phrase: full.trim(),
      label: inferLabelNearNumber(src, m.index, full.length),
      index: m.index
    });
  }

  return found.sort((a, b) => a.index - b.index);
}

/**
 * Pass 1 için videonun fikrini taşıyan tek anahtar kelimeyi (hero_word) belirler.
 */
function inferHeroWord(topic, narration, explicitHero) {
  const exp = String(explicitHero || '').replace(/[^0-9A-Za-zÇĞİÖŞÜçğıöşü%'-]/g, '').trim();
  if (exp && exp.length >= 2 && exp.length <= 18) return exp.toLowerCase();
  const blob = `${topic || ''} ${narration || ''}`;
  // Explicit pattern: "word because", "word 'X'", "adding the word X"
  const explicitWordMatch = blob.match(/\b(?:the\s+word|adding\s+(?:the\s+)?word|use\s+a\s+short)\s+["'“”]?([a-zçğıöşü]{3,16})["'“”]?/i);
  if (explicitWordMatch) return explicitWordMatch[1].toLowerCase();
  // Most repeated meaningful content word (3+ times in narration, e.g. "because", "brain", "focus")
  const stop = new Set([
    'the', 'and', 'for', 'that', 'this', 'with', 'from', 'into', 'your', 'they', 'them', 'have', 'when', 'what', 'why', 'how',
    'just', 'like', 'more', 'only', 'even', 'very', 'also', 'people', 'make', 'makes', 'work', 'word', 'simple', 'ordinary',
    'bir', 've', 'ile', 'ama', 'için', 'gibi', 'daha', 'çok', 'olan', 'olarak', 'bu', 'şu'
  ]);
  const counts = new Map();
  for (const raw of blob.toLowerCase().replace(/[^a-zçğıöşü\s]/gi, ' ').split(/\s+/)) {
    if (raw.length < 4 || stop.has(raw)) continue;
    counts.set(raw, (counts.get(raw) || 0) + 1);
  }
  const ranked = [...counts.entries()].sort((a, b) => b[1] - a[1] || b[0].length - a[0].length);
  if (ranked.length && ranked[0][1] >= 2) return ranked[0][0];
  return ranked.length ? ranked[0][0] : 'focus';
}

function sanitizeFreeSubject(raw) {
  const clean = String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9çğıöşü]+/gi, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48);
  if (!clean || clean === 'none' || clean === 'null' || clean === 'undefined' || clean === 'smart_emblem' || clean === 'character') {
    return '';
  }
  return clean;
}

function buildLiteralPhraseSubject(phrase, fallbackSlug) {
  const stop = new Set([
    'the', 'and', 'for', 'with', 'that', 'this', 'from', 'your', 'into', 'when', 'what', 'then',
    'was', 'were', 'are', 'been', 'have', 'has', 'had', 'yet', 'but', 'not', 'its', 'you', 'may',
    'they', 'them', 'over', 'some', 'someone', 'today', 'very', 'just', 'like', 'more', 'most',
    'used', 'calling', 'every', 'time', 'give', 'about', 'there', 'their', 'here', 'finally', 'really',
    'bir', 've', 'ile', 'ama', 'için', 'gibi', 'daha', 'çok', 'olan', 'olarak', 'bu', 'şu'
  ]);
  const words = String(phrase || '')
    .toLowerCase()
    .replace(/[^a-z0-9çğıöşü\s-]+/gi, ' ')
    .split(/[\s-]+/)
    .map((w) => w.trim())
    .filter((w) => w.length >= 3 && !stop.has(w));
  const picked = [];
  for (const w of words) {
    if (!picked.includes(w)) picked.push(w);
    if (picked.length >= 2) break;
  }
  if (picked.length) return sanitizeFreeSubject(picked.join('_')) || sanitizeFreeSubject(fallbackSlug) || 'topic_beat';
  return sanitizeFreeSubject(fallbackSlug) || 'topic_beat';
}

/**
 * Pass 1 için hook'un iddiasıyla doğrudan uyumlu görseli seçer.
 * Sabit whitelist kısıtı olmadan Gemini'nin ürettiği serbest konu adlarını (goldfish, fishbowl, lever, x_ray_hands vb.) korur.
 */
function inferHookVisual(hookText, explicitHookVisual, topicContext) {
  const fullCtx = `${hookText || ''} ${topicContext || ''}`;
  const exp = sanitizeFreeSubject(explicitHookVisual);
  if (exp && !isSubjectOffTopicForDomain(exp, hookText, fullCtx)) {
    return exp;
  }
  const s = fullCtx.toLowerCase();
  if (/\b(goldfish_lever|goldfish.*lever|underwater.*lever)\b|kaldıraç.*balık|balık.*kaldıraç/i.test(s)) return 'goldfish_lever';
  if (/\b(fishbowl_vs_tank|cramped\s+fishbowl|small\s+bowl.*wide\s+tank|bowl.*aquarium)\b|küçük\s+fanus.*akvaryum/i.test(s)) return 'fishbowl_vs_tank';
  if (/\b(goldfish|fishbowl|aquarium)\b|japon\s+balı|fanus/i.test(s)) return 'goldfish_swim';
  if (/\b(x[- ]?ray|radiograph|left\s+and\s+right\s+hand|both\s+hands)\b|röntgen|sol.*sağ\s+el/i.test(s)) return 'xray_compare';
  if (/\b(synovial|joint\s+fluid|gas\s+bubbles?|cavitation)\b|sinovyal|gaz\s+kabarcı/i.test(s)) return 'synovial_bubbles';
  if (/\b(knuckle|knuckles|cracked\s+only\s+his\s+left\s+hand|arthritis|left\s+hand|joint\s+crack)\b|parmak\s+çıtlat|eklem\s+kireç/i.test(s)) return 'hand_joint';
  if (/\b(clinical\s+study|medical\s+research|ig\s+nobel)\b|klinik\s+araştırma/i.test(s)) return 'clinical_study';
  if (/\b(sixty\s+years|60\s+years|decades?\s+experiment)\b|60\s+yıl|altmış\s+yıl/i.test(s)) return 'calendar_years';
  if (/\b(octopus|octopuses|cephalopod|squid|tentacle)\b|ahtapot|dokunaç/i.test(s)) return 'octopus_creature';
  if (/\b(three\s+hearts?|3\s+hearts?|branchial)\b|üç\s+kalp|3\s+kalp/i.test(s)) return 'three_hearts';
  if (/\b(gill|gills)\b|solungaç/i.test(s)) return 'gills_ocean';
  if (/\b(ocean|deep\s+sea|marine|underwater|reef)\b|okyanus|derin\s+deniz/i.test(s)) return 'ocean_deep';
  if (/\b(dna|evolution|evolve|blueprint|genetic)\b|evrim|genetik/i.test(s)) return 'dna_evolution';
  if (/\b(exhausted|tired|drained|burnout|energy|fatigue|yorgun|bitkin|tüken)\b/i.test(s)) return 'battery_charge';
  if (/\b(thinking|brain|mind|memory|focus|beyin|zihin|düşün)\b/i.test(s)) return 'brain_signal';
  if (/\b(word|say\s+yes|persua|request|favor|because|kelime|ikna|evet)\b/i.test(s)) return 'word_speech';
  if (/\b(cold|ice|icy|frost|splash|dive\s+reflex|soğuk|buz)\b/i.test(s)) return 'cold_splash';
  if (/\b(lightning|storm|thunder|yıldırım|fırtına)\b/i.test(s)) return 'nerve_signal';
  if (/\b(heart|pulse|music|rhythm|kalp|nabız|müzik)\b/i.test(s)) return 'heart_pulse';
  if (/\b(sleep|night|dream|rest|uyku|dinlen)\b/i.test(s)) return 'sleep_moon';
  if (/\b(myth|lie|false|efsane|yanlış)\b/i.test(s)) return 'versus_split';
  return inferInstantSubject(s, null, 0, '', fullCtx);
}

function validateVisualItemData(item) {
  const issues = [];
  if (!item || typeof item !== 'object') return ['item missing'];
  const vt = String(item.visual_type || 'svg_metaphor').trim().toLowerCase();
  if (!VISUAL_TYPES.includes(vt)) issues.push(`invalid visual_type: ${vt}`);
  const data = item.data && typeof item.data === 'object' ? item.data : null;
  if (vt !== 'svg_metaphor' && !data) {
    issues.push(`${vt} requires data object`);
    return issues;
  }
  if (vt === 'number_card' && (!Number.isFinite(Number(data.value)) && !String(data.display || '').trim())) {
    issues.push('number_card requires numeric value');
  }
  if (vt === 'compare_bars' && (!Array.isArray(data.bars) || data.bars.length < 2)) {
    issues.push('compare_bars requires at least 2 bars');
  }
  if (vt === 'word_card' && !String(data.word || '').trim()) {
    issues.push('word_card requires data.word');
  }
  if (vt === 'ab_bubbles' && (!data.bubble_a || !data.bubble_b)) {
    issues.push('ab_bubbles requires bubble_a and bubble_b');
  }
  if (vt === 'steps' && (!Array.isArray(data.steps) || data.steps.length < 2)) {
    issues.push('steps requires at least 2 steps');
  }
  if (vt === 'before_after' && (!data.before || !data.after)) {
    issues.push('before_after requires before and after');
  }
  if (item.callout_text && String(item.callout_text).trim().split(/\s+/).length > 2) {
    issues.push('callout_text exceeds 2 words');
  }
  return issues;
}

/**
 * Bileşen seviyesinde minimum font boyutu (>= 44px) lint denetimi.
 */
function lintMinCanvasFontSizes(sourceCode, minPx) {
  const threshold = Number(minPx) || MIN_CANVAS_LABEL_PX;
  const violations = [];
  const src = String(sourceCode || '');
  const rx = /fontSize\s*:\s*(\d+(?:\.\d+)?)/g;
  let match;
  while ((match = rx.exec(src)) !== null) {
    const val = Number(match[1]);
    if (Number.isFinite(val) && val < threshold) {
      violations.push({ fontSize: val, index: match.index });
    }
  }
  return { ok: violations.length === 0, minPx: threshold, violations };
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

  const fullText = blocks.map((b) => b.spoken_segment).join(' ') || ctx.narration;
  const hero_word = inferHeroWord(ctx.topic, fullText, raw && raw.hero_word);
  const hook_visual = inferHookVisual((blocks[0] && blocks[0].spoken_segment) || ctx.topic, raw && raw.hook_visual, `${ctx.topic} ${fullText}`);

  return { visual_theme: theme, hero_word, hook_visual, blocks };
}

function inferInstantSubject(phrase, fallbackPool, idx, prevSubject, topicContext) {
  const s = String(phrase || '').toLowerCase();
  const fullCtx = `${phrase || ''} ${topicContext || ''}`;
  let picked = '';
  // 1) Somut etimoloji, akvaryum/balık, tıbbi/anatomi, deney, deniz/biyoloji/evrim eşleşmeleri (alakasız sembollerden ÖNCE!)
  if (/\b(dagger.*smile|smile.*dagger|polite.*insult|insult.*polite)\b/i.test(s)) picked = 'dagger_to_smile';
  else if (/\b(sharp\s+insult|as\s+an\s+insult|insult|dagger)\b|hakaret|hançer/i.test(s)) picked = 'dagger';
  else if (/\b(latin_scroll|latin_root|manuscript_scroll|latin\s+\w+|nescius|etymolog|entered\s+english|ignorant)\b|latince|etimoloji/i.test(s)) picked = 'latin_scroll';
  else if (/\b(semantic_evolution|evolution_path|evolution_timeline|foolish.*refined|fussy.*precise|foolish|fussy|precise|refined|semantic\s+(?:shift|evolution))\b|anlam\s+evrim/i.test(s)) picked = 'semantic_evolution';
  else if (/\b(seventeen[- ]hundreds|1700s?|1800s?|1600s?)\b/i.test(s)) picked = 'clock_1700s';
  else if (/\b(sharp_edge_softening|edge_to_warmth|harsh\s+edge|vanished|soften)\b/i.test(s)) picked = 'sharp_edge_softening';
  else if (/\b(warm\s+and\s+pleasant|pleasant|warm\b|polite\b|smile)\b|sıcak|hoş|kibar/i.test(s)) picked = 'smile_icon';
  else if (/\b(warm_compliment|casual\s+compliment|flip\s+in\s+meaning|thumbs_up|compliment)\b|iltifat/i.test(s)) picked = 'warm_compliment';
  else if (/\b(goldfish_lever|push\s+a\s+lever|experimental\s+lever|underwater.*lever|lever\s+at\s+specific|pushing\s+a\s+lever|trained\s+goldfish)\b|kaldıraç.*balık|balık.*kaldıraç|kaldırac/i.test(s)) picked = 'goldfish_lever';
  else if (/\b(fishbowl_vs_tank|cramped\s+fishbowl|small\s+bowl.*wide\s+tank|wide\s+tank|fishbowl|aquarium|tank)\b|fanus|akvaryum/i.test(s)) picked = 'fishbowl_vs_tank';
  else if (/\b(calendar_timeline|calendar\s+timeline|five\s+months|for\s+months|months\s+later|months\s+of\s+memory|months)\b|beş\s+ay|aylarca|takvim/i.test(s)) picked = 'calendar_timeline';
  else if (/\b(crossed_timer|crossed[- ]out.*timer|three[- ]?second|3[- ]?second)\b|üç\s+saniye|3\s+saniye/i.test(s)) picked = 'crossed_timer';
  else if (/\b(goldfish|happy\s+goldfish|goldfish\s+swimming|pet\s+fish)\b|japon\s+balı/i.test(s)) picked = 'goldfish_swim';
  else if (/\b(x[- ]?ray|radiograph|scan|scans|left\s+and\s+right|both\s+hands|no\s+difference\s+in\s+arthritis|identical\s+joints)\b|röntgen|tarama|sol\s+ve\s+sağ\s+el/i.test(s)) picked = 'xray_compare';
  else if (/\b(synovial|joint\s+fluid|gas\s+bubbles?|bubbles?\s+form|nitrogen|cavitation|pop\s+comes\s+from|cartilage)\b|sinovyal|eklem\s+sıvı|gaz\s+kabarcı|kabarcık/i.test(s)) picked = 'synovial_bubbles';
  else if (/\b(knuckle|knuckles|left\s+hand|right\s+hand|cracked|cracking|hand\s+anatomy|arthritis|grinding\s+bones|joint|joints)\b|parmak\s+çıtlat|el\s+eklem|eklem|kireçlenme/i.test(s)) picked = 'hand_joint';
  else if (/\b(sixty\s+years|60\s+years|every\s+day\s+for|decades?|long[- ]term\s+experiment|years?\s+later|calendar)\b|60\s+yıl|altmış\s+yıl|on\s+yıl|takvim/i.test(s)) picked = 'calendar_years';
  else if (/\b(clinical|medical\s+fact|research|study|studies|larger\s+studies|doctor|ig\s+nobel|verified|evidence|proved|proves|confirmed)\b|klinik|tıbbi\s+gerçek|araştırma|doktor|kanıt/i.test(s)) picked = 'clinical_study';
  else if (/\b(three\s+hearts?|3\s+hearts?|branchial|systemic\s+heart)\b|üç\s+kalp|3\s+kalp/i.test(s)) picked = 'three_hearts';
  else if (/\b(gill|gills)\b|solungaç/i.test(s)) picked = 'gills_ocean';
  else if (/\b(tentacle|arms?)\b.*\b(brain|neuron|nerve|think|independent|mini|signal)\b|\b(mini[- ]brains?|distributed\s+(?:brain|nerv|neuron))\b|kollarındaki\s+sinir|dokunaç.*sinir/i.test(s)) picked = 'tentacle_neurons';
  else if (/\b(octopus|octopuses|octopi|cephalopod|squid|tentacle|tentacles|sucker|camouflage)\b|ahtapot|dokunaç|kafadanbacaklı/i.test(s)) picked = 'octopus_creature';
  else if (/\b(dna|evolution|evolve|evolved|genetic|gene|species|blueprint|ancestor|lineage)\b|evrim|genetik|tür|soyağacı/i.test(s)) picked = 'dna_evolution';
  else if (/\b(ocean|deep\s+sea|marine|underwater|sea|reef|whale|shark|aquatic|coral|depth)\b|okyanus|derin\s+deniz|deniz\s+altı|deniz/i.test(s)) picked = 'ocean_deep';
  else if (/\b(book|read|reading|page|chapter|library|study|story|journal)\b|kitap|sayfa|okuma|kütüphane/i.test(s)) picked = 'book_pages';
  else if (/\b(compass|direction|navigate|journey|map|north|guide|choice)\b|pusula|yön|harita|yolculuk|rota/i.test(s)) picked = 'compass_map';
  else if (/\b(hourglass|sand|patience|aging|deadline|fleeting|decade)\b|kum saati|sabır|ömür/i.test(s)) picked = 'hourglass_sand';
  else if (/\b(mirror|reflect|reflection|self|ego|identity|confidence)\b|ayna|yansıma|benlik|kimlik|özgüven/i.test(s)) picked = 'mirror_reflection';
  else if (/\b(coffee|caffeine|espresso|tea|morning|cup|mug)\b|kahve|kafein|çay|fincan/i.test(s)) picked = 'coffee_steam';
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
  else if (/\b(cold|ice|icy|frost|splash|freeze|chill|dive\s+reflex)\b|soğuk|buz|don/i.test(s)) picked = 'cold_splash';
  else if (/\b(nerve|vagus|reflex|signal|impulse|trigger|electric|zap|neuron|neural|sensory)\b|sinir|refleks|sinyal|tetik|nöron/i.test(s)) picked = 'nerve_signal';
  else if (/\b(heart|beat|pulse|bpm|chest|calm|rhythm|music|song|blood|pump|circulat)\b|kalp|nabız|ritim|müzik|kan|pompa/i.test(s)) picked = 'heart_pulse';
  else if (/\b(breath|lung|oxygen|inhale|exhale|air)\b|nefes|akciğer|oksijen/i.test(s)) picked = 'breath_lungs';
  else if (/\b(brain|mind|memory|thought|focus|attention|think|intelligence|smart)\b|beyin|zihin|hafıza|odak|zeka/i.test(s)) picked = 'brain_signal';
  else if (/\b(gauge|meter|speed|rate|fast|slow|level|percent|count|surge|drop|second)\b|hız|sayaç|seviye|yüzde|saniye/i.test(s)) picked = 'gauge_counter';
  else if (/\b(versus|vs|compare|opposite|instead|actually|myth|fact|more|less|better|worse)\b|karşı|yerine|aslında|efsane|gerçek|fark/i.test(s)) picked = 'versus_split';
  else if (/\b(protect|shield|guard|safe|defend|immune|save|conserve|survive)\b|koru|kalkan|güven|tasarruf|hayatta/i.test(s)) picked = 'shield_protect';
  else if (/\b(eye|see|look|watch|notice|illusion|pattern|vision)\b|göz|gör|bak|fark|algı/i.test(s)) picked = 'eye_perception';
  else if (/\b(sound|voice|wave|hear|ear|tone|whisper)\b|ses|dalga|duy|kulak/i.test(s)) picked = 'sound_waves';
  else if (/\b(clock|time|hour|minute|instant|immediately|now)\b|saat|zaman|anında|hemen/i.test(s)) picked = 'clock_anim';
  else if (/\b(arrow|shift|move|flow|path|lead|turn|switch|change)\b|ok|akış|yön|değiş|geçiş/i.test(s)) picked = 'arrow';
  else if (/\b(idea|spark|trick|hack|discover|why|wonder)\b|fikir|ipucu|neden|merak/i.test(s)) picked = 'lightbulb';
  else if (/\b(word|say|speak|talk|language|phrase|ask)\b|kelime|konuş|dil|söz/i.test(s)) picked = 'word_speech';
  else if (/\b(balance|scale|weigh|steady|equilibrium)\b|denge|terazi/i.test(s)) picked = 'scale_balance';
  else if (/\b(money|price|cost|buy|sell|rich|profit)\b|para|fiyat|kazanç/i.test(s)) picked = 'money_growth';
  else if (/\b(sleep|night|dream|rest|bed)\b|uyku|gece|dinlen/i.test(s)) picked = 'sleep_moon';
  else if (/\b(magnet|pull|draw|habit|crave|hook)\b|mıknatıs|çek|alışkanlık/i.test(s)) picked = 'magnet_focus';
  else if (/\b(space|planet|galaxy|universe|star|orbit|solar)\b|uzay|gezegen|galaksi|evren/i.test(s)) picked = 'cosmos_space';
  else if (/\b(bee|honey|hive|nectar)\b|arı|bal\b|kovan/i.test(s)) picked = 'bee_honey';
  else if (/\b(water|molecule|liquid|h2o|fluid)\b|su|molekül|sıvı/i.test(s)) picked = 'water_molecule';

  if (picked && picked !== prevSubject && !isSubjectOffTopicForDomain(picked, phrase, fullCtx)) return picked;
  const domain = detectTopicDomain(fullCtx);
  const rawDomainPool = DOMAIN_SAFE_FALLBACKS[domain] || DOMAIN_SAFE_FALLBACKS.general_editorial;
  const domainPool = rawDomainPool.filter((cand) => !isSubjectOffTopicForDomain(cand, phrase, fullCtx));
  const safeDomainPool = domainPool.length ? domainPool : rawDomainPool;
  const pool = (fallbackPool && fallbackPool.length)
    ? fallbackPool.filter((cand) => !isSubjectOffTopicForDomain(cand, phrase, fullCtx))
    : safeDomainPool;
  const effectivePool = pool.length ? pool : safeDomainPool;
  for (let offset = 0; offset < effectivePool.length; offset++) {
    const cand = effectivePool[(idx + offset) % effectivePool.length];
    if (cand && cand !== prevSubject) return cand;
  }
  return picked || effectivePool[0];
}

function actionForSubject(subject, idx, prevAction) {
  const map = {
    hand_joint: 'tap_ripple',
    synovial_bubbles: 'drop_splash',
    xray_compare: 'compare_tilt',
    clinical_study: 'unlock_pop',
    calendar_years: 'count_surge',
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
  let picked = map[subject] || INSTANT_ACTIONS[idx % INSTANT_ACTIONS.length];
  if (prevAction && picked === prevAction) {
    picked = INSTANT_ACTIONS[(INSTANT_ACTIONS.indexOf(picked) + 1 + (idx % 3)) % INSTANT_ACTIONS.length];
  }
  return picked;
}

function resolveNonRepeatingSubject(candidate, phrase, fullCtx, idx, usedInVideo, bannedSet) {
  const used = usedInVideo instanceof Set ? usedInVideo : null;
  const banned = bannedSet instanceof Set ? bannedSet : null;
  const isBlocked = (slug) => {
    const norm = sanitizeFreeSubject(slug);
    if (!norm) return true;
    if (used && used.has(norm)) return true;
    if (banned && banned.has(norm)) return true;
    return false;
  };
  const cleanCand = sanitizeFreeSubject(candidate);
  if (cleanCand && !isBlocked(cleanCand)) return cleanCand;

  const domain = detectTopicDomain(fullCtx);
  const domainPool = (DOMAIN_SAFE_FALLBACKS[domain] || DOMAIN_SAFE_FALLBACKS.general_editorial)
    .filter((m) => !isBlocked(m) && !isSubjectOffTopicForDomain(m, phrase, fullCtx));
  if (domainPool.length) {
    return domainPool[Math.abs(Number(idx) || 0) % domainPool.length];
  }

  const literalBase = buildLiteralPhraseSubject(phrase, cleanCand || `scene_concept_${(Number(idx) || 0) + 1}`);
  if (!isBlocked(literalBase)) return literalBase;

  const suffixes = ['diagram', 'detail', 'flow', 'shift', 'view', 'motion', 'focus', 'contrast', 'model', 'signal', 'map', 'lens'];
  for (let s = 0; s < suffixes.length; s++) {
    const attempt = sanitizeFreeSubject(`${literalBase}_${suffixes[(s + (Number(idx) || 0)) % suffixes.length]}`);
    if (attempt && !isBlocked(attempt)) return attempt;
  }
  let counter = 2;
  while (counter < 40) {
    const attempt = sanitizeFreeSubject(`${literalBase}_v${counter}`);
    if (attempt && !isBlocked(attempt)) return attempt;
    counter++;
  }
  return literalBase || cleanCand || 'topic_beat';
}

function buildLocalInstantVisuals(block, lang, opts) {
  const options = opts || {};
  const dataVisualsOn = options.dataVisuals !== false;
  const heroWord = String(options.heroWord || '').trim().toLowerCase();
  const hookVisual = String(options.hookVisual || '').trim();
  const isFirstBlock = Number(block.index) === 0;
  const isLastBlock = Boolean(options.isLastBlock);
  const usedInVideo = options.usedInVideo instanceof Set ? options.usedInVideo : null;
  const bannedSet = options.bannedSet instanceof Set ? options.bannedSet : null;
  const spoken = String(block.spoken_segment || (block.text_layers && block.text_layers.spoken_line) || '').replace(/\s+/g, ' ').trim();
  const blockVisualHints = [
    block.visual_goal || '',
    block.director_note || '',
    Array.isArray(block.elements) ? block.elements.map((e) => (e && e.name) || '').join(' ') : ''
  ].filter(Boolean).join(' ');
  const words = spoken.split(/\s+/).filter(Boolean);
  const cueCount = Math.max(3, Math.min(4, Math.ceil(words.length / 4)));
  const perCue = Math.max(1, Math.ceil(words.length / cueCount));
  const posCycle = ['upper_left', 'mid_right', 'lower_center', 'upper_right', 'mid_left', 'center_hero'];
  const posOffset = (Number(block.index) || 0) * 2;
  const cues = [];
  let prevSubject = '';

  const spokenNums = dataVisualsOn ? extractSpokenNumbers(spoken) : [];
  const lowerSpoken = spoken.toLowerCase();
  const hasAbStudy = dataVisualsOn && (
    /\b(copy[- ]line|xerox|favor|request|without\s+(?:a\s+)?reason|obvious\s+reason|because\s+i\s+need|a\/b\s+test|two\s+versions|gerekçesiz|gerekçeli)\b/i.test(lowerSpoken)
  );
  const mentionsHeroWord = Boolean(dataVisualsOn && heroWord && new RegExp(`\\b${heroWord.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(lowerSpoken));
  let emittedCompare = false;
  let emittedAb = false;
  let emittedHeroWord = false;
  const usedNumberIndices = new Set();

  for (let i = 0; i < cueCount; i++) {
    const slice = words.slice(i * perCue, (i + 1) * perCue);
    const phrase = slice.join(' ') || spoken || `beat ${i + 1}`;
    const enterRatio = round2(i / cueCount);
    const exitRatio = round2(i === cueCount - 1 ? 1.0 : Math.min(1.0, (i + 1) / cueCount + 0.04));

    let visualType = 'svg_metaphor';
    let visualData = null;
    let triggerPhrase = phrase.slice(0, 48);
    let subject = (isFirstBlock && i === 0 && hookVisual && !isSubjectOffTopicForDomain(hookVisual, `${phrase} ${blockVisualHints}`, options.topicContext || spoken))
      ? hookVisual
      : inferInstantSubject(i === 0 ? `${blockVisualHints} ${phrase}` : phrase, null, (Number(block.index) || 0) * 3 + i, prevSubject, `${blockVisualHints} ${options.topicContext || spoken}`);
    if (usedInVideo || bannedSet) {
      subject = resolveNonRepeatingSubject(subject, phrase, `${phrase} ${blockVisualHints} ${options.topicContext || spoken}`, (Number(block.index) || 0) * 4 + i, usedInVideo, bannedSet);
      if (usedInVideo) usedInVideo.add(subject);
    }

    // 1) A/B experiment / two-version request bubbles
    if (hasAbStudy && !emittedAb && (i === 1 || (i === 0 && spokenNums.length < 2))) {
      emittedAb = true;
      visualType = 'ab_bubbles';
      const statA = spokenNums[0] ? `${spokenNums[0].value}${spokenNums[0].unit || '%'}` : '60%';
      const statB = spokenNums[1] ? `${spokenNums[1].value}${spokenNums[1].unit || '%'}` : '93%';
      const isCopy = /cop(y|ies)/i.test(lowerSpoken);
      visualData = {
        bubble_a: { tag: 'NO REASON', quote: isCopy ? 'May I use the copier?' : 'Can I go first?', stat: statA },
        bubble_b: { tag: heroWord ? `+ ${heroWord.toUpperCase()}` : '+ BECAUSE', quote: isCopy ? 'Because I need copies.' : 'Because I need this.', stat: statB }
      };
      subject = 'word_speech';
    }
    // 2) Two or more spoken numbers -> compare_bars (first) + number_card (second)
    else if (spokenNums.length >= 2 && !emittedCompare) {
      emittedCompare = true;
      visualType = 'compare_bars';
      const n1 = spokenNums[0];
      const n2 = spokenNums[1];
      visualData = {
        title: (n1.unit === '%' || n2.unit === '%') ? 'REAL RATIO' : 'COMPARISON',
        unit: n1.unit || n2.unit || '%',
        bars: [
          { label: clampMaxTwoWords(n1.label || 'FIRST'), value: n1.value, unit: n1.unit || '%' },
          { label: clampMaxTwoWords(n2.label || 'SECOND'), value: n2.value, unit: n2.unit || '%' }
        ]
      };
      triggerPhrase = `${n1.phrase} ${n2.phrase}`.slice(0, 48);
      subject = 'comparison_bars';
      usedNumberIndices.add(0);
    }
    // 3) Single spoken number or remaining number -> number_card
    else if (spokenNums.length >= 1) {
      const nextNumIdx = spokenNums.findIndex((_, idx) => !usedNumberIndices.has(idx));
      if (nextNumIdx >= 0) {
        usedNumberIndices.add(nextNumIdx);
        const numObj = spokenNums[nextNumIdx];
        visualType = 'number_card';
        visualData = {
          value: numObj.value,
          unit: numObj.unit || '',
          label: clampMaxTwoWords(numObj.label || 'KEY STAT'),
          sublabel: ''
        };
        triggerPhrase = numObj.phrase.slice(0, 48);
        // Konunun kendi somut görselini koru; sabit 'gauge_counter' kelimesini zorla dayatma
        if (!subject || subject === 'smart_emblem') subject = 'gauge_counter';
      }
    }

    // 4) Hero word card on first mention or closing sentence (TRIGGER WORD / KEY WORD yapay meta etiketi BASILMAZ!)
    if (visualType === 'svg_metaphor' && !emittedHeroWord && (mentionsHeroWord || (isLastBlock && heroWord && i === 0))) {
      emittedHeroWord = true;
      visualType = 'word_card';
      visualData = {
        word: heroWord.toUpperCase(),
        sublabel: ''
      };
      triggerPhrase = heroWord;
      if (!subject || subject === 'smart_emblem') subject = 'word_speech';
    }

    prevSubject = subject;
    cues.push({
      trigger_phrase: triggerPhrase,
      visual_type: visualType,
      visual_subject: subject,
      data: visualData,
      container_style: visualType === 'svg_metaphor'
        ? (i % 2 === 0 ? 'free_floating' : 'subtle_halo')
        : 'clean_card',
      action: actionForSubject(subject, i),
      position: visualType === 'svg_metaphor' ? posCycle[(posOffset + i) % posCycle.length] : 'center_hero',
      callout_text: '',
      persist_on_stage: true,
      connects_from: i > 0 ? prevSubject : '',
      relation_label: '',
      enter_ratio: enterRatio,
      exit_ratio: exitRatio
    });
  }
  return cues;
}

function normalizeInstantVisuals(rawList, block, lang, opts) {
  const options = opts || {};
  const dataVisualsOn = options.dataVisuals !== false;
  const usedInVideo = options.usedInVideo instanceof Set ? options.usedInVideo : null;
  const bannedSet = options.bannedSet instanceof Set ? options.bannedSet : null;
  if (!Array.isArray(rawList) || !rawList.length) {
    return buildLocalInstantVisuals(block, lang, options);
  }
  const fb = buildLocalInstantVisuals(block, lang, Object.assign({}, options, { usedInVideo: null }));
  const clean = [];
  let prevSubject = '';
  let prevAction = '';
  const blockVisualHints = [
    block.visual_goal || '',
    block.director_note || '',
    Array.isArray(block.elements) ? block.elements.map((e) => (e && e.name) || '').join(' ') : ''
  ].filter(Boolean).join(' ');
  const list = rawList.slice(0, 5);
  for (let i = 0; i < list.length; i++) {
    const item = list[i] || {};
    const phrase = String(item.trigger_phrase || '').replace(/\s+/g, ' ').trim().slice(0, 60) || (fb[i] && fb[i].trigger_phrase) || '';
    const fullCtx = `${phrase} ${blockVisualHints} ${options.topicContext || block.spoken_segment || ''}`;
    const rawSubj = sanitizeFreeSubject(item.visual_subject);
    const inferredConcrete = inferInstantSubject(`${phrase} ${i === 0 ? blockVisualHints : ''}`, null, i, prevSubject, `${blockVisualHints} ${options.topicContext || block.spoken_segment || ''}`);
    const isOldGenericFiller = ['prism_light', 'compass_map', 'hourglass_sand', 'scale_balance', 'eye_perception', 'book_pages', 'mirror_reflection', 'seed_sprout', 'spark_gear', 'bee_honey', 'honeycomb', 'shield_protect', 'gauge_counter', 'versus_split'].includes(rawSubj);
    const hasSpecializedConcrete = [
      'latin_scroll', 'dagger_to_smile', 'semantic_evolution', 'sharp_edge_softening', 'warm_compliment',
      'goldfish_swim', 'goldfish_lever', 'fishbowl_vs_tank', 'calendar_timeline', 'crossed_timer',
      'hand_joint', 'synovial_bubbles', 'xray_compare', 'clinical_study', 'calendar_years',
      'octopus_creature', 'three_hearts', 'gills_ocean', 'tentacle_neurons', 'dna_evolution', 'ocean_deep'
    ].includes(inferredConcrete);
    // Sabit whitelist (INSTANT_VISUAL_SUBJECTS) kısıtı kaldırıldı:
    // Gemini'nin ürettiği serbest konu adları (goldfish, fishbowl, lever, x_ray_hands vb.) konu dışı değilse BİREBİR korunur!
    const keepGeminiFreeSubject = Boolean(
      rawSubj &&
      !isSubjectOffTopicForDomain(rawSubj, phrase, fullCtx) &&
      !(isOldGenericFiller && hasSpecializedConcrete)
    );
    let subject = keepGeminiFreeSubject ? rawSubj : inferredConcrete;

    // Aynı cümle/blok içinde zaten sahnede olan bir grafik 2. kez geçiyorsa (ör. kalp atış grafiği 2 defa):
    // Onu ekrandan silip tekrar getirme — mevcut grafiği bir tarafa (sola) kaydır, yeni gelen ögeyi
    // karşı tarafa (sağa) bağlam okuyla (connects_from / relation_label) yerleştir!
    const existingAnchorIdx = clean.findIndex((c) => c && c.visual_subject === subject);
    let dockedAnchorIdx = null;
    let dockedPosition = pickAllowed(item.position, INSTANT_POSITIONS, 'center_hero');
    let dockedConnectsFrom = String(item.connects_from || (i > 0 ? prevSubject : '')).trim().toLowerCase().slice(0, 32);
    let dockedRelation = clampMaxTwoWords(sanitizeMetaLabel(String(item.relation_label || '').replace(/\s+/g, ' ').trim().slice(0, 16)));

    if (existingAnchorIdx >= 0) {
      clean[existingAnchorIdx] = Object.assign({}, clean[existingAnchorIdx], {
        persist_on_stage: true,
        dock_on_context: true,
        dock_side: 'left',
        position: 'upper_left'
      });
      dockedAnchorIdx = existingAnchorIdx;
      dockedPosition = 'upper_right';
      dockedConnectsFrom = clean[existingAnchorIdx].visual_subject;
      if (!dockedRelation) dockedRelation = lang === 'tr' ? 'BAĞLAM' : 'LINKED';
      subject = resolveNonRepeatingSubject(
        buildLiteralPhraseSubject(phrase, `${subject}_context`),
        phrase,
        fullCtx,
        (Number(block.index) || 0) * 5 + i + 1,
        usedInVideo || new Set(clean.map((c) => c.visual_subject)),
        bannedSet
      );
    } else if (usedInVideo || bannedSet) {
      subject = resolveNonRepeatingSubject(
        subject,
        phrase,
        fullCtx,
        (Number(block.index) || 0) * 5 + i,
        usedInVideo,
        bannedSet
      );
    }
    if (usedInVideo) usedInVideo.add(subject);

    const enterRaw = Number(item.enter_ratio);
    const exitRaw = Number(item.exit_ratio);
    const defEnter = round2(i / list.length);
    const defExit = round2(i === list.length - 1 ? 1.0 : Math.min(1.0, (i + 1) / list.length + 0.04));
    const enter_ratio = Number.isFinite(enterRaw) ? round2(Math.max(0, Math.min(0.92, enterRaw))) : defEnter;
    const exit_ratio = Number.isFinite(exitRaw) ? round2(Math.max(enter_ratio + 0.14, Math.min(1.0, exitRaw))) : defExit;

    let visual_type = dataVisualsOn
      ? pickAllowed(item.visual_type, VISUAL_TYPES, 'svg_metaphor')
      : 'svg_metaphor';
    let data = (visual_type !== 'svg_metaphor' && item.data && typeof item.data === 'object') ? Object.assign({}, item.data) : null;
    if (data && visual_type === 'number_card' && !data.label && typeof data.word === 'string' && data.word.trim()) {
      data.label = data.word.trim();
    }
    if (data && typeof data.sublabel === 'string') data.sublabel = sanitizeMetaLabel(data.sublabel);
    if (data && typeof data.label === 'string') data.label = sanitizeMetaLabel(data.label) || data.label;
    if (visual_type !== 'svg_metaphor' && validateVisualItemData({ visual_type, data }).length > 0) {
      visual_type = 'svg_metaphor';
      data = null;
    }

    let action = pickAllowed(item.action, INSTANT_ACTIONS, actionForSubject(subject, i, prevAction));
    if (prevAction && action === prevAction) {
      action = actionForSubject(subject, i + 1, prevAction);
    }

    clean.push({
      trigger_phrase: phrase,
      visual_type,
      visual_subject: subject,
      data,
      container_style: pickAllowed(item.container_style, INSTANT_CONTAINER_STYLES, i % 2 === 0 ? 'free_floating' : 'subtle_halo'),
      action,
      position: dockedPosition,
      callout_text: clampMaxTwoWords(sanitizeMetaLabel(String(item.callout_text || '').replace(/\s+/g, ' ').trim().slice(0, 22))),
      persist_on_stage: item.persist_on_stage !== false,
      dock_on_context: Boolean(item.dock_on_context),
      dock_anchor_index: dockedAnchorIdx,
      connects_from: dockedConnectsFrom,
      relation_label: dockedRelation,
      enter_ratio,
      exit_ratio
    });
    prevSubject = subject;
    prevAction = action;
  }

  // Veri görseli zorunlu kuralı: Gemini ham SVG döndürse bile cümlede sayı/yüzde varsa fb'deki veri kartını ekle
  // (ilk cue'nun Gemini tarafından seçilen visual_subject'ini bozmadan; tek cue varsa ikinci beat olarak ekle!)
  if (dataVisualsOn && clean.length) {
    const fbDataCues = fb.filter((c) => c.visual_type && c.visual_type !== 'svg_metaphor');
    for (const dataCue of fbDataCues) {
      const alreadyHas = clean.some((c) => c.visual_type === dataCue.visual_type);
      if (!alreadyHas) {
        const replaceIdx = clean.findIndex((c, idx) => idx > 0 && c.visual_type === 'svg_metaphor');
        if (replaceIdx >= 0) {
          clean[replaceIdx] = Object.assign({}, clean[replaceIdx], {
            trigger_phrase: dataCue.trigger_phrase || clean[replaceIdx].trigger_phrase,
            visual_type: dataCue.visual_type,
            data: dataCue.data,
            position: 'center_hero',
            container_style: 'clean_card'
          });
        } else if (clean.length === 1 && (dataCue.visual_type === 'number_card' || dataCue.visual_type === 'compare_bars' || dataCue.visual_type === 'ab_bubbles')) {
          clean[0].exit_ratio = Math.min(clean[0].exit_ratio || 1, 0.56);
          clean.push({
            trigger_phrase: dataCue.trigger_phrase || clean[0].trigger_phrase,
            visual_type: dataCue.visual_type,
            visual_subject: clean[0].visual_subject,
            data: dataCue.data,
            container_style: 'clean_card',
            action: 'count_surge',
            position: 'center_hero',
            callout_text: '',
            persist_on_stage: true,
            connects_from: clean[0].visual_subject,
            relation_label: '',
            enter_ratio: 0.52,
            exit_ratio: 1.0
          });
        }
      }
    }
  }

  // Gemini 1 temiz cue döndürse bile onu çöpe atıp yerel yedek (fb) ile EZME!
  return clean.length >= 1 ? clean : fb;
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

  const enrichedBlockForCues = Object.assign({}, block, {
    elements,
    director_note: String(src.director_note || block.director_note || '').replace(/\s+/g, ' ').trim().slice(0, 260)
  });
  const instant_visuals = normalizeInstantVisuals(src.instant_visuals, enrichedBlockForCues, ctx.lang, {
    dataVisuals: ctx.dataVisuals !== false,
    heroWord: ctx.heroWord || '',
    hookVisual: ctx.hookVisual || '',
    topicContext: `${ctx.topic || ''} ${ctx.narration || ''}`,
    isLastBlock: Boolean(ctx.totalBlocks && block.index === ctx.totalBlocks - 1),
    usedInVideo: ctx.usedInVideoSet instanceof Set ? ctx.usedInVideoSet : null,
    bannedSet: ctx.bannedVisualSet instanceof Set ? ctx.bannedVisualSet : null
  });
  const micro_events = Array.isArray(src.micro_events)
    ? src.micro_events.slice(0, 6).map((me) => ({
      at_ratio: round2(Math.max(0.05, Math.min(0.95, Number(me && me.at_ratio) || 0.5))),
      kind: String((me && me.kind) || 'punch_in').trim().toLowerCase().slice(0, 24),
      target_word: String((me && me.target_word) || '').trim().slice(0, 24)
    }))
    : [];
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
    micro_events,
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
 * Render öncesi senaryo-görsel uyumu + meta etiket temizliği + kutu/metin taşması doğrulayıcı ve otomatik düzeltici.
 * Bütün kanallar (Epoch, Therapy, Chaos, Efsaneler & Gerçekler, Köken) için zorunlu çalışır.
 */
function estimateFittedFontPx(text, maxWidthPx, maxPx, minPx) {
  const words = String(text || '').replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  if (!words.length) return maxPx;
  const longest = words.reduce((a, b) => (b.length > a.length ? b : a), '');
  const charWidthFactor = 0.64;
  const maxByLongest = Math.floor(maxWidthPx / Math.max(1, longest.length * charWidthFactor));
  return Math.max(minPx, Math.min(maxPx, maxByLongest));
}

function enforceTopicVisualCoherence(storyboard, topicOverride, narrationOverride, opts) {
  if (!storyboard || !Array.isArray(storyboard.blocks)) return { repairedCount: 0, repairs: [] };
  const options = opts && typeof opts === 'object' ? opts : {};
  const bannedSet = options.bannedVisualSet instanceof Set ? options.bannedVisualSet : null;
  const usedInVideo = options.usedInVideoSet instanceof Set ? new Set() : null;
  const allSpoken = narrationOverride || storyboard.blocks.map((b) => (b && (b.narration_excerpt || (b.text_layers && b.text_layers.spoken_line))) || '').join(' ');
  const fullContext = `${topicOverride || storyboard.topic || ''} ${allSpoken}`.trim();
  const repairs = [];

  if (storyboard.hook_visual && (
    isSubjectOffTopicForDomain(storyboard.hook_visual, storyboard.blocks[0] && storyboard.blocks[0].narration_excerpt, fullContext) ||
    (bannedSet && bannedSet.has(sanitizeFreeSubject(storyboard.hook_visual)))
  )) {
    const prev = storyboard.hook_visual;
    const baseFixed = inferHookVisual((storyboard.blocks[0] && storyboard.blocks[0].narration_excerpt) || storyboard.topic, '', fullContext);
    const fixed = bannedSet
      ? resolveNonRepeatingSubject(baseFixed, storyboard.topic || '', fullContext, 0, null, bannedSet)
      : baseFixed;
    storyboard.hook_visual = fixed;
    repairs.push(`hook_visual: ${prev} -> ${fixed}`);
  }

  const seenWordCards = new Set();
  for (let bi = 0; bi < storyboard.blocks.length; bi++) {
    const blk = storyboard.blocks[bi];
    if (!blk || !Array.isArray(blk.instant_visuals)) continue;
    const isLastBlock = bi === storyboard.blocks.length - 1;
    const isTr = String(storyboard.lang || 'en').toLowerCase() === 'tr';
    const blockSpoken = String(blk.narration_excerpt || (blk.text_layers && blk.text_layers.spoken_line) || '');
    const blockVisualHint = [
      blk.visual_goal || '',
      blk.director_note || '',
      Array.isArray(blk.elements) ? blk.elements.map((e) => (e && e.name) || '').join(' ') : ''
    ].filter(Boolean).join(' ');
    let prevSub = '';
    for (let ci = 0; ci < blk.instant_visuals.length; ci++) {
      const cue = blk.instant_visuals[ci];
      if (!cue) continue;
      // Gemini'nin doğrudan çizdiği özgün sticker veya animasyonlu SVG sahnesi varsa ASLA eski sabit ikonlarla ezme!
      if (cue.sticker_data_uri || (cue.svg_spec && Array.isArray(cue.svg_spec.layers) && cue.svg_spec.layers.length >= 2)) {
        if (usedInVideo && cue.visual_subject) usedInVideo.add(sanitizeFreeSubject(cue.visual_subject));
        prevSub = cue.visual_subject || prevSub;
        continue;
      }
      const phrase = String(cue.trigger_phrase || blockSpoken);
      const isOffTopic = Boolean(cue.visual_subject && isSubjectOffTopicForDomain(cue.visual_subject, `${phrase} ${blockSpoken}`, `${blockVisualHint} ${blockSpoken} ${fullContext}`));
      const isCooldownBanned = Boolean(bannedSet && cue.visual_subject && bannedSet.has(sanitizeFreeSubject(cue.visual_subject)));
      const isDupInVideo = Boolean(usedInVideo && cue.visual_subject && usedInVideo.has(sanitizeFreeSubject(cue.visual_subject)));
      if (isOffTopic || isCooldownBanned || isDupInVideo) {
        const oldSub = cue.visual_subject;
        const baseFixed = inferInstantSubject(ci === 0 ? `${blockVisualHint} ${phrase}` : phrase, null, bi * 3 + ci, prevSub, `${blockVisualHint} ${blockSpoken}`);
        const fixedSub = (bannedSet || usedInVideo)
          ? resolveNonRepeatingSubject(baseFixed, phrase, `${blockVisualHint} ${blockSpoken} ${fullContext}`, bi * 5 + ci, usedInVideo, bannedSet)
          : baseFixed;
        cue.visual_subject = fixedSub;
        repairs.push(`block#${bi + 1}.cue#${ci + 1}: ${oldSub} -> ${fixedSub}`);
      }
      if (usedInVideo && cue.visual_subject) {
        usedInVideo.add(sanitizeFreeSubject(cue.visual_subject));
      }
      // Önceki sahnede zaten gösterilen word_card'ın (özellikle kapanış sahnesinde) birebir tekrarlanmasını önle!
      // Kapanışta sabit "Old Myth / Proven Fact" şablonunu dayatmak yerine sahnenin kendi visual_goal/elements konusunu çiz.
      if (cue.visual_type === 'word_card' && cue.data && cue.data.word) {
        const wordKey = String(cue.data.word).trim().toLowerCase();
        if (wordKey && seenWordCards.has(wordKey)) {
          if (isLastBlock) {
            const concreteEndSubj = inferInstantSubject(`${blockVisualHint} ${blockSpoken}`, null, bi * 3 + ci + 1, prevSub, `${blockVisualHint} ${fullContext}`);
            const hasConcreteTopicGoal = Boolean(
              blockVisualHint &&
              ['goldfish_swim', 'goldfish_lever', 'fishbowl_vs_tank', 'calendar_timeline', 'crossed_timer', 'hand_joint', 'synovial_bubbles', 'xray_compare', 'clinical_study', 'octopus_creature', 'three_hearts', 'gills_ocean', 'tentacle_neurons', 'ocean_deep'].includes(concreteEndSubj)
            );
            const isMythCtx = !hasConcreteTopicGoal && /\b(myth|false|fact|proved|confirmed|clinical|evidence|zero\s+difference|no\s+difference)\b|efsane|gerçek|kanıt/i.test(`${blockSpoken} ${fullContext}`);
            if (isMythCtx) {
              cue.visual_type = 'before_after';
              cue.data = {
                before: isTr ? 'Efsane' : 'Old Myth',
                after: isTr ? 'Bilimsel Gerçek' : 'Proven Fact'
              };
            } else {
              cue.visual_type = 'svg_metaphor';
              cue.data = null;
              cue.visual_subject = (bannedSet || usedInVideo)
                ? resolveNonRepeatingSubject(concreteEndSubj, blockSpoken, `${blockVisualHint} ${fullContext}`, bi * 5 + ci + 1, usedInVideo, bannedSet)
                : concreteEndSubj;
              if (usedInVideo && cue.visual_subject) usedInVideo.add(sanitizeFreeSubject(cue.visual_subject));
            }
            repairs.push(`block#${bi + 1}.cue#${ci + 1}: replaced duplicate closing word_card "${wordKey}" with conclusion visual`);
          } else {
            cue.visual_type = 'svg_metaphor';
            cue.data = null;
            const dedupSubj = inferInstantSubject(`${blockVisualHint} ${phrase}`, null, bi * 3 + ci, prevSub, `${blockVisualHint} ${fullContext}`);
            cue.visual_subject = (bannedSet || usedInVideo)
              ? resolveNonRepeatingSubject(dedupSubj, phrase, `${blockVisualHint} ${fullContext}`, bi * 5 + ci + 2, usedInVideo, bannedSet)
              : dedupSubj;
            if (usedInVideo && cue.visual_subject) usedInVideo.add(sanitizeFreeSubject(cue.visual_subject));
            repairs.push(`block#${bi + 1}.cue#${ci + 1}: deduplicated repeated word_card "${wordKey}"`);
          }
        } else if (wordKey) {
          seenWordCards.add(wordKey);
        }
      }
      if (cue.callout_text) {
        const cleanCallout = sanitizeMetaLabel(cue.callout_text);
        if (cleanCallout !== cue.callout_text) {
          repairs.push(`block#${bi + 1}.cue#${ci + 1}.callout_text stripped "${cue.callout_text}"`);
          cue.callout_text = cleanCallout;
        }
      }
      if (cue.relation_label) {
        const cleanRel = sanitizeMetaLabel(cue.relation_label);
        if (cleanRel !== cue.relation_label) {
          repairs.push(`block#${bi + 1}.cue#${ci + 1}.relation_label stripped "${cue.relation_label}"`);
          cue.relation_label = cleanRel;
        }
      }
      if (cue.data && typeof cue.data === 'object') {
        if (typeof cue.data.sublabel === 'string') {
          const cleanSub = sanitizeMetaLabel(cue.data.sublabel);
          if (cleanSub !== cue.data.sublabel) {
            repairs.push(`block#${bi + 1}.cue#${ci + 1}.data.sublabel stripped "${cue.data.sublabel}"`);
            cue.data.sublabel = cleanSub;
          }
        }
        if (typeof cue.data.label === 'string') {
          const cleanLbl = sanitizeMetaLabel(cue.data.label);
          if (cleanLbl !== cue.data.label) {
            repairs.push(`block#${bi + 1}.cue#${ci + 1}.data.label cleaned "${cue.data.label}" -> "${cleanLbl}"`);
            cue.data.label = cleanLbl;
          }
        }
      }
      prevSub = cue.visual_subject || prevSub;
    }
    if (blk.narrative_links && blk.narrative_links.relation_label) {
      blk.narrative_links.relation_label = sanitizeMetaLabel(blk.narrative_links.relation_label);
    }
    if (blk.text_layers && typeof blk.text_layers === 'object') {
      for (const field of ['top_text', 'bottom_text']) {
        if (typeof blk.text_layers[field] === 'string' && blk.text_layers[field]) {
          const cleanTxt = sanitizeMetaLabel(blk.text_layers[field]);
          if (cleanTxt !== blk.text_layers[field]) {
            repairs.push(`block#${bi + 1}.text_layers.${field} stripped "${blk.text_layers[field]}"`);
            blk.text_layers[field] = cleanTxt;
          }
        }
      }
    }
  }
  return { repairedCount: repairs.length, repairs };
}

function validatePreRenderStoryboard(storyboard) {
  const offTopicIssues = [];
  const metaLabelIssues = [];
  const textBoundsIssues = [];
  if (!storyboard || !Array.isArray(storyboard.blocks)) {
    return { ok: false, visual_alignment_ok: false, text_bounds_ok: false, offTopicIssues: ['storyboard missing'], metaLabelIssues, textBoundsIssues };
  }
  const allSpoken = storyboard.blocks.map((b) => (b && (b.narration_excerpt || (b.text_layers && b.text_layers.spoken_line))) || '').join(' ');
  const fullContext = `${storyboard.topic || ''} ${allSpoken}`.trim();

  if (storyboard.hook_visual && isSubjectOffTopicForDomain(storyboard.hook_visual, storyboard.blocks[0] && storyboard.blocks[0].narration_excerpt, fullContext)) {
    offTopicIssues.push(`hook_visual "${storyboard.hook_visual}" off-topic for "${storyboard.topic || ''}"`);
  }

  for (let bi = 0; bi < storyboard.blocks.length; bi++) {
    const blk = storyboard.blocks[bi];
    if (!blk) continue;
    const blockSpoken = String(blk.narration_excerpt || (blk.text_layers && blk.text_layers.spoken_line) || '');
    if (blk.text_layers && typeof blk.text_layers === 'object') {
      for (const field of ['top_text', 'bottom_text']) {
        const val = String(blk.text_layers[field] || '').trim();
        if (val && (BANNED_META_LABELS_RE.test(val) || /\b(trigger\s+word|key\s+word)\b/i.test(val))) {
          metaLabelIssues.push(`block#${bi + 1}.text_layers.${field} banned meta label "${val}"`);
        }
      }
    }
    const cues = Array.isArray(blk.instant_visuals) ? blk.instant_visuals : [];
    for (let ci = 0; ci < cues.length; ci++) {
      const cue = cues[ci];
      if (!cue) continue;
      if (cue.visual_subject && isSubjectOffTopicForDomain(cue.visual_subject, cue.trigger_phrase || blockSpoken, `${blockSpoken} ${fullContext}`)) {
        offTopicIssues.push(`block#${bi + 1}.cue#${ci + 1} visual_subject="${cue.visual_subject}" off-topic`);
      }
      const labelsToCheck = [
        cue.callout_text,
        cue.relation_label,
        cue.data && cue.data.sublabel,
        cue.data && cue.data.label
      ].filter(Boolean);
      for (const lbl of labelsToCheck) {
        const sLbl = String(lbl).trim();
        if (BANNED_META_LABELS_RE.test(sLbl) || /\b(trigger\s+word|key\s+word)\b/i.test(sLbl) || /[a-zA-Z]_[a-zA-Z]/.test(sLbl)) {
          metaLabelIssues.push(`block#${bi + 1}.cue#${ci + 1} banned/raw meta label "${lbl}"`);
        }
      }
      if (cue.visual_type === 'word_card' && cue.data && cue.data.word) {
        const w = String(cue.data.word).trim();
        const fittedPx = estimateFittedFontPx(`“${w}”`, 790, 176, 56);
        const estWidth = (`“${w}”`).length * 0.64 * fittedPx;
        if (estWidth > 820) {
          textBoundsIssues.push(`block#${bi + 1}.cue#${ci + 1} word_card "${w}" exceeds card width (${Math.round(estWidth)}px)`);
        }
      }
    }
  }

  const visual_alignment_ok = offTopicIssues.length === 0 && metaLabelIssues.length === 0;
  const text_bounds_ok = textBoundsIssues.length === 0;
  return {
    ok: visual_alignment_ok && text_bounds_ok,
    visual_alignment_ok,
    text_bounds_ok,
    offTopicIssues,
    metaLabelIssues,
    textBoundsIssues
  };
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
  const spokenInput = normalizeSpokenInput(options);
  const factualNoHost = options.noHostCharacter !== false && isScientificFactualNoHostTopic(`${spokenInput.topic} ${spokenInput.narration}`);
  const noHostMode = Boolean(
    options.noHostCharacter === true ||
    options.eventAnimationMode === true ||
    /^(epoch|umut|myth|origin|efsane|koken|köken)/i.test(nicheId) ||
    /^(epoch|umut|myth|origin)/i.test(channel) ||
    factualNoHost
  );
  const lang = String(options.lang || 'en').trim().toLowerCase() === 'tr' ? 'tr' : 'en';
  const rawStyle = String(options.visualStyle || options.visual_style || '').trim().toLowerCase();
  const visualStyle = (rawStyle === 'v2_instant' || rawStyle === 'v2' || rawStyle === 'remotion_v2') ? 'v2_instant' : 'v1_classic';
  const runId = String(options.runId || options.variationSeed || options.variation_seed || new Date().toISOString()).trim();
  const enforceCooldown = Boolean(options.enforceCooldown || options.enforce15VideoCooldown || options.historyFile || Array.isArray(options.bannedVisualElements));
  const rawBanned = Array.isArray(options.bannedVisualElements)
    ? options.bannedVisualElements
    : (enforceCooldown ? artDirector.getBannedVisualElements(VISUAL_COOLDOWN_VIDEOS, options.historyFile) : []);
  const bannedVisualElements = [...new Set(rawBanned.map(sanitizeFreeSubject).filter(Boolean))];
  const bannedVisualSet = bannedVisualElements.length ? new Set(bannedVisualElements) : null;
  const usedInVideoSet = new Set();
  const ctx = {
    ...spokenInput,
    channel,
    nicheId,
    noHostMode,
    lang,
    visualStyle,
    runId,
    bannedVisualElements,
    bannedVisualSet,
    usedInVideoSet,
    usedInVideo: []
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
  ctx.heroWord = beatMap.hero_word;
  ctx.hookVisual = bannedVisualSet && bannedVisualSet.has(sanitizeFreeSubject(beatMap.hook_visual))
    ? resolveNonRepeatingSubject(beatMap.hook_visual, spokenInput.topic || '', `${spokenInput.topic} ${spokenInput.narration}`, 0, null, bannedVisualSet)
    : beatMap.hook_visual;
  ctx.totalBlocks = beatMap.blocks.length;
  ctx.dataVisuals = options.dataVisuals !== false;

  const detailedBlocks = [];
  let detailGeminiCount = 0;
  let detailFallbackCount = 0;
  let prevDetail = null;

  for (let i = 0; i < beatMap.blocks.length; i++) {
    const block = beatMap.blocks[i];
    ctx.usedInVideo = [...usedInVideoSet];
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
    hero_word: beatMap.hero_word,
    hook_visual: beatMap.hook_visual,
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
  const coherence = enforceTopicVisualCoherence(storyboard, ctx.topic, ctx.narration, {
    bannedVisualSet,
    usedInVideoSet
  });
  // Pass 3 (Özgün Animasyonlu Vektör Çizeri):
  // Gemini API anahtarı varsa, sabit ikon kütüphanesine düşmeden bu videonun her sahnesi için
  // 7-10 adet tamamen özgün, çok katmanlı, 30fps animasyonlu vektör sahnesi (svg_spec) üret!
  if (apiKey && askJson && options.generateCustomSvgs !== false) {
    try {
      await aiSvgGenerator.generateCustomSvgsForStoryboard(storyboard, {
        apiKey,
        askJson,
        maxItems: 10
      });
    } catch (svgErr) {
      console.warn(`[visual-storyboard] AI SVG pass skipped: ${String(svgErr && svgErr.message || svgErr).slice(0, 120)}`);
    }
  }
  const preRenderCheck = validatePreRenderStoryboard(storyboard);
  storyboard.coherence_repairs = coherence.repairs;
  storyboard.pre_render_check = preRenderCheck;
  storyboard.validation_issues = validateStoryboard(storyboard);
  return storyboard;
}

module.exports = {
  LAYOUT_ZONES,
  CARD_TYPES,
  ELEMENT_KINDS,
  EMPHASIS_STYLES,
  VISUAL_TYPES,
  MIN_CANVAS_LABEL_PX,
  INSTANT_CONTAINER_STYLES,
  INSTANT_ACTIONS,
  INSTANT_POSITIONS,
  VISUAL_COOLDOWN_VIDEOS,
  resolveNonRepeatingSubject,
  INSTANT_VISUAL_SUBJECTS,
  DOMAIN_SAFE_FALLBACKS,
  BANNED_META_LABELS_RE,
  DEFAULT_PALETTES,
  BEAT_MAP_SCHEMA,
  BLOCK_DETAIL_SCHEMA,
  clampMaxTwoWords,
  sanitizeMetaLabel,
  sanitizeFreeSubject,
  buildLiteralPhraseSubject,
  detectTopicDomain,
  isSubjectOffTopicForDomain,
  isScientificFactualNoHostTopic,
  estimateFittedFontPx,
  enforceTopicVisualCoherence,
  validatePreRenderStoryboard,
  extractSpokenNumbers,
  inferHeroWord,
  inferHookVisual,
  inferInstantSubject,
  validateVisualItemData,
  lintMinCanvasFontSizes,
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
