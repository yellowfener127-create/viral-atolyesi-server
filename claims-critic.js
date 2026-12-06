'use strict';

/**
 * Doğruluk, claims.json çıkarımı ve düşük-temperature görsel/iddia Critic modülü (Görev F).
 *
 * Kurallar:
 * - Her iddia için { text, type: statistic|study|mechanism|advice, certainty: established|simplified|disputed, caveat } üretir.
 * - "always / every / almost every / proves" gibi mutlak ifadeleri kaynaksız yakalar (overclaim).
 * - Sınırı bilinen çalışmalarda caveat eksikliğini yakalar (missing_caveat).
 * - Nedensellik sıçramalarını (causal_leap), cevapsız hook'u (unanswered_hook) ve hook görsel uyumsuzluğunu (hook_visual_match) yakalar.
 * - Stüdyodan gelen hazır 5 sahne (fromStudio/authorDraft) ASLA değiştirilmez; yalnızca uyarı olarak raporlanır.
 * - Therapy Lab için tıbbi/psikolojik tavsiye dili uyarılır; metadata'ya kısa bilgilendirme + kaynak ipucu eklenir.
 */

const fs = require('fs');
const path = require('path');

const CLAIM_TYPES = Object.freeze(['statistic', 'study', 'mechanism', 'advice']);
const CERTAINTY_LEVELS = Object.freeze(['established', 'simplified', 'disputed']);
const CRITIC_ISSUE_TYPES = Object.freeze([
  'overclaim',
  'missing_caveat',
  'causal_leap',
  'unanswered_hook',
  'hook_visual_match',
  'medical_advice'
]);

const CRITIC_SCHEMA = Object.freeze({
  type: 'OBJECT',
  properties: {
    claims: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          text: { type: 'STRING' },
          type: { type: 'STRING' },
          certainty: { type: 'STRING' },
          caveat: { type: 'STRING' }
        },
        required: ['text', 'type', 'certainty', 'caveat']
      }
    },
    issues: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          type: { type: 'STRING' },
          severity: { type: 'STRING' },
          excerpt: { type: 'STRING' },
          reason: { type: 'STRING' },
          suggestion: { type: 'STRING' }
        },
        required: ['type', 'reason']
      }
    },
    hook_visual_match: { type: 'BOOLEAN' }
  },
  required: ['claims', 'issues']
});

const THERAPY_DISCLAIMER_EN = 'For general informational curiosity only — not medical or psychological advice.';
const THERAPY_DISCLAIMER_TR = 'Yalnızca genel bilgilendirme amaçlıdır; tıbbi veya psikolojik tavsiye değildir.';

function buildClaimsGuardPromptRules(channel) {
  const isTherapy = String(channel || '').trim().toLowerCase() === 'therapy';
  return [
    'ACCURACY & CLAIMS RULES:',
    '- NEVER use absolute overclaims like "always", "every", "almost every single time", or "proves" without an explicit verified source.',
    '- When citing a study with known boundary conditions (e.g. Langer 1978 copy-line study works for small favors, weakens on large favors), include a concise caveat.',
    '- Avoid causal leaps (e.g., high baseline brain resting energy share 20% does NOT by itself explain why thinking causes physical fatigue).',
    '- Make sure the body and closing line directly answer the opening hook question.',
    isTherapy
      ? '- Therapy Lab rule: strictly NO medical, clinical, or psychological diagnosis/treatment advice language.'
      : ''
  ].filter(Boolean).join('\n');
}

function splitSentences(text) {
  return String(text || '')
    .replace(/\s+/g, ' ')
    .trim()
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 6);
}

/**
 * Anlatım metninden yapılandırılmış claims.json listesi çıkarır.
 */
