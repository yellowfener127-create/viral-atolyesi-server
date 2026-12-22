const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const shareNudge = require('../share-nudge');
const documentaryMeta = require('../documentary-meta');

const ROOT = path.join(__dirname, '..');

test('buildShareNudge places SEED in first second (0.35s), MID at ~60% for >=16s videos, and END in last 3.6s without overlap', () => {
  assert.equal(shareNudge.buildShareNudge({ durationSec: 4, nicheId: 'whatif' }), null);

  const short = shareNudge.buildShareNudge({ durationSec: 12, nicheId: 'therapy', lang: 'en', topic: 'cold water' });
  assert.equal(short.seed.startSec, 0.35);
  assert.ok(short.seed.endSec <= short.end.startSec - 1.0, 'seed ends before end pill');
  assert.equal(short.mid, null, 'no mid pill on short <16s video');
  assert.ok(short.end.endSec < 12 && short.end.startSec >= 3.8);

  const full = shareNudge.buildShareNudge({ durationSec: 42, nicheId: 'whatif', lang: 'en', topic: '5 million dollars' });
  assert.equal(full.seed.startSec, 0.35);
  assert.ok(full.seed.endSec <= 3.5);
  assert.ok(full.mid && full.mid.startSec > full.seed.endSec && full.mid.endSec < full.end.startSec - 1.5);
  assert.ok(full.end.startSec >= 38 && full.end.endSec <= 41.75);
});

test('buildShareNudge matches all 6 topic-specific EN & TR pools before falling back to niche pools', () => {
  const cases = [
    { topic: 'bir babanın 20 yıl sakladığı milyarder serveti', lang: 'tr', expect: 'money_billionaire' },
    { topic: 'Why your brain overthinks at 2 AM', lang: 'en', expect: 'overthinking_sleep' },
    { topic: 'Your coworker slams a folder in the office meeting', lang: 'en', expect: 'coworker_office' },
    { topic: 'Viking helmets never had horns', lang: 'en', expect: 'myths_busted' },
    { topic: 'Klavyedeki küçük çıkıntıların gizli kökeni', lang: 'tr', expect: 'everyday_origins' },
    { topic: 'Ya uzaylı olarak doğsaydın?', lang: 'tr', expect: 'whatif_adventure' }
  ];
  for (const c of cases) {
    const res = shareNudge.buildShareNudge({ durationSec: 30, topic: c.topic, lang: c.lang, nicheId: 'generic' });
    assert.equal(res.topicMatch, c.expect, `topic=${c.topic}`);
    assert.equal(res.lang, c.lang);
    assert.ok(res.seed.text.length >= 10);
    assert.ok(res.end.text.length >= 10);
    if (c.lang === 'en') {
      assert.ok(!/[çğıöşüÇĞİÖŞÜ]/.test(`${res.seed.text} ${res.end.text}`), 'EN nudge must be English only');
    }
  }
});

test('ensureShareCaption appends before hashtags, stays idempotent, and avoids false positives on regular words', () => {
  // Regular word "share" or "send" in factual copy MUST NOT skip appending friend CTA!
  const treeCap = shareNudge.ensureShareCaption('Trees share nutrients underground #nature #science', { nicheId: 'therapy', lang: 'en' });
  assert.match(treeCap, /(Tag|Send)[\s\S]*👇 #nature #science$/i);

  const nerveCap = shareNudge.ensureShareCaption('Your nerves send calm signals fast #brain #health', { nicheId: 'therapy', lang: 'en' });
  assert.match(nerveCap, /(Tag|Send)[\s\S]*👇 #brain #health$/i);

  // Already has friend-share CTA -> idempotent
  const existing = 'Tag the friend who still believes this 👇 #myths #history';
  assert.equal(shareNudge.ensureShareCaption(existing, { nicheId: 'myths', lang: 'en' }), existing);

  // Turkish caption CTA inserted before hashtags
  const trCap = shareNudge.ensureShareCaption('Baban 20 yıl zengin olduğunu saklamış. #whatif #hikaye', { nicheId: 'whatif', lang: 'tr', topic: 'milyarder baba' });
  assert.match(trCap, /(gönder|etiketle) 👇 #whatif #hikaye$/i);

  // documentary-meta adds friend share trigger to platforms.reels.caption
  const meta = documentaryMeta.buildMetadata({ channel: 'epoch', topic: 'Viking helmets never had horns', scriptWords: 120 });
  assert.match(meta.platforms.reels.caption, /(Tag|Send|Test)/i);
});

test('World3DVideo, world3d-director, local-downloader, and all 5 Studio prompts wire share-nudge cleanly', () => {
  const w3dJsx = fs.readFileSync(path.join(ROOT, 'remotion', 'World3DVideo.jsx'), 'utf8');
  assert.ok(w3dJsx.includes('ShareNudgeLayer'));
  assert.ok(w3dJsx.includes('hasPhoneOverlay'));

  const dirSrc = fs.readFileSync(path.join(ROOT, 'world3d-director.js'), 'utf8');
  assert.ok(dirSrc.includes('shareNudgeLib.buildShareNudge'));
  assert.ok(dirSrc.includes('scenes: timedScenes'));

  const dlSrc = fs.readFileSync(path.join(ROOT, 'local-downloader.js'), 'utf8');
  assert.ok(dlSrc.includes('ensureShareCaption'));
  assert.ok(dlSrc.includes('resolvedNicheId || channel'));

  const idx = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const pubIdx = fs.readFileSync(path.join(ROOT, 'public', 'index.html'), 'utf8');
  assert.equal(idx, pubIdx, 'public/index.html and index.html must stay byte-identical');
  const hintMatches = pubIdx.match(/VIRAL_SHARE_PSYCHOLOGY_HINT/g) || [];
  assert.equal(hintMatches.length, 7, '1 declaration + 6 niche system prompt inclusions');
});
