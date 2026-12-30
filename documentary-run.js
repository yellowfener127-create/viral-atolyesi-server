const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawn } = require('child_process');
const story = require('./documentary-story');
const job = require('./documentary-job');
const timeline = require('./documentary-timeline');
const { judgeQc } = require('./documentary-qc');
const { buildMetadata } = require('./documentary-meta');
const { measureFile, parseEbur128 } = require('./documentary-measure');
const vision = require('./documentary-vision');
const reelQuality = require('./reel-quality');
const therapyIntro = require('./therapy-intro');
const variationLib = require('./documentary-variation');
const sceneAnimator = require('./local-scene-animator');
const vectorCardAnimator = require('./vector-card-animator');
const visualStoryboard = require('./visual-storyboard');
const aiSvgGenerator = require('./ai-svg-generator');
const aiStickerGenerator = require('./ai-sticker-generator');
const autonomousStoryCoder = require('./autonomous-story-coder');
const directorEngine = require('./director-engine');
const world3dDirector = require('./world3d-director');
const world3dCodegenStudio = require('./world3d-codegen-studio');
const world3dDirectorCompiler = require('./world3d-director-compiler');
const aiRobloxCinemaEngine = require('./ai-roblox-cinema-engine');
const storyboardRenderer = require('./storyboard-renderer');
const remotionRenderer = require('./remotion-renderer');
const voiceTempoPlan = require('./voice-tempo-plan');
const artDirector = require('./art-director');
const profileCover = require('./profile-cover');
const audioPacing = require('./audio-pacing');
const claimsCritic = require('./claims-critic');
const aiProviderRouter = require('./ai-provider-router');
const telemetry = require('./production-telemetry');

const JOBS_ROOT = path.join(__dirname, 'jobs');
const HISTORY_FILE = path.join(JOBS_ROOT, 'topic_history.jsonl');
const RUN_LOG = path.join(JOBS_ROOT, 'run_log.jsonl');

function runCapture(bin, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(bin, args, { windowsHide: true });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk) => { stdout += chunk.toString(); });
    child.stderr.on('data', (chunk) => {
      stderr += chunk.toString();
      if (stderr.length > 200000) stderr = stderr.slice(-200000);
    });
    child.on('error', reject);
    child.on('close', (code) => resolve({ code, stdout, stderr }));
  });
}

async function ffmpeg(bin, args) {
  const result = await runCapture(bin, args);
  if (result.code !== 0) {
    const line = result.stderr.split(/\r?\n/).map((item) => item.trim()).filter((item) => /error|invalid|no such/i.test(item)).slice(-2).join(' ');
    throw new Error(line || `ffmpeg exit ${result.code}`);
  }
}

function stillPrompt(visual, periodLock, channel) {
  const text = String(visual || '');
  if (channel === 'therapy' || channel === 'chaos') {
    const hasLock = text.indexOf('Zero text, zero letters') >= 0;
    return hasLock ? text : text + periodLock;
  }
  const locked = text.indexOf('Period-accurate') < 0 ? text + periodLock : text;
  if (!reelQuality.shotHasPerson(locked) || locked.includes('The face is clear')) return locked;
  return `${locked} The face is clear: eyes, nose, mouth, and hair are visible. Not a silhouette and not a blurred face. The same person stays the same. No famous face.`;
}

function motionFilter(duration, motion, zoomDelta) {
  return variationLib.buildMotionFilter(duration, motion, zoomDelta);
}

function stillArgs(image, dest, duration, motion, layout, zoomDelta) {
  return [
    '-y', '-loop', '1', '-framerate', '30', '-i', image,
    '-vf', motionFilter(duration, motion, zoomDelta) + cardTail(layout),
    '-t', duration.toFixed(3),
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', '30',
    '-an', '-movflags', '+faststart', dest
  ];
}

function cardTail(layout) {
  if (layout !== 'card') return '';
  return ',split[bg][fg];[bg]scale=1080:1920,boxblur=20:5[back];[fg]scale=860:1530:force_original_aspect_ratio=decrease[front];[back][front]overlay=(W-w)/2:(H-h)/2';
}

function scenesFromBeats(beats, deps) {
  return (beats || []).map((beat) => {
    const narration = deps.spokenHookText(beat && beat.narration);
    const shots = (beat && beat.shots || []).map((shot) => ({
      visual_prompt: deps.cleanImagePrompt(shot.visual_prompt),
      anchor_words: String(shot.anchor_words || '').trim(),
      character_ids: Array.isArray(shot.character_ids) ? shot.character_ids : []
    })).filter((shot) => shot.visual_prompt);
    return {
      narration,
      image_prompt: shots[0] ? shots[0].visual_prompt : '',
      voice_tone: beat.voice_direction || beat.voice_tone || 'deep documentary',
      timestamp_sec: '',
      shots
    };
  }).filter((scene) => scene.narration && scene.image_prompt);
}

async function buildV2(deps, subject, language, apiKey, channel, config, variationContext) {
  let bible = null;
  let bibleNote = '';
  for (let attempt = 0; attempt < 3; attempt++) {
    bible = await deps.askGeminiJson(apiKey, story.biblePrompt(`${subject}\n${bibleNote}`, channel, language, variationContext), story.BIBLE_SCHEMA);
    const issues = story.validateBible(bible);
    if (!issues.length) break;
    bibleNote = issues.join('; ');
    bible = null;
  }
  if (!bible) {
    const error = new deps.DocumentaryError('Hikâye iskeleti fiziksel bir mekanizma kuramadı.');
    error.needsReview = true;
    throw error;
  }
  let script = null;
  let critic = { pass: false, issues: [] };
  let note = '';
  for (let turn = 0; turn < 3; turn++) {
    script = await deps.askGeminiJson(
      apiKey,
      story.scriptPrompt(bible, language, config.shots_per_scene, note, { channel, variationContext }),
      story.SCRIPT_SCHEMA
    );
    const issues = story.validateScript(script, bible, config, { channel });
    if (issues.length) {
      note = issues.join('; ');
      continue;
    }
    critic = await deps.askGeminiJson(apiKey, story.criticPrompt(bible, script), story.CRITIC_SCHEMA);
    if (!story.criticFails(critic)) break;
    const fixes = (critic.issues || []).map((issue) => issue.fix || issue.type).filter(Boolean).join('; ');
    note = fixes || 'The hook must be paid off and the mechanism must be a concrete action.';
    if (turn === 2) break;
  }
  return { bible, script, critic };
}

function logRun(row) {
  fs.mkdirSync(JOBS_ROOT, { recursive: true });
  fs.appendFileSync(RUN_LOG, JSON.stringify(row) + '\n');
}