function extractClaims(narration, opts) {
  const options = opts || {};
  const sentences = splitSentences(narration);
  const claims = [];

  for (const s of sentences) {
    const lower = s.toLowerCase();
    let type = 'mechanism';
    let certainty = 'established';
    let caveat = '';

    if (/(\d+\s*%|\b(?:two|twenty|sixty|ninety[-\s]three)\b.*\b(?:percent|weight|energy|yes)\b|\bfrom\s+\w+\s+to\s+\w+\b)/i.test(s)) {
      type = 'statistic';
      if (/twenty\s+percent|20%|two\s+percent|2%/i.test(s) && /brain|energy/i.test(s)) {
        certainty = 'established';
        caveat = 'Refers to resting metabolic baseline (Raichle & Gusnard, 2002); active thinking changes whole-brain energy use only slightly.';
      } else if (/sixty|60|ninety[-\s]?three|93/i.test(s)) {
        certainty = 'simplified';
        caveat = 'Langer et al. (1978) found 60%->93% compliance only for small favors (5 pages); for large favors (20 pages), placebic reasons dropped to 24%.';
      } else {
        certainty = 'simplified';
        caveat = 'Verify exact sample and conditions from primary source.';
      }
    } else if (/\b(study|experiment|research|harvard|scientist|copy[- ]line|deney|araştırma)\b/i.test(s)) {
      type = 'study';
      certainty = 'simplified';
      caveat = /copy[- ]line|because/i.test(s)
        ? 'Effect applies mainly to small, low-cost requests (Langer, Blank & Chanowitz, 1978, JPSP); weakens when request cost is high.'
        : 'Study findings depend on context and sample boundaries.';
    } else if (/\b(next\s+time|try\s+|use\s+a|should\s+|gives\s+your|five[- ]minute|pause|treat|cure|heal|therapy|diagnos|tavsiye|deneyin)\b/i.test(s)) {
      type = 'advice';
      certainty = /\b(cure|heal|diagnos|treat|tedavi)\b/i.test(s) ? 'disputed' : 'simplified';
      caveat = 'General informational takeaway; not clinical or medical advice.';
    } else if (/\b(brain|neuron|signal|fairness|resistance|fatigue|exhaust|mental\s+work|beyin|sinir|yorgun)\b/i.test(s)) {
      type = 'mechanism';
      certainty = /\b(mental\s+work\s+is\s+physical\s+work|fairness\s+signal)\b/i.test(lower) ? 'simplified' : 'established';
      caveat = /exhaust|fatigue|mental\s+work/i.test(lower)
        ? 'Subjective mental fatigue is linked to local prefrontal glutamate accumulation and cognitive control cost (Wiehler et al., 2022, Current Biology), not simple whole-body calorie depletion.'
        : 'Simplified behavioral/neuroscience summary.';
    } else {
      continue;
    }

    claims.push({ text: s, type, certainty, caveat });
  }

  return {
    version: '1.0',
    channel: String(options.channel || 'therapy').toLowerCase(),
    generated_at: new Date().toISOString(),
    claims
  };
}

const HOOK_VISUAL_COMPAT = Object.freeze({
  exhausted: ['battery_charge', 'brain_signal', 'sleep_moon', 'heart_pulse', 'breath_lungs'],
  tired: ['battery_charge', 'brain_signal', 'sleep_moon'],
  thinking: ['brain_signal', 'battery_charge', 'lightbulb', 'nerve_signal'],
  brain: ['brain_signal', 'nerve_signal', 'battery_charge'],
  because: ['word_speech', 'megaphone_voice', 'brain_signal', 'versus_split'],
  word: ['word_speech', 'megaphone_voice', 'book_pages'],
  cold: ['cold_splash', 'water_molecule', 'nerve_signal'],
  lightning: ['nerve_signal', 'spark_gear', 'prism_light']
});

function checkHookVisualMatch(hookText, hookVisual) {
  const hv = String(hookVisual || '').trim().toLowerCase();
  if (!hv) return true;
  const hLower = String(hookText || '').toLowerCase();
  if (hv === 'prism_light' && !/\b(prism|light|rainbow|spectrum|perspective|angle|reframe|prizma|ışık)\b/i.test(hLower)) {
    return false;
  }
  for (const [kw, allowed] of Object.entries(HOOK_VISUAL_COMPAT)) {
    if (hLower.includes(kw)) {
      if (allowed.includes(hv)) return true;
    }
  }
  return true;
}

