'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..');
const remotionRenderer = require(path.join(ROOT, 'remotion-renderer'));
const visualStoryboard = require(path.join(ROOT, 'visual-storyboard'));

test('Listeden uret is completely removed and Studio UI establishes exact 4-niche structure with Epoch inside Myths & Facts', () => {
  const rootHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const pubHtml = fs.readFileSync(path.join(ROOT, 'public', 'index.html'), 'utf8');
  assert.equal(rootHtml, pubHtml, 'index.html and public/index.html must remain identically synced');

  // "Listeden üret" nav item, start card, and page-wiki panel completely removed
  assert.equal(rootHtml.includes('data-page="wiki"'), false, 'sidebar Listeden uret nav button removed');
  assert.equal(rootHtml.includes('id="page-wiki"'), false, 'page-wiki container removed');
  assert.equal(rootHtml.includes('<strong>Listeden üret</strong>'), false, 'start page Listeden uret card removed');

  // Exact 4 niche cards in start-grid
  const gridMatch = rootHtml.match(/<div class="start-grid">([\s\S]*?)<\/div>/);
  assert.ok(gridMatch, 'start-grid exists on start page');
  const startCards = gridMatch[1].match(/class="start-card\b/g) || [];
  assert.equal(startCards.length, 4, 'start-grid must contain exact 4 niche cards');

  // Epoch is integrated into Efsaneler ve Gerçekler niche + 2 other Myths & Facts areas
  assert.match(gridMatch[1], /01 · EPOCH LAB · EFSANELER VE GERÇEKLER/);
  assert.match(gridMatch[1], /onclick="openMythsDailyFact\(\)"/);
  assert.match(gridMatch[1], /02 · CHAOS LAB/);
  assert.match(gridMatch[1], /03 · THERAPY LAB/);
  assert.match(gridMatch[1], /04 · KÖKEN NİŞİ/);

  // Myths & Facts sub-area selector covers Epoch + other 2 areas, and both Myths & Origins display character-free event animation badges
  assert.ok(rootHtml.includes('id="mfSubChannel"'), 'Myths & Facts sub-area selector exists');
  assert.ok(rootHtml.includes('value="epoch"'), 'Epoch area exists inside Myths & Facts');
  assert.ok(rootHtml.includes('value="myths_science"'), 'Myths Science area exists');
  assert.ok(rootHtml.includes('value="myths_history"'), 'Myths History area exists');
  assert.ok(rootHtml.includes('id="mfEventAnimPill"'), 'Myths card displays Karaktersiz · Olay Animasyonu badge');
  assert.ok(rootHtml.includes('id="ofEventAnimPill"'), 'Origins card displays Karaktersiz · Olay Animasyonu badge');
  assert.ok(rootHtml.includes('backendChannel: "epoch"'), 'Myths controller routes through epoch channel');
  assert.ok(rootHtml.includes('["epoch", "Epoch Lab"]'), 'Epoch Lab voice card preserved in reelBrandVoiceRows');

  // Inline script compiles cleanly
  const scripts = [...rootHtml.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.ok(scripts.length > 0);
  for (const m of scripts) {
    new vm.Script(m[1]);
  }
});

test('isNoHostEventNiche preserves mandatory elderly scientist by default and honors explicit character-free opt-in', () => {
  // Mandatory elderly scientist stays enabled across ALL niches by default
  assert.equal(remotionRenderer.isNoHostEventNiche({ channel: 'epoch' }), false);
  assert.equal(remotionRenderer.isNoHostEventNiche({ nicheId: 'myths' }), false);
  assert.equal(remotionRenderer.isNoHostEventNiche({ nicheId: 'myths_science' }), false);
  assert.equal(remotionRenderer.isNoHostEventNiche({ nicheId: 'myths_history' }), false);
  assert.equal(remotionRenderer.isNoHostEventNiche({ channel: 'therapy', nicheId: 'origins' }), false);
  assert.equal(remotionRenderer.isNoHostEventNiche({ channel: 'therapy' }), false);
  assert.equal(remotionRenderer.isNoHostEventNiche({ channel: 'chaos' }), false);

  // Explicit opt-in still enables character-free event animation mode
  assert.equal(remotionRenderer.isNoHostEventNiche({ noHostCharacter: true }), true);
  assert.equal(remotionRenderer.isNoHostEventNiche({ eventAnimationMode: true }), true);
  assert.equal(remotionRenderer.isNoHostEventNiche({ storyboard: { no_host_character: true } }), true);
});

test('inferEventDramaForSentence animates concrete sentence events (lightning twice, myth shatter, object origin) in EN and TR', () => {
  const lightningTr = remotionRenderer.inferEventDramaForSentence(
    'Bir yıldırım aynı yere iki kez düşmez mi? Fırtına bulutu yüksek iletken kuleye yük boşaltır.',
    0, 5, 'epoch', '', 'tr'
  );
  assert.equal(lightningTr.eventType, 'lightning_strike_drama');
  assert.deepEqual(lightningTr.phaseLabels, ['FIRTINA BULUTU', 'YÜK BİRİKİMİ', '2× ÇARPMA']);

  const lightningEn = remotionRenderer.inferEventDramaForSentence(
    'Storm clouds build electric charge and a lightning bolt hits the tall spire twice.',
    1, 5, 'epoch', '', 'en'
  );
  assert.equal(lightningEn.eventType, 'lightning_strike_drama');
  assert.equal(lightningEn.phaseLabels.length, 3);

  const mythEn = remotionRenderer.inferEventDramaForSentence(
    'The popular myth claims goldfish only remember things for three seconds.',
    0, 5, 'myths_science', '', 'en'
  );
  assert.equal(mythEn.eventType, 'myth_shatter_fact');

  const originTr = remotionRenderer.inferEventDramaForSentence(
    'Kot pantolondaki küçük cep aslen cep saati taşımak için tasarlandı.',
    0, 5, 'origins', '', 'tr'
  );
  assert.equal(originTr.eventType, 'origin_craft_evolution');
});

test('buildRemotionProps and visualStoryboard attach mandatory elderly_scientist by default and support explicit event-drama mode', async () => {
  for (const cfg of [
    { channel: 'epoch', nicheId: 'epoch', topic: 'Does lightning strike twice?' },
    { channel: 'epoch', nicheId: 'myths_science', topic: 'Goldfish memory myth vs fact' },
    { channel: 'epoch', nicheId: 'myths_history', topic: 'Viking horned helmets myth vs history' },
    { channel: 'therapy', nicheId: 'origins', topic: 'Why jeans have a tiny extra pocket' }
  ]) {
    const sb = await visualStoryboard.generateVisualStoryboard({
      topic: cfg.topic,
      scenes: [
        { narration: 'People often believe this myth without checking real physics or history.' },
        { narration: 'Storm clouds build charge and lightning strikes the tallest conductive spire twice.' },
        { narration: 'Originally designed as a practical pocket tool for everyday workers.' },
        { narration: 'Centuries ago ancient craftsmen tested this mechanism step by step.' },
        { narration: 'Repeated experiments prove the real cause-and-effect behind the habit.' }
      ],
      channel: cfg.channel,
      nicheId: cfg.nicheId,
      lang: 'en',
      visualStyle: 'v2_instant',
      noHostCharacter: true
    });

    assert.equal(sb.no_host_character, true, `${cfg.nicheId} explicit noHostCharacter storyboard flags no_host_character`);
    assert.equal(sb.event_animation_mode, true, `${cfg.nicheId} explicit noHostCharacter storyboard flags event_animation_mode`);
    for (const blk of sb.blocks) {
      assert.equal(
        blk.elements.some((el) => el.kind === 'character'),
        false,
        `${cfg.nicheId} storyboard block #${blk.index} must not include character elements when noHostCharacter is true`
      );
    }

    const props = remotionRenderer.buildRemotionProps(sb, {
      channel: cfg.channel,
      nicheId: cfg.nicheId,
      visualVersion: 'v2',
      noHostCharacter: true
    });
    assert.equal(props.noHostCharacter, true);
    assert.equal(props.eventAnimationMode, true);
    assert.deepEqual(props.subtitleAnchor, remotionRenderer.FIXED_SUBTITLE_ANCHOR, 'cumulative subtitle anchor stays intact');

    for (const blk of props.blocks) {
      assert.equal(blk.no_host_character, true);
      assert.equal(blk.event_animation_mode, true);
      assert.equal(blk.character_guide, null, 'no narrator character guide in explicit event mode');
      assert.equal(blk.character_cameo, null, 'no narrator character cameo in explicit event mode');
      assert.equal(
        blk.illustrations.some((il) => il.motif === 'character'),
        false,
        'illustrations must never contain a human character in explicit event mode'
      );
      assert.ok(blk.event_drama && remotionRenderer.EVENT_DRAMA_TYPES.includes(blk.event_drama.type));
      assert.equal(blk.event_drama.phaseLabels.length, 3);
    }
    // Sentence 2 specifically triggers lightning_strike_drama
    assert.equal(props.blocks[1].event_drama.type, 'lightning_strike_drama');
  }

  // Verify default mode (without noHostCharacter: true) keeps mandatory elderly_scientist across Therapy, Chaos, and Epoch
  const therapySb = await visualStoryboard.generateVisualStoryboard({
    topic: 'How resting helps your brain consolidate memory',
    scenes: [
      { narration: 'Your brain keeps working while you rest quietly.' },
      { narration: 'Neural pathways strengthen new memories during short breaks.' },
      { narration: 'Five minutes of stillness boosts focus for hours.' }
    ],
    channel: 'therapy',
    lang: 'en',
    visualStyle: 'v2_instant'
  });
  const therapyProps = remotionRenderer.buildRemotionProps(therapySb, { channel: 'therapy', visualVersion: 'v2' });
  assert.equal(therapyProps.noHostCharacter, false);
  assert.equal(therapyProps.eventAnimationMode, false);
  assert.equal(therapyProps.characterVariant, 'elderly_scientist');
  assert.ok(therapyProps.blocks[0].character_guide && therapyProps.blocks[0].character_guide.alwaysVisible === true);
});

test('Remotion EventDramaScenes, InstantVisualScene, and StoryboardVideo wire all 8 character-free event dramas', () => {
  const dramaSrc = fs.readFileSync(path.join(ROOT, 'remotion', 'EventDramaScenes.jsx'), 'utf8');
  const v2Src = fs.readFileSync(path.join(ROOT, 'remotion', 'InstantVisualScene.jsx'), 'utf8');
  const v1Src = fs.readFileSync(path.join(ROOT, 'remotion', 'StoryboardVideo.jsx'), 'utf8');

  for (const t of remotionRenderer.EVENT_DRAMA_TYPES) {
    assert.ok(dramaSrc.includes(`'${t}'`), `EventDramaScenes implements ${t}`);
  }
  assert.ok(dramaSrc.includes('export const EventDramaScene'), 'EventDramaScene exported');
  assert.ok(v2Src.includes('EventDramaScene') && v2Src.includes('isEventDramaMode'), 'V2 InstantVisualScene wires EventDramaScene');
  assert.ok(v1Src.includes('EventDramaScene') && v1Src.includes('isEventDramaMode'), 'V1 StoryboardVideo wires EventDramaScene');
});
