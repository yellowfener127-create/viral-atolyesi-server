const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const USER_AGENT = 'ViralAtolyesi/1.0 (local story reader; +https://en.wikipedia.org/wiki/User-Agent_policy)';
const USED_FILE = path.join(__dirname, 'data', 'used_stories.json');
const MAX_USED = 2000;

const NAME_COL = /name|person|victim|deceased|individual|who|isim|ad[ıi]|ki[sş]i/i;
const DATE_COL = /date|death|died|year|when|tarih|[oö]l[uü]m/i;
const PLACE_COL = /country|place|location|city|where|nation|site|missing|[uü]lke|yer|[sş]ehir|konum/i;
const STORY_COL = /detail|description|notes|circumstance|cause|summary|account|story|event|a[cç][ıi]klama|ayr[ıi]nt[ıi]|olay/i;
const IMAGE_COL = /image|picture|photo|portrait|resim|g[oö]rsel/i;
const META_SECTION = /^(notes|references|see also|external links|bibliography|further reading|sources|kaynak[cç]a|notlar|ayrıca bak[ıi]n[ıi]z)$/i;

function resolveWikiTarget(input) {
  const raw = String(input || '').replace(/\s+/g, ' ').trim();
  if (!raw) {
    const error = new Error('Wikipedia adresi veya sayfa başlığı gerekli.');
    error.statusCode = 400;
    throw error;
  }
  if (/^https?:\/\//i.test(raw)) {
    let url;
    try { url = new URL(raw); } catch {
      const error = new Error('Wikipedia adresi okunamadı.');
      error.statusCode = 400;
      throw error;
    }
    const host = url.hostname.replace(/^www\./, '');
    const match = host.match(/^([a-z-]{2,12})\.wikipedia\.org$/i);
    if (!match) {
      const error = new Error('Yalnızca Wikipedia sayfası kabul edilir.');
      error.statusCode = 400;
      throw error;
    }
    const parts = url.pathname.split('/').filter(Boolean);
    const wikiAt = parts.findIndex((part) => part === 'wiki' || part === 'w');
    const slug = wikiAt >= 0 ? parts.slice(wikiAt + 1).join('/') : parts[parts.length - 1];
    const title = decodeURIComponent(String(slug || '').replace(/_/g, ' ')).trim();
    if (!title || title.length > 300) {
      const error = new Error('Sayfa başlığı okunamadı.');
      error.statusCode = 400;
      throw error;
    }
    return { lang: match[1].toLowerCase(), title };
  }
  const title = raw.replace(/_/g, ' ').replace(/^\/+/, '').trim();
  if (!title || title.length > 300 || /[<>]/.test(title)) {
    const error = new Error('Sayfa başlığı 300 karakterden kısa olsun.');
    error.statusCode = 400;
    throw error;
  }
  return { lang: 'en', title };
}

function wikiUrl(lang, title) {
  return `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, '_'))}`;
}

function wikiWait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function wikiGet(url, attempt = 0) {
  let res;
  try {
    res = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
      signal: AbortSignal.timeout(20000)
    });
  } catch (err) {
    if (attempt < 2) {
      await wikiWait(1000 * (attempt + 1));
      return wikiGet(url, attempt + 1);
    }
    const error = new Error('Wikipedia yanıt vermedi.');
    error.statusCode = 502;
    throw error;
  }
  if ((res.status === 429 || res.status === 502 || res.status === 503) && attempt < 3) {
    const retryAfter = Number(res.headers.get('retry-after'));
    const wait = Number.isFinite(retryAfter) && retryAfter > 0
      ? Math.min(retryAfter * 1000, 12000)
      : 1500 * (attempt + 1);
    await wikiWait(wait);
    return wikiGet(url, attempt + 1);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const error = new Error('Wikipedia yanıt vermedi.');
    error.statusCode = 502;
    throw error;
  }
  if (data && data.error) {
    const missing = data.error.code === 'missingtitle';
    const error = new Error(missing ? 'Wikipedia sayfası bulunamadı.' : 'Wikipedia bu sayfayı açamadı.');
    error.statusCode = missing ? 404 : 502;
    throw error;
  }
  return data;
}

