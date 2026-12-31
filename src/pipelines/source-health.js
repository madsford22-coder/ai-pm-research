/**
 * Source health check and self-healing for company sources
 *
 * Why this exists: in Nov 2026 Google moved its AI blog, the configured source
 * quietly returned almost nothing, and the memo missed Gemini 4 Neon. Nothing
 * errored, so nobody noticed. This pipeline makes an empty source visible.
 *
 * For every source in context/companies.md it:
 * 1. Reads the feed (explicit feed_url, or one discovered from the page)
 * 2. Classifies it: healthy, quiet, stale, broken or page-only
 * 3. For anything not healthy, looks for a working feed nearby
 * 4. Writes a healed companies file that uses the working feed for today,
 *    without editing context/companies.md (Madison approves permanent fixes)
 */

const fs = require('fs');
const { parseRSSFeed } = require('../adapters/rss');
const { parseCompaniesFile } = require('../adapters/markdown');

const STALE_DAYS = 14;    // no new item in this long means something may be wrong
const QUIET_DAYS = 60;    // a working feed with nothing for this long is "quiet", not broken
const FETCH_TIMEOUT_MS = 8000;
const CONCURRENCY = 8;
const UA = 'Mozilla/5.0 (compatible; ai-pm-research source-health/1.0)';

const COMMON_FEED_PATHS = ['feed', 'feed/', 'rss', 'rss/', 'rss.xml', 'feed.xml', 'feed.rss', 'atom.xml', 'index.xml'];

async function fetchText(url, fetchImpl = fetch) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetchImpl(url, { headers: { 'User-Agent': UA }, redirect: 'follow', signal: controller.signal });
    const text = await res.text();
    return { ok: res.ok, status: res.status, text, finalUrl: res.url || url };
  } catch (err) {
    return { ok: false, status: 0, text: '', error: err.name === 'AbortError' ? 'timeout' : err.message };
  } finally {
    clearTimeout(timer);
  }
}

function looksLikeFeed(text) {
  return /<(rss|feed|rdf:RDF)[\s>]/i.test(text.slice(0, 2000));
}

/** Read a feed and return { items, latest } where latest is the newest dated item */
function readFeed(text) {
  const { posts } = parseRSSFeed(text, { daysBack: 3650 });
  const dates = posts.map(p => p.published).filter(Boolean).map(d => new Date(d)).filter(d => !isNaN(d));
  const latest = dates.length ? new Date(Math.max(...dates)) : null;
  return { items: posts.length, latest };
}

function daysSince(date, now) {
  return date ? Math.floor((now - date) / 86400000) : null;
}

