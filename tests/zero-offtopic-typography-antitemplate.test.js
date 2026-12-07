'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const visualStoryboard = require(path.join(ROOT, 'visual-storyboard'));
const remotionRenderer = require(path.join(ROOT, 'remotion-renderer'));
const artDirector = require(path.join(ROOT, 'art-director'));

const OCTOPUS_SCENES = [
  { narration: 'An octopus has three hearts, blue blood, and a completely alien evolutionary blueprint.' },
  { narration: 'Two hearts pump blood through the gills while the third feeds the body across the deep ocean.' },
  { narration: 'More than half of its neurons live inside its eight tentacles, letting each arm think independently.' },
  { narration: 'Over hundreds of millions of years, deep-sea evolution sculpted a distributed nervous system unlike ours.' },
  { narration: 'Nature did not copy one blueprint — it invented a second kind of intelligence under the sea.' }
];

const FORBIDDEN_OFFTOPIC_FOR_OCTOPUS = new Set([
  'coffee_steam',
  'cosmos_space',
  'cold_splash',
  'megaphone_voice',
  'chess_strategy',
  'phone_screen',
  'money_growth',
  'music_wave'
]);

test('Rule 1: Octopus / Marine Biology scenario produces ZERO off-topic visuals and uses concrete marine motifs across ALL channels', async () => {
  for (const channel of ['epoch', 'therapy', 'chaos']) {
    const sb = await visualStoryboard.generateVisualStoryboard({
      topic: 'Why an octopus has three hearts and a distributed neural blueprint',
      scenes: OCTOPUS_SCENES,
      channel,
      lang: 'en',
      visualStyle: 'v2_instant'
    });

    assert.equal(sb.no_host_character, false, `${channel}: mandatory elderly scientist stays active on marine topic`);
    assert.equal(sb.event_animation_mode, false, `${channel}: mandatory elderly scientist mode stays active`);
    assert.ok(sb.pre_render_check && sb.pre_render_check.ok, `${channel}: pre_render_check must pass (${JSON.stringify(sb.pre_render_check)})`);
    assert.equal(sb.pre_render_check.visual_alignment_ok, true);
    assert.equal(sb.pre_render_check.text_bounds_ok, true);

    const props = remotionRenderer.buildRemotionProps(sb, {
      channel,
      lang: 'en',
      visualVersion: 'v2'
    });

    assert.equal(props.noHostCharacter, false, `${channel}: Remotion props keep mandatory elderly scientist`);
    assert.equal(props.characterVariant, 'elderly_scientist', `${channel}: Remotion props select elderly_scientist`);
    assert.ok(props.preRenderCheck && props.preRenderCheck.ok, `${channel}: props.preRenderCheck must pass`);

    const emittedSubjects = new Set();
    for (const blk of props.blocks) {
      for (const iv of (blk.instantVisuals || [])) {
        emittedSubjects.add(iv.visual_subject);
        assert.equal(
          FORBIDDEN_OFFTOPIC_FOR_OCTOPUS.has(iv.visual_subject),
          false,
          `${channel} block ${blk.index}: off-topic subject "${iv.visual_subject}" must never appear on octopus video`
        );
        // No artificial meta labels
        assert.equal(visualStoryboard.BANNED_META_LABELS_RE.test(String(iv.callout_text || '')), false);
        assert.equal(visualStoryboard.BANNED_META_LABELS_RE.test(String(iv.relation_label || '')), false);
        if (iv.data && iv.data.sublabel) {
          assert.equal(visualStoryboard.BANNED_META_LABELS_RE.test(String(iv.data.sublabel)), false);
        }
      }
      for (const il of (blk.illustrations || [])) {
        assert.equal(
          FORBIDDEN_OFFTOPIC_FOR_OCTOPUS.has(il.motif),
          false,
          `${channel} block ${blk.index}: off-topic illustration motif "${il.motif}" must never appear`
        );
      }
    }

    // Confirm concrete marine/biology motifs are actually selected
    const marineMatches = ['octopus_creature', 'three_hearts', 'gills_ocean', 'tentacle_neurons', 'dna_evolution', 'ocean_deep']
      .filter((m) => emittedSubjects.has(m));
    assert.ok(
      marineMatches.length >= 3,
      `${channel}: expected at least 3 concrete marine/biology motifs, got [${[...emittedSubjects].join(', ')}]`
    );
  }
});