async function fetchWikipedia(input) {
  const target = resolveWikiTarget(input);
  const typed = String(input || '').trim();
  const isUrl = /^https?:\/\//i.test(typed);
  if (isUrl) return loadWikiPage(target);
  try {
    const page = await loadWikiPage(target);
    if (page.rows.length) return page;
    try {
      const gathered = await gatherTopicStories(target.lang, target.title, page);
      return gathered.rows.length ? gathered : page;
    } catch {
      return page;
    }
  } catch (err) {
    if (!err || (err.statusCode !== 404 && err.statusCode !== 502)) throw err;
    try {
      const gathered = await gatherTopicStories(target.lang, target.title, null);
      if (gathered.rows.length) return gathered;
    } catch {}
    throw err;
  }
}

async function loadWikiPage(target) {
  const api = `https://${target.lang}.wikipedia.org/w/api.php`;
  const parseUrl = new URL(api);
  parseUrl.search = new URLSearchParams({
    action: 'parse',
    page: target.title,
    prop: 'wikitext|displaytitle',
    redirects: '1',
    format: 'json',
    formatversion: '2'
  }).toString();
  const extractUrl = new URL(api);
  extractUrl.search = new URLSearchParams({
    action: 'query',
    prop: 'extracts',
    explaintext: '1',
    exchars: '1200',
    redirects: '1',
    titles: target.title,
    format: 'json',
    formatversion: '2'
  }).toString();
  const parsed = await wikiGet(parseUrl);
  const page = parsed.parse;
  if (!page || typeof page.wikitext !== 'string') {
    const error = new Error('Wikipedia sayfası bulunamadı.');
    error.statusCode = 404;
    throw error;
  }
  const built = parseWikitext(page.wikitext, page.title);
  built.rows.forEach((row) => {
    if (row.person) row.personUrl = wikiUrl(target.lang, row.person);
  });
  const redirected = Array.isArray(page.redirects) && page.redirects[0] ? page.redirects[0].from : '';
  let queryPage = {};
  if (!built.rows.length) {
    const queried = await wikiGet(extractUrl);
    queryPage = (((queried.query || {}).pages) || [])[0] || {};
  }
  return {
    ok: true,
    lang: target.lang,
    title: page.title,
    pageid: page.pageid || queryPage.pageid || null,
    url: wikiUrl(target.lang, page.title),
    redirected_from: redirected || null,
    extract: String(queryPage.extract || '').replace(/\s+/g, ' ').trim(),
    sections: built.sections,
    tables: built.tables,
    rows: built.rows,
    links: built.links
  };
}

async function gatherTopicStories(lang, query, directPage) {
  const titles = await searchWikiTitles(lang, query);
  const ordered = [];
  const seenTitles = new Set();
  const addTitle = (title) => {
    const name = String(title || '').trim();
    const key = name.toLowerCase();
    if (!name || seenTitles.has(key)) return;
    seenTitles.add(key);
    ordered.push(name);
  };
  if (directPage && directPage.title) addTitle(directPage.title);
  titles.forEach(addTitle);
  const items = [];
  if (directPage) {
    items.push({
      title: directPage.title,
      extract: directPage.extract,
      rows: directPage.rows,
      sections: directPage.sections,
      links: directPage.links
    });
  }
  let lists = 0;
  for (const title of ordered) {
    if (items.length >= 8) break;
    if (directPage && title.toLowerCase() === String(directPage.title || '').toLowerCase()) continue;
    if (/^list of /i.test(title) && lists < 1) {
      lists += 1;
      try {
        const page = await loadWikiPage({ lang, title });
        items.push({ title: page.title, extract: page.extract, rows: page.rows, sections: page.sections, links: page.links });
      } catch {}
      continue;
    }
    if (/^list of /i.test(title)) continue;
  }
  const articleTitles = ordered.filter((title) => {
    if (/^list of /i.test(title)) return false;
    if (directPage && title.toLowerCase() === String(directPage.title || '').toLowerCase()) return false;
    return !items.some((item) => item.title.toLowerCase() === title.toLowerCase());
  }).sort((a, b) => caseRank(a) - caseRank(b));
  const wanted = [];
  const seenWanted = new Set();
  caseLinks(items).concat(articleTitles).forEach((title) => {
    const key = String(title || '').toLowerCase();
    if (!title || seenWanted.has(key)) return;
    seenWanted.add(key);
    wanted.push(title);
  });
  const extracts = await fetchWikiExtracts(lang, wanted.slice(0, 10));
  extracts.forEach((item) => items.push(item));
  const rows = rowsFromTopicResults(query, items).slice(0, 50);
  return {
    ok: true,
    topic: true,
    lang,
    title: query,
    pageid: null,
    url: `https://${lang}.wikipedia.org/w/index.php?${new URLSearchParams({ search: query }).toString()}`,
    redirected_from: null,
    extract: '',
    sections: [],
    tables: [],
    rows,
    links: ordered.slice(0, 12).map((title) => ({ title, label: title }))
  };
}

