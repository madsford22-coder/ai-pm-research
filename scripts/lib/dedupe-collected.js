/**
 * Deterministic dedup for collected research data.
 *
 * The synthesizer used to be trusted to skip URLs from a long "already covered"
 * list, and it didn't: undated scraped links (e.g. stripe.com/blog/product)
 * came back every day and got written up again. This removes previously
 * covered items from the collected data before the model ever sees them.
 */

function normalizeUrl(url) {
  try {
    const u = new URL(String(url).trim().replace(/[.,;:]+$/, ''));
    u.hash = '';
    for (const k of [...u.searchParams.keys()]) {
      if (/^(utm_|ref$|source$|s$|t$)/i.test(k)) u.searchParams.delete(k);
    }
    const host = u.hostname.replace(/^www\./, '').toLowerCase();
    const pathname = u.pathname.replace(/\/+$/, '') || '/';
    return `${host}${pathname}${u.search}`;
  } catch {
    return null;
  }
}

function extractUrls(text) {
  return (String(text).match(/https?:\/\/[^\s)>\]"'<*`]+/g) || []);
}

// A profile or timeline page (x.com/name) is shared by every post that person
// makes, so having linked it once says nothing about the next story.
const PROFILE_RE = /^(?:(?:mobile\.)?(?:x|twitter)\.com\/[^/?]+|bsky\.app\/profile\/[^/?]+|(?:[a-z]+\.)?linkedin\.com\/(?:in|company)\/[^/?]+(?:\/recent-activity.*)?|threads\.(?:net|com)\/@[^/?]+)(?:\?.*)?$/i;

function isProfileUrl(normalized) {
  return PROFILE_RE.test(normalized);
}

function buildSeenSet(urls) {
  const seen = new Set();
  for (const u of urls) {
    const n = normalizeUrl(u);
    // Never treat a bare domain/homepage as "covered"; it would hide everything.
    if (n && !isProfileUrl(n) && !/^[^/]+\/$/.test(n)) seen.add(n);
  }
  return seen;
}

/**
 * Remove covered items from collected data:
 *  - "### Title\n**Link:** url ..." blocks (company updates) whose link was covered
 *  - "- [title](url) (date)" lines (people activity) whose link was covered
 *  - free-form items in the People Activity section (web search results come
 *    back as loose text, not links) whose links were all covered
 * Returns { text, removed: [{ title, url }] }.
 */
const BULLET_RE = /^\s*[-*]\s+\[([^\]]*)\]\((https?:[^)]+)\)/;

/** Split one person's free-form search result into items, one story each. */
function splitPersonItems(lines) {
  const items = [];
  let cur = [];
  const hasUrl = () => cur.some(l => extractUrls(l).length);
  for (const line of lines) {
    const t = line.trim();
    const isDetail = /^(?:[-*]\s*)?\**(?:url|link|source|date|published|summary)\b/i.test(t) || /^\s{2,}\S/.test(line);
    const isSeparator = /^-{3,}$/.test(t);
    if (cur.length && hasUrl() && t && !isDetail && !isSeparator) { items.push(cur); cur = []; }
    cur.push(line);
  }
  if (cur.length) items.push(cur);
  return items;
}

/** Drop covered items from a person's block. Returns [] when nothing new is left. */
function filterPersonBlock(block, seen, removed) {
  const items = splitPersonItems(block.slice(1));
  const kept = items.filter(item => {
    // For "- [title](url)" the link is the story; links in the summary are not.
    const bullet = (item.find(l => l.trim()) || '').match(BULLET_RE);
    const urls = bullet ? [bullet[2]] : extractUrls(item.join('\n'));
    const specific = urls.map(normalizeUrl).filter(n => n && !isProfileUrl(n));
    if (!specific.length || !specific.every(n => seen.has(n))) return true;
    const title = (item.find(l => l.trim()) || '').replace(/[*#\[\]]/g, '').trim();
    removed.push({ title: `${block[0].replace(/^### /, '').trim()}: ${title}`, url: urls[0] });
    return false;
  });
  return kept.some(item => item.join('').trim()) ? [block[0], ...kept.flat()] : [];
}

function filterCollectedData(collected, seen) {
  const removed = [];
  const lines = String(collected).split('\n');
  const out = [];
  let inPeople = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    if (/^## /.test(line)) inPeople = /^## People Activity/.test(line);

    if (inPeople && /^### /.test(line)) {
      let j = i + 1;
      while (j < lines.length && !/^#{1,3} /.test(lines[j]) && !/^={10,}/.test(lines[j]) && !/^\*(?:No activity|Search errors)/.test(lines[j])) j++;
      const block = filterPersonBlock(lines.slice(i, j), seen, removed);
      if (block.length) out.push(...block, '');
      i = j - 1;
      continue;
    }

    // Company update block
    if (/^### /.test(line)) {
      let j = i + 1;
      while (j < lines.length && !/^#{1,3} /.test(lines[j]) && !/^={10,}/.test(lines[j])) j++;
      const block = lines.slice(i, j);
      const linkLine = block.find(l => /^\*\*Link:\*\*/.test(l));
      const url = linkLine && extractUrls(linkLine)[0];
      const n = url && normalizeUrl(url);
      if (n && seen.has(n)) {
        removed.push({ title: line.replace(/^### /, '').trim(), url });
        i = j - 1;
        continue;
      }
      // Keep the block, but still drop covered bullet links inside it
      // (people activity uses "### Name" followed by "- [title](url)" lines).
      for (const b of block) {
        const m = b.match(BULLET_RE);
        const bn = m && normalizeUrl(m[2]);
        if (bn && seen.has(bn)) { removed.push({ title: m[1].trim(), url: m[2] }); continue; }
        out.push(b);
      }
      i = j - 1;
      continue;
    }

    // People activity bullet
    const bullet = line.match(BULLET_RE);
    if (bullet) {
      const n = normalizeUrl(bullet[2]);
      if (n && seen.has(n)) {
        removed.push({ title: bullet[1].trim(), url: bullet[2] });
        continue;
      }
    }

    out.push(line);
  }

  return { text: out.join('\n'), removed };
}

module.exports = { normalizeUrl, isProfileUrl, extractUrls, buildSeenSet, filterCollectedData };
