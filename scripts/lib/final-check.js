/**
 * Final check on the whole memo, right before it is saved and sent.
 *
 * quick-hits-dedupe.js only looks at Quick Hits. This looks at every story in
 * the memo (detailed items and Quick Hits) and asks three questions:
 *  1. Is it actually recent? A new link can carry an old story, so the date
 *     that counts is when the post, quote or launch first appeared.
 *  2. Has it already run, in any section, today or in the last 14 days?
 *  3. Did the person it credits write the post it links to? See post-author.js.
 *
 * Code checks run first (links, X post dates, "Catch-up" names). Then one
 * Claude call with web search checks dates and retold stories.
 *
 * A detailed story only runs if a recent date is confirmed, by its X link, its
 * source page or the search. No confirmed date means it is left out, even if
 * the memo gets shorter. That includes days when the search is down. Quick Hits
 * with no confirmed date still run.
 */

const { extractUrls, buildSeenSet, normalizeUrl } = require('./dedupe-collected');
const { parseQuickHits, isSharedPage, QH_RE } = require('./quick-hits-dedupe');

const { peopleDirectory, authorProblems } = require('./post-author');

const MAX_AGE_DAYS = 14;
const DAY = 86400000;
const ITEM_RE = /^### (.+)\n([\s\S]*?)(?=^#{2,3} |(?![\s\S]))/gm;

/** Every story in a memo, with an id: D1.. for detailed items, Q1.. for Quick Hits. */
function listStories(memo) {
  const stories = [...String(memo).matchAll(ITEM_RE)].map((m, i) => {
    const subject = m[1].split(/ [-:–—] /)[0].trim();
    const source = (m[2].match(/^\*\*Source:\*\*.*$/m) || [''])[0];
    return { id: `D${i + 1}`, kind: 'detailed', subject, title: m[1].trim(), text: m[2].trim(), raw: m[0], urls: extractUrls(source) };
  });
  parseQuickHits(memo).forEach((q, i) => stories.push({
    id: `Q${i + 1}`, kind: 'quick hit', subject: q.subject, title: `${q.subject}: ${q.text.replace(/[\s:]+$/, '').trim()}`, text: q.text, raw: q.line, urls: q.urls,
  }));
  return stories;
}

