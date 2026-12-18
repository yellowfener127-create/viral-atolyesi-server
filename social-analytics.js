/**
 * Sosyal Medya Son 5 Video Analiz Motoru (YouTube, Instagram, Facebook).
 * Her mecra için son 5 videonun izlenme, beğeni, yorum, abone/takipçi getirisi,
 * izleyici elde tutma / kaydırma saniyesi (drop-off) ve ülke dağılımını çeker.
 */

const socialAccounts = require('./social-accounts');

const CACHE_TTL_MS = 60 * 1000;
const analyticsCache = new Map();

const COUNTRY_FALLBACK_TR = {
  TR: 'Türkiye',
  US: 'Amerika Birleşik Devletleri',
  GB: 'Birleşik Krallık',
  DE: 'Almanya',
  FR: 'Fransa',
  NL: 'Hollanda',
  CA: 'Kanada',
  AU: 'Avustralya',
  IN: 'Hindistan',
  BR: 'Brezilya',
  MX: 'Meksika',
  ES: 'İspanya',
  IT: 'İtalya',
  PL: 'Polonya',
  ID: 'Endonezya',
  PH: 'Filipinler',
  JP: 'Japonya',
  KR: 'Güney Kore',
  SA: 'Suudi Arabistan',
  AE: 'Birleşik Arap Emirlikleri',
  AZ: 'Azerbaycan',
  RU: 'Rusya',
  PK: 'Pakistan',
  EG: 'Mısır'
};

let regionDisplayNames = null;
try {
  if (typeof Intl !== 'undefined' && typeof Intl.DisplayNames === 'function') {
    regionDisplayNames = new Intl.DisplayNames(['tr'], { type: 'region' });
  }
} catch {}

function clearAnalyticsCache() {
  analyticsCache.clear();
}

function round1(val) {
  const n = Number(val);
  return Number.isFinite(n) ? Math.round(n * 10) / 10 : 0;
}

function toInt(val) {
  const n = Number(val);
  return Number.isFinite(n) ? Math.round(n) : 0;
}

function parseIsoDurationSec(iso) {
  const m = String(iso || '').match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/i);
  if (!m) return 0;
  const h = Number(m[1] || 0);
  const min = Number(m[2] || 0);
  const sec = Number(m[3] || 0);
  return h * 3600 + min * 60 + sec;
}

function countryCodeToFlag(code) {
  const cc = String(code || '').trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(cc)) return '🌍';
  const base = 0x1F1E6;
  return String.fromCodePoint(
    base + (cc.charCodeAt(0) - 65),
    base + (cc.charCodeAt(1) - 65)
  );
}

function getCountryNameTr(code) {
  const raw = String(code || '').trim().toUpperCase();
  if (!raw) return 'Bilinmeyen';
  if (/^[A-Z]{2}$/.test(raw) && regionDisplayNames) {
    try {
      const label = regionDisplayNames.of(raw);
      if (label && label !== raw) return label;
    } catch {}
  }
  return COUNTRY_FALLBACK_TR[raw] || raw;
}

function normalizeMsOrSec(val, durationSec = 0) {
  const n = Number(val);
  if (!Number.isFinite(n) || n <= 0) return 0;
  const secThreshold = Math.max(200, (Number(durationSec) || 60) * 2.5);
  return n > secThreshold ? round1(n / 1000) : round1(n);
}

/**
 * İzleyici elde tutma eğrisinden ilk 3 sn elde tutma, %50 geçişi ve en sert kaydırma saniyesini çıkarır.
 */
function analyzeRetentionCurve(rawPoints, durationSec = 0, avgWatchSec = 0) {
  const dur = Math.max(0, Number(durationSec) || 0);
  const cleaned = (Array.isArray(rawPoints) ? rawPoints : [])
    .map((p) => ({
      ratio: Number(p && p.ratio),
      watchRatio: Number(p && p.watchRatio)
    }))
    .filter((p) => Number.isFinite(p.ratio) && p.ratio >= 0 && p.ratio <= 1.01 && Number.isFinite(p.watchRatio) && p.watchRatio >= 0)
    .sort((a, b) => a.ratio - b.ratio);

  const points = cleaned.map((p) => {
    const ratio = Math.max(0, Math.min(1, p.ratio));
    const pct = round1(p.watchRatio * 100);
    const sec = dur > 0 ? round1(ratio * dur) : round1(ratio * 100);
    return { ratio: round1(ratio * 10) / 10, exactRatio: ratio, sec, pct };
  });

  if (!points.length) {
    const fallbackSec = avgWatchSec > 0 ? round1(avgWatchSec) : null;
    return {
      points: [],
      hook3sPct: null,
      hook3sSwipeAwayPct: null,
      dropOffSec: fallbackSec,
      dropOffDropPct: null,
      dropOffRemainingPct: null,
      dropOffSource: fallbackSec != null ? 'avg_watch' : 'none',
      halfRetentionSec: null
    };
  }

  // İlk 3 sn (veya kısa videolarda %20) elde tutma
  const targetHookSec = dur > 0 ? Math.min(3, Math.max(1, dur * 0.2)) : null;
  let hookPoint = points[0];
  let bestHookDiff = Infinity;
  for (const pt of points) {
    const diff = targetHookSec != null
      ? Math.abs(pt.sec - targetHookSec)
      : Math.abs(pt.exactRatio - 0.1);
    if (diff < bestHookDiff) {
      bestHookDiff = diff;
      hookPoint = pt;
    }
  }
  const hook3sPct = round1(hookPoint.pct);
  const hook3sSwipeAwayPct = Math.max(0, round1(100 - hook3sPct));

  // %50 sınırını ilk kez aşağı geçiş saniyesi
  let halfRetentionSec = null;
  let seenAbove50 = false;
  for (const pt of points) {
    if (pt.pct > 50) seenAbove50 = true;
    else if (seenAbove50 && pt.pct <= 50 && pt.exactRatio > 0) {
      halfRetentionSec = dur > 0 ? pt.sec : round1(pt.exactRatio * 100);
      break;
    }
  }

  // En keskin kaydırma (drop-off) kırılma noktası: final bitişini hariç tut (ratio <= 0.88)
  let maxDrop = 0;
  let dropCandidate = null;
  for (let i = 1; i < points.length; i++) {
    const curr = points[i];
    if (curr.exactRatio > 0.88) continue;
    if (dur > 0 && curr.sec < 0.8) continue;
    if (dur <= 0 && curr.exactRatio < 0.04) continue;

    const lookbackStart = Math.max(0, i - 2);
    for (let j = lookbackStart; j < i; j++) {
      const prev = points[j];
      const drop = prev.pct - curr.pct;
      if (drop > maxDrop) {
        maxDrop = drop;
        dropCandidate = { sec: dur > 0 ? curr.sec : null, ratio: curr.exactRatio, drop: round1(drop), remaining: curr.pct };
      }
    }
  }

  const normalizedPoints = points.map((p) => ({ ratio: p.exactRatio, sec: p.sec, pct: p.pct }));

  if (dropCandidate && maxDrop >= 2.5 && dropCandidate.sec != null) {
    return {
      points: normalizedPoints,
      hook3sPct,
      hook3sSwipeAwayPct,
      dropOffSec: dropCandidate.sec,
      dropOffDropPct: dropCandidate.drop,
      dropOffRemainingPct: dropCandidate.remaining,
      dropOffSource: 'retention_curve',
      halfRetentionSec
    };
  }

  const fallbackSec = avgWatchSec > 0 ? round1(avgWatchSec) : halfRetentionSec;
  return {
    points: normalizedPoints,
    hook3sPct,
    hook3sSwipeAwayPct,
    dropOffSec: fallbackSec,
    dropOffDropPct: null,
    dropOffRemainingPct: null,
    dropOffSource: avgWatchSec > 0 ? 'avg_watch' : (halfRetentionSec != null ? 'half_retention' : 'none'),
    halfRetentionSec
  };
}