/**
 * Deterministik kural tabanlı doğruluk & iddia eleştirmeni (mock/offline ve Gemini birleştirme için).
 */
function runLocalClaimsCritic(opts) {
  const options = opts || {};
  const narration = String(options.narration || '').replace(/\s+/g, ' ').trim();
  const channel = String(options.channel || 'therapy').trim().toLowerCase();
  const hasSources = Array.isArray(options.sources) && options.sources.length > 0;
  const sentences = splitSentences(narration);
  const hookSentence = String(options.hookText || sentences[0] || '').trim();
  const hookVisual = String(options.hookVisual || '').trim();
  const issues = [];

  // 1) overclaim: mutlak ifadeler kaynaksız kullanılmış mı?
  const overclaimMatch = narration.match(/\b(almost every single time|every single time|always works|always makes|proves that|100% guaranteed|her zaman|kesinlikle kanıtlar)\b/i);
  if (overclaimMatch && !hasSources) {
    issues.push({
      type: 'overclaim',
      severity: 'high',
      excerpt: overclaimMatch[0],
      reason: `Absolute/exaggerated phrasing ("${overclaimMatch[0]}") stated without cited source boundaries.`,
      suggestion: 'Replace with bounded phrasing such as "often increases compliance in small requests".'
    });
  }

  // 2) missing_caveat: Langer 1978 kopya/because çalışmasında küçük-istek sınırı eksik mi?
  const isBecauseStudy = /\b(copy[- ]line|xerox|because\s+i\s+need\s+copies|sixty.*ninety[- ]three|60%?.*93%?)\b/i.test(narration);
  const mentionsSmallCaveat = /\b(small\s+(?:favor|request|ask)|low[- ]stakes|large\s+request|bigger\s+favor|küçük\s+istek|büyük\s+istek)\b/i.test(narration);
  if (isBecauseStudy && !mentionsSmallCaveat) {
    issues.push({
      type: 'missing_caveat',
      severity: 'high',
      excerpt: 'copy-line study / sixty to ninety-three',
      reason: 'Langer et al. (1978) found the placebic "because" boost (60% -> 93%) only for small requests (5 pages); for large requests (20 pages) compliance dropped to 24%.',
      suggestion: 'Add a short caveat noting the effect applies mainly to small favors and weakens on large requests.'
    });
  }

  // 3) causal_leap: beyin %20 resting enerji payını doğrudan fiziksel yorgunluk nedeni gibi sunma
  const mentionsEnergyShare = /\b(two\s+percent|2%)\b[\s\S]{0,80}\b(twenty\s+percent|20%)\b/i.test(narration) && /\benergy\b/i.test(narration);
  const tiesToExhaustion = /\b(physically\s+exhausted|mental\s+work\s+is\s+physical\s+work|burns.*energy.*exhaust|leaves?\s+you.*exhausted)\b/i.test(narration);
  const mentionsGlutamateOrBaseline = /\b(glutamate|prefrontal|baseline|resting\s+rate|only\s+slightly|bilişsel\s+kontrol|glutamat)\b/i.test(narration);
  if (mentionsEnergyShare && tiesToExhaustion && !mentionsGlutamateOrBaseline) {
    issues.push({
      type: 'causal_leap',
      severity: 'high',
      excerpt: 'two percent ... twenty percent energy -> physically exhausted',
      reason: 'The brain uses ~20% of resting energy even while idle (Raichle & Gusnard, 2002); intense thinking raises whole-brain energy use only slightly. Equating the 20% baseline share with physical exhaustion is a causal leap (Wiehler et al., 2022 links fatigue to prefrontal glutamate buildup).',
      suggestion: 'Clarify that resting energy share stays high at baseline and mental fatigue stems from sustained prefrontal cognitive load/glutamate buildup.'
    });
  }

  // 4) unanswered_hook: hook fiziksel yorgunluğun nedenini sorup cevap sadece genel enerji payına kayıyorsa
  const hookAsksExhausted = /\bwhy\b[\s\S]{0,60}\b(exhausted|tired|fatigue|yorgun)\b/i.test(hookSentence);
  if (hookAsksExhausted && mentionsEnergyShare && !mentionsGlutamateOrBaseline) {
    issues.push({
      type: 'unanswered_hook',
      severity: 'medium',
      excerpt: hookSentence,
      reason: 'Hook asks why thinking leaves you physically exhausted, but the body shifts to baseline brain energy share (2% / 20%) without explaining the fatigue mechanism.',
      suggestion: 'Directly answer why prolonged cognitive control feels draining (decision/control fatigue and neurotransmitter buildup).'
    });
  }

  // 5) hook_visual_match: hook görseli iddiayla ilgisizse (ör. Video A prizma)
  const hookVisualOk = checkHookVisualMatch(hookSentence, hookVisual);
  if (!hookVisualOk) {
    issues.push({
      type: 'hook_visual_match',
      severity: 'medium',
      excerpt: `hook_visual=${hookVisual}`,
      reason: `Opening visual "${hookVisual}" does not match the concrete hook claim ("${hookSentence.slice(0, 72)}").`,
      suggestion: 'Select a hook_visual matching the hook concept (e.g. battery_charge or brain_signal).'
    });
  }

  // 6) Therapy Lab tıbbi/psikolojik tavsiye dili kontrolü
  if (channel === 'therapy' && /\b(cures?\s+depression|treats?\s+anxiety|replaces?\s+therapy|medical\s+treatment|prescribe|diagnose\s+yourself|depresyonu\s+iyileştirir)\b/i.test(narration)) {
    issues.push({
      type: 'medical_advice',
      severity: 'high',
      excerpt: 'clinical/medical advice phrasing',
      reason: 'Therapy Lab forbids medical or psychological treatment claims.',
      suggestion: 'Use neutral educational phrasing and keep the informational disclaimer.'
    });
  }

  return {
    claims_report: extractClaims(narration, { channel }),
    issues,
    hook_visual_match: hookVisualOk
  };
}