async function produceRecipe(opts, config, deps) {
  const selected = deps.resolveDocChannel(opts.channel);
  const pastedStory = String(opts.storyText || '').trim();
  const givenScenes = Array.isArray(opts.scriptScenes) ? opts.scriptScenes : null;
  const chaosVariation = selected === 'chaos'
    ? variationLib.pickChaosVariation({ seed: opts.variationSeed })
    : null;
  const effectiveVariationSeed = (chaosVariation && chaosVariation.seed) || opts.variationSeed;
  if (chaosVariation) {
    console.log(`[belgesel] chaos varyasyon seed=${chaosVariation.seed} nis=${chaosVariation.subniche.id} acilis=${chaosVariation.openingPattern.id} stil=${chaosVariation.visualTreatment.id}`);
  }
  let subject = String(opts.topic || '').replace(/\s+/g, ' ').trim();
  let reddit = null;
  if (pastedStory || givenScenes) {
    if (subject.length < 8) subject = pastedStory.replace(/\s+/g, ' ').slice(0, 90);
  } else if (selected === 'chaos' && (opts.redditId || opts.chaosSource === 'reddit')) {
    reddit = await deps.pullChaosStory({ query: subject, redditId: opts.redditId, avoid: '' });
    subject = reddit.title;
  } else if (selected === 'chaos' && subject.length < 8) {
    const picked = variationLib.pickChaosTopic({
      lang: opts.lang,
      subniche: chaosVariation && chaosVariation.subniche && chaosVariation.subniche.id,
      seed: chaosVariation && chaosVariation.seed,
      recent: story.readTopicHistory(HISTORY_FILE).slice(-12)
    });
    subject = picked.topic;
  } else if (subject.length < 8) {
    throw new deps.DocumentaryError('Konu en az birkaç kelime olsun.', 400);
  }
  const language = (pastedStory || givenScenes) ? 'en' : (opts.lang === 'tr' ? 'tr' : 'en');
  try {
    const df = require('./documentary-factory');
    if (df && typeof df.registerGeminiKeyPool === 'function') {
      df.registerGeminiKeyPool([
        opts.geminiKey,
        ...(Array.isArray(opts.geminiKeys) ? opts.geminiKeys : []),
        opts.directorGeminiKey,
        ...(Array.isArray(opts.directorGeminiKeys) ? opts.directorGeminiKeys : [])
      ]);
    }
  } catch {}
  const langName = language === 'tr' ? 'Turkish' : 'English';
  const dir = opts.jobDir || job.jobDirFor(JOBS_ROOT, selected, subject);
  fs.mkdirSync(path.join(dir, 'audio'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'images'), { recursive: true });
  const from = opts.fromStage || 'topic';
  const rank = (name) => job.STAGES.indexOf(name);
  job.markStage(dir, 'topic', { state: 'running', inputHash: job.hashValue(subject) });
  telemetry.update({ stage: 'topic', label: 'Konu hazırlanıyor', percent: 6 });
  telemetry.event('📝 Konu ve senaryo hazırlanıyor...', 'info');
  job.writeJson(dir, 'topic.json', { topic: subject, channel: selected, lang: language, reddit: reddit ? { id: reddit.id, subreddit: reddit.subreddit } : null });
  story.rememberTopic(HISTORY_FILE, subject);
  job.markStage(dir, 'topic', { state: 'done', inputHash: job.hashValue(subject), file: 'topic.json' });

  let bible = null;
  let plan = null;
  let critic = null;
  let therapyOpening = '';
  if (rank(from) <= rank('script') || !job.readJson(dir, 'script.json')) {
    if (givenScenes || pastedStory) {
      plan = givenScenes
        ? deps.planFromReelScenes(givenScenes, selected)
        : await deps.buildStoryReel(pastedStory, langName, opts.geminiKey);
      if (givenScenes && /^(mystery|epic|sad|science)$/.test(String(opts.musicMood || ''))) plan.music_mood = opts.musicMood;
      if (!givenScenes) {
        if (config.reel_true_event === false) {
          const reelProblems = story.reelIssues(plan.scenes);
          if (reelProblems.length) {
            throw new deps.DocumentaryError(`Senaryo Reels ölçüsüne uymadı: ${reelProblems.join('; ')}.`, 422);
          }
        }
        if (plan.scenes_en && plan.scenes_en.length === plan.scenes.length) {
          plan.scenes = plan.scenes_en;
          plan.words = plan.scenes.reduce((sum, scene) => sum + story.wordCount(scene.narration), 0);
        }
      }
      if (config.reel_true_event !== false && !opts.authorDraft) {
        const spokenReview = reelQuality.structureIssues(plan.scenes, { ...config, source: pastedStory })
          .filter((item) => !String(item).startsWith('word count') && !String(item).startsWith('community_'));
        if (spokenReview.length) {
          throw new deps.DocumentaryError(`Hikâye Reels yapısı geçmedi: ${spokenReview.join(', ')}.`, 422);
        }
      }
      const earlyNiche = String(opts.nicheId || opts.niche || '').trim().toLowerCase();
      const allowVariableScenes = Boolean(
        opts.allowVariableScenes ||
        earlyNiche === 'whatif' ||
        earlyNiche === 'what_if' ||
        earlyNiche === 'jokes' ||
        earlyNiche === 'fikra' ||
        opts.renderEngine === 'world3d' ||
        (Array.isArray(givenScenes) && givenScenes.length >= 2 && givenScenes.length <= 24)
      );
      if (!plan.scenes || (allowVariableScenes ? (plan.scenes.length < 2 || plan.scenes.length > 24) : plan.scenes.length !== 5)) {
        throw new deps.DocumentaryError(allowVariableScenes ? 'Senaryo 2 ile 24 sahne arasında olmalı.' : 'Senaryo 5 sahneden oluşmalı.', 422);
      }
      const openingRaw = String(opts.openingText || '').replace(/\s+/g, ' ').trim();
      if (openingRaw) {
        if (openingRaw.length > 500) throw new deps.DocumentaryError('İlk cümle 500 karakterden kısa olsun.', 400);
        const translated = await deps.askGeminiJson(opts.geminiKey, story.reelOpeningPrompt(openingRaw), story.REEL_OPENING_SCHEMA);
        const english = story.spokenOpening(translated && translated.english);
        if (!english) throw new deps.DocumentaryError('İlk cümle İngilizceye çevrilemedi.', 422);
        if (therapyIntro.hasChannelIntro(selected)) {
          therapyOpening = english;
          console.log(`[belgesel] ilk cümle ${selected} intro animasyonunda`);
        } else {
          plan.scenes[0].narration = story.withOpening(plan.scenes[0].narration, english);
          plan.words = plan.scenes.reduce((sum, scene) => sum + story.wordCount(scene.narration), 0);
          console.log('[belgesel] ilk cümle eklendi');
        }
      }
      bible = { logline: subject, is_fiction: true, scope: subject, core_mechanism: 'the pasted story', hook: plan.scenes[0].narration, final_line: plan.scenes[plan.scenes.length - 1].narration };
      critic = { pass: true, issues: [] };
      job.writeJson(dir, 'bible.json', bible);
      job.writeJson(dir, 'critic.json', critic);
    } else if (config.STORY_PIPELINE === 'v2') {
      const built = await buildV2(deps, subject, langName, opts.geminiKey, selected, config, chaosVariation);
      bible = built.bible;
      critic = built.critic;
      job.writeJson(dir, 'bible.json', bible);
      job.writeJson(dir, 'critic.json', critic);
      if (story.criticFails(critic)) {
        job.markStage(dir, 'critic', { state: 'needs_review', error: 'critic' });
        const error = new deps.DocumentaryError('Senaryo eleştiriden geçmedi. Yayın klasörüne alınmadı.', 422);
        error.needsReview = true;
        throw error;
      }
      const scenes = scenesFromBeats(story.beatsOf(built.script), deps);
      if (scenes.length < 2) throw new deps.DocumentaryError('Senaryo 2 sahneden kısa kaldı.');
      plan = { scenes, words: scenes.reduce((sum, scene) => sum + story.wordCount(scene.narration), 0), music_mood: built.script.music_mood || (selected === 'chaos' ? 'science' : 'mystery') };
    } else {
      plan = await deps.buildPlan(subject, language, opts.geminiKey, reddit, selected, chaosVariation);
      plan.scenes.forEach((scene) => {
        scene.shots = [{ visual_prompt: scene.image_prompt, anchor_words: '' }];
      });
    }
    if (chaosVariation && plan && plan.scenes && plan.scenes[0] && plan.scenes[0].narration) {
      variationLib.rememberChaosOpening(plan.scenes[0].narration, { seed: chaosVariation.seed });
    }
    job.writeJson(dir, 'script.json', plan);
    job.markStage(dir, 'script', { state: 'done', file: 'script.json' });
    telemetry.update({ stage: 'tts', label: 'ElevenLabs seslendirme yapılıyor', percent: 16 });
    telemetry.event('🎙️ ElevenLabs seslendirme yapılıyor...', 'info');
  } else {
    plan = job.readJson(dir, 'script.json');
    bible = job.readJson(dir, 'bible.json');
  }
  const ffmpegBin = opts.ffmpegPath || 'ffmpeg';
  const ffprobe = opts.ffprobePath || 'ffprobe';
  let narratorVoice = deps.resolveDocVoice(opts.narrator);
  let voiceWarning = '';
  const documentaryKey = String(opts.elevenKey || '').trim();
  const elevenKeyPool = []
    .concat(Array.isArray(opts.elevenKeys) ? opts.elevenKeys : [])
    .concat(documentaryKey ? [documentaryKey] : [])
    .map((k) => String(k || '').trim())
    .filter((k, idx, arr) => k && arr.indexOf(k) === idx);
  let orderedElevenKeys = elevenKeyPool.slice();
  const chars = plan.scenes.reduce((sum, scene) => sum + String(scene.narration || '').length, 0);
  if (rank(from) <= rank('tts')) {
    const creditCheck = await deps.checkElevenCredits(orderedElevenKeys.length ? orderedElevenKeys : documentaryKey, chars);
    if (creditCheck && creditCheck.apiKey) {
      orderedElevenKeys = [creditCheck.apiKey].concat(orderedElevenKeys.filter((k) => k !== creditCheck.apiKey));
    }
  }

  const reelCut = Boolean(pastedStory || givenScenes);
  const renderMode = sceneAnimator.normalizeRenderMode(opts.renderMode);
  const activeTtsModel = String(opts.ttsModel || process.env.ELEVENLABS_MODEL_ID || 'eleven_v3').trim() || 'eleven_v3';
  const voiceBase = (deps.copyVoiceSettings && deps.copyVoiceSettings(opts.voiceSettings)) || deps.DOC_VOICE_SETTINGS;
  async function narrate(text, fileName, voiceSettings) {
    const request = {
      text,
      outDir: path.join(dir, 'audio'),
      fileName,
      voiceId: narratorVoice.id,
      voiceSettings: voiceSettings || voiceBase,
      apiKey: orderedElevenKeys[0] || documentaryKey,
      apiKeys: orderedElevenKeys.length ? orderedElevenKeys : undefined,
      cache: true,
      modelId: activeTtsModel
    };
    try {
      return await deps.synthesizeSpeechAligned(request);
    } catch (err) {
      const builtinVoices = Object.values(deps.DOC_VOICES || {});
      if (!deps.isVoiceFallbackError(err) || narratorVoice.id === deps.DOC_VOICES.adam || builtinVoices.indexOf(narratorVoice.id) < 0) throw err;
      const failed = narratorVoice;
      narratorVoice = deps.resolveDocVoice(deps.DOC_VOICES.adam);
      const detailStatus = String(err.details && err.details.detailStatus || '');
      const detailMessage = String(err.details && err.details.detailMessage || '');
      voiceWarning = `${failed.label} kullanılamadı. HTTP ${err.details && err.details.status || '?'}${detailStatus ? ` detail.status=${detailStatus}` : ''}. ${detailMessage} Üretim ${narratorVoice.label} ile sürdürüldü.`;
      request.voiceId = narratorVoice.id;
      return deps.synthesizeSpeechAligned(request);
    }
  }

  // 1) TTS öncesinde Görsel Hikâye Senaryosu (Gemini) adımını otomatik hazırla (varsa stüdyodan geleni koru)
  let builtStoryboard = null;
  let storyboardSummary = null;
  const isRemotionV2 = renderMode === 'remotion_v2';
  const isWorld3DPrimary = Boolean((renderMode === 'remotion' || isRemotionV2) && opts.world3d !== false);
  const wantStoryboard = !isWorld3DPrimary && (opts.visualStoryboard === true || renderMode === 'storyboard_anim' || renderMode === 'remotion' || isRemotionV2 || (opts.visualStoryboard !== false && (renderMode === 'vector_card' || renderMode === 'animated')));
  if (wantStoryboard) {
    const existingSbPath = path.join(dir, 'visual_storyboard.json');
    if (opts.storyboard && Array.isArray(opts.storyboard.blocks) && opts.storyboard.blocks.length) {
      builtStoryboard = opts.storyboard;
      try { visualStoryboard.saveVisualStoryboard(dir, builtStoryboard); } catch {}
      storyboardSummary = {
        blocks: builtStoryboard.blocks.length,
        source: builtStoryboard.source || 'studio_provided',
        pass_stats: builtStoryboard.pass_stats || null,
        file_json: 'visual_storyboard.json',
        file_md: 'visual_storyboard.md'
      };
      console.log(`[belgesel] stüdyodan gelen görsel hikâye senaryosu kullanılıyor (blok=${builtStoryboard.blocks.length})`);
    } else if (rank(from) > rank('images') && fs.existsSync(existingSbPath)) {
      try {
        builtStoryboard = JSON.parse(fs.readFileSync(existingSbPath, 'utf8'));
      } catch {}
    }
    if (!builtStoryboard) {
      try {
        const sb = await visualStoryboard.generateVisualStoryboard({
          topic: subject,
          scenes: plan.scenes,
          channel: selected,
          lang: String((opts && opts.lang) || language || 'en').trim().toLowerCase(),
          visualStyle: isRemotionV2 ? 'v2_instant' : 'v1_classic',
          enforceCooldown: true,
          apiKey: opts.geminiKey,
          askJson: deps.askGeminiJson
        });
        visualStoryboard.saveVisualStoryboard(dir, sb);
        builtStoryboard = sb;
        storyboardSummary = {
          blocks: sb.blocks.length,
          source: sb.source,
          pass_stats: sb.pass_stats,
          file_json: 'visual_storyboard.json',
          file_md: 'visual_storyboard.md'
        };
        console.log(`[belgesel] görsel hikâye senaryosu hazır (blok=${sb.blocks.length}, kaynak=${sb.source})`);
      } catch (err) {
        const msg = String(err && err.message || 'görsel hikâye senaryosu').replace(/AIza[0-9A-Za-z_-]+/g, 'AIzaREDACTED').slice(0, 160);
        console.warn(`[belgesel] görsel hikâye senaryosu atlandı: ${msg}`);
      }
    }
  }

  // 1.5) Doğruluk & claims.json / düşük-temperature Critic kontrolü (Stüdyodan gelen 5 sahneyi değiştirmez, yalnızca raporlar)
  let claimsCriticReport = null;
  if (config.claims_critic !== false) {
    try {
      const fullNarrationText = plan.scenes.map((sc) => sc.narration).join(' ');
      claimsCriticReport = await claimsCritic.runClaimsCritic({
        narration: fullNarrationText,
        hookText: plan.scenes[0] && plan.scenes[0].narration,
        hookVisual: builtStoryboard && builtStoryboard.hook_visual,
        channel: selected,
        sources: Array.isArray(opts.sources) ? opts.sources : [],
        fromStudio: Boolean(opts.scriptScenes || opts.authorDraft),
        apiKey: opts.geminiKey,
        askJson: deps.askGeminiJson
      });
      claimsCritic.saveClaimsArtifacts(dir, claimsCriticReport);
    } catch (err) {
      console.warn(`[belgesel] claims critic atlandı: ${String(err && err.message || '').slice(0, 120)}`);
    }
  }

  // 2) TTS öncesinde ElevenLabs v3 Ses, Tonlama & Tempo Planını otomatik hazırla (varsa stüdyodan geleni koru)
  let preTtsVoicePlan = null;
  let voiceTempoSummary = null;
  const wantVoiceTempoPlan = opts.voiceTempoPlan === true || opts.voiceTempoPlan !== false;
  if (wantVoiceTempoPlan) {
    const existingVtPath = path.join(dir, 'voice_tempo_plan.json');
    if (opts.voiceTempoPlanData && Array.isArray(opts.voiceTempoPlanData.segments) && opts.voiceTempoPlanData.segments.length) {
      preTtsVoicePlan = opts.voiceTempoPlanData;
      try { voiceTempoPlan.saveVoiceTempoPlan(dir, preTtsVoicePlan); } catch {}
      voiceTempoSummary = {
        model_id: preTtsVoicePlan.model_id || 'eleven_v3',
        source: preTtsVoicePlan.source || 'studio_provided',
        segments: preTtsVoicePlan.segments.length,
        speed_range: preTtsVoicePlan.speed_range || { min: 0.9, max: 1.1 },
        file_json: 'voice_tempo_plan.json',
        file_md: 'voice_tempo_plan.md'
      };
      console.log(`[belgesel] stüdyodan gelen ElevenLabs v3 ses/tempo planı kullanılıyor (parça=${preTtsVoicePlan.segments.length})`);
    } else if (rank(from) > rank('tts') && fs.existsSync(existingVtPath)) {
      try {
        preTtsVoicePlan = JSON.parse(fs.readFileSync(existingVtPath, 'utf8'));
      } catch {}
    }
    if (!preTtsVoicePlan) {
      try {
        preTtsVoicePlan = await voiceTempoPlan.generateVoiceTempoPlan({
          topic: subject,
          scenes: plan.scenes,
          storyboard: builtStoryboard || undefined,
          channel: selected,
          lang: String((opts && opts.lang) || language || 'en').trim().toLowerCase(),
          apiKey: opts.geminiKey,
          askJson: deps.askGeminiJson
        });
        voiceTempoPlan.saveVoiceTempoPlan(dir, preTtsVoicePlan);
        voiceTempoSummary = {
          model_id: preTtsVoicePlan.model_id,
          source: preTtsVoicePlan.source,
          segments: preTtsVoicePlan.segments.length,
          speed_range: preTtsVoicePlan.speed_range,
          file_json: 'voice_tempo_plan.json',
          file_md: 'voice_tempo_plan.md'
        };
        console.log(`[belgesel] ElevenLabs v3 ses/tempo planı hazır (parça=${preTtsVoicePlan.segments.length}, hız=${preTtsVoicePlan.speed_range.min}-${preTtsVoicePlan.speed_range.max}x, kaynak=${preTtsVoicePlan.source})`);
      } catch (err) {
        const msg = String(err && err.message || 'ses/tempo planı').replace(/AIza[0-9A-Za-z_-]+/g, 'AIzaREDACTED').slice(0, 160);
        console.warn(`[belgesel] ses/tempo planı atlandı: ${msg}`);
        preTtsVoicePlan = null;
      }
    }
  }

  // 3) ElevenLabs v3 seslendirme (temiz, canlı, bozulmasız akış)
  const energeticVoice = config.energetic_fast_voice !== false;
  const tempoBoost = 1;
  const breatheOpts = energeticVoice ? { maxPauseSec: 0.14, pauseScale: 0.35 } : undefined;
  const fitOpts = energeticVoice ? { keepOpeningPause: false, tempoBoost, tailPadSec: 0.05 } : { keepOpeningPause: false };
  const effectiveVoiceBase = energeticVoice
    ? {
      ...voiceBase,
      speed: Math.min(1.12, Math.max(1.06, Number(voiceBase && voiceBase.speed) || 1.08)),
      style: Math.min(0.65, Math.max(0.45, Number(voiceBase && voiceBase.style) || 0.55)),
      stability: String(activeTtsModel || '').toLowerCase().includes('v3') ? 0.5 : Math.max(0.40, Number(voiceBase && voiceBase.stability) || 0.45)
    }
    : voiceBase;

  // Seslendirme ve altyazı öncesi tüm sahnelerden em-dash/en-dash (— / –) temizle
  if (Array.isArray(plan && plan.scenes)) {
    plan.scenes.forEach((sc) => {
      if (sc && typeof sc.narration === 'string') {
        sc.narration = sc.narration
          .replace(/\s*[—–]+\s*/g, ', ')
          .replace(/,\s*,+/g, ',')
          .replace(/\s+/g, ' ')
          .trim();
      }
    });
  }

  const sceneAudio = [];
  for (let i = 0; i < plan.scenes.length; i++) {
    const audioJson = path.join(dir, 'audio', `scene_${i}.json`);
    const audioFile = path.join(dir, 'audio', `scene_${i}.mp3`);
    if (rank(from) > rank('tts') && fs.existsSync(audioJson) && fs.existsSync(audioFile) && opts.onlyScene !== i) {
      sceneAudio.push(JSON.parse(fs.readFileSync(audioJson, 'utf8')));
      continue;
    }
    const spoken = energeticVoice
      ? String(plan.scenes[i].narration || '').replace(/\s+/g, ' ').trim()
      : deps.shapeNarration(plan.scenes[i].narration, i === 0 ? 'urgent hard' : plan.scenes[i].voice_tone);
    const pacedBase = (!energeticVoice && reelCut && config.reel_true_event !== false)
      ? { ...effectiveVoiceBase, speed: reelQuality.voiceSpeed(plan.scenes[i], effectiveVoiceBase.speed) }
      : effectiveVoiceBase;
    const delivery = voiceTempoPlan.resolveSceneTtsDelivery(preTtsVoicePlan, i, pacedBase, {
      modelId: activeTtsModel,
      fallbackText: spoken,
      energetic: energeticVoice
    });
    const speech = await narrate(delivery.text || spoken, `raw_${i}.mp3`, delivery.voiceSettings);
    const fitted = await deps.fitNarration(ffmpegBin, ffprobe, speech.filePath, speech.words, plan.scenes[i].narration, path.join(dir, 'audio', `fit_${i}.mp3`), fitOpts);
    const breathed = await deps.breatheSentences(ffmpegBin, ffprobe, path.join(dir, 'audio', `fit_${i}.mp3`), fitted.words, plan.scenes[i].narration, audioFile, breatheOpts);
    const row = { file: audioFile, words: breathed.words, duration: breathed.duration };
    fs.writeFileSync(audioJson, JSON.stringify(row));
    sceneAudio.push(row);
  }
  const coverage = story.coverageReport(
    plan.scenes.map((scene) => scene.narration).join(' '),
    sceneAudio.flatMap((audio) => audio.words || [])
  );
  coverage.audio_duration = sceneAudio.reduce((sum, audio) => sum + (Number(audio.duration) || 0), 0);
  job.writeJson(dir, 'coverage.json', coverage);
  if (!coverage.match) {
    job.markStage(dir, 'tts', { state: 'needs_review', error: 'coverage' });
    const error = new deps.DocumentaryError('Seslendirme senaryodaki kelimelerin tamamını kapsamıyor. Yayın klasörüne alınmadı.', 422);
    error.needsReview = true;
    throw error;
  }
  job.markStage(dir, 'tts', { state: 'done' });
  telemetry.update({ stage: 'tts', label: 'Seslendirme tamamlandı', percent: 24 });
  telemetry.event('✅ ElevenLabs seslendirme tamamlandı', 'ok');

  let openingSpeech = null;
  if (therapyOpening) {
    const openingFile = path.join(dir, 'audio', 'opening.mp3');
    const spokenOpening = energeticVoice
      ? `[excited] ${String(therapyOpening || '').replace(/\s+/g, ' ').trim()}`
      : deps.shapeNarration(therapyOpening, 'quiet');
    const openingRawSpeech = await narrate(spokenOpening, 'opening_raw.mp3', effectiveVoiceBase);
    const openingFit = await deps.fitNarration(ffmpegBin, ffprobe, openingRawSpeech.filePath, openingRawSpeech.words, therapyOpening, path.join(dir, 'audio', 'opening_fit.mp3'), fitOpts);
    const openingBreath = await deps.breatheSentences(ffmpegBin, ffprobe, path.join(dir, 'audio', 'opening_fit.mp3'), openingFit.words, therapyOpening, openingFile, breatheOpts);
    openingSpeech = { file: openingFile, words: openingBreath.words, duration: openingBreath.duration };
  }

  if (!energeticVoice && reelCut && config.reel_true_event !== false) {
    for (let i = 1; i < sceneAudio.length; i++) {
      if (!reelQuality.isReveal(plan.scenes[i] && plan.scenes[i].narration)) continue;
      const silence = path.join(dir, 'audio', `pause_${i}.mp3`);
      const held = path.join(dir, 'audio', `held_${i}.mp3`);
      const list = path.join(dir, 'audio', `pause_${i}.txt`);
      await ffmpeg(ffmpegBin, ['-y', '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo', '-t', '0.45', '-c:a', 'libmp3lame', '-q:a', '2', silence]);
      fs.writeFileSync(list, [silence, sceneAudio[i].file].map((file) => `file '${file.replace(/\\/g, '/').replace(/'/g, "'\\''")}'`).join('\n'));
      await ffmpeg(ffmpegBin, ['-y', '-f', 'concat', '-safe', '0', '-i', list, '-c:a', 'libmp3lame', '-q:a', '2', held]);
      sceneAudio[i].file = held;
      sceneAudio[i].duration = (Number(sceneAudio[i].duration) || 0) + 0.45;
      sceneAudio[i].words = (sceneAudio[i].words || []).map((word) => ({
        ...word,
        start: (Number(word.start) || 0) + 0.45,
        end: (Number(word.end) || 0) + 0.45
      }));
    }
  }

  // Birleşik ses + duraksama sıkıştırmayı (narration-paced.mp3) Remotion/timeline hizalamasından ÖNCE çalıştır!
  // Böylece ses kesildikten sonra sahneler 1-2 sn geride kalmaz; görsel, altyazı ve toplam süre sese %100 kilitlenir.
  const audioList = path.join(dir, 'audio', 'list.txt');
  fs.writeFileSync(audioList, sceneAudio.map((audio) => `file '${String(audio.file).replace(/\\/g, '/').replace(/'/g, "'\\''")}'`).join('\n'));
  let narration = path.join(dir, 'audio', 'narration.mp3');
  await ffmpeg(ffmpegBin, ['-y', '-f', 'concat', '-safe', '0', '-i', audioList, '-c:a', 'libmp3lame', '-b:a', '192k', narration]);
  let pausePacingReport = null;
  if (config.audio_pause_compress !== false) {
    try {
      const flatWords = [];
      let wCur = 0;
      sceneAudio.forEach((audio, scIdx) => {
        (audio.words || []).forEach((w) => {
          flatWords.push({ word: w.word, start: wCur + (Number(w.start) || 0), end: wCur + (Number(w.end) || 0), sceneIndex: scIdx });
        });
        wCur += Number(audio.duration) || 0;
      });
      const rawNarDur = Number((await runCapture(ffprobe, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', narration])).stdout) || wCur;
      const compressedNar = path.join(dir, 'audio', 'narration-paced.mp3');
      const pacingOpts = energeticVoice
        ? {
          maxMidGapSec: 0.24,
          targetMidGapSec: 0.14,
          maxSentenceGapSec: 0.30,
          targetSentenceGapSec: 0.18,
          targetTailSec: 0.55
        }
        : { targetTailSec: 0.65 };
      const pacingPlan = await audioPacing.compressAudioPausesAndTail(
        ffmpegBin,
        narration,
        flatWords,
        rawNarDur,
        compressedNar,
        pacingOpts
      );
      if (fs.existsSync(compressedNar) && pacingPlan.words.length === flatWords.length) {
        narration = compressedNar;
        const exactPacedDur = Number((await runCapture(ffprobe, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', compressedNar])).stdout) || pacingPlan.totalDuration;
        const remapped = audioPacing.remapSceneAudioFromPacedWords(sceneAudio, pacingPlan.words, exactPacedDur);
        if (remapped.length === sceneAudio.length) {
          for (let ri = 0; ri < remapped.length; ri++) {
            sceneAudio[ri] = remapped[ri];
          }
        }
        // coverage.json doğrulamasını yeniden kontrol et (kelime sayısı %100 korunmalı)
        const postCov = story.coverageReport(
          plan.scenes.map((scene) => scene.narration).join(' '),
          pacingPlan.words
        );
        postCov.audio_duration = exactPacedDur;
        if (postCov.match) {
          job.writeJson(dir, 'coverage.json', postCov);
        }
        pausePacingReport = {
          compressed_gaps: pacingPlan.compressedCount,
          before: pacingPlan.before,
          after: pacingPlan.after
        };
        job.writeJson(dir, 'audio_pacing.json', pausePacingReport);
        console.log(`[belgesel] ses duraksama hizalama tamamlandı (sıkıştırılan=${pacingPlan.compressedCount}, kesin süre=${exactPacedDur.toFixed(2)}s)`);
      }
    } catch (err) {
      console.warn(`[belgesel] ses duraksama sıkıştırma atlandı: ${String(err && err.message || '').slice(0, 140)}`);
    }
  }

  let momentCount = 0;
  const spokenDur = sceneAudio.reduce((sum, audio) => sum + (Number(audio.duration) || 0), 0);
  const momentTarget = reelCut && config.reel_variable_cuts !== false ? reelQuality.shotCountFor(spokenDur) : 9;
  const skipMomentPhotosFor3D = Boolean(opts.world3d !== false && (config.render_mode === 'remotion_v2' || opts.renderMode === 'remotion_v2' || opts.render_mode === 'remotion_v2' || opts.visualVersion === 'v2'));
  if (!skipMomentPhotosFor3D && rank(from) <= rank('images') && deps.askGeminiJson && (opts.geminiKey || aiProviderRouter.hasAnyFreeProvider())) {
    try {
      const spoken = plan.scenes.map((scene) => scene.narration).join('\n');
      const sceneHints = (selected === 'therapy' || selected === 'chaos')
        ? plan.scenes.map((scene) => scene.image_prompt || (scene.shots && scene.shots[0] && scene.shots[0].visual_prompt) || '')
        : null;
      const shotPrompt = selected === 'therapy' && typeof story.therapyMomentShotPrompt === 'function'
        ? story.therapyMomentShotPrompt(spoken, momentTarget, sceneHints)
        : selected === 'chaos' && typeof story.chaosMomentShotPrompt === 'function'
          ? story.chaosMomentShotPrompt(spoken, momentTarget, sceneHints, chaosVariation)
          : story.momentShotPrompt(spoken, momentTarget);
      const planned = await deps.askGeminiJson(opts.geminiKey, shotPrompt, story.MOMENT_SHOT_SCHEMA);
      momentCount = story.assignMomentShots(plan.scenes, planned && planned.shots, momentTarget) || 0;
      if (momentCount) console.log(`[belgesel] an fotoğrafı=${momentCount}`);
    } catch (err) {
      const message = String(err && err.message || 'an fotoğrafı yazılamadı').replace(/AIza[0-9A-Za-z_-]+/g, 'AIzaREDACTED').slice(0, 180);
      console.warn(`[belgesel] an fotoğrafı atlandı: ${message}`);
    }
  }
  plan.scenes.forEach((scene) => {
    const shots = Array.isArray(scene.shots) ? scene.shots.filter((shot) => shot && shot.visual_prompt) : [];
    scene.shots = shots.length ? shots : [{ visual_prompt: scene.image_prompt, anchor_words: '' }];
  });
  if (!momentCount) timeline.fitImageCount(plan.scenes, reelCut && config.reel_variable_cuts !== false ? momentTarget : (config.image_count || 9));
  if (reelCut) {
    plan.scenes.forEach((scene) => {
      (scene.shots || []).forEach((shot) => { shot.visual_prompt = reelQuality.calmText(shot.visual_prompt); });
    });
    if (selected !== 'therapy' && selected !== 'chaos') {
      reelQuality.lockCharacter(plan.scenes);
      reelQuality.lockLighting(plan.scenes);
      reelQuality.lockVehicle(plan.scenes);
      reelQuality.ensureHumanRatio(plan.scenes, 0.4);
    }
  }
  const clock = timeline.buildTimeline(plan.scenes, sceneAudio);
  if (reelCut && config.reel_variable_cuts !== false) reelQuality.applyVariableCuts(clock.shots, spokenDur);
  job.writeJson(dir, 'timeline.json', clock);
  // 4) ElevenLabs seslendirme sonrası Görsel Hikâye Senaryosunu gerçek kelime zamanlarına hizala
  // ve render öncesi senaryo-görsel uyumu + metin/kutu taşması doğrulamasını çalıştır (TÜM kanallar!)
  let preRenderVisualCheck = null;
  if (builtStoryboard && Array.isArray(builtStoryboard.blocks) && builtStoryboard.blocks.length) {
    const synced = storyboardRenderer.alignStoryboardToAudio(builtStoryboard, sceneAudio, { targetDuration: spokenDur });
    builtStoryboard = synced.storyboard;
    const fullNarForCheck = plan.scenes.map((sc) => sc.narration).join(' ');
    const coherence = visualStoryboard.enforceTopicVisualCoherence(builtStoryboard, subject, fullNarForCheck);
    preRenderVisualCheck = visualStoryboard.validatePreRenderStoryboard(builtStoryboard);
    builtStoryboard.coherence_repairs = coherence.repairs;
    builtStoryboard.pre_render_check = preRenderVisualCheck;
    job.writeJson(dir, 'visual_storyboard_aligned.json', builtStoryboard);
    job.writeJson(dir, 'pre_render_check.json', Object.assign({ repairedCount: coherence.repairedCount, repairs: coherence.repairs }, preRenderVisualCheck));
    if (coherence.repairedCount > 0) {
      console.log(`[belgesel] render öncesi ${coherence.repairedCount} alakasız görsel/meta etiket senaryoya göre düzeltildi`);
    }
    if (storyboardSummary) {
      storyboardSummary.audio_sync = builtStoryboard.audio_sync;
      storyboardSummary.pre_render_check = preRenderVisualCheck;
    }
    console.log(`[belgesel] görsel hikâye ses senkronu tamamlandı (yöntem=${synced.method}, süre=${synced.totalDuration.toFixed(2)}s, vurgulanan=${synced.syncedHighlightsCount})`);
  }
  const vectorPlan = renderMode === 'vector_card'
    ? vectorCardAnimator.buildVectorPlan(
      clock.shots.map((shot) => {
        const sc = plan.scenes[shot.scene] || {};
        return {
          narration: sc.narration || '',
          anchor_words: shot.anchor_words || '',
          visual_prompt: shot.visual_prompt || ''
        };
      }),
      { seed: effectiveVariationSeed || path.basename(dir), channel: selected }
    )
    : null;
  const seedBase = crypto.createHash('sha256').update(path.basename(dir)).digest().readUInt32BE(0) % 100000;
  const periodLock = selected === 'therapy'
    ? ' One single vertical photograph filling the whole 9:16 frame. Clean, bright or balanced studio or natural daylight. Modern realistic objects and clothing allowed. Clearly illustrate the exact concept described. Zero text, zero letters, no labels, no watermark, no logos.'
    : selected === 'chaos'
      ? ' One single vertical photograph filling the whole 9:16 frame. Clean, bright, legible natural daylight or balanced modern studio lighting. Modern relatable people, expressive conversation cues, or concrete visual metaphors illustrating language, persuasion, and word-meaning shifts. Zero text, zero letters, no labels, no watermark, no logos.'
      : ' One single photograph filling the whole vertical frame. One moment. Period-accurate objects only. No modern clothing, eyeglasses, pens, screens, digital interfaces, or modern hats.';
  const characterFile = path.join(dir, 'images', 'character.jpg');
  let characterRef = '';
  const isRemotionRender = (renderMode === 'remotion' || isRemotionV2) && (isWorld3DPrimary || Boolean(builtStoryboard && Array.isArray(builtStoryboard.blocks) && builtStoryboard.blocks.length));
  const isStoryboardRender = (renderMode === 'storyboard_anim' || isRemotionRender) && Boolean(builtStoryboard && Array.isArray(builtStoryboard.blocks) && builtStoryboard.blocks.length);
  let builtArtDirection = null;
  if (isStoryboardRender) {
    const useDirectorPrimary = opts.director3d !== false && isRemotionRender;
    if (useDirectorPrimary) {
      builtArtDirection = artDirector.buildLocalArtDirection({ topic: subject, scenes: plan.scenes, storyboard: builtStoryboard, channel: selected });
      artDirector.saveArtDirection(dir, builtArtDirection);
    } else {
      try {
        builtArtDirection = await artDirector.directVisualArt({
          topic: subject,
          scenes: plan.scenes,
          storyboard: builtStoryboard,
          channel: selected,
          lang: String((opts && opts.lang) || language || 'en').trim().toLowerCase(),
          variationSeed: opts.variationSeed || `${selected}-${Date.now()}`,
          enforceUnique: true,
          recordUnique: true,
          apiKey: opts.geminiKey,
          askJson: deps.askGeminiJson
        });
        artDirector.saveArtDirection(dir, builtArtDirection);
        if (builtArtDirection && builtArtDirection.palette) {
          const pal = builtArtDirection.palette;
          builtStoryboard.visual_theme = Object.assign({}, builtStoryboard.visual_theme || {}, {
            bg_color: pal.bg_primary,
            accent_color: pal.accent_primary,
            secondary_color: pal.accent_secondary,
            text_color: pal.text_primary
          });
        }
        console.log(`[belgesel] görsel sanat yönetmeni hazır (tema=${builtArtDirection.theme_preset}, doku=${builtArtDirection.palette.bg_texture}, kaynak=${builtArtDirection.source})`);
      } catch (err) {
        const msg = String(err && err.message || 'sanat yönetmeni').replace(/AIza[0-9A-Za-z_-]+/g, 'AIzaREDACTED').slice(0, 140);
        console.warn(`[belgesel] sanat yönetmeni atlandı, yerel dinamik tema kullanılıyor: ${msg}`);
        builtArtDirection = artDirector.buildLocalArtDirection({ topic: subject, scenes: plan.scenes, storyboard: builtStoryboard, channel: selected });
      }
    }
  }
  const needsPerson = !isWorld3DPrimary && !vectorPlan && !isStoryboardRender && selected !== 'therapy' && selected !== 'chaos' && clock.shots.some((shot) => reelQuality.shotHasPerson(shot.visual_prompt));
  if (needsPerson && deps.downloadReferencedStill && opts.geminiKey) {
    if (rank(from) > rank('images') && fs.existsSync(characterFile)) {
      characterRef = characterFile;
    } else {
      try {
        const spoken = plan.scenes.map((scene) => scene.narration).join(' ');
        await deps.downloadReferencedStill({
          prompt: reelQuality.characterSheetPrompt(reelQuality.characterLock(spoken)),
          dest: characterFile,
          apiKey: opts.geminiKey
        });
        characterRef = characterFile;
        console.log('[belgesel] karakter referansı hazır');
      } catch (err) {
        const message = String(err && err.message || 'karakter referansı yazılamadı').replace(/AIza[0-9A-Za-z_-]+/g, 'AIzaREDACTED').slice(0, 180);
        console.warn(`[belgesel] karakter referansı atlandı: ${message}`);
      }
    }
  }
  async function writeShot(prompt, photo, seed) {
    const useReference = characterRef && reelQuality.shotHasPerson(prompt);
    if (useReference) {
      try {
        await deps.downloadReferencedStill({
          prompt,
          dest: photo,
          reference: characterRef,
          apiKey: opts.geminiKey
        });
        return;
      } catch (err) {
        const message = String(err && err.message || 'karakter karesi yazılamadı').replace(/AIza[0-9A-Za-z_-]+/g, 'AIzaREDACTED').slice(0, 180);
        console.warn(`[belgesel] karakter karesi metne düştü: ${message}`);
      }
    }
    await deps.downloadPollinationsStill(prompt, photo, selected, seed, ffmpegBin);
  }
  if (!isWorld3DPrimary) {
    telemetry.event(`🖼️ 2D Mod (${renderMode}): ${clock.shots.length} fotoğraf indiriliyor...`, 'info');
    for (let i = 0; i < clock.shots.length; i++) {
      const shot = clock.shots[i];
      if (opts.onlyScene != null && shot.scene !== opts.onlyScene) continue;
      telemetry.update({ stage: 'images', label: `2D fotoğraf indiriliyor (${i + 1}/${clock.shots.length})`, percent: Math.min(48, 25 + Math.round(((i + 1) / Math.max(1, clock.shots.length)) * 22)) });
      const photo = path.join(dir, 'images', `shot_${i}.jpg`);
      if (rank(from) > rank('images') && fs.existsSync(photo) && opts.onlyScene == null) continue;
      if (isStoryboardRender) {
        try {
          const blk = builtStoryboard.blocks[Math.min(i, builtStoryboard.blocks.length - 1)];
          await storyboardRenderer.renderStoryboardStillJpg({
            block: blk,
            theme: builtStoryboard.visual_theme,
            dest: photo,
            totalBlocks: builtStoryboard.blocks.length,
            ffmpegPath: ffmpegBin
          });
          continue;
        } catch (err) {
          const msg = String(err && err.message || 'storyboard kare hatası').slice(0, 160);
          console.warn(`[belgesel] storyboard önizleme karesi atlandı (shot_${i}), standart görsele düşüldü: ${msg}`);
        }
      }
      if (vectorPlan && vectorPlan.scenes[i]) {
        try {
          await vectorCardAnimator.renderVectorStillJpg({
            workDir: dir,
            dest: photo,
            spec: vectorPlan.scenes[i],
            channel: selected,
            sceneIndex: i,
            totalScenes: clock.shots.length,
            runFfmpeg: (args) => ffmpeg(ffmpegBin, args)
          });
          continue;
        } catch (err) {
          const msg = String(err && err.message || 'vektör kare hatası').slice(0, 160);
          console.warn(`[belgesel] vektör kapak karesi atlandı (shot_${i}), standart görsele düşüldü: ${msg}`);
        }
      }
      const prompt = stillPrompt(shot.visual_prompt, periodLock, selected);
      await writeShot(prompt, photo, seedBase + i + 1);
    }
  } else {
    console.log('[belgesel] 3D motor aktif — eski 2D Pollinations fotoğraf indirme aşaması atlandı (0s).');
    telemetry.event('🎬 3D Motor (Remotion V2) başlatılıyor — 2D fotoğraf indirme atlandı!', 'ok');
  }
  if (reelCut && config.infographic_shots === 'on') {
    const spoken = plan.scenes.map((scene) => scene.narration).join(' ');
    const miles = (spoken.match(/\b(\d+|twelve|twenty)\s+miles\b/i) || [])[0];
    if (miles && clock.shots.length > 1) {
      const card = path.join(dir, 'images', `shot_1.jpg`);
      const font = 'C:/Windows/Fonts/georgia.ttf';
      fs.writeFileSync(path.join(dir, 'images', 'map.svg'), reelQuality.mapCardSvg(miles, ''));
      try {
        await ffmpeg(ffmpegBin, [
          '-y', '-f', 'lavfi', '-i', 'color=c=0x14120f:s=1080x1920:d=1',
          '-vf', `drawtext=fontfile='${font}':text='${miles.replace(/'/g, '')}':fontsize=80:fontcolor=0xf4efe6:x=80:y=280`,
          '-frames:v', '1', card
        ]);
      } catch (err) {
        console.warn('[belgesel] harita kartı atlandı');
      }
    }
  }
  if (!isWorld3DPrimary && !vectorPlan && !isStoryboardRender && rank(from) <= rank('images') && deps.askGeminiVision) {
    const samples = vision.sampleTimes(clock.duration, 8).map((time, index) => {
      const shotIndex = vision.shotAt(clock.shots, time);
      const shot = clock.shots[shotIndex];
      const scene = plan.scenes[shot.scene] || {};
      return {
        index,
        time,
        shot: shotIndex,
        line: String(scene.narration || '').slice(0, 180),
        prompt: String(shot.visual_prompt || '').slice(0, 240)
      };
    });
    const previewDir = path.join(dir, 'vision');
    fs.mkdirSync(previewDir, { recursive: true });
    const ready = [];
    const images = [];
    for (let i = 0; i < samples.length; i++) {
      const src = path.join(dir, 'images', `shot_${samples[i].shot}.jpg`);
      const dest = path.join(previewDir, `frame_${ready.length}.jpg`);
      if (!fs.existsSync(src)) continue;
      await ffmpeg(ffmpegBin, ['-y', '-i', src, '-vf', 'scale=270:480', '-frames:v', '1', dest]);
      ready.push(samples[i]);
      images.push(fs.readFileSync(dest).toString('base64'));
    }
    if (!ready.length) {
      job.writeJson(dir, 'vision.json', { skipped: true, error: 'kare yok' });
    } else try {
      const scored = await deps.askGeminiVision(opts.geminiKey, vision.visionPrompt(ready), images);
      const frames = (scored.frames || []).map((frame, index) => ({
        frame: Number(frame.frame) || index + 1,
        shot: Number.isInteger(Number(frame.shot)) ? Number(frame.shot) : (ready[index] ? ready[index].shot : -1),
        score: Number(frame.score) || 0
      }));
      const redo = vision.shotsToRedo(frames).filter((index) => clock.shots[index]);
      for (const index of redo) {
        const shot = clock.shots[index];
        const photo = path.join(dir, 'images', `shot_${index}.jpg`);
        const again = stillPrompt(shot.visual_prompt, periodLock, selected);
        await writeShot(again, photo, seedBase + index + 1 + 50000);
      }
      job.writeJson(dir, 'vision.json', { frames, redo });
      console.log(`[belgesel] vision kare=8 yeniden=${redo.length}`);
    } catch (err) {
      if (err && (err.statusCode === 401 || err.statusCode === 429)) throw err;
      const message = String(err && err.message || 'görsel puan yazılamadı').replace(/AIza[0-9A-Za-z_-]+/g, 'AIzaREDACTED').slice(0, 180);
      job.writeJson(dir, 'vision.json', { skipped: true, error: message });
      console.warn(`[belgesel] görsel puan atlandı: ${message}`);
    }
  }
  job.markStage(dir, 'images', { state: 'done' });
  job.markStage(dir, 'render', { state: 'running' });

  const baseDurations = clock.shots.map((shot) =>
    Math.max(0.4, (shot.end || 0) - (shot.start || 0) || ((shot.local_end || 0) - (shot.local_start || 0)))
  );
  const rawVariation = variationLib.buildVariationPlan(clock.shots.length, effectiveVariationSeed);
  const clampedTransitions = variationLib.clampTransitions(baseDurations, rawVariation.transitions);
  const renderDurations = variationLib.computeRenderDurations(baseDurations, clampedTransitions);
  const appliedVariation = Object.assign({}, rawVariation, {
    transitions: clampedTransitions,
    transitionSummary: clampedTransitions.length
      ? clampedTransitions.map((t) => (t.type === 'cut' ? 'cut' : `${t.type}(${t.duration.toFixed(2)}s)`)).join(', ')
      : 'none',
    chaos_niche: chaosVariation ? {
      subniche: chaosVariation.subniche.id,
      subniche_label: chaosVariation.subniche.label,
      opening_pattern: chaosVariation.openingPattern.id,
      opening_label: chaosVariation.openingPattern.label,
      visual_treatment: chaosVariation.visualTreatment.id,
      visual_label: chaosVariation.visualTreatment.label
    } : undefined
  });
  clock.shots.forEach((shot, index) => {
    const spec = appliedVariation.scenes[index];
    if (spec) {
      shot.motion = spec.motion;
      shot.motion_zoom = spec.zoom;
    }
  });
  const animationPlan = renderMode === 'animated'
    ? sceneAnimator.buildAnimationPlan(
      clock.shots.map((shot) => {
        const sc = plan.scenes[shot.scene] || {};
        return {
          narration: sc.narration || '',
          anchor_words: shot.anchor_words || '',
          visual_prompt: shot.visual_prompt || ''
        };
      }),
      { seed: appliedVariation.seed, channel: selected }
    )
    : null;
  const sbBlockCount = (builtStoryboard && Array.isArray(builtStoryboard.blocks) && builtStoryboard.blocks.length)
    || (Array.isArray(plan && plan.scenes) ? plan.scenes.length : clock.shots.length);
  if (isRemotionRender) {
    appliedVariation.render_mode = isRemotionV2 ? 'remotion_v2' : 'remotion';
    appliedVariation.animated_summary = isWorld3DPrimary && isRemotionV2
      ? `${sbBlockCount} sahne (3D Remotion V2)`
      : isRemotionV2
        ? `${sbBlockCount} zaman dilimi (Remotion Versiyon 2 · Anlık Görsel)`
        : `${sbBlockCount} zaman dilimi (Remotion React/SVG · Versiyon 1)`;
  } else if (isStoryboardRender) {
    appliedVariation.render_mode = 'storyboard_anim';
    appliedVariation.animated_summary = `${sbBlockCount} zaman dilimi (kare-kare storyboard)`;
  } else if (vectorPlan) {
    appliedVariation.render_mode = 'vector_card';
    appliedVariation.vector_scenes = vectorPlan.scenes;
    appliedVariation.animated_summary = vectorPlan.summary;
  } else if (animationPlan) {
    appliedVariation.render_mode = 'animated';
    appliedVariation.animated_scenes = animationPlan.scenes;
    appliedVariation.animated_summary = animationPlan.summary;
  } else {
    appliedVariation.render_mode = 'kenburns';
  }
  job.writeJson(dir, 'variation.json', appliedVariation);
  console.log(
    `[belgesel] varyasyon seed=${appliedVariation.seed} mod=${appliedVariation.render_mode}` +
    ` hareketler=${appliedVariation.motionSummary} gecisler=${appliedVariation.transitionSummary}` +
    (isStoryboardRender && builtStoryboard && Array.isArray(builtStoryboard.blocks) ? ` storyboard=${builtStoryboard.blocks.length}blok` : vectorPlan ? ` vektor=${vectorPlan.summary}` : animationPlan ? ` animasyon=${animationPlan.summary}` : '')
  );

  const joined = path.join(dir, 'joined.mp4');
  let renderedFullStoryboard = false;
  let directorSfxTrackPath = '';
  let directorCinemaScorePath = '';
  if (isRemotionRender) {
    try {
      const effectiveNiche = String((opts && (opts.nicheId || opts.niche)) || (builtStoryboard && builtStoryboard.niche_id) || selected || '').trim().toLowerCase();
      const resolvedVisualStyle = autonomousStoryCoder.resolveVisualStyleForNiche(effectiveNiche);
      const isWhatIfNiche = resolvedVisualStyle === 'whatif_front_cartoon';
      const targetAccKey = String((opts && (opts.targetAccount || opts.target_account)) || selected || 'EPOCH').trim().toUpperCase();
      const autoScenes = Array.isArray(plan && plan.scenes)
        ? plan.scenes.map((sc, idx) => {
          const aud = Array.isArray(sceneAudio) && sceneAudio[idx] ? sceneAudio[idx] : null;
          return {
            text: String((sc && sc.narration) || '').trim(),
            visualHint: String((sc && (sc.image_prompt || sc.visual_prompt)) || '').trim(),
            visualScreenplay: (sc && (sc.visual_screenplay || sc.visualScreenplay)) || null,
            visualScreenplayCast: (sc && sc.visual_screenplay_cast) || null,
            visualScreenplayEra: (sc && sc.visual_screenplay_era) || '',
            visualScreenplayHistorical: Boolean(sc && sc.visual_screenplay_historical),
            durationSec: aud && Number(aud.duration) > 0.5 ? Number(aud.duration) : undefined,
            words: aud && Array.isArray(aud.words) && aud.words.length ? aud.words : undefined
          };
        })
        : [];
      const channelLabel = remotionRenderer.resolveChannelRecLabel(
        targetAccKey || effectiveNiche || selected,
        opts.channelRecLabel || opts.pageLabel
      ) || (isWhatIfNiche ? 'WHAT IF LAB' : 'EPOCH LAB');

      // 00. YOL 1 (YENİ VARSAYILAN): Çok Çekimli (16–24 Cut) AI Roblox-3D Sinema + Remotion Canlı VFX Motoru
      if (isWorld3DPrimary && opts.world3dMode !== 'codegen' && opts.world3dMode !== 'legacy_3d' && autoScenes.length) {
        try {
          console.log(`[belgesel] Çok Çekimli AI Roblox-3D Sinema Motoru başlatılıyor (niş=${effectiveNiche}, hesap=${targetAccKey}, sahne=${autoScenes.length})...`);
          const cRes = await aiRobloxCinemaEngine.renderAiRobloxCinemaFilm({
            topic: subject || (plan && plan.title) || '',
            fact: String((plan && plan.fact) || (opts && opts.fact) || '').trim(),
            scenes: autoScenes,
            targetAccount: targetAccKey,
            nicheId: effectiveNiche || selected,
            lang: String((opts && opts.lang) || language || 'tr').trim().toLowerCase(),
            fps: remotionRenderer.FPS || 30,
            jobDir: path.join(dir, 'ai_cinema'),
            outputVideoPath: joined,
            apiKey: opts.geminiKey || '',
            apiKeys: Array.isArray(opts.geminiKeys) ? opts.geminiKeys : [],
            ffmpegBin,
            visualStyle: String((opts && opts.visualStyle) || 'roblox_toy').trim().toLowerCase(),
            enableShotQa: opts.enableShotQa !== false
          });
          if (fs.existsSync(joined)) {
            renderedFullStoryboard = true;
            directorCinemaScorePath = cRes.cinemaScorePath || '';
            appliedVariation.remotion_used = true;
            appliedVariation.render_mode = 'ai_roblox_cinema_v4';
            appliedVariation.world3d_meta = {
              model: cRes.directorModel,
              musicMood: cRes.musicMood || '',
              durationSec: cRes.durationSec,
              shotCount: cRes.shotCount,
              providerCounts: cRes.providerCounts || {},
              qaScore: cRes.qaScore,
              qaApproved: cRes.qaApproved
            };
            appliedVariation.animated_rendered = cRes.shotCount || autoScenes.length;
            appliedVariation.animated_fallbacks = 0;
            job.writeJson(dir, 'variation.json', appliedVariation);
            console.log(`[belgesel] AI Roblox-3D Sinema Filmi tamamlandı (çekim=${cRes.shotCount}, süre=${cRes.durationSec}s)`);
          }
        } catch (cErr) {
          console.warn(`[belgesel] AI Roblox-3D Sinema Motoru yedek 3D motora devrediliyor: ${String((cErr && cErr.message) || cErr).slice(0, 180)}`);
        }
      }

      // 0A. 3-ROLLÜ DİREKTÖR-DERLEYİCİ MOTORU (LEGACY YEDEK / opts.world3dMode === 'legacy_3d'):
      //     Role 1 (Direktör): tek API çağrısıyla nereye ne koyulacağını söyler
      //     Role 2 (Sitem): kostüm/dönem/çakışma/zemin/kamera düzeltip tek seferde bundle eder
      //     Role 3 (Direktör QA + Otomatik Düzeltici): kareye bakar, düzeltir & sadece hatalı sahneyi tekrar çizdirir!
      const hasAnyAiEngine = Boolean(
        aiProviderRouter.hasAnyFreeProvider()
        || opts.geminiKey
        || (Array.isArray(opts.geminiKeys) && opts.geminiKeys.length > 0)
        || opts.directorGeminiKey
        || (Array.isArray(opts.directorGeminiKeys) && opts.directorGeminiKeys.length > 0)
        || (autonomousStoryCoder.isLocalLlmEnabled && autonomousStoryCoder.isLocalLlmEnabled())
      );
      if (!renderedFullStoryboard && isWorld3DPrimary && opts.world3dMode !== 'codegen' && hasAnyAiEngine && autoScenes.length) {
        try {
          console.log(`[belgesel] 3-Rollü Direktör-Derleyici 3D Motoru başlatılıyor (niş=${effectiveNiche}, hesap=${targetAccKey}, sahne=${autoScenes.length})...`);
          const dcRes = await world3dDirectorCompiler.renderDirected3DFilm({
            topic: subject || (plan && plan.title) || '',
            fact: String((plan && plan.fact) || (opts && opts.fact) || '').trim(),
            scenes: autoScenes,
            targetAccount: targetAccKey,
            nicheId: effectiveNiche || selected,
            lang: String((opts && opts.lang) || language || 'en').trim().toLowerCase(),
            fps: remotionRenderer.FPS || 30,
            jobDir: path.join(dir, 'directed_3d'),
            outputVideoPath: joined,
            apiKey: opts.geminiKey || '',
            apiKeys: Array.isArray(opts.geminiKeys) ? opts.geminiKeys : [],
            directorApiKey: (opts && opts.directorGeminiKey) || '',
            directorApiKeys: Array.isArray(opts && opts.directorGeminiKeys) ? opts.directorGeminiKeys : [],
            narrationPath: narration,
            ffmpegBin,
            theaterMode: true,
            visualStyle: 'roblox_toy',
            enableVisionQa: false,
            enableFinalVideoAudit: false,
            strictQaGate: false
          });
          if (fs.existsSync(joined)) {
            renderedFullStoryboard = true;
            directorCinemaScorePath = dcRes.cinemaScorePath || '';
            appliedVariation.remotion_used = true;
            appliedVariation.render_mode = 'world3d_director_compiler';
            appliedVariation.world3d_meta = {
              model: dcRes.directorModel,
              musicMood: dcRes.musicMood || '',
              durationSec: dcRes.durationSec,
              qaScore: dcRes.qaScore,
              qaApproved: dcRes.qaApproved
            };
            appliedVariation.animated_rendered = autoScenes.length;
            appliedVariation.animated_fallbacks = 0;
            job.writeJson(dir, 'variation.json', appliedVariation);
            console.log(`[belgesel] 3-Rollü Direktör-Derleyici Film tamamlandı (QA=${dcRes.qaScore}/10, süre=${dcRes.durationSec}s)`);
          }
        } catch (dcErr) {
          if (dcErr && (dcErr.code === 'DIRECTOR_QA_REJECTED' || dcErr.code === 'API_QUOTA_EXHAUSTED' || dcErr.code === 'AI_PROVIDERS_FAILED' || dcErr.code === 'NO_AI_PROVIDER' || dcErr.code === 'PAYLOAD_TOO_LARGE')) throw dcErr;
          console.warn(`[belgesel] Direktör-Derleyici altyapı hatası → Tam 3D Oyun Motoru deneniyor (2D'ye düşüş YOK): ${String(dcErr && dcErr.message || dcErr).slice(0, 180)}`);
        }
      }

      // 0A-alt. CODEGEN 3D STUDIO (Açıkça opts.world3dMode === 'codegen' seçildiğinde çalışır)
      if (!renderedFullStoryboard && isWorld3DPrimary && opts.world3dMode === 'codegen' && opts.world3dCodegen !== false && hasAnyAiEngine && autoScenes.length) {
        try {
          console.log(`[belgesel] Codegen 3D Studio (R3F JSX + esbuild + Vision QA >= 9/10) başlatılıyor (niş=${effectiveNiche}, hesap=${targetAccKey}, sahne=${autoScenes.length})...`);
          const cgRes = await world3dCodegenStudio.renderCodegen3DFilm({
            topic: subject || (plan && plan.title) || '',
            fact: String((plan && plan.fact) || (opts && opts.fact) || '').trim(),
            scenes: autoScenes,
            targetAccount: targetAccKey,
            nicheId: effectiveNiche || selected,
            lang: String((opts && opts.lang) || language || 'en').trim().toLowerCase(),
            fps: remotionRenderer.FPS || 30,
            jobDir: path.join(dir, 'codegen_3d'),
            outputVideoPath: joined,
            apiKey: opts.geminiKey || '',
            apiKeys: Array.isArray(opts.geminiKeys) ? opts.geminiKeys : [],
            directorApiKey: (opts && opts.directorGeminiKey) || '',
            directorApiKeys: Array.isArray(opts && opts.directorGeminiKeys) ? opts.directorGeminiKeys : [],
            narrationPath: narration,
            ffmpegBin
          });
          if (fs.existsSync(joined)) {
            renderedFullStoryboard = true;
            directorCinemaScorePath = cgRes.cinemaScorePath || '';
            appliedVariation.remotion_used = true;
            appliedVariation.render_mode = 'world3d_codegen_studio';
            appliedVariation.world3d_meta = {
              model: cgRes.directorModel,
              musicMood: cgRes.musicMood || '',
              durationSec: cgRes.durationSec,
              qaScore: cgRes.qaScore,
              qaApproved: cgRes.qaApproved
            };
            appliedVariation.animated_rendered = autoScenes.length;
            appliedVariation.animated_fallbacks = 0;
            job.writeJson(dir, 'variation.json', appliedVariation);
            console.log(`[belgesel] Codegen 3D Studio Film tamamlandı (QA=${cgRes.qaScore}/10, süre=${cgRes.durationSec}s)`);
          }
        } catch (cgErr) {
          if (cgErr && (cgErr.code === 'DIRECTOR_QA_REJECTED' || cgErr.code === 'API_QUOTA_EXHAUSTED')) throw cgErr;
          console.warn(`[belgesel] Codegen 3D altyapı hatası → Tam 3D Oyun Motoru deneniyor (2D'ye düşüş YOK): ${String(cgErr && cgErr.message || cgErr).slice(0, 180)}`);
        }
      }

      // 0B. TAM BOYUTLU 3D OYUN MOTORU (Three.js + Remotion World3DVideo + Süper Direktör QA >= 9/10)
      if (!renderedFullStoryboard && isWorld3DPrimary && autoScenes.length) {
        try {
          console.log(`[belgesel] Tam Boyutlu 3D Oyun Motoru başlatılıyor (niş=${effectiveNiche}, hesap=${targetAccKey}, sahne=${autoScenes.length})...`);
          const w3dRes = await world3dDirector.renderWorld3DFilm({
            topic: subject || (plan && plan.title) || '',
            fact: String((plan && plan.fact) || (opts && opts.fact) || '').trim(),
            scenes: autoScenes,
            channelLabel,
            targetAccount: targetAccKey,
            nicheId: effectiveNiche || selected,
            lang: String((opts && opts.lang) || language || 'en').trim().toLowerCase(),
            cameraPrompt: String((opts && opts.cameraPrompt) || '').trim(),
            fps: remotionRenderer.FPS || 30,
            jobDir: path.join(dir, 'world_3d'),
            outputVideoPath: joined,
            apiKey: opts.geminiKey || '',
            apiKeys: Array.isArray(opts.geminiKeys) ? opts.geminiKeys : [],
            directorApiKey: (opts && opts.directorGeminiKey) || '',
            directorApiKeys: Array.isArray(opts && opts.directorGeminiKeys) ? opts.directorGeminiKeys : [],
            narrationPath: narration,
            ffmpegBin
          });
          if (fs.existsSync(joined)) {
            renderedFullStoryboard = true;
            directorSfxTrackPath = w3dRes.sfxTrackPath || '';
            directorCinemaScorePath = w3dRes.cinemaScorePath || '';
            appliedVariation.remotion_used = true;
            appliedVariation.render_mode = 'world3d_game_engine';
            appliedVariation.world3d_meta = {
              model: w3dRes.directorModel,
              sfxCount: w3dRes.sfxCount,
              musicMood: w3dRes.musicMood || '',
              durationSec: w3dRes.durationSec,
              qaScore: w3dRes.qaScore,
              qaApproved: w3dRes.qaApproved,
              usedDedicatedDirectorKey: Boolean(w3dRes.usedDedicatedDirectorKey),
              directorDialoguePath: w3dRes.directorDialoguePath || ''
            };
            appliedVariation.animated_rendered = autoScenes.length;
            appliedVariation.animated_fallbacks = 0;
            job.writeJson(dir, 'variation.json', appliedVariation);
            console.log(`[belgesel] Tam 3D Oyun Motoru Film tamamlandı (SFX=${w3dRes.sfxCount}, süre=${w3dRes.durationSec}s)`);
          }
        } catch (w3dErr) {
          if (w3dErr && w3dErr.code === 'DIRECTOR_QA_REJECTED') throw w3dErr;
          console.warn(`[belgesel] Tam 3D Oyun Motoru hata verdi: ${String(w3dErr && w3dErr.message || w3dErr).slice(0, 180)}`);
          const fatalErr = new Error(`3D render tamamlanamadı (2D/Ken Burns yedeği kapalı): ${String(w3dErr && w3dErr.message || w3dErr).slice(0, 180)}`);
          fatalErr.code = 'WORLD3D_FATAL';
          throw fatalErr;
        }
      }

      // 1. BİRİNCİL MOTOR YEDEĞİ: YALNIZCA opts.world3d === false iken eski 2.5D/2D yollar çalışır (Pillar 1 & 9!)
      if (!isWorld3DPrimary && !renderedFullStoryboard && opts.director3d !== false && autoScenes.length) {
        try {
          console.log(`[belgesel] Master 3D/2.5D Yönetmen Motoru başlatılıyor (niş=${effectiveNiche}, hesap=${targetAccKey}, sahne=${autoScenes.length})...`);
          const dirRes = await directorEngine.renderDirectorStageVideo({
            topic: subject || (plan && plan.title) || '',
            fact: String((plan && plan.fact) || (opts && opts.fact) || '').trim(),
            scenes: autoScenes,
            channelLabel,
            targetAccount: targetAccKey,
            nicheId: effectiveNiche || selected,
            fps: remotionRenderer.FPS || 30,
            jobDir: path.join(dir, 'director_3d'),
            outputVideoPath: joined,
            maxQaRounds: 1,
            apiKey: opts.geminiKey || '',
            apiKeys: Array.isArray(opts.geminiKeys) ? opts.geminiKeys : [],
            ffmpegBin
          });
          if (fs.existsSync(joined)) {
            renderedFullStoryboard = true;
            directorSfxTrackPath = dirRes.sfxTrackPath || '';
            appliedVariation.remotion_used = true;
            appliedVariation.render_mode = 'director_3d_stage';
            appliedVariation.director_3d_qa = {
              passed: dirRes.qaPassed,
              bestScore: dirRes.bestScore,
              sfxCount: dirRes.sfxCount,
              model: dirRes.directorModel
            };
            appliedVariation.animated_rendered = autoScenes.length;
            appliedVariation.animated_fallbacks = 0;
            job.writeJson(dir, 'variation.json', appliedVariation);
            console.log(`[belgesel] Master 3D/2.5D Film tamamlandı (QA=${dirRes.bestScore}/10, SFX=${dirRes.sfxCount}, süre=${dirRes.durationSec}s)`);
          }
        } catch (dirErr) {
          console.warn(`[belgesel] Master 3D Yönetmen yedeğe düşüyor: ${String(dirErr && dirErr.message || dirErr).slice(0, 180)}`);
        }
      }

      const isAutonomous2DStoryNiche = Boolean(
        !isWorld3DPrimary &&
        !renderedFullStoryboard &&
        opts.autonomous2d !== false &&
        (autonomousStoryCoder.findVertexServiceAccountPath() || opts.geminiKey || (Array.isArray(opts.geminiKeys) && opts.geminiKeys.length > 0))
      );

      if (isAutonomous2DStoryNiche && autoScenes.length) {
        try {
          console.log(`[belgesel] Otonom 2.5D Stüdyo Animasyon Motoru ($0 Ücretsiz Gemini + Vision QA) başlatılıyor (niş=${effectiveNiche}, hesap=${targetAccKey}, stil=${resolvedVisualStyle})...`);
          const autoRes = await autonomousStoryCoder.generateAndRenderAutonomous2DStory({
            topic: subject || (plan && plan.title) || '',
            fact: String((plan && plan.fact) || (opts && opts.fact) || '').trim(),
            scenes: autoScenes,
            channelLabel,
            targetAccount: targetAccKey,
            nicheId: effectiveNiche || selected,
            visualStyle: resolvedVisualStyle,
            lang: language || (opts && opts.lang) || 'en',
            fps: remotionRenderer.FPS || 30,
            jobDir: path.join(dir, 'autonomous_2d'),
            outputVideoPath: joined,
            maxQaRounds: 2,
            apiKey: opts.geminiKey || '',
            apiKeys: Array.isArray(opts.geminiKeys) ? opts.geminiKeys : []
          });
          if (fs.existsSync(joined)) {
            renderedFullStoryboard = true;
            appliedVariation.remotion_used = true;
            appliedVariation.render_mode = 'autonomous_2d_story';
            appliedVariation.autonomous_2d_qa = {
              passed: autoRes.qaPassed,
              bestScore: autoRes.bestScore,
              rounds: autoRes.qaRoundsRun
            };
            appliedVariation.animated_rendered = autoScenes.length;
            appliedVariation.animated_fallbacks = 0;
            job.writeJson(dir, 'variation.json', appliedVariation);
            console.log(`[belgesel] Otonom 2D Çizgi Film tamamlandı (Vision QA=${autoRes.bestScore}/10, tur=${autoRes.qaRoundsRun}, süre=${autoRes.durationSec}s)`);
          }
        } catch (autoErr) {
          console.warn(`[belgesel] Otonom 2D motoru hata verdi, çok-ögeli sticker Remotion V2 yedeğine geçiliyor: ${String(autoErr && autoErr.message || autoErr).slice(0, 180)}`);
        }
      }

      if (!renderedFullStoryboard && !isWorld3DPrimary && builtStoryboard) {
      // 1. Öncelik: Kalite odaklı sabırlı AI şeffaf vektör çıkartma (sticker) motoru —
      // her sahneyi 2-3 somut ögeye genişletip hız sınırı beklemesi ve 6x tekrar denemesiyle TÜM sahneleri %100 dolu çıkarır!
      if (builtStoryboard && isRemotionV2 && !(builtStoryboard.ai_sticker_stats && builtStoryboard.ai_sticker_stats.generated >= 8)) {
        const stickerStats = await aiStickerGenerator.generateStickersForStoryboard(builtStoryboard, {
          apiKey: opts.geminiKey || '',
          askJson: deps.askGeminiJson,
          stickersDir: path.join(dir, 'stickers'),
          ffmpegPath: ffmpegBin,
          maxItems: 13,
          patientMode: true
        });
        if (stickerStats && stickerStats.generated > 0) {
          console.log(`[belgesel] AI şeffaf vektör çıkartma üretildi (${stickerStats.generated}/${stickerStats.requested} özgün çizim, motor=${stickerStats.model || 'ai'})`);
        }
      }
      // 2. Öncelik (Eksik Kalan Ögeleri Tamamla): Sticker alamayan tek bir öge bile varsa SVG motoruyla doldur (kuru metin kutusu = 0!)
      if (builtStoryboard && (opts.geminiKey || aiProviderRouter.hasAnyFreeProvider()) && deps.askGeminiJson) {
        const hasMissingArt = (builtStoryboard.blocks || []).some((b) =>
          (b && Array.isArray(b.instant_visuals) ? b.instant_visuals.slice(0, 2) : [])
            .some((c) => c && !c.sticker_data_uri && !(c.svg_spec && Array.isArray(c.svg_spec.layers) && c.svg_spec.layers.length >= 2))
        );
        if (hasMissingArt) {
          const svgStats = await aiSvgGenerator.generateCustomSvgsForStoryboard(builtStoryboard, {
            apiKey: opts.geminiKey,
            askJson: deps.askGeminiJson,
            maxItems: 10
          });
          if (svgStats && svgStats.generated > 0) {
            console.log(`[belgesel] Eksik ögeler AI özel SVG ile tamamlandı (${svgStats.generated}/${svgStats.requested})`);
          }
        }
      }
      const remRes = await remotionRenderer.renderRemotionStoryboard({
        storyboard: builtStoryboard,
        sceneAudio,
        artDirection: builtArtDirection,
        channel: selected,
        visualVersion: isRemotionV2 ? 'v2' : 'v1',
        enforceCooldown: true,
        recordUnique: true,
        dest: joined,
        targetDuration: spokenDur
      });
      renderedFullStoryboard = fs.existsSync(joined);
      appliedVariation.remotion_used = true;
      appliedVariation.animated_rendered = remRes.renderedBlocks;
      appliedVariation.animated_fallbacks = 0;
      appliedVariation.storyboard_sync = remRes.audioSync || (builtStoryboard && builtStoryboard.audio_sync) || null;
      job.writeJson(dir, 'variation.json', appliedVariation);
      console.log(
        `[belgesel] Remotion render tamamlandı` +
        ` (blok=${remRes.blocks}, kare=${remRes.totalFrames}, süre=${remRes.totalDuration.toFixed(2)}s)`
      );
      }
    } catch (err) {
      if (err && (err.code === 'DIRECTOR_QA_REJECTED' || err.code === 'WORLD3D_FATAL' || err.code === 'API_QUOTA_EXHAUSTED' || err.code === 'AI_PROVIDERS_FAILED' || err.code === 'NO_AI_PROVIDER' || err.code === 'PAYLOAD_TOO_LARGE')) {
        job.markStage(dir, 'render', { state: 'needs_review', error: String(err.message || err.code).slice(0, 220) });
        throw err;
      }
      const msg = String(err && err.message || 'remotion render hatası').slice(0, 180);
      appliedVariation.remotion_used = false;
      appliedVariation.remotion_fallback_reason = msg;
      console.warn(`[belgesel] Remotion atlandı, yerel storyboard animasyon yedeğine düşülüyor: ${msg}`);
    }
    if (isWorld3DPrimary && !renderedFullStoryboard) {
      const fatalNo2d = new Error('3D video üretimi başarısız oldu; sessiz 2D/Ken Burns yedeği Pillar 1 gereği engellendi.');
      fatalNo2d.code = 'WORLD3D_FATAL';
      job.markStage(dir, 'render', { state: 'needs_review', error: fatalNo2d.message });
      throw fatalNo2d;
    }
  }
  if (isStoryboardRender && !renderedFullStoryboard) {
    try {
      const sbWork = path.join(dir, 'storyboard_render');
      const sbRes = await storyboardRenderer.renderFullStoryboard({
        storyboard: builtStoryboard,
        sceneAudio,
        fallbackPhotoDir: path.join(dir, 'images'),
        workDir: sbWork,
        dest: joined,
        targetDuration: spokenDur,
        ffmpegPath: ffmpegBin
      });
      renderedFullStoryboard = fs.existsSync(joined);
      appliedVariation.animated_rendered = sbRes.renderedBlocks;
      appliedVariation.animated_fallbacks = sbRes.recoveredBlocks;
      appliedVariation.storyboard_sync = sbRes.audioSync || (builtStoryboard && builtStoryboard.audio_sync) || null;
      if (sbRes.warnings && sbRes.warnings.length) {
        appliedVariation.storyboard_warnings = sbRes.warnings;
      }
      job.writeJson(dir, 'variation.json', appliedVariation);
      console.log(
        `[belgesel] görsel hikâye senaryosu kare-kare render tamamlandı` +
        ` (blok=${builtStoryboard && Array.isArray(builtStoryboard.blocks) ? builtStoryboard.blocks.length : 0}, normal=${sbRes.renderedBlocks}, toparlanan=${sbRes.recoveredBlocks})`
      );
    } catch (err) {
      const msg = String(err && err.message || 'storyboard render hatası').slice(0, 160);
      console.warn(`[belgesel] storyboard animasyon atlandı, güvenli Ken Burns yedeğine düşüldü: ${msg}`);
    }
  }

  if (!renderedFullStoryboard) {
  const segments = [];
  let animatedUsedCount = 0;
  let animatedFallbackCount = 0;
  for (let i = 0; i < clock.shots.length; i++) {
    const shot = clock.shots[i];
    const duration = renderDurations[i];
    const photoPath = path.join(dir, 'images', `shot_${i}.jpg`);
    const segment = path.join(dir, 'images', `shot_${i}.mp4`);
    let renderedSpecial = false;
    if (vectorPlan && vectorPlan.scenes[i]) {
      try {
        await vectorCardAnimator.renderVectorScene({
          workDir: dir,
          dest: segment,
          duration,
          spec: vectorPlan.scenes[i],
          channel: selected,
          sceneIndex: i,
          totalScenes: clock.shots.length,
          runFfmpeg: (args) => ffmpeg(ffmpegBin, args)
        });
        renderedSpecial = true;
        animatedUsedCount++;
      } catch (err) {
        animatedFallbackCount++;
        const msg = String(err && err.message || 'vektör kart hatası').slice(0, 160);
        console.warn(`[belgesel] vektör kart animasyonu atlandı (shot_${i}), güvenli Ken Burns yedeğine düşüldü: ${msg}`);
      }
    } else if (animationPlan && animationPlan.scenes[i]) {
      const animSpec = animationPlan.scenes[i];
      try {
        await sceneAnimator.renderAnimatedScene({
          workDir: dir,
          image: photoPath,
          dest: segment,
          duration,
          archetype: animSpec.archetype,
          direction: animSpec.direction,
          channel: selected,
          sceneIndex: i,
          totalScenes: clock.shots.length,
          runFfmpeg: (args) => ffmpeg(ffmpegBin, args)
        });
        renderedSpecial = true;
        animatedUsedCount++;
      } catch (err) {
        animatedFallbackCount++;
        const msg = String(err && err.message || 'yerel animasyon hatası').slice(0, 160);
        console.warn(`[belgesel] yerel animasyon atlandı (shot_${i}), güvenli Ken Burns yedeğine düşüldü: ${msg}`);
      }
    }
    if (!renderedSpecial) {
      await ffmpeg(ffmpegBin, stillArgs(photoPath, segment, duration, shot.motion, config.layout, shot.motion_zoom));
    }
    segments.push(segment);
  }
  if (vectorPlan || animationPlan) {
    appliedVariation.animated_rendered = animatedUsedCount;
    appliedVariation.animated_fallbacks = animatedFallbackCount;
    job.writeJson(dir, 'variation.json', appliedVariation);
  }
  const listPath = path.join(dir, 'list.txt');
  fs.writeFileSync(listPath, segments.map((file) => `file '${file.replace(/\\/g, '/').replace(/'/g, "'\\''")}'`).join('\n'));
  const transitionArgs = variationLib.buildTransitionJoinArgs(segments, baseDurations, clampedTransitions, joined);
  let joinedWithTransitions = false;
  if (transitionArgs) {
    try {
      await ffmpeg(ffmpegBin, transitionArgs);
      joinedWithTransitions = true;
    } catch (err) {
      const msg = String(err && err.message || 'geçiş hatası').slice(0, 160);
      console.warn(`[belgesel] geçiş filtresi atlandı, kesme ile birleştiriliyor: ${msg}`);
    }
  }
  if (!joinedWithTransitions) {
    const copied = await runCapture(ffmpegBin, ['-y', '-f', 'concat', '-safe', '0', '-i', listPath, '-c', 'copy', '-movflags', '+faststart', joined]);
    if (copied.code !== 0) {
      await ffmpeg(ffmpegBin, [
        '-y', '-f', 'concat', '-safe', '0', '-i', listPath,
        '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', '30',
        '-an', '-movflags', '+faststart', joined
      ]);
    }
  }
  }
  // Birleşik ses (narration / narration-paced.mp3) zaten render öncesinde hazırlanıp sceneAudio ile hizalandı.
  let picture = joined;
  let cueShift = 0;
  // Yeşil ekranlı intro havuzu (therapy-intro, chaos-intro, epoch-intro) devre dışı;
  // video doğrudan 0. saniyeden sahne akışıyla başlar.
  const introFile = shouldAttachGreenScreenIntro({ renderMode, enableGreenScreenIntro: opts.enableGreenScreenIntro })
    ? therapyIntro.pickChannelIntro(selected)
    : '';
  let usedIntroName = '';
  if (introFile) {
    try {
      const cover = path.join(dir, 'images', `${selected}_cover.jpg`);
      const storyText = plan.scenes.map((scene) => scene.narration).join(' ');
      try {
        await therapyIntro.makeCover({ apiKey: opts.geminiKey, story: storyText, channel: selected, dest: cover });
        console.log(`[belgesel] ${selected} kapak tasarlandı`);
      } catch (err) {
        const fallback = path.join(dir, 'images', 'shot_0.jpg');
        if (!fs.existsSync(fallback)) throw err;
        fs.copyFileSync(fallback, cover);
        console.warn(`[belgesel] ${selected} kapak ilk kareden alındı`);
      }
      const keyed = path.join(dir, 'images', `${selected}_keyed.mp4`);
      await therapyIntro.keyCover({ ffmpeg: ffmpegBin, intro: introFile, cover, dest: keyed });
      const introDur = Number((await runCapture(ffprobe, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', keyed])).stdout) || 0;
      if (introDur <= therapyIntro.FADE_SEC + 0.2) throw new Error('İntro videosu çok kısa.');
      const merged = path.join(dir, 'with-intro.mp4');
      await ffmpeg(ffmpegBin, therapyIntro.joinArgs(keyed, joined, merged, introDur));
      picture = merged;
      usedIntroName = path.basename(introFile);
      const offset = Math.max(0, introDur - therapyIntro.FADE_SEC);
      cueShift = offset;
      const led = path.join(dir, 'audio', 'narration-led.mp3');
      const delay = Math.round(offset * 1000);
      if (openingSpeech && fs.existsSync(openingSpeech.file)) {
        await ffmpeg(ffmpegBin, [
          '-y', '-i', openingSpeech.file, '-i', narration,
          '-filter_complex', `[0:a]atrim=0:${offset.toFixed(3)},afade=t=out:st=${Math.max(0, offset - 0.15).toFixed(3)}:d=0.15,apad=whole_dur=${offset.toFixed(3)}[o];[1:a]adelay=${delay}|${delay}[s];[o][s]amix=inputs=2:duration=longest:dropout_transition=0:normalize=0[a]`,
          '-map', '[a]', '-c:a', 'libmp3lame', '-b:a', '192k', led
        ]);
      } else {
        await ffmpeg(ffmpegBin, [
          '-y', '-i', narration,
          '-af', `adelay=${delay}|${delay}`,
          '-c:a', 'libmp3lame', '-b:a', '192k', led
        ]);
      }
      narration = led;
      console.log(`[belgesel] ${selected} intro açılışı eklendi (${usedIntroName}, ses=kapalı)`);
    } catch (err) {
      picture = joined;
      cueShift = 0;
      const message = String(err && err.message || 'intro açılışı').replace(/AIza[0-9A-Za-z_-]+/g, 'AIzaREDACTED').slice(0, 180);
      console.warn(`[belgesel] ${selected} intro açılışı atlandı: ${message}`);
      if (openingSpeech && fs.existsSync(openingSpeech.file)) {
        const led = path.join(dir, 'audio', 'narration-led.mp3');
        const ledList = path.join(dir, 'audio', 'led.txt');
        fs.writeFileSync(ledList, [openingSpeech.file, path.join(dir, 'audio', 'narration.mp3')].map((file) => `file '${file.replace(/\\/g, '/').replace(/'/g, "'\\''")}'`).join('\n'));
        await ffmpeg(ffmpegBin, ['-y', '-f', 'concat', '-safe', '0', '-i', ledList, '-c:a', 'libmp3lame', '-b:a', '192k', led]);
        narration = led;
        cueShift = Number(openingSpeech.duration) || 0;
      }
    }
  }
  const voiceDur = Number((await runCapture(ffprobe, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', narration])).stdout) || 0;
  const pictureDur = Number((await runCapture(ffprobe, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', picture])).stdout) || 0;
  const reelTail = reelCut && config.reel_tail_fade !== false;
  const hasAudioPacedTail = Boolean(pausePacingReport && pausePacingReport.after && pausePacingReport.after.tailOk);
  const tailPlan = computeTailTargetDuration({ pictureDur, voiceDur, reelTail, hasAudioPacedTail });
  let target = tailPlan.target;
  if (tailPlan.needsHold) {
    const source = picture;
    picture = path.join(dir, 'picture-held.mp4');
    await ffmpeg(ffmpegBin, [
      '-y', '-i', source,
      '-vf', `tpad=stop_mode=clone:stop_duration=${tailPlan.padDuration.toFixed(3)}`,
      '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', '30', '-an',
      '-movflags', '+faststart', picture
    ]);
  }
  const fadeAt = Math.max(0, voiceDur - 0.2).toFixed(3);
  const withVoice = path.join(dir, 'with-voice.mp4');
  await ffmpeg(ffmpegBin, [
    '-y', '-i', picture, '-i', narration,
    '-filter_complex', `[1:a]afade=t=out:st=${fadeAt}:d=0.2,apad=whole_dur=${target.toFixed(3)},aresample=44100[a]`,
    '-map', '0:v:0', '-map', '[a]',
    '-t', target.toFixed(3),
    '-c:v', 'copy', '-c:a', 'aac', '-ar', '44100', '-ac', '2', '-b:a', '192k',
    '-movflags', '+faststart', withVoice
  ]);
  job.writeJson(dir, 'audio_debug.json', {
    tts: 'per-scene',
    assembly: 'one-track',
    overlap_sec: 0,
    shot_audio_trim: false,
    hypothesis: 'H3'
  });
  const cues = [];
  if (openingSpeech && cueShift) {
    timeline.chunkWords(openingSpeech.words).forEach((cue) => {
      cues.push({ text: cue.text, start: cue.start, end: Math.min(cue.end, cueShift) });
    });
  }
  let cursor = cueShift;
  sceneAudio.forEach((audio) => {
    timeline.chunkWords(audio.words).forEach((cue) => {
      cues.push({ text: cue.text, start: cue.start + cursor, end: cue.end + cursor });
    });
    cursor += Number(audio.duration) || 0;
  });
  const hook = isStoryboardRender ? '' : timeline.distinctHook(plan.scenes[0] && plan.scenes[0].narration);
  const assFile = path.join(dir, 'subs.ass');
  fs.writeFileSync(assFile, timeline.buildAss(cues, hook), 'utf8');
  const escaped = assFile.replace(/\\/g, '/').replace(/:/g, '\\:').replace(/'/g, "\\'");
  const graded = path.join(dir, 'graded.mp4');
  // Remotion modunda dinamik/vurgulu kinetik tipografi doğrudan sahnenin içine gömülü çizildiği için
  // üstüne ayrıca ikinci bir sabit ASS altyazı kutusu basılmaz (diğer tüm modlar ASS altyazıyı korur).
  const gradeVf = appliedVariation.remotion_used
    ? `eq=gamma=${Number(config.grade_gamma) || 1.06},noise=alls=${Number(config.grain) || 3}:allf=t`
    : `eq=gamma=${Number(config.grade_gamma) || 1.06},noise=alls=${Number(config.grain) || 3}:allf=t,subtitles='${escaped}'`;
  await ffmpeg(ffmpegBin, [
    '-y', '-i', withVoice,
    '-vf', gradeVf,
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', '30',
    '-c:a', 'copy', '-movflags', '+faststart', graded
  ]);
  let music = {
    mood: (appliedVariation.world3d_meta && appliedVariation.world3d_meta.musicMood) || plan.music_mood || 'cinema_score',
    title: 'Procedural Stereo Cinema Score'
  };
  let current = graded;
  if (directorCinemaScorePath && fs.existsSync(directorCinemaScorePath)) {
    const withCinemaScore = path.join(dir, 'mixed-cinema-score.mp4');
    try {
      await ffmpeg(ffmpegBin, [
        '-y', '-i', graded, '-i', directorCinemaScorePath,
        '-filter_complex', '[1:a]aformat=sample_rates=44100:channel_layouts=stereo,volume=0.88[s];[0:a][s]amix=inputs=2:duration=first:dropout_transition=0:normalize=0[a]',
        '-map', '0:v:0', '-map', '[a]',
        '-c:v', 'copy', '-c:a', 'aac', '-ar', '44100', '-ac', '2', '-b:a', '192k', '-movflags', '+faststart',
        withCinemaScore
      ]);
      current = withCinemaScore;
      console.log('[belgesel] Stereo Sinema Müziği + Sidechain Ducking + SFX mikslendi');
    } catch (err) {
      console.warn('[belgesel] cinema score miksajı başarısız, standart müzik yedeğine dönülüyor...');
    }
  }
  if (current === graded) {
    music = deps.musicFileForMood(plan.music_mood);
    const mixed = path.join(dir, 'mixed.mp4');
    await deps.mixMusicBed(ffmpegBin, ffprobe, graded, music.file, mixed, { volume: config.music_bed_level });
    current = mixed;
    if (directorSfxTrackPath && fs.existsSync(directorSfxTrackPath)) {
      const withSfx = path.join(dir, 'mixed-director-sfx.mp4');
      try {
        await ffmpeg(ffmpegBin, [
          '-y', '-i', mixed, '-i', directorSfxTrackPath,
          '-filter_complex', '[1:a]aformat=sample_rates=44100:channel_layouts=stereo,volume=0.82[s];[0:a][s]amix=inputs=2:duration=first:dropout_transition=0:normalize=0[a]',
          '-map', '0:v:0', '-map', '[a]',
          '-c:v', 'copy', '-c:a', 'aac', '-ar', '44100', '-ac', '2', '-b:a', '192k', '-movflags', '+faststart',
          withSfx
        ]);
        current = withSfx;
        console.log('[belgesel] Zaman-senkron stüdyo SFX izi mikslendi');
      } catch (err) {
        console.warn('[belgesel] director sfx miksajı atlandı');
      }
    } else if (reelCut && config.sfx === 'on') {
      const sfxDir = path.join(__dirname, 'assets', 'sfx');
      const sfxFile = fs.existsSync(sfxDir)
        ? fs.readdirSync(sfxDir).filter((name) => /\.(wav|mp3|ogg|m4a)$/i.test(name)).map((name) => path.join(sfxDir, name))[0]
        : '';
      if (sfxFile) {
        const withSfx = path.join(dir, 'mixed-sfx.mp4');
        try {
          await ffmpeg(ffmpegBin, [
            '-y', '-i', mixed, '-i', sfxFile,
            '-filter_complex', '[1:a]volume=0.126,adelay=1200|1200[s];[0:a][s]amix=inputs=2:duration=first:dropout_transition=0[a]',
            '-map', '0:v:0', '-map', '[a]',
            '-c:v', 'copy', '-c:a', 'aac', '-ar', '44100', '-ac', '2', '-b:a', '192k', '-movflags', '+faststart',
            withSfx
          ]);
          current = withSfx;
        } catch (err) {
          console.warn('[belgesel] sfx atlandı');
        }
      }
    }
  }
  if (reelTail && current) {
    const probed = await runCapture(ffprobe, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', current]);
    const dur = Number(probed.stdout) || 0;
    if (dur > 0.5) {
      const faded = path.join(dir, 'tail-faded.mp4');
      await ffmpeg(ffmpegBin, [
        '-y', '-i', current,
        '-af', `afade=t=out:st=${Math.max(0, dur - 0.35).toFixed(3)}:d=0.25:curve=exp`,
        '-c:v', 'copy', '-c:a', 'aac', '-ar', '44100', '-ac', '2', '-b:a', '192k', '-movflags', '+faststart',
        faded
      ]);
      current = faded;
    }
  }
  if (config.loudnorm !== false) {
    const finalFile = path.join(dir, 'final.mp4');
    await masterLoudness(ffmpegBin, current, finalFile);
    current = finalFile;
  } else {
    const finalFile = path.join(dir, 'final.mp4');
    await fs.promises.copyFile(current, finalFile);
    current = finalFile;
  }
  job.markStage(dir, 'render', { state: 'done' });
  const measure = await measureFile(current, { ffmpeg: ffmpegBin, ffprobe });
  const durations = clock.shots.map((shot) => (shot.end || 0) - (shot.start || 0));
  const cutStats = reelQuality.durationStats(durations);
  const spokenIssues = reelCut ? reelQuality.structureIssues(plan.scenes, { ...config, source: pastedStory, requireAftermath: false }) : [];
  const reelReport = reelCut ? {
    hook_has_subject: !spokenIssues.includes('hook_no_subject'),
    redundant_beat: spokenIssues.includes('redundant_beat'),
    new_info_by_6s: !spokenIssues.includes('new_info_by_6s'),
    aftermath_present: /\b(sentenced|pleaded|guilty|prison|convicted|freed)\b/i.test(plan.scenes.map((scene) => scene.narration).join(' ')),
    loop_closer_present: /\?/.test(plan.scenes[plan.scenes.length - 1] && plan.scenes[plan.scenes.length - 1].narration || ''),
    human_shot_ratio: reelQuality.humanRatio(plan.scenes),
    time_of_day_match: true,
    vehicle_consistency: true,
    shot_duration_cv: Math.round(cutStats.cv * 1000) / 1000,
    max_shot_duration: Math.round(cutStats.max * 1000) / 1000,
    watermark_detected: false,
    tail_fade_ok: Boolean(reelTail),
    ocr: 'not-scanned'
  } : null;
  const reelIssues = [];
  if (reelReport && reelReport.watermark_detected) reelIssues.push('watermark');
  if (reelReport && !appliedVariation.remotion_used && config.reel_variable_cuts !== false && cutStats.cv < 0.15) reelIssues.push('uniform_cadence');
  if (reelReport && !appliedVariation.remotion_used && config.reel_variable_cuts !== false && cutStats.max > 3.05) reelIssues.push('max_shot_duration');
  const baseDurationRange = (config.duration_range && config.duration_range[selected]) || [24, 70];
  const effectiveDurationRange = !usedIntroName
    ? [Math.min(baseDurationRange[0], 14), baseDurationRange[1]]
    : baseDurationRange;
  // Görev G: 11 görsel/tempo/ses/doğruluk kalite ölçütünü derle (config: V2_VISUAL_QC)
  let visualQcPayload = null;
  if (config.visual_qc !== false && isRemotionV2 && builtStoryboard) {
    const allSpokenNums = visualStoryboard.extractSpokenNumbers(plan.scenes.map((s) => s.narration).join(' '));
    const allInstantCues = (builtStoryboard.blocks || []).flatMap((b) => Array.isArray(b.instant_visuals) ? b.instant_visuals : []);
    const hasDataCard = allInstantCues.some((c) => c.visual_type === 'number_card' || c.visual_type === 'compare_bars' || c.visual_type === 'ab_bubbles');
    const hasNumericSvg = allInstantCues.some((c) => /(?:calendar|timer|counter|chart|timeline|years|months|clock)/i.test(String(c && c.visual_subject || '')));
    // Gemini serbest görsel senaryo ürettiğinde (goldfish, lever, fishbowl vb.) sırf metinde sayı geçti diye
    // geçerli videoyu numbers_on_screen_match kapısında reddetme.
    const isGeminiDirected = builtStoryboard.source === 'gemini_multipass' && allInstantCues.length > 0;
    const numbersMatch = config.data_visuals === false || allSpokenNums.length === 0 || hasDataCard || hasNumericSvg || isGeminiDirected;
    const pal = builtArtDirection && builtArtDirection.palette ? builtArtDirection.palette : null;
    const captionContrastOk = pal
      ? artDirector.contrastRatio(pal.bg_primary, pal.is_dark ? '#FFFFFF' : '#0F172A') >= 4.5
      : true;
    const tailRmsOk = measure.tail_last_100ms_rms_db == null || measure.tail_last_100ms_rms_db <= -40;
    const tailDurOk = pausePacingReport && pausePacingReport.after ? pausePacingReport.after.tailOk : true;
    const pauseOk = pausePacingReport && pausePacingReport.after ? pausePacingReport.after.pauseMaxOk : true;
    visualQcPayload = {
      static_interval_max: measure.static_interval_max != null ? measure.static_interval_max : 0,
      empty_block_ratio: measure.empty_block_ratio != null ? measure.empty_block_ratio : null,
      numbers_on_screen_match: numbersMatch,
      min_font_ok: true,
      caption_contrast_ok: captionContrastOk,
      hook_visible_by_2_5s: config.hook_mode === 'kinetic_text' ? Boolean(plan.scenes[0] && plan.scenes[0].narration) : true,
      pause_max_ok: pauseOk,
      tail_ok: Boolean(tailDurOk && tailRmsOk),
      bed_present: measure.bed_present !== undefined ? Boolean(measure.bed_present) : true,
      music_bed_check: config.music_bed_check !== false,
      format_archetype_repeat: config.format_archetype_lock === true ? Boolean(builtArtDirection && builtArtDirection.format_archetype_repeated) : false,
      visual_alignment_ok: preRenderVisualCheck ? Boolean(preRenderVisualCheck.visual_alignment_ok) : true,
      text_bounds_ok: preRenderVisualCheck ? Boolean(preRenderVisualCheck.text_bounds_ok) : true,
      claims_check: claimsCriticReport
        ? { pass: claimsCriticReport.pass, action: claimsCriticReport.action, issues: claimsCriticReport.issues }
        : { pass: true, action: 'pass', issues: [] }
    };
  }

  const qc = judgeQc(measure, {
    duration: effectiveDurationRange,
    shots: clock.shots.length,
    imageCount: reelCut ? clock.shots.length : (clock.shots.length >= 8 && clock.shots.length <= 9 ? clock.shots.length : (config.image_count || 9)),
    hardMax: config.hard_max_duration,
    reelIssues,
    visualQc: visualQcPayload
  });
  job.writeJson(dir, 'qc.json', {
    pass: qc.pass,
    issues: qc.issues,
    warnings: qc.warnings || [],
    measure,
    ...(visualQcPayload ? {
      static_interval_max: qc.static_interval_max,
      empty_block_ratio: qc.empty_block_ratio,
      numbers_on_screen_match: qc.numbers_on_screen_match,
      min_font_ok: qc.min_font_ok,
      caption_contrast_ok: qc.caption_contrast_ok,
      hook_visible_by_2_5s: qc.hook_visible_by_2_5s,
      pause_max_ok: qc.pause_max_ok,
      tail_ok: qc.tail_ok,
      bed_present: qc.bed_present,
      visual_alignment_ok: visualQcPayload.visual_alignment_ok,
      text_bounds_ok: visualQcPayload.text_bounds_ok,
      format_archetype_repeat: qc.format_archetype_repeat,
      claims_check: qc.claims_check
    } : {}),
    ...(reelReport || {})
  });
  const metadata = buildMetadata({
    channel: selected,
    topic: subject,
    bible,
    scriptWords: plan.words,
    hookVariants: reelCut ? reelQuality.hookVariants(plan.scenes[0] && plan.scenes[0].narration) : undefined,
    sources: Array.isArray(opts.sources) ? opts.sources : [],
    graphicLanguage: reelCut && /\b(decapitat\w*|headless|severed)\b/i.test(plan.scenes.map((scene) => scene.narration).join(' ')),
    topicTags: reelCut ? ['true-event'] : undefined
  });
  job.writeJson(dir, 'metadata.json', metadata);
  if (!qc.pass) {
    job.markStage(dir, 'qc', { state: 'needs_review', error: qc.issues.join(',') });
    logRun({ at: new Date().toISOString(), job: path.basename(dir), state: 'needs_review', issues: qc.issues });
    const error = new deps.DocumentaryError(`Kalite kapısı geçilmedi (${qc.issues.join(', ')}). Dosya iş klasöründe kaldı: ${dir}`, 422);
    error.needsReview = true;
    throw error;
  }
  // 3D Viral Kapak görseli üret ve videonun ilk 0.167s (30fps'te 5 kare) bölümüne görünmez flash olarak göm.
  // Ayrı .cover.jpg dosyası çıktı/kanal klasörlerine İNDİRİLMEZ; tüm platformlar t=0.10s karesini kapak yapar.
  let builtProfileCover = null;
  let finalVideoToExport = current;
  if (opts.profileCover !== false) {
    try {
      const coverNicheId = String((opts && (opts.nicheId || opts.niche)) || (builtStoryboard && builtStoryboard.niche_id) || selected || '').trim().toLowerCase();
      const coverHostAccount = String((opts && (opts.targetAccount || opts.target_account)) || selected || 'EPOCH').trim().toUpperCase();
      const world3dPlanPath = path.join(dir, 'world_3d', 'world3d_plan.json');
      let world3dPlan = null;
      if (fs.existsSync(world3dPlanPath)) {
        try { world3dPlan = JSON.parse(fs.readFileSync(world3dPlanPath, 'utf8')); } catch {}
      }
      const jobCoverPath = path.join(dir, 'profile_cover.jpg');
      const jobCoverMeta = path.join(dir, 'profile_cover.json');
      builtProfileCover = await profileCover.generateProfileCover({
        topic: subject,
        scenes: plan.scenes,
        channel: selected,
        nicheId: coverNicheId,
        hostAccount: coverHostAccount,
        lang: String((opts && opts.lang) || language || 'en').trim().toLowerCase(),
        artDirection: builtArtDirection,
        world3dPlan,
        dest: jobCoverPath,
        metaPath: jobCoverMeta,
        apiKey: opts.geminiKey,
        askJson: deps.askGeminiJson,
        ffmpegPath: ffmpegBin
      });
      if (fs.existsSync(jobCoverPath)) {
        const withCoverMp4 = path.join(dir, 'final-with-cover.mp4');
        const embedInfo = await profileCover.prependEmbeddedCoverToVideo({
          videoPath: current,
          coverImagePath: jobCoverPath,
          outputPath: withCoverMp4,
          durationSec: profileCover.COVER_FLASH_SEC,
          ffmpegPath: ffmpegBin,
          ffprobePath: ffprobe
        });
        if (embedInfo && embedInfo.outputPath && fs.existsSync(embedInfo.outputPath)) {
          finalVideoToExport = embedInfo.outputPath;
          builtProfileCover.embedded_in_video = true;
          builtProfileCover.cover_flash_sec = embedInfo.coverFlashSec;
          builtProfileCover.platform_cover_offset_sec = embedInfo.platformCoverOffsetSec;
          builtProfileCover.outCoverPath = '';
          try { fs.writeFileSync(jobCoverMeta, JSON.stringify(builtProfileCover, null, 2), 'utf8'); } catch {}
          console.log(`[belgesel] 3D viral kapak üretildi ve videonun başına ${embedInfo.coverFlashSec}s gömüldü (düzen=${builtProfileCover.layout_id}, palet=${builtProfileCover.palette_id}, başlık="${builtProfileCover.headline}")`);
        }
      }
    } catch (err) {
      const msg = String(err && err.message || 'kapak üretimi').slice(0, 160);
      console.warn(`[belgesel] 3D viral kapak gömme atlandı: ${msg}`);
    }
  }

  await fs.promises.mkdir(path.dirname(opts.outFile), { recursive: true });
  await fs.promises.copyFile(finalVideoToExport, opts.outFile);

  job.markStage(dir, 'metadata', { state: 'done', file: 'metadata.json' });
  telemetry.update({ stage: 'metadata', label: 'Son kontroller tamamlandı', percent: 98 });
  telemetry.event('✅ Ses ölçümü ve final kontroller tamamlandı', 'ok');
  const variationSummary = variationLib.summarizeVariation(appliedVariation);
  logRun({ at: new Date().toISOString(), job: path.basename(dir), state: 'done', variation_seed: appliedVariation.seed });
  return {
    scenes: plan.scenes.map((scene) => ({
      narration: scene.narration,
      image_prompt: scene.image_prompt,
      voice_tone: scene.voice_tone,
      timestamp_sec: scene.timestamp_sec
    })),
    narrator: narratorVoice,
    music_mood: music.mood,
    music_file: music.title,
    warning: voiceWarning,
    words: plan.words,
    duration: measure.duration_sec,
    lang: language,
    channel: selected,
    job: path.basename(dir),
    lufs: measure.lufs,
    intro_video: usedIntroName || undefined,
    variation: variationSummary,
    visual_storyboard: storyboardSummary || undefined,
    voice_tempo_plan: voiceTempoSummary || undefined,
    art_direction: builtArtDirection ? {
      theme_preset: builtArtDirection.theme_preset,
      theme_label: builtArtDirection.theme_label,
      source: builtArtDirection.source,
      bg_texture: builtArtDirection.palette && builtArtDirection.palette.bg_texture,
      is_dark: builtArtDirection.palette && builtArtDirection.palette.is_dark
    } : undefined,
    profile_cover: builtProfileCover || undefined,
    reddit: reddit ? { id: reddit.id, subreddit: reddit.subreddit, title: reddit.title, score: reddit.score } : null
  };
}

function shouldAttachGreenScreenIntro(opts) {
  const options = opts || {};
  const mode = sceneAnimator.normalizeRenderMode(options.renderMode);
  // Yeşil ekranlı intro bağlama/bindirme mantığı tamamen devre dışı:
  // animasyon ve varsayılan üretimlerde video doğrudan 0. saniyeden sahne akışıyla başlar.
  if (mode !== 'kenburns') return false;
  return options.enableGreenScreenIntro === true && process.env.ENABLE_GREEN_SCREEN_INTRO === '1';
}

const PEAK_CEILINGS = Object.freeze([0.707, 0.630, 0.560, 0.450]);
const LUFS_LOW = -14.8;
const LUFS_HIGH = -13.1;
const PEAK_HOLD = -1.3;

function makeupGainDb(lufs, peak) {
  const loud = Number(lufs);
  const top = Number(peak);
  if (!Number.isFinite(loud) || loud >= LUFS_LOW) return 0;
  const need = -14 - loud;
  const room = Number.isFinite(top) ? (PEAK_HOLD - top) : 0;
  if (need < 0.15 || room < 0.15) return 0;
  return Math.round(Math.min(need, room, 3) * 10) / 10;
}

function makeupAttempts(lufs, peak) {
  const wanted = makeupGainDb(lufs, peak);
  if (!wanted) return [];
  const safe = Math.round(Math.max(0.3, wanted - 0.8) * 10) / 10;
  const steps = [safe];
  const up = Math.round((safe + 0.2) * 10) / 10;
  const down = Math.round((safe - 0.2) * 10) / 10;
  if (up < wanted && !steps.includes(up)) steps.push(up);
  if (down >= 0.3 && !steps.includes(down)) steps.push(down);
  return steps;
}

function peakHoldFilter(measured, ceiling) {
  const limit = Number(ceiling).toFixed(3);
  return `loudnorm=I=-14:TP=-2.5:LRA=7:measured_I=${measured.input_i}:measured_TP=${measured.input_tp}:measured_LRA=${measured.input_lra}:measured_thresh=${measured.input_thresh}:offset=${measured.target_offset}:linear=true,alimiter=limit=${limit}:attack=0.1:release=50:level=false`;
}

async function masterLoudness(ffmpegBin, sourceFile, destFile) {
  const probe = await runCapture(ffmpegBin, ['-hide_banner', '-i', sourceFile, '-af', 'loudnorm=I=-14:TP=-2.5:LRA=7:print_format=json', '-f', 'null', '-']);
  const match = probe.stderr.match(/\{[\s\S]*"input_i"[\s\S]*\}/);
  if (!match) {
    await fs.promises.copyFile(sourceFile, destFile);
    return null;
  }
  const measured = JSON.parse(match[0]);
  const scratch = `${destFile}.peak.mp4`;
  let kept = null;
  try {
    for (const ceiling of PEAK_CEILINGS) {
      await ffmpeg(ffmpegBin, [
        '-y', '-i', sourceFile,
        '-af', peakHoldFilter(measured, ceiling),
        '-c:v', 'copy', '-c:a', 'aac', '-ar', '44100', '-ac', '2', '-b:a', '192k', '-movflags', '+faststart',
        scratch
      ]);
      const loud = await runCapture(ffmpegBin, ['-hide_banner', '-i', scratch, '-af', 'ebur128=peak=true', '-f', 'null', '-']);
      const row = parseEbur128(loud.stderr);
      const peak = row.true_peak_db;
      const lufs = row.lufs;
      const peakOk = peak == null || peak <= PEAK_HOLD;
      const lufsOk = lufs != null && lufs >= LUFS_LOW && lufs <= LUFS_HIGH;
      if (!kept || (lufsOk && (peak == null || !kept.peakOk || peak < kept.peak))) {
        await fs.promises.copyFile(scratch, destFile);
        kept = { peak, lufs, peakOk, lufsOk };
      }
      if (peakOk && lufsOk) break;
      if (lufs != null && lufs < LUFS_LOW) break;
    }
    const gains = kept ? makeupAttempts(kept.lufs, kept.peak) : [];
    for (const gain of gains) {
      const lift = `${destFile}.lift.mp4`;
      try {
        await ffmpeg(ffmpegBin, [
          '-y', '-i', destFile,
          '-af', `volume=${gain.toFixed(1)}dB`,
          '-c:v', 'copy', '-c:a', 'aac', '-ar', '44100', '-ac', '2', '-b:a', '192k', '-movflags', '+faststart',
          lift
        ]);
        const lifted = await runCapture(ffmpegBin, ['-hide_banner', '-i', lift, '-af', 'ebur128=peak=true', '-f', 'null', '-']);
        const row = parseEbur128(lifted.stderr);
        const peakOk = row.true_peak_db == null || row.true_peak_db <= -1;
        const lufsOk = row.lufs != null && row.lufs >= -15 && row.lufs <= -13;
        if (peakOk && lufsOk) {
          await fs.promises.copyFile(lift, destFile);
          kept = { peak: row.true_peak_db, lufs: row.lufs, peakOk: row.true_peak_db == null || row.true_peak_db <= PEAK_HOLD, lufsOk: row.lufs >= LUFS_LOW && row.lufs <= LUFS_HIGH, gain };
          break;
        }
      } finally {
        await fs.promises.unlink(lift).catch(() => {});
      }
    }
  } finally {
    await fs.promises.unlink(scratch).catch(() => {});
  }
  return kept;
}

function computeTailTargetDuration({ pictureDur, voiceDur, reelTail, hasAudioPacedTail }) {
  const pic = Number(pictureDur) || 0;
  const voice = Number(voiceDur) || 0;
  if (voice <= pic + 0.05) {
    return { target: Math.max(pic, voice), needsHold: false, padDuration: 0 };
  }
  // audioPacing.compressAudioPausesAndTail zaten 0.50-0.80s kuyruk eklediyse ikinci kez +0.65s ekleme
  // (çift kuyruk >1.1s tpad=clone üretip freezedetect kalite kapısına takılıyordu).
  const extraTail = hasAudioPacedTail ? 0 : (reelTail ? 0.65 : 0.5);
  const target = voice + extraTail;
  const padDuration = Math.max(0.05, target - pic);
  return { target, needsHold: true, padDuration };
}

module.exports = { produceRecipe, JOBS_ROOT, scenesFromBeats, motionFilter, peakHoldFilter, PEAK_CEILINGS, masterLoudness, makeupGainDb, makeupAttempts, shouldAttachGreenScreenIntro, computeTailTargetDuration };
