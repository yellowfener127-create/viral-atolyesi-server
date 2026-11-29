const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const history = require('./history-page');

const STORE_FILE = path.join(__dirname, 'data', 'therapy-history-summaries.json');
const SUMMARY_SCHEMA = {
  type: 'OBJECT',
  properties: {
    summary: { type: 'STRING' },
    date: { type: 'STRING' },
    place: { type: 'STRING' }
  },
  required: ['summary']
};

const jobs = new Map();
let activeJobId = '';

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function readStore(file) {
  const target = file || STORE_FILE;
  if (!fs.existsSync(target)) return { topicUrl: '', items: [] };
  try {
    const data = JSON.parse(fs.readFileSync(target, 'utf8'));
    return {
      topicUrl: String(data.topicUrl || ''),
      items: Array.isArray(data.items) ? data.items : []
    };
  } catch {
    return { topicUrl: '', items: [] };
  }
}

function writeStore(data, file) {
  const target = file || STORE_FILE;
  fs.mkdirSync(path.dirname(target), { recursive: true });
  const body = JSON.stringify({
    topicUrl: data.topicUrl || '',
    updatedAt: new Date().toISOString(),
    items: data.items || []
  }, null, 2);
  const tmp = target + '.tmp';
  fs.writeFileSync(tmp, body);
  if (fs.existsSync(target)) fs.rmSync(target, { force: true });
  fs.renameSync(tmp, target);
}

function publicItem(item) {
  return {
    id: item.id,
    name: item.name || '',
    date: item.date || '',
    place: item.place || '',
    summary: item.summary || '',
    url: item.url || '',
    status: item.used ? 'used' : (item.status || 'pending'),
    used: Boolean(item.used),
    error: item.error || '',
    brand: 'therapy'
  };
}

function publicJob(job) {
  const items = (job.items || []).map(publicItem);
  return {
    ok: true,
    jobId: job.id,
    status: job.status,
    topicUrl: job.topicUrl,
    title: job.title || '',
    brand: 'therapy',
    done: items.filter((item) => item.status === 'ready' || item.status === 'used' || item.status === 'error').length,
    total: job.total || items.length,
    error: job.error || '',
    items
  };
}

function summaryPrompt(reading) {
  return [
    'Bir History.com makalesini 3 veya 4 düz İngilizce cümleyle özetle.',
    'Makalenin cümlelerini kopyalama. Yeni kişi, tarih veya sonuç uydurma.',
    'Yazıda varsa kim, nerede, ne zaman ve ne olduğunu söyle.',
    'Yalnızca JSON döndür: {"summary":"...","date":"...","place":"..."}',
    `Başlık: ${reading.name}`,
    `Zaman: ${reading.date || 'yok'}`,
    `Yer: ${reading.place || 'yok'}`,
    'Okuma:',
    String(reading.source || reading.lead || '').slice(0, 3500)
  ].join('\n');
}

async function summarizeReading(apiKey, reading, ask) {
  const raw = await ask(apiKey, summaryPrompt(reading), SUMMARY_SCHEMA);
  const summary = String(raw && raw.summary || '').replace(/\s+/g, ' ').trim();
  if (summary.length < 40) {
    const error = new Error('Özet çok kısa kaldı.');
    error.statusCode = 422;
    throw error;
  }
  return {
    summary: summary.slice(0, 700),
    date: String((raw && raw.date) || reading.date || '').replace(/\s+/g, ' ').trim().slice(0, 40),
    place: String((raw && raw.place) || reading.place || '').replace(/\s+/g, ' ').trim().slice(0, 80)
  };
}

async function mapLimited(items, limit, worker) {
  let cursor = 0;
  const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (cursor < items.length) {
      const index = cursor;
      cursor += 1;
      const wait = 500 + Math.floor(Math.random() * 701);
      await sleep(wait);
      await worker(items[index], index);
    }
  });
  await Promise.all(runners);
}