function buildCriticPrompt(opts) {
  return [
    'You are a strict science & editorial fact-checker (low-temperature critic) for short vertical educational videos.',
    `Channel: ${opts.channel || 'therapy'}.`,
    `Hook sentence: "${opts.hookText || ''}"`,
    `Hook visual motif: "${opts.hookVisual || ''}"`,
    `Full narration:\n${opts.narration || ''}`,
    '',
    'Inspect the script and return JSON matching the schema:',
    '1. claims[]: every factual/statistical/study/mechanism/advice claim with { text, type: statistic|study|mechanism|advice, certainty: established|simplified|disputed, caveat }.',
    '2. issues[]: flag any of these exact issue types when present: overclaim, missing_caveat, causal_leap, unanswered_hook, hook_visual_match, medical_advice.',
    '   - overclaim: "always / every / almost every single time / proves" without source.',
    '   - missing_caveat: study cited without known scope limits (e.g. Langer 1978 copy-line study works for small favors, fails on large favors).',
    '   - causal_leap: jumping from resting baseline fact (e.g. 20% brain energy) to unrelated causal conclusion (physical exhaustion).',
    '   - unanswered_hook: hook asks a question that the body drifts away from.',
    '   - hook_visual_match: opening visual motif unrelated to hook claim.',
    'Return valid JSON only.'
  ].join('\n');
}

/**
 * Ayrı düşük-temperature Gemini çağrısı + deterministik doğrulayıcı ile Claims & Critic çalıştırır.
 * Stüdyodan gelen hazır 5 sahneyi (fromStudio=true) ASLA değiştirmez; yalnızca uyarı döndürür.
 */