/** Feed URLs a page advertises in <link rel="alternate"> tags */
function advertisedFeeds(html, baseUrl) {
  const out = [];
  const re = /<link[^>]+type=["']application\/(rss|atom)\+xml["'][^>]*>/gi;
  for (const m of html.matchAll(re)) {
    const href = m[0].match(/href=["']([^"']+)["']/i);
    if (href) {
      try { out.push(new URL(href[1], baseUrl).toString()); } catch (_) { /* ignore bad href */ }
    }
  }
  return out;
}

/** Candidate feed URLs to try for a source, most specific first */
function candidateFeeds(sourceUrl, pageHtml) {
  const set = new Set();
  if (pageHtml) advertisedFeeds(pageHtml, sourceUrl).forEach(u => set.add(u));
  let u;
  try { u = new URL(sourceUrl); } catch (_) { return [...set]; }
  const dir = u.pathname.endsWith('/') ? u.pathname : u.pathname + '/';
  for (const p of COMMON_FEED_PATHS) set.add(`${u.origin}${dir}${p}`);
  for (const p of COMMON_FEED_PATHS) set.add(`${u.origin}/${p}`);
  for (const p of ['rss.xml', 'feed.xml']) set.add(`${u.origin}/blog/${p}`);
  return [...set];
}

/**
 * Look for a working, fresh feed for a source. Returns { feedUrl, latest } or null.
 */
async function discoverFeed(sourceUrl, currentFeed, now, fetchImpl, skip = new Set()) {
  const page = await fetchText(sourceUrl, fetchImpl);
  const html = page.ok && !looksLikeFeed(page.text) ? page.text : '';
  const candidates = candidateFeeds(page.finalUrl || sourceUrl, html)
    .filter(c => c !== currentFeed && !skip.has(c) && !sameFeedFolder(c, skip));
  // Try candidates in parallel, then keep the first fresh one in priority order
  const checks = await Promise.all(candidates.map(async c => {
    const r = await fetchText(c, fetchImpl);
    if (!r.ok || !looksLikeFeed(r.text)) return null;
    const { items, latest } = readFeed(r.text);
    const age = daysSince(latest, now);
    return items > 0 && age !== null && age <= STALE_DAYS ? { feedUrl: c, latest: latest.toISOString().slice(0, 10) } : null;
  }));
  return checks.find(Boolean) || null;
}

/** True if url sits in the same folder as a feed the company already reads (e.g. blog/rss.xml vs blog/feed.xml) */
function sameFeedFolder(url, feeds) {
  const folder = u => { try { const x = new URL(u); return x.origin + x.pathname.replace(/[^/]*$/, ''); } catch (_) { return u; } };
  const f = folder(url);
  return [...feeds].some(existing => folder(existing) === f);
}

/** List every source as { company, url, feed } where feed is a URL, 'scrape' or null */
function listSources(companies) {
  const sources = [];
  for (const c of companies) {
    for (const url of c.blogs || []) {
      sources.push({ company: c.name, url, feed: (c.blogFeedUrls || {})[url] || null });
    }
    for (const url of c.changelogs || []) {
      sources.push({ company: c.name, url, feed: null });
    }
  }
  return sources;
}

/**
 * Check one source. Status meanings:
 *   healthy   - feed has an item from the last 14 days
 *   quiet     - feed works but the newest item is 14-60 days old (often just a slow company)
 *   stale     - feed works but nothing for 60+ days, or it has no dated items
 *   broken    - feed or page could not be read (404, 403, timeout)
 *   page-only - no feed configured or found; only a web page to read
 */
async function checkSource(source, now, fetchImpl, companyFeeds = new Set()) {
  const result = { ...source, status: null, latest: null, detail: null, fix: null };
  let feedUrl = source.feed && source.feed !== 'scrape' ? source.feed : null;

  if (!feedUrl) {
    // Try the page itself: some "blog" URLs are feeds, others advertise one
    const page = await fetchText(source.url, fetchImpl);
    if (page.ok && looksLikeFeed(page.text)) {
      feedUrl = source.url;
    } else if (page.ok) {
      const adv = advertisedFeeds(page.text, page.finalUrl || source.url)[0];
      if (adv) feedUrl = adv;
    } else {
      result.status = 'broken';
      result.detail = page.status ? `HTTP ${page.status}` : page.error;
    }
  }

  if (feedUrl) {
    const r = await fetchText(feedUrl, fetchImpl);
    if (!r.ok || !looksLikeFeed(r.text)) {
      result.status = 'broken';
      result.detail = r.ok ? `not a feed: ${feedUrl}` : `${r.status ? 'HTTP ' + r.status : r.error} on ${feedUrl}`;
    } else {
      const { items, latest } = readFeed(r.text);
      const age = daysSince(latest, now);
      result.latest = latest ? latest.toISOString().slice(0, 10) : null;
      result.readFeed = feedUrl;
      if (age !== null && age <= STALE_DAYS) result.status = 'healthy';
      else if (age !== null && age <= QUIET_DAYS) result.status = 'quiet';
      else result.status = 'stale';
      result.detail = items === 0 ? 'feed has no items' : (age === null ? 'no dated items' : `newest item ${age} days old`);
    }
  } else if (!result.status) {
    result.status = 'page-only';
    result.detail = 'no feed configured or advertised';
  }

  if (result.status !== 'healthy') {
    // Skip feeds this company already reads through another source
    const found = await discoverFeed(source.url, feedUrl, now, fetchImpl, companyFeeds);
    if (found) result.fix = found;
  }
  return result;
}

async function runPool(items, limit, fn) {
  const out = new Array(items.length);
  let i = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (i < items.length) {
      const idx = i++;
      out[idx] = await fn(items[idx]);
    }
  });
  await Promise.all(workers);
  return out;
}

/**
 * Rewrite companies.md text so healed sources use the working feed. Only touches
 * the source line of each fixed URL.
 */
function applyFixes(companiesText, results) {
  let text = companiesText;
  for (const r of results) {
    if (!r.fix) continue;
    const lines = text.split('\n');
    const idx = lines.findIndex(l => /^\s*-\s/.test(l) && l.includes(r.url) && !l.includes(`feed_url: ${r.fix.feedUrl}`));
    if (idx === -1) continue;
    const base = lines[idx].replace(/\s*\(feed_url:[^)]*\)/, '');
    lines[idx] = `${base} (feed_url: ${r.fix.feedUrl})`;
    text = lines.join('\n');
  }
  return text;
}

