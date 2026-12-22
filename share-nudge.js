'use strict';

/**
 * 4-Katmanlı Paylaşım & Etiketleme Tetikleyici Motoru (Retention-First Viral Share Engine)
 *
 * Amaç: İzleyiciyi kaydırmadan videonun İLK saniyesinden itibaren bir arkadaşını düşünmeye
 * ("social priming") ve sonunda videoyu o arkadaşına göndermeye / etiketlemeye yönlendirmek.
 *
 * Retention-güvenli 3 aşamalı görsel zamanlama:
 *   1) SEED (0.35s - 3.45s): İlk saniyede emir cümlesi ("paylaş/etiketle") DEĞİL, merak
 *      uyandıran "kimin için yapıldı" etiketi ("Think of who you'd call first 👀").
 *      Kapağın 0.167s flash'ından hemen sonra görünür; izleyiciyi kaydırmaya itmez.
 *   2) MID  (~%60, 2.4s): Ana sürprizden sonra küçük, engellemeyen hatırlatma chip'i.
 *   3) END  (son 3.6s): Net etiketle / gönder tetikleyicisi + sağa kayan uçak ikonu.
 *
 * Konu-duyarlı 6 özel havuz + 5 niş havuzu (EN & TR) + false-positive'siz caption koruması.
 */

const crypto = require('crypto');

const TOPIC_POOLS = [
  {
    id: 'money_billionaire',
    re: /(milyarder|billionaire|5\s*milyon|5\s*million|\$5|banka|bank\s+account|servet|fortune|zengin\s+oldu)/i,
    en: {
      seed: ["Think of who you'd call first 👀", "Would your best friend split it? 👀", "Pick your partner-in-crime first 👀"],
      mid: ["Already picturing their reaction?", "Who would spend it in 1 hour?"],
      end: ["Send to the friend you'd split it with", "Tag who'd vanish with the money first"]
    },
    tr: {
      seed: ["İlk arayacağın kişiyi düşün 👀", "En yakın arkadaşın bölüşür müydü? 👀", "Kafanda kimin yüzü belirdi? 👀"],
      mid: ["Tepkisini şimdiden görüyorsun", "1 saatte kim harcardı bunu?"],
      end: ["Parayı bölüşeceğin arkadaşa gönder", "İlk kaybolacak arkadaşı etiketle"]
    }
  },
  {
    id: 'overthinking_sleep',
    re: /(overthink|2\s*am|sleep|dream|insomnia|kafasına\s*tak|uyku|rüya|gece\s*2|uyuyam)/i,
    en: {
      seed: ["We all have THAT 2 AM friend 👀", "Watch who pops into your head first 👀"],
      mid: ["You just thought of someone", "Someone's brain does this nightly"],
      end: ["Tag your 2 AM overthinking friend", "Send to the friend whose brain never sleeps"]
    },
    tr: {
      seed: ["Hepimizin gece 2 arkadaşı var 👀", "Aklına ilk kim geldi izle 👀"],
      mid: ["Şimdiden biri aklına geldi", "Birinin beyni her gece böyle"],
      end: ["Gece 2'de uyumayan arkadaşını etiketle", "Beyni hiç susmayan arkadaşa gönder"]
    }
  },
  {
    id: 'coworker_office',
    re: /(coworker|colleague|office|boss|meeting|argue|argument|iş\s*arkadaşı|patron|ofis|toplantı|tartış)/i,
    en: {
      seed: ["Someone in your group chat does this 👀", "You know who handles talks like this 👀"],
      mid: ["Your work bestie needs this line", "Already thinking of that meeting?"],
      end: ["Send this to your work bestie", "Tag the friend who needs this exact line"]
    },
    tr: {
      seed: ["Grup sohbetinde biri bunu yapıyor 👀", "Böyle konuşan kişiyi hemen tanıdın 👀"],
      mid: ["İş arkadaşın bu cümleyi görmeli", "O toplantı aklına geldi değil mi?"],
      end: ["İş arkadaşınla hemen paylaş", "Bu cümleye ihtiyacı olanı etiketle"]
    }
  },
  {
    id: 'myths_busted',
    re: /(myth|viking|goldfish|chameleon|lightning|great\s*wall|efsane|boynuz|japon\s*balığ|bukalemun|yıldırım|çin\s*seddi)/i,
    en: {
      seed: ["Bet your friend still believes this 👀", "Wait till your know-it-all friend sees this"],
      mid: ["Your friend is about to lose a bet", "Screenshot-free proof for your group chat"],
      end: ["Send to the friend who still believes this", "Tag someone about to lose this bet"]
    },
    tr: {
      seed: ["Arkadaşın hâlâ buna inanıyor 👀", "Her şeyi bilen arkadaşın bunu görmeli"],
      mid: ["Arkadaşın iddiayı kaybetmek üzere", "Gruptaki tartışmayı bu bitirir"],
      end: ["Hâlâ buna inanan arkadaşına gönder", "İddiayı kaybedecek arkadaşı etiketle"]
    }
  },
  {
    id: 'everyday_origins',
    re: /(origin|keyboard|red\s*line|notebook|pinhole|pompom|margin|invented|köken|klavye|defter|ponpon|kırmızı\s*çizgi|icat)/i,
    en: {
      seed: ["Your smartest friend won't guess this 👀", "Bet nobody in your chat knows why 👀"],
      mid: ["Did you guess right? Doubt it", "Wait until your friend hears this"],
      end: ["Test your smartest friend with this", "Send to someone who'd never guess"]
    },
    tr: {
      seed: ["En zeki arkadaşın bile bilemez 👀", "Grupta bunu kimse bilmiyordur 👀"],
      mid: ["Doğru bildin mi? Hiç sanmam", "Arkadaşın duyunca şok olacak"],
      end: ["En zeki arkadaşını bununla test et", "Asla tahmin edemeyecek arkadaşa gönder"]
    }
  },
  {
    id: 'whatif_adventure',
    re: /(alien|superhero|spider|football|soccer|uzaylı|süper\s*güç|örümcek\s*adam|futbol)/i,
    en: {
      seed: ["Imagine your best friend seeing this 👀", "Who'd be your sidekick here? 👀"],
      mid: ["You already picked your teammate", "What would your best friend do first?"],
      end: ["Send this to your day-one friend", "Tag who'd survive this with you"]
    },
    tr: {
      seed: ["En yakın arkadaşının tepkisini düşün 👀", "Yanına kimi alırdın ilk? 👀"],
      mid: ["Ortağını şimdiden seçtin bile", "En yakın arkadaşın ilk ne yapardı?"],
      end: ["İlk arayacağın kankana gönder", "Bunu birlikte yaşayacağın kişiyi etiketle"]
    }
  }
];

