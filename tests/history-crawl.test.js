const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const history = require('../history-page');
const crawl = require('../history-crawl');

const TOPIC = `
<h1>Ancient China</h1>
<a href="/articles/visible-wall"><h3>Visible Wall</h3></a>
A card dek long enough to describe the visible wall article.
<a href="/topics/colonial-america">Colonial America</a>
<a href="/articles/a-video/videos">Skip video</a>
<script>\\"href\\":\\"/articles/hidden-wall\\" \\"children\\":\\"Hidden Wall\\" \\"children\\":\\"A hidden card summary that is long enough to keep in the list.\\"</script>
`;

const ARTICLE = `
<script type="application/ld+json">{"@type":"Article","headline":"Visible Wall","description":"A short public summary of the wall.","datePublished":"2020-01-02","articleSection":"China"}</script>
<h1>Visible Wall</h1>
<p>The first paragraph is a lead the reader can glance at before writing their own words.</p>
<p>${'Later paragraph that must not be stored. '.repeat(30)}</p>
`;

test('topic collection keeps visible and load-more article cards', () => {
  const page = history.collectTopicArticles(TOPIC, 'https://www.history.com/topics/ancient-china');
  const urls = page.rows.map((row) => row.url);
  assert.equal(urls.includes('https://www.history.com/articles/visible-wall'), true);
  assert.equal(urls.includes('https://www.history.com/articles/hidden-wall'), true);
  assert.equal(urls.some((url) => /colonial-america|videos/.test(url)), false);
  const hidden = page.rows.find((row) => row.url.endsWith('/hidden-wall'));
  assert.equal(hidden.name, 'Hidden Wall');
});

test('a failed article does not stop the crawl and a ready summary is reused', async () => {
  const store = path.join(os.tmpdir(), 'therapy-history-' + Date.now() + '.json');
  crawl.writeStore({
    topicUrl: 'https://www.history.com/topics/ancient-china',
    items: [{
      id: 'keep',
      url: 'https://www.history.com/articles/visible-wall',
      name: 'Visible Wall',
      summary: 'The wall was already summarized in four plain sentences for the panel.',
      status: 'ready',
      used: true
    }]
  }, store);
  let asked = 0;
  const job = {
    id: 'jobtest',
    status: 'running',
    topicUrl: 'https://www.history.com/topics/ancient-china',
    apiKey: 'test-key',
    items: [],
    error: ''
  };
  await crawl.runCrawl(job, {
    storeFile: store,
    fetchHtml: async (url) => {
      if (String(url).includes('hidden-wall')) throw new Error('History.com bu makaleyi geri çevirdi.');
      return url.includes('/topics/') ? TOPIC : ARTICLE;
    },
    ask: async () => {
      asked += 1;
      return { summary: 'This should not be called for a saved summary or a failed page at all today.', date: '', place: '' };
    }
  });
  assert.equal(job.status, 'done');
  assert.equal(asked, 0);
  const saved = crawl.readStore(store);
  const visible = saved.items.find((item) => item.url.endsWith('/visible-wall'));
  const hidden = saved.items.find((item) => item.url.endsWith('/hidden-wall'));
  assert.equal(visible.used, true);
  assert.equal(hidden.status, 'error');
  assert.match(hidden.error, /geri çevirdi/);
  assert.equal(JSON.stringify(saved).includes('Later paragraph'), false);
  fs.rmSync(store, { force: true });
});

test('the summary prompt forbids copying and chaos cannot start a therapy crawl', () => {
  const prompt = crawl.summaryPrompt({ name: 'Wall', date: '', place: '', source: 'A short reading.' });
  assert.match(prompt, /kopyalama/);
  assert.throws(() => crawl.startCrawl({ brand: 'chaos', topicUrl: 'https://www.history.com/topics/ancient-china', apiKey: 'test-key' }), /Therapy/);
});