function buildTopCountriesSummary(videos, limit = 6) {
  const agg = new Map();
  for (const v of videos) {
    for (const c of (v.countries || [])) {
      const code = String(c.code || '').toUpperCase();
      if (!code) continue;
      const cur = agg.get(code) || { code, name: c.name || getCountryNameTr(code), flag: c.flag || countryCodeToFlag(code), views: 0 };
      cur.views += Number(c.views) || 0;
      agg.set(code, cur);
    }
  }
  const rows = Array.from(agg.values()).sort((a, b) => b.views - a.views).slice(0, limit);
  const total = rows.reduce((s, r) => s + r.views, 0);
  return rows.map((r) => ({
    ...r,
    sharePct: total > 0 ? round1((r.views / total) * 100) : 0
  }));
}

function buildSummaryFromVideos(videos, topCountriesFallback = [], countryScope = 'video') {
  const count = videos.length;
  const totalViews = videos.reduce((s, v) => s + (Number(v.views) || 0), 0);
  const totalLikes = videos.reduce((s, v) => s + (Number(v.likes) || 0), 0);
  const totalComments = videos.reduce((s, v) => s + (Number(v.comments) || 0), 0);
  const totalShares = videos.reduce((s, v) => s + (Number(v.shares) || 0), 0);
  const totalSaves = videos.reduce((s, v) => s + (Number(v.saves) || 0), 0);
  const subscribersGained = videos.reduce((s, v) => s + (Number(v.subscribersGained) || 0), 0);
  const netSubscribers = videos.reduce((s, v) => s + (Number(v.netSubscribers != null ? v.netSubscribers : v.subscribersGained) || 0), 0);

  const watchSecs = videos.map((v) => Number(v.avgWatchSec)).filter((n) => Number.isFinite(n) && n > 0);
  const watchPcts = videos.map((v) => Number(v.avgWatchPct)).filter((n) => Number.isFinite(n) && n > 0);
  const dropOffSecs = videos.map((v) => Number(v.dropOffSec)).filter((n) => Number.isFinite(n) && n > 0);

  const topFromVideos = buildTopCountriesSummary(videos, 6);
  const topCountries = topFromVideos.length ? topFromVideos : topCountriesFallback;

  return {
    videoCount: count,
    totalViews,
    totalLikes,
    totalComments,
    totalShares,
    totalSaves,
    subscribersGained,
    netSubscribers,
    avgWatchSec: watchSecs.length ? round1(watchSecs.reduce((a, b) => a + b, 0) / watchSecs.length) : null,
    avgWatchPct: watchPcts.length ? round1(watchPcts.reduce((a, b) => a + b, 0) / watchPcts.length) : null,
    avgDropOffSec: dropOffSecs.length ? round1(dropOffSecs.reduce((a, b) => a + b, 0) / dropOffSecs.length) : null,
    topCountries,
    countryScope: topFromVideos.length ? countryScope : (topCountriesFallback.length ? 'account' : countryScope)
  };
}

async function fetchJsonSafe(doFetch, url, options = {}) {
  const res = await doFetch(url, {
    ...options,
    signal: options.signal || AbortSignal.timeout(20000)
  });
  const json = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, json };
}