async function searchWikiTitles(lang, query) {
  const terms = caseSearches(query);
  const term = terms.find((item) => /\bexperiments\b/i.test(item) && !/^list of /i.test(item)) || terms[0];
  const url = new URL(`https://${lang}.wikipedia.org/w/api.php`);
  url.search = new URLSearchParams({
    action: 'query',
    list: 'search',
    srsearch: term,
    srlimit: '10',
    srnamespace: '0',
    format: 'json',
    formatversion: '2'
  }).toString();
  const data = await wikiGet(url);
  return (((data.query || {}).search) || []).map((hit) => hit && hit.title).filter(Boolean);
}

function caseSearches(query) {
  const q = String(query || '').replace(/\s+/g, ' ').trim();
  const out = [];
  const add = (value) => {
    const text = String(value || '').replace(/\s+/g, ' ').trim();
    if (!text || out.some((item) => item.toLowerCase() === text.toLowerCase())) return;
    out.push(text);
  };
  add(q);
  const subject = q.replace(/\b(experimental|experiments|experiment|studies|study)\b/ig, ' ').replace(/\s+/g, ' ').trim();
  if (subject && subject.toLowerCase() !== q.toLowerCase()) {
    add(`${subject} experiments`);
    add(`unethical ${subject} experiments`);
    add(`list of ${subject} experiments`);
  } else if (!/^list of /i.test(q)) {
    add(`list of ${q}`);
  }
  return out.slice(0, 4);
}

async function fetchWikiExtracts(lang, titles) {
  const list = (titles || []).map((title) => String(title || '').trim()).filter(Boolean);
  if (!list.length) return [];
  const url = new URL(`https://${lang}.wikipedia.org/w/api.php`);
  url.search = new URLSearchParams({
    action: 'query',
    prop: 'extracts',
    explaintext: '1',
    exintro: '1',
    exchars: '900',
    redirects: '1',
    titles: list.join('|'),
    format: 'json',
    formatversion: '2'
  }).toString();
  const data = await wikiGet(url);
  return (((data.query || {}).pages) || []).map((page) => ({
    title: page.title,
    extract: page.extract || '',
    rows: [],
    sections: []
  })).filter((page) => page.title && !page.title.startsWith('Missing:'));
}

function caseRank(title) {
  if (/\b(experiment|experiments|study|studies)\b/i.test(title) && !/^(history of|journal of|list of|introduction to|timeline of)\b/i.test(title)) return 0;
  if (/^(history of|journal of|timeline of|introduction to)\b/i.test(title) || /\b(journal|dergisi|tarihi)\b/i.test(title)) return 2;
  return 1;
}

function caseLinks(items) {
  const titles = [];
  const seen = new Set();
  (items || []).forEach((item) => {
    (item.links || []).forEach((link) => {
      const title = String((link && link.title) || '').trim();
      const key = title.toLowerCase();
      if (!title || seen.has(key) || !/\b(experiment|experiments|study|studies|effect|trial)\b/i.test(title)) return;
      if (/^(list of|index of|outline of|history of|journal of|timeline of|introduction to)\b/i.test(title)) return;
      seen.add(key);
      titles.push(title);
    });
  });
  return titles.slice(0, 8);
}

function rowsFromTopicResults(query, items) {
  const rows = [];
  const seen = new Set();
  (items || []).forEach((item) => {
    const tableRows = Array.isArray(item.rows) ? item.rows.filter((row) => row && String(row.story || '').trim()) : [];
    if (tableRows.length) {
      tableRows.slice(0, 40).forEach((row) => pushTopicRow(rows, seen, row));
      return;
    }
    if (/^list of /i.test(item.title || '')) {
      storiesFromSections(item.title, item.sections, query).forEach((row) => pushTopicRow(rows, seen, row));
      return;
    }
    const story = storyFromArticle(item.title, item.extract, query);
    if (story) pushTopicRow(rows, seen, story);
  });
  return rows;
}

