/**
 * Final repeat check on the written memo's Quick Hits.
 *
 * dedupe-collected.js cleans the input. This checks the output, so a repeat
 * cannot be published even if a source changes format or the model re-adds one.
 * A Quick Hit is dropped when, within the lookback window:
 *  - its link already appeared in a memo (or in today's detailed items), or
 *  - the same person/company had a Quick Hit telling the same story under a
 *    different link (common when the search only returns a profile page).
 */

const { extractUrls, buildSeenSet, normalizeUrl, isProfileUrl } = require('./dedupe-collected');

const QH_RE = /(^## Quick Hits[ \t]*\n)([\s\S]*?)(?=\n## |\n---|(?![\s\S]))/m;
const STOP = new Set(('the a an and or of to in on for with from by at as is are was were be been it its this that than then ' +
  'into onto over under not no new now how why what who when more less their they them our your you we has have had will can ' +
  'just also but about after before all any each other first only out up down via per launched launch announced announces ' +
  'published shipped posted introduced released essay post dec nov oct sep aug jul jun may apr mar feb jan').split(' '));

function parseQuickHits(markdown) {
  const m = String(markdown).match(QH_RE);
  if (!m) return [];
  return m[2].split('\n').filter(l => /^[-*] /.test(l)).map(line => {
    const subject = (line.match(/\*\*(.+?)\*\*/) || [])[1] || '';
    const text = line.replace(/^[-*] /, '').replace(/\*\*.+?\*\*:?/, '').replace(/https?:\/\/\S+/g, '')
      .replace(/\((?:[A-Z][a-z]{2} \d|\d{4}-)[^)]*\)/g, '');
    return { line, subject, text, urls: extractUrls(line) };
  });
}

// Pages that list many stories under one address. Sharing one is not a repeat.
const INDEX_RE = /\/(?:release-notes|releases|changelog|news|blog|announcements|timeline)(?:\/\d{4})?(?:\?.*)?$/i;
const isSharedPage = n => !n || isProfileUrl(n) || INDEX_RE.test(n);

const words = s => String(s).toLowerCase().match(/[a-z0-9][a-z0-9.\-%]*[a-z0-9%]|[a-z0-9]/g) || [];
const subjectTokens = s => new Set(words(s).filter(w => w.length > 2 && !STOP.has(w)));
function storyTokens(item) {
  const subject = subjectTokens(item.subject);
  return new Set(words(item.text).filter(w => w.length > 2 && !STOP.has(w) && !subject.has(w)));
}

/**
 * Same person or company, and enough of the shorter blurb's distinctive words
 * match. An item with its own new link needs a near-identical blurb, because
 * recurring formats (a weekly podcast, a follow-up post) read alike.
 */
function sameStory(a, b) {
  const sa = subjectTokens(a.subject);
  if (![...subjectTokens(b.subject)].some(t => sa.has(t))) return false;
  const ta = storyTokens(a), tb = storyTokens(b);
  const shared = [...ta].filter(t => tb.has(t)).length;
  const hasOwnLink = a.urls.map(normalizeUrl).some(n => !isSharedPage(n));
  return shared >= 4 && shared / Math.min(ta.size, tb.size) >= (hasOwnLink ? 0.75 : 0.5);
}

/**
 * @param {string} draft - memo markdown
 * @param {string[]} previousMemos - markdown of memos in the lookback window
 * @returns {{ content: string, removed: Array<{line: string, reason: string}> }}
 */
function removeRepeatedQuickHits(draft, previousMemos) {
  const items = parseQuickHits(draft);
  if (!items.length) return { content: draft, removed: [] };

  const seen = buildSeenSet(previousMemos.flatMap(extractUrls));
  const today = buildSeenSet(extractUrls(draft.replace(QH_RE, '')));
  const earlier = previousMemos.flatMap(parseQuickHits);

  const removed = [];
  const kept = [];
  for (const item of items) {
    const links = item.urls.map(normalizeUrl).filter(n => !isSharedPage(n));
    let reason = null;
    if (links.some(u => seen.has(u))) reason = 'link already covered';
    else if (links.some(u => today.has(u))) reason = "link is in today's detailed items";
    else if ([...earlier, ...kept].some(e => sameStory(item, e))) reason = 'same story already covered';
    if (reason) removed.push({ line: item.line, reason });
    else kept.push(item);
  }
  if (!removed.length) return { content: draft, removed };

  const drop = new Set(removed.map(r => r.line));
  const content = kept.length
    ? draft.replace(QH_RE, (_, head, body) => head + body.split('\n').filter(l => !drop.has(l)).join('\n'))
    : draft.replace(QH_RE, '').replace(/\n{3,}/g, '\n\n');
  return { content, removed };
}

/** Short list of recent stories, so the model can spot repeats told differently. */
function recentStories(previousMemos) {
  const out = new Set();
  for (const memo of previousMemos) {
    for (const m of String(memo).matchAll(/^### (.+)$/gm)) out.add(`- ${m[1].trim()}`);
    for (const i of parseQuickHits(memo)) out.add(`- ${i.subject}: ${i.text.replace(/[\s:,]+$/, '').replace(/\s+/g, ' ').trim().slice(0, 160)}`);
  }
  return [...out].join('\n');
}

module.exports = { QH_RE, isSharedPage, recentStories, parseQuickHits, sameStory, removeRepeatedQuickHits };