function classifyYouTubeAnalyticsError(status, json) {
  const errObj = (json && json.error) || {};
  const msg = String(errObj.message || '');
  const reasons = Array.isArray(errObj.errors) ? errObj.errors.map((e) => String(e.reason || '')).join(',') : '';
  const joined = `${msg} ${reasons}`;

  if (/SERVICE_DISABLED|accessNotConfigured|has not been used|is disabled/i.test(joined)) {
    return {
      level: 'warn',
      apiDisabled: true,
      needsReauth: false,
      consoleUrl: 'https://console.cloud.google.com/apis/library/youtubeanalytics.googleapis.com',
      message: 'Google Cloud projesinde "YouTube Analytics API" henüz etkinleştirilmemiş. Aşağıdaki bağlantıdan etkinleştirip "Yenile" dediğinde abone getirisi, kaydırma saniyesi ve ülke dağılımı açılır.'
    };
  }
  if (status === 401 || status === 403 || /insufficient|scope|permission|unauthorized/i.test(joined)) {
    return {
      level: 'warn',
      apiDisabled: false,
      needsReauth: true,
      consoleUrl: '',
      message: 'Mevcut YouTube token’ında Analytics (abone getirisi, kaydırma saniyesi ve ülke dağılımı) izni yok. "YouTube Analytics İzniyle Yeniden Bağla" butonuna basıp izin verdiğinde tüm veriler anında yüklenir.'
    };
  }
  return {
    level: 'warn',
    apiDisabled: false,
    needsReauth: false,
    consoleUrl: '',
    message: msg ? `YouTube Analytics kısmen alınamadı: ${msg}` : `YouTube Analytics alınamadı (HTTP ${status}).`
  };
}

function buildYouTubeDataError(key, status, json, fallbackPrefix) {
  const errObj = (json && json.error) || {};
  const msg = String(errObj.message || '');
  const reasons = Array.isArray(errObj.errors) ? errObj.errors.map((e) => String(e.reason || '')).join(',') : '';
  const joined = `${msg} ${reasons}`;

  if (/SERVICE_DISABLED|accessNotConfigured|has not been used|is disabled/i.test(joined)) {
    return {
      ok: false,
      key,
      platform: 'youtube',
      apiDisabled: true,
      needsReauth: false,
      consoleUrl: 'https://console.cloud.google.com/apis/library/youtube.googleapis.com',
      error: 'Google Cloud projesinde "YouTube Data API v3" etkin değil. Aşağıdaki bağlantıdan etkinleştirip "Yenile" butonuna bas.'
    };
  }
  if (status === 401 || status === 403 || /insufficient|scope|permission|unauthorized|ACCESS_TOKEN_SCOPE_INSUFFICIENT/i.test(joined)) {
    return {
      ok: false,
      key,
      platform: 'youtube',
      needsReauth: true,
      apiDisabled: false,
      error: 'Mevcut YouTube token’ı yalnızca video yükleme izniyle (youtube.upload) alınmış; kanal ve analiz okuma izinleri (youtube.readonly + yt-analytics.readonly) eksik. Aşağıdaki butonla YouTube’u tek tıkla yeniden bağladığında son 5 video, abone getirisi, kaydırma saniyesi ve ülke analizi otomatik yüklenecek.'
    };
  }
  const errMsg = msg || `HTTP ${status}`;
  return { ok: false, key, platform: 'youtube', error: `${fallbackPrefix}: ${errMsg}` };
}

function parseAnalyticsRows(json) {
  const headers = Array.isArray(json && json.columnHeaders)
    ? json.columnHeaders.map((h) => String(h && h.name || ''))
    : [];
  const rows = Array.isArray(json && json.rows) ? json.rows : [];
  return rows.map((row) => {
    const rec = {};
    headers.forEach((h, i) => { rec[h] = row[i]; });
    return rec;
  });
}

function computeDateWindow(publishedDates) {
  const now = new Date();
  const tomorrow = new Date(now.getTime() + 24 * 3600 * 1000).toISOString().slice(0, 10);
  const oneYearAgoMs = now.getTime() - 365 * 24 * 3600 * 1000;
  let minMs = now.getTime() - 90 * 24 * 3600 * 1000;
  for (const d of publishedDates) {
    const ms = Date.parse(d || '');
    if (Number.isFinite(ms)) {
      minMs = Math.min(minMs, ms - 24 * 3600 * 1000);
    }
  }
  const startMs = Math.max(oneYearAgoMs, minMs);
  const startDate = new Date(startMs).toISOString().slice(0, 10);
  return { startDate, endDate: tomorrow };
}

