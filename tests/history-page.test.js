const test = require('node:test');
const assert = require('node:assert/strict');
const history = require('../history-page');

const LIST_HTML = `
<html><head></head><body>
<h1>Prehistory</h1>
<script id="__NEXT_DATA__" type="application/json">{"props":{"cards":[{"headline":"Hidden JSON Card","url":"https://www.history.com/articles/hidden-json-card","description":"Only used when the HTML has no cards."}]}}</script>
<a href="/articles/why-did-the-dinosaurs-die-out"><h3>Why Did the Dinosaurs Die Out?</h3></a>
The die-off of the dinosaurs took place some 65.5 million years ago.
<a href="/topics/colonial-america">Colonial America</a>
<a href="https://example.com/articles/not-history">Outside</a>
<a href="/this-day-in-history/november-29/sand-creek-massacre">1864 Sand Creek massacre On November 29, 1864, a peaceful band was attacked.</a>
</body></html>
`;

const ARTICLE_HTML = `
<html><head>
<script type="application/ld+json">{"@type":"Article","headline":"Why Did the Dinosaurs Die Out? - Causes & Dates | HISTORY","description":"A short public summary of the extinction.","datePublished":"2020-01-02T12:22:09.000Z","articleSection":"Prehistory","url":"https://www.history.com/articles/why-did-the-dinosaurs-die-out"}</script>
</head><body>
<h1>Why Did the Dinosaurs Die Out?</h1>
<p>The first paragraph is a lead the reader can glance at before writing their own words.</p>
<p>${'Later paragraph. '.repeat(40)}</p>
</body></html>
`;

test('a history shortcut and a history url resolve, other hosts do not', () => {
  assert.equal(history.isHistoryInput('pre-history'), true);
  assert.equal(history.isHistoryInput('psychology experiments'), false);
  assert.equal(
    history.resolveHistoryTarget('Science & Inventions'),
    'https://www.history.com/topics/inventions'
  );
  assert.equal(
    history.resolveHistoryTarget('https://www.history.com/topics/pre-history'),
    'https://www.history.com/topics/pre-history'
  );
  assert.throws(() => history.resolveHistoryTarget('https://example.com/topics/pre-history'), /history\.com/);
});

test('topic cards keep title, short dek, and this-day year', () => {
  const page = history.parseHistoryList(LIST_HTML, 'https://www.history.com/topics/pre-history');
  assert.equal(page.brand, 'therapy');
  assert.equal(page.rows.length, 2);
  assert.equal(page.rows[0].name, 'Why Did the Dinosaurs Die Out?');
  assert.match(page.rows[0].story, /65\.5 million years/);
  assert.equal(page.rows[0].url, 'https://www.history.com/articles/why-did-the-dinosaurs-die-out');
  assert.equal(page.rows[1].date, '1864');
  assert.equal(page.rows[1].name, 'Sand Creek massacre');
  assert.equal(page.rows.some((row) => /example\.com/.test(row.url)), false);
  assert.equal(page.rows.some((row) => /colonial-america/.test(row.url)), false);
});

test('embedded json cards are used when the html has no article links', () => {
  const html = '<script id="__NEXT_DATA__" type="application/json">{"props":{"cards":[{"headline":"Hidden JSON Card","url":"/articles/hidden-json-card","description":"A card summary."}]}}</script>';
  const page = history.parseHistoryList(html, 'https://www.history.com/topics/pre-history');
  assert.equal(page.rows.length, 1);
  assert.equal(page.rows[0].name, 'Hidden JSON Card');
  assert.equal(page.rows[0].story, 'A card summary.');
});

test('an article read stays a short lead', () => {
  const article = history.parseHistoryArticle(ARTICLE_HTML, 'https://www.history.com/articles/why-did-the-dinosaurs-die-out');
  assert.equal(article.name, 'Why Did the Dinosaurs Die Out?');
  assert.equal(article.date, '2020-01-02');
  assert.equal(article.place, 'Prehistory');
  assert.match(article.story, /short public summary/);
  assert.match(article.story, /first paragraph/);
  assert.equal(/Later paragraph/.test(article.story), false);
  assert.ok(article.story.length <= 500);
});

test('a blocked response is a clear error, not a browser install', () => {
  assert.equal(history.looksBlocked(403, 'nope'), true);
  assert.equal(history.looksBlocked(200, '<html><h1>Prehistory</h1><a href="/articles/one">One</a></html>'), false);
  assert.equal(history.looksBlocked(200, '<html>Just a moment</html>'), true);
});
