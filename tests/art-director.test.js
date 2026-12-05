'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const artDirector = require('../art-director');
const remotionRenderer = require('../remotion-renderer');

test('pickPresetForTopic dynamically varies atmosphere across topics instead of locking to one light theme', () => {
  assert.equal(artDirector.pickPresetForTopic('Kalp atışın dinlediğin müziğin ritmine göre değişiyor', 'therapy'), 'deep_ocean_science');
  assert.equal(artDirector.pickPresetForTopic('Frekans illüzyonu ve beyin dikkat filtresi', 'therapy'), 'dark_neon');
  assert.equal(artDirector.pickPresetForTopic('3000 yıllık antik bal ve arı peteği', 'therapy'), 'warm_editorial');
  assert.equal(artDirector.pickPresetForTopic('Efsane vs Gerçek: Trafikte şerit değiştirme yanılgısı', 'chaos'), 'vibrant_pop');
  assert.equal(artDirector.pickPresetForTopic('Antik kentin kayıp gizemi ve tarih sırrı', 'epoch'), 'cinematic_noir');
  assert.equal(artDirector.pickPresetForTopic('Morning light gratitude and calm peace', 'therapy'), 'clean_studio_light');
});

test('ensureReadablePalette enforces strong WCAG text and highlight contrast on both dark and light themes', () => {
  for (const presetId of Object.keys(artDirector.THEME_PRESETS)) {
    const pal = artDirector.ensureReadablePalette(artDirector.THEME_PRESETS[presetId], presetId);
    assert.ok(artDirector.contrastRatio(pal.bg_primary, pal.text_primary) >= 7.0, `high text contrast for ${presetId}`);
    assert.ok(artDirector.contrastRatio(pal.highlight_bg, pal.highlight_text) >= 4.5, `high highlight contrast for ${presetId}`);
    assert.ok(artDirector.BG_TEXTURES.includes(pal.bg_texture));
  }

  // Even if Gemini returns a dark bg with invalid hex or wrong flag, readability stays guaranteed
  const guarded = artDirector.ensureReadablePalette({
    is_dark: false,
    bg_primary: '#090D1F',
    bg_secondary: '#141B38',
    accent_primary: 'not-a-hex',
    highlight_bg: '#1E293B'
  }, 'dark_neon');
  assert.equal(guarded.is_dark, true);
  assert.equal(guarded.text_primary, '#F8FAFC');
  assert.equal(guarded.highlight_text, '#FFFFFF');
});

test('directVisualArt runs separate Gemini art direction pass and falls back safely on error/quota', async () => {
  const storyboard = {
    topic: 'Kalp atışın dinlediğin müziğin ritmine göre değişiyor',
    channel: 'therapy',
    blocks: [
      { index: 0, duration_sec: 3, text_layers: { top_text: 'MÜZİK', body_text: 'Şarkının ritmi nabzını yönlendirir.' }, elements: [] },
      { index: 1, duration_sec: 3, text_layers: { top_text: 'KARŞILAŞTIRMA', body_text: 'Hızlı tempo vs yavaş melodi farkı.' }, elements: [] }
    ]
  };

  let called = 0;
  const geminiArt = await artDirector.directVisualArt({
    topic: storyboard.topic,
    storyboard,
    channel: 'therapy',
    lang: 'tr',
    apiKey: 'fake-key',
    askJson: async (_k, _p, schema) => {
      called++;
      assert.equal(schema, artDirector.ART_DIRECTION_SCHEMA);
      return {
        theme_preset: 'deep_ocean_science',
        atmosphere_rationale: 'Müzik ve biyolojik nabız akışı için derin okyanus neon bilimsel atmosfer.',
        palette: {
          is_dark: true,
          bg_primary: '#051526',
          bg_secondary: '#0D2F4F',
          bg_texture: 'tech_grid',
          accent_primary: '#22D3EE',
          accent_secondary: '#FB7185',
          highlight_bg: '#FDE047'
        },
        scenes: [
          {
            index: 0,
            stage_layout: 'immersive_hero',
            camera_motion: 'pulse_zoom',
            scene_accent: '#FB7185',
            scene_bg_tint: '#0D2F4F',
            hero_motif: 'heart_pulse',
            support_motif: 'sound_waves',
            callout_badge: 'BPM SENKRON'
          },
          {
            index: 1,
            stage_layout: 'split_showcase',
            camera_motion: 'parallax_depth',
            scene_accent: '#22D3EE',
            scene_bg_tint: '#082038',
            hero_motif: 'comparison_bars',
            support_motif: 'heart_pulse',
            callout_badge: 'HIZLI vs YAVAŞ'
          }
        ]
      };
    }
  });

  assert.equal(called, 1);
  assert.equal(geminiArt.source, 'gemini_art_director');
  assert.equal(geminiArt.theme_preset, 'deep_ocean_science');
  assert.equal(geminiArt.palette.is_dark, true);
  assert.equal(geminiArt.palette.bg_texture, 'tech_grid');
  assert.equal(geminiArt.scenes[0].stage_layout, 'immersive_hero');
  assert.equal(geminiArt.scenes[0].hero_motif, 'heart_pulse');
  assert.equal(geminiArt.scenes[1].stage_layout, 'split_showcase');

  // Quota error fallback must not crash
  const fbArt = await artDirector.directVisualArt({
    topic: storyboard.topic,
    storyboard,
    channel: 'therapy',
    apiKey: 'fake-key',
    askJson: async () => { throw new Error('429 RESOURCE_EXHAUSTED'); }
  });
  assert.equal(fbArt.source, 'local_art_director');
  assert.equal(fbArt.theme_preset, 'deep_ocean_science');
  assert.equal(fbArt.scenes.length, 2);

  // Projecting artDirection into Remotion props preserves palette, staging, and motifs cleanly
  const props = remotionRenderer.buildRemotionProps(storyboard, { artDirection: geminiArt });
  assert.equal(props.theme.is_dark, true);
  assert.equal(props.theme.bg_color, '#051526');
  assert.equal(props.theme.bg_texture, 'tech_grid');
  assert.equal(props.blocks[0].stage_layout, 'immersive_hero');
  assert.equal(props.blocks[0].camera_motion, 'pulse_zoom');
  assert.equal(props.blocks[0].callout_badge, 'BPM SENKRON');
  assert.equal(props.blocks[0].illustrations[0].motif, 'heart_pulse');
  assert.equal(props.blocks[1].stage_layout, 'split_showcase');
});

test('saveArtDirection persists JSON and pipeline routes wire dynamic art direction cleanly', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'va-art-dir-'));
  try {
    const art = artDirector.buildLocalArtDirection({ topic: 'Uzay ve gezegen yörüngeleri', channel: 'therapy' });
    const saved = artDirector.saveArtDirection(tmpDir, art);
    assert.ok(fs.existsSync(saved));
    const parsed = JSON.parse(fs.readFileSync(saved, 'utf8'));
    assert.equal(parsed.theme_preset, 'dark_neon');
    assert.equal(parsed.scenes[0].hero_motif, 'cosmos_space');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  const docRunSrc = fs.readFileSync(path.join(__dirname, '..', 'documentary-run.js'), 'utf8');
  assert.ok(docRunSrc.includes('artDirector.directVisualArt'), 'documentary-run calls separate art director pass');
  assert.ok(docRunSrc.includes('artDirection: builtArtDirection'), 'documentary-run passes art direction to Remotion');

  const serverSrc = fs.readFileSync(path.join(__dirname, '..', 'local-downloader.js'), 'utf8');
  assert.ok(serverSrc.includes("app.post('/api/art-direction'"), '/api/art-direction endpoint registered');
});