async function fetchYouTubeAnalytics({ key, channel, limit = 5, credentials = {} }, options = {}) {
  const doFetch = options.fetchImpl || fetch;
  const tokRes = await socialAccounts.getYouTubeAccessToken({
    key,
    refreshToken: credentials.refreshToken,
    clientId: credentials.clientId,
    clientSecret: credentials.clientSecret
  }, options);
  if (!tokRes.ok) {
    return {
      ok: false,
      key,
      platform: 'youtube',
      needsReauth: Boolean(tokRes.invalidGrant),
      error: tokRes.error
    };
  }

  const headers = { Authorization: `Bearer ${tokRes.accessToken}` };
  const chRes = await fetchJsonSafe(
    doFetch,
    'https://www.googleapis.com/youtube/v3/channels?part=snippet,contentDetails,statistics&mine=true',
    { headers }
  );
  if (!chRes.ok) {
    return buildYouTubeDataError(key, chRes.status, chRes.json, 'YouTube kanal bilgisi alınamadı');
  }
  if (!Array.isArray(chRes.json.items) || !chRes.json.items.length) {
    return { ok: false, key, platform: 'youtube', error: 'Bu Google hesabında tanımlı YouTube kanalı bulunamadı.' };
  }

  const chItem = chRes.json.items[0];
  const chSnippet = chItem.snippet || {};
  const chStats = chItem.statistics || {};
  const uploadsPlaylistId = chItem.contentDetails && chItem.contentDetails.relatedPlaylists && chItem.contentDetails.relatedPlaylists.uploads;
  const account = {
    id: String(chItem.id || ''),
    title: String(chSnippet.title || channel.name || key),
    handle: String(chSnippet.customUrl || channel.youtube && channel.youtube.name || ''),
    avatar: (chSnippet.thumbnails && (chSnippet.thumbnails.medium || chSnippet.thumbnails.default) && (chSnippet.thumbnails.medium || chSnippet.thumbnails.default).url) || '',
    followersCount: toInt(chStats.subscriberCount),
    totalViews: toInt(chStats.viewCount),
    videoCount: toInt(chStats.videoCount)
  };

  if (!uploadsPlaylistId) {
    return {
      ok: true,
      key,
      channelName: channel.name,
      platform: 'youtube',
      fetchedAt: new Date().toISOString(),
      cached: false,
      account,
      summary: buildSummaryFromVideos([], [], 'video'),
      analyticsNotice: { level: 'info', apiDisabled: false, needsReauth: false, message: 'Bu kanalda henüz yüklenmiş video bulunamadı.' },
      videos: []
    };
  }

  const plRes = await fetchJsonSafe(
    doFetch,
    `https://www.googleapis.com/youtube/v3/playlistItems?part=snippet,contentDetails&playlistId=${encodeURIComponent(uploadsPlaylistId)}&maxResults=${Math.min(10, Math.max(1, limit))}`,
    { headers }
  );
  if (!plRes.ok) {
    return buildYouTubeDataError(key, plRes.status, plRes.json, 'Son videolar listelenemedi');
  }

  const videoIds = (Array.isArray(plRes.json.items) ? plRes.json.items : [])
    .map((it) => (it.contentDetails && it.contentDetails.videoId) || (it.snippet && it.snippet.resourceId && it.snippet.resourceId.videoId))
    .filter(Boolean)
    .slice(0, limit);

  if (!videoIds.length) {
    return {
      ok: true,
      key,
      channelName: channel.name,
      platform: 'youtube',
      fetchedAt: new Date().toISOString(),
      cached: false,
      account,
      summary: buildSummaryFromVideos([], [], 'video'),
      analyticsNotice: { level: 'info', apiDisabled: false, needsReauth: false, message: 'Kanalda henüz yayınlanmış video yok.' },
      videos: []
    };
  }

  const vidRes = await fetchJsonSafe(
    doFetch,
    `https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails,statistics&id=${encodeURIComponent(videoIds.join(','))}`,
    { headers }
  );
  if (!vidRes.ok) {
    return buildYouTubeDataError(key, vidRes.status, vidRes.json, 'Video detayları alınamadı');
  }

  const byId = new Map();
  for (const v of (Array.isArray(vidRes.json.items) ? vidRes.json.items : [])) {
    byId.set(v.id, v);
  }
  const orderedRawVideos = videoIds.map((id) => byId.get(id)).filter(Boolean);

  const { startDate, endDate } = computeDateWindow(orderedRawVideos.map((v) => v.snippet && v.snippet.publishedAt));
  let analyticsNotice = null;
  const analyticsMetricsByVid = new Map();
  const retentionByVid = new Map();
  const countriesByVid = new Map();
  let channelTopCountries = [];

  const batchUrl = `https://youtubeanalytics.googleapis.com/v2/reports?ids=channel%3D%3DMINE&startDate=${startDate}&endDate=${endDate}&dimensions=video&filters=${encodeURIComponent(`video==${videoIds.join(',')}`)}&metrics=views,estimatedMinutesWatched,averageViewDuration,averageViewPercentage,subscribersGained,subscribersLost,likes,comments,shares`;
  const batchRes = await fetchJsonSafe(doFetch, batchUrl, { headers });

  if (!batchRes.ok) {
    analyticsNotice = classifyYouTubeAnalyticsError(batchRes.status, batchRes.json);
  } else {
    for (const row of parseAnalyticsRows(batchRes.json)) {
      if (row.video) analyticsMetricsByVid.set(String(row.video), row);
    }

    const detailTasks = videoIds.map(async (vid) => {
      const retUrl = `https://youtubeanalytics.googleapis.com/v2/reports?ids=channel%3D%3DMINE&startDate=${startDate}&endDate=${endDate}&dimensions=elapsedVideoTimeRatio&filters=${encodeURIComponent(`video==${vid}`)}&metrics=audienceWatchRatio&sort=elapsedVideoTimeRatio`;
      const geoUrl = `https://youtubeanalytics.googleapis.com/v2/reports?ids=channel%3D%3DMINE&startDate=${startDate}&endDate=${endDate}&dimensions=country&filters=${encodeURIComponent(`video==${vid}`)}&metrics=views&sort=-views&maxResults=6`;
      const [retR, geoR] = await Promise.allSettled([
        fetchJsonSafe(doFetch, retUrl, { headers }),
        fetchJsonSafe(doFetch, geoUrl, { headers })
      ]);
      if (retR.status === 'fulfilled' && retR.value.ok) {
        const pts = parseAnalyticsRows(retR.value.json).map((r) => ({
          ratio: Number(r.elapsedVideoTimeRatio),
          watchRatio: Number(r.audienceWatchRatio)
        }));
        retentionByVid.set(vid, pts);
      }
      if (geoR.status === 'fulfilled' && geoR.value.ok) {
        const rows = parseAnalyticsRows(geoR.value.json);
        const totalGeoViews = rows.reduce((s, r) => s + toInt(r.views), 0);
        const parsed = rows.map((r) => {
          const code = String(r.country || '').toUpperCase();
          const views = toInt(r.views);
          return {
            code,
            name: getCountryNameTr(code),
            flag: countryCodeToFlag(code),
            views,
            sharePct: totalGeoViews > 0 ? round1((views / totalGeoViews) * 100) : 0
          };
        });
        countriesByVid.set(vid, parsed);
      }
    });

    const chGeoStart = new Date(Date.now() - 28 * 24 * 3600 * 1000).toISOString().slice(0, 10);
    const chGeoTask = fetchJsonSafe(
      doFetch,
      `https://youtubeanalytics.googleapis.com/v2/reports?ids=channel%3D%3DMINE&startDate=${chGeoStart}&endDate=${endDate}&dimensions=country&metrics=views&sort=-views&maxResults=6`,
      { headers }
    ).then((r) => {
      if (r.ok) {
        const rows = parseAnalyticsRows(r.json);
        const total = rows.reduce((s, row) => s + toInt(row.views), 0);
        channelTopCountries = rows.map((row) => {
          const code = String(row.country || '').toUpperCase();
          const views = toInt(row.views);
          return {
            code,
            name: getCountryNameTr(code),
            flag: countryCodeToFlag(code),
            views,
            sharePct: total > 0 ? round1((views / total) * 100) : 0
          };
        });
      }
    }).catch(() => {});

    await Promise.allSettled([...detailTasks, chGeoTask]);
  }

  const videos = orderedRawVideos.map((item) => {
    const id = item.id;
    const sn = item.snippet || {};
    const st = item.statistics || {};
    const cd = item.contentDetails || {};
    const durationSec = parseIsoDurationSec(cd.duration);
    const isShort = durationSec > 0 && durationSec <= 65;
    const thumbObj = (sn.thumbnails && (sn.thumbnails.high || sn.thumbnails.medium || sn.thumbnails.default)) || {};
    const an = analyticsMetricsByVid.get(id) || {};

    const views = Math.max(toInt(st.viewCount), toInt(an.views));
    const likes = Math.max(toInt(st.likeCount), toInt(an.likes));
    const comments = Math.max(toInt(st.commentCount), toInt(an.comments));
    const shares = toInt(an.shares);
    const subscribersGained = an.subscribersGained != null ? toInt(an.subscribersGained) : null;
    const subscribersLost = an.subscribersLost != null ? toInt(an.subscribersLost) : null;
    const netSubscribers = subscribersGained != null ? (subscribersGained - (subscribersLost || 0)) : null;
    const avgWatchSec = an.averageViewDuration != null ? round1(an.averageViewDuration) : null;
    const avgWatchPct = an.averageViewPercentage != null ? round1(an.averageViewPercentage) : null;

    const retention = analyzeRetentionCurve(retentionByVid.get(id) || [], durationSec, avgWatchSec || 0);

    return {
      id,
      title: String(sn.title || '(Başlıksız Video)'),
      url: isShort ? `https://www.youtube.com/shorts/${id}` : `https://www.youtube.com/watch?v=${id}`,
      thumbnail: String(thumbObj.url || ''),
      publishedAt: String(sn.publishedAt || ''),
      durationSec,
      isShort,
      views,
      reach: null,
      likes,
      comments,
      shares: an.shares != null ? shares : null,
      saves: null,
      subscribersGained,
      subscribersLost,
      netSubscribers,
      avgWatchSec,
      avgWatchPct,
      dropOffSec: retention.dropOffSec,
      dropOffDropPct: retention.dropOffDropPct,
      dropOffRemainingPct: retention.dropOffRemainingPct,
      dropOffSource: retention.dropOffSource,
      hook3sPct: retention.hook3sPct,
      hook3sSwipeAwayPct: retention.hook3sSwipeAwayPct,
      halfRetentionSec: retention.halfRetentionSec,
      retentionCurve: retention.points,
      countries: countriesByVid.get(id) || []
    };
  });

  return {
    ok: true,
    key,
    channelName: channel.name,
    platform: 'youtube',
    fetchedAt: new Date().toISOString(),
    cached: false,
    account,
    summary: buildSummaryFromVideos(videos, channelTopCountries, 'video'),
    analyticsNotice,
    videos
  };
}