const memoDate = memo => (String(memo).match(/^date:\s*["']?(\d{4}-\d{2}-\d{2})/m) || [])[1] || '';
const daysBetween = (from, to) => Math.round((Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / DAY);

/** X post ids contain the time the post was made. */
function xPostDate(url) {
  const id = (String(url).match(/(?:x|twitter)\.com\/[^/]+\/status\/(\d{15,20})/i) || [])[1];
  return id ? new Date(Number((BigInt(id) >> 22n) + 1288834974657n)).toISOString().slice(0, 10) : null;
}

/** Publish date of the article a JSON-LD block describes. Site and list entries carry other dates, so skip them. */
function articleDate(node) {
  for (const n of [].concat(node || [])) {
    if (!n || typeof n !== 'object') continue;
    if ([].concat(n['@type'] || []).some(t => /(?:Article|BlogPosting)$/.test(t)) && n.datePublished) return String(n.datePublished);
    const inner = articleDate(n['@graph']);
    if (inner) return inner;
  }
  return null;
}

function jsonLdDate(html) {
  for (const m of html.matchAll(/<script\b[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    try { const d = articleDate(JSON.parse(m[1])); if (d) return d; } catch (_) { /* unreadable block */ }
  }
  return null;
}

/** Publication date a page states about its article, or null. "Modified" dates do not count. */
function publishedDate(html) {
  const tag = (String(html).match(/<meta\b[^>]*>/gi) || []).find(t => /(?:property|name)=["']article:published_time["']/i.test(t)) || '';
  const value = (tag.match(/content=["']([^"']+)["']/i) || [])[1] || jsonLdDate(String(html));
  if (/^\d{4}-\d{2}-\d{2}/.test(value || '')) return value.slice(0, 10);
  const time = Date.parse(value || '');
  return Number.isNaN(time) ? null : new Date(time).toISOString().slice(0, 10);
}

async function fetchPageDate(url) {
  try {
    const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(15000) });
    return res.ok ? publishedDate(await res.text()) : null;
  } catch (_) { return null; }
}

/** Newest date on each detailed story's own links. Pages that list many stories are skipped. */
async function sourceDates(stories, pageDate) {
  const out = new Map();
  await Promise.all(stories.filter(s => s.kind === 'detailed').map(async s => {
    const dates = await Promise.all(s.urls.map(async url => {
      const date = xPostDate(url) || (isSharedPage(normalizeUrl(url)) ? null : await pageDate(url));
      return date && { date, url };
    }));
    const newest = dates.filter(Boolean).sort((a, b) => b.date.localeCompare(a.date))[0];
    if (newest) out.set(s.id, newest);
  }));
  return out;
}

/** Detailed stories whose source is old, or that have no confirmed date at all. */
function dateProblems(stories, sources, verdicts, today) {
  return stories.filter(s => s.kind === 'detailed').flatMap(s => {
    const source = sources.get(s.id);
    if (source && daysBetween(source.date, today) > MAX_AGE_DAYS) return [{ id: s.id, reason: `first published ${source.date} (${source.url})` }];
    const v = verdicts.find(x => x.id === s.id) || {};
    const searched = /^https?:\/\//.test(v.evidence_url || '') && /^\d{4}-\d{2}-\d{2}$/.test(v.first_published || '') ? v.first_published : null;
    const recent = d => d && daysBetween(d, today) >= -1 && daysBetween(d, today) <= MAX_AGE_DAYS;
    return recent(source && source.date) || recent(searched) ? [] : [{ id: s.id, reason: 'no confirmed publication date' }];
  });
}

/** First product-style name in a Quick Hit, such as GPT-Ada or DeepSeek-V4.1-Flash-1214. */
const productName = text => (text.match(/\b[A-Z][A-Za-z0-9.]*-[A-Z0-9][A-Za-z0-9.-]*[A-Za-z0-9]/) || [])[0];
const mentions = (text, name) => new RegExp(`(?<![\\w-])${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\w-])`, 'i').test(text);

/** Checks that need no model. Returns [{ id, reason }]. */
function codeChecks(stories, previousMemos, today) {
  const seen = buildSeenSet(previousMemos.flatMap(extractUrls));
  const usedToday = new Set();
  const past = previousMemos.join('\n');
  const problems = [];
  for (const s of stories) {
    const links = s.urls.map(normalizeUrl).filter(n => !isSharedPage(n));
    const oldPost = s.urls.map(xPostDate).find(d => d && daysBetween(d, today) > MAX_AGE_DAYS);
    const name = /catch-up/i.test(s.raw.split('\n').slice(0, 2).join(' ')) && productName(s.text);
    let reason = null;
    if (oldPost) reason = `the linked post is from ${oldPost}`;
    else if (links.some(l => seen.has(l))) reason = 'its link already ran in an earlier memo';
    else if (links.some(l => usedToday.has(l))) reason = 'its link is already used in another section today';
    else if (s.kind === 'quick hit' && name && mentions(past, name)) reason = `${name} was already covered in an earlier memo, so it is not a catch-up`;
    if (reason) problems.push({ id: s.id, reason });
    else links.forEach(l => usedToday.add(l));
  }
  return problems;
}

function pastStories(previousMemos) {
  return previousMemos.flatMap(memo => listStories(memo).map(s => ({ date: memoDate(memo), title: s.title.slice(0, 220) })))
    .map((s, i) => ({ ...s, id: `P${i + 1}` }));
}

function buildPrompt(stories, past, today) {
  return `Today is ${today}. You are the last check on a daily news memo before it is sent. For each story in TODAY'S STORIES, answer three questions.

1. When did it first appear? Find the date the underlying post, quote, study or launch was FIRST published. Do not trust the memo's link or wording: old quotes often resurface behind a new link. Search the web for the exact quote or headline. Search stories built on a person's quote or post first, then anything else that may be old. Use null if you cannot find a dated page that shows it.
2. Has it already run? Compare it with EARLIER STORIES and with the other stories today. It is a repeat only if it reports the same specific post, study, launch or announcement. A new release, new data or a new episode on a familiar topic is NOT a repeat. When unsure, it is not a repeat.
3. Who does the memo credit? Give the full name of the person the memo says wrote, said or announced this, copied exactly from the story. People only, never a company or product. Use null if it credits no person. Report what the memo says, even if you think it is wrong.

If a story mixes several posts, use the date of its newest part.

TODAY'S STORIES
${stories.map(s => `[${s.id}] (${s.kind}) ${s.title}\n${s.text.slice(0, 900)}\nLinks: ${s.urls.join(' ') || 'none'}`).join('\n\n')}

EARLIER STORIES
${past.map(p => `[${p.id}] ${p.date} ${p.title}`).join('\n') || '(none)'}

Reply with only a JSON array, one element per story in TODAY'S STORIES, no prose:
{"id": "D1", "first_published": "YYYY-MM-DD" or null, "evidence_url": "page showing that date" or null, "repeat_of": "id of the earlier story, or of the other story today" or null, "name": "the 1 to 4 word name the memo uses for this story's product, study or person, copied exactly", "credited_to": "person's name" or null, "note": "under 20 words"}`;
}

function parseVerdicts(text) {
  const raw = text.slice(text.indexOf('['), text.lastIndexOf(']') + 1);
  // Prose with [D1] style references can come before the array, so try each "[" that opens an object
  for (const m of [...text.matchAll(/\[\s*\{/g)].map(x => text.slice(x.index, text.lastIndexOf(']') + 1)).concat(raw)) {
    for (const candidate of [m, m.replace(/\s*\n\s*/g, ' ')]) {
      try { const a = JSON.parse(candidate); if (Array.isArray(a)) return a.filter(v => v && v.id); } catch (_) { /* try next */ }
    }
  }
  return null;
}

/** Turn the model's answers into problems. Claims without support are ignored. */
function judge(verdicts, stories, past, today) {
  const ids = new Map([...stories, ...past].map(s => [s.id, s]));
  const order = stories.map(s => s.id);
  const problems = [];
  for (const v of verdicts) {
    if (!order.includes(v.id)) continue;
    const date = /^\d{4}-\d{2}-\d{2}$/.test(v.first_published || '') ? v.first_published : null;
    const other = v.repeat_of && ids.get(v.repeat_of);
    if (date && /^https?:\/\//.test(v.evidence_url || '') && daysBetween(date, today) > MAX_AGE_DAYS) {
      problems.push({ id: v.id, reason: `first published ${date} (${v.evidence_url})` });
    } else if (other && (!order.includes(other.id) || order.indexOf(other.id) < order.indexOf(v.id))) {
      problems.push({ id: v.id, reason: `already covered${other.date ? ` on ${other.date}` : ' today'}: ${other.title.slice(0, 100)}` });
    }
  }
  return problems;
}

const MODELS = ['claude-sonnet-5', 'claude-haiku-4-5-20251001'];

async function modelCheck(anthropic, stories, past, today) {
  let lastErr;
  for (const model of MODELS) {
    try {
      const messages = [{ role: 'user', content: buildPrompt(stories, past, today) }];
      let response;
      for (let turn = 0; turn < 4; turn++) {
        const request = { model, max_tokens: 4096, tools: [{ type: 'web_search_20250305', name: 'web_search', max_uses: 8 }], messages };
        if (model.startsWith('claude-sonnet-5')) request.thinking = { type: 'disabled' };
        response = await anthropic.messages.create(request);
        if (response.stop_reason !== 'pause_turn') break;
        messages.push({ role: 'assistant', content: response.content });
      }
      const text = response.content.filter(b => b.type === 'text').map(b => b.text).join('');
      const verdicts = parseVerdicts(text);
      if (!verdicts || !verdicts.length) throw new Error(`unreadable answer: ${text.slice(0, 200).replace(/\s+/g, ' ')}`);
      return verdicts;
    } catch (err) { lastErr = err; }
  }
  throw lastErr;
}

/** @returns {Promise<{ stories, problems: Array<{id, kind, title, reason, story}>, verdicts, sources, modelError }>} */
async function checkMemo({ content, previousMemos, today, anthropic, people = '', pageDate = fetchPageDate, postAuthor, log }) {
  const stories = listStories(content);
  const found = codeChecks(stories, previousMemos, today);
  const sources = await sourceDates(stories, pageDate);
  let verdicts = [], modelError = null;
  if (stories.length) {
    const past = pastStories(previousMemos);
    try {
      verdicts = await modelCheck(anthropic, stories, past, today);
      for (const p of judge(verdicts, stories, past, today)) if (!found.some(f => f.id === p.id)) found.push(p);
    } catch (err) { modelError = err.message; }
  }
  for (const p of dateProblems(stories, sources, verdicts, today)) if (!found.some(f => f.id === p.id)) found.push(p);
  const wrongAuthor = await authorProblems(stories, { directory: peopleDirectory(people), verdicts, postAuthor, log });
  for (const p of wrongAuthor) if (!found.some(f => f.id === p.id)) found.push(p);
  const problems = found.map(p => {
    const story = stories.find(s => s.id === p.id);
    const { name } = verdicts.find(v => v.id === p.id) || {};
    return { ...p, name: typeof name === 'string' ? name.trim() : null, kind: story.kind, title: story.title, story };
  });
  return { stories, problems, verdicts, sources, modelError };
}

/** Names that only the removed stories use, to find leftover mentions elsewhere in the memo. */
function leftoverNames(removed, kept) {
  const keptText = kept.map(s => `${s.title}\n${s.text}`).join('\n');
  const names = removed.flatMap(p => [
    ...p.story.subject.replace(/\(.*?\)/g, '').split(/\s*[/,&]\s*/).map(n => n.trim().split(/\s+/).pop()),
    productName(p.story.title),
    p.name,
  ]);
  return [...new Set(names)].filter(n => n && n.length > 3 && !mentions(keptText, n));
}

/** Take stories out, and any mention of them in the title, summary and closing sections. */
function removeStories(content, problems) {
  if (!problems.length) return content;
  let out = content;
  for (const p of problems) out = out.replace(p.kind === 'detailed' ? p.story.raw : `${p.story.raw}\n`, () => '');
  const kept = listStories(out);
  if (!kept.length) throw new Error('Final check removed every story, so there is nothing new to send');
  if (!parseQuickHits(out).length) out = out.replace(QH_RE, '');

  const names = leftoverNames(problems, kept);
  const stale = text => names.some(n => mentions(text, n));
  const lead = kept[0].title.replace(/"/g, "'");
  out = out.replace(/^title:.*$/m, line => (stale(line) ? `title: "${lead}"` : line));
  out = out.replace(/^(## (?:The Short Version|The Thread|Sit With This)[ \t]*\n)([\s\S]*?)(?=^#{2,3} |^---[ \t]*$|(?![\s\S]))/gm, (all, head, body) => {
    if (!stale(body)) return all;
    if (/Short Version/.test(head)) return `${head}\nToday: ${kept.filter(s => s.kind === 'detailed').map(s => s.title).join('; ') || lead}.\n\n`;
    const left = body.split(/\n{2,}/).filter(par => par.trim() && !stale(par));
    return left.length ? `${head}\n${left.join('\n\n').trim()}\n\n` : '';
  });
  return out.replace(/\n---\n(?:\s*\n---\n)+/g, '\n---\n').replace(/\n{3,}/g, '\n\n');
}

const MAX_REWRITES = 2;
const MIN_DETAILED = 2;
/** The same story told again in another draft, often behind a new link. */
function sameStoryAgain(a, b) {
  const links = s => s.urls.map(normalizeUrl).filter(n => !isSharedPage(n));
  if (links(a).some(l => links(b).includes(l))) return true;
  const person = s => plainWords(s.subject.split(/[/(]/)[0]).join(' ');
  if (person(a) !== person(b)) return false;
  const words = s => new Set(plainWords(s.title).filter(w => w.length > 3 && !plainWords(s.subject).includes(w)));
  const wa = words(a), wb = words(b);
  const shared = [...wa].filter(w => wb.has(w)).length;
  return shared >= 3 && shared / Math.min(wa.size, wb.size) >= 0.5;
}
const plainWords = s => String(s).toLowerCase().match(/[a-z0-9]+/g) || [];

const detailedCount = memo => listStories(memo).filter(s => s.kind === 'detailed').length;

/**
 * Check the draft and ask for a rewrite if a detailed story fails. The rewrite
 * is told which stories passed, so it keeps them. If fewer than MIN_DETAILED
 * detailed stories survive, it gets one more try. The version with the most
 * surviving detailed stories wins, so a rewrite can never leave the memo with
 * fewer of them than simply cutting the failed stories would. A story rejected
 * in one version stays rejected in all of them, even behind a new link.
 * @param {(feedback: string) => Promise<string|null>} rewrite - returns a valid new draft or null
 */
async function runFinalCheck({ content, previousMemos, today, anthropic, people, rewrite, pageDate, postAuthor, log = () => {} }) {
  const report = { removed: [], modelError: null };
  const rejected = new Map();
  const confirmed = new Map();
  const drafts = [];

  // A wrong credit can be fixed by a rewrite, so only old, repeated or undated stories stay out
  const rejectedEarlier = s => [...rejected.values()].find(p => !p.mismatch && sameStoryAgain(p.story, s));
  const clean = ({ draft, stories, problems }) => {
    const all = problems.concat(stories.filter(s => !problems.some(p => p.id === s.id)).flatMap(s => {
      const p = rejectedEarlier(s);
      return p ? [{ id: s.id, kind: s.kind, title: s.title, story: s, name: p.name, reason: p.reason }] : [];
    }));
    const content = removeStories(draft, all);
    return { content, detailed: detailedCount(content) };
  };
  /** Version with the most surviving detailed stories; the newest one on a tie. */
  const pickBest = () => {
    let best = null, error = null;
    for (const d of drafts) {
      try { const c = clean(d); if (!best || c.detailed >= best.detailed) best = c; } catch (err) { error = err; }
    }
    return { best, error };
  };

  const run = async draft => {
    const r = await checkMemo({ content: draft, previousMemos, today, anthropic, people, pageDate, postAuthor, log });
    r.stories.filter(s => s.kind === 'detailed').forEach(s => {
      const v = r.verdicts.find(x => x.id === s.id) || {};
      log(`   Dates for ${s.title.slice(0, 70)}: source page ${(r.sources.get(s.id) || {}).date || 'none'}, search ${v.first_published || 'none'}`);
      if (!r.problems.some(p => p.id === s.id)) confirmed.set(s.urls[0] || s.title, s);
    });
    if (r.modelError) log(`   ⚠️  Date and repeat search could not run: ${r.modelError}`);
    r.problems.forEach(p => {
      log(`   - ${p.kind}: ${p.title.slice(0, 90)} | ${p.reason}`);
      rejected.set(p.title, p);
    });
    report.modelError = r.modelError;
    report.removed.push(...r.problems.map(({ kind, title, reason }) => ({ kind, title, reason })));
    drafts.push({ draft, stories: r.stories, problems: r.problems });
    return r.problems;
  };

  const buildFeedback = () => {
    const list = ps => ps.map(p => `- ${p.title}: ${p.reason}`).join('\n');
    const all = [...rejected.values()];
    const drop = all.filter(p => !p.mismatch);
    const wrong = all.filter(p => p.mismatch);
    const keep = [...confirmed.values()].filter(s => !rejectedEarlier(s));
    const cutoff = new Date(Date.parse(`${today}T12:00:00Z`) - MAX_AGE_DAYS * DAY).toISOString().slice(0, 10);
    return [
      keep.length && `These detailed stories passed every check. Keep each one as a detailed story, with the same source link:\n${keep.map(s => `- ${s.title} (${s.urls.join(' ') || 'no link'})`).join('\n')}`,
      drop.length && `These stories are old, already ran, or have no confirmed publication date. Leave them out completely, including from the title, The Short Version, Quick Hits and The Thread. Use other collected items first published on or after ${cutoff} instead, or run fewer stories:\n${list(drop)}`,
      wrong.length && `These stories credit one person but link to a post by someone else. Keep one only if the collected data has the credited person's own post, and link to that. Do not just swap the name. Otherwise leave it out completely:\n${list(wrong)}`,
    ].filter(Boolean).join('\n\n');
  };

  let problems = await run(content);
  for (let i = 0; rewrite && i < MAX_REWRITES && problems.some(p => p.kind === 'detailed'); i++) {
    if (i > 0 && (pickBest().best || { detailed: 0 }).detailed >= MIN_DETAILED) break;
    let next = null;
    try { next = await rewrite(buildFeedback()); } catch (err) { log(`   ⚠️  Rewrite failed: ${err.message}`); }
    if (!next) break;
    problems = await run(next);
  }
  const { best, error } = pickBest();
  if (!best) throw error;
  log(`   Detailed stories in the final memo: ${best.detailed}`);
  return { content: best.content, report };
}

module.exports = { listStories, xPostDate, publishedDate, codeChecks, parseVerdicts, judge, checkMemo, removeStories, runFinalCheck };
