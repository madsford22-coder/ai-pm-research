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
  return (String(text).match(/https?:\/\/[^\s)>\]"'<]+/g) || []);
}

function buildSeenSet(urls) {
  const seen = new Set();
  for (const u of urls) {
    const n = normalizeUrl(u);
    // Never treat a bare domain/homepage as "covered"; it would hide everything.
    if (n && !/^[^/]+\/$/.test(n)) seen.add(n);
  }
  return seen;
}

/**
 * Remove covered items from collected data:
 *  - "### Title\n**Link:** url ..." blocks (company updates) whose link was covered
 *  - "- [title](url) (date)" lines (people activity) whose link was covered
 * Returns { text, removed: [{ title, url }] }.
 */
const BULLET_RE = /^\s*[-*]\s+\[([^\]]*)\]\((https?:[^)]+)\)/;

function filterCollectedData(collected, seen) {
  const removed = [];
  const lines = String(collected).split('\n');
  const out = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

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

module.exports = { normalizeUrl, extractUrls, buildSeenSet, filterCollectedData };