function parseMetaInsightsMap(json) {
  const map = {};
  const list = Array.isArray(json && json.data) ? json.data : [];
  for (const metric of list) {
    if (!metric || !metric.name) continue;
    const valObj = Array.isArray(metric.values) && metric.values[0] ? metric.values[0] : {};
    map[metric.name] = valObj.value !== undefined ? valObj.value : (metric.total_value && metric.total_value.value);
  }
  return map;
}

function parseInstagramCountryDemographics(json) {
  const dataArr = Array.isArray(json && json.data) ? json.data : [];
  const first = dataArr[0] || {};
  const breakdowns = (first.total_value && Array.isArray(first.total_value.breakdowns))
    ? first.total_value.breakdowns
    : [];
  const results = (breakdowns[0] && Array.isArray(breakdowns[0].results)) ? breakdowns[0].results : [];
  const rows = results
    .map((r) => ({
      code: String((Array.isArray(r.dimension_values) ? r.dimension_values[0] : '') || '').toUpperCase(),
      views: toInt(r.value)
    }))
    .filter((r) => r.code && r.views > 0)
    .sort((a, b) => b.views - a.views)
    .slice(0, 6);
  const total = rows.reduce((s, r) => s + r.views, 0);
  return rows.map((r) => ({
    code: r.code,
    name: getCountryNameTr(r.code),
    flag: countryCodeToFlag(r.code),
    views: r.views,
    sharePct: total > 0 ? round1((r.views / total) * 100) : 0
  }));
}