const POOLS = {
  therapy: {
    en: {
      seed: ['For the friend who overthinks everything 👀', 'Made for the friend who never switches off', "For the friend whose brain won't stop"],
      mid: ['Your friend needs to see this', 'This is so your friend', 'Someone you know does this daily'],
      end: ['Tag the friend whose brain does this', 'Send this to the friend who overthinks', 'Tag someone who needs to hear this']
    },
    tr: {
      seed: ['Her şeyi kafasına takan arkadaşın için 👀', 'Beyni hiç susmayan arkadaşın için', 'Aklına ilk gelen kişiyi düşün 👀'],
      mid: ['Bunu arkadaşın görmeli', 'Bu tam senin arkadaşın', 'Tanıdığın biri bunu her gün yapıyor'],
      end: ['Beyni böyle çalışan arkadaşı etiketle', 'Bunu kafasına takan arkadaşına gönder', 'Bunu duyması gereken kişiyi etiketle']
    }
  },
  chaos: {
    en: {
      seed: ['For the friend who talks like this 👀', 'For your most dramatic friend 👀', 'Made for the friend who argues everything'],
      mid: ['Send this to the friend who does this', 'You know exactly who this is', 'Your friend needs this phrase'],
      end: ['Tag the friend who does this daily', 'Send this to the friend who needs it', 'Tag the friend who talks like this']
    },
    tr: {
      seed: ['Hep böyle konuşan arkadaşın için 👀', 'En dramatik arkadaşın için 👀', 'Her şeye itiraz eden arkadaşın için'],
      mid: ['Bunu yapan arkadaşına gönder', 'Kim olduğunu tam olarak biliyorsun', 'Arkadaşının bu cümleye ihtiyacı var'],
      end: ['Bunu hep yapan arkadaşı etiketle', 'Bu cümleye ihtiyacı olan arkadaşa gönder', 'Böyle konuşan arkadaşını etiketle']
    }
  },
  origins: {
    en: {
      seed: ['For the friend who knows random facts 👀', 'For the friend who asks why about everything'],
      mid: ['Your friend will not believe this', 'Send this to a curious friend'],
      end: ["Send to the friend who'd never guess", 'Tag the friend who needs to know this']
    },
    tr: {
      seed: ['Garip bilgileri bilen arkadaşın için 👀', 'Her şeye neden diyen arkadaşın için'],
      mid: ['Arkadaşın buna inanmayacak', 'Meraklı bir arkadaşına gönder'],
      end: ['Asla tahmin edemeyecek arkadaşa gönder', 'Bunu bilmesi gereken arkadaşı etiketle']
    }
  },
  myths: {
    en: {
      seed: ['For the friend who still believes this 👀', 'For the friend who always says actually'],
      mid: ['Send this to the friend who argues', 'Your friend is about to be wrong'],
      end: ["Send to the friend who swears it's true", 'Tag the friend who believed this one']
    },
    tr: {
      seed: ['Hâlâ buna inanan arkadaşın için 👀', 'Hep "aslında" diyen arkadaşın için'],
      mid: ['Tartışan arkadaşına gönder', 'Arkadaşın yanılmak üzere'],
      end: ['Buna yemin eden arkadaşa gönder', 'Buna inanan arkadaşı etiketle']
    }
  },
  whatif: {
    en: {
      seed: ["For the friend you'd call first 👀", 'Imagine telling your best friend 👀'],
      mid: ['Send this to your best friend', 'What would your friend do?'],
      end: ["Tag the friend you'd call first", 'Send it to your best friend. Their move?']
    },
    tr: {
      seed: ['İlk arayacağın arkadaşın için 👀', 'En yakın arkadaşına anlatsan? 👀'],
      mid: ['En yakın arkadaşına gönder', 'Arkadaşın ne yapardı?'],
      end: ['İlk arayacağın arkadaşı etiketle', 'En yakın arkadaşına gönder, tepkisi?']
    }
  },
  jokes: {
    en: {
      seed: ['For the friend who laughs at everything 😂', 'Send this before the last twist 😂'],
      mid: ['Wait for the last twist, send this to a friend', 'Tag the friend who would do this'],
      end: ["Tag the friend who'd actually do this 😂", 'Send this to someone who needs a laugh 😂']
    },
    tr: {
      seed: ['Her şeye gülen arkadaşın için 😂', 'Son cümleden önce arkadaşına at 😂'],
      mid: ['Sonunu bekle, bir arkadaşına gönder', 'Bunu kesin yapacak arkadaşı etiketle'],
      end: ['Bunu gerçekten yapacak arkadaşı etiketle 😂', 'Gülmeye ihtiyacı olan arkadaşına gönder 😂']
    }
  },
  generic: {
    en: {
      seed: ['For the friend who needs this 👀'],
      mid: ['Send this to a friend who gets it'],
      end: ['Tag the friend who needs to see this']
    },
    tr: {
      seed: ['Buna ihtiyacı olan arkadaşın için 👀'],
      mid: ['Bunu anlayacak bir arkadaşına gönder'],
      end: ['Bunu görmesi gereken arkadaşı etiketle']
    }
  }
};

