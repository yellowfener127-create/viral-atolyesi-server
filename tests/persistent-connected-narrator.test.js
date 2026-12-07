'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const visualStoryboard = require('../visual-storyboard');
const artDirector = require('../art-director');
const remotionRenderer = require('../remotion-renderer');

test('Single-entry persistence prevents the same icon from popping in/out 3-5 times across a multi-scene video', async () => {
  // Deliberately repeat "brain" across all 4 scenes to verify single-entry global deduplication
  const sb = await visualStoryboard.generateVisualStoryboard({
    topic: 'Your brain burns 20 percent of your energy',
    scenes: [
      { narration: 'Your brain makes up just two percent of your body weight.' },
      { narration: 'Yet your brain burns twenty percent of your daily energy.' },
      { narration: 'Billions of brain neurons fire nonstop electrical signals.' },
      { narration: 'A short quiet pause lets your brain recharge clarity and calm.' }
    ],
    channel: 'therapy',
    lang: 'en',
    visualStyle: 'v2_instant'
  });

  const props = remotionRenderer.buildRemotionProps(sb, { visualVersion: 'v2' });
  const freshEntriesBySubject = new Map();

  for (const blk of props.blocks) {
    assert.ok(Array.isArray(blk.instantVisuals) && blk.instantVisuals.length >= 2);
    for (let i = 0; i < blk.instantVisuals.length; i++) {
      const cue = blk.instantVisuals[i];
      assert.equal(cue.persist_on_stage, true, 'visual cues stay persistent on stage');
      if (i > 0) {
        assert.equal(cue.connects_from_index, i - 1, 'subsequent concept links causally to previous on-stage node');
      }
      if (!cue.alreadyOnStage) {
        freshEntriesBySubject.set(cue.visual_subject, (freshEntriesBySubject.get(cue.visual_subject) || 0) + 1);
      }
    }
  }

  for (const [subj, count] of freshEntriesBySubject.entries()) {
    assert.ok(count <= 1, `Subject "${subj}" must enter at most once freshly across the video, got ${count}`);
  }
  assert.ok(freshEntriesBySubject.size >= 8, `Rich non-repeating visual variety across 4 scenes (got ${freshEntriesBySubject.size} unique subjects)`);
});

test('Character acts as the always-visible narrator guide connecting visuals in V2 without overlapping lower subtitles', async () => {
  const sb = await visualStoryboard.generateVisualStoryboard({
    topic: 'Brain energy and quiet rest',
    scenes: [
      { narration: 'Your brain burns twenty percent of your energy every day.' },
      { narration: 'A quiet pause with no screens helps it recharge.' }
    ],
    channel: 'therapy',
    lang: 'en',
    visualStyle: 'v2_instant'
  });

  const props = remotionRenderer.buildRemotionProps(sb, { visualVersion: 'v2' });
  for (const blk of props.blocks) {
    assert.ok(blk.character_guide, 'block carries character_guide metadata');
    assert.equal(blk.character_guide.role, 'narrator_guide');
    assert.equal(blk.character_guide.alwaysVisible, true);
  }

  const ivJsx = fs.readFileSync(path.join(ROOT, 'remotion', 'InstantVisualScene.jsx'), 'utf8');
  assert.ok(ivJsx.includes('PersistentCausalArrow'), 'connected persistent causal arrows rendered between nodes');
  assert.ok(ivJsx.includes('CharacterGuideSightline'), 'character guide sightline highlights narration focus');
  assert.ok(ivJsx.includes('motif="character"'), 'narrator character rendered live on V2 canvas');
  assert.ok(ivJsx.includes('persistentNodes'), 'multiple entered concepts stay persistent on canvas');
  assert.ok(ivJsx.includes('yMin: 1445') && ivJsx.includes('yMax: 1665'), 'lower safe subtitle zone strictly protected');
});