async function fetchInstagramAnalytics({ key, channel, graphVersion = 'v21.0', limit = 5, credentials = {} }, options = {}) {
  const doFetch = options.fetchImpl || fetch;
  const igId = String(credentials.accountId || (channel.instagram && channel.instagram.accountId) || '').trim();
  const token = String(credentials.token || (channel.instagram && channel.instagram.token) || '').trim();
  if (!igId || !token) {
    return { ok: false, key, platform: 'instagram', error: 'Instagram Business Account ID ve Access Token birlikte dolu olmalı.' };
  }

  const headers = { Authorization: `Bearer ${token}` };
  const base = `https://graph.facebook.com/${graphVersion}`;

  const profileRes = await fetchJsonSafe(
    doFetch,
    `${base}/${encodeURIComponent(igId)}?fields=id,username,name,followers_count,media_count,profile_picture_url`,
    { headers }
  );
  if (!profileRes.ok || !profileRes.json || !profileRes.json.id) {
    const errMsg = (profileRes.json && profileRes.json.error && (profileRes.json.error.error_user_msg || profileRes.json.error.message)) || `HTTP ${profileRes.status}`;
    return { ok: false, key, platform: 'instagram', error: `Instagram hesap bilgisi alınamadı: ${errMsg}` };
  }
  const prof = profileRes.json;
  const account = {
    id: String(prof.id),
    title: String(prof.name || prof.username || channel.name || key),
    handle: prof.username ? `@${prof.username}` : '',
    avatar: String(prof.profile_picture_url || ''),
    followersCount: toInt(prof.followers_count),
    totalViews: null,
    videoCount: toInt(prof.media_count)
  };

  const mediaRes = await fetchJsonSafe(
    doFetch,
    `${base}/${encodeURIComponent(igId)}/media?fields=id,caption,media_type,media_product_type,permalink,thumbnail_url,media_url,timestamp,like_count,comments_count&limit=15`,
    { headers }
  );
  if (!mediaRes.ok) {
    const errMsg = (mediaRes.json && mediaRes.json.error && mediaRes.json.error.message) || `HTTP ${mediaRes.status}`;
    return { ok: false, key, platform: 'instagram', error: `Instagram medyaları alınamadı: ${errMsg}` };
  }

  const allMedia = Array.isArray(mediaRes.json.data) ? mediaRes.json.data : [];
  const videoOnly = allMedia.filter((m) => m.media_type === 'VIDEO' || m.media_product_type === 'REELS');
  const selected = (videoOnly.length ? videoOnly : allMedia).slice(0, limit);

  const igMetricSets = [
    'views,reach,saved,shares,likes,comments,total_interactions,ig_reels_avg_watch_time,ig_reels_video_view_total_time,follows',
    'views,reach,saved,shares,likes,comments,ig_reels_avg_watch_time,ig_reels_video_view_total_time',
    'plays,reach,saved,shares,likes,comments,ig_reels_avg_watch_time,ig_reels_video_view_total_time',
    'reach,saved,shares,likes,comments'
  ];

  const fetchMediaInsights = async (mediaId) => {
    for (const metricList of igMetricSets) {
      const r = await fetchJsonSafe(
        doFetch,
        `${base}/${encodeURIComponent(mediaId)}/insights?metric=${encodeURIComponent(metricList)}`,
        { headers }
      );
      if (r.ok && r.json && Array.isArray(r.json.data)) {
        return parseMetaInsightsMap(r.json);
      }
      if (r.status === 401) break;
    }
    return {};
  };

  const fetchCountries = async () => {
    const urls = [
      `${base}/${encodeURIComponent(igId)}/insights?metric=follower_demographics&period=lifetime&metric_type=total_value&breakdown=country`,
      `${base}/${encodeURIComponent(igId)}/insights?metric=reached_audience_demographics&period=lifetime&timeframe=last_30_days&metric_type=total_value&breakdown=country`
    ];
    for (const u of urls) {
      const r = await fetchJsonSafe(doFetch, u, { headers });
      if (r.ok && r.json && Array.isArray(r.json.data)) {
        const parsed = parseInstagramCountryDemographics(r.json);
        if (parsed.length) return parsed;
      }
    }
    return [];
  };

  const [insightMaps, accountCountries] = await Promise.all([
    Promise.all(selected.map((m) => fetchMediaInsights(m.id).catch(() => ({})))),
    fetchCountries().catch(() => [])
  ]);

  const videos = selected.map((m, idx) => {
    const ins = insightMaps[idx] || {};
    const views = ins.views != null ? toInt(ins.views) : (ins.plays != null ? toInt(ins.plays) : toInt(ins.reach));
    const likes = ins.likes != null ? Math.max(toInt(m.like_count), toInt(ins.likes)) : toInt(m.like_count);
    const comments = ins.comments != null ? Math.max(toInt(m.comments_count), toInt(ins.comments)) : toInt(m.comments_count);
    const rawAvg = ins.ig_reels_avg_watch_time;
    const avgWatchSec = rawAvg != null ? normalizeMsOrSec(rawAvg, 60) : null;
    const follows = ins.follows != null ? toInt(ins.follows) : null;
    const captionLine = String(m.caption || '').split(/\r?\n/)[0].trim();

    return {
      id: String(m.id),
      title: captionLine ? captionLine.slice(0, 96) : '(Instagram Reels)',
      url: String(m.permalink || ''),
      thumbnail: String(m.thumbnail_url || m.media_url || ''),
      publishedAt: String(m.timestamp || ''),
      durationSec: 0,
      isShort: m.media_product_type === 'REELS' || m.media_type === 'VIDEO',
      views,
      reach: ins.reach != null ? toInt(ins.reach) : null,
      likes,
      comments,
      shares: ins.shares != null ? toInt(ins.shares) : null,
      saves: ins.saved != null ? toInt(ins.saved) : null,
      subscribersGained: follows,
      subscribersLost: null,
      netSubscribers: follows,
      avgWatchSec,
      avgWatchPct: null,
      dropOffSec: avgWatchSec,
      dropOffDropPct: null,
      dropOffRemainingPct: null,
      dropOffSource: avgWatchSec != null ? 'avg_watch' : 'none',
      hook3sPct: null,
      hook3sSwipeAwayPct: null,
      halfRetentionSec: null,
      retentionCurve: [],
      countries: []
    };
  });

  const analyticsNotice = {
    level: 'info',
    apiDisabled: false,
    needsReauth: false,
    message: 'Meta Instagram Graph API video başına saniye bazlı kaydırma grafiği ve ülke kırılımı vermez; ülke dağılımı hesap geneli (takipçi/erişim demografisi), kaydırma referansı ise Reels ortalama izlenme süresi üzerinden gösterilir.'
  };

  return {
    ok: true,
    key,
    channelName: channel.name,
    platform: 'instagram',
    fetchedAt: new Date().toISOString(),
    cached: false,
    account,
    summary: buildSummaryFromVideos(videos, accountCountries, 'account'),
    analyticsNotice,
    videos
  };
}

function parseMetaCountryMap(valObj) {
  if (!valObj || typeof valObj !== 'object') return [];
  const entries = Object.entries(valObj)
    .map(([k, v]) => {
      const code = String(k || '').trim().toUpperCase().slice(0, 2);
      return { code, views: toInt(v) };
    })
    .filter((r) => /^[A-Z]{2}$/.test(r.code) && r.views > 0)
    .sort((a, b) => b.views - a.views)
    .slice(0, 6);
  const total = entries.reduce((s, r) => s + r.views, 0);
  return entries.map((r) => ({
    code: r.code,
    name: getCountryNameTr(r.code),
    flag: countryCodeToFlag(r.code),
    views: r.views,
    sharePct: total > 0 ? round1((r.views / total) * 100) : 0
  }));
}