// Strictly matches intentional friend-share / tag CTAs — NEVER false-positives on "trees share nutrients" or "nerves send signals"!
const SHARE_WORD_RE = /\b(tag\s+(a|the|your|someone|that|one|who)|send\s+(this|it)\s+to|share\s+(this|it)\s+with|dm\s+(this|it)\s+to|test\s+your\s+\w+\s+friend)\b|(?:arkadaş\w*|kanka\w*|kişi\w*|biri\w*|ortağ\w*)\s*(?:etiketle|gönder|at\b|paylaş|test\s+et)|(?:etiketle|gönder|paylaş)\s*(?:👇|✈️|↗)/i;

function nicheFamily(nicheId) {
  const k = String(nicheId || '').trim().toLowerCase();
  if (/^(therapy|neuro|terapi)/.test(k)) return 'therapy';
  if (/^(chaos|signal|kaos)/.test(k)) return 'chaos';
  if (/^(origin|chrono|koken|köken)/.test(k)) return 'origins';
  if (/^(myth|epoch|logic|efsane)/.test(k)) return 'myths';
  if (/^(what|cosmos|bio)/.test(k)) return 'whatif';
  if (/^(joke|fikra|fıkra|comedy)/.test(k)) return 'jokes';
  return 'generic';
}

function detectLang(text, lang) {
  const l = String(lang || '').trim().toLowerCase();
  if (l === 'tr' || l === 'en') return l;
  return /[çğıöşüÇĞİÖŞÜ]/.test(String(text || '')) ? 'tr' : 'en';
}