test('Gemini storyboard and art director grant holistic rule-flexing authority while preserving safe margins', async () => {
  assert.equal(artDirector.CREATIVE_DIRECTOR_PRINCIPLES.single_entry_persistence, true);
  assert.equal(artDirector.CREATIVE_DIRECTOR_PRINCIPLES.character_narrator_axis, true);
  assert.equal(artDirector.CREATIVE_DIRECTOR_PRINCIPLES.holistic_rule_flex_with_safe_bounds, true);

  const prompts = [];
  const sb = await visualStoryboard.generateVisualStoryboard({
    topic: 'Brain energy consumption',
    scenes: [{ narration: 'Your brain uses twenty percent of your body energy.' }],
    channel: 'therapy',
    lang: 'en',
    visualStyle: 'v2_instant',
    apiKey: 'fake-key',
    askJson: async (_k, prompt) => {
      prompts.push(prompt);
      if (prompt.includes('PASS 1')) {
        return {
          visual_theme: { style_name: 'holistic', bg_color: '#070B1A', card_color: '#111827', accent_color: '#38BDF8', text_color: '#F8FAFC' },
          creative_direction: {
            holistic_arc: 'Keep brain anchored while energy gauge and rest cues connect around it',
            persistent_entities: ['brain_signal', 'gauge_counter'],
            character_guide_role: 'Warm host pointing at each connected stage',
            rule_flex_notes: 'Broke rigid 3-second symmetry to hold brain node across scenes'
          },
          blocks: [{ index: 0, start_sec: 0, end_sec: 4.0, spoken_segment: 'Your brain uses twenty percent of your body energy.', visual_goal: 'Connect brain to energy meter' }]
        };
      }
      return {
        layout: { zone: 'center', card_type: 'diagram_stage', bg_color: '#070B1A', card_color: '#111827', accent_color: '#38BDF8' },
        elements: [{ kind: 'object', name: 'brain', position: 'upper_left', color: '#38BDF8', motion: { action: 'glow', direction: 'in' } }],
        instant_visuals: [
          { trigger_phrase: 'Your brain', visual_subject: 'brain_signal', container_style: 'free_floating', action: 'morph_burst', position: 'upper_left', persist_on_stage: true },
          { trigger_phrase: 'twenty percent', visual_subject: 'gauge_counter', container_style: 'subtle_halo', action: 'count_surge', position: 'upper_right', persist_on_stage: true, connects_from: 'brain_signal', relation_label: 'BURNS' }
        ],
        narrative_links: {
          carry_from_prev: '',
          relation_label: 'BURNS',
          character_interaction: 'Character points up to the brain then sweeps toward the 20% gauge',
          rule_flex_choice: 'Used asymmetric diagonal link instead of symmetric cards'
        },
        text_layers: { top_text: '', body_text: 'Brain burns 20%', bottom_text: '', spoken_line: 'Your brain uses twenty percent of your body energy.' },
        emphasis: { highlight_words: ['brain', 'twenty'], highlight_count: 2, style: 'pill_accent', highlight_color: '#FACC15' },
        typography: { font_family: 'Segoe UI', title_size: 36, body_size: 28, weight: 'bold', alignment: 'center', text_color: '#F8FAFC' },
        transition_out: { type: 'fade', duration_sec: 0.2 },
        director_note: 'Persistent brain links directly to energy gauge guided by narrator character.'
      };
    }
  });

  assert.ok(prompts.some((p) => p.includes('INDEPENDENCE & UNIQUENESS MANDATE') && p.includes('VARIED PROGRESSION & SAFE MARGINS')), 'Pass 1 includes independence mandate and varied progression');
  assert.ok(prompts.some((p) => p.includes('narrative_links (including carry_from_prev, relation_label, character_interaction, rule_flex_choice)')), 'Pass 2 requests full narrative_links fields');
  assert.ok(sb.creative_direction && sb.creative_direction.rule_flex_notes.includes('Broke rigid'), 'creative_direction preserved on storyboard');
  assert.equal(sb.blocks[0].instant_visuals[1].relation_label, 'BURNS');
  assert.ok(sb.blocks[0].narrative_links.character_interaction.includes('Character points'), 'narrative_links preserved on block');
});