async function fetchFacebookAnalytics({ key, channel, graphVersion = 'v21.0', limit = 5, credentials = {} }, options = {}) {
  const doFetch = options.fetchImpl || fetch;
  const pageId = String(credentials.pageId || (channel.facebook && channel.facebook.pageId) || '').trim();
  const token = String(credentials.token || (channel.facebook && channel.facebook.token) || '').trim();
  if (!pageId || !token) {
    return { ok: false, key, platform: 'facebook', error: 'Facebook Page ID ve Page Access Token birlikte dolu olmalı.' };
  }

  const headers = { Authorization: `Bearer ${token}` };
  const base = `https://graph.facebook.com/${graphVersion}`;

  const [pageRes, reelsRes, vidsRes, pageCountryRes] = await Promise.all([
    fetchJsonSafe(doFetch, `${base}/${encodeURIComponent(pageId)}?fields=id,name,followers_count,fan_count,picture{url}`, { headers }),
    fetchJsonSafe(doFetch, `${base}/${encodeURIComponent(pageId)}/video_reels?fields=id,description,created_time,length,permalink_url,picture,views&limit=${Math.max(5, limit)}`, { headers }),
    fetchJsonSafe(doFetch, `${base}/${encodeURIComponent(pageId)}/videos?fields=id,title,description,created_time,length,permalink_url,picture,views,likes.summary(true),comments.summary(true)&limit=${Math.max(5, limit)}`, { headers }),
    fetchJsonSafe(doFetch, `${base}/${encodeURIComponent(pageId)}/insights?metric=page_fans_country&period=lifetime`, { headers })
  ]);

  if (!pageRes.ok || !pageRes.json || !pageRes.json.id) {
    const errMsg = (pageRes.json && pageRes.json.error && (pageRes.json.error.error_user_msg || pageRes.json.error.message)) || `HTTP ${pageRes.status}`;
    return { ok: false, key, platform: 'facebook', error: `Facebook Sayfa bilgisi alınamadı: ${errMsg}` };
  }

  const pg = pageRes.json;
  const account = {
    id: String(pg.id),
    title: String(pg.name || channel.name || key),
    handle: '',
    avatar: (pg.picture && pg.picture.data && pg.picture.data.url) || '',
    followersCount: toInt(pg.followers_count || pg.fan_count),
    totalViews: null,
    videoCount: null
  };

  // video_reels + videos birleştir & tekilleştir
  const mergedMap = new Map();
  const addItem = (item) => {
    if (!item || !item.id) return;
    const prev = mergedMap.get(item.id) || {};
    mergedMap.set(item.id, { ...prev, ...item });
  };
  if (reelsRes.ok && Array.isArray(reelsRes.json.data)) reelsRes.json.data.forEach(addItem);
  if (vidsRes.ok && Array.isArray(vidsRes.json.data)) vidsRes.json.data.forEach(addItem);

  const selected = Array.from(mergedMap.values())
    .sort((a, b) => (Date.parse(b.created_time || '') || 0) - (Date.parse(a.created_time || '') || 0))
    .slice(0, limit);

  let pageCountries = [];
  if (pageCountryRes.ok && Array.isArray(pageCountryRes.json.data) && pageCountryRes.json.data[0]) {
    const v0 = pageCountryRes.json.data[0].values && pageCountryRes.json.data[0].values[0];
    pageCountries = parseMetaCountryMap(v0 && v0.value);
  }

  const fbInsightSets = [
    'total_video_views,total_video_views_unique,total_video_avg_time_watched,total_video_complete_views_30s,total_video_10s_views,total_video_retention_graph,total_video_likes_by_reaction_type,total_video_views_by_region_id',
    'total_video_views,total_video_avg_time_watched,total_video_retention_graph',
    'blue_reels_play_count,post_video_avg_time_watched,post_video_followers,post_video_likes_by_reaction_type'
  ];

  const enrichVideo = async (raw) => {
    let enriched = raw;
    if (!enriched.likes || !enriched.comments) {
      const d = await fetchJsonSafe(
        doFetch,
        `${base}/${encodeURIComponent(raw.id)}?fields=id,title,description,length,permalink_url,picture,created_time,views,likes.summary(true),comments.summary(true)`,
        { headers }
      ).catch(() => null);
      if (d && d.ok && d.json && d.json.id) enriched = { ...raw, ...d.json };
    }

    let ins = {};
    for (const mSet of fbInsightSets) {
      const r = await fetchJsonSafe(
        doFetch,
        `${base}/${encodeURIComponent(raw.id)}/video_insights?metric=${encodeURIComponent(mSet)}`,
        { headers }
      ).catch(() => null);
      if (r && r.ok && r.json && Array.isArray(r.json.data) && r.json.data.length) {
        ins = { ...ins, ...parseMetaInsightsMap(r.json) };
        if (ins.total_video_retention_graph || ins.total_video_avg_time_watched || ins.post_video_avg_time_watched) break;
      }
    }

    const durationSec = toInt(enriched.length);
    const rawGraph = ins.total_video_retention_graph;
    const rawCurvePts = [];
    if (rawGraph && typeof rawGraph === 'object') {
      const entries = Object.entries(rawGraph)
        .map(([k, v]) => ({ idx: Number(k), val: Number(v) }))
        .filter((e) => Number.isFinite(e.idx) && Number.isFinite(e.val))
        .sort((a, b) => a.idx - b.idx);
      const maxIdx = entries.length ? Math.max(...entries.map((e) => e.idx), 1) : 1;
      for (const e of entries) {
        rawCurvePts.push({
          ratio: e.idx / maxIdx,
          watchRatio: e.val > 1.5 ? e.val / 100 : e.val
        });
      }
    }

    const rawAvg = ins.total_video_avg_time_watched != null
      ? ins.total_video_avg_time_watched
      : ins.post_video_avg_time_watched;
    const avgWatchSec = rawAvg != null ? normalizeMsOrSec(rawAvg, durationSec) : null;
    const avgWatchPct = (avgWatchSec != null && durationSec > 0) ? round1((avgWatchSec / durationSec) * 100) : null;

    const retention = analyzeRetentionCurve(rawCurvePts, durationSec, avgWatchSec || 0);

    const reactionSum = ins.total_video_likes_by_reaction_type && typeof ins.total_video_likes_by_reaction_type === 'object'
      ? Object.values(ins.total_video_likes_by_reaction_type).reduce((s, n) => s + toInt(n), 0)
      : (ins.post_video_likes_by_reaction_type && typeof ins.post_video_likes_by_reaction_type === 'object'
        ? Object.values(ins.post_video_likes_by_reaction_type).reduce((s, n) => s + toInt(n), 0)
        : 0);

    const summaryLikes = enriched.likes && enriched.likes.summary ? toInt(enriched.likes.summary.total_count) : 0;
    const summaryComments = enriched.comments && enriched.comments.summary ? toInt(enriched.comments.summary.total_count) : 0;

    const views = Math.max(
      toInt(enriched.views),
      toInt(ins.total_video_views),
      toInt(ins.blue_reels_play_count)
    );
    const likes = Math.max(summaryLikes, reactionSum);
    const followers = ins.post_video_followers != null ? toInt(ins.post_video_followers) : null;
    const countries = ins.total_video_views_by_region_id ? parseMetaCountryMap(ins.total_video_views_by_region_id) : [];

    const titleText = String(enriched.title || enriched.description || '').split(/\r?\n/)[0].trim();
    const rawPermalink = String(enriched.permalink_url || '');
    const fullUrl = rawPermalink.startsWith('http')
      ? rawPermalink
      : (rawPermalink ? `https://www.facebook.com${rawPermalink.startsWith('/') ? '' : '/'}${rawPermalink}` : `https://www.facebook.com/${enriched.id}`);

    return {
      id: String(enriched.id),
      title: titleText ? titleText.slice(0, 96) : '(Facebook Video / Reels)',
      url: fullUrl,
      thumbnail: String(enriched.picture || ''),
      publishedAt: String(enriched.created_time || ''),
      durationSec,
      isShort: Boolean(durationSec <= 65 || /\/reel\//i.test(fullUrl)),
      views,
      reach: ins.total_video_views_unique != null ? toInt(ins.total_video_views_unique) : null,
      likes,
      comments: summaryComments,
      shares: null,
      saves: null,
      subscribersGained: followers,
      subscribersLost: null,
      netSubscribers: followers,
      avgWatchSec,
      avgWatchPct,
      dropOffSec: retention.dropOffSec,
      dropOffDropPct: retention.dropOffDropPct,
      dropOffRemainingPct: retention.dropOffRemainingPct,
      dropOffSource: retention.dropOffSource,
      hook3sPct: retention.hook3sPct,
      hook3sSwipeAwayPct: retention.hook3sSwipeAwayPct,
      halfRetentionSec: retention.halfRetentionSec,
      retentionCurve: retention.points,
      countries
    };
  };

  const videos = await Promise.all(selected.map(enrichVideo));

  return {
    ok: true,
    key,
    channelName: channel.name,
    platform: 'facebook',
    fetchedAt: new Date().toISOString(),
    cached: false,
    account,
    summary: buildSummaryFromVideos(videos, pageCountries, 'video'),
    analyticsNotice: null,
    videos
  };
}

async function getChannelPlatformAnalytics(input = {}, options = {}) {
  const key = socialAccounts.normalizeBrandKey(input && input.key);
  const platform = String(input && input.platform || '').trim().toLowerCase();
  const limit = Math.max(1, Math.min(10, Number(input && input.limit) || 5));
  const forceRefresh = Boolean(input && input.forceRefresh);
  const credentials = (input && input.credentials && typeof input.credentials === 'object') ? input.credentials : {};

  if (!key) return { ok: false, error: 'Geçersiz kanal anahtarı.' };
  if (!['youtube', 'instagram', 'facebook'].includes(platform)) {
    return { ok: false, error: `Geçersiz platform: ${platform}` };
  }

  const listed = socialAccounts.listAccounts(options);
  const channel = (listed.channels || []).find((c) => c.key === key);
  if (!channel) return { ok: false, error: `Kanal bulunamadı: ${key}` };
  if (channel.youtubeOnly && platform !== 'youtube') {
    return { ok: false, error: `${channel.name} kanalı yalnızca YouTube için tanımlı.` };
  }

  const cacheKey = `${key}:${platform}:${limit}`;
  const hasOverrideCreds = Object.values(credentials).some((v) => String(v || '').trim());
  if (!forceRefresh && !hasOverrideCreds) {
    const hit = analyticsCache.get(cacheKey);
    if (hit && (Date.now() - hit.ts) < CACHE_TTL_MS) {
      return { ...hit.data, cached: true };
    }
  }

  let result;
  if (platform === 'youtube') {
    result = await fetchYouTubeAnalytics({ key, channel, limit, credentials }, options);
  } else if (platform === 'instagram') {
    result = await fetchInstagramAnalytics({
      key,
      channel,
      graphVersion: listed.graphVersion || 'v21.0',
      limit,
      credentials
    }, options);
  } else {
    result = await fetchFacebookAnalytics({
      key,
      channel,
      graphVersion: listed.graphVersion || 'v21.0',
      limit,
      credentials
    }, options);
  }

  if (result && result.ok && !hasOverrideCreds) {
    analyticsCache.set(cacheKey, { ts: Date.now(), data: result });
  }
  return result;
}

module.exports = {
  parseIsoDurationSec,
  countryCodeToFlag,
  getCountryNameTr,
  analyzeRetentionCurve,
  clearAnalyticsCache,
  getChannelPlatformAnalytics
};
