'use strict';

/**
 * Ses duraksama sıkıştırma, tutarlı kuyruk (0.5-0.8 sn) ve son 100ms fade-out (<= -40 dBFS) modülü.
 * - Politika:
 *   * Cümle ortası boşluk <= 0.45 sn (aşanlar targetMidGap=0.32 sn'ye sıkıştırılır)
 *   * Cümle sonu boşluk 0.35-0.60 sn (aşanlar targetSentenceGap=0.48 sn'ye sıkıştırılır)
 *   * Son kelimeden sonra kuyruk 0.50-0.80 sn (hedef 0.65 sn) + son 0.25 sn üstel fade-out
 * - words[] zaman damgalarını %100 birebir kelime sırasıyla yeniden hesaplar (coverage.json bozulmaz).
 */

const fs = require('fs');
const { spawn } = require('child_process');

const MAX_MID_SENTENCE_GAP_SEC = 0.45;
const TARGET_MID_SENTENCE_GAP_SEC = 0.32;
const MIN_SENTENCE_END_GAP_SEC = 0.35;
const MAX_SENTENCE_END_GAP_SEC = 0.60;
const TARGET_SENTENCE_END_GAP_SEC = 0.48;
const MIN_TAIL_SEC = 0.50;
const MAX_TAIL_SEC = 0.80;
const TARGET_TAIL_SEC = 0.65;

function round3(n) {
  return Math.round((Number(n) || 0) * 1000) / 1000;
}

