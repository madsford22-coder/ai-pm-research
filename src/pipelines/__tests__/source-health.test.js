const fs = require('fs');
const os = require('os');
const path = require('path');
const { checkSourceHealthPipeline, applyFixes, mergeState, candidateFeeds, advertisedFeeds } = require('../source-health');

const NOW = new Date('2026-12-20T15:00:00Z');
const rss = dates => `<?xml version="1.0"?><rss><channel>${dates.map((d, i) =>
  `<item><title>Post ${i}</title><link>https://x/${i}</link><pubDate>${new Date(d).toUTCString()}</pubDate></item>`).join('')}</channel></rss>`;

function fakeFetch(routes) {
  return async url => {
    const body = routes[url];
    if (body === undefined) return { ok: false, status: 404, text: async () => '', url };
    return { ok: true, status: 200, text: async () => body, url };
  };
}

function companiesFile(text) {
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'sh-')), 'companies.md');
  fs.writeFileSync(f, text);
  return f;
}

const COMPANIES = `# Companies

## Google
**Primary sources:**
- https://blog.google/technology/ai/
- https://deepmind.google/blog/ (feed_url: https://deepmind.google/blog/rss.xml)

---

## Quietco
**Primary sources:**
- https://quiet.co/blog (feed_url: https://quiet.co/blog/rss.xml)

---
`;

describe('source health', () => {
  test('replays the Neon miss: a moved page with no feed gets healed from its advertised feed', async () => {
    const file = companiesFile(COMPANIES);
    const healed = file + '.healed';
    const routes = {
      // The old landing page still loads but advertises a new feed location
      'https://blog.google/technology/ai/': '<html><head><link rel="alternate" type="application/rss+xml" href="/innovation-and-ai/rss/"></head></html>',
      'https://blog.google/innovation-and-ai/rss/': rss(['2026-12-18', '2026-11-18']),
      'https://deepmind.google/blog/rss.xml': rss(['2026-12-16']),
      'https://quiet.co/blog/rss.xml': rss(['2026-11-01']),
    };
    const report = await checkSourceHealthPipeline({ companiesFile: file, healedFile: healed, today: '2026-12-20', fetchImpl: fakeFetch(routes), now: NOW });

    const byUrl = Object.fromEntries(report.results.map(r => [r.url, r]));
    // The page advertises a working feed, so it is read directly and counts as healthy
    expect(byUrl['https://blog.google/technology/ai/'].status).toBe('healthy');
    expect(byUrl['https://deepmind.google/blog/'].status).toBe('healthy');
    expect(byUrl['https://quiet.co/blog'].status).toBe('quiet');
  });

  test('a broken explicit feed is replaced by a fresh one found nearby, in a healed copy only', async () => {
    const file = companiesFile(COMPANIES.replace('- https://blog.google/technology/ai/', '- https://blog.google/technology/ai/ (feed_url: https://blog.google/technology/ai/old.xml)'));
    const healed = file + '.healed';
    const routes = {
      'https://blog.google/technology/ai/': '<html></html>',
      'https://blog.google/technology/ai/rss/': rss(['2026-12-19']),
      'https://deepmind.google/blog/rss.xml': rss(['2026-12-16']),
      'https://quiet.co/blog/rss.xml': rss(['2026-12-10']),
    };
    const report = await checkSourceHealthPipeline({ companiesFile: file, healedFile: healed, today: '2026-12-20', fetchImpl: fakeFetch(routes), now: NOW });
    const google = report.results.find(r => r.url === 'https://blog.google/technology/ai/');
    expect(google.status).toBe('broken');
    expect(google.fix.feedUrl).toBe('https://blog.google/technology/ai/rss/');
    expect(fs.readFileSync(healed, 'utf-8')).toContain('- https://blog.google/technology/ai/ (feed_url: https://blog.google/technology/ai/rss/)');
    // The real config is untouched
    expect(fs.readFileSync(file, 'utf-8')).toContain('old.xml');
    expect(report.blind).toEqual([]);
  });

  test('does not "fix" a source with a feed the company already reads', async () => {
    const file = companiesFile(`# C\n\n## Antigravity\n**Primary sources:**\n- https://ag.google/blog/ (feed_url: https://ag.google/blog/rss.xml)\n- https://ag.google/docs/changelog/\n\n---\n`);
    const routes = {
      'https://ag.google/blog/rss.xml': rss(['2026-12-18']),
      'https://ag.google/docs/changelog/': '<html></html>',
      'https://ag.google/blog/feed.xml': rss(['2026-12-18']),
    };
    const report = await checkSourceHealthPipeline({ companiesFile: file, today: '2026-12-20', fetchImpl: fakeFetch(routes), now: NOW });
    expect(report.fixes).toEqual([]);
    expect(report.results.find(r => r.url.includes('changelog')).status).toBe('page-only');
  });

  test('separates sites that refuse readers from sites that just have no feed', async () => {
    const file = companiesFile('# C\n\n## Shut\n**Primary sources:**\n- https://shut.co/blog (feed_url: scrape)\n\n---\n\n## Plain\n**Primary sources:**\n- https://plain.co/blog (feed_url: scrape)\n\n---\n');
    const fetchImpl = async url => (url.includes('shut.co') ? { ok: false, status: 403, text: async () => '', url } : fakeFetch({ 'https://plain.co/blog': '<html></html>' })(url));
    const report = await checkSourceHealthPipeline({ companiesFile: file, today: '2026-12-20', fetchImpl, now: NOW });
    expect(report.blind).toEqual(['Shut', 'Plain']);
    expect(report.blocked).toEqual(['Shut']);
  });

  test('alerts fire once when a source breaks, not every day', () => {
    const r = [{ company: 'A', url: 'u', status: 'broken', detail: 'HTTP 404', fix: null }];
    const day1 = mergeState({}, r, '2026-12-20');
    expect(day1.newlyUnhealthy).toHaveLength(1);
    const day2 = mergeState(day1.state, r, '2026-12-21');
    expect(day2.newlyUnhealthy).toHaveLength(0);
    expect(day2.state.sources['A | u'].unhealthySince).toBe('2026-12-20');
  });

  test('applyFixes swaps a scrape annotation for the found feed', () => {
    const text = '- https://stripe.com/blog (feed_url: scrape)\n';
    const out = applyFixes(text, [{ url: 'https://stripe.com/blog', fix: { feedUrl: 'https://stripe.com/blog/feed.rss' } }]);
    expect(out).toBe('- https://stripe.com/blog (feed_url: https://stripe.com/blog/feed.rss)\n');
  });

  test('candidate feeds include advertised links first, then common paths', () => {
    const html = '<link type="application/atom+xml" rel="alternate" href="https://x.com/a.atom">';
    expect(advertisedFeeds(html, 'https://x.com/blog')).toEqual(['https://x.com/a.atom']);
    const c = candidateFeeds('https://x.com/blog', html);
    expect(c[0]).toBe('https://x.com/a.atom');
    expect(c).toContain('https://x.com/blog/rss.xml');
    expect(c).toContain('https://x.com/feed');
  });
});