async function runClaimsCritic(opts) {
  const options = opts || {};
  const fromStudio = Boolean(options.fromStudio || options.authorDraft);
  const local = runLocalClaimsCritic(options);
  let geminiIssues = [];
  let geminiClaims = null;
  let source = 'local_critic';

  const apiKey = String(options.apiKey || '').trim();
  const askJson = typeof options.askJson === 'function' ? options.askJson : null;
  if (apiKey && askJson) {
    try {
      const raw = await askJson(apiKey, buildCriticPrompt(options), CRITIC_SCHEMA, { temperature: 0.1 });
      if (raw && typeof raw === 'object') {
        source = 'gemini_critic';
        if (Array.isArray(raw.claims) && raw.claims.length) {
          geminiClaims = raw.claims.map((c) => ({
            text: String(c.text || '').trim(),
            type: CLAIM_TYPES.includes(String(c.type || '').toLowerCase()) ? String(c.type).toLowerCase() : 'mechanism',
            certainty: CERTAINTY_LEVELS.includes(String(c.certainty || '').toLowerCase()) ? String(c.certainty).toLowerCase() : 'simplified',
            caveat: String(c.caveat || '').trim()
          })).filter((c) => c.text);
        }
        if (Array.isArray(raw.issues)) {
          geminiIssues = raw.issues
            .filter((it) => it && CRITIC_ISSUE_TYPES.includes(String(it.type || '').trim().toLowerCase()))
            .map((it) => ({
              type: String(it.type).trim().toLowerCase(),
              severity: String(it.severity || 'medium').trim().toLowerCase(),
              excerpt: String(it.excerpt || '').trim().slice(0, 120),
              reason: String(it.reason || '').trim().slice(0, 260),
              suggestion: String(it.suggestion || '').trim().slice(0, 220)
            }));
        }
      }
    } catch {
      source = 'local_critic';
    }
  }

  // Merge unique issues (Gemini + deterministic local guard)
  const mergedIssues = [...local.issues];
  for (const gi of geminiIssues) {
    if (!mergedIssues.some((li) => li.type === gi.type)) {
      mergedIssues.push(gi);
    }
  }

  const claimsObj = Object.assign({}, local.claims_report, {
    source,
    claims: (geminiClaims && geminiClaims.length) ? geminiClaims : local.claims_report.claims
  });

  return {
    ok: mergedIssues.length === 0,
    pass: mergedIssues.length === 0,
    source,
    action: fromStudio ? 'warn_only' : (mergedIssues.length ? 'review' : 'pass'),
    preserved_studio_script: fromStudio,
    hook_visual_match: local.hook_visual_match && !mergedIssues.some((i) => i.type === 'hook_visual_match'),
    issues: mergedIssues,
    issue_types: mergedIssues.map((i) => i.type),
    claims: claimsObj
  };
}

function saveClaimsArtifacts(dir, criticResult) {
  fs.mkdirSync(dir, { recursive: true });
  const claimsPath = path.join(dir, 'claims.json');
  const criticPath = path.join(dir, 'claims_critic.json');
  fs.writeFileSync(claimsPath, JSON.stringify(criticResult.claims || { claims: [] }, null, 2), 'utf8');
  fs.writeFileSync(criticPath, JSON.stringify({
    ok: criticResult.ok,
    pass: criticResult.pass,
    source: criticResult.source,
    action: criticResult.action,
    preserved_studio_script: criticResult.preserved_studio_script,
    hook_visual_match: criticResult.hook_visual_match,
    issue_types: criticResult.issue_types,
    issues: criticResult.issues
  }, null, 2), 'utf8');
  return { claimsPath, criticPath };
}

module.exports = {
  CLAIM_TYPES,
  CERTAINTY_LEVELS,
  CRITIC_ISSUE_TYPES,
  CRITIC_SCHEMA,
  THERAPY_DISCLAIMER_EN,
  THERAPY_DISCLAIMER_TR,
  buildClaimsGuardPromptRules,
  extractClaims,
  checkHookVisualMatch,
  runLocalClaimsCritic,
  buildCriticPrompt,
  runClaimsCritic,
  saveClaimsArtifacts
};