function isSentenceEndingWord(word) {
  return /[.!?…]["'”’)\]]*$/.test(String(word || '').trim());
}

function analyzeAudioPausesAndTail(words, totalDuration) {
  const list = Array.isArray(words) ? words : [];
  let maxMidGap = 0;
  let maxSentenceGap = 0;
  const excessiveGaps = [];
  for (let i = 1; i < list.length; i++) {
    const prevEnd = Number(list[i - 1].end) || 0;
    const curStart = Number(list[i].start) || 0;
    const gap = Math.max(0, curStart - prevEnd);
    const isEnd = isSentenceEndingWord(list[i - 1].word);
    if (isEnd) {
      if (gap > maxSentenceGap) maxSentenceGap = gap;
      if (gap > MAX_SENTENCE_END_GAP_SEC) {
        excessiveGaps.push({ index: i, type: 'sentence_end', gap: round3(gap), after: list[i - 1].word, before: list[i].word });
      }
    } else {
      if (gap > maxMidGap) maxMidGap = gap;
      if (gap > MAX_MID_SENTENCE_GAP_SEC) {
        excessiveGaps.push({ index: i, type: 'mid_sentence', gap: round3(gap), after: list[i - 1].word, before: list[i].word });
      }
    }
  }
  const lastEnd = list.length ? (Number(list[list.length - 1].end) || 0) : 0;
  const dur = Number(totalDuration) || lastEnd;
  const tailSec = Math.max(0, dur - lastEnd);
  return {
    maxMidGapSec: round3(maxMidGap),
    maxSentenceGapSec: round3(maxSentenceGap),
    tailSec: round3(tailSec),
    pauseMaxOk: maxMidGap <= MAX_MID_SENTENCE_GAP_SEC + 0.005 && maxSentenceGap <= MAX_SENTENCE_END_GAP_SEC + 0.005,
    tailOk: tailSec >= MIN_TAIL_SEC - 0.01 && tailSec <= MAX_TAIL_SEC + 0.01,
    excessiveGaps
  };
}

/**
 * Kelime dizisi ve toplam ses süresine göre duraklama sıkıştırma + kuyruk normalizasyon planı üretir.
 * Saf fonksiyondur (mock/birim testlerde FFmpeg olmadan test edilebilir).
 */
function planPauseCompression(words, totalDuration, opts) {
  const options = opts || {};
  const maxMid = Number(options.maxMidGapSec) || MAX_MID_SENTENCE_GAP_SEC;
  const targetMid = Number(options.targetMidGapSec) || TARGET_MID_SENTENCE_GAP_SEC;
  const maxSent = Number(options.maxSentenceGapSec) || MAX_SENTENCE_END_GAP_SEC;
  const targetSent = Number(options.targetSentenceGapSec) || TARGET_SENTENCE_END_GAP_SEC;
  const targetTail = Math.max(MIN_TAIL_SEC, Math.min(MAX_TAIL_SEC, Number(options.targetTailSec) || TARGET_TAIL_SEC));

  const srcWords = Array.isArray(words) ? words : [];
  if (!srcWords.length) {
    return {
      segments: [],
      words: [],
      totalDuration: round3(Number(totalDuration) || 0),
      compressedCount: 0,
      before: analyzeAudioPausesAndTail([], totalDuration),
      after: analyzeAudioPausesAndTail([], totalDuration)
    };
  }

  const before = analyzeAudioPausesAndTail(srcWords, totalDuration);
  const segments = [];
  const nextWords = [];
  // İlk kelimenin önünde en az 50ms doğal giriş payı bırak (ilk hece asla kırpılmasın)
  let segStart = Math.max(0, (Number(srcWords[0].start) || 0) - 0.05);
  let segWordIndices = [0];
  let outCursor = 0;
  let compressedCount = 0;

  const flushSegment = (segEnd, padAfter) => {
    const cleanStart = Math.max(0, round3(segStart));
    const cleanEnd = Math.max(cleanStart + 0.04, round3(segEnd));
    const cleanPad = Math.max(0, round3(padAfter));
    const delta = outCursor - cleanStart;
    for (const wi of segWordIndices) {
      const w = srcWords[wi];
      nextWords[wi] = Object.assign({}, w, {
        start: round3(Math.max(0, (Number(w.start) || 0) + delta)),
        end: round3(Math.max(0.01, (Number(w.end) || 0) + delta))
      });
    }
    segments.push({ start: cleanStart, end: cleanEnd, padAfter: cleanPad });
    outCursor = round3(outCursor + (cleanEnd - cleanStart) + cleanPad);
  };

  for (let i = 1; i < srcWords.length; i++) {
    const prevEnd = Number(srcWords[i - 1].end) || 0;
    const curStart = Number(srcWords[i].start) || prevEnd;
    const gap = Math.max(0, curStart - prevEnd);
    const sentenceEnd = isSentenceEndingWord(srcWords[i - 1].word);
    const limit = sentenceEnd ? maxSent : maxMid;
    const targetGap = sentenceEnd ? targetSent : targetMid;

    if (gap > limit) {
      // Fazla sessizliği kırp: önceki kelimenin sonuna +0.06 sn doğal çıkış payı ve
      // sonraki kelimenin başına -0.045 sn ön pay bırak (ilk hece kırpılmasın!)
      const breathTail = Math.min(0.06, gap * 0.25);
      const preRoll = Math.min(0.045, Math.max(0.02, gap * 0.22));
      const cutAt = prevEnd + breathTail;
      const padAfter = Math.max(0.02, targetGap - breathTail - preRoll);
      flushSegment(cutAt, padAfter);
      segStart = Math.max(cutAt, curStart - preRoll);
      segWordIndices = [i];
      compressedCount++;
    } else {
      segWordIndices.push(i);
    }
  }

  // Son parça + tutarlı kuyruk (0.50-0.80 sn, varsayılan 0.65 sn)
  const lastWordEnd = Number(srcWords[srcWords.length - 1].end) || 0;
  const rawDur = Math.max(lastWordEnd, Number(totalDuration) || lastWordEnd);
  const naturalTail = Math.min(0.12, Math.max(0, rawDur - lastWordEnd));
  const finalEnd = Math.min(rawDur, lastWordEnd + naturalTail);
  const padTail = Math.max(0, targetTail - naturalTail);
  flushSegment(finalEnd, padTail);

  const after = analyzeAudioPausesAndTail(nextWords, outCursor);
  return {
    segments,
    words: nextWords,
    totalDuration: round3(outCursor),
    compressedCount,
    before,
    after
  };
}

function runFfmpeg(bin, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(bin, args, { windowsHide: true });
    let stderr = '';
    child.stderr.on('data', (c) => { stderr += c.toString(); });
    child.on('error', reject);
    child.on('close', (code) => {
      if (code === 0) resolve(stderr);
      else reject(new Error(stderr.trim().slice(-400) || `ffmpeg exit ${code}`));
    });
  });
}

/**
 * Birleştirilmiş narration.mp3 üzerinde uzun boşlukları sıkıştırır, tutarlı 0.5-0.8 sn kuyruk ekler
 * ve son 0.25 sn'de üstel fade-out uygular (son 100ms RMS <= -40 dBFS).
 */