test('Rule 1 + Rule 4: Coherence guard auto-repairs dirty Gemini output (coffee_steam, cosmos_space, cold_splash, TRIGGER WORD, SENSORY/AUTONOMY)', async () => {
  const dirtyBeatMap = {
    visual_theme: {
      style_name: 'Deep Ocean Editorial',
      bg_color: '#071520',
      card_color: '#0E2434',
      accent_color: '#2DD4BF',
      secondary_color: '#38BDF8',
      text_color: '#F8FAFC',
      recurring_character: 'none'
    },
    hero_word: 'blueprint',
    hook_visual: 'cosmos_space',
    blocks: OCTOPUS_SCENES.map((s, i) => ({
      index: i,
      start_sec: i * 4,
      end_sec: (i + 1) * 4,
      spoken_segment: s.narration,
      visual_goal: 'Show octopus anatomy',
      layout_hint: 'split_vertical',
      card_type_hint: 'diagram_stage',
      transition_out: 'fade'
    }))
  };

  let callCount = 0;
  const mockGeminiJson = async () => {
    callCount++;
    if (callCount === 1) return dirtyBeatMap;
    const blockIdx = callCount - 2;
    const dirtySubjects = ['coffee_steam', 'cosmos_space', 'cold_splash', 'megaphone_voice', 'chess_strategy'];
    return {
      layout: { zone: 'split_vertical', card_type: 'diagram_stage', bg_color: '#071520', card_color: '#0E2434', accent_color: '#2DD4BF' },
      elements: [{ kind: 'icon', label: 'octopus', position: 'center', color: '#2DD4BF', state: 'highlighted' }],
      instant_visuals: [
        {
          trigger_phrase: OCTOPUS_SCENES[blockIdx % OCTOPUS_SCENES.length].narration.split(' ').slice(0, 5).join(' '),
          visual_type: blockIdx === 0 ? 'word_card' : 'svg_metaphor',
          visual_subject: dirtySubjects[blockIdx % dirtySubjects.length],
          callout_text: blockIdx % 2 === 0 ? 'SENSORY' : 'AUTONOMY',
          relation_label: 'TRIGGER WORD',
          data: blockIdx === 0 ? { word: 'BLUEPRINT', sublabel: 'KEY WORD' } : undefined,
          action: 'pop_in',
          position: 'center_hero',
          persist_on_stage: true
        }
      ],
      text_layers: {
        top_text: 'TRIGGER WORD',
        body_text: OCTOPUS_SCENES[blockIdx % OCTOPUS_SCENES.length].narration,
        bottom_text: 'KEY WORD',
        spoken_line: OCTOPUS_SCENES[blockIdx % OCTOPUS_SCENES.length].narration
      },
      emphasis: { highlight_words: ['blueprint'], highlight_count: 1, style: 'pill_accent', highlight_color: '#2DD4BF' },
      typography: { font_family: 'Inter', title_size: 48, body_size: 46, weight: 'bold', alignment: 'center', text_color: '#F8FAFC' },
      transition_out: { type: 'fade', duration_sec: 0.25 }
    };
  };

  const sb = await visualStoryboard.generateVisualStoryboard({
    topic: 'Octopus three hearts and tentacle neurons blueprint',
    scenes: OCTOPUS_SCENES,
    channel: 'epoch',
    lang: 'en',
    apiKey: 'fake-key-for-mock',
    askJson: mockGeminiJson
  });

  // Also test enforceTopicVisualCoherence directly on an un-normalized dirty storyboard object
  const rawDirty = {
    topic: 'Octopus three hearts and gills blueprint',
    hook_visual: 'cosmos_space',
    blocks: [
      {
        index: 0,
        narration_excerpt: 'An octopus has three hearts and gills under the sea.',
        text_layers: { top_text: 'TRIGGER WORD', bottom_text: 'KEY WORD', spoken_line: 'An octopus has three hearts and gills.' },
        instant_visuals: [
          { trigger_phrase: 'three hearts', visual_type: 'svg_metaphor', visual_subject: 'coffee_steam', callout_text: 'SENSORY', relation_label: 'AUTONOMY' },
          { trigger_phrase: 'deep ocean', visual_type: 'word_card', visual_subject: 'cold_splash', data: { word: 'BLUEPRINT', sublabel: 'KEY WORD' } }
        ]
      }
    ]
  };
  const directCoherence = visualStoryboard.enforceTopicVisualCoherence(rawDirty, rawDirty.topic, rawDirty.blocks[0].narration_excerpt);
  assert.ok(directCoherence.repairs.length >= 4, `direct coherence guard must repair all dirty items, got ${directCoherence.repairs.length}`);
  assert.equal(visualStoryboard.validatePreRenderStoryboard(rawDirty).ok, true, 'directly repaired storyboard passes pre-render validation');

  assert.equal(FORBIDDEN_OFFTOPIC_FOR_OCTOPUS.has(sb.hook_visual), false, 'dirty cosmos_space hook_visual must be replaced');
  assert.equal(sb.pre_render_check.ok, true, `repaired storyboard must pass pre_render_check: ${JSON.stringify(sb.pre_render_check)}`);

  for (const blk of sb.blocks) {
    assert.equal(visualStoryboard.BANNED_META_LABELS_RE.test(blk.text_layers.top_text || ''), false);
    assert.equal(visualStoryboard.BANNED_META_LABELS_RE.test(blk.text_layers.bottom_text || ''), false);
    for (const iv of (blk.instant_visuals || [])) {
      assert.equal(FORBIDDEN_OFFTOPIC_FOR_OCTOPUS.has(iv.visual_subject), false, `dirty subject "${iv.visual_subject}" must be replaced`);
      assert.equal(visualStoryboard.BANNED_META_LABELS_RE.test(iv.callout_text || ''), false, 'SENSORY/AUTONOMY meta label stripped');
      assert.equal(visualStoryboard.BANNED_META_LABELS_RE.test(iv.relation_label || ''), false, 'TRIGGER WORD stripped');
      if (iv.data && iv.data.sublabel) {
        assert.equal(visualStoryboard.BANNED_META_LABELS_RE.test(iv.data.sublabel), false, 'KEY WORD stripped');
      }
    }
  }
});