/**
 * Compare with yesterday's state so alerts fire once when a source goes bad,
 * not every day.
 */
function mergeState(prevState, results, todayStr) {
  const state = { updated: todayStr, sources: {} };
  const newlyUnhealthy = [];
  const newFixes = [];
  for (const r of results) {
    const key = `${r.company} | ${r.url}`;
    const prev = (prevState.sources || {})[key];
    const unhealthy = r.status === 'broken' || r.status === 'stale';
    const since = unhealthy ? (prev && prev.unhealthySince) || todayStr : null;
    if (unhealthy && (!prev || !prev.unhealthySince)) newlyUnhealthy.push(r);
    if (r.fix && (!prev || prev.fix !== r.fix.feedUrl)) newFixes.push(r);
    state.sources[key] = {
      company: r.company, url: r.url, status: r.status, latest: r.latest, detail: r.detail,
      fix: r.fix ? r.fix.feedUrl : null, unhealthySince: since,
    };
  }
  return { state, newlyUnhealthy, newFixes };
}

async function checkSourceHealthPipeline({ companiesFile, stateFile, healedFile, today, fetchImpl = fetch, now = new Date() }) {
  const companies = parseCompaniesFile(companiesFile);
  const sources = listSources(companies);
  const feedsByCompany = {};
  for (const s of sources) {
    if (s.feed && s.feed !== 'scrape') (feedsByCompany[s.company] = feedsByCompany[s.company] || new Set()).add(s.feed);
  }
  const results = await runPool(sources, CONCURRENCY, s => checkSource(s, now, fetchImpl, feedsByCompany[s.company]));

  const prevState = stateFile && fs.existsSync(stateFile) ? JSON.parse(fs.readFileSync(stateFile, 'utf-8')) : {};
  const { state, newlyUnhealthy, newFixes } = mergeState(prevState, results, today);

  const fixes = results.filter(r => r.fix);
  if (healedFile) {
    fs.writeFileSync(healedFile, applyFixes(fs.readFileSync(companiesFile, 'utf-8'), results), 'utf-8');
  }

  const counts = results.reduce((acc, r) => { acc[r.status] = (acc[r.status] || 0) + 1; return acc; }, {});
  const companyStatus = {};
  for (const r of results) {
    const ok = r.status === 'healthy' || r.status === 'quiet' || !!r.fix;
    companyStatus[r.company] = companyStatus[r.company] || ok;
  }
  const companiesHealthy = Object.values(companyStatus).filter(Boolean).length;

  return {
    today,
    totals: { sources: results.length, companies: Object.keys(companyStatus).length, companiesHealthy, ...counts },
    results,
    fixes: fixes.map(r => ({ company: r.company, url: r.url, oldFeed: r.readFeed || r.feed || null, newFeed: r.fix.feedUrl, latest: r.fix.latest })),
    newFixes: newFixes.map(r => r.url),
    newlyUnhealthy: newlyUnhealthy.map(r => ({ company: r.company, url: r.url, status: r.status, detail: r.detail })),
    blind: Object.entries(companyStatus).filter(([, ok]) => !ok).map(([c]) => c),
    // Blind because the site refuses automated readers. These get their own deeper web search.
    blocked: Object.entries(companyStatus).filter(([c, ok]) => !ok && results.some(r => r.company === c && /^HTTP (401|403)\b/.test(r.detail || ''))).map(([c]) => c),
    state,
  };
}

function formatHealthMarkdown(report) {
  const t = report.totals;
  const lines = [
    `Sources checked: ${t.sources} across ${t.companies} companies. ${t.companiesHealthy}/${t.companies} companies have at least one working source.`,
    `Status counts: ${['healthy', 'quiet', 'stale', 'broken', 'page-only'].map(s => `${s} ${t[s] || 0}`).join(', ')}`,
  ];
  if (report.fixes.length) {
    lines.push('', 'Self-healed for today (using a working feed found automatically):');
    report.fixes.forEach(f => lines.push(`- ${f.company}: ${f.url} -> ${f.newFeed} (newest item ${f.latest})`));
  }
  if (report.blind.length) {
    lines.push('', `No working feed, covered by the company web search: ${report.blind.join(', ')}`);
  }
  return lines.join('\n');
}

module.exports = {
  checkSourceHealthPipeline,
  formatHealthMarkdown,
  // exported for tests
  candidateFeeds,
  advertisedFeeds,
  applyFixes,
  mergeState,
  readFeed,
  listSources,
  checkSource,
};