async function compressAudioPausesAndTail(ffmpegBin, srcAudio, words, totalDuration, destAudio, opts) {
  const plan = planPauseCompression(words, totalDuration, opts);
  if (!plan.segments.length) {
    if (srcAudio !== destAudio) await fs.promises.copyFile(srcAudio, destAudio);
    return plan;
  }

  const segs = plan.segments;
  const filters = [];
  if (segs.length === 1) {
    const s = segs[0];
    const fadeStart = Math.max(0, plan.totalDuration - 0.25);
    filters.push(
      `[0:a]atrim=start=${s.start.toFixed(3)}:end=${s.end.toFixed(3)},asetpts=PTS-STARTPTS,apad=pad_dur=${s.padAfter.toFixed(3)},afade=t=out:st=${fadeStart.toFixed(3)}:d=0.25:curve=exp,aresample=44100[out]`
    );
  } else {
    filters.push(`[0:a]asplit=${segs.length}${segs.map((_, i) => `[s${i}]`).join('')}`);
    segs.forEach((s, i) => {
      const segDur = Math.max(0.04, s.end - s.start);
      const microIn = i > 0 ? ',afade=t=in:st=0:d=0.008' : '';
      const microOut = (i < segs.length - 1 && segDur > 0.03)
        ? `,afade=t=out:st=${Math.max(0, segDur - 0.008).toFixed(3)}:d=0.008`
        : '';
      filters.push(
        `[s${i}]atrim=start=${s.start.toFixed(3)}:end=${s.end.toFixed(3)},asetpts=PTS-STARTPTS${microIn}${microOut},apad=pad_dur=${s.padAfter.toFixed(3)}[p${i}]`
      );
    });
    const fadeStart = Math.max(0, plan.totalDuration - 0.25);
    filters.push(
      `${segs.map((_, i) => `[p${i}]`).join('')}concat=n=${segs.length}:v=0:a=1,afade=t=out:st=${fadeStart.toFixed(3)}:d=0.25:curve=exp,aresample=44100[out]`
    );
  }

  await runFfmpeg(ffmpegBin, [
    '-y', '-i', srcAudio,
    '-filter_complex', filters.join(';'),
    '-map', '[out]',
    '-c:a', 'libmp3lame', '-b:a', '192k',
    destAudio
  ]);
  return plan;
}

/**
 * Sıkıştırılmış global words[] dizisini ve toplam ses süresini kullanarak
 * sceneAudio[] içindeki her sahnenin süre ve yerel kelime zamanlamalarını yeniden hizalar.
 * Böylece Remotion blok başlangıç/bitişleri, altyazılar ve toplam video süresi
 * narration-paced.mp3 ile 0.00s kayma ile birebir örtüşür.
 */
function remapSceneAudioFromPacedWords(sceneAudio, pacedWords, totalDuration) {
  const list = Array.isArray(sceneAudio) ? sceneAudio : [];
  const words = Array.isArray(pacedWords) ? pacedWords : [];
  if (!list.length) return [];
  const grouped = list.map(() => []);
  let fallbackCursor = 0;
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    let scIdx = Number.isInteger(w && w.sceneIndex) ? w.sceneIndex : -1;
    if (scIdx < 0 || scIdx >= list.length) {
      while (fallbackCursor < list.length - 1 && grouped[fallbackCursor].length >= ((list[fallbackCursor].words && list[fallbackCursor].words.length) || 0)) {
        fallbackCursor++;
      }
      scIdx = fallbackCursor;
    }
    grouped[scIdx].push(w);
  }

  const lastGlobalEnd = words.length ? (Number(words[words.length - 1].end) || 0) : 0;
  const finalTotal = Math.max(lastGlobalEnd + 0.05, Number(totalDuration) || lastGlobalEnd);

  const starts = new Array(list.length).fill(0);
  for (let i = 1; i < list.length; i++) {
    const prevWords = grouped[i - 1];
    const curWords = grouped[i];
    const prevEnd = prevWords.length ? (Number(prevWords[prevWords.length - 1].end) || starts[i - 1] + 0.25) : (starts[i - 1] + 0.25);
    const curStart = curWords.length ? (Number(curWords[0].start) || prevEnd) : prevEnd;
    // Görsel geçişi yeni cümlenin ilk kelimesinden hemen önce (en fazla 35ms önce) olsun:
    // ne geç kalsın ne de önceki cümlenin son kelimesini ortadan kessin!
    const mid = curStart > prevEnd
      ? Math.max(prevEnd, curStart - Math.min(0.035, (curStart - prevEnd) * 0.5))
      : curStart;
    starts[i] = round3(Math.max(starts[i - 1] + 0.15, Math.min(finalTotal - 0.15 * (list.length - i), mid)));
  }

  return list.map((sc, i) => {
    const segStart = starts[i];
    const segEnd = i === list.length - 1 ? round3(finalTotal) : starts[i + 1];
    const dur = round3(Math.max(0.2, segEnd - segStart));
    const localWords = grouped[i].map((w) => {
      const s = round3(Math.max(0, (Number(w.start) || segStart) - segStart));
      const e = round3(Math.max(s + 0.01, (Number(w.end) || (segStart + s + 0.05)) - segStart));
      return { word: w.word, start: s, end: e };
    });
    return Object.assign({}, sc, {
      duration: dur,
      words: localWords
    });
  });
}

module.exports = {
  MAX_MID_SENTENCE_GAP_SEC,
  TARGET_MID_SENTENCE_GAP_SEC,
  MIN_SENTENCE_END_GAP_SEC,
  MAX_SENTENCE_END_GAP_SEC,
  TARGET_SENTENCE_END_GAP_SEC,
  MIN_TAIL_SEC,
  MAX_TAIL_SEC,
  TARGET_TAIL_SEC,
  isSentenceEndingWord,
  analyzeAudioPausesAndTail,
  planPauseCompression,
  compressAudioPausesAndTail,
  remapSceneAudioFromPacedWords
};