test('Rule 2: Typography forbids mid-word breaking (BLUEPRI / NT), strips meta labels, and dynamically scales long words', () => {
  const dataCardsSrc = fs.readFileSync(path.join(ROOT, 'remotion', 'DataVisualCards.jsx'), 'utf8');
  const storyboardSrc = fs.readFileSync(path.join(ROOT, 'remotion', 'StoryboardVideo.jsx'), 'utf8');
  const instantSceneSrc = fs.readFileSync(path.join(ROOT, 'remotion', 'InstantVisualScene.jsx'), 'utf8');

  // Zero break-word anywhere in DataVisualCards
  assert.equal(dataCardsSrc.includes("wordBreak: 'break-word'"), false, 'DataVisualCards must never use wordBreak: break-word');
  assert.ok(dataCardsSrc.includes("wordBreak: 'keep-all'"), 'DataVisualCards must enforce wordBreak: keep-all');
  assert.ok(dataCardsSrc.includes('export const fitWordFontPx'), 'DataVisualCards exports fitWordFontPx');
  assert.ok(dataCardsSrc.includes('export const sanitizeCanvasLabel'), 'DataVisualCards exports sanitizeCanvasLabel');

  // KineticHookTitle in InstantVisualScene uses fitWordFontPx + keep-all
  assert.ok(instantSceneSrc.includes('fitWordFontPx'), 'InstantVisualScene uses fitWordFontPx for kinetic hook words');
  assert.ok(instantSceneSrc.includes("wordBreak: 'keep-all'"), 'InstantVisualScene enforces keep-all on kinetic hook text');

  // StoryboardVideo subtitles forbid mid-word breaks
  assert.ok(storyboardSrc.includes("wordBreak: 'keep-all'"), 'StoryboardVideo subtitles enforce keep-all');
  assert.ok(storyboardSrc.includes("whiteSpace: 'nowrap'"), 'StoryboardVideo subtitle words stay unbroken on one line');

  // Check exact width math for "BLUEPRINT" in 770px box
  const fittedPx = visualStoryboard.estimateFittedFontPx('“BLUEPRINT”', 770, 148, 64);
  assert.ok(fittedPx >= 64 && fittedPx <= 148, `fitted font size ${fittedPx} within valid bounds`);
  assert.ok(fittedPx * '“BLUEPRINT”'.length * 0.62 <= 770 + 1, 'fitted “BLUEPRINT” must fit inside 770px without wrapping');

  // sanitizeMetaLabel strips TRIGGER WORD, KEY WORD, SENSORY, AUTONOMY
  assert.equal(visualStoryboard.sanitizeMetaLabel('TRIGGER WORD'), '');
  assert.equal(visualStoryboard.sanitizeMetaLabel('KEY WORD'), '');
  assert.equal(visualStoryboard.sanitizeMetaLabel('SENSORY / AUTONOMY'), '');
  assert.equal(visualStoryboard.sanitizeMetaLabel('THREE HEARTS'), 'THREE HEARTS');
});

