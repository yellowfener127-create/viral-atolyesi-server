function judgeQc(measure, options) {
  const row = measure || {};
  const opts = options || {};
  const range = opts.duration || [24, 70];
  const issues = [];
  const warnings = [];
  if (row.width !== 1080 || row.height !== 1920) issues.push('resolution');
  if (!(Math.abs((Number(row.fps) || 0) - 30) <= 0.5)) issues.push('fps');
  const duration = Number(row.duration_sec) || 0;
  if (duration < range[0] || duration > range[1]) issues.push('duration');
  if (!row.has_audio) issues.push('audio');
  if (row.lufs == null || row.lufs < -15 || row.lufs > -13) issues.push('lufs');
  if (row.true_peak_db != null && row.true_peak_db > -1) issues.push('true_peak');
  if (row.leading_silence_sec != null && row.leading_silence_sec > 0.3) issues.push('leading_silence');
  if (row.black_events) issues.push('black');
  if (row.freeze_events) issues.push('freeze');
  const hardMax = Number(opts.hardMax) || 0;
  if (hardMax && duration > hardMax) issues.push('hard_max');
  const shots = Number(opts.shots) || 0;
  const imageCount = Number(opts.imageCount) || 9;
  if (shots && shots !== imageCount) issues.push('shot_count');
  (Array.isArray(opts.reelIssues) ? opts.reelIssues : []).forEach((item) => {
    if (item && !issues.includes(item)) issues.push(item);
  });

  // Görev G: Gelişmiş görsel, tempo, ses ve doğruluk kalite alanları (config: V2_VISUAL_QC)
  let visualFields = null;
  if (opts.visualQc && typeof opts.visualQc === 'object') {
    const vq = opts.visualQc;
    const staticMax = vq.static_interval_max != null ? Number(vq.static_interval_max) : (row.static_interval_max != null ? Number(row.static_interval_max) : null);
    const emptyRatio = vq.empty_block_ratio != null ? Number(vq.empty_block_ratio) : (row.empty_block_ratio != null ? Number(row.empty_block_ratio) : null);
    const numbersOk = vq.numbers_on_screen_match !== undefined ? Boolean(vq.numbers_on_screen_match) : true;
    const minFontOk = vq.min_font_ok !== undefined ? Boolean(vq.min_font_ok) : true;
    const captionContrastOk = vq.caption_contrast_ok !== undefined ? Boolean(vq.caption_contrast_ok) : true;
    const hookVisible = vq.hook_visible_by_2_5s !== undefined ? Boolean(vq.hook_visible_by_2_5s) : true;
    const pauseMaxOk = vq.pause_max_ok !== undefined ? Boolean(vq.pause_max_ok) : true;
    const tailOk = vq.tail_ok !== undefined ? Boolean(vq.tail_ok) : true;
    const bedPresent = vq.bed_present !== undefined
      ? Boolean(vq.bed_present)
      : (row.bed_present !== undefined ? Boolean(row.bed_present) : true);
    const formatRepeat = Boolean(vq.format_archetype_repeat);
    const claimsCheck = vq.claims_check && typeof vq.claims_check === 'object'
      ? vq.claims_check
      : { pass: true, action: 'pass', issues: [] };

    if (staticMax != null && Number.isFinite(staticMax) && staticMax > 3.0) issues.push('static_interval_max');
    if (emptyRatio != null && Number.isFinite(emptyRatio) && vq.max_empty_block_ratio != null && emptyRatio > Number(vq.max_empty_block_ratio)) {
      issues.push('empty_block_ratio');
    }
    if (!numbersOk) issues.push('numbers_on_screen_match');
    if (!minFontOk) issues.push('min_font_ok');
    if (!captionContrastOk) issues.push('caption_contrast_ok');
    if (!hookVisible) issues.push('hook_visible_by_2_5s');
    if (!pauseMaxOk) issues.push('pause_max_ok');
    if (!tailOk) issues.push('tail_ok');
    if (formatRepeat) issues.push('format_archetype_repeat');

    if (vq.music_bed_check !== false && !bedPresent) {
      warnings.push('music_bed_missing_or_quiet');
      if (vq.strict_bed_gate === true) issues.push('bed_present');
    }
    if (claimsCheck.pass === false) {
      if (claimsCheck.action === 'warn_only') {
        warnings.push(`claims_warn:${(claimsCheck.issues || []).map((i) => i.type || i).join(',')}`);
      } else {
        issues.push('claims_check');
      }
    }

    visualFields = {
      static_interval_max: staticMax,
      empty_block_ratio: emptyRatio,
      numbers_on_screen_match: numbersOk,
      min_font_ok: minFontOk,
      caption_contrast_ok: captionContrastOk,
      hook_visible_by_2_5s: hookVisible,
      pause_max_ok: pauseMaxOk,
      tail_ok: tailOk,
      bed_present: bedPresent,
      format_archetype_repeat: formatRepeat,
      claims_check: claimsCheck
    };
  }

  return {
    pass: issues.length === 0,
    issues,
    warnings,
    ...(visualFields || {})
  };
}

module.exports = { judgeQc };