function pick(list, digest, offset) {
  const arr = Array.isArray(list) && list.length ? list : [''];
  return arr[digest[offset % digest.length] % arr.length];
}

function digestOf(parts) {
  return crypto.createHash('sha256').update(parts.filter((p) => p != null).join('|')).digest();
}

function extractCombinedText(opts = {}) {
  const scenes = Array.isArray(opts.scenes) ? opts.scenes : [];
  const sceneText = scenes.map((s) => (s && (s.text || s.narration || s.narration_excerpt)) || '').join(' ');
  return `${String(opts.topic || '')} ${sceneText}`.trim();
}

function resolvePool(family, lang, combinedText) {
  const blob = String(combinedText || '');
  if (blob) {
    for (const tp of TOPIC_POOLS) {
      if (tp.re.test(blob)) {
        return { pool: tp[lang] || tp.en, topicMatch: tp.id };
      }
    }
  }
  const fam = POOLS[family] || POOLS.generic;
  return { pool: fam[lang] || fam.en, topicMatch: null };
}

/**
 * Video süresine göre 3 aşamalı, ilk saniyeden paylaşım tohumu atan (retention-güvenli) ipuçlarını üretir.
 * Kısa videolarda (<16s) SEED + END; >=16s videolarda SEED + MID + END.
 */
function buildShareNudge(opts = {}) {
  const duration = Number(opts.durationSec);
  if (!Number.isFinite(duration) || duration < 6) return null;
  const family = nicheFamily(opts.nicheId);
  const combinedText = extractCombinedText(opts);
  const lang = detectLang(combinedText, opts.lang);
  const { pool: p, topicMatch } = resolvePool(family, lang, combinedText);
  const d = digestOf([opts.topic, opts.nicheId, opts.seed, family, topicMatch || '', lang]);

  const endStart = Math.max(duration - 3.6, 3.8);
  const endEnd = Math.max(endStart + 1.6, duration - 0.30);
  // First-second social priming right after the 0.167s embedded cover flash vanishes!
  const seed = {
    text: pick(p.seed, d, 0),
    startSec: 0.35,
    endSec: Number(Math.min(3.45, endStart - 1.0).toFixed(2))
  };

  let mid = null;
  if (duration >= 16) {
    const midStart = Number((duration * 0.60).toFixed(2));
    const midEnd = Number((midStart + 2.4).toFixed(2));
    if (midEnd <= endStart - 1.8) {
      mid = { text: pick(p.mid, d, 1), startSec: midStart, endSec: midEnd };
    }
  }
  const end = {
    text: pick(p.end, d, 2),
    startSec: Number(endStart.toFixed(2)),
    endSec: Number(endEnd.toFixed(2))
  };

  return { lang, family, topicMatch, seed, mid, end };
}

/**
 * Açıklama (caption) içinde bilinçli bir arkadaşa gönder/etiketle çağrısı yoksa
 * hashtag bloğundan hemen önce konuyla uyumlu bir tetikleyici ekler.
 */
function ensureShareCaption(caption, opts = {}) {
  const text = String(caption || '').replace(/\s+$/g, '');
  if (!text.trim()) return text;
  if (SHARE_WORD_RE.test(text)) return text;
  const family = nicheFamily(opts.nicheId);
  const combinedText = `${opts.topic || ''} ${text}`.trim();
  const lang = detectLang(combinedText, opts.lang);
  const { pool: p } = resolvePool(family, lang, combinedText);
  const d = digestOf([text.slice(0, 80), opts.topic, opts.nicheId, opts.seed, 'caption']);
  const line = `${pick(p.end, d, 3)} 👇`;

  const m = text.match(/^([\s\S]*?)((?:\s*#[^\s#]+)+)\s*$/);
  if (m && m[1].trim()) {
    return `${m[1].trim()} ${line} ${m[2].trim()}`.replace(/\s+/g, ' ').trim();
  }
  return `${text} ${line}`.replace(/\s+/g, ' ').trim();
}

module.exports = {
  TOPIC_POOLS,
  POOLS,
  SHARE_WORD_RE,
  nicheFamily,
  buildShareNudge,
  ensureShareCaption
};
