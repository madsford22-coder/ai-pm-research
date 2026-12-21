/**
 * Company web sweep
 *
 * Covers companies with no working feed (the "blind" list from the source
 * health check). Their pages are still read by the scraper, but most of those
 * pages have no readable dates, so the scraper usually returns nothing. Once a
 * day this asks Claude (with web search) what each blind company shipped or
 * announced in the last few days, then drops anything recent memos already
 * covered. The result goes into the memo input as company updates.
 */

const fs = require('fs');
const path = require('path');

const SWEEP_DAYS = 3;
const MEMO_LOOKBACK_DAYS = 7;
const BATCH_SIZE = 4;
const MODEL = 'claude-sonnet-5';
const FALLBACK_MODEL = 'claude-haiku-4-5-20251001';

/** Pull the site domains for each company from companies.md so searches stay first-party */
function companySites(companiesText, names) {
  const sections = companiesText.split(/\n(?=## )/);
  return names.map(name => {
    const sec = sections.find(s => s.startsWith(`## ${name}\n`) || s.startsWith(`## ${name} `) || s.startsWith(`## ${name}\r`));
    const domains = new Set();
    if (sec) {
      for (const m of sec.matchAll(/^\s*-\s*(https?:\/\/[^\s)]+)/gm)) {
        try { domains.add(new URL(m[1]).hostname.replace(/^www\./, '')); } catch (_) { /* skip */ }
      }
    }
    return { name, domains: [...domains] };
  });
}

function sinceDate(today, days) {
  return new Date(new Date(today + 'T12:00:00Z').getTime() - days * 86400000).toISOString().slice(0, 10);
}

function buildPrompt(today, companies, days = SWEEP_DAYS) {
  const since = sinceDate(today, days);
  const list = companies.map(c => `- ${c.name}${c.domains.length ? ` (${c.domains.join(', ')})` : ''}`).join('\n');
  return `Today is ${today}. For each company below, find product news it published or that was reported between ${since} and ${today}.

${list}

Include: product or feature launches, new models, pricing or availability changes, major integrations, and official blog posts or changelog entries about the product.
Exclude: funding, hiring, events, opinion pieces about the company, and anything published before ${since}.

Rules:
- Use at most ${Math.min(2 * companies.length, 8)} web searches. Prefer the company's own site, then reputable news.
- Only report items you found a dated source for. Do not guess. Many companies will have nothing, which is fine.
- Check the date carefully. Skip anything older than ${since}.

Reply with only a JSON array, no prose. Each element:
{"company": "exact name from the list", "title": "short headline", "date": "YYYY-MM-DD", "what": "one sentence on what shipped", "url": "https://..."}
If there was nothing, reply [].`;
}

function parseItems(text) {
  const start = text.indexOf('[');
  const end = text.lastIndexOf(']');
  if (start === -1 || end <= start) return null;
  const raw = text.slice(start, end + 1);
  for (const candidate of [raw, raw.replace(/\s*\n\s*/g, ' ')]) {
    try {
      const arr = JSON.parse(candidate);
      if (Array.isArray(arr)) {
        return arr.filter(x => x && x.company && x.title && x.url).map(x => ({
          company: String(x.company).trim(),
          title: String(x.title).trim(),
          date: x.date ? String(x.date).slice(0, 10) : null,
          what: x.what ? String(x.what).trim() : '',
          url: String(x.url).trim(),
        }));
      }
    } catch (_) { /* try next */ }
  }
  return null;
}

async function askBatch(anthropic, today, companies, log) {
  const prompt = buildPrompt(today, companies);
  let lastErr = null;
  for (const model of [MODEL, FALLBACK_MODEL]) {
    try {
      const messages = [{ role: 'user', content: prompt }];
      let response;
      for (let turn = 0; turn < 4; turn++) {
        const request = {
          model,
          max_tokens: 4096,
          tools: [{ type: 'web_search_20250305', name: 'web_search', max_uses: Math.min(2 * companies.length, 8) }],
          messages,
        };
        if (model.startsWith('claude-sonnet-5')) request.thinking = { type: 'disabled' };
        response = await anthropic.messages.create(request);
        if (response.stop_reason !== 'pause_turn') break;
        messages.push({ role: 'assistant', content: response.content });
      }
      const text = response.content.filter(b => b.type === 'text').map(b => b.text).join('');
      const items = parseItems(text);
      if (items === null) {
        log(`Company sweep (${model}): unreadable answer for ${companies.map(c => c.name).join(', ')}. Text starts: ${text.slice(0, 300).replace(/\s+/g, ' ')}`);
        lastErr = new Error(`unreadable answer from ${model}`);
        continue;
      }
      return { items, model };
    } catch (err) {
      log(`Company sweep (${model}) error: ${err.message}`);
      lastErr = err;
    }
  }
  throw lastErr || new Error('company sweep failed');
}

function recentMemoText(updatesDir, today, days = MEMO_LOOKBACK_DAYS) {
  const end = new Date(today + 'T12:00:00Z');
  let text = '';
  for (let i = 1; i <= days; i++) {
    const d = new Date(end.getTime() - i * 86400000).toISOString().slice(0, 10);
    const f = path.join(updatesDir, 'daily', d.slice(0, 4), `${d}.md`);
    if (fs.existsSync(f)) text += '\n' + fs.readFileSync(f, 'utf-8');
  }
  return text.toLowerCase();
}

/** Keep items that are in the window, belong to a listed company, and were not already in a memo */
function filterItems(items, { names, today, memoText, days = SWEEP_DAYS }) {
  const since = sinceDate(today, days);
  const byLower = new Map(names.map(n => [n.toLowerCase(), n]));
  const seen = new Set();
  const out = [];
  for (const it of items) {
    const company = byLower.get(it.company.toLowerCase());
    if (!company) continue;
    if (!it.date || it.date < since || it.date > today) continue;
    const url = it.url.replace(/[?#].*$/, '').replace(/\/$/, '').toLowerCase();
    if (seen.has(url) || memoText.includes(url)) continue;
    seen.add(url);
    out.push({ ...it, company });
  }
  return out;
}

async function companySweepPipeline({ anthropic, today, companies, updatesDir, log = () => {} }) {
  const batches = [];
  for (let i = 0; i < companies.length; i += BATCH_SIZE) batches.push(companies.slice(i, i + BATCH_SIZE));
  const settled = await Promise.allSettled(batches.map(b => askBatch(anthropic, today, b, log)));
  const items = [];
  const failed = [];
  const models = new Set();
  settled.forEach((s, i) => {
    if (s.status === 'fulfilled') { items.push(...s.value.items); models.add(s.value.model); }
    else failed.push(...batches[i].map(c => c.name));
  });
  if (!items.length && failed.length === companies.length) throw new Error('every batch failed');
  const found = filterItems(items, { names: companies.map(c => c.name), today, memoText: recentMemoText(updatesDir, today) });
  return { today, models: [...models], checked: companies.map(c => c.name), failed, found };
}

function formatCompanySweepMarkdown(result) {
  const lines = [`Web search for companies with no working feed (${result.checked.join(', ')}), last ${SWEEP_DAYS} days.`];
  if (result.failed.length) lines.push(`Search failed for: ${result.failed.join(', ')}. Treat them as unchecked, not quiet.`);
  if (!result.found.length) {
    lines.push('Nothing new found.');
    return lines.join('\n');
  }
  lines.push('Treat these like company updates. Verify each against its source before writing, and only cover the ones that meet the quality bar.', '');
  for (const it of result.found) {
    lines.push(`### ${it.company}: ${it.title}`, `**Published:** ${it.date}`, `**Link:** ${it.url}`, `**Summary:** ${it.what}`, '');
  }
  return lines.join('\n');
}

module.exports = {
  companySweepPipeline,
  formatCompanySweepMarkdown,
  // exported for tests
  companySites,
  buildPrompt,
  parseItems,
  filterItems,
};