async function runCrawl(job, deps) {
  const options = deps || {};
  const fetchHtml = options.fetchHtml || history.fetchHtml;
  const ask = options.ask || require('./documentary-factory').askGeminiJson;
  const storeFile = options.storeFile || STORE_FILE;
  try {
    const topicHtml = await fetchHtml(job.topicUrl);
    const page = history.collectTopicArticles(topicHtml, job.topicUrl);
    if (!page.rows.length) throw new history.HistoryPageError('Bu sayfada makale kartı yok.', 422);
    const previous = readStore(storeFile);
    const known = new Map(previous.items.filter((item) => item && item.url).map((item) => [item.url, item]));
    job.title = page.title;
    job.total = page.rows.length;
    job.items = page.rows.map((row) => {
      const saved = known.get(row.url);
      if (saved && saved.summary && saved.status !== 'error') {
        return {
          id: row.id,
          name: saved.name || row.name,
          date: saved.date || row.date,
          place: saved.place || row.place,
          summary: saved.summary,
          url: row.url,
          status: 'ready',
          used: Boolean(saved.used),
          error: ''
        };
      }
      return {
        id: row.id,
        name: row.name,
        date: row.date,
        place: row.place,
        summary: '',
        url: row.url,
        status: 'pending',
        used: Boolean(saved && saved.used),
        error: ''
      };
    });
    writeStore({ topicUrl: job.topicUrl, items: job.items }, storeFile);
    const pending = job.items.filter((item) => item.status === 'pending');
    await mapLimited(pending, 2, async (item) => {
      try {
        const html = await fetchHtml(item.url);
        const reading = history.articleReading(html, item.url);
        const summary = await summarizeReading(job.apiKey, reading, ask);
        item.name = reading.name || item.name;
        item.date = summary.date || reading.date || item.date;
        item.place = summary.place || reading.place || item.place;
        item.summary = summary.summary;
        item.status = 'ready';
        item.error = '';
      } catch (err) {
        item.status = 'error';
        item.error = (err && err.message) ? err.message : 'Makale okunamadı.';
      }
      writeStore({ topicUrl: job.topicUrl, items: job.items }, storeFile);
    });
    job.status = 'done';
    writeStore({ topicUrl: job.topicUrl, items: job.items }, storeFile);
  } catch (err) {
    job.status = 'error';
    job.error = (err && err.message) ? err.message : 'Tarama durdu.';
  } finally {
    if (activeJobId === job.id) activeJobId = '';
    job.apiKey = '';
  }
}

function startCrawl(input, deps) {
  const body = input || {};
  const brand = String(body.brand || 'therapy').trim().toLowerCase();
  if (brand && brand !== 'therapy' && brand !== 'terapi') {
    throw new history.HistoryPageError('Bu tarama yalnızca Therapy kanalı içindir.', 400);
  }
  const topicUrl = history.resolveHistoryTarget(body.topicUrl || body.url || body.title);
  const apiKey = String(body.apiKey || body.gemini_api_key || '').trim();
  if (!apiKey) {
    const error = new Error('Gemini API anahtarı yok. Araçlar bölümünden bir anahtarı aktif yap.');
    error.statusCode = 401;
    throw error;
  }
  if (activeJobId && jobs.get(activeJobId) && jobs.get(activeJobId).status === 'running') {
    return jobs.get(activeJobId);
  }
  const job = {
    id: crypto.randomBytes(8).toString('hex'),
    status: 'running',
    topicUrl,
    title: '',
    total: 0,
    items: [],
    error: '',
    apiKey,
    brand: 'therapy'
  };
  jobs.set(job.id, job);
  activeJobId = job.id;
  job.task = runCrawl(job, deps);
  return job;
}

function getJob(id) {
  return jobs.get(String(id || '')) || null;
}

function markUsed(input, file) {
  const storeFile = file || STORE_FILE;
  const data = readStore(storeFile);
  const id = String((input && (input.id || input.url)) || input || '');
  let found = false;
  data.items.forEach((item) => {
    if (item && (item.id === id || item.url === id)) {
      item.used = true;
      found = true;
    }
  });
  if (found) writeStore(data, storeFile);
  return { ok: true, found, items: data.items.map(publicItem) };
}

module.exports = {
  STORE_FILE,
  SUMMARY_SCHEMA,
  summaryPrompt,
  summarizeReading,
  readStore,
  writeStore,
  publicJob,
  startCrawl,
  getJob,
  runCrawl,
  markUsed
};
