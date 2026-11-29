const crypto = require('crypto');

const HOME = 'https://www.history.com';
const SHORTCUTS = {
  'pre-history': HOME + '/topics/pre-history',
  prehistory: HOME + '/topics/pre-history',
  science: HOME + '/topics/inventions',
  inventions: HOME + '/topics/inventions',
  'science & inventions': HOME + '/topics/inventions',
  ancient: HOME + '/topics/ancient-history',
  'ancient-civilizations': HOME + '/topics/ancient-history',
  'ancient civilizations': HOME + '/topics/ancient-history',
  'this-day': HOME + '/this-day-in-history',
  'this day in history': HOME + '/this-day-in-history',
  'this-day-in-history': HOME + '/this-day-in-history'
};

class HistoryPageError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.name = 'HistoryPageError';
    this.statusCode = statusCode || 500;
  }
}

function fail(message, statusCode) {
  throw new HistoryPageError(message, statusCode);
}

function stripTags(raw) {
  return String(raw || '')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

function storyId(url) {
  return crypto.createHash('sha1').update(String(url || '')).digest('hex').slice(0, 16);
}

function shortcutKey(input) {
  return String(input || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

function isHistoryInput(input) {
  const text = String(input || '').trim();
  if (/^https?:\/\/(?:www\.)?history\.com\//i.test(text)) return true;
  if (SHORTCUTS[shortcutKey(text)]) return true;
  return /^(?:topics|articles|news|this-day-in-history)\//i.test(text);
}

function resolveHistoryTarget(input) {
  const text = String(input || '').trim();
  if (!text) fail('Bir History.com linki veya konu yaz.', 400);
  const known = SHORTCUTS[shortcutKey(text)];
  if (known) return known;
  if (/^(?:topics|articles|news|this-day-in-history)\//i.test(text)) {
    return absoluteHistoryUrl('/' + text.replace(/^\/+/, ''));
  }
  const url = absoluteHistoryUrl(text);
  if (!url) fail('Yalnızca history.com konu veya makale linki okunur.', 400);
  return url;
}

function absoluteHistoryUrl(href) {
  const raw = String(href || '').trim();
  if (!raw) return '';
  let parsed;
  try {
    parsed = new URL(raw, HOME);
  } catch {
    return '';
  }
  if (!/^https?:$/i.test(parsed.protocol)) return '';
  if (!/^(?:www\.)?history\.com$/i.test(parsed.hostname)) return '';
  const parts = parsed.pathname.split('/').filter(Boolean);
  if (!parts.length) return '';
  if (!/^(articles|topics|news|this-day-in-history)$/.test(parts[0])) return '';
  if (/\/videos\/?$/i.test(parsed.pathname)) return '';
  return HOME + parsed.pathname.replace(/\/$/, '');
}

function samePath(left, right) {
  try {
    return new URL(left).pathname.replace(/\/$/, '') === new URL(right).pathname.replace(/\/$/, '');
  } catch {
    return false;
  }
}

function looksBlocked(status, html) {
  if ([401, 403, 429, 503].includes(Number(status))) return true;
  const text = String(html || '');
  return text.length < 2500 && /Just a moment|cf-browser-verification|Access Denied/i.test(text);
}

function blockedError() {
  return new HistoryPageError(
    'History.com düz isteği geri çevirdi. Tarayıcı paketi kurulu değil; linki tarayıcıda açıp kendi cümlenle yaz.',
    502
  );
}

function jsonBlocks(html) {
  const blocks = [];
  const next = String(html || '').match(/<script[^>]*id=["']__NEXT_DATA__["'][^>]*>([\s\S]*?)<\/script>/i);
  if (next) {
    try { blocks.push(JSON.parse(next[1])); } catch {}
  }
  const re = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let match = re.exec(html || '');
  while (match) {
    try { blocks.push(JSON.parse(match[1])); } catch {}
    match = re.exec(html);
  }
  return blocks;
}

function collectJsonCards(node, out, depth) {
  if (!node || depth > 8) return;
  if (Array.isArray(node)) {
    node.forEach((item) => collectJsonCards(item, out, depth + 1));
    return;
  }
  if (typeof node !== 'object') return;
  const title = node.headline || node.name || node.title;
  const href = typeof node.url === 'string' ? node.url : (typeof node.canonicalUrl === 'string' ? node.canonicalUrl : '');
  const url = absoluteHistoryUrl(href);
  if (url && typeof title === 'string' && title.length > 3 && title.length < 180 && node['@type'] !== 'WebSite') {
    out.push({
      url,
      name: stripTags(title).slice(0, 160),
      date: String(node.datePublished || node.date || '').slice(0, 40),
      place: stripTags(node.articleSection || '').slice(0, 80),
      story: stripTags(node.description || node.dek || node.summary || '').slice(0, 280)
    });
  }
  Object.keys(node).forEach((key) => {
    if (key !== '@context') collectJsonCards(node[key], out, depth + 1);
  });
}

function splitCardText(inner) {
  let name = stripTags(inner);
  let date = '';
  let story = '';
  const year = name.match(/^(\d{3,4})\s+([\s\S]+)$/);
  if (year) {
    date = year[1];
    name = year[2];
  }
  const parts = name.split(/\s+On\s+/);
  if (parts.length > 1 && parts[0].length >= 3 && parts[0].length < 90) {
    story = ('On ' + parts.slice(1).join(' On ')).slice(0, 280);
    name = parts[0];
  }
  return { name: name.slice(0, 160), date, story };
}

function htmlCards(html) {
  const source = String(html || '');
  const re = /<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
  const found = [];
  let match = re.exec(source);
  while (match) {
    const url = absoluteHistoryUrl(match[1]);
    if (url) {
      const parts = new URL(url).pathname.split('/').filter(Boolean);
      const deepEnough = parts[0] === 'articles' || parts[0] === 'news' || parts.length >= 3;
      if (deepEnough) {
        const heading = (match[2].match(/<h[1-3][^>]*>([\s\S]*?)<\/h[1-3]>/i) || [])[1];
        const split = splitCardText(heading || match[2]);
        const after = source.slice(match.index + match[0].length, match.index + match[0].length + 360);
        const dek = stripTags(after.split(/<a\b/i)[0]);
        const story = split.story || (dek.length > 40 ? dek.slice(0, 280) : '');
        if (split.name.length >= 3) {
          found.push({ url, name: split.name, date: split.date, place: '', story });
        }
      }
    }
    match = re.exec(source);
  }
  return found;
}

function flightArticleCards(html) {
  const source = String(html || '');
  const re = /\\"href\\":\\"(\/(?:articles|news|this-day-in-history)\/[^"\\]+)\\"/g;
  const found = [];
  let match = re.exec(source);
  while (match) {
    const url = absoluteHistoryUrl(match[1]);
    if (url) {
      const window = source.slice(match.index, match.index + 1200);
      const texts = [...window.matchAll(/\\"children\\":\\"([^"\\]{3,280})\\"/g)]
        .map((item) => item[1].replace(/\\n/g, ' ').replace(/\\"/g, '"').trim())
        .filter((text) => !/^https?:/i.test(text) && !text.includes('className'));
      const name = texts.find((text) => text.length < 140) || '';
      const story = texts.find((text) => text.length > 40 && text !== name) || '';
      if (name.length >= 3) found.push({ url, name: name.slice(0, 160), date: '', place: '', story: story.slice(0, 280) });
    }
    match = re.exec(source);
  }
  return found;
}

function dedupeCards(cards, pageUrl, limit) {
  const seen = new Set();
  const rows = [];
  cards.forEach((card) => {
    if (!card || !card.url || !card.name) return;
    if (pageUrl && samePath(card.url, pageUrl)) return;
    if (seen.has(card.url)) return;
    seen.add(card.url);
    rows.push({
      id: storyId(card.url),
      name: card.name,
      date: card.date || '',
      place: card.place || '',
      story: card.story || '',
      url: card.url,
      section: ''
    });
  });
  return rows.slice(0, limit || 40);
}

function collectTopicArticles(html, pageUrl) {
  const title = pageTitle(html, pageUrl);
  const rows = dedupeCards(htmlCards(html).concat(flightArticleCards(html)), pageUrl, 60);
  rows.forEach((row) => {
    if (!row.place) row.place = title.slice(0, 80);
  });
  return { title, url: pageUrl, rows };
}

function articleReading(html, pageUrl) {
  const parsed = parseHistoryArticle(html, pageUrl);
  const paras = [...String(html || '').matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)]
    .map((match) => stripTags(match[1]))
    .filter((text) => text.length > 40 && !/^advertisement$/i.test(text))
    .slice(0, 8);
  const source = paras.join(' ').replace(/\s+/g, ' ').trim().slice(0, 3500);
  return {
    name: parsed.name,
    date: parsed.date,
    place: parsed.place,
    lead: parsed.story,
    source: source || parsed.story
  };
}

function pageTitle(html, pageUrl) {
  const h1 = stripTags((String(html || '').match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) || [])[1] || '');
  if (h1) return h1.slice(0, 140);
  try {
    const parts = new URL(pageUrl).pathname.split('/').filter(Boolean);
    return parts[parts.length - 1].replace(/-/g, ' ');
  } catch {
    return 'History.com';
  }
}

function parseHistoryList(html, pageUrl) {
  const fromHtml = htmlCards(html);
  const fromJson = [];
  if (!fromHtml.length) jsonBlocks(html).forEach((block) => collectJsonCards(block, fromJson, 0));
  const rows = dedupeCards(fromHtml.length ? fromHtml : fromJson, pageUrl);
  const title = pageTitle(html, pageUrl);
  rows.forEach((row) => {
    if (!row.place) row.place = title.slice(0, 80);
  });
  return {
    ok: true,
    source: 'history',
    brand: 'therapy',
    title,
    url: pageUrl,
    rows,
    links: []
  };
}

function firstParagraph(html) {
  const paras = [...String(html || '').matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)]
    .map((match) => stripTags(match[1]))
    .filter((text) => text.length > 40 && !/^advertisement$/i.test(text));
  return paras[0] ? paras[0].slice(0, 320) : '';
}

function cleanDate(value) {
  const text = String(value || '').trim();
  const iso = text.match(/^(\d{4}-\d{2}-\d{2})/);
  return (iso ? iso[1] : text).slice(0, 40);
}

function parseHistoryArticle(html, pageUrl) {
  let article = null;
  jsonBlocks(html).forEach((block) => {
    const list = Array.isArray(block) ? block : [block];
    list.forEach((item) => {
      const type = item && item['@type'];
      const kind = Array.isArray(type) ? type.join(' ') : String(type || '');
      if (item && /Article|NewsArticle|BlogPosting/.test(kind) && item.headline) article = item;
    });
  });
  const h1 = stripTags((String(html || '').match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) || [])[1] || '');
  const headline = stripTags(article && article.headline).replace(/\s*\|.*$/, '').trim();
  const name = (h1 || headline).slice(0, 160);
  if (!name) fail('Bu sayfanın başlığı okunamadı.', 422);
  const description = stripTags(article && article.description).slice(0, 320);
  const lead = firstParagraph(html);
  let story = description;
  if (lead && !description.toLowerCase().includes(lead.slice(0, 40).toLowerCase())) {
    story = (description ? description + ' ' : '') + lead;
  }
  story = story.replace(/\s+/g, ' ').trim().slice(0, 500);
  if (!story) fail('Bu sayfanın kısa özeti okunamadı. Linki tarayıcıda aç.', 422);
  return {
    ok: true,
    source: 'history',
    brand: 'therapy',
    name,
    date: cleanDate(article && article.datePublished),
    place: stripTags(article && article.articleSection).slice(0, 80),
    story,
    url: pageUrl
  };
}

async function fetchHtml(url) {
  let res;
  try {
    res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml',
        'Accept-Language': 'en-US,en;q=0.9'
      },
      redirect: 'follow',
      signal: AbortSignal.timeout(20000)
    });
  } catch {
    fail('History.com yanıt vermedi.', 502);
  }
  const html = await res.text();
  if (looksBlocked(res.status, html)) throw blockedError();
  if (!res.ok) fail('History.com sayfası açılmadı.', res.status >= 400 && res.status < 500 ? res.status : 502);
  return html;
}

async function fetchHistoryList(input) {
  const url = resolveHistoryTarget(input && (input.url || input.title || input.slug || input));
  const html = await fetchHtml(url);
  const page = parseHistoryList(html, url);
  if (!page.rows.length) fail('Bu sayfada makale kartı yok. Başka bir konu linki dene.', 422);
  return page;
}

async function fetchHistoryArticle(input) {
  const url = resolveHistoryTarget(input && (input.url || input.title || input));
  const html = await fetchHtml(url);
  return parseHistoryArticle(html, url);
}

module.exports = {
  HistoryPageError,
  SHORTCUTS,
  isHistoryInput,
  resolveHistoryTarget,
  absoluteHistoryUrl,
  looksBlocked,
  parseHistoryList,
  parseHistoryArticle,
  collectTopicArticles,
  articleReading,
  fetchHtml,
  fetchHistoryList,
  fetchHistoryArticle
};
