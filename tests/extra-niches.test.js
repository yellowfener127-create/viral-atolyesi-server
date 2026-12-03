const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('fs');
const path = require('path');

const pubPath = path.join(__dirname, '..', 'public', 'index.html');
const rootPath = path.join(__dirname, '..', 'index.html');

test('start page keeps 01/02/03 intact and adds 04 Origins and 05 Myths niche cards', () => {
  const pub = fs.readFileSync(pubPath, 'utf8');
  const root = fs.readFileSync(rootPath, 'utf8');
  assert.equal(pub, root, 'public/index.html and index.html must remain byte-for-byte identical');

  // Existing 01, 02, 03 untouched
  assert.match(pub, /01 · EPOCH LAB/);
  assert.match(pub, /02 · CHAOS LAB/);
  assert.match(pub, /03 · THERAPY LAB/);
  assert.match(pub, /onclick="openChaosDailyFact\(\)"/);
  assert.match(pub, /onclick="openTherapyDailyFact\(\)"/);

  // New 04 and 05 cards present
  assert.match(pub, /onclick="openOriginsDailyFact\(\)"/);
  assert.match(pub, /Eşyaların &amp; Alışkanlıkların Bilinmeyen Kökeni/);
  assert.match(pub, /onclick="openMythsDailyFact\(\)"/);
  assert.match(pub, /Efsaneler vs\. Gerçekler/);

  // Both panel DOM IDs complete
  const prefixes = ['of', 'mf'];
  const suffixes = [
    'Stats', 'ToggleBtn', 'NarrationLang', 'HideUsed', 'ManualTopic',
    'BuildBtn', 'SaveCustomBtn', 'QuickVoiceBtn', 'QuickProduceBtn',
    'ActiveBox', 'ActiveCat', 'ActiveTitle', 'ActiveText',
    'ActiveUsedPill', 'ActiveMarkBtn', 'CatBar', 'PoolList', 'StatusMsg'
  ];
  assert.ok(pub.includes('id="originsDailyCard"'));
  assert.ok(pub.includes('id="originsDailyBody"'));
  assert.ok(pub.includes('id="mythsDailyCard"'));
  assert.ok(pub.includes('id="mythsDailyBody"'));
  for (const p of prefixes) {
    for (const s of suffixes) {
      assert.ok(pub.includes(`id="${p}${s}"`), `Missing DOM id: ${p}${s}`);
    }
  }
});

test('Origins niche has curated bright informative pool, 5-scene bilingual scripts, and fallback splitter', () => {
  const pub = fs.readFileSync(pubPath, 'utf8');
  const script = pub.match(/<script[^>]*>([\s\S]*?)<\/script>/i)[1];
  assert.doesNotThrow(() => new Function(script), 'Inline JS syntax must compile cleanly');

  const start = script.indexOf('const ORIGINS_DAILY_FACTS = [');
  const end = script.indexOf('const ORIGINS_DAILY_GEMINI_SYSTEM = [');
  assert.ok(start > 0 && end > start);
  const facts = new Function(script.slice(start, end) + '; return ORIGINS_DAILY_FACTS;')();
  assert.ok(Array.isArray(facts) && facts.length >= 12, `Expected rich Origins pool, got ${facts.length}`);

  const ids = new Set();
  const cats = new Set();
  for (const f of facts) {
    assert.ok(f.id && !ids.has(f.id), `Bad/dup id: ${f.id}`);
    ids.add(f.id);
    cats.add(f.category);
    assert.ok(f.title && f.fact && f.opening && f.hook && f.caption, `Missing fields in ${f.id}`);
    assert.ok(f.hook.length <= 53, `Hook > 53 chars in ${f.id}: ${f.hook.length}`);
    assert.equal(f.scenes_tr.length, 5, `scenes_tr != 5 in ${f.id}`);
    assert.equal(f.scenes_en.length, 5, `scenes_en != 5 in ${f.id}`);
    assert.equal(f.image_prompts.length, 5, `image_prompts != 5 in ${f.id}`);
    for (const p of f.image_prompts) {
      assert.match(p, /zero text|zero readable/i);
      assert.match(p, /no watermark/i);
      assert.equal(/dark horror|gloomy/i.test(p), false, `Origins prompt must stay bright/informative: ${f.id}`);
    }
  }
  assert.ok(cats.size >= 4, 'Origins pool covers multiple categories');

  const fbStart = script.indexOf('function buildLocalOriginsFiveScenes(');
  const fbEnd = script.indexOf('function buildLocalMythsFiveScenes(');
  const buildLocal = new Function(script.slice(fbStart, fbEnd) + '; return buildLocalOriginsFiveScenes;')();
  const sample = buildLocal('Asansör aynaları neden ilk kez 20. yüzyılda eklendi?');
  assert.equal(sample.scenes_tr.length, 5);
  assert.equal(sample.scenes_en.length, 5);
  assert.equal(sample.image_prompts.length, 5);
  assert.match(sample.image_prompts[0], /bright/i);
  assert.match(sample.image_prompts[0], /no watermark/i);
});

test('Myths vs Facts niche has curated bright informative pool, 5-scene bilingual scripts, and fallback splitter', () => {
  const pub = fs.readFileSync(pubPath, 'utf8');
  const script = pub.match(/<script[^>]*>([\s\S]*?)<\/script>/i)[1];

  const start = script.indexOf('const MYTHS_DAILY_FACTS = [');
  const end = script.indexOf('const MYTHS_DAILY_GEMINI_SYSTEM = [');
  assert.ok(start > 0 && end > start);
  const facts = new Function(script.slice(start, end) + '; return MYTHS_DAILY_FACTS;')();
  assert.ok(Array.isArray(facts) && facts.length >= 12, `Expected rich Myths pool, got ${facts.length}`);

  const ids = new Set();
  const cats = new Set();
  for (const f of facts) {
    assert.ok(f.id && !ids.has(f.id), `Bad/dup id: ${f.id}`);
    ids.add(f.id);
    cats.add(f.category);
    assert.ok(f.title && f.fact && f.opening && f.hook && f.caption, `Missing fields in ${f.id}`);
    assert.ok(f.hook.length <= 53, `Hook > 53 chars in ${f.id}: ${f.hook.length}`);
    assert.equal(f.scenes_tr.length, 5, `scenes_tr != 5 in ${f.id}`);
    assert.equal(f.scenes_en.length, 5, `scenes_en != 5 in ${f.id}`);
    assert.equal(f.image_prompts.length, 5, `image_prompts != 5 in ${f.id}`);
    for (const p of f.image_prompts) {
      assert.match(p, /zero text|zero readable/i);
      assert.match(p, /no watermark/i);
      assert.equal(/dark horror|gloomy/i.test(p), false, `Myths prompt must stay bright/informative: ${f.id}`);
    }
  }
  assert.ok(cats.size >= 4, 'Myths pool covers multiple categories');

  const fbStart = script.indexOf('function buildLocalMythsFiveScenes(');
  const fbEnd = script.indexOf('const originsDailyCtrl = makeDailyNicheController(');
  const buildLocal = new Function(script.slice(fbStart, fbEnd) + '; return buildLocalMythsFiveScenes;')();
  const sample = buildLocal('Buzdolabına sıcak yemek koymak gerçekten cihazı bozar mı?');
  assert.equal(sample.scenes_tr.length, 5);
  assert.equal(sample.scenes_en.length, 5);
  assert.equal(sample.image_prompts.length, 5);
  assert.match(sample.image_prompts[0], /bright/i);
  assert.match(sample.image_prompts[0], /no watermark/i);
});