test('Rule 3: Anti-Template retires beanie presenter & repeating 64x64 grid frame, and equips all channels with second-by-second prompts', async () => {
  const instantSceneSrc = fs.readFileSync(path.join(ROOT, 'remotion', 'InstantVisualScene.jsx'), 'utf8');
  const vecSrc = fs.readFileSync(path.join(ROOT, 'remotion', 'VectorIllustrations.jsx'), 'utf8');

  // Repeating 64x64 stageRichMesh grid is gone
  assert.equal(instantSceneSrc.includes('stageRichMesh'), false, 'hardcoded repeating 64x64 stageRichMesh grid must be removed');
  assert.ok(instantSceneSrc.includes("rawCharVariant === 'classic_beanie'"), 'beanie presenter is retired in live InstantVisualScene rendering');

  // VectorIllustrations includes all 6 concrete marine/biology SVG components and defaults to elderly_scientist
  for (const sym of ['OctopusCreatureSvg', 'ThreeHeartsSvg', 'GillsOceanSvg', 'TentacleNeuronsSvg', 'DnaEvolutionSvg', 'OceanDeepSvg']) {
    assert.ok(vecSrc.includes(`const ${sym} =`), `VectorIllustrations defines ${sym}`);
  }
  assert.ok(vecSrc.includes("variant = 'elderly_scientist'"), 'VectorIllustrations defaults character variant to elderly_scientist');

  // Remotion props map classic_beanie to elderly_scientist even on Therapy/Chaos host videos
  const therapySb = await visualStoryboard.generateVisualStoryboard({
    topic: 'How taking a quiet walk clears mental clutter',
    scenes: [
      { narration: 'A short quiet walk resets racing thoughts.' },
      { narration: 'Gentle rhythm lowers stress and sharpens focus.' }
    ],
    channel: 'therapy',
    lang: 'en'
  });
  const props = remotionRenderer.buildRemotionProps(therapySb, {
    channel: 'therapy',
    artDirection: { character_variant: 'classic_beanie' },
    visualVersion: 'v2'
  });
  assert.equal(props.characterVariant, 'elderly_scientist', 'buildRemotionProps must retire classic_beanie to elderly_scientist');
  assert.equal(props.noHostCharacter, false, 'Therapy reflection keeps mandatory elderly_scientist character');

  // Gemini Pass 1 & Pass 2 prompts across ALL channels use the exact cleaned rules (no off-topic, no meta-labels, literal subject, synchronized beats)
  for (const ch of ['epoch', 'therapy', 'chaos']) {
    const promptCtx = {
      topic: 'Test topic',
      channel: ch,
      totalDuration: 18,
      lang: 'en',
      narration: 'Test narration.',
      sceneLines: ['Test narration.'],
      visualStyle: 'v2_instant'
    };
    const p1 = visualStoryboard.buildBeatMapPrompt(promptCtx);
    assert.match(p1, /INDEPENDENCE & UNIQUENESS MANDATE:/, `${ch}: Pass 1 includes independence & uniqueness mandate`);
    assert.match(p1, /1\. LITERAL SCRIPT-DRIVEN SCENES:/, `${ch}: Pass 1 rule 1 matches`);
    assert.match(p1, /2\. NO OFF-TOPIC VISUALS:/, `${ch}: Pass 1 rule 2 matches`);
    assert.match(p1, /3\. NO META-LABELS & NO BROKEN WORDS:/, `${ch}: Pass 1 rule 3 matches`);
    assert.match(p1, /4\. VARIED PROGRESSION & SAFE MARGINS:/, `${ch}: Pass 1 rule 4 matches`);
    assert.match(p1, /Run \/ Variation ID:/, `${ch}: Pass 1 includes Run / Variation ID`);

    const p2 = visualStoryboard.buildBlockDetailPrompt(
      promptCtx,
      { style_name: 'Clean', bg_color: '#111111', accent_color: '#2DD4BF' },
      { index: 0, start_sec: 0, end_sec: 3, spoken_segment: 'Test sentence.', visual_goal: 'Show subject', layout_hint: 'split_vertical', card_type_hint: 'diagram_stage', transition_out: 'fade' },
      null
    );
    assert.match(p2, /INDEPENDENCE & STRICT RULES:/, `${ch}: Pass 2 uses independence & strict rules format`);
    assert.match(p2, /Run \/ Variation ID:/, `${ch}: Pass 2 includes Run / Variation ID`);
    assert.match(p2, /Depict ONLY what is literally spoken in "Test sentence\."/, `${ch}: Pass 2 literal spoken rule matches`);
    assert.match(p2, /TRIGGER WORD/, `${ch}: Pass 2 bans TRIGGER WORD meta labels`);
    assert.match(p2, /narrative_links \(including carry_from_prev, relation_label, character_interaction, rule_flex_choice\)/, `${ch}: Pass 2 specifies full JSON fields`);

    const artPrompt = artDirector.buildArtDirectorPrompt(
      'Test topic',
      [{ narration: 'Test narration.' }],
      ch,
      'en',
      {}
    );
    assert.match(artPrompt, /SIFIR ALAKASIZ GÖRSEL/i, `${ch}: Art Director prompt enforces zero off-topic visuals`);
    assert.match(artPrompt, /elderly_scientist/, `${ch}: Art Director prompt directs elderly_scientist character`);
  }
});