function storiesFromSections(pageTitle, sections, query) {
  return (sections || [])
    .filter((section) => section && section.kind !== 'meta' && section.title && section.text)
    .map((section) => storyFromArticle(section.title, section.text, query || pageTitle))
    .filter(Boolean)
    .slice(0, 12);
}

function storyFromArticle(title, extract, query) {
  const name = cleanInline(title);
  if (!name || /^(list of|index of|outline of|timeline of|glossary of|portal:|category:|wikipedia:|file:|help:|history of|journal of|introduction to|philosophy of)\b/i.test(name)) return null;
  if (/\b(journal|dergisi|history of|tarihi)\b/i.test(name)) return null;
  if (query && name.toLowerCase() === String(query).replace(/\s+/g, ' ').trim().toLowerCase()) return null;
  let text = String(extract || '').replace(/\s+/g, ' ').trim();
  if (!text || /may refer to[:.]/i.test(text) || /bu bir anlam ayr[ıi]m[ıi]/i.test(text)) return null;
  text = text.split(/\s+(?=References\b|See also\b|External links\b|Kaynakça\b)/)[0];
  const sentences = text.split(/(?<=[.!?])\s+/).map((part) => part.trim()).filter(Boolean);
  const definition = (sentence) => /\b(is the scientific study|is a branch of|is a subfield|is an academic discipline|is a peer-reviewed|is a scholarly journal|is a journal|was founded|was established|is the study of|olarak tanımlanır|bilimsel incelenmes|akademik dergi|kurulan dergi)\b/i.test(sentence);
  const happened = (sentence) => /\b(participants|subjects|volunteers|children|patients|prisoners|students|were told|were asked|were instructed|were assigned|were ordered|administered|conditioned|electric shock|shocked|isolated|obeyed|refused|complied|denek|katılımcı|gönüllü)\b/i.test(sentence);
  const narrative = sentences.filter((sentence) => happened(sentence) && !definition(sentence));
  if (!narrative.length) return null;
  const lead = sentences.find((sentence) => !definition(sentence) && /\b(experiment|study|deney)\b/i.test(sentence));
  const picked = [];
  if (lead) picked.push(lead);
  narrative.forEach((sentence) => {
    if (!picked.includes(sentence)) picked.push(sentence);
  });
  const story = picked.slice(0, 5).join(' ').slice(0, 900).trim();
  if (story.split(/\s+/).filter(Boolean).length < 12) return null;
  const dateMatch = story.match(/\b(\d{1,2}\s+(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{4}|(?:1[5-9]\d{2}|20\d{2}))\b/);
  const date = dateMatch ? dateMatch[0] : '';
  return {
    name: name.slice(0, 200),
    date,
    place: '',
    story,
    section: String(query || '').replace(/\s+/g, ' ').trim().slice(0, 120),
    id: storyId(name, query || name, name, date)
  };
}

function pushTopicRow(rows, seen, row) {
  const key = `${String(row.name || '').toLowerCase()}|${String(row.date || '').toLowerCase()}`;
  if (!row || !row.name || seen.has(key)) return;
  seen.add(key);
  rows.push(row);
}

function parseWikitext(wikitext, pageTitle) {
  const source = String(wikitext || '').replace(/<!--[\s\S]*?-->/g, '');
  const headings = [];
  const headingRe = /^(={2,6})\s*([^=\n]+?)\s*\1[ \t]*$/gm;
  let match = headingRe.exec(source);
  while (match) {
    headings.push({
      start: match.index,
      end: match.index + match[0].length,
      level: match[1].length,
      title: cleanInline(match[2])
    });
    match = headingRe.exec(source);
  }
  const tables = extractTables(source).map((table, index) => {
    const section = sectionAt(headings, table.start);
    const parsed = parseTable(table.raw);
    const sectionTitle = section ? section.title : '';
    return {
      index,
      section: sectionTitle,
      headers: parsed.headers,
      rows: parsed.rows.map((row) => ({
        ...row,
        section: sectionTitle,
        id: storyId(pageTitle, sectionTitle, row.name, row.date)
      }))
    };
  });
  const rows = tables.flatMap((table) => table.rows);
  const sections = headings.map((heading, index) => {
    const next = headings[index + 1];
    const slice = source.slice(heading.end, next ? next.start : source.length);
    const plain = cleanInline(slice.replace(/\{\|[\s\S]*?\|\}/g, ' ')).slice(0, 1500);
    return {
      title: heading.title,
      level: heading.level,
      index,
      kind: META_SECTION.test(heading.title) ? 'meta' : 'content',
      text: plain,
      rows: rows.filter((row) => row.section === heading.title).length
    };
  });
  return { sections, tables, rows, links: wikiLinks(source).slice(0, 40) };
}

function sectionAt(headings, offset) {
  let found = null;
  headings.forEach((heading) => {
    if (heading.start < offset) found = heading;
  });
  return found;
}

function extractTables(source) {
  const tables = [];
  let depth = 0;
  let start = -1;
  const re = /\{\||\|\}/g;
  let match = re.exec(source);
  while (match) {
    if (match[0] === '{|') {
      if (depth === 0) start = match.index;
      depth += 1;
    } else if (depth) {
      depth -= 1;
      if (depth === 0 && start >= 0) {
        tables.push({ start, raw: source.slice(start, match.index + 2) });
        start = -1;
      }
    }
    match = re.exec(source);
  }
  return tables;
}

function parseTable(raw) {
  const lines = String(raw || '').split(/\r?\n/);
  const grid = [];
  let current = null;
  let cell = null;
  lines.forEach((line) => {
    if (/^\{\|/.test(line) || /^\|\}/.test(line) || /^\|\+/.test(line)) return;
    if (/^\|-/.test(line)) {
      if (current && current.length) grid.push(current);
      current = [];
      cell = null;
      return;
    }
    const headerLine = /^!/.test(line);
    const dataLine = /^\|(?![\}\+\-])/.test(line);
    if (headerLine || dataLine) {
      if (!current) current = [];
      const parts = splitCells(line.replace(/^[!|]/, ''));
      parts.forEach((part) => {
        cell = { header: headerLine, text: stripCellAttrs(part), span: cellSpan(part) };
        current.push(cell);
      });
      return;
    }
    if (cell) cell.text += `\n${line}`;
  });
  if (current && current.length) grid.push(current);
  let headers = [];
  let startRow = 0;
  if (grid[0] && grid[0].every((item) => item.header)) {
    headers = grid[0].map((item) => cleanInline(item.text));
    startRow = 1;
  }
  const roles = headers.map(columnRole);
  let width = headers.length;
  grid.slice(startRow).forEach((row) => {
    if (row.length > width) width = row.length;
  });
  const spans = new Array(width).fill(0);
  const carried = new Array(width).fill('');
  const rows = [];
  for (let i = startRow; i < grid.length; i++) {
    const aligned = alignTableRow(grid[i], spans, carried, width);
    const values = aligned.map((value) => cleanInline(value));
    const row = mapRow(headers, roles, values);
    const nameIndex = roles.indexOf('name') >= 0 ? roles.indexOf('name') : 0;
    const person = firstPersonLink(aligned[nameIndex], row.name);
    if (person) row.person = person;
    if (row.name || row.story) rows.push(row);
  }
  return { headers: headers.filter(Boolean), rows };
}

function cellSpan(raw) {
  const match = String(raw || '').match(/rowspan\s*=\s*["']?(\d+)/i);
  const span = match ? Number(match[1]) : 1;
  return Number.isFinite(span) && span > 1 ? span : 1;
}

function alignTableRow(cells, spans, carried, width) {
  const aligned = new Array(width).fill('');
  let col = 0;
  let incoming = 0;
  while (col < width) {
    if (spans[col] > 0) {
      aligned[col] = carried[col];
      spans[col] -= 1;
      col += 1;
      continue;
    }
    if (incoming >= cells.length) break;
    const text = cells[incoming].text || '';
    aligned[col] = text;
    carried[col] = text;
    if ((cells[incoming].span || 1) > 1) spans[col] = cells[incoming].span - 1;
    incoming += 1;
    col += 1;
  }
  return aligned;
}

function splitCells(body) {
  const parts = [];
  let depth = 0;
  let start = 0;
  const text = String(body || '');
  for (let i = 0; i < text.length; i++) {
    if (text.startsWith('{{', i) || text.startsWith('[[', i)) depth += 1;
    if ((text.startsWith('}}', i) || text.startsWith(']]', i)) && depth) depth -= 1;
    const double = text.startsWith('||', i) || text.startsWith('!!', i);
    if (double && depth === 0) {
      parts.push(text.slice(start, i).trim());
      start = i + 2;
      i += 1;
    }
  }
  parts.push(text.slice(start).trim());
  return parts;
}

function stripCellAttrs(cell) {
  const text = String(cell || '').trim();
  let depth = 0;
  for (let i = 0; i < text.length; i++) {
    if (text.startsWith('{{', i) || text.startsWith('[[', i)) depth += 1;
    if ((text.startsWith('}}', i) || text.startsWith(']]', i)) && depth) depth -= 1;
    if (text[i] === '|' && depth === 0) {
      const before = text.slice(0, i);
      if (/=/.test(before) && !before.includes('[')) return text.slice(i + 1).trim();
      return text;
    }
  }
  return text;
}

function columnRole(header) {
  const name = String(header || '');
  if (IMAGE_COL.test(name)) return 'image';
  if (NAME_COL.test(name)) return 'name';
  if (DATE_COL.test(name)) return 'date';
  if (PLACE_COL.test(name)) return 'place';
  if (STORY_COL.test(name)) return 'story';
  return '';
}

function mapRow(headers, roles, values) {
  const row = { name: '', date: '', place: '', story: '', fields: {} };
  values.forEach((value, index) => {
    if (!value) return;
    const header = headers[index] || '';
    const role = roles[index] || (index === 0 && !headers.length ? 'name' : '');
    if (header) row.fields[header] = value;
    if (role === 'image') return;
    if (role && !row[role]) row[role] = value;
    else if (!role && value.length > row.story.length) row.story = value;
  });
  if (!row.name) {
    const first = values.find((value) => value && value.length < 120);
    row.name = first || '';
  }
  return {
    name: row.name.slice(0, 200),
    date: row.date.slice(0, 80),
    place: row.place.slice(0, 120),
    story: row.story.slice(0, 2500),
    fields: row.fields
  };
}

function samePerson(left, right) {
  const a = String(left || '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
  const b = String(right || '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!a || !b) return false;
  if (a === b || a.includes(b) || b.includes(a)) return true;
  const last = a.split(' ').pop();
  return last.length > 2 && b.includes(last);
}

function firstPersonLink(raw, displayName) {
  const source = String(raw || '');
  const sort = source.match(/\{\{\s*sortname\s*\|([^{}]*)\}\}/i);
  if (sort) {
    const positional = sort[1].split('|').map((part) => part.trim()).filter((part) => part && !part.includes('='));
    const target = positional[2] || [positional[0], positional[1]].filter(Boolean).join(' ');
    if (target) return target.replace(/_/g, ' ').slice(0, 180);
  }
  const re = /\[\[([^\]|#]+)(?:#[^\]|]+)?\|([^\]]+)\]\]|\[\[([^\]|#]+)(?:#[^\]]+)?\]\]/g;
  let match = re.exec(source);
  while (match) {
    const title = String(match[1] || match[3] || '').replace(/_/g, ' ').trim();
    const label = String(match[2] || title).trim();
    if (title && !/^(file|image|category|wikipedia|template|help|portal|draft):/i.test(title)) {
      const shown = displayName || label;
      if (samePerson(title, shown)) return title.slice(0, 180);
    }
    match = re.exec(source);
  }
  return '';
}

function personSummary(wikitext, title) {
  const source = String(wikitext || '').replace(/<!--[\s\S]*?-->/g, '');
  const parts = source.split(/^={2,6}\s*[^=\n]+?\s*={2,6}[ \t]*$/gm);
  const headings = [];
  const headingRe = /^={2,6}\s*([^=\n]+?)\s*={2,6}[ \t]*$/gm;
  let heading = headingRe.exec(source);
  while (heading) {
    headings.push(cleanInline(heading[1]));
    heading = headingRe.exec(source);
  }
  const lead = cleanInline(parts[0] || '').slice(0, 900);
  const wanted = /disappear|missing|found|discovery|recover|whereabouts|last seen|investigation|remains|body|vanish|kaybol|bulun/i;
  const extra = [];
  headings.forEach((name, index) => {
    if (!wanted.test(name) || META_SECTION.test(name)) return;
    const text = cleanInline(parts[index + 1] || '');
    if (text) extra.push(text.slice(0, 500));
  });
  let story = lead;
  extra.forEach((text) => {
    if (story.length >= 1400) return;
    if (!story.toLowerCase().includes(text.slice(0, 40).toLowerCase())) story = `${story} ${text}`.trim();
  });
  story = story.replace(/\s+/g, ' ').trim().slice(0, 1400);
  if (story.length < 40) {
    const error = new Error('Bu kişi sayfasında okunacak bir özet yok.');
    error.statusCode = 422;
    throw error;
  }
  return {
    name: String(title || '').slice(0, 180),
    story
  };
}

async function fetchPersonSummary(input) {
  const target = resolveWikiTarget(input);
  const api = `https://${target.lang}.wikipedia.org/w/api.php`;
  const parseUrl = new URL(api);
  parseUrl.search = new URLSearchParams({
    action: 'parse',
    page: target.title,
    prop: 'wikitext|displaytitle',
    redirects: '1',
    format: 'json',
    formatversion: '2'
  }).toString();
  const parsed = await wikiGet(parseUrl);
  const page = parsed.parse;
  if (!page || typeof page.wikitext !== 'string') {
    const error = new Error('Kişi sayfası bulunamadı.');
    error.statusCode = 404;
    throw error;
  }
  const summary = personSummary(page.wikitext, page.title);
  return {
    ok: true,
    name: page.title,
    story: summary.story,
    url: wikiUrl(target.lang, page.title)
  };
}

function cleanInline(raw) {
  let text = String(raw || '');
  text = text.replace(/<ref\b[^>]*\/>/gi, ' ');
  let guard = 0;
  while (/<ref\b[^>]*>[\s\S]*?<\/ref>/i.test(text) && guard < 20) {
    text = text.replace(/<ref\b[^>]*>[\s\S]*?<\/ref>/gi, ' ');
    guard += 1;
  }
  guard = 0;
  while (/\{\{[^{}]+\}\}/.test(text) && guard < 30) {
    text = text.replace(/\{\{([^{}]+)\}\}/g, (_, inner) => templateValue(inner));
    guard += 1;
  }
  text = text.replace(/\[\[(?:File|Image|Dosya|Dosya):[\s\S]*?\]\]/gi, ' ');
  text = text.replace(/\[\[([^\]|#]+)#([^\]|]+)\|([^\]]+)\]\]/g, '$3');
  text = text.replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, '$2');
  text = text.replace(/\[\[([^\]|#]+)(?:#[^\]]+)?\]\]/g, '$1');
  text = text.replace(/\[https?:\/\/[^\s\]]+\s+([^\]]+)\]/gi, '$1');
  text = text.replace(/\[https?:\/\/[^\]]+\]/gi, ' ');
  text = text.replace(/'{2,}/g, '');
  text = text.replace(/<[^>]+>/g, ' ');
  return text.replace(/[ \t]+\n/g, '\n').replace(/\s+/g, ' ').trim();
}

function templateValue(inner) {
  const parts = String(inner || '').split('|');
  const name = parts[0].trim().toLowerCase();
  const args = parts.slice(1).map((part) => part.trim()).filter((part) => part && !/^(nowrap|abbr|df|format|sortable)\b/i.test(part));
  const positional = args.filter((part) => !part.includes('='));
  if (name === 'dts' || name === 'date' || name === 'death date and age' || name === 'death date') return positional[positional.length - 1] || '';
  if (name === 'flag' || name === 'flagcountry' || name === 'flagicon') {
    const named = args.find((part) => /^name=/i.test(part));
    if (named) return named.slice(named.indexOf('=') + 1).trim();
    return positional[0] || '';
  }
  if (name === 'sortname') return positional.slice(0, 2).join(' ');
  if (name === 'lang' || name === 'small' || name === 'nowrap') return positional[positional.length - 1] || '';
  if (/^(cite|reflist|efn|sfn|harv|nbsp|center|sort|hs)$/.test(name)) return '';
  if (!args.length && name.length < 40) return parts[0].trim();
  return '';
}

function wikiLinks(source) {
  const links = [];
  source = String(source || '').replace(/\{\|[\s\S]*?\|\}/g, ' ');
  const seen = new Set();
  const re = /\[\[([^\]|#]+)(?:#[^\]|]+)?(?:\|([^\]]+))?\]\]/g;
  let match = re.exec(source);
  while (match) {
    const title = match[1].trim();
    if (!/^(File|Image|Category|Dosya|Kategori):/i.test(title)) {
      const label = cleanInline(match[2] || title);
      const key = title.toLowerCase();
      if (label && !seen.has(key)) {
        seen.add(key);
        links.push({ title, label });
      }
    }
    match = re.exec(source);
  }
  return links;
}

function storyId(page, section, name, date) {
  return crypto.createHash('sha1').update([page, section, name, date].join('\n')).digest('hex').slice(0, 16);
}

function readWikiStore(file) {
  const target = file || USED_FILE;
  if (!fs.existsSync(target)) return { stories: [], open: '' };
  try {
    const data = JSON.parse(fs.readFileSync(target, 'utf8'));
    const list = Array.isArray(data) ? data : data.stories;
    return {
      stories: Array.isArray(list) ? list : [],
      open: String((data && data.open) || '').trim().slice(0, 500)
    };
  } catch {
    return { stories: [], open: '' };
  }
}

function writeWikiStore(store, file) {
  const target = file || USED_FILE;
  fs.mkdirSync(path.dirname(target), { recursive: true });
  const body = JSON.stringify({
    open: String((store && store.open) || '').trim().slice(0, 500),
    stories: ((store && store.stories) || []).slice(-MAX_USED)
  }, null, 2);
  const tmp = `${target}.tmp`;
  fs.writeFileSync(tmp, body);
  fs.renameSync(tmp, target);
}

function readUsedStories(file) {
  return readWikiStore(file).stories;
}

function readOpenPage(file) {
  return readWikiStore(file).open;
}

function saveOpenPage(query, file) {
  const open = String(query || '').replace(/\s+/g, ' ').trim().slice(0, 500);
  if (!open) {
    const error = new Error('Açık kalacak Wikipedia linki gerekli.');
    error.statusCode = 400;
    throw error;
  }
  const store = readWikiStore(file);
  store.open = open;
  writeWikiStore(store, file);
  return { ok: true, open };
}

function writeUsedStories(list, file) {
  const store = readWikiStore(file);
  store.stories = list;
  writeWikiStore(store, file);
}

function saveUsedStory(entry, file) {
  const id = String(entry && entry.id || '').trim();
  if (!/^[A-Za-z0-9_-]{4,80}$/.test(id)) {
    const error = new Error('Hikâye kimliği geçersiz.');
    error.statusCode = 400;
    throw error;
  }
  const all = readUsedStories(file);
  const prior = all.find((item) => item && item.id === id) || {};
  const list = all.filter((item) => item && item.id !== id);
  if (entry.remove) {
    writeUsedStories(list, file);
    return { ok: true, removed: true, id, stories: list };
  }
  const title = String(entry.title || entry.name || prior.title || '').replace(/\s+/g, ' ').trim().slice(0, 300);
  if (!title) {
    const error = new Error('Hikâye başlığı gerekli.');
    error.statusCode = 400;
    throw error;
  }
  const has = (key) => Object.prototype.hasOwnProperty.call(entry, key);
  const saved = {
    id,
    title,
    page: String(has('page') ? entry.page : (prior.page || '')).replace(/\s+/g, ' ').trim().slice(0, 300),
    video: has('video') ? Boolean(entry.video) : Boolean(prior.video),
    marked: has('marked') ? Boolean(entry.marked) : (prior.marked == null ? true : Boolean(prior.marked)),
    updated_at: new Date().toISOString()
  };
  if (!saved.video && !saved.marked) {
    writeUsedStories(list, file);
    return { ok: true, removed: true, id, stories: list };
  }
  list.push(saved);
  writeUsedStories(list, file);
  return { ok: true, story: saved, stories: list };
}

function wikiCredit(url) {
  const link = String(url || '').trim();
  if (!/^https:\/\/(?:[a-z0-9-]+\.)?wikipedia\.org\/wiki\/\S+$/i.test(link)) return '';
  return `Source: ${link} · Wikipedia, CC BY-SA 4.0`;
}

module.exports = {
  USED_FILE,
  resolveWikiTarget,
  parseWikitext,
  fetchWikipedia,
  fetchPersonSummary,
  personSummary,
  firstPersonLink,
  rowsFromTopicResults,
  storyFromArticle,
  readUsedStories,
  readOpenPage,
  saveOpenPage,
  saveUsedStory,
  storyId,
  wikiCredit
};
